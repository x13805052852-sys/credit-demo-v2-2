/* WorkAgent 外挂助手浮窗挂件。
 * 通过 /api/wa-config 读取配置；未配置 WA_EMBED_URL 时按钮不渲染，页面零干扰。
 * 面板内嵌 iframe 加载 WorkAgent 会话页；桥接接口由 WorkAgent 服务端调用（见 WA-BRIDGE.md）。
 */
(() => {
  const api = (p) => {
    try { if (typeof window.__API__ === "function") return window.__API__(p); } catch (e) {}
    return p.replace(/^\/+/, "./");
  };
  let cfg = null;
  fetch(api("/api/wa-config"), { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => { if (data && data.enabled) { cfg = data; init(); } })
    .catch(() => {});

  function init() {
    const style = document.createElement("style");
    style.textContent = [
      "#wa-assistant{font-family:inherit;color:#242424}",
      "#wa-assistant *{box-sizing:border-box}",
      "#wa-assistant .wa-launch{position:fixed;right:24px;bottom:64px;z-index:1600;background:#2859d8;color:#fff;border:1px solid #2859d8;border-radius:9px;padding:10px 16px;font-size:12px;font-weight:600;box-shadow:0 10px 24px rgba(31,79,198,.22);cursor:pointer}",
      "#wa-assistant .wa-launch:hover,#wa-assistant .wa-launch:focus-visible{background:#1f4fc6;border-color:#1f4fc6;color:#fff}",
      "#wa-assistant .wa-launch[aria-expanded=\"true\"]{display:none}",
      "#wa-assistant .wa-panel{position:fixed;right:22px;bottom:22px;z-index:1601;width:min(430px,calc(100vw - 24px));height:min(640px,calc(100vh - 44px));background:#fff;border:1px solid #e3e9f2;border-radius:16px;box-shadow:0 24px 64px rgba(26,47,78,.18);display:flex;flex-direction:column;overflow:hidden}",
      "#wa-assistant .wa-panel[hidden]{display:none}",
      "#wa-assistant .wa-header{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #ddd;background:#fff}",
      "#wa-assistant .wa-header strong{font-size:14px}",
      "#wa-assistant .wa-header small{display:block;color:#777;font-size:11px;margin-top:1px}",
      "#wa-assistant .wa-close{border:0;background:transparent;font-size:22px;color:#333;cursor:pointer;line-height:1;padding:2px 6px}",
      "#wa-assistant .wa-frame{flex:1;width:100%;border:0;background:#fff}",
      "#wa-assistant .wa-tip{padding:7px 14px;border-top:1px solid #e8e8e8;color:#888;font-size:11px}"
    ].join("\n");
    document.head.appendChild(style);

    const root = document.createElement("section");
    root.id = "wa-assistant";
    root.innerHTML =
      '<button class="wa-launch" type="button" aria-label="打开外部助手" aria-expanded="false" aria-controls="wa-panel"></button>' +
      '<aside class="wa-panel" id="wa-panel" role="dialog" aria-label="外部助手" hidden>' +
      '<header class="wa-header"><div><strong></strong><small>WorkAgent · 联网问答 / 业务协助</small></div>' +
      '<button class="wa-close" type="button" aria-label="关闭外部助手">×</button></header>' +
      '<iframe class="wa-frame" title="外部助手会话" referrerpolicy="no-referrer"></iframe>' +
      '<div class="wa-tip">写操作需在本面板内确认后执行，并自动记入操作记录。</div></aside>';
    document.body.appendChild(root);

    const launch = root.querySelector(".wa-launch");
    const panel = root.querySelector(".wa-panel");
    const frame = root.querySelector(".wa-frame");
    const title = root.querySelector(".wa-header strong");
    launch.textContent = cfg.title || "外部助手";
    title.textContent = cfg.title || "外部助手";

    let open = false;
    const show = () => {
      open = true;
      try { sessionStorage.setItem("wa-open", "1"); } catch (e) {}
      if (!frame.src) frame.src = cfg.embed_url;
      panel.hidden = false;
      launch.setAttribute("aria-expanded", "true");
    };
    const hide = () => {
      open = false;
      try { sessionStorage.removeItem("wa-open"); } catch (e) {}
      panel.hidden = true;
      launch.setAttribute("aria-expanded", "false");
      launch.focus();
    };
    launch.addEventListener("click", show);
    root.querySelector(".wa-close").addEventListener("click", hide);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) hide(); });
    try { if (sessionStorage.getItem("wa-open") === "1") show(); } catch (e) {}
  }
})();
