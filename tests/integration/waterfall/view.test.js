// B05 M1 集成：读模型生产链（gates.releaseSet → WF/REPO → WF/VIEW → 纯函数）与 posted_at 写入链。
// 判据＝§7 验法；642 写入链走真生产构造（假站点真 HTTP：adapter → recordFetcher → backfill →
// admission 唯一写库），不向末端夹具补日期；画师勾选/本地文件只读既有域表（§4）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { fakeMoebooru, fakeDanbooru } from '../platform/_fixture.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';

test('640 首次收录遵循「导入时仅勾选新画师」设置（默认不叠加，开启独占勾选入瀑布流）', () => {
  const env = createWaterfallEnv(test);
  const priorId = env.seed.artist({ selected: true });
  const skippedId = env.identityRepo.ensureArtistFromFolder('some-artist-default-off');
  assert.equal(env.identityRepo.isSelected(skippedId), false);
  assert.deepEqual(env.identityRepo.listSelection(), [priorId]);
  // 开启后首次收录改为独占勾选该新画师并进入瀑布流读取范围
  env.prefs.set('import_select_only_new_artist', 'true');
  const artistId = env.identityRepo.ensureArtistFromFolder('some-artist');
  assert.deepEqual(env.identityRepo.listSelection(), [artistId]);
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: '100', postedAt: 1000, tags: ['a'] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  const { items } = env.view.buildView({});
  assert.equal(items.length, 1);
  assert.equal(items[0].workId, workId);
});

test('642 posted_at 写入链', async (t) => {
  // 生产构造链：假 Moebooru（created_at 秒级）→ 适配器（yandere.js#toPostedAtMs 输出侧权威）→
  // recordFetcher 透传 → backfill → admission 唯一写库点 INSERT（016 列）→ WF/REPO 读。
  const fake = await fakeMoebooru(t, {
    posts: [
      { id: 11, md5: 'aaa1', tags: 'a b', width: 100, height: 200, file_url: 'x', created_at: 1700000100 },
      { id: 12, md5: 'aaa2', tags: 'a', width: 300, height: 400, file_url: 'y', created_at: 1700000200 },
    ],
  });
  const env = createWaterfallEnv(t);
  const client = createMoebooruClient({ origin: fake.origin });
  const fetcher = createRecordFetcher({
    login: { cookiesFor: () => '' },
    clients: () => client,
    pool: { run: async (_task, fn) => fn({ port: 0 }) }, // Y/D 直连，不经池（B02 既有口径）
  });
  const backfill = createBackfill(env.db, { now: env.clock });
  const result = await backfill.runBackfill('Y', async () => fetcher.fetchAccountRecords('Y', 'uid'));
  assert.equal(result.independent, 2);
  const rows = env.db.prepare('SELECT source_pid, posted_at FROM work_source WHERE source = ? ORDER BY source_pid').all('Y').map((r) => ({ ...r }));
  assert.deepEqual(rows, [
    { source_pid: '11', posted_at: 1700000100 * 1000 }, // 秒 → 毫秒（转换只在适配器输出侧单点）
    { source_pid: '12', posted_at: 1700000200 * 1000 },
  ]);
  // 同链 Danbooru（created_at ISO）：同一唯一权威符号，unit='iso'
  const fakeD = await fakeDanbooru(t);
  fakeD.state.posts = [{ id: 21, md5: 'bbb1', tag_string: 'c', file_url: 'z', source: null, created_at: '2026-01-02T03:04:05Z' }];
  const clientD = createDanbooruClient({ origin: fakeD.origin });
  const fetcherD = createRecordFetcher({ login: { cookiesFor: () => '' }, clients: () => clientD, pool: { run: async (_t, fn) => fn({ port: 0 }) } });
  await backfill.runBackfill('D', async () => fetcherD.fetchAccountRecords('D', 'uid2'));
  const dRow = env.db.prepare("SELECT posted_at FROM work_source WHERE source = 'D'").get();
  assert.equal(dRow.posted_at, Date.parse('2026-01-02T03:04:05Z'));
  // 读面：排序键取的是 posted_at（非 created_at/入库时间）
  const artistId = env.identityRepo.ensureArtistFromFolder('wf');
  env.identityRepo.setSelection(artistId, true);
  const round = env.seed.round();
  for (const w of env.db.prepare('SELECT id FROM work').all()) {
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w.id });
  }
  const { items } = env.view.buildView({});
  const yPosted = items.filter((c) => c.sources[0].source === 'Y').map((c) => c.sources[0].postedAt);
  assert.deepEqual(yPosted, [1700000100 * 1000, 1700000200 * 1000]);
});

test('646 同PID各页独立卡片', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: '900', postedAt: 500, pages: 2, resolution: '800x1200' });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });
  // 各页独立下载事实：p0 已取得在盘、p1 从未取得（local_file 只读，无 per-work 列）
  env.seed.localFile({
    artistId,
    relPath: 'artist/900 p0 画师.jpg',
    present: 1,
    owned: 1,
    versionId: env.seed.versionIdOf(workId, 'p0'),
  });
  const { items } = env.view.buildView({});
  assert.equal(items.length, 2); // 一页一卡
  assert.deepEqual(items.map((c) => c.pageKey), ['p0', 'p1']);
  assert.equal(items[0].owned, 1); // p0 下载事实独立成立
  assert.equal(items[1].owned, null); // p1 无本地文件事实
  assert.equal(items[1].relPath, null);
});

test('649 勾选名单持久', () => {
  const env = createWaterfallEnv(test);
  const selected = env.seed.artist({ selected: true });
  const unselected = env.seed.artist({ selected: false });
  const round = env.seed.round();
  const w1 = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 100 });
  const w2 = env.seed.work({ source: 'Y', sourcePid: '2', postedAt: 200 });
  env.seed.release({ roundId: round.id, artistId: selected, source: 'Y', workId: w1 });
  env.seed.release({ roundId: round.id, artistId: unselected, source: 'Y', workId: w2 });
  // 勾选集合是既有 artist_selection 表事实（重启/跨用例持久），读取面只消费不复制
  const { items } = env.view.buildView({});
  assert.deepEqual(items.map((c) => c.workId), [w1]);
});

test('667 生产调用链', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  // 登记（gates.submitCandidate 同一写路径）→ released → REPO 装配 → VIEW 排序
  const wOld = env.seed.work({ source: 'Y', sourcePid: '10', postedAt: 100, tags: [] });
  const wNew = env.seed.work({ source: 'P', sourcePid: '11', postedAt: 200, tags: [] });
  const wMid = env.seed.work({ source: 'D', sourcePid: '12', postedAt: 150, tags: [] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: wNew });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId: wOld });
  env.seed.release({ roundId: round.id, artistId, source: 'D', workId: wMid });
  const { items } = env.view.buildView({});
  assert.deepEqual(items.map((c) => c.workId), [wOld, wMid, wNew]); // 全局旧→新（GATES→REPO→VIEW）
});

test('112 筛后逻辑分页边界', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  for (let i = 1; i <= 41; i += 1) {
    const workId = env.seed.work({ source: 'Y', sourcePid: String(i), postedAt: i * 10, tags: [] });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  }
  const head = env.view.buildView({});
  assert.equal(head.items.length, 40); // 固定 40（G120）
  assert.equal(head.page, 1);
  assert.equal(head.pageSize, 40);
  assert.equal(head.totalKnown, true); // 已合法发布集合在本地，总数如实已知
  assert.equal(head.pageCountConfirmed, true);
  const next = env.view.seekPage({ viewId: head.viewId, version: head.version, page: 2 });
  assert.equal(next.ok, true);
  assert.equal(next.items.length, 1); // 末页不足 40 正常显示
  assert.equal(next.page, 2);
});

test('114 超大页归末页原子提交', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  for (let i = 1; i <= 45; i += 1) {
    const workId = env.seed.work({ source: 'Y', sourcePid: String(i), postedAt: i * 10, tags: [] });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  }
  const head = env.view.buildView({});
  // 超大页：确证真实末页后夹取，页码与画面一次返回（G121 原子提交）
  const far = env.view.seekPage({ viewId: head.viewId, version: head.version, page: 9999 });
  assert.deepEqual({ ok: far.ok, page: far.page, count: far.items.length }, { ok: true, page: 2, count: 5 });
  // 旧版本拒绝（G122 不拼不同版本）；失败不改当前页，原因随载荷
  const stale = env.view.seekPage({ viewId: head.viewId, version: head.version - 1, page: 1 });
  assert.deepEqual(stale, { ok: false, reason: 'stale_view' });
  const otherView = env.view.seekPage({ viewId: 'wf-other', version: head.version, page: 1 });
  assert.deepEqual(otherView, { ok: false, reason: 'stale_view' });
});

test('115 冻结与刷新替换', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const w1 = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 100, tags: [] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w1 });
  const v1 = env.view.buildView({});
  assert.equal(v1.items.length, 1);
  // 后台新增已发布作品（普通批次更新）→ 主动刷新：只读已有数据重建，原子切换（GM-048/G122）
  const w2 = env.seed.work({ source: 'Y', sourcePid: '2', postedAt: 200, tags: [] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w2 });
  const v2 = env.view.buildView({ viewId: v1.viewId });
  assert.equal(v2.viewId, v1.viewId); // 同一浏览文档刷新：视图身份沿用
  assert.equal(v2.version, v1.version + 1); // 原子换快照
  assert.equal(v2.items.length, 2);
  // 旧版本 seek 拒绝（冻结成员/顺序/页号映射只对同一快照版本成立）
  assert.deepEqual(env.view.seekPage({ viewId: v1.viewId, version: v1.version, page: 1 }), { ok: false, reason: 'stale_view' });
  // 刷新失败保留旧快照（G122）：装配抛错时不切换——旧版本仍 seek 回原成员
  const original = env.repository.cardsOf;
  env.repository.cardsOf = () => {
    throw new Error('boom');
  };
  assert.throws(() => env.view.buildView({ viewId: v2.viewId }), /boom/);
  env.repository.cardsOf = original;
  const kept = env.view.seekPage({ viewId: v2.viewId, version: v2.version, page: 1 });
  assert.equal(kept.ok, true);
  assert.deepEqual(kept.items.map((c) => c.workId), v2.items.map((c) => c.workId)); // 版本与内容原样
});

test('4 黑名单经 ui_pref 生效（不删数据）', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const wHit = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 100, tags: ['東方'] });
  const wKeep = env.seed.work({ source: 'Y', sourcePid: '2', postedAt: 200, tags: ['scenery'] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: wHit });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: wKeep });
  env.prefs.set('waterfall_blacklist', JSON.stringify(['東方']));
  const { items } = env.view.buildView({});
  assert.deepEqual(items.map((c) => c.workId), [wKeep]); // 只隐藏命中
  // 不删数据：work_source/work_meta 等库内事实原样（命中词后续移除即恢复显示）
  assert.equal(env.db.prepare('SELECT COUNT(*) AS n FROM work_source').get().n, 2);
  env.prefs.set('waterfall_blacklist', '[]');
  assert.equal(env.view.buildView({}).items.length, 2);
});
