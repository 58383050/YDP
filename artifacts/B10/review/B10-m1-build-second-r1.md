SECOND_REVIEW_FULL: FAIL/6

## 候选和核查范围

`node D:/tmp/b05-fp.cjs` 在核查开始和完成实跑后均输出 `FILE=1153 BYTES=81759 SHA=1d7649967e7d3ba408d3df5174480a4e354c6c7efea0304964f7ef92e63ffe45`。范围为 seq 527、528、531、532 及受影响的既有生产调用方。义务从需求包 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:4873–4942` 回核 G-CAND-548/549/552/553，并对照 `m1/obligations-b10.md:68–125` 和冻结原件。尾行 PASS 计通过的 seq，FAIL 计独立阻断项。

## 阻断项

### F01 · seq 527/532 · 样本图控件保存成功后，卡片仍使用同一封面

G-CAND-553 原件 L4936 把 `isThumbSampleUrl` 明列为共用的展示偏好。冻结原件 L9739–L9750 在实际取图时选择 preview 或 sample。当前抽屉 `src/web/shell/SettingsDrawer.vue:40–43,132–139,231–246` 可启用样本图且回报保存成功，`src/web/waterfall/WaterfallPage.vue:219–232` 只读取另外五键，`src/web/waterfall/WaterfallCard.vue:104–118` 仍调用 `src/web/waterfall/cover-api.js:4–12` 的单一取图路径。`src/server/cover/routes.js:27–43` 接收作品及页键，取图层 `src/server/cover/fetcher.js:78–90` 亦无样本变体选择。

本地 Chrome 在 Y/D 混合图库只启用样本图，收到 `{"key":"waterfall_thumb_sample","value":true}`，可见卡片的请求集合仍是 `/api/cover/1` 至 `/api/cover/7`，保存后无变体请求。现有 `tests/e2e/settings/532-display-prefs.spec.js:34,67` 只验证开关和回填。方案 L30/L144 留有 `@B06` 供货依赖，施工报告也确认运行段未交付。当前控件可操作且无展示效果，532 在 `fill.json:25–30` 标为「已实现」且无 `depends`，规则表同样提前结案。要闭合此项，实际供货与图库消费须有端到端证据。若本 M 仍按依赖交付，须登记未交付段及有效去向，并处理可操作但无效果的入口。

### F02 · seq 527 · 原抽屉的控件交互漏接

外壳确为原件 L8789 的右侧 400px 临时抽屉。冻结原件 L8823–L8839 的内层使用 Vuetify inset switch、布局和列数的下拉菜单及 100–1200 的基准宽度滑杆，预加载张数仅在启用预加载时出现。当前 `src/web/shell/SettingsDrawer.vue:27–76,394–412` 改为原生 select、checkbox、radio 与数字输入，并在预加载关闭时显示张数。切到横向布局后也无法拖动原有基准宽度滑杆。Chrome 首次打开实际测得布局控件 `SELECT/select-one`、预加载开关 `INPUT/checkbox`、关闭状态下的张数 `INPUT/number`。原件 L66 对同类菜单按钮和 `preload_num` 有对应样式。G-CAND-548 原件 L4877 要求真实原版行为逐项继承。

### F03 · seq 532 · 保存列数后原滚动锚点会被完全滚出视口

`src/web/waterfall/WaterfallMasonry.vue:115–117,135–150` 寻到旧布局的首个跨顶卡片后，在新布局中只恢复它的旧绝对 top。卡片缩短时，旧 top 可能深过新卡高，即使页面还有滚动空间也会把原卡放到视口之外。实际链为设置保存列数 → `store.js` 列数通知 → `WaterfallPage.vue:205,290` 重读 → 网格 watcher 调整滚动。

在现有 Chrome 夹具播种 40 张，视口 1280×720，滚动到 1600 再向上 40 露出顶栏。通过真实设置按钮选 6 列并保存。从 `scrollY=1560` 时的作品 11（`top=-312,bottom=312`），跳到 `scrollY=651` 时的作品 14（`top=-281,bottom=25`）。原作品 11 此时为 `top=-312,bottom=-6`，页面最大可滚到 821。G-CAND-553 原件 L4940 要求切换列数后保持原滚动锚点。现有 532 浏览器规格从顶端保存，随后显式回顶，没有走到该分支。

### F04 · seq 532 · `--jstf-w` 仅写出供断言，生产样式未读取

`src/web/waterfall/WaterfallMasonry.vue:68–70` 设置 CSS 变量，:96–98 直接把 prop 交给 JS 排版，:163–167 写入 px，:195–201 的 CSS 负责 flex 和 wrap。复现 `rg -n -F -- '--jstf-w' src tests`，生产侧仅一个写点，读取仅见于 `tests/e2e/settings/532-display-prefs.spec.js:42,63,76` 的 CSS 属性断言。数字偏好会改变实际宽度，这三处属性断言只验证变量赋值。派单明确点名 `--jstf-w` 真实消费，冻结原件 L66 的卡片宽度和 flex-grow 均引用该变量。应以生产排版结果验收并让布局确实消费约定的变量。

### F05 · seq 532 · 当前包值还原函数暴露了无外部调用的导出

`src/server/platform/ui-pref-catalog.js:149–164` 中，现行路由通过 `readPrefValue` 使用还原逻辑。运行 `rg -n 'parseDisplayPrefValue' src tests`，只得到同文件 :150 的内部调用和 :161 的导出声明。施工报告说明该导出预留给 M3，当前归属快照也将其列在导出面。此轮包值还原有真实用途，单独对外导出尚无生产消费者。应收回额外公开面，现行路由仍经既有同一编解码入口。

### F06 · seq 532 · 两处偏好值域必须同步修改

`src/server/platform/ui-pref-catalog.js:40,44` 定义宽度 100–1200、预加载张数 0–5，`src/web/shell/SettingsDrawer.vue:37–38,54–55` 又把同一组上下界刻进实际浏览器控件。分别从 :38 或 :55 的输入读取 `min/max` 即可核实，另有 `tests/integration/settings/532-display-prefs.test.mjs:10–14` 实跑服务器边界。两处一同决定浏览器输入约束和服务端能保存的值域，任何一处单独调整都会留下两个不同事实。并且抽屉和图库各自维护相同五键的 fetch 映射及 JSON 解包，分别在抽屉 :132–145、图库 :88–91/223–229。值域与同一前端读取契约需各自有单一权威。

## 逐 seq 查验

| seq | 结论 | 义务与证据 |
| --- | --- | --- |
| 527 / G-CAND-548 | FAIL | `TopBar.vue:29–34` 挂载右抽屉及一个共用黑名单实例，旧 `SettingsDialog.vue` 已删除。Chrome 核实宽 400、右缘 1280、temporary、Esc 关闭、日志打开、两处黑名单入口共用已保存的名单且保存重新过滤、键位保存与旧键失效。列数入口能保存并重布局。已批准拆到 M2 的复杂扩展页不计本 M 缺陷。内层基线缺口见 F02，样本图联动见 F01。 |
| 528 / G-CAND-549 | PASS | `SettingsDrawer.vue` 与现行设置入口中无 `downloadBy`、`isDLSubpath`、批量打包、限速或旧浏览器下载路径。卡片和预览各自的单图按钮使用同一下载档位组件，调用经 `download-actions.js:11–25` 到 `/api/download/request`。定向用例 528、30、708、717 通过，包含真实请求语义和正式状态权威。低层尺寸用例的观察单列于验证记录。 |
| 531 / G-CAND-552 | PASS | 三个旧兼容键、脚本注入入口、语言切换未从抽屉或当前生产设置代码复活。认证和请求逻辑经 `src/server/platform/adapters/registry.js:31`、`src/server/platform/http-get.js:47` 及已登记来源模块处理。531 缺席用例、来源注册与正向/故障矩阵用例通过。 |
| 532 / G-CAND-553 | FAIL | 六键的原生类型、默认值、合法边界、400 拒绝不落库、数据库重开读回均过。Chrome 实测 Y/D 混合图库切换横向模式，两源尺寸徽标可见，预取开启并设 2 时发送作品 2、3，缺省关闭无预取。已有 `PreviewDialog.vue:101–112,202–215` 复用既有 API，正常翻页、预览序列及下载入口保持共用。样本图、锚点、CSS 变量及公开面和值域问题见 F01、F03–F06。 |

## 五项最高要求与账目

- **功能完整**。四行均有落点和存在的证据文件。seq 527、532 的欠缺由主路径反证。M2 已有归属的扩展入口按本 M 范围核，整批 G 终态留待统一验收。
- **模块化**。核对 `TopBar → SettingsDrawer / BlacklistModal → store`、`WaterfallPage → WaterfallMasonry → Card`、`WaterfallPage → PreviewDialog` 和 `task-routes → ui-pref-catalog / ui_pref 读写器`。调用经组件 props／事件、公开函数及存储读写接口。抽屉的输出随设置交互一同失效，TopBar 新接线属于顶栏入口对应的弹层宿主。布局模型导出统一回答卡片几何、可见范围和视口分组，消费是网格及其封面排程。卡片新输出随单卡呈现失效，预览新输出随预览邻页预取失效，目录的输出随偏好键域及值规范化失效。公开面问题见 F05。无新增 `extends`。新增跨组件变量均在名单豁免的 `store.js:77–79` 中，分别通过抽屉保存或 TopBar 黑名单回执写入、瀑布流监听读取，黑名单开合另由两个入口和 TopBar 开闭消费。其余变更为实例状态或纯函数。体积实测 `CODE_COUNT=0`。
- **禁止补丁套补丁**。旧设置入口组件已清除，黑名单共享一个模态和同一个持久点，显示偏好仍走已存在的 SQLite 表和 GET/PUT。列数、下载、日志和高清预取沿现有生产入口，没有旁路端点。
- **禁止给不存在的东西加判定、校验**。图库取图链未读取样本图开关，布局 CSS 属性仅为证据写出，包值还原暴露了无外部调用的公开符号。见 F01、F04、F05。后端已实现数字范围和布尔域校验，浏览器控件值域重复见 F06。
- **修改空间**。浏览器和服务端的同一值域、两名前端消费者的相同读取契约需要同步维护，见 F06。
- **账目**。`fill.json` 和 `rule-table.md` 的这四行编号、落点、用例和状态逐项相符。532 一致地填成「已实现」，欠缺是两本账对实际义务都判得过早，见 F01。527 亦须按 F02 复核后登记。归属快照能定位这些模块和前缀用例，其导出登记不能替代生产调用方核验。

## 实跑证据与验证边界

- `node --test --test-concurrency=1` 定向运行 15 个文件，32 pass / 0 fail。范围见下方命令，含 4 个前缀用例、六键集成、旧偏好与缓存、数据管理、下载和来源适配。

  ```powershell
  node --test --test-concurrency=1 tests/unit/web/527-settings-drawer.test.mjs tests/unit/web/528-no-batch-download-settings.test.mjs tests/unit/web/531-no-legacy-compat-settings.test.mjs tests/unit/web/532-justified-layout.test.mjs tests/integration/settings/532-display-prefs.test.mjs tests/integration/waterfall/prefs-restart.test.js tests/integration/crawl/ui-prefs-restart.test.js tests/integration/preview/69-hd-cache-max-bytes.test.js tests/unit/preview/79-no-custom-cache-dir.test.js tests/unit/migration/517-data-management-section.test.js tests/unit/download/30-no-bandwidth-limit.test.js tests/unit/download/708-frontend-download-wiring.test.js tests/unit/download/717-task-status-authority.test.js tests/unit/platform/adapters-registry.test.js tests/integration/platform/adapters.test.js
  ```

- 四条校验器分别输出 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B10`、`PASS ZERO-READER keys=1733`。校验入口为 `tools/verify-batch-plan.mjs`、`tools/verify-schedule.mjs`、`tools/verify-batch-table.mjs B10`、`tools/verify-readers.mjs`。按代码后缀检查 src/tests，`CODE_COUNT=0`。
- Chrome 探针通过 Node 内联脚本加载既有 `dist/web`，用 `tests/e2e/fixtures/waterfall-env.js` 起临时库及本机服务。正常链实测右抽屉、键位、预取、黑名单、日志，混合图库探针 `pageErrors=[]`。制品中的六张现有截图位于 `artifacts/B10/m1/`。本轮未生成截图，未重建 dist，未跑全量测试或提交。
- 施工方 `green-node.txt` 记录 552/0 定向通过。`e2e-drawer.txt` 保存的是固定端口被占用的记录，截图及施工报告只能作为对应运行的辅助证据。本轮浏览器结果来自独立探针。
- **观察 W01**。`node --test tests/unit/download/720-obtained-size-admission.test.js` 独立重复 0 pass / 3 fail，均在 :34、:55、:70 提前读到 `running`，随后有关闭临时库的异步错误。同一夹具用按时间等待的只读探针得到 1699×770 → failed（64 ms）、1700×769 → failed（74 ms）、1700×770 → completed（77 ms）。原用例 :10–11 连转 500 次 `setImmediate`，可早于 Sharp/文件任务完成。这条执行路径没有经过本轮改动的偏好与 UI，记为现有全量门禁风险。全量 0 fail 未在本轮得到验证。

B10_M1_BUILD_REVIEW_SECOND_R1: PASS 2 / FAIL 6
