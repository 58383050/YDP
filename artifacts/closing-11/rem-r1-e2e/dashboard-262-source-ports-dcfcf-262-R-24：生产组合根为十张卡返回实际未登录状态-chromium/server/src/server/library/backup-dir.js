// 默认管理数据备份目录派生纯函数（seq 769：默认位于图库根目录同级 <name>_backup）。
// 供 library/path-config.js 与启动/损坏恢复共用，保持单一派生权威。
import path from 'node:path';

export function deriveBackupDir(root) {
  return path.join(path.dirname(root), `${path.basename(root)}_backup`);
}
