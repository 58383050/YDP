// B04 · M3+M4 整改 r9：M3M4-FR7-E01 回归用例（真 :memory: 库 + 真实 engine→admission 链）。
// 三场景 N/D/U 缺一不可：本轮 P 取页失败须如实标未知，取页成功且内容未变仍须可核实。
// 与 task-routes-round.test.js 按功能边界分开（单文件 ≤20 KB），共用 _crawl-fixture.js 夹具。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

const NOW = 1700000000000;
const OLD = NOW - 5000; // 更早轮版本行 created_at（< 本轮 started_at → previous）
const PID = 'r9-777';
const ORIGIN = 'https://www.pixiv.net/artworks/777';
const HISTORY = ['h0', 'h1', 'h2'];

const pRecord = (pages) => ({
  source: 'P', sourcePid: PID, originUrl: ORIGIN,
  pages: pages.map((contentKey) => ({ contentKey, resolution: '800x600' })),
});
// 取页失败待定（backfill.js:83 !r.ok → pagesPending），不是「取到 0 页」。
const pendingRecord = () => ({ source: 'P', sourcePid: PID, originUrl: ORIGIN, pagesPending: true });

async function run(t, { withHistory, thisRound }) {
  const c = setupCrawl(t, { clock: () => NOW });
  const { db, repository, admission, rounds, scheduler } = c;
  if (withHistory) {
    const hist = admission.admitSourceRecord(pRecord(HISTORY), { now: OLD });
    assert.equal(hist.result, 'independent');
  }
  const round = rounds.ensureStartupRound();
  const { task } = scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });
  const engine = createTestEngine(c, {
    fetchRecords: async () => [thisRound === 'pending' ? pendingRecord() : pRecord(HISTORY)],
    accountsOf: () => [{ platform: 'P', accountUid: 'target-1' }],
    pairs: { cover: async () => ({ ok: true }), similarity: async () => ({ ok: true }) },
  });
  await engine.executeTask(task);

  const workRows = repository.listWorksByRound(round.id);
  assert.equal(workRows.length, 1, '本轮该 work 经 gates.submitCandidate 登记 1 行 crawl_work');
  const workId = workRows[0].work_id;
  const versionRows = createVersions(db).listByWork(workId);
  const pendingEvents = repository.listTaskEvents(task.id).filter((e) => e.kind === 'page_facts_pending');
  repository.settleRoundWorks(round.id);

  const settlement = createSettlement({ repository, listVersions: createVersions(db).listByWork });
  const counters = createCounters({ repository, settlement });
  const wf = settlement.workFacts(workRows, round);
  const newPages = counters.roundSnapshot(round.id, { now: NOW }).newPages;
  return { wf, newPages, versionRows: versionRows.length, pendingEvents: pendingEvents.length };
}

test('259/E01 N：无历史行 + 本轮取页失败 → totalKnown=false、newPages=null（防回归）', async (t) => {
  const r = await run(t, { withHistory: false, thisRound: 'pending' });
  assert.equal(r.wf.totalKnown, false, '无 P 版本行 → 页全集不可核实');
  assert.equal(r.newPages, null, '整轮 KPI 如实未知，不以 0 代');
  assert.equal(r.versionRows, 0);
  assert.equal(r.pendingEvents, 1, '本轮取页失败落 1 条 page_facts_pending 事件');
});

test('259/E01 D：有历史 P 行 + 本轮取页失败 → totalKnown=false、newPages=null（历史行不冒充可核实）', async (t) => {
  const r = await run(t, { withHistory: true, thisRound: 'pending' });
  assert.equal(r.versionRows, 3, '更早轮 3 条 P pages_response 行在册');
  assert.equal(r.pendingEvents, 1, '本轮取页失败落 1 条 page_facts_pending 事件');
  assert.equal(r.wf.totalKnown, false, '历史 P 行不得冒充本轮可核实页事实');
  assert.equal(r.newPages, null, '整轮 KPI 如实未知，不得伪造确定数 0（G-CAND-329）');
});

test('259/E01 U：有历史 P 行 + 本轮取页成功内容未变（不插新行）→ totalKnown=true、newPages=0', async (t) => {
  const r = await run(t, { withHistory: true, thisRound: 'unchanged' });
  assert.equal(r.versionRows, 3, 'revisited 不插新版本行');
  assert.equal(r.pendingEvents, 0, '未变化再发现不得误判成取页失败');
  assert.equal(r.wf.totalKnown, true, '取页成功 → 页全集可核实');
  assert.equal(r.newPages, 0, '确定数 0，不得误判未知');
  assert.deepEqual(r.wf.pages.map((p) => p.state), ['previous', 'previous', 'previous']);
});
