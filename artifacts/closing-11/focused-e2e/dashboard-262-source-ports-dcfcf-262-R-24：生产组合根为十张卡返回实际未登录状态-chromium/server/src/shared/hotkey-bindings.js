// seq 85：什么样的键位表可用——默认动作全集、键位记号与同作用域冲突的唯一判定。
// 界面（载入／保存）与服务端（写入校验／偏好包）共用，纯函数、无状态。
export const DEFAULT_BINDINGS = Object.freeze({
  'list.selectAll': 'Ctrl+A',
  'pageInput.prev': 'ArrowUp',
  'pageInput.next': 'ArrowDown',
  'pageInput.caretLeft': 'ArrowLeft',
  'pageInput.caretRight': 'ArrowRight',
  'pageInput.selectText': 'Ctrl+A',
  'pageInput.submit': 'Enter',
  // 预览项（M4 接面：PreviewDialog 窗口 keyup → keyIntent；箭头/Esc 可改，a/A/d/D 为固定别名）。
  'preview.prev': 'ArrowLeft',
  'preview.next': 'ArrowRight',
  'preview.close': 'Escape',
});

const BASE = /^(?:[A-Z0-9]|Arrow(?:Up|Down|Left|Right)|Enter|Escape|Space|Home|End|PageUp|PageDown|F(?:[1-9]|1[0-2]))$/;
const MODIFIER = /^(?:Ctrl|Alt|Shift)$/;

// 键位记号规范化：修饰键固定为 Ctrl → Alt → Shift 次序，主键须为大写字母、数字或登记的功能键；
// 非法记号返回 null。
export function normalizeToken(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('+');
  if (parts.some((p) => p === '')) return null;
  const base = parts.pop();
  if (!BASE.test(base)) return null;
  const mods = new Set();
  for (const part of parts) {
    if (!MODIFIER.test(part) || mods.has(part)) return null;
    mods.add(part);
  }
  const ordered = ['Ctrl', 'Alt', 'Shift'].filter((m) => mods.has(m));
  return [...ordered, base].join('+');
}

// 单个动作：键位合法且不与 bindings 里同作用域的其他动作重键。成功返回规范化后的键位。
function checkKey(action, key, bindings) {
  const token = normalizeToken(key);
  if (token === null) return { ok: false, conflict: 'invalid_key' };
  const scope = action.slice(0, action.indexOf('.'));
  for (const [other, value] of Object.entries(bindings)) {
    if (other === action || other.slice(0, other.indexOf('.')) !== scope) continue;
    if (normalizeToken(value) === token) return { ok: false, conflict: 'duplicate_key' };
  }
  return { ok: true, token };
}

// 整表判定：默认动作须全部给出、各自合法且作用域内不重键。成功返回规范化整表
// （只含默认动作；表内多余的键由写入方决定是否拒绝）。
export function checkBindings(table) {
  const bindings = {};
  for (const action of Object.keys(DEFAULT_BINDINGS)) {
    if (!(action in table)) return { ok: false, conflict: 'incomplete' };
    const check = checkKey(action, table[action], bindings);
    if (!check.ok) return { ok: false, conflict: check.conflict };
    bindings[action] = check.token;
  }
  return { ok: true, bindings };
}
