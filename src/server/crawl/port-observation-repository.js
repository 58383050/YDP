// 端口观测与同条记录所附的已证窗口。保留原始事件、来源和请求结论。
// 按功能边界从 repository.js 拆出（20 KB 机检：repository.js 拆前 20255 B 超限）；
// 调用面不变：仍经 createCrawlRepository 组合出的 repository.<method> 消费。
// 221/PT10：观测记录只追加，不追溯补造未采集事件；222/234 的 429→恢复、236 的切换
// L0—L3 均由追加行序列承载。
export function createPortObservationRepository({ db, one, all, run }) {
  // port_observation 行读取形态：detail_json 解析为 detail（列表/详情消费同一形状）。
  function decodePortRow(row) {
    return { ...row, detail: row.detail_json == null ? null : JSON.parse(row.detail_json) };
  }

  // 先按口取最后写入的行号，再按主键回表。入选条件与取最新后才能判断的有效性分开。
  function latestIds(where = '') {
    return `SELECT MAX(id) FROM port_observation ${where} GROUP BY port`;
  }

  function observationBoundary() {
    return one('SELECT coalesce(max(id), 0) AS boundary FROM port_observation').boundary;
  }

  return {
    observationBoundary,
    interruptPendingRequests(boundary = observationBoundary()) {
      const pending = all("SELECT id FROM port_observation WHERE id <= ? AND kind = 'request' AND outcome = 'pending'", boundary);
      if (!pending.length) return 0;
      return run(`UPDATE port_observation SET outcome = 'network_error',
        detail_json = json_set(coalesce(detail_json, '{}'), '$.error', 'interrupted_by_restart')
        WHERE id IN (SELECT value FROM json_each(?)) AND outcome = 'pending'`,
        JSON.stringify(pending.map(row => row.id))).changes;
    },
    appendPortObservation({ port, ts, kind, outcome, status = null, nodeRef = null, exitIp = null, verified = 0, detail = null }) {
      const info = run(
        `INSERT INTO port_observation (port, ts, kind, outcome, status, node_ref, exit_ip, verified, detail_json)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        port, ts, kind, outcome, status, nodeRef, exitIp, verified ? 1 : 0,
        detail == null ? null : JSON.stringify(detail),
      );
      return Number(info.lastInsertRowid);
    },
    // 236 L1→L2/L3：切换后首个真实请求从待判定翻转为最终结果（同一观测的完成步）。
    completePortObservation(id, { outcome, status = null, detail = null }) {
      const fields = ['outcome = ?', 'status = ?'];
      const args = [outcome, status];
      if (detail != null) {
        fields.push(`detail_json = json_patch(?, json_object('windowCheckpoint',
          json_extract(detail_json, '$.windowCheckpoint')))`);
        args.push(JSON.stringify(detail));
      }
      args.push(id);
      return one(`UPDATE port_observation SET ${fields.join(', ')} WHERE id = ? AND outcome = 'pending'
        RETURNING *`, ...args) ?? this.getPortObservation(id);
    },
    getPortObservation(id) {
      return one('SELECT * FROM port_observation WHERE id = ?', id) ?? null;
    },
    savePortWindowCheckpoint(collectionId, rowId, window) {
      const result = run(`UPDATE port_observation SET detail_json = json_set(detail_json, '$.windowCheckpoint', json(?))
        WHERE id = ? AND json_extract(detail_json, '$.collectionId') = ?`, JSON.stringify(window), rowId, collectionId);
      if (result.changes !== 1) throw new Error('port_window_observation_missing');
    },
    // 221/233 展开详情事件列表（可选按 outcome 类别筛选；倒序由聚合层排）。
    listPortObservations({ port = null, since = 0, until = Number.MAX_SAFE_INTEGER, outcome = null,
      collectionId = null, limit = 20 }) {
      const conds = ['ts >= ?', 'ts <= ?'];
      const args = [since, until];
      if (port != null) { conds.push('port = ?'); args.push(port); }
      if (outcome != null) { conds.push('outcome = ?'); args.push(outcome); }
      if (collectionId != null) {
        conds.push("json_extract(detail_json, '$.collectionId') = ?");
        args.push(collectionId);
      }
      const tail = limit == null ? '' : ' LIMIT ?';
      if (limit != null) args.push(limit);
      return all(
        `SELECT * FROM port_observation WHERE ${conds.join(' AND ')} ORDER BY ts DESC, id DESC${tail}`,
        ...args,
      ).map(decodePortRow);
    },
    // Summarize the source boundaries without loading the historic event bodies.
    portObservationCollections(boundary = observationBoundary()) {
      return all(`SELECT port, json_extract(detail_json, '$.collectionId') AS collectionId,
                         MIN(ts) AS firstAt, MAX(CASE WHEN outcome != 'pending' THEN ts END) AS observedAt,
                         MAX(json_extract(detail_json, '$.windowCheckpoint')) AS savedWindow
                  FROM port_observation
                  WHERE id <= ? AND json_type(detail_json, '$.collectionId') = 'text'
                  GROUP BY port, collectionId
                  HAVING observedAt IS NOT NULL OR savedWindow IS NOT NULL
                  ORDER BY MAX(id) DESC`, boundary).map(({ savedWindow, ...collection }) => ({
        ...collection, checkpoint: savedWindow == null ? null : JSON.parse(savedWindow),
      }));
    },
    // 219/235：每口最近一条观测（本运行前历史只取这一行——过期标识、最后更新时间与
    // 「最后已知节点（数据已过期）」都建立在它之上；每口至多一行，规模有界）。
    latestObservationPerPort(boundary = observationBoundary()) {
      const rows = all(
        `SELECT o.* FROM port_observation o
          WHERE o.id IN (${latestIds('WHERE id <= ?')})
          ORDER BY o.port`,
        boundary,
      ).map(decodePortRow);
      return new Map(rows.map((r) => [r.port, r]));
    },
    // 235：历史展示取最后已知名称。239：资格只认本运行最近一次出口检查，缺失显式撤销旧事实。
    latestNodeRefPerPort({ since, collectionId, boundary } = {}) {
      const selection = since == null ? 'WHERE node_ref IS NOT NULL AND id <= ?' : `WHERE kind = 'exit-check' AND ts >= ?
        AND json_extract(detail_json, '$.collectionId') = ?`;
      const rows = all(
        `SELECT o.port, o.node_ref FROM port_observation o
          WHERE o.node_ref IS NOT NULL
            AND o.id IN (${latestIds(selection)})
          ORDER BY o.port`,
        ...(since == null ? [boundary ?? observationBoundary()] : [since, collectionId]),
      );
      return new Map(rows.map((r) => [r.port, r.node_ref]));
    },
    // 239 端口视图：仅当最后一次出口检查验证通过，展示其出口与时间。
    latestVerifiedExitPerPort(collectionId = null) {
      const selection = `WHERE kind = 'exit-check'
        AND (? IS NULL OR json_extract(detail_json, '$.collectionId') = ?)`;
      const rows = all(
        `SELECT o.port, o.exit_ip, o.ts FROM port_observation o
          WHERE o.verified = 1 AND o.exit_ip IS NOT NULL
            AND o.id IN (${latestIds(selection)})
          ORDER BY o.port`, collectionId, collectionId,
      );
      return rows;
    },
    // 239 冲突证据读面：verified=0 且带冲突标记的行（展示「同 IP 已被他口占用」证据）。
    latestConflictPerPort(collectionId = null) {
      const selection = `WHERE verified = 0 AND exit_ip IS NOT NULL
        AND (? IS NULL OR json_extract(detail_json, '$.collectionId') = ?)
        AND json_extract(detail_json, '$.conflictWith') IS NOT NULL`;
      return all(
        `SELECT o.port, o.exit_ip, o.ts, o.detail_json FROM port_observation o
          WHERE o.id IN (${latestIds(selection)})
          ORDER BY o.port`, collectionId, collectionId,
      ).map(decodePortRow);
    },
  };
}
