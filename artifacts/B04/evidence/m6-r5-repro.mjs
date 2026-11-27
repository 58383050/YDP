// B04 M6 整改 r5 / 二审 r4 R4-B01 红→绿复现脚本（二审同一手法）。
// 真库（:memory: SQLite + migrate）+ TEMP TRIGGER 拒绝 work 插入 → 准入事务真实保存失败。
// 正向：断言 failure 事件 type==='save' / 标签「写盘/保存失败」。
// 负向：让位判定（atBoundary，非 save 写点）抛意外错误 → 断言 type===null / 标签「未知」，
//       防止把未知硬塞成 save，也证明本次只包确定的落库写点、未无差别包裹。
// 用法：node artifacts/B04/evidence/m6-r5-repro.mjs   （打印证据，不做断言；断言在正式用例）
import { setupCrawl, createTestEngine, yRecord } from '../../../tests/unit/crawl/_crawl-fixture.js';
import { failureLabel } from '../../../src/web/dashboard/labels.js';

const DENY_WORK = `
  CREATE TEMP TRIGGER deny_work BEFORE INSERT ON work
  BEGIN SELECT RAISE(FAIL,'work_write_rejected'); END
`;

function buildEngine(crawl, { unexpected = false } = {}) {
  if (unexpected) {
    // 让位判定是调度决策（读为主、附带状态记账），不是确定的落库写盘调用；
    // 在此注入一个无阶段的「意外」错误，验证其失败仍诚实落 null／未知。
    crawl.scheduler.atBoundary = () => {
      throw new Error('unexpected_at_boundary');
    };
  }
  return createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(901)],
  });
}

async function run({ trigger = false, unexpected = false } = {}) {
  const crawl = setupCrawl(null);
  if (trigger) crawl.db.exec(DENY_WORK);
  crawl.queue.submit(1);
  let result = 'fulfilled';
  try {
    await buildEngine(crawl, { unexpected }).enqueueRescan();
  } catch (err) {
    result = String(err);
  }
  const events = crawl.db
    .prepare("SELECT detail_json FROM crawl_task_event WHERE kind = 'failure' ORDER BY id")
    .all()
    .map((r) => JSON.parse(r.detail_json))
    .map((d) => ({ reason: d.reason, type: d.type ?? null, label: failureLabel(d.type ?? null) }));
  const running = crawl.db
    .prepare("SELECT COUNT(*) n FROM rescan_queue WHERE status = 'running'")
    .get().n;
  crawl.db.close();
  return { result, events, running };
}

const admission = await run({ trigger: true });
const unexpected = await run({ unexpected: true });

console.log('ADMISSION_SAVE ' + JSON.stringify(admission));
console.log('UNEXPECTED_NULL ' + JSON.stringify(unexpected));
