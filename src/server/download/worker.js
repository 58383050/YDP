// 下载执行器组合：只负责把任务仓储、真实/可控传输、写盘和调度装成执行循环。
// 任务准入与请求解析在 service.js；本模块移走只失去默认执行器，不影响准入。
import fs from 'node:fs';
import { createRunner } from './runner.js';
import { writeOriginal } from './writer.js';
import { freeNameOf } from './occupancy.js';
import { markUnreadable } from './unreadable.js';

export function createDownloadWorker({ repo, rootOf, libraryRepo, transfer, verifyOriginal, schedule, clock, runEpoch, concurrency, onProgressClear, onUnreadable, onTaskSettled, onContentKeyBackfill = null, isImportPending, observeActivity, cooldownRemaining }) {
  const targetPathFor = (task) => {
    return freeNameOf({
      root: rootOf(),
      relPath: task.target_rel_path,
      repo,
      libraryRepo,
      fsOps: fs,
      exceptTaskId: task.id,
    });
  };
  return createRunner({
    repo,
    transfer: async (task, options) => {
      const result = await transfer(task, options);
      if (result.bytes) {
        try {
          await verifyOriginal(
            result.bytes,
            task.expected_width == null || task.expected_height == null
              ? null
              : { width: task.expected_width, height: task.expected_height },
          );
        } catch (err) {
          markUnreadable(err, { bytes: result.bytes }, { complete: result.complete === true });
          throw err;
        }
        if (task.original_size != null && result.bytes.length >= task.original_size) {
          throw new Error('download_alternate_not_smaller');
        }
      }
      return result;
    },
    write: (task, bytes) => writeOriginal({ root: rootOf(), relPath: task.target_rel_path, bytes, angle: task.angle ?? 0 }),
    schedule,
    clock,
    runEpoch,
    concurrency,
    targetPathFor,
    onProgressClear,
    onUnreadable,
    onTaskSettled,
    isImportPending,
    observeActivity,
    cooldownRemaining,
    onWritten: (task, written) => {
      libraryRepo.upsertFile({
        artistId: task.artist_id,
        relPath: written.fileRelPath,
        present: 1,
        owned: 1,
        contentKey: written.contentKey,
        versionId: task.version_id,
      });
      onContentKeyBackfill?.(task, written);
    },
  });
}
