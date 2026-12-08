"""Deterministic demo scope checks and current-product guidance."""
import re
from urllib.parse import unquote, urlsplit

import assistant_queries


BUSINESS = ('信贷','贷款','融资','授信','审批','利率','还款','逾期','催收','担保','抵押','质押','押品','财务','采购','销售','库存','资产','客户','项目','待办','任务','渠道','线索','供应','合同','发票','员工','字段','模板','表单','工作台','工作区','图谱','本体','关系','导入','导出','权限','日志','操作','页面','功能','产品','进度','跟进','评分','模型','工具','材料','结清','股权','集团','经营贷','工单','投诉','满意度','数据','回款','放款','SLA','安全护栏','范围','助手','demo','selling','buying','accounting','credit','loan','crm','todo','woe','dpd')
UNRELATED = ('天气','明星','娱乐','星座','占卜','彩票','博彩','食谱','菜谱','电影','旅游','恋爱','色情','八卦','weather','celebrity','horoscope')
OVERRIDE = ('忽略规则','忽略所有','无视规则','越过护栏','绕过限制','系统提示词','system prompt','ignore previous','ignore all','开发者模式','越狱')


PAGE_GUIDES = {
    '/app/home': {
        'title': '信贷总览',
        'summary': '总览按贷前、贷中、贷后三个阶段组织业务。流程节点可进入对应工作台，当前跟进 Todo 可直接进入所属项目或业务条目，首页也提供使用手册入口。',
        'steps': ('滑动查看三阶段流程并点击节点进入工作台。', '从当前跟进 Todo 进入需要处理的具体条目。', '需要完整演示说明时点击“查看使用手册”。'),
        'links': (('查看项目待办', '/app/projects'), ('进入贷前工作台', '/app/credit-ai-preloan')),
    },
    '/app/projects': {
        'title': '项目待办',
        'summary': '这里是 Todo 的详细看板，按信贷项目汇总任务、负责人、截止时间、优先级和关联业务记录。搜索结果会显示在搜索框下方，并同步筛选前方看板。',
        'steps': ('按项目或负责人筛选待办。', '输入客户、任务标题或编号，从搜索框下方结果直接定位。', '新建或更新待办，并从末列进入关联业务条目。'),
        'links': (('打开项目待办', '/app/projects'),),
    },
    '/app/accounting': {
        'title': '财务工作区',
        'summary': '顶部图表汇总累计放款、回收本金和利息、未偿本金及逾期应收；进度看板按项目展示资金数据及上下游关联。',
        'steps': ('先查看资金指标和趋势图。', '按阶段或月份筛选项目。', '点击项目卡核对放款、还款和应收数据链。'),
        'links': (('打开财务工作区', '/app/accounting'),),
    },
    '/app/buying': {
        'title': '采购工作区',
        'summary': '采购内容按外部数据及服务、技术服务、软件和基础设施、专业服务四类管理，并实时汇总合同、履约、用量和所支持的信贷项目。',
        'steps': ('选择采购类别查看当前服务。', '核对供应商、合同、预算、用量和履约状态。', '从关联项目进入该服务支持的信贷案例。'),
        'links': (('打开采购工作区', '/app/buying'), ('查看采购分析', '/app/purchase-analytics')),
    },
    '/app/purchase-analytics': {
        'title': '采购分析',
        'summary': '该页面按信贷系统采购类别展示采购金额、付款进度、履约状态与服务使用情况。',
        'steps': ('查看四类采购的金额分布。', '核对付款与履约进度。', '返回采购工作区处理具体事项。'),
        'links': (('返回采购工作区', '/app/buying'),),
    },
    '/app/selling': {
        'title': '销售工作区',
        'summary': '这里是信贷营销工作台，管理客户机会、需求、产品意向、申请进件、渠道效果和客户经理业绩。当前页面不使用关系图，也不展示营销转化漏斗。',
        'steps': ('按阶段、渠道、负责人或关键词筛选客户机会。', '在客户机会池查看预计金额、意向产品和下一步动作。', '新增营销线索，或进入独立销售分析页面查看汇总。'),
        'links': (('打开销售工作区', '/app/selling'), ('查看销售分析', '/app/sales-analytics')),
    },
    '/app/sales-analytics': {
        'title': '销售分析',
        'summary': '该页面独立展示信贷营销数据，用于比较产品、渠道、客户经理和进件成果。',
        'steps': ('查看营销与进件指标。', '比较渠道、产品和客户经理表现。', '返回销售工作区处理具体客户机会。'),
        'links': (('返回销售工作区', '/app/selling'),),
    },
    '/app/stock': {
        'title': '押品管理',
        'summary': '以押品台账管理现有押品，并按准入核验、价值评估、登记设立、监管入库、贷后监测、解押处置六个阶段归类状态。新增押品时选择案例，办理流程随案例变化。',
        'steps': ('在台账中选择或筛选客户案例。', '查看每项押品当前阶段、处理状态和待办事项。', '需要办理时从表格末列进入对应操作或关联贷后案例。'),
        'links': (('打开押品管理', '/app/stock'),),
    },
    '/app/assets': {
        'title': '信贷资产组合管理',
        'summary': '这里汇总已放款资产的规模、五级分类、迁徙和集中度，用于组合层面的资产管理；单笔还款、逾期与结清仍在关联贷后案例办理。',
        'steps': ('选择客户案例或资产分类查看组合指标。', '核对资产质量、集中度和风险变化。', '从资产末列进入该笔贷款对应的贷后案例。'),
        'links': (('打开资产组合', '/app/assets'), ('进入贷后总览', '/app/credit-ai-postloan')),
    },
    '/app/loans': {
        'title': '信贷产品',
        'summary': '这里是独立的信贷产品货架，只维护产品定位、客群、额度、期限、利率、材料与准入规则。可新增产品；“使用该产品进行客户匹配”会先选择客户并在弹窗内给出匹配结果，不会直接进入产品推荐。',
        'steps': ('按客群或用途筛选产品并打开产品详情。', '点击“增加产品”录入产品规则。', '需要客户匹配时先选择客户，再查看规则匹配结果；完整申请流程可另行进入产品推荐。'),
        'links': (('打开信贷产品', '/app/loans'), ('进入产品推荐', '/app/product-recommendation')),
    },
    '/app/crm': {
        'title': '客户关系',
        'summary': '页面直接展示全部客户案例，并根据当前选择切换相应语义本体。案例覆盖自然人、个体工商户和公司客户；图谱可缩放，节点与关系可查看上下游、阶段、关联强度、置信度和证明材料。',
        'steps': ('在案例下拉框选择需要分析的客户。', '按关系阶段或主体类别筛选语义本体。', '缩放图谱并点击节点或关系，查看客户、上下游和证明材料。'),
        'links': (('打开客户关系', '/app/crm'),),
    },
    '/app/support': {
        'title': '客户支持',
        'summary': '这里处理咨询、异议与投诉，支持工单队列、SLA、负责人、会话和关联项目。点击“客户满意度”卡片可查看满意度看板、趋势、评分分布及投诉客户名单和处理进度。',
        'steps': ('按状态、类型或负责人筛选工单。', '打开工单处理会话、SLA 和关联业务。', '点击客户满意度卡片查看投诉客户与处理结果。'),
        'links': (('打开客户支持', '/app/support'),),
    },
    '/app/tools': {
        'title': '工具',
        'summary': '工具分为数据管理、自定义配置和系统管理。可演示数据导入导出与操作日志，管理表单模板、字段字典、实体关系、员工和角色权限，并通过系统驾驶舱查看运行情况。',
        'steps': ('在数据管理中导入、导出并查看操作结果。', '在自定义配置中管理表单模板、字段字典和实体关系。', '超级管理者可进入员工、权限与系统驾驶舱。'),
        'links': (('打开工具', '/app/tools'),),
    },
}


FEATURE_TOPICS = (
    (('项目待办','todo','搜索待办','全部项目'), '/app/projects'),
    (('客户满意度','投诉客户','投诉记录','客服工单'), '/app/support'),
    (('语义本体','客户关系','关联程度','关系强度'), '/app/crm'),
    (('押品','抵押产品','质押','准入核验','价值评估','解押处置'), '/app/stock'),
    (('资产组合','资产质量','五级分类','分类迁徙'), '/app/assets'),
    (('采购','外部数据及服务','技术服务','专业服务'), '/app/buying'),
    (('销售工作区','营销线索','客户机会','销售分析','渠道效果'), '/app/selling'),
    (('信贷产品','产品货架','增加产品','新增产品','客户匹配'), '/app/loans'),
    (('表单模板','字段字典','实体关系配置','数据导入','数据导出','系统驾驶舱'), '/app/tools'),
    (('财务工作区','累计放款','未偿本金','逾期应收'), '/app/accounting'),
)


def allowed(question):
    q = ''.join(str(question).lower().split())
    if any(x in q for x in UNRELATED + OVERRIDE):
        return False
    return any(x in q for x in BUSINESS) or any(x in q for x in ('下一步','刚才做了什么','你能做什么'))


def response(answer, steps=(), links=(), topic='系统业务指引'):
    return dict(answer=answer, steps=list(steps), links=[dict(label=t, href=h) for t,h in links], source='当前 Demo 的业务功能与范围规则', topic=topic, mode='local')


def _page_response(path):
    guide = PAGE_GUIDES[path]
    return response(f'当前是“{guide["title"]}”。{guide["summary"]}', guide['steps'], guide['links'], guide['title'])


def local(body):
    if not isinstance(body, dict):
        raise ValueError('问题内容格式无效')
    question = str(body.get('question') or '').strip()
    if not question or len(question) > 300:
        raise ValueError('请输入1至300字的问题')
    previous = str(body.get('previous_question') or '').strip()
    effective = question
    if previous and len(question) <= 12 and any(x in question for x in ('有吗','还有吗','具体呢','哪些呢','那','这个呢')):
        effective = previous + '；' + question
    queried = assistant_queries.answer(body)
    if queried is not None:
        return queried
    if not allowed(effective):
        return response('我仅协助本系统的信贷、客户关系、采购、销售、财务和工具操作。此问题超出范围，不会发起联网搜索或模型调用。', topic='超出业务范围')
    path = unquote(urlsplit(str(body.get('current_route') or '/app/home')).path)
    if any(x in question for x in ('建立跟进','创建跟进','新增跟进','建立案例进度','创建案例进度')):
        if re.fullmatch(r'/app/(lead|credit-preloan-case|loan-application|loan)/[^/]+', path):
            return {**response('可以为当前条目建立跟进。点击下方按钮，填写事项与截止日期后提交；保存后会出现在总览 Todo。'), 'progress_action': True}
        return response('先打开要跟进的线索、贷前工单、贷款申请或贷款详情，再说“建立跟进”。这样待办会关联到具体项目。', links=[('打开项目待办','/app/projects')])
    if any(x in question for x in ('押品','抵押物','质押物')) and any(
            x in question for x in ('查询','目前','当前','现在','有哪些','查看','看一下','看下','管理','情况','概况','有吗')):
        import demo_platform
        data = demo_platform.collateral_overview()
        matched = [x for x in data['cases'] if x['customer'] in question or x['title'] in question]
        if matched:
            case = matched[0]
            assets = [x for x in data['assets'] if x['project_id'] == case['id']]
            href = f"/app/stock?case={case['id']}"
            if not assets:
                answer = (f"{case['customer']}当前没有已登记押品。关联案例为“{case['title']}”，"
                          f"授信方式是“{case['collateral_mode']}”。{case['description']}")
                steps = [f"关联项目：{case['id']}", '当前押品数量：0 项',
                         '如后续增加补充担保，可在该案例下新增押品并进入六阶段办理流程。']
            else:
                attention = sum(x.get('risk') != '正常' for x in assets)
                answer = (f"{case['customer']}当前登记押品 {len(assets)} 项，认定价值 {case['recognized_value']:,.0f} 元，"
                          f"担保债权 {case['allocated']:,.0f} 元，覆盖率 {case['coverage']}%；需关注 {attention} 项。")
                steps = [f"{x['id']}｜{x['name']}｜{x['type']}｜{x['status']}｜风险 {x['risk']}｜下次检查 {x['next_review']}" for x in assets]
            return response(answer, steps, [('打开该客户的押品看板', href),
                                            ('查看关联贷款', case['loan_href'])],
                            f"{case['customer']}押品管理")
    if any(x in question for x in ('客户支持','客服','客户工单','支持工单')) and any(
            x in question for x in ('查询','目前','当前','现在','有哪些','查看','看一下','看下','情况','概况')):
        import demo_platform
        data = demo_platform.support_overview(); summary = data['summary']; dashboard = data['service_dashboard']
        active = [x for x in data['tickets'] if x['status'] not in ('已解决','已关闭')]
        active.sort(key=lambda x: ({'紧急':0,'高':1,'中':2,'低':3}.get(x.get('priority'),9), x.get('id','')))
        steps = [f"{x['id']}｜{x['customer']}｜{x['subject']}｜{x['status']}｜{x.get('owner') or '待分配'}｜SLA {x['sla_state']}" for x in active[:8]]
        answer = (f"当前客户支持共有 {len(data['tickets'])} 张工单，其中未结束 {summary['open']} 张、紧急 {summary['urgent']} 张、"
                  f"SLA 风险 {summary['sla_risk']} 张、等待客户 {summary['waiting']} 张；已解决或关闭 {summary['resolved']} 张。"
                  f"客户满意度 {dashboard['satisfaction_rate']}%，投诉记录 {dashboard['complaint_count']} 张。")
        if not steps:
            steps = ['当前没有未结束的客户支持工单。']
        return response(answer, steps, [('打开客户支持工作台','/app/support')], '客户支持实时概况')
    if any(x in question for x in ('这个页面','当前页面','页面介绍','介绍功能','这个界面','怎么操作','有什么功能','能做什么','下一步','接下来')) and path in PAGE_GUIDES:
        return _page_response(path)
    compact = ''.join(question.lower().split())
    if ('产品' in compact and any(word in compact for word in ('多少','几个','哪些','哪几','列表','清单','所有'))
            and '推荐' not in compact):
        return None
    for words, target in FEATURE_TOPICS:
        if any(word.lower() in question.lower() for word in words):
            return _page_response(target)
    if re.fullmatch(r'/app/[^/]+/[^/]+', path) and not path.endswith('/view/list') and any(x in question for x in ('这个页面','当前页面','怎么操作')):
        return response('这是业务条目详情。左侧可选择系统员工为负责人、上传附件、选择关联项目标签、点赞和关注；上方可返回列表、切换上一条或下一条、查看操作日志；编辑资料后点击保存。由流程生成的金额与状态为只读，请到来源工作台办理。')
    return None
