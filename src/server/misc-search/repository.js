// B09 第二段（seq 525/526）：杂图搜图批次与逐图结果的唯一写者。
// 020_misc_search.sql 两张表只由本文件读写；域外只经 wiring/misc-search.js 导出的五个用例面。
// 「未决/已决」的唯一判定在 misc_search_image.status 一行：verified＝已决，其余四种＝未决。
// 已决与未决各自只写自己的结论列：verified 行用 verified_* + original_url，未决行用 failure_reason；
// 逐站查询状态（attempts/notQueried）一律存 evidence，两种状态都保留（迁移里两条 CHECK 守住判决边界）。
import { withTransaction } from '../db.js';
import { badRequest, notFound } from '../errors.js';
import { planQuery } from './advance-plan.js';
import { needsRestore } from './restore-plan.js';

const STATUSES = ['pending', 'verified', 'no_match', 'conflict', 'failed'];

function countsOf(images) {
  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const image of images) counts[image.status] += 1;
  return counts;
}

function toImageRow(row) {
  if (!row) return null;
  const evidence = row.evidence === null ? null : JSON.parse(row.evidence);
  return {
    imageId: row.id,
    ordinal: row.ordinal,
    relPath: row.rel_path,
    sha256: row.content_sha256,
    status: row.status,
    verifiedSourceId: row.verified_source_id,
    verifiedArtist: row.verified_artist_id === null
      ? null
      : { id: row.verified_artist_id, name: row.verified_artist_name },
    originalUrl: row.original_url,
    failureReason: row.failure_reason,
    attempts: evidence === null ? null : evidence.attempts,
    notQueried: evidence === null ? null : evidence.notQueried,
  };
}

export function createMiscSearchRepository(db, { clock = Date.now, currentSha256Of } = {}) {
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);

  // 只被本模块调用的助手不占公开面：公开面只留外部真实消费的方法（整改 r8 F08）。
  const transaction = (fn) => withTransaction(db, fn);
  const batchRow = (batchId) => one(
    'SELECT id, root_path AS rootPath, status, created_at AS createdAt, closed_at AS closedAt FROM misc_search_batch WHERE id = ?',
    batchId,
  ) ?? null;
  // 判定所需四列（不解析证据 JSON）：状态/失败原因、快照指纹、定位当前内容用的根与相对路径。
  const decisionRows = (batchId) => all(
    `SELECT i.status, i.failure_reason AS failureReason, i.content_sha256 AS sha256,
            i.rel_path AS relPath, b.root_path AS rootPath
       FROM misc_search_image i
       JOIN misc_search_batch b ON b.id = i.batch_id
      WHERE i.batch_id = ?`,
    batchId,
  );
  // 「批次仍开放」的唯一权威判定：读面与全部写回入口都调用它，不另写比较。
  const requireOpenBatch = (batchId) => {
    const batch = batchRow(batchId);
    if (!batch) throw notFound('batch_not_found');
    if (batch.status !== 'open') throw badRequest('batch_closed');
    return batch;
  };
  const requireWritable = (batchId, sessionGeneration = null) => {
    const batch = requireOpenBatch(batchId);
    if (batch.closedAt !== sessionGeneration) throw badRequest('batch_closed');
    return batch;
  };

  return {
    // 建批次＝把一次目录快照落库；逐图初始 pending（未处理），顺序即 ordinal。
    createBatch({ rootPath, images }) {
      return transaction(() => {
        const existing = one(
          "SELECT id FROM misc_search_batch WHERE root_path = ? AND status = 'open' ORDER BY id DESC LIMIT 1",
          rootPath,
        );
        if (existing !== undefined) {
          if (this.progressOf(existing.id).canContinue) {
            const total = one('SELECT COUNT(*) AS n FROM misc_search_image WHERE batch_id = ?', existing.id).n;
            return { batchId: existing.id, total, reused: true };
          }
        }
        const info = run('INSERT INTO misc_search_batch (root_path, status, created_at) VALUES (?, \'open\', ?)', rootPath, clock());
        const batchId = Number(info.lastInsertRowid);
        images.forEach((image, index) => {
          run(
            `INSERT INTO misc_search_image (batch_id, ordinal, rel_path, content_sha256, status, updated_at)
             VALUES (?, ?, ?, ?, 'pending', ?)`,
            batchId, index, image.relPath, image.sha256, clock(),
          );
        });
        return { batchId, total: images.length, reused: false };
      });
    },

    getBatch(batchId) {
      const row = batchRow(batchId);
      if (!row) return null;
      return { ...row, closedAt: row.status === 'closed' ? row.closedAt : null };
    },

    // 跨会话发现入口：返回全部批次（最近在前）与各自未决计数，页面据此恢复未完成任务。
    listBatches() {
      return all('SELECT id, root_path AS rootPath, status, created_at AS createdAt, closed_at AS closedAt FROM misc_search_batch ORDER BY id DESC')
        .map((row) => ({
          batchId: row.id,
          root: row.rootPath,
          status: row.status,
          createdAt: row.createdAt,
          closedAt: row.status === 'closed' ? row.closedAt : null,
          ...this.progressOf(row.id),
        }));
    },

    // 推进入口判定：批次存在即可继续；closed 批次在这里回到进行中，未决行一字不动。
    // 写入侧仍各自走 requireOpenBatch——关批后晚到的结果不会因为「能继续」而被写回。
    openBatchForContinue(batchId) {
      const batch = batchRow(batchId);
      if (!batch) throw notFound('batch_not_found');
      if (batch.status !== 'open') run("UPDATE misc_search_batch SET status = 'open' WHERE id = ?", batchId);
      return { ...this.getBatch(batchId), sessionGeneration: batch.closedAt };
    },

    // 两个问题各自只有一个来源，互不冒充：
    //   canRestore＝G547 第 1／3 段「下次打开是否恢复」（restore-plan.js），
    //   canContinue＝「advance 现在还会不会对这张图发查询」——直接投影推进面用的同一权威
    //   planQuery，输入是该行快照指纹与 currentSha256Of 读到的当前内容；这里不另判状态。
    // 只剩 no_match／conflict 且内容未变时 canRestore 真、canContinue 假：要恢复给人判断，但不再发查询。
    progressOf(batchId) {
      const rows = decisionRows(batchId);
      const evaluated = rows.map((row) => {
        const currentSha256 = currentSha256Of(row);
        return { row, currentSha256, plan: planQuery({ image: row, currentSha256 }) };
      });
      return {
        counts: countsOf(rows),
        canContinue: evaluated.some(({ plan }) => plan.action === 'query'),
        canRestore: evaluated.some(({ row, currentSha256 }) => needsRestore(row, currentSha256)),
      };
    },

    // 恢复读面：只交 G547 第 1／3 段要保留的未决与未完任务（内容已变的 verified 不在其列，
    // failed(file_missing) 仅在文件已可读时保留）；计数与返回行同源，不另算一份。
    // scope 非空＝本次恢复会话已持有的范围（恢复首帧交出的图 id ∪ 本会话推进过的图 id）：
    // 续跑只在这个范围内回读，既不重放上一会话的已决行，也不丢掉本会话刚推进的结果。
    restorableBatch(batchId, scope = null) {
      const rootPath = batchRow(batchId).rootPath;
      const rows = this.listImages(batchId);
      const keep = scope === null ? null : new Set(scope);
      const images = rows.filter((image) => (keep === null
        ? needsRestore(image, currentSha256Of({ ...image, rootPath }))
        : keep.has(image.imageId)));
      return { images, counts: countsOf(images) };
    },

    // 关闭只删已决行、留未决行，所以关闭后到达的结果必须在写回前被拒绝，不能补写回已决。
    // 这是本模块唯一对外保留的「开放」判定（close 入口消费）。
    requireOpenBatch,

    listImages(batchId) {
      return all('SELECT * FROM misc_search_image WHERE batch_id = ? ORDER BY ordinal', batchId).map(toImageRow);
    },

    // 单图定位（缩略图读面唯一消费者）：批次与图 id 同时限定，不能跨批次取到别的行。
    findImage(batchId, imageId) {
      return toImageRow(one('SELECT * FROM misc_search_image WHERE batch_id = ? AND id = ?', batchId, imageId));
    },

    updateRelPath({ batchId, imageId, relPath, sessionGeneration = null }) {
      requireWritable(batchId, sessionGeneration);
      run('UPDATE misc_search_image SET rel_path = ?, updated_at = ? WHERE id = ?', relPath, clock(), imageId);
    },

    countByStatus(batchId) {
      return countsOf(this.listImages(batchId));
    },

    // 内容变了即作废旧结论：指纹与状态在同一个 UPDATE 里重置，不留下「新指纹＋旧结论」的中间态。
    resetForNewContent({ batchId, imageId, sha256, sessionGeneration = null }) {
      requireWritable(batchId, sessionGeneration);
      run(
        `UPDATE misc_search_image
            SET content_sha256 = ?, status = 'pending', verified_source_id = NULL,
                verified_artist_id = NULL, verified_artist_name = NULL, original_url = NULL,
                failure_reason = NULL, evidence = NULL, updated_at = ?
          WHERE id = ?`,
        sha256, clock(), imageId,
      );
    },

    saveVerified({ batchId, imageId, sourceId, artist, originalUrl, attempts, notQueried, sessionGeneration = null }) {
      requireWritable(batchId, sessionGeneration);
      run(
        `UPDATE misc_search_image
            SET status = 'verified', verified_source_id = ?, verified_artist_id = ?, verified_artist_name = ?,
                original_url = ?, failure_reason = NULL, evidence = ?, updated_at = ?
          WHERE id = ?`,
        sourceId, artist.id, artist.name, originalUrl, JSON.stringify({ attempts, notQueried }), clock(), imageId,
      );
    },

    saveUndecided({ batchId, imageId, status, attempts, notQueried, failureReason, sessionGeneration = null }) {
      requireWritable(batchId, sessionGeneration);
      run(
        `UPDATE misc_search_image
            SET status = ?, verified_source_id = NULL, verified_artist_id = NULL, verified_artist_name = NULL,
                original_url = NULL, failure_reason = ?, evidence = ?, updated_at = ?
          WHERE id = ?`,
        status, failureReason, JSON.stringify({ attempts, notQueried }), clock(), imageId,
      );
    },

    // 关闭批次：只删本批次里「已核实且已完成」的逐图结果——分组是由这些行派生的，
    // 行删掉分组自然不存在，不另存分组历史。未决行与批次本身保留。
    closeBatch(batchId) {
      return transaction(() => {
        const removed = Number(run("DELETE FROM misc_search_image WHERE batch_id = ? AND status = 'verified'", batchId).changes);
        const remaining = one('SELECT COUNT(*) AS n FROM misc_search_image WHERE batch_id = ?', batchId).n;
        if (remaining === 0) {
          run('DELETE FROM misc_search_batch WHERE id = ?', batchId);
          return { removed, remaining, batchKept: false };
        }
        const previous = one('SELECT closed_at AS closedAt FROM misc_search_batch WHERE id = ?', batchId).closedAt;
        const generation = Math.max(clock(), (previous ?? 0) + 1);
        run("UPDATE misc_search_batch SET status = 'closed', closed_at = ? WHERE id = ?", generation, batchId);
        return { removed, remaining, batchKept: true };
      });
    },
  };
}
