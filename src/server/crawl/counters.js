// 统计口径（seq 197/198/199/200/210/248/320/435 主落点 C、136/137/138 服务半区；方案 §8.5）。
// 三条硬线：真实现测、未知标未知、不推算。计数只来自作品/页身份事实（crawl_work 登记行、
// settlement 页事实），不以游标差值、调用次数、命中数、文件数填充任何计数值；下载相关
// 一律不进统计（G216/G219 分离）。
// 单一实现（方案 §3.2-2「统计口径只经 counters.js」）：纯函数承载口径语义（单测注入序列），
// 工厂聚合器为唯一 REPO 读取路径；完整/部分归类只调用 settlement.js 的判定器（不复制）。
import { classifyPidPages } from './settlement.js';

// 作品身份＝009 work.id（跨源归并后的唯一去重基底；198/200「不同作品」口径）。
const workOf = (row) => row.workId;

// 197/199 去重口径：检查数按不同作品 ID 去重（同 ID 重试/恢复/再次遇到只计 1）。
// batchReliable=false（无法可靠识别本轮检查记录）→ 如实未知，不擅自累计。
export function checkedStat({ ids, batchReliable }) {
  if (!batchReliable) return { count: null, reliable: false };
  return { count: new Set(ids).size, reliable: true };
}

// 198/200 保留口径：经筛选/准入/跨源归并后本轮实际新增的不同作品＝本轮登记集合
// （按作品身份去重）减去先前已登记集合（先前已入库不算本轮新增；同 ID 重试/恢复不放大）。
// 键＝真实作品身份（work.id，跨源归并后同作品不同来源行共用同一身份——跨源不双计）。
export function retainedCount({ recorded, prior }) {
  const priorIds = new Set(prior.map(workOf));
  const unique = new Map(recorded.map((k) => [workOf(k), k]));
  return [...unique.values()].filter((k) => !priorIds.has(workOf(k))).length;
}

export function createCounters({ repository, settlement }) {
  // 聚合（round/batch 共用同一口径实现）。works＝范围内的 crawl_work 行；priorIds＝先前
  // 已登记的作品身份集合（work.id）。产出：per-source 检查/保留/新增页/已重复图片页、work
  // 级完整/部分收录作品数（跨源以 work.id 为唯一去重基底）、新增页身份集合（页级去重基底
  // ＝work:page）与未知清单。
  function withValidDetail(sources, roundIds, artistId, includePages = false) {
    // 199/203：P 详情三项事实同源（同一事件流、同一查询），未知项不附加、不以 0 代。
    const facts = repository.pixivDetailFacts?.(roundIds, artistId);
    if (facts == null) return sources;
    const known = {};
    if (facts.validDetail != null) known.validDetail = facts.validDetail;
    if (facts.basicDetail != null) known.basicDetail = facts.basicDetail;
    if (includePages && facts.pidPages?.length) known.pidPages = facts.pidPages;
    if (facts.pageInfo != null) known.pageInfo = facts.pageInfo;
    if (Object.keys(known).length > 0) sources.P = { ...sources.P, ...known };
    return sources;
  }

  function metricsFor(works, round, priorIds, context = null) {
    // per-source：检查＝本轮登记行去重；保留＝减先前已登记。
    const bySource = new Map();
    for (const w of works) {
      if (!bySource.has(w.source)) bySource.set(w.source, []);
      bySource.get(w.source).push(w);
    }
    const sources = {};
    // [选择](c) E01 归属口径：facts.pages 的页属主 p.source 可能是本轮未登记来源
    // （跨来源归同：历史 P 页 + 本轮仅 Y 登记）。按 G-CAND-212「以可信页身份及现有去重
    // 证据为准」该数归页属主；仅为确有页事实的属主按事实补一条来源条目，不预填全部可能
    // 来源（禁止无事实来源的空条目）。补出的条目 checked/retained＝0 是真实事实（本轮该
    // 来源 0 登记行），非伪造；数不丢弃（G-CAND-329 口径准确）。见 r10 报告 E01。
    const ensureSource = (source) => {
      if (sources[source] == null) {
        sources[source] = {
          checked: 0,
          retained: 0,
          completeWorks: 0,
          partialWorks: 0,
          pendingPages: 0,
          dupPages: 0,
          newPages: 0,
        };
      }
      return sources[source];
    };
    for (const [source, rows] of bySource) {
      const checked = checkedStat({ ids: rows.map((r) => r.work_id), batchReliable: true }).count;
      sources[source] = {
        checked,
        retained: retainedCount({ recorded: rows.map((r) => ({ workId: r.work_id })), prior: [...priorIds].map((id) => ({ workId: id })) }),
        // 315/G-CAND-212/329：来源卡之外的完整详情需要来源级完整/部分作品数、待确认图片页
        // 数与「已重复图片页」（同取 facts.pages 页级事实、按 p.source 归属；与 newPages 同源，
        // 不新增第二套完整度/页计数口径）。
        // G-CAND-329：已核实为该来源 0 页时须给确定数 0，不可核实才置 null（见下方
        // unverifiableSources）。四个数值计数同源初始化，newPages 不缺位。
        completeWorks: 0,
        partialWorks: 0,
        pendingPages: 0,
        dupPages: 0,
        newPages: 0,
      };
    }
    // work 级：同一 work 的全部行共用一套页事实（跨源归并后的作品身份＝work.id）。
    const byWork = new Map();
    for (const w of works) {
      if (!byWork.has(w.work_id)) byWork.set(w.work_id, []);
      byWork.get(w.work_id).push(w);
    }
    let completeWorks = 0;
    let partialWorks = 0;
    const pageKeys = new Set();
    const pagesBySource = new Map();
    const dupPagesBySource = new Map();
    const unknown = [];
    // E08：来源内含不可核实作品时，该来源的完整/部分/待确认页数与已重复图片页一并不成立
    // （不以 0 冒充确证零；与整轮 workCounts 同一「未知不以 0 代」口径）。未知作品数
    // 本身不单列——G-CAND-217/D013 禁止在来源成果区新增「总页数未知作品数」这类汇总指标。
    const unverifiableSources = new Set();
    for (const [workId, rows] of byWork) {
      const facts = settlement.workFacts(rows, round, context);
      const workSources = new Set(rows.map((r) => r.source));
      if (!facts.totalKnown) {
        unknown.push({ workId, what: 'pages', reason: 'pending_or_unverified' });
        for (const src of workSources) unverifiableSources.add(src);
        continue; // 页全集不可核实：不计新增、不判完整（205-3/259——未知不以 0 代）
      }
      const cls = classifyPidPages(facts);
      if (cls.isRoundNew) {
        if (cls.completeness === 'complete') {
          completeWorks += 1;
          for (const src of workSources) sources[src].completeWorks += 1;
        } else if (cls.completeness === 'partial') {
          partialWorks += 1;
          for (const src of workSources) sources[src].partialWorks += 1;
        }
      }
      // newPages 与 dupPages 同取 facts.pages 这一份页级事实、按 p.source 归属，不另起第二套
      // 口径、不按 checked−newPages 推算：new＝本轮真实新增页；duplicate＝该页带 admission
      // 跨来源归同证据（page_basis∈{pximg_p_url,md5_equal}）＝G-CAND-212「已重复图片页」。
      // 判态唯一权威在 settlement.pageStatesFromRows；previous（同源旧页）与 pending（页身份
      // 不可核实）都不冒充已重复，也不计入新增（三项互斥）。
      for (const p of facts.pages) {
        if (p.state === 'new') {
          pageKeys.add(`${workId}:${p.page}`);
          pagesBySource.set(p.source, (pagesBySource.get(p.source) ?? 0) + 1);
        } else if (p.state === 'duplicate') {
          dupPagesBySource.set(p.source, (dupPagesBySource.get(p.source) ?? 0) + 1);
        } else if (p.state === 'pending') {
          // 待确认页按页属主 p.source 归属，不按 workSources 广播（p4 属主是 P，Y 不得记 1）。
          // cls.pendingPages 仍由 classifyPidPages 给出、供完整度判定，不删。
          ensureSource(p.source).pendingPages += 1;
        }
      }
    }
    for (const [source, n] of pagesBySource) ensureSource(source).newPages = n;
    for (const [source, n] of dupPagesBySource) ensureSource(source).dupPages = n;
    for (const src of unverifiableSources) {
      sources[src].completeWorks = null;
      sources[src].partialWorks = null;
      sources[src].pendingPages = null;
      sources[src].dupPages = null;
      // 仅当该来源没有任何已核实的新增页实测才把 newPages 置未知；已有实测的真实数字
      // 不抹平（G-CAND-329 口径准确）。无实测的不可核实来源仍承载 null，不以 0 代未知。
      if (!pagesBySource.has(src)) sources[src].newPages = null;
    }
    // r3 E6 单一表示：可信性判断（unknown.length）只在 metricsFor 这一处——返回值即最终
    // 值：未知时 workCounts/newPageTotal 一并 null（不以已核实子集整数冒充，320/435「未知
    // 不以 0 代」），全部可核实才给确定数（含真实 0）。roundSnapshot/batchMetrics 只读本
    // 来源，不再各写一遍判空（同一事实不得多处表示，第 5 项）。
    const unverifiable = unknown.length > 0;
    return {
      sources,
      workCounts: unverifiable ? { completeWorks: null, partialWorks: null } : { completeWorks, partialWorks },
      newPageTotal: unverifiable ? null : pageKeys.size,
      unknown,
    };
  }

  return {
    // 210/259 时序读面：进行中/可恢复期 PID 的成果不入本轮汇总（只聚合 settlement='settled'
    // 行）；待结算数如实呈现（summaryFinal=false 时不误作真实 0）。
    // 136/138/313：统计范围可限定到真实画师——单画师任务不得消费整轮（跨画师）数字。
    // artistId 为空＝整轮口径（批次汇总仍用整轮）。
    roundMetrics(roundId, { artistId = null } = {}) {
      const round = repository.getRound(roundId);
      if (!round) return null;
      const scopedWorks = (rows) => (artistId == null ? rows : rows.filter((w) => w.artist_id === artistId));
      const settled = scopedWorks(repository.listSettledWorks(roundId));
      const priorIds = new Set(repository.listPriorRecordedKeys(roundId).map((k) => k.work_id));
      const { sources } = metricsFor(settled, round, priorIds, settlement.contextForRound(roundId));
      const pendingBySource = {};
      const settledRowIds = new Set(settled.map((r) => r.id));
      for (const w of scopedWorks(repository.listWorksByRound(roundId))) {
        if (settledRowIds.has(w.id)) continue;
        pendingBySource[w.source] = (pendingBySource[w.source] ?? 0) + 1;
      }
      return {
        roundId,
        batchId: round.batch_id,
        status: round.status,
        sources: withValidDetail(sources, [roundId], artistId, artistId != null),
        pendingCounts: pendingBySource,
        summaryFinal: Object.keys(pendingBySource).length === 0,
      };
    },

    // 207/320 轮终快照：本轮结束时全部可核实指标直出（每轮一份、只追加不改写）。
    // 跨源作品数以 work.id 去重基底给出（completeWorks/partialWorks）；页合计只在页身份
    // 可核实范围内去重；未知项如实列明（不以 0 代未知）。
    // 313/330：快照同时保留每画师切片——单画师任务的历史轮次只读自己那一份（E02），
    // 整轮汇总仍读顶层（207/320）。切片与顶层同一次 metricsFor 计算，不建第二套口径。
    roundSnapshot(roundId, { now, artistId = null } = {}) {
      const round = repository.getRound(roundId);
      if (!round) return null;
      const allWorks = repository.listWorksByRound(roundId);
      const priorIds = new Set(repository.listPriorRecordedKeys(roundId).map((k) => k.work_id));
      const works = artistId == null ? allWorks : allWorks.filter((w) => w.artist_id === artistId);
      const context = settlement.contextForRound(roundId);
      const { sources, workCounts, newPageTotal, unknown } = metricsFor(works, round, priorIds, context);
      const artists = {};
      // 只有轮终落库需要全体切片，单任务读面只消费目标画师统计。
      if (artistId == null) {
        const byArtist = new Map();
        for (const w of allWorks) {
          if (!byArtist.has(w.artist_id)) byArtist.set(w.artist_id, []);
          byArtist.get(w.artist_id).push(w);
        }
        for (const task of repository.listTasksByRound(roundId)) {
          if (!byArtist.has(task.artist_id)) byArtist.set(task.artist_id, []);
        }
        for (const [id, rows] of byArtist) {
          const slice = metricsFor(rows, round, priorIds, context);
          artists[id] = {
            sources: withValidDetail(slice.sources, [roundId], id),
            workCounts: slice.workCounts,
            newPages: slice.newPageTotal,
            unknown: slice.unknown,
          };
        }
      }
      return {
        artists,
        batchId: round.batch_id,
        kind: round.kind,
        takenAt: now,
        sources: withValidDetail(sources, [roundId], artistId),
        // 320：workCounts/newPages 直读 metricsFor 单一来源（未知→null 已在来源处处理，
        // 不重复判空）。
        workCounts,
        newPages: newPageTotal,
        unknown,
        totals: { crossSourceWorkCount: 'deduped-by-work-id' },
      };
    },

    // 248/435 批次口径：同一可靠身份批次的跨轮去重累计——同作品/同页跨轮只计一次；
    // 昨天已结束的其他真实批次不混入（先前集合取批次之外更早登记）；批次身份只取
    // crawl_round.batch_id（不凭空生成）。435 三指标按 seq 323 配置顺序：①新收录图片页（页）
    // ②完整收录作品（个）③部分收录作品（个），统计对象＝整个批次；不可信算出为 null 不代 0。
    batchMetrics(batchId, { artistId = null } = {}) {
      const rounds = repository.listRoundsByBatch(batchId);
      if (rounds.length === 0) return null;
      const allWorks = repository.listWorksByBatch(batchId);
      // 342—345/347：成果页画师组内明细只消费该画师在本批次的真实统计（与整轮/整批次
      // 同一 metricsFor 口径，不另建第二套汇总）。
      const works = artistId == null ? allWorks : allWorks.filter((w) => w.artist_id === artistId);
      const priorIds = new Set(
        rounds.flatMap((r) => repository.listPriorRecordedKeysOutsideBatch(r.id, batchId)).map((k) => k.work_id),
      );
      // 批次窗口起点＝批次首轮开始（同批次跨重启续跑共用一个窗口，248）。
      const window = { started_at: Math.min(...rounds.map((r) => r.started_at)) };
      const { sources, workCounts, newPageTotal, unknown } = metricsFor(works, window, priorIds);
      return {
        batchId,
        roundIds: rounds.map((r) => r.id),
        sources: withValidDetail(sources, rounds.map((r) => r.id), artistId),
        workCounts,
        unknown,
        // 435 三 KPI 由 workCounts/newPageTotal 派生（可信性判断唯一在 metricsFor，无第二处
        // unknown.length 判空；未知→null 与 workCounts 同一表示）。
        kpis: {
          newPages: newPageTotal,
          completeWorks: workCounts.completeWorks,
          partialWorks: workCounts.partialWorks,
        },
      };
    },
  };
}
