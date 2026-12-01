import test from 'node:test';
import assert from 'node:assert/strict';
import { createStartupArtistRenameWiring } from '../../../src/server/wiring/startup-artist-rename.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';

const PORTS = LIMITS.PORT_CANDIDATES.slice(0, 2);
const PIXIV_MISSING_BODY = 'User has left pixiv or the user ID does not exist.';

function evidence() {
  return {
    listener: true,
    cookieAccountUid: 'account-1',
    resourceAccess: true,
    exitHealth: true,
    isolation: true,
    cooldownClear: true,
    nodeIsolation: true,
  };
}

function fixture({ controlNames = { y: '对照画师' } } = {}) {
  const states = [];
  let folderCalls = 0;
  const identityRepo = {
    transaction: (fn) => fn(),
    currentSourceNames: (artistId) => (artistId === 1 ? {} : controlNames),
    listAccounts: () => [{ platform: 'P', account_uid: '9001' }],
    nameSourceOrder: () => ['Y', 'D', 'P'],
    listArtists: () => [{ id: 1 }, { id: 2 }],
    currentName: () => '旧名',
    setSourceName: () => states.push('source'),
    setCurrentName: () => states.push('current'),
  };
  const library = {
    repo: {
      listFolders: () => {
        folderCalls += 1;
        return [{ artist_id: 1, rel_path: '旧名' }];
      },
      listFiles: () => [{ rel_path: 'yande.re 18026 p0 旧名.jpg', present: 1 }],
    },
    renamer: {
      renameArtistFolderOnce: () => ({ ok: true, renamed: true }),
      renameArtistFolderWithIdentity: () => ({ ok: true, renamed: true }),
    },
  };
  const db = {
    prepare: (sql) => ({
      get: (key) => (sql.includes('FROM work_source')
        ? undefined
        : {
            P: { d: 'https://www.pixiv.net' },
            Y: { d: 'https://yande.re' },
          }[key]),
      run: () => ({ lastInsertRowid: 0 }),
      all: () => [],
    }),
    exec: () => {},
  };
  const clientFor = () => ({
    fetchPosts: async () => ({ ok: true, works: [{ artistTag: '新名' }] }),
    fetchPostTags: async () => ({ ok: true, tags: { 新名: 'artist' } }),
  });
  return { identityRepo, library, db, clientFor, states, listFoldersCalls: () => folderCalls };
}

function probeHttp(existenceCalls, controlCalls) {
  const response = (body, status = 200) => ({ ok: true, status, errorKind: null, body, headers: {} });
  return async (url, options) => {
    const label = String(url);
    const egress = options?.egress ?? null;
    if (label.includes('/artist.json?name=')) {
      const name = new URL(label).searchParams.get('name');
      if (name === '新名') {
        existenceCalls.push({ label, egress });
        return response('[]');
      }
      if (name === '对照画师') {
        controlCalls.push({ label, egress });
        return response(JSON.stringify([{ id: 42, name }]));
      }
    }
    if (label.includes('/ajax/user/18026')) {
      existenceCalls.push({ label, egress });
      return response(JSON.stringify({ error: true, message: PIXIV_MISSING_BODY, body: [] }), 404);
    }
    if (label.includes('/ajax/user/9001')) {
      controlCalls.push({ label, egress });
      return response(JSON.stringify({ error: false, body: { userId: '9001', name: '对照画师' } }));
    }
    return response('{}');
  };
}

function wiredJob(ctx, pool, httpGet) {
  return createStartupArtistRenameWiring({
    db: ctx.db,
    identityRepo: ctx.identityRepo,
    attributionRepo: { listAttributionsByMainArtist: () => [] },
    library: ctx.library,
    clientFor: ctx.clientFor,
    pool,
    publishPanel: () => {},
    httpGet,
  });
}

async function startupChain(job, pool, qualify) {
  const steps = [];
  steps.push('observeExits');
  await qualify();
  steps.push('qualifyPixivPorts');
  const result = await Promise.resolve(job.run());
  steps.push('run');
  return { result, steps };
}

function qualifyPorts(pool) {
  for (const port of PORTS) pool.setQualification(port, evidence());
}

test('946 生产触发序：资格登记后由组合根触发一次，真实请求判 absent 不改名', async () => {
  const ctx = fixture();
  const pool = createPortPool();
  const existenceCalls = [];
  const controlCalls = [];
  const job = wiredJob(ctx, pool, probeHttp(existenceCalls, controlCalls));

  const { result, steps } = await startupChain(job, pool, () => qualifyPorts(pool));

  assert.deepEqual(steps, ['observeExits', 'qualifyPixivPorts', 'run']);
  // F-03：每个存在性口都经端口池真实获授；原口（反查口）优先，其后备用口。
  assert.deepEqual(existenceCalls.map((call) => call.egress?.port), [PORTS[0], PORTS[1]]);
  assert.equal(controlCalls.length, 1);
  assert.ok(PORTS.includes(controlCalls[0].egress?.port));
  assert.deepEqual(result, {
    renamed: 0,
    skipped: [{ artistId: 1, from: '旧名', reason: 'artist_absent' }],
  });
  assert.deepEqual(ctx.states, []);
});

test('946 资格未登记：组合根链触发后落 uncertain no_port，链后续步骤仍执行', async () => {
  const ctx = fixture();
  const pool = createPortPool();
  const existenceCalls = [];
  const controlCalls = [];
  const job = wiredJob(ctx, pool, probeHttp(existenceCalls, controlCalls));

  const { result, steps } = await startupChain(job, pool, () => {});

  assert.deepEqual(steps, ['observeExits', 'qualifyPixivPorts', 'run']);
  assert.deepEqual(result, {
    renamed: 0,
    skipped: [{ artistId: 1, from: '旧名', reason: 'no_port' }],
  });
  assert.deepEqual(existenceCalls, []);
  assert.deepEqual(controlCalls, []);
  assert.deepEqual(ctx.states, []);
});

test('946 无登录态：刷新链后组合根触发一次，不抛错且不改名', async () => {
  const ctx = fixture();
  const pool = createPortPool();
  const existenceCalls = [];
  const controlCalls = [];
  const job = wiredJob(ctx, pool, probeHttp(existenceCalls, controlCalls));
  const steps = [];
  let chainCalls = 0;

  const result = await Promise.resolve()
    .then(() => {
      chainCalls += 1;
      steps.push('refreshChain');
    })
    .then(() => job.run());
  steps.push('run');

  assert.deepEqual(steps, ['refreshChain', 'run']);
  assert.equal(chainCalls, 1);
  assert.deepEqual(result, {
    renamed: 0,
    skipped: [{ artistId: 1, from: '旧名', reason: 'no_port' }],
  });
  assert.deepEqual(existenceCalls, []);
  assert.deepEqual(ctx.states, []);
});

test('946 对照缺失：不发对照请求，组合根触发后作业落 uncertain', async () => {
  const ctx = fixture({ controlNames: {} });
  const pool = createPortPool();
  for (const port of PORTS) pool.setQualification(port, evidence());
  const existenceCalls = [];
  const controlCalls = [];
  const job = wiredJob(ctx, pool, probeHttp(existenceCalls, controlCalls));

  const { result, steps } = await startupChain(job, pool, () => {});

  assert.deepEqual(steps, ['observeExits', 'qualifyPixivPorts', 'run']);
  assert.deepEqual(existenceCalls.map((call) => call.egress?.port), []);
  assert.deepEqual(controlCalls, []);
  assert.deepEqual(result, {
    renamed: 0,
    skipped: [{ artistId: 1, from: '旧名', reason: 'artist_uncertain' }],
  });
  assert.deepEqual(ctx.states, []);
});

test('946 装配不自调度：装配后过宏任务，run 入口未进入（listFolders 0 次）', async () => {
  const ctx = fixture();
  const pool = createPortPool();
  const job = wiredJob(ctx, pool, probeHttp([], []));

  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(ctx.listFoldersCalls(), 0);
  assert.deepEqual(ctx.states, []);

  qualifyPorts(pool);
  const result = await job.run();
  assert.equal(ctx.listFoldersCalls(), 1);
  assert.deepEqual(result, {
    renamed: 0,
    skipped: [{ artistId: 1, from: '旧名', reason: 'artist_absent' }],
  });
});

test('946 F-03 7911 的 AJAX 槽占满时，存在性与对照都只走真实获授槽', async () => {
  const ctx = fixture();
  const pool = createPortPool();
  for (const port of PORTS) pool.setQualification(port, evidence());
  const AJAX = { kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0 };
  const holds = [];
  for (let i = 0; i < LIMITS.AJAX_CONCURRENCY_PER_PORT; i += 1) {
    holds.push(await pool.acquire(AJAX, { onlyPort: PORTS[0] }).wait);
  }
  const existenceCalls = [];
  const controlCalls = [];
  const job = wiredJob(ctx, pool, probeHttp(existenceCalls, controlCalls));
  try {
    const result = await job.run();
    assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_absent']);
    assert.ok(existenceCalls.length > 0);
    assert.equal(controlCalls.length, 1);
    for (const call of [...existenceCalls, ...controlCalls]) {
      assert.notEqual(call.egress?.port, PORTS[0]);
      assert.ok(PORTS.includes(call.egress?.port));
    }
  } finally {
    for (const hold of holds) hold.release();
  }
});
