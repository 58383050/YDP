# B08 M2 二审 r1 整改报告

## 逐项证据

| 阻断 | seq／判据 | 实现位置 | 用例 | 可验证行为 |
|---|---|---|---|---|
| F01 | 1057 | `src/web/shell/notification-model.js:13` | `tests/unit/web/1057-notification-recurrence-realtime.test.js` | B04 再次失败、C04 等待结束及 A15 状态迁移按可见性更新未读，次数、时间、百分比和 B04 自动回队／开跑仍按进度刷新。 |
| F02 | 1046、1047 | `src/server/notifications/routes.js:24`、`src/web/shell/NotificationSidebar.vue:134` | `tests/integration/notifications/1046-notification-run-history.test.js` | 同代际 SSE 重连保留 A04、A06 已解决卡。以同一数据库重新装配 HTTP 服务、保持同一侧栏模型时，新代际按活动事实重建。 |
| F03 | 1103 | `src/server/notifications/zone-registry.js:28`、`src/server/notifications/cards.js:39` | `tests/unit/web/1103-review-deeplink.test.js` | 归属和来源冲突待核在重要区固定项之后，普通账号归属审核仍在普通区。三条卡均按准确记录 ID 跳转。 |
| F04 | 1 | `src/server/notifications/snooze.js:28`、`src/web/artist-panel/SourceReminders.vue:53` | `tests/unit/web/1-source-reminder-snooze-ui.test.js`、`tests/integration/notifications/1-source-reminders.test.js` | 最早到期时自动重取，卸载清理计时器。长暂缓分段等待，已找到或已归档来源按现行规则排除。 |
| F05 | 1103 | `src/server/attribution/review.js:129`、`src/web/review/ReviewItem.vue:43` | `tests/integration/notifications/1103-review-open-provider.test.js`、`tests/unit/web/1103-review-deeplink.test.js` | 原卡提交原裁决端点。拒绝和审计落在同一事务，原证据留存，撤销恢复待核。 |
| F06 | 1103 | `src/server/account-health/faults.js:83`、`src/web/review/ReviewWorkbench.vue:171` | `tests/integration/notifications/1103-account-fault-evidence.test.js` | 未可信 404 零卡，两次可信 404 汇成同一主待办。通知与行内入口共用共享标识，读取持久证据和处置状态。通知装配经健康域回调读取。 |
| F07 | 第 4 项 | `src/web/shell/stream-wiring.js:10` | `tests/unit/web/1041-stream-wiring.test.js` | 修订回调成为必传契约，既有调用用例显式注入；SSE 发布名从组合根注入。 |
| F08 | 第 2 项 | `src/web/shell/notification-api.js:20`、`src/web/artist-panel/source-reminder-api.js:8` | `tests/unit/web/1-source-reminder-snooze-ui.test.js` | F13 与画师来源提醒按各自调用方分离。 |
| F09 | 第 5 项 | `src/server/notifications/cards.js:17`、`src/web/shell/notification-model.js:22`、`src/web/shell/notification-text.js:44` | `tests/unit/web/1057-notification-recurrence-realtime.test.js` | 汇总标识随卡出料。改动稳定键后未读与数量文案仍按汇总语义工作。 |

## 实跑记录

- `npm run build` exit 0，724 modules transformed。构建输出含 Sass 弃用及分包体积警告。
- `node --test --test-concurrency=1` 的 B08 和跨层定向集（web、notifications、attribution、account-health、820 守卫及全部受影响的 SSE 工厂夹具）通过 484 项，0 失败。F01–F09 决定性六文件另跑通过 22 项，0 失败。
- 红态实录：第一批新增回归在接力基线上通过 10 项、失败 4 项，分别命中普通区未读、汇总消费、同屏到期和拒绝。代际用例红态 `typeof runId` 实际为 `object`，可信故障用例红态为 `ENTRIES[entry.target.kind] is not a function`。
- `CODE_COUNT=0`，扫描 `src` 与 `tests` 的 1096 个代码文件。`src/server/main.js` 19,430 B，`src/web/shell/store.js` 17,275 B，`src/web/review/ReviewWorkbench.vue` 16,978 B。
- 四校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=1724`。需求包离线核验 `PASS_PACKAGE_CHECKS_ONLY`。
- 工作区候选指纹（变更的 `src/`、`tests/` 与 B08 `fill.json` 路径排序，以路径、NUL、原始字节、NUL 依次计算 SHA-256）为 `FILE=61 SHA256=03042647d39e495074f93ec892bbb3dda0c52c0c694343bc9326daf796d066a8`。
- 归属快照 `contract-snapshot-remediation-r1.json` 生成成功，`modules=416 seq=186/12 missing=0 state=16`。`fill.json` 的 12 条施工行证据与定位已更新，UTF-8 无 BOM。G 行终态留待全工程终局勾选。
- 浏览器证据范围为真实 SFC 的 Vue 渲染、计时与同一侧栏会话对两个 HTTP 服务的读面交互。现有 Playwright 的 184 用例仍断言旧的「未找到」提示，本轮将真实共享标识的证据读取作为 Node 集成回归。

## 全仓验证

- 首次并行全仓复跑通过 1983 项、失败 10 项、跳过 1 项。其中下列四项单独运行仍失败：备份 seq 780 返回 `backup_write_failed`，seq 56 守卫匹配到既有 `RestoreCard.vue`，数据库迁移表清单缺 `source_reminder_snooze`，以及备份 seq 29 的公开面断言。全仓并行结果另外涉及旧的下载与补回测试。
- 全仓串行复跑通过 1985 项、失败 7 项、跳过 1 项。除上述四项，`720-obtained-size-admission.test.js` 的三项等待任务终态断言同样能单文件复现，实际状态仍为 `running`。最后一次可见性修订后重跑构建、定向集、决定性回归与验证器，结果见前节。全仓零失败门禁未达成。

## 最高要求第 2–5 项执行自查

2. 模块化：来源提醒 API 由来源管理组件调用；F13 API 服务侧栏和两个人工处置弹窗。健康域通过服务回调提供通知投影，SSE 发布由组合根注入，两条依赖守卫已过。通知运行代际纳入既有 Vue store，计时器和请求序号归组件实例；新增代码零 `extends`、零未登记模块级可变状态。
3. 禁止补丁套补丁：拒绝沿原审核事务、审计和撤销链。可信故障沿原持久主待办读取，F13 与行内入口共享标识。来源到期仍由同一暂缓判据裁定。
4. 禁止无用判定或公开面：SSE 通知修订回调必传。到期字段、汇总字段、运行代际和健康域读面均有生产消费方，零读者校验通过。
5. 修改空间：汇总语义随卡提供，前端表现和未读均消费同一字段。分区及重要区次序由服务端登记；卡键承担稳定身份。

施工复核证据已备齐。全仓门禁及独立复审仍有待处理项。

