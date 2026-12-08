"""Read-only product catalog. A configured platform endpoint takes precedence."""
from __future__ import annotations

import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen


BASE = Path(__file__).resolve().parent
SNAPSHOT = BASE / 'data' / 'products.json'


class CatalogUnavailable(RuntimeError):
    pass


def _validate(value: object) -> list[dict]:
    if not isinstance(value, dict) or not isinstance(value.get('products'), list):
        raise CatalogUnavailable('产品目录格式无效')
    products = value['products']
    if not products or len(products) > 200:
        raise CatalogUnavailable('产品目录为空或超出范围')
    codes = set()
    cleaned = []
    for row in products:
        if not isinstance(row, dict):
            raise CatalogUnavailable('产品目录记录格式无效')
        try:
            product = {
                'code': str(row['code']).strip(),
                'name': str(row['name']).strip(),
                'customer_type': str(row['customer_type']).strip(),
                'purposes': [str(x).strip() for x in row['purposes']],
                'min_amount': int(row['min_amount']),
                'max_amount': int(row['max_amount']),
                'min_months': int(row['min_months']),
                'max_months': int(row['max_months']),
            }
        except (KeyError, TypeError, ValueError) as exc:
            raise CatalogUnavailable('产品目录缺少必要字段') from exc
        if (not product['code'] or not product['name'] or not product['customer_type']
                or not product['purposes'] or product['code'] in codes
                or product['min_amount'] < 0 or product['min_amount'] > product['max_amount']
                or product['min_months'] < 1 or product['min_months'] > product['max_months']):
            raise CatalogUnavailable('产品目录字段不合法')
        codes.add(product['code'])
        cleaned.append(product)
    return cleaned


def get_catalog() -> tuple[list[dict], str]:
    endpoint = os.getenv('ASSISTANT_CATALOG_URL', '').strip()
    if endpoint:
        parsed = urlsplit(endpoint)
        if parsed.scheme not in ('http', 'https') or not parsed.hostname:
            raise CatalogUnavailable('产品目录地址无效')
        headers = {'Accept': 'application/json'}
        token = os.getenv('ASSISTANT_CATALOG_TOKEN', '').strip()
        if token:
            headers['Authorization'] = f'Bearer {token}'
        request = Request(endpoint, headers=headers, method='GET')
        try:
            with urlopen(request, timeout=5) as response:
                body = response.read(1024 * 1024 + 1)
            if len(body) > 1024 * 1024:
                raise CatalogUnavailable('产品目录返回内容过大')
            return _validate(json.loads(body.decode('utf-8'))), '平台实时产品目录'
        except CatalogUnavailable:
            raise
        except Exception as exc:
            raise CatalogUnavailable('暂时无法读取平台产品目录') from exc
    try:
        return _validate(json.loads(SNAPSHOT.read_text(encoding='utf-8'))), '随包产品配置快照'
    except CatalogUnavailable:
        raise
    except Exception as exc:
        raise CatalogUnavailable('暂时无法读取随包产品配置') from exc
