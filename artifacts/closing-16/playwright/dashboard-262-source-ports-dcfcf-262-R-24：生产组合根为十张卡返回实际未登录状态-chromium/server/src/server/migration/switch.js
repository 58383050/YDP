// 迁移与图库路径事实的唯一接触面（seq 519/517）：保存闸门的暂停/恢复与通过校验后的根切换。
// 闸门与根切换都复用 library/path-config.js，本文件不持有第二套锁或第二套切换。
import { conflict } from '../errors.js';
import { PACKAGE_HOLD } from '../library/path-config.js';
import { rootPathOf } from './preflight.js';

const HOLDS = Object.freeze({ gallery: 'migration', package: PACKAGE_HOLD });

export function createMigrationSwitch({ pathConfig }) {
  return {
    holdSaves: (roots) => roots.forEach((root) => pathConfig.gate.pause(HOLDS[root])),
    releaseSaves: () => Object.values(HOLDS).forEach((reason) => pathConfig.gate.resume(reason)),
    // 调用前提：该根已通过目标核验。管理库只切根指针，画师目录与文件相对路径行不动。
    // beforeCommit 在确认当前根仍是本作业的源之后、改写路径之前调用（作业据此落盘切换意图）。
    apply({ root, source, target }, beforeCommit) {
      if (rootPathOf(pathConfig, root) !== source) throw conflict('migration_state_inconsistent');
      beforeCommit();
      if (root === 'package') {
        pathConfig.setPackageRoot(target);
        return;
      }
      pathConfig.stageRoot(target);
      if (pathConfig.commitRoot().root !== target) throw conflict('migration_state_inconsistent');
    },
  };
}
