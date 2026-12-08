window.UNIFIED_BLOCK_THEME = `
:host{
  --ui-blue:#2859d8;--ui-blue-soft:#edf3ff;--ui-ink:#182b45;
  --ui-muted:#738198;--ui-line:#e3e9f2;--ui-soft:#f4f7fb;
  color:var(--ui-ink)!important;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important;
}
.preloan-guide,.midloan-guide,.credit-overview,.todo-panel{
  border:1px solid var(--ui-line)!important;border-radius:18px!important;background:#fff!important;
  box-shadow:0 12px 32px rgba(34,64,108,.06)!important;
}
.preloan-guide,.midloan-guide{padding:26px!important}
.guide-head strong,.overview-head strong,.todo-head strong{color:var(--ui-ink)!important}
.guide-head p,.guide-head span,.work-grid span,.role-strip span,.flow-node small,.overview-head span:not(.live-dot),.todo-head span{color:var(--ui-muted)!important}
.work-grid{gap:14px!important;margin:22px 0!important}
.work-grid>div,.role-strip>div{border:1px solid var(--ui-line)!important;border-radius:12px!important;background:var(--ui-soft)!important;padding:16px!important}
.flow-head{border-color:var(--ui-line)!important;padding-top:20px!important}
.flow-track{gap:10px!important}.flow-track>i{color:#aebed3!important}
.flow-node{border:1px solid var(--ui-line)!important;border-radius:12px!important;background:#fff!important;padding:16px!important;box-shadow:0 4px 12px rgba(33,64,107,.04)!important;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease!important}
.flow-node:hover{border-color:#9bb9ee!important;box-shadow:0 12px 25px rgba(33,73,132,.1)!important;transform:translateY(-3px)!important}
.flow-node em{color:var(--ui-blue)!important;font-weight:700!important}.flow-node b{color:var(--ui-ink)!important}
.flow-node.ai-node{border-color:#aac2f2!important;background:linear-gradient(145deg,#edf3ff,#fff)!important}
.live-dot,.module-grid em{background:var(--ui-blue-soft)!important;color:var(--ui-blue)!important}.live-dot:before{background:var(--ui-blue)!important}
.module-grid{gap:12px!important}.module-grid a{border-color:var(--ui-line)!important;border-radius:11px!important}
.module-grid a:hover{border-color:#9bb9ee!important;box-shadow:0 9px 20px rgba(33,73,132,.08)!important;transform:translateY(-2px)!important}
.todo-head{background:linear-gradient(135deg,#f3f7ff,#fff)!important;border-color:var(--ui-line)!important}
thead{background:#f5f8fc!important}th,td{border-color:var(--ui-line)!important}th{color:#6c7e96!important}
.priority{background:#edf3ff!important;color:var(--ui-blue)!important}.todo-ref{color:var(--ui-blue)!important}
.recommend-lab{background:transparent!important;padding:4px 0 34px!important;color:var(--ui-ink)!important}
.recommend-lab h2{color:var(--ui-ink)!important}.recommend-lab>header p,.panel-head>small,.field-grid label,.engine-detail span,.candidate p{color:var(--ui-muted)!important}
.case-switch{border-radius:12px!important;background:linear-gradient(125deg,#203f6b,#2859d8)!important;box-shadow:0 12px 28px rgba(32,63,107,.2)!important}
.case-switch label{color:#dce7fa!important}.case-switch select{border:1px solid #cbd8eb!important;border-radius:8px!important}
.panel,.candidate,.upload-zone,.execution-track li,.detected-item,.file-chip,.screening-card,.ai-card{
  border-color:var(--ui-line)!important;border-radius:12px!important;background:#fff!important;box-shadow:0 7px 22px rgba(34,64,108,.05)!important;
}
.panel{padding:22px!important}.field-grid,.detected-fields,.execution-track{border:0!important;gap:9px!important}
.field-grid label,.detected-item{border:1px solid var(--ui-line)!important;border-radius:8px!important;background:#f8fafe!important;padding:10px!important}
.field-grid input,.field-grid select,.confirmation-row input{border:1px solid #d8e1ee!important;border-radius:7px!important;padding:7px!important}
.primary{border:1px solid var(--ui-blue)!important;border-radius:8px!important;background:var(--ui-blue)!important;color:#fff!important}.primary:hover{background:#1f4fc6!important}
.secondary{border:1px solid #d8e1ee!important;border-radius:8px!important;color:var(--ui-ink)!important}
.upload-zone{background:#f8fbff!important;border-style:dashed!important}.upload-zone:hover{border-color:#9bb9ee!important;background:#f1f6ff!important}
.gate-row span{border-color:#d8e1ee!important;border-radius:999px!important}.gate-row span.ok{border-color:var(--ui-blue)!important;background:var(--ui-blue)!important;color:#fff!important}
.execution-track li.running{background:#f2f6ff!important}.execution-track li.running i,.execution-track li.done i{border-color:var(--ui-blue)!important;background:var(--ui-blue)!important}
.candidate.selected{border:2px solid var(--ui-blue)!important;background:#f6f9ff!important}.candidate .score{color:var(--ui-blue)!important}
@media(max-width:720px){.preloan-guide,.midloan-guide{padding:18px!important}.work-grid{grid-template-columns:1fr!important}.flow-track{gap:8px!important}}
`;
