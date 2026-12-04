// 后台日志写入与保留（seq 825/826 主落点 LJ、630/1104 同源载体；方案 §8.7、§11 P6）。
// 011 的 log_entry 唯一写者（§3.2-1）；跨域只读走 logs/query.js。
// - 825 保留 30 天：写入时惰性清理（删 ts 超 30 天行）＋进程启动清理一次（组合根调用
//   purge 一次）；无定时器（P6——本文件无任何 timer 注册）。清理只及 log_entry，
//   不触长期管理记录（platform/fact-journal.js 保持独立，P3）。
// - 826 脱敏：密码/Cookie/令牌/代理认证等敏感凭据写入前过滤；redact 是全工程唯一脱敏
//   实现（diagnostics 导出前复用本实现，无第二套）。
// - 日志须有足够具体的错误与任务信息（826-1）：message + detail_json 两列承载，
//   非敏感部分逐字保留。
const DAY_MS = 24 * 60 * 60 * 1000;
// 825 保留窗口径唯一定义处：query/diagnostics 引用本常量，不复制数值（第 5 项单一表示）。
export const RETENTION_MS = 30 * DAY_MS;

// 敏感键名（detail 对象键过滤）；敏感文本模式（message/字符串值 scrub）。
const SENSITIVE_KEY = /(password|passwd|secret|token|cookie|authorization|auth|credential|proxy[-_]?auth|api[-_]?key)/i;
// 顺序敏感：认证头整行遮蔽先于键值短形态，避免只遮 scheme 残留凭据；Cookie 值段整体
// 遮蔽（认引号串与分号分隔项），不吞同行后续头。
const SENSITIVE_PATTERNS = [
  // Bearer 认证（scheme+令牌两段一并遮蔽）；兜底非 Authorization: 键名文本里的令牌。
  [/bearer\s+\S+/gi, 'bearer [redacted]'],
  // 认证头到行尾整体遮蔽：Authorization / Proxy-Authorization / WWW-Authenticate 及
  // proxy_auth 缩写形态（值是单行、其后无需要保留的非敏感内容）。合并原「scheme+凭据」长式
  // 与「残余单值」短式为一条——多参数 Digest 不再只遮首个 token 残留 nonce/response（826/O1）。
  [/((?:proxy[-_]?|www[-_]?)?authorization|proxy[-_]?auth|www[-_]?authenticate)\s*[:=][^\r\n]*/gi, '$1: [redacted]'],
  // Cookie/Set-Cookie：整个值段（引号串内空格/分号与全部分号分隔项）一并遮蔽；值 token＝
  // 引号串或非空白非分号的重复，分号项同理，不吞同行后续头（826/E1、O1）。
  [/(cookie|set-cookie)\s*[:=]\s*(?:"[^"]*"|[^\s;])+(?:\s*;\s*(?:"[^"]*"|[^\s;])+)*/gi, '$1: [redacted]'],
  // password=/token=/api_key= 等键值形态；值 token＝引号串（含空格）或非空白非分号逗号串，
  // 引号串在前（先长后短），带空格的引号密码后半段不残留（826/R2-B1）；不新增模式条数。
  [/(password|passwd|secret|token|api[-_]?key|access[-_]?token)\s*[:=]\s*(?:"[^"]*"|[^\s;,]+)/gi, '$1: [redacted]'],
  // URL 内嵌凭据（含代理认证 user:pass@host 形态）
  [/\b(https?:\/\/)[^\s/@]+:[^\s/@]+@/gi, '$1[redacted]@'],
];

function redactText(text) {
  let out = text;
  for (const [re, replacement] of SENSITIVE_PATTERNS) out = out.replace(re, replacement);
  return out;
}

// 唯一脱敏实现（826）：深度遍历 detail 结构——对象键命中敏感名 → 值整体替换；
// 所有字符串经文本模式 scrub。返回脱敏后的 detail（不改动入参）。
export function redact(value) {
  if (value == null) return value;
  if (typeof value === 'string') return redactText(value);
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.map((item) => redact(item));
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = SENSITIVE_KEY.test(k) ? '[redacted]' : redact(v);
    }
    return out;
  }
  return String(value);
}

export function createJournal({ db, clock }) {
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  return {
    // 唯一写入口：脱敏后落 log_entry；写入即惰性清理（825）。返回行 id。
    append({ category, level, message, detail }) {
      const now = clock();
      const info = run(
        'INSERT INTO log_entry (ts, category, level, message, detail_json) VALUES (?, ?, ?, ?, ?)',
        now,
        category,
        level,
        redactText(String(message)),
        detail == null ? null : JSON.stringify(redact(detail)),
      );
      this.purge({ now });
      return Number(info.lastInsertRowid);
    },

    // 825：删 ts 超 30 天行。写入时惰性调用＋进程启动清理一次＋导出/查询前按窗口清理
    // （825/E3：读面同窗）。无定时器。
    purge({ now }) {
      run('DELETE FROM log_entry WHERE ts < ?', now - RETENTION_MS);
    },

    // 脱敏唯一实现出口（diagnostics 导出复用；无第二套脱敏）。
    redact,
  };
}
