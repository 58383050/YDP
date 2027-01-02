import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { bootstrapDatabase } from '../../../src/server/db-bootstrap.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createStartupRefresh } from '../../../src/server/platform/refresh.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createCacheGovernor } from '../../../src/server/platform/cache-governor.js';
import { A, B } from '../library/_fixture.js';
import { fixture } from '../identity/_startup-source-discovery-fixture.mjs';

function qual(accountUid) {
  return {
    listener: true,
    cookieAccountUid: accountUid,
    cookies: `PHPSESSID=${accountUid}_sid`,
    resourceAccess: true,
    exitHealth: true,
    isolation: true,
    nodeIsolation: true,
    cooldownClear: true,
  };
}

test('desktop bootstrap restores wal_autocheckpoint and checkpoints WAL immediately when quick_check passes', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-wal-boot-'));
  let bootDb = null;
  t.after(() => {
    try { bootDb?.close(); } catch {}
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10 });
  });
  const config = {
    dataDir: dir,
    dbFile: path.join(dir, 'r275.db'),
    libraryRoot: path.join(dir, 'library'),
  };

  // Seed a migrated DB with real uncheckpointed WAL frames.
  const seed = openDatabase(config.dbFile);
  migrate(seed);
  seed.exec('PRAGMA wal_autocheckpoint = 0');
  seed.exec("INSERT INTO artist(id, source_names, status) VALUES (1, '{}', 'confirmed')");
  // Leave WAL populated by closing without truncating via a separate writer or keeping frames.
  const walBefore = fs.existsSync(`${config.dbFile}-wal`) ? fs.statSync(`${config.dbFile}-wal`).size : 0;
  seed.close();

  const boot = await bootstrapDatabase({ config, desktop: true });
  bootDb = boot.db;

  assert.equal(boot.mode, 'normal');
  assert.ok(boot.checkpoint > 0, `expected positive default checkpoint, got ${boot.checkpoint}`);
  assert.equal(
    boot.db.prepare('PRAGMA wal_autocheckpoint').get().wal_autocheckpoint,
    0,
    'wal_autocheckpoint should be paused only while quick_check runs',
  );

  // Write a row while quick_check is pending so the WAL definitely has uncheckpointed frames.
  boot.db.exec("INSERT INTO artist(id, source_names, status) VALUES (2, '{}', 'confirmed')");
  assert.ok(fs.statSync(`${config.dbFile}-wal`).size > 0 || walBefore > 0);

  const ok = await boot.startVerification();
  assert.equal(ok, true);

  // Immediately after quick_check passes (before any background restoreCircleIndex finishes),
  // wal_autocheckpoint must already be restored and uncheckpointed WAL frames checkpointed.
  assert.equal(
    boot.db.prepare('PRAGMA wal_autocheckpoint').get().wal_autocheckpoint,
    boot.checkpoint,
    'wal_autocheckpoint must be restored as soon as verification passes',
  );
  const cp = boot.db.prepare('PRAGMA wal_checkpoint(PASSIVE)').get();
  assert.equal(cp.busy, 0, 'no stale reader should block WAL checkpoint after verification');
  assert.equal(cp.checkpointed, cp.log, 'all WAL frames should be checkpointed');
});

test('pixivAuthorization exposes all active accounts and startup refresh spreads ajax across all qualified ports', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-pixiv-refresh-'));
  const db = openDatabase(path.join(dir, 'r275.db'));
  t.after(() => {
    try { db.close(); } catch {}
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10 });
  });
  migrate(db);

  const accounts = createAccountRepository(db);
  for (const uid of ['101', '102', '103']) {
    accounts.upsertAccount({ platform: 'P', accountUid: uid, platformUsername: `u${uid}`, now: 1 });
  }
  // Seed 3 managed Pixiv artists to refresh.
  for (const [id, uid] of [[1, '9001'], [2, '9002'], [3, '9003']]) {
    db.prepare("INSERT INTO artist(id, source_names, status) VALUES (?, '{}', 'confirmed')").run(id);
    db.prepare(
      "INSERT INTO account(artist_id, platform, account_uid, display_name, status) VALUES (?, 'P', ?, ?, 'active')",
    ).run(id, uid, `artist-${uid}`);
  }

  let clock = 10_000;
  const pool = createPortPool({ now: () => clock });
  pool.setQualification(7911, qual('101'));
  pool.setQualification(7912, qual('102'));
  pool.setQualification(7913, qual('103'));

  const login = {
    cookiesFor: (_, uid) => `PHPSESSID=${uid}_sid`,
    markSessionInvalid: () => {},
  };
  const auth = createAuthorization({ db, login, ports: pool });

  // pixivAuthorization must carry all active detailAccountUids so refresh/identity don't funnel onto port 7911.
  const resolved = auth.pixivAuthorization();
  assert.deepEqual(resolved.detailAccountUids, ['101', '102', '103']);

  const catalogPorts = [];
  const detailPorts = [];
  const client = {
    origin: 'https://www.pixiv.net',
    async fetchProfileAll(uid, { egress }) {
      catalogPorts.push(egress.port);
      return { ok: true, outcome: 'ok', illustIds: [`${uid}1`, `${uid}2`] };
    },
    async fetchIllustPages(id, { egress }) {
      detailPorts.push(egress.port);
      return {
        ok: true,
        outcome: 'ok',
        pages: [{ urls: { original: `https://i.pximg.net/${id}_p0.jpg` }, width: 100, height: 100 }],
      };
    },
    async fetchIllust(id, { egress }) {
      detailPorts.push(egress.port);
      return { ok: true, outcome: 'ok', illust: { id, pageCount: 1, tags: [] } };
    },
  };
  const clients = () => client;
  const records = createRecordFetcher({ pool, clients });
  const governor = createCacheGovernor({ db, dataDir: dir });
  const refresh = createStartupRefresh({
    db,
    login,
    authorization: auth.pixivAuthorization,
    clients,
    pool,
    governor,
    backfill: { runBackfill: async (_, fn) => ({ total: (await fn()).length }) },
    records,
    publish: () => {},
    journal: { read: () => [], append: () => {} },
    now: () => clock,
  });

  // Advance virtual clock periodically if any port enters 1600ms ajax interval.
  const ticker = setInterval(() => { clock += 1600; }, 5);
  t.after(() => clearInterval(ticker));

  const done = await refresh.startRound().done;
  assert.equal(done.completed.length, 3);
  assert.ok(
    new Set(catalogPorts).size >= 2,
    `expected catalog ajax to spread across >=2 ports, got ${JSON.stringify(catalogPorts)}`,
  );
  assert.ok(
    new Set(detailPorts).size >= 2,
    `expected detail ajax to spread across >=2 ports, got ${JSON.stringify(detailPorts)}`,
  );
});

test('unscoped ajax and record-fetcher fetchIllust spread across idle qualified ports instead of funneling to 7911', async t => {
  let clock = 50_000;
  const pool = createPortPool({ now: () => clock });
  pool.setQualification(7911, qual('101'));
  pool.setQualification(7912, qual('102'));
  pool.setQualification(7913, qual('103'));
  t.after(() => {
    clock += 100_000;
    for (const p of [7911, 7912, 7913]) pool.setQualification(p, {});
  });

  // Part A: Unscoped ajax tasks (e.g. artist-rename-startup) acquired concurrently must pick all 3 idle ports.
  const handles = [
    pool.acquire({ kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0 }),
    pool.acquire({ kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0 }),
    pool.acquire({ kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0 }),
  ];
  let grants;
  try {
    grants = await Promise.race([
      Promise.all(handles.map(h => h.wait)),
      new Promise((_, reject) => setTimeout(() => reject(new Error('unscoped_ajax_funneled_to_single_port')), 300)),
    ]);
  } catch (err) {
    for (const h of handles) {
      h.cancel();
      h.wait.then(g => g.release({ ok: true })).catch(() => {});
    }
    throw err;
  }
  const unscopedPorts = grants.map(g => g.port).sort((a, b) => a - b);
  for (const g of grants) g.release({ ok: true });
  assert.deepEqual(unscopedPorts, [7911, 7912, 7913]);

  // Part B: multi-work fetchIllustRecords must spread across all 3 qualified ports in detailAccountUids
  // while keeping each work's fetchIllust follow-up pinned to the port that fetched its pages (221 contract).
  clock += 5000;
  const pagesPorts = new Map();
  const illustPorts = new Map();
  const client = {
    origin: 'https://www.pixiv.net',
    async fetchIllustPages(id, { egress }) {
      pagesPorts.set(id, egress.port);
      return { ok: true, outcome: 'ok', pages: [{ urls: { original: `https://i.pximg.net/${id}.jpg` }, width: 10, height: 10 }] };
    },
    async fetchIllust(id, { egress }) {
      illustPorts.set(id, egress.port);
      return { ok: true, outcome: 'ok', illust: { id, pageCount: 1, tags: [] } };
    },
  };
  const records = createRecordFetcher({ pool, clients: () => client });
  const pending = records.fetchIllustRecords('P', '9001', ['555', '556', '557'], '101', ['101', '102', '103']);
  await new Promise(r => setTimeout(r, 30));
  clock += 2000;
  for (const p of [7911, 7912, 7913]) pool.tick?.(clock);
  const result = await Promise.race([
    pending,
    new Promise((_, reject) => setTimeout(() => reject(new Error('fetchIllust_stalled_on_single_port')), 2500)),
  ]);
  assert.equal(result.length, 3);
  assert.deepEqual([...pagesPorts.values()].sort((a, b) => a - b), [7911, 7912, 7913]);
  for (const id of ['555', '556', '557']) {
    assert.equal(illustPorts.get(id), pagesPorts.get(id), `fetchIllust(${id}) must stay pinned to its pages port`);
  }
});

test('startup-identity spreads Pixiv ajax lookups across all qualified Pixiv ports', async t => {
  let clock = 100_000;
  const pool = createPortPool({ now: () => clock });
  const f = await fixture(
    t,
    url => [200, { error: false, body: { id: url.split('/').at(-1), userId: '610' } }],
    {
      pool,
      pixivAuthorization: () => auth.pixivAuthorization(),
      wait: async () => assert.fail('unexpected backoff wait'),
    },
  );
  const accounts = createAccountRepository(f.db);
  for (const uid of ['101', '102']) {
    accounts.upsertAccount({ platform: 'P', accountUid: uid, platformUsername: uid, now: 1 });
  }
  const login = { cookiesFor: (_, uid) => `PHPSESSID=${uid}_sid` };
  const auth = createAuthorization({ db: f.db, login, ports: pool });
  pool.setQualification(7911, qual('101'));
  pool.setQualification(7912, qual('102'));

  await f.seed({ artist: { '61 p0 artist.jpg': A, '62 p0 artist.jpg': B } });

  const ticker = setInterval(() => { clock += 1600; }, 5);
  t.after(() => clearInterval(ticker));

  await f.run();
  const usedPorts = new Set(f.egress.filter(([p]) => p === 'P').map(([, port]) => port));
  assert.equal(
    usedPorts.size,
    2,
    `expected startup-identity Pixiv lookups to use both 7911 and 7912, got ${JSON.stringify(f.egress)}`,
  );
});
