# B08 施工方案（薄规格）· 首稿（通知与人工审核，24 seq）

判据 = 项目最高要求（五项原文见 `AGENTS.md`「最高要求」，此处不复制全文）：功能完整（逐 seq 可运行证据，终态随第二段统一执行）、模块化（四子条＋单文件 ≤20 KB）、禁止补丁套补丁、禁止给不存在的东西加判定、必须留下良好的修改空间。

义务表＝`D:/tmp/b08-obligations.md`（机检 EXPECTED=24 EXTRACTED=24 MISSING=0，原文逐字禁改写，本方案不复述规则原文）；规则对照表＝`artifacts/B08/rule-table.md`（导出器生成）；批次定义＝`ledger/BATCH_PLAN.md` §2（B08＝通知与人工审核，24 条＝M09 5＋GM_F13 1＋DOMAIN 1＋S 1＋GENERAL 16；依赖 B04、B05）。前置状态：B04 已收口；B05 M5 方案在审（`artifacts/B05/m5-plan.md`，M1—M4 已收口）；B06/B07 仅方案在档未施工；B02 未开工。凡消费在途批次产物之处以该批方案契约为准并标「依赖 @Bxx（在途）」。

## §1 范围与 seq 归属表

「依赖 @Bxx」行均写依赖点；@B05（在途）＝M5 方案在审，@B06（在途）＝方案在档未施工，@B02/@B07＝未开工。

| seq | 规则ID | 归属 | 落点/依赖点 |
|---:|---|---|---|
| 1 | G-CAND-01 | 本批实现 | 暂缓机制＝`notifications/snooze.js`（期限序列与到期过滤唯一实现）＋`notifications/repository.js`（持久表，迁移号 §7-7）＋`POST /api/notifications/snooze`；提醒条目＝画师面板补充来源区（初定 `SearchCandidates.vue`）挂暂缓动作；到期重显与「来源已找到/已处理不制造无效提醒」＝snooze 纯判定消费提供方事实 |
| 31 | G-CAND-36 | 本批实现（门控与内容段；导出本体 B04 已建） | `logs/diagnostics.js` 注入只读任务状态读面（`crawl/task-view.js`）补齐内容段；唯一触发面＝既有 `POST /api/logs/export`（无自动调用路径断言 §6-31）；脱敏沿用 `journal.redact` 唯一实现；留存认证/审计规则不动 |
| 34 | G-CAND-39 | 本批实现（负向断言） | 断言面＝§6-34：音频面全仓 0 命中；既有通知与失败持续重试规则面不动 |
| 39 | G-CAND-44 | 本批实现（负向断言） | 断言面＝§6-39：除既有 `GET /api/review/records/export`（493 既有 Locked 面，不动）外无第二个人工审核决定清单导出端点/入口；决定历史留 attribution 既有落点不动 |
| 105 | G-CAND-111 | 本批实现＋依赖 @B05（在途） | `similarity-badge.js`（红/绿/计数纯判定）＋`NotificationSidebar.vue` 数字提醒框；状态读面＝B05 §2.6 契约（`GET /api/waterfall/similarity/round`＋`waterfall-changed` 事件）；范围级批量读面缺口登记 §5.2 |
| 810 | GM-321 | 本批实现＋依赖 @B05（在途） | 随 seq 1043 同一 A01 条目面（上端固定位次＋后台实时更新）；「返回画师页才提示」历史渠道不另建 |
| 1043 | G15 | 本批实现＋依赖 @B05（在途） | `NotificationSidebar.vue` A01 条目（B05 §2.6：订阅 `waterfall-changed`＋按事件 `artistId,roundId` GET 核对，SSE 只作触发器）；运行中/完成文案随事实；B05 seq 684/689/1041/1068 的「右侧栏渲染待 @B08」在本面补证 |
| 1045 | G17 | 本批实现 | `cards.js` A03 卡（identity `pending_archive` 只读注入）＋`ArchivePendingDialog.vue` 集中处理入口（决定动作走既有 `PATCH /api/accounts/:id`，不在通知域新增决定端点）；Q237 画师列表既有显示不动 |
| 1046 | G19 | 本批实现 | `cards.js` A04 卡（identity 绑定候选只读注入）；点击直达既有人工关联确认入口（候选确认/拒绝走既有端点）；无自动合并、无改身份路径；与 A03 入口互不冒充（§6-1046 词面断言） |
| 1047 | G22 | 本批实现（登记与负向）＋依赖 @B06（在途） | `zone-registry` A06→普通区；A06 卡数据面＝restore 待确认错图事实（B06 未交付，§5.2 缺口）；Q266—Q268 审核事实留 B06，通知只跳转不批准 |
| 1048 | G24 | 本批实现 | `zone-registry` B01—B03/B05/B06→不入、B04→普通区；B04 普通抓取失败卡＝`cards.js`（crawl 失败事实只读注入）；不入栏项缺席断言 §6-1048 |
| 1049 | G25 | 本批实现 | `zone-registry` B07→不入、B08—B12→普通区；缺席断言 §6-1049 |
| 1050 | G26 | 本批实现（负向断言） | 断言面＝§6-1050：聚合器出卡码集合 ⊆ 分区登记内码；12 个不入码在聚合输出中零出现 |
| 1051 | G27 | 本批实现（登记与负向）＋依赖 @B06（在途） | `zone-registry` C01—C03/D01—D03→不入、C04→普通区；C04 卡数据面＝download 队列等待恢复态（B06 未交付，§5.2 缺口） |
| 1052 | G28 | 本批实现 | `zone-registry` 34 项分区唯一数据面（重要区 4／普通区 18／不入 12 计数断言 §6-1052） |
| 1053 | G29 | 本批实现 | `zone-registry` `IMPORTANT_ORDER` 固定序＋聚合器只渲染实际存在条目（不为未发生事件预留空白） |
| 1054 | G30 | 本批实现 | N01 合并＝`cards.js`（同对象同错误类型合并更新次数/时间；A03 全体汇总为既有特例单卡）；N02/N03/N19 会话标记＝`notification-model.js`；N04 重启重建＝GET 按活体事实聚合（无通知持久表） |
| 1055 | G-N05-N08 | 本批实现 | `notification-model.js`（未读数、可见即已读输入、未解决禁清理、已解决逐条/一键清理、进度刷新不制造未读）＋`NotificationSidebar.vue` 收起未读数字/展开未读标记 |
| 1056 | G-N09-N12 | 本批实现 | `notification-model.js`（新卡置顶不跳动、分组键折叠、入口白名单＝卡 `target` 判空、未读按卡片数）＋`NotificationSidebar.vue` |
| 1057 | G-N13-N16 | 本批实现 | `notification-model.js`（重要状态变化复发未读、进度百分比不触发、整组新对象整卡未读、人工待办计数实时递减原地已解决）＋`NotificationSidebar.vue` 浮层覆盖 |
| 1058 | G-N17-N19 | 本批实现 | `notification-model.js`（可视区重要更新直接已读、分组标题可见整组已读、未清理已解决复发原卡激活原位更新）；可见键集合由侧栏组件 IntersectionObserver 产出（§3） |
| 1059 | G-SIDEBAR-SCROLL | 本批实现 | `NotificationSidebar.vue` 重要区与普通区同一内容流自然滚动（无 sticky/fixed、无不可滚离固定高度、整体浮层不挤压图库）；断言 §6-1059 |
| 1089 | G-CAND-111 | 本批实现（与 seq 105 同一实现） | 同 §1-105 落点；断言引用 §6-105 全集（单一实现两行共用，与 B06 seq 89/1066 同型） |
| 1103 | S10-2 | 本批实现 | 人工审核待办卡（attribution review open 项只读注入）→ F13 侧栏为唯一集中入口（点击＝既有 `#/review` 深链）；不新增第二个待办聚合入口；审核业务与既有导出面不动 |

## §2 接口契约

### 2.1 服务端（新增 `src/server/notifications/`）

```js
// zone-registry.js（纯数据）
export const ZONE_OF;            // 34 码 → 'important' | 'normal' | 'none'（唯一分区权威）
export const IMPORTANT_ORDER;    // ['A02','A01','A15','A09']
export function zoneOf(code);    // 查表；未登记码返回 undefined（聚合器不出卡）
export function labelOf(code);   // 每码一行展示标签（文案唯一源，§7-9）

// cards.js（纯函数，无 IO；提供方经组合根注入，缺提供方＝该参数不传＝该码无卡，不 stub）
export function buildCards({ pendingArchives, bindingCandidates, reviewOpenItems, crawlFailures });
//   → [{ code, zone, key, count, lastAt, target }]
//   key＝`${code}:${objectKey}`（对象身份，N01 合并与 N19 复发的同一键）；
//   同 code 同 key 合并更新 count/lastAt（N01）；target＝{kind,id} | null（null＝不可点击，N11）；
//   A03 为合并特例：全体 pending_archive 账号聚成单卡。

// snooze.js（纯函数）
export function snoozeDurationForCount(count);        // 期限序列唯一实现（序列值回义务原文，不复述）
export function nextSnooze(count, fromMs);            // → untilMs
export function activeSnoozeOf(rows, identity, nowMs); // 在暂缓期＝true；到期＝false
export function effectiveReminders(facts, snoozeRows, nowMs); // 过滤暂缓中条目；来源已找到/已处理事实不出提醒

// repository.js（迁移表唯一读写点）
export function createSnoozeRepository(db);
//   → { get(artistId, platform), upsert({artistId, platform, count, until}), list() }
//   表：source_reminder_snooze UNIQUE(artist_id, platform)

// routes.js（解包与调用，不写判定）
export function createNotificationRoutes({ cards, snoozeRepo, publish });
```

端点：

| 端点 | 契约 |
|---|---|
| `GET /api/notifications` | `{ cards }`；卡只含登记内码且 zone∈{important,normal}；排序素材：重要区按 `IMPORTANT_ORDER`，普通区按 `lastAt` 降序（前端会话序另判，见 2.2）；`zone='none'` 的码永不产出 |
| `GET /api/notifications/pending-archives` | `{ items:[{accountId, artistId, platform, accountUid, displayName}] }`（A03 集中入口数据面）；决定动作＝既有 `PATCH /api/accounts/:id`，不在本域新增决定端点 |
| `POST /api/notifications/snooze` | body `{artistId, platform}` → `{until, count}`；重复暂缓按序推进（snooze.js 唯一判定）；成功后 `publish(NOTIFICATIONS_CHANGED)` |

SSE 事件（`artist-panel/stream.js` 增常量，单条流，载荷只有「变了什么」）：

| 常量 | 发布方 | 消费方 |
|---|---|---|
| `IDENTITY_CHANGED='identity-changed'` | `identity/routes.js` 归档请求/确认/恢复与候选确认/拒绝成功写点（唯一发布点，路由层发布——identity 无服务层） | 前端重取 `GET /api/notifications` |
| `NOTIFICATIONS_CHANGED='notifications-changed'` | `POST /api/notifications/snooze` 成功写点 | 同上 |

诊断包（seq 31）：`POST /api/logs/export` 端点与触发面不变；`logs/diagnostics.js` 增注入 `taskStatusOf()`（组合根供给 `crawl/task-view.js` 只读读面）纳入包内容；无任何自动调用路径。

### 2.2 前端

```js
// notification-model.js（纯函数；会话标记消费 store.notificationsUi）
applyCards(prevModel, nextCards, { visibleKeys, nowMs })  // → 新模型：新 key 置顶、旧 key 保位（N09）、
                                                          //   重要码状态变化复发未读（N13，进度类输入不触发）、
                                                          //   分组内新对象整组卡未读（N15）、已解决计数归零原地标记（N16/N02）、
                                                          //   未清理已解决同 key 复发原卡激活原位（N19）
markVisibleRead(model, visibleKeys)   // 可见键集合→已读（N06/N17）；分组标题可见→整组已读（N18）
clearSolved(model, keysOrAll)         // 仅已解决卡可清（N07/N08）；只清会话标记与显示，不动业务数据
toggleGroup(model, key)               // N10 折叠分组开合
unreadCardCount(model)                // 未读数按卡片数（N12）；收起态未读数字与展开态未读标记（N05）
```

```js
// similarity-badge.js（纯函数）
badgeState(taskStates)  // → { count, state: 'red'|'green'|'empty' }
//   输入＝勾选范围各画师相似任务状态集合（待办/执行/失败重试/真实完成/残留）；
//   任一非绿态→红；全部真实完成且无残留→绿；范围空→既有空态。
//   count 语义＝处于待办/执行/失败重试的任务数（§7-10）。
```

会话态（`store.js` 新键 `notificationsUi`，读写函数与既有键同型）：
`{ expanded, readKeys[], solvedMarks{key:at}, orderMap[], collapsedGroups[], visibleKeys[] }`；配套 `bumpNotificationsRevision()`／`onNotificationsChanged(cb)`（web/main.js SSE 订阅唯一调用方）。

A01 条目承接（依赖 @B05 §2.6，同口径不复述其裁决）：侧栏订阅 `subscribeWaterfallEvents`（`similarity-group`/`similarity-complete`）；收到事件按载荷 `artistId,roundId` 调 `GET /api/waterfall/similarity/round?artistId&roundId` 核对（SSE 只作触发器，完成事实以 GET 的 `roundId+status` 为准）；画师切换时对当前画师 GET 现状。条目文案随事实（运行中／完成；完成文案按 `reordered` 事实区分），不虚构进度；完成合并为同一条目（同 key 更新），无第二弹窗。

前端重取触发＝既有单条 SSE 的 `panel-changed`／`review-changed`／`crawl-changed`／`waterfall-changed`（B05 施工后接出）＋ 2.1 两新事件；各事件只做重取，不建转发层。

### 2.3 通知条目状态机（单卡会话态，2.2 纯函数驱动）

| 阶段 | 行为（N 系列指向） |
|---|---|
| 产生 | 聚合输出出现新 key → 新卡置顶未读（N09/N12）；同 key 事实更新 → 原位更新不跳（N09）；重要码状态改变（进度类除外）→ 复发未读（N13）；分组内新对象 → 整组卡未读（N15） |
| 已读 | 展开态且当前真正可见（N06）；可视区内重要更新直接已读（N17）；分组标题可见→整组已读（N18）；进度刷新不制造新未读 |
| 已解决 | 提供方事实计数归零 → 原地显示已解决（N16/N02）；标记保留至用户清理；已读≠已处理 |
| 清理 | 仅已解决卡可逐条或一键清理（N07/N08）；清理≠删除业务数据 |
| 复发 | 未清理的已解决卡同对象同故障重新出现 → 原卡激活原位更新（N19） |
| 重启 | 会话标记清空；卡按活体事实重建（N04）；已处理历史不恢复（N03） |

## §3 状态持有者登记表

| 持有者 | 内容 | 读写方 | 生命周期 |
|---|---|---|---|
| `src/web/shell/store.js`（豁免既有） | 新键 `notificationsUi`：侧栏开合、已读集、已解决标记、会话序、分组开合、可见键集 | `NotificationSidebar.vue` 读＋动作、`notification-model.js` 纯函数出入参、`web/main.js` 订阅触发 | 进程会话；不落库、不重放（N03/N04） |
| `src/web/shell/NotificationSidebar.vue` 组件实例 | IntersectionObserver 实例（产出写入 `store.notificationsUi.visibleKeys`，组件不另持键集） | 本组件 mount/unmount | 组件生命周期；可见性只在此判定（§7-2） |
| `src/web/shell/panel-stream.js`（豁免既有） | 不新增实例；B08 只按既有 handlers Map 增登记两新事件 | `web/main.js` | 既有 |
| `src/web/waterfall/similarity-subscribe.js`（B05 登记既有） | 不持新状态；B08 侧栏只增订阅者 | B05 既有 `subscribeWaterfallEvents` | 既有 |
| `src/server/notifications/repository.js` | 暂缓状态持久行（DB 表为权威存储，非模块级可变状态） | `snooze.js` 判定入参、`routes.js` 写入 | 持久 |

服务端聚合（`cards.js`/`routes.js`）无模块级可变状态、无内存缓存；每次 GET 按注入事实现算。

## §4 每文件一句职责

新增（server）：

| 文件 | 职责（一句） |
|---|---|
| `src/server/notifications/zone-registry.js` | 34 项通知分区、重要区固定序与每码展示标签的唯一数据面。 |
| `src/server/notifications/cards.js` | 把注入的只读提供方事实聚合成通知卡（合并、分组键、zone 过滤），无 IO。 |
| `src/server/notifications/snooze.js` | 补源提醒暂缓的唯一判定实现（期限序列、到期过滤、无效提醒剔除），纯函数。 |
| `src/server/notifications/repository.js` | 暂缓状态持久表的唯一读写点。 |
| `src/server/notifications/routes.js` | 通知域三个端点的解包与调用。 |
| `src/server/db/migrations/020_notifications_snooze.sql` | 暂缓状态表（号取施工时实际顺延，§7-7）。 |

增量（server）：

| 文件 | 增量（一句） |
|---|---|
| `src/server/logs/diagnostics.js` | 注入只读任务状态读面纳入诊断包内容段；触发面与脱敏实现不变。 |
| `src/server/identity/routes.js` | 归档/候选成功写点后发布 `identity-changed`（唯一发布点）。 |
| `src/server/artist-panel/stream.js` | 增 `IDENTITY_CHANGED`、`NOTIFICATIONS_CHANGED` 两事件常量。 |
| `src/server/main.js` | 组合根装配通知域（注入提供方读面、snoozeRepo、publish）。 |

新增（web）：

| 文件 | 职责（一句） |
|---|---|
| `src/web/shell/NotificationSidebar.vue` | F13 侧栏宿主：贴边把手、浮层、同一滚动流、重要区/普通区渲染与生命周期动作、可见性观察。 |
| `src/web/shell/notification-model.js` | 通知会话模型纯函数（排序、未读、分组、已解决标记、复发、可见性输入输出）。 |
| `src/web/shell/similarity-badge.js` | A01 数字提醒框红/绿/计数判定纯函数。 |
| `src/web/shell/ArchivePendingDialog.vue` | A03 集中处理入口：列真实待归档账号，逐项经既有决定端点处理。 |

增量（web）：

| 文件 | 增量（一句） |
|---|---|
| `src/web/api.js` | 增通知域请求封装。 |
| `src/web/shell/store.js` | 新键 `notificationsUi` 会话态（豁免持有者）。 |
| `src/web/shell/routes.js` | `TARGETS` 增 `notification` 行（B04 已预留）。 |
| `src/web/App.vue` | 挂载 `NotificationSidebar`。 |
| `src/web/main.js` | SSE 处理器登记（两新事件→revision 自增→重取）。 |
| `src/web/artist-panel/SearchCandidates.vue` | 补充来源缺失提醒条目与暂缓动作（seq 1 渲染面；超 20 KB 即拆纯函数文件）。 |

体积红线：`src/web/shell/store.js` 15633 B、`src/web/main.js` 4717 B、`App.vue` 4217 B 均有余量；`SearchCandidates.vue` 现 5876 B；新增文件均为小文件。任何文件实测超 20 KB 即按功能边界拆分（侧栏条目渲染、徽标、模型已预拆），禁止压缩或生成绕过。

## §5 依赖顺序表与施工 M 切分建议

### 5.1 本批消费的数据（缺提供方者不得排在前；34 项分区统计逐项来源）

| 消费 | 提供方 | 状态 |
|---|---|---|
| A03 注销待归档账号事实 | `identity/repository.js`（`pending_archive` 账号读面） | B03 已收口 |
| A04 弱关联绑定候选事实 | `identity/repository.js`（候选读面） | B03 已收口 |
| S10-2 人工审核待办（open 项） | `attribution/review.js#listView`（既有只读面） | B04 已收口 |
| B04 普通抓取失败事实 | `crawl` 域任务/轮次只读读面 | B04 已收口 |
| seq 31 诊断包任务状态集 | `crawl/task-view.js` 只读读面 | B04 已收口 |
| A01 相似任务状态与事件 | B05 §2.6 契约（`GET /api/waterfall/similarity/round`＋`waterfall-changed`；`similarity-subscribe.js` 分发） | **@B05（在途）** |
| A15 历史标记点计算部分失败事实 | B05/M5 DPY 计算状态读面 | **@B05（在途）** |
| F13 宿主明暗主题 | `shell/theme-state.js` 既有模式（B05 seq 128 依赖点＝本批宿主消费同源主题） | B05 M3 已收口 |
| A02 登录失效（G16） | 产生规则归 @B02（未开工）；本批只登记分区，不接线 | 未开工 |
| A06 疑似错图待审事实 | `restore` 待确认域 | **@B06（在途）**；登记分区＋§5.2 缺口 |
| C04 无网络下载等待态 | download 队列等待恢复状态 | **@B06（在途）**；登记分区＋§5.2 缺口 |
| A09 管理数据损坏待选备份 | 产生规则归 @B07（未开工）；本批只登记分区，不接线 | 未开工 |
| A05/A07/A08/A10—A14、B08—B12 | 产生规则按规则账归各义务批次；本批只登记分区，不接线（不预置无提供方的卡） | 各义务批次 |

### 5.2 缺口登记（唯一载体）

| 缺口 | 内容 | 去向 |
|---|---|---|
| A01 范围级批量读面 | 徽标需要勾选范围内各画师任务状态；B05 §2.1/§2.6 只有单画师 GET 与事件 | @B05/M5 施工交付或变更单另案；本批先交付单画师条目与事件驱动渲染＋判定纯函数（§6-105 以契约替身注入） |
| A06 卡数据面 | restore 待确认错图事实（Q266—Q268 载体在 B06） | @B06 交付后在组合根增一个注入行；registry 已登记码，侧栏与模型不动；登记与缺提供方断言落 M1（§6-1047） |
| C04 卡数据面 | download 队列等待恢复状态 | 同上 |

### 5.3 施工 M 切分建议

| M | 主题 | seq（计数） | 关键产出 |
|---|---|---|---|
| M1 | 服务端通知域、登记与负向 | 1052,1053,1048,1049,1050,1051,1054,1045,1046,1103,1047（服务端半区；1045/1046/1103 与 M2 共用、计数入 M2）＋31,34,39；M1 计数 11＝纯服务端 7＋31/34/39＋1047（1047 数据面依赖 @B06（在途），与 B05 无关） | `zone-registry/cards/snooze/repository/routes`、迁移、identity 事件、诊断包任务状态集、三负向断言 |
| M2 | 侧栏宿主、生命周期与人工待办入口 | 1055,1056,1057,1058,1059,1103（前端半区）,1045,1046（前端入口）,1（9） | `NotificationSidebar/notification-model`、store/routes/App/main 接线、`ArchivePendingDialog`、补源提醒暂缓动作 |
| M3 | A01 链路（徽标与条目） | 105,810,1043,1089（4） | `similarity-badge`＋侧栏 A01 面；依赖 @B05/M5 交付后复核（§5.2/§6 标注依赖段） |

切分依据：M1 域先行、可脱离 UI 测试（最高要求 2）；M2 消费 M1 端点并交付全部生命周期与入口；M3 的状态面依赖 B05（在途），排最后并在收口如实标注依赖段——缺提供方者不排在前。B06/B02/B07 缺口只登记不排程。M1 内 1047（G22 弱关联疑似同画师转人工确认登记，`zone-registry` 登记类、与同族登记类条目同批）数据面依赖 @B06（补回原图与「疑似错图」事实提供方，B06 未收口）、与 B05 无关；三 M 并集复核＝M1 11（纯服务端 7＋31/34/39＋1047）＋M2 9（1、1045/1046/1103、1055—1059）＋M3 4＝24，无缺漏、无重复计数。

## §6 验收断言

逐 seq 至少一条可运行断言；用例名形态 `B08-<seq> <语义>`（unit/integration/e2e 按域落位，施工期按既有目录惯例定文件：unit→`tests/unit/notifications|web/`、integration→`tests/integration/notifications|logs/`、e2e→`tests/e2e/shell/`）。负向规则一律缺席/零词面/零调用断言。

| seq | 断言 |
|---:|---|
| 1 | `B08-1 补源提醒暂缓`：unit（期限序列逐段断言、到期重显、重复暂缓计数推进；注入「来源已找到/已处理」事实行→不制造提醒）；integration（POST 持久、重启后 until 仍生效）；e2e（补充来源区条目暂缓后隐藏、到期重显） |
| 31 | `B08-31 诊断包门控与内容`：integration（包内容＝30 天窗脱敏日志全量＋任务状态集；注入含 Cookie/Token 形状的日志行→包内 0 命中）；负向（`exportPackage`/`POST /api/logs/export` 无自动调用路径——全仓调用面枚举仅 UI 触发；「技术日志浏览页」词面 0 命中；既有留存/审计测试不动） |
| 34 | `B08-34 无声音提示`：`Audio|AudioContext|playSound|\.mp3|\.wav` 于 `src/` 词面 0 命中；既有通知与失败重试用例全数保留通过 |
| 39 | `B08-39 无决定清单新导出`：路由面枚举＝既有端点集合无新增导出端点；UI「决定清单导出」词面 0 命中；既有 `/api/review/records/export` 与决定历史用例不动 |
| 105 | `B08-105 徽标红绿`：unit `similarity-badge`（任一待办/执行/失败重试→红；部分发布→红；全部真实完成且无残留→绿；范围空→既有空态；计数语义断言）；e2e（选择范围/后台进度变化实时重算；无新增弹窗；F17 布局词面 0 命中）。状态面依赖 @B05（§5.2）——判定函数以契约形状替身注入，B05 交付后在真链复核 |
| 810 | `B08-810 A01 上端实时`：e2e（离开画师瀑布流后事件到达→条目立即更新，不等待返回；条目位次＝重要区上端 A02 之后） |
| 1043 | `B08-1043 A01 条目生命周期`：e2e（运行中文案＋真实进度才显示；完成文案按 `reordered` 事实区分；完成合并为同一条目、无第二弹窗；离开画师仍实时更新）。依赖段同 105 |
| 1045 | `B08-1045 A03 集中待办`：integration（卡 count＝pending_archive 真实数；集中入口列真实账号；确认走既有 `PATCH /api/accounts/:id` 且需显式确认——无自动归档路径；Q237 画师列表既有显示测试不动）；e2e（侧栏卡点击→集中入口） |
| 1046 | `B08-1046 A04 待确认`：integration（卡来自弱证据绑定候选集；确认/拒绝走既有端点；无自动合并/改身份路径）；e2e（点击直达确认入口）；负向（A03 入口与 A04 入口互不冒充——入口标识词面断言） |
| 1047 | `B08-1047 A06 登记与缺口`：unit（A06→普通区）；integration（提供方未注入→A06 零卡，不 stub）。A06 数据面依赖 @B06（§5.2），本批只断登记与缺提供方行为 |
| 1048 | `B08-1048 分区与抓取失败`：unit（B01—B03/B05/B06→不入、B04→普通区）；integration（注入抓取失败事实→普通区卡）；负向（不入栏码零卡） |
| 1049 | `B08-1049 B07—B12 分区`：unit（B07→不入、B08—B12→普通区）；负向（B07 零卡；「本地缺失专用界面」词面 0 命中） |
| 1050 | `B08-1050 无额外侧栏条目`：聚合器出卡码集合 ⊆ 登记内码（对全部 34 码属性化断言）；12 个不入码在 GET 输出零出现 |
| 1051 | `B08-1051 C/D 分区`：unit（C01—C03/D01—D03→不入、C04→普通区）；C04 数据面依赖 @B06（§5.2） |
| 1052 | `B08-1052 34 项统计`：unit（34 码全登记；重要区 4＝A01/A02/A09/A15；普通区 18；不入 12；逐码断言） |
| 1053 | `B08-1053 重要区顺序`：unit（`IMPORTANT_ORDER`＝[A02,A01,A15,A09]）；e2e（仅实际存在条目渲染、无空白预留、上端顺序正确） |
| 1054 | `B08-1054 N01—N04`：unit `cards`（同对象同错误类型合并更新次数/时间/状态；A03 单卡特例）；unit `notification-model`（已解决原位标记至手动清理；重启后会话历史为空）；integration（重启后 GET 按活体事实重建；提供方业务数据零删改断言） |
| 1055 | `B08-1055 N05—N08`：unit（收起未读数字、展开后未读标记、可见才已读、未解决清理拒绝、已解决逐条/一键清理、进度刷新不制造未读、已读≠已处理）；e2e（收起/展开两态渲染） |
| 1056 | `B08-1056 N09—N12`：unit（新卡置顶、旧卡更新不跳动、分组折叠且对象状态独立、`target=null` 不可点击、未读按卡片数、不覆盖重要区顺序） |
| 1057 | `B08-1057 N13—N16`：unit（重要状态变化复发未读、进度百分比不触发、整组新对象整卡未读〔数量计 1〕、人工待办计数实时递减原地已解决）；e2e（浮层覆盖不挤压——瀑布流布局尺寸断言不变） |
| 1058 | `B08-1058 N17—N19`：unit（可视区内重要更新直接已读、分组标题可见整组已读、未清理已解决同 key 复发原卡激活原位更新） |
| 1059 | `B08-1059 同流滚动`：e2e（重要区与普通区同一滚动容器自然滚动、重要条目可滚出视野）；负向（侧栏样式 `sticky|fixed` 词面 0 命中；无不可滚离固定高度；图库布局尺寸断言不变） |
| 1089 | 引用 §6-105 断言全集（单一实现两行共用） |
| 1103 | `B08-1103 审核待办集中入口`：integration（open 审核项→侧栏卡；点击＝既有 `#/review` 深链定位到对应 issue）；负向（无第二个待办聚合入口；审核业务端点与既有导出面不动） |

## §7 `[选择]` 清单

1. **生命周期会话标记载体＝`store.js` 新键 `notificationsUi`，不落库**。理由：N03 已处理历史仅本次运行、N04 重启按活体事实重建；持久通知表会成为第二事实源。备选：服务端持久通知表（不取：违 N03/N04 与单一表示）。
2. **可见性判定输入＝侧栏组件内 IntersectionObserver 产出可见键集合，模型纯函数只消费集合**。理由：可见性是渲染面事实，服务端无可视概念。备选：服务端判已读（不取）。
3. **SSE 增两事件沿既有单条流，发布点＝identity 成功写点与暂缓动作写点；其余领域既有事件（panel/review/crawl/waterfall-changed）由前端直接触发重取**。理由：单流既有架构已两审锁定；事实信号只需变更触发器；identity 无服务层，路由层成功写点即唯一发布点（与 attribution「服务内发布」不冲突——那是因其服务层已存在）。备选：服务端通知总线轮询各域（第二调度面，不取）。
4. **A01 状态承接＝B05 §2.6 既有契约（订阅＋按 roundId GET 核对），不在本批自造第二读面；范围级批量读面缺口登记 §5.2**。理由：B05 已锁定「SSE 只作触发器、完成事实以 GET 为准」口径，照单承接即不双权威。备选：本批新造范围级查询（不取：与 B05 契约重复）。
5. **补源提醒渲染面＝画师面板补充来源区（初定 `SearchCandidates.vue`），不进侧栏 A 码条目**。理由：G-CAND-01 是画师/来源粒度的人工延期；S10-2 只统一人工审核待办。备选：侧栏普通区条目（不取：粒度不符且无对应 A 码登记）。
6. **A03 集中处理入口＝新增集中对话框列 pending_archive 账号、逐项经既有 `PATCH /api/accounts/:id` 决定；不在通知域新增决定端点**。理由：决定写点唯一留在 identity 域；G17 明确统一入口语义。备选：复用画师行弹窗（不取：那是单画师入口，冒充不了集中处理）。
7. **迁移号＝施工时 `db/migrations` 实际最大号顺延（B05/M5 在途计划占 017—019，本文按 020 预写，冲突即顺延并同步 §1/§4）**。理由：避免跨批迁移号冲突。备选：固定 017（不取：与 B05 冲突）。
8. **诊断包任务状态集＝向 `logs/diagnostics.js` 注入 `taskStatusOf()` 只读读面**。理由：义务原文内容段明确含任务状态，B04 既有导出本体只含日志条目（其自注「本文件只提供导出本体」）；注入读面不引入跨域 import。备选：判既有本体已覆盖、不加任务集（不取：内容段不满，勾选表证据不全）。
9. **条目文案唯一源＝`zone-registry` 每码一行展示标签；组件不散落文案**。理由：同一事实单点表示。备选：组件内各自硬编码（不取）。
10. **徽标计数语义＝勾选范围内处于待办/执行/失败重试的相似任务数，红/绿只是底色状态，不改计数口径**。理由：义务原文「保持原数字计数」。备选：与未读数共用（不取：N12 未读按卡片数，两口径不同物）。

## §8 五项要求逐条表态与自检指纹

1. **功能完整**：满足——§1 24 行逐行归属＋落点，§6 逐 seq 断言；依赖段如实标注（105/810/1043/1089 的状态面随 @B05/M5、1047/1051 的数据面随 @B06，缺口唯一载体 §5.2），不以分区登记冒充数据面交付；终态勾选随最高要求 1 第二段统一执行。
2. **模块化**：满足——通知域独立目录，消费只经组合根注入的函数签名与事件常量，不 import 提供方内部（§2.1 提供方全为注入形参）；§3 登记全部新增状态持有者（豁免面只挂既有文件新键）；新代码零 `extends`；新增文件均为小文件，`SearchCandidates.vue` 超限即拆（§4 红线）。
3. **禁止补丁套补丁**：满足——暂缓（snooze.js＋repository.js）、分区（zone-registry.js）、聚合合并（cards.js）、徽标判定（similarity-badge.js）、生命周期（notification-model.js）各只有一个权威实现文件；A03/A04 决定动作复用 identity 既有端点，不旁挂第二决定路径；诊断包在既有本体上注入内容段而非另起导出实现；无覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定**：满足——缺提供方的码不出卡、不 stub、不预置端点（§2.1 buildCards 缺参即无卡）；A02/A09/A05/A07/A08/A10—A14/B08—B12 只登记分区不接线；可见性只在渲染面判（§7-2）；无「以后可能」回退分支。
5. **必须留下良好的修改空间**：满足——34 项分区、暂缓状态、会话标记、徽标判定、聚合合并各单点；B06/B02/B07 交付后接入＝组合根增一个注入行（码已登记），不牵动侧栏与模型；新增两 SSE 事件只加常量与发布点，不改既有事件面。

自检四问：

1. §1 是否齐：24/24，无缺行；seq 与规则ID 对照义务表逐字一致（含 1044 缺位＝G16 归 @B02，与义务表一致）。
2. §5 无缺提供方者排在前：M3（依赖 @B05）排最后；B06/B02/B07 缺口只登记不排程。
3. §7 是否漏标：十项均标 `[选择]`；未标者为义务直接推导或既有已 PASS 架构复用（单条 SSE、store 同型键、组合根注入）。
4. 同一事实是否单点：分区＝zone-registry、暂缓＝snooze+repository、会话标记＝notificationsUi、A01 完成事实＝B05 GET round（SSE 只触发）、文案＝labelOf——无第二表示。

指纹口径：末行指纹对「除末行指纹行外的整文件」实测（指纹行自引用哈希不可自证，复核时去除末行后重算三值即应一致）；行数＝LF 计数。

PLAN_B08: DONE bytes=33630 lines=282 sha256=558da8634dbd12fd5a212267cf01faa8caec21f3b82127bead0082a3eea9e127
