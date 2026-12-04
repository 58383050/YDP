// 启动续传（seq 520）：只处理用户此前明确启动且未完成的那个任务、那几套根。
// 任何复制与切换之前先复核作业内全部根：已切换的根核对当前库路径、设备身份、可访问性与已验证文件；
// 未切换的根（复制或手动）另做本模式预检（权限/容量/冲突/索引）并核对已验证文件。
// 任一不符转 blocked，不复制、不覆盖；全部通过后自动续传，无需再次点击。
import fs from 'node:fs';
import path from 'node:path';
import { conflict } from '../errors.js';
import { isDirectory } from '../library/path-config.js';
import { assertChecked } from './job.js';
import { identityOf, rootPathOf } from './preflight.js';
import { entryWithin, sha256File } from './tree.js';

function assertSameDirectory(dir, recorded, unavailableCode) {
  if (!isDirectory(fs, dir)) throw conflict(unavailableCode);
  const now = identityOf(dir);
  if (now.real !== recorded.real || now.dev !== recorded.dev) throw conflict('migration_device_mismatch');
}

// 只认实打实位于该目录内的普通文件：经目录联接/符号链接读到的相同字节是路径重定向，不算。
async function hashWithin(dir, rel) {
  return entryWithin(dir, rel)?.isFile() ? sha256File(path.join(dir, rel)) : null;
}

export function createMigrationResume({ checkpoint, pathConfig, preflight, job }) {
  // 检查点记下的每个文件在给定目录里都须仍是同一份内容。
  async function assertEntries(root, dirs) {
    const verified = new Set();
    for (const { rel, sha256 } of checkpoint.entries(root)) {
      for (const dir of dirs) {
        if ((await hashWithin(dir, rel)) !== sha256) throw conflict('migration_state_inconsistent');
      }
      verified.add(rel);
    }
    return verified;
  }

  // 本作业已提交切换：记为 switched，或停在切换步而库路径已是目标（提交后未及记账即中断）。
  // 仅凭库路径等于目标而作业没走到切换步，不算切换完成。
  const committed = ({ root, target, phase }) =>
    phase === 'switched' || (phase === 'switching' && rootPathOf(pathConfig, root) === target);

  async function verifyCommitted({ root, target, targetIdentity, phase }) {
    if (rootPathOf(pathConfig, root) !== target) throw conflict('migration_state_inconsistent');
    assertSameDirectory(target, targetIdentity, 'migration_target_unavailable');
    await assertEntries(root, [target]);
    if (phase === 'switching') checkpoint.updateRoot(root, { phase: 'switched' });
  }

  async function verifyPending({ root, mode, source, target, sourceIdentity, targetIdentity }) {
    if (rootPathOf(pathConfig, root) !== source) throw conflict('migration_state_inconsistent');
    if (sourceIdentity) assertSameDirectory(source, sourceIdentity, 'migration_source_unavailable');
    assertSameDirectory(target, targetIdentity, 'migration_target_unavailable');
    assertChecked(await preflight.check({ root, mode, target }));
    // 启动时源就不在原处的手动根，只有目标一侧可核。
    return assertEntries(root, sourceIdentity ? [source, target] : [target]);
  }

  return async function resume() {
    const { job: saved, trusted } = checkpoint.snapshot();
    if (!saved || saved.state === 'done') return;
    await job.run(async () => {
      if (!trusted) throw conflict('migration_checkpoint_untrusted');
      const verified = new Map();
      for (const item of saved.roots) {
        if (committed(item)) await verifyCommitted(item);
        else verified.set(item.root, await verifyPending(item));
      }
      return verified;
    });
  };
}
