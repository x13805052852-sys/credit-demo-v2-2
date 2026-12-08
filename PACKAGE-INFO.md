# 打包说明

- 版本：信贷 AI Demo V12 当前完整版本
- 打包日期：2026-10-21
- 推荐运行环境：Python 3.12
- 默认存储：本地 SQLite（`data/workflow.sqlite`）
- 默认地址：`http://127.0.0.1:8096/app/home`

## 包含范围

- 信贷总览、项目 Todo 详细看板与当前使用手册
- 信贷产品、销售获客、贷前、贷中、贷后完整业务流程
- 财务工作区、采购、押品管理、信贷资产组合
- 客户支持、客户关系语义本体和工具管理
- 使用助手的数据查询、连续追问和业务操作确认卡片
- 当前业务数据库、附件、模型文件、前后端代码与启动脚本

## 启动

macOS / Linux：

```bash
bash start.sh
```

Windows PowerShell：

```powershell
.\start-windows.ps1
```

首次启动会创建本地虚拟环境并安装 `requirements.txt` 中的运行依赖。启动后通过 HTTP 地址访问，不要直接双击 `static/index.html`。

## 使用手册

启动服务后访问：

`http://127.0.0.1:8096/manuals/credit-ai-demo-v12.html`
