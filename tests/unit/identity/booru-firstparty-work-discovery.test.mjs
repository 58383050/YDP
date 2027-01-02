import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { discoverBooruByFirstPartyWorks } from '../../../src/server/identity/booru-work-discovery.js';

function setupDb(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => {
    try { db.close(); } catch {}
  });
  const identityRepo = createIdentityRepository(db);
  db.prepare(`INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b1', 'incremental', 'open', 1000)`).run();
  const roundId = db.prepare('SELECT id FROM crawl_round WHERE batch_id = ?').get('b1').id;
  return { db, identityRepo, roundId };
}

function seedArtist(db, identityRepo, roundId, { name, pixivUid, works }) {
  const artistId = registerArtist(identityRepo);
  identityRepo.addName({ artistId, name, kind: 'current' });
  if (pixivUid) {
    writeBinding(identityRepo, {
      artistId,
      platform: 'P',
      accountUid: pixivUid,
      displayName: name,
      origin: 'manual',
    });
  }
  const now = Date.now();
  for (const w of works) {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
    db.prepare(`INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at)
      VALUES (?, ?, ?, ?, 'released', ?)`).run(roundId, w.sources[0].source, workId, artistId, now);
    for (const s of w.sources) {
      db.prepare(`INSERT INTO work_source (work_id, source, source_pid, status, origin_url)
        VALUES (?, ?, ?, 'available', ?)`).run(workId, s.source, s.sourcePid, s.originUrl ?? null);
    }
    if (w.md5) {
      db.prepare(`INSERT INTO work_version (work_id, source, source_pid, content_key, created_at)
        VALUES (?, ?, ?, ?, ?)`).run(workId, w.md5Source ?? 'D', `v_${workId}`, w.md5, now);
    }
  }
  return artistId;
}

test('Stage 1: G/R34 name search fetches all pages (fullCatalog: true) and auto-binds on 2 independent first-party DB works (source URL + MD5), skipping coop & secondhand-only works', async (t) => {
  const { db, identityRepo, roundId } = setupDb(t);
  const md5A = 'a'.repeat(32);
  const md5SecondhandOnly = 'b'.repeat(32);
  const artistId = seedArtist(db, identityRepo, roundId, {
    name: 'kuro_artist',
    pixivUid: '10001',
    works: [
      { sources: [{ source: 'P', sourcePid: '111111' }] },
      { sources: [{ source: 'TWITTER', sourcePid: '222222' }], md5: md5A },
      // Secondhand-only work (no first-party source): must NOT count toward the 2-work threshold.
      { sources: [{ source: 'D', sourcePid: '999999' }], md5: md5SecondhandOnly },
    ],
  });

  const calls = [];
  const clientFor = (site) => ({
    async fetchPosts({ tags, fullCatalog }) {
      calls.push({ site, tags, fullCatalog });
      if (site === 'G' && tags === 'kuro_artist') {
        return {
          ok: true,
          outcome: 'ok',
          works: [
            // Coop post (2 artist tags): must be ignored
            { sourcePid: '5001', artistTag: 'kuro_artist other_artist', originUrl: 'https://www.pixiv.net/artworks/111111', contentKey: 'c'.repeat(32) },
            // Secondhand-only work: must be ignored
            { sourcePid: '5002', artistTag: 'kuro_artist', originUrl: '', contentKey: md5SecondhandOnly },
            // Valid first-party Pixiv source match (#1)
            { sourcePid: '5003', artistTag: 'kuro_artist', originUrl: 'https://www.pixiv.net/artworks/111111', contentKey: 'd'.repeat(32) },
            // Valid first-party Twitter work matched via MD5 (#2)
            { sourcePid: '5004', artistTag: 'kuro_artist', originUrl: '', contentKey: md5A },
          ],
        };
      }
      return { ok: true, outcome: 'ok', works: [] };
    },
  });
  clientFor.isActive = (site) => site === 'G';

  let published = 0;
  await discoverBooruByFirstPartyWorks({
    db,
    identityRepo,
    clientFor,
    publish: () => { published++; },
    sites: ['G'],
  });

  assert.equal(calls.length, 1, 'should bind in Stage 1 without falling back to MD5 queries');
  assert.equal(calls[0].fullCatalog, true, 'must fetch all pages');
  assert.equal(calls[0].tags, 'kuro_artist');

  const accounts = identityRepo.listAccounts(artistId).filter((a) => a.platform === 'G');
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].account_uid, 'kuro_artist');
  assert.equal(accounts[0].binding_origin, 'auto');
  assert.ok(accounts[0].bindingEvidence.filter((e) => e.kind === 'local_work_author').length >= 2);
  assert.equal(published, 1);
});

test('Stage 2: MD5 fallback binds differently-named artist on 2 matching works, stops early, and persists probes to avoid re-querying', async (t) => {
  const { db, identityRepo, roundId } = setupDb(t);
  const md51 = '1'.repeat(32);
  const md52 = '2'.repeat(32);
  const md53 = '3'.repeat(32);
  const artistId = seedArtist(db, identityRepo, roundId, {
    name: 'old_local_name',
    pixivUid: '20002',
    works: [
      { sources: [{ source: 'P', sourcePid: '30001' }], md5: md51 },
      { sources: [{ source: 'P', sourcePid: '30002' }], md5: md52 },
      { sources: [{ source: 'P', sourcePid: '30003' }], md5: md53 },
    ],
  });

  const md5Calls = [];
  const clientFor = (site) => ({
    async fetchPosts({ tags }) {
      if (tags.startsWith('md5:')) {
        md5Calls.push(tags);
        const h = tags.slice(4);
        return {
          ok: true,
          outcome: 'ok',
          works: [{ sourcePid: `9${h[0]}`, artistTag: 'real_r34_tag', originUrl: '', contentKey: h }],
        };
      }
      return { ok: true, outcome: 'ok', works: [] };
    },
  });
  clientFor.isActive = (site) => site === 'R34';

  await discoverBooruByFirstPartyWorks({ db, identityRepo, clientFor, publish: () => {}, sites: ['R34'] });

  assert.equal(md5Calls.length, 2, 'must stop immediately once 2 independent works match');
  const accounts = identityRepo.listAccounts(artistId).filter((a) => a.platform === 'R34');
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].account_uid, 'real_r34_tag');
  assert.equal(accounts[0].binding_origin, 'auto');

  // Re-running must issue 0 requests since artist is now bound
  const before = md5Calls.length;
  await discoverBooruByFirstPartyWorks({ db, identityRepo, clientFor, publish: () => {}, sites: ['R34'] });
  assert.equal(md5Calls.length, before);
});

test('Stage 2: conflicting artist tags across works block auto-binding and persist probes', async (t) => {
  const { db, identityRepo, roundId } = setupDb(t);
  const md51 = '4'.repeat(32);
  const md52 = '5'.repeat(32);
  const artistId = seedArtist(db, identityRepo, roundId, {
    name: 'conflict_artist',
    pixivUid: '30003',
    works: [
      { sources: [{ source: 'P', sourcePid: '40001' }], md5: md51 },
      { sources: [{ source: 'P', sourcePid: '40002' }], md5: md52 },
    ],
  });

  let callCount = 0;
  const clientFor = () => ({
    async fetchPosts({ tags }) {
      callCount++;
      if (tags === `md5:${md51}`) {
        return { ok: true, outcome: 'ok', works: [{ sourcePid: '801', artistTag: 'tag_alpha', contentKey: md51, originUrl: '' }] };
      }
      if (tags === `md5:${md52}`) {
        return { ok: true, outcome: 'ok', works: [{ sourcePid: '802', artistTag: 'tag_beta', contentKey: md52, originUrl: '' }] };
      }
      return { ok: true, outcome: 'ok', works: [] };
    },
  });
  clientFor.isActive = () => true;

  await discoverBooruByFirstPartyWorks({ db, identityRepo, clientFor, publish: () => {}, sites: ['G'] });
  assert.equal(identityRepo.listAccounts(artistId).filter((a) => a.platform === 'G').length, 0, 'conflicting tags must not auto-bind');

  const afterFirstRun = callCount;
  await discoverBooruByFirstPartyWorks({ db, identityRepo, clientFor, publish: () => {}, sites: ['G'] });
  assert.equal(callCount, afterFirstRun, 'already-probed names and MD5s must not be re-queried on rerun');
});

test('G and R34 run concurrently without blocking each other', async (t) => {
  const { db, identityRepo, roundId } = setupDb(t);
  seedArtist(db, identityRepo, roundId, {
    name: 'parallel_artist',
    pixivUid: '40004',
    works: [
      { sources: [{ source: 'P', sourcePid: '50001' }] },
      { sources: [{ source: 'P', sourcePid: '50002' }] },
    ],
  });

  const started = [];
  let releaseG;
  const gGate = new Promise((resolve) => { releaseG = resolve; });
  const r34Started = new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), 500);
    t.after(() => clearTimeout(timer));
    globalThis.__r34Resolve = () => {
      clearTimeout(timer);
      resolve(true);
    };
  });
  t.after(() => { delete globalThis.__r34Resolve; releaseG(); });

  const clientFor = (site) => ({
    async fetchPosts() {
      started.push(site);
      if (site === 'G') {
        await gGate;
      } else if (site === 'R34') {
        globalThis.__r34Resolve?.();
        releaseG();
      }
      return { ok: true, outcome: 'ok', works: [] };
    },
  });
  clientFor.isActive = () => true;

  const run = discoverBooruByFirstPartyWorks({
    db, identityRepo, clientFor, publish: () => {}, sites: ['G', 'R34'],
  });
  const ok = await r34Started;
  releaseG();
  await run;

  assert.equal(ok, true, 'R34 must start even while G request is still pending');
  assert.ok(started.includes('G') && started.includes('R34'));
});
