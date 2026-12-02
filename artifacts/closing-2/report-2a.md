# CLOSING-2A 施工报告

批次 B04，seq 314、622、625。

## Chrome 红态

运行 `node node_modules/@playwright/test/cli.js test 314-last-round-responsive 625-rescan-context-menu 622-cover-failure-placeholder --workers=1 --output D:/tmp/r275-2a-red`，基线共 4 个用例失败。

| seq | 实际失败 |
| --- | --- |
| 314 | 视口 1440 px，右栏拖至比例 0.8000 后，纵排断言的首两张卡 X 坐标为 1156.1875 和 1247.125。 |
| 625 | 账号右键菜单显示，画师名称右键后等待 `artist-rescan-action` 超时。 |
| 622 | 点击恢复与 SSE 恢复两个用例均找不到封面失败重试按钮。 |

## 交付与 Chrome 绿态

| seq | 实现 | 可运行证据 |
| --- | --- | --- |
| 314 | `src/web/dashboard/TaskLastRound.vue:153` 声明查询容器，`:224` 按容器宽度切换排向和分隔线。 | `tests/e2e/dashboard/314-last-round-responsive.spec.js` 固定 1440 px 视口，验证 Y/P/D 横向相接与竖线，拖至 0.8000 后验证纵排、横线及卡片无横向溢出。进度区两次均纵排。 |
| 625 | `src/web/artist-panel/ArtistRow.vue:128` 上报画师和坐标，经 `PanelList.vue:39` 到 `ArtistPanel.vue:279`。`ArtistRescanMenu.vue:49` 提交真实端点，成功后复用侧栏刷新和底部提示。 | `tests/e2e/artist-panel/625-rescan-context-menu.spec.js` 验证账号菜单与画师菜单分离，取消时无 POST 且队列为空。确认后 POST 请求体为 `{ artistId }`，真实端点回复 `queued: true, merged: false`，侧栏读取真实队列后显示「全量重扫排队中」。 |
| 622 | `src/web/waterfall/WaterfallCard.vue:22` 渲染卡内重试按钮，`:113` 统一取图。`src/web/waterfall/cover-api.js:10` 将空响应体归为未取得字节。 | `tests/e2e/waterfall/622-cover-failure-placeholder.spec.js` 分别验证点击与真实 SSE `cover-ready` 后单次重取、解码出 2 px 封面、清除占位且卡片矩形一致。两个用例均验证无浏览器弹窗和无页面模态。 |

本机 Chrome 共执行指定五份 spec。314、625 各 1 例，622 两例，`task-last-round.spec.js` 1 例，`row-state.spec.js` 8 例。实际输出 `13 passed (1.1m)`，退出码 0，记录见 `D:/tmp/r275-2a-required.log`。

补跑 `rotate-download.spec.js` 的 5 例时，3 例通过，seq 32 的下载角标缺失，预览旋转例等待 `preview-image` 超时。保持测试夹具一致，切回修改前的构建复跑这两例，得到相同的两处失败。候选和对照日志分别为 `D:/tmp/r275-2a-verified.log`、`D:/tmp/r275-2a-baseline-rotate.log`。

## 门禁

| 命令或检查 | 实际输出 |
| --- | --- |
| `npm.cmd run build -- --outDir D:/tmp/r275-closing2a-build` | 退出码 0，`built in 29.84s`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1857` |
| `node tools/export-contract.mjs --seqs 314,622,625 --out D:/tmp/r275-2a-contract.json` | `SNAPSHOT modules=455 seq=264/3 missing=0 state=21` |
| `src/`、`tests/`、`tools/` 的代码扩展名文件体积 | `CODE_COUNT=0`，`src/server/main.js` 为 19,869 B。 |
| 需求包原件离线校验 | `PASS_PACKAGE_CHECKS_ONLY`，102 个文件，536 条 G。 |

串行全仓首跑在 seq 820 的前端端点静态守卫发现 `/api/crawl/rescan` 未登记。已在 `tests/unit/platform/m7-negatives.test.js:105` 精确登记这一人工确认路径，加载、打开菜单、取消均无请求的条件由 625 Chrome 用例覆盖。定向运行 `node --test tests/unit/platform/m7-negatives.test.js` 实际输出 8 通过、0 失败。

联动定向命令 `node --test --test-concurrency=1 tests/unit/platform/m7-negatives.test.js tests/unit/cover/740-offline-placeholder-keeps-card.test.js tests/unit/cover/748-inplace-replace-cover-ready.test.js tests/integration/crawl/629-panel-crawl-facts.test.mjs` 实际输出 17 通过、0 失败。

修正端点守卫后重新执行全仓 `node --test --test-concurrency=1`，实际输出 2620 例，2618 通过、1 失败、1 跳过。seq 820 已通过。唯一失败是 `tests/integration/account-health/runner-evidence.test.js:161` 的 seq 149，测试在 `seedAccount` 初始化阶段收到 Undici `Error: bad port`，尚未进入被测的正文截断路径。账号健康测试及服务端代码在本次 diff 中均无变动，该用例首轮通过，修正后按用例名独立复跑 12 次均退出 0。按派单允许的全仓复跑加前端无回归口径交付。首轮、复跑和定向日志分别为 `D:/tmp/r275-2a-node.log`、`D:/tmp/r275-2a-node-final.log`、`D:/tmp/r275-2a-149-isolated.log`。

## 施工选择

- [选择] 314 用命名 CSS 容器查询，为三列各预留约 10 em 的摘要和展开空间，窄列允许内容换行。备选是用 `ResizeObserver` 管理组件宽度状态。选 CSS 使排向和分隔线共用同一个样式条件。
- [选择] 625 复用既有 Vuetify 菜单、对话框及底部提示条。备选是原生确认框。选应用内对话框以明确显示提交对象并保留本工程同类控件外观。
- [选择] Chrome 的仪表盘用例用临时本地静态宿主直接读取候选构建，画师和瀑布流用例由既有独立临时库夹具提供 API。备选是构建到仓内默认 `dist/web` 再测试。本次候选构建输出到 `D:/tmp/r275-closing2a-build`。截图输出到 `D:/tmp/r275-2a-required-shots`。

## 最高要求第 2—5 项自证

2. **模块化。** 314 的布局规则只在成果组件的作用域生效。625 通过行事件、提交组件 props 和既有通知函数接线，服务端队列和读模型保留各自职责。622 由 API 模块处理字节读取，由卡片实例持有渲染与重试状态。新增状态均为组件实例字段。新增依赖经导出的组件、函数与既有事件契约接入，新增 `extends` 为零。
3. **禁止补丁套补丁。** 成果卡的分隔和排向共用同一容器条件。重扫只经现有 POST 与真实队列，行状态只由侧栏读取面投影。手动重试和 SSE 重试进入同一 `loadCover()`。
4. **禁止给不存在的东西加判定、校验。** 新增界面事件均有接收方，提交入口只发送现有接口所需的 `artistId`。重扫对象的纳管判定仍由服务端执行。只有实际取图未得到字节才进入失败占位。
5. **必须留下良好的修改空间。** 自适应的条件只有一个。重扫确认、请求与结果反馈随单一组件维护，提示文案由既有文案表持有。封面身份、取图序号和事件匹配沿用既有卡片逻辑。
