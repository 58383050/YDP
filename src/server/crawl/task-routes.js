// B04 M4 任务内页取数端点（§5.1）与 014 UI 偏好读写面。
// 单独成工厂，不改 M3 的 createCrawlRoutes（M3 §5.3「dashboard 面恰两 GET」断言保持成立）。
// /api/dashboard/tasks* 全部 GET（§5.3 S04 只读纪律）；/api/ui-prefs/:key 是 UI 偏好，
// 不是抓取动作，本批只登记 task_split_ratio 一个键（§5.1：B05 再加自己的）。
import { createUiPrefs } from './ui-prefs.js';
import { createTaskView } from './task-view.js';
import { createSettlement } from './settlement.js';
import { createCounters } from './counters.js';
import { withTransaction } from '../db.js';
import {
  WATERFALL_BLACKLIST, WATERFALL_HOTKEYS, isWaterfallPref, mergeBlacklist, mergeHotkeys,
  validatePrefValue, readPrefValue,
} from '../platform/ui-pref-catalog.js';

const TASK_SPLIT_RATIO = 'task_split_ratio';
// 集合型偏好的增量写入：键 → 把改动并入当前已存值的规则。
const MERGES = Object.freeze({ [WATERFALL_HOTKEYS]: mergeHotkeys, [WATERFALL_BLACKLIST]: mergeBlacklist });

function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

// 282：只登记本批真实存在的 UI 偏好键；未知键不落库、不预置成功态（第 4 项）。
// B05 §2.4：瀑布流偏好键（主题/严格宽松/列数/黑名单/位置锚点/键位）并列登记，
// 键表与按键值校验的唯一权威在 platform/ui-pref-catalog.js（复用本端点，不建第二套偏好端点）。
function checkKey(key) {
  if (key !== TASK_SPLIT_RATIO && !isWaterfallPref(key)) fail(404, 'pref_not_found');
}

export function createTaskRoutes({ view, prefs, db, onPrefUpdated = () => {} }) {
  return [
    {
      method: 'GET',
      path: '/api/dashboard/tasks',
      handler: () => view.listTasks(),
    },
    {
      method: 'GET',
      path: '/api/dashboard/tasks/:id',
      handler: ({ params }) => {
        const id = Number(params.id);
        if (!Number.isInteger(id) || id <= 0) fail(400, 'invalid_task');
        const detail = view.taskDetail(id);
        if (detail === null) fail(404, 'task_not_found'); // 272：真实不可用如实提示
        return detail;
      },
    },
    {
      method: 'GET',
      path: '/api/ui-prefs/:key',
      handler: ({ params }) => {
        checkKey(params.key);
        return { key: params.key, value: readPrefValue(params.key, prefs.get(params.key)) };
      },
    },
    {
      method: 'PUT',
      path: '/api/ui-prefs/:key',
      handler: ({ params, body }) => {
        checkKey(params.key);
        // 值校验按键分派（§2.4）：左栏占比保留 Number＋(0,1)；B05 键按字符串/整数/列表/
        // 按键值各自校验（唯一权威＝platform/ui-pref-catalog.js#validatePrefValue），非法值不落库。
        if (params.key === TASK_SPLIT_RATIO) {
          const value = Number(body?.value);
          if (!Number.isFinite(value) || value <= 0 || value >= 1) fail(400, 'invalid_ratio');
          const saved = prefs.set(params.key, String(value));
          onPrefUpdated(params.key, saved);
          return { key: params.key, value: saved };
        }
        const saved = prefs.set(params.key, validatePrefValue(params.key, body?.value));
        onPrefUpdated(params.key, saved);
        return { key: params.key, value: readPrefValue(params.key, saved) };
      },
    },
    // 只提交用户改过的单元 { changes }：读当前值、并入、落库在同一事务内，未提交部分不受旧基线影响。
    ...Object.entries(MERGES).map(([key, merge]) => ({
      method: 'PATCH',
      path: `/api/ui-prefs/${key}`,
      handler: ({ body }) => {
        const saved = withTransaction(db, () => prefs.set(key, merge(prefs.get(key), body?.changes)));
        return { key, value: readPrefValue(key, saved) };
      },
    })),
  ];
}

// 组合根唯一装配点：统计口径经 settlement→counters 单一权威，视图只读，prefs 唯一写者。
// main.js 只加一行 spread，避免把装配细节铺进近 20 KB 的组合根（§14.2 预拆）。
export function createTaskServices({ db, repository, listVersions, artistName, clock, onPrefUpdated, accountsOf }) {
  const settlement = createSettlement({ repository, listVersions });
  const counters = createCounters({ repository, settlement });
  return createTaskRoutes({
    // 139/140/141（F-08）：逐 UID 访问状态只读画师真实账号行，与抓取执行同一身份源。
    view: createTaskView({ db, repository, counters, artistName, clock, accountsOf }),
    prefs: createUiPrefs(db),
    db,
    onPrefUpdated,
  });
}
