let ml = null, mlBusy = false, mlError = "", mlProgress = [], mlReplaying = false, mlScoreRevealed = false;
let mlPreview = null, mlPreviewBusy = false, mlPreviewEvents = [], mlPreviewError = "", mlPreviewInputs = null;
const mlRoutes = ["/app/credit-ai-midloan", "/app/hscredit-scoring", "/app/credit-policy-decision"];
const mlLabels = ["\u7533\u8BF7\u63A5\u6536", "\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30", "\u6388\u4FE1\u51C6\u5165\u4E0E\u989D\u5EA6\u6D4B\u7B97"];
async function mlApi(action, body) {
  const r = await fetch(window.__API__("/api/midloan" + (action ? "/" + action : "")) + (action ? (function(b){var s=JSON.stringify(b);return s.length<=5000?"?__payload="+encodeURIComponent(s):""})(body || {}) : ""), { method: action ? "POST" : "GET", headers: { "Content-Type": "application/json" }, body: action ? JSON.stringify(body || {}) : void 0 });
  const d = await r.json();
  if (!r.ok) throw Error(d.error || "\u64CD\u4F5C\u5931\u8D25");
  return d;
}
const mlLocked = () => {
  var _a;
  return Boolean((ml == null ? void 0 : ml.terms) || ((_a = ml == null ? void 0 : ml.decision) == null ? void 0 : _a.confirmed));
};
const mlMoney = (n) => Number(n || 0).toLocaleString("zh-CN", { maximumFractionDigits: 2 });
function mlGrid(rows) {
  return `<div class="ml-grid">${rows.map(([k, v]) => `<div><small>${esc(k)}</small><b>${esc(v != null ? v : "\u2014")}</b></div>`).join("")}</div>`;
}
function mlNav(i) {
  return `<nav class="ml-nav">${mlLabels.map((n, k) => `<button data-ml-route="${k}" ${mlBusy || k === 1 && !(ml == null ? void 0 : ml.id) || k === 2 && !(ml == null ? void 0 : ml.score) ? "disabled" : ""} class="${k === i ? "active" : ""}"><small>0${k + 1}</small>${n}</button>`).join("")}</nav>`;
}
function mlAssistant(i) {
  var _a, _b, _c;
  const currentPath = window.__PATH__ ? window.__PATH__() : location.pathname;
  const preview = i === 1 && ["/app/hscredit-scoring", "/app/credit-risk-assessment-review"].includes(currentPath) && (mlPreview || mlPreviewBusy);
  const events = preview ? mlPreviewBusy ? mlPreviewEvents : (_a = mlPreview == null ? void 0 : mlPreview.score) == null ? void 0 : _a.events : mlBusy ? mlProgress : i === 1 ? mlScoreRevealed && ((_b = ml == null ? void 0 : ml.score) == null ? void 0 : _b.model_version) ? ml.score.events : [] : (_c = ml == null ? void 0 : ml.decision) == null ? void 0 : _c.events;
  return `<aside class="ml-assistant"><header><b>\u5206\u6790\u52A9\u624B</b><span>${mlPreviewBusy ? "\u60C5\u666F\u8BD5\u7B97\u4E2D" : mlBusy ? "\u5206\u6790\u4E2D" : preview ? "\u672C\u6B21\u60C5\u666F\u6A21\u578B\u6267\u884C\u8BB0\u5F55" : i === 1 ? "hscredit \u6A21\u578B\u6267\u884C\u8BB0\u5F55" : "\u672C\u5730\u7B56\u7565\u6267\u884C\u8BB0\u5F55"}</span></header>${(events == null ? void 0 : events.length) ? `<ol>${events.map((e) => `<li><b>${esc(e.title)}</b><p>${esc(e.detail)}</p></li>`).join("")}</ol>` : "<p>\u5F00\u59CB\u8BC4\u4F30\u540E\uFF0C\u5C55\u793A\u672C\u6B21\u6A21\u578B\u5B9E\u9645\u8BA1\u7B97\u7684\u5B57\u6BB5\u3001\u5206\u7BB1\u3001WOE \u4E0E\u9884\u6D4B\u7ED3\u679C\u3002</p>"}</aside>`;
}
function mlShell(i, body) {
  var _a, _b;
  return `<div class="ml"><header class="ml-case"><div><small>\u5F53\u524D\u8D37\u6B3E\u7533\u8BF7</small><b>${esc((ml == null ? void 0 : ml.application) || "\u7B49\u5F85\u8D37\u524D\u4EA4\u63A5")}</b></div><span>${esc(((_a = ml == null ? void 0 : ml.profile) == null ? void 0 : _a.customer_name) || "")} ${(ml == null ? void 0 : ml.loan) ? "\u6A21\u62DF\u653E\u6B3E\u5B8C\u6210" : (ml == null ? void 0 : ml.terms) ? "\u6388\u4FE1\u6761\u4EF6\u5DF2\u786E\u8BA4" : ((_b = ml == null ? void 0 : ml.decision) == null ? void 0 : _b.confirmed) ? "\u7533\u8BF7\u5DF2\u7ED3\u675F" : (ml == null ? void 0 : ml.id) ? "\u529E\u7406\u4E2D" : ""}</span></header>${mlNav(i)}${mlError ? `<p role="alert" class="wf-error">${esc(mlError)}</p>` : ""}${body}</div>`;
}
function mlIntake() {
  if (!(ml == null ? void 0 : ml.id)) return mlShell(0, `<section class="ml-panel"><h2>\u63A5\u6536\u8D37\u524D\u7533\u8BF7</h2><p>\u4ECE\u8D37\u524D\u5DF2\u5B8C\u6210\u7684\u7533\u8BF7\u4E2D\u8BFB\u53D6\u5BA2\u6237\u8D44\u6599\u3001\u786E\u8BA4\u4EA7\u54C1\u4E0E\u8D44\u683C\u7ED3\u679C\u3002</p><button data-ml-action="intake" ${mlBusy ? "disabled" : ""}>\u63A5\u6536\u8D37\u524D\u5DE5\u5355</button></section>`);
  const p = ml.profile;
  return mlShell(0, `<section class="ml-panel"><h2>\u7533\u8BF7\u4FE1\u606F</h2>${mlGrid([["\u5BA2\u6237", p.customer_name], ["\u4EA7\u54C1", ml.product.name], ["\u7533\u8BF7\u91D1\u989D", "\xA5" + mlMoney(p.loan_amount)], ["\u671F\u9650", p.repayment_periods + "\u4E2A\u6708"], ["\u8D37\u524D\u5DE5\u5355", ml.ticket], ["\u4EA4\u63A5\u65F6\u95F4", ml.source_time]])}<div class="ml-actions"><button data-ml-route="1">\u8FDB\u5165\u4FE1\u7528\u8BC4\u4F30</button><button data-ml-action="intake">\u8BFB\u53D6\u6700\u65B0\u8D37\u524D\u5DE5\u5355</button></div></section><section class="ml-panel"><h3>\u8D37\u4E2D\u529E\u7406\u6D41\u7A0B</h3><p>\u4FE1\u7528\u8BC4\u4F30 \u2192 \u6388\u4FE1\u51B3\u7B56 \u2192 \u4EBA\u5DE5\u590D\u6838\u6216\u6761\u4EF6\u786E\u8BA4 \u2192 \u5408\u540C\u98CE\u9669\u89E3\u8BFB \u2192 \u5BA1\u6279\u610F\u89C1 \u2192 \u521B\u5EFA\u8D37\u6B3E\u4E0E\u6A21\u62DF\u653E\u6B3E</p></section>`);
}
function mlInputs() {
  return `<details class="ml-inputs"><summary>\u8C03\u6574\u8BC4\u4F30\u60C5\u666F</summary><p>\u4FEE\u6539\u4EC5\u7528\u4E8E\u5F53\u524D\u8D37\u4E2D\u60C5\u666F\uFF0C\u539F\u59CB\u8D37\u524D\u7533\u8BF7\u4FDD\u6301\u53EF\u8FFD\u6EAF\u3002\u4FDD\u5B58\u540E\u9700\u8981\u91CD\u65B0\u8BC4\u4F30\u3002</p><div class="wf-fields">${Object.keys(wfLabels).filter((k) => ["annual_income", "monthly_debt", "work_years", "credit_years", "prior_default", "loan_amount", "repayment_periods"].includes(k)).map((k) => `<label>${wfLabels[k]}<input type="number" min="0" data-ml-field="${k}" value="${ml.profile[k]}" ${mlLocked() || mlBusy ? "disabled" : ""}></label>`).join("")}</div><button data-ml-action="edit" ${mlLocked() || mlBusy ? "disabled" : ""}>\u4FDD\u5B58\u60C5\u666F\u6761\u4EF6</button></details>`;
}
function mlScenario() {
  var _a;
  const fields = [["annual_income", "\u5E74\u6536\u5165\uFF08\u5143\uFF09"], ["monthly_debt", "\u6708\u56FA\u5B9A\u8D1F\u503A\uFF08\u5143\uFF09"], ["credit_years", "\u4FE1\u7528\u5386\u53F2\uFF08\u5E74\uFF09"], ["prior_default", "\u5386\u53F2\u8FDD\u7EA6\u6B21\u6570"], ["loan_amount", "\u7533\u8BF7\u91D1\u989D\uFF08\u5143\uFF09"]];
  const inputs = mlPreviewInputs || ml.profile;
  const s = mlPreview == null ? void 0 : mlPreview.score, base = mlPreview == null ? void 0 : mlPreview.baseline;
  const delta = s && base ? s.model_score - base.model_score : null;
  return `<section class="ml-panel ml-scenario"><h2>\u8C03\u6574\u6761\u4EF6\uFF0C\u67E5\u770B\u6A21\u578B\u5982\u4F55\u53D8\u5316</h2><p class="ml-muted">\u8FD9\u91CC\u4F7F\u7528\u5F53\u524D\u5DE5\u5355\u8D44\u6599\u8BD5\u7B97\u3002\u4FEE\u6539\u4E0B\u65B9\u6570\u503C\u5E76\u70B9\u51FB\u201C\u8FD0\u884C\u60C5\u666F\u8BD5\u7B97\u201D\uFF0C\u4E0D\u4F1A\u6539\u52A8\u6B63\u5F0F\u7533\u8BF7\u6216\u5DF2\u4FDD\u5B58\u7684\u8BC4\u4F30\u7ED3\u679C\u3002</p><div class="ml-scenario-fields">${fields.map(([key, label]) => `<label>${label}<input type="number" min="0" step="any" data-ml-preview-field="${key}" value="${esc(inputs[key])}" ${mlPreviewBusy ? "disabled" : ""}></label>`).join("")}</div><div class="ml-actions"><button data-ml-preview="run" ${mlPreviewBusy ? "disabled" : ""}>${mlPreviewBusy ? "\u6A21\u578B\u8BA1\u7B97\u4E2D\u2026" : "\u8FD0\u884C\u60C5\u666F\u8BD5\u7B97"}</button><button data-ml-preview="reset" ${mlPreviewBusy ? "disabled" : ""}>\u6062\u590D\u5DE5\u5355\u6570\u503C</button></div>${mlPreviewError ? `<p role="alert" class="wf-error">${esc(mlPreviewError)}</p>` : ""}${s ? `<div class="ml-scenario-result" aria-live="polite"><h3>\u672C\u6B21\u8BD5\u7B97\u7ED3\u679C</h3><div class="ml-score"><strong>${s.model_score}<small> / 850</small></strong><b>${delta === null ? "\u6B63\u5F0F\u5DE5\u5355\u5C1A\u65E0\u57FA\u51C6\u8BC4\u4F30" : `\u76F8\u5BF9\u5DF2\u4FDD\u5B58\u8BC4\u5206 ${delta > 0 ? "+" : ""}${delta} \u5206`}</b></div><p>\u7B56\u7565\u7528\u6307\u6570 ${s.total}/100\uFF1B\u6A21\u578B\u9884\u6D4B\u503C ${(s.demo_risk_probability * 100).toFixed(2)}%</p><table class="ml-table"><thead><tr><th>\u53D8\u91CF</th><th>\u8F93\u5165</th><th>\u5206\u7BB1</th><th>WOE</th><th>\u98CE\u9669\u5F71\u54CD</th></tr></thead><tbody>${s.trace.map((x) => `<tr><td>${esc(x.label)}</td><td>${esc(x.input)}</td><td>${esc(x.bin)}</td><td>${esc(x.woe)}</td><td>${x.log_odds_contribution > 0 ? "\u4E0A\u5347" : x.log_odds_contribution < 0 ? "\u4E0B\u964D" : "\u4E2D\u6027"}</td></tr>`).join("")}</tbody></table>${((_a = s.out_of_range) == null ? void 0 : _a.length) ? `<p>\u8BAD\u7EC3\u8303\u56F4\u5916\uFF0C\u9700\u4EBA\u5DE5\u590D\u6838\uFF1A${s.out_of_range.map(esc).join("\u3001")}</p>` : ""}<p class="ml-muted">\u8BD5\u7B97\u7ED3\u679C\u672A\u4FDD\u5B58\u3002\u82E5\u8981\u6539\u53D8\u6B63\u5F0F\u8BC4\u4F30\uFF0C\u8BF7\u8FD4\u56DE\u7533\u8BF7\u5DE5\u5355\u6838\u5BF9\u5E76\u4FEE\u6B63\u8D44\u6599\u3002</p></div>` : ""}</section>`;
}
function mlScoring() {
  var _a, _b, _c, _d;
  if (!(ml == null ? void 0 : ml.id)) return mlIntake();
  const s = mlBusy || !mlScoreRevealed ? null : ((_a = ml.score) == null ? void 0 : _a.model_version) ? ml.score : null;
  const trace = (s == null ? void 0 : s.trace) || [];
  const modelResult = s ? `<section class="ml-panel ml-model-result" aria-live="polite"><h2>\u672C\u6B21\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30\u7ED3\u679C</h2><div class="ml-score"><strong>${s.model_score}<small> / 850</small></strong><b>${esc(s.grade)}</b></div>${mlGrid([["\u7533\u8BF7\u7F16\u53F7", ml.application], ["\u6A21\u578B\u7248\u672C", s.model_version], ["\u8F93\u5165\u7248\u672C", s.revision], ["\u7B56\u7565\u7528\u6307\u6570", s.total + " / 100"], ["\u6F14\u793A\u6A21\u578B\u9884\u6D4B\u503C", (s.demo_risk_probability * 100).toFixed(2) + "%"]])}<p class="ml-muted">\u6A21\u578B\u4F7F\u7528\u5408\u6210\u6837\u672C\u8BAD\u7EC3\uFF1B\u9884\u6D4B\u503C\u4E0D\u4EE3\u8868\u771F\u5B9E\u5BA2\u6237\u8FDD\u7EA6\u6982\u7387\uFF0C\u4E5F\u4E0D\u5355\u72EC\u6784\u6210\u5BA1\u6279\u7ED3\u8BBA\u3002\u7B56\u7565\u7528\u6307\u6570 = clamp(round((\u6A21\u578B\u8BC4\u5206 \u2212 300) \xF7 5.2), 0, 100)\uFF0C\u7528\u4E8E\u672C\u6F14\u793A\u7684\u540E\u7EED\u7B56\u7565\u3002</p><div class="ml-actions"><button type="button" data-ml-view="start">\u8FD4\u56DE\u8BC4\u4F30\u64CD\u4F5C</button></div></section>` : "";
  const modelTrace = s ? `<section class="ml-panel ml-model-trace"><h2>\u53D8\u91CF\u5206\u7BB1\u3001WOE \u4E0E\u5F71\u54CD\u65B9\u5411</h2><table class="ml-table"><thead><tr><th>\u53D8\u91CF</th><th>\u8F93\u5165</th><th>\u5206\u7BB1</th><th>WOE</th><th>\u5BF9\u98CE\u9669\u7684\u5F71\u54CD</th></tr></thead><tbody>${trace.map((x) => `<tr><td>${esc(x.label)}</td><td>${x.input}</td><td>${esc(x.bin)}</td><td>${x.woe}</td><td>${x.log_odds_contribution > 0 ? "\u98CE\u9669\u4E0A\u5347" : x.log_odds_contribution < 0 ? "\u98CE\u9669\u4E0B\u964D" : "\u5F71\u54CD\u4E2D\u6027"}\uFF08${x.log_odds_contribution > 0 ? "+" : ""}${x.log_odds_contribution}\uFF09</td></tr>`).join("")}</tbody></table>${((_b = s.out_of_range) == null ? void 0 : _b.length) ? `<p>\u987B\u4EBA\u5DE5\u590D\u6838\uFF1A${s.out_of_range.map(esc).join("\u3001")}</p>` : ""}${((_c = s.missing) == null ? void 0 : _c.length) ? `<p>\u9700\u8865\u5145\u6838\u5BF9\u7684\u6750\u6599\uFF1A${s.missing.map(esc).join("\u3001")}</p>` : ""}<div class="ml-actions"><a class="ml-button" href="/app/credit-policy-decision">\u8FDB\u5165\u6388\u4FE1\u51C6\u5165\u4E0E\u989D\u5EA6\u6D4B\u7B97</a></div></section>` : "";
  const startPanel = `<section class="ml-panel"><h2>\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30</h2>${mlGrid([["\u7533\u8BF7\u7F16\u53F7", ml.application], ["\u7533\u8BF7\u4EA7\u54C1", ml.product.name], ["\u7533\u8BF7\u91D1\u989D", "\xA5" + mlMoney(ml.profile.loan_amount)], ["\u6570\u636E\u7248\u672C", ml.revision]])}<p>\u7CFB\u7EDF\u8BFB\u53D6\u5DF2\u6838\u5BF9\u7684\u7533\u8BF7\u5DE5\u5355\uFF0C\u9010\u9879\u6821\u9A8C\u5B57\u6BB5\u5E76\u8C03\u7528 hscredit \u6F14\u793A\u6A21\u578B\u3002\u8D44\u6599\u6709\u8BEF\u65F6\u5148\u8FD4\u56DE\u5DE5\u5355\u4FEE\u6B63\uFF0C\u65E7\u8BC4\u4F30\u4E0E\u51B3\u7B56\u5C06\u5931\u6548\u3002</p><div class="ml-actions"><a class="ml-button" href="/app/credit-application-snapshot">\u8FD4\u56DE\u7533\u8BF7\u5DE5\u5355\u6838\u5BF9\u8D44\u6599</a><button data-ml-action="${mlLocked() ? "restart-score" : "score"}" ${mlBusy ? "disabled" : ""}>${mlBusy ? "\u6B63\u5728\u8BC4\u4F30 \xB7 \u8BF7\u67E5\u770B\u5206\u6790\u52A9\u624B" : mlLocked() ? "\u5F00\u59CB\u65B0\u4E00\u8F6E\u8BC4\u4F30" : "\u5F00\u59CB\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30"}</button>${((_d = ml == null ? void 0 : ml.score) == null ? void 0 : _d.model_version) && !mlBusy ? '<button type="button" data-ml-view="result">\u67E5\u770B\u5DF2\u4FDD\u5B58\u8BC4\u4F30\u7ED3\u679C</button>' : ""}</div>${mlLocked() ? '<p class="ml-muted">\u65B0\u4E00\u8F6E\u4FDD\u7559\u524D\u6B21\u6388\u4FE1\u53CA\u653E\u6B3E\u8BB0\u5F55\uFF0C\u5F53\u524D\u8F93\u5165\u4F1A\u91CD\u65B0\u8BC4\u5206\u3002</p>' : ""}</section>`;
  const currentPath = window.__PATH__ ? window.__PATH__() : location.pathname;
  const review = ["/app/hscredit-scoring", "/app/credit-risk-assessment-review"].includes(currentPath);
  return mlShell(1, s ? `<div class="ml-columns ml-scoring-result"><main>${modelResult}</main><div>${modelTrace}</div></div>` : `<div class="ml-columns ml-scoring-progress"><main>${startPanel}${review ? mlScenario() : ""}</main>${mlAssistant(1)}</div>`);
}
function mlDecision() {
  var _a;
  if (!(ml == null ? void 0 : ml.score)) return mlShell(2, '<section class="ml-panel">\u8BF7\u5148\u5B8C\u6210\u4FE1\u7528\u8BC4\u4F30\u3002</section>');
  const d = mlBusy ? null : ml.decision;
  return mlShell(2, `<div class="ml-columns"><main><section class="ml-panel"><h2>\u6388\u4FE1\u51B3\u7B56</h2>${mlGrid([["\u4FE1\u7528\u8BC4\u5206", (ml.score.model_score || "\u5F85\u91CD\u65B0\u8BC4\u4F30") + " / 850"], ["\u7533\u8BF7\u989D\u5EA6", "\xA5" + mlMoney(ml.profile.loan_amount)], ["\u8BC4\u4F30\u7248\u672C", ml.revision], ["\u786E\u8BA4\u4EA7\u54C1", ml.product.name]])}<button data-ml-action="decide" ${mlBusy || ml.terms || ((_a = ml.decision) == null ? void 0 : _a.confirmed) ? "disabled" : ""}>${mlBusy ? "\u6B63\u5728\u6267\u884C\u7B56\u7565" : "\u5F00\u59CB\u51B3\u7B56"}</button></section>${d ? `<section class="ml-panel"><h2>${esc(d.outcome)}${d.confirmed ? " \xB7 \u5DF2\u786E\u8BA4" : ""}</h2><p>${esc(d.reason)}</p>${mlGrid([["\u7533\u8BF7\u989D\u5EA6", "\xA5" + mlMoney(ml.profile.loan_amount)], ["\u53EF\u652F\u6301\u989D\u5EA6", "\xA5" + mlMoney(d.cap)], ["\u671F\u9650", d.months + "\u4E2A\u6708"], ["\u53C2\u8003\u5E74\u5229\u7387", d.rate + "%"]])}${!d.confirmed ? `<div class="ml-review"><h3>${d.outcome === "\u4EBA\u5DE5\u590D\u6838" ? "\u5BA1\u6279\u4EBA\u5458\u590D\u6838" : "\u786E\u8BA4\u529E\u7406\u7ED3\u679C"}</h3>${d.outcome !== "\u62D2\u7EDD" ? `<label>\u786E\u8BA4\u989D\u5EA6\uFF08\u5143\uFF09<input id="ml-amount" type="number" min="${d.minimum}" max="${d.cap}" value="${d.cap}"></label>` : ""}<label>${d.outcome === "\u62D2\u7EDD" ? "\u62D2\u7EDD\u539F\u56E0" : "\u590D\u6838\u610F\u89C1 / \u529E\u7406\u8BF4\u660E"}<textarea id="ml-note">${d.outcome === "\u62D2\u7EDD" ? esc(d.reason) : ""}</textarea></label>${d.outcome !== "\u62D2\u7EDD" ? '<label class="wf-consent"><input id="ml-ack" type="checkbox"> \u5DF2\u786E\u8BA4\u672C\u6B21\u6388\u4FE1\u6761\u4EF6</label>' : ""}<div class="ml-actions">${d.outcome !== "\u62D2\u7EDD" ? '<button data-ml-action="confirm" data-outcome="\u901A\u8FC7">\u786E\u8BA4\u6388\u4FE1\u6761\u4EF6</button>' : ""}<button data-ml-action="confirm" data-outcome="\u62D2\u7EDD">\u786E\u8BA4\u62D2\u7EDD\u5E76\u7ED3\u675F</button></div></div>` : ""}</section>` : ""}${ml.terms ? `<section class="ml-panel"><h2>\u6388\u4FE1\u6761\u4EF6\u5DF2\u786E\u8BA4</h2>${mlGrid([["\u6761\u4EF6\u5DE5\u5355", ml.terms.name], ["\u5BA2\u6237", ml.terms.customer], ["\u4EA7\u54C1", ml.terms.product], ["\u786E\u8BA4\u91D1\u989D", "\xA5" + mlMoney(ml.terms.amount)], ["\u671F\u6570", ml.terms.months], ["\u53C2\u8003\u6708\u4F9B", "\xA5" + mlMoney(ml.terms.payment)]])}<button data-ml-action="download">\u4E0B\u8F7D\u6388\u4FE1\u6761\u4EF6\u8BB0\u5F55</button><p class="ml-muted">\u5408\u540C\u3001\u5BA1\u6279\u548C\u6A21\u62DF\u653E\u6B3E\u5C06\u5728\u540E\u7EED\u7248\u672C\u63A5\u7EED\u672C\u6B21\u786E\u8BA4\u6761\u4EF6\u3002</p></section>` : ""}</main>${mlAssistant(2)}</div>`);
}
[mlIntake, mlScoring, mlDecision].forEach((f, i) => pages[mlRoutes[i]] = () => ({ title: mlLabels[i], heading: i === 0 ? "\u8D37\u4E2D\u5DE5\u4F5C\u53F0" : mlLabels[i], html: f() }));
function mlDraw() {
  if (mlRoutes.includes(window.__PATH__ ? window.__PATH__() : location.pathname)) render();
}
function mlAppendAssistantEvent(event) {
  var _a;
  const aside = document.querySelector(".ml-assistant");
  if (!aside) return false;
  const pageFlow = Boolean(aside.closest(".ml-scoring-progress"));
  const pageScroller = pageFlow ? aside.closest(".desk-main") || document.scrollingElement : null;
  const followBottom = pageFlow ? pageScroller.scrollTop + pageScroller.clientHeight >= pageScroller.scrollHeight - 100 : aside.scrollHeight - aside.scrollTop - aside.clientHeight < 80;
  let list = aside.querySelector("ol");
  if (!list) {
    (_a = aside.querySelector("p")) == null ? void 0 : _a.remove();
    list = document.createElement("ol");
    aside.appendChild(list);
  }
  const item = document.createElement("li"), title = document.createElement("b"), detail = document.createElement("p");
  title.textContent = event.title;
  detail.textContent = event.detail;
  item.append(title, detail);
  list.appendChild(item);
  if (followBottom) {
    if (pageFlow) pageScroller.scrollTop = pageScroller.scrollHeight;
    else aside.scrollTop = aside.scrollHeight;
  }
  return true;
}
async function mlRun(action, body) {
  const scoring = action === "score" || action === "restart-score";
  mlBusy = true;
  mlError = "";
  mlProgress = [];
  if (scoring) mlScoreRevealed = false;
  mlDraw();
  try {
    const next = await mlApi(action, body);
    const events = scoring ? next.score.events : action === "decide" ? next.decision.events : [];
    for (const event of events) {
      mlProgress.push(event);
      if (!scoring || !mlAppendAssistantEvent(event)) mlDraw();
      await new Promise((resolve) => setTimeout(resolve, scoring ? 650 : 160));
    }
    ml = next;
    if (scoring) mlScoreRevealed = true;
  } catch (e) {
    mlError = e.message;
  } finally {
    mlBusy = false;
    mlDraw();
  }
}
document.addEventListener("click", async (e) => {
  var _a, _b, _c, _d;
  const view = e.target.closest("[data-ml-view]");
  if (view) {
    if (mlBusy) return;
    mlScoreRevealed = view.dataset.mlView === "result" && !!((_a = ml == null ? void 0 : ml.score) == null ? void 0 : _a.model_version);
    mlDraw();
    return;
  }
  const n = e.target.closest("[data-ml-route]");
  if (n) {
    if (n.disabled || mlBusy) return;
    const i = Number(n.dataset.mlRoute);
    if (i === 1 && !(ml == null ? void 0 : ml.id) || i === 2 && !(ml == null ? void 0 : ml.score)) return;
    history.pushState({}, "", window.__ROUTE__(mlRoutes[i]));
    render();
    return;
  }
  const b = e.target.closest("[data-ml-action]");
  if (!b || b.disabled || mlBusy) return;
  const action = b.dataset.mlAction, body = {};
  if (action === "edit") document.querySelectorAll("[data-ml-field]").forEach((x) => body[x.dataset.mlField] = x.value);
  if (action === "confirm") {
    body.outcome = b.dataset.outcome;
    body.note = (_b = document.querySelector("#ml-note")) == null ? void 0 : _b.value;
    body.amount = (_c = document.querySelector("#ml-amount")) == null ? void 0 : _c.value;
    body.acknowledged = ((_d = document.querySelector("#ml-ack")) == null ? void 0 : _d.checked) === true;
  }
  if (action === "download") {
    const blob = new Blob([JSON.stringify({ application: ml.application, terms: ml.terms, score: ml.score, decision: ml.decision, history: ml.history }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url;
    a.download = ml.terms.name + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
    return;
  }
  await mlRun(action, body);
});
mlApi().then((d) => {
  ml = d;
  mlDraw();
}).catch((e) => {
  mlError = e.message;
  mlDraw();
});
const mlNodes = [
  ["/app/credit-application-snapshot", "\u63A5\u6536\u8D37\u6B3E\u7533\u8BF7", "\u63A5\u6536\u8D37\u524D\u5DE5\u5355\uFF0C\u6838\u5BF9\u5BA2\u6237\u8D44\u6599\u3001\u4EA7\u54C1\u4E0E\u6750\u6599\uFF0C\u4FDD\u7559\u7533\u8BF7\u8D44\u6599\u5FEB\u7167\u3002"],
  ["/app/hscredit-scoring", "\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30", "\u6838\u5BF9\u7533\u8BF7\u5FEB\u7167\uFF0C\u8BA1\u7B97\u507F\u503A\u3001\u5C65\u7EA6\u548C\u7A33\u5B9A\u6027\u7B49\u56E0\u7D20\uFF0C\u5F62\u6210\u53EF\u89E3\u91CA\u8BC4\u5206\u3002"],
  ["/app/credit-policy-decision", "\u6388\u4FE1\u51C6\u5165\u4E0E\u989D\u5EA6\u6D4B\u7B97", "\u9010\u9879\u6838\u5BF9\u4EA7\u54C1\u51C6\u5165\u6761\u4EF6\uFF0C\u6D4B\u7B97\u53EF\u652F\u6301\u989D\u5EA6\uFF0C\u5F62\u6210\u51B3\u7B56\u4F9D\u636E\u3002"],
  ["/app/credit-decision-result", "\u51B3\u7B56\u7ED3\u679C", "\u533A\u5206\u62D2\u7EDD\u3001\u4EBA\u5DE5\u590D\u6838\u3001\u901A\u8FC7\u6216\u964D\u989D\uFF0C\u8BB0\u5F55\u529E\u7406\u4F9D\u636E\u3002"],
  ["/app/credit-facility-confirmation", "\u786E\u8BA4\u6388\u4FE1\u65B9\u6848", "\u786E\u8BA4\u989D\u5EA6\u3001\u4EA7\u54C1\u3001\u671F\u9650\u4E0E\u5229\u7387\uFF0C\u5F62\u6210\u540E\u7EED\u5408\u540C\u7684\u7EDF\u4E00\u4F9D\u636E\u3002"],
  ["/app/ai-contract-risk", "AI \u5408\u540C\u98CE\u9669\u89E3\u8BFB", "\u9010\u6761\u5C55\u793A\u5173\u8054\u5408\u540C\uFF0C\u6838\u5BF9\u6388\u4FE1\u6761\u4EF6\u5E76\u8BB0\u5F55\u98CE\u9669\u5904\u7406\u8BF4\u660E\u3002"],
  ["/app/ai-approval-opinion", "AI \u8F85\u52A9\u5BA1\u6279\u610F\u89C1", "\u7ED3\u5408\u8BC4\u5206\u3001\u7B56\u7565\u3001\u6388\u4FE1\u4E0E\u5408\u540C\u6838\u5BF9\u7ED3\u679C\uFF0C\u7F16\u8F91\u5E76\u786E\u8BA4\u610F\u89C1\u3002"],
  ["/app/loan-disbursement", "\u521B\u5EFA\u8D37\u6B3E\u4E0E\u6A21\u62DF\u653E\u6B3E", "\u521B\u5EFA\u8D37\u6B3E\u53CA\u5206\u671F\u8BA1\u5212\uFF0C\u4FDD\u5B58\u529E\u7406\u8BB0\u5F55\u5E76\u8FDB\u5165\u8D37\u540E\u4EA4\u63A5\u3002"]
];
function mlAllowed(k) {
  var _a, _b, _c;
  return !mlBusy && (k === 0 || k === 1 && !!(ml == null ? void 0 : ml.id) || k === 2 && !!((_a = ml == null ? void 0 : ml.score) == null ? void 0 : _a.model_version) || k === 3 && !!(ml == null ? void 0 : ml.decision) || k === 4 && !!(ml == null ? void 0 : ml.decision) && ml.decision.outcome !== "\u62D2\u7EDD" || k === 5 && !!(ml == null ? void 0 : ml.terms) || k === 6 && !!((_b = ml == null ? void 0 : ml.contract) == null ? void 0 : _b.confirmed) || k === 7 && !!((_c = ml == null ? void 0 : ml.opinion) == null ? void 0 : _c.confirmed));
}
function mlDone(k) {
  var _a, _b, _c;
  return [ml == null ? void 0 : ml.id, ml == null ? void 0 : ml.score, ml == null ? void 0 : ml.decision, (_a = ml == null ? void 0 : ml.decision) == null ? void 0 : _a.confirmed, ml == null ? void 0 : ml.terms, (_b = ml == null ? void 0 : ml.contract) == null ? void 0 : _b.confirmed, (_c = ml == null ? void 0 : ml.opinion) == null ? void 0 : _c.confirmed, ml == null ? void 0 : ml.loan][k];
}
function mlLink(k, label) {
  return mlAllowed(k) ? `<a class="ml-button" href="${mlNodes[k][0]}">${esc(label || mlNodes[k][1])}</a>` : `<span class="ml-button ml-disabled">${esc(label || mlNodes[k][1])}</span>`;
}
mlNav = function() {
  return `<nav class="ml-nav ml-eight">${mlNodes.map((n, k) => mlAllowed(k) ? `<a href="${n[0]}" class="${window.__PATH__ ? window.__PATH__() : location.pathname === n[0] ? "active" : ""}"><small>${String(k + 1).padStart(2, "0")}</small>${esc(n[1])}</a>` : `<span class="ml-disabled"><small>${String(k + 1).padStart(2, "0")}</small>${esc(n[1])}</span>`).join("")}</nav>`;
};
const mlSnapshot = mlIntake;
function mlOverview() {
  var _a;
  return mlShell(0, `<section class="ml-panel"><h2>\u8D37\u4E2D\u5DE5\u4F5C\u8BF4\u660E</h2><p>\u8D37\u4E2D\u9636\u6BB5\u627F\u63A5\u8D37\u524D\u5DF2\u786E\u8BA4\u7684\u7533\u8BF7\uFF0C\u63A5\u6536\u5E76\u6838\u5BF9\u8D37\u6B3E\u7533\u8BF7\uFF0C\u5B8C\u6210\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30\u3001\u51C6\u5165\u4E0E\u5BA1\u6279\u7B56\u7565\u6267\u884C\uFF0C\u6309\u51B3\u7B56\u7ED3\u679C\u8FDB\u5165\u62D2\u7EDD\u7559\u75D5\u3001\u4EBA\u5DE5\u590D\u6838\u6216\u6388\u4FE1\u786E\u8BA4\uFF0C\u518D\u5B8C\u6210\u5408\u540C\u6838\u5BF9\u3001\u5BA1\u6279\u610F\u89C1\u4E0E\u6A21\u62DF\u653E\u6B3E\u3002</p><div class="ml-roles"><span><b>\u5BA2\u6237\u7ECF\u7406</b> \u8D44\u6599\u4E0E\u5BA2\u6237\u6C9F\u901A\u3001\u6388\u4FE1\u6761\u4EF6\u786E\u8BA4</span><span><b>\u7CFB\u7EDF\u81EA\u52A8</b> \u6570\u636E\u5FEB\u7167\u3001\u4FE1\u7528\u8BC4\u4F30\u3001\u51C6\u5165\u548C\u989D\u5EA6\u6D4B\u7B97</span><span><b>\u5BA1\u6279\u4EBA\u5458</b> \u4EBA\u5DE5\u590D\u6838\u3001\u5408\u540C\u6838\u5BF9\u4E0E\u610F\u89C1\u786E\u8BA4</span></div><div class="ml-explain"><article><h3>\u6838\u5FC3\u76EE\u6807</h3><p>\u8BA9\u6BCF\u4E00\u6B21\u8BC4\u5206\u3001\u51B3\u7B56\u548C\u786E\u8BA4\u90FD\u6709\u6570\u636E\u4F9D\u636E\uFF0C\u6700\u7EC8\u5F62\u6210\u53EF\u8FFD\u6EAF\u7684\u8D37\u6B3E\u53CA\u8FD8\u6B3E\u8BA1\u5212\u3002</p></article><article><h3>\u4E3B\u8981\u8F93\u5165</h3><p>\u8D37\u524D\u5DE5\u5355\u3001\u5BA2\u6237\u8D44\u6599\u3001\u7533\u8BF7\u91D1\u989D\u4E0E\u671F\u9650\u3001\u786E\u8BA4\u4EA7\u54C1\u3001\u8BC1\u660E\u6750\u6599\u53CA\u8D44\u683C\u7B5B\u9009\u4EA4\u63A5\u8BB0\u5F55\u3002</p></article><article><h3>\u8F93\u51FA\u4E0E\u8FB9\u754C</h3><p>\u8F93\u51FA\u51B3\u7B56\u8BB0\u5F55\u3001\u6388\u4FE1\u65B9\u6848\u3001\u5408\u540C\u6838\u5BF9\u7ED3\u679C\u3001\u5BA1\u6279\u610F\u89C1\u548C\u6A21\u62DF\u8D37\u6B3E\u3002\u672C\u5730\u89C4\u5219\u6F14\u793A\u4E0D\u8FDB\u884C\u771F\u5B9E\u653E\u6B3E\u3002</p></article></div></section><section class="ml-panel"><h2>\u8D37\u4E2D\u4E1A\u52A1\u6D41\u7A0B</h2><div class="ml-flow">${mlNodes.map((n, k) => `<article><small>0${k + 1} \xB7 ${mlDone(k) ? "\u5DF2\u5B8C\u6210" : mlAllowed(k) ? "\u53EF\u529E\u7406" : "\u5F85\u524D\u5E8F\u5B8C\u6210"}</small>${mlLink(k)}<p>${esc(n[2])}</p>${k < 7 ? '<span class="ml-arrow">\u2192</span>' : ""}</article>`).join("")}</div><div class="ml-branches"><div><b>\u62D2\u7EDD</b><p>\u4FDD\u5B58\u62D2\u7EDD\u539F\u56E0 \u2192 \u7ED3\u675F\u672C\u6B21\u7533\u8BF7</p></div><div><b>\u4EBA\u5DE5\u590D\u6838</b><p>\u67E5\u770B\u89C4\u5219\u4F9D\u636E \u2192 \u586B\u5199\u590D\u6838\u610F\u89C1 \u2192 \u786E\u8BA4\u6216\u62D2\u7EDD</p></div><div><b>\u901A\u8FC7 / \u964D\u989D</b><p>\u786E\u8BA4\u6388\u4FE1\u65B9\u6848 \u2192 \u5408\u540C\u98CE\u9669\u89E3\u8BFB \u2192 \u5BA1\u6279\u610F\u89C1 \u2192 \u6A21\u62DF\u653E\u6B3E</p></div></div><p class="ml-muted">\u6240\u6709\u8282\u70B9\u6CBF\u7528\u540C\u4E00\u7533\u8BF7\u7F16\u53F7\uFF1B\u5C1A\u672A\u5B8C\u6210\u524D\u5E8F\u529E\u7406\u7684\u8282\u70B9\u4E0D\u53EF\u8FDB\u5165\u3002\u8D44\u6599\u60C5\u666F\u53D8\u66F4\u540E\u9700\u91CD\u65B0\u8BC4\u4F30\uFF0C\u5DF2\u786E\u8BA4\u6388\u4FE1\u6761\u4EF6\u540E\u9501\u5B9A\u672C\u6B21\u8F93\u5165\u3002</p></section><section class="ml-panel"><h2>\u5F53\u524D\u529E\u7406\u8FDB\u5EA6</h2>${(ml == null ? void 0 : ml.id) ? mlGrid([["\u5BA2\u6237", ml.profile.customer_name], ["\u8D37\u524D\u5DE5\u5355", ml.ticket], ["\u4EA7\u54C1", ml.product.name], ["\u7533\u8BF7\u91D1\u989D", "\xA5" + mlMoney(ml.profile.loan_amount)], ["\u5F53\u524D\u7ED3\u679C", ml.loan ? "\u6A21\u62DF\u653E\u6B3E\u5B8C\u6210" : ml.terms ? "\u6388\u4FE1\u5DF2\u786E\u8BA4" : ((_a = ml.decision) == null ? void 0 : _a.outcome) || "\u5F85\u8BC4\u4F30"], ["\u6570\u636E\u63A5\u6536\u65F6\u95F4", ml.source_time]]) : "<p>\u8BF7\u5148\u63A5\u6536\u5DF2\u5B8C\u6210\u8D37\u524D\u4EA4\u63A5\u7684\u7533\u8BF7\u3002</p>"}<div class="ml-actions"><button data-ml-action="intake" ${mlBusy ? "disabled" : ""}>${(ml == null ? void 0 : ml.id) ? "\u8BFB\u53D6\u6700\u65B0\u8D37\u524D\u5DE5\u5355" : "\u63A5\u6536\u8D37\u524D\u5DE5\u5355"}</button>${mlLink(0, "\u67E5\u770B\u7533\u8BF7\u5FEB\u7167")}</div></section>`);
}
function mlSnapshotPage() {
  return mlShell(0, `<section class="ml-panel"><h2>\u7533\u8BF7\u65F6\u70B9\u6570\u636E</h2>${(ml == null ? void 0 : ml.id) ? `${mlGrid([["\u7533\u8BF7\u7F16\u53F7", ml.application], ["\u8D37\u524D\u5DE5\u5355", ml.ticket], ...Object.entries(ml.original).filter(([k]) => wfLabels[k]).map(([k, v]) => [wfLabels[k], v]), ["\u4EA7\u54C1", ml.product.name], ["\u63A5\u6536\u65F6\u95F4", ml.source_time]])}<h3>\u5173\u8054\u6750\u6599</h3>${(ml.documents || []).map((x) => `<p>${esc(x.name || x.filename || x.category)} \xB7 ${esc(x.status)}</p>`).join("")}<div class="ml-actions">${mlLink(1, "\u8FDB\u5165\u4FE1\u7528\u8BC4\u4F30")}</div>` : '<button data-ml-action="intake">\u63A5\u6536\u8D37\u524D\u5DE5\u5355</button>'}</section>`);
}
mlSnapshotPage = function() {
  var _a, _b;
  const p = ml == null ? void 0 : ml.profile;
  const fields = p ? Object.entries(wfLabels).filter(([k]) => Object.prototype.hasOwnProperty.call(p, k)).map(([k, label]) => {
    var _a2;
    const value = (_a2 = p[k]) != null ? _a2 : "";
    if (k === "customer_segment") return `<label>${esc(label)}<select data-ml-correction="${k}"><option value="salaried" ${value === "salaried" ? "selected" : ""}>\u53D7\u85AA\u5BA2\u6237</option><option value="business" ${value === "business" ? "selected" : ""}>\u7ECF\u8425\u5BA2\u6237</option></select></label>`;
    const numeric = ["annual_income", "monthly_debt", "work_years", "credit_years", "prior_default", "loan_amount", "repayment_periods"].includes(k);
    return `<label>${esc(label)}<input data-ml-correction="${k}" type="${numeric ? "number" : "text"}" ${numeric ? 'min="0" step="any"' : ""} value="${esc(value)}"></label>`;
  }).join("") : "";
  const correctionAllowed = !!p && !(ml == null ? void 0 : ml.terms) && !((_a = ml == null ? void 0 : ml.decision) == null ? void 0 : _a.confirmed);
  return mlShell(0, `<section class="ml-panel"><h2>\u63A5\u6536\u8D37\u6B3E\u7533\u8BF7</h2><p>\u63A5\u6536\u8D37\u524D\u5DF2\u786E\u8BA4\u7684\u7533\u8BF7\u8D44\u6599\uFF0C\u6838\u5BF9\u540E\u8FDB\u5165\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30\u3002\u4EE5\u4E0B\u4E3A\u672C\u8F6E\u529E\u7406\u6570\u636E\uFF1B\u539F\u59CB\u8D37\u524D\u4EA4\u63A5\u5FEB\u7167\u4FDD\u7559\u7528\u4E8E\u8FFD\u6EAF\u3002</p>${p ? `${mlGrid([["\u7533\u8BF7\u7F16\u53F7", ml.application], ["\u8D37\u524D\u5DE5\u5355", ml.ticket], ["\u6570\u636E\u7248\u672C", ml.revision], ["\u5BA2\u6237", p.customer_name], ["\u786E\u8BA4\u4EA7\u54C1", ml.product.name], ["\u63A5\u6536\u65F6\u95F4", ml.source_time]])}<h3>\u7533\u8BF7\u8D44\u6599\u6838\u5BF9</h3><div class="wf-fields">${fields}</div><h3>\u5173\u8054\u6750\u6599</h3>${(ml.documents || []).map((x) => `<p>${esc(x.name || x.filename || x.category)} \xB7 ${esc(x.status)}</p>`).join("") || "<p>\u6682\u65E0\u5173\u8054\u6750\u6599</p>"}<div class="ml-actions">${correctionAllowed ? '<label>\u4FEE\u6B63\u539F\u56E0<input id="ml-correction-reason" placeholder="\u4F8B\u5982\uFF1A\u5BA2\u6237\u6838\u5BF9\u540E\u66F4\u6B63\u6708\u56FA\u5B9A\u8D1F\u503A"></label><button data-ml-correct="save">\u4FDD\u5B58\u5DE5\u5355\u4FEE\u6B63</button>' : "<p>\u672C\u8F6E\u6388\u4FE1\u7ED3\u679C\u5DF2\u786E\u8BA4\uFF1B\u5982\u9700\u4FEE\u6B63\uFF0C\u8BF7\u5148\u5728\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30\u9875\u5F00\u542F\u65B0\u4E00\u8F6E\u3002</p>"}</div>${((_b = ml.corrections) == null ? void 0 : _b.length) ? `<details><summary>\u67E5\u770B\u4FEE\u6B63\u8BB0\u5F55\uFF08${ml.corrections.length}\uFF09</summary>${ml.corrections.map((c) => `<p>${esc(c.time)} \xB7 \u7248\u672C ${c.revision} \xB7 ${esc(c.reason)} \xB7 ${Object.keys(c.changes).map((k) => esc(wfLabels[k] || k)).join("\u3001")}</p>`).join("")}</details>` : ""}<div class="ml-actions">${mlLink(1, "\u8FDB\u5165\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30")}</div>` : '<button data-ml-action="intake">\u63A5\u6536\u8D37\u524D\u5DE5\u5355</button>'}</section>`);
};
document.addEventListener("click", async (e) => {
  var _a;
  if (!e.target.closest("[data-ml-correct]") || mlBusy) return;
  const body = { reason: ((_a = document.querySelector("#ml-correction-reason")) == null ? void 0 : _a.value) || "" };
  document.querySelectorAll("[data-ml-correction]").forEach((x) => body[x.dataset.mlCorrection] = x.value);
  const categories = {};
  document.querySelectorAll("[data-ml-document-category]").forEach((x) => categories[x.dataset.mlDocumentCategory] = x.value);
  if (Object.keys(categories).length) body.document_categories = categories;
  await mlRun("correct-application", body);
});
const mlCombinedDecision = mlDecision;
function mlStrategy() {
  var _a, _b;
  return mlShell(2, `<div class="ml-columns"><section class="ml-panel"><h2>\u6388\u4FE1\u51C6\u5165\u4E0E\u989D\u5EA6\u6D4B\u7B97</h2>${((_a = ml == null ? void 0 : ml.score) == null ? void 0 : _a.model_version) ? `${mlGrid([["\u5BA2\u6237", ml.profile.customer_name], ["\u4FE1\u7528\u8BC4\u5206", (ml.score.model_score || "\u5F85\u91CD\u65B0\u8BC4\u4F30") + " / 850"], ["\u7533\u8BF7\u989D\u5EA6", "\xA5" + mlMoney(ml.profile.loan_amount)], ["\u4EA7\u54C1", ml.product.name]])}<button data-ml-action="decide" ${mlBusy || ((_b = ml.decision) == null ? void 0 : _b.confirmed) ? "disabled" : ""}>\u6267\u884C\u51C6\u5165\u4E0E\u989D\u5EA6\u6D4B\u7B97</button>${ml.decision ? `<p>\u7B56\u7565\u7ED3\u679C\uFF1A${esc(ml.decision.outcome)} \xB7 ${esc(ml.decision.reason)}</p>${mlLink(3, "\u67E5\u770B\u51B3\u7B56\u7ED3\u679C")}` : ""}` : "\u8BF7\u5148\u5B8C\u6210\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30\u3002"}</section>${mlAssistant(2)}</div>`);
}
function mlResult() {
  const d = ml == null ? void 0 : ml.decision;
  return mlShell(2, `<section class="ml-panel"><h2>\u51B3\u7B56\u7ED3\u679C</h2>${d ? `<h3>${esc(d.outcome)}${d.confirmed ? " \xB7 \u5DF2\u786E\u8BA4" : ""}</h3><p>${esc(d.reason)}</p>${mlGrid([["\u7533\u8BF7\u989D\u5EA6", "\xA5" + mlMoney(ml.profile.loan_amount)], ["\u53EF\u652F\u6301\u989D\u5EA6", "\xA5" + mlMoney(d.cap)]])}${d.outcome === "\u62D2\u7EDD" ? d.confirmed ? `<p>\u62D2\u7EDD\u539F\u56E0\u5DF2\u4FDD\u5B58\uFF1A${esc(d.note)}</p><p>\u672C\u6B21\u7533\u8BF7\u5DF2\u7ED3\u675F\u3002</p>` : `<label>\u62D2\u7EDD\u539F\u56E0<textarea id="ml-note">${esc(d.reason)}</textarea></label><button data-ml-action="confirm" data-outcome="\u62D2\u7EDD">\u4FDD\u5B58\u62D2\u7EDD\u539F\u56E0\u5E76\u7ED3\u675F\u7533\u8BF7</button>` : `<p>${d.outcome === "\u4EBA\u5DE5\u590D\u6838" ? "\u672C\u6B21\u9700\u8981\u5BA1\u6279\u4EBA\u5458\u586B\u5199\u590D\u6838\u610F\u89C1\uFF0C\u672A\u786E\u8BA4\u524D\u4E0D\u5F97\u8FDB\u5165\u5408\u540C\u73AF\u8282\u3002" : "\u6309\u5F53\u524D\u7B56\u7565\u989D\u5EA6\u8FDB\u5165\u6388\u4FE1\u65B9\u6848\u786E\u8BA4\u3002"}</p>${mlLink(4, d.outcome === "\u4EBA\u5DE5\u590D\u6838" ? "\u8FDB\u884C\u4EBA\u5DE5\u590D\u6838\u4E0E\u6388\u4FE1\u786E\u8BA4" : "\u786E\u8BA4\u6388\u4FE1\u65B9\u6848")}`}` : "\u8BF7\u5148\u6267\u884C\u5BA1\u6279\u7B56\u7565\u3002"}</section>`);
}
function mlFacility() {
  if (!(ml == null ? void 0 : ml.decision) || ml.decision.outcome === "\u62D2\u7EDD") return mlShell(2, '<section class="ml-panel">\u5F53\u524D\u7533\u8BF7\u4E0D\u80FD\u8FDB\u5165\u6388\u4FE1\u786E\u8BA4\u3002</section>');
  return mlCombinedDecision().replace(/<p class="ml-muted">合同、审批和放款将在后续版本接续本次确认条件。<\/p>/, mlLink(5, "\u8FDB\u5165\u5408\u540C\u98CE\u9669\u89E3\u8BFB"));
}
function mlContract() {
  const c = ml == null ? void 0 : ml.contract;
  return mlShell(2, `<section class="ml-panel"><h2>\u5408\u540C\u98CE\u9669\u89E3\u8BFB</h2>${!(ml == null ? void 0 : ml.terms) ? "\u8BF7\u5148\u786E\u8BA4\u6388\u4FE1\u65B9\u6848\u3002" : `${mlGrid([["\u5BA2\u6237", ml.terms.customer], ["\u6388\u4FE1\u65B9\u6848", ml.terms.name], ["\u91D1\u989D", "\xA5" + mlMoney(ml.terms.amount)], ["\u4EA7\u54C1", ml.terms.product]])}${!c ? '<button data-ml-action="contract">\u751F\u6210\u6F14\u793A\u5408\u540C\u5E76\u6838\u5BF9</button>' : `<p>\u5408\u540C\u7F16\u53F7\uFF1A${esc(c.name)}</p><div class="ml-upload"><h3>\u4E0A\u4F20\u5408\u540C\u6750\u6599\u5E76\u6838\u5BF9</h3><p>\u652F\u6301 PDF\u3001DOCX\u3001TXT\u3001JPG\u3001PNG\uFF0C\u5355\u4EFD\u4E0D\u8D85\u8FC7 15MB\u3002\u89E3\u6790\u7ED3\u679C\u53EA\u7528\u4E8E\u672C\u6B21\u5408\u540C\u6838\u5BF9\u3002</p>${!c.confirmed ? '<input type="file" id="ml-contract-file" accept=".pdf,.docx,.txt,.jpg,.jpeg,.png">' : ""}${c.uploaded ? `<p>\u5DF2\u89E3\u6790\uFF1A${esc(c.uploaded.name)} \xB7 ${esc(c.uploaded.parser)}</p><div class="ml-preview">${esc(c.uploaded.preview)}</div><p>${c.uploaded.issues.length ? "\u9700\u4EBA\u5DE5\u6838\u5B9E\uFF1A" + c.uploaded.issues.map(esc).join("\uFF1B") : "\u501F\u6B3E\u4EBA\u3001\u91D1\u989D\u3001\u671F\u9650\u3001\u5229\u7387\u5747\u5DF2\u5728\u6587\u6863\u6587\u5B57\u4E2D\u627E\u5230\uFF1B\u4ECD\u9700\u4EBA\u5DE5\u6838\u5BF9\u539F\u4EF6\u3002"}</p>` : ""}</div>${c.clauses.map((x) => `<article class="ml-clause"><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></article>`).join("")}<h3>\u9700\u8981\u5173\u6CE8\u7684\u6761\u6B3E</h3><ul>${c.risks.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${c.confirmed ? `<p>\u5904\u7406\u8BF4\u660E\uFF1A${esc(c.note)}</p>${mlLink(6, "\u8FDB\u5165\u5BA1\u6279\u610F\u89C1")}` : '<label>\u98CE\u9669\u5904\u7406\u8BF4\u660E<textarea id="ml-contract-note" placeholder="\u586B\u5199\u672C\u6B21\u6F14\u793A\u4E2D\u7684\u6838\u5BF9\u610F\u89C1\u53CA\u672A\u7EA6\u5B9A\u6761\u6B3E\u5904\u7406\u8BF4\u660E"></textarea></label><label class="wf-consent"><input id="ml-contract-ack" type="checkbox">\u5DF2\u6838\u5BF9\u6761\u6B3E\u4E0E\u6388\u4FE1\u65B9\u6848\uFF0C\u672C\u6B21\u4EC5\u7EE7\u7EED\u672C\u5730\u6F14\u793A</label><button data-ml-extra="contract-confirm">\u786E\u8BA4\u5408\u540C\u6838\u5BF9</button>'}`}`}</section>`);
}
function mlOpinion() {
  var _a;
  const o = ml == null ? void 0 : ml.opinion;
  return mlShell(2, `<section class="ml-panel"><h2>\u8F85\u52A9\u5BA1\u6279\u610F\u89C1</h2>${!((_a = ml == null ? void 0 : ml.contract) == null ? void 0 : _a.confirmed) ? "\u8BF7\u5148\u786E\u8BA4\u5408\u540C\u6838\u5BF9\u7ED3\u679C\u3002" : !o ? '<button data-ml-action="opinion">\u751F\u6210\u5BA1\u6279\u610F\u89C1\u8349\u7A3F</button>' : `<label>\u5BA1\u6279\u610F\u89C1<textarea id="ml-opinion-text" ${o.confirmed ? "readonly" : ""}>${esc(o.text)}</textarea></label>${o.confirmed ? mlLink(7, "\u521B\u5EFA\u8D37\u6B3E\u4E0E\u6A21\u62DF\u653E\u6B3E") : '<label class="wf-consent"><input id="ml-opinion-ack" type="checkbox">\u4EE5\u6F14\u793A\u5BA1\u6279\u4EBA\u5458\u8EAB\u4EFD\u786E\u8BA4\u4EE5\u4E0A\u610F\u89C1</label><button data-ml-extra="opinion-confirm">\u786E\u8BA4\u5BA1\u6279\u610F\u89C1</button>'}`}</section>`);
}
function mlSchedule() {
  return `<table class="ml-table"><thead><tr><th>\u671F\u6570</th><th>\u672C\u91D1</th><th>\u5229\u606F</th><th>\u5E94\u8FD8\u91D1\u989D</th><th>\u5269\u4F59\u672C\u91D1</th></tr></thead><tbody>${ml.loan.schedule.map((x) => `<tr>${[x.period, mlMoney(x.principal), mlMoney(x.interest), mlMoney(x.payment), mlMoney(x.balance)].map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
function mlDisbursement() {
  var _a;
  const l = ml == null ? void 0 : ml.loan;
  return mlShell(2, `<section class="ml-panel"><h2>\u521B\u5EFA\u8D37\u6B3E\u4E0E\u6A21\u62DF\u653E\u6B3E</h2>${!((_a = ml == null ? void 0 : ml.opinion) == null ? void 0 : _a.confirmed) ? "\u8BF7\u5148\u786E\u8BA4\u5BA1\u6279\u610F\u89C1\u3002" : l ? `${mlGrid([["\u8D37\u6B3E\u7F16\u53F7", l.name], ["\u6765\u6E90\u7533\u8BF7", l.application], ["\u5BA2\u6237", l.customer], ["\u4EA7\u54C1", l.product], ["\u91D1\u989D", "\xA5" + mlMoney(l.amount)], ["\u72B6\u6001", l.status]])}<div class="ml-actions"><button data-ml-extra="export-loan">\u4E0B\u8F7D\u8D37\u6B3E\u53CA\u8FD8\u6B3E\u8BA1\u5212</button><a href="/app/midloan-postloan">\u67E5\u770B\u8D37\u540E\u4EA4\u63A5\u8BB0\u5F55</a></div>` : `${mlGrid([["\u5BA2\u6237", ml.terms.customer], ["\u786E\u8BA4\u91D1\u989D", "\xA5" + mlMoney(ml.terms.amount)], ["\u671F\u9650", ml.terms.months + "\u4E2A\u6708"], ["\u53C2\u8003\u5E74\u5229\u7387", ml.terms.rate + "%"]])}<label class="wf-consent"><input id="ml-loan-ack" type="checkbox">\u786E\u8BA4\u6A21\u62DF\u653E\u6B3E\uFF0C\u4E0D\u53D1\u751F\u771F\u5B9E\u8D44\u91D1\u5212\u8F6C</label><button data-ml-extra="disburse">\u786E\u8BA4\u5E76\u751F\u6210\u8D37\u6B3E</button>`}</section>${l ? `<section class="ml-panel"><h2>\u5206\u671F\u8FD8\u6B3E\u8BA1\u5212</h2>${mlSchedule()}</section>` : ""}`);
}
const mlAllRoutes = ["/app/credit-ai-midloan", ...mlNodes.map((n) => n[0]), "/app/midloan-postloan"];
mlDraw = function() {
  if (mlAllRoutes.includes(window.__PATH__ ? window.__PATH__() : location.pathname)) render();
};
pages["/app/credit-ai-midloan"] = () => ({ title: "\u4FE1\u8D37 AI \u8D37\u4E2D", heading: "\u4FE1\u8D37 AI \u8D37\u4E2D", html: blockMount("\u4FE1\u8D37AI\u8D37\u4E2D\u6D41\u7A0B") });
[mlSnapshotPage, mlScoring, mlStrategy, mlResult, mlFacility, mlContract, mlOpinion, mlDisbursement].forEach((f, k) => pages[mlNodes[k][0]] = () => ({ title: mlNodes[k][1], heading: mlNodes[k][1], html: f() }));
pages["/app/midloan-postloan"] = () => ({ title: "\u8D37\u540E\u4EA4\u63A5\u8BB0\u5F55", heading: "\u8D37\u540E\u4EA4\u63A5\u8BB0\u5F55", html: (ml == null ? void 0 : ml.loan) ? `<div class="ml"><section class="ml-panel"><h2>${esc(ml.loan.name)}</h2><p>\u6765\u81EA\u7533\u8BF7 ${esc(ml.application)}\uFF1B\u5BA2\u6237 ${esc(ml.loan.customer)}\uFF1B${esc(ml.loan.product)}\u3002\u672C\u6B21\u6A21\u62DF\u8D37\u6B3E\u7684\u8FD8\u6B3E\u8BA1\u5212\u5DF2\u4FDD\u5B58\u3002</p>${mlSchedule()}<a href="/app/credit-ai-midloan">\u8FD4\u56DE\u8D37\u4E2D\u5DE5\u4F5C\u53F0</a></section></div>` : "\u8BF7\u5148\u5B8C\u6210\u6A21\u62DF\u653E\u6B3E\u3002" });
document.addEventListener("click", async (e) => {
  const n = e.target.closest("[data-ml-node]");
  if (n) {
    const k = Number(n.dataset.mlNode);
    if (!mlAllowed(k)) return;
    history.pushState({}, "", window.__ROUTE__(mlNodes[k][0]));
    render();
    return;
  }
  const b = e.target.closest("[data-ml-extra]");
  if (!b || mlBusy) return;
  const a = b.dataset.mlExtra;
  let body = {};
  if (a === "contract-confirm") body = { note: document.querySelector("#ml-contract-note").value, acknowledged: document.querySelector("#ml-contract-ack").checked };
  if (a === "opinion-confirm") body = { text: document.querySelector("#ml-opinion-text").value, acknowledged: document.querySelector("#ml-opinion-ack").checked };
  if (a === "disburse") body = { acknowledged: document.querySelector("#ml-loan-ack").checked };
  if (a === "export-loan") {
    const url = URL.createObjectURL(new Blob([JSON.stringify(ml, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = ml.loan.name + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
    return;
  }
  await mlRun(a, body);
});
mlFacility = function() {
  const d = ml == null ? void 0 : ml.decision, t = ml == null ? void 0 : ml.terms;
  if (!d || d.outcome === "\u62D2\u7EDD") return mlShell(2, '<section class="ml-panel">\u5F53\u524D\u7533\u8BF7\u4E0D\u80FD\u8FDB\u5165\u6388\u4FE1\u786E\u8BA4\u3002</section>');
  return mlShell(2, `<section class="ml-panel"><h2>\u786E\u8BA4\u6388\u4FE1\u65B9\u6848</h2>${mlGrid([["\u5BA2\u6237", ml.profile.customer_name], ["\u4EA7\u54C1", ml.product.name], ["\u7533\u8BF7\u989D\u5EA6", "\xA5" + mlMoney(ml.profile.loan_amount)], ["\u53EF\u652F\u6301\u989D\u5EA6", "\xA5" + mlMoney(d.cap)], ["\u671F\u9650", d.months + "\u4E2A\u6708"], ["\u53C2\u8003\u5E74\u5229\u7387", d.rate + "%"]])}${t ? `<h3>\u6388\u4FE1\u6761\u4EF6\u5DF2\u786E\u8BA4</h3>${mlGrid([["\u6761\u4EF6\u5DE5\u5355", t.name], ["\u786E\u8BA4\u91D1\u989D", "\xA5" + mlMoney(t.amount)], ["\u53C2\u8003\u6708\u4F9B", "\xA5" + mlMoney(t.payment)], ["\u529E\u7406\u610F\u89C1", t.note || "\u6309\u7B56\u7565\u6761\u4EF6\u786E\u8BA4"]])}<div class="ml-actions"><button data-ml-action="download">\u4E0B\u8F7D\u6388\u4FE1\u6761\u4EF6\u8BB0\u5F55</button>${mlLink(5, "\u8FDB\u5165\u5408\u540C\u98CE\u9669\u89E3\u8BFB")}</div>` : `<p>${esc(d.reason)}</p><label>\u786E\u8BA4\u989D\u5EA6\uFF08\u5143\uFF09<input id="ml-amount" type="number" min="${d.minimum}" max="${d.cap}" value="${d.cap}"></label><label>${d.outcome === "\u4EBA\u5DE5\u590D\u6838" ? "\u5BA1\u6279\u4EBA\u5458\u590D\u6838\u610F\u89C1\uFF08\u5FC5\u586B\uFF09" : "\u529E\u7406\u8BF4\u660E"}<textarea id="ml-note"></textarea></label><label class="wf-consent"><input id="ml-ack" type="checkbox">\u5DF2\u786E\u8BA4\u672C\u6B21\u6388\u4FE1\u6761\u4EF6</label><div class="ml-actions"><button data-ml-action="confirm" data-outcome="\u901A\u8FC7">\u786E\u8BA4\u6388\u4FE1\u6761\u4EF6</button><button data-ml-action="confirm" data-outcome="\u62D2\u7EDD">\u62D2\u7EDD\u5E76\u7ED3\u675F\u7533\u8BF7</button></div>`}</section>`);
};
pages["/app/credit-facility-confirmation"] = () => ({ title: "\u786E\u8BA4\u6388\u4FE1\u65B9\u6848", heading: "\u786E\u8BA4\u6388\u4FE1\u65B9\u6848", html: mlFacility() });
document.addEventListener("change", async (e) => {
  var _a;
  if (e.target.id !== "ml-contract-file") return;
  const file = (_a = e.target.files) == null ? void 0 : _a[0];
  if (!file) return;
  if (file.size > 15 * 1024 * 1024) {
    mlError = "\u6587\u4EF6\u8D85\u8FC715MB";
    mlDraw();
    return;
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  await mlRun("contract-upload", { name: file.name, content: btoa(binary) });
});
const mlScoringReviewRoute = "/app/credit-risk-assessment-review";
mlAllRoutes.push(mlScoringReviewRoute);
document.addEventListener("click", async (e) => {
  const button = e.target.closest("[data-ml-preview]");
  const currentPath = window.__PATH__ ? window.__PATH__() : location.pathname;
  const previewRoutes = ["/app/hscredit-scoring", mlScoringReviewRoute];
  if (!button || !previewRoutes.includes(currentPath) || mlPreviewBusy || !(ml == null ? void 0 : ml.id)) return;
  if (button.dataset.mlPreview === "reset") {
    mlPreview = null;
    mlPreviewInputs = null;
    mlPreviewEvents = [];
    mlPreviewError = "";
    mlDraw();
    return;
  }
  const inputs = {};
  document.querySelectorAll("[data-ml-preview-field]").forEach((field) => inputs[field.dataset.mlPreviewField] = field.value);
  mlPreviewInputs = inputs;
  mlPreviewBusy = true;
  mlPreview = null;
  mlPreviewEvents = [];
  mlPreviewError = "";
  mlDraw();
  try {
    const result = await mlApi("preview-score", inputs);
    for (const event of result.score.events) {
      mlPreviewEvents.push(event);
      mlDraw();
      await new Promise((resolve) => setTimeout(resolve, 260));
    }
    mlPreview = result;
  } catch (error) {
    mlPreviewError = error.message;
  } finally {
    mlPreviewBusy = false;
    mlDraw();
  }
});
pages[mlScoringReviewRoute] = () => ({
  title: "\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30 \xB7 \u72EC\u7ACB\u62C6\u89E3\u7248",
  heading: "\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30 \xB7 \u72EC\u7ACB\u62C6\u89E3\u7248",
  html: `<div class="ml-standalone">${mlScoring()}<div class="ml"><details class="ml-panel"><summary>\u67E5\u770B\u672C\u9875\u62C6\u89E3\u8BF4\u660E</summary><p>\u672C\u9875\u76F4\u63A5\u64CD\u4F5C\u5F53\u524D\u7533\u8BF7\u7684 hscredit \u6F14\u793A\u6A21\u578B\u3002\u5206\u6790\u52A9\u624B\u5C55\u793A\u672C\u6B21\u540E\u53F0\u8BA1\u7B97\u751F\u6210\u7684\u8F93\u5165\u6821\u9A8C\u3001\u5206\u7BB1\u3001WOE\u3001\u9884\u6D4B\u548C\u8BC4\u5206\u8BB0\u5F55\uFF1B\u4FEE\u6B63\u8D44\u6599\u9700\u8FD4\u56DE\u7533\u8BF7\u5DE5\u5355\u3002</p><a href="/app/hscredit-scoring">\u8FD4\u56DE\u8D37\u4E2D\u539F\u9875\u9762</a></details></div></div>`
});
