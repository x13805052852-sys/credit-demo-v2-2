let plBusy = false, plError = "", plQualVisible = 0, plQualRunning = false, plQualComplete = false, plQualScheduled = false, plLastRoute = "";
const plRoutes = ["/app/preloan-lead", "/app/preloan-application", "/app/product-recommendation", "/app/ai-\u8D44\u683C\u521D\u7B5B", "/app/preloan-complete"];
const plNames = ["\u8425\u9500\u83B7\u5BA2", "\u5BA2\u6237\u8D44\u6599\u4E0E\u8D37\u6B3E\u7533\u8BF7", "\u4EA7\u54C1\u63A8\u8350", "AI \u8D44\u683C\u521D\u7B5B", "\u57FA\u672C\u4FE1\u606F\u4E0E\u4EA7\u54C1\u5339\u914D\u5B8C\u6210"];
function plAllowed(i) {
  return i < 2 || i === 2 && Boolean(wf == null ? void 0 : wf.result) || i === 3 && Boolean(wf == null ? void 0 : wf.ticket) || i === 4 && Boolean(wf == null ? void 0 : wf.handoff);
}
function plStatus(i) {
  var _a;
  if (!wf) return "\u6B63\u5728\u8BFB\u53D6";
  return i === 0 ? wf.lead ? "\u5DF2\u767B\u8BB0" : "\u53EF\u529E\u7406" : i === 1 ? wf.result ? "\u5DF2\u63D0\u4EA4" : "\u5F85\u63D0\u4EA4" : i === 2 ? wf.ticket ? "\u5DF2\u786E\u8BA4" : wf.result ? "\u5F85\u786E\u8BA4" : "\u5F85\u524D\u5E8F\u5B8C\u6210" : i === 3 ? wf.handoff ? "\u5DF2\u786E\u8BA4" : ((_a = wf.qualification) == null ? void 0 : _a.status) || "\u5F85\u6838\u9A8C" : wf.handoff ? "\u5DF2\u5B8C\u6210" : "\u5F85\u524D\u5E8F\u5B8C\u6210";
}
function plHeader() {
  var _a, _b;
  return `<header class="wf-case"><div><small>\u5F53\u524D\u7533\u8BF7</small><b>${esc(wf.profile.customer_name)} <span>${esc(wf.name)}</span></b></div><span>${wf.handoff ? "\u8D37\u524D\u5DF2\u5B8C\u6210" : ((_a = wf.qualification) == null ? void 0 : _a.status) || ((_b = wf.ticket) == null ? void 0 : _b.status) || "\u529E\u7406\u4E2D"}</span></header>`;
}
function plNav(active) {
  return `<nav class="pl-nav" aria-label="\u8D37\u524D\u4E1A\u52A1\u8282\u70B9">${plNames.map((n, i) => `<button data-pl-node="${i}" class="${active === i ? "active" : ""}" ${!plAllowed(i) || plBusy ? "disabled" : ""}><small>0${i + 1}</small><b>${n}</b><span>${plStatus(i)}</span></button>`).join("")}</nav>`;
}
function plWrap(active, html) {
  plLastRoute = window.__PATH__ ? window.__PATH__() : decodeURI(location.pathname);
  wfTraceRoute = "other";
  if (!wf) return '<div class="wf-placeholder">\u6B63\u5728\u8BFB\u53D6\u7533\u8BF7\u2026</div>';
  return `<div class="wf pl">${plHeader()}${plNav(active)}${plError ? `<div role="alert" class="wf-error">${esc(plError)}</div>` : ""}<section class="wf-content">${html}</section>${wfModal()}</div>`;
}
function plOverview() {
  if (!wf) return plWrap(0, "");
  return plWrap(-1, `<div class="pl-intro"><h2>\u8D37\u524D\u5DE5\u4F5C\u8BF4\u660E</h2><p>\u5C06\u5BA2\u6237\u9700\u6C42\u6574\u7406\u4E3A\u7533\u8BF7\u8D44\u6599\uFF0C\u6838\u5BF9\u6750\u6599\u3001\u5339\u914D\u4EA7\u54C1\u5E76\u5B8C\u6210\u8D44\u683C\u6838\u9A8C\uFF0C\u786E\u8BA4\u540E\u751F\u6210\u4FE1\u8D37\u7533\u8BF7\u5DE5\u5355\u3002</p></div><div class="pl-workbench">${plNames.map((n, i) => `<section><header><span>0${i + 1}</span><b>${n}</b><small>${plStatus(i)}</small></header><p>${["\u767B\u8BB0\u5BA2\u6237\u3001\u83B7\u5BA2\u6765\u6E90\u4E0E\u672C\u6B21\u9700\u6C42\u3002", "\u4E0A\u4F20\u6750\u6599\uFF0C\u6838\u5BF9\u8BC6\u522B\u7ED3\u679C\uFF0C\u786E\u8BA4\u6388\u6743\u5E76\u63D0\u4EA4\u3002", "\u67E5\u770B\u63A8\u8350\u4EA7\u54C1\u3001\u5339\u914D\u56E0\u7D20\u548C\u8BA1\u7B97\u4F9D\u636E\uFF0C\u786E\u8BA4\u9009\u62E9\u3002", "\u6838\u9A8C\u51C6\u5165\u6761\u4EF6\u53CA\u6750\u6599\u5B8C\u6574\u6027\uFF0C\u5904\u7406\u5F85\u8865\u5145\u9879\u3002", "\u6838\u5BF9\u5B8C\u6210\u8BB0\u5F55\uFF0C\u4E0B\u8F7D\u5DE5\u5355\u5E76\u529E\u7406\u8D37\u4E2D\u4E1A\u52A1\u3002"][i]}</p><button data-pl-node="${i}" ${!plAllowed(i) ? "disabled" : ""}>${plAllowed(i) ? "\u8FDB\u5165\u529E\u7406" : "\u5B8C\u6210\u524D\u5E8F\u540E\u5F00\u542F"}</button></section>`).join("")}</div>`);
}
function plLead() {
  if (!wf) return plWrap(0, "");
  const l = wf.lead || {};
  return plWrap(0, `<div class="pl-form"><div class="wf-fields"><label class="wf-field"><span>\u5BA2\u6237\u59D3\u540D</span><input data-pl-field="customer_name" value="${esc(wf.profile.customer_name)}" ${wf.ticket ? "disabled" : ""}></label><label class="wf-field"><span>\u8054\u7CFB\u65B9\u5F0F</span><input data-pl-field="phone" value="${esc(wf.profile.phone)}" ${wf.ticket ? "disabled" : ""}></label><label class="wf-field"><span>\u83B7\u5BA2\u6765\u6E90</span><select data-pl-field="source" ${wf.ticket ? "disabled" : ""}>${["\u7F51\u70B9\u5230\u8BBF", "\u5BA2\u6237\u8F6C\u4ECB", "\u7EBF\u4E0A\u54A8\u8BE2", "\u7535\u8BDD\u54A8\u8BE2"].map((x) => `<option ${x === l.source ? "selected" : ""}>${x}</option>`).join("")}</select></label><label class="wf-field"><span>\u5BA2\u6237\u9700\u6C42</span><textarea data-pl-field="need" ${wf.ticket ? "disabled" : ""}>${esc(l.need || wf.profile.purpose)}</textarea></label></div><div class="pl-actions">${wf.ticket ? '<a href="/app/preloan-application">\u67E5\u770B\u7533\u8BF7\u8D44\u6599</a>' : `<button class="wf-primary" data-pl-action="lead" ${plBusy ? "disabled" : ""}>\u4FDD\u5B58\u7EBF\u7D22\u5E76\u586B\u5199\u7533\u8BF7</button>`}${l.name?`<span>\u7EBF\u7D22 ${esc(l.name)} \u00B7 ${esc(l.modified)}</span>`:""}</div></div>`);
}
function plChecks(q) {
  return `<div class="pl-table" role="table" aria-label="\u8D44\u683C\u6838\u9A8C\u7ED3\u679C"><div role="row" class="pl-table-head"><b>\u6838\u9A8C\u9879\u76EE</b><b>\u7ED3\u679C</b><b>\u672C\u6B21\u6838\u9A8C\u4F9D\u636E</b></div>${q.checks.map((c) => `<div role="row"><b>${esc(c.label)}</b><span>${c.passed ? "\u7B26\u5408" : "\u5F85\u8865\u5145 / \u6838\u5B9E"}</span><span>${esc(c.detail)}</span></div>`).join("")}</div>`;
}
function plQualSteps() {
  const q = wf.qualification;
  return [{ title: "\u8BFB\u53D6\u786E\u8BA4\u5DE5\u5355", detail: `${wf.ticket.name} \xB7 ${wf.profile.customer_name} \xB7 ${wf.ticket.product.name}` }, { title: "\u91CD\u65B0\u6838\u5BF9\u4EA7\u54C1\u51C6\u5165", detail: q ? "\u4E5D\u9879\u6761\u4EF6\u5DF2\u9010\u9879\u8BA1\u7B97\uFF0C\u8BE6\u60C5\u89C1\u6838\u9A8C\u7ED3\u679C\u3002" : "\u6309\u786E\u8BA4\u4EA7\u54C1\u7684\u5F53\u524D\u6761\u4EF6\u6838\u5BF9\u7533\u8BF7\u8D44\u6599\u3002" }, { title: "\u6838\u5BF9\u6750\u6599\u548C\u6388\u6743", detail: q ? q.pending.length ? "\u9700\u8865\u5145\u6216\u6838\u5B9E\uFF1A" + q.pending.join("\u3001") : "\u6750\u6599\u4E0E\u6388\u6743\u6838\u9A8C\u5B8C\u6574\u3002" : "\u68C0\u67E5\u8EAB\u4EFD\u8BC1\u660E\u3001\u6D41\u6C34\u3001\u6536\u5165/\u7ECF\u8425\u53CA\u7528\u9014\u6750\u6599\u3002" }, { title: "\u5F62\u6210\u529E\u7406\u7ED3\u679C", detail: wf.handoff ? "\u5DF2\u786E\u8BA4\uFF0C\u8D37\u6B3E\u7533\u8BF7\u5DF2\u751F\u6210\u3002" : (q == null ? void 0 : q.status) === "\u5F85\u786E\u8BA4" ? "\u6838\u9A8C\u6761\u4EF6\u7B26\u5408\uFF0C\u7B49\u5F85\u5BA2\u6237\u7ECF\u7406\u786E\u8BA4\u3002" : "\u672A\u5B8C\u6210\u524D\u6682\u4E0D\u751F\u6210\u8D37\u6B3E\u7533\u8BF7\u3002" }];
}
async function plPlayQualification() {
  if (plQualRunning || !(wf == null ? void 0 : wf.qualification)) return;
  plQualRunning = true;
  plQualComplete = false;
  plQualVisible = 0;
  render();
  for (let i = 0; i < plQualSteps().length; i++) {
    await new Promise((r) => setTimeout(r, 600));
    plQualVisible = i + 1;
    const list = document.querySelector(".pl-columns>.wf-assistant ol");
    if (list) {
      const step = plQualSteps()[i];
      list.insertAdjacentHTML("beforeend", `<li><b>${esc(step.title)}</b><p>${esc(step.detail)}</p></li>`);
      list.parentElement.scrollTop = list.parentElement.scrollHeight;
    } else render();
  }
  plQualRunning = false;
  plQualComplete = true;
  render();
}
function plQualification() {
  var _a;
  if (plLastRoute !== (window.__PATH__ ? window.__PATH__() : decodeURI(location.pathname))) {
    plQualComplete = false;
    plQualVisible = 0;
  }
  if (!wf) return plWrap(3, "");
  if (!wf.ticket) return plWrap(3, '<div class="wf-placeholder">\u8BF7\u5148\u5B8C\u6210\u4EA7\u54C1\u786E\u8BA4\u5E76\u751F\u6210\u8D44\u683C\u5DE5\u5355\u3002<br><a href="/app/product-recommendation">\u529E\u7406\u4EA7\u54C1\u63A8\u8350</a></div>');
  const q = wf.qualification, steps = plQualSteps();
  if (q && !plQualComplete && !plQualRunning && !plQualScheduled) {
    plQualScheduled = true;
    setTimeout(() => {
      plQualScheduled = false;
      if (["/app/ai-\u8D44\u683C\u521D\u7B5B", "/app/preloan-qualification"].includes(window.__PATH__ ? window.__PATH__() : decodeURI(location.pathname))) plPlayQualification();
    }, 80);
  }
  return plWrap(3, `${wfConditionPanel()}<div class="pl-columns"><main><div class="pl-intro"><h2>\u8D44\u683C\u6838\u9A8C</h2><p>${esc(wf.ticket.product.name)} \xB7 ${esc(wf.ticket.name)}</p></div>${q && plQualComplete ? plChecks(q) : '<div class="wf-placeholder">' + (q ? "\u6B63\u5728\u9010\u9879\u6838\u9A8C\u7533\u8BF7\u6761\u4EF6\u3001\u6388\u6743\u4E0E\u6750\u6599\u2026" : "\u70B9\u51FB\u5F00\u59CB\u6838\u9A8C\uFF0C\u68C0\u67E5\u672C\u6B21\u7533\u8BF7\u6761\u4EF6\u3001\u5BA2\u6237\u6388\u6743\u4E0E\u5DF2\u6838\u5BF9\u6750\u6599\u3002") + "</div>"}<div class="pl-actions"><button data-pl-action="qualify" ${plBusy || wf.handoff ? "disabled" : ""}>${q ? "\u91CD\u65B0\u6838\u9A8C" : "\u5F00\u59CB\u6838\u9A8C"}</button>${((_a = q == null ? void 0 : q.pending) == null ? void 0 : _a.length) ? '<a href="/app/preloan-materials">\u8865\u5145\u7533\u8BF7\u8D44\u6599 / \u91CD\u65B0\u4E0A\u4F20</a>' : ""}</div>${(q == null ? void 0 : q.status) === "\u5F85\u786E\u8BA4" && plQualComplete ? '<div class="pl-confirm"><label class="wf-consent"><input type="checkbox" id="pl-ack"> \u5DF2\u6838\u5BF9\u7533\u8BF7\u8D44\u6599\u53CA\u8D44\u683C\u6838\u9A8C\u7ED3\u679C</label><button class="wf-primary" data-pl-action="handoff">\u786E\u8BA4\u5E76\u751F\u6210\u8D37\u6B3E\u7533\u8BF7</button></div>' : ""}${wf.handoff ? '<div class="pl-actions"><a href="/app/preloan-complete">\u67E5\u770B\u5B8C\u6210\u8BB0\u5F55</a></div>' : ""}</main><aside class="wf-assistant"><header><b>\u5206\u6790\u52A9\u624B</b><span>${plQualRunning ? "\u6B63\u5728\u9010\u9879\u6838\u9A8C" : q ? esc(q.status) : "\u7B49\u5F85\u6838\u9A8C"}</span></header>${q && plQualComplete ? '<button class="wf-trace-button" data-pl-action="replay-qual">\u91CD\u770B\u6838\u9A8C\u8FC7\u7A0B</button>' : ""}<ol>${steps.slice(0, plQualVisible).map((step) => `<li><b>${esc(step.title)}</b><p>${esc(step.detail)}</p></li>`).join("")}</ol></aside></div>`);
}
function plComplete() {
  if (!wf) return plWrap(4, "");
  if (!wf.handoff) return plWrap(4, '<div class="wf-placeholder">\u8BF7\u5148\u5B8C\u6210\u8D44\u683C\u6838\u9A8C\u5E76\u786E\u8BA4\u3002<br><a href="/app/ai-\u8D44\u683C\u521D\u7B5B">\u8FDB\u5165\u8D44\u683C\u6838\u9A8C</a></div>');
  return plWrap(4, `${wfConditionPanel()}<div class="pl-intro"><h2>\u57FA\u672C\u4FE1\u606F\u4E0E\u4EA7\u54C1\u5339\u914D\u5B8C\u6210</h2><div class="wf-summary"><div><small>\u5DF2\u9009\u4EA7\u54C1</small><b>${esc(wf.ticket.product.name)}</b></div><div><small>\u8D44\u683C\u7ED3\u679C</small><b>\u5DF2\u786E\u8BA4</b></div><div><small>\u8D37\u6B3E\u7533\u8BF7</small><b>${esc(wf.handoff.application)}</b></div><div><small>\u786E\u8BA4\u65F6\u95F4</small><b>${esc(wf.handoff.confirmed_at)}</b></div></div></div><section class="pl-materials"><h3>\u8BC1\u660E\u6750\u6599\u4E0E\u89E3\u6790\u7ED3\u679C</h3>${wfDocs()}</section><div class="pl-actions"><button data-wf-action="download-ticket">\u4E0B\u8F7D\u5DE5\u5355\uFF08HTML\uFF09</button><a href="/app/loan-application/${encodeURIComponent(wf.handoff.application)}">\u67E5\u770B\u8D37\u6B3E\u7533\u8BF7</a><a href="/app/credit-ai-midloan">\u8FDB\u884C\u8D37\u4E2D\u529E\u7406</a></div>`);
}
pages["/app/preloan-lead"] = () => ({ title: "\u8425\u9500\u83B7\u5BA2", heading: "\u8425\u9500\u83B7\u5BA2", html: plLead() });
for (const route of ["/app/ai-\u8D44\u683C\u521D\u7B5B", "/app/preloan-qualification"]) pages[route] = () => ({ title: "\u8D44\u683C\u6838\u9A8C", heading: "\u8D44\u683C\u6838\u9A8C", html: plQualification() });
pages["/app/preloan-complete"] = () => ({ title: "\u57FA\u672C\u4FE1\u606F\u4E0E\u4EA7\u54C1\u5339\u914D\u5B8C\u6210", heading: "\u57FA\u672C\u4FE1\u606F\u4E0E\u4EA7\u54C1\u5339\u914D\u5B8C\u6210", html: plComplete() });
document.addEventListener("click", async (e) => {
  var _a;
  const node = e.target.closest("[data-pl-node]");
  if (node) {
    const i = Number(node.dataset.plNode);
    if (node.disabled || !plAllowed(i)) return;
    if (i === 1) wfTab = 1;
    if (i === 2) wfTab = 2;
    history.pushState({}, "", window.__ROUTE__(plRoutes[i]));
    render();
    return;
  }
  const btn = e.target.closest("[data-pl-action]");
  if (!btn || btn.disabled || plBusy) return;
  plError = "";
  try {
    const action = btn.dataset.plAction;
    if (action === "replay-qual") {
      await plPlayQualification();
      return;
    }
    let body = {};
    if (action === "lead") document.querySelectorAll("[data-pl-field]").forEach((el) => body[el.dataset.plField] = el.value);
    if (action === "handoff") body.acknowledged = ((_a = document.querySelector("#pl-ack")) == null ? void 0 : _a.checked) === true;
    plBusy = true;
    btn.disabled = true;
    wf = await wfApi("workflow/" + action, body);
    if (action === "qualify") {
      plQualVisible = 0;
      plQualComplete = false;
      setTimeout(() => plPlayQualification(), 0);
    }
    if (action === "lead") {
      wfTab = 1;
      wfDirty = false;
      history.pushState({}, "", window.__ROUTE__("/app/preloan-application"));
    }
    if (action === "handoff") {
      const stored = await wfApi("state");
      if (stored.state) Object.assign(state, stored.state);
      history.pushState({}, "", window.__ROUTE__("/app/preloan-complete"));
    }
    wfNotice = { kind: "success", title: action === "lead" ? "\u7EBF\u7D22\u5DF2\u4FDD\u5B58" : action === "qualify" ? "\u6838\u9A8C\u5DF2\u5B8C\u6210" : "\u8D37\u6B3E\u7533\u8BF7\u5DF2\u751F\u6210", text: action === "qualify" ? wf.qualification.pending.length ? "\u8BF7\u8865\u5145\u6216\u6838\u5B9E\u672A\u6EE1\u8DB3\u7684\u9879\u76EE\u540E\u91CD\u65B0\u6838\u9A8C\u3002" : "\u8BF7\u6838\u5BF9\u7ED3\u679C\u5E76\u786E\u8BA4\u7533\u8BF7\u3002" : "\u8BB0\u5F55\u5DF2\u4FDD\u5B58\u3002" };
  } catch (err) {
    plError = err.message;
    wfNotice = { kind: "error", title: "\u63D0\u4EA4\u5931\u8D25", text: err.message };
  } finally {
    plBusy = false;
    render();
  }
});
const plOriginalDraw = wfDraw;
wfDraw = function() {
  const __p = window.__PATH__ ? window.__PATH__() : decodeURI(location.pathname);
  if (["/app/credit-ai-preloan", "/app/preloan-lead", "/app/ai-\u8D44\u683C\u521D\u7B5B", "/app/preloan-qualification", "/app/preloan-complete", "/app/preloan-record", "/app/preloan-materials", "/app/preloan-application"].includes(__p)) render();
  else plOriginalDraw();
};
const plOriginalProductPage = wfPage;
wfPage = function() {
  const html = plOriginalProductPage();
  return html.replace(/<nav class="wf-tabs"[\s\S]*?<\/nav>/, plNav(wfTab === 1 ? 1 : 2));
};
pages["/app/preloan-materials"] = () => {
  if (!wf) return { title: "\u8865\u5145\u7533\u8BF7\u8D44\u6599", heading: "\u8865\u5145\u7533\u8BF7\u8D44\u6599", html: "\u6B63\u5728\u8BFB\u53D6\u7533\u8BF7\u2026" };
  wfTab = 1;
  return { title: "\u8865\u5145\u7533\u8BF7\u8D44\u6599", heading: "\u8865\u5145\u7533\u8BF7\u8D44\u6599", html: plWrap(1, `<div class="pl-intro"><h2>\u8865\u5145\u7533\u8BF7\u8D44\u6599</h2><p>\u5728\u53F3\u4FA7\u9009\u62E9\u6750\u6599\u7C7B\u522B\u5E76\u4E0A\u4F20\uFF0C\u6838\u5BF9\u89E3\u6790\u7ED3\u679C\u540E\u63D0\u4EA4\u8D44\u6599\u3002\u7CFB\u7EDF\u5C06\u91CD\u65B0\u63A8\u8350\uFF0C\u786E\u8BA4\u4EA7\u54C1\u540E\u7EE7\u7EED\u8D44\u683C\u7B5B\u9009\u3002</p><a href="/app/ai-\u8D44\u683C\u521D\u7B5B">\u8FD4\u56DE\u8D44\u683C\u7B5B\u9009</a></div>${wfError ? `<div class="wf-error" role="alert">${esc(wfError)}</div>` : ""}${wfProfile()}`) };
};
const plOriginalConfirmation = wfConfirmation;
wfConfirmation = function() {
  return plOriginalConfirmation().replace('<div class="wf-download">', '<div class="pl-actions"><a class="pl-next" href="/app/ai-\u8D44\u683C\u521D\u7B5B">\u4E0B\u4E00\u6B65\uFF1A\u8D44\u683C\u7B5B\u9009 \u2192</a><a href="/app/preloan-materials">\u8865\u5145\u8D44\u6599 / \u91CD\u65B0\u4E0A\u4F20</a></div><div class="wf-download">');
};
const plOriginalRecommend = wfRecommend;
wfRecommend = function() {
  return plOriginalRecommend() + ((wf == null ? void 0 : wf.ticket) ? '<div class="pl-actions"><a class="pl-next" href="/app/ai-\u8D44\u683C\u521D\u7B5B">\u4E0B\u4E00\u6B65\uFF1A\u8D44\u683C\u7B5B\u9009 \u2192</a><a href="/app/preloan-materials">\u8865\u5145\u8D44\u6599 / \u91CD\u65B0\u4E0A\u4F20</a></div>' : "");
};
pages["/app/preloan-application"] = () => {
  if (!wf) return { title: "\u5BA2\u6237\u8D44\u6599\u4E0E\u8D37\u6B3E\u7533\u8BF7", heading: "\u5BA2\u6237\u8D44\u6599\u4E0E\u8D37\u6B3E\u7533\u8BF7", html: "\u6B63\u5728\u8BFB\u53D6\u7533\u8BF7\u2026" };
  wfTab = 1;
  return { title: "\u5BA2\u6237\u8D44\u6599\u4E0E\u8D37\u6B3E\u7533\u8BF7", heading: "\u5BA2\u6237\u8D44\u6599\u4E0E\u8D37\u6B3E\u7533\u8BF7", html: plWrap(1, `${wfError ? `<div class="wf-error" role="alert">${esc(wfError)}</div>` : ""}${wfProfile()}`) };
};
function plRecord() {
  var _a, _b, _c, _d;
  if (!(wf == null ? void 0 : wf.handoff)) return plWrap(4, '<div class="wf-placeholder">\u8BF7\u5148\u5B8C\u6210\u8D44\u683C\u6838\u9A8C\u5E76\u751F\u6210\u7533\u8BF7\u8BB0\u5F55\u3002</div>');
  const rows = [["\u7533\u8BF7\u7F16\u53F7", wf.handoff.application], ["\u5BA2\u6237\u59D3\u540D", wf.profile.customer_name], ["\u8054\u7CFB\u65B9\u5F0F", wf.profile.phone], ["\u5BA2\u6237\u7C7B\u578B", wf.profile.customer_segment === "salaried" ? "\u53D7\u85AA\u5BA2\u6237" : "\u7ECF\u8425\u5BA2\u6237"], ["\u8D37\u6B3E\u7528\u9014", wf.profile.purpose], ["\u7533\u8BF7\u91D1\u989D", "\xA5" + cash(wf.profile.loan_amount)], ["\u7533\u8BF7\u671F\u9650", wf.profile.repayment_periods + "\u4E2A\u6708"], ["\u5DF2\u9009\u4EA7\u54C1", (_b = (_a = wf.ticket) == null ? void 0 : _a.product) == null ? void 0 : _b.name], ["\u8D44\u683C\u5DE5\u5355", (_c = wf.ticket) == null ? void 0 : _c.name], ["\u8D44\u683C\u6838\u9A8C", (_d = wf.qualification) == null ? void 0 : _d.status], ["\u751F\u6210\u65F6\u95F4", wf.handoff.confirmed_at]];
  return plWrap(4, `<div class="pl-intro"><h2>\u8D37\u6B3E\u7533\u8BF7\u8BB0\u5F55</h2><p>\u672C\u6B21\u8D37\u524D\u6D41\u7A0B\u751F\u6210\u7684\u7533\u8BF7\u4FE1\u606F\u3002</p></div><div class="wf-summary">${rows.map(([label, value]) => `<div><small>${esc(label)}</small><b>${esc(value)}</b></div>`).join("")}</div><div class="pl-actions"><a href="/app/preloan-complete">\u8FD4\u56DE\u5B8C\u6210\u8BB0\u5F55</a><button data-wf-action="download-ticket">\u4E0B\u8F7D\u5DE5\u5355\uFF08HTML\uFF09</button></div>`);
}
pages["/app/preloan-record"] = () => ({ title: "\u8D37\u6B3E\u7533\u8BF7\u8BB0\u5F55", heading: "\u8D37\u6B3E\u7533\u8BF7\u8BB0\u5F55", html: plRecord() });
