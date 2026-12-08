"""Local, deterministic midloan demonstration; no remote risk model claims."""
import copy,json,math,hashlib,uuid,base64,re
from pathlib import Path
from urllib.request import urlopen
import os
import workflow as w
import model_runtime

def state():
    with w.db() as c:d=w.load(c,'midloan','current') or {}
    # Older local demo records used a simulation prefix in the loan status.
    # Normalize the response while retaining the historical stored record.
    if d.get('loan') and '模拟' in str(d['loan'].get('status','')):
        d=copy.deepcopy(d)
        d['loan']['status']=d['loan']['status'].replace('模拟','')
    return d
def put(d):
    with w.db() as c:w.save(c,'midloan','current',d)
    return d
def record(d,action,**details):
    d.setdefault('history',[]).append(dict(action=action,time=w.now(),revision=d['revision'],**details))
def intake(body):
    # A standalone package accepts a handoff JSON without any preloan service.
    # An optional upstream URL remains available for deployments that connect stages.
    source=body.get('source') if isinstance(body,dict) and 'source' in body else body
    if not isinstance(source,dict) or not source.get('handoff'):
        upstream=os.getenv('PRELOAN_API_URL','').strip()
        if not upstream:
            raise ValueError('请导入贷前交接 JSON，或配置 PRELOAN_API_URL 后接收工单')
        try:
            with urlopen(upstream,timeout=8) as r:source=json.load(r)
        except Exception as exc:
            raise ValueError('无法读取贷前交接接口：'+str(exc)) from exc
    # Files referenced by the handoff must be present before a new case can be
    # accepted; otherwise the UI would show a document that cannot be opened.
    documents=source.get('documents') or []
    missing=[]
    for document in documents:
        filename=str(document.get('path') or '')
        root=(w.DATA/'attachments').resolve()
        path=(root/filename).resolve()
        if not filename or Path(filename).name!=filename or not path.is_relative_to(root) or not path.is_file():
            missing.append(str(document.get('name') or filename or document.get('id') or '未命名附件'))
    if missing:
        raise ValueError('交接资料缺少附件文件，请先放入 data/attachments：'+'、'.join(missing))
    return accept(source)
def accept(source):
    if not source.get('handoff'):raise ValueError('贷前尚未完成，请先完成资格筛选并生成贷款申请')
    old=state();app=source['handoff']['application']
    if old.get('application')==app:return old
    if old:
        with w.db() as c:w.save(c,'midloan-history',old['id'],old)
    d=dict(id='MID-'+uuid.uuid4().hex[:8].upper(),application=app,ticket=source['ticket']['name'],profile=copy.deepcopy(source['ticket']['profile']),product=copy.deepcopy(source['ticket']['product']),documents=copy.deepcopy(source['documents']),source_documents=copy.deepcopy(source['documents']),source_time=source['handoff']['confirmed_at'],revision=1,score=None,decision=None,terms=None,history=[],source_ticket=copy.deepcopy(source['ticket']),source_qualification=copy.deepcopy(source.get('qualification') or {}))
    d['original']=copy.deepcopy(d['profile']);record(d,'接收贷前申请');return put(d)
def current():
    d=state()
    if not d:raise ValueError('请先接收贷前申请')
    return d

def ensure_open(d):
    if d.get('decision',{} ) and d['decision'].get('confirmed') and d['decision']['outcome']=='拒绝':
        raise ValueError('申请已拒绝并结束，不能继续办理')
def edit(body):
    with w.LOCK:
        d=current()
        ensure_open(d)
        if d.get('terms'):raise ValueError('授信条件已确认，不能修改本次申请')
        p=copy.deepcopy(d['profile'])
        for key in w.NUMERIC:
            if key in body:
                value=float(body[key])
                if not math.isfinite(value) or value<0:raise ValueError(w.FIELDS[key]+'需为有效非负数')
                p[key]=value
        errors=w.validation(dict(profile=p,documents=d['documents']))
        if errors:raise ValueError('；'.join(errors))
        if p==d['profile']:return d
        d.setdefault('runs',[]).append(dict(revision=d['revision'],profile=d['profile'],score=d['score'],decision=d['decision']))
        d.update(profile=p,revision=d['revision']+1,score=None,decision=None,terms=None);record(d,'保存独立情景输入');return put(d)
def correct_application(body):
    """Correct the working copy while retaining the handed-off snapshot."""
    with w.LOCK:
        d=current()
        if d.get('terms') or (d.get('decision') or {}).get('confirmed'):
            raise ValueError('本轮授信结果已确认，请先开启新一轮评估再修正申请资料')
        reason=str(body.get('reason') or '').strip()
        if not reason:raise ValueError('请填写资料修正原因')
        p=copy.deepcopy(d['profile']);changes={}
        for key in w.FIELDS:
            if key not in body:continue
            value=body[key]
            if key in w.NUMERIC:
                try:value=float(value)
                except (ValueError,TypeError):raise ValueError(w.FIELDS[key]+'必须填写数字')
                if not math.isfinite(value) or value<0:raise ValueError(w.FIELDS[key]+'必须为有效非负数')
            else:value=str(value).strip()
            if value!=p.get(key):changes[key]=dict(before=p.get(key),after=value);p[key]=value
        categories=body.get('document_categories') or {}
        if not isinstance(categories,dict):raise ValueError('材料分类格式无效')
        docs=copy.deepcopy(d['documents']);document_changes={}
        known_ids={str(item.get('id')) for item in docs}
        if any(str(ident) not in known_ids for ident in categories):raise ValueError('材料不存在，请重新读取申请资料')
        for item in docs:
            ident=str(item.get('id'))
            if ident not in categories:continue
            category=categories[ident]
            if category not in w.CATEGORIES:raise ValueError('请选择有效材料类别')
            if category!=item['category']:
                document_changes[ident]=dict(name=item.get('name'),before=item['category'],after=category)
                item['category']=category
        errors=w.validation(dict(profile=p,documents=docs))
        if errors:raise ValueError('；'.join(errors))
        if not changes and not document_changes:raise ValueError('没有发现需要修正的字段')
        if document_changes:changes['材料类别']=document_changes
        d.setdefault('runs',[]).append(dict(revision=d['revision'],profile=copy.deepcopy(d['profile']),documents=copy.deepcopy(d['documents']),score=d.get('score'),decision=d.get('decision')))
        d.update(profile=p,documents=docs,revision=d['revision']+1,score=None,decision=None,terms=None)
        d.setdefault('corrections',[]).append(dict(time=w.now(),revision=d['revision'],reason=reason,changes=changes))
        record(d,'人工核对并修正申请资料')
        return put(d)
def payment(amount,months,rate):
    r=rate/1200
    return amount/months if not r else amount*r/(1-(1+r)**(-months))
def calculate(d):
    p=d['profile'];product=d['product'];errors=w.validation(dict(profile=p,documents=d['documents']))
    if errors:raise ValueError('；'.join(errors))
    monthly=p['annual_income']/12
    pay=payment(p['loan_amount'],p['repayment_periods'],product['rate'])
    ratio=(p['monthly_debt']+pay)/monthly*100
    values=dict(annual_income=p['annual_income'],debt_ratio=ratio/100,
                credit_years=p['credit_years'],prior_default=p['prior_default'],
                loan_to_income=p['loan_amount']/p['annual_income'])
    if values['debt_ratio']>1:raise ValueError('综合偿债比例超过100%，请返回工单核对收入、负债和申请条件')
    if values['loan_to_income']>10:raise ValueError('申请金额与年收入比例异常，请返回工单核对')
    try:
        result=model_runtime.infer(values)
    except ImportError as exc:
        raise ValueError('评分模型依赖在部署环境不可用（vendor-libs 需与运行时 Python 3.12 / x86_64 匹配）：'+str(exc))
    required={'identity','bank','business' if p['customer_segment']=='business' else 'income','purpose'}
    covered=required&{f['category'] for f in d['documents'] if f['status']!='failed'}
    missing=[w.CATEGORIES[k] for k in sorted(required-covered)]
    # The existing decision engine consumes a 0-100 index. This is a declared,
    # monotonic transformation of the executable model score, not a second score.
    total=round(max(0,min(100,(result['model_score']-300)/5.2)))
    out_of_range=[]
    if p['annual_income']>350000:out_of_range.append('年收入超出演示模型训练范围')
    if values['debt_ratio']>.85:out_of_range.append('综合偿债比例超出演示模型训练范围')
    if p['credit_years']>=25:out_of_range.append('信用历史超出演示模型训练范围')
    if p['prior_default']>2:out_of_range.append('历史违约次数超出演示模型训练范围')
    if values['loan_to_income']>1.4:out_of_range.append('申请金额/年收入超出演示模型训练范围')
    events=[dict(title='读取申请工单',detail=f'{d["application"]}；输入版本 {d["revision"]}；客户 {p["customer_name"]}'),
            dict(title='校验并衍生模型输入',detail=f'年收入 {p["annual_income"]:,.0f} 元；综合偿债比例 ({p["monthly_debt"]:,.2f}+{pay:,.2f})÷{monthly:,.2f}={ratio:.2f}%；申请金额/年收入={values["loan_to_income"]:.4f}'),
            dict(title='加载 hscredit 模型',detail=f'模型 {result["model_version"]}；hscredit {result["hscredit_version"]}；训练数据：合成样本')]
    for item in result['trace']:
        events.append(dict(title=item['label']+'：分箱与 WOE',detail=f'输入 {item["input"]:g} → 分箱 {item["bin"]} → WOE {item["woe"]:+.5f} → log-odds 贡献 {item["log_odds_contribution"]:+.5f}'))
    events.extend([dict(title='执行逻辑回归预测',detail=f'模型预测值 {result["demo_risk_probability"]:.6f}；仅为合成样本标签的演示输出'),
                   dict(title='换算与保存结果',detail=f'hscredit 演示评分 {result["model_score"]}/850；策略用指数 {total}/100；模型版本及输入版本已留存')])
    return dict(total=total,grade='正常评估区间' if total>=80 else '复核区间' if total>=65 else '重点复核区间' if total>=50 else '高风险区间',
                factors=[],monthly_income=monthly,payment=pay,dti=ratio,missing=missing,
                events=events,revision=d['revision'],time=w.now(),out_of_range=out_of_range,**result)

def score(body):
    with w.LOCK:
        d=current()
        ensure_open(d)
        if d.get('terms'):raise ValueError('授信条件已确认')
        d.update(score=calculate(d),decision=None);record(d,'完成信用评估');return put(d)

def preview_score(body):
    """Run the same model on temporary inputs without changing the application."""
    d=copy.deepcopy(current())
    fields={'annual_income','monthly_debt','credit_years','prior_default','loan_amount'}
    for key in fields:
        if key not in body:continue
        try:value=float(body[key])
        except (ValueError,TypeError):raise ValueError(w.FIELDS[key]+'必须填写数字')
        if not math.isfinite(value) or value<0:raise ValueError(w.FIELDS[key]+'必须为有效非负数')
        d['profile'][key]=value
    result=calculate(d)
    result['events'][-1]=dict(title='换算试算结果',detail=f'hscredit 演示评分 {result["model_score"]}/850；策略用指数 {result["total"]}/100；本次试算未写入工单')
    return dict(score=result,profile={key:d['profile'][key] for key in fields},
                baseline=d.get('score'),application=d['application'],revision=d['revision'],saved=False)

def restart_score(body):
    """Start another local evaluation without changing a concluded round."""
    with w.LOCK:
        old=current()
        if not old.get('terms') and not (old.get('decision') or {}).get('confirmed'):
            old.update(score=calculate(old),decision=None)
            record(old,'完成信用评估')
            return put(old)
        new=copy.deepcopy(old)
        new['id']='MID-'+uuid.uuid4().hex[:8].upper()
        new['previous_run']=old['id']
        new['revision']=old['revision']+1
        for key in ('score','decision','terms','contract','opinion','loan'):
            new[key]=None
        new['history']=[]
        new['score']=calculate(new)
        record(new,'开启新一轮信用风险评估')
        with w.db() as c:w.save(c,'midloan-history',old['id'],old)
        return put(new)

def amount_options(d,decision):
    """Expose transparent, bounded choices for the current credit decision."""
    cap=decision['cap'];minimum=decision['minimum'];requested=d['profile']['loan_amount']
    permitted=decision['outcome']!='拒绝' and not decision['hard_fail'] and cap>=minimum
    conservative=math.floor(cap*.8/100)*100
    return [
        dict(code='policy',label='策略可支持额度',amount=cap,available=permitted,
             explanation='按产品上限、申请金额和偿债能力测算的可支持额度'),
        dict(code='requested',label='客户申请额度',amount=requested,
             available=permitted and minimum<=requested<=cap,
             explanation='仅在申请额度处于本次可支持范围内时可选'),
        dict(code='conservative',label='审慎额度',amount=conservative,
             available=permitted and minimum<=conservative<=cap,
             explanation='本次可支持额度的80%，向下取整至百元，仅供人工比较'),
        dict(code='manual',label='人工调整',amount=None,available=permitted,
             explanation='审批人员填写额度及调整原因，仍须符合本次额度上下限'),
    ]

def _choose_amount(d,option,raw_amount,note):
    v=d['decision']
    choices={item['code']:item for item in amount_options(d,v)}
    if option not in choices:raise ValueError('请选择有效的额度方案')
    choice=choices[option]
    if not choice['available']:raise ValueError('当前决策不能选择该额度方案')
    if option=='manual':
        if raw_amount is None or str(raw_amount).strip()=='':raise ValueError('请填写人工调整额度')
        if not note:raise ValueError('请填写人工调整原因')
        amount=raw_amount
    else:
        amount=choice['amount']
        if raw_amount is not None and str(raw_amount).strip()!='':
            try:requested_amount=float(raw_amount)
            except (TypeError,ValueError):raise ValueError('额度必须为有效数字')
            if not math.isfinite(requested_amount) or requested_amount!=amount:
                raise ValueError('所选方案额度与测算结果不一致')
    try:amount=float(amount)
    except (TypeError,ValueError):raise ValueError('额度必须为有效数字')
    if not math.isfinite(amount) or not v['minimum']<=amount<=v['cap']:
        raise ValueError(f'额度须在{v["minimum"]}至{v["cap"]}元之间')
    previous=v.get('amount_selection')
    selection=dict(option=option,label=choice['label'],amount=amount,note=note,
                   time=w.now(),revision=d['revision'])
    adjustment=dict(**selection,previous_option=previous['option'] if previous else None,
                    previous_amount=previous['amount'] if previous else None)
    v['amount_selection']=selection
    v.setdefault('adjustments',[]).append(adjustment)
    record(d,'选择授信额度方案',option=option,amount=amount,note=note,
           previous_option=adjustment['previous_option'],previous_amount=adjustment['previous_amount'])
    return selection

def choose_amount(body):
    with w.LOCK:
        d=current();v=d.get('decision')
        ensure_open(d)
        if not v or v['revision']!=d['revision']:raise ValueError('请先完成有效决策')
        if d.get('terms') or v.get('confirmed'):raise ValueError('授信条件已确认，不能调整额度')
        option=str(body.get('option') or '').strip()
        note=str(body.get('note') or '').strip()
        _choose_amount(d,option,body.get('amount'),note)
        return put(d)

def decide(body):
    with w.LOCK:
        d=current();s=d.get('score')
        ensure_open(d)
        if d.get('terms'):raise ValueError('授信条件已确认')
        if not s or s['revision']!=d['revision'] or not s.get('model_version'):raise ValueError('请先运行当前版本 hscredit 信用风险评估')
        p=d['profile'];r=next(x for x in w.RULES if x['code']==d['product']['code'])
        checks=[('客户类型',p['customer_segment']==r['segment'],f'{p["customer_segment"]} / {r["segment"]}'),('贷款用途',p['purpose'] in r['purposes'],p['purpose']+' / '+ '、'.join(r['purposes'])),('申请期限',r['months'][0]<=p['repayment_periods']<=r['months'][1],f'{p["repayment_periods"]:g}个月 / {r["months"]}'),('收入准入',p['annual_income']>=r['income'],f'{p["annual_income"]:g}元 / ≥{r["income"]}元'),('工作经营年限',p['work_years']>=r['work'],f'{p["work_years"]:g}年 / ≥{r["work"]}年'),('信用历史',r['credit'][0]<=p['credit_years']<=r['credit'][1],f'{p["credit_years"]:g}年 / {r["credit"]}'),('违约限制',p['prior_default']<=r['defaults'],f'{p["prior_default"]:g}次 / ≤{r["defaults"]}次')]
        available=max(0,s['monthly_income']*r['dti']/100-p['monthly_debt']);unit=payment(1,p['repayment_periods'],r['rate']);cap=math.floor(min(p['loan_amount'],r['amount'][1],available/unit)/100)*100
        failed=[x[0] for x in checks if not x[1]]
        if failed:outcome='拒绝';reason='产品准入不符合：'+'、'.join(failed)
        elif s.get('out_of_range'):outcome='人工复核';reason='模型训练范围外，需人工复核：'+'、'.join(s['out_of_range'])
        elif s['total']<50:outcome='拒绝';reason='模型评分换算的策略用指数低于50，建议拒绝'
        elif s['missing']:outcome='人工复核';reason='资料覆盖不足：'+'、'.join(s['missing'])
        elif s['total']<80:outcome='人工复核';reason=f'模型评分换算的策略用指数 {s["total"]}，进入人工复核'
        elif cap<r['amount'][0]:outcome='人工复核';reason='可支持额度低于产品最低额度'
        elif cap<p['loan_amount']:outcome='降额';reason='按产品额度与偿债比例上限调整额度'
        else:outcome='通过';reason='准入、评分及额度条件满足本次规则'
        events=[dict(title='读取有效评分',detail=f'hscredit 模型 {s["model_score"]}/850；策略用指数 {s["total"]}/100；输入版本{s["revision"]}')]+[dict(title=x[0],detail=('符合：' if x[1] else '不符合：')+x[2]) for x in checks]+[dict(title='测算可支持额度',detail=f'可承担月供=max(0, {s["monthly_income"]:.2f} × {r["dti"]}% − {p["monthly_debt"]:.2f})={available:.2f}元；等额本息反推后与申请额、产品上限取最小并向下取整100元：{cap:,.0f}元'),dict(title='形成决策',detail=outcome+'：'+reason)]
        previous=d.get('decision') or {}
        v=dict(outcome=outcome,reason=reason,cap=cap,minimum=r['amount'][0],rate=r['rate'],months=p['repayment_periods'],events=events,hard_fail=bool(failed),revision=d['revision'],confirmed=False,time=w.now())
        v['amount_options']=amount_options(d,v)
        if previous.get('revision')==d['revision']:
            v['adjustments']=previous.get('adjustments',[])
            selection=previous.get('amount_selection')
            if selection and any(x['code']==selection['option'] and x['available'] and
                                 (x['amount'] is None or x['amount']==selection['amount']) for x in v['amount_options']) and \
                    v['minimum']<=selection['amount']<=v['cap']:
                v['amount_selection']=selection
        d['decision']=v;record(d,'完成授信决策');return put(d)
def confirm(body):
    with w.LOCK:
        d=current();v=d.get('decision')
        if not v or v['revision']!=d['revision']:raise ValueError('请先完成有效决策')
        if d.get('terms') or v.get('confirmed'):return d
        action=body.get('outcome');note=str(body.get('note','')).strip()
        if v['outcome']=='拒绝' and action!='拒绝':raise ValueError('当前决策为拒绝，不能直接通过')
        if action=='拒绝':
            if not note:raise ValueError('请填写拒绝原因')
            v.update(outcome='拒绝',confirmed=True,note=note);record(d,'确认拒绝并结束');return put(d)
        if v['outcome']=='人工复核' and not note:raise ValueError('请填写复核意见')
        if v['hard_fail']:raise ValueError('准入不符合，不能直接通过')
        selection=v.get('amount_selection')
        supplied=body.get('amount')
        if selection:
            amount=selection['amount']
            if supplied is not None and str(supplied).strip()!='':
                try:final_amount=float(supplied)
                except (TypeError,ValueError):raise ValueError('确认额度必须为有效数字')
                if not math.isfinite(final_amount):raise ValueError('确认额度必须为有效数字')
                if final_amount!=amount:
                    _choose_amount(d,'manual',final_amount,str(body.get('amount_reason') or note).strip())
                    selection=v['amount_selection'];amount=selection['amount']
        else:
            try:amount=float(supplied)
            except (TypeError,ValueError):raise ValueError('请先选择额度方案')
            if not math.isfinite(amount):raise ValueError('确认额度必须为有效数字')
            option='policy' if amount==v['cap'] else 'manual'
            _choose_amount(d,option,amount,str(body.get('amount_reason') or note).strip())
            selection=v['amount_selection']
        if not v['minimum']<=amount<=v['cap']:raise ValueError(f'确认额度须在{v["minimum"]}至{v["cap"]}元之间')
        if body.get('acknowledged') is not True:raise ValueError('请确认本次授信条件')
        v.update(confirmed=True,note=note)
        d['terms']=dict(name='TERMS-'+uuid.uuid4().hex[:8].upper(),application=d['application'],customer=d['profile']['customer_name'],product=d['product']['name'],amount=amount,amount_option=selection['option'],amount_reason=selection['note'],months=v['months'],rate=v['rate'],payment=round(payment(amount,v['months'],v['rate']),2),note=note,time=w.now());record(d,'确认授信条件',option=selection['option'],amount=amount,note=note);return put(d)

def contract(body):
    with w.LOCK:
        d=current();t=d.get('terms')
        if not t:raise ValueError('请先确认授信方案')
        if d.get('contract'):return d
        clauses=[
            ('借款人与申请关联',f'借款人：{t["customer"]}；贷款申请：{d["application"]}。'),
            ('贷款产品与用途',f'产品：{t["product"]}；用途：{d["profile"]["purpose"]}；用途变更须重新核实。'),
            ('授信金额与期限',f'本金人民币{t["amount"]:,.2f}元，期限{t["months"]:g}个月，以确认授信方案为依据。'),
            ('利率与计息',f'参考年利率{t["rate"]}%；按月等额本息，参考月供{t["payment"]:,.2f}元；尾期按剩余本金调整。'),
            ('放款前提','授信条件、合同核对、审批意见依次确认后才可办理放款。'),
            ('还款义务','按生成的分期计划偿还本金与利息；实际扣款以支付系统记录为准。'),
            ('提前还款与费用','提前还款费用、其他服务费用尚未约定，需人工核实，不自动计算。'),
            ('逾期与违约','逾期利率及违约金尚未约定，需人工核实；不自动作出真实催收处置。'),
            ('信息使用与争议处理','信息仅用于已授权的申请处理；争议解决方式待实际合同确定。')]
        d['contract']=dict(name='CONTRACT-'+uuid.uuid4().hex[:8].upper(),application=d['application'],terms=t['name'],clauses=[dict(title=a,text=b) for a,b in clauses],risks=['提前还款与其他费用未约定','逾期利率及违约金未约定','争议解决方式待确定'],confirmed=False,time=w.now())
        record(d,'生成关联授信条件的合同及风险摘要');return put(d)

def contract_confirm(body):
    with w.LOCK:
        d=current();c=d.get('contract')
        if not c:raise ValueError('请先生成并核对合同')
        if c['confirmed']:return d
        note=str(body.get('note','')).strip()
        if body.get('acknowledged') is not True or not note:raise ValueError('请填写风险处理说明并确认合同核对')
        c.update(confirmed=True,note=note,confirmed_at=w.now());record(d,'确认合同核对');return put(d)

_CONTRACT_FIELD_PATTERN=re.compile(r'\{\{\s*([^{}]+?)\s*\}\}')

def _contract_template_fields(d):
    p=d['profile'];t=d['terms']
    amount=f'{t["amount"]:,.2f}';months=f'{int(t["months"])}';rate=f'{t["rate"]}%'
    payment_amount=f'{t["payment"]:,.2f}'
    return {
        '借款人':str(t['customer']),'客户姓名':str(t['customer']),'贷款申请编号':str(d['application']),
        '授信编号':str(t['name']),'贷款产品':str(t['product']),'产品':str(t['product']),
        '贷款用途':str(p['purpose']),'申请金额':f'{p["loan_amount"]:,.2f}',
        '授信金额':amount,'贷款金额':amount,'贷款期限':months+'个月','期限':months+'个月',
        '参考年利率':rate,'年利率':rate,'参考月供':payment_amount,
        'customer':str(t['customer']),'application':str(d['application']),'terms':str(t['name']),
        'product':str(t['product']),'purpose':str(p['purpose']),
        'application_amount':f'{p["loan_amount"]:,.2f}','amount':amount,'months':months,
        'rate':rate,'payment':payment_amount,
    }

def _fill_contract_text(text,fields):
    filled=set();unknown=set()
    def replace(match):
        key=match.group(1).strip()
        if key not in fields:
            unknown.add(key);return match.group(0)
        filled.add(key);return fields[key]
    return _CONTRACT_FIELD_PATTERN.sub(replace,text),filled,unknown

def _fill_contract_docx(source,target,fields):
    from docx import Document
    document=Document(source);filled=set();unknown=set();seen=set()
    def replace_paragraph(paragraph):
        if paragraph._p in seen:return
        seen.add(paragraph._p)
        runs=list(paragraph.runs)
        original=''.join(run.text for run in runs)
        def location(position):
            start=0
            for index,run in enumerate(runs):
                end=start+len(run.text)
                if start<=position<end:return index,position-start
                start=end
            raise ValueError('合同模板字段位置无效')
        for match in reversed(list(_CONTRACT_FIELD_PATTERN.finditer(original))):
            key=match.group(1).strip()
            if key not in fields:
                unknown.add(key);continue
            start_index,start_offset=location(match.start())
            end_index,end_offset=location(match.end()-1)
            end_offset+=1
            if start_index==end_index:
                run=runs[start_index]
                run.text=run.text[:start_offset]+fields[key]+run.text[end_offset:]
            else:
                runs[start_index].text=runs[start_index].text[:start_offset]+fields[key]
                for index in range(start_index+1,end_index):runs[index].text=''
                runs[end_index].text=runs[end_index].text[end_offset:]
            filled.add(key)
    def walk(container):
        for paragraph in container.paragraphs:replace_paragraph(paragraph)
        for table in container.tables:
            for row in table.rows:
                for cell in row.cells:walk(cell)
    walk(document)
    for section in document.sections:
        walk(section.header);walk(section.footer)
    if filled:document.save(target)
    return filled,unknown

def contract_upload(body):
    with w.LOCK:
        d=current();c=d.get('contract')
        if not c:raise ValueError('请先生成合同核对记录')
        if c['confirmed']:raise ValueError('合同核对已确认，不能替换材料')
        name=Path(str(body.get('name','')).replace('\\','/')).name
        suffix=Path(name).suffix.lower()
        if suffix not in {'.pdf','.docx','.txt','.png','.jpg','.jpeg'}:raise ValueError('支持PDF、DOCX、TXT或常见图片')
        try:raw=base64.b64decode(body.get('content',''),validate=True)
        except Exception:raise ValueError('文件内容无效')
        if not raw or len(raw)>15*1024*1024:raise ValueError('文件为空或超过15MB')
        target=w.DATA/'midloan-contracts';target.mkdir(exist_ok=True)
        path=target/(uuid.uuid4().hex+suffix)
        path.write_bytes(raw)
        try:
            text,parser=w.read_file(path)
            if not text.strip():raise ValueError('未识别到有效文字')
        except Exception as exc:
            path.unlink(missing_ok=True)
            raise ValueError('合同解析失败：'+str(exc))
        fields=_contract_template_fields(d);filled=set();unknown=set();generated_path=None
        if suffix in {'.txt','.docx'}:
            generated_path=target/(uuid.uuid4().hex+'-filled'+suffix)
            try:
                if suffix=='.txt':
                    rendered,filled,unknown=_fill_contract_text(text,fields)
                    if filled:generated_path.write_text(rendered,encoding='utf-8')
                else:filled,unknown=_fill_contract_docx(path,generated_path,fields)
                if filled:text,_=w.read_file(generated_path)
                else:generated_path=None
            except Exception as exc:
                if generated_path:generated_path.unlink(missing_ok=True)
                path.unlink(missing_ok=True)
                raise ValueError('合同模板填写失败：'+str(exc))
        terms=d['terms'];issues=[]
        if terms['customer'] not in text:issues.append('文档中未识别到借款人姓名')
        amount_formats={f'{terms["amount"]:,.2f}',f'{terms["amount"]:g}',f'{terms["amount"]:,.0f}'}
        if not any(value in text for value in amount_formats):issues.append('文档中未识别到已确认授信金额')
        if not re.search(rf'{int(terms["months"])}\s*(个)?月',text):issues.append('文档中未识别到已确认期限')
        if not re.search(rf'{re.escape(str(terms["rate"]))}\s*%',text):issues.append('文档中未识别到已确认参考年利率')
        if unknown:issues.append('模板字段未识别：'+'、'.join(sorted(unknown)))
        uploaded=dict(name=name,parser=parser,preview=text[:3000],issues=issues,uploaded_at=w.now(),path=path.name,
                      filled_fields=sorted(filled))
        if generated_path:
            uploaded.update(generated_path=generated_path.name,generated_name=Path(name).stem+'-已填写'+suffix)
        c['uploaded']=uploaded
        record(d,'上传合同模板并核对');return put(d)

def opinion(body):
    with w.LOCK:
        d=current()
        if not d.get('contract',{}).get('confirmed'):raise ValueError('请先完成合同核对')
        if d.get('opinion'):return d
        t=d['terms']
        text=f'申请{d["application"]}，客户{t["customer"]}，产品{t["product"]}。信用评分{d["score"]["total"]}/100；策略结果：{d["decision"]["outcome"]}，依据：{d["decision"]["reason"]}。确认额度{t["amount"]:,.2f}元，期限{t["months"]:g}个月，参考年利率{t["rate"]}%。合同核对说明：{d["contract"]["note"]}。建议按以上条件办理放款。'
        d['opinion']=dict(name='OPINION-'+uuid.uuid4().hex[:8].upper(),application=d['application'],text=text,confirmed=False,time=w.now());record(d,'生成辅助审批意见');return put(d)

def opinion_confirm(body):
    with w.LOCK:
        d=current();o=d.get('opinion')
        if not o:raise ValueError('请先生成审批意见')
        if o['confirmed']:return d
        text=str(body.get('text','')).strip()
        if not text or body.get('acknowledged') is not True:raise ValueError('请填写审批意见并确认')
        o.update(text=text,confirmed=True,confirmed_at=w.now());record(d,'审批人员确认意见（演示角色）');return put(d)

def disburse(body):
    with w.LOCK:
        d=current()
        if not d.get('opinion',{}).get('confirmed'):raise ValueError('请先确认审批意见')
        if d.get('loan'):return d
        if body.get('acknowledged') is not True:raise ValueError('请确认本次贷款与放款信息')
        t=d['terms'];balance=round(t['amount'],2);schedule=[]
        for i in range(1,int(t['months'])+1):
            interest=round(balance*t['rate']/1200,2)
            principal=balance if i==int(t['months']) else min(balance,round(t['payment']-interest,2))
            balance=round(balance-principal,2)
            schedule.append(dict(period=i,principal=principal,interest=interest,payment=round(principal+interest,2),balance=balance,status='待还款'))
        d['loan']=dict(name='LOAN-'+uuid.uuid4().hex[:8].upper(),application=d['application'],customer=t['customer'],product=t['product'],amount=t['amount'],months=t['months'],rate=t['rate'],status='已放款',schedule=schedule,time=w.now())
        record(d,'创建贷款与还款计划，完成放款');return put(d)
