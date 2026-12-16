import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('1098 native API probe and extraction carry both fields, typed XML ids and artist tags', () => {
  const script = `
import runpy, json, io
from contextlib import redirect_stdout
from unittest.mock import patch
from requests import Response
worker = runpy.run_path('src/server/platform/gallery-worker.py')
post = dict(id=42, width=720, height=900, tags='art sky', md5='abc',
            file_url='https://img.test/42.jpg', created_at='Tue Dec 15 00:00:00 +0000 2026')
for platform, target in worker['BOORU_TARGETS'].items():
    query = dict(platform=platform, url=target, auth={'api-key':'key', 'user-id':'42'})
    def response(*args, **kwargs):
        result = Response()
        result.status_code = 200
        result.url = args[1]
        if 'dapi' in result.url:
            params = kwargs['params']
            assert params['api_key'] == 'key' and params['user_id'] == '42'
            if 's=tag&' in result.url:
                assert platform == 'R34'
                tag = params['name']
                kind = 1 if tag == 'art' else 0
                result._content = f'<tags><tag name="{tag}" type="{kind}"/></tags>'.encode()
                return result
            attrs = ' '.join(f'{key}="{value}"' for key, value in post.items())
            result._content = (json.dumps({'post':[post]}) if platform == 'G' else
                               f'<posts count="1"><post {attrs}/></posts>').encode()
        else:
            assert platform != 'R34', 'R34 HTML is challenge-protected'
            result._content = b'<ul id="tag-list"><li class="tag-type-artist"><a href="?tags=art">art</a></li></ul>'
        return result
    with patch('requests.Session.request', side_effect=response), patch('time.sleep'), patch.dict(
            worker['collect'].__globals__, coordinate=lambda **message: None):
        assert worker['verify'](dict(query, verify=True)) == 'valid'
        result = io.StringIO()
        with redirect_stdout(result):
            worker['collect'](query)
        rows = [json.loads(line) for line in result.getvalue().splitlines()]
        if platform == 'R34':
            assert rows[:2] == [{'_rule34Type': 'artist'}, {'_rule34Type': 'general'}], rows
        row = rows[-2]
        assert row['tags_artist'] == 'art', row
        assert (row['id'], row['width'], row['height']) == (42,720,900), row
        assert row['date'] == '2026-12-15T00:00:00Z'
    denied = Response()
    denied.status_code = 401
    denied.url = target
    denied._content = b'Unauthorized'
    with patch('requests.Session.request', return_value=denied):
        assert worker['verify'](dict(query, verify=True)) == 'lapsed', platform
`;
  const result = spawnSync('python', ['-B', '-c', script], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr);
});
