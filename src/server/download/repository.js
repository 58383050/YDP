// 下载域表唯一写者：download_task（021）。完成任务行即持久下载历史，不另存第二份事实。
// 跨域不写 library/identity/crawl 表；完成时的本地文件登记由服务经 libraryRepo 导出面完成。
import { ACTIVE_STATUSES } from './task-status.js';
import { sameVersion } from './version-identity.js';
import { pageIndexOf } from '../platform/page-key.js';

const ACTIVE = `(${ACTIVE_STATUSES.map((status) => `'${status}'`).join(', ')})`;

// publish：任务状态每次真实变更的唯一发布点（717/732/736）——事实只有「哪个任务变成了什么」，
// 消费端经 GET 重取；状态写入口都在本仓储，因此发布也只在这里。
export function createDownloadRepository(db, publish = () => {}) {
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const moved = (info) => {
    if (info.changes === 0) return false;
    publish({ kind: 'task' });
    return true;
  };
  // @state-holder 本次运行内因断网而等待的取源等待项（键＝作品#页）。是实时观测、不落库：重启后由
  // 续跑重试重新观测。写者＝holdDeferred／dropDeferred，读者＝listDeferred。
  const offlineWaits = new Set();
  const waitKey = (workId, pageKey) => `${workId}#${pageKey ?? ''}`;

  return {
    createTask({
      artistId,
      workId,
      pageIndex,
      source = null,
      url,
      ext,
      targetRelPath,
      contentKey,
      versionId,
      expectedWidth = null,
      expectedHeight = null,
      originalUrl = null,
      originalExt = null,
      originalRelPath = null,
      originalSize = null,
      lossy = 0,
      stream = 0,
      angle = 0,
      pageKey = null,
      tier = null,
      runEpoch,
      now,
    }) {
      const info = run(
        `INSERT INTO download_task
           (artist_id, work_id, page_index, source, url, ext, target_rel_path, content_key, version_id,
            expected_width, expected_height, original_url, original_ext, original_rel_path,
            original_size, lossy, stream, angle, page_key, tier, status, run_epoch, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
        artistId,
        workId,
        pageIndex,
        source,
        url,
        ext,
        targetRelPath,
        contentKey ?? null,
        versionId ?? null,
        expectedWidth,
        expectedHeight,
        originalUrl,
        originalExt,
        originalRelPath,
        originalSize,
        lossy,
        stream,
        angle,
        pageKey,
        tier,
        runEpoch,
        now,
        now,
      );
      const task = this.getTask(Number(info.lastInsertRowid));
      publish({ kind: 'task' });
      return task;
    },
    getTask(id) {
      return one('SELECT * FROM download_task WHERE id = ?', id) ?? null;
    },
    listTasks() {
      return all('SELECT * FROM download_task ORDER BY id');
    },
    nextPending(eligible = () => true) {
      const pending = db.prepare("SELECT * FROM download_task WHERE status = 'pending' ORDER BY id");
      for (const task of pending.iterate()) if (eligible(task)) return task;
      return null;
    },
    ensurePath(id, relPath, now) {
      return run(
        'UPDATE download_task SET target_rel_path = ?, updated_at = ? WHERE id = ? AND status = ?',
        relPath,
        now,
        id,
        'failed',
      ).changes > 0;
    },
    // 723/728/726：有效任务的身份只由 version-identity.js 给一次判定——
    // 同内容键跨作品仍算一个任务；异键（新版本）不命中旧任务，各建各的任务。
    findActive(unit) {
      return (
        all(`SELECT * FROM download_task WHERE status IN ${ACTIVE} ORDER BY id`).find((task) =>
          sameVersion(
            {
              contentKey: task.content_key,
              versionId: task.version_id,
              artistId: task.artist_id,
              workId: task.work_id,
              pageIndex: task.page_index,
            },
            unit,
          ),
        ) ?? null
      );
    },
    markRunning(id, now) {
      return moved(
        run(
          "UPDATE download_task SET status = 'running', updated_at = ? WHERE id = ? AND status IN ('pending', 'failed')",
          now,
          id,
        ),
        id,
        'running',
      );
    },
    recordFailure(id, now, error = null) {
      return moved(
        run(
          "UPDATE download_task SET status = 'failed', attempts = attempts + 1, last_error = ?, updated_at = ? WHERE id = ? AND status IN ('running', 'pending')",
          error ?? null,
          now,
          id,
        ),
        id,
        'failed',
      );
    },
    retry(id, now) {
      // 1066/DL-01：替代版被验图证伪（像素尺寸或实得体积不合格）后，重新排队转走原件流式路径。
      // 原件来源/扩展名/目标路径在准入时一次定下；此处整组切换任务行的下一次取件事实，事实落库后重启同样生效。
      // 原件自身失败（lossy=0）仍按原 URL 重试；失败行保留被证伪的替代版事实，不覆盖取证记录。
      const current = one('SELECT * FROM download_task WHERE id = ?', id);
      if (current?.status !== 'failed' || current.lossy !== 1 || current.original_url == null || current.url === current.original_url) {
        return moved(
          run("UPDATE download_task SET status = 'pending', updated_at = ? WHERE id = ? AND status = 'failed'", now, id),
          id,
          'pending',
        );
      }
      run(
        `UPDATE download_task
            SET url = original_url, ext = original_ext,
                stream = 1, lossy = 0, expected_width = NULL, expected_height = NULL,
                original_url = NULL, original_ext = NULL, original_rel_path = NULL,
                original_size = NULL, updated_at = ?
          WHERE id = ? AND status = 'failed'
            AND lossy = 1 AND original_url IS NOT NULL AND url <> original_url`,
        now,
        id,
      );
      return moved(
        run("UPDATE download_task SET status = 'pending', updated_at = ? WHERE id = ? AND status = 'failed'", now, id),
        id,
        'pending',
      );
    },
    complete(id, { fileSize, now }) {
      return moved(
        run(
          `UPDATE download_task
              SET status = 'completed', file_size = ?, last_error = NULL, completed_at = ?, updated_at = ?
            WHERE id = ? AND status = 'running'`,
          fileSize,
          now,
          now,
          id,
        ),
        id,
        'completed',
      );
    },
    // 798：人工确认待确认图片保存入库后，将原待确认任务从 aborted 转为 completed 并回写实际落盘路径，计入本次运行历史与成功统计。
    completeConfirmed(id, { fileSize, targetRelPath, now, runEpoch = null }) {
      return moved(
        run(
          `UPDATE download_task
              SET status = 'completed', file_size = ?, target_rel_path = ?, last_error = NULL,
                  run_epoch = COALESCE(?, run_epoch), completed_at = ?, updated_at = ?
            WHERE id = ? AND status = 'aborted'`,
          fileSize,
          targetRelPath,
          runEpoch,
          now,
          now,
          id,
        ),
        id,
        'completed',
      );
    },
    // 799：成员仍在下载域在办（按实际 task_id 在办，或按提交卡片的在办/等源）。
    isMemberInFlight({ workId, pageKey = null, taskId = null }) {
      if (taskId != null) {
        const byTask = one(
          `SELECT 1 AS hit FROM download_task WHERE id = ? AND status IN ${ACTIVE} LIMIT 1`,
          taskId,
        );
        if (byTask?.hit === 1) return true;
      }
      const normalized = pageKey == null || pageKey === '' ? null : String(pageKey);
      const pageIndex = pageIndexOf(normalized) ?? 0;
      const activeTask = one(
        `SELECT 1 AS hit FROM download_task
          WHERE work_id = ? AND status IN ${ACTIVE}
            AND (page_key IS ? OR (page_key IS NULL AND page_index = ?))
          LIMIT 1`,
        workId,
        normalized,
        pageIndex,
      );
      if (activeTask?.hit === 1) return true;
      const deferredRow = one(
        'SELECT 1 AS hit FROM download_deferred WHERE work_id = ? AND page_key = ? AND active = 1 LIMIT 1',
        workId,
        normalized ?? '',
      );
      return deferredRow?.hit === 1;
    },
    // 798/801：不可读结果已交待确认登记——任务终止、不再重试、不计成功（沿用 aborted 终态，
    // 待确认处置由 restore_pending 行承载）。
    settleUnreadable(id, now) {
      return moved(
        run("UPDATE download_task SET status = 'aborted', updated_at = ? WHERE id = ? AND status = 'running'", now, id),
      );
    },
    abortForArtist(artistId, now) {
      const { changes } = run(
        `UPDATE download_task SET status = 'aborted', updated_at = ?
          WHERE artist_id = ? AND status IN ${ACTIVE}`,
        now,
        artistId,
      );
      if (changes > 0) publish({ kind: 'artist-aborted' });
      return changes;
    },
    abortTask(id, now) {
      const { changes } = run(
        `UPDATE download_task SET status = 'aborted', updated_at = ?
          WHERE id = ? AND status IN ${ACTIVE}`,
        now,
        id,
      );
      if (changes > 0) publish({ kind: 'task-aborted', taskId: id });
      return changes > 0;
    },
    // 来源暂不可达时保留的显式点击（029）；page_key 空串＝单页卡；revision 单调递增且释放后不复位。
    holdDeferred({ workId, pageKey, tier, angle, force = false, offline = false }) {
      if (offline) offlineWaits.add(waitKey(workId, pageKey));
      else offlineWaits.delete(waitKey(workId, pageKey));
      run(
        `INSERT INTO download_deferred (work_id, page_key, tier, angle, force, revision, active) VALUES (?, ?, ?, ?, ?, 1, 1)
         ON CONFLICT (work_id, page_key) DO UPDATE SET
           tier = excluded.tier,
           angle = excluded.angle,
            force = excluded.force,
           revision = download_deferred.revision + 1,
           active = 1`,
        workId,
        pageKey ?? '',
        tier ?? null,
        angle ?? 0,
        force ? 1 : 0,
      );
      publish({ kind: 'task' });
    },
    dropDeferred({ workId, pageKey }) {
      offlineWaits.delete(waitKey(workId, pageKey));
      const { changes } = run(
        'UPDATE download_deferred SET active = 0 WHERE work_id = ? AND page_key = ? AND active = 1',
        workId,
        pageKey ?? '',
      );
      if (changes > 0) publish({ kind: 'task' });
      return changes > 0;
    },
    getDeferred({ workId, pageKey }) {
      const row = one(
        'SELECT work_id, page_key, tier, angle, force FROM download_deferred WHERE work_id = ? AND page_key = ? AND active = 1',
        workId,
        pageKey ?? '',
      );
      return row ? {
        workId: row.work_id,
        pageKey: row.page_key === '' ? null : row.page_key,
        tier: row.tier,
        angle: row.angle,
        force: row.force === 1,
      } : null;
    },
    getDeferredRevision({ workId, pageKey }) {
      const row = one(
        'SELECT revision FROM download_deferred WHERE work_id = ? AND page_key = ? AND active = 1',
        workId,
        pageKey ?? '',
      );
      return row ? row.revision : null;
    },
    listDeferred() {
      return all('SELECT work_id, page_key, tier, angle, force FROM download_deferred WHERE active = 1 ORDER BY rowid').map((row) => ({
        workId: row.work_id,
        pageKey: row.page_key === '' ? null : row.page_key,
        tier: row.tier,
        angle: row.angle,
        force: row.force === 1,
        ...(offlineWaits.has(waitKey(row.work_id, row.page_key)) && { offline: true }),
      }));
    },
    resumeUnfinished(now, runEpoch) {
      return run(
        `UPDATE download_task SET status = 'pending', run_epoch = ?, updated_at = ?
          WHERE status IN ${ACTIVE}`,
        runEpoch,
        now,
      ).changes;
    },
    listHistory() {
      return all(
        `SELECT id, artist_id AS artistId, work_id AS workId, page_index AS pageIndex,
                target_rel_path AS fileRelPath, file_size AS fileSize, ext, lossy,
                completed_at AS completedAt
           FROM download_task WHERE status = 'completed' ORDER BY completed_at, id`,
      );
    },
  };
}
