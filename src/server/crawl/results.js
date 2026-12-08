// 341—347/362—368/378—384/430 成果页取数唯一出口（方案 §5.1、§8.9 先筛后分页链）。
// 职责：当前批次参与画师集合（crawl_participation）→ 来源 OR 筛选 → 文本多词 AND（SM）→
// 稳定画师顺序 → 筛后集合按 20/页分页 → 每组带 counters 单一口径的真实统计。
// 客户端只发送 q/sources/page 并呈现载荷，不本地匹配、不本地切页（§11 P1）。
// 依赖单向：只读注入的 repository / counters / 身份只读函数；不写任何表（S04 只读纪律）。
import { matchesTerms, splitTerms } from '../search-match.js';
import { orderSourceKeys, isMainSource } from './source-order.js';

// 366 D012=B：筛后集合每页 20 位（页码从 1 起；不存在页号钳到有效范围）。
const PAGE_SIZE = 20;

// 243-05/SR-B06：统计口径文字单一权威表述（随 overview 下发，UI 原样呈现、不在组件内重写第二份）。
// 只算按批次可信去重的新增 PID／新增图片；明确排除三类易被冒充的计数。
const RESULTS_CALIBER = '按批次可信去重的新增 PID／新增图片；不含原图下载量、HTTP 请求次数、缓存使用数';

export function createResults({ repository, counters, artistName, artistOrder, artistFacts, sourceOptions }) {
  // 350/351/353/354/355：画师合法搜索字段＝真实显示名＋有效别名＋已有合法账号（UID/显示名）。
  // 字段类别保留到匹配函数：拼音派生只对真实中文显示名生效，别名与合法账号只走普通包含
  // （354/355 授权边界；不靠拼接后猜字段类别）。身份域只读经组合根注入，不另建账号/别名表。
  function fieldsOf(artistId) {
    const facts = artistFacts(artistId);
    const texts = [facts.name, ...facts.aliases];
    for (const account of facts.accounts) texts.push(account.accountUid, account.displayName);
    return {
      texts: texts.filter((value) => value != null && value !== ''),
      pinyinNames: facts.name == null || facts.name === '' ? [] : [facts.name],
    };
  }

  function groupOf(batchId, artistId, participated) {
    // 342—345：画师组内明细＝该画师在本批次的真实统计（counters 同一 metricsFor 口径）。
    const metrics = counters.batchMetrics(batchId, { artistId });
    const sourceKeys = new Set(participated);
    for (const key of Object.keys(metrics?.sources ?? {})) sourceKeys.add(key);
    const sources = orderSourceKeys([...sourceKeys])
      .map((key) => {
        const row = metrics?.sources?.[key] ?? {};
        return {
          key,
          // 332：主/其他判定由服务端唯一给出，UI 只按此标记分区（不再自带 Y/P/D 白名单）。
          main: isMainSource(key),
          ...(key === 'P' ? { validDetail: row.validDetail ?? null } : {}),
          checked: row.checked ?? null,
          retained: row.retained ?? null,
          newPages: row.newPages ?? null,
          completeWorks: row.completeWorks ?? null,
          partialWorks: row.partialWorks ?? null,
          pendingPages: row.pendingPages ?? null,
          dupPages: row.dupPages ?? null,
        };
      });
    return {
      artistId,
      name: artistName(artistId),
      // 340：摘要与明细共用 source-order 的完整比较，二者不会出现两种来源序。
      participated: orderSourceKeys(participated),
      // 343：摘要＝本批次可核实简洁成果；未知保留 null（不以 0 代）。
      summary: {
        newPages: metrics?.kpis?.newPages ?? null,
        completeWorks: metrics?.workCounts?.completeWorks ?? null,
        partialWorks: metrics?.workCounts?.partialWorks ?? null,
      },
      sources,
    };
  }

  return {
    list({ sources = [], q = '', page = 1 } = {}) {
      const batchId = repository.latestBatchId();
      // 362：来源筛选候选＝正式接入且已验收的真实来源登记（未验收 K 不入候选）。
      // 340：候选顺序的唯一权威＝source-order 的完整比较（登记序→来源键）；路由不再自带排序。
      const optionByKey = new Map(sourceOptions().map((option) => [option.key, option]));
      const available = orderSourceKeys([...optionByKey.keys()]).map((key) => optionByKey.get(key));
      const empty = {
        batchId: null,
        page: 1,
        pageSize: PAGE_SIZE,
        total: 0,
        pageCount: 0,
        sourceOptions: available,
        // 243-04/SR-B06：无可信批次时范围/口径/来源如实给未知态，不编造合计、不以 0 冒充。
        overview: { kpis: [], pixiv: null, verifiedAt: null, scope: null, caliber: null, sources: [] },
        groups: [],
      };
      if (batchId == null) return empty;

      // 347：参与集合只来自真实参与记录（未参与者不入列，不以 0 伪造参与）。
      const participation = repository.listParticipation(batchId);
      const byArtist = new Map();
      for (const row of participation) {
        if (!byArtist.has(row.artist_id)) byArtist.set(row.artist_id, new Set());
        byArtist.get(row.artist_id).add(row.source);
      }
      // 243-05/SR-B06：overview 真实任务范围／来源。范围＝真实批次身份＋该批次唯一真实轮次
      //（crawl_round.batch_id UNIQUE，listRoundsByBatch 返回该轮）＋真实参与 (画师,来源) 记录数；
      // 来源＝真实参与记录去重后的来源枚举（复用 participation/byArtist，不二次查询）。
      const rounds = repository.listRoundsByBatch(batchId);
      const sourceKeys = new Set();
      for (const keys of byArtist.values()) for (const key of keys) sourceKeys.add(key);
      const overviewSources = orderSourceKeys([...sourceKeys]);
      const scope = {
        batchId,
        roundId: rounds[0].id,
        taskScopes: participation.length,
      };

      // 346：画师一级分组按既有画师列表稳定顺序（继承 artistOrder，不按抓取活动时间重排）。
      const order = artistOrder();
      const orderedIds = order.filter((id) => byArtist.has(id));
      for (const id of byArtist.keys()) if (!order.includes(id)) orderedIds.push(id);

      // 364/365：来源多选 OR（任一选中来源有真实参与记录即保留）。
      const selected = [...new Set(sources.map(String).filter(Boolean))];
      let ids = selected.length === 0
        ? orderedIds
        : orderedIds.filter((id) => selected.some((key) => byArtist.get(id).has(key)));

      // 361/365：文本多词 AND（每词可命中同一画师的不同合法字段）。
      const terms = splitTerms(q);
      if (terms.length > 0) ids = ids.filter((id) => matchesTerms(fieldsOf(id), terms));

      const total = ids.length;
      const pageCount = Math.ceil(total / PAGE_SIZE);
      // SUP-04/SUP-10：任一有效页直达；页号超范围钳到末页；不产生第 0 页/空白页。
      const requested = Number(page);
      const wanted = Number.isInteger(requested) ? requested : 1;
      const current = Math.min(Math.max(1, wanted), Math.max(1, pageCount));
      const slice = ids.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

      // 341/431：整批次可信总览（counters 批次口径）；445：最近可信核实时间只取真实快照时刻。
      const batch = counters.batchMetrics(batchId);
      // 219（SC03=A）：P 本轮成果主展示层＝新增 PID 合计与新收录图片；完整/部分 PID 邻近次级。
      // 只取 P 的真实统计（不跨来源混合求和、不混入 Y 游标或下载计数）；合计需两项都可信，
      // 任一未知则合计未知（不以部分和冒充）。P 未参与时整块为 null（如实未知）。
      const pixivSource = batch?.sources?.P ?? null;
      const pixiv = pixivSource == null ? null : {
        newPidTotal: pixivSource.completeWorks != null && pixivSource.partialWorks != null
          ? pixivSource.completeWorks + pixivSource.partialWorks
          : null,
        completeWorks: pixivSource.completeWorks ?? null,
        partialWorks: pixivSource.partialWorks ?? null,
        newImages: pixivSource.newPages ?? null,
      };
      return {
        batchId,
        page: current,
        pageSize: PAGE_SIZE,
        total,
        pageCount,
        sourceOptions: available,
        overview: {
          kpis: [
            { key: 'newPages', value: batch?.kpis?.newPages ?? null },
            { key: 'completeWorks', value: batch?.kpis?.completeWorks ?? null },
            { key: 'partialWorks', value: batch?.kpis?.partialWorks ?? null },
          ],
          pixiv,
          verifiedAt: repository.latestStatTakenAt(batchId),
          scope,
          caliber: RESULTS_CALIBER,
          sources: overviewSources,
        },
        groups: slice.map((id) => groupOf(batchId, id, byArtist.get(id))),
      };
    },
  };
}
