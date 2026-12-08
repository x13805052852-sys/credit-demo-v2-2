let wfUploadCategory = "bank";
let wf = null, wfTab = 1, wfBusy = "", wfError = "", wfEvents = [], wfDirty = false, wfNotice = null, wfProductCode = null, wfTraceRunning = false, wfTraceComplete = false, wfTraceScheduled = false, wfTraceRoute = "";
const wfLabels = { customer_name: "\u5BA2\u6237\u59D3\u540D", phone: "\u8054\u7CFB\u65B9\u5F0F", customer_segment: "\u5BA2\u6237\u7C7B\u578B", purpose: "\u8D37\u6B3E\u7528\u9014", annual_income: "\u5E74\u6536\u5165\uFF08\u5143\uFF09", monthly_debt: "\u6708\u56FA\u5B9A\u8D1F\u503A\uFF08\u5143\uFF09", work_years: "\u5DE5\u4F5C/\u7ECF\u8425\u5E74\u9650", credit_years: "\u4FE1\u7528\u5386\u53F2\u5E74\u6570", prior_default: "\u5386\u53F2\u8FDD\u7EA6\u6B21\u6570", loan_amount: "\u7533\u8BF7\u91D1\u989D\uFF08\u5143\uFF09", repayment_periods: "\u7533\u8BF7\u671F\u9650\uFF08\u6708\uFF09" };
const wfCats = { identity: "\u8EAB\u4EFD\u8BC1\u660E", bank: "\u94F6\u884C\u6D41\u6C34", income: "\u6536\u5165/\u5DE5\u4F5C\u8BC1\u660E", business: "\u7ECF\u8425\u8BC1\u660E", purpose: "\u7528\u9014\u6750\u6599", other: "\u8865\u5145\u6750\u6599" };
const esc = (v) => String(v != null ? v : "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cash = (v) => Number(v || 0).toLocaleString("zh-CN", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
async function wfApi(path, body) {
  const r = await fetch(window.__API__("/api/" + path) + (body === void 0 ? "" : (function(b){var s=JSON.stringify(b);return s.length<=5000?"?__payload="+encodeURIComponent(s):""})(body)), { method: body === void 0 ? "GET" : "POST", headers: { "Content-Type": "application/json" }, body: body === void 0 ? void 0 : JSON.stringify(body) });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "\u64CD\u4F5C\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5");
  return data;
}
function wfDraw() {
  const p = window.__PATH__ ? window.__PATH__() : decodeURI(location.pathname);
  if (p.includes("\u4EA7\u54C1\u63A8\u8350") || p === "/app/product-recommendation") render();
}
function wfField(k) {
  const v = wf.profile[k], disabled = wfBusy ? "disabled" : "";
  let options = null;
  if (k === "customer_segment") options = [["salaried", "\u53D7\u85AA\u5BA2\u6237"], ["business", "\u7ECF\u8425\u5BA2\u6237"]];
  if (k === "purpose") options = ["\u6D88\u8D39", "\u88C5\u4FEE", "\u6559\u80B2", "\u533B\u7597", "\u7ECF\u8425\u5468\u8F6C", "\u91C7\u8D2D", "\u5907\u8D27"].map((x) => [x, x]);
  return `<label class="wf-field"><span>${wfLabels[k]}</span>${options ? `<select data-wf-field="${k}" ${disabled}>${options.map(([value, name]) => `<option value="${value}" ${v === value ? "selected" : ""}>${name}</option>`).join("")}</select>` : `<input data-wf-field="${k}" ${disabled} type="${["customer_name", "phone"].includes(k) ? "text" : "number"}" min="0" step="any" value="${esc(v)}" placeholder="\u8BF7\u586B\u5199\u6216\u901A\u8FC7\u6750\u6599\u63D0\u53D6">`}</label>`;
}
function wfDocs() {
  return wf.documents.map((f) => `<article class="wf-doc"><header><div><b>${esc(f.name)}</b><small>${wfCats[f.category]} \xB7 ${esc(f.parser || "\u6587\u6863\u89E3\u6790")}</small></div><span>${{ reviewed: "\u5DF2\u6838\u5BF9", pending: "\u5F85\u6838\u5BF9", failed: "\u89E3\u6790\u5931\u8D25" }[f.status]}</span></header>${!wf.ticket ? `<label>\u6750\u6599\u7C7B\u522B<select data-wf-doc-category="${f.id}">${Object.entries(wfCats).map(([k, v]) => `<option value="${k}" ${k === f.category ? "selected" : ""}>${v}</option>`).join("")}</select></label>` : ""}${f.error ? `<p class="wf-error">${esc(f.error)}</p>` : `<details><summary>\u6838\u5BF9\u89E3\u6790\u7ED3\u679C</summary>${Object.keys(f.fields).length ? Object.entries(f.fields).map(([k, v]) => `<div class="wf-extracted"><span>${wfLabels[k] || esc(k)}</span><b>${esc(v)}</b>${f.conflicts[k] ? `<label>\u539F\u586B\u5199\uFF1A${esc(f.conflicts[k].existing)} <select data-wf-conflict="${esc(k)}" data-doc="${f.id}" ${f.status === "reviewed" || wf.ticket ? "disabled" : ""}><option value="">\u8BF7\u9009\u62E9\u6838\u5BF9\u7ED3\u679C</option><option value="keep" ${f.resolutions[k] === "keep" ? "selected" : ""}>\u4FDD\u7559\u539F\u586B\u5199</option><option value="apply" ${f.resolutions[k] === "apply" ? "selected" : ""}>\u91C7\u7528\u8BC6\u522B\u503C</option></select></label>` : "<small>\u4E0E\u5F53\u524D\u586B\u5199\u4E00\u81F4 / \u5DF2\u8865\u5165\u7A7A\u5B57\u6BB5</small>"}</div>`).join("") : "<p>\u672A\u76F4\u63A5\u63D0\u53D6\u5230\u7533\u8BF7\u5B57\u6BB5\uFF0C\u8BF7\u67E5\u770B\u539F\u6587\u540E\u6838\u5BF9\u8868\u5355\uFF1B\u4E0D\u81EA\u52A8\u63A8\u65AD\u7F3A\u5931\u4FE1\u606F\u3002</p>"}${f.bank_summary ? `<div class="wf-bank"><b>\u5DE5\u8D44\u5165\u8D26\u6458\u8981</b><p>${f.bank_summary.months.length ? `${f.bank_summary.months.length}\u4E2A\u6708 \xB7 \u660E\u786E\u5DE5\u8D44\u5165\u8D26\u5408\u8BA1 \xA5${cash(f.bank_summary.total)} \xB7 \u6708\u5747 \xA5${cash(f.bank_summary.monthly_average)}` : "\u672A\u8BC6\u522B\u5230\u6807\u51C6\u5DE5\u8D44\u4EA4\u6613\u884C\uFF0C\u8BF7\u67E5\u770B\u539F\u6587\u4EBA\u5DE5\u6838\u5BF9\u3002"}</p><small>${esc(f.bank_summary.note)}</small>${f.bank_summary.transactions.map((t) => `<div>${esc(t.date)} \xB7 ${esc(t.description)} <b>\xA5${cash(t.amount)}</b></div>`).join("")}</div>` : ""}${f.status === "pending" && !wf.ticket ? `<button data-wf-action="review" data-id="${f.id}" ${wfBusy ? "disabled" : ""}>\u6211\u5DF2\u6838\u5BF9\u8FD9\u4EFD\u6750\u6599</button>` : ""}</details><details><summary>\u67E5\u770B\u6587\u6863\u539F\u6587</summary><pre>${esc(f.text)}</pre></details>`}<a href="${window.__API__("/api/attachments/" + f.id)}" target="_blank">\u4E0B\u8F7D\u539F\u6587\u4EF6</a></article>`).join("");
}
function wfProfile() {
  return `<div class="wf-profile"><div><div class="wf-fields">${Object.keys(wfLabels).map(wfField).join("")}</div><div class="wf-submit-row"><label class="wf-consent"><input id="wf-consent" type="checkbox" ${wf.profile.consent ? "checked" : ""} ${wfBusy ? "disabled" : ""}> \u5DF2\u53D6\u5F97\u5BA2\u6237\u4FE1\u606F\u91C7\u96C6\u4E0E\u4EA7\u54C1\u5339\u914D\u6388\u6743</label>${`<button class="wf-primary" data-wf-action="analyse" ${wfBusy ? "disabled" : ""}>${wfBusy || "\u63D0\u4EA4\u7533\u8BF7\u8D44\u6599"}</button>`}</div></div><aside><section class="wf-upload-module"><h3>\u6587\u6863\u4E0A\u4F20\u89E3\u6790</h3><p>\u652F\u6301 DOCX\u3001PDF\u3001\u56FE\u7247\u3001XLSX\u3001CSV\u3001TXT\u3001JSON \u7B49\u5E38\u7528\u6587\u6863\u7C7B\u578B\u3002\u4E0A\u4F20\u6210\u529F\u540E\u4F1A\u663E\u793A\u89E3\u6790\u539F\u6587\u3001\u8BC6\u522B\u5B57\u6BB5\u3001\u6D41\u6C34\u6458\u8981\u53CA\u4E0E\u5F53\u524D\u586B\u5199\u7684\u5DEE\u5F02\u3002</p>${`<label class="wf-category">\u6750\u6599\u7C7B\u522B<select id="wf-category">${Object.entries(wfCats).map(([k, v]) => `<option value="${k}" ${k === wfUploadCategory ? "selected" : ""}>${v}</option>`).join("")}</select></label><label class="wf-upload"><input id="wf-upload" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff,.bmp,.webp,.docx,.xlsx,.csv,.txt,.json" ${wfBusy ? "disabled" : ""}><b>${wfBusy || "\u9009\u62E9\u6587\u4EF6\u6216\u62D6\u5165\u6B64\u5904"}</b><span>DOCX \xB7 PDF \xB7 \u56FE\u7247 \xB7 XLSX \xB7 CSV \xB7 TXT \xB7 JSON<br>\u6BCF\u4EFD \u2264 15MB \xB7 PDF \u2264 20\u9875</span></label><a class="wf-sample" href="samples/bank-statement-demo.csv" target="_blank">\u4E0B\u8F7D\u6A21\u7248\u6837\u672C</a>`}</section></aside></div>`;
}
function wfVisibleFactors(item) {
  const legacy = item.factors.find((f) => f.label === "\u672C\u5730\u6A21\u578B\u9002\u914D"), base = item.factors.filter((f) => f.label !== "\u672C\u5730\u6A21\u578B\u9002\u914D");
  if (!legacy) return base;
  let allocated = 0;
  return base.map((f, i) => {
    const cap = [30, 25, 25, 20][i], share = legacy.value * cap / 100, value = i === base.length - 1 ? Math.round((item.score - allocated) * 10) / 10 : Math.round((f.value + share) * 10) / 10;
    allocated += value;
    return { ...f, max: cap, value, formula: `${f.formula} + \u7EFC\u5408\u9002\u914D\u56E0\u7D20 ${legacy.value} \xD7 ${cap}%` };
  });
}
function wfFactor(item) {
  return `<div class="wf-factors">${wfVisibleFactors(item).map((f) => `<div><header><b>${f.label}</b><strong>${f.value} / ${f.max}</strong></header><div class="wf-meter"><i style="width:${f.value / f.max * 100}%"></i></div><p>${esc(f.detail)}</p><small>${esc(f.formula)}</small></div>`).join("")}</div>`;
}
function wfProduct(p, index) {
  const all = wf.result.products, eligible = all.filter((x) => x.passed), rank = eligible.findIndex((x) => x.code === p.code);
  return `<article class="wf-product"><header><div><span>${rank === 0 ? "\u4F18\u5148\u63A8\u8350 \xB7 Top 1" : rank > 0 ? "\u5907\u9009\u63A8\u8350 \xB7 Top " + (rank + 1) : "\u5176\u4ED6\u4EA7\u54C1 \xB7 \u6682\u4E0D\u9002\u914D"}</span><h3><select aria-label="\u5207\u6362\u63A8\u8350\u4EA7\u54C1" id="wf-product-switch">${all.map((x) => `<option value="${x.code}" ${x.code === p.code ? "selected" : ""}>${x.passed ? "Top " + (eligible.indexOf(x) + 1) : "\u6682\u4E0D\u9002\u914D"} \xB7 ${esc(x.name)}</option>`).join("")}</select></h3></div><div class="wf-score"><b>${p.passed ? p.score : "\u2014"}</b><span>${p.passed ? "\u9002\u914D\u5EA6 / 100" : "\u672A\u6EE1\u8DB3\u51C6\u5165\u6761\u4EF6"}</span></div></header><div class="wf-metrics"><div><small>\u53C2\u8003\u5E74\u5229\u7387</small><b>${p.rate}%</b></div><div><small>\u53C2\u8003\u6708\u4F9B</small><b>\xA5${cash(p.payment)}</b></div><div><small>\u7533\u8BF7\u91D1\u989D / \u671F\u9650</small><b>\xA5${cash(wf.profile.loan_amount)} / ${wf.profile.repayment_periods}\u4E2A\u6708</b></div></div>${p.passed ? `<p class="wf-reason">${esc(wf.profile.purpose)}\u7528\u9014\u3001\u5BA2\u6237\u7C7B\u578B\u4E0E\u91D1\u989D\u671F\u9650\u7B26\u5408\u672C\u4EA7\u54C1\u6761\u4EF6\u3002\u8BA1\u5165\u672C\u7B14\u6708\u4F9B\u540E\u507F\u503A\u6BD4\u4F8B\u4E3A${p.total_dti}%\u3002</p><h4>\u5339\u914D\u56E0\u7D20\u4E0E\u5206\u6570\u6784\u6210</h4>${wfFactor(p)}` : `<div class="wf-error"><b>\u4E0D\u9002\u914D\u539F\u56E0</b>${p.reasons.map((r) => `<p>${esc(r)}</p>`).join("")}</div>`}<div class="wf-product-conditions"><h4>\u4EA7\u54C1\u6761\u4EF6\u4E0E\u6838\u9A8C</h4><div class="wf-checks">${p.checks.map((c) => `<div><b>${esc(c.label)}</b><span>${esc(c.actual)}</span><small>${esc(c.requirement)} \xB7 ${c.passed ? "\u7B26\u5408" : "\u4E0D\u7B26\u5408"}</small></div>`).join("")}</div></div>${!wf.ticket ? `<button class="wf-primary" data-wf-action="select" data-code="${p.code}" ${wfBusy || !p.passed ? "disabled" : ""}>${p.passed ? "\u786E\u8BA4\u6B64\u4EA7\u54C1" : "\u5F53\u524D\u6761\u4EF6\u4E0D\u7B26\u5408\uFF0C\u65E0\u6CD5\u9009\u62E9"}</button>` : ""}</article>`;
}
function wfConditionPanel() {
  return `<div class="wf-condition-panel"><h2>\u5BA2\u6237\u57FA\u672C\u4FE1\u606F</h2><div class="wf-summary">${Object.entries(wfLabels).map(([k, label]) => `<div><small>${label}</small><b>${esc(k === "customer_segment" ? wf.profile[k] === "salaried" ? "\u53D7\u85AA\u5BA2\u6237" : "\u7ECF\u8425\u5BA2\u6237" : wf.profile[k])}</b></div>`).join("")}</div></div>`;
}
function wfTraceStep(e) {
  e = { ...e, title: e.title === "\u8FD0\u884C\u672C\u5730\u4EA7\u54C1\u5339\u914D\u6A21\u578B" ? "\u7EFC\u5408\u8BC4\u4F30\u9002\u914D\u56E0\u7D20" : e.title, detail: e.detail.replaceAll("\u672C\u5730\u6A21\u578B\u9002\u914D", "\u7EFC\u5408\u9002\u914D\u56E0\u7D20").replaceAll("\u6A21\u578B\u9002\u914D\u6307\u6570", "\u7EFC\u5408\u9002\u914D\u6307\u6570") };
  wfEvents.push(e);
  const list = document.querySelector(".wf-analysis-column .wf-assistant ol");
  if (list) {
    if (wfEvents.length === 1) list.innerHTML = "";
    list.insertAdjacentHTML("beforeend", `<li><b>${esc(e.title)}</b><p>${esc(e.detail)}</p></li>`);
    list.parentElement.scrollTop = list.parentElement.scrollHeight;
  } else wfDraw();
}
async function wfReplayAnalysis() {
  if (wfTraceRunning || !(wf == null ? void 0 : wf.result)) return;
  wfTraceRunning = true;
  wfTraceComplete = false;
  wfEvents = [];
  wfDraw();
  for (const e of wf.result.events || []) {
    if (["\u8FD0\u884C\u672C\u5730\u4EA7\u54C1\u5339\u914D\u6A21\u578B", "\u7EFC\u5408\u8BC4\u4F30\u9002\u914D\u56E0\u7D20"].includes(e.title)) continue;
    await new Promise((r) => setTimeout(r, 650));
    wfTraceStep(e);
  }
  wfTraceRunning = false;
  wfTraceComplete = true;
  wfDraw();
}
function wfModelPreview(){
  const rows = wf ? wf.model_preview : null;
  if (!rows) return "";
  return `<div class="wf-model-preview"><b>本地模型预览 · 未改写现有记录</b><p>当前推荐由旧版规则生成。以下按现有资料运行本地模型；重新分析申请后才会保存新的推荐分。</p>${rows.map((p) => `<p><b>${esc(p.name)}</b> · 模型适配指数 ${p.model.score}/100<br>${p.model.trace.map((x) => `${esc(x.label)}：${esc(x.direction)}（${x.log_odds_impact>0?"+":""}${x.log_odds_impact}）`).join(" · ")}</p>`).join("")}</div>`;
}
function wfRecommend() {
  var _a;
  if (wfTraceRoute !== "product") {
    wfTraceRoute = "product";
    wfTraceComplete = false;
    wfEvents = [];
  }
  if ((wf == null ? void 0 : wf.result) && !wfTraceComplete && !wfTraceRunning && !wfTraceScheduled && !wfBusy) {
    wfTraceScheduled = true;
    setTimeout(() => {
      wfTraceScheduled = false;
      const __gp = window.__PATH__ ? window.__PATH__() : decodeURI(location.pathname);
      if (__gp.includes("\u4EA7\u54C1\u63A8\u8350") || __gp === "/app/product-recommendation") wfReplayAnalysis();
    }, 80);
  }
  const products = ((_a = wf.result) == null ? void 0 : _a.products) || [], passed = products.filter((x) => x.passed), events = wfEvents, focus = products.find((x) => x.code === wfProductCode) || passed[0] || products[0];
  return `${wfConditionPanel(focus)}<div class="wf-recommend"><main>${wf.result && wfTraceComplete ? `${focus ? wfProduct(focus, 0) : `<div class="wf-placeholder"><h3>\u6682\u672A\u627E\u5230\u5408\u9002\u4EA7\u54C1</h3><p>\u8BF7\u6838\u5BF9\u4E0D\u7B26\u5408\u9879\uFF0C\u8865\u5145\u8D44\u6599\u6216\u4FEE\u6B63\u7533\u8BF7\u540E\u518D\u63A8\u8350\u3002</p><button data-wf-tab="1">\u6838\u5BF9\u7533\u8BF7\u8D44\u6599</button></div>`}` : `<div class="wf-placeholder"><div class="wf-loading"></div><h3>${wfBusy || wf.result ? "\u6B63\u5728\u5206\u6790\u4EA7\u54C1\u9002\u914D" : "\u5206\u6790\u5C1A\u672A\u5B8C\u6210"}</h3><p>\u5206\u6790\u4F9D\u636E\u5C06\u5728\u53F3\u4FA7\u9010\u9879\u5C55\u5F00\uFF0C\u5B8C\u6210\u540E\u663E\u793A\u63A8\u8350\u7ED3\u679C\u3002</p>${!wfBusy && !wf.result ? '<button data-wf-action="analyse">\u91CD\u8BD5\u672C\u6B21\u5206\u6790</button>' : ""}</div>`}</main><aside class="wf-analysis-column"><section class="wf-assistant"><header><b>\u5206\u6790\u52A9\u624B</b><span>${wfTraceRunning || wfBusy === "\u6B63\u5728\u5206\u6790\u7533\u8BF7" ? "\u6B63\u5728\u5206\u6790" : events.length ? "\u5206\u6790\u5B8C\u6210" : "\u7B49\u5F85\u5206\u6790"}</span></header>${wfModelPreview()}<p>\u4F9D\u636E\u672C\u6B21\u8D44\u6599\u4E0E\u4EA7\u54C1\u6761\u4EF6\u9010\u9879\u5206\u6790</p>${wf.result && wfTraceComplete ? '<button class="wf-trace-button" data-wf-action="replay-analysis">\u91CD\u770B\u5206\u6790\u8FC7\u7A0B</button>' : ""}<ol>${events.map((e) => `<li><b>${esc(e.title)}</b><p>${esc(e.detail)}</p></li>`).join("") || "<li>\u7B49\u5F85\u5F00\u59CB\u5206\u6790\u2026</li>"}</ol>${wf.result && events.length ? `<footer>\u672C\u6B21\u5206\u6790\u5DF2\u4FDD\u5B58 \xB7 ${esc(wf.result.created_at)}</footer>` : ""}</section></aside></div>`;
}
function wfConfirmation() {
  var _a, _b;
  const ticket = wf.ticket, p = (ticket == null ? void 0 : ticket.product) || ((_a = wf.result) == null ? void 0 : _a.products.find((p2) => p2.code === wf.selected)), profile = (ticket == null ? void 0 : ticket.profile) || wf.profile;
  if (!p) return '<div class="wf-placeholder">\u8BF7\u5148\u9009\u62E9\u4EA7\u54C1</div>';
  const profileRows = Object.entries(wfLabels).map(([k, label]) => [label, k === "customer_segment" ? profile[k] === "salaried" ? "\u53D7\u85AA\u5BA2\u6237" : "\u7ECF\u8425\u5BA2\u6237" : profile[k]]);
  if (ticket) return `<div class="wf-receipt"><small>\u5DE5\u5355\u7F16\u53F7</small><h3>${ticket.name}</h3><span>\u63D0\u4EA4\u65F6\u95F4 ${ticket.created_at}</span></div><div class="wf-download"><button class="wf-primary" data-wf-action="download-ticket">\u4E0B\u8F7D\u5DE5\u5355\uFF08HTML\uFF09</button><span>\u53EF\u72EC\u7ACB\u6253\u5F00\u3001\u6253\u5370\u6216\u53E6\u5B58\u4E3A PDF</span></div><div class="wf-summary">${[["\u5BA2\u6237\u59D3\u540D", profile.customer_name], ["\u8054\u7CFB\u7535\u8BDD", profile.phone], ["\u7533\u8BF7\u4EA7\u54C1", p.name], ["\u8D37\u6B3E\u7528\u9014", profile.purpose], ["\u7533\u8BF7\u91D1\u989D", "\xA5" + cash(profile.loan_amount)], ["\u7533\u8BF7\u671F\u9650", profile.repayment_periods + "\u4E2A\u6708"], ["\u53C2\u8003\u5E74\u5229\u7387", p.rate + "%"], ["\u53C2\u8003\u6708\u4F9B", "\xA5" + cash(p.payment)]].map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join("")}</div>`;
  return `<div class="wf-confirm-review"><h2>\u786E\u8BA4\u7533\u8BF7\u4FE1\u606F</h2><p>\u8BF7\u786E\u8BA4\u5BA2\u6237\u4FE1\u606F\u3001\u6240\u9009\u4EA7\u54C1\u548C\u63A8\u8350\u4F9D\u636E\u3002\u786E\u8BA4\u540E\u751F\u6210\u7533\u8BF7\u5DE5\u5355\u3002</p><section><h3>\u5BA2\u6237\u4E0E\u7533\u8BF7\u4FE1\u606F</h3><div class="wf-summary">${profileRows.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join("")}</div></section><section><h3>\u5DF2\u9009\u4EA7\u54C1\u4E0E\u63A8\u8350\u4F9D\u636E</h3><div class="wf-summary">${[["\u4EA7\u54C1", p.name], ["\u9002\u914D\u5EA6", p.score + " / 100"], ["\u53C2\u8003\u5E74\u5229\u7387", p.rate + "%"], ["\u53C2\u8003\u6708\u4F9B", "\xA5" + cash(p.payment)], ["\u8BA1\u5165\u540E\u507F\u503A\u6BD4\u4F8B", p.total_dti + "%"], ["\u5DF2\u6EE1\u8DB3\u4EA7\u54C1\u6761\u4EF6", p.checks.filter((x) => x.passed).length + " / " + p.checks.length]].map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join("")}</div>${wfFactor(p)}</section><section><h3>\u5206\u6790\u4F9D\u636E</h3>${(((_b = wf.result) == null ? void 0 : _b.events) || []).filter((e) => !["\u8FD0\u884C\u672C\u5730\u4EA7\u54C1\u5339\u914D\u6A21\u578B", "\u7EFC\u5408\u8BC4\u4F30\u9002\u914D\u56E0\u7D20"].includes(e.title)).map((e) => `<article class="wf-doc"><b>${esc(e.title === "\u8FD0\u884C\u672C\u5730\u4EA7\u54C1\u5339\u914D\u6A21\u578B" ? "\u7EFC\u5408\u8BC4\u4F30\u9002\u914D\u56E0\u7D20" : e.title)}</b><p>${esc(e.detail.replaceAll("\u672C\u5730\u6A21\u578B\u9002\u914D", "\u7EFC\u5408\u9002\u914D\u56E0\u7D20").replaceAll("\u6A21\u578B\u9002\u914D\u6307\u6570", "\u7EFC\u5408\u9002\u914D\u6307\u6570"))}</p></article>`).join("")}</section><div class="wf-submit"><label>\u5BA2\u6237\u786E\u8BA4\u8BF4\u660E<textarea id="wf-note" placeholder="\u53EF\u8865\u5145\u5BA2\u6237\u786E\u8BA4\u65B9\u5F0F\u6216\u5176\u4ED6\u8BF4\u660E"></textarea></label><label class="wf-consent"><input id="wf-ack" type="checkbox"> \u5BA2\u6237\u5DF2\u6838\u5BF9\u4EE5\u4E0A\u4FE1\u606F\u5E76\u786E\u8BA4\u7533\u8BF7\u8BE5\u4EA7\u54C1</label><button class="wf-primary" data-wf-action="submit" ${wfBusy ? "disabled" : ""}>${wfBusy || "\u786E\u8BA4\u4FE1\u606F\u5E76\u751F\u6210\u5DE5\u5355"}</button></div></div>`;
}
function wfModal() {
  return "";
}
function wfPage() {
  if (!wf) return '<div class="wf-placeholder">\u6B63\u5728\u8BFB\u53D6\u7533\u8BF7\u2026</div>';
  return `<div class="wf"><header class="wf-case"><div><small>\u5F53\u524D\u7533\u8BF7</small><b>${esc(wf.profile.customer_name)} <span>${wf.name}</span></b></div><span>${wfDirty ? "\u8D44\u6599\u5F85\u63D0\u4EA4" : wf.ticket ? "\u5DF2\u63D0\u4EA4" : wfDirty ? "\u8D44\u6599\u5DF2\u4FEE\u6539\uFF0C\u5F85\u63D0\u4EA4" : wf.stage === 1 ? "\u5F85\u63D0\u4EA4\u8D44\u6599" : wf.stage === 2 ? "\u5F85\u9009\u62E9\u4EA7\u54C1" : "\u5F85\u5BA2\u6237\u786E\u8BA4"}</span></header><nav class="wf-tabs" aria-label="\u529E\u7406\u6B65\u9AA4">${["\u7533\u8BF7\u8D44\u6599", "\u4EA7\u54C1\u63A8\u8350", "\u786E\u8BA4\u7533\u8BF7"].map((name, i) => `<button data-wf-tab="${i + 1}" class="${wfTab === i + 1 ? "active" : ""}" ${wfBusy || i + 1 > wf.stage || wfDirty && i > 0 ? "disabled" : ""}><small>0${i + 1}</small><b>${name}</b><span>${wfTab === i + 1 ? "\u5F53\u524D\u529E\u7406" : i + 1 > wf.stage || wfDirty && i > 0 ? "\u5B8C\u6210\u524D\u5E8F\u540E\u5F00\u542F" : "\u53EF\u67E5\u770B"}</span></button>`).join("")}</nav>${wfError ? `<div class="wf-error" role="alert">${esc(wfError)}</div>` : ""}<section class="wf-content">${wfTab === 1 ? wfProfile() : wfTab === 2 ? wfRecommend() : wfConfirmation()}</section>${wfModal()}</div>`;
}
for (const route of ["/app/product-recommendation", "/app/ai-\u4EA7\u54C1\u63A8\u8350\u5B9E\u64CD\u7248", "/app/ai-\u4EA7\u54C1\u63A8\u8350", "/app/ai-\u4EA7\u54C1\u63A8\u8350\u4EA4\u4E92\u7248"]) pages[route] = () => ({ title: "\u4EA7\u54C1\u63A8\u8350", heading: "\u4EA7\u54C1\u63A8\u8350", html: wfPage() });
async function wfInit() {
  try {
    wf = await wfApi("workflow");
    wfTab = wf.result ? wf.selected && !wf.ticket ? 3 : 2 : 1;
    wfDirty = false;
    wfEvents = [];
    wfTraceRunning = false;
    wfTraceComplete = false;
    wfTraceScheduled = false;
  } catch (e) {
    wfError = e.message;
  }
  wfDraw();
}
function wfRead() {
  const p = { ...wf.profile };
  document.querySelectorAll("[data-wf-field]").forEach((el) => p[el.dataset.wfField] = el.type === "number" ? el.value === "" ? null : Number(el.value) : el.value);
  const c = document.querySelector("#wf-consent");
  if (c) p.consent = c.checked;
  return p;
}
async function wfSave() {
  if (wfTab === 1) {
    const profile = wfRead();
    if (wf.ticket) wf = await wfApi("workflow/reopen", {});
    wf = await wfApi("workflow/profile", { profile });
    wfDirty = false;
  }
}
async function wfAnalyse() {
  wfProductCode = null;
  await wfSave();
  wfBusy = "\u6B63\u5728\u63D0\u4EA4\u8D44\u6599";
  wfError = "";
  wfEvents = [];
  wfTraceComplete = false;
  wf.result = null;
  wfDraw();
  const response = await fetch(window.__API__("/api/workflow/analyse") + "?__payload=" + encodeURIComponent("{}"), { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  if (!response.ok) {
    const data = await response.json();
    throw Error(data.error || "\u7533\u8BF7\u8D44\u6599\u63D0\u4EA4\u5931\u8D25");
  }
  wfBusy = "\u6B63\u5728\u5206\u6790\u7533\u8BF7";
  wfTab = 2;
  const __rp = window.__PATH__ ? window.__PATH__() : location.pathname;
  if (["/app/preloan-materials", "/app/preloan-application"].includes(__rp)) history.pushState({}, "", window.__ROUTE__("/app/product-recommendation"));
  wfNotice = { kind: "success", title: "\u8D44\u6599\u5DF2\u63D0\u4EA4\u6210\u529F", text: "\u7533\u8BF7\u8D44\u6599\u5DF2\u4FDD\u5B58\uFF0C\u6B63\u5728\u8FDB\u5165\u4EA7\u54C1\u63A8\u8350\u3002" };
  wfDraw();
  const handleLine = async (line) => {
    if (!line) return;
    const e = JSON.parse(line);
    if (e.type === "error") throw Error(e.error);
    if (e.type === "step") {
      await new Promise((r) => setTimeout(r, 550));
      wfTraceStep(e);
    }
    if (e.type === "complete") {
      wf = e.state;
      completed = true;
      wfTraceComplete = true;
      wfDraw();
    }
  };
  let completed = false;
  if (response.body && response.body.getReader) {
    const reader = response.body.getReader(), decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      let n;
      while ((n = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, n);
        buffer = buffer.slice(n + 1);
        await handleLine(line);
      }
      if (done) break;
    }
  } else {
    const text = await response.text();
    for (const line of text.split("\n")) await handleLine(line);
  }
  if (!completed) throw Error("\u5206\u6790\u8FDE\u63A5\u4E2D\u65AD\uFF0C\u8BF7\u91CD\u8BD5");
}
async function wfUpload(files) {
  var _a;
  if (wfBusy) return;
  const category = ((_a = document.querySelector("#wf-category")) == null ? void 0 : _a.value) || wfUploadCategory;
  wfUploadCategory = category;
  let uploaded = 0;
  try {
    await wfSave();
    for (const file of files) {
      if (file.size > 15 * 1024 * 1024) throw Error(file.name + "\u8D85\u8FC715MB");
      wfBusy = "\u6B63\u5728\u89E3\u6790 " + file.name;
      wfError = "";
      wfDraw();
      const content = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result.split(",")[1]);
        r.onerror = () => reject(Error("\u6587\u4EF6\u8BFB\u53D6\u5931\u8D25"));
        r.readAsDataURL(file);
      });
      wf = await wfApi("workflow/upload", { name: file.name, category, content });
      wfTab = 1;
      const doc = wf.documents[wf.documents.length - 1];
      if (doc.status === "failed") throw Error(file.name + "\uFF1A" + doc.error);
      uploaded++;
    }
    wfNotice = null;
  } catch (e) {
    wfError = e.message;
    wfNotice = null;
  } finally {
    wfBusy = "";
    wfDraw();
  }
}
document.addEventListener("input", (e) => {
  if (e.target.matches("[data-wf-field],#wf-consent")) {
    wfDirty = true;
    document.querySelectorAll("[data-wf-tab]").forEach((b) => {
      if (Number(b.dataset.wfTab) > 1) b.disabled = true;
    });
  }
});
document.addEventListener("change", async (e) => {
  if (e.target.id === "wf-category") {
    wfUploadCategory = e.target.value;
    return;
  }
  if (e.target.dataset.wfDocCategory) {
    const id = e.target.dataset.wfDocCategory, category = e.target.value;
    try {
      await wfSave();
      wf = await wfApi("workflow/document-category", { id, category });
      wfError = "";
    } catch (err) {
      wfError = err.message;
    }
    wfDraw();
    return;
  }
  if (e.target.id === "wf-product-switch") {
    wfProductCode = e.target.value;
    wfDraw();
    return;
  }
  if (e.target.id === "wf-upload") wfUpload([...e.target.files]);
});
document.addEventListener("dragover", (e) => {
  if (e.target.closest(".wf-upload")) e.preventDefault();
});
document.addEventListener("drop", (e) => {
  if (e.target.closest(".wf-upload")) {
    e.preventDefault();
    wfUpload([...e.dataTransfer.files]);
  }
});
document.addEventListener("click", async (e) => {
  const nav = e.target.closest("[data-wf-tab]");
  if (nav) {
    if (wfBusy || nav.disabled) return;
    const target = Number(nav.dataset.wfTab);
    if (target <= wf.stage && (!wfDirty || target === 1)) {
      wfTab = target;
      wfError = "";
      wfDraw();
    }
    return;
  }
  const btn = e.target.closest("[data-wf-action]");
  if (!btn || btn.disabled) return;
  const action = btn.dataset.wfAction;
  if (action === "close-notice") {
    wfNotice = null;
    wfDraw();
    return;
  }
  if (wfBusy) return;
  try {
    wfError = "";
    if (action === "replay-analysis") {
      await wfReplayAnalysis();
    } else if (action === "analyse") {
      await wfAnalyse();
    } else if (action === "download-ticket") {
      await wfDownloadTicket();
    } else if (action === "review") {
      const resolutions = {};
      document.querySelectorAll(`[data-doc="${btn.dataset.id}"]`).forEach((el) => resolutions[el.dataset.wfConflict] = el.value);
      await wfSave();
      wfBusy = "\u6B63\u5728\u4FDD\u5B58\u6838\u5BF9\u7ED3\u679C";
      wfDraw();
      wf = await wfApi("workflow/review", { id: btn.dataset.id, resolutions });
    } else if (action === "select") {
      wfBusy = "\u6B63\u5728\u786E\u8BA4\u4EA7\u54C1";
      wfDraw();
      wf = await wfApi("workflow/select", { code: btn.dataset.code });
      wfTab = 3;
    } else if (action === "submit") {
      const acknowledged = document.querySelector("#wf-ack").checked, note = document.querySelector("#wf-note").value;
      if (!acknowledged) throw Error("\u8BF7\u5148\u52FE\u9009\u5BA2\u6237\u786E\u8BA4\u8BF4\u660E");
      wfBusy = "\u6B63\u5728\u63D0\u4EA4\u7533\u8BF7";
      wfDraw();
      wf = await wfApi("workflow/submit", { acknowledged, note });
    }
  } catch (err) {
    wfError = err.message;
    wfTab = action === "analyse" ? 1 : wfTab;
    wfNotice = { kind: "error", title: "\u63D0\u4EA4\u5931\u8D25", text: action === "analyse" ? "\u8D44\u6599\u672A\u63D0\u4EA4\u5B8C\u5584\uFF1A" + err.message : err.message };
  } finally {
    wfBusy = "";
    wfDraw();
  }
});
wfInit();
async function wfDownloadTicket() {
  const t = await wfApi("tickets/" + encodeURIComponent(wf.ticket.name));
  const rows = Object.entries(wfLabels).map(([k, v]) => `<tr><th>${v}</th><td>${esc(k === "customer_segment" ? t.profile[k] === "salaried" ? "\u53D7\u85AA\u5BA2\u6237" : "\u7ECF\u8425\u5BA2\u6237" : t.profile[k])}</td></tr>`).join("");
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${esc(t.name)}</title><style>body{font:15px/1.8 Arial,sans-serif;max-width:900px;margin:40px auto;color:#222}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:10px;text-align:left}h1{border-bottom:2px solid #222}small{color:#666}@media print{body{margin:15mm}}</style><h1>\u8D44\u683C\u7533\u8BF7\u5DE5\u5355</h1><p>\u7F16\u53F7\uFF1A${esc(t.name)}<br>\u72B6\u6001\uFF1A${esc(t.status)}<br>\u751F\u6210\u65F6\u95F4\uFF1A${esc(t.created_at)}<br>\u5173\u8054\u7533\u8BF7\uFF1A${esc(t.case_name)}</p><h2>\u5BA2\u6237\u4E0E\u7533\u8BF7\u8D44\u6599</h2><table>${rows}</table><h2>\u6240\u9009\u4EA7\u54C1</h2><p>${esc(t.product.name)} \xB7 ${esc(t.product.code)}<br>\u9002\u914D\u5EA6\uFF1A${t.product.score} / 100<br>\u53C2\u8003\u5E74\u5229\u7387\uFF1A${t.product.rate}%<br>\u53C2\u8003\u6708\u4F9B\uFF1A\xA5${cash(t.product.payment)}</p><h2>\u5339\u914D\u4F9D\u636E</h2><table>${t.product.factors.map((f) => `<tr><th>${esc(f.label)}</th><td>${f.value} / ${f.max}</td><td>${esc(f.detail)}<br>${esc(f.formula)}</td></tr>`).join("")}</table><h2>\u6750\u6599\u5173\u8054</h2><p>${t.document_ids.map(esc).join("<br>") || "\u65E0\u9644\u4EF6"}</p><h2>\u5BA2\u6237\u786E\u8BA4</h2><p>${esc(t.note || "\u5DF2\u786E\u8BA4\u7533\u8BF7\u4FE1\u606F\u4E0E\u6240\u9009\u4EA7\u54C1")}</p></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = t.name + ".html";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e3);
}
