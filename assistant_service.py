"""Read-only operation help for the full credit demo.

The answers are grounded in the current page map and product configuration.
This module never changes a loan, application or customer record.
"""
from __future__ import annotations

from urllib.parse import unquote, urlsplit

import workflow
import module_catalog


GUIDES = {
    '/app/home': {
        'title': '首页工作台',
        'summary': '先选择贷前、贷中或贷后，再进入对应工作台办理。',
        'steps': ['在信贷流程工作台选择业务阶段。', '进入阶段总览，查看当前流程和可办理入口。'],
        'next': ('进入贷前工作台', '/app/credit-ai-preloan'),
    },
    '/app/credit-ai-preloan': {
        'title': '贷前工作台',
        'summary': '贷前从营销线索开始，依次核对申请资料、推荐产品、资格核验，最后形成贷款申请。',
        'steps': ['先进入“营销获客”登记当前客户需求。', '在“客户资料与贷款申请”核对字段和材料。', '完成产品推荐与资格核验，再确认生成贷款申请。'],
        'next': ('进入营销获客', '/app/preloan-lead'),
    },
    '/app/preloan-lead': {
        'title': '营销获客',
        'summary': '登记当前工作单的客户姓名、手机号、获客来源和需求。',
        'steps': ['核对客户姓名和 11 位手机号。', '选择获客来源，填写客户需求。', '点击“保存线索并填写申请”，进入申请资料。'],
        'next': ('查看申请资料', '/app/preloan-application'),
    },
    '/app/preloan-application': {
        'title': '客户资料与贷款申请',
        'summary': '核对申请字段、上传证明材料并确认客户授权，提交后进入产品推荐。',
        'steps': ['填写或核对客户类型、用途、收入、负债、金额和期限等字段。', '在文档上传解析区选择材料类别并上传，核对识别结果。', '取得信息采集与产品匹配授权后，点击“提交申请资料”。'],
        'next': ('进入产品推荐', '/app/product-recommendation'),
    },
    '/app/preloan-materials': {
        'title': '补充申请资料',
        'summary': '材料缺失或解析失败时，在这里重新上传并核对。',
        'steps': ['选择材料类别并上传文件。', '展开材料，核对提取的字段与原文。', '更新资料后重新提交，系统会重新计算产品推荐。'],
        'next': ('返回申请资料', '/app/preloan-application'),
    },
    '/app/product-recommendation': {
        'title': '产品推荐',
        'summary': '查看产品匹配原因和不适配因素，确认客户选择后生成资格工单。',
        'steps': ['查看推荐产品的匹配因素及条件核验结果。', '如资料有误，返回申请资料修正后重新分析。', '与客户确认所选产品，再进入资格核验。'],
        'next': ('进入资格核验', '/app/ai-资格初筛'),
    },
    '/app/ai-资格初筛': {
        'title': '资格核验',
        'summary': '核对产品准入条件、客户授权和证明材料，处理待补项。',
        'steps': ['点击“开始核验”查看逐项结果。', '如有待补材料，返回补充申请资料并重新核验。', '满足条件后人工确认，生成贷款申请。'],
        'next': ('查看完成记录', '/app/preloan-complete'),
    },
    '/app/preloan-complete': {
        'title': '贷前完成记录',
        'summary': '查看已确认产品、资格结果和贷款申请编号，可下载工单。',
        'steps': ['核对客户与产品信息。', '按需下载工单或打开贷款申请。', '继续进入贷中办理。'],
        'next': ('进入贷中工作台', '/app/credit-ai-midloan'),
    },
    '/app/credit-ai-midloan': {
        'title': '贷中工作台',
        'summary': '从贷前申请接收开始，完成信用风险评估、授信决策、人工审核和放款。',
        'steps': ['接收并核对贷款申请。', '完成信用风险评估与授信准入、额度测算。', '确认授信方案，人工审核合同与意见，最后创建贷款并放款。'],
        'next': ('接收贷款申请', '/app/credit-application-snapshot'),
    },
    '/app/credit-application-snapshot': {
        'title': '接收贷款申请',
        'summary': '查看贷前交接的申请时点资料，这里以核对为主。',
        'steps': ['读取已确认的客户资料和产品。', '核对申请字段及关联材料。', '发现资料错误时进入专门的申请资料修改页，修正后再评估。'],
        'next': ('进入信用风险评估', '/app/hscredit-scoring'),
    },
    '/app/midloan-application-edit': {
        'title': '修改申请资料',
        'summary': '对核对发现的资料错误进行修正，留下修改记录后重新评估。',
        'steps': ['选择需要更正的字段并填写真实值。', '说明修改原因并保存。', '返回信用风险评估重新运行，旧结果不能直接沿用。'],
        'next': ('返回信用风险评估', '/app/hscredit-scoring'),
    },
    '/app/hscredit-scoring': {
        'title': '信用风险评估',
        'summary': '在核对后的申请资料上运行风险评估，查看评分结果与变量影响。',
        'steps': ['先确认申请资料准确；有误先返回修改工单。', '点击“开始信用风险评估”，等待分析助手完成解析。', '查看评估结果、变量分箱及影响方向，再进入授信决策。'],
        'next': ('进入授信准入与额度测算', '/app/credit-policy-decision'),
    },
    '/app/credit-policy-decision': {
        'title': '授信准入与额度测算',
        'summary': '结合评分与准入规则，核对可选额度方案和人工调整记录。',
        'steps': ['查看准入判断与额度测算依据。', '核对推荐方案；人工调整须填写原因并留痕。', '确认结果后进入授信方案确认。'],
        'next': ('确认授信方案', '/app/credit-facility-confirmation'),
    },
    '/app/credit-facility-confirmation': {
        'title': '确认授信方案',
        'summary': '确认额度、产品、期限和利率等授信条件。',
        'steps': ['核对方案与申请资料是否一致。', '完成客户与经办确认。', '进入人工审核。'],
        'next': ('进入人工审核', '/app/ai-contract-risk'),
    },
    '/app/ai-contract-risk': {
        'title': '人工审核',
        'summary': '核对合同材料与辅助审批意见，再由人员确认。',
        'steps': ['生成或上传合同模板，核对关键条款。', '查看辅助审批意见和风险提示。', '人工确认并留存审核记录。'],
        'next': ('进入创建贷款与放款', '/app/loan-disbursement'),
    },
    '/app/loan-disbursement': {
        'title': '创建贷款与放款',
        'summary': '确认前序审核后创建贷款及分期计划，再办理放款。',
        'steps': ['核对产品、金额、期限、合同和审批意见。', '创建贷款并完成放款记录。', '查看还款计划，进入贷后管理。'],
        'next': ('进入贷后总览', '/app/credit-ai-postloan'),
    },
    '/app/credit-ai-postloan': {
        'title': '贷后总览',
        'summary': '按正常还款、逾期还款和贷款结清三类状态选择办理路径。',
        'steps': ['查看业务逻辑和当前场景。', '选择正常还款、逾期还款或结清路径。', '进入对应贷款的还款办理或结清页面。'],
        'next': ('进入还款与周期分析', '/app/repayment-management'),
    },
    '/app/repayment-management': {
        'title': '还款与周期分析',
        'summary': '同一页面办理还款登记、状态判断、逾期跟进和周期分析。',
        'steps': ['在顶部选择需要办理的贷款。', '核对分期计划与到账凭证，完成还款登记。', '查看自动更新的履约状态；逾期时开展客户跟进。', '在周期分析中查看履约、资金、逾期和跟进记录。'],
        'next': ('查看贷款结清', '/app/loan-closure'),
    },
    '/app/loan-closure': {
        'title': '贷款结清',
        'summary': '核对全部还款记录与剩余应还，满足条件后办理结清交付。',
        'steps': ['核对还款计划、逐笔收款与待还金额。', '确认全部清偿且相关跟进已处理。', '办理结清并下载证明和还款台账。'],
        'next': ('返回贷后总览', '/app/credit-ai-postloan'),
    },
}

ALIASES = {
    '/app/ai-产品推荐': '/app/product-recommendation',
    '/app/ai-产品推荐交互版': '/app/product-recommendation',
    '/app/ai-产品推荐实操版': '/app/product-recommendation',
    '/app/preloan-qualification': '/app/ai-资格初筛',
    '/app/credit-decision-result': '/app/credit-policy-decision',
    '/app/ai-approval-opinion': '/app/ai-contract-risk',
    '/app/overdue-detection': '/app/repayment-management',
    '/app/normal-postloan-management': '/app/repayment-management',
    '/app/ai-collection-strategy': '/app/repayment-management',
    '/app/ai-compliance-script': '/app/repayment-management',
    '/app/ai-npl-disposal': '/app/repayment-management',
    '/app/postloan-analytics': '/app/repayment-management',
}

TOPICS = (
    (('营销获客', '线索'), '/app/preloan-lead'),
    (('补充资料', '重新上传', '上传材料', '上传文档'), '/app/preloan-materials'),
    (('申请资料', '客户资料'), '/app/preloan-application'),
    (('产品推荐', '匹配产品'), '/app/product-recommendation'),
    (('资格核验', '资格初筛'), '/app/ai-资格初筛'),
    (('信用风险评估', '模型评分', '信用评分'), '/app/hscredit-scoring'),
    (('授信准入', '额度测算'), '/app/credit-policy-decision'),
    (('合同审核', '人工审核'), '/app/ai-contract-risk'),
    (('创建贷款', '放款'), '/app/loan-disbursement'),
    (('逾期', '还款登记', '到账流水', '周期分析'), '/app/repayment-management'),
    (('结清',), '/app/loan-closure'),
)


def _route(value: str) -> str:
    path = unquote(urlsplit(str(value or '')).path)
    if len(path) > 160 or not path.startswith('/app/'):
        return '/app/home'
    return ALIASES.get(path, path)


def catalog() -> dict:
    try:
        import demo_platform
        products = [{
            'code': row['code'], 'name': row['name'], 'customer_type': row['customer_type'],
            'purposes': list(row['purposes']), 'min_amount': row['min_amount'],
            'max_amount': row['max_amount'], 'min_months': row['min_months'],
            'max_months': row['max_months'], 'href': row['href'],
        } for row in demo_platform.loan_product_overview()['products']]
    except Exception:
        products = [{
            'code': row['code'], 'name': row['name'],
            'customer_type': '受薪客户' if row['segment'] == 'salaried' else '经营客户',
            'purposes': list(row['purposes']), 'min_amount': row['amount'][0],
            'max_amount': row['amount'][1], 'min_months': row['months'][0],
            'max_months': row['months'][1], 'href': '/app/loans',
        } for row in workflow.RULES]
    return {'products': products, 'pages': [{'route': route, 'title': guide['title']}
                                         for route, guide in GUIDES.items()]}


def _result(answer: str, *, steps=(), links=(), source='当前系统操作指引', topic='操作说明') -> dict:
    return {
        'answer': answer,
        'steps': list(steps),
        'links': [{'label': label, 'href': href} for label, href in links],
        'source': source,
        'topic': topic,
    }


def _guide_answer(route: str, question: str, *, explicit=False) -> dict:
    guide = GUIDES.get(route)
    if not guide:
        return _result('当前页面尚未录入操作指引。你可以询问贷前、贷中、贷后的主要环节，或问我有哪些贷款产品。',
                       links=(('打开贷前工作台', '/app/credit-ai-preloan'),
                              ('打开贷中工作台', '/app/credit-ai-midloan'),
                              ('打开贷后总览', '/app/credit-ai-postloan')))
    if route == '/app/preloan-lead':
        with workflow.db() as con:
            submitted = bool(workflow.current(con).get('ticket'))
        if submitted:
            return _result(
                '当前工作单的贷前申请已提交，这里的线索字段为只读。可查看已有资料；若要为另一名客户建立独立申请，当前版本还没有该功能。',
                steps=('核对页面上的客户姓名、联系方式、来源和需求。',
                       '点击“查看申请资料”继续查看本次已提交的内容。'),
                links=(('查看申请资料', '/app/preloan-application'),),
                source='当前工作单状态与页面流程', topic='营销获客',
            )
    next_label, next_route = guide['next']
    is_next = any(word in question for word in ('下一步', '然后', '接下来'))
    answer = (f'当前是“{guide["title"]}”。{guide["summary"]}'
              + (f' 下一步可{next_label}。' if is_next else ''))
    return _result(answer, steps=guide['steps'], links=((next_label, next_route),),
                   source='当前页面业务流程', topic=guide['title'])


def answer(body: dict) -> dict:
    if not isinstance(body, dict):
        raise ValueError('问题内容格式无效')
    question = str(body.get('question') or '').strip()
    if not question:
        raise ValueError('请输入想了解的问题')
    if len(question) > 300:
        raise ValueError('问题请控制在 300 字以内')
    route = _route(body.get('current_route'))
    compact = ''.join(question.lower().split())
    product_listing = ('产品' in compact and any(word in compact for word in ('多少', '几个', '哪些', '哪几', '有什', '列表', '清单', '所有'))
                       and '推荐' not in compact)
    if not product_listing:
        module_result = module_catalog.module_answer(question, route)
        if module_result:
            return module_result
    if '知识库' in question and any(word in question for word in ('营销线索', '线索')):
        return _result(
            '当前使用助手没有接入单独的营销线索知识库。营销线索记录可在“Lead”列表查看；'
            '如果你指公司平台上的外部知识库，需要提供该知识库的入口或接口，当前 Demo 无法直接查询。',
            links=(('查看营销线索', '/app/lead/view/list'),
                   ('查看营销获客流程', '/app/preloan-lead')),
            source='当前助手接入范围与页面目录', topic='营销线索知识库',
        )
    products = catalog()['products']

    if any(name.lower() in compact for name in (row['name'] for row in products)):
        row = next(row for row in products if row['name'].lower() in compact)
        purposes = '、'.join(row['purposes'])
        return _result(
            f'{row["name"]}面向{row["customer_type"]}，支持{purposes}；当前配置的申请金额为'
            f'{row["min_amount"]:,}—{row["max_amount"]:,} 元，期限为'
            f'{row["min_months"]}—{row["max_months"]} 个月。完整匹配仍以产品推荐页的逐项核验为准。',
            links=((f'查看{row["name"]}', row.get('href') or '/app/loans'),
                   ('打开信贷产品', '/app/loans')),
            source='当前贷款产品配置', topic=row['name'],
        )

    if ('产品' in compact and any(word in compact for word in ('多少', '几个', '哪些', '哪几', '有什', '列表', '清单', '所有'))
            and '推荐' not in compact):
        return _result(
            f'当前系统配置 {len(products)} 款贷款产品：' + '、'.join(row['name'] for row in products) + '。',
            steps=(f'{row["name"]}：{row["customer_type"]}；金额 {row["min_amount"]:,}—{row["max_amount"]:,} 元；期限 {row["min_months"]}—{row["max_months"]} 个月。'
                   for row in products),
            links=(('打开信贷产品', '/app/loans'),),
            source='当前贷款产品配置', topic='贷款产品目录',
        )

    if any(word in compact for word in ('新建', '创建', '新增', '建立')) and any(
            word in compact for word in ('贷前', '客户', '用户', '线索')):
        return _result(
            '当前贷前 Demo 以一张工作单办理，尚不能新建多名客户各自独立的工作单。'
            '如果你要填写当前工作单的客户，请按下面顺序操作；已有材料或已提交的记录，不能直接当作全新客户覆盖。',
            steps=('进入“营销获客”，填写客户姓名、手机号、获客来源和需求，保存线索。',
                   '进入“客户资料与贷款申请”，核对字段、上传材料并确认授权后提交。',
                   '查看产品推荐，确认客户选择的产品。',
                   '完成资格核验，符合条件后确认生成贷款申请。'),
            links=(('打开营销获客', '/app/preloan-lead'),
                   ('打开贷前工作台', '/app/credit-ai-preloan')),
            source='当前贷前工作单与页面流程', topic='建立贷前客户',
        )

    if 'woe' in compact or '分箱' in compact:
        return _result('“变量分箱、WOE 与影响方向”用于解释本次信用风险评估中各变量如何进入评分。它属于评分解释，不能单独作为审批结论。',
                       links=(('查看信用风险评估', '/app/hscredit-scoring'),),
                       source='信用风险评估页面', topic='评分解释')
    if 'dpd' in compact or '逾期天数' in compact:
        return _result('逾期天数由本笔贷款的到期计划、已核对到账和宽限期计算。若到账有误，应先在还款登记中核对或更正流水，再查看更新后的状态。',
                       links=(('查看还款状态', '/app/repayment-management#pl10-status'),),
                       source='贷后还款状态页面', topic='逾期判断')

    for words, target in TOPICS:
        if any(word in compact for word in words):
            return _guide_answer(target, question, explicit=True)

    if any(word in compact for word in ('这个页面', '当前页面', '这一步', '下一步', '怎么操作', '如何操作', '怎么开始', '从哪里开始')):
        return _guide_answer(route, question)

    return _result(
        '我可以解释当前 Demo 的信贷总览、项目待办、客户关系、客户支持、信贷产品、销售、采购、押品、资产、财务、工具，以及贷前、贷中、贷后的操作顺序。'
        '你可以问“这个页面怎么操作”“项目待办怎么搜索”“信贷产品怎么匹配客户”“客户满意度怎么看”“操作记录/刚才做了什么”，也可以说'
        '“帮我记一条操作记录”由我生成确认卡片后代为登记。',
        links=(('打开信贷总览', '/app/home'),
               ('打开项目待办', '/app/projects'),
               ('打开信贷产品', '/app/loans')),
        source='当前已核对的操作指引', topic='支持范围',
    )
