import json
import os
import sys
from urllib.parse import urlsplit

try:
    from gallery_dl import config, extractor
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


def emit(engine, query):
    scope = ('extractor', engine.category, engine.subcategory)
    if query.get('proxy'):
        config.set(scope, 'proxy', query['proxy'])
    config.set(scope, 'timeout', 25)
    config.set(scope, 'retries', 2)
    for key, value in image_options(engine).items():
        config.set(scope, key, value)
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
    engine = extractor.find(query['url'])
    if not engine:
        raise ValueError('unsupported extractor')
    emit(engine, query)
    print('null')


if __name__ == '__main__':
    try:
        collect(json.load(sys.stdin))
    except Exception as error:
        message = str(error)
        if '429' in message:
            sys.exit(29)
        if 'Timeout' in type(error).__name__ or 'timed out' in message:
            sys.exit(28)
        if type(error).__name__ in ('HttpError', 'ConnectionError'):
            sys.exit(27)
        sys.exit(1)
