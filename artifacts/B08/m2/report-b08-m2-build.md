# B08 M2 施工报告（F13 侧栏宿主、生命周期、人工待办入口、seq 1 暂缓界面）

## 一、结论与必须先处理的事项

代码、用例、`fill.json` 已落盘。**本席按派单未调用 Bash/PowerShell：没有跑过任何用例、构建或校验器；红态也未实跑。** 下文「证据」一律是待主控实跑的用例名，`fill.json` 的 `已实现` 以实跑全绿为前提。

另外 Glob/Grep 在本会话报 `uv_spawn` 错误，无法全仓检索；受影响旧用例是按路径逐个抽查的，可能有漏。

主控先处理三项：

1. **`tests/unit/platform/m7-negatives.test.js` 的 820 (1) 预计会失败，本席未改**（该目录不在授权写入范围，且它是「新增前端请求出口须过审」的守卫）。本批新增出口前缀 `/api/notifications`（四个 GET 读面＋既有 `POST /api/notifications/snooze`，均不触发抓取/查新）。审过后在 `allowed` 数组末尾加：
   ```js
   // B08 M2 登记：F13 通知读面（GET 只读）与补源提醒暂缓（用户点击 POST），不触发抓取/查新。
   '/api/notifications',
   ```
2. **越出列名路径的改动一处**：`src/server/wiring/notification-domain.js` 增三行只读注入（`artistNameOf`／`accountsOf`／`candidateOf`）。原因：M1 没有给前端读暂缓状态、读单个绑定候选的接口，缺这两个读面 seq 1 与 1046 的界面做不出来。本席按派单「若不得已动服务端」处理，请追认或否决。`main.js` 未动。
3. **`artifacts/B08/rule-table.md` 需按新 `fill.json` 重新生成**（不在本席写入范围）。

## 二、逐 seq 对照

| seq | 实现位置 | 用例 | 状态 |
|---:|---|---|---|
| 1 | `notifications/routes.js:23`、`artist-panel/SourceReminders.vue`、`SourceManagerModal.vue:51` | `unit/web/1-source-reminder-snooze-ui`、`integration/notifications/1-source-reminders` | 已实现 |
| 1045 | `shell/ArchivePendingDialog.vue`、`shell/notification-targets.js` | `unit/web/1045-archive-pending-dialog` | 已实现 |
| 1046 | `shell/BindingCandidateDialog.vue`、`notifications/routes.js:33` | `unit/web/1046-binding-candidate-entry`、`integration/notifications/1046-binding-candidate-view` | 已实现 |
| 1047 | `shell/NotificationSidebar.vue:166`（打开既有补回面板） | `unit/web/1047-restore-pending-entry` | 已实现 |
| 1048 | `shell/NotificationUnit.vue` | `unit/web/1048-crawl-failure-card` | 已实现 |
| 1051 | `shell/notification-text.js`、`NotificationUnit.vue` | `unit/web/1051-download-waiting-card` | 已实现 |
| 1055 | `shell/notification-model.js:66,73`、侧栏把手 | `unit/web/1055-notification-unread-lifecycle` | 已实现 |
| 1056 | `notification-model.js:41,83`、`notification-targets.js` | `unit/web/1056-notification-order-grouping` | 已实现 |
| 1057 | `notification-model.js:15`、`stream-wiring.js`、`App.vue:36` | `unit/web/1057-notification-recurrence-realtime` | 已实现 |
| 1058 | `notification-model.js:27`、`notification-visibility.js` | `unit/web/1058-notification-visible-read` | 已实现 |
| 1059 | `NotificationSidebar.vue:33` | `unit/web/1059-sidebar-single-scroll` | 已实现 |
| 1103 | `notification-targets.js`、`shell/routes.js:43` | `unit/web/1103-review-deeplink` | 已实现 |

`1053`、`1054` 补了 M2 侧栏证据，仍为 `待依赖`（A01 归 M3；A09 无提供面）。`105/810/1043/1089` 未动。

界面证据全部是 `node --test` 层（纯函数、虚拟节点渲染、样式与装配原文断言）。**没有写 e2e**，浮层实际覆盖效果、悬停展开收起、真实 `IntersectionObserver` 行为未在浏览器验证。

## 三、文件清单

新增（源码）：
- `src/web/shell/`：`NotificationSidebar.vue`、`NotificationUnit.vue`、`NotificationDialog.vue`、`ArchivePendingDialog.vue`、`BindingCandidateDialog.vue`、`notification-model.js`、`notification-text.js`、`notification-targets.js`、`notification-visibility.js`、`notification-api.js`、`notification.css`
- `src/web/artist-panel/SourceReminders.vue`

修改（源码）：
- `src/web/shell/store.js`（`notificationsUi`）、`routes.js`（`review-item`、`platform-login` 两目标）、`stream-wiring.js`
- `src/web/App.vue`、`src/web/main.js`、`src/web/artist-panel/SourceManagerModal.vue`
- `src/server/notifications/routes.js`（两个 GET：`binding-candidates/:id`、`source-reminders/:artistId`；待归档清单加 `artistName`）
- `src/server/notifications/cards.js`（重要卡带 `rank`）
- `src/server/wiring/notification-domain.js`（见 §一-2）
- `src/web/api.js`：净改动应为零（中途加过函数后撤回，因 m7 816 要求出口函数面封闭），请用基线指纹复核

新增（用例）：
- `tests/unit/web/`：`_notification-sfc.js`（夹具）及 `1-`、`1045-`、`1046-`、`1047-`、`1048-`、`1051-`、`1055-`、`1056-`、`1057-`、`1058-`、`1059-`、`1103-` 各一个
- `tests/integration/notifications/`：`1-source-reminders.test.js`、`1046-binding-candidate-view.test.js`

修改（用例）：`tests/unit/web/1041-stream-wiring.test.js` 的事件键清单增 `identity-changed`、`notifications-changed`。

其他：`artifacts/B08/fill.json`、本报告。

体积：`store.js` 在 M1 快照为 16775 B，本批增约 0.5 KB；其余改动文件目测远低于 20 KB。**未实测**。

## 四、`[选择]`

1. 分组键＝通知码：同码两个及以上对象折叠为一张卡，单对象直接显示。未读按卡记，已解决按对象记。
2. 重新未读的触发：重要区卡的状态改变或转为已解决（按派单「重要码状态变化」）；任意卡的已解决对象复发、分组新对象、汇总卡（A03/A06）计数增加。普通区的调度状态来回切换、次数和时间刷新不算。**备选读法**：G-N13 原文「重要的状态改变」也可理解为任意卡的显著状态改变，请审核席裁一下。
3. `applyCards` 不接收派单签名里的 `nowMs`：没有任何输出用到时间戳。
4. 「真正可见」＝卡标题过半进入滚动区（0.5）。
5. 展开侧栏时补取一次：登录失效（A02）只写事实日志，没有 SSE 事件，收起期间靠其他事件或重连才会更新。
6. A04 新增按候选直达的确认对话框（既有界面只能确认本次识别结果，无法按候选打开）。接受／否认各一次点击，不加二次确认。
7. A03 的「不归档」复用既有「恢复正常」。**注意既有语义**：恢复会重置该账号的全量完成标记（559/561），之后会重新全量。若不希望提供这个按钮，删掉即可，账号保持待处理。
8. 已解决对象不可点击（已无事可处理）。
9. seq 1 提醒放在来源管理弹窗的「新增来源」上方，未放 `SearchCandidates.vue`：后者是识别结果，没有指定画师。
10. 审核待办按记录 id 深链 `#/review/:itemId`。
11. 请求封装放 `shell/notification-api.js`（与 `restore-api.js` 同型），不进 `api.js`。
12. `routes.js` 未注册 `notification` 目标：行内任务报错没有可对应的通知对象，保持既有「该报错暂不可处理」。
13. `waterfall-changed` 本轮不触发通知重取（A01 归 M3）。

## 五、最高要求第 2—5 项自评

- **第 2 项（模块化）**：模型、文字、入口映射是纯函数；组件只经导出函数与事件对接；无 `extends`；没有新的模块级可变状态（`notificationsUi` 落在豁免持有者 `store.js`；可见性观察器是实例内闭包状态）。体积见 §三，待实测。
- **第 3 项（单一权威）**：分区、标题文案、重要区次序仍只在服务端 `zone-registry.js`；暂缓期限只在 `snooze.js`；决定写入全部走身份域既有端点。**瑕疵**：`notification-api.js` 的 `readOk` 沿用了各域 api 文件各写一份的现状；通知组件的原件色值与既有组件一样按组件内联。
- **第 4 项（不加无用判定）**：缺提供方的码无卡；未写 `IntersectionObserver` 回退。**需审核席看**：`stream-wiring.js` 的 `bumpNotificationsRevision` 默认空函数沿用同签名 `onCover` 的写法，生产唯一调用方总会传入，默认值只服务于旧用例。`verify-readers` 未跑。
- **第 5 项（修改空间）**：新增通知码只需服务端出卡与文案；有入口的在 `notification-targets.js` 加一行，需要对象说明的在 `notification-text.js` 加一行。M3 的 A01 带 `zone/rank` 即可按现有排序进入重要区。

B08_M2_BUILD: DONE 12 / UNVERIFIED（待主控实跑；m7 820 登记待批）
