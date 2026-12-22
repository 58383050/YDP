import json
import os
import re
import sys
from functools import partial
from types import SimpleNamespace
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

try:
    from gallery_dl import config, extractor, exception, formatter, text, util
    from gallery_dl.extractor.message import Message
except ModuleNotFoundError:
    sys.exit(26)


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
    timing = {'sleep-request': 0, 'sleep-429': 60.0}
    if engine.category == 'twitter':
        timing['sleep-429'] = 'exp:2:0:300=30'
    elif engine.category == 'pixiv':
        timing['sleep-429'] = 0
    for key, value in timing.items():
        config.set(scope, key, value)
    if 'proxy' in query:
        config.set(scope, 'proxy-env', False)
        config.set(scope, 'proxy', query['proxy'])
    else:
        config.set(scope, 'proxy-env', True)
        config.set(scope, 'proxy', None)
    if query.get('verify'):
        config.set(scope, 'timeout', 15)
        config.set(scope, 'retries', 0)
        config.set(scope, 'retries-api', 0)
        config.set(scope, 'ratelimit', 'abort')
        config.set(scope, 'limit', 1)
    else:
        config.set(scope, 'timeout', 25)
        config.set(scope, 'retries', 0 if engine.category == 'pixiv' else 2)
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
        return response

    init_session = engine._init_session

    def init_coordinated_session():
        init_session()
        for prefix, adapter in list(engine.session.adapters.items()):
            engine.session.mount(prefix, SimpleNamespace(send=partial(send, adapter), close=adapter.close))

    engine._init_session = init_coordinated_session
    engine.initialize()


def check_probe_response(platform, response, **kwargs):
    if response.status_code in (401, 403, 429) or response.status_code >= 500:
        raise exception.HttpError(response=response)
    if response.status_code != 200:
        return
    if platform == 'BILIBILI' and response.json().get('code') == -101:
        raise exception.AuthenticationError()
    if platform in ('MISSKEY', 'PAWOO', 'SKEB') and not isinstance(response.json(), list):
        raise exception.AbortExtraction('Unexpected account response')


def has_logout_control(engine):
    response = engine.request(engine.root + '/', allow_redirects=False)
    if response.status_code != 200:
        return False
    origin = urlsplit(engine.root)
    controls = []

    def read_control(tag, attributes):
        if tag in ('a', 'form'):
            url = dict(attributes).get('href' if tag == 'a' else 'action')
            if url:
                target = urlsplit(urljoin(engine.root, url))
                if target.scheme == origin.scheme and target.netloc == origin.netloc:
                    controls.append(target.path)

    parser = HTMLParser()
    parser.handle_starttag = read_control
    parser.feed(response.text)
    parser.close()
    return any(re.search(r'/(?:log[-_]?out|sign[-_]?out)/?$', path, re.I) for path in controls)


BOORU_TARGETS = {
    'G': 'https://gelbooru.com/index.php?page=post&s=list&tags=all',
    'R34': 'https://rule34.xxx/index.php?page=post&s=list&tags=all',
}


def verify(query):
    platform = query['platform']
    targets = {
        **BOORU_TARGETS,
        'TWITTER': 'https://x.com/i/bookmarks',
        'BLUESKY': 'https://bsky.app/profile/artist.test/media',
        'MISSKEY': 'https://misskey.io/my/favorites',
        'PAWOO': 'https://pawoo.net/bookmarks',
        'TUMBLR': 'https://staff.tumblr.com/',
        'BILIBILI': 'https://space.bilibili.com/1/dynamic',
        'SKEB': 'https://skeb.jp/following_users',
        'WEIBO': 'https://weibo.com/u/1',
        'ARTSTATION': 'https://www.artstation.com/artist',
        'DEVIANTART': 'https://www.deviantart.com/artist/gallery/all',
        'NEWGROUNDS': 'https://artist.newgrounds.com/art',
        'LOFTER': 'https://artist.lofter.com/',
    }
    engine = extractor.find(targets[platform])
    configure(engine, query)
    try:
        initialize(engine, query)
        engine.session.hooks['response'].append(partial(check_probe_response, platform))
        if platform in BOORU_TARGETS:
            if next(iter(engine.posts()), None) is None:
                return 'unknown'
        elif platform == 'TWITTER':
            if not engine.cookies_check(engine.cookies_names):
                return 'lapsed'
            next(engine.tweets(), None)
        elif platform == 'BLUESKY':
            engine.api.authenticate()
        elif platform == 'BILIBILI':
            if not engine.api.login_user_id():
                return 'unknown'
        elif platform == 'TUMBLR':
            blog = engine.api.info('staff')
            if engine.api.api_key or 'followed' not in blog:
                return 'unknown'
        elif platform in ('MISSKEY', 'PAWOO', 'SKEB'):
            stream = {'MISSKEY': 'notes', 'PAWOO': 'statuses', 'SKEB': 'users'}[platform]
            item = next(getattr(engine, stream)(), None)
            if item is not None and not isinstance(item, dict):
                return 'unknown'
        elif not has_logout_control(engine):
            return 'unknown'
        return 'valid'
    except (exception.GalleryDLException, ValueError) as error:
        return 'lapsed' if rejected_credential(error) else 'unknown'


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


def defer_article(seconds):
    print(json.dumps({'_retryAfter': str(seconds)}), flush=True)
    raise exception.AbortExtraction('Bilibili article rate limit')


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
    elif '429' in message:
        code, outcome = 29, 'http_429'
    elif 'Timeout' in type(error).__name__ or 'timed out' in message:
        code, outcome = 28, 'timeout'
    elif type(error).__name__ in ('HttpError', 'ConnectionError'):
        code, outcome = 27, 'connection'
    else:
        code, outcome = 1, 'read_failed'
    print(json.dumps({'_workerError': {
        'code': code, 'outcome': outcome, 'retryAfter': retry_after, 'message': message[:400],
    }}), flush=True)
    print('null', flush=True)


def run_session_query(query):
    if query.get('transport'):
        engine = transport_engine(query)
        engine.session.cookies = engine.session.cookies.copy()
        write_transport(request_data(query, engine))
    else:
        collect(query)


def collect(query):
    if query.get('verify'):
        print(json.dumps({'loginState': verify(query)}))
        print('null')
        return
    engine = extractor.find(query['url'])
    if not engine:
        raise ValueError('unsupported extractor')
    emit(engine, query)
    print('null')


def rejected_credential(error):
    if isinstance(error, (exception.AuthRequired, exception.AbortExtraction)) and 'missing authentication' in str(error).lower():
        return True
    if isinstance(error, exception.AuthRequired):
        error = error.__context__
    if isinstance(error, exception.AuthenticationError):
        return True
    if isinstance(error, exception.HttpError):
        return error.status == 401
    if isinstance(error, exception.AbortExtraction):
        return any(reason in str(error).lower() for reason in (
            'invalid api key', 'invalid user id', 'invalid or missing access token', 'could not authenticate you'))
    return False


if __name__ == '__main__':
    query = None
    try:
        load_settings()
        if '--session' in sys.argv:
            for line in sys.stdin.buffer:
                query = json.loads(line)
                try:
                    run_session_query(query)
                except Exception as error:
                    worker_error(error, query)
        else:
            query = json.loads(sys.stdin.buffer.readline())
            collect(query)
    except Exception as error:
        message = str(error)
        if query and query.get('auth') and rejected_credential(error):
            sys.exit(30)
        if isinstance(error, exception.HttpError) and error.status == 429:
            print(json.dumps({'_retryAfter': error.response.headers.get('retry-after')}))
            sys.exit(29)
        if '429' in message:
            sys.exit(29)
        if 'Timeout' in type(error).__name__ or 'timed out' in message:
            sys.exit(28)
        if type(error).__name__ in ('HttpError', 'ConnectionError'):
            sys.exit(27)
        sys.exit(1)
