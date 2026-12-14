import test from 'node:test';
import assert from 'node:assert/strict';

import { startArtistRenameAtStartup } from '../../../src/server/wiring/artist-rename-startup.js';
import { createStartupArtistRenameWiring } from '../../../src/server/wiring/startup-artist-rename.js';
import { createArtistExistenceWiring } from '../../../src/server/wiring/artist-existence-control.js';
import { createArtistRenameLookup } from '../../../src/server/identity/artist-rename-service.js';
import { confirmArtistAbsence } from '../../../src/server/identity/artist-existence.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';

const EVIDENCE = {
  listener: true,
  cookieAccountUid: 'account-1',
  resourceAccess: true,
  exitHealth: true,
  isolation: true,
  cooldownClear: true,
  nodeIsolation: true,
};

const AJAX = { kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0 };

function yFixture() {
  return {
    identityRepo: {
      transaction: (fn) => fn(),
      nameSourceOrder: () => ['Y', 'D', 'P'],
      currentSourceNames: () => ({}),
      currentName: () => '旧名',
      setSourceName: () => {},
      setCurrentName: () => {},
      listArtists: () => [{ id: 1 }],
      listAccounts: () => [],
    },
    library: {
      repo: {
        listFolders: () => [{ artist_id: 1, rel_path: '旧名' }],
        listFiles: () => [{ rel_path: 'yande.re 202 旧名.jpg', present: 1 }],
      },
      renamer: { renameArtistFolderWithIdentity: () => ({ ok: true, renamed: true }) },
    },
  };
}

function yClients(lookupPorts) {
  return () => ({
    fetchPostTags: async ({ egress }) => {
      lookupPorts.push(egress?.port ?? null);
      return { ok: true, tags: { NewY: 'artist', scenery: 'general' } };
    },
  });
}

test('946 r8 F-03 存在性按池候选口逐口探测，首口为反查获授端口', async () => {
  const ctx = yFixture();
  const grants = [7912];
  const acquired = [];
  const pool = {
    acquire(task, { onlyPort = null } = {}) {
      const port = onlyPort ?? grants.shift();
      acquired.push(port);
      return { wait: Promise.resolve({ port, release() {} }) };
    },
    existencePorts: () => [7911, 7912],
  };
  const lookupPorts = [];
  const probePorts = [];
  const job = startArtistRenameAtStartup({
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    clients: yClients(lookupPorts),
    pool,
    publish: () => {},
    observations: new Map(),
    probe: async ({ onlyPort }) => {
      probePorts.push(onlyPort);
      return { verdict: 'absent' };
    },
    control: async () => ({ verdict: 'present' }),
    findControls: () => [{ platform: 'Y', name: 'ControlY' }],
  });

  const result = await job.run();

  assert.deepEqual(acquired, [7912]);
  assert.deepEqual(lookupPorts, [7912]);
  assert.deepEqual(probePorts, [7912, 7911]);
  assert.deepEqual(result, {
    renamed: 0,
    skipped: [{ artistId: 1, from: '旧名', reason: 'artist_absent' }],
  });
});

test('946 r8 F-03 真实池：占满 7911 的 AJAX 槽后，首口仍为反查口', async () => {
  const ctx = yFixture();
  let now = 0;
  const pool = createPortPool({ now: () => now });
  for (const port of LIMITS.PORT_CANDIDATES.slice(0, 5)) pool.setQualification(port, EVIDENCE);
  const holds = [];
  for (let i = 0; i < LIMITS.AJAX_CONCURRENCY_PER_PORT; i += 1) {
    holds.push(await pool.acquire(AJAX, { onlyPort: 7911 }).wait);
    now += LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS;
  }
  const lookupPorts = [];
  const probePorts = [];
  const job = startArtistRenameAtStartup({
    markUnavailable: () => {},
    identityRepo: ctx.identityRepo,
    library: ctx.library,
    clients: yClients(lookupPorts),
    pool,
    publish: () => {},
    observations: new Map(),
    probe: async ({ onlyPort }) => {
      probePorts.push(onlyPort);
      return { verdict: 'absent' };
    },
    control: async () => ({ verdict: 'present' }),
    findControls: () => [{ platform: 'Y', name: 'ControlY' }],
  });

  try {
    const result = await job.run();
    assert.deepEqual(lookupPorts, [7912]);
    assert.equal(probePorts[0], 7912);
    assert.equal(probePorts.includes(7911), false);
    assert.deepEqual(result, {
      renamed: 0,
      skipped: [{ artistId: 1, from: '旧名', reason: 'artist_absent' }],
    });
  } finally {
    for (const hold of holds) hold.release();
  }
});

test('946 r8 W-01 对照按 artistId 排除目标，不得选中目标自己', async () => {
  const names = { 1: { y: 'OldY' }, 2: { y: 'ControlY' } };
  const identityRepo = {
    transaction: (fn) => fn(),
    nameSourceOrder: () => ['Y', 'D', 'P'],
    currentSourceNames: (artistId) => names[artistId] ?? {},
    listArtists: () => [{ id: 1 }, { id: 2 }],
    listAccounts: () => [],
    currentName: () => 'OldY',
    setSourceName: () => {},
    setCurrentName: () => {},
  };
  const library = {
    repo: {
      listFolders: () => [{ artist_id: 1, rel_path: 'OldY' }],
      listFiles: () => [{ rel_path: 'yande.re 202 OldY.jpg', present: 1 }],
    },
    renamer: { renameArtistFolderWithIdentity: () => ({ ok: true, renamed: true }) },
  };
  const requests = [];
  const httpGet = async (url) => {
    const parsed = new URL(url);
    const name = parsed.searchParams.get('name');
    requests.push({ path: parsed.pathname, name });
    const body = name === 'NewY' ? '[]' : JSON.stringify([{ id: 9, name }]);
    return { ok: true, status: 200, errorKind: null, body, headers: {} };
  };
  const job = createStartupArtistRenameWiring({
    db: {
      prepare: (sql) => ({
        get: () => (sql.includes('FROM work_source') ? undefined : { d: 'https://yande.re' }),
        run: () => ({ lastInsertRowid: 0 }),
        all: () => [],
      }),
      exec: () => {},
    },
    identityRepo,
    attributionRepo: { listAttributionsByMainArtist: () => [] },
    library,
    clientFor: () => ({ fetchPostTags: async () => ({ ok: true, tags: { NewY: 'artist' } }) }),
    pool: {
      acquire: () => ({ wait: Promise.resolve({ port: 7912, release() {} }) }),
      existencePorts: () => [7912],
    },
    publishPanel: () => {},
    httpGet,
  });

  const result = await job.run();

  assert.deepEqual(requests.filter((item) => item.name !== 'NewY'), [
    { path: '/artist.json', name: 'ControlY' },
  ]);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_absent']);
});

test('946 r8 W-02 存在性口数上限由端口池单一导出', async () => {
  const { EXISTENCE_PORT_COUNT } = await import('../../../src/server/platform/port-existence.js');
  assert.equal(EXISTENCE_PORT_COUNT, 1 + LIMITS.MAX_ALTERNATE_PORTS);

  const checked = [];
  const result = await confirmArtistAbsence({
    probe: async ({ egress }) => {
      checked.push(egress?.port ?? null);
      return { verdict: 'absent' };
    },
    control: async () => ({ verdict: 'present' }),
    target: { platform: 'Y', name: 'gone' },
    controls: [{ platform: 'Y', name: 'ctl' }],
    ports: [7911],
  });

  assert.deepEqual(checked, [null]);
  assert.equal(result.verdict, 'absent');
});

test('946 r8 W-04 反查结果只在顶层携带获授端口', async () => {
  const lookup = createArtistRenameLookup({
    clientFor: () => ({ fetchPostTags: async () => ({ ok: true, tags: { NewY: 'artist' } }) }),
    observations: new Map(),
  });
  const y = await lookup.resolveNames({ source: 'Y', workId: '202', egress: { kind: 'port', port: 7912 } });
  assert.equal(y.port, 7912);
  assert.equal('observation' in y, false);

  const pixiv = createArtistRenameLookup({
    clientFor: () => ({
      fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '1104', artistName: 'OldGood' } }),
      fetchUser: async () => ({ ok: true, user: { name: 'NewGood' } }),
    }),
    observations: new Map(),
  });
  const p = await pixiv.resolveNames({ source: 'P', workId: '1104', egress: { kind: 'port', port: 7913 } });
  assert.equal(p.port, 7913);
  assert.equal(p.observation?.verdict, 'present');
  assert.equal(p.observation?.reason, 'user_id_match');
});

test('946 r8 W-04 对照查询只走真实路径，不再自选对照', async () => {
  const seen = [];
  const wiring = createArtistExistenceWiring({
    originOf: () => 'https://example.test',
    httpGet: async (url, options) => {
      seen.push({ url, egress: options?.egress });
      return { ok: true, status: 200, errorKind: null, body: '[]', headers: {} };
    },
    acquireExistencePort: () => ({ hasEligible: true, wait: Promise.resolve({ port: 7911, release() {} }) }),
    observations: new Map(),
  });

  const result = await wiring.control({ platform: 'Y', name: 'ctl' });

  assert.equal(result.verdict, 'absent');
  assert.deepEqual(seen.map((item) => item.egress), [{ kind: 'port', port: 7911 }]);
});
