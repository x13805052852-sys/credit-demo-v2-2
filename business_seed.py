"""Idempotent, explicitly synthetic linked fixtures for the local demo."""
from copy import deepcopy
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
import calendar


def money(n):
    return float(Decimal(str(n)).quantize(Decimal('.01'), rounding=ROUND_HALF_UP))


def month(d, offset):
    y, m = divmod(d.year * 12 + d.month - 1 + offset, 12)
    return date(y, m + 1, min(d.day, calendar.monthrange(y, m + 1)[1])).isoformat()


def build(as_of):
    import module_catalog
    import postloan
    data = {}
    cases = []
    def add(key, row):
        row.update(demo_only=True, data_source='关联演示数据', owner='信贷经办人')
        data.setdefault(key, []).append(row)
        return row
    def doc(kind, name, title, **fields):
        return add('genericDocuments', dict(kind=kind, name=name, title=title,
                   company='DEMO-COMPANY', status='Submitted', modified=as_of.isoformat(), **fields))
    doc('company', 'DEMO-COMPANY', '信贷演示机构', currency='CNY')
    for number, title in [('1002','银行存款'),('1301','贷款本金'),('1302','应收利息'),('6001','利息收入'),('2202','应付账款'),('1405','库存商品'),('6002','营业收入')]:
        doc('chart-of-accounts', 'DEMO-ACC-'+number, title, account_code=number)
    scenarios = [('林悦', '资料收集', 50000,12,8.8), ('许宁','资格初筛',40000,12,8.8),
                 ('赵澄','信用评估',100000,24,8.8), ('苏禾','待放款',120000,24,8.8),
                 ('沈舟','正常还款',80000,12,8.8), ('韩星','逾期跟进',100000,12,8.8),
                 ('叶青','重组跟进',60000,12,8.8), ('顾安','已结清',30000,6,8.8),
                 ('陈禾','正常还款',200000,12,9.2), ('远衡制造','正常还款',500000,12,9.2)]
    for i, (person, stage, amount, months, rate) in enumerate(scenarios, 1):
        suffix=f'DEMO-2026-{i:04d}'
        lead='LEAD-'+suffix; case='CASE-'+suffix; app='APP-'+suffix; loan='LOAN-'+suffix
        project='PRJ-'+suffix; customer='CUSTOMER-'+suffix
        common=dict(project_id=project, customer_id=customer)
        product='DEMO-BIZ' if i>=9 else 'DEMO-SALARY'
        product_name='小微经营贷' if i>=9 else '稳薪信用贷'
        doc('customer',customer,person,project_id=project,customer_group='演示个人客户',phone='',description='构造的演示人物')
        doc('project',project,person+' · 信贷项目',stage=stage,customer=customer,application=app if i>2 else '',total=amount)
        add('leads',dict(name=lead,lead_name=person,status='Open' if i<3 else 'Converted',source='关联演示',**common))
        profile=dict(customer_name=person,phone='',customer_segment='business' if i>=9 else 'salaried',purpose='经营周转' if i>=9 else '消费',annual_income=2400000 if i==10 else 600000 if i==9 else 240000,
                     monthly_debt=2000,work_years=5,credit_years=6,prior_default=0,loan_amount=amount,repayment_periods=months,consent=True)
        add('cases',dict(name=case,**profile,stage=stage,lead=lead,selected_product=product,materials=[],recommendations=[],**common))
        if i>2:
            add('applications',dict(name=app,**profile,applicant=person,preloan_case=case,loan_product=product,
                status='Open' if i==3 else 'Approved',company='DEMO-COMPANY',modified=as_of.isoformat(),**common))
            add('snapshots',dict(name='SNAP-'+suffix,application=app,preloan_case=case,status='Ready',captured_at=as_of.isoformat(),**common))
        if i>3:
            decision='DEC-'+suffix
            add('scores',dict(name='SCORE-'+suffix,application=app,snapshot='SNAP-'+suffix,model_name='关联演示样例',risk_score=720,status='Completed',**common))
            add('policyRuns',dict(name='POLICY-'+suffix,application=app,score='SCORE-'+suffix,result='通过',status='Completed',**common))
            add('decisions',dict(name=decision,application=app,snapshot='SNAP-'+suffix,outcome='APPROVE',suggested_limit=amount,suggested_rate=rate,risk_score=720,risk_grade='B',**common))
            add('facilities',dict(name='FAC-'+suffix,application=app,decision=decision,product=product,approved_amount=amount,periods=months,annual_rate=rate,status='Confirmed',**common))
            add('contractReviews',dict(name='CONTRACT-'+suffix,application=app,facility='FAC-'+suffix,principal=amount,status='Completed',**common))
            add('approvalOpinions',dict(name='OPINION-'+suffix,application=app,decision=decision,facility='FAC-'+suffix,recommendation='演示通过',status='Generated',**common))
            add('loans',dict(name=loan,applicant=person,loan_application=app,credit_decision=decision,loan_product=product,loan_amount=amount,
                rate_of_interest=rate,repayment_periods=months,status='Sanctioned' if i==4 else 'Closed' if i==8 else 'Disbursed',disbursed_amount=0 if i==4 else amount,**common))
        if i>=5:
            start=date.fromisoformat(month(as_of,-8 if i==8 else -3)); balance=Decimal(amount);r=Decimal(str(rate))/1200
            payment=(balance*r/(1-(1+r)**(-months))).quantize(Decimal('.01'),rounding=ROUND_HALF_UP)
            schedule=[]
            for k in range(1,months+1):
                interest=(balance*r).quantize(Decimal('.01'),rounding=ROUND_HALF_UP)
                principal=balance if k==months else min(balance,payment-interest)
                balance-=principal
                schedule.append(dict(period=k,principal=float(principal),interest=float(interest),payment=float(principal+interest),balance=float(balance),due_date=month(start,k),status='待还款'))
            upstream=dict(application=app,demo_only=True,demo_scenario='CLOSED' if i==8 else 'OVERDUE' if i in (6,7) else 'NORMAL',
                loan=dict(name=loan,application=app,customer=person,product=product_name,amount=amount,rate=rate,months=months,status='已放款',time=start.isoformat(),schedule=schedule),
                terms=dict(amount=amount,months=months,rate=rate,customer=person,product=product_name),profile=profile)
            pl=postloan.new_case(upstream)
            paid_periods=months if i==8 else 3 if i in (5,9,10) else 1
            for row in pl['schedule'][:paid_periods]:
                pl['payments'].append(dict(period=row['period'],amount=row['total_due'],principal=row['principal_due'],interest=row['interest_due'],received_at=row['due_date'],reference=f'DEMO-PAY-{i}-{row["period"]}',channel='构造演示',operator='演示经办人'))
            if i==8:
                pl['closure']=dict(as_of=pl['schedule'][-1]['due_date'],certificate_no='DEMO-CLOSE-0008',note='构造的结清样例')
            if i==7:
                add('restructures',dict(name='RESTRUCT-'+suffix,loan=loan,applicant=person,reason='演示延期申请',new_tenure=18,status='Draft',**common))
            cases.append(pl)
            add('disbursements',dict(name='DISB-'+suffix,loan=loan,application=app,amount=amount,disbursement_date=start.isoformat(),status='Completed',**common))
        target_type='Credit Preloan Case' if i<=2 else 'Loan Application' if i<=4 else 'Loan'
        target=case if i<=2 else app if i<=4 else loan
        if i!=8:
            add('todos',dict(name='TODO-'+suffix,description=person+' · '+stage,priority='High' if i in (6,7) else 'Medium',status='Open',date=as_of.isoformat(),allocated_to='演示经办人',reference_type=target_type,reference_name=target,**common))
    # One connected procurement → stock → sales → invoices → payment example.
    doc('supplier','DEMO-SUP-01','演示设备供应商')
    doc('warehouse','DEMO-WH-01','演示中心仓',warehouse_type='仓库')
    doc('item','DEMO-ITEM-01','演示办公设备',stock_uom='台',item_group='办公设备')
    doc('purchase-order','DEMO-PO-01','办公设备采购',supplier='DEMO-SUP-01',item='DEMO-ITEM-01',warehouse='DEMO-WH-01',quantity=10,total=20000,transaction_date=month(as_of,-1),schedule_date=month(as_of,-1))
    doc('purchase-invoice','DEMO-PI-01','设备采购发票',purchase_order='DEMO-PO-01',supplier='DEMO-SUP-01',total=20000,outstanding_amount=0,posting_date=month(as_of,-1))
    doc('stock-entry','DEMO-ST-01','采购入库',purchase_order='DEMO-PO-01',item='DEMO-ITEM-01',to_warehouse='DEMO-WH-01',quantity=10,entry_type='采购入库',posting_date=month(as_of,-1))
    doc('sales-order','DEMO-SO-01','演示设备销售',customer='CUSTOMER-DEMO-2026-0005',item='DEMO-ITEM-01',quantity=2,total=6000,transaction_date=as_of.isoformat(),delivery_date=as_of.isoformat(),project_id='PRJ-DEMO-2026-0005')
    doc('delivery-note','DEMO-DN-01','设备交付',sales_order='DEMO-SO-01',warehouse='DEMO-WH-01',item='DEMO-ITEM-01',quantity=2,project_id='PRJ-DEMO-2026-0005')
    doc('sales-invoice','DEMO-SI-01','设备销售发票',sales_order='DEMO-SO-01',customer='CUSTOMER-DEMO-2026-0005',total=6000,outstanding_amount=0,posting_date=as_of.isoformat(),project_id='PRJ-DEMO-2026-0005')
    doc('payment-entry','DEMO-PE-01','支付设备采购款',purchase_invoice='DEMO-PI-01',supplier='DEMO-SUP-01',total=20000,payment_type='Pay',posting_date=as_of.isoformat())
    doc('payment-entry','DEMO-PE-02','收取设备销售款',sales_invoice='DEMO-SI-01',customer='CUSTOMER-DEMO-2026-0005',total=6000,payment_type='Receive',posting_date=as_of.isoformat(),project_id='PRJ-DEMO-2026-0005')
    # Other menu destinations get explicit configuration records, not invented
    # business totals. Their relationship to the same company is inspectable.
    used={r['kind'] for r in data['genericDocuments']}
    live={'Lead','Loan Product','Loan Application','Loan','Loan Repayment','Loan Interest Accrual','Loan Restructure','Loan Write Off','Credit Decision','Credit Preloan Case'}
    for workspace in module_catalog.workspaces().values():
        for label in dict.fromkeys([x[0] for x in workspace['shortcuts']]+[x for values in workspace['groups'].values() for x in values]):
            kind=module_catalog.route_from_label(label)
            if kind in used or label in live:continue
            used.add(kind)
            title=module_catalog.translated_labels().get(label,label)
            doc(kind,'DEMO-CONFIG-'+kind.upper(),title+' · 演示配置',status_override='Enabled',description='关联演示机构的配置/报表入口样例；业务统计从关联单据计算，不使用此配置数量充当业务指标。')
    return data,cases
