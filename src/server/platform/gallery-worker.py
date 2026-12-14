import json
import os
import sys

try:
    from gallery_dl import config, extractor
    from gallery_dl.extractor.message import Message
except ModuleNotFoundError:
    sys.exit(26)


def collect(query):
    settings = os.getenv('R275_GALLERY_CONFIG')
    if settings:
        config.load([settings], strict=True)
    engine = extractor.find(query['url'])
    if not engine:
        raise ValueError('unsupported extractor')
    scope = ('extractor', engine.category, engine.subcategory)
    if query.get('proxy'):
        config.set(scope, 'proxy', query['proxy'])
    config.set(scope, 'timeout', 25)
    config.set(scope, 'retries', 2)
    config.set(scope, 'ugoira', False)
    for kind, url, metadata in engine:
        if kind == Message.Directory:
            continue
        if kind != Message.Url:
            raise ValueError('unresolved extractor message')
        row = {key: value for key, value in metadata.items() if not key.startswith('_')}
        row['file_url'] = url
        print(json.dumps(row, default=str, ensure_ascii=True))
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
