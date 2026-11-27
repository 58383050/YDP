# B09 施工二审全量 r9

## §0 对象与指纹

- 审核对象为当前 B09 seq 522—526、N01—N17 与侧栏消费面。r19 和整改 r16／r17 作定位索引。规则以原件为准，行为取本轮实测。
- 独立候选位于 `D:/tmp/b09-second-r9/snapshot/`。`python -B D:/tmp/b09-second-r9/inspect.py` 实报 `CANDIDATE 86 9814 9acb36c885426b20722fb78ad87aaf59c2d00fd2fffa676e64628580c26a01f2`，`DRIFT []`。清单 86 件、9814 B。
- 关键件：`ArtistPanel.vue` 15808 B／`a5b7a3a2a7ed861c…`，`panel-model.js` 4683 B／`9ed2a4654897cfd6…`，`artist-search.js` 4522 B／`5d9205e9f57525a1…`，`PanelHeader.vue` 5759 B／`6690ea1e7c974506…`。
- r8 清单原 SHA `80c6a2476420d7e6ddd613778618ff423968c394d91ba6d6bc74d29cd7e1180e` 仍匹配。按清单比，82 件有 75 同、7 变化、0 缺；另补入 4 件。r8 副本的代码和探针已污染，本轮仅用其未变更的哈希账及时间戳作为历史证据。O1 结论见 §4。
## §1 N01—N17 逐条

`node D:/tmp/b09-second-r9/scenarios.mjs` 使用候选组件的完整 script、真实 Vue 2 调度、store、PanelHeader 提交及画师交接事件。模拟 App 的条件挂载，替换浏览器 DOM 与 HTTP 响应。异常清零由真实待办订阅和组件 watcher 驱动。输出 `scenarios.txt`。下表用例均为本轮实际运行。

| 项 | 判定与证据 |
|---|---|
| N01 | **闭合。** `522-single-source-catalog.test.js` 两条通过。唯一目录 `src/shared/misc-search-sources.json:1–5`，JS 投影的消费方为 `sources.js:5–9`、`result-model.js:15,59–69`；两件与 r8 原清单字节一致。 |
| N02 | **既有侧栏文件授权闭合。** 原授权 `D:/tmp/b09r9fix.md:20`；本次 `task-b09-fx16.md:29` 明列 ArtistPanel 和 panel-model，r17 `task-b09-fx17.md:29` 只准改 ArtistPanel。独立按 SHA 核对：侧栏目录只有这两个文件相对 r8 变动，PanelHeader 等不变。测试的一处跨范围 import 见 O2。 |
| N03 | **闭合。** `scenarios.mjs` 实报 `emptyState:"ready",artists:4,visible:0,error:""`。`ArtistPanel.vue:167–173`、`PanelList.vue:42–50`、`EmptyState.vue:6–19,47–51` 接正常无匹配时的「清空搜索」。原件 G530:4651–4655。 |
| N04 | **闭合。** 实测旧查看 `viewing:1`、普通重开 `Y:888` → `focusId:null,focused:[3]`；随后 `Y:777` 只聚焦 Y 来源的 #2，同号 P 来源 #4 从未定位。恢复调用 `artist-search.js:134–135` 未传旧查看 ID。 |
| N05 | **闭合。** `advance.js:29,84` 总是返回数组，`MiscSearchPage.vue:225` 直接消费，无 `touchedImageIds ?? []`。本轮 `526-misc-search-restore-advance.test.js` 三条通过，真实续跑、同批接管也绿。 |
| N06 | **原双击与重挂反例闭合。** 同一 Vue flush 的 `seen:[1,2],focusId:2,focused:[2]`，五次挂载 `oldSubscribersCalled:0`。实际订阅、退订为 `ArtistPanel.vue:239,259`，发布为 `artist-focus.js:14–17`。已挂载点击的后续异常退出另见 N19。 |
| N07 | **闭合。** `open-artist.js:9` 唯一设置缺省词，`artist-focus.js:14–17` 原样交付，`artist-search.js:146` 做文本整理。实测同一 flush 后仍应用 `Y:777`，重挂时没有旧目标。 |
| N08 | **闭合。** #2 先成功，#1 晚成功、晚失败各实跑一次，均 `focusId:2,hits:[2],error:"",busy:false`；守卫 `artist-search.js:57,74–89`。 |
| N09 | **原切未登记及普通 UID 重试反例闭合。** 已开面板切 `Y:006`，失败后按该词重试，实出相同 GET 两次，末态 `focusId:null,hits:[],error:""`。URL 形似名称导致的重试串形另见 N18。 |
| N10 | **闭合。** 旧 Y:111 在清空、提交 Y:888 后才到，仍 `busy:true,hits:null,error:""` 至新请求结束；空闲清空后重开没有额外请求，`focusId:null,hits:null`。本轮 `525-artist-search-ownership.test.js` 同时盖旧错误不回写。 |
| N11 | **闭合。** 关闭态打开未登记画师，实出一条 `GET /api/artist-panel?q=Y%3A999`。挂载恢复避开已交付请求，`artist-search.js:129–132,144–146`。 |
| N12 | **闭合。** URL 晚成功／晚失败各一次，后发 Y:888 未回时均 `identify:null,error:"",busy:true`。序号仅 `artist-search.js:15–17` 产生，URL 响应与忙态 `:38–53` 和名称 `:74–89` 共用。 |
| N13 | **显式识别重试原反例闭合。** 受控不可达的合法 URL 首次、重试均 `POST /api/identify`，相同请求体，错误 `识别失败（upstream_unreachable）`。不合法的 `https://` 首次、重试均 `GET /api/artist-panel?q=https%3A%2F%2F`。 |
| N14 | **指定三条初始路径闭合。** 未提交的完整 URL 重开侧栏、真实待办清零、作为未登记画师名称交接，实报各一次 `GET /api/artist-panel?q=https%3A%2F%2Fexample.invalid%2Fartist`；显式提交与重试保持 POST，见 N13。扩展反例为本地 GET 失败后点「重试」及已开点击后的清零，分别见 N18／N19。 |
| N15 | **闭合。** `rg -n 'trim\(|applySearch\(' src/web/artist-panel src/web/misc-search` 实报见下。独立等价试验 `terms.mjs`，提交、重开、交接三入口各跑名称、UID、空白、URL。仓外副本补第二次 trim，`CURRENT=0 MUTANT=0 ROWS=12 SAME=True`。 |
| N16 | **分派与投影拆分闭合。** `artist-search.js:6–21` 承载唯一形态分派，`panel-model.js:10–99` 只给命中、列表过滤排序、可见行及相邻定位。`ArtistPanel.vue:269–293` 只做输入处理与调用，无第二套形态判断。检索没有反向 import。移走检索不会移除列表、选择及浮层，移走列表投影不会移除形态判定及请求归属，检索失去供给的 UID/可见行数据。实际宿主内部耦合另判 N20。 |
| N17 | **两组件委托闭合。** `rg -n 'identifyByUrl\(|\.applySearch\(' src -g '!artist-search.js'` 无输出，exit 1。`node D:/tmp/b09-second-r9/edges.mjs` 得 `imports:10,bindings:25,unused:[]`，七个当前委托有模板、生命周期、模式切换或实际检索消费者。被测试绑入而无实际调用的模块级 `identifyByUrl` 另判 N21。 |

**N15 调用边界。** `ArtistPanel.vue:271` 整理显式提交；`artist-search.js:135,146` 分别整理恢复与交接，另一个 `SourceButtons.vue:88` 处理平台字母。生产 `applySearch` 调用是 `artist-search.js:20`（提交已整理）、`:126`（固定空串）、`:135`（恢复）、`:146`（交接）。定义 :56 直接接收词；`:140` 重试取上次的 `appliedTerm`。独立重跑分别执行 `node D:/tmp/b09-second-r9/terms.mjs` 与同命令设置 `B09_SEARCH_VARIANT=./second-trim.mjs`，两份 stdout 的 SHA 相同。

**N17 委托消费者。** `ArtistPanel.vue:274/277/280/283/286/289/292` 各自落在提交 :271、异常进入 :319、点击订阅 :239、`artist-search.js:81` 的滚动调度、模板 :53、挂载 :250／异常退出 :334、模板 :54。无残留未使用的 import。原公开方法只在模块内实现及测试绑定处另有同名引用。
## §2 结构与五项

### 五 seq 可运行证据

原件锚点在 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`。下列用例均在本轮 B09 158 条内，详情见 `D:/tmp/b09-second-r9/b09.tap.txt`。

| seq | 原件与实际落点 |
|---|---|
| 522 | G543:4805–4816。库外目录按每图枚举、内容指纹，目录名不作身份，见 `enumerate.js:41–61`。定向验证默认来源未接入、无外连、三站可注入、顺序与标签同源。 |
| 523 | G544:4821–4829。`search-image.js:47–80` 顺序执行，`verify.js:8–35` 要求成功查询及可核实原创/作者证据。实跑原创即停、转载继续、冲突不冒充、异常留痕。线上三站供方仍为未接入状态。 |
| 524 | G545:4833–4842。`group-results.js:7–29`、`result-model.js:18–129` 的来源限定组键、逐图三站证据、原链接、候选与冲突均有用例。真实 HTTP 逐图缩略、Web 分组和候选可见、冻结样式值守卫均在本轮通过。 |
| 525 | G546:4846–4856。服务端稳定身份查找 `view.js:13–64`，三态动作 `view-artist.js:7–50`，实际交接 `open-artist.js:6–17`。同名不合并、按点击 ID 定位或提示不可见、未登记进入现有单画师核实，均有运行证据；正式确认添加归 `@B03 seq 505`。当前入口交错问题见 N18、N19。 |
| 526 | G547:4860–4869。SQLite 代际、恢复范围与关闭写回约束见 `repository.js:132–159,178–227`。实跑混合 open 只恢复未决、同批接管不重放、续跑只返回恢复范围及本次触及行、关批后晚回拒写。 |

### 模块化四子条与体积

1. **接口依赖 FAIL（N20）。** 服务端组合根 `main.js:44,253` → `wiring/misc-search.js:5–12,24–46` → 领域函数工厂，HTTP 边 `http/routes.js:27,113` 消费公开路由。Web 由 App → 页面、侧栏 → 组件事件及功能函数，素材路径无反向 import。侧栏对 shell 的公开读取与 setter 契约见 `store.js:101–139`、`ledger/legacy-remediation-plan.md:71,169–175`。新增 `artist-search.js` 的实际调用却接收整个组件实例，并读写由组件声明的内部状态，绕过接口边界。
2. **单一职责 PASS（职责划分）。** 原分派与列表投影已经拆开，详见下表的输出及实际消费。独立的跨模块字段访问按上项 FAIL。拆分后的组件在输入、异常模式切换、候选关闭等 UI 接线处仍清理检索状态，见 `ArtistPanel.vue:264–271,301–304,317–323`。
3. **组合优先 PASS。** 对 B09 server/Web、侧栏和 wiring 执行 `rg -n '\bextends\b'`，零命中（exit 1）。`createAdvance` 的查源、哈希、落库和计数由组合根注入；侧栏动作以事件送达。
4. **状态纪律 PASS。** `contract.json` 的唯一登记 `artist-focus.js:4` 与实际 Set :7 一致。写者为订阅 :9–11 及其退订，组件 :239,259 消费；读者为发布 :14–17，生产发布方 `open-artist.js:16`。实测旧订阅调用数 0。检索序号、挂载标志等在组件实例初始 data（`ArtistPanel.vue:112–124`），无新增模块级可变状态；跨模块字段访问归 N20。
5. **体积 PASS。** `SCANNED 728 CODE_COUNT 0 MAX 19992`。组件从 r8 的 19955 降至 15808 B，余 4192 B，迁出模块 4522 B。差异为检索方法迁出和删除两条委托。

### 共灭问答

| 模块 | 移走该问题后失效的输出及实际消费者 |
|---|---|
| `enumerate.js:21,41`、`image-bytes.js:14,31` | 移走库外输入识别，wiring 的枚举快照及现时哈希同时失效。移走逐图文件寻址，wiring 和 advance 的同源路径解析、真实缩略读取同时失效。 |
| `sources.js:5–23`、`shared/misc-search-sources.js:4–14` | 移走搜图来源目录，wiring/search-image 的默认来源及 view 的平台映射失效；共享 JSON 的目录、ID 与标签投影一起失效（服务端 sources、Web result-model）。 |
| `verify.js:26`、`search-image.js:47–80` | 移走单站原创核实，判级的唯一调用方 search-image 失效。移走单图顺序编排，逐站状态、停止与结论一起失效，生产由 wiring 给 advance。 |
| `advance-plan.js:13,18`、`advance.js:13–84` | 移走推进计划，待办顺序及可再查／失效决定一起失效，消费者 advance、repository。移走推进执行，wiring 失去逐图请求、执行写回及触及行回执。生产执行由 wiring 装配并单一调用。 |
| `restore-plan.js:13–21`、`repository.js:39–227` | 移走未决恢复规则，仓库只保留写入与读出能力，逐图资格与用例里的集合资格同时失效。移走 SQLite 杂图状态，wiring 的批次发现、代际、逐图 CRUD、计数与关闭结果一起失效。 |
| `group-results.js:25–32`、`view.js:13–64` | 移走结果分组，view 的组与各未决区失去分类。移走结果读模型，wiring 的四区、逐图证据、绑定三态同时失效。 |
| `wiring/misc-search.js:24–103`、`routes.js:4–58` | 移走杂图域装配，main／组合路由失去建批、发现、推进、结果、缩略、关闭能力。移走 HTTP 映射，同批所有路由处理器失去对外调用。 |
| `misc-search-api.js:14–56`、`page-restore.js:4–6`、`batch-close.js:4–12` | 移走同源传输，页面的建批/发现/推进/读/关及 MiscThumb 的地址构造一起消失。移走恢复发现，页面失去可恢复批次选择。移走关闭刷新，页面失去由服务端去向决定的一次回读。 |
| `result-model.js:87–134`、`misc-search-labels.js:4–73`、`view-artist.js:44–50` | 移走页面结果投影，页面的分区、图行与计数失效。移走文案目录，投影、动作及页面失去状态、原因、行动文案。移走查看画师动作映射，result-model 的三态目标和提示同时失效。 |
| `open-artist.js:6–17`、`artist-focus.js:9–17`、`artist-search.js:6–147` | 移走结果到侧栏的交接，页面失去打开、预填及发布的整项操作。移走定位事件，发布、订阅与退订同时失效。移走检索，ArtistPanel 的形态判定、请求归属、恢复、重试与命中反馈一起失效；无独立的列表投影业务留在该模块。实际 host 耦合见 N20，公开面见 N21。 |
| `MiscSearchPage.vue:85–258` 与展示子件 | 移走杂图页，App 的批次控制、已核实／未决呈现和交接入口一起消失。移走 `MiscGroupPanel` 的组展示，组展开、动作、选择随之消失；移走 `MiscPendingZone`／`MiscUndecidedZone`，各自组区和区域动作失效。两者及分组消费 `MiscImageRow` 的图片简行。移走 `MiscImageDetail`，页面失去逐站候选证据与详情动作；移走 `MiscThumb`，简行及详情失去真实缩略与错误占位；移走 `MiscCandidateList`，详情失去逐候选链接和冲突证据。 |
| `ArtistPanel.vue:9–63,269–293`、`panel-model.js:10–99` | 移走侧栏宿主，App 失去头部、列表、筛选、浮层和子件交互。移走列表投影，侧栏失去 UID 命中、命中集合、排序、分组、异常集合／相邻定位及浮层行；形态和异步归属仍归 artist-search，见 N16。 |
| 侧栏展示与选择子件 | `PanelHeader` 的输入/显隐/事件、`PanelList` 的列表/滚动/可见定位分别为宿主所用。移走 `panel-selection.js` 的选择职责，列表的范围计算与宿主的选择提交一起失效。移走 `ArtistRow`、`EmptyState`、`FastScroll`、`SearchCandidates`，PanelList 分别失去行、空态动作、滚动交互、确认区。移走 `ExceptionFilterBar`／`OtherSourcesPopover`，宿主失去对应区域。行和浮层分别消费 `RowStatus`、`SourceButtons` 的账号信息；App 消费 `SourceManagerModal` 管理入口。 |

### 五项最高要求

| 判据 | 结论 |
|---|---|
| 1 功能完整 | **FAIL。** 五 seq 均有证据。草稿的本地失败被重试为主页识别（N18），异常自动清零漏复查（N19）。 |
| 2 模块化 | **FAIL。** 单向 import、共灭、组合、状态登记、体积均已测。当前跨模块直接读写侧栏内部字段违反接口子条（N20）。 |
| 3 禁止补丁套补丁 | **PASS。** 020 唯一杂图迁移，017—019 无字节变更；冲突真值、推进及检索序号各有一个权威落点。B09 无第二套注册。 |
| 4 禁止给不存在的东西加判定 | **FAIL。** N15／N17 的原反例清除。检索实现仍有无实际外部调用的导出及测试委托（N21）。 |
| 5 修改空间 | **FAIL。** 逐站状态、三站目录、关闭去向各有来源。检索分派修改仍要求了解宿主内部字段（N20），而只保存文本重试会丢失实际请求形态（N18）。挂载判重又影响异常恢复（N19）。 |
## §3 阻断

1. **N18 · 本地检索失败后重试串到主页识别。** `artist-search.js:56–62,83–86,129–146` 的恢复和交接进入本地 GET，但失败只留下 `appliedTerm`、`focusId` 和错误。手动「重试」进入 `:139–141`，同一词被 `:19–21` 重新判形态，完整 URL 文本转成识别 POST。界面 `ArtistPanel.vue:40–54`、`PanelList.vue:42–50` 在这组真实空结果中提供重试。命令 `node D:/tmp/b09-second-r9/scenarios.mjs` 的 `REGRESSION post-draft GET -> retry` 初始 `GET /api/artist-panel?q=https%3A%2F%2Fexample.invalid%2Fartist` 返回 503，`emptyState:"error",error:"检索失败，请重试"`。点重试却发 `POST /api/identify`（同一草稿 URL），末态出现受控的 `identify.status:"candidate"`。另跑 `node D:/tmp/b09-second-r9/retry-from-draft.mjs`，重开／清零／名称交接三条都输出 `route:["GET","POST"],retry:"/api/identify",candidate:"candidate"`。本地动作与明确提交链接需要保持各自的重试语义。
2. **N19 · 已挂载画师点击的判重标记阻止异常清零恢复。** `artist-search.js:144–146` 每次点击都置 `searchIntentHandled=true`，而挂载后置位不再由本次挂载消费。异常真正清零经 `ArtistPanel.vue:222–228,331–335` 又走带挂载判重的 `restoreSearch`，命中 `artist-search.js:129–132` 的早退。原件 `R275-GRILL-D002_用户裁决.json:9–14` 要求恢复词并立即应用普通名称搜索。上述命令的 `REGRESSION open click -> exception zero`：侧栏先打开，再点击 #2、`Y:777` 已得到 `hits:[2],handled:true`；进入异常筛选后由待办订阅清零，实出 `mode:"search",requests:[],hits:null,handled:false`，普通检索没有执行。N11 要求的开栏单发仍成立，两者触发时点不同。
3. **N20 · 检索模块直接读写 Vue 宿主内部字段。** `ArtistPanel.vue:112–124,138–139,240,273–293` 给七个委托传完整 `this`。模块在 `artist-search.js:15–16,23–53,56–89,93–121,129–146` 直接访问组件的 `hits`、`searchSeq`、`focusId`、`ui.panelSearch` 等字段。实际 `node D:/tmp/b09-second-r9/edges.mjs` 枚举 13 个字段／计算属性，5 个方法。测试 binder 也要复制宿主字段与调用约定（`525-search-bind.js:5–26` 及其消费者）。接口实质由组件私有表示决定，违反最高要求 2 的接口依赖子条。无反向 import 与这项字段耦合分别判定。
4. **N21 · 模块级识别公开面无真实外部调用。** `artist-search.js:23` 仍导出 `identifyByUrl`。生产真正调用只有模块自身 :20。仓外 `rg -n 'identifyByUrl' src tests` 复核外部只见 `525-search-bind.js:18` 建立未消费的测试委托，`vm.identifyByUrl` 和外部调用均零。仅在 `D:/tmp/b09-second-r9/no-unused-export/` 去掉该 export 与空绑，运行 `node --test --test-timeout=60000` 加 `rg --files tests/unit/web -g '525-*.test.js'` 的七个文件，实得 32/32、0 fail，原本组件的两个零调用委托已删。按最高要求 4 独立计一项。
## §4 观察

- **O1 历史污染仍在，无再次写入证据。** 只读递归取 `D:/tmp/b09-second-r8-independent` 的 mtime（跳过 node_modules junction）。`headless.mjs` 为 `2026-11-23T20:41:04.2447618Z / 24D523B55356966C…`，旧组件为 `20:40:32.9177710Z / 18794606E6442EC2…`，panel-model 为 `20:34:59.2494100Z / 9ED2A4654897CFD6…`，artist-search 为 `20:40:31.6542674Z / 5D9205E9F57525A1…`。原清单为 `20:17:10.5453039Z / 80C6A2476420D7E6…`。文件最高 20:41:04Z，目录最高 20:44:06Z，均早于 r18 首次落盘的 20:46:06Z。已知覆盖值与 r18／r19 记录一致，历史 r8 副本仍不可用作代码基线。本轮目录创建时间 `2026-11-23T21:14:55.5306985Z`，独立 rig 创建于 `21:18:18.2661036Z`，所有新证据均在该目录。
- **O2 已补列改动面。** r17 报告「改动面」11 个实现/测试路径与 `inspect.py` 的 11 件差异/补列路径对齐，含五件 525 测试适配与一个新 binder。`tests/unit/web/artist-panel-model.test.js:6` 不在 r16 范围块，独立与 r7 存留副本比，唯一差异为既有 `asHttpUrl` import 迁址。r16 报告已列「待裁定」，r18 将它登记为范围观察，r17 补列的是事实记录。
- **O3 未处置，升为 N20。** 历史记录「12 字段＋3 方法」漏计 `searchIds` 及 `focusSingleHit`、`refresh`。本轮独立枚举为 13＋5，仍是隐式接收 Vue 实例。目录位置单列观察，`src/web/misc-search/artist-search.js` 的生产消费实际位于 B03 侧栏。
- **B09 回填待办。** `fill.json` 尚无，校验 `SKIP T6 无 fill.json`、`统计：（待填） 5`，末行仍 PASS。三站真实供方及正式添加边界见 §2。
- **既有测试消耗面。** `restore-plan.js:19` 的 `batchNeedsRestore` 仅 `526-restore-plan.test.js` 实际调用，生产使用同一逐图 `needsRestore`。本轮新无调用公开面独立见 N21。
## §5 gate

| Gate | 本轮命令与实际末行／计数 |
|---|---|
| B09 定向 | `rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'` ＋ `rg --files tests/unit/web -g '52[2-6]-*.test.js'`，展开 37 文件执行 `node --test --test-timeout=60000 @f`。`tests 158 / pass 158 / fail 0 / skipped 0`，末行 `duration_ms 3178.9449`，exit 0。 |
| B03 侧栏 | `rg --files tests/unit/web -g '*artist*.test.js' -g '*panel*.test.js' -g '525-*.test.js' -g '526-*.test.js' -g 'store.test.js'` → 同命令，16 文件，`tests 55 / pass 55 / fail 0 / skipped 0`，末行 `duration_ms 1679.9396`。按 r19 的宽通配（525-* 等）复跑 17 文件，含 `525-search-bind.js` 的加载项，`56/56/0/0`，末行 `duration_ms 981.0024`。两次 exit 0。 |
| 全量发现 | `node --test --test-timeout=60000`，`tests 1572 / pass 1571 / fail 0 / cancelled 0 / skipped 1 / todo 0`，末行 `duration_ms 37831.0072`，exit 0。跳过为候选端口无法构造的既有环境条件。日志 `full.tap.txt`。 |
| 单测＋集成口径 | `node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`，首跑 `1458/1456/1/1`，`tests/integration/preview/hd-fetch.test.js:285` 实得 `undefined`、预期 `D`。按同 timeout 单跑该文件 `15/15/0/0`，同范围复跑 `1458/1457/0/1`，末行 `duration_ms 35473.0757`，exit 0。差额 114 为裸发现额外纳入的快照用例。三份日志分别为 `unit-integration.tap.txt`、`preview-isolated.tap.txt`、`unit-integration-retry.tap.txt`，均在本轮目录。下载、抓取域未报失败。 |
| 单文件体积 | `python -B D:/tmp/b09-second-r9/inspect.py`，按 11 扩展名实报 `SCANNED 728 CODE_COUNT 0 MAX 19992 tests/e2e/waterfall/waterfall.spec.js`。该 spec 仅纳入体积扫描。 |
| 批次计划 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，exit 0。 |
| 排期 | `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0。 |
| 归属表 | `node tools/verify-batch-table.mjs B09` → `PASS BATCH-TABLE B09`，exit 0。T6 见观察。 |
| 读者 | `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1306`，exit 0。N21 针对的是公开函数边。 |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-second-r9/contract.json --seqs 522-526` → `SNAPSHOT modules=284 seq=71/5 missing=0 state=1`。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip`。末行 JSON `status:"PASS_PACKAGE_CHECKS_ONLY",files:102,G:536,nonG:572,zip_compared:true`，exit 0。 |
| 迁移与候选 | `Get-FileHash` 比 r7 副本，`017_similarity.sql`、`018_dpy.sql`、`019_rescan_origin.sql`、`020_misc_search.sql` 均 `SAME=True`。按清单复核 86 文件候选 `DRIFT []`。 |

**不具备 B09 批次第一段收口条件。** N01—N17 的指定原反例各计一项通过，扩展路径和结构的四条独立阻断见 §3。Gate、观察及同一阻断影响的多个判据分别取证，计数只取编号条目。

B09_BUILD_REVIEW_SECOND: PASS 17 / FAIL 4
