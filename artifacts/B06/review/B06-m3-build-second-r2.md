SECOND_REVIEW_FULL: FAIL/6

# B06 M3 施工复审 r2

派单越界检查：无

## 1. F01–F09 逐项闭环复核

原 r1 探针保持原字节，八种模式均独立执行。五种正常退出，另两种错误退出及一种未完成等待按候选适配后复跑，具体见下。r2 探针命令统一为 `node D:/tmp/b06-m3/review-r2-probes.mjs <模式>`。组件检查执行实际 SFC 方法。网络正向检查隔离到本地夹具或拦截传输，未调用生产实例。

### F01 · 视口优先与画师恢复范围 · FAIL

- **已闭合部分**：原 `viewport` 输出 `listedAsVisible:[11], posted:40`，原探针只观察客户端请求，尚未传 viewId。适配探针走 `layout-model.js:73–91` → `cover-api.js:15–20` → `src/server/cover/routes.js:50–63` → 真实快照与生成器，得到 `pageCount=2 postedCards=40 visible=[11] imminent=[10,12] scheduled=45 firstStarts=[11,10,12,1] lastPage=true`。第 2 页 41–45 全落盘，几何分组取当前屏正确。
- **同一根因仍可达，需求失真／跨层契约**：真实瀑布流还会为 `entry.rendered` 的每张缓冲卡挂载子组件，`src/web/waterfall/WaterfallMasonry.vue:8–24,82–104`。子组件 `WaterfallCard.vue:58–60,93–103` 一挂载就调用封面 GET。该入口经 `src/server/cover/routes.js:26–29` → `generator.js:169–173,111–129` 直接以 foreground/preview 开始，未走三组等待。`mount-priority` 以真实渲染缓冲顺序调用组件挂载、GET 路由和排程路由，输出 `visible=[11] imminent=[10,12] mountGets=[10,11,12] firstStarts=[10,11,12]`。屏前缓冲 10 仍在真正可见的 11 之前启动，和只走 POST 的正向结果不同。
- **同一视图滚动在清理后也可误触全量恢复，需求失真**：`WaterfallMasonry.vue:96–104,137–147` 在几何分组签名变化时发送，`WaterfallPage.vue:374–376` 每次带同一 viewId，`cover/routes.js:53–58` 都追加该文档全部卡片。实际恢复条件不区分打开与普通滚动。独立 `purge-scroll` 复用同一 45 件冻结文档，清理本身无新生成，然后仅将视口下移一张。得 `reopened=false noNewDemand=true visible=[12] scheduled=45 notLoadedWork45Rebuilt=true`。尚未重开或加载第 2 页，处于该页的 45 仍被重建，违反 745 的清理后按需和 750 的重开时机。
- 同根因的画师维度仍缺实际入口证据。`src/web/artist-panel/ArtistPanel.vue:358–360` 的查看意图只写 viewingArtistId。`src/server/waterfall/view.js:18–39,71–75` 的 itemsOf 读取按勾选集合生成的当前文档投影。没有从打开指定画师到发送该画师恢复范围的调用边。45 件的正向探针证明的是已选择单画师的冻结文档，无法代替该入口。

### F02 · 共享端口池接线与让位 · FAIL

- **已闭合部分**：原 `pool` exit=1，确实由旧故障探针故意抛出的 `probe_would_intercept_slot` 触发。独立复核 `src/server/main.js:337,348` → `http/routes.js:63,82–90,139` → `wiring/cover-domain.js:17–26` → `cover/fetcher.js:30–44,129–131`。适配的 `pool` 走正式 createRoutes、P 页查询与图片 HTTP 层，以合成账号和端口许可运行并拦截 Undici 传输调用，输出 `status=200 acquire=["preview","background"] release=2`，两次元数据 egress 都为 `{kind:"port",port:27001}`，两次图片调用带 dispatcher。已测真实端口池的资格、槽位和 tier 仲裁，另见 §2。
- **接线新增直接回归，运行时阻塞**：`src/server/cover/fetcher.js:30–44` 等待 acquire 的授权，`src/server/platform/port-pool.js:122–126,229–253` 对无匹配账号合格端口的请求挂起至资格变化，无超时结果。与此同时 `src/server/cover/generator.js:152–165` 在取图等待前已扣掉调度并发。用真实未核验端口池模拟首次启动或端口资格恢复前，`pool-block` 投入两件需 P 出口作品与一件位于 rest、已有本地原图的作品，得到 `poolAttempts=["preview","preview"] before={readStarts:[],events:[],timers:0} independentLocalGet=true afterReadStarts=[3]`。两件等待没有结果或退避，排在其后的本地工作本身可以完成，却无法由排程启动。此调用链违反 747 的失败封面不阻塞其他封面以及 750 的后台逐步恢复。已合格池的 tier 参数成立，未合格池的阻塞仍需闭环。

### F03 · 清理代次与退避 · FAIL

- **已闭合部分**：原 `purge` 显示旧成功 `first=false second=true fetches=2 timers=0 written=true events=1`，旧失败 `first=false fetches=1 timers=0 written=false events=0`。`src/server/cover/generator.js:87–92,129–136,199–214` 将新旧共享 Promise 和写盘资格分离。原 `retry` 输出 `before=1 resubmission=1 originalTimerFired=false`，重新提交 POST 时尊重等待。
- **同一退避仍被自动 GET 取消，需求失真**：`src/web/shell/stream-wiring.js:20–23` 的 SSE open 触发 `WaterfallCard.vue:117–119`，占位卡在此前失败完成时自动重取。后端 `src/server/cover/generator.js:169–173` 直接进入 `:111–129`，`:121` 清除待退避项。`retry-auto` 使用候选 SSE 处理器、组件、HTTP handler 和失败的本地响应，得到 `before=1 after=2 fetches=2 timers=2 originalTimerFired=false`。无用户重试动作时原计时未触发已经第二次取图。普通卡随虚拟滚动重新挂载时使用同一 GET。
### F04 · 后台写盘回滚与可恢复失败 · PASS

原 `write` exit=13，停在等待 `unhandledRejection` 的顶层 await。单凭 exit=13 不能验收落盘状态。适配 `write` 用临时目录制造第二次 rename 失败，等待调度器记录重试并对 unhandled 计数，得到 `scheduled=1, initial={files:["1_single.meta.json"],cached:false,events:0,timers:1}, unhandled=[]`。列表中只有故障夹具目录，无孤立 .bin 或 .part。撤去目录并触发登记的退避回调后 `recovered=true, events=1`。`src/server/cover/cache.js:80–97` 回滚已落盘正文。`generator.js:94–108,159–165` 将写错转入重试，后台 Promise 收口。741 的两条登记测试独立通过。

### F05 · P 站原比例选源 · PASS

原 `resize` 输出 `800x400` 和 `400x800`，均 `image/webp`。`src/server/cover/fetcher.js:47–53,142–151` 保比例缩放且本地优先。原 `pixiv` exit=1，旧探针坚持对反例的空图片调用 sharp。适配 `pixiv` 直接观察决定和网络调用，输出 `rejected=null rejectedOk=false rejectedRequests=[] validOk=true validSize=[240,120]`。图像调用只取有效原比例路径。从 `src/server/platform/adapters/pixiv.js:15–26,74–85` 到 `cover/fetcher.js:74–81` 已不再回到 originUrl。742 的四条登记测试独立通过。

### F06 · SSE 重连补取 · FAIL

- **已闭合部分**：原 `ui` 输出 `afterReconnect=true afterLiveReady=true`，已失败的普通卡在 SSE open 后补取一次。既有高清详情 W01 仍为 r1 的非阻断观察。登记 748 共三条测试通过。
- **并发时序仍漏补，跨层契约**：`src/web/shell/stream-wiring.js:19–23` 的 open 已分发到卡片。`src/web/waterfall/WaterfallCard.vue:117–121` 在旧 GET 仍在途时直接跳过重连，`:97–107` 旧请求失败回到占位时只清 loading，未消费已到达的重连。独立 `ui-inflight` 使用真实 SSE 发布/订阅及组件方法，使就绪事件在断开窗口发布，重连到达时旧 GET 响应尚未交给组件，再释放旧 404。若补取，夹具返回已缓存图。实际输出 `loadingWhenReconnected=true fetches=1 placeholder=true`。用户仍需滚动重挂或刷新该卡，违反 748/750 的原位恢复。`ui` 的既有正向时序与 `ui-inflight` 的交错时序分别复核。

### F07 · 取图转换与排程拆分 · PASS

`src/server/cover/fetcher.js:21–44,47–151,154` 的唯一公开输出 fetchCover 由 `generator.js:34–42,86` 读取。移走「把一项作品事实变成可缓存封面字节」以后，本地缩放、P 页选源、三个来源的字节读取都失去作用。generator 通过该接口消费成品并负责在途生命周期、优先级、清理代次、退避和持久化提交。移走封面任务调度，getCover/schedule/purgeArtist 在 `cover/routes.js:28,44,59` 的任务编排均失效，取图算法仍可单独运行。无跨模块私有字段读写，原 F07 的两类规则分开。出网白名单回归通过，F02 记组合后未合格端口的实际问题。
### F08 · 高清容量默认值与校验 · FAIL

- **已闭合部分**：`src/server/platform/ui-pref-catalog.js:14–15,109–119` 只保留一个私有 128 MiB 常量，HTTP GET 与生产预览缓存都从该目录取默认值。`src/server/preview/cache.js:19–25` 已直接消费生产注入的上限。69 三条和原预览缓存十二条用例实跑均绿。设置页也已移除本地 128 硬编码。
- **读取链仍重复校验上游已保证的值，REVIEW §1.4**：`src/server/crawl/task-routes.js:46–64` 对合法键只从偏好目录返回有效值。对于容量键，缺省返回可转换为正整数的默认字符串（`ui-pref-catalog.js:109–113`），有值的唯一受理路径 :76–78 保证存储值可转换为正整数。T1 让 GET 合同不再返回 null 后，`src/web/shell/SettingsDialog.vue:187–195` 仍对这一保证值重复运行 `Number.isInteger(n) && n > 0`。新的正常 GET 合同下，这个 false 分支无可达路径。已用 69 的真实 SQLite 和 GET/PUT handler 复测缺省、合法写入和非法拒绝三态。设置输入转换和 HTTP 非成功分支分别处理真实的外部输入与失败，未纳入此根因。

### F09 · 死公开面与测试专用旁路 · FAIL

- **已闭合部分**：`src/server/http/routes.js:82–92` 已去掉 services.cover 覆盖。`src/server/wiring/cover-domain.js:17–27` 只返回 generator，缓存不再逸出组合根。`src/server/cover/cache.js:64–111` 已去掉 cachedAt 和 read 的 artistId。从 `src/web/waterfall/cover-api.js:23–34` 删除了客户端 purged 字段。
- **只由测试消费的结果仍贯穿接口，REVIEW §1.4**：`src/server/cover/cache.js:130–140` 计算 purged，`generator.js:199–214` 转交，`cover/routes.js:41–45` 仍把它序列化为 HTTP 响应。唯一生产取件方 `src/web/waterfall/cover-api.js:23–32` 只读 HTTP 的 res.ok，已经不解析响应体。删除计数后，目标画师清理及事件仍沿原路径可达。客户端 helper 另返回 `{ok:true/false}`，`CardContextMenu.vue:82–84` 只 await 并关菜单，不读取结果。实跑 743 两条通过，且用例分别在 `tests/integration/cover/743-purge-artist-only.test.js:39,61–64` 断言这两种公开结果。独立 `rg -n 'purged|purgeArtistCover' src tests` 查到计数外部读取点仅为测试；生产路由/客户端路径如上。
- 新增的 `src/server/cover/routes.js:20,54–58` 允许 viewItemsOf 缺席，实际装配 `src/server/http/routes.js:139` 恒注入 `waterfallDomain.view.itemsOf`，无第二个生产装配入口。无参数的夹具构造并未产生产品需求。按同一无主分支类别并入 F09。

## 2. T1 改动与直接消费方

用 `Import-Csv -Encoding UTF8 artifacts/B06/m3/rows-b06-m3.csv` 逐行读取证据路径，按分号分割后执行 `node --test --test-reporter=tap @files`。13 行各组 exit=0，汇总 `pass=41 fail=0 skip=0`。

| Seq | Pass / Fail | Seq | Pass / Fail |
|---:|---:|---:|---:|
| 69 | 15 / 0 | 745 | 2 / 0 |
| 79 | 2 / 0 | 746 | 3 / 0 |
| 740 | 2 / 0 | 747 | 2 / 0 |
| 741 | 2 / 0 | 748 | 3 / 0 |
| 742 | 4 / 0 | 749 | 1 / 0 |
| 743 | 2 / 0 | 750 | 2 / 0 |
| 744 | 1 / 0 | | |

同一命令额外挂载以下直接消费或同接口回归文件，第一组 58 pass / 0 fail，第二组 3 pass / 0 fail，均 0 skip。

- 第一组 `tests/integration/identity/schema-negative.test.js`、`tests/integration/waterfall/prefs-restart.test.js`、`tests/unit/platform/egress-whitelist.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/unit/web/1041-stream-wiring.test.js`、`tests/integration/waterfall/snapshot-scope.test.js`、`tests/unit/platform/port-pool-{dispatch,slots,eligibility,switch}.test.js` 四件及 `tests/unit/waterfall/paging.test.js`。
- 第二组 `tests/integration/waterfall/756-recovery-filter.test.js`、`tests/integration/misc-search/526-create-routes-wiring.test.js`。它们也构造 createRoutes，覆盖 T1 装配变化的直接消费边。

登记用例分别覆盖 POST 的全页扩展、合格池仲裁、既有 GET 和普通 SSE 重连。交错执行仍有 §1 的 F01/F02/F03/F06 顺序和恢复反例。构建、全量产品测试和浏览器验收属于本派单的排除项，报告采用本轮实际定向运行与组件探针。

## 3. 账目、快照、指纹与门禁

- 逐项比较 `D:/tmp/b06-m3/baseline.json` 的 875 个路径完整 SHA-256 与当前 `src/**`、`tests/**`、`artifacts/B06/fill.json`。现状 895 项，`added=20 modified=24 removed=0`。取 T1 §3 报告列的实际文件路径比对，新增和修改各自集合 `XOR=[]`，无删除。施工申报新增和修改件清单一致。
- `node D:/tmp/b05-fp.cjs` 得 `FILE=894 BYTES=62758 SHA=80743ff0b5ec18dae60893bc1d5b30d1f2f19f42f7155819bc036d4d5b24f125`，与申报一致。BYTES 为指纹文本长度。
- 13 行 id、loc、test/ev、status、depends 在 `fill.json.rows` 和 CSV 逐字段一致。`ROWS=13 FIELD_DIFF=0 LOC_BAD=0 LOC_COUNT=40`，40 个 loc 逐行回读对应函数/分支/界面位置。`src/server/platform/ui-pref-catalog.js:14`、`cover/fetcher.js:47,143`、`cover/generator.js:63,169,176,199` 和瀑布流/分发接线均可定位。账目字段一致只验证登记，具体已实现义务的反证见 §1。
- 按项目钩子约束后缀自行扫 `src/tests`，`CODE_COUNT=0`。`src/server/main.js=19950 B`，`src/web/waterfall/WaterfallPage.vue=19845 B`，生成器 7739 B，取图转换 5749 B。
- `node tools/export-contract.mjs --out D:/tmp/b06-m3/review-r2-snapshot.json --seqs 69,79,740-750` 实跑 `modules=323 seq=96/13 missing=0 state=6`，与候选快照 SHA-256 `9c08526d7df9d4ea4a9b61976a974c05ab9d8bd265b142b9bab96217676105b2` 逐字节一致。

| 校验命令 | exit | 末行 |
|---|---:|---|
| `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 0 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | 0 | `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | 0 | `PASS ZERO-READER keys=1391` |

`createStreamHandlers.cover-ready` 的测试单读信号继续由 `src/web/shell/panel-stream.js:13–17` 动态枚举注册解释，存在真实生产事件消费，未据此新增误报。

## 4. 模块化与状态纪律

对比 r1 与 r2 的实际归属快照，检索到下面 18 个产品模块的记录变更。逐一回读导出、调用方与对应职责。快照差异是检索索引，结论以调用路径为准。

| 模块 | 出口、消费方与共灭 |
|---|---|
| `src/server/cover/cache.js` | cover wiring 构造，generator 消费 read/has/write/purgeArtist。移走封面盘缓存，有效命中、原子提交与对画师盘数据删除同时失效。删除的旧元数据已复核。仍有无消费计数，见 F09。 |
| `src/server/cover/fetcher.js` | generator 的唯一生产调用，输出成品封面字节。同一封面的本地优先、跨来源远端选择和缩放在移走取图转换后共同失效。见 F07。 |
| `src/server/cover/generator.js` | wiring 构造，routes 调 getCover/schedule/purgeArtist。移走封面任务生命周期，在途共享、分组、代次、退避、提交与发布同时失效。F01/F02/F03 是该公共调度路径的时序/资源问题。 |
| `src/server/cover/routes.js` | http/routes 注册，前端 cover-api 三个请求读取。移走封面 HTTP 边界，查询、清理、分组投递共同失效。有视图注入的唯一生产边，并存 F09 的测试分支。 |
| `src/server/wiring/cover-domain.js` | http/routes 唯一消费 generator 接口。移走封面装配，缓存、取图事实、优先与端口池实例到任务域的接线共同失效。 |
| `src/server/main.js` | 程序入口。移走服务组合根，已有平台池到路由与事件发送的接线共同失效。 |
| `src/server/http/routes.js` | main 及三处直接集成调用方使用 createRoutes。移走 HTTP 组合，端点注册、封面视图回调、预览上限依赖一并失效。 |
| `src/server/crawl/task-routes.js` | dashboard services 装配任务和偏好协议。T1 改变的出口仅有 GET 偏好值取数，移走偏好 HTTP 读取就失效。现有任务部分未改裁定。 |
| `src/server/platform/ui-pref-catalog.js` | task-routes 读取键列表、读写规范，http/routes 读取实际容量数字。移走 UI 偏好键值定义，默认、约束与类型规范同时失效。联系 F08。 |
| `src/server/preview/cache.js` | HTTP 组合构造 cache，preview/routes 调 get/prefetch。移走高清缓存会共同失去已完成字节淘汰、在途共享、预取和 TTL。 |
| `src/server/waterfall/snapshot.js` | view 消费 freeze/seek/anchor/itemsOf。移走冻结文档，页投影、锚点解算、跨页恢复范围共同失去一致快照。 |
| `src/server/waterfall/view.js` | domain 组装，瀑布流路由与 HTTP 封面排程读面分别使用视图接口。移走瀑布流视图装配，初开/翻页、定位和快照成员出料共同失效。新增 itemsOf 由封面路由调用，范围语义见 F01。 |
| `src/web/shell/SettingsDialog.vue` | 壳层打开偏好界面。移走设置输入和反馈，初始化容量、提交容量以及其他同表单输出一并失效。 |
| `src/web/shell/stream-wiring.js` | main 将其产出的处理器表交给 panel-stream。移走事件到动作的路由，命名事件和重连分发均失效。重连交错见 F06。 |
| `src/web/waterfall/WaterfallCard.vue` | Masonry 挂载并监听卡片事件。移走作品卡渲染，封面、占位、元数据和动作交互同时失效。挂载与重连仍有 F01/F03/F06。 |
| `src/web/waterfall/WaterfallPage.vue` | 页面路由挂载，Masonry 和详情消费视图。移走瀑布流页面编排，视图加载、画面提交和 viewport 请求转交同时失效。 |
| `src/web/waterfall/cover-api.js` | Page/Card/ContextMenu 是排程、显示、清理调用方。移走封面 HTTP 客户端，三处请求与清理成功广播同时失效。仍有 F09 的未消费返回。 |
| `src/web/waterfall/layout-model.js` | Masonry 消费几何和三组结果。移走多列网格几何，卡片比例与定位、渲染缓冲、视口组全部失效。 |

对比两份快照，`stateHolders` 六项逐项相同。T1 加入的队列任务字段、快照读取面与 coverLoading 均处于工厂或组件实例内。封面模块唯一模块级可变持有者为 `src/web/shell/cover-events.js:2–11` 已登记的 Set。WaterfallCard 挂卸载订阅，main 与 cover-api 经 publishCoverEvent 发布，无越过接口读写。变化模块和关联用例的源码类继承/Vue extends 扫描输出 `EXTENDS=[]`。新增调用边均回到公开接口。死公开面及不可达重复校验详见 F08/F09。

## 5. 根因归并

**锁定问题池结果：3 项闭合，6 项未闭合。** 计数按 F 根因编号，直接消费方的同类回归归入既有编号。

| 编号 | 复审 | 未闭合证据 |
|---|---|---|
| F01 | FAIL | `mount-priority` 缓冲 10 先于真实可见 11。另见 `purge-scroll` 同一视图下非打开触发全量恢复。 |
| F02 | FAIL | `pool-block` 两条 P 任务无限等待资格占满调度槽，纯本地任务仍在后台排队。 |
| F03 | FAIL | `retry-auto` 自动 SSE GET 在退避计时到点前再次出网。 |
| F04 | PASS | 写盘回滚与缺陷恢复均有独立结果，无 unhandledRejection。 |
| F05 | PASS | P 禁用路径零图请求，有效原比例路径及本地缩放通过。 |
| F06 | FAIL | `ui-inflight` 重连在旧 GET 完成前到达，已缓存作品仍是占位。 |
| F07 | PASS | 两模块按实际调用关系分开。 |
| F08 | FAIL | 唯一默认常量成立，设置读取仍重复校验 GET 已保证的值。 |
| F09 | FAIL | 清理计数和客户端返回无人消费，且新视图注入保留测试专用条件。 |

派单四项自检无越界。正文要求复审行为和证据，未规定施工顺序或预设结论。引用的执行席报告仅用来定位候选。范围块 B06、13 个 seq 与唯一报告路径匹配。`node tools/check-dispatch.mjs --strict D:/tmp/b06-m3/dispatch-codex-r2.md` 实跑五项原文、范围、方法词三项 PASS。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M3_BUILD_REVIEW_SECOND_R2: PASS 3 / FAIL 6
