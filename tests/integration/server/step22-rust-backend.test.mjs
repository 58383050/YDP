import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { startServer } from '../../helpers/server-contract.mjs';

const theme = '/api/ui-prefs/waterfall_theme';

test('desktop first request on a fresh directory can open the waterfall without a health probe', async t => {
  const app = await startServer(t, { args: ['--desktop'], waitForHealth: false });
  const view = await app.request('GET', '/api/waterfall');
  assert.equal(view.status, 200, view.text);
  assert.ok(view.body.viewId);
  assert.deepEqual(view.body.items, []);
  assert.equal(view.body.page, 1);
});

test('loopback, JSON framing, percent decoding and method boundaries', async t => {
  const app = await startServer(t, { env: { R275_HOST: '0.0.0.0' } });
  assert.equal(app.announcedUrl, 'http://127.0.0.1:' + app.port + '/');
  for (const [method, path, body, status, expected] of [
    ['PUT', theme, '{', 400, { error: 'invalid_json' }],
    ['GET', '/api/waterfall?artistId=0', null, 400, { error: 'invalid_artist' }],
    ['PUT', '/api/ui-prefs/waterfall%5Ftheme', '{"value":"dark"}', 200,
      { key: 'waterfall_theme', value: 'dark' }],
    ['POST', '/index.html', null, 405, { error: 'method_not_allowed' }],
    ['GET', '/api/does-not-exist', null, 404, { error: 'not_found' }],
  ]) {
    const res = await app.rawRequest({ method, path, body });
    assert.equal(res.status, status, path);
    assert.deepEqual(res.body, expected);
    assert.equal(Number(res.headers['content-length']), res.buffer.length);
    assert.equal(res.headers['content-security-policy'], "connect-src 'self'");
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8');
  }
  const head = await app.rawRequest({ method: 'HEAD', path: '/api/health' });
  assert.equal(head.status, 404);
  assert.equal(head.buffer.length, 0);
  assert.equal(Number(head.headers['content-length']), Buffer.byteLength('{"error":"not_found"}'));
});

test('a queued preference write leaves panel and waterfall readable under a WAL write lock', async t => {
  const app = await startServer(t);
  const db = app.openDb();
  assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode, 'wal');
  const paths = ['/api/artist-panel', '/api/waterfall'];
  const read = () => Promise.all(paths.map(path => app.request('GET', path)));
  const check = ([panel, view]) => {
    assert.deepEqual(panel.body.artists, []);
    assert.ok(view.body.viewId);
  };
  check(await read());
  assert.equal((await app.request('PUT', theme, { value: 'light' })).status, 200);
  db.exec('BEGIN IMMEDIATE');
  const write = app.request('PUT', theme, { value: 'dark' });
  try {
    await delay(80);
    const result = await Promise.race([read(), delay(2500, null, { ref: false })]);
    assert.ok(result, 'foreground reads waited for the writer lock');
    check(result);
    assert.equal((await app.request('GET', theme)).body.value, 'light');
  } finally {
    db.exec('ROLLBACK');
    assert.equal((await write).status, 200);
  }
  assert.equal((await app.request('GET', theme)).body.value, 'dark');
});

test('selection commits before SSE notification and survives exit and desktop restart', async t => {
  const app = await startServer(t, { args: ['--desktop'] });
  const db = app.openDb();
  db.exec("INSERT INTO artist(id,status) VALUES (42,'confirmed')");
  const first = await fetch(app.baseUrl + '/api/artist-panel/stream', { signal: AbortSignal.timeout(10000) });
  assert.equal(first.headers.get('content-type'), 'text/event-stream; charset=utf-8');
  assert.equal(first.headers.get('cache-control'), 'no-cache, no-transform');
  const reader = first.body.pipeThrough(new TextDecoderStream()).getReader();
  let start = '';
  while (!start.includes('\n\n')) {
    const frame = await reader.read();
    assert.equal(frame.done, false);
    start += frame.value;
  }
  assert.equal(start.split('\n\n')[0], ': connected');
  await reader.cancel();
  const feed = await app.openSse();
  const changed = await app.request('POST', '/api/artists/42/selection', { selected: true });
  assert.deepEqual(changed.body, { artistId: 42, selected: true });
  const message = await feed.waitEvent(e => e.event === 'identity-changed');
  assert.deepEqual(message.data, { kind: 'identity' });
  const selected = async () => {
    const panel = await app.request('GET', '/api/artist-panel');
    assert.equal(panel.body.artists.find(a => a.artistId === 42)?.selected, true);
  };
  await selected();
  const exit = await app.request('POST', '/api/exit');
  assert.deepEqual(exit.body, { ok: true });
  assert.equal((await app.exited).code, 0);
  await app.restart();
  await selected();
});

test('corrupt startup exposes recovery only, including on an ephemeral port', async t => {
  const app = await startServer(t, {
    env: { R275_PORT: '0' },
    prepare: ({ dbFile }) => writeFileSync(dbFile, 'invalid database'.repeat(128)),
  });
  assert.ok(app.port > 0);
  assert.equal((await app.request('GET', '/api/health')).body.status, 'db_corrupt');
  assert.equal((await app.request('GET', '/api/waterfall')).status, 404);
  assert.equal((await app.request('PUT', theme, { value: 'dark' })).status, 404);
});
