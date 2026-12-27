import re
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

from gallery_dl import extractor, exception

BOORU_TARGETS = {
    'G': 'https://gelbooru.com/index.php?page=post&s=list&tags=all',
    'R34': 'https://rule34.xxx/index.php?page=post&s=list&tags=all',
}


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


def check_probe_response(platform, response, **kwargs):
    if response.status_code == 202 or response.status_code >= 400:
        raise exception.HttpError(response=response)
    if response.status_code != 200:
        return
    if platform == 'BILIBILI' and response.json().get('code') == -101:
        raise exception.AuthenticationError()
    if platform in ('MISSKEY', 'PAWOO', 'SKEB') and not isinstance(response.json(), list):
        raise exception.AbortExtraction('Unexpected account response')


def has_logout_control(engine, response=None):
    if response is None:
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


def verify_weibo(engine):
    headers = {
        'Accept': 'application/json, text/plain, */*',
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': engine.root + '/',
    }
    response = engine.session.get(
        engine.root + '/ajax/config/get_config',
        headers=headers,
        allow_redirects=False,
        timeout=8,
    )
    if response.status_code in (301, 302, 303, 307, 308):
        location = (response.headers.get('location') or '').lower()
        if any(host in location for host in ('login.sina.com', 'passport.weibo.com', '/login')):
            return 'lapsed', f'http_{response.status_code}_login_redirect', response.status_code
        return 'unknown', f'http_{response.status_code}', response.status_code
    if response.status_code != 200:
        return 'unknown', f'http_{response.status_code}', response.status_code
    try:
        payload = response.json()
    except ValueError:
        return 'unknown', 'invalid_json', response.status_code
    if not isinstance(payload, dict):
        return 'unknown', 'unexpected_payload', response.status_code
    ok = payload.get('ok')
    if ok == -100:
        return 'lapsed', 'weibo_ok_-100', response.status_code
    data = payload.get('data') if isinstance(payload.get('data'), dict) else {}
    if data.get('login') is False:
        return 'lapsed', 'weibo_login_false', response.status_code
    user = data.get('user') if isinstance(data.get('user'), dict) else {}
    ids = (data.get('uid'), user.get('id'), user.get('idstr'))
    if ok == 1 and (data.get('login') is True or any(re.fullmatch('[1-9][0-9]*', str(uid)) for uid in ids)):
        return 'valid', None, response.status_code
    if ok == 1:
        timeline = engine.session.get(
            engine.root + '/ajax/feed/friendstimeline', params={'count': 1},
            headers=headers, allow_redirects=False, timeout=8)
        if timeline.status_code != 200:
            return 'unknown', 'timeline_unavailable', timeline.status_code
        feed = timeline.json()
        if isinstance(feed, dict) and feed.get('ok') == 1 and isinstance(feed.get('statuses'), list):
            return 'valid', None, timeline.status_code
    return 'unknown', 'weibo_unverified', response.status_code


def verify_deviantart(engine):
    response = engine.session.get(
        engine.root + '/settings',
        allow_redirects=False,
        timeout=8,
    )
    if response.status_code in (301, 302, 303, 307, 308):
        location = (response.headers.get('location') or '').lower()
        if any(marker in location for marker in ('/users/login', '/_sisu/', '/join')):
            return 'lapsed', f'http_{response.status_code}_login_redirect', response.status_code
        return 'unknown', f'http_{response.status_code}', response.status_code
    if response.status_code != 200:
        return 'unknown', f'http_{response.status_code}', response.status_code
    body = response.text or ''
    if 'Request blocked.' in body or 'Access to this page has been denied' in body:
        return 'unknown', 'cloudfront_blocked', response.status_code
    try:
        payload = response.json()
    except ValueError:
        payload = None
    if isinstance(payload, dict):
        logged = payload.get('isLoggedIn')
        if logged is None:
            logged = payload.get('loggedIn')
        if logged is True:
            return 'valid', None, response.status_code
        if logged is False:
            return 'lapsed', 'da_logged_out', response.status_code
        return 'unknown', 'da_unexpected_json', response.status_code
    if re.search(r'action=["\'][^"\']*(?:/_sisu/do/signin|/users/login)', body, re.I):
        return 'lapsed', 'da_login_form', response.status_code
    if re.search(r'"(?:is)?[Ll]oggedIn"\s*:\s*false\b', body):
        return 'lapsed', 'da_logged_out', response.status_code
    if re.search(r'"(?:is)?[Ll]oggedIn"\s*:\s*true\b', body) or has_logout_control(engine, response):
        return 'valid', None, response.status_code
    return 'unknown', 'da_unverified_html', response.status_code


def verify_result(query, configure, initialize):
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
        if platform in BOORU_TARGETS:
            if next(iter(engine.posts()), None) is None:
                return {'loginState': 'unknown', 'reason': 'empty_booru_probe'}
        elif platform == 'TWITTER':
            if not engine.cookies_check(engine.cookies_names):
                return {'loginState': 'lapsed', 'reason': 'missing_cookies'}
            next(engine.tweets(), None)
        elif platform == 'BLUESKY':
            engine.api.authenticate()
        elif platform == 'BILIBILI':
            if not engine.api.login_user_id():
                return {'loginState': 'unknown', 'reason': 'missing_login_user_id'}
        elif platform == 'TUMBLR':
            blog = engine.api.info('staff')
            if engine.api.api_key or 'followed' not in blog:
                return {'loginState': 'unknown', 'reason': 'anonymous_tumblr_response'}
        elif platform in ('MISSKEY', 'PAWOO', 'SKEB'):
            stream = {'MISSKEY': 'notes', 'PAWOO': 'statuses', 'SKEB': 'users'}[platform]
            item = next(getattr(engine, stream)(), None)
            if item is not None and not isinstance(item, dict):
                return {'loginState': 'unknown', 'reason': 'unexpected_item'}
        elif platform == 'WEIBO':
            state, reason, status = verify_weibo(engine)
            return {'loginState': state, **({'reason': reason} if reason else {}), 'httpStatus': status}
        elif platform == 'DEVIANTART':
            state, reason, status = verify_deviantart(engine)
            return {'loginState': state, **({'reason': reason} if reason else {}), 'httpStatus': status}
        elif not has_logout_control(engine):
            return {'loginState': 'unknown', 'reason': 'no_logout_control'}
        return {'loginState': 'valid'}
    except Exception as error:
        if rejected_credential(error):
            return {'loginState': 'lapsed', 'reason': type(error).__name__}
        status = getattr(error, 'status', None)
        response = getattr(error, 'response', None)
        retry = response.headers.get('retry-after') if status == 429 else None
        return {
            'loginState': 'unknown',
            'reason': type(error).__name__,
            **({'httpStatus': status} if status else {}),
            **({'retryAfter': retry} if retry else {}),
        }
