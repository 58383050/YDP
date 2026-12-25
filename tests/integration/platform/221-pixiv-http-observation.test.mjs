import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { listenFree } from '../_listen.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createStartupRefresh } from '../../../src/server/platform/refresh.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';

test('221 same proxy spaces actual Pixiv Ajax starts across callers, without delaying other paths', async context => {
  const proxy = http.createServer((_request, response) => response.end('ok'));
  const port = await listenFree(proxy);
  context.after(() => { proxy.closeAllConnections(); proxy.close(); });
  const starts = [];
  function read(path, kind) {
    const recorder = { attempt: () => starts.push([path, Date.now()]), done() {} };
    const egress = kind === 'port' ? { kind, port, recorder } : { kind, url: `http://127.0.0.1:${port}`, recorder };
    return httpGet(`http://www.pixiv.net${path}`, { egress, timeoutMs: 1000 });
  }
  const responses = await Promise.all([read('/ajax/illust/7', 'port'), read('/ajax/user/8', 'proxy'), read('/', 'port')]);
  assert.ok(responses.every(response => response.status === 200));
  assert.deepEqual(starts.map(([path]) => path), ['/ajax/illust/7', '/', '/ajax/user/8']);
  const gapMs = starts[2][1] - starts[0][1];
  assert.ok(gapMs >= 1600, `expected Pixiv Ajax start spacing >= 1600ms, got ${gapMs}ms`);
});

async function fixture(t, respond) {
  const server = http.createServer(respond);
  const origin = 'http://127.0.0.1:' + await listenFree(server);
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => {
    server.close();
    server.closeAllConnections();
    db.close();
  });
  const pool = {
    exitSharedWithOtherAccount: () => false,
    async run(task, fn) {
      const result = await fn({ kind: 'direct', port: 7911 });
      return { ok: result.ok, outcome: result.outcome, result };
    },
  };
  const observe = createPortObserver({ repository: createCrawlRepository(db), pool, candidates: [7911] });
  return { pool, observe, clients: () => createPixivClient({ origin }) };
}

test('221/226 启动查新按 HTTP 200 记录可达，不把精简目录结果当作断网', async t => {
  const deps = await fixture(t, (_, res) => res.end('{"body":{"illustIds":[]}}'));
  const refresh = createStartupRefresh({
    ...deps,
    db: { prepare: () => ({ all: () => [{ account_uid: '11' }] }) },
    authorization: () => ({ accountUid: '42', cookies: 'a=b' }),
    governor: { readResponse: () => null, writeResponse() {} },
    publish() {},
  });
  const round = await refresh.startRound().done;
  assert.equal(round.completed.length, 1);
  const card = deps.observe.portsView().pixiv[0];
  assert.deepEqual(card.events.map(e => [e.status, e.outcome]), [[200, 'ok']]);
  assert.equal(card.states.nodeState, 'reachable');
  assert.equal(card.states.pixivState, 'ok');
});

test('221/226 目录、分页和详情每次只记一条原始 HTTP 结果，真实断连单独计数', async t => {
  const deps = await fixture(t, (req, res) => {
    if (req.url.endsWith('/pages')) return res.end('{"body":[]}');
    if (req.url === '/ajax/illust/7') return res.writeHead(403).end('{}');
    if (req.url.includes('/user/11/')) return res.end('{"body":{"illustIds":["7"]}}');
    if (req.url.includes('/user/12/')) return res.writeHead(429, { 'Retry-After': '60' }).end('{}');
    if (req.url.includes('/user/13/')) return res.writeHead(503).end('{}');
    res.destroy();
  });
  const records = createRecordFetcher(deps);
  await records.fetchAccountRecords('P', '11', '42');
  for (const uid of ['12', '13', '14']) {
    await assert.rejects(records.fetchAccountRecords('P', uid, '42'), /profile_all_failed/);
  }
  const card = deps.observe.portsView().pixiv[0];
  assert.deepEqual(card.events.map(e => [e.status, e.outcome]).reverse(), [
    [200, 'ok'], [200, 'ok'], [403, '4xx'], [429, '429'], [503, '5xx'], [0, 'network_error'],
  ]);
  assert.equal(card.events[0].error, 'network connection');
  assert.equal(card.run.network_error, 1);
});
