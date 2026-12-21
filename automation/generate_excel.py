"""Generate the styled Excel worksheet controller for Robot Framework training."""

from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation

EXCEL_PATH = Path(__file__).resolve().parent / "test_control.xlsx"

HEADER_FILL = PatternFill(start_color="18181B", end_color="18181B", fill_type="solid")
HEADER_FONT = Font(name="Calibri", size=11, bold=True, color="F59E0B")
CELL_FONT = Font(name="Calibri", size=10, color="18181B")
CODE_FONT = Font(name="Consolas", size=10, bold=True, color="18181B")
YES_FILL = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
YES_FONT = Font(name="Calibri", size=10, bold=True, color="166534")
NO_FILL = PatternFill(start_color="F4F4F5", end_color="F4F4F5", fill_type="solid")
NO_FONT = Font(name="Calibri", size=10, bold=True, color="52525B")
NOT_RUN_FILL = PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid")
NOT_RUN_FONT = Font(name="Calibri", size=10, bold=True, color="92400E")

THIN_BORDER = Border(
    left=Side(style="thin", color="D4D4D8"),
    right=Side(style="thin", color="D4D4D8"),
    top=Side(style="thin", color="D4D4D8"),
    bottom=Side(style="thin", color="D4D4D8"),
)


def style_header(ws, headers, col_widths):
    ws.append(headers)
    for col_idx, width in enumerate(col_widths, start=1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
        cell.border = THIN_BORDER
        ws.column_dimensions[cell.column_letter].width = width
    ws.row_dimensions[1].height = 24
    ws.freeze_panes = "A2"


def apply_row_borders(ws, row_idx, num_cols, wrap=True):
    for col_idx in range(1, num_cols + 1):
        cell = ws.cell(row=row_idx, column=col_idx)
        cell.border = THIN_BORDER
        cell.font = CELL_FONT
        cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=wrap)


def build_excel_controller(output_path: Path = EXCEL_PATH) -> Path:
    wb = Workbook()

    # ------------------------------------------------------------------
    # Sheet 1: TestExecution (marks which test cases to execute: YES/NO)
    # ------------------------------------------------------------------
    ws_exec = wb.active
    ws_exec.title = "TestExecution"
    exec_headers = [
        "TC_ID",
        "Test_Case_Name",
        "Execute",
        "Module",
        "Priority",
        "Description",
        "Last_Run_Status",
        "Last_Run_At",
    ]
    exec_widths = [10, 46, 12, 18, 12, 62, 18, 22]
    style_header(ws_exec, exec_headers, exec_widths)

    test_cases = [
        [
            "TC01",
            "E2E Blackops Personnel Lifecycle And Data Audit",
            "YES",
            "E2E Lifecycle",
            "Critical",
            "1) Open website & visit Personnel, 2) Login, add personnel & delete that personnel, 3) Visit Data Audit & logout",
            "NOT RUN",
            "",
        ],
        [
            "TC02",
            "Verify Public Navigation And Read Only Guards",
            "NO",
            "Access Control",
            "High",
            "Verify public pages load and write buttons are locked behind Sign in to Edit when logged out",
            "NOT RUN",
            "",
        ],
        [
            "TC03",
            "Verify Invalid Login Rejection",
            "NO",
            "Authentication",
            "High",
            "Verify invalid password shows authentication error and keeps session in READ-ONLY mode",
            "NOT RUN",
            "",
        ],
        [
            "TC04",
            "Verify Data Audit Filtering In Read Only Mode",
            "NO",
            "Data Audit",
            "Medium",
            "Verify Data Audit gap filters and search work in public read-only mode",
            "NOT RUN",
            "",
        ],
    ]

    for row_idx, row_data in enumerate(test_cases, start=2):
        ws_exec.append(row_data)
        apply_row_borders(ws_exec, row_idx, len(exec_headers))
        ws_exec.row_dimensions[row_idx].height = 30
        ws_exec.cell(row=row_idx, column=1).font = CODE_FONT

        exec_cell = ws_exec.cell(row=row_idx, column=3)
        exec_cell.alignment = Alignment(horizontal="center", vertical="center")
        if row_data[2] == "YES":
            exec_cell.fill = YES_FILL
            exec_cell.font = YES_FONT
        else:
            exec_cell.fill = NO_FILL
            exec_cell.font = NO_FONT

        status_cell = ws_exec.cell(row=row_idx, column=7)
        status_cell.alignment = Alignment(horizontal="center", vertical="center")
        status_cell.fill = NOT_RUN_FILL
        status_cell.font = NOT_RUN_FONT

    dv = DataValidation(type="list", formula1='"YES,NO"', allow_blank=False)
    dv.error = "Choose YES or NO"
    dv.errorTitle = "Invalid Execute Flag"
    dv.prompt = "Select YES to run this test case, or NO to skip it."
    dv.promptTitle = "Execution Toggle"
    ws_exec.add_data_validation(dv)
    dv.add("C2:C100")

    # ------------------------------------------------------------------
    # Sheet 2: Config (runtime target & browser settings)
    # ------------------------------------------------------------------
    ws_cfg = wb.create_sheet("Config")
    style_header(ws_cfg, ["Setting", "Value", "Notes"], [24, 42, 62])

    config_rows = [
        ["BASE_URL", "https://blackops-web-five.vercel.app", "Target web application URL"],
        ["BROWSER", "chrome", "Browser name: chrome, headlesschrome, edge, headlessedge"],
        ["TIMEOUT", "20s", "Explicit wait timeout for UI elements and server actions"],
        ["ADMIN_EMAIL", "alpha.command@blackops.org", "Full-access command email"],
        [
            "ADMIN_PASSWORD",
            "",
            "Leave empty to use BLACKOPS_ADMIN_PASSWORD env var, or fill locally for training (do not commit)",
        ],
    ]
    for row_idx, row_data in enumerate(config_rows, start=2):
        ws_cfg.append(row_data)
        apply_row_borders(ws_cfg, row_idx, 3)
        ws_cfg.row_dimensions[row_idx].height = 24
        ws_cfg.cell(row=row_idx, column=1).font = CODE_FONT

    # ------------------------------------------------------------------
    # Sheet 3: PersonnelData (test record values for TC01)
    # ------------------------------------------------------------------
    ws_data = wb.create_sheet("PersonnelData")
    style_header(ws_data, ["Field", "Value", "Notes"], [24, 44, 62])

    personnel_rows = [
        [
            "CODE_PREFIX",
            "PTEST",
            "4 random digits will be appended (e.g. PTEST4821) to avoid collisions",
        ],
        ["FULL_NAME", "Agent Robot Framework", "Full name for temporary test personnel"],
        ["NICKNAME", "AutoBot", "Callsign / alias"],
        ["COUNTRY_CODE", "N001", "Country select value (Sanskirta Republic)"],
        ["FACTION_CODE", "F0001", "Faction select value (SCP Foundation)"],
        ["CLASS_CODE", "C001", "Class select value (Assault)"],
        [
            "DESCRIPTION",
            "Automated training record created and deleted by Robot Framework.",
            "Biography / dossier notes",
        ],
    ]
    for row_idx, row_data in enumerate(personnel_rows, start=2):
        ws_data.append(row_data)
        apply_row_borders(ws_data, row_idx, 3)
        ws_data.row_dimensions[row_idx].height = 24
        ws_data.cell(row=row_idx, column=1).font = CODE_FONT

    output_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(output_path)
    return output_path


if __name__ == "__main__":
    path = build_excel_controller()
    print(f"Generated Excel controller: {path}")
