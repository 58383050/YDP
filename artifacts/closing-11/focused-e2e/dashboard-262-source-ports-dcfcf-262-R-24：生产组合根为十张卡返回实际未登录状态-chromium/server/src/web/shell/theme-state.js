// B05 M3 主题唯一持有者（seq 107/128/521/992/1012；方案 §5.3）。
// 只持有「当前模式」；色值只在 tokens.json（applyTheme 不存色板）。
// 持久化沿用既有 /api/ui-prefs/waterfall_theme（prefs.js 白名单已登记，不新增端点/存储）。
// 渲染读取点唯一＝组件读 $vuetify.theme.dark：本模块只在启动与用户切换时写 Vuetify，
// 不直接改组件、不查 DOM、不提供 getTheme（组件不需要读内存模式）。
import { THEME_VALUES } from '../../shared/display-prefs.js';

let mode = 'light';
let target = null; // Vuetify framework 句柄（装配时登记；不是业务状态，不参与判定）

// theme.js 装配时登记唯一写入目标（Vuetify framework；$vuetify 即其 observable 视图）。
export function bindThemeTarget(framework) {
  target = framework;
}

// 启动读一次：无记录/非法值/请求失败一律回退亮色（seq 521 首次默认），不伪造历史。
export async function loadTheme() {
  try {
    const res = await fetch('/api/ui-prefs/waterfall_theme');
    if (!res.ok) return mode;
    const { value } = await res.json();
    if (THEME_VALUES.includes(value)) mode = value;
  } catch {
    /* 读取失败保持当前模式（冷启动即亮色），不阻塞启动 */
  }
  return mode;
}

// 只在用户明确切换时调用（写持久偏好）。生效另有唯一出口 applyTheme——两者由顶栏切换同一次
// 动作分别调用，存储不兼任渲染（保存失败不回滚本次会话已生效的主题）。
export function saveTheme(value) {
  if (!THEME_VALUES.includes(value)) return Promise.resolve(false);
  return fetch('/api/ui-prefs/waterfall_theme', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  })
    .then((res) => res.ok)
    .catch(() => false);
}

// 唯一渲染出口：只写 Vuetify 的 dark 布尔；组件随 $vuetify.theme.dark 自行取色。
export function applyTheme(value) {
  if (!THEME_VALUES.includes(value)) return;
  mode = value;
  if (target) target.theme.dark = value === 'dark';
}
