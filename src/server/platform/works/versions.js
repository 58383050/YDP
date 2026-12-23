// 作品—版本／图片页一对多模型（GM-086 seq 601；方案卷一 §2.1/§2.2(b)）。
// 版本记录含分辨率（resolution）与来源关联（source/source_pid/source_work_id）；
// 同页多版本行并存（602），不设表级 UNIQUE，唯一性由 admission 单写者保证。
// 页列：page_key（P＝p0…pN-1 源自 pages 响应 / Y·D 单图帖 NULL）＋page_basis
// ∈ {pages_response, pximg_p_url, md5_equal}（页标识 §2.2(b)）。
// 写入只经 admission/versions/metadata 三个同域文件（§2.2 生成与所有权）。

// 每来源每页的最新版本行＝当前版本（602：同页多版本行并存，后者为当前）。
// 行集按 id 升序（listByWork 的唯一顺序）；读面与下载域共用本判定，不各写一套。
export function latestVersionRows(rows) {
  const latest = new Map();
  for (const row of rows) {
    latest.set(`${row.source}|${row.sourcePid}|${row.pageKey ?? ''}`, row);
  }
  return [...latest.values()];
}

// 版本行的读面投影：id ＋ 页键、分辨率、来源与内容键（列名只在本次映射出现）。
// 读面与准入的「对应页最新行」都先经本投影，判定只认 latestVersionRows 一处。
export function versionFacts(row) {
  return {
    id: row.id,
    pageKey: row.page_key,
    resolution: row.resolution,
    source: row.source,
    sourcePid: row.source_pid,
    contentKey: row.content_key,
  };
}

export function createVersions(db) {
  const versionsByWork = db.prepare('SELECT * FROM work_version WHERE work_id = ? ORDER BY id');
  function listByWork(workId) {
    return versionsByWork.all(workId);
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

  function resolveVersionRows(rawRows) {
    const rows = rawRows.map(versionFacts);
    const pending = rows.filter(row => row.pageKey == null && (row.source === 'Y' || row.source === 'D'));
    if (pending.length < 2) return rows;
    const posts = Map.groupBy(pending, row => `${row.source}-${row.sourcePid}`);
    const latest = [...posts.values()].map(history => history.at(-1));
    const different = new Set(latest.map(row => row.contentKey).filter(Boolean)).size > 1;
    if (different || posts.size > new Set(latest.map(row => row.source)).size) {
      for (const [key, history] of posts) {
        const hash = history.at(-1).contentKey;
        for (const row of history) row.pageKey = hash ? `hash-${hash}` : key;
      }
    }
    return rows;
  }

  // 该作品全部页事实行（含 row id）；页身份与本地文件选择分属不同问题，共用本投影。
  function versionRows(workId) {
    return resolveVersionRows(listByWork(workId));
  }

  // 批量按 workId 读取页事实行，复用同一 resolveVersionRows 唯一权威推导规则，避免 N+1 查询。
  function versionRowsByWorkIds(workIds) {
    const unique = [...new Set(workIds)];
    const grouped = new Map();
    const CHUNK = 500;
    for (let offset = 0; offset < unique.length; offset += CHUNK) {
      const slice = unique.slice(offset, offset + CHUNK);
      const marks = slice.map(() => '?').join(', ');
      const raw = db.prepare(`SELECT * FROM work_version WHERE work_id IN (${marks}) ORDER BY work_id, id`).all(...slice);
      for (const row of raw) {
        let bucket = grouped.get(row.work_id);
        if (!bucket) {
          bucket = [];
          grouped.set(row.work_id, bucket);
        }
        bucket.push(row);
      }
    }
    const result = new Map();
    for (const id of unique) {
      result.set(id, resolveVersionRows(grouped.get(id) ?? []));
    }
    return result;
  }

  // 下载请求开始时的版本快照：异步选源期间新版本准入不改变这次响应的身份。
  // 返回版本行 id；没有已登记版本时如实为 null。
  function versionIdBefore({ workId, source, sourcePid, pageKey }) {
    const page = pageKey == null || pageKey === '' ? null : String(pageKey);
    if (source == null || sourcePid == null) {
      const rows = versionRows(workId).filter((version) => (version.pageKey ?? null) === page);
      return rows.at(-1)?.id ?? null;
    }
    const row = latestVersionRows(versionRows(workId)).find(
      (version) =>
        version.source === String(source).toUpperCase() &&
        String(version.sourcePid) === String(sourcePid) &&
        (version.pageKey ?? null) === page,
    );
    return row?.id ?? null;
  }

  // 一次选源响应的实际尺寸是它自身携带的版本事实：把响应维度投影到已准入版本行，
  // 不借调用时点猜版本。异步响应晚于新版准入时，2000×900 只会命中 2000×900 行；
  // 响应仍回旧尺寸时则命中旧行，local_complete 不被无权冒用的新版跳过。
  function versionIdOfResponse({ workId, source, sourcePid, pageKey, width, height }) {
    const resolution = width == null || height == null ? null : `${Number(width)}x${Number(height)}`;
    if (resolution === null) return versionIdBefore({ workId, source, sourcePid, pageKey });
    const page = pageKey == null || pageKey === '' ? null : String(pageKey);
    return (
      versionRows(workId).find(
        (version) =>
          version.source === String(source).toUpperCase() &&
          String(version.sourcePid) === String(sourcePid) &&
          (version.pageKey ?? null) === page &&
          String(version.resolution ?? '') === resolution,
      )?.id ?? null
    );
  }

  // 扫描写入方的版本归属（首扫唯一事实）：文件名只给出来源站点/PID/页，回答不了
  // 「盘上这些字节属于哪版」。唯一可验证的证据是文件实际内容键与版本行内容键全等；
  // 缺键的版本行（P 站常态）无从验证，返回 null——不按文件名猜「当前版」。
  // 同键多行并存时取最新匹配行（同内容即同文件，取当前行不改变事实）。
  function versionIdOfContent({ source, sourcePid, pageKey, contentKey }) {
    if (contentKey == null) return null;
    const page = pageKey == null || pageKey === '' ? null : String(pageKey);
    const wantedKey = String(contentKey).toLowerCase();
    let matched = null;
    for (const row of db
      .prepare('SELECT * FROM work_version WHERE source = ? AND source_pid = ? ORDER BY id')
      .all(String(source).toUpperCase(), String(sourcePid))) {
      if ((row.page_key ?? null) !== page) continue;
      if (row.content_key == null) continue;
      if (String(row.content_key).toLowerCase() !== wantedKey) continue;
      matched = row.id;
    }
    return matched;
  }

  // 601 (2)：删除或更新一版不影响另一版——提供按行读写面（无批量删除入口）。
  function getVersion(versionId) {
    return db.prepare('SELECT * FROM work_version WHERE id = ?').get(versionId);
  }

  function pixivWorksOf(uid) {
    const rows = db.prepare("SELECT DISTINCT source_pid FROM work_version WHERE source='P' AND source_work_id=?");
    return new Set(rows.all(uid).map(row => row.source_pid));
  }

  return {
    listByWork, listBySource, insertVersion, getVersion, pixivWorksOf,
    versionRows, versionRowsByWorkIds, versionIdOfResponse, versionIdBefore, versionIdOfContent,
  };
}
