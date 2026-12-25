#!/usr/bin/env python3
"""Verify Valendor_Evolaris_Cleaned.xlsx formulas and JSON/YAML export parity."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import openpyxl
import yaml

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import export_valendor  # noqa: E402

WORKBOOK_PATH = ROOT / "data" / "Valendor_Evolaris_Cleaned.xlsx"
JSON_PATH = ROOT / "data" / "valendor_evolaris.json"
YAML_PATH = ROOT / "data" / "valendor_evolaris.yaml"

BILINGUAL_RE = re.compile(r'^=IF\((?:Worldbuilding!)?\$X\$2="HUN","((?:[^"]|"")*)","((?:[^"]|"")*)"\)$')


def main() -> None:
    assert WORKBOOK_PATH.exists(), f"Missing workbook: {WORKBOOK_PATH}"
    assert JSON_PATH.exists(), f"Missing JSON export: {JSON_PATH}"
    assert YAML_PATH.exists(), f"Missing YAML export: {YAML_PATH}"

    wb = openpyxl.load_workbook(WORKBOOK_PATH, data_only=False)
    assert wb.sheetnames == ["Draft_Overview", "Worldbuilding", "Stats_Progression", "Fauna"], (
        f"Unexpected sheet names: {wb.sheetnames}"
    )

    ws_w = wb["Worldbuilding"]
    ws_s = wb["Stats_Progression"]

    # 1. Count and validate bilingual formulas on Worldbuilding
    bilingual_count = 0
    bad_formulas: list[str] = []
    for row in ws_w.iter_rows():
        for cell in row:
            v = cell.value
            if isinstance(v, str) and v.startswith("="):
                if BILINGUAL_RE.match(v):
                    bilingual_count += 1
                else:
                    bad_formulas.append(f"Worldbuilding!{cell.coordinate}: {v}")
    assert not bad_formulas, f"Unexpected non-standard formulas: {bad_formulas[:5]}"
    assert bilingual_count == 990, f"Expected 990 bilingual formulas on Worldbuilding, got {bilingual_count}"

    # Verify dropdown data validation on Worldbuilding!X2
    dv_ok = any(
        "X2" in str(dv.sqref) and "HUN" in str(dv.formula1) and "ENG" in str(dv.formula1)
        for dv in ws_w.data_validations.dataValidation
    )
    assert dv_ok, "Missing HUN,ENG dropdown validation on Worldbuilding!X2"

    # 2. Count formulas on Stats_Progression
    stats_formulas = sum(
        1
        for row in ws_s.iter_rows()
        for cell in row
        if isinstance(cell.value, str) and cell.value.startswith("=")
    )
    assert stats_formulas == 822, f"Expected 822 formulas on Stats_Progression, got {stats_formulas}"

    # 3. Verify live extraction matches committed JSON and YAML identically
    fresh = export_valendor.extract_data(WORKBOOK_PATH)
    stored_json = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    stored_yaml = yaml.safe_load(YAML_PATH.read_text(encoding="utf-8"))

    assert fresh == stored_json, "data/valendor_evolaris.json is out of sync with data/Valendor_Evolaris_Cleaned.xlsx"
    assert fresh == stored_yaml, "data/valendor_evolaris.yaml is out of sync with data/Valendor_Evolaris_Cleaned.xlsx"

    print(f"PASS [1/3] Workbook structure verified: {wb.sheetnames}")
    print(f"PASS [2/3] Formula integrity verified: {bilingual_count} Worldbuilding + {stats_formulas} Stats_Progression formulas")
    print(f"PASS [3/3] Exact workbook <-> JSON <-> YAML parity verified ({fresh['meta']['counts']})")
    print("\nALL WORKBOOK VERIFICATION CHECKS PASSED.")


if __name__ == "__main__":
    main()
