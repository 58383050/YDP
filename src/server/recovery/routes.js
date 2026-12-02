// 数据库损坏时的 recovery 模式 HTTP 边界（seq 773）：
// 只提供只读健康状态（含备份目录与可用备份列表，不预选）与人工选择的恢复申请端点。
import fs from 'node:fs';
import { buildCards } from '../notifications/cards.js';
import { notificationFeed } from '../notifications/routes.js';
import { listBackups } from '../backup/list.js';
import { requestRestore } from '../backup/restore.js';

export function createRecoveryRoutes({ config, backupDir, fsOps = fs, now = Date.now }) {
  const corruptHealth = { status: 'db_corrupt' };
  return [
    notificationFeed(() => buildCards({ corruptHealth })),
    {
      method: 'GET',
      path: '/api/health',
      handler: () => {
        let backups = [];
        try {
          backups = listBackups({ backupDir, fsOps }).items;
        } catch {
          backups = [];
        }
        return { ...corruptHealth, backupDir, backups };
      },
    },
    {
      method: 'POST',
      path: '/api/recovery/restore',
      handler: ({ body }) =>
        requestRestore({
          file: body?.file,
          dataDir: config.dataDir,
          source: 'recovery_gate',
          now,
          fsOps,
        }),
    },
  ];
}
