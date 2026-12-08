const pl8Stages = [
  ["repayment-management", "\u8FD8\u6B3E\u8BA1\u5212\u4E0E\u8FD8\u6B3E\u767B\u8BB0", "\u8D26\u52A1"],
  ["overdue-detection", "\u662F\u5426\u903E\u671F", "\u5224\u65AD"],
  ["normal-postloan-management", "\u6B63\u5E38\u8D37\u540E\u7BA1\u7406", "\u6B63\u5E38\u5206\u652F"],
  ["ai-collection-strategy", "\u50AC\u6536\u7B56\u7565\u5EFA\u8BAE", "\u903E\u671F\u5206\u652F"],
  ["ai-compliance-script", "\u6C9F\u901A\u8BDD\u672F\u8349\u7A3F", "\u903E\u671F\u5206\u652F"],
  ["ai-npl-disposal", "\u4EBA\u5DE5\u5904\u7F6E\u5EFA\u8BAE", "\u903E\u671F\u5206\u652F"],
  ["loan-closure", "\u8D37\u6B3E\u7ED3\u6E05", "\u6C47\u5408"],
  ["postloan-analytics", "\u8D37\u540E\u6570\u636E\u4E0E\u6548\u679C\u5206\u6790", "\u5206\u6790"],
  ["model-policy-evaluation", "\u6A21\u578B\u4E0E\u7B56\u7565\u590D\u76D8", "\u53CD\u9988"]
];
let pl8Data = null, pl8Loading = false, pl8Error = "", pl8Busy = null;
let pl8Draft = null;
let pl8AnalyticsPeriod = "";
let pl8Allocation = "oldest", pl8AdjustAllocation = "oldest", pl8Success = null;
let pl8Knowledge = null, pl8KnowledgeError = "", pl8KnowledgeBusy = false, pl8Answer = null;
let pl8KnowledgeSelected = "";
let pl8KnowledgeFilter = "\u5F85\u5BA1\u6838", pl8KnowledgeQuery = "";
let pl8AskedQuestion = "";
const pl8SelectionKey = "credit-postloan-selected-loan";
let pl8SelectedLoanId = (() => {
  try {
    return localStorage.getItem(pl8SelectionKey) || "";
  } catch (e) {
    return "";
  }
})();
let pl8NavEpoch = 0, pl8SeenEpoch = -1, pl8ReloadPending = false;
const pl8Today = () => {
  const d = /* @__PURE__ */ new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const pl8Esc = (value) => String(value != null ? value : "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pl8Money = (value) => `\xA5${Number(value || 0).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pl8Val = (value) => value === void 0 || value === null || value === "" ? "\u2014" : pl8Esc(value);
const pl8RouteLabel = (value) => value === "\u6B63\u5E38\u8D37\u540E\u7BA1\u7406" ? "\u6B63\u5E38\u8FD8\u6B3E\u89C2\u5BDF" : value;
const pl8Last = (list) => Array.isArray(list) && list.length ? list[list.length - 1] : null;
const pl8HasFutureReceipt = () => {
  var _a;
  return (((_a = pl8Data == null ? void 0 : pl8Data.case) == null ? void 0 : _a.receipts) || []).some((r) => String(r.received_at || "") > pl8Today());
};
const pl8AssessmentFresh = () => {
  const c = pl8Data == null ? void 0 : pl8Data.case, a = pl8Last(c == null ? void 0 : c.assessments);
  return !!a && (a.ledger_fingerprint ? a.ledger_fingerprint === c.ledger_fingerprint : a.ledger_revision === (c.payments || []).length);
};
const pl8CurrentRecord = (list, matchStrategy = false, matchContact = false) => {
  const c = pl8Data == null ? void 0 : pl8Data.case;
  if (!c || !pl8AssessmentFresh()) return null;
  const indices = new Set(pl8Data.current_assessment_indices || [c.assessments.length - 1]);
  const si = c.strategies.findLastIndex((r) => indices.has(r.assessment_index));
  const ci = c.contacts.findLastIndex((r) => {
    var _a;
    return indices.has(r.assessment_index) && ((_a = r.strategy_index) != null ? _a : si) === si;
  });
  return (list || []).slice().reverse().find((r) => {
    var _a, _b;
    return indices.has(r.assessment_index) && (!matchStrategy || ((_a = r.strategy_index) != null ? _a : si) === si) && (!matchContact || ((_b = r.contact_index) != null ? _b : ci) === ci);
  }) || null;
};
const pl8StageState = (index) => {
  var _a, _b;
  return ((_b = (_a = pl8Data == null ? void 0 : pl8Data.stages) == null ? void 0 : _a.find((s) => s.key === pl8Stages[index][0])) == null ? void 0 : _b.status) || (index === 0 ? "\u53EF\u529E\u7406" : "\u5F85\u529E\u7406");
};
const pl8CanOpen = (index) => index >= 6 || pl8StageState(index) !== "\u5F85\u529E\u7406";
const pl8DisplayStatus = (index, status) => index >= 6 && status === "\u5F85\u529E\u7406" ? "\u53EF\u67E5\u770B \xB7 \u5F85\u529E\u7406" : status;
const pl8Route = () => window.__PATH__ ? window.__PATH__() : decodeURI(location.pathname);
const pl8IsRoute = () => pl8Route() === "/app/credit-ai-postloan" || pl8Stages.some((s) => pl8Route() === `/app/${s[0]}`);
const pl8CaseQuery = () => pl8SelectedLoanId ? `?loan_id=${encodeURIComponent(pl8SelectedLoanId)}` : "";
const pl8SectionHref = (sectionId) => `/app/repayment-management${pl8CaseQuery()}#${sectionId}`;
async function pl8Load(force = false) {
  var _a, _b, _c;
  if (pl8Loading) {
    if (force) pl8ReloadPending = true;
    return;
  }
  if (pl8Data && !force) return;
  pl8Loading = true;
  pl8Error = "";
  try {
    const routeQuery = new URLSearchParams(location.search);
    const requestedScenario = routeQuery.get("scenario");
    const requestedLoanId = routeQuery.get("loan_id");
    if (requestedLoanId) pl8SelectedLoanId = requestedLoanId;
    let response = await fetch(window.__API__(`/api/postloan${pl8CaseQuery()}`), { cache: "no-store" });
    let payload = await response.json();
    if (response.status === 400 && pl8SelectedLoanId && String(payload.error || "").includes("\u8D37\u6B3E\u6848\u4F8B\u4E0D\u5B58\u5728")) {
      pl8SelectedLoanId = "";
      try {
        localStorage.removeItem(pl8SelectionKey);
      } catch (e) {
      }
      response = await fetch(window.__API__("/api/postloan"), { cache: "no-store" });
      payload = await response.json();
    }
    if (!response.ok) throw new Error(payload.error || "\u8D37\u540E\u6570\u636E\u8BFB\u53D6\u5931\u8D25");
    if (requestedScenario) {
      const matches = {
        normal: (item) => item.scenario === "NORMAL" && item.scenario_label === "\u6B63\u5E38\u8FD8\u6B3E",
        overdue: (item) => item.scenario === "OVERDUE" && item.route === "\u903E\u671F\u5904\u7F6E",
        closure: (item) => item.scenario === "CLOSED" && item.scenario_label === "\u5DF2\u7ED3\u6E05"
      };
      const target = (payload.cases || []).find(matches[requestedScenario] || (() => false));
      if (!target) throw new Error("\u5F53\u524D\u6CA1\u6709\u4E0E\u8BE5\u529E\u7406\u8DEF\u5F84\u5BF9\u5E94\u7684\u8D37\u6B3E\u8BB0\u5F55");
      if (((_a = payload.case) == null ? void 0 : _a.loan_id) !== target.loan_id) {
        response = await fetch(window.__API__(`/api/postloan?loan_id=${encodeURIComponent(target.loan_id)}`), { cache: "no-store" });
        payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "\u5BF9\u5E94\u8D37\u6B3E\u8BFB\u53D6\u5931\u8D25");
      }
      pl8SelectedLoanId = target.loan_id;
      history.replaceState(history.state, "", `${location.pathname}?loan_id=${encodeURIComponent(target.loan_id)}${location.hash}`);
    }
    if (((_b = payload.case) == null ? void 0 : _b.loan_id) && !payload.case.closure) {
      payload = await pl8Json("/api/postloan/sync-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loan_id: payload.case.loan_id })
      });
    }
    pl8Data = payload;
    if ((_c = payload.case) == null ? void 0 : _c.loan_id) {
      pl8SelectedLoanId = payload.case.loan_id;
      try {
        localStorage.setItem(pl8SelectionKey, pl8SelectedLoanId);
      } catch (e) {
      }
    }
  } catch (error) {
    pl8Error = error.message || "\u8D37\u540E\u6570\u636E\u8BFB\u53D6\u5931\u8D25";
  } finally {
    pl8Loading = false;
    if (pl8IsRoute()) render();
    if (pl8ReloadPending) {
      pl8ReloadPending = false;
      pl8Load(true);
    }
  }
}
function pl8Ensure() {
  if (/[?&]scenario=/.test(location.search || "")) pl8Data = null;
  if (pl8SeenEpoch !== pl8NavEpoch) {
    pl8SeenEpoch = pl8NavEpoch;
    queueMicrotask(() => pl8Load(true));
  } else if (!pl8Data && !pl8Loading && !pl8Error) queueMicrotask(() => pl8Load());
}
async function pl8Json(url, options) {
  const response = await fetch(window.__API__(url) + ((options == null ? void 0 : options.body) && options.body.length <= 5000 ? (url.includes("?") ? "&" : "?") + "__payload=" + encodeURIComponent(options.body) : ""), { cache: "no-store", ...options });
  let payload;
  try {
    payload = await response.json();
  } catch (e) {
    throw new Error("\u670D\u52A1\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u529E\u7406\u7ED3\u679C\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5");
  }
  if (!response.ok) throw new Error(payload.error || payload.message || "\u529E\u7406\u672A\u5B8C\u6210\uFF0C\u8BF7\u68C0\u67E5\u8F93\u5165\u540E\u91CD\u8BD5");
  return payload;
}
async function pl8LoadKnowledge() {
  try {
    pl8Knowledge = await pl8Json(`/api/postloan/knowledge${pl8CaseQuery()}`);
    pl8KnowledgeError = "";
  } catch (error) {
    pl8KnowledgeError = error.message || "\u77E5\u8BC6\u8BB0\u5F55\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6";
  }
  if (pl8IsRoute()) render();
}
function pl8Root(content) {
  return `<div class="pl8">${pl8Error ? `<div class="pl8-alert" role="alert">${pl8Esc(pl8Error)} <button type="button" data-pl8-refresh>\u91CD\u8BD5</button></div>` : ""}${content}</div>`;
}
function pl8LoadingPage() {
  pl8Ensure();
  return pl8Root(`<section class="pl8-panel"><h2>\u8D37\u540E\u7BA1\u7406</h2><p>\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u8D37\u6B3E\u4E0E\u8FD8\u6B3E\u8BA1\u5212\u2026</p></section>`);
}
function pl8NoLoan() {
  return pl8Root(`<section class="pl8-panel"><h2>\u8D37\u540E\u7BA1\u7406</h2><p>\u5F53\u524D\u5C1A\u65E0\u5DF2\u5B8C\u6210\u653E\u6B3E\u7684\u8D37\u6B3E\u3002\u8BF7\u5148\u5728\u8D37\u4E2D\u5B8C\u6210\u201C\u521B\u5EFA\u8D37\u6B3E\u4E0E\u653E\u6B3E\u201D\u3002</p><a class="pl8-link" href="/app/credit-ai-midloan">\u8FD4\u56DE\u8D37\u4E2D\u5DE5\u4F5C\u53F0</a><button type="button" data-pl8-refresh>\u91CD\u65B0\u8BFB\u53D6</button></section>`);
}
function pl8StageNode(index) {
  const [slug, label, type] = pl8Stages[index], status = pl8StageState(index);
  const body = `<i>${pl8StageNumber(index)}</i><b>${pl8Esc(label)}</b><small>${pl8Esc(type)} \xB7 ${pl8Esc(pl8DisplayStatus(index, status))}</small>`;
  return pl8CanOpen(index) ? `<a class="pl8-node ${status === "\u5DF2\u5B8C\u6210" ? "is-done" : ""} ${status === "\u5F85\u529E\u7406" ? "is-preview" : ""}" href="/app/${slug}">${body}</a>` : `<div class="pl8-node is-locked" aria-disabled="true">${body}</div>`;
}
function pl8StageNumber(index) {
  var _a, _b;
  const overdue = ((_a = pl8Data == null ? void 0 : pl8Data.summary) == null ? void 0 : _a.route) === "\u903E\u671F\u5904\u7F6E" || Number(((_b = pl8Data == null ? void 0 : pl8Data.summary) == null ? void 0 : _b.dpd) || 0) > 0;
  const path = overdue ? [0, 1, 3, 4, 5, 6, 7, 8] : [0, 1, 6, 7, 8];
  return String(path.indexOf(index) + 1 || index + 1).padStart(2, "0");
}
function pl8KnowledgePanel() {
  const priority = (x) => {
    var _a;
    return x.source_kind === "\u8FD8\u6B3E\u8BA1\u5212" ? 3 : x.source_kind === "\u7CFB\u7EDF\u8BA1\u7B97\u89C4\u5219" ? 4 : ((_a = x.source_kind) == null ? void 0 : _a.includes("\u6D41\u6C34")) ? 1 : 0;
  };
  const entries = ((pl8Knowledge == null ? void 0 : pl8Knowledge.entries) || []).slice().sort((a, b) => Number(b.status === "\u5F85\u5BA1\u6838") - Number(a.status === "\u5F85\u5BA1\u6838") || priority(a) - priority(b));
  const query = pl8KnowledgeQuery.trim().toLowerCase();
  const visible = entries.filter((x) => (pl8KnowledgeFilter === "\u5168\u90E8" || x.status === pl8KnowledgeFilter) && (!query || `${x.question} ${x.answer} ${x.source_kind} ${x.source_ref}`.toLowerCase().includes(query)));
  const selected = visible.find((x) => x.source_id === pl8KnowledgeSelected) || visible[0];
  pl8KnowledgeSelected = (selected == null ? void 0 : selected.source_id) || "";
  const citations = ((pl8Answer == null ? void 0 : pl8Answer.citations) || []).map((x) => `${pl8Val(x.source_kind || "\u4E1A\u52A1\u8BB0\u5F55")} ${pl8Val(x.source_ref || x.source_id)} \xB7 v${pl8Val(x.version || 1)}`).join("\uFF1B");
  const actions = (selected == null ? void 0 : selected.status) === "\u5F85\u5BA1\u6838" ? [["approve", "\u6838\u51C6"]] : (selected == null ? void 0 : selected.status) === "\u5DF2\u6838\u51C6" ? [["edit", "\u4FEE\u6539\u5DF2\u6838\u51C6\u77E5\u8BC6"], ["retire", "\u505C\u7528\u5DF2\u6838\u51C6\u77E5\u8BC6"]] : [];
  const reviewForm = actions.length && (selected == null ? void 0 : selected.source_valid) !== false ? pl8Form("knowledge-review", pl8Input("\u5BA1\u6838\u4EBA", "reviewer", "text", "", "required") + pl8Select("\u5904\u7406\u65B9\u5F0F", "action", actions, actions[0][0]) + pl8Input("\u95EE\u9898", "question", "text", selected.question) + pl8Text("\u7B54\u590D", "answer", selected.answer) + pl8Text("\u5BA1\u6838\u6216\u4FEE\u6539\u539F\u56E0", "reason", "", 'placeholder="\u4FEE\u6539\u6216\u505C\u7528\u65F6\u5FC5\u586B"'), "\u4FDD\u5B58\u77E5\u8BC6\u5BA1\u6838", "\u5BA1\u6838\u7ED3\u679C\u5199\u5165\u6765\u6E90\u8BB0\u5F55\u53CA\u7248\u672C\u5386\u53F2\uFF1B\u4FEE\u6539\u5DF2\u6838\u51C6\u5185\u5BB9\u65F6\u987B\u8BF4\u660E\u539F\u56E0\u3002") : `<p class="pl8-muted">${(selected == null ? void 0 : selected.source_valid) === false ? pl8Val(selected.validation_message || "\u6765\u6E90\u5DF2\u53D8\u5316\uFF0C\u4E0D\u80FD\u6838\u51C6\u8FD9\u6761\u5019\u9009\u77E5\u8BC6\u3002") : "\u5F53\u524D\u8BB0\u5F55\u53EA\u4F9B\u67E5\u9605\u3002"}</p>`;
  return `<section class="pl8-panel pl8-knowledge"><div class="pl8-head"><div><span>\u6A2A\u5411\u4E1A\u52A1\u652F\u6301</span><h3>\u77E5\u8BC6\u6C89\u6DC0\u4E0E\u6807\u51C6\u5316\u95EE\u7B54</h3></div><small>${pl8Knowledge ? `\u5DF2\u6838\u51C6 ${pl8Knowledge.approved_count || 0} \xB7 \u5F85\u5BA1\u6838 ${pl8Knowledge.candidate_count || 0}` : "\u8BFB\u53D6\u4E2D"}</small></div><p class="pl8-muted">\u4EC5\u5DF2\u6838\u51C6\u7684\u77E5\u8BC6\u548C\u7CFB\u7EDF\u89C4\u5219\u53EF\u7528\u4E8E\u56DE\u7B54\uFF1B\u4EBA\u5DE5\u6838\u5BF9\u6765\u6E90\u540E\u518D\u91C7\u7EB3\uFF0C\u4E0D\u4EE3\u66FF\u5BA1\u6279\u6216\u5BA2\u6237\u786E\u8BA4\u3002</p>${(pl8Success == null ? void 0 : pl8Success.kind) === "knowledge-review" ? `<div class="pl8-success" role="status">${pl8Esc(pl8Success.message)}</div>` : ""}
  ${pl8KnowledgeError ? `<div class="pl8-alert" role="alert">${pl8Esc(pl8KnowledgeError)} <button type="button" data-pl8-knowledge-refresh>\u91CD\u8BD5</button></div>` : ""}
  <div class="pl8-knowledge-grid"><div><h4>\u6765\u6E90\u4E0E\u5BA1\u6838</h4><div class="pl8-knowledge-filter"><select data-pl8-knowledge-filter aria-label="\u77E5\u8BC6\u72B6\u6001\u7B5B\u9009"><option value="\u5F85\u5BA1\u6838" ${pl8KnowledgeFilter === "\u5F85\u5BA1\u6838" ? "selected" : ""}>\u5F85\u5BA1\u6838</option><option value="\u5DF2\u6838\u51C6" ${pl8KnowledgeFilter === "\u5DF2\u6838\u51C6" ? "selected" : ""}>\u5DF2\u6838\u51C6</option><option value="\u5168\u90E8" ${pl8KnowledgeFilter === "\u5168\u90E8" ? "selected" : ""}>\u5168\u90E8\u6765\u6E90</option></select><input type="search" data-pl8-knowledge-search aria-label="\u641C\u7D22\u77E5\u8BC6\u6765\u6E90" placeholder="\u641C\u7D22\u95EE\u9898\u6216\u6765\u6E90" value="${pl8Esc(pl8KnowledgeQuery)}"></div><p class="pl8-muted">\u663E\u793A ${visible.length} / ${entries.length} \u6761\u6765\u6E90</p>${visible.length ? `<div class="pl8-knowledge-list">${visible.map((x) => `<button type="button" data-pl8-knowledge-select="${pl8Esc(x.source_id)}" class="${x.source_id === (selected == null ? void 0 : selected.source_id) ? "selected" : ""}"><b>${pl8Val(x.question)}</b><small>${pl8Val(x.status)} \xB7 ${pl8Val(x.source_kind)} \xB7 ${pl8Val(x.source_ref)}</small></button>`).join("")}</div>` : '<p class="pl8-muted">\u5F53\u524D\u7B5B\u9009\u4E0B\u6CA1\u6709\u8BB0\u5F55\uFF0C\u53EF\u5207\u6362\u72B6\u6001\u6216\u8C03\u6574\u5173\u952E\u8BCD\u3002</p>'}
  ${selected ? `<div class="pl8-knowledge-detail"><b>${pl8Val(selected.question)}</b><p>${pl8Val(selected.answer)}</p><small>\u6765\u6E90 ${pl8Val(selected.source_ref)} \xB7 \u7248\u672C ${pl8Val(selected.version)} \xB7 ${pl8Val(selected.status)}</small></div>${reviewForm}` : ""}</div>
  <div><h4>\u4E1A\u52A1\u95EE\u7B54</h4>${pl8Form("knowledge-ask", pl8Text("\u529E\u7406\u95EE\u9898", "question", pl8AskedQuestion, 'required placeholder="\u4F8B\u5982\uFF1A\u8FD9\u7B14\u8D37\u6B3E\u5F53\u524D\u4E3A\u4F55\u4E0D\u80FD\u7ED3\u6E05\uFF1F"'), "\u67E5\u8BE2\u5DF2\u6838\u51C6\u77E5\u8BC6", "\u7B54\u590D\u4F1A\u5217\u51FA\u53EF\u6838\u5BF9\u7684\u6765\u6E90\uFF1B\u8BC1\u636E\u4E0D\u8DB3\u65F6\u4F1A\u660E\u786E\u63D0\u793A\u3002")}${pl8Answer ? `<div class="pl8-result" role="status"><h4>${pl8Answer.supported ? "\u6709\u4F9D\u636E\u7684\u7B54\u590D" : "\u8BC1\u636E\u4E0D\u8DB3"}</h4><p>${pl8Val(pl8Answer.answer)}</p>${citations ? `<small>\u4F9D\u636E\uFF1A${citations}</small>` : ""}</div>` : ""}</div></div></section>`;
}
function pl8Overview() {
  pl8Ensure();
  if (!pl8Data) return pl8LoadingPage();
  const c = pl8Data.case, s = pl8Data.summary;
  if (!(c == null ? void 0 : c.loan_id)) return pl8NoLoan();
  const overdue = s.route === "\u903E\u671F\u5904\u7F6E" || Number(s.dpd || 0) > 0;
  const cases = pl8Data.cases || [], selected = cases.find((x) => x.loan_id === c.loan_id);
  const activeStages = overdue ? [0, 1, 3, 4, 5, 6, 7, 8] : [0, 1, 6, 7, 8];
  const milestones = [(c.receipts || []).length > 0, pl8AssessmentFresh(), overdue ? pl8StageState(4) === "\u5DF2\u5B8C\u6210" : (c.normal_reviews || []).length > 0, !!c.closure, (c.evaluations || []).length > 0];
  const completed = milestones.filter(Boolean).length;
  const tasks = pl8Data.followup_tasks || [], openTasks = tasks.filter((task) => task.status !== "\u5DF2\u5B8C\u6210");
  const taskPanel = `<section class="pl8-panel"><div class="pl8-head"><div><span>\u5F53\u524D\u8D37\u6B3E</span><h3>\u8DDF\u8FDB\u5F85\u529E</h3></div><small>${openTasks.length} \u9879\u672A\u5B8C\u6210</small></div>${tasks.length ? `<div class="pl8-scroll"><table class="pl8-table"><thead><tr><th>\u4E8B\u9879</th><th>\u5230\u671F\u65E5</th><th>\u72B6\u6001</th><th>\u5185\u5BB9</th></tr></thead><tbody>${tasks.slice(-8).map((task) => `<tr><td>${pl8Val(task.type)}</td><td>${pl8Val(task.due_date)}</td><td>${pl8Val(task.status)}</td><td><a href="/app/${pl8Esc(task.route)}">${pl8Val(task.detail)}</a></td></tr>`).join("")}</tbody></table></div>` : '<p class="pl8-muted">\u5F53\u524D\u6CA1\u6709\u8DDF\u8FDB\u5F85\u529E\u3002</p>'}${openTasks.length ? pl8Form("complete-followup", pl8Select("\u9009\u62E9\u5F85\u529E", "task_id", openTasks.map((task) => [task.id, `${task.type} \xB7 ${task.due_date}`]), openTasks[0].id) + pl8Select("\u529E\u7406\u7ED3\u679C", "result", ["\u5DF2\u5B8C\u6210\u68C0\u67E5", "\u5DF2\u5151\u73B0", "\u672A\u5151\u73B0", "\u65E0\u9700\u7EE7\u7EED"], openTasks[0].type === "\u627F\u8BFA\u8FD8\u6B3E\u8DDF\u8FDB" ? "\u672A\u5151\u73B0" : "\u5DF2\u5B8C\u6210\u68C0\u67E5") + pl8Input("\u5173\u8054\u5230\u8D26\u6D41\u6C34\uFF08\u5151\u73B0\u65F6\u5FC5\u586B\uFF09", "reference", "text", "") + pl8Input("\u529E\u7406\u4EBA\u5458", "operator", "text", "", "required") + pl8Text("\u529E\u7406\u8BF4\u660E", "note", "", "required"), "\u4FDD\u5B58\u8DDF\u8FDB\u7ED3\u679C", "\u627F\u8BFA\u8FD8\u6B3E\u6807\u8BB0\u4E3A\u5DF2\u5151\u73B0\u65F6\uFF0C\u5FC5\u987B\u5173\u8054\u5DF2\u767B\u8BB0\u7684\u5230\u8D26\u6D41\u6C34\u3002") : ""}</section>`;
  return pl8Root(`<section class="pl8-hero"><div><span>\u4FE1\u8D37 AI \xB7 \u8D37\u540E</span><h2>\u8D37\u540E\u5DE5\u4F5C\u8BF4\u660E</h2><p>\u6309\u8FD8\u6B3E\u8BA1\u5212\u767B\u8BB0\u5B9E\u6536\uFF0C\u5728\u903E\u671F\u5224\u65AD\u4E2D\u6301\u7EED\u89C2\u5BDF\u6B63\u5E38\u8FD8\u6B3E\u4E0E\u5386\u53F2\u5C65\u7EA6\uFF1B\u51FA\u73B0\u903E\u671F\u65F6\u8FDB\u5165\u8DDF\u8FDB\u5904\u7F6E\u3002\u7ED3\u6E05\u540E\u6C47\u603B\u8D37\u6B3E\u8868\u73B0\uFF0C\u5E76\u5F62\u6210\u5F85\u9A8C\u8BC1\u7684\u6A21\u578B\u548C\u7B56\u7565\u6539\u8FDB\u5EFA\u8BAE\u3002</p></div></section>
  <section class="pl8-panel pl8-case-progress"><div class="pl8-head"><div><span>\u5F53\u524D\u8D37\u6B3E\u4E0E\u529E\u7406\u8FDB\u5EA6</span><h3>${pl8Val(c.customer)} \xB7 ${pl8Val(c.product)}</h3></div><small>${pl8Val((selected == null ? void 0 : selected.scenario_label) || "\u8D37\u540E\u529E\u7406")}</small></div><div class="pl8-case-progress-main"><label>\u5207\u6362\u8D37\u6B3E\u6848\u4F8B<select data-pl8-case-select aria-label="\u5207\u6362\u8D37\u6B3E\u6848\u4F8B">${cases.map((x) => `<option value="${pl8Esc(x.loan_id)}" ${x.loan_id === c.loan_id ? "selected" : ""}>${pl8Esc(x.customer)} \xB7 ${pl8Esc(x.product)} \xB7 ${pl8Esc(x.scenario_label)}${x.demo_only ? "" : ""}</option>`).join("")}</select></label><div><small>\u8D37\u6B3E\u7F16\u53F7</small><strong>${pl8Esc(c.loan_id)}</strong></div><div><small>\u5F53\u524D\u8DEF\u5F84</small><strong>${overdue ? "\u903E\u671F\u8DDF\u8FDB" : "\u6B63\u5E38\u8FD8\u6B3E"}</strong></div><a href="/app/repayment-management${pl8CaseQuery()}">\u67E5\u770B\u8FD8\u6B3E\u8BA1\u5212 \u2192</a></div><div class="pl8-progress-track"><span style="width:${Math.round(completed / milestones.length * 100)}%"></span></div><small>\u5DF2\u8FBE\u6210 ${completed} / ${milestones.length} \u4E2A\u9636\u6BB5\u76EE\u6807 \xB7 \u8FD8\u6B3E\u767B\u8BB0\u6309\u671F\u5FAA\u73AF\u529E\u7406 \xB7 ${pl8Val(s.loan_status)}${c.demo_only ? "" : ""}</small></section>
  ${taskPanel}<div class="pl8-summary"><div><small>\u5269\u4F59\u672C\u91D1</small><b>${pl8Money(s.outstanding_principal)}</b><span>\u653E\u6B3E\u672C\u91D1 ${pl8Money(c.amount)}</span></div><div><small>${overdue ? "\u6700\u65E9\u672A\u6E05\u5230\u671F\u65E5" : "\u4E0B\u4E00\u8FD8\u6B3E\u65E5"}</small><b>${pl8Val(s.next_due_date)}</b><span>${overdue ? `\u4E0B\u4E00\u672A\u6765\u5230\u671F\u65E5 ${pl8Val(s.next_future_due_date)}` : `\u5171 ${pl8Val(c.months)} \u671F`}</span></div><div><small>\u5F53\u524D\u903E\u671F</small><b>${pl8Val(s.dpd)} \u5929</b><span>${pl8Val(pl8RouteLabel(s.route))}</span></div><div><small>\u672C\u5730\u767B\u8BB0\u6536\u6B3E</small><b>${pl8Money(s.paid_amount)}</b><span>${pl8HasFutureReceipt() ? "\u542B\u65E7\u7248\u672A\u6765\u65E5\u671F\u8BB0\u5F55" : "\u4EE5\u672C\u7B14\u8D37\u6B3E\u767B\u8BB0\u4E3A\u51C6"}</span></div></div>
  <section class="pl8-panel pl8-flow"><div class="pl8-head"><div><span>\u4E1A\u52A1\u6D41\u7A0B</span><h3>${overdue ? "\u903E\u671F\u8DDF\u8FDB\u6D41\u7A0B" : "\u6B63\u5E38\u8FD8\u6B3E\u6D41\u7A0B"}</h3></div><small>\u968F\u5F53\u524D\u8D37\u6B3E\u6848\u4F8B\u5207\u6362</small></div><div class="pl8-flow-phase"><div class="pl8-phase-label"><b>\u7B2C\u4E00\u9636\u6BB5</b><span>\u8FD8\u6B3E\u767B\u8BB0\u4E0E\u72B6\u6001\u5224\u65AD</span></div><div class="pl8-phase-nodes">${pl8StageNode(0)}<span class="pl8-arrow">\u2192</span>${pl8StageNode(1)}</div></div><div class="pl8-flow-phase"><div class="pl8-phase-label"><b>\u7B2C\u4E8C\u9636\u6BB5</b><span>${overdue ? "\u903E\u671F\u8DDF\u8FDB\u4E0E\u4EBA\u5DE5\u5904\u7F6E" : "\u6B63\u5E38\u8FD8\u6B3E\u6301\u7EED\u89C2\u5BDF"}</span></div><div class="pl8-phase-nodes">${overdue ? `${pl8StageNode(3)}<span class="pl8-arrow">\u2192</span>${pl8StageNode(4)}<span class="pl8-arrow">\u2192</span>${pl8StageNode(5)}` : `<div class="pl8-flow-loop"><b>\u6309\u671F\u5FAA\u73AF</b><p>\u672C\u671F\u8DDF\u8FDB\u548C\u5386\u53F2\u5C65\u7EA6\u89C2\u5BDF\u5DF2\u5408\u5E76\u5230\u201C\u662F\u5426\u903E\u671F\u201D\u3002\u4E0B\u671F\u767B\u8BB0\u5230\u8D26\u540E\uFF0C\u7CFB\u7EDF\u81EA\u52A8\u66F4\u65B0\u72B6\u6001\uFF1B\u7ED3\u6E05\u540E\u53EA\u8BFB\u3002</p><a href="/app/overdue-detection">\u67E5\u770B\u6B63\u5E38\u8FD8\u6B3E\u89C2\u5BDF \u2192</a></div>`}</div></div><div class="pl8-flow-phase"><div class="pl8-phase-label"><b>\u7B2C\u4E09\u9636\u6BB5</b><span>\u7ED3\u6E05\u3001\u6548\u679C\u5206\u6790\u4E0E\u6A21\u578B\u53CD\u9988</span></div><div class="pl8-phase-nodes">${pl8StageNode(6)}<span class="pl8-arrow">\u2192</span>${pl8StageNode(7)}<span class="pl8-arrow">\u2192</span>${pl8StageNode(8)}</div></div></section>`);
}
function pl8Nav(active) {
  const overdue = pl8Data.summary.route === "\u903E\u671F\u5904\u7F6E" || Number(pl8Data.summary.dpd || 0) > 0;
  return `<nav class="pl8-nav" aria-label="\u8D37\u540E\u529E\u7406\u8282\u70B9">${pl8Stages.map(([slug, label], i) => {
    if (i === 2 || !overdue && i >= 3 && i <= 5) return "";
    const status = pl8StageState(i), body = `<i>${pl8StageNumber(i)}</i><span>${pl8Esc(label)}</span><small>${pl8Esc(pl8DisplayStatus(i, status))}</small>`;
    return pl8CanOpen(i) ? `<a href="/app/${slug}" class="${i === active ? "active" : ""} ${status === "\u5DF2\u5B8C\u6210" ? "done" : ""}">${body}</a>` : `<div class="locked" aria-disabled="true">${body}</div>`;
  }).join("")}</nav>`;
}
function pl8Pairs(items) {
  return `<div class="pl8-pairs">${items.map(([label, value]) => `<div><small>${pl8Esc(label)}</small><b>${pl8Val(value)}</b></div>`).join("")}</div>`;
}
function pl8Field(label, name, control, hint = "") {
  return `<label class="pl8-field"><span>${pl8Esc(label)}</span>${control.replaceAll(' name=""', ` name="${name}"`)}${hint ? `<small>${pl8Esc(hint)}</small>` : ""}</label>`;
}
function pl8Input(label, name, type, value, attrs = "") {
  return pl8Field(label, name, `<input name="" type="${type}" value="${pl8Esc(value != null ? value : "")}" ${attrs}>`);
}
function pl8Select(label, name, options, selected) {
  return pl8Field(label, name, `<select name="">${options.map((o) => {
    const [value, text] = Array.isArray(o) ? o : [o, o];
    return `<option value="${pl8Esc(value)}" ${value === selected ? "selected" : ""}>${pl8Esc(text)}</option>`;
  }).join("")}</select>`);
}
function pl8Text(label, name, value, attrs = "") {
  return pl8Field(label, name, `<textarea name="" ${attrs}>${pl8Esc(value || "")}</textarea>`);
}
function pl8Form(kind, fields, button, help = "", disabled = false) {
  var _a, _b, _c, _d, _e, _f;
  const pendingClosure = kind === "closure" && Number(((_a = pl8Data == null ? void 0 : pl8Data.summary) == null ? void 0 : _a.remaining_total) || 0) >= 5e-3;
  const pendingEarly = kind === "closure" && !((_b = pl8Data == null ? void 0 : pl8Data.case) == null ? void 0 : _b.early_settlement_quote) && String(((_e = (_d = (_c = pl8Data == null ? void 0 : pl8Data.case) == null ? void 0 : _c.schedule) == null ? void 0 : _d.at(-1)) == null ? void 0 : _e.due_date) || "") > pl8Today();
  const pendingEvaluation = kind === "evaluation" && !((_f = pl8Data == null ? void 0 : pl8Data.case) == null ? void 0 : _f.closure);
  let html = `<form class="pl8-form" data-pl8-form="${kind}"><div class="pl8-form-grid">${fields}</div>${help ? `<p class="pl8-muted">${pl8Esc(help)}</p>` : ""}<button type="submit" class="pl8-primary" ${pl8Busy || disabled || pendingClosure || pendingEarly || pendingEvaluation ? "disabled" : ""}>${pl8Esc(button)}</button></form>`;
  if ((pl8Draft == null ? void 0 : pl8Draft.kind) === kind) {
    const box = document.createElement("div");
    box.innerHTML = html;
    box.querySelectorAll("input[name],select[name],textarea[name]").forEach((input) => {
      const value = pl8Draft.fields[input.name];
      if (input.type === "checkbox") input.checked = value === "on";
      else if (input.type === "file") return;
      else if (value !== void 0) input.value = value;
    });
    html = box.innerHTML;
  }
  return html;
}
function pl8Trace(record) {
  const trace = (record == null ? void 0 : record.trace) || [];
  if (!trace.length) return "";
  return `<div class="pl8-trace"><h4>\u5206\u6790\u52A9\u624B \xB7 \u5904\u7406\u8BB0\u5F55</h4><ol>${trace.map((step) => `<li><b>${pl8Val(step.title)}</b><p>${pl8Val(pl8RouteLabel(step.detail))}</p></li>`).join("")}</ol></div>`;
}
function pl8BusyView() {
  if (!pl8Busy) return "";
  const steps = pl8Busy.steps || ["\u8BFB\u53D6\u5F53\u524D\u4E1A\u52A1\u8BB0\u5F55", "\u6838\u5BF9\u8F93\u5165\u4E0E\u89C4\u5219", "\u4FDD\u5B58\u672C\u6B21\u529E\u7406\u7ED3\u679C"];
  return `<section class="pl8-panel pl8-processing" aria-live="polite"><h3>\u5206\u6790\u52A9\u624B</h3><p>\u6B63\u5728\u5904\u7406\u672C\u6B21\u529E\u7406\uFF0C\u8BF7\u7A0D\u5019\u3002</p><ol>${steps.map((step, i) => `<li class="${i <= pl8Busy.step ? "current" : ""}"><span>${String(i + 1).padStart(2, "0")}</span>${pl8Esc(step)}</li>`).join("")}</ol></section>`;
}
function pl8Schedule() {
  var _a;
  const rows = ((_a = pl8Data == null ? void 0 : pl8Data.case) == null ? void 0 : _a.schedule) || [];
  return `<div class="pl8-scroll"><table class="pl8-table"><thead><tr><th>\u671F\u6B21</th><th>\u5230\u671F\u65E5</th><th>\u5E94\u8FD8\u672C\u91D1</th><th>\u5E94\u8FD8\u5229\u606F</th><th>\u7D2F\u8BA1\u767B\u8BB0\u6536\u6B3E</th><th>\u672A\u8FD8\u91D1\u989D</th><th>\u72B6\u6001</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${pl8Val(r.period)}</td><td>${pl8Val(r.due_date)}</td><td>${pl8Money(r.principal_due)}</td><td>${pl8Money(r.interest_due)}</td><td>${pl8Money(r.total_paid)}</td><td>${pl8Money(Number(r.remaining_principal || 0) + Number(r.remaining_interest || 0))}</td><td>${pl8Val(r.status)}</td></tr>`).join("")}</tbody></table></div>`;
}
function pl8ReceiptRows() {
  var _a, _b;
  const payments = ((_a = pl8Data == null ? void 0 : pl8Data.case) == null ? void 0 : _a.payments) || [], receipts = ((_b = pl8Data == null ? void 0 : pl8Data.case) == null ? void 0 : _b.receipts) || [];
  if (receipts.length) return receipts.slice().reverse().map((r) => {
    const allocations = payments.filter((p) => p.reference === r.reference);
    return { ...r, allocations: allocations.length ? allocations : r.allocations || [] };
  });
  const groups = /* @__PURE__ */ new Map();
  payments.forEach((p) => {
    if (!groups.has(p.reference)) groups.set(p.reference, { ...p, allocations: [] });
    groups.get(p.reference).allocations.push(p);
  });
  return [...groups.values()].reverse().map((r) => ({ ...r, amount: r.allocations.reduce((n, p) => n + Number(p.amount || 0), 0) }));
}
function pl8PaymentTable() {
  const rows = pl8ReceiptRows();
  return rows.length ? `<div class="pl8-scroll"><table class="pl8-table"><thead><tr><th>\u767B\u8BB0\u65E5\u671F</th><th>\u4EA4\u6613\u6D41\u6C34</th><th>\u767B\u8BB0\u91D1\u989D</th><th>\u5206\u914D\u671F\u6B21</th><th>\u51ED\u8BC1\u72B6\u6001</th><th>\u6E20\u9053 / \u7ECF\u529E\u4EBA</th><th>\u64CD\u4F5C\u65F6\u95F4</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${pl8Val(r.received_at)}${String(r.received_at || "") > pl8Today() ? '<br><small class="pl8-demo-tag">\u672A\u6765\u65E5\u671F\u5F85\u6838\u5BF9</small>' : ""}</td><td>${pl8Val(r.reference)}</td><td>${pl8Money(r.amount)}</td><td>${r.allocations.length ? r.allocations.map((p) => `\u7B2C ${pl8Val(p.period)} \u671F ${pl8Money(p.amount)}`).join("<br>") : pl8Val(r.period)}</td><td>${pl8Val(r.evidence_status || "\u65E7\u7248\u624B\u5DE5\u767B\u8BB0")}</td><td>${pl8Val(r.channel)}<br>${pl8Val(r.operator)}</td><td>${pl8Val(r.created_at || r.time)}</td></tr>`).join("")}</tbody></table></div>` : '<p class="pl8-muted">\u5F53\u524D\u5C1A\u65E0\u8FD8\u6B3E\u767B\u8BB0\u3002</p>';
}
function pl8AllocationSummary(parts) {
  return (parts || []).map((part) => `\u7B2C ${pl8Val(part.period)} \u671F ${pl8Money(part.amount)}`).join("\u3001") || "\u672A\u5206\u914D";
}
function pl8Repayment() {
  var _a, _b;
  const c = pl8Data.case, unpaid = (c.schedule || []).filter((r) => Number(r.remaining_principal || 0) + Number(r.remaining_interest || 0) > 0), open = unpaid[0], period = (open == null ? void 0 : open.period) || 1;
  const options = unpaid.map((r) => [String(r.period), `\u7B2C ${r.period} \u671F \xB7 ${r.due_date} \xB7 \u672A\u8FD8 ${pl8Money(Number(r.remaining_principal || 0) + Number(r.remaining_interest || 0))}`]);
  const entries = c.bank_entries || [], pending = entries.filter((x) => x.status === "\u5F85\u6838\u5BF9"), ready = entries.filter((x) => x.status === "\u5DF2\u6838\u5BF9" && !x.consumed_at);
  const importForm = pl8Form("import-bank-entries", `<label class="pl8-field"><span>\u4E0A\u4F20\u5230\u8D26\u6D41\u6C34</span><input type="file" name="bank_file" accept=".csv,.xlsx" required><small>\u652F\u6301 CSV\u3001XLSX\uFF1B\u6587\u4EF6\u987B\u5305\u542B\u8D37\u6B3E\u7F16\u53F7\u3001\u4EA4\u6613\u6D41\u6C34\u53F7\u3001\u5230\u8D26\u65E5\u671F\u3001\u5230\u8D26\u91D1\u989D\u3002</small></label>` + pl8Input("\u5BFC\u5165\u7ECF\u529E\u4EBA", "operator", "text", "", "required"), "\u5BFC\u5165\u5F85\u6838\u5BF9\u6D41\u6C34");
  const verifyForm = pending.length ? pl8Form("verify-bank-entry", pl8Select("\u5F85\u6838\u5BF9\u6D41\u6C34", "bank_entry_id", pending.map((x) => [x.id, `${x.reference} \xB7 ${x.received_at} \xB7 ${pl8Money(x.amount)}`]), pending[0].id) + pl8Input("\u6838\u5BF9\u4EBA", "reviewer", "text", "", "required"), "\u786E\u8BA4\u6D41\u6C34\u5DF2\u6838\u5BF9", "\u6838\u5BF9\u4EBA\u987B\u4E0E\u5BFC\u5165\u7ECF\u529E\u4EBA\u4E0D\u540C\uFF1B\u6838\u5BF9\u540E\u4ECD\u9700\u5355\u72EC\u767B\u8BB0\u5206\u914D\u3002") : '<p class="pl8-muted">\u5F53\u524D\u6CA1\u6709\u5F85\u6838\u5BF9\u6D41\u6C34\u3002</p>';
  const registration = open && ready.length ? pl8Form(
    "repayment",
    pl8Select("\u5DF2\u6838\u5BF9\u7684\u5230\u8D26\u6D41\u6C34", "bank_entry_id", ready.map((x) => [x.id, `${x.reference} \xB7 ${x.received_at} \xB7 ${pl8Money(x.amount)}`]), ready[0].id) + pl8Select("\u5206\u914D\u65B9\u5F0F", "allocation", [["oldest", "\u6309\u6700\u65E9\u672A\u6E05\u671F\u6B21\u4F9D\u6B21\u62B5\u6263"], ["period", "\u6307\u5B9A\u671F\u6B21\uFF08\u9700\u590D\u6838\u8DE8\u671F\u539F\u56E0\uFF09"]], pl8Allocation) + `<div class="pl8-period-field ${pl8Allocation === "oldest" ? "is-hidden" : ""}">${pl8Select("\u8FD8\u6B3E\u671F\u6B21", "period", options, String(period))}${pl8Text("\u8DE8\u671F\u6307\u5B9A\u539F\u56E0", "manual_override_reason", "")}${pl8Input("\u8DE8\u671F\u590D\u6838\u4EBA", "manual_override_reviewer", "text", "")}</div>` + pl8Input("\u767B\u8BB0\u7ECF\u529E\u4EBA", "operator", "text", "", "required") + pl8Text("\u5907\u6CE8", "note", ""),
    "\u786E\u8BA4\u5230\u8D26\u5206\u914D",
    "\u4EE5\u5DF2\u6838\u5BF9\u6D41\u6C34\u7684\u91D1\u989D\u548C\u65E5\u671F\u4E3A\u51C6\uFF0C\u9ED8\u8BA4\u5148\u62B5\u6263\u6700\u65E9\u672A\u6E05\u671F\u6B21\uFF1B\u5982\u679C\u6307\u5B9A\u540E\u7EED\u671F\u6B21\uFF0C\u987B\u586B\u5199\u539F\u56E0\u5E76\u7531\u53E6\u4E00\u4EBA\u590D\u6838\u3002"
  ) : open ? '<p class="pl8-inline-note">\u5148\u5BFC\u5165\u5E76\u6838\u5BF9\u5230\u8D26\u6D41\u6C34\uFF0C\u624D\u80FD\u767B\u8BB0\u8FD8\u6B3E\u3002\u672A\u6838\u5BF9\u8BB0\u5F55\u4E0D\u4F1A\u6539\u53D8\u903E\u671F\u5224\u65AD\u3002</p>' : '<p class="pl8-muted">\u6240\u6709\u671F\u6B21\u5DF2\u767B\u8BB0\u8DB3\u989D\uFF0C\u8BF7\u524D\u5F80\u8D37\u6B3E\u7ED3\u6E05\u73AF\u8282\u6838\u5BF9\u3002</p>';
  const receipts = (c.receipts || []).slice().reverse(), voided = (c.voided_receipts || []).slice().reverse();
  const allocationHistory = (c.history || []).filter((item) => item.action === "\u8C03\u6574\u6536\u6B3E\u5206\u914D").slice().reverse();
  const adjustment = receipts.length && !c.closure ? `<details class="pl8-correction" id="pl8-adjust-allocation"><summary>\u4EC5\u8C03\u6574\u671F\u6B21\u5206\u914D</summary><p class="pl8-muted">\u9002\u7528\u4E8E\u4EA4\u6613\u6D41\u6C34\u3001\u5230\u8D26\u65E5\u671F\u548C\u91D1\u989D\u5747\u6B63\u786E\uFF0C\u4EC5\u5206\u914D\u671F\u6B21\u6709\u8BEF\u7684\u60C5\u51B5\u3002\u539F\u51ED\u8BC1\u548C\u4EA4\u6613\u53F7\u4FDD\u7559\u3002</p>${pl8Form(
    "adjust-allocation",
    pl8Select("\u5DF2\u767B\u8BB0\u6D41\u6C34", "reference", receipts.map((r) => [r.reference, `${r.reference} \xB7 ${pl8Money(r.amount)} \xB7 ${pl8AllocationSummary(r.allocations)}`]), receipts[0].reference) + pl8Select("\u8C03\u6574\u540E\u5206\u914D\u65B9\u5F0F", "allocation", [["oldest", "\u6309\u6700\u65E9\u672A\u6E05\u671F\u6B21\u4F9D\u6B21\u62B5\u6263"], ["period", "\u6307\u5B9A\u4E00\u4E2A\u76EE\u6807\u671F\u6B21"]], pl8AdjustAllocation) + `<div class="pl8-period-field ${pl8AdjustAllocation === "oldest" ? "is-hidden" : ""}">${pl8Select("\u76EE\u6807\u671F\u6B21", "period", (c.schedule || []).map((r) => [String(r.period), `\u7B2C ${r.period} \u671F \xB7 ${r.due_date}`]), String(((_b = (_a = c.schedule) == null ? void 0 : _a[0]) == null ? void 0 : _b.period) || 1))}</div>` + pl8Input("\u8C03\u6574\u7ECF\u529E\u4EBA", "operator", "text", "", "required") + pl8Input("\u72EC\u7ACB\u590D\u6838\u4EBA", "reviewer", "text", "", "required") + pl8Text("\u8C03\u6574\u539F\u56E0", "reason", "", "required") + `<label class="pl8-ack"><input type="checkbox" name="acknowledge_reallocation"><span>\u82E5\u540E\u7EED\u6536\u6B3E\u5206\u914D\u53D8\u5316\uFF0C\u5DF2\u6838\u5BF9\u5E76\u786E\u8BA4\u91CD\u65B0\u5206\u914D\u3002</span></label>`,
    "\u6838\u5BF9\u5E76\u8C03\u6574\u5206\u914D",
    "\u7CFB\u7EDF\u53EA\u4FEE\u6539\u672C\u5730\u671F\u6B21\u4E0E\u672C\u606F\u5206\u914D\uFF0C\u4E0D\u4F5C\u5E9F\u539F\u6D41\u6C34\u6216\u6539\u52A8\u5230\u8D26\u91D1\u989D\uFF1B\u7ED3\u6E05\u540E\u4E0D\u80FD\u8C03\u6574\u3002"
  )}</details>` : "";
  const correction = receipts.length && !c.closure ? `<details class="pl8-correction" id="pl8-correction"><summary>\u64A4\u9500\u9519\u8BEF\u6536\u6B3E\u767B\u8BB0</summary><p class="pl8-muted">\u4EC5\u5728\u5230\u8D26\u6D41\u6C34\u672C\u8EAB\u6709\u8BEF\u65F6\u4F7F\u7528\u3002\u64A4\u9500\u8F83\u65E9\u6D41\u6C34\u53EF\u80FD\u91CD\u6392\u540E\u7EED\u6536\u6B3E\uFF1B\u7CFB\u7EDF\u4F1A\u63D0\u793A\u53D7\u5F71\u54CD\u7684\u6D41\u6C34\u3002</p>${pl8Form("correct-repayment", pl8Select("\u5F85\u64A4\u9500\u6D41\u6C34", "reference", receipts.map((r) => [r.reference, `${r.reference} \xB7 ${pl8Money(r.amount)} \xB7 ${r.received_at}`]), receipts[0].reference) + pl8Input("\u66F4\u6B63\u7ECF\u529E\u4EBA", "operator", "text", "", "required") + pl8Text("\u66F4\u6B63\u539F\u56E0", "reason", "", "required") + `<label class="pl8-ack"><input type="checkbox" name="acknowledge_reallocation"><span>\u82E5\u540E\u7EED\u6536\u6B3E\u5206\u914D\u53D8\u5316\uFF0C\u5DF2\u6838\u5BF9\u5E76\u786E\u8BA4\u91CD\u65B0\u5206\u914D\u3002</span></label>`, "\u64A4\u9500\u9519\u8BEF\u767B\u8BB0", "\u4EC5\u66F4\u6B63\u672C\u5730\u53F0\u8D26\uFF0C\u4E0D\u53D1\u8D77\u771F\u5B9E\u8D44\u91D1\u9000\u56DE\u3002\u539F\u51ED\u8BC1\u4F5C\u5E9F\u540E\u987B\u91CD\u65B0\u5BFC\u5165\u6B63\u786E\u6D41\u6C34\u3002")}</details>` : '<p class="pl8-muted">\u5F53\u524D\u6CA1\u6709\u53EF\u66F4\u6B63\u7684\u6536\u6B3E\u767B\u8BB0\uFF0C\u6216\u8D37\u6B3E\u5DF2\u7ED3\u6E05\u3002</p>';
  const adjustmentAudit = allocationHistory.length ? `<div class="pl8-observation-history"><h4>\u671F\u6B21\u5206\u914D\u8C03\u6574\u8BB0\u5F55</h4>${allocationHistory.map((item) => `<p class="pl8-muted">${pl8Val(item.time)} \xB7 ${pl8Val(item.reference)} \xB7 ${pl8AllocationSummary(item.before)} \u2192 ${pl8AllocationSummary(item.after)} \xB7 \u7ECF\u529E ${pl8Val(item.operator)} / \u590D\u6838 ${pl8Val(item.reviewer)} \xB7 ${pl8Val(item.reason)}</p>${(item.reallocated || []).map((change) => `<p class="pl8-muted">\u53D7\u5F71\u54CD\u6D41\u6C34 ${pl8Val(change.reference)}\uFF1A${pl8AllocationSummary(change.before)} \u2192 ${pl8AllocationSummary(change.after)}</p>`).join("")}`).join("")}</div>` : "";
  return `<div class="pl8-columns"><section class="pl8-panel"><div class="pl8-head"><div><span>\u5148\u6838\u5BF9\u51ED\u8BC1\uFF0C\u518D\u5206\u914D\u5230\u8D26</span><h3>\u5230\u8D26\u6D41\u6C34\u4E0E\u8FD8\u6B3E\u767B\u8BB0</h3></div></div><p class="pl8-muted">\u5230\u671F\u65E5\u6765\u6E90\uFF1A${pl8Val(c.due_date_source || "\u672C\u5730\u63A8\u7B97")}\uFF1B\u5BBD\u9650\u671F\uFF1A${pl8Val(c.grace_source)}</p><button type="button" data-pl8-template>\u4E0B\u8F7D\u672C\u7B14\u8D37\u6B3E\u6D41\u6C34\u6A21\u677F</button>${importForm}${verifyForm}${registration}</section><section class="pl8-panel"><div class="pl8-head"><div><span>\u5F53\u524D\u8D37\u6B3E</span><h3>${pl8Val(c.customer)} \xB7 ${pl8Val(c.product)}</h3></div></div>${pl8Pairs([["\u8D37\u6B3E\u7F16\u53F7", c.loan_id], ["\u6700\u65E9\u672A\u6E05\u5230\u671F\u65E5", pl8Data.summary.next_due_date], ["\u4E0B\u4E00\u672A\u6765\u5230\u671F\u65E5", pl8Data.summary.next_future_due_date], ["\u5F53\u524D\u903E\u671F", `${pl8Data.summary.dpd || 0} \u5929`], ["\u5230\u671F\u672A\u8FD8", pl8Money(pl8Data.summary.overdue_amount)], ["\u5168\u671F\u8BA1\u5212\u5269\u4F59", pl8Money(pl8Data.summary.remaining_total)]])}<p class="pl8-muted">\u6B64\u5904\u53EA\u8BB0\u5F55\u672C\u5730\u4E0A\u4F20\u5E76\u7ECF\u4EBA\u5DE5\u6838\u5BF9\u7684\u6D41\u6C34\uFF0C\u4E0D\u53D1\u8D77\u8D44\u91D1\u5212\u8F6C\u3002\u7ECF\u529E\u4EBA\u4E0E\u6838\u5BF9\u4EBA\u4E3A\u672C\u5730\u58F0\u660E\u8EAB\u4EFD\uFF0C\u5C1A\u672A\u63A5\u5165\u673A\u6784\u7EDF\u4E00\u8BA4\u8BC1\uFF1B\u65E7\u7248\u624B\u5DE5\u767B\u8BB0\u4ECD\u53EF\u5728\u4E0B\u65B9\u8FFD\u6EAF\u3002</p></section></div><section class="pl8-panel"><h3>\u5206\u671F\u8FD8\u6B3E\u8BA1\u5212</h3>${pl8Schedule()}</section><section class="pl8-panel"><h3>\u5F85\u8BA4\u9886\u4E0E\u5DF2\u6838\u5BF9\u6D41\u6C34</h3>${entries.length ? `<div class="pl8-scroll"><table class="pl8-table"><thead><tr><th>\u6D41\u6C34\u53F7</th><th>\u5230\u8D26\u65E5\u671F</th><th>\u91D1\u989D</th><th>\u72B6\u6001</th><th>\u6765\u6E90\u6587\u4EF6</th><th>\u6838\u5BF9\u4EBA</th></tr></thead><tbody>${entries.slice().reverse().map((x) => `<tr><td>${pl8Val(x.reference)}</td><td>${pl8Val(x.received_at)}</td><td>${pl8Money(x.amount)}</td><td>${pl8Val(x.status)}</td><td><a href="/api/postloan/receipt-evidence?loan_id=${encodeURIComponent(c.loan_id)}&hash=${pl8Esc(x.source_hash)}" download>${pl8Val(x.source_file)}</a></td><td>${pl8Val(x.reviewed_by)}</td></tr>`).join("")}</tbody></table></div>` : '<p class="pl8-muted">\u5C1A\u65E0\u5BFC\u5165\u6D41\u6C34\uFF1B\u53EF\u5148\u4E0B\u8F7D\u6A21\u677F\u586B\u5199\u4E00\u7B14\u5230\u8D26\u518D\u4E0A\u4F20\u3002</p>'}</section><section class="pl8-panel"><h3>\u5DF2\u767B\u8BB0\u6536\u6B3E\u4E0E\u66F4\u6B63</h3>${pl8PaymentTable()}${adjustment}${correction}${adjustmentAudit}${voided.length ? `<div class="pl8-observation-history"><h4>\u66F4\u6B63\u8BB0\u5F55</h4>${voided.map((r) => `<p class="pl8-muted">${pl8Val(r.voided_at)} \xB7 ${pl8Val(r.reference)} \xB7 ${pl8Money(r.amount)} \xB7 ${pl8Val(r.void_operator)} \xB7 ${pl8Val(r.void_reason)}</p>`).join("")}</div>` : ""}</section>`;
}
function pl8Assess({ leftExtra = "", rightExtra = "" } = {}) {
  var _a;
  const c = pl8Data.case, s = pl8Data.summary;
  const status = c.closure ? "\u5DF2\u7ED3\u6E05" : s.route === "\u903E\u671F\u5904\u7F6E" ? "\u5DF2\u903E\u671F" : "\u6B63\u5E38\u8FD8\u6B3E";
  return `<div class="pl8-assess-layout"><div class="pl8-assess-column">${pl8HistoryCard()}${pl8NormalReview()}${leftExtra}</div><div class="pl8-assess-column"><section class="pl8-panel"><div class="pl8-head"><div><span>\u7CFB\u7EDF\u81EA\u52A8\u8BFB\u53D6\u8BA1\u5212\u4E0E\u5230\u8D26</span><h3>\u903E\u671F\u5224\u65AD</h3></div></div><strong class="pl8-assess-status">${pl8Esc(status)}</strong><p class="pl8-muted">\u4F9D\u636E\u5F53\u524D\u8D37\u6B3E\u7684\u5230\u671F\u8BA1\u5212\u3001\u5DF2\u6838\u5BF9\u6536\u6B3E\u53CA\u5BBD\u9650\u671F\u81EA\u52A8\u5224\u65AD\u3002\u5230\u8D26\u6709\u8BEF\u65F6\u8BF7\u5148\u66F4\u6B63\u53F0\u8D26\uFF0C\u9875\u9762\u4F1A\u91CD\u65B0\u8BA1\u7B97\u3002</p>${pl8Pairs([["\u6838\u7B97\u65E5\u671F", s.as_of], ["\u5230\u671F\u65E5\u6765\u6E90", c.due_date_source || "\u672C\u5730\u63A8\u7B97"], ["\u5BBD\u9650\u5929\u6570", `${(_a = c.grace_days) != null ? _a : 0} \u5929`], ["\u5BBD\u9650\u671F\u6765\u6E90", c.grace_source || "\u672C\u5730\u56FA\u5B9A\u53E3\u5F84"], ["\u5224\u65AD\u7ED3\u679C", pl8RouteLabel(s.route)]])}<a class="pl8-link" data-pl10-section href="/app/repayment-management#pl10-repayment">\u6838\u5BF9\u5230\u8D26\u4E0E\u5206\u914D \u2192</a>${pl8HasFutureReceipt() ? '<p class="pl8-future-note">\u5305\u542B\u65E7\u7248\u672A\u6765\u65E5\u671F\u767B\u8BB0\uFF0C\u8BF7\u5148\u6838\u5BF9\u8FD9\u4E9B\u6D41\u6C34\u3002</p>' : ""}</section><section class="pl8-panel"><h3>\u5F53\u524D\u8FD8\u6B3E\u72B6\u6001</h3>${pl8Pairs([["\u6700\u65E9\u672A\u6E05\u5230\u671F\u65E5", s.next_due_date], ["\u4E0B\u4E00\u672A\u6765\u5230\u671F\u65E5", s.next_future_due_date], ["\u5168\u671F\u8BA1\u5212\u5269\u4F59\u5E94\u8FD8", pl8Money(s.remaining_total)], ["\u5F53\u524D\u903E\u671F\u91D1\u989D", pl8Money(s.overdue_amount)], ["\u5F53\u524D\u903E\u671F\u5929\u6570", `${s.dpd || 0} \u5929`], ["\u7D2F\u8BA1\u767B\u8BB0\u6536\u6B3E", pl8Money(s.paid_amount)], ["\u8D37\u6B3E\u72B6\u6001", s.loan_status]])}</section>${rightExtra}</div></div>`;
}
function pl8HistoryCard() {
  var _a, _b, _c;
  const s = pl8Data.summary, a = pl8Data.analytics || {};
  const historical = Number(a.historical_overdue_periods || 0), watch = historical > 0;
  const overdue = s.route === "\u903E\u671F\u5904\u7F6E", settling = Number(s.remaining_total || 0) < 5e-3;
  const hint = overdue ? "\u6838\u5BF9\u5F53\u524D\u672A\u6E05\u903E\u671F\u6B3E\u9879\u53CA\u5BA2\u6237\u60C5\u51B5" : settling ? "\u6838\u5BF9\u7ED3\u6E05\u6761\u4EF6" : watch ? "\u91CD\u70B9\u6838\u5BF9\u4E0B\u4E00\u671F\u5230\u8D26\u53CA\u5BA2\u6237\u60C5\u51B5\u53D8\u5316" : "\u6309\u8BA1\u5212\u6301\u7EED\u89C2\u5BDF";
  const note = overdue ? "\u5F53\u524D\u4ECD\u6709\u672A\u6E05\u903E\u671F\uFF0C\u5E94\u7ED3\u5408\u5230\u8D26\u8BB0\u5F55\u548C\u5BA2\u6237\u8054\u7CFB\u6301\u7EED\u8DDF\u8FDB\u3002" : settling ? "\u8BA1\u5212\u6B3E\u9879\u5DF2\u767B\u8BB0\u8DB3\u989D\uFF0C\u4E0B\u4E00\u6B65\u6838\u5BF9\u7ED3\u6E05\u6761\u4EF6\u3002" : watch ? "\u6B64\u524D\u53D1\u751F\u8FC7\u903E\u671F\uFF0C\u540E\u7EED\u5E94\u5173\u6CE8\u8FD8\u6B3E\u548C\u5BA2\u6237\u60C5\u51B5\u53D8\u5316\u3002" : "\u5F53\u524D\u6CA1\u6709\u903E\u671F\u8BB0\u5F55\uFF0C\u4ECD\u9700\u6309\u8BA1\u5212\u6838\u5BF9\u4E0B\u4E00\u671F\u5230\u8D26\u3002";
  return `<section class="pl8-panel pl8-observation"><div class="pl8-head"><div><span>\u5F53\u524D\u8D37\u6B3E \xB7 \u5C65\u7EA6\u89C2\u5BDF</span><h3>\u5386\u53F2\u5C65\u7EA6</h3></div><small>${overdue ? "\u5F53\u524D\u903E\u671F \xB7 \u6301\u7EED\u8DDF\u8FDB" : watch ? "\u66FE\u53D1\u751F\u903E\u671F \xB7 \u91CD\u70B9\u5173\u6CE8" : "\u5F53\u524D\u65E0\u903E\u671F\u8BB0\u5F55"}</small></div><p class="pl8-muted">\u5C65\u7EA6\u8BB0\u5F55\u7528\u4E8E\u786E\u5B9A\u4EBA\u5DE5\u5173\u6CE8\u91CD\u70B9\uFF0C\u4E0D\u4EE3\u8868\u5BF9\u672A\u6765\u903E\u671F\u7684\u9884\u6D4B\u7ED3\u8BBA\u3002</p>${pl8Pairs([["\u53D1\u751F\u903E\u671F\u671F\u6B21", `${(_a = a.historical_overdue_periods) != null ? _a : 0} \u671F`], ["\u5176\u4E2D\u5DF2\u8865\u9F50", `${(_b = a.cured_overdue_periods) != null ? _b : 0} \u671F`], ["\u8BB0\u5F55\u4E2D\u6700\u9AD8\u903E\u671F", `${(_c = a.max_recorded_dpd) != null ? _c : 0} \u5929`], ["\u5F53\u524D\u903E\u671F", `${s.dpd || 0} \u5929`], ["\u6700\u65E9\u672A\u6E05\u5230\u671F\u65E5", s.next_due_date], ["\u8DDF\u8FDB\u63D0\u793A", hint]])}<p class="pl8-muted">${note}</p></section>`;
}
function pl8NormalReview() {
  const c = pl8Data.case, a = pl8Last(c.assessments), r = pl8CurrentRecord(c.normal_reviews), recent = pl8Last(c.normal_reviews);
  const checks = [["repayment_reminder", "\u5230\u671F\u63D0\u9192"], ["fund_usage", "\u8D37\u6B3E\u7528\u9014\u6838\u5BF9"], ["contact_valid", "\u8054\u7CFB\u65B9\u5F0F\u6838\u5BF9"], ["risk_monitor", "\u98CE\u9669\u53D8\u5316\u89C2\u5BDF"]];
  const form = c.closure ? '<p class="pl8-inline-note">\u8D37\u6B3E\u5DF2\u7ED3\u6E05\uFF0C\u672C\u671F\u8DDF\u8FDB\u4EC5\u4F9B\u67E5\u770B\uFF0C\u4E0D\u80FD\u65B0\u589E\u68C0\u67E5\u8BB0\u5F55\u3002</p>' : !pl8AssessmentFresh() ? '<p class="pl8-inline-note">\u7CFB\u7EDF\u6B63\u5728\u66F4\u65B0\u8FD8\u6B3E\u72B6\u6001\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u540E\u518D\u8BB0\u5F55\u672C\u671F\u8DDF\u8FDB\u3002</p>' : (a == null ? void 0 : a.route) === "\u903E\u671F\u5904\u7F6E" ? '<p class="pl8-inline-note">\u672C\u671F\u5DF2\u903E\u671F\uFF0C\u8BF7\u8FDB\u5165\u903E\u671F\u8DDF\u8FDB\u6D41\u7A0B\u5904\u7406\u5BA2\u6237\u8054\u7CFB\u4E0E\u5904\u7F6E\u3002</p><a class="pl8-link" data-pl10-section href="/app/repayment-management#pl10-followup">\u8FDB\u5165\u903E\u671F\u8DDF\u8FDB \u2192</a>' : pl8Form("normal-review", `<div class="pl8-checks">${checks.map(([key, label]) => {
    var _a;
    return `<label><input type="checkbox" name="${key}" ${((_a = r == null ? void 0 : r.checks) == null ? void 0 : _a[key]) ? "checked" : ""}><span>${label}</span></label>`;
  }).join("")}</div>` + pl8Select("\u5BA2\u6237\u8054\u7CFB\u60C5\u51B5", "contact_result", ["\u5DF2\u8054\u7CFB\uFF0C\u60C5\u51B5\u6B63\u5E38", "\u672A\u8054\u7CFB\uFF0C\u5F85\u56DE\u8BBF", "\u8054\u7CFB\u65B9\u5F0F\u9700\u66F4\u65B0"], (r == null ? void 0 : r.contact_result) || "\u5DF2\u8054\u7CFB\uFF0C\u60C5\u51B5\u6B63\u5E38") + pl8Input("\u4E0B\u6B21\u8DDF\u8FDB\u65E5\u671F", "next_review_date", "date", (r == null ? void 0 : r.next_review_date) || "", "required") + pl8Text("\u68C0\u67E5\u8BB0\u5F55", "note", (r == null ? void 0 : r.note) || "", "required"), "\u4FDD\u5B58\u672C\u671F\u8DDF\u8FDB", "\u52FE\u9009\u9879\u662F\u4EBA\u5DE5\u6838\u5BF9\u8BB0\u5F55\uFF0C\u4E0D\u4F1A\u81EA\u52A8\u53D1\u9001\u63D0\u9192\u6216\u8C03\u7528\u9884\u6D4B\u6A21\u578B\u3002\u4E0B\u671F\u767B\u8BB0\u5230\u8D26\u540E\u7CFB\u7EDF\u4F1A\u81EA\u52A8\u66F4\u65B0\u72B6\u6001\u3002");
  return `<section class="pl8-panel pl8-followup"><div class="pl8-head"><div><span>\u5BA2\u6237\u60C5\u51B5 \xB7 \u672C\u671F\u8BB0\u5F55</span><h3>\u672C\u671F\u8DDF\u8FDB</h3></div></div>${form}${recent ? `<div class="pl8-observation-history"><h4>\u6700\u8FD1\u4E00\u6B21\u8DDF\u8FDB</h4>${pl8Pairs([["\u4FDD\u5B58\u65F6\u95F4", recent.time || recent.created_at], ["\u8054\u7CFB\u60C5\u51B5", recent.contact_result], ["\u4E0B\u6B21\u8DDF\u8FDB", recent.next_review_date], ["\u5907\u6CE8", recent.note]])}</div>` : ""}</section>`;
}
function pl8Strategy() {
  var _a, _b, _c, _d, _e, _f;
  const r = pl8CurrentRecord(pl8Data.case.strategies), s = pl8Data.summary;
  const dpd = Number(s.dpd || 0), stage = dpd <= 7 ? "\u521D\u671F\u63D0\u9192" : dpd <= 30 ? "\u6301\u7EED\u8DDF\u8FDB" : dpd <= 60 ? "\u91CD\u70B9\u8DDF\u8FDB" : "\u4E13\u9879\u7814\u5224";
  const basis = r ? `<div class="pl8-trace"><h4>\u5EFA\u8BAE\u4F9D\u636E</h4><ol><li><b>\u903E\u671F\u60C5\u51B5</b><p>\u5F53\u524D\u903E\u671F ${pl8Val(s.dpd)} \u5929\uFF0C\u672A\u8FD8 ${pl8Money(s.overdue_amount)}\u3002</p></li><li><b>\u5BA2\u6237\u6838\u5B9E\u60C5\u51B5</b><p>\u8FD8\u6B3E\u80FD\u529B\uFF1A${pl8Val((_a = r.inputs) == null ? void 0 : _a.ability)}\uFF1B\u8FD8\u6B3E\u610F\u613F\uFF1A${pl8Val((_b = r.inputs) == null ? void 0 : _b.willingness)}\uFF1B\u8054\u7CFB\u65B9\u5F0F\uFF1A${pl8Val((_c = r.inputs) == null ? void 0 : _c.contact_status)}\u3002</p></li><li><b>\u8054\u7CFB\u5B89\u6392</b><p>${pl8Val(r.channel)}\uFF0C${pl8Val(r.frequency)}\uFF1B\u7531 ${pl8Val(r.owner)} \u6838\u5BF9\u540E\u6267\u884C\u3002</p></li></ol></div>` : "";
  return `<div class="pl8-columns"><section class="pl8-panel"><div class="pl8-head"><div><span>\u903E\u671F ${pl8Val(s.dpd)} \u5929 \xB7 ${pl8Money(s.overdue_amount)}</span><h3>\u5236\u5B9A\u5BA2\u6237\u8DDF\u8FDB\u65B9\u6848</h3></div></div>${pl8Form("strategy", pl8Select("\u5BA2\u6237\u5F53\u524D\u8FD8\u6B3E\u80FD\u529B", "ability", ["\u6B63\u5E38", "\u6682\u65F6\u56F0\u96BE", "\u660E\u663E\u4E0D\u8DB3", "\u5F85\u6838\u5B9E"], ((_d = r == null ? void 0 : r.inputs) == null ? void 0 : _d.ability) || "\u5F85\u6838\u5B9E") + pl8Select("\u5BA2\u6237\u8FD8\u6B3E\u610F\u613F", "willingness", ["\u826F\u597D", "\u4E00\u822C", "\u62D2\u7EDD\u6C9F\u901A", "\u5F85\u6838\u5B9E"], ((_e = r == null ? void 0 : r.inputs) == null ? void 0 : _e.willingness) || "\u5F85\u6838\u5B9E") + pl8Select("\u8054\u7CFB\u65B9\u5F0F", "contact_status", ["\u8054\u7CFB\u65B9\u5F0F\u6709\u6548", "\u8054\u7CFB\u65B9\u5F0F\u9700\u6838\u5B9E", "\u8054\u7CFB\u65B9\u5F0F\u5931\u6548"], ((_f = r == null ? void 0 : r.inputs) == null ? void 0 : _f.contact_status) || "\u8054\u7CFB\u65B9\u5F0F\u6709\u6548") + pl8Input("\u8DDF\u8FDB\u4EBA\u5458", "owner", "text", (r == null ? void 0 : r.owner) || "\u8D37\u540E\u5BA2\u6237\u7ECF\u7406", "required") + pl8Text("\u73B0\u573A\u6838\u5B9E\u8BB0\u5F55", "note", (r == null ? void 0 : r.note) || ""), "\u751F\u6210\u8DDF\u8FDB\u65B9\u6848", "\u8BF7\u7ED3\u5408\u5BA2\u6237\u5B9E\u9645\u60C5\u51B5\u6838\u5B9E\u5E76\u786E\u8BA4\uFF1B\u4FDD\u5B58\u5EFA\u8BAE\u540E\uFF0C\u518D\u5982\u5B9E\u767B\u8BB0\u5BA2\u6237\u8054\u7CFB\u7ED3\u679C\u3002")}</section><section class="pl8-panel"><div class="pl8-head"><div><span>\u5F53\u524D\u903E\u671F \xB7 ${stage}</span><h3>\u8DDF\u8FDB\u5EFA\u8BAE</h3></div></div><p class="pl8-muted">\u7ED3\u5408\u672A\u8FD8\u91D1\u989D\u3001\u903E\u671F\u65F6\u95F4\u53CA\u5BA2\u6237\u8FD8\u6B3E\u80FD\u529B\u548C\u610F\u613F\uFF0C\u786E\u5B9A\u8054\u7CFB\u5B89\u6392\u4E0E\u540E\u7EED\u5904\u7406\u65B9\u5F0F\u3002</p>${r ? `${pl8Pairs([["\u8DDF\u8FDB\u9636\u6BB5", stage], ["\u5EFA\u8BAE\u6E20\u9053", r.channel], ["\u8DDF\u8FDB\u9891\u6B21", r.frequency], ["\u4E0B\u4E00\u6B65", r.next_action], ["\u8D1F\u8D23\u4EBA", r.owner]])}${basis}` : '<p class="pl8-inline-note">\u8BF7\u5148\u6838\u5B9E\u5BA2\u6237\u8FD8\u6B3E\u80FD\u529B\u3001\u610F\u613F\u548C\u8054\u7CFB\u65B9\u5F0F\uFF0C\u751F\u6210\u5EFA\u8BAE\u540E\u7531\u5BA2\u6237\u7ECF\u7406\u786E\u8BA4\u6267\u884C\u3002</p>'}</section></div>`;
}
function pl8Contact() {
  const r = pl8CurrentRecord(pl8Data.case.contacts, true), strategy = pl8CurrentRecord(pl8Data.case.strategies), draft = pl8CurrentRecord(pl8Data.case.contact_drafts, true);
  const draftForm = pl8Form("contact-draft", pl8Select("\u6C9F\u901A\u6E20\u9053", "channel", ["\u7535\u8BDD", "\u77ED\u4FE1", "\u67DC\u9762", "\u5B98\u65B9 App"], (draft == null ? void 0 : draft.channel) || "\u7535\u8BDD") + pl8Select("\u6C9F\u901A\u573A\u666F", "scene", ["\u9996\u6B21\u903E\u671F\u63D0\u9192", "\u627F\u8BFA\u8FD8\u6B3E\u8DDF\u8FDB", "\u8FD8\u6B3E\u56F0\u96BE\u6C9F\u901A", "\u4FE1\u606F\u6838\u5B9E"], (draft == null ? void 0 : draft.scene) || "\u9996\u6B21\u903E\u671F\u63D0\u9192") + pl8Input("\u7ECF\u529E\u4EBA", "operator", "text", (draft == null ? void 0 : draft.operator) || "\u8D37\u540E\u5BA2\u6237\u7ECF\u7406", "required"), "\u751F\u6210\u6C9F\u901A\u8349\u7A3F", "\u6839\u636E\u5F53\u524D\u903E\u671F\u548C\u5DF2\u786E\u8BA4\u7684\u8DDF\u8FDB\u7B56\u7565\u5F62\u6210\u5EFA\u8BAE\uFF1B\u751F\u6210\u8349\u7A3F\u4E0D\u4F1A\u767B\u8BB0\u5B9E\u9645\u8054\u7CFB\u3002");
  const draftUsed = !!draft && (r == null ? void 0 : r.draft_id) === draft.id;
  const contactForm = draft && !draftUsed ? pl8Form("contact", `<input type="hidden" name="draft_id" value="${pl8Esc(draft.id)}">` + pl8Select("\u5B9E\u9645\u6C9F\u901A\u6E20\u9053", "channel", ["\u7535\u8BDD", "\u77ED\u4FE1", "\u67DC\u9762", "\u5B98\u65B9 App"], draft.channel || "\u7535\u8BDD") + pl8Select("\u6C9F\u901A\u573A\u666F", "scene", ["\u9996\u6B21\u903E\u671F\u63D0\u9192", "\u627F\u8BFA\u8FD8\u6B3E\u8DDF\u8FDB", "\u8FD8\u6B3E\u56F0\u96BE\u6C9F\u901A", "\u4FE1\u606F\u6838\u5B9E"], draft.scene || "\u9996\u6B21\u903E\u671F\u63D0\u9192") + pl8Input("\u5B9E\u9645\u6C9F\u901A\u7ECF\u529E\u4EBA", "operator", "text", draft.operator, "required") + pl8Text("\u5F00\u573A\u8BF4\u660E", "opening", draft.opening, "required") + pl8Text("\u6C9F\u901A\u5185\u5BB9", "message", draft.message, "required") + pl8Select("\u8054\u7CFB\u7ED3\u679C", "result", ["\u5DF2\u8054\u7CFB\uFF0C\u627F\u8BFA\u8FD8\u6B3E", "\u5DF2\u8054\u7CFB\uFF0C\u9700\u7EE7\u7EED\u6C9F\u901A", "\u672A\u63A5\u901A", "\u53F7\u7801\u9700\u6838\u5B9E"], "\u5DF2\u8054\u7CFB\uFF0C\u9700\u7EE7\u7EED\u6C9F\u901A") + pl8Input("\u627F\u8BFA\u8FD8\u6B3E\u65E5\u671F", "promise_date", "date", "") + pl8Input("\u540E\u7EED\u4EFB\u52A1", "next_task", "text", (strategy == null ? void 0 : strategy.next_action) || "\u7EE7\u7EED\u6838\u5BF9\u8FD8\u6B3E\u5B89\u6392") + pl8Text("\u5B9E\u9645\u6C9F\u901A\u5907\u6CE8", "note", "") + `<label class="pl8-ack"><input type="checkbox" name="acknowledged" required><span>\u6211\u5DF2\u4EBA\u5DE5\u590D\u6838\u8BDD\u672F\uFF0C\u5E76\u786E\u8BA4\u4EE5\u4E0B\u8054\u7CFB\u7ED3\u679C\u6765\u81EA\u5B9E\u9645\u6C9F\u901A\u3002</span></label>`, "\u786E\u8BA4\u5E76\u4FDD\u5B58\u5B9E\u9645\u8054\u7CFB", "\u672C\u5730\u63AA\u8F9E\u68C0\u67E5\u4EC5\u4F5C\u63D0\u793A\uFF1B\u4ECD\u9700\u4EBA\u5DE5\u628A\u5173\u6C9F\u901A\u8FB9\u754C\u548C\u5BA2\u6237\u4FE1\u606F\u4FDD\u62A4\u3002") : draftUsed ? '<p class="pl8-inline-note">\u672C\u8349\u7A3F\u5DF2\u5F62\u6210\u5B9E\u9645\u8054\u7CFB\u8BB0\u5F55\uFF1B\u82E5\u9700\u518D\u6B21\u8054\u7CFB\uFF0C\u8BF7\u751F\u6210\u65B0\u8349\u7A3F\u3002</p>' : '<p class="pl8-muted">\u5148\u751F\u6210\u4E0E\u5F53\u524D\u7B56\u7565\u5173\u8054\u7684\u6C9F\u901A\u8349\u7A3F\uFF0C\u518D\u4EBA\u5DE5\u7F16\u8F91\u5E76\u786E\u8BA4\u5B9E\u9645\u8054\u7CFB\u3002</p>';
  return `<div class="pl8-columns"><section class="pl8-panel"><h3>\u8349\u7A3F\u4E0E\u4EBA\u5DE5\u786E\u8BA4</h3>${strategy ? `<p class="pl8-muted">\u5F53\u524D\u7B56\u7565\uFF1A${pl8Val(strategy.level)} \xB7 ${pl8Val(strategy.channel)} \xB7 ${pl8Val(strategy.next_action)}</p>` : ""}${draftForm}${draft ? `<div class="pl8-result"><h4>\u6700\u65B0\u6C9F\u901A\u8349\u7A3F</h4>${pl8Pairs([["\u8349\u7A3F\u7F16\u53F7", draft.id], ["\u6E20\u9053", draft.channel], ["\u573A\u666F", draft.scene]])}<ul class="pl8-check-results">${(draft.checks || []).map((x) => `<li><b>${pl8Val(x.item)}</b><span>${pl8Val(x.result)}</span></li>`).join("")}</ul>${pl8Trace(draft)}</div>` : ""}${contactForm}</section><section class="pl8-panel"><h3>\u5DF2\u4FDD\u5B58\u7684\u5B9E\u9645\u8054\u7CFB</h3>${r ? `${pl8Pairs([["\u6C9F\u901A\u65F6\u95F4", r.time || r.created_at], ["\u7ECF\u529E\u4EBA", r.operator], ["\u6E20\u9053", r.channel], ["\u7ED3\u679C", r.result], ["\u627F\u8BFA\u65E5\u671F", r.promise_date], ["\u540E\u7EED\u4EFB\u52A1", r.next_task]])}<div class="pl8-quoted"><b>\u4FDD\u5B58\u7684\u8BDD\u672F</b><p>${pl8Val(r.opening)}</p><p>${pl8Val(r.message)}</p></div>${pl8Trace(r)}` : '<p class="pl8-muted">\u5C1A\u65E0\u5B9E\u9645\u8054\u7CFB\u8BB0\u5F55\u3002\u8349\u7A3F\u4E0D\u4F1A\u4F5C\u4E3A\u8054\u7CFB\u8BB0\u5F55\u8BA1\u6570\u3002</p>'}</section></div>`;
}
function pl8Disposal() {
  const r = pl8CurrentRecord(pl8Data.case.disposals, false, true), dpd = Number(pl8Data.summary.dpd || 0);
  const contact = pl8CurrentRecord(pl8Data.case.contacts, true);
  const choices = [["\u6301\u7EED\u50AC\u6536", "\u6301\u7EED\u50AC\u6536\u5E76\u89C2\u5BDF\u5C65\u7EA6"]];
  if (dpd >= 30) choices.push(["\u91CD\u7EC4\u8BC4\u4F30", "\u63D0\u8BF7\u91CD\u7EC4\u8BC4\u4F30"]);
  if (dpd >= 60) choices.push(["\u4E13\u9879\u5904\u7F6E", "\u63D0\u8BF7\u4EBA\u5DE5\u4E13\u9879\u5904\u7F6E"]);
  const condition = dpd < 30 ? "\u5C1A\u672A\u89E6\u53D1\u5347\u7EA7\u5904\u7F6E\uFF1A\u903E\u671F\u4E0D\u8DB3 30 \u5929\uFF0C\u53EF\u7EE7\u7EED\u50AC\u6536\u548C\u89C2\u5BDF\u5C65\u7EA6\u3002" : dpd < 60 ? "\u5DF2\u8FBE\u5230\u91CD\u7EC4\u8BC4\u4F30\u95E8\u69DB\uFF1B\u4E13\u9879\u5904\u7F6E\u987B\u81F3\u5C11\u903E\u671F 60 \u5929\u5E76\u7ECF\u4EBA\u5DE5\u5BA1\u6279\u3002" : "\u53EF\u63D0\u51FA\u4E13\u9879\u5904\u7F6E\u5EFA\u8BAE\uFF0C\u5B9E\u9645\u63AA\u65BD\u4ECD\u987B\u4EBA\u5DE5\u5BA1\u6279\u3002";
  const form = contact ? pl8Form("disposal", pl8Select("\u8FD8\u6B3E\u80FD\u529B", "ability", ["\u6B63\u5E38", "\u6682\u65F6\u56F0\u96BE", "\u660E\u663E\u4E0D\u8DB3", "\u5F85\u6838\u5B9E"], "\u5F85\u6838\u5B9E") + pl8Select("\u8FD8\u6B3E\u610F\u613F", "willingness", ["\u826F\u597D", "\u4E00\u822C", "\u62D2\u7EDD\u6C9F\u901A", "\u5F85\u6838\u5B9E"], "\u5F85\u6838\u5B9E") + pl8Input("\u9884\u8BA1\u53EF\u6536\u56DE\u91D1\u989D", "estimated_recovery", "number", pl8Data.summary.remaining_total, 'min="0" step="0.01"') + pl8Select("\u4EBA\u5DE5\u9009\u62E9\u5904\u7F6E\u65B9\u5411", "choice", choices, "\u6301\u7EED\u50AC\u6536") + pl8Text("\u6838\u5B9E\u8BF4\u660E", "note", "", "required"), "\u4FDD\u5B58\u5904\u7F6E\u5EFA\u8BAE", "\u9009\u62E9\u91CD\u7EC4\u6216\u4E13\u9879\u5904\u7F6E\u53EA\u5F62\u6210\u5F85\u5BA1\u6279\u5EFA\u8BAE\uFF0C\u4E0D\u4F1A\u76F4\u63A5\u6267\u884C\u91CD\u7EC4\u6216\u6838\u9500\u3002") : '<p class="pl8-muted">\u8BF7\u5148\u8BB0\u5F55\u5F53\u524D\u903E\u671F\u5BF9\u5E94\u7684\u5BA2\u6237\u8054\u7CFB\u7ED3\u679C\uFF0C\u518D\u5F62\u6210\u5904\u7F6E\u5EFA\u8BAE\u3002</p>';
  return `<div class="pl8-columns"><section class="pl8-panel"><h3>\u5904\u7F6E\u8DEF\u5F84\u5EFA\u8BAE</h3><div class="pl8-inline-note">${pl8Esc(condition)}</div>${form}</section><section class="pl8-panel"><h3>\u6700\u8FD1\u4E00\u6B21\u5EFA\u8BAE</h3>${r ? `${pl8Pairs([["\u7CFB\u7EDF\u5EFA\u8BAE", r.suggestion], ["\u4EBA\u5DE5\u65B9\u5411", r.choice], ["\u5BA1\u6279\u72B6\u6001", r.status], ["\u9884\u8BA1\u53EF\u6536\u56DE", pl8Money(r.estimated_recovery)], ["\u8BB0\u5F55\u65F6\u95F4", r.time || r.created_at], ["\u6838\u5B9E\u8BF4\u660E", r.note]])}${pl8Trace(r)}` : '<p class="pl8-muted">\u5F53\u524D\u6682\u65E0\u5904\u7F6E\u5EFA\u8BAE\uFF1B\u666E\u901A\u903E\u671F\u53EF\u8FD4\u56DE\u767B\u8BB0\u8FD8\u6B3E\u6216\u7EE7\u7EED\u8DDF\u8FDB\u3002</p>'}</section></div>`;
}
function pl8Closure() {
  var _a, _b;
  const s = pl8Data.summary, c = pl8Data.case, ready = Number(s.remaining_total || 0) < 5e-3;
  const early = String(((_b = (_a = c.schedule) == null ? void 0 : _a.at(-1)) == null ? void 0 : _b.due_date) || "") > pl8Today() && !c.early_settlement_quote;
  return `<div class="pl8-columns"><section class="pl8-panel"><h3>\u7ED3\u6E05\u6838\u5BF9</h3>${pl8Pairs([["\u8BA1\u5212\u5F85\u8FD8\u672C\u91D1", pl8Money(s.outstanding_principal)], ["\u8BA1\u5212\u5F85\u8FD8\u5229\u606F", pl8Money(s.unpaid_interest)], ["\u5168\u671F\u8BA1\u5212\u5269\u4F59\u5E94\u8FD8", pl8Money(s.remaining_total)], ["\u5B9E\u6536\u7D2F\u8BA1", pl8Money(s.paid_amount)]])}<p class="pl8-muted">\u7ED3\u6E05\u524D\u987B\u6838\u5BF9\u5408\u540C\u53E3\u5F84\u3001\u5B9E\u9645\u5230\u8D26\u548C\u8BA1\u5212\u4F59\u989D\u3002</p>${early ? '<p class="pl8-inline-note">\u5F53\u524D\u5C1A\u672A\u5230\u5408\u540C\u6700\u540E\u4E00\u671F\u3002\u56E0\u672A\u63D0\u4F9B\u63D0\u524D\u7ED3\u6E05\u7684\u5229\u606F\u3001\u8FDD\u7EA6\u91D1\u53CA\u624B\u7EED\u8D39\u89C4\u5219\uFF0C\u672C\u5730\u7248\u6682\u4E0D\u5141\u8BB8\u6309\u539F\u5168\u671F\u5229\u606F\u76F4\u63A5\u7ED3\u6E05\u3002</p>' : ""}${c.closure ? '<p class="pl8-inline-note">\u672C\u7B14\u8D37\u6B3E\u5DF2\u7ED3\u6E05\uFF0C\u767B\u8BB0\u8BB0\u5F55\u4E0D\u53EF\u91CD\u590D\u63D0\u4EA4\u3002</p>' : pl8Form("closure", pl8Input("\u7ED3\u6E05\u6838\u5BF9\u65E5\u671F", "as_of", "date", s.as_of || pl8Today(), "required") + pl8Text("\u7ED3\u6E05\u5907\u6CE8", "note", ""), ready ? "\u6838\u5BF9\u5E76\u786E\u8BA4\u7ED3\u6E05" : "\u6838\u5BF9\u7ED3\u6E05\u6761\u4EF6")}${!ready && !c.closure ? '<p class="pl8-inline-note">\u5F53\u524D\u4ECD\u6709\u672A\u8FD8\u91D1\u989D\uFF0C\u63D0\u4EA4\u540E\u4F1A\u8FD4\u56DE\u5177\u4F53\u672A\u7ED3\u6E05\u539F\u56E0\uFF0C\u4E0D\u4F1A\u5173\u95ED\u8D37\u6B3E\u3002</p>' : ""}</section><section class="pl8-panel"><h3>\u7ED3\u6E05\u72B6\u6001</h3>${c.closure ? `${pl8Pairs([["\u72B6\u6001", c.closure.status], ["\u7ED3\u6E05\u65E5\u671F", c.closure.as_of || c.closure.closed_at], ["\u8BC1\u660E\u7F16\u53F7", c.closure.name], ["\u5907\u6CE8", c.closure.note]])}<a class="pl8-download" href="/api/postloan/closure-export${pl8CaseQuery()}" download>\u4E0B\u8F7D\u7ED3\u6E05\u8BC1\u660E\uFF08Excel\uFF09</a>` : '<p class="pl8-muted">\u5F53\u524D\u8D37\u6B3E\u5C1A\u672A\u7ED3\u6E05\u3002</p>'}</section></div>`;
}
function pl8Analytics() {
  var _a, _b, _c, _d, _e, _f;
  const a = pl8Data.analytics || {}, c = pl8Data.case;
  const period = pl8AnalyticsPeriod || a.period || pl8Today().slice(0, 7);
  const schedule = (c.schedule || []).filter((r) => String(r.due_date || "").startsWith(period));
  const receipts = pl8ReceiptRows().filter((r) => String(r.received_at || "").startsWith(period) && String(r.received_at || "") <= pl8Today());
  const planned = schedule.reduce((n, r) => n + Number(r.total_due || 0), 0), received = receipts.filter((r) => String(r.received_at || "") <= pl8Today()).reduce((n, r) => n + Number(r.amount || 0), 0);
  const periods = new Set(schedule.map((r) => Number(r.period))), cutoff = period === pl8Today().slice(0, 7) ? pl8Today() : period + "-31";
  const dueAligned = (c.payments || []).filter((p) => periods.has(Number(p.period)) && String(p.received_at || "") <= cutoff && String(p.received_at || "") <= pl8Today()).reduce((n, p) => n + Number(p.amount || 0), 0);
  const timeline = (a.event_timeline || c.history || []).slice().reverse();
  const contactRate = Number(a.contact_count || 0) ? `${Math.round(Number(a.successful_contact_count || 0) / Number(a.contact_count) * 100)}%` : "\u6837\u672C\u4E0D\u8DB3";
  return `<div class="pl8-columns"><section class="pl8-panel"><h3>\u8D37\u540E\u6570\u636E\u4E0E\u6548\u679C\u5206\u6790</h3><form class="pl8-form" data-pl8-form="analytics"><div class="pl8-form-grid">${pl8Input("\u7EDF\u8BA1\u6708\u4EFD", "period", "month", period, "required")}</div><button class="pl8-primary" type="submit">\u6309\u6708\u4EFD\u67E5\u770B</button><button type="button" data-pl8-refresh>\u5237\u65B0\u767B\u8BB0\u6570\u636E</button></form><p class="pl8-muted">\u7EDF\u8BA1\u8303\u56F4\uFF1A\u5F53\u524D\u8D37\u6B3E ${pl8Esc(c.loan_id)}\uFF1B\u6240\u6709\u6307\u6807\u5747\u7531\u672C\u7B14\u8D37\u6B3E\u7684\u8BA1\u5212\u4E0E\u5B9E\u9645\u529E\u7406\u8BB0\u5F55\u8BA1\u7B97\u3002</p></section><section class="pl8-panel"><h3>${pl8Esc(period)} \u8FD8\u6B3E\u6548\u679C</h3>${pl8Pairs([["\u672C\u6708\u5230\u671F\u8BA1\u5212\u5E94\u8FD8", pl8Money(planned)], ["\u672C\u6708\u5230\u671F\u8BA1\u5212\u5BF9\u5E94\u5DF2\u6536", pl8Money(dueAligned)], ["\u672C\u6708\u5B9E\u9645\u5230\u8D26\uFF08\u542B\u5176\u4ED6\u671F\u6B21\uFF09", pl8Money(received)], ["\u672C\u6708\u5E94\u8FD8\u671F\u6570", `${schedule.length} \u671F`], ["\u672C\u6708\u6536\u6B3E\u6D41\u6C34", `${receipts.length} \u7B14`]])}<p class="pl8-muted">\u201C\u672C\u6708\u5230\u671F\u8BA1\u5212\u5BF9\u5E94\u5DF2\u6536\u201D\u6309\u5230\u671F\u671F\u6B21\u5F52\u96C6\uFF1B\u201C\u672C\u6708\u5B9E\u9645\u5230\u8D26\u201D\u6309\u4EA4\u6613\u53D1\u751F\u6708\u4EFD\u5F52\u96C6\uFF0C\u4E24\u8005\u53E3\u5F84\u4E0D\u540C\u3002</p><div class="pl8-current-snapshot"><h4>\u5F53\u524D\u8D37\u6B3E\u5FEB\u7167 \xB7 \u622A\u81F3 ${pl8Val(pl8Data.summary.as_of)}</h4>${pl8Pairs([["\u903E\u671F\u5929\u6570", `${pl8Data.summary.dpd || 0} \u5929`], ["\u8D37\u6B3E\u72B6\u6001", pl8Data.summary.loan_status], ["\u5230\u671F\u8BA1\u5212\u6536\u56DE\u7387", a.collection_rate == null ? "\u5C1A\u65E0\u5230\u671F\u671F\u6B21" : `${pl8Val(a.collection_rate)}%`], ["\u7D2F\u8BA1\u767B\u8BB0\u6536\u6B3E", pl8Money((_a = a.all_received_amount) != null ? _a : pl8Data.summary.paid_amount)]])}</div></section></div><section class="pl8-panel"><h3>\u8DDF\u8FDB\u4E0E\u5904\u7F6E\u6548\u679C \xB7 \u5F53\u524D\u5DE5\u5355</h3>${pl8Pairs([["\u6536\u6B3E\u6D41\u6C34", `${a.receipt_count || 0} \u7B14`], ["\u6B63\u5E38\u56DE\u8BBF", `${a.normal_review_count || 0} \u6B21`], ["\u50AC\u6536\u7B56\u7565", `${a.strategy_count || 0} \u6B21`], ["\u5B9E\u9645\u8054\u7CFB", `${a.contact_count || 0} \u6B21`], ["\u6709\u6548\u8054\u7CFB", `${a.successful_contact_count || 0} \u6B21`], ["\u8054\u7CFB\u89E6\u8FBE\u7387", contactRate], ["\u5904\u7F6E\u5EFA\u8BAE", `${a.disposal_count || 0} \u6B21`], ["\u7ED3\u6E05\u8BB0\u5F55", `${a.closed_count || 0} \u7B14`]])}<p class="pl8-muted">\u672C\u5DE5\u5355\u4EC5\u6709 ${pl8Val(a.sample_size)} \u7B14\u8D37\u6B3E\uFF0C\u6A21\u578B AUC\u3001KS\u3001PSI \u548C\u7EC4\u5408\u7387\u5747\u4E3A\u201C${pl8Val(a.model_metrics_status || "\u6837\u672C\u4E0D\u8DB3")}\u201D\u3002</p></section><section class="pl8-panel"><h3>\u5386\u53F2\u903E\u671F\u4E0E\u8865\u9F50</h3>${pl8Pairs([["\u5386\u53F2\u66FE\u903E\u671F\u671F\u6B21", `${(_b = a.historical_overdue_periods) != null ? _b : 0} \u671F`], ["\u5176\u4E2D\u5DF2\u8865\u9F50", `${(_c = a.cured_overdue_periods) != null ? _c : 0} \u671F`], ["\u5F53\u524D\u672A\u8865\u9F50\u903E\u671F\u671F\u6B21", `${(_d = a.overdue_periods) != null ? _d : 0} \u671F`], ["\u8BB0\u5F55\u4E2D\u6700\u9AD8 DPD", `${(_e = a.max_recorded_dpd) != null ? _e : 0} \u5929`], ["\u5386\u53F2\u72B6\u6001", a.historical_overdue_status || "\u65E0\u5386\u53F2\u903E\u671F"], ["\u5386\u53F2\u5224\u65AD\u5BBD\u9650\u671F", `${(_f = a.historical_overdue_grace_days) != null ? _f : 0} \u5929`]])}<p class="pl8-muted">\u5386\u53F2\u66FE\u903E\u671F\u6309\u5230\u671F\u65E5\u53CA\u5BBD\u9650\u671F\u540E\u4ECD\u672A\u8DB3\u989D\u7684\u671F\u6B21\u7EDF\u8BA1\uFF1B\u8865\u9F50\u540E\u5386\u53F2\u8BB0\u5F55\u4ECD\u4FDD\u7559\u3002</p></section><section class="pl8-panel"><h3>\u529E\u7406\u65F6\u95F4\u7EBF</h3>${timeline.length ? `<ol class="pl8-timeline">${timeline.map((e) => `<li><time>${pl8Val(e.time)}</time><b>${pl8Val(e.action)}</b><small>${e.reference ? `\u6D41\u6C34 ${pl8Val(e.reference)} \xB7 ` : ""}${e.amount != null ? `${pl8Money(e.amount)} \xB7 ` : ""}${e.route ? `\u5206\u6D41 ${pl8Val(e.route)} \xB7 ` : ""}${e.choice ? `\u65B9\u5411 ${pl8Val(e.choice)} \xB7 ` : ""}${e.operator ? `\u7ECF\u529E ${pl8Val(e.operator)}` : ""}</small></li>`).join("")}</ol>` : '<p class="pl8-muted">\u5C1A\u65E0\u529E\u7406\u8BB0\u5F55\u3002</p>'}</section><section class="pl8-panel"><h3>\u539F\u59CB\u6536\u6B3E\u767B\u8BB0</h3>${pl8PaymentTable()}</section>`;
}
function pl8Evaluation() {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y;
  const e = pl8Last(pl8Data.case.evaluations), a = pl8Data.analytics || {};
  const evidence = (e == null ? void 0 : e.evidence) || {};
  const windowEnd = ((_a = pl8Data.case.closure) == null ? void 0 : _a.as_of) || pl8Data.summary.as_of || pl8Today();
  return `<div class="pl8-columns"><section class="pl8-panel"><h3>\u6A21\u578B\u548C\u7B56\u7565\u8BC4\u4F30</h3><p class="pl8-muted">\u672C\u7B14\u8D37\u6B3E\u7684\u8868\u73B0\u53EF\u5F62\u6210\u5019\u9009\u5EFA\u8BAE\u3002\u5F53\u524D\u53EA\u6709 ${pl8Val(a.sample_size)} \u7B14\u8D37\u6B3E\uFF0C\u65E0\u6CD5\u636E\u6B64\u9A8C\u8BC1\u6A21\u578B\u533A\u5206\u5EA6\u6216\u53D1\u5E03\u65B0\u7248\u672C\u3002</p>${pl8Form("evaluation", pl8Input("\u89C2\u5BDF\u7A97\u53E3", "window", "text", (e == null ? void 0 : e.window) || `${pl8Data.case.disbursed_at || ""} \u81F3 ${windowEnd}`, "required") + pl8Text("\u8D37\u540E\u8868\u73B0\u4E0E\u95EE\u9898", "note", (e == null ? void 0 : e.note) || "", "required") + pl8Text("\u62DF\u6539\u8FDB\u65B9\u5411", "proposed_adjustment", (e == null ? void 0 : e.proposed_adjustment) || ""), "\u5F62\u6210\u5019\u9009\u8BC4\u4F30", "\u53EA\u767B\u8BB0\u5019\u9009\u5EFA\u8BAE\uFF1B\u4E0D\u4F1A\u6539\u53D8\u5DF2\u751F\u6548\u6A21\u578B\u3001\u7B56\u7565\u6216\u5386\u53F2\u6388\u4FE1\u51B3\u5B9A\u3002")}${e ? `<div class="pl8-result"><h4>\u72EC\u7ACB\u9A8C\u8BC1</h4>${pl8Form("evaluation-validate", `<input type="hidden" name="candidate_version" value="${pl8Esc(e.candidate_version)}">` + pl8Input("\u9A8C\u8BC1\u4EBA", "validator", "text", "", "required") + pl8Text("\u9A8C\u8BC1\u8BF4\u660E", "note", ""), "\u8BB0\u5F55\u9A8C\u8BC1\u68C0\u67E5", "\u5F53\u524D\u5355\u6848\u9884\u671F\u7ED3\u679C\u4E3A\u6837\u672C\u4E0D\u8DB3\uFF1B\u7CFB\u7EDF\u4F1A\u4FDD\u7559\u5177\u4F53\u539F\u56E0\u3002")}</div>` : ""}</section><section class="pl8-panel"><h3>\u5019\u9009\u7248\u672C\u4E0E\u8BC1\u636E</h3>${e ? `${pl8Pairs([["\u5019\u9009\u7248\u672C", e.candidate_version], ["\u6765\u6E90\u8BC4\u5206\u6A21\u578B", e.source_model_version], ["\u5BA1\u6279\u7B56\u7565\u7248\u672C", e.source_strategy_version || "\u4E0A\u6E38\u672A\u8BB0\u5F55"], ["\u51B3\u7B56\u5FEB\u7167\u6807\u8BC6", e.source_strategy_snapshot_id], ["\u89C2\u5BDF\u7A97\u53E3", e.window], ["\u5F53\u524D\u72B6\u6001", e.status], ["\u6837\u672C\u6570", (_c = (_b = e.validation) == null ? void 0 : _b.sample_size) != null ? _c : e.sample_size]])}<p class="pl8-muted">${pl8Val(e.source_strategy_version_note || "\u5BA1\u6279\u7B56\u7565\u6765\u6E90\u4EE5\u5F53\u524D\u8BB0\u5F55\u4E3A\u51C6\u3002")}</p><h4>\u5F53\u524D\u5DE5\u5355\u8BC1\u636E</h4>${pl8Pairs([["\u6536\u6B3E\u767B\u8BB0\u6D41\u6C34", `${(_e = (_d = evidence.receipt_count) != null ? _d : a.receipt_count) != null ? _e : 0} \u7B14`], ["\u767B\u8BB0\u6536\u6B3E\u91D1\u989D", pl8Money((_f = evidence.received_amount) != null ? _f : a.all_received_amount)], ["\u6309\u671F\u5C65\u7EA6\u671F\u6570", `${(_h = (_g = evidence.on_time_periods) != null ? _g : a.on_time_periods) != null ? _h : 0} \u671F`], ["\u5F53\u524D\u672A\u8865\u9F50\u903E\u671F\u671F\u6570", `${(_j = (_i = evidence.overdue_periods) != null ? _i : a.overdue_periods) != null ? _j : 0} \u671F`], ["\u5386\u53F2\u66FE\u903E\u671F\u671F\u6570", `${(_l = (_k = evidence.historical_overdue_periods) != null ? _k : a.historical_overdue_periods) != null ? _l : 0} \u671F`], ["\u5176\u4E2D\u5DF2\u8865\u9F50", `${(_n = (_m = evidence.cured_overdue_periods) != null ? _m : a.cured_overdue_periods) != null ? _n : 0} \u671F`], ["\u5386\u53F2\u6700\u9AD8 DPD", `${(_p = (_o = evidence.max_recorded_dpd) != null ? _o : a.max_recorded_dpd) != null ? _p : 0} \u5929`], ["\u5386\u53F2\u72B6\u6001", evidence.historical_overdue_status || a.historical_overdue_status || "\u65E0\u5386\u53F2\u903E\u671F"], ["\u8DDF\u8FDB\u8054\u7CFB", `${(_r = (_q = evidence.contact_count) != null ? _q : a.contact_count) != null ? _r : 0} \u6B21`], ["\u5904\u7F6E\u5EFA\u8BAE", `${(_t = (_s = evidence.disposal_count) != null ? _s : a.disposal_count) != null ? _t : 0} \u6B21`]])}${pl8Trace(e)}` : '<p class="pl8-muted">\u5C1A\u65E0\u5019\u9009\u8BC4\u4F30\u8BB0\u5F55\u3002</p>'}<div class="pl8-feedback"><b>\u7248\u672C\u53D1\u5E03\u95E8\u69DB</b><p>\u72EC\u7ACB\u9A8C\u8BC1\uFF1A${pl8Val(((_u = e == null ? void 0 : e.validation) == null ? void 0 : _u.status) || "\u672A\u5F00\u59CB")}\u3002${((_v = e == null ? void 0 : e.validation) == null ? void 0 : _v.reason) ? pl8Val(e.validation.reason) : `\u81F3\u5C11\u9700 ${pl8Val(((_w = e == null ? void 0 : e.validation) == null ? void 0 : _w.minimum_sample_size) || 30)} \u7B14\u72EC\u7ACB\u6837\u672C\u3002`}</p><p>\u5BA1\u6279\uFF1A${pl8Val(((_x = e == null ? void 0 : e.approval) == null ? void 0 : _x.status) || "\u672A\u901A\u8FC7\u524D\u7F6E\u6761\u4EF6")}\uFF1B\u53D1\u5E03\uFF1A${pl8Val(((_y = e == null ? void 0 : e.publication) == null ? void 0 : _y.status) || "\u672A\u53D1\u5E03")}\u3002\u9A8C\u8BC1\u3001\u5BA1\u6279\u53CA\u53D1\u5E03\u5B8C\u6210\u524D\uFF0C\u8D37\u4E2D\u4ECD\u4F7F\u7528\u539F\u7248\u672C\u3002</p></div></section></div>`;
}
const pl8Bodies = [pl8Repayment, pl8Assess, pl8NormalReview, pl8Strategy, pl8Contact, pl8Disposal, pl8Closure, pl8Analytics, pl8Evaluation];
function pl8BlockedReason(index) {
  const c = pl8Data.case, s = pl8Data.summary, latest = pl8Last(c.assessments);
  if (index === 2 || index === 3) return latest ? "\u8FD8\u6B3E\u6D41\u6C34\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u8BFB\u53D6\u6700\u65B0\u903E\u671F\u72B6\u6001\u540E\u8FDB\u5165\u5BF9\u5E94\u5206\u652F\u3002" : "\u8BF7\u5148\u6253\u5F00\u201C\u662F\u5426\u903E\u671F\u201D\u67E5\u770B\u7CFB\u7EDF\u81EA\u52A8\u5224\u65AD\u7684\u5F53\u524D\u72B6\u6001\u3002";
  if (index === 4) return "\u8BF7\u5148\u5BF9\u5F53\u524D\u903E\u671F\u7ED3\u679C\u5F62\u6210\u50AC\u6536\u7B56\u7565\u3002";
  if (index === 5) return "\u8BF7\u5148\u751F\u6210\u6C9F\u901A\u8349\u7A3F\u5E76\u4FDD\u5B58\u5F53\u524D\u903E\u671F\u7ED3\u679C\u5BF9\u5E94\u7684\u5B9E\u9645\u8054\u7CFB\u3002";
  if (index === 6) return `\u8FD8\u6709 ${pl8Money(s.remaining_total)} \u8BA1\u5212\u672C\u91D1\u4E0E\u5229\u606F\u672A\u767B\u8BB0\u5B9E\u6536\uFF1B\u8BF7\u7EE7\u7EED\u767B\u8BB0\u8FD8\u6B3E\u540E\u518D\u6838\u5BF9\u7ED3\u6E05\u3002`;
  if (index === 7 || index === 8) return "\u8BF7\u5148\u5B8C\u6210\u8D37\u6B3E\u7ED3\u6E05\uFF0C\u518D\u67E5\u770B\u6548\u679C\u5206\u6790\u4E0E\u6A21\u578B\u7B56\u7565\u53CD\u9988\u3002";
  return "\u8BF7\u5148\u5B8C\u6210\u524D\u5E8F\u4E1A\u52A1\u529E\u7406\u3002";
}
function pl8NextActions(kind) {
  const routes = {
    repayment: Number(pl8Data.summary.remaining_total || 0) < 5e-3 ? [["\u67E5\u770B\u5F53\u524D\u8FD8\u6B3E\u72B6\u6001", "overdue-detection"], ["\u524D\u5F80\u8D37\u6B3E\u7ED3\u6E05", "loan-closure"]] : [["\u67E5\u770B\u5F53\u524D\u8FD8\u6B3E\u72B6\u6001", "overdue-detection"]],
    "correct-repayment": [["\u91CD\u65B0\u767B\u8BB0\u6B63\u786E\u6D41\u6C34", "repayment-management"], ["\u67E5\u770B\u5F53\u524D\u8FD8\u6B3E\u72B6\u6001", "overdue-detection"]],
    "adjust-allocation": [["\u67E5\u770B\u8FD8\u6B3E\u8BA1\u5212", "repayment-management"]],
    "normal-review": [["\u7EE7\u7EED\u767B\u8BB0\u8FD8\u6B3E", "repayment-management"]],
    strategy: [["\u751F\u6210\u6C9F\u901A\u8349\u7A3F", "ai-compliance-script"]],
    "contact-draft": [],
    contact: [["\u67E5\u770B\u5904\u7F6E\u6761\u4EF6", "ai-npl-disposal"], ["\u7EE7\u7EED\u767B\u8BB0\u8FD8\u6B3E", "repayment-management"]],
    disposal: [["\u7EE7\u7EED\u767B\u8BB0\u8FD8\u6B3E", "repayment-management"]],
    closure: [["\u67E5\u770B\u8D37\u540E\u6548\u679C", "postloan-analytics"]],
    evaluation: [["\u8FD4\u56DE\u8D37\u540E\u603B\u89C8", "credit-ai-postloan"]]
  };
  const links = (routes[kind] || []).filter(([, slug]) => slug === "credit-ai-postloan" || pl8CanOpen(pl8Stages.findIndex((s) => s[0] === slug)));
  return links.map(([label, slug]) => `<a href="/app/${slug}">${pl8Esc(label)} \u2192</a>`).join("");
}
function pl8StagePage(index) {
  var _a;
  pl8Ensure();
  if (!pl8Data) return pl8LoadingPage();
  if (!((_a = pl8Data.case) == null ? void 0 : _a.loan_id)) return pl8NoLoan();
  const [slug, title, type] = pl8Stages[index], status = pl8StageState(index);
  const cases = pl8Data.cases || [];
  const intro = `<div class="pl8-stage-header"><div><span>\u8D37\u540E \xB7 ${pl8StageNumber(index)} \xB7 ${pl8Esc(type)}</span><h2>${pl8Esc(title)}</h2></div><div><small>\u5F53\u524D\u8D37\u6B3E</small><select data-pl8-case-select aria-label="\u5207\u6362\u8D37\u6B3E\u6848\u4F8B">${cases.map((x) => `<option value="${pl8Esc(x.loan_id)}" ${x.loan_id === pl8Data.case.loan_id ? "selected" : ""}>${pl8Esc(x.customer)} \xB7 ${pl8Esc(x.scenario_label)}</option>`).join("")}</select><strong>${pl8Esc(pl8Data.case.loan_id)}</strong></div></div>`;
  if (!pl8CanOpen(index)) return pl8Root(`<a class="pl8-back" href="/app/credit-ai-postloan">\u2190 \u8FD4\u56DE\u8D37\u540E\u603B\u89C8</a>${intro}${pl8Nav(index)}<section class="pl8-panel"><h3>\u5C1A\u672A\u8FDB\u5165\u672C\u73AF\u8282</h3><p>${pl8Esc(pl8BlockedReason(index))}</p></section>`);
  const isSuccess = pl8Success && (pl8Success.kind === pl8Stages[index][0] || pl8Success.route === pl8Stages[index][0]);
  const pending = index === 6 && status === "\u5F85\u529E\u7406" ? `\u5F53\u524D\u8FD8\u6709 ${pl8Money(pl8Data.summary.remaining_total)} \u672A\u767B\u8BB0\u5B9E\u6536\u3002\u53EF\u4EE5\u6838\u5BF9\u7ED3\u6E05\u6761\u4EF6\uFF1B\u8BF7\u5728 <a href="/app/repayment-management">\u8FD8\u6B3E\u767B\u8BB0</a> \u4E2D\u9009\u62E9\u201C\u4E00\u7B14\u5206\u914D\u591A\u671F\u201D\uFF0C\u6838\u5B9E\u5230\u8D26\u91D1\u989D\u548C\u6D41\u6C34\u53F7\u540E\u518D\u786E\u8BA4\u7ED3\u6E05\u3002` : index === 7 && !pl8Data.case.closure ? "\u8FD9\u91CC\u5C55\u793A\u5F53\u524D\u529E\u7406\u6570\u636E\uFF1B\u7ED3\u6E05\u540E\u4F1A\u5F62\u6210\u8FD9\u7B14\u8D37\u6B3E\u7684\u5B8C\u6574\u5468\u671F\u5206\u6790\u3002" : index === 8 && !pl8Data.case.closure ? "\u53EF\u4EE5\u5148\u67E5\u770B\u8BC4\u4F30\u7ED3\u6784\u548C\u73B0\u6709\u8BC1\u636E\uFF1B\u8D37\u6B3E\u7ED3\u6E05\u540E\u624D\u80FD\u5F62\u6210\u5019\u9009\u8BC4\u4F30\u3002" : "";
  return pl8Root(`<a class="pl8-back" href="/app/credit-ai-postloan">\u2190 \u8FD4\u56DE\u8D37\u540E\u603B\u89C8</a>${intro}${pl8Nav(index)}${pending ? `<div class="pl8-inline-note pl8-stage-preview">${pending}</div>` : ""}${isSuccess ? `<div class="pl8-success" role="status"><b>${pl8Esc(pl8Success.message)}</b>${pl8NextActions(pl8Success.kind)}</div>` : ""}${pl8BusyView()}${pl8Bodies[index]()}<div class="pl8-stage-footer"><a href="/app/credit-ai-postloan">\u8FD4\u56DE\u8D37\u540E\u603B\u89C8</a><small>\u72B6\u6001\uFF1A${pl8Esc(pl8DisplayStatus(index, status))}</small></div>`);
}
async function pl8Submit(kind, form) {
  var _a, _b;
  if (pl8Busy) return;
  pl8Error = "";
  const fields = Object.fromEntries(new FormData(form).entries());
  pl8Draft = kind === "import-bank-entries" ? null : { kind, fields };
  let url = kind, payload = { ...fields, loan_id: pl8SelectedLoanId };
  if (kind === "analytics") {
    pl8AnalyticsPeriod = String(fields.period || "");
    render();
    return;
  }
  if (kind === "import-bank-entries") {
    const file = (_b = (_a = form.querySelector('[name="bank_file"]')) == null ? void 0 : _a.files) == null ? void 0 : _b[0];
    if (!file || file.size > 5 * 1024 * 1024) {
      pl8Error = "\u8BF7\u9009\u62E9\u4E0D\u8D85\u8FC7 5 MB \u7684 CSV \u6216 XLSX \u6D41\u6C34\u6587\u4EF6";
      render();
      return;
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
      payload = { loan_id: pl8SelectedLoanId, filename: file.name, content_base64: btoa(binary), operator: fields.operator };
    } catch (e) {
      pl8Error = "\u6D41\u6C34\u6587\u4EF6\u8BFB\u53D6\u5931\u8D25\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9";
      render();
      return;
    }
  }
  if (kind === "repayment") {
    payload.allocation = fields.allocation === "period" ? "period" : "oldest";
    if (payload.allocation === "oldest") delete payload.period;
    else payload.period = Number(fields.period);
    if (!payload.bank_entry_id) {
      pl8Error = "\u8BF7\u5148\u9009\u62E9\u4E00\u7B14\u5DF2\u6838\u5BF9\u7684\u5230\u8D26\u6D41\u6C34";
      render();
      return;
    }
  }
  if (kind === "adjust-allocation") {
    payload.allocation = fields.allocation === "period" ? "period" : "oldest";
    if (payload.allocation === "period") payload.period = Number(fields.period);
    else delete payload.period;
    payload.acknowledge_reallocation = fields.acknowledge_reallocation === "on";
  }
  if (kind === "normal-review") payload.checks = Object.fromEntries(["repayment_reminder", "fund_usage", "contact_valid", "risk_monitor"].map((key) => [key, fields[key] === "on"]));
  if (kind === "disposal") payload.estimated_recovery = Number(fields.estimated_recovery || 0);
  if (kind === "correct-repayment") payload.acknowledge_reallocation = fields.acknowledge_reallocation === "on";
  if (kind === "contact" || kind === "contact-direct") payload.acknowledged = fields.acknowledged === "on";
  if (kind === "knowledge-review") {
    const entries = (pl8Knowledge == null ? void 0 : pl8Knowledge.entries) || [];
    const selected = entries.find((x) => x.source_id === pl8KnowledgeSelected) || entries.find((x) => x.status === "\u5F85\u5BA1\u6838") || entries[0];
    if (!selected) {
      pl8Error = "\u8BF7\u5148\u9009\u62E9\u4E00\u6761\u77E5\u8BC6\u8BB0\u5F55";
      render();
      return;
    }
    url = "knowledge/review";
    payload.source_id = selected.source_id;
    if (payload.question === selected.question) delete payload.question;
    if (payload.answer === selected.answer) delete payload.answer;
  }
  if (kind === "knowledge-ask") {
    url = "knowledge/ask";
    payload.current_route = pl8Route().replace("/app/", "");
  }
  const steps = { strategy: ["\u8BFB\u53D6\u903E\u671F\u6838\u7B97\u7ED3\u679C", "\u6838\u5BF9\u8FD8\u6B3E\u80FD\u529B\u4E0E\u8054\u7CFB\u60C5\u51B5", "\u5F62\u6210\u8DDF\u8FDB\u5EFA\u8BAE"], "contact-draft": ["\u8BFB\u53D6\u5F53\u524D\u7B56\u7565\u4E0E\u903E\u671F\u91D1\u989D", "\u751F\u6210\u5F85\u4EBA\u5DE5\u6838\u5BF9\u7684\u6C9F\u901A\u8349\u7A3F"], contact: ["\u6838\u5BF9\u6C9F\u901A\u5185\u5BB9\u4E0E\u4EBA\u5DE5\u786E\u8BA4", "\u4FDD\u5B58\u5BA2\u6237\u53CD\u9988\u548C\u540E\u7EED\u4EFB\u52A1"], disposal: ["\u8BFB\u53D6\u5F53\u524D\u903E\u671F\u4E0E\u8DDF\u8FDB\u8BB0\u5F55", "\u6838\u5BF9\u5904\u7F6E\u65B9\u5411\u5E76\u7559\u75D5"], evaluation: ["\u6C47\u603B\u672C\u7B14\u8D37\u6B3E\u8868\u73B0", "\u68C0\u67E5\u6837\u672C\u9002\u7528\u6027", "\u767B\u8BB0\u5F85\u9A8C\u8BC1\u5EFA\u8BAE"], "evaluation-validate": ["\u6838\u5BF9\u5019\u9009\u7248\u672C", "\u68C0\u67E5\u72EC\u7ACB\u6837\u672C\u4E0E\u9A8C\u8BC1\u8BC1\u636E"] }[kind];
  pl8Busy = { kind, step: 0, steps };
  render();
  try {
    let result = await pl8Json(`/api/postloan/${url}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    if (kind === "repayment" || kind === "correct-repayment" || kind === "adjust-allocation") {
      try {
        result = await pl8Json("/api/postloan/sync-status", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ loan_id: pl8SelectedLoanId }) });
      } catch (error) {
        pl8Data = result;
        pl8Busy = null;
        pl8Draft = null;
        pl8Error = `${kind === "correct-repayment" ? "\u6536\u6B3E\u66F4\u6B63" : kind === "adjust-allocation" ? "\u671F\u6B21\u5206\u914D\u8C03\u6574" : "\u6536\u6B3E\u767B\u8BB0"}\u5DF2\u4FDD\u5B58\uFF0C\u4F46\u72B6\u6001\u66F4\u65B0\u5931\u8D25\uFF1A${error.message || "\u8BF7\u5237\u65B0\u9875\u9762\u91CD\u8BD5"}`;
        if (pl8IsRoute()) render();
        toast(pl8Error);
        return;
      }
    }
    if (kind === "knowledge-review") pl8Knowledge = result;
    else if (kind === "knowledge-ask") {
      pl8Answer = result;
      pl8AskedQuestion = String(fields.question || "");
    } else pl8Data = result;
    pl8Busy = null;
    pl8Draft = null;
    const messages = { repayment: "\u5DF2\u6838\u5BF9\u6D41\u6C34\u5B8C\u6210\u8FD8\u6B3E\u5206\u914D\uFF0C\u903E\u671F\u72B6\u6001\u5DF2\u66F4\u65B0", "import-bank-entries": "\u6D41\u6C34\u5DF2\u5BFC\u5165\uFF0C\u7B49\u5F85\u53E6\u4E00\u4EBA\u6838\u5BF9", "verify-bank-entry": "\u6D41\u6C34\u5DF2\u6838\u5BF9\uFF0C\u53EF\u8FDB\u884C\u8FD8\u6B3E\u5206\u914D", "correct-repayment": "\u9519\u8BEF\u6536\u6B3E\u5DF2\u66F4\u6B63\uFF0C\u8FD8\u6B3E\u72B6\u6001\u5DF2\u66F4\u65B0", "adjust-allocation": "\u671F\u6B21\u5206\u914D\u5DF2\u8C03\u6574\uFF0C\u539F\u6D41\u6C34\u4FDD\u7559\uFF0C\u903E\u671F\u72B6\u6001\u5DF2\u66F4\u65B0", "complete-followup": "\u8DDF\u8FDB\u7ED3\u679C\u5DF2\u4FDD\u5B58", "normal-review": "\u672C\u671F\u68C0\u67E5\u5DF2\u4FDD\u5B58", strategy: "\u50AC\u6536\u5EFA\u8BAE\u5DF2\u4FDD\u5B58", "contact-draft": "\u6C9F\u901A\u8349\u7A3F\u5DF2\u751F\u6210\uFF0C\u8BF7\u7F16\u8F91\u5E76\u4EBA\u5DE5\u786E\u8BA4", contact: "\u5B9E\u9645\u8054\u7CFB\u8BB0\u5F55\u5DF2\u4FDD\u5B58", "contact-direct": "\u5BA2\u6237\u8054\u7CFB\u8BB0\u5F55\u5DF2\u4FDD\u5B58", disposal: "\u5904\u7F6E\u5EFA\u8BAE\u5DF2\u7559\u75D5", closure: "\u7ED3\u6E05\u6838\u5BF9\u5DF2\u4FDD\u5B58", evaluation: "\u5019\u9009\u8BC4\u4F30\u5DF2\u4FDD\u5B58", "evaluation-validate": "\u9A8C\u8BC1\u68C0\u67E5\u5DF2\u8BB0\u5F55", "knowledge-review": "\u77E5\u8BC6\u5BA1\u6838\u5DF2\u4FDD\u5B58", "knowledge-ask": "\u5DF2\u67E5\u8BE2\u5DF2\u6838\u51C6\u77E5\u8BC6" };
    pl8Success = { kind, route: pl8Route().replace("/app/", ""), message: kind === "knowledge-ask" ? result.supported ? result.answer_type === "\u9875\u9762\u64CD\u4F5C\u6307\u5F15" ? "\u5DF2\u627E\u5230\u529E\u7406\u6307\u5F15" : "\u5DF2\u67E5\u8BE2\u5DF2\u6838\u51C6\u77E5\u8BC6" : "\u5F53\u524D\u95EE\u9898\u8BC1\u636E\u4E0D\u8DB3\uFF0C\u8BF7\u6838\u5BF9\u6765\u6E90" : messages[kind] || "\u529E\u7406\u7ED3\u679C\u5DF2\u4FDD\u5B58" };
    if (pl8IsRoute()) render();
    toast(pl8Success.message);
  } catch (error) {
    pl8Busy = null;
    pl8Error = error.message || "\u529E\u7406\u672A\u5B8C\u6210\uFF0C\u8BF7\u68C0\u67E5\u8F93\u5165\u540E\u91CD\u8BD5";
    if (pl8IsRoute()) render();
    toast(pl8Error);
  }
}
document.addEventListener("submit", (event) => {
  var _a, _b;
  const form = (_b = (_a = event.target).closest) == null ? void 0 : _b.call(_a, "[data-pl8-form]");
  if (!form) return;
  event.preventDefault();
  event.stopPropagation();
  if (!form.reportValidity()) return;
  pl8Submit(form.dataset.pl8Form, form);
}, true);
document.addEventListener("click", (event) => {
  var _a, _b;
  const button = (_b = (_a = event.target).closest) == null ? void 0 : _b.call(_a, "[data-pl8-refresh]");
  if (!button) return;
  event.preventDefault();
  event.stopPropagation();
  pl8Load(true);
}, true);
document.addEventListener("click", (event) => {
  var _a, _b, _c;
  if (!((_b = (_a = event.target).closest) == null ? void 0 : _b.call(_a, "[data-pl8-template]"))) return;
  event.preventDefault();
  event.stopPropagation();
  const c = pl8Data == null ? void 0 : pl8Data.case, s = pl8Data == null ? void 0 : pl8Data.summary;
  if (!c) return;
  const amount = Number(s.overdue_amount || 0) > 0 ? Number(s.overdue_amount) : Number(((_c = (c.schedule || []).find((r) => r.remaining_total > 0)) == null ? void 0 : _c.remaining_total) || 0);
  const content = `\uFEFF\u8D37\u6B3E\u7F16\u53F7,\u4EA4\u6613\u6D41\u6C34\u53F7,\u5230\u8D26\u65E5\u671F,\u5230\u8D26\u91D1\u989D,\u6E20\u9053\r
${c.loan_id},BANK-${Date.now()},${pl8Today()},${amount.toFixed(2)},\u94F6\u884C\u8F6C\u8D26\r
`;
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${c.loan_id}-\u5230\u8D26\u6D41\u6C34\u6A21\u677F.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1e3);
}, true);
document.addEventListener("click", (event) => {
  var _a, _b, _c, _d;
  const button = (_b = (_a = event.target).closest) == null ? void 0 : _b.call(_a, "[data-pl8-knowledge-select]");
  if (button) {
    event.preventDefault();
    event.stopPropagation();
    pl8KnowledgeSelected = button.dataset.pl8KnowledgeSelect;
    pl8Draft = null;
    render();
    return;
  }
  if ((_d = (_c = event.target).closest) == null ? void 0 : _d.call(_c, "[data-pl8-knowledge-refresh]")) {
    event.preventDefault();
    event.stopPropagation();
    pl8LoadKnowledge();
  }
}, true);
document.addEventListener("change", (event) => {
  var _a, _b, _c, _d, _e, _f, _g, _h;
  if ((_b = (_a = event.target).matches) == null ? void 0 : _b.call(_a, "[data-pl8-case-select]")) {
    pl8SelectedLoanId = event.target.value;
    try {
      localStorage.setItem(pl8SelectionKey, pl8SelectedLoanId);
    } catch (e) {
    }
    history.replaceState(history.state, "", `${location.pathname}?loan_id=${encodeURIComponent(pl8SelectedLoanId)}${location.hash}`);
    pl8Data = null;
    pl8Error = "";
    pl8Knowledge = null;
    pl8Answer = null;
    pl8AskedQuestion = "";
    pl8Success = null;
    pl8Draft = null;
    pl8AnalyticsPeriod = "";
    pl8Load(true);
    return;
  }
  if ((_d = (_c = event.target).matches) == null ? void 0 : _d.call(_c, '[data-pl8-form="repayment"] [name="allocation"]')) {
    pl8Allocation = event.target.value === "oldest" ? "oldest" : "period";
    const form = event.target.form, wrapper = form == null ? void 0 : form.querySelector(".pl8-period-field"), period = form == null ? void 0 : form.querySelector('[name="period"]');
    wrapper == null ? void 0 : wrapper.classList.toggle("is-hidden", pl8Allocation === "oldest");
    if (period) period.disabled = pl8Allocation === "oldest";
  }
  if ((_f = (_e = event.target).matches) == null ? void 0 : _f.call(_e, '[data-pl8-form="adjust-allocation"] [name="allocation"]')) {
    pl8AdjustAllocation = event.target.value === "period" ? "period" : "oldest";
    const form = event.target.form, wrapper = form == null ? void 0 : form.querySelector(".pl8-period-field"), period = form == null ? void 0 : form.querySelector('[name="period"]');
    wrapper == null ? void 0 : wrapper.classList.toggle("is-hidden", pl8AdjustAllocation === "oldest");
    if (period) period.disabled = pl8AdjustAllocation === "oldest";
  }
  if ((_h = (_g = event.target).matches) == null ? void 0 : _h.call(_g, "[data-pl8-knowledge-filter]")) {
    pl8KnowledgeFilter = event.target.value;
    pl8Draft = null;
    render();
  }
}, true);
document.addEventListener("input", (event) => {
  var _a, _b;
  if (!((_b = (_a = event.target).matches) == null ? void 0 : _b.call(_a, "[data-pl8-knowledge-search]"))) return;
  const cursor = event.target.selectionStart;
  pl8KnowledgeQuery = event.target.value;
  render();
  const input = document.querySelector("[data-pl8-knowledge-search]");
  input == null ? void 0 : input.focus();
  if (input && cursor != null) input.setSelectionRange(cursor, cursor);
}, true);
const pl8OriginalPushState = history.pushState;
history.pushState = function(...args) {
  const result = pl8OriginalPushState.apply(this, args);
  pl8NavEpoch++;
  pl8Success = null;
  return result;
};
addEventListener("popstate", () => {
  pl8NavEpoch++;
  pl8Success = null;
  if (pl8IsRoute()) queueMicrotask(() => pl8Load(true));
}, true);
pages["/app/credit-ai-postloan"] = () => ({ title: "\u4FE1\u8D37 AI \u8D37\u540E", heading: "\u4FE1\u8D37 AI \u8D37\u540E", html: pl8Overview() });
pl8Stages.forEach((stage, index) => {
  pages[`/app/${stage[0]}`] = () => ({ title: "\u4FE1\u8D37 AI \u8D37\u540E", heading: stage[1], html: pl8StagePage(index) });
});
pages["/app/normal-postloan-management"] = () => ({ title: "\u4FE1\u8D37 AI \u8D37\u540E", heading: "\u662F\u5426\u903E\u671F", html: pl8StagePage(1) });
