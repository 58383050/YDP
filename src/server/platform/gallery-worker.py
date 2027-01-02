import importlib.util
import json
import os
import re
import sys
from functools import partial
from types import SimpleNamespace
from urllib.parse import urljoin, urlsplit

try:
    from gallery_dl import config, extractor, exception, formatter, text, util
    from gallery_dl.extractor.message import Message
except ModuleNotFoundError:
    sys.exit(26)


def _load_verify_module():
    spec = importlib.util.spec_from_file_location(
        'r275_gallery_verify',
        os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gallery-verify.py'),
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_verify_mod = _load_verify_module()
BOORU_TARGETS = _verify_mod.BOORU_TARGETS
rejected_credential = _verify_mod.rejected_credential


def json_value(value):
    if isinstance(value, int) and abs(value) > 9007199254740991:
        return str(value)
    if isinstance(value, dict):
        return {key: json_value(item) for key, item in value.items() if not str(key).startswith('_')}
    if isinstance(value, (list, tuple)):
        return [json_value(item) for item in value]
    return value


def image_options(engine):
    options = {
        'twitter': dict(videos=False, previews=False, retweets=False, quoted=False, cards=False, size='orig'),
        'bluesky': dict(videos=False, reposts=False, quoted=False),
        'skeb': dict(thumbnails=False, article=False),
        'misskey.io': dict(renotes=False),
        'pawoo': dict(reblogs=False, cards=False),
        'artstation': dict(videos=False, previews=False, external=False),
        'deviantart': dict(original=True, previews=False, extra=False),
        'tumblr': dict(original=True, reblogs=False, external=False, avatar=False),
        'newgrounds': {},
        'bilibili': dict(livephoto=False),
        'weibo': dict(livephoto=False, videos=False, retweets=False, likes=False),
        'lofter': {},
        'pixiv': dict(ugoira=False),
        'yandere': {},
        'danbooru': {},
        'gelbooru': dict(tags=True),
        'rule34': dict(tags=False),
        'sakugabooru': {},
    }
    if engine.category in options:
        return options[engine.category]
    if engine.basecategory == 'moebooru' and urlsplit(engine.root).hostname == '127.0.0.1':
        return {}
    raise ValueError('unsupported gallery site')


def configure(engine, query):
    scope = ('extractor', engine.category, engine.subcategory)
    config.set(scope, 'sleep-request', 0)
    config.set(scope, 'sleep-429', 0)
    config.set(scope, 'retries', 0)
    if 'proxy' in query:
        config.set(scope, 'proxy-env', False)
        config.set(scope, 'proxy', query['proxy'])
    else:
        config.set(scope, 'proxy-env', True)
        config.set(scope, 'proxy', None)
    if query.get('verify'):
        config.set(scope, 'timeout', 10)
        config.set(scope, 'retries-api', 0)
        config.set(scope, 'ratelimit', 'abort')
        config.set(scope, 'limit', 1)
    else:
        config.set(scope, 'timeout', 25)
    for key, value in image_options(engine).items():
        config.set(scope, key, value)
    auth = query.get('auth')
    if auth:
        config.set(('cache',), 'file', ':memory:')
        config.set(scope, 'cookies-select', None)
        cookies = auth.get('cookies')
        if 'cookie' in auth:
            cookies = dict(pair.strip().split('=', 1) for pair in auth['cookie'].split(';'))
        config.set(scope, 'cookies', cookies)
        if cookies:
            engine.cookies_domain = '.' + auth['domain']
        if engine.category == 'skeb':
            config.set(scope, 'headers', {'Authorization': 'Bearer ' + auth['access-token']})
        for key in ('username', 'password', 'access-token', 'access-token-secret', 'api-key', 'user-id'):
            if key in auth:
                config.set(scope, key, auth[key])
    else:
        config.set(scope, 'cookies-select', None)
        config.set(scope, 'cookies', None)
        config.set(scope, 'headers', {})


def coordinate(**message):
    print(json.dumps(message), flush=True)
    return json.loads(sys.stdin.buffer.readline())


def initialize(engine, query):
    if not query.get('platform'):
        return engine.initialize()

    def send(adapter, request, **options):
        coordinate(_requestStart=True)
        response = adapter.send(request, **options)
        print(json.dumps({'_requestStatus': response.status_code,
                          'retryAfter': response.headers.get('retry-after')}), flush=True)
        if query.get('verify'):
            _verify_mod.check_probe_response(query['platform'], response)
        elif not query.get('transport') and response.status_code in (429, 502, 503, 504):
            raise exception.HttpError(response=response)
        return response

    init_session = engine._init_session

    def init_coordinated_session():
        init_session()
        for prefix, adapter in list(engine.session.adapters.items()):
            engine.session.mount(prefix, SimpleNamespace(send=partial(send, adapter), close=adapter.close))

    engine._init_session = init_coordinated_session
    engine.initialize()


def verify_result(query):
    return _verify_mod.verify_result(query, configure, initialize)


def verify(query):
    return verify_result(query)['loginState']


def gallery_name(engine, metadata):
    values = dict(metadata, category=engine.category, subcategory=engine.subcategory)
    return [formatter.parse(part).format_map(values) for part in engine.filename_fmt.split('{blog_name}')]


def rule34_tags(engine, row, types):
    categories = {'0': 'general', '1': 'artist', '3': 'copyright', '4': 'character', '5': 'metadata'}
    grouped = {}
    for tag in row['tags'].split():
        if tag not in types:
            types[tag] = coordinate(_rule34Lookup=tag)
            if types[tag] is None:
                root = engine.request_xml(engine.root_api + '/index.php?page=dapi&s=tag&q=index', params={
                    'name': tag, 'api_key': engine.api_key, 'user_id': engine.user_id})
                if root.tag == 'error':
                    raise exception.AbortExtraction(root.text)
                types[tag] = next((categories.get(item.get('type')) for item in root if item.get('name') == tag), None)
                print(json.dumps({'_rule34Type': types[tag]}), flush=True)
        if types[tag]:
            grouped.setdefault(types[tag], []).append(tag)
    for category, tags in grouped.items():
        row['tags_' + category] = ' '.join(tags)


def raise_on_rate_limit(response, **kwargs):
    if response.status_code == 429:
        raise exception.HttpError(response=response)


# 修复 Bilibili 专栏风控（HTTP 200 正文限流）原先抛普通 AbortExtraction 被归类成 read_failed 且不触发端口冷却的问题：
# 显式附带 retry_after，让 worker_error 映射为 http_429 并由调度侧按退避时长冷却端口。
def defer_article(seconds):
    print(json.dumps({'_retryAfter': str(seconds)}), flush=True)
    error = exception.AbortExtraction('Bilibili article rate limit')
    error.retry_after = str(seconds)
    raise error


def typed_moebooru(engine):
    # One response carries both the catalog page and its category dictionary.
    engine.login()
    params = dict(tags=engine.tags, api_version=2, include_tags=1, page=1, limit=engine.per_page)
    seen = set()
    while True:
        body = engine.request_json(engine.root + '/post.json', params=params)
        posts = body['posts']
        if not posts:
            return
        types = body['tags']
        before = len(seen)
        for post in posts:
            if post['id'] in seen:
                continue
            seen.add(post['id'])
            url = urljoin(engine.root, post['file_url'])
            text.nameext_from_url(url, post)
            grouped = {}
            for tag in post['tags'].split():
                grouped.setdefault(types[tag], []).append(tag)
            for kind, names in grouped.items():
                post['tags_' + kind] = ' '.join(names)
            yield Message.Url, url, post
        if len(seen) == before:
            raise ValueError('repeated catalog page')
        if len(posts) < engine.per_page:
            return
        params['page'] += 1


def emit(engine, query):
    configure(engine, query)
    tag_types = {}
    selected = util.predicate_range(query['range']) if query.get('range') else None
    initialize(engine, query)
    engine.session.hooks['response'].append(raise_on_rate_limit)
    if engine.category == 'bilibili' and engine.subcategory == 'article':
        engine.wait = defer_article
    typed = engine.category in ('yandere', 'sakugabooru') and engine.subcategory == 'tag'
    for kind, url, metadata in (typed_moebooru(engine) if typed else engine):
        if kind == Message.Directory:
            continue
        if kind == Message.Queue and engine.category == 'bilibili' and engine.subcategory == 'user-articles':
            child = extractor.find(url)
            if child and child.category == 'bilibili' and child.subcategory == 'article':
                emit(child, query)
                continue
        if kind != Message.Url:
            raise ValueError('unresolved extractor message')
        if selected and not selected(url, metadata):
            continue
        row = json_value(metadata)
        if engine.category == 'rule34':
            rule34_tags(engine, row, tag_types)
        if engine.category in ('gelbooru', 'rule34'):
            for field in ('id', 'width', 'height', 'file_size'):
                if isinstance(row.get(field), str) and row[field].isdigit():
                    row[field] = int(row[field])
        if engine.category in ('gelbooru', 'rule34', 'pixiv') and row.get('date'):
            row['date'] = row['date'].isoformat() + 'Z'
        row['galleryName'] = gallery_name(engine, metadata)
        row['file_url'] = url
        print(json.dumps(row, default=str, ensure_ascii=True))
        if selected:
            break
    if engine.status:
        raise ValueError('incomplete extraction')


def transport_engine(query):
    target = {
        'P': 'https://www.pixiv.net/artworks/1',
        'D': 'https://danbooru.donmai.us/posts?tags=all',
        'Y': 'https://yande.re/post?tags=all',
        **BOORU_TARGETS,
    }[query['platform']]
    engine = extractor.find(target)
    configure(engine, query)
    initialize(engine, query)
    engine.session.trust_env = False
    return engine


def request_data(query, engine=None):
    if engine is None:
        engine = transport_engine(query)
    response = engine.request(query['url'], headers=query.get('headers'),
                              timeout=query['timeoutMs'] / 1000, fatal=..., interval=False,
                              retries=0)
    names = ('retry-after', 'content-type', 'cf-mitigated', 'x-account-uid', 'x-page-kind', 'x-requires-login')
    headers = {name: response.headers[name] for name in names if name in response.headers}
    result = {'status': response.status_code, 'url': response.url, 'headers': headers,
              'body': response.content}
    if query.get('includeSessionAccountUid'):
        result['sessionAccountUid'] = next((item.value for item in response.cookies
                                            if item.name == 'user_id' and re.fullmatch('[1-9][0-9]*', item.value)), None)
    return result


def write_transport(result):
    body = memoryview(result.pop('body'))
    print(json.dumps({**result, '_bodyLength': len(body)}), flush=True)
    while body:
        body = body[sys.stdout.buffer.write(body):]
    print('null')


def load_settings():
    settings = os.getenv('R275_GALLERY_CONFIG')
    if settings:
        config.load([settings], strict=True)


def worker_error(error, query):
    message = str(error)
    retry_after = None
    if query and query.get('auth') and rejected_credential(error):
        code, outcome = 30, 'auth_invalid'
    elif isinstance(error, exception.HttpError) and error.status == 429:
        code, outcome = 29, 'http_429'
        retry_after = error.response.headers.get('retry-after')
    # 与 defer_article 配合：把带 retry_after 的 AbortExtraction 归类为 http_429 而非 read_failed。
    elif isinstance(error, exception.AbortExtraction) and getattr(error, 'retry_after', None) is not None:
        code, outcome = 29, 'http_429'
        retry_after = str(error.retry_after)
    elif isinstance(error, exception.HttpError) and error.status in (401, 403, 404):
        code, outcome = 1, f'http_{error.status}'
    elif re.search(r'\b429\b', message):
        code, outcome = 29, 'http_429'
    elif 'Timeout' in type(error).__name__ or 'timed out' in message:
        code, outcome = 28, 'timeout'
    elif type(error).__name__ in ('HttpError', 'ConnectionError', 'ProxyError', 'SSLError'):
        code, outcome = 27, 'connection'
    else:
        code, outcome = 1, 'read_failed'
    print(json.dumps({'_workerError': {
        'code': code, 'status': getattr(error, 'status', 429 if outcome == 'http_429' else None), 'outcome': outcome, 'retryAfter': retry_after, 'message': type(error).__name__,
    }}), flush=True)
    print('null', flush=True)


def watch_parent(pid):
    import threading
    import time

    def monitor():
        if os.name == 'nt':
            import ctypes
            from ctypes import wintypes
            api = ctypes.WinDLL('kernel32')
            api.OpenProcess.restype = wintypes.HANDLE
            handle = api.OpenProcess(0x100000, False, pid)
            if handle:
                api.WaitForSingleObject(wintypes.HANDLE(handle), wintypes.DWORD(0xffffffff))
        else:
            while os.getppid() == pid:
                time.sleep(1)
        os._exit(1)

    threading.Thread(target=monitor, daemon=True).start()


# 复用常驻 worker 内的 transport Session 以保持 TCP/TLS keep-alive，避免每次单图/封面请求都重新经历 1.5–2.5s 冷握手；
# 每次调用前重置为初始 cookies 副本，防止跨请求串号或响应 Set-Cookie 污染后续请求。
_transport_engines = {}


def transport_engine_key(query):
    auth = query.get('auth')
    return (
        query['platform'],
        query.get('proxy'),
        json.dumps(auth, sort_keys=True) if auth else None,
    )


def get_transport_engine(query):
    key = transport_engine_key(query)
    cached = _transport_engines.get(key)
    if cached is None:
        engine = transport_engine(query)
        cached = (engine, engine.session.cookies.copy())
        _transport_engines[key] = cached
    engine, base_cookies = cached
    engine.session.cookies = base_cookies.copy()
    return engine


def run_session_query(query):
    if query.get('transport'):
        engine = get_transport_engine(query)
        write_transport(request_data(query, engine))
    else:
        collect(query)


def collect(query):
    if query.get('verify'):
        print(json.dumps(verify_result(query)))
        print('null')
        return
    engine = extractor.find(query['url'])
    if not engine:
        raise ValueError('unsupported extractor')
    emit(engine, query)
    print('null')


if __name__ == '__main__':
    if '--session' in sys.argv and len(sys.argv) > 2:
        watch_parent(int(sys.argv[2]))
    load_settings()
    for line in sys.stdin.buffer:
        query = json.loads(line)
        try:
            run_session_query(query)
        except Exception as error:
            worker_error(error, query)
        if '--session' not in sys.argv:
            break
