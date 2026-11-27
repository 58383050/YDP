SECOND_REVIEW_FULL: FAIL/2

# B06 M3 施工终审 r5

派单越界检查：无

## 1. F01/F02 闭环复核

### F01 · 画师视图的提交归属 · FAIL

原样运行 `node D:/tmp/b06-m3/review-r4-probes.mjs <模式>` 中派单指定的七种模式。原 `artist-race` 在 :179 等待第二次锚点写入时超时、exit=1。本轮另存 `D:/tmp/b06-m3/review-r5-probes.mjs`，直接等待旧请求返回，按最终画面、文档、锚点判定。补充探针用真实 Vue watcher、页面方法、分页/刷新通道与服务器 handler，隔离夹具只控制响应次序。

| 模式 | 复跑结果 |
|---|---|
| r5 `artist-race` | `queries=["artistId=2","artistId=3"]`，迟到 2 后 `final.scope=3 final.artists=[3] persisted=["33"]`，新文档保持。 |
| r4 / r5 `refresh-race` | `refreshResult="superseded" final.scope=2 final.version=1 final.artists=[2] persisted=["11","22"]`，旧文档 version 2 应答被丢弃。 |
| r5 `refresh-pending` | 新 GET 还未提交且页面仍持旧 viewId 时，旧刷新 `superseded`，`persistedAfterOld=["11"]`。新请求提交后显示 `[2]` 并写锚点 22。 |
| r4 `backlog` | `openScheduled=45 scrollScheduled=3 cached=45 offPage45Restored=true`。 |
| r4 `purge-scroll` | `afterPurgeCached=0 scrollScheduled=3 scrollViewId=null cachedAfterScroll=[11,12,13] offPage45Restored=false`。 |
| r4 `artist` | GET 发送 `artistId=2`，实际出料 `artists=[2]`，首封面排程同 viewId 且 visible workId=22。 |

`src/web/waterfall/WaterfallPage.vue:153–157,240–249` 的首屏成功和切换报错，以及 `refresh-channel.js:29–55` 的刷新成功/失败现在按代次和文档归属。r4 两条原反例已关闭。以下同一视图数据流仍有两个实际侧路。

1. **旧分页结果混入新画师，跨层契约，seq 750。** `WaterfallPage.vue:39–42,163–182,295–297` 的「加载更多」与切换共用 `applyView`。直接消费方 `src/web/waterfall/page-navigation.js:24–49` 只核 version。服务器 `src/server/waterfall/snapshot.js:41–60` 在新文档从 version 1 起步，两件不同 viewId 可以同版本。`WaterfallPage.vue:277–293` 将旧页追加并写其文档 ID。用 `node D:/tmp/b06-m3/review-r5-probes.mjs page-race`，画师 1 有 41 件，发出第 2 页后切到画师 2，等 2 提交再释放旧页。实跑 `newer={scope:2,version:1,artists:[2]} final={scope:2,version:1,artists:[2,1]} page=2 persisted=["1","880","880"]`，最终 viewId 退回旧文档。当前画面混入旧画师，后续封面排程及翻页也会读到旧 viewId。
2. **旧首屏失败覆盖已就绪画面，运行时缺陷，同一归属。** `WaterfallPage.vue:221–238` 的 init 等待 loadView 失败时无代次检查，直接将页面设为 error。模板 :16 优先渲染错误态，盖掉已提交的卡片。用 `node D:/tmp/b06-m3/review-r5-probes.mjs init-race` 让启动请求在途，切到画师 2 并提交后才让旧请求返回 503。实跑 `queries=["startup","artistId=2"] newer.state="ready" final.state="error" final.artists=[2] error="HTTP 503" persisted=["22"]`。错误来自已经过时的启动请求，与分页侧路合归 F01。

### F02 · 端口资格与当前视口优先级 · FAIL

原 `node D:/tmp/b06-m3/review-r4-probes.mjs pool-promote` 与 `pool-busy` 均 exit=0，先入候补的后台 2 在 1 变可见后让位，`finalAccepted=[1,2] finalRetries=0`。补跑 r5 `pool-promote` 捕捉到第二个等待句柄实际 `promote("preview") → true`。r2 `pool-block` 独立回归得到 `readStarts=[3] timers=2`，无合格端口时本地作品仍自行落盘。`src/server/platform/port-pool.js:122–132,226–233` 的资格、冷却和账号谓词只有 `portAvailableForTask` 一处，同时由授权与候补资格复用，关闭 r4 的重复判据。

**再次滚动后过期的可见档抢在当前可见项前，需求失真，seq 746/750。** `src/server/cover/generator.js:111–115,136–139,202–219` 收到新视口组时仅升档，已离开 visible/imminent 的候补项仍保留 preview。`src/server/platform/port-pool.js:187–207,252–259` 对同档保持 FIFO，升档接口也只接受更高优先级。真实合格端口满槽时，后台依次提交 2、1，先滚至使 2 可见，再滚至 2 已离开缓冲组且 1 当前可见，期间没有释放任何槽。独立 `node D:/tmp/b06-m3/review-r5-probes.mjs pool-rescroll` 得 `promotions=[{index:1,tier:"preview",changed:true},{index:2,tier:"preview",changed:true}]`，释放前 `accepted=[] timers=0`，释放后 `finalAccepted=[2,1] finalRetries=0`。前者在出槽时已不属于当前可见或即将可见组，却在实际端口池中排在当前可见封面 1 之前。反例的两件作品均在等待授权，无抢占在途传输。原单向升级案例通过，T4 新增的只升不随视口更新语义在交错滚动下仍未保持当前前台优先。

## 2. T4 联动、回归和模块化

由 `artifacts/B06/m3/rows-b06-m3.csv` 的 test 列逐行取测试文件，以 `node --test --test-reporter=tap @files` 分 13 组实跑，均 exit=0，合计 **48 pass / 0 fail / 0 skip**。

| seq | Pass / Fail | seq | Pass / Fail |
|---:|---:|---:|---:|
| 69 | 15 / 0 | 745 | 3 / 0 |
| 79 | 2 / 0 | 746 | 7 / 0 |
| 740 | 2 / 0 | 747 | 2 / 0 |
| 741 | 2 / 0 | 748 | 4 / 0 |
| 742 | 4 / 0 | 749 | 1 / 0 |
| 743 | 2 / 0 | 750 | 3 / 0 |
| 744 | 1 / 0 | | |

同一命令另运行 21 个直接消费与守卫文件，**109 pass / 0 fail / 1 skip**，exit=0。

- 集成 `tests/integration/identity/schema-negative.test.js`、`tests/integration/misc-search/526-create-routes-wiring.test.js`、`tests/integration/platform/{port-pool,port-qualification}.test.js`、`tests/integration/waterfall/{756-recovery-filter,prefs-restart,snapshot-scope}.test.js`。
- 单元 `tests/unit/platform/{egress-whitelist,m7-negatives,port-pool-dispatch,port-pool-eligibility,port-pool-slots,port-pool-switch,port-qualification}.test.js`、`tests/unit/waterfall/{689-page-navigation,paging}.test.js`、`tests/unit/web/{1041-stream-wiring,525-artist-focus-lifecycle,525-misc-search-view-artist,688-completion-refresh-race,688-refresh-body}.test.js`。

跳过项为 `tests/unit/platform/port-qualification.test.js:208` 的「监听不过」，测试报告在候选口均被外部占用时无法构造其现场。两条旧竞态与 T4 升档的新登记用例均通过，实际交错行为见 §1。页面与端口复现来自实际模块与隔离时序。

### T4 源模块职责、依赖和状态核验

r4/r5 归属快照的记录变更定位下列五个实现模块。逐个回读公开接口及其实际使用路径。测试仅消费 scoped handler 和两个域的明示接口。

| 模块 | 消费方与共灭 |
|---|---|
| `src/web/waterfall/WaterfallPage.vue` | `App.vue:17–24` 挂载页面并与画师侧栏并列。页面向瀑布流、详情、页导航、刷新和封面调度提供当前画面及操作。移走当前浏览文档的页面编排，提交、翻页、画师切换、锚点保存、首屏封面排程均失效。侧栏独立渲染，加载更多及启动期间切换可达。视图提交未让所有调用方共用归属判定，见 F01。 |
| `src/web/waterfall/refresh-channel.js` | Page 的唯一生产装配提供 view、viewTokenOf、applyView 和错误/意图回调。移走瀑布流刷新协议，刷新请求构造、响应归属、刷新结果反馈均失效。viewTokenOf 读取组件实例，通过注入函数跨模块。 |
| `src/server/platform/port-pool.js` | `main.js:89` 构造，资格服务、平台刷新/回补与封面取图使用资格、运行与分配接口。移走端口分配，资格/冷却、槽位、候补与授予排序全部失效。新增 promote 由实际封面取件消费，资格规则已集中。 |
| `src/server/cover/fetcher.js` | generator 调 fetchCover 注入 onWaiter。移走成品封面取图，池授权、源站取件和字节转换均失效。开放的回调交付池句柄的有限操作，未暴露池内部候补字段。 |
| `src/server/cover/generator.js` | cover wiring 构造，cover routes 调 getCover、schedule、purgeArtist。移走封面任务生命周期，优先、在途共享、退避、提交和清理全部失效。新增候补档写入位于任务实例，当前视口优先仍有 F02。 |

变化集合的类继承和 Vue extends 检索为 `EXTENDS=[]`。六项 `@state-holder` 快照与 r4 完全相同。新增 viewEpoch 属 Vue 组件实例，候补档位、promote 引用及 waiter 都属于工厂/请求实例。封面事件读写继续经已登记的事件接口。通过导出函数、装配注入或事件访问，T4 未新增内部字段跨模块读写。

## 3. 账目、候选与门禁

- 以 `D:/tmp/b06-m3/baseline.json` 的 875 个路径和逐件 SHA-256 比较现候选 `src/**`、`tests/**` 和 `artifacts/B06/fill.json`。现状 896 件，`added=21 modified=29 removed=0`。按 T4 §3 比对路径集合，`XOR added=[] modified=[]`。29 件修改含 fill，src/tests 部分为 28。
- `node D:/tmp/b05-fp.cjs` 得 `FILE=895 BYTES=62839 SHA=2dc5267dac63960d4fd6aec073f9ebd75887326c6d1ad737a0a445bedabc44cd`，与申报一致。BYTES 是候选清单文本大小。
- 比对 `fill.json.rows` 和 `rows-b06-m3.csv` 的 id、loc、test/ev、status、depends，`ROWS=13 FIELD_DIFF=0 LOC_BAD=0 LOC_COUNT=43`。43 个位置逐行回读，覆盖 746 的端口池/生成器、750 的首屏/刷新等对应事实。登记对齐和实际义务判定各见本节与 §1。
- 按钩子后缀实扫得到 `CODE_COUNT=0`。`src/web/waterfall/WaterfallPage.vue=19897 B`、`src/server/platform/port-pool.js=18097 B`、`src/server/main.js=19950 B`、生成器 8888 B、取件 6291 B、刷新客户端 2747 B。
- `node tools/export-contract.mjs --out D:/tmp/b06-m3/review-r5-snapshot.json --seqs 69,79,740-750` 输出 `modules=323 seq=96/13 missing=0 state=6`。与仓内归属快照 SHA-256 `c8152fb4dc81993b0908ebc76497849d814551c1a5cdedb830f67eaac5c418a0` 一致。

| 命令 | exit | 末行 |
|---|---:|---|
| `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 0 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | 0 | `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | 0 | `PASS ZERO-READER keys=1390` |

## 4. 根因归并

锁定问题池两项均留有实锤阻断，共 **2 个根因**。

| 根因 | 复审 | 关闭项与实锤 |
|---|---|---|
| F01 | FAIL | 快切成功旧响应、跨文档刷新和待切换时旧刷新均已丢弃。实际 `page-race` 与 `init-race` 仍分别混入旧分页和让旧 503 覆盖当前就绪画面，同属视图归属。 |
| F02 | FAIL | 资格谓词集中，静态满槽和单向升档通过。实际 `pool-rescroll` 两次滚动交错后，已离开缓冲组的旧高档先于当前可见授权，同属前台档位随视口更新。 |

F01 的视图提交归属仍在既有三轮熔断重构范围。F02 原单向升档反例已关闭，本轮计入的是 T4 直接造成的档位顺序反例。派单逐项核对无越界。这四项为独立证据要求，引用的报送和探针用作定位，范围块 B06、13 seq 和唯一报告权限相符。实跑 `node tools/check-dispatch.mjs --strict D:/tmp/b06-m3/dispatch-codex-r5.md`，五项原文、范围、方法词三项 PASS。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M3_BUILD_REVIEW_SECOND_R5: PASS 0 / FAIL 2
