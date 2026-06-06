from __future__ import annotations

import csv
import html
import zipfile
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CSV_PATH = ROOT / "sample_sales_120.csv"
XLSX_PATH = ROOT / "sample_sales_120.xlsx"

products = [
    ("MacBook Pro", "Electronics", 2400, 700),
    ("Noise Headphones", "Electronics", 300, 105),
    ("Standing Desk", "Furniture", 850, 260),
    ("Office Chair", "Furniture", 300, 95),
    ("Analytics Suite", "Software", 500, 350),
    ("CRM License", "Software", 450, 305),
    ("POS Terminal", "Hardware", 650, 180),
    ("Support Plan", "Services", 250, 160),
]


def rows() -> list[list[str | int | float]]:
    output: list[list[str | int | float]] = []
    start = date(2025, 7, 1)
    for i in range(120):
        product, category, unit_revenue, unit_profit = products[i % len(products)]
        quantity = 2 + ((i * 7) % 29)
        month_boost = 1 + ((i // 20) * 0.035)
        output.append(
            [
                str(start + timedelta(days=i * 3)),
                product,
                category,
                quantity,
                round(quantity * unit_revenue * month_boost, 2),
                round(quantity * unit_profit * month_boost, 2),
            ]
        )
    return output


def write_csv(data: list[list[str | int | float]]) -> None:
    with CSV_PATH.open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(["date", "product", "category", "quantity", "revenue", "profit"])
        writer.writerows(data)


def cell(value: str | int | float) -> str:
    if isinstance(value, (int, float)):
        return f"<c><v>{value}</v></c>"
    return f'<c t="inlineStr"><is><t>{html.escape(value)}</t></is></c>'


def write_xlsx(data: list[list[str | int | float]]) -> None:
    rows_xml = []
    all_rows: list[list[str | int | float]] = [["date", "product", "category", "quantity", "revenue", "profit"], *data]
    for index, row in enumerate(all_rows, start=1):
        rows_xml.append(f'<row r="{index}">{"".join(cell(value) for value in row)}</row>')
    sheet = f'<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>{"".join(rows_xml)}</sheetData></worksheet>'
    workbook = '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sales Data" sheetId="1" r:id="rId1"/></sheets></workbook>'
    rels = '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'
    workbook_rels = '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'
    content_types = '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'
    with zipfile.ZipFile(XLSX_PATH, "w", compression=zipfile.ZIP_DEFLATED) as xlsx:
        xlsx.writestr("[Content_Types].xml", content_types)
        xlsx.writestr("_rels/.rels", rels)
        xlsx.writestr("xl/workbook.xml", workbook)
        xlsx.writestr("xl/_rels/workbook.xml.rels", workbook_rels)
        xlsx.writestr("xl/worksheets/sheet1.xml", sheet)


if __name__ == "__main__":
    sample_rows = rows()
    write_csv(sample_rows)
    write_xlsx(sample_rows)
    print(f"Generated {CSV_PATH.name} and {XLSX_PATH.name}")
