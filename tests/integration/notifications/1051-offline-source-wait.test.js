// seq 1051 (G27): 取源阶段断网时，已受理的下载进入等待恢复态并出 C04；其他等待原因不出卡。
// 生产链：下载请求路由→准入服务→真实适配器与解析器→等待项→运行面板→通知端点。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createDeferredRequests } from '../../../src/server/download/deferred-request.js';
import { createDownloadReadModel } from '../../../src/server/download/read-model.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import { createDownloadUnitService } from '../../../src/server/download/service.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { listenFree } from '../_listen.js';
import { notificationEnv } from './_fixture.js';

async function originOf(t, handler) {
  const server = http.createServer(handler);
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${port}`;
}

// 取得一个当前无人监听的本机地址：真实连接失败。
async function closedOrigin() {
  const server = http.createServer();
  const port = await listenFree(server);
  await new Promise((resolve) => server.close(resolve));
  return `http://127.0.0.1:${port}`;
}

const statusServer = (t, status) => originOf(t, (_req, res) => {
  res.writeHead(status);
  res.end();
});

// 每次调用＝一次进程启动下的下载域装配（同一库）。
function downloadStack(db, root, source, site) {
  const repo = createDownloadRepository(db);
  const scheduled = [];
  let deferred = null;
  const service = createDownloadUnitService({
    repo,
    libraryRepo: createLibraryRepository(db),
    rootOf: () => root,
    clock: () => 1,
    runEpoch: 1,
    resolveCard: createCardResolver({
      cardOf: () => ({ artistId: 1, sources: [{ source, sourcePid: '42', status: 'available' }] }),
      priority: { pick: (_kind, has) => (has(source) ? source : null) },
      clients: () => createMoebooruClient({ origin: site.origin }),
      session: () => null,
      artistNameOf: () => '画师甲',
    }),
    deferred: { hold: (card) => deferred.hold(card), release: (card) => deferred.release(card) },
  });
  deferred = createDeferredRequests({ repo, schedule: (fn) => scheduled.push(fn), request: service.retryDeferred });
  const { panel } = createDownloadReadModel({ repo, runEpoch: 1 });
  const route = createDownloadRoutes({ service }).find((r) => r.path === '/api/download/request');
  return {
    repo,
    panel,
    resume: deferred.resume,
    retry: () => scheduled.shift()(),
    click: () => route.handler({ body: { workId: 1, pageKey: null } }),
  };
}

async function env(t, source, origin) {
  const notifications = notificationEnv(t);
  const site = { origin };
  const late = {};
  const boot = await notifications.boot({
    downloadOf: () => ({ restore: { pending: { list: () => [] } }, panel: () => late.stack.panel() }),
  });
  boot.db.exec("INSERT INTO artist (status) VALUES ('confirmed'); INSERT INTO work (created_at) VALUES (1)");
  const start = () => {
    late.stack = downloadStack(boot.db, notifications.dir, source, site);
    return late.stack;
  };
  const c04 = async () => (await boot.get('/api/notifications')).cards.filter((card) => card.code === 'C04');
  return { site, start, c04 };
}

test('B08-1051 C04_OFFLINE_REQUEST 断网点击被受理为来源等待并出 C04；恢复建单后消失', async (t) => {
  const { site, start, c04 } = await env(t, 'Y', await closedOrigin());
  const stack = start();
  assert.deepEqual(await stack.click(), { accepted: true, created: false, reason: 'source_deferred' });
  assert.deepEqual((await c04()).map((card) => [card.key, card.state, card.count]), [['C04:1#0', 'waiting', 1]]);

  await stack.retry();
  assert.equal((await c04()).length, 1, '重试仍断网时卡片保持');

  site.origin = await originOf(t, (_req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify([{ id: 42, tags: 'a', file_url: 'https://yande.re/original/42.png' }]));
  });
  await stack.retry();
  assert.equal(stack.repo.listTasks().length, 1);
  assert.deepEqual(await c04(), []);
});

test('B08-1051 重启后续跑重试重新观测到断网，C04 重建', async (t) => {
  const { start, c04 } = await env(t, 'Y', await closedOrigin());
  await start().click();
  const restarted = start();
  restarted.resume();
  await restarted.retry();
  assert.equal((await c04()).length, 1);
});

test('B08-1051 限流、服务端错误的来源等待不出 C04；断网转为限流后卡片撤下', async (t) => {
  for (const status of [429, 503]) {
    const { start, c04 } = await env(t, 'Y', await statusServer(t, status));
    const stack = start();
    assert.equal((await stack.click()).reason, 'source_deferred');
    assert.equal(stack.panel().running[0].status, 'waiting');
    assert.deepEqual(await c04(), [], String(status));
  }
  const { site, start, c04 } = await env(t, 'Y', await closedOrigin());
  const stack = start();
  await stack.click();
  site.origin = await statusServer(t, 429);
  await stack.retry();
  assert.equal(stack.panel().running[0].status, 'waiting');
  assert.deepEqual(await c04(), []);
});

test('B08-1051 缺登录的来源等待不出 C04', async (t) => {
  const { start, c04 } = await env(t, 'P', await closedOrigin());
  const stack = start();
  assert.equal((await stack.click()).reason, 'source_deferred');
  assert.deepEqual(await c04(), []);
});
