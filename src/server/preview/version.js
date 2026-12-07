// 详情缓存版本键（seq 1088/G-CAND-110）：来源+PID+内容键+状态。内容键是「源变化」的
// 权威事实（waterfall/repository.js#previewFacts 已投影），版本串不得漏掉它。
export function previewVersionOf(facts) {
  if (!facts) return 'missing';
  return facts.versions
    .map((row) => `${row.source}:${row.sourcePid}:${row.content_key ?? ''}:${row.status ?? ''}`)
    .join('|');
}
