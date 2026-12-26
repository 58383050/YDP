// 通用行为测试：纯本地冗余分类站账号剥离与 library_verify 解耦 + startup-discovery 单画师异常隔离。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { A, B, C, makeFolder, libraryFixture } from '../library/_fixture.js';
import { createCreditImport } from '../../../src/server/identity/credit-import.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';
import { createSociety } from '../../../src/server/identity/societies.js';
import { startStartupJobs } from '../../../src/server/wiring/startup-jobs.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

function seedYProfiles(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS artist_profile_sync (
    site TEXT PRIMARY KEY, generation INTEGER, cursor TEXT, refreshed INTEGER);
    CREATE TABLE IF NOT EXISTS artist_profile (
      site TEXT, generation INTEGER, uid TEXT, name TEXT, PRIMARY KEY(site,generation,uid));
    CREATE TABLE IF NOT EXISTS artist_profile_key (
      site TEXT, generation INTEGER, uid TEXT, kind TEXT, lookup TEXT, raw TEXT,
      PRIMARY KEY(site,generation,uid,kind,raw));`);
  db.prepare(`INSERT OR REPLACE INTO artist_profile_sync VALUES ('Y', 5, NULL, ?)`).run(Date.now());
  const addProfile = db.prepare(`INSERT OR REPLACE INTO artist_profile VALUES ('Y', 5, ?, ?)`);
  addProfile.run('27459', 'niliu_chahui');
  addProfile.run('33499', 'laoan');
  addProfile.run('43532', 'loran');
  addProfile.run('33878', 'yue_(qtxyjiang)');
}

function seedWorkTags(db, workId, sourcePid, tags, tagTypes) {
  db.prepare('INSERT INTO work (id, created_at) VALUES (?, 1)').run(workId);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, 'Y', ?, 'available')")
    .run(workId, String(sourcePid));
  createMetadata(db).applyVisit({ workId, source: 'Y', tags, tagTypes });
}

test('纯本地冗余类 Danbooru 账号剥离在 library_verify 长期阻塞且零网络时仍可独立完成', async (t) => {
  const { db, identityRepo: repo, services: library, libraryRoot, review } = libraryFixture(t);
  seedYProfiles(db);

  const circleFile = 'yande.re 700 niliu_chahui.jpg';
  const yueFile1 = 'yande.re 701 yue.jpg';
  const oshinFile = 'yande.re 702 oshin.jpg';
  makeFolder(libraryRoot, 'niliu_chahui', {
    [circleFile]: A,
    [yueFile1]: B,
    [oshinFile]: C,
  });
  await library.verifyAtStartup();
  const owner = library.repo.findFolderByRelPath('niliu_chahui').artist_id;

  // 本地库中已具备完整标签事实（模拟 582 现状：missing=0, incomplete=false）
  seedWorkTags(db, 700, '700', ['niliu_chahui'], { niliu_chahui: 'circle' });
  seedWorkTags(db, 701, '701', ['niliu_chahui', 'yue_(qtxyjiang)'], {
    niliu_chahui: 'circle', 'yue_(qtxyjiang)': 'artist',
  });
  // 未绑定的第三人作品：本地快速通道绝不能为它发网络请求
  seedWorkTags(db, 702, '702', ['niliu_chahui', 'oshin0_(zheng)'], {
    niliu_chahui: 'circle', 'oshin0_(zheng)': 'artist',
  });

  repo.addAccount({
    artistId: owner, platform: 'Y', accountUid: '27459', displayName: 'niliu_chahui',
    origin: 'manual', evidence: [{ kind: 'catalog_tag', tag: 'niliu_chahui' }],
  });
  for (const [uid, name] of [['33499', 'laoan'], ['43532', 'loran'], ['33878', 'yue_(qtxyjiang)']]) {
    repo.addAccount({
      artistId: owner, platform: 'Y', accountUid: uid, displayName: name,
      origin: 'auto', evidence: [{ kind: 'catalog_tag', tag: name }],
    });
  }
  createSociety(repo, { name: 'niliu_chahui', evidence: [{ kind: 'site_circle', key: 'Y:700' }] });

  let networkCalls = 0;
  const failingClientFor = () => ({
    origin: 'https://yande.re',
    async fetchArtist() { networkCalls += 1; throw new Error('must_not_call_network'); },
    async fetchPostTags() { networkCalls += 1; throw new Error('must_not_call_network'); },
  });

  const credits = createCreditImport({
    db, repo, library,
    clientFor: failingClientFor,
    assignOwner: review.assignSplitOwner,
    discoverArtist() {},
    publish() {},
  });

  // 构造永不结束的 verifyAtStartup（模拟 19 分钟长耗时阻塞）
  const hungVerify = new Promise(() => {});
  const controller = new AbortController();
  t.after(() => controller.abort());

  startStartupJobs({
    splitLocal: credits.splitLocal,
    detachLocal: credits.detachLocal,
    signal: controller.signal,
    db,
    library: { ...library, verifyAtStartup: () => hungVerify },
    migration: { startupReady: Promise.resolve(true) },
    download: { start() {} },
    backupDomain: { daily: { start() {} } },
    cacheGovernor: { compress: async () => {}, sweep() {} },
    startupRefresh: { startRound: async () => {} },
    identityRepo: repo,
    attributionRepo: { listEvents: () => [] },
    platformClient: failingClientFor,
    records: null,
    platformPool: {},
    publishPanel() {},
    publishIdentity() {},
    authorization: { prepareStartupPorts: async () => {}, pixivAuthorization: async () => null },
    portObserver: { observeExits: () => {} },
    crawlStartup: { register: async () => {} },
    crawlWiring: { engine: { hasPortWaiters: () => false }, runTasks: async () => {} },
    dpyFoundation: { computation: { resume: async () => {} } },
    similarityDomain: { drive: { resume: async () => {}, runDedupBackfill: async () => {} } },
    health: { runDueProbes: async () => {}, startProbeScheduler() {} },
  });

  const deadline = Date.now() + 3000;
  while (repo.listAccounts(owner).length > 1 && Date.now() < deadline) {
    await delay(20);
  }

  assert.equal(networkCalls, 0, '纯本地剥离通道不得发起任何网络请求');
  assert.deepEqual(
    repo.listAccounts(owner).map((a) => `${a.platform}:${a.account_uid}`),
    ['Y:27459'],
    '582 应立即剥离 laoan / loran / yue，仅保留主账号 Y:27459',
  );
  assert.deepEqual(repo.listAccountsByPlatformUid('Y', '33499'), [], 'laoan 应已解除挂靠');
  assert.deepEqual(repo.listAccountsByPlatformUid('Y', '43532'), [], 'loran 应已解除挂靠');
  const yueAcc = repo.listAccountsByPlatformUid('Y', '33878')[0];
  assert.ok(yueAcc && yueAcc.artist_id !== owner, 'yue 本地有图应独立拆出');
  assert.equal(fs.existsSync(path.join(libraryRoot, 'yue_(qtxyjiang)', yueFile1)), true);
});

test('纯本地剥离安全闸: 若存在缺失标签事实的分类站本地文件，不得提前解除挂靠', async (t) => {
  const { db, identityRepo: repo, services: library, libraryRoot, review } = libraryFixture(t);
  seedYProfiles(db);
  makeFolder(libraryRoot, 'niliu_chahui', { 'yande.re 799 unknown.jpg': A });
  await library.verifyAtStartup();
  const owner = library.repo.findFolderByRelPath('niliu_chahui').artist_id;

  repo.addAccount({
    artistId: owner, platform: 'Y', accountUid: '27459', displayName: 'niliu_chahui',
    origin: 'manual', evidence: [{ kind: 'catalog_tag', tag: 'niliu_chahui' }],
  });
  repo.addAccount({
    artistId: owner, platform: 'Y', accountUid: '33499', displayName: 'laoan',
    origin: 'auto', evidence: [{ kind: 'catalog_tag', tag: 'laoan' }],
  });

  const credits = createCreditImport({
    db, repo, library,
    clientFor: () => { throw new Error('must_not_call_network'); },
    assignOwner: review.assignSplitOwner,
    discoverArtist() {},
    publish() {},
  });

  assert.equal(typeof credits.detachLocal, 'function');
  const changed = await credits.detachLocal();
  assert.equal(changed, false);
  assert.deepEqual(
    repo.listAccounts(owner).map((a) => a.account_uid).sort(),
    ['27459', '33499'],
  );
});

test('startup-discovery 单画师异常隔离: 单个画师 splitLocal 抛出冲突时只记录并跳过，不拖死其余画师', async (t) => {
  let failedArtistId = null;
  const env = await fixture(t, (raw) => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/post.json') {
      const id = Number(url.searchParams.get('tags').slice(3));
      if (id === 201) return [200, { posts: [{ id: 201, tags: 'good_artist' }], tags: { good_artist: 'artist' } }];
      return [200, { posts: [{ id, tags: 'bad_artist' }], tags: { bad_artist: 'artist' } }];
    }
    if (url.pathname === '/artist.json') {
      const name = url.searchParams.get('name');
      return [200, [{ id: name === 'good_artist' ? 801 : 802, name }]];
    }
    return [404, {}];
  }, {
    splitLocal: async (artistId) => {
      if (artistId === failedArtistId) {
        const err = new Error('source_changed');
        err.status = 409;
        throw err;
      }
      return false;
    },
  });

  const seeded = await env.seed({
    bad_artist: { 'yande.re 202 bad_artist.jpg': A },
    good_artist: { 'yande.re 201 good_artist.jpg': B },
  });
  failedArtistId = seeded.bad_artist;

  // 不得因 bad_artist 的 splitLocal 冲突导致整批发现失败
  await env.run();

  const goodAccounts = env.repo.listAccounts(seeded.good_artist);
  assert.deepEqual(goodAccounts.map((a) => [a.platform, a.account_uid]), [['Y', '801']]);
});
