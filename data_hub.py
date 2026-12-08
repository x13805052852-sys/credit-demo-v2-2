"""Transactional per-record SQLite projection with explicit source lineage.

Original workflow records remain authoritative. The old shell JSON is kept for
compatibility; all current entity and relationship queries use indexed rows.
"""
from __future__ import annotations
import copy, hashlib, json, sqlite3
from datetime import date, datetime
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from urllib.parse import quote
from zoneinfo import ZoneInfo

COLLECTIONS = {'cases':'credit-preloan-case','leads':'lead','applications':'loan-application',
 'decisions':'credit-decision','todos':'todo','products':'loan-product','loans':'loan',
 'repayments':'loan-repayment','accruals':'loan-interest-accrual','restructures':'loan-restructure',
 'writeoffs':'loan-write-off','snapshots':'application-snapshot','scores':'credit-score',
 'policyRuns':'policy-run','facilities':'credit-facility','contractReviews':'contract-review',
 'approvalOpinions':'approval-opinion','disbursements':'loan-disbursement','repaymentSchedules':'loan-repayment-schedule',
 'postloanCases':'postloan-case','overdueAssessments':'overdue-assessment','collectionStrategies':'collection-strategy',
 'complianceScripts':'compliance-script','disposalRecommendations':'disposal-recommendation','loanClosures':'loan-closure-record',
 'postloanAnalytics':'postloan-analysis','modelEvaluations':'model-evaluation','productRules':'product-rule',
 'recommendationRuns':'recommendation-run','genericDocuments':None,'files':'attachment'}
REFS = {'application':'loan-application','loan_application':'loan-application','preloan_case':'credit-preloan-case',
 'case_name':'credit-preloan-case','loan':'loan','against_loan':'loan','loan_id':'loan','loan_product':'loan-product',
 'selected_product':'loan-product','credit_decision':'credit-decision','decision':'credit-decision',
 'snapshot':'application-snapshot','score':'credit-score','facility':'credit-facility','company':'company',
 'customer_id':'customer','supplier':'supplier','purchase_order':'purchase-order','sales_order':'sales-order',
 'sales_invoice':'sales-invoice','purchase_invoice':'purchase-invoice','item':'item','warehouse':'warehouse',
 'to_warehouse':'warehouse','from_warehouse':'warehouse','project_id':'project','lead':'lead'}
LABELS={'lead':'营销线索','credit-preloan-case':'贷前工单','loan-application':'贷款申请','credit-decision':'风控决策','loan':'贷款合同',
 'loan-product':'贷款产品','application-snapshot':'申请快照','credit-score':'信用评估','policy-run':'策略运行','credit-facility':'授信条件',
 'contract-review':'合同核对','approval-opinion':'审批意见','loan-disbursement':'放款记录','loan-repayment-schedule':'还款计划',
 'loan-repayment':'回款记录','loan-interest-accrual':'利息计提','loan-restructure':'重组记录','loan-write-off':'核销记录',
 'postloan-case':'贷后记录','overdue-assessment':'逾期评估','collection-strategy':'催收策略','compliance-script':'合规话术',
 'disposal-recommendation':'处置建议','loan-closure-record':'结清记录','postloan-analysis':'贷后分析','model-evaluation':'模型评估',
 'product-rule':'产品规则','recommendation-run':'产品推荐记录','todo':'跟进待办','attachment':'附件',
 'journal-entry':'会计凭证','customer':'客户','company':'机构','project':'项目','supplier':'供应商','purchase-order':'采购订单','sales-order':'销售订单','stock-entry':'出入库记录','delivery-note':'交付单','sales-invoice':'销售发票','purchase-invoice':'采购发票','payment-entry':'收付款记录'}
SCHEMA = '''CREATE TABLE IF NOT EXISTS hub_meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS business_entities(route TEXT NOT NULL,id TEXT NOT NULL,project_id TEXT,origin TEXT NOT NULL,payload TEXT NOT NULL CHECK(json_valid(payload)),PRIMARY KEY(route,id));
CREATE INDEX IF NOT EXISTS business_project ON business_entities(project_id);
CREATE TABLE IF NOT EXISTS business_links(source_route TEXT,source_id TEXT,field TEXT,target_route TEXT,target_id TEXT,
 PRIMARY KEY(source_route,source_id,field,target_route,target_id),
 FOREIGN KEY(source_route,source_id) REFERENCES business_entities(route,id) ON DELETE CASCADE,
 FOREIGN KEY(target_route,target_id) REFERENCES business_entities(route,id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS finance_entries(voucher TEXT,line INTEGER,project_id TEXT,account TEXT,date TEXT,debit_cents INTEGER NOT NULL CHECK(debit_cents>=0),credit_cents INTEGER NOT NULL CHECK(credit_cents>=0),PRIMARY KEY(voucher,line),CHECK((debit_cents=0) != (credit_cents=0)));
CREATE TABLE IF NOT EXISTS source_items(kind TEXT,id TEXT,item_id TEXT,payload TEXT NOT NULL CHECK(json_valid(payload)),PRIMARY KEY(kind,id,item_id));'''


def today():return datetime.now(ZoneInfo('Asia/Singapore')).date()
def dump(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'),allow_nan=False)
def cents(value):
    return int((Decimal(str(value or 0))*100).quantize(Decimal('1'),rounding=ROUND_HALF_UP))
def yuan(value):return value/100

def read_raw(con):
    row=con.execute("SELECT payload FROM records WHERE kind='legacy' AND id='state'").fetchone()
    return json.loads(row[0]) if row else {}

def initialize(con):
    # Do not use executescript inside an existing transaction: it would commit it.
    for statement in SCHEMA.split(';'):
        if statement.strip():con.execute(statement)
    if con.execute("SELECT 1 FROM hub_meta WHERE key='seed-v1'").fetchone():
        upgrade_crm_links(con)
        return
    from business_seed import build
    import workflow as w
    existing=read_raw(con);extra,postloans=build(today())
    for key,items in extra.items():
        target=existing.setdefault(key,[])
        ids={(x.get('kind'),x.get('name')) for x in target}
        target.extend(x for x in items if (x.get('kind'),x.get('name')) not in ids)
    for case in postloans:
        con.execute('INSERT OR IGNORE INTO records VALUES (?,?,?)',('postloan',case['loan_id'],dump(case)))
    # Authoritative employee catalog, field dictionary and relation definitions.
    settings={'employees':[{'id':'admin','name':'演示管理员','role':'admin'},{'id':'credit','name':'信贷经办人','role':'user'},{'id':'finance','name':'财务经办人','role':'user'}],
     'fields':[dict(name='project_id',label='关联项目',type='关联',module='通用'),dict(name='loan_amount',label='贷款金额',type='数字',module='信贷'),dict(name='posting_date',label='过账日期',type='日期',module='财务')],
     'permissions':{'user':True}}
    for key,value in settings.items():con.execute('INSERT OR IGNORE INTO records VALUES (?,?,?)',('demo-setting',key,dump(value)))
    crm=seed_crm(con,existing)
    settings={'relations':[dict(name=e['label'],source=next(n['type'] for n in g['nodes'] if n['id']==e['source']),target=next(n['type'] for n in g['nodes'] if n['id']==e['target']),evidence='、'.join(x['title'] for x in e['evidence'])) for g in crm.values() for e in g['edges']]}
    for key,value in settings.items():con.execute('INSERT OR IGNORE INTO records VALUES (?,?,?)',('demo-setting',key,dump(value)))
    con.execute('INSERT OR REPLACE INTO records VALUES (?,?,?)',('legacy','state',dump(existing)))
    con.execute("INSERT INTO hub_meta VALUES ('seed-v1',?)",(today().isoformat(),))
    upgrade_crm_links(con)


def seed_crm(con,s):
    """Build the customer relationship ontology and three traceable demo cases."""
    import workflow as w
    root=w.DATA/'demo-attachments';root.mkdir(exist_ok=True)
    documents=s.setdefault('genericDocuments',[])
    def upsert_doc(kind,name,title,project_id,**fields):
        row=dict(kind=kind,name=name,title=title,status=fields.pop('status','Submitted'),demo_only=True,
                 data_source='客户关系演示案例',company='DEMO-COMPANY',owner='演示管理员',project_id=project_id,**fields)
        old=next((x for x in documents if x.get('kind')==kind and x.get('name')==name),None)
        if old:old.update(row)
        else:documents.append(row)
    def grade(score):return '强关联' if score>=80 else '较强关联' if score>=60 else '一般关联' if score>=40 else '弱关联 / 待核验'
    ontology_graph=dict(title='客户关系 · 通用语义本体',width=1160,height=470,nodes=[
      dict(id='ontology:person',title='人员主体',type='通用实体',x=30,y=55,main=False,description='经营者、股东、实际控制人、担保人等自然人角色。'),
      dict(id='ontology:organization',title='组织主体',type='通用实体',x=240,y=55,main=False,description='企业、集团、个体工商户及成员组织。'),
      dict(id='ontology:business',title='经营主体',type='核心实体',x=450,y=180,main=True,description='持续开展经营活动并形成交易数据的主体。'),
      dict(id='ontology:counterparty',title='交易对手',type='通用实体',x=660,y=55,main=False,description='上游供应商、品牌方、下游客户和经销商。'),
      dict(id='ontology:document',title='业务凭证',type='证据实体',x=870,y=55,main=False,description='合同、订单、发票、交付及出入库记录。'),
      dict(id='ontology:finance',title='融资业务',type='业务实体',x=240,y=330,main=False,description='申请、授信、合同、放款和还款。'),
      dict(id='ontology:institution',title='金融机构',type='通用实体',x=30,y=330,main=False,description='贷款机构、担保机构及其他资金服务方。'),
      dict(id='ontology:cashflow',title='资金凭证',type='证据实体',x=660,y=330,main=False,description='付款、回款、放款及还款流水。'),
      dict(id='ontology:risk',title='风险事项',type='业务实体',x=870,y=330,main=False,description='预警、逾期、催收、重组与结清。')],edges=[
      dict(source='ontology:person',target='ontology:organization',label='任职 / 控制'),dict(source='ontology:organization',target='ontology:business',label='归属 / 经营'),
      dict(source='ontology:counterparty',target='ontology:business',label='采购 / 销售'),dict(source='ontology:document',target='ontology:business',label='业务证明'),
      dict(source='ontology:institution',target='ontology:finance',label='授信 / 服务'),dict(source='ontology:business',target='ontology:finance',label='申请 / 使用'),
      dict(source='ontology:cashflow',target='ontology:finance',label='资金证明'),dict(source='ontology:finance',target='ontology:risk',label='履约 / 风险')])
    common=dict(root_name='客户关系',description='以人员、组织和经营主体为核心，统一描述治理、经营、交易、资金、融资、风险及其证明材料。',
      entity_types=['人员主体','组织主体','经营主体','交易对手','金融机构','融资业务','业务凭证','资金凭证','风险事项'],
      relation_types=['任职 / 经营','股权 / 控制','组织归属','采购 / 供货','销售 / 经销','应收 / 应付','申请 / 授信','借贷 / 放款','担保 / 抵质押','还款 / 逾期','凭证证明'],
      strength_definition='关系强度衡量业务联系紧密程度；由法律约束、交易规模、交易频率、合作持续时间和最近发生时间综合计算。',
      confidence_definition='证据可信度衡量材料证明程度；与关系强度分开计算。',graph=ontology_graph)
    specs={
     'natural':dict(type_name='自然人客户关系',type_description='适用于受薪个人及其他自然人客户，围绕身份、任职收入、信用负债和借贷履约形成关系网络。',case_name='陈晨稳薪信用贷案例',project='PRJ-ACC-LOAP-20260928-91F524',application='ACC-LOAP-20260928-91F524',loan='LOAN-89994E06',
      docs=[('customer-verification','CRM-NATURAL-IDENTITY','陈晨身份与授权核验',dict(customer='CRM-NATURAL-PERSON',description='身份证明、联系方式与信息采集授权已核验')),('company','CRM-NATURAL-EMPLOYER','受薪任职单位',dict(description='陈晨已核验的任职主体；演示数据不展示真实单位名称')),('payment-entry','CRM-NATURAL-SALARY','近12个月工资收入流水',dict(customer='CRM-NATURAL-PERSON',total=180000,payment_type='Receive',posting_date=str(today()))),('credit-report','CRM-NATURAL-CREDIT','陈晨个人征信记录',dict(customer='CRM-NATURAL-PERSON',description='信用历史6年，历史违约0次')),('liability-profile','CRM-NATURAL-LIABILITY','陈晨现有负债信息',dict(customer='CRM-NATURAL-PERSON',total=2500,description='申请时现有月负债2500元'))],
      nodes=[('person','陈晨','自然人客户','customer','CRM-NATURAL-PERSON',20,220,'身份'),('identity','身份与授权核验','身份凭证','customer-verification','CRM-NATURAL-IDENTITY',220,220,'身份'),('employer','受薪任职单位','任职单位','company','CRM-NATURAL-EMPLOYER',420,220,'职业收入'),('salary','工资收入流水','收入凭证','payment-entry','CRM-NATURAL-SALARY',620,220,'职业收入'),('credit','个人征信记录','信用记录','credit-report','CRM-NATURAL-CREDIT',820,220,'信用负债'),('liability','现有负债信息','负债记录','liability-profile','CRM-NATURAL-LIABILITY',1020,220,'信用负债'),('lender','信贷演示机构','贷款机构','company','CRM-NATURAL-LENDER',1220,220,'融资'),('application','稳薪信用贷申请','贷款申请','loan-application','ACC-LOAP-20260928-91F524',20,500,'贷前'),('product','稳薪信用贷','贷款产品','loan-product','DEMO-SALARY',220,500,'贷前'),('score','信用评估 704分','信用评分','credit-score','SCORE-MID-36E393B8',420,500,'贷中'),('decision','人工复核决策','风控决策','credit-decision','DEC-MID-36E393B8',620,500,'贷中'),('facility','8万元授信方案','授信条件','credit-facility','FAC-MID-36E393B8',820,500,'贷中'),('loan','稳薪信用贷合同','贷款合同','loan','LOAN-89994E06',1020,500,'贷中'),('schedule','24期还款计划','还款计划','loan-repayment-schedule','SCHEDULE-LOAN-89994E06-1',1220,500,'贷后')],
      edges=[('person','identity','身份核验关系','身份',98,98,['身份证明','信息采集授权'],'客户身份、联系方式与授权状态已核验'),('person','employer','劳动任职关系','职业收入',88,92,['工作证明','任职信息'],'受薪客户，连续工作5年'),('employer','salary','工资发放关系','职业收入',91,95,['收入证明','工资流水'],'近12个月年收入18万元'),('person','salary','收入归属关系','职业收入',94,96,['银行流水','账户核验记录'],'工资流水户名与客户一致'),('credit','person','信用记录归属','信用负债',93,96,['征信查询授权','个人征信记录'],'信用历史6年，历史违约0次'),('liability','person','负债归属关系','信用负债',90,94,['负债明细','银行流水'],'申请时现有月负债2500元'),('person','application','融资申请关系','贷前',97,98,['贷款申请','装修用途材料'],'申请8万元，期限24个月，用途为装修'),('application','product','产品匹配关系','贷前',92,95,['产品推荐结果','产品规则'],'匹配稳薪信用贷，申请条件符合准入规则'),('application','score','风险评估关系','贷中',96,98,['申请快照','信用评分报告'],'模型评分704/850，策略指数78/100'),('score','decision','审批决策关系','贷中',95,98,['信用评分报告','审批意见'],'评分进入人工复核区间'),('decision','facility','额度确认关系','贷中',97,99,['授信决定','客户确认记录'],'授信额度8万元，年利率8.8%'),('lender','facility','授信关系','贷中',96,98,['授信文件','审批意见'],'贷款机构形成并确认授信条件'),('facility','loan','借贷放款关系','贷中',98,99,['贷款合同','放款记录'],'合同金额8万元，期限24个月'),('loan','schedule','计划还款关系','贷后',96,99,['贷款合同','还款计划'],'24期等额本息，每期约3647.44元')]),
     'individual':dict(type_name='经营主体型客户关系',type_description='适用于经营者、个体工商户、经营门店及上下游交易网络。',case_name='禾木便利店经营贷案例',project='PRJ-DEMO-2026-0009',application='APP-DEMO-2026-0009',loan='LOAN-DEMO-2026-0009',
      docs=[('purchase-order','CRM-IND-PO-001','禾木便利店食品采购订单',dict(supplier='CRM-INDIVIDUAL-SUPPLIER',total=68000,transaction_date=str(today()))),('purchase-invoice','CRM-IND-PI-001','丰源食品采购发票',dict(purchase_order='CRM-IND-PO-001',supplier='CRM-INDIVIDUAL-SUPPLIER',total=68000,posting_date=str(today()))),('payment-entry','CRM-IND-PAY-OUT-001','禾木便利店采购付款',dict(purchase_invoice='CRM-IND-PI-001',supplier='CRM-INDIVIDUAL-SUPPLIER',total=68000,payment_type='Pay',posting_date=str(today()))),('sales-order','CRM-IND-SO-001','社区团购销售订单',dict(customer='CRM-INDIVIDUAL-BUYER',total=96000,transaction_date=str(today()))),('sales-invoice','CRM-IND-SI-001','社区团购销售发票',dict(sales_order='CRM-IND-SO-001',customer='CRM-INDIVIDUAL-BUYER',total=96000,posting_date=str(today()))),('payment-entry','CRM-IND-PAY-IN-001','社区团购回款',dict(sales_invoice='CRM-IND-SI-001',customer='CRM-INDIVIDUAL-BUYER',total=96000,payment_type='Receive',posting_date=str(today())))],
      nodes=[('supplier','丰源食品','上游供应商','supplier','CRM-INDIVIDUAL-SUPPLIER',20,40,'上游'),('po','食品采购订单','采购订单','purchase-order','CRM-IND-PO-001',220,40,'上游'),('pi','采购发票','采购发票','purchase-invoice','CRM-IND-PI-001',420,40,'上游'),('payout','采购付款','付款流水','payment-entry','CRM-IND-PAY-OUT-001',620,40,'上游'),('owner','陈禾','经营者','customer','CRM-INDIVIDUAL-OWNER',20,225,'主体'),('brand','禾木连锁','品牌方','company','CRM-INDIVIDUAL-BRAND',20,335,'主体'),('storebiz','禾木便利店','个体工商户','company','CRM-INDIVIDUAL-STOREBIZ',420,225,'主体'),('shop','禾木 · 中心店','经营门店','customer','CRM-INDIVIDUAL-SHOP',620,225,'主体'),('so','社区团购订单','销售订单','sales-order','CRM-IND-SO-001',820,225,'下游'),('buyer','社区团购客户','下游客户','customer','CRM-INDIVIDUAL-BUYER',1020,225,'下游'),('si','销售发票','销售发票','sales-invoice','CRM-IND-SI-001',820,335,'下游'),('payin','销售回款','回款流水','payment-entry','CRM-IND-PAY-IN-001',1020,335,'下游'),('guarantor','陈明','担保人','customer','CRM-INDIVIDUAL-GUARANTOR',20,540,'融资'),('application','经营贷申请','贷款申请','loan-application','APP-DEMO-2026-0009',220,540,'贷前'),('decision','授信决策','风控决策','credit-decision','DEC-DEMO-2026-0009',420,540,'贷中'),('facility','授信方案','授信条件','credit-facility','FAC-DEMO-2026-0009',620,540,'贷中'),('loan','经营贷合同','贷款合同','loan','LOAN-DEMO-2026-0009',820,540,'贷中'),('schedule','首期还款计划','还款计划','loan-repayment-schedule','SCHEDULE-LOAN-DEMO-2026-0009-1',1020,540,'贷后'),('repayment','首期实际还款','回款记录','loan-repayment','PAY-LOAN-DEMO-2026-0009-0',1220,540,'贷后'),('lender','信贷演示机构','贷款机构','company','CRM-INDIVIDUAL-LENDER',1220,40,'融资')],
      edges=[('owner','storebiz','经营关系','主体',94,96,['营业执照','经营者身份证明'],'登记经营者一致，持续经营5年'),('brand','storebiz','授权代理关系','主体',76,88,['代理协议','品牌授权书'],'品牌授权有效，年度续签'),('storebiz','shop','门店归属关系','主体',91,93,['门店登记信息','经营场所证明'],'登记地址与经营场所一致'),('supplier','po','供货关系','上游',82,91,['采购合同','采购订单'],'近12月采购24笔，累计81.6万元'),('po','pi','订单开票关系','上游',86,94,['采购订单','采购发票'],'订单与发票金额一致'),('pi','payout','采购付款关系','上游',88,95,['采购发票','付款流水'],'付款金额与发票匹配'),('storebiz','po','采购关系','上游',84,92,['采购订单','验收记录'],'采购主体与收货主体一致'),('storebiz','so','销售关系','下游',79,90,['销售合同','销售订单'],'近12月销售18笔，累计115.2万元'),('so','buyer','客户交易关系','下游',73,86,['销售订单','客户确认单'],'连续合作18个月'),('so','si','订单开票关系','下游',85,93,['销售订单','销售发票'],'开票金额与订单一致'),('si','payin','销售回款关系','下游',89,96,['销售发票','回款流水'],'回款账户与客户主体一致'),('storebiz','application','融资申请关系','贷前',92,95,['贷款申请','营业执照','经营流水'],'申请主体与经营主体一致'),('guarantor','application','担保关系','贷前',68,84,['担保合同','担保人身份证明'],'个人保证担保'),('lender','decision','授信关系','贷中',90,97,['信用评估','审批意见'],'风险评分720，审批通过'),('application','decision','审批关系','贷中',93,97,['贷款申请','授信审批记录'],'申请、评分与决策编号贯通'),('decision','facility','额度确认关系','贷中',95,98,['授信方案','客户确认记录'],'批准额度20万元'),('facility','loan','放款关系','贷中',97,98,['贷款合同','放款凭证'],'合同与放款金额一致'),('loan','schedule','计划还款关系','贷后',92,98,['还款计划','贷款合同'],'12期等额本息计划'),('schedule','repayment','实际还款关系','贷后',90,97,['还款计划','还款流水'],'首三期按计划到账')]),
     'corporate':dict(type_name='企业组织型客户关系',type_description='适用于公司、集团、股东、实际控制人、成员企业及其交易网络。',case_name='远衡制造集团融资案例',project='PRJ-DEMO-2026-0010',application='APP-DEMO-2026-0010',loan='LOAN-DEMO-2026-0010',
      docs=[('purchase-order','CRM-CORP-PO-001','远衡制造原料采购订单',dict(supplier='CRM-CORPORATE-SUPPLIER',total=380000,transaction_date=str(today()))),('purchase-invoice','CRM-CORP-PI-001','新程材料采购发票',dict(purchase_order='CRM-CORP-PO-001',supplier='CRM-CORPORATE-SUPPLIER',total=380000,posting_date=str(today()))),('payment-entry','CRM-CORP-PAY-OUT-001','远衡制造采购付款',dict(purchase_invoice='CRM-CORP-PI-001',supplier='CRM-CORPORATE-SUPPLIER',total=380000,payment_type='Pay',posting_date=str(today()))),('sales-order','CRM-CORP-SO-001','恒远经销销售订单',dict(customer='CRM-CORPORATE-DEALER',total=560000,transaction_date=str(today()))),('sales-invoice','CRM-CORP-SI-001','恒远经销销售发票',dict(sales_order='CRM-CORP-SO-001',customer='CRM-CORPORATE-DEALER',total=560000,posting_date=str(today()))),('payment-entry','CRM-CORP-PAY-IN-001','恒远经销结算回款',dict(sales_invoice='CRM-CORP-SI-001',customer='CRM-CORPORATE-DEALER',total=560000,payment_type='Receive',posting_date=str(today())))],
      nodes=[('shareholder','周衡','股东','customer','CRM-CORPORATE-SHAREHOLDER',20,35,'主体'),('controller','周衡（实控人）','实际控制人','customer','CRM-CORPORATE-CONTROLLER',20,145,'主体'),('group','远衡集团','集团公司','company','CRM-CORPORATE-GROUP',220,90,'主体'),('member','远衡制造','核心企业 / 借款企业','company','CRM-CORPORATE-MEMBER',420,225,'主体'),('supplier','新程材料','上游供应商','supplier','CRM-CORPORATE-SUPPLIER',20,330,'上游'),('po','原料采购订单','采购订单','purchase-order','CRM-CORP-PO-001',220,330,'上游'),('pi','原料采购发票','采购发票','purchase-invoice','CRM-CORP-PI-001',420,35,'上游'),('payout','采购付款','付款流水','payment-entry','CRM-CORP-PAY-OUT-001',620,35,'上游'),('so','经销销售订单','销售订单','sales-order','CRM-CORP-SO-001',620,225,'下游'),('dealer','恒远经销','下游经销商','customer','CRM-CORPORATE-DEALER',820,225,'下游'),('si','经销销售发票','销售发票','sales-invoice','CRM-CORP-SI-001',820,335,'下游'),('payin','经销结算回款','回款流水','payment-entry','CRM-CORP-PAY-IN-001',1020,335,'下游'),('guarantor','远衡担保','担保方','company','CRM-CORPORATE-GUARANTOR',20,540,'融资'),('application','集团融资申请','贷款申请','loan-application','APP-DEMO-2026-0010',220,540,'贷前'),('decision','集团授信决策','风控决策','credit-decision','DEC-DEMO-2026-0010',420,540,'贷中'),('facility','综合授信方案','授信条件','credit-facility','FAC-DEMO-2026-0010',620,540,'贷中'),('loan','流动资金贷款','贷款合同','loan','LOAN-DEMO-2026-0010',820,540,'贷中'),('schedule','首期还款计划','还款计划','loan-repayment-schedule','SCHEDULE-LOAN-DEMO-2026-0010-1',1020,540,'贷后'),('repayment','首期实际还款','回款记录','loan-repayment','PAY-LOAN-DEMO-2026-0010-0',1220,540,'贷后'),('lender','信贷演示机构','贷款机构','company','CRM-CORPORATE-LENDER',1220,35,'融资')],
      edges=[('shareholder','group','持股关系','主体',96,98,['工商登记','公司章程','股东名册'],'持股65%，工商与章程一致'),('controller','group','实际控制关系','主体',98,96,['股权穿透报告','控制协议'],'穿透识别为最终实际控制人'),('group','member','集团归属关系','主体',94,97,['股权结构','集团成员名册'],'集团直接控制核心成员企业'),('supplier','po','供货关系','上游',87,93,['采购合同','采购订单'],'近12月采购36笔，累计456万元'),('po','member','采购关系','上游',86,94,['采购订单','验收记录'],'采购、验收主体一致'),('po','pi','订单开票关系','上游',90,96,['采购订单','采购发票'],'发票与订单金额一致'),('pi','payout','应付结算关系','上游',91,97,['采购发票','银行付款流水'],'对公付款账户匹配'),('member','so','销售关系','下游',84,92,['经销协议','销售订单'],'年度框架协议内持续交易'),('so','dealer','经销关系','下游',82,91,['经销协议','客户确认单'],'核心经销商，合作3年'),('so','si','订单开票关系','下游',89,96,['销售订单','销售发票'],'开票与订单一致'),('si','payin','应收回款关系','下游',93,98,['销售发票','银行回款流水'],'对公回款与应收核销匹配'),('member','application','融资申请关系','贷前',95,97,['融资申请','董事会决议','财务报表'],'申请主体和借款企业一致'),('guarantor','application','担保关系','贷前',85,94,['担保合同','担保决议','抵质押清单'],'集团担保并提供设备抵押'),('lender','decision','授信关系','贷中',94,98,['信用评估','审批意见'],'风险评分720，审批通过'),('application','decision','审批关系','贷中',95,98,['融资申请','集团授信审批记录'],'申请与授信决策编号贯通'),('decision','facility','额度确认关系','贷中',96,98,['综合授信方案','客户确认记录'],'批准额度50万元'),('facility','loan','放款关系','贷中',98,99,['融资合同','放款凭证'],'合同、账户与放款金额一致'),('loan','schedule','计划还款关系','贷后',94,99,['还款计划','融资合同'],'12期还款计划'),('schedule','repayment','实际还款关系','贷后',92,98,['还款计划','还款流水'],'前三期按期足额到账')])}
    graphs={}
    for key,spec in specs.items():
        for kind,name,title,fields in spec['docs']:upsert_doc(kind,name,title,spec['project'],**fields)
        upsert_doc('project','CRM-'+key.upper(),spec['case_name'],spec['project'],status='Open',application=spec['application'])
        graph=dict(title=spec['case_name'],case_key=key,case_name=spec['case_name'],type_name=spec['type_name'],type_description=spec['type_description'],
                   ontology=common,width=1420,height=720,nodes=[],edges=[],summary=dict(identity=0,income=0,credit=0,upstream=0,downstream=0,finance=0,postloan=0))
        for ident,name,typ,route,record_id,x,y,stage in spec['nodes']:
            graph['nodes'].append(dict(id=key+':'+ident,title=name,type=typ,route=route,record_id=record_id,href=f'/app/{route}/{quote(record_id)}',x=x,y=y,stage=stage,main=ident in ('storebiz','member','application','loan'),description=f'{spec["case_name"]}中的{typ}；构造演示数据，可追溯至对应业务条目。'))
            if route in ('customer','company','supplier'):
                upsert_doc(route,record_id,name,spec['project'],application=spec['application'] if ident in ('storebiz','member') else '',description=typ+'；构造演示主体')
        for index,(source,target,label,stage,strength,confidence,evidence_names,metrics) in enumerate(spec['edges']):
            evidences=[]
            for j,name in enumerate(evidence_names):
                ident=f'crm-v3-{key}-{index}-{j}';filename=ident+'.txt'
                content=f'【构造演示材料】\n案例：{spec["case_name"]}\n材料类型：{name}\n关系：{label}\n关系强度：{strength}（{grade(strength)}）\n证据可信度：{confidence}\n业务摘要：{metrics}\n此文件仅用于本地 Demo 演示。\n'
                (root/filename).write_text(content,encoding='utf-8')
                info=dict(id=ident,name=name+'（演示）.txt',path=filename,size=len(content.encode()),type='crm-evidence',time=today().isoformat())
                con.execute('INSERT OR REPLACE INTO records VALUES (?,?,?)',('demo-file',ident,dump(info)))
                evidences.append(dict(title=name+'（演示）',href='/api/demo/files/'+ident))
            graph['edges'].append(dict(source=key+':'+source,target=key+':'+target,label=label,stage=stage,
              strength=dict(score=strength,grade=grade(strength)),confidence=dict(score=confidence,grade='高可信' if confidence>=90 else '已验证' if confidence>=75 else '待补证'),
              metrics=metrics,evidence=evidences,description='关系强度与证据可信度分别计算；点击材料可核对该关系的演示依据。'))
        graph['summary']['upstream']=sum(1 for e in graph['edges'] if e['stage']=='上游')
        graph['summary']['downstream']=sum(1 for e in graph['edges'] if e['stage']=='下游')
        graph['summary']['identity']=sum(1 for e in graph['edges'] if e['stage']=='身份')
        graph['summary']['income']=sum(1 for e in graph['edges'] if e['stage']=='职业收入')
        graph['summary']['credit']=sum(1 for e in graph['edges'] if e['stage']=='信用负债')
        graph['summary']['finance']=sum(1 for e in graph['edges'] if e['stage'] in ('贷前','贷中'))
        graph['summary']['postloan']=sum(1 for e in graph['edges'] if e['stage']=='贷后')
        graphs[key]=graph
    con.execute('INSERT OR REPLACE INTO records VALUES (?,?,?)',('demo-setting','crm-graphs',dump(graphs)))
    return graphs


def upgrade_crm_links(con):
    if not con.execute("SELECT 1 FROM hub_meta WHERE key='crm-finance-v2'").fetchone():
        from business_seed import build
        s=read_raw(con);extra,cases=build(today())
        for key,items in extra.items():
            current=s.setdefault(key,[]);known={(x.get('kind'),x.get('name')) for x in current}
            current.extend(x for x in items if (x.get('kind'),x.get('name')) not in known)
        for case in cases:con.execute('INSERT OR IGNORE INTO records VALUES (?,?,?)',('postloan',case['loan_id'],dump(case)))
        con.execute('INSERT OR REPLACE INTO records VALUES (?,?,?)',('legacy','state',dump(s)))
        con.execute("INSERT OR REPLACE INTO hub_meta VALUES ('crm-finance-v2',?)",(str(today()),))
    if con.execute("SELECT 1 FROM hub_meta WHERE key='crm-natural-v4'").fetchone():return
    s=read_raw(con);graphs=seed_crm(con,s)
    relations=[];seen=set()
    for graph in graphs.values():
        nodes={n['id']:n for n in graph['nodes']}
        for edge in graph['edges']:
            key=(edge['label'],nodes[edge['source']]['type'],nodes[edge['target']]['type'])
            if key in seen:continue
            seen.add(key);relations.append(dict(name=edge['label'],source=key[1],target=key[2],evidence='、'.join(x['title'] for x in edge['evidence'])))
    con.execute('INSERT OR REPLACE INTO records VALUES (?,?,?)',('demo-setting','relations',dump(relations)))
    con.execute('INSERT OR REPLACE INTO records VALUES (?,?,?)',('legacy','state',dump(s)))
    con.execute("INSERT OR REPLACE INTO hub_meta VALUES ('crm-ontology-v3',?)",(str(today()),))
    con.execute("INSERT OR REPLACE INTO hub_meta VALUES ('crm-natural-v4',?)",(str(today()),))


def merge(s,key,row):
    items=s.setdefault(key,[]);idx=next((i for i,x in enumerate(items) if x.get('name')==row['name']),None)
    if idx is None:items.append(row)
    else:items[idx]={**items[idx],**row}


def project_snapshot(con):
    s=copy.deepcopy(read_raw(con));issues=[];as_of=today();posts={}
    for key in COLLECTIONS:
        if isinstance(s.get(key),list):
            s[key]=[x for x in s[key] if x.get('data_source') not in ('贷中工作流','贷后工作流','关联业务生成')]
    for key in COLLECTIONS:s.setdefault(key,[])
    raw=[(k,i,json.loads(p)) for k,i,p in con.execute('SELECT kind,id,payload FROM records ORDER BY rowid')]
    # Expand authoritative midloan records, processing current after history.
    mids=sorted([(k,i,d) for k,i,d in raw if k in ('midloan','midloan-history')],key=lambda x:x[0]=='midloan')
    for kind,ident,d in mids:
        app=d.get('application')
        if not app:continue
        profile=d.get('profile') or {};product=d.get('product') or {};pid='PRJ-'+app
        common=dict(project_id=pid,data_source='贷中工作流',read_only=True)
        merge(s,'applications',dict(name=app,**profile,applicant=profile.get('customer_name'),loan_product=product.get('code'),status='Disbursed' if d.get('loan') else 'Approved' if d.get('terms') else 'Open',**common))
        if d.get('source_ticket'):
            case=d['source_ticket'].get('case_name')
            if case:merge(s,'cases',dict(name=case,**profile,stage='已交接',loan_application=app,**common))
        for source,key,prefix in [('score','scores','SCORE'),('decision','decisions','DEC'),('terms','facilities','FAC'),('contract','contractReviews','CONTRACT'),('opinion','approvalOpinions','OPINION')]:
            value=d.get(source)
            if value:merge(s,key,{**value,'name':prefix+'-'+str(d.get('id',app)),'application':app,'status':'Confirmed' if value.get('confirmed') else 'Completed',**common})
        value=d.get('loan')
        if value:
            merge(s,'loans',dict(name=value['name'],applicant=value.get('customer'),loan_application=app,loan_product=product.get('code'),loan_amount=value.get('amount'),disbursed_amount=value.get('amount'),repayment_periods=value.get('months'),rate_of_interest=value.get('rate'),status='Disbursed',**common))
            merge(s,'disbursements',dict(name=next((r['name'] for r in s['disbursements'] if r.get('loan')==value['name']),'DISB-'+value['name']),loan=value['name'],application=app,amount=value.get('amount'),disbursement_date=str(value.get('time',''))[:10],status='Completed',**common))
    for kind,ident,d in raw:
        if kind!='postloan':continue
        posts[ident]=d;app=d.get('application') or 'UNLINKED-'+ident;pid=next((x.get('project_id') for x in s['applications'] if x['name']==app),None) or 'PRJ-'+app
        common=dict(project_id=pid,data_source='贷后工作流',read_only=True,demo_only=d.get('demo_only',False))
        if not any(x['name']==app for x in s['applications']):
            merge(s,'applications',dict(name=app,applicant=d.get('customer'),loan_amount=d.get('amount'),status='来源快照',source_incomplete=True,**common))
            issues.append(dict(ref=app,message='原始贷前申请缺失；仅展示已有贷后来源快照，不补造审批过程'))
        merge(s,'loans',dict(name=ident,applicant=d.get('customer'),loan_application=app,loan_amount=d.get('amount'),disbursed_amount=d.get('amount'),rate_of_interest=d.get('rate'),repayment_periods=d.get('months'),status='Closed' if d.get('closure') else 'Disbursed',**common))
        merge(s,'disbursements',dict(name=next((r['name'] for r in s['disbursements'] if r.get('loan')==ident),'DISB-'+ident),loan=ident,application=app,amount=d.get('amount'),disbursement_date=d.get('disbursed_at'),status='Completed',**common))
        merge(s,'postloanCases',dict(name='POST-'+ident,loan=ident,applicant=d.get('customer'),status='Closed' if d.get('closure') else 'Active',**common))
        for row in d.get('schedule',[]):
            merge(s,'repaymentSchedules',dict(name=f'SCHEDULE-{ident}-{row["period"]}',loan=ident,**row,**common))
        for index,payment in enumerate(d.get('payments',[])):
            merge(s,'repayments',{**payment,'name':f'PAY-{ident}-{index}','against_loan':ident,'applicant':d.get('customer'),'posting_date':payment.get('received_at'),'amount_paid':payment.get('amount'),'status':'Submitted',**common})
        if d.get('closure'):merge(s,'loanClosures',{**d['closure'],'name':'CLOSE-'+ident,'loan':ident,'status':'Completed',**common})
        for row in d.get('schedule',[]):
            if row.get('due_date','9999')<=as_of.isoformat():merge(s,'accruals',dict(name=f'INT-{ident}-{row["period"]}',loan=ident,applicant=d.get('customer'),posting_date=row['due_date'],interest_amount=row['interest_due'],status='Submitted',**common))
    # Every shell object gets a stable identity; original IDs never change.
    for key,items in s.items():
        if not isinstance(items,list):continue
        for index,row in enumerate(items):
            if not isinstance(row,dict):continue
            if not row.get('name'):row['name']=row.get('id') or row.get('code') or f'LEGACY-{key}-{index+1}'
    for app in s['applications']:
        app.setdefault('project_id','PRJ-'+app['name'])
        merge(s,'genericDocuments',dict(kind='project',name=app['project_id'],title=(app.get('applicant') or app.get('customer_name') or app['name'])+' · 信贷项目',application=app['name'],status=app.get('status','Open'),owner=app.get('owner','经办人'),data_source=app.get('data_source','已有演示记录'),read_only=True))
    byapp={x['name']:x.get('project_id') for x in s['applications']}
    byloan={x['name']:byapp.get(x.get('loan_application')) for x in s['loans']}
    for key,items in s.items():
        if not isinstance(items,list):continue
        for r in items:
            if not isinstance(r,dict):continue
            pid=r.get('project_id') or byapp.get(r.get('application') or r.get('loan_application')) or byloan.get(r.get('loan') or r.get('against_loan'))
            if key=='cases':pid=pid or byapp.get(r.get('loan_application'))
            if pid:r['project_id']=pid
    return s,posts,issues,raw


def link_item(route,row,label=None):
    return dict(route=route,id=row['name'],title=row.get('title') or row.get('applicant') or row.get('customer_name') or row.get('product_name') or row['name'],
                label=label or LABELS.get(route,route),status=row.get('status',''),href=f'/app/{route}/{quote(str(row["name"]))}')


def build_projects(s,posts,issues):
    as_of=today();projects=[];vouchers=[];months={}
    def activity(pid,when,disbursed=0,received=0):
        if not when or when>as_of.isoformat():return
        m=when[:7];months.setdefault(m,[]).append(dict(project=pid,disbursed=yuan(disbursed),received=yuan(received)))
    def voucher(ident,pid,when,lines,ref):
        nonzero=[(a,d,c) for a,d,c in lines if d or c]
        if sum(x[1] for x in nonzero)!=sum(x[2] for x in nonzero):raise ValueError('凭证借贷不平衡')
        vouchers.append(dict(kind='journal-entry',name=ident,title=ref,project_id=pid,status='Submitted',posting_date=when,read_only=True,data_source='关联业务生成',lines=[dict(account=a,debit=yuan(d),credit=yuan(c)) for a,d,c in nonzero]))
    for app in s['applications']:
        pid=app['project_id'];customer=app.get('applicant') or app.get('customer_name') or app['name'];loans=[x for x in s['loans'] if x.get('loan_application')==app['name']]
        p=dict(id=pid,application=app['name'],customer=customer,amount=app.get('loan_amount',0),owner=app.get('owner') or '信贷经办人',stage='信用评估',disbursed=0,paid_principal=0,paid_interest=0,outstanding=0,overdue=0,activity_months=[],links=[],data_source=app.get('data_source','已有演示记录'),progress_href=f'/app/loan-application/{quote(app["name"])}')
        if app.get('source_incomplete'):p['stage']='待核对'
        if any(x.get('application')==app['name'] for x in s['facilities']):p['stage']='待放款'
        disb=paid_principal=paid_interest=overdue=0
        ambiguous = len(loans) > 1
        if ambiguous:
            issues.append(dict(ref=app['name'],message=f'同一申请关联{len(loans)}个历史放款情景，未确认有效情景前不计入财务汇总'))
            p['stage']='待核对';p['progress_href']=f'/app/loan-application/{quote(app["name"])}'
        for loan in loans:
            if ambiguous:continue
            ident=loan['name'];case=posts.get(ident)
            if not case:
                confirmed=next((x for x in s['disbursements'] if x.get('loan')==ident and x.get('status') in ('Completed','已放款','Submitted')),None)
                if confirmed and str(confirmed.get('disbursement_date') or '')<=as_of.isoformat():
                    amount=cents(confirmed.get('amount'));disb+=amount;activity(pid,confirmed.get('disbursement_date'),disbursed=amount);voucher('JV-DISB-'+ident,pid,confirmed.get('disbursement_date'),[('贷款本金',amount,0),('银行存款',0,amount)],'放款 '+ident)
                continue
            if case.get('disbursed_at','9999')>as_of.isoformat():continue
            amount=cents(case['amount']);schedule=case.get('schedule',[])
            if abs(sum(cents(x['principal_due']) for x in schedule)-amount)>1:issues.append(dict(ref=ident,message='还款计划本金与放款金额不一致，需核对'))
            disb+=amount;activity(pid,case['disbursed_at'],disbursed=amount)
            voucher('JV-DISB-'+ident,pid,case['disbursed_at'],[('贷款本金',amount,0),('银行存款',0,amount)],'放款 '+ident)
            payments=[x for x in case.get('payments',[]) if x.get('received_at','9999')<=as_of.isoformat()]
            future=len(case.get('payments',[]))-len(payments)
            if future:issues.append(dict(ref=ident,message=f'{future}笔未来日期回款已从今日统计排除'))
            for index,payment in enumerate(payments):
                principal=cents(payment.get('principal'));interest=cents(payment.get('interest'));total=cents(payment.get('amount'))
                if principal+interest!=total:
                    issues.append(dict(ref=ident,message='回款本金利息拆分不平衡，未纳入财务凭证'));continue
                paid_principal+=principal;paid_interest+=interest;activity(pid,payment['received_at'],received=total)
                voucher(f'JV-PAY-{ident}-{index}',pid,payment['received_at'],[('银行存款',total,0),('贷款本金',0,principal),('利息收入',0,interest)],'回款 '+ident)
            for row in schedule:
                if row.get('due_date','9999')>=as_of.isoformat():continue
                allocated=[x for x in payments if x['period']==row['period']]
                remaining=max(0,cents(row['principal_due'])-sum(cents(x.get('principal')) for x in allocated))+max(0,cents(row['interest_due'])-sum(cents(x.get('interest')) for x in allocated))
                if (as_of-date.fromisoformat(row['due_date'])).days>int(case.get('grace_days',0)):overdue+=remaining
            p['progress_href']=f'/app/repayment-management?loan_id={quote(ident)}'
        p.update(disbursed=yuan(disb),paid_principal=yuan(paid_principal),paid_interest=yuan(paid_interest),outstanding=yuan(max(0,disb-paid_principal)),overdue=yuan(overdue))
        if disb:
            p['stage']='已结清' if paid_principal==disb and overdue==0 else '逾期跟进' if overdue else '正常还款'
            if p['stage']=='逾期跟进' and any(x.get('loan') in {r['name'] for r in loans} and x.get('status') not in ('Cancelled','已取消') for x in s['restructures']):p['stage']='重组跟进'
        if paid_principal>disb:issues.append(dict(ref=app['name'],message='累计已收本金大于已放款本金，需核对'));p['stage']='待核对'
        for key,rt in COLLECTIONS.items():
            for row in s.get(key,[]):
                if not isinstance(row,dict):continue
                route=row.get('kind') if key=='genericDocuments' else rt
                if row.get('project_id')==pid and route not in ('todo','product-rule','project'):p['links'].append(link_item(route,row))
        p['activity_months']=sorted(m for m,items in months.items() if any(x['project']==pid for x in items));projects.append(p)
    linked_cases={x.get('preloan_case') for x in s['applications']}
    for case in s['cases']:
        if case['name'] in linked_cases or case.get('loan_application'):continue
        pid=case.get('project_id') or 'PRJ-'+case['name']
        if any(p['id']==pid for p in projects):continue
        projects.append(dict(id=pid,title=case.get('project_name') or case.get('customer_name') or case['name'],customer=case.get('customer_name') or case['name'],amount=case.get('loan_amount',0),owner=case.get('owner','信贷经办人'),stage='资格初筛' if '资格' in case.get('stage','') else '资料收集',disbursed=0,paid_principal=0,paid_interest=0,outstanding=0,overdue=0,activity_months=[],links=[link_item('credit-preloan-case',case)],data_source=case.get('data_source','已有演示记录'),progress_href=f'/app/credit-preloan-case/{quote(case["name"])}'))
    for row in vouchers:merge(s,'genericDocuments',row)
    for p in projects:
        p['links'] += [link_item('journal-entry',x) for x in vouchers if x['project_id']==p['id']]
        p['links']=list({(x['route'],x['id']):x for x in p['links']}.values());p['link_count']=len(p['links'])
    # Include a continuous six-month trend; older activity remains available too.
    for i in range(6):
        from business_seed import month
        months.setdefault(month(as_of,-i)[:7],[])
    return projects,vouchers,[dict(month=m,items=items) for m,items in sorted(months.items())]


def sync(con):
    initialize(con)
    source=con.execute('SELECT kind,id,payload FROM records ORDER BY kind,id').fetchall()
    fingerprint=hashlib.sha256(('projection-v5'+today().isoformat()+dump(source)).encode()).hexdigest()
    cached=con.execute("SELECT value FROM hub_meta WHERE key='fingerprint'").fetchone()
    if cached and cached[0]==fingerprint:
        return json.loads(con.execute("SELECT value FROM hub_meta WHERE key='snapshot'").fetchone()[0])
    s,posts,issues,raw=project_snapshot(con);projects,vouchers,months=build_projects(s,posts,issues)
    employee_row=con.execute("SELECT payload FROM records WHERE kind='demo-setting' AND id='employees'").fetchone()
    employee_names={e['id']:e['name'] for e in json.loads(employee_row[0])}
    metadata={ident:d for k,ident,d in raw if k=='demo-meta'}
    for project in projects:
        choices=[metadata.get(x['route']+':'+x['id']) for x in project['links']]
        choices=[x for x in choices if x and x.get('owner')]
        if choices:project['owner']=employee_names.get(max(choices,key=lambda x:x.get('updated_at',''))['owner'],'经办人')
        elif project['owner'] in ('Administrator','演示经办人'):project['owner']='信贷经办人'
    con.execute('DELETE FROM business_links');con.execute('DELETE FROM business_entities');con.execute('DELETE FROM finance_entries');con.execute('DELETE FROM source_items')
    entities={}
    for key,rt in COLLECTIONS.items():
        for row in s.get(key,[]):
            if not isinstance(row,dict):continue
            route=row.get('kind') if key=='genericDocuments' else rt
            if not route:continue
            entities[(route,str(row['name']))]=row
            con.execute('INSERT OR REPLACE INTO business_entities VALUES (?,?,?,?,?)',(route,str(row['name']),row.get('project_id'),row.get('data_source','已有记录'),dump(row)))
    for (route,ident),row in entities.items():
        for field,target in REFS.items():
            value=row.get(field)
            if not isinstance(value,(str,int)) or not value:continue
            if field=='project_id' and route=='project' and str(value)==ident:continue
            if (target,str(value)) in entities:
                con.execute('INSERT OR IGNORE INTO business_links VALUES (?,?,?,?,?)',(route,ident,field,target,str(value)))
            else:
                # Human descriptions and embedded snapshot IDs are not foreign keys.
                if str(value).startswith(('DEMO-','ACC-','LOAN-','PRELOAN-','PRJ-','APP-','CASE-','DEC-','FAC-','SNAP-')):
                    issues.append(dict(ref=ident,message=f'{field} 引用未找到：{value}'))
        if route=='journal-entry' and row.get('lines'):
            for i,line in enumerate(row['lines']):con.execute('INSERT INTO finance_entries VALUES (?,?,?,?,?,?,?)',(ident,i,row.get('project_id'),line['account'],row['posting_date'],cents(line['debit']),cents(line['credit'])))
    # Retain every source record and split nested lists into independently indexed rows.
    for kind,ident,payload in raw:
        con.execute('INSERT INTO source_items VALUES (?,?,?,?)',(kind,ident,'$record',dump(payload)))
        for field,value in payload.items() if isinstance(payload,dict) else []:
            if isinstance(value,list):
                for i,item in enumerate(value):con.execute('INSERT OR REPLACE INTO source_items VALUES (?,?,?,?)',(kind,ident,f'{field}/{i}',dump(item)))
    result=dict(state=s,projects=projects,months=months,issues=issues,as_of=today().isoformat())
    for key,value in [('fingerprint',fingerprint),('snapshot',dump(result))]:con.execute('INSERT OR REPLACE INTO hub_meta VALUES (?,?)',(key,value))
    return result


def get_snapshot():
    import workflow as w
    with w.LOCK,w.db() as con:return sync(con)


def query(path,q,actor):
    import workflow as w
    result=get_snapshot();s=result['state']
    if path=='finance':return {k:result[k] for k in ('projects','months','issues','as_of')}
    if path=='entity':
        route=q.get('route',[''])[0];ident=q.get('id',[''])[0]
        with w.db() as con:
            rows=con.execute('SELECT field,target_route,target_id FROM business_links WHERE source_route=? AND source_id=? UNION SELECT field,source_route,source_id FROM business_links WHERE target_route=? AND target_id=?',(route,ident,route,ident)).fetchall()
            links=[]
            for field,rt,rid in rows:
                row=con.execute('SELECT payload FROM business_entities WHERE route=? AND id=?',(rt,rid)).fetchone()
                if row:links.append(dict(**link_item(rt,json.loads(row[0])),relation=LABELS.get(rt,field)))
        return dict(links=links)
    if path=='overview':
        types={'Loan Application':'loan-application','Credit Preloan Case':'credit-preloan-case','Loan':'loan','Lead':'lead'};tasks=[]
        for todo in s['todos']:
            if todo.get('status') in ('Closed','Cancelled','Completed','已完成'):continue
            rt=types.get(todo.get('reference_type'));rid=todo.get('reference_name');project=next((p for p in result['projects'] if p.get('id')==todo.get('project_id') or p.get('application')==rid or any(x['id']==rid for x in p['links'])),None)
            with w.db() as con:exists=con.execute('SELECT 1 FROM business_entities WHERE route=? AND id=?',(rt,rid)).fetchone()
            ref=f'/app/{rt}/{quote(str(rid))}' if exists else None
            tasks.append(dict(description=todo.get('description',todo['name']),owner=todo.get('allocated_to') or todo.get('owner') or '经办人',date=todo.get('date'),reference_name=rid,ref_href=ref,href=project['progress_href'] if project else ref,stage=project['stage'] if project else '待跟进',reason='' if exists else '原始关联条目缺失，请核对'))
        covered={t['reference_name'] for t in tasks}
        for p in result['projects']:
            if p['stage']=='已结清' or p.get('application') in covered or any(x['id'] in covered for x in p['links']):continue
            tasks.append(dict(description=p['customer']+' · '+p['stage'],owner=p['owner'],date='',reference_name=p.get('application') or p['id'],ref_href=p['progress_href'],href=p['progress_href'],stage=p['stage']))
        return dict(tasks=tasks,as_of=result['as_of'])
    if path=='graph':return graph(s,q.get('module',['loans'])[0],q.get('case',['individual'])[0])
    if path=='analytics':
        purchase=q.get('module',[''])[0]=='purchase-analytics';rt='purchase-order' if purchase else 'sales-order';invoice='purchase-invoice' if purchase else 'sales-invoice';orders=[x for x in s['genericDocuments'] if x.get('kind')==rt and x.get('status') not in ('Cancelled','Draft')];payment_rows=[x for x in s['genericDocuments'] if x.get('kind')=='payment-entry' and x.get('status')=='Submitted']
        monthly={};records=[];total=received=0
        for row in orders:
            amount=cents(row.get('total'));party=row.get('supplier') if purchase else row.get('customer');name=next((x.get('title') for x in s['genericDocuments'] if x['name']==party),party or '未指定');invoices=[x for x in s['genericDocuments'] if x.get('kind')==invoice and x.get('purchase_order' if purchase else 'sales_order')==row['name']]
            paid=sum(cents(x.get('total')) for x in payment_rows if x.get(invoice.replace('-','_')) in {r['name'] for r in invoices} and x.get('posting_date','9999')<=today().isoformat());total+=amount;received+=paid
            when=str(row.get('transaction_date') or row.get('posting_date') or today())[:7];m=monthly.setdefault(when,dict(month=when,disbursed=0,received=0));m['disbursed']+=yuan(amount);m['received']+=yuan(paid)
            records.append(dict(**link_item(rt,row),party=name,total=yuan(amount),paid=yuan(paid),month=when))
        return dict(title='采购分析' if purchase else '销售分析',as_of=str(today()),metrics=[dict(label='订单总额',value=yuan(total),currency=True,note='已提交订单'),dict(label='已付款' if purchase else '已回款',value=yuan(received),currency=True,note='关联发票与收付款单'),dict(label='订单数',value=len(orders),currency=False,note='当前数据库记录')],months=list(sorted(monthly.values(),key=lambda r:r['month'])),records=records)
    raise ValueError('查询不存在')


def graph(s,module,case):
    import workflow as w
    if module=='crm':
        with w.db() as con:row=con.execute("SELECT payload FROM records WHERE kind='demo-setting' AND id='crm-graphs'").fetchone()
        value=json.loads(row[0]) if row else {};return value.get(case,value.get('natural',value.get('individual',{})))
    routes=['supplier','purchase-order','stock-entry','purchase-invoice','payment-entry'] if module=='buying' else ['customer','sales-order','delivery-note','sales-invoice','payment-entry'] if module=='selling' else ['credit-preloan-case','loan-application','credit-decision','loan','loan-repayment']
    candidates=[]
    anchor_route='purchase-order' if module=='buying' else 'sales-order'
    anchors=[r for r in s['genericDocuments'] if r.get('kind')==anchor_route][:2]
    anchor_ids={r['name'] for r in anchors}
    party_ids={r.get('supplier') if module=='buying' else r.get('customer') for r in anchors}
    invoices=[r for r in s['genericDocuments'] if r.get('kind') in ('purchase-invoice','sales-invoice') and (r.get('purchase_order') in anchor_ids or r.get('sales_order') in anchor_ids)]
    invoice_ids={r['name'] for r in invoices}
    for rt in routes:
        collection=next((k for k,v in COLLECTIONS.items() if v==rt),None)
        rows=s.get(collection,[]) if collection else [r for r in s['genericDocuments'] if r.get('kind')==rt]
        if module in ('buying','selling'):
            if rt in ('supplier','customer'):rows=[r for r in rows if r['name'] in party_ids]
            elif rt==anchor_route:rows=anchors
            elif rt=='payment-entry':rows=[r for r in rows if r.get('purchase_invoice') in invoice_ids or r.get('sales_invoice') in invoice_ids]
            else:rows=[r for r in rows if r.get('purchase_order') in anchor_ids or r.get('sales_order') in anchor_ids]
        if module=='loans':rows=[r for r in rows if r.get('project_id')=='PRJ-DEMO-2026-0005']
        candidates.extend((rt,x) for x in rows[:2])
    nodes=[]
    for index,rt in enumerate(routes):
        for rowindex,(route,row) in enumerate((x for x in candidates if x[0]==rt)):
            item=link_item(route,row);nodes.append(dict(id=route+':'+row['name'],record_id=row['name'],route=route,title=item['title'],type=LABELS.get(route,{'supplier':'供应商','purchase-order':'采购订单','stock-entry':'入库单','purchase-invoice':'采购发票','payment-entry':'收付款','sales-order':'销售订单','delivery-note':'交付单','sales-invoice':'销售发票'}.get(route,route)),href=item['href'],x=20+index*210,y=40+rowindex*150,main=index in (1,3)))
    known={n['id'] for n in nodes};edges=[]
    for rt,row in candidates:
        for field,target in REFS.items():
            source=target+':'+str(row.get(field,''));dest=rt+':'+row['name']
            if source in known and dest in known:edges.append(dict(source=source,target=dest,label='关联'+LABELS.get(target,''),evidence=[dict(title='来源条目 '+str(row[field]),href='/app/'+target+'/'+quote(str(row[field])))],description='来自数据库的编号引用关系'))
        party=row.get('customer')
        if party and 'customer:'+party in known:edges.append(dict(source='customer:'+party,target=rt+':'+row['name'],label='客户关系',evidence=[]))
    return dict(title={'buying':'采购业务关系图谱','selling':'销售业务关系图谱','loans':'信贷全链路图谱'}[module],nodes=nodes,edges=edges,width=1080,height=380)


def put_state(con,value):
    """Validate newly added / changed links before accepting the whole batch."""
    old=sync(con)['state'];s=copy.deepcopy(value)
    if not isinstance(s,dict):raise ValueError('数据格式无效')
    known=set()
    for key,rt in COLLECTIONS.items():
        items=s.get(key,[])
        if not isinstance(items,list):raise ValueError('集合必须为列表：'+key)
        ids=[]
        for row in items:
            if not isinstance(row,dict) or not row.get('name'):raise ValueError('记录缺少编号：'+key)
            route=row.get('kind') if key=='genericDocuments' else rt;ident=str(row['name']);ids.append((route,ident));known.add((route,ident))
        if len(ids)!=len(set(ids)):raise ValueError('重复编号：'+key)
    for key,rt in COLLECTIONS.items():
        prior={(x.get('kind'),x['name']):x for x in old.get(key,[])}
        for row in s.get(key,[]):
            before=prior.get((row.get('kind'),row['name']))
            if before==row:continue
            if before and before.get('read_only'):
                # Generated rows cannot be overwritten by a stale client snapshot.
                row.clear();row.update(before);continue
            for field,target in REFS.items():
                ref=row.get(field)
                if not isinstance(ref,str) or not ref or before and before.get(field)==ref:continue
                if (target,ref) not in known:raise ValueError(f'{row["name"]} 的 {field} 引用不存在：{ref}')
            if row.get('kind')=='journal-entry':
                lines=row.get('lines')
                if not isinstance(lines,list) or not lines:raise ValueError('会计凭证必须有分录')
                debit=credit=0
                for line in lines:
                    if not isinstance(line,dict) or not line.get('account'):raise ValueError('分录缺少会计科目')
                    d=cents(line.get('debit'));c=cents(line.get('credit'))
                    if d<0 or c<0 or (d==0)==(c==0):raise ValueError('每条分录必须仅有借方或贷方正金额')
                    debit+=d;credit+=c
                if debit!=credit:raise ValueError('会计凭证借贷不平衡，未执行导入')
            for field in ('loan_amount','amount_paid','interest_amount','total','quantity','disbursed_amount'):
                if field in row:
                    try:
                        amount=Decimal(str(row[field]));assert amount.is_finite() and amount>=0
                    except Exception as exc:raise ValueError(f'{row["name"]} 的 {field} 必须为非负数') from exc
    # Keep missing collections rather than deleting unrelated data on an old client.
    for key in COLLECTIONS:s.setdefault(key,old.get(key,[]))
    con.execute('INSERT OR REPLACE INTO records VALUES (?,?,?)',('legacy','state',dump(s)))
    return sync(con)['state']
