// 画师侧栏的行数据派生、异常集合与浮层生命周期纯函数（seq 143/186/188/190—196/469—471/474/500—513）：
// 无 Vue 依赖、无 DOM 依赖、无网络依赖，领域判定可在 node --test 下脱离 UI 执行。
// 组件只做渲染与事件接线；检索由 misc-search/artist-search.js 承载，本文件只承载
// 「从行数据到可见条目」的派生规则。

import { parseIdentifyId } from '../../shared/identify-id.js';

// UID 输入允许带站点缩写（P:123 / TW/123），不带前缀时按账号 UID 等值匹配；
// 两种形态都只与已入库账号记录做等值比较（不模糊、不推断平台）。
const UID_QUERY = /^([A-Za-z][A-Za-z0-9]*)[:/](.+)$/;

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
      if (platform !== null && (account.badge ?? account.platform).toLowerCase() !== platform) continue;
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

// 只将有平台限定的身份审核映射到对应账号。作品 PID 和参与者不是账号标识。
function identityKey(account) {
  return 'identity:' + account.platform.toLowerCase() + ':' + account.accountUid;
}

function todoKey({ item, identityAccount }) {
  if (identityAccount?.accountUid) return identityKey(identityAccount);
  return item.subjectKey.startsWith('identity:') ? null : item.subjectKey;
}

export function todoSubjects(views) {
  return views.map(todoKey).filter(key => key !== null);
}

// 归属判定的唯一匹配点：一行画师命中给定 subject 集合的那些 subject。
// 异常集合（seq 143）与 L02=B 排序（seq 188/193）共用本函数，不各写一份匹配规则。
function matchedSubjects(row, subjects) {
  const matched = [];
  for (const account of row.accounts ?? []) {
    if (account.platform && account.accountUid) {
      const key = identityKey(account);
      if (subjects.has(key)) matched.push(key);
    }
    for (const fault of account.health?.faults ?? []) {
      if (subjects.has(fault.issue)) matched.push(fault.issue);
    }
  }
  return matched;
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
    if (matchedSubjects(row, subjects).length > 0) ids.add(row.artistId);
  }
  return ids;
}

// 必须找回原画师、原待办及其解决事实。丢行、撤销关联和读到空集都不能证明解决。
export function exceptionCauses(artists, subjects) {
  const open = new Set(subjects);
  // 待归档必须由用户处理，不能用同批探活结果证明其后台解决。
  if (artists.some(row => row.pendingArchive)) return [];
  return artists.flatMap(row => matchedSubjects(row, open).map(issue => ({ artistId: row.artistId, issue })));
}

export function resolvedCauses(causes, artists) {
  return causes.length > 0 && causes.every(({ artistId, issue }) =>
    artists.find(row => row.artistId === artistId)?.accounts.some(account =>
      account.health?.resolvedIssues?.includes(issue)
    )
  );
}

// 异常模式只看异常集合；有新站图模式只看未看新站图画师；检索态只看命中集合；否则全量。
export function filterRows(rows, panelMode, searchIds, exceptionIds) {
  if (panelMode === 'exception') {
    return rows.filter((row) => exceptionIds.has(row.artistId));
  }
  if (panelMode === 'new-site') {
    return rows.filter((row) => (row.newSiteWorks?.count ?? 0) > 0);
  }
  if (searchIds === null) return rows;
  return rows.filter((row) => searchIds.has(row.artistId));
}

// seq 191/F-05：提示批次是否已全部解决（唯一判定）——批次内每个画师都不在当前真实异常集合。
// 左侧读面与右侧通知栏（左侧关闭时）共用这一条判定，不各写一份「都已解决」。
export function batchResolved(batchIds, exceptionIds) {
  return batchIds.length > 0 && batchIds.every((id) => !exceptionIds.has(id));
}

// seq 191：本次更新真正新进入异常集合的不同画师（集合差，天然去重）。
// 已在集合内的画师新增待办不产生新成员；同一主待办追加 404 历史也不改变画师集合。
export function newlyEnteredArtists(beforeIds, afterIds) {
  const before = new Set(beforeIds);
  return [...new Set(afterIds)].filter((id) => !before.has(id));
}

// seq 203 / G-CAND-203：本批新增画师名单按当前 L02 顺序呈现——与异常列表排序同一事实
// （最近新建人工待办优先，同序按名称排名），不另写一份排序规则。
export function orderExceptionArtists(ids, artists, seqBySubject) {
  const subjects = new Set(Object.keys(seqBySubject ?? {}));
  const factOf = new Map();
  for (const row of artists ?? []) {
    factOf.set(row.artistId, {
      at: latestSeqOfRow(row, subjects, seqBySubject ?? {}),
      nameRank: Number.isFinite(row.nameRank) ? row.nameRank : Infinity,
    });
  }
  const fact = (id) => factOf.get(id) ?? { at: null, nameRank: Infinity };
  return [...ids].sort((a, b) => {
    const fa = fact(a);
    const fb = fact(b);
    const byTodo = (fb.at ?? -Infinity) - (fa.at ?? -Infinity);
    return byTodo || fa.nameRank - fb.nameRank;
  });
}

// seq 188/193：每条 open 待办的「最近新建」次序键。读面给 createdAt 就用它；读面没有
//（当前 /api/review/items 只返回 id/kind/subjectKey/status/evidence/note）时用事项 id——
// INTEGER PRIMARY KEY 单调递增，越新越大，与时间同向。不编造服务端没有的字段。
export function openTodoSeq(views) {
  const seq = {};
  for (const view of views ?? []) {
    const item = view?.item;
    if (!item || typeof item.subjectKey !== 'string') continue;
    const raw = item.createdAt ?? item.created_at ?? item.id;
    const at = typeof raw === 'number' ? raw : typeof raw === 'string' ? Date.parse(raw) : NaN;
    if (!Number.isFinite(at)) continue;
    const key = todoKey(view);
    if (key === null) continue;
    if (seq[key] === undefined || at > seq[key]) seq[key] = at;
  }
  return seq;
}

function latestSeqOfRow(row, subjects, seqBySubject) {
  let latest = null;
  for (const subject of matchedSubjects(row, subjects)) {
    const value = seqBySubject[subject];
    if (!Number.isFinite(value)) continue;
    if (latest === null || value > latest) latest = value;
  }
  return latest;
}

function sortRows(list, sort, exceptionMode) {
  return [...list].sort((a, b) => {
    if (exceptionMode) {
      // L02=B 只属异常模式：最近新建人工待办优先；无待办序号的画师按名称排名。
      const byTodo = (b.latestOpenTodoAt ?? -Infinity) - (a.latestOpenTodoAt ?? -Infinity);
      if (byTodo) return byTodo;
      return a.nameRank - b.nameRank;
    }
    if (sort === 'date') {
      // 无目录的画师与社团归到没有目录时间的一组。
      const byDate = (b.folderModifiedAt ?? -Infinity) - (a.folderModifiedAt ?? -Infinity);
      if (byDate) return byDate;
    }
    return a.nameRank - b.nameRank;
  });
}

// 社团标签附在筛选后的本地画师上，勾选、状态、排序都沿用原行。
// openSeq 是 openTodoSeq() 的结果，只在异常模式参与排序（L02=B），普通模式排序不变。
export function buildEntries(rows, societies, panelMode, panelSort, openSeq = {}) {
  const exceptionMode = panelMode === 'exception';
  const subjects = new Set(Object.keys(openSeq));
  const societyIds = new Map(societies?.map(s => [s.artistId, s.id]));
  const artists = rows.map((row) => ({
    ...row,
    type: 'artist',
    societyId: societyIds.get(row.artistId),
    rowKey: `a${row.artistId}`,
    latestOpenTodoAt: exceptionMode ? latestSeqOfRow(row, subjects, openSeq) : null,
  }));
  return sortRows(artists, panelSort, exceptionMode);
}

// seq 501/522：浮层合法性只跟随当前可见结果集（entries）——不以全量 artists 兜底，
// 否则过滤后条目已不可见、浮层仍悬空；锚定行仍在结果里则按最新入口几何重定位。
export function popoverEntry(entries, popoverId) {
  if (popoverId === null) return null;
  return entries.find((entry) => entry.artistId === popoverId) ?? null;
}

// seq 469/490：同一入口再次点击＝关闭；换入口＝替换（单值，不同时开两个）。
export function popoverAfterToggle(currentId, artistId) {
  return currentId === artistId ? null : artistId;
}

// seq 469/490：浮层内与触发入口上的点击都不是「外部空白」，只有两者之外的点击才关闭。
export function popoverClosesOnDown({ openId, insidePopover, insideTrigger }) {
  if (openId === null) return false;
  return !insidePopover && !insideTrigger;
}

// seq 471/492：锚定行仍在列表真实视口内才按最新几何重定位，滚出可见区即关闭。
export function anchorInsideBody(rect, body) {
  return rect.bottom >= body.top && rect.top <= body.bottom;
}

// seq 500/521：来源数据变更后仍有至少一个真实来源则原位刷新，最后一个消失即关闭。
export function popoverAfterRefresh(sources) {
  return (sources ?? []).length > 0;
}

// seq 186/190/194/202：在真实集合内前进到相邻的下一位；无后继时退前一位，不循环回顶部。
// 定位基准＝变化前那份真实显示序（before），不缓存下标、不按名称猜。
// 当前查看的画师不在 before（不在筛选内或已先一步离开）时，以刚离开的那一行（before 中
// 最后一个不在 after 的成员）为锚点；before/after 无任何相邻成员时返回 undefined，不虚构对象。
export function nextExceptionTarget(before, after, viewingId) {
  if (after.length === 0) return undefined;
  const anchor = anchorIndex(before, after, viewingId);
  const forward = before.slice(anchor).find((id) => after.includes(id));
  if (forward !== undefined) return forward;
  return before.slice(0, anchor).reverse().find((id) => after.includes(id));
}

function anchorIndex(before, after, viewingId) {
  const viewingAt = before.indexOf(viewingId);
  if (viewingAt >= 0) return viewingAt;
  for (let index = before.length - 1; index >= 0; index -= 1) {
    if (!after.includes(before[index])) return index;
  }
  return 0;
}
