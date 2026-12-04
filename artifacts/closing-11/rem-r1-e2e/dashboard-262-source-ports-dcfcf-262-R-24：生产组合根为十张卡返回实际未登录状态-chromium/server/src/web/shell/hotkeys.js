// B05 M3 快捷键唯一实现（seq 85；方案 §5.5）。
// current＝当前有效绑定，本模块唯一持有：DEFAULT_BINDINGS 是默认事实、current 是生效事实；
// 载入/保存成功都整体替换 current，resolveKey 解析时读 current。组件只经 resolveKey 消费，
// 不持绑定副本；持久键沿用既有 ui-prefs 白名单 waterfall_hotkeys，不新增端点。
import { DEFAULT_BINDINGS, checkBindings, normalizeToken } from '../../shared/hotkey-bindings.js';

// 默认表是本模块既有接口的一部分，定义在 shared（服务端写入校验同用）。
export { DEFAULT_BINDINGS };

// Shift/Ctrl+点击是固定鼠标语义（事件产生点在 ArtistRow），不参与改键，故不放进可编辑绑定表。
export const FIXED_MOUSE_BINDINGS = Object.freeze({ range: 'Shift+Click', toggle: 'Ctrl+Click' });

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

// @state-holder current＝生效键位；reads＝读取序号，只有最后一次读取（且其后无保存）可改写 current。
let current = { ...DEFAULT_BINDINGS };
let reads = 0;

// 唯一读取口（SettingsDialog 展示当前生效键位；返回副本，外部不得直改模块状态）。
export function getBindings() {
  return { ...current };
}

// 启动载入（web/main.js 在创建根实例前 await；成功载入或失败保持默认，不 fire-and-forget）。
export async function loadBindings() {
  const request = ++reads;
  try {
    const res = await fetch('/api/ui-prefs/waterfall_hotkeys');
    if (!res.ok) return { ok: false, source: 'default' };
    const { value } = await res.json();
    if (request !== reads) return { ok: false, source: 'superseded' };
    const stored = typeof value === 'string' && value !== '' ? JSON.parse(value) : null;
    if (stored == null || typeof stored !== 'object') {
      current = { ...DEFAULT_BINDINGS }; // 无记录：保持默认事实
      return { ok: true, source: 'default' };
    }
    const checked = checkBindings(stored);
    // 不可用的记录按默认启动，不部分采用；两种情形都整体替换（不逐键改写、不保留旧值）。
    current = checked.ok ? checked.bindings : { ...DEFAULT_BINDINGS };
    return { ok: true, source: checked.ok ? 'stored' : 'default' };
  } catch {
    return { ok: false, source: 'default' }; // 失败保持 DEFAULT_BINDINGS 并照常启动
  }
}

// main.js 启动合同的具名入口（语义＝loadBindings，命名体现「启动前必须完成」）。
export function initBindings() {
  return loadBindings();
}

// 保存：只提交改过的动作 changes。能否保存由服务端按当前已存表判定（本地生效表可能偏旧，
// 不据它提前拒绝）；成功以返回的整表替换 current，拒绝带回原因，失败不改有效配置。
export async function saveBindings(changes) {
  try {
    const res = await fetch('/api/ui-prefs/waterfall_hotkeys', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ changes }),
    });
    const body = await res.json();
    if (!res.ok) return { ok: false, conflict: body.conflict ?? 'save_failed' };
    reads += 1; // 保存前发出的读取已过期
    current = JSON.parse(body.value);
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
