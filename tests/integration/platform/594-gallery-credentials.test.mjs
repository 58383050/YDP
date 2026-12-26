import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('212 direct sessions ignore gallery configuration and HTTPS_PROXY', () => {
  const script = `
import runpy, os
from gallery_dl import extractor, config
worker = runpy.run_path('src/server/platform/gallery-worker.py')
os.environ['HTTPS_PROXY'] = 'http://127.0.0.1:7897'
config.set(('extractor',), 'proxy', os.environ['HTTPS_PROXY'])
for url in ['https://space.bilibili.com/1/dynamic', 'https://weibo.com/u/1', 'https://artist.lofter.com/']:
    engine = extractor.find(url)
    worker['configure'](engine, {'proxy': None})
    engine._init_session()
    assert not engine.session.trust_env and not engine.config('proxy') and not engine.session.proxies`;
  const result = spawnSync(process.env.R275_PYTHON || 'python', ['-B', '-c', script], { encoding:'utf8', windowsHide:true });
  assert.equal(result.status, 0, result.stderr);
});

test('594 worker injects cookies and native tokens into real extractors', () => {
  const script = `
import runpy
from gallery_dl import extractor
from unittest.mock import patch
worker = runpy.run_path('src/server/platform/gallery-worker.py')
for url, auth in [('https://x.com/artist/media', {'cookies':{'auth_token':'secret'},'domain':'x.com'}),
                  ('https://pawoo.net/@artist', {'access-token':'bearer'})]:
    engine = extractor.find(url)
    with patch.object(type(engine), 'items', return_value=iter([])), patch.object(type(engine), '_init', return_value=None):
        worker['emit'](engine, {'auth':auth})
        if 'cookies' in auth:
            assert engine.cookies.get('auth_token', domain='.x.com') == 'secret'
        else:
            assert engine.config('access-token') == 'bearer'
skeb = extractor.find('https://skeb.jp/@artist/works')
worker['configure'](skeb, {'auth':{'access-token':'skeb-example'}})
skeb.initialize()
assert skeb.session.headers['Authorization'] == 'Bearer skeb-example'
assert 'Authorization' not in skeb.headers
from gallery_dl import exception
from requests import Response
response = Response()
response.status_code = 401
assert worker['rejected_credential'](exception.HttpError('denied', response))
assert worker['rejected_credential'](exception.AbortExtraction('Invalid or missing access token.'))
assert not worker['rejected_credential'](exception.AuthRequired(message='Protected Tweet'))
response.status_code = 429
assert not worker['rejected_credential'](exception.HttpError('limited', response))`;
  const result = spawnSync(process.env.R275_PYTHON || 'python', ['-B', '-c', script], { encoding:'utf8', windowsHide:true });
  assert.equal(result.status, 0, result.stderr);
});
