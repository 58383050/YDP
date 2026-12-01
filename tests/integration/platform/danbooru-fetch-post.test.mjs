import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { listenFree } from '../_listen.js';

test('946 D 作品号专用端点 /posts/<did>.json 取 tag_string_artist', async (t) => {
  const paths = [];
  const server = http.createServer((req, res) => {
    paths.push(req.url);
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ id: 888, tag_string_artist: 'artist_a' }));
  });
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });

  const result = await createDanbooruClient({ origin: `http://127.0.0.1:${port}` }).fetchPost('888');

  assert.deepEqual(paths, ['/posts/888.json']);
  assert.deepEqual(result, {
    ok: true,
    outcome: 'ok',
    work: { artistTag: 'artist_a' },
  });
});
