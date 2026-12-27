import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('1098 signed R34 probe and tag extraction classify XML Missing authentication', () => {
  const script = `
import runpy
from unittest.mock import patch
from requests import Response
worker = runpy.run_path('src/server/platform/gallery-worker.py')
query = dict(platform='R34', auth={'api-key':'fixture','user-id':'42'}, proxy=None)
def denied(method, url, **options):
    assert url.startswith('https://api.rule34.xxx/')
    params = options['params']
    assert (params['api_key'], params['user_id']) == ('fixture', '42')
    response = Response()
    response.status_code = 200
    response.url = url
    response._content = b'<error>Missing authentication. Please provide api_key and user_id</error>'
    return response
with patch('requests.Session.request', side_effect=denied), patch('time.sleep'):
    assert worker['verify'](dict(query, verify=True)) == 'lapsed'
    try:
        worker['collect'](dict(query, url=worker['BOORU_TARGETS']['R34'].replace('tags=all','tags=1s44c'), range='1'))
    except worker['exception'].AuthRequired as error:
        assert worker['rejected_credential'](error)
    else:
        raise AssertionError('missing XML error')
`;
  const result = spawnSync(process.env.R275_PYTHON || 'python', ['-B', '-c', script], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr);
});
