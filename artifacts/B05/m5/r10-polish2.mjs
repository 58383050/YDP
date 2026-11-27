import fs from 'node:fs';
import crypto from 'node:crypto';

const PLAN = 'artifacts/B05/m5-plan.md';
let out = fs.readFileSync(PLAN, 'utf8');
const rep = (id, old, next, expect = 1) => {
  const n = out.split(old).length - 1;
  if (n !== expect) {
    console.error(`FAIL ${id}: expected ${expect}, found ${n}`);
    process.exit(1);
  }
  out = out.replaceAll(old, () => next);
  console.log(`${id}: ${n}`);
};

rep('Q1-runPending-signature',
  "runPending({ artistId, crawlRoundId?, publishedPages? }) -> void",
  "runPending({ artistId, crawlRoundId?, publishedPages?, completedPairs? }) -> void");
rep('Q2-progress-inputs',
  "//   进展输入三类——①本次调用内 executor.ensure 新建（非复用）的 completed 页对；②发布事实携带的 publishedPages（调用方携带）；③本次建轮/扩员新入成员。runPending 在同一调用内取 before＝`SIM/REPO:listLiveClusters({roundId, excludePages: publishedPages})`（无发布输入时 excludePages 为空）、应用输入后取 after（不排除）；before/after 的 {id, members} 集合不同才发一次 similarity-group，无进展输入的纯重入/幂等复用不发",
  "//   进展输入三类——①`pair-completed` 事件携带的 completedPairs 或本次调用内 executor.ensure 新建（非复用）的 completed 页对（后者＝本调用前后 `listPairFacts` 差集）；②发布事实携带的 publishedPages；③本次建轮/扩员新入成员。runPending 在同一调用内取 before＝`SIM/REPO:listLiveClusters({roundId, excludePages: publishedPages, excludePairs: completedPairs ∪ 本调用新建页对})`（无输入时排除集为空）、应用输入后取 after（不排除）；before/after 的 {id, members} 集合不同才发一次 similarity-group，无进展输入的纯重入/幂等复用不发；排除集只在本次调用内求得，不跨调用记忆");
rep('Q3-listLiveClusters-signature',
  "listLiveClusters({ roundId, excludePages? }) -> [{ id, artistId, anchor, members }]",
  "listLiveClusters({ roundId, excludePages?, excludePairs? }) -> [{ id, artistId, anchor, members }]");
rep('Q4-listLiveClusters-comment',
  "//   excludePages 只在发布唤醒时传（本次刚发布的页身份），用于同一函数求「发布前」投影；不写库、不改变读面形状。",
  "//   excludePages／excludePairs 只在进展输入求「变化前」投影时传（本次刚发布的页／刚完成的页对），用于同一函数求差值；不写库、不改变读面形状。");
rep('Q5-pair-event-cb',
  "//   **唯一订阅方＝wiring/similarity**，cb 只调 `runner.runPending({ artistId })`（F-06 增量投影）；",
  "//   **唯一订阅方＝wiring/similarity**，cb 只调 `runner.runPending({ artistId, completedPairs: [event] })`（F-06 增量投影；事件页对即本次进展输入①）；");
rep('Q6-admission-cb',
  "// 增量投影信号，组合根订阅后只调 runner.runPending({ artistId })）；④终止＝该页全部必要对 state∈{completed,failed}，",
  "// 增量投影信号，组合根订阅后只调 runner.runPending({ artistId, completedPairs: [event] })）；④终止＝该页全部必要对 state∈{completed,failed}，");
rep('Q7-wiring-cb',
  "`executor.subscribePairCompleted`（F-06，cb 只调 `runner.runPending({artistId})`）",
  "`executor.subscribePairCompleted`（F-06，cb 只调 `runner.runPending({artistId, completedPairs:[event]})`）");
rep('Q8-683-§3-cb',
  "相似对 completed 落账后的增量投影通知（F-06）；只调 `runner.runPending({artistId})`，不存事实",
  "相似对 completed 落账后的增量投影通知（F-06）；只调 `runner.runPending({artistId, completedPairs:[event]})`，不存事实");
rep('Q9-683-projection-test',
  "中 admission 的 `similarity(ref)` 落 O×N=match 后 executor 发 `pair-completed({artistId})` → 唯一订阅的 `runPending` 在零 pending 下仍执行",
  "中 admission 的 `similarity(ref)` 落 O×N=match（N 已由独立轮发布、在已发布集合内）后 executor 发 `pair-completed({artistId,workId,pageKey,peerWorkId,peerPageKey})` → 唯一订阅的 `runPending({artistId, completedPairs:[event]})` 在零 pending 下仍执行");
rep('Q10-helper-return',
  "// 本文件私有 `runNecessaryPairs`（不导出）：逐对 executor.ensure；确定性失败落终态后继续其余对并汇总，处理完重抛首个确定性错误；可重试/未分类错误立即停止并抛出；warmAdmitted 与 similarity 共用，不各写循环。",
  "// 本文件私有 `runNecessaryPairs`（不导出）：逐对 executor.ensure；确定性失败落终态后继续其余对并汇总到 failures；可重试/未分类错误立即停止并抛出。`similarity` 在循环后重抛首个确定性错误；`warmAdmitted` 只消费 failures、不抛；两处共用，不各写循环。");
rep('Q11-R7-row',
  "R7 关联重扫扫描已取尽且未完成集合逐件必要页对终态、至少一对在判定时点现态仍为确定性失败",
  "R7 关联重扫扫描已取尽且未完成集合逐件按 `unfinishedWorkSettledOf` 判（全部终态，或已有确定性失败页对——其余未尝试对不阻断）、至少一对在判定时点现态仍为确定性失败");

const idx = out.lastIndexOf('M5_PLAN:');
const body = out.slice(0, idx - 2);
const bytes = Buffer.byteLength(body, 'utf8');
const lines = (body.match(/\r\n/g) || []).length;
const sha = crypto.createHash('sha256').update(body, 'utf8').digest('hex');
fs.writeFileSync(PLAN, body + '\r\n' + `M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}\r\n`, 'utf8');
console.log(`M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}`);
