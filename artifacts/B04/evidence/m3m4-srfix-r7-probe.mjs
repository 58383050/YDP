// M3M4-SR3-E01 改前/改后对照探针（真内存库 + 真实 taskDetail 投影，非 mock）。
// 同一脚本整改前、整改后各跑一次：改前 P 来源详情仅 6 字段、无 dupPages，即便库里已存在
// previous 页级事实；改后 8 键且 P.dupPages 为该 previous 页的真实计数（非 0/非推算）。
// 与 tests/integration/crawl/task-routes-round.test.js E09 夹具同源（同一 _task-fixture + versions）。
import { createTaskFixture, NOW } from '../../../tests/integration/crawl/_task-fixture.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

const noopT = { after() {} }; // 内存库短脚本，进程退出即收
const f = createTaskFixture(noopT, { now: NOW });
f.addArtist(1, '甲');
const round = f.addRound({ batchId: 'b-r7-probe', startedAt: NOW - 1000 });
const task = f.addTask({ roundId: round.id, artistId: 1, status: 'running' });

const workId = 41;
// P 作品本轮登记行；结算后进入 roundMetrics / roundSnapshot 的本轮汇总范围。
f.addWork({ roundId: round.id, artistId: 1, source: 'P', workId });
f.repository.settleRoundWorks(round.id);

// 页级事实（真库）：work + 两条 work_version 行。
//   p0.created_at = NOW-5000 < round.started_at(NOW-1000) → pageStatesFromRows 判 PREVIOUS（此前已收录）
//   p1.created_at = NOW        >= round.started_at            → NEW（本轮新收录）
// 两者与 newPages 共用同一 facts.pages 事实集、同一 byPage 去重基底。
f.db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)').run(workId, NOW - 5000);
const versions = createVersions(f.db);
versions.insertVersion({ workId, source: 'P', sourcePid: 'sp-41', pageKey: 'p0', pageBasis: 'pages_response', now: NOW - 5000 });
versions.insertVersion({ workId, source: 'P', sourcePid: 'sp-41', pageKey: 'p1', pageBasis: 'pages_response', now: NOW });

const prevRows = f.db.prepare(
  'SELECT page_key, source, created_at FROM work_version WHERE work_id = ? AND created_at < ? ORDER BY id',
).all(workId, round.started_at);
console.log(`WINDOW_STARTED_AT=${round.started_at}`);
console.log(`PREVIOUS_VERSION_ROWS=${JSON.stringify(prevRows)}`);

const d = f.view.taskDetail(task.id);
const p = d.lastRound.sources.find((s) => s.key === 'P');
const detailFields = Object.keys(p).filter((k) => k !== 'key');
console.log(`P_SOURCE_KEYS=${JSON.stringify(Object.keys(p).sort())}`);
console.log(`P_DETAIL_FIELD_COUNT=${detailFields.length}`);
console.log(`P_SOURCE=${JSON.stringify(p)}`);
console.log(`HAS_DUP_PAGES=${'dupPages' in p}`);
console.log(`P_DUP_PAGES=${p.dupPages === undefined ? 'ABSENT' : p.dupPages}`);
