# B09 施工二审全量 r11

## §0 对象与指纹

- 本轮核当前 seq 522—526、N01—N24。r21/r19/r20 用作查找入口，结论由当前代码和独立运行给出。
- `python -B D:/tmp/b09-second-r11/fingerprint.py` 实报 `CANDIDATE 88 10049 cc9b101746f6051cebf424ad0576b0914869dc00ce734bdc994ca11987260bbc`，候选共 88 件、清单 10049 B，活树 `DRIFT []`。
- r10 原 87 件中 84 同、3 变，另新增 `525-selection-message-visible.test.js`。三变为 ArtistPanel（16492 B，`64d51ccf…`）、artist-search（6610 B，`3b0d3cd0…`）、panel-selection（1641 B，`3a934e23…`，差异为注释）。侧栏两文件在 `D:/tmp/task-b09-fx19.md:25`、`task-b09-fx20.md:17` 单文件追加授权内。
- 本轮执行证据放 `D:/tmp/b09-second-r11/`，不改既有资产，mtime 核验列在 §6。
## §1 N19／N22／N23／N24

### N19 通过

`node D:/tmp/b09-second-r11/lifecycle.mjs` 用候选组件完整 script、安装的 Vue 2.7.16、真实 store 与待办订阅，记录全部 Vue 错误。初挂载 `errors:[]`，点 Y:777 后进入异常，待办从有到无，实得 `mode:"search",openSubjects:[],hits:[2],errors:[]`，点击与清零共两次 `GET /api/artist-panel?q=Y%3A777`。另一探针 `scenarios.mjs` 断言所有分支无 Vue 错误，清零前后请求 `1 → 2`，相邻定位 `focused:[1,2],searchCalls:0`。会话现由 `ArtistPanel.vue:112–132` 在 watcher 建立前装配，真实清零消费 `:229–236,329–333`。两次探针均 exit 0。

### N22 未闭合

`node artifacts/B09/build/entry-table-r19.mjs` 当前输出 21 个数据行，脚本与执行席副本 SHA-256 均为 `613d93468af8233d0c52927aee4dc975996d0b9e9ef0d331964078122126edf0`。下表将当前重生成结果与当前源码逐行比对。r20 增添展示组合使旧 ArtistPanel 行号整体加 4，这一版面漂移本身不计阻断。

| 表行 | 当前代码与判定 |
|---|---|
| 1–2 显式提交 | `ArtistPanel.vue:275–278` → `artist-search.js:151–155,87,117`，名称/UID GET，URL POST。 |
| 3–4 重试 | `ArtistPanel.vue:293–294` → `artist-search.js:196–200`，真检索错误复用形态，无检索错误走 refresh。 |
| 5–6 重开 | `ArtistPanel.vue:248–257,290–291` → `artist-search.js:164–170`，初次受判重，非空词走 GET。 |
| 7 异常清零 | `ArtistPanel.vue:229–236,329–333` → 非初次恢复，实跑复查并命中。 |
| 8–10 点击交接 | `open-artist.js:6–16` → `ArtistPanel.vue:246,280–281` → `artist-search.js:158–160`。本地 GET 以及挂载判重。 |
| 11 相邻定位 | `ArtistPanel.vue:236,420–424` → `panel-model.js:91–98` 和侧栏列表定位。表列不发请求，实跑一致。 |
| 12 滚动 | `ArtistPanel.vue:406–410` 变更头部并调用 `reanchor`，没有分页加载请求。 |
| 13–14 清空／取消 | `ArtistPanel.vue:286–288`、`artist-search.js:173–186` 复位并作废旧响应，无请求。 |
| 15–16 单／批勾选 | `ArtistPanel.vue:341–354` 转发 `writeSelection`，实际 POST 构造在 `panel-selection.js:21–29`。表写「是（直接）」并把路径来源指向调用处，未枚举实际传输。 |
| 17 确认后刷新 | `ArtistPanel.vue:300–302` 先通过会话关候选，再调用 App 注入的 refresh（`App.vue:28,84`）。表写「经会话」，但回读没有经过检索会话。 |
| 18 候选确认 POST | `SearchCandidates.vue:82–85` 构造 POST 路径。此行从实际 fetch 枚举。 |
| 19 浮层／异常进入 | 表只抽取 `ArtistPanel.vue:319–322` 的 enterException，未列 `:362–374,382–395` 的浮层打开、关闭和重定位；三者不发请求，但不属于 enterException。 |
| 20 候选收起 | `ArtistPanel.vue:283–284` → `artist-search.js:192–194` 清候选，无请求。 |
| 21 待办订阅读取 | `ArtistPanel.vue:250–251,309–315`，真实挂载／订阅，经 GET `/api/review/items?status=open`，与表路径一致。 |

脚本 :39–59 的函数定位与 :61–68 的直接 fetch 扫描确从源码取行。脚本 :69、:86–101 的间接路径、方法和远端行号是预设常量，:29 的浮层行只找异常入口。仅在 `D:/tmp/b09-second-r11/table-control/` 同时改动真实 GET 和勾选 POST 的相对 URL，再运行同一脚本，`CONTROL_EXIT=0 TABLE_SAME=True`。实际改动已核 `artist-search.js:87` 与 `panel-selection.js:25`，对照未发网络。表可重复生成，但不能据此认定七类调用及请求来源与当前代码一致。

### N23 通过

`artist-search.js:22` 接普通 fetch，调用 :87、:117 把同源 /api 字面量直接交给守卫可见的函数。实跑 `node --test tests/unit/platform/egress-whitelist.test.js` 为 3/3、exit 0。只在本轮仓外副本替换一个请求地址为保留域绝对 URL，运行该副本守卫为 2/3、exit 1，唯一报错指出 `artist-search.js 不得含绝对外部 URL`。无实际网络请求。

### N24 通过

`node D:/tmp/b09-second-r11/visibility.mjs` 用候选组件的真实方法和 PanelHeader 模板在内存渲染 VNode，写请求响应受控。单项勾选返回 503，真实多命中组合显示唯一状态行「命中 3 位，无法唯一定位；勾选未保存」，并回退 checkbox。失败识别加两项勾选 503 显示「识别失败（upstream_unreachable）；勾选未保存」，手动重试仍双 POST 至 identify。单事实无附加标点，单勾选失败只显示原文，后续成功清空提示并刷新一次，两探针 exit 0。另跑 `scenarios.mjs`，先前识别已成功且之后只发生选择失败，模拟可见列表变空后调用重试，仅刷新一次且识别 POST 总数仍为 1。

绑定只在 `ArtistPanel.vue:18,178–180`，显示位 `PanelHeader.vue:65`。非空 `selectionError` 只从 `ArtistPanel.vue:337–339` 的真实 `result.failed` 写入，其生产消费者是 :342–343、:352–353；失败列表只在 `panel-selection.js:25–35` 的请求非 OK 或抛错时增加。其余写入 :129、:273、:277 为空串，检索会话既不接收选择错误，也不发布选择文案。
## §2 N01—N18 逐条

默认探针 `node D:/tmp/b09-second-r11/scenarios.mjs` exit 0。它运行真实 Vue watcher、交接、输入、提交、清零、重试及生命周期，网络以受控响应替代。数据域和原先用例见定向实跑。各项复核如下。

| 项 | 本轮证据（均通过） |
|---|---|
| N01 | `522-single-source-catalog.test.js` 两条绿。目录顺序/标签仍唯一来自 `src/shared/misc-search-sources.json:1–5`，`sources.js:5–9`、`result-model.js:15,59–69` 消费。 |
| N02 | 88 件清单独立比 r10。侧栏只变 ArtistPanel 与 panel-selection，符合 `D:/tmp/task-b09-fx19.md:25`、`task-b09-fx20.md:17`。PanelHeader、panel-model 未变。 |
| N03 | 真正查询零命中，实得 `emptyState:"ready",artists:4,visible:0`；`EmptyState.vue:6–19,47–51` 仍显示清空操作。G530 原件 :4651–4655。 |
| N04 | 原查看 #1，重开 Y:888，实得 `focusId:null,focused:[3]`；Y:777 聚焦 Y 的 #2，P 同号 #4 未中。 |
| N05 | `advance.js:29,84` 的数组与 `MiscSearchPage.vue:225` 直接展开一致。运行 `526-misc-search-restore-advance.test.js` 及恢复、续跑集成用例全绿。 |
| N06 | 同一 flush 双击 `seen:[1,2],focused:[2]`，五次挂载后 `oldSubscribersCalled:0`（`ArtistPanel.vue:246,266`）。 |
| N07 | `open-artist.js:9` 唯一缺省，`artist-focus.js:14–17` 发布原对象。双击和重挂实测最后一次 `word:"Y:888",focusId:3`。 |
| N08 | #2 成功后 #1 晚成功/晚失败两次实跑均 `focusId:2,hits:[2],error:"",busy:false`。 |
| N09 | 已开切未登记 Y:006，初次与重试同一 GET，`focusId:null,hits:[],error:""`。 |
| N10 | 清空后替换 Y:888，旧 Y:111 晚回来仍忙，末态空闲清空重开无新请求且 hits/focusId 为 null。 |
| N11 | 关闭态点击 Y:999，实出一个 `GET /api/artist-panel?q=Y%3A999`。 |
| N12 | 旧 URL 晚成功、晚失败均不覆写新待决 Y:888，`identify:null,error:"",busy:true`；`artist-search.js:39–42,89–104,124–136` 同一所有权判定。 |
| N13 | 不可达的合法 URL 显式提交／重试双 POST；无效 `https://` 双 GET。对应 `artist-search.js:151–155,196–200`。 |
| N14 | 草稿重开、真实待办清零、未登记名称交接三路含完整 URL 词均只发 GET。显式 URL 识别不退化。 |
| N15 | `artist-search.js:146` 单一整理定义，:152、:160、:170 各入口调用一次；:196–200 重试沿原词。独立 `terms.mjs` 比仓外副本恢复第二次 trim，`CURRENT=0 MUTANT=0 ROWS=12 SAME=True`。 |
| N16 | `asHttpUrl` 只在 `artist-search.js:7–14,151–155` 判形态，`panel-model.js:10–99` 独立投影，侧栏 :275–295 委托。无反向 import。取舍及共灭见 §3。 |
| N17 | `rg -n 'identifyByUrl\(|\.applySearch\(' src/web` 零命中。原两个组件委托不再存在；当前关闭/输入/恢复/重试的消费者在 §1。 |
| N18 | 失败的本地动作重试仍是 GET。三原入口各得到双 `GET /api/artist-panel?q=https%3A%2F%2Fexample.invalid%2Fartist`；识别失败仍双 `POST /api/identify`，同 URL 体。 |

### N20／N21 复核

- N20 通过。`node D:/tmp/b09-second-r11/edges.mjs` 输出 `hostFields:0,hostMethods:0,wholeInstanceArgs:0,objectScroll:[7],mapScroll:[7]`。用对象和 Map 两种宿主实现相同命中及滚动，不改领域模块。实际注入 `ArtistPanel.vue:115–123`，初始状态在 data 暴露作读面。
- N21 通过。当前仅导出 `asHttpUrl,createSearchSession`。前者有真实外部测试调用 `artist-panel-model.test.js:24–25`，后者生产消费 `ArtistPanel.vue:115`。全仓 `identifyByUrl` 只见测试 :95 删除断言，测试 binder 无空转识别委托。r10 的会话 `report` 和组件的相应调用均已删除。
## §3 结构与五项

### seq 522—526

原件为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`。下列用例均在本轮定向实跑。

| seq | 本轮可运行证据 |
|---|---|
| 522 | G543:4805–4816。`enumerate.js:41–61` 只读枚举逐图，分开文件指纹和身份。`522-source-order.test.js` 验 Yande/IQDB/SauceNAO 顺序、注入机会、缺省未接入及零外连。 |
| 523 | G544:4821–4829。`search-image.js:47–80` 逐站取实际证据，`verify.js:8–35` 判原创及稳定身份后停。`523-stop-on-verified.test.js` 验转载继续、无证据与冲突不提前结束、异常叶分支留痕。线上供方仍为真实未接入状态。 |
| 524 | G545:4833–4842。`group-results.js:7–29` 与 `result-model.js:18–129`，分组的来源键、逐站轨迹、缩略字节、真实候选与冲突逐图展示。真 HTTP 读取和 Web 的冻结样式守卫实跑通过。 |
| 525 | G546:4846–4856。`view.js:13–64`、`view-artist.js:7–50`、`open-artist.js:6–17`，已核实稳定身份及未登记进入既有单画师核实，同名及争议不会擅自绑定。恢复和提示反例见 §1。确认添加仍依 `@B03 seq 505`。 |
| 526 | G547:4860–4869。`repository.js:132–159,178–227` 真实 SQLite 留未决证据、同批接管、恢复范围、关批拒旧代际写回。续跑只回读恢复范围与本会话新增，集成用例通过。 |

### 模块化四子条及 20 KB

1. **接口依赖 PASS。** 服务端从 `main.js:44,253` 到 `wiring/misc-search.js:5–12,24–46` 再到领域工厂，HTTP `http/routes.js:27,113` 读取公开入口。Web App 对页面及侧栏的消费通过 props/事件；`ArtistPanel.vue:115–123` 把宿主能力注入检索，实跑替换宿主见 N20。跨域 shell 状态通过 `store.js:101–139` 暴露读口及 setter。正向依赖无反向边或深路径。
2. **单一职责 PASS（产品模块）。** 选择写入、反馈和检索重试的实际边已分开。共灭按当前源码、签名及实际消费者判断，快照只作索引。入口表的记录矛盾独立归 N22。
3. **组合优先 PASS。** 对 B09 server/Web、侧栏及 wiring 执行 `rg -n '\bextends\b'` 零命中（exit 1）。检索及推进为装配后的函数调用，定位通过事件。
4. **状态纪律 PASS。** 快照唯一 B09 登记 `artist-focus.js:4`，Set :7 经 :9–11 订阅、退订，`ArtistPanel.vue:246,266` 为实际消费者。发布在 :14–17 遍历，其生产调用为 `open-artist.js:16`。序号及形态仍是 `artist-search.js:25–39` 的会话实例闭包，`selectionError` 只在组件实例内，新增模块级可变状态为零。
5. **20 KB PASS。** `SCANNED 737 CODE_COUNT 0 MAX 19992`。侧栏 16492 B，检索 6610 B。

### 共灭及消费者

| 模块 | 移走对应问题，哪些产出一起失效 |
|---|---|
| `enumerate.js:21,41`、`image-bytes.js:14,31` | 库外识别移除使 wiring 的目录快照、当前指纹同失效。逐图寻址移除使 wiring／advance 的路径及缩略读取同失效。 |
| `sources.js:5–23`、共享来源目录 | 移走站点目录，search-image／wiring 不再有默认站点，view 失去平台映射，Web result-model 失去同源标签与顺序。 |
| `verify.js:26`、`search-image.js:47–80` | 移走单站判级使 search-image 的核实输出消失。移走逐图查询使 wiring 装给 advance 的逐站结果、终止和结论同时消失。 |
| `advance-plan.js:13–22`、`advance.js:13–84` | 移走推进计划，advance／repository 都失去顺序和是否再查。移走推进执行，wiring 的查询、落库和触及回执全失效。 |
| `restore-plan.js:13–21`、`repository.js:39–227` | 移走未决恢复资格，生产逐图、测试集合恢复判定都失效。移走 SQLite 杂图状态，wiring 失去发现、读写、计数、代际及关闭结果。 |
| `group-results.js:25–32`、`view.js:13–64` | 移走分组后 view 失去组与未决分类。移走读模型后 wiring 失去分区、逐图证据及身份绑定动作。 |
| `wiring/misc-search.js:24–103`、`routes.js:4–58` | 移走批次装配使 main／组合路由失去整组服务；移走 HTTP 投影使组合路由失去对应映射。 |
| `misc-search-api.js:14–56`、`page-restore.js:4–6`、`batch-close.js:4–12` | 移走同源传输使页面及缩略失去请求及 URL；移走初次恢复或关闭后刷新使页面分别失去选批或按真实关闭结果回读。 |
| `result-model.js:87–134`、`misc-search-labels.js:4–73`、`view-artist.js:44–50` | 移走结果投影使页面的区、行、计数同失效；移走术语表使页面、动作和投影失去同源文案；移走身份动作使投影三态落点同失效。 |
| `open-artist.js:6–17`、`artist-focus.js:9–17` | 移走交接使页面失去预填、开启及发布；移走事件使交接发布及组件订阅／退订同失效。 |
| B09 页面与各展示件 | 移走 MiscSearchPage 使 App 失去批次控制、结果恢复及动作。组/待处理/未决区各自共灭，分别用 MiscImageRow。详情由页面消费，嵌入逐候选证据；行与详情共用 MiscThumb 的缩略及失败占位。 |
| `artist-search.js:19–202` | 移走检索，ArtistPanel 的形态、归属、查询、候选、重试、定位提示一起消失。选择失败反馈仍由组件选择入口驱动，已脱开检索 report。 |
| `ArtistPanel.vue`、`panel-model.js:10–99`、`panel-selection.js:6–35` | 移走宿主，App 失去头部、列表、筛选、浮层装配。移走列表投影，组件失去 UID/分组/排序/可见行/相邻定位。移走选择，PanelList 的范围及宿主的提交与回退一起失效。 |
| 侧栏展示件 | PanelHeader 的输入与显隐、PanelList 的列表与可见定位由宿主消费。PanelList 消费 ArtistRow、EmptyState、FastScroll、SearchCandidates 的行/空态/定位/确认。宿主消费 ExceptionFilterBar、OtherSourcesPopover。RowStatus 和 SourceButtons 服务行及浮层，来源管理模态由 App 消费，随各自 UI 问题一起消失。 |

### 五项最高要求

| 项 | 判定 |
|---|---|
| 1 功能完整 | **PASS（可执行实现）。** 五 seq 正反证齐，N19、N23、N24 的真实目标通过。派单另外要求入口表逐行一致，N22 独立阻断本轮验收。 |
| 2 模块化 | **PASS。** 四子条和 20 KB 见上。选择反馈移出检索会话，宿主接口拆分经实跑。 |
| 3 禁止补丁套补丁 | **PASS。** 020 唯一迁移，017—019/020 与 r10 同；请求回到守卫可见形态，变异能转红。同一会话只有一处提交形态判定、原有下一站停查与绑定没有第二条业务路径。 |
| 4 禁止给不存在的东西加判定 | **PASS。** 无原零调用识别委托及 report，选择失败、检索失败由实际响应产生，单事实和空态无需占位分派。 |
| 5 修改空间 | **产品 PASS，交付 FAIL（N22）。** 提示合并一处、检索与选择状态独立。入口脚本却将真实 URL 和部分调用事实另写一份，改端点后同一报告仍输出旧值。 |
## §4 gate

| Gate | 本轮命令与输出 |
|---|---|
| B09 定向 | `rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'` 加 `rg --files tests/unit/web -g '52[2-6]-*.test.js'`，39 文件传 `node --test --test-timeout=60000 @b`。168/168、0 fail、0 skip，末行 `duration_ms 3057.7074`，exit 0。 |
| B03 侧栏 | `rg --files tests/unit/web -g '*artist*.test.js' -g '*panel*.test.js' -g '525-*.test.js' -g '526-*.test.js' -g 'store.test.js'`，18 文件传同命令。65/65、0 fail、0 skip，末行 `duration_ms 2568.1358`，exit 0。 |
| 全量 Node | `node --test --test-timeout=60000` → `tests 1593 / pass 1592 / fail 0 / cancelled 0 / skipped 1`，末行 `duration_ms 40117.0336`，exit 0。跳过为无法构造候选端口，用例首次即绿，无下载域失败要单跑。 |
| 体积 | `python -B D:/tmp/b09-second-r11/fingerprint.py`，`SCANNED 737 CODE_COUNT 0 MAX 19992`，最大值仅量取既有规格文件体积。 |
| 计划 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，exit 0。 |
| 排期 | `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0。 |
| 批次表 | `node tools/verify-batch-table.mjs B09` → `PASS BATCH-TABLE B09`，exit 0，另报 `SKIP T6 无 fill.json`，5 行待填。 |
| 读者 | `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1321`，exit 0。 |
| 快照 | `node tools/export-contract.mjs --out D:/tmp/b09-second-r11/contract.json --seqs 522-526` → `SNAPSHOT modules=286 seq=71/5 missing=0 state=1`。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `status:"PASS_PACKAGE_CHECKS_ONLY",files:102,G:536,nonG:572,zip_compared:true`。 |
| 守卫 | `node --test tests/unit/platform/egress-whitelist.test.js` → 3/3、exit 0；仓外地址变异 → 2/3、exit 1，见 N23。 |
| 迁移／候选 | `Get-FileHash` 比 r10 的 017、018、019、020 四件分别 `SAME=True`；88 件活树最终指纹 `DRIFT []`。 |
## §5 阻断

- **N22 未闭合。** 21 行中单／批勾选把委托写成直接传输，确认后父级刷新误记为经检索会话，实际浮层入口未枚举。间接路径由 `entry-table-r19.mjs:69,86–101` 写死。仓外改变两个真实同源请求路径后表文本 SHA 逐字不变。按照派单逐行一致要求计一个阻断，完整行证见 §1。
## §6 观察

- **审核资产。** 递归比较五棵旧资产（跳过 junction）3,436 件的路径、尺寸与纳秒 mtime，开始／结束清单相同（`ASSETS_SAME=True SHA=E12BD0BBA28FBCF1E1FA10520EDF542FB0F5B3E7B0137C027DF5CDF6D0A5E096`）。r8 最新文件 2026-11-23 20:41:04.2447618Z，r9 为 21:24:32.2303911Z，r10 为 21:56:15.8265442Z 的 manifest（SHA 仍 `6f0de1ddd0b28672…`，末次指纹验证），fx19 为 22:16:44.7863517Z，fx20 为 22:44:19.0526258Z。未发现本轮再次写入。r8 的历史污染仍在。
- `D:/tmp/b09-fx19/snapshot` 是指向实际工作区的 junction，重跑会读 r20 字节。旧磁盘输出与 r19 报告的手动重试行有旧版本文案差异。本轮生成脚本和对照均以当前候选或本轮物理副本为准，未用 junction 当冻结版本。
- `verify-batch-table B09` 报 `SKIP T6 无 fill.json`、5 行待填，末行绿。
- `panel-selection.js:20` 的注释称回传提示文案，实际 :35 只回传 `ok,failed`，真实提示仍在组件 :338。记注释漂移，与可见性证据不混同。

**不具备 B09 批次第一段收口条件。** N01—N24 中二十三项通过，仅 N22 不通过。四校验器、定向及全量实跑均通过，观测项不计票。

B09_BUILD_REVIEW_SECOND: PASS 23 / FAIL 1
