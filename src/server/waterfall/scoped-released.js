// 按画师范围收集已发布候选行（含明确归属、社团参与与合作标签候选），
// 避免无参 listReleased() 全库扫描 17 万+已发布作品阻塞事件循环。
export function createScopedReleasedCollector({
  db,
  listReleased,
  listReleasedByWorkIds,
  societyWorksOfArtist = () => [],
}) {
  return function collectScopedReleasedRows(artistIds) {
    const uniqueArtistIds = [...new Set(artistIds)].filter((id) => id != null);
    if (uniqueArtistIds.length === 0) return [];
    const byWork = new Map();
    for (const id of uniqueArtistIds) {
      for (const row of listReleased(id)) {
        if (!byWork.has(row.workId)) byWork.set(row.workId, row);
      }
    }
    if (typeof listReleasedByWorkIds !== 'function') return [...byWork.values()];

    const extraWorkIds = new Set();
    const marks = uniqueArtistIds.map(() => '?').join(', ');

    // 1) 明确归属（work_attribution.main_artist_id）与参与/社团关系（work_participant + societyWorksOfArtist）
    const pids = new Set();
    const yids = new Set();
    for (const id of uniqueArtistIds) {
      for (const pid of societyWorksOfArtist(id)) {
        if (pid != null) pids.add(String(pid));
      }
    }
    try {
      for (const row of db.prepare(
        `SELECT pid, yid FROM work_attribution WHERE main_artist_id IN (${marks})`,
      ).all(...uniqueArtistIds)) {
        if (row.pid != null) pids.add(String(row.pid));
        if (row.yid != null) yids.add(String(row.yid));
      }
      for (const row of db.prepare(
        `SELECT wp.pid, wa.yid
         FROM work_participant wp
         LEFT JOIN work_attribution wa ON wa.pid = wp.pid
         WHERE wp.artist_id IN (${marks})`,
      ).all(...uniqueArtistIds)) {
        if (row.pid != null) pids.add(String(row.pid));
        if (row.yid != null) yids.add(String(row.yid));
      }
    } catch { /* 精简单元测试库可能不含归属表 */ }

    const resolveSourcePids = (source, idSet) => {
      const list = [...idSet];
      for (let offset = 0; offset < list.length; offset += 500) {
        const chunk = list.slice(offset, offset + 500);
        const ph = chunk.map(() => '?').join(', ');
        for (const row of db.prepare(
          `SELECT work_id FROM work_source WHERE source = ? AND source_pid IN (${ph})`,
        ).all(source, ...chunk)) {
          if (!byWork.has(row.work_id)) extraWorkIds.add(row.work_id);
        }
      }
    };
    if (pids.size > 0) resolveSourcePids('P', pids);
    if (yids.size > 0) resolveSourcePids('Y', yids);

    // 2) 合作标签候选（命中 idx_work_meta_coop_tags 部分索引，仅检查约 1.5% 的合作标签行）
    const tagTerms = new Set();
    try {
      for (const row of db.prepare(
        `SELECT display_name, binding_evidence FROM account WHERE artist_id IN (${marks}) AND status <> 'archived'`,
      ).all(...uniqueArtistIds)) {
        if (row.display_name) tagTerms.add(row.display_name);
        if (row.binding_evidence) {
          try {
            const ev = JSON.parse(row.binding_evidence);
            if (Array.isArray(ev)) {
              for (const item of ev) {
                if (item?.kind === 'catalog_tag' && item.tag) tagTerms.add(item.tag);
              }
            }
          } catch { /* ignore malformed evidence */ }
        }
      }
      for (const row of db.prepare(
        `SELECT name FROM artist_name WHERE artist_id IN (${marks}) AND is_falsified = 0`,
      ).all(...uniqueArtistIds)) {
        if (row.name) tagTerms.add(row.name);
      }
      for (const row of db.prepare(
        `SELECT rel_path FROM artist_folder WHERE artist_id IN (${marks})`,
      ).all(...uniqueArtistIds)) {
        if (row.rel_path) tagTerms.add(row.rel_path);
      }
    } catch { /* 精简单元测试库可能不含身份表 */ }

    const terms = [...tagTerms];
    if (terms.length > 0) {
      for (let offset = 0; offset < terms.length; offset += 200) {
        const chunk = terms.slice(offset, offset + 200);
        const matchClause = chunk.map(() => 'instr(tags_json, json_quote(?)) > 0').join(' OR ');
        for (const row of db.prepare(
          `SELECT work_id FROM work_meta
           WHERE (instr(tags_json, '"circle"') > 0
              OR (instr(tags_json, '"artist"') > 0 AND instr(substr(tags_json, instr(tags_json, '"artist"') + 8), '"artist"') > 0))
             AND (${matchClause})`,
        ).all(...chunk)) {
          if (!byWork.has(row.work_id)) extraWorkIds.add(row.work_id);
        }
      }
    }

    if (extraWorkIds.size > 0) {
      for (const row of listReleasedByWorkIds(extraWorkIds)) {
        if (!byWork.has(row.workId)) byWork.set(row.workId, row);
      }
    }
    return [...byWork.values()].sort((a, b) => a.roundId - b.roundId || a.workId - b.workId);
  };
}
