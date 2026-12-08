"""Export one midloan application and its repayment schedule as an XLSX file.

The writer uses only the Python standard library. Text is stored as inline strings,
so customer-provided values cannot become spreadsheet formulas on open.
"""

from __future__ import annotations

from io import BytesIO
from urllib.request import urlopen
from xml.etree import ElementTree as ET
from zipfile import ZIP_DEFLATED, ZipFile
import json
import os
import re


MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PKG_REL = "http://schemas.openxmlformats.org/package/2006/relationships"
CONTENT = "http://schemas.openxmlformats.org/package/2006/content-types"
XML = "http://www.w3.org/XML/1998/namespace"
INVALID_XML = re.compile("[\x00-\x08\x0b\x0c\x0e-\x1f]")


def preloan_context(application: dict, base_url: str | None = None) -> dict:
    """Prefer the bundled handoff snapshot; use upstream only when configured."""
    if application.get('source_ticket') and application.get('source_qualification'):
        return {'ticket': application['source_ticket'],
                'qualification': application['source_qualification']}
    base_url = base_url or os.getenv('PRELOAN_API_URL', '').strip().removesuffix('/api/workflow')
    if not base_url:
        return {}
    try:
        with urlopen(base_url + "/api/workflow", timeout=2) as response:
            source = json.load(response)
    except (OSError, ValueError, TypeError):
        return {}
    if not isinstance(source, dict):
        return {}
    handoff = source.get("handoff") or {}
    ticket = source.get("ticket") or {}
    if handoff.get("application") != application.get("application"):
        return {}
    if ticket.get("name") != application.get("ticket"):
        return {}
    return source


def _text(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, bool):
        return "是" if value else "否"
    return INVALID_XML.sub("", str(value).replace("模拟", ""))


def _column(index: int) -> str:
    letters = ""
    while index:
        index, remainder = divmod(index - 1, 26)
        letters = chr(65 + remainder) + letters
    return letters


def _xml(element: ET.Element) -> bytes:
    return ET.tostring(element, encoding="utf-8", xml_declaration=True)


def _worksheet(rows: list[list[object]], widths: list[int], headings: set[int]) -> bytes:
    root = ET.Element(f"{{{MAIN}}}worksheet")
    views = ET.SubElement(root, f"{{{MAIN}}}sheetViews")
    view = ET.SubElement(views, f"{{{MAIN}}}sheetView", workbookViewId="0")
    ET.SubElement(view, f"{{{MAIN}}}pane", ySplit="1", topLeftCell="A2", activePane="bottomLeft", state="frozen")
    cols = ET.SubElement(root, f"{{{MAIN}}}cols")
    for index, width in enumerate(widths, 1):
        ET.SubElement(cols, f"{{{MAIN}}}col", min=str(index), max=str(index), width=str(width), customWidth="1")
    data = ET.SubElement(root, f"{{{MAIN}}}sheetData")
    for row_number, values in enumerate(rows, 1):
        row = ET.SubElement(data, f"{{{MAIN}}}row", r=str(row_number))
        for column_number, value in enumerate(values, 1):
            if value is None:
                continue
            address = f"{_column(column_number)}{row_number}"
            style = "1" if row_number in headings else "2" if isinstance(value, float) else "0"
            if isinstance(value, (int, float)) and not isinstance(value, bool):
                cell = ET.SubElement(row, f"{{{MAIN}}}c", r=address, s=style)
                ET.SubElement(cell, f"{{{MAIN}}}v").text = str(value)
            else:
                cell = ET.SubElement(row, f"{{{MAIN}}}c", r=address, s=style, t="inlineStr")
                inline = ET.SubElement(cell, f"{{{MAIN}}}is")
                text = ET.SubElement(inline, f"{{{MAIN}}}t")
                text.set(f"{{{XML}}}space", "preserve")
                text.text = _text(value)
    return _xml(root)


def _styles() -> bytes:
    root = ET.Element(f"{{{MAIN}}}styleSheet")
    fonts = ET.SubElement(root, f"{{{MAIN}}}fonts", count="2")
    font = ET.SubElement(fonts, f"{{{MAIN}}}font")
    ET.SubElement(font, f"{{{MAIN}}}sz", val="11")
    ET.SubElement(font, f"{{{MAIN}}}name", val="Calibri")
    bold = ET.SubElement(fonts, f"{{{MAIN}}}font")
    ET.SubElement(bold, f"{{{MAIN}}}b")
    ET.SubElement(bold, f"{{{MAIN}}}sz", val="11")
    ET.SubElement(bold, f"{{{MAIN}}}name", val="Calibri")
    fills = ET.SubElement(root, f"{{{MAIN}}}fills", count="3")
    ET.SubElement(ET.SubElement(fills, f"{{{MAIN}}}fill"), f"{{{MAIN}}}patternFill", patternType="none")
    ET.SubElement(ET.SubElement(fills, f"{{{MAIN}}}fill"), f"{{{MAIN}}}patternFill", patternType="gray125")
    fill = ET.SubElement(fills, f"{{{MAIN}}}fill")
    pattern = ET.SubElement(fill, f"{{{MAIN}}}patternFill", patternType="solid")
    ET.SubElement(pattern, f"{{{MAIN}}}fgColor", rgb="FFE8E8E8")
    ET.SubElement(pattern, f"{{{MAIN}}}bgColor", indexed="64")
    borders = ET.SubElement(root, f"{{{MAIN}}}borders", count="1")
    ET.SubElement(borders, f"{{{MAIN}}}border")
    cell_style_xfs = ET.SubElement(root, f"{{{MAIN}}}cellStyleXfs", count="1")
    ET.SubElement(cell_style_xfs, f"{{{MAIN}}}xf", numFmtId="0", fontId="0", fillId="0", borderId="0")
    cell_xfs = ET.SubElement(root, f"{{{MAIN}}}cellXfs", count="3")
    ET.SubElement(cell_xfs, f"{{{MAIN}}}xf", numFmtId="0", fontId="0", fillId="0", borderId="0", xfId="0")
    ET.SubElement(cell_xfs, f"{{{MAIN}}}xf", numFmtId="0", fontId="1", fillId="2", borderId="0", xfId="0", applyFill="1")
    ET.SubElement(cell_xfs, f"{{{MAIN}}}xf", numFmtId="4", fontId="0", fillId="0", borderId="0", xfId="0", applyNumberFormat="1")
    cell_styles = ET.SubElement(root, f"{{{MAIN}}}cellStyles", count="1")
    ET.SubElement(cell_styles, f"{{{MAIN}}}cellStyle", name="Normal", xfId="0", builtinId="0")
    return _xml(root)


def _application_rows(application: dict, source: dict) -> tuple[list[list[object]], set[int]]:
    original = application.get("original") or application.get("profile") or {}
    ticket = source.get("ticket") or {}
    check = source.get("qualification") or {}
    product = application.get("product") or {}
    rows: list[list[object]] = [
        ["申请与资格工单摘要", ""],
        ["贷款申请编号", application.get("application", "")],
        ["贷前工单编号", application.get("ticket", "")],
        ["资格核验单编号", check.get("name", "")],
        ["贷前申请工单", ticket.get("case_name", "")],
        ["工单状态", ticket.get("status", "已交接")],
        ["资格核验状态", check.get("status", "已完成贷前交接")],
        ["客户姓名", original.get("customer_name", "")],
        ["客户类型", "受薪客户" if original.get("customer_segment") == "salaried" else "经营客户" if original.get("customer_segment") == "business" else original.get("customer_segment", "")],
        ["联系方式", original.get("phone", "")],
        ["贷款用途", original.get("purpose", "")],
        ["申请金额（元）", original.get("loan_amount")],
        ["申请期限（月）", original.get("repayment_periods")],
        ["确认产品", product.get("name", "")],
        ["产品代码", product.get("code", "")],
        ["贷前交接时间", application.get("source_time", "")],
        ["贷中资料版本", application.get("revision", "")],
        [],
        ["资格核验项目", "结果", "说明"],
    ]
    for item in check.get("checks") or []:
        rows.append([item.get("label", ""), "通过" if item.get("passed") else "未通过", item.get("detail", "")])
    if not check.get("checks"):
        rows.append(["贷前核验明细", "以贷前交接结果为准", "当前导出使用已保存的申请快照；原资格核验明细暂不可读取。"])
    rows.extend([[], ["关联材料", "分类", "状态"]])
    for doc in application.get("documents") or []:
        rows.append([doc.get("name") or doc.get("filename") or "", doc.get("category", ""), doc.get("status", "")])
    return rows, {1, 19, len(rows) - len(application.get("documents") or [])}


def _loan_rows(application: dict) -> tuple[list[list[object]], set[int]]:
    loan = application["loan"]
    terms = application.get("terms") or {}
    decision = application.get("decision") or {}
    contract = application.get("contract") or {}
    opinion = application.get("opinion") or {}
    rows: list[list[object]] = [
        ["贷款信息", ""],
        ["贷款编号", loan.get("name", "")],
        ["来源申请", loan.get("application", "")],
        ["客户", loan.get("customer", "")],
        ["贷款产品", loan.get("product", "")],
        ["贷款金额（元）", loan.get("amount")],
        ["期限（月）", loan.get("months")],
        ["年利率（%）", loan.get("rate")],
        ["贷款状态", loan.get("status", "")],
        ["创建时间", loan.get("time", "")],
        ["授信条件工单", terms.get("name", "")],
        ["参考月供（元）", terms.get("payment")],
        ["授信决策", decision.get("outcome", "")],
        ["决策依据", decision.get("reason", "")],
        ["合同编号", contract.get("name", "")],
        ["合同核对意见", contract.get("note", "")],
        ["审批意见编号", opinion.get("name", "")],
        ["审批意见", opinion.get("text", "")],
        [],
        ["办理记录", "时间", "资料版本"],
    ]
    for item in application.get("history") or []:
        rows.append([item.get("action", ""), item.get("time", ""), item.get("revision", "")])
    return rows, {1, 20}


def _schedule_rows(application: dict) -> tuple[list[list[object]], set[int]]:
    schedule = application["loan"].get("schedule") or []
    rows: list[list[object]] = [["分期还款计划", "", "", "", "", ""],
        ["期数", "应还本金（元）", "应还利息（元）", "应还合计（元）", "剩余本金（元）", "状态"]]
    for item in schedule:
        rows.append([item.get("period"), item.get("principal"), item.get("interest"), item.get("payment"), item.get("balance"), item.get("status", "")])
    rows.append(["合计", round(sum(float(x.get("principal") or 0) for x in schedule), 2),
        round(sum(float(x.get("interest") or 0) for x in schedule), 2),
        round(sum(float(x.get("payment") or 0) for x in schedule), 2), "", ""])
    return rows, {1, 2, len(rows)}


def build_workbook(application: dict, source: dict | None = None) -> bytes:
    """Return a valid XLSX package or reject applications without a loan."""
    if not application.get("loan"):
        raise ValueError("尚未创建贷款，无法下载贷款及还款计划")
    # An accepted application carries the original handoff snapshot. Keep its
    # qualification details available even after the preloan service stops.
    source = source or {
        "ticket": application.get("source_ticket") or {},
        "qualification": application.get("source_qualification") or {},
    }
    sheets = [
        ("申请与资格工单", *_application_rows(application, source), [28, 34, 76]),
        ("贷款信息", *_loan_rows(application), [28, 86, 18]),
        ("分期还款计划", *_schedule_rows(application), [16, 22, 22, 22, 22, 20]),
    ]
    package = BytesIO()
    with ZipFile(package, "w", compression=ZIP_DEFLATED) as archive:
        types = ET.Element(f"{{{CONTENT}}}Types")
        ET.SubElement(types, f"{{{CONTENT}}}Default", Extension="rels", ContentType="application/vnd.openxmlformats-package.relationships+xml")
        ET.SubElement(types, f"{{{CONTENT}}}Default", Extension="xml", ContentType="application/xml")
        ET.SubElement(types, f"{{{CONTENT}}}Override", PartName="/xl/workbook.xml", ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml")
        ET.SubElement(types, f"{{{CONTENT}}}Override", PartName="/xl/styles.xml", ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml")
        for index in range(1, len(sheets) + 1):
            ET.SubElement(types, f"{{{CONTENT}}}Override", PartName=f"/xl/worksheets/sheet{index}.xml", ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml")
        archive.writestr("[Content_Types].xml", _xml(types))
        root_rels = ET.Element(f"{{{PKG_REL}}}Relationships")
        ET.SubElement(root_rels, f"{{{PKG_REL}}}Relationship", Id="rId1", Type=REL + "/officeDocument", Target="xl/workbook.xml")
        archive.writestr("_rels/.rels", _xml(root_rels))
        workbook = ET.Element(f"{{{MAIN}}}workbook")
        workbook_sheets = ET.SubElement(workbook, f"{{{MAIN}}}sheets")
        book_rels = ET.Element(f"{{{PKG_REL}}}Relationships")
        for index, (name, rows, headings, widths) in enumerate(sheets, 1):
            ET.SubElement(workbook_sheets, f"{{{MAIN}}}sheet", name=name, sheetId=str(index), attrib={f"{{{REL}}}id": f"rId{index}"})
            ET.SubElement(book_rels, f"{{{PKG_REL}}}Relationship", Id=f"rId{index}", Type=REL + "/worksheet", Target=f"worksheets/sheet{index}.xml")
            archive.writestr(f"xl/worksheets/sheet{index}.xml", _worksheet(rows, widths, headings))
        ET.SubElement(book_rels, f"{{{PKG_REL}}}Relationship", Id=f"rId{len(sheets) + 1}", Type=REL + "/styles", Target="styles.xml")
        archive.writestr("xl/workbook.xml", _xml(workbook))
        archive.writestr("xl/_rels/workbook.xml.rels", _xml(book_rels))
        archive.writestr("xl/styles.xml", _styles())
    return package.getvalue()
