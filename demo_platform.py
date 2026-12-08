"""Local demo record interactions and administration. Not production identity."""
from __future__ import annotations
import base64, csv, hashlib, io, json, mimetypes, secrets, time, uuid
from datetime import datetime
from pathlib import Path
from urllib.parse import quote
from zoneinfo import ZoneInfo
import workflow as w

EMPLOYEES = [dict(id='admin', name='演示管理员', role='admin'),
             dict(id='credit', name='信贷经办人', role='user'),
             dict(id='finance', name='财务经办人', role='user')]
SESSIONS = {}
STARTED = time.time()
ROUTES = {'lead':'leads','credit-preloan-case':'cases','loan-product':'products',
          'loan-application':'applications','credit-decision':'decisions','loan':'loans',
          'loan-repayment':'repayments','loan-interest-accrual':'accruals',
          'loan-restructure':'restructures','loan-write-off':'writeoffs',
          'loan-disbursement':'disbursements','loan-repayment-schedule':'repaymentSchedules'}
from data_hub import COLLECTIONS
ROUTES.update({route:key for key,route in COLLECTIONS.items() if route})
ALLOWED_FILES = {'.pdf','.png','.jpg','.jpeg','.tif','.tiff','.bmp','.webp','.docx','.xlsx','.csv','.txt','.json'}


def now(): return datetime.now(ZoneInfo('Asia/Singapore')).isoformat(timespec='seconds')
def employees():
    with w.db() as con:
        value=w.load(con,'demo-setting','employees')
    return value if isinstance(value,list) and value else EMPLOYEES

def user(cookie=''):
    token=next((p.strip().split('=',1)[1] for p in cookie.split(';') if p.strip().startswith('demo_session=')), '')
    if not token:
        ident='admin'  # Explicit local-demo default identity, not production auth.
    else:
        ident=SESSIONS.get(token)
        if not ident:
            with w.db() as con:
                saved=w.load(con,'demo-session',hashlib.sha256(token.encode()).hexdigest())
            ident=(saved or {}).get('employee','credit')
    return next((x for x in employees() if x['id']==ident), EMPLOYEES[1])

def admin(actor):
    if actor.get('role')!='admin': raise PermissionError('此功能仅超级管理者可操作')

def audit(action, actor=None, ref='', detail='', result='成功', module='工具'):
    item=dict(id='AUD-'+uuid.uuid4().hex[:12],time=now(),operator=(actor or EMPLOYEES[0])['name'],
              action=action,ref=str(ref),detail=str(detail)[:1600],result=result,module=module)
    with w.LOCK,w.db() as con:w.save(con,'demo-audit',item['id'],item)
    return item

def state():
    from persistence import StateStore
    return StateStore().get() or {}

def rows(s, route):
    if route in ROUTES:return s.get(ROUTES[route],[])
    return [x for x in s.get('genericDocuments',[]) if x.get('kind')==route]

def find(s, route, ident):
    return next((r for r in rows(s,route) if str(r.get('name'))==ident), None)

def valid_ref(route, ident):
    if not route or not ident or not find(state(),route,ident): raise ValueError('记录不存在，请返回列表重新选择')
    return route+':'+ident

def settings(key, default):
    with w.db() as con:return w.load(con,'demo-setting',key) or default

def logs(ref=''):
    with w.db() as con:
        records=[json.loads(r[0]) for r in con.execute("SELECT payload FROM records WHERE kind IN ('demo-audit','oplog') ORDER BY rowid DESC LIMIT 500")]
    return [{**r,'result':r.get('result','成功'),'operator':r.get('operator') or '经办人'} for r in records if not ref or r.get('ref')==ref or r.get('ref')==ref.partition(':')[2]][:100]

def usage_analysis(actor):
    """Build a transparent demo usage ledger from recorded model-related operations."""
    admin(actor)
    calls=[]
    for item in logs():
        action=str(item.get('action',''))
        if not any(word in action for word in ('模型','评分','评估','助手','分析','策略')):
            continue
        if '产品匹配' in action or '推荐' in action:
            model,key,input_tokens,output_tokens='信贷产品匹配模型','产品推荐服务',1850,280
        elif '评分' in action or '风险评估' in action:
            model,key,input_tokens,output_tokens='信用风险评分模型','风险决策服务',3200,560
        elif '助手' in action:
            model,key,input_tokens,output_tokens='业务使用助手','默认密钥',900,180
        else:
            model,key,input_tokens,output_tokens='本地规则与策略引擎','默认密钥',1450,240
        raw_time=str(item.get('time') or now())
        calls.append(dict(time=raw_time,day=raw_time[:10],model=model,api_key=key,
                          input_tokens=input_tokens,output_tokens=output_tokens,
                          requests=1,credits=0,action=action,result=item.get('result','成功')))
    as_of=datetime.now(ZoneInfo('Asia/Singapore'))
    return dict(as_of=as_of.isoformat(timespec='seconds'),calls=calls,
                models=sorted({x['model'] for x in calls}),api_keys=sorted({x['api_key'] for x in calls}),
                ranges=[dict(value=7,label='近 7 天'),dict(value=30,label='近 30 天'),dict(value=90,label='近 90 天')],
                note='Tokens 按本地已记录的模型相关操作估算，用于 Demo 容量与趋势演示；积分计费尚未启用。')

def system_settings(actor):
    admin(actor)
    global_defaults=dict(institution_name='华南信贷业务平台',short_name='华南信贷',language='简体中文',
                         timezone='Asia/Singapore',currency='CNY',date_format='YYYY-MM-DD',
                         naming_series='CR-{YYYY}-{####}',business_day_cutoff='18:00')
    module_defaults={
        'accounts':dict(reconciliation_tolerance='0.01',overdue_days='1',auto_accrual=True),
        'buying':dict(approval_limit='50000',supplier_review='年度复核',contract_alert_days='30'),
        'selling':dict(lead_response_minutes='30',stale_lead_days='7',duplicate_check=True),
        'stock':dict(valuation_valid_days='180',coverage_warning='120',review_cycle_days='30')}
    return dict(as_of=now(),global_settings=settings('global-settings',global_defaults),
                module_settings=settings('module-settings',module_defaults))

def metadata(route,ident):
    ref=valid_ref(route,ident)
    with w.db() as con:d=w.load(con,'demo-meta',ref) or {}
    d.setdefault('owner','admin');d.setdefault('tags',[]);d.setdefault('liked_by',[]);d.setdefault('followed_by',[]);d.setdefault('attachments',[]);d.setdefault('comments',[])
    return d

def project_tags(route,ident):
    s=state(); row=find(s,route,ident) or {};pid=row.get('project_id')
    if not pid:
        if route=='loan':app=row.get('loan_application')
        else:app=row.get('application') or (ident if route=='loan-application' else row.get('loan_application'))
        pid=next((x.get('project_id') or 'PRJ-'+x['name'] for x in s.get('applications',[]) if x['name']==app),None)
    tags=['待跟进','资料核对','重点关注','已完成']
    projects=[x for x in s.get('genericDocuments',[]) if x.get('kind')=='project' and (x.get('name')==pid or x.get('application')==ident)]
    tags += [x.get('title',x['name']) for x in projects]
    if pid:tags.append(pid)
    return list(dict.fromkeys(tags))

def modules():
    import module_catalog
    import data_hub
    translated=module_catalog.translated_labels()
    active_workspaces={k:v for k,v in module_catalog.workspaces().items()
                       if k not in ('tools','erpnext-settings')}
    names={module_catalog.route_from_label(label):translated.get(label,label)
           for ws in active_workspaces.values() for values in ws['groups'].values() for label in values}
    names.update(data_hub.LABELS)
    s=state()
    result=[dict(id=k,title=names.get(k,k),count=len(rows(s,k))) for k in ROUTES]
    active_generic=set(names)-set(ROUTES)
    result += [dict(id=k,title=names[k],count=len(rows(s,k)))
               for k in sorted({r['kind'] for r in s.get('genericDocuments',[])})
               if k in active_generic]
    return sorted(result,key=lambda item:(item['count']==0,item['title']))

def procurement_live():
    """Summarize live activity and connect procurement services to loan records."""
    s=state();generic=s.get('genericDocuments',[])
    kind_count=lambda kind:len([row for row in generic if row.get('kind')==kind])
    with w.db() as con:
        entity_count=con.execute('SELECT COUNT(*) FROM business_entities').fetchone()[0]
        operation_count=con.execute("SELECT COUNT(*) FROM records WHERE kind IN ('demo-audit','oplog')").fetchone()[0]
    categories=[
        dict(category='外部数据及服务',use='征信查询、企业工商信息、司法信息、反欺诈核验等',source='信用评估、策略运行与企业主体记录',signals=[
            dict(label='征信 / 信用评估',value=len(s.get('scores',[]))),
            dict(label='反欺诈 / 策略核验',value=len(s.get('policyRuns',[]))),
            dict(label='企业工商主体',value=kind_count('company')),
            dict(label='司法信息记录',value=kind_count('judicial-information'))]),
        dict(category='技术服务',use='身份认证、OCR、电子签章、短信、支付通道等',source='贷前材料、合同核对与收付款记录',signals=[
            dict(label='身份与贷前材料',value=len(s.get('cases',[]))),
            dict(label='OCR / 附件解析',value=len(s.get('files',[]))),
            dict(label='合同 / 签章核对',value=len(s.get('contractReviews',[]))),
            dict(label='支付通道记录',value=kind_count('payment-entry'))]),
        dict(category='软件和基础设施',use='数据库、服务器、云资源、安全产品、风控引擎等',source='数据库索引、系统进程与模型运行记录',signals=[
            dict(label='数据库关联实体',value=entity_count),
            dict(label='风控引擎运行',value=len(s.get('scores',[]))+len(s.get('policyRuns',[]))+len(s.get('recommendationRuns',[]))),
            dict(label='模型评估记录',value=len(s.get('modelEvaluations',[]))),
            dict(label='在线服务进程',value=1)]),
        dict(category='专业服务',use='合同与法律审查、系统开发及运维等',source='合同审查与系统操作记录',signals=[
            dict(label='合同审查记录',value=len(s.get('contractReviews',[]))),
            dict(label='法律服务条目',value=kind_count('legal-service')),
            dict(label='开发及运维操作',value=operation_count),
            dict(label='服务商记录',value=kind_count('supplier'))])]
    for item in categories:
        item['captured']=sum(signal['value'] for signal in item['signals'])
        item['status']='持续捕捉' if item['captured'] else '等待数据'
    def ref(route, ident, title, detail=''):
        return dict(route=route,id=ident,title=title,detail=detail,
                    href=f'/app/{route}/{quote(ident)}')
    cases=[
        dict(id='PRC-2026-0101',title='企业工商与司法数据服务续约',category='外部数据及服务',
             provider='启信数据服务',department='风险策略部',owner='周敏',stage='履约监控',
             contract='CTR-DATA-2026-01',total=168000,paid=168000,progress=100,
             due='2026-12-31',usage=categories[0]['captured'],sla='99.96%',unit_cost='¥3.20 / 次',
             summary='用于经营主体、上下游企业及涉诉风险核验，结果进入贷前调查与授信决策。',
             linked=[
                 ref('loan-application','APP-DEMO-2026-0009','禾木便利店经营贷','经营主体及上游供应商核验'),
                 ref('loan-application','APP-DEMO-2026-0010','远衡制造集团融资','集团企业及供应链主体核验')]),
        dict(id='PRC-2026-0102',title='OCR 身份材料识别服务扩容',category='技术服务',
             provider='云核身份科技',department='信贷运营部',owner='林悦',stage='接入验收',
             contract='CTR-OCR-2026-04',total=94000,paid=62000,progress=72,
             due='2026-10-28',usage=categories[1]['captured'],sla='99.91%',unit_cost='¥0.18 / 页',
             summary='用于身份证、收入材料和贷款附件解析，识别结果回填申请并供信用评估复核。',
             linked=[
                 ref('loan-application','ACC-LOAP-2026-00001','陈晨薪资信用贷','身份、收入与申请材料识别'),
                 ref('credit-score','SCORE-2026-00001','陈晨信用评分','材料字段进入评分输入')]),
        dict(id='PRC-2026-0103',title='风控引擎计算节点扩容',category='软件和基础设施',
             provider='星云基础设施',department='金融科技部',owner='许宁',stage='合同审批',
             contract='CTR-RISK-2026-08',total=326000,paid=0,progress=56,
             due='2026-11-05',usage=categories[2]['captured'],sla='99.99%',unit_cost='¥0.06 / 次',
             summary='承载信用评分、产品推荐和策略执行，覆盖当前信贷项目组合。',
             linked=[
                 ref('credit-score','SCORE-2026-00001','陈晨信用评分','个人信用贷评分任务'),
                 ref('credit-score','SCORE-DEMO-2026-0009','禾木便利店风险评分','经营贷评分任务'),
                 ref('credit-score','SCORE-DEMO-2026-0010','远衡制造风险评分','企业融资评分任务')]),
        dict(id='PRC-2026-0104',title='合同与法律审查服务',category='专业服务',
             provider='衡正法律服务',department='授信审批部',owner='赵澄',stage='供应商比选',
             contract='待签署',total=138000,paid=0,progress=32,
             due='2026-11-12',usage=len(s.get('contractReviews',[])),sla='4 小时内响应',unit_cost='¥680 / 件',
             summary='对授信合同、关键条款及放款条件进行专业复核，并将意见留存在合同审查记录。',
             linked=[
                 ref('contract-review','CONTRACT-RISK-2026-00001','陈晨合同风险审查','授信合同条款核对'),
                 ref('contract-review','CONTRACT-DEMO-2026-0009','禾木便利店合同审查','经营贷合同审查'),
                 ref('contract-review','CONTRACT-DEMO-2026-0010','远衡制造合同审查','企业融资合同审查')])
    ]
    return dict(updated_at=now(),interval_seconds=15,categories=categories,cases=cases,
                note='实时汇总本地演示数据库和业务操作记录；采购案例通过申请、评分及合同审查记录与现有信贷业务关联。')

def collateral_overview():
    """Case-selectable collateral view for retail and operating-loan customers."""
    def ref(route, ident, title):
        return dict(route=route,id=ident,title=title,href=f'/app/{route}/{quote(ident)}')
    assets=[
        dict(id='COL-HM-2026-001',name='禾木便利店商品库存',customer='禾木便利店',type='存货',
             category='食品及日用商品',location='禾木便利店后仓',quantity='4,820 件',
             market_value=360000,recognized_value=300000,allocated=200000,change=-3.2,
             coverage=150,status='贷后监测',risk='正常',last_valuation='2026-10-18',next_review='2026-11-18',
             custodian='客户自管 · 定期盘点',registration='统一登记已核验',owner='信贷经办人',
             project_id='PRJ-DEMO-2026-0009',links=[
                 ref('loan-application','APP-DEMO-2026-0009','禾木便利店经营贷申请'),
                 ref('loan','LOAN-DEMO-2026-0009','禾木便利店贷款'),
                 ref('purchase-order','CRM-IND-PO-001','禾木食品采购订单'),
                 ref('purchase-invoice','CRM-IND-PI-001','禾木采购发票')]),
        dict(id='COL-YH-2026-001',name='远衡制造原材料库存',customer='远衡制造',type='存货',
             category='金属原材料',location='远衡一号原料仓',quantity='286.4 吨',
             market_value=1250000,recognized_value=1000000,allocated=350000,change=-8.6,
             coverage=286,status='贷后监测',risk='关注',last_valuation='2026-10-19',next_review='2026-10-26',
             custodian='第三方仓储监管',registration='统一登记已核验',owner='风险经理',
             project_id='PRJ-DEMO-2026-0010',links=[
                 ref('loan-application','APP-DEMO-2026-0010','远衡制造融资申请'),
                 ref('loan','LOAN-DEMO-2026-0010','远衡制造贷款'),
                 ref('purchase-order','CRM-CORP-PO-001','远衡原料采购订单'),
                 ref('purchase-invoice','CRM-CORP-PI-001','远衡原料采购发票')]),
        dict(id='COL-YH-2026-002',name='远衡制造生产设备',customer='远衡制造',type='机器设备',
             category='数控加工设备',location='远衡制造二号车间',quantity='6 台',
             market_value=720000,recognized_value=560000,allocated=150000,change=-1.5,
             coverage=373,status='价值复核',risk='待复核',last_valuation='2026-07-24',next_review='2026-10-24',
             custodian='现场抵押监管',registration='抵押登记已核验',owner='押品管理员',
             project_id='PRJ-DEMO-2026-0010',links=[
                 ref('loan-application','APP-DEMO-2026-0010','远衡制造融资申请'),
                 ref('loan','LOAN-DEMO-2026-0010','远衡制造贷款'),
                 ref('company','CRM-CORPORATE-MEMBER','远衡制造主体')])
    ]
    with w.db() as con:
        created=[json.loads(row[0]) for row in con.execute(
            "SELECT payload FROM records WHERE kind='demo-collateral-created' ORDER BY rowid")]
    assets.extend(created)
    alerts=[
        dict(level='关注',title='原材料价格波动超过监测阈值',asset='COL-YH-2026-001',
             detail='较上次估值下降 8.6%，超过 8% 监测阈值；当前价值覆盖仍为 286%。',action='复核市场价格与监管仓库存'),
        dict(level='待办',title='生产设备即将到期重估',asset='COL-YH-2026-002',
             detail='下一次重估日期为 2026-10-24，需补充设备运行状态与现场照片。',action='发起价值复核'),
        dict(level='正常',title='禾木商品库存账实核验通过',asset='COL-HM-2026-001',
             detail='采购订单、发票与盘点数量相符，未发现重复质押或异常出库。',action='继续按月监测')]
    stage_specs=[
        dict(key='admission',name='准入核验',note='权属与可押性',description='核验押品权属、可转让性、重复抵质押和禁止准入情形。',action='提交准入核验'),
        dict(key='valuation',name='价值评估',note='市场价与认定值',description='登记市场价值、折扣率、认定价值及评估有效期。',action='发起价值复核'),
        dict(key='registration',name='登记设立',note='抵质押登记',description='核对抵质押合同、统一登记编号和权利设立结果。',action='确认登记结果'),
        dict(key='custody',name='监管入库',note='权证或实物监管',description='配置监管方式、存放地点、盘点频率和异常出库规则。',action='更新监管信息'),
        dict(key='monitoring',name='贷后监测',note='估值、盘点与预警',description='跟踪价格、覆盖率、盘点结果和下一次检查日期。',action='处理监测任务'),
        dict(key='release',name='解押处置',note='释放或风险处置',description='在债务结清或风险处置条件满足后发起解押、变现或处置。',action='发起解押处置')]
    stages=[]
    with w.db() as con:
        for spec in stage_specs:
            tasks=[]
            for asset in assets:
                if spec['key']=='admission':status='准入通过'
                elif spec['key']=='valuation':status='待复核' if asset['id']=='COL-YH-2026-002' else '估值有效'
                elif spec['key']=='registration':status='登记完成'
                elif spec['key']=='custody':status='监管中'
                elif spec['key']=='monitoring':status='待处理' if asset['risk']!='正常' else '监测正常'
                else:status='暂不符合解押条件'
                saved=w.load(con,'demo-collateral-action',f"{spec['key']}:{asset['id']}") or {}
                tasks.append(dict(asset=asset['id'],asset_name=asset['name'],customer=asset['customer'],project_id=asset['project_id'],
                                  status=saved.get('status',status),owner=saved.get('operator',asset['owner']),
                                  date=saved.get('date') or (asset['next_review'] if spec['key'] in ('valuation','monitoring') else asset['last_valuation']),
                                  note=saved.get('note',''),updated_at=saved.get('updated_at',''),action=spec['action']))
            pending=sum(x['status'] in ('待处理','待复核','补充材料','提交复核','重新评估','登记补正','异常出库') for x in tasks)
            available=sum(x['status'] in ('可解押','发起解押','转入处置') for x in tasks) if spec['key']=='release' else 0
            stages.append({**spec,'count':len(tasks),'pending':pending,'available':available,'tasks':tasks})
    total_market=sum(x['market_value'] for x in assets);recognized=sum(x['recognized_value'] for x in assets)
    allocated=sum(x['allocated'] for x in assets)
    case_specs={
        'PRJ-ACC-LOAP-20260928-91F524':dict(
            title='陈晨稳薪信用贷案例',case_type='个人客户',customer='陈晨',
            loan_id='LOAN-89994E06',application='ACC-LOAP-20260928-91F524',
            collateral_mode='信用类 · 无押品',
            description='该笔零售信贷依据身份、稳定收入、征信及负债情况授信，不需要办理押品。'),
        'PRJ-DEMO-2026-0009':dict(
            title='禾木便利店经营贷押品案例',case_type='个体经营主体',customer='禾木便利店',
            loan_id='LOAN-DEMO-2026-0009',application='APP-DEMO-2026-0009',
            collateral_mode='存货质押',description='以门店商品库存作为风险缓释，按月盘点并监测库存价值。'),
        'PRJ-DEMO-2026-0010':dict(
            title='远衡制造企业融资押品案例',case_type='公司客户',customer='远衡制造',
            loan_id='LOAN-DEMO-2026-0010',application='APP-DEMO-2026-0010',
            collateral_mode='存货质押 + 设备抵押',description='原材料存货与生产设备共同覆盖融资债权，分别执行监管和重估。')}
    cases=[]
    for project_id,spec in case_specs.items():
        case_assets=[x for x in assets if x['project_id']==project_id];asset_ids={x['id'] for x in case_assets}
        case_alerts=[x for x in alerts if x['asset'] in asset_ids]
        market=sum(x['market_value'] for x in case_assets);case_recognized=sum(x['recognized_value'] for x in case_assets)
        case_allocated=sum(x['allocated'] for x in case_assets)
        mode=spec['collateral_mode'];description=spec['description']
        if project_id=='PRJ-ACC-LOAP-20260928-91F524' and case_assets:
            mode='信用授信 + 补充担保';description='该笔零售信贷已在信用授信基础上补充押品，新增押品按准入、估值、登记和监管流程办理。'
        cases.append(dict(id=project_id,asset_ids=sorted(asset_ids),collateral_mode=mode,description=description,
                          asset_count=len(case_assets),market_value=market,recognized_value=case_recognized,
                          allocated=case_allocated,coverage=round(case_recognized/case_allocated*100) if case_allocated else 0,
                          warnings=len([x for x in case_alerts if x['level']!='正常']),
                          risk='关注' if any(x['risk']!='正常' for x in case_assets) else '正常',
                          loan_href=f'/app/loan/{spec["loan_id"]}',application_href=f'/app/loan-application/{spec["application"]}',
                          **{k:v for k,v in spec.items() if k not in ('collateral_mode','description')}))
    return dict(as_of=now(),assets=assets,alerts=alerts,stages=stages,cases=cases,
                summary=dict(market_value=total_market,recognized_value=recognized,allocated=allocated,
                             coverage=round(recognized/allocated*100) if allocated else 0,
                             customers=len({x['customer'] for x in assets}),warnings=len([x for x in alerts if x['level']!='正常'])),
                note='通过案例下拉框切换个人、个体经营与公司客户；看板只展示当前案例的数据，信用类案例明确显示无需押品。')

def credit_assets_overview():
    """Portfolio view of funded credit assets; servicing actions stay in post-loan."""
    import data_hub
    from datetime import date
    snapshot=data_hub.get_snapshot();as_of=date.fromisoformat(snapshot['as_of'])
    collateral={}
    for item in collateral_overview()['assets']:
        row=collateral.setdefault(item['project_id'],dict(recognized=0,allocated=0,count=0))
        row['recognized']+=item['recognized_value'];row['allocated']+=item['allocated'];row['count']+=1
    profiles={
        '陈禾':('经营主体','零售业','个体经营贷'),'远衡制造':('企业客户','制造业','小微经营贷'),
        '王磊':('经营主体','批发与零售业','小微经营贷'),
        '李静':('个人客户','个人消费','短期贷款')}
    assets=[]
    with w.db() as con:
        for project in snapshot['projects']:
            loan_link=next((x for x in project['links'] if x.get('route')=='loan'),None)
            if not loan_link or project.get('disbursed',0)<=0:continue
            loan_id=loan_link['id'];case=w.load(con,'postloan',loan_id) or {}
            paid_periods={int(x.get('period',0)) for x in case.get('payments',[]) if x.get('received_at','9999-12-31')<=snapshot['as_of']}
            unpaid_due=[x for x in case.get('schedule',[]) if int(x.get('period',0)) not in paid_periods and x.get('due_date','9999-12-31')<=snapshot['as_of']]
            oldest=min((date.fromisoformat(x['due_date']) for x in unpaid_due),default=None)
            dpd=max((as_of-oldest).days,0) if oldest and project.get('overdue',0)>0 else 0
            if project['stage']=='重组跟进':classification='次级'
            elif dpd==0:classification='正常'
            elif dpd<=30:classification='关注'
            elif dpd<=90:classification='次级'
            elif dpd<=180:classification='可疑'
            else:classification='损失'
            previous={'关注':'正常','次级':'关注','可疑':'次级','损失':'可疑'}.get(classification,'正常')
            customer_type,industry,default_product=profiles.get(project['customer'],('个人客户','个人消费','稳薪信用贷'))
            cover=collateral.get(project['id'],dict(recognized=0,allocated=0,count=0))
            product=case.get('product') or default_product
            application_link=next((x for x in project['links'] if x.get('route')=='loan-application'),None)
            evidence=('已结清，未偿本金为 0' if project['stage']=='已结清' else
                      f'最早逾期 {dpd} 天，逾期应收 {project.get("overdue",0):,.2f} 元' if dpd else
                      '当前无逾期应收，按还款计划正常履约')
            if project['stage']=='重组跟进':evidence='贷款已进入重组跟进，按重组风险归入次级'
            if project['stage']=='已结清':postloan_href=f'/app/loan-closure?loan_id={quote(loan_id)}'
            elif project['stage'] in ('逾期跟进','重组跟进'):postloan_href=f'/app/repayment-management?loan_id={quote(loan_id)}#pl10-followup'
            else:postloan_href=f'/app/repayment-management?loan_id={quote(loan_id)}#pl10-status'
            assets.append(dict(
                id=loan_id,project_id=project['id'],application=project['application'],customer=project['customer'],
                customer_type=customer_type,industry=industry,product=product,owner=project.get('owner','信贷经办人'),
                disbursed=project['disbursed'],outstanding=project['outstanding'],overdue=project['overdue'],
                stage=project['stage'],days_past_due=dpd,classification=classification,previous_class=previous,
                migration=f'{previous} → {classification}',evidence=evidence,
                collateral_count=cover['count'],collateral_value=cover['recognized'],collateral_coverage=round(cover['recognized']/project['outstanding']*100) if project['outstanding'] else 0,
                loan_href=loan_link['href'],application_href=application_link['href'] if application_link else '',
                postloan_href=postloan_href))
    class_names=['正常','关注','次级','可疑','损失']
    total_outstanding=sum(x['outstanding'] for x in assets)
    classes=[dict(name=name,count=sum(x['classification']==name for x in assets),
                  balance=sum(x['outstanding'] for x in assets if x['classification']==name),
                  ratio=round(sum(x['outstanding'] for x in assets if x['classification']==name)/total_outstanding*100,1) if total_outstanding else 0)
             for name in class_names]
    migrations=[]
    for previous in class_names:
        for current in class_names:
            matched=[x for x in assets if x['previous_class']==previous and x['classification']==current]
            if matched:migrations.append(dict(previous=previous,current=current,count=len(matched),balance=sum(x['outstanding'] for x in matched),direction='stable' if previous==current else 'down'))
    def concentration(field):
        rows=[]
        for label in sorted({x[field] for x in assets}):
            balance=sum(x['outstanding'] for x in assets if x[field]==label)
            rows.append(dict(label=label,count=sum(x[field]==label for x in assets),balance=balance,
                             ratio=round(balance/total_outstanding*100,1) if total_outstanding else 0))
        return sorted(rows,key=lambda x:x['balance'],reverse=True)
    nonperforming=sum(x['outstanding'] for x in assets if x['classification'] in ('次级','可疑','损失'))
    return dict(as_of=snapshot['as_of'],assets=assets,classes=classes,migrations=migrations,
                concentrations=dict(customer_type=concentration('customer_type'),product=concentration('product'),industry=concentration('industry')),
                summary=dict(asset_count=len(assets),active_count=sum(x['outstanding']>0 for x in assets),
                             disbursed=sum(x['disbursed'] for x in assets),outstanding=total_outstanding,
                             overdue=sum(x['overdue'] for x in assets),nonperforming=nonperforming,
                             nonperforming_ratio=round(nonperforming/total_outstanding*100,1) if total_outstanding else 0),
                note='仅汇总已实际放款的贷款；分类依据来自同一套还款计划、到账记录与贷后阶段。单笔催收、重组、核销和结清继续在贷后工作台办理。')

def project_overview():
    """Detailed project TODO board built from the same credit project graph."""
    import data_hub
    from datetime import date,timedelta
    snapshot=data_hub.get_snapshot();s=snapshot['state'];as_of=date.fromisoformat(snapshot['as_of'])
    projects=snapshot['projects'];project_by_id={p['id']:p for p in projects}
    stage_actions={
        '资料收集':('补齐申请材料并确认客户授权','完成材料完整性检查'),
        '资格初筛':('复核准入条件并提交贷中','确认产品与额度初步匹配'),
        '信用评估':('完成评分输入与风险解释','提交授信策略复核'),
        '待核对':('核对客户资料与系统数据','补齐差异项并确认数据版本'),
        '待放款':('核对合同及放款前提条件','确认放款指令与还款计划'),
        '正常还款':('完成本期贷后检查','核对还款、押品与风险信号'),
        '逾期跟进':('确认逾期原因并执行联系策略','复核承诺还款与处置建议'),
        '重组跟进':('跟踪重组协议与还款承诺','复核重组后风险分类'),
        '已结清':('完成结清资料归档','核对解押及账户关闭结果')}
    priority_by_stage={'逾期跟进':'紧急','重组跟进':'高','待放款':'高','信用评估':'高','待核对':'高'}
    tasks=[]
    types={'Loan Application':'loan-application','Credit Preloan Case':'credit-preloan-case','Loan':'loan','Lead':'lead'}
    for todo in s.get('todos',[]):
        rt=types.get(todo.get('reference_type'));rid=str(todo.get('reference_name') or '')
        project=next((p for p in projects if p['id']==todo.get('project_id') or p.get('application')==rid or any(x['id']==rid for x in p['links'])),None)
        if not project:continue
        status={'Open':'待处理','Working':'进行中','Pending Review':'待确认','Closed':'已完成','Completed':'已完成','Cancelled':'已完成'}.get(todo.get('status'),todo.get('status') or '待处理')
        ref=next((x for x in project['links'] if x['id']==rid),None)
        tasks.append(dict(id=todo.get('name') or 'TODO-'+uuid.uuid4().hex[:10].upper(),title=todo.get('description') or '项目跟进',
                          description='由业务条目建立的人工跟进任务，需要在截止日期前核对并处理。',status=status,
                          category='人工跟进',acceptance='完成核对并在关联业务条目中留下处理结果。',
                          priority={'High':'高','Medium':'中','Low':'低'}.get(todo.get('priority'),todo.get('priority') or '中'),
                          owner=todo.get('allocated_to') or todo.get('owner') or project['owner'],due_date=str(todo.get('date') or ''),
                          project_id=project['id'],project_customer=project['customer'],project_stage=project['stage'],project_amount=project['amount'],
                          href=(ref or {}).get('href') or project['progress_href'],source='人工待办',reference=rid,links=project['links']))
    for project in projects:
        current,next_action=stage_actions.get(project['stage'],('处理当前信贷阶段事项','确认下一步业务安排'))
        risk=project['stage'] in ('逾期跟进','重组跟进')
        definitions=[
            ('archive','完成项目建档与关联数据核对','确认申请、客户与项目编号已正确关联。','已完成','中',as_of-timedelta(days=5)),
            ('current',current,'结合当前业务记录完成本阶段处理，并在原始条目中留痕。','进行中',priority_by_stage.get(project['stage'],'中'),as_of+(timedelta(days=0) if risk else timedelta(days=2))),
            ('next',next_action,'当前阶段完成后继续执行，并核对上下游记录是否一致。','待处理','高' if risk else '中',as_of+timedelta(days=5))]
        for code,title,description,status,priority,due in definitions:
            ident='PT-'+hashlib.sha1(f'{project["id"]}:{code}'.encode()).hexdigest()[:10].upper()
            if any(t['project_id']==project['id'] and t['title']==title for t in tasks):continue
            tasks.append(dict(id=ident,title=title,description=description,status=status,priority=priority,owner=project['owner'],
                              category=('贷前准备' if project['stage'] in ('资料收集','资格初筛') else '贷中审查' if project['stage'] in ('信用评估','待核对','待放款') else '贷后管理'),
                              acceptance=('完成项目建档并确认关键编号关联一致。' if code=='archive' else '完成当前事项，更新处理结论并保证上下游记录一致。'),
                              due_date=due.isoformat(),project_id=project['id'],project_customer=project['customer'],
                              project_stage=project['stage'],project_amount=project['amount'],href=project['progress_href'],
                              source='项目流程',reference=project.get('application') or project['id'],links=project['links']))
    with w.db() as con:
        overrides={r[0]:json.loads(r[1]) for r in con.execute("SELECT id,payload FROM records WHERE kind='demo-project-task'")}
        created=[json.loads(r[0]) for r in con.execute("SELECT payload FROM records WHERE kind='demo-project-task-created' ORDER BY rowid")]
    tasks.extend(x for x in created if x.get('project_id') in project_by_id)
    tasks=[{**task,**overrides.get(task['id'],{})} for task in tasks]
    project_rows=[]
    phase_by_stage={'资料收集':0,'资格初筛':0,'信用评估':1,'待核对':1,'待放款':1,
                    '正常还款':2,'逾期跟进':2,'重组跟进':2,'已结清':2}
    route_groups=[
        ('客户与申请',{'lead','credit-preloan-case','customer','loan-application','application-snapshot'}),
        ('风险与授信',{'credit-score','policy-run','credit-decision','credit-facility','approval-opinion'}),
        ('合同与放款',{'contract-review','loan','loan-disbursement'}),
        ('还款与贷后',{'loan-repayment-schedule','loan-repayment','loan-interest-accrual','postloan-case','overdue-assessment','collection-strategy','loan-restructure','loan-closure-record'}),
        ('财务与经营',{'journal-entry','payment-entry','purchase-order','purchase-invoice','sales-order','sales-invoice','delivery-note'})]
    for project in projects:
        project_tasks=[t for t in tasks if t['project_id']==project['id']];completed=sum(t['status']=='已完成' for t in project_tasks)
        open_tasks=[t for t in project_tasks if t['status']!='已完成']
        priority_rank={'紧急':0,'高':1,'中':2,'低':3}
        open_tasks.sort(key=lambda x:(priority_rank.get(x.get('priority'),9),x.get('due_date') or '9999',x['id']))
        app=next((x for x in s.get('applications',[]) if x.get('name')==project.get('application')),{})
        product_code=app.get('product_name') or app.get('loan_product') or app.get('selected_product') or ''
        product=next((x.get('product_name') or x['name'] for x in s.get('products',[]) if x.get('name')==product_code),product_code or '待确认')
        phase_index=phase_by_stage.get(project['stage'],0)
        milestones=[]
        for index,name in enumerate(('贷前','贷中','贷后')):
            status='已完成' if index<phase_index or project['stage']=='已结清' else '当前阶段' if index==phase_index else '待开始'
            milestones.append(dict(name=name,status=status))
        groups=[]
        grouped=set()
        for label,routes in route_groups:
            items=[x for x in project['links'] if x['route'] in routes];grouped.update((x['route'],x['id']) for x in items)
            if items:groups.append(dict(label=label,count=len(items),links=items[:4]))
        other=[x for x in project['links'] if (x['route'],x['id']) not in grouped]
        if other:groups.append(dict(label='其他关联',count=len(other),links=other[:4]))
        risk=('高风险' if project['stage'] in ('逾期跟进','重组跟进') else '待核对' if project['stage']=='待核对' else '已结清' if project['stage']=='已结清' else '正常')
        project_rows.append(dict(id=project['id'],title=project.get('title') or project['customer'],customer=project['customer'],stage=project['stage'],owner=project['owner'],amount=project['amount'],
                                 task_count=len(project_tasks),open_count=len(project_tasks)-completed,progress=round(completed/len(project_tasks)*100) if project_tasks else 0,
                                 link_count=len(project['links']),href=project['progress_href'],links=project['links'],application=project.get('application',''),
                                 product=product,disbursed=project.get('disbursed',0),paid_principal=project.get('paid_principal',0),
                                 paid_interest=project.get('paid_interest',0),outstanding=project.get('outstanding',0),overdue=project.get('overdue',0),
                                 risk=risk,phase_index=phase_index,milestones=milestones,data_groups=groups,
                                 next_due=(open_tasks[0].get('due_date') if open_tasks else ''),current_focus=(open_tasks[0]['title'] if open_tasks else '当前项目暂无未完成待办'),
                                 task_summary={status:sum(t['status']==status for t in project_tasks) for status in ('待处理','进行中','待确认','已完成')}))
    status_order={'进行中':0,'待处理':1,'待确认':2,'已完成':3}
    tasks.sort(key=lambda x:(status_order.get(x['status'],9),x.get('due_date') or '9999',x['id']))
    return dict(as_of=snapshot['as_of'],projects=project_rows,tasks=tasks,employees=employees(),
                summary=dict(projects=len(project_rows),tasks=len(tasks),open=sum(t['status']!='已完成' for t in tasks),
                             overdue=sum(t['status']!='已完成' and t.get('due_date') and t['due_date']<snapshot['as_of'] for t in tasks),
                             high=sum(t['status']!='已完成' and t['priority'] in ('紧急','高') for t in tasks),completed=sum(t['status']=='已完成' for t in tasks)),
                note='TODO 与信贷项目、负责人、当前阶段和原始业务条目使用同一项目编号关联。')

def create_project(body, actor=None):
    """Create a new pre-loan project and its first traceable customer case."""
    actor=actor or user();project_name=str(body.get('project_name') or '').strip();customer=str(body.get('customer') or '').strip()
    owner=str(body.get('owner') or '').strip();segment=str(body.get('customer_type') or '').strip();purpose=str(body.get('purpose') or '').strip()
    if not project_name:raise ValueError('请填写项目名称')
    if not customer:raise ValueError('请填写客户名称')
    if owner not in {x['name'] for x in employees()}:raise ValueError('负责人必须从已录入员工中选择')
    if segment not in ('salaried','business'):raise ValueError('请选择有效客户类型')
    if not purpose:raise ValueError('请选择融资用途')
    try:amount=float(body.get('amount') or 0);months=int(float(body.get('months') or 0))
    except (TypeError,ValueError):raise ValueError('申请金额和期限必须为数字')
    if amount<=0:raise ValueError('申请金额必须大于0')
    if months<=0 or months>360:raise ValueError('期限必须在1至360个月之间')
    product=str(body.get('product') or '').strip();product_rows=loan_product_overview()['products'];valid_products={x['code'] for x in product_rows}
    if product and product not in valid_products:raise ValueError('请选择有效信贷产品')
    stamp=datetime.now(ZoneInfo('Asia/Singapore')).strftime('%Y%m%d');suffix=uuid.uuid4().hex[:6].upper()
    project_id=f'PRJ-NEW-{stamp}-{suffix}';case_id=f'CASE-NEW-{stamp}-{suffix}';lead_id=f'LEAD-NEW-{stamp}-{suffix}'
    created=now();s=state()
    if product and not any(x.get('name')==product for x in s.setdefault('products',[])):
        product_row=next(x for x in product_rows if x['code']==product)
        s['products'].append(dict(name=product,product_name=product_row['name'],annual_rate=product_row['rate'],status='Enabled',owner=owner,modified=created,data_source='产品规则同步'))
    docs=s.setdefault('genericDocuments',[])
    docs.extend([dict(kind='project',name=project_id,title=project_name,project_id=project_id,status='Open',customer=customer,owner=owner,data_source='产品助手创建'),
                 dict(kind='customer',name='CUSTOMER-'+suffix,title=customer,customer_name=customer,project_id=project_id,status='Active',data_source='产品助手创建')])
    s.setdefault('leads',[]).append(dict(name=lead_id,lead_name=customer,customer_name=customer,status='已登记',source='产品助手',
        need=purpose,expected_amount=amount,owner=owner,project_id=project_id,modified=created,data_source='产品助手创建'))
    s.setdefault('cases',[]).append(dict(name=case_id,project_name=project_name,customer_name=customer,phone='',customer_segment=segment,
        purpose=purpose,annual_income=0,monthly_debt=0,work_years=0,credit_years=0,prior_default=0,loan_amount=amount,
        repayment_periods=months,consent=False,stage='资料收集',lead=lead_id,selected_product=product,materials=[],recommendations=[],
        project_id=project_id,customer_id='CUSTOMER-'+suffix,demo_only=True,data_source='产品助手创建',owner=owner,created_at=created))
    from persistence import StateStore
    StateStore().put(s)
    audit('新建信贷项目',actor,project_id,f'{project_name}；客户：{customer}；金额：{amount:g}；期限：{months}个月；负责人：{owner}',module='项目')
    overview=project_overview();project=next((x for x in overview['projects'] if x['id']==project_id),None)
    if not project:raise ValueError('项目已保存，但看板同步失败，请刷新后重试')
    return dict(project=project,case_id=case_id,lead_id=lead_id,overview=overview)

def sales_workspace_overview():
    """Marketing pipeline assembled from the existing lead-to-loan records."""
    s=state();portfolio=project_overview();as_of=portfolio['as_of'];products=loan_product_overview()['products']
    product_names={x['code']:x['name'] for x in products};stage_names=['线索登记','需求确认','产品匹配','申请进件','授信通过','成功放款']
    rank={name:index for index,name in enumerate(stage_names)};items={}
    def entry(name):
        return items.setdefault(name,dict(customer=name,lead=None,case=None,application=None,project=None))
    for lead in s.get('leads',[]):
        customer=str(lead.get('lead_name') or lead.get('customer_name') or '').strip()
        if customer:
            row=entry(customer)
            if not row['lead'] or str(lead.get('modified',''))>=str(row['lead'].get('modified','')):row['lead']=lead
    for case in s.get('cases',[]):
        customer=str(case.get('customer_name') or case.get('lead_name') or '').strip()
        if customer:entry(customer)['case']=case
    for app in s.get('applications',[]):
        customer=str(app.get('applicant') or app.get('customer_name') or '').strip()
        if customer:
            row=entry(customer);current=row['application']
            if not current or str(app.get('modified',''))>=str(current.get('modified','')):row['application']=app
    project_stage_rank={'资料收集':1,'资格初筛':2,'待核对':3,'信用评估':3,'待放款':4,'正常还款':5,'逾期跟进':5,'重组跟进':5,'已结清':5}
    for project in portfolio['projects']:
        customer=project['customer'];row=entry(customer);current=row['project']
        if not current or project_stage_rank.get(project['stage'],0)>project_stage_rank.get(current['stage'],0):row['project']=project
    opportunities=[]
    for customer,row in items.items():
        lead=row['lead'] or {};case=row['case'] or {};app=row['application'] or {};project=row['project'] or {}
        if project.get('disbursed',0)>0:stage='成功放款'
        elif project.get('stage')=='待放款' or app.get('status')=='Approved':stage='授信通过'
        elif app:stage='申请进件'
        elif case.get('stage') in ('资格初筛','产品推荐','已交接'):stage='产品匹配'
        elif case or lead.get('need'):stage='需求确认'
        else:stage='线索登记'
        product_code=app.get('loan_product') or app.get('selected_product') or case.get('selected_product') or ''
        product=product_names.get(product_code) or (project.get('product') if project.get('product')!='待确认' else '') or '待匹配'
        source=lead.get('source') or '存量客户';source='存量客户' if source=='关联演示' else source
        owner=project.get('owner') or app.get('owner') or case.get('owner') or lead.get('owner') or '待分配'
        owner='演示管理员' if owner=='Administrator' else owner
        amount=float(project.get('amount') or app.get('loan_amount') or case.get('loan_amount') or lead.get('expected_amount') or 0)
        purpose=app.get('purpose') or case.get('purpose') or lead.get('need') or '待确认'
        lead_href=f'/app/lead/{quote(lead["name"])}' if lead.get('name') else ''
        case_href=f'/app/credit-preloan-case/{quote(case["name"])}' if case.get('name') else ''
        app_href=f'/app/loan-application/{quote(app["name"])}' if app.get('name') else ''
        href=project.get('href') or app_href or case_href or lead_href
        next_actions={'线索登记':'联系客户并确认融资需求','需求确认':'补充需求信息并完成产品初选','产品匹配':'确认意向产品并准备进件',
                      '申请进件':'跟进资料与风险评估','授信通过':'确认合同与放款条件','成功放款':'完成营销转化归档'}
        next_due=project.get('next_due') or lead.get('next_followup') or as_of
        links=[]
        for label,route_name,obj in [('营销线索','lead',lead),('贷前案例','credit-preloan-case',case),('贷款申请','loan-application',app)]:
            if obj.get('name'):links.append(dict(label=label,id=obj['name'],href=f'/app/{route_name}/{quote(obj["name"])}'))
        if project.get('id'):links.append(dict(label='信贷项目',id=project['id'],href='/app/projects?project='+quote(project['id'])))
        opportunities.append(dict(id=(app.get('name') or case.get('name') or lead.get('name') or project.get('id')),customer=customer,
                                  source=source,product=product,product_code=product_code,purpose=purpose,amount=amount,stage=stage,
                                  stage_rank=rank[stage],probability=[15,30,45,65,85,100][rank[stage]],owner=owner,
                                  last_contact=str(lead.get('modified') or app.get('modified') or as_of)[:10],next_due=str(next_due)[:10],
                                  next_action=next_actions[stage],href=href,project_id=project.get('id') or app.get('project_id') or case.get('project_id') or '',
                                  risk=project.get('risk') or '正常',links=links,disbursed=float(project.get('disbursed') or 0)))
    opportunities.sort(key=lambda x:(x['stage_rank']==5,x['next_due'],x['customer']))
    funnel=[dict(name=name,count=sum(x['stage_rank']>=index for x in opportunities),exact=sum(x['stage_rank']==index for x in opportunities)) for index,name in enumerate(stage_names)]
    channels=[]
    for source in sorted({x['source'] for x in opportunities}):
        rows_for_source=[x for x in opportunities if x['source']==source];funded=[x for x in rows_for_source if x['stage']=='成功放款']
        channels.append(dict(name=source,leads=len(rows_for_source),applications=sum(x['stage_rank']>=3 for x in rows_for_source),
                             funded=len(funded),conversion=round(len(funded)/len(rows_for_source)*100,1),amount=sum(x['disbursed'] for x in funded)))
    product_performance=[]
    for product in products:
        rows_for_product=[x for x in opportunities if x['product_code']==product['code'] or x['product']==product['name']]
        product_performance.append(dict(code=product['code'],name=product['name'],matched=len(rows_for_product),
                                        applications=sum(x['stage_rank']>=3 for x in rows_for_product),
                                        approvals=sum(x['stage_rank']>=4 for x in rows_for_product),
                                        funded=sum(x['stage_rank']>=5 for x in rows_for_product),
                                        amount=sum(x['disbursed'] for x in rows_for_product),href=product['href']))
    managers=[]
    for owner in sorted({x['owner'] for x in opportunities}):
        rows_for_owner=[x for x in opportunities if x['owner']==owner]
        managers.append(dict(name=owner,customers=len(rows_for_owner),active=sum(x['stage_rank']<5 for x in rows_for_owner),
                             applications=sum(x['stage_rank']>=3 for x in rows_for_owner),funded=sum(x['stage_rank']>=5 for x in rows_for_owner),
                             amount=sum(x['disbursed'] for x in rows_for_owner)))
    funded=[x for x in opportunities if x['stage']=='成功放款'];active=[x for x in opportunities if x['stage']!='成功放款']
    return dict(as_of=as_of,stage_names=stage_names,opportunities=opportunities,funnel=funnel,channels=channels,
                product_performance=product_performance,managers=managers,employees=employees(),
                followups=active[:8],summary=dict(customers=len(opportunities),active=len(active),applications=sum(x['stage_rank']>=3 for x in opportunities),
                conversion=round(len(funded)/len(opportunities)*100,1) if opportunities else 0,
                expected_amount=sum(x['amount'] for x in active),funded_amount=sum(x['disbursed'] for x in funded)),
                note='由现有营销线索、贷前案例、贷款申请、信贷项目和放款记录关联生成。')

def loan_product_overview():
    """Product shelf and eligibility rules, separated from loan and project operations."""
    s=state();projects=project_overview();product_rows=[]
    rules=s.get('productRules',[]) or [dict(code=x['code'],name=x['name'],segments=[x['segment']],purposes=x['purposes'],
        min_income=x['income'],min_amount=x['amount'][0],max_amount=x['amount'][1],min_months=x['months'][0],max_months=x['months'][1],
        max_dti=x['dti'],min_work_years=x['work'],min_credit_years=x['credit'][0],max_credit_years=x['credit'][1],
        max_defaults=x['defaults'],rate=x['rate']) for x in w.RULES]
    definitions={x.get('name'):x for x in s.get('products',[])}
    positioning={
        'DEMO-SALARY':('主力产品','稳定受薪客群的标准信用贷款','身份证明、收入证明、工资流水、征信授权'),
        'DEMO-PRIME':('优质客群','面向收入和信用记录较优客户的低利率产品','身份证明、高收入证明、工资流水、征信授权'),
        'DEMO-START':('新客培育','为信用历史较短的新客户提供小额起步额度','身份证明、基础收入材料、征信授权'),
        'DEMO-BIZ':('经营融资','支持个体工商户与小微企业经营周转','经营主体材料、经营流水、采购或用途凭证、征信授权'),
        'DEMO-FLEX':('灵活周转','小额短期消费与临时资金需求','身份证明、基础收入材料、用途说明、征信授权')}
    for rule in rules:
        code=rule['code'];name=rule['name'];definition=definitions.get(code,{})
        apps=[x for x in s.get('applications',[]) if (x.get('loan_product') or x.get('selected_product'))==code]
        linked_projects=[x for x in projects['projects'] if x.get('product')==name]
        funded=[x for x in linked_projects if x.get('disbursed',0)>0]
        default_label,default_summary,default_materials=positioning.get(code,('标准产品','面向符合准入条件的信贷客户','身份证明、收入与用途材料、征信授权'))
        label=rule.get('positioning') or default_label;summary=rule.get('summary') or default_summary
        materials=rule.get('required_materials') or default_materials
        if isinstance(materials,str):materials=materials.split('、')
        product_rows.append(dict(
            code=code,name=name,status='已启用',positioning=label,summary=summary,
            customer_type='小微经营客户' if 'business' in rule.get('segments',[]) else '个人受薪客户',
            segments=rule.get('segments',[]),purposes=rule.get('purposes',[]),
            min_amount=rule.get('min_amount',0),max_amount=rule.get('max_amount',0),
            min_months=rule.get('min_months',0),max_months=rule.get('max_months',0),rate=rule.get('rate') or definition.get('annual_rate',0),
            min_income=rule.get('min_income',0),max_dti=rule.get('max_dti',0),min_work_years=rule.get('min_work_years',0),
            min_credit_years=rule.get('min_credit_years',0),max_credit_years=rule.get('max_credit_years'),max_defaults=rule.get('max_defaults',0),
            required_materials=materials,application_count=len(apps),project_count=len(linked_projects),funded_count=len(funded),
            disbursed=sum(x.get('disbursed',0) for x in linked_projects),outstanding=sum(x.get('outstanding',0) for x in linked_projects),
            customers=[dict(name=x.get('applicant') or x.get('customer_name') or x['name'],application=x['name'],
                            amount=x.get('loan_amount',0),months=x.get('repayment_periods',0),status=x.get('status','待处理'),
                            href=f'/app/loan-application/{quote(x["name"])}') for x in apps[:6]],
            href=f'/app/loan-product/{quote(code)}'))
    total_apps=sum(x['application_count'] for x in product_rows);total_disbursed=sum(x['disbursed'] for x in product_rows)
    match_customers=[];seen_customers=set()
    for index,app in enumerate(s.get('applications',[]),1):
        customer=str(app.get('applicant') or app.get('customer_name') or '').strip()
        if not customer or customer in seen_customers:continue
        seen_customers.add(customer)
        segment=app.get('customer_segment')
        if segment not in ('salaried','business'):
            linked_rule=next((x for x in rules if x.get('code')==(app.get('loan_product') or app.get('selected_product'))),{})
            segment=(linked_rule.get('segments') or ['salaried'])[0]
        phone=str(app.get('phone') or '').strip()
        if not phone:phone=f'1390000{2000+index:04d}'[-11:]
        profile=dict(customer_name=customer,phone=phone,customer_segment=segment,
                     purpose=app.get('purpose') or ('经营周转' if segment=='business' else '消费'),
                     annual_income=app.get('annual_income') or 0,monthly_debt=app.get('monthly_debt') or 0,
                     work_years=app.get('work_years') or 0,credit_years=app.get('credit_years') or 0,
                     prior_default=app.get('prior_default') or 0,loan_amount=app.get('loan_amount') or 0,
                     repayment_periods=app.get('repayment_periods') or 0,
                     consent=bool(app.get('consent') or app.get('information_consent')))
        match_customers.append(dict(application=app['name'],customer=customer,project_id=app.get('project_id') or '',
                                    segment=segment,segment_label='小微经营客户' if segment=='business' else '个人受薪客户',
                                    purpose=profile['purpose'],amount=profile['loan_amount'],months=profile['repayment_periods'],
                                    annual_income=profile['annual_income'],monthly_debt=profile['monthly_debt'],
                                    current_product=app.get('loan_product') or app.get('selected_product') or '',
                                    application_status=app.get('status') or '待处理',profile=profile,
                                    href=f'/app/loan-application/{quote(app["name"])}'))
    return dict(as_of=projects['as_of'],products=product_rows,match_customers=match_customers,
                summary=dict(enabled=len(product_rows),personal=sum('salaried' in x['segments'] for x in product_rows),
                             business=sum('business' in x['segments'] for x in product_rows),applications=total_apps,
                             disbursed=total_disbursed,rate_min=min((x['rate'] for x in product_rows),default=0),
                             rate_max=max((x['rate'] for x in product_rows),default=0)),
                note='产品页仅维护产品定位与准入规则；客户办理进度在项目和贷前、贷中、贷后工作台处理。')

def support_overview():
    """Credit customer-service tickets linked to the existing project graph."""
    projects=project_overview();project_by_id={p['id']:p for p in projects['projects']}
    categories=['申请进度咨询','资料补充与修改','授信额度与利率咨询','合同及放款问题','还款计划查询',
                '到账核对','逾期与催收异议','押品解押申请','费用争议','投诉与申诉']
    statuses=['待分配','处理中','等待客户','内部协同','待确认','已解决','已关闭']
    specs=[
        ('CS-2026-1020-001','PRJ-DEMO-2026-0003','申请进度咨询','信用评估完成后，下一步需要做什么？','电话','高','处理中','信贷经办人','授信运营组','今天 15:30','即将超时','客户询问当前信用评估进度及后续授信流程。','客户已经提交补充资料，希望确认下一步办理安排。','关注'),
        ('CS-2026-1020-002','PRJ-DEMO-2026-0004','合同及放款问题','电子合同签署后仍显示待放款','在线客服','中','内部协同','信贷经办人','放款运营组','今天 17:00','正常','合同已经签署，需由运营复核放款前提条件。','客户反馈电子合同已签署，但页面状态尚未更新。','正常'),
        ('CS-2026-1020-003','PRJ-DEMO-2026-0005','到账核对','本期还款已转账，系统仍显示待还','在线客服','高','待确认','财务经办人','账务核对组','今天 14:20','即将超时','到账流水与还款计划需要人工匹配，确认后回复客户。','客户提供了银行转账时间，请核对本期还款是否到账。','关注'),
        ('CS-2026-1020-004','PRJ-DEMO-2026-0006','逾期与催收异议','对逾期金额和催收联系提出异议','投诉热线','紧急','处理中','信贷经办人','投诉处理组','今天 10:30','已超时','当前项目存在逾期，应先核对计划、到账和催收记录，再统一回复。','客户认为部分金额已经偿还，并对近期催收频次提出异议。','负面'),
        ('CS-2026-1020-005','PRJ-DEMO-2026-0007','还款计划查询','重组后还款计划何时生效','电话','高','内部协同','信贷经办人','贷后协同组','明天 10:00','正常','重组方案正在跟进，需要贷后确认新计划生效时间。','客户希望收到重组后的期次和金额明细。','正常'),
        ('CS-2026-1020-006','PRJ-DEMO-2026-0008','押品解押申请','贷款已结清，申请出具结清证明','在线客服','中','已解决','信贷经办人','结清服务组','已完成','已完成','贷款已结清，结清资料和后续解押指引已发送。','客户申请结清证明并咨询后续材料。','正面'),
        ('CS-2026-1020-007','PRJ-DEMO-2026-0009','还款计划查询','经营贷下一期应还金额确认','微信客服','中','等待客户','信贷经办人','客户服务组','后天 16:00','正常','已核对还款计划，等待客户确认是否需要发送完整明细。','陈禾希望确认下一期本金、利息和扣款日期。','正常'),
        ('CS-2026-1020-008','PRJ-DEMO-2026-0010','授信额度与利率咨询','企业客户咨询额度调整条件','客户经理转办','中','待分配','','企业服务组','明天 15:00','正常','远衡制造咨询追加采购订单后是否可以申请额度调整。','需结合经营数据、押品覆盖和履约情况说明申请条件。','正常'),
        ('CS-2026-1020-009','PRJ-DEMO-2026-0001','资料补充与修改','申请材料上传后仍提示不完整','在线客服','高','处理中','信贷经办人','资料审核组','今天 11:00','已超时','客户已补充身份与收入材料，需要核对资料完整性及识别结果。','请确认新上传材料是否进入当前申请，并告知仍需补充的项目。','负面')]
    tickets=[]
    with w.db() as con:
        overrides={r[0]:json.loads(r[1]) for r in con.execute("SELECT id,payload FROM records WHERE kind='demo-support-ticket'")}
        created=[json.loads(r[0]) for r in con.execute("SELECT payload FROM records WHERE kind='demo-support-ticket-created' ORDER BY rowid DESC")]
    for ident,project_id,category,subject,channel,priority,status,owner,team,sla_due,sla_state,summary,description,sentiment in specs:
        project=project_by_id.get(project_id)
        if not project:continue
        conversation=[
            dict(type='客户消息',operator=project['customer'],time='2026-10-20 09:18',text=description),
            dict(type='系统记录',operator='客户支持',time='2026-10-20 09:19',text=f'已关联信贷项目 {project_id}，当前阶段为“{project["stage"]}”。')]
        ticket=dict(id=ident,project_id=project_id,customer=project['customer'],project_stage=project['stage'],product=project['product'],
                    project_href=project['href'],links=project['links'],outstanding=project['outstanding'],overdue=project['overdue'],risk=project['risk'],
                    category=category,subject=subject,channel=channel,priority=priority,status=status,owner=owner,team=team,
                    sla_due=sla_due,sla_state=sla_state,summary=summary,description=description,sentiment=sentiment,
                    created_at='2026-10-20 09:18',updated_at='2026-10-20 09:19',conversation=conversation,
                    knowledge=['申请状态与放款条件说明','还款到账核对指引'] if category in ('申请进度咨询','合同及放款问题','到账核对') else ['逾期金额复核规范','客户异议处理话术'] if category in ('逾期与催收异议','费用争议') else ['还款计划查询说明','结清与解押办理指引'])
        tickets.append({**ticket,**overrides.get(ident,{})})
    for ticket in created:
        project=project_by_id.get(ticket.get('project_id'))
        if project:tickets.append({**ticket,**overrides.get(ticket['id'],{})})
    status_rank={name:i for i,name in enumerate(statuses)};priority_rank={'紧急':0,'高':1,'中':2,'低':3}
    tickets.sort(key=lambda x:(x['status'] in ('已解决','已关闭'),priority_rank.get(x['priority'],9),status_rank.get(x['status'],9),x['id']))
    open_tickets=[x for x in tickets if x['status'] not in ('已解决','已关闭')]
    queues=[
        dict(key='open',label='全部待处理',count=len(open_tickets)),
        dict(key='mine',label='我的工单',count=sum(x.get('owner')=='信贷经办人' and x in open_tickets for x in tickets)),
        dict(key='unassigned',label='待分配',count=sum(not x.get('owner') and x in open_tickets for x in tickets)),
        dict(key='urgent',label='紧急工单',count=sum(x.get('priority')=='紧急' and x in open_tickets for x in tickets)),
        dict(key='sla',label='即将 / 已超时',count=sum(x.get('sla_state') in ('即将超时','已超时') and x in open_tickets for x in tickets)),
        dict(key='waiting',label='等待客户',count=sum(x.get('status')=='等待客户' for x in tickets)),
        dict(key='resolved',label='已解决',count=sum(x.get('status') in ('已解决','已关闭') for x in tickets))]
    ticket_map={x['id']:x for x in tickets}
    complaint_specs=[
        ('CS-2026-1020-004','逾期金额与催收联系频次存在异议','正式投诉','处理中','2026-10-20 09:18'),
        ('CS-2026-1020-009','补充材料后系统仍提示资料不完整','服务申诉','处理中','2026-10-20 10:06'),
        ('CS-2026-1020-005','重组还款计划生效时间未明确','升级反馈','内部协同','2026-10-19 16:42')]
    complaints=[]
    for ticket_id,reason,level,progress,submitted_at in complaint_specs:
        ticket=ticket_map.get(ticket_id)
        if ticket:complaints.append(dict(ticket_id=ticket_id,customer=ticket['customer'],project_id=ticket['project_id'],
                                         category=ticket['category'],reason=reason,level=level,status=progress,
                                         owner=ticket.get('owner') or '待分配',submitted_at=submitted_at,sla_state=ticket['sla_state']))
    service_dashboard=dict(
        total_reviews=28,satisfied_reviews=27,satisfaction_rate=96.4,complaint_count=len(complaints),
        resolved_complaints=sum(x['status'] in ('已解决','已关闭') for x in complaints),average_resolution='5.6 小时',
        ratings=[dict(score=5,count=22),dict(score=4,count=5),dict(score=3,count=0),dict(score=2,count=0),dict(score=1,count=1)],
        trend=[dict(label='10/16',rate=94.1,reviews=5,complaints=1),dict(label='10/17',rate=96.0,reviews=5,complaints=0),
               dict(label='10/18',rate=100,reviews=6,complaints=0),dict(label='10/19',rate=95.0,reviews=6,complaints=1),
               dict(label='10/20',rate=96.4,reviews=6,complaints=1)],
        complaints=complaints,note='满意度按已评价工单统计；投诉清单来自投诉热线、服务申诉和升级反馈记录。')
    return dict(as_of=now(),tickets=tickets,projects=projects['projects'],employees=employees(),categories=categories,statuses=statuses,queues=queues,
                summary=dict(open=len(open_tickets),urgent=sum(x['priority']=='紧急' for x in open_tickets),
                             sla_risk=sum(x['sla_state'] in ('即将超时','已超时') for x in open_tickets),
                             waiting=sum(x['status']=='等待客户' for x in tickets),resolved=sum(x['status'] in ('已解决','已关闭') for x in tickets),
                             first_response='6 分钟',satisfaction='96.4%'),service_dashboard=service_dashboard,
                note='工单与现有信贷项目、贷款余额、还款记录和风险阶段实时关联。')

def handle_get(path,query,actor):
    if path=='session':return dict(user=actor,employees=employees(),demo=True)
    if path=='record':
        route=query.get('route',[''])[0];ident=query.get('id',[''])[0]
        return dict(meta=metadata(route,ident),tags=project_tags(route,ident),employees=employees())
    if path=='logs':return dict(records=logs(query.get('ref',[''])[0]))
    if path=='modules':return dict(modules=modules())
    if path=='procurement-live':return procurement_live()
    if path=='collateral-overview':return collateral_overview()
    if path=='credit-assets-overview':return credit_assets_overview()
    if path=='project-overview':return project_overview()
    if path=='sales-workspace-overview':return sales_workspace_overview()
    if path=='loan-product-overview':return loan_product_overview()
    if path=='support-overview':return support_overview()
    if path=='followed':
        s=state();out=[]
        with w.db() as con:stored=con.execute("SELECT id,payload FROM records WHERE kind='demo-meta'").fetchall()
        for ref,payload in stored:
            d=json.loads(payload);route,_,ident=ref.partition(':');row=find(s,route,ident)
            if row and actor['id'] in d.get('followed_by',[]):
                domains=[]
                if route in ('loan','loan-application','credit-decision','credit-preloan-case','loan-product','loan-repayment','loan-interest-accrual','loan-restructure','loan-write-off'):domains.append('loans')
                if route in ('loan','loan-repayment','loan-interest-accrual','journal-entry','payment-entry','sales-invoice','purchase-invoice'):domains.append('accounting')
                if route in ('supplier','purchase-order','purchase-invoice') or row.get('purchase_order') or row.get('purchase_invoice'):domains.append('buying')
                if route in ('customer','sales-order','sales-invoice','delivery-note') or row.get('sales_order') or row.get('sales_invoice'):domains.append('selling')
                if route in ('lead','customer') or str(row.get('project_id','')).startswith('CRM-'):domains.append('crm')
                out.append(dict(route=route,id=ident,title=row.get('title') or row.get('applicant') or row.get('customer_name') or ident,project_id=row.get('project_id',''),domains=domains,href=f'/app/{route}/{quote(ident)}'))
        return dict(records=out)
    if path=='configuration':return dict(templates=settings('templates',[]),fields=settings('fields',[]),relations=settings('relations',[]),employees=employees(),permissions=settings('permissions',{'user':True}))
    if path=='console':
        admin(actor)
        with w.db() as con:
            counts=dict(con.execute('SELECT kind,COUNT(*) FROM records GROUP BY kind').fetchall())
        all_logs=logs();calls=[r for r in all_logs if any(x in r.get('action','') for x in ('模型','评分','评估','助手','分析'))]
        return dict(as_of=now(),uptime_seconds=int(time.time()-STARTED),records=sum(counts.values()),counts=counts,
                    model_calls=len([r for r in all_logs if r.get('action') in ('模型调用','运行信用风险评估','预览信用评分','运行产品匹配分析')]),business_runs=len(calls),operations=len(all_logs),failed=len([r for r in all_logs if r['result']=='失败']),recent=all_logs[:12],note='当前本地数据库记录；操作指标统计最近500条，进程在线时长重启后重新计算。')
    if path=='usage-analysis':return usage_analysis(actor)
    if path=='system-settings':return system_settings(actor)
    if path in ('overview','finance','graph','analytics','entity'):
        import data_hub
        return data_hub.query(path,query,actor)
    raise ValueError('功能接口不存在')

def handle_post(path,body,actor):
    if not isinstance(body,dict):raise ValueError('请求格式无效')
    if path=='session':
        chosen=next((x for x in employees() if x['id']==body.get('employee')),None)
        if not chosen:raise ValueError('请选择已录入员工')
        token=secrets.token_urlsafe(32);SESSIONS[token]=chosen['id']
        with w.db() as con:w.save(con,'demo-session',hashlib.sha256(token.encode()).hexdigest(),{'employee':chosen['id']})
        audit('切换演示身份',chosen,detail='演示角色切换，不是生产登录')
        return dict(user=chosen,session_token=token)
    if path=='sales-lead':
        s=state();customer=str(body.get('customer','')).strip();phone=str(body.get('phone','')).strip();source=str(body.get('source','')).strip()
        need=str(body.get('need','')).strip();owner=str(body.get('owner','')).strip();next_followup=str(body.get('next_followup','')).strip()
        if not customer or not need:raise ValueError('请填写客户名称和融资需求')
        if phone and (len(phone)!=11 or not phone.isdigit()):raise ValueError('联系电话必须为11位手机号')
        if source not in ('网点到访','客户转介','线上咨询','电话咨询','合作渠道'):raise ValueError('请选择有效线索来源')
        employee_names={x['name'] for x in employees()}
        if owner not in employee_names:raise ValueError('负责人必须从已录入员工中选择')
        try:expected_amount=float(body.get('expected_amount') or 0)
        except (TypeError,ValueError):raise ValueError('预计融资金额必须为数字')
        if expected_amount<0:raise ValueError('预计融资金额不能小于0')
        ident='LEAD-SALES-'+datetime.now(ZoneInfo('Asia/Singapore')).strftime('%Y%m%d')+'-'+uuid.uuid4().hex[:6].upper()
        lead=dict(name=ident,lead_name=customer,phone=phone,source=source,need=need,expected_amount=expected_amount,
                  owner=owner,next_followup=next_followup or now()[:10],status='已登记',modified=now())
        s.setdefault('leads',[]).append(lead)
        from persistence import StateStore
        StateStore().put(s);audit('新增营销线索',actor,ident,f'{customer}；{source}；预计融资金额：{expected_amount:g}',module='销售')
        return dict(lead=lead,overview=sales_workspace_overview())
    if path=='collateral-stage':
        stage=str(body.get('stage',''));asset_id=str(body.get('asset',''))
        valid_stages={'admission':'准入核验','valuation':'价值评估','registration':'登记设立',
                      'custody':'监管入库','monitoring':'贷后监测','release':'解押处置'}
        result=str(body.get('result','')).strip();note=str(body.get('note','')).strip()
        if stage not in valid_stages:raise ValueError('押品阶段不存在')
        asset=next((x for x in collateral_overview()['assets'] if x['id']==asset_id),None)
        if not asset:raise ValueError('押品记录不存在')
        allowed={'准入通过','准入退回','估值确认','提交复核','重新评估','登记完成','登记补正',
                 '监管正常','异常出库','监测正常','预警解除','持续监测','暂缓解押','发起解押','转入处置'}
        if result not in allowed:raise ValueError('请选择有效处理结果')
        if len(note)>500:raise ValueError('处理说明不能超过500字')
        item=dict(stage=stage,stage_name=valid_stages[stage],asset=asset_id,asset_name=asset['name'],
                  status=result,note=note,date=str(body.get('date') or now()[:10]),operator=actor['name'],updated_at=now())
        with w.LOCK,w.db() as con:w.save(con,'demo-collateral-action',f'{stage}:{asset_id}',item)
        audit('办理押品'+valid_stages[stage],actor,asset_id,
              f"处理结果：{result}；处理说明：{note or '无'}",module='押品管理')
        return dict(action=item,overview=collateral_overview())
    if path=='collateral-create':
        project_id=str(body.get('project_id','')).strip()
        case=next((x for x in collateral_overview()['cases'] if x['id']==project_id),None)
        if not case:raise ValueError('请选择有效的信贷案例')
        required={'name':'押品名称','type':'押品类型','category':'押品类别','location':'存放地点或坐落','quantity':'数量',
                  'registration':'登记信息','custodian':'监管方式','owner':'负责人'}
        values={key:str(body.get(key,'')).strip() for key in required}
        missing=[label for key,label in required.items() if not values[key]]
        if missing:raise ValueError('请补充：'+'、'.join(missing))
        try:
            market_value=float(body.get('market_value',0));recognized_value=float(body.get('recognized_value',0));allocated=float(body.get('allocated',0))
        except (TypeError,ValueError):raise ValueError('估值与担保债权必须为数字')
        if min(market_value,recognized_value,allocated)<=0:raise ValueError('市场价值、认定价值和担保债权必须大于0')
        if recognized_value>market_value:raise ValueError('认定价值不能高于市场价值')
        date=str(body.get('date') or now()[:10]);next_review=str(body.get('next_review') or date)
        asset_id='COL-NEW-'+datetime.now(ZoneInfo('Asia/Singapore')).strftime('%Y%m%d')+'-'+uuid.uuid4().hex[:5].upper()
        links=[dict(route='loan-application',id=case['application'],title=case['title'].replace('押品案例','申请'),href=case['application_href']),
               dict(route='loan',id=case['loan_id'],title=case['customer']+'关联贷款',href=case['loan_href'])]
        asset=dict(id=asset_id,name=values['name'],customer=case['customer'],type=values['type'],category=values['category'],
                   location=values['location'],quantity=values['quantity'],market_value=market_value,
                   recognized_value=recognized_value,allocated=allocated,change=0,
                   coverage=round(recognized_value/allocated*100),status='贷后监测',risk='正常',
                   last_valuation=date,next_review=next_review,custodian=values['custodian'],
                   registration=values['registration'],owner=values['owner'],project_id=project_id,links=links)
        completed={'admission':'准入通过','valuation':'估值确认','registration':'登记完成','custody':'监管正常'}
        with w.LOCK,w.db() as con:
            w.save(con,'demo-collateral-created',asset_id,asset)
            for stage,status in completed.items():
                w.save(con,'demo-collateral-action',f'{stage}:{asset_id}',dict(
                    stage=stage,asset=asset_id,asset_name=asset['name'],status=status,
                    note='通过新增押品向导完成',date=date,operator=actor['name'],updated_at=now()))
        audit('新增押品并完成建档',actor,asset_id,
              f"案例：{case['title']}；押品：{asset['name']}；认定价值：{recognized_value:g}；已完成准入、估值、登记及监管入库",
              module='押品管理')
        return dict(asset=asset,overview=collateral_overview())
    if path=='project':
        return create_project(body,actor)
    if path=='project-task':
        current=project_overview();employee_names={x['name'] for x in employees()}
        if body.get('create'):
            project_id=str(body.get('project_id','')).strip();project=next((x for x in current['projects'] if x['id']==project_id),None)
            title=str(body.get('title','')).strip();description=str(body.get('description','')).strip();owner=str(body.get('owner','')).strip()
            if not project:raise ValueError('请选择有效项目')
            if not title:raise ValueError('请填写待办标题')
            if owner not in employee_names:raise ValueError('负责人必须从已录入员工中选择')
            due=str(body.get('due_date','')).strip()
            if not due:raise ValueError('请选择截止日期')
            category=str(body.get('category') or '其他').strip();acceptance=str(body.get('acceptance') or '').strip()
            related=str(body.get('reference') or '').strip();related_link=next((x for x in project['links'] if x['id']==related),None)
            if related and not related_link:raise ValueError('关联业务条目不属于当前项目')
            ident='PT-MANUAL-'+uuid.uuid4().hex[:10].upper()
            task=dict(id=ident,title=title,description=description or '项目人工待办',status='待处理',priority=str(body.get('priority') or '中'),
                      category=category,acceptance=acceptance or '完成待办并记录可核验的处理结果。',
                      owner=owner,due_date=due,project_id=project_id,project_customer=project['customer'],project_stage=project['stage'],
                      project_amount=project['amount'],href=(related_link or {}).get('href') or project['href'],source='人工新建',
                      reference=(related_link or {}).get('id') or project_id,links=project['links'],created_at=now())
            with w.LOCK,w.db() as con:w.save(con,'demo-project-task-created',ident,task)
            audit('新建项目待办',actor,ident,f'{project_id}；{title}；负责人：{owner}；截止：{due}',module='项目')
            return dict(task=task,overview=project_overview())
        ident=str(body.get('id','')).strip();task=next((x for x in current['tasks'] if x['id']==ident),None)
        if not task:raise ValueError('项目待办不存在')
        status=str(body.get('status') or task['status']);owner=str(body.get('owner') or task['owner']);due=str(body.get('due_date') or task.get('due_date') or '')
        if status not in ('待处理','进行中','待确认','已完成'):raise ValueError('待办状态无效')
        if owner not in employee_names:raise ValueError('负责人必须从已录入员工中选择')
        override=dict(status=status,owner=owner,due_date=due,note=str(body.get('note','')).strip(),updated_at=now(),updated_by=actor['name'])
        with w.LOCK,w.db() as con:w.save(con,'demo-project-task',ident,override)
        audit('更新项目待办',actor,ident,f'状态：{status}；负责人：{owner}；截止：{due}',module='项目')
        return dict(task={**task,**override},overview=project_overview())
    if path=='loan-product':
        s=state();code=str(body.get('code','')).strip().upper();name=str(body.get('name','')).strip()
        if not code or not name:raise ValueError('请填写产品编号和产品名称')
        if any(x.get('name')==code for x in s.get('products',[])) or any(x.get('code')==code for x in s.get('productRules',[])):
            raise ValueError('产品编号已存在')
        if any(x.get('product_name')==name for x in s.get('products',[])) or any(x.get('name')==name for x in s.get('productRules',[])):
            raise ValueError('产品名称已存在')
        segment=str(body.get('segment') or 'salaried');
        if segment not in ('salaried','business'):raise ValueError('请选择有效客群')
        purposes=body.get('purposes',[]);materials=body.get('required_materials',[])
        if isinstance(purposes,str):purposes=[x.strip() for x in purposes.replace('，',',').split(',') if x.strip()]
        if isinstance(materials,str):materials=[x.strip() for x in materials.replace('，',',').split(',') if x.strip()]
        if not purposes or not materials:raise ValueError('请填写适用用途和申请材料')
        try:
            min_amount=float(body.get('min_amount',0));max_amount=float(body.get('max_amount',0));min_months=int(body.get('min_months',0));max_months=int(body.get('max_months',0))
            rate=float(body.get('rate',0));min_income=float(body.get('min_income',0));max_dti=float(body.get('max_dti',0));min_work_years=float(body.get('min_work_years',0));min_credit_years=float(body.get('min_credit_years',0));max_defaults=int(body.get('max_defaults',0))
        except (TypeError,ValueError):raise ValueError('金额、期限、利率和准入阈值必须为数字')
        if min_amount<=0 or max_amount<min_amount:raise ValueError('最高额度必须大于或等于最低额度')
        if min_months<=0 or max_months<min_months:raise ValueError('最长期限必须大于或等于最短期限')
        if rate<=0 or min_income<0 or not 0<max_dti<=100 or min(min_work_years,min_credit_years,max_defaults)<0:raise ValueError('请检查利率和准入阈值')
        rule=dict(code=code,name=name,segments=[segment],purposes=list(dict.fromkeys(purposes)),min_income=min_income,
                  min_amount=min_amount,max_amount=max_amount,min_months=min_months,max_months=max_months,max_dti=max_dti,
                  min_work_years=min_work_years,min_credit_years=min_credit_years,max_defaults=max_defaults,rate=rate,
                  positioning=str(body.get('positioning') or '自定义产品').strip(),summary=str(body.get('summary') or '面向符合准入条件的信贷客户').strip(),
                  required_materials=list(dict.fromkeys(materials)),created_at=now(),created_by=actor['name'])
        s.setdefault('products',[]).append(dict(name=code,product_name=name,annual_rate=rate,status='Enabled',owner=actor['name'],modified=now()))
        if not s.get('productRules'):
            s['productRules']=[dict(code=x['code'],name=x['name'],segments=[x['segment']],purposes=x['purposes'],min_income=x['income'],
                min_amount=x['amount'][0],max_amount=x['amount'][1],min_months=x['months'][0],max_months=x['months'][1],max_dti=x['dti'],
                min_work_years=x['work'],min_credit_years=x['credit'][0],max_credit_years=x['credit'][1],max_defaults=x['defaults'],rate=x['rate']) for x in w.RULES]
        s['productRules'].append(rule)
        from persistence import StateStore
        StateStore().put(s);audit('新增信贷产品',actor,code,f'{name}；客群：{segment}；额度：{min_amount:g}—{max_amount:g}；利率：{rate:g}%',module='信贷产品')
        return dict(product=rule,overview=loan_product_overview())
    if path=='loan-product-match':
        application=str(body.get('application','')).strip();product_code=str(body.get('product_code','')).strip()
        overview=loan_product_overview();customer=next((x for x in overview['match_customers'] if x['application']==application),None)
        if not customer:raise ValueError('请先选择有效客户')
        product=next((x for x in overview['products'] if x['code']==product_code),None)
        if not product:raise ValueError('所选信贷产品不存在或已停用')
        profile=dict(customer['profile']);income=float(profile.get('annual_income') or 0);debt=float(profile.get('monthly_debt') or 0)
        amount=float(profile.get('loan_amount') or 0);months=float(profile.get('repayment_periods') or 0)
        dti=debt*12/income*100 if income>0 else 999
        credit_ok=float(profile.get('credit_years') or 0)>=float(product.get('min_credit_years') or 0)
        if product.get('max_credit_years') is not None:credit_ok=credit_ok and float(profile.get('credit_years') or 0)<=float(product['max_credit_years'])
        checks=[
            dict(label='客户类型',passed=profile.get('customer_segment') in product['segments'],actual=customer['segment_label'],requirement=product['customer_type']),
            dict(label='资金用途',passed=profile.get('purpose') in product['purposes'],actual=profile.get('purpose'),requirement='、'.join(product['purposes'])),
            dict(label='申请金额',passed=product['min_amount']<=amount<=product['max_amount'],actual=amount,requirement=f"{product['min_amount']:g}—{product['max_amount']:g}元"),
            dict(label='申请期限',passed=product['min_months']<=months<=product['max_months'],actual=months,requirement=f"{product['min_months']:g}—{product['max_months']:g}期"),
            dict(label='年收入',passed=income>=product['min_income'],actual=income,requirement=f"不低于{product['min_income']:g}元"),
            dict(label='现有偿债比',passed=dti<=product['max_dti'],actual=round(dti,2),requirement=f"不高于{product['max_dti']:g}%"),
            dict(label='工作/经营年限',passed=float(profile.get('work_years') or 0)>=product['min_work_years'],actual=profile.get('work_years') or 0,requirement=f"不少于{product['min_work_years']:g}年"),
            dict(label='信用历史',passed=credit_ok,actual=profile.get('credit_years') or 0,requirement=f"不少于{product['min_credit_years']:g}年"),
            dict(label='历史违约',passed=float(profile.get('prior_default') or 0)<=product['max_defaults'],actual=profile.get('prior_default') or 0,requirement=f"不超过{product['max_defaults']:g}次")]
        monthly_rate=float(product['rate'])/1200
        payment=amount/months if monthly_rate==0 and months>0 else (amount*monthly_rate*(1+monthly_rate)**months/((1+monthly_rate)**months-1) if months>0 else 0)
        passed_count=sum(x['passed'] for x in checks);passed=passed_count==len(checks)
        result=dict(passed=passed,matched_count=passed_count,total_count=len(checks),match_rate=round(passed_count/len(checks)*100),
                    payment=round(payment,2),total_dti=round((debt+payment)/(income/12)*100,2) if income>0 else None,
                    checks=checks,reasons=[x['label'] for x in checks if not x['passed']],evaluated_at=now())
        audit('发起客户产品匹配',actor,application,
              f"客户：{customer['customer']}；产品：{product['name']}；规则符合：{passed_count}/{len(checks)}",module='信贷产品')
        return dict(customer=customer,product=product,result=result)
    if path=='support-ticket':
        current=support_overview();employee_names={x['name'] for x in employees()}
        if body.get('create'):
            project_id=str(body.get('project_id','')).strip();project=next((x for x in current['projects'] if x['id']==project_id),None)
            subject=str(body.get('subject','')).strip();category=str(body.get('category','')).strip();description=str(body.get('description','')).strip()
            owner=str(body.get('owner','')).strip();priority=str(body.get('priority') or '中');channel=str(body.get('channel') or '在线客服')
            if not project:raise ValueError('请选择有效的信贷项目')
            if not subject or not description:raise ValueError('请填写工单主题和客户诉求')
            if category not in current['categories']:raise ValueError('请选择有效工单分类')
            if owner and owner not in employee_names:raise ValueError('负责人必须从已录入员工中选择')
            if priority not in ('紧急','高','中','低'):raise ValueError('优先级无效')
            ident='CS-'+datetime.now(ZoneInfo('Asia/Singapore')).strftime('%Y%m%d')+'-'+uuid.uuid4().hex[:6].upper()
            ticket=dict(id=ident,project_id=project_id,customer=project['customer'],project_stage=project['stage'],product=project['product'],
                        project_href=project['href'],links=project['links'],outstanding=project['outstanding'],overdue=project['overdue'],risk=project['risk'],
                        category=category,subject=subject,channel=channel,priority=priority,status='处理中' if owner else '待分配',owner=owner,
                        team='客户服务组',sla_due='4 小时内',sla_state='正常',summary=description,description=description,sentiment='正常',
                        created_at=now(),updated_at=now(),conversation=[dict(type='客户消息',operator=project['customer'],time=now(),text=description)],
                        knowledge=['客户服务处理规范','信贷业务办理指引'])
            with w.LOCK,w.db() as con:w.save(con,'demo-support-ticket-created',ident,ticket)
            audit('新建客户支持工单',actor,ident,f'{project_id}；{category}；{subject}',module='客户支持')
            return dict(ticket=ticket,overview=support_overview())
        ident=str(body.get('id','')).strip();ticket=next((x for x in current['tickets'] if x['id']==ident),None)
        if not ticket:raise ValueError('客户支持工单不存在')
        status=str(body.get('status') or ticket['status']);owner=str(body.get('owner') or ticket.get('owner') or '')
        priority=str(body.get('priority') or ticket['priority']);entry_type=str(body.get('entry_type') or '内部备注');message=str(body.get('message') or '').strip()
        if status not in current['statuses']:raise ValueError('工单状态无效')
        if owner and owner not in employee_names:raise ValueError('负责人必须从已录入员工中选择')
        if priority not in ('紧急','高','中','低'):raise ValueError('优先级无效')
        if entry_type not in ('客户回复','内部备注'):raise ValueError('记录类型无效')
        if len(message)>2000:raise ValueError('处理内容不能超过2000字')
        conversation=list(ticket.get('conversation',[]))
        if message:conversation.append(dict(type=entry_type,operator=actor['name'],time=now(),text=message))
        override=dict(status=status,owner=owner,priority=priority,conversation=conversation,updated_at=now(),updated_by=actor['name'])
        if status in ('已解决','已关闭'):override.update(sla_state='已完成',sla_due='已完成')
        with w.LOCK,w.db() as con:w.save(con,'demo-support-ticket',ident,override)
        audit('处理客户支持工单',actor,ident,f'状态：{status}；负责人：{owner or "待分配"}；{entry_type}：{message or "未填写"}',module='客户支持')
        return dict(ticket={**ticket,**override},overview=support_overview())
    if path in ('record','file','comment'):
        route=str(body.get('route',''));ident=str(body.get('id',''));ref=valid_ref(route,ident)
        if actor['role']!='admin' and not settings('permissions',{'user':True}).get('user'):raise PermissionError('普通用户业务操作权限已关闭')
        with w.LOCK,w.db() as con:
            d=w.load(con,'demo-meta',ref) or dict(owner='admin',tags=[],liked_by=[],followed_by=[],attachments=[],comments=[])
            before=json.loads(json.dumps(d))
            if path=='record':
                if 'owner' in body:
                    if body['owner'] not in {x['id'] for x in employees()}:raise ValueError('负责人必须是已录入员工')
                    d['owner']=body['owner']
                if 'tags' in body:
                    tags=body['tags']
                    if not isinstance(tags,list) or any(x not in project_tags(route,ident) for x in tags):raise ValueError('标签必须从关联项目选项中选择')
                    d['tags']=list(dict.fromkeys(tags))
                for key,field in [('like','liked_by'),('follow','followed_by')]:
                    if key in body:
                        members=set(d.get(field,[]))
                        if body[key] is True:members.add(actor['id'])
                        elif body[key] is False:members.discard(actor['id'])
                        else:raise ValueError('操作状态无效')
                        d[field]=sorted(members)
                action='更新记录设置'
            elif path=='comment':
                content=str(body.get('text','')).strip()
                if not content or len(content)>2000:raise ValueError('备注请填写1至2000字')
                d.setdefault('comments',[]).append(dict(text=content,operator=actor['name'],time=now()));action='新增备注'
            else:
                info=save_file(body,'record');d.setdefault('attachments',[]).append(info);action='上传附件'
            d['updated_at']=now();w.save(con,'demo-meta',ref,d)
        labels={'owner':'负责人','tags':'项目标签','liked_by':'点赞人','followed_by':'关注人'}
        employee_names={e['id']:e['name'] for e in employees()}
        def shown(value):
            if isinstance(value,list):return '、'.join(employee_names.get(str(v),str(v)) for v in value) or '无'
            return employee_names.get(str(value),str(value))
        detail='；'.join(f'{labels[k]}：{shown(before.get(k))} → {shown(d[k])}' for k in labels if before.get(k)!=d.get(k))
        audit(action,actor,ref,detail or action,module='业务详情')
        return dict(meta=d)
    if path=='save':
        route=str(body.get('route',''));ident=str(body.get('id',''));s=state();row=find(s,route,ident)
        values=body.get('values',{})
        if not isinstance(values,dict) or not values:raise ValueError('未发现可保存字段')
        if actor['role']!='admin' and not settings('permissions',{'user':True}).get('user'):raise PermissionError('普通用户业务操作权限已关闭')
        if any(k in values for k in ('name','kind','project_id','loan_application','application','loan','against_loan','credit_decision')):
            raise ValueError('关联编号不能直接修改，请通过业务流程操作')
        from persistence import StateStore
        if row is None:
            if route in ROUTES:raise ValueError('请使用对应业务工作台创建记录')
            row=dict(kind=route,name=ident,title=values.get('title',''),owner=actor['name'],status='Draft')
            s.setdefault('genericDocuments',[]).append(row)
        if row.get('read_only'):raise ValueError('此条目由业务流程生成，请在来源工作台办理')
        if any(k in values for k in ('status','loan_amount','disbursed_amount','amount_paid','interest_amount','write_off_amount','new_tenure','risk_score','outcome','annual_rate','total','quantity','outstanding_amount')):
            raise ValueError('状态及业务金额需从对应业务操作或数据导入修改，不能在详情页直接覆盖')
        allowed={'title','description','reason','phone','email','lead_name','customer_name','applicant','purpose','note','source','job_title','organization','territory','need','item_group','stock_uom','warehouse_type'}
        if set(values)-allowed:raise ValueError('包含不支持直接修改的字段')
        changes={k:dict(before=row.get(k),after=v) for k,v in values.items() if row.get(k)!=v}
        row.update(values,modified=now());StateStore().put(s)
        audit('保存条目',actor,route+':'+ident,json.dumps(changes,ensure_ascii=False),module='业务详情')
        return dict(record=row)
    if path=='system-settings':
        admin(actor);section=str(body.get('section',''));values=body.get('values')
        if not isinstance(values,dict):raise ValueError('配置格式无效')
        if section=='global':
            allowed={'institution_name','short_name','language','timezone','currency','date_format','naming_series','business_day_cutoff'}
            if set(values)!=allowed or any(not str(values[k]).strip() for k in allowed):raise ValueError('请完整填写全局默认设置')
            saved={k:str(values[k]).strip() for k in allowed};key='global-settings';action='保存全局默认设置'
        elif section=='module':
            module=str(body.get('module',''));current=system_settings(actor)['module_settings']
            schemas={'accounts':{'reconciliation_tolerance','overdue_days','auto_accrual'},'buying':{'approval_limit','supplier_review','contract_alert_days'},'selling':{'lead_response_minutes','stale_lead_days','duplicate_check'},'stock':{'valuation_valid_days','coverage_warning','review_cycle_days'}}
            if module not in schemas or set(values)!=schemas[module]:raise ValueError('模块设置格式无效')
            saved={**current,module:{k:(values[k] if isinstance(values[k],bool) else str(values[k]).strip()) for k in schemas[module]}}
            if any(v=='' for v in saved[module].values() if not isinstance(v,bool)):raise ValueError('请完整填写模块设置')
            key='module-settings';action='保存模块设置：'+{'accounts':'财务','buying':'采购','selling':'销售','stock':'押品'}[module]
        else:raise ValueError('设置区域无效')
        with w.LOCK,w.db() as con:w.save(con,'demo-setting',key,saved)
        audit(action,actor,detail=json.dumps(values,ensure_ascii=False),module='系统设置')
        return system_settings(actor)
    if path in ('configuration','permissions','import','export','template'):
        admin(actor)
        if path=='permissions':
            value={'user':body.get('user') is True}
            with w.LOCK,w.db() as con:w.save(con,'demo-setting','permissions',value)
            audit('修改普通用户操作权限',actor,detail=str(value));return value
        if path=='configuration':
            key=body.get('key');values=body.get('items')
            if key not in ('fields','relations','employees') or not isinstance(values,list):raise ValueError('配置格式无效')
            if key=='employees':
                ids=[x.get('id') for x in values if isinstance(x,dict)]
                if len(ids)!=len(values) or len(set(ids))!=len(ids) or any(not x.get('name') or x.get('role') not in ('user','admin') for x in values) or not any(x['role']=='admin' for x in values):raise ValueError('员工须有唯一编号、姓名和有效角色，至少保留一个管理员')
                removed={x['id'] for x in employees()}-set(ids)
                if removed:
                    with w.db() as con:
                        assigned=[json.loads(row[0]).get('owner') for row in con.execute("SELECT payload FROM records WHERE kind='demo-meta'")]
                    used=removed & set(assigned)
                    if used:raise ValueError('员工已被业务记录选为负责人，请先转交后再移除：'+'、'.join(sorted(used)))
            elif any(not isinstance(x,dict) or not x.get('name') for x in values):raise ValueError('请填写配置名称')
            with w.LOCK,w.db() as con:w.save(con,'demo-setting',key,values)
            audit('保存'+{'fields':'字段字典','relations':'关系配置','employees':'员工列表'}[key],actor,detail=f'{len(values)}条');return dict(items=values)
        if path=='template':
            templates=settings('templates',[])
            if body.get('delete'):
                templates=[x for x in templates if x['id']!=body['delete']];action='移除表单模板'
            else:
                info=save_file(body,'template');templates.append(info);action='上传表单模板'
            with w.LOCK,w.db() as con:w.save(con,'demo-setting','templates',templates)
            audit(action,actor);return dict(templates=templates)
        if path=='export':
            route=body.get('module');known={x['id'] for x in modules()}
            if route not in known:raise ValueError('请选择已有数据库模块')
            data=rows(state(),route);fmt=body.get('format','json')
            if fmt=='csv':
                buf=io.StringIO();keys=list(dict.fromkeys(k for row in data for k in row)) or ['name'];writer=csv.DictWriter(buf,fieldnames=keys);writer.writeheader()
                writer.writerows({k:json.dumps(v,ensure_ascii=False) if isinstance(v,(dict,list)) else v for k,v in row.items()} for row in data)
                content=buf.getvalue();mime='text/csv;charset=utf-8'
            else:content=json.dumps(dict(module=route,records=data),ensure_ascii=False,indent=2);mime='application/json;charset=utf-8';fmt='json'
            audit('数据导出',actor,detail=f'{route}，{len(data)}条，{fmt}')
            return dict(filename=route+'.'+fmt,content=content,mime=mime,count=len(data))
        return import_data(body,actor)
    if path=='progress':
        route=body.get('route');ident=body.get('id');ref=valid_ref(route,ident)
        title=str(body.get('text') or '').strip()
        if not title:raise ValueError('请填写待办内容')
        s=state();types={k:k2 for k,k2 in [('lead','Lead'),('credit-preloan-case','Credit Preloan Case'),('loan-application','Loan Application'),('loan','Loan')]}
        if route not in types:raise ValueError('请从线索、工单、贷款申请或贷款详情建立跟进')
        task=dict(name='TODO-'+uuid.uuid4().hex[:10].upper(),description=title,priority='Medium',status='Open',allocated_to=actor['name'],date=str(body.get('date') or now()[:10]),reference_type=types[route],reference_name=ident)
        s.setdefault('todos',[]).append(task)
        from persistence import StateStore
        StateStore().put(s);audit('建立案例跟进',actor,ref,title,module='信贷');return dict(task=task)
    raise ValueError('功能接口不存在')

def save_file(body,category):
    name=Path(str(body.get('filename') or '')).name;extension=Path(name).suffix.lower()
    if extension not in ALLOWED_FILES:raise ValueError('不支持此文件格式')
    try:raw=base64.b64decode(body.get('content',''),validate=True)
    except Exception as exc:raise ValueError('文件编码无效') from exc
    if not raw or len(raw)>15*1024*1024:raise ValueError('文件须非空且不超过15MB')
    ident=uuid.uuid4().hex;root=w.DATA/'demo-attachments';root.mkdir(exist_ok=True)
    (root/(ident+extension)).write_bytes(raw)
    info=dict(id=ident,name=name,path=ident+extension,size=len(raw),type=category,time=now())
    with w.db() as con:w.save(con,'demo-file',ident,info)
    return info

def read_file(ident):
    with w.db() as con:info=w.load(con,'demo-file',ident)
    if not info:raise ValueError('附件不存在')
    root=(w.DATA/'demo-attachments').resolve();p=(root/info['path']).resolve()
    if not p.is_relative_to(root) or not p.is_file():raise ValueError('附件文件缺失')
    return p.read_bytes(),info['name'],mimetypes.guess_type(info['name'])[0] or 'application/octet-stream'

def import_data(body,actor):
    route=body.get('module')
    if route not in {x['id'] for x in modules()}:raise ValueError('请选择已有数据库模块')
    try:raw=base64.b64decode(body.get('content',''),validate=True)
    except Exception as exc:raise ValueError('导入文件编码无效') from exc
    if len(raw)>15*1024*1024:raise ValueError('文件超过15MB')
    suffix=Path(str(body.get('filename',''))).suffix.lower()
    if suffix=='.json':
        value=json.loads(raw.decode('utf-8-sig'));data=value.get('records') if isinstance(value,dict) else value
        if isinstance(value,dict) and value.get('module',route)!=route:raise ValueError('文件模块与所选模块不同')
    elif suffix=='.csv':
        data=list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))))
        for row in data:
            for k,v in row.items():
                if v and (v[0] in '[{' or v in ('true','false','null')):
                    try:row[k]=json.loads(v)
                    except ValueError:pass
    elif suffix=='.xlsx':
        from openpyxl import load_workbook
        workbook=load_workbook(io.BytesIO(raw),read_only=True,data_only=True);values=iter(workbook.active.values);heads=next(values,());data=[dict(zip(heads,line)) for line in values if any(x is not None for x in line)];workbook.close()
    else:raise ValueError('数据导入支持 JSON、CSV、XLSX')
    if not isinstance(data,list) or not data or len(data)>5000 or any(not isinstance(x,dict) or not x.get('name') for x in data):raise ValueError('需要1至5000条包含name编号的记录')
    if len({str(x['name']) for x in data})!=len(data):raise ValueError('文件内编号重复，未执行导入')
    s=state();key=ROUTES.get(route,'genericDocuments');target=s.setdefault(key,[])
    for row in data:
        existing=next((x for x in target if x['name']==row['name'] and (key!='genericDocuments' or x.get('kind')==route)),None)
        if existing:raise ValueError('编号已存在：'+str(row['name'])+'；导入仅新增，未执行任何写入')
        clean={**row,'data_source':'用户导入','owner':actor['name'],'modified':now()}
        if key=='genericDocuments':clean['kind']=route
        target.append(clean)
    from persistence import StateStore
    StateStore().put(s)
    audit('数据导入',actor,detail=f'{route}，{len(data)}条，全部成功')
    return dict(count=len(data))
