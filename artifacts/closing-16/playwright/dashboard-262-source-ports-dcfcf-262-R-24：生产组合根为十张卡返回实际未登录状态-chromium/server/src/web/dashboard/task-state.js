// S04 抓取任务内页纯状态机（§3.2-2 / §6.1：领域可脱离 UI 测试；所有开合/排序/合并规则
// 只在本文件实现一次，组件只消费结果）。无 DOM、无 Vue、无网络依赖，unit 直接跑。
// 对应 seq：131/260/272（筛选）、287—289（主组）、290—298/311/312（来源次级）、
// 299—312（失败恢复时间线）、313—319（最近一轮来源卡）、326—330（更早历史）、
// 321—325/432（整轮 KPI）、278—285（分栏与窄屏）。

export const MAIN_GROUPS = ['progress', 'failure', 'lastRound', 'history'];
export const SOURCE_PRIORITY = ['Y', 'P', 'D'];

// 278/279/284：分栏比例＝左栏占比。35%/65% 为默认；可拖动范围只按「两栏内容可读可操作」
// 自适应约束（不写死像素下限），此处以占比上下界表达，与像素无关。
export const DEFAULT_SPLIT_RATIO = 0.35;
const MIN_RATIO = 0.2;
const MAX_RATIO = 0.8;

export function clampRatio(value) {
  // ui_prefs.get() 无记录返回 null，空/空白串也非有效比例；Number(null/'')===0 会被误钳到下限。
  if (value == null || (typeof value === 'string' && value.trim() === '')) return DEFAULT_SPLIT_RATIO;
  const r = Number(value);
  return Number.isFinite(r) ? Math.min(MAX_RATIO, Math.max(MIN_RATIO, r)) : DEFAULT_SPLIT_RATIO;
}

// 283/284：宽屏双栏 / 窄屏列表→详情二级视图。阈值取「两栏能否保持可读」的自适应判定，
// 不是产品决定里锁死的像素值；窄屏详情内部模块顺序仍按正常分组顺序。
export function isNarrow(widthPx, minColumnPx = 320) {
  return Number.isFinite(widthPx) && widthPx < minColumnPx * 2;
}

// 131/260/272/286：默认清单（需关注＋滚动 24h 最近完成）与筛选/搜索。
// statusFilter='default' 用服务端默认集合；'all' 或具体状态键走全量集合（不因默认筛选被删）。
export function filterTasks({ defaultTasks, allTasks, statusFilter = 'default', search = '' }) {
  const base = statusFilter === 'default' ? defaultTasks : allTasks;
  const byStatus = statusFilter === 'default' || statusFilter === 'all'
    ? base
    : base.filter((t) => t.status === statusFilter);
  const needle = String(search).trim().toLowerCase();
  if (!needle) return byStatus;
  return byStatus.filter((t) => String(t.artistName ?? '').toLowerCase().includes(needle));
}

// 287（G301）：右侧主分组手风琴——同时最多一组；点另一组新开旧关；再点当前组收起（允许全收起）。
export function toggleMainGroup(current, clicked) {
  if (!MAIN_GROUPS.includes(clicked)) return current;
  return current === clicked ? null : clicked;
}

// 288/289（G302/G303）：改选真实任务时继承「正在查看的分组类型」；若本就没有任何展开组
// （首次选择或已全部收起）则保持全收起。两者只是同一 current 的两种输入，不新增分支判定。
export function mainGroupAfterTaskSwitch(current) {
  return current;
}

// 290/291/294/295/297/309：可信异常来源按 Y>P>D 选一个（只认 hasAnomaly 的真实来源，
// 未知/空字段/旧采样不编造成异常）。无可信异常返回 null＝次级来源默认全收起。
export function firstAnomalySource(sources) {
  for (const key of SOURCE_PRIORITY) {
    if (sources.some((s) => s.key === key && s.hasAnomaly === true)) return key;
  }
  return null;
}

// 290/291/305：用户首次打开来源进度主组时的次级初始态。
export function initialSourceOpen(sources) {
  return firstAnomalySource(sources);
}

// 292/293/306/307/308：次级来源手动单开——点新来源替换旧来源；再点当前来源收起到零。
export function toggleSource(current, clicked) {
  return current === clicked ? null : clicked;
}

// 297/298/311/312（G311 B＞A / G312）：切画师/任务时，先按新任务可信异常 Y>P>D 决定；
// 无异常才沿用上一任务已展开来源（须在新任务真实存在）；都不满足则全部收起。
export function sourceAfterTaskSwitch(previous, sources) {
  const anomaly = firstAnomalySource(sources);
  if (anomaly !== null) return anomaly;
  if (previous !== null && sources.some((s) => s.key === previous)) return previous;
  return null;
}

// 306（G306[1] 单开，局部更具体 Locked 优先于 G350[1]）＋ 297/298/311/312：
// 「当前任务及来源进度」的展开键是**单值**，Y/P/D 与低频来源共用——同一时刻最多展开一个次级来源。
// 跨任务时低频来源子详情按 G352 一律收起（不继承）；主来源仍按异常优先→同类继承→全收起。
// 只把「可继承的前值」归一化后交给 sourceAfterTaskSwitch，异常优先级不在本函数重复实现。
export function progressSourceAfterTaskSwitch(previous, sources) {
  const inheritable = previous !== null
    && sources.some((s) => s.main === true && s.key === previous)
    ? previous
    : null;
  return sourceAfterTaskSwitch(inheritable, sources);
}

// 294/295/308/309/310（G308/G309/G310）：运行中新可信异常到达。
// 用户正手动查看某来源 → 不抢占，保持原状（294/308）；全收起且无人查看时 → 自动开一个
// 异常来源（295/309）；不自动滚动由渲染层保证（296/310），本函数只决定展开键。
export function sourceAfterNewAnomaly(current, manuallyViewing, sources) {
  if (manuallyViewing || current !== null) return current;
  return firstAnomalySource(sources);
}

// 299/306—312（G313/G320—G326）：跨来源统一时间线，外层按顶层事件真实发生时间倒序；
// 已确认恢复的同一故障链（chainId）把失败/重试/恢复合并为一条顶层「恢复」条目，
// 按真实恢复确认时间参加倒序，内部步骤按真实发生时间正序；未配对失败仍独立。
// 底层每条原始证据保留在 steps/detail 中，不删除、不去重、不伪造恢复。
export function orderTimeline(events) {
  const chains = new Map();
  const top = [];
  for (const e of events) {
    if (e.kind === 'recovery' && e.chainId != null) {
      chains.set(e.chainId, { recovery: e, steps: [] });
    } else {
      top.push(e);
    }
  }
  const standalone = [];
  for (const e of top) {
    const chain = e.chainId != null ? chains.get(e.chainId) : null;
    if (chain) chain.steps.push(e);
    else standalone.push(e);
  }
  for (const chain of chains.values()) {
    // 308（G322）：内部步骤＝首次失败→历次重试/再失败→最终确认恢复（恢复也是内部一步）；
    // 全部按真实发生时间正序，不虚构、不去重。firstFailedAt 仍取首个失败步（无失败步为 null）。
    chain.steps.sort((a, b) => a.ts - b.ts || a.id - b.id);
    const steps = [...chain.steps, chain.recovery].sort((a, b) => a.ts - b.ts || a.id - b.id);
    standalone.push({
      ...chain.recovery,
      kind: 'recovery',
      merged: true,
      steps,
      firstFailedAt: chain.steps.length ? chain.steps[0].ts : null,
      confirmedAt: chain.recovery.ts,
    });
  }
  return standalone.sort((a, b) => (b.confirmedAt ?? b.ts) - (a.confirmedAt ?? a.ts) || b.id - a.id);
}

// 307（G-CAND-307）：跨来源时间线展开状态的唯一权威身份键。只有「已合并的恢复条目」
// 按同一真实故障链绑定（chainId），未合并条目（含尚未恢复的失败）一律按独立事件 id——
// 同一时刻最多展开一条（307-09）。合并后恢复事件 id 变化时展开态按链身份承接，迁移由
// eventAfterNewEvent 完成；组件只消费键，不按 e.id／e.merged 另立第二套判定。
export function timelineKey(e) {
  return e.merged === true && e.chainId != null ? `chain:${e.chainId}` : `event:${e.id}`;
}

// 300—305/301/314/315（G314/G315/G318）：事件详情单开——点新事件先收旧再开新；
// 再点当前事件收起到零。同任务新增事件不抢占已展开旧事件，返回原键。
export function toggleEvent(current, clicked) {
  return current === clicked ? null : clicked;
}

// 307（G-CAND-307）：同任务新增事件后的展开态承接（组件把 ordered＝orderTimeline 结果一并传入，
// 迁移判定只在本文件实现一次）。键由 timelineKey 唯一产生，故只有 null／event:<id>／chain:<id> 三态：
//   - null → 不自动展开（307-07）；
//   - event:<失败id> 仍是顶层独立条目 → 保持（307-08：无关链恢复合并与我无关）；
//   - event:<失败id> 已被并入某合并条目 → 迁移为 chain:<chainId>（307-02，不随 id／行索引漂移）；
//   - chain:<chainId> 的合并条目仍在场 → 保持；条目已不存在 → 收起。
export function eventAfterNewEvent(current, ordered) {
  if (current == null) return null;
  if (current.startsWith('chain:')) {
    const chainId = current.slice('chain:'.length);
    return ordered.some((e) => e.merged === true && e.chainId === chainId) ? current : null;
  }
  const id = Number(current.slice('event:'.length));
  if (ordered.some((e) => e.merged !== true && e.id === id)) return current;
  const merged = ordered.find((e) => e.merged === true && e.steps.some((s) => s.id === id));
  return merged == null ? null : timelineKey(merged);
}

// 303/317（G316/G317）：首次打开或跨任务切换后，全部事件详情收起（只显摘要）。
export function eventAfterTaskSwitch() {
  return null;
}

// 313—319/331/332/333（G331/G332/G333）：最近一轮来源卡通栏详情单开，点新替换旧，
// 再点当前收起；跨任务切换时新任务存在该来源才继承，否则全收起。
export function toggleLastRoundSource(current, clicked) {
  return current === clicked ? null : clicked;
}

export function lastRoundSourceAfterTaskSwitch(current, sourceKeys) {
  return current !== null && sourceKeys.includes(current) ? current : null;
}

// 326—330/328/329（G342/G343/D006/D007）：历史轮次允许多开；再点同轮只收该轮；
// 切画师/任务或切历史页码后全部收起。返回新数组（不改入参，方便单测与响应式）。
export function toggleHistoryRound(openRounds, roundId) {
  return openRounds.includes(roundId)
    ? openRounds.filter((id) => id !== roundId)
    : [...openRounds, roundId];
}

export function historyAfterTaskSwitch() {
  return [];
}

export function historyAfterPageChange() {
  return [];
}

// 244/249（D005）：历史轮次每页 20 轮，客户端切页（服务端已按真实开始时间倒序直出，
// 不新增分页参数、无额外历史内部滚动框）。页数 ≤1 时组件不渲染页码条，不产生「无数据页码」。
// 页码从 1 起；切任务/画师重置到第 1 页（与 openRounds 收起合流，不新建第二套状态）。
export const HISTORY_PAGE_SIZE = 20;
export function historyPageCount(rounds) {
  return Math.ceil(rounds.length / HISTORY_PAGE_SIZE);
}
export function historyPageRounds(rounds, page) {
  return rounds.slice((page - 1) * HISTORY_PAGE_SIZE, page * HISTORY_PAGE_SIZE);
}
export function historyPageAfterTaskSwitch() {
  return 1;
}

// 321—325/336—339/432（G335—G339/G453）：整轮三个固定重点指标卡。
// 缺可信数据（value===null）保留卡位并显示未知/待核实，不填 0、不补位、不隐藏。
export function kpiDisplay(kpis, labels) {
  return kpis.map((kpi) => ({
    key: kpi.key,
    label: labels[kpi.key]?.label ?? kpi.key,
    unit: labels[kpi.key]?.unit ?? '',
    text: kpi.value == null ? '未知/待核实' : String(kpi.value),
  }));
}
