// B12 M5 946（B12-DEBT-10 / R-05、R-06 作品级剩余）：
// 站点层只认「正确端点 + 站点专属缺失信号」，先判传输故障再判正文；
// 多口一致且同批/同运行有真实成功事实才确认缺失，确认后置 unavailable_confirmed；
// 暂时失败写 failed_temporary；恢复成功回 available。
// F-05：本文件只经生产工厂（createWorkExistenceProbe／createWorkProbeWithPort／createWorkStatus），
// 不再导入内部判定函数。
import test from 'node:test';
import assert from 'node:assert/strict';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { classifyOutcome, isConfirmedDeletion } from '../../../src/server/platform/failure.js';
import {
  createWorkExistenceProbe,
  createWorkProbeWithPort,
  createWorkStatus,
} from '../../../src/server/platform/works/work-status.js';
import { createAvailability } from '../../../src/server/platform/works/availability.js';

const IDENTITY = { accountUid: 'acct-1', cookies: 'PHPSESSID=sid-1' };

function observation(overrides) {
  return {
    source: 'P',
    sourcePid: '101',
    endpointCorrect: true,
    status: 200,
    errorKind: null,
    readComplete: true,
    requiresLogin: false,
    headers: {},
    ...overrides,
  };
}

// 真实端口池句柄的最小等价：记录调用方给的口与账号，立即授予指定口。
function fakeAcquire(defaultPort = 11) {
  const calls = [];
  const acquire = (onlyPort, accountUid) => {
    calls.push({ onlyPort, accountUid });
    const port = onlyPort ?? defaultPort;
    return {
      hasEligible: true,
      wait: Promise.resolve({ port, release() {} }),
    };
  };
  acquire.calls = calls;
  return acquire;
}

function fixture(t, {
  probeFor = () => async () => observation(),
  acquire = fakeAcquire(),
  ports = () => [11, 12],
  successEvidence = () => true,
} = {}) {
  const db = openDatabase(':memory:');
  migrate(db);
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
  const rows = {};
  for (const [source, sourcePid] of [['P', '101'], ['Y', '202'], ['D', '303']]) {
    rows[source] = Number(
      db.prepare('INSERT INTO work_source (work_id, source, source_pid) VALUES (?, ?, ?)')
        .run(workId, source, sourcePid).lastInsertRowid,
    );
  }
  t.after(() => db.close());
  const availability = createAvailability(db);
  const workStatus = createWorkStatus({
    availability,
    probe: createWorkProbeWithPort({ probeFor, acquire }),
    ports,
    successEvidence,
  });
  const statusOf = (id) => db.prepare('SELECT status FROM work_source WHERE id = ?').get(id).status;
  return { db, rows, availability, workStatus, statusOf, acquire };
}

function rowOf(ctx, source, sourcePid) {
  return { workSourceId: ctx.rows[source], source, sourcePid };
}

async function settleOnce(t, {
  source = 'P', sourcePid = '101', probe = async () => observation(),
  outcome = 'http_404', works, ports, successEvidence, acquire,
}) {
  const ctx = fixture(t, {
    probeFor: () => probe, ports, successEvidence, acquire,
  });
  const result = await ctx.workStatus.settle(rowOf(ctx, source, sourcePid), {
    outcome, works, port: 11, identity: IDENTITY,
  });
  return { result, status: ctx.statusOf(ctx.rows[source]), ctx };
}

test('946 作品级：http_404 与 source_not_found 都是临时故障，不构成确认删除', () => {
  assert.equal(classifyOutcome('http_404'), 'temporary');
  assert.equal(classifyOutcome('source_not_found'), 'temporary');
  assert.equal(classifyOutcome('no_batch_success'), 'temporary');
  assert.equal(isConfirmedDeletion('http_404'), false);
  assert.equal(isConfirmedDeletion('source_not_found'), false);
});

test('946 作品级 P：404+error:true 判不存在；裸 404／错路由 404／半读／先有 errorKind 都不判', async (t) => {
  const missing = await settleOnce(t, {
    probe: async () => observation({ status: 404, error: true, body: [] }),
  });
  assert.equal(missing.result, 'absent');
  assert.equal(missing.status, 'unavailable_confirmed');

  const bare = await settleOnce(t, {
    probe: async () => observation({ status: 404, error: false, body: [] }),
  });
  assert.equal(bare.result, 'temporary');
  assert.equal(bare.status, 'failed_temporary');

  const wrongRoute = await settleOnce(t, {
    probe: async () => observation({ status: 404, error: true, body: [], endpointCorrect: false }),
  });
  assert.equal(wrongRoute.result, 'temporary');

  const partial = await settleOnce(t, {
    probe: async () => observation({ status: 404, error: true, body: [], readComplete: false }),
  });
  assert.equal(partial.result, 'temporary');

  const transport = await settleOnce(t, {
    probe: async () => observation({ status: 404, error: true, body: [], errorKind: 'timeout' }),
  });
  assert.equal(transport.result, 'temporary');
});

test('946 作品级 P：真实 envelope 经探测面（httpGet→解析→分类）判 present，不是 read_failed', async (t) => {
  const live = { error: false, message: '', body: { illustId: '1107960', id: '1107960', userId: '18026' } };
  const urls = [];
  const httpGet = async (url, options) => {
    urls.push(url);
    assert.equal(options.headers?.cookie, IDENTITY.cookies);
    return {
      ok: true, status: 200, wrongEndpoint: false, errorKind: null,
      headers: { requiresLogin: false }, body: JSON.stringify(live),
    };
  };
  const ctx = fixture(t, {
    probeFor: (identity) => createWorkExistenceProbe({
      originOf: () => 'https://www.pixiv.net',
      httpGet,
      headers: identity?.cookies ? { cookie: identity.cookies } : undefined,
    }).probe,
  });
  const result = await ctx.workStatus.settle(rowOf(ctx, 'P', '1107960'), {
    outcome: 'http_404', port: 11, identity: IDENTITY,
  });
  assert.equal(result, 'present');
  assert.equal(ctx.statusOf(ctx.rows.P), 'available');
  assert.ok(urls.every((url) => url.includes('/ajax/illust/1107960')), urls.join(','));
});

test('946 作品级 P：真实 404 envelope 经探测面判不存在；403/429 challenge 不判缺失', async (t) => {
  const probeWith = (status, body, headers = { requiresLogin: false }) => createWorkExistenceProbe({
    originOf: () => 'https://www.pixiv.net',
    httpGet: async () => ({
      ok: status < 400, status, wrongEndpoint: false, errorKind: null, headers, body,
    }),
  }).probe;

  const missing = await settleOnce(t, {
    probe: probeWith(404, JSON.stringify({ error: true, message: '', body: [] })),
  });
  assert.equal(missing.result, 'absent');

  const challenged = await settleOnce(t, {
    probe: probeWith(403, '{}', { cfMitigated: 'challenge' }),
  });
  assert.equal(challenged.result, 'temporary');
  assert.equal(challenged.status, 'failed_temporary');

  const limited = await settleOnce(t, { probe: probeWith(429, '{}') });
  assert.equal(limited.result, 'temporary');
});

test('946 作品级 P：正文 PID 不匹配不得判 present、不得提前恢复', async (t) => {
  const wrongPid = await settleOnce(t, {
    sourcePid: '9402',
    probe: async () => observation({
      sourcePid: '9402',
      status: 200,
      error: false,
      body: { error: false, body: { id: '9403', illustId: '9403' } },
    }),
  });
  assert.equal(wrongPid.result, 'temporary');
  assert.equal(wrongPid.status, 'failed_temporary');

  const matched = await settleOnce(t, {
    sourcePid: '9402',
    probe: async () => observation({
      sourcePid: '9402',
      status: 200,
      error: false,
      body: { error: false, body: { id: '9402', illustId: '9402' } },
    }),
  });
  assert.equal(matched.result, 'present');
  assert.equal(matched.status, 'available');
});

test('946 作品级 Y：200+[] 是站点缺失信号（不是 ok）；非空且 id 匹配才算存在', async (t) => {
  const empty = await settleOnce(t, {
    source: 'Y', sourcePid: '202', outcome: 'ok', works: [],
    probe: async () => observation({ source: 'Y', sourcePid: '202', status: 200, works: [] }),
  });
  assert.equal(empty.result, 'absent');
  assert.equal(empty.status, 'unavailable_confirmed');

  const present = await settleOnce(t, {
    source: 'Y', sourcePid: '202', outcome: 'http_404',
    probe: async () => observation({ source: 'Y', sourcePid: '202', status: 200, works: [{ id: 202 }] }),
  });
  assert.equal(present.result, 'present');

  const mismatch = await settleOnce(t, {
    source: 'Y', sourcePid: '202', outcome: 'http_404',
    probe: async () => observation({ source: 'Y', sourcePid: '202', status: 200, works: [{ id: 999 }] }),
  });
  assert.equal(mismatch.result, 'temporary');

  const transport = await settleOnce(t, {
    source: 'Y', sourcePid: '202', outcome: 'ok', works: [],
    probe: async () => observation({
      source: 'Y', sourcePid: '202', status: 200, errorKind: 'timeout', works: [],
    }),
  });
  assert.equal(transport.result, 'temporary');
});

test('946 作品级 D：404+RecordNotFound 判不存在；裸 404／403 挑战／封禁不判', async (t) => {
  const missing = await settleOnce(t, {
    source: 'D', sourcePid: '303', outcome: 'ok', works: [],
    probe: async () => observation({
      source: 'D', sourcePid: '303', status: 404, body: { message: 'ActiveRecord::RecordNotFound' },
    }),
  });
  assert.equal(missing.result, 'absent');

  const bare = await settleOnce(t, {
    source: 'D', sourcePid: '303',
    probe: async () => observation({ source: 'D', sourcePid: '303', status: 404, body: { message: '' } }),
  });
  assert.equal(bare.result, 'temporary');

  const challenge = await settleOnce(t, {
    source: 'D', sourcePid: '303',
    probe: async () => observation({
      source: 'D', sourcePid: '303', status: 403, headers: { cfMitigated: 'challenge' },
    }),
  });
  assert.equal(challenge.result, 'temporary');

  const banned = await settleOnce(t, {
    source: 'D', sourcePid: '303',
    probe: async () => observation({
      source: 'D', sourcePid: '303', status: 200, body: { id: 303, is_banned: true },
    }),
  });
  assert.equal(banned.result, 'temporary');

  const present = await settleOnce(t, {
    source: 'D', sourcePid: '303',
    probe: async () => observation({
      source: 'D', sourcePid: '303', status: 200, body: { id: 303, file_url: 'https://d/x.png' },
    }),
  });
  assert.equal(present.result, 'present');
});

test('946 作品级：多口一致才确认缺失；任一口存在或不可判都不置失效', async (t) => {
  const missingProbe = async () => observation({ status: 404, error: true, body: [] });
  const allMissing = await settleOnce(t, { probe: missingProbe });
  assert.equal(allMissing.result, 'absent');
  assert.deepEqual(allMissing.ctx.acquire.calls, [
    { onlyPort: 11, accountUid: 'acct-1' },
    { onlyPort: 12, accountUid: 'acct-1' },
  ]);

  const onePresent = await settleOnce(t, {
    probe: async ({ egress }) => (egress.port === 12
      ? observation({ status: 200, error: false, body: { error: false, body: { id: '101' } } })
      : observation({ status: 404, error: true, body: [] })),
  });
  assert.equal(onePresent.result, 'present');

  const oneTimeout = await settleOnce(t, {
    probe: async ({ egress }) => (egress.port === 12
      ? observation({ status: 0, errorKind: 'timeout' })
      : observation({ status: 404, error: true, body: [] })),
  });
  assert.equal(oneTimeout.result, 'temporary');

  const noPort = await settleOnce(t, { probe: missingProbe, ports: () => [] });
  assert.equal(noPort.result, 'temporary');
});

test('946 作品级：Y 与 D 的 200+[] 都进缺失探测；P 的 200+[] 不是缺失信号', async (t) => {
  const pEmpty = await settleOnce(t, {
    source: 'P', sourcePid: '101', outcome: 'ok', works: [],
    probe: async () => observation({ status: 200, error: false, body: { error: false, body: [] } }),
  });
  assert.equal(pEmpty.result, 'temporary');
  assert.deepEqual(pEmpty.ctx.acquire.calls, []);

  for (const [source, sourcePid] of [['Y', '202'], ['D', '303']]) {
    const empty = await settleOnce(t, {
      source, sourcePid, outcome: 'ok', works: [],
      probe: async () => (source === 'Y'
        ? observation({ source, sourcePid, status: 200, works: [] })
        : observation({
          source, sourcePid, status: 404, body: { message: 'ActiveRecord::RecordNotFound' },
        })),
    });
    assert.equal(empty.result, 'absent', `${source} 200+[]`);
    assert.ok(empty.ctx.acquire.calls.length > 0, `${source} 必须进探测`);
  }

  const timeout = await settleOnce(t, {
    source: 'D', sourcePid: '303', outcome: 'timeout', works: [],
    probe: async () => observation({ source: 'D', sourcePid: '303', status: 0, errorKind: 'timeout' }),
  });
  assert.equal(timeout.result, 'temporary');
  assert.deepEqual(timeout.ctx.acquire.calls, []);
});

test('946 作品级：无同批成功证据不置失效；有同批成功才确认', async (t) => {
  const missingProbe = async () => observation({ status: 404, error: true, body: [] });
  const noEvidence = await settleOnce(t, {
    probe: missingProbe, successEvidence: () => false,
  });
  assert.equal(noEvidence.result, 'temporary');
  assert.equal(noEvidence.status, 'failed_temporary');
  assert.deepEqual(noEvidence.ctx.acquire.calls, []);

  const withEvidence = await settleOnce(t, {
    probe: missingProbe, successEvidence: () => true,
  });
  assert.equal(withEvidence.result, 'absent');
  assert.equal(withEvidence.status, 'unavailable_confirmed');
});

test('946 作品级：确认串复用初查身份与原口，备用口按 accountUid 过滤', async (t) => {
  const acquire = fakeAcquire();
  const portArgs = [];
  const seenHeaders = [];
  const httpGet = async (url, options) => {
    seenHeaders.push(options.headers);
    return {
      ok: false, status: 404, wrongEndpoint: false, errorKind: null,
      headers: {}, body: JSON.stringify({ error: true, message: '', body: [] }),
    };
  };
  const ctx = fixture(t, {
    acquire,
    ports: (accountUid, originalPort) => {
      portArgs.push({ accountUid, originalPort });
      return originalPort != null ? [originalPort, 12] : [12];
    },
    probeFor: (identity) => createWorkExistenceProbe({
      originOf: () => 'https://www.pixiv.net',
      httpGet,
      headers: identity?.cookies ? { cookie: identity.cookies } : undefined,
    }).probe,
  });
  const result = await ctx.workStatus.settle(rowOf(ctx, 'P', '101'), {
    outcome: 'http_404', port: 11, identity: IDENTITY,
  });
  assert.equal(result, 'absent');
  assert.deepEqual(portArgs, [{ accountUid: 'acct-1', originalPort: 11 }]);
  assert.deepEqual(acquire.calls, [
    { onlyPort: 11, accountUid: 'acct-1' },
    { onlyPort: 12, accountUid: 'acct-1' },
  ]);
  assert.equal(seenHeaders.length, 2);
  assert.ok(seenHeaders.every((headers) => headers?.cookie === IDENTITY.cookies));
});

test('946 作品级状态机：确认缺失写 unavailable_confirmed；暂时失败写 failed_temporary；恢复回 available', async (t) => {
  const ctx = fixture(t);
  const pRow = rowOf(ctx, 'P', '101');
  const yRow = rowOf(ctx, 'Y', '202');

  ctx.availability.confirmSourceDeletion(ctx.rows.P, { outcome: 'source_confirmed_deleted' });
  assert.equal(ctx.statusOf(ctx.rows.P), 'unavailable_confirmed');

  ctx.availability.markTemporaryFailure(ctx.rows.Y, { outcome: 'timeout' });
  assert.equal(ctx.statusOf(ctx.rows.Y), 'failed_temporary');

  ctx.workStatus.recover(yRow);
  assert.equal(ctx.statusOf(ctx.rows.Y), 'available');

  ctx.workStatus.recover(pRow);
  assert.equal(ctx.statusOf(ctx.rows.P), 'available');
});
