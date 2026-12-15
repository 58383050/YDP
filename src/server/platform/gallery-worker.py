import json
import os
import re
import sys
from urllib.parse import urlsplit

try:
    from gallery_dl import config, extractor, exception
    import requests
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
        'konachan': {},
        'sakugabooru': {},
    }
    if engine.category in options:
        return options[engine.category]
    if engine.basecategory == 'moebooru' and urlsplit(engine.root).hostname == '127.0.0.1':
        return {}
    raise ValueError('unsupported gallery site')


def configure(engine, query):
    scope = ('extractor', engine.category, engine.subcategory)
    if query.get('proxy'):
        config.set(scope, 'proxy', query['proxy'])
    config.set(scope, 'timeout', 25)
    config.set(scope, 'retries', 2)
    for key, value in image_options(engine).items():
        config.set(scope, key, value)
    auth = query.get('auth')
    if auth:
        config.set(('cache',), 'file', ':memory:')
        config.set(scope, 'cookies-select', None)
        config.set(scope, 'cookies', auth.get('cookies'))
        if 'cookies' in auth:
            engine.cookies_domain = '.' + auth['domain']
        if engine.category == 'skeb':
            config.set(scope, 'headers', {'Authorization': 'Bearer ' + auth['access-token']})
        for key in ('username', 'password', 'access-token', 'access-token-secret'):
            if key in auth:
                config.set(scope, key, auth[key])


def verify(query):
    platform = query['platform']
    auth = query['auth']
    endpoints = {
        'TWITTER': 'https://x.com/i/api/1.1/account/settings.json',
        'BLUESKY': 'https://bsky.social/xrpc/com.atproto.server.createSession',
        'MISSKEY': 'https://misskey.io/api/i',
        'PAWOO': 'https://pawoo.net/api/v1/accounts/verify_credentials',
        'TUMBLR': 'https://api.tumblr.com/v2/user/info',
        'BILIBILI': 'https://api.bilibili.com/x/web-interface/nav',
        'WEIBO': 'https://weibo.com/ajax/config/getConfig',
        'SKEB': 'https://skeb.jp/api/account',
        'ARTSTATION': 'https://www.artstation.com/users/current.json',
        'DEVIANTART': 'https://www.deviantart.com/settings/general',
        'NEWGROUNDS': 'https://www.newgrounds.com/account',
        'LOFTER': 'https://www.lofter.com/dashboard',
    }
    session = requests.Session()
    options = dict(timeout=15, allow_redirects=False)
    if query.get('proxy'):
        options['proxies'] = {'https': query['proxy']}
    if platform in ('TWITTER', 'TUMBLR'):
        url = 'https://x.com/gallery/media' if platform == 'TWITTER' else 'https://staff.tumblr.com/'
        engine = extractor.find(url)
        configure(engine, query)
        engine.initialize()
        if platform == 'TWITTER':
            session = engine.session
            options['headers'] = engine.api.headers
        else:
            session = engine.api.session
    elif platform == 'BLUESKY':
        options['json'] = dict(identifier=auth['username'], password=auth['password'])
    elif platform == 'MISSKEY':
        options['json'] = {'i': auth['access-token']}
    elif platform in ('PAWOO', 'SKEB'):
        options['headers'] = {'Authorization': 'Bearer ' + auth['access-token']}
    else:
        for name, value in auth['cookies'].items():
            session.cookies.set(name, value, domain='.' + auth['domain'], secure=True)
    with session:
        response = session.request('POST' if 'json' in options else 'GET', endpoints[platform], **options)
    if response.status_code == 401:
        return 'lapsed'
    if response.is_redirect and re.search(r'/(login|signin|sign-in)\b', response.headers['Location']):
        return 'lapsed'
    if response.status_code != 200:
        return 'unknown'
    if platform in ('NEWGROUNDS', 'DEVIANTART', 'LOFTER'):
        return 'valid' if re.search(r'/(logout|signout)\b|退出登录', response.text, re.I) else 'unknown'
    data = response.json()
    if platform == 'BILIBILI':
        if data.get('code') == -101 or data.get('data', {}).get('isLogin') is False:
            return 'lapsed'
        valid = data.get('data', {}).get('isLogin') is True
    elif platform == 'WEIBO':
        profile = data.get('data') or data
        if profile.get('login') is False or profile.get('uid') in (0, '0'):
            return 'lapsed'
        valid = profile.get('uid') or profile.get('user', {}).get('id')
    elif platform == 'TUMBLR':
        valid = data.get('response', {}).get('user', {}).get('name')
    elif platform == 'TWITTER':
        valid = data.get('screen_name')
    elif platform == 'BLUESKY':
        valid = data.get('accessJwt')
    elif platform == 'SKEB':
        valid = data.get('id') or data.get('user', {}).get('id')
    else:
        valid = data.get('id')
    return 'valid' if valid else 'unknown'


def emit(engine, query):
    configure(engine, query)
    for kind, url, metadata in engine:
        if kind == Message.Directory:
            continue
        if kind == Message.Queue and engine.category == 'bilibili' and engine.subcategory == 'user-articles':
            child = extractor.find(url)
            if child and child.category == 'bilibili' and child.subcategory == 'article':
                emit(child, query)
                continue
        if kind != Message.Url:
            raise ValueError('unresolved extractor message')
        row = json_value(metadata)
        row['file_url'] = url
        print(json.dumps(row, default=str, ensure_ascii=True))
    if engine.status:
        raise ValueError('incomplete extraction')


def collect(query):
    settings = os.getenv('R275_GALLERY_CONFIG')
    if settings:
        config.load([settings], strict=True)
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
    if isinstance(error, exception.AuthenticationError):
        return True
    if isinstance(error, exception.HttpError):
        return error.status == 401
    if isinstance(error, exception.AbortExtraction):
        return any(reason in str(error).lower() for reason in (
            'invalid or missing access token', 'could not authenticate you'))
    return False


if __name__ == '__main__':
    query = None
    try:
        query = json.load(sys.stdin)
        collect(query)
    except Exception as error:
        message = str(error)
        if query and query.get('auth') and rejected_credential(error):
            sys.exit(30)
        if '429' in message:
            sys.exit(29)
        if 'Timeout' in type(error).__name__ or 'timed out' in message:
            sys.exit(28)
        if type(error).__name__ in ('HttpError', 'ConnectionError'):
            sys.exit(27)
        sys.exit(1)
