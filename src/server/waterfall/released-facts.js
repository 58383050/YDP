// 已发布／候选集合与作品来源事实的唯一读取投影。
// 问题＝把抓取域存储行投影成瀑布流可消费的 camelCase 事实（解包只在此处做一次）；
// 卡片仓储、来源日期、补回判据共用本面，各自不读对方实现、不复制投影。
// 移走本问题，卡片、日期、补回三处读面同时失效（共灭）。

import { createAvailability } from '../platform/works/availability.js';

export function createReleasedFacts({ db, gates, pLinkStateOf = () => null }) {
  const availabilityRepo = createAvailability(db);

  // 候选／已发布集合的统一接口投影（唯一解包点：抓取域存储行 → camelCase 接口键）。
  function crawlRowOf(row) {
    return { workId: row.work_id, artistId: row.artist_id, source: row.source };
  }

  // 问题：原先 released-facts 只有 listReleased()，单作品预览/定位/日期/补回与按画师范围读取被迫全库拉取 17 万+行再 .find()，
  // 单次同步阻塞事件循环达 18 秒；补充基于 idx_crawl_work_owner 的单作品 releasedOf 与批量 listReleasedByWorkIds 索引查询。
  const firstReleasedStmt = db.prepare(
    `SELECT round_id, work_id, artist_id, source, initial_site, released_at
     FROM crawl_work
     WHERE work_id = ? AND release_state IN ('released', 'partial_released')
     ORDER BY round_id, id
     LIMIT 1`,
  );

  function releasedRowOf(raw) {
    return {
      ...crawlRowOf(raw),
      roundId: raw.round_id,
      initialSite: raw.initial_site === 1 ? 1 : 0,
      firstReleasedAt: raw.released_at ?? null,
    };
  }

  function releasedOf(workId) {
    if (workId == null) return null;
    const raw = firstReleasedStmt.get(workId);
    return raw ? releasedRowOf(raw) : null;
  }

  function listReleasedByWorkIds(workIds) {
    const ids = [...new Set(workIds)].filter((id) => id != null);
    if (ids.length === 0) return [];
    const byWork = new Map();
    for (let offset = 0; offset < ids.length; offset += 500) {
      const chunk = ids.slice(offset, offset + 500);
      const marks = chunk.map(() => '?').join(', ');
      const rows = db.prepare(
        `SELECT id, round_id, work_id, artist_id, source, initial_site, released_at
         FROM crawl_work
         WHERE work_id IN (${marks}) AND release_state IN ('released', 'partial_released')
         ORDER BY round_id, id`,
      ).all(...chunk);
      for (const raw of rows) {
        if (byWork.has(raw.work_id)) continue;
        byWork.set(raw.work_id, { row: releasedRowOf(raw), rowId: raw.id });
      }
    }
    return [...byWork.values()]
      .sort((a, b) => a.row.roundId - b.row.roundId || a.rowId - b.rowId)
      .map((entry) => entry.row);
  }

  // 已合法发布集合（跨轮去重；只读，不复制「已发布」标志——§4）。
  // gates.releaseSet 出料＝crawl_work 存储行（下划线列），先去重键前投影成 camelCase，
  // 否则 row.workId 恒为 undefined、跨轮去重退化为「只留第一条」（消费方读的是 camel 键）。
  function listReleased(artistId) {
    const seen = new Set();
    const rows = [];
    // A single ordered read preserves the first release across rounds.
    for (const raw of gates.releaseSet(null, artistId)) {
      if (seen.has(raw.work_id)) continue;
      seen.add(raw.work_id);
      rows.push(releasedRowOf(raw));
    }
    return rows;
  }

  // work 的来源侧事实（016 之后含 posted_at；status 供展示来源有效性判定）。
  // 平台读面 listByWork 出料是 work_source 存储行（下划线列），解包只在此处做一次。
  // 486：争议 P 关联（work_attribution.p_link_state='disputed'）逐行按该行自己的 pid 判定——
  // 同一作品可有多条 P 行，一条争议不得连带另一条（F-03）。行仍保留（原作品与证据不删），
  // 但该行不再作为可信展示/取件来源（display-source 单一判定）。
  function sourcesOf(workId) {
    const rows = availabilityRepo.listByWork(workId);
    return rows.map((row) => ({
      // 946：状态机写侧要按行定位（唯一标识），读面只多带一个既有列，不复制状态事实。
      workSourceId: row.id,
      source: row.source,
      sourcePid: row.source_pid,
      ...(row.parent_id != null && { parentId: row.parent_id }),
      status: row.status,
      originUrl: row.origin_url,
      postedAt: row.posted_at,
      disputed: row.source === 'P' && pLinkStateOf(Number(row.source_pid)) === 'disputed',
    }));
  }

  return { crawlRowOf, listReleased, releasedOf, listReleasedByWorkIds, sourcesOf };
}
