// 第4阶段（用户 2026-12-19 裁决）：瀑布流宽高筛选端到端。
// 规则原文：条件可自由增删、与/或/非嵌套、整组开关；保存设置后即时作用于瀑布流；
// 未知尺寸暂放行，取得后重判；逐来源版本达标才准入；保留去重与分页（先筛后分页）。
// 本文件用真 SQLite、真瀑布流域装配（与组合根同型），只插本地事实，不触网。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { PAGE_SIZE } from '../../../src/server/waterfall/paging.js';

const PREFS_KEY = 'waterfall_resolution_filter';

const cmp = (axis, op, value) => ({ kind: 'cmp', axis, op, value });
const group = (op, children, enabled = true) => ({ kind: 'group', op, enabled, children });
const filter = (...children) => ({ enabled: true, root: group('and', children) });

// 用户裁决示例：长边至少 1700、短边至少 770。
const USER_EXAMPLE = filter(
  group('or', [cmp('width', 'gte', 1700), cmp('height', 'gte', 1700)]),
  group('and', [cmp('width', 'gte', 770), cmp('height', 'gte', 770)]),
);

function seedCard(env, { artistId, roundId, source = 'Y', sourcePid, resolution, postedAt }) {
  const workId = env.seed.work({ source, sourcePid, postedAt, resolution });
  env.seed.release({ roundId, artistId, source, workId });
  return workId;
}

test('第4阶段 端到端：保存的条件树即时作用于视图，未知尺寸暂放行', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist();
  const roundId = env.seed.round().id;
  const pass = seedCard(env, { artistId, roundId, sourcePid: 'y-pass', resolution: '1700x770', postedAt: 3 });
  const fail = seedCard(env, { artistId, roundId, sourcePid: 'y-fail', resolution: '1600x900', postedAt: 2 });
  const unknown = seedCard(env, { artistId, roundId, sourcePid: 'y-unknown', resolution: null, postedAt: 1 });

  assert.equal(env.view.buildView({}).items.length, 3, '未设置筛选时全部可见');
  env.prefs.set(PREFS_KEY, JSON.stringify(USER_EXAMPLE));
  const { items } = env.view.buildView({});
  assert.deepEqual(items.map((card) => card.workId).sort(), [pass, unknown].sort(), '达标与未知尺寸可见，不达标排除');
  assert.equal(items.find((card) => card.workId === fail), undefined, '不达标版本不得留在结果里');
});

test('第4阶段 端到端：逐来源版本判定——Y 不达标、D 达标时卡片保留且代表取达标来源', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist();
  const roundId = env.seed.round().id;
  const workId = env.seed.work({ source: 'Y', sourcePid: 'y-small', resolution: '800x600', postedAt: 2 });
  env.db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'D', 'd-big', 'available', NULL, 1)").run(workId);
  env.db.prepare('INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, NULL, NULL, ?)').run(workId, 'D', 'd-big', '2000x2000', env.clock());
  env.seed.release({ roundId, artistId, source: 'Y', workId });

  env.prefs.set(PREFS_KEY, JSON.stringify(USER_EXAMPLE));
  const { items } = env.view.buildView({});
  assert.equal(items.length, 1, '同一作品至少一个来源版本达标即保留');
  assert.equal(items[0].displaySource, 'D', '不达标的 Y 版本被排除，代表取达标来源');
});

test('第4阶段 端到端：先筛后分页——页容量与页数按筛后集合计算', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist();
  const roundId = env.seed.round().id;
  for (let i = 0; i < PAGE_SIZE + 5; i += 1) {
    seedCard(env, { artistId, roundId, sourcePid: `pass-${i}`, resolution: '2000x2000', postedAt: 1000 + i });
  }
  for (let i = 0; i < 7; i += 1) {
    seedCard(env, { artistId, roundId, sourcePid: `fail-${i}`, resolution: '800x600', postedAt: 2000 + i });
  }
  env.prefs.set(PREFS_KEY, JSON.stringify(USER_EXAMPLE));
  const view = env.view.buildView({});
  assert.equal(view.total, PAGE_SIZE + 5, '筛除项不计入总数');
  assert.equal(view.pageCount, Math.ceil((PAGE_SIZE + 5) / PAGE_SIZE), '页数按筛后集合计算，不留空洞页');
  assert.equal(view.items.length, PAGE_SIZE, '首页仍按既有页容量 40');
});

test('第4阶段 端到端：去重口径不变——同内容跨源仍只出一卡', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist();
  const roundId = env.seed.round().id;
  const digest = 'abcdef0123456789'.repeat(2);
  const y = env.seed.work({ source: 'Y', sourcePid: 'y-same', resolution: '2000x2000', postedAt: 2 });
  env.db.prepare('UPDATE work_version SET content_key = ? WHERE work_id = ?').run(digest, y);
  env.seed.release({ roundId, artistId, source: 'Y', workId: y });
  const d = env.seed.work({ source: 'D', sourcePid: 'd-same', resolution: '2000x2000', postedAt: 1 });
  env.db.prepare('UPDATE work_version SET content_key = ? WHERE work_id = ?').run(digest, d);
  env.seed.release({ roundId, artistId, source: 'D', workId: d });

  env.prefs.set(PREFS_KEY, JSON.stringify(USER_EXAMPLE));
  const { items } = env.view.buildView({});
  assert.equal(items.length, 1, '加入筛选不得改变既有跨源去重');
});

test('第4阶段 端到端：条件组全部关闭时恢复完整集合', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist();
  const roundId = env.seed.round().id;
  seedCard(env, { artistId, roundId, sourcePid: 'a', resolution: '800x600', postedAt: 1 });
  seedCard(env, { artistId, roundId, sourcePid: 'b', resolution: '2000x2000', postedAt: 2 });
  env.prefs.set(PREFS_KEY, JSON.stringify({ ...USER_EXAMPLE, enabled: false }));
  assert.equal(env.view.buildView({}).items.length, 2, '总开关关闭＝不筛选');
});