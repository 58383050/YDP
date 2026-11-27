LEGACY_BUILD_SECOND_REVIEW_FULL_R2: PASS/14

# 存量整改施工 · 二审全量 r2（终局闸）

日期：2026-11-17；时间均为Asia/Shanghai（UTC+08:00）。结论：**45/45 CLOSED，阻断0；14项独立观察仍挂账，均不阻断。** 本报告按当前字节重新审核，不以作者声明、一审PASS或二审增量PASS作施工证据。

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四个子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许方案 §3 登记在案的持有者，新逻辑优先纯函数）。**单文件上限 20 KB**，超限只能按功能边界拆分，禁止压缩/生成绕过/调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 0. 对象、证据方法与零代码范围

唯一判据`ledger/legacy-remediation-plan.md`实测 **101040 B / 869行 / SHA-256 d732ca55b3b96c2f9b93ace2644a7f68b429ba22b1733afbb569a157aa6296fa**，与派单及closeout现行指纹一致。读完方案、progress、closeout、原审计账；施工/整改报告只用于定位改动与历史观察。

没有使用`git diff HEAD`证明untracked源码未改。重新校验本工程审计冻结副本及其清单：

```text
D:/tmp/legacy-snapshot2.manifest
MANIFEST_SHA=1cf334d5a7709dea3ca6ec42acb520fb52e0d986861df3a5820001cddff46f7b
FILES=434 BAD=0
```

方法是按清单`^([\da-f]{64}) [* ](.+)$`逐文件重算SHA；这是本工程盘点快照，不是禁止读取的旧工程。对相同文件直接比字节；对共享施工文件用`git diff --no-index --ignore-space-at-eol -- D:/tmp/legacy-snapshot2/<path> <path>`逐hunk读，并对相关函数抽取后只归一CRLF/LF比较，不以mtime单独免责。

§A证据标记：

- **H0**：当前与已核清单的冻结文件逐字节相同。实测21件：`src/server/crawl/port-observer.js`、`src/web/artist-panel/ArtistPanel.vue`、`src/web/dashboard/{DashboardPage,TasksPage,TaskGroups,TaskHistory,PortMonitorPage}.vue`、`src/web/App.vue`、`src/web/dashboard/other-sources-state.js`、`src/web/review/{ReviewWorkbench,ReviewItem}.vue`、`tests/unit/web/exit-flow.test.js`、`src/server/attribution/confirm.js`、`src/server/platform/adapters/{danbooru,konachan}.js`、`src/server/platform/refresh.js`、`src/server/db.js`、`src/server/artist-panel/stream.js`、`src/web/shell/{scroll-visibility,error-report}.js`、`src/server/waterfall/snapshot.js`。
- **H1**：共享文件不能声称整件不变。`node D:/tmp/legacy-full-r2-compare.cjs`实测19个原函数归一行尾后相同：store的`getPanelUi/getTaskUi/setDashboardScroll`；ResultsPage的6个滚动方法；WaterfallPage的`applyView/consumeSeek/clearIntent/commit/loadMore/onBlacklistChanged/openCtx`；login的`createAccountLogin`；renamer的`createRenamer`；waterfall/repository的`matchLocalFile`。login/renamer主函数相同证明状态机/单槽没有随拆分改写。http.js的差异仅M4的错误payload，inflight增减体未动。
- **H2**：M4先于本批的变化单列：waterfall/routes已接收domain，domain承载工厂装配；repository在原命名匹配体之后增加预览读面；WaterfallPage增加预览/列数订阅，而本批P4只加只读DOM属性。domain/routes/repository的mtime分别为01:15:26、01:15:32、01:15:10，作为时点补证；关键调用与旧实现逐hunk核，不把整文件SHA不同自动算成本批变更。当前单一装配成立，不为匹配旧行号把它迁回去。P0的1.3-14和4-12还须扣除方案明许的P5搬迁/接线，不能把“零新增业务改动”误写成“相关文件一字没动”。
- **N/E**：本会话§C的node全量/e2e全量；**P2**：§A.4本会话独立探针；**AUTH**：§D.1的授权工厂实际调用验证。

开始时对src/tests/tools/ledger、项目入口文档、config、package两件及pre-commit逐文件留指纹，收尾重新读取：`CANDIDATE_RECHECK={compared:488,changes:[]}`。没有用运行过程中漂移的候选取绿。

五件重点spec本轮实际指纹如下；跑前及上述收尾重算完全相同：

| 文件（`tests/e2e/`下） | B | 跑前＝收尾 SHA-256 |
|---|---:|---|
| `waterfall/waterfall.spec.js` | 19992 | `200467d048172788b50b867932a9747e364336f3a526469af80a2df6bff9c13f` |
| `waterfall/paging.spec.js` | 18955 | `9d327ce9a4207a163184e2e128b4be16932a10334dd59091435481ad1cc8ca9b` |
| `dashboard/results-restart.spec.js` | 1784 | `c0dca617080aac8720a1e42c628905b57f8e9e2f7d61fca0e43d818114ff52bd` |
| `dashboard/results-artist-groups.spec.js` | 10529 | `d00b8294d86aa9527cc33fded6ae24e6b20a1f32443efbe707f8e641c803c32c` |
| `dashboard/results-source-filter.spec.js` | 7386 | `e380cc34fe587985393e54e938986f61bff70a3c5f14cf3eeb1f127314e7d015` |

fixture `proof.js`为`2686 B / 880ef12587bd817e47a0e71c64cb9160c6d7fe895e568426ee4c0c66c11eaf7d`；config为`2318 B / b8dc06f2e4db4be416f0ef4f55546be7eb0afcb46c8fe8d7605df2f890a025fa`，亦均无漂移。

## A. 45条逐条终态

方案§1.2的45行与progress内编号集合独立提取后对比：

```text
planRows=45 planUnique=45 progressUnique=45
missingFromProgress=[] extraInProgress=[]
```

档位计数：P0=16、P1=2、P2=2、P3=2、P4=3、P5=4、随P5的3-1=1、不改=15，总45。表中“登记”位置指向当前方案的权威表；不把它当代码运行结果。

| 编号 | 档 | 实现位置 | 证据／当前理由 | 终态 |
|---|---|---|---|---|
| 1.1-1 | P3/D | `src/web/shell/store.js:263`；`src/web/dashboard/ResultsPage.vue:264` | 7 setter有实际调用，17点映射见A.1；组件直写消失；E的搜索、来源、分页、分组与会话用例通过 | CLOSED |
| 1.1-2 | P0/B | `ArtistPanel.vue:121`、`store.js:101`；方案`:169` | H0/H1；panelMode/Sort/Search/Popover/Notice/viewing/scroll实读均在§2.3，写走原setter，未为登记改码 | CLOSED |
| 1.1-3 | P0/B | `src/web/dashboard/DashboardPage.vue:71`；方案`:164` | H0；getter本体只读下发，panel读契约存在，无第二状态源 | CLOSED |
| 1.1-4 | P0/B | `src/web/dashboard/TasksPage.vue:87`；方案`:184` | H0；selectedTaskId经setTaskSelection，task六键登记命中 | CLOSED |
| 1.1-5 | P0/B | `src/web/dashboard/TaskGroups.vue:98`；方案`:185` | H0；search/statusFilter读写成对，没有新公开面 | CLOSED |
| 1.1-6 | P0/B | `store.js:178`、`ResultsPage.vue:183`、`TasksPage.vue:215`、`DashboardPage.vue:158` | H0/H1；dashboardScroll四内页一本表，结果/任务滚动函数未改，方案`:178`点名 | CLOSED |
| 1.1-7 | P0/B | `PortMonitorPage.vue:64`、`src/web/App.vue:90`、`TaskHistory.vue:121` | H0；portExpanded/panelOpen/logsOpen/historyOtherOpen均有原setter；方案`:168/:176/:177/:189`；未新增isPanelOpen | CLOSED |
| 1.1-8 | P0/B | `src/web/dashboard/other-sources-state.js:27`、`:53` | H0；读otherOpen/mainSourceOpen，写setTaskOtherOpen/setTaskMainSourceOpen；progress/lastRound登记在方案`:187—188` | CLOSED |
| 1.2-9 | P1/C | `results-kpi.spec.js:43/:100/:168`；`_results-payload.js:119` | overview注入/队列替代3处写prop；E的431/435及441/450通过；A.3独立运行原断言块反例 | CLOSED |
| 1.2-10 | P4/D | `WaterfallPage.vue:10`；`paging.spec.js:11` | 五DOM属性均有读者，13点见A.2，paging无__vue__；E的118/119/121/122及多页定位通过 | CLOSED |
| 1.2-11 | P4/D | `WaterfallMasonry.vue:14`；`waterfall.spec.js:225` | data-resolution供逐卡比例；vm.items/resOf删除；`:270—282`仅保留公开$listeners，含M4合法open；E视觉用例通过 | CLOSED |
| 1.2-12 | P4/D | `restart-strict.spec.js:73`、`:76` | ready读DOM、严格态读既有类，不新增data-value、不读Vue内部；E的648/653真实重启用例通过 | CLOSED |
| 1.2-13 | P1/C | `waterfall.spec.js:255/:258`、`dashboard-shell.spec.js:186/:210`、`review-workbench-failure.spec.js:76/:81` | 六处ensureTheme先读aria再点击/poll，直写theme.dark消失；E及额外审核工作台5例通过 | CLOSED |
| 1.3-14 | P0/B′ | `src/server/attribution/undo.js:5/:35/:40`；方案`:431—432` | 解绑/绑回只随P5搬迁，旧review不再import binding；N的492真实撤销通过，登记只挂undo | CLOSED |
| 1.3-15 | P0/B′ | `src/server/attribution/confirm.js:8/:169`；方案`:433` | H0；writeBinding为导出函数，登记与实码同一消费边，N确认类用例通过 | CLOSED |
| 1.3-16 | P0/B | `src/server/waterfall/repository.js:7/:43`；方案`:434` | H1/H2；parseImageName导出/调用未改，预览增量不改变此命名边；E定位及N瀑布流读模型通过 | CLOSED |
| 1.3-17 | P0/B | `src/server/waterfall/domain.js:6—8/:15/:22/:23` | H2；方案`:86/:435—437/:442`、progress`:34`均指domain；routes`:22`只消费domain；B.1再核账实一致 | CLOSED |
| 1.3-18 | P0/B′ | `src/server/platform/adapters/danbooru.js:7`、`konachan.js:8`；方案`:438` | H0；toPostedAtMs/createMoebooruClient确为yandere导出面，无额外moebooru转发文件 | CLOSED |
| 2-1 | P5/E | `src/server/platform/authorization.js:5`；`src/server/main.js:148` | 四业务函数及isolation私有查询分界正确；qualify三调用全接；AUTH实跑及N/E启动链通过，D.1详述 | CLOSED |
| 2-2 | P5/E | `src/server/library/rename-undo.js:6/:21/:34`；`renamer.js:8` | 旧位置无定义/再导出，4处instanceof接新类；N的565/591回退、真实UNIQUE及终态用例通过 | CLOSED |
| 2-3 | P5/E | `src/server/attribution/undo.js:7`；`review.js:244/:256` | 撤销体移出，repairExecuted留review单一定义并注入，7测试import面不变；N的decisions-undo与repair-flow通过 | CLOSED |
| 2-4 | P5/E | `src/server/platform/accounts/browser.js:6/:13`；`login.js:17/:94` | 常量/launcher/fs同迁，login无常量副本，PROTOCOLS四用途保留；N的sessions登录/verifyStored/verifySession通过 | CLOSED |
| 2-5 | 不改/A | `src/server/crawl/port-observer.js:19/:116/:238/:279` | H0；纯计算已在query，view装配有实时repo/pool依赖，mapOutcome/errorSummary仍喂写路径；14184 B，无重复读模型 | CLOSED |
| 2-6 | P3/E | `src/web/dashboard/useResultsToasts.js:7/:16/:28`；`ResultsPage.vue:119` | toast状态、计时器及9方法均唯一归mixin，旧组件无重复定义；E的385—424/411离页清理通过；路径/钩子差异见O-02 | CLOSED |
| 2-7 | 不改/A | `src/web/artist-panel/ArtistPanel.vue:494/:497` | H0；离栏守卫仍依赖DOM/浮层与焦点；不为setTimeout另建文件，不改既有组合 | CLOSED |
| 2-8 | 不改/A | `src/web/dashboard/TasksPage.vue:172/:206/:248` | H0；detail仍为页面共享输入，滚动/比例交互保持，12798 B；不新增第二输入持有者 | CLOSED |
| 2-9 | 不改/A | `WaterfallPage.vue:201/:270/:287/:290/:296/:348/:352` | H1；七个所指函数均同冻结，唯一clearIntent仍7调用，items同源；P4只读属性不改变不拆理由 | CLOSED |
| 2-10 | 不改/A | `src/web/review/ReviewWorkbench.vue:118/:200/:236` | H0；verifyImport仍调用reload，字面量/api守卫通过；额外5例含导入round-trip通过，不造第二请求层 | CLOSED |
| 2-11 | 不改/A | `src/server/waterfall/routes.js:22`；`domain.js:12` | H2；M4已形成域装配唯一处，本批没有再次拆出services；当前4186 B。不沿用“routes兼装配”的过时位置描述，归W-08观察 | CLOSED |
| 2-12 | 不改/A | `src/web/review/ReviewItem.vue:162/:192/:213/:233/:249` | H0；五表单字段同卡持有，四动作仍消费它们；18545 B，无复制props/emit状态 | CLOSED |
| 3-1 | 随P5/A′ | `src/server/library/rename-undo.js:6` | 与冻结UndoFailure类token一致，只移动现有extends Error；全树extends仍仅原两条，N回退错误类型证据通过 | CLOSED |
| 3-2 | 不改/A | `tests/unit/web/exit-flow.test.js:51` | H0；同文件局部FakeEventSource计数子类未改，N退出流测试通过，不是新增产品继承 | CLOSED |
| 4-1 | P2/C | `src/server/platform/http-get.js:23—42`；方案S-01 | cap=候选8+4=12、命中续期、删最早并close；P2真实本地CONNECT探针得到13键、0复用1次/1重建2次 | CLOSED |
| 4-2 | 不改/A | `src/server/platform/accounts/login.js:95/:128/:225` | H1；flows仍供getFlow查询并保留失败理由，人工触发增长；没有无调用方的淘汰/id改写 | CLOSED |
| 4-3 | 不改/A | `login.js:96/:123/:197/:218`；方案S-03 | H1；平台在途set/delete成对，容量受平台集合约束，N同平台去重通过 | CLOSED |
| 4-4 | P0/B | `src/server/platform/refresh.js:42/:149/:173`；方案S-04 | H0；单轮闭包、drain/catch置空保留，只有登记变化；N刷新族通过 | CLOSED |
| 4-5 | P0/B | `src/server/library/renamer.js:77/:179/:185/:333/:341`；方案S-05 | H1；单槽保留/清空不变，pending()确为5测试文件15断言，无HTTP端点读者；N失败终态/移除通过 | CLOSED |
| 4-6 | P2/C | `src/server/library/path-config.js:8/:30—41`；方案S-06/S-07 | pauses增删成对，单一record截200；P2实跑500条留r50—r249，副本隔离、不再paused | CLOSED |
| 4-7 | 不改/A | `src/server/http.js:92/:95/:139/:143`；方案S-08 | H2；只变M4错误payload，finally inflight必减及退出读面不变；N生命周期排空通过 | CLOSED |
| 4-8 | 不改/A | `src/server/db.js:23/:28/:39`；方案S-09 | H0；finally恢复原d，嵌套不错误归零，WeakMap键为db实例；N事务用例通过 | CLOSED |
| 4-9 | 不改/A | `src/server/artist-panel/stream.js:20/:29/:30`；方案S-10 | H0；订阅加、close删成对，单事件流实例持有，无新集合 | CLOSED |
| 4-10 | 不改/A | `src/web/shell/scroll-visibility.js:10/:89—95`；方案S-11 | H0；unbind取消raf并delete，容器替换时不误取消本次显隐；无新回退 | CLOSED |
| 4-11 | 不改/A | `src/web/shell/error-report.js:7/:28/:31`；方案S-12 | H0；工厂buffer、installed门、pagehide flush未改；N错误上报用例通过 | CLOSED |
| 4-12 | P0/B | `src/server/main.js:50/:102/:110/:148/:204/:272`；方案S-13 | 原组合根槽及新增authorization有登记，实例化早于惰性回调执行；平台client缓存key来自注册来源，无新增空值旁路 | CLOSED |
| 4-13 | P0/B′ | `src/server/waterfall/snapshot.js:14/:17/:18/:58`；方案S-14 | H0；documents上限8、nextId单调；前端只持viewId关联身份，不复制服务端快照 | CLOSED |

表中简写文件的共同前缀：Vue为`src/web/`相应域，spec为`tests/e2e/`相应域，store为`src/web/shell/store.js`。各行均按当前实际函数/调用核过，不用旧位置列的行号代替当前证据。

### A.1 1.1-1：17写点逐点覆盖与旧写法反证

| 方案旧写点 | 当前调用／实现 |
|---|---|
| 317 q | ResultsPage`:264` → store`:263` setResultsQuery |
| 318 page | 并入`:264`同一query调用，显式page=1 |
| 322 q清空 | ResultsPage`:268` → setResultsQuery |
| 323 page | 并入`:268`，显式page=1 |
| 329 allSources=false | ResultsPage`:273` → store`:273` toggleResultsSource |
| 330 sources=[key] | 同`:273`入口 |
| 336 sources=list | 同`:273`入口 |
| 338 allSources=true | 同`:273`入口空集分支 |
| 339 sources=null | 同`:273`入口空集分支 |
| 342 page=1 | ResultsPage`:274` → store`:269` setResultsPage |
| 346 allSources=true | ResultsPage`:278` → store`:288` selectAllResultsSources |
| 347 sources=null | 同`:278`入口 |
| 348 page=1 | ResultsPage`:279` → setResultsPage |
| 358 page=page | ResultsPage`:289` → setResultsPage |
| 360 expanded.splice | ResultsPage`:291` → store`:293` resetResultsExpanded |
| 369 expanded push/splice | ResultsPage`:297` → store`:297` toggleResultsArtist |
| 373 otherOpen反转 | ResultsPage`:301` → store`:304` toggleResultsOther |

`rg`查ResultsPage的`this.ui.<key>=`及其push/splice为0；`setResultsSources/setResultsExpanded/setResultsOtherOpen`旧/无调用方导出不存在。七个新setter全部有上述真实调用者；query/page没有再放typeof、整数校验、缺参默认或非法回退。读侧六键与方案§2.3一致，panel/task消费面及其getter保持原字节；跨段dashboardScroll没有复制。

### A.2 1.2-10：13读取点逐点覆盖

| #／旧点 | 当前paging.spec.js位置／读取面 |
|---|---|
| 1／36 | `:67` DOM卡身份去重，single映射为空页键 |
| 2／161 | `:194` waitForFunction(readVersion,参数) |
| 3／166 | `:197` pendingIdle |
| 4／167—171 | `:198—199` readView保留version/viewId/page/items |
| 5／200 | `:227` readVersion |
| 6／204 | `:229` pendingIdle |
| 7／244 | `:268` readVersion |
| 8／250—254 | `:273—275` 显式投影version/strict/items三键 |
| 9／261—265 | `:282—283` version/strict/page/items四键 |
| 10／310 | `:328` readVersion |
| 11／314 | `:332` DOM错误元素count0 |
| 12／315—319 | `:333—334` readView保留viewId |
| 13／339—342 | `:354/:359/:366` 两页签readView保留viewId |

readView/readPaged/readVersion/pendingIdle是可序列化的浏览器回调，选择器经参数下发，不捕获Node闭包。version/page显式Number，viewId保持字符串；根节点五只读属性都有消费者，pending只编码0/1。三/四键精确toEqual没有整体展开多带viewId，跨文档的viewId主断言没有丢；加载更多200、45/46张断言仍在。paging/restart-strict无__vue__；waterfall仅保留两处$listeners，KPI仅保留vm.$el取DOM，未借此回读私有data。

### A.3 1.2-9：原义务、实现偏差与鉴别力

实际施工经过授权测试整改，使用“首闪回调内40ms派发＋结构断言”，不是逐字执行方案旧90ms/assign2间隔脚本。它仍经原overview队列及visibilitychange，完整overview对象由`_results-payload.js:119—128`生成；原三处vm.kpis写入为0。首屏之后才设置队列，文本/class由同一浏览器performance时钟记录。未改产品150ms常量及首timer逻辑。

当前断言为：派发距on≥30ms、assign2时flash=true、点亮上升沿仅1次、120≤off−on<200、off−assign2<140、最终值正确、单卡不牵连。旧90ms/δ≥80是测试驱动的实施办法；其恢复“不重启”鉴别力的目的由新增尾段上界独立承接，不能将技术办法不同直接等同产品规则缺漏。

本审命令`node D:/tmp/legacy-full-r2-assertions.cjs`直接读取当前spec157—180行断言，在内存执行数字轨迹，不修改产品或spec，也不冒充源码变异测试。19:17:49—19:17:50实际输出，退出0：

```text
correct: ACCEPT d=40 a2=70 win=150 tail=80
immediate: REJECT d=0 a2=5 win=150 tail=145 第二次派发须晚于首闪 30ms 以上（δ 下界，挡「立刻派发」）
restart: REJECT d=40 a2=70 win=220 tail=150 窗口时长不得被拉长
restart-small-delta: REJECT d=40 a2=45 win=195 tail=150 窗口不得被重新锚定到第二次赋值（不得重启）
short20: REJECT d=40 a2=10 win=20 tail=10 窗口不得被截短
short60: REJECT d=40 a2=45 win=60 tail=15 窗口不得被截短
short119: REJECT d=40 a2=70 win=119 tail=49 窗口不得被截短
```

所以“立刻派发／重启窗口／截短窗口”三类均有实际拒绝证据，195ms重启的假绿区也由尾段上界拒绝。120/200与140是测量判据，不声称逐毫秒精确验证150；119ms边界的观察仍保留。配置4 worker是本单明许的运行形态，当前KPI整件SHA仍为`894c614bd871087aec9dcf3c3cf1ba1baf0d962e267ca877cf2ed91b8f42a468`，没有因改并发改断言阈值。没有retries/skip/soft/slow/only开关，不以硬等补长产品上界。

### A.4 P2独立运行证据

命令`node D:/tmp/legacy-full-r2-p2.mjs`，19:15:20.9317137—19:15:21.3644109，退出0。脚本使用当前httpGet及13个仅监听本机的CONNECT响应桩，填满12键、命中0续期、插入13、再访0/1/最新键；未替换生产缓存实现，未新增缓存读公开面。随后调用当前createPathConfig压入250次pause及250次resume，检查200条上界、首末项、空暂停集及返回副本隔离。实际输出：

```text
P2_LRU={"capacity":12,"keys":13,"renewedFirst":1,"evictedSecond":2,"latest":1,"connections":[1,2,1,1,1,1,1,1,1,1,1,1,1]}
P2_HISTORY={"pushed":500,"length":200,"first":{"action":"resume","reason":"r50"},"last":{"action":"resume","reason":"r249"},"paused":false,"copyIsolated":true}
EXITCODE=0
```

临时脚本保留在获准TEMP中，命令现在可复跑；不称它为仓内专用自动回归测试。`close?.()`实码位于http-get`:42`，不是destroy；当前proxy没有生产线路，+4选择及S-01/S-06/S-07登记均命中。

## B. R1／R2当前字节复核

### B.1 R1：账实一致，CLOSED

当前方案`:86`改法列直接写domain.js；`:435—437`三条权威登记、`:442`漂移说明、progress`:34`均一致。代码domain`:6/:7/:8`分别import createGates/createPriorityResolver/createUiPrefs，`:15/:23/:22`实例化；目标均为导出函数（gates`:9`、priority`:13`、ui-prefs`:4`）。routes`:22`消费`{domain,reveal}`，不再是三工厂调用方。

方案和closeout的routes字样只用于审计时点/修订史，不是现行登记值；未发现仍把routes作为1.3-17登记值的条目。没有通过迁回代码修文档，R1本轮重新闭合。

### B.2 R2：本轮gate实跑通过，CLOSED

不使用增量r5或历史连续绿轮替代本轮结果。§C本轮node0 fail、原命令227 passed/0 failed、退出0且自然退出，已满足终局出口。没有EPERM或人工停服；五件spec及fixture/config与跑前相同。

## C. 本会话gate实际输出与时间窗

先跑node全量，结束后跑227例e2e；后续额外主题spec也独占。没有两个Playwright或两个node --test重叠。时间窗与末行均取本审日志。

### C.1 node --test

命令`node --test`，19:11:31.7841089—19:11:58.4056024，自然退出0：

```text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 26489.4387
EXITCODE=0
END: 2026-11-17T19:11:58.4056024+08:00
```

refresh/sessions历史偶发本轮均未红，未用单文件复跑覆盖全量红态。

### C.2 全量e2e

```powershell
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard
```

19:12:08.5832521—19:13:51.6327325；未加workers/output/retries/过滤参数；仅子shell清代理环境并设NO_PROXY为本机。实际输出：

```text
Running 227 tests using 4 workers
  227 passed (1.7m)
EXITCODE=0
END: 2026-11-17T19:13:51.6327325+08:00
```

成功ok=227、唯一id=227、1—227无缺重、x=0、not ok=0、failed=0；runner自然退出，**没有停任何进程**，停服pid/停前统计不适用。本轮webServer pid48788（日志首部），未执行Stop-Process。

额外覆盖P1第三件主题spec：`npx.cmd playwright test tests/e2e/review-workbench-failure.spec.js`，19:17:00.2936113—19:17:10.0282711，自然退出0：

```text
Running 5 tests using 1 worker
  5 passed (8.1s)
EXITCODE=0
```

其中`:71`“493/514 明暗成对”确为ok。1 worker是单文件调度结果，没有CLI覆盖配置；不把这5例混进227的计数。后跑会重写.last-run.json，因此终局227证据以该轮独立日志及时间窗为准。

### C.3 单文件体积

19:14:30.8400938执行`Get-ChildItem src,tests -Recurse -File`，按钩子`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`筛选并统计Length>20000：

```text
SCANNED=428
CODE_COUNT=0
```

pinyin-table.json/tag-cn.json为登记数据表，不纳入代码扩展名；没有上调阈值。当前waterfall.spec.js19992 B、paging18955 B，仍在上限内。

### C.4 四校验器（逐个执行）

| 命令 | START→END | 实际末行 | 退出码 |
|---|---|---|---:|
| `node tools/verify-batch-plan.mjs` | 19:14:29.4272674→19:14:29.5722213 | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | 19:14:29.5732443→19:14:29.6950611 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `node tools/verify-batch-table.mjs B05` | 19:14:29.6976581→19:14:29.8259914 | `PASS BATCH-TABLE B05` | 0 |
| `node tools/verify-readers.mjs` | 19:14:29.8289885→19:14:30.7723692 | `PASS ZERO-READER keys=971` | 0 |

原始日志均在TEMP：`legacy-full-r2-node.txt`（SHA `a6790b20ea3d95751d8f13cbe2cbc7014d1be39e30a3b23b5187a7cdd2dfdbb7`）、`legacy-full-r2-e2e.txt`（`daac8ba661d5bdffc2a3275e9e88cd108cc0c8b7f47d5461cc8ac9cf78e5afaf`）、`legacy-full-r2-validators.txt`、`legacy-full-r2-review-theme.txt`（`c6d9301d85d3a36a6cd91cafb6e3fbbe450594b808687bd0eb6d3aba089a2108`）。

## D. 结构性复核

### D.1 依赖接口不依赖实现：通过

undo.js仅import errors的导出错误构造、ownership公开restoreOwnershipSnapshot、binding公开writeBinding/unbindAccount；requireItem/repairExecuted/changed/operator及repo经createUndo注入，不import review.js。confirm.js同样依赖binding/ownership导出面，不读对方内部字段。waterfall/repository经library/naming导出parseImageName、注入gates.releaseSet/libraryRepo.listFiles读事实；domain仅装配五个导出工厂，返回repository/view，不另存领域副本。grep对应export全部命中，未见消费方深引用未导出实现。

P5调用反证：main已不定义activePixivAccountUids/pixivAuthorization/qualifyPixivPorts/onArtistAccountBound；qualify三调用为main`:125/:285`和authorization`:42`。repairExecuted仅review`:183`定义，`:248`注入undo，review返回`:256`委托唯一实现。renamer无UndoFailure定义/再导出，仅`:8`import，四处instanceof在`:146/:183/:217/:307`；browser唯一持有CHROME_CANDIDATES，login仅导入launcher。七件测试的review import路径与冻结面相同，无兼容再导出。

独立命令`node D:/tmp/legacy-full-r2-authorization.mjs`（19:17:49—19:17:50，退出0）通过当前createAuthorization的注入接口验证授权身份、隔离身份、八口核验及P/D补捞，实际输出：

```text
AUTHORIZATION={"authorization":"auth-P","isolation":"auth-P","qualifiedPorts":8,"targets":[["D","target-D"],["P","target-P","auth-P"]],"completed":2}
AUTH_EXITCODE=0
```

回退函数、launcher、授权私有查询、qualify与pixivAuthorization的迁前/迁后token比对相同；onArtistAccountBound仅依赖名注入替换及局部records→found避名，undo仅OPERATOR改注入operator并采用同值对象简写，逐体核无控制流删改，不将它们谎称字节相同。N中的撤销/回退/会话用例及上述工厂调用补足运行证据。

### D.2 单一职责：通过

| 新文件 | 一句话职责 | 实测B |
|---|---|---:|
| `platform/authorization.js` | Pixiv授权身份与其绑定补捞流程的编排 | 2984 |
| `library/rename-undo.js` | 统一搬移失败的回退及错误信号 | 2022 |
| `attribution/undo.js` | 审核决定的撤销写入体 | 3920 |
| `platform/accounts/browser.js` | 受控浏览器启动与生命周期适配 | 1584 |
| `web/dashboard/useResultsToasts.js` | 成果提示的状态、动作与实例生命周期 | 3996 |

原位置不再同时定义已迁业务体，函数注入的接线没有变成行为覆写。没有新增port-views/import-flow/leave-timer/ReviewActions等旁路。

### D.3 组合优先：通过

`rg -n 'extends' src tests`只命中`rename-undo.js:6`和`tests/unit/web/exit-flow.test.js:51`。前者的类与冻结原UndoFailure token一致，后者整件H0；没有新增extends。toast以静态mixin组合，实例计时器未由子类继承。

### D.4 状态纪律：通过

方案§2.1 S-01—S-14逐项核到：proxyAgents、flows、inflightByPlatform、round、pendingRename、pauses、gateHistory、inflight、depth、clients、BOUND、buffer/installed、组合根槽、nextId/documents。各持有者及生命周期见A各行。authorization槽main`:50`先声明、`:148`一次赋值，随后startup/portObserver/listen调用；repo/onBound经惰性包装取值，没有新增“未赋值可继续”分支。

四个P5新文件无模块级可写状态；CHROME_CANDIDATES只作输入find，无修改写者。toast的Set/数组/timers属于每个组件实例，唯一清理事件在mixin`:24`，原组件自有钩子只退订crawl/visibility，不重复清toast。store/panel-stream沿用登记豁免，P2新增的容量事实已登记。未发现本批新增未登记持有者。

### D.5 第5项单一表示与修改空间：通过

17写点收进7 setter；滚动表只有store一本；repairExecuted、UndoFailure、CHROME_CANDIDATES及授权SELECT各一份；P2历史只经record截断，LRU只经agentFor维护。DOM属性只投影原事实、不反向驱动产品、不另持状态。等待门保留spy完整参数断言，前者等到事件、后者核内容，不是重复业务实现；artist-groups旧count行是移动而非复制。

配置中的历史样本数字、旧文档引用及KPI时序解释属于观察O-01/O-06/O-07，不被机读、不另建验收比例或第二计数源；不将“9轮7绿”当当前gate及格线。每次gate仍要求实际0 failed。

## E. 历史观察账（三选一；不丢来源编号）

“已消解”指观察所指缺口/疑义已有当前证据或不构成缺陷，不代表回写历史报告；“仍挂账”不等于豁免当轮红态。本节不要求重新实验所有历史观察，但给出当前归属与依据。计划终局的13个独立观察为W-01/02/03/08、N-03、R2-O1/2/3、r4-O1/2/4/5/6；下表另外保留已消解的旧编号，防止来源丢失。方案r4-O3并W-08，R3-O1是r4-O1别名。

### E.1 当前14项独立观察及不阻断理由

| 本报告编号 | 现象／证据 | 为何不阻断 |
|---|---|---|
| O-01 | 方案`:10—11`/progress`:3`仍有旧状态/指纹；部分旧位置及阶段体积、报告措辞、closeout闸后修订链索引未全同步 | 当前判据101040及closeout唯一现行指纹已实测，45行按实际符号定位，不拿旧指纹认证新字节；记录层尾账不改变执行规则 |
| O-02 | toast实际在dashboard根目录，清理由created注册hook事件，异于方案子目录/选项钩子 | 当前唯一mixin、9方法、timers实例级及清理均有效；组件beforeDestroy不消费toast，顺序不同未造成重复清理或功能缺漏 |
| O-03 | refresh.test.js历史并发偶发 | 实现与测试未因本批改变；本轮N实际0 fail，历史风险保留，未来当轮红仍照红处理 |
| O-04 | P2无仓内专用自动回归用例 | 本轮P2命令及实际输出完整，满足允许的证据形态；TEMP探针不冒充永久回归覆盖 |
| O-05 | KPI采样带宽与119ms边缘精度，不能穷尽所有坏实现 | 实际断言拒绝三类指定反例，测量区间明确；没有放宽产品150ms或删除核心断言，不新增逐毫秒精度义务 |
| O-06 | config历史9/7等数字及KPI“7 worker”历史注释需辨时点 | 数字为既有样本解释，不是实时累计状态或验收比例；当前执行4与实际227/0明确 |
| O-07 | config`:18—19`把“窗口约150ms”写成trace直读，旧失败日志只列点亮时间 | 本轮不依赖该推断认证窗口；依据是未改产品逻辑、当前断言及实际运行 |
| O-08 | HANDOFF`:13`仍将EPERM唯一归因为并发 | 当前ACL修复证据及独占通过已明确，旧因果叙述不可作排障定论；状态页非产品执行/本闸判据 |
| O-09 | 历史停webServer轮次缺停止时刻/命令及全机独占封存 | 历史成功记录可读但生命周期证据折扣保留；本闸是自然退出0，不依赖该例外 |
| O-10 | r7历史全量8.6—14.1m，原因未由时间戳/负载采样完整证明 | 保留历史耗时，不能仅凭时长判功能错；本轮1.7m且无重试，未改性能阈值 |
| O-11 | sessions.test.js:105历史awaiting/verifying窗口偶发 | 本轮N实际通过；源码不在本轮差异，不宣称历史抖动已修，也不豁免未来红态 |
| O-12 | source-filter`:21`依赖openResults helper内部count20屏障 | 屏障真实由载荷派生；当前不缺等待，不要求为形式统一重复poll |
| O-13 | 方案“不拆必有两份”的理由表述过于绝对 | 本审依据具体共享状态/生命周期与现有分层，不把该句变成禁止函数注入的新规则 |
| O-14 | auto fixture覆写既有截图和test-results产物 | 本单授权gate必然发生；未手工编辑/提交，不据运行产物变更判产品代码夹带 |

### E.2 方案观察逐条状态

| 来源编号（方案终局r4） | 三选一 | 依据／仍挂归属 |
|---|---|---|
| O-01 | 已消解 | §2.3三段键集及A/P0实码一致 |
| O-02 | 已消解 | 错误census删除，当前快照434/0独立核；剩余时点归W-08 |
| O-03 | 已消解 | flows理由按HTTP查询/人工触发，A4-2实读 |
| O-04 | 已消解 | +4选择及无proxy线路登记，P2实测LRU |
| O-05 | 已消解 | 不建leave-timer，ArtistPanel H0 |
| O-06 | 已消解 | rename-undo命名与无再导出，D.1 |
| O-07 | 已消解 | 存量extends随迁，D.3 |
| O-08 | 已消解 | 三条工厂边逐条登记，B.1 |
| O-09 | 已消解 | restart-strict用既有选中类，无data-value |
| O-10 | 已消解 | 13点及契约索引存在，A.2 |
| O-11 | 已消解 | 4-12=B、4-13=B′，45行单档 |
| O-12 | 已消解 | 17点/7导出实码覆盖，A.1 |
| O-13 | 已消解 | clearIntent仍7调用，A2-9 |
| O-14 | 已消解 | 9toast方法归mixin，A2-6 |
| O-15 | 已消解 | dashboard-shell全路径及本轮用例通过 |
| W-01 | 已消解 | toast与setter最终形态完成，不残留先拆依赖缺口 |
| W-02 | 已消解 | P0/随案状态/A不双计，45集合一致 |
| W-03 | 已消解 | 最终实测体积替代阶段估计，C.3 |
| W-04 | 已消解 | 六处主题先读后点，E及额外5例通过 |
| W-05 | 已消解 | readView数字类型与精确键集，A.2 |
| W-06 | 已消解 | 不据api旧头注集中化重构；A2-10 H0及既有守卫通过 |
| W-07 | 已消解 | review`:9`头注归undo、旧binding import删除 |
| W-08（含r4-O3） | 仍挂账 | 登记domain已修；剩余旧行号/“无open”等时点表述归O-01，当前合法open未删 |
| N-01 | 已消解 | S-13登记authorization槽与接线，D.4 |
| N-02 | 已消解 | 当前方案承载新增登记、progress只索引，未改旧方案原件 |
| N-03 | 仍挂账 | 理由绝对化，O-13 |
| N-04 | 已消解 | db finally恢复d，A4-8 |
| R2-O1 | 已消解 | readPaged只在明确选择lenient后消费，不为未消费初态加分支 |
| R2-O2 | 已消解 | 浏览器回调经显式参数取选择器，A.2 |
| R2-O3 | 已消解 | setter原函数和调用明确，无需摘要复制实现 |
| r4-O1／R3-O1 | 已消解 | 授权测试整改为页面首闪40ms驱动，A.3；当前4 worker实跑通过 |
| r4-O2 | 仍挂账 | 旧90ms余量措辞非当前实现，O-01 |
| r4-O3 | 仍挂账 | 与W-08合并，O-01，不另计独立项 |
| r4-O4 | 仍挂账 | 新下界/上升沿已加强，测量覆盖边界仍记O-05 |
| r4-O5 | 已消解 | 同浏览器时钟trace及回传已实现，A.3 |
| r4-O6 | 仍挂账 | DRAFT/旧摘要引用尾账，O-01 |

### E.3 施工一审各轮观察逐条状态

实际原报告编号数为r1=5、r2=10、r3=6、r4=5、r5=6，不按派单简写“各轮6条”虚造编号。

| 来源编号 | 三选一 | 依据／仍挂归属 |
|---|---|---|
| 一审r1 O-1 | 已消解 | 曾应升R1；现B.1账实一致 |
| 一审r1 O-2 | 仍挂账 | 实际路径/钩子顺序偏差，O-02 |
| 一审r1 O-3 | 仍挂账 | refresh偶发，O-03 |
| 一审r1 O-4 | 已消解 | restart两处请求读已poll，分页载荷另有results-paging覆盖；E通过 |
| 一审r1 O-5 | 仍挂账 | 当前P2独立证据已补，仓内专测仍无，O-04 |
| 一审r2 O-1 | 已消解 | §1.2改法列与§3.3均已domain，B.1 |
| 一审r2 O-2 | 仍挂账 | 原指纹摘要未全同步，O-01 |
| 一审r2 O-3 | 已消解 | 已定位零等待均修，当前E227/0 |
| 一审r2 O-4 | 仍挂账 | 119ms采样边界，O-05 |
| 一审r2 O-5 | 仍挂账 | 稳定措辞已改；历史样本/trace推断仍为O-06/O-07 |
| 一审r2 O-6 | 已消解 | 后发授权明确读取4 worker；本轮未放宽阈值 |
| 一审r2 O-7 | 仍挂账 | HANDOFF旧并发归因仍在，O-08 |
| 一审r2 O-8 | 已消解 | 当前plan已明确审计时点/权威指针；不追认旧报告为实码证据 |
| 一审r2 O-9 | 仍挂账 | 运行产物覆写，O-14 |
| 一审r2 O-10 | 仍挂账 | KPI历史7 worker注释，O-06 |
| 一审r3 O-1 | 已消解 | 三spawn、restart及来源等待已落，E通过 |
| 一审r3 O-2 | 仍挂账 | 旧摘要指纹，O-01 |
| 一审r3 O-3 | 仍挂账 | 闸后文本修订链索引须由主控收口登记，O-01；本审明确审当前SHA |
| 一审r3 O-4 | 已消解 | 同行改法列明确审计时点，不存在当前登记值冲突 |
| 一审r3 O-5 | 仍挂账 | 历史停服退出码口径局限O-09；本闸自然退出0 |
| 一审r3 O-6 | 仍挂账 | 产物覆写，O-14 |
| 一审r4 O-1 | 仍挂账 | sessions偶发，O-11 |
| 一审r4 O-2 | 仍挂账 | 历史手工停服证据，O-09 |
| 一审r4 O-3 | 仍挂账 | 原“三处/四行”表述差异，O-01，不影响当前逐点表 |
| 一审r4 O-4 | 已消解 | poll长度守写入、toEqual核完整参数，不是重复规则 |
| 一审r4 O-5 | 已消解 | 默认expect=5000，与显式值同义，不强制复制常量 |
| 一审r5 O-1 | 仍挂账 | helper内隐式载荷屏障，O-12 |
| 一审r5 O-2 | 仍挂账 | 历史停止命令/时间缺封存，O-09 |
| 一审r5 O-3 | 仍挂账 | 历史耗时归因未独证，O-10 |
| 一审r5 O-4 | 已消解 | stderr已合入主txt，未缺运行错误信息，不要求事后造.err.txt |
| 一审r5 O-5 | 已消解 | 默认超时同义，非功能/结构缺陷 |
| 一审r5 O-6 | 已消解 | 6例各重复10次=60，覆盖无缺漏 |

### E.4 本二审各轮观察逐条状态

| 来源编号 | 三选一 | 依据／仍挂归属 |
|---|---|---|
| 二审全量r1 O-1 | 已消解 | 当轮升R1，B.1当前闭合 |
| 二审全量r1 O-2 | 仍挂账 | toast路径/事件钩子顺序，O-02 |
| 二审全量r1 O-3 | 仍挂账 | refresh历史偶发，O-03 |
| 二审全量r1 O-4 | 已消解 | 请求零等待已改，当前data-page实为载荷data.page；纠正旧报告“会话页码驱动”的描述 |
| 二审全量r1 O-5 | 仍挂账 | 命令证据已补足而无仓内专测，O-04 |
| 二审增量r2 O-1 | 已消解 | spawn/restart等待缺口已修，当前E通过 |
| 二审增量r2 O-2 | 仍挂账 | config历史数字维护，O-06 |
| 二审增量r2 O-3 | 仍挂账 | plan/progress旧指纹，O-01 |
| 二审增量r2 O-4 | 仍挂账 | 150ms的trace直读/推断边界，O-07 |
| 二审增量r3 O-1 | 仍挂账 | source-filter helper屏障，O-12 |
| 二审增量r3 O-2 | 仍挂账 | 历史停服/独占强度限度，O-09 |
| 二审增量r3 O-3 | 仍挂账 | 历史耗时，O-10 |
| 二审增量r3 O-4 | 已消解 | 合并stderr已保留完整错误，不存在功能证据缺项 |
| 二审增量r3 O-5 | 仍挂账 | sessions历史窗口，O-11 |
| 二审增量r4 O-1 | 已消解 | locked目录已不存在；r5及本轮原输出路径运行成功 |
| 二审增量r5 | 已消解 | 原报告观察0项；R2本轮又独立通过，不自增O编号 |

增量r3 §J5中O-1—O-6是对“一审r5 O-1—O-6”的映射，不是另一套新增编号，状态已全部列入E.3。无任何历史观察升为本轮阻断；当前独立仍挂项按E.1去重为14，首行计数以此为准，不把同一现象的来源别名重复计数。

## 阻断项清单

**无。** R1、R2均CLOSED；没有OPEN条目。观察不得用于以后豁免当轮失败，当前PASS仅由本轮字节、逐条核查及实际gate支撑。

## 五项逐条表态与交付边界

1. **功能完整：满足本链施工终局闸。** 45编号齐全、档位未改，逐点迁移及实际运行证据齐；N1023/0/1、E227/0及额外主题5/0均本会话取得，不丢测试义务。
2. **模块化：满足。** 导出接口/注入依赖单向，五个新文件职责清楚，未新增extends；状态持有者有登记，CODE_COUNT=0。
3. **禁止补丁套补丁：满足。** 原位置已删已迁实现，无旧文件再导出、第二业务实现或后置迁回基线；各层依原职责接线。
4. **禁止给不存在的东西加判定、校验：满足。** 七setter及六DOM属性均有真实消费方，没有无用公开面/重复校验/伪回退；未为历史观察虚造新验收条件。
5. **必须留下良好的修改空间：满足。** 业务事实与状态各有唯一权威，搬迁不复制；观察中的记录层维护尾账单列，不伪装为运行状态或比例验收规则。

本审手工只新建本报告与获准TEMP中的取证脚本/日志/清单；测试按既有fixture刷新产物。未改源码、测试、配置、ledger、AGENTS、HANDOFF或hooks，未git add/commit/checkout/stash，未修改ACL，未停止任何进程。候选488件收尾SHA无漂移。

**本链可进入收口登记（主控执行）；本报告不替代账目回填与最高要求第 1 条第二段（终局勾选）。**
