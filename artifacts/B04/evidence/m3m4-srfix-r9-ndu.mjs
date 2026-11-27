// B04 · M3+M4 整改 r9 —— M3M4-FR7-E01 三场景 N/D/U 自包含脚本。
// 真 :memory: 库（createTaskFixture）＋ 真实 engine.executeTask → admission.admitSourceRecord 链，
// 不裸写不可达行形、不 mock 产品代码；在仓库根执行：node artifacts/B04/evidence/m3m4-srfix-r9-ndu.mjs
// N：无历史行 + 本轮取页失败 → totalKnown=false / newPages=null（防回归）
// D：有历史 P 行 + 本轮取页失败 → totalKnown=false / newPages=null（本轮阻断）
// U：有历史 P 行 + 本轮取页成功且内容未变（不插新行）→ totalKnown=true / newPages=0（防误判）
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const base = pathToFileURL(process.cwd() + '/').href;
const { createTaskFixture, NOW } = await import(base + 'tests/integration/crawl/_task-fixture.js');
const { createAdmission } = await import(base + 'src/server/platform/works/admission.js');
const { createVersions } = await import(base + 'src/server/platform/works/versions.js');
const { createRounds } = await import(base + 'src/server/crawl/rounds.js');
const { createScheduler } = await import(base + 'src/server/crawl/scheduler.js');
const { createGates } = await import(base + 'src/server/crawl/gates.js');
const { createEngine } = await import(base + 'src/server/crawl/engine.js');
const { createSettlement } = await import(base + 'src/server/crawl/settlement.js');

const WINDOW = NOW - 1000;   // 本轮窗口起点
const OLD = NOW - 5000;      // 更早轮版本行 created_at（< WINDOW → previous）
const PID = 'r9-777';
const ORIGIN = 'https://www.pixiv.net/artworks/777';
const HISTORY = ['h0', 'h1', 'h2'];
const noopT = { after() {} };

// P 多页记录（响应自带逐页 contentKey/resolution；与 backfill.js 的 pRecord 同形）。
const pRecord = (pages) => ({
  source: 'P', sourcePid: PID, originUrl: ORIGIN,
  pages: pages.map((contentKey) => ({ contentKey, resolution: '800x600' })),
});
// 取页失败待定记录（backfill.js:83 !r.ok → record.pagesPending，页事实待定，非「取到 0 页」）。
const pendingRecord = () => ({ source: 'P', sourcePid: PID, originUrl: ORIGIN, pagesPending: true });

async function scenario(label, { withHistory, thisRound }) {
  const f = createTaskFixture(noopT, { now: OLD });
  f.addArtist(1, '甲');
  const admission = createAdmission(f.db);
  // 更早轮：P 三页真实准入（admission 唯一权威），created_at=OLD < 本轮窗口。
  if (withHistory) {
    const hist = admission.admitSourceRecord(pRecord(HISTORY), { now: OLD });
    assert.equal(hist.result, 'independent');
  }
  const round = f.addRound({ batchId: `b-r9-${label}`, startedAt: WINDOW });
  const task = f.addTask({ roundId: round.id, artistId: 1, status: 'running' });

  // 本轮：真实 engine 链（取数 → 统一准入 → 候选登记 → 事件落账 → 结算）。
  const clock = () => NOW;
  const rounds = createRounds({ repository: f.repository, clock, listVersions: createVersions(f.db).listByWork });
  const scheduler = createScheduler({ repository: f.repository, isSelected: () => true, clock });
  const gates = createGates({ repository: f.repository, clock });
  const record = thisRound === 'pending' ? pendingRecord() : pRecord(HISTORY);
  const engine = createEngine({
    repository: f.repository, rounds, scheduler, gates, admission,
    fetchRecords: async () => [record],
    authorization: () => ({ accountUid: 'auth-1' }),
    accountsOf: () => [{ platform: 'P', accountUid: 'target-1' }],
    pairs: { cover: async () => ({ ok: true }), similarity: async () => ({ ok: true }) },
    clock,
  });
  await engine.executeTask(task);

  const workRows = f.repository.listWorksByRound(round.id);
  assert.equal(workRows.length, 1, '本轮该 work 经 gates.submitCandidate 登记 1 行 crawl_work');
  const workId = workRows[0].work_id;
  const versionRows = createVersions(f.db).listByWork(workId);
  const pendingEvents = f.repository.listTaskEvents(task.id)
    .filter((e) => e.kind === 'page_facts_pending');
  // 259 结算翻转（唯一结算位同源写者），令 roundMetrics/roundSnapshot 都取到该 work。
  f.repository.settleRoundWorks(round.id);

  const settlement = createSettlement({ repository: f.repository, listVersions: createVersions(f.db).listByWork });
  const wf = settlement.workFacts(workRows, round);
  const kpis = f.view.taskDetail(task.id).lastRound.summary.kpis;
  const newPages = kpis.find((k) => k.key === 'newPages').value;

  console.log(`[${label}] chain=engine→admission versionRows=${versionRows.length} `
    + `pageFactsPendingEvents=${pendingEvents.length} totalKnown=${wf.totalKnown} `
    + `states=${JSON.stringify(wf.pages.map((p) => p.state))} newPages=${JSON.stringify(newPages)}`);
  return { wf, newPages, versionRows: versionRows.length, pendingEvents: pendingEvents.length };
}

const N = await scenario('N 无历史行 + 取页失败（259 基准）', { withHistory: false, thisRound: 'pending' });
const D = await scenario('D 有历史 P 行 + 取页失败（E01 阻断）', { withHistory: true, thisRound: 'pending' });
const U = await scenario('U 有历史 P 行 + 取页成功内容未变', { withHistory: true, thisRound: 'unchanged' });

assert.equal(N.wf.totalKnown, false, 'N：无 P 版本行 → 未知');
assert.equal(N.newPages, null, 'N：整轮 KPI 如实未知，不以 0 代');
assert.equal(N.versionRows, 0);
assert.equal(N.pendingEvents, 1, 'N：本轮取页失败落 1 条 page_facts_pending 事件');

assert.equal(D.wf.totalKnown, false, 'D：历史 P 行不得冒充本轮可核实 → 未知');
assert.equal(D.newPages, null, 'D：整轮 KPI 如实未知，不得伪造确定数 0');
assert.equal(D.versionRows, 3);
assert.equal(D.pendingEvents, 1, 'D：本轮取页失败落 1 条 page_facts_pending 事件');

assert.equal(U.wf.totalKnown, true, 'U：取页成功内容未变 → 页全集可核实');
assert.equal(U.newPages, 0, 'U：确定数 0，不得误判未知');
assert.equal(U.versionRows, 3);
assert.equal(U.pendingEvents, 0, 'U：无 page_facts_pending 事件（不把未变化再发现误判成取页失败）');
assert.deepEqual(U.wf.pages.map((p) => p.state), ['previous', 'previous', 'previous']);

console.log('NDU_ASSERT_OK=true');
console.log('NDU_EXIT=0');
