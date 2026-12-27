// 通知卡聚合（seq 1047—1054/1103）：把只读提供方的活体事实归成通知卡。无 IO、无缓存、无状态——
// 每次按当下事实现算（N04：重启后按真实任务与待办重建），不改提供方任何业务数据。
// 缺提供方＝该参数不传＝该码零卡。移走本问题：卡片合并、真实计数与排序一起失效。
import { zoneOf, labelOf, reviewCodeOf, notificationRank, ACCOUNT_FAULT_CODE } from './zone-registry.js';
import { currentFailureTargets, failureKey, openFailures } from '../crawl/failure-target.js';
import { miscSearchCards } from './misc-search-cards.js';

// C04（G27「无网络时」）：只认下载面板错误码里的网络类——连接失败、超时、读正文中断
//（缓冲取件读正文中断时错误码带 2xx 状态）。写盘、验图、尺寸与 HTTP 拒绝不属此类。
const NETWORK_ERROR = /^download_(?:connection|timeout|idle_timeout|read_failed|http_(?:connection|timeout|2\d\d))$/;

function latest(a, b) {
  if (a === null) return b;
  return b === null ? a : Math.max(a, b);
}

// N01：同一对象同一错误类型（同 key）合并更新次数／时间／真实状态。
// aggregate＝全体对象汇成一张的汇总卡（计数增加即有新对象加入）；key 只用于合并与复发识别。
// 同一 key 的 target 由 key 唯一决定（B04 由 crawl/failure-target.js 统一解析），
// 合并只更新次数／时间／真实状态，不在卡内另算一次目标（F-01）。
function put(cards, code, objectKey, { count = 1, lastAt = null, state = null, artistId, target = null, aggregate = false }) {
  const key = `${code}:${objectKey}`;
  const existing = cards.get(key);
  if (existing) {
    existing.count += count;
    existing.lastAt = latest(existing.lastAt, lastAt);
    existing.state = state;
    return;
  }
  cards.set(key, {
    code, zone: zoneOf(code), label: labelOf(code), key, count, lastAt, state, target, aggregate,
    ...(artistId !== undefined && { artistId }),
  });
}

// B04：对象＝画师，错误类型＝失败事件的 detail.type；只计仍开放的故障链＝最后一次 recovery
// 之后的失败（任务回队、在跑时链仍开放；state 取任务当下的真实调度状态）。
// G-CAND-128：每条失败卡带该报错的目标——画师行错误文字与 F13 卡片经同一 target 打开
// 同一处理区（S04 任务详情），不新建第二处理中心。目标取统一解析结果（不是本任务 id）；
// 没有可定位任务行（无 taskId）的失败事实不可点击，不臆造处理入口（seq 1048）。
function putCrawlFailure(cards, { artistId, status, events }, targets) {
  for (const failure of openFailures(events)) {
    const type = failure.detail.type;
    const key = failureKey(artistId, type, failure.detail.reason);
    const taskId = targets.get(key);
    put(cards, 'B04', key, {
      artistId,
      lastAt: failure.ts,
      state: status,
      target: Number.isInteger(taskId) ? { kind: 'crawl-failure', taskId } : null,
    });
  }
}

export function crawlFailureCards(crawlFailures) {
  const cards = new Map();
  // N11/G-CAND-128：目标统一解析；没有可定位任务行的失败卡 target 为 null（不可点击）。
  const crawlFailureTargets = currentFailureTargets(crawlFailures);
  for (const failure of crawlFailures) {
    putCrawlFailure(cards, failure, crawlFailureTargets);
  }
  return cards;
}

// G29：重要区按固定顺序排在普通区之前，专项待核排在固定四项之后；同位次按最近发生时间在前。
export function buildCards({
  loginLapses = [],
  pendingArchives = [],
  bindingCandidates = [],
  reviewOpenItems = [],
  restorePending = [],
  accountFaults = [],
  crawlFailures = [],
  crawlCards = crawlFailureCards(crawlFailures),
  downloadRows = [],
  dpyFailures = [],
  miscSearchFailures = [],
  corruptHealth,
}) {
  const cards = new Map();
  if (corruptHealth?.status === 'db_corrupt') {
    put(cards, 'A09', 'backup', { lastAt: null });
  }
  // G16：逐平台提示失效并指向该平台既有登录入口。
  for (const { platform, at } of loginLapses) {
    put(cards, 'A02', platform, { lastAt: at, target: { kind: 'platform-login', platform } });
  }
  // N01 特例（G17）：全部注销待归档账号汇成一张卡。
  for (const _ of pendingArchives) {
    put(cards, 'A03', 'all', { target: { kind: 'pending-archives' }, aggregate: true });
  }
  for (const { id, preview } of bindingCandidates) {
    put(cards, 'A04', id, { target: { kind: 'binding-candidate', id, ...(preview && { preview }) } });
  }
  for (const item of reviewOpenItems) {
    put(cards, reviewCodeOf(item.kind), item.id, { target: { kind: 'review', id: item.id } });
  }
  // G22：按真实待审件数显示；点击只进集中审核，不在此批准。
  for (const _ of restorePending) {
    put(cards, 'A06', 'all', { target: { kind: 'restore-pending' }, aggregate: true });
  }
  // G174：一个未解决的账号故障一张卡，使用健康域的可信事件计数。
  for (const { issue, count, lastAt } of accountFaults) {
    put(cards, ACCOUNT_FAULT_CODE, issue, { count, lastAt, target: { kind: 'account-fault', issue } });
  }
  for (const [key, card] of crawlCards) cards.set(key, card);
  // 已受理下载的两种等待恢复态：任务失败待自动重试、取源阶段的来源等待项（后者无尝试次数）。
  for (const row of downloadRows) {
    if ((row.status !== 'failed' && row.status !== 'waiting') || !NETWORK_ERROR.test(row.error)) continue;
    put(cards, 'C04', `${row.workId}#${row.pageIndex}`, { count: row.attempts ?? 1, state: row.status });
  }
  for (const failure of dpyFailures) {
    put(cards, 'A15', `${failure.artistId}|${failure.platform}`, {
      state: failure.status, artistId: failure.artistId,
    });
  }
  // 重要卡带固定位次出料：前端会话序保位（N09）时仍按同一次序排重要区。
  const miscCards = miscSearchCards({ failures: miscSearchFailures });
  for (const card of miscCards) cards.set(`${card.code}:${card.imageId}`, card);
  return [...cards.values()]
    .sort((a, b) => notificationRank(a.code) - notificationRank(b.code) || (b.lastAt ?? 0) - (a.lastAt ?? 0))
    .map((card) => (card.zone === 'important' ? { ...card, rank: notificationRank(card.code) } : card));
}
