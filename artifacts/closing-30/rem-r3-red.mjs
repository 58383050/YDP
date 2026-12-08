// 红态复现：只在测试子进程内把 yandere.js 的两处修复临时改回 r3 候选行为，测试文件保持当前版本。
// F-01：删除「目录页不可解析条目即失败」，短页仍按原始数组长度结束遍历。
// F-11：全部作品改用末页 tags 分类表解析，覆盖前面页的归属。
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const target = new URL('../../src/server/platform/adapters/yandere.js', import.meta.url).href;
const source = readFileSync(fileURLToPath(target), 'utf8');

function replaceOnce(text, from, to, label) {
  if (!text.includes(from)) throw new Error(`red hook anchor missing: ${label}`);
  return text.replace(from, to);
}

let reverted = source;
reverted = replaceOnce(
  reverted,
  "          if (fullCatalog && key === null) return { ok: false, outcome: 'read_failed', works: [] };\n",
  '',
  'F-01 invalid-entry guard',
);
reverted = replaceOnce(
  reverted,
  '      const entries = [];\n',
  '      const entries = [];\n      let lastTypes = null;\n',
  'F-11 last-page table variable',
);
reverted = replaceOnce(
  reverted,
  '        entries.push(...fresh);\n',
  '        entries.push(...fresh);\n        lastTypes = pageTypes;\n',
  'F-11 capture last page table',
);
reverted = replaceOnce(
  reverted,
  '          const { tags: names, tagTypes } = tagFactsOf(post.tags, types);\n',
  '          const { tags: names, tagTypes } = tagFactsOf(post.tags, lastTypes);\n',
  'F-11 apply last page table to all works',
);

registerHooks({
  load(url, context, nextLoad) {
    return url === target
      ? { format: 'module', shortCircuit: true, source: reverted }
      : nextLoad(url, context);
  },
});
