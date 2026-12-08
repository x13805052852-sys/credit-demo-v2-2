"""Read the module links that the Demo itself renders from static/app.js."""
from __future__ import annotations

import json
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit


APP_JS = Path(__file__).resolve().parent / 'static' / 'app.js'
LABEL_JS = Path(__file__).resolve().parent / 'static' / 'workspace-i18n.js'
ALIASES = {'selling': ('selling', '销售', '销售模块'), 'buying': ('buying', '采购', '采购模块'),
           'stock': ('库存', '库存模块', '押品', '押品管理', '动产质押'), 'assets': ('信贷资产', '信贷资产组合', '资产组合'), 'accounting': ('财务', '会计'),
           'loans': ('贷款模块', '信贷模块', '信贷产品', '产品货架'), 'crm': ('客户关系',),
           'projects': ('项目', '项目待办', 'todo'), 'support': ('客户支持', '客服'),
           'tools': ('工具', '系统工具')}
DIRECTORY_WORDS = ('关联', '哪些', '哪几', '有什么', '有哪些', '包含', '入口', '界面', '页面', '模块',
                   '功能', '菜单', '工作区', '板块', '列表')
PAGE_WORDS = ('在哪', '怎么进入', '如何进入', '打开', '跳转', '链接')

MODERN_MODULES = {
    'selling': {
        'title': '销售工作区',
        'summary': '管理信贷营销客户机会、需求、产品意向、申请进件、渠道效果和客户经理业绩；页面不使用关系图，也不展示营销转化漏斗。',
        'items': ('客户机会池', '近期跟进', '渠道转化效果', '产品营销表现', '客户经理业绩', '新增营销线索', '独立销售分析'),
        'links': (('打开销售工作区', '/app/selling'), ('查看销售分析', '/app/sales-analytics')),
    },
    'buying': {
        'title': '采购工作区',
        'summary': '管理信贷系统所需采购及履约数据，并关联其支持的信贷项目。',
        'items': ('外部数据及服务', '技术服务', '软件和基础设施', '专业服务', '采购进度', '合同与履约', '服务使用量'),
        'links': (('打开采购工作区', '/app/buying'), ('查看采购分析', '/app/purchase-analytics')),
    },
    'stock': {
        'title': '押品管理',
        'summary': '以台账管理现有押品，并按押品全生命周期归类办理状态。',
        'items': ('准入核验', '价值评估', '登记设立', '监管入库', '贷后监测', '解押处置', '案例选择与关联贷后入口'),
        'links': (('打开押品管理', '/app/stock'),),
    },
    'assets': {
        'title': '信贷资产组合管理',
        'summary': '汇总已放款资产的规模、质量、分类迁徙和集中度，单笔业务从关联入口进入贷后案例。',
        'items': ('资产规模', '五级分类', '分类迁徙', '行业与产品集中度', '风险资产', '关联贷后案例'),
        'links': (('打开资产组合', '/app/assets'), ('进入贷后总览', '/app/credit-ai-postloan')),
    },
    'accounting': {
        'title': '财务工作区',
        'summary': '用同一套项目关联数据展示放款、回收、未偿和逾期应收，并提供项目进度看板。',
        'items': ('累计放款', '已收本金与利息', '未偿本金', '逾期应收', '资金趋势', '项目进度看板'),
        'links': (('打开财务工作区', '/app/accounting'),),
    },
    'loans': {
        'title': '信贷产品',
        'summary': '独立维护产品定位、客群、额度、期限、利率、材料与准入规则，并支持新增产品和先选客户再匹配。',
        'items': ('产品货架', '产品详情', '准入规则对比', '增加产品', '选择客户进行产品匹配', '独立产品推荐入口'),
        'links': (('打开信贷产品', '/app/loans'), ('进入产品推荐', '/app/product-recommendation')),
    },
    'crm': {
        'title': '客户关系',
        'summary': '按自然人、个体工商户和公司客户案例切换语义本体，查看上下游关系、关联强度和证明材料。',
        'items': ('全部客户案例', '语义本体图', '图谱缩放', '关系阶段筛选', '节点详情', '关系强度与置信度', '证明材料'),
        'links': (('打开客户关系', '/app/crm'),),
    },
    'projects': {
        'title': '项目待办',
        'summary': '作为 Todo 详细看板，管理项目任务、负责人、期限和关联业务入口。',
        'items': ('项目筛选', '负责人筛选', '搜索框下方即时结果', '待办看板联动', '新建待办', '关联业务跳转'),
        'links': (('打开项目待办', '/app/projects'),),
    },
    'support': {
        'title': '客户支持',
        'summary': '处理咨询、异议与投诉，管理 SLA、负责人、会话和关联业务。',
        'items': ('工单队列', 'SLA', '负责人', '客户会话', '关联项目', '满意度看板', '投诉客户与处理进度'),
        'links': (('打开客户支持', '/app/support'),),
    },
    'tools': {
        'title': '工具',
        'summary': '统一提供数据管理、自定义配置和系统管理。',
        'items': ('数据导入与导出', '操作日志', '表单模板', '字段字典', '实体关系配置', '员工与角色权限', '系统驾驶舱'),
        'links': (('打开工具', '/app/tools'),),
    },
}


def workspaces() -> dict:
    source = APP_JS.read_text(encoding='utf-8')
    match = re.search(r'const\s+moduleWorkspaces\s*=\s*(\{.*?\});\s*function\s+routeFromLabel', source, re.S)
    if not match:
        raise RuntimeError('Demo 模块目录未找到')
    literal = re.sub(r'(?<=[{,])\s*([A-Za-z_][A-Za-z0-9_]*)\s*:',
                     lambda item: f'"{item.group(1)}":', match.group(1))
    literal = re.sub(r",\s*([}\]])", r"\1", literal)
    value = json.loads(literal)
    if not isinstance(value, dict) or 'selling' not in value:
        raise RuntimeError('Demo 模块目录格式无效')
    return value


def route_from_label(label: str) -> str:
    return re.sub(r'[^a-z0-9]+', '-', label.lower().replace('&', 'and')).strip('-')


def translated_labels() -> dict:
    source = LABEL_JS.read_text(encoding='utf-8')
    match = re.search(r'window\.workspaceZh = (\{.*\});', source, re.S)
    return json.loads(match.group(1)) if match else {}


def _module_key(question: str, route: str, modules: dict) -> str | None:
    lower = question.lower()
    translated = translated_labels()
    for key, data in sorted(modules.items(), key=lambda row: len(row[1]['title']), reverse=True):
        title = data['title'].lower()
        if re.search(r'(?<![a-z])' + re.escape(title) + r'(?![a-z])', lower):
            return key
        if translated.get(data['title']) and translated[data['title']] in question:
            return key
        if any(alias in question for alias in ALIASES.get(key, ())):
            return key
    current = unquote(urlsplit(route).path).removeprefix('/app/')
    if current in modules and any(word in question for word in ('这个模块', '当前模块', '这个工作区', '这里有哪些')):
        return current
    return None


def module_answer(question: str, route: str) -> dict | None:
    """Return an authoritative module-directory answer, or None for other queries."""
    modules = workspaces()
    translated = translated_labels()
    zh = lambda label: translated.get(label, label)
    combined = {**modules, **{key: {'title': value['title']} for key, value in MODERN_MODULES.items()}}
    key = _module_key(question, route, combined)
    if key in MODERN_MODULES and any(word in question for word in DIRECTORY_WORDS):
        data = MODERN_MODULES[key]
        return {
            'answer': f'{data["title"]}当前包含 {len(data["items"])} 项主要能力。{data["summary"]}',
            'steps': [f'{index:02d} {item}' for index, item in enumerate(data['items'], 1)],
            'links': [{'label': label, 'href': href} for label, href in data['links']],
            'source': f'当前 Demo 的{data["title"]}配置',
            'topic': f'{data["title"]}功能目录',
        }
    if key and any(word in question for word in DIRECTORY_WORDS):
        data = modules[key]
        groups = data['groups']
        unique = list(dict.fromkeys(label for labels in groups.values() for label in labels))
        shortcuts = [label for label, _ in data['shortcuts']]
        steps = [f'{zh(group)}：' + '、'.join(map(zh, labels)) + '。' for group, labels in groups.items()]
        links = [{'label': zh(label), 'href': '/app/' + route_from_label(label)} for label in unique]
        answer = (f'{zh(data["title"])}工作区关联 {len(unique)} 个页面入口，'
                  f'分为 {len(groups)} 组；顶部快捷入口是' + '、'.join(map(zh, shortcuts)) + '。')
        if '数据' in question and key == 'selling':
            answer += ('这些页面的列表目前使用本地记录，未接通 ERPNext 实时销售数据库；'
                       '记录数量以各页面显示为准。')
        return {
            'answer': answer,
            'steps': steps,
            'links': [{'label': f'打开{zh(data["title"])}工作区', 'href': '/app/' + key}, *links],
            'source': f'{zh(data["title"])}工作区页面配置',
            'topic': f'{zh(data["title"])}页面目录',
        }
    if '知识库' not in question and any(word in question for word in PAGE_WORDS):
        lower = question.lower()
        candidates = []
        for module_key, data in modules.items():
            for group, labels in data['groups'].items():
                for label in labels:
                    if label.lower() in lower or zh(label) in question:
                        candidates.append((label, module_key, data['title'], group))
        if candidates:
            label, module_key, title, group = max(candidates, key=lambda row: len(row[0]))
            return {
                'answer': f'{zh(label)}位于{zh(title)}工作区的“{zh(group)}”分组。',
                'steps': [],
                'links': [{'label': f'打开{zh(label)}', 'href': '/app/' + route_from_label(label)},
                          {'label': f'打开{zh(title)}工作区', 'href': '/app/' + module_key}],
                'source': f'{zh(title)}工作区页面配置',
                'topic': f'{zh(label)}页面入口',
            }
    return None
