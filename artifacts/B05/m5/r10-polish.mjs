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

rep('P1-上一次已发',
  "live 投影相对上一次已发投影变化时发 similarity-group",
  "本次进展输入使 live 投影变化时发 similarity-group", 2);
rep('P2-同键',
  "⑤②（artistIds，同键由①承担）通知",
  "⑤②（artistIds＋publishedPages；与①不同事实，可各发一次）通知", 2);
rep('P3-终止',
  "终止条件＝链结束时无 failed_retryable 且无可认领 queued 即取消定时器并清零计数",
  "终止条件＝链结束时无 failed_retryable、无 queued 重扫项且无可认领 queued 即取消定时器并清零计数");
rep('P4-④条款',
  "`onCrawlSettled({ artistId, crawlRoundId })` 通知点统一见 §2.4 ⑤",
  "`onCrawlSettled({ artistId, crawlRoundId?, publishedPages? })` 通知点统一见 §2.4 ⑤");
rep('P5-⑤②引',
  "⑤② 发布事实在 settling 循环内按实际发布键；",
  "⑤② 发布事实在 settling 循环内按实际发布键（publishedPages，唤醒该画师全部 running 轮）；");
rep('P6-clusterCount',
  "其 `clusterCount` 同源＝listLiveClusters 当前集合大小",
  "其 `clusterCount` 同源＝listLiveClusters 当前集合大小（簇数，非成员数）");
rep('P7-applied',
  "再向已挂载页发 `applied`；有挂载页且范围仍真时该页 `refreshView({ preserveAnchor:false, intent:'auto' })`＋回顶",
  "再向已挂载页发 `applied`（返回 `{ok}`：刷新与提交结果）；有挂载页且范围仍真时该页 `refreshView({ preserveAnchor:false, intent:'auto' })`＋回顶，`ok=false` ⇒ 记 pendingRefresh");
rep('P8-drain-§3',
  "触发含 failed_retryable 与可认领 queued 普通任务）；",
  "触发含 failed_retryable、queued 重扫项与可认领 queued 普通任务）；");
rep('P9-gates-duty',
  "`recoverablePartialRelease` 双口径已并入，F16-01）",
  "`recoverablePartialRelease` 双口径已并入，F16-01；逐件确定性判据 `unfinishedWorkSettledOf` 为 (c)② 与 (d) 共用、不导出）");

const idx = out.lastIndexOf('M5_PLAN:');
const body = out.slice(0, idx - 2);
const bytes = Buffer.byteLength(body, 'utf8');
const lines = (body.match(/\r\n/g) || []).length;
const sha = crypto.createHash('sha256').update(body, 'utf8').digest('hex');
fs.writeFileSync(PLAN, body + '\r\n' + `M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}\r\n`, 'utf8');
console.log(`M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}`);
