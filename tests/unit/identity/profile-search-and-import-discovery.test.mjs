// 行为契约测试：
// 1. 画师搜索（POST /api/identify）同步连通本地画师大合集库（artist_profile），返回跨站账号列表（含主页链接）；
// 2. 单画师导入后的后台跨站发现（discoverPendingIdentities with artistId）允许消费超过 24 小时前同步的本地大合集，不因过期静默跳过；
// 3. 062 迁移为 similarity_cluster / identity_event / binding_candidate 补齐索引并被 SQLite 查询计划命中。
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { archiveArtistName } from '../../../src/server/identity/names.js';
import { discoverPendingIdentities } from '../../../src/server/identity/startup-discovery.js';

function seedStaleArtistProfile(db) {
  const staleAt = Date.now() - 3 * 86_400_000; // 3 天前同步（超过 24h）
  db.exec(`
    CREATE TABLE IF NOT EXISTS artist_profile_sync (
      site TEXT PRIMARY KEY, generation INTEGER, cursor TEXT, refreshed INTEGER
    );
    CREATE TABLE IF NOT EXISTS artist_profile (
      site TEXT, generation INTEGER, uid TEXT, name TEXT, PRIMARY KEY(site,generation,uid)
    );
    CREATE TABLE IF NOT EXISTS artist_profile_key (
      site TEXT, generation INTEGER, uid TEXT, kind TEXT, lookup TEXT, raw TEXT,
      PRIMARY KEY(site,generation,uid,kind,raw)
    );
    CREATE INDEX IF NOT EXISTS profile_lookup ON artist_profile_key(kind,lookup,site,generation,uid);
  `);
  db.prepare('INSERT OR REPLACE INTO artist_profile_sync VALUES (?,?,?,?)').run('D', 1, null, staleAt);
  db.prepare('INSERT OR REPLACE INTO artist_profile_sync VALUES (?,?,?,?)').run('Y', 1, null, staleAt);
  db.prepare('INSERT OR REPLACE INTO artist_profile VALUES (?,?,?,?)').run('D', 1, '3001', 'trigger_artist');
  db.prepare('INSERT OR REPLACE INTO artist_profile VALUES (?,?,?,?)').run('Y', 1, '4001', 'trigger_artist');
  db.prepare('INSERT OR REPLACE INTO artist_profile_key VALUES (?,?,?,?,?,?)')
    .run('D', 1, '3001', 'name', 'trigger_artist', 'trigger_artist');
  db.prepare('INSERT OR REPLACE INTO artist_profile_key VALUES (?,?,?,?,?,?)')
    .run('D', 1, '3001', 'url', 'P:75102328', 'https://www.pixiv.net/users/75102328');
  db.prepare('INSERT OR REPLACE INTO artist_profile_key VALUES (?,?,?,?,?,?)')
    .run('D', 1, '3001', 'url', 'TWITTER:trigger_x', 'https://x.com/trigger_x');
  db.prepare('INSERT OR REPLACE INTO artist_profile_key VALUES (?,?,?,?,?,?)')
    .run('Y', 1, '4001', 'url', 'P:75102328', 'https://www.pixiv.net/users/75102328');
}

test('POST /api/identify 预览搜索同步连通本地画师大合集并附带跨站 accounts', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  seedStaleArtistProfile(db);
  const repo = createIdentityRepository(db);
  const clientFor = (source) => {
    if (source === 'P') {
      return {
        origin: 'https://www.pixiv.net',
        fetchIllust: async (pid) => ({
          ok: true,
          illust: { sourceWorkId: '75102328', artistName: '真理特利迦', id: pid },
        }),
      };
    }
    if (source === 'D') return { origin: 'https://danbooru.donmai.us' };
    if (source === 'Y') return { origin: 'https://yande.re' };
    return null;
  };
  const [route] = createIdentifyRoutes({ repo, clientFor });
  const res = await route.handler({ body: { url: 'https://www.pixiv.net/artworks/126919363' } });

  assert.equal(res.outcome, 'ok');
  assert.equal(res.candidates.length, 1);
  const candidate = res.candidates[0];
  assert.equal(candidate.displayName, 'trigger_artist', '搜索预览名称应按通用名称优先级（默认 Y>D>P）解析');
  assert.ok(Array.isArray(candidate.accounts), '搜索候选应携带连通画师大合集后的 accounts 列表');
  const platforms = candidate.accounts.map((a) => a.platform);
  assert.ok(platforms.includes('P'), '应包含被检索的主站 P');
  assert.ok(platforms.includes('D'), '应连通本地大合集中的 D 站');
  assert.ok(platforms.includes('Y'), '应连通本地大合集中的 Y 站');
  assert.ok(platforms.includes('TWITTER'), '应连通本地大合集中的一手站 TWITTER');
  for (const acc of candidate.accounts) {
    assert.ok(acc.homepageUrl && acc.homepageUrl.startsWith('https://'), `${acc.platform} 应具备可跳转主页 URL`);
    assert.ok(acc.health && Array.isArray(acc.health.faults), `${acc.platform} 应符合 SourceButtons 账号结构`);
  }
});

test('POST /api/identify 预览名称遵循包含新增站点的通用名称优先级配置', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  const repo = createIdentityRepository(db);
  const now = Date.now();
  db.exec(`
    CREATE TABLE IF NOT EXISTS artist_profile_sync (
      site TEXT PRIMARY KEY, generation INTEGER, cursor TEXT, refreshed INTEGER
    );
    CREATE TABLE IF NOT EXISTS artist_profile (
      site TEXT, generation INTEGER, uid TEXT, name TEXT, PRIMARY KEY(site,generation,uid)
    );
    CREATE TABLE IF NOT EXISTS artist_profile_key (
      site TEXT, generation INTEGER, uid TEXT, kind TEXT, lookup TEXT, raw TEXT,
      PRIMARY KEY(site,generation,uid,kind,raw)
    );
    CREATE INDEX IF NOT EXISTS profile_lookup ON artist_profile_key(kind,lookup,site,generation,uid);
  `);
  // 只有 P 和新增站点 TWITTER（无 Y/D），把 TWITTER 排在 P 前面
  const artist = repo.createArtist();
  repo.addAccount({ artistId: artist, platform: 'TWITTER', accountUid: 'seed_tw', displayName: 'seed_tw' });
  const order = repo.nameSourceOrder();
  const reordered = ['Y', 'D', 'TWITTER', ...order.filter((s) => !['Y', 'D', 'TWITTER'].includes(s))];
  const { createPriorityResolver } = await import('../../../src/server/platform/priority.js');
  createPriorityResolver(db).reorder('name', reordered);

  db.prepare('INSERT OR REPLACE INTO artist_profile_sync VALUES (?,?,?,?)').run('D', 1, null, now);
  db.prepare('INSERT OR REPLACE INTO artist_profile VALUES (?,?,?,?)').run('D', 1, '9001', '');
  db.prepare('INSERT OR REPLACE INTO artist_profile_key VALUES (?,?,?,?,?,?)')
    .run('D', 1, '9001', 'url', 'P:16798951', 'https://www.pixiv.net/users/16798951');
  db.prepare('INSERT OR REPLACE INTO artist_profile_key VALUES (?,?,?,?,?,?)')
    .run('D', 1, '9001', 'url', 'TWITTER:custom_x_name', 'https://x.com/custom_x_name');

  const clientFor = (source) => {
    if (source === 'P') {
      return {
        origin: 'https://www.pixiv.net',
        fetchIllust: async (pid) => ({
          ok: true,
          illust: { sourceWorkId: '16798951', artistName: 'Pixiv原名', id: pid },
        }),
      };
    }
    return null;
  };
  const [route] = createIdentifyRoutes({ repo, clientFor });
  const res = await route.handler({ body: { url: 'https://www.pixiv.net/artworks/126919364' } });
  assert.equal(res.outcome, 'ok');
  assert.equal(res.candidates[0].displayName, 'custom_x_name', '新增站点排在 P 前时应优先显示新增站点名称');
});

test('归档文件夹命名遵循通用名称顺序中的二级合集优先于一级合集', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  const { createPriorityResolver } = await import('../../../src/server/platform/priority.js');
  const priority = createPriorityResolver(db);
  priority.registerGalleryBoorus();
  const repo = createIdentityRepository(db);

  // 仅有二级合集 G 与一级合集 P：二级合集 G 应优先于一级合集 P
  const a1 = repo.createArtist();
  writeBinding(repo, { artistId: a1, platform: 'P', accountUid: '101', displayName: 'pixiv_name' });
  writeBinding(repo, { artistId: a1, platform: 'G', accountUid: '201', displayName: 'gelbooru_name' });
  assert.equal(archiveArtistName(repo, a1), 'gelbooru_name', '二级合集 G 应优先于一级合集 P');

  // 仅有一级合集 P 和 TWITTER，且通用顺序把 TWITTER 排在 P 前面：应按通用顺序取 TWITTER
  const a2 = repo.createArtist();
  writeBinding(repo, { artistId: a2, platform: 'P', accountUid: '102', displayName: 'pixiv_only' });
  writeBinding(repo, { artistId: a2, platform: 'TWITTER', accountUid: 'tw_user', displayName: 'tw_user' });
  const order = repo.nameSourceOrder();
  priority.reorder('name', ['Y', 'D', 'TWITTER', ...order.filter((s) => !['Y', 'D', 'TWITTER'].includes(s))]);
  assert.equal(archiveArtistName(repo, a2), 'tw_user', '一级合集内部应遵循通用名称顺序');
});

test('搜索预览跨站账号按钮顺序与防撞车徽章复用 bindingSources', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  const repo = createIdentityRepository(db);
  const now = Date.now();
  db.exec(`
    CREATE TABLE IF NOT EXISTS artist_profile_sync (
      site TEXT PRIMARY KEY, generation INTEGER, cursor TEXT, refreshed INTEGER
    );
    CREATE TABLE IF NOT EXISTS artist_profile (
      site TEXT, generation INTEGER, uid TEXT, name TEXT, PRIMARY KEY(site,generation,uid)
    );
    CREATE TABLE IF NOT EXISTS artist_profile_key (
      site TEXT, generation INTEGER, uid TEXT, kind TEXT, lookup TEXT, raw TEXT,
      PRIMARY KEY(site,generation,uid,kind,raw)
    );
    CREATE INDEX IF NOT EXISTS profile_lookup ON artist_profile_key(kind,lookup,site,generation,uid);
  `);
  db.prepare('INSERT OR REPLACE INTO artist_profile_sync VALUES (?,?,?,?)').run('D', 1, null, now);
  db.prepare('INSERT OR REPLACE INTO artist_profile VALUES (?,?,?,?)').run('D', 1, '8001', 'dan_multi');
  db.prepare('INSERT OR REPLACE INTO artist_profile_key VALUES (?,?,?,?,?,?)')
    .run('D', 1, '8001', 'url', 'P:88888', 'https://www.pixiv.net/users/88888');
  db.prepare('INSERT OR REPLACE INTO artist_profile_key VALUES (?,?,?,?,?,?)')
    .run('D', 1, '8001', 'url', 'TWITTER:tw_acc', 'https://x.com/tw_acc');
  db.prepare('INSERT OR REPLACE INTO artist_profile_key VALUES (?,?,?,?,?,?)')
    .run('D', 1, '8001', 'url', 'TUMBLR:tb_acc', 'https://tb_acc.tumblr.com/');
  db.prepare('INSERT OR REPLACE INTO artist_profile_key VALUES (?,?,?,?,?,?)')
    .run('D', 1, '8001', 'url', 'G:dan_multi', 'https://gelbooru.com/index.php?page=post&s=list&tags=dan_multi');

  const clientFor = (source) => source === 'P'
    ? { origin: 'https://www.pixiv.net', fetchIllust: async (pid) => ({ ok: true, illust: { sourceWorkId: '88888', artistName: 'P名', id: pid } }) }
    : null;
  const [route] = createIdentifyRoutes({ repo, clientFor });
  const res = await route.handler({ body: { url: 'https://www.pixiv.net/artworks/999001' } });
  const accs = res.candidates[0].accounts;
  assert.deepEqual(accs.map((a) => a.platform), ['P', 'D', 'TWITTER', 'TUMBLR', 'G']);
  const tw = accs.find((a) => a.platform === 'TWITTER');
  const tb = accs.find((a) => a.platform === 'TUMBLR');
  assert.ok(tw.badge && tb.badge && tw.badge !== tb.badge, `同首字母站点应有不撞车 badge，实际: ${tw.badge} / ${tb.badge}`);
});

test('单画师导入后 discoverPendingIdentities 消费超过 24 小时的本地大合集并补全跨站账号', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  seedStaleArtistProfile(db);
  const repo = createIdentityRepository(db);
  const artistId = repo.createArtist({ selected: true });
  writeBinding(repo, {
    artistId,
    platform: 'P',
    accountUid: '75102328',
    displayName: '真理特利迦',
    origin: 'manual',
    evidence: [{ kind: 'cross_link', url: 'https://www.pixiv.net/artworks/126919363' }],
  });

  // profileRequest 模拟外网刷新暂不可用（返回 503），验证单画师发现依然能直接使用本地已有大合集
  const profileRequest = Object.assign(async () => ({ status: 503, body: '' }), { sites: ['Y', 'D'] });
  const libraryRepo = {
    listFiles: () => [],
    getFolder: () => null,
  };
  await discoverPendingIdentities({
    identityRepo: repo,
    libraryRepo,
    artistId,
    profileRequest,
    lookup: async () => ({ outcome: 'uncertain', candidates: [] }),
    readPixivLink: async () => ({ ok: false, retry: false }),
    findYande: async () => ({ ok: true, works: [] }),
    readArtistLinks: async () => ({ ok: false, retry: false, urls: [], wikiUrls: [] }),
    verifyPixivAccount: async () => ({ ok: false, retry: false }),
    folderPosts: async () => ({ ok: true, works: [] }),
    searchYandeImages: async () => [],
    readLocalImage: async () => Buffer.alloc(0),
    readYandeImage: async () => ({ bytes: null, retry: false }),
    publish: () => {},
    waitForRetry: async () => {},
  });

  const platforms = repo.listAccounts(artistId).map((a) => a.platform);
  assert.ok(platforms.includes('D'), `应从本地大合集补全 D 站绑定，实际: ${platforms.join(',')}`);
  assert.ok(platforms.includes('Y'), `应从本地大合集补全 Y 站绑定，实际: ${platforms.join(',')}`);
  assert.ok(platforms.includes('TWITTER'), `应从本地大合集补全 TWITTER 站绑定，实际: ${platforms.join(',')}`);
});

test('062 迁移索引生效：similarity_cluster / identity_event / binding_candidate 均走索引检索', (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  const planOf = (sql, ...args) => db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...args).map((r) => r.detail).join(' | ');

  assert.match(planOf('SELECT * FROM similarity_cluster WHERE round_id = ?', 1), /USING INDEX idx_similarity_cluster_round/);
  assert.match(planOf('SELECT COALESCE(MAX(id), 0) FROM identity_event WHERE kind = ? AND subject = ?', 'artist_removed', 'artist:1'), /USING .*INDEX idx_identity_event_kind_subject/);
  assert.match(planOf('SELECT 1 FROM identity_event WHERE kind = ? AND detail = ? LIMIT 1', 'binding_removed', 'artist:1'), /USING .*INDEX idx_identity_event_kind_detail/);
  assert.match(planOf('SELECT * FROM binding_candidate WHERE artist_id = ?', 1), /USING INDEX idx_binding_candidate_artist/);
});
