// 启动续传（seq 520）：只处理用户此前明确启动且未完成的那个任务、那几套根。
// 逐项复核授权记录、当前库路径、两端真实路径与设备身份、权限/容量/冲突/索引、已验证文件与检查点；
// 任一不符转 blocked，不复制、不覆盖；全部通过后从已验证位置继续，无需再次点击。
import fs from 'node:fs';
import path from 'node:path';
import { conflict } from '../errors.js';
import { isDirectory } from '../library/path-config.js';
import { assertChecked } from './job.js';
import { identityOf, rootPathOf } from './preflight.js';
import { sha256File } from './tree.js';

function assertSameDirectory(dir, recorded, unavailableCode) {
  if (!isDirectory(fs, dir)) throw conflict(unavailableCode);
  const now = identityOf(dir);
  if (now.real !== recorded.real || now.dev !== recorded.dev) throw conflict('migration_device_mismatch');
}

async function hashOrNull(file) {
  return fs.existsSync(file) ? sha256File(file) : null;
}

export function createMigrationResume({ checkpoint, pathConfig, preflight, job }) {
  async function verifyRoot(item) {
    const { root, mode, source, target } = item;
    const current = rootPathOf(pathConfig, root);
    if (current === target) {
      // 切换已提交、任务状态未及落盘即中断。
      checkpoint.updateRoot(root, { phase: 'switched', switched: true });
      return new Set();
    }
    if (current !== source) throw conflict('migration_state_inconsistent');
    if (item.sourceIdentity) assertSameDirectory(source, item.sourceIdentity, 'migration_source_unavailable');
    assertSameDirectory(target, item.targetIdentity, 'migration_target_unavailable');
    const verified = new Set();
    if (mode !== 'copy') return verified;
    assertChecked(await preflight.check({ root, mode, target }));
    for (const { rel, sha256 } of checkpoint.entries(root)) {
      if ((await hashOrNull(path.join(source, rel))) !== sha256) throw conflict('migration_state_inconsistent');
      if ((await hashOrNull(path.join(target, rel))) !== sha256) throw conflict('migration_state_inconsistent');
      verified.add(rel);
    }
    return verified;
  }

  return function resume() {
    const { job: saved, trusted } = checkpoint.snapshot();
    if (!saved || saved.state === 'done') return { resumed: false };
    job.run(async () => {
      if (!trusted) throw conflict('migration_checkpoint_untrusted');
      const verified = new Map();
      for (const item of saved.roots) {
        if (!item.switched) verified.set(item.root, await verifyRoot(item));
      }
      return verified;
    });
    return { resumed: true };
  };
}
