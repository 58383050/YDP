// B05 M3 快捷键唯一实现（seq 85；方案 §5.5）。
// current＝当前有效绑定，本模块唯一持有：DEFAULT_BINDINGS 是默认事实、current 是生效事实；
// 载入/保存成功都整体替换 current，resolveKey 解析时读 current。组件只经 resolveKey 消费，
// 不持绑定副本；持久键沿用既有 ui-prefs 白名单 waterfall_hotkeys，不新增端点。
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

// Shift/Ctrl+点击是固定鼠标语义（事件产生点在 ArtistRow），不参与改键，故不放进可编辑绑定表。
export const FIXED_MOUSE_BINDINGS = Object.freeze({ range: 'Shift+Click', toggle: 'Ctrl+Click' });

const BASE = /^(?:[A-Z0-9]|Arrow(?:Up|Down|Left|Right)|Enter|Escape|Space|Home|End|PageUp|PageDown|F(?:[1-9]|1[0-2]))$/;
const MODIFIER = /^(?:Ctrl|Alt|Shift)$/;

// 键位记号规范化：修饰键固定为 Ctrl → Alt → Shift 次序，单字母转大写；非法记号返回 null。
function normalizeToken(token) {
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

// 事件 → 键位记号（与 normalizeToken 同口径；纯修饰键按下不产出记号）。
export function tokenOf(event) {
  const base = event.key === ' ' ? 'Space' : event.key;
  if (base === 'Control' || base === 'Alt' || base === 'Shift' || base === 'Meta') return null;
  const mods = [];
  if (event.ctrlKey) mods.push('Ctrl');
  if (event.altKey) mods.push('Alt');
  if (event.shiftKey) mods.push('Shift');
  const normalizedBase = base.length === 1 ? base.toUpperCase() : base;
  return [...mods, normalizedBase].join('+');
}

let current = { ...DEFAULT_BINDINGS };

// 唯一读取口（SettingsDialog 展示当前生效键位；返回副本，外部不得直改模块状态）。
export function getBindings() {
  return { ...current };
}

// 冲突校验：键位合法且不与同作用域其他动作重键。current 形参＝本模块 current（默认表不参与
// 比较目标集）。成功返回规范化后的键位。
export function validateBinding(action, key, bindings) {
  if (!(action in DEFAULT_BINDINGS)) return { ok: false, conflict: 'unknown_action' };
  const token = normalizeToken(key);
  if (token === null) return { ok: false, conflict: 'invalid_key' };
  const scope = action.slice(0, action.indexOf('.'));
  for (const [other, value] of Object.entries(bindings)) {
    if (other === action || other.slice(0, other.indexOf('.')) !== scope) continue;
    if (normalizeToken(value) === token) return { ok: false, conflict: 'duplicate_key' };
  }
  return { ok: true, token };
}

// 启动载入（web/main.js 在创建根实例前 await；成功载入或失败保持默认，不 fire-and-forget）。
export async function loadBindings() {
  try {
    const res = await fetch('/api/ui-prefs/waterfall_hotkeys');
    if (!res.ok) return { ok: false, source: 'default' };
    const { value } = await res.json();
    const stored = typeof value === 'string' && value !== '' ? JSON.parse(value) : null;
    if (stored == null || typeof stored !== 'object') {
      current = { ...DEFAULT_BINDINGS }; // 无记录：保持默认事实
      return { ok: true, source: 'default' };
    }
    const next = {};
    for (const action of Object.keys(DEFAULT_BINDINGS)) {
      if (!(action in stored)) {
        current = { ...DEFAULT_BINDINGS }; // 记录不完整：按默认启动，不部分采用
        return { ok: true, source: 'default' };
      }
      const check = validateBinding(action, stored[action], next);
      if (!check.ok) {
        current = { ...DEFAULT_BINDINGS };
        return { ok: true, source: 'default' };
      }
      next[action] = check.token;
    }
    current = next; // 唯一写点：整体替换（不逐键改写、不保留旧值）
    return { ok: true, source: 'stored' };
  } catch {
    return { ok: false, source: 'default' }; // 失败保持 DEFAULT_BINDINGS 并照常启动
  }
}

// main.js 启动合同的具名入口（语义＝loadBindings，命名体现「启动前必须完成」）。
export function initBindings() {
  return loadBindings();
}

// 保存：全表校验 → PUT → 成功回执后同一写点整体替换 current；冲突/失败不改有效配置。
export async function saveBindings(next) {
  if (next == null || typeof next !== 'object') return { ok: false, conflict: 'invalid_bindings' };
  const normalized = {};
  for (const action of Object.keys(DEFAULT_BINDINGS)) {
    if (!(action in next)) return { ok: false, conflict: 'incomplete' };
    const check = validateBinding(action, next[action], normalized);
    if (!check.ok) return { ok: false, conflict: check.conflict };
    normalized[action] = check.token;
  }
  try {
    const res = await fetch('/api/ui-prefs/waterfall_hotkeys', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: normalized }),
    });
    if (!res.ok) return { ok: false, conflict: 'save_failed' };
    current = normalized;
    return { ok: true };
  } catch {
    return { ok: false, conflict: 'save_failed' };
  }
}

// 作用域集合由默认表的动作前缀推导（B05 M4）：新增作用域只需在 DEFAULT_BINDINGS 登记动作，
// 解析器不为每个作用域新增分支（无枚举硬编码、无不可达分支）。
const SCOPES = new Set(Object.keys(DEFAULT_BINDINGS).map((action) => action.slice(0, action.indexOf('.'))));

// 作用域解析：只认默认表真实登记过的作用域（'list' → PanelList 根 keydown、'pageInput' →
// PageInput 输入框 keydown、'preview' → PreviewDialog 窗口 keyup）；无匹配或 IME 组合期间
// handled=false。瀑布流区域不注册该处理器，故三种组合键在瀑布流内不会产生多选（结构性满足）。
export function resolveKey(scope, event) {
  if (!SCOPES.has(scope)) return { action: null, handled: false };
  if (event.isComposing === true) return { action: null, handled: false };
  const token = tokenOf(event);
  if (token === null) return { action: null, handled: false };
  for (const [action, value] of Object.entries(current)) {
    if (!action.startsWith(`${scope}.`)) continue;
    if (normalizeToken(value) === token) return { action, handled: true };
  }
  return { action: null, handled: false };
}
