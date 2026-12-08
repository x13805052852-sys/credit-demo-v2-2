# 信贷 AI Demo V12

这是当前完整的本地信贷业务操作系统。系统使用 Python HTTP 服务和 SQLite 数据库，不需要 Node.js、Docker、Frappe、ERPNext、MariaDB 或 Redis。

## 快速启动

推荐使用 Python 3.12。

macOS / Linux：

```bash
bash start.sh
```

Windows PowerShell：

```powershell
.\start-windows.ps1
```

默认访问地址：

`http://127.0.0.1:8096/app/home`

首次启动会在当前目录建立 `.venv` 并安装运行依赖。请通过上述 HTTP 地址进入系统，直接打开 HTML 文件无法读取本地业务接口。

## 当前功能

- 总览：信贷流程入口、目前跟进和使用手册
- 项目：项目筛选、搜索结果联动、Todo 详细看板和关联业务跳转
- 信贷产品：产品货架、准入规则、新增产品和指定客户匹配
- 销售与贷前：营销线索、资料收集、产品推荐和资格初筛
- 贷中：风险评估、情景试算、授信决策、授信方案、合同、审批与放款
- 贷后：还款、状态判断、监控、催收、合规、处置、结清与效果分析
- 财务、采购、押品和信贷资产组合
- 客户支持：工单、投诉、满意度、SLA 和业务记录跳转
- 客户关系：自然人、经营主体和企业组织案例的语义本体
- 工具：数据管理、表单模板、字段字典、实体关系、员工、权限和系统驾驶舱
- 使用助手：读取当前业务数据、连续追问和确认后执行业务操作

## 数据与附件

- 主数据库：`data/workflow.sqlite`
- 上传附件：`data/attachments/`
- 系统样例材料：`data/demo-attachments/`
- 模型文件：`model-artifacts/`

业务数据会在页面刷新和服务重启后保留。项目编号用于关联客户、申请、评分、授信、贷款、还款、押品、工单、销售、采购和财务记录。

## 使用手册

服务启动后访问：

`http://127.0.0.1:8096/manuals/credit-ai-demo-v12.html`

也可以从总览页面点击“查看使用手册”。

## 自定义端口

macOS / Linux：

```bash
PORT=8080 bash start.sh
```

Windows PowerShell：

```powershell
$env:PORT=8080
.\start-windows.ps1
```
