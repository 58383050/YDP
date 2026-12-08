// 红态复现：只在测试子进程内把 r4 的身份判定临时改回修复前行为，测试文件保持当前版本。
// F-01（Y/D）：删除「目录页条目 id 必须为正整数」守卫，损坏短页仍被当成遍历结束。
// 同类（Y verifyId）：恢复 String(post.id) === String(id)，数组 id 仍可冒充作品身份。
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const guard = "          if (fullCatalog && sourcePid === null) return { ok: false, outcome: 'read_failed', works: [] };\n";

function revert(path, edits) {
  const target = new URL(path, import.meta.url).href;
  let source = readFileSync(fileURLToPath(target), 'utf8');
  for (const [from, to, label] of edits) {
    if (!source.includes(from)) throw new Error(`red hook anchor missing: ${label}`);
    source = source.replace(from, to);
  }
  return { target, source };
}

const yandere = revert('../../src/server/platform/adapters/yandere.js', [
  [guard, '', 'Y catalog guard'],
  ['posts.filter((post) => workIdOf(post?.id) === String(id))',
    'posts.filter((post) => String(post?.id) === String(id))', 'Y verifyId'],
]);
const danbooru = revert('../../src/server/platform/adapters/danbooru.js', [
  [guard, '', 'D catalog guard'],
]);
const sources = new Map([[yandere.target, yandere.source], [danbooru.target, danbooru.source]]);

registerHooks({
  load(url, context, nextLoad) {
    const source = sources.get(url);
    return source === undefined
      ? nextLoad(url, context)
      : { format: 'module', shortCircuit: true, source };
  },
});
