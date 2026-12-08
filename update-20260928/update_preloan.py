"""Update the existing V5 Python demo; never replace its database or other modules."""
import argparse, pathlib, shutil, datetime
p=argparse.ArgumentParser();p.add_argument('target');a=p.parse_args()
target=pathlib.Path(a.target).resolve();source=pathlib.Path(__file__).resolve().parent/'standalone'
if not all((target/n).is_file() for n in ['server.py','workflow.py','static/app.js','static/index.html']):
 raise SystemExit('目标不是现有 V5 Python demo 根目录，请先确认项目路径。Frappe 原生部署不可使用此脚本。')
server=(target/'server.py').read_text(encoding='utf-8')
if "'/api/workflow/upload':workflow.upload" not in server: raise SystemExit('平台接口结构不同，请按部署说明合并接口，未更新任何文件。')
backup=target/('preloan-backup-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S'));backup.mkdir()
files=['workflow.py','static/workflow.js','static/workflow.css','static/preloan.js','static/preloan.css']
for name in files+['server.py','static/app.js','static/index.html']:
 dest=backup/name;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(target/name,dest)
for name in files: shutil.copy2(source/name,target/name)
if "'/api/workflow/document-category'" not in server:
 server=server.replace("'/api/workflow/upload':workflow.upload", "'/api/workflow/document-category':workflow.document_category,'/api/workflow/upload':workflow.upload")
(target/'server.py').write_text(server,encoding='utf-8')
app=(target/'static/app.js').read_text(encoding='utf-8').replace("if(href.includes('/credit-preloan-case/'))a.href='/app/preloan-materials';","if(href.includes('/credit-preloan-case/'))a.href='/app/preloan-application';")
(target/'static/app.js').write_text(app,encoding='utf-8')
import re
index=(target/'static/index.html').read_text(encoding='utf-8')
for name in ['app.js','workflow.js','workflow.css','preloan.js','preloan.css']:
 index=re.sub(re.escape('/'+name)+r'(?:\?v=[^"\s]+)?', '/'+name+'?v=20260928-preloan-package',index)
(target/'static/index.html').write_text(index,encoding='utf-8')
print('贷前更新完成，现有数据库和上传文件未覆盖。请重启原服务。备份：'+str(backup))
