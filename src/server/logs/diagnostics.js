// 脱敏诊断包导出（seq 828 主落点 LD、1078 跟随 828 不单独实现、1104 服务半区；方案 §8.7）。
// 导出＝30 天保留窗内的真实后台日志全文（828-1：保留真实后台日志、错误信息和必要审核
// 证据），导出前经 journal.redact（唯一脱敏实现，826）再过一遍；导出动作本身落审计
// 记录（828「必要审核证据」）。导出门控（G-CAND-36=A → seq 31）的最终验收证据所在批
// B08（跨批三列登记，见 fill.json），本文件只提供导出本体。
export function createDiagnostics({ journal, query, clock }) {
  return {
    exportPackage() {
      // 825/E3：读之前先按保留窗口径清理（复用 journal.purge 唯一清理实现，无定时器）——
      // 首次导出即不含超 30 天旧行；再取 30 天窗全量（query 不传 limit；同一窗口径）；
      // 最后经唯一脱敏实现过一遍（828 脱敏诊断包）。
      journal.purge({ now: clock() });
      const entries = query.search({}).map((row) => journal.redact(row));
      const auditId = journal.append({
        category: 'ui',
        level: 'info',
        message: '诊断包导出',
        detail: { count: entries.length },
      });
      return { exportedAt: clock(), entries, auditId };
    },
  };
}
