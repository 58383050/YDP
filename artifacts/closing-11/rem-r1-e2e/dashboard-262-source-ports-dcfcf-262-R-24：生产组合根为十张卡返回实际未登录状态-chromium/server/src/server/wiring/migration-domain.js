// 图库迁移域组合装配（seq 517—520）：构造即续传未完成迁移。
// 正式图片保存方（下载域）经这里登记：导入排队或图库保存闸门关闭时暂停认领，抓取与相似检索不受影响；
// 迁移等在写盘的任务结束后才动文件，导入等迁移结束后才开始。
// @state-holder migration-savers — 本进程登记的正式图片保存方。
import { createCheckpoint } from '../migration/checkpoint.js';
import { createCopier } from '../migration/copy.js';
import { createMigrationJob } from '../migration/job.js';
import { createPreflight } from '../migration/preflight.js';
import { createMigrationResume } from '../migration/resume.js';
import { createMigrationRoutes } from '../migration/routes.js';
import { createMigrationSwitch } from '../migration/switch.js';

export function createMigrationWiring({ dataDir, library, importDomain, publishPanel }) {
  const { pathConfig, rescan } = library;
  const savers = [];
  const checkpoint = createCheckpoint({ dataDir });
  const preflight = createPreflight({ pathConfig, libraryRepo: library.repo });
  const job = createMigrationJob({
    checkpoint,
    preflight,
    copier: createCopier(),
    switcher: createMigrationSwitch({ pathConfig }),
    saversBusy: () => savers.some((worker) => worker.busyCount() > 0),
    resumeSavers: () => savers.forEach((worker) => worker.resume()),
    onSwitched: async () => {
      const { scan } = await rescan();
      if (scan.frozen) throw new Error('migration_target_unavailable');
      publishPanel({ reason: 'library_rescan' });
      return { added: scan.added.length, removed: scan.removedFolders.length };
    },
  });
  importDomain.registerWorker({ busyCount: job.busyCount, resume() {} });
  const startupReady = createMigrationResume({ checkpoint, pathConfig, preflight, job })()
    .then(() => ['idle', 'done'].includes(job.status().state));

  return {
    startupReady,
    routes: createMigrationRoutes({ preflight, job }),
    isSaveHeld: () => importDomain.isImportPending() || pathConfig.gate.isPaused(),
    registerSaver(worker) {
      savers.push(worker);
      importDomain.registerWorker(worker);
    },
  };
}
