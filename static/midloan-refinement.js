const mlEditRoute = "/app/midloan-application-edit";
const mlVisibleSteps = [
  { index: 0, route: "/app/credit-application-snapshot", label: "\u63A5\u6536\u8D37\u6B3E\u7533\u8BF7" },
  { index: 1, route: "/app/hscredit-scoring", label: "\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30" },
  { index: 2, route: "/app/credit-policy-decision", label: "\u6388\u4FE1\u51C6\u5165\u4E0E\u989D\u5EA6\u6D4B\u7B97" },
  { index: 4, route: "/app/credit-facility-confirmation", label: "\u786E\u8BA4\u6388\u4FE1\u65B9\u6848" },
  { index: 5, route: "/app/ai-contract-risk", label: "\u4EBA\u5DE5\u5BA1\u6838" },
  { index: 7, route: "/app/loan-disbursement", label: "\u521B\u5EFA\u8D37\u6B3E\u4E0E\u653E\u6B3E" }
];
const mlOriginalShell = mlShell;
mlShell = function(index, body) {
  return mlOriginalShell(index, body).replaceAll("\u6A21\u62DF\u653E\u6B3E\u5B8C\u6210", "\u653E\u6B3E\u5B8C\u6210");
};
mlNav = function() {
  const route = window.__PATH__ ? window.__PATH__() : location.pathname === "/app/credit-decision-result" ? "/app/credit-policy-decision" : window.__PATH__ ? window.__PATH__() : location.pathname === "/app/ai-approval-opinion" ? "/app/ai-contract-risk" : window.__PATH__ ? window.__PATH__() : location.pathname;
  return `<nav class="ml-nav ml-six">${mlVisibleSteps.map((step, position) => {
    const label = `<small>${String(position + 1).padStart(2, "0")}</small>${esc(step.label)}`;
    return mlAllowed(step.index) ? `<a href="${step.route}" class="${route === step.route ? "active" : ""}">${label}</a>` : `<span class="ml-disabled">${label}</span>`;
  }).join("")}</nav>`;
};
const mlDocumentCategory = { identity: "\u8EAB\u4EFD\u8BC1\u660E", bank: "\u94F6\u884C\u6D41\u6C34", income: "\u6536\u5165\u4E0E\u5DE5\u4F5C\u8BC1\u660E", business: "\u7ECF\u8425\u8BC1\u660E", purpose: "\u7528\u9014\u6750\u6599", other: "\u8865\u5145\u6750\u6599" };
const mlDocumentStatus = { reviewed: "\u5DF2\u6838\u5BF9", pending: "\u5F85\u6838\u5BF9", failed: "\u89E3\u6790\u5931\u8D25" };
function mlExpectedCategory(doc) {
  const name = doc.name || doc.filename || "";
  if (/^01-收入工作证明/.test(name)) return "income";
  if (/^02-用途材料/.test(name)) return "purpose";
  if (/^03-身份证明/.test(name)) return "identity";
  if (/^bank-statement/i.test(name)) return "bank";
  return "";
}
function mlDocuments() {
  const docs = (ml == null ? void 0 : ml.documents) || [];
  const item = (doc, full) => {
    const name = esc(doc.name || doc.filename || "\u672A\u547D\u540D\u6750\u6599");
    const category = esc(mlDocumentCategory[doc.category] || "\u5176\u4ED6\u6750\u6599");
    const status = esc(mlDocumentStatus[doc.status] || doc.status || "\u5F85\u6838\u5BF9");
    const id = encodeURIComponent(doc.id || "");
    const mismatch = mlExpectedCategory(doc) && mlExpectedCategory(doc) !== doc.category;
    return `<article class="ml-document"><div><b>${name}</b><small>${category} \xB7 ${status}${mismatch ? " \xB7 \u5206\u7C7B\u4E0E\u6587\u4EF6\u540D\u4E0D\u4E00\u81F4\uFF0C\u5F85\u6838\u5BF9" : ""}</small></div>${full ? `<div class="ml-document-actions"><a href="${window.__API__("/api/attachments/" + id + "?view=1")}" target="_blank" rel="noopener">\u67E5\u770B\u539F\u4EF6</a><a href="${window.__API__("/api/attachments/" + id)}" target="_blank" rel="noopener">\u4E0B\u8F7D</a></div>${doc.text ? `<details><summary>\u67E5\u770B\u89E3\u6790\u5185\u5BB9</summary><pre>${esc(doc.text.slice(0, 12e3))}</pre></details>` : ""}` : ""}</article>`;
  };
  return `<div class="ml-document-head"><h3>\u5173\u8054\u6750\u6599</h3><button type="button" data-ml-materials="open" ${docs.length ? "" : "disabled"}>\u6253\u5F00\u5168\u90E8</button></div>
    <details class="ml-document-fold"><summary>\u67E5\u770B\u5173\u8054\u6750\u6599\uFF08${docs.length} \u4EFD\uFF09</summary><div class="ml-document-scroll">${docs.length ? docs.map((doc) => item(doc, false)).join("") : "\u6682\u65E0\u5173\u8054\u6750\u6599"}</div></details>
    <dialog id="ml-document-dialog" class="ml-document-dialog"><header><div><b>\u5168\u90E8\u5173\u8054\u6750\u6599</b><span>\u5171 ${docs.length} \u4EFD\uFF0C\u53EF\u67E5\u770B\u89E3\u6790\u5185\u5BB9\u6216\u4E0B\u8F7D\u539F\u4EF6</span></div><button type="button" data-ml-materials="close">\u5173\u95ED</button></header><div class="ml-document-dialog-body">${docs.map((doc) => item(doc, true)).join("")}</div></dialog>`;
}
function mlReadonlyProfile() {
  if (!(ml == null ? void 0 : ml.profile)) return "";
  return mlGrid(Object.entries(wfLabels).filter(([key]) => Object.prototype.hasOwnProperty.call(ml.profile, key)).map(([key, label]) => {
    let value = ml.profile[key];
    if (key === "customer_segment") value = value === "business" ? "\u7ECF\u8425\u5BA2\u6237" : "\u53D7\u85AA\u5BA2\u6237";
    return [label, value];
  }));
}
function mlIntakeImport() {
  return `<details class="ml-intake-import"><summary>\u63A5\u6536\u65B0\u7684\u8D37\u524D\u7533\u8BF7</summary><p>\u9009\u62E9\u8D37\u524D\u4EA4\u63A5\u6587\u4EF6\u540E\uFF0C\u7CFB\u7EDF\u4F1A\u5EFA\u7ACB\u65B0\u7684\u8D37\u4E2D\u529E\u7406\u5DE5\u5355\uFF1B\u5DF2\u6709\u5DE5\u5355\u4F1A\u4FDD\u7559\u5728\u5386\u53F2\u8BB0\u5F55\u4E2D\u3002</p><div class="ml-actions"><input type="file" id="ml-intake-file" accept=".json,application/json"><button type="button" data-ml-import="source" ${mlBusy ? "disabled" : ""}>\u5BFC\u5165\u5E76\u63A5\u6536\u7533\u8BF7</button><button type="button" data-ml-intake-current ${mlBusy ? "disabled" : ""}>\u63A5\u6536\u5F53\u524D\u8D37\u524D\u7533\u8BF7</button></div></details>`;
}
mlSnapshotPage = function() {
  var _a, _b;
  const hasCase = !!(ml == null ? void 0 : ml.id);
  const canCorrect = hasCase && !(ml == null ? void 0 : ml.terms) && !((_a = ml == null ? void 0 : ml.decision) == null ? void 0 : _a.confirmed);
  return mlShell(0, `<section class="ml-panel"><h2>\u63A5\u6536\u8D37\u6B3E\u7533\u8BF7</h2><p>\u6838\u5BF9\u8D37\u524D\u8F6C\u4EA4\u8D44\u6599\u540E\u8FDB\u5165\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30\u3002\u7533\u8BF7\u8D44\u6599\u5728\u672C\u9875\u53EA\u8BFB\uFF1B\u9700\u8981\u66F4\u6B63\u65F6\u8FDB\u5165\u4E13\u95E8\u7684\u8D44\u6599\u4FEE\u6539\u9875\uFF0C\u5E76\u4FDD\u7559\u66F4\u6B63\u539F\u56E0\u548C\u7248\u672C\u8BB0\u5F55\u3002</p>
    ${hasCase ? `${mlGrid([["\u7533\u8BF7\u7F16\u53F7", ml.application], ["\u8D37\u524D\u5DE5\u5355", ml.ticket], ["\u6570\u636E\u7248\u672C", ml.revision], ["\u5BA2\u6237", ml.profile.customer_name], ["\u786E\u8BA4\u4EA7\u54C1", ml.product.name], ["\u63A5\u6536\u65F6\u95F4", ml.source_time]])}
    <h3>\u7533\u8BF7\u8D44\u6599\u6838\u5BF9</h3>${mlReadonlyProfile()}<div class="ml-actions"><a class="ml-button" href="${mlEditRoute}">\u4FEE\u6539\u7533\u8BF7\u8D44\u6599</a>${canCorrect ? "" : '<p class="ml-muted">\u672C\u8F6E\u6388\u4FE1\u6761\u4EF6\u5DF2\u786E\u8BA4\uFF1B\u53EF\u5728\u4FEE\u6539\u9875\u5F00\u542F\u65B0\u4E00\u8F6E\u8BC4\u4F30\u540E\u4FEE\u6B63\u3002</p>'}</div>
    ${mlDocuments()}${((_b = ml == null ? void 0 : ml.corrections) == null ? void 0 : _b.length) ? `<details class="ml-corrections"><summary>\u67E5\u770B\u8D44\u6599\u4FEE\u6B63\u8BB0\u5F55\uFF08${ml.corrections.length}\uFF09</summary>${ml.corrections.map((item) => `<p>${esc(item.time)} \xB7 \u7248\u672C ${item.revision} \xB7 ${esc(item.reason)} \xB7 ${Object.keys(item.changes || {}).map((key) => esc(wfLabels[key] || key)).join("\u3001")}</p>`).join("")}</details>` : ""}
    <div class="ml-actions">${mlLink(1, "\u8FDB\u5165\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30")}</div>${mlIntakeImport()}` : mlIntakeImport()}</section>`);
};
function mlEditApplication() {
  var _a;
  if (!(ml == null ? void 0 : ml.profile)) return mlShell(0, '<section class="ml-panel">\u8BF7\u5148\u63A5\u6536\u8D37\u6B3E\u7533\u8BF7\u3002</section>');
  const locked = !!(ml == null ? void 0 : ml.terms) || !!((_a = ml == null ? void 0 : ml.decision) == null ? void 0 : _a.confirmed);
  const fields = Object.entries(wfLabels).filter(([key]) => Object.prototype.hasOwnProperty.call(ml.profile, key)).map(([key, label]) => {
    var _a2;
    const value = (_a2 = ml.profile[key]) != null ? _a2 : "";
    if (key === "customer_segment") return `<label>${esc(label)}<select data-ml-correction="${key}" ${locked ? "disabled" : ""}><option value="salaried" ${value === "salaried" ? "selected" : ""}>\u53D7\u85AA\u5BA2\u6237</option><option value="business" ${value === "business" ? "selected" : ""}>\u7ECF\u8425\u5BA2\u6237</option></select></label>`;
    const numeric = ["annual_income", "monthly_debt", "work_years", "credit_years", "prior_default", "loan_amount", "repayment_periods"].includes(key);
    return `<label>${esc(label)}<input data-ml-correction="${key}" type="${numeric ? "number" : "text"}" ${numeric ? 'min="0" step="any"' : ""} value="${esc(value)}" ${locked ? "readonly" : ""}></label>`;
  }).join("");
  const categoryFields = (ml.documents || []).map((doc) => `<label class="ml-category-edit">${esc(doc.name || doc.filename || "\u672A\u547D\u540D\u6750\u6599")}<select data-ml-document-category="${esc(doc.id || "")}" ${locked ? "disabled" : ""}>${Object.entries(mlDocumentCategory).map(([code, label]) => `<option value="${code}" ${doc.category === code ? "selected" : ""}>${label}</option>`).join("")}</select>${mlExpectedCategory(doc) && mlExpectedCategory(doc) !== doc.category ? "<small>\u5F53\u524D\u5206\u7C7B\u4E0E\u6587\u4EF6\u540D\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u6838\u5BF9\u539F\u4EF6\u540E\u9009\u62E9\u3002</small>" : ""}</label>`).join("");
  return mlShell(0, `<section class="ml-panel"><h2>\u4FEE\u6539\u7533\u8BF7\u8D44\u6599</h2><p>\u53EA\u4FEE\u6539\u672C\u8F6E\u8D37\u4E2D\u5DE5\u4F5C\u526F\u672C\uFF1B\u539F\u59CB\u8D37\u524D\u4EA4\u63A5\u8D44\u6599\u4FDD\u7559\uFF0C\u4FDD\u5B58\u540E\u539F\u8BC4\u5206\u4E0E\u51B3\u7B56\u5931\u6548\uFF0C\u987B\u91CD\u65B0\u8BC4\u4F30\u3002</p>${locked ? '<p class="wf-error">\u672C\u8F6E\u6388\u4FE1\u5DF2\u786E\u8BA4\u3002\u5F00\u542F\u65B0\u4E00\u8F6E\u540E\u53EF\u4FEE\u6539\u5DE5\u4F5C\u526F\u672C\uFF1B\u5386\u53F2\u6388\u4FE1\u4E0E\u653E\u6B3E\u8BB0\u5F55\u4ECD\u4FDD\u7559\u3002</p>' : ""}<div class="wf-fields">${fields}</div><h3>\u6750\u6599\u5206\u7C7B\u6838\u5BF9</h3><p class="ml-muted">\u5206\u7C7B\u5E94\u4EE5\u539F\u4EF6\u5185\u5BB9\u4E3A\u51C6\uFF1B\u672C\u9875\u4FEE\u6539\u4F1A\u8BB0\u5F55\u539F\u56E0\u5E76\u751F\u6210\u65B0\u7684\u8D44\u6599\u7248\u672C\u3002</p><div class="ml-category-list">${categoryFields || "\u6682\u65E0\u5173\u8054\u6750\u6599"}</div>
    <label>\u4FEE\u6B63\u539F\u56E0<input id="ml-correction-reason" placeholder="\u8BF4\u660E\u8D44\u6599\u6765\u6E90\u548C\u4FEE\u6B63\u539F\u56E0" ${locked ? "disabled" : ""}></label><div class="ml-actions">${locked ? '<button type="button" data-ml-new-round>\u5F00\u542F\u65B0\u4E00\u8F6E\u5E76\u4FEE\u6539\u8D44\u6599</button>' : '<button data-ml-correct="save">\u4FDD\u5B58\u8D44\u6599\u4FEE\u6539</button>'}<a class="ml-button" href="/app/credit-application-snapshot">\u8FD4\u56DE\u7533\u8BF7\u6838\u5BF9</a></div></section>`);
}
const mlOriginalScoring = mlScoring;
mlScoring = function() {
  return mlOriginalScoring().replace(
    "<h2>\u53D8\u91CF\u5206\u7BB1\u3001WOE \u4E0E\u5F71\u54CD\u65B9\u5411</h2>",
    '<h2>\u4FE1\u7528\u98CE\u9669\u56E0\u7D20\u4E0E\u8BC4\u5206\u4F9D\u636E</h2><p class="ml-muted">\u6839\u636E\u672C\u6B21\u7533\u8BF7\u7684\u6536\u5165\u3001\u507F\u503A\u3001\u4FE1\u7528\u5386\u53F2\u548C\u5C65\u7EA6\u4FE1\u606F\u9010\u9879\u8BA1\u7B97\u3002\u98CE\u9669\u533A\u95F4\u53CD\u6620\u5BA2\u6237\u6570\u503C\u6240\u5728\u7684\u6A21\u578B\u5206\u6BB5\uFF1B\u8BC1\u636E\u6743\u91CD\u8BF4\u660E\u8BE5\u56E0\u7D20\u5BF9\u98CE\u9669\u5224\u65AD\u7684\u5F71\u54CD\uFF0C\u5BA1\u6279\u4EBA\u5458\u53EF\u5BF9\u7167\u539F\u59CB\u6750\u6599\u590D\u6838\u3002</p>'
  ).replace(
    "<th>\u53D8\u91CF</th><th>\u8F93\u5165</th><th>\u5206\u7BB1</th><th>WOE</th><th>\u5BF9\u98CE\u9669\u7684\u5F71\u54CD</th>",
    "<th>\u8BC4\u4F30\u56E0\u7D20</th><th>\u5BA2\u6237\u6570\u636E</th><th>\u98CE\u9669\u533A\u95F4</th><th>\u8BC1\u636E\u6743\u91CD\uFF08WOE\uFF09</th><th>\u98CE\u9669\u5F71\u54CD</th>"
  );
};
function mlDecisionWorkbench() {
  var _a, _b, _c;
  if (!((_a = ml == null ? void 0 : ml.score) == null ? void 0 : _a.model_version)) return mlShell(2, '<section class="ml-panel">\u8BF7\u5148\u5B8C\u6210\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30\u3002</section>');
  const decision = ml.decision;
  const completed = !!(ml.terms || (decision == null ? void 0 : decision.confirmed));
  const options = !decision ? [] : ((_b = decision.amount_options) == null ? void 0 : _b.length) ? decision.amount_options : [
    { code: "policy", label: "\u7B56\u7565\u53EF\u652F\u6301\u989D\u5EA6", amount: decision.cap, available: decision.cap >= decision.minimum, explanation: "\u4F9D\u636E\u4EA7\u54C1\u989D\u5EA6\u3001\u7533\u8BF7\u91D1\u989D\u548C\u507F\u503A\u80FD\u529B\u6D4B\u7B97" },
    { code: "requested", label: "\u5BA2\u6237\u7533\u8BF7\u989D\u5EA6", amount: ml.profile.loan_amount, available: ml.profile.loan_amount <= decision.cap && ml.profile.loan_amount >= decision.minimum, explanation: "\u7533\u8BF7\u989D\u5EA6\u7B26\u5408\u53EF\u652F\u6301\u8303\u56F4\u65F6\u53EF\u9009" },
    { code: "conservative", label: "\u5BA1\u614E\u989D\u5EA6", amount: Math.floor(decision.cap * 0.8 / 100) * 100, available: Math.floor(decision.cap * 0.8 / 100) * 100 >= decision.minimum, explanation: "\u53EF\u652F\u6301\u989D\u5EA6\u7684\u516B\u6210\uFF0C\u4FBF\u4E8E\u6BD4\u8F83" },
    { code: "manual", label: "\u4EBA\u5DE5\u8C03\u6574", amount: null, available: decision.cap >= decision.minimum, explanation: "\u9700\u8BB0\u5F55\u8C03\u6574\u4F9D\u636E\u5E76\u7B26\u5408\u989D\u5EA6\u4E0A\u4E0B\u9650" }
  ];
  const selected = decision == null ? void 0 : decision.amount_selection;
  const choiceCards = options.map((item) => `<label class="ml-amount-option ${item.available ? "" : "unavailable"}"><input type="radio" name="ml-amount-option" value="${esc(item.code)}" ${(selected == null ? void 0 : selected.option) === item.code || !selected && item.code === "policy" ? "checked" : ""} ${completed || !item.available ? "disabled" : ""}><span><b>${esc(item.label)}</b><small>${esc(item.explanation)}${item.available ? "" : " \xB7 \u5F53\u524D\u4E0D\u5728\u53EF\u9009\u8303\u56F4"}</small>${item.amount !== null && item.amount !== void 0 ? `<strong>\xA5${mlMoney(item.amount)}</strong>` : ""}</span></label>`).join("");
  const adjustments = (decision == null ? void 0 : decision.adjustments) || [];
  const results = decision ? `<section class="ml-panel"><h2>\u6D4B\u7B97\u7ED3\u679C\u4E0E\u529E\u7406\u51B3\u5B9A</h2><p>${esc(decision.reason)}</p>${mlGrid([["\u7B56\u7565\u7ED3\u679C", decision.outcome], ["\u7533\u8BF7\u989D\u5EA6", "\xA5" + mlMoney(ml.profile.loan_amount)], ["\u53EF\u652F\u6301\u989D\u5EA6", "\xA5" + mlMoney(decision.cap)], ["\u9002\u7528\u8303\u56F4", `\xA5${mlMoney(decision.minimum)}\u2013\xA5${mlMoney(decision.cap)}`]])}
    ${decision.outcome === "\u62D2\u7EDD" ? decision.confirmed ? `<p>\u62D2\u7EDD\u539F\u56E0\u5DF2\u4FDD\u5B58\uFF1A${esc(decision.note)}</p>` : `<label>\u62D2\u7EDD\u539F\u56E0<textarea id="ml-note">${esc(decision.reason)}</textarea></label><button data-ml-action="confirm" data-outcome="\u62D2\u7EDD">\u4FDD\u5B58\u62D2\u7EDD\u539F\u56E0\u5E76\u7ED3\u675F\u7533\u8BF7</button>` : `<h3>\u989D\u5EA6\u65B9\u6848</h3>${completed ? `<div class="ml-amount-options">${choiceCards}</div><p class="ml-selected-amount">\u6700\u7EC8\u786E\u8BA4\u989D\u5EA6\uFF1A\xA5${mlMoney(((_c = ml.terms) == null ? void 0 : _c.amount) || (selected == null ? void 0 : selected.amount) || decision.cap)}${selected ? " \xB7 " + esc(selected.label) : ""}</p><div class="ml-actions">${mlLink(4, "\u67E5\u770B\u6388\u4FE1\u65B9\u6848")}</div>` : `<div class="ml-amount-options">${choiceCards || "<p>\u672C\u8F6E\u51B3\u7B56\u7F3A\u5C11\u989D\u5EA6\u9009\u9879\uFF0C\u8BF7\u91CD\u65B0\u6267\u884C\u51C6\u5165\u4E0E\u989D\u5EA6\u6D4B\u7B97\u3002</p>"}</div>${selected ? `<p class="ml-selected-amount">\u5DF2\u9009\u62E9\uFF1A${esc(selected.label)} \xB7 \xA5${mlMoney(selected.amount)}</p>` : ""}
      <div class="ml-amount-edit"><label>\u4EBA\u5DE5\u8C03\u6574\u989D\u5EA6\uFF08\u5143\uFF09<input id="ml-manual-amount" type="number" min="${decision.minimum}" max="${decision.cap}" value="${(selected == null ? void 0 : selected.option) === "manual" ? selected.amount : ""}" placeholder="\u4EC5\u9009\u62E9\u4EBA\u5DE5\u8C03\u6574\u65F6\u586B\u5199"></label><label>\u8C03\u6574\u8BF4\u660E<input id="ml-amount-reason" value="${esc((selected == null ? void 0 : selected.note) || "")}" placeholder="\u4EBA\u5DE5\u8C03\u6574\u65F6\u987B\u586B\u5199\u539F\u56E0"></label></div><div class="ml-actions"><button type="button" data-ml-save-amount>\u4FDD\u5B58\u989D\u5EA6\u65B9\u6848</button>${selected ? mlLink(4, "\u8FDB\u5165\u6388\u4FE1\u65B9\u6848\u786E\u8BA4") : '<span class="ml-muted">\u4FDD\u5B58\u65B9\u6848\u540E\u8FDB\u5165\u6388\u4FE1\u65B9\u6848\u786E\u8BA4</span>'}</div>`}`}
    ${adjustments.length ? `<div class="ml-amount-log"><h3>\u989D\u5EA6\u65B9\u6848\u64CD\u4F5C\u8BB0\u5F55</h3><table class="ml-table"><thead><tr><th>\u65F6\u95F4</th><th>\u65B9\u6848</th><th>\u539F\u989D\u5EA6</th><th>\u73B0\u989D\u5EA6</th><th>\u8BF4\u660E</th></tr></thead><tbody>${adjustments.map((item) => `<tr><td>${esc(item.time)}</td><td>${esc(item.label)}</td><td>${item.previous_amount === null || item.previous_amount === void 0 ? "\u2014" : "\xA5" + mlMoney(item.previous_amount)}</td><td>\xA5${mlMoney(item.amount)}</td><td>${esc(item.note || "\u6309\u6D4B\u7B97\u65B9\u6848\u9009\u62E9")}</td></tr>`).join("")}</tbody></table></div>` : ""}</section>` : "";
  return mlShell(2, `<div class="ml-columns"><main><section class="ml-panel"><h2>\u6388\u4FE1\u51C6\u5165\u4E0E\u989D\u5EA6\u6D4B\u7B97</h2>${mlGrid([["\u5BA2\u6237", ml.profile.customer_name], ["\u4FE1\u7528\u8BC4\u5206", ml.score.model_score + " / 850"], ["\u7533\u8BF7\u989D\u5EA6", "\xA5" + mlMoney(ml.profile.loan_amount)], ["\u4EA7\u54C1", ml.product.name]])}<button data-ml-action="decide" ${mlBusy || completed ? "disabled" : ""}>${mlBusy ? "\u6B63\u5728\u6267\u884C\u7B56\u7565" : "\u6267\u884C\u51C6\u5165\u4E0E\u989D\u5EA6\u6D4B\u7B97"}</button></section>${results}</main>${mlAssistant(2)}</div>`);
}
mlStrategy = mlDecisionWorkbench;
mlResult = mlDecisionWorkbench;
mlFacility = function() {
  var _a;
  const decision = ml == null ? void 0 : ml.decision, terms = ml == null ? void 0 : ml.terms;
  if (!decision || decision.outcome === "\u62D2\u7EDD") return mlShell(2, '<section class="ml-panel">\u5F53\u524D\u7533\u8BF7\u4E0D\u80FD\u8FDB\u5165\u6388\u4FE1\u786E\u8BA4\u3002</section>');
  const selection = decision.amount_selection;
  return mlShell(2, `<section class="ml-panel"><h2>\u786E\u8BA4\u6388\u4FE1\u65B9\u6848</h2>${mlGrid([["\u5BA2\u6237", ml.profile.customer_name], ["\u4EA7\u54C1", ml.product.name], ["\u7533\u8BF7\u989D\u5EA6", "\xA5" + mlMoney(ml.profile.loan_amount)], ["\u53EF\u652F\u6301\u989D\u5EA6", "\xA5" + mlMoney(decision.cap)], ["\u671F\u9650", decision.months + "\u4E2A\u6708"], ["\u53C2\u8003\u5E74\u5229\u7387", decision.rate + "%"]])}
    ${terms ? `<h3>\u6388\u4FE1\u6761\u4EF6\u5DF2\u786E\u8BA4</h3>${mlGrid([["\u6761\u4EF6\u5DE5\u5355", terms.name], ["\u989D\u5EA6\u65B9\u6848", (selection == null ? void 0 : selection.label) || "\u6309\u7B56\u7565\u989D\u5EA6"], ["\u786E\u8BA4\u91D1\u989D", "\xA5" + mlMoney(terms.amount)], ["\u53C2\u8003\u6708\u4F9B", "\xA5" + mlMoney(terms.payment)], ["\u529E\u7406\u610F\u89C1", terms.note || "\u6309\u7B56\u7565\u6761\u4EF6\u786E\u8BA4"]])}<div class="ml-actions"><button data-ml-action="download">\u4E0B\u8F7D\u6388\u4FE1\u6761\u4EF6\u8BB0\u5F55</button>${mlLink(5, "\u8FDB\u5165\u4EBA\u5DE5\u5BA1\u6838")}</div>` : `<p>${esc(decision.reason)}</p>${selection ? `<p>\u5DF2\u9009\u62E9\u65B9\u6848\uFF1A${esc(selection.label)} \xB7 \xA5${mlMoney(selection.amount)}</p>` : ""}<label>\u786E\u8BA4\u989D\u5EA6\uFF08\u5143\uFF09<input id="ml-amount" type="number" min="${decision.minimum}" max="${decision.cap}" value="${(_a = selection == null ? void 0 : selection.amount) != null ? _a : decision.cap}"></label><p class="ml-muted">\u82E5\u4FEE\u6539\u5DF2\u9009\u989D\u5EA6\uFF0C\u8BF7\u5728\u529E\u7406\u8BF4\u660E\u4E2D\u5199\u660E\u539F\u56E0\uFF1B\u7CFB\u7EDF\u4F1A\u4FDD\u5B58\u672C\u6B21\u4EBA\u5DE5\u8C03\u6574\u8BB0\u5F55\u3002</p><label>${decision.outcome === "\u4EBA\u5DE5\u590D\u6838" ? "\u5BA1\u6279\u4EBA\u5458\u590D\u6838\u610F\u89C1\uFF08\u5FC5\u586B\uFF09" : "\u529E\u7406\u8BF4\u660E"}<textarea id="ml-note"></textarea></label><label class="wf-consent"><input id="ml-ack" type="checkbox">\u5DF2\u786E\u8BA4\u672C\u6B21\u6388\u4FE1\u6761\u4EF6</label><div class="ml-actions"><button data-ml-action="confirm" data-outcome="\u901A\u8FC7">\u786E\u8BA4\u6388\u4FE1\u6761\u4EF6</button><button data-ml-action="confirm" data-outcome="\u62D2\u7EDD">\u62D2\u7EDD\u5E76\u7ED3\u675F\u7533\u8BF7</button></div>`}</section>`);
};
function mlAudit() {
  const contract = ml == null ? void 0 : ml.contract, opinion = ml == null ? void 0 : ml.opinion;
  const contractStep = !(ml == null ? void 0 : ml.terms) ? "<p>\u8BF7\u5148\u786E\u8BA4\u6388\u4FE1\u65B9\u6848\u3002</p>" : !contract ? '<button data-ml-action="contract">\u751F\u6210\u5408\u540C</button>' : `<p>\u5408\u540C\u7F16\u53F7\uFF1A${esc(contract.name)}</p><div class="ml-upload"><h3>\u4E0A\u4F20\u5408\u540C\u6A21\u7248</h3><p>DOCX\u3001TXT \u6A21\u7248\u53EF\u4F7F\u7528 {{\u5BA2\u6237\u59D3\u540D}}\u3001{{\u8D37\u6B3E\u91D1\u989D}}\u3001{{\u671F\u9650}}\u3001{{\u5E74\u5229\u7387}} \u7B49\u5B57\u6BB5\u81EA\u52A8\u586B\u5199\uFF1BPDF \u548C\u56FE\u7247\u7528\u4E8E\u4E0A\u4F20\u6838\u5BF9\u3002\u5355\u4EFD\u4E0D\u8D85\u8FC7 15MB\u3002</p><a href="/samples/\u8D37\u6B3E\u5408\u540C\u6A21\u677F-\u53EF\u586B\u5199.docx?v=20261012-docx1" download>\u4E0B\u8F7D\u5408\u540C\u6A21\u677F\u6837\u672C\uFF08Word\uFF09</a><a href="/samples/\u8D37\u6B3E\u5408\u540C\u6A21\u677F-\u53EF\u586B\u5199.txt?v=20261012-docx1" download>\u4E0B\u8F7D\u6587\u672C\u7248\uFF08TXT\uFF09</a>${!contract.confirmed ? '<input type="file" id="ml-contract-file" accept=".docx,.txt,.pdf,.jpg,.jpeg,.png">' : '<p class="ml-muted">\u672C\u8F6E\u5408\u540C\u5DF2\u786E\u8BA4\uFF1B\u5982\u9700\u4F7F\u7528\u65B0\u6A21\u677F\uFF0C\u8BF7\u5230<a href="/app/midloan-application-edit">\u4FEE\u6539\u7533\u8BF7\u8D44\u6599</a>\u5F00\u542F\u65B0\u4E00\u8F6E\u529E\u7406\u3002</p>'}${contract.uploaded ? `<p>\u5DF2\u8BFB\u53D6\uFF1A${esc(contract.uploaded.name)} \xB7 ${esc(contract.uploaded.parser)}</p><div class="ml-preview">${esc(contract.uploaded.preview || "")}</div>${contract.uploaded.generated_path ? '<a class="ml-button" href="' + window.__API__("/api/midloan/contract-file") + '" target="_blank" rel="noopener">\u4E0B\u8F7D\u5DF2\u586B\u5199\u5408\u540C</a>' : ""}<p>${(contract.uploaded.issues || []).length ? "\u9700\u4EBA\u5DE5\u6838\u5B9E\uFF1A" + contract.uploaded.issues.map(esc).join("\uFF1B") : "\u6A21\u7248\u5B57\u6BB5\u4E0E\u6388\u4FE1\u6761\u4EF6\u5DF2\u6838\u5BF9\uFF0C\u8BF7\u590D\u6838\u539F\u4EF6\u3002"}</p>` : ""}</div>
      <div class="ml-contract-clauses">${contract.clauses.map((item) => `<article class="ml-clause"><h3>${esc(item.title)}</h3><p>${esc(item.text).replaceAll("\u6A21\u62DF\u653E\u6B3E", "\u653E\u6B3E")}</p></article>`).join("")}</div><h3>\u9700\u8981\u5173\u6CE8\u7684\u6761\u6B3E</h3><ul>${contract.risks.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
      ${contract.confirmed ? `<p>\u5408\u540C\u6838\u5BF9\u8BF4\u660E\uFF1A${esc(contract.note)}</p>` : `<label>\u5408\u540C\u6838\u5BF9\u8BF4\u660E<textarea id="ml-contract-note" placeholder="\u8BB0\u5F55\u6761\u6B3E\u5DEE\u5F02\u53CA\u5904\u7406\u610F\u89C1"></textarea></label><label class="wf-consent"><input id="ml-contract-ack" type="checkbox">\u5DF2\u6838\u5BF9\u5408\u540C\u6761\u6B3E\u4E0E\u6388\u4FE1\u65B9\u6848</label><button data-ml-extra="contract-confirm">\u786E\u8BA4\u5408\u540C\u6838\u5BF9</button>`}`;
  const opinionStep = !(contract == null ? void 0 : contract.confirmed) ? "<p>\u5B8C\u6210\u5408\u540C\u6838\u5BF9\u540E\u53EF\u586B\u5199\u5BA1\u6279\u610F\u89C1\u3002</p>" : !opinion ? '<button data-ml-action="opinion">\u751F\u6210\u5BA1\u6279\u610F\u89C1\u8349\u7A3F</button>' : `<label>\u5BA1\u6279\u610F\u89C1<textarea id="ml-opinion-text" ${opinion.confirmed ? "readonly" : ""}>${esc(opinion.text).replaceAll("\u6A21\u62DF\u653E\u6B3E", "\u653E\u6B3E")}</textarea></label>${opinion.confirmed ? mlLink(7, "\u8FDB\u5165\u521B\u5EFA\u8D37\u6B3E\u4E0E\u653E\u6B3E") : '<label class="wf-consent"><input id="ml-opinion-ack" type="checkbox">\u5BA1\u6279\u4EBA\u5458\u5DF2\u6838\u5BF9\u5E76\u786E\u8BA4\u610F\u89C1</label><button data-ml-extra="opinion-confirm">\u786E\u8BA4\u5BA1\u6279\u610F\u89C1</button>'}`;
  return mlShell(5, `<section class="ml-panel"><h2>\u4EBA\u5DE5\u5BA1\u6838</h2><p>\u5148\u6838\u5BF9\u5408\u540C\u53CA\u6A21\u7248\u586B\u5199\u5185\u5BB9\uFF0C\u518D\u5F62\u6210\u5E76\u786E\u8BA4\u5BA1\u6279\u610F\u89C1\u3002\u4E24\u9879\u8BB0\u5F55\u4ECD\u6309\u539F\u6709\u987A\u5E8F\u7559\u5B58\u3002</p></section><section class="ml-panel"><h3>\u5408\u540C\u6838\u5BF9</h3>${contractStep}</section><section class="ml-panel"><h3>\u5BA1\u6279\u610F\u89C1</h3>${opinionStep}</section>`);
}
mlContract = mlAudit;
mlOpinion = mlAudit;
mlDisbursement = function() {
  var _a;
  const loan = ml == null ? void 0 : ml.loan;
  return mlShell(2, `<section class="ml-panel"><h2>\u521B\u5EFA\u8D37\u6B3E\u4E0E\u653E\u6B3E</h2>${!((_a = ml == null ? void 0 : ml.opinion) == null ? void 0 : _a.confirmed) ? "\u8BF7\u5148\u5B8C\u6210\u4EBA\u5DE5\u5BA1\u6838\u3002" : loan ? `${mlGrid([["\u8D37\u6B3E\u7F16\u53F7", loan.name], ["\u6765\u6E90\u7533\u8BF7", loan.application], ["\u5BA2\u6237", loan.customer], ["\u4EA7\u54C1", loan.product], ["\u91D1\u989D", "\xA5" + mlMoney(loan.amount)], ["\u72B6\u6001", String(loan.status || "\u5DF2\u653E\u6B3E").replaceAll("\u6A21\u62DF", "")]])}<div class="ml-actions"><a class="ml-button" href="'+window.__API__('/api/midloan/export')+'" download>\u4E0B\u8F7D\u8D37\u6B3E\u53CA\u8FD8\u6B3E\u8BA1\u5212 Excel</a><a href="/app/credit-ai-postloan">\u8FDB\u5165\u8D37\u540E\u7BA1\u7406</a></div>` : `${mlGrid([["\u5BA2\u6237", ml.terms.customer], ["\u786E\u8BA4\u91D1\u989D", "\xA5" + mlMoney(ml.terms.amount)], ["\u671F\u9650", ml.terms.months + "\u4E2A\u6708"], ["\u53C2\u8003\u5E74\u5229\u7387", ml.terms.rate + "%"]])}<label class="wf-consent"><input id="ml-loan-ack" type="checkbox">\u5DF2\u6838\u5BF9\u653E\u6B3E\u6761\u4EF6\u5E76\u786E\u8BA4\u751F\u6210\u8D37\u6B3E\u8BB0\u5F55</label><p class="ml-muted">\u6B64\u73AF\u5883\u53EA\u751F\u6210\u4E1A\u52A1\u8BB0\u5F55\uFF0C\u4E0D\u8FDB\u884C\u771F\u5B9E\u8D44\u91D1\u5212\u8F6C\u3002</p><button data-ml-extra="disburse">\u521B\u5EFA\u8D37\u6B3E\u4E0E\u653E\u6B3E</button>`}</section>${loan ? `<section class="ml-panel"><h2>\u5206\u671F\u8FD8\u6B3E\u8BA1\u5212</h2>${mlSchedule()}</section>` : ""}`);
};
mlAllRoutes.push(mlEditRoute);
mlDraw = function() {
  if (mlAllRoutes.includes(window.__PATH__ ? window.__PATH__() : location.pathname)) render();
};
pages["/app/credit-application-snapshot"] = () => ({ title: "\u63A5\u6536\u8D37\u6B3E\u7533\u8BF7", heading: "\u63A5\u6536\u8D37\u6B3E\u7533\u8BF7", html: mlSnapshotPage() });
pages[mlEditRoute] = () => ({ title: "\u4FEE\u6539\u7533\u8BF7\u8D44\u6599", heading: "\u4FEE\u6539\u7533\u8BF7\u8D44\u6599", html: mlEditApplication() });
pages["/app/hscredit-scoring"] = () => ({ title: "\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30", heading: "\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30", html: mlScoring() });
pages["/app/credit-policy-decision"] = () => ({ title: "\u6388\u4FE1\u51C6\u5165\u4E0E\u989D\u5EA6\u6D4B\u7B97", heading: "\u6388\u4FE1\u51C6\u5165\u4E0E\u989D\u5EA6\u6D4B\u7B97", html: mlDecisionWorkbench() });
pages["/app/credit-decision-result"] = pages["/app/credit-policy-decision"];
pages["/app/credit-facility-confirmation"] = () => ({ title: "\u786E\u8BA4\u6388\u4FE1\u65B9\u6848", heading: "\u786E\u8BA4\u6388\u4FE1\u65B9\u6848", html: mlFacility() });
pages["/app/ai-contract-risk"] = () => ({ title: "\u4EBA\u5DE5\u5BA1\u6838", heading: "\u4EBA\u5DE5\u5BA1\u6838", html: mlAudit() });
pages["/app/ai-approval-opinion"] = pages["/app/ai-contract-risk"];
pages["/app/loan-disbursement"] = () => ({ title: "\u521B\u5EFA\u8D37\u6B3E\u4E0E\u653E\u6B3E", heading: "\u521B\u5EFA\u8D37\u6B3E\u4E0E\u653E\u6B3E", html: mlDisbursement() });
pages["/app/midloan-postloan"] = () => ({ title: "\u8D37\u540E\u4EA4\u63A5\u8BB0\u5F55", heading: "\u8D37\u540E\u4EA4\u63A5\u8BB0\u5F55", html: (ml == null ? void 0 : ml.loan) ? `<div class="ml"><section class="ml-panel"><h2>${esc(ml.loan.name)}</h2><p>\u6765\u81EA\u7533\u8BF7 ${esc(ml.application)}\uFF1B\u5BA2\u6237 ${esc(ml.loan.customer)}\uFF1B${esc(ml.loan.product)}\u3002\u672C\u6B21\u8D37\u6B3E\u7684\u8FD8\u6B3E\u8BA1\u5212\u5DF2\u4FDD\u5B58\u3002</p>${mlSchedule()}<a href="/app/credit-ai-midloan">\u8FD4\u56DE\u8D37\u4E2D\u5DE5\u4F5C\u53F0</a></section></div>` : "\u8BF7\u5148\u521B\u5EFA\u8D37\u6B3E\u4E0E\u653E\u6B3E\u3002" });
pages["/app/credit-risk-assessment-review"] = () => ({ title: "\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30 \xB7 \u72EC\u7ACB\u62C6\u89E3\u7248", heading: "\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30 \xB7 \u72EC\u7ACB\u62C6\u89E3\u7248", html: `<div class="ml-standalone">${mlScoring()}</div>` });
document.addEventListener("click", async (event) => {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o;
  const currentBtn = (_b = (_a = event.target).closest) == null ? void 0 : _b.call(_a, "[data-ml-intake-current]");
  if (currentBtn && !mlBusy) {
    mlBusy = true;
    mlError = "";
    mlDraw();
    try {
      const resp = await fetch(window.__API__("/api/workflow"), { cache: "no-store" });
      const d = await resp.json();
      const source = { handoff: d.handoff, ticket: d.ticket, qualification: d.qualification, documents: d.documents || [] };
      if (!source.handoff) throw Error("\u8D37\u524D\u5C1A\u672A\u5B8C\u6210\uFF0C\u8BF7\u5148\u5B8C\u6210\u8D44\u683C\u7B5B\u9009\u5E76\u751F\u6210\u8D37\u6B3E\u7533\u8BF7");
      if (!source.ticket || !Array.isArray(source.documents)) throw Error("\u8D37\u524D\u4EA4\u63A5\u6570\u636E\u4E0D\u5B8C\u6574");
      await mlRun("intake", { source });
    } catch (error) {
      mlError = error.message;
    } finally {
      mlBusy = false;
      mlDraw();
    }
    return;
  }
  const importButton = (_d = (_c = event.target).closest) == null ? void 0 : _d.call(_c, "[data-ml-import]");
  if (importButton && !mlBusy) {
    const file = (_f = (_e = document.querySelector("#ml-intake-file")) == null ? void 0 : _e.files) == null ? void 0 : _f[0];
    if (!file) {
      mlError = "\u8BF7\u9009\u62E9\u8D37\u524D\u4EA4\u63A5\u6587\u4EF6";
      mlDraw();
      return;
    }
    try {
      const source = JSON.parse(await file.text());
      if (!(source == null ? void 0 : source.handoff) || !(source == null ? void 0 : source.ticket) || !Array.isArray(source == null ? void 0 : source.documents)) throw new Error("\u4EA4\u63A5\u6587\u4EF6\u7F3A\u5C11\u7533\u8BF7\u3001\u5DE5\u5355\u6216\u6750\u6599\u4FE1\u606F");
      await mlRun("intake", { source });
      if (ml == null ? void 0 : ml.application) render();
    } catch (error) {
      mlError = error.message;
      mlDraw();
    }
    return;
  }
  if ((_h = (_g = event.target).closest) == null ? void 0 : _h.call(_g, "[data-ml-new-round]")) {
    if (mlBusy) return;
    mlBusy = true;
    mlError = "";
    mlDraw();
    try {
      ml = await mlApi("restart-score", {});
      mlScoreRevealed = false;
    } catch (error) {
      mlError = error.message;
    } finally {
      mlBusy = false;
      mlDraw();
    }
    return;
  }
  const material = (_j = (_i = event.target).closest) == null ? void 0 : _j.call(_i, "[data-ml-materials]");
  if (material) {
    const dialog = document.querySelector("#ml-document-dialog");
    if (material.dataset.mlMaterials === "open") dialog == null ? void 0 : dialog.showModal();
    else dialog == null ? void 0 : dialog.close();
    return;
  }
  const choose = (_l = (_k = event.target).closest) == null ? void 0 : _l.call(_k, "[data-ml-save-amount]");
  if (choose && !mlBusy) {
    const option = ((_m = document.querySelector('input[name="ml-amount-option"]:checked')) == null ? void 0 : _m.value) || "policy";
    const body = { option, note: ((_n = document.querySelector("#ml-amount-reason")) == null ? void 0 : _n.value.trim()) || "" };
    if (option === "manual") body.amount = (_o = document.querySelector("#ml-manual-amount")) == null ? void 0 : _o.value;
    await mlRun("choose-amount", body);
    return;
  }
});
