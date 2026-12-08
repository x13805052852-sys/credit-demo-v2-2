let pl10Dimension = "repayment";
let pl10OverviewScenario = "normal";
function pl10CasePicker() {
  const c = pl8Data.case, options = pl8Data.cases || [];
  return `<label class="pl10-case-picker"><span>\u5F53\u524D\u8D37\u6B3E</span><select data-pl8-case-select aria-label="\u5207\u6362\u8D37\u6B3E">${options.map((item) => `<option value="${pl8Esc(item.loan_id)}" ${item.loan_id === c.loan_id ? "selected" : ""}>${pl8Esc(item.customer)} \xB7 ${pl8Esc(item.product)} \xB7 ${pl8Esc(item.scenario_label)} \xB7 ${pl8Esc(item.loan_id)}</option>`).join("")}</select></label>`;
}
function pl10Header(closurePage = false) {
  const c = pl8Data.case, s = pl8Data.summary;
  return `<header class="pl10-header"><div><span>\u4FE1\u8D37 AI \xB7 \u8D37\u540E</span><h2>${closurePage ? "\u8D37\u6B3E\u7ED3\u6E05" : "\u8D37\u540E\u529E\u7406"}</h2><p>${closurePage ? "\u6838\u5BF9\u7ED3\u6E05\u6761\u4EF6\uFF0C\u5F62\u6210\u7ED3\u6E05\u8BB0\u5F55\u5E76\u4EA4\u4ED8\u8BC1\u660E\u3002" : "\u5728\u540C\u4E00\u7B14\u8D37\u6B3E\u5185\u6838\u5BF9\u5230\u8D26\u3001\u5224\u65AD\u903E\u671F\u5E76\u67E5\u770B\u5B8C\u6574\u8FD8\u6B3E\u5468\u671F\u3002"}</p></div>${pl10CasePicker()}</header><div class="pl10-current"><div><small>\u8D37\u6B3E\u7F16\u53F7</small><b>${pl8Val(c.loan_id)}</b></div><div><small>\u5BA2\u6237 / \u4EA7\u54C1</small><b>${pl8Val(c.customer)} \xB7 ${pl8Val(c.product)}</b></div><div><small>\u5F53\u524D\u72B6\u6001</small><b>${c.closure ? "\u5DF2\u7ED3\u6E05" : Number(s.remaining_total || 0) < 5e-3 ? "\u5F85\u7ED3\u6E05" : s.route === "\u903E\u671F\u5904\u7F6E" ? "\u903E\u671F\u8DDF\u8FDB" : "\u6B63\u5E38\u8FD8\u6B3E"}</b></div><div><small>\u8BA1\u5212\u5269\u4F59\u5E94\u8FD8</small><b>${pl8Money(s.remaining_total)}</b></div></div><nav class="pl10-nav" aria-label="\u8D37\u540E\u9875\u9762"><a href="/app/credit-ai-postloan">\u8D37\u540E\u603B\u89C8</a><a class="${closurePage ? "" : "active"}" href="/app/repayment-management">\u8FD8\u6B3E\u4E0E\u5468\u671F\u5206\u6790</a><a class="${closurePage ? "active" : ""}" href="/app/loan-closure">\u8D37\u6B3E\u7ED3\u6E05</a></nav>`;
}
function pl10Success() {
  return pl8Success ? `<div class="pl8-success" role="status"><b>${pl8Val(pl8Success.message)}</b></div>` : "";
}
function pl10ReadOnlyPayments() {
  const c = pl8Data.case, closure = c.closure;
  return `<div class="pl8-columns"><section class="pl8-panel"><div class="pl8-head"><div><span>\u5168\u671F\u8FD8\u6B3E\u5DF2\u5B8C\u6210</span><h3>\u8FD8\u6B3E\u8BB0\u5F55</h3></div><small>\u53EA\u8BFB</small></div>${pl8Pairs([["\u8D37\u6B3E\u91D1\u989D", pl8Money(c.amount)], ["\u5408\u540C\u671F\u6570", `${c.months} \u671F`], ["\u7D2F\u8BA1\u767B\u8BB0\u5B9E\u6536", pl8Money(pl8Data.summary.paid_amount)], ["\u7ED3\u6E05\u65E5\u671F", closure == null ? void 0 : closure.as_of]])}<p class="pl8-muted">\u7ED3\u6E05\u540E\u7684\u53F0\u8D26\u4E0D\u53EF\u65B0\u589E\u6216\u66F4\u6B63\uFF1B\u9884\u7F6E\u6536\u6B3E\u4E0D\u4EE3\u8868\u94F6\u884C\u539F\u59CB\u6D41\u6C34\u3002</p></section><section class="pl8-panel"><h3>\u7ED3\u6E05\u4EA4\u4ED8</h3><p>\u8FD8\u6B3E\u5468\u671F\u5DF2\u7ED3\u675F\u3002\u53EF\u4EE5\u67E5\u770B\u9010\u671F\u8868\u73B0\uFF0C\u5E76\u4E0B\u8F7D\u672C\u5730\u7ED3\u6E05\u8BC1\u660E\u53CA\u53F0\u8D26\u3002</p><a class="pl8-download" href="/app/loan-closure">\u67E5\u770B\u7ED3\u6E05\u8BB0\u5F55 \u2192</a></section></div>`;
}
function pl10ContactRecord() {
  const c = pl8Data.case;
  const strategy = pl8CurrentRecord(c.strategies);
  const latest = pl8CurrentRecord(c.contacts, true);
  const form = strategy ? pl8Form(
    "contact-direct",
    pl8Select("\u8054\u7CFB\u6E20\u9053", "channel", ["\u7535\u8BDD", "\u77ED\u4FE1", "\u67DC\u9762", "\u5B98\u65B9 App"], "\u7535\u8BDD") + pl8Select("\u6C9F\u901A\u573A\u666F", "scene", ["\u9996\u6B21\u903E\u671F\u63D0\u9192", "\u627F\u8BFA\u8FD8\u6B3E\u8DDF\u8FDB", "\u8FD8\u6B3E\u56F0\u96BE\u6C9F\u901A", "\u4FE1\u606F\u6838\u5B9E"], "\u9996\u6B21\u903E\u671F\u63D0\u9192") + pl8Select("\u8054\u7CFB\u7ED3\u679C", "result", ["\u5DF2\u8054\u7CFB\uFF0C\u627F\u8BFA\u8FD8\u6B3E", "\u5DF2\u8054\u7CFB\uFF0C\u9700\u7EE7\u7EED\u6C9F\u901A", "\u672A\u63A5\u901A", "\u53F7\u7801\u9700\u6838\u5B9E"], "\u5DF2\u8054\u7CFB\uFF0C\u9700\u7EE7\u7EED\u6C9F\u901A") + pl8Input("\u8054\u7CFB\u7ECF\u529E\u4EBA", "operator", "text", "", "required") + pl8Input("\u627F\u8BFA\u8FD8\u6B3E\u65E5\u671F", "promise_date", "date", "") + pl8Text("\u5B9E\u9645\u6C9F\u901A\u8BB0\u5F55", "note", "", "required") + `<label class="pl8-ack"><input type="checkbox" name="acknowledged" required><span>\u5DF2\u5C1D\u8BD5\u8054\u7CFB\u5BA2\u6237\uFF0C\u5E76\u6838\u5BF9\u4E0A\u8FF0\u8054\u7CFB\u7ED3\u679C\u3002</span></label>`,
    "\u4FDD\u5B58\u8054\u7CFB\u8BB0\u5F55",
    "\u4FDD\u5B58\u5B9E\u9645\u8054\u7CFB\u7ED3\u679C\uFF0C\u4E0D\u751F\u6210\u6C9F\u901A\u8349\u7A3F\uFF1B\u672A\u8054\u7CFB\u5BA2\u6237\u65F6\u8BF7\u5982\u5B9E\u9009\u62E9\u8054\u7CFB\u7ED3\u679C\u3002"
  ) : '<p class="pl8-muted">\u5148\u5F62\u6210\u5F53\u524D\u903E\u671F\u7ED3\u679C\u5BF9\u5E94\u7684\u8DDF\u8FDB\u65B9\u6848\uFF0C\u518D\u767B\u8BB0\u5BA2\u6237\u8054\u7CFB\u3002</p>';
  const history2 = latest ? `${pl8Pairs([["\u8054\u7CFB\u65F6\u95F4", latest.time], ["\u6E20\u9053", latest.channel], ["\u8054\u7CFB\u7ED3\u679C", latest.result], ["\u627F\u8BFA\u65E5\u671F", latest.promise_date], ["\u7ECF\u529E\u4EBA", latest.operator]])}<p class="pl8-muted">${pl8Val(latest.note)}</p>` : '<p class="pl8-muted">\u5C1A\u65E0\u5B9E\u9645\u8054\u7CFB\u8BB0\u5F55\u3002</p>';
  return `<section class="pl8-panel"><div class="pl8-head"><div><span>\u5F53\u524D\u903E\u671F</span><h3>\u5BA2\u6237\u8054\u7CFB\u8BB0\u5F55</h3></div></div>${form}<div class="pl10-contact-history"><h4>\u6700\u8FD1\u4E00\u6B21\u8054\u7CFB</h4>${history2}</div></section>`;
}
function pl10FollowupTasks() {
  const c = pl8Data.case, tasks = pl8Data.followup_tasks || [];
  if (!tasks.length) return "";
  const open = c.closure ? [] : tasks.filter((task) => task.status !== "\u5DF2\u5B8C\u6210");
  const table = `<div class="pl8-scroll"><table class="pl8-table"><thead><tr><th>\u8DDF\u8FDB\u4E8B\u9879</th><th>\u65E5\u671F</th><th>\u72B6\u6001</th><th>\u8BF4\u660E</th></tr></thead><tbody>${tasks.slice(-12).map((task) => `<tr><td>${pl8Val(task.type)}</td><td>${pl8Val(task.due_date)}</td><td>${pl8Val(task.status)}</td><td>${pl8Val(task.detail)}</td></tr>`).join("")}</tbody></table></div>`;
  const form = open.length && !c.closure ? pl8Form("complete-followup", pl8Select("\u9009\u62E9\u5F85\u529E", "task_id", open.map((task) => [task.id, `${task.type} \xB7 ${task.due_date}`]), open[0].id) + pl8Select("\u529E\u7406\u7ED3\u679C", "result", ["\u5DF2\u5B8C\u6210\u68C0\u67E5", "\u5DF2\u5151\u73B0", "\u672A\u5151\u73B0", "\u65E0\u9700\u7EE7\u7EED"], open[0].type === "\u627F\u8BFA\u8FD8\u6B3E\u8DDF\u8FDB" ? "\u672A\u5151\u73B0" : "\u5DF2\u5B8C\u6210\u68C0\u67E5") + pl8Input("\u5173\u8054\u5230\u8D26\u6D41\u6C34\uFF08\u5151\u73B0\u65F6\u5FC5\u586B\uFF09", "reference", "text", "") + pl8Input("\u529E\u7406\u4EBA\u5458", "operator", "text", "", "required") + pl8Text("\u529E\u7406\u8BF4\u660E", "note", "", "required"), "\u4FDD\u5B58\u8DDF\u8FDB\u7ED3\u679C", "\u627F\u8BFA\u8FD8\u6B3E\u6807\u8BB0\u4E3A\u5DF2\u5151\u73B0\u65F6\uFF0C\u5FC5\u987B\u5173\u8054\u8FD9\u7B14\u8D37\u6B3E\u5DF2\u767B\u8BB0\u7684\u5230\u8D26\u6D41\u6C34\u3002") : "";
  return `<section class="pl8-panel"><div class="pl8-head"><div><span>\u672C\u7B14\u8D37\u6B3E</span><h3>${c.closure ? "\u5386\u53F2\u8DDF\u8FDB\u8BB0\u5F55" : "\u8DDF\u8FDB\u5F85\u529E"}</h3></div><small>${c.closure ? "\u53EA\u8BFB\u5386\u53F2" : `${open.length} \u9879\u672A\u5B8C\u6210`}</small></div>${table}${form}</section>`;
}
function pl10PeriodTable(rows) {
  return `<div class="pl8-scroll"><table class="pl8-table"><thead><tr><th>\u671F\u6B21</th><th>\u5230\u671F\u65E5</th><th>\u5E94\u8FD8\u672C\u91D1</th><th>\u5E94\u8FD8\u5229\u606F</th><th>\u8BA1\u5212\u5E94\u8FD8</th><th>\u622A\u81F3\u5F53\u524D\u5DF2\u8FD8</th><th>\u6700\u8FD1\u5230\u8D26</th><th>\u5C65\u7EA6\u72B6\u6001</th></tr></thead><tbody>${rows.map((row) => `<tr><td>\u7B2C ${pl8Val(row.period)} \u671F</td><td>${pl8Val(row.due_date)}</td><td>${pl8Money(row.principal_due)}</td><td>${pl8Money(row.interest_due)}</td><td>${pl8Money(row.total_due)}</td><td>${pl8Money(row.total_paid)}</td><td>${pl8Val(row.last_paid_at)}</td><td>${pl8Val(row.cycle_status)}</td></tr>`).join("")}</tbody></table></div>`;
}
function pl10Chart(rows) {
  if (!rows.length) return '<p class="pl8-muted">\u5F53\u524D\u8D37\u6B3E\u5C1A\u65E0\u5206\u671F\u8BA1\u5212\u3002</p>';
  const width = Math.max(660, 120 + rows.length * 55), height = 248, left = 58, right = 22, top = 20, bottom = 39;
  const max = Math.max(1, ...rows.map((row) => Number(row.cumulative_due || 0)), ...rows.map((row) => Number(row.cumulative_received_by_due || 0)));
  const x = (index) => left + index * (width - left - right) / Math.max(1, rows.length - 1);
  const y = (value) => height - bottom - (height - top - bottom) * Number(value || 0) / max;
  const planned = rows.map((row, index) => `${x(index)},${y(row.cumulative_due)}`).join(" ");
  const received = rows.map((row, index) => ({ row, index })).filter((item) => !item.row.future_period);
  const actual = received.map(({ row, index }) => `${x(index)},${y(row.cumulative_received_by_due)}`).join(" ");
  const ticks = rows.map((row, index) => `<text x="${x(index)}" y="${height - 10}" text-anchor="middle">${pl8Val(row.period)}\u671F</text>`).join("");
  const points = received.map(({ row, index }) => `<circle cx="${x(index)}" cy="${y(row.cumulative_received_by_due)}" r="3" fill="#282828"/>`).join("");
  return `<div class="pl10-chart-head"><h4>\u7D2F\u8BA1\u8FD8\u6B3E\u8F68\u8FF9</h4><p class="pl8-muted">\u8BA1\u5212\u7D2F\u8BA1\u5E94\u8FD8\u4E0E\u5230\u671F\u65E5\u7D2F\u8BA1\u5230\u8D26</p></div><div class="pl10-chart-wrap"><svg class="pl10-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="\u7D2F\u8BA1\u8BA1\u5212\u5E94\u8FD8\u4E0E\u5230\u671F\u65E5\u7D2F\u8BA1\u5230\u8D26\u5BF9\u6BD4"><line x1="${left}" y1="${height - bottom}" x2="${width - right}" y2="${height - bottom}" stroke="#ddd"/><polyline points="${planned}" fill="none" stroke="#929292" stroke-width="2.5" stroke-dasharray="6 5"/>${received.length > 1 ? `<polyline points="${actual}" fill="none" stroke="#282828" stroke-width="3"/>` : ""}${points}${ticks}</svg></div><div class="pl10-legend"><span><i class="planned"></i>\u8BA1\u5212\u7D2F\u8BA1\u5E94\u8FD8</span><span><i></i>\u5230\u671F\u65E5\u7D2F\u8BA1\u5230\u8D26</span></div>`;
}
const pl10Dimensions = [["repayment", "\u5C65\u7EA6\u8FDB\u5EA6"], ["funds", "\u8D44\u91D1\u7ED3\u6784"], ["risk", "\u903E\u671F\u8868\u73B0"], ["followup", "\u8DDF\u8FDB\u8BB0\u5F55"]];
const pl10Sum = (rows, key) => rows.reduce((sum, row) => sum + Number(row[key] || 0), 0);
function pl10MonthView(rows) {
  const monthly = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const month = String(row.due_date || "").slice(0, 7);
    const item = monthly.get(month) || { due: 0, paid: 0 };
    item.due += Number(row.total_due || 0);
    item.paid += Number(row.total_paid || 0);
    monthly.set(month, item);
  }
  const max = Math.max(1, ...[...monthly.values()].flatMap((item) => [item.due, item.paid]));
  return `<h4>\u6309\u6708\u8BA1\u5212\u4E0E\u5230\u8D26</h4><div class="pl10-month-list">${[...monthly].map(([month, item]) => `<div class="pl10-month-row"><b>${pl8Val(month)}</b><div><span>\u8BA1\u5212 ${pl8Money(item.due)}</span><div class="pl10-bar"><i class="planned" style="width:${item.due / max * 100}%"></i></div><span>\u5DF2\u8FD8 ${pl8Money(item.paid)}</span><div class="pl10-bar"><i class="received" style="width:${item.paid / max * 100}%"></i></div></div></div>`).join("")}</div>`;
}
function pl10CountBars(counts) {
  const items = Object.entries(counts), max = Math.max(1, ...items.map(([, value]) => value));
  return `<div class="pl10-count-list">${items.map(([label, count]) => `<div class="pl10-count-row"><span>${pl8Val(label)}</span><div class="pl10-bar"><i class="received" style="width:${count / max * 100}%"></i></div><b>${count}</b></div>`).join("")}</div>`;
}
function pl10DimensionBody() {
  var _a;
  const rows = pl8Data.lifecycle || [], c = pl8Data.case;
  if (pl10Dimension === "funds") {
    const max = Math.max(1, ...rows.map((row) => Number(row.total_due || 0)), ...rows.map((row) => Number(row.total_paid || 0)));
    const structure = rows.map((row) => `<div class="pl10-structure-row"><b>\u7B2C ${pl8Val(row.period)} \u671F</b><div><small>\u8BA1\u5212\u672C\u91D1 ${pl8Money(row.principal_due)} \xB7 \u5229\u606F ${pl8Money(row.interest_due)}</small><div class="pl10-stacked" style="width:${Number(row.total_due || 0) / max * 100}%"><i class="principal" style="width:${Number(row.principal_due || 0) / Math.max(1, Number(row.total_due || 0)) * 100}%"></i><i class="interest" style="width:${Number(row.interest_due || 0) / Math.max(1, Number(row.total_due || 0)) * 100}%"></i></div><small>\u5DF2\u8FD8\u672C\u91D1 ${pl8Money(row.principal_paid)} \xB7 \u5229\u606F ${pl8Money(row.interest_paid)}</small><div class="pl10-stacked" style="width:${Number(row.total_paid || 0) / max * 100}%"><i class="principal" style="width:${Number(row.principal_paid || 0) / Math.max(1, Number(row.total_paid || 0)) * 100}%"></i><i class="interest" style="width:${Number(row.interest_paid || 0) / Math.max(1, Number(row.total_paid || 0)) * 100}%"></i></div></div></div>`).join("");
    return `${pl8Pairs([["\u8BA1\u5212\u672C\u91D1", pl8Money(pl10Sum(rows, "principal_due"))], ["\u8BA1\u5212\u5229\u606F", pl8Money(pl10Sum(rows, "interest_due"))], ["\u5DF2\u8FD8\u672C\u91D1", pl8Money(pl10Sum(rows, "principal_paid"))], ["\u5DF2\u8FD8\u5229\u606F", pl8Money(pl10Sum(rows, "interest_paid"))]])}<h4>\u9010\u671F\u672C\u91D1\u4E0E\u5229\u606F</h4><p class="pl8-muted">\u4E0A\u65B9\u4E3A\u8BA1\u5212\u3001\u4E0B\u65B9\u4E3A\u5DF2\u8FD8\uFF1B\u6DF1\u8272\u8868\u793A\u672C\u91D1\uFF0C\u6D45\u8272\u8868\u793A\u5229\u606F\u3002</p><div class="pl10-structure-list">${structure}</div>${pl10PeriodTable(rows)}`;
  }
  if (pl10Dimension === "risk") {
    const counts = {};
    for (const row of rows) counts[row.cycle_status || "\u672A\u5206\u7C7B"] = (counts[row.cycle_status || "\u672A\u5206\u7C7B"] || 0) + 1;
    return `${pl8Pairs([["\u671F\u6570", `${rows.length} \u671F`], ["\u903E\u671F\u671F\u6570", `${rows.filter((row) => String(row.cycle_status || "").includes("\u903E\u671F")).length} \u671F`], ["\u5F53\u524D\u72B6\u6001", (_a = pl8Data.summary) == null ? void 0 : _a.loan_status]])}<h4>\u5C65\u7EA6\u72B6\u6001\u5206\u5E03</h4>${pl10CountBars(counts)}<h4>\u9010\u671F\u72B6\u6001</h4><div class="pl10-status-grid">${rows.map((row) => `<div><small>\u7B2C ${pl8Val(row.period)} \u671F \xB7 ${pl8Val(row.due_date)}</small><b>${pl8Val(row.cycle_status)}</b><span>\u8BA1\u5212 ${pl8Money(row.total_due)} / \u5DF2\u8FD8 ${pl8Money(row.total_paid)}</span></div>`).join("")}</div>`;
  }
  if (pl10Dimension === "followup") {
    const types = [["\u6B63\u5E38\u8D37\u540E\u68C0\u67E5", c.normal_reviews || []], ["\u5BA2\u6237\u8054\u7CFB", c.contacts || []], ["\u8DDF\u8FDB\u65B9\u6848", c.strategies || []], ["\u4EBA\u5DE5\u5904\u7F6E", c.disposals || []]];
    const counts = Object.fromEntries(types.map(([label, items]) => [label, items.length]));
    const events = types.flatMap(([type, items]) => items.map((item) => ({ type, time: item.time || item.created_at || "", detail: item.note || item.result || item.next_action || item.decision || "" }))).sort((a, b) => String(b.time).localeCompare(String(a.time)));
    return `${pl8Pairs([["\u8DDF\u8FDB\u8BB0\u5F55", `${events.length} \u6761`], ["\u5BA2\u6237\u8054\u7CFB", `${counts["\u5BA2\u6237\u8054\u7CFB"]} \u6B21`], ["\u4EBA\u5DE5\u5904\u7F6E", `${counts["\u4EBA\u5DE5\u5904\u7F6E"]} \u6B21`]])}<h4>\u8BB0\u5F55\u7C7B\u578B</h4>${pl10CountBars(counts)}<h4>\u6700\u8FD1\u8DDF\u8FDB\u8BB0\u5F55</h4>${events.length ? `<div class="pl8-scroll"><table class="pl8-table"><thead><tr><th>\u65F6\u95F4</th><th>\u7C7B\u578B</th><th>\u8BB0\u5F55</th></tr></thead><tbody>${events.slice(0, 20).map((item) => `<tr><td>${pl8Val(item.time)}</td><td>${pl8Val(item.type)}</td><td>${pl8Val(item.detail)}</td></tr>`).join("")}</tbody></table></div>` : '<p class="pl8-muted">\u5C1A\u65E0\u8DDF\u8FDB\u8BB0\u5F55\u3002</p>'}`;
  }
  return `${pl8Pairs([["\u8BA1\u5212\u5E94\u8FD8", pl8Money(pl10Sum(rows, "total_due"))], ["\u622A\u81F3\u5F53\u524D\u5DF2\u8FD8", pl8Money(pl10Sum(rows, "total_paid"))], ["\u5DF2\u5230\u671F", `${rows.filter((row) => !row.future_period).length} \u671F`]])}${pl10Chart(rows)}${pl10MonthView(rows)}<h4>\u9010\u671F\u7ED3\u6784\u8868</h4>${pl10PeriodTable(rows)}`;
}
function pl10Lifecycle() {
  var _a;
  const c = pl8Data.case, s = pl8Data.summary;
  return `<section class="pl8-panel pl10-cycle" id="pl10-cycle"><div class="pl8-head"><div><span>${c.closure ? "\u5B8C\u6574\u8FD8\u6B3E\u5468\u671F" : "\u622A\u81F3\u5F53\u524D\u7684\u8FD8\u6B3E\u5468\u671F"}</span><h3>\u8D37\u540E\u6570\u636E\u4E0E\u6548\u679C\u5206\u6790</h3></div><small>${pl8Val(c.disbursed_at)} \u2014 ${pl8Val(((_a = c.closure) == null ? void 0 : _a.as_of) || s.as_of)}</small></div><p class="pl8-muted">${c.closure ? "\u6309\u5C65\u7EA6\u8FDB\u5EA6\u3001\u8D44\u91D1\u7ED3\u6784\u3001\u903E\u671F\u8868\u73B0\u4E0E\u8DDF\u8FDB\u8BB0\u5F55\u67E5\u770B\u672C\u7B14\u8D37\u6B3E\u7684\u5B8C\u6574\u5468\u671F\u5F52\u6863\u3002" : "\u6309\u5C65\u7EA6\u8FDB\u5EA6\u3001\u8D44\u91D1\u7ED3\u6784\u3001\u903E\u671F\u8868\u73B0\u4E0E\u8DDF\u8FDB\u8BB0\u5F55\u67E5\u770B\u672C\u7B14\u8D37\u6B3E\u7684\u5468\u671F\u6570\u636E\uFF1B\u5230\u8D26\u6216\u8DDF\u8FDB\u66F4\u65B0\u540E\u540C\u6B65\u91CD\u7B97\u3002"}</p><div class="pl10-analysis-tabs" role="tablist" aria-label="\u5468\u671F\u5206\u6790\u7EF4\u5EA6">${pl10Dimensions.map(([key, label]) => `<button type="button" role="tab" data-pl10-dimension="${key}" aria-selected="${pl10Dimension === key}" class="${pl10Dimension === key ? "active" : ""}">${label}</button>`).join("")}</div><div id="pl10-analysis-body" role="tabpanel">${pl10DimensionBody()}</div><p class="pl8-muted pl10-source">\u6570\u636E\u6765\u6E90\uFF1A\u672C\u7B14\u8D37\u6B3E\u7684\u5408\u540C\u5206\u671F\u8BA1\u5212\u3001\u5DF2\u767B\u8BB0\u6536\u6B3E\u3001\u903E\u671F\u6838\u7B97\u548C\u8DDF\u8FDB\u8BB0\u5F55\u3002${c.demo_only ? "\u5F53\u524D\u6536\u6B3E\u4E3A\u672C\u5730\u9884\u7F6E\u8BB0\u5F55\uFF0C\u5C1A\u672A\u6838\u9A8C\u884C\u5185\u539F\u59CB\u4EA4\u6613\u6D41\u6C34\u3002" : "\u5F53\u524D\u6536\u6B3E\u7531\u672C\u5730\u4E0A\u4F20\u548C\u4EBA\u5DE5\u6838\u5BF9\u5F62\u6210\uFF0C\u884C\u5185\u4EA4\u6613\u6D41\u6C34\u63A5\u53E3\u5C1A\u672A\u63A5\u5165\u3002"}</p></section>`;
}
const pl10OverviewFlows = {
  normal: { title: "\u6B63\u5E38\u8FD8\u6B3E", condition: "\u672C\u671F\u5C1A\u672A\u5230\u671F\uFF0C\u6216\u5230\u671F\u6B3E\u9879\u5DF2\u6309\u671F\u8DB3\u989D\u5230\u8D26\uFF0C\u4E14\u6CA1\u6709\u672A\u6E05\u903E\u671F\u3002", steps: [["\u6838\u5BF9\u8BA1\u5212", "\u67E5\u770B\u672C\u671F\u5230\u671F\u65E5\u3001\u5E94\u8FD8\u91D1\u989D\u4E0E\u5230\u8D26\u60C5\u51B5\u3002"], ["\u63D0\u9192\u4E0E\u767B\u8BB0", "\u672A\u5230\u671F\u65F6\u505A\u597D\u63D0\u9192\uFF1B\u5230\u8D26\u540E\u8BB0\u5F55\u5B9E\u6536\u91D1\u989D\u548C\u65E5\u671F\u3002"], ["\u8FDB\u5165\u4E0B\u4E00\u671F", "\u786E\u8BA4\u672C\u671F\u5C65\u7EA6\u72B6\u6001\uFF0C\u7EE7\u7EED\u8DDF\u8FDB\u4E0B\u4E00\u671F\u3002"]], result: "\u4FDD\u7559\u9010\u671F\u8FD8\u6B3E\u548C\u8DDF\u8FDB\u8BB0\u5F55\uFF1B\u5230\u5168\u90E8\u6E05\u507F\u65F6\u8FDB\u5165\u7ED3\u6E05\u6838\u7B97\u3002", href: "/app/repayment-management?scenario=normal#pl10-repayment", action: "\u529E\u7406\u8FD8\u6B3E\u767B\u8BB0" },
  overdue: { title: "\u903E\u671F\u8FD8\u6B3E", condition: "\u5BBD\u9650\u671F\u5C4A\u6EE1\u540E\uFF0C\u672C\u671F\u4ECD\u6709\u672A\u6E05\u507F\u7684\u5E94\u8FD8\u6B3E\u9879\u3002", steps: [["\u6838\u5B9E\u5DEE\u989D", "\u6309\u5206\u671F\u8BA1\u5212\u4E0E\u5DF2\u767B\u8BB0\u5230\u8D26\u8BA1\u7B97\u903E\u671F\u91D1\u989D\u548C\u5929\u6570\u3002"], ["\u8054\u7CFB\u4E0E\u8DDF\u8FDB", "\u6838\u5B9E\u5BA2\u6237\u60C5\u51B5\uFF0C\u8BB0\u5F55\u8054\u7CFB\u7ED3\u679C\u548C\u540E\u7EED\u8FD8\u6B3E\u5B89\u6392\u3002"], ["\u4EBA\u5DE5\u5904\u7F6E", "\u9700\u8981\u65F6\u8BB0\u5F55\u5904\u7F6E\u610F\u89C1\uFF1B\u65B0\u5230\u8D26\u540E\u91CD\u65B0\u6838\u5BF9\u72B6\u6001\u3002"]], result: "\u903E\u671F\u8DDF\u8FDB\u4E0E\u8FD8\u6B3E\u767B\u8BB0\u5E76\u884C\uFF0C\u8865\u8DB3\u6B20\u6B3E\u540E\u7EE7\u7EED\u6309\u671F\u7BA1\u7406\u3002", href: "/app/repayment-management?scenario=overdue#pl10-followup", action: "\u67E5\u770B\u903E\u671F\u8DDF\u8FDB" },
  closure: { title: "\u8D37\u6B3E\u7ED3\u6E05", condition: "\u5269\u4F59\u5E94\u8FD8\u6B3E\u9879\u5DF2\u6E05\u507F\uFF0C\u5E76\u5B8C\u6210\u7ED3\u6E05\u6761\u4EF6\u6838\u5BF9\u3002", steps: [["\u6838\u5BF9\u5168\u671F\u8D26\u52A1", "\u6838\u5BF9\u5408\u540C\u8BA1\u5212\u3001\u9010\u7B14\u5230\u8D26\u3001\u672A\u8FD8\u672C\u91D1\u4E0E\u5229\u606F\u3002"], ["\u786E\u8BA4\u7ED3\u6E05", "\u6309\u5408\u540C\u8BA1\u8D39\u4E0E\u63D0\u524D\u7ED3\u6E05\u89C4\u5219\u6838\u7B97\uFF0C\u786E\u8BA4\u65E0\u672A\u6E05\u6B3E\u9879\u3002"], ["\u4EA4\u4ED8\u4E0E\u7559\u5B58", "\u5F62\u6210\u7ED3\u6E05\u8BB0\u5F55\u548C\u8BC1\u660E\uFF0C\u4FDD\u7559\u5168\u671F\u5C65\u7EA6\u53F0\u8D26\u3002"]], result: "\u7ED3\u6E05\u540E\u505C\u6B62\u65B0\u589E\u8FD8\u6B3E\u529E\u7406\uFF0C\u5386\u53F2\u8BB0\u5F55\u53EF\u7EE7\u7EED\u67E5\u8BE2\u3002", href: "/app/loan-closure?scenario=closure", action: "\u67E5\u770B\u7ED3\u6E05\u529E\u7406" }
};
function pl10OverviewDetail() {
  const flow = pl10OverviewFlows[pl10OverviewScenario] || pl10OverviewFlows.normal;
  return `<div class="pl10-flow-detail"><div class="pl10-flow-detail-head"><div><span>\u9002\u7528\u60C5\u51B5</span><h4>${flow.title}</h4><p>${flow.condition}</p></div><a href="${flow.href}">${flow.action} \u2192</a></div><ol class="pl10-flow-steps">${flow.steps.map(([title, detail], index) => `<li><span>${String(index + 1).padStart(2, "0")}</span><div><b>${title}</b><p>${detail}</p></div></li>`).join("")}</ol><p class="pl10-flow-result"><b>\u5904\u7406\u7ED3\u679C</b>${flow.result}</p></div>`;
}
function pl10Overview() {
  return `<div class="pl8 pl10-overview"><section class="pl8-hero"><div><span>\u4FE1\u8D37 AI \xB7 \u8D37\u540E</span><h2>\u8D37\u540E\u5DE5\u4F5C\u8BF4\u660E</h2><p>\u8D37\u540E\u56F4\u7ED5\u8FD8\u6B3E\u8BA1\u5212\u6301\u7EED\u529E\u7406\uFF1A\u6838\u5BF9\u5230\u8D26\u3001\u5224\u65AD\u5C65\u7EA6\u72B6\u6001\uFF0C\u6309\u6B63\u5E38\u8FD8\u6B3E\u6216\u903E\u671F\u60C5\u51B5\u8DDF\u8FDB\uFF1B\u5168\u90E8\u6B3E\u9879\u6E05\u507F\u540E\u5B8C\u6210\u7ED3\u6E05\u6838\u7B97\u4E0E\u4EA4\u4ED8\u3002</p></div></section><nav class="pl10-nav" aria-label="\u8D37\u540E\u9875\u9762"><a class="active" href="/app/credit-ai-postloan">\u8D37\u540E\u603B\u89C8</a><a href="/app/repayment-management">\u8FD8\u6B3E\u4E0E\u5468\u671F\u5206\u6790</a><a href="/app/loan-closure">\u8D37\u6B3E\u7ED3\u6E05</a></nav>
  <section class="pl8-panel pl10-overview-logic"><div class="pl8-head"><div><span>\u4E1A\u52A1\u903B\u8F91</span><h3>\u6BCF\u671F\u6838\u5BF9\u3001\u72B6\u6001\u5206\u6D41\u3001\u6301\u7EED\u8DDF\u8FDB</h3></div></div><div class="pl10-logic-line"><div><span>01</span><b>\u8FD8\u6B3E\u8BA1\u5212\u4E0E\u5230\u8D26</b><p>\u8BFB\u53D6\u5408\u540C\u5206\u671F\u8BA1\u5212\uFF0C\u6838\u5BF9\u5E76\u767B\u8BB0\u5B9E\u9645\u5230\u8D26\u3002</p></div><i aria-hidden="true">\u2192</i><div><span>02</span><b>\u5C65\u7EA6\u72B6\u6001\u5224\u65AD</b><p>\u6839\u636E\u5230\u671F\u65E5\u3001\u5BBD\u9650\u671F\u548C\u672A\u6E05\u91D1\u989D\u5224\u5B9A\u5F53\u524D\u72B6\u6001\u3002</p></div><i aria-hidden="true">\u2192</i><div><span>03</span><b>\u5206\u6D41\u529E\u7406</b><p>\u6B63\u5E38\u8FD8\u6B3E\u7EE7\u7EED\u4E0B\u4E00\u671F\uFF1B\u903E\u671F\u5F00\u5C55\u8DDF\u8FDB\uFF1B\u6E05\u507F\u540E\u6838\u7B97\u7ED3\u6E05\u3002</p></div></div><div class="pl10-logic-foot"><p>\u8FD8\u6B3E\u8BB0\u5F55\u3001\u5BA2\u6237\u8DDF\u8FDB\u548C\u903E\u671F\u7ED3\u679C\u6301\u7EED\u6C89\u6DC0\uFF0C\u5728\u5468\u671F\u5206\u6790\u4E2D\u6309\u5C65\u7EA6\u3001\u8D44\u91D1\u3001\u98CE\u9669\u4E0E\u8DDF\u8FDB\u56DB\u4E2A\u7EF4\u5EA6\u67E5\u770B\u3002</p></div></section>
  <section class="pl8-panel pl10-overview-paths"><div class="pl8-head"><div><span>\u4E1A\u52A1\u573A\u666F</span><h3>\u6309\u8FD8\u6B3E\u72B6\u6001\u67E5\u770B\u5904\u7406\u8DEF\u5F84</h3></div></div><div class="pl10-flow-tabs" role="tablist" aria-label="\u8D37\u540E\u5904\u7406\u8DEF\u5F84">${Object.entries(pl10OverviewFlows).map(([key, flow]) => `<button type="button" role="tab" data-pl10-overview-flow="${key}" aria-selected="${pl10OverviewScenario === key}" class="${pl10OverviewScenario === key ? "active" : ""}">${flow.title}</button>`).join("")}</div><div id="pl10-overview-detail" role="tabpanel">${pl10OverviewDetail()}</div></section></div>`;
}
function pl10Workspace() {
  var _a;
  pl8Ensure();
  if (!pl8Data) return pl8LoadingPage();
  if (!((_a = pl8Data.case) == null ? void 0 : _a.loan_id)) return pl8NoLoan();
  const c = pl8Data.case, s = pl8Data.summary, overdue = s.route === "\u903E\u671F\u5904\u7F6E" && !c.closure;
  const account = c.closure ? pl10ReadOnlyPayments() : pl8Repayment();
  const status = c.closure ? `<section class="pl8-panel"><h3>\u5F53\u524D\u8FD8\u6B3E\u72B6\u6001</h3>${pl8Pairs([["\u8D37\u6B3E\u72B6\u6001", "\u5DF2\u7ED3\u6E05"], ["\u7ED3\u6E05\u65E5\u671F", c.closure.as_of], ["\u672A\u8FD8\u91D1\u989D", pl8Money(s.remaining_total)], ["\u6536\u6B3E\u4EA4\u6613\u7B14\u6570", `${(c.receipts || []).length} \u7B14`]])}<p class="pl8-muted">\u7ED3\u6E05\u540E\uFF0C\u539F\u8BA1\u5212\u548C\u6D41\u6C34\u4FDD\u6301\u53EA\u8BFB\uFF1B\u672C\u9875\u5C55\u793A\u5168\u671F\u5C65\u7EA6\u8F68\u8FF9\u3002</p></section>` : `${pl8Assess()}${pl10FollowupTasks()}`;
  const followup = overdue ? `<section class="pl10-section-title" id="pl10-followup"><h3>\u903E\u671F\u8DDF\u8FDB</h3><p>\u8DDF\u8FDB\u65B9\u6848\u3001\u5B9E\u9645\u8054\u7CFB\u548C\u4EBA\u5DE5\u5904\u7F6E\u7559\u5728\u672C\u9875\uFF1B\u8054\u7CFB\u4E0E\u5904\u7F6E\u7ED3\u679C\u987B\u5982\u5B9E\u8BB0\u5F55\u3002</p></section>${pl8Strategy()}${pl10ContactRecord()}${pl8Disposal()}` : `<section class="pl10-section-title" id="pl10-followup"><h3>\u903E\u671F\u8DDF\u8FDB</h3></section><section class="pl8-panel"><p>${c.closure ? "\u672C\u7B14\u8D37\u6B3E\u5DF2\u7ED3\u6E05\uFF0C\u65E0\u9700\u7EE7\u7EED\u903E\u671F\u8DDF\u8FDB\u3002" : "\u5F53\u524D\u6CA1\u6709\u672A\u6E05\u903E\u671F\uFF0C\u7EE7\u7EED\u6309\u8FD8\u6B3E\u8BA1\u5212\u89C2\u5BDF\u3002"}</p></section>`;
  const page = pl8Root(`${pl10Header()}<div class="pl10-anchor-nav"><a data-pl10-section href="${pl8SectionHref("pl10-repayment")}">\u8FD8\u6B3E\u8BA1\u5212\u4E0E\u767B\u8BB0</a><a data-pl10-section href="${pl8SectionHref("pl10-status")}">\u8FD8\u6B3E\u72B6\u6001</a><a data-pl10-section href="${pl8SectionHref("pl10-followup")}">\u903E\u671F\u8DDF\u8FDB</a><a data-pl10-section href="${pl8SectionHref("pl10-cycle")}">\u5468\u671F\u5206\u6790</a></div>${pl10Success()}${pl8BusyView()}<div id="pl10-repayment" class="pl10-section"><div class="pl10-section-title"><h3>\u8FD8\u6B3E\u8BA1\u5212\u4E0E\u767B\u8BB0</h3><p>${c.closure ? "\u8D37\u6B3E\u5DF2\u7ED3\u6E05\uFF0C\u67E5\u770B\u5B8C\u6574\u53F0\u8D26\u3002" : "\u5148\u6838\u5BF9\u5230\u8D26\u51ED\u8BC1\uFF0C\u518D\u767B\u8BB0\u8FD8\u6B3E\uFF1B\u5230\u8D26\u53D8\u5316\u540E\u672C\u9875\u72B6\u6001\u4E0E\u56FE\u8868\u540C\u6B65\u66F4\u65B0\u3002"}</p></div>${account}</div><div id="pl10-status" class="pl10-section"><div class="pl10-section-title"><h3>\u903E\u671F\u5224\u65AD\u4E0E\u5BA2\u6237\u8DDF\u8FDB</h3><p>\u72B6\u6001\u7531\u5408\u540C\u8BA1\u5212\u3001\u5DF2\u767B\u8BB0\u5230\u8D26\u548C\u5BBD\u9650\u671F\u8BA1\u7B97\uFF1B\u5B83\u4E0E\u8FD8\u6B3E\u529E\u7406\u5904\u4E8E\u540C\u4E00\u5DE5\u4F5C\u53F0\u3002</p></div>${status}${c.closure ? pl10FollowupTasks() : ""}</div>${followup}${pl10Lifecycle()}<div class="pl10-footer"><a href="/app/loan-closure">\u67E5\u770B\u8D37\u6B3E\u7ED3\u6E05\u4E0E\u4EA4\u4ED8 \u2192</a></div>`);
  if (location.hash && typeof requestAnimationFrame === "function") requestAnimationFrame(() => {
    var _a2;
    return (_a2 = document.getElementById(location.hash.slice(1))) == null ? void 0 : _a2.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  return page;
}
function pl10ClosurePage() {
  var _a;
  pl8Ensure();
  if (!pl8Data) return pl8LoadingPage();
  if (!((_a = pl8Data.case) == null ? void 0 : _a.loan_id)) return pl8NoLoan();
  const c = pl8Data.case;
  return pl8Root(`${pl10Header(true)}${pl10Success()}${pl8BusyView()}<section class="pl8-panel"><div class="pl8-head"><div><span>${c.closure ? "\u7ED3\u6E05\u4EA4\u4ED8\u5DF2\u5B8C\u6210" : "\u7ED3\u6E05\u6761\u4EF6\u6838\u5BF9"}</span><h3>${c.closure ? "\u7ED3\u6E05\u8BB0\u5F55\u4E0E\u8BC1\u660E" : "\u6838\u5BF9\u5B9E\u6536\u4E0E\u5408\u540C\u53E3\u5F84"}</h3></div></div><p>${c.closure ? "\u5168\u671F\u8FD8\u6B3E\u8BB0\u5F55\u5DF2\u7ECF\u5C01\u5B58\uFF1B\u4E0B\u9762\u53EF\u4E0B\u8F7D\u672C\u5730\u7ED3\u6E05\u8BC1\u660E\u4E0E\u9010\u7B14\u3001\u9010\u671F\u53F0\u8D26\u3002" : "\u7ED3\u6E05\u987B\u4EE5\u5DF2\u767B\u8BB0\u5B9E\u6536\u548C\u5408\u540C\u8BA1\u8D39\u89C4\u5219\u4E3A\u51C6\u3002\u82E5\u5C1A\u672A\u5230\u6700\u540E\u4E00\u671F\u4E14\u7F3A\u5C11\u63D0\u524D\u7ED3\u6E05\u89C4\u5219\uFF0C\u7CFB\u7EDF\u4E0D\u4F1A\u6309\u539F\u5168\u671F\u5229\u606F\u76F4\u63A5\u7ED3\u6E05\u3002"}</p></section>${pl8Closure()}${c.closure ? `<section class="pl8-panel"><h3>\u9010\u7B14\u8FD8\u6B3E\u6D41\u6C34</h3>${pl8PaymentTable()}</section>` : ""}<div class="pl10-footer"><a href="/app/repayment-management#pl10-cycle">\u67E5\u770B\u5B8C\u6574\u8FD8\u6B3E\u5468\u671F \u2192</a></div>`);
}
pages["/app/credit-ai-postloan"] = () => ({ title: "\u4FE1\u8D37 AI \u8D37\u540E", heading: "\u4FE1\u8D37 AI \u8D37\u540E", html: pl10Overview() });
pages["/app/loan-closure"] = () => ({ title: "\u8D37\u6B3E\u7ED3\u6E05", heading: "\u8D37\u6B3E\u7ED3\u6E05", html: pl10ClosurePage() });
for (const [slug] of pl8Stages) {
  if (slug === "loan-closure") continue;
  pages[`/app/${slug}`] = () => ({ title: "\u4FE1\u8D37 AI \u8D37\u540E", heading: "\u4FE1\u8D37 AI \u8D37\u540E", html: pl10Workspace() });
}
document.addEventListener("click", (event) => {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
  const overviewFlow = (_b = (_a = event.target).closest) == null ? void 0 : _b.call(_a, "[data-pl10-overview-flow]");
  if ((_c = overviewFlow == null ? void 0 : overviewFlow.dataset) == null ? void 0 : _c.pl10OverviewFlow) {
    const key = overviewFlow.dataset.pl10OverviewFlow;
    if (!pl10OverviewFlows[key]) return;
    pl10OverviewScenario = key;
    const detail = document.getElementById("pl10-overview-detail");
    if (detail) detail.innerHTML = pl10OverviewDetail();
    (_d = document.querySelectorAll) == null ? void 0 : _d.call(document, "[data-pl10-overview-flow]").forEach((button) => {
      const active = button.dataset.pl10OverviewFlow === key;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    return;
  }
  const dimension = (_f = (_e = event.target).closest) == null ? void 0 : _f.call(_e, "[data-pl10-dimension]");
  if ((_g = dimension == null ? void 0 : dimension.dataset) == null ? void 0 : _g.pl10Dimension) {
    const key = dimension.dataset.pl10Dimension;
    if (!pl10Dimensions.some(([name]) => name === key)) return;
    pl10Dimension = key;
    const body = document.getElementById("pl10-analysis-body");
    if (body) body.innerHTML = pl10DimensionBody();
    (_h = document.querySelectorAll) == null ? void 0 : _h.call(document, "[data-pl10-dimension]").forEach((button) => {
      const active = button.dataset.pl10Dimension === key;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    return;
  }
  const link = (_j = (_i = event.target).closest) == null ? void 0 : _j.call(_i, ".pl8 a[data-pl10-section]");
  if (!link) return;
  event.preventDefault();
  event.stopPropagation();
  const destination = new URL(link.href, location.href);
  const target = document.getElementById(destination.hash.slice(1)) || document.getElementById("pl10-repayment");
  if (!target) return;
  const targetHash = `#${target.id}`;
  target.scrollIntoView({ behavior: ((_k = globalThis.matchMedia) == null ? void 0 : _k.call(globalThis, "(prefers-reduced-motion: reduce)").matches) ? "instant" : "smooth", block: "start" });
  (_l = history.replaceState) == null ? void 0 : _l.call(history, history.state || {}, "", `${location.pathname}${location.search}${targetHash}`);
}, true);
