B05M5_BUILD_REVIEW_SECOND: FAIL 3

## §1 结论

FAIL 3。B03 的候选解包、B06 和 B07 闭合。B04 的单文档误报已修，双文档下仍误报，计 1 条。另有 2 条增量结构阻断。

候选 568 个路径、SHA-256、大小与工作区一致。相对 r4 修改 11，新增 0，删除 0。`snapshot.js` 两份清单及工作区 SHA-256 均为 `1196c8ee8ae79e7b0d18a9f8c6534b11007eac34e614edb6b30435a63eba5546`，5,269 B。候选清单 SHA-256 为 `1cf47eb15b274a1d770a5169ae1f51e886686a9a53efc362f77806615aae1d73`。

## §2 四条逐条

| 条目 | 结论 | 文件与独立实跑 |
|---|---|---|
| B03 | 闭合（点名的候选解包） | `src/server/waterfall/repository.js:36–37` 是候选 `crawl_work` 行唯一解包点，`:222–242` 映射后只以 `artistId/workId/source` 读取该行，`:24–29` 的已发布路径共用同一投影。`683-admitted-pages-identity.test.js` 实跑 `5 pass / 0 fail`。移除 `.map(crawlRowOf)` 并恢复下划线筛选后 `0 pass / 5 fail`。只恢复 `row.round_id` 读取后 `4 pass / 1 fail`，属性读取次数断言命中。新引入的平台接口问题见 §4。 |
| B04 | 未闭合 | `src/server/main.js:213–237` 的生产装配确实传入 `waterfallDomain.view`，`wiring/similarity.js:54–57` 读取 `view.currentStrictOf()`。同一段生产装配经真域、真排序与真比较器复现，单文档前后均 `[2,3,4]`，注入 `view` 得 `SSE=false / DB=false / EXIT=0`。只删除 `main.js:231`，保留其余装配，变为 `SSE=true / DB=true / EXIT=1`，实报 `true !== false`。第二个浏览文档仍可覆盖第一个的模式，见 §4 B04。 |
| B06 | 闭合 | `src/server/wiring/similarity.js:29–65` 供货只影响是否构造 runner。`rg -n 'return \{' src/server/wiring/similarity.js` 只命中 `:66`，drive 在 `:65` 构造一次。`683-runner-null.test.js` 实跑 `2 pass / 0 fail`，把出口重新拆成两处后 `1 pass / 1 fail`，结构断言实报 `similarity export shape assembled 2 times`、`2 !== 1`。 |
| B07 | 闭合 | `src/web/main.js:54–68,96–101` 只注册、分发及销毁清槽，销毁路径仍清除真实回调。用实际 `bootstrap` 和实际会话重播面板结果 `[7]`、`[8]`、销毁后迟到 `[9]`，r4 为 `seen:[8], disposer:function`，r5 为 `seen:[8], disposer:undefined`。`src/server/waterfall/domain.js:38–45` 的 view 调用删除 `priority`，保留排序投影使用的 `priority`（`:30–36`）。把废弃注入加回只改了加载文本，真实域接线的 689 测试仍 6/6，展示源断言 1/1。 |

B04 现有 `689-reordered-strict.test.js` 实跑 `6 pass / 0 fail`。只让 `wiring/similarity.js:55` 返回 `undefined`，真域装配用例红，结果 `5 pass / 1 fail`。只对 `main.js` 安装加载变异时仍 `6 pass / 0 fail`，且 `APPLIED_EDITS=0`，即该文件没加载生产入口。生产接线的红绿证据取自上表独立复现。复现按 `main.js:213–237` 实际字节执行，外部封面改注入内存 PNG，以便进入 @B06 供货就绪分支。6 对里只有 `1↔4` 命中。`SSE` 是生产组合传给发布函数的事件旗标，由本席在该调用边采集。保留生产配置 `coverProvider:null` 的对照运行无相似完成事件、无落库重排值。

变异通过 Node `--input-type=module -` 与 `node:module.registerHooks` 在内存替换单个导入模块，B06 的源码断言单独替换 `readFileSync` 的字符串输入。集成反例夹具保留迁移与真实仓库，采用 `DatabaseSync(':memory:')`。工作区产品文件未改。

## §3 增量面结构四条

依赖接口与单一职责逐模块核对如下。查消费方涉及未改文件时，仅沿增量接口查调用边，不重新判旧项。

| 文件 | 导出或调用边与职责共灭 | 状态 |
|---|---|---|
| `src/server/main.js` | 无导出的进程入口。移走进程装配，HTTP、瀑布流和相似域的启动连接一并失效。本轮新边只传已有 `view` 实例。 | 无新增模块级可变状态。 |
| `src/server/platform/works/metadata.js` | `applyVisit` 与 `applyTagsFromVisit` 供标签写入，新增 `getMeta` 有瀑布流读者；移走作品元数据，读写输出共灭。唯一新外部读者仍依赖存储字段和格式，见 N-02。 | 更新经数据库事务完成，无新增模块级状态。 |
| `src/server/waterfall/domain.js` | `main.js`、路由夹具与域测试使用。移走域装配，仓库、排序、视图和延迟相似读面一并失效。删去 view 已失去读者的 `priority` 输入，排序用法仍在。 | 依赖和 getter 随域实例持有。 |
| `src/server/waterfall/repository.js` | 卡片、页、来源、预览和补回只读面供视图、排序、预览路由、DPY 和相似装配。移走瀑布流作品页投影，相关读取输出共灭。原画师归属转发仍单独存在。新增调用沿平台导出工厂，新增形参及元数据出料违例见 N-01、N-02。 | 映射和去重集合均为调用级，库读经仓库或注入函数。 |
| `src/server/waterfall/view.js` | 路由用 `buildView/seekPage`，新 `currentStrictOf` 只供相似装配。移走冻结视图，构建、翻页、模式读取一并失效。存量本地文件定位输出此次未变。 | `buildView` 写实例槽，`currentStrictOf` 唯一读者是相似装配。实例槽无登记要求，但两个浏览文档共用该槽，见 B04。 |
| `src/server/wiring/similarity.js` | 进程入口及域测试使用。移走相似域组合，读面和推进面一并失效。`currentStrictOf` 经导出函数调用，`read/drive` 只有一个装配出口。 | `runner` 为工厂局部，供一次组装和后续实例回调使用。 |
| `src/web/main.js` | 客户端入口。移走 Vue 根装配，面板勾选变化、会话启动和销毁连接一并失效。删除无消费方的返回体，保留会话接口与清槽路径。 | 槽由 `bootstrap` 闭包持有，注册和销毁写，面板同步后调用。 |
| `tests/integration/waterfall/683-admitted-pages-identity.test.js` | 移走候选页身份读取，页键、必要对、未就绪、去重和解包断言共灭。通过实际抓取仓库方法拦截读取次数。 | 拦截和代理仅在夹具副本内生效。 |
| `tests/unit/platform/works-metadata.test.js` | 移走元数据读写规则，更新/保留/优先源断言及当前导出面断言共灭。 | 用例局部数据库及仓库实例。 |
| `tests/unit/similarity/683-runner-null.test.js` | 移走相似装配契约，唯一出口及未就位分支断言共灭。 | 固定源码读取与用例局部真库。 |
| `tests/unit/similarity/689-reordered-strict.test.js` | 移走基于可见序的重排判断，顺序、事件、持久事实与同型装配断言共灭。生产 `main.js` 接线未由此文件加载，独立变异结果见 §2。 | 数据库、模式桩、卡片、记录与实例均按用例持有。 |

组合优先。对 11 个文件的新增行与 r4 同哈希副本相比，无 `extends`。状态纪律。现有归属快照 `stateHolders=[]`，与增量中无新增 `@state-holder` 或模块级可变绑定一致。新增的 `currentStrict`、`runner` 及测试状态均在各自工厂或用例内，读写方见上表。

## §4 新引入问题

### B04 · 一个模式槽被多个浏览文档共享（计入 B04）

- 缺陷。`src/server/waterfall/view.js:13,53–57,72` 在装配实例级只保存最后一次成功构建的模式。`src/server/main.js:213–231` 给所有请求共用此实例，`src/server/wiring/similarity.js:54–57` 也通过该槽取模式。`snapshot.js:18,39–56` 仍按 `viewId` 保存各自冻结快照，另一个文档能改全局判据却不改变第一个的冻结视图。
- 复现。经实际装配和 `src/server/waterfall/routes.js:27–65` 的真实处理器先打开 `lenient` 文档，再打开 `strict` 文档。播种 4 张卡，卡 1 为 `owned=1,present=0`，持久偏好 `strict`，相似配对仅 `1↔4`。驱动整轮完成后分别以两个 `viewId` 重建。
- 期望 vs 实际。第一个文档的可见序没有变化，预期其完成通知不报告重排。实得第一个 `[2,3,4]→[2,3,4]`，第二个 `[1,2,3,4]→[2,3,1,4]`。第一个以原 `viewId/version` 仍能取到合法旧页，`src/server/similarity/runner.js:135` 发出的画师完成事实却是共享的 `SSE=true / DB=true`，`src/web/waterfall/similarity-session.js:135` 消费同一旗标。原件 `GM_F06.json` 的 GM-320 要求确实重排才提示。
- 对应最高要求 1、5。每份快照已持有其 `filter`，新增的实例级 `currentStrict` 既重复保存最后一次过滤模式，也丢失了文档归属。

### N-01 · 新增三个无人传入的仓库覆写入口

- 缺陷。`src/server/waterfall/repository.js:13–16` 新增 `versions`、`availability`、`metadata` 可选注入及 `??` 分支。`rg -n -F 'createWaterfallRepository(' src tests` 只有定义和 `src/server/waterfall/domain.js:22`，域装配的 `:22–29` 三个键均不传。所有产品与用例都走默认工厂。
- 复现。移除三个未传入的形参及 `??` 左支，直接调用相同的真实工厂。`683-admitted-pages-identity.test.js` 实跑仍 `5 pass / 0 fail`，`APPLIED_EDITS=1`。
- 期望 vs 实际。工厂只暴露现有调用方使用的输入。实际多出三个无调用的覆写面。
- 对应最高要求 4。

### N-02 · 新元数据出口把内部 JSON 产物当作跨域接口

- 缺陷。`src/server/platform/works/metadata.js:12–13,57` 新导出原始 `SELECT *` 结果。瀑布流在 `src/server/waterfall/repository.js:87–91` 读取内部 `tags_json` 列并自行解析。跨域的标签读取同时依赖存储字段名与序列化方式。候选抓取行的单点解包与这条新元数据接口是两个接缝。
- 复现。只在内存把新导出 `getMeta` 的返回换成包含同一标签值的 `{ tags }`，保持内部存储行及写入不变。跑 `node --test` 对应的 `view.test.js:182` 黑名单用例。候选 `1 pass / 0 fail`，变异 `0 pass / 1 fail`。
- 期望 vs 实际。相同标签事实应维持过滤结果 `[2]`。实际返回 `[1,2]`，标签被当作空列表，命中黑名单的卡仍可见。这条变异说明依赖的具体位置，候选的正常黑名单用例通过。
- 对应最高要求 2 的接口依赖子条。

## §5 gate 复核

| 检查 | 本席实跑输出 |
|---|---|
| `node --test` | 在仓外临时副本执行，`FULL_COPY_MATCH=True FILE_COUNT=568`。含归档快照的仓根口径为 `tests 1193 / pass 1192 / fail 0 / skipped 1 / cancelled 0`，首跑 `EXIT=0`。 |
| 单文件体积 | 按钩子扩展名扫 `src`、`tests`，`CODE_COUNT=0`。 |
| `powershell -NoProfile -ExecutionPolicy Bypass -File …/run-e2e-1068.ps1` | 原脚本字节 SHA-256 `4dca0a1dd23cf309a873b34da3b5f2113ad3db6e7e080a5ef52754bf1f7a32c7`。在仓外运行到 `:49 Get-CimInstance` 即被沙箱拒绝，`PermissionDenied / HRESULT 0x80041003 / EXIT=1`。 |
| e2e 独立直跑 | 同一副本 `node node_modules/vite/bin/vite.js build` 退出 0。原 Playwright 配置列出 2 spec、3 测试。实跑保留 Chromium 项目、目标用例及 JSON reporter，省去全局 webServer，两 spec 各起自己的真实 HTTP 夹具。`3 passed (6.5s) / EXIT=0`，复用原脚本结果判定得到 `expected=3 unexpected=0 skipped=0 flaky=0 / EXIT=0`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1094`，退出 0。 |

原 e2e 编排脚本在本席环境未走完，直跑与原判定复放已完成。该沙箱限制不计入本轮新增产品阻断。

## §6 观察项

- **O-01** 一审 r11 §1 正文把 `689-reordered-strict.test.js` 和 `snapshot.js` 一同写成与 r4 字节相同。清单证实只有 `snapshot.js` 相同，689 测试确属本轮增量，本席已纳入审查。
- **O-02** 原门禁脚本的 CIM 权限问题在相同脚本哈希下复现，相关命令与本席浏览器直跑结果分开记于 §5。
