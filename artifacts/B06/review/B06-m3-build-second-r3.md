SECOND_REVIEW_FULL: FAIL/3

# B06 M3 施工复审 r3

派单越界检查：无

## 1. 锁定问题池闭环复核

原 r2 探针 13 个模式保持原字节逐个实跑，均 exit=0。下文区分旧探针直接结果与按实际 T2 接口运行的补充探针。后者统一用 `node D:/tmp/b06-m3/review-r3-probes.mjs <模式>` 从仓库根复跑。测试数据为临时封面目录、合成作品和端口资格，出网响应使用本地夹具或拦截传输。

### F01 · 可见优先、滚动排程与画师重开 · FAIL

- **已闭合部分**。旧 `mount-priority` 绑定卡片时遗漏了新增的 eager prop，仍输出 `mountGets=[10,11,12]`。按 `src/web/waterfall/WaterfallMasonry.vue:22,83–94` 实际传值后，`mount` 执行原组件 layout、挂载和实际 GET/排程 handler，得到 `visible=[11] gets=[11] firstStarts=[11,10,12]`。旧 `purge-scroll` 直接发同 viewId 的第二个请求，仍有 40 条客户端 rest，但 `notLoadedWork45Rebuilt=false`。真实浏览器调度器在滚动时连这 40 条也不发送，实证见下一条。旧 `viewport` 的正向路径首开 `scheduled=45`，静置时 41–45 全落盘。
- **滚动丢失已排入的后台恢复任务，需求失真**。首次打开时，`src/web/waterfall/cover-api.js:27–36` 送 viewId，`src/server/cover/routes.js:59–64` 补完整冻结视图。普通滚动经 `cover-api.js:38` 送空 rest。`src/server/cover/generator.js:191–195` 把三个现有队列都换成新输入，包括首次打开留下的后台队列。`backlog` 使用真实 Masonry 几何、前端 scheduler、HTTP handler 和生成器。清理后重开 45 件画师作品，令第一张可见封面在途，仅滚动一张就释放。结果 `openScheduled=45 scrollScheduled=3 scrollRest=[] visibleAfterScroll=[12] localStarts=[12,13] offPage45Restored=false`。未加载作品在正常滚动中被取消，后续同一视图也不会再扩展。违反 seq 746 的其余后台继续和 seq 750 的重开全部作品恢复。745 的滚动负向用例和 750 的静置正向用例各自通过，交错时仍有此缺口。
- **有画师排程请求，实际画师瀑布流未打开，跨层契约**。`src/web/artist-panel/ArtistPanel.vue:358–360` 写查看状态。`src/web/waterfall/WaterfallPage.vue:120–122,152–154,195` 的 watcher 触发 `cover-api.js:40–43` 只送 artistIds，`src/server/cover/routes.js:66–78` 只把该画师作品放入 rest。页面初始化 :215–234 的瀑布流查询不含画师，`src/server/waterfall/view.js:18–39` 仍由勾选集合决定实际出料。用真实 Vue store 和候选 watcher 运行 `artist`，单独查看 2 时 GET 视图查询仍为空，输出 `panelArtist=2 posted=[{url:"/api/cover/schedule",body:{artistIds:[2]}}] renderedArtistIds=[1]`。目标画师在后台拿到排程，但其作品没有成为当前画面，也没有当前屏优先分组。此处复核的是 r2 已锁定的画师重开入口。

### F02 · 无合格端口和前台让位 · FAIL

- **已闭合部分**。原 `pool-block` 输出两次 preview 申请，未合格时两个任务进入退避，本地作品 3 通过调度自行落盘，`readStarts=[3] timers=2`。`src/server/cover/fetcher.js:31–72` 的 25ms 时限使调度槽回收。原 `pool` 在隔离的兼容 HTTP 传输上仍输出 `status=200 acquire=["preview","background"] release=2`，两次 P 页和图片请求均有对应端口传输。
- **合格但短时繁忙时可见任务降级，实际优先级倒置，需求失真**。同一限时包住所有 acquire，未区分无合格端口与合格但满槽，见 `fetcher.js:33–68` 和 `src/server/platform/port-pool.js:122–135,246–253`。可见请求等 25ms 即转入 `src/server/cover/generator.js:86–92` 的退避。调度器 :138–146 先取 rest，且重试固定为 background。用真实合格端口池和先前的封面取图占住全部图像槽运行 `pool-busy`，在可见 1 转入退避后释放一个槽。实跑 `qualified=true tier=["preview","background"] accepted=[2] visibleCached=false restCached=true retryTimers=1`。触发退避后 `finalTier=["preview","background","background"] finalAccepted=[2,1]`。端口有资格，只是前序取图正常短时占用，后台第 2 件却先于可见第 1 件获准。这是 T2 改动直接影响的 746/750 前台优先行为。

### F03 · 自动 GET 与清理代次 · PASS

原 `retry-auto` 得 `before=1 after=1 fetches=2 timers=1 originalTimerFired=false`。第二个 HTTP GET 到达，但 `src/server/cover/generator.js:168–173` 在退避表命中时返回占位，未再出网。原 `retry` 的重复排程也保持一次来源请求。原 `purge` 旧成功时新任务正常写盘，旧失败时 `fetches=1 timers=0 written=false events=0`。沿 :82–92 和 :199–214 核对清理代次、写盘与重试资格。745、747 登记用例实跑均通过。

### F06 · SSE 重连与匹配就绪在途合并 · PASS

原 `ui-inflight` 得 `loadingWhenReconnected=true fetches=2 placeholder=false`，原 `ui` 的闲置占位重连仍恢复成功。新增 `ready-inflight` 在同一次旧 GET 期间通过真实 SSE 流送匹配的 `COVER_READY`，再分发重连，最后释放旧 404，得到 `pending=true count=2 blob=true pendingAfter=false`。两种触发合并为一次补取。`src/web/waterfall/WaterfallCard.vue:101–137` 记录待补并在当前代失败后消费，:53–74,139–146 在作品切换、卸载和清理时清理资格。登记 748 四条通过。旧探针中的高清详情结果仍属 r1 W01，不进入本轮判断。

### F08 · 高清容量读取校验 · PASS

`src/server/crawl/task-routes.js:46–64` 只从同一偏好目录出具有效的存储值或缺省。`src/web/shell/SettingsDialog.vue:187–195` 直接按服务端值换算 MiB，重复的正整数判断已移除。保留的网络错误、非成功 HTTP 响应和 :197–209 的输入转换有实际调用场景。69 的 SQLite、GET/PUT、重启和 LRU 回归组共 15 条通过。

### F09 · 清理与封面路由公开面 · FAIL

- **原问题已闭合**。`src/server/cover/cache.js:130–138` 和 `generator.js:199–215` 清理后无计数返回。`cover/routes.js:43–50` 实际写 204 且无 JSON。`src/web/waterfall/cover-api.js:49–60` 在 HTTP 成功时发布清理事件，卡片菜单继续只 await。743 的路由和前端两个测试通过。`cover/routes.js:20,59–73` 从必供的 viewItemsOf 与 artistCardsOf 取数，`src/server/http/routes.js:139–145` 在唯一生产组装处给齐依赖，原缺省分支已移除。
- **T2 迁移后留下无外部产品调用的命名导出，REVIEW §1.4**。原页面直接导入的 `scheduleCovers` 已换成 `createCoverScheduler`，见 `src/web/waterfall/WaterfallPage.vue:91,195,367–369`。但 `cover-api.js:15,24` 仍命名导出 scheduleCovers，它现在只作为同文件的默认 send。独立 `rg -n '\bscheduleCovers\b' src tests` 回读全部匹配，页面中同名的是 Vue 转接方法，测试匹配的是模板或方法名，没有模块导入。历史临时探针导入该符号，仅作审核证据。生产调用为 `Page → createCoverScheduler.onViewport/onViewingArtist → 模块内 send`，移去 export 修饰不会改变该路径。此为本轮直接造成的同类死公开面，归 F09。

## 2. T2 改动及直接消费方

从 `artifacts/B06/m3/rows-b06-m3.csv` 的 test 列逐行取文件，以 `node --test --test-reporter=tap @files` 分 13 组运行。每组 exit=0，总计 **45 pass / 0 fail / 0 skip**。

| seq | Pass / Fail | seq | Pass / Fail |
|---:|---:|---:|---:|
| 69 | 15 / 0 | 745 | 3 / 0 |
| 79 | 2 / 0 | 746 | 5 / 0 |
| 740 | 2 / 0 | 747 | 2 / 0 |
| 741 | 2 / 0 | 748 | 4 / 0 |
| 742 | 4 / 0 | 749 | 1 / 0 |
| 743 | 2 / 0 | 750 | 2 / 0 |
| 744 | 1 / 0 | | |

另有 **81 pass / 0 fail / 0 skip** 的直接消费回归，分两组用同一命令执行。

- 61 条来自 `tests/integration/identity/schema-negative.test.js`、`tests/integration/waterfall/{prefs-restart,756-recovery-filter,snapshot-scope}.test.js`、`tests/integration/misc-search/526-create-routes-wiring.test.js`、`tests/unit/platform/{egress-whitelist,m7-negatives,port-pool-switch,port-pool-slots,port-pool-eligibility,port-pool-dispatch}.test.js`、`tests/unit/web/1041-stream-wiring.test.js`、`tests/unit/waterfall/paging.test.js`。
- 20 条来自 `tests/unit/web/{688-refresh-body,688-completion-refresh-race,525-misc-search-view-artist,525-artist-focus-lifecycle}.test.js`。对新增锚点转接另外跑 `anchor`，空页零请求，非空页写 `PUT /api/ui-prefs/waterfall_anchor {"value":"45"}`，视口锚点仍输出 46。页面 `WaterfallPage.vue:267–283` 从实际提交入口调用 persistAnchor。

原 r2 保护模式 `write` 保持 `unhandled=[] recovered=true events=1`。`pixiv` 保持裁切地址零取件，合法 P 图仍为 `240×120`。`resize` 的本地 800×400 和 400×800 通过。F04/F05/F07 只在本次直接联动范围内复核，前轮判定维持。UI 探针是组件方法、Vue 状态和 HTTP handler 的隔离联动。

## 3. 账目、候选与门禁

- 以 `D:/tmp/b06-m3/baseline.json` 的 875 个文件为路径集，对 `src/**`、`tests/**`、`artifacts/B06/fill.json` 逐字节 SHA-256 复算。当前 895 项，`added=20 modified=25 removed=0`，新增、修改集合分别与 T2 §3 申报比较，`XOR added=[] modified=[]`。
- `node D:/tmp/b05-fp.cjs` 实跑 `FILE=894 BYTES=62758 SHA=4bc8c249bdb984e842a699c42e220eab1319e049ec958b5b167e969a0e58989f`，与申报一致。BYTES 指候选清单文本。
- 对 `fill.json.rows` 与 CSV 的 id、loc、test/ev、status、depends 对账，`ROWS=13 FIELD_DIFF=0 LOC_BAD=0 LOC_COUNT=40`。40 个位置实际回读，覆盖偏好键、204 raw 路由、取图转换、退避、SSE 和 Masonry/页面调用。字段和锚对齐为记录检查，实际已实现义务的判定见 §1。
- 按项目钩子后缀实扫 `src/tests`，`CODE_COUNT=0`。实测 `src/server/main.js=19950 B`、`src/web/waterfall/WaterfallPage.vue=19509 B`、`src/web/waterfall/view-anchor.js=1798 B`、`cover/generator.js=7849 B`、`cover/fetcher.js=6476 B`。
- `node tools/export-contract.mjs --out D:/tmp/b06-m3/review-r3-snapshot.json --seqs 69,79,740-750` 实跑 `modules=323 seq=96/13 missing=0 state=6`。与仓库候选快照 SHA-256 `ef54236038fb60871eedbd9170400543302905710e89ff1e3d8353630fff1a1f` 一致。

| 命令 | exit | 末行 |
|---|---:|---|
| `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 0 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | 0 | `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | 0 | `PASS ZERO-READER keys=1391` |

## 4. 模块化与状态纪律

r2/r3 归属快照记录变更检索到 11 个产品模块，逐一回读实际接口与直接调用方。继承扫描覆盖相对 M2 基线的变动源码和测试，`EXTENDS=[]`。

| T2 模块 | 实际消费和共灭判断 |
|---|---|
| `src/server/cover/cache.js` | cover wiring 建立，generator 读写。移走普通封面磁盘条目，持久化、恢复命中、按画师删除一起失效。 |
| `src/server/cover/fetcher.js` | generator 调 fetchCover。移走成品封面取图，池授权、本地缩放和站点选源到成品字节的输出一起失效。实际等待语义见 F02。 |
| `src/server/cover/generator.js` | routes 调 getCover/schedule/purgeArtist。移走封面任务生命周期，在途、前后台与退避、写盘提交和清理代次一起失效。F01 的队列覆盖属该生命周期问题。 |
| `src/server/cover/routes.js` | http/routes 注册。移走封面 HTTP 打开范围和回包边界，GET、204 清理、排程协议一起失效。生产依赖为公开的 view.itemsOf、repository.cardsOf。 |
| `src/server/http/routes.js` | main 和集成入口调用 createRoutes。移走 HTTP 组合根，封面 handler 注册和为其注入视图/画师事实一并消失。 |
| `src/web/shell/SettingsDialog.vue` | 壳层挂载。移走设置表单，加载容量、用户输入、写入及反馈同时失效。 |
| `src/web/waterfall/cover-api.js` | Card、ContextMenu、Page 分别读图、清理、取调度器。T2 新增的按文档/画师决定何时全量排程可以独立于取图、清理和 POST 传输失效。它与服务端 `cover/routes.js:59–64` 的 viewId 首开判断形成两个决策点。实际失联归 F01，保留内部传输函数的公共导出归 F09。 |
| `src/web/waterfall/view-anchor.js` | Page 消费 persistAnchor 和 visibleAnchorWorkId。移走浏览位置锚点，首件回写及视口拾取一起失效。 |
| `src/web/waterfall/WaterfallCard.vue` | Masonry 挂载并接事件。移走单作品卡展示，封面、占位、就绪恢复、卡片元数据和交互一起失效。 |
| `src/web/waterfall/WaterfallMasonry.vue` | Page 传 items 并取 viewport。移走虚拟布局，渲染窗口、卡片定位、视口属性和排程几何一起失效。 |
| `src/web/waterfall/WaterfallPage.vue` | 路由挂载，Masonry、详情与封面调度器消费当前画面。移走页面编排，视图、看画师意图监听、锚点与事件接线一并失效。F01 的意图与画面不一致已单列。 |

快照 `stateHolders` 六条与 r2 完全一致。新增 expandedViews 在路由工厂内，scheduler 的 scheduledViewId 在实例内，coverRetryPending 在 Vue 卡片实例内。未新增模块级可变状态。封面事件 Set 仍为 `src/web/shell/cover-events.js:2–11` 已登记的状态。Card 挂载和卸载通过 onCoverChanged 入/出，main 和 cover-api 使用 publishCoverEvent，跨模块没有私有字段直读写。无主命名导出另见 F09。

## 5. 根因归并

六项锁定问题中 **3 项闭合，3 项未闭合**。直接消费方的新缺陷依同一类别和功能归既有编号，未展开无关旧代码。

| 根因 | 结果 | 实证 |
|---|---|---|
| F01 | FAIL | `backlog` 首开 45 件后只滚动一张，未加载作品的恢复队列消失。`artist` 仅发后台排程，实际画面仍属于其他画师。 |
| F02 | FAIL | `pool-busy` 合格端口释放槽后先授权后台 2，可见 1 只能作为后台重试。无合格端口阻塞已关闭。 |
| F03 | PASS | `retry-auto` 两次 HTTP GET 只一次出网，原退避维持。旧任务清理代次通过。 |
| F06 | PASS | `ui-inflight` 与 `ready-inflight` 均只补取一次并恢复图片。 |
| F08 | PASS | 设置直接消费服务端有效值，保留实际输入转换和失败边界。 |
| F09 | FAIL | 清理无读者返回与路由可选分支已移除，T2 迁移后仍公开无产品外部调用的 scheduleCovers。 |

`REVIEW.md` §4.1 的三轮熔断适用于 F01 中连续三轮未闭合的画师重开数据流。F02 和 F09 分别记录 T2 新引入的同类联动反例，区分上轮已验证关闭的子项。派单逐项核对无越界。正文给审核目标与范围，未安排施工步骤、指定实现或预判结果。执行席引用只用于候选定位。实跑 `node tools/check-dispatch.mjs --strict D:/tmp/b06-m3/dispatch-codex-r3.md`，五项原文、B06 13 seq 与报告范围、方法词三项 PASS。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M3_BUILD_REVIEW_SECOND_R3: PASS 3 / FAIL 3
