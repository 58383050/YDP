// B04 · M3+M4 整改 r8 台架探针（G-CAND-212 三项互斥；真 :memory: 库 + 真实 taskDetail 投影）。
// 只 import 仓库内真实模块，不 mock、不改产品代码；在仓库根 `node <file>` 即可复现。
// 场景 1：P+Y 本轮均登记（对齐一审 r6 反例 m3m4-fix-review-r6.md 附录 A）。
// 场景 2：仅 P 本轮登记，Y 为更早轮次收录（本轮无 Y 登记行）——验证跨来源归同证据由
//          settlement.workFacts 读 listVersions 全部版本行取得，不依赖本轮登记来源集合。
// A 段「r7 时间轴口径复算」是对同一行集按 r7 判据（settlement.js:45 的 created_at 单轴
// + counters.js:97 把 previous 计为 dupPages）的对照复算，不是产品代码路径；一审 r6 对
// 真实旧代码的实跑输出见 artifacts/B04/m3m4-fix-review-r6.md:213-224（本轮未改该报告）。
import { pathToFileURL } from 'node:url';

const base = pathToFileURL(process.cwd() + '/').href;
const { createTaskFixture, NOW } = await import(base + 'tests/integration/crawl/_task-fixture.js');
const { createVersions } = await import(base + 'src/server/platform/works/versions.js');

const noopT = { after() {} };
const WINDOW = NOW - 1000;

function seed(f, workId, sources) {
  f.addArtist(1, '甲');
  const round = f.addRound({ batchId: `b-r8-probe-${workId}`, startedAt: WINDOW });
  const task = f.addTask({ roundId: round.id, artistId: 1, status: 'running' });
  for (const source of sources) f.addWork({ roundId: round.id, artistId: 1, source, workId });
  f.repository.settleRoundWorks(round.id);
  f.db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)').run(workId, NOW - 5000);
  const versions = createVersions(f.db);
  const v = (source, sourcePid, pageKey, pageBasis, extra = {}) =>
    versions.insertVersion({ workId, source, sourcePid, pageKey, pageBasis, now: NOW, ...extra });
  // p0/p1：P 的 pages_response 枚举行 + Y 的 md5_equal 归同行（admission (2)b 的真实载体）
  //        ＝「经原规则已确认与 Y 来源收录图片重复」→ 已重复 2 张。
  v('P', 'sp', 'p0', 'pages_response', { contentKey: 'ck-p0', resolution: '800x600' });
  v('Y', 'sy', 'p0', 'md5_equal', { contentKey: 'ck-p0', resolution: '800x600' });
  v('P', 'sp', 'p1', 'pages_response', { contentKey: 'ck-p1', resolution: '800x600' });
  v('Y', 'sy', 'p1', 'md5_equal', { contentKey: 'ck-p1', resolution: '800x600' });
  // p2/p3：本轮真实新增（只有 P 的枚举行，无跨来源归同证据）。
  v('P', 'sp', 'p2', 'pages_response', { contentKey: 'ck-p2', resolution: '800x600' });
  v('P', 'sp', 'p3', 'pages_response', { contentKey: 'ck-p3', resolution: '800x600' });
  // p4：页行在册但 content_key/resolution 皆缺＝页身份尚未可靠确认 → 待确认 1 张。
  v('P', 'sp', 'p4', 'pages_response');
  return { f, task, workId };
}

function report(label, ctx, registerY) {
  const { f, task, workId } = ctx;
  const rows = f.db.prepare(
    `SELECT page_key, source, page_basis, content_key, resolution, created_at
       FROM work_version WHERE work_id = ? ORDER BY id`,
  ).all(workId);
  // A. 对照复算：r7 时间轴口径（非产品代码路径）＝按 page_key 后写覆盖 + created_at 单轴。
  const byPage = new Map();
  for (const r of rows) byPage.set(r.page_key ?? 'single', r);
  let r7New = 0;
  let r7Dup = 0;
  for (const r of byPage.values()) {
    if (r.created_at >= WINDOW) r7New += 1;
    else r7Dup += 1;
  }
  // B. r8 产品路径：settlement.pageStatesFromRows → counters.metricsFor → createTaskView.taskDetail。
  const d = f.view.taskDetail(task.id);
  const p = d.lastRound.sources.find((s) => s.key === 'P');
  const y = d.lastRound.sources.find((s) => s.key === 'Y');
  const dd = d.lastRound.sources.find((s) => s.key === 'D');
  const sum = p.newPages + p.dupPages + p.pendingPages;
  console.log(`--- ${label} ---`);
  console.log(`REGISTER_Y=${registerY}`);
  console.log(`WINDOW_STARTED_AT=${WINDOW}`);
  console.log(`VERSION_ROWS=${JSON.stringify(rows)}`);
  console.log(`CROSS_SOURCE_EVIDENCE_ROWS=${rows.filter((r) => r.page_basis === 'md5_equal' || r.page_basis === 'pximg_p_url').length}`);
  console.log(`R7_TIMELINE_RECOMPUTE new=${r7New} dup=${r7Dup} pending=0`);
  console.log(`P_SOURCE=${JSON.stringify(p)}`);
  console.log(`Y_SOURCE=${JSON.stringify(y)}`);
  console.log(`D_SOURCE=${JSON.stringify(dd)}`);
  console.log(`G_CAND_212 new=${p.newPages} dup=${p.dupPages} pending=${p.pendingPages}`);
  console.log(`THREE_SUM=${sum}`);
  console.log(`MUTEX_OK=${sum === 5 && p.newPages === 2 && p.dupPages === 2 && p.pendingPages === 1}`);
}

report('S1 P+Y 本轮均登记（对齐一审 r6 反例）', seed(createTaskFixture(noopT, { now: NOW }), 51, ['P', 'Y']), true);
report('S2 仅 P 本轮登记（Y 为更早轮次收录）', seed(createTaskFixture(noopT, { now: NOW }), 52, ['P']), false);
console.log('PROBE_EXIT=0');
