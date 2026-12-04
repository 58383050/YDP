// 439/443/446：成果页数值与时间格式的唯一实现（方案 §3.2-2：千分位/单位同行只经本文件）。
// 纯呈现层：不改底层整数/口径/汇总；无可信值不附伪数字（未知由调用方用 labels.RESULTS_UNKNOWN）。
const THOUSANDS = /\B(?=(\d{3})+(?!\d))/g;

// 443：已核实整数以英文逗号千分位（12345→12,345）；真实 0 → '0'；非有限数/空 → null。
export function formatCount(value) {
  if (value == null) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return String(Math.trunc(n)).replace(THOUSANDS, ',');
}

// 439：数值与单位同一行紧邻（「42 页」「12 个」）；无可信值 → null（调用方显示未知/待核实）。
export function formatWithUnit(value, unit) {
  const text = formatCount(value);
  return text == null ? null : `${text} ${unit}`;
}

// 446：绝对日期与时分 YYYY-MM-DD HH:mm（按本机可核实时区；不补造秒/相对时间）。
export function formatVerifiedAt(ts) {
  if (ts == null) return null;
  const n = Number(ts);
  if (!Number.isFinite(n)) return null;
  const d = new Date(n);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
