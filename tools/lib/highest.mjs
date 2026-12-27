// 「最高要求五项原文」的唯一来源：默认从现行 AGENTS.md 定位并原样导出。
// 供 tools/check-dispatch.mjs（派单机检）与 tools/mk-review-dispatch.mjs（派单生成）共用，
// 避免一处改字、另一处漏改（照抄由机检保证，不得手写）。
// 历史复验：仅显式 source:'history' 读取已归档旧原文（SHA256 固定），只用于既有派单复验；
// 新派单生成只认现行原文，不自动接受历史头。
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const CURRENT_AGENTS_PATH = resolve(ROOT, 'AGENTS.md');
export const HISTORY_AGENTS_PATH = resolve(
  ROOT,
  'artifacts/B03/circle-y123-20261218/AGENTS-history-before-cleanup-20261219.md',
);
export const HISTORY_AGENTS_SHA256 = 'ea7b3767d2705489fe5096954dabd7de558f8844d2e7e817b4d42bc3e46dd83f';

const START_MARK = '1. **功能完整**';
const END_MARK = '功能完整与第 2—5 项并列';
const CURRENT_SECTION_END = '## 三层模型职责';

function extractFive(text, label) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith(START_MARK));
  let end = lines.findIndex((l) => l.startsWith(END_MARK));
  if (end < 0 && label === 'AGENTS.md') {
    const sectionEnd = lines.findIndex((l, index) => index > start && l.startsWith(CURRENT_SECTION_END));
    const numbered = lines.findIndex((l, index) => index > start && /^##\s/.test(l));
    end = sectionEnd >= 0 ? sectionEnd - 1 : numbered >= 0 ? numbered - 1 : lines.length - 1;
  }
  if (start < 0 || end < 0 || end <= start) throw new Error(`${label} 五项段落定位失败`);
  return lines.slice(start, end + 1).filter((l) => l.trim() !== '');
}

export function requiredLines({ source = 'current' } = {}) {
  if (source === 'current') {
    return extractFive(readFileSync(CURRENT_AGENTS_PATH, 'utf8'), 'AGENTS.md');
  }
  if (source === 'history') {
    const raw = readFileSync(HISTORY_AGENTS_PATH);
    const sha = createHash('sha256').update(raw).digest('hex');
    if (sha !== HISTORY_AGENTS_SHA256) {
      throw new Error(`历史归档 AGENTS 指纹不符：${sha} ≠ ${HISTORY_AGENTS_SHA256}`);
    }
    return extractFive(raw.toString('utf8'), '历史归档 AGENTS');
  }
  throw new Error(`未知最高要求来源：${source}`);
}

export function dispatchHead() {
  return '判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：\n\n' + requiredLines().join('\n') + '\n';
}

export const normLines = (t) => t.replace(/\r/g, '').replace(/[\s\u3000]+/g, ' ').trim();
