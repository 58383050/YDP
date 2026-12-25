// B05 M1 集成（从 view.test.js 拆出以满足 20 KB 上限）：已删除态、锚点保位、再访问日期回填、可用来源行与平台内 ID 序。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { fakeMoebooru } from '../platform/_fixture.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';

test('645 已删除态', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const w = env.seed.work({ source: 'Y', sourcePid: '77', postedAt: 100, tags: [] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w });
  env.seed.localFile({
    artistId,
    relPath: 'artist/77 画师.jpg',
    present: 0,
    owned: 1,
    versionId: env.seed.versionIdOf(w),
  });
  const { items } = env.view.buildView({});
  assert.equal(items.length, 1); // 不丢历史：已删除作品仍在序列
  assert.equal(items[0].present, 0); // 可辨识状态的数据前提（GM-026；M2 角标消费）
  assert.equal(items[0].relPath, 'artist/77 画师.jpg');
});

test('650 后台更新保位', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  for (let i = 1; i <= 45; i += 1) {
    const workId = env.seed.work({ source: 'Y', sourcePid: String(i), postedAt: i * 10, tags: [] });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  }
  const head = env.view.buildView({ anchorWorkId: 42 }); // 锚点＝第 42 旧的作品（页 2）
  assert.equal(head.page, 2);
  // 页码与画面同源（F1 整改）：锚点在页 2，items 必须是页 2 的切片（含锚点作品），不得仍是页 1
  assert.deepEqual(head.items.map((c) => c.workId), [41, 42, 43, 44, 45]);
  assert.ok(head.items.some((c) => c.workId === 42));
  // 普通批次更新（新增更旧作品在页 1 前部）→ 以当前浏览作品为锚点重建，锚点归属页如实回报
  const fresh = env.seed.work({ source: 'Y', sourcePid: '999', postedAt: 1, tags: [] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: fresh });
  const rebuilt = env.view.buildView({ anchorWorkId: 42 });
  assert.equal(rebuilt.page, 2); // 锚点作品仍在第 2 页（46 张，42 号在 41—80 区间）
  assert.deepEqual(rebuilt.anchor, { workId: 42, page: 2 });
  // 画面与页码同源：页 2 切片［40—45］（fresh 占索引 0，42 号索引 42 → 页 2）
  assert.deepEqual(rebuilt.items.map((c) => c.workId), [40, 41, 42, 43, 44, 45]);
  // 锚点不在当前合法筛选视图内 → null（明确反馈，不串画师、不展示错图）
  assert.equal(env.view.buildView({ anchorWorkId: 12345 }).anchor, null);
});

test('642 再访问回填真实上传日期（R01：revisited／versioned／无日期不清空）', async (t) => {
  // 生产链：首次准入响应无 created_at（016 加列后的存量行同型：posted_at=null）→
  // 再访问响应带真实日期 → 同一 work_source 行回填（admission 既有事务内，无第二写者）；
  // 无日期的再访问保留既有值，不抹成 null（GM-020：缺失是事实，不是清空指令）。
  const fake = await fakeMoebooru(t, {
    posts: [{ id: 31, md5: 'c1', tags: 'x', width: 10, height: 10, file_url: 'f', created_at: null }],
  });
  const env = createWaterfallEnv(t);
  const fetcher = () =>
    createRecordFetcher({
      login: { cookiesFor: () => '' },
      clients: () => createMoebooruClient({ origin: fake.origin }),
      pool: { run: async (_task, fn) => fn({ port: 0 }) }, // Y 直连，不经池（B02 既有口径）
    });
  const backfill = createBackfill(env.db, { now: env.clock });
  const row = () => env.db.prepare('SELECT posted_at FROM work_source WHERE source = ? AND source_pid = ?').get('Y', '31');
  await backfill.runBackfill('Y', () => fetcher().fetchAccountRecords('Y', 'uid'));
  assert.equal(row().posted_at, null); // 存量形态：首次响应无日期
  // ① 有日期再访问（revisited）：真实日期回填同一行
  fake.state.posts = [{ id: 31, md5: 'c1', tags: 'x', width: 10, height: 10, file_url: 'f', created_at: 1700000100 }];
  const r1 = await backfill.runBackfill('Y', () => fetcher().fetchAccountRecords('Y', 'uid'));
  assert.equal(r1.revisited, 1);
  assert.equal(row().posted_at, 1700000100 * 1000);
  // ② 版本变化（versioned）：内容变化路径同样回填
  fake.state.posts = [{ id: 31, md5: 'c2', tags: 'x', width: 10, height: 10, file_url: 'f', created_at: 1700000200 }];
  const r2 = await backfill.runBackfill('Y', () => fetcher().fetchAccountRecords('Y', 'uid'));
  assert.equal(r2.versioned, 1);
  assert.equal(row().posted_at, 1700000200 * 1000);
  // ③ 无日期不清空：响应缺日期保留既有值
  fake.state.posts = [{ id: 31, md5: 'c2', tags: 'x', width: 10, height: 10, file_url: 'f', created_at: null }];
  const r3 = await backfill.runBackfill('Y', () => fetcher().fetchAccountRecords('Y', 'uid'));
  assert.equal(r3.revisited, 1);
  assert.equal(row().posted_at, 1700000200 * 1000);
});

test('R02 展示来源取值消费可用来源行（失效行不污染日期/ID）', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  // 同一 work 两条 Y 行（真实形态：P 回链归同可产生同平台多行）：Y11 已确认失效但持有
  // 旧日期 100/pid 11，Y22 可用日期 50——展示来源选 Y，日期/平台 ID 必须取可用行 Y22。
  const wA = env.seed.work({ source: 'Y', sourcePid: '11', postedAt: 100, tags: [] });
  env.db.prepare("UPDATE work_source SET status = 'unavailable_confirmed' WHERE work_id = ?").run(wA);
  env.db
    .prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'Y', '22', 'available', NULL, 50)")
    .run(wA);
  const wB = env.seed.work({ source: 'Y', sourcePid: '30', postedAt: 60, tags: [] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: wA });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: wB });
  const { items } = env.view.buildView({});
  // A 的排序键取可用行 Y22（50）而非失效行 Y11（100）：50 < 60 → A 在 B 前
  assert.deepEqual(items.map((c) => c.workId), [wA, wB]);
  // 卡片来源行如实携带两行事实（读取不丢历史），但排序键只用可用行
  assert.equal(items[0].sources.length, 2);
});

test('672 普通批次更新保位（整轮重排例外随 688/M5）', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const w1 = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 100, tags: [] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w1 });
  env.view.buildView({ anchorWorkId: w1 });
  // 补录旧作不置顶（GM-323）：按全局时间入位（旧→新），锚点作品随序列如实回报归属页
  const w0 = env.seed.work({ source: 'Y', sourcePid: '0', postedAt: 50, tags: [] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w0 });
  const rebuilt = env.view.buildView({ anchorWorkId: w1 });
  assert.deepEqual(rebuilt.items.map((c) => c.workId), [w0, w1]); // 旧→新，无置顶
  assert.deepEqual(rebuilt.anchor, { workId: w1, page: 1 }); // w1 在 2 张中的第 1 页
});

test('666 平台内ID序（入库顺序与平台ID序相反）', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  // 先入库平台 ID 900（本地 work.id 自增在前），后入库平台 ID 100，同一上传时间：
  // 并列打破必须按平台作品 ID 序（100→900），不随入库自增序（一审 F2 探针同型，反向播种）。
  const w900 = env.seed.work({ source: 'Y', sourcePid: '900', postedAt: 100, tags: [] });
  const w100 = env.seed.work({ source: 'Y', sourcePid: '100', postedAt: 100, tags: [] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w900 });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w100 });
  const { items } = env.view.buildView({});
  assert.deepEqual(items.map((c) => c.workId), [w100, w900]); // 平台 ID 序，非入库序
  assert.deepEqual(items.map((c) => c.sources[0].sourcePid), ['100', '900']);
});
