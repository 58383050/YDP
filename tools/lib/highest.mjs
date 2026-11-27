// 「最高要求五项原文」的唯一来源：从 AGENTS.md 定位并原样导出。
// 供 tools/check-dispatch.mjs（派单机检）与 tools/mk-review-dispatch.mjs（派单生成）共用，
// 避免一处改字、另一处漏改（照抄由机检保证，不得手写）。
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

export function requiredLines() {
  const lines = readFileSync(resolve(ROOT, 'AGENTS.md'), 'utf8').split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith('1. **功能完整**'));
  const end = lines.findIndex((l) => l.startsWith('功能完整与第 2—5 项并列'));
  if (start < 0 || end < 0 || end <= start) throw new Error('AGENTS.md 五项段落定位失败');
  return lines.slice(start, end + 1).filter((l) => l.trim() !== '');
}

export function dispatchHead() {
  return '判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：\n\n' + requiredLines().join('\n') + '\n';
}

export const normLines = (t) => t.replace(/\r/g, '').replace(/[\s\u3000]+/g, ' ').trim();
