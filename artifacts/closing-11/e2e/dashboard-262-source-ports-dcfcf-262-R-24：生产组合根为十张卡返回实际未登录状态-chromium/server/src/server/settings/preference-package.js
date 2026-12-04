// seq 84（G90）偏好设置包：哪些偏好可迁移、包如何识别、冲突与明确应用的唯一实现。
// 键值合法性归 platform/ui-pref-catalog，来源排序合法性归 platform/priority；本层不复述两者规则。
import { withTransaction } from '../db.js';
import {
  HD_PREVIEW_CACHE_MAX_BYTES,
  MANAGED_BACKUP_KEEP_DAILY,
  WATERFALL_BLACKLIST,
  WATERFALL_PREF_KEYS,
  parseBlacklistPref,
  parseHdPreviewCacheMaxBytes,
  readPrefValue,
  validatePrefValue,
} from '../platform/ui-pref-catalog.js';

// 只识别包格式，不携带应用版本（G90：不得借此开启版本检查）。
const FORMAT = 'grill-me-preferences';
const FORMAT_VERSION = 1;
const SOURCE_PRIORITIES = 'sourcePriorities';

// 留在本机：浏览位置锚点属历史；备份保留份数决定本机哪些备份被清理。
const LOCAL_ONLY = ['waterfall_anchor', MANAGED_BACKUP_KEEP_DAILY];
const TRANSFERABLE_KEYS = WATERFALL_PREF_KEYS.filter((key) => !LOCAL_ONLY.includes(key));

// 落库字符串 → 接口值（validatePrefValue 的入参形态）；未列出的键由既有读面直接给出。
const DECODERS = Object.freeze({
  waterfall_columns: Number,
  waterfall_hotkeys: JSON.parse,
  [WATERFALL_BLACKLIST]: parseBlacklistPref,
  [HD_PREVIEW_CACHE_MAX_BYTES]: parseHdPreviewCacheMaxBytes,
});

function valueOf(key, stored) {
  return DECODERS[key] ? DECODERS[key](stored) : readPrefValue(key, stored);
}

function invalid(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function createPreferencePackage({ db, prefs, priority }) {
  const currentOrders = () => ({
    image: priority.orderFor('image'),
    name: priority.orderFor('name'),
    tag: priority.orderFor('tag'),
  });

  // 返回本机可接收的排序及其提交动作；来源集合与本机不一致返回 null；其余非法排序原样抛 400。
  function preparedOrders(orders) {
    try {
      return priority.prepareReorder(orders);
    } catch (err) {
      if (!/^(source_set_mismatch$|unavailable_source_moved:)/.test(err.message)) throw err;
      return null;
    }
  }

  // 包 → 本机将发生的写入与不支持项；任一支持项非法则整包拒绝。
  // conflict＝本机已有且与包内不同的值，只有被明确选择才覆盖。
  function plan(pack) {
    if (pack?.format !== FORMAT) throw invalid('unrecognized_package');
    if (pack.formatVersion !== FORMAT_VERSION) throw invalid('incompatible_package_version');
    if (!isRecord(pack.preferences)) throw invalid('invalid_package');
    const changes = [];
    const unsupported = [];
    for (const [key, value] of Object.entries(pack.preferences)) {
      if (!TRANSFERABLE_KEYS.includes(key)) {
        unsupported.push(key);
        continue;
      }
      const stored = validatePrefValue(key, value);
      const existing = prefs.get(key);
      if (existing === stored) continue;
      changes.push({ item: key, conflict: existing !== null, write: () => prefs.set(key, stored) });
    }
    const prepared = preparedOrders(pack.sourcePriorities);
    if (prepared === null) {
      unsupported.push(SOURCE_PRIORITIES);
    } else if (JSON.stringify(prepared.orders) !== JSON.stringify(currentOrders())) {
      // 来源排序放在最后写：名称重算与面板通知发生在其余项都写成之后。
      changes.push({ item: SOURCE_PRIORITIES, conflict: true, write: prepared.commit });
    }
    return { changes, unsupported };
  }

  // 只带用户设置过的项：缺省值不是用户偏好，带出去会在目标端制造假冲突。
  function exportPreferences() {
    const preferences = {};
    for (const key of TRANSFERABLE_KEYS) {
      const stored = prefs.get(key);
      if (stored !== null) preferences[key] = valueOf(key, stored);
    }
    return { format: FORMAT, formatVersion: FORMAT_VERSION, preferences, sourcePriorities: currentOrders() };
  }

  function previewImport(pack) {
    const { changes, unsupported } = plan(pack);
    return { conflicts: changes.filter((change) => change.conflict).map((change) => change.item), unsupported };
  }

  function applyImport(pack, { overwrite = [] } = {}) {
    if (!Array.isArray(overwrite)) throw invalid('invalid_overwrite');
    return withTransaction(db, () => {
      const { changes, unsupported } = plan(pack);
      const applied = [];
      const conflicts = [];
      for (const change of changes) {
        if (change.conflict && !overwrite.includes(change.item)) {
          conflicts.push(change.item);
          continue;
        }
        change.write();
        applied.push(change.item);
      }
      return { applied, conflicts, unsupported };
    });
  }

  return { exportPreferences, previewImport, applyImport };
}
