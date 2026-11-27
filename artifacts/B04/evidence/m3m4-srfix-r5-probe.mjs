// M3M4-SR2-E05 反例取证：统计分支删除前后的同一实测输出（真库、真准入/结算链，非 mock）。
// 场景同时覆盖：可核实来源（P 两页）、不可核实来源（Y 无页事实 → 完整/部分/待确认页置 null）、
// 同作品重复登记（3 次 → 1 行）。删除 `if (sources[src] == null) continue;` 前后输出应逐字一致。
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

let n = 1700000000000;
const clock = () => (n += 1);

const db = openDatabase(':memory:');
migrate(db);
const repository = createCrawlRepository(db);
const listVersions = createVersions(db).listByWork;
const rounds = createRounds({ repository, clock, listVersions });
const scheduler = createScheduler({ repository, isSelected: () => true, clock });
const gates = createGates({ repository, clock });
const settlement = createSettlement({ repository, listVersions });
const counters = createCounters({ repository, settlement });
const admission = createAdmission(db);

function release(round, { source, workId, sourcePid, artistId }) {
  gates.submitCandidate({ roundId: round.id, source, workId, artistId });
  const { task } = scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' });
  scheduler.complete(task.id);
  gates.markScanComplete(round.id);
  repository.appendTaskEvent({
    taskId: task.id,
    ts: clock(),
    kind: 'pair',
    detail: { workId, source, sourcePid, coverOk: true, similarityOk: true },
  });
  gates.applySimilarity(round.id);
}

const round = rounds.ensureStartupRound();
// P：两页可核实。
const p = admission.admitSourceRecord({
  source: 'P',
  sourcePid: '900',
  originUrl: 'https://www.pixiv.net/artworks/900',
  pages: [{ contentKey: 'a', resolution: '800x600' }, { contentKey: 'b', resolution: '800x600' }],
}, { now: clock() });
release(round, { source: 'P', workId: p.workId, sourcePid: '900', artistId: 7 });
// Y：直接登记候选（无页事实）→ 单图帖真事实分支，可核实。
release(round, { source: 'Y', workId: 5001, sourcePid: '5001', artistId: 8 });
// P：直接登记候选（无版本行）→ 页全集不可核实 → 该来源完整/部分/待确认页置 null（E05 循环体真实执行）。
release(round, { source: 'P', workId: 7001, sourcePid: '7001', artistId: 9 });
// 同作品同来源重复登记 3 次：登记行仍 1 条（UNIQUE 去重）。
gates.submitCandidate({ roundId: round.id, source: 'Y', workId: 5001, artistId: 8 });
gates.submitCandidate({ roundId: round.id, source: 'Y', workId: 5001, artistId: 8 });
rounds.closeIfIdle(round.id);

const rows = repository.listWorksByRound(round.id);
const sameWork = rows.filter((w) => w.source === 'Y' && w.work_id === 5001).length;
const metrics = counters.roundMetrics(round.id);
const snapshot = counters.roundSnapshot(round.id, { now: clock() });
console.log(`DUPLICATE_REGISTRATION submit=3 rows_for_work=${sameWork} total_rows=${rows.length}`);
console.log(`METRICS_SOURCES ${JSON.stringify(metrics.sources)}`);
console.log(`SNAPSHOT_SOURCES ${JSON.stringify(snapshot.sources)}`);
console.log(`WORK_COUNTS ${JSON.stringify(snapshot.workCounts)} newPages=${snapshot.newPages} unknown=${snapshot.unknown.length}`);
db.close();
