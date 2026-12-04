// 脱敏诊断包导出（seq 828 主落点 LD、1078 跟随 828 不单独实现、1104 服务半区；seq 31；方案 §8.7）。
// 内容＝30 天保留窗内的真实后台日志全文（含请求诊断与错误信息）＋相关任务状态；凭据经
// journal.redact（唯一凭据脱敏实现，826）再过一遍；本机绝对路径只在导出包里遮蔽（库内日志
// 保留真实错误信息）；导出动作本身落审计记录。唯一触发面＝用户点击后的 POST /api/logs/export，
// 不自动生成、不上传。taskStatusOf＝组合根注入的只读任务状态读面。

// 敏感路径（含用户名与目录结构）：盘符路径、UNC 路径、类 Unix 主目录与系统目录。
// 匹配到引号或行尾为止——路径可含空格，宁可多遮不漏。URL 路径不受影响。
const LOCAL_PATHS = [
  /(?<![A-Za-z])[A-Za-z]:[\\/][^\r\n"'<>|]*/g,
  /\\\\[^\\/\s"'<>|]+\\[^\r\n"'<>|]*/g,
  /(?<![\w.-])\/(?:home|Users|root|tmp|var|etc|opt|mnt|media|srv|private)\/[^\r\n"'<>|]*/g,
];

function withoutPaths(value) {
  if (typeof value === 'string') return LOCAL_PATHS.reduce((text, re) => text.replace(re, '[path]'), value);
  if (Array.isArray(value)) return value.map(withoutPaths);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withoutPaths(item)]));
}

export function createDiagnostics({ journal, query, clock, taskStatusOf }) {
  const scrub = (value) => withoutPaths(journal.redact(value));
  return {
    exportPackage() {
      // 825/E3：读之前先按保留窗口径清理（复用 journal.purge 唯一清理实现，无定时器）——
      // 首次导出即不含超 30 天旧行；再取 30 天窗全量（query 不传 limit；同一窗口径）。
      journal.purge({ now: clock() });
      const entries = query.search({}).map(scrub);
      const taskStatus = scrub(taskStatusOf());
      const auditId = journal.append({
        category: 'ui',
        level: 'info',
        message: '诊断包导出',
        detail: { count: entries.length },
      });
      return { exportedAt: clock(), entries, taskStatus, auditId };
    },
  };
}
