"""Persistent recommendation workflow. All gates and calculations run on the server."""
import base64
import csv
import hashlib
import io
import json
import math
import os
from pathlib import Path
import re
import sqlite3
import threading
import uuid
from datetime import datetime
from urllib.request import Request, urlopen
from contextlib import contextmanager

# 本地产品匹配模型（1005 版）：依赖缺失（无 numpy/joblib/sklearn）时自动降级为纯规则评分。
# 注意：recommendation_model 顶层惰性 import，必须真实探测依赖可用性，
# 否则 state()/evaluate() 在运行中才会报 ImportError 导致请求断连。
try:
    import recommendation_model
    if recommendation_model is not None:
        import joblib  # noqa: F401  探测真实可用性
except Exception:
    recommendation_model = None

BASE = Path(__file__).resolve().parent
DATA = Path(os.getenv('WF_DATA_DIR', str(BASE / 'data'))).resolve()
DATA.mkdir(exist_ok=True)
(DATA / 'attachments').mkdir(exist_ok=True)
LOCK = threading.RLock()
OCR_LOCK = threading.Lock()
OCR = None

FIELDS = {'customer_name':'客户姓名','phone':'联系方式','customer_segment':'客户类型','purpose':'贷款用途','annual_income':'年收入','monthly_debt':'月固定负债','work_years':'工作经营年限','credit_years':'信用历史年数','prior_default':'历史违约次数','loan_amount':'申请金额','repayment_periods':'申请期限'}
NUMERIC = set(FIELDS) - {'customer_name','phone','customer_segment','purpose'}
CATEGORIES = {'identity':'身份证明','bank':'银行流水','income':'收入/工作证明','business':'经营证明','purpose':'用途材料','other':'补充材料'}
DEFAULT = dict(customer_name='陈晨', phone='13900001001', customer_segment='salaried', purpose='装修', annual_income=180000, monthly_debt=2500, work_years=5, credit_years=6, prior_default=0, loan_amount=80000, repayment_periods=24, consent=False)
# Same five product ranges as V4; weights are illustrative suitability rules.
RULES = [
 dict(code='DEMO-SALARY',name='稳薪信用贷',segment='salaried',purposes=['消费','装修','教育','医疗'],income=120000,amount=[20000,300000],months=[6,36],dti=45,work=1,credit=[1,99],defaults=0,rate=8.8),
 dict(code='DEMO-PRIME',name='优享信用贷',segment='salaried',purposes=['消费','装修','教育','医疗'],income=240000,amount=[50000,500000],months=[12,36],dti=35,work=3,credit=[3,99],defaults=0,rate=6.8),
 dict(code='DEMO-START',name='新客启航贷',segment='salaried',purposes=['消费','装修','教育'],income=80000,amount=[10000,50000],months=[6,12],dti=50,work=1,credit=[0,2],defaults=0,rate=7.2),
 dict(code='DEMO-BIZ',name='小微经营贷',segment='business',purposes=['经营周转','采购','备货'],income=200000,amount=[50000,1000000],months=[12,36],dti=50,work=2,credit=[1,99],defaults=0,rate=9.2),
 dict(code='DEMO-FLEX',name='灵活消费贷',segment='salaried',purposes=['消费','装修','教育','医疗'],income=60000,amount=[5000,100000],months=[3,12],dti=50,work=0,credit=[0,99],defaults=1,rate=10.1),
]

def now(): return datetime.now().isoformat(timespec='seconds')
@contextmanager
def db():
    con = sqlite3.connect(DATA / 'workflow.sqlite', timeout=20)
    con.execute('PRAGMA foreign_keys = ON')
    con.execute('CREATE TABLE IF NOT EXISTS records (kind TEXT, id TEXT, payload TEXT, PRIMARY KEY(kind,id))')
    try:
        with con:
            yield con
    finally:
        con.close()
def load(con, kind, key):
    row = con.execute('SELECT payload FROM records WHERE kind=? AND id=?',(kind,key)).fetchone()
    return json.loads(row[0]) if row else None
def save(con, kind, key, value):
    con.execute('INSERT OR REPLACE INTO records VALUES (?,?,?)',(kind,key,json.dumps(value,ensure_ascii=False)))
def current(con):
    return load(con,'case','current') or dict(name='PRELOAN-2026-00001', profile=DEFAULT.copy(), documents=[], stage=1, revision=1, result=None, selected=None, ticket=None)
def state():
    with db() as con:
        value=current(con)
        value['model_configured']=(recommendation_model is not None and recommendation_model.MODEL_FILE.is_file()) or bool(os.getenv('ANALYSIS_URL'))
        # 旧版纯规则结果保持不可变；提供本地模型只读预览（模型依赖异常时静默降级）
        if recommendation_model is not None and value.get('result') and not any(p.get('model') for p in value['result'].get('products', [])):
            try:
                value['model_preview']=[dict(name=p['name'],score=p['score'],model=p['model'])
                                        for p in evaluate(value['profile'],value['documents']) if p['passed']]
            except Exception:
                pass
        return value
def invalidate(d):
    d.update(stage=1,result=None,selected=None,confirmed=False,qualification=None,handoff=None)
    d['revision']+=1
def mutable(d):
    if d.get('ticket'): raise ValueError('申请已提交，当前资料为归档快照，不能覆盖修改')
def reopen(body):
    with LOCK, db() as con:
        d=current(con)
        if d.get('ticket'):
            save(con,'ticket',d['ticket']['name'],d['ticket'])
            d.setdefault('previous_tickets',[]).append(d['ticket']['name'])
            d['ticket']=None
            invalidate(d)
            save(con,'case','current',d)
        return d
def update_profile(body):
    with LOCK, db() as con:
        d=current(con); mutable(d)
        p={k:body.get('profile',{}).get(k,d['profile'].get(k)) for k in FIELDS}
        p['consent']=body.get('profile',{}).get('consent',False) is True
        for k in NUMERIC:
            if p[k] is not None and str(p[k]).strip()!='':
                try: p[k]=float(p[k])
                except (ValueError,TypeError): raise ValueError(FIELDS[k]+'必须填写数字')
                if not math.isfinite(p[k]) or p[k]<0: raise ValueError(FIELDS[k]+'必须为有效非负数')
            else: p[k]=None
        if p!=d['profile']: invalidate(d)
        d['profile']=p; save(con,'case','current',d)
        return d
def validation(d):
    p=d['profile']; errors=[]
    for k in FIELDS:
        if p.get(k) is None or str(p.get(k)).strip()=='': errors.append('请填写'+FIELDS[k])
    for k in ['annual_income','loan_amount','repayment_periods']:
        if not p.get(k) or p[k]<=0: errors.append(FIELDS[k]+'必须大于0')
    for k in ['prior_default','repayment_periods']:
        if p.get(k) is not None and p[k]!=int(p[k]): errors.append(FIELDS[k]+'必须为整数')
    if p.get('customer_segment') not in ['salaried','business']: errors.append('请选择受薪客户或经营客户')
    if not re.fullmatch(r'1\d{10}',str(p.get('phone',''))): errors.append('请核对11位手机号码')
    if not p.get('consent'): errors.append('请确认客户信息采集授权')
    return list(dict.fromkeys(errors))
def fingerprint(d):
    return hashlib.sha256(json.dumps([d['profile'],d['documents']],sort_keys=True,ensure_ascii=False).encode()).hexdigest()

def ocr_image(image):
    global OCR
    import numpy as np
    from rapidocr_onnxruntime import RapidOCR
    with OCR_LOCK:
        if OCR is None: OCR=RapidOCR()
        rows,_=OCR(np.array(image.convert('RGB')))
    return '\n'.join(row[1] for row in (rows or []))

def read_file(path):
    suffix=path.suffix.lower()
    if suffix in ['.txt','.csv','.json']:
        raw=path.read_bytes()
        try: return raw.decode('utf-8-sig'), '文本/表格读取'
        except UnicodeDecodeError: return raw.decode('gb18030'), '文本/表格读取'
    if suffix=='.docx':
        from docx import Document
        doc=Document(path)
        return '\n'.join([p.text for p in doc.paragraphs]+[' | '.join(c.text for c in r.cells) for t in doc.tables for r in t.rows]),'Word解析'
    if suffix=='.xlsx':
        from openpyxl import load_workbook
        book=load_workbook(path,read_only=True,data_only=True)
        lines=[]
        try:
            for sheet in book:
                for i,row in enumerate(sheet.iter_rows(values_only=True)):
                    if i>=10000: raise ValueError('单个工作表超过10000行，请按期间拆分')
                    lines.append(' | '.join('' if v is None else str(v) for v in row))
        finally: book.close()
        return '\n'.join(lines),'Excel表格解析'
    if suffix=='.pdf':
        from pypdf import PdfReader
        import pypdfium2 as pdfium
        reader=PdfReader(path)
        if reader.is_encrypted: raise ValueError('PDF有密码，请上传已解密副本')
        if len(reader.pages)>20: raise ValueError('PDF超过20页，请拆分后上传')
        parts=[]; raster=None; used_ocr=False
        try:
            for i,page in enumerate(reader.pages):
                text=page.extract_text() or ''
                if len(text.strip())<30:
                    if raster is None: raster=pdfium.PdfDocument(str(path))
                    rp=raster[i]; bitmap=rp.render(scale=2)
                    try: text=ocr_image(bitmap.to_pil()); used_ocr=True
                    finally: bitmap.close(); rp.close()
                parts.append(f'第{i+1}页\n{text}')
        finally:
            if raster is not None: raster.close()
        return '\n'.join(parts),'PDF文字 + RapidOCR' if used_ocr else 'PDF文本层解析'
    from PIL import Image
    with Image.open(path) as img:
        if img.width*img.height>40000000: raise ValueError('图片尺寸过大，请缩小后上传')
        frames=getattr(img,'n_frames',1)
        if frames>20: raise ValueError('图片超过20帧，请拆分上传')
        texts=[]
        for i in range(frames):
            img.seek(i); texts.append(f'第{i+1}页\n'+ocr_image(img))
        return '\n'.join(texts),'RapidOCR 图像识别'

def extract(text,suffix):
    result={}; mapping={v:k for k,v in FIELDS.items()}
    mapping.update({'姓名':'customer_name','户名':'customer_name','客户姓名':'customer_name','手机号':'phone','月负债':'monthly_debt','工作年限':'work_years','经营年限':'work_years','信用历史':'credit_years','期限':'repayment_periods'})
    if suffix=='.json':
        try:
            raw=json.loads(text)
            if isinstance(raw,dict):
                for k,v in raw.items():
                    target=mapping.get(k,k)
                    if target in FIELDS: result[target]=v
        except ValueError: raise ValueError('JSON内容格式错误')
    for line in text.splitlines():
        m=re.match(r'^\s*([^:：,|]+)\s*[:：,|]\s*(.+?)\s*$',line)
        if m and m[1].strip() in mapping: result[mapping[m[1].strip()]]=m[2].strip()
    if suffix=='.csv':
        for row in list(csv.DictReader(io.StringIO(text)))[:1]:
            for k,v in row.items():
                key=mapping.get(k,k)
                if key in FIELDS and v: result[key]=v
    for k,v in list(result.items()):
        if k in NUMERIC:
            m=re.fullmatch(r'\s*([\d,.]+)\s*(万元|元|个月|月|年|次)?\s*',str(v))
            if not m: del result[k]; continue
            result[k]=float(m[1].replace(',',''))*(10000 if m[2]=='万元' else 1)
        elif k=='customer_segment':
            result[k]={'受薪客户':'salaried','经营客户':'business','salaried':'salaried','business':'business'}.get(str(v))
            if not result[k]: del result[k]
    return result

def bank_summary(text):
    # Only explicit tabular wage rows. Unstructured text is left for manual review.
    rows=[]
    for line in text.splitlines():
        cells=re.split(r'\s*[|,\t]\s*',line.strip())
        if len(cells)>=3 and re.fullmatch(r'\d{4}-\d{2}-\d{2}',cells[0]) and re.search('工资|薪资',cells[1]):
            try: value=float(cells[2])
            except ValueError: continue
            if value>0: rows.append({'date':cells[0],'description':cells[1],'amount':value})
    months=sorted({x['date'][:7] for x in rows})
    return {'transactions':rows,'months':months,'total':round(sum(x['amount'] for x in rows),2),'monthly_average':round(sum(x['amount'] for x in rows)/len(months),2) if months else None,'note':'仅统计日期、摘要、收入列明确标记为工资/薪资的记录；其他入账未计入收入，须核对流水期间完整性。'}

def upload(body):
    name=Path(str(body.get('name','')).replace('\\','/')).name
    suffix=Path(name).suffix.lower()
    if suffix not in ['.pdf','.png','.jpg','.jpeg','.tif','.tiff','.bmp','.webp','.docx','.xlsx','.csv','.txt','.json']: raise ValueError('不支持此格式，请上传PDF、图片、DOCX、XLSX或文本')
    category=body.get('category','other')
    if category not in CATEGORIES: raise ValueError('请选择材料类别')
    raw=base64.b64decode(body.get('content',''),validate=True)
    if not raw or len(raw)>15*1024*1024: raise ValueError('文件为空或超过15MB')
    with LOCK, db() as con: mutable(current(con))
    ident=uuid.uuid4().hex; path=DATA/'attachments'/(ident+suffix)
    path.write_bytes(raw)
    f=dict(id=ident,name=name,category=category,path=path.name,uploaded_at=now(),status='pending',fields={},resolutions={})
    try:
        text,parser=read_file(path)
        if not text.strip(): raise ValueError('未能识别有效文字，请上传清晰副本')
        f.update(text=text[:80000],parser=parser,fields=extract(text,suffix))
        if category=='bank': f['bank_summary']=bank_summary(text)
    except Exception as e: f.update(status='failed',error=str(e))
    with LOCK, db() as con:
        d=current(con); mutable(d); invalidate(d)
        f['conflicts']={k:{'existing':d['profile'].get(k),'detected':v} for k,v in f['fields'].items() if d['profile'].get(k) not in [None,''] and str(d['profile'][k])!=str(v) and d['profile'][k]!=v}
        for k,v in f['fields'].items():
            if d['profile'].get(k) in [None,'']: d['profile'][k]=v
        d['documents'].append(f); save(con,'case','current',d)
    return d

def review(body):
    with LOCK, db() as con:
        d=current(con); mutable(d)
        f=next((f for f in d['documents'] if f['id']==body.get('id')),None)
        if not f or f['status']=='failed': raise ValueError('请先成功解析材料')
        for k in f['conflicts']:
            choice=body.get('resolutions',{}).get(k)
            if choice not in ['keep','apply']: raise ValueError('请逐项处理识别冲突')
            if choice=='apply': d['profile'][k]=f['fields'][k]
        f.update(status='reviewed',resolutions=body.get('resolutions',{}),reviewed_at=now())
        invalidate(d); save(con,'case','current',d); return d

def evaluate(p,docs):
    income=p['annual_income']; debt=p['monthly_debt']; amount=p['loan_amount']; n=p['repayment_periods']; dti=debt*12/income*100
    required={'identity','bank','income' if p['customer_segment']=='salaried' else 'business','purpose'}
    reviewed={x['category'] for x in docs if x['status'] in ['pending','reviewed']}
    material_score=5*len(required & reviewed)
    results=[]
    for r in RULES:
        checks=[('客户类型',p['customer_segment']==r['segment'],'受薪客户' if p['customer_segment']=='salaried' else '经营客户','受薪客户' if r['segment']=='salaried' else '经营客户'),('贷款用途',p['purpose'] in r['purposes'],p['purpose'],'、'.join(r['purposes'])),('申请金额',r['amount'][0]<=amount<=r['amount'][1],amount,f"{r['amount'][0]}–{r['amount'][1]}元"),('申请期限',r['months'][0]<=n<=r['months'][1],n,f"{r['months'][0]}–{r['months'][1]}个月"),('年收入',income>=r['income'],income,f"≥{r['income']}元"),('现有偿债比例',dti<=r['dti'],round(dti,2),f"≤{r['dti']}%"),('工作/经营年限',p['work_years']>=r['work'],p['work_years'],f"≥{r['work']}年"),('信用历史',r['credit'][0]<=p['credit_years']<=r['credit'][1],p['credit_years'],f"{r['credit'][0]}–{r['credit'][1]}年"),('历史违约',p['prior_default']<=r['defaults'],p['prior_default'],f"≤{r['defaults']}次")]
        passed=all(c[1] for c in checks); monthly_rate=r['rate']/1200
        payment=amount*monthly_rate*(1+monthly_rate)**n/((1+monthly_rate)**n-1)
        total_dti=(debt+payment)/(income/12)*100
        demand=round(20+5*(1-min(1,amount/r['amount'][1]))+5*(1-min(1,n/r['months'][1])),1)
        earn=round(min(25,15+10*max(0,min(1,income/r['income']-1))),1)
        affordability=round(25*max(0,min(1,1-total_dti/r['dti'])),1)
        model=None; factors=[]
        if passed and recommendation_model is not None:
            try:
                model=recommendation_model.infer(dict(
                    demand=demand/30, income_headroom=earn/25,
                    repayment_headroom=affordability/25,
                    document_coverage=material_score/20,
                    relative_rate=(10.1-r['rate'])/(10.1-6.8)))
            except Exception:
                model=None
        if passed and model is not None:
            factor_inputs=[('需求匹配',demand,30,f"[20 + 5×(1−{amount:g}/{r['amount'][1]}) + 5×(1−{n:g}/{r['months'][1]})]",'用途符合，金额与期限距离产品上限的余量'),('收入余量',earn,25,f"[15 + 10×min(1, max(0, {income:g}/{r['income']}−1))]",'申报收入相对最低收入的余量，需材料支撑'),('偿债余量',affordability,25,f"[25×max(0, 1−{total_dti:.2f}%/{r['dti']}%)]",f'加入参考月供后，总偿债比例{total_dti:.2f}%'),('资料核对',material_score,20,f'{len(required & reviewed)}类已解析材料 × 5分','身份、流水、收入/经营、用途四类材料覆盖')]
            factors=[dict(label=label,value=round(.8*base+.2*model['score']*cap/100,1),max=cap,formula=f"80% × {formula} + 20% × 综合适配指数 {model['score']} × {cap}%",detail=detail) for label,base,cap,formula,detail in factor_inputs]
        elif passed:
            factors=[dict(label='需求匹配',value=demand,max=30,formula=f"20 + 5×(1−{amount:g}/{r['amount'][1]}) + 5×(1−{n:g}/{r['months'][1]})；比例限制在0–1",detail='用途符合，金额与期限距离产品上限的余量'),dict(label='收入余量',value=earn,max=25,formula=f"15 + 10×min(1, max(0, {income:g}/{r['income']}−1))",detail='申报收入相对最低收入的余量，需材料支撑'),dict(label='偿债余量',value=affordability,max=25,formula=f"25×max(0, 1−{total_dti:.2f}%/{r['dti']}%)",detail=f'加入参考月供后，总偿债比例{total_dti:.2f}%'),dict(label='资料核对',value=material_score,max=20,formula=f'{len(required & reviewed)}类已解析材料 × 5分',detail='身份、流水、收入/经营、用途四类材料覆盖')]
        results.append(dict(**r,passed=passed,score=round(sum(f['value'] for f in factors),1) if passed else None,factors=factors,payment=round(payment,2),total_dti=round(total_dti,2),model=model,checks=[dict(label=c[0],passed=c[1],actual=c[2],requirement=c[3]) for c in checks],reasons=[c[0]+'不符合（要求'+str(c[3])+'）' for c in checks if not c[1]],missing=[CATEGORIES[k] for k in sorted(required-reviewed)]))
    return sorted(results,key=lambda r:(not r['passed'],-(r['score'] or 0),r['rate'],r['code']))

def analyse():
    with LOCK, db() as con:
        d=current(con); mutable(d)
        errors=validation(d)
        if errors: raise ValueError('；'.join(errors))
        snap=fingerprint(d); rev=d['revision']; d.update(stage=2,confirmed=True,result=None,selected=None)
        save(con,'case','current',d)
    p=d['profile']; events=[]
    def event(title,detail):
        value=dict(type='step',title=title,detail=detail,time=now()); events.append(value); return value
    yield event('读取申请资料',f"已读取{p['customer_name']}本次申请：{p['purpose']}，{p['loan_amount']:g}元 / {p['repayment_periods']:g}个月。采用资料修订{rev}，{len(d['documents'])}份附件。")
    notes=[]
    for f in d['documents']:
        bank=f.get('bank_summary',{})
        if bank.get('monthly_average') is not None:
            notes.append(f"{f['name']}：明确工资入账覆盖{len(bank['months'])}个月，月均{bank['monthly_average']}元；申报月收入{p['annual_income']/12:.2f}元。差异{abs(bank['monthly_average']-p['annual_income']/12):.2f}元，需核对期间与税前税后口径。")
    yield event('核对资料依据','\n'.join(notes) or '当前按客户确认的申报资料分析。缺失的流水或证明不视为已核实，将在推荐结果中标注待补充事项。')
    yield event('计算偿债指标',f"现有偿债比例 = {p['monthly_debt']:g}×12÷{p['annual_income']:g} = {p['monthly_debt']*1200/p['annual_income']:.2f}%。逐产品按参考利率计算新增月供，并比较加入月供后的偿债余量。")
    products=evaluate(p,d['documents']); eligible=[x for x in products if x['passed']]
    yield event('逐项比较产品','\n'.join(f"{x['name']}："+('九项条件符合' if x['passed'] else '；'.join(x['reasons'])) for x in products))
    yield event('形成推荐顺序','\n'.join(f"{i+1}. {x['name']} {x['score']}分 = "+' + '.join(f"{f['label']}{f['value']}" for f in x['factors']) for i,x in enumerate(eligible)) or '没有符合全部条件的产品，请核对申请信息或补充资料。')
    explanation=''; model_status='本地匹配模型 · 合成样本' if recommendation_model is not None else '规则分析'; endpoint=os.getenv('ANALYSIS_URL')
    if endpoint:
        try:
            payload=json.dumps({'task':'依据给定产品核验和分值，生成简短推荐解释，不修改数字，不推测缺失事实。','products':products,'evidence':notes},ensure_ascii=False).encode()
            headers={'Content-Type':'application/json'}
            if os.getenv('ANALYSIS_TOKEN'): headers['Authorization']='Bearer '+os.environ['ANALYSIS_TOKEN']
            with urlopen(Request(endpoint,data=payload,headers=headers),timeout=45) as resp: answer=json.load(resp)
            explanation=answer.get('explanation','')
            if not isinstance(explanation,str) or not explanation.strip(): raise ValueError('missing explanation')
            model_status='本地匹配模型 + 外部解释' if recommendation_model is not None else '模型辅助解释'; yield event('模型解释',explanation)
        except Exception:
            model_status='本地匹配模型 · 外部解释不可用' if recommendation_model is not None else '模型连接失败，已保留规则依据'; yield event('模型服务未返回有效解释','本地模型与产品准入结果已完成；外部文字解释不可用。' if recommendation_model is not None else '本次展示已计算的产品条件、匹配分和来源依据。可在平台服务恢复后重试。')
    result=dict(id='RUN-'+uuid.uuid4().hex[:12],created_at=now(),fingerprint=snap,products=products,events=events,model_status=model_status,explanation=explanation)
    with LOCK, db() as con:
        live=current(con)
        if fingerprint(live)!=snap or live.get('ticket'): raise ValueError('资料已变更，本次结果失效，请重新确认资料')
        live.update(result=result,stage=2); save(con,'case','current',live); save(con,'run',result['id'],result)
    yield dict(type='complete',state=live)

def select(body):
    with LOCK, db() as con:
        d=current(con); mutable(d); result=d.get('result')
        if not result or result['fingerprint']!=fingerprint(d): raise ValueError('请先完成有效的产品推荐')
        product=next((x for x in result['products'] if x['code']==body.get('code') and x['passed']),None)
        if not product: raise ValueError('所选产品不满足条件')
        d.update(selected=product['code'],stage=3); save(con,'case','current',d); return d

def submit(body):
    with LOCK, db() as con:
        d=current(con)
        if d.get('ticket'): return d
        if body.get('acknowledged') is not True: raise ValueError('请先确认申请信息与参考费用说明')
        if d['stage']!=3 or not d.get('result') or d['result']['fingerprint']!=fingerprint(d): raise ValueError('申请内容已变更，请重新推荐并选择产品')
        product=next((p for p in d['result']['products'] if p['code']==d['selected'] and p['passed']),None)
        if not product: raise ValueError('请先选择有效候选产品')
        ticket=dict(name='QUAL-'+datetime.now().strftime('%Y%m%d')+'-'+uuid.uuid4().hex[:6].upper(),status='待资格审核',created_at=now(),profile=d['profile'],product=product,case_name=d['name'],run_id=d['result']['id'],document_ids=[f['id'] for f in d['documents']],note=str(body.get('note',''))[:2000],acknowledged=True)
        d['ticket']=ticket
        save(con,'ticket',ticket['name'],ticket); save(con,'case','current',d)
        legacy=load(con,'legacy','state')
        if legacy:
            for c in legacy.get('cases',[]):
                if c.get('name')==d['name']: c.update(d['profile'],selected_product=product['code'],stage='AI 资格初筛',qualification_work_order=ticket)
            save(con,'legacy','state',legacy)
        return d

def ticket(name):
    with db() as con:
        value=load(con,'ticket',name)
        if not value: raise ValueError('工单不存在')
        return value

def save_lead(body):
    with LOCK, db() as con:
        d=current(con); mutable(d)
        name=str(body.get('customer_name','')).strip()
        phone=str(body.get('phone','')).strip()
        source=str(body.get('source','')).strip()
        if not name: raise ValueError('客户姓名未填写完善')
        if not re.fullmatch(r'1\d{10}',phone): raise ValueError('联系方式请填写11位手机号')
        if source not in ['网点到访','客户转介','线上咨询','电话咨询']: raise ValueError('请选择获客来源')
        # One demonstration case: existing customer cannot be silently replaced.
        if d.get('documents') and name!=d['profile']['customer_name']:
            raise ValueError('当前申请已关联材料，请在申请资料中核对客户姓名后再保存线索')
        if name!=d['profile']['customer_name'] or phone!=d['profile']['phone']: invalidate(d)
        d['profile'].update(customer_name=name,phone=phone)
        lead=dict(name=(d.get('lead') or {}).get('name','LEAD-'+uuid.uuid4().hex[:8].upper()),lead_name=name,phone=phone,source=source,need=str(body.get('need',''))[:2000],status='已登记',modified=now())
        d['lead']=lead
        legacy=load(con,'legacy','state') or {}
        leads=legacy.setdefault('leads',[])
        existing=next((x for x in leads if x.get('name')==lead['name']),None)
        if existing: existing.update(lead)
        else: leads.append(lead)
        save(con,'legacy','state',legacy);save(con,'lead',lead['name'],lead);save(con,'case','current',d)
        return d

def qualify(body):
    with LOCK, db() as con:
        d=current(con)
        if d.get('handoff'): return d
        if not d.get('ticket'): raise ValueError('请先完成产品确认并生成资格工单')
        if d['ticket']['run_id']!=d.get('result',{}).get('id') or d['result']['fingerprint']!=fingerprint(d):
            raise ValueError('资料发生变化，请重新完成推荐及客户确认')
        product=next((x for x in evaluate(d['profile'],d['documents']) if x['code']==d['selected']),None)
        if not product: raise ValueError('确认产品不存在')
        checks=[dict(label=c['label'],passed=c['passed'],detail=str(c.get('actual',''))+'；要求 '+str(c.get('requirement',''))) for c in product['checks']]
        checks.append(dict(label='客户信息授权',passed=d['profile'].get('consent') is True,detail='已取得授权' if d['profile'].get('consent') else '请补充授权'))
        required=['identity','bank','business' if d['profile']['customer_segment']=='business' else 'income','purpose']
        for cat in required:
            docs=[f for f in d['documents'] if f['category']==cat and f['status'] in ['pending','reviewed']]
            checks.append(dict(label=CATEGORIES[cat],passed=bool(docs),detail='、'.join(f['name'] for f in docs) if docs else '未提供解析成功的材料，请返回申请资料补充'))
        pending=[x['label'] for x in checks if not x['passed']]
        q=dict(name='CHECK-'+uuid.uuid4().hex[:8].upper(),ticket=d['ticket']['name'],created_at=now(),checks=checks,status='待补充' if pending else '待确认',pending=pending,revision=d['revision'])
        d['qualification']=q;d['handoff']=None
        save(con,'qualification',q['name'],q);save(con,'case','current',d)
        return d

def handoff(body):
    with LOCK, db() as con:
        d=current(con)
        if d.get('handoff'): return d
        q=d.get('qualification')
        if not q or q['status']!='待确认' or q['revision']!=d['revision'] or q['ticket']!=d.get('ticket',{}).get('name'):
            raise ValueError('请先完成资格核验并补齐未满足的条件')
        if body.get('acknowledged') is not True: raise ValueError('请确认已核对申请资料与资格结果')
        legacy=load(con,'legacy','state') or {}; apps=legacy.setdefault('applications',[])
        # Keep historical applications; each confirmed ticket owns its application.
        app=next((a for a in apps if a.get('qualification_work_order')==d['ticket']['name']),None)
        if not app:
            app=dict(name='ACC-LOAP-'+datetime.now().strftime('%Y%m%d')+'-'+uuid.uuid4().hex[:6].upper());apps.append(app)
        app.update(d['profile'],applicant=d['profile']['customer_name'],applicant_type='Individual' if d['profile']['customer_segment']=='salaried' else 'Company',preloan_case=d['name'],loan_product=d['selected'],qualification_work_order=d['ticket']['name'],prequal_result='通过',identity_verified=1,mobile_verified=0,information_consent=1,status='Open',company='Credit Demo',owner='Administrator',modified=now())
        app.update(document_ids=d['ticket']['document_ids'],recommendation_run=d['ticket']['run_id'],qualification_check=q['name'])
        # Existing midloan demonstration reads the current application first.
        legacy['applications']=[app]+[a for a in apps if a is not app]
        for case in legacy.setdefault('cases',[]):
            if case.get('name')==d['name']:case.update(d['profile'],selected_product=d['selected'],prequal_result='通过',stage='基本信息与产品匹配完成',loan_application=app['name'])
        q['status']='已确认';d['ticket']['status']='资格核验完成'
        d['handoff']=dict(application=app['name'],ticket=d['ticket']['name'],confirmed_at=now())
        save(con,'legacy','state',legacy);save(con,'qualification',q['name'],q);save(con,'ticket',d['ticket']['name'],d['ticket']);save(con,'case','current',d)
        return d

def attachment(ident):
    with db() as con:
        d=current(con)
        f=next((x for x in d['documents'] if x['id']==ident),None)
        if not f: raise ValueError('附件不存在')
        return DATA/'attachments'/f['path'],f['name']


def document_category(body):
    category=body.get('category')
    if category not in CATEGORIES: raise ValueError('请选择有效材料类别')
    with LOCK, db() as con:
        d=current(con); mutable(d)
        f=next((f for f in d['documents'] if f['id']==body.get('id')),None)
        if not f: raise ValueError('材料不存在')
        if f['category']==category: return d
        f['category']=category
        f['status']='failed' if f.get('error') else 'pending'
        if category=='bank' and not f.get('error'): f['bank_summary']=bank_summary(f.get('text',''))
        else: f.pop('bank_summary',None)
        invalidate(d); save(con,'case','current',d)
        return d
