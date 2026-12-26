// 备份域 HTTP 边界（seq 27/29/35/46/50/62/64/68/70/762/773/780/781）：
// 列表、立即备份、受管逻辑备份下载（禁止导出含凭据原始安全快照）、单份只读检查、双份只读比较、恢复申请。
import fs from 'node:fs';
import path from 'node:path';
import { badRequest, notFound } from '../errors.js';
import { createBackup, createBackupAsync } from './create.js';
import { listBackups } from './list.js';
import { checkBackup } from './check.js';
import { diffBackups } from './diff.js';
import { requestRestore } from './restore.js';
import { resolveBackupTarget } from './target.js';

export function createBackupRoutes({ yieldBackground, db, dataDir, pathConfig, clock, publish, fsOps = fs }) {
  // @state-holder Serialize manual exports so two simultaneous requests cannot
  // publish the same millisecond filename.
  let exportsDone = Promise.resolve();
  const dirOf = () => pathConfig.status().backupDir;
  return [
    {
      method: 'GET',
      path: '/api/backup/list',
      handler: () => listBackups({ backupDir: dirOf(), fsOps }),
    },
    {
      method: 'POST',
      path: '/api/backup/run',
      handler: () => {
        const options = { yieldBackground, db, backupDir: dirOf(), kind: 'manual', now: clock, fsOps };
        if (!db.location?.()) return createBackup(options);
        const result = exportsDone.then(() => createBackupAsync(options));
        exportsDone = result.then(() => {}, () => {});
        return result;
      },
    },
    {
      method: 'GET',
      path: '/api/backup/file/:name',
      raw: true,
      handler: ({ params, res }) => {
        const baseDir = path.resolve(dirOf());
        const file = path.resolve(baseDir, params.name);
        if (!file.startsWith(baseDir + path.sep) || params.name.startsWith('.part-') || !params.name.endsWith('.sqlite')) {
          throw badRequest('bad_path');
        }
        if (!fsOps.existsSync(file)) throw notFound('backup_not_found');
        const entry = listBackups({ backupDir: baseDir, fsOps }).items.find(
          (i) => path.resolve(i.file) === file,
        );
        if (!entry?.downloadable) {
          throw Object.assign(new Error('raw_snapshot_export_forbidden'), {
            status: 403,
            code: 'raw_snapshot_export_forbidden',
          });
        }
        const stat = fsOps.statSync(file);
        res.writeHead(200, {
          'Content-Type': 'application/octet-stream',
          'Content-Length': stat.size,
          'Content-Disposition': `attachment; filename="${path.basename(file)}"`,
          'Cache-Control': 'no-store',
        });
        fsOps.createReadStream(file).pipe(res);
      },
    },
    {
      method: 'POST',
      path: '/api/backup/check',
      handler: ({ body }) => {
        const file = resolveBackupTarget(dirOf(), body?.file, fsOps);
        return checkBackup({ file, fsOps });
      },
    },
    {
      method: 'POST',
      path: '/api/backup/diff',
      handler: ({ body }) => {
        const left = resolveBackupTarget(dirOf(), body?.left, fsOps);
        const right = resolveBackupTarget(dirOf(), body?.right, fsOps);
        const diff = diffBackups({ left, right, fsOps });
        if (!diff.compatible) throw badRequest('backup_incompatible');
        return diff;
      },
    },
    {
      method: 'POST',
      path: '/api/backup/restore',
      handler: ({ body }) => {
        const file = resolveBackupTarget(dirOf(), body?.file, fsOps);
        const result = requestRestore({ file, dataDir, source: 'backup_panel', now: clock, fsOps });
        publish?.({ kind: 'backup-restore-pending' });
        return result;
      },
    },
  ];
}
