SECOND_REVIEW_FULL: FAIL/3

# B08 M2 施工二审全量 r2

## 1. 候选与范围

按锁定问题池复核 F01–F09 及整改涉及的直接生产调用方。独立执行 `node D:/tmp/b05-fp.cjs` 得 `FILE=1133 BYTES=80302 SHA=1dda52cceb13673e3e8d072855eedbca1265e80c9575cc3a0d3e1626e1650446`，与派单一致。

## 2. 问题池复审

### F01 · 关闭。普通区关键状态与可见性

`src/web/shell/notification-model.js:13–36` 依据对象状态、结案及汇总对象变化产生未读，移除了区域条件。B04 自动回队、执行和让位保留进度语义，重新进入 `failed_retryable` 才提醒。`tests/unit/web/1057-notification-recurrence-realtime.test.js:82–95` 用真实聚合器的 B04、C04 和 A15 载荷验证不可见计 1、可见计 0，以及次数、时间和进度刷新不引发未读。原有分组、保位与清理定向用例通过。

### F02 · 关闭。同实例重连保留历史，换代按活体事实重建

`src/server/notifications/routes.js:24,64` 由生产路由工厂建立并交付 `runId`。`src/web/shell/stream-wiring.js:36–40` 的 `open` 触发既有重取，`src/web/shell/NotificationSidebar.vue:127–137` 同代际合并，换代际从空模型消费本次快照。展开时重置可见性观察。`tests/integration/notifications/1046-notification-run-history.test.js:49–72` 保持同一侧栏实例，对同一数据库重新装配前后两套 HTTP 路由，验证同代际保留已解决 A04/A06、换代后只显示活动 A04，后续真实 A06 仍能进栏。

### F03 · 关闭。专项待核进重要区，其他审核待办进普通区

`src/server/notifications/zone-registry.js:16,22–29` 明确两类归属／来源冲突分区。`cards.js:39–42,65–69,90–93` 随真实审核种类出卡，重要卡把排序交给侧栏模型。`NotificationSidebar.vue:87–89` 按该分区消费，`notification-targets.js:7` 用真实数字 ID 到 `#/review/:id`。`tests/unit/web/1103-review-deeplink.test.js` 验证两类专项与普通审核的实际区、既有相对顺序和 ID，`1103-review-open-provider.test.js` 验真实开放记录的提供面。

### F04 · 仍阻断。到期路径已接通，晚到回执可在卸载后重建计时器

`src/server/notifications/snooze.js:28–40` 输出当前可显示项和最早待到期时间。`src/web/artist-panel/SourceReminders.vue:53–62` 在到期重取，按浏览器计时上限分段。两个 seq 1 定向文件验证原视图重显、通常卸载清理、找到或已归档时排除。直接回归位于同一生命周期。用户点暂缓后立即关闭来源管理，`beforeDestroy:48–50` 只作废已有 GET、清除已有计时器。仍在途的 POST 成功回到 `snooze:67–74`，在已销毁的组件上启动新的 `load`，请求序号重新成为最新并登记新计时器。另一个同链反例是到期 GET 短暂失败时 `catch:63–65` 仅写错误，已经触发的唯一计时器没有后续恢复，继续停在原界面时来源不会重显。

只读 Node 探针通过 `_notification-sfc.js` 挂载实际 SFC，控制暂缓回执和计时器。按「点击、卸载、回执成功」得到 `BEFORE_WRITE_RESPONSE reads=1 timers=0` 和 `AFTER_WRITE_RESPONSE reads=2 timers=1 delay=600000`。保持挂载并只让首次到期读取失败，得到 `EXPIRY_AFTER_TRANSIENT_FAILURE reads=2 timer=0 reminders=0`。回归应涵盖销毁后不发新 GET／计时器，以及到期读取失败后同屏在连接恢复时重显。

### F05 · 仍阻断。拒绝可落账，重复提交时工作台无法撤回原裁决

`src/web/review/ReviewItem.vue:42–45,192–207` 已提供拒绝选项并调用原结论端点。`src/server/attribution/review.js:129–145` 使用原事务和审计，单次拒绝保留证据，`undo.js:58–67` 可恢复原待核。`1103-review-open-provider.test.js:18–30` 验证该单次路径。

G-CAND-513 同时要求可靠撤销和重复提交无静默重复。新增拒绝分支对已经拒绝的同一事项仍写一条新的生效审计，再次关闭并把 `resolved` 拍作恢复前值。实际可由同一用户在两份打开的同一待核记录中分别提交，或者在首个回复丢失后重试。`undo.js:58–67` 撤销第二条只把状态恢复为 `resolved` 并新增 `undo`。`review.js:204–224` 的 `latestDecision` 与 `src/web/review/item-model.js:42–47` 随后隐藏撤销按钮，最初的拒绝仍生效。

使用内存 SQLite、真实 `createReviewServices` 和 UI 的 `canUndo`，对同一 `source_conflict` 连续调用两次 `applyDecision(id, { verdict: 'reject' })`，再撤销第二次，输出：

```text
REJECT_TWICE 1 2 best=2 state=resolved second_before=resolved
UNDO_LAST restored=true state=resolved latest=undo uiUndo=false
```

整改须让重复或过期拒绝明确复用原裁决或收到真实反馈，避免给同一次实际结案增加一条遮挡撤销的记录。重复提交后从工作台仍应能撤回实际生效的拒绝并恢复待核。

### F06 · 仍阻断。故障证据已接入，处置与详情没有闭环

`src/server/account-health/faults.js:73–96` 和 `routes.js:84–100` 复用持久主待办与事件史，`src/server/wiring/notification-domain.js:24–27,41–44` 将活体事实交给通知域。`1103-account-fault-evidence.test.js:10–45` 验证不可信 404 零卡、两次可信 404 一卡、F13 与行内共用 `acct:<id>:homepage_404`，工作台读得持久证据。这部分成立。

S10-2 要求集中入口打开与原事项匹配的证据和人工处置。真实账号故障的落地页 `src/web/review/ReviewWorkbench.vue:47–55` 只有证据和状态，原合法的账号处置仍只从账号按钮发起（`SourceButtons.vue:50–56,213–219`）。即使走这个原入口成功标记正常，`src/server/account-health/routes.js:50–61` 发 `panel-changed`，`src/web/shell/stream-wiring.js:19–21` 刷新画师和通知，故障详情组件只订阅 `review-changed`（`ReviewWorkbench.vue:107–115`），仍显示「待处理」。整改测试 `1103-account-fault-evidence.test.js:46–51` 手动重取，绕过这条生产刷新链。

用内存库、真实账号健康路由、真实 SSE 前端分发和工作台 SFC，挂载故障详情后走原 `POST /api/accounts/:id/action` 的 `normal` 处理器，得到：

```text
ACCOUNT_DISPOSITION applied=true db=resolved before=open page=open initial_actions=0 fault_gets=1 notify_bumps=1 panel_refresh=1
MANUAL_REFRESH page=resolved fault_gets=2
```

直接受影响的 seq 184 回归也需同步。`tests/e2e/fixtures/m3-env.js:62–73` 安装了新健康路由，但创建服务时没有注入 `accountOf`。以同一缺省装配调用真实 `GET` 处理器，已存在故障时重现 `M3_FIXTURE_FAULT_READ TypeError accountOf is not a function`。此外，`tests/e2e/account-buttons-interaction.spec.js:232–252` 对该已播种的真故障仍要求「未找到」并从未找到面返回。修正应验两入口打开同一证据、同一既有处置，以及既有操作或探活结论更新后，两处自动显示相同当前状态；另用确实不存在的标识保留未找到回归。

### F07 · 关闭。通知修订回调改为装配必传

`src/web/shell/stream-wiring.js:5–16` 已移除通知修订的空默认分支，生产 `src/web/main.js:105–114` 显式注入。扫描生产和测试工厂调用方并复跑通知、下载、封面及瀑布流监听回归。`src/server/main.js:348–349` 创建发布回调，`src/server/http/routes.js:116,194–197` 消费该接口。`1046-notification-run-history.test.js:36–40` 的测试夹具写了同名键两次，只有末项生效，属于测试记录观察。

### F08 · 关闭。来源提醒与 F13 客户端读写分别归口

`src/web/artist-panel/source-reminder-api.js:8–16` 仅由 `SourceReminders.vue:21` 消费，移除 seq 1 即可移除这两个接口。`src/web/shell/notification-api.js:20–35` 的七个输出由 `NotificationSidebar.vue`、`ArchivePendingDialog.vue`、`BindingCandidateDialog.vue` 消费，均服务 F13 的取卡与处置。移除 F13 后该组调用方一起失效。服务端同源 URL 保留，既有 820 请求守卫通过。

### F09 · 关闭。汇总契约与稳定对象键脱钩

`src/server/notifications/cards.js:17–26,62–73` 为真实 A03/A06 汇总卡出料 `aggregate`，`src/web/shell/notification-model.js:19–23` 与 `notification-text.js:41–47` 消费同一字段。`tests/unit/web/1057-notification-recurrence-realtime.test.js:98–105` 同时验证将汇总键替换成 `archive-batch` 后计数文案、增长提醒照常，以及普通卡取得旧 `A03:all` 字符串时仍按普通计数表示。生产消费者中已无旧键判据。

## 3. 五项要求与运行验证

| 最高要求 | 实际核对 |
|---|---|
| 1 功能完整 | F04 的 seq 1、F05/F06 的 seq 1103 仍阻断。本轮 `PASS` 数是锁定问题池已关闭的项数。12 条施工账的 `loc/plan/ev/status` 字段与 `rule-table.md` 对齐，证据文件和所列行号存在。现有账面「已实现」不能替代本报告的行为判定。 |
| 2 模块化 | 代码文件超限数为零。新增边使用组合根注入，健康域的 `faultNotices` 由组合根供通知投影，`accountOf` 供健康详情读取。通知运行代际位于既有 Vue `store.js:145`，读取和写入经其导出函数。到期计时器和请求序号是 `SourceReminders.vue` 实例状态。`randomUUID()` 出于路由工厂一次调用，`runId` 为该路由实例的不可变值。新增路径未见 `extends`。F08 的两个客户端 API 按各自生产调用方核对了职责。 |
| 3 禁止补丁套补丁 | 未发现第二套拒绝事务或故障持久状态。单次拒绝复用原有事务与撤销，重复拒绝仍违反可靠撤销的义务。两个故障入口读取同一仓储，F06 缺的是现有业务动作和读面的接线。 |
| 4 禁止无用判定或公开面 | F07 的生产不可达默认分支已移除。`verify-readers` 继续列出动态注册的 `stream-wiring.js` 事件键；`panel-stream.js:12–17` 有实际生产注册和消费。新增到期字段、账号故障投影、运行代际、汇总字段均有读面。 |
| 5 修改空间 | 汇总、专项区和固定相对顺序由服务端出料，两处汇总消费者共用 `aggregate`。更换稳定键的反例通过，F09 关闭。 |

独立定向结果：

- 决定性八文件 `28 pass / 0 fail`，包含 `1-source-reminder-snooze-ui`、`1057-notification-recurrence-realtime`、`1046-notification-run-history`、`1-source-reminders`、`1103-account-fault-evidence`、`1103-review-open-provider`、`1103-review-deeplink` 和 `1041-stream-wiring`。
- 用 `node --test --test-concurrency=1 --test-reporter=tap` 复跑下列定向集合，得到 `# tests 535`、`# pass 535`、`# fail 0`。其中包含上述 28 项。

```text
tests/unit/web/*.test.js
tests/unit/notifications/*.test.js
tests/integration/notifications/*.test.js
tests/unit/attribution/*.test.js
tests/integration/attribution/*.test.js
tests/unit/account-health/*.test.js
tests/integration/account-health/*.test.js
tests/unit/platform/m7-negatives.test.js
tests/unit/cover/748-inplace-replace-cover-ready.test.js
tests/unit/download/732-background-progress-stream.test.js
tests/unit/waterfall/684-recovery-entry.test.js
tests/integration/waterfall/684-baseline-entry-points.test.js
tests/integration/waterfall/684-cold-start-baseline.test.js
tests/integration/waterfall/684-shared-cursor-broadcast.test.js
```

- 三个服务端直接调用方 `756-recovery-filter.test.js`、`526-create-routes-wiring.test.js`、`746-visible-priority-and-pool-tier.test.js` 另跑 `9 pass / 0 fail`。
- 独立运行四项校验器，得到 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=1724`。B08 账面 `18 已实现 / 2 待依赖 / 4 待填`。现有归属快照读得 `modules=416 seq=186/12 missing=0 state=16`。
- 按代码后缀实扫 `src` 和 `tests` 共 1096 件，`CODE_COUNT=0`。`main.js` 19,430 B，`store.js` 17,275 B，`ReviewWorkbench.vue` 16,978 B。

主控的构建记录为 724 modules、退出 0。本席的交互证据为实际 Vue SFC 的 Node/VNode 探针，另核 Playwright 夹具和断言。整改报告还披露最后一次全仓串行 `1985 pass / 7 fail / 1 skip`，含备份、数据库迁移断言及 720 下载等待终态。本轮按锁定池复审并独立运行定向集合，全仓零失败的技术出口仍未获证。该全仓记录单列，F04–F06 由本轮独立复现阻断。

B08_M2_BUILD_REVIEW_SECOND_R2: PASS 6 / FAIL 3
