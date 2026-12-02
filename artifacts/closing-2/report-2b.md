# CLOSING-2B 施工报告

## 交付与红绿证据

| seq / 裁决 | 实现与可运行证据 |
| --- | --- |
| 654 / 672，关联 951 | `src/web/artist-panel/ArtistPanel.vue:350` 在勾选持久写入后发布版本信号，`src/web/waterfall/WaterfallPage.vue:139` 复用 `rebuildFromTop`。Chrome `654-selection-rebuild-top.spec.js` 从实际滚动位置 600 改变勾选，断言新增画师作品出现、恰好一次无锚刷新并回到 0。启动无额外刷新，普通保位由 `1068-keep-position.spec.js` 的跨页锚点场景验证。 |
| 653 | `654-selection-rebuild-top.spec.js` 执行 `653-strict-switch.js` 的严格和宽松双向场景，每次从 600 切换，核对成功响应、请求模式和回顶。 |
| 669 | 同一 Chrome spec 执行 `669-name-filter.js`。匹配与不匹配行的可见性发生变化，持久勾选集合相等，瀑布流无刷新请求。 |
| 835 R-11 | `src/shared/identify-id.js` 提供前后端共用的紧凑前缀定义。侧栏沿既有识别入口提交，`input-resolve.js` 复用现有作品和画师读取路径。定向测试覆盖裸 PID、`uid`、`pid`、`yid`、`did`、混合大小写、URL、分隔符 UID、唯一关联、多候选待确认以及未知结果。 |
| SUP-11 | `sup-11-exception-exit-snapshot.test.js` 从真实待办和可信故障开始，经实际决策端点清零。五类快照区分主动结项与自动退出所需读取。Chrome `exception-filter.spec.js:169` 在合法操作提交后、浏览器收到更新前记录快照，实际触发自动退出、恢复草稿与三秒提示，提示结束后再核五类快照完全相等。 |
| SUP-13 | `sup-13-restart-snapshot.test.js` 关库后重开同一数据库与图库，对照五类快照及账号绑定。`sup-13-restart-search-empty.spec.js` 终止并重启真实服务进程，在同一浏览器页面、同一地址和同一数据库上检查普通列表、空输入框、异常筛选再退出仍无草稿、无带 `q` 的检索请求。 |

- 勾选回顶红态使用 CLOSING-2A 的构建。45 张已有作品可滚动，勾选后新增作品定位器预期 1、实际 0。两例中 1 失败、1 通过。接线后，同一 Chrome spec 与 1068 合计 3 通过。日志在 `D:/tmp/r275-2b-red-654.log` 和 `D:/tmp/r275-2b-green-654.log`。
- R-11 产品实现前，`node --test tests/unit/b12/835-compact-prefix-inputs.test.mjs` 两例均失败。`uid12345` 被发到名称检索，实际识别端点拒绝紧凑文本并返回 400。实现后，835 家族及两份侧栏单元回归合计 32 通过、0 失败。红态日志在 `D:/tmp/r275-2b-red-835.log`。
- SUP-11 和 SUP-13 补齐既有行为的可运行证据。两份集成用例读取数据表完整行和真实下载字节，实际 2 通过、0 失败。重启 Chrome 用例在加入 R-11 之前的构建上已经通过。负向对照只改临时构建，使第二次导航从浏览器会话存储恢复旧关键词。Chrome 实际退出 1，第二次启动的普通列表缺失应可见的另一画师。恢复候选构建后通过。负向日志在 `D:/tmp/r275-2b-restart-negative.log`。
- SUP-11 负向对照只改另一份临时构建，使 UI 自动退出时向本地临时库发出取消勾选请求。真实自动退出仍完成，Chrome 在最后的五类快照比对判红，差异是勾选集少了画师，退出码 1。候选构建的同一用例通过。负向日志在 `D:/tmp/r275-2b-exception-negative.log`。

## 门禁

| 命令或检查 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出码 0，2622 项，2621 通过、0 失败、1 跳过。日志 `D:/tmp/r275-2b-node.log`。 |
| `node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-2b-final-config.cjs --output D:/tmp/r275-2b-proof 314-last-round-responsive 622-cover-failure-placeholder 625-rescan-context-menu 654-selection-rebuild-top sup-13-restart-search-empty 1068-keep-position exception-filter --workers 1` | 本机 Chrome 13 通过、0 失败，退出码 0。日志 `D:/tmp/r275-2b-chrome-proof.log`，截图 `D:/tmp/r275-2b-proof-shots`。 |
| `node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-2b-playwright.cjs --output D:/tmp/r275-2b-selection-regression artist-panel/selection.spec.js --workers 1` | 本机 Chrome 7 通过、0 失败，含连选、全选和失败回退。日志 `D:/tmp/r275-2b-selection-regression.log`。 |
| 835 定向节点测试、侧栏模型/请求归属、两份 SUP 集成测试 | 34 通过、0 失败。日志 `D:/tmp/r275-2b-targeted-final.log`。 |
| `npm.cmd run build -- --outDir D:/tmp/r275-closing2b-build` | 退出码 0，`built in 23.79s`，有构建产物分块大小提示。 |
| 代码扩展名体积检查 | `CODE_COUNT=0`，`src/server/main.js=19,869 B`，`WaterfallPage.vue=19,524 B`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1860` |
| `node tools/export-contract.mjs --seqs 314,622,625,653,654,669,672,835 --out D:/tmp/r275-2b-contract.json` | `SNAPSHOT modules=456 seq=268/8 missing=0 state=21` |
| 需求包离线校验 | `PASS_PACKAGE_CHECKS_ONLY`，102 个文件，536 行 G。 |

314 首次联动运行因临时宿主传入未经 Windows 路径归一化的构建目录，首页返回 `bad_path`。宿主修正后，使用同一候选构建完成上述 13 项，314 通过。

## 施工选择

- [选择] 裸数字优先保留侧栏已知账号 UID 的精确本地命中，否则按 Pixiv 作品 PID 提交。备选是对全部裸数字直接发起 Pixiv 作品识别，会改变已有账号的精准定位。显式 `uid` 或 `pid` 始终指定远端识别类型。
- [选择] 前缀表只登记现有四项。增添作品适配器时，以同一字母前缀接数字的语法登记来源，接入既有作品分派。备选是把任意字母加数字的名称都送去识别，会占用合法的名称查询。
- [选择] 重启 Chrome 用例在临时应用目录复制当轮服务端与候选前端构建，两次启动复用同一端口和数据目录。备选是占用工程默认构建目录启动，难以隔离候选资产与已有本地数据。

## 最高要求第 2—5 项自证

2. **模块化。** 侧栏负责勾选写入，瀑布流响应已登记 UI store 暴露的无值版本信号。视图刷新、到顶和保位仍分别由现有页面与刷新通道执行。输入语法可在 Node 中运行，服务端通过现有适配器接口取站点事实。新增依赖经导出函数及既有请求数据契约接入，新增 `extends` 为零。
3. **禁止补丁套补丁。** 勾选与筛选复用当前无锚重建链。紧凑和结构化 ID 共用一份来源映射及识别分派，绑定、待确认和未知结果仍由原识别服务处理。
4. **禁止给不存在的东西加判定、校验。** 已登记的显式前缀均有实际解析和适配器消费路径。未登记前缀在名称框仍能作为名称，在识别端点保持未知。快照断言比较真实写入的数据和文件。
5. **必须留下良好的修改空间。** 前缀来源和种类集中在共享表。五类持久数据快照由两条集成用例共用，勾选时采用原有持久集合作为视图的数据来源。
