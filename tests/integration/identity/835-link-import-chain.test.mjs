// seq 835 / 1098：跨站链接导入完整链（真实领域核实 → 候选/绑定 → 目录 → 新账号首次全量）。
// 复用 835-link-coverage（解析层）、835-import-folder（Y 目录）、617-first-full（首次全量回写）与
// 135-firstparty（一手站点适配器）的夹具；本文件只补「链接→真实领域核实→绑定→首次全量」组合缺口。
// 站点响应一律为合成数据；适配器出网经 createPlatformClientFactory 的 extract/request 注入，不触外网。
import test from 'node:test';
import assert from 'node:assert/strict';
import { libraryFixture, makeFolder } from '../library/_fixture.js';
import { createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { createCrawlStartup } from '../../../src/server/crawl/startup.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';

function json(status, body) {
  return { status, headers: {}, body: JSON.stringify(body) };
}

function chainEnv(t, { extractRows, request } = {}) {
  const fixture = libraryFixture(t);
  const { db, services } = fixture;
  createPriorityResolver(db).registerGalleryBoorus();
  db.prepare(`INSERT OR REPLACE INTO source_adapter(source,state,target_domain)
    VALUES ('S','active','https://www.sakugabooru.com')`).run();
  const enrolled = [];
  let startupRef = null;
  const repo = createIdentityRepository(db, {
    onFetchScopeAdded: (id) => { enrolled.push(id); startupRef?.enroll(id); },
  });
  const extract = async function* ({ platform, url }) {
    const params = new URL(url).searchParams;
    const tags = params.get('tags') ?? (params.get('id') ? `id:${params.get('id')}` : '');
    for (const row of extractRows?.(platform, tags, url) ?? []) yield row;
  };
  const clientFor = createPlatformClientFactory(db, extract, undefined, { request });
  const crawlRepo = createCrawlRepository(db);
  let tick = 1700000000000;
  const clock = () => (tick += 1);
  const rounds = createRounds({ repository: crawlRepo, clock, listVersions: createVersions(db).listByWork });
  const scheduler = createScheduler({ repository: crawlRepo, isSelected: () => true, clock });
  const gates = createGates({ repository: crawlRepo, clock });
  const queue = createRescanQueue({ repository: crawlRepo, clock });
  const startup = createCrawlStartup({
    rounds, identityRepo: repo, scheduler, queue, publish: () => {}, wake: () => {},
  });
  startupRef = startup;
  const fetchGet = async (href) => ({ ok: true, status: 200, finalUrl: href, headers: { accountUid: '' } });
  const route = createIdentifyRoutes({ repo, clientFor, fetchGet, db, library: services })
    .find((item) => item.path === '/api/identify');
  const admission = createAdmission(db);
  const crawl = { db, repository: crawlRepo, rounds, scheduler, gates, admission, queue, clock };
  return { ...fixture, repo, clientFor, route, startup, crawl, enrolled };
}

function assertBound(env, result, source, uid, label) {
  assert.equal(result.outcome, 'ok', label);
  assert.equal(result.candidates.length, 1, label);
  const [cand] = result.candidates;
  assert.equal(cand.platform, source, label);
  assert.equal(cand.accountUid, uid, label);
  assert.equal(cand.strength, 'strong', label);
  const artistId = cand.account.artist_id;
  assert.deepEqual(env.repo.listAccounts(artistId).map((a) => [a.platform, a.account_uid]),
    [[source, uid]], label);
  assert.ok(env.enrolled.includes(artistId), `${label} 新账号导入须触发首次全量登记`);
  const tasks = env.crawl.repository.listTasksByStatus(['queued', 'running', 'yielding'], { excludeRescans: true });
  assert.deepEqual(tasks.map((task) => [task.artist_id, task.scope]),
    [[artistId, 'full_history']], label);
  return artistId;
}

test('835 G/R34/S 作品与标签页经真实适配器核实后绑定并登记首次全量', async (t) => {
  const rowsBy = {
    G: (tags) => (tags === 'id:654' || tags === 'g_artist')
      ? [{ id: 654, tags_artist: 'g_artist', tags: 'g_artist', file_url: 'https://img.test/g654.jpg' }] : [],
    R34: (tags) => (tags === 'r_artist' || tags === 'id:987')
      ? [{ id: 987, tags_artist: 'r_artist', tags: 'r_artist', file_url: 'https://img.test/r987.jpg' }] : [],
  };
  const request = async (url) => {
    const u = new URL(url);
    if (u.pathname === '/post.json' && u.searchParams.get('tags') === 'id:999') {
      return json(200, { tags: { s_artist: 'artist' } });
    }
    if (u.pathname === '/artist.json' && u.searchParams.get('name') === 's_artist') {
      return json(200, [{ id: '701', name: 's_artist' }]);
    }
    return json(404, {});
  };
  for (const [source, url, uid] of [
    ['G', 'https://gelbooru.com/index.php?page=post&s=view&id=654', 'g_artist'],
    ['G', 'https://gelbooru.com/index.php?page=post&s=list&tags=g_artist', 'g_artist'],
    ['R34', 'https://rule34.xxx/index.php?page=post&s=view&id=987', 'r_artist'],
    ['R34', 'https://rule34.xxx/index.php?page=post&s=list&tags=r_artist', 'r_artist'],
    ['S', 'https://www.sakugabooru.com/post/show/999', '701'],
    ['S', 'https://www.sakugabooru.com/post?tags=s_artist', '701'],
  ]) {
    const env = chainEnv(t, { extractRows: (platform, tags) => rowsBy[platform]?.(tags) ?? [], request });
    await env.startup.register(Promise.resolve());
    const result = await env.route.handler({ body: { url, createArtist: true } });
    await new Promise((resolve) => setImmediate(resolve));
    const artistId = assertBound(env, result, source, uid, url);
    assert.ok(env.repo.getFetchScope(artistId), url);
  }
});

test('835 P 主页/作品/pximg 直图经真实领域核实后绑定并登记首次全量', async (t) => {
  const request = async (url) => {
    const u = new URL(url);
    if (u.pathname === '/ajax/user/9001') {
      return json(200, { error: false, body: { userId: 9001, name: '画师甲' } });
    }
    if (u.pathname === '/ajax/illust/555') {
      return json(200, { error: false, body: { id: '555', userId: 9001, userName: '画师甲', tags: { tags: [] } } });
    }
    return json(404, {});
  };
  for (const url of [
    'https://www.pixiv.net/users/9001',
    'https://www.pixiv.net/artworks/555',
    'https://i.pximg.net/img-original/img/2024/01/01/00/00/00/555_p0.jpg',
  ]) {
    const env = chainEnv(t, { request });
    await env.startup.register(Promise.resolve());
    const result = await env.route.handler({ body: { url, createArtist: true } });
    await new Promise((resolve) => setImmediate(resolve));
    assertBound(env, result, 'P', '9001', url);
  }
});

test('835 Y/D 作品链接经真实适配器核实后绑定并登记首次全量', async (t) => {
  const request = async (url) => {
    const u = new URL(url);
    if (u.pathname === '/post.json' && u.searchParams.get('tags') === 'id:777') {
      return json(200, { tags: { y_artist: 'artist' } });
    }
    if (u.pathname === '/artist.json' && u.searchParams.get('name') === 'y_artist') {
      return json(200, [{ id: '501', name: 'y_artist' }]);
    }
    if (u.pathname === '/posts/888.json') {
      return json(200, { id: 888, tag_string_artist: 'd_artist', tag_string: 'd_artist' });
    }
    if (u.pathname === '/artists.json' && u.searchParams.get('search[name]') === 'd_artist') {
      return json(200, [{ id: '601', name: 'd_artist' }]);
    }
    return json(404, {});
  };
  for (const [source, url, uid] of [
    ['Y', 'https://yande.re/post/show/777', '501'],
    ['D', 'https://danbooru.donmai.us/posts/888', '601'],
  ]) {
    const env = chainEnv(t, { request });
    await env.startup.register(Promise.resolve());
    const result = await env.route.handler({ body: { url, createArtist: true } });
    await new Promise((resolve) => setImmediate(resolve));
    assertBound(env, result, source, uid, url);
  }
});

async function checkBooruHomepage(t, source, url, uid) {
  const md5 = '0123456789abcdef0123456789abcdef';
  const request = async (url) => {
    const u = new URL(url);
    if (u.pathname === '/artist.json' && (u.searchParams.get('id') === '501' || u.searchParams.get('name') === 'y_artist')) {
      return json(200, [{ id: '501', name: 'y_artist' }]);
    }
    if (u.pathname === '/post.json') {
      return json(200, {
        posts: [{ id: 700, md5, tags: 'y_artist', tags_artist: 'y_artist' }],
        tags: { y_artist: 'artist' },
      });
    }
    if (u.pathname === '/artists/601.json') return json(200, { id: 601, name: 'd_artist' });
    if (u.pathname === '/artists.json') return json(200, [{ id: '601', name: 'd_artist' }]);
    if (u.pathname === '/posts.json') {
      return json(200, [{ id: 888, md5, tag_string_artist: 'd_artist', tag_string: 'd_artist' }]);
    }
    return json(404, {});
  };
  const env = chainEnv(t, { request });
  await env.startup.register(Promise.resolve());
  const result = await env.route.handler({ body: { url, createArtist: true } });
  await new Promise((resolve) => setImmediate(resolve));
  assertBound(env, result, source, uid, url);
}

test('835 Y 专用画师主页经真实领域核实后绑定并登记首次全量', (t) =>
  checkBooruHomepage(t, 'Y', 'https://yande.re/artist/show/501', '501'));

test('835 D 专用画师主页经真实领域核实后绑定并登记首次全量', (t) =>
  checkBooruHomepage(t, 'D', 'https://danbooru.donmai.us/artists/601', '601'));

const FIRST_PARTY = [
  ['TWITTER', 'art', 'x.com/Art', 'x.com/Art/status/123/photo/1', { tweet_id: '123', author: { name: 'Art' } }],
  ['BLUESKY', 'art.test', 'bsky.app/profile/art.test', 'bsky.app/profile/art.test/post/3ab', { post_id: '3ab', author: { handle: 'art.test' } }],
  ['SKEB', 'art', 'skeb.jp/@art', 'skeb.jp/@art/works/8', { post_num: 8, creator: { screen_name: 'art' } }],
  ['MISSKEY', 'art', 'misskey.io/@art', 'misskey.io/notes/a3', { id: 'a3', user: { username: 'art' } }],
  ['PAWOO', 'art', 'pawoo.net/@art', 'pawoo.net/@art/83', { id: '83', account: { username: 'art' } }],
  ['ARTSTATION', 'art', 'art.artstation.com', 'www.artstation.com/artwork/Ab3', { hash_id: 'Ab3', user: { username: 'art' } }],
  ['DEVIANTART', 'art', 'www.deviantart.com/art', 'www.deviantart.com/art/art/Sky-73', { index: 73, username: 'art' }],
  ['TUMBLR', 'art', 'www.tumblr.com/art', 'art.tumblr.com/post/45/sky', { id: 45, blog_name: 'art' }],
  ['NEWGROUNDS', 'art', 'art.newgrounds.com', 'www.newgrounds.com/art/view/art/sky', { user: 'art', slug: 'sky' }],
  ['BILIBILI', '31', 'space.bilibili.com/31', 't.bilibili.com/987', { id: '987', user_id: 31 }],
  ['WEIBO', '31', 'weibo.com/u/31', 'weibo.com/31/AbC', { status: { id: 55, mblogid: 'AbC', user: { id: 31 } } }],
  ['LOFTER', 'art', 'art.lofter.com', 'art.lofter.com/post/a_ff', { id: 255, blog_name: 'art', blogInfo: { blogId: 10 } }],
];

test('835 一手站点主页与作品链接经真实适配器核实后绑定并登记首次全量', async (t) => {
  for (const [source, uid, home, post, data] of FIRST_PARTY) {
    const rows = () => [{ ...data, num: 1, file_url: 'https://cdn.test/one.jpg', thumbnail_url: 'https://cdn.test/thumb.jpg' }];
    for (const url of [`https://${home}`, `https://${post}?ref=share`]) {
      const env = chainEnv(t, { extractRows: () => rows() });
      await env.startup.register(Promise.resolve());
      const result = await env.route.handler({ body: { url, createArtist: true } });
      await new Promise((resolve) => setImmediate(resolve));
      assertBound(env, result, source, uid, `${source} ${url}`);
    }
  }
});

test('835 Yande MD5 直图查询无有效证据时不绑定不建档', async (t) => {
  const md5 = '0123456789abcdef0123456789abcdef';
  const requests = [];
  const env = chainEnv(t, {
    request: async (url) => { requests.push(url); return json(200, { posts: [], tags: {} }); },
  });
  await env.startup.register(Promise.resolve());
  for (const url of [
    `https://files.yande.re/image/${md5}/yande.re%20789.jpg`,
    `https://yande.re/image/${md5}/foo.jpg`,
  ]) {
    const result = await env.route.handler({ body: { url, createArtist: true } });
    assert.deepEqual(result, { outcome: 'uncertain', candidates: [] }, url);
  }
  assert.ok(requests.every((url) => new URL(url).hostname.endsWith('yande.re')), '只可查询可信 Yande 域');
  assert.deepEqual(env.repo.listAllAccounts(), []);
  assert.deepEqual(env.repo.listArtists(), []);
  assert.deepEqual(env.enrolled, []);
});

test('835 未知/伪造域及无可靠线索直图不联网不臆造 ID', async (t) => {
  const md5 = '0123456789abcdef0123456789abcdef';
  const requests = [];
  const env = chainEnv(t, { request: async (url) => { requests.push(url); return json(404, {}); } });
  await env.startup.register(Promise.resolve());
  for (const url of [
    `https://cdn.donmai.us/original/ab/cd/${md5}.jpg`,
    'https://img3.gelbooru.com/images/ab/cd/abcd.jpg',
    'https://us.rule34.xxx/images/123/abcd.jpg',
    'https://www.sakugabooru.com/data/abcd.jpg',
    'https://example.com/post/1',
    'https://yande.re.example/post/show/1',
  ]) {
    const result = await env.route.handler({ body: { url, createArtist: true } });
    assert.deepEqual(result, { outcome: 'uncertain', candidates: [] }, url);
  }
  assert.deepEqual(requests, [], '未知/伪造域及无可靠线索直图不得触发站点查询或臆造 ID');
  assert.deepEqual(env.repo.listAllAccounts(), []);
  assert.deepEqual(env.repo.listArtists(), []);
  assert.deepEqual(env.enrolled, []);
});

test('835 一手站点主页导入成功后立即创建同名画师文件夹', async (t) => {
  const [, , home, , data] = FIRST_PARTY[0];
  const env = chainEnv(t, {
    extractRows: () => [{ ...data, num: 1, file_url: 'https://cdn.test/one.jpg' }],
  });
  const result = await env.route.handler({ body: { url: `https://${home}`, createArtist: true } });
  assert.equal(result.outcome, 'ok');
  const artistId = result.candidates[0].account.artist_id;
  const folder = env.services.repo.getFolder(artistId);
  assert.ok(folder, '链接导入成功后必须立即创建画师文件夹（当前产品未创建）');
  assert.equal(folder.rel_path, env.repo.currentName(artistId));
});

test('835 G 作品导入遇到同名文件夹时复用原画师', async (t) => {
  const rows = (tags) => (tags === 'id:654' || tags === 'g_artist')
    ? [{ id: 654, tags_artist: 'g_artist', tags: 'g_artist', file_url: 'https://img.test/g654.jpg' }] : [];
  const env = chainEnv(t, { extractRows: (platform, tags) => rows(tags) });
  makeFolder(env.libraryRoot, 'g_artist', {});
  await env.services.verifyAtStartup();
  const owner = env.services.repo.findFolderByRelPath('g_artist').artist_id;
  const paused = await env.route.handler({
    body: { url: 'https://gelbooru.com/index.php?page=post&s=view&id=654', createArtist: true },
  }).catch((error) => error);
  assert.equal(paused.status, 409, '同名目录先暂停确认');
  assert.equal(paused.payload?.ownerArtistId, owner);
  const result = await env.route.handler({
    body: { url: 'https://gelbooru.com/index.php?page=post&s=view&id=654', createArtist: false, artistId: owner },
  });
  assert.equal(result.outcome, 'ok');
  const account = env.repo.listAllAccounts()[0];
  assert.equal(account.artist_id, owner, '同名文件夹已存在时须复用原画师');
  assert.equal(env.repo.listArtists().length, 1, '不得为同名文件夹另建第二个画师');
});

test('835 链接导入的新账号首次全量完成后记录 first_full_done=1', async (t) => {
  const request = async (url) => {
    const u = new URL(url);
    if (u.pathname === '/post.json' && u.searchParams.get('tags') === 'id:777') {
      return json(200, { tags: { y_artist: 'artist' } });
    }
    if (u.pathname === '/artist.json' && u.searchParams.get('name') === 'y_artist') {
      return json(200, [{ id: '501', name: 'y_artist' }]);
    }
    return json(404, {});
  };
  const env = chainEnv(t, { request });
  await env.startup.register(Promise.resolve());
  const result = await env.route.handler({
    body: { url: 'https://yande.re/post/show/777', createArtist: true },
  });
  await new Promise((resolve) => setImmediate(resolve));
  const artistId = result.candidates[0].account.artist_id;
  const [task] = env.crawl.repository.listTasksByStatus(['queued', 'running', 'yielding'], { excludeRescans: true });
  assert.equal(task.scope, 'full_history');
  const engine = createTestEngine(env.crawl, {
    accountsOf: env.repo.listAccounts,
    fetchRecords: async () => [yRecord(1)],
  });
  await engine.runTasks();
  assert.equal(env.crawl.repository.getTask(task.id).status, 'done');
  const [account] = env.repo.listAccounts(artistId);
  assert.equal(account.first_full_done, 1, '首次全量成功后必须写回完成位（当前从未写入）');
});

test('835 Yande 图片直链 MD5 须经站点核实后才可绑定画师', async (t) => {
  const md5 = '0123456789abcdef0123456789abcdef';
  const requests = [];
  const request = async (url) => {
    requests.push(url);
    const u = new URL(url);
    const tags = u.searchParams.get('tags') ?? '';
    if (u.pathname === '/post.json' && (tags.includes(md5) || tags === 'id:789')) {
      return json(200, {
        posts: [{ id: 789, md5, tags: 'y_artist', tags_artist: 'y_artist' }],
        tags: { y_artist: 'artist' },
      });
    }
    if (u.pathname === '/artist.json' && u.searchParams.get('name') === 'y_artist') {
      return json(200, [{ id: '501', name: 'y_artist' }]);
    }
    return json(404, {});
  };
  const env = chainEnv(t, { request });
  const result = await env.route.handler({
    body: { url: `https://files.yande.re/image/${md5}/yande.re%20789.jpg`, createArtist: true },
  });
  assert.equal(result.outcome, 'ok', 'Yande MD5 直链须经站点查证，不得直接判未知或臆造作品号');
  assert.equal(result.candidates[0].platform, 'Y');
  assert.equal(result.candidates[0].accountUid, '501');
  assert.ok(requests.some((url) => url.includes(md5)), '必须实际向站点查询该 MD5');
});
