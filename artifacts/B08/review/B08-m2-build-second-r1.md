SECOND_REVIEW_FULL: FAIL/9

# B08 M2 施工二审全量 r1

## 1. 候选与审核范围

本轮覆盖 `1, 1045, 1046, 1047, 1048, 1051, 1055, 1056, 1057, 1058, 1059, 1103`。对照现行规则原件、施工义务摘录、账目、源码与运行证据。

独立运行 `node D:/tmp/b05-fp.cjs`，得 `FILE=1130 BYTES=80039 SHA=c47570fe80887df1673c243ecb072cd26fd64380d15dfc5cfd24be94a80257b2`，与派单一致。代码后缀过滤后的体积扫描 `CODE_COUNT=0`。`src/server/main.js` 为 19,271 B，`src/web/shell/store.js` 为 17,262 B。

## 2. 逐 seq 核对

对照 `02_现行规则原件_已修正/`，12 项 `rule` 正文与派单摘录逐字一致。`artifacts/B08/rule-table.md:12,19–22,25,29–33,35` 的 `loc/plan/ev/status` 均与 `fill.json` 对齐，所列路径、行号范围和用例文件均存在。以下结论另核实际可达行为。

| seq | 本轮核对 |
|---:|---|
| 1 | 自然月计算和持久计数由 `src/server/notifications/snooze.js:16`、`routes.js:47` 负责。`routes.js:23` 在重读时按当前账号和期限过滤，`SourceManagerModal.vue:51` → `SourceReminders.vue:44–63` 接通打开、手动暂缓和重取。核查同屏状态和缺源事实的边界见后文。 |
| 1045 | `cards.js:58` 产生普通区单卡，`routes.js:66` 读清单。`NotificationSidebar.vue:166–169` 分开打开 A03/A04。`ArchivePendingDialog.vue` 先选择后显式确认，`notification-api.js:24–27` 调既有账号 PATCH。`artist-panel/query.js:62` → `ArtistRow.vue` → `RowStatus.vue:18` 保留账号待确认。恢复正常的既有业务副作用单独核对。 |
| 1046 | `cards.js:61–62` 出待确认候选，`notification-targets.js:9` 传原候选 ID。`BindingCandidateDialog.vue:42–59` 打开只读，确认与否认走各自端点，否认时复选框控制独立建画师。候选读接口集成用例验证身份表快照无变化。 |
| 1047 | `notification-domain.js:40` 读真实补回待审项，`cards.js:68–69` 汇总件数，`NotificationSidebar.vue:170` → `App.vue:42` → `RestorePanel.vue:13` 到集中审核。审核组件原有确认、丢弃、重试动作由用户另点。补回保存与结案共用 `download-changed` 回收侧栏待审数。 |
| 1048 | `notification-domain.js:28–33` 读取抓取故障链，`cards.js:30–34` 保留恢复界线和真实任务状态，`NotificationUnit.vue:6–16` 呈现 B04；`1048-crawl-failure-card.test.js:10` 确认普通区与无臆造点击。B04 的未读状态变化另见阻断项。 |
| 1051 | `download/panel.js:28` 与 `notifications/cards.js:75–78` 将真实网络故障或取源等待变成普通区 C04。`notification-text.js:19–21,32,40–47` 显示作品页和状态，`target:null` 不提供重试按钮。既有下载链负责自动继续，离线、恢复及非网络负例的集成用例均纳入复跑。 |
| 1055 | `NotificationSidebar.vue:5–17,29` 与 `NotificationUnit.vue:14–31,44–49` 分别挂未读数、未读标记及清理。`notification-model.js:66–79` 只清已解决对象，未读与业务处理分离。收起后异步可见性与状态复取见后文。 |
| 1056 | `notification-model.js:41–62,83–89` 用通知码分组，未读按卡计，新类置顶、旧类保留顺序。`NotificationUnit.vue:34–50` 保留对象独立状态，`notification-targets.js:14–16` 仅映射有落点的活动对象。重要区跨批指定条目见 F03。 |
| 1057 | 浮层由 `App.vue:36` 挂在内容槽外。`stream-wiring.js:16–40` 接现有 SSE，确认成功后从真实数据更新待办计数，最后一项消失后原地保留已解决记录。新对象触发整组未读和同状态刷新不增未读有用例。N13 普通区实质状态变化漏报，见 F01。 |
| 1058 | `notification-visibility.js:9–16` 按标题交叉比例交付可见键，`notification-model.js:27–37,66–70` 整卡已读；同 key 未清理复发沿用既有位置。可见键所属视图与程序会话交界见后文。 |
| 1059 | `NotificationSidebar.vue:33–45,185–201,216–227` 把两区放进同一 `overflow-y:auto` 内容区。`fixed` 位于整个浮层和把手，区内标题和卡片与普通区一起滚动。`1059-sidebar-single-scroll.test.js:44–81` 断共享容器、分区次序、空区与 CSS 条件。 |
| 1103 | `notification-targets.js:7` → `routes.js:21–22,43` → `main.js:124–126` → `App.vue:11` → `ReviewWorkbench.vue:137–158` 按原记录 ID 选中、滚动至原审核卡。`ReviewItem.vue:15` 展示实际证据，点击通知本身无业务写入；`TopBarActions.vue:32` 和 `topbar-model.js` 的七项无审核主导航。现有行内右键「详细记录」为 G-CAND-192 明确保留。专项分区、对应操作、账号待办接入分别见 F03、F05、F06。 |

## 3. 阻断项与跨层反证

### F01 · seq 1057，N13 漏掉普通区的关键状态变化

`GENERAL_LOCKED.json:116` 以变化的重要性为条件，排除的是进度百分比。同一行另用「重要区」指区域顺序。`src/web/shell/notification-model.js:15–29` 则传入 `unit.zone === 'important'`，普通卡只在复发、添对象或汇总计数增加时重新未读。`src/server/notifications/cards.js:28–34` 的 B04 开放故障链在任务重试运行与再次失败之间保留同一 key，`notification-text.js:25–29` 将 `running` 与 `failed_retryable` 明确展示成不同状态。一个已读 B04 从执行中再次失败待重试，收起的侧栏未读数仍为零。C04 从等待网络变为已解决时亦漏掉更新。

只读 Node 探针用真实 `buildCards` → `applyCards` → `markVisibleRead` → `applyCards` 隐藏态消费，有如下输出：

```text
N13 B04 before=running after=failed_retryable solved=false unread=0
N13 C04 before=waiting after=waiting solved=true unread=0
```

`1057-notification-recurrence-realtime.test.js:16–21` 只用 A15 断状态变化。整改用实际用户可辨识的状态迁移验证普通区和重要区，分别覆盖不可见重新未读、可见直接已读、进度和次数变化不触发。普通调度中间态是否重要可按业务语义判定。

### F02 · seq 1046/1047 的 G30 联动，后端重启后浏览器仍保留上轮历史

G19 和 G22 引用 G30 的重启策略。`GENERAL_LOCKED.json` 的 G30 N02–N04 与 D004 明确已解决历史仅当次运行展示，后端重启按实际活动待办重建。`src/server/artist-panel/stream.js:35–43` 每次接入只发相同的 SSE 注释。原页面继续开启时，`src/web/shell/panel-stream.js:16` 的 EventSource 重连，`stream-wiring.js:36–40` 的 `open` 仅自增 revision，`NotificationSidebar.vue:100–102,127–135` 用旧 Vue 会话模型与新响应合并。`notification-model.js:16–18,48` 保留上轮已解决项，没有后端代际或重建边界。受影响的历史包括 A04、A06 及 S10-2。

只读 Node 探针执行生产 `open` 处理器及侧栏 revision watcher。先对审核记录 7 建立已解决卡，再在 `open` 时提供新后端的活动记录 8，输出 `SSE_OPEN 1 [["S10-2:8",false],["S10-2:7",true]]`。现有 `1054-rebuild-after-restart.test.js` 验证了服务端 GET 的事实重建，未覆盖保持打开的前端。验收须跨同一页面的真实后端重启，验证历史退出、真实待办保留，且同进程断线重连仍保持当次会话历史。

### F03 · seq 1103 与跨批入口，归属和来源冲突待核全部落普通区

现行 G-CAND-499（`G_CURRENT_EFFECTIVE_CLEAN.json:4317–4322`）与 G-CAND-520（`:4533–4539`）明确把实际作品归属／来源冲突待核入口放在 F13 重要区并直达既有工作台。`ledger/BATCH_PLAN.csv:479,500` 的 B03 seq 478、499 在 `artifacts/B03/fill.json` 已将 F13 挂载交给 B08。`notification-domain.js:39` 传完整 open 审核项，`cards.js:64–65` 抹平具体种类，`zone-registry.js:34–35` 令所有 `S10-2` 普通，`NotificationSidebar.vue:87–89` 只按所给区渲染。新增的 M2 宿主由此把真实待核放在错误区域。

真实聚合器与 `entryActionOf` 探针输入 `work_owner_pending(71)`、`source_conflict(72)`、`account_ownership(73)`，分别输出 `S10-2:71 normal #/review/71`、`S10-2:72 normal #/review/72`、`S10-2:73 normal #/review/73`。整改验收须同时保留按记录 ID 的直接定位、专项待核的重要区位置、其余普通待办归属，以及 A02＞A01＞A15＞A09 的既有相对顺序。

### F04 · seq 1，来源管理停留在原视图跨到期点时提醒不重显

G-CAND-01 要求到期再次按现行规则显示。`src/server/notifications/routes.js:23–30` 仅返回已经到期的 `items`。`src/web/artist-panel/SourceReminders.vue:39–46,48–63` 的重取触发点只有首次创建、账号数组变化和主动暂缓成功。用户在暂缓截止前打开来源管理并保持打开，截止点已过且该来源仍缺失时界面维持旧列表。无截止信息或到期刷新接线。

用实际 SFC、可控时钟和真实 `isSnoozed` 做只读 VNode 探针，在响应后把时钟移至截止时刻，输出 `SOURCE_OPEN due=true reads=1 rendered=0 watchers=accounts`。重新挂载后输出 `SOURCE_REOPEN reads=2 rendered=1`。原集成用例 `1-source-reminders.test.js:21–26` 在时钟推进后另发 GET，证明服务器判断，未覆盖同屏恢复。验收应覆盖同屏跨期限，并由既有账号和暂缓事实抑制已经找到或处理的来源。

### F05 · seq 1103，普通人工审核事项缺少匹配的拒绝动作

S10-2 明列证据详情及匹配的确认／拒绝／暂缓。使用现有 `tests/integration/notifications/1103-review-open-provider.test.js:8` 的 `source_conflict`：点击 F13 中相应卡进入工作台后，`src/web/review/ReviewItem.vue:29–45` 仅有确认、暂不处理和其他见备注。`EvidencePanel.vue:64` 的「驳回建议」属于 AI 建议闸门，仅在有对应建议时适用。`src/server/attribution/review.js:31,95–129` 的普通审核也只接受这三个结论，`other_note` 会创建 AI 工作且保持待核，语义不同。

只读 Node 探针渲染待核 `source_conflict` 的实际 SFC，得到 `REVIEW_MENU confirm,pause,other_note`。对同种事项调用生产 `applyDecision` 得 `REVIEW_REJECT 400 invalid_verdict`。`1103-review-deeplink.test.js:21–25` 的哈希断言覆盖定位标识，未覆盖定位后的拒绝路径。整改按不同审核事项匹配既有或明确授权的裁决语义，沿原审核域保存和审计，避免另造裁决链。

### F06 · seq 1103，已可靠确认的账号故障待办仍进不了 F13

S10-2 要集中系统待裁决事项。G-CAND-174（`G_CURRENT_EFFECTIVE_CLEAN.json:1091–1094`）把可信账号级故障的主待办并入既有 F13 路径；G-CAND-192（`:1199–1202`）保留对应账号右键详细记录。`src/server/account-health/faults.js:22–36` 与 `account-health/repository.js:46–54,71–82` 已产生并持久化 `acct:<id>:homepage_404` 主待办；`artist-panel/query.js:14–29` 读同一事项。M2 消费的通知 GET 在 `notification-domain.js:34–44` 没有此提供面，归属审核 `review.listView` 也只查自己的事项集。现有 `SourceButtons.vue:204–211` 导航用共享标识，而 `ReviewWorkbench.vue:161–167` 只查归属审核 `subject`，对这条正常产生的账号故障给未找到。

只读 Node 探针使用内存 SQLite、真实迁移、`recordTrusted404` 和生产 `createNotificationWiring`，读得 `SOURCE_FAULT acct:1:homepage_404 open attribution=0 notifications=0`。验收须让可信故障在 F13 能打开该事项并读取原证据，保留行内详细记录，两个入口使用同一共享标识及现有处置状态。临时、不可信 404 仍由健康域原判据排除。

### F07 · 第 4 项，通知修订回调保留生产不可达的空实现

`src/web/shell/stream-wiring.js:5–12` 给 `bumpNotificationsRevision` 设 `() => {}`；`src/web/main.js:105–114` 是 `src/` 唯一装配方，必传真正的 `store.js:155–157`。`rg -n 'createStreamHandlers\(' src tests` 显示省略参数的调用来自旧测试夹具，例如 `tests/unit/cover/748-inplace-replace-cover-ready.test.js:65`。回调默认分支只服务测试，施工报告 §五亦已自报。让装配契约要求该回调，测试各自按其场景注入依赖。

### F08 · 第 2 项，独立的来源暂缓与 F13 处理耦合在新 API 模块

`src/web/shell/notification-api.js` 有两个互不依赖的生产调用集合。`NotificationSidebar.vue:62`、`ArchivePendingDialog.vue:28`、`BindingCandidateDialog.vue:31` 消费第 20–35 行的 F13 卡和处理面。`artist-panel/SourceReminders.vue:21,48–63` 单独消费第 38–41 行，独立挂在 `SourceManagerModal.vue:51`。移除整个 F13，来源提醒两个输出仍服务 seq 1；移除来源提醒，其他七个输出和 F13 全部调用方仍成立。施工用例 `1-source-reminder-snooze-ui.test.js:44–48` 还明确断言该功能不进 F13。两组共享请求封装和 URL 前缀，交付的是不同产品问题。服务端 `notifications/routes.js:23–30,47–59,83–88` 正好展示同一分界。按两组真实调用方归口，HTTP 接线可延续现有组合方式。

### F09 · 第 5 项，汇总卡语义在稳定键和两个消费模块重复表示

`src/server/notifications/cards.js:57–69` 用 object key `all` 生成两种汇总卡。`src/web/shell/notification-model.js:9–10,23` 与 `notification-text.js:40–44` 各自通过 `` key === `${code}:all` `` 反推同一业务事实，分别决定新增对象触发未读和「待处理 N 项」文案。`rg -n 'isAggregate|\$\{entry\.code\}:all|A03.*, .all.|A06.*, .all.' src/server/notifications src/web/shell` 可定位三个模块。调整对象键要同时更改生产者、未读模型和展现层，否则同一真实汇总项会被显示为「N 次」并漏掉计数增长提醒。把汇总语义作为一处明确的出料契约，稳定键仅供合并与复发识别。

## 4. 结构与施工选择

### 五项判定

| 最高要求 | 本轮结果 |
|---|---|
| 1 功能完整 | 12/12 有对应实产用例，7 条本轮功能核对通过。seq 1、1046、1047、1057、1103 仍有 F01–F06 的义务缺口。seq 1054 作为 G30 联动核查，未另列入 12 条分母。 |
| 2 模块化 | 单文件体积通过。新代码无 `extends`。新增事件由 `main.js` 组合根注入、`panel-stream.js` 唯一订阅。新增会话可变态只有 `store.js:145` 的 Vue observable，生产侧由 `NotificationSidebar.vue:80,127–163` 读并经 setter 写，`main.js:111` 注入 revision 自增，观察器与请求序号归组件实例。F08 阻断单一职责，F09 暴露消费端把对象键当业务字段的接口耦合。 |
| 3 禁止补丁套补丁 | 现有归档、候选确认与否认、待审补回、审核工作台、事件通道均有实际生产复用，未发现新增第二套业务写入。暂缓期限和持久计数仍由现有 `notifications/snooze.js` 与仓储裁定。 |
| 4 禁止无用判定或公开面 | F07 阻断。`verify-readers` 判 `ZERO_READER 0`。扫描把 `createStreamHandlers.identity-changed`、`.notifications-changed` 列为 `TEST_ONLY`，生产实际由 `panel-stream.js:12–17` 动态注册且有服务端发布方，属扫描读不到的间接消费。 |
| 5 修改空间 | F09 阻断。重要次序本身由 `zone-registry.js:16` 维护，经 `cards.js:84–86` 出料 `rank`，UI 消费该值，未发现客户端第二份 A02/A01/A15/A09 次序表。 |

### 模块职责及调用方复核

- `notification-model.js` 的合并、未读、分组和清理供侧栏维护同一通知会话，移除该会话模型时这些输出一起失效。`notification-visibility.js` 的生产调用方只有侧栏，移除真正可见判定即无需该观察器输出。`notification-text.js` 与 `notification-targets.js` 的生产调用方都是 `NotificationUnit.vue`，移除卡内文案或点击路由各自分别消灭其输出。F09 涉及这些模块交换的汇总事实。
- `NotificationSidebar.vue` 由 `App.vue` 挂载，输出均服务侧栏宿主。`NotificationUnit.vue` 由侧栏渲染，负责单卡和组内操作呈现。`NotificationDialog.vue` 仅由归档与候选弹窗消费，移除两者共享的弹窗外壳时插槽、关闭及反馈面一起失效。两个弹窗自身由侧栏打开，分别以 A03 注销处置和 A04 弱关联裁决为职责。
- `SourceReminders.vue` 只由来源管理挂载，移除 seq 1 提醒就无需展示、暂缓及重取。装配方的 `artistNameOf`、`accountsOf`、`candidateOf` 来自身份仓储公开读面，使用者与调用目的分别为待归档和候选详情显示、补源判定、候选详情。`getCandidate` 经仓储完成证据 JSON 解码，新 GET 输出为明确的传输字段。F08 指出两套 API 职责的实际边界。
- `createNotificationWiring` 由服务端组合根经 `src/server/http/routes.js` 挂入 HTTP 层，领域按提供函数隔离。`buildCards` 生产出口供这一装配方投影卡片。`createStreamHandlers` 的生产使用方是 `main.js`，每个事件输出都是同一 SSE 通道的分发接线，其中 F07 的新可选参数应成为真实装配依赖。

### `[选择]` 逐项核对

| 项 | 处理 |
|---:|---|
| 1 | 同码分组与按对象结案覆盖通常通知。同一审核类的专项位置仍受 F03 约束。 |
| 2 | **不接受直接用区域代替变化语义。** 执行中→失败待重试及等待网络→已解决的反例见 F01。跳过百分比、既有次数与时间刷新符合 N13。 |
| 3 | `applyCards` 无当前时间输出，删除 `nowMs` 合理。 |
| 4 | 标题交叉比例阈值 0.5 与分组标题可见规则相容，Node 用例验证阈值与停止事件。这组证据未覆盖浏览器时间与遮挡。 |
| 5 | 打开时补取有实际读取方。A02 登录事实变更的被动接线边界见 O02。 |
| 6 | 按候选 ID 的新确认面有真实读写路径。接受／否认均已是显式用户动作，业务规则由身份端点统一执行。 |
| 7 | **接受二次确认后的「恢复为正常」调用既有恢复动作。** 内存库实测 `ARCHIVE_BEFORE pending_archive 1` → `ARCHIVE_AFTER active 0`，下一轮抓取范围由 `crawl/scope.js:5–8` 推导为全量。按钮标题「不归档」和确认文案「不归档并恢复为正常」包含不同粒度的意思，记录为 O01。 |
| 8 | 已解决对象只保留历史展示和清理，活动对象仍可进入匹配入口。 |
| 9 | 单画师来源管理可获得明确画师 ID，符合暂缓粒度。挂载位置可以保留，到期刷新见 F04。 |
| 10 | 审核记录 ID 有实际解析、定位和未找到反馈，专项位置和业务义务见 F03、F05、F06。 |
| 11 | `/api/notifications` 已登记于 820 守卫。两个独立前端问题混装在 API 模块见 F08。 |
| 12 | 未预置无真实对象的行内报错目标，原有反馈可继续工作。F06 是已存在的可信账号故障主待办。 |
| 13 | A01 真实提供与 `waterfall-changed` 接线仍有 M3 归属。 |

### 非阻断观察

- O01：A03 的「不归档」标签可更精确地说明会恢复正常，以及账号级全量标记会重置。本轮确认对话框已明确恢复正常，调用沿用既有人工恢复链，GM-238–240 的可靠自动恢复判据仍在原业务范围。
- O02：seq 1044（G16）账面归 B02。已接 A02 的 `notification-targets.js:6` 将 P/D 都送到同一个平台账号页，`AccountPanel.vue:33–37` 由用户再选平台。`main.js:134,138–140,322–324` 的登录事实只写日志，`AccountPanel.vue:101–106` 在登录完成后仅刷新账号列表，F13 待下次 GET 才消化该事实。两处都是已接 A02 的实际联动边界，本轮只登记。
- O03：施工报告披露红态未运行。布局、悬停和 `IntersectionObserver` 用例以 VNode、CSS 和替身为证据，实机几何及鼠标行为没有独立结果。`G-SIDEBAR-SCROLL` 的 DOM/CSS 结构与分区相对顺序有直接证据。

## 5. 验证记录与结论

- 独立复跑 `node --test --test-concurrency=1 --test-reporter=tap 'tests/unit/web/*.test.js' 'tests/unit/notifications/*.test.js' 'tests/integration/notifications/*.test.js'`，输出 `# tests 284`、`# pass 284`、`# fail 0`。
- 独立复跑 `node --test tests/unit/platform/m7-negatives.test.js`，`8 pass / 0 fail`。另跑以下九个调用方文件，输出 `# tests 62`、`# pass 62`、`# fail 0`。

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  tests/unit/cover/748-inplace-replace-cover-ready.test.js `
  tests/unit/download/732-background-progress-stream.test.js `
  tests/integration/identity/repository.test.js `
  tests/unit/attribution/review.test.js `
  tests/integration/account-health/sse.test.js `
  tests/integration/account-health/actions.test.js `
  tests/integration/waterfall/684-shared-cursor-broadcast.test.js `
  tests/integration/waterfall/684-cold-start-baseline.test.js `
  tests/integration/waterfall/684-baseline-entry-points.test.js
```

- 独立运行 `verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B08`、`verify-readers.mjs`，末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=1717`。B08 的现有账面仍为 18 已实现、2 待依赖、4 待填。归属快照实读 `modules=415 seq=186/12 missing=0 state=16`。
- 主控的 `npm run build` 结果为 723 modules、exit 0。本席验证范围为只读 Node 探针、定向测试、源码与静态门禁。交付前再取候选指纹，与 §1 一致。

`PASS` 计本轮功能核对通过的 seq，共 7 条（1045、1048、1051、1055、1056、1058、1059）。`FAIL` 计独立阻断根因，共 9 项。两项计数采用不同口径。

B08_M2_BUILD_REVIEW_SECOND_R1: PASS 7 / FAIL 9
