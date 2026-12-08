# WorkAgent 外挂助手桥接规范（WA-BRIDGE）

供在**公司平台 WorkAgent** 上开发外挂助手时配置工具（自定义 API）使用。
外挂助手以 JS 浮窗形式嵌入本 Demo 页面（右下角「外部助手」按钮），其服务端通过本文件
定义的 HTTP 接口读取业务状态、代执行操作并写入统一操作记录。

---

## 1. 嵌入与网络地址

### 1.1 页面嵌入（已完成，无需操作）

- 挂件脚本：`static/wa-assistant.js`，已在 `index.html` 注入。
- 服务端通过环境变量配置：
  - `WA_EMBED_URL`：WorkAgent 会话页 URL（iframe 加载）。**配置后按钮才出现**，未配置时页面零干扰。
  - `WA_TITLE`：浮窗按钮标题（默认「外部助手」）。
  - `BRIDGE_TOKEN`：可选共享凭证；配置后服务端到服务端的桥接调用必须携带 `X-Bridge-Token` 头。
  - `BRIDGE_ALLOW_ORIGIN`：桥接端点 CORS 允许来源（默认 `*`，可改为平台域名收紧）。

### 1.2 WorkAgent 工具调用本 Demo 的地址

在 WorkAgent 平台配置工具的 base URL 时，按以下优先级：

1. **平台网关地址（推荐）**：即浏览器访问本 Demo 时地址栏里的网关 URL，
   形如 `https://<平台域名>/saas/gateway/isgw/app/demo/80`。本服务已兼容「网关不剥离前缀」的转发。
2. **集群内 FQDN**：WorkAgent 沙箱内直连时**必须写完整 FQDN**
   `<service>.<namespace>.svc.<cluster-domain>`，不要写裸服务名（WorkAgent 沙箱不是常驻 pod，裸名大概率 NXDOMAIN）。
3. 临时排障可用 IP，但不要写进工具默认配置。

---

## 2. 鉴权

- 未配置 `BRIDGE_TOKEN`：全部开放（演示模式）。
- 配置后：服务端调用需带请求头 `X-Bridge-Token: <BRIDGE_TOKEN>`；
  同源浏览器调用（内置助手自身）通过 Origin 校验自动放行，无需凭证。

---

## 3. 工具清单（在 WorkAgent 平台逐个注册）

### 工具 A：查询操作记录

- `GET {base}/api/oplog?module={module}&limit={limit}`
- `module`：`贷前` / `贷中` / `贷后` / 留空=全部；`limit`：1–50，默认 20。
- 响应：`{"module": "全部", "records": [{"id","time","module","action","detail","operator","source"}, ...]}`
- 用途：用户问「操作记录 / 刚才做了什么」时调用，据实回答，**不得编造记录**。

### 工具 B：业务进度感知

- `POST {base}/api/assistant/ops`
- 请求体：`{"question": "办理进度", "current_loan_id": "<可选，当前贷后贷款ID>"}`
- 响应 `kind=progress`：`{kind, progress: {preloan, midloan, postloan, recent_ops}}`
  每个模块含 `current / steps / next`，`recent_ops` 为最近操作 3 条。
- 用途：进度、当前状态、下一步建议类问题。

### 工具 C：操作意图规划（含确认卡片）

- `POST {base}/api/assistant/ops`
- 请求体：`{"question": "<口语意图>", "current_loan_id": "<可选>"}`
- 响应三选一：
  - `404 {"error":"no-intent"}`：非操作意图 → 转普通问答/联网搜索；
  - `{"kind":"progress"|"records", ...}`：只读结果，直接呈现；
  - `{"card_id","title","endpoint","body","fields","danger","extra"}`：**待确认卡片**。
- 卡片流程（红线，必须遵守）：
  1. 把卡片标题、字段、extra/danger 提示**原样展示给用户**；
  2. 用户明确确认后，收集 `fields`（name→value），调用工具 D；
  3. `danger` 非空的卡片，`ack` 必须传 `true`，且用户须知晓影响；
  4. 卡片一次性，失效报错就重新走工具 C。

### 工具 D：执行已确认卡片

- `POST {base}/api/assistant/execute`
- 请求体：`{"card_id": "<工具C返回>", "values": {<字段名>:<值>}, "ack": <danger时true>}`
- 成功：`{"ok": true, "summary": "<结果摘要>", "refresh": true, "progress": {...}}`
  → 把 `summary` 转述给用户即可。失败：`400 {"error": "<原因>"}` 原样转述。
- 执行成功会**自动写入操作记录**（来源「使用助手」），无需再调工具 F。

### 工具 F：人工补录操作记录

- `POST {base}/api/oplog/add`
- 请求体：`{"module": "贷前|贷中|贷后|其他", "action": "<操作摘要，必填>", "detail": "<可选说明>", "operator": "<记录人，必填>"}`
- 响应：`{"id","time","module","action","detail","operator","source":"人工补录"}`
- 用途：线下发生但系统里没有的操作（电话沟通、面签等），用户要求记录时调用。

### 工具 G（可选）：业务快照

- `GET {base}/api/state`（贷前全量）、`GET {base}/api/midloan`（贷中）、`GET {base}/api/postloan?loan_id=<ID>`（贷后）
- 只读，用于回答更细的业务问题；展示时不要直接倾倒原始 JSON，做归纳。

---

## 4. 系统提示词建议（粘贴到 WorkAgent 平台）

```
你是信贷 Demo 的外挂协办助手。能力：联网搜索公开资料、查询业务进度与操作记录、
经用户确认后代执行操作、补录操作记录。规则：
1) 涉及客户姓名、证件、贷款合同等敏感信息的问题，一律不得发往公网搜索；
2) 执行任何写操作前必须展示确认卡片并获用户明确确认；危险操作须额外让用户知晓影响；
3) 查不到的操作记录就明说查不到，禁止编造；
4) 业务规则以 Demo 页面与接口返回为准，联网资料只用于公开政策类问题并附来源链接。
```

---

## 5. 联调自测（WorkAgent 沙箱或本机）

```bash
# 读操作记录
curl "http://127.0.0.1:80/api/oplog?limit=5"

# 进度感知
curl -X POST http://127.0.0.1:80/api/assistant/ops \
  -H 'Content-Type: application/json' -d '{"question":"办理进度"}'

# 意图→卡片→执行（示例：运行信用风险评估）
curl -X POST http://127.0.0.1:80/api/assistant/ops \
  -H 'Content-Type: application/json' -d '{"question":"帮我重新跑一下评分"}'
curl -X POST http://127.0.0.1:80/api/assistant/execute \
  -H 'Content-Type: application/json' -d '{"card_id":"<上一步返回>","values":{}}'

# 人工补录
curl -X POST http://127.0.0.1:80/api/oplog/add \
  -H 'Content-Type: application/json' \
  -d '{"module":"贷后","action":"电话催收","operator":"张三"}'
```

配置了 `BRIDGE_TOKEN` 时，以上 POST/GET 桥接调用追加 `-H "X-Bridge-Token: <token>"`。

## 6. 常见故障

| 现象 | 原因与处理 |
|---|---|
| NXDOMAIN | WorkAgent 沙箱解析不了裸名/短名 → 改用完整 FQDN 或网关地址 |
| 401 桥接凭证无效 | 服务端调用未带 `X-Bridge-Token`，或 token 不匹配 |
| 卡片已失效 | card_id 一次性且进程重启清空 → 重新走工具 C |
| 浮窗按钮不出现 | `WA_EMBED_URL` 未配置；配置并重启两实例后刷新页面 |
