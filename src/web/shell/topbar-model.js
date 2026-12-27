import { DASHBOARD_ENTRY } from '../dashboard/labels.js';

// B05 M3 顶栏纯函数（seq 106/457/459/460/462/991；方案 §5.1 契约）。
// 右侧全序是唯一事实（G479）：组件只 v-for 本表，store/tokens/服务端均不再列第二份。
// 溢出/渐隐/吸附/重置判定都在此，组件只做测量与渲染，不就地重写几何规则。
export const ACTIONS = Object.freeze(
  [
    { id: 'misc-search', label: '杂图反查', testid: 'misc-search-entry' },
    { id: 'artists', label: '画师列表', testid: 'panel-toggle' },
    { id: 'downloads', label: '下载', testid: 'topbar-downloads' },
    { id: 's04', label: DASHBOARD_ENTRY, testid: 'dashboard-toggle' },
    { id: 'theme', label: '主题', testid: 'topbar-theme' },
    { id: 'fullscreen', label: '全屏', testid: 'topbar-fullscreen' },
    { id: 'settings', label: '设置', testid: 'topbar-settings' },
    { id: 'exit', label: '退出', testid: 'topbar-exit' },
  ].map(Object.freeze),
);

// 溢出＝内容总宽超出可用宽度；maxScroll 为可滚动上限（0 时不得出现渐隐、不得吸附）。
export function overflowOf(widths, avail) {
  const total = widths.reduce((sum, w) => sum + (Number.isFinite(w) && w > 0 ? w : 0), 0);
  const maxScroll = Math.max(0, total - (Number.isFinite(avail) ? avail : 0));
  return { overflow: maxScroll > 0, maxScroll };
}

// 边缘还有未显示的按钮才渐隐：左端已到 0 不显示左渐隐，右端到底不显示右渐隐。
export function edges(scrollLeft, maxScroll) {
  const left = scrollLeft > 1;
  const right = scrollLeft < maxScroll - 1;
  return { left, right };
}

// 滑动结束吸附到最近的按钮起始边界（含两端 0 / maxScroll），不模拟点击、不改次序。
export function snapTarget(scrollLeft, widths, maxScroll) {
  if (!(maxScroll > 0)) return 0;
  const starts = [0];
  let at = 0;
  for (const w of widths) {
    at += Number.isFinite(w) && w > 0 ? w : 0;
    starts.push(at);
  }
  const candidates = [...new Set([...starts, maxScroll])]
    .filter((v) => v >= 0 && v <= maxScroll)
    .sort((a, b) => a - b);
  let best = candidates[0];
  for (const value of candidates) {
    if (Math.abs(value - scrollLeft) < Math.abs(best - scrollLeft)) best = value;
  }
  return best;
}

// 重显/重进入回首个入口：enter（路由离开后回来）恒真；reveal 只在可见性反转时真；
// 同界面普通渲染恒假。prevVisible 由调用方在反转点显式传入，模型不记状态。
export function shouldResetScroll({ kind, prevVisible = true, visible = true } = {}) {
  if (kind === 'enter') return true;
  if (kind === 'reveal') return prevVisible === false && visible === true;
  return false;
}
