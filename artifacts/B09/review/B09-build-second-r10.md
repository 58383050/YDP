# B09 施工二审全量 r10

## §0 对象与指纹

- 二审全量核 seq 522—526 和 N01—N21。r19 只审 N17，整改 r18 仅作索引。按当前工作区取证。
- `python -B D:/tmp/b09-second-r10/fingerprint.py`。候选 87 件，清单 9926 B，SHA-256 `6f0de1ddd0b28672cce5036548a4b5b16fc3605b4418ca85f2ac41589165b695`，冻结副本在本轮目录 `snapshot/`。
- r9 的 86 件原清单中 77 件同，9 件变更（ArtistPanel、artist-search、六件 525 用例及 binder），另新增一件会话用例，0 缺。变更路径全见 `fingerprint.txt`，r18 整改派单的侧栏单文件授权见 `D:/tmp/task-b09-fx18.md:39`。
- `ArtistPanel.vue` 15637 B／`91c23627e092a323…`，`artist-search.js` 6653 B／`23df0e3d4166e9a5…`，panel-model 与 PanelHeader 仍同 r9。扫描本轮候选与活树 `DRIFT []`。
## §1 入口全表核

整改表载于 `report-b09-remediation-r18.md:12–22`，明确标注整改前。下表逐行以当前代码给实际消费者和去向。单独核对表中对整改前的可观察描述及报告所称整改后的收敛状态。

| 原行 | 入口 | 当前调用链与判定 |
|---|---|---|
| #1 :14 | 显式名称／UID | `PanelHeader.vue:42,51,100–102` → `ArtistPanel.vue:267–270` → `artist-search.js:151–155,73–87`，先整理，唯一形态判断后发 GET。覆盖。 |
| #2 :15 | 显式完整 URL | 同组件入口 → `artist-search.js:151–155,108–121`，识别 POST。覆盖。 |
| #3 :16 | 手动重试 | `ArtistPanel.vue:54,284–285` → `artist-search.js:199–203`。实际按保存的形态重跑。选中保存失败也可写该错误，原表未列这个交叉消费，见 N24。 |
| #4 :17 | 挂载重开 | `ArtistPanel.vue:241–250,281–282` → `artist-search.js:164–170`，初次恢复条件及去重，上一次草稿走本地。覆盖。 |
| #5 :18 | 待办清零 | `ArtistPanel.vue:213–220,320–324` → `artist-search.js:164–170` 的非初次路径，普通名称请求，不经过挂载判重。覆盖。 |
| #6 :19 | 点击交接 | `open-artist.js:6–16` → `ArtistPanel.vue:230,271–272` → `artist-search.js:158–160`，本地 GET、消费本次挂载恢复。覆盖。 |
| #7 :20 | 清空与取消 | `ArtistPanel.vue:277–279,310–313` → `artist-search.js:173–186`。用同一序号使在途失效；清空还清词及形态，空词没有请求。覆盖。 |
| #8 :21 | 分页、滚动与邻居 | 当前滚动实际 `ArtistPanel.vue:393–397` 调测量/浮层，侧栏没有分页请求。报告给整改前 :490–495，r9 实际是 :403–408；另外漏列真实相邻定位边 `ArtistPanel.vue:220,407–410` → `panel-model.js:91–98` → `PanelList.vue:179`。相邻定位无检索请求，仍是这类入口的实际行为。**表不符（N22）。** |
| #9 :22 | 勾选、浮层、输入、确认和异常进入 | 输入 `ArtistPanel.vue:263–265` 清提示；`:310–313` 入异常取消；`:349–382` 浮层只改锚点和会话键。单／批勾选 `:328–342` 经 `panel-selection.js:21–34` 发真实写请求，成功刷新、失败写会话的错误；确认 `:291–293` 清候选并刷新。原表将这些统一写成「不发请求」，整改前已有勾选写面和刷新。**表不符（N22）。** |
## §2 N18—N21

| 项 | 自取证与判定 |
|---|---|
| N18 | **闭合（本地失败与识别失败原路径）。** `node D:/tmp/b09-second-r10/requests.mjs`。重开草稿、名称交接、直接调用异常退出方法的对照，完整 URL 词本地第一次 503 及重试均 `GET /api/artist-panel?q=https%3A%2F%2Fexample.invalid%2Fartist`；显式提交的不可达 URL 初次与重试均同体 `POST /api/identify`，末态 `error:"识别失败（upstream_unreachable）",busy:false`。`artist-search.js:140–143,151–170,199–203` 仅在提交判形态，按保存的 form 重试。真实自动退出另判 N19，非检索保存失败另判 N24。 |
| N19 | **未闭合。** 挂载判重在 `artist-search.js:37,158–170` 确实仅用于初次恢复，关闭态打开仍只发一条 GET。可是 `node D:/tmp/b09-second-r10/lifecycle.mjs` 用真实 Vue 2.7.16 完整 script、真实待办订阅，挂载时三条 watcher 读取 null 报错。已开点击 Y:777、进入异常、待办清零后输出 `mode:"exception",openSubjects:[],visible:[]`，调用仍只有点击时的 1 条 GET。直接调用 `leaveException(true)` 才变为 `mode:"search",hits:[2]` 并发第二条 GET。真实入口失败，根因见 §6。 |
| N20 | **关闭原实例字段耦合。** `node D:/tmp/b09-second-r10/edges.mjs` 实报 `hostFields:0,hostMethods:0,wholeInstanceArgs:0`。同一会话模块分别接普通对象和 Map 的适配器，不改模块得到 `objectScroll:[7],mapScroll:[7]`，两边 UID 命中均 [7]。生产 `ArtistPanel.vue:231–239` 一次装配函数端口，`artist-search.js:19–37` 持有会话；GET/POST 与状态经已给的函数和公开 state，没有 Vue 私有字段。 |
| N21 | **闭合。** `rg -n 'identifyByUrl' src tests` 只命中 `525-search-session.test.js:95` 的不存在断言。模块 `artist-search.js:108–138` 的 identify 仅会话内部用。导出由 `edges.mjs` 核为 `asHttpUrl,createSearchSession`，前者实际供 `artist-panel-model.test.js:24–25` 调用，后者实际供组件 :231 及 binder 装配。binder 的 `sessionFor`、`onSubmitOf` 均有实际测试消费者，无残留未消费识别委托。 |
## §3 N01—N17 抽查

以下命令已执行：`node D:/tmp/b09-second-r10/requests.mjs`（真实 Vue 调度与组件脚本，HTTP/DOM 用受控替身）、`node .../terms.mjs`（带空白输入）及 §5 定向 164 条。启动错误由探针记录，后续入口可单独证伪；调用异常退出方法的对照与真实订阅路径有明确区分。

| 项 | 本轮实证 |
|---|---|
| N01 | **通过。** 共享三站目录在 `src/shared/misc-search-sources.json:1–5`，由服务端 `sources.js:5–9` 和 Web `result-model.js:15,59–69` 消费。两条 `522-single-source-catalog.test.js` 实跑通过。 |
| N02 | **通过。** 本轮侧栏唯一内容差是 ArtistPanel，PanelHeader 与 panel-model 字节同 r9。单文件授权 `D:/tmp/task-b09-fx18.md:39`，其余 9 条差异均为 525 用例或 binder，见 §0 哈希。 |
| N03 | **通过。** 正常读出空集实报 `emptyState:"ready",artists:4,visible:0`，`EmptyState.vue:6–19,47–51` 保留清空动作。G530 原件 4651–4655。 |
| N04 | **通过。** 实跑旧查看 #1、重开普通 Y:888 得 `focusId:null,focused:[3]`；普通重开 Y:777 得 #2，未选另一平台同 UID 的 #4。 |
| N05 | **通过。** `advance.js:29,84` 数组成功契约与 `MiscSearchPage.vue:225` 的直接展开一致；`526-misc-search-restore-advance.test.js` 及同批恢复、续跑本轮实跑通过。 |
| N06 | **通过。** 同 flush 双击 `seen:[1,2],focused:[2]`，五次挂载 `oldSubscribersCalled:0`。订阅、退订 `ArtistPanel.vue:230,259`。 |
| N07 | **通过。** `open-artist.js:9` 唯一事件缺省，`artist-focus.js:14–17` 原样发布；双击与重挂探针实测最新原词和 ID 抵达。 |
| N08 | **通过。** #2 成功后 #1 晚成功／晚失败，末态各为 `focusId:2,hits:[2],error:"",busy:false`。 |
| N09 | **通过。** 已开切到未登记 Y:006，失败与重试均 `GET /api/artist-panel?q=Y%3A006`，末态错误清空且 focusId 为 null。 |
| N10 | **通过。** 清空后替换 Y:888，旧 Y:111 晚回时仍忙、新命中未写；新请求完成得 #3。空闲清空后重开无请求，空词、focusId 与 hits 均正确复位。 |
| N11 | **通过。** 初始关闭点击 Y:999 的实测请求数组只有 `GET /api/artist-panel?q=Y%3A999`。 |
| N12 | **通过。** 旧 URL 双反例均在新 Y:888 待决时不覆写 `identify:null,error:"",busy:true`。本地、识别和排到下一 tick 的定位共用 `fresh`（`artist-search.js:39,42,89–104,124–136`）。 |
| N13 | **通过。** 不可达合法 URL 显式提交和重试双 POST；非法 `https://` 双 `GET /api/artist-panel?q=https%3A%2F%2F`，见探针输出。 |
| N14 | **指定的无隐式识别反例通过。** 重开／名称交接各仅本地 GET，异常退出方法的对照同为本地 GET。实际清零路径没有发识别，也没有按要求恢复检索，归 N19 一次计数。 |
| N15 | **通过。** `rg -n 'trim\(|\blocal\(' src/web/artist-panel src/web/misc-search`，整理定义 `artist-search.js:146`，每个入口 :152／:160／:170 各调用一次，:203 重试直接传上一次词；:73 不重复，`SourceButtons.vue:88` 处理平台字母。三入口×四词在仓外副本恢复第二次 trim，`CURRENT=0 VARIANT=0 ROWS=12 SAME=True`。 |
| N16 | **分派与投影原边界通过。** `artist-search.js:7–14,151–155` 唯一提交形态判定，`panel-model.js:10–99` 独立派生列表，`ArtistPanel.vue:267–285` 接口委托，无第二形态判断和反向 import。新增/迁入的勾选错误跨职责归 N24。 |
| N17 | **通过。** 组件两个零调用旧委托仍不存在。现时方法均有实际生命周期、模板事件或内部消费，见 §1。命名空间 import 被组件 :231 消费；`rg -n 'identifyByUrl\(|\.applySearch\(' src/web` 生产零命中。 |
## §4 结构与五项

### 五 seq 当前可运行证据

原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`。命名用例均在本轮 164 条定向实跑内。

| seq | 原件、实现与证据 |
|---|---|
| 522 | G543:4805–4816。`enumerate.js:41–61` 只读逐图枚举和指纹，不按目录归作者。`522-source-order.test.js` 验三站顺序、注入机会、默认未接入与零外连。 |
| 523 | G544:4821–4829。`search-image.js:47–80` 与 `verify.js:8–35` 按实际站点证据决定停止。`523-stop-on-verified.test.js` 验转载继续、原创及身份确认即停、受限/冲突留痕。真实三站供方仍为未接入。 |
| 524 | G545:4833–4842。`group-results.js:7–29`、`result-model.js:18–129`，实跑来源限定分组、逐站和候选证据、绑定冲突可见、真实缩略字节与行对应、冻结样式值。 |
| 525 | G546:4846–4856。`view.js:13–64`、`view-artist.js:7–50`、`open-artist.js:6–17` 给单画师交接。稳定身份、无同名误指、未登记与存疑入口均有定向证据。确认添加依赖 `@B03 seq 505`；本轮自动清零与错误混用仍阻断。 |
| 526 | G547:4860–4869。`repository.js:132–159,178–227` 保留未决、同批恢复范围及代际防晚写。实跑同根接管、续跑、关批及晚到结果拒写等真实 SQLite 用例。 |

### 模块化四子条与 20 KB

1. **接口依赖 PASS。** 服务端 `main.js:44,253` → `wiring/misc-search.js:5–12,24–46` → 领域函数；HTTP 组合 `http/routes.js:27,113` 只消费公开工厂。Web 由 App 装配页面与侧栏，子组件通过 props/事件。侧栏只给检索传函数端口和参数值（N20），按公开的 state 投影渲染；没有反向 import 或跨域内部路径。shell 读写契约沿用 `store.js:101–139` 及 legacy 已登记键。
2. **单一职责 FAIL（N24）。** 分派与列表投影已拆分。检索会话把选择提交失败并入可重试的检索错误；移走检索后，选择保存失败及回退依然有独立消费者。共灭答见下表。
3. **组合优先 PASS。** `rg -n '\bextends\b' src/web/misc-search src/web/artist-panel src/server/misc-search src/server/wiring/misc-search.js` 零命中。检索及推进使用工厂与函数注入，定位通过事件交付。
4. **状态纪律 PASS。** 快照唯一登记 `artist-focus.js:4`，Set :7 的写入与删除由 :9–11 的组件订阅/退订驱动（组件 :230,259），发布 :14–17 读 Set，`open-artist.js:16` 唯一生产发布端。会话状态、序号和形态为工厂闭包内每实例一份（`artist-search.js:25–39`）。新接口没有追加模块级可变状态。N19 是 Vue 实例初始化顺序问题。
5. **体积 PASS。** 732 个代码文件，`CODE_COUNT=0`。ArtistPanel 15637 B，余量 4363 B；artist-search 6653 B，拆分后两生产文件均在限内。

### 共灭核对

按当前导出面和真实消费者逐模块核问。下表的路径指 B09 或侧栏相应目录。

| 模块 | 移走相应问题后一起失效的输出与实际消费者 |
|---|---|
| `enumerate.js:21,41`／`image-bytes.js:14,31` | 移走库外输入识别，wiring 的枚举和内容指纹一起失效。移走逐图寻址，wiring/advance 共用的路径解析和缩略读取一起失效。 |
| `sources.js:5–23`／`shared/misc-search-sources.js:4–14` | 移走来源目录，wiring/search-image 的默认来源及 view 的平台映射失效；服务端 sources 与 Web result-model 同时失去共享顺序、ID 和标签。 |
| `verify.js:26`／`search-image.js:47–80` | 移走单站证据判级，search-image 失去唯一单站裁定。移走单图编排，wiring 给 advance 的逐站结果、停查与结论一起失效。 |
| `advance-plan.js:13–22`／`advance.js:13–84` | 移走推进计划，advance 与仓库进度的顺序和再查判定一同失效。移走执行，wiring 的查询、落库和触及 ID 一起失效。 |
| `restore-plan.js:13–21`／`repository.js:39–227` | 移走恢复资格，仓库的逐图资格和测试的集合资格失效。移走持久化，wiring 的发现、进度、事务、代际、读写与关闭结果一同消失。 |
| `group-results.js:25–32`／`view.js:13–64` | 移走分组，view 的核实组和未决区失去分类；移走结果读模型，wiring 失去分区、逐图证据和绑定三态。 |
| `wiring/misc-search.js:24–103`／`routes.js:4–58` | 移走域装配，main 与组合路由失去全部杂图入口。移走 HTTP 映射，主路由组合失去同一批的请求处理器。 |
| `misc-search-api.js:14–56`／`page-restore.js:4–6`／`batch-close.js:4–12` | 移走同源传输，页面及缩略的地址与请求能力一起失效。移走恢复发现或关闭刷新，页面分别失去选择可恢复批次或按服务端去向回读。 |
| `result-model.js:87–134`／`misc-search-labels.js:4–73`／`view-artist.js:44–50` | 移走结果投影，页面的图行、分区和计数失效。移走词表，页面、投影和查看动作失去标签；移走动作映射，投影的三态目标和提示一起失效。 |
| `open-artist.js:6–17`／`artist-focus.js:9–17` | 移走侧栏交接，页面失去预填、开启与发布一次点击；移走事件机制，发布方与侧栏订阅/退订一起失效。 |
| `MiscSearchPage.vue:85–258` 及展示件 | 移走页面，App 失去批次、结果、恢复和交接。组面板、未决区、待处理区各自的行及操作随对应分区移除。三者失去 MiscImageRow 会失去简行与选择；页面失去 MiscImageDetail 会失去逐站证据与详情操作；行与详情共用 MiscThumb；详情消费 MiscCandidateList 的逐候选链接与冲突。 |
| `artist-search.js:19–205` | 移走检索，ArtistPanel 的形态、请求及归属、重试、候选、命中与反馈一起失效；组件 :333,341 消费的勾选保存失败和回退仍有用途。**`report` 的这个消费不能同检索共灭，见 N24。** |
| `ArtistPanel.vue`／`panel-model.js:10–99`／`panel-selection.js` | 移走侧栏宿主，App 失去头部、列表、筛选及浮层装配；移走行投影，宿主的 UID、分组、排序、可见集/浮层/相邻定位都失效，检索自身的形态及序号仍独立；移走勾选，列表的范围集合和宿主的选择写入一起失效。 |
| 侧栏展示件 | PanelHeader 与 PanelList 的头部输入及列表定位分别由宿主消费。ArtistRow、EmptyState、FastScroll、SearchCandidates 的行/空态/拖动/确认分别由 PanelList 消费；ExceptionFilterBar、OtherSourcesPopover 分别提供宿主筛选动作与浮层；RowStatus、SourceButtons 给行和浮层相应账号呈现，App 消费 SourceManagerModal 的来源管理。 |

### 五项最高要求

| 判据 | 结论 |
|---|---|
| 1 功能完整 | **FAIL。** 五 seq 各有运行证据，实际异常清零不恢复检索，选择失败还可错误重跑识别（N19、N24）。 |
| 2 模块化 | **FAIL。** 接口依赖、组合、状态纪律和体积通过，勾选失败不与检索共灭（N24）。 |
| 3 禁止补丁套补丁 | **FAIL。** 迁移 020 唯一、017—019 字节一致，查询判级与重试形态有权威实现。新取数出口用等价拼写绕过既有静态守卫（N23）。 |
| 4 禁止给不存在的东西加判定 | **FAIL。** N17／N21 公开面清理成立。任意勾选报错也进入重试，缺少本次失败的检索请求仍可重跑先前识别（N24）。 |
| 5 修改空间 | **FAIL。** 来源、证据及关闭去向仍单一，挂载顺序却同时影响三个 watcher（N19）；改勾选反馈会改变识别重试（N24）。 |
## §5 gate

| 项 | 命令 + 实际输出 |
|---|---|
| B09 定向 | `rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'` 加 `rg --files tests/unit/web -g '52[2-6]-*.test.js'`，38 文件传 `node --test --test-timeout=60000 @f`，164/164、0 fail、0 skip、末行 `duration_ms 5587.2167`，exit 0。 |
| B03 侧栏 | `rg --files tests/unit/web -g '*artist*.test.js' -g '*panel*.test.js' -g '525-*.test.js' -g '526-*.test.js' -g 'store.test.js'`，17 件传同命令，61/61、0 fail、0 skip、末行 `duration_ms 1971.5534`，exit 0。 |
| 全量 Node | `node --test --test-timeout=60000`，`tests 1585 / pass 1584 / fail 0 / cancelled 0 / skipped 1`，末行 `duration_ms 41208.6587`，exit 0。跳过为环境无法构造候选端口。无下载或抓取失败。 |
| 体积 | `python -B D:/tmp/b09-second-r10/fingerprint.py`，`SCANNED 732 CODE_COUNT 0 MAX 19992`，最大为只量取字节的 `tests/e2e/waterfall/waterfall.spec.js`。 |
| 计划 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，exit 0。 |
| 排期 | `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0。 |
| 批次表 | `node tools/verify-batch-table.mjs B09` → `PASS BATCH-TABLE B09`，exit 0。另报 `SKIP T6 无 fill.json`，5 行待填。 |
| 读者 | `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1318`，exit 0。 |
| 归属 | `node tools/export-contract.mjs --out D:/tmp/b09-second-r10/contract.json --seqs 522-526` → `SNAPSHOT modules=284 seq=71/5 missing=0 state=1`。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → 末行 `status:"PASS_PACKAGE_CHECKS_ONLY",files:102,G:536,nonG:572,zip_compared:true`，exit 0。 |
| 迁移与候选 | `Get-FileHash` 对 r9 清单副本，`017_similarity.sql`、`018_dpy.sql`、`019_rescan_origin.sql`、`020_misc_search.sql` 均 `SAME=True`。候选 87 文件按 SHA 与字节复核 `DRIFT []`。 |

本轮输出均在 `D:/tmp/b09-second-r10/`。全量的词法守卫虽然输出绿，对照能证明现候选绕开检查，见 N23。
## §6 阻断

1. **N19 · 真正的待办清零未恢复检索。** `ArtistPanel.vue:112–130` 的初值是 `search:null`，`:193–220` 监听的三项都会经列表投影读 `search.hits`，会话却在 `:226–239` 的 created 才装配。Vue 2.7.16 在 created 前建立 watcher（本地 `vue.runtime.common.dev.js:5311–5329,5634–5636`）。`lifecycle.mjs` 初次挂载报 `popoverRow`、`entries.length`、`exceptionOrder` 三个 getter 的 `Cannot read properties of null (reading 'hits')`。清零实有 `mode:"exception",openSubjects:[],visible:[]`，无新 GET，违反 D002 原件 :9–14。仅在独立探针给 watcher 初始化读面提供空命中值作对照，`B09_PROBE_EARLY_READ=1 node D:/tmp/b09-second-r10/scenarios.mjs` 得 `exit 0,before:1,after:2,mode:"search",hits:[2]`。该对照验证根因，未改候选。
2. **N22 · 入口全表与代码不符。** `report-b09-remediation-r18.md:21–22,100–101`。原表 #8 的旧行号不对应滚动方法，并漏掉非空异常集合的相邻定位，原表 #9 把真正的单／批勾选 POST、确认后的刷新统一写作「不发请求」。§1 有全部代码链；`requests.mjs` 实报 `POST /api/artists/1/selection`，早期读面对照触发真相邻定位 `focused:[1,2],searchCalls:0`，与滚动请求为空是两个入口事实。按派单表码一致性判一项阻断。
3. **N23 · 等价拼写使 Web 出网守卫失去覆盖。** `artist-search.js:20–22,87,117` 以 `globalThis['fetch']` 作为默认出口，整改报告 :86 明载是因为点号写法触发守卫才改。既有 `egress-whitelist.test.js:69,83–107` 约束每个 fetch 的同源字面量。当前执行该文件是 3/3；仅在 `D:/tmp/b09-second-r10/guard-control/` 改回同属性的点号写法，运行同名测试为 2/3，唯一失败指出 `artist-search.js 的 fetch 只允许以 '/api/…' 相对路径字面量发起`，实得 1 对 0。两个当前请求路径本身同源，阻断在于请求接线退出了既有守卫的可见范围。
4. **N24 · 勾选写失败会重跑上一次识别。** `ArtistPanel.vue:328–342` 选择写失败进入 `artist-search.js:192–194` 的 report，写入 `:199–203` 用于决定重试的同一 error。即使上次识别已成功，留下的 form 仍为 identify。实跑 `node D:/tmp/b09-second-r10/requests.mjs`，显式识别成功并关候选，真实勾选 POST 返回 503、显示「勾选未保存」，随后侧栏真实投影变空时错误态提供重试（`PanelList.vue:42–50`）。点击发起第二个 `POST /api/identify`，再次显示候选，选择 POST 仍只有一次。取证使用受控响应。选择失败在移出检索时仍需要自己的反馈，保留这个旧耦合并将其做成会话公开行为，未满足共灭及重试语义。
## §7 观察

- 审核资产无再次写入证据。两棵目录递归取 mtime，跳过依赖 junction。r8 最新文件 `headless.mjs` 为 `2026-11-23T20:41:04.2447618Z`／`24D523B55356966C…`，最新目录 `20:44:06.1912290Z`，均同 r9 记录。历史覆盖仍存在。r9 最新文件 `unit-integration-retry.tap.txt` 为 `2026-11-23T21:24:32.2303911Z`，早于 r9 报告末写 `21:25:17.5130478Z`。r9 原清单 SHA `9acb36c885426b20722fb78ad87aaf59c2d00fd2fffa676e64628580c26a01f2` 未变。r10 全部执行资产新建在 r10 目录。
- B09 `fill.json` 仍待回填，T6 跳过、5 行待填，B09 批次表末行绿。
- 整改报告 §七将 `525-*.test.js` 写成 7 件，现实际为 8 件，新增一件 session 测试。B09 定向与 B03 宽度按 §5 的实跑口径。
- `state` 是公开的会话渲染接口，当前消费者以读方式使用，探针 `Object.isFrozen(state)=false`。序号、形态和挂载标志仍封闭。

**不具备 B09 批次第一段收口条件。** 二十项通过为 N01—N18、N20、N21。N19 为尚未闭合的真实入口，N22—N24 为三个独立阻断。N14 的初始无外连反例、N19 的 watcher 根因和 N24 的非检索错误边界分别记证，根因不重复计票。

B09_BUILD_REVIEW_SECOND: PASS 20 / FAIL 4
