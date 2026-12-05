import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { postJson, startIdentifyApp } from '../b12/_identify-harness.js';
import { identityFixture } from '../identity/_fixture.js';
import { listenFree } from '../_listen.js';
import { fakeProxyLine } from './_fixture.js';
import { httpStream } from '../../../src/server/platform/http-get.js';

test('1098 POST identify reaches both Danbooru endpoints through the configured proxy', async (t) => {
  const { db, repo } = identityFixture(t);
  const proxy = await fakeProxyLine(t, { loopbackOnly: true });
  const server = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json');
    res.end(req.url === '/posts/123.json'
      ? JSON.stringify({ tag_string_artist: 'sample' })
      : JSON.stringify([{ id: 456, name: 'sample' }]));
  });
  const origin = `http://127.0.0.1:${await listenFree(server)}`;
  t.after(() => server.close());
  const previous = { ...process.env };
  Object.assign(process.env, { http_proxy: proxy.url, no_proxy: '' });
  t.after(() => {
    for (const name of ['http_proxy', 'no_proxy']) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  });
  db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'D'").run(origin);
  const port = await startIdentifyApp(t, { db, repo });
  const { status, body } = await postJson(port, { text: 'did123' });
  assert.equal(status, 200);
  assert.equal(body.outcome, 'ok');
  assert.equal(body.candidates.length, 1);
  assert.deepEqual(proxy.state.forward.map(({ path }) => path), [
    `${origin}/posts/123.json`, `${origin}/artists.json?search[name]=sample`,
  ]);
  const chunks = [];
  await httpStream(`${origin}/posts/123.json`, { onChunk: (chunk) => chunks.push(chunk) });
  assert.deepEqual(JSON.parse(Buffer.concat(chunks).toString()), { tag_string_artist: 'sample' });
  assert.equal(proxy.state.forward.at(-1).path, `${origin}/posts/123.json`);
});
