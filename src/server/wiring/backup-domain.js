// B07 备份域组合根装配：每日备份调度 + 备份 HTTP 路由（读 ui_pref 保留份数、让位活跃下载）。
import { createUiPrefs } from '../crawl/ui-prefs.js';
import {
  MANAGED_BACKUP_KEEP_DAILY,
  parseManagedBackupKeepDaily,
} from '../platform/ui-pref-catalog.js';
import { createDailyBackup } from '../backup/daily.js';
import { createBackupRoutes } from '../backup/routes.js';

export function createBackupWiring({ yieldBackground, db, dataDir, pathConfig, logJournal, publish, clock, isBackendBusy }) {
  const uiPrefs = createUiPrefs(db);
  const daily = createDailyBackup({
    yieldBackground,
    db,
    dataDir,
    getBackupDir: () => pathConfig.status().backupDir,
    getDailyKeep: () => parseManagedBackupKeepDaily(uiPrefs.get(MANAGED_BACKUP_KEEP_DAILY)),
    isBusy: isBackendBusy,
    now: clock,
    log: (err) =>
      logJournal.append({
        category: 'task',
        level: 'error',
        message: 'daily backup failed',
        detail: { error: err?.cause?.message ?? err?.message ?? String(err) },
      }),
  });
  const routes = createBackupRoutes({ yieldBackground, db, dataDir, pathConfig, clock, publish });
  return { daily, routes };
}
