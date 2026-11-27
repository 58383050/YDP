// 逐句切分与义务候选判类的唯一实现。
// 供 tools/export-seq-obligations.mjs（B04 历史义务表）与 tools/build-review-checklist.mjs（批次审核清单）共用，
// 避免同一套断句规则在两处各写一份。只做机械切分，不解析语义（守 2026-11-03「不解析散文」裁定）。

// 逐句切分：按原文标点断句，保留标点，不增删字。
export function splitSentences(paragraph) {
  const parts = paragraph.split(/(?<=[。；！？])/u);
  return parts.map((s) => s.trim()).filter((s) => s.length > 0);
}

// 义务候选提示：命中规范动词即提示「可能是义务」。只是提示列，任何一行都可被判为义务。
export const NORMATIVE = /必须|不得|禁止|不能|不可|不应|不允许|不许|不要|应当|应该|需|须|要求|保留|保持|固定|默认|一律|始终|至少|最多|仅|只|确保|保证|杜绝|必需|必要|允许|可|显示|呈现|排列|提供|支持|区分|独立|不再|不得因/u;

export function classify(sentence) {
  return NORMATIVE.test(sentence) ? '义务候选' : '说明／背景';
}

// 记录里不属于「原文」的键：标识与索引，取原文时一律排除。
const META = new Set(['id', 'status', 'refs', 'links', 'choice', 'topic']);

// 取一条记录的原文段落。优先 record.rule（G／GM／S／DOMAIN／GENERAL 系列），
// 无 rule 时按 fields 顺序取其余非元数据字符串字段（PF 的 feature+note、FS 的 name+decision）。
// 逐字取值，不加字段名前缀；标签只用于「段/句」列定位，不进入原文列。
export function paragraphsOf(record, fields) {
  const rule = record?.rule;
  if (Array.isArray(rule)) {
    return rule
      .map((t, i) => ({ label: `rule${i + 1}`, text: String(t ?? '') }))
      .filter((p) => p.text.trim() !== '');
  }
  if (typeof rule === 'string' && rule.trim() !== '') return [{ label: 'rule', text: rule }];
  const keys = (fields ?? Object.keys(record ?? {})).filter(
    (k) => !META.has(k) && typeof record[k] === 'string' && record[k].trim() !== '',
  );
  return keys.map((k) => ({ label: k, text: record[k] }));
}
