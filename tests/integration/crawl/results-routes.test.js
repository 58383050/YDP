// B04 M5 成果页取数集成（§5.1 GET /api/dashboard/results；真库＋真 handler）。
// 覆盖：341/342/346/347 批次总览与参与画师、350—355/361 文本匹配、362/364/365 来源筛选组合、
// SUP-04/SUP-10 先筛后分页与页号钳制、445 可信核实时间、383 后台新增入列。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createResultsFixture, NOW } from './_results-fixture.js';

async function getJson(base, query) {
  const res = await fetch(`${base}/api/dashboard/results${query}`);
  assert.equal(res.status, 200);
  return res.json();
}

// 每画师播种真实 crawl_work 行（Y/D 单图帖无版本行＝单页真实事实），再统一结算为可信行。
function seedBatch(f, { batchId = 'batch-1' } = {}) {
  const round = f.addRound({ batchId });
  return { round, batchId };
}

test('341/342/346/347 批次总览先于画师分组；只列真实参与画师、按既有画师列表顺序', async (t) => {
  const f = createResultsFixture(t);
  f.addArtist(3, '丙未参与');
  f.addArtist(1, '甲画师');
  f.addArtist(2, '乙画师');
  const { round, batchId } = seedBatch(f);
  f.participate({ batchId, artistId: 1, source: 'Y' });
  f.participate({ batchId, artistId: 2, source: 'P' });
  f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId: 11 });
  f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId: 12 });
  f.settle(round.id);
  f.addStat({ roundId: round.id, takenAt: NOW - 50 });
  const base = await f.startServer();

  const body = await getJson(base, '');
  // 347：未参与者（画师 3）不入列；参与但新增 0（画师 2 仅 P 参与、无 P 成果）仍保留。
  assert.deepEqual(body.groups.map((g) => g.artistId), [1, 2], '346：按既有画师列表 id 顺序，不按抓取时间');
  assert.equal(body.total, 2);
  // 341：批次总览在前（载荷先给 overview），三卡顺序 newPages/completeWorks/partialWorks。
  assert.deepEqual(body.overview.kpis.map((k) => k.key), ['newPages', 'completeWorks', 'partialWorks']);
  assert.equal(body.overview.kpis[0].value, 2, 'Y×2 单图帖＝2 个真实新增页');
  assert.equal(body.overview.kpis[1].value, 2);
  assert.equal(body.overview.kpis[2].value, 0);
  assert.equal(body.overview.verifiedAt, NOW - 50, '445：最近可信核实时间取真实轮次快照时刻');
  // 342：画师组内按真实来源给出明细。
  const first = body.groups[0];
  assert.deepEqual(first.sources.map((s) => s.key), ['Y']);
  assert.equal(first.summary.newPages, 2);
  assert.equal(first.sources[0].newPages, 2);
  // 347：参与但确认新增 0 的画师保留，且不伪造 0 以外数字。
  const second = body.groups[1];
  assert.deepEqual(second.participated, ['P']);
  assert.equal(second.summary.newPages, 0);
});

test('350/351/353 搜索字段＝显示名＋合法账号＋有效别名，连续包含、拉丁大小写不敏感', async (t) => {
  const f = createResultsFixture(t);
  f.addArtist(1, '小明');
  f.addArtist(2, 'Ming123');
  f.addAccount(1, { platform: 'Y', accountUid: 'ming-acct', displayName: 'Ming Account' });
  f.addAlias(2, '明画师');
  const { round, batchId } = seedBatch(f);
  for (const id of [1, 2]) f.participate({ batchId, artistId: id, source: 'Y' });
  f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId: 11 });
  f.addWork({ roundId: round.id, artistId: 2, source: 'Y', workId: 21 });
  f.settle(round.id);
  const base = await f.startServer();

  const byAccount = await getJson(base, '?q=ming-acct');
  assert.deepEqual(byAccount.groups.map((g) => g.artistId), [1], '350：合法账号可命中');
  const byAlias = await getJson(base, '?q=明画师');
  assert.deepEqual(byAlias.groups.map((g) => g.artistId), [2], '350：有效别名可命中');
  const mid = await getJson(base, '?q=123');
  assert.deepEqual(mid.groups.map((g) => g.artistId), [2], '351：连续子串任意位置包含');
  const upper = await getJson(base, '?q=MING');
  assert.deepEqual(upper.groups.map((g) => g.artistId), [1, 2], '353：大小写折叠（显示名/账号）');
});

test('354/355/361 中文显示名拼音全拼与逐字首字母；多关键词逐词 AND 可跨字段', async (t) => {
  const f = createResultsFixture(t);
  f.addArtist(1, '小明');
  f.addArtist(2, '星空猫');
  f.addAccount(1, { platform: 'Y', accountUid: 'ming123', displayName: 'ming' });
  const { round, batchId } = seedBatch(f);
  for (const id of [1, 2]) f.participate({ batchId, artistId: id, source: 'Y' });
  f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId: 11 });
  f.addWork({ roundId: round.id, artistId: 2, source: 'Y', workId: 21 });
  f.settle(round.id);
  const base = await f.startServer();

  const full = await getJson(base, '?q=xiaoming');
  assert.deepEqual(full.groups.map((g) => g.artistId), [1], '354：完整拼音命中中文显示名');
  const initials = await getJson(base, '?q=xm');
  assert.deepEqual(initials.groups.map((g) => g.artistId), [1], '355：逐字首字母缩写命中');
  const andHit = await getJson(base, '?q=' + encodeURIComponent('小明 ming'));
  assert.deepEqual(andHit.groups.map((g) => g.artistId), [1], '361：显示名＋账号跨字段 AND');
  const andMiss = await getJson(base, '?q=' + encodeURIComponent('小明 星空'));
  assert.equal(andMiss.total, 0, '361：逐词 AND，不得单词命中即展示');
});

test('362/364/365 来源多选 OR × 文本 AND：任一选中来源参与即保留，文本条件仍须满足', async (t) => {
  const f = createResultsFixture(t);
  f.addArtist(1, '星空');
  f.addArtist(2, '星空猫');
  f.addArtist(3, '月亮');
  f.addArtist(4, '星空少女');
  const { round, batchId } = seedBatch(f);
  f.participate({ batchId, artistId: 1, source: 'Y' });
  f.participate({ batchId, artistId: 2, source: 'Y' });
  f.participate({ batchId, artistId: 2, source: 'P' });
  f.participate({ batchId, artistId: 3, source: 'P' });
  f.participate({ batchId, artistId: 4, source: 'D' });
  for (const [id, source, workId] of [[1, 'Y', 11], [2, 'Y', 21], [3, 'P', 31], [4, 'D', 41]]) {
    f.addWork({ roundId: round.id, artistId: id, source, workId });
  }
  f.settle(round.id);
  const base = await f.startServer();

  // 364：来源 OR（Y 或 P）。
  const or = await getJson(base, '?sources=Y,P');
  assert.deepEqual(or.groups.map((g) => g.artistId), [1, 2, 3], '仅 D 参与的画师 4 不显示');
  // 365：来源条件（Y/P）与文本条件（星空）同时 AND。
  const and = await getJson(base, '?sources=Y,P&q=' + encodeURIComponent('星空'));
  assert.deepEqual(and.groups.map((g) => g.artistId), [1, 2], '仅 P 的「月亮」文本不匹配被排除');
  // 反例：仅 D 的「星空少女」文本命中但来源条件不满足 → 排除。
  assert.equal(and.groups.some((g) => g.artistId === 4), false);
  // 362：未验收来源不参与筛选候选（source_adapter.state='active' 只有 Y/P/D）。
  // 顺序也由 source-order 的完整比较唯一决定（DB 无 ORDER BY，插入序为 P/Y/D）。
  assert.deepEqual(or.sourceOptions.map((s) => s.key), ['Y', 'P', 'D'], '362/340：候选来源按登记顺序 Y→P→D');
});

test('340 来源完整排序单一权威：摘要与明细同序，来源键不限单字符（K1/K_1）', async (t) => {
  const f = createResultsFixture(t);
  f.addArtist(1, '甲画师');
  const { batchId } = seedBatch(f);
  f.db.prepare("INSERT INTO source_adapter (source, state) VALUES ('K1', 'active'), ('K_1', 'active')").run();
  // 仓储按 SQL BINARY 返回 K1 → K_1（'1' 0x31 < '_' 0x5F），与 JS 完整比较相反；
  // 若摘要与明细各自组合比较器，两者就会出现不同来源序（R2-B03 反例）。
  f.participate({ batchId, artistId: 1, source: 'K1' });
  f.participate({ batchId, artistId: 1, source: 'K_1' });
  const base = await f.startServer();

  const body = await getJson(base, '');
  const group = body.groups[0];
  assert.deepEqual(group.participated, ['K_1', 'K1'], '340：participated 走 source-order 完整比较');
  assert.deepEqual(
    group.sources.map((s) => s.key),
    group.participated,
    '340：摘要（participated）与明细（sources）同一顺序',
  );
  assert.deepEqual(
    body.sourceOptions.map((s) => s.key).slice(-2),
    ['K_1', 'K1'],
    '340：候选来源与组内来源同一比较规则',
  );
});

test('SUP-04/SUP-10 先筛后分页：20/页、末页真实剩余、任一页直达、越界钳到末页且无空白页', async (t) => {
  const f = createResultsFixture(t);
  const { round, batchId } = seedBatch(f);
  for (let id = 1; id <= 45; id += 1) {
    f.addArtist(id, `画师${String(id).padStart(2, '0')}`);
    f.participate({ batchId, artistId: id, source: 'Y' });
    f.addWork({ roundId: round.id, artistId: id, source: 'Y', workId: 1000 + id });
  }
  f.settle(round.id);
  const base = await f.startServer();

  const p1 = await getJson(base, '?page=1');
  assert.equal(p1.total, 45);
  assert.equal(p1.pageCount, 3);
  assert.equal(p1.groups.length, 20);
  const p3 = await getJson(base, '?page=3');
  assert.equal(p3.page, 3);
  assert.equal(p3.groups.length, 5, 'SUP-04：末页按真实剩余数');
  assert.deepEqual(p3.groups.map((g) => g.artistId), [41, 42, 43, 44, 45]);
  const direct = await getJson(base, '?page=2');
  assert.equal(direct.groups[0].artistId, 21, 'SUP-04：任一有效页一次直达');
  const over = await getJson(base, '?page=99');
  assert.equal(over.page, 3, 'SUP-10：越界页号钳到末页');
  assert.equal(over.groups.length, 5, 'SUP-10：不渲染空白页');
  const zero = await getJson(base, '?page=0');
  assert.equal(zero.page, 1, 'SUP-10：不产生第 0 页');
});

test('383 停留期间后台新增参与画师：下一次取数按稳定顺序入列，不改筛选条件', async (t) => {
  const f = createResultsFixture(t);
  const { round, batchId } = seedBatch(f);
  f.addArtist(1, '甲');
  f.addArtist(2, '乙');
  f.participate({ batchId, artistId: 1, source: 'Y' });
  f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId: 11 });
  f.settle(round.id);
  const base = await f.startServer();
  const before = await getJson(base, '?sources=Y');
  assert.deepEqual(before.groups.map((g) => g.artistId), [1]);

  // 后台真实新增（参与记录 + 成果行）：再次取数时入列，且筛选条件（sources=Y）不变。
  f.participate({ batchId, artistId: 2, source: 'Y' });
  f.addWork({ roundId: round.id, artistId: 2, source: 'Y', workId: 21 });
  f.settle(round.id);
  const after = await getJson(base, '?sources=Y');
  assert.deepEqual(after.groups.map((g) => g.artistId), [1, 2]);
});

test('243-05 汇总注明任务范围/统计口径/来源（真实两来源）：scope/sources/caliber 均为真实值', async (t) => {
  const f = createResultsFixture(t);
  f.addArtist(1, '甲画师');
  f.addArtist(2, '乙画师');
  const { round, batchId } = seedBatch(f, { batchId: 'batch-243' });
  f.participate({ batchId, artistId: 1, source: 'Y' });
  f.participate({ batchId, artistId: 2, source: 'P' });
  f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId: 11 });
  f.addWork({ roundId: round.id, artistId: 2, source: 'P', workId: 21 });
  f.settle(round.id);
  const base = await f.startServer();

  const body = await getJson(base, '');
  // 243-05：范围＝真实批次身份＋该批次真实轮次/任务边界（不得用常量谎称范围）。
  assert.ok(body.overview.scope, '243-05：overview 须给出真实任务范围 scope');
  assert.equal(body.overview.scope.batchId, batchId, '243-05：scope.batchId 与真实批次一致');
  assert.equal(body.overview.scope.roundId, round.id, '243-05：轮次边界＝该批次唯一真实轮次');
  assert.equal(body.overview.scope.taskScopes, 2, '243-05：覆盖任务边界＝真实参与记录数');
  // 243-05：sources 与真实参与来源一致（Y、P 两来源，按 source-order 唯一序）。
  assert.deepEqual(body.overview.sources, ['Y', 'P'], '243-05：sources 与参与来源一致');
  // 243-05：caliber 文案在场，明确去重口径与三类排除项，不把下载量/请求次数/缓存数冒充新增。
  const caliber = body.overview.caliber;
  assert.equal(typeof caliber, 'string', '243-05：caliber 统计口径文案在场');
  assert.match(caliber, /新增/);
  assert.match(caliber, /去重/);
  assert.match(caliber, /不含原图下载量/);
  assert.match(caliber, /请求次数/);
  assert.match(caliber, /缓存使用数/);
});
