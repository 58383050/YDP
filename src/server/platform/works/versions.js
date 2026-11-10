// 作品—版本／图片页一对多模型（GM-086 seq 601；方案卷一 §2.1/§2.2(b)）。
// 版本记录含分辨率（resolution）与来源关联（source/source_pid/source_work_id）；
// 同页多版本行并存（602），不设表级 UNIQUE，唯一性由 admission 单写者保证。
// 页列：page_key（P＝p0…pN-1 源自 pages 响应 / Y·D 单图帖 NULL）＋page_basis
// ∈ {pages_response, pximg_p_url, md5_equal}（页标识 §2.2(b)）。
// 写入只经 admission/versions/metadata 三个同域文件（§2.2 生成与所有权）。


export function createVersions(db) {
  function listByWork(workId) {
    return db
      .prepare('SELECT * FROM work_version WHERE work_id = ? ORDER BY id')
      .all(workId);
  }

  function listBySource(source, sourcePid) {
    return db
      .prepare(
        `SELECT wv.* FROM work_version wv
          JOIN work_source ws ON ws.work_id = wv.work_id AND ws.source = wv.source AND ws.source_pid = wv.source_pid
         WHERE wv.source = ? AND wv.source_pid = ? ORDER BY wv.id`,
      )
      .all(source, sourcePid);
  }

  // 插入版本行（admission 事务内调用；withTransaction 嵌套由 db.js 统一处理）。
  function insertVersion({ workId, source, sourcePid, resolution, contentKey, sourceWorkId, pageKey, pageBasis, now }) {
    const result = db
      .prepare(
        `INSERT INTO work_version
           (work_id, source, source_pid, resolution, content_key, source_work_id, page_key, page_basis, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(workId, source, sourcePid, resolution ?? null, contentKey ?? null, sourceWorkId ?? null, pageKey ?? null, pageBasis ?? null, now);
    return result.lastInsertRowid;
  }

  // 601 (2)：删除或更新一版不影响另一版——提供按行读写面（无批量删除入口）。
  function getVersion(versionId) {
    return db.prepare('SELECT * FROM work_version WHERE id = ?').get(versionId);
  }

  return { listByWork, listBySource, insertVersion, getVersion };
}
