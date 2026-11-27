SECOND_REVIEW_FULL: FAIL/2

# B08 M2 施工二审全量 r3

## 1. 候选与复审范围

本轮复核 F04、F05、F06 及本轮改动的直接生产调用方。沿用 r2 对 F01、F02、F03、F07、F08、F09 的关闭结论。独立运行 `node D:/tmp/b05-fp.cjs` 得 `FILE=1134 BYTES=80367 SHA=6a7f74fd1fb0eabb5201b61ebab3e8a9b35c4ff747521f4f5b53761451381a16`，与派单一致。

## 2. 锁定问题池复审

### F04 · 仍阻断。账号变更读取可中断正在执行的到期重取

`src/web/artist-panel/SourceReminders.vue:48–51,74–86` 已封住卸载后的暂缓回执。`tests/unit/web/1-source-reminder-snooze-ui.test.js:87–104` 实跑确认 GET=1、计时器=0。`SourceReminders.vue:63–72` 对计时器发出的读取失败每 5 秒重试，`:107–131` 的正常单请求回归已经验证在原视图重显。

到期时间与账号刷新是同一组件的两个生产触发点。`src/web/shell/stream-wiring.js:20` 的 `panel-changed` 触发 `src/web/main.js:127–136` 替换画师面板快照，`src/web/artist-panel/SourceManagerModal.vue:51,89–98` 把更新后的账号读面交给提醒组件。`SourceReminders.vue:39–42` 的账号 watcher 新发 `load()`，其默认 `retryOnFailure=false`。若到期读取已发出，随后账号快照刷新启动较新的读取，两次均遇短暂失败，旧到期读取因序号过期被丢弃，较新的账号读取只显示错误且不补计时器。到期任务因此停止，即使连接恢复、用户继续停留在原视图也不会重显。

只读 Node 探针用真实 SFC 的 Vue watcher、可控计时器和两个在途响应。先触发到期回调，再更新 `accounts` 属性，再拒绝这两次读取，输出如下。

```text
F04_AFTER_WATCH requests=3 timers=0
F04_AFTER_FAILURES requests=3 timers=0 reminders=0 has_error=true
```

验收应覆盖账号刷新与到期读取重叠时，最新的有效结果仍能继续完成到期检查。卸载后清理和账号已找到／归档的现有排除行为应继续通过。

### F05 · 关闭。重复拒绝保留原来的可撤销裁决

`src/server/attribution/review.js:96–106` 在读取审计链之前拦截已解决事项的重复 `reject`，返回 `409 item_resolved`，原事务、证据和撤销路径仍由同一审核域维护。独立运行 `tests/integration/notifications/1103-review-open-provider.test.js:32–49` 验证服务和 HTTP 两层拒绝重复请求，导出的生效裁决 ID 仍只有原拒绝，工作台 `canUndo` 为真，由原 HTTP 撤销端点恢复 `open`。同文件的单次拒绝、原证据留存、F13 待办恢复及普通 `confirm` 回归均通过。

### F06 · 仍阻断。处置发生于详情首读期间时，通知刷新被丢弃

已经打开并收到首个详情的页面能用 `panel-changed` 自动刷新。`src/web/review/ReviewWorkbench.vue:47–56,223–246` 接入原 `POST /api/accounts/:id/action`。`AccountFaultDetail.vue:2–10` 保留持久证据和处置插槽。独立跑 `tests/integration/notifications/1103-account-fault-evidence.test.js:63–122`，确认行内 `normal` 经真实 HTTP、SQLite、SSE 分发、Vue watcher 将已加载的详情改为 `resolved`，同标识复发后工作台按钮也走原端点并结案。`tests/e2e/fixtures/m3-env.js:62–73` 已注入 `accountOf`。Playwright 源码现有真实故障处置和未知标识未找到两个独立场景；Chrome 三项通过来自主控实跑记录。

`ReviewWorkbench.vue:113–123,189–199` 对尚未读完的故障详情仍丢失更新。初次打开详情时 `accountFault` 为 `null`。如果持久状态在首个详情 GET 的快照和响应交付之间被行内处置或后台探活更新，现有 `panel-changed` 确实推进通知 revision，但 watcher 只在 `accountFault` 已赋值时重取。首个旧响应随后仍可提交，界面继续显示待处理并保留「正常」按钮。现有回归从 `waitForState('open')` 之后才派发事件，未覆盖初读期间。

只读 Node 探针用真实 SQLite、账号健康 GET/POST 处理器、SSE 分发、Vue store 和工作台 SFC。先取得初读 `open` 快照并暂缓交付，调用真实 `normal` 处置并交付 `panel-changed`，最后释放旧响应，得到如下输出。

```text
F06_EVENT_WHILE_FIRST_READ applied=true db=resolved page=null reads=1
F06_FIRST_RESPONSE db=resolved page=open reads=1 normal_buttons=1
```

接口复核还有同一处置链的结构问题。`src/server/account-health/faults.js:6–7,12–15` 是共享标识及主页故障定义的权威。`ReviewWorkbench.vue:98–101` 新增正则解码这一标识，同时复制 `homepage_404` 的动作适用规则。服务端 `account-health/routes.js:89–98` 已能定位真实账号和故障，动作适用性及动作目标应通过明示的读面契约获得。这样共享标识继续用于定位，行内与工作台仍能复用同一个处置规则。

## 3. 五项要求、验证记录与结论

| 最高要求 | 复审结论 |
|---|---|
| 1 功能完整 | F04 的 seq 1 和 F06 的 seq 1103 各有一个已复现的生产联动缺口。守卫和原撤销链已关闭 F05。12 条施工账的 `loc/plan/ev/status` 均与 `rule-table.md` 对齐，所列实现行和用例文件均存在。 |
| 2 模块化 | `AccountFaultDetail.vue` 只由 `ReviewWorkbench.vue` 消费，移除账号故障证据展示即无需其输出。两组件组合接线，新增计时、请求状态和处置状态都归实例，无新增 `extends` 或未登记的模块级可变态。F06 的共享标识解码仍耦合到服务端实现。1097 个代码文件超限数为 0。 |
| 3 禁止补丁套补丁 | F05 复用审核事务和撤销，账号动作沿用健康域的原写入路径，暂缓期限仍由服务端交付。F06 需保持动作适用规则只有一处。 |
| 4 禁止无用判定、校验 | 暂缓组件的销毁检查和读取序号服务已复现的生产时序，重复拒绝守卫有真实 HTTP 路径。新增证据子组件和通知 revision 的消费者有实际调用。`verify-readers` 通过。 |
| 5 修改空间 | F05 的改动限于原审核入口。F06 的新客户端正则使账号故障标识格式和动作适用条件需要在两层同步。 |

独立运行 `node --test --test-concurrency=1 --test-reporter=tap`，范围为 `tests/{unit,integration}/{web,notifications,attribution,account-health}` 中 r2 §3 已列的目录及同节所列单文件、三个直接服务端调用方。实际输出 `# tests 548`、`# pass 548`、`# fail 0`。另跑直接整改及账号健康七文件，`35 pass / 0 fail`，包含在 548 项内。第 2 节的两个只读探针覆盖现有回归之外的生产时序。

四项校验器独立通过，末行依次为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=1724`。现有 B08 账面为 18 已实现、2 待依赖、4 待填。实读归属快照为 `modules=417 seq=186/12 missing=0 state=16`。代码体积 `CODE_COUNT=0`，其中 `main.js` 19,430 B、`store.js` 17,275 B、`ReviewWorkbench.vue` 19,274 B、`AccountFaultDetail.vue` 654 B。

派单和施工报告记录构建 725 modules、退出 0，Chrome seq 184 三项通过。独立交互证据范围为 Node/VNode 和真实服务处理链，Chrome 结果使用该实跑记录。r2 记录曾披露全仓串行 7 项失败，r3 提供的实跑范围为定向集，全仓零失败门禁仍未获证。

本轮关闭 F05，F04、F06 仍阻断。`PASS 1 / FAIL 2` 仅计本轮三个问题，r2 已关闭的六项继续有效。

B08_M2_BUILD_REVIEW_SECOND_R3: PASS 1 / FAIL 2
