import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { A, B, C, makeFolder, libraryFixture } from '../library/_fixture.js';
import { createCreditImport } from '../../../src/server/identity/credit-import.js';
import { createSociety } from '../../../src/server/identity/societies.js';

function seedProfiles(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS artist_profile_sync (
    site TEXT PRIMARY KEY, generation INTEGER, cursor TEXT, refreshed INTEGER);
    CREATE TABLE IF NOT EXISTS artist_profile (
      site TEXT, generation INTEGER, uid TEXT, name TEXT, PRIMARY KEY(site,generation,uid));
    CREATE TABLE IF NOT EXISTS artist_profile_key (
      site TEXT, generation INTEGER, uid TEXT, kind TEXT, lookup TEXT, raw TEXT,
      PRIMARY KEY(site,generation,uid,kind,raw));`);
  db.prepare(`INSERT OR REPLACE INTO artist_profile_sync VALUES ('Y', 3, NULL, ?)`).run(Date.now());
  const addProfile = db.prepare(`INSERT OR REPLACE INTO artist_profile VALUES ('Y', 3, ?, ?)`);
  const addKey = db.prepare(`INSERT OR REPLACE INTO artist_profile_key VALUES ('Y', 3, ?, 'url', ?, ?)`);
  addProfile.run('27459', 'niliu_chahui');
  addKey.run('27459', 'P:50258193', 'https://www.pixiv.net/users/50258193');
  addKey.run('27459', 'TWITTER:niliuchahui', 'https://x.com/niliuchahui');
  addProfile.run('43532', 'loran');
  addKey.run('43532', 'P:18851282', 'https://www.pixiv.net/users/18851282');
  addKey.run('43532', 'BILIBILI:12044822', 'https://space.bilibili.com/12044822');
  addProfile.run('33499', 'laoan');
  addKey.run('33499', 'P:57759368', 'https://www.pixiv.net/users/57759368');
  addProfile.run('33878', 'yue_(qtxyjiang)');
  addKey.run('33878', 'P:9568913', 'https://www.pixiv.net/users/9568913');
  addKey.run('33878', 'BILIBILI:7012075', 'https://space.bilibili.com/7012075');
  addKey.run('33878', 'TWITTER:hive_yuegong', 'https://twitter.com/hive_yuegong');
}

test('551 catalog multi-account row splits local-image artists with subfolders+mpkg+links and detaches zero-image artists without creating rows or folders', async context => {
  const { db, identityRepo: repo, services: library, libraryRoot, dir, review } = libraryFixture(context);
  const packages = makeFolder(dir, 'packages', {});
  library.pathConfig.setPackageRoot(packages);
  seedProfiles(db);

  // 社团主目录：主目录有社团自己的图，old 和 3 子目录里有 yue 的图及对应 mpkg；loran 和 laoan 本地无图
  const circleFile = 'yande.re 700 niliu_chahui.jpg';
  const yueOldFile = 'yande.re 701 yue.jpg';
  const yueSub3File = 'yande.re 702 yue.jpg';
  makeFolder(libraryRoot, 'niliu_chahui', { [circleFile]: A });
  makeFolder(libraryRoot, 'niliu_chahui/old', { [yueOldFile]: B });
  makeFolder(libraryRoot, 'niliu_chahui/3', { [yueSub3File]: C });
  makeFolder(packages, 'niliu_chahui/old', { 'yande.re 701 yue.mpkg': B });
  makeFolder(packages, 'niliu_chahui/3', { 'yande.re 702 yue.mpkg': C });

  await library.verifyAtStartup();
  const owner = library.repo.findFolderByRelPath('niliu_chahui').artist_id;

  // 模拟历史库中同一行挂靠了 4 个 Y 站建表账号 + 被它们建表外链误吸进来的第一方账号
  repo.addAccount({
    artistId: owner, platform: 'Y', accountUid: '27459', displayName: 'niliu_chahui',
    origin: 'manual', evidence: [{ kind: 'catalog_tag', tag: 'niliu_chahui' }],
  });
  for (const [uid, name] of [['43532', 'loran'], ['33499', 'laoan'], ['33878', 'yue_(qtxyjiang)']]) {
    repo.addAccount({
      artistId: owner, platform: 'Y', accountUid: uid, displayName: name,
      origin: 'auto', evidence: [{ kind: 'catalog_tag', tag: name }],
    });
  }
  repo.addAccount({
    artistId: owner, platform: 'TWITTER', accountUid: 'niliuchahui', displayName: 'niliuchahui',
    origin: 'auto', evidence: [{ kind: 'cross_link', url: 'https://x.com/niliuchahui' }],
  });
  repo.addAccount({
    artistId: owner, platform: 'BILIBILI', accountUid: '12044822', displayName: '12044822',
    origin: 'auto', evidence: [{ kind: 'cross_link', url: 'https://space.bilibili.com/12044822' }],
  });
  repo.addAccount({
    artistId: owner, platform: 'BILIBILI', accountUid: '7012075', displayName: '7012075',
    origin: 'auto', evidence: [{ kind: 'cross_link', url: 'https://space.bilibili.com/7012075' }],
  });
  repo.addAccount({
    artistId: owner, platform: 'TWITTER', accountUid: 'hive_yuegong', displayName: 'hive_yuegong',
    origin: 'auto', evidence: [{ kind: 'cross_link', url: 'https://twitter.com/hive_yuegong' }],
  });
  createSociety(repo, { name: 'niliu_chahui', evidence: [{ kind: 'site_circle', key: 'Y:700' }] });

  const read = async ({ id }) => {
    if (id === '700') {
      return { candidates: [], credits: { tags: ['niliu_chahui'], types: { niliu_chahui: 'circle' } } };
    }
    return {
      candidates: [],
      credits: {
        tags: ['niliu_chahui', 'yue_(qtxyjiang)'],
        types: { niliu_chahui: 'circle', 'yue_(qtxyjiang)': 'artist' },
      },
    };
  };

  const discovered = [];
  const importer = createCreditImport({
    db, repo, library,
    assignOwner: review.assignSplitOwner,
    discoverArtist: id => discovered.push(id),
    publish() {},
  });

  const changed = await importer.splitLocal(owner, read);
  assert.equal(changed, true);

  // 1) 原画师行只保留社团主号 Y:27459 和社团自己的 TWITTER:niliuchahui
  assert.deepEqual(
    repo.listAccounts(owner).map(row => `${row.platform}:${row.account_uid}`).sort(),
    ['TWITTER:niliuchahui', 'Y:27459'],
    '原画师行必须只保留社团自己的主号和外链',
  );

  // 2) yue 本地有图：独立为新画师行，创建文件夹，图片与 mpkg 移动到各自原 old / 3 子文件夹，误吸的外链归位给 yue
  const yueAcc = repo.listAccountsByPlatformUid('Y', '33878')[0];
  assert.ok(yueAcc && yueAcc.artist_id !== owner, 'yue 必须独立为新画师');
  assert.deepEqual(discovered, [yueAcc.artist_id], '只对有本地图而独立出的 yue 触发建表发现');
  assert.deepEqual(
    repo.listAccounts(yueAcc.artist_id).map(row => `${row.platform}:${row.account_uid}`).sort(),
    ['BILIBILI:7012075', 'TWITTER:hive_yuegong', 'Y:33878'],
    'yue 建表带进来的 B 站与推特外链必须归位到 yue 名下',
  );
  assert.equal(library.repo.getFolder(yueAcc.artist_id)?.rel_path, 'yue_(qtxyjiang)');
  assert.deepEqual(fs.readFileSync(path.join(libraryRoot, 'yue_(qtxyjiang)', 'old', yueOldFile)), B);
  assert.deepEqual(fs.readFileSync(path.join(libraryRoot, 'yue_(qtxyjiang)', '3', yueSub3File)), C);
  assert.deepEqual(fs.readFileSync(path.join(packages, 'yue_(qtxyjiang)', 'old', 'yande.re 701 yue.mpkg')), B);
  assert.deepEqual(fs.readFileSync(path.join(packages, 'yue_(qtxyjiang)', '3', 'yande.re 702 yue.mpkg')), C);
  assert.equal(fs.existsSync(path.join(libraryRoot, 'niliu_chahui', 'old', yueOldFile)), false);
  assert.equal(fs.existsSync(path.join(libraryRoot, 'niliu_chahui', '3', yueSub3File)), false);

  // 3) loran / laoan 本地无图：直接解除挂靠（连同 loran 误吸的 B 站），不建新画师行，不建空文件夹
  assert.equal(repo.listArtists().length, 2, '画师列表只能有 niliu_chahui 和 yue 两位，不得为无图的 loran/laoan 建行');
  assert.deepEqual(repo.listAccountsByPlatformUid('Y', '43532'), [], 'loran Y 账号必须已解除挂靠');
  assert.deepEqual(repo.listAccountsByPlatformUid('Y', '33499'), [], 'laoan Y 账号必须已解除挂靠');
  assert.deepEqual(repo.listAccountsByPlatformUid('BILIBILI', '12044822'), [], 'loran 建表误吸的 B 站账号必须一并解除挂靠');
  assert.equal(fs.existsSync(path.join(libraryRoot, 'loran')), false);
  assert.equal(fs.existsSync(path.join(libraryRoot, 'laoan')), false);
  assert.equal(repo.hasBindingRemoval(owner, 'BILIBILI'), false, '清理误吸外链不得封锁原社团未来自动绑定该平台');

  // 4) 再次运行 splitLocal 幂等
  assert.equal(await importer.splitLocal(owner, read), false);
});

test('551 preserves manual extra catalog bindings, blocks detach on incomplete scan, and keeps shared cross_link on owner', async context => {
  const { db, identityRepo: repo, services: library, libraryRoot, review } = libraryFixture(context);
  seedProfiles(db);
  // 模拟一个社团与 loran 共享的外链
  db.prepare(`INSERT OR REPLACE INTO artist_profile_key VALUES ('Y', 3, '43532', 'url', 'TWITTER:niliuchahui', 'https://x.com/niliuchahui')`).run();

  makeFolder(libraryRoot, 'niliu_chahui', { 'yande.re 700 niliu_chahui.jpg': A });
  await library.verifyAtStartup();
  const owner = library.repo.findFolderByRelPath('niliu_chahui').artist_id;

  repo.addAccount({ artistId: owner, platform: 'Y', accountUid: '27459', displayName: 'niliu_chahui',
    origin: 'manual', evidence: [{ kind: 'catalog_tag', tag: 'niliu_chahui' }] });
  repo.addAccount({ artistId: owner, platform: 'Y', accountUid: '43532', displayName: 'loran',
    origin: 'auto', evidence: [{ kind: 'catalog_tag', tag: 'loran' }] });
  repo.addAccount({ artistId: owner, platform: 'Y', accountUid: '33499', displayName: 'laoan',
    origin: 'manual', evidence: [{ kind: 'catalog_tag', tag: 'laoan' }] });
  repo.addAccount({ artistId: owner, platform: 'TWITTER', accountUid: 'niliuchahui', displayName: 'niliuchahui',
    origin: 'auto', evidence: [{ kind: 'cross_link', url: 'https://x.com/niliuchahui' }] });

  const importer = createCreditImport({
    db, repo, library, assignOwner: review.assignSplitOwner, discoverArtist() {}, publish() {},
  });

  // 1) 未核实完成（read 无 credits）时，不得提前解除挂靠
  assert.equal(await importer.splitLocal(owner, async () => ({ candidates: [] })), false);
  assert.deepEqual(
    repo.listAccounts(owner).map(row => `${row.platform}:${row.account_uid}`).sort(),
    ['TWITTER:niliuchahui', 'Y:27459', 'Y:33499', 'Y:43532'],
  );

  // 2) 核实完成后：auto 的 loran 解除挂靠；manual 的 laoan 保留且不再生成 manual_split 催拆候选；共享外链留在原画师名下
  const readOk = async () => ({ candidates: [], credits: { tags: ['niliu_chahui'], types: { niliu_chahui: 'circle' } } });
  assert.equal(await importer.splitLocal(owner, readOk), true);
  assert.deepEqual(
    repo.listAccounts(owner).map(row => `${row.platform}:${row.account_uid}`).sort(),
    ['TWITTER:niliuchahui', 'Y:27459', 'Y:33499'],
  );
  assert.equal(repo.listArtistCandidates(owner).some(c =>
    c.platform === 'Y' && c.account_uid === '33499' && c.status === 'pending'
    && c.evidence.some(e => e.kind === 'manual_split')), false);
});

test('551 split moves/detaches auto-linked non-catalog P accounts alongside social links while keeping owner/shared/manual P', async context => {
  const { db, identityRepo: repo, services: library, libraryRoot, review } = libraryFixture(context);
  seedProfiles(db);
  // 模拟一个社团与 yue 共享的 Pixiv 外链
  db.prepare(`INSERT OR REPLACE INTO artist_profile_key VALUES ('Y', 3, '33878', 'url', 'P:50258193', 'https://www.pixiv.net/users/50258193')`).run();

  makeFolder(libraryRoot, 'niliu_chahui', {
    'yande.re 700 niliu_chahui.jpg': A,
    'yande.re 701 yue.jpg': B,
  });
  await library.verifyAtStartup();
  const owner = library.repo.findFolderByRelPath('niliu_chahui').artist_id;

  repo.addAccount({ artistId: owner, platform: 'Y', accountUid: '27459', displayName: 'niliu_chahui',
    origin: 'manual', evidence: [{ kind: 'catalog_tag', tag: 'niliu_chahui' }] });
  repo.addAccount({ artistId: owner, platform: 'Y', accountUid: '33878', displayName: 'yue_(qtxyjiang)',
    origin: 'auto', evidence: [{ kind: 'catalog_tag', tag: 'yue_(qtxyjiang)' }] });
  repo.addAccount({ artistId: owner, platform: 'Y', accountUid: '43532', displayName: 'loran',
    origin: 'auto', evidence: [{ kind: 'catalog_tag', tag: 'loran' }] });
  // 社团自己的 P（共享外链，应留在原画师）
  repo.addAccount({ artistId: owner, platform: 'P', accountUid: '50258193', displayName: '逆流茶会',
    origin: 'auto', evidence: [{ kind: 'homepage_link', url: 'https://www.pixiv.net/users/50258193' }] });
  // yue 独有的自动外链 P（应随 yue 搬到新画师）
  repo.addAccount({ artistId: owner, platform: 'P', accountUid: '9568913', displayName: 'yue',
    origin: 'auto', evidence: [{ kind: 'homepage_link', url: 'https://www.pixiv.net/users/9568913' }] });
  // loran 独有的自动外链 P（loran 无本地图解除挂靠时应一并解绑）
  repo.addAccount({ artistId: owner, platform: 'P', accountUid: '18851282', displayName: 'Loran',
    origin: 'auto', evidence: [{ kind: 'cross_link', url: 'https://www.pixiv.net/users/18851282' }] });

  const read = async ({ id }) => (id === '700'
    ? { candidates: [], credits: { tags: ['niliu_chahui'], types: { niliu_chahui: 'circle' } } }
    : { candidates: [], credits: { tags: ['niliu_chahui', 'yue_(qtxyjiang)'], types: { niliu_chahui: 'circle', 'yue_(qtxyjiang)': 'artist' } } });

  const importer = createCreditImport({
    db, repo, library, assignOwner: review.assignSplitOwner, discoverArtist() {}, publish() {},
  });
  assert.equal(await importer.splitLocal(owner, read), true);

  assert.deepEqual(
    repo.listAccounts(owner).map(row => `${row.platform}:${row.account_uid}`).sort(),
    ['P:50258193', 'Y:27459'],
    '原社团只保留自己的 Y 和共享/自有 P',
  );
  const yueAcc = repo.listAccountsByPlatformUid('Y', '33878')[0];
  assert.ok(yueAcc && yueAcc.artist_id !== owner);
  assert.deepEqual(
    repo.listAccounts(yueAcc.artist_id).map(row => `${row.platform}:${row.account_uid}`).sort(),
    ['P:9568913', 'Y:33878'],
    'yue 独有的自动外链 P 必须随 yue 一起迁到新画师名下',
  );
  assert.deepEqual(repo.listAccountsByPlatformUid('P', '18851282'), [], '无图解除挂靠的 loran 独有 P 必须一并解绑');
});
