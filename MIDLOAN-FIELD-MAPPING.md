# 贷中字段对齐与数据来源

主业务链：

`PRELOAN-2026-00001` → `ACC-LOAP-2026-00001` → `SNAP-2026-00001` → `SCORE-2026-00001` → `POLICY-2026-00001` → `DEC-2026-00001` → `FACILITY-2026-00001` → `LOAN-2026-00001` → `DISB-2026-00001`

## 1. 申请时点数据快照

| 贷中字段 | 当前项目来源 |
|---|---|
| `application` | `Loan Application.name` |
| `preloan_case` | `Loan Application.preloan_case` / `Credit Preloan Case.name` |
| 客户姓名、联系方式 | `Credit Preloan Case.customer_name`、`phone` |
| 客户类型、贷款用途 | `Credit Preloan Case.customer_segment`、`purpose` |
| 年收入、月固定负债 | `Credit Preloan Case.annual_income`、`monthly_debt` |
| 工作年限、信用历史、历史违约 | `Credit Preloan Case.work_years`、`credit_years`、`prior_default` |
| 申请金额、申请期限 | `Loan Application.loan_amount`、`repayment_periods` |
| 意向产品 | `Credit Preloan Case.selected_product` / `Loan Application.loan_product` |
| 贷前初筛 | `Credit Preloan Case.prequal_result` |
| 身份及授权 | `identity_verified`、`mobile_verified`、`information_consent`、`risk_disclosure_acknowledged` |

## 2. hscredit 模型评分

输入使用申请快照；输出字段为 `risk_score`、`risk_grade`、`probability_of_default`、`positive_factors`、`risk_factors`、`model_name` 和 `model_version`。

## 3. 天网准入与审批策略

输入来自模型评分、贷前初筛和 `Loan Product`；输出字段为 `policy_version`、`hard_reject_hits`、`review_hits`、`matched_rules` 和 `result`。

## 4. 决策结果

`Credit Decision` 关联贷款申请、快照和模型，保存 `outcome`、建议额度、建议利率及人工复核原因。结果支持 `REJECTED`、`REVIEW` 和 `APPROVED`。

## 5. 授信方案

`Credit Facility` 关联贷款申请和风控决策，保存产品、批准额度、期限、利率、还款方式、预计月供、有效期及客户确认信息。

## 6. 合同风险解读

从授信方案读取本金、利率和还款方式，保存逾期规则、提前还款、费用项目及关键风险提示。

## 7. AI 辅助审批意见

关联贷款申请、风控决策和授信方案，保存结构化建议、审批摘要及风险缓释措施。

## 8. 创建贷款与放款

`Loan` 关联 `Loan Application`、`Credit Decision` 和产品；`Loan Disbursement` 关联 `Loan` 与申请，保存放款金额、日期、账户和状态；`Repayment Schedule` 保存期次、到期日、本金、利息、合计和状态。

所有页面会显示“业务字段—当前项目数据来源—本次值—对齐状态”，方便在接入真实模型和外部 MySQL 时逐项核验。
