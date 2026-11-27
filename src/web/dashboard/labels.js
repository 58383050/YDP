// S04 状态短标签唯一出处（§3.2-2 / §6.1：单一实现点；M3 端口监控与运行状态用词落此，
// M4 只追加任务页用词、不重建）。所有面向用户的固定用词/短句只在本文件表示，
// 组件不内联第二份文案（同一事实单处表示，最高要求 5）。
// 服务端聚合（port-observer-query.js）只产出状态键，本文件承载键→用词映射。

// 269/270：四内页正式名称（一对一内容映射，不得替换为网络监控/任务进度/收录成果/程序状态）。
export const TABS = [
  { key: 'ports', label: '端口监控' },
  { key: 'tasks', label: '抓取任务' },
  { key: 'results', label: '抓取成果' },
  { key: 'runtime', label: '运行状态' },
];

// 213：端口实际状态（未配置/未启用两态缺池可读面（P10），如实并入 no-data/unknown，
// 不冒充；239 可验证不足＝待确认）。
export const PORT_STATUS = {
  'no-data': '无可信数据',
  pending: '待确认',
  running: '运行中',
  idle: '空闲',
  cooldown: '冷却',
  unknown: '未知',
};

// 226(1)：网络连接状态四态（不以「近期没有请求」或历史成功臆断）。
export const NODE_STATE = {
  reachable: '可连接',
  unreachable: '不可连接',
  unknown: '当前未知',
};

// 227(NH01)：Pixiv 访问可用性（与节点连通相互独立，节点通≠Pixiv 正常）。
export const PIXIV_STATE = {
  ok: '正常',
  limited: 'Pixiv 限流处理中',
  error: '访问异常',
  unreachable: '不可连接',
  unknown: '当前未知',
};

// 235（PT18）：节点身份三态（本批无节点映射事实源 → 常态「当前节点未知」；
// 不得把拟切换节点、历史节点或端口号 7912 误当当前上游节点）。
export const NODE_UNKNOWN = '当前节点未知';
export const nodeLastKnown = (alias) => `最后已知节点 ${alias}（数据已过期）`;

// 228（NH02）：主卡紧凑双事实短句＝节点连接 · Pixiv 访问（两项独立事实并列，不融合真假；
// 无法验证项写未知不代「在线」）。
export const joinDualState = (nodeText, pixivText) => `${nodeText} · ${pixivText}`;

// 222/236（PT08/PT19）：切换 L 级展示文案（四级互斥；L0 只有选口结果不得出现
// 「路由已切换」「新节点请求待验证」——反例甲；L2 无节点映射证据不得写
// 「新节点请求已验证」——反例乙）。
export const SWITCH_STAGE = {
  unknown: '切换结果未知/切换中',
  'switched-pending': '路由已切换 · 新节点请求待验证',
};
export const switchOkText = (port) => `代理入口 ${port} 请求成功`;
export const switchFailedText = '切换后请求失败';

// 234（PT17=B）：429 恢复提示与切换结果四态。
export const RECOVERED_429 = '已恢复 · 最近出现429';
export const SWITCH_RESULT_429 = {
  switched: '节点切换成功',
  none: '未切换节点／等待后恢复',
  failed: '切换失败',
  pending: '切换中／结果未知',
};

// 226(2)/229/230（NH03/NH04）：抓取频率异常标识与恢复标记。
export const FREQUENCY_ABNORMAL = '抓取频率异常';
export const FREQUENCY_RECOVERED = '已恢复';

// 232（PT15）：零请求直示与未采集态（未知不伪装 0；空闲 0 不是故障/异常）。
export const ZERO_REQUEST = '近5分钟0次抓取请求';
export const NO_SAMPLE = '未知／未采集';

// 219（PT07）：过期标识与最后更新时间说明。
export const STALE = '数据已过期';
export const LAST_UPDATE = '最后更新';

// 215/220：时间窗说明用词（PT09=C 两口径唯一文案）。
export const WINDOW_NOTE = '近5分钟';
export const RUN_NOTE = '本次运行';
export const INFLIGHT_NOTE = '在途';
export const QUEUED_NOTE = '排队';

// 241（PT25）：三信息区标题。
export const SECTION_NETWORK = '网络状态';
export const SECTION_REQUESTS = '抓取请求';
export const SECTION_ERRORS = 'HTTP 错误与恢复';

// 227/235：隔离与出口事实用词（代理入口与出口 IP 另列，不参与节点身份判定）。
export const ENTRY_NOTE = '代理入口';
export const EXIT_NOTE = '出口 IP';
export const ISOLATION_STATE = {
  unique: '出口独立',
  shared: '出口与他人账号共享（冲突）',
  unknown: '出口未核验',
};

// 247（PT29）：其他来源分组空态（无真实逐口数据时不生成虚假端口卡）。
export const OTHER_GROUP = '其他来源';
export const OTHER_EMPTY = '其他来源：暂无可监控端口';

// 134/263：运行状态页用词（缓存命中术语维持原文 263(4)；命中≠本地封面/新请求/已收录/下载成功）。
export const RUNTIME_REQUESTS = '请求计数';
export const RUNTIME_REQUESTS_NOTE = '请求次数不等于作品或图片数量';
export const RUNTIME_SCHEDULING = '调度状态';
export const RUNTIME_CACHE_COVER = '封面缓存';
export const RUNTIME_CACHE_RESPONSE = 'Pixiv P AJAX 缓存';
export const CACHE_UNKNOWN = '未知（无采集）';
export const CACHE_RESPONSE_ENTRIES = '缓存条目';
export const CACHE_RESPONSE_UNREADABLE = '不可读';
export const RUNTIME_TASK_STATE = {
  queued: '排队',
  running: '运行中',
  yielding: '让位',
  failedRetryable: '失败待恢复',
};

// 246（PT28）：错误摘要说明（主卡一行，展开看完整原始记录）。
export const ERROR_SUMMARY_NOTE = '最近错误';

// 222/230（PT08/NH04）：冷却剩余倒计时短句（数值来自 deriveCooldown.remainingMs，
// 本函数只是呈现口径；冷却阶段本身由 PORT_STATUS.cooldown 承载）。
export function cooldownRemainingText(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `冷却剩余 ${m} 分 ${s} 秒` : `冷却剩余 ${s} 秒`;
}

// 215（PT03=C）：窗口统计用词（HTTP 状态类别＋成功/失败；与 241 第三区共用）。
export const WINDOW_STAT = {
  ok: '成功',
  clientError: '失败（4xx）',
  serverError: '失败（5xx）',
  rateLimited: '429 限流',
  networkError: '网络错误',
};

// 221/233（PT10/PT16）：详情事件列表用词（筛选只改界面呈现；事件结果四态＋出口观测行）。
export const EVENT_TIME = '时间';
export const EVENT_FILTER = '状态筛选';
export const EVENT_FILTER_ALL = '全部';
export const EVENT_EMPTY = '本次运行暂无已记录事件';
export const EVENT_KIND_REQUEST = '请求';
export const EVENT_KIND_EXIT_CHECK = '出口观测';
export const OUTCOME_STATE = {
  pending: '进行中',
  ok: '成功',
  '4xx': 'HTTP 4xx',
  '5xx': 'HTTP 5xx',
  '429': 'HTTP 429',
  network_error: '网络错误',
};

// 215：请求类型（最近一条真实请求行的任务类别；无请求证据＝未知，不猜）。
export const REQUEST_KIND_NOTE = '请求类型';
export const REQUEST_KIND = Object.freeze({
  ajax: 'AJAX 请求',
  image: '图片请求',
  works: '作品请求',
  detail: '详情请求',
});

// 239/235：出口未核验与最后可靠观测时间（S04 用词唯一出处）。
export const EXIT_UNKNOWN = '未知（未核验）';
export const LAST_OBSERVED = '最后可靠观测';

// 239 冲突证据短句（exit ip 已被他口占用；本口未登记）。
export const exitConflictText = (port) => `出口 IP 已被端口 ${port} 占用`;

// 时间呈现唯一口径（PortCard 最后更新 / PortCardDetail 事件时间共用本函数；
// 绝对时分秒，不虚构日期精度）。放在 labels 以维持 S04 呈现口径单处表示（最高要求 5）。
export function formatTime(ts) {
  if (!Number.isFinite(ts)) return '';
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

// ---- B04 M4 任务内页固定用词（§6.1：S04 状态短标签唯一出处，M4 只追加不重建）----
// 261（G-CAND-275）：六处固定用户可读短标签——改文案不改机制/HTTP 码/错误类型。
// 264（C08=A）：平时只显示简短必要说明，防误读提示不丢；详细定义按需查。
export const TASK_TERMS = Object.freeze({
  timeout: '服务器无响应',
  rateLimited: '访问频繁',
  cacheHit: '缓存命中',
  coverDownloadFailed: '封面下载失败',
  nodeSwitch: '节点切换',
  monitorStale: '监控数据过期',
});
export const TASK_SHORT_NOTE = Object.freeze({
  cacheHit: '缓存命中≠新联网请求',
  requests: '请求次数≠作品数',
  pixivAccess: 'Pixiv 访问≠节点可连接',
  crawlVsDownload: '抓取收录≠原图下载',
});
// 261/264：真实术语维持原词，只作通俗短标签映射，不改日志、HTTP 码或错误类型。
export const TECH_TERM_NOTE = '详细技术定义与日志按原有权限查询';

// 261-09/261-10（SR-B02）：按「真实失败类型」选标签的唯一映射。类型由唯一写者
// scheduler.failRetryable 的显式参数写入 detail.type（不按 reason 字符串猜），task-view.js
// 投影到事件顶层。只有封面获取失败显示 TASK_TERMS.coverDownloadFailed；写盘/收录
//（抓取取数）各自返回自己的真实类型文本，不混报、不冒充封面失败。
// 本批无「原图下载」执行路径，不设 original 标签/分支（F04 不留不可达分支；261-10 原图下载
// 按未实现登记去向，见 m6-fix-r3.md）。本表是模块内部事实，外部只经 failureLabel 单一入口
// 读取，不直接暴露表（去掉零消费者 export）。
const FAILURE_TYPE_LABELS = Object.freeze({
  crawl: '抓取收录失败',
  cover: TASK_TERMS.coverDownloadFailed,
  save: '写盘/保存失败',
});
export function failureLabel(type) {
  return FAILURE_TYPE_LABELS[type] ?? TASK_UNKNOWN;
}

// 131/132：任务状态短标签（键＝服务端真实 status）。
export const TASK_STATUS = Object.freeze({
  queued: '排队',
  running: '运行中',
  yielding: '让位',
  failed_retryable: '失败待恢复',
  done: '已完成',
  failed_terminal: '失败终止',
});
export const TASK_RECENT = '最近完成';
export const TASK_UNKNOWN = '未知';
export const TASK_NOT_PROVIDED = '未知／未提供';
export const TASK_PAGES = '已完成页数';
export const TASK_CARDS = '卡片数';

// 287：右侧四个主分组正式标题（顺序固定，不新增/重命名/重排）。
export const MAIN_GROUP_TITLES = Object.freeze({
  progress: '当前任务及来源进度',
  failure: '失败与恢复',
  lastRound: '最近一轮成果',
  history: '更早抓取历史',
});

// 135—142/262/313/330：来源标识——YID/PID/DID 各自独立，不可统称 PID。
export const SOURCE_LABELS = Object.freeze({ Y: 'Yande.re', P: 'Pixiv', D: 'Danbooru' });
export const SOURCE_ID_LABEL = Object.freeze({ Y: 'YID', P: 'PID', D: 'DID' });
export const SOURCE_STATE_UNKNOWN = '当前未知';
export const SOURCE_ANOMALY = '有可信异常';

// 133/299：事件类别短标签（不含「重试」字样——258 负向禁手动重试控件）。
export const EVENT_KIND_LABELS = Object.freeze({ failure: '失败', recovery: '已恢复', pair: '回执' });
export const EVENT_DETAIL_EMPTY = '暂无记录或未知';
export const EVENT_TIME_LABEL = '时间';

// 321—325/432：整轮三个固定重点指标（名称/顺序/单位 Locked，缺可信数显示未知/待核实）。
export const KPI_LABELS = Object.freeze({
  newPages: { label: '新收录图片页', unit: '页' },
  completeWorks: { label: '完整收录作品', unit: '个' },
  partialWorks: { label: '部分收录作品', unit: '个' },
});
export const SUMMARY_ROW_LABELS = Object.freeze({
  checked: '本轮实际检查记录',
  retained: '本轮筛选后保留',
  pending: '待结算记录',
  summaryFinal: '汇总可信',
  unknown: '待核实项',
});

// SUP-03（D010 第 2 句）：确证空历史时分组禁用/低强调并显示「暂无记录」。
// 模块内常量（无外部读者；唯一消费者是下方 HISTORY_TITLE_WITH_EMPTY），不作为公开面导出。
const HISTORY_EMPTY = '暂无记录';
export const HISTORY_TITLE_WITH_EMPTY = (title) => `${title} · ${HISTORY_EMPTY}`;
export const ROUND_DETAIL_OPEN = '查看详情';
export const ROUND_DETAIL_CLOSE = '收起详情';

// 278—286：双栏、拖分栏、窄屏二级视图、搜索筛选显隐。
export const TASK_SEARCH_PLACEHOLDER = '搜索画师';
export const TASK_FILTER_DEFAULT = '默认';
export const TASK_FILTER_ALL = '全部';
export const SPLIT_HANDLE_LABEL = '拖动调整两栏宽度';
export const NARROW_BACK = '返回任务列表';
export const TASK_DETAIL_UNAVAILABLE = '该任务暂不可用或状态未知';
export const TASK_PICK_HINT = '从左侧选择一条任务查看详情';
// 1092：S04 专属入口文案（顶栏按钮；不在组件内联第二份）。
export const DASHBOARD_ENTRY = '仪表盘';
// 208/216：抓取与下载工作流彻底分离——S04 不显示下载成功数/下载进度。
export const CRAWL_DOWNLOAD_NOTE = '仅显示抓取/收录成果，不含原图文件下载结果';

// ---- B04 M4 续办第二轮：任务内页 UI 展示用词（§6.1 S04 状态短标签唯一出处，只追加不重建）----
// 278—286：左栏列表与任务身份
export const TASK_LIST_EMPTY = '暂无匹配任务';
export const TASK_FILTER_LABEL = '状态筛选';
export const TASK_ID_LABEL = '任务';
export const ROUND_ID_LABEL = '轮次';
// 135—142/262：来源进度字段（原版无可靠事实一律显示未知，不以 0／估算／游标差填充；
// key/uidStates.hasAnomaly 是结构键不是面向用户字段，不在此列）。
export const SOURCE_FIELDS = Object.freeze({
  checked: '实际检查',
  retained: '筛选后保留',
  cursor: '当前游标',
  boundary: '本轮边界',
  candidates: '候选总数',
  processed: '已处理',
  done: '完成数',
  aggregateState: '来源可用状态',
  reason: '可证实原因',
  evidence: '证据',
  checkedAt: '核对时间',
});
export const SOURCE_UID_STATES = '逐 UID 访问状态';
// 313—319/201—211：最近一轮 YID/PID/DID 来源卡指标（未知不填 0）
export const LAST_ROUND_METRICS = Object.freeze({
  newCount: '新增收录',
  checked: '实际检查',
  newPages: '新收录图片页',
});
// 315/G-CAND-212/329：来源卡的完整详情字段（摘要之外的真实来源级完整/部分作品数、
// 已重复图片页与待确认图片页；不是摘要重复）。G-CAND-217/D013：不得出现「总页数未知
// 作品数」一类汇总指标。
// dupPages 口径＝该来源 facts.pages 中 state==='duplicate' 的页数：同一 page_key 上存在
// admission 已写入的跨来源归同证据（page_basis∈{pximg_p_url,md5_equal}），即 G-CAND-212
// 示例「p0/p1 经原规则已确认与 Y 来源收录图片重复」——以可信页身份及现有去重证据为准，
// 不是 created_at 时间轴上的此前已收录页。与 newPages 同源同一页级事实、同一判态
// （settlement.pageStatesFromRows 唯一权威），不另造第二套口径；三项互斥，未知不以 0 代。
// 顺序＝新增／已重复／待确认（G-CAND-212）。
export const LAST_ROUND_DETAIL_FIELDS = Object.freeze({
  newCount: '新增收录',
  checked: '实际检查',
  newPages: '新收录图片页',
  dupPages: '已重复图片页',
  completeWorks: '完整收录作品',
  partialWorks: '部分收录作品',
  pendingPages: '待确认图片页',
});
// 299—312：失败与恢复时间线
export const EVENT_STEP_LABEL = '处理步骤';
// 326—330/SUP-03：更早抓取历史
export const SOURCE_SECTION_LABEL = '按来源';
// 261/264：给既有 TASK_TERMS／TASK_SHORT_NOTE 一个真实生产读者（通俗短标签＋简短必要说明）。
export const TASK_TERM_LEGEND = '状态短标签';
export const TASK_SHORT_NOTE_LEGEND = '必要说明';
// 325：整轮明细纵列表里布尔型「汇总可信」的用词（数值/未知另有口径）。
export const SUMMARY_BOOL = Object.freeze({ yes: '是', no: '否' });
// 330：已展开历史轮次末尾的可信整轮汇总标题。
export const ROUND_SUMMARY_TITLE = '整轮汇总';

// ---- B04 M5 抓取成果内页（341—455）----
export const RESULTS_SEARCH_PLACEHOLDER = '搜索画师';
export const RESULTS_SEARCH_CLEAR = '清空搜索';
// 356：非空查询无匹配——明确空状态与可操作清空入口（不冒充批次无参与）。
export const RESULTS_SEARCH_EMPTY = '本批次没有匹配的画师';
export const RESULTS_EMPTY = '当前批次暂无参与画师';
export const RESULTS_LOADING = '正在加载抓取成果…';
// 362/369/373/374/376：来源筛选标题与已选计数（「全部来源」不计入具体来源数量）。
export const RESULTS_SOURCE_TITLE = '抓取来源';
export const RESULTS_ALL_SOURCES = '全部来源';
export const RESULTS_SELECTED_COUNT = (n) => `已选 ${n} 个来源`;
// 445/446/448：三卡下方轻量辅助行（无可靠时间整行隐藏，不显示「待核实」）。
export const RESULTS_VERIFIED_PREFIX = '最近核实：';
// 439/442：不可信数值统一用词（未知不以 0 代）。
export const RESULTS_UNKNOWN = '未知/待核实';
// 385/387/421：新增画师逐人轻提示（每位一条，不合并人数；失败文案原位替换）。
export const NEW_ARTIST_TOAST = (name) => `${name} 加入本批次`;
export const TOAST_LOCATE_FAILED = '该画师暂不可定位';

// ---- B04 M6 SR-B06（243-05）：成果总览「任务范围／统计口径／来源」紧凑辅助行 ----
// 范围由服务端真实 scope 给出（batchId 只在载荷、不进可见文案，守 444/G465 不额外展示批次标识）；
// 无数据／无参与如实显示未知，不以 0 或空白冒充。本对象是该行固定用词的唯一出处。
export const RESULTS_META = Object.freeze({
  scopeLabel: '范围',
  caliberLabel: '口径',
  sourcesLabel: '来源',
  join: ' · ',
  scopeUnknown: '统计范围不足/未知',
  caliberUnknown: '统计口径未知',
  sourcesUnknown: '未知/无参与',
  // roundId/taskScopes 均为服务端真实值；不显示批次标识。
  scopeText: (roundId, taskScopes) => `当前批次第 ${roundId} 轮 · 覆盖 ${taskScopes} 项画师/来源任务`,
});
