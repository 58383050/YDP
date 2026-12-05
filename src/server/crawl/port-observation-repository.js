// B04 M3 端口观测读面（215—247、239：端口观测事实，只追加不改写）。
// 按功能边界从 repository.js 拆出（20 KB 机检：repository.js 拆前 20255 B 超限）；
// 调用面不变：仍经 createCrawlRepository 组合出的 repository.<method> 消费。
// 221/PT10：观测记录只追加，不追溯补造未采集事件；222/234 的 429→恢复、236 的切换
// L0—L3 均由追加行序列承载。
export function createPortObservationRepository({ db, one, all, run }) {
  // port_observation 行读取形态：detail_json 解析为 detail（列表/详情消费同一形状）。
  function decodePortRow(row) {
    return { ...row, detail: row.detail_json == null ? null : JSON.parse(row.detail_json) };
  }

  return {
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
      if (detail != null) { fields.push('detail_json = ?'); args.push(JSON.stringify(detail)); }
      args.push(id);
      run(`UPDATE port_observation SET ${fields.join(', ')} WHERE id = ? AND outcome = 'pending'`, ...args);
      return this.getPortObservation(id);
    },
    getPortObservation(id) {
      return one('SELECT * FROM port_observation WHERE id = ?', id) ?? null;
    },
    // 221/233 展开详情事件列表（可选按 outcome 类别筛选；倒序由聚合层排）。
    listPortObservations({ port = null, since = 0, until = Number.MAX_SAFE_INTEGER, outcome = null, limit = 20 }) {
      const conds = ['ts >= ?', 'ts <= ?'];
      const args = [since, until];
      if (port != null) { conds.push('port = ?'); args.push(port); }
      if (outcome != null) { conds.push('outcome = ?'); args.push(outcome); }
      const tail = limit == null ? '' : ' LIMIT ?';
      if (limit != null) args.push(limit);
      return all(
        `SELECT * FROM port_observation WHERE ${conds.join(' AND ')} ORDER BY ts DESC, id DESC${tail}`,
        ...args,
      ).map(decodePortRow);
    },
    // 219/235：每口最近一条观测（本运行前历史只取这一行——过期标识、最后更新时间与
    // 「最后已知节点（数据已过期）」都建立在它之上；每口至多一行，规模有界）。
    latestObservationPerPort() {
      const rows = all(
        `SELECT o.* FROM port_observation o
          WHERE o.id = (SELECT MAX(p.id) FROM port_observation p WHERE p.port = o.port)
          ORDER BY o.port`,
      ).map(decodePortRow);
      return new Map(rows.map((r) => [r.port, r]));
    },
    // 235：历史展示取最后已知名称。239：资格只认本运行最近一次出口检查，缺失显式撤销旧事实。
    latestNodeRefPerPort(since = null) {
      const selection = since == null ? 'p.node_ref IS NOT NULL' : "p.kind = 'exit-check' AND p.ts >= ?";
      const rows = all(
        `SELECT o.port, o.node_ref FROM port_observation o
          WHERE o.node_ref IS NOT NULL
            AND o.id = (SELECT MAX(p.id) FROM port_observation p
                        WHERE p.port = o.port AND ${selection})
          ORDER BY o.port`,
        ...(since == null ? [] : [since]),
      );
      return new Map(rows.map((r) => [r.port, r.node_ref]));
    },
    // 239 端口视图：仅当最后一次出口检查验证通过，展示其出口与时间。
    latestVerifiedExitPerPort() {
      const rows = all(
        `SELECT o.port, o.exit_ip, o.ts FROM port_observation o
          WHERE o.kind = 'exit-check' AND o.verified = 1 AND o.exit_ip IS NOT NULL
            AND o.id = (SELECT MAX(id) FROM port_observation p
                        WHERE p.port = o.port AND p.kind = 'exit-check')
          ORDER BY o.port`,
      );
      return rows;
    },
    // 239 冲突证据读面：verified=0 且带冲突标记的行（展示「同 IP 已被他口占用」证据）。
    latestConflictPerPort() {
      return all(
        `SELECT o.port, o.exit_ip, o.ts, o.detail_json FROM port_observation o
          WHERE o.verified = 0 AND o.exit_ip IS NOT NULL
            AND o.id = (SELECT MAX(id) FROM port_observation p
                        WHERE p.port = o.port AND p.verified = 0 AND p.exit_ip IS NOT NULL
                          AND json_extract(p.detail_json, '$.conflictWith') IS NOT NULL)
          ORDER BY o.port`,
      ).map(decodePortRow);
    },
  };
}
