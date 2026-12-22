// Single authoritative redaction and sanitization helpers for performance diagnostics
// (shared by both the main thread and the stall watchdog worker).

const SENSITIVE_KEY = /(password|passwd|secret|token|cookie|set[-_]?cookie|authorization|credential|proxy[-_]?auth|api[-_]?key|session|phpsessid|private[-_]?key|passphrase)/i;
const SENSITIVE_TEXT = /((?:bearer|basic)\s+|(?:token|cookie|password|passwd|secret|api[-_]?key|authorization|phpsessid|session)\s*[=:]\s*)([^\s,;'"&]+)/gi;
const URL_CREDENTIALS = /(\bhttps?:\/\/)([^/\s@]+)@/gi;
const QUERY_SECRET = /([?&](?:token|key|api[-_]?key|secret|password|passwd|cookie|auth|authorization|session|phpsessid)=)([^&#\s]+)/gi;
const MAX_STRING_LEN = 4096;
const MAX_ARRAY_LEN = 64;
const MAX_KEYS = 48;

export function redactString(text) {
  let out = String(text)
    .replace(URL_CREDENTIALS, '$1[redacted]@')
    .replace(QUERY_SECRET, '$1[redacted]')
    .replace(SENSITIVE_TEXT, '$1[redacted]');
  if (out.length > MAX_STRING_LEN) out = `${out.slice(0, MAX_STRING_LEN)}...[truncated]`;
  return out;
}

export function sanitizeLocation(raw) {
  if (!raw) return '';
  const text = String(raw).split(/[?#]/, 1)[0];
  return redactString(text);
}

function sanitizeValue(value, depth, maxDepth, seen) {
  if (value == null) return value;
  const type = typeof value;
  if (type === 'string') return redactString(value);
  if (type === 'number') return Number.isFinite(value) ? value : null;
  if (type === 'boolean') return value;
  if (type === 'bigint') return String(value);
  if (type === 'function' || type === 'symbol') return undefined;
  if (depth >= maxDepth) return '[max-depth]';
  if (seen.has(value)) return '[circular]';
  seen.add(value);
  try {
    if (value instanceof Error) {
      return {
        name: redactString(value.name || 'Error'),
        message: redactString(value.message || ''),
      };
    }
    if (value instanceof Date) return value.toISOString();
    if (Array.isArray(value)) {
      const limit = Math.min(value.length, MAX_ARRAY_LEN);
      const out = [];
      for (let i = 0; i < limit; i += 1) {
        const next = sanitizeValue(value[i], depth + 1, maxDepth, seen);
        out.push(next === undefined ? null : next);
      }
      if (value.length > limit) out.push(`[+${value.length - limit} more]`);
      return out;
    }
    const out = {};
    let count = 0;
    for (const [key, item] of Object.entries(value)) {
      if (count >= MAX_KEYS) {
        out._truncatedKeys = true;
        break;
      }
      if (SENSITIVE_KEY.test(key)) {
        out[key] = '[redacted]';
        count += 1;
        continue;
      }
      const next = sanitizeValue(item, depth + 1, maxDepth, seen);
      if (next !== undefined) {
        out[key] = next;
        count += 1;
      }
    }
    return out;
  } finally {
    seen.delete(value);
  }
}

export function safeDetail(value, maxDepth = 6) {
  try {
    return sanitizeValue(value ?? null, 0, maxDepth, new WeakSet());
  } catch {
    return { error: 'detail_not_serializable' };
  }
}
