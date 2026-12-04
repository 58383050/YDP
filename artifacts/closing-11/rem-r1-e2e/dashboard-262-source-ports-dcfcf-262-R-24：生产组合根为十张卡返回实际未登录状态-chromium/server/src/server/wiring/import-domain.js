import { createBackup } from '../backup/create.js';
import { pruneImportSnapshots } from '../backup/retention.js';
import { checkBackup } from '../backup/check.js';
import { computeDataHashFromDb } from '../backup/format.js';
import { resolveBackupTarget } from '../backup/target.js';
import { createImportQueue } from '../import/queue.js';
import { createImportRoutes } from '../import/routes.js';
import { planImport } from '../import/plan.js';
import { mergeImport } from '../import/merge.js';
import { retryImportWrite } from '../import/retry.js';

// @state-holder import-wakeup — one drain timer per server.
export function createImportWiring({ db, dataDir, pathConfig, clock, isBusy, resume, onImported }) {
  let timer;
  const workers = [];
  const backupDirOf = () => pathConfig.status().backupDir;
  const queue = createImportQueue({
    plan: ({ file }) => planImport({ db, file: resolveBackupTarget(backupDirOf(), file) }),
    hash: () => computeDataHashFromDb(db),
    isBusy: () => isBusy() || workers.some(worker => worker.busyCount() > 0),
    snapshot: () => {
      const backupDir = backupDirOf();
      const { file } = createBackup({ db, backupDir, kind: 'import', now: clock });
      if (!checkBackup({ file }).ok) throw new Error('import_snapshot_invalid');
      try {
        pruneImportSnapshots({ backupDir, dataDir });
      } catch (error) {
        console.error('import snapshot retention failed', error);
      }
    },
    merge: ({ rows }) => retryImportWrite(() => mergeImport(db, rows)),
    complete: async () => {
      try {
        await onImported();
      } catch (error) {
        console.error('import presence refresh failed', error);
      }
    },
    resume: () => {
      resume();
      for (const worker of workers) worker.resume();
    },
  });

  function wake() {
    if (timer != null) return;
    timer = setTimeout(async () => {
      timer = undefined;
      try {
        await queue.drain();
      } catch (error) {
        console.error('import drain failed', error);
      }
      if (queue.importStatus().state === 'queued') wake();
    }, 50);
    timer.unref();
  }

  return {
    routes: createImportRoutes({ queue, wake }),
    isImportPending: queue.isImportPending,
    registerWorker(worker) { workers.push(worker); },
    shutdown() {
      clearTimeout(timer);
      timer = undefined;
      return queue.shutdown();
    },
  };
}
