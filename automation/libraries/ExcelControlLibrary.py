"""Custom Robot Framework library for reading the Excel execution controller."""

from __future__ import annotations

import os
import random
from pathlib import Path
from typing import Any

from openpyxl import load_workbook
from robot.api.deco import keyword, library
from robot.libraries.BuiltIn import BuiltIn

TRUE_VALUES = {"YES", "Y", "TRUE", "1"}


def _read_key_value_sheet(excel_path: str, sheet_name: str) -> dict[str, str]:
    path = Path(excel_path)
    if not path.exists():
        raise FileNotFoundError(f"Excel controller not found: {path}")

    wb = load_workbook(path, data_only=True, read_only=True)
    try:
        if sheet_name not in wb.sheetnames:
            raise ValueError(f"Sheet '{sheet_name}' not found in {path.name}")
        ws = wb[sheet_name]
        data: dict[str, str] = {}
        for row in ws.iter_rows(min_row=2, max_col=2, values_only=True):
            key, val = row[0], row[1]
            if key is None or str(key).strip() == "":
                continue
            data[str(key).strip()] = "" if val is None else str(val).strip()
        return data
    finally:
        wb.close()


@library(scope="SUITE")
class ExcelControlLibrary:
    """Provides keywords to read test configuration, data, and Execute flags from Excel."""

    @keyword("Get Excel Config")
    def get_excel_config(self, excel_path: str) -> dict[str, str]:
        config = _read_key_value_sheet(excel_path, "Config")
        if not config.get("ADMIN_PASSWORD"):
            config["ADMIN_PASSWORD"] = os.environ.get("BLACKOPS_ADMIN_PASSWORD", "")
        if not config.get("BASE_URL"):
            config["BASE_URL"] = "https://blackops-web-five.vercel.app"
        if not config.get("BROWSER"):
            config["BROWSER"] = "chrome"
        if not config.get("TIMEOUT"):
            config["TIMEOUT"] = "20s"
        return config

    @keyword("Get Personnel Test Data")
    def get_personnel_test_data(self, excel_path: str) -> dict[str, str]:
        data = _read_key_value_sheet(excel_path, "PersonnelData")
        prefix = (data.get("CODE_PREFIX") or "PTEST").strip().upper()
        suffix = f"{random.randint(1000, 9999)}"
        data["GENERATED_CODE"] = f"{prefix}{suffix}"
        return data

    @keyword("Get Enabled Test Cases")
    def get_enabled_test_cases(self, excel_path: str) -> list[dict[str, Any]]:
        path = Path(excel_path)
        if not path.exists():
            raise FileNotFoundError(f"Excel controller not found: {path}")

        wb = load_workbook(path, data_only=True, read_only=True)
        try:
            if "TestExecution" not in wb.sheetnames:
                raise ValueError(f"Sheet 'TestExecution' not found in {path.name}")
            ws = wb["TestExecution"]
            headers = [
                str(cell).strip() if cell is not None else ""
                for cell in next(ws.iter_rows(min_row=1, max_row=1, values_only=True))
            ]
            enabled: list[dict[str, Any]] = []
            for row in ws.iter_rows(min_row=2, values_only=True):
                if not row or not row[0]:
                    continue
                record = {headers[i]: ("" if row[i] is None else row[i]) for i in range(len(headers))}
                execute_flag = str(record.get("Execute", "")).strip().upper()
                if execute_flag in TRUE_VALUES:
                    enabled.append(record)
            return enabled
        finally:
            wb.close()

    @keyword("Check Excel Execution Flag")
    def check_excel_execution_flag(self, excel_path: str, tc_id: str) -> None:
        target = tc_id.strip().upper()
        enabled_ids = {
            str(row.get("TC_ID", "")).strip().upper()
            for row in self.get_enabled_test_cases(excel_path)
        }
        if target not in enabled_ids:
            BuiltIn().skip(f"Test {tc_id} is marked Execute=NO in {Path(excel_path).name}")
