// 135—142：S04「当前任务及来源进度」的逐来源投影（纯函数：不读库、不联网、不写状态）。
// 输入全部是真实事实：
//   facts     — engine 在任务执行中写入 crawl_task.progress_json.facts 的逐账号取数事实
//               { total, processed, boundary, cursor, exhausted, outcome, evidence, checkedAt }；
//   accounts  — 画师真实账号行（platform / accountUid），用于逐 UID 状态与 no_uid 判定；
//   stats     — counters 的本轮真实统计（checked/retained/validDetail/basicDetail/pageInfo）；
//   anomalies — 本轮「未确认恢复」的真实失败来源集合。
// 本文件只产出状态键与数值；面向用户的固定用词只在 web/dashboard/source-labels.js（单一表示）。
// P 详情事件事实（pixiv-detail-fact.js）不属本投影：移走本文件，该事件与最近一轮消费仍成立。

// 逐账号事实的键：同一画师可有多条同平台账号（多 UID），按真实账号身份区分。
export function progressFactKey(platform, accountUid) {
  return `${platform}:${accountUid}`;
}

// 兼容旧版进度形状：旧记录的 account 是数据库账号 ID 而非数组下标且无 facts，
// 不得拿它参与新代码的下标跳过逻辑，否则会在有 deferred 站点时死循环退回队列。
export function isLegacyProgress(progress) {
  return Boolean(progress && !progress.facts && ('legacy' in progress || typeof progress.site === 'string'));
}

// engine 侧事实构造：进度事实的形状与转移集中在此，engine 只编排写入时机。
// 135：本轮冻结检索边界＝本轮首次取数看到的最新作品 ID；同轮续跑（中断恢复/插队）沿用
// 已冻结值，不得被新一轮响应的首条改写。P 无检索边界概念（候选由 profile/all 一次给出），
// 如实为 null。
export function fetchedFact({ platform, records, checkedAt, previous = null }) {
  return {
    total: records.length,
    processed: previous?.processed ?? 0,
    boundary: previous?.boundary ?? (platform === 'P' ? null : (records[0]?.sourcePid ?? null)),
    cursor: previous?.cursor ?? null,
    exhausted: false,
    outcome: 'ok',
    // 证据只在真实观测到列表接口时成立；未发请求（如无授权）不得标为列表证据。
    evidence: platform === 'P' ? 'profile_all' : null,
    checkedAt,
  };
}

// 取数失败也是本轮真实事实：如实记录观测结果与时刻，失败语义仍由调用方保留。
// evidence 描述本次观测：未到达列表接口（无授权等）时为 null，不沿用旧证据冒充本次核对。
export function failedFact(previous, { outcome, checkedAt, evidence = null }) {
  return { ...(previous ?? {}), outcome, checkedAt, exhausted: false, evidence };
}

export function processedFact(previous, { processed, cursor }) {
  return { ...previous, processed, cursor: cursor ?? previous.cursor };
}

export function exhaustedFact(previous, { processed }) {
  return { ...previous, processed, exhausted: true };
}

// 来源的 UID 全集＝真实账号行 ∪ 已有事实键。只看「已有事实」的账号子集会把握到部分观测
// 冒充整来源结论（未请求的 UID 被当作不存在）；事实键补齐则不让身份表缺行丢掉真实观测。
function uidsOfSource(facts, key, accounts) {
  const uids = new Map();
  for (const account of accounts) {
    if (account.platform === key) uids.set(String(account.accountUid), account.accountUid);
  }
  const prefix = `${key}:`;
  for (const factKey of Object.keys(facts)) {
    if (!factKey.startsWith(prefix)) continue;
    const uid = factKey.slice(prefix.length);
    if (!uids.has(uid)) uids.set(uid, uid);
  }
  return [...uids.values()];
}

// 每个 UID 一条事实；尚无观测的 UID 保留 null 位，供「未观测」与「观测为某值」区分。
function factsOf(uids, facts, key) {
  return uids.map((uid) => facts[progressFactKey(key, uid)] ?? null);
}

// 遍历三态：只有真实完成整段取数（exhausted）才算结束；有事实但未完成＝未结束；无事实＝未知。
function traversalOf(list) {
  if (list.length === 0) return 'unknown';
  if (list.every((fact) => fact == null)) return 'unknown';
  return list.every((fact) => fact?.exhausted === true) ? 'finished' : 'unfinished';
}

// 多个账号取值一致才给确定值，否则未知（不挑一条冒充全部）。
function sharedOf(list, field) {
  if (list.length === 0) return null;
  if (list.some((fact) => fact == null)) return null;
  const values = list.map((fact) => fact?.[field] ?? null);
  return values.every((value) => value === values[0]) ? values[0] : null;
}

function latestCheckedAt(list) {
  const times = list.map((fact) => fact?.checkedAt).filter((ts) => Number.isFinite(ts));
  return times.length === 0 ? null : Math.max(...times);
}

// 142：逐 UID 不给候选数；画师整体 P 候选进度仍保留——按各 UID 的真实候选/已处理
// 求和（任一缺失即整体未知），不把逐 UID 数字展示到 UID 行，也不另算跨 UID 去重数。
function sumOf(list, field) {
  if (list.length === 0) return null;
  if (list.some((fact) => fact == null)) return null;
  const values = list.map((fact) => fact?.[field]);
  return values.every((value) => Number.isInteger(value))
    ? values.reduce((sum, value) => sum + value, 0)
    : null;
}

// P03=C / U02=A：来源聚合状态只按「该来源全部 UID 的观测」给结论。部分 UID 尚未请求/
// 尚未观测时只能是待确认，不能把已观测子集的 404/ok 说成整来源结论；证据、原因、核对时间
// 同样只在整组可证实时给出。列表接口 404 只是观察，不等于账号注销。
function aggregateOf(uids, list, { noUidState }) {
  if (uids.length === 0) {
    return { aggregateState: noUidState, reason: null, evidence: null, checkedAt: null };
  }
  const observed = list.filter((fact) => fact != null);
  if (observed.length === 0) {
    return { aggregateState: 'unknown', reason: null, evidence: null, checkedAt: null };
  }
  if (observed.length < list.length) {
    return { aggregateState: 'pending', reason: null, evidence: null, checkedAt: latestCheckedAt(observed) };
  }
  const outcomes = observed.map((fact) => fact.outcome ?? 'unknown');
  const all = (value) => outcomes.every((outcome) => outcome === value);
  return {
    aggregateState: all('ok') ? 'ok' : all('http_404') ? 'all_404' : 'pending',
    reason: all(outcomes[0]) ? outcomes[0] : null,
    evidence: observed.every((fact) => fact.evidence === 'profile_all') ? 'profile_all' : null,
    checkedAt: latestCheckedAt(observed),
  };
}

// U02=A：逐 UID 只给三态；列表接口 404＝dead（不写注销）。
function uidStatesOf(uids, facts, key) {
  return uids.map((uid) => {
    const fact = facts[progressFactKey(key, uid)] ?? null;
    const state = fact == null
      ? 'pending'
      : fact.outcome === 'ok'
        ? 'active'
        : fact.outcome === 'http_404'
          ? 'dead'
          : 'pending';
    return { uid, state };
  });
}

// P01=B：仅当候选总数已知且非零、已处理位置在合法区间内才给候选进度百分比。
function candidatePercent(processed, candidates) {
  if (!Number.isInteger(processed) || !Number.isInteger(candidates)) return null;
  if (candidates <= 0 || processed < 0 || processed > candidates) return null;
  return Math.floor((processed * 100) / candidates);
}

function sourceRow({ key, main, accounts, facts, stats, anomalies }) {
  const uids = uidsOfSource(facts, key, accounts);
  const list = factsOf(uids, facts, key);
  const traversal = traversalOf(list);
  const aggregate = aggregateOf(uids, list, { noUidState: key === 'P' ? 'no_uid' : 'unknown' });
  const row = {
    key,
    main,
    checked: stats?.checked ?? null,
    retained: stats?.retained ?? null,
    // 旧读面契约：无可核实遍历事实时以 null 表示未知（UI 统一映射为「当前未知」）。
    done: traversal === 'unknown' ? null : traversal,
    // 304：主来源与低频来源共用同一字段集；P 专属值在下方覆盖，其余来源如实为 null。
    candidates: null,
    processed: null,
    aggregateState: aggregate.aggregateState,
    reason: null,
    evidence: null,
    checkedAt: null,
    uidStates: [],
    hasAnomaly: anomalies.has(key),
  };
  if (key === 'Y') {
    row.cursor = sharedOf(list, 'cursor');
    row.boundary = sharedOf(list, 'boundary');
  }
  if (key === 'P') {
    const processed = sumOf(list, 'processed');
    const candidates = sumOf(list, 'total');
    row.reason = aggregate.reason;
    row.evidence = aggregate.evidence;
    row.checkedAt = aggregate.checkedAt;
    row.processed = processed;
    row.candidates = candidates;
    row.percent = candidatePercent(processed, candidates);
    row.uidStates = uidStatesOf(uids, facts, key);
    row.validDetail = stats?.validDetail ?? null;
    row.basicDetail = stats?.basicDetail ?? null;
    row.pidPages = stats?.pidPages ?? [];
    row.pageInfo = stats?.pageInfo ?? null;
  }
  return row;
}

export function projectSourceProgress({
  sourceKeys, isMain, accounts = [], facts = {}, stats = {}, anomalies = new Set(),
}) {
  return sourceKeys.map((key) => sourceRow({
    key,
    main: isMain(key),
    accounts,
    facts,
    stats: stats[key],
    anomalies,
  }));
}
