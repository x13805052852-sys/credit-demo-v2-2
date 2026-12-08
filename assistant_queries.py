"""Read-only natural-language queries over the Demo's current business data."""
from __future__ import annotations

from collections import Counter
from urllib.parse import unquote, urlsplit

import data_hub
import demo_platform


READ_WORDS = ('查询','查看','看一下','看下','目前','当前','现在','哪些','哪几','多少','几个','情况','概况',
              '哪个','什么','适合','规则','状态','进度','是谁','谁的','最好','最多','需要处理','待处理','有吗','走到哪','数据','清单')
ACTION_WORDS = ('新建','新增','创建','建立','删除','修改','更新','上传','导入','导出','办理','执行','登记')
ACTOR = {'id':'admin','name':'演示管理员','role':'admin'}


def result(answer, steps=(), links=(), topic='实时业务查询'):
    return {'answer':answer,'steps':list(steps),
            'links':[{'label':label,'href':href} for label,href in links],
            'source':'当前 Demo 的实时业务数据','topic':topic,'mode':'local'}


def money(value):
    return f'{float(value or 0):,.2f}'.rstrip('0').rstrip('.') + ' 元'


def _path(route):
    return unquote(urlsplit(str(route or '/app/home')).path)


def _read_intent(question):
    return any(x in question for x in READ_WORDS) and not any(x in question for x in ACTION_WORDS)


def _customer(question, names):
    matched=[str(x) for x in names if x and str(x) in question]
    return max(matched,key=len) if matched else ''


def _project_query(q):
    data=demo_platform.project_overview();projects=data['projects'];tasks=data['tasks']
    names={x['customer'] for x in projects};customer=_customer(q,names)
    if customer and any(x in q for x in ('项目','贷款','进度','阶段','走到哪','到哪一步','情况')):
        rows=[x for x in projects if x['customer']==customer]
        counts=Counter(x['stage'] for x in rows);open_tasks=sum(x['open_count'] for x in rows)
        answer=f'{customer}当前关联 {len(rows)} 个信贷项目，未完成待办 {open_tasks} 项；项目阶段为'+ '、'.join(f'{k} {v} 个' for k,v in counts.items())+'。'
        steps=[f"{x['id']}｜{x.get('title') or x['customer']}｜{x['product']}｜{x['stage']}｜进度 {x['progress']}%｜当前重点：{x['current_focus']}" for x in rows[:8]]
        return result(answer,steps,[('打开该客户的项目看板',f'/app/projects?project={rows[0]["id"]}')],f'{customer}项目进度')
    task_intent=any(x in q for x in ('待办','任务','需要处理','今天有什么'))
    if task_intent:
        rows=[x for x in tasks if x['status']!='已完成']
        if '逾期' in q or '超期' in q: rows=[x for x in rows if x.get('due_date','')<data['as_of']]
        if '高优先' in q or '紧急' in q: rows=[x for x in rows if x.get('priority')=='高']
        if '谁' in q and ('最多' in q or '待办' in q):
            counts=Counter(x.get('owner') or '待分配' for x in rows)
            steps=[f'{name}｜{count} 项未完成待办' for name,count in counts.most_common()]
            return result(f'当前未完成待办共 {len(rows)} 项，{steps[0].split("｜")[0] if steps else "暂无负责人"}数量最多。',steps,
                          [('打开项目待办','/app/projects')],'待办负责人统计')
        rows.sort(key=lambda x:(x.get('due_date','9999'),{'高':0,'中':1,'低':2}.get(x.get('priority'),9)))
        answer=f"当前共有 {data['summary']['open']} 项未完成待办，其中逾期 {data['summary']['overdue']} 项、高优先级 {data['summary']['high']} 项。"
        if '逾期' in q or '超期' in q: answer=f'当前共有 {len(rows)} 项逾期待办。'
        steps=[f"{x['title']}｜{x['project_customer']}｜{x['status']}｜{x['owner']}｜截止 {x['due_date']}｜{x['id']}" for x in rows[:10]] or ['当前没有符合条件的待办。']
        return result(answer,steps,[('打开项目待办','/app/projects')],'项目待办实时清单')
    if '项目' in q:
        counts=Counter(x['stage'] for x in projects)
        answer=f"当前共有 {len(projects)} 个信贷项目，未完成待办 {data['summary']['open']} 项，整体覆盖贷前、贷中和贷后阶段。"
        steps=[f'{stage}｜{count} 个项目' for stage,count in counts.most_common()]
        return result(answer,steps,[('打开全部项目','/app/projects')],'信贷项目实时概况')


def _sales_query(q):
    if not any(x in q for x in ('销售','营销','线索','渠道','客户机会','待跟进客户')): return None
    data=demo_platform.sales_workspace_overview();rows=data['opportunities'];customer=_customer(q,{x['customer'] for x in rows})
    if customer:
        items=[x for x in rows if x['customer']==customer]
        steps=[f"{x['id']}｜{x['stage']}｜{x['product']}｜预计 {money(x['amount'])}｜下一步：{x['next_action']}" for x in items]
        return result(f'{customer}当前有 {len(items)} 条营销机会。',steps,
                      [('打开销售工作区','/app/selling')],f'{customer}营销机会')
    if '渠道' in q:
        channels=sorted(data['channels'],key=lambda x:(x['conversion'],x['funded']),reverse=True)
        steps=[f"{x['name']}｜线索 {x['leads']}｜申请 {x['applications']}｜放款 {x['funded']}｜转化率 {x['conversion']}%" for x in channels]
        best=channels[0] if channels else None
        return result(f"当前转化率最高的渠道是{best['name']}（{best['conversion']}%）。" if best else '当前没有渠道数据。',steps,
                      [('打开销售工作区','/app/selling'),('查看销售分析','/app/sales-analytics')],'营销渠道实时表现')
    follow='待跟进' in q or '跟进客户' in q
    items=data['followups'] if follow else rows
    answer=(f"当前共有 {data['summary']['customers']} 个客户机会，待跟进 {data['summary']['active']} 个，"
            f"已申请进件 {data['summary']['applications']} 个，放款转化率 {data['summary']['conversion']}%。")
    steps=[f"{x['customer']}｜{x['stage']}｜{x['product']}｜{money(x['amount'])}｜{x['next_action']}" for x in items[:10]]
    return result(answer,steps,[('打开销售工作区','/app/selling'),('查看销售分析','/app/sales-analytics')],'销售实时概况')


def _procurement_query(q):
    if not any(x in q for x in ('采购','外部数据及服务','技术服务','软件和基础设施','专业服务','供应商')): return None
    data=demo_platform.procurement_live();cases=data['cases'];category=next((x for x in data['categories'] if x['category'] in q),None)
    rows=[x for x in cases if not category or x['category']==category['category']]
    if '跟进' in q or '待付款' in q:
        rows=[x for x in rows if x.get('progress',0)<100 or x.get('stage') not in ('已完成','已关闭')]
    total=sum(x['total'] for x in rows);paid=sum(x['paid'] for x in rows)
    answer=f"当前有 {len(rows)} 项采购服务，合同金额 {money(total)}，已付款 {money(paid)}，待付款 {money(total-paid)}。"
    if category: answer=f"{category['category']}当前捕捉 {category['captured']} 条使用信号，共 {len(rows)} 项采购服务。用途：{category['use']}。"
    steps=[f"{x['title']}｜{x['provider']}｜{x['stage']}｜合同 {money(x['total'])}｜付款 {x['progress']}%｜到期 {x['due']}" for x in rows]
    return result(answer,steps,[('打开采购工作区','/app/buying'),('查看采购分析','/app/purchase-analytics')],'采购实时概况')


def _asset_query(q):
    if not any(x in q for x in ('资产','不良','五级分类','分类迁徙','逾期客户','逾期贷款','哪些贷款逾期')): return None
    data=demo_platform.credit_assets_overview();assets=data['assets']
    known_customers={x['customer'] for x in assets}|{x['customer'] for x in demo_platform.project_overview()['projects']}
    customer=_customer(q,known_customers)
    if customer:
        rows=[x for x in assets if x['customer']==customer]
        if not rows:return result(f'{customer}当前没有已实际放款的信贷资产。',['未放款的申请和项目不会计入资产组合。'],[('查看项目待办','/app/projects')],f'{customer}信贷资产')
        steps=[f"{x['id']}｜{x['product']}｜{x['classification']}｜未偿 {money(x['outstanding'])}｜逾期 {money(x['overdue'])}｜{x['stage']}" for x in rows]
        return result(f'{customer}当前有 {len(rows)} 笔已放款资产，未偿本金 {money(sum(x["outstanding"] for x in rows))}。',steps,
                      [('打开资产组合','/app/assets'),('进入关联贷后',rows[0]['postloan_href'])],f'{customer}信贷资产')
    if '逾期' in q:
        rows=[x for x in assets if x['overdue']>0]
        steps=[f"{x['customer']}｜{x['id']}｜逾期 {money(x['overdue'])}｜DPD {x['days_past_due']}｜{x['classification']}" for x in rows]
        return result(f'当前有 {len(rows)} 笔资产存在逾期应收，合计 {money(sum(x["overdue"] for x in rows))}。',steps,
                      [('打开资产组合','/app/assets')],'逾期资产实时清单')
    if '五级分类' in q or '分类迁徙' in q:
        steps=[f"{x['name']}｜{x['count']} 笔｜余额 {money(x['balance'])}｜占比 {x['ratio']}%" for x in data['classes']]
        return result(f"当前资产共 {data['summary']['asset_count']} 笔，不良资产余额 {money(data['summary']['nonperforming'])}，不良率 {data['summary']['nonperforming_ratio']}%。",steps,
                      [('打开资产组合','/app/assets')],'资产五级分类')
    s=data['summary'];steps=[f"{x['name']}｜{x['count']} 笔｜{money(x['balance'])}｜{x['ratio']}%" for x in data['classes']]
    return result(f"当前已放款资产 {s['asset_count']} 笔，未偿本金 {money(s['outstanding'])}，逾期应收 {money(s['overdue'])}，不良率 {s['nonperforming_ratio']}%。",steps,
                  [('打开资产组合','/app/assets')],'信贷资产实时概况')


def _finance_query(q):
    if not any(x in q for x in ('财务','累计放款','未偿本金','逾期应收','回款','资金情况')): return None
    data=data_hub.query('finance',{},ACTOR);projects=data['projects'];customer=_customer(q,{x['customer'] for x in projects})
    rows=[x for x in projects if not customer or x['customer']==customer]
    disbursed=sum(x['disbursed'] for x in rows);principal=sum(x['paid_principal'] for x in rows);interest=sum(x['paid_interest'] for x in rows)
    outstanding=sum(x['outstanding'] for x in rows);overdue=sum(x['overdue'] for x in rows)
    if customer:
        answer=f'{customer}关联 {len(rows)} 个项目：累计放款 {money(disbursed)}，已收本金 {money(principal)}，已收利息 {money(interest)}，未偿本金 {money(outstanding)}。'
        steps=[f"{x['id']}｜{x['stage']}｜放款 {money(x['disbursed'])}｜未偿 {money(x['outstanding'])}｜逾期 {money(x['overdue'])}" for x in rows[:10]]
        return result(answer,steps,[('打开财务工作区','/app/accounting')],f'{customer}财务数据')
    answer=f'当前累计放款 {money(disbursed)}，已收本金 {money(principal)}，已收利息 {money(interest)}，未偿本金 {money(outstanding)}，逾期应收 {money(overdue)}。'
    if '最近回款' in q and data['months']:
        month=data['months'][-1];received=sum(x.get('received',0) for x in month['items'])
        answer=f"最近有业务活动的月份为 {month['month']}，当月回款 {money(received)}，涉及 {len(month['items'])} 个项目。"
    active=sorted((x for x in rows if x['disbursed'] or x['overdue']),key=lambda x:(x['overdue'],x['outstanding']),reverse=True)
    steps=[f"{x['customer']}｜{x['stage']}｜放款 {money(x['disbursed'])}｜未偿 {money(x['outstanding'])}｜逾期 {money(x['overdue'])}" for x in active[:10]]
    return result(answer,steps,[('打开财务工作区','/app/accounting')],'财务实时概况')


def _crm_query(q):
    if not any(x in q for x in ('客户关系','语义本体','主体关联','哪些主体','上下游','哪些关系')): return None
    cases={'陈晨':'natural','禾木便利店':'individual','陈禾':'individual','远衡制造':'corporate','远衡集团':'corporate'}
    customer=_customer(q,cases.keys())
    if not customer:
        steps=[]
        for name,key in [('陈晨','natural'),('禾木便利店','individual'),('远衡制造','corporate')]:
            graph=data_hub.query('graph',{'module':['crm'],'case':[key]},ACTOR)
            steps.append(f"{name}｜{graph['type_name']}｜{len(graph['nodes'])} 个实体｜{len(graph['edges'])} 条关系")
        return result('当前客户关系包含自然人、经营主体和企业组织三类案例。',steps,[('打开客户关系','/app/crm')],'客户关系案例')
    key=cases[customer];graph=data_hub.query('graph',{'module':['crm'],'case':[key]},ACTOR);nodes={x['id']:x for x in graph['nodes']}
    edges=graph['edges']
    if '上下游' in q: edges=[x for x in edges if x.get('stage') in ('上游','下游')]
    steps=[f"{nodes[x['source']]['title']} → {x['label']} → {nodes[x['target']]['title']}｜{x['strength']['grade']} {x['strength']['score']}｜{x['metrics']}" for x in edges[:12]]
    answer=f"{graph['case_name']}属于{graph['type_name']}，当前包含 {len(graph['nodes'])} 个实体和 {len(graph['edges'])} 条可追溯关系。"
    if '上下游' in q: answer=f'{graph["case_name"]}当前识别出 {len(edges)} 条上下游关系。'
    return result(answer,steps,[('打开客户关系图谱','/app/crm')],f'{graph["case_name"]}关系查询')


def _support_query(q):
    if not any(x in q for x in ('客户支持','客服','工单','投诉','满意度','SLA','超时')): return None
    data=demo_platform.support_overview();tickets=data['tickets'];dashboard=data['service_dashboard'];customer=_customer(q,{x['customer'] for x in tickets})
    if customer:
        rows=[x for x in tickets if x['customer']==customer]
        steps=[f"{x['id']}｜{x['subject']}｜{x['status']}｜{x.get('owner') or '待分配'}｜SLA {x['sla_state']}" for x in rows]
        return result(f'{customer}当前关联 {len(rows)} 张客户支持工单，其中未结束 {sum(x["status"] not in ("已解决","已关闭") for x in rows)} 张。',steps,
                      [('打开客户支持','/app/support')],f'{customer}客户支持')
    if '投诉' in q:
        rows=dashboard['complaints'];steps=[f"{x['customer']}｜{x['ticket_id']}｜{x['reason']}｜{x['status']}｜{x['owner']}" for x in rows]
        return result(f"当前有 {len(rows)} 条投诉或升级反馈，已解决 {dashboard['resolved_complaints']} 条。",steps,[('查看满意度与投诉','/app/support')],'客户投诉实时清单')
    if '超时' in q or 'SLA' in q:
        rows=[x for x in tickets if x['sla_state'] in ('即将超时','已超时') and x['status'] not in ('已解决','已关闭')]
        steps=[f"{x['id']}｜{x['customer']}｜{x['subject']}｜{x['sla_state']}｜{x.get('owner') or '待分配'}" for x in rows]
        return result(f'当前有 {len(rows)} 张工单处于 SLA 风险状态。',steps,[('打开客户支持','/app/support')],'SLA 风险工单')
    s=data['summary'];active=[x for x in tickets if x['status'] not in ('已解决','已关闭')]
    steps=[f"{x['id']}｜{x['customer']}｜{x['subject']}｜{x['status']}｜{x.get('owner') or '待分配'}｜SLA {x['sla_state']}" for x in active[:8]]
    answer=(f"当前客户支持共有 {len(tickets)} 张工单，其中未结束 {s['open']} 张、紧急 {s['urgent']} 张、SLA 风险 {s['sla_risk']} 张；"
            f"客户满意度 {dashboard['satisfaction_rate']}%，投诉记录 {dashboard['complaint_count']} 张。")
    return result(answer,steps,[('打开客户支持工作台','/app/support')],'客户支持实时概况')


def _collateral_query(q):
    if not any(x in q for x in ('押品','抵押物','质押物')): return None
    data=demo_platform.collateral_overview();customer=_customer(q,{x['customer'] for x in data['cases']})
    if customer:
        case=next(x for x in data['cases'] if x['customer']==customer);assets=[x for x in data['assets'] if x['project_id']==case['id']]
        href=f"/app/stock?case={case['id']}"
        if not assets:
            return result(f"{customer}当前没有已登记押品。关联案例为“{case['title']}”，授信方式是“{case['collateral_mode']}”。{case['description']}",
                          [f"关联项目：{case['id']}",'当前押品数量：0 项','后续增加补充担保时，可在该案例下新增押品。'],
                          [('打开该客户的押品看板',href)],f'{customer}押品管理')
        steps=[f"{x['id']}｜{x['name']}｜{x['type']}｜{x['status']}｜风险 {x['risk']}｜下次检查 {x['next_review']}" for x in assets]
        return result(f"{customer}当前登记押品 {len(assets)} 项，认定价值 {money(case['recognized_value'])}，担保债权 {money(case['allocated'])}，覆盖率 {case['coverage']}%。",steps,
                      [('打开该客户的押品看板',href),('查看关联贷款',case['loan_href'])],f'{customer}押品管理')
    attention=[x for x in data['assets'] if x['risk']!='正常']
    s=data['summary'];rows=attention if any(x in q for x in ('需要处理','待处理','关注','风险')) else data['assets']
    steps=[f"{x['customer']}｜{x['name']}｜{x['status']}｜风险 {x['risk']}｜认定 {money(x['recognized_value'])}" for x in rows]
    answer=f"当前押品台账共 {len(data['assets'])} 项，认定价值 {money(s['recognized_value'])}，担保债权 {money(s['allocated'])}，整体覆盖率 {s['coverage']}%；需关注 {len(attention)} 项。"
    return result(answer,steps,[('打开押品管理','/app/stock')],'押品实时概况')


def _product_match(customer,overview):
    profile=next((x for x in overview['match_customers'] if x['customer']==customer),None)
    if not profile:return []
    p=profile['profile'];income=float(p.get('annual_income') or 0);debt=float(p.get('monthly_debt') or 0)
    dti=debt*12/income*100 if income else 999;rows=[]
    for product in overview['products']:
        credit=float(p.get('credit_years') or 0);credit_ok=credit>=float(product.get('min_credit_years') or 0)
        if product.get('max_credit_years') is not None: credit_ok=credit_ok and credit<=float(product['max_credit_years'])
        checks=[p.get('customer_segment') in product['segments'],p.get('purpose') in product['purposes'],
                product['min_amount']<=float(p.get('loan_amount') or 0)<=product['max_amount'],
                product['min_months']<=float(p.get('repayment_periods') or 0)<=product['max_months'],
                income>=product['min_income'],dti<=product['max_dti'],float(p.get('work_years') or 0)>=product['min_work_years'],
                credit_ok,float(p.get('prior_default') or 0)<=product['max_defaults']]
        rows.append((sum(checks),product,[name for name,ok in zip(('客群','用途','金额','期限','收入','偿债比','工作年限','信用历史','历史违约'),checks) if not ok]))
    return sorted(rows,key=lambda x:(x[0],-x[1]['rate']),reverse=True)


def _product_query(q):
    if not any(x in q for x in ('信贷产品','贷款产品','产品适合','适合什么产品','准入规则','产品放款','各产品')): return None
    data=demo_platform.loan_product_overview();products=data['products'];customer=_customer(q,{x['customer'] for x in data['match_customers']})
    if customer and any(x in q for x in ('适合','匹配','推荐')):
        matches=_product_match(customer,data);best=matches[0] if matches else None
        steps=[f"{p['name']}｜符合 {score}/9 项｜{('全部规则通过' if not failed else '待核对：'+'、'.join(failed))}" for score,p,failed in matches[:5]]
        return result(f"按当前申请资料，{customer}规则符合度最高的是{best[1]['name']}（{best[0]}/9 项）。结果仅为产品规则匹配，仍需进入贷前流程核验。" if best else f'没有找到{customer}的可匹配申请资料。',
                      steps,[('打开信贷产品','/app/loans')],f'{customer}产品匹配')
    product=next((x for x in products if x['name'] in q or x['code'] in q),None)
    if product:
        answer=(f"{product['name']}面向{product['customer_type']}，额度 {money(product['min_amount'])}—{money(product['max_amount'])}，"
                f"期限 {product['min_months']}—{product['max_months']} 期，参考年利率 {product['rate']}%。")
        steps=[f"用途：{'、'.join(product['purposes'])}",f"最低年收入：{money(product['min_income'])}",
               f"最高现有偿债比：{product['max_dti']}%",f"最低工作/经营年限：{product['min_work_years']} 年",
               f"材料：{'、'.join(product['required_materials'])}",f"已关联申请 {product['application_count']} 笔，已放款 {product['funded_count']} 笔，共 {money(product['disbursed'])}"]
        return result(answer,steps,[('打开信贷产品','/app/loans')],f'{product["name"]}产品规则')
    steps=[f"{x['name']}｜{x['customer_type']}｜额度 {money(x['min_amount'])}—{money(x['max_amount'])}｜{x['min_months']}—{x['max_months']} 期｜已放款 {money(x['disbursed'])}" for x in products]
    return result(f"当前启用 {len(products)} 款信贷产品，参考年利率范围 {data['summary']['rate_min']}%—{data['summary']['rate_max']}%，累计放款 {money(data['summary']['disbursed'])}。",steps,
                  [('打开信贷产品','/app/loans')],'信贷产品实时目录')


def _tools_query(q):
    if '操作记录' in q or '刚才做了什么' in q:
        rows=demo_platform.logs()[:10];steps=[f"{x['time']}｜{x['module']}｜{x['action']}｜{x['operator']}｜{x['result']}" for x in rows]
        return result(f'当前读取到最近 {len(rows)} 条操作记录。',steps,[('打开工具','/app/tools')],'最近操作记录')
    if any(x in q for x in ('系统运行','系统有多少数据','当前系统','模型调用','驾驶舱')):
        c=demo_platform.handle_get('console',{},ACTOR)
        answer=f"当前数据库共有 {c['records']} 条持久化记录，累计操作 {c['operations']} 次、失败 {c['failed']} 次、模型相关调用 {c['model_calls']} 次。"
        steps=[f'{kind}｜{count} 条' for kind,count in sorted(c['counts'].items(),key=lambda x:x[1],reverse=True)[:10]]
        return result(answer,steps,[('打开系统驾驶舱','/app/tools')],'系统实时概况')
    if any(x in q for x in ('表单模板','字段字典','实体关系配置','普通用户','权限')):
        c=demo_platform.handle_get('configuration',{},ACTOR)
        if '表单模板' in q: answer=f"当前模板库有 {len(c['templates'])} 个模板。";steps=[x.get('name','未命名模板') for x in c['templates']] or ['当前模板库为空，可在工具中上传模板。']
        elif '字段' in q: answer=f"当前字段字典有 {len(c['fields'])} 个字段。";steps=[f"{x['label']}｜{x['name']}｜{x['type']}｜{x['module']}" for x in c['fields']]
        elif '实体关系' in q: answer=f"当前实体关系配置有 {len(c['relations'])} 条定义。";steps=[f"{x['source']} → {x['name']} → {x['target']}" for x in c['relations'][:12]]
        else: answer='普通用户可以查看和办理已开放的业务页面；数据导入导出、配置管理、角色权限和系统驾驶舱由超级管理者操作。';steps=['普通用户：查看业务、处理获授权任务、维护本人负责记录。','超级管理者：包含普通用户能力，并可管理数据、配置、权限和驾驶舱。']
        return result(answer,steps,[('打开工具','/app/tools')],'工具配置查询')


def answer(body):
    q=str(body.get('question') or '').strip();previous=str(body.get('previous_question') or '').strip()
    if previous and len(q)<=12 and any(x in q for x in ('有吗','还有吗','具体呢','哪些呢','那','这个呢')):
        q=previous+'；'+q
    if any(x in q.lower() for x in ('整个demo能做什么','demo能做什么','助手能做什么','支持哪些功能','能帮我做什么')):
        return result('当前助手支持两类能力：查询 Demo 的实时业务数据，以及通过确认卡片执行主要业务操作。',
                      ['实时查询：项目待办、销售、采购、资产、财务、客户关系、客户支持、押品、信贷产品、工具与操作记录。',
                       '业务操作：新建项目与待办、营销线索、客户支持工单、信贷产品、产品匹配、押品建档，以及贷中和贷后主要办理动作。',
                       '页面指引：解释当前页面、下一步、入口和字段用途。',
                       '联网查询：仅在问题明确要求查询公开网络资料时启用；客户和内部业务数据不会发送到公网。'],
                      [('打开信贷总览','/app/home'),('打开项目待办','/app/projects')],'助手完整能力')
    if not _read_intent(q): return None
    path=_path(body.get('current_route'))
    # Vague data questions inherit the current workspace.
    if not any(x in q for x in ('项目','待办','任务','销售','营销','线索','渠道','采购','资产','不良','五级分类','财务','放款','未偿','回款','客户关系','语义本体','上下游','客户支持','客服','工单','投诉','满意度','SLA','押品','抵押物','质押物','信贷产品','贷款产品','准入规则','操作记录','系统','模板','字段','权限')):
        page_terms={'/app/projects':'项目','/app/selling':'销售','/app/buying':'采购','/app/assets':'资产','/app/accounting':'财务',
                    '/app/crm':'客户关系','/app/support':'客户支持','/app/stock':'押品','/app/loans':'信贷产品','/app/tools':'系统'}
        if path in page_terms:q=page_terms[path]+'；'+q
    for fn in (_support_query,_collateral_query,_crm_query,_sales_query,_procurement_query,_asset_query,_finance_query,_product_query,_project_query,_tools_query):
        found=fn(q)
        if found:return found
    return None
