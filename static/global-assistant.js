(() => {
  const names = {
    "/app/home": "\u9996\u9875\u5DE5\u4F5C\u53F0",
    "/app/accounting": "财务工作区",
    "/app/buying": "采购工作区",
    "/app/purchase-analytics": "采购分析",
    "/app/selling": "销售工作区",
    "/app/sales-analytics": "销售分析",
    "/app/stock": "押品管理",
    "/app/assets": "Assets",
    "/app/manufacturing": "Manufacturing",
    "/app/quality": "Quality",
    "/app/projects": "项目待办",
    "/app/support": "客户支持",
    "/app/users": "Users",
    "/app/website": "Website",
    "/app/loans": "信贷产品",
    "/app/crm": "客户关系",
    "/app/tools": "工具",
    "/app/erpnext-settings": "系统设置",
    "/app/usage-analysis": "用量分析",
    "/app/integrations": "Integrations",
    "/app/erpnext-integrations": "ERPNext Integrations",
    "/app/build": "Build",
    "/app/credit-ai-preloan": "\u8D37\u524D\u5DE5\u4F5C\u53F0",
    "/app/preloan-lead": "\u8425\u9500\u83B7\u5BA2",
    "/app/preloan-application": "\u5BA2\u6237\u8D44\u6599\u4E0E\u8D37\u6B3E\u7533\u8BF7",
    "/app/preloan-materials": "\u8865\u5145\u7533\u8BF7\u8D44\u6599",
    "/app/product-recommendation": "\u4EA7\u54C1\u63A8\u8350",
    "/app/ai-\u8D44\u683C\u521D\u7B5B": "\u8D44\u683C\u6838\u9A8C",
    "/app/preloan-complete": "\u8D37\u524D\u5B8C\u6210\u8BB0\u5F55",
    "/app/credit-ai-midloan": "\u8D37\u4E2D\u5DE5\u4F5C\u53F0",
    "/app/credit-application-snapshot": "\u63A5\u6536\u8D37\u6B3E\u7533\u8BF7",
    "/app/midloan-application-edit": "\u4FEE\u6539\u7533\u8BF7\u8D44\u6599",
    "/app/hscredit-scoring": "\u4FE1\u7528\u98CE\u9669\u8BC4\u4F30",
    "/app/credit-policy-decision": "\u6388\u4FE1\u51C6\u5165\u4E0E\u989D\u5EA6\u6D4B\u7B97",
    "/app/credit-facility-confirmation": "\u786E\u8BA4\u6388\u4FE1\u65B9\u6848",
    "/app/ai-contract-risk": "\u4EBA\u5DE5\u5BA1\u6838",
    "/app/loan-disbursement": "\u521B\u5EFA\u8D37\u6B3E\u4E0E\u653E\u6B3E",
    "/app/credit-ai-postloan": "\u8D37\u540E\u603B\u89C8",
    "/app/assets": "\u4FE1\u8D37\u8D44\u4EA7\u7EC4\u5408\u7BA1\u7406",
    "/app/repayment-management": "\u8FD8\u6B3E\u4E0E\u5468\u671F\u5206\u6790",
    "/app/loan-closure": "\u8D37\u6B3E\u7ED3\u6E05"
  };
  const quick = [
    "\u8FD9\u4E2A\u9875\u9762\u600E\u4E48\u64CD\u4F5C\uFF1F",
    "\u4E0B\u4E00\u6B65\u53BB\u54EA\uFF1F",
    "帮我建立一个项目",
    "帮我新增一条营销线索",
    "陈晨现在走到哪一步？",
    "目前有哪些逾期待办？",
    "当前财务数据怎么样？",
    "哪些工单存在SLA风险？",
    "客户关系语义本体怎么查看？",
    "哪个产品适合陈晨？",
    "\u67E5\u770B\u64CD\u4F5C\u8BB0\u5F55",
    "\u521A\u624D\u505A\u4E86\u4EC0\u4E48\uFF1F",
    "\u5E2E\u6211\u8BB0\u4E00\u6761\u64CD\u4F5C\u8BB0\u5F55"
  ];
  const route = () => {
    try {
      return window.__PATH__ ? window.__PATH__() : decodeURI(location.pathname);
    } catch (e) {
      return window.__PATH__ ? window.__PATH__() : location.pathname;
    }
  };
  const standalonePreview = location.pathname === "/" || location.pathname === "/preview";
  let open = false;
  let pending = false;
  let lastQuestion = "";
  let lastTopic = "";
  const root = document.createElement("section");
  root.id = "global-assistant";
  root.innerHTML = `
    <button class="ga-launch" type="button" aria-expanded="false" aria-controls="ga-panel">\u4F7F\u7528\u52A9\u624B</button>
    <aside class="ga-panel" id="ga-panel" role="dialog" aria-label="\u4F7F\u7528\u52A9\u624B" hidden>
      <header class="ga-header"><div><strong>\u4F7F\u7528\u52A9\u624B</strong><span>产品功能与业务操作指引</span></div><button class="ga-close" type="button" aria-label="\u5173\u95ED\u4F7F\u7528\u52A9\u624B">\xD7</button></header>
      <div class="ga-context">\u5F53\u524D\u9875\u9762\uFF1A<b></b></div>
      <div class="ga-messages" role="log" aria-live="polite" aria-relevant="additions"></div>
      <div class="ga-quick" aria-label="\u5E38\u89C1\u95EE\u9898"></div>
      <form class="ga-form"><label for="ga-question">\u8F93\u5165\u4F60\u7684\u95EE\u9898</label><div><textarea id="ga-question" maxlength="300" rows="2" placeholder="\u4F8B\u5982\uFF1A\u600E\u6837\u529E\u7406\u4E00\u7B14\u65B0\u7684\u8D37\u524D\u7533\u8BF7\uFF1F" required></textarea><button type="submit">\u53D1\u9001</button></div></form>
    </aside>`;
  document.body.appendChild(root);
  const launch = root.querySelector(".ga-launch");
  const panel = root.querySelector(".ga-panel");
  const messages = root.querySelector(".ga-messages");
  const field = root.querySelector("#ga-question");
  const submit = root.querySelector('.ga-form button[type="submit"]');
  const context = root.querySelector(".ga-context b");
  const quickBox = root.querySelector(".ga-quick");
  function syncRoute() {
    context.textContent = names[route()] || "\u5F53\u524D\u5DE5\u4F5C\u533A";
  }
  function show() {
    open = true;
    try { sessionStorage.setItem("ga-open", "1"); } catch (e) {}
    panel.hidden = false;
    launch.setAttribute("aria-expanded", "true");
    syncRoute();
    field.focus();
  }
  function hide() {
    open = false;
    try { sessionStorage.removeItem("ga-open"); } catch (e) {}
    panel.hidden = true;
    launch.setAttribute("aria-expanded", "false");
    launch.focus();
  }
  
  let __opsBusy = false;
  async function __opsProbe(question) {
    try {
      const resp = await fetch(window.__API__("/api/assistant/ops"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, current_loan_id: (() => { try { return localStorage.getItem("credit-postloan-selected-loan") || ""; } catch (e) { return ""; } })() })
      });
      if (resp.status === 404) return false;             // 无意图 → 正常问答
      const intent = await resp.json();
      if (!resp.ok) { line("bot", intent.error || "该操作暂时无法发起"); return true; }
      if (intent.kind === "progress") { __renderProgress(intent.progress); return true; }
      if (intent.kind === "records") { __renderRecords(intent.records, intent.module); return true; }
      if (intent.card_id) { __renderCard(intent); return true; }
      return false;
    } catch (e) { return false; /* ops 通道不可用时走普通问答 */ }
  }
  function __renderRecords(records, moduleLabel) {
    const box = document.createElement("div");
    box.className = "ga-progress";
    const sec = document.createElement("section");
    let html = '<b>操作记录' + (moduleLabel ? '（' + moduleLabel + '）' : '') + '</b>';
    if (!records || !records.length) {
      html += '<p class="ga-prog-next">暂无操作记录。页面办理和通过使用助手代执行的操作会自动留痕；也可以说“帮我记一条操作记录”补录。</p>';
    } else {
      html += '<ul>';
      for (const r of records) {
        const safe = (v) => String(v == null ? "" : v).replace(/[<>&]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]));
        html += '<li><b>' + safe(r.action) + '</b>（' + safe(r.module) + ' · ' + safe(r.time) + ' · ' + safe(r.operator) + ' · ' + safe(r.source) + '）'
              + (r.detail ? '<br><span>' + safe(r.detail) + '</span>' : '') + '</li>';
      }
      html += '</ul><p class="ga-prog-next">以上为最近 ' + records.length + ' 条；页面办理与助手代执行的操作会自动留痕。</p>';
    }
    sec.innerHTML = html;
    box.appendChild(sec);
    messages.appendChild(box);
    messages.scrollTop = messages.scrollHeight;
  }
  function __renderProgress(progress) {
    const box = document.createElement("div");
    box.className = "ga-progress";
    for (const key of ["preloan", "midloan", "postloan"]) {
      const m = progress[key];
      if (!m) continue;
      const sec = document.createElement("section");
      let html = '<b>' + m.module + '</b><span class="ga-prog-cur">' + (m.current || "") + '</span><ul>';
      for (const s of (m.steps || []).slice(0, 5)) html += '<li>' + String(s).replace(/[<>&]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[c])) + '</li>';
      html += '</ul>';
      if (m.next) html += '<p class="ga-prog-next">建议下一步：' + m.next + '</p>';
      sec.innerHTML = html;
      box.appendChild(sec);
    }
    if (progress.recent_ops && progress.recent_ops.length) {
      const sec = document.createElement("section");
      const safe = (v) => String(v == null ? "" : v).replace(/[<>&]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]));
      let html = '<b>最近操作</b><ul>';
      for (const r of progress.recent_ops) html += '<li>' + safe(r.time) + ' ' + safe(r.action) + '（' + safe(r.module) + ' · ' + safe(r.source) + '）</li>';
      html += '</ul>';
      sec.innerHTML = html;
      box.appendChild(sec);
    }
    messages.appendChild(box);
    messages.scrollTop = messages.scrollHeight;
  }
  function __renderCard(card) {
    const wrap = document.createElement("div");
    wrap.className = "ga-card" + (card.danger ? " ga-card-danger" : "");
    let html = '<b>' + (card.danger ? "⚠ " : "") + card.title + '</b>';
    if (card.extra) html += '<p class="ga-card-note">' + card.extra + '</p>';
    if (card.danger) html += '<p class="ga-card-danger-note">' + card.danger + '</p>';
    html += '<div class="ga-card-fields"></div>';
    html += '<div class="ga-card-actions"><button type="button" class="ga-card-ok">确认执行</button><button type="button" class="ga-card-no">取消</button></div>';
    html += '<label class="ga-card-ack' + (card.danger ? '' : ' ga-hide') + '"><input type="checkbox">我已知晓上述影响</label>';
    wrap.innerHTML = html;
    const fieldsBox = wrap.querySelector(".ga-card-fields");
    for (const f of (card.fields || [])) {
      const label = document.createElement("label");
      let inner = '<span>' + f.label + (f.required ? " *" : "") + '</span>';
      if (f.type === "select") {
        inner += '<select data-op-field="' + f.name + '">' + (f.options || []).map(o => {
          const v = typeof o === "string" ? o : o.value, l = typeof o === "string" ? o : o.label;
          return '<option value="' + v + '">' + l + '</option>';
        }).join("") + '</select>';
      } else {
        inner += '<input data-op-field="' + f.name + '" type="' + (f.type || "text") + '"' + (f.type === "date" ? ' value="' + (f.value || "") + '"' : '') + '>';
      }
      label.innerHTML = inner;
      fieldsBox.appendChild(label);
    }
    const ackBox = wrap.querySelector(".ga-card-ack input");
    const okBtn = wrap.querySelector(".ga-card-ok");
    okBtn.addEventListener("click", async () => {
      const values = {};
      wrap.querySelectorAll("[data-op-field]").forEach(el => { values[el.dataset.opField] = el.value; });
      okBtn.disabled = true;
      line("bot", "正在执行：" + card.title + " …");
      try {
        const resp = await fetch(window.__API__("/api/assistant/execute"), {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ card_id: card.card_id, values, ack: card.danger ? ackBox.checked : true })
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || "执行失败");
        const done = document.createElement("div");
        done.className = "ga-progress";
        done.innerHTML = '<section><b>✓ 执行成功</b><p>' + (data.summary || "").replace(/[<>&]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[c])) + '</p></section>';
        messages.appendChild(done);
        if (data.progress) { __renderProgress(data.progress); }
        try { if (window.render) window.render(); } catch (e) {}
        if (data.card_action === "postloan.switch") {
          try {
            localStorage.setItem("credit-postloan-selected-loan", data.target_loan_id || "");
            const r = location.pathname + location.hash;
            if (/postloan|repayment|overdue|collection|closure/.test(r)) { location.reload(); return; }
          } catch (e) {}
        }
        if (data.card_action === "project.create" && data.target_project_id) {
          location.href = window.__ROUTE__ ? window.__ROUTE__("/app/projects?project=" + encodeURIComponent(data.target_project_id)) : "/app/projects?project=" + encodeURIComponent(data.target_project_id);
          return;
        }
        if (typeof data.target_href === "string" && data.target_href.startsWith("/app/")) {
          location.href = window.__ROUTE__ ? window.__ROUTE__(data.target_href) : data.target_href;
          return;
        }
        wrap.remove();
      } catch (err) {
        line("bot", "执行失败：" + (err.message || "请稍后重试"));
        okBtn.disabled = false;
      }
    });
    wrap.querySelector(".ga-card-no").addEventListener("click", () => { wrap.remove(); });
    messages.appendChild(wrap);
    messages.scrollTop = messages.scrollHeight;
  }
function line(role, answer, details) {
    var _a, _b, _c;
    const item = document.createElement("article");
    item.className = `ga-message ga-${role}`;
    const title = document.createElement("small");
    title.textContent = role === "user" ? "\u4F60" : "\u4F7F\u7528\u52A9\u624B";
    item.appendChild(title);
    const paragraph = document.createElement("p");
    paragraph.textContent = answer;
    item.appendChild(paragraph);
    if ((_a = details == null ? void 0 : details.steps) == null ? void 0 : _a.length) {
      const list = document.createElement("ol");
      details.steps.forEach((step) => {
        const li = document.createElement("li");
        li.textContent = step;
        list.appendChild(li);
      });
      item.appendChild(list);
    }
    if ((_b = details == null ? void 0 : details.links) == null ? void 0 : _b.length) {
      const links = document.createElement("div");
      links.className = "ga-links";
      details.links.forEach((link) => {
        if (typeof link.href !== "string" || !link.href.startsWith("/app/")) return;
        const entry = document.createElement(standalonePreview ? "span" : "a");
        if (!standalonePreview) entry.href = link.href;
        entry.textContent = link.label || "\u6253\u5F00\u9875\u9762";
        links.appendChild(entry);
      });
      item.appendChild(links);
      if (standalonePreview) {
        const hint = document.createElement("small");
        hint.className = "ga-source";
        hint.textContent = "\u9875\u9762\u8DF3\u8F6C\u9700\u63A5\u5165\u4E3B Demo \u540E\u4F7F\u7528\u3002";
        item.appendChild(hint);
      }
    }
    if ((_c = details == null ? void 0 : details.references) == null ? void 0 : _c.length) {
      const references = document.createElement("div");
      references.className = "ga-links ga-references";
      details.references.forEach((ref) => {
        try {
          const url = new URL(ref.url);
          if (url.protocol !== "https:" && url.protocol !== "http:") return;
          const anchor = document.createElement("a");
          anchor.href = url.href;
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
          anchor.textContent = ref.title || url.hostname;
          references.appendChild(anchor);
        } catch (e) {
        }
      });
      if (references.childNodes.length) item.appendChild(references);
    }
    if (details == null ? void 0 : details.notice) {
      const notice = document.createElement("small");
      notice.className = "ga-source";
      notice.textContent = details.notice;
      item.appendChild(notice);
    }
    if (details == null ? void 0 : details.source) {
      const source = document.createElement("small");
      source.className = "ga-source";
      source.textContent = `\u4F9D\u636E\uFF1A${details.source}`;
      item.appendChild(source);
    }
    messages.appendChild(item);
    messages.scrollTop = messages.scrollHeight;
    return item;
  }
  async function ask(question) {
    if (pending || !question.trim()) return;
    const clean = question.trim().slice(0, 300);
    pending = true;
    const opsPromise = __opsProbe(clean);
    submit.disabled = true;
    quickBox.querySelectorAll("button").forEach((button) => {
      button.disabled = true;
    });
    line("user", clean);
    field.value = "";
    const wait = line("bot", "\u6B63\u5728\u6838\u5BF9\u5F53\u524D\u9875\u9762\u4E0E\u64CD\u4F5C\u6307\u5F15\u2026");
    try {
      if (await opsPromise) {
        wait.remove();
        return;
      }
      const payload = { question: clean, current_route: route(), previous_question: lastQuestion, previous_topic: lastTopic };
      let response = await fetch(window.__API__("/api/assistant/ask") + "?__payload=" + encodeURIComponent(JSON.stringify(payload)), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      let data = await response.json();
      if (!response.ok && response.status === 400) {
        const retry = await fetch(window.__API__("/api/assistant/ask") + "?q=" + encodeURIComponent(clean) + "&route=" + encodeURIComponent(route()), { cache: "no-store" });
        data = await retry.json();
        response = retry;
      }
      if (!response.ok) throw new Error(data.error || "\u6682\u65F6\u65E0\u6CD5\u56DE\u7B54");
      lastQuestion = clean;
      lastTopic = data.topic || "";
      wait.remove();
      const answerNode = line("bot", data.answer, data);
      if (data.progress_action) {
        const action = document.createElement('button');
        action.type = 'button'; action.dataset.du = 'progress'; action.textContent = '为当前条目建立跟进';
        answerNode.appendChild(action);
      }
    } catch (error) {
      wait.remove();
      const disconnected = error instanceof TypeError || /Failed to fetch|NetworkError/i.test((error == null ? void 0 : error.message) || "");
      const inputIssue = /\u8BF7\u8F93\u5165\u60F3\u4E86\u89E3\u7684\u95EE\u9898|300 \u5B57/.test(error.message || "");
      line("bot", disconnected ? "\u672C\u5730\u6F14\u793A\u670D\u52A1\u5DF2\u65AD\u5F00\u3002\u8BF7\u91CD\u65B0\u542F\u52A8\u5F53\u524D\u7248\u672C\uFF0C\u7136\u540E\u5237\u65B0\u9875\u9762\u518D\u63D0\u95EE\u3002" : inputIssue ? error.message : `\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u64CD\u4F5C\u6307\u5F15\uFF1A${error.message || "\u8BF7\u7A0D\u540E\u91CD\u8BD5"}`);
    } finally {
      pending = false;
      submit.disabled = false;
      quickBox.querySelectorAll("button").forEach((button) => {
        button.disabled = false;
      });
      field.focus();
    }
  }
  quick.forEach((question) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = question;
    button.addEventListener("click", () => ask(question));
    quickBox.appendChild(button);
  });
  line("bot", "你好，我可以回答整个 Demo 的页面、数据和流程问题，也能直接发起主要业务操作：新建项目与待办、登记营销线索、创建客户工单、增加信贷产品、匹配客户、建立押品，以及办理贷中和贷后操作。写操作会先生成表单，确认后才执行。");
  launch.addEventListener("click", show);
  root.querySelector(".ga-close").addEventListener("click", hide);
  root.querySelector(".ga-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!field.value.trim() && !pending) { line("bot", "\u8BF7\u5148\u5728\u8F93\u5165\u6846\u8F93\u5165\u60F3\u4E86\u89E3\u7684\u95EE\u9898\uFF08\u6700\u591A 300 \u5B57\uFF09\u3002"); field.focus(); return; }
    ask(field.value);
  });
  field.addEventListener("keydown", (event) => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      ask(field.value);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) hide();
  });
  try { if (sessionStorage.getItem("ga-open") === "1") show(); } catch (e) {}
  window.demoAssistant = { syncRoute };
  syncRoute();
})();
