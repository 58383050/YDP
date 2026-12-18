import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';

test('604 gallery-dl Y 全目录与单图按页取全分类，不逐图抓 HTML', async () => {
  for (const tags of ['art', 'id:42']) {
    const script = `
import runpy, json
from unittest.mock import patch
from requests import Response
worker = runpy.run_path('src/server/platform/gallery-worker.py')
def response(method, url, **kwargs):
    assert url.endswith('/post.json'), url
    params = kwargs['params']
    assert str(params['include_tags']) == '1' and str(params['api_version']) == '2'
    result = Response()
    result.status_code = 200
    result.url = url
    post = dict(id=42, tags='art sky team hero series noise', md5='abc', created_at=1700000000,
                file_url='https://img.test/42.jpg')
    result._content = json.dumps(dict(posts=[post], tags=dict(art='artist', sky='general',
        team='circle', hero='character', series='copyright', noise='faults', other='artist'))).encode()
    return result
with patch('requests.Session.request', side_effect=response) as get:
    worker['collect'](dict(url='https://yande.re/post?tags=${tags}'))
    assert get.call_count == 1
`;
    const child = spawnSync('python', ['-B','-c',script], { encoding:'utf8', windowsHide:true });
    assert.equal(child.status, 0, child.stderr);
    const row = JSON.parse(child.stdout.split('\n')[0]);
    assert.equal(row.galleryName[0], 'yandere_42_abc.jpg');
    const client = createMoebooruClient({ gallery: async () => ({ ok: true, body: [row] }) });
    const { works: [work] } = await client.fetchPosts({ tags, fullCatalog: tags === 'art' });
    assert.deepEqual(work.tagTypes, { art:'artist', sky:'general', team:'circle', hero:'character',
      series:'copyright', noise:'faults' });
  }
});
