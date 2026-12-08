"""Replaceable public-web search providers with one stable response contract."""
from __future__ import annotations

import html
import base64
import json
import os
import re
import time
from typing import Protocol
from urllib.parse import parse_qs, urlencode, urlsplit, unquote
from urllib.request import Request, urlopen


class SearchUnavailable(RuntimeError):
    pass


class NoResults(RuntimeError):
    """搜索服务可达，但未返回可引用的相关结果（区别于服务故障）。"""


class SearchProvider(Protocol):
    name: str

    def search(self, query: str, count: int) -> list[dict]: ...


def _json_request(url: str, payload: dict, headers: dict) -> dict:
    request = Request(url, data=json.dumps(payload, ensure_ascii=False).encode('utf-8'),
                      method='POST', headers={'Content-Type': 'application/json', **headers})
    try:
        with urlopen(request, timeout=12) as response:
            raw = response.read(1024 * 1024 + 1)
        if len(raw) > 1024 * 1024:
            raise SearchUnavailable('搜索返回内容过大')
        value = json.loads(raw.decode('utf-8'))
        if not isinstance(value, dict):
            raise SearchUnavailable('搜索返回格式无效')
        return value
    except SearchUnavailable:
        raise
    except Exception as exc:
        raise SearchUnavailable('联网搜索暂不可用') from exc


def _clean_result(title: object, url: object, snippet: object) -> dict | None:
    link = str(url or '').strip()
    parsed = urlsplit(link)
    if parsed.scheme not in ('http', 'https') or not parsed.hostname:
        return None
    clean_title = str(title or '').strip()[:200]
    if not clean_title:
        return None
    return {'title': clean_title, 'url': link[:1500], 'snippet': str(snippet or '').strip()[:700]}


class TavilyProvider:
    name = 'tavily'

    def search(self, query: str, count: int) -> list[dict]:
        value = _json_request('https://api.tavily.com/search',
                              {'api_key': os.getenv('ASSISTANT_TAVILY_API_KEY', '').strip(),
                               'query': query, 'max_results': count, 'search_depth': 'basic'},
                              {})
        results = [item for row in (value.get('results') or [])[:count] if isinstance(row, dict)
                   if (item := _clean_result(row.get('title'), row.get('url'), row.get('content')))]
        if not results:
            raise NoResults('Tavily 未返回可引用结果')
        return results


class BochaProvider:
    name = 'bocha'

    def search(self, query: str, count: int) -> list[dict]:
        value = _json_request('https://api.bochaai.com/v1/web-search',
                              {'query': query, 'count': count, 'summary': True},
                              {'Authorization': 'Bearer ' + os.getenv('ASSISTANT_BOCHA_API_KEY', '').strip()})
        rows = ((value.get('data') or {}).get('webPages') or {}).get('value') or []
        results = [item for row in rows[:count] if isinstance(row, dict)
                   if (item := _clean_result(row.get('name'), row.get('url'), row.get('snippet')))]
        if not results:
            raise NoResults('博查未返回可引用结果')
        return results


def _plain(fragment: str) -> str:
    return html.unescape(re.sub(r'<[^>]+>', ' ', fragment)).replace('\xa0', ' ').strip()


def _bing_destination(url: str) -> str:
    parsed = urlsplit(url)
    if parsed.hostname not in ('bing.com', 'www.bing.com') or not parsed.path.startswith('/ck/'):
        return url
    encoded = parse_qs(parsed.query).get('u', [''])[0]
    if not encoded.startswith('a1'):
        return url
    try:
        direct = base64.urlsafe_b64decode(encoded[2:] + '===').decode('utf-8')
        return direct if urlsplit(direct).scheme in ('http', 'https') else url
    except (ValueError, UnicodeError):
        return url


def _relevant(query: str, title: str, snippet: str) -> bool:
    haystack = (title + ' ' + snippet).lower()
    ascii_words = [word for word in re.findall(r'[a-z0-9]{4,}', query.lower())
                   if word not in ('official', 'latest', 'documentation', 'public', 'search')]
    if ascii_words:
        return any(word in haystack for word in ascii_words)
    han = ''.join(re.findall(r'[\u4e00-\u9fff]+', query))
    if len(han) < 2:
        return bool(haystack.strip())
    # 与查询的二元组重合度达标才视为相关（对长中文查询更稳）。
    pairs = {han[i:i + 2] for i in range(max(0, len(han) - 1))}
    needed = min(max(2, len(pairs) // 3), len(pairs))
    return bool(pairs and sum(pair in haystack for pair in pairs) >= needed)


def _fetch(url: str, timeout: int = 12) -> str:
    request = Request(url, headers={'User-Agent': 'Mozilla/5.0 CreditDemoHelp/1.0',
                                    'Accept': 'text/html'}, method='GET')
    try:
        with urlopen(request, timeout=timeout) as response:
            raw = response.read(1024 * 1024 + 1)
        if len(raw) > 1024 * 1024:
            raise SearchUnavailable('搜索页面过大')
        return raw.decode('utf-8', errors='replace')
    except SearchUnavailable:
        raise
    except Exception as exc:
        raise SearchUnavailable('搜索页面暂不可用') from exc


class SogouProvider:
    """360 搜索（so.com）网页解析，无 Key 兒底；data-mdurl 属性含明文真实 URL。"""
    name = 'so_360'

    def search(self, query: str, count: int) -> list[dict]:
        body = _fetch('https://www.so.com/s?' + urlencode({'q': query}))
        results = []
        for block in re.findall(r'<li\b[^>]*class="[^"]*res-list[^"]*"[^>]*>(.*?)</li>', body, flags=re.I | re.S):
            anchor = re.search(r'<a\b[^>]*href="[^"]*"[^>]*data-mdurl="([^"]+)"[^>]*>(.*?)</a>', block, flags=re.I | re.S)
            if not anchor:
                continue
            desc = re.search(r'<p\b[^>]*class="[^"]*res-desc[^"]*"[^>]*>(.*?)</p>', block, flags=re.I | re.S)
            snippet = _plain(desc.group(1)) if desc else ''
            snippet = re.sub(r'^[\d\u5e74\u6708\u65e5\s\-&;a-z]+?-\s*', '', snippet)
            item = _clean_result(_plain(anchor.group(2)), html.unescape(anchor.group(1)), snippet)
            if item and _relevant(query, item['title'], item['snippet']):
                results.append(item)
            if len(results) >= count:
                break
        if not results:
            raise NoResults('360 搜索未返回可引用结果')
        return results


class BingHtmlProvider:
    """Keyless demo fallback. Bing's web HTML is not an API and may change."""
    name = 'bing_html'

    def search(self, query: str, count: int) -> list[dict]:
        results = self._try_bing(query, count)
        if results:
            return results
        fallback = self._try_ddg(query, count)
        if fallback:
            return fallback
        raise NoResults('搜索引擎未返回可解析的相关结果')

    def _try_bing(self, query: str, count: int) -> list[dict]:
        try:
            body = _fetch('https://www.bing.com/search?' + urlencode({'q': query, 'count': count}))
        except SearchUnavailable:
            return []
        results = []
        for block in re.findall(r'<li\b[^>]*class=["\'][^"\']*\bb_algo\b[^"\']*["\'][^>]*>.*?</li>',
                                body, flags=re.I | re.S):
            heading = re.search(r'<h2\b[^>]*>.*?<a\b[^>]*href=["\']([^"\']+)["\'][^>]*>(.*?)</a>',
                                block, flags=re.I | re.S)
            if not heading:
                continue
            paragraph = re.search(r'<p\b[^>]*>(.*?)</p>', block, flags=re.I | re.S)
            item = _clean_result(_plain(heading.group(2)),
                                 _bing_destination(html.unescape(heading.group(1))),
                                 _plain(paragraph.group(1)) if paragraph else '')
            if item and _relevant(query, item['title'], item['snippet']):
                results.append(item)
            if len(results) >= count:
                break
        return results

    def _try_ddg(self, query: str, count: int) -> list[dict]:
        """DuckDuckGo HTML 端点（无 Key 兜底）；失败返回空列表，由上层决定语义。"""
        try:
            body = _fetch('https://html.duckduckgo.com/html/?' + urlencode({'q': query}))
        except SearchUnavailable:
            return []
        results = []
        for match in re.finditer(r'<a\b[^>]*class=["\'][^"\']*result__a[^"\']*["\'][^>]*href=["\']([^"\']+)["\'][^>]*>(.*?)</a>',
                                 body, flags=re.I | re.S):
            link = html.unescape(match.group(1))
            # DDG 的跳转链接形如 //duckduckgo.com/l/?uddg=<encoded>&rut=...
            if 'duckduckgo.com/l/' in link:
                target = parse_qs(urlsplit(link if link.startswith('http') else 'https:' + link).query).get('uddg', [''])[0]
                link = unquote(target) if target else link
            snippet = ''
            tail = body[match.end():]
            sn = re.search(r'class=["\'][^"\']*result__snippet[^"\']*["\'][^>]*>(.*?)</a>', tail, flags=re.I | re.S)
            if sn:
                snippet = _plain(sn.group(1))
            item = _clean_result(_plain(match.group(2)), link, snippet)
            if item and _relevant(query, item['title'], item['snippet']):
                results.append(item)
            if len(results) >= count:
                break
        return results


PROVIDERS: dict[str, type[SearchProvider]] = {
    'bing_html': BingHtmlProvider, 'bocha': BochaProvider, 'tavily': TavilyProvider,
    'so_360': SogouProvider,
}

# 默认回退链：主源失败时依次尝试（都无 Key 可用；bocha/tavily 配了 Key 可置前）
FALLBACK_CHAIN = {
    'bing_html': ['so_360'],
    'so_360': ['bing_html'],
    'bocha': ['bing_html', 'so_360'],
    'tavily': ['bing_html', 'so_360'],
}

_CACHE: dict[str, tuple[float, dict]] = {}
_CACHE_TTL = 300  # 秒
_CACHE_MAX = 64


def provider_name() -> str:
    return os.getenv('ASSISTANT_SEARCH_PROVIDER', 'bing_html').strip().lower()


def _refine_query(query: str) -> str:
    """去掉口语化指令词（如「帮我联网查一下」），保留核心问题以提升搜索质量。"""
    q = query
    # 句中/句首的「(帮我)(联网)查一下X」→ 提取 X
    m = re.match(r'^[\s]*(?:帮我|麻烦|请)?(?:联网|上网|网上|在线)?(?:帮我)?(?:搜索|查查|查一下|查下|查询|搜下|看看|查一查)[吧呀啊哦]?[，,：:\s]*(.+)$', q)
    if m and m.group(1).strip():
        q = m.group(1).strip()
    # 句尾的「X，帮我联网查一下」→ 保留 X
    q = re.sub(r'[，,。！!？?\s]*(帮我|麻烦)?(联网|上网|网上|在线)?(?:搜索|查查|查一下|查下|查询|搜下|看看|查一查)[吧呀啊哦]?[！!。？?，,\s]*$', '', q).strip('，,。！!？? ')
    return q or query


def safe_public_query(query: str) -> bool:
    """Prevent obvious customer/loan data from reaching public search services."""
    if not 1 <= len(query) <= 180 or re.search(r'\d{6,}|@|\b[A-Z]{3,}-\d', query, re.I):
        return False
    private_terms = ('身份证', '手机号', '银行卡', '客户姓名', '工单号', '合同原文',
                     '银行流水', '我的贷款', '本笔贷款', '陈晨')
    if any(term in query for term in private_terms):return False
    # Known local customer identities must never become search terms.
    try:
        import workflow
        with workflow.db() as con:
            rows=con.execute("SELECT kind,payload FROM records WHERE kind IN ('legacy','case','midloan','postloan')").fetchall()
        names=set()
        for kind,payload in rows:
            d=json.loads(payload)
            if kind=='legacy':
                for key in ('cases','leads','applications','loans'):
                    for item in d.get(key,[]):
                        for field in ('customer_name','applicant','lead_name'):
                            if item.get(field):names.add(str(item[field]))
            else:
                profile=d.get('profile') or {}
                for name in (d.get('customer'),profile.get('customer_name')):
                    if name:names.add(str(name))
        if any(len(name)>=2 and name in query for name in names):return False
    except Exception:
        return False
    return True


def search(query: str) -> dict:
    import assistant_guard
    if not assistant_guard.allowed(query):
        raise ValueError('搜索仅支持本系统业务范围内的公开问题')
    query = str(query or '').strip()
    if not safe_public_query(query):
        raise ValueError('搜索问题包含可能的客户信息，或长度超出限制；请改用公开且不含个人资料的提问')
    refined = _refine_query(query)
    refined = refined if safe_public_query(refined) else query
    key = provider_name() + '|' + refined
    now = time.monotonic()
    hit = _CACHE.get(key)
    if hit and now - hit[0] < _CACHE_TTL:
        cached = dict(hit[1])
        cached['cached'] = True
        return cached
    name = provider_name()
    if name not in PROVIDERS:
        raise SearchUnavailable('未配置可用的搜索来源')
    try:
        count = max(1, min(5, int(os.getenv('ASSISTANT_SEARCH_MAX_RESULTS', '5'))))
    except ValueError:
        count = 5
    start = time.monotonic()
    chain = [name] + [p for p in FALLBACK_CHAIN.get(name, []) if p != name]
    last_error: Exception | None = None
    for source in chain:
        provider_cls = PROVIDERS.get(source)
        if not provider_cls:
            continue
        for attempt, target in enumerate((refined, query) if refined != query else (query,)):
            try:
                results = provider_cls().search(target, count)
            except NoResults as exc:
                last_error = exc
                continue
            except SearchUnavailable as exc:
                last_error = exc
                break  # 该源不可达，换下一个源
            payload = {'provider': source, 'results': results,
                       'took_ms': int((time.monotonic() - start) * 1000)}
            if source != name:
                payload['fallback_from'] = name
            if len(_CACHE) >= _CACHE_MAX:
                for stale in [k for k, (t, _) in _CACHE.items() if now - t >= _CACHE_TTL]:
                    _CACHE.pop(stale, None)
                while len(_CACHE) >= _CACHE_MAX:
                    _CACHE.pop(next(iter(_CACHE)))
            _CACHE[key] = (now, payload)
            return dict(payload)
    if isinstance(last_error, NoResults):
        raise last_error
    raise last_error or SearchUnavailable('联网搜索暂不可用')
