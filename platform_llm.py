"""Company GLM chat-completions adapter. Secrets never enter browser responses."""
from __future__ import annotations

import json
import os
import threading
import time
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen


class ModelUnavailable(RuntimeError):
    pass


_cached_source: tuple[str, float, str] | None = None
_source_lock = threading.Lock()


def configured() -> bool:
    return bool(os.getenv('UserLongLivedToken', '').strip() and
                (os.getenv('ASSISTANT_SOURCE_ID', '').strip() or
                 os.getenv('ASSISTANT_PROJECT_ID', '').strip()))


def _gateway() -> str:
    base = os.getenv('ASSISTANT_PLATFORM_BASE_URL',
                     'http://istio-ingressgateway.llm-system').rstrip('/')
    parsed = urlsplit(base)
    if parsed.scheme not in ('http', 'https') or not parsed.netloc or parsed.username:
        raise ModelUnavailable('平台模型网关地址无效')
    return base


def _token() -> str:
    token = os.getenv('UserLongLivedToken', '').strip()
    if not token or '\n' in token or '\r' in token:
        raise ModelUnavailable('平台模型令牌未配置')
    return token


def _read_json(request: Request, *, limit=1024 * 1024) -> dict:
    try:
        with urlopen(request, timeout=15) as response:
            raw = response.read(limit + 1)
        if len(raw) > limit:
            raise ModelUnavailable('平台接口返回内容过大')
        value = json.loads(raw.decode('utf-8'))
        if not isinstance(value, dict):
            raise ModelUnavailable('平台接口返回格式无效')
        return value
    except ModelUnavailable:
        raise
    except Exception as exc:
        # Do not surface request URLs or authentication headers.
        raise ModelUnavailable('平台模型接口暂不可用') from exc


def _source_candidates(node: object) -> list[tuple[str, str]]:
    """Walk known wrapper shapes; require an unambiguous model match."""
    candidates: list[tuple[str, str]] = []
    if isinstance(node, list):
        for item in node:
            candidates.extend(_source_candidates(item))
    elif isinstance(node, dict):
        source = next((str(node[key]).strip() for key in
                       ('source_id', 'sourceId', 'sourceID', 'llm_source_id')
                       if node.get(key) is not None and str(node[key]).strip()), '')
        if source:
            name = ' '.join(str(node.get(key) or '') for key in
                            ('model', 'model_name', 'modelName', 'name', 'llm_name'))
            candidates.append((source, name))
        for key in ('data', 'results', 'list', 'items', 'models', 'sources', 'records'):
            if key in node:
                candidates.extend(_source_candidates(node[key]))
    return candidates


def discover_source_id() -> str:
    override = os.getenv('ASSISTANT_SOURCE_ID', '').strip()
    if override:
        if '/' in override or '?' in override:
            raise ModelUnavailable('SOURCE_ID 格式无效')
        return override
    project_id = os.getenv('ASSISTANT_PROJECT_ID', '').strip()
    if not project_id:
        raise ModelUnavailable('缺少平台项目 ID')
    global _cached_source
    with _source_lock:
        if _cached_source and _cached_source[2] == project_id and _cached_source[1] > time.time():
            return _cached_source[0]
        base = os.getenv('ASSISTANT_PROJECTS_LLM_URL', '').strip() or (
            _gateway() + '/gateway/applet/api/v1/global-llm/projects-llm')
        parsed = urlsplit(base)
        if parsed.scheme not in ('http', 'https') or not parsed.netloc:
            raise ModelUnavailable('模型来源查询地址无效')
        separator = '&' if parsed.query else '?'
        url = base + separator + urlencode({'project_id': project_id})
        response = _read_json(Request(url, headers={'Authorization': _token(),
                                                    'Accept': 'application/json'}, method='GET'))
        candidates = _source_candidates(response)
        wanted = os.getenv('ASSISTANT_MODEL_NAME', 'GLM-5.2').lower()
        matches = {sid for sid, name in candidates if wanted in name.lower()}
        all_ids = {sid for sid, _ in candidates}
        if len(matches) == 1:
            source_id = next(iter(matches))
        elif len(matches) == 0 and len(all_ids) == 1:
            source_id = next(iter(all_ids))
        else:
            raise ModelUnavailable('无法从项目模型列表唯一确定 SOURCE_ID；请核对响应结构或配置 ASSISTANT_SOURCE_ID')
        if '/' in source_id or '?' in source_id:
            raise ModelUnavailable('平台返回的 SOURCE_ID 无效')
        _cached_source = (source_id, time.time() + 600, project_id)
        return source_id


def _extract_text(payload: dict) -> str:
    try:
        content = payload['choices'][0]['message']['content']
    except (KeyError, IndexError, TypeError) as exc:
        raise ModelUnavailable('模型未返回可展示的答案') from exc
    if isinstance(content, list):
        content = ''.join(str(part.get('text') or '') for part in content if isinstance(part, dict))
    if not isinstance(content, str) or not content.strip():
        raise ModelUnavailable('模型未返回可展示的答案')
    return content.strip()[:4000]


def _read_sse(response) -> str:
    chunks: list[str] = []
    size = 0
    for raw_line in response:
        if len(raw_line) > 256 * 1024:
            raise ModelUnavailable('模型流式片段过大')
        line = raw_line.decode('utf-8', errors='replace').strip()
        if not line.startswith('data:'):
            continue  # Includes the gateway's custom id: line.
        data = line[5:].strip()
        if data == '[DONE]':
            break
        try:
            delta = json.loads(data)['choices'][0].get('delta') or {}
        except (ValueError, KeyError, IndexError, TypeError):
            continue
        # reasoning_content is internal model reasoning, never shown or logged.
        content = delta.get('content')
        if isinstance(content, str):
            size += len(content)
            if size > 4000:
                raise ModelUnavailable('模型答案超出长度限制')
            chunks.append(content)
    answer = ''.join(chunks).strip()
    if not answer:
        raise ModelUnavailable('模型未返回可展示的答案')
    return answer


def complete(messages: list[dict]) -> str:
    import demo_platform
    demo_platform.audit('模型调用', detail='发起平台模型请求，不记录提示词或客户数据', module='使用助手')
    source_id = discover_source_id()
    endpoint = (os.getenv('ASSISTANT_CHAT_URL_TEMPLATE', '').strip() or
                _gateway() + '/remote/llmops/{source_id}/v1/chat/completions')
    if endpoint.count('{source_id}') != 1:
        raise ModelUnavailable('模型请求地址模板无效')
    url = endpoint.replace('{source_id}', source_id)
    parsed = urlsplit(url)
    if parsed.scheme not in ('http', 'https') or not parsed.netloc:
        raise ModelUnavailable('模型请求地址无效')
    use_stream = os.getenv('ASSISTANT_MODEL_STREAM', '1') != '0'
    body = json.dumps({'model': os.getenv('ASSISTANT_MODEL_NAME', 'GLM-5.2'),
                       'messages': messages, 'stream': use_stream},
                      ensure_ascii=False).encode('utf-8')
    request = Request(url, data=body, method='POST', headers={
        'Authorization': _token(),  # Platform requires the raw token, no Bearer prefix.
        'Content-Type': 'application/json', 'Accept': 'text/event-stream' if use_stream else 'application/json',
    })
    try:
        with urlopen(request, timeout=45) as response:
            if use_stream:
                return _read_sse(response)
            raw = response.read(1024 * 1024 + 1)
        if len(raw) > 1024 * 1024:
            raise ModelUnavailable('模型返回内容过大')
        return _extract_text(json.loads(raw.decode('utf-8')))
    except ModelUnavailable:
        raise
    except Exception as exc:
        raise ModelUnavailable('平台模型调用失败') from exc
