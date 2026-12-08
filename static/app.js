const CASE_NAME = "PRELOAN-2026-00001";
const state = {
  cases: [{
    name: CASE_NAME,
    customer_name: "\u9648\u6668",
    phone: "13900001001",
    stage: "AI \u4EA7\u54C1\u63A8\u8350",
    customer_segment: "salaried",
    purpose: "\u88C5\u4FEE",
    age: 32,
    home_ownership: "MORTGAGE",
    annual_income: 18e4,
    monthly_debt: 2500,
    work_years: 5,
    credit_years: 6,
    prior_default: 0,
    loan_amount: 8e4,
    repayment_periods: 24,
    identity_verified: 1,
    mobile_verified: 1,
    information_consent: 1,
    risk_disclosure_acknowledged: 1,
    debt_ratio: 16.7,
    selected_product: "DEMO-SALARY",
    product_confirmation_note: "\u5BA2\u6237\u5DF2\u4E86\u89E3\u4EA7\u54C1\u989D\u5EA6\u3001\u671F\u9650\u548C\u53C2\u8003\u5229\u7387",
    prequal_result: "\u901A\u8FC7",
    prequal_checks: "\u5BA2\u6237\u7C7B\u578B\u4E0E\u7528\u9014\uFF1A\u901A\u8FC7\n\u91D1\u989D\u4E0E\u671F\u9650\uFF1A\u901A\u8FC7\n\u53C2\u8003\u989D\u5EA6\uFF1A\u901A\u8FC7\n\u6536\u5165\u4E0E\u507F\u503A\u80FD\u529B\uFF1A\u901A\u8FC7\n\u5FC5\u8981\u6750\u6599\uFF1A\u901A\u8FC7",
    risk_notes: "\u4FE1\u7528\u8BB0\u5F55\u6B63\u5E38\n\u672A\u53D1\u73B0\u5386\u53F2\u8FDD\u7EA6",
    materials: [{ material_code: "ID", material_name: "\u8EAB\u4EFD\u8BC1\u660E", required: 1, submitted: 1, attachment: "/mock/id.pdf" }],
    recommendations: []
  }],
  files: [],
  leads: [
    { name: "CRM-LEAD-2026-00001", lead_name: "\u9648\u6668", status: "Open", source: "\u7F51\u70B9\u5230\u8BBF", owner: "Administrator" },
    { name: "CRM-LEAD-2026-00002", lead_name: "\u5468\u654F", status: "Open", source: "\u5BA2\u6237\u8F6C\u4ECB", owner: "Administrator" },
    { name: "CRM-LEAD-2026-00003", lead_name: "\u738B\u6D9B", status: "Open", source: "\u7EBF\u4E0A\u54A8\u8BE2", owner: "Administrator" }
  ],
  applications: [{ name: "ACC-LOAP-2026-00001", applicant: "\u9648\u6668", applicant_type: "Individual", phone: "13900001001", age: 32, home_ownership: "MORTGAGE", loan_amount: 8e4, repayment_periods: 24, purpose: "\u88C5\u4FEE", annual_income: 18e4, monthly_debt: 2500, work_years: 5, credit_years: 6, prior_default: 0, status: "Open", owner: "Administrator", modified: "2026-09-23 09:30:00", company: "Credit Demo", preloan_case: "PRELOAN-2026-00001", loan_product: "DEMO-SALARY", prequal_result: "\u901A\u8FC7", identity_verified: 1, mobile_verified: 1, information_consent: 1, risk_disclosure_acknowledged: 1, demo_decision: "DEC-2026-00001" }],
  decisions: [{ name: "DEC-2026-00001", outcome: "REVIEW", application: "ACC-LOAP-2026-00001", snapshot: "SNAP-2026-00001", model_name: "hscredit", model_version: "hscredit-demo-1.0", risk_score: 672, risk_grade: "B", probability_of_default: 4.8, policy_version: "sky-policy-1.0", suggested_limit: 8e4, suggested_rate: 8.8, review_reason: "\u6A21\u578B\u8BC4\u5206\u8FBE\u5230\u4EBA\u5DE5\u590D\u6838\u533A\u95F4\uFF0C\u672A\u547D\u4E2D\u7981\u6B62\u51C6\u5165\u89C4\u5219" }],
  todos: [{ name: "TODO-0001", description: "\u8865\u5145\u6838\u5BF9\u5BA2\u6237\u6536\u5165\u8BC1\u660E", priority: "High", status: "Open", date: "2026-09-25", allocated_to: "Administrator", reference_type: "Loan Application", reference_name: "ACC-LOAP-2026-00001" }],
  products: [
    { name: "DEMO-SALARY", product_name: "\u7A33\u85AA\u4FE1\u7528\u8D37", annual_rate: 8.8 },
    { name: "DEMO-PRIME", product_name: "\u4F18\u4EAB\u4FE1\u7528\u8D37", annual_rate: 6.8 },
    { name: "DEMO-START", product_name: "\u65B0\u5BA2\u542F\u822A\u8D37", annual_rate: 7.2 },
    { name: "DEMO-BIZ", product_name: "\u5C0F\u5FAE\u7ECF\u8425\u8D37", annual_rate: 9.2 },
    { name: "DEMO-FLEX", product_name: "\u7075\u6D3B\u6D88\u8D39\u8D37", annual_rate: 10.1 }
  ],
  loans: [{ name: "LOAN-2026-00001", applicant: "\u9648\u6668", loan_application: "ACC-LOAP-2026-00001", credit_decision: "DEC-2026-00001", loan_product: "DEMO-SALARY", loan_amount: 8e4, rate_of_interest: 8.8, repayment_periods: 24, repayment_method: "Repay Over Number of Periods", monthly_repayment_amount: 3686, status: "Sanctioned", disbursed_amount: 0 }],
  repayments: [{ name: "LRP-2026-00001", against_loan: "LOAN-2026-00001", applicant: "\u9648\u6668", amount_paid: 3688, posting_date: "2026-10-23", status: "Draft" }],
  accruals: [{ name: "LIA-2026-00001", loan: "LOAN-2026-00001", applicant: "\u9648\u6668", interest_amount: 586.67, posting_date: "2026-10-31", status: "Submitted" }],
  restructures: [{ name: "LRS-2026-00001", loan: "LOAN-2026-00001", applicant: "\u9648\u6668", reason: "\u5BA2\u6237\u7533\u8BF7\u8C03\u6574\u8FD8\u6B3E\u8BA1\u5212", status: "Draft" }],
  writeoffs: [{ name: "LWO-2026-00001", loan: "LOAN-2026-00001", applicant: "\u9648\u6668", write_off_amount: 0, status: "Draft" }],
  snapshots: [{ name: "SNAP-2026-00001", application: "ACC-LOAP-2026-00001", preloan_case: "PRELOAN-2026-00001", captured_at: "2026-09-23 09:30:00", version: "snapshot-1.0", completeness: 100, status: "Ready" }],
  scores: [{ name: "SCORE-2026-00001", application: "ACC-LOAP-2026-00001", snapshot: "SNAP-2026-00001", model_name: "hscredit", model_version: "hscredit-scorecard-demo-1.1", risk_score: 674, risk_grade: "B", probability_of_default: 4.5, positive_factors: "\u5E74\u6536\u5165\u8FBE\u5230\u7A33\u85AA\u5BA2\u7FA4\u8981\u6C42\uFF1B\u8D1F\u503A\u6536\u5165\u6BD4\u5904\u4E8E\u8F83\u4F4E\u533A\u95F4\uFF1B\u5DE5\u4F5C\u4E0E\u4FE1\u7528\u5386\u53F2\u7A33\u5B9A\uFF1B\u672A\u53D1\u73B0\u5386\u53F2\u8FDD\u7EA6", risk_factors: "\u4ECD\u9700\u6838\u9A8C\u6536\u5165\u8BC1\u660E\u4E0E\u6708\u56FA\u5B9A\u8D1F\u503A\u771F\u5B9E\u6027", status: "Completed", engine: "ScoreCard \xB7 WOE/Logistic \u6F14\u793A", last_run_at: "2026-09-23 09:31:00", input_fingerprint: "SNAP-2026-00001 / 7 features", feature_contributions: [{ label: "\u57FA\u7840\u5206", value: 520, note: "\u6A21\u578B\u57FA\u51C6" }, { label: "\u5E74\u6536\u5165", value: 32, note: "\xA5180,000" }, { label: "\u8D1F\u503A\u6536\u5165\u6BD4", value: 28, note: "16.7%" }, { label: "\u5DE5\u4F5C\u7A33\u5B9A\u6027", value: 18, note: "5 \u5E74" }, { label: "\u4FE1\u7528\u5386\u53F2", value: 24, note: "6 \u5E74" }, { label: "\u5386\u53F2\u8FDD\u7EA6", value: 30, note: "\u672A\u53D1\u73B0" }, { label: "\u91D1\u989D\u6536\u5165\u6BD4", value: 14, note: "44.4%" }, { label: "\u7533\u8BF7\u671F\u9650", value: 8, note: "24 \u4E2A\u6708" }] }],
  policyRuns: [{ name: "POLICY-2026-00001", application: "ACC-LOAP-2026-00001", score: "SCORE-2026-00001", engine: "skyhackvip/risk_engine", flow_key: "credit_midloan_flow", policy_version: "1.1", execution_plan: "serial", short_circuit: 1, request_id: "REQ-20260923-00001", hard_reject_hits: 0, review_hits: 1, result: "\u4EBA\u5DE5\u590D\u6838", matched_rules: "\u8EAB\u4EFD\u4E0E\u6388\u6743\u5B8C\u6574\uFF1A\u901A\u8FC7\n\u5BA2\u6237\u7C7B\u578B\u4E0E\u7528\u9014\uFF1A\u901A\u8FC7\n\u91D1\u989D\u671F\u9650\uFF1A\u901A\u8FC7\n\u507F\u503A\u6BD4\u4F8B\uFF1A\u901A\u8FC7\n\u6A21\u578B\u8BC4\u5206\uFF1A\u8FDB\u5165\u4EBA\u5DE5\u590D\u6838\u533A\u95F4", hit_rules: ["SCORE-REVIEW"], tracks: ["start", "hard_reject_ruleset", "review_ruleset", "decision_output"], node_results: [], run_time_ms: 3, last_run_at: "2026-09-23 09:32:00", status: "Completed" }],
  facilities: [{ name: "FACILITY-2026-00001", application: "ACC-LOAP-2026-00001", decision: "DEC-2026-00001", product: "DEMO-SALARY", approved_amount: 8e4, periods: 24, annual_rate: 8.8, repayment_method: "\u7B49\u989D\u672C\u606F", estimated_monthly_payment: 3686, valid_until: "2026-10-23", customer_confirmed: 1, confirmation_method: "\u7F51\u70B9\u9762\u7B7E", status: "Confirmed" }],
  contractReviews: [{ name: "CONTRACT-RISK-2026-00001", application: "ACC-LOAP-2026-00001", facility: "FACILITY-2026-00001", principal: 8e4, annual_rate: 8.8, repayment_method: "\u7B49\u989D\u672C\u606F", overdue_rate: "\u6309\u5408\u540C\u7EA6\u5B9A\u4E0A\u6D6E", early_repayment: "\u652F\u6301\uFF0C\u6309\u5408\u540C\u7EA6\u5B9A\u6267\u884C", fees: "\u65E0\u989D\u5916\u670D\u52A1\u8D39", key_risks: "\u903E\u671F\u5C06\u4EA7\u751F\u7F5A\u606F\u5E76\u5F71\u54CD\u5F81\u4FE1\uFF1B\u63D0\u524D\u8FD8\u6B3E\u6761\u4EF6\u9700\u4EE5\u6B63\u5F0F\u5408\u540C\u4E3A\u51C6", status: "Completed" }],
  approvalOpinions: [{ name: "AI-OPINION-2026-00001", application: "ACC-LOAP-2026-00001", decision: "DEC-2026-00001", facility: "FACILITY-2026-00001", recommendation: "\u5EFA\u8BAE\u901A\u8FC7", summary: "\u5BA2\u6237\u6536\u5165\u7A33\u5B9A\uFF0C\u4FE1\u7528\u5386\u53F2\u6B63\u5E38\uFF0C\u507F\u503A\u6BD4\u4F8B\u5904\u4E8E\u4EA7\u54C1\u5141\u8BB8\u8303\u56F4\u3002\u6A21\u578B\u98CE\u9669\u7B49\u7EA7\u4E3A B\uFF0C\u672A\u547D\u4E2D\u7981\u6B62\u51C6\u5165\u89C4\u5219\u3002\u5EFA\u8BAE\u6388\u4FE1 80,000 \u5143\uFF0C\u671F\u9650 24 \u4E2A\u6708\uFF0C\u6267\u884C\u5E74\u5229\u7387 8.8%\u3002", risk_mitigation: "\u653E\u6B3E\u524D\u518D\u6B21\u6838\u9A8C\u6536\u5165\u8BC1\u660E\u4E0E\u6536\u6B3E\u8D26\u6237\uFF1B\u6301\u7EED\u5173\u6CE8\u6708\u56FA\u5B9A\u8D1F\u503A\u53D8\u5316", status: "Generated" }],
  disbursements: [{ name: "DISB-2026-00001", loan: "LOAN-2026-00001", application: "ACC-LOAP-2026-00001", amount: 8e4, disbursement_date: "2026-09-23", account: "\u6F14\u793A\u6536\u6B3E\u8D26\u6237 ****1001", status: "Ready" }],
  repaymentSchedules: Array.from({ length: 24 }, (_, i) => ({ period: i + 1, due_date: new Date(Date.UTC(2026, 9 + i, 23)).toISOString().slice(0, 10), principal: 3333.33, interest: Math.max(0, 586.67 - i * 20), total: Math.round((3333.33 + Math.max(0, 586.67 - i * 20)) * 100) / 100, status: i === 0 ? "Upcoming" : "Scheduled" })),
  postloanCases: [{ name: "POSTLOAN-2026-00001", loan: "LOAN-2026-00001", applicant: "\u9648\u6668", scenario: "NORMAL", next_due_date: "2026-10-23", outstanding_principal: 8e4, days_past_due: 0, overdue_principal: 0, overdue_interest: 0, overdue_level: "\u6B63\u5E38", route: "\u6B63\u5E38\u8D37\u540E\u7BA1\u7406", contact_status: "\u8054\u7CFB\u65B9\u5F0F\u6709\u6548", risk_status: "\u6B63\u5E38\u5173\u6CE8", last_payment_date: "\u2014", status: "Active" }],
  overdueAssessments: [{ name: "OD-2026-00001", loan: "LOAN-2026-00001", assessed_at: "2026-09-24 10:00:00", is_overdue: 0, days_past_due: 0, overdue_amount: 0, overdue_level: "\u6B63\u5E38", route: "\u6B63\u5E38\u8D37\u540E\u7BA1\u7406", status: "Completed" }],
  collectionStrategies: [{ name: "COL-STR-2026-00001", loan: "LOAN-2026-00001", days_past_due: 0, level: "\u672A\u89E6\u53D1", channel: "\u2014", frequency: "\u2014", next_action: "\u5F53\u524D\u65E0\u50AC\u6536\u4EFB\u52A1", owner: "\u8D37\u540E\u5BA2\u6237\u7ECF\u7406", status: "Standby" }],
  complianceScripts: [{ name: "SCRIPT-2026-00001", loan: "LOAN-2026-00001", scene: "\u9996\u6B21\u903E\u671F\u63D0\u9192", opening: "\u60A8\u597D\uFF0C\u6211\u662F\u672C\u884C\u8D37\u540E\u670D\u52A1\u4EBA\u5458\uFF0C\u73B0\u5C31\u60A8\u7684\u8D37\u6B3E\u8FD8\u6B3E\u4E8B\u9879\u4E0E\u60A8\u8FDB\u884C\u786E\u8BA4\u3002", key_message: "\u8BF7\u60A8\u6838\u5BF9\u5F53\u524D\u5E94\u8FD8\u91D1\u989D\u4E0E\u8FD8\u6B3E\u65E5\u671F\uFF1B\u5982\u9047\u4E34\u65F6\u56F0\u96BE\uFF0C\u53EF\u901A\u8FC7\u5B98\u65B9\u6E20\u9053\u53CD\u9988\u3002", prohibited: "\u4E0D\u5F97\u5A01\u80C1\u3001\u8D2C\u635F\u3001\u6CC4\u9732\u503A\u52A1\u4FE1\u606F\u6216\u5411\u65E0\u5173\u7B2C\u4E09\u65B9\u50AC\u6536\u3002", contact_result: "\u5F85\u8054\u7CFB", status: "Ready" }],
  disposalRecommendations: [{ name: "NPL-REC-2026-00001", loan: "LOAN-2026-00001", ability: "\u6B63\u5E38", willingness: "\u826F\u597D", collateral: "\u4FE1\u7528", recommendation: "\u6301\u7EED\u89C2\u5BDF", estimated_recovery: 8e4, next_review_date: "2026-10-23", status: "Generated" }],
  loanClosures: [{ name: "CLOSE-2026-00001", loan: "LOAN-2026-00001", principal_cleared: 0, interest_cleared: 0, fees_cleared: 1, collection_closed: 1, certificate_status: "\u5F85\u751F\u6210", status: "Pending" }],
  postloanAnalytics: [{ name: "POST-ANALYTICS-2026-09", period: "2026-09", active_loans: 128, normal_rate: 95.8, overdue_rate: 4.2, cure_rate: 68, collection_contact_rate: 83, closure_rate: 72, status: "Generated" }],
  modelEvaluations: [{ name: "MODEL-EVAL-2026-09", period: "2026-09", model: "hscredit-scorecard-demo-1.1", policy: "risk_engine / 1.1", auc: 0.881, ks: 0.46, psi: 0.08, approval_rate: 71.4, bad_rate: 3.6, recommendation: "\u7EF4\u6301\u5F53\u524D\u6A21\u578B\u7248\u672C\uFF1B\u6301\u7EED\u76D1\u63A7 B/C \u98CE\u9669\u5206\u5C42\u4E0E\u4EBA\u5DE5\u590D\u6838\u547D\u4E2D\u7387\u3002", feedback_status: "Ready", status: "Completed" }],
  productRules: [
    { code: "DEMO-SALARY", name: "\u7A33\u85AA\u4FE1\u7528\u8D37", segments: ["salaried"], purposes: ["\u6D88\u8D39", "\u88C5\u4FEE", "\u6559\u80B2", "\u533B\u7597"], min_income: 12e4, min_amount: 2e4, max_amount: 3e5, min_months: 6, max_months: 36, max_dti: 45, min_work_years: 1, min_credit_years: 1, max_defaults: 0, rate: 8.8 },
    { code: "DEMO-PRIME", name: "\u4F18\u4EAB\u4FE1\u7528\u8D37", segments: ["salaried"], purposes: ["\u6D88\u8D39", "\u88C5\u4FEE", "\u6559\u80B2", "\u533B\u7597"], min_income: 24e4, min_amount: 5e4, max_amount: 5e5, min_months: 12, max_months: 36, max_dti: 35, min_work_years: 3, min_credit_years: 3, max_defaults: 0, rate: 6.8 },
    { code: "DEMO-START", name: "\u65B0\u5BA2\u542F\u822A\u8D37", segments: ["salaried"], purposes: ["\u6D88\u8D39", "\u88C5\u4FEE", "\u6559\u80B2"], min_income: 8e4, min_amount: 1e4, max_amount: 5e4, min_months: 6, max_months: 12, max_dti: 50, min_work_years: 1, min_credit_years: 0, max_credit_years: 2, max_defaults: 0, rate: 7.2 },
    { code: "DEMO-BIZ", name: "\u5C0F\u5FAE\u7ECF\u8425\u8D37", segments: ["business"], purposes: ["\u7ECF\u8425\u5468\u8F6C", "\u91C7\u8D2D", "\u5907\u8D27"], min_income: 2e5, min_amount: 5e4, max_amount: 1e6, min_months: 12, max_months: 36, max_dti: 50, min_work_years: 2, min_credit_years: 1, max_defaults: 0, rate: 9.2 },
    { code: "DEMO-FLEX", name: "\u7075\u6D3B\u6D88\u8D39\u8D37", segments: ["salaried"], purposes: ["\u6D88\u8D39", "\u88C5\u4FEE", "\u6559\u80B2", "\u533B\u7597"], min_income: 6e4, min_amount: 5e3, max_amount: 1e5, min_months: 3, max_months: 12, max_dti: 50, min_work_years: 0, min_credit_years: 0, max_defaults: 1, rate: 10.1 }
  ],
  recommendationRuns: [],
  genericDocuments: []
};
const midloanSampleApplications = [
  { name: "ACC-LOAP-2026-00002", applicant: "\u5468\u654F", applicant_type: "Individual", phone: "13900001002", age: 29, home_ownership: "RENT", customer_segment: "salaried", loan_amount: 15e4, repayment_periods: 24, purpose: "\u88C5\u4FEE", annual_income: 3e5, monthly_debt: 2600, work_years: 6, credit_years: 5, prior_default: 0, status: "Open", owner: "Administrator", modified: "2026-10-05 09:15:00", company: "Credit Demo", preloan_case: "\u72EC\u7ACB\u6F14\u793A\u7533\u8BF7", loan_product: "DEMO-PRIME", prequal_result: "\u901A\u8FC7", identity_verified: 1, mobile_verified: 1, information_consent: 1, risk_disclosure_acknowledged: 1, demo_case: true },
  { name: "ACC-LOAP-2026-00003", applicant: "\u738B\u6D9B", applicant_type: "Individual", phone: "13900001003", age: 38, home_ownership: "OWN", customer_segment: "business", loan_amount: 22e4, repayment_periods: 36, purpose: "\u7ECF\u8425\u5468\u8F6C", annual_income: 36e4, monthly_debt: 5500, work_years: 8, credit_years: 9, prior_default: 0, status: "Open", owner: "Administrator", modified: "2026-10-05 09:20:00", company: "Credit Demo", preloan_case: "\u72EC\u7ACB\u6F14\u793A\u7533\u8BF7", loan_product: "DEMO-BIZ", prequal_result: "\u901A\u8FC7", identity_verified: 1, mobile_verified: 1, information_consent: 1, risk_disclosure_acknowledged: 1, demo_case: true }
];
state.applications.push(...midloanSampleApplications);
const recommendations = () => [
  { loan_product: "DEMO-SALARY", product_name: "\u7A33\u85AA\u4FE1\u7528\u8D37", match_score: 83, reference_amount: 8e4, annual_rate: 8.8, selected: state.cases[0].selected_product === "DEMO-SALARY", reasons: "\u5BA2\u6237\u5C5E\u4E8E\u4EA7\u54C1\u652F\u6301\u7684\u53D7\u85AA\u5BA2\u6237\uFF1B\u7533\u8BF7\u91D1\u989D\u548C 24 \u671F\u5904\u4E8E\u4EA7\u54C1\u8303\u56F4\uFF1B\u6536\u5165\u548C\u5F53\u524D\u507F\u503A\u6BD4\u4F8B\u6EE1\u8DB3\u4EA7\u54C1\u57FA\u7840\u8981\u6C42" },
  { loan_product: "DEMO-PRIME", product_name: "\u4F18\u4EAB\u4FE1\u7528\u8D37", match_score: 62, reference_amount: 8e4, annual_rate: 6.8, selected: state.cases[0].selected_product === "DEMO-PRIME", reasons: "\u5BA2\u6237\u7C7B\u578B\u4E0E\u8D37\u6B3E\u7528\u9014\u7B26\u5408\u4EA7\u54C1\u8303\u56F4\uFF1B\u7533\u8BF7\u671F\u9650\u6EE1\u8DB3\u8981\u6C42\uFF1B\u5EFA\u8BAE\u8FDB\u4E00\u6B65\u6838\u5BF9\u6750\u6599\u5B8C\u6574\u6027" }
];
state.cases[0].recommendations = recommendations();
const initialDemoState = clone(state);
const persistedKeys = ["cases", "leads", "applications", "decisions", "todos", "products", "loans", "repayments", "accruals", "restructures", "writeoffs", "snapshots", "scores", "policyRuns", "facilities", "contractReviews", "approvalOpinions", "disbursements", "repaymentSchedules", "postloanCases", "overdueAssessments", "collectionStrategies", "complianceScripts", "disposalRecommendations", "loanClosures", "postloanAnalytics", "modelEvaluations", "productRules", "recommendationRuns", "genericDocuments", "files"];
function statePayload() {
  const payload = { schema_version: 1 };
  persistedKeys.forEach((key) => payload[key] = clone(state[key]));
  return payload;
}
async function persistState() {
  try {
    const response = await fetch(window.__API__("/api/state") + (function(b){var s=JSON.stringify(b);return s.length<=5000?"?__payload="+encodeURIComponent(s):""})(statePayload()), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(statePayload()) });
    if (!response.ok) throw new Error(await response.text());
    return true;
  } catch (error) {
    console.warn("state persistence unavailable", error);
    toast("保存失败：" + error.message);
    return false;
  }
}
async function hydrateState() {
  var _a;
  try {
    const response = await fetch(window.__API__("/api/state"), { cache: "no-store" });
    if (!response.ok) throw new Error(await response.text());
    const data = await response.json();
    if (data.state) {
      persistedKeys.forEach((key) => {
        if (Array.isArray(data.state[key])) {
          const defaults = state[key] || [];
          state[key] = data.state[key].map((saved) => {
            const base = defaults.find((item) => (item == null ? void 0 : item.name) && item.name === (saved == null ? void 0 : saved.name));
            return base ? { ...base, ...saved } : saved;
          });
        }
      });
      if (((_a = state.policyRuns[0]) == null ? void 0 : _a.policy_version) === "sky-policy-1.0") state.policyRuns[0].policy_version = "1.1";
      window.demoDataError = "";
    } else throw new Error("数据库没有返回业务记录");
  } catch (error) {
    console.warn("database load failed", error);
    window.demoDataError = "业务数据未能读取：" + error.message;
  }
  render();
}
function clone(value) {
  return JSON.parse(JSON.stringify(value));
}
function toast(message) {
  const el = document.querySelector("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove("show"), 1800);
}
function filterRows(rows, filters) {
  if (!filters) return rows;
  return rows.filter((row) => Object.entries(filters).every(([key, value]) => {
    if (Array.isArray(value)) {
      const [op, expected] = value;
      if (op === "!=") return row[key] !== expected;
      return true;
    }
    return row[key] === value;
  }));
}
function getRows(doctype) {
  return { Lead: state.leads, "Credit Preloan Case": state.cases, "Loan Product": state.products, "Loan Application": state.applications, "Credit Decision": state.decisions, ToDo: state.todos, Loan: state.loans, "Loan Repayment": state.repayments, "Loan Interest Accrual": state.accruals, "Loan Restructure": state.restructures, "Loan Write Off": state.writeoffs }[doctype] || [];
}
window.frappe = {
  db: {
    count: async (doctype) => getRows(doctype).length,
    get_list: async (doctype, options = {}) => clone(filterRows(getRows(doctype), options.filters).slice(0, options.limit || 100)),
    get_doc: async (doctype, name) => {
      const row = getRows(doctype).find((item) => item.name === name);
      if (!row) throw new Error("\u8BB0\u5F55\u4E0D\u5B58\u5728");
      return clone(row);
    }
  },
  router: { slug: (value) => String(value).toLowerCase().replaceAll(" ", "-") },
  format: (value, options) => (options == null ? void 0 : options.fieldtype) === "Currency" ? Number(value || 0).toLocaleString("zh-CN", { style: "currency", currency: options.options || "CNY", maximumFractionDigits: 0 }) : String(value != null ? value : ""),
  show_alert: ({ message } = {}) => toast(message || "\u64CD\u4F5C\u5B8C\u6210"),
  msgprint: (arg) => toast(typeof arg === "string" ? arg : (arg == null ? void 0 : arg.message) || "\u64CD\u4F5C\u672A\u5B8C\u6210"),
  call: async ({ method, args = {} }) => ({ message: await mockCall(method, args) }),
  ui: { FileUploader: class {
    constructor(options) {
      var _a;
      const input = document.createElement("input");
      input.type = "file";
      input.className = "upload-input";
      input.accept = (((_a = options.restrictions) == null ? void 0 : _a.allowed_file_types) || []).join(",");
      document.body.appendChild(input);
      input.addEventListener("change", () => {
        var _a2;
        const file = input.files[0];
        if (file) {
          const info = { file_name: file.name, file_url: URL.createObjectURL(file), _file: file };
          state.files.unshift(info);
          (_a2 = options.on_success) == null ? void 0 : _a2.call(options, info);
        }
        input.remove();
      });
      input.click();
    }
  } }
};
async function mockCall(method, args) {
  const doc = state.cases.find((item) => item.name === (args.case_name || CASE_NAME)) || state.cases[0];
  if (method.endsWith("get_recommendation_workbench")) return { cases: clone(state.cases), files: clone(state.files.map(({ _file, ...x }) => x)), case: clone(doc) };
  if (method.endsWith("apply_extracted_fields")) {
    const fields = typeof args.fields === "string" ? JSON.parse(args.fields) : args.fields;
    Object.assign(doc, fields);
    await persistState();
    return clone(doc);
  }
  if (method.endsWith("parse_uploaded_document")) return { parser: "\u6D4F\u89C8\u5668 OCR \u6F14\u793A", characters: 186, preview: "\u5BA2\u6237\u59D3\u540D\uFF1A\u9648\u6668\n\u8054\u7CFB\u65B9\u5F0F\uFF1A13900001001\n\u5E74\u6536\u5165\uFF1A180000\n\u7533\u8BF7\u91D1\u989D\uFF1A80000\n\u8D37\u6B3E\u7528\u9014\uFF1A\u88C5\u4FEE", fields: { customer_name: "\u9648\u6668", phone: "13900001001", annual_income: 18e4, loan_amount: 8e4, purpose: "\u88C5\u4FEE" } };
  if (method.endsWith("run_interactive_recommendation")) {
    doc.recommendations = recommendations();
    doc.selected_product = "";
    await persistState();
    return { case: clone(doc), engine: { recommendations: [{ name: "\u7A33\u85AA\u4FE1\u7528\u8D37" }, { name: "\u4F18\u4EAB\u4FE1\u7528\u8D37" }], excluded: [{ name: "\u65B0\u5BA2\u542F\u822A\u8D37", reasons: ["\u7533\u8BF7\u91D1\u989D\u4E0D\u5728\u4EA7\u54C1\u8303\u56F4"] }, { name: "\u5C0F\u5FAE\u7ECF\u8425\u8D37", reasons: ["\u5BA2\u6237\u7C7B\u578B\u4E0D\u7B26\u5408\u4EA7\u54C1\u8303\u56F4", "\u8D37\u6B3E\u7528\u9014\u4E0D\u5728\u652F\u6301\u8303\u56F4"] }, { name: "\u7075\u6D3B\u6D88\u8D39\u8D37", reasons: ["\u5F53\u524D\u671F\u9650\u4E0D\u7B26\u5408\u4EA7\u54C1\u89C4\u5219"] }] } };
  }
  if (method.endsWith("confirm_recommended_product")) {
    doc.selected_product = args.product_code;
    doc.product_confirmation_note = args.note || "";
    doc.recommendations = recommendations();
    await persistState();
    return clone(doc);
  }
  throw new Error("\u6F14\u793A\u63A5\u53E3\u672A\u914D\u7F6E\uFF1A" + method);
}
const navItems = [
  ["总览", "home"], ["信贷产品", "loans"], ["财务", "accounting"],
  ["采购", "buying"], ["销售", "selling"], ["押品管理", "stock"],
  ["信贷资产", "assets"], ["项目", "projects"], ["客户支持", "support"],
  ["客户关系", "crm"], ["工具", "tools"], ["系统设置", "erpnext-settings"]
];
const icon = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="1.5"></rect><path d="M8 5V3.5h8V5M7 10h10M8 14h3M14 14h2"></path></svg>`;
function navigationTrigger() {
  return '<button type="button" class="nav-menu-trigger" aria-label="\u6253\u5F00\u76EE\u5F55" aria-expanded="false" title="\u6253\u5F00\u76EE\u5F55"><span class="hamburger" aria-hidden="true"></span></button>';
}
function shell(title, body) {
  return `<div class="desk"><aside class="desk-sidebar"><div class="desk-brand">${navigationTrigger()}<span>信贷业务平台</span></div><nav class="sidebar-scroll">${navItems.map(([item, route]) => `<a class="sidebar-item" data-nav-route="${route}" href="/app/${route}"><span class="side-icon">${icon}</span><span>${item}</span></a>`).join("")}</nav></aside><main class="desk-main"><div class="desk-topbar"><span class="desk-title">${navigationTrigger()}<span>${title}</span></span><div class="top-actions" id="demo-session-slot"></div></div><div class="workspace">${body}</div></main></div>`;
}
function shortcuts(items) {
  return `<h2 class="shortcut-title">\u4E1A\u52A1\u5165\u53E3</h2><div class="shortcut-grid">${items.map(([name, count, href]) => `<a class="shortcut" href="${href}"><span class="shortcut-name">${name}</span><span class="shortcut-count">${count}</span></a>`).join("")}</div>`;
}
function blockMount(name) {
  return `<div class="workspace-block"><div class="custom-block-host" data-block="${name}"></div></div>`;
}
const moduleWorkspaces = {
  accounting: { title: "Accounting", shortcuts: [["Sales Invoice", "0 Overdue"], ["Purchase Invoice", "0 Unpaid"], ["Payment Entry", "0 Draft"], ["Journal Entry", "0 Draft"]], groups: { Accounting: ["Chart of Accounts", "Company", "Journal Entry", "Payment Entry"], Receivables: ["Sales Invoice", "Customer", "Payment Request", "Accounts Receivable"], Payables: ["Purchase Invoice", "Supplier", "Payment Entry", "Accounts Payable"], "Key Reports": ["General Ledger", "Trial Balance", "Balance Sheet", "Profit and Loss Statement"] } },
  buying: { title: "Buying", shortcuts: [["Supplier", "Service Providers"], ["Request for Quotation", "Sourcing"], ["Purchase Order", "Active"], ["Purchase Analytics", "Report"]], groups: { "Procurement Categories": ["External Data and Services", "Technical Services", "Software and Infrastructure", "Professional Services"], "Procurement Management": ["Supplier", "Request for Quotation", "Supplier Quotation", "Purchase Order", "Purchase Invoice", "Payment Entry"], "Key Reports": ["Purchase Analytics", "Procurement Tracker"] } },
  selling: { title: "Selling", shortcuts: [["Customer", "0 Active"], ["Quotation", "0 Open"], ["Sales Order", "0 To Deliver"], ["Sales Analytics", "Report"]], groups: { Selling: ["Quotation", "Sales Order", "Delivery Note", "Sales Invoice"], "Customers & Contacts": ["Customer", "Customer Group", "Contact", "Address"], "Items & Pricing": ["Item", "Item Price", "Price List", "Pricing Rule"], "Key Reports": ["Sales Analytics", "Sales Order Analysis", "Gross Profit", "Customer Ledger Summary"] } },
  stock: { title: "Stock", shortcuts: [["Item", "0 Enabled"], ["Warehouse", "0"], ["Stock Entry", "0 Draft"], ["Stock Ledger", "Report"]], groups: { Stock: ["Stock Entry", "Delivery Note", "Purchase Receipt", "Stock Reconciliation"], "Items and Pricing": ["Item", "Item Group", "Item Price", "Price List"], Warehouse: ["Warehouse", "Warehouse Type", "Putaway Rule"], "Key Reports": ["Stock Ledger", "Stock Balance", "Stock Ageing", "Item Shortage Report"] } },
  assets: { title: "Credit Asset Portfolio", shortcuts: [["Loan", "Portfolio"], ["Postloan Case", "Servicing"], ["Overdue Assessment", "Risk"], ["Loan Outstanding Report", "Report"]], groups: { "Asset Portfolio": ["Loan", "Loan Repayment Schedule", "Loan Outstanding Report"], "Asset Quality": ["Postloan Case", "Overdue Assessment", "Loan Restructure", "Loan Write Off"] } },
  projects: { title: "Projects", shortcuts: [["Project", "0 Open"], ["Task", "0 Open"], ["Timesheet", "0 Draft"], ["Project Billing Summary", "Report"]], groups: { Projects: ["Project", "Task", "Project Template", "Project Type"], Time: ["Timesheet", "Activity Type", "Activity Cost"], "Key Reports": ["Project Billing Summary", "Project Profitability", "Delayed Tasks Summary"] } },
  support: { title: "Support", shortcuts: [["Issue", "0 Open"], ["Warranty Claim", "0 Open"], ["Maintenance Visit", "0"], ["Support Analytics", "Report"]], groups: { Support: ["Issue", "Warranty Claim", "Service Level Agreement", "Maintenance Visit"], Settings: ["Support Settings", "Issue Type", "Service Day"], "Key Reports": ["Support Analytics", "Issue Summary", "First Response Time for Issues"] } },
  loans: { title: "Loans", shortcuts: [["Loan Product", "5 Enabled"], ["Loan Application", "1 Open"], ["Loan", "1 Sanctioned"], ["Loan Repayment", "1 Draft"]], groups: { Loans: ["Loan Product", "Loan Application", "Loan", "Loan Disbursement"], Repayment: ["Loan Repayment", "Loan Interest Accrual", "Loan Repayment Schedule"], Restructure: ["Loan Restructure", "Loan Write Off", "Loan Security Assignment"], "Key Reports": ["Loan Repayment and Closure", "Loan Interest Report", "Loan Outstanding Report"] } },
  crm: { title: "CRM", shortcuts: [["Lead", "3 Open"], ["Opportunity", "0 Open"], ["Customer", "0 Active"], ["Sales Funnel", "Report"]], groups: { CRM: ["Lead", "Opportunity", "Customer", "Contact", "Address"], Campaign: ["Campaign", "Email Campaign", "Newsletter"], "Key Reports": ["Sales Funnel", "Lead Details", "Inactive Customers"] } },
  tools: { title: "Tools", shortcuts: [["Data Import", "Open"], ["Customize Form", "Open"], ["Role Permission Manager", "Open"], ["System Console", "Open"]], groups: { Data: ["Data Import", "Data Export", "Activity Log"], Customization: ["Customize Form", "Custom Field"], Administration: ["User", "Role Permission Manager", "System Console"] } },
  "erpnext-settings": { title: "System Settings", shortcuts: [["Usage Analysis", "Open"], ["Accounts Settings", "Open"], ["Selling Settings", "Open"], ["Buying Settings", "Open"]], groups: { Settings: ["Usage Analysis", "Accounts Settings", "Selling Settings", "Buying Settings", "Stock Settings"], Master: ["Company", "Global Defaults", "System Settings", "Naming Series"] } },
};
function routeFromLabel(label) {
  return label.toLowerCase().replaceAll("&", "and").replaceAll(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function uiLabel(label) {
  var _a;
  return ((_a = window.workspaceZh) == null ? void 0 : _a[label]) || label;
}
function moduleWorkspace(data) {
  const liveDoctypes = /* @__PURE__ */ new Set(["Lead", "Loan Product", "Loan Application", "Loan", "Loan Repayment"]);
  const short = `<div class="erp-shortcut-title">\u5E38\u7528\u5165\u53E3</div><div class="erp-shortcuts">${data.shortcuts.map(([name, status]) => {
    const route = routeFromLabel(name), count = liveDoctypes.has(name) ? getRows(name).length : genericConfig(route).rows().length;
    return `<a href="/app/${route}"><span class="erp-shortcut-icon">${icon}</span><b>${uiLabel(name)}</b><small>${status === "Report" ? "\u67E5\u770B\u62A5\u8868" : `${count} \u6761\u8BB0\u5F55`}</small></a>`;
  }).join("")}</div>`;
  const groups = Object.entries(data.groups).map(([title, items]) => `<section class="erp-link-group"><h3>${uiLabel(title)}</h3>${items.map((item) => `<a href="/app/${routeFromLabel(item)}">${uiLabel(item)}</a>`).join("")}</section>`).join("");
  const entryCount = new Set(Object.values(data.groups).flat()).size;
  return `<div class="erp-workspace"><section class="erp-chart"><div><b>${uiLabel(data.title)}\u5DE5\u4F5C\u533A</b><small>\u5173\u8054 ${entryCount} \u4E2A\u9875\u9762\u5165\u53E3</small></div><div class="chart-bars">${Object.values(data.groups).map((items) => `<i style="height:${Math.max(20, Math.round(items.length / 8 * 100))}%" title="${items.length} \u4E2A\u5165\u53E3"></i>`).join("")}</div></section>${short}<h2 class="erp-reports-title">\u4E1A\u52A1\u9875\u9762\u4E0E\u62A5\u8868</h2><div class="erp-groups">${groups}</div></div>`;
}
const midloanStages = [
  ["credit-application-snapshot", "\u63D0\u53D6\u7533\u8BF7\u65F6\u70B9\u6570\u636E", "\u7CFB\u7EDF\u81EA\u52A8"],
  ["hscredit-scoring", "hscredit \u6A21\u578B\u8BC4\u5206", "AI \u6A21\u578B"],
  ["credit-policy-decision", "\u5929\u7F51\u51C6\u5165\u4E0E\u5BA1\u6279\u7B56\u7565", "\u89C4\u5219\u5F15\u64CE"],
  ["credit-decision-result", "\u51B3\u7B56\u7ED3\u679C", "\u7ED3\u679C\u5206\u6D41"],
  ["credit-facility-confirmation", "\u786E\u8BA4\u6388\u4FE1\u65B9\u6848", "\u4EBA\u5DE5\u786E\u8BA4"],
  ["ai-contract-risk", "AI \u5408\u540C\u98CE\u9669\u89E3\u8BFB", "AI \u8F85\u52A9"],
  ["ai-approval-opinion", "AI \u8F85\u52A9\u5BA1\u6279\u610F\u89C1", "AI \u8F85\u52A9"],
  ["loan-disbursement", "\u521B\u5EFA\u8D37\u6B3E\u4E0E\u653E\u6B3E", "\u539F\u751F\u5355\u636E"]
];
const mv = (value) => value === null || value === void 0 || value === "" ? "\u2014" : value;
const yuan = (value) => Number(value || 0).toLocaleString("zh-CN", { style: "currency", currency: "CNY", maximumFractionDigits: 2 });
function sourceRow(label, source, value, status = "\u5DF2\u5BF9\u9F50") {
  return `<tr><td>${label}</td><td><code>${source}</code></td><td>${mv(value)}</td><td><span class="align-status">${status}</span></td></tr>`;
}
function sourceTable(rows) {
  return `<div class="source-table-wrap"><table class="source-table"><thead><tr><th>\u4E1A\u52A1\u5B57\u6BB5</th><th>\u5F53\u524D\u9879\u76EE\u6570\u636E\u6765\u6E90</th><th>\u672C\u6B21\u503C</th><th>\u72B6\u6001</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
}
function outputGrid(items) {
  return `<div class="stage-output-grid">${items.map(([label, value, note]) => `<div><small>${label}</small><strong>${mv(value)}</strong>${note ? `<span>${note}</span>` : ""}</div>`).join("")}</div>`;
}
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
function calculateHscreditScore(application) {
  const annualIncome = Number(application.annual_income || 0), monthlyDebt = Number(application.monthly_debt || 0), workYears = Number(application.work_years || 0), creditYears = Number(application.credit_years || 0), priorDefault = Number(application.prior_default || 0), loanAmount = Number(application.loan_amount || 0), periods = Number(application.repayment_periods || 0);
  const debtRatio = annualIncome > 0 ? monthlyDebt * 12 / annualIncome : 1;
  const amountRatio = annualIncome > 0 ? loanAmount / annualIncome : 2;
  const contributions = [
    { label: "\u57FA\u7840\u5206", value: 520, note: "\u6A21\u578B\u57FA\u51C6" },
    { label: "\u5E74\u6536\u5165", value: annualIncome >= 18e4 ? 32 : annualIncome >= 12e4 ? 18 : annualIncome >= 8e4 ? 4 : -28, note: yuan(annualIncome) },
    { label: "\u8D1F\u503A\u6536\u5165\u6BD4", value: debtRatio <= 0.2 ? 28 : debtRatio <= 0.35 ? 12 : debtRatio <= 0.5 ? -12 : -38, note: (debtRatio * 100).toFixed(1) + "%" },
    { label: "\u5DE5\u4F5C\u7A33\u5B9A\u6027", value: workYears >= 5 ? 18 : workYears >= 2 ? 8 : -14, note: workYears + " \u5E74" },
    { label: "\u4FE1\u7528\u5386\u53F2", value: creditYears >= 5 ? 24 : creditYears >= 2 ? 10 : -12, note: creditYears + " \u5E74" },
    { label: "\u5386\u53F2\u8FDD\u7EA6", value: priorDefault ? -95 : 30, note: priorDefault ? "\u5B58\u5728" : "\u672A\u53D1\u73B0" },
    { label: "\u91D1\u989D\u6536\u5165\u6BD4", value: amountRatio <= 0.6 ? 14 : amountRatio <= 1 ? 2 : -22, note: (amountRatio * 100).toFixed(1) + "%" },
    { label: "\u7533\u8BF7\u671F\u9650", value: periods <= 24 ? 8 : periods <= 36 ? 2 : -8, note: periods + " \u4E2A\u6708" }
  ];
  const riskScore = Math.round(clamp(contributions.reduce((sum, item) => sum + item.value, 0), 300, 850));
  const probability = Math.round(100 / (1 + Math.exp((riskScore - 540) / 44)) * 10) / 10;
  const riskGrade = riskScore >= 750 ? "A" : riskScore >= 650 ? "B" : riskScore >= 580 ? "C" : "D";
  const positives = contributions.filter((item) => item.label !== "\u57FA\u7840\u5206" && item.value > 0).map((item) => `${item.label}\uFF08+${item.value}\uFF09`);
  const risks = contributions.filter((item) => item.value < 0).map((item) => `${item.label}\uFF08${item.value}\uFF09`);
  return { risk_score: riskScore, risk_grade: riskGrade, probability_of_default: probability, positive_factors: positives.length ? positives.join("\uFF1B") : "\u6682\u65E0\u660E\u663E\u6B63\u5411\u56E0\u7D20", risk_factors: risks.length ? risks.join("\uFF1B") : "\u672A\u53D1\u73B0\u663E\u8457\u6A21\u578B\u98CE\u9669\u9879\uFF0C\u4ECD\u9700\u6838\u9A8C\u539F\u59CB\u6750\u6599", feature_contributions: contributions, engine: "ScoreCard \xB7 WOE/Logistic \u6F14\u793A", last_run_at: (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false }), input_fingerprint: `${state.snapshots[0].name} / ${contributions.length - 1} features`, status: "Completed" };
}
function scoreInput(label, field2, value, suffix = "") {
  return `<label class="score-input"><span>${label}</span><div><input type="number" data-score-field="${field2}" value="${value}">${suffix ? `<em>${suffix}</em>` : ""}</div></label>`;
}
function scoreSelect(label, field2, value, options) {
  return `<label class="score-input"><span>${label}</span><div><select data-score-field="${field2}" data-score-type="string">${options.map(([option, text]) => `<option value="${option}" ${option === value ? "selected" : ""}>${text}</option>`).join("")}</select></div></label>`;
}
function contributionTable(items = []) {
  return `<div class="contribution-table"><div class="contribution-head"><span>\u8BC4\u5206\u7279\u5F81</span><span>\u672C\u6B21\u8F93\u5165</span><span>\u5206\u503C\u8D21\u732E</span></div>${items.map((item) => `<div class="contribution-row"><b>${item.label}</b><span>${item.note}</span><strong class="${item.value < 0 ? "negative" : ""}">${item.value > 0 ? "+" : ""}${item.value}</strong></div>`).join("")}</div>`;
}
function creditRiskTier(pd) {
  if (pd >= 70) return ["REJECTED", "\u9AD8\u98CE\u9669", "\u8D85\u8FC7\u7EC4\u5408\u98CE\u9669\u5BB9\u5FCD\u5EA6"];
  if (pd >= 55) return ["CONDITIONAL APPROVAL", "\u4E2D\u9AD8\u98CE\u9669", "\u964D\u989D\u5E76\u63D0\u9AD8\u5B9A\u4EF7\uFF0C\u9700\u9AD8\u7EA7\u5BA1\u6279"];
  if (pd >= 40) return ["APPROVED WITH REVIEW", "\u4E2D\u7B49\u98CE\u9669", "\u653E\u6B3E\u524D\u8FDB\u5165\u6807\u51C6\u4EBA\u5DE5\u5BA1\u67E5"];
  return ["APPROVED", "\u4F4E\u98CE\u9669", "\u6A21\u578B\u53E3\u5F84\u5EFA\u8BAE\u6309\u6807\u51C6\u6761\u4EF6\u8FDB\u5165\u540E\u7EED\u7B56\u7565\u5224\u65AD"];
}
function sensitivitySeries(application, field2, values, format) {
  return values.map((value) => {
    const scenario = { ...application, [field2]: value };
    const result = calculateHscreditScore(scenario);
    return { value: format(value), pd: result.probability_of_default, score: result.risk_score, current: Number(application[field2]) === Number(value) };
  });
}
function sensitivityRow(label, items) {
  const max = Math.max(...items.map((item) => item.pd), 1);
  return `<div class="sensitivity-row"><b>${label}</b><div>${items.map((item) => `<span class="sensitivity-point ${item.current ? "current" : ""}"><i style="height:${Math.max(8, Math.round(item.pd / max * 100))}%"></i><em>${item.pd}%</em><small>${item.value}</small></span>`).join("")}</div></div>`;
}
function creditRiskAnalyserPanel(app, score, product) {
  const pd = Number(score.probability_of_default || 0), tier = creditRiskTier(pd), loanPct = Number(app.loan_amount || 0) / Math.max(Number(app.annual_income || 1), 1), rate = Number((product == null ? void 0 : product.annual_rate) || 8.8);
  const incomeValues = [9e4, 12e4, 18e4, 24e4, 3e5], amountValues = [4e4, 6e4, 8e4, 12e4, 16e4], creditValues = [1, 3, 6, 10, 15], workValues = [0, 2, 5, 8, 12];
  const mappings = [["person_age", app.age || 32], ["person_income", yuan(app.annual_income)], ["person_home_ownership", app.home_ownership || "MORTGAGE"], ["person_emp_length", app.work_years + " \u5E74"], ["loan_intent", app.purpose], ["loan_amnt", yuan(app.loan_amount)], ["cb_person_default_on_file", app.prior_default ? "Y" : "N"], ["cb_person_cred_hist_length", app.credit_years + " \u5E74"]];
  return `<section class="credit-risk-analyser"><div class="cra-head"><div><span>\u8F85\u52A9\u6A21\u578B\u5206\u6790\u5C42</span><h3>CreditRisk Analyser</h3><p>\u7528\u4E8E\u6A21\u578B\u5BF9\u6BD4\u3001\u654F\u611F\u6027\u5206\u6790\u548C\u89E3\u91CA\u6027\u8865\u5145\uFF1B\u5176\u5BA1\u6279\u5EFA\u8BAE\u4E0D\u8986\u76D6\u5929\u7F51\u7B56\u7565\u7ED3\u679C\u3002</p></div><b>Logistic Regression \xB7 AUC 0.8811</b></div><div class="cra-summary"><div><small>\u8F85\u52A9\u6A21\u578B\u5EFA\u8BAE</small><strong>${tier[0]}</strong><span>${tier[1]} \xB7 ${tier[2]}</span></div><div><small>\u5F53\u524D PD</small><strong>${pd}%</strong><span>\u56DB\u6863\u9608\u503C\uFF1A40% / 55% / 70%</span></div><div><small>\u8D37\u6B3E\u6536\u5165\u6BD4</small><strong>${(loanPct * 100).toFixed(1)}%</strong><span>loan_percent_income</span></div><div><small>\u5229\u7387 \xD7 \u6536\u5165\u538B\u529B</small><strong>${(rate * loanPct).toFixed(2)}</strong><span>int_rate_x_loan_pct</span></div></div><div class="cra-layout"><section><div class="score-section-title"><b>\u56DB\u7EF4\u654F\u611F\u6027\u5206\u6790</b><span>\u67F1\u8D8A\u9AD8\u8868\u793A\u9884\u6D4B\u98CE\u9669\u8D8A\u9AD8</span></div>${sensitivityRow("\u5E74\u6536\u5165", sensitivitySeries(app, "annual_income", incomeValues, (value) => Math.round(value / 1e4) + "\u4E07"))}${sensitivityRow("\u7533\u8BF7\u91D1\u989D", sensitivitySeries(app, "loan_amount", amountValues, (value) => Math.round(value / 1e4) + "\u4E07"))}${sensitivityRow("\u4FE1\u7528\u5386\u53F2", sensitivitySeries(app, "credit_years", creditValues, (value) => value + "\u5E74"))}${sensitivityRow("\u5DE5\u4F5C\u5E74\u9650", sensitivitySeries(app, "work_years", workValues, (value) => value + "\u5E74"))}</section><aside><div class="score-section-title"><b>\u6A21\u578B\u8F93\u5165\u6620\u5C04</b><span>8 \u4E2A API \u5B57\u6BB5</span></div>${mappings.map(([fieldName, value]) => `<div class="cra-map"><code>${fieldName}</code><b>${value}</b></div>`).join("")}</aside></div><div class="cra-models"><div><small>Production</small><b>Logistic Regression</b><span>AUC 0.8811 \xB7 \u53EF\u5BA1\u8BA1\u7CFB\u6570\u8D21\u732E</span></div><div><small>Challenger</small><b>XGBoost</b><span>AUC 0.9503 \xB7 Staging</span></div><div><small>Challenger</small><b>LightGBM</b><span>AUC 0.9505 \xB7 Staging</span></div></div></section>`;
}
function hscreditRuntime() {
  return `<div class="model-runtime"><div class="runtime-title"><b>\u6A21\u578B\u6267\u884C\u94FE</b><span>hscredit ScoreCard \u6F14\u793A</span></div><div class="runtime-steps"><div class="runtime-step" data-runtime-step="0"><i>01</i><b>\u8BFB\u53D6\u5FEB\u7167</b><span>\u6821\u9A8C\u8F93\u5165\u5B8C\u6574\u6027</span></div><div class="runtime-step" data-runtime-step="1"><i>02</i><b>\u7279\u5F81\u8F6C\u6362</b><span>\u5206\u7BB1\u4E0E WOE \u6620\u5C04</span></div><div class="runtime-step" data-runtime-step="2"><i>03</i><b>\u8BC4\u5206\u8BA1\u7B97</b><span>\u8BA1\u7B97\u8BC4\u5206\u4E0E\u8FDD\u7EA6\u6982\u7387</span></div><div class="runtime-step" data-runtime-step="3"><i>04</i><b>\u7ED3\u679C\u89E3\u91CA</b><span>\u751F\u6210\u7279\u5F81\u8D21\u732E\u4E0E\u7B49\u7EA7</span></div></div></div>`;
}
function midloanInlineScoring() {
  const app = state.applications[0], score = state.scores[0];
  return `<section class="inline-model"><div class="inline-model-head"><div><span>02 \xB7 AI \u6A21\u578B</span><h2>hscredit \u6A21\u578B\u8BC4\u5206</h2><p>\u5728\u8D37\u4E2D\u5DE5\u4F5C\u53F0\u76F4\u63A5\u8C03\u6574\u7533\u8BF7\u5FEB\u7167\u5E76\u8FD0\u884C\u8BC4\u5206\uFF0C\u7ED3\u679C\u540C\u6B65\u8FDB\u5165\u5929\u7F51\u7B56\u7565\u8282\u70B9\u3002</p></div><a href="/app/hscredit-scoring">\u6253\u5F00\u5B8C\u6574\u8BC4\u5206\u8BE6\u60C5 \u2192</a></div><div class="score-workbench"><div class="score-editor"><div class="score-section-title"><b>\u7533\u8BF7\u5FEB\u7167\u8F93\u5165</b><span>${score.model_version}</span></div><div class="score-input-grid">${scoreInput("\u5E74\u6536\u5165", "annual_income", app.annual_income, "\u5143")}${scoreInput("\u6708\u56FA\u5B9A\u8D1F\u503A", "monthly_debt", app.monthly_debt, "\u5143")}${scoreInput("\u5DE5\u4F5C\u5E74\u9650", "work_years", app.work_years, "\u5E74")}${scoreInput("\u4FE1\u7528\u5386\u53F2", "credit_years", app.credit_years, "\u5E74")}${scoreInput("\u5386\u53F2\u8FDD\u7EA6\u6B21\u6570", "prior_default", app.prior_default, "\u6B21")}${scoreInput("\u7533\u8BF7\u91D1\u989D", "loan_amount", app.loan_amount, "\u5143")}${scoreInput("\u7533\u8BF7\u671F\u9650", "repayment_periods", app.repayment_periods, "\u6708")}</div>${hscreditRuntime()}</div><aside class="score-result"><span>\u5F53\u524D\u6A21\u578B\u7ED3\u679C</span><div class="score-dial"><strong>${score.risk_score}</strong><small>\u98CE\u9669\u8BC4\u5206 / 850</small></div><div class="score-result-row"><span>\u98CE\u9669\u7B49\u7EA7</span><b>${score.risk_grade}</b></div><div class="score-result-row"><span>\u8FDD\u7EA6\u6982\u7387</span><b>${score.probability_of_default}%</b></div><button class="stage-run inline-score-run" data-stage-index="1">\u8FD0\u884C hscredit \u6A21\u578B</button></aside></div><div class="inline-model-foot"><span>\u8F93\u51FA\uFF1A${score.risk_score} \u5206 \xB7 ${score.risk_grade} \u7EA7 \xB7 PD ${score.probability_of_default}%</span><span>\u4E0B\u4E00\u8282\u70B9\uFF1A\u5929\u7F51\u51C6\u5165\u4E0E\u5BA1\u6279\u7B56\u7565</span></div></section>`;
}
function buildRiskEngineDecision() {
  const app = state.applications[0], pre = state.cases[0], score = state.scores[0];
  const identityReady = Boolean(app.identity_verified && app.mobile_verified && app.information_consent && app.risk_disclosure_acknowledged);
  const debtRatio = Number(app.annual_income) > 0 ? Number(app.monthly_debt) * 12 / Number(app.annual_income) : 1;
  const features = { identity_ready: identityReady, prequal_result: app.prequal_result, risk_score: Number(score.risk_score), risk_grade: score.risk_grade, probability_of_default: Number(score.probability_of_default), prior_default: Number(app.prior_default || 0), debt_ratio: Math.round(debtRatio * 1e3) / 10, loan_amount: Number(app.loan_amount || 0), annual_income: Number(app.annual_income || 0), repayment_periods: Number(app.repayment_periods || 0) };
  const definitions = [
    { id: "AUTH-REJECT", group: "\u786C\u62D2\u7EDD\u89C4\u5219\u96C6", label: "\u8EAB\u4EFD\u4E0E\u6388\u6743\u5FC5\u987B\u5B8C\u6574", dsl: "identity_ready == false", actual: identityReady ? "true" : "false", strategy: "reject", hit: !identityReady },
    { id: "PREQUAL-REJECT", group: "\u786C\u62D2\u7EDD\u89C4\u5219\u96C6", label: "\u8D37\u524D\u8D44\u683C\u521D\u7B5B\u672A\u901A\u8FC7", dsl: 'prequal_result != "\u901A\u8FC7"', actual: features.prequal_result, strategy: "reject", hit: features.prequal_result !== "\u901A\u8FC7" },
    { id: "DEFAULT-REJECT", group: "\u786C\u62D2\u7EDD\u89C4\u5219\u96C6", label: "\u5B58\u5728\u5386\u53F2\u8FDD\u7EA6", dsl: "prior_default > 0", actual: String(features.prior_default), strategy: "reject", hit: features.prior_default > 0 },
    { id: "SCORE-REJECT", group: "\u786C\u62D2\u7EDD\u89C4\u5219\u96C6", label: "\u6A21\u578B\u8BC4\u5206\u4F4E\u4E8E\u51C6\u5165\u7EBF", dsl: "risk_score < 580", actual: String(features.risk_score), strategy: "reject", hit: features.risk_score < 580 },
    { id: "DEBT-REVIEW", group: "\u4EBA\u5DE5\u590D\u6838\u89C4\u5219\u96C6", label: "\u8D1F\u503A\u6536\u5165\u6BD4\u504F\u9AD8", dsl: "debt_ratio > 35", actual: features.debt_ratio + "%", strategy: "review", hit: features.debt_ratio > 35 },
    { id: "SCORE-REVIEW", group: "\u4EBA\u5DE5\u590D\u6838\u89C4\u5219\u96C6", label: "\u6A21\u578B\u8BC4\u5206\u8FDB\u5165\u590D\u6838\u533A\u95F4", dsl: "risk_score >= 580 && risk_score < 700", actual: String(features.risk_score), strategy: "review", hit: features.risk_score >= 580 && features.risk_score < 700 },
    { id: "AMOUNT-REVIEW", group: "\u4EBA\u5DE5\u590D\u6838\u89C4\u5219\u96C6", label: "\u7533\u8BF7\u91D1\u989D\u8D85\u8FC7\u5E74\u6536\u5165 80%", dsl: "loan_amount > annual_income * 0.8", actual: `${yuan(features.loan_amount)} / ${yuan(features.annual_income)}`, strategy: "review", hit: features.loan_amount > features.annual_income * 0.8 },
    { id: "AUTO-APPROVE", group: "\u81EA\u52A8\u901A\u8FC7\u89C4\u5219\u96C6", label: "\u8BC4\u5206\u53CA\u57FA\u7840\u6761\u4EF6\u6EE1\u8DB3\u81EA\u52A8\u901A\u8FC7", dsl: "risk_score >= 700 && debt_ratio <= 35", actual: `${features.risk_score} / ${features.debt_ratio}%`, strategy: "approve", hit: features.risk_score >= 700 && features.debt_ratio <= 35 }
  ];
  const executed = [];
  let blocked = false;
  for (const rule of definitions) {
    if (blocked) {
      executed.push({ ...rule, skipped: true, hit: false });
      continue;
    }
    executed.push({ ...rule, skipped: false });
    if (rule.hit && rule.strategy === "reject" && state.policyRuns[0].short_circuit) blocked = true;
  }
  const hardHits = executed.filter((rule) => rule.hit && rule.strategy === "reject"), reviewHits = executed.filter((rule) => rule.hit && rule.strategy === "review"), approveHits = executed.filter((rule) => rule.hit && rule.strategy === "approve");
  const result = hardHits.length ? "\u62D2\u7EDD" : reviewHits.length ? "\u4EBA\u5DE5\u590D\u6838" : approveHits.length ? "\u901A\u8FC7" : "\u4EBA\u5DE5\u590D\u6838";
  const tracks = ["start", "hard_reject_ruleset", ...blocked ? [] : ["review_ruleset", "approve_ruleset"], "decision_output"];
  const hitRules = executed.filter((rule) => rule.hit).map((rule) => rule.id);
  return { features, rules: executed, hard_reject_hits: hardHits.length, review_hits: reviewHits.length, result, hit_rules: hitRules, tracks, node_results: tracks.map((name, index) => ({ index: index + 1, name, kind: name === "start" ? "start" : name === "decision_output" ? "end" : "ruleset", is_block: name === "decision_output", value: name === "decision_output" ? result : null })) };
}
function policyRuleTable(rules = []) {
  return `<div class="policy-rule-table"><div class="policy-rule-head"><span>\u89C4\u5219</span><span>DSL \u6761\u4EF6</span><span>\u672C\u6B21\u503C</span><span>\u7B56\u7565</span><span>\u7ED3\u679C</span></div>${rules.map((rule) => `<div class="policy-rule-row ${rule.hit ? "hit" : ""} ${rule.skipped ? "skipped" : ""}"><div><b>${rule.id}</b><small>${rule.label}</small></div><code>${rule.dsl}</code><span>${rule.actual}</span><span>${{ reject: "\u963B\u65AD", review: "\u590D\u6838", approve: "\u901A\u8FC7" }[rule.strategy]}</span><strong>${rule.skipped ? "\u5DF2\u77ED\u8DEF" : rule.hit ? "\u547D\u4E2D" : "\u672A\u547D\u4E2D"}</strong></div>`).join("")}</div>`;
}
function riskEngineRuntime() {
  return `<div class="model-runtime policy-runtime"><div class="runtime-title"><b>\u51B3\u7B56\u6D41\u6267\u884C\u8F68\u8FF9</b><span>\u4E32\u884C\u6267\u884C \xB7 \u547D\u4E2D\u963B\u65AD\u89C4\u5219\u65F6\u77ED\u8DEF</span></div><div class="runtime-steps"><div class="runtime-step" data-policy-step="0"><i>01</i><b>\u63A5\u6536\u7279\u5F81</b><span>\u6784\u5EFA features</span></div><div class="runtime-step" data-policy-step="1"><i>02</i><b>\u786C\u62D2\u7EDD\u89C4\u5219\u96C6</b><span>\u68C0\u67E5\u963B\u65AD\u7B56\u7565</span></div><div class="runtime-step" data-policy-step="2"><i>03</i><b>\u590D\u6838\u4E0E\u901A\u8FC7\u89C4\u5219</b><span>\u4E32\u884C\u6267\u884C\u89C4\u5219\u96C6</span></div><div class="runtime-step" data-policy-step="3"><i>04</i><b>\u805A\u5408\u51B3\u7B56</b><span>\u8F93\u51FA\u547D\u4E2D\u4E0E\u8F68\u8FF9</span></div></div></div>`;
}
function policyTrace(decision) {
  return `<div class="policy-trace">${decision.tracks.map((track, index) => `<div><i>${String(index + 1).padStart(2, "0")}</i><b>${track}</b>${index < decision.tracks.length - 1 ? "<span>\u2192</span>" : ""}</div>`).join("")}</div>`;
}
function midloanInlinePolicy() {
  const policy = state.policyRuns[0], decision = buildRiskEngineDecision();
  return `<section class="inline-model inline-policy"><div class="inline-model-head"><div><span>03 \xB7 \u89C4\u5219\u5F15\u64CE</span><h2>\u5929\u7F51\u51C6\u5165\u4E0E\u5BA1\u6279\u7B56\u7565</h2><p>\u6309\u7167 risk_engine \u7684\u51B3\u7B56\u6D41\u3001\u89C4\u5219\u96C6\u3001\u963B\u65AD\u7B56\u7565\u548C\u6267\u884C\u8F68\u8FF9\u7ED3\u6784\u8FD0\u884C\u3002</p></div><a href="/app/credit-policy-decision">\u6253\u5F00\u5B8C\u6574\u51B3\u7B56\u8BE6\u60C5 \u2192</a></div><div class="policy-inline-grid"><div>${riskEngineRuntime()}</div><aside><small>\u5F53\u524D\u7B56\u7565\u7ED3\u679C</small><strong>${policy.result}</strong><span>\u786C\u62D2\u7EDD ${policy.hard_reject_hits} \xB7 \u4EBA\u5DE5\u590D\u6838 ${policy.review_hits}</span><button class="stage-run inline-policy-run" data-stage-index="2">\u6267\u884C\u5929\u7F51\u51B3\u7B56\u6D41</button></aside></div>${policyTrace(decision)}</section>`;
}
async function runHscreditDemo(button) {
  const app = state.applications[0], pre = state.cases[0], score = state.scores[0];
  document.querySelectorAll("[data-score-field]").forEach((input) => {
    const value = input.dataset.scoreType === "string" ? input.value : Number(input.value);
    if (typeof value === "string" || Number.isFinite(value)) {
      app[input.dataset.scoreField] = value;
      pre[input.dataset.scoreField] = value;
    }
  });
  button.disabled = true;
  button.classList.add("running");
  score.status = "Running";
  const labels = ["\u6B63\u5728\u8BFB\u53D6\u7533\u8BF7\u5FEB\u7167\u2026", "\u6B63\u5728\u6267\u884C\u5206\u7BB1\u4E0E WOE \u8F6C\u6362\u2026", "\u6B63\u5728\u8BA1\u7B97\u8BC4\u5206\u548C\u8FDD\u7EA6\u6982\u7387\u2026", "\u6B63\u5728\u751F\u6210\u98CE\u9669\u89E3\u91CA\u2026"];
  const steps = [...document.querySelectorAll(".runtime-step")];
  for (let i = 0; i < steps.length; i++) {
    button.textContent = labels[i];
    steps.forEach((step, j) => step.classList.toggle("active", j === i));
    await new Promise((resolve) => setTimeout(resolve, 430));
    steps[i].classList.remove("active");
    steps[i].classList.add("done");
  }
  Object.assign(score, calculateHscreditScore(app));
  pre.debt_ratio = Math.round(app.monthly_debt * 12 / Math.max(app.annual_income, 1) * 1e3) / 10;
  Object.assign(state.decisions[0], { risk_score: score.risk_score, risk_grade: score.risk_grade, probability_of_default: score.probability_of_default, model_name: score.model_name, model_version: score.model_version });
  await persistState();
  render();
  toast(`hscredit \u8BC4\u5206\u5B8C\u6210\uFF1A${score.risk_score} \u5206 \xB7 ${score.risk_grade} \u7EA7`);
}
async function runRiskEngineDemo(button) {
  const policy = state.policyRuns[0];
  button.disabled = true;
  button.classList.add("running");
  policy.status = "Running";
  const labels = ["\u6B63\u5728\u63A5\u6536\u5E76\u6821\u9A8C\u7279\u5F81\u2026", "\u6B63\u5728\u6267\u884C\u786C\u62D2\u7EDD\u89C4\u5219\u96C6\u2026", "\u6B63\u5728\u6267\u884C\u590D\u6838\u4E0E\u901A\u8FC7\u89C4\u5219\u2026", "\u6B63\u5728\u805A\u5408\u51B3\u7B56\u8F93\u51FA\u2026"];
  const steps = [...document.querySelectorAll("[data-policy-step]")];
  for (let i = 0; i < steps.length; i++) {
    button.textContent = labels[i];
    steps.forEach((step, j) => step.classList.toggle("active", j === i));
    await new Promise((resolve) => setTimeout(resolve, 430));
    steps[i].classList.remove("active");
    steps[i].classList.add("done");
  }
  const result = buildRiskEngineDecision();
  Object.assign(policy, { policy_version: "1.1", hard_reject_hits: result.hard_reject_hits, review_hits: result.review_hits, result: result.result, hit_rules: result.hit_rules, tracks: result.tracks, node_results: result.node_results, matched_rules: result.rules.filter((rule) => !rule.skipped).map((rule) => `${rule.label}\uFF1A${rule.hit ? "\u547D\u4E2D" : "\u672A\u547D\u4E2D"}`).join("\n"), request_id: `REQ-${Date.now()}`, run_time_ms: Math.max(1, Math.round(2 + result.rules.filter((rule) => !rule.skipped).length * 0.4)), last_run_at: (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false }), status: "Completed" });
  const outcome = result.result === "\u62D2\u7EDD" ? "REJECTED" : result.result === "\u901A\u8FC7" ? "APPROVED" : "REVIEW";
  Object.assign(state.decisions[0], { outcome, policy_version: policy.policy_version, review_reason: result.result === "\u62D2\u7EDD" ? `\u547D\u4E2D\u963B\u65AD\u89C4\u5219\uFF1A${result.hit_rules.join("\u3001")}` : result.result === "\u4EBA\u5DE5\u590D\u6838" ? `\u547D\u4E2D\u4EBA\u5DE5\u590D\u6838\u89C4\u5219\uFF1A${result.hit_rules.join("\u3001") || "\u9700\u4EBA\u5DE5\u786E\u8BA4"}` : "\u672A\u547D\u4E2D\u62D2\u7EDD\u6216\u590D\u6838\u89C4\u5219\uFF0C\u6EE1\u8DB3\u81EA\u52A8\u901A\u8FC7\u6761\u4EF6" });
  await persistState();
  render();
  toast(`\u5929\u7F51\u51B3\u7B56\u5B8C\u6210\uFF1A${result.result}`);
}
function midloanStagePage(index) {
  const app = state.applications[0], pre = state.cases[0], product = state.products.find((x) => x.name === app.loan_product) || state.products[0], snapshot = state.snapshots[0], score = state.scores[0], policy = state.policyRuns[0], decision = state.decisions[0], facility = state.facilities[0], contract = state.contractReviews[0], opinion = state.approvalOpinions[0], loan = state.loans[0], disb = state.disbursements[0];
  const stage = midloanStages[index];
  let intro = "", body = "", action = "\u91CD\u65B0\u6267\u884C\u672C\u8282\u70B9";
  if (index === 0) {
    intro = "\u4ECE\u8D37\u524D\u5DE5\u4F5C\u5355\u548C\u8D37\u6B3E\u7533\u8BF7\u4E2D\u8BFB\u53D6\u5BA1\u6279\u6240\u9700\u5B57\u6BB5\uFF0C\u5F62\u6210\u5E26\u7248\u672C\u548C\u65F6\u95F4\u6233\u7684\u7533\u8BF7\u6570\u636E\u5FEB\u7167\u3002";
    body = sourceTable([
      sourceRow("\u8D37\u524D\u5DE5\u4F5C\u5355", "Credit Preloan Case.name", app.preloan_case),
      sourceRow("\u8D37\u6B3E\u7533\u8BF7", "Loan Application.name", app.name),
      sourceRow("\u5BA2\u6237\u59D3\u540D", "Credit Preloan Case.customer_name", pre.customer_name),
      sourceRow("\u8054\u7CFB\u65B9\u5F0F", "Credit Preloan Case.phone", pre.phone),
      sourceRow("\u5BA2\u6237\u7C7B\u578B", "Credit Preloan Case.customer_segment", pre.customer_segment === "salaried" ? "\u53D7\u85AA\u5BA2\u6237" : "\u7ECF\u8425\u5BA2\u6237"),
      sourceRow("\u8D37\u6B3E\u7528\u9014", "Credit Preloan Case.purpose", pre.purpose),
      sourceRow("\u7533\u8BF7\u91D1\u989D", "Loan Application.loan_amount", yuan(app.loan_amount)),
      sourceRow("\u7533\u8BF7\u671F\u9650", "Loan Application.repayment_periods", app.repayment_periods + " \u4E2A\u6708"),
      sourceRow("\u5E74\u6536\u5165", "Credit Preloan Case.annual_income", yuan(pre.annual_income)),
      sourceRow("\u6708\u56FA\u5B9A\u8D1F\u503A", "Credit Preloan Case.monthly_debt", yuan(pre.monthly_debt)),
      sourceRow("\u4FE1\u7528\u5386\u53F2", "Credit Preloan Case.credit_years", pre.credit_years + " \u5E74"),
      sourceRow("\u610F\u5411\u4EA7\u54C1", "Credit Preloan Case.selected_product", pre.selected_product),
      sourceRow("\u8D44\u683C\u521D\u7B5B", "Credit Preloan Case.prequal_result", pre.prequal_result),
      sourceRow("\u8EAB\u4EFD\u4E0E\u6388\u6743", "Credit Preloan Case identity/consent fields", "\u5B8C\u6574")
    ]) + outputGrid([["\u5FEB\u7167\u7F16\u53F7", snapshot.name], ["\u5B57\u6BB5\u5B8C\u6574\u5EA6", snapshot.completeness + "%"], ["\u5FEB\u7167\u7248\u672C", snapshot.version], ["\u751F\u6210\u65F6\u95F4", snapshot.captured_at]]);
    action = "\u751F\u6210\u7533\u8BF7\u6570\u636E\u5FEB\u7167";
  }
  if (index === 1) {
    intro = "\u57FA\u4E8E\u7533\u8BF7\u65F6\u70B9\u5FEB\u7167\u8FD0\u884C hscredit \u8BC4\u5206\u5361\u6F14\u793A\u3002\u53EF\u8C03\u6574\u672C\u6B21\u8F93\u5165\uFF0C\u7CFB\u7EDF\u4F9D\u6B21\u5B8C\u6210\u5B57\u6BB5\u6821\u9A8C\u3001\u5206\u7BB1\u4E0E WOE \u8F6C\u6362\u3001\u8BC4\u5206\u8BA1\u7B97\u548C\u5355\u5BA2\u6237\u89E3\u91CA\u3002";
    body = `<div class="model-meta"><div><small>\u6A21\u578B\u540D\u79F0</small><b>${score.model_name}</b></div><div><small>\u6A21\u578B\u7248\u672C</small><b>${score.model_version}</b></div><div><small>\u6267\u884C\u5F15\u64CE</small><b>${score.engine || "ScoreCard \xB7 WOE/Logistic \u6F14\u793A"}</b></div><div><small>\u8F93\u5165\u5FEB\u7167</small><b>${score.snapshot}</b></div></div><section class="score-workbench"><div class="score-editor"><div class="score-section-title"><b>\u672C\u6B21\u8BC4\u5206\u8F93\u5165</b><span>\u8C03\u6574\u6570\u503C\u540E\u70B9\u51FB\u201C\u8FD0\u884C hscredit \u6A21\u578B\u201D</span></div><div class="score-input-grid">${scoreInput("\u5E74\u9F84", "age", app.age || 32, "\u5C81")}${scoreSelect("\u4F4F\u623F\u72B6\u6001", "home_ownership", app.home_ownership || "MORTGAGE", [["MORTGAGE", "\u6309\u63ED"], ["OWN", "\u81EA\u6709"], ["RENT", "\u79DF\u4F4F"], ["OTHER", "\u5176\u4ED6"]])}${scoreInput("\u5E74\u6536\u5165", "annual_income", app.annual_income, "\u5143")}${scoreInput("\u6708\u56FA\u5B9A\u8D1F\u503A", "monthly_debt", app.monthly_debt, "\u5143")}${scoreInput("\u5DE5\u4F5C\u5E74\u9650", "work_years", app.work_years, "\u5E74")}${scoreInput("\u4FE1\u7528\u5386\u53F2", "credit_years", app.credit_years, "\u5E74")}${scoreInput("\u5386\u53F2\u8FDD\u7EA6\u6B21\u6570", "prior_default", app.prior_default, "\u6B21")}${scoreInput("\u7533\u8BF7\u91D1\u989D", "loan_amount", app.loan_amount, "\u5143")}${scoreInput("\u7533\u8BF7\u671F\u9650", "repayment_periods", app.repayment_periods, "\u6708")}</div>${hscreditRuntime()}</div><aside class="score-result"><span>\u672C\u6B21\u6A21\u578B\u7ED3\u679C</span><div class="score-dial"><strong>${score.risk_score}</strong><small>\u98CE\u9669\u8BC4\u5206 / 850</small></div><div class="score-result-row"><span>\u98CE\u9669\u7B49\u7EA7</span><b>${score.risk_grade}</b></div><div class="score-result-row"><span>\u9884\u6D4B\u8FDD\u7EA6\u6982\u7387</span><b>${score.probability_of_default}%</b></div><div class="score-result-row"><span>\u8FD0\u884C\u72B6\u6001</span><b>${score.status}</b></div><div class="score-result-row"><span>\u6700\u8FD1\u8FD0\u884C</span><b>${score.last_run_at || "\u2014"}</b></div></aside></section><div class="score-detail-grid"><section><div class="score-section-title"><b>\u7279\u5F81\u5206\u503C\u8D21\u732E</b><span>${score.input_fingerprint || ""}</span></div>${contributionTable(score.feature_contributions)}</section><section><div class="score-section-title"><b>\u5355\u5BA2\u6237\u98CE\u9669\u89E3\u91CA</b><span>\u7528\u4E8E\u5BA1\u6279\u8F85\u52A9\uFF0C\u4E0D\u66FF\u4EE3\u4EBA\u5DE5\u5224\u65AD</span></div><div class="explain-stack"><div><b>\u6B63\u5411\u56E0\u7D20</b><p>${score.positive_factors}</p></div><div><b>\u98CE\u9669\u56E0\u7D20\u4E0E\u6838\u9A8C\u5EFA\u8BAE</b><p>${score.risk_factors}</p></div></div></section></div>${creditRiskAnalyserPanel(app, score, product)}<div class="model-transfer"><div><small>\u8F93\u51FA\u53BB\u5411</small><b>03 \xB7 \u5929\u7F51\u51C6\u5165\u4E0E\u5BA1\u6279\u7B56\u7565</b></div><span>\u98CE\u9669\u8BC4\u5206 ${score.risk_score} \xB7 \u7B49\u7EA7 ${score.risk_grade} \xB7 \u8FDD\u7EA6\u6982\u7387 ${score.probability_of_default}% \xB7 \u6A21\u578B\u7248\u672C ${score.model_version}</span></div>`;
    action = score.status === "Running" ? "\u6A21\u578B\u8FD0\u884C\u4E2D\u2026" : "\u8FD0\u884C hscredit \u6A21\u578B";
  }
  if (index === 2) {
    const engineDecision = buildRiskEngineDecision();
    intro = "\u4F7F\u7528 skyhackvip/risk_engine \u7684 DSL \u601D\u8DEF\u6267\u884C\u8D37\u4E2D\u51B3\u7B56\u6D41\uFF0C\u5B8C\u6574\u5C55\u793A\u8F93\u5165\u7279\u5F81\u3001\u89C4\u5219\u547D\u4E2D\u3001\u963B\u65AD\u77ED\u8DEF\u3001\u6267\u884C\u8F68\u8FF9\u548C\u8282\u70B9\u8F93\u51FA\u3002";
    body = `<div class="model-meta"><div><small>\u51B3\u7B56\u5F15\u64CE</small><b>${policy.engine}</b></div><div><small>\u51B3\u7B56\u6D41 Key</small><b>${policy.flow_key}</b></div><div><small>\u7B56\u7565\u7248\u672C</small><b>${policy.policy_version}</b></div><div><small>\u6267\u884C\u65B9\u5F0F</small><b>\u4E32\u884C \xB7 \u963B\u65AD\u77ED\u8DEF</b></div></div><div class="policy-feature-strip">${[["\u6A21\u578B\u8BC4\u5206", score.risk_score], ["\u98CE\u9669\u7B49\u7EA7", score.risk_grade], ["\u8FDD\u7EA6\u6982\u7387", score.probability_of_default + "%"], ["\u8D1F\u503A\u6536\u5165\u6BD4", engineDecision.features.debt_ratio + "%"], ["\u5386\u53F2\u8FDD\u7EA6", engineDecision.features.prior_default], ["\u521D\u7B5B\u7ED3\u679C", app.prequal_result]].map(([label, value]) => `<div><small>${label}</small><b>${value}</b></div>`).join("")}</div>${riskEngineRuntime()}<div class="score-section-title policy-table-title"><b>\u89C4\u5219\u96C6\u6267\u884C\u660E\u7EC6</b><span>\u89C4\u5219\u8868\u8FBE\u5F0F\u6CBF\u7528 feature + operator + value \u7ED3\u6784</span></div>${policyRuleTable(engineDecision.rules)}<div class="policy-output-grid"><section><div class="score-section-title"><b>\u6267\u884C\u8F68\u8FF9 tracks</b><span>${policy.request_id}</span></div>${policyTrace(engineDecision)}</section><aside><small>\u51B3\u7B56\u8F93\u51FA</small><strong>${policy.result}</strong><div><span>\u786C\u62D2\u7EDD\u547D\u4E2D</span><b>${policy.hard_reject_hits}</b></div><div><span>\u4EBA\u5DE5\u590D\u6838\u547D\u4E2D</span><b>${policy.review_hits}</b></div><div><span>\u547D\u4E2D\u89C4\u5219</span><b>${(policy.hit_rules || []).join("\u3001") || "\u65E0"}</b></div><div><span>\u6267\u884C\u8017\u65F6</span><b>${policy.run_time_ms || 0} ms</b></div></aside></div><div class="node-results"><div class="score-section-title"><b>\u8282\u70B9\u8F93\u51FA node_results</b><span>\u5C06\u4F5C\u4E3A\u4E0B\u4E00\u8282\u70B9\u201C\u51B3\u7B56\u7ED3\u679C\u201D\u7684\u8F93\u5165</span></div>${sourceTable((engineDecision.node_results || []).map((node) => sourceRow(node.name, node.kind, node.value || "\u6267\u884C\u5B8C\u6210", node.is_block ? "\u7ED3\u675F\u8282\u70B9" : "\u5DF2\u6267\u884C")))}</div>`;
    action = "\u6267\u884C\u5929\u7F51\u51B3\u7B56\u6D41";
  }
  if (index === 3) {
    intro = "\u6C47\u603B\u6A21\u578B\u4E0E\u7B56\u7565\u7ED3\u679C\uFF0C\u8FDB\u5165\u62D2\u7EDD\u3001\u4EBA\u5DE5\u590D\u6838\u6216\u901A\u8FC7/\u964D\u989D\u4E09\u6761\u5904\u7406\u8DEF\u5F84\u3002";
    body = outputGrid([["\u51B3\u7B56\u7F16\u53F7", decision.name], ["\u6A21\u578B\u5206", decision.risk_score], ["\u7B56\u7565\u7248\u672C", decision.policy_version], ["\u5F53\u524D\u7ED3\u679C", decision.outcome]]) + `<div class="decision-paths"><button data-outcome="REJECTED" class="${decision.outcome === "REJECTED" ? "selected" : ""}"><b>\u62D2\u7EDD</b><span>\u4FDD\u5B58\u62D2\u7EDD\u539F\u56E0\u5E76\u7ED3\u675F\u7533\u8BF7</span></button><button data-outcome="REVIEW" class="${decision.outcome === "REVIEW" ? "selected" : ""}"><b>\u4EBA\u5DE5\u590D\u6838</b><span>\u8FDB\u5165 Frappe \u4EBA\u5DE5\u5904\u7406</span></button><button data-outcome="APPROVED" class="${decision.outcome === "APPROVED" ? "selected" : ""}"><b>\u901A\u8FC7\u6216\u964D\u989D</b><span>\u8FDB\u5165\u6388\u4FE1\u65B9\u6848\u786E\u8BA4</span></button></div><div class="decision-reason"><b>\u5904\u7406\u4F9D\u636E</b><p>${decision.review_reason}</p></div>`;
    action = "\u4FDD\u5B58\u51B3\u7B56\u5206\u6D41";
  }
  if (index === 4) {
    intro = "\u5728\u7CFB\u7EDF\u5EFA\u8BAE\u57FA\u7840\u4E0A\u7531\u6388\u4FE1\u4EBA\u5458\u786E\u8BA4\u4EA7\u54C1\u3001\u989D\u5EA6\u3001\u671F\u9650\u3001\u5229\u7387\u548C\u8FD8\u6B3E\u65B9\u5F0F\uFF0C\u5E76\u8BB0\u5F55\u5BA2\u6237\u786E\u8BA4\u3002";
    body = sourceTable([sourceRow("\u8D37\u6B3E\u7533\u8BF7", "Credit Facility.application", facility.application), sourceRow("\u98CE\u63A7\u51B3\u7B56", "Credit Facility.decision", facility.decision), sourceRow("\u6388\u4FE1\u4EA7\u54C1", "Credit Facility.product", product.product_name), sourceRow("\u6279\u51C6\u989D\u5EA6", "Credit Facility.approved_amount", yuan(facility.approved_amount)), sourceRow("\u671F\u9650", "Credit Facility.periods", facility.periods + " \u4E2A\u6708"), sourceRow("\u6267\u884C\u5E74\u5229\u7387", "Credit Facility.annual_rate", facility.annual_rate + "%"), sourceRow("\u8FD8\u6B3E\u65B9\u5F0F", "Credit Facility.repayment_method", facility.repayment_method), sourceRow("\u9884\u8BA1\u6708\u4F9B", "Credit Facility.estimated_monthly_payment", yuan(facility.estimated_monthly_payment))]) + outputGrid([["\u65B9\u6848\u7F16\u53F7", facility.name], ["\u65B9\u6848\u6709\u6548\u671F", facility.valid_until], ["\u5BA2\u6237\u786E\u8BA4", facility.customer_confirmed ? "\u5DF2\u786E\u8BA4" : "\u5F85\u786E\u8BA4"], ["\u786E\u8BA4\u65B9\u5F0F", facility.confirmation_method]]);
    action = "\u786E\u8BA4\u6388\u4FE1\u65B9\u6848";
  }
  if (index === 5) {
    intro = "\u6839\u636E\u5DF2\u786E\u8BA4\u6388\u4FE1\u65B9\u6848\u751F\u6210\u5408\u540C\u5173\u952E\u6761\u6B3E\u89E3\u91CA\u548C\u5BA2\u6237\u98CE\u9669\u63D0\u793A\uFF0C\u4E0D\u4FEE\u6539\u6B63\u5F0F\u5408\u540C\u5185\u5BB9\u3002";
    body = sourceTable([sourceRow("\u6388\u4FE1\u65B9\u6848", "Contract Review.facility", contract.facility), sourceRow("\u8D37\u6B3E\u672C\u91D1", "Credit Facility.approved_amount", yuan(contract.principal)), sourceRow("\u6267\u884C\u5229\u7387", "Credit Facility.annual_rate", contract.annual_rate + "%"), sourceRow("\u8FD8\u6B3E\u65B9\u5F0F", "Credit Facility.repayment_method", contract.repayment_method), sourceRow("\u903E\u671F\u89C4\u5219", "Contract Review.overdue_rate", contract.overdue_rate), sourceRow("\u63D0\u524D\u8FD8\u6B3E", "Contract Review.early_repayment", contract.early_repayment), sourceRow("\u8D39\u7528\u9879\u76EE", "Contract Review.fees", contract.fees)]) + `<div class="risk-callout"><b>\u5408\u540C\u5173\u952E\u98CE\u9669\u63D0\u793A</b><p>${contract.key_risks}</p></div>` + outputGrid([["\u89E3\u8BFB\u7F16\u53F7", contract.name], ["\u5904\u7406\u72B6\u6001", contract.status]]);
    action = "\u751F\u6210\u5408\u540C\u98CE\u9669\u89E3\u8BFB";
  }
  if (index === 6) {
    intro = "\u6C47\u603B\u8D37\u524D\u3001\u6A21\u578B\u3001\u7B56\u7565\u3001\u4EBA\u5DE5\u590D\u6838\u548C\u6388\u4FE1\u65B9\u6848\uFF0C\u751F\u6210\u7ED3\u6784\u5316\u8F85\u52A9\u5BA1\u6279\u610F\u89C1\u3002";
    body = sourceTable([sourceRow("\u8D37\u6B3E\u7533\u8BF7", "AI Approval Opinion.application", opinion.application), sourceRow("\u98CE\u63A7\u51B3\u7B56", "AI Approval Opinion.decision", opinion.decision), sourceRow("\u6388\u4FE1\u65B9\u6848", "AI Approval Opinion.facility", opinion.facility), sourceRow("\u98CE\u9669\u7B49\u7EA7", "Credit Score.risk_grade", score.risk_grade), sourceRow("\u7B56\u7565\u7ED3\u679C", "Policy Run.result", policy.result)]) + `<div class="opinion-paper"><span>AI \u8F85\u52A9\u5BA1\u6279\u610F\u89C1</span><h3>${opinion.recommendation}</h3><p>${opinion.summary}</p><b>\u98CE\u9669\u7F13\u91CA\u63AA\u65BD</b><p>${opinion.risk_mitigation}</p></div>` + outputGrid([["\u610F\u89C1\u7F16\u53F7", opinion.name], ["\u751F\u6210\u72B6\u6001", opinion.status]]);
    action = "\u91CD\u65B0\u751F\u6210\u5BA1\u6279\u610F\u89C1";
  }
  if (index === 7) {
    intro = "\u68C0\u67E5\u5BA1\u6279\u548C\u5BA2\u6237\u786E\u8BA4\u72B6\u6001\uFF0C\u521B\u5EFA Loan\u3001\u653E\u6B3E\u8BB0\u5F55\u53CA 24 \u671F\u8FD8\u6B3E\u8BA1\u5212\uFF0C\u5B8C\u6210\u8D37\u4E2D\u5411\u8D37\u540E\u7684\u4EA4\u63A5\u3002";
    body = sourceTable([sourceRow("\u8D37\u6B3E\u7533\u8BF7", "Loan.loan_application", loan.loan_application), sourceRow("\u98CE\u63A7\u51B3\u7B56", "Loan.credit_decision", loan.credit_decision), sourceRow("\u8D37\u6B3E\u4EA7\u54C1", "Loan.loan_product", product.product_name), sourceRow("\u8D37\u6B3E\u91D1\u989D", "Loan.loan_amount", yuan(loan.loan_amount)), sourceRow("\u6267\u884C\u5229\u7387", "Loan.rate_of_interest", loan.rate_of_interest + "%"), sourceRow("\u671F\u9650", "Loan.repayment_periods", loan.repayment_periods + " \u4E2A\u6708"), sourceRow("\u653E\u6B3E\u8D26\u6237", "Loan Disbursement.account", disb.account)]) + outputGrid([["\u8D37\u6B3E\u7F16\u53F7", loan.name], ["\u653E\u6B3E\u7F16\u53F7", disb.name], ["\u653E\u6B3E\u91D1\u989D", yuan(disb.amount)], ["\u653E\u6B3E\u72B6\u6001", disb.status]]) + `<div class="schedule-preview"><div><b>\u8FD8\u6B3E\u8BA1\u5212\u9884\u89C8</b><span>\u5171 ${state.repaymentSchedules.length} \u671F</span></div>${sourceTable(state.repaymentSchedules.slice(0, 4).map((x) => sourceRow(`\u7B2C ${x.period} \u671F`, x.due_date, `${yuan(x.principal)} + \u5229\u606F ${yuan(x.interest)}`, x.status)))}</div>`;
    action = disb.status === "Completed" ? "\u5DF2\u5B8C\u6210\u653E\u6B3E" : "\u521B\u5EFA\u8D37\u6B3E\u5E76\u653E\u6B3E";
  }
  const nav = midloanStages.map((item, i) => `<a href="/app/${item[0]}" class="${i === index ? "active" : i < index ? "done" : ""}"><i>${String(i + 1).padStart(2, "0")}</i><span>${item[1]}</span></a>`).join("");
  const previous = index ? `<a href="/app/${midloanStages[index - 1][0]}">\u2190 \u4E0A\u4E00\u6B65</a>` : '<a href="/app/credit-ai-midloan">\u2190 \u8FD4\u56DE\u8D37\u4E2D\u603B\u89C8</a>';
  const next = index < 7 ? `<a href="/app/${midloanStages[index + 1][0]}">\u4E0B\u4E00\u6B65 \u2192</a>` : '<a href="/app/loans">\u8FDB\u5165\u8D37\u6B3E\u7BA1\u7406 \u2192</a>';
  return `<div class="midloan-stage"><div class="mid-stage-toolbar">${previous}<a href="/app/credit-ai-midloan">\u8D37\u4E2D\u603B\u89C8</a></div><div class="mid-stage-head"><div><span>\u8D37\u4E2D \xB7 ${String(index + 1).padStart(2, "0")} \xB7 ${stage[2]}</span><h2>${stage[1]}</h2><p>${intro}</p></div><strong>ACC-LOAP-2026-00001</strong></div><nav class="mid-stage-nav">${nav}</nav><section class="mid-stage-body">${body}</section><div class="mid-stage-actions"><button class="stage-run" data-stage-index="${index}">${action}</button>${next}</div></div>`;
}
let operationalCaseName = CASE_NAME;
let operationalActiveStep = 1;
function operationalCase() {
  return state.cases.find((x) => x.name === operationalCaseName) || state.cases[0];
}
function productField(label, key, value, type = "text", options = []) {
  const input = type === "select" ? `<select data-product-field="${key}">${options.map(([v, t]) => `<option value="${v}" ${String(v) === String(value) ? "selected" : ""}>${t}</option>`).join("")}</select>` : `<input data-product-field="${key}" type="${type}" value="${String(value != null ? value : "").replaceAll('"', "&quot;")}">`;
  return `<label class="op-field"><span>${label}</span>${input}</label>`;
}
function validateProductCustomer(doc) {
  const errors = [];
  if (!String(doc.customer_name || "").trim()) errors.push("\u8BF7\u586B\u5199\u5BA2\u6237\u59D3\u540D");
  if (!doc.customer_segment) errors.push("\u8BF7\u9009\u62E9\u5BA2\u6237\u7C7B\u578B");
  if (!doc.purpose) errors.push("\u8BF7\u9009\u62E9\u8D37\u6B3E\u7528\u9014");
  if (Number(doc.annual_income) <= 0) errors.push("\u5E74\u6536\u5165\u5FC5\u987B\u5927\u4E8E 0");
  if (Number(doc.monthly_debt) < 0) errors.push("\u6708\u56FA\u5B9A\u8D1F\u503A\u4E0D\u80FD\u5C0F\u4E8E 0");
  if (Number(doc.loan_amount) <= 0) errors.push("\u7533\u8BF7\u91D1\u989D\u5FC5\u987B\u5927\u4E8E 0");
  if (Number(doc.repayment_periods) <= 0) errors.push("\u7533\u8BF7\u671F\u9650\u5FC5\u987B\u5927\u4E8E 0");
  if (!doc.information_consent) errors.push("\u5BA2\u6237\u5C1A\u672A\u5B8C\u6210\u4FE1\u606F\u91C7\u96C6\u6388\u6743");
  return errors;
}
function evaluateProductRules(doc) {
  const dti = Number(doc.annual_income) > 0 ? Number(doc.monthly_debt) * 12 / Number(doc.annual_income) * 100 : 999;
  return state.productRules.map((rule) => {
    const checks = [
      ["\u5BA2\u6237\u7C7B\u578B", rule.segments.includes(doc.customer_segment), doc.customer_segment === "business" ? "\u7ECF\u8425\u5BA2\u6237" : "\u53D7\u85AA\u5BA2\u6237", rule.segments.includes("business") ? "\u7ECF\u8425\u5BA2\u6237" : "\u53D7\u85AA\u5BA2\u6237"],
      ["\u8D37\u6B3E\u7528\u9014", rule.purposes.includes(doc.purpose), doc.purpose, rule.purposes.join("\u3001")],
      ["\u7533\u8BF7\u91D1\u989D", Number(doc.loan_amount) >= rule.min_amount && Number(doc.loan_amount) <= rule.max_amount, yuan(doc.loan_amount), `${yuan(rule.min_amount)}\u2013${yuan(rule.max_amount)}`],
      ["\u7533\u8BF7\u671F\u9650", Number(doc.repayment_periods) >= rule.min_months && Number(doc.repayment_periods) <= rule.max_months, `${doc.repayment_periods} \u4E2A\u6708`, `${rule.min_months}\u2013${rule.max_months} \u4E2A\u6708`],
      ["\u5E74\u6536\u5165", Number(doc.annual_income) >= rule.min_income, yuan(doc.annual_income), `\u4E0D\u4F4E\u4E8E ${yuan(rule.min_income)}`],
      ["\u507F\u503A\u6BD4\u4F8B", dti <= rule.max_dti, `${dti.toFixed(1)}%`, `\u4E0D\u9AD8\u4E8E ${rule.max_dti}%`],
      ["\u5DE5\u4F5C\u5E74\u9650", Number(doc.work_years) >= rule.min_work_years, `${doc.work_years} \u5E74`, `\u4E0D\u4F4E\u4E8E ${rule.min_work_years} \u5E74`],
      ["\u4FE1\u7528\u5386\u53F2", Number(doc.credit_years) >= rule.min_credit_years && (!rule.max_credit_years || Number(doc.credit_years) <= rule.max_credit_years), `${doc.credit_years} \u5E74`, rule.max_credit_years ? `${rule.min_credit_years}\u2013${rule.max_credit_years} \u5E74` : `\u4E0D\u4F4E\u4E8E ${rule.min_credit_years} \u5E74`],
      ["\u5386\u53F2\u8FDD\u7EA6", Number(doc.prior_default) <= rule.max_defaults, `${doc.prior_default} \u6B21`, `\u4E0D\u9AD8\u4E8E ${rule.max_defaults} \u6B21`]
    ];
    const failed = checks.filter((x) => !x[1]);
    let score = 100 - failed.length * 16;
    score += Math.min(8, Math.max(0, (Number(doc.annual_income) - rule.min_income) / 5e4));
    score += Math.max(0, Math.min(7, (rule.max_dti - dti) / 5));
    score = Math.max(0, Math.min(99, Math.round(score)));
    return { code: rule.code, name: rule.name, rate: rule.rate, score, passed: failed.length === 0, checks: checks.map(([label, pass, actual, requirement]) => ({ label, pass, actual, requirement })), reasons: failed.map((x) => `${x[0]}\u4E0D\u7B26\u5408\uFF1A\u672C\u6B21 ${x[2]}\uFF0C\u4EA7\u54C1\u8981\u6C42 ${x[3]}`), reference_amount: Math.min(Number(doc.loan_amount), rule.max_amount) };
  }).sort((a, b) => Number(b.passed) - Number(a.passed) || b.score - a.score);
}
function parseCustomerText(text, fileName) {
  let data = {};
  const raw = String(text || "").trim();
  if (fileName.toLowerCase().endsWith(".json")) {
    try {
      data = JSON.parse(raw);
    } catch (e) {
      throw new Error("JSON \u6587\u4EF6\u683C\u5F0F\u65E0\u6CD5\u89E3\u6790");
    }
  } else if (fileName.toLowerCase().endsWith(".csv")) {
    const rows = raw.split(/\r?\n/).filter(Boolean).map((x) => x.split(","));
    if (rows.length > 1) rows[0].forEach((key, i) => {
      var _a;
      return data[key.trim()] = (_a = rows[1][i]) == null ? void 0 : _a.trim();
    });
  } else {
    const aliases = { customer_name: ["\u5BA2\u6237\u59D3\u540D", "\u59D3\u540D"], phone: ["\u8054\u7CFB\u65B9\u5F0F", "\u624B\u673A\u53F7", "\u624B\u673A"], customer_segment: ["\u5BA2\u6237\u7C7B\u578B"], purpose: ["\u8D37\u6B3E\u7528\u9014", "\u7528\u9014"], annual_income: ["\u5E74\u6536\u5165"], monthly_debt: ["\u6708\u56FA\u5B9A\u8D1F\u503A", "\u6708\u8D1F\u503A"], work_years: ["\u5DE5\u4F5C\u5E74\u9650", "\u7ECF\u8425\u5E74\u9650"], credit_years: ["\u4FE1\u7528\u5386\u53F2", "\u4FE1\u7528\u5386\u53F2\u5E74\u6570"], prior_default: ["\u5386\u53F2\u8FDD\u7EA6\u6B21\u6570", "\u5386\u53F2\u8FDD\u7EA6"], loan_amount: ["\u7533\u8BF7\u91D1\u989D"], repayment_periods: ["\u7533\u8BF7\u671F\u9650", "\u671F\u9650"] };
    for (const [key, names] of Object.entries(aliases)) {
      for (const name of names) {
        const m = raw.match(new RegExp(`${name}\\s*[:\uFF1A,\uFF0C]\\s*([^\\n\\r,\uFF0C]+)`));
        if (m) {
          data[key] = m[1].trim();
          break;
        }
      }
    }
  }
  const normalized = {};
  const map = { name: "customer_name", \u59D3\u540D: "customer_name", \u5BA2\u6237\u59D3\u540D: "customer_name", mobile: "phone", \u624B\u673A\u53F7: "phone", \u8054\u7CFB\u65B9\u5F0F: "phone", \u5BA2\u6237\u7C7B\u578B: "customer_segment", \u8D37\u6B3E\u7528\u9014: "purpose", \u7528\u9014: "purpose", \u5E74\u6536\u5165: "annual_income", \u6708\u56FA\u5B9A\u8D1F\u503A: "monthly_debt", \u5DE5\u4F5C\u5E74\u9650: "work_years", \u4FE1\u7528\u5386\u53F2: "credit_years", \u5386\u53F2\u8FDD\u7EA6\u6B21\u6570: "prior_default", \u7533\u8BF7\u91D1\u989D: "loan_amount", \u7533\u8BF7\u671F\u9650: "repayment_periods" };
  for (const [key, val] of Object.entries(data)) {
    const target = map[key] || key;
    if (["annual_income", "monthly_debt", "work_years", "credit_years", "prior_default", "loan_amount", "repayment_periods"].includes(target)) normalized[target] = Number(String(val).replace(/[^0-9.-]/g, ""));
    else if (target === "customer_segment") normalized[target] = String(val).includes("\u7ECF\u8425") ? "business" : "salaried";
    else normalized[target] = val;
  }
  return normalized;
}
function productOperationalPage() {
  var _a, _b, _c, _d, _e, _f;
  const doc = operationalCase(), results = doc.operational_results || [], errors = doc.operational_errors || [], confirmed = doc.operational_confirmed_at, selected = results.length ? doc.operational_selected_product || (confirmed ? doc.selected_product : "") : "";
  const run = results.length ? state.recommendationRuns.filter((x) => x.case_name === doc.name).at(-1) : null;
  const dti = Number(doc.annual_income) > 0 ? Number(doc.monthly_debt) * 12 / Number(doc.annual_income) * 100 : 0, amountIncome = Number(doc.annual_income) > 0 ? Number(doc.loan_amount) / Number(doc.annual_income) * 100 : 0;
  const step = (n, no, label, done) => `<button type="button" data-product-step="${n}" class="op-step ${operationalActiveStep === n ? "active" : done ? "done" : ""}"><i>${no}</i><b>${label}</b><span>${operationalActiveStep === n ? "\u5F53\u524D\u64CD\u4F5C" : done ? "\u5DF2\u5B8C\u6210" : "\u5F85\u5904\u7406"}</span></button>`;
  const resultsHtml = results.length ? results.map((item, index) => `<article class="op-product ${item.passed ? "passed" : "excluded"} ${selected === item.code ? "selected" : ""}"><header><div><span>${item.passed ? `\u5019\u9009 ${String(index + 1).padStart(2, "0")}` : "\u5DF2\u6392\u9664"}</span><h4>${item.name}</h4><small>${item.code}</small></div><strong>${item.score}<small>\u5339\u914D\u5206</small></strong></header><div class="op-product-meta"><span>\u53C2\u8003\u989D\u5EA6 <b>${yuan(item.reference_amount)}</b></span><span>\u53C2\u8003\u5E74\u5229\u7387 <b>${item.rate}%</b></span><span>\u7ED3\u8BBA <b>${item.passed ? "\u53EF\u63A8\u8350" : "\u4E0D\u9002\u7528"}</b></span></div><details><summary>\u67E5\u770B ${item.checks.length} \u9879\u6838\u9A8C\u4F9D\u636E</summary><div class="op-checks">${item.checks.map((x) => `<div class="${x.pass ? "ok" : "fail"}"><b>${x.pass ? "\u901A\u8FC7" : "\u672A\u901A\u8FC7"} \xB7 ${x.label}</b><span>\u5BA2\u6237\u8F93\u5165\uFF1A${x.actual}</span><small>\u4EA7\u54C1\u8981\u6C42\uFF1A${x.requirement}</small></div>`).join("")}</div></details>${item.passed ? `<button data-product-action="choose" data-code="${item.code}">${selected === item.code ? "\u5DF2\u9009\u62E9" : "\u9009\u62E9\u6B64\u4EA7\u54C1"}</button>` : `<p class="op-exclusion">${item.reasons.join("\uFF1B")}</p>`}</article>`).join("") : `<div class="op-empty"><b>\u7B49\u5F85\u5F00\u59CB\u4EA7\u54C1\u63A8\u8350</b><span>\u7CFB\u7EDF\u5C06\u4F9D\u6B21\u5B8C\u6210\u8F93\u5165\u6838\u5BF9\u3001\u6D3E\u751F\u8BA1\u7B97\u3001\u9010\u9879\u5339\u914D\u3001\u4EA4\u53C9\u6838\u9A8C\u4E0E\u5019\u9009\u6392\u5E8F\u3002</span></div>`;
  const profileSlide = `<section class="op-slide"><div class="op-slide-head"><div><span>01 + 02</span><h3>\u5BA2\u6237\u8D44\u6599\u4E0E\u6750\u6599\u8BFB\u53D6</h3><p>\u5F53\u524D\u5DE5\u4F5C\u5355\u5DF2\u5E26\u5165\u5BA2\u6237\u4FE1\u606F\uFF1B\u4E0A\u4F20\u8D44\u6599\u540E\uFF0C\u8BC6\u522B\u5B57\u6BB5\u4F1A\u81EA\u52A8\u5199\u56DE\u8868\u5355\uFF0C\u4F9B\u5927\u5802\u7ECF\u7406\u6838\u5BF9\u3002</p></div><button class="primary" data-product-action="save">\u786E\u8BA4\u8D44\u6599\u5E76\u8FDB\u5165\u4EA7\u54C1\u63A8\u8350</button></div><div class="op-profile-layout"><div><div class="op-form">${productField("\u5BA2\u6237\u59D3\u540D", "customer_name", doc.customer_name)}${productField("\u8054\u7CFB\u65B9\u5F0F", "phone", doc.phone)}${productField("\u5BA2\u6237\u7C7B\u578B", "customer_segment", doc.customer_segment, "select", [["salaried", "\u53D7\u85AA\u5BA2\u6237"], ["business", "\u7ECF\u8425\u5BA2\u6237"]])}${productField("\u8D37\u6B3E\u7528\u9014", "purpose", doc.purpose, "select", [["\u6D88\u8D39", "\u6D88\u8D39"], ["\u88C5\u4FEE", "\u88C5\u4FEE"], ["\u6559\u80B2", "\u6559\u80B2"], ["\u533B\u7597", "\u533B\u7597"], ["\u7ECF\u8425\u5468\u8F6C", "\u7ECF\u8425\u5468\u8F6C"], ["\u91C7\u8D2D", "\u91C7\u8D2D"], ["\u5907\u8D27", "\u5907\u8D27"]])}${productField("\u5E74\u6536\u5165\uFF08\u5143\uFF09", "annual_income", doc.annual_income, "number")}${productField("\u6708\u56FA\u5B9A\u8D1F\u503A\uFF08\u5143\uFF09", "monthly_debt", doc.monthly_debt, "number")}${productField("\u5DE5\u4F5C\uFF0F\u7ECF\u8425\u5E74\u9650", "work_years", doc.work_years, "number")}${productField("\u4FE1\u7528\u5386\u53F2\u5E74\u6570", "credit_years", doc.credit_years, "number")}${productField("\u5386\u53F2\u8FDD\u7EA6\u6B21\u6570", "prior_default", doc.prior_default, "number")}${productField("\u7533\u8BF7\u91D1\u989D\uFF08\u5143\uFF09", "loan_amount", doc.loan_amount, "number")}${productField("\u7533\u8BF7\u671F\u9650\uFF08\u6708\uFF09", "repayment_periods", doc.repayment_periods, "number")}</div><label class="op-consent"><input id="op-consent" type="checkbox" ${doc.information_consent ? "checked" : ""}> \u5BA2\u6237\u5DF2\u6388\u6743\u672C\u6B21\u4FE1\u606F\u91C7\u96C6\u4E0E\u4EA7\u54C1\u5339\u914D</label>${errors.length ? `<div class="op-errors"><b>\u9700\u8981\u8865\u5145</b>${errors.map((x) => `<span>${x}</span>`).join("")}</div>` : ""}</div><aside class="op-material"><label class="op-upload"><input id="op-file" type="file" accept=".txt,.csv,.json,.pdf,.png,.jpg,.jpeg"><b>${doc.uploaded_file ? "\u91CD\u65B0\u4E0A\u4F20\u5BA2\u6237\u8D44\u6599" : "\u4E0A\u4F20\u5BA2\u6237\u8D44\u6599"}</b><span>${doc.uploaded_file ? doc.uploaded_file.name : "TXT\u3001CSV\u3001JSON \u53EF\u81EA\u52A8\u89E3\u6790\u5199\u5165"}</span></label>${doc.ocr_preview ? `<div class="op-file-result"><div><b>\u8BFB\u53D6\u6458\u8981</b><pre>${doc.ocr_preview}</pre></div><div><b>\u5DF2\u81EA\u52A8\u5199\u5165 ${Object.keys(doc.extracted_fields || {}).length} \u4E2A\u5B57\u6BB5</b>${Object.entries(doc.extracted_fields || {}).map(([k, v]) => `<span>${k}<strong>${v}</strong></span>`).join("") || "<span>\u5F53\u524D\u683C\u5F0F\u5DF2\u767B\u8BB0\uFF0C\u8BF7\u4EBA\u5DE5\u6838\u5BF9\u8868\u5355</span>"}</div></div>` : `<div class="op-material-empty"><b>\u4E5F\u53EF\u4EE5\u76F4\u63A5\u6838\u5BF9\u5DF2\u6709\u8D44\u6599</b><span>\u4E0A\u4F20\u662F\u8865\u5145\u64CD\u4F5C\uFF0C\u4E0D\u963B\u65AD\u5F53\u524D\u6F14\u793A\u5DE5\u4F5C\u5355\u3002</span></div>`}</aside></div></section>`;
  const trace = [["01", "\u8F93\u5165\u5F52\u4E00", "\u6838\u5BF9\u5BA2\u6237\u3001\u9700\u6C42\u4E0E\u6388\u6743\u5B57\u6BB5"], ["02", "\u6D3E\u751F\u6307\u6807", "\u8BA1\u7B97\u507F\u503A\u6BD4\u4F8B\u4E0E\u91D1\u989D\u6536\u5165\u6BD4"], ["03", "\u9010\u9879\u5339\u914D", "\u5BF9\u6BCF\u4E2A\u4EA7\u54C1\u6267\u884C\u4E5D\u9879\u51C6\u5165\u8981\u6C42"], ["04", "\u4EA4\u53C9\u6838\u9A8C", "\u68C0\u67E5\u5BA2\u7FA4\u3001\u7528\u9014\u3001\u989D\u5EA6\u3001\u671F\u9650\u53CA\u98CE\u9669\u51B2\u7A81"], ["05", "\u5019\u9009\u6392\u5E8F", "\u6309\u51C6\u5165\u7ED3\u679C\u4E0E\u5339\u914D\u5206\u8F93\u51FA\u5019\u9009"]];
  const modelSlide = `<section class="op-slide"><div class="op-slide-head"><div><span>03 + 04</span><h3>\u4EA7\u54C1\u63A8\u8350</h3><p>\u5C55\u793A\u6A21\u578B\u4F7F\u7528\u4E86\u4EC0\u4E48\u6570\u636E\u3001\u5982\u4F55\u8BA1\u7B97\u3001\u600E\u6837\u590D\u6838\uFF0C\u4EE5\u53CA\u63A8\u8350\u7ED3\u679C\u4E3A\u4EC0\u4E48\u6210\u7ACB\u3002</p></div><button class="primary" data-product-action="run">${results.length ? "\u91CD\u65B0\u8FD0\u884C\u4EA7\u54C1\u63A8\u8350" : "\u5F00\u59CB\u4EA7\u54C1\u63A8\u8350"}</button></div><div class="op-evidence"><div><small>\u5BA2\u6237\u7C7B\u578B</small><b>${doc.customer_segment === "business" ? "\u7ECF\u8425\u5BA2\u6237" : "\u53D7\u85AA\u5BA2\u6237"}</b><span>\u6765\u81EA\u5BA2\u6237\u8D44\u6599</span></div><div><small>\u7533\u8BF7\u9700\u6C42</small><b>${yuan(doc.loan_amount)} / ${doc.repayment_periods} \u4E2A\u6708</b><span>${doc.purpose}</span></div><div><small>\u507F\u503A\u6BD4\u4F8B</small><b>${dti.toFixed(1)}%</b><span>\u6708\u8D1F\u503A \xD7 12 \xF7 \u5E74\u6536\u5165</span></div><div><small>\u91D1\u989D\u6536\u5165\u6BD4</small><b>${amountIncome.toFixed(1)}%</b><span>\u7533\u8BF7\u91D1\u989D \xF7 \u5E74\u6536\u5165</span></div></div><div class="op-trace">${trace.map((x, i) => `<div class="${results.length ? "complete" : i === 0 ? "ready" : ""}" style="--delay:${i}"><i>${x[0]}</i><b>${x[1]}</b><span>${x[2]}</span><em>${results.length ? "\u5B8C\u6210" : i === 0 ? "\u5F85\u6267\u884C" : "\u7B49\u5F85"}</em></div>`).join("")}</div>${run ? `<div class="op-runbar"><span>\u8FD0\u884C\u8BB0\u5F55 ${run.name}</span><span>${run.run_at}</span><b>\u5019\u9009 ${run.candidate_count} / \u6392\u9664 ${run.excluded_count}</b></div>` : ""}<div class="op-result-title"><div><b>\u5BA2\u6237\u5339\u914D\u4EA7\u54C1</b><span>\u5C55\u5F00\u6BCF\u4E2A\u4EA7\u54C1\u53EF\u67E5\u770B\u672C\u6B21\u8F93\u5165\u3001\u4EA7\u54C1\u8981\u6C42\u4E0E\u6838\u9A8C\u7ED3\u679C</span></div></div><div class="op-results">${resultsHtml}</div><div class="op-confirm"><div><small>\u5BA2\u6237\u9009\u62E9</small><b>${selected || "\u8BF7\u4ECE\u5019\u9009\u4EA7\u54C1\u4E2D\u9009\u62E9"}</b><span>${((_a = results.find((x) => x.code === selected)) == null ? void 0 : _a.name) || "\u9009\u62E9\u540E\u624D\u53EF\u751F\u6210\u8D44\u683C\u5DE5\u5355"}</span></div><label><span>\u5BA2\u6237\u786E\u8BA4\u8BF4\u660E</span><textarea id="op-confirm-note">${doc.product_confirmation_note || "\u5BA2\u6237\u5DF2\u4E86\u89E3\u4EA7\u54C1\u989D\u5EA6\u3001\u671F\u9650\u3001\u53C2\u8003\u5229\u7387\u548C\u540E\u7EED\u5BA1\u6838\u8981\u6C42\u3002"}</textarea></label><button data-product-action="confirm" ${selected && ((_b = results.find((x) => x.code === selected)) == null ? void 0 : _b.passed) ? "" : "disabled"}>\u786E\u8BA4\u5E76\u751F\u6210\u8D44\u683C\u5DE5\u5355</button></div></section>`;
  const syncItems = [["\u8D37\u524D\u5DE5\u4F5C\u5355", "Credit Preloan Case", doc.name, confirmed ? "\u5DF2\u66F4\u65B0" : "\u7B49\u5F85\u786E\u8BA4"], ["\u63A8\u8350\u8FD0\u884C\u8BB0\u5F55", "Product Recommendation Run", (run == null ? void 0 : run.name) || "\u5F85\u751F\u6210", run ? "\u5DF2\u7559\u75D5" : "\u5F85\u8FD0\u884C"], ["\u8D37\u6B3E\u7533\u8BF7", "Loan Application", ((_c = state.applications.find((x) => x.preloan_case === doc.name)) == null ? void 0 : _c.name) || "\u5F85\u5173\u8054", confirmed ? "\u5DF2\u540C\u6B65\u4EA7\u54C1" : "\u5F85\u540C\u6B65"], ["\u8D44\u683C\u5DE5\u5355", "AI Qualification Work Order", ((_d = doc.qualification_work_order) == null ? void 0 : _d.name) || "\u5F85\u751F\u6210", confirmed ? "\u5DF2\u751F\u6210" : "\u5F85\u786E\u8BA4"]];
  const handoffSlide = `<section class="op-slide"><div class="op-slide-head"><div><span>05</span><h3>\u8D44\u683C\u5DE5\u5355\u4E0E\u6570\u636E\u540C\u6B65</h3><p>\u5BA2\u6237\u786E\u8BA4\u540E\u751F\u6210\u8D44\u683C\u5DE5\u5355\uFF0C\u5E76\u628A\u672C\u6B21\u63A8\u8350\u7ED3\u8BBA\u5199\u5165\u540E\u7EED\u6D41\u7A0B\u6240\u9700\u7684\u4E1A\u52A1\u5BF9\u8C61\u3002</p></div></div><div class="op-workorder ${confirmed ? "complete" : ""}"><div><small>\u8D44\u683C\u5DE5\u5355</small><h3>${((_e = doc.qualification_work_order) == null ? void 0 : _e.name) || "\u5C1A\u672A\u751F\u6210"}</h3><span>${confirmed ? `${doc.customer_name} \xB7 ${((_f = results.find((x) => x.code === doc.selected_product)) == null ? void 0 : _f.name) || doc.selected_product}` : "\u8BF7\u5148\u5728\u4E0A\u4E00\u6B65\u9009\u62E9\u5019\u9009\u4EA7\u54C1\u5E76\u5B8C\u6210\u5BA2\u6237\u786E\u8BA4"}</span></div><strong>${confirmed ? "\u4EA4\u63A5\u5B8C\u6210" : "\u7B49\u5F85\u751F\u6210"}</strong></div><div class="op-sync-list">${syncItems.map((x, i) => `<div class="${x[3].startsWith("\u5DF2") ? "done" : ""}"><i>${String(i + 1).padStart(2, "0")}</i><span><b>${x[0]}</b><small>${x[1]}</small></span><code>${x[2]}</code><em>${x[3]}</em></div>`).join("")}</div>${confirmed ? `<div class="op-handoff"><b>\u4E0B\u4E00\u73AF\u8282\u5DF2\u7ECF\u5C31\u7EEA</b><span>${doc.operational_confirmed_at} \xB7 \u5F53\u524D\u8282\u70B9\uFF1A${doc.stage}</span><a href="/app/ai-\u8D44\u683C\u521D\u7B5B">\u8FDB\u5165 AI \u8D44\u683C\u521D\u7B5B \u2192</a></div>` : `<div class="op-empty"><b>\u8FD8\u5DEE\u4E00\u6B21\u5BA2\u6237\u786E\u8BA4</b><span>\u8FD4\u56DE\u201C\u4EA7\u54C1\u63A8\u8350\u201D\uFF0C\u9009\u62E9\u5019\u9009\u4EA7\u54C1\u5E76\u786E\u8BA4\u540E\uFF0C\u7CFB\u7EDF\u4F1A\u5728\u8FD9\u91CC\u751F\u6210\u8D44\u683C\u5DE5\u5355\u3002</span></div>`}</section>`;
  const slides = [profileSlide, modelSlide, handoffSlide];
  return `<div class="operational-product"><section class="op-hero"><div><small>\u5F53\u524D\u5DE5\u4F5C\u5355</small><b>${doc.name}</b><span>${doc.customer_name} \xB7 ${doc.purpose} \xB7 ${yuan(doc.loan_amount)}</span></div><em>${confirmed ? "\u5DF2\u4EA4\u63A5\u8D44\u683C\u521D\u7B5B" : results.length ? "\u5F85\u5BA2\u6237\u786E\u8BA4" : "\u8D44\u6599\u6838\u5BF9\u4E2D"}</em></section><nav class="op-steps">${step(1, "01 + 02", "\u5BA2\u6237\u8D44\u6599\u4E0E\u6750\u6599\u8BFB\u53D6", Boolean(doc.profile_saved_at))}${step(2, "03 + 04", "\u6A21\u578B\u63A8\u7B97\u4E0E\u4EA7\u54C1\u786E\u8BA4", Boolean(confirmed))}${step(3, "05", "\u8D44\u683C\u5DE5\u5355\u4E0E\u6570\u636E\u540C\u6B65", Boolean(confirmed))}</nav><div class="op-slider" data-active-step="${operationalActiveStep}">${slides[operationalActiveStep - 1]}</div><footer class="op-slide-nav"><button data-product-step="${Math.max(1, operationalActiveStep - 1)}" ${operationalActiveStep === 1 ? "disabled" : ""}>\u2190 \u4E0A\u4E00\u6B65</button><span>${operationalActiveStep} / 3</span><button data-product-step="${Math.min(3, operationalActiveStep + 1)}" ${operationalActiveStep === 3 ? "disabled" : ""}>\u4E0B\u4E00\u6B65 \u2192</button></footer></div>`;
}
const postloanStages = [
  ["repayment-management", "\u8FD8\u6B3E\u8BA1\u5212\u4E0E\u8FD8\u6B3E\u767B\u8BB0", "\u8D26\u52A1"],
  ["overdue-detection", "\u662F\u5426\u903E\u671F", "\u5224\u65AD"],
  ["normal-postloan-management", "\u6B63\u5E38\u8D37\u540E\u7BA1\u7406", "\u6B63\u5E38\u5206\u652F"],
  ["ai-collection-strategy", "AI \u50AC\u6536\u7B56\u7565", "\u903E\u671F\u5206\u652F"],
  ["ai-compliance-script", "AI \u5408\u89C4\u8BDD\u672F", "\u903E\u671F\u5206\u652F"],
  ["ai-npl-disposal", "AI \u4E0D\u826F\u5904\u7F6E\u5EFA\u8BAE", "\u903E\u671F\u5206\u652F"],
  ["loan-closure", "\u8D37\u6B3E\u7ED3\u6E05", "\u6C47\u5408"],
  ["postloan-analytics", "\u8D37\u540E\u6570\u636E\u4E0E\u6548\u679C\u5206\u6790", "\u5206\u6790"],
  ["model-policy-evaluation", "\u6A21\u578B\u548C\u7B56\u7565\u8BC4\u4F30", "\u53CD\u9988"]
];
function postloanBadge(value) {
  return `<span class="post-status">${value}</span>`;
}
function postloanOverview() {
  const item = state.postloanCases[0], analytics = state.postloanAnalytics[0];
  const node = (index, extra = "") => `<a class="post-flow-node ${extra}" href="/app/${postloanStages[index][0]}"><i>${String(index + 1).padStart(2, "0")}</i><b>${postloanStages[index][1]}</b><span>${postloanStages[index][2]}</span></a>`;
  return `<div class="postloan-overview"><section class="post-hero"><div><span>\u8D37\u540E \xB7 \u5BA2\u6237\u7ECF\u7406\u4F5C\u4E1A\u5DE5\u4F5C\u53F0</span><h2>\u8D37\u540E\u5DE5\u4F5C\u8BF4\u660E</h2><p>\u4ECE\u8FD8\u6B3E\u8BA1\u5212\u4E0E\u5B9E\u6536\u767B\u8BB0\u5F00\u59CB\uFF0C\u81EA\u52A8\u8BC6\u522B\u903E\u671F\u5E76\u8FDB\u5165\u6B63\u5E38\u7BA1\u7406\u6216\u50AC\u6536\u5904\u7F6E\u5206\u652F\uFF1B\u8D37\u6B3E\u7ED3\u6E05\u540E\u6C89\u6DC0\u6548\u679C\u6570\u636E\uFF0C\u53CD\u9988 hscredit \u6A21\u578B\u4E0E\u5929\u7F51\u7B56\u7565\u3002</p></div><div class="post-case"><small>\u5F53\u524D\u8D37\u6B3E</small><b>${item.loan}</b><span>${item.applicant} \xB7 ${postloanBadge(item.overdue_level)}</span><button class="post-reset">\u91CD\u7F6E\u6F14\u793A\u6570\u636E</button></div></section><section class="post-summary"><div><small>\u8D37\u6B3E\u4F59\u989D</small><b>${yuan(item.outstanding_principal)}</b><span>\u539F\u59CB\u672C\u91D1 \xA580,000</span></div><div><small>\u4E0B\u4E00\u8FD8\u6B3E\u65E5</small><b>${item.next_due_date}</b><span>\u5171 24 \u671F</span></div><div><small>\u5F53\u524D\u903E\u671F\u5929\u6570</small><b>${item.days_past_due} \u5929</b><span>${item.route}</span></div><div><small>\u7EC4\u5408\u6B63\u5E38\u7387</small><b>${analytics.normal_rate}%</b><span>\u7EDF\u8BA1\u671F ${analytics.period}</span></div></section><section class="post-flow"><div class="post-flow-title"><div><span>\u4E1A\u52A1\u6D41\u7A0B</span><h3>\u8FD8\u6B3E\u3001\u5206\u6D41\u3001\u5904\u7F6E\u4E0E\u53CD\u9988\u95ED\u73AF</h3></div><small>\u70B9\u51FB\u8282\u70B9\u8FDB\u5165\u8BE6\u60C5</small></div><div class="post-flow-start">${node(0)}<span class="post-arrow">\u2192</span>${node(1)}</div><div class="post-branch"><div class="post-branch-line"><em>\u6B63\u5E38</em>${node(2, "normal")}<span class="post-arrow">\u2192</span></div><div class="post-branch-line overdue"><em>\u903E\u671F</em>${node(3)}<span class="post-arrow">\u2192</span>${node(4)}<span class="post-arrow">\u2192</span>${node(5)}<span class="post-arrow">\u2192</span></div><div class="post-merge">${node(6, "merge")}<span class="post-arrow">\u2192</span>${node(7)}<span class="post-arrow">\u2192</span>${node(8)}</div></div><div class="feedback-strip"><b>\u8BC4\u4F30\u53CD\u9988</b><span>\u8D37\u540E\u8868\u73B0\u3001\u50AC\u6536\u6548\u679C\u4E0E\u8FC1\u5F99\u6570\u636E\u56DE\u6D41\u81F3 hscredit \u6A21\u578B\u8BC4\u5206\u548C\u5929\u7F51\u7B56\u7565\uFF0C\u7528\u4E8E\u7248\u672C\u9A8C\u8BC1\uFF0C\u4E0D\u6539\u53D8\u5DF2\u5B8C\u6210\u8D37\u6B3E\u51B3\u7B56\u3002</span><a href="/app/hscredit-scoring">\u67E5\u770B\u6A21\u578B \u2192</a><a href="/app/credit-policy-decision">\u67E5\u770B\u7B56\u7565 \u2192</a></div></section></div>`;
}
function postloanNav(index) {
  return postloanStages.map((stage, i) => `<a href="/app/${stage[0]}" class="${i === index ? "active" : i < index ? "done" : ""}"><i>${String(i + 1).padStart(2, "0")}</i><span>${stage[1]}</span></a>`).join("");
}
function postloanInteractivePanel(index) {
  const item = state.postloanCases[0], strategy = state.collectionStrategies[0], script = state.complianceScripts[0], disposal = state.disposalRecommendations[0], evaluation = state.modelEvaluations[0], schedule = state.repaymentSchedules.find((x) => x.status !== "Paid") || state.repaymentSchedules[0];
  const panel = (eyebrow, title, desc, content) => `<section class="interactive-workbench"><header><div><span>${eyebrow}</span><h3>${title}</h3><p>${desc}</p></div><b>V3 \xB7 \u53EF\u64CD\u4F5C</b></header>${content}</section>`;
  const control = (label, html, note = "") => `<label class="iw-control"><span>${label}</span>${html}${note ? `<small>${note}</small>` : ""}</label>`;
  if (index === 0) return panel("\u5B9E\u65F6\u767B\u8BB0", "\u5F55\u5165\u4E00\u7B14\u5BA2\u6237\u8FD8\u6B3E", "\u9009\u62E9\u671F\u6B21\u5E76\u586B\u5199\u5B9E\u9645\u5230\u8D26\u4FE1\u606F\uFF0C\u6267\u884C\u540E\u4F1A\u751F\u6210\u8FD8\u6B3E\u8BB0\u5F55\u5E76\u66F4\u65B0\u8BA1\u5212\u4E0E\u672C\u91D1\u4F59\u989D\u3002", `<div class="iw-grid">${control("\u8FD8\u6B3E\u671F\u6B21", `<select id="pl-period">${state.repaymentSchedules.slice(0, 8).map((x) => `<option value="${x.period}" ${x.period === schedule.period ? "selected" : ""}>\u7B2C ${x.period} \u671F \xB7 ${x.due_date} \xB7 ${x.status}</option>`).join("")}</select>`)}${control("\u5B9E\u9645\u5230\u8D26\u91D1\u989D", `<input id="pl-payment-amount" type="number" step="0.01" value="${schedule.total}">`, "\u53EF\u6F14\u793A\u8DB3\u989D\u6216\u90E8\u5206\u8FD8\u6B3E")}${control("\u5165\u8D26\u65E5\u671F", `<input id="pl-payment-date" type="date" value="${schedule.due_date}">`)}${control("\u8FD8\u6B3E\u6E20\u9053", `<select id="pl-payment-channel"><option>\u94F6\u884C\u5361\u81EA\u52A8\u6263\u6B3E</option><option>\u7F51\u94F6\u4E3B\u52A8\u8FD8\u6B3E</option><option>\u67DC\u9762\u8FD8\u6B3E</option><option>\u7B2C\u4E09\u65B9\u4EE3\u6263</option></select>`)}${control("\u4EA4\u6613\u6D41\u6C34\u53F7", `<input id="pl-payment-ref" value="PAY-${Date.now().toString().slice(-8)}">`)}${control("\u7ECF\u529E\u8BF4\u660E", `<textarea id="pl-payment-note">\u5BA2\u6237\u6309\u8BA1\u5212\u5B8C\u6210\u672C\u671F\u8FD8\u6B3E</textarea>`)}</div>`);
  if (index === 1) return panel("\u52A8\u6001\u8BA1\u7B97", "\u8BA1\u7B97\u903E\u671F\u5E76\u81EA\u52A8\u5206\u6D41", "\u8F93\u5165\u8BC4\u4F30\u65E5\u671F\u3001\u5BBD\u9650\u671F\u548C\u5B9E\u9645\u6536\u6B3E\u91D1\u989D\uFF0C\u7CFB\u7EDF\u8BA1\u7B97 DPD\u3001\u903E\u671F\u91D1\u989D\u53CA\u4E0B\u4E00\u8282\u70B9\u3002", `<div class="iw-grid">${control("\u8BA1\u5212\u5230\u671F\u65E5", `<input id="pl-due-date" type="date" value="${item.next_due_date}">`)}${control("\u8BC4\u4F30\u65E5\u671F", `<input id="pl-assess-date" type="date" value="${item.scenario === "OVERDUE" ? "2026-11-10" : "2026-10-23"}">`)}${control("\u5BBD\u9650\u671F\uFF08\u5929\uFF09", `<input id="pl-grace-days" type="number" min="0" value="0">`)}${control("\u672C\u671F\u5E94\u8FD8", `<input id="pl-due-amount" type="number" value="${schedule.total.toFixed(2)}">`)}${control("\u672C\u671F\u5B9E\u6536", `<input id="pl-received-amount" type="number" value="${item.scenario === "OVERDUE" ? 0 : schedule.total.toFixed(2)}">`)}${control("\u5224\u65AD\u53E3\u5F84", `<select id="pl-overdue-rule"><option>\u5230\u671F\u672A\u8DB3\u989D\u8FD8\u6B3E</option><option>\u5BBD\u9650\u671F\u7ED3\u675F\u672A\u8DB3\u989D\u8FD8\u6B3E</option></select>`)}</div>`);
  if (index === 2) return panel("\u8D37\u540E\u68C0\u67E5", "\u5B8C\u6210\u672C\u671F\u6B63\u5E38\u8D37\u540E\u68C0\u67E5", "\u9010\u9879\u52FE\u9009\u5DF2\u5B8C\u6210\u5DE5\u4F5C\u5E76\u8BB0\u5F55\u672C\u6B21\u56DE\u8BBF\u7ED3\u8BBA\uFF0C\u7ED3\u679C\u4FDD\u5B58\u5230\u5F53\u524D\u8D37\u6B3E\u6863\u6848\u3002", `<div class="iw-checklist"><label><input type="checkbox" data-review-check="repayment_reminder" checked><span><b>\u53D1\u9001\u8FD8\u6B3E\u63D0\u9192</b><small>\u5230\u671F\u524D 3 \u5929\u53D1\u9001</small></span></label><label><input type="checkbox" data-review-check="fund_usage" checked><span><b>\u6838\u9A8C\u8D44\u91D1\u7528\u9014</b><small>\u88C5\u4FEE\u7528\u9014\u6750\u6599\u4E00\u81F4</small></span></label><label><input type="checkbox" data-review-check="contact_valid" checked><span><b>\u786E\u8BA4\u8054\u7CFB\u65B9\u5F0F</b><small>\u624B\u673A\u53F7\u7801\u4ECD\u7136\u6709\u6548</small></span></label><label><input type="checkbox" data-review-check="risk_monitor"><span><b>\u8865\u5145\u98CE\u9669\u89C2\u5BDF</b><small>\u6536\u5165\u6216\u8D1F\u503A\u53D1\u751F\u53D8\u5316\u65F6\u52FE\u9009</small></span></label></div><div class="iw-grid compact">${control("\u5BA2\u6237\u8054\u7CFB\u7ED3\u679C", `<select id="pl-review-contact"><option>\u8054\u7CFB\u6B63\u5E38</option><option>\u6682\u672A\u63A5\u901A</option><option>\u8054\u7CFB\u65B9\u5F0F\u5931\u6548</option></select>`)}${control("\u4E0B\u6B21\u68C0\u67E5\u65E5\u671F", `<input id="pl-next-review" type="date" value="2026-11-20">`)}${control("\u56DE\u8BBF\u8BB0\u5F55", `<textarea id="pl-review-note">\u5BA2\u6237\u7ECF\u8425\u53CA\u6536\u5165\u60C5\u51B5\u7A33\u5B9A\uFF0C\u672A\u53D1\u73B0\u65B0\u589E\u98CE\u9669\u3002</textarea>`)}</div>`);
  if (index === 3) return panel("\u7B56\u7565\u751F\u6210\u5668", "\u914D\u7F6E\u50AC\u6536\u8F93\u5165\u5E76\u751F\u6210\u7B56\u7565", "\u8C03\u6574 DPD\u3001\u5BA2\u6237\u80FD\u529B\u3001\u610F\u613F\u53CA\u89E6\u8FBE\u72B6\u6001\uFF0C\u7B56\u7565\u77E9\u9635\u4F1A\u8F93\u51FA\u50AC\u6536\u7B49\u7EA7\u3001\u6E20\u9053\u3001\u9891\u6B21\u4E0E\u4E0B\u4E00\u52A8\u4F5C\u3002", `<div class="iw-grid">${control("\u903E\u671F\u5929\u6570 DPD", `<input id="pl-strategy-dpd" type="number" min="1" max="180" value="${Math.max(18, item.days_past_due)}">`)}${control("\u5F53\u524D\u903E\u671F\u91D1\u989D", `<input id="pl-strategy-amount" type="number" value="${Math.max(3900, state.overdueAssessments[0].overdue_amount)}">`)}${control("\u507F\u4ED8\u80FD\u529B", `<select id="pl-strategy-ability"><option>\u6B63\u5E38</option><option>\u77ED\u671F\u627F\u538B</option><option>\u660E\u663E\u4E0D\u8DB3</option></select>`)}${control("\u8FD8\u6B3E\u610F\u613F", `<select id="pl-strategy-willingness"><option>\u826F\u597D</option><option>\u4E00\u822C</option><option>\u62D2\u7EDD\u6C9F\u901A</option></select>`)}${control("\u8054\u7CFB\u72B6\u6001", `<select id="pl-strategy-contact"><option>\u8054\u7CFB\u65B9\u5F0F\u6709\u6548</option><option>\u591A\u6B21\u672A\u63A5</option><option>\u8054\u7CFB\u65B9\u5F0F\u5931\u6548</option></select>`)}${control("\u7B56\u7565\u8D1F\u8D23\u4EBA", `<select id="pl-strategy-owner"><option>\u8D37\u540E\u5BA2\u6237\u7ECF\u7406</option><option>\u50AC\u6536\u4E13\u5458</option><option>\u98CE\u9669\u7ECF\u7406</option></select>`)}</div>`);
  if (index === 4) return panel("\u8BDD\u672F\u751F\u6210\u5668", "\u7F16\u8F91\u5E76\u8BB0\u5F55\u4E00\u6B21\u5408\u89C4\u8054\u7CFB", "\u9009\u62E9\u6C9F\u901A\u6E20\u9053\u548C\u7ED3\u679C\uFF0C\u53EF\u76F4\u63A5\u4FEE\u6539\u751F\u6210\u5185\u5BB9\uFF1B\u6267\u884C\u540E\u5F62\u6210\u5E26\u627F\u8BFA\u65E5\u671F\u7684\u8054\u7CFB\u7559\u75D5\u3002", `<div class="iw-grid compact">${control("\u8054\u7CFB\u6E20\u9053", `<select id="pl-script-channel"><option>\u4EBA\u5DE5\u7535\u8BDD</option><option>\u77ED\u4FE1</option><option>\u5B98\u65B9 App \u6D88\u606F</option><option>\u7F51\u70B9\u9762\u8C08</option></select>`)}${control("\u6C9F\u901A\u573A\u666F", `<select id="pl-script-scene"><option>\u9996\u6B21\u903E\u671F\u63D0\u9192</option><option>\u8FD8\u6B3E\u627F\u8BFA\u8DDF\u8FDB</option><option>\u56F0\u96BE\u5BA2\u6237\u5173\u6000</option></select>`)}${control("\u8054\u7CFB\u7ED3\u679C", `<select id="pl-contact-result"><option>\u5BA2\u6237\u5DF2\u63A5\u542C</option><option>\u65E0\u4EBA\u63A5\u542C</option><option>\u5BA2\u6237\u62D2\u7EDD\u6C9F\u901A</option><option>\u53F7\u7801\u65E0\u6548</option></select>`)}${control("\u627F\u8BFA\u8FD8\u6B3E\u65E5\u671F", `<input id="pl-promise-date" type="date" value="2026-11-13">`)}</div><div class="iw-script-editor">${control("\u5F00\u573A\u8BDD\u672F", `<textarea id="pl-script-opening">${script.opening}</textarea>`)}${control("\u6838\u5FC3\u6C9F\u901A\u5185\u5BB9", `<textarea id="pl-script-message">${script.key_message}</textarea>`)}</div>`);
  if (index === 5) return panel("\u5904\u7F6E\u6A21\u62DF\u5668", "\u586B\u5199\u5904\u7F6E\u8BC4\u4F30\u5E76\u9009\u62E9\u8DEF\u5F84", "\u6839\u636E\u5BA2\u6237\u72B6\u6001\u5F62\u6210\u5EFA\u8BAE\uFF1B\u4EBA\u5DE5\u53EF\u4EE5\u9009\u62E9\u8DEF\u5F84\u5E76\u586B\u5199\u7406\u7531\uFF0C\u7CFB\u7EDF\u4FDD\u7559\u8F85\u52A9\u5224\u65AD\u548C\u4EBA\u5DE5\u9009\u62E9\u3002", `<div class="iw-grid compact">${control("\u507F\u4ED8\u80FD\u529B", `<select id="pl-disposal-ability"><option ${disposal.ability === "\u6B63\u5E38" ? "selected" : ""}>\u6B63\u5E38</option><option>\u77ED\u671F\u627F\u538B</option><option>\u4E25\u91CD\u4E0D\u8DB3</option></select>`)}${control("\u8FD8\u6B3E\u610F\u613F", `<select id="pl-disposal-willingness"><option ${disposal.willingness === "\u826F\u597D" ? "selected" : ""}>\u826F\u597D</option><option>\u4E00\u822C</option><option>\u8F83\u5DEE</option></select>`)}${control("\u9884\u8BA1\u53EF\u56DE\u6536\u91D1\u989D", `<input id="pl-recovery-amount" type="number" value="${disposal.estimated_recovery}">`)}</div><div class="iw-choice"><label><input type="radio" name="disposal" value="\u6301\u7EED\u50AC\u6536\u5E76\u89C2\u5BDF\u5C65\u7EA6" checked><span><b>\u6301\u7EED\u50AC\u6536</b><small>\u4FDD\u6301\u5F53\u524D\u5408\u540C\u6761\u4EF6</small></span></label><label><input type="radio" name="disposal" value="\u8F6C\u8D37\u6B3E\u91CD\u7EC4\u4EBA\u5DE5\u8BC4\u4F30"><span><b>\u91CD\u7EC4\u8BC4\u4F30</b><small>\u8C03\u6574\u671F\u9650\u6216\u8FD8\u6B3E\u5B89\u6392</small></span></label><label><input type="radio" name="disposal" value="\u8F6C\u4E0D\u826F\u8D44\u4EA7\u4E13\u9879\u5904\u7F6E"><span><b>\u4E13\u9879\u5904\u7F6E</b><small>\u8FDB\u5165\u4E0D\u826F\u5904\u7F6E\u5BA1\u6279</small></span></label></div>${control("\u4EBA\u5DE5\u5224\u65AD\u8BF4\u660E", `<textarea id="pl-disposal-note">\u5BA2\u6237\u4ECD\u5177\u5907\u90E8\u5206\u507F\u4ED8\u80FD\u529B\uFF0C\u5EFA\u8BAE\u7ED3\u5408\u627F\u8BFA\u5C65\u7EA6\u60C5\u51B5\u7EE7\u7EED\u89C2\u5BDF\u3002</textarea>`)}`);
  if (index === 6) return panel("\u7ED3\u6E05\u529E\u7406", "\u5F55\u5165\u7ED3\u6E05\u8D44\u91D1\u5E76\u6267\u884C\u6821\u9A8C", "\u7CFB\u7EDF\u6838\u5BF9\u672C\u91D1\u3001\u5229\u606F\u3001\u8D39\u7528\u548C\u50AC\u6536\u4EFB\u52A1\u3002\u53EA\u6709\u672C\u6B21\u7ED3\u6E05\u91D1\u989D\u8986\u76D6\u4F59\u989D\u540E\u624D\u5B8C\u6210\u5173\u95ED\u3002", `<div class="iw-grid">${control("\u5E94\u7ED3\u672C\u91D1", `<input id="pl-close-principal" type="number" value="${item.outstanding_principal}">`)}${control("\u5E94\u7ED3\u5229\u606F", `<input id="pl-close-interest" type="number" value="0">`)}${control("\u5176\u4ED6\u8D39\u7528", `<input id="pl-close-fee" type="number" value="0">`)}${control("\u5B9E\u9645\u5230\u8D26", `<input id="pl-close-paid" type="number" value="${item.outstanding_principal}">`)}${control("\u7ED3\u6E05\u65E5\u671F", `<input id="pl-close-date" type="date" value="2026-11-13">`)}${control("\u50AC\u6536\u4EFB\u52A1", `<select id="pl-close-collection"><option>\u5168\u90E8\u5173\u95ED</option><option>\u4ECD\u6709\u672A\u5B8C\u6210\u4EFB\u52A1</option></select>`)}</div><div class="iw-validation"><span>\u5F85\u6821\u9A8C\u9879\u76EE</span><b>\u672C\u91D1\u4F59\u989D\u3001\u5229\u606F\u4F59\u989D\u3001\u8D39\u7528\u4F59\u989D\u3001\u672A\u5173\u95ED\u50AC\u6536\u4EFB\u52A1</b></div>`);
  if (index === 7) return panel("\u5206\u6790\u7B5B\u9009", "\u9009\u62E9\u7EDF\u8BA1\u8303\u56F4\u5E76\u5237\u65B0\u7ECF\u8425\u6307\u6807", "\u5207\u6362\u6708\u4EFD\u3001\u5BA2\u6237\u7FA4\u548C\u89C2\u5BDF\u53E3\u5F84\uFF0C\u9875\u9762\u6307\u6807\u4F1A\u6309\u6F14\u793A\u89C4\u5219\u91CD\u65B0\u8BA1\u7B97\u3002", `<div class="iw-grid compact">${control("\u7EDF\u8BA1\u6708\u4EFD", `<input id="pl-analytics-period" type="month" value="${state.postloanAnalytics[0].period}">`)}${control("\u5BA2\u6237\u7FA4", `<select id="pl-analytics-cohort"><option>\u5168\u90E8\u5BA2\u6237</option><option>\u53D7\u85AA\u5BA2\u6237</option><option>\u5C0F\u5FAE\u7ECF\u8425\u5BA2\u6237</option><option>\u65B0\u5BA2</option></select>`)}${control("\u903E\u671F\u53E3\u5F84", `<select id="pl-analytics-dpd"><option>DPD \u2265 1</option><option>DPD \u2265 7</option><option>DPD \u2265 30</option></select>`)}${control("\u5BF9\u6BD4\u57FA\u51C6", `<select id="pl-analytics-compare"><option>\u4E0A\u6708</option><option>\u4E0A\u5B63\u5EA6\u5747\u503C</option><option>\u5E74\u5EA6\u5747\u503C</option></select>`)}</div>`);
  if (index === 8) return panel("\u8BC4\u4F30\u914D\u7F6E", "\u914D\u7F6E\u89C2\u5BDF\u7A97\u53E3\u5E76\u751F\u6210\u53CD\u9988\u5EFA\u8BAE", "\u9009\u62E9\u6A21\u578B\u3001\u7B56\u7565\u548C\u6837\u672C\u7A97\u53E3\uFF0C\u8BBE\u5B9A\u7A33\u5B9A\u6027\u9608\u503C\u540E\u5F62\u6210\u53EF\u63D0\u4EA4\u7684\u7248\u672C\u8BC4\u4F30\u8BB0\u5F55\u3002", `<div class="iw-grid">${control("\u8BC4\u5206\u6A21\u578B\u7248\u672C", `<select id="pl-eval-model"><option>${evaluation.model}</option><option>hscredit-scorecard-demo-1.0</option></select>`)}${control("\u7B56\u7565\u7248\u672C", `<select id="pl-eval-policy"><option>${evaluation.policy}</option><option>risk_engine / 1.0</option></select>`)}${control("\u89C2\u5BDF\u7A97\u53E3", `<select id="pl-eval-window"><option>\u8FD1 1 \u4E2A\u6708</option><option>\u8FD1 3 \u4E2A\u6708</option><option>\u8FD1 6 \u4E2A\u6708</option></select>`)}${control("PSI \u9884\u8B66\u9608\u503C", `<input id="pl-eval-psi" type="number" step="0.01" value="0.10">`)}${control("\u6700\u5C0F\u6837\u672C\u91CF", `<input id="pl-eval-sample" type="number" value="1000">`)}${control("\u53CD\u9988\u53BB\u5411", `<select id="pl-eval-target"><option>\u6A21\u578B\u4E0E\u7B56\u7565\u8D1F\u8D23\u4EBA</option><option>\u8D37\u4E2D\u5BA1\u6279\u56E2\u961F</option><option>\u98CE\u9669\u7BA1\u7406\u59D4\u5458\u4F1A</option></select>`)}</div>${control("\u8BC4\u4F30\u5907\u6CE8", `<textarea id="pl-eval-note">\u91CD\u70B9\u5173\u6CE8 B/C \u98CE\u9669\u5206\u5C42\u7684\u5B9E\u9645\u903E\u671F\u8FC1\u5F99\uFF0C\u4EE5\u53CA\u4EBA\u5DE5\u590D\u6838\u7B56\u7565\u7684\u547D\u4E2D\u6548\u679C\u3002</textarea>`)}`);
  return "";
}
function postloanStagePage(index) {
  const stage = postloanStages[index], item = state.postloanCases[0], assessment = state.overdueAssessments[0], strategy = state.collectionStrategies[0], script = state.complianceScripts[0], disposal = state.disposalRecommendations[0], closure = state.loanClosures[0], analytics = state.postloanAnalytics[0], evaluation = state.modelEvaluations[0];
  let intro = "", body = "", action = "\u6267\u884C\u5F53\u524D\u8282\u70B9";
  if (index === 0) {
    intro = "\u6838\u5BF9\u653E\u6B3E\u751F\u6210\u7684\u8FD8\u6B3E\u8BA1\u5212\uFF0C\u767B\u8BB0\u5BA2\u6237\u5B9E\u6536\u6B3E\u9879\uFF0C\u5E76\u66F4\u65B0\u672C\u91D1\u3001\u5229\u606F\u53CA\u4E0B\u4E00\u671F\u5E94\u8FD8\u4FE1\u606F\u3002";
    body = sourceTable([sourceRow("\u8D37\u6B3E\u7F16\u53F7", "Loan.name", item.loan), sourceRow("\u5BA2\u6237", "Loan.applicant", item.applicant), sourceRow("\u8D37\u6B3E\u672C\u91D1", "Loan.loan_amount", yuan(state.loans[0].loan_amount)), sourceRow("\u6267\u884C\u5229\u7387", "Loan.rate_of_interest", state.loans[0].rate_of_interest + "%"), sourceRow("\u8FD8\u6B3E\u65B9\u5F0F", "Loan.repayment_method", "\u7B49\u989D\u672C\u606F"), sourceRow("\u8FD8\u6B3E\u671F\u6570", "Loan.repayment_periods", state.loans[0].repayment_periods + " \u671F")]) + `<div class="post-table-title"><b>\u8FD8\u6B3E\u8BA1\u5212</b><span>\u5C55\u793A\u524D 8 \u671F \xB7 \u5171 ${state.repaymentSchedules.length} \u671F</span></div>${sourceTable(state.repaymentSchedules.slice(0, 8).map((x) => sourceRow(`\u7B2C ${x.period} \u671F`, x.due_date, `${yuan(x.total)}\uFF08\u672C\u91D1 ${yuan(x.principal)} / \u5229\u606F ${yuan(x.interest)}\uFF09`, x.status)))}<div class="post-register"><div><small>\u672C\u6B21\u767B\u8BB0\u91D1\u989D</small><b>${yuan(state.repaymentSchedules[0].total)}</b></div><div><small>\u5165\u8D26\u65E5\u671F</small><b>${state.repaymentSchedules[0].due_date}</b></div><div><small>\u767B\u8BB0\u72B6\u6001</small><b>${state.repayments[0].status}</b></div></div>`;
    action = state.repayments[0].status === "Submitted" ? "\u9996\u671F\u8FD8\u6B3E\u5DF2\u767B\u8BB0" : "\u767B\u8BB0\u9996\u671F\u8FD8\u6B3E";
  }
  if (index === 1) {
    intro = "\u6309\u5230\u671F\u65E5\u3001\u5BBD\u9650\u671F\u4E0E\u5B9E\u6536\u8BB0\u5F55\u8BA1\u7B97\u903E\u671F\u5929\u6570\u548C\u91D1\u989D\uFF0C\u660E\u786E\u8FDB\u5165\u6B63\u5E38\u7BA1\u7406\u6216\u903E\u671F\u5904\u7F6E\u5206\u652F\u3002";
    body = `<div class="overdue-switch"><button data-postloan-scenario="NORMAL" class="${item.scenario === "NORMAL" ? "selected" : ""}"><i>\u6B63\u5E38\u573A\u666F</i><b>\u6309\u671F\u8FD8\u6B3E</b><span>DPD 0 \xB7 \u8FDB\u5165\u6B63\u5E38\u8D37\u540E\u7BA1\u7406</span></button><button data-postloan-scenario="OVERDUE" class="${item.scenario === "OVERDUE" ? "selected" : ""}"><i>\u903E\u671F\u573A\u666F</i><b>\u6A21\u62DF\u903E\u671F 18 \u5929</b><span>DPD 18 \xB7 \u8FDB\u5165 AI \u50AC\u6536\u7B56\u7565</span></button></div>${sourceTable([sourceRow("\u8BA1\u5212\u5230\u671F\u65E5", "Repayment Schedule.due_date", item.next_due_date), sourceRow("\u8FD8\u6B3E\u767B\u8BB0\u72B6\u6001", "Loan Repayment.status", state.repayments[0].status), sourceRow("\u903E\u671F\u672C\u91D1", "Overdue.principal", yuan(item.overdue_principal)), sourceRow("\u903E\u671F\u5229\u606F", "Overdue.interest", yuan(item.overdue_interest)), sourceRow("\u903E\u671F\u5929\u6570", "Overdue.days_past_due", item.days_past_due + " \u5929"), sourceRow("\u5206\u6D41\u7ED3\u679C", "Overdue.route", item.route)])}${outputGrid([["\u662F\u5426\u903E\u671F", assessment.is_overdue ? "\u662F" : "\u5426"], ["DPD", assessment.days_past_due], ["\u98CE\u9669\u7B49\u7EA7", assessment.overdue_level], ["\u4E0B\u4E00\u8282\u70B9", assessment.route]])}`;
    action = "\u91CD\u65B0\u8BA1\u7B97\u5E76\u786E\u8BA4\u5206\u6D41";
  }
  if (index === 2) {
    intro = "\u5BF9\u6B63\u5E38\u8FD8\u6B3E\u5BA2\u6237\u6267\u884C\u5B9A\u671F\u56DE\u8BBF\u3001\u8D44\u91D1\u7528\u9014\u68C0\u67E5\u3001\u8054\u7CFB\u65B9\u5F0F\u7EF4\u62A4\u548C\u98CE\u9669\u53D8\u5316\u76D1\u6D4B\u3002";
    body = sourceTable([sourceRow("\u8D37\u6B3E\u72B6\u6001", "Loan.status", state.loans[0].status), sourceRow("\u8FD8\u6B3E\u72B6\u6001", "Repayment Schedule.status", state.repaymentSchedules[0].status), sourceRow("\u8054\u7CFB\u65B9\u5F0F", "Postloan.contact_status", item.contact_status), sourceRow("\u98CE\u9669\u72B6\u6001", "Postloan.risk_status", item.risk_status)]) + `<div class="management-checks"><div><b>\u8FD8\u6B3E\u63D0\u9192</b><span>\u5230\u671F\u524D 3 \u5929\u53D1\u9001\u63D0\u9192</span><strong>\u6B63\u5E38</strong></div><div><b>\u8D44\u91D1\u7528\u9014\u8DDF\u8E2A</b><span>\u88C5\u4FEE\u7528\u9014\u6750\u6599\u5DF2\u7559\u5B58</span><strong>\u5DF2\u6838\u9A8C</strong></div><div><b>\u8054\u7CFB\u65B9\u5F0F\u7EF4\u62A4</b><span>\u624B\u673A\u53F7 139****1001</span><strong>\u6709\u6548</strong></div><div><b>\u98CE\u9669\u53D8\u5316\u76D1\u6D4B</b><span>\u6536\u5165\u4E0E\u8D1F\u503A\u6682\u65E0\u5F02\u5E38\u53D8\u5316</span><strong>\u4F4E\u98CE\u9669</strong></div></div>`;
    action = "\u5B8C\u6210\u672C\u671F\u8D37\u540E\u68C0\u67E5";
  }
  if (index === 3) {
    intro = "\u6839\u636E\u903E\u671F\u5929\u6570\u3001\u5386\u53F2\u5C65\u7EA6\u3001\u8054\u7CFB\u72B6\u6001\u548C\u507F\u4ED8\u80FD\u529B\u751F\u6210\u5206\u5C42\u50AC\u6536\u7B56\u7565\uFF0C\u5E76\u4FDD\u7559\u4EBA\u5DE5\u8C03\u6574\u5165\u53E3\u3002";
    body = sourceTable([sourceRow("\u903E\u671F\u5929\u6570", "Overdue.days_past_due", item.days_past_due + " \u5929"), sourceRow("\u903E\u671F\u91D1\u989D", "Overdue.amount", yuan(assessment.overdue_amount)), sourceRow("\u5386\u53F2\u8FDD\u7EA6", "Application.prior_default", state.applications[0].prior_default + " \u6B21"), sourceRow("\u8054\u7CFB\u65B9\u5F0F", "Postloan.contact_status", item.contact_status)]) + `<div class="strategy-band"><div class="${item.days_past_due <= 7 ? "selected" : ""}"><i>M0</i><b>1\u20137 \u5929</b><span>\u77ED\u4FE1\u4E0E\u6E29\u548C\u63D0\u9192</span></div><div class="${item.days_past_due > 7 && item.days_past_due <= 30 ? "selected" : ""}"><i>M1</i><b>8\u201330 \u5929</b><span>\u7535\u8BDD\u8DDF\u8FDB\u4E0E\u8FD8\u6B3E\u627F\u8BFA</span></div><div class="${item.days_past_due > 30 && item.days_past_due <= 60 ? "selected" : ""}"><i>M2</i><b>31\u201360 \u5929</b><span>\u5F3A\u5316\u8054\u7CFB\u4E0E\u56F0\u96BE\u8BC4\u4F30</span></div><div class="${item.days_past_due > 60 ? "selected" : ""}"><i>M3+</i><b>60 \u5929\u4EE5\u4E0A</b><span>\u4E13\u9879\u5904\u7F6E\u8BC4\u4F30</span></div></div>${outputGrid([["\u7B56\u7565\u7B49\u7EA7", strategy.level], ["\u8054\u7CFB\u6E20\u9053", strategy.channel], ["\u8054\u7CFB\u9891\u6B21", strategy.frequency], ["\u4E0B\u4E00\u52A8\u4F5C", strategy.next_action]])}`;
    action = "\u751F\u6210 AI \u50AC\u6536\u7B56\u7565";
  }
  if (index === 4) {
    intro = "\u5728\u786E\u5B9A\u50AC\u6536\u7B56\u7565\u540E\u751F\u6210\u5408\u89C4\u6C9F\u901A\u8BDD\u672F\uFF0C\u660E\u786E\u8EAB\u4EFD\u3001\u4E8B\u5B9E\u3001\u5B98\u65B9\u8FD8\u6B3E\u6E20\u9053\u4E0E\u7981\u6B62\u8868\u8FBE\uFF0C\u5E76\u767B\u8BB0\u8054\u7CFB\u7ED3\u679C\u3002";
    body = `<div class="script-layout"><section><span>${script.scene}</span><h3>\u5408\u89C4\u6C9F\u901A\u811A\u672C</h3><p><b>\u5F00\u573A\uFF1A</b>${script.opening}</p><p><b>\u6838\u5FC3\u4FE1\u606F\uFF1A</b>${script.key_message}</p><p><b>\u7ED3\u675F\u786E\u8BA4\uFF1A</b>\u8BF7\u95EE\u60A8\u9884\u8BA1\u4F55\u65F6\u53EF\u4EE5\u5B8C\u6210\u8FD8\u6B3E\uFF1F\u5982\u9700\u5E2E\u52A9\uFF0C\u6211\u53EF\u4EE5\u767B\u8BB0\u5E76\u8F6C\u4EA4\u5BA2\u6237\u7ECF\u7406\u8DDF\u8FDB\u3002</p></section><aside><small>\u5408\u89C4\u8FB9\u754C</small><p>${script.prohibited}</p><div><span>\u8054\u7CFB\u7ED3\u679C</span><b>${script.contact_result}</b></div><div><span>\u7559\u75D5\u72B6\u6001</span><b>${script.status}</b></div></aside></div>`;
    action = "\u751F\u6210\u8BDD\u672F\u5E76\u767B\u8BB0\u8054\u7CFB";
  }
  if (index === 5) {
    intro = "\u7ED3\u5408\u903E\u671F\u9636\u6BB5\u3001\u507F\u4ED8\u80FD\u529B\u3001\u8FD8\u6B3E\u610F\u613F\u548C\u62C5\u4FDD\u60C5\u51B5\uFF0C\u5BF9\u6301\u7EED\u50AC\u6536\u3001\u91CD\u7EC4\u3001\u6838\u9500\u51C6\u5907\u7B49\u8DEF\u5F84\u7ED9\u51FA\u8F85\u52A9\u5EFA\u8BAE\u3002";
    body = sourceTable([sourceRow("\u507F\u4ED8\u80FD\u529B", "NPL.ability", disposal.ability), sourceRow("\u8FD8\u6B3E\u610F\u613F", "NPL.willingness", disposal.willingness), sourceRow("\u62C5\u4FDD\u65B9\u5F0F", "Loan.security", disposal.collateral), sourceRow("\u9884\u8BA1\u56DE\u6536\u91D1\u989D", "NPL.estimated_recovery", yuan(disposal.estimated_recovery))]) + `<div class="disposal-paths"><div class="selected"><i>01</i><b>\u6301\u7EED\u89C2\u5BDF / \u5E38\u89C4\u50AC\u6536</b><span>\u9002\u7528\u4E8E\u77ED\u671F\u903E\u671F\u3001\u5177\u5907\u507F\u4ED8\u80FD\u529B\u4E14\u613F\u610F\u914D\u5408\u7684\u5BA2\u6237\u3002</span></div><div><i>02</i><b>\u8D37\u6B3E\u91CD\u7EC4\u8BC4\u4F30</b><span>\u9002\u7528\u4E8E\u73B0\u91D1\u6D41\u6682\u65F6\u627F\u538B\u3001\u5177\u5907\u6301\u7EED\u8FD8\u6B3E\u80FD\u529B\u7684\u5BA2\u6237\u3002</span></div><div><i>03</i><b>\u4E0D\u826F\u5904\u7F6E\u51C6\u5907</b><span>\u9002\u7528\u4E8E\u957F\u671F\u903E\u671F\u6216\u591A\u6B21\u627F\u8BFA\u672A\u5C65\u884C\uFF0C\u8F6C\u4EBA\u5DE5\u4E13\u9879\u5BA1\u6838\u3002</span></div></div><div class="decision-reason"><b>\u5F53\u524D\u5EFA\u8BAE\uFF1A${disposal.recommendation}</b><p>\u7CFB\u7EDF\u53EA\u63D0\u4F9B\u8F85\u52A9\u5EFA\u8BAE\uFF0C\u91CD\u7EC4\u3001\u6838\u9500\u53CA\u6CD5\u5F8B\u5904\u7F6E\u5747\u9700\u6309\u94F6\u884C\u6743\u9650\u5B8C\u6210\u5BA1\u6279\u3002</p></div>`;
    action = "\u5237\u65B0\u5904\u7F6E\u5EFA\u8BAE";
  }
  if (index === 6) {
    intro = "\u6838\u5BF9\u672C\u91D1\u3001\u5229\u606F\u3001\u8D39\u7528\u4E0E\u50AC\u6536\u4E8B\u9879\u662F\u5426\u5168\u90E8\u6E05\u7406\uFF0C\u5B8C\u6210\u8D37\u6B3E\u72B6\u6001\u5173\u95ED\u5E76\u751F\u6210\u7ED3\u6E05\u8BC1\u660E\u3002";
    body = `<div class="closure-checks"><div><span>\u672C\u91D1\u4F59\u989D\u6E05\u96F6</span><b>${closure.principal_cleared ? "\u5DF2\u5B8C\u6210" : "\u5F85\u5B8C\u6210"}</b></div><div><span>\u5229\u606F\u4F59\u989D\u6E05\u96F6</span><b>${closure.interest_cleared ? "\u5DF2\u5B8C\u6210" : "\u5F85\u5B8C\u6210"}</b></div><div><span>\u5176\u4ED6\u8D39\u7528\u6E05\u96F6</span><b>${closure.fees_cleared ? "\u5DF2\u5B8C\u6210" : "\u5F85\u5B8C\u6210"}</b></div><div><span>\u50AC\u6536\u4EFB\u52A1\u5173\u95ED</span><b>${closure.collection_closed ? "\u5DF2\u5B8C\u6210" : "\u5F85\u5B8C\u6210"}</b></div></div>${outputGrid([["\u8D37\u6B3E\u72B6\u6001", state.loans[0].status], ["\u7ED3\u6E05\u5355", closure.name], ["\u7ED3\u6E05\u8BC1\u660E", closure.certificate_status], ["\u5904\u7406\u72B6\u6001", closure.status]])}`;
    action = closure.status === "Completed" ? "\u8D37\u6B3E\u5DF2\u7ED3\u6E05" : "\u6A21\u62DF\u5168\u90E8\u8FD8\u6E05\u5E76\u7ED3\u6E05";
  }
  if (index === 7) {
    intro = "\u6C47\u603B\u8D37\u540E\u8D44\u4EA7\u8D28\u91CF\u3001\u8FD8\u6B3E\u3001\u903E\u671F\u3001\u50AC\u6536\u548C\u7ED3\u6E05\u8868\u73B0\uFF0C\u4E3A\u7ECF\u8425\u7BA1\u7406\u4E0E\u7B56\u7565\u590D\u76D8\u63D0\u4F9B\u7EDF\u4E00\u6570\u636E\u89C6\u56FE\u3002";
    body = `<div class="analytics-grid"><div><small>\u5728\u8D37\u5BA2\u6237</small><b>${analytics.active_loans}</b><span>\u7EDF\u8BA1\u671F ${analytics.period}</span></div><div><small>\u6B63\u5E38\u7387</small><b>${analytics.normal_rate}%</b><span>\u6309\u8D37\u6B3E\u7B14\u6570</span></div><div><small>\u903E\u671F\u7387</small><b>${analytics.overdue_rate}%</b><span>DPD \u2265 1</span></div><div><small>\u903E\u671F\u6CBB\u6108\u7387</small><b>${analytics.cure_rate}%</b><span>\u56DE\u5F52\u6B63\u5E38</span></div><div><small>\u50AC\u6536\u89E6\u8FBE\u7387</small><b>${analytics.collection_contact_rate}%</b><span>\u6709\u6548\u8054\u7CFB</span></div><div><small>\u7ED3\u6E05\u7387</small><b>${analytics.closure_rate}%</b><span>\u5230\u671F\u7ED3\u6E05</span></div></div>${sourceTable([sourceRow("\u6B63\u5E38\u8D37\u6B3E", "loan_status = Normal", "123 \u7B14", "\u7A33\u5B9A"), sourceRow("M1 \u903E\u671F", "1 \u2264 DPD \u2264 30", "4 \u7B14", "\u91CD\u70B9\u8DDF\u8FDB"), sourceRow("M2+ \u903E\u671F", "DPD > 30", "1 \u7B14", "\u4E13\u9879\u5904\u7F6E"), sourceRow("\u672C\u671F\u7ED3\u6E05", "closure_date in period", "9 \u7B14", "\u5DF2\u5F52\u6863")])}`;
    action = "\u5237\u65B0\u8D37\u540E\u5206\u6790";
  }
  if (index === 8) {
    intro = "\u7528\u8D37\u540E\u771F\u5B9E\u8868\u73B0\u68C0\u9A8C hscredit \u6A21\u578B\u533A\u5206\u5EA6\u4E0E\u5929\u7F51\u7B56\u7565\u6548\u679C\uFF0C\u5F62\u6210\u53EF\u8FFD\u6EAF\u7684\u7248\u672C\u8C03\u6574\u5EFA\u8BAE\u3002";
    body = `<div class="evaluation-head"><div><small>\u8BC4\u4F30\u6A21\u578B</small><b>${evaluation.model}</b></div><div><small>\u5BA1\u6279\u7B56\u7565</small><b>${evaluation.policy}</b></div><div><small>\u89C2\u5BDF\u7A97\u53E3</small><b>${evaluation.period}</b></div><div><small>\u8BC4\u4F30\u72B6\u6001</small><b>${evaluation.status}</b></div></div><div class="metric-board"><div><span>AUC</span><strong>${evaluation.auc}</strong><small>\u6A21\u578B\u6392\u5E8F\u80FD\u529B</small></div><div><span>KS</span><strong>${evaluation.ks}</strong><small>\u597D\u574F\u5BA2\u6237\u533A\u5206\u5EA6</small></div><div><span>PSI</span><strong>${evaluation.psi}</strong><small>\u6837\u672C\u7A33\u5B9A\u6027</small></div><div><span>\u5BA1\u6279\u901A\u8FC7\u7387</span><strong>${evaluation.approval_rate}%</strong><small>\u7B56\u7565\u8F93\u51FA</small></div><div><span>\u89C2\u5BDF\u574F\u8D26\u7387</span><strong>${evaluation.bad_rate}%</strong><small>\u8D37\u540E\u8868\u73B0</small></div></div><div class="feedback-plan"><b>\u8BC4\u4F30\u5EFA\u8BAE</b><p>${evaluation.recommendation}</p><div><a href="/app/hscredit-scoring">\u56DE\u770B hscredit \u6A21\u578B</a><a href="/app/credit-policy-decision">\u56DE\u770B\u5929\u7F51\u5BA1\u6279\u7B56\u7565</a><span>\u53CD\u9988\u72B6\u6001\uFF1A${evaluation.feedback_status}</span></div></div>`;
    action = "\u751F\u6210\u8BC4\u4F30\u53CD\u9988";
  }
  body = postloanInteractivePanel(index) + body;
  const previousRoute = index === 0 ? "credit-ai-postloan" : index === 1 ? postloanStages[0][0] : index === 2 || index === 3 ? postloanStages[1][0] : postloanStages[index - 1][0];
  const nextRoute = index === 0 ? postloanStages[1][0] : index === 1 ? item.scenario === "OVERDUE" ? postloanStages[3][0] : postloanStages[2][0] : index === 2 ? postloanStages[6][0] : index < 8 ? postloanStages[index + 1][0] : "credit-ai-postloan";
  const previous = `<a href="/app/${previousRoute}">\u2190 ${index === 0 ? "\u8FD4\u56DE\u8D37\u540E\u603B\u89C8" : "\u4E0A\u4E00\u6B65"}</a>`;
  const next = `<a href="/app/${nextRoute}">${index === 8 ? "\u8FD4\u56DE\u8D37\u540E\u603B\u89C8" : "\u4E0B\u4E00\u6B65"} \u2192</a>`;
  return `<div class="midloan-stage postloan-stage"><div class="mid-stage-toolbar">${previous}<a href="/app/credit-ai-postloan">\u8D37\u540E\u603B\u89C8</a></div><div class="mid-stage-head"><div><span>\u8D37\u540E \xB7 ${String(index + 1).padStart(2, "0")} \xB7 ${stage[2]}</span><h2>${stage[1]}</h2><p>${intro}</p></div><strong>${item.loan}</strong></div><nav class="mid-stage-nav post-stage-nav">${postloanNav(index)}</nav><section class="mid-stage-body">${body}</section><div class="mid-stage-actions"><button class="stage-run postloan-run" data-postloan-index="${index}">${action}</button>${next}</div></div>`;
}
const pages = {
  "/app/home": () => ({ title: "\u4FE1\u8D37\u603B\u89C8", heading: "\u4FE1\u8D37\u603B\u89C8", html: blockMount("\u4FE1\u8D37\u5168\u6D41\u7A0B\u6A21\u5757") }),
  "/app/credit-ai-preloan": () => ({ title: "\u4FE1\u8D37 AI \u8D37\u524D", heading: "\u4FE1\u8D37 AI \u8D37\u524D", html: blockMount("\u4FE1\u8D37AI\u8D37\u524D\u6D41\u7A0B") }),
  "/app/ai-\u4EA7\u54C1\u63A8\u8350": () => ({ title: "AI \u4EA7\u54C1\u63A8\u8350", heading: "AI \u4EA7\u54C1\u63A8\u8350", html: blockMount("AI\u4EA7\u54C1\u63A8\u8350\u72EC\u7ACB\u9875") }),
  "/app/ai-\u4EA7\u54C1\u63A8\u8350\u4EA4\u4E92\u7248": () => ({ title: "AI \u4EA7\u54C1\u63A8\u8350\u4EA4\u4E92\u7248", heading: "AI \u4EA7\u54C1\u63A8\u8350\u4EA4\u4E92\u7248", html: blockMount("AI\u4EA7\u54C1\u63A8\u8350\u4EA4\u4E92\u5DE5\u4F5C\u53F0") }),
  "/app/ai-\u4EA7\u54C1\u63A8\u8350\u5B9E\u64CD\u7248": () => ({ title: "\u4EA7\u54C1\u63A8\u8350", heading: "\u4EA7\u54C1\u63A8\u8350", html: productOperationalPage() }),
  "/app/ai-\u8D44\u683C\u521D\u7B5B": () => ({ title: "AI \u8D44\u683C\u521D\u7B5B", heading: "AI \u8D44\u683C\u521D\u7B5B", html: blockMount("AI\u8D44\u683C\u521D\u7B5B\u72EC\u7ACB\u9875") }),
  "/app/credit-ai-midloan": () => ({ title: "\u4FE1\u8D37 AI \u8D37\u4E2D", heading: "\u4FE1\u8D37 AI \u8D37\u4E2D", html: blockMount("\u4FE1\u8D37AI\u8D37\u4E2D\u6D41\u7A0B") + midloanInlineScoring() + midloanInlinePolicy() + shortcuts([["\u8D37\u6B3E\u7533\u8BF7", state.applications.length, "/app/loan-application/view/list"], ["\u98CE\u63A7\u51B3\u7B56", state.decisions.length, "/app/credit-decision/view/list"], ["\u8D37\u6B3E\u5408\u540C", state.loans.length, "/app/loan/view/list"]]) }),
  "/app/credit-ai-postloan": () => ({ title: "\u4FE1\u8D37 AI \u8D37\u540E", heading: "\u4FE1\u8D37 AI \u8D37\u540E", html: postloanOverview() + shortcuts([["\u8D37\u6B3E", state.loans.length, "/app/loan/view/list"], ["\u8FD8\u6B3E\u767B\u8BB0", state.repayments.length, "/app/loan-repayment/view/list"], ["\u5229\u606F\u8BA1\u63D0", state.accruals.length, "/app/loan-interest-accrual/view/list"], ["\u8D37\u6B3E\u91CD\u7EC4", state.restructures.length, "/app/loan-restructure/view/list"], ["\u8D37\u6B3E\u6838\u9500", state.writeoffs.length, "/app/loan-write-off/view/list"]]) })
};
Object.entries(moduleWorkspaces).forEach(([route, data]) => {
  pages[`/app/${route}`] = () => ({ title: uiLabel(data.title), heading: uiLabel(data.title), html: moduleWorkspace(data) });
});
midloanStages.forEach((stage, index) => {
  pages[`/app/${stage[0]}`] = () => ({ title: stage[1], heading: stage[1], html: midloanStagePage(index) });
});
postloanStages.forEach((stage, index) => {
  pages[`/app/${stage[0]}`] = () => ({ title: stage[1], heading: stage[1], html: postloanStagePage(index) });
});
const listConfigs = {
  lead: { doctype: "Lead", title: "Lead", add: "Add Lead", rows: () => state.leads, heads: ["Title", "Status", "Job Title", "ID", "3 of 3"], cells: (r) => [r.lead_name, r.status, "", r.name, "2 d"] },
  "credit-preloan-case": { doctype: "Credit Preloan Case", title: "Credit Preloan Case", add: "Add Credit Preloan Case", rows: () => state.cases, heads: ["Customer Name", "Stage", "Loan Amount", "Selected Product", "1 of 1"], cells: (r) => [r.customer_name, r.stage, "\xA5" + Number(r.loan_amount).toLocaleString(), r.selected_product || "\u2014", "4 h"] },
  "loan-product": { doctype: "Loan Product", title: "Loan Product", add: "Add Loan Product", rows: () => state.products, heads: ["ID", "Status", "Product Name", "Interest Rate", "5 of 5"], cells: (r) => [r.name, "Enabled", r.product_name, r.annual_rate + "%", "2 d"] },
  "loan-application": { doctype: "Loan Application", title: "Loan Application", add: "Add Loan Application", rows: () => state.applications, heads: ["ID", "Applicant", "Loan Amount", "Status", "1 of 1"], cells: (r) => [r.name, r.applicant, "\xA5" + Number(r.loan_amount).toLocaleString(), r.status, "4 h"] },
  "credit-decision": { doctype: "Credit Decision", title: "Credit Decision", add: "Add Credit Decision", rows: () => state.decisions, heads: ["ID", "Application", "Outcome", "Review State", "1 of 1"], cells: (r) => [r.name, r.application, r.outcome, r.review_state || ({ REVIEW: "\u5F85\u4EBA\u5DE5\u590D\u6838", APPROVE: "\u5DF2\u901A\u8FC7", REJECT: "\u5DF2\u62D2\u7EDD" }[r.outcome] || "\u5F85\u5904\u7406"), r.modified || "\u2014"] },
  loan: { doctype: "Loan", title: "Loan", add: "Add Loan", rows: () => state.loans, heads: ["ID", "Applicant", "Loan Amount", "Status", "1 of 1"], cells: (r) => [r.name, r.applicant, "\xA5" + Number(r.loan_amount).toLocaleString(), r.status, "1 h"] },
  "loan-repayment": { doctype: "Loan Repayment", title: "Loan Repayment", add: "Add Loan Repayment", rows: () => state.repayments, heads: ["ID", "Loan", "Amount Paid", "Status", "1 of 1"], cells: (r) => [r.name, r.against_loan, "\xA5" + Number(r.amount_paid).toLocaleString(), r.status, "1 h"] },
  "loan-interest-accrual": { doctype: "Loan Interest Accrual", title: "Loan Interest Accrual", add: "Add Loan Interest Accrual", rows: () => state.accruals, heads: ["ID", "Loan", "Interest Amount", "Status", "1 of 1"], cells: (r) => [r.name, r.loan, "\xA5" + Number(r.interest_amount).toLocaleString(), r.status, "1 h"] },
  "loan-restructure": { doctype: "Loan Restructure", title: "Loan Restructure", add: "Add Loan Restructure", rows: () => state.restructures, heads: ["ID", "Loan", "Applicant", "Status", "1 of 1"], cells: (r) => [r.name, r.loan, r.applicant, r.status, "1 h"] },
  "loan-write-off": { doctype: "Loan Write Off", title: "Loan Write Off", add: "Add Loan Write Off", rows: () => state.writeoffs, heads: ["ID", "Loan", "Write Off Amount", "Status", "1 of 1"], cells: (r) => [r.name, r.loan, "\xA5" + Number(r.write_off_amount).toLocaleString(), r.status, "1 h"] }
};
const overviewListLabels = {
  lead: ["\u8425\u9500\u7EBF\u7D22", "\u65B0\u5EFA\u8425\u9500\u7EBF\u7D22", ["\u5BA2\u6237\u59D3\u540D", "\u72B6\u6001", "\u804C\u4F4D", "\u7EBF\u7D22\u7F16\u53F7", "\u66F4\u65B0\u65F6\u95F4"]],
  "credit-preloan-case": ["\u8D37\u524D\u5DE5\u4F5C\u5355", "\u65B0\u5EFA\u8D37\u524D\u5DE5\u4F5C\u5355", ["\u5BA2\u6237\u59D3\u540D", "\u5F53\u524D\u9636\u6BB5", "\u7533\u8BF7\u91D1\u989D", "\u610F\u5411\u4EA7\u54C1", "\u66F4\u65B0\u65F6\u95F4"]],
  "loan-product": ["\u8D37\u6B3E\u4EA7\u54C1", "\u65B0\u5EFA\u8D37\u6B3E\u4EA7\u54C1", ["\u4EA7\u54C1\u7F16\u53F7", "\u72B6\u6001", "\u4EA7\u54C1\u540D\u79F0", "\u53C2\u8003\u5229\u7387", "\u66F4\u65B0\u65F6\u95F4"]],
  "loan-application": ["\u8D37\u6B3E\u7533\u8BF7", "\u65B0\u5EFA\u8D37\u6B3E\u7533\u8BF7", ["\u7533\u8BF7\u7F16\u53F7", "\u7533\u8BF7\u4EBA", "\u7533\u8BF7\u91D1\u989D", "\u72B6\u6001", "\u66F4\u65B0\u65F6\u95F4"]],
  "credit-decision": ["\u98CE\u63A7\u51B3\u7B56", "\u65B0\u5EFA\u98CE\u63A7\u51B3\u7B56", ["\u51B3\u7B56\u7F16\u53F7", "\u8D37\u6B3E\u7533\u8BF7", "\u51B3\u7B56\u7ED3\u679C", "\u590D\u6838\u72B6\u6001", "\u66F4\u65B0\u65F6\u95F4"]],
  loan: ["\u8D37\u6B3E\u5408\u540C", "\u65B0\u5EFA\u8D37\u6B3E", ["\u8D37\u6B3E\u7F16\u53F7", "\u7533\u8BF7\u4EBA", "\u8D37\u6B3E\u91D1\u989D", "\u72B6\u6001", "\u66F4\u65B0\u65F6\u95F4"]],
  "loan-repayment": ["\u8FD8\u6B3E\u767B\u8BB0", "\u65B0\u5EFA\u8FD8\u6B3E\u767B\u8BB0", ["\u767B\u8BB0\u7F16\u53F7", "\u8D37\u6B3E\u7F16\u53F7", "\u5B9E\u8FD8\u91D1\u989D", "\u72B6\u6001", "\u66F4\u65B0\u65F6\u95F4"]],
  "loan-interest-accrual": ["\u5229\u606F\u8BA1\u63D0", "\u65B0\u5EFA\u5229\u606F\u8BA1\u63D0", ["\u8BA1\u63D0\u7F16\u53F7", "\u8D37\u6B3E\u7F16\u53F7", "\u8BA1\u63D0\u5229\u606F", "\u72B6\u6001", "\u66F4\u65B0\u65F6\u95F4"]],
  "loan-restructure": ["\u8D37\u6B3E\u91CD\u7EC4", "\u65B0\u5EFA\u8D37\u6B3E\u91CD\u7EC4", ["\u91CD\u7EC4\u7F16\u53F7", "\u8D37\u6B3E\u7F16\u53F7", "\u7533\u8BF7\u4EBA", "\u72B6\u6001", "\u66F4\u65B0\u65F6\u95F4"]],
  "loan-write-off": ["\u8D37\u6B3E\u6838\u9500", "\u65B0\u5EFA\u8D37\u6B3E\u6838\u9500", ["\u6838\u9500\u7F16\u53F7", "\u8D37\u6B3E\u7F16\u53F7", "\u6838\u9500\u91D1\u989D", "\u72B6\u6001", "\u66F4\u65B0\u65F6\u95F4"]]
};
const statusLabels = { Open: "\u5904\u7406\u4E2D", Enabled: "\u542F\u7528", Disabled: "\u505C\u7528", Draft: "\u8349\u7A3F", Submitted: "\u5DF2\u63D0\u4EA4", Sanctioned: "\u5DF2\u6279\u51C6", Disbursed: "\u5DF2\u653E\u6B3E", Closed: "\u5DF2\u7ED3\u6E05", REVIEW: "\u4EBA\u5DE5\u590D\u6838", APPROVE: "\u901A\u8FC7", REJECT: "\u62D2\u7EDD", REJECTED: "\u5DF2\u62D2\u7EDD", APPROVED: "\u5DF2\u901A\u8FC7", Completed: "\u5DF2\u5B8C\u6210", Pending: "\u5F85\u5904\u7406", Active: "\u8FDB\u884C\u4E2D", Standby: "\u5F85\u547D", Ready: "\u5DF2\u5C31\u7EEA", Confirmed: "\u5DF2\u786E\u8BA4", Generated: "\u5DF2\u751F\u6210", Published: "\u5DF2\u53D1\u5E03", Unpaid: "\u672A\u4ED8\u6B3E", Overdue: "\u903E\u671F", Scheduled: "\u8BA1\u5212\u4E2D", Upcoming: "\u5373\u5C06\u5230\u671F", Paid: "\u5DF2\u8FD8\u6B3E", "Partly Paid": "\u90E8\u5206\u8FD8\u6B3E", Administrator: "\u7BA1\u7406\u5458", "Credit Demo": "\u4FE1\u8D37\u4E1A\u52A1", Individual: "\u4E2A\u4EBA", MORTGAGE: "\u6309\u63ED\u4F4F\u623F", RENT: "\u79DF\u8D41\u4F4F\u623F", OWN: "\u81EA\u6709\u4F4F\u623F", "Repay Over Number of Periods": "\u6309\u671F\u8FD8\u6B3E" };
function displayRecordValue(value) {
  return statusLabels[value] || (value != null ? value : "");
}
function escapeHtml(value) {
  return String(value != null ? value : "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
function standardListShell(page) {
  const c = page.config, rows = c.rows();
  const owners = [...new Set(rows.map((row) => row.owner || row.allocated_to || "").filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), "zh-CN"));
  const addButton = c.add === "\u7531\u4E1A\u52A1\u6D41\u7A0B\u751F\u6210" ? `<button class="frappe-btn" type="button" disabled title="\u8BF7\u4ECE\u5BF9\u5E94\u4E1A\u52A1\u6D41\u7A0B\u751F\u6210">${c.add}</button>` : `<button class="frappe-btn dark add-record" type="button" data-route="${page.route}">\uFF0B ${c.add}</button>`;
  const table = rows.length ? rows.map((row) => {
    const cells = c.cells(row);
    const listId = String(cells[0] || row.name || ""), listStatus = String(row.status || row.outcome || ""), listTitle = String(row.applicant || row.customer_name || row.product_name || row.title || cells[1] || ""), listOwner = String(row.owner || row.allocated_to || ""), listModified = String(row.modified || row.posting_date || row.created_at || "");
    return `<div class="records-table-row" data-list-id="${escapeHtml(listId.toLowerCase())}" data-list-status="${escapeHtml((listStatus + " " + displayRecordValue(listStatus)).toLowerCase())}" data-list-title="${escapeHtml(listTitle.toLowerCase())}" data-list-owner="${escapeHtml(listOwner)}" data-list-modified="${escapeHtml(listModified)}"><input class="check-box" type="checkbox" aria-label="选择 ${escapeHtml(listId)}">${cells.map((value, index) => index === 0 ? `<a href="/app/${page.route}/${encodeURIComponent(row.name)}">${escapeHtml(value)}</a>` : `<span class="${index === 1 && (value === "Open" || value === "Enabled") ? "list-status " + (value === "Enabled" ? "enabled" : "") : index === 4 ? "row-age" : ""}">${escapeHtml(index === 4 ? row.modified || row.posting_date || "\u2014" : displayRecordValue(value))}</span>`).join("")}</div>`;
  }).join("") : `<div class="empty-list"><strong>\u6682\u65E0${c.title}\u8BB0\u5F55</strong><span>\u53EF\u65B0\u5EFA\u8BB0\u5F55\uFF0C\u6216\u4ECE\u76F8\u5173\u4E1A\u52A1\u6D41\u7A0B\u751F\u6210</span></div>`;
  return `<div class="standard-page" data-list-route="${escapeHtml(page.route)}"><header class="standard-header"><div class="standard-heading">${navigationTrigger()}<h1>${c.title}</h1></div><div class="standard-actions"><button class="frappe-btn" type="button" data-list-action="density" aria-pressed="false">\u2637 \u7D27\u51D1\u89C6\u56FE</button><button class="frappe-btn icon-only" type="button" data-list-action="refresh" title="\u5237\u65B0\u6570\u636E" aria-label="\u5237\u65B0\u6570\u636E">\u21BB</button>${addButton}</div></header><div class="list-layout"><aside class="filter-panel"><label class="list-filter-label">\u8D1F\u8D23\u4EBA<select class="filter-control" data-list-owner aria-label="\u6309\u8D1F\u8D23\u4EBA\u7B5B\u9009"><option value="">\u5168\u90E8\u8D1F\u8D23\u4EBA</option>${owners.map((owner) => `<option value="${escapeHtml(owner)}">${escapeHtml(displayRecordValue(owner))}</option>`).join("")}</select></label><button class="filter-link" type="button" data-list-action="clear">\u6E05\u9664\u5F53\u524D\u7B5B\u9009</button><a class="filter-link" href="/app/projects">\u67E5\u770B\u9879\u76EE\u6807\u7B7E \u2192</a><label class="list-filter-label">\u4FDD\u5B58\u7B5B\u9009<input class="filter-name" aria-label="\u7B5B\u9009\u540D\u79F0" placeholder="\u7B5B\u9009\u540D\u79F0"></label><button class="filter-link" type="button" data-list-action="save-filter">\u4FDD\u5B58\u5F53\u524D\u7B5B\u9009</button><small class="saved-filter-note" role="status"></small><a class="crm-ad" href="/app/crm">\u67E5\u770B\u5BA2\u6237\u5173\u7CFB\u7BA1\u7406 \u2192</a></aside><section class="records-panel"><div class="quick-filters"><input class="quick-filter" data-list-key="id" aria-label="\u6309\u7F16\u53F7\u7B5B\u9009" placeholder="\u7F16\u53F7"><input class="quick-filter" data-list-key="status" aria-label="\u6309\u72B6\u6001\u7B5B\u9009" placeholder="\u72B6\u6001"><input class="quick-filter" data-list-key="title" aria-label="\u6309\u540D\u79F0\u7B5B\u9009" placeholder="\u540D\u79F0"></div><div class="records-toolbar"><span class="list-result-summary" role="status">${rows.length} \u6761\u8BB0\u5F55</span><button class="frappe-btn" type="button" data-list-action="sort" data-direction="desc">\u2193 \u7F16\u53F7\u964D\u5E8F</button><button class="frappe-btn" type="button" data-list-action="latest">\u6700\u8FD1\u66F4\u65B0</button></div><div class="records-table"><div class="records-table-head"><input class="check-box" type="checkbox" data-list-select-all aria-label="\u9009\u62E9\u5F53\u524D\u663E\u793A\u7684\u5168\u90E8\u8BB0\u5F55">${c.heads.map((x) => `<span>${x}</span>`).join("")}</div>${table}<div class="list-no-results" hidden>\u6CA1\u6709\u7B26\u5408\u5F53\u524D\u7B5B\u9009\u7684\u8BB0\u5F55</div></div><div class="pager" aria-label="\u6BCF\u9875\u6570\u91CF"><span>\u6BCF\u9875</span>${[20, 100, 500, 2500].map((size) => `<button type="button" data-list-size="${size}" class="${size === 20 ? "active" : ""}" aria-pressed="${size === 20}">${size}</button>`).join("")}</div></section></div></div>`;
}
function listRows() {
  return [...document.querySelectorAll(".records-table-row")];
}
function applyListView() {
  const page = document.querySelector(".standard-page[data-list-route]");
  if (!page) return;
  const values = Object.fromEntries([...page.querySelectorAll(".quick-filter")].map((input) => [input.dataset.listKey, input.value.trim().toLowerCase()]));
  const owner = page.querySelector("[data-list-owner]")?.value || "";
  const size = Number(page.querySelector("[data-list-size].active")?.dataset.listSize || 20);
  const matched = listRows().filter((row) => (!values.id || row.dataset.listId.includes(values.id)) && (!values.status || row.dataset.listStatus.includes(values.status)) && (!values.title || row.dataset.listTitle.includes(values.title)) && (!owner || row.dataset.listOwner === owner));
  listRows().forEach((row) => row.hidden = true);
  matched.slice(0, size).forEach((row) => row.hidden = false);
  const empty = page.querySelector(".list-no-results");
  if (empty) empty.hidden = Boolean(matched.length);
  const checked = matched.filter((row) => !row.hidden && row.querySelector(".check-box")?.checked).length;
  const summary = page.querySelector(".list-result-summary");
  if (summary) summary.textContent = `${Math.min(matched.length, size)} / ${matched.length} \u6761\u8BB0\u5F55${checked ? ` \u00B7 \u5DF2\u9009 ${checked}` : ""}`;
  const selectAll = page.querySelector("[data-list-select-all]");
  const visible = matched.filter((row) => !row.hidden);
  if (selectAll) {
    selectAll.checked = Boolean(visible.length) && visible.every((row) => row.querySelector(".check-box")?.checked);
    selectAll.indeterminate = !selectAll.checked && visible.some((row) => row.querySelector(".check-box")?.checked);
  }
}
function sortListRows(key, direction = "desc") {
  const table = document.querySelector(".records-table");
  if (!table) return;
  listRows().sort((a, b) => String(a.dataset[key] || "").localeCompare(String(b.dataset[key] || ""), "zh-CN", { numeric: true }) * (direction === "asc" ? 1 : -1)).forEach((row) => table.appendChild(row));
  applyListView();
}
function restoreListPreferences(route) {
  const page = document.querySelector(".standard-page[data-list-route]");
  if (!page) return;
  try {
    const saved = JSON.parse(sessionStorage.getItem(`credit-demo-list:${route}`) || "null");
    if (saved) {
      page.querySelectorAll(".quick-filter").forEach((input) => input.value = saved[input.dataset.listKey] || "");
      if (page.querySelector("[data-list-owner]")) page.querySelector("[data-list-owner]").value = saved.owner || "";
      page.querySelector(".saved-filter-note").textContent = `\u5DF2\u8BFB\u53D6\uFF1A${saved.name}`;
    }
  } catch (_error) {
    sessionStorage.removeItem(`credit-demo-list:${route}`);
  }
  applyListView();
}
function labelFromRoute(route) {
  for (const data of Object.values(moduleWorkspaces || {})) {
    for (const [name] of data.shortcuts) if (routeFromLabel(name) === route) return name;
    for (const items of Object.values(data.groups)) for (const name of items) if (routeFromLabel(name) === route) return name;
  }
  return route.split("-").map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(" ");
}
function genericConfig(kind) {
  const title = uiLabel(labelFromRoute(kind));
  return { doctype: title, title, add: `\u65B0\u5EFA${title}`, rows: () => state.genericDocuments.filter((row) => row.kind === kind), heads: ["\u7F16\u53F7", "\u72B6\u6001", "\u540D\u79F0", "\u8D1F\u8D23\u4EBA", "\u66F4\u65B0\u65F6\u95F4"], cells: (r) => [r.name, r.status, r.title, r.owner, r.modified] };
}
function listPage(kind) {
  const base = listConfigs[kind] || genericConfig(kind);
  const names = overviewListLabels[kind];
  const config = names ? { ...base, title: names[0], add: names[1], heads: names[2] } : base;
  return { kind: "list", title: config.title, route: kind, config };
}
const overviewFieldLabels = { "Applicant": "\u7533\u8BF7\u4EBA", "Company": "\u6240\u5C5E\u673A\u6784", "Status": "\u72B6\u6001", "Loan Product": "\u8D37\u6B3E\u4EA7\u54C1", "Loan Amount": "\u8D37\u6B3E\u91D1\u989D", "Repayment Method": "\u8FD8\u6B3E\u65B9\u5F0F", "Credit Decision": "\u98CE\u63A7\u51B3\u7B56", "Product Name": "\u4EA7\u54C1\u540D\u79F0", "Rate of Interest": "\u6267\u884C\u5229\u7387", "Loan Application": "\u8D37\u6B3E\u7533\u8BF7", "Model": "\u8BC4\u5206\u6A21\u578B", "Snapshot Version": "\u5FEB\u7167\u7248\u672C", "Application Amount": "\u7533\u8BF7\u91D1\u989D", "Customer Segment": "\u5BA2\u6237\u7C7B\u578B", "Prequal Result": "\u8D44\u683C\u521D\u7B5B\u7ED3\u679C", "Risk Score": "\u98CE\u9669\u8BC4\u5206", "Risk Grade": "\u98CE\u9669\u7B49\u7EA7", "Outcome": "\u51B3\u7B56\u7ED3\u679C", "Suggested Limit": "\u5EFA\u8BAE\u989D\u5EA6", "Suggested Rate": "\u5EFA\u8BAE\u5229\u7387", "Review Reason": "\u590D\u6838\u539F\u56E0", "Disbursed Amount": "\u5DF2\u653E\u6B3E\u91D1\u989D", "Total Payment": "\u8BA1\u5212\u8FD8\u6B3E\u603B\u989D", "Repayment Periods": "\u8FD8\u6B3E\u671F\u6570", "Monthly Repayment Amount": "\u6BCF\u671F\u8FD8\u6B3E\u91D1\u989D", "Against Loan": "\u5173\u8054\u8D37\u6B3E", "Posting Date": "\u767B\u8BB0\u65E5\u671F", "Amount Paid": "\u5B9E\u8FD8\u91D1\u989D", "Interest Amount": "\u8BA1\u63D0\u5229\u606F", "Reason": "\u539F\u56E0", "Write Off Amount": "\u6838\u9500\u91D1\u989D", "New Tenure": "\u8C03\u6574\u540E\u671F\u9650", "ID": "\u7F16\u53F7", "Title": "\u540D\u79F0", "Owner": "\u8D1F\u8D23\u4EBA", "Description": "\u8BF4\u660E", "Full Name": "\u59D3\u540D", "First Name": "\u540D", "Middle Name": "\u4E2D\u95F4\u540D", "Last Name": "\u59D3", "Salutation": "\u79F0\u8C13", "Lead Owner": "\u7EBF\u7D22\u8D1F\u8D23\u4EBA", "Job Title": "\u804C\u4F4D", "Gender": "\u6027\u522B", "Lead Type": "\u7EBF\u7D22\u7C7B\u578B", "Source": "\u6765\u6E90", "Request Type": "\u9700\u6C42\u7C7B\u578B", "Contact Info": "\u8054\u7CFB\u4FE1\u606F", "Email": "\u90AE\u7BB1", "Mobile No": "\u624B\u673A\u53F7\u7801", "Phone": "\u8054\u7CFB\u7535\u8BDD", "Website": "\u7F51\u7AD9", "WhatsApp": "\u5373\u65F6\u901A\u8BAF", "Phone Ext.": "\u5206\u673A\u53F7", "Organization": "\u673A\u6784\u4FE1\u606F", "Organization Name": "\u673A\u6784\u540D\u79F0", "Annual Revenue": "\u5E74\u8425\u4E1A\u6536\u5165", "Territory": "\u6240\u5C5E\u5730\u533A", "Loan": "\u8D37\u6B3E" };
function field(label, value, type = "text", required = false, recordKey = "") {
  label = overviewFieldLabels[label] || label;
  const safe = value != null ? value : "", attr = recordKey ? ` data-record-field="${recordKey}"` : "";
  if (type === "check") return `<div class="field-group"><label>${escapeHtml(label)}</label><div class="check-field"><input type="checkbox" aria-label="${escapeHtml(label)}"${attr} ${safe ? "checked" : ""}><span>${safe ? "\u662F" : "\u5426"}</span></div></div>`;
  if (type === "select") {
    const choices = recordKey === "status" ? [.../* @__PURE__ */ new Set([safe, "Draft", "Enabled", "Disabled"])] : [safe];
    return `<div class="field-group"><label class="${required ? "required" : ""}">${escapeHtml(label)}</label><select aria-label="${escapeHtml(label)}"${attr}>${choices.map((choice) => `<option value="${escapeHtml(choice)}">${escapeHtml(displayRecordValue(choice))}</option>`).join("")}</select></div>`;
  }
  if (type === "textarea") return `<div class="field-group"><label>${escapeHtml(label)}</label><textarea aria-label="${escapeHtml(label)}"${attr}>${escapeHtml(safe)}</textarea></div>`;
  return `<div class="field-group"><label class="${required ? "required" : ""}">${escapeHtml(label)}</label><input aria-label="${escapeHtml(label)}"${attr} value="${escapeHtml(safe)}"></div>`;
}
function section(title, fields) {
  return `<section class="section-block">${title ? `<h3 class="section-title">${title}</h3>` : ""}<div class="field-grid-3">${fields.join("")}</div></section>`;
}
function tab(name, content) {
  return { name, content };
}
function childTable(heads, rows) {
  return `<div class="child-table"><div class="child-row head"><span>\u2610</span>${heads.map((x) => `<span>${x}</span>`).join("")}</div>${rows.map((row) => `<div class="child-row"><span>\u2610</span>${row.map((x) => `<span>${x}</span>`).join("")}</div>`).join("")}</div>`;
}
function findRecord(kind, name) {
  const config = listConfigs[kind] || genericConfig(kind);
  const found = config == null ? void 0 : config.rows().find((x) => x.name === name);
  if (found) return found;
  return { name, title: "", applicant: "", customer_name: "", status: "Draft" };
}
function formDefinition(kind, row) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n;
  if (kind === "lead") return { display: row.lead_name || row.name, status: row.status || "Open", avatar: (row.lead_name || "\u65B0")[0], action: "\u7EBF\u7D22\u64CD\u4F5C", tabs: [tab("\u8BE6\u60C5", section("\u5BA2\u6237\u4FE1\u606F", [field("Full Name", row.lead_name || ""), field("Lead Owner", displayRecordValue(row.owner || "")), field("Job Title", row.job_title || ""), field("Status", row.status || "Draft", "select", true), field("Source", row.source || ""), field("Request Type", row.need || "")]) + section("Contact Info", [field("Email", row.email || ""), field("Mobile No", row.phone || ""), field("Phone", row.phone || "")]) + section("Organization", [field("Organization Name", row.organization || ""), field("Annual Revenue", (_a = row.annual_revenue) != null ? _a : ""), field("Territory", row.territory || "")]))] };
  if (kind === "credit-preloan-case") {
    const lead = state.leads.find((item) => item.name === row.lead || item.lead_name === row.customer_name && (!item.phone || item.phone === row.phone));
    const selected = state.products.find((item) => item.name === row.selected_product);
    const checks = ((_c = (_b = row.qualification_work_order) == null ? void 0 : _b.product) == null ? void 0 : _c.checks) || [];
    const checkRows = checks.length ? checks.map((item) => {
      var _a2, _b2;
      return [item.label, item.passed ? "\u901A\u8FC7" : "\u5F85\u6838\u9A8C", String((_a2 = item.actual) != null ? _a2 : "\u2014"), String((_b2 = item.requirement) != null ? _b2 : "\u2014")];
    }) : String(row.prequal_checks || "").split("\n").filter(Boolean).map((item) => [item.split("\uFF1A")[0], item.split("\uFF1A")[1] || "\u2014", "\u2014", "\u2014"]);
    const materialRows = (row.materials || []).map((item) => [item.material_name || item.material_code || "\u2014", item.submitted ? "\u5DF2\u63D0\u4EA4" : "\u5F85\u8865\u5145", item.attachment ? "\u5DF2\u5173\u8054" : "\u2014"]);
    const recommendationRows = (row.recommendations || []).map((item) => {
      var _a2;
      return [item.product_name || item.loan_product || "\u2014", (_a2 = item.match_score) != null ? _a2 : "\u2014", item.reference_amount == null ? "\u2014" : yuan(item.reference_amount), item.annual_rate == null ? "\u2014" : `${item.annual_rate}%`];
    });
    return { display: row.customer_name || row.name, status: row.prequal_result || "", avatar: (row.customer_name || "\u8D37")[0], action: "\u8D37\u524D\u64CD\u4F5C", progress: `\u5F53\u524D\u9636\u6BB5\uFF1A${row.stage || "\u5F85\u5904\u7406"}`, tabs: [
      tab("\u8BE6\u60C5", section("\u5F53\u524D\u5DE5\u4F5C\u5355", [field("\u5DE5\u4F5C\u5355\u7F16\u53F7", row.name), field("\u5F53\u524D\u9636\u6BB5", row.stage || "\u5F85\u5904\u7406"), field("\u8D44\u683C\u5DE5\u5355", ((_d = row.qualification_work_order) == null ? void 0 : _d.name) || "\u2014"), field("\u8D37\u6B3E\u7533\u8BF7", row.loan_application || "\u2014")])),
      tab("01 \u8425\u9500\u83B7\u5BA2", section("\u7EBF\u7D22\u8F6C\u5316", [field("\u8425\u9500\u7EBF\u7D22", (lead == null ? void 0 : lead.name) || "\u2014"), field("\u83B7\u5BA2\u6E20\u9053", (lead == null ? void 0 : lead.source) || "\u2014"), field("\u5BA2\u6237\u7ECF\u7406", displayRecordValue((lead == null ? void 0 : lead.owner) || "\u2014")), field("\u8EAB\u4EFD\u6838\u9A8C", row.identity_verified, "check"), field("\u8054\u7CFB\u65B9\u5F0F\u6838\u9A8C", row.mobile_verified, "check"), field("\u4FE1\u606F\u91C7\u96C6\u6388\u6743", row.information_consent, "check")])),
      tab("02 \u5BA2\u6237\u8D44\u6599\u4E0E\u8D37\u6B3E\u7533\u8BF7", section("\u5BA2\u6237\u4E0E\u7533\u8BF7\u8D44\u6599", [field("\u5BA2\u6237\u59D3\u540D", row.customer_name), field("\u8054\u7CFB\u65B9\u5F0F", row.phone), field("\u5BA2\u6237\u7C7B\u578B", row.customer_segment === "business" ? "\u7ECF\u8425\u5BA2\u6237" : "\u53D7\u85AA\u5BA2\u6237"), field("\u8D37\u6B3E\u7528\u9014", row.purpose), field("\u5E74\u6536\u5165", row.annual_income), field("\u6708\u56FA\u5B9A\u8D1F\u503A", row.monthly_debt), field("\u7533\u8BF7\u91D1\u989D", row.loan_amount), field("\u7533\u8BF7\u671F\u9650\uFF08\u6708\uFF09", row.repayment_periods), field("\u4FE1\u7528\u5386\u53F2\uFF08\u5E74\uFF09", row.credit_years)]) + `<section class="section-block"><h3 class="section-title">\u8BC1\u660E\u6750\u6599</h3>${childTable(["\u6750\u6599\u7C7B\u578B", "\u63D0\u4EA4\u72B6\u6001", "\u9644\u4EF6"], materialRows)}</section>`),
      tab("03 \u4EA7\u54C1\u63A8\u8350", section("\u4EA7\u54C1\u786E\u8BA4", [field("\u5BA2\u6237\u786E\u8BA4\u4EA7\u54C1", (selected == null ? void 0 : selected.product_name) || row.selected_product || "\u5F85\u9009\u62E9"), field("\u786E\u8BA4\u8BF4\u660E", row.product_confirmation_note || "", "textarea")]) + `<section class="section-block"><h3 class="section-title">\u63A8\u8350\u7ED3\u679C</h3>${childTable(["\u4EA7\u54C1", "\u5339\u914D\u5206", "\u53C2\u8003\u989D\u5EA6", "\u53C2\u8003\u5229\u7387"], recommendationRows)}</section>`),
      tab("04 \u8D44\u683C\u521D\u7B5B", section("\u521D\u7B5B\u7ED3\u679C", [field("\u8D44\u683C\u521D\u7B5B\u7ED3\u679C", row.prequal_result || "\u5F85\u8BC4\u4F30"), field("\u5F53\u524D\u507F\u503A\u6BD4\u4F8B", row.debt_ratio == null ? "\u2014" : `${row.debt_ratio}%`), field("\u98CE\u9669\u63D0\u793A", row.risk_notes || "", "textarea")]) + `<section class="section-block"><h3 class="section-title">\u6838\u9A8C\u660E\u7EC6</h3>${childTable(["\u9879\u76EE", "\u7ED3\u679C", "\u5B9E\u9645\u503C", "\u4EA7\u54C1\u8981\u6C42"], checkRows)}</section>`)
    ] };
  }
  if (kind === "loan-product") {
    const rule = state.productRules.find((item) => item.code === row.name);
    return { display: row.product_name || row.name, status: displayRecordValue(row.status || "Enabled"), avatar: "\u4EA7", action: "\u4EA7\u54C1\u4FE1\u606F", tabs: [tab("\u8BE6\u60C5", section("\u4EA7\u54C1\u57FA\u672C\u4FE1\u606F", [field("Product Name", row.product_name, "text", true), field("Company", displayRecordValue(row.company || "\u2014")), field("Status", row.status || "Enabled", "select"), field("Rate of Interest", row.annual_rate == null ? "\u2014" : `${row.annual_rate}%`), field("\u53C2\u4E0E\u4EA7\u54C1\u63A8\u8350", Boolean(rule), "check"), field("\u4EA7\u54C1\u7F16\u7801", row.name)]) + section("\u4EA7\u54C1\u63A8\u8350\u89C4\u5219", [field("\u9002\u7528\u5BA2\u6237\u7C7B\u578B", ((rule == null ? void 0 : rule.segments) || []).map((x) => x === "business" ? "\u7ECF\u8425\u5BA2\u6237" : "\u53D7\u85AA\u5BA2\u6237").join("\u3001") || "\u2014"), field("\u652F\u6301\u8D37\u6B3E\u7528\u9014", ((rule == null ? void 0 : rule.purposes) || []).join("\u3001") || "\u2014"), field("\u6700\u4F4E\u5E74\u6536\u5165", (_e = rule == null ? void 0 : rule.min_income) != null ? _e : "\u2014"), field("\u6700\u4F4E\u91D1\u989D", (_f = rule == null ? void 0 : rule.min_amount) != null ? _f : "\u2014"), field("\u6700\u9AD8\u91D1\u989D", (_g = rule == null ? void 0 : rule.max_amount) != null ? _g : "\u2014"), field("\u671F\u9650\u8303\u56F4", rule ? `${rule.min_months}-${rule.max_months} \u4E2A\u6708` : "\u2014")]))] };
  }
  if (kind === "loan-application") {
    const decision = state.decisions.find((item) => item.name === row.demo_decision || item.application === row.name);
    const product = state.products.find((item) => item.name === row.loan_product);
    return { display: row.name, status: displayRecordValue(row.status || "Open"), avatar: "\u7533", action: "\u7533\u8BF7\u64CD\u4F5C", progress: decision ? `\u8D37\u4E2D\u51B3\u7B56\uFF1A${displayRecordValue(decision.outcome || "\u5F85\u5904\u7406")}` : row.preloan_case ? "\u8D37\u524D\u8D44\u6599\u5DF2\u8F6C\u4EA4\uFF0C\u5F85\u8D37\u4E2D\u5904\u7406" : "\u5F85\u8865\u5145\u8D37\u524D\u8D44\u6599", tabs: [tab(
      "\u8BE6\u60C5",
      section("\u7533\u8BF7\u4FE1\u606F", [field("Applicant", row.applicant), field("Company", displayRecordValue(row.company || "\u2014")), field("Status", row.status, "select"), field("Loan Product", ((_h = state.products.find((item) => item.name === row.loan_product)) == null ? void 0 : _h.product_name) || row.loan_product || "\u5F85\u786E\u8BA4"), field("Loan Amount", row.loan_amount), field("Repayment Method", displayRecordValue(row.repayment_method || "\u2014"))]) + section("\u8D37\u524D\u8F6C\u4EA4\u5B57\u6BB5", [field("\u8D37\u524D\u5DE5\u4F5C\u5355", row.preloan_case || "\u672A\u5173\u8054"), field("\u63A8\u8350\u4EA7\u54C1", (product == null ? void 0 : product.product_name) || row.loan_product || "\u5F85\u786E\u8BA4"), field("\u8D44\u683C\u521D\u7B5B\u7ED3\u679C", row.prequal_result || "\u5F85\u6838\u9A8C"), field("\u5BA2\u6237\u7C7B\u578B", row.customer_segment === "business" ? "\u7ECF\u8425\u5BA2\u6237" : "\u53D7\u85AA\u5BA2\u6237"), field("\u8D37\u6B3E\u7528\u9014", row.purpose || "\u672A\u586B\u5199"), field("\u7533\u8BF7\u671F\u9650", row.repayment_periods ? `${row.repayment_periods} \u4E2A\u6708` : "\u5F85\u786E\u8BA4")]) + section("\u8D37\u4E2D\u5904\u7406", [field("Credit Decision", (decision == null ? void 0 : decision.name) || "\u5F85\u6267\u884C"), field("\u6A21\u578B\u8BC4\u5206", (_i = decision == null ? void 0 : decision.risk_score) != null ? _i : "\u7B49\u5F85\u8BC4\u5206"), field("\u5BA1\u6279\u7B56\u7565", displayRecordValue((decision == null ? void 0 : decision.outcome) || "\u5F85\u6267\u884C")), field("\u6388\u4FE1\u989D\u5EA6", (_j = decision == null ? void 0 : decision.suggested_limit) != null ? _j : "\u5F85\u786E\u8BA4"), field("\u53C2\u8003\u5229\u7387", (decision == null ? void 0 : decision.suggested_rate) ? `${decision.suggested_rate}%` : (product == null ? void 0 : product.annual_rate) ? `${product.annual_rate}%` : "\u5F85\u786E\u8BA4"), field("\u5904\u7406\u8BF4\u660E", (decision == null ? void 0 : decision.review_reason) || "\u7B49\u5F85\u6388\u4FE1\u4EBA\u5458\u786E\u8BA4\u65B9\u6848", "textarea")])
    )] };
  }
  if (kind === "credit-decision") {
    const application = state.applications.find((item) => item.name === row.application);
    const snapshot = state.snapshots.find((item) => item.name === row.snapshot);
    return { display: row.name, status: displayRecordValue(row.outcome || "REVIEW"), avatar: "\u51B3", action: "\u590D\u6838\u64CD\u4F5C", tabs: [tab("\u8BE6\u60C5", section("\u51B3\u7B56\u8F93\u5165", [field("Loan Application", row.application), field("Model", row.model_name || "\u5F85\u8BC4\u5206"), field("Snapshot Version", (snapshot == null ? void 0 : snapshot.version) || "\u2014"), field("Application Amount", (_k = application == null ? void 0 : application.loan_amount) != null ? _k : "\u2014"), field("Customer Segment", (application == null ? void 0 : application.customer_segment) === "business" ? "\u7ECF\u8425\u5BA2\u6237" : "\u53D7\u85AA\u5BA2\u6237"), field("Prequal Result", (application == null ? void 0 : application.prequal_result) || "\u5F85\u6838\u9A8C")]) + section("\u6A21\u578B\u4E0E\u7B56\u7565\u8F93\u51FA", [field("Risk Score", (_l = row.risk_score) != null ? _l : "\u2014"), field("Risk Grade", row.risk_grade || "\u2014"), field("Outcome", displayRecordValue(row.outcome || "\u5F85\u5904\u7406"), "select"), field("Suggested Limit", (_m = row.suggested_limit) != null ? _m : "\u2014"), field("Suggested Rate", row.suggested_rate == null ? "\u2014" : `${row.suggested_rate}%`), field("Review Reason", row.review_reason || "\u2014", "textarea")]))] };
  }
  if (kind === "loan") {
    const periods = Number(row.repayment_periods || 0), monthly = Number(row.monthly_repayment_amount || 0);
    return { display: row.name, status: displayRecordValue(row.status || "Sanctioned"), avatar: "\u8D37", action: "\u8D37\u6B3E\u64CD\u4F5C", tabs: [tab("\u8BE6\u60C5", section("\u8D37\u6B3E\u4FE1\u606F", [field("Applicant", row.applicant), field("Loan Application", row.loan_application), field("Loan Product", row.loan_product), field("Loan Amount", row.loan_amount), field("Rate of Interest", row.rate_of_interest + "%"), field("Status", displayRecordValue(row.status), "select")]) + section("\u653E\u6B3E\u4E0E\u8FD8\u6B3E", [field("Disbursed Amount", (_n = row.disbursed_amount) != null ? _n : 0), field("Total Payment", periods && monthly ? (periods * monthly).toFixed(2) : "\u2014"), field("Repayment Periods", periods || "\u2014"), field("Monthly Repayment Amount", monthly || "\u2014")]))] };
  }
  const generic = {
    "loan-repayment": ["\u8FD8\u6B3E\u767B\u8BB0", [field("Against Loan", row.against_loan), field("Applicant", row.applicant), field("Posting Date", row.posting_date), field("Amount Paid", row.amount_paid), field("Status", row.status, "select")]],
    "loan-interest-accrual": ["\u8D37\u6B3E\u5229\u606F\u8BA1\u63D0", [field("Loan", row.loan), field("Applicant", row.applicant), field("Posting Date", row.posting_date), field("Interest Amount", row.interest_amount), field("Status", row.status, "select")]],
    "loan-restructure": ["\u8D37\u6B3E\u91CD\u7EC4", [field("Loan", row.loan), field("Applicant", row.applicant), field("Reason", row.reason, "textarea"), field("Status", row.status, "select"), field("New Tenure", row.new_tenure == null ? "\u2014" : `${row.new_tenure} \u4E2A\u6708`)]],
    "loan-write-off": ["\u8D37\u6B3E\u6838\u9500", [field("Loan", row.loan), field("Applicant", row.applicant), field("Write Off Amount", row.write_off_amount), field("Status", row.status, "select"), field("Reason", row.reason || "\u2014", "textarea")]]
  }[kind] || [kind, []];
  if (generic[1].length) return { display: row.name, status: row.status || "Draft", avatar: "\u5355", action: "\u5355\u636E\u64CD\u4F5C", tabs: [tab("\u8BE6\u60C5", section(generic[0], generic[1]))] };
  const label = uiLabel(labelFromRoute(kind));
  const templates = {
    item: [["\u7269\u6599\u540D\u79F0", "title"], ["\u7269\u6599\u7EC4", "item_group"], ["\u9ED8\u8BA4\u5355\u4F4D", "stock_uom"], ["\u72B6\u6001", "status", "select"], ["\u7269\u6599\u8BF4\u660E", "description", "textarea"]],
    warehouse: [["\u4ED3\u5E93\u540D\u79F0", "title"], ["\u4ED3\u5E93\u7C7B\u578B", "warehouse_type"], ["\u6240\u5C5E\u673A\u6784", "company"], ["\u72B6\u6001", "status", "select"], ["\u8BF4\u660E", "description", "textarea"]],
    "stock-entry": [["\u4E1A\u52A1\u6458\u8981", "title"], ["\u51FA\u5165\u5E93\u7C7B\u578B", "entry_type"], ["\u8FC7\u8D26\u65E5\u671F", "posting_date"], ["\u6765\u6E90\u4ED3\u5E93", "from_warehouse"], ["\u76EE\u6807\u4ED3\u5E93", "to_warehouse"], ["\u72B6\u6001", "status", "select"], ["\u5907\u6CE8", "description", "textarea"]],
    "purchase-order": [["\u91C7\u8D2D\u4E3B\u9898", "title"], ["\u4F9B\u5E94\u5546", "supplier"], ["\u8BA2\u5355\u65E5\u671F", "transaction_date"], ["\u8BA1\u5212\u6536\u8D27\u65E5\u671F", "schedule_date"], ["\u8BA2\u5355\u91D1\u989D", "total"], ["\u72B6\u6001", "status", "select"], ["\u5907\u6CE8", "description", "textarea"]],
    "sales-order": [["\u9500\u552E\u4E3B\u9898", "title"], ["\u5BA2\u6237", "customer"], ["\u8BA2\u5355\u65E5\u671F", "transaction_date"], ["\u8BA1\u5212\u4EA4\u8D27\u65E5\u671F", "delivery_date"], ["\u8BA2\u5355\u91D1\u989D", "total"], ["\u72B6\u6001", "status", "select"], ["\u5907\u6CE8", "description", "textarea"]],
    customer: [["\u5BA2\u6237\u540D\u79F0", "title"], ["\u5BA2\u6237\u5206\u7EC4", "customer_group"], ["\u8054\u7CFB\u7535\u8BDD", "phone"], ["\u7535\u5B50\u90AE\u7BB1", "email"], ["\u72B6\u6001", "status", "select"], ["\u5907\u6CE8", "description", "textarea"]],
    supplier: [["\u4F9B\u5E94\u5546\u540D\u79F0", "title"], ["\u4F9B\u5E94\u5546\u5206\u7EC4", "supplier_group"], ["\u8054\u7CFB\u7535\u8BDD", "phone"], ["\u7535\u5B50\u90AE\u7BB1", "email"], ["\u72B6\u6001", "status", "select"], ["\u5907\u6CE8", "description", "textarea"]]
  };
  const specs = templates[kind] || [["\u540D\u79F0", "title"], ["\u72B6\u6001", "status", "select"], ["\u6240\u5C5E\u673A\u6784", "company"], ["\u8D1F\u8D23\u4EBA", "owner"], ["\u8BF4\u660E", "description", "textarea"]];
  return { display: row.name, status: row.status || "Draft", avatar: label[0] || "\u5355", action: "\u8BB0\u5F55\u64CD\u4F5C", tabs: [tab("\u8BE6\u60C5", section(`${label}\u4FE1\u606F`, [field("\u7F16\u53F7", row.name, "text", true, "name"), ...specs.map(([caption, key, type]) => field(caption, key === "status" ? row[key] || "Draft" : row[key] || "", type || "text", key === "title", key))]))] };
}
function standardFormShell(page) {
  return window.demoUI ? window.demoUI.form(page) : '<div class="workspace">正在载入详情组件…</div>';
}
function formPage(kind, name) {
  const row = findRecord(kind, name);
  const definition = formDefinition(kind, row);
  return { kind: "form", title: definition.display, route: kind, name, row, definition };
}
function mountBlocks() {
  document.querySelectorAll("[data-block]").forEach((host) => {
    const spec = window.V2_BLOCKS[host.dataset.block];
    if (!spec) {
      host.textContent = "\u9875\u9762\u5757\u672A\u627E\u5230";
      return;
    }
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${spec.style || ""}</style><style>${window.UNIFIED_BLOCK_THEME || ""}</style>${spec.html || ""}`;
    if (host.dataset.block === "\u4FE1\u8D37AI\u8D37\u524D\u6D41\u7A0B") {
      root.innerHTML = root.innerHTML.replaceAll("AI \u4EA7\u54C1\u63A8\u8350", "\u4EA7\u54C1\u63A8\u8350");
      root.querySelectorAll("a").forEach((a) => {
        const href = a.getAttribute("href") || "";
        if (href.includes("/lead/")) a.href = "/app/preloan-lead";
        if (href.includes("/credit-preloan-case/")) a.href = "/app/preloan-application";
        if (href.includes("/loan-application/")) a.href = "/app/preloan-complete";
      });
    }
    if (spec.script) {
      try {
        new Function("root_element", "frappe", spec.script)(root, window.frappe);
      } catch (error) {
        console.error(host.dataset.block, error);
        toast("\u9875\u9762\u4EA4\u4E92\u521D\u59CB\u5316\u5931\u8D25");
      }
    }
  });
}
function resolvePage(path) {
  if (pages[path]) return pages[path]();
  const routePattern = "lead|credit-preloan-case|loan-product|loan-application|credit-decision|loan|loan-repayment|loan-interest-accrual|loan-restructure|loan-write-off";
  let match = path.match(new RegExp(`^/app/(${routePattern})/view/list$`));
  if (match) return listPage(match[1]);
  match = path.match(new RegExp(`^/app/(${routePattern})/([^/]+)$`));
  if (match) return formPage(match[1], decodeURIComponent(match[2]));
  match = path.match(/^\/app\/([^/]+)\/view\/list$/);
  if (match) return listPage(match[1]);
  match = path.match(/^\/app\/([^/]+)\/([^/]+)$/);
  if (match) return formPage(match[1], decodeURIComponent(match[2]));
  match = path.match(/^\/app\/([^/]+)$/);
  if (match) return listPage(match[1]);
  return { title: "\u4FE1\u8D37\u603B\u89C8", heading: "\u4FE1\u8D37\u603B\u89C8", html: blockMount("\u4FE1\u8D37\u5168\u6D41\u7A0B\u6A21\u5757") };
}
function parentWorkspace(route) {
  if (moduleWorkspaces[route]) return route;
  for (const [key, data] of Object.entries(moduleWorkspaces)) {
    if (data.shortcuts.some(([name]) => routeFromLabel(name) === route)) return key;
    if (Object.values(data.groups).some((items) => items.some((name) => routeFromLabel(name) === route))) return key;
  }
  return "home";
}
function navigationDrawer(page) {
  var _a;
  const parent = parentWorkspace(page.route), label = page.route ? uiLabel(labelFromRoute(page.route)) : page.title;
  const context = page.kind === "form" ? `<a class="nav-context-link" href="/app/${page.route}/view/list">\u8FD4\u56DE${escapeHtml(label)}\u5217\u8868</a>` : "";
  return `<div class="nav-backdrop" hidden></div><aside class="nav-drawer" role="dialog" aria-modal="true" aria-label="\u9875\u9762\u76EE\u5F55" hidden><div class="nav-drawer-head"><strong>\u9875\u9762\u76EE\u5F55</strong><button type="button" class="nav-menu-close" aria-label="\u5173\u95ED\u76EE\u5F55">\xD7</button></div><div class="nav-drawer-current"><small>\u5F53\u524D\u4F4D\u7F6E</small><span>${escapeHtml(page.title)}</span>${context}<a class="nav-context-link" href="/app/${parent}">\u8FD4\u56DE${escapeHtml(((_a = navItems.find(([, key]) => key === parent)) == null ? void 0 : _a[0]) || "\u603B\u89C8")}\u5DE5\u4F5C\u533A</a></div><nav class="nav-drawer-links" aria-label="\u5DE5\u4F5C\u533A\u76EE\u5F55">${navItems.map(([name, route]) => `<a href="/app/${route}" ${route === parent ? 'aria-current="page"' : ""}>${icon}<span>${name}</span></a>`).join("")}</nav></aside>`;
}
function setNavigationDrawer(open) {
  var _a;
  const drawer = document.querySelector(".nav-drawer"), backdrop = document.querySelector(".nav-backdrop"), trigger = document.querySelector(".nav-menu-trigger");
  if (!drawer || !backdrop) return;
  drawer.hidden = !open;
  backdrop.hidden = !open;
  trigger == null ? void 0 : trigger.setAttribute("aria-expanded", String(open));
  if (open) (_a = drawer.querySelector(".nav-menu-close")) == null ? void 0 : _a.focus();
  else trigger == null ? void 0 : trigger.focus();
}
let refreshingHome = false;
async function refreshHomeState() {
  if (refreshingHome) return;
  refreshingHome = true;
  try {
    const response = await fetch(window.__API__("/api/state"), { cache: "no-store" });
    if (!response.ok) throw new Error("\u65E0\u6CD5\u8BFB\u53D6\u5F53\u524D\u4E1A\u52A1\u6570\u636E");
    const envelope = await response.json();
    if (envelope.state) {
      persistedKeys.forEach((key) => {
        if (Array.isArray(envelope.state[key])) state[key] = clone(envelope.state[key]);
      });
      if ((window.__PATH__ ? window.__PATH__() : location.pathname) === "/app/home") render();
    }
  } catch (error) {
    console.warn("home data refresh unavailable", error);
  } finally {
    refreshingHome = false;
  }
}
function render() {
  var _a;
  var __splash = document.getElementById("boot-splash");
  if (__splash && __splash.parentNode) __splash.parentNode.removeChild(__splash);
  const page = resolvePage(window.__PATH__ ? window.__PATH__() : decodeURI(location.pathname));
  document.title = page.title;
  if (page.kind === "list") document.querySelector("#app").innerHTML = standardListShell(page);
  else if (page.kind === "form") document.querySelector("#app").innerHTML = standardFormShell(page);
  else {
    document.querySelector("#app").innerHTML = shell(page.title, `<h1 class="workspace-heading">${page.heading}</h1>${page.html}`);
    mountBlocks();
  }
  document.querySelector("#app").insertAdjacentHTML("beforeend", navigationDrawer(page));
  const currentPath = window.__PATH__ ? window.__PATH__() : decodeURI(location.pathname);
  const currentRoute = currentPath.split("/")[2] || "home";
  let activeRoute = parentWorkspace(page.route || currentRoute);
  if (activeRoute === "home" && /(?:preloan|midloan|postloan|credit-ai|credit-application|credit-decision|credit-risk|credit-policy|credit-facility|product-recommendation|repayment|overdue|collection|loan-closure|hscredit|contract|approval|disbursement|^ai-)/.test(currentRoute)) activeRoute = "loans";
  document.querySelectorAll(".sidebar-item[data-nav-route]").forEach(link => {
    const active = link.dataset.navRoute === activeRoute;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  (_a = window.demoAssistant) == null ? void 0 : _a.syncRoute();
  if (window.demoUI) window.demoUI.afterRender(page);
  if (page.kind === "list") restoreListPreferences(page.route);
  if (window.demoDataError) document.querySelector("#app").insertAdjacentHTML("afterbegin", '<div class="du-error" role="alert">'+escapeHtml(window.demoDataError)+' <button data-du="refresh">重新读取</button></div>');
}
function readOperationalForm(doc) {
  document.querySelectorAll("[data-product-field]").forEach((input) => {
    const numeric = input.type === "number";
    doc[input.dataset.productField] = numeric ? Number(input.value || 0) : input.value;
  });
  const consent = document.querySelector("#op-consent");
  if (consent) doc.information_consent = consent.checked ? 1 : 0;
  return doc;
}
document.addEventListener("change", async (event) => {
  var _a;
  if (event.target.id === "op-case-select") {
    operationalCaseName = event.target.value;
    render();
    return;
  }
  if (event.target.id === "op-file") {
    const file = (_a = event.target.files) == null ? void 0 : _a[0];
    if (!file) return;
    const doc = readOperationalForm(operationalCase());
    doc.uploaded_file = { name: file.name, size: file.size, type: file.type, last_modified: file.lastModified };
    try {
      if (/\.(txt|csv|json)$/i.test(file.name)) {
        const raw = await file.text();
        doc.ocr_preview = raw.slice(0, 4e3);
        doc.extracted_fields = parseCustomerText(raw, file.name);
        Object.assign(doc, doc.extracted_fields);
        doc.file_applied_at = (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false });
        doc.operational_errors = validateProductCustomer(doc);
        toast(`\u5DF2\u8BFB\u53D6 ${file.name}\uFF0C${Object.keys(doc.extracted_fields).length} \u4E2A\u5B57\u6BB5\u5DF2\u81EA\u52A8\u5199\u5165`);
      } else {
        doc.ocr_preview = `\u5DF2\u767B\u8BB0\u771F\u5B9E\u6587\u4EF6\uFF1A${file.name}
\u6587\u4EF6\u7C7B\u578B\uFF1A${file.type || "\u672A\u77E5"}
\u6587\u4EF6\u5927\u5C0F\uFF1A${file.size} bytes

\u5F53\u524D\u8F7B\u91CF\u6837\u672C\u53EA\u5728\u6D4F\u89C8\u5668\u672C\u5730\u89E3\u6790 TXT\u3001CSV\u3001JSON\uFF1BPDF/\u56FE\u7247\u5DF2\u8FDB\u5165\u4EBA\u5DE5\u6838\u5BF9\u961F\u5217\uFF0C\u53EF\u7EE7\u7EED\u586B\u5199\u8868\u5355\u5E76\u8FD0\u884C\u89C4\u5219\u3002`;
        doc.extracted_fields = {};
        toast("\u6587\u4EF6\u5DF2\u767B\u8BB0\uFF0C\u5F53\u524D\u683C\u5F0F\u9700\u8981 OCR \u670D\u52A1\u6216\u4EBA\u5DE5\u6838\u5BF9");
      }
    } catch (error) {
      doc.ocr_preview = `\u8BFB\u53D6\u5931\u8D25\uFF1A${error.message}`;
      doc.extracted_fields = {};
      toast("\u6587\u4EF6\u8BFB\u53D6\u5931\u8D25");
    }
    await persistState();
    render();
    return;
  }
});
document.addEventListener("click", (event) => {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y;
  if ((_b = (_a = event.target).closest) == null ? void 0 : _b.call(_a, ".nav-menu-trigger")) {
    setNavigationDrawer(true);
    return;
  }
  if ((_d = (_c = event.target).closest) == null ? void 0 : _d.call(_c, ".nav-menu-close,.nav-backdrop")) {
    setNavigationDrawer(false);
    return;
  }
  const productStep = (_f = (_e = event.target).closest) == null ? void 0 : _f.call(_e, "[data-product-step]");
  if (productStep && !productStep.disabled) {
    if (operationalActiveStep === 1) readOperationalForm(operationalCase());
    operationalActiveStep = Math.max(1, Math.min(3, Number(productStep.dataset.productStep) || 1));
    render();
    return;
  }
  const productAction = (_h = (_g = event.target).closest) == null ? void 0 : _h.call(_g, "[data-product-action]");
  if (productAction) {
    const action = productAction.dataset.productAction, doc = operationalCase();
    if (action === "new-case") {
      const next = state.cases.length + 1, name = `PRELOAN-2026-${String(next).padStart(5, "0")}`;
      state.cases.push({ name, customer_name: "", phone: "", stage: "\u5BA2\u6237\u8D44\u6599\u4E0E\u8D37\u6B3E\u7533\u8BF7", customer_segment: "salaried", purpose: "\u6D88\u8D39", annual_income: 0, monthly_debt: 0, work_years: 0, credit_years: 0, prior_default: 0, loan_amount: 0, repayment_periods: 12, identity_verified: 0, mobile_verified: 0, information_consent: 0, risk_disclosure_acknowledged: 0, selected_product: "", recommendations: [], materials: [] });
      operationalCaseName = name;
      persistState().then(() => {
        render();
        toast("\u5DF2\u521B\u5EFA\u7A7A\u767D\u5BA2\u6237\u6848\u4F8B");
      });
      return;
    }
    if (action === "reset-case") {
      const original = initialDemoState.cases.find((x) => x.name === doc.name);
      const index = state.cases.findIndex((x) => x.name === doc.name);
      state.cases[index] = original ? clone(original) : { ...doc, customer_name: "", phone: "", stage: "\u5BA2\u6237\u8D44\u6599\u4E0E\u8D37\u6B3E\u7533\u8BF7", annual_income: 0, monthly_debt: 0, work_years: 0, credit_years: 0, prior_default: 0, loan_amount: 0, repayment_periods: 12, selected_product: "", operational_results: [], operational_selected_product: "", operational_confirmed_at: "" };
      state.recommendationRuns = state.recommendationRuns.filter((x) => x.case_name !== doc.name);
      persistState().then(() => {
        render();
        toast("\u5F53\u524D\u6848\u4F8B\u5DF2\u6062\u590D");
      });
      return;
    }
    if (action === "save") {
      readOperationalForm(doc);
      doc.operational_errors = validateProductCustomer(doc);
      if (!doc.operational_errors.length) {
        doc.profile_saved_at = (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false });
        operationalActiveStep = 2;
      }
      persistState().then(() => {
        render();
        toast(doc.operational_errors.length ? "\u8D44\u6599\u5B58\u5728\u5FC5\u586B\u6216\u6388\u6743\u95EE\u9898" : "\u8D44\u6599\u6838\u5BF9\u5B8C\u6210\uFF0C\u5DF2\u8FDB\u5165\u4EA7\u54C1\u63A8\u8350");
      });
      return;
    }
    if (action === "apply-file") {
      Object.assign(doc, doc.extracted_fields || {});
      doc.operational_errors = validateProductCustomer(doc);
      doc.file_applied_at = (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false });
      persistState().then(() => {
        render();
        toast("\u6587\u4EF6\u8BC6\u522B\u5B57\u6BB5\u5DF2\u5E94\u7528\uFF0C\u8BF7\u6838\u5BF9\u540E\u4FDD\u5B58");
      });
      return;
    }
    if (action === "run") {
      readOperationalForm(doc);
      const errors = validateProductCustomer(doc);
      doc.operational_errors = errors;
      if (errors.length) {
        persistState().then(() => {
          render();
          toast(`\u65E0\u6CD5\u8FD0\u884C\uFF1A${errors[0]}`);
        });
        return;
      }
      const results = evaluateProductRules(doc);
      doc.operational_results = results;
      doc.operational_selected_product = "";
      doc.selected_product = "";
      doc.operational_confirmed_at = "";
      doc.stage = "AI \u4EA7\u54C1\u63A8\u8350";
      const run = { name: `RECOMMEND-${Date.now()}`, case_name: doc.name, run_at: (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false }), input: { segment: doc.customer_segment, purpose: doc.purpose, annual_income: doc.annual_income, monthly_debt: doc.monthly_debt, loan_amount: doc.loan_amount, repayment_periods: doc.repayment_periods }, candidate_count: results.filter((x) => x.passed).length, excluded_count: results.filter((x) => !x.passed).length, status: "Completed" };
      state.recommendationRuns.push(run);
      persistState().then(() => {
        render();
        toast(`\u89C4\u5219\u6267\u884C\u5B8C\u6210\uFF1A${run.candidate_count} \u4E2A\u5019\u9009\uFF0C${run.excluded_count} \u4E2A\u6392\u9664`);
      });
      return;
    }
    if (action === "choose") {
      const code = productAction.dataset.code, result = (doc.operational_results || []).find((x) => x.code === code);
      if (!(result == null ? void 0 : result.passed)) {
        toast("\u8BE5\u4EA7\u54C1\u672A\u901A\u8FC7\u89C4\u5219\uFF0C\u4E0D\u80FD\u9009\u62E9");
        return;
      }
      doc.operational_selected_product = code;
      persistState().then(() => {
        render();
        toast(`\u5DF2\u9009\u62E9 ${result.name}`);
      });
      return;
    }
    if (action === "confirm") {
      const code = doc.operational_selected_product, result = (doc.operational_results || []).find((x) => x.code === code);
      if (!(result == null ? void 0 : result.passed)) {
        toast("\u8BF7\u5148\u9009\u62E9\u901A\u8FC7\u89C4\u5219\u7684\u5019\u9009\u4EA7\u54C1");
        return;
      }
      doc.selected_product = code;
      doc.product_confirmation_note = ((_i = document.querySelector("#op-confirm-note")) == null ? void 0 : _i.value) || "";
      doc.stage = "AI \u8D44\u683C\u521D\u7B5B";
      doc.operational_confirmed_at = (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false });
      doc.qualification_work_order = { name: `QUAL-${doc.name.replace("PRELOAN-", "")}`, preloan_case: doc.name, customer_name: doc.customer_name, selected_product: code, product_name: result.name, loan_amount: doc.loan_amount, repayment_periods: doc.repayment_periods, status: "Ready", created_at: doc.operational_confirmed_at };
      doc.recommendations = (doc.operational_results || []).filter((x) => x.passed).map((x) => ({ loan_product: x.code, product_name: x.name, match_score: x.score, reference_amount: x.reference_amount, annual_rate: x.rate, selected: x.code === code, reasons: x.checks.filter((c) => c.pass).map((c) => c.label + "\u901A\u8FC7").join("\uFF1B") }));
      const app = state.applications.find((x) => x.preloan_case === doc.name);
      if (app) {
        app.loan_product = code;
        app.loan_amount = doc.loan_amount;
        app.repayment_periods = doc.repayment_periods;
        app.purpose = doc.purpose;
        app.qualification_work_order = doc.qualification_work_order.name;
      }
      const run = state.recommendationRuns.filter((x) => x.case_name === doc.name).at(-1);
      if (run) {
        run.status = "Confirmed";
        run.selected_product = code;
        run.qualification_work_order = doc.qualification_work_order.name;
      }
      operationalActiveStep = 3;
      persistState().then(() => {
        render();
        toast("\u8D44\u683C\u5DE5\u5355\u5DF2\u751F\u6210\uFF0C\u4E1A\u52A1\u6570\u636E\u540C\u6B65\u5B8C\u6210");
      });
      return;
    }
  }
  const tabButton = (_k = (_j = event.target).closest) == null ? void 0 : _k.call(_j, ".form-tab");
  if (tabButton) {
    const index = tabButton.dataset.tab;
    document.querySelectorAll(".form-tab").forEach((x) => x.classList.toggle("active", x.dataset.tab === index));
    document.querySelectorAll(".tab-pane").forEach((x) => x.classList.toggle("active", x.dataset.pane === index));
    return;
  }
  const outcome = (_m = (_l = event.target).closest) == null ? void 0 : _m.call(_l, "[data-outcome]");
  if (outcome) {
    state.decisions[0].outcome = outcome.dataset.outcome;
    state.policyRuns[0].result = { REJECTED: "\u62D2\u7EDD", REVIEW: "\u4EBA\u5DE5\u590D\u6838", APPROVED: "\u901A\u8FC7" }[outcome.dataset.outcome];
    persistState().then(() => {
      render();
      toast("\u51B3\u7B56\u8DEF\u5F84\u5DF2\u9009\u62E9");
    });
    return;
  }
  if ((_o = (_n = event.target).closest) == null ? void 0 : _o.call(_n, ".post-reset")) {
    persistedKeys.forEach((key) => state[key] = clone(initialDemoState[key] || []));
    persistState().then(() => {
      render();
      toast("\u6F14\u793A\u6570\u636E\u5DF2\u6062\u590D\u5230\u521D\u59CB\u72B6\u6001");
    });
    return;
  }
  const scenario = (_q = (_p = event.target).closest) == null ? void 0 : _q.call(_p, "[data-postloan-scenario]");
  if (scenario) {
    const overdue = scenario.dataset.postloanScenario === "OVERDUE", item = state.postloanCases[0], assessment = state.overdueAssessments[0], strategy = state.collectionStrategies[0];
    Object.assign(item, overdue ? { scenario: "OVERDUE", days_past_due: 18, overdue_principal: 3333.33, overdue_interest: 566.67, overdue_level: "M1", route: "AI \u50AC\u6536\u7B56\u7565", risk_status: "\u903E\u671F\u5173\u6CE8" } : { scenario: "NORMAL", days_past_due: 0, overdue_principal: 0, overdue_interest: 0, overdue_level: "\u6B63\u5E38", route: "\u6B63\u5E38\u8D37\u540E\u7BA1\u7406", risk_status: "\u6B63\u5E38\u5173\u6CE8" });
    Object.assign(assessment, { assessed_at: (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false }), is_overdue: overdue ? 1 : 0, days_past_due: item.days_past_due, overdue_amount: item.overdue_principal + item.overdue_interest, overdue_level: item.overdue_level, route: item.route });
    Object.assign(strategy, overdue ? { days_past_due: 18, level: "M1 \u6E29\u548C\u50AC\u6536", channel: "\u77ED\u4FE1 + \u4EBA\u5DE5\u7535\u8BDD", frequency: "\u6BCF 3 \u5929\u8DDF\u8FDB\u4E00\u6B21", next_action: "\u786E\u8BA4\u8FD8\u6B3E\u610F\u613F\u5E76\u767B\u8BB0\u627F\u8BFA\u65E5\u671F", status: "Active" } : { days_past_due: 0, level: "\u672A\u89E6\u53D1", channel: "\u2014", frequency: "\u2014", next_action: "\u5F53\u524D\u65E0\u50AC\u6536\u4EFB\u52A1", status: "Standby" });
    persistState().then(() => {
      render();
      toast(overdue ? "\u5DF2\u5207\u6362\u5230\u903E\u671F\u6F14\u793A\u5206\u652F" : "\u5DF2\u5207\u6362\u5230\u6B63\u5E38\u8D37\u540E\u5206\u652F");
    });
    return;
  }
  const postRun = (_s = (_r = event.target).closest) == null ? void 0 : _s.call(_r, ".postloan-run");
  if (postRun && !postRun.disabled) {
    const index = Number(postRun.dataset.postloanIndex);
    postRun.disabled = true;
    postRun.classList.add("running");
    postRun.textContent = "\u6B63\u5728\u6267\u884C\u2026";
    setTimeout(async () => {
      var _a2, _b2;
      const item = state.postloanCases[0], value = (id) => {
        var _a3;
        return (_a3 = document.querySelector(`#${id}`)) == null ? void 0 : _a3.value;
      }, number = (id) => Number(value(id) || 0);
      let message = "\u8D37\u540E\u8282\u70B9\u6267\u884C\u5B8C\u6210";
      if (index === 0) {
        const period = Number(value("pl-period")), schedule = state.repaymentSchedules.find((x) => x.period === period), amount = number("pl-payment-amount"), date = value("pl-payment-date");
        if (schedule) {
          schedule.status = amount >= schedule.total ? "Paid" : "Partly Paid";
          const paidPrincipal = Math.min(schedule.principal, amount);
          item.outstanding_principal = Math.max(0, item.outstanding_principal - paidPrincipal);
          item.last_payment_date = date;
          item.next_due_date = (state.repaymentSchedules.find((x) => x.status !== "Paid") || schedule).due_date;
          state.repayments.unshift({ name: `LRP-2026-${String(state.repayments.length + 1).padStart(5, "0")}`, against_loan: item.loan, applicant: item.applicant, amount_paid: amount, posting_date: date, channel: value("pl-payment-channel"), reference_no: value("pl-payment-ref"), note: value("pl-payment-note"), period, status: "Submitted" });
          message = `\u7B2C ${period} \u671F\u8FD8\u6B3E\u5DF2\u767B\u8BB0\u5E76\u66F4\u65B0\u4F59\u989D`;
        }
      }
      if (index === 1) {
        const due = /* @__PURE__ */ new Date(value("pl-due-date") + "T00:00:00"), assess = /* @__PURE__ */ new Date(value("pl-assess-date") + "T00:00:00"), grace = number("pl-grace-days"), dueAmount = number("pl-due-amount"), received = number("pl-received-amount"), shortfall = Math.max(0, dueAmount - received), calendarDays = Math.max(0, Math.floor((assess - due) / 864e5)), dpd = shortfall > 0 ? Math.max(0, calendarDays - grace) : 0, overdue = dpd > 0, level = !overdue ? "\u6B63\u5E38" : dpd <= 7 ? "M0" : dpd <= 30 ? "M1" : dpd <= 60 ? "M2" : "M3+";
        Object.assign(item, { scenario: overdue ? "OVERDUE" : "NORMAL", days_past_due: dpd, overdue_principal: Math.min(shortfall, state.repaymentSchedules[0].principal), overdue_interest: Math.max(0, shortfall - state.repaymentSchedules[0].principal), overdue_level: level, route: overdue ? "AI \u50AC\u6536\u7B56\u7565" : "\u6B63\u5E38\u8D37\u540E\u7BA1\u7406", risk_status: overdue ? "\u903E\u671F\u5173\u6CE8" : "\u6B63\u5E38\u5173\u6CE8" });
        Object.assign(state.overdueAssessments[0], { assessed_at: value("pl-assess-date"), is_overdue: overdue ? 1 : 0, days_past_due: dpd, overdue_amount: shortfall, overdue_level: level, route: item.route, status: "Completed" });
        message = `\u5206\u6D41\u5B8C\u6210\uFF1A${item.route}\uFF08DPD ${dpd}\uFF09`;
      }
      if (index === 2) {
        const checks = [...document.querySelectorAll("[data-review-check]")];
        item.normal_review = { completed: checks.filter((x) => x.checked).map((x) => x.dataset.reviewCheck), contact_result: value("pl-review-contact"), next_review_date: value("pl-next-review"), note: value("pl-review-note"), completed_at: (/* @__PURE__ */ new Date()).toISOString() };
        item.contact_status = value("pl-review-contact");
        item.risk_status = ((_a2 = checks.find((x) => x.dataset.reviewCheck === "risk_monitor")) == null ? void 0 : _a2.checked) ? "\u9700\u6301\u7EED\u5173\u6CE8" : "\u672C\u671F\u68C0\u67E5\u5B8C\u6210";
        message = `\u672C\u671F\u8D37\u540E\u68C0\u67E5\u5DF2\u4FDD\u5B58\uFF08${item.normal_review.completed.length}/4 \u9879\uFF09`;
      }
      if (index === 3) {
        const dpd = number("pl-strategy-dpd"), amount = number("pl-strategy-amount"), ability = value("pl-strategy-ability"), willingness = value("pl-strategy-willingness"), contact = value("pl-strategy-contact"), owner = value("pl-strategy-owner"), level = dpd <= 7 ? "M0 \u63D0\u9192" : dpd <= 30 ? "M1 \u6E29\u548C\u50AC\u6536" : dpd <= 60 ? "M2 \u5F3A\u5316\u50AC\u6536" : "M3+ \u4E13\u9879\u5904\u7F6E", channel = contact === "\u8054\u7CFB\u65B9\u5F0F\u5931\u6548" ? "\u5730\u5740\u6838\u9A8C + \u4EBA\u5DE5\u5916\u8BBF" : dpd <= 7 ? "\u77ED\u4FE1 + App \u6D88\u606F" : "\u4EBA\u5DE5\u7535\u8BDD + \u77ED\u4FE1", frequency = dpd <= 7 ? "\u5230\u671F\u540E\u63D0\u9192 1 \u6B21" : dpd <= 30 ? "\u6BCF 3 \u5929\u8DDF\u8FDB\u4E00\u6B21" : dpd <= 60 ? "\u6BCF 2 \u5929\u8DDF\u8FDB\u4E00\u6B21" : "\u6BCF\u65E5\u8DDF\u8FDB\u5E76\u5468\u5EA6\u590D\u76D8", next = willingness === "\u62D2\u7EDD\u6C9F\u901A" ? "\u5347\u7EA7\u4EBA\u5DE5\u4E13\u9879\u5904\u7F6E" : ability === "\u660E\u663E\u4E0D\u8DB3" ? "\u542F\u52A8\u56F0\u96BE\u8BC4\u4F30\u4E0E\u91CD\u7EC4\u9884\u5BA1" : "\u786E\u8BA4\u8FD8\u6B3E\u627F\u8BFA\u65E5\u671F";
        Object.assign(item, { scenario: "OVERDUE", days_past_due: dpd, overdue_level: level.split(" ")[0], route: "AI \u50AC\u6536\u7B56\u7565", contact_status: contact });
        Object.assign(state.overdueAssessments[0], { is_overdue: 1, days_past_due: dpd, overdue_amount: amount, overdue_level: item.overdue_level, route: item.route });
        Object.assign(state.collectionStrategies[0], { days_past_due: dpd, level, channel, frequency, next_action: next, owner, ability, willingness, status: "Active" });
        message = `\u5DF2\u751F\u6210 ${level} \u7B56\u7565`;
      }
      if (index === 4) {
        Object.assign(state.complianceScripts[0], { channel: value("pl-script-channel"), scene: value("pl-script-scene"), opening: value("pl-script-opening"), key_message: value("pl-script-message"), contact_result: value("pl-contact-result"), promise_date: value("pl-promise-date"), contacted_at: (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false }), status: "Logged" });
        message = "\u5408\u89C4\u8BDD\u672F\u4E0E\u672C\u6B21\u8054\u7CFB\u7ED3\u679C\u5DF2\u7559\u75D5";
      }
      if (index === 5) {
        const choice = ((_b2 = document.querySelector('input[name="disposal"]:checked')) == null ? void 0 : _b2.value) || "\u6301\u7EED\u50AC\u6536\u5E76\u89C2\u5BDF\u5C65\u7EA6";
        Object.assign(state.disposalRecommendations[0], { ability: value("pl-disposal-ability"), willingness: value("pl-disposal-willingness"), estimated_recovery: number("pl-recovery-amount"), recommendation: choice, manual_note: value("pl-disposal-note"), reviewed_at: (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false }), status: "Generated" });
        message = `\u5904\u7F6E\u8DEF\u5F84\u5DF2\u9009\u62E9\uFF1A${choice}`;
      }
      if (index === 6) {
        const principal = number("pl-close-principal"), interest = number("pl-close-interest"), fee = number("pl-close-fee"), paid = number("pl-close-paid"), tasksClosed = value("pl-close-collection") === "\u5168\u90E8\u5173\u95ED", enough = paid >= principal + interest + fee;
        if (enough && tasksClosed) {
          item.outstanding_principal = 0;
          state.loans[0].status = "Closed";
          Object.assign(state.loanClosures[0], { principal_cleared: 1, interest_cleared: 1, fees_cleared: 1, collection_closed: 1, closure_date: value("pl-close-date"), paid_amount: paid, certificate_status: "\u5DF2\u751F\u6210", status: "Completed" });
          state.repaymentSchedules.forEach((x) => x.status = "Paid");
          message = "\u7ED3\u6E05\u6821\u9A8C\u901A\u8FC7\uFF0C\u8D37\u6B3E\u5DF2\u5173\u95ED\u5E76\u751F\u6210\u7ED3\u6E05\u8BC1\u660E";
        } else {
          Object.assign(state.loanClosures[0], { principal_cleared: paid >= principal, interest_cleared: paid >= principal + interest, fees_cleared: paid >= principal + interest + fee, collection_closed: tasksClosed, status: "Pending" });
          message = !enough ? "\u5B9E\u9645\u5230\u8D26\u4E0D\u8DB3\uFF0C\u7ED3\u6E05\u7533\u8BF7\u4FDD\u6301\u5F85\u5904\u7406" : "\u4ECD\u6709\u50AC\u6536\u4EFB\u52A1\u672A\u5173\u95ED";
        }
      }
      if (index === 7) {
        const period = value("pl-analytics-period"), cohort = value("pl-analytics-cohort"), dpdRule = value("pl-analytics-dpd");
        const modifier = cohort === "\u5168\u90E8\u5BA2\u6237" ? 0 : cohort === "\u53D7\u85AA\u5BA2\u6237" ? 1.3 : -1.1;
        Object.assign(state.postloanAnalytics[0], { period, cohort, dpd_rule: dpdRule, normal_rate: Number((95.8 + modifier).toFixed(1)), overdue_rate: Number((4.2 - modifier).toFixed(1)), status: "Refreshed" });
        message = `\u5DF2\u5237\u65B0 ${period} \xB7 ${cohort} \u5206\u6790`;
      }
      if (index === 8) {
        const threshold = number("pl-eval-psi"), unstable = state.modelEvaluations[0].psi >= threshold;
        Object.assign(state.modelEvaluations[0], { model: value("pl-eval-model"), policy: value("pl-eval-policy"), window: value("pl-eval-window"), psi_threshold: threshold, min_sample: number("pl-eval-sample"), feedback_target: value("pl-eval-target"), note: value("pl-eval-note"), recommendation: unstable ? "PSI \u8FBE\u5230\u9884\u8B66\u9608\u503C\uFF0C\u5EFA\u8BAE\u542F\u52A8\u6A21\u578B\u7A33\u5B9A\u6027\u590D\u6838\u3002" : "\u6A21\u578B\u7A33\u5B9A\u6027\u5904\u4E8E\u9608\u503C\u5185\uFF1B\u6301\u7EED\u76D1\u63A7 B/C \u98CE\u9669\u5206\u5C42\u4E0E\u4EBA\u5DE5\u590D\u6838\u547D\u4E2D\u7387\u3002", feedback_status: "Generated", status: "Completed" });
        message = unstable ? "\u5DF2\u751F\u6210\u6A21\u578B\u7A33\u5B9A\u6027\u9884\u8B66" : "\u8BC4\u4F30\u53CD\u9988\u5DF2\u751F\u6210\u5E76\u5F85\u8D1F\u8D23\u4EBA\u786E\u8BA4";
      }
      await persistState();
      render();
      toast(message);
    }, 700);
    return;
  }
  const stageRun = (_u = (_t = event.target).closest) == null ? void 0 : _u.call(_t, ".stage-run");
  if (stageRun && !stageRun.disabled && Number(stageRun.dataset.stageIndex) === 1) {
    runHscreditDemo(stageRun);
    return;
  }
  if (stageRun && !stageRun.disabled && Number(stageRun.dataset.stageIndex) === 2) {
    runRiskEngineDemo(stageRun);
    return;
  }
  if (stageRun && !stageRun.disabled) {
    const index = Number(stageRun.dataset.stageIndex);
    stageRun.disabled = true;
    stageRun.classList.add("running");
    stageRun.textContent = "\u6B63\u5728\u6267\u884C\u2026";
    setTimeout(async () => {
      if (index === 0) {
        state.snapshots[0].captured_at = (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false });
        state.snapshots[0].status = "Ready";
      }
      if (index === 1) state.scores[0].status = "Completed";
      if (index === 2) state.policyRuns[0].status = "Completed";
      if (index === 3) state.decisions[0].review_reason = state.decisions[0].outcome === "REVIEW" ? "\u6A21\u578B\u8BC4\u5206\u8FBE\u5230\u4EBA\u5DE5\u590D\u6838\u533A\u95F4\uFF0C\u672A\u547D\u4E2D\u7981\u6B62\u51C6\u5165\u89C4\u5219" : "\u5DF2\u6839\u636E\u5F53\u524D\u9009\u62E9\u66F4\u65B0\u51B3\u7B56\u8DEF\u5F84";
      if (index === 4) {
        state.facilities[0].customer_confirmed = 1;
        state.facilities[0].status = "Confirmed";
      }
      if (index === 5) state.contractReviews[0].status = "Completed";
      if (index === 6) state.approvalOpinions[0].status = "Generated";
      if (index === 7) {
        state.disbursements[0].status = "Completed";
        state.loans[0].status = "Disbursed";
        state.loans[0].disbursed_amount = state.disbursements[0].amount;
      }
      await persistState();
      render();
      toast(index === 7 ? "\u8D37\u6B3E\u4E0E\u653E\u6B3E\u5DF2\u5B8C\u6210" : "\u672C\u8282\u70B9\u6267\u884C\u5B8C\u6210");
    }, 900);
    return;
  }
  if ((_w = (_v = event.target).closest) == null ? void 0 : _w.call(_v, ".save-form")) {
    const current = resolvePage(window.__PATH__ ? window.__PATH__() : decodeURI(location.pathname));
    if (current.kind === "form" && !listConfigs[current.route]) {
      const values = Object.fromEntries([...document.querySelectorAll("[data-record-field]")].map((input) => [input.dataset.recordField, input.type === "checkbox" ? input.checked : input.value.trim()]));
      const name = values.name || current.name;
      if (!name || !values.title) {
        toast("\u8BF7\u586B\u5199\u7F16\u53F7\u548C\u540D\u79F0");
        return;
      }
      if (state.genericDocuments.some((item) => item.kind === current.route && item.name === name && item.name !== current.name)) {
        toast("\u5F53\u524D\u7F16\u53F7\u5DF2\u5B58\u5728");
        return;
      }
      const prior = state.genericDocuments.find((item) => item.kind === current.route && item.name === current.name);
      const updated = { ...prior, ...values, name, kind: current.route, modified: (/* @__PURE__ */ new Date()).toLocaleString("zh-CN", { hour12: false }) };
      if (prior) Object.assign(prior, updated);
      else state.genericDocuments.push(updated);
      persistState().then((ok) => {
        history.replaceState({}, "", `/app/${current.route}/${encodeURIComponent(name)}`);
        render();
        toast(ok ? "\u8BB0\u5F55\u5DF2\u4FDD\u5B58" : "\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u8FDE\u63A5");
      });
      return;
    }
    persistState().then((ok) => toast(ok ? "\u5DF2\u4FDD\u5B58\u5F53\u524D\u5355\u636E" : "\u5F53\u524D\u4EC5\u4FDD\u5B58\u5728\u6D4F\u89C8\u5668\u4F1A\u8BDD"));
    return;
  }
  const listSize = event.target.closest?.("[data-list-size]");
  if (listSize) {
    document.querySelectorAll("[data-list-size]").forEach((button) => {
      const active = button === listSize;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    applyListView();
    return;
  }
  const listAction = event.target.closest?.("[data-list-action]");
  if (listAction) {
    const action = listAction.dataset.listAction, page = document.querySelector(".standard-page[data-list-route]");
    if (!page) return;
    if (action === "density") {
      const compact = document.querySelector(".records-table")?.classList.toggle("is-compact");
      listAction.setAttribute("aria-pressed", String(Boolean(compact)));
      listAction.textContent = compact ? "\u2637 \u8212\u9002\u89C6\u56FE" : "\u2637 \u7D27\u51D1\u89C6\u56FE";
      return;
    }
    if (action === "refresh") {
      listAction.disabled = true;
      hydrateState().then(() => toast("\u5217\u8868\u5DF2\u5237\u65B0"));
      return;
    }
    if (action === "sort") {
      const direction = listAction.dataset.direction === "desc" ? "asc" : "desc";
      listAction.dataset.direction = direction;
      listAction.textContent = direction === "asc" ? "\u2191 \u7F16\u53F7\u5347\u5E8F" : "\u2193 \u7F16\u53F7\u964D\u5E8F";
      sortListRows("listId", direction);
      return;
    }
    if (action === "latest") {
      sortListRows("listModified", "desc");
      toast("\u5DF2\u6309\u6700\u8FD1\u66F4\u65B0\u6392\u5E8F");
      return;
    }
    if (action === "clear") {
      page.querySelectorAll(".quick-filter,.filter-name").forEach((input) => input.value = "");
      if (page.querySelector("[data-list-owner]")) page.querySelector("[data-list-owner]").value = "";
      page.querySelector(".saved-filter-note").textContent = "";
      applyListView();
      toast("\u7B5B\u9009\u5DF2\u6E05\u9664");
      return;
    }
    if (action === "save-filter") {
      const name = page.querySelector(".filter-name").value.trim();
      if (!name) {
        page.querySelector(".filter-name").focus();
        toast("\u8BF7\u5148\u586B\u5199\u7B5B\u9009\u540D\u79F0");
        return;
      }
      const saved = { name, owner: page.querySelector("[data-list-owner]")?.value || "" };
      page.querySelectorAll(".quick-filter").forEach((input) => saved[input.dataset.listKey] = input.value.trim());
      sessionStorage.setItem(`credit-demo-list:${page.dataset.listRoute}`, JSON.stringify(saved));
      page.querySelector(".saved-filter-note").textContent = `\u5DF2\u4FDD\u5B58\uFF1A${name}`;
      toast("\u5F53\u524D\u7B5B\u9009\u5DF2\u4FDD\u5B58");
      return;
    }
  }
  const add = (_y = (_x = event.target).closest) == null ? void 0 : _y.call(_x, ".add-record");
  if (add) {
    const route = add.dataset.route, code = `${route.toUpperCase()}-${(/* @__PURE__ */ new Date()).getFullYear()}-${Date.now().toString().slice(-6)}`;
    history.pushState({}, "", window.__ROUTE__(`/app/${route}/${encodeURIComponent(code)}`));
    render();
    return;
  }
  const anchor = event.composedPath().find((node) => (node == null ? void 0 : node.tagName) === "A");
  if (!anchor) return;
  const href = anchor.getAttribute("href");
  if (!href || href === "#" || href.startsWith("http") || anchor.target || anchor.hasAttribute("download")) {
    if (href === "#") event.preventDefault();
    return;
  }
  if (href.startsWith("/api/")) return;
  if (href.startsWith("/app/")) {
    event.preventDefault();
    history.pushState({}, "", window.__ROUTE__(href));
    render();
  }
});
document.addEventListener("input", (event) => {
  if (event.target.matches?.(".quick-filter")) applyListView();
});
document.addEventListener("change", (event) => {
  if (event.target.matches?.("[data-list-owner]")) applyListView();
  if (event.target.matches?.("[data-list-select-all]")) {
    listRows().filter((row) => !row.hidden).forEach((row) => row.querySelector(".check-box").checked = event.target.checked);
    applyListView();
  }
  if (event.target.matches?.(".records-table-row .check-box")) applyListView();
});
document.addEventListener("keydown", (event) => {
  var _a;
  if (event.key === "Escape" && !((_a = document.querySelector(".nav-drawer")) == null ? void 0 : _a.hidden)) setNavigationDrawer(false);
});
addEventListener("popstate", render);
window.addEventListener("DOMContentLoaded", hydrateState);
let operationalSwipeX = 0;
document.addEventListener("touchstart", (event) => {
  var _a, _b, _c, _d;
  if ((_b = (_a = event.target).closest) == null ? void 0 : _b.call(_a, ".op-slider")) operationalSwipeX = ((_d = (_c = event.changedTouches) == null ? void 0 : _c[0]) == null ? void 0 : _d.clientX) || 0;
}, { passive: true });
document.addEventListener("touchend", (event) => {
  var _a, _b, _c, _d;
  if (!operationalSwipeX || !((_b = (_a = event.target).closest) == null ? void 0 : _b.call(_a, ".op-slider"))) return;
  const distance = (((_d = (_c = event.changedTouches) == null ? void 0 : _c[0]) == null ? void 0 : _d.clientX) || 0) - operationalSwipeX;
  operationalSwipeX = 0;
  if (Math.abs(distance) < 55) return;
  if (operationalActiveStep === 1) readOperationalForm(operationalCase());
  operationalActiveStep = Math.max(1, Math.min(3, operationalActiveStep + (distance < 0 ? 1 : -1)));
  render();
}, { passive: true });
