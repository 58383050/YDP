// UI 偏好键表与值规范化的唯一权威（B06 I-3d：原 src/server/waterfall/prefs.js 归位 platform）。
// ui_pref 表（014）的存储读写器仍是 crawl/ui-prefs.js#createUiPrefs（不改）；本层只承载
// 「哪些键允许、值如何规范化落库/读出」这一事实，供 crawl 的 /api/ui-prefs 端点与 waterfall
// 排序投影共同消费。放在 platform 以免 crawl 反向依赖 waterfall（域环）。
// 写入端只接受消费面能原样生效的值（取值域与键位判定在 shared）；读出不改写已存值。

import {
  COLUMN_VALUES, JUSTIFIED_WIDTH_RANGE, PRELOAD_COUNT_RANGE, STRICT_MODE, THEME_VALUES,
} from '../../shared/display-prefs.js';
import { DEFAULT_BINDINGS, checkBindings } from '../../shared/hotkey-bindings.js';

const WATERFALL_THEME = 'waterfall_theme'; // seq 128/521：主题偏好（src/web/main.js bootstrap 消费）
export const WATERFALL_STRICT = 'waterfall_strict'; // seq 648：严格/宽松
const WATERFALL_COLUMNS = 'waterfall_columns'; // seq 697：列数（单一列数设置）
export const WATERFALL_BLACKLIST = 'waterfall_blacklist'; // seq 4：黑名单名单（JSON 数组）
const WATERFALL_ANCHOR = 'waterfall_anchor'; // seq 651：位置锚点（上次浏览作品 ID）
export const WATERFALL_HOTKEYS = 'waterfall_hotkeys'; // seq 85：键位（按键值合法性校验）
export const HD_PREVIEW_CACHE_MAX_BYTES = 'hd_preview_cache_max_bytes'; // seq 69：高清临时预览缓存上限（字节）
const DEFAULT_HD_PREVIEW_CACHE_MAX_BYTES = 128 * 1024 * 1024;
export const MANAGED_BACKUP_KEEP_DAILY = 'managed_backup_keep_daily'; // seq 53：每日自动备份保留份数（1–365，默认 7）
const DEFAULT_MANAGED_BACKUP_KEEP_DAILY = 7;
export const IMPORT_SELECT_ONLY_NEW_ARTIST = 'import_select_only_new_artist';

function integerPref(defaultValue, { min, max }) {
  return {
    defaultValue,
    accepts: (value) => Number.isInteger(value) && value >= min && value <= max,
    decode: Number,
  };
}

const BOOLEAN_PREF = Object.freeze({
  defaultValue: false,
  accepts: (value) => typeof value === 'boolean',
  decode: (stored) => stored === 'true',
});

const DISPLAY_PREFS = Object.freeze({
  __proto__: null,
  waterfall_masonry_layout: {
    defaultValue: 'masonry',
    accepts: (value) => value === 'masonry' || value === 'justified',
    decode: String,
  },
  waterfall_justified_base_width: integerPref(340, JUSTIFIED_WIDTH_RANGE),
  waterfall_thumb_sample: BOOLEAN_PREF,
  waterfall_show_reso: BOOLEAN_PREF,
  waterfall_full_img_preload: BOOLEAN_PREF,
  waterfall_preload_num: integerPref(1, PRELOAD_COUNT_RANGE),
});

const MISC_SEARCH_ROOT = 'misc_search_root';
const WATERFALL_RESOLUTION_FILTER = 'waterfall_resolution_filter';
export const WATERFALL_PREF_KEYS = Object.freeze([
  WATERFALL_THEME,
  WATERFALL_STRICT,
  WATERFALL_COLUMNS,
  WATERFALL_BLACKLIST,
  WATERFALL_ANCHOR,
  WATERFALL_HOTKEYS,
  MISC_SEARCH_ROOT,
  WATERFALL_RESOLUTION_FILTER,
  HD_PREVIEW_CACHE_MAX_BYTES,
  MANAGED_BACKUP_KEEP_DAILY,
  IMPORT_SELECT_ONLY_NEW_ARTIST,
  ...Object.keys(DISPLAY_PREFS),
]);

export function isWaterfallPref(key) {
  return WATERFALL_PREF_KEYS.includes(key);
}

function invalid(message) {
  return Object.assign(new Error(message), { status: 400 });
}

// PUT /api/ui-prefs/:key 的按键值校验（§2.4：B05 键按字符串/整数/列表/按键值各自校验；
// task_split_ratio 的 Number 校验保留在 task-routes.js，不迁移）。
// 返回规范化后的落库字符串；非法值抛 400，不落库（第 4 项：不为非法输入造成功态）。
export function validatePrefValue(key, value) {
  const display = DISPLAY_PREFS[key];
  if (display) {
    if (!display.accepts(value)) throw invalid('invalid_pref_value');
    return String(value);
  }
  if (key === MISC_SEARCH_ROOT) {
    if (typeof value !== 'string' || !value.trim()) throw invalid('invalid_pref_value');
    return value;
  }
  if (key === WATERFALL_RESOLUTION_FILTER) return validateResolutionFilterPref(value);
  switch (key) {
    case WATERFALL_THEME:
      if (!THEME_VALUES.includes(value)) throw invalid('invalid_pref_value');
      return value;
    case WATERFALL_STRICT:
      if (!Object.values(STRICT_MODE).includes(value)) throw invalid('invalid_pref_value');
      return value;
    case WATERFALL_COLUMNS:
      if (!COLUMN_VALUES.includes(value)) throw invalid('invalid_pref_value');
      return String(value);
    case WATERFALL_BLACKLIST:
      // 黑名单名单（seq 4 接线 M2）：数组直接校验落库；多行文本（剪贴板导入原文）经
      // importBlacklist 规范化（按行拆分/去空白/去重保序）——导入文本⇄名单的唯一实现
      // 就在本文件，前端不复制第二份拆分逻辑（§3.2-2 单一权威）。空串＝清空名单。
      if (typeof value === 'string') return JSON.stringify(importBlacklist(value));
      if (!Array.isArray(value) || value.some((w) => typeof w !== 'string')) {
        throw invalid('invalid_pref_value');
      }
      return JSON.stringify(value);
    case WATERFALL_ANCHOR:
      // 位置锚点：作品 ID 十进制数字串；空串＝清除锚点。
      if (typeof value !== 'string' || !/^\d*$/.test(value)) throw invalid('invalid_pref_value');
      return value;
    case WATERFALL_HOTKEYS: {
      // 键位：整表须可用且不含界面不认的动作；按规范记号落库（动作次序保持原样）。
      if (value == null || typeof value !== 'object' || Array.isArray(value)) {
        throw invalid('invalid_pref_value');
      }
      const checked = checkBindings(value);
      const actions = Object.keys(value);
      if (!checked.ok || actions.length !== Object.keys(checked.bindings).length) {
        // conflict 随响应带回，界面据此说明原因（键位能否保存只在这里判定）。
        throw Object.assign(invalid('invalid_pref_value'), {
          payload: { error: 'invalid_pref_value', conflict: checked.conflict },
        });
      }
      return JSON.stringify(Object.fromEntries(actions.map((action) => [action, checked.bindings[action]])));
    }
    case HD_PREVIEW_CACHE_MAX_BYTES:
      if (!Number.isInteger(value) || value <= 0) throw invalid('invalid_pref_value');
      return String(value);
    case MANAGED_BACKUP_KEEP_DAILY:
      if (!Number.isInteger(value) || value < 1 || value > 365) throw invalid('invalid_pref_value');
      return String(value);
    case IMPORT_SELECT_ONLY_NEW_ARTIST:
      if (!BOOLEAN_PREF.accepts(value)) throw invalid('invalid_pref_value');
      return String(value);
    // 无 default 分支（R04）：键域由调用链上游 checkKey 白名单唯一保证（未知键已拦为 404），
    // 此处不再重复键域判定、不为未来键预建回退。
  }
}

// 键位增量提交（seq 84／85）：以当前已存表为底并入改过的动作，再按整表规则校验。底表取法与
// 界面载入一致：无记录或记录不可用按默认表。返回规范化后的落库字符串。
export function mergeHotkeys(stored, changes) {
  if (changes === null || typeof changes !== 'object') throw invalid('invalid_pref_value');
  const saved = stored == null ? null : checkBindings(JSON.parse(stored));
  return validatePrefValue(WATERFALL_HOTKEYS, { ...(saved?.ok ? saved.bindings : DEFAULT_BINDINGS), ...changes });
}

// 黑名单增删（seq 4／84）：以当前已存名单为底，去掉 remove 的词、追加 add 里尚不在名单的词。
export function mergeBlacklist(stored, changes) {
  if (changes === null || typeof changes !== 'object') throw invalid('invalid_pref_value');
  const { add = [], remove = [] } = changes;
  if (!Array.isArray(add) || !Array.isArray(remove)) throw invalid('invalid_pref_value');
  const kept = parseBlacklistPref(stored).filter((word) => !remove.includes(word));
  return validatePrefValue(WATERFALL_BLACKLIST, [...kept, ...add.filter((word) => !kept.includes(word))]);
}

// ---- 黑名单名单纯函数（seq 4：导入规范化；冻结原件 L8692—8704 剪贴板导入同型）----
// 导出（名单→多行文本）的唯一实现在其生产消费处＝黑名单模态的复制按钮（BlacklistModal.vue），
// 服务端不另存一份同格式实现（第 3/5 项：同一事实一处表示）。

// 导入＝多行文本转名单：按行拆分、去空白、去重（保序），不猜测分隔语义之外的内容。
export function importBlacklist(text) {
  const seen = new Set();
  const list = [];
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const word = line.trim();
    if (word === '' || seen.has(word)) continue;
    seen.add(word);
    list.push(word);
  }
  return list;
}

// ui_pref 落库值（JSON 数组字符串）→ 名单。缺失值＝空名单（偏好未配置不是错误态）；
// 已有值必为合法数组 JSON——落库前经 validatePrefValue 唯一规范化，读面不为上游不可能产出的
// 坏值预置回空（第 4 项）。
export function parseBlacklistPref(stored) {
  if (stored == null) return [];
  return JSON.parse(stored);
}

export function readPrefValue(key, stored) {
  if (DISPLAY_PREFS[key]) return parseDisplayPrefValue(key, stored);
  if (key === IMPORT_SELECT_ONLY_NEW_ARTIST) {
    return stored == null ? BOOLEAN_PREF.defaultValue : BOOLEAN_PREF.decode(stored);
  }
  if (key === HD_PREVIEW_CACHE_MAX_BYTES && stored == null) {
    return String(DEFAULT_HD_PREVIEW_CACHE_MAX_BYTES);
  }
  if (key === MANAGED_BACKUP_KEEP_DAILY && stored == null) {
    return String(DEFAULT_MANAGED_BACKUP_KEEP_DAILY);
  }
  if (key === MISC_SEARCH_ROOT && stored == null) return 'D:\\1uid备份\\新建文件夹';
  return stored;
}

function validateResolutionFilterPref(value) {
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      throw invalid('invalid_pref_value');
    }
  }
  if (!value || typeof value !== 'object' || typeof value.enabled !== 'boolean' || !value.root) throw invalid('invalid_pref_value');
  const check = (node) => {
    if (!node || typeof node !== 'object') throw invalid('invalid_pref_value');
    if (node.kind === 'cmp') {
      if (!['width', 'height'].includes(node.axis) || !['gte', 'lte', 'eq'].includes(node.op) || !Number.isInteger(node.value) || node.value < 0) throw invalid('invalid_pref_value');
    } else if (node.kind === 'not') check(node.child);
    else if (node.kind === 'group') {
      if (!['and', 'or'].includes(node.op) || !Array.isArray(node.children) || typeof node.enabled !== 'boolean') throw invalid('invalid_pref_value');
      node.children.forEach(check);
    } else throw invalid('invalid_pref_value');
  };
  check(value.root);
  return JSON.stringify(value);
}

// 六项显示偏好在接口与偏好包中共用同一组类型与缺省值。
function parseDisplayPrefValue(key, stored) {
  const { defaultValue, decode } = DISPLAY_PREFS[key];
  return stored == null ? defaultValue : decode(stored);
}

export function parseHdPreviewCacheMaxBytes(stored) {
  if (stored == null) return DEFAULT_HD_PREVIEW_CACHE_MAX_BYTES;
  return Number(stored);
}

export function parseManagedBackupKeepDaily(stored) {
  if (stored == null) return DEFAULT_MANAGED_BACKUP_KEEP_DAILY;
  return Number(stored);
}
