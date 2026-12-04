// 日志可搜索查询（seq 827 服务端半区 LQ；方案 §8.7）。
// log_entry 只读面（唯一写者＝journal.js）；827 软件内可搜索查看入口的唯一取数函数。
// 搜索 q 对 message 与 detail_json 做 LIKE 包含（转义通配符）；category 精确过滤；
// 按 ts 倒序返回。limit 供查看面限量（默认 200）；不传 limit 即窗口内全量（828 导出取
// 30 天保留窗全量）。保留窗口径＝journal.js 唯一常量（825/E3：查询与导出同窗，不复制数值）。
import { RETENTION_MS } from './journal.js';

export function createLogQuery({ db, clock = () => Date.now() }) {
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  return {
    search({ q, category, limit } = {}) {
      const where = ['ts >= ?']; // 825：查询只见保留窗内行（导出同一窗口径）
      const args = [clock() - RETENTION_MS];
      if (category) {
        where.push('category = ?');
        args.push(category);
      }
      if (q) {
        const escaped = String(q).replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
        where.push("(message LIKE ? ESCAPE '\\' OR detail_json LIKE ? ESCAPE '\\')");
        args.push(`%${escaped}%`, `%${escaped}%`);
      }
      const sql =
        `SELECT * FROM log_entry${where.length ? ` WHERE ${where.join(' AND ')}` : ''}` +
        ' ORDER BY ts DESC, id DESC' +
        (limit ? ` LIMIT ${Number(limit)}` : '');
      return all(sql, ...args).map((row) => ({
        ...row,
        detail: row.detail_json == null ? null : JSON.parse(row.detail_json),
      }));
    },
  };
}
