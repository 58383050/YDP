// B12 M5 946（B12-DEBT-10）：作品级状态机接进真实下载解析面——
// 卡片来源行（真实 work_source.id）在取件失败时按站点信号确认缺失或记暂时失败，
// 取件成功时把 failed_temporary 恢复为 available。1066 的既有口径不退化：
// 无 workStatus 注入时行为不变；单次 404 不直接置失效。
import test from 'node:test';
import assert from 'node:assert/strict';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAvailability } from '../../../src/server/platform/works/availability.js';
import { createWorkExistenceProbe, createWorkStatus } from '../../../src/server/platform/works/work-status.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';

const WORK_ID = 9402;
// 真实样本形态（artifacts/B12/seq-946-user-pairs-2026-11-30/output.jsonl）：
const P_LIVE_BODY = JSON.stringify({
  error: false,
  message: '',
  body: { illustId: String(WORK_ID), id: String(WORK_ID), userId: '18026' },
});
const D_MISSING_BODY = JSON.stringify({
  success: false,
  error: 'ActiveRecord::RecordNotFound',
  message: 'That record was not found.',
});

function fixture(t, {
  probe = null, workStatusOf = null, clients,
  sources = [['P', WORK_ID], ['Y', WORK_ID]],
  successEvidence = () => true, withEgress = null, setup = null,
}) {
  const db = openDatabase(':memory:');
  migrate(db);
  let rows = {};
  let cardSources = [];
  let workId;
  if (setup) {
    ({ workId, rows, cardSources } = setup(db));
  } else {
    workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
    for (const [source, sourcePid] of sources) {
      const id = Number(
        db.prepare('INSERT INTO work_source (work_id, source, source_pid) VALUES (?, ?, ?)')
          .run(workId, source, String(sourcePid)).lastInsertRowid,
      );
      rows[source] = id;
      cardSources.push({ workSourceId: id, source, sourcePid: String(sourcePid), status: 'available' });
    }
  }
  t.after(() => db.close());
  const availability = createAvailability(db);
  const workStatus = workStatusOf
    ? workStatusOf(availability)
    : createWorkStatus({ availability, probe, ports: () => [11, 12], successEvidence });
  const resolveCard = createCardResolver({
    cardOf: () => ({
      artistId: 1,
      sources: cardSources,
    }),
    priority: { pick: (_kind, has) => ['P', 'Y', 'D'].find(has) },
    clients,
    session: () => ({ accountUid: 'acct-1', cookies: 'PHPSESSID=sid-ok-1' }),
    artistNameOf: () => '画师甲',
    workStatus,
    withEgress,
  });
  const statusOf = (id) => db.prepare('SELECT status FROM work_source WHERE id = ?').get(id).status;
  return {
    db, rows, pRow: rows.P, yRow: rows.Y, dRow: rows.D, resolveCard, statusOf, availability,
  };
}

function pMissing(overrides = {}) {
  return async ({ source, sourcePid, onlyPort }) => ({
    source,
    endpointCorrect: true,
    status: 404,
    error: true,
    errorKind: null,
    readComplete: true,
    requiresLogin: false,
    headers: {},
    ...overrides,
  });
}

function yWork() {
  return {
    fetchPosts: async () => ({
      ok: true,
      outcome: 'ok',
      works: [{ sourcePid: String(WORK_ID), fileUrl: 'https://yande.re/original/9402.png', width: 1, height: 1 }],
    }),
  };
}

test('946 下载面：P 单次 404 经多口一致确认后才置 unavailable_confirmed 并换站', async (t) => {
  const ctx = fixture(t, {
    probe: pMissing(),
    clients: (source) => (source === 'P'
      ? { fetchIllustPages: async () => ({ ok: false, outcome: 'http_404', pages: [] }) }
      : yWork()),
  });

  const result = await ctx.resolveCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.equal(result.url, 'https://yande.re/original/9402.png');
  assert.equal(ctx.statusOf(ctx.pRow), 'unavailable_confirmed');
});

test('946 下载面：暂时失败写 failed_temporary，不置失效、不换站', async (t) => {
  const ctx = fixture(t, {
    probe: pMissing(),
    clients: (source) => (source === 'P'
      ? { fetchIllustPages: async () => ({ ok: false, outcome: 'timeout', pages: [] }) }
      : yWork()),
  });
  const result = await ctx.resolveCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.deepEqual(result, { deferred: true, offline: true });
  assert.equal(ctx.statusOf(ctx.pRow), 'failed_temporary');
});

test('946 下载面：多口中任一不可判（403 挑战）保留 failed_temporary，不置失效', async (t) => {
  const ctx = fixture(t, {
    probe: async ({ onlyPort, source }) => (onlyPort === 12
      ? { source, endpointCorrect: true, status: 403, errorKind: null, readComplete: true, headers: { cfMitigated: 'challenge' } }
      : { source, endpointCorrect: true, status: 404, error: true, errorKind: null, readComplete: true, headers: {} }),
    clients: (source) => (source === 'P'
      ? { fetchIllustPages: async () => ({ ok: false, outcome: 'http_404', pages: [] }) }
      : yWork()),
  });
  const result = await ctx.resolveCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.deepEqual(result, { deferred: true });
  assert.equal(ctx.statusOf(ctx.pRow), 'failed_temporary');
});

test('946 下载面：恢复成功把 failed_temporary 写回 available', async (t) => {
  const ctx = fixture(t, {
    probe: pMissing(),
    clients: () => ({
      fetchIllustPages: async () => ({
        ok: true,
        outcome: 'ok',
        pages: [{ originUrl: 'https://i.pximg.net/img-original/img/9402_p0.png', width: 1, height: 1 }],
      }),
    }),
  });
  ctx.db.prepare("UPDATE work_source SET status = 'failed_temporary' WHERE id = ?").run(ctx.pRow);

  const result = await ctx.resolveCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.equal(result.url, 'https://i.pximg.net/img-original/img/9402_p0.png');
  assert.equal(ctx.statusOf(ctx.pRow), 'available');
});

test('946 下载面：P 存活作品按真实 envelope 判 present，保持 available（不写 failed_temporary）', async (t) => {
  const ctx = fixture(t, {
    clients: (source) => (source === 'P'
      ? { fetchIllustPages: async () => ({ ok: false, outcome: 'http_404', pages: [] }) }
      : yWork()),
    workStatusOf: (availability) => createWorkStatus({
      availability,
      probe: createWorkExistenceProbe({
        originOf: () => 'https://www.pixiv.net',
        httpGet: async (url) => {
          assert.ok(url.includes(`/ajax/illust/${WORK_ID}`), `探测必须打正确端点：${url}`);
          return {
            ok: true, status: 200, wrongEndpoint: false, errorKind: null,
            headers: { requiresLogin: false }, body: P_LIVE_BODY,
          };
        },
      }).probe,
      ports: () => [11, 12],
      successEvidence: () => true,
    }),
  });

  const result = await ctx.resolveCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.deepEqual(result, { deferred: true });
  assert.equal(ctx.statusOf(ctx.pRow), 'available');
});

test('946 下载面：D 的 200+[] 经 /posts/<id>.json 多口确认后置 unavailable_confirmed', async (t) => {
  const ctx = fixture(t, {
    sources: [['D', WORK_ID]],
    clients: () => ({ fetchPosts: async () => ({ ok: true, outcome: 'ok', works: [] }) }),
    workStatusOf: (availability) => createWorkStatus({
      availability,
      probe: createWorkExistenceProbe({
        originOf: () => 'https://danbooru.donmai.us',
        httpGet: async (url) => {
          assert.ok(url.includes(`/posts/${WORK_ID}.json`), `探测必须打正确端点：${url}`);
          return {
            ok: true, status: 404, wrongEndpoint: false, errorKind: null,
            headers: { requiresLogin: false }, body: D_MISSING_BODY,
          };
        },
      }).probe,
      ports: () => [11, 12],
      successEvidence: () => true,
    }),
  });

  const result = await ctx.resolveCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.equal(result, null);
  assert.equal(ctx.statusOf(ctx.dRow), 'unavailable_confirmed');
});

test('946 下载面：D 确认途中遇 403 challenge 中止，记 failed_temporary、不置失效', async (t) => {
  const ctx = fixture(t, {
    sources: [['D', WORK_ID]],
    clients: () => ({ fetchPosts: async () => ({ ok: true, outcome: 'ok', works: [] }) }),
    workStatusOf: (availability) => createWorkStatus({
      availability,
      probe: createWorkExistenceProbe({
        originOf: () => 'https://danbooru.donmai.us',
        httpGet: async () => ({
          ok: true, status: 403, wrongEndpoint: false, errorKind: null,
          headers: { requiresLogin: false, cfMitigated: 'challenge' }, body: '{}',
        }),
      }).probe,
      ports: () => [11, 12],
      successEvidence: () => true,
    }),
  });

  const result = await ctx.resolveCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.deepEqual(result, { deferred: true });
  assert.equal(ctx.statusOf(ctx.dRow), 'failed_temporary');
});

test('946 下载面：Y 的 200+[] 经 /post.json 多口确认后置 unavailable_confirmed', async (t) => {
  const ctx = fixture(t, {
    sources: [['Y', WORK_ID]],
    clients: () => ({ fetchPosts: async () => ({ ok: true, outcome: 'ok', works: [] }) }),
    workStatusOf: (availability) => createWorkStatus({
      availability,
      probe: createWorkExistenceProbe({
        originOf: () => 'https://yande.re',
        httpGet: async (url) => {
          assert.ok(url.includes('/post.json'), `探测必须打正确端点：${url}`);
          return {
            ok: true, status: 200, wrongEndpoint: false, errorKind: null,
            headers: { requiresLogin: false }, body: '[]',
          };
        },
      }).probe,
      ports: () => [11, 12],
      successEvidence: () => true,
    }),
  });

  const result = await ctx.resolveCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.equal(result, null);
  assert.equal(ctx.statusOf(ctx.yRow), 'unavailable_confirmed');
});

test('946 下载面：无同批成功证据不确认删除，保持 failed_temporary', async (t) => {
  let probeCalls = 0;
  const ctx = fixture(t, {
    successEvidence: () => false,
    probe: async ({ source }) => {
      probeCalls += 1;
      return {
        source, endpointCorrect: true, status: 404, error: true, errorKind: null,
        readComplete: true, requiresLogin: false, headers: {},
      };
    },
    clients: (source) => (source === 'P'
      ? { fetchIllustPages: async () => ({ ok: false, outcome: 'http_404', pages: [] }) }
      : yWork()),
  });

  const result = await ctx.resolveCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.deepEqual(result, { deferred: true });
  assert.equal(ctx.statusOf(ctx.pRow), 'failed_temporary');
  assert.equal(probeCalls, 0);
});

test('946 下载面：初查与确认复用同一会话身份与原口', async (t) => {
  const egress = [];
  const probes = [];
  const ctx = fixture(t, {
    withEgress: async (identity, fn) => {
      egress.push(identity);
      return { result: await fn({ kind: 'port', port: 11 }), port: 11 };
    },
    probe: async ({ source, onlyPort, identity }) => {
      probes.push({ onlyPort, identity });
      return {
        source, endpointCorrect: true, status: 404, error: true, errorKind: null,
        readComplete: true, requiresLogin: false, headers: {},
      };
    },
    clients: (source) => (source === 'P'
      ? {
        fetchIllustPages: async (_pid, options) => {
          assert.equal(options.cookies, 'PHPSESSID=sid-ok-1');
          assert.deepEqual(options.egress, { kind: 'port', port: 11 });
          return { ok: false, outcome: 'http_404', pages: [] };
        },
      }
      : yWork()),
  });

  const result = await ctx.resolveCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.equal(result.url, 'https://yande.re/original/9402.png');
  assert.equal(ctx.statusOf(ctx.pRow), 'unavailable_confirmed');
  assert.deepEqual(egress, [{ accountUid: 'acct-1', cookies: 'PHPSESSID=sid-ok-1' }]);
  assert.deepEqual(probes.map((entry) => entry.onlyPort), [11, 12]);
  assert.ok(probes.every((entry) => entry.identity.accountUid === 'acct-1'
    && entry.identity.cookies === 'PHPSESSID=sid-ok-1'));
});

test('946 下载面：P 正文 PID 不匹配不得判 present（保持 failed_temporary）', async (t) => {
  const ctx = fixture(t, {
    workStatusOf: (availability) => createWorkStatus({
      availability,
      probe: createWorkExistenceProbe({
        originOf: () => 'https://www.pixiv.net',
        httpGet: async () => ({
          ok: true, status: 200, wrongEndpoint: false, errorKind: null,
          headers: { requiresLogin: false },
          body: JSON.stringify({ error: false, message: '', body: { id: '9403', illustId: '9403' } }),
        }),
      }).probe,
      ports: () => [11, 12],
      successEvidence: () => true,
    }),
    clients: (source) => (source === 'P'
      ? { fetchIllustPages: async () => ({ ok: false, outcome: 'http_404', pages: [] }) }
      : yWork()),
  });

  const result = await ctx.resolveCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.deepEqual(result, { deferred: true });
  assert.equal(ctx.statusOf(ctx.pRow), 'failed_temporary');
});

test('946 正常抓取完整重访把 unavailable_confirmed 恢复为 available，并可下载', async (t) => {
  const record = {
    source: 'P',
    sourcePid: String(WORK_ID),
    pages: [{
      originUrl: 'https://i.pximg.net/img-original/img/9402_p0.png',
      width: 1, height: 1, contentKey: 'abcd',
    }],
  };
  let revisited = null;
  const ctx = fixture(t, {
    setup: (db) => {
      const admission = createAdmission(db);
      const first = admission.admitSourceRecord(record, { now: 1 });
      db.prepare("UPDATE work_source SET status = 'unavailable_confirmed' WHERE id = ?")
        .run(first.workSourceId);
      revisited = admission.admitSourceRecord(record, { now: 2 });
      const row = db.prepare('SELECT * FROM work_source WHERE id = ?').get(first.workSourceId);
      return {
        workId: first.workId,
        rows: { P: first.workSourceId },
        cardSources: [{
          workSourceId: first.workSourceId, source: 'P', sourcePid: String(WORK_ID), status: row.status,
        }],
      };
    },
    clients: () => ({
      fetchIllustPages: async () => ({
        ok: true,
        outcome: 'ok',
        pages: [{
          originUrl: 'https://i.pximg.net/img-original/img/9402_p0.png', width: 1, height: 1,
        }],
      }),
    }),
  });

  assert.equal(revisited.result, 'revisited');
  assert.equal(ctx.statusOf(ctx.pRow), 'available');
  const result = await ctx.resolveCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.equal(result.url, 'https://i.pximg.net/img-original/img/9402_p0.png');
});
