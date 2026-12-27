// B12 M5 946（R-05 第 1 点／R-06 第 4 步）：作品级永久确认的两个前置条件在真实下载装配面成立——
// 1) 成功证据只认同一批次／同时段（陈旧成功不得放行永久失效）；
// 2) 复核口原口始终置首（初查获授 7912 时先回 7912，不被备用口 403 提前中止）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { MockAgent, ProxyAgent } from 'undici';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import { activateSession } from '../../../src/server/platform/sessions.js';
import { createDownloadWiring } from '../../../src/server/wiring/download-domain.js';

const ORIGIN = 'http://r275-audit.invalid';
const ACCOUNT = 'audit-account';
const COOKIES = 'audit=fixture';
const WORK_ID = 9402;
const [FIRST, SECOND] = LIMITS.PORT_CANDIDATES;
const P_MISSING = JSON.stringify({ error: true, message: '', body: [] });
const P_PRESENT = JSON.stringify({
  error: false,
  message: '',
  body: { id: String(WORK_ID), illustId: String(WORK_ID) },
});

const missing = { statusCode: 404, data: P_MISSING };
const present = { statusCode: 200, data: P_PRESENT };
const forbidden = { statusCode: 403, data: '{}' };

async function harness(t, {
  blockFirstPort = false,
  probeReply = () => missing,
  holdAdmission = false,
} = {}) {
  const db = openDatabase(':memory:');
  migrate(db);
  db.prepare("UPDATE source_adapter SET target_domain=? WHERE source='P'").run(ORIGIN);
  activateSession({ platform: 'P', accountUid: ACCOUNT, cookies: COOKIES });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-946-window-'));
  let now = 1;
  const clock = () => now;
  const pool = createPortPool({ now: clock });
  for (const port of [FIRST, SECOND]) {
    pool.setExitMapping(port, String(port));
    const qualified = pool.setQualification(port, {
      listener: true,
      cookieAccountUid: ACCOUNT,
      resourceAccess: true,
      exitHealth: true,
      isolation: true,
      nodeIsolation: true,
    });
    if (!qualified.qualified) throw Error('qualification fixture failed');
  }
  const task = { kind: 'ajax', category: 'catalog', tier: 'download', batchCount: 0, accountUid: ACCOUNT };
  const blockers = [];

  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
  const rowId = Number(
    db.prepare("INSERT INTO work_source (work_id, source, source_pid) VALUES (?, 'P', ?)")
      .run(workId, String(WORK_ID)).lastInsertRowid,
  );
  const status = () => db.prepare('SELECT status FROM work_source WHERE id=?').get(rowId).status;

  const agent = new MockAgent();
  agent.disableNetConnect();
  const wire = [];
  let granted = null;
  agent.get(ORIGIN).intercept({ path: `/ajax/illust/${WORK_ID}` }).reply(({ headers }) => {
    wire.push({ port: granted, cookie: new Headers(headers).get('cookie') === COOKIES });
    return probeReply(granted);
  }).persist();
  const originalDispatch = ProxyAgent.prototype.dispatch;
  ProxyAgent.prototype.dispatch = function dispatch(opts, handler) {
    return agent.dispatch(opts, handler);
  };

  const acquires = [];
  let retryPaused = false;
  const acquire = pool.acquire.bind(pool);
  pool.acquire = (spec, opts) => {
    const record = { onlyPort: opts?.onlyPort ?? null, port: null };
    acquires.push(record);
    const handle = acquire(spec, opts);
    handle.wait.then((slot) => {
      record.port = slot.port;
      granted = slot.port;
    }, () => {});
    return handle;
  };

  const pages = [];
  const clients = (source) => (source === 'P'
    ? {
      fetchIllustPages: async (_pid, { egress }) => {
        pages.push({ port: egress?.port ?? null });
        // 本文件考察的是闸门放行后的成功窗口与确认口序；取件已开始后暂停 3 秒自动重试，
        // 避免与本用例无关的持久等待行再次改状态，不改变本次解析路径。
        retryPaused = true;
        now += LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS;
        for (const slot of blockers.splice(0)) slot.release();
        return { ok: false, outcome: 'http_404', pages: [] };
      },
    }
    : { fetchPosts: async () => ({ ok: true, outcome: 'ok', works: [] }) });
  clients.originOf = () => ORIGIN;

  const card = {
    workId,
    pageKey: 'p0',
    artistId: 1,
    sources: [{ workSourceId: rowId, source: 'P', sourcePid: String(WORK_ID), status: 'available' }],
  };
  const waterfall = { cardsOf: () => [card] };
  const wiring = createDownloadWiring({
    db,
    dataDir: dir,
    library: {
      repo: { getFolder: () => null, listFiles: () => [], listAllFiles: () => [] },
      pathConfig: { root: () => dir },
    },
    identityRepo: { listArtists: () => [{ id: 1 }], currentSourceNames: () => ({}), currentName: () => '画师甲' },
    waterfallOf: () => waterfall,
    clients,
    clock,
    pool,
    isImportPending: () => holdAdmission || retryPaused,
  });

  t.after(async () => {
    ProxyAgent.prototype.dispatch = originalDispatch;
    await agent.close();
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  return {
    wiring,
    status,
    wire,
    acquires,
    pages,
    setNow: (value) => { now = value; },
    async recordSuccess() {
      await pool.run(
        { kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0, accountUid: ACCOUNT },
        async () => ({ outcome: 'ok' }),
      );
      now += LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS;
      if (blockFirstPort) blockers.push(await acquireBlocking(acquire, task, FIRST));
    },
    request: () => wiring.requestCard({ workId, pageKey: 'p0' }),
    probes: () => acquires.filter((entry) => entry.onlyPort != null).map((entry) => entry.onlyPort),
  };
}

async function acquireBlocking(acquire, task, port) {
  const handle = acquire(task, { onlyPort: port });
  handle.wait.catch(() => {});
  return handle.wait;
}

test('946 导入/检查挂起时整个解析保持等待：不发原图请求、不探测、不改来源状态', async (t) => {
  const h = await harness(t, { holdAdmission: true });

  const result = await h.request();

  assert.equal(result.reason, 'source_deferred');
  assert.equal(h.status(), 'available');
  assert.deepEqual(h.pages, []);
  assert.deepEqual(h.probes(), []);
  assert.deepEqual(h.wire, []);
});

test('946 陈旧成功不构成同批证据：隔日成功仍保持 failed_temporary，不发确认探测', async (t) => {
  const h = await harness(t);
  await h.recordSuccess();
  h.setNow(1 + 24 * 60 * 60 * 1000);

  const result = await h.request();

  assert.equal(result.reason, 'source_deferred');
  assert.equal(h.status(), 'failed_temporary');
  assert.deepEqual(h.probes(), []);
  assert.deepEqual(h.wire, []);
});

test('946 同时段成功允许确认：窗口内真实成功 → 多口一致后置 unavailable_confirmed', async (t) => {
  const h = await harness(t);
  await h.recordSuccess();
  h.setNow(1 + 60 * 1000);

  await assert.rejects(h.request(), { message: 'card_source_unavailable' });

  assert.equal(h.status(), 'unavailable_confirmed');
  assert.deepEqual(h.probes(), [FIRST, SECOND]);
  assert.deepEqual(h.wire, [
    { port: FIRST, cookie: true },
    { port: SECOND, cookie: true },
  ]);
});

test('946 原口始终置首：初查获授 7912 时先回 7912，命中 present 后不再访问备用口', async (t) => {
  const h = await harness(t, {
    blockFirstPort: true,
    probeReply: (port) => (port === SECOND ? present : forbidden),
  });
  await h.recordSuccess();

  const result = await h.request();
  assert.equal(result.reason, 'source_deferred');
  assert.equal(h.status(), 'available');
  assert.deepEqual(h.pages, [{ port: SECOND }]);
  assert.deepEqual(h.probes(), [SECOND]);
  assert.deepEqual(h.wire, [{ port: SECOND, cookie: true }]);
});
