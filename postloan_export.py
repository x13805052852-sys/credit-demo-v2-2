"""Closure certificate and repayment ledger as a small, formula-safe XLSX."""
from __future__ import annotations

from io import BytesIO
from zipfile import ZIP_DEFLATED, ZipFile
from xml.etree import ElementTree as ET

from xlsx_export import MAIN, REL, PKG_REL, CONTENT, _xml, _worksheet, _styles


def build_closure_workbook(view: dict) -> bytes:
    case = view.get('case') or {}
    closure = case.get('closure')
    if not closure:
        raise ValueError('贷款尚未结清，不能下载结清证明')
    summary = view.get('summary') or {}
    if float(summary.get('remaining_total') or 0) != 0:
        raise ValueError('结清余额异常，请先核对还款流水')
    schedule = case.get('schedule') or []
    receipts = case.get('receipts') or []
    evidence_by_id = {item['id']: item for item in case.get('bank_entries') or []}
    rows_certificate = [
        ['贷款结清证明及登记依据', '内容'],
        ['贷款编号', case.get('loan_id')],
        ['贷款申请', case.get('application')],
        ['客户', case.get('customer')],
        ['产品', case.get('product')],
        ['放款本金（元）', case.get('amount')],
        ['放款日期', case.get('disbursed_at')],
        ['结清日期', closure.get('as_of')],
        ['累计登记实收（元）', summary.get('paid_amount')],
        ['计划剩余本金（元）', summary.get('outstanding_principal')],
        ['计划剩余利息（元）', summary.get('unpaid_interest')],
        ['登记交易笔数', len(receipts)],
        ['结清编号', closure.get('name')],
        ['数据口径', '仅基于本地还款登记台账的已登记实收与原计划本金利息；不构成银行资金凭证'],
        ['到账凭证口径', '文件由人工导入和核对；人员名称尚未接入机构身份认证'],
    ]
    rows_schedule = [[
        '期次', '到期日', '应还本金', '应还利息', '计划应还',
        '实收本金', '实收利息', '剩余应还', '状态']]
    for row in schedule:
        rows_schedule.append([
            row.get('period'), row.get('due_date'),
            row.get('principal_due'), row.get('interest_due'),
            row.get('total_due'), row.get('principal_paid'),
            row.get('interest_paid'), row.get('remaining_total'), row.get('status')])
    rows_receipts = [[
        '交易流水号', '到账日期', '登记时间', '金额', '渠道',
        '经办人', '分配方式', '对应期次及金额', '凭证状态',
        '来源文件 SHA256', '核对人', '跨期指定原因', '跨期复核人', '备注']]
    rows_allocations = [[
        '交易流水号', '到账日期', '期次', '分配金额', '抵扣利息',
        '抵扣本金', '渠道', '经办人']]
    for receipt in receipts:
        evidence = evidence_by_id.get(receipt.get('bank_entry_id')) or {}
        allocations = receipt.get('allocations') or []
        detail = '；'.join(f'第{item.get("period")}期 {item.get("amount")}元'
                          for item in allocations)
        rows_receipts.append([
            receipt.get('reference'), receipt.get('received_at'),
            receipt.get('created_at'), receipt.get('amount'),
            receipt.get('channel'), receipt.get('operator'),
            '最早未还期次优先' if receipt.get('allocation') == 'oldest' else '指定期次',
            detail, receipt.get('evidence_status') or '旧版手工登记',
            evidence.get('source_hash'), evidence.get('reviewed_by'),
            receipt.get('manual_override_reason'), receipt.get('manual_override_reviewer'),
            receipt.get('note')])
        for item in allocations:
            rows_allocations.append([
                receipt.get('reference'), receipt.get('received_at'),
                item.get('period'), item.get('amount'), item.get('interest'),
                item.get('principal'), receipt.get('channel'), receipt.get('operator')])
    rows_voided = [['原交易流水号', '原到账日期', '原金额', '更正时间', '更正经办人', '更正原因']]
    for receipt in case.get('voided_receipts') or []:
        rows_voided.append([receipt.get('reference'), receipt.get('received_at'),
                            receipt.get('amount'), receipt.get('voided_at'),
                            receipt.get('void_operator'), receipt.get('void_reason')])
    rows_adjusted = [['记录类型', '交易流水号', '调整时间', '调整前分配',
                      '调整后分配', '经办人', '复核人', '调整原因']]
    def allocation_text(parts):
        return '；'.join(f'第{item.get("period")}期 {item.get("amount")}元'
                        for item in parts or [])
    for event in case.get('history') or []:
        if event.get('action') != '调整收款分配':
            continue
        rows_adjusted.append([
            '目标流水', event.get('reference'), event.get('time'),
            allocation_text(event.get('before')), allocation_text(event.get('after')),
            event.get('operator'), event.get('reviewer'), event.get('reason'),
        ])
        for change in event.get('reallocated') or []:
            rows_adjusted.append([
                '受影响后续流水', change.get('reference'), event.get('time'),
                allocation_text(change.get('before')), allocation_text(change.get('after')),
                event.get('operator'), event.get('reviewer'), event.get('reason'),
            ])
    sheets = [
        ('结清证明', rows_certificate, {1}, [30, 88]),
        ('还款计划', rows_schedule, {1}, [12, 18, 18, 18, 18, 18, 18, 18, 16]),
        ('实收交易流水', rows_receipts, {1}, [25, 18, 22, 18, 18, 18, 20, 66, 22, 66, 20, 34, 20, 50]),
        ('逐期分配明细', rows_allocations, {1}, [25, 18, 12, 18, 18, 18, 18, 18]),
        ('分配调整记录', rows_adjusted, {1}, [22, 25, 22, 66, 66, 22, 22, 66]),
        ('作废登记', rows_voided, {1}, [25, 18, 18, 22, 22, 66]),
    ]
    package = BytesIO()
    with ZipFile(package, 'w', compression=ZIP_DEFLATED) as archive:
        types = ET.Element(f'{{{CONTENT}}}Types')
        ET.SubElement(types, f'{{{CONTENT}}}Default', Extension='rels',
                      ContentType='application/vnd.openxmlformats-package.relationships+xml')
        ET.SubElement(types, f'{{{CONTENT}}}Default', Extension='xml', ContentType='application/xml')
        ET.SubElement(types, f'{{{CONTENT}}}Override', PartName='/xl/workbook.xml',
                      ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml')
        ET.SubElement(types, f'{{{CONTENT}}}Override', PartName='/xl/styles.xml',
                      ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml')
        for index in range(1, len(sheets) + 1):
            ET.SubElement(types, f'{{{CONTENT}}}Override',
                          PartName=f'/xl/worksheets/sheet{index}.xml',
                          ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml')
        archive.writestr('[Content_Types].xml', _xml(types))
        root_rels = ET.Element(f'{{{PKG_REL}}}Relationships')
        ET.SubElement(root_rels, f'{{{PKG_REL}}}Relationship', Id='rId1',
                      Type=REL + '/officeDocument', Target='xl/workbook.xml')
        archive.writestr('_rels/.rels', _xml(root_rels))
        workbook = ET.Element(f'{{{MAIN}}}workbook')
        workbook_sheets = ET.SubElement(workbook, f'{{{MAIN}}}sheets')
        book_rels = ET.Element(f'{{{PKG_REL}}}Relationships')
        for index, (name, rows, headings, widths) in enumerate(sheets, 1):
            ET.SubElement(workbook_sheets, f'{{{MAIN}}}sheet', name=name,
                          sheetId=str(index), attrib={f'{{{REL}}}id': f'rId{index}'})
            ET.SubElement(book_rels, f'{{{PKG_REL}}}Relationship', Id=f'rId{index}',
                          Type=REL + '/worksheet', Target=f'worksheets/sheet{index}.xml')
            archive.writestr(f'xl/worksheets/sheet{index}.xml',
                             _worksheet(rows, widths, headings))
        ET.SubElement(book_rels, f'{{{PKG_REL}}}Relationship',
                      Id=f'rId{len(sheets) + 1}', Type=REL + '/styles', Target='styles.xml')
        archive.writestr('xl/workbook.xml', _xml(workbook))
        archive.writestr('xl/_rels/workbook.xml.rels', _xml(book_rels))
        archive.writestr('xl/styles.xml', _styles())
    return package.getvalue()
