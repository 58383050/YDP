// B04 · M3+M4 整改 r10：施工二审 r4 的 E01/E02 真 :memory: 库回归用例。
// E01：本轮仅 Y 登记、可信页属主为历史 P 时，聚合不得崩，三项数字按页属主归属口径给真值。
// E02：本轮该 work 的最新页事实时序收敛——① 只 pending；② pending 后同轮成功补页；
//      ③ pending 后 U 型成功（页集合与历史一致）。三条都要真 :memory: 库 + 真实
//      engine.executeTask → admission 链，不短路、不伪造持久事实。
// 与 page-facts-pending.test.js（r9 N/D/U）按功能边界分开（单文件 ≤20 KB），
// 共用 _crawl-fixture.js 夹具。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

const NOW = 1700000000000;
const OLD = NOW - 5000; // 更早轮版本行 created_at（< 本轮 started_at → previous）
const PID = '42';
const ORIGIN = 'https://www.pixiv.net/artworks/42';
const HISTORY = ['h0', 'h1', 'h2'];

const pRecord = (keys) => ({
  source: 'P', sourcePid: PID, originUrl: ORIGIN,
  pages: keys.map((contentKey) => ({ contentKey, resolution: '800x600' })),
});
const pendingRecord = () => ({ source: 'P', sourcePid: PID, originUrl: ORIGIN, pagesPending: true });

function wire(c) {
  const settlement = createSettlement({ repository: c.repository, listVersions: createVersions(c.db).listByWork });
  return { settlement, counters: createCounters({ repository: c.repository, settlement }) };
}

// ---- E01：本轮登记来源不含可信页属主 ----
test('M3M4-SR4-E01 本轮仅 Y 登记 + 历史 P 页属主：结束处理不崩，三项数字按页属主归属', async (t) => {
  const c = setupCrawl(t, { clock: () => NOW });
  // 历史 P 多页源 p0（pages_response 权威页号），created_at 早于本轮。
  assert.equal(c.admission.admitSourceRecord(pRecord(['h0']), { now: OLD }).result, 'independent');
  const round = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });
  const engine = createTestEngine(c, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'y' }],
    fetchRecords: async () => [{
      source: 'Y', sourcePid: 'y42', originUrl: 'https://yande.re/post/show/42',
      contentKey: 'h0', resolution: '800x600', // md5_equal 跨来源归同 → 并入历史 P 的 work
    }],
  });
  const { settlement, counters } = wire(c);
  // closeIfIdle → roundSnapshot 全链不得抛（二审 r4 E01 的 TypeError 崩溃点）。
  await assert.doesNotReject(() => engine.executeTask(task));

  const workRows = c.repository.listWorksByRound(round.id);
  assert.deepEqual(workRows.map((r) => r.source), ['Y'], '本轮登记来源只有 Y，不含 P');
  const facts = settlement.workFacts(workRows, round);
  assert.deepEqual(
    facts.pages.map((p) => ({ page: p.page, source: p.source, state: p.state })),
    [{ page: 'p0', source: 'P', state: 'duplicate' }],
    '跨来源归同证据 → 1 张已重复图片页，可信页属主是历史 P',
  );
  assert.equal(facts.totalKnown, true);

  const snap = counters.roundSnapshot(round.id, { now: NOW });
  // [选择](c)：为确有页事实的属主 P 按事实补条目（checked/retained＝0 是本轮该来源 0 登记行
  // 的真实事实，非伪造、非无事实空条目）。G-CAND-212 以可信页身份归属；G-CAND-329 数不丢。
  assert.equal(snap.sources.P.dupPages, 1, '已重复图片页记到可信页属主 P 名下');
  assert.equal(snap.sources.P.newPages, 0);
  assert.equal(snap.sources.P.pendingPages, 0);
  assert.equal(snap.sources.Y.dupPages, 0, '不向本轮登记来源 Y 广播');
  assert.equal(snap.sources.Y.newPages, 0);
  assert.equal(snap.sources.Y.pendingPages, 0);
  // 三项合计（新增+已重复+待确认）＝1：数不丢失、三项互斥。
  assert.equal(snap.sources.P.newPages + snap.sources.P.dupPages + snap.sources.P.pendingPages, 1);
  assert.equal(snap.newPages, 0, '整轮 KPI：无本轮真实新增页 → 确定数 0，不伪造未知');
  assert.deepEqual(snap.unknown, []);
});

// ---- E02：本轮该 work 最新页事实时序 ----
async function runE02(t, { withHistory, records }) {
  const c = setupCrawl(t, { clock: () => NOW });
  if (withHistory) {
    assert.equal(c.admission.admitSourceRecord(pRecord(HISTORY), { now: OLD }).result, 'independent');
  }
  const round = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });
  const engine = createTestEngine(c, {
    fetchRecords: async () => records,
    accountsOf: () => [{ platform: 'P', accountUid: 'target-1' }],
    pairs: { cover: async () => ({ ok: true }), similarity: async () => ({ ok: true }) },
  });
  await engine.executeTask(task);
  const { settlement, counters } = wire(c);
  const workRows = c.repository.listWorksByRound(round.id);
  const wf = settlement.workFacts(workRows, round);
  const newPages = counters.roundSnapshot(round.id, { now: NOW }).newPages;
  const factEvents = c.repository.listTaskEvents(task.id)
    .filter((e) => e.kind === 'page_facts_pending' || e.kind === 'page_facts_known')
    .map((e) => e.kind);
  return { wf, newPages, factEvents };
}

test('M3M4-SR4-E02 ① 只 pending：最新页事实＝取页失败 → totalKnown=false、newPages=null', async (t) => {
  const r = await runE02(t, { withHistory: true, records: [pendingRecord()] });
  assert.deepEqual(r.factEvents, ['page_facts_pending'], '本轮只落 1 条待定事实，无成功事实');
  assert.equal(r.wf.totalKnown, false, '历史 P 行不冒充本轮可核实');
  assert.equal(r.newPages, null, '页全集未知如实 null，不以 0 代（G-CAND-329）');
});

test('M3M4-SR4-E02 ② pending 后同轮成功补页（versioned）：known、newPages 按真实新增', async (t) => {
  const r = await runE02(t, {
    withHistory: true,
    records: [pendingRecord(), pRecord([...HISTORY, 'h3'])], // 之后成功取得页全集，新增 p3
  });
  assert.deepEqual(r.factEvents, ['page_facts_pending', 'page_facts_known'],
    '同一事实流按事件 id 定序：pending(id 小) → known(id 大)，最新＝成功');
  assert.equal(r.wf.totalKnown, true, '最新页事实＝成功取得页全集 → 已核实');
  assert.equal(r.newPages, 1, '只数真实新增 p3（历史 3 页不冒充新增）');
});

test('M3M4-SR4-E02 ③ pending 后 U 型成功（页集合与历史一致）：known、newPages=0', async (t) => {
  const r = await runE02(t, {
    withHistory: true,
    records: [pendingRecord(), pRecord(HISTORY)], // 之后成功取得页全集，内容与历史一致（revisited 不插行）
  });
  assert.deepEqual(r.factEvents, ['page_facts_pending', 'page_facts_known'],
    'revisited 成功仍落 page_facts_known，最新页事实＝成功，不受 ts 精度影响');
  assert.equal(r.wf.totalKnown, true, '成功取得页全集 → 已核实');
  assert.equal(r.newPages, 0, '页集合与历史一致 → 确定数 0，不伪造未知');
  assert.deepEqual(r.wf.pages.map((p) => p.state), ['previous', 'previous', 'previous']);
});
