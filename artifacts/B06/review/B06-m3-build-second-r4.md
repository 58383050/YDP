SECOND_REVIEW_FULL: FAIL/2

# B06 M3 施工终审 r4

派单越界检查：无

## 1. 锁定问题池闭环复核

### F01 · 滚动保留、清理按需与画师重开 · FAIL

原样实跑 `node D:/tmp/b06-m3/review-r3-probes.mjs backlog`，`exit=0 openScheduled=45 scrollScheduled=3 scrollRest=[]`，75ms 窗口已有旧后台项 10、1–9、14–16 开始，45 尚未完成，短观察窗口不能当作遗漏。原 `mount` 得 `visible=[11] gets=[11] firstStarts=[11,10,12]`。原 `artist` 在夹具只挂 watcher、未挂新增 `loadView` 时 exit=1。原 `node D:/tmp/b06-m3/review-r2-probes.mjs purge-scroll` 因导出按 F09 收窄而 exit=1，旧夹具直接读 `scheduleCovers` 已失效。保留旧探针文件，另用 `node D:/tmp/b06-m3/review-r4-probes.mjs <模式>` 适配真实接口。组件 probe 用真实 Vue store、组件方法和实际 HTTP handler，响应次序由隔离夹具控制。

- **已关闭的两个原反例**。`backlog` 等 45 件全部落盘才采样，`openScheduled=45 scrollScheduled=3 visibleAfterScroll=[12] cached=45 offPage45Restored=true`。`purge-scroll` 在初次排程完成后清理，在同一视图仅滚动，`afterPurgeCached=0 scrollScheduled=3 scrollViewId=null cachedAfterScroll=[11,12,13] offPage45Restored=false`。`src/web/waterfall/cover-api.js:24–34` 只在文档首开附 viewId，`src/server/cover/routes.js:59–64` 取得完整范围，`generator.js:191–208,218–225` 保留未清理积压并仅删除目标画师项。
- **顺序切换已接通**。`WaterfallPage.vue:152–155,237–245` 的 watcher 真实调用 GET，`src/server/waterfall/routes.js:29–38` 和 `view.js:18–39,52–57` 返回该画师新文档。`artist` 得 `queries=["artistId=2"] scope=2 artists=[2]`，首个封面排程与该文档同 viewId 且 visible workId=22。原 artistIds 排程旁路已撤。
- **快速切换仍会显示错误画师，跨层契约，seq 750**。用户单独查看 2 后在响应返回前查看 3，新请求先返回。`src/web/waterfall/WaterfallPage.vue:152–155,237–246` 的两次 GET 均直接调用 applyView，而 :273–289 的唯一拦截只看页面实例是否销毁。旧成功响应能覆盖新画师的 items、viewId 和锚点。用真实 Vue watcher、GET handler、冻结视图和 applyView 跑 `artist-race`，`queries=["artistId=2","artistId=3"] newer={scope:3,version:1,artists:[3]} final={scope:3,version:1,artists:[2]} persisted=["33","22"]`。最终面板选中 3、实际画面和后续排程所属文档是 2，且锚点回写到了旧画师。
- **旧文档刷新也能覆盖新画师，属同一提交归属缺口**。`WaterfallPage.vue:184–195,237–246` 的刷新与开新视图共用 applyView。新增画师切换使 viewId 改变，`src/web/waterfall/refresh-channel.js:28–40` 仍只比较每文档内部的 version。`refresh-race` 拦住旧画师 1 的 POST 刷新应答，先让画师 2 的 GET 落地，再放旧刷新，实跑 `newer={scope:2,version:1,artists:[2]} refreshResult="applied" final={scope:2,version:2,artists:[1]} persisted=["11","22","11"]`。旧文档版本 2 无法代表新文档版本 1 的时序。这条支路与快速点击共用一个缺失的视图归属，不另计根因。

### F02 · 端口资格、满槽与可见优先 · FAIL

原 `node D:/tmp/b06-m3/review-r2-probes.mjs pool-block` 正常 exit=0，`poolAttempts=["preview","preview"] readStarts=[3] timers=2`，无合格端口时本地图 3 自行落盘。原 `node D:/tmp/b06-m3/review-r3-probes.mjs pool-busy` 在 `:149` 等待两次 acquire 超时。该旧夹具只给一个封面调度槽，依赖旧 25ms 超时把第一个等待挪开才能发起第二次，故与 T3 保持首个等待者的语义不符。

- **原满槽反例已闭合**。适配 `pool-busy` 用两个调度槽并坚持 55ms 后再释放真实合格池位。释放前 `qualified=true tier=["preview","background"] accepted=[] timers=0`，随后 `finalAccepted=[1,2] finalRetries=0`。`src/server/platform/port-pool.js:220–265` 区分合格端口与立即能否取槽，`src/server/cover/fetcher.js:30–50` 无资格才取消等待，合格忙池保留等待顺序。
- **已排成后台的作品进入视口后仍排在后台，seq 746/750，需求失真**。满槽时两个 rest 作品 2、1 进入候补，然后用户滚动使 1 当前可见并触发真实封面 GET。 `src/server/cover/generator.js:151–163` 跳过已经 inflight 的升档项，:111–115,168–174 将可见 GET 合并至原 Promise，`fetcher.js:32–46` 的旧申请仍携带 background，`src/server/platform/port-pool.js:181–201` 继续按旧档 FIFO。同池且同账号，用 `node D:/tmp/b06-m3/review-r4-probes.mjs pool-promote` 实测释放前 `qualified=true tier=["background","background"] accepted=[] timers=0`，释放后 `finalTier=["background","background"] finalAccepted=[2,1] finalRetries=0`，后台 2 先得到授权，当前可见 1 继续等候。这两件都只在等待，未抢占已获准的在途任务。反例落在 T3 新增长时间保留候补的直接交错路径。
- **资格事实重复定义**。`port-pool.js:122–126` 与 :220–225 各自解释同一端口资格、冷却与账号条件，满槽与无资格在此基础上应产生不同决定。两处都在现有调用链中求值，违反最高要求第 3、5 项。当前实跑显示重复条件值一致，独立可见优先缺陷证据见上一条，归 F02。

### F09 · 无主封面导出 · PASS

直接 `import('./src/web/waterfall/cover-api.js')` 枚举模块得 `exports=["createCoverScheduler","fetchCoverBlob","purgeArtistCover"] scheduleCovers=false`。`src/web/waterfall/cover-api.js:15–24` 的 scheduleCovers 仅是内部 transport。三个对外接口在 `WaterfallPage.vue:91,198`、`WaterfallCard.vue:38,107`、`CardContextMenu.vue:31,82–84` 分别由排程、取图和右键清理使用。页面 :373 的同名方法为 Vue 转发。原 r2 探针取该旧公开符号产生的 TypeError 与目录收窄一致，r4 探针通过真实调用方复测。生产 `src/server/http/routes.js:139–145` 只注入 generator 与 viewItemsOf，`cover/routes.js:20,59–68` 无 artistIds 旁路。743 的清理 204 与前端事件用例继续通过。

## 2. T3 改动及直接消费方

从 `artifacts/B06/m3/rows-b06-m3.csv` 的 test 列逐行读取文件路径，按分号拆分后执行 `node --test --test-reporter=tap @files`。13 组均 exit=0，合计 **46 pass / 0 fail / 0 skip**。

| seq | Pass / Fail | seq | Pass / Fail |
|---:|---:|---:|---:|
| 69 | 15 / 0 | 745 | 3 / 0 |
| 79 | 2 / 0 | 746 | 6 / 0 |
| 740 | 2 / 0 | 747 | 2 / 0 |
| 741 | 2 / 0 | 748 | 4 / 0 |
| 742 | 4 / 0 | 749 | 1 / 0 |
| 743 | 2 / 0 | 750 | 2 / 0 |
| 744 | 1 / 0 | | |

同一测试命令额外运行以下 21 个直接消费及守卫文件，**109 pass / 0 fail / 1 skip**，exit=0。

- 集成 `tests/integration/identity/schema-negative.test.js`、`tests/integration/misc-search/526-create-routes-wiring.test.js`、`tests/integration/platform/{port-pool,port-qualification}.test.js`、`tests/integration/waterfall/{756-recovery-filter,prefs-restart,snapshot-scope}.test.js`。
- 单元 `tests/unit/platform/{egress-whitelist,m7-negatives,port-pool-dispatch,port-pool-eligibility,port-pool-slots,port-pool-switch,port-qualification}.test.js`、`tests/unit/waterfall/{689-page-navigation,paging}.test.js`、`tests/unit/web/{1041-stream-wiring,525-artist-focus-lifecycle,525-misc-search-view-artist,688-completion-refresh-race,688-refresh-body}.test.js`。

跳过项为 `tests/unit/platform/port-qualification.test.js:208` 的「监听不过：不发起探测、整口不合格」。该用例记录在全部候选口被占用时无法构造其夹具。画师切换与端口候补的交错以实际组件/域和隔离传输取证，见 §1。

## 3. 账目、候选与门禁

- 用 `D:/tmp/b06-m3/baseline.json` 中 875 件文件的路径和 SHA-256 比对 `src/**`、`tests/**`、`artifacts/B06/fill.json`。当前 895 件，`added=20 modified=29 removed=0`，对 T3 §3 的变动路径集合按组核对，`XOR added=[] modified=[]`。
- `node D:/tmp/b05-fp.cjs` 得到 `FILE=894 BYTES=62758 SHA=725aba84f7ee07dd8e60d0e092c5f301c46f311fc1eef65aa3812ab09eda0bf5`。与候选申报一致。BYTES 为候选清单文本长度。
- `fill.json.rows` 与 `rows-b06-m3.csv` 的 id、loc、test/ev、status、depends 逐字段核对，`ROWS=13 FIELD_DIFF=0 LOC_BAD=0 LOC_COUNT=40`。40 个锚逐行回读，覆盖偏好、缓存、优先级、SSE 和视口接线。账目对齐与行为结论分列，参见 §1。
- 按项目钩子后缀扫 `src/tests`，`CODE_COUNT=0`。`src/server/main.js=19950 B`，`src/web/waterfall/WaterfallPage.vue=19638 B`，`src/server/platform/port-pool.js=17708 B`，`cover/generator.js=8310 B`，`cover/fetcher.js=6191 B`。
- `node tools/export-contract.mjs --out D:/tmp/b06-m3/review-r4-snapshot.json --seqs 69,79,740-750` 得 `modules=323 seq=96/13 missing=0 state=6`，与仓内候选归属快照逐字节一致，SHA-256 `0c99944c13c61abbbf3d0fd1cca95b0ef44eb80ab230f8338e8db8a1d7a24e44`。

| 命令 | exit | 末行 |
|---|---:|---|
| `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 0 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | 0 | `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | 0 | `PASS ZERO-READER keys=1390` |

## 4. 模块化与状态纪律

以 r3/r4 归属快照的记录变更定位 11 个 T3 源模块，再逐个读接口和真实消费。快照仅作检索。以 M2 基线的源码和测试变更集合扫描实际类继承和 Vue extends，`EXTENDS=[]`。

| T3 模块 | 实际消费与共灭核验 |
|---|---|
| `src/server/cover/generator.js` | 封面 wiring 构造，cover routes 调度、取图、清理。移走封面任务生命周期，优先、在途共享、退避、落盘和目标清理共同失效。已在途等待者的当前档位失联见 F02。 |
| `src/server/cover/fetcher.js` | generator 取成品。移走封面字节生成，端口许可、远端选源、本地/远端同图处理共同失效。读取 acquire 句柄的 wait/cancel/hasEligible 为注入接口。 |
| `src/server/platform/port-pool.js` | main 构造，平台记录/资格服务、看板观察和封面取图使用公开契约。移走端口分配，资格登记、槽位、队列仲裁、端口切换共同失效。hasEligible 确有生产读取。同一资格事实的两处实现见 F02。 |
| `src/server/cover/routes.js` | http/routes 注册，浏览器封面 API 消费。移走封面 HTTP 入口，单图响应、清理 204、视图排程一起失效。viewItemsOf 注入实际冻结视图的公开成员读取方法。 |
| `src/server/http/routes.js` | main 与集成入口调用 createRoutes。移走总路由装配，公开端点注册、视图到封面域的依赖注入一起失效。 |
| `src/server/waterfall/routes.js` | http/routes 注册。移走瀑布流 HTTP 协议，首屏查询、翻页、刷新及相关入口共同失效。新 artistId 在 view API 消费。 |
| `src/server/waterfall/view.js` | domain 构造，瀑布流 HTTP 和封面排程分别调用视图建立/分页及 itemsOf。移走冻结视图编排，作品范围投影、文档定位、分页、锚点和恢复成员出料共同失效。 |
| `src/web/waterfall/cover-api.js` | Card、ContextMenu、Page 分别用 GET/清理/调度器，F09 的公开面收窄成立。按文档决定首次展开可独立于单图 GET、清理传输而失效，此决策仍跨客户端和服务器两处。相关开图归属已按 F01 核验。 |
| `src/web/waterfall/request-query.js` | Page 调 viewQuery，page-navigation 调 pageQuery。移走瀑布流 GET 参数转换，首屏/画师范围和跳页查询串均失效。 |
| `src/web/waterfall/refresh-channel.js` | Page 组装并复用刷新入口。移走刷新请求提交协议，刷新请求体、归属、结果与反馈共同失效。实际跨文档时序缺口见 F01。 |
| `src/web/waterfall/WaterfallPage.vue` | 路由页面将视图片段传给 Masonry、预览及封面接口。移走页面编排，首屏、画师切换、页锚、刷新及排程联动同时失效。 |

`stateHolders` 与 r3 的六项完全相同。候选修改的队列、端口状态和视图展开 Set 都在工厂闭包里，画师查看仍从现有 Vue store 读同一状态。封面事件的模块级 Set 继续由原 `src/web/shell/cover-events.js:2–11` 登记，Card 以订阅闭包注册/注销，main 和 cover-api 仅经发布接口写入事件。未见 T3 新增全局可变状态或消费方跨模块读写私有字段。

## 5. 根因归并

**锁定三项中一项闭合，两项未闭合。**

| 根因 | 复审 | 关闭项和阻断证据 |
|---|---|---|
| F01 | FAIL | `backlog`、`purge-scroll`、单次 `artist` 均通过。`artist-race` 和 `refresh-race` 证实旧文档响应能覆盖新画师的视图与锚点。两条路径同属视图提交归属，合并计一个。 |
| F02 | FAIL | `pool-block` 和同批 `pool-busy` 通过。`pool-promote` 证实已等待的封面成为可见项后仍以后台档排序。端口资格判据复写也归该域。 |
| F09 | PASS | 模块实际命名空间无 scheduleCovers，三个公开接口皆有生产调用。 |

r3 的画师重开入口已接通，当前 F01 阻断集中在新视图提交数据流未统一本次意图与文档归属，仍处在 `REVIEW.md` §4.1 的熔断重构范围。F02 的反例是 T3 延长等待期间直接暴露的档位变化，未把上轮已经关闭的静态满槽反例重复计入。

派单四项逐一核对无越界。给出了审核目标、反例和目的范围，未指定施工顺序、预设合规或把作者报告当成判据。范围块的批次、13 个 seq 与报告权限相符。实跑 `node tools/check-dispatch.mjs --strict D:/tmp/b06-m3/dispatch-codex-r4.md`，五项原文、范围、方法词三项 PASS。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M3_BUILD_REVIEW_SECOND_R4: PASS 1 / FAIL 2
