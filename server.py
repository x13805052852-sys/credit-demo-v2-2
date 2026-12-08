from __future__ import annotations

import argparse
import json
import os
import re
import socket
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from persistence import StateStore
import workflow
import midloan
import operation_log
import xlsx_export
import postloan
import postloan_export
import assistant_ops
import assistant_service
import assistant_runtime
import search_adapter
import platform_llm
import demo_platform
import mimetypes
from urllib.parse import quote, unquote, parse_qs, urlsplit


ROOT = Path(__file__).resolve().parent / "static"
STORE = StateStore()

# SaaS 网关可能不剥离路径前缀直接转发（如 /saas/gateway/isgw/app/demo/80/...）。
# 识别该前缀：服务端剥离后按应用内路由处理，并把前缀回注入页面，
# 使浏览器端的资源/fetch/路由请求自动携带前缀 —— 任意前缀代理均可自适配。
ALIAS_RE = re.compile(r"^/saas/gateway/isgw/app/demo/\d+(?=/|$)")


def split_alias(path: str):
    m = ALIAS_RE.match(path)
    if not m:
        return "", path
    return path[:m.end()], path[m.end():] or "/"


def midloan_attachment(document_id: str):
    """从贷中当前/历史案例的文档中解析附件（含独立包导入案例）。"""
    if not re.fullmatch(r'[A-Za-z0-9_-]{8,64}', document_id):
        raise ValueError('附件编号无效')
    with workflow.db() as con:
        rows = con.execute("SELECT payload FROM records WHERE kind IN ('midloan','midloan-history')").fetchall()
    for (payload,) in rows:
        record = json.loads(payload)
        for item in record.get('documents') or []:
            if item.get('id') == document_id:
                filename = str(item.get('path') or '')
                root = (workflow.DATA / 'attachments').resolve()
                path = (root / filename).resolve()
                if filename and Path(filename).name == filename and path.is_relative_to(root) and path.is_file():
                    return path, str(item.get('name') or filename)
                raise ValueError('附件文件缺失')
    raise ValueError('附件不存在')


class DemoServer(ThreadingHTTPServer):
    # Linux: allow quick restarts even with lingering TIME_WAIT sockets.
    allow_reuse_address = True
    address_family = socket.AF_INET  # default; switched to AF_INET6 for '::' in main()


class DemoHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        # 防止浏览器/网关缓存旧版页面与脚本导致白屏：一律禁止缓存
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

    def serve_index(self, prefix: str, route: str):
        # 注入 <base>（相对推导，模式无关）与运行时前缀，页面在任意前缀代理下均可加载
        try:
            html = (ROOT / "index.html").read_text(encoding="utf-8")
        except OSError:
            self.send_json(500, {"error": "index.html missing"})
            return
        segs = [s for s in route.split("/") if s]
        base_rel = "./" if len(segs) <= 1 else "../" * (len(segs) - 1)
        html = html.replace("<head>", '<head>\n  <base href="' + base_rel + '">', 1)
        html = html.replace("<body>", "<body>\n  <script>window.__APP_PREFIX__=" + json.dumps(prefix) + ";</script>", 1)
        data = html.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def send_file(self, data: bytes, filename: str, content_type: str, disposition: str = 'attachment'):
        self.send_response(200)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Content-Disposition', f"{disposition}; filename*=UTF-8''{quote(filename)}")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        clean_path = self.path.split("?", 1)[0]
        query = parse_qs(self.path.partition("?")[2])
        prefix, route = split_alias(clean_path)
        # 静态文件名可能含中文/空格（如 samples 下合同模板）：先解码再判定文件存在；
        # 实际投递仍交给 SimpleHTTPRequestHandler（其 translate_path 会再次 unquote）
        candidate = (ROOT / unquote(route).lstrip("/")).resolve()
        if route.startswith('/api/demo/files/'):
            try:
                data, name, mime = demo_platform.read_file(route.rsplit('/',1)[1])
                self.send_file(data, name, mime)
            except ValueError as exc:
                self.send_json(404, {'error': str(exc)})
            return
        if route.startswith('/api/demo/'):
            try:
                self.send_json(200, demo_platform.handle_get(route[len('/api/demo/'):], query, demo_platform.user(self.headers.get('Cookie',''))))
            except PermissionError as exc:
                self.send_json(403, {'error': str(exc)})
            except (ValueError, KeyError) as exc:
                self.send_json(400, {'error': str(exc)})
            except Exception as exc:
                import traceback; traceback.print_exc()
                self.send_json(500, {'error': '读取失败：'+str(exc)})
            return
        if route == '/api/wa-config':
            embed = os.getenv('WA_EMBED_URL', '').strip()
            self.send_json(200, {'enabled': bool(embed), 'embed_url': embed,
                                 'title': os.getenv('WA_TITLE', '').strip() or '外部助手'})
            return
        if route == '/api/oplog':
            module = (query.get('module', [''])[0] or '').strip() or None
            try: limit = int(query.get('limit', ['20'])[0])
            except ValueError: limit = 20
            self.send_json(200, {'records': operation_log.recent(limit, module),
                                 'module': module or '全部'})
            return
        if route == '/api/workflow':
            try:
                self.send_json(200, workflow.state())
            except Exception as exc:
                # 永不因未捕获异常断连：返回 500 JSON，前端可正常提示
                self.send_json(500, {'error': '工作流状态读取失败：' + str(exc)})
            return
        if route.startswith('/api/tickets/'):
            try: self.send_json(200, workflow.ticket(unquote(route.rsplit('/',1)[1])))
            except ValueError as exc: self.send_json(404, {'error':str(exc)})
            return
        if route == '/api/postloan':
            try: self.send_json(200, postloan.state(query.get('loan_id', [None])[0]))
            except ValueError as exc: self.send_json(400, {'error': str(exc)})
            return
        if route == '/api/postloan/closure-export':
            try:
                view = postloan.state(query.get('loan_id', [None])[0])
                data = postloan_export.build_closure_workbook(view)
                self.send_file(data, str(view['case']['loan_id']) + '-结清证明与还款台账.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            except ValueError as exc: self.send_json(400, {'error': str(exc)})
            except Exception as exc:
                import traceback; traceback.print_exc()
                self.send_json(500, {'error': '结清证明生成失败：' + str(exc)})
            return
        if route == '/api/postloan/receipt-evidence':
            try:
                fingerprint = query.get('hash', [''])[0]
                if len(fingerprint) != 64 or any(ch not in '0123456789abcdef' for ch in fingerprint):
                    raise ValueError('流水凭证标识无效')
                view = postloan.state(query.get('loan_id', [None])[0])
                entry = next((row for row in (view.get('case') or {}).get('bank_entries', []) if row.get('source_hash') == fingerprint), None)
                if not entry: raise ValueError('当前贷款没有该流水凭证')
                suffix = Path(entry['source_file']).suffix.lower()
                if suffix not in ('.csv', '.xlsx'): raise ValueError('流水凭证类型无效')
                directory = (workflow.DATA / 'receipt-evidence').resolve()
                file_path = (directory / (fingerprint + suffix)).resolve()
                if not file_path.is_relative_to(directory) or not file_path.is_file(): raise ValueError('流水凭证文件不存在')
                self.send_file(file_path.read_bytes(), entry['source_file'], mimetypes.guess_type(entry['source_file'])[0] or 'application/octet-stream')
            except (ValueError, OSError) as exc: self.send_json(404, {'error': str(exc)})
            return
        if route == '/api/assistant/ask' and self.command == 'GET':
            # 网关丢 POST body 时的只读兑底：GET /api/assistant/ask?q=...&route=...
            q = (query.get('q', [''])[0] or '').strip()
            cr = (query.get('route', [''])[0] or '').strip()
            try:
                self.send_json(200, assistant_runtime.answer({'question': q, 'current_route': cr}))
            except ValueError as exc:
                self.send_json(400, {'error': str(exc)})
            except Exception:
                self.send_json(500, {'error': '操作指引服务暂时不可用'})
            return
        if route == '/api/postloan/knowledge':
            try:
                import postloan_knowledge
                self.send_json(200, postloan_knowledge.state(postloan.state(query.get('loan_id', [None])[0])))
            except ValueError as exc: self.send_json(400, {'error': str(exc)})
            except Exception as exc:
                import traceback; traceback.print_exc()
                self.send_json(500, {'error': '知识库读取失败：' + str(exc)})
            return
        if route == '/api/assistant/catalog':
            try: self.send_json(200, assistant_service.catalog())
            except Exception as exc:
                import traceback; traceback.print_exc()
                self.send_json(500, {'error': '产品目录读取失败：' + str(exc)})
            return
        if route == '/assistant-assets/global-assistant.js':
            try: self.send_file((ROOT / 'global-assistant.js').read_bytes(), 'global-assistant.js', 'text/javascript; charset=utf-8', 'inline')
            except OSError: self.send_json(404, {'error': 'not found'})
            return
        if route == '/assistant-assets/global-assistant.css':
            try: self.send_file((ROOT / 'global-assistant.css').read_bytes(), 'global-assistant.css', 'text/css; charset=utf-8', 'inline')
            except OSError: self.send_json(404, {'error': 'not found'})
            return
        if route == '/assistant-assets/wa-assistant.js':
            try: self.send_file((ROOT / 'wa-assistant.js').read_bytes(), 'wa-assistant.js', 'text/javascript; charset=utf-8', 'inline')
            except OSError: self.send_json(404, {'error': 'not found'})
            return
        if route == '/api/midloan':
            self.send_json(200, midloan.state())
            return
        if route == '/api/midloan/export':
            try:
                application = midloan.state()
                if not application.get('loan'):
                    raise ValueError('尚未创建贷款，无法下载贷款及还款计划')
                data = xlsx_export.build_workbook(application, xlsx_export.preloan_context(application))
                filename = str(application['loan'].get('name') or '贷款及还款计划') + '.xlsx'
                self.send_file(data, filename, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            except (ValueError, OSError) as exc:
                self.send_json(400, {'error': str(exc)})
            return
        if route == '/api/midloan/contract-file':
            try:
                contract = midloan.state().get('contract') or {}
                filename = str((contract.get('uploaded') or {}).get('generated_path') or '')
                if not filename or Path(filename).name != filename or '\\' in filename:
                    raise ValueError('尚未生成可下载的合同')
                root = (workflow.DATA / 'midloan-contracts').resolve()
                path = (root / filename).resolve()
                if not path.is_relative_to(root) or not path.is_file():
                    raise ValueError('合同文件不存在')
                download_name = str(contract.get('name') or '合同') + path.suffix
                self.send_file(path.read_bytes(), download_name, mimetypes.guess_type(download_name)[0] or 'application/octet-stream')
            except (ValueError, OSError) as exc:
                self.send_json(404, {'error': str(exc)})
            return
        if route.startswith('/api/attachments/'):
            try:
                ident = unquote(route.rsplit('/', 1)[1])
                view = parse_qs(self.path.partition('?')[2]).get('view') == ['1']
                try:
                    path, name = workflow.attachment(ident)
                except ValueError:
                    path, name = midloan_attachment(ident)
                data = path.read_bytes()
                disposition = 'inline' if view else 'attachment'
                self.send_file(data, name, mimetypes.guess_type(name)[0] or 'application/octet-stream', disposition)
            except (ValueError, OSError) as exc:
                self.send_json(404, {'error': str(exc)})
            return
        if route == "/api/state":
            self.send_json(200, {"ok": True, "storage": STORE.mode, "state": STORE.get()})
            return
        if route == "/health":
            self.send_json(200, {"status": "ok", "version": "v5-20261012-ops2", "workflow_reopen": True, "storage": STORE.mode,
                                 "assistant_model": "configured" if platform_llm.configured() else "not-configured",
                                 "assistant_search_provider": search_adapter.provider_name()})
            return
        if route.startswith("/app/") or route in {"/", "/app"} or not candidate.is_file():
            self.serve_index(prefix, route)
            return
        self.path = route
        super().do_GET()

    def do_POST(self):
        path = split_alias(self.path.split('?',1)[0])[1]
        query = parse_qs(self.path.partition('?')[2])
        try:
            size=int(self.headers.get('Content-Length','0'))
            if size<0 or size>22*1024*1024: raise ValueError('请求过大，文件请控制在15MB以内')
            raw=self.rfile.read(size).decode('utf-8') if size else ''
            if not raw.strip() and '__payload' in query:
                # 网关丢 POST body 时的兑底：JSON 同时经 URL ?__payload= 送达
                raw=query['__payload'][0]
            body=json.loads(raw) if raw.strip() else {}
            if path.startswith('/api/demo/'):
                actor = demo_platform.user(self.headers.get('Cookie',''))
                try:
                    result = demo_platform.handle_post(path[len('/api/demo/'):], body, actor)
                    if 'session_token' in result:
                        token = result.pop('session_token')
                        self._session_cookie = 'demo_session='+token+'; HttpOnly; SameSite=Strict; Path=/'
                    self.send_json(200, result)
                except Exception as exc:
                    demo_platform.audit({'import':'数据导入','export':'数据导出','file':'上传附件','configuration':'配置修改','save':'保存条目'}.get(path.rsplit('/',1)[-1],path.rsplit('/',1)[-1]), actor, str(body.get('route',''))+':'+str(body.get('id','')), str(exc), '失败')
                    self.send_json(403 if isinstance(exc, PermissionError) else 400, {'error': str(exc)})
                return
            actions={'/api/workflow/document-category':workflow.document_category,'/api/workflow/lead':workflow.save_lead,'/api/workflow/qualify':workflow.qualify,'/api/workflow/handoff':workflow.handoff,'/api/workflow/reopen':workflow.reopen,'/api/workflow/profile':workflow.update_profile,'/api/workflow/upload':workflow.upload,'/api/workflow/review':workflow.review,'/api/workflow/select':workflow.select,'/api/workflow/submit':workflow.submit,'/api/midloan/correct-application':midloan.correct_application,'/api/midloan/contract':midloan.contract,'/api/midloan/contract-upload':midloan.contract_upload,'/api/midloan/contract-confirm':midloan.contract_confirm,'/api/midloan/opinion':midloan.opinion,'/api/midloan/opinion-confirm':midloan.opinion_confirm,'/api/midloan/disburse':midloan.disburse,'/api/midloan/intake':midloan.intake,'/api/midloan/edit':midloan.edit,'/api/midloan/score':midloan.score,'/api/midloan/preview-score':midloan.preview_score,'/api/midloan/restart-score':midloan.restart_score,'/api/midloan/decide':midloan.decide,'/api/midloan/choose-amount':midloan.choose_amount,'/api/midloan/confirm':midloan.confirm,'/api/oplog/add':operation_log.add_manual}
            if path=='/api/workflow/analyse':
                stream=workflow.analyse()
                first=next(stream) # validate before sending a successful HTTP status
                self.send_response(200)
                self.send_header('Content-Type','application/x-ndjson; charset=utf-8')
                self.send_header('Cache-Control','no-store')
                self.end_headers()
                def emit(item):
                    self.wfile.write((json.dumps(item,ensure_ascii=False)+'\n').encode()); self.wfile.flush()
                emit(first)
                try:
                    for item in stream: emit(item)
                except Exception as exc: emit({'type':'error','error':str(exc)})
                operation_log.record_page(path, body, None)
                return
            if path not in actions:
                if path.startswith('/api/postloan/'):
                    action = path.rsplit('/', 1)[1]
                    if path in ('/api/postloan/knowledge/review', '/api/postloan/knowledge/ask'):
                        try:
                            import postloan_knowledge
                            view = postloan.state(body.get('loan_id')) if isinstance(body, dict) else None
                            answer = postloan_knowledge.review(view, body) if action == 'review' else postloan_knowledge.ask(view, body)
                            if action == 'review':
                                operation_log.record_page(path, body, answer if isinstance(answer, dict) else None)
                            self.send_json(200, answer)
                        except ValueError as exc:
                            self.send_json(400, {'error': str(exc)})
                        except Exception as exc:
                            import traceback; traceback.print_exc()
                            self.send_json(500, {'error': '知识库操作失败：' + str(exc)})
                        return
                    if action not in postloan.ACTIONS:
                        self.send_json(404, {'error': '接口不存在'}); return
                    result = postloan.act(action, body)
                    operation_log.record_page(path, {**body,'operator':demo_platform.user(self.headers.get('Cookie',''))['name']}, result if isinstance(result, dict) else None)
                    self.send_json(200, result); return
                if path == '/api/assistant/ops':
                    # 新能力：进度感知 + 意图规划（只读，不出卡片副作用）
                    if not self._bridge_allowed(): return
                    try:
                        intent = assistant_ops.plan_intent(str(body.get('question') or ''), str(body.get('current_loan_id') or '').strip() or None)
                    except assistant_ops.CardError as exc:
                        self.send_json(400, {'error': str(exc)}); return
                    except Exception:
                        import traceback; traceback.print_exc()
                        self.send_json(500, {'error': '助手能力暂不可用'}); return
                    if intent is None:
                        self.send_json(404, {'error': 'no-intent'}); return
                    self.send_json(200, intent); return
                if path == '/api/assistant/execute':
                    # 代执行：须携带卡片确认；危险动作另需 ack
                    if not self._bridge_allowed(): return
                    try:
                        result = assistant_ops.execute(body.get('card_id'), body.get('values') or {}, body.get('ack') is True)
                        self.send_json(200, result)
                    except assistant_ops.CardError as exc:
                        self.send_json(400, {'error': str(exc)}); return
                    except ValueError as exc:
                        self.send_json(400, {'error': str(exc)}); return
                    except Exception:
                        import traceback; traceback.print_exc()
                        self.send_json(500, {'error': '执行失败，请稍后重试'}); return
                    return
                if path == '/api/assistant/ask':
                    try:
                        self.send_json(200, assistant_runtime.answer(body))
                    except ValueError as exc:
                        self.send_json(400, {'error': str(exc)})
                    except Exception:
                        self.send_json(500, {'error': '操作指引服务暂时不可用'})
                    return
                if path == '/api/search':
                    try:
                        self.send_json(200, search_adapter.search(body.get('query', '')))
                    except search_adapter.SearchUnavailable as exc:
                        self.send_json(503, {'error': str(exc)})
                    except search_adapter.NoResults as exc:
                        self.send_json(404, {'error': str(exc)})
                    except Exception:
                        self.send_json(500, {'error': '搜索服务暂时不可用'})
                    return
                self.send_json(404, {'error': '接口不存在'}); return
            if path == '/api/oplog/add' and not self._bridge_allowed(): return
            actor = demo_platform.user(self.headers.get('Cookie',''))
            if actor['role'] != 'admin' and not demo_platform.settings('permissions',{'user':True}).get('user'):
                raise PermissionError('普通用户业务操作权限已关闭')
            result = actions[path](body)
            if not path.startswith('/api/oplog'):  # 记录接口自身不再二次留痕
                operation_log.record_page(path, {**body,'operator':demo_platform.user(self.headers.get('Cookie',''))['name']}, result if isinstance(result, dict) else None)
            self.send_json(200, result)
        except Exception as exc:
            try:
                demo_platform.audit(path.rsplit('/',1)[-1],demo_platform.user(self.headers.get('Cookie','')),detail=str(exc),result='失败',module='业务操作')
            except Exception:
                pass
            self.send_json(403 if isinstance(exc, PermissionError) else 400, {'error':str(exc)})

    def do_PUT(self):
        clean_path = split_alias(self.path.split("?", 1)[0])[1]
        if clean_path != "/api/state":
            self.send_json(404, {"ok": False, "error": "not found"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            query = parse_qs(self.path.partition("?")[2])
            raw = self.rfile.read(length).decode("utf-8") if length > 0 else ""
            if not raw.strip() and "__payload" in query:
                raw = query["__payload"][0]
            if not raw.strip():
                raise ValueError("请求体大小无效")
            if len(raw) > 5 * 1024 * 1024:
                raise ValueError("请求体大小无效")
            value = json.loads(raw)
            if not isinstance(value, dict):
                raise ValueError("state 必须是 JSON 对象")
            actor = demo_platform.user(self.headers.get('Cookie',''))
            if actor['role'] != 'admin' and not demo_platform.settings('permissions',{'user':True}).get('user'):
                raise PermissionError('普通用户业务操作权限已关闭')
            STORE.put(value)
            self.send_json(200, {"ok": True, "storage": STORE.mode})
        except Exception as exc:
            self.send_json(400, {"ok": False, "error": str(exc)})

    def send_json(self, status: int, value: dict):
        payload = json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        if getattr(self, "_session_cookie", None):
            self.send_header("Set-Cookie", self._session_cookie)
        self.send_header("Cache-Control", "no-store")
        if self._bridge_path():  # 桥接端点允许跨域（WorkAgent 浏览器侧联调用）
            self.send_header("Access-Control-Allow-Origin", os.getenv('BRIDGE_ALLOW_ORIGIN', '*').strip() or '*')
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, fmt, *args):
        print(f"[frontend-demo] {self.address_string()} {fmt % args}")

    # ── WorkAgent 桥接：CORS + 可选共享凭证（BRIDGE_TOKEN，未配置则开放）──
    def _bridge_path(self):
        clean = split_alias(self.path.split('?', 1)[0])[1]
        return clean if clean in ('/api/assistant/ops', '/api/assistant/execute',
                                  '/api/oplog', '/api/oplog/add', '/api/wa-config') else None

    def _bridge_allowed(self) -> bool:
        token = os.getenv('BRIDGE_TOKEN', '').strip()
        if not token:
            return True
        origin = (self.headers.get('Origin') or '').strip()
        if origin:
            host = self.headers.get('Host', '')
            if urlsplit(origin).netloc == host:
                return True  # 同源浏览器调用（内置助手），无需凭证
        if self.headers.get('X-Bridge-Token', '') == token:
            return True
        self.send_json(401, {'error': '桥接凭证无效：服务端调用请携带 X-Bridge-Token 头'})
        return False

    def do_OPTIONS(self):
        if self._bridge_path():
            self.send_response(204)
            self.send_header('Access-Control-Allow-Origin', os.getenv('BRIDGE_ALLOW_ORIGIN', '*').strip() or '*')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type, X-Bridge-Token')
            self.send_header('Access-Control-Max-Age', '600')
            self.end_headers()
            return
        self.send_json(404, {'error': '接口不存在'})


def warmup():
    """启动时预热本地模型与首屏状态，避免重启后第一个请求承担 2~3 秒冷加载。"""
    demo_fit = dict(demand=.5, income_headroom=.5, repayment_headroom=.5,
                    document_coverage=.5, relative_rate=.5)
    demo_credit = dict(annual_income=180000.0, debt_ratio=.2, credit_years=6.0,
                       prior_default=0, loan_to_income=.5)
    try:
        import recommendation_model
        recommendation_model.infer(demo_fit)
        print("[warmup] product-fit 模型已预热", flush=True)
    except Exception as exc:
        print(f"[warmup] product-fit 模型未预热：{exc}", flush=True)
    try:
        import model_runtime
        model_runtime.infer(demo_credit)
        print("[warmup] hscredit 模型已预热", flush=True)
    except Exception as exc:
        print(f"[warmup] hscredit 模型未预热：{exc}", flush=True)
    try:
        workflow.state()
        print("[warmup] 工作流状态已预热", flush=True)
    except Exception as exc:
        print(f"[warmup] 工作流状态预热失败：{exc}", flush=True)


def main():
    parser = argparse.ArgumentParser(description="信贷 AI 助手纯前端演示版")
    parser.add_argument("--host", default=os.getenv("HOST", "0.0.0.0"))
    parser.add_argument("--port", type=int, default=int(os.getenv("PORT", "8096")))
    parser.add_argument("--skip-warmup", action="store_true", help="Start serving before loading the demo models")
    args = parser.parse_args()
    host = args.host
    if host in ('0.0.0.0', '::', ''):
        host = '::'  # dual-stack: 127.0.0.1 与 localhost/::1 均可访问
        DemoServer.address_family = socket.AF_INET6
    else:
        DemoServer.address_family = socket.AF_INET
    server = DemoServer((host, args.port), DemoHandler)
    print(f"Credit AI demo: http://127.0.0.1:{args.port}/app/home (storage={STORE.mode})", flush=True)
    if not args.skip_warmup:
        warmup()
    server.serve_forever()


if __name__ == "__main__":
    main()
