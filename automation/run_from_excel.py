"""Run Robot Framework training tests controlled by test_control.xlsx."""

from __future__ import annotations

import argparse
import sys
from datetime import datetime
from pathlib import Path

from openpyxl import load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from robot import run as robot_run
from robot.api import ExecutionResult

from generate_excel import build_excel_controller

AUTOMATION_DIR = Path(__file__).resolve().parent
DEFAULT_EXCEL = AUTOMATION_DIR / "test_control.xlsx"
DEFAULT_SUITE = AUTOMATION_DIR / "tests" / "blackops_training.robot"
DEFAULT_RESULTS = AUTOMATION_DIR / "results"

TRUE_VALUES = {"YES", "Y", "TRUE", "1"}

PASS_FILL = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
PASS_FONT = Font(name="Calibri", size=10, bold=True, color="166534")
FAIL_FILL = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")
FAIL_FONT = Font(name="Calibri", size=10, bold=True, color="991B1B")
SKIP_FILL = PatternFill(start_color="F4F4F5", end_color="F4F4F5", fill_type="solid")
SKIP_FONT = Font(name="Calibri", size=10, bold=True, color="52525B")


def load_execution_rows(excel_path: Path) -> list[dict[str, str]]:
    wb = load_workbook(excel_path, data_only=True, read_only=True)
    try:
        ws = wb["TestExecution"]
        headers = [
            str(c).strip() if c is not None else ""
            for c in next(ws.iter_rows(min_row=1, max_row=1, values_only=True))
        ]
        rows: list[dict[str, str]] = []
        for row in ws.iter_rows(min_row=2, values_only=True):
            if not row or not row[0]:
                continue
            rows.append(
                {headers[i]: ("" if row[i] is None else str(row[i]).strip()) for i in range(len(headers))}
            )
        return rows
    finally:
        wb.close()


def collect_test_statuses(output_xml: Path) -> dict[str, str]:
    if not output_xml.exists():
        return {}
    result = ExecutionResult(str(output_xml))
    statuses: dict[str, str] = {}

    def walk(suite):
        for test in suite.tests:
            statuses[test.name.strip()] = test.status
        for child in suite.suites:
            walk(child)

    walk(result.suite)
    return statuses


def write_back_statuses(excel_path: Path, statuses_by_name: dict[str, str], selected_names: set[str]) -> None:
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    try:
        wb = load_workbook(excel_path)
        ws = wb["TestExecution"]
        headers = {
            str(ws.cell(row=1, column=col).value).strip(): col
            for col in range(1, ws.max_column + 1)
            if ws.cell(row=1, column=col).value is not None
        }
        name_col = headers["Test_Case_Name"]
        status_col = headers["Last_Run_Status"]
        time_col = headers["Last_Run_At"]

        for row_idx in range(2, ws.max_row + 1):
            tc_name = str(ws.cell(row=row_idx, column=name_col).value or "").strip()
            if not tc_name:
                continue

            status_cell = ws.cell(row=row_idx, column=status_col)
            time_cell = ws.cell(row=row_idx, column=time_col)

            if tc_name in selected_names:
                status = statuses_by_name.get(tc_name, "FAIL")
                status_cell.value = status
                time_cell.value = timestamp
            else:
                status = "SKIPPED"
                status_cell.value = status
                time_cell.value = timestamp

            status_cell.alignment = Alignment(horizontal="center", vertical="center")
            if status == "PASS":
                status_cell.fill = PASS_FILL
                status_cell.font = PASS_FONT
            elif status == "FAIL":
                status_cell.fill = FAIL_FILL
                status_cell.font = FAIL_FONT
            else:
                status_cell.fill = SKIP_FILL
                status_cell.font = SKIP_FONT

        wb.save(excel_path)
        print(f"Updated execution statuses in {excel_path.name}")
    except PermissionError:
        print(
            f"[WARN] Could not write statuses back to {excel_path.name} because it is open in another program (e.g. Excel).",
            file=sys.stderr,
        )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Execute Robot Framework tests controlled by Excel.")
    parser.add_argument("--excel", type=Path, default=DEFAULT_EXCEL, help="Path to test_control.xlsx")
    parser.add_argument("--headless", action="store_true", help="Run browser in headless mode")
    parser.add_argument("--browser", type=str, default="", help="Override browser from Excel Config")
    parser.add_argument("--url", type=str, default="", help="Override BASE_URL from Excel Config")
    parser.add_argument("--email", type=str, default="", help="Override ADMIN_EMAIL from Excel Config")
    parser.add_argument("--password", type=str, default="", help="Override ADMIN_PASSWORD / env var")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    excel_path: Path = args.excel.resolve()

    if not excel_path.exists():
        print(f"Excel controller missing; creating default worksheet at {excel_path}")
        build_excel_controller(excel_path)

    rows = load_execution_rows(excel_path)
    enabled_rows = [r for r in rows if r.get("Execute", "").upper() in TRUE_VALUES]

    print("=" * 72)
    print(f"Excel Controller: {excel_path}")
    print("=" * 72)
    for row in rows:
        flag = "RUN " if row in enabled_rows else "SKIP"
        print(f"[{flag}] {row.get('TC_ID', ''):<5} | {row.get('Test_Case_Name', '')}")
    print("=" * 72)

    if not enabled_rows:
        print("No test cases are marked Execute=YES. Nothing to run.")
        write_back_statuses(excel_path, {}, set())
        return 0

    DEFAULT_RESULTS.mkdir(parents=True, exist_ok=True)
    output_xml = DEFAULT_RESULTS / "output.xml"

    selected_names = {r["Test_Case_Name"] for r in enabled_rows}
    variables = [f"EXCEL_FILE:{excel_path}"]

    if args.headless:
        browser = args.browser or "headlesschrome"
        if not browser.lower().startswith("headless"):
            browser = f"headless{browser}"
        variables.append(f"OVERRIDE_BROWSER:{browser}")
    elif args.browser:
        variables.append(f"OVERRIDE_BROWSER:{args.browser}")

    if args.url:
        variables.append(f"OVERRIDE_BASE_URL:{args.url}")
    if args.email:
        variables.append(f"OVERRIDE_EMAIL:{args.email}")
    if args.password:
        variables.append(f"OVERRIDE_PASSWORD:{args.password}")

    return_code = robot_run(
        str(DEFAULT_SUITE),
        test=[r["Test_Case_Name"] for r in enabled_rows],
        variable=variables,
        outputdir=str(DEFAULT_RESULTS),
        output="output.xml",
        log="log.html",
        report="report.html",
        loglevel="INFO",
    )

    statuses = collect_test_statuses(output_xml)
    write_back_statuses(excel_path, statuses, selected_names)
    print(f"Reports saved to: {DEFAULT_RESULTS}")
    return int(return_code)


if __name__ == "__main__":
    raise SystemExit(main())
