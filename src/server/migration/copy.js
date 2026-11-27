// 受控复制（seq 519/520）：逐文件复制到临时名、SHA-256 校验后改名落位；原名与相对布局逐字节保全。
// 目标已有同一份内容则跳过，同名不同内容停住不覆盖；源文件只读，从不改名或删除。
import fs from 'node:fs';
import path from 'node:path';
import { conflict } from '../errors.js';
import { compareFile, sha256File, walkTree } from './tree.js';

export function createCopier({ copyFile = fs.promises.copyFile } = {}) {
  // verified＝续传前刚复核过的相对路径；onFile 只在一个文件确实完成并校验后调用。
  async function copyTree({ source, target, jobId, verified, onTotal, onFile }) {
    const tree = await walkTree(source);
    onTotal(tree.files.length);
    await fs.promises.mkdir(target, { recursive: true });
    for (const dir of tree.dirs) await fs.promises.mkdir(path.join(target, dir), { recursive: true });
    for (const { rel, size } of tree.files) {
      if (verified.has(rel)) continue;
      const from = path.join(source, rel);
      const to = path.join(target, rel);
      const state = await compareFile(from, to);
      if (state === 'different') throw conflict('migration_conflict');
      const digest = await sha256File(from);
      if (state === 'absent') {
        // 临时名带 jobId：中断残件只会被同一任务覆盖重写。
        const part = `${to}.${jobId}.part`;
        await copyFile(from, part);
        if ((await sha256File(part)) !== digest) {
          await fs.promises.rm(part, { force: true });
          throw conflict('migration_verify_failed');
        }
        if (fs.existsSync(to)) throw conflict('migration_conflict');
        await fs.promises.rename(part, to);
      }
      onFile({ rel, size, sha256: digest });
    }
  }

  return { copyTree };
}
