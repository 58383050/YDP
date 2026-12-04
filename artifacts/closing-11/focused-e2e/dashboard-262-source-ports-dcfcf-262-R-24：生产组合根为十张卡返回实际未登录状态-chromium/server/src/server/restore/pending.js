// 待确认图片（seq 798—803）：字节完整但嗅探非图像或解码失败的下载结果，由用户手动决定去向。
// restore_pending 与 restore_batch_member 表及待确认临时目录的唯一写者；确认前不计成功、不改 owned（798），
// 人工确认保存后经注入的 completeTask 回写实际落盘路径并把原任务记入下载历史与成功统计；只消费下载域传入的驼峰 DTO。
// 移走本问题：待确认登记、候选内容预览、人工确认／删除／单图重试一起失效，下载与补回清单不受影响。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { withTransaction } from '../db.js';
import { notFound } from '../errors.js';
import { placeFile } from '../download/writer.js';
import { sniffContentType } from '../image/format.js';

const viewOf = (row) => ({
  id: row.id,
  workId: row.work_id,
  pageKey: row.page_key === '' ? null : row.page_key,
  reason: row.reason,
});

const itemKey = (workId, pageKey) => `${workId}#${pageKey ?? ''}`;

// 临时字节移交：同卷改名；跨卷（图库与数据目录在不同盘）退为复制后删源。
function moveFile(from, to) {
  try {
    fs.renameSync(from, to);
  } catch (err) {
    if (err.code !== 'EXDEV') throw err;
    fs.copyFileSync(from, to);
    fs.rmSync(from, { force: true });
  }
}

export function createPendingRestore({
  db,
  libraryRepo,
  rootOf,
  pendingDir,
  clock,
  freeNameFor,
  requestCard,
  isMemberInFlight,
  completeTask,
  publish = () => {},
}) {
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const fileOf = (row) => path.join(pendingDir, row.temp_path);

  // 799：同批提交正在逐项受理期间，按内存登记集护栏防并发抢跑；
  // 受理完后统一以持久表 restore_batch_member 为唯一权威：只要任一关联批次仍有成员在办/等源，即暂缓展示。
  const registeringBatches = new Map();

  function isBatchHeld(batchId) {
    if (!batchId) return false;
    if (registeringBatches.has(batchId)) return true;
    const members = all('SELECT work_id, page_key, task_id FROM restore_batch_member WHERE batch_id = ?', batchId);
    return members.some((m) =>
      isMemberInFlight({
        workId: m.work_id,
        pageKey: m.page_key === '' ? null : m.page_key,
        taskId: m.task_id,
      }),
    );
  }

  function batchIdsFor(workId, pageKey, taskId) {
    const ids = new Set();
    const key = itemKey(workId, pageKey);
    for (const [batchId, keys] of registeringBatches) {
      if (keys.has(key)) ids.add(batchId);
    }
    const rows = all(
      `SELECT DISTINCT batch_id FROM restore_batch_member
        WHERE (work_id = ? AND page_key = ?) OR (? IS NOT NULL AND task_id = ?)`,
      workId,
      pageKey ?? '',
      taskId ?? null,
      taskId ?? null,
    );
    for (const r of rows) ids.add(r.batch_id);
    return [...ids];
  }

  function isPendingRowHeld(row) {
    return batchIdsFor(
      row.work_id,
      row.page_key === '' ? null : row.page_key,
      row.task_id,
    ).some(isBatchHeld);
  }

  function flushSettledBatches() {
    const settled = [];
    for (const { batch_id: batchId } of all('SELECT DISTINCT batch_id FROM restore_batch_member')) {
      if (!isBatchHeld(batchId)) settled.push(batchId);
    }
    if (settled.length === 0) return;
    const placeholders = settled.map(() => '?').join(', ');
    const candidates = all(
      `SELECT DISTINCT p.*
         FROM restore_pending p
         JOIN restore_batch_member m
           ON (m.work_id = p.work_id AND m.page_key = p.page_key)
           OR (p.task_id IS NOT NULL AND m.task_id = p.task_id)
        WHERE p.status = 'pending' AND m.batch_id IN (${placeholders})`,
      ...settled,
    );
    run(`DELETE FROM restore_batch_member WHERE batch_id IN (${placeholders})`, ...settled);
    if (candidates.some((row) => !isPendingRowHeld(row))) {
      publish({ kind: 'restore-pending' });
    }
  }

  function pendingRow(id) {
    const row = one("SELECT * FROM restore_pending WHERE id = ? AND status = 'pending'", id);
    if (!row) throw notFound('pending_not_found');
    return row;
  }

  function settle(id, status) {
    run('UPDATE restore_pending SET status = ?, resolved_at = ? WHERE id = ?', status, clock(), id);
    publish({ kind: 'restore-pending' });
  }

  return {
    beginBatch(cards) {
      const batchId = crypto.randomUUID();
      registeringBatches.set(batchId, new Set(cards.map((card) => itemKey(card.workId, card.pageKey))));
      return batchId;
    },

    addBatchMember(batchId, { workId, pageKey, taskId = null }) {
      run(
        `INSERT INTO restore_batch_member (batch_id, work_id, page_key, task_id) VALUES (?, ?, ?, ?)
         ON CONFLICT(batch_id, work_id, page_key) DO UPDATE SET task_id = COALESCE(excluded.task_id, restore_batch_member.task_id)`,
        batchId,
        workId,
        pageKey ?? '',
        taskId,
      );
    },

    endBatch(batchId) {
      registeringBatches.delete(batchId);
      flushSettledBatches();
    },

    bindMemberTask({ workId, pageKey, taskId }) {
      run(
        'UPDATE restore_batch_member SET task_id = ? WHERE work_id = ? AND page_key = ? AND task_id IS NULL',
        taskId,
        workId,
        pageKey ?? '',
      );
    },

    onTaskSettled() {
      flushSettledBatches();
    },

    list() {
      return all("SELECT * FROM restore_pending WHERE status = 'pending' ORDER BY id")
        .filter((row) => !isPendingRowHeld(row))
        .map(viewOf);
    },

    // 798：提供待确认候选内容供审核判断；图像返回原字节，非图像只出安全纯文本预览。
    content(id) {
      const row = pendingRow(id);
      let bytes;
      try {
        bytes = fs.readFileSync(fileOf(row));
      } catch (err) {
        if (err.code === 'ENOENT') throw notFound('pending_content_missing');
        throw err;
      }
      const sniffed = sniffContentType(bytes);
      if (sniffed.startsWith('image/')) return { contentType: sniffed, bytes };
      const sample = bytes.subarray(0, 4096);
      const preview = sample.includes(0)
        ? Buffer.from(`[非图像二进制 ${bytes.length} B]`, 'utf8')
        : Buffer.from(sample.toString('utf8'), 'utf8');
      return { contentType: 'text/plain; charset=utf-8', bytes: preview };
    },

    // 798/801：下载执行器分流入口（同步，只收下载域领域 DTO）。临时字节原子移交待确认目录并落库；
    // 任一关联批次仍有成员在办或来源等待时暂缓暴露，全部关联批次结算后再集中发布。
    intake(item, source, reason) {
      fs.mkdirSync(pendingDir, { recursive: true });
      const name = crypto.randomUUID();
      const staged = path.join(pendingDir, `${name}.part-${process.pid}`);
      const finalName = `${name}.bin`;
      const final = path.join(pendingDir, finalName);
      try {
        if (source.bytes) fs.writeFileSync(staged, source.bytes);
        else moveFile(source.tempPath, staged);
        fs.renameSync(staged, final);
        run(
          `INSERT INTO restore_pending
             (task_id, artist_id, work_id, page_key, tier, angle, version_id, target_rel_path,
              temp_path, reason)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          item.taskId,
          item.artistId,
          item.workId,
          item.pageKey ?? '',
          item.tier ?? null,
          item.angle ?? 0,
          item.versionId ?? null,
          item.targetRelPath,
          finalName,
          reason,
        );
      } catch (err) {
        fs.rmSync(staged, { force: true });
        fs.rmSync(final, { force: true });
        throw err;
      }
      if (!batchIdsFor(item.workId, item.pageKey, item.taskId).some(isBatchHeld)) {
        publish({ kind: 'restore-pending' });
      }
      return true;
    },

    // 798：人工确认——临时字节按下载命名规则与 .rot 边车移入正式库，upsertFile 计成功并把原任务转为完成且回写实际路径。
    confirm(id) {
      const row = pendingRow(id);
      const placed = placeFile({
        root: rootOf(),
        relPath: freeNameFor(row.target_rel_path),
        sourcePath: fileOf(row),
        angle: row.angle,
      });
      withTransaction(db, () => {
        libraryRepo.upsertFile({
          artistId: row.artist_id,
          relPath: placed.fileRelPath,
          present: 1,
          owned: 1,
          contentKey: placed.contentKey,
          versionId: row.version_id,
        });
        completeTask(row.task_id, {
          fileSize: placed.fileSize,
          targetRelPath: placed.fileRelPath,
          now: clock(),
        });
        settle(id, 'confirmed');
      });
      fs.rmSync(fileOf(row), { force: true });
      return { fileRelPath: placed.fileRelPath };
    },

    // 802：只删待确认的临时错误图；原作品保持无本地文件的可处理状态，不算补回成功。
    discard(id) {
      const row = pendingRow(id);
      fs.rmSync(fileOf(row), { force: true });
      settle(id, 'discarded');
    },

    // 803：单图主动重试——用持久行重建原始请求入队，无需客户端回传；成功受理后临时字节作废。
    async retry(id) {
      const row = pendingRow(id);
      const result = await requestCard({
        workId: row.work_id,
        pageKey: row.page_key === '' ? null : row.page_key,
        tier: row.tier,
        angle: row.angle,
      });
      fs.rmSync(fileOf(row), { force: true });
      settle(id, 'retried');
      return result;
    },

    // 画师移除：该画师名下待确认图片随之作废，不留可确认入库的孤儿。
    discardForArtist(artistId) {
      for (const row of all("SELECT * FROM restore_pending WHERE artist_id = ? AND status = 'pending'", artistId)) {
        fs.rmSync(fileOf(row), { force: true });
        settle(row.id, 'discarded');
      }
    },
  };
}
