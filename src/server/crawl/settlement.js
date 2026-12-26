// PID 结算（seq 205/259 主落点 ST、202 次落点；方案 §8.4/§8.5）。
// 职责（单一实现，方案 §3.2-2「结算只经 settlement.js」）：
//   1. 完整/部分归类判定器 classifyPidPages（205：完整＝本轮处理结束时该 PID 应收录页齐全，
//      不要求全部本轮新下；至少一页本轮真实新增才归本轮新增 PID；无法核实齐全不得称完整）；
//   2. 页事实测量 workFacts（应收录页齐全的唯一实测来源＝009 work_version 行：行集＝该作品
//      已收录页，P 多页源 pages_response 枚举行集＝应收录页全集；同一 page_key 上读取
//      admission 已写入的跨来源归同证据 page_basis∈{pximg_p_url,md5_equal} 判「已重复」
//      （G-CAND-212），content_key/resolution 皆缺判「待确认」，余者按行 created_at 与轮次
//      窗口比分「本轮真实新增／以前已收录」——三项互斥、真实现测、未知标未知、不推算）；
//   3. 结算翻转 settleRound（259：可恢复期暂不结算；轮次可信终止＝rounds.closeIfIdle 唯一
//      结算位，翻转经 repository.settleRoundWorks 唯一写者）。
// 本文件不发起任何统计聚合（口径在 counters.js）、不持任何 SQL 写路径（写经 repository）。
// 依赖单向：只依赖注入的 repository 与 listVersions（platform/works/versions.js 的跨域只读
// 查询函数，方案 §3.1 crawl 允许依赖 platform），不 import crawl 其他模块。

// 本轮该 work 的 P 页事实＝一条按事件 id 单调定序的事实流（同一事实两种取值）：
//   'page_facts_pending'（取页失败，页全集待定）/ 'page_facts_known'（成功取得页全集）。
// 由 repository.recordPageFact 唯一写函数写入（engine.processRecord 与组合根补捞回调共用），
// detail.workId 指向该 work；crawl_task 经 round_id 归属本轮，更早轮事件不污染本轮结论。
// 以事件 id（非 ts）定序——同一时钟刻度内的 pending→成功先后不可判时（E02 时序），
// id 仍严格单调，不受 ts 精度影响。只读既有 repository 读面（listAllTasks／listTaskEvents），
// 不新建查询实现、不另立台账（第 3/4 项）。判「最新页事实」只在本函数族内一处。
function latestPageFactEvent(repository, workId, roundIds, factsByWork = null) {
  if (factsByWork) return factsByWork.get(workId) ?? null;
  let latest = null; // { kind, id }
  for (const task of repository.listAllTasks()) {
    if (!roundIds.has(task.round_id)) continue;
    for (const e of repository.listTaskEvents(task.id)) {
      if (e.detail?.workId !== workId) continue;
      if (e.kind !== 'page_facts_pending' && e.kind !== 'page_facts_known') continue;
      if (latest == null || e.id > latest.id) latest = { kind: e.kind, id: e.id };
    }
  }
  return latest;
}

// 页状态枚举（205/212 注入面，本文件族内收敛，不对外导出）：
// new＝本轮真实新增；previous＝同源以前已收录；duplicate＝该页带 admission 跨来源归同
// 证据（page_basis∈{pximg_p_url,md5_equal}，G-CAND-212「已重复」）；pending＝页行在册
// 但 content_key/resolution 皆缺、页身份不可核实（失败/待确认/未知——259 不计为新增）。
// 四态互斥：一个 page_key 只取一态，新增/已重复/待确认三项不重叠。
const NEW = 'new';
const PREVIOUS = 'previous';
const DUPLICATE = 'duplicate';
const PENDING = 'pending';

// 205/213 判定器（纯函数）：pages＝[{ page, state }]，totalKnown＝应收录页全集是否可核实。
// completeness：complete（本轮结束时全部应收录页已收录齐全——已重复页与以前已收录页
// 同为「已收录」，不要求全部本轮新下）｜partial（有未完成页）｜unknown（无法核实全集，
// 不得宣称完整）；newPages＝本轮真实新增页数（只数 new，已重复/以前已收录绝不冒充）；
// isRoundNew＝至少一页本轮真实新增；pendingPages＝未完成核查或收录的页号。
export function classifyPidPages({ pages, totalKnown }) {
  const list = pages ?? [];
  const newPages = list.filter((p) => p.state === NEW).length;
  const isRoundNew = newPages > 0;
  let completeness;
  if (!totalKnown) completeness = 'unknown';
  else if (list.every((p) => p.state === NEW || p.state === PREVIOUS || p.state === DUPLICATE)) completeness = 'complete';
  else completeness = 'partial';
  const pendingPages = list.filter((p) => p.state === PENDING).map((p) => p.page);
  return { completeness, newPages, isRoundNew, pendingPages };
}

// 页状态唯一权威：按 page_key 归组（同页多版本行并存 602；Y/D 单图帖及页号未定行 NULL
// → 'single'，不与 P 的 p0 冒充同页），组内读 admission 已持久化的既有事实判态，不新建
// 匹配算法。行按 id 升序到达，at(-1)＝对应页最新行（admission r5 B5 同口径）。
// 判态优先级（互斥，G-CAND-212「三项须互斥，以可信页身份及现有去重证据为准」）：
//   ① 组内存在 page_basis∈{md5_equal,pximg_p_url} 行＝跨来源归同证据（(2)a/b 的
//      merged_page 载体）→ duplicate；页归属取本源 pages_response 行（P 多页源定权威
//      页号），无则取归同行来源。
//   ② 组内所有行 content_key/resolution 皆缺＝页行在册但身份不可核实 → pending；
//   ③ 其余按最新行 created_at 与轮次窗口比分 → new／previous（G-CAND-213 旧页不冒充新增）。
function pageStatesFromRows(rows, windowStartedAt) {
  const byPage = new Map();
  for (const row of rows) {
    const page = row.page_key ?? 'single';
    if (!byPage.has(page)) byPage.set(page, []);
    byPage.get(page).push(row);
  }
  return [...byPage.entries()].map(([page, group]) => {
    const crossSource = group.find((r) => r.page_basis === 'md5_equal' || r.page_basis === 'pximg_p_url');
    if (crossSource) {
      const owner = group.find((r) => r.page_basis === 'pages_response') ?? crossSource;
      return { page, source: owner.source, state: DUPLICATE };
    }
    if (group.every((r) => r.content_key == null && r.resolution == null)) {
      return { page, source: group.at(-1).source, state: PENDING };
    }
    const latest = group.at(-1);
    return { page, source: latest.source, state: latest.created_at >= windowStartedAt ? NEW : PREVIOUS };
  });
}

export function createSettlement({ repository, listVersions }) {
  function contextForRound(roundId) {
    const factsByWork = new Map();
    for (const task of repository.listTasksByRound(roundId)) {
      for (const event of repository.listTaskEvents(task.id)) {
        if (event.kind !== 'page_facts_pending' && event.kind !== 'page_facts_known') continue;
        const workId = event.detail?.workId;
        if (workId == null) continue;
        const current = factsByWork.get(workId);
        if (current == null || event.id > current.id) factsByWork.set(workId, { kind: event.kind, id: event.id });
      }
    }
    const priorIds = new Set(repository.listPriorRecordedKeys(roundId).map(row => row.work_id));
    return { factsByWork, priorIds };
  }
  // 页事实测量（205「应收录页齐全」的唯一实测来源）。rows＝同一 work 的全部 crawl_work 行
  // （跨来源归并后同 work 多来源行共用一套页事实）；round 提供窗口起点 started_at。
  // 返回契约：{ pages, totalKnown }——实测与否由「页行在册与否 + totalKnown」单一表示，
  // 不另设布尔（第 5 项：同一事实不得多处表示）。
    // listVersions 由组合根必填注入（main.js／测试夹具同源注入 platform/works/versions.js
    // 的唯一查询实现），无未接线回退分支（第 3/4 项）。读面＝listVersions 返回的全部版本行
    // （含本轮未登记来源的更早归同行）——跨来源去重证据天然跨来源，读既有事实不新建匹配算法。
    // - 来源含 P 而无任何 P 版本行 → 页全集不可核实 → totalKnown=false（N）。
    // - 有 P 版本行：取「本轮该 work 的最新页事实」（按事件 id 定序的 pending/known 流，
    //   见 latestPageFactEvent）——最新为 pending → totalKnown=false；最新为 known、
    //   或无页事实事件 → totalKnown=true。成功事实只由生产侧写 page_facts_known，
    //   结算层不读版本行时间戳、不猜「之后是否成功」（259/G-CAND-329）。
    // - 259：未收录/待确认不计为新增；Y/D 单图帖无任何版本行＝真实事实（页身份＝作品登记
    //   本身，单页；009 对 Y·D 单图帖 page_key 为 NULL 不建页行）——该作品在更早轮次已登记
    //   →previous，否则本轮真实新增→new。
  function workFacts(rows, round, context = null) {
    const workId = rows[0].work_id;
    const sources = new Set(rows.map((r) => r.source));
    const versionRows = listVersions(workId);
    if (sources.has('P')) {
      const pVersionRows = versionRows.filter((row) => row.source === 'P');
      // N：来源含 P 而无任何 P 版本行 → 页全集不可核实（既有事实分支）。
      if (pVersionRows.length === 0) return { pages: [], totalKnown: false };
      const roundIds = new Set(rows.map((r) => r.round_id));
      const latest = latestPageFactEvent(repository, workId, roundIds, context?.factsByWork);
      // 本轮该 work 只按事实流最新一条（事件 id，单一序）判定：最新为 pending → 取页失败、
      // 页全集待定 → 不可核实；最新为 known 或无页事实事件 → 可核实。成功事实只由生产侧
      // （engine.processRecord／补捞回调）写 page_facts_known，结算层不读版本行、不猜时间戳。
      if (latest != null && latest.kind === 'page_facts_pending') {
        return { pages: [], totalKnown: false };
      }
    }
    if (versionRows.length === 0) {
      // Y/D 单图帖真事实分支：无版本行＝单页（见上注），页取态按先前登记判定。
      const prior = context ? context.priorIds.has(workId) : repository
        .listPriorRecordedKeys(rows[0].round_id)
        .some((k) => k.work_id === workId);
      return {
        pages: [{ page: 'single', source: [...sources][0], state: prior ? PREVIOUS : NEW }],
        totalKnown: true,
      };
    }
    return { pages: pageStatesFromRows(versionRows, round.started_at), totalKnown: true };
  }

  // 259 结算翻转（唯一结算位＝rounds.closeIfIdle；写路径唯一经 repository.settleRoundWorks）。
  function settleRound(roundId) {
    repository.settleRoundWorks(roundId);
  }

  return { workFacts, settleRound, contextForRound };
}
