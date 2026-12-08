"""Reviewed, source-backed knowledge for the local post-loan demonstration.

This module does not call a language model. Case facts remain unavailable to the
answer endpoint until a human explicitly approves their source-linked entry.
"""
from __future__ import annotations

import copy
import hashlib
import json
import re
from decimal import Decimal, InvalidOperation

import workflow as w


KIND = 'postloan_knowledge'
PENDING = '待审核'
APPROVED = '已核准'
RETIRED = '已停用'
RULE = '系统规则'
INSUFFICIENT = '现有已核准来源证据不足，无法回答该问题。'


def _text(value, limit=1500):
    """Keep knowledge fields as short plain text, never markup or controls."""
    if not isinstance(value, str):
        value = '' if value is None else str(value)
    value = re.sub(r'[\x00-\x1f\x7f]', ' ', value)
    value = re.sub(r'\s+', ' ', value).strip()
    value = value.replace('<', '＜').replace('>', '＞')
    return value[:limit]


def _required_text(body, key, label, limit):
    value = _text(body.get(key), limit + 1)
    if not value:
        raise ValueError(f'请填写{label}')
    if len(value) > limit:
        raise ValueError(f'{label}不能超过 {limit} 字')
    return value


def _money(value):
    try:
        number = Decimal(str(value))
        if not number.is_finite():
            raise InvalidOperation
        return f'{number:,.2f}'
    except (InvalidOperation, TypeError, ValueError):
        return _text(value, 40)


def _count(value):
    """Render a stored numeric count without an unnecessary decimal suffix."""
    try:
        number = Decimal(str(value))
        if number.is_finite() and number == number.to_integral_value():
            return str(int(number))
    except (InvalidOperation, TypeError, ValueError):
        pass
    return _text(value, 20)


def _hash(value):
    raw = json.dumps(value, ensure_ascii=False, sort_keys=True, default=str)
    return hashlib.sha256(raw.encode('utf-8')).hexdigest()


def _view_parts(view):
    if not isinstance(view, dict):
        raise ValueError('贷后数据无效')
    case = view.get('case') if 'case' in view else view
    if not isinstance(case, dict) or not case.get('loan_id'):
        raise ValueError('尚无已放款贷款，请先完成贷中放款')
    source = view.get('source') if 'case' in view else None
    return case, source if isinstance(source, dict) else {}


def _candidate(source_id, source_kind, source_ref, question, answer, raw,
               *, source_refs=None, valid=True, validation_message=''):
    return {
        'source_id': source_id,
        'source_kind': source_kind,
        'source_ref': source_ref,
        'source_refs': source_refs or [source_ref],
        'question': _text(question, 500),
        'answer': _text(answer),
        'source_hash': _hash(raw),
        'source_valid': valid,
        'validation_message': validation_message,
    }


def _rules():
    # These statements are documented calculations in postloan.py, not case facts.
    definitions = [
        ('rule:due-date', 'postloan.py:next_month/new_case', '还款到期日如何确定？',
         '本地口径中，首期到期日为放款后首个自然月同日；目标月份没有该日时取月末，此后逐月顺延。'),
        ('rule:allocation', 'postloan.py:_repayment', '实收还款如何分配？',
         '本地台账可按指定期次或从最早未还期次顺序分配实收；每期内先抵扣利息，再抵扣本金。相同交易流水号和相同内容重复提交不会新增记录。'),
        ('rule:overdue', 'postloan.py:_summary', '逾期天数如何计算？',
         '本地口径中，到期金额在评估日超过到期日及宽限天数后仍未还清，该期计入逾期；逾期天数从最早逾期到期日起算并扣除宽限天数。'),
        ('rule:closure', 'postloan.py:_closure', '满足什么条件才能结清？',
         '本地台账中，全部期次计划本金和利息均登记足额实收，且结清日期不早于放款日和最后一笔入账日后，才能确认结清。'),
    ]
    return [_candidate(ident, '系统计算规则', ref, q, a, {'ref': ref, 'answer': a})
            for ident, ref, q, a in definitions]


def _candidates(case, source):
    items = _rules()
    source_loan = source.get('loan') if isinstance(source.get('loan'), dict) else {}
    loan = source_loan or case
    loan_ref = 'source.loan' if source_loan else 'case'
    loan_kind = '本地预置贷款记录' if source.get('demo_only') else '贷中放款记录'
    loan_bits = [
        ('贷款编号', loan.get('name') or case.get('loan_id')),
        ('申请编号', loan.get('application') or case.get('application')),
        ('客户', loan.get('customer') or case.get('customer')),
        ('产品', loan.get('product') or case.get('product')),
        ('放款金额', _money(loan.get('amount') or case.get('amount')) + ' 元'),
        ('放款日期', _text(str(loan.get('time') or case.get('disbursed_at') or '')[:10], 20)),
    ]
    if loan.get('rate') is not None or case.get('rate') is not None:
        loan_bits.append(('参考年利率', f'{_text(loan.get("rate", case.get("rate")), 40)}%'))
    if loan.get('months') is not None or case.get('months') is not None:
        loan_bits.append(('期限', f'{_count(loan.get("months", case.get("months")))} 个月'))
    items.append(_candidate('upstream:loan', loan_kind, loan_ref,
                            '当前贷款的客户、产品和放款信息是什么？',
                            '；'.join(f'{label}：{_text(value, 200)}' for label, value in loan_bits if value), loan))

    application = source.get('application') or case.get('application')
    if application:
        application_kind = '预置申请关联' if source.get('demo_only') else '贷前申请关联'
        items.append(_candidate('upstream:application', application_kind, 'source.application',
                                '这笔贷款关联哪个申请？', f'当前贷款关联申请：{_text(application, 160)}。', application))
    score = source.get('score')
    if isinstance(score, dict) and score:
        bits = []
        if score.get('model_score') is not None:
            bits.append(f'保存的 hscredit 评分 {_text(score["model_score"], 30)}/850')
        if score.get('total') is not None:
            bits.append(f'策略用指数 {_text(score["total"], 30)}/100')
        if score.get('model_version'):
            bits.append(f'模型版本 {_text(score["model_version"], 80)}')
        if score.get('revision') is not None:
            bits.append(f'输入版本 {_text(score["revision"], 30)}')
        if bits:
            items.append(_candidate('upstream:score', '贷中评分记录', 'source.score',
                                    '本案放款前保存的评分是什么？',
                                    '；'.join(bits) + '。这些是本案保存的评分结果，不代表贷后模型验证指标。', score))
    decision = source.get('decision')
    if isinstance(decision, dict) and decision.get('outcome'):
        bits = [f'本案贷中决策结果：{_text(decision["outcome"], 80)}']
        if decision.get('reason'):
            bits.append(f'保存的依据：{_text(decision["reason"], 500)}')
        if decision.get('revision') is not None:
            bits.append(f'输入版本：{_text(decision["revision"], 30)}')
        items.append(_candidate('upstream:decision', '贷中决策记录', 'source.decision',
                                '本案贷中决策结果和依据是什么？', '；'.join(bits) + '。', decision))

    schedule = case.get('schedule') or []
    for row in schedule:
        if not isinstance(row, dict):
            continue
        period = row.get('period')
        if period is None:
            continue
        base = {key: row.get(key) for key in ('period', 'due_date', 'principal_due', 'interest_due', 'total_due')}
        items.append(_candidate(f'schedule:{period}', '还款计划', f'case.schedule[{period}]',
                                f'第 {period} 期应在何时还款，应还多少？',
                                f'第 {period} 期到期日 {_text(row.get("due_date"), 20)}，计划应还 {_money(row.get("total_due"))} 元，其中本金 {_money(row.get("principal_due"))} 元、利息 {_money(row.get("interest_due"))} 元。',
                                base))
    unpaid = [row for row in schedule if isinstance(row, dict)
              and Decimal(str(row.get('remaining_total', 0))) > 0]
    if unpaid:
        next_row = min(unpaid, key=lambda row: row.get('due_date') or '9999-12-31')
        items.append(_candidate('schedule:next', '还款计划', 'case.schedule[*]',
                                '当前下一期未结清还款何时到期？',
                                f'当前最早未结清的是第 {_text(next_row.get("period"), 20)} 期，到期日 {_text(next_row.get("due_date"), 20)}，该期尚余 {_money(next_row.get("remaining_total"))} 元。',
                                {'schedule': schedule, 'next_period': next_row.get('period')},
                                source_refs=[f'case.schedule[{next_row.get("period")}]']))

    payments = [p for p in (case.get('payments') or []) if isinstance(p, dict)]
    receipts = [r for r in (case.get('receipts') or []) if isinstance(r, dict)]
    if receipts:
        total = sum((Decimal(str(r.get('amount', 0))) for r in receipts), Decimal(0))
        refs = [f'case.receipts[{i}]' for i in range(len(receipts))]
        items.append(_candidate('payments:summary', '交易流水汇总', 'case.receipts[*]',
                                '本案累计登记了多少实收还款？',
                                f'当前贷款已登记 {len(receipts)} 笔交易流水，共 {_money(total)} 元；这些交易分配到 {len(payments)} 条期次记录。',
                                {'receipts': receipts, 'allocation_count': len(payments)},
                                source_refs=refs))
    for index, receipt in enumerate(receipts):
        reference = _text(receipt.get('reference'), 200)
        ident = hashlib.sha256(reference.encode('utf-8')).hexdigest()[:16]
        allocations = receipt.get('allocations') or []
        periods = '、'.join(str(row.get('period')) for row in allocations if isinstance(row, dict))
        items.append(_candidate(f'receipt:{ident}', '交易流水', f'case.receipts[{index}]',
                                f'流水 {reference} 的实收详情是什么？',
                                f'交易流水 {reference}：于 {_text(receipt.get("received_at"), 20)} 登记实收 {_money(receipt.get("amount"))} 元，渠道 {_text(receipt.get("channel"), 80)}；分配期次 {periods or "未记录"}。',
                                receipt))
    by_period = {}
    for index, payment in enumerate(payments):
        period = payment.get('period')
        by_period.setdefault(period, []).append((index, payment))
    for period, rows in by_period.items():
        total = sum((Decimal(str(row.get('amount', 0))) for _, row in rows), Decimal(0))
        items.append(_candidate(f'payment-period:{period}', '分期实收汇总',
                                f'case.payments[period={period}]',
                                f'第 {period} 期实际收到多少还款？',
                                f'第 {_text(period, 20)} 期已有 {len(rows)} 条交易分配记录，合计 {_money(total)} 元。',
                                [row for _, row in rows],
                                source_refs=[f'case.payments[{i}]' for i, _ in rows]))

    assessments = case.get('assessments') or []
    current_assessment = (assessments[-1] if assessments and isinstance(assessments[-1], dict)
                          else None)
    assessment_current = bool(current_assessment and
                              (current_assessment.get('ledger_fingerprint') == case.get('ledger_fingerprint')
                               if current_assessment.get('ledger_fingerprint')
                               else current_assessment.get('ledger_revision') == len(payments)))
    assessment_index = len(assessments) - 1
    if assessments:
        latest = assessments[-1]
        if isinstance(latest, dict):
            valid = assessment_current
            note = '' if valid else '还款流水已变化，请重新计算逾期后再审核此知识。'
            items.append(_candidate('assessment:latest', '逾期判断记录',
                                    f'case.assessments[{len(assessments)-1}]',
                                    '本案最近一次逾期判断结果是什么？',
                                    f'截至 {_text(latest.get("as_of"), 20)}，宽限 {_text(latest.get("grace_days"), 20)} 天，逾期 {_text(latest.get("dpd"), 20)} 天，逾期金额 {_money(latest.get("overdue_amount"))} 元；分流为 {_text(latest.get("route"), 80)}。',
                                    {'assessment': latest, 'payment_count': len(payments)},
                                    valid=valid, validation_message=note))

    for field, ident, kind, question, answer_fn in (
        ('normal_reviews', 'normal-review:latest', '正常贷后检查记录',
         '本案最近一次正常贷后检查结果是什么？',
         lambda r: (f'最近一次正常贷后检查：客户联系情况 {_text(r.get("contact_result"), 160)}；'
                    f'下次跟进日期 {_text(r.get("next_review_date"), 20)}；'
                    f'检查记录 {_text(r.get("note"), 400)}。')),
        ('strategies', 'strategy:latest', '催收策略记录',
         '本案最近一次催收跟进策略是什么？',
         lambda r: (f'最近一次催收策略分层 {_text(r.get("level"), 40)}；'
                    f'渠道 {_text(r.get("channel"), 160)}；频次 {_text(r.get("frequency"), 80)}；'
                    f'下一步 {_text(r.get("next_action"), 160)}；负责人 {_text(r.get("owner"), 80)}。')),
        ('disposals', 'disposal:latest', '处置建议记录',
         '本案最近一次不良处置建议是什么？',
         lambda r: (f'最近一次处置建议：系统辅助方向 {_text(r.get("suggestion"), 80)}；'
                    f'人工选择 {_text(r.get("choice"), 80)}；状态 {_text(r.get("status"), 80)}；'
                    f'核实说明 {_text(r.get("note"), 400)}。')),
    ):
        records = case.get(field) or []
        if records and isinstance(records[-1], dict):
            last = records[-1]
            valid = assessment_current and last.get('assessment_index') == assessment_index
            items.append(_candidate(
                ident, kind, f'case.{field}[{len(records)-1}]', question,
                answer_fn(last),
                {'last': last, 'assessment_index': assessment_index,
                 'latest_assessment': current_assessment, 'payment_count': len(payments)},
                valid=valid,
                validation_message='' if valid else '逾期判断或还款流水已变化，请完成当前评估后重新办理。'))

    contacts = case.get('contacts') or []
    if contacts and isinstance(contacts[-1], dict):
        last = contacts[-1]
        bits = [f'最近一次客户联系渠道：{_text(last.get("channel"), 80)}',
                f'联系结果：{_text(last.get("result"), 200)}']
        if last.get('promise_date'):
            bits.append(f'承诺还款日期：{_text(last["promise_date"], 20)}')
        if last.get('time'):
            bits.append(f'记录时间：{_text(last["time"], 40)}')
        items.append(_candidate('contact:latest', '客户联系记录',
                                f'case.contacts[{len(contacts)-1}]',
                                '本案最近一次客户联系结果是什么？', '；'.join(bits) + '。',
                                {'last': last, 'contact_count': len(contacts)}))

    closure = case.get('closure')
    if isinstance(closure, dict):
        answer = (f'本案已于 {_text(closure.get("as_of"), 20)} 登记结清，结清编号 '
                  f'{_text(closure.get("name"), 80)}；核对交易流水 {len(receipts)} 笔。')
    else:
        answer = '当前贷后记录尚无结清确认。'
    items.append(_candidate('closure:status', '结清记录', 'case.closure',
                            '本案是否已经结清？', answer,
                            {'closure': closure, 'receipt_count': len(receipts)}))
    return items


def _sync(con, case, source):
    loan_id = _text(case['loan_id'], 200)
    doc = w.load(con, KIND, loan_id) or {'loan_id': loan_id, 'entries': {}}
    entries = doc.setdefault('entries', {})
    candidates = _candidates(case, source)
    seen = set()
    changed = False
    for candidate in candidates:
        ident = candidate['source_id']
        seen.add(ident)
        existing = entries.get(ident)
        if existing is None:
            status = RULE if ident.startswith('rule:') else PENDING
            entries[ident] = {**candidate, 'status': status, 'version': 1,
                              'reviewed_by': None, 'reviewed_at': None, 'reason': '',
                              'audit': [{'action': '生成规则' if status == RULE else '生成候选',
                                         'version': 1, 'time': w.now(),
                                         'source_hash': candidate['source_hash'],
                                         'question': candidate['question'],
                                         'answer': candidate['answer']}]}
            changed = True
        elif (existing.get('source_hash') != candidate['source_hash']
              or existing.get('source_valid') != candidate['source_valid']):
            prior_status = existing['status']
            prior = {key: existing.get(key) for key in
                     ('source_hash', 'source_ref', 'question', 'answer')}
            existing.update(candidate)
            existing['version'] += 1
            existing['status'] = RULE if ident.startswith('rule:') else RETIRED if prior_status == RETIRED else PENDING
            existing['reviewed_by'] = None
            existing['reviewed_at'] = None
            existing['reason'] = '来源记录已更新，需重新审核' if existing['status'] == PENDING else ''
            existing['audit'].append({'action': '来源更新', 'version': existing['version'],
                                      'previous_status': prior_status, 'previous': prior,
                                      'source_hash': candidate['source_hash'],
                                      'time': w.now()})
            changed = True
        else:
            # Keep reviewer wording while the exact underlying source is unchanged.
            for key in ('source_ref', 'source_refs', 'source_kind', 'source_valid', 'validation_message'):
                if existing.get(key) != candidate[key]:
                    existing[key] = candidate[key]
                    changed = True
    for ident, entry in entries.items():
        if ident not in seen and entry['status'] != RETIRED:
            entry['version'] += 1
            entry['status'] = RETIRED
            entry['reason'] = '来源记录已不存在'
            entry['audit'].append({'action': '来源消失', 'version': entry['version'],
                                   'source_hash': entry.get('source_hash'), 'time': w.now()})
            changed = True
    if changed:
        w.save(con, KIND, loan_id, doc)
    return doc


def _public(doc):
    entries = [copy.deepcopy(entry) for entry in doc['entries'].values()
               if entry['source_id'] != 'evaluation:latest']
    entries.sort(key=lambda item: (item['status'] == RULE, item['source_id']))
    return {
        'loan_id': doc['loan_id'],
        'entries': entries,
        'approved_count': sum(e['status'] == APPROVED for e in entries),
        'candidate_count': sum(e['status'] == PENDING for e in entries),
        'rule_count': sum(e['status'] == RULE for e in entries),
    }


def state(view):
    case, source = _view_parts(view)
    with w.LOCK, w.db() as con:
        return _public(_sync(con, case, source))


def review(view, body):
    case, source = _view_parts(view)
    if not isinstance(body, dict):
        raise ValueError('请求内容必须是 JSON 对象')
    ident = _required_text(body, 'source_id', '来源编号', 200)
    action = _required_text(body, 'action', '审核操作', 20)
    reviewer = _required_text(body, 'reviewer', '审核人', 80)
    if action not in ('approve', 'edit', 'retire'):
        raise ValueError('审核操作不存在')
    reason = _text(body.get('reason'), 501)
    if len(reason) > 500:
        raise ValueError('审核说明不能超过 500 字')
    with w.LOCK, w.db() as con:
        doc = _sync(con, case, source)
        entry = doc['entries'].get(ident)
        if not entry or ident == 'evaluation:latest':
            raise ValueError('来源编号不存在')
        if entry['status'] == RULE:
            raise ValueError('系统计算规则不能作为案例知识修改')
        if action == 'approve':
            if entry['status'] == RETIRED:
                raise ValueError('已停用知识不能直接核准')
            if not entry.get('source_valid', True):
                raise ValueError(entry.get('validation_message') or '来源已失效，请重新核对')
            if entry['status'] == APPROVED:
                raise ValueError('该知识已核准；修改请使用编辑操作')
        elif entry['status'] != APPROVED:
            raise ValueError('只能编辑或停用已核准知识')
        edits = {}
        for field, label, limit in (('question', '知识问题', 500), ('answer', '知识答案', 1500)):
            if field in body:
                value = _required_text(body, field, label, limit)
                if value != entry[field]:
                    edits[field] = value
        if action == 'edit' and not edits:
            raise ValueError('请填写要修改的问题或答案')
        if (action == 'edit' or action == 'retire' or edits) and not reason:
            raise ValueError('请填写审核说明')
        if action == 'retire' and edits:
            raise ValueError('停用操作不能同时修改内容')
        entry.update(edits)
        entry['status'] = RETIRED if action == 'retire' else APPROVED
        entry['version'] += 1
        entry['reviewed_by'] = reviewer
        entry['reviewed_at'] = w.now()
        entry['reason'] = reason
        entry['audit'].append({'action': action, 'version': entry['version'],
                               'reviewer': reviewer, 'reason': reason,
                               'question': entry['question'], 'answer': entry['answer'],
                               'time': entry['reviewed_at']})
        w.save(con, KIND, doc['loan_id'], doc)
        return _public(doc)


def _intent(question, entries):
    q = re.sub(r'\s+', '', question.lower())
    rule_request = any(x in q for x in ('规则', '如何', '怎么算', '怎么计算', '条件', '怎样', '方式', '先扣'))
    if rule_request:
        if any(x in q for x in ('到期', '应还日', '还款日', '月末')):
            return 'rule:due-date'
        if any(x in q for x in ('抵扣', '分配', '先利息', '先本金', '先扣')):
            return 'rule:allocation'
        if any(x in q for x in ('逾期', 'dpd', '宽限')):
            return 'rule:overdue'
        if any(x in q for x in ('结清', '还清')):
            return 'rule:closure'
    for entry in entries.values():
        if not entry['source_id'].startswith('receipt:'):
            continue
        match = re.match(r'流水 (.+?) 的实收详情', entry['question'])
        if match and len(match.group(1)) >= 4 and match.group(1).lower() in question.lower():
            return entry['source_id']
    period_match = re.search(r'第([0-9]+)期', q)
    period = period_match.group(1) if period_match else None
    if any(x in q for x in ('到期', '应还', '还款计划', '计划还款')):
        return f'schedule:{period}' if period else 'schedule:next' if any(x in q for x in ('下一', '下期', '最近', '当前')) else None
    if any(x in q for x in ('实收', '到账', '还款流水', '还了', '已还', '累计还款', '实际还款', '收到多少', '还款情况')):
        return f'payment-period:{period}' if period else 'payments:summary'
    if any(x in q for x in ('贷后检查', '正常检查', '下次跟进', '回访')):
        return 'normal-review:latest'
    if any(x in q for x in ('处置建议', '处置方向', '不良处置', '重组建议')):
        return 'disposal:latest'
    if any(x in q for x in ('催收策略', '跟进策略', '跟进方案', '催收分层')):
        return 'strategy:latest'
    if any(x in q for x in ('逾期', 'dpd', '宽限', '分流')):
        return 'assessment:latest'
    if any(x in q for x in ('联系', '沟通', '催收结果', '承诺还款')):
        return 'contact:latest'
    if any(x in q for x in ('结清', '还清', '关闭贷款')):
        return 'closure:status'
    if any(x in q for x in ('审批', '决策', '准入', '授信结果')):
        return 'upstream:decision'
    if any(x in q for x in ('评分', 'hscredit', '模型分', '风险指数')):
        return 'upstream:score'
    if any(x in q for x in ('申请编号', '申请单', '哪个申请')):
        return 'upstream:application'
    if any(x in q for x in ('客户', '产品', '放款', '贷款金额', '贷款编号', '利率', '期限')):
        return 'upstream:loan'
    return None


def _operation_help(view, question, current_route=''):
    """Answer bounded page-use questions from the implemented workflow, not a model."""
    q = re.sub(r'\s+', '', question.lower())
    if not any(token in q for token in ('怎么', '如何', '在哪', '操作', '办理', '使用', '步骤', '流程', '开展')):
        return None
    if any(token in q for token in ('怎么算', '怎么计算', '如何计算', '计算规则', '到期日如何', '抵扣规则')):
        return None
    guides = [
        (('结清', '还清'), 'loan-closure', '贷款结清',
         '先在贷后办理页导入并核对到账流水、完成还款分配；满足合同结清条件后，在“贷款结清”页核对余额、确认并下载结清证明。'),
        (('模型', '策略评估', '版本反馈', '改进建议'), 'credit-ai-postloan',
         '还款周期分析', '当前不设置单独的模型与策略评估办理节点。可在贷后办理页查看本笔贷款的完整还款周期和效果；模型验证与发布不由单案完成。'),
        (('处置', '不良', '重组'), 'credit-ai-postloan', '逾期跟进',
         '当前贷款进入逾期状态时，贷后办理页会显示跟进建议、沟通记录和人工处置。处置方向需人工选择与留痕，升级处置仍须审批。'),
        (('沟通', '话术', '联系'), 'credit-ai-postloan', '客户沟通',
         '在贷后办理页形成当前逾期对应的跟进方案，再如实登记联系渠道、结果、经办人和实际沟通记录；未接通时选择对应结果，不会自动向客户发送消息。'),
        (('催收', '逾期跟进', '跟进方案'), 'credit-ai-postloan', '逾期跟进',
         '贷后办理页自动根据计划、到账和宽限期显示逾期状态。逾期时在同页核对还款能力、意愿及联系方式，形成待人工确认的跟进建议。'),
        (('逾期', '分流', '状态判断'), 'credit-ai-postloan', '还款状态',
         '贷后办理页自动读取计划和已登记到账，显示当前是否逾期。到账有误可在同页更正，状态和周期图表会随之更新。'),
        (('还款', '收款', '流水', '到账'), 'credit-ai-postloan', '还款登记',
         '在贷后办理页导入 CSV 或 XLSX 到账文件，打开原件核对，由另一人确认后按最早未清期次登记分配。若登记错误，可在同页选择任意一笔更正并重算后续分配。'),
        (('正常', '回访', '贷后检查'), 'credit-ai-postloan', '正常还款观察',
         '正常还款时在贷后办理页查看历史履约、当前状态和本期检查，保存客户联系与下次跟进日期；已结清贷款仅供查阅。'),
        (('周期', '图表', '数据', '效果', '分析'), 'credit-ai-postloan', '还款周期分析',
         '在贷后办理页下方切换履约进度、资金结构、逾期表现和跟进记录；切换已结清贷款可查看完整还款周期。'),
    ]
    def result(route, answer):
        return {'question': question, 'answer': answer, 'supported': True,
                'answer_type': '页面操作指引', 'route': route,
                'citations': [{'source_id': f'guide:{route}', 'source_kind': '系统操作指引',
                               'source_ref': f'/app/{route}', 'source_refs': [f'/app/{route}'],
                               'version': 1}]}
    for tokens, route, title, answer in guides:
        if any(token in q for token in tokens):
            return result(route, answer)
    if any(token in q for token in ('这个', '当前', '本页', '页面')):
        if current_route in ('normal-postloan-management', 'overdue-detection',
                             'repayment-management', 'postloan-analytics',
                             'model-policy-evaluation'):
            current_route = 'credit-ai-postloan'
        if current_route == 'credit-ai-postloan':
            return result(current_route, '先在页首选择贷款案例，再在同一页办理还款、查看逾期状态与全周期图表；贷款结清和证明下载在单独的“贷款结清”页。')
        for tokens, route, title, answer in guides:
            if current_route == route:
                return result(route, answer)
    return None


def ask(view, body):
    case, source = _view_parts(view)
    if not isinstance(body, dict):
        raise ValueError('请求内容必须是 JSON 对象')
    question = _required_text(body, 'question', '问题', 300)
    for kind, expected in (('LOAN-', str(case['loan_id'])),
                           ('APP-', str(case.get('application') or source.get('application') or ''))):
        explicit = re.findall(rf'(?i)\b{kind}[A-Z0-9-]+\b', question)
        if explicit and any(value.lower() != expected.lower() for value in explicit):
            return {'question': question, 'answer': INSUFFICIENT,
                    'supported': False, 'citations': []}
    help_answer = _operation_help(view, question, _text(body.get('current_route'), 80))
    if help_answer:
        return help_answer
    with w.LOCK, w.db() as con:
        doc = _sync(con, case, source)
        ident = _intent(question, doc['entries'])
        entry = doc['entries'].get(ident) if ident else None
        if not entry or entry['status'] not in (APPROVED, RULE) or not entry.get('source_valid', True):
            return {'question': question, 'answer': INSUFFICIENT, 'supported': False,
                    'citations': []}
        return {'question': question, 'answer': entry['answer'], 'supported': True,
                'citations': [{'source_id': entry['source_id'],
                               'source_kind': entry['source_kind'],
                               'source_ref': entry['source_ref'],
                               'source_refs': entry['source_refs'],
                               'version': entry['version']}],
                'answer_type': '系统计算规则' if entry['status'] == RULE else '人工核准记录'}
