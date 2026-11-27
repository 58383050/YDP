// 迁移与图库路径事实的唯一接触面（seq 519/517）：保存闸门的暂停/恢复与通过校验后的根切换。
// 闸门与根切换都复用 library/path-config.js，本文件不持有第二套锁或第二套切换。
import { conflict } from '../errors.js';
import { rootPathOf } from './preflight.js';

export function createMigrationSwitch({ pathConfig }) {
  return {
    holdSaves: () => pathConfig.gate.pause('migration'),
    releaseSaves: () => pathConfig.gate.resume('migration'),
    // 调用前提：该根已通过目标核验。管理库只切根指针，画师目录与文件相对路径行不动。
    apply({ root, source, target }) {
      if (rootPathOf(pathConfig, root) !== source) throw conflict('migration_state_inconsistent');
      if (root === 'package') {
        pathConfig.setPackageRoot(target);
        return;
      }
      pathConfig.stageRoot(target);
      if (pathConfig.commitRoot().root !== target) throw conflict('migration_state_inconsistent');
    },
  };
}
