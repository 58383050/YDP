// 画师侧栏的行数据派生与筛选/分组纯函数（seq 143/186/474/512）：无 Vue 依赖、无 DOM 依赖、
// 无网络依赖，领域判定可在 node --test 下脱离 UI 执行（tests/unit/web/artist-panel-model.test.js）。
// 组件只做渲染与事件接线；检索由 misc-search/artist-search.js 承载，本文件只承载
// 「从行数据到可见条目」的派生规则。

import { parseIdentifyId } from '../../shared/identify-id.js';

// UID 输入允许带单字母平台前缀（P:123 / Y/123），不带前缀时按账号 UID 等值匹配；
// 两种形态都只与已入库账号记录做等值比较（不模糊、不推断平台）。
const UID_QUERY = /^([A-Za-z])[:/](.+)$/;

export function uidMatchIds(artists, text) {
  const found = new Set();
  const compact = parseIdentifyId(text);
  if (compact && !compact.bare && compact.kind !== 'account') return found;
  const prefixed = UID_QUERY.exec(text);
  const account = compact?.kind === 'account' ? compact : null;
  const uid = account?.id ?? prefixed?.[2] ?? text;
  const platform = (account?.source ?? prefixed?.[1])?.toLowerCase() ?? null;
  for (const row of artists) {
    for (const account of row.accounts ?? []) {
      if (account.accountUid !== uid) continue;
      if (platform !== null && String(account.platform).charAt(0).toLowerCase() !== platform) continue;
      found.add(row.artistId);
    }
  }
  return found;
}

// 名称命中与 UID 命中的并集（任一为 null＝未检索；两者皆 null＝无检索态）。
export function mergeSearchIds(hits, uidHits) {
  if (hits === null && uidHits === null) return null;
  const ids = new Set();
  for (const id of hits ?? []) ids.add(id);
  for (const id of uidHits ?? []) ids.add(id);
  return ids;
}

// seq 143：异常筛选集合＝真实存在待人工确认事项的画师（账号待确认状态，或该账号名下有
// 一条仍 open 的人工待办——subject 与行内账号故障的共享标识逐一等值比对，不按名称猜、不推断映射）。
export function exceptionIdSet(artists, openSubjects) {
  const subjects = new Set(openSubjects);
  const ids = new Set();
  for (const row of artists) {
    if (row.pendingArchive === true) {
      ids.add(row.artistId);
      continue;
    }
    const linked = (row.accounts ?? []).some((account) =>
      (account.health?.faults ?? []).some((fault) => subjects.has(fault.issue)),
    );
    if (linked) ids.add(row.artistId);
  }
  return ids;
}

// 异常模式只看异常集合；检索态只看命中集合；否则全量。
export function filterRows(rows, panelMode, searchIds, exceptionIds) {
  if (panelMode === 'exception') {
    return rows.filter((row) => exceptionIds.has(row.artistId));
  }
  if (searchIds === null) return rows;
  return rows.filter((row) => searchIds.has(row.artistId));
}

const nameOptions = { numeric: true, sensitivity: 'base' };
const nameCollators = [
  new Intl.Collator('en', nameOptions),
  new Intl.Collator('ja', nameOptions),
  new Intl.Collator('zh-Hans-u-co-pinyin', nameOptions),
];

function nameGroup(name) {
  const first = /[\p{L}\p{N}]/u.exec(String(name).normalize('NFKC'))?.[0] ?? '';
  if (/\p{Script=Han}/u.test(first)) return 2;
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(first)) return 1;
  return 0;
}

function compareNames(a, b) {
  const aGroup = nameGroup(a);
  const bGroup = nameGroup(b);
  return aGroup - bGroup || nameCollators[aGroup].compare(a, b);
}

function sortRows(list, sort) {
  return [...list].sort((a, b) => {
    if (sort === 'date') {
      // 无目录的画师与社团归到没有目录时间的一组。
      const byDate = (b.folderModifiedAt ?? -Infinity) - (a.folderModifiedAt ?? -Infinity);
      if (byDate) return byDate;
    }
    return compareNames(a.name, b.name);
  });
}

// 社团条目与个人画师同一列表混排（474/512）：社团行只显示类型标签与名称，无账号/勾选/状态。
export function buildEntries(rows, societies, panelMode, panelSort) {
  const artists = rows.map((row) => ({ ...row, type: 'artist', rowKey: `a${row.artistId}` }));
  const societyRows = (panelMode === 'exception' ? [] : societies ?? []).map((society) => ({
    ...society,
    type: 'society',
    rowKey: `s${society.id}`,
  }));
  return sortRows([...artists, ...societyRows], panelSort);
}

// seq 501/522：浮层合法性只跟随当前可见结果集（entries）——不以全量 artists 兜底，
// 否则过滤后条目已不可见、浮层仍悬空；锚定行仍在结果里则按最新入口几何重定位。
export function popoverEntry(entries, popoverId) {
  if (popoverId === null) return null;
  return entries.find((entry) => entry.type === 'artist' && entry.artistId === popoverId) ?? null;
}

// seq 186(2)/194(1)(2)：在真实集合内前进到相邻的下一位；无后继时退前一位，不循环回顶部。
// 定位基准＝变化前那份真实显示序（before），不缓存下标、不按名称猜。
export function nextExceptionTarget(before, after, viewingId) {
  const anchor = before.includes(viewingId)
    ? viewingId
    : before.find((id) => !after.includes(id));
  const start = Math.max(0, before.indexOf(anchor));
  const forward = before.slice(start);
  const backward = before.slice(0, start).reverse();
  return [...forward, ...backward].find((id) => after.includes(id));
}
