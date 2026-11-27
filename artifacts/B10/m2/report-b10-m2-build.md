# B10 M2 施工报告

十条 seq 已交付并回填 `fill.json`。B10 对照表累计 14 条有登记，其中 13 条已实现、1 条待依赖。余下五条 `84, 86, 502, 1079, 1105` 归 B10 M3。当前供执行交接和全量审核。全仓测试仍有施工前已存在的失败，批次收口条件尚未满足。

## 逐条证据

| seq | 义务类型 | 实现位置 | 实跑用例 |
|---:|---|---|---|
| 52 | 甲 | `src/web/platform/AccountPanel.vue:11` | `tests/e2e/settings/52-account-fields.spec.js` 验证真实测试登录后的身份字段和缺席项。原账号动作由 `tests/e2e/platform-accounts.spec.js` 的 1096、1097、1098 覆盖。 |
| 504 | 甲＋乙 | `src/web/platform/AccountPanel.vue:11`、`src/web/shell/routes.js:12`、`src/web/App.vue` 的 `topbar.openExtension(route.extension)` | `52-account-fields.spec.js` 同时验证 Pixiv 与 Danbooru 各自分组和状态徽标。 `504-platform-target.test.mjs` 验证路由契约，`504-notification-account-tab.spec.js` 从 A02 实际点击并重复打开。 |
| 514 | 甲＋乙 | `src/server/http/routes.js:152`、`src/server/settings/routes.js:7`、`src/web/shell/settings-extension/SourcePrioritySection.vue:7` | `514-source-priorities.test.mjs` 读真实 SQLite 三维和验收来源集合。 `516-priority-input.spec.js` 验证同一标签纵排及三维独立草稿。 |
| 515 | 甲＋乙 | `src/server/platform/priority.js:91`、`src/web/shell/settings-extension/SourcePrioritySection.vue:149`、`src/web/shell/settings-extension/ExtensionOverlay.vue:61` | `515-priority-transaction.test.mjs` 验证 HTTP 400、全部先验、写入期回滚。 `515-priority-save.spec.js` 验证标签、顶层路由、关闭的草稿提醒，确认保留后回到草稿，真实写入失败后重试。取消见 `516-priority-input.spec.js`。 |
| 516 | 甲＋乙 | `src/web/shell/settings-extension/source-priority-model.js:7`、`src/web/shell/settings-extension/SourcePrioritySection.vue:104` | `516-source-priority-moves.test.mjs` 验证边界、固定源和未启用源。 `516-priority-input.spec.js` 验证真实鼠标拖放、非法跨组、方向键调整、焦点和草稿。 |
| 529 | 乙 | `src/web/shell/TopBar.vue:29`、`src/web/shell/SettingsDrawer.vue:11` | `529-extension-overlay.spec.js` 验证原抽屉和瀑布流节点仍挂载。 `530-modal-restore.spec.js` 验证关闭后的抽屉草稿、滚动和焦点。 |
| 530 | 甲＋乙 | `src/web/shell/settings-extension/ExtensionOverlay.vue:2`、`:54` | `530-modal-restore.spec.js` 验证窄窗尺寸、Tab 隔离、Esc 与遮罩关闭、同一瀑布流滚动位置。 `504-notification-account-tab.spec.js` 验证原为关闭状态的抽屉。 |
| 533 | 甲＋乙 | `src/web/shell/settings-extension/ExtensionOverlay.vue:11`、`DataSection.vue:3` | `533-extension-tabs.spec.js` 验证三个固定标签、键盘切换、数据入口进入 B07 页面，以及标签切换期间零写请求。 |
| 534 | 乙 | `src/web/shell/SettingsDrawer.vue:107`、`src/web/shell/TopBar.vue:156` | `534-explicit-tab.spec.js` 验证三个明确入口优先于上次选中标签。 `515-priority-save.spec.js` 验证脏草稿保护。 |
| 535 | 甲＋乙 | `src/web/shell/SettingsDrawer.vue:107` | `535-drawer-entry-order.spec.js` 核对抽屉最后一个分组及三条入口的完整顺序。 |

## 红态和技术出口

- 红态 Node 4 条失败。优先级端点、批量提交、位移模型缺失，A02 目标仍为独立账号页。见 `red-node.txt`。
- 红态 Chrome 6 条失败。覆盖层与底部入口缺失。见 `red-chrome.txt`。
- `npm.cmd run build` 成功，Vite 转换 738 模块。构建器输出 Sass 弃用和产物体积提示。见 `build-r4.txt`。
- `node --test --test-concurrency=1` 指定 `integration/settings`、`unit/web`、`unit/notifications`、`integration/notifications`、`unit/platform`、`integration/platform`、`unit/migration` 中的 `*.test.js` 与 `*.test.mjs`。528 通过、0 失败、1 跳过。跳过项为候选端口已被外部占用时无法构造的既有探测用例。见 `regression-r4.txt`。
- Chrome 使用 `e2e.config.mjs`，运行 M2 九个 spec 和账号、连接回归，14 通过、0 失败。见 `chrome-r4.txt`。截图为 `52-account.png`、`515-draft-warning.png`、`516-priorities.png`、`530-narrow.png`、`533-tabs.png`。鼠标拖放和键盘路径在 Chrome 实跑。触摸路径使用 Pointer Events，实体触屏未验。
- 规则包完整性通过。四校验器分别输出 `PASS V1–V7`、`PASS SCHEDULE`、`PASS BATCH-TABLE B10`、`PASS ZERO-READER keys=1740`。代码体积 `CODE_COUNT=0`，快照 `missing=0 state=16`。见 `gate-r4.txt` 和 `contract-snapshot.json`。
- 额外全仓串行回归为 2137 通过、10 失败、1 跳过。失败包括 780、721、56、数据库迁移版本断言、scope-gate 两例、29、720 三例。按相同七个测试文件复跑，施工前同仓 HEAD `51695e8e37a576cf44b1d5521deeb0968bb453e7` 和施工候选各为 31 通过、10 失败，失败名称集合相同。全仓首跑时 seq 56 另命中新错误码中的 `cover` 字样，已改为表达同一校验结果的 `source_set_mismatch`。修正后该用例的命中文件与 HEAD 相同。见 `full-node.txt`、`full-failures-head.txt`、`full-failures-candidate-r3.txt`。

## 实现选择

- [选择] 使用原生 `dialog.showModal()`。浏览器接管背景 inert 和焦点归还，抽屉及瀑布流继续挂载。备选是在应用根手工维护焦点、指针隔离和覆盖层层级。
- [选择] 确认离开后保留当前会话的来源优先级草稿。用户回来可以保存或显式取消。备选是在确认对话内提供明确的弃稿动作。
- [选择] 数据标签接入现有 B07 页面，用户主动点击后打开备份、恢复与图库管理。备选是由 M3 再接业务入口。
- [选择] 账号徽标表示平台身份曾经核实，当前失效仍通过既有 A02 路径显示。备选是扩展账号列表契约，提供一项独立的即时会话状态。

## 执行席逐项自证

2. **模块化**。HTTP 组合根注入解析器，设置端点消费公开方法。排序位移可由纯函数单测，组件实例承载页面草稿、模态交互和账号展示。全局数据面沿用已登记的 `store.js`。复用采用函数和组件组合。
3. **规则权威**。原三源相对次序与同源集共用 `assertOrder`，两种提交入口共用 `writeOrder`。三维提交在同一个真实 SQLite 事务内完成。A02 与抽屉入口都进入 `TopBar` 的扩展设置。
4. **已有调用支撑**。`reorderAll` 由 PUT 消费，GET 复用生效序列与验收枚举。浏览器草稿以已加载序列为起点，拖放与键盘共用一个位移函数，HTTP 校验负责持久化边界。
5. **修改空间**。排序模型、事务写入、路由装配和视觉展示各有落点。覆盖层的离开处理统一承接切标签、关闭和顶层路由。A02 的精确地址由路由模块集中持有。
