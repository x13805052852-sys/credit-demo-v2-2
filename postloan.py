"""V10 local post-loan workflow with receipt evidence and auditable decisions.

This is a local demonstration ledger. It records receipts; it never transfers money.
"""
from __future__ import annotations

import calendar
import base64
import copy
import csv
import hashlib
import io
import json
import uuid
from datetime import date, timedelta
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from pathlib import Path

import midloan
import workflow as w


CENT = Decimal('0.01')
OVERDUE_DEMO_LOAN_ID = 'LOAN-OVERDUE-2026-00001'
MATURED_DEMO_LOAN_ID = 'LOAN-MATURED-2026-00001'
CLOSED_DEMO_LOAN_ID = 'LOAN-CLOSED-2026-00001'
STAGES = [
    ('repayment-management', '还款计划与还款登记'),
    ('overdue-detection', '是否逾期'),
    ('normal-postloan-management', '正常贷后管理'),
    ('ai-collection-strategy', '催收策略建议'),
    ('ai-compliance-script', '沟通话术草稿'),
    ('ai-npl-disposal', '人工处置建议'),
    ('loan-closure', '贷款结清'),
    ('postloan-analytics', '贷后数据与效果分析'),
    ('model-policy-evaluation', '模型与策略复盘'),
]
LOCAL_POLICY = {
    'version': 'postloan-local-2026-10-09',
    'source': '本地规则；未接入银行催收模型或自动触达接口',
    'dpd_tiers': 'M0：0–7 天；M1：8–30 天；M2：31–60 天；M3+：61 天及以上',
    'disposal_gate': '逾期不足 30 天仅持续催收；30 天起可建议重组评估；60 天起可建议专项处置，均需人工审批',
}


def money(value, label='金额'):
    if isinstance(value, bool):
        raise ValueError(f'{label}必须是有效数字')
    try:
        result = Decimal(str(value))
        if not result.is_finite():
            raise InvalidOperation
        return result.quantize(CENT, rounding=ROUND_HALF_UP)
    except (InvalidOperation, ValueError, TypeError):
        raise ValueError(f'{label}必须是有效数字')


def yuan(value):
    return float(value.quantize(CENT, rounding=ROUND_HALF_UP))


def day(value, label):
    try:
        if not isinstance(value, str) or len(value) != 10:
            raise ValueError
        return date.fromisoformat(value)
    except (ValueError, TypeError):
        raise ValueError(f'{label}格式应为 YYYY-MM-DD')


def required(body, key, label):
    value = str(body.get(key) or '').strip()
    if not value:
        raise ValueError(f'请填写{label}')
    return value


def next_month(anchor: date, months: int) -> date:
    # Demo contract rule: first instalment one calendar month after disbursement;
    # retain the disbursement day, clamped to the target month's last day.
    month = anchor.month - 1 + months
    year = anchor.year + month // 12
    month = month % 12 + 1
    return date(year, month, min(anchor.day, calendar.monthrange(year, month)[1]))


def source():
    # 优先读取当前贷中已放款贷款（动态交接）；不可用时回退到打包快照。
    try:
        current = midloan.state()
        loan = current.get('loan') or {}
        if loan.get('status') == '已放款':
            return {
                'loan': copy.deepcopy(loan),
                'application': current.get('application'),
                'terms': copy.deepcopy(current.get('terms')),
                'score': copy.deepcopy(current.get('score')),
                'decision': copy.deepcopy(current.get('decision')),
                'demo_scenario': 'NORMAL',
            }
    except Exception:
        pass
    snapshot = Path(__file__).resolve().parent / 'data' / 'loan-source.json'
    return json.loads(snapshot.read_text(encoding='utf-8')) if snapshot.is_file() else None


def overdue_demo_source():
    """A separate, explicitly fictional overdue case; never alters the mid-loan loan."""
    amount = Decimal('120000.00')
    rate = Decimal('9.2')
    monthly_rate = rate / Decimal(1200)
    months = 12
    instalment = (amount * monthly_rate /
                  (1 - (1 + monthly_rate) ** (-months))).quantize(
                      CENT, rounding=ROUND_HALF_UP)
    balance = amount
    schedule = []
    for period in range(1, months + 1):
        interest = (balance * monthly_rate).quantize(CENT, rounding=ROUND_HALF_UP)
        principal = balance if period == months else min(balance, instalment - interest)
        balance -= principal
        schedule.append({'period': period, 'principal': yuan(principal),
                         'interest': yuan(interest), 'payment': yuan(principal + interest),
                         'balance': yuan(balance), 'status': '待还款'})
    loan = {'name': OVERDUE_DEMO_LOAN_ID,
            'application': 'ACC-LOAP-2026-OD-00001',
            'customer': '王磊', 'product': '小微经营贷',
            'amount': yuan(amount), 'months': months, 'rate': yuan(rate),
            'status': '已放款', 'schedule': schedule,
            'time': '2026-07-20T10:00:00'}
    return {'loan': loan, 'application': loan['application'],
            'terms': {'customer': loan['customer'], 'product': loan['product'],
                      'amount': loan['amount'], 'months': months, 'rate': loan['rate']},
            'score': None, 'decision': None,
            'demo_scenario': 'OVERDUE', 'demo_only': True}


def matured_demo_source():
    """A fictional matured contract so settlement can be exercised without future dates."""
    schedule = [
        {'period': 1, 'due_date': '2026-06-15', 'principal': 10000, 'interest': 100},
        {'period': 2, 'due_date': '2026-07-15', 'principal': 10000, 'interest': 90},
        {'period': 3, 'due_date': '2026-08-15', 'principal': 10000, 'interest': 80},
    ]
    loan = {'name': MATURED_DEMO_LOAN_ID, 'application': 'ACC-LOAP-2026-MD-00001',
            'customer': '李静', 'product': '短期贷款', 'amount': 30000,
            'months': 3, 'status': '已放款',
            'schedule': schedule, 'time': '2026-05-15T10:00:00',
            'grace_days': 0}
    return {'loan': loan, 'application': loan['application'],
            'terms': {'customer': loan['customer'], 'product': loan['product'],
                      'amount': loan['amount'], 'months': 3},
            'score': None, 'decision': None,
            'demo_scenario': 'MATURED', 'demo_only': True}


def closed_demo_source():
    """A complete fictional repayment cycle for read-only post-closure review."""
    schedule = []
    for period, interest in enumerate((300, 250, 200, 150, 100, 50), 1):
        schedule.append({'period': period, 'due_date': f'2026-{period + 2:02d}-15',
                         'principal': 10000, 'interest': interest})
    loan = {'name': CLOSED_DEMO_LOAN_ID,
            'application': 'ACC-LOAP-2026-CL-00001',
            'customer': '赵宁', 'product': '分期贷款',
            'amount': 60000, 'months': 6, 'rate': 6.0,
            'status': '已放款', 'time': '2026-02-15T10:00:00',
            'grace_days': 0, 'schedule': schedule}
    return {'loan': loan, 'application': loan['application'],
            'terms': {'customer': loan['customer'], 'product': loan['product'],
                      'amount': loan['amount'], 'months': 6, 'rate': 6.0},
            'score': None, 'decision': None,
            'demo_scenario': 'CLOSED', 'demo_only': True}


def new_case(upstream):
    loan = upstream['loan']
    loan_id = str(loan.get('name') or '').strip()
    if not loan_id:
        raise ValueError('贷中放款记录缺少贷款编号')
    disbursed = day(str(loan.get('time') or '')[:10], '放款日期')
    raw_schedule = loan.get('schedule') or []
    if not raw_schedule:
        raise ValueError('贷中放款记录没有还款计划')
    schedule = []
    expected = 1
    due_dates_from_contract = bool(raw_schedule) and all(raw.get('due_date') for raw in raw_schedule)
    for raw in raw_schedule:
        period = int(raw.get('period') or 0)
        if period != expected:
            raise ValueError('放款计划期次不连续，请核对贷中记录')
        principal = money(raw.get('principal'), '计划本金')
        interest = money(raw.get('interest'), '计划利息')
        if principal < 0 or interest < 0:
            raise ValueError('放款计划金额不能为负数')
        schedule.append({
            'period': period,
            'due_date': (day(raw['due_date'], '合同到期日').isoformat()
                         if due_dates_from_contract else next_month(disbursed, period).isoformat()),
            'principal_due': yuan(principal),
            'interest_due': yuan(interest),
            'total_due': yuan(principal + interest),
        })
        expected += 1
    amount = money(loan.get('amount'), '放款金额')
    if abs(sum((money(x['principal_due']) for x in schedule), Decimal(0)) - amount) > CENT:
        raise ValueError('放款计划本金合计与贷款金额不一致')
    grace_days, grace_source = _grace_policy(upstream)
    return {
        'loan_id': loan_id,
        'application': loan.get('application') or upstream.get('application'),
        'customer': loan.get('customer'),
        'product': loan.get('product'),
        'disbursed_at': disbursed.isoformat(),
        'amount': yuan(amount),
        'rate': loan.get('rate'),
        'months': len(schedule),
        'due_date_rule': ('按贷中合同还款计划的逐期到期日'
                          if due_dates_from_contract else
                          '放款后首个自然月同日为首期到期日；不足该日期的月份取月末，此后逐月顺延。本地推算口径。'),
        'due_date_source': '贷中合同还款计划' if due_dates_from_contract else '本地推算（上游未提供合同到期日）',
        'grace_days': grace_days,
        'grace_source': grace_source,
        'schedule': schedule,
        'payments': [],
        'receipts': [],
        'bank_entries': [],
        'voided_receipts': [],
        'assessments': [],
        'normal_reviews': [],
        'followup_completions': [],
        'strategies': [],
        'contact_drafts': [],
        'contacts': [],
        'disposals': [],
        'closure': None,
        'evaluations': [],
        'history': [{'action': ('建立贷后贷款记录' if upstream.get('demo_only')
                                else '接收贷中放款记录'),
                     'time': w.now(), 'loan_id': loan_id}],
        'source_snapshot': upstream,
        'demo_scenario': upstream.get('demo_scenario') or 'NORMAL',
        'demo_only': upstream.get('demo_only') is True,
    }


def _grace_policy(upstream):
    loan = upstream.get('loan') or {}
    terms = upstream.get('terms') or {}
    for label, raw in (('放款记录', loan.get('grace_days')),
                       ('授信条款', terms.get('grace_days'))):
        if raw is None or raw == '':
            continue
        try:
            value = int(raw)
        except (ValueError, TypeError):
            raise ValueError(f'{label}宽限天数不是有效整数')
        if value < 0 or value > 30:
            raise ValueError(f'{label}宽限天数必须在 0 至 30 天之间')
        return value, label
    return 0, '本地固定口径（上游未提供合同宽限期）'


def _ledger(case, as_of: date | None = None):
    rows = []
    for base in case['schedule']:
        period = base['period']
        relevant = [p for p in case['payments'] if p['period'] == period
                    and (as_of is None or day(p['received_at'], '入账日期') <= as_of)]
        principal_paid = sum((money(p['principal']) for p in relevant), Decimal(0))
        interest_paid = sum((money(p['interest']) for p in relevant), Decimal(0))
        principal_due = money(base['principal_due'])
        interest_due = money(base['interest_due'])
        remaining_principal = max(Decimal(0), principal_due - principal_paid)
        remaining_interest = max(Decimal(0), interest_due - interest_paid)
        status = ('已结清' if remaining_principal + remaining_interest == 0
                  else '部分还款' if principal_paid + interest_paid > 0 else '待还款')
        rows.append({**base, 'principal_paid': yuan(principal_paid),
                     'interest_paid': yuan(interest_paid),
                     'total_paid': yuan(principal_paid + interest_paid),
                     'remaining_principal': yuan(remaining_principal),
                     'remaining_interest': yuan(remaining_interest),
                     'remaining_total': yuan(remaining_principal + remaining_interest),
                     'status': status})
    return rows


def _ledger_fingerprint(case):
    encoded = json.dumps(case['payments'], ensure_ascii=False, sort_keys=True,
                         separators=(',', ':')).encode('utf-8')
    return hashlib.sha256(encoded).hexdigest()


def _assessment_current(case, assessment):
    if not assessment:
        return False
    fingerprint = assessment.get('ledger_fingerprint')
    return (fingerprint == _ledger_fingerprint(case) if fingerprint
            else assessment.get('ledger_revision') == len(case['payments']))


def _dpd_tier(dpd):
    return 'M0' if dpd <= 7 else 'M1' if dpd <= 30 else 'M2' if dpd <= 60 else 'M3+'


def _current_assessment_indices(case):
    """Daily recalculation must not erase work while the ledger and tier are unchanged."""
    latest = case['assessments'][-1] if case['assessments'] else None
    if not _assessment_current(case, latest):
        return []
    result = []
    for index, candidate in enumerate(case['assessments']):
        same_ledger = (candidate.get('ledger_fingerprint') == latest.get('ledger_fingerprint')
                       if candidate.get('ledger_fingerprint') and latest.get('ledger_fingerprint')
                       else candidate.get('ledger_revision') == latest.get('ledger_revision'))
        if (same_ledger and candidate['route'] == latest['route']
                and candidate['grace_days'] == latest['grace_days']
                and (latest['route'] != '逾期处置'
                     or _dpd_tier(candidate['dpd']) == _dpd_tier(latest['dpd']))):
            result.append(index)
    return result


def _summary(case, as_of: date, grace_days: int = 0):
    rows = _ledger(case, as_of)
    unpaid = [r for r in rows if money(r['remaining_total']) > 0]
    overdue = [r for r in unpaid if (as_of - day(r['due_date'], '到期日')).days > grace_days]
    first_overdue = min((day(r['due_date'], '到期日') for r in overdue), default=None)
    outstanding = sum((money(r['remaining_principal']) for r in rows), Decimal(0))
    interest = sum((money(r['remaining_interest']) for r in rows), Decimal(0))
    paid = sum((money(p['amount']) for p in case['payments']
                if day(p['received_at'], '入账日期') <= as_of), Decimal(0))
    return {
        'outstanding_principal': yuan(outstanding),
        'unpaid_interest': yuan(interest),
        'remaining_total': yuan(outstanding + interest),
        'next_due_date': min((r['due_date'] for r in unpaid), default=None),
        'next_future_due_date': min((r['due_date'] for r in unpaid
                                     if day(r['due_date'], '到期日') > as_of), default=None),
        'dpd': max(0, (as_of - first_overdue).days - grace_days) if first_overdue else 0,
        'overdue_amount': yuan(sum((money(r['remaining_total']) for r in overdue), Decimal(0))),
        'route': '逾期处置' if overdue else '正常贷后管理',
        'as_of': as_of.isoformat(),
        'loan_status': '已结清' if case.get('closure') else '已放款',
        'paid_amount': yuan(paid),
    }


def _lifecycle(case, as_of: date):
    rows = _ledger(case, as_of)
    running_due = Decimal(0)
    result = []
    grace_days = case['assessments'][-1]['grace_days'] if case['assessments'] else case.get('grace_days', 0)
    for row in rows:
        due = day(row['due_date'], '到期日')
        overdue_after = due + timedelta(days=grace_days)
        payments = [item for item in case['payments']
                    if item['period'] == row['period']
                    and day(item['received_at'], '到账日期') <= as_of]
        last_paid = max((item['received_at'] for item in payments), default=None)
        running_due += money(row['total_due'])
        paid_by_due = sum((money(item['amount']) for item in case['payments']
                           if day(item['received_at'], '到账日期') <= min(as_of, due)), Decimal(0))
        if money(row['remaining_total']) == 0:
            status = ('按期结清' if last_paid and day(last_paid, '到账日期') <= due else
                      '宽限期内结清' if last_paid and day(last_paid, '到账日期') <= overdue_after else
                      '逾期后补齐')
        elif due > as_of:
            status = '未到期'
        elif overdue_after >= as_of:
            status = '到期待还' if due == as_of else '宽限期内'
        else:
            status = '逾期中'
        result.append({**row, 'last_paid_at': last_paid, 'cycle_status': status,
                       'cumulative_due': yuan(running_due),
                       'cumulative_received_by_due': yuan(paid_by_due),
                       'future_period': due > as_of})
    return result


def _clock(case):
    if case.get('closure'):
        return day(case['closure']['as_of'], '结清日期')
    latest = case['assessments'][-1] if case['assessments'] else None
    if latest and latest.get('calculation_mode') == 'automatic':
        return max(date.today(), day(case['disbursed_at'], '放款日期'))
    dates = ([day(latest['as_of'], '评估日期')] if latest else [date.today()])
    dates.extend(day(p['received_at'], '入账日期') for p in case['payments'])
    if case.get('closure'):
        dates.append(day(case['closure']['as_of'], '结清日期'))
    return max(dates)


def _analytics(case, summary):
    today = day(summary['as_of'], '统计日期')
    grace = case['assessments'][-1]['grace_days'] if case['assessments'] else case.get('grace_days', 0)
    ledger = _ledger(case, today)
    due = [r for r in ledger if day(r['due_date'], '到期日') <= today]
    scheduled = sum((money(r['total_due']) for r in due), Decimal(0))
    # Collection rate compares the same due instalments on both sides.
    # Advance payments allocated to future periods must not inflate this ratio.
    due_periods = {r['period'] for r in due}
    received = sum((money(p['amount']) for p in case['payments']
                    if p['period'] in due_periods
                    and day(p['received_at'], '入账日期') <= today), Decimal(0))
    all_received = sum((money(p['amount']) for p in case['payments']
                        if day(p['received_at'], '入账日期') <= today), Decimal(0))
    on_time = 0
    historical_overdue = 0
    cured_overdue = 0
    for row in due:
        on_date = _ledger(case, day(row['due_date'], '到期日'))[row['period'] - 1]
        if money(on_date['remaining_total']) == 0:
            on_time += 1
        cutoff = day(row['due_date'], '到期日') + timedelta(days=grace)
        if today > cutoff:
            at_cutoff = _ledger(case, cutoff)[row['period'] - 1]
            if money(at_cutoff['remaining_total']) > 0:
                historical_overdue += 1
                if money(row['remaining_total']) == 0:
                    cured_overdue += 1
    def counts(rows, field):
        output = {}
        for item in rows:
            key = str(item.get(field) or '未记录')
            output[key] = output.get(key, 0) + 1
        return output
    return {
        'sample_size': 1,
        'period': today.strftime('%Y-%m'),
        'scheduled_amount': yuan(scheduled),
        'received_amount': yuan(received),
        'all_received_amount': yuan(all_received),
        'collection_rate': round(float(received / scheduled * 100), 2) if scheduled else None,
        'receipt_count': len(case.get('receipts') or []),
        'strategy_count': len(case['strategies']),
        'contact_count': len(case['contacts']),
        'successful_contact_count': sum(1 for c in case['contacts']
                                        if '已联系' in c['result'] or '已接听' in c['result']),
        'disposal_count': len(case['disposals']),
        'normal_review_count': len(case['normal_reviews']),
        'strategy_levels': counts(case['strategies'], 'level'),
        'contact_results': counts(case['contacts'], 'result'),
        'disposal_choices': counts(case['disposals'], 'choice'),
        'on_time_periods': on_time,
        'overdue_periods': sum(1 for r in due if money(r['remaining_total']) > 0
                               and (today - day(r['due_date'], '到期日')).days > grace),
        'historical_overdue_periods': historical_overdue,
        'cured_overdue_periods': cured_overdue,
        'historical_overdue_status': ('无历史逾期' if historical_overdue == 0 else
                                      '曾逾期且已全部补齐' if cured_overdue == historical_overdue
                                      else '曾逾期且仍有未补齐期次'),
        'historical_overdue_grace_days': grace,
        'max_recorded_dpd': max((int(a['dpd']) for a in case['assessments']), default=0),
        'days_past_due': summary['dpd'],
        'closed_count': 1 if case.get('closure') else 0,
        'model_metrics_status': '样本不足',
        'model_metrics': None,
        'event_timeline': copy.deepcopy(case['history']),
        'events': [
            {'title': '读取放款与还款计划', 'detail': f'{case["loan_id"]}，共 {case["months"]} 期'},
            {'title': '汇总已到期计划对应的实际到账', 'detail': f'{len(case.get("receipts") or [])} 笔交易流水，已到期计划累计实收 {yuan(received):,.2f} 元'},
            {'title': '核对统计范围', 'detail': '当前只有 1 笔贷款，不能计算 AUC、PSI 或组合正常率'},
        ],
    }


def _stages(case, summary):
    latest = case['assessments'][-1] if case['assessments'] else None
    assessed = _assessment_current(case, latest)
    normal = assessed and latest['route'] == '正常贷后管理'
    overdue = assessed and latest['route'] == '逾期处置'
    current_indices = set(_current_assessment_indices(case))
    reviewed = normal and any(r['assessment_index'] in current_indices for r in case['normal_reviews'])
    valid_strategies = [i for i, r in enumerate(case['strategies'])
                        if r['assessment_index'] in current_indices]
    strategized = overdue and bool(valid_strategies)
    strategy_index = valid_strategies[-1] if valid_strategies else -1
    valid_contacts = [i for i, r in enumerate(case['contacts'])
                      if r['assessment_index'] in current_indices
                      and r.get('strategy_index', strategy_index) == strategy_index
                      and r.get('human_confirmed') is True]
    contact_index = valid_contacts[-1] if valid_contacts else -1
    contacted = overdue and strategized and bool(valid_contacts)
    disposed = overdue and contacted and any(
        r['assessment_index'] in current_indices
        and r.get('contact_index', contact_index) == contact_index
        for r in case['disposals'])
    can_close = summary['remaining_total'] == 0
    statuses = [
        '已完成' if case['closure'] else '循环办理' if case['receipts'] else '可办理',
        '已完成' if assessed else '可办理',
        '已完成' if reviewed else '可办理' if normal else '待办理',
        '已完成' if strategized else '可办理' if overdue else '待办理',
        '已完成' if contacted else '可办理' if overdue and strategized else '待办理',
        '已完成' if disposed else '可办理' if overdue and contacted else '待办理',
        '已完成' if case['closure'] else '可办理' if can_close else '待办理',
        '已完成' if case['closure'] else '可查看',
        '候选已记录' if case['evaluations'] else '可办理' if case['closure'] else '待办理',
    ]
    return [{'key': key, 'label': label, 'status': statuses[i]}
            for i, (key, label) in enumerate(STAGES)]


def _view(case):
    if case is None:
        return {'case': None, 'source': None, 'summary': None,
                'analytics': None, 'stages': [{'key': key, 'label': label, 'status': '待办理'}
                                            for key, label in STAGES]}
    as_of = _clock(case)
    grace = case['assessments'][-1]['grace_days'] if case['assessments'] else case.get('grace_days', 0)
    output = copy.deepcopy(case)
    output['schedule'] = _ledger(case, as_of)
    for row in output['schedule']:
        if (money(row['remaining_total']) > 0
                and (as_of - day(row['due_date'], '到期日')).days > grace):
            row['status'] = '逾期'
    output['ledger_fingerprint'] = _ledger_fingerprint(case)
    upstream = output.pop('source_snapshot')
    summary = _summary(case, as_of, grace)
    return {'case': output, 'source': upstream, 'summary': summary,
            'analytics': _analytics(case, summary), 'stages': _stages(case, summary),
            'current_assessment_indices': _current_assessment_indices(case),
            'followup_tasks': _followup_tasks(case), 'local_policy': LOCAL_POLICY,
            'lifecycle': _lifecycle(case, as_of)}


def _followup_tasks(case):
    tasks = []
    for index, review in enumerate(case.get('normal_reviews') or [], 1):
        due = review.get('next_review_date')
        if due:
            tasks.append({'id': f'NORMAL-{index}', 'type': '贷后检查',
                          'due_date': due, 'detail': review.get('note') or '核对客户情况',
                          'route': 'overdue-detection'})
    for index, contact in enumerate(case.get('contacts') or [], 1):
        due = contact.get('promise_date')
        if due:
            tasks.append({'id': f'PROMISE-{index}', 'type': '承诺还款跟进',
                          'due_date': due, 'detail': contact.get('next_task') or '核对承诺到账',
                          'route': 'ai-compliance-script'})
    completions = {item['task_id']: item for item in case.get('followup_completions') or []}
    for task in tasks:
        due = day(task['due_date'], '跟进日期')
        task['completion'] = completions.get(task['id'])
        task['status'] = ('已完成' if task['completion'] else '已逾期' if due < date.today()
                          else '今日待办' if due == date.today() else '待办')
    return sorted(tasks, key=lambda task: (task['due_date'], task['id']))


def _complete_followup(case, body):
    if case.get('closure'):
        raise ValueError('贷款已结清，跟进待办仅供查看')
    task_id = required(body, 'task_id', '待办事项')
    task = next((item for item in _followup_tasks(case) if item['id'] == task_id), None)
    if task is None or task['status'] == '已完成':
        raise ValueError('待办事项不存在或已经完成')
    result = required(body, 'result', '办理结果')
    if result not in ('已完成检查', '已兑现', '未兑现', '无需继续'):
        raise ValueError('请选择有效的办理结果')
    if task['type'] == '承诺还款跟进' and result == '已完成检查':
        raise ValueError('承诺还款跟进须记录是否兑现')
    if task['type'] == '贷后检查' and result != '已完成检查':
        raise ValueError('贷后检查须记录检查完成情况')
    reference = str(body.get('reference') or '').strip()
    if result == '未兑现' and date.today() < day(task['due_date'], '承诺还款日期'):
        raise ValueError('承诺日期尚未到达，不能提前标记为未兑现')
    if result == '已兑现':
        receipt = next((item for item in case['receipts']
                        if item['reference'] == reference), None)
        if receipt is None:
            raise ValueError('承诺已兑现须关联本笔贷款的已登记到账流水')
        contact = case['contacts'][int(task_id.removeprefix('PROMISE-')) - 1]
        if day(receipt['received_at'], '到账日期') < day(contact['time'][:10], '联系日期'):
            raise ValueError('关联到账早于承诺形成日期，不能证明本次承诺已兑现')
    operator = required(body, 'operator', '办理人员')
    note = required(body, 'note', '办理说明')
    completion = {'task_id': task_id, 'time': w.now(), 'result': result,
                  'reference': reference or None, 'operator': operator, 'note': note}
    case.setdefault('followup_completions', []).append(completion)
    _record(case, '完成贷后跟进待办', completion)


def _available_sources(con=None):
    primary = source()
    overdue = overdue_demo_source()
    matured = matured_demo_source()
    closed = closed_demo_source()
    sources = {}
    if primary is not None:
        sources[primary['loan']['name']] = primary
    sources[overdue['loan']['name']] = overdue
    sources[matured['loan']['name']] = matured
    sources[closed['loan']['name']] = closed
    if con is not None:
        for row in con.execute("SELECT id,payload FROM records WHERE kind='postloan'"):
            if row[0] in sources:
                continue
            stored = json.loads(row[1])
            upstream = stored.get('source_snapshot')
            if upstream and (upstream.get('loan') or {}).get('status') == '已放款':
                sources[row[0]] = upstream
    return sources


def _load_or_seed(con, loan_id=None):
    sources = _available_sources(con)
    if not sources:
        return None
    ident = str(loan_id or next(iter(sources))).strip()
    if ident not in sources:
        raise ValueError('贷款案例不存在，请重新选择')
    upstream = sources[ident]
    case = w.load(con, 'postloan', ident)
    if case is None:
        case = new_case(upstream)
        if upstream.get('demo_scenario') == 'OVERDUE':
            first = case['schedule'][0]
            _repayment(case, {'allocation': 'period', 'period': 1,
                              'amount': first['total_due'],
                              'reference': 'LOCAL-OD-20260820-001',
                              'received_at': first['due_date'],
                              'channel': '本地预置流水', 'operator': '预置经办人',
                              'note': '首期还款预置记录'})
            case['receipts'][-1]['evidence_status'] = '本地预置记录'
            _assess(case, {'as_of': '2026-10-09', 'grace_days': 0})
        elif upstream.get('demo_scenario') == 'MATURED':
            for row in case['schedule'][:2]:
                _repayment(case, {'allocation': 'oldest', 'amount': row['total_due'],
                                  'reference': f'LOCAL-MD-{row["period"]}',
                                  'received_at': row['due_date'], 'channel': '本地预置流水',
                                  'operator': '预置经办人', 'note': '按期还款预置记录'})
                case['receipts'][-1]['evidence_status'] = '本地预置记录'
            _assess(case, {'as_of': date.today().isoformat(), 'grace_days': 0})
        elif upstream.get('demo_scenario') == 'CLOSED':
            for row in case['schedule']:
                _repayment(case, {'allocation': 'oldest', 'amount': row['total_due'],
                                  'reference': f'LOCAL-CL-{row["period"]}',
                                  'received_at': row['due_date'],
                                  'channel': '本地预置流水', 'operator': '预置经办人',
                                  'note': '按期还款预置记录'})
                case['receipts'][-1]['evidence_status'] = '本地预置记录'
            _assess(case, {'as_of': case['schedule'][-1]['due_date'], 'grace_days': 0})
            _closure(case, {'as_of': case['schedule'][-1]['due_date'],
                            'note': '全期按期还款后结清'})
        w.save(con, 'postloan', ident, case)
    elif 'receipts' not in case:
        # Migrate the V7 one-transaction/one-period ledger without losing its audit trail.
        case['receipts'] = [{
            'reference': p['reference'], 'amount': p['amount'],
            'received_at': p['received_at'], 'channel': p['channel'],
            'operator': p.get('operator') or '历史登记', 'note': p.get('note') or '',
            'allocation': 'period', 'period': p['period'],
            'allocations': [{'period': p['period'], 'amount': p['amount'],
                             'interest': p['interest'], 'principal': p['principal']}],
            'created_at': p.get('created_at') or '',
        } for p in case['payments']]
        case.setdefault('contact_drafts', [])
        w.save(con, 'postloan', ident, case)
    else:
        case.setdefault('contact_drafts', [])
    case.setdefault('bank_entries', [])
    grace_days, grace_source = _grace_policy(upstream)
    if 'grace_days' not in case or 'grace_source' not in case:
        case['grace_days'] = grace_days
        case['grace_source'] = grace_source
        w.save(con, 'postloan', ident, case)
    case.setdefault('voided_receipts', [])
    case.setdefault('demo_scenario', upstream.get('demo_scenario') or 'NORMAL')
    case.setdefault('demo_only', upstream.get('demo_only') is True)
    if case['demo_scenario'] == 'MATURED' and case.get('rate') == 0:
        # The synthetic contract uses explicit instalment interest, not a zero-rate loan.
        case['rate'] = None
        (case.get('source_snapshot') or {}).get('loan', {}).pop('rate', None)
        w.save(con, 'postloan', ident, case)
    labels_changed = False
    if case.get('due_date_source', '').startswith('演示推算'):
        case['due_date_source'] = case['due_date_source'].replace('演示推算', '本地推算', 1)
        labels_changed = True
    if '仅供本地演示' in case.get('due_date_rule', ''):
        case['due_date_rule'] = case['due_date_rule'].replace('仅供本地演示', '本地推算口径')
        labels_changed = True
    if case.get('grace_source', '').startswith('演示固定口径'):
        case['grace_source'] = case['grace_source'].replace('演示固定口径', '本地固定口径', 1)
        labels_changed = True
    if case.get('demo_only'):
        product = {'演示短期贷款': '短期贷款', '演示分期贷款': '分期贷款'}.get(case.get('product'))
        if product:
            case['product'] = product
            labels_changed = True
        snapshot = case.get('source_snapshot') or {}
        for section in ('loan', 'terms'):
            if product and isinstance(snapshot.get(section), dict):
                snapshot[section]['product'] = product
        for record in case.get('receipts', []) + case.get('payments', []):
            for field, old, new in (('channel', '虚构演示流水', '本地预置流水'),
                                    ('operator', '演示经办人', '预置经办人'),
                                    ('note', '虚构案例预置按期还款', '按期还款预置记录'),
                                    ('note', '虚构案例：首期正常还款', '首期还款预置记录'),
                                    ('evidence_status', '虚构演示预置', '本地预置记录')):
                if record.get(field) == old:
                    record[field] = new
                    labels_changed = True
            if record.get('reference', '').startswith('DEMO-OD-') and record.get('channel') == '银行转账':
                record['channel'] = '本地预置流水'
                labels_changed = True
            if record.get('reference', '').startswith('DEMO-OD-') and 'evidence_status' not in record:
                record['evidence_status'] = '本地预置记录'
                labels_changed = True
        # Preserve old identifiers for traceability while using one local
        # reference consistently throughout receipts, allocations and events.
        reference_map = {}
        for record in case.get('receipts', []):
            old = str(record.get('reference') or '')
            if old.startswith(('DEMO-OD-', 'DEMO-MD-', 'DEMO-CL-')):
                reference_map[old] = 'LOCAL-' + old[5:]
        if reference_map:
            for group in ('receipts', 'payments', 'bank_entries', 'voided_receipts',
                          'history', 'followup_completions'):
                for record in case.get(group) or []:
                    old = record.get('reference')
                    if old in reference_map:
                        record.setdefault('legacy_reference', old)
                        record['reference'] = reference_map[old]
                        labels_changed = True
        if (case.get('closure') or {}).get('note') == '虚构演示案例：全期按期还款后结清':
            case['closure']['note'] = '全期按期还款后结清'
            labels_changed = True
        for event in case.get('history') or []:
            if event.get('action') == '建立虚构贷后演示案例':
                event['action'] = '建立贷后贷款记录'
                labels_changed = True
    if labels_changed:
        w.save(con, 'postloan', ident, case)
    return case


def _case_options(con):
    options = []
    for ident in _available_sources(con):
        case = _load_or_seed(con, ident)
        # The selector describes the loan's current state, not a previously
        # saved assessment date or the original demonstration scenario.
        as_of = _clock(case) if case.get('closure') else max(date.today(), day(case['disbursed_at'], '放款日期'))
        grace = case.get('grace_days', 0)
        summary = _summary(case, as_of, grace)
        historical_overdue = _analytics(case, summary)['historical_overdue_periods']
        label = ('已结清' if case.get('closure') else
                 '待结清' if summary['remaining_total'] == 0 else
                 '当前逾期' if summary['route'] == '逾期处置' else
                 '历史逾期已补齐' if historical_overdue else
                 '正常还款')
        options.append({
            'loan_id': ident, 'customer': case['customer'],
            'product': case['product'], 'amount': case['amount'],
            'scenario': case['demo_scenario'],
            'scenario_label': label,
            'demo_only': case.get('demo_only', False),
            'status': summary['loan_status'], 'route': summary['route'],
            'dpd': summary['dpd'], 'remaining_total': summary['remaining_total'],
        })
    return options


def state(loan_id=None):
    with w.LOCK, w.db() as con:
        result = _view(_load_or_seed(con, loan_id))
        result['cases'] = _case_options(con) if result['case'] else []
        return result


def _latest_assessment(case, route):
    if case.get('closure'):
        raise ValueError('贷款已结清，逾期跟进仅供查看')
    if not case['assessments']:
        raise ValueError('请先完成逾期判断')
    assessment = case['assessments'][-1]
    if not _assessment_current(case, assessment):
        raise ValueError('还款流水已变化，请重新计算逾期状态')
    if (assessment.get('calculation_mode') == 'automatic'
            and assessment['as_of'] < date.today().isoformat()):
        raise ValueError('核算日期已变化，请刷新页面获取最新逾期状态')
    if assessment['route'] != route:
        raise ValueError('当前分流结果不支持办理此节点')
    return assessment


def _record(case, action, detail):
    case['history'].append({'action': action, 'time': w.now(), **detail})


def _import_bank_entries(case, body):
    if case.get('closure'):
        raise ValueError('贷款已结清，不能再导入到账流水')
    filename = Path(required(body, 'filename', '流水文件名')).name
    extension = Path(filename).suffix.lower()
    if extension not in ('.csv', '.xlsx'):
        raise ValueError('到账流水仅支持 CSV 或 XLSX 文件')
    operator = required(body, 'operator', '导入经办人')
    try:
        raw = base64.b64decode(required(body, 'content_base64', '流水文件内容'), validate=True)
    except Exception as exc:
        raise ValueError('流水文件内容无法读取') from exc
    if not raw or len(raw) > 5 * 1024 * 1024:
        raise ValueError('流水文件须小于 5 MB 且不能是空文件')
    if extension == '.csv':
        try:
            content = raw.decode('utf-8-sig')
        except UnicodeDecodeError:
            content = raw.decode('gb18030')
        rows = list(csv.DictReader(io.StringIO(content)))
    else:
        from openpyxl import load_workbook
        book = load_workbook(io.BytesIO(raw), read_only=True, data_only=True)
        values = list(book.active.values)
        if not values:
            raise ValueError('流水文件没有表头')
        headers = [str(value or '').strip() for value in values[0]]
        rows = [dict(zip(headers, values)) for values in values[1:]
                if any(value is not None and str(value).strip() for value in values)]
    if not rows or len(rows) > 500:
        raise ValueError('流水文件应包含 1 至 500 笔交易')
    def field(row, *names):
        return next((row[name] for name in names if name in row and row[name] is not None), None)
    existing = {r['reference'] for r in case.get('receipts') or []}
    existing.update(r['reference'] for r in case.get('bank_entries') or [])
    parsed = []
    for number, row in enumerate(rows, 2):
        loan_id = str(field(row, '贷款编号', 'loan_id') or '').strip()
        if loan_id != case['loan_id']:
            raise ValueError(f'第 {number} 行贷款编号与当前贷款不一致')
        reference = str(field(row, '交易流水号', '流水号', 'reference') or '').strip()
        if not reference or reference in existing:
            raise ValueError(f'第 {number} 行流水号缺失或已存在')
        received = field(row, '到账日期', '交易日期', 'received_at')
        received_at = day(str(received)[:10], '到账日期')
        if received_at < day(case['disbursed_at'], '放款日期') or received_at > date.today():
            raise ValueError(f'第 {number} 行到账日期须介于放款日和今天之间')
        amount = money(field(row, '到账金额', '金额', 'amount'), '到账金额')
        if amount <= 0:
            raise ValueError(f'第 {number} 行到账金额必须大于零')
        parsed.append({'id': 'BANK-' + uuid.uuid4().hex[:10].upper(),
                       'reference': reference, 'received_at': received_at.isoformat(),
                       'amount': yuan(amount), 'channel': str(field(row, '渠道', 'channel') or '文件导入'),
                       'status': '待核对', 'imported_at': w.now(), 'imported_by': operator,
                       'source_file': filename})
        existing.add(reference)
    digest = hashlib.sha256(raw).hexdigest()
    directory = w.DATA / 'receipt-evidence'
    directory.mkdir(parents=True, exist_ok=True)
    evidence = directory / f'{digest}{extension}'
    if not evidence.exists():
        evidence.write_bytes(raw)
    for entry in parsed:
        entry['source_hash'] = digest
    case.setdefault('bank_entries', []).extend(parsed)
    _record(case, '导入待核对到账流水', {'source_file': filename, 'source_hash': digest,
                                     'count': len(parsed), 'operator': operator})


def _verify_bank_entry(case, body):
    if case.get('closure'):
        raise ValueError('贷款已结清，不能继续核对到账流水')
    ident = required(body, 'bank_entry_id', '待核对流水')
    reviewer = required(body, 'reviewer', '核对人')
    entry = next((item for item in case.get('bank_entries', []) if item['id'] == ident), None)
    if not entry:
        raise ValueError('待核对流水不存在')
    if entry['status'] == '已核对':
        return
    if entry['status'] != '待核对':
        raise ValueError('该流水不能重复核对')
    if reviewer == entry['imported_by']:
        raise ValueError('核对人须与导入经办人不同')
    entry.update(status='已核对', reviewed_at=w.now(), reviewed_by=reviewer)
    _record(case, '核对到账流水', {'reference': entry['reference'], 'reviewer': reviewer,
                                'source_hash': entry['source_hash']})


def _repayment(case, body):
    if case.get('closure'):
        raise ValueError('贷款已结清，不能再登记还款')
    allocation = str(body.get('allocation') or
                     ('period' if body.get('period') else 'oldest')).strip()
    if allocation not in ('period', 'oldest'):
        raise ValueError('请选择有效的到账分配方式')
    period = None
    if allocation == 'period':
        try:
            period = int(body.get('period'))
        except (ValueError, TypeError):
            raise ValueError('请选择有效的还款期次')
        if period < 1 or period > case['months']:
            raise ValueError('还款期次超出计划范围')
    bank_entry_id = str(body.get('bank_entry_id') or '').strip()
    bank_entry = next((item for item in case.get('bank_entries', [])
                       if item['id'] == bank_entry_id), None) if bank_entry_id else None
    if bank_entry_id and (not bank_entry or bank_entry['status'] != '已核对'):
        raise ValueError('请先选择一笔已核对、尚未登记的到账流水')
    if bank_entry and bank_entry.get('consumed_at'):
        raise ValueError('该到账流水已用于还款登记，不能重复入账')
    amount = money(bank_entry['amount'] if bank_entry else body.get('amount'), '实收金额')
    if amount <= 0:
        raise ValueError('实收金额必须大于 0')
    received = day(bank_entry['received_at'] if bank_entry else required(body, 'received_at', '入账日期'), '入账日期')
    if received < day(case['disbursed_at'], '放款日期'):
        raise ValueError('入账日期不能早于放款日期')
    if received > date.today():
        raise ValueError('未来日期不能作为已到账流水登记')
    reference = bank_entry['reference'] if bank_entry else required(body, 'reference', '交易流水号')
    channel = bank_entry['channel'] if bank_entry else required(body, 'channel', '还款渠道')
    requested_operator = str(body.get('operator') or '').strip()
    if allocation == 'oldest' and not requested_operator:
        raise ValueError('请填写登记经办人')
    note = str(body.get('note') or '').strip()
    prior = next((r for r in case['receipts'] if r['reference'] == reference), None)
    operator = requested_operator or (prior.get('operator') if prior else '登记经办人')
    if prior:
        if (prior.get('period'), money(prior['amount']), prior['received_at'],
                prior['channel'], prior.get('allocation', 'period'),
                prior.get('operator')) == (period, amount, received.isoformat(),
                                          channel, allocation, operator):
            return
        raise ValueError('交易流水号已存在，且登记内容不一致')
    if any(day(r['received_at'], '到账日期') > date.today() for r in case['receipts']):
        raise ValueError('存在旧版未来日期收款，请先更正该流水后再登记新到账')
    rows = _ledger(case, date.today())
    earliest_unpaid = next((r['period'] for r in rows
                            if money(r['remaining_total']) > 0), None)
    if allocation == 'period' and period != earliest_unpaid:
        reason = required(body, 'manual_override_reason', '跨期指定原因')
        reviewer = required(body, 'manual_override_reviewer', '跨期复核人')
        if reviewer == operator:
            raise ValueError('跨期复核人须与登记经办人不同')
    else:
        reason = reviewer = None
    eligible = rows if allocation == 'oldest' else [rows[period - 1]]
    available = sum((money(r['remaining_total']) for r in eligible), Decimal(0))
    if amount > available:
        scope = '全部期次' if allocation == 'oldest' else f'第 {period} 期'
        raise ValueError(f'实收金额超过{scope}未还金额 {yuan(available):,.2f} 元')
    balance = amount
    splits = []
    recorded_at = w.now()
    for row in eligible:
        if balance <= 0:
            break
        allocated = min(balance, money(row['remaining_total']))
        if allocated <= 0:
            continue
        interest = min(allocated, money(row['remaining_interest']))
        principal = allocated - interest
        split = {'period': row['period'], 'amount': yuan(allocated),
                 'interest': yuan(interest), 'principal': yuan(principal)}
        splits.append(split)
        case['payments'].append({
            **split, 'reference': reference, 'received_at': received.isoformat(),
            'channel': channel, 'operator': operator, 'note': note,
            'created_at': recorded_at,
        })
        balance -= allocated
    if balance != 0:
        raise ValueError('还款分配未完成，请核对分期余额')
    case['receipts'].append({
        'reference': reference, 'amount': yuan(amount),
        'received_at': received.isoformat(), 'channel': channel,
        'operator': operator, 'note': note, 'allocation': allocation,
        'period': period, 'allocations': splits, 'created_at': recorded_at,
        'manual_override_reason': reason,
        'manual_override_reviewer': reviewer,
        'bank_entry_id': bank_entry_id or None,
        'evidence_status': '已核对文件流水' if bank_entry else '旧版手工登记',
    })
    _record(case, '登记还款', {'reference': reference, 'period': period,
                           'amount': yuan(amount), 'operator': operator,
                           'allocation': allocation, 'split_periods': [s['period'] for s in splits],
                           'manual_override_reason': reason,
                           'manual_override_reviewer': reviewer})
    if bank_entry:
        bank_entry.update(status='已登记', consumed_at=recorded_at)


def _correct_repayment(case, body):
    if case.get('closure'):
        raise ValueError('贷款已结清，不能更正收款登记')
    reference = required(body, 'reference', '待更正的交易流水号')
    operator = required(body, 'operator', '更正经办人')
    reason = required(body, 'reason', '更正原因')
    # Replay on a copy so a failed correction cannot leave a partly rebuilt
    # ledger in memory, even when this helper is called outside the DB action.
    working = copy.deepcopy(case)
    receipts = working.get('receipts') or []
    position = next((i for i, receipt in enumerate(receipts)
                     if receipt['reference'] == reference), -1)
    if position < 0:
        raise ValueError('待更正的交易流水不存在')
    original = receipts[position]
    later = copy.deepcopy(receipts[position + 1:])
    affected = {receipt['reference'] for receipt in receipts[position:]}
    working['receipts'] = receipts[:position]
    working['payments'] = [payment for payment in working['payments']
                           if payment['reference'] not in affected]
    reallocated = []
    for entry in working.get('bank_entries') or []:
        if entry['reference'] == reference:
            entry.update(status='已作废', voided_at=w.now(), consumed_at=None)
        elif entry['reference'] in affected:
            entry.update(status='已核对', consumed_at=None)
    for receipt in later:
        replay = {key: receipt.get(key) for key in
                  ('reference', 'amount', 'received_at', 'channel', 'operator',
                   'note', 'allocation', 'period', 'manual_override_reason',
                   'manual_override_reviewer', 'bank_entry_id')}
        try:
            _repayment(working, replay)
        except ValueError as exc:
            raise ValueError(f'更正后第 {receipt["reference"]} 笔无法保持原分配：{exc}。请先处理后续流水，原记录未改动') from exc
        rebuilt = working['receipts'][-1]
        def allocation_signature(item):
            return [(int(part['period']), money(part['amount']),
                     money(part['principal']), money(part['interest']))
                    for part in item.get('allocations') or []]
        if allocation_signature(rebuilt) != allocation_signature(receipt):
            reallocated.append({'reference': receipt['reference'],
                                'before': copy.deepcopy(receipt.get('allocations') or []),
                                'after': copy.deepcopy(rebuilt.get('allocations') or [])})
    if reallocated and body.get('acknowledge_reallocation') is not True:
        refs = '、'.join(item['reference'] for item in reallocated)
        raise ValueError(f'更正会改变后续流水 {refs} 的期次或本息分配；请核对后勾选确认重新分配，原记录未改动')
    working.setdefault('voided_receipts', []).append({
        **copy.deepcopy(original), 'voided_at': w.now(),
        'void_reason': reason, 'void_operator': operator,
    })
    _record(working, '更正错误收款登记', {'reference': reference,
                                  'amount': original['amount'],
                                  'operator': operator, 'reason': reason,
                                  'replayed_references': [item['reference'] for item in later],
                                  'reallocated': reallocated})
    case.clear()
    case.update(working)


def _allocation_signature(receipt):
    return [(int(part['period']), money(part['amount']),
             money(part['principal']), money(part['interest']))
            for part in receipt.get('allocations') or []]


def _adjust_allocation(case, body):
    """Change only the ledger allocation; retain the receipt and bank evidence."""
    if case.get('closure'):
        raise ValueError('贷款已结清，不能调整收款分配')
    reference = required(body, 'reference', '待调整的交易流水号')
    operator = required(body, 'operator', '调整经办人')
    reviewer = required(body, 'reviewer', '调整复核人')
    reason = required(body, 'reason', '调整原因')
    if reviewer == operator:
        raise ValueError('调整复核人须与经办人不同')
    allocation = str(body.get('allocation') or '').strip()
    if allocation not in ('oldest', 'period'):
        raise ValueError('请选择有效的分配方式')
    period = None
    if allocation == 'period':
        try:
            period = int(body.get('period'))
        except (ValueError, TypeError):
            raise ValueError('请选择有效的目标期次')
        if period < 1 or period > case['months']:
            raise ValueError('目标期次超出还款计划范围')

    working = copy.deepcopy(case)
    receipts = working.get('receipts') or []
    position = next((i for i, receipt in enumerate(receipts)
                     if receipt['reference'] == reference), -1)
    if position < 0:
        raise ValueError('待调整的收款登记不存在')
    original = copy.deepcopy(receipts[position])
    later = copy.deepcopy(receipts[position + 1:])
    affected = {receipt['reference'] for receipt in receipts[position:]}
    working['receipts'] = receipts[:position]
    working['payments'] = [payment for payment in working['payments']
                           if payment['reference'] not in affected]
    original_entries = {entry['reference']: copy.deepcopy(entry)
                        for entry in working.get('bank_entries') or []
                        if entry['reference'] in affected}
    for entry in working.get('bank_entries') or []:
        if entry['reference'] in affected:
            if entry['status'] != '已登记':
                raise ValueError(f'流水 {entry["reference"]} 的凭证状态异常，不能调整分配')
            entry.update(status='已核对', consumed_at=None)
    history_count = len(working['history'])
    reallocated = []
    for receipt in [original, *later]:
        target = receipt['reference'] == reference
        replay = {key: receipt.get(key) for key in
                  ('reference', 'amount', 'received_at', 'channel', 'operator',
                   'note', 'allocation', 'period', 'manual_override_reason',
                   'manual_override_reviewer', 'bank_entry_id')}
        if target:
            replay.update(allocation=allocation, period=period if allocation == 'period' else None,
                          operator=operator, manual_override_reason=reason,
                          manual_override_reviewer=reviewer)
        try:
            _repayment(working, replay)
        except ValueError as exc:
            label = '目标流水' if target else f'后续流水 {receipt["reference"]}'
            raise ValueError(f'{label}无法按新方案分配：{exc}；原台账未改动') from exc
        rebuilt = working['receipts'][-1]
        if _allocation_signature(rebuilt) != _allocation_signature(receipt):
            change = {'reference': receipt['reference'],
                      'before': copy.deepcopy(receipt.get('allocations') or []),
                      'after': copy.deepcopy(rebuilt.get('allocations') or [])}
            if not target:
                reallocated.append(change)
        # Replaying a historical receipt is not a new bank transaction.
        rebuilt['created_at'] = receipt.get('created_at')
        rebuilt['evidence_status'] = receipt.get('evidence_status')
        rebuilt['allocation_adjustments'] = copy.deepcopy(receipt.get('allocation_adjustments') or [])
        for payment in working['payments']:
            if payment['reference'] == receipt['reference']:
                payment['created_at'] = receipt.get('created_at')
        bank_entry = original_entries.get(receipt['reference'])
        if bank_entry:
            current = next(item for item in working['bank_entries']
                           if item['reference'] == receipt['reference'])
            current['consumed_at'] = bank_entry.get('consumed_at')
    adjusted = working['receipts'][position]
    before = copy.deepcopy(original.get('allocations') or [])
    after = copy.deepcopy(adjusted.get('allocations') or [])
    if _allocation_signature(adjusted) == _allocation_signature(original):
        raise ValueError('分配结果未变化，请选择不同的目标期次；原台账未改动')
    if reallocated and body.get('acknowledge_reallocation') is not True:
        def describe(parts):
            return '、'.join(f'第{part["period"]}期 {money(part["amount"]):,.2f}元'
                            for part in parts)
        details = '；'.join(f'{item["reference"]}：{describe(item["before"])} → {describe(item["after"])}'
                           for item in reallocated)
        raise ValueError(f'目标流水 {reference}：{describe(before)} → {describe(after)}；'
                         f'后续流水分配会变化（{details}）。请核对后勾选确认重新分配，原台账未改动')
    adjusted['allocation_adjustments'].append({
        'time': w.now(), 'operator': operator, 'reviewer': reviewer,
        'reason': reason, 'before': before, 'after': after,
    })
    # Keep the original registration events; the only new event is this adjustment.
    del working['history'][history_count:]
    _record(working, '调整收款分配', {
        'reference': reference, 'amount': original['amount'],
        'operator': operator, 'reviewer': reviewer, 'reason': reason,
        'before': before, 'after': after, 'reallocated': reallocated,
    })
    case.clear()
    case.update(working)


def _assess(case, body):
    if case.get('closure'):
        raise ValueError('贷款已结清，逾期判断仅供查看，不能重新核算')
    as_of = day(required(body, 'as_of', '评估日期'), '评估日期')
    if as_of > date.today():
        raise ValueError('逾期判断不能使用未来日期')
    if as_of < day(case['disbursed_at'], '放款日期'):
        raise ValueError('评估日期不能早于放款日期')
    latest_receipt = max((day(p['received_at'], '入账日期') for p in case['payments']
                          if day(p['received_at'], '入账日期') <= date.today()), default=None)
    if latest_receipt and as_of < latest_receipt:
        raise ValueError('评估日期不能早于已登记的最新入账日期')
    try:
        grace = int(body.get('grace_days', 0))
    except (ValueError, TypeError):
        raise ValueError('宽限期必须是 0 至 30 天的整数')
    if grace < 0 or grace > 30:
        raise ValueError('宽限期必须是 0 至 30 天的整数')
    summary = _summary(case, as_of, grace)
    trace = [
        {'title': '读取计划到期日', 'detail': f'首期 {case["schedule"][0]["due_date"]}，共 {case["months"]} 期；到期日按已保存口径生成'},
        {'title': '核对实际到账', 'detail': f'截至 {as_of} 已登记 {sum(day(p["received_at"], "入账日期") <= as_of for p in case["payments"])} 笔流水，按期次抵扣利息和本金'},
        {'title': '计算宽限期后逾期', 'detail': f'宽限 {grace} 天；未还到期金额 {summary["overdue_amount"]:,.2f} 元；DPD {summary["dpd"]} 天'},
        {'title': '确定办理分支', 'detail': summary['route']},
    ]
    case['assessments'].append({
        'time': w.now(), 'as_of': as_of.isoformat(), 'grace_days': grace,
        'ledger_revision': len(case['payments']),
        'ledger_fingerprint': _ledger_fingerprint(case), 'dpd': summary['dpd'],
        'overdue_amount': summary['overdue_amount'], 'route': summary['route'],
        'trace': trace,
    })
    _record(case, '完成逾期判断', {'as_of': as_of.isoformat(), 'route': summary['route'],
                                'dpd': summary['dpd']})


def _sync_status(case, body):
    if case.get('closure'):
        return False
    as_of = max(date.today(), day(case['disbursed_at'], '放款日期'))
    grace = case.get('grace_days', 0)
    latest = case['assessments'][-1] if case['assessments'] else None
    if (latest and latest['as_of'] == as_of.isoformat()
            and latest['grace_days'] == grace
            and latest.get('ledger_fingerprint') == _ledger_fingerprint(case)):
        return False
    _assess(case, {'as_of': as_of.isoformat(), 'grace_days': grace})
    case['assessments'][-1]['calculation_mode'] = 'automatic'
    return True


def _normal_review(case, body):
    if case.get('closure'):
        raise ValueError('贷款已结清，正常贷后检查仅供查看，不能继续保存')
    _latest_assessment(case, '正常贷后管理')
    checks = body.get('checks')
    if not isinstance(checks, dict) or not any(value is True for value in checks.values()):
        raise ValueError('请至少完成一项贷后检查')
    next_review = day(required(body, 'next_review_date', '下次检查日期'), '下次检查日期')
    if next_review <= date.today():
        raise ValueError('下次跟进日期须晚于今天')
    note = required(body, 'note', '回访记录')
    contact = required(body, 'contact_result', '客户联系结果')
    case['normal_reviews'].append({'time': w.now(), 'checks': checks,
                                   'contact_result': contact, 'next_review_date': next_review.isoformat(),
                                   'note': note, 'assessment_index': len(case['assessments']) - 1})
    _record(case, '完成正常贷后检查', {'next_review_date': next_review.isoformat()})


def _strategy(case, body):
    assessment = _latest_assessment(case, '逾期处置')
    ability = required(body, 'ability', '偿付能力')
    willingness = required(body, 'willingness', '还款意愿')
    contact = required(body, 'contact_status', '联系状态')
    owner = required(body, 'owner', '策略负责人')
    dpd = assessment['dpd']
    level = _dpd_tier(dpd)
    channel = '官方短信与客户经理回访' if level == 'M0' else '客户经理人工电话' if level == 'M1' else '贷后专员人工联系'
    if '失效' in contact or '未接' in contact:
        channel = '核实联系方式后由贷后专员跟进'
    frequency = '本周一次' if level == 'M0' else '每周两次' if level == 'M1' else '按人工审批计划跟进'
    next_action = '核实还款安排' if willingness in ('良好', '一般') else '转人工重点复核'
    trace = [
        {'title': '读取逾期结果', 'detail': f'DPD {dpd} 天，未还到期金额 {assessment["overdue_amount"]:,.2f} 元'},
        {'title': '核对沟通因素', 'detail': f'偿付能力：{ability}；还款意愿：{willingness}；联系状态：{contact}'},
        {'title': '匹配分层规则', 'detail': f'{level}，渠道：{channel}，频次：{frequency}'},
        {'title': '形成待执行建议', 'detail': f'{next_action}；由 {owner} 核对后执行'},
    ]
    case['strategies'].append({'time': w.now(), 'assessment_index': len(case['assessments']) - 1,
                               'level': level, 'channel': channel, 'frequency': frequency,
                               'next_action': next_action, 'owner': owner,
                               'inputs': {'ability': ability, 'willingness': willingness, 'contact_status': contact},
                               'note': str(body.get('note') or '').strip(), 'trace': trace})
    _record(case, '形成催收策略', {'level': level, 'owner': owner})


def _contact_draft(case, body):
    assessment = _latest_assessment(case, '逾期处置')
    current_indices = set(_current_assessment_indices(case))
    strategy_index = next((i for i in range(len(case['strategies']) - 1, -1, -1)
                           if case['strategies'][i]['assessment_index'] in current_indices), -1)
    if strategy_index < 0:
        raise ValueError('请先形成当前逾期结果对应的催收策略')
    channel = required(body, 'channel', '沟通渠道')
    scene = required(body, 'scene', '沟通场景')
    if channel not in ('电话', '短信', '柜面', '官方 App'):
        raise ValueError('请选择有效的沟通渠道')
    strategy = case['strategies'][strategy_index]
    opening = '您好，我是本行贷后服务人员。请先通过本行官方渠道核验身份，再沟通您的贷款还款事项。'
    message = (f'截至 {assessment["as_of"]}，本笔贷款到期未还金额为 '
               f'{assessment["overdue_amount"]:,.2f} 元，逾期 {assessment["dpd"]} 天。'
               '请您核对还款计划；如暂时遇到困难，可告知实际情况，由工作人员记录并按规定评估后续安排。')
    if scene == '承诺还款跟进':
        message += '如您已有还款安排，请确认计划日期及金额，便于后续跟进。'
    if strategy['inputs']['contact_status'] == '联系方式失效':
        message += '联系信息须先由工作人员核实，不得向无关第三方披露债务。'
    checks = [
        {'item': '预置词表筛查', 'result': '未命中预置词表；仍需人工复核'},
        {'item': '来源依据', 'result': f'引用逾期核算与策略 {strategy["level"]}；不是外部模型推理'},
        {'item': '执行边界', 'result': '仅形成草稿，不自动发送，不代表合规认证'},
    ]
    draft = {
        'id': 'DRAFT-' + uuid.uuid4().hex[:8].upper(),
        'time': w.now(), 'assessment_index': len(case['assessments']) - 1,
        'strategy_index': strategy_index, 'channel': channel, 'scene': scene,
        'opening': opening, 'message': message, 'checks': checks,
        'operator': str(body.get('operator') or '').strip() or strategy['owner'],
        'trace': [
            {'title': '读取当前策略', 'detail': f'{strategy["level"]}；{strategy["channel"]}；{strategy["next_action"]}'},
            {'title': '引用本次逾期数据', 'detail': f'DPD {assessment["dpd"]} 天；到期未还 {assessment["overdue_amount"]:,.2f} 元'},
            {'title': '生成待核对草稿', 'detail': '已做预置词表筛查；实际使用前须由人员核对金额、对象与用语'},
        ],
    }
    case.setdefault('contact_drafts', []).append(draft)
    _record(case, '生成沟通草稿', {'draft_id': draft['id'], 'operator': draft['operator']})


def _contact(case, body):
    _latest_assessment(case, '逾期处置')
    current_indices = set(_current_assessment_indices(case))
    strategy_index = next((i for i in range(len(case['strategies']) - 1, -1, -1)
                           if case['strategies'][i]['assessment_index'] in current_indices), -1)
    if strategy_index < 0:
        raise ValueError('请先形成当前逾期结果对应的催收策略')
    channel = required(body, 'channel', '联系渠道')
    scene = required(body, 'scene', '沟通场景')
    opening = required(body, 'opening', '开场话术')
    message = required(body, 'message', '核心沟通内容')
    result = required(body, 'result', '联系结果')
    draft_id = required(body, 'draft_id', '沟通草稿编号')
    draft = next((item for item in case.get('contact_drafts', [])
                  if item['id'] == draft_id), None)
    if not draft or draft['assessment_index'] not in current_indices or draft['strategy_index'] != strategy_index:
        raise ValueError('沟通草稿已失效，请依据当前策略重新生成')
    if any(item.get('draft_id') == draft_id for item in case['contacts']):
        raise ValueError('沟通草稿已保存为实际联系，请生成新草稿')
    if body.get('acknowledged') is not True:
        raise ValueError('请由经办人核对草稿并确认后再保存')
    if channel != draft['channel'] or scene != draft['scene']:
        raise ValueError('沟通渠道或场景已变化，请重新生成草稿')
    promise = str(body.get('promise_date') or '').strip()
    if promise:
        if day(promise, '承诺还款日期') < date.today():
            raise ValueError('承诺还款日期不能早于今天')
    forbidden = ('暴力催收', '上门威胁', '联系家属施压', '公开欠款',
                 '威胁客户', '辱骂客户', '向无关人员透露欠款')
    if any(word in opening + message for word in forbidden):
        raise ValueError('沟通内容包含不合规表达，请修改后再保存')
    case['contacts'].append({'time': w.now(), 'assessment_index': len(case['assessments']) - 1,
                             'strategy_index': strategy_index,
                             'channel': channel, 'scene': scene, 'opening': opening,
                             'message': message, 'result': result, 'promise_date': promise or None,
                             'draft_id': draft_id,
                             'operator': str(body.get('operator') or '').strip() or
                                         draft['operator'],
                             'next_task': str(body.get('next_task') or '').strip(),
                             'human_confirmed': True,
                             'review_status': '人工已核对',
                             'checks': draft['checks'],
                             'note': str(body.get('note') or '').strip(),
                             'trace': [{'title': '核对分层策略', 'detail': case['strategies'][strategy_index]['level']},
                                       {'title': '检查话术内容', 'detail': '仅作预置词表筛查，不代表合规认证；需人工复核'},
                                       {'title': '保存沟通留痕', 'detail': f'{channel}；{result}'}]})
    _record(case, '保存客户沟通记录', {'channel': channel, 'result': result,
                                 'draft_id': draft_id})


def _contact_direct(case, body):
    """Record an actual customer contact without a separate message-draft step."""
    _latest_assessment(case, '逾期处置')
    current_indices = set(_current_assessment_indices(case))
    strategy_index = next((i for i in range(len(case['strategies']) - 1, -1, -1)
                           if case['strategies'][i]['assessment_index'] in current_indices), -1)
    if strategy_index < 0:
        raise ValueError('请先形成当前逾期结果对应的跟进方案')
    channel = required(body, 'channel', '联系渠道')
    scene = required(body, 'scene', '沟通场景')
    result = required(body, 'result', '联系结果')
    operator = required(body, 'operator', '联系经办人')
    note = required(body, 'note', '实际沟通记录')
    if channel not in ('电话', '短信', '柜面', '官方 App'):
        raise ValueError('请选择有效的联系渠道')
    if scene not in ('首次逾期提醒', '承诺还款跟进', '还款困难沟通', '信息核实'):
        raise ValueError('请选择有效的沟通场景')
    if result not in ('已联系，承诺还款', '已联系，需继续沟通', '未接通', '号码需核实'):
        raise ValueError('请选择有效的联系结果')
    if body.get('acknowledged') is not True:
        raise ValueError('请确认已尝试联系客户并核对联系结果')
    promise = str(body.get('promise_date') or '').strip()
    if result == '已联系，承诺还款' and not promise:
        raise ValueError('承诺还款结果须填写承诺日期')
    if promise and day(promise, '承诺还款日期') < date.today():
        raise ValueError('承诺还款日期不能早于今天')
    if result not in ('已联系，承诺还款',) and promise:
        raise ValueError('只有客户承诺还款时才能填写承诺日期')
    forbidden = ('暴力催收', '上门威胁', '联系家属施压', '公开欠款',
                 '威胁客户', '辱骂客户', '向无关人员透露欠款')
    if any(word in note for word in forbidden):
        raise ValueError('沟通记录包含不合适表达，请修改后再保存')
    case['contacts'].append({
        'time': w.now(), 'assessment_index': len(case['assessments']) - 1,
        'strategy_index': strategy_index, 'channel': channel, 'scene': scene,
        'opening': '', 'message': note, 'result': result,
        'promise_date': promise or None, 'operator': operator,
        'next_task': '', 'human_confirmed': True,
        'review_status': '经办人已确认', 'checks': [], 'note': note,
        'trace': [{'title': '核对当前逾期', 'detail': f'依据第 {len(case["assessments"])} 次逾期核算'},
                  {'title': '保存实际联系', 'detail': f'{channel}；{result}；经办人 {operator}'}],
    })
    _record(case, '保存客户联系记录', {'channel': channel, 'result': result,
                                'operator': operator})


def _disposal(case, body):
    assessment = _latest_assessment(case, '逾期处置')
    current_indices = set(_current_assessment_indices(case))
    strategy_index = next((i for i in range(len(case['strategies']) - 1, -1, -1)
                           if case['strategies'][i]['assessment_index'] in current_indices), -1)
    contact_index = next((i for i in range(len(case['contacts']) - 1, -1, -1)
                          if case['contacts'][i]['assessment_index'] in current_indices
                          and case['contacts'][i].get('strategy_index', strategy_index) == strategy_index), -1)
    if contact_index < 0:
        raise ValueError('请先完成当前逾期结果对应的联系留痕')
    if case['contacts'][contact_index].get('human_confirmed') is not True:
        raise ValueError('请先由经办人确认实际联系，再提出处置建议')
    ability = required(body, 'ability', '偿付能力')
    willingness = required(body, 'willingness', '还款意愿')
    choice = required(body, 'choice', '人工处置路径')
    note = required(body, 'note', '人工判断说明')
    recovery = money(body.get('estimated_recovery'), '预计可回收金额')
    if recovery < 0:
        raise ValueError('预计可回收金额不能为负数')
    if recovery > money(_summary(case, day(assessment['as_of'], '核算日期'))['remaining_total']):
        raise ValueError('预计可回收金额不能超过当前计划剩余应还')
    allowed = {'持续催收', '重组评估', '专项处置'}
    if choice not in allowed:
        raise ValueError('请选择有效的处置路径')
    if assessment['dpd'] < 30 and choice != '持续催收':
        raise ValueError('当前逾期不足 30 天，仅可记录持续催收；其他处置须待条件满足并人工审批')
    if assessment['dpd'] < 60 and choice == '专项处置':
        raise ValueError('当前逾期不足 60 天，专项处置暂不可选')
    suggested = '持续催收' if assessment['dpd'] < 30 else '重组评估' if assessment['dpd'] < 60 else '专项处置'
    case['disposals'].append({'time': w.now(), 'assessment_index': len(case['assessments']) - 1,
                              'contact_index': contact_index,
                              'ability': ability, 'willingness': willingness,
                              'estimated_recovery': yuan(recovery), 'suggestion': suggested,
                              'choice': choice, 'note': note, 'status': '待人工审批' if choice != '持续催收' else '已记录',
                              'trace': [{'title': '读取实际逾期', 'detail': f'DPD {assessment["dpd"]} 天'},
                                        {'title': '核对客户情况', 'detail': f'偿付能力：{ability}；还款意愿：{willingness}'},
                                        {'title': '形成辅助建议', 'detail': suggested},
                                        {'title': '保留人工选择', 'detail': f'{choice}；{note}'}]})
    _record(case, '保存处置建议及人工选择', {'suggestion': suggested, 'choice': choice})


def _closure(case, body):
    if case.get('closure'):
        return
    as_of = day(required(body, 'as_of', '结清日期'), '结清日期')
    if as_of < day(case['disbursed_at'], '放款日期'):
        raise ValueError('结清日期不能早于放款日期')
    if as_of > date.today():
        raise ValueError('结清日期不能晚于今天')
    latest_payment = max((day(p['received_at'], '入账日期') for p in case['payments']), default=None)
    if latest_payment and as_of < latest_payment:
        raise ValueError('结清日期不能早于已登记的最后一笔还款')
    final_due = max(day(row['due_date'], '到期日') for row in case['schedule'])
    if as_of < final_due and not case.get('early_settlement_quote'):
        raise ValueError('尚未到最后一期到期日；提前结清须先依据合同生成独立结清试算，不能按原计划全期利息直接结清')
    remaining = _summary(case, as_of)['remaining_total']
    if remaining > 0:
        raise ValueError(f'尚有 {remaining:,.2f} 元计划本金与利息未登记实收，不能结清')
    case['closure'] = {'name': 'CLOSE-' + uuid.uuid4().hex[:8].upper(),
                       'as_of': as_of.isoformat(), 'time': w.now(),
                       'note': str(body.get('note') or '').strip(), 'status': '已结清',
                       'receipt_count': len(case['receipts']),
                       'allocation_count': len(case['payments'])}
    _record(case, '核对实际到账并结清贷款', {'as_of': as_of.isoformat()})


def _evaluation(case, body):
    if not case.get('closure'):
        raise ValueError('请先完成贷款结清，再生成本笔贷后效果评估')
    window = required(body, 'window', '观察窗口')
    note = required(body, 'note', '评估备注')
    proposed = str(body.get('proposed_adjustment') or '').strip()
    summary = _summary(case, _clock(case))
    analytics = _analytics(case, summary)
    upstream = case.get('source_snapshot') or {}
    source_score = upstream.get('score') or {}
    source_decision = upstream.get('decision') or {}
    decision_snapshot_id = hashlib.sha256(
        json.dumps(source_decision, ensure_ascii=False, sort_keys=True,
                   separators=(',', ':'), default=str).encode('utf-8')).hexdigest()[:16]
    candidate_version = f'{case["loan_id"]}-POST-{len(case["evaluations"]) + 1:02d}'
    evidence = {
        'loan_id': case['loan_id'], 'observation_window': window,
        'receipt_count': analytics['receipt_count'],
        'received_amount': analytics['all_received_amount'],
        'on_time_periods': analytics['on_time_periods'],
        'overdue_periods': analytics['overdue_periods'],
        'historical_overdue_periods': analytics['historical_overdue_periods'],
        'cured_overdue_periods': analytics['cured_overdue_periods'],
        'historical_overdue_status': analytics['historical_overdue_status'],
        'historical_overdue_grace_days': analytics['historical_overdue_grace_days'],
        'max_recorded_dpd': analytics['max_recorded_dpd'],
        'strategy_count': analytics['strategy_count'],
        'contact_count': analytics['contact_count'],
        'disposal_count': analytics['disposal_count'],
        'closed_count': analytics['closed_count'],
    }
    case['evaluations'].append({'time': w.now(), 'window': window,
                                'note': note, 'proposed_adjustment': proposed,
                                'status': '待验证', 'sample_size': 1,
                                'candidate_version': candidate_version,
                                'source_model_version': source_score.get('model_version'),
                                'source_strategy_version': source_decision.get('strategy_version')
                                                           or source_decision.get('rule_version'),
                                'source_strategy_snapshot_id': decision_snapshot_id,
                                'source_strategy_version_note': (
                                    '上游未记录策略版本号；使用决策快照标识追溯'
                                    if not (source_decision.get('strategy_version')
                                            or source_decision.get('rule_version')) else ''),
                                'evidence': evidence,
                                'validation': {'status': '待独立验证',
                                               'sample_size': 1,
                                               'minimum_sample_size': 30,
                                               'reason': '当前只有单笔贷款样本；无独立验证集'},
                                'approval': None, 'publication': None,
                                'trace': [{'title': '汇总本笔贷款', 'detail': f'{len(case["receipts"])} 笔交易流水、{len(case["payments"])} 条期次分配'},
                                          {'title': '保留历史逾期表现', 'detail': f'曾逾期 {analytics["historical_overdue_periods"]} 期，其中已补齐 {analytics["cured_overdue_periods"]} 期；历史最高已记录 DPD {analytics["max_recorded_dpd"]} 天；当前逾期 {analytics["overdue_periods"]} 期'},
                                          {'title': '检查样本量', 'detail': '仅 1 笔贷款，模型区分度和稳定性指标不可计算'},
                                          {'title': '记录版本建议', 'detail': '建议待验证；不会自动发布或修改贷中模型'}]})
    _record(case, '保存模型与策略反馈建议', {'status': '待验证',
                                 'candidate_version': candidate_version})


def _evaluation_validate(case, body):
    candidate_id = required(body, 'candidate_version', '候选版本')
    candidate = next((item for item in case['evaluations']
                      if item.get('candidate_version') == candidate_id), None)
    if candidate is None:
        raise ValueError('候选版本不存在')
    validator = required(body, 'validator', '验证人员')
    note = required(body, 'note', '验证说明')
    # A typed-in number is not an independent validation dataset.
    # Keep this as a recorded review attempt until verified evidence exists.
    candidate['validation'] = {
        'status': '样本不足', 'sample_size': 1,
        'minimum_sample_size': 30, 'validator': validator,
        'reviewed_at': w.now(), 'note': note,
        'reason': '当前仅有 1 笔已关联贷款，未提供可核验的独立样本和验证指标；不能判定通过',
    }
    candidate['status'] = '待补验证数据'
    _record(case, '记录候选版本验证结果',
            {'candidate_version': candidate_id, 'result': '样本不足', 'validator': validator})


def _evaluation_approve(case, body):
    candidate_id = required(body, 'candidate_version', '候选版本')
    candidate = next((item for item in case['evaluations']
                      if item.get('candidate_version') == candidate_id), None)
    if candidate is None:
        raise ValueError('候选版本不存在')
    if (candidate.get('validation') or {}).get('status') != '验证通过':
        raise ValueError('候选版本尚未通过独立样本验证，不能提交版本审批')
    raise ValueError('当前环境没有接入独立审批系统，不能标记版本已批准')


def _evaluation_publish(case, body):
    candidate_id = required(body, 'candidate_version', '候选版本')
    candidate = next((item for item in case['evaluations']
                      if item.get('candidate_version') == candidate_id), None)
    if candidate is None:
        raise ValueError('候选版本不存在')
    if (candidate.get('approval') or {}).get('status') != '已批准':
        raise ValueError('候选版本未完成验证和审批，不能发布至贷中')
    raise ValueError('当前环境未配置受控模型发布服务，不能更改线上评分模型')


ACTIONS = {'repayment': _repayment, 'correct-repayment': _correct_repayment,
           'adjust-allocation': _adjust_allocation,
           'import-bank-entries': _import_bank_entries,
           'verify-bank-entry': _verify_bank_entry,
           'complete-followup': _complete_followup,
           'assess': _assess, 'sync-status': _sync_status,
           'normal-review': _normal_review, 'strategy': _strategy,
           'contact-draft': _contact_draft,
           'contact': _contact, 'contact-direct': _contact_direct,
           'disposal': _disposal,
           'closure': _closure, 'evaluation': _evaluation,
           'evaluation-validate': _evaluation_validate,
           'evaluation-approve': _evaluation_approve,
           'evaluation-publish': _evaluation_publish}


def act(action, body):
    if action not in ACTIONS:
        raise ValueError('贷后操作不存在')
    if not isinstance(body, dict):
        raise ValueError('请求内容必须是 JSON 对象')
    with w.LOCK, w.db() as con:
        case = _load_or_seed(con, body.get('loan_id'))
        if case is None:
            raise ValueError('尚无已放款贷款，请先完成贷中放款')
        changed = ACTIONS[action](case, body)
        if action != 'sync-status' or changed:
            w.save(con, 'postloan', case['loan_id'], case)
        result = _view(case)
        result['cases'] = _case_options(con)
        return result
