"""Assistant operation capabilities: progress awareness + intent → pending action cards → execute.

进度感知：只读汇总贷前/贷中/贷后实时状态。
代执行：把口语意图映射为现有后端动作，生成「待执行卡片」；用户在聊天里点确认后才真正调用。
安全：写操作必须携带用户确认的 card_id（一次性），危险动作额外要求 ack 参数。
"""
from __future__ import annotations

import datetime
import re
import uuid

import assistant_service
import demo_platform
import midloan
import operation_log
import postloan
import workflow


# ────────────────────────── 进度感知 ──────────────────────────

def _fmt_amount(value) -> str:
    try:
        return f'{float(value):,.2f}'
    except (TypeError, ValueError):
        return str(value)


def _preloan_progress() -> dict:
    d = workflow.state()
    stage = int(d.get('stage') or 0)
    names = ['营销获客', '客户资料与贷款申请', '产品推荐', '资格核验', '完成记录']
    steps = []
    done = ['已登记线索（' + (d.get('lead') or {}).get('name', '有') + '）'] if d.get('lead') else None
    if d.get('ticket'):
        steps.append('已生成资格工单 ' + d['ticket'].get('name', ''))
    if d.get('result'):
        passed = [p['name'] for p in d['result'].get('products', []) if p.get('passed')]
        steps.append('产品推荐已完成，符合条件：' + ('、'.join(passed) if passed else '无'))
    if d.get('qualification'):
        steps.append('资格核验状态：' + str((d.get('qualification') or {}).get('status')))
    if d.get('handoff'):
        steps.append('已生成贷款申请 ' + d['handoff'].get('application', ''))
    current = names[stage] if 0 <= stage < len(names) else '已完成'
    next_hint = None
    if not d.get('handoff'):
        next_map = {0: '进入“客户资料与贷款申请”提交资料', 1: '查看产品推荐并确认产品',
                    2: '进入资格核验并确认', 3: '确认生成贷款申请'}
        next_hint = next_map.get(stage, '完成贷前流程')
    return dict(module='贷前', current=current, stage=stage, steps=steps or done or [],
                detail=d.get('ticket'), next=next_hint,
                route='/app/credit-ai-preloan')


def _midloan_progress() -> dict:
    d = midloan.state()
    if not d.get('id'):
        return dict(module='贷中', current='尚未接收贷前申请',
                    steps=['请先在贷中工作台“接收贷前工单”'], next='接收贷前工单',
                    route='/app/credit-ai-midloan')
    steps = []
    score = d.get('score') or {}
    if score:
        steps.append(f"信用评估已完成：hscredit {score.get('model_score')}/850，策略用指数 {score.get('total')}/100（第 {score.get('revision')} 版）")
    decision = d.get('decision') or {}
    if decision:
        sel = decision.get('amount_selection') or {}
        steps.append(f"授信决策：{decision.get('outcome')}（{decision.get('reason', '')[:40]}）"
                     + (f"；已选额度方案：{sel.get('label')} {_fmt_amount(sel.get('amount'))} 元" if sel else '；尚未选择额度方案'))
    terms = d.get('terms')
    if terms:
        steps.append(f"授信条件已确认：{terms.get('amount')} 元 / {terms.get('months'):g} 个月 / {terms.get('rate')}%（{terms.get('name')}）")
    contract = d.get('contract') or {}
    if contract:
        steps.append('合同核对：' + ('已确认（' + str(contract.get('note', ''))[:30] + '）' if contract.get('confirmed') else '已生成待确认')
                     + ('；已上传模板并核对' if contract.get('uploaded') else ''))
    opinion = d.get('opinion') or {}
    if opinion:
        steps.append('审批意见：' + ('已确认' if opinion.get('confirmed') else '草稿已生成待确认'))
    loan = d.get('loan')
    if loan:
        steps.append(f"已放款：{loan.get('name')}，状态“{loan.get('status')}”，{_fmt_amount(loan.get('amount'))} 元")
    current = '已放款（进入贷后）' if loan else '办理中'
    next_hint = None
    if not loan:
        if not score:
            next_hint = '运行信用风险评估'
        elif not decision:
            next_hint = '执行授信决策'
        elif not decision.get('amount_selection'):
            next_hint = '选择额度方案'
        elif not terms:
            next_hint = '确认授信条件'
        elif not (contract or {}).get('confirmed'):
            next_hint = '核对并确认合同'
        elif not (opinion or {}).get('confirmed'):
            next_hint = '生成并确认审批意见'
        else:
            next_hint = '创建贷款与模拟放款'
    return dict(module='贷中', current=current, steps=steps,
                application=d.get('application'), revision=d.get('revision'),
                history=[dict(action=h.get('action'), time=str(h.get('time'))[:16])
                         for h in (d.get('history') or [])[-3:]],
                next=next_hint, route='/app/credit-ai-midloan')


def _postloan_progress() -> dict:
    view = postloan.state()
    case = view.get('case') or {}
    summary = view.get('summary') or {}
    if not case.get('loan_id'):
        return dict(module='贷后', current='尚无已放款贷款', steps=[], next='完成贷中放款后进入贷后',
                    route='/app/credit-ai-postloan')
    steps = [f"当前贷款 {case['loan_id']}（{case.get('customer')} · {case.get('product')}）"]
    if case.get('closure'):
        steps.append(f"已结清（{case['closure'].get('as_of')}），收款 {case['closure'].get('receipt_count')} 笔")
    else:
        if summary.get('dpd'):
            steps.append(f"当前逾期 DPD {summary['dpd']} 天，逾期金额 {_fmt_amount(summary.get('overdue_amount'))} 元")
        steps.append(f"已收 {_fmt_amount(summary.get('paid_amount'))} 元 / 未还 {_fmt_amount(summary.get('remaining_total'))} 元"
                     + (f"，下期到期 {summary.get('next_future_due_date')}" if summary.get('next_future_due_date') else ''))
        pending = [e for e in case.get('bank_entries', []) if e.get('status') == '待核对']
        if pending:
            steps.append(f"有 {len(pending)} 笔到账流水待核对")
    cases = view.get('cases') or []
    return dict(module='贷后', current=case.get('closure') and '已结清' or str(summary.get('loan_status') or '办理中'),
                steps=steps,
                cases=[dict(loan_id=x.get('loan_id'), label=x.get('scenario_label'), route=x.get('route')) for x in cases],
                next=None if case.get('closure') else '在办理页核对到账并登记还款',
                route='/app/repayment-management')


def progress() -> dict:
    value = {'preloan': _preloan_progress(), 'midloan': _midloan_progress(), 'postloan': _postloan_progress()}
    try:
        value['recent_ops'] = operation_log.recent(3)
    except Exception:
        value['recent_ops'] = []
    return value


# ────────────────────────── 代执行（意图 → 卡片 → 执行）──────────────────────────

# 卡片存储：进程内一次性令牌（demo 无多用户，进程内存即可）
_CARDS: dict[str, dict] = {}
DANGEROUS = {'disburse', 'closure', 'restart-score', 'confirm-reject', 'reset'}


class CardError(ValueError):
    pass


MIDLOAN_ACTIONS = {
    'score': midloan.score, 'decide': midloan.decide, 'choose-amount': midloan.choose_amount,
    'confirm': midloan.confirm, 'contract': midloan.contract, 'opinion': midloan.opinion,
    'opinion-confirm': midloan.opinion_confirm, 'disburse': midloan.disburse,
}


def _card(action: str, title: str, endpoint: str, body: dict, fields: list[dict] | None = None,
          danger: str = '', extra: str = '') -> dict:
    card_id = 'CARD-' + uuid.uuid4().hex[:10].upper()
    card = dict(card_id=card_id, action=action, title=title, endpoint=endpoint,
                body=body, fields=fields or [], danger=danger, extra=extra)
    _CARDS[card_id] = card
    if len(_CARDS) > 64:
        for k in list(_CARDS)[:-32]:
            _CARDS.pop(k, None)
    return card


def _postloan_case_id() -> str:
    view = postloan.state()
    case = view.get('case') or {}
    if not case.get('loan_id'):
        raise CardError('当前没有已放款的贷后贷款')
    return case['loan_id']


def plan_intent(question: str, current_loan_id: str | None = None) -> dict | None:
    """把口语意图映射为待执行卡片；返回 dict（卡片/进度/说明）或 None（不认识的意图）。"""
    q = ''.join(str(question).split())
    loan_id = str(current_loan_id or '').strip() or None
    if not loan_id:
        try:
            loan_id = _postloan_case_id()
        except CardError:
            pass

    # ── 项目：新建信贷项目 ──
    if re.search(r'(新建|新增|创建|建立|建)(一个|个|一条|新的)?(信贷)?项目', q):
        employees = [x['name'] for x in demo_platform.employees()]
        products = demo_platform.loan_product_overview()['products']
        return _card('project.create', '新建信贷项目', '/api/demo/project', {},
                     fields=[dict(name='project_name', label='项目名称', type='text', required=True),
                             dict(name='customer', label='客户名称', type='text', required=True),
                             dict(name='customer_type', label='客户类型', type='select', options=[
                                 {'value': 'salaried', 'label': '个人受薪客户'},
                                 {'value': 'business', 'label': '个体工商户 / 企业客户'}], required=True),
                             dict(name='purpose', label='融资用途', type='select', options=[
                                 '消费', '装修', '教育', '经营周转', '采购备货', '流动资金'], required=True),
                             dict(name='amount', label='申请金额（元）', type='number', required=True),
                             dict(name='months', label='申请期限（月）', type='number', required=True),
                             dict(name='product', label='意向信贷产品（可选）', type='select', options=[
                                 {'value': '', 'label': '暂不指定'},
                                 *[{'value': x['code'], 'label': x['name']} for x in products]], required=False),
                             dict(name='owner', label='负责人', type='select', options=employees, required=True)],
                     extra='确认后会建立项目、客户线索和贷前案例，并自动生成资料收集阶段的 Todo。')

    # ── 项目：新建 Todo ──
    if re.search(r'(新建|新增|创建|建立)(一个|个|一条|新的)?(项目)?(待办|任务)',q):
        overview=demo_platform.project_overview();today=datetime.date.today().isoformat()
        return _card('project.task.create','新建项目待办','/api/demo/project-task',{'create':True},
                     fields=[dict(name='project_id',label='所属信贷项目',type='select',options=[
                                 {'value':x['id'],'label':f"{x.get('title') or x['customer']} · {x['customer']} · {x['stage']}"} for x in overview['projects']],required=True),
                             dict(name='title',label='待办标题',type='text',required=True),
                             dict(name='category',label='待办类型',type='select',options=['材料核对','风险审查','合同与放款','贷后管理','客户沟通','其他'],required=True),
                             dict(name='description',label='详细说明',type='text',required=True),
                             dict(name='acceptance',label='完成标准',type='text',required=True),
                             dict(name='owner',label='负责人',type='select',options=[x['name'] for x in overview['employees']],required=True),
                             dict(name='priority',label='优先级',type='select',options=['中','高','紧急','低'],required=True),
                             dict(name='due_date',label='截止日期',type='date',value=today,required=True)],
                     extra='确认后待办会进入项目 Todo 看板，并保持与所属项目信息关联。')

    # ── 销售：新增营销线索 ──
    if re.search(r'(新建|新增|创建|建立|登记)(一个|个|一条|新的)?(营销|销售)?线索',q):
        return _card('sales.lead.create','新增营销线索','/api/demo/sales-lead',{},
                     fields=[dict(name='customer',label='客户名称',type='text',required=True),
                             dict(name='phone',label='联系电话（可选）',type='text',required=False),
                             dict(name='source',label='线索来源',type='select',options=['网点到访','客户转介','线上咨询','电话咨询','合作渠道'],required=True),
                             dict(name='need',label='融资需求',type='text',required=True),
                             dict(name='expected_amount',label='预计融资金额（元）',type='number',required=True),
                             dict(name='owner',label='负责人',type='select',options=[x['name'] for x in demo_platform.employees()],required=True),
                             dict(name='next_followup',label='下次跟进日期',type='date',value=datetime.date.today().isoformat(),required=True)],
                     extra='确认后线索进入销售工作区的客户机会池。')

    # ── 客户支持：新建工单 ──
    if re.search(r'(新建|新增|创建|建立)(一个|个|一条|新的)?(客户支持|客服|投诉)?工单',q):
        overview=demo_platform.support_overview()
        return _card('support.ticket.create','新建客户支持工单','/api/demo/support-ticket',{'create':True},
                     fields=[dict(name='project_id',label='关联客户与项目',type='select',options=[
                                 {'value':x['id'],'label':f"{x['customer']} · {x['stage']} · {x['id']}"} for x in overview['projects']],required=True),
                             dict(name='category',label='工单分类',type='select',options=overview['categories'],required=True),
                             dict(name='subject',label='工单主题',type='text',required=True),
                             dict(name='channel',label='受理渠道',type='select',options=['在线客服','电话','微信客服','投诉热线','客户经理转办'],required=True),
                             dict(name='priority',label='优先级',type='select',options=['中','高','紧急','低'],required=True),
                             dict(name='owner',label='负责人（可待分配）',type='select',options=[{'value':'','label':'待分配'}, *[{'value':x['name'],'label':x['name']} for x in overview['employees']]],required=False),
                             dict(name='description',label='客户诉求',type='text',required=True)],
                     extra='确认后工单会进入客户支持队列并继承关联项目的贷款与风险信息。')

    # ── 信贷产品：新增产品 ──
    if re.search(r'(新建|新增|创建|增加)(一个|个|一款|新的)?(信贷|贷款)?产品',q):
        return _card('product.create','增加信贷产品','/api/demo/loan-product',
                     {'min_income':0,'max_dti':60,'min_work_years':0,'min_credit_years':0,'max_defaults':0},
                     fields=[dict(name='code',label='产品编号',type='text',required=True),dict(name='name',label='产品名称',type='text',required=True),
                             dict(name='positioning',label='产品定位',type='text',required=True),
                             dict(name='segment',label='适用客群',type='select',options=[{'value':'salaried','label':'个人受薪客户'},{'value':'business','label':'小微经营客户'}],required=True),
                             dict(name='min_amount',label='最低额度（元）',type='number',required=True),dict(name='max_amount',label='最高额度（元）',type='number',required=True),
                             dict(name='min_months',label='最短期限（月）',type='number',required=True),dict(name='max_months',label='最长期限（月）',type='number',required=True),
                             dict(name='rate',label='参考年利率（%）',type='number',required=True),
                             dict(name='purposes',label='适用用途（逗号分隔）',type='text',required=True),
                             dict(name='required_materials',label='申请材料（逗号分隔）',type='text',required=True),
                             dict(name='summary',label='产品说明',type='text',required=True)],
                     extra='确认后产品会加入信贷产品货架；详细准入阈值可在产品页面继续维护。')

    # ── 信贷产品：选择客户进行匹配 ──
    if '匹配' in q and '产品' in q and ('客户' in q or '申请' in q):
        overview=demo_platform.loan_product_overview()
        return _card('product.match','客户与信贷产品匹配','/api/demo/loan-product-match',{},
                     fields=[dict(name='application',label='选择客户',type='select',options=[
                                 {'value':x['application'],'label':f"{x['customer']} · {x['segment_label']} · {x['application']}"} for x in overview['match_customers']],required=True),
                             dict(name='product_code',label='选择信贷产品',type='select',options=[
                                 {'value':x['code'],'label':x['name']} for x in overview['products']],required=True)],
                     extra='确认后按产品准入规则逐项匹配，不会改变客户当前申请流程。')

    # ── 押品：新增并建档 ──
    if re.search(r'(新建|新增|创建|增加)(一个|个|一项|新的)?押品',q):
        overview=demo_platform.collateral_overview();today=datetime.date.today().isoformat()
        return _card('collateral.create','新增押品并建档','/api/demo/collateral-create',{},
                     fields=[dict(name='project_id',label='关联信贷案例',type='select',options=[
                                 {'value':x['id'],'label':f"{x['customer']} · {x['case_type']} · {x['id']}"} for x in overview['cases']],required=True),
                             dict(name='name',label='押品名称',type='text',required=True),dict(name='type',label='押品类型',type='select',options=['房产','车辆','机器设备','存货','应收账款','其他'],required=True),
                             dict(name='category',label='押品类别',type='text',required=True),dict(name='location',label='存放地点或坐落',type='text',required=True),dict(name='quantity',label='数量',type='text',required=True),
                             dict(name='market_value',label='市场价值（元）',type='number',required=True),dict(name='recognized_value',label='认定价值（元）',type='number',required=True),dict(name='allocated',label='担保债权（元）',type='number',required=True),
                             dict(name='registration',label='登记信息',type='text',required=True),dict(name='custodian',label='监管方式',type='select',options=['权证集中保管','第三方监管','现场监管','系统登记监管'],required=True),
                             dict(name='owner',label='负责人',type='select',options=[x['name'] for x in demo_platform.employees()],required=True),dict(name='date',label='建档日期',type='date',value=today,required=True),dict(name='next_review',label='下次复核日期',type='date',value=today,required=True)],
                     extra='确认后完成押品建档，并生成准入、估值、登记和监管入库记录。')

    # ── 进度类（只读，直接返回，不需要确认）──
    if any(w in q for w in ('办到哪', '办到那里', '办到哪里', '进度', '办到什么', '办到哪一步',
                            '现在什么状态', '当前状态', '办理状态', '总体情况', '办的情况')):
        return dict(kind='progress', progress=progress())

    # ── 操作记录：人工补录一条（确认卡片）──
    if any(w in q for w in ('记一条', '记录一下', '帮我记', '记下', '写一条', '补充记录', '登记一条')) and any(
            w in q for w in ('记录', '操作', '跟进', '沟通', '备注', '留痕')):
        module = '贷前' if '贷前' in q else '贷中' if '贷中' in q else '贷后' if '贷后' in q else None
        return _card('oplog.add', '新增操作记录', '/api/oplog/add', {},
                     fields=[dict(name='module', label='所属环节', type='select',
                                  options=(module and [module, '其他'] or ['贷前', '贷中', '贷后', '其他']), required=True),
                             dict(name='action', label='操作摘要', type='text', required=True),
                             dict(name='detail', label='详细说明（可选）', type='text', required=False),
                             dict(name='operator', label='记录人', type='text', required=True)],
                     extra='记录保存后可随时问“操作记录”查询；记录只增不删。')

    # ── 操作记录：查询（只读）──
    if any(w in q for w in ('操作记录', '办理记录', '操作历史', '执行记录', '操作日志', '审计',
                            '做了什么', '办了什么', '做过什么', '办过什么', '干了什么', '留痕')):
        module = '贷前' if '贷前' in q else '贷中' if '贷中' in q else '贷后' if '贷后' in q else None
        return dict(kind='records', module=module, records=operation_log.recent(10, module))

    # ── 贷后：登记还款 ──
    if ('登记' in q or '录入' in q or '入账' in q) and ('还款' in q or '到账' in q or '实收' in q):
        if not loan_id:
            raise CardError('当前没有已放款的贷后贷款，无法登记还款')
        return _card('postloan.repayment', f'贷后还款登记（{loan_id}）', '/api/postloan/repayment',
                     {'loan_id': loan_id},
                     fields=[dict(name='amount', label='实收金额（元）', type='number', required=True),
                             dict(name='received_at', label='入账日期', type='date', required=True,
                                  value=__import__('datetime').date.today().isoformat()),
                             dict(name='reference', label='交易流水号', type='text', required=True),
                             dict(name='channel', label='还款渠道', type='select',
                                  options=['银行代扣', '柜面还款', '线上转账', '对公转账'], required=True),
                             dict(name='operator', label='登记经办人', type='text', required=True),
                             dict(name='allocation', label='分配方式', type='select',
                                  options=[{'value': 'oldest', 'label': '按最早未还期（默认）'}, {'value': 'period', 'label': '指定期次'}], required=False)],
                     extra='登记后还款计划与状态立即重算；如需按期次分配，分配方式选 period 并填写期次。')

    # ── 贷后：切换案例 ──
    if any(w in q for w in ('切换', '换成', '转到', '看看逾期', '切到')) and ('案例' in q or '贷款' in q or '逾期' in q or '结清' in q or '正常' in q):
        view = postloan.state()
        cases = view.get('cases') or []
        target = None
        if '逾期' in q:
            target = next((x for x in cases if x.get('scenario') == 'OVERDUE'), None)
        elif '结清' in q:
            target = next((x for x in cases if x.get('scenario') == 'CLOSED'), None)
        elif '正常' in q:
            target = (next((x for x in cases if '正常' in str(x.get('scenario_label'))) , None)
                      or next((x for x in cases if x.get('scenario') == 'NORMAL'), None))
        if target is None:
            raise CardError('没有找到与描述匹配的贷款案例；可选：' + '、'.join(
                f"{x.get('loan_id')}（{x.get('scenario_label')}）" for x in cases))
        return _card('postloan.switch', f"切换贷后案例 → {target.get('loan_id')}（{target.get('scenario_label')}）",
                     '/api/postloan/switch-case', {'loan_id': target.get('loan_id')},
                     extra='切换后办理页与数据读取都以该案例为准。')

    # ── 贷后：逾期评估 ──
    if ('逾期' in q and any(w in q for w in ('判断', '评估', '核算', '重新算'))) or '评估日期' in q:
        if not loan_id:
            raise CardError('当前没有已放款的贷后贷款')
        today = datetime.date.today().isoformat()
        return _card('postloan.assess', f'逾期判断（{loan_id}）', '/api/postloan/assess',
                     {'loan_id': loan_id, 'as_of': today, 'grace_days': 0},
                     fields=[dict(name='as_of', label='评估日期', type='date', required=True, value=today),
                             dict(name='grace_days', label='宽限期（天）', type='number', required=True, value=0)],
                     extra='宽限期 0–30 天；评估日期不能早于放款日和最新入账日。')

    # ── 贷后：催收策略 ──
    if '催收' in q or '策略' in q and '逾期' in q:
        if not loan_id:
            raise CardError('当前没有已放款的贷后贷款')
        return _card('postloan.strategy', f'形成催收策略（{loan_id}）', '/api/postloan/strategy',
                     {'loan_id': loan_id},
                     fields=[dict(name='ability', label='偿付能力', type='select', options=['良好', '一般', '较弱'], required=True),
                             dict(name='willingness', label='还款意愿', type='select', options=['良好', '一般', '较差'], required=True),
                             dict(name='contact_status', label='联系状态', type='select', options=['已联系', '未接', '失效'], required=True),
                             dict(name='owner', label='策略负责人', type='text', required=True)],
                     extra='系统按 DPD 分层给出渠道与频次建议，负责人核对后执行。')

    # ── 贷后：结清 ──
    if '结清' in q and any(w in q for w in ('办理', '执行', '确认', '完成', '操作', '办个', '结清吧', '给我')):
        if not loan_id:
            raise CardError('当前没有已放款的贷后贷款')
        return _card('postloan.closure', f'贷款结清（{loan_id}）', '/api/postloan/closure',
                     {'loan_id': loan_id, 'as_of': datetime.date.today().isoformat()},
                     fields=[dict(name='as_of', label='结清日期', type='date', required=True,
                                  value=datetime.date.today().isoformat())],
                     danger='结清后贷款与还款计划转为只读，不可再登记还款。',
                     extra='须已登记全部实收；未到期提前结清须先有合同结清试算。')

    # ── 贷中：运行评分 ──
    if ('评分' in q or '评估' in q or '打分' in q) and any(w in q for w in ('运行', '执行', '开始', '重新', '跑')):
        return _card('midloan.score', '运行 hscredit 信用风险评估', '/api/midloan/score', {},
                     extra='使用当前申请资料与模型版本评分；资料变更后需重新评估。')

    # ── 贷中：执行决策 ──
    if '决策' in q and any(w in q for w in ('执行', '运行', '开始', '重新', '做')):
        return _card('midloan.decide', '执行授信决策', '/api/midloan/decide', {},
                     extra='按评分、准入与偿债能力测算结果与额度方案。')

    # ── 贷中：选择额度方案 ──
    if ('额度' in q and any(w in q for w in ('选', '确认', '方案'))) and '推荐' not in q:
        d = midloan.state()
        decision = d.get('decision') or {}
        options = decision.get('amount_options') or []
        if not options:
            raise CardError('当前没有有效的授信决策，请先执行决策')
        labels = {x['code']: x['label'] + (f"（{_fmt_amount(x['amount'])} 元）" if x.get('amount') else '') for x in options}
        return _card('midloan.choose-amount', '选择额度方案', '/api/midloan/choose-amount', {'option': 'policy'},
                     fields=[dict(name='option', label='额度方案', type='select',
                                  options=[{'value': x['code'], 'label': labels.get(x['code'], x['code'])} for x in options if x.get('available')],
                                  required=True),
                             dict(name='note', label='调整原因（人工调整必填）', type='text', required=False)],
                     extra='选择后如需变更可重新选择；授信条件确认后锁定。')

    # ── 贷中：确认授信条件 ──
    if ('授信' in q or '额度' in q) and '确认' in q and '方案' not in q:
        d = midloan.state()
        if not d.get('decision', {}).get('amount_selection'):
            raise CardError('请先选择额度方案，再确认授信条件')
        t = d.get('decision')
        return _card('midloan.confirm', f"确认授信条件（{_fmt_amount(t.get('cap'))} 元上限）", '/api/midloan/confirm',
                     {'outcome': '通过', 'note': '经使用助手代为确认（演示操作）', 'acknowledged': True},
                     danger='确认后授信条件锁定，评分/决策/额度都不能再改（修改资料会开启新一轮）。',
                     extra='将按当前已选额度方案确认。')

    # ── 贷中：生成合同 ──
    if '合同' in q and ('生成' in q or '出' in q or '出具') and '上传' not in q and '确认' not in q:
        return _card('midloan.contract', '生成关联授信条件的合同及风险摘要', '/api/midloan/contract', {},
                     extra='生成后请在“人工审核”页上传合同模板并核对。')

    # ── 贷中：生成审批意见 ──
    if '意见' in q and ('生成' in q or '出' in q or '草稿' in q):
        return _card('midloan.opinion', '生成辅助审批意见草稿', '/api/midloan/opinion', {},
                     extra='草稿基于评分、决策与合同核对结果生成，需人工确认。')

    # ── 贷中：确认审批意见 ──
    if '意见' in q and '确认' in q:
        d = midloan.state()
        opinion = d.get('opinion') or {}
        if not opinion:
            raise CardError('请先生成审批意见草稿')
        if opinion.get('confirmed'):
            raise CardError('审批意见已确认过，不能重复确认')
        return _card('midloan.opinion-confirm', '确认辅助审批意见', '/api/midloan/opinion-confirm',
                     {'text': opinion.get('text', ''), 'acknowledged': True},
                     danger='以演示审批人员身份确认；确认后进入放款环节。')

    # ── 贷中：放款 ──
    if '放款' in q and any(w in q for w in ('执行', '操作', '办理', '生成', '放吧', '确认')):
        d = midloan.state()
        if not (d.get('opinion') or {}).get('confirmed'):
            raise CardError('请先确认审批意见，才能放款')
        if d.get('loan'):
            raise CardError('本笔申请已放款：' + d['loan'].get('name', ''))
        t = d.get('terms') or {}
        return _card('midloan.disburse', f"创建贷款并模拟放款（{_fmt_amount(t.get('amount'))} 元）",
                     '/api/midloan/disburse', {'acknowledged': True},
                     danger='放款后生成还款计划并进入贷后；授信链路全部锁定。',
                     extra='确认金额、期限与还款计划将按授信条件生成。')

    return None


def execute(card_id: str, values: dict | None = None, ack: bool = False) -> dict:
    """执行用户已确认的卡片；返回执行结果摘要。"""
    card = _CARDS.pop(str(card_id or ''), None)
    if not card:
        raise CardError('确认卡片已失效或不存在，请重新发起操作')

    def _release():
        _CARDS[str(card_id)] = card
    if card['action'] in DANGEROUS and not ack:
        raise CardError('该操作有较大影响，请在确认框中勾选“我已知晓影响”后再执行')
    body = dict(card.get('body') or {})
    for field in card.get('fields') or []:
        name = field['name']
        value = (values or {}).get(name)
        if value in (None, ''):
            value = field.get('value')
        if value in (None, '') and field.get('required') and field.get('type') != 'select':
            _release()
            raise CardError(f'请填写“{field["label"]}”')
        if value not in (None, ''):
            body[name] = value
    # 必填 select 校验
    for field in card.get('fields') or []:
        if field.get('type') == 'select' and field.get('required'):
            if not body.get(field['name']):
                _release()
                raise CardError(f'请选择“{field["label"]}”')
    action, endpoint = card['action'], card['endpoint']
    try:
        if action == 'oplog.add':
            if not str(body.get('action') or '').strip():
                _release()
                raise CardError('请填写“操作摘要”')
            entry = operation_log.record(str(body.get('module') or '其他'), str(body.get('action')),
                                         str(body.get('detail') or ''), operator=str(body.get('operator') or ''),
                                         source='人工补录·使用助手')
            summary = f"已记录：「{entry['action']}」（{entry['module']}，记录人 {entry['operator']}）"
        elif action == 'project.create':
            result = demo_platform.create_project(body, demo_platform.user())
            project = result['project']
            summary = f"项目已创建：{project.get('title') or project['customer']}（{project['id']}），当前处于“{project['stage']}”，已生成 {project['task_count']} 项 Todo"
        elif action in ('project.task.create','sales.lead.create','support.ticket.create','product.create','product.match','collateral.create'):
            demo_paths={'project.task.create':'project-task','sales.lead.create':'sales-lead','support.ticket.create':'support-ticket',
                        'product.create':'loan-product','product.match':'loan-product-match','collateral.create':'collateral-create'}
            result=demo_platform.handle_post(demo_paths[action],body,demo_platform.user())
            if action=='project.task.create':
                task=result['task'];summary=f"待办已创建：{task['title']}（{task['project_id']} · {task['owner']} · 截止 {task['due_date']}）"
            elif action=='sales.lead.create':
                lead=result['lead'];summary=f"营销线索已创建：{lead['lead_name']}（{lead['name']}），负责人 {lead['owner']}"
            elif action=='support.ticket.create':
                ticket=result['ticket'];summary=f"客户支持工单已创建：{ticket['subject']}（{ticket['id']} · {ticket['status']}）"
            elif action=='product.create':
                product=result['product'];summary=f"信贷产品已创建：{product['name']}（{product['code']}），已加入产品货架"
            elif action=='product.match':
                match=result['result'];customer=result['customer'];product=result['product']
                suffix='全部规则符合' if match['passed'] else '待核对：'+'、'.join(match['reasons'])
                summary=f"匹配完成：{customer['customer']} × {product['name']}，符合 {match['matched_count']}/{match['total_count']} 项；{suffix}"
            else:
                asset=result['asset'];summary=f"押品已建档：{asset['name']}（{asset['id']}），认定价值 {_fmt_amount(asset['recognized_value'])} 元"
        elif action == 'postloan.switch':
            result = postloan.state(body.get('loan_id'))
            summary = f"已切换到 {result['case']['loan_id']}（{result['case'].get('customer')} · {result['case'].get('product')}）"
        else:
            parts = endpoint.rsplit('/', 1)
            if parts[0] == '/api/midloan':
                fn = MIDLOAN_ACTIONS[parts[1]]
                result = fn(body)
            else:
                result = postloan.act(parts[1], body)
            if action == 'postloan.repayment':
                summary = f"还款已登记并重算；未还余额 {_fmt_amount((result.get('summary') or {}).get('remaining_total'))} 元"
            elif action == 'postloan.assess':
                s = result.get('summary') or {}
                summary = f"逾期判断完成：DPD {s.get('dpd')} 天，路径“{s.get('route')}”"
            elif action == 'postloan.strategy':
                last = (result.get('case', {}).get('strategies') or [{}])[-1]
                summary = f"催收策略已形成：{last.get('level')}，渠道“{last.get('channel')}”，{last.get('frequency')}"
            elif action == 'postloan.closure':
                summary = f"结清完成（{result['case']['closure'].get('as_of')}），可下载结清证明"
            elif action == 'midloan.score':
                s = result.get('score') or {}
                summary = f"评分完成：hscredit {s.get('model_score')}/850，策略用指数 {s.get('total')}/100（第 {s.get('revision')} 版）"
            elif action == 'midloan.decide':
                v = result.get('decision') or {}
                summary = f"决策完成：{v.get('outcome')} —— {v.get('reason', '')[:60]}"
            elif action == 'midloan.choose-amount':
                sel = (result.get('decision') or {}).get('amount_selection') or {}
                summary = f"已选「{sel.get('label')}」，金额 {_fmt_amount(sel.get('amount'))} 元"
            elif action == 'midloan.confirm':
                summary = '授信条件已确认锁定' + (f"：{result['terms'].get('name')}" if result.get('terms') else '')
            elif action == 'midloan.contract':
                summary = f"合同已生成：{result['contract'].get('name')}"
            elif action == 'midloan.opinion':
                summary = '审批意见草稿已生成，请核对后确认'
            elif action == 'midloan.opinion-confirm':
                summary = '审批意见已确认'
            elif action == 'midloan.disburse':
                loan = result.get('loan') or {}
                summary = f"放款完成：{loan.get('name')}，{_fmt_amount(loan.get('amount'))} 元，{loan.get('months')} 期；已进入贷后"
            else:
                summary = '操作已完成'
        # 助手代执行的操作统一留痕，保证“操作记录”可回查（补录本身已是记录，不再重复留痕）
        if action != 'oplog.add':
            try:
                op_module = ('项目' if action.startswith('project') else '销售' if action.startswith('sales') else
                             '客户支持' if action.startswith('support') else '信贷产品' if action.startswith('product') else
                             '押品管理' if action.startswith('collateral') else '贷中' if action.startswith('midloan') else
                             '贷后' if action.startswith('postloan') else '其他')
                operation_log.record(op_module, card.get('title') or action, summary,
                                     operator=str((values or {}).get('operator') or body.get('operator') or ''),
                                     source='使用助手', ref=card_id)
            except Exception:
                pass
        extra_out = ({'target_loan_id': body.get('loan_id')} if action == 'postloan.switch' else
                     {'target_project_id': result['project']['id']} if action == 'project.create' else
                     {'target_href':'/app/projects?project='+result['task']['project_id']} if action == 'project.task.create' else
                     {'target_href':'/app/selling'} if action == 'sales.lead.create' else
                     {'target_href':'/app/support'} if action == 'support.ticket.create' else
                     {'target_href':'/app/loans'} if action == 'product.create' else
                     {'target_href':'/app/stock?case='+result['asset']['project_id']} if action == 'collateral.create' else {})
        return dict(ok=True, summary=summary, refresh=True,
                    progress=progress(), card_action=action, **extra_out)
    except ValueError as exc:
        raise CardError(str(exc)) from exc
