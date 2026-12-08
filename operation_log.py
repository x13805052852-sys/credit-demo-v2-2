"""统一操作记录（留痕）：页面操作与使用助手代执行的写操作都记录，可被助手查询。

只增不删（仅按容量滚动淘汰最旧记录），存储复用 demo 的 SQLite records 表（kind='oplog'）。
助手可查询（“操作记录/刚才做了什么”），也可协助补录（“帮我记一条操作”→确认卡片→执行）。
"""
from __future__ import annotations

import json
import uuid
from datetime import datetime

import workflow

KIND = 'oplog'
CAP = 300  # 最多保留最近 300 条

# 页面接口 → 业务动作名（未列出的用路径尾段）
_PAGE_LABELS = {
    'lead': '保存营销线索', 'qualify': '发起资格核验', 'handoff': '确认生成贷款申请',
    'reopen': '重新打开申请', 'profile': '保存客户资料', 'upload': '上传证明材料',
    'review': '复核核验项', 'select': '确认产品选择', 'submit': '提交申请资料',
    'document-category': '识别材料类别', 'analyse': '运行产品匹配分析',
    'intake': '接收贷前申请', 'correct-application': '修正申请资料', 'edit': '修改申请资料',
    'score': '运行信用风险评估', 'preview-score': '预览信用评分', 'restart-score': '开启新一轮评分',
    'decide': '执行授信决策', 'choose-amount': '选择额度方案', 'confirm': '确认授信条件',
    'contract': '生成合同', 'contract-upload': '上传合同模板', 'contract-confirm': '确认合同核对',
    'opinion': '生成审批意见', 'opinion-confirm': '确认审批意见', 'disburse': '创建贷款并放款',
    'repayment': '登记还款', 'correct-repayment': '更正还款登记', 'adjust-allocation': '调整还款分配',
    'import-bank-entries': '导入到账流水', 'verify-bank-entry': '核对到账流水',
    'assess': '逾期判断', 'strategy': '形成催收策略', 'closure': '办理结清',
    'switch-case': '切换贷款案例', 'knowledge/review': '保存贷后知识记录',
}

_RESULT_KEYS = ('loan_id', 'application', 'ticket', 'name', 'id')


def _now() -> str:
    return datetime.now().strftime('%Y-%m-%dT%H:%M:%S')


def record(module: str, action: str, detail: str = '', *, operator: str = '',
           source: str = '页面操作', ref: str = '') -> dict:
    entry = {
        'id': 'OP-' + uuid.uuid4().hex[:10].upper(),
        'time': _now(),
        'module': str(module or '其他'),
        'action': str(action or '操作'),
        'detail': str(detail or '')[:200],
        'operator': str(operator or '').strip() or '经办人',
        'source': str(source or '页面操作'),
    }
    if ref:
        entry['ref'] = str(ref)[:80]
    with workflow.LOCK, workflow.db() as con:
        workflow.save(con, KIND, entry['id'], entry)
        con.execute(
            "DELETE FROM records WHERE kind=? AND id NOT IN "
            "(SELECT id FROM records WHERE kind=? ORDER BY rowid DESC LIMIT ?)",
            (KIND, KIND, CAP))
    return entry


def record_page(path: str, body: dict | None, result=None) -> dict | None:
    """页面写操作统一落痕；失败静默（留痕不应影响业务请求本身）。"""
    try:
        tail = str(path or '').rsplit('/', 1)[-1].replace('api/', '')
        action = _PAGE_LABELS.get(tail) or _PAGE_LABELS.get(str(path or '').rsplit('/api/', 1)[-1]) or tail
        if path.startswith('/api/workflow/'):
            module = '贷前'
        elif path.startswith('/api/midloan/'):
            module = '贷中'
        elif path.startswith('/api/postloan/'):
            module = '贷后'
        else:
            module = '其他'
        detail = ''
        if isinstance(result, dict):
            for key in _RESULT_KEYS:
                value = result.get(key)
                if isinstance(value, str) and value:
                    detail = value
                    break
        operator = ''
        if isinstance(body, dict):
            operator = str(body.get('operator') or '').strip()
        return record(module, action, detail, operator=operator, source='页面操作')
    except Exception:
        return None


def recent(limit: int = 10, module: str | None = None) -> list[dict]:
    limit = max(1, min(50, int(limit or 10)))
    with workflow.db() as con:
        rows = con.execute(
            "SELECT payload FROM records WHERE kind=? ORDER BY rowid DESC LIMIT ?",
            (KIND, CAP)).fetchall()
    entries = [json.loads(r[0]) for r in rows]
    if module:
        entries = [e for e in entries if e.get('module') == module]
    return entries[:limit]


def add_manual(body: dict) -> dict:
    """人工补录一条操作记录（页面接口或助手卡片调用）。"""
    if not isinstance(body, dict):
        raise ValueError('请求体格式无效')
    action = str(body.get('action') or '').strip()
    if not action:
        raise ValueError('请填写操作摘要')
    module = str(body.get('module') or '').strip() or '其他'
    return record(module, action, str(body.get('detail') or '').strip(),
                  operator=str(body.get('operator') or '').strip(),
                  source='人工补录')
