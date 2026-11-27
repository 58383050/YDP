B05M5_BUILD_REVIEW_SECOND: FAIL 7

## §1 结论

r7 的四个点名反例均已闭合。全量复验发现 B01 的跨页竞争、B02 的补取遗漏、B04 的轮级计算范围、B08 的陈旧报告误判，以及三项结构阻断。M5 未收口。

候选 `src/`、`tests/` 571 个文件，排序清单 `path<TAB>SHA-256<TAB>bytes<LF>` 的 SHA-256 为 `0bcfcbf9ca01ecbb8a1cf6cbad86c257429362517fbe3f50a7d0dccba5376d72`，与 r8 相同。相对 r7 新增 1、修改 8、删除 2，逐路径相符。门禁脚本 11,652 B，SHA-256 `e7137b8aa7e8b3b89505c79ae189fbb43015c1c56c0b30300648aefb5cfee210`。

## §2 r7 四条

| 条目 | 结论与位置 | 独立红绿证据 |
|---|---|---|
| R7-01 | **闭合**。`src/web/waterfall/WaterfallPage.vue:167–176` 仅注册和释放完成刷新。前端旧比较器、供应口和序列缓存已删。`src/web/waterfall/similarity-session.js:137–154` 在视图应用成功且范围仍有效后读取 `fact.reordered`。 | `689-document-reorder.test.js` 5/5。仅将 :152 改为常量 `false`，2/5，正例、并发和丢响应重试红。另以 getter 记录读时点，候选在第一次应用挂起时 `reads=[] / notifies=[]`，两次读取均在各自应用成功后，退出 0。仅将取值提前到 await 之前，读点实得 `[[1,"fetch"],[2,"apply-1-success"]]`，退出 1。 |
| R7-02 | **闭合**。`tests/integration/waterfall/689-reorder-ignore-page.test.js:60–115` 真落库和真 HTTP 得到轮值 `false`，页片从 `[41]` 换到第 1 页。实际通知经过会话 :173–175 核证、:152–154 出料。 | 指定测试 1/1。仅把 :152 改为 `true`，0/1。加载已核 SHA 的 r7 会话与原比较器，0/1。两次均在 :115 得 `true !== false`。 |
| R7-03 | **闭合**。`similarity-session.js:58–72,169–175,190–194,208–217` 核证按轮号处理，仅完成事件排队。原按画师保存序列和缺基线分支均已删除。 | 挂起轮 1 核证，再送同画师轮 2 开始和完成。两条 SSE 旗标故意给反，随后重放轮 1。候选 `notifies=[[1,true],[2,false]] / applied=[1,2]`，退出 0。仅恢复 r7 两个文件，现有并发断言 0/1，轮 1 实际为 `false`。无开始事件的 `true` 正例和缺字段归 `false` 均通过。 |
| R7-04 | **原反例闭合**。`artifacts/B05/m5/build/run-e2e-1068.ps1:78–87,149–164` 读 stdout 安排释放端口，:178 仅打印 runner 退出码。:194–225 读 JSON，`$errorCount -ne 0` 进入同一结果判定。陈旧 JSON 另见 §6。 | 同一份 `globalTeardown` 在三个用例结束后抛错。r7 脚本 runner 1、JSON `errors` 非空、门禁 0。候选 runner 1、`errors=1`、门禁 1。原样运行门禁 0。伪 stdout 加断言失败、跳过、无 JSON 均为 1。明细见 §7。 |

运行 `node --test` 合跑新增分页集成、`689-document-reorder`、`689-reorder-fact`、`similarity-session` 共 12/12。JS 红态通过 `node:module.registerHooks` 在进程内载入，PS 门禁反例只在仓外副本执行。

`689-reorder-ignore-page.test.js:107` 的 `sequenceOf` 仅是反证输入。候选忽略它，恢复 r7 生产读取逻辑后同一用例实报 `true !== false`。该输入有测试作用，生产形参和调用方均已消失。

## §3 B01—B08 全量逐条

| 条目 | 判定 | 代码与本轮实跑 |
|---|---|---|
| B01 | **未闭合** | `WaterfallPage.vue:279,288–319,336–337` 的完成、主动筛选使用无锚请求，普通刷新带视口锚。`688-refresh-body` 4/4，688 与 1068 浏览器常规路径共 3/3。真实 HTTP 的完成与保位响应交错时仍停第 2 页，见 F-01。 |
| B02 | **未闭合** | `similarity-session.js:50–103,113–155` 的单轮核证、失败重放、去重通过，`1041-verify-retry` 和 `1041-apply-result` 各 2/2。两轮加重载会漏掉前轮，见 F-02。 |
| B03 | **候选页修复闭合，职责阻断仍在** | `src/server/waterfall/repository.js:36–37,151–152,219–250` 候选存储列经唯一解包，调用使用 `artistId/workId/source`，逐页保留 P 具名页和合法 Y 单页的 `null`。`683-admitted-pages-identity` 5/5、`683-artist-of-crawl-work` 4/4。作品归属和轮次查询未共灭，见 S-03。 |
| B04 | **未闭合** | `689-reordered-strict` 4/4、`688-order-projection` 1/1、`689-http-sse-contract` 2/2，R7-01 至 R7-03 的前端反例均闭合。唯一写入点仍会对取消勾选后完成的轮产生假 `false`，见 F-03。 |
| B05 | **闭合** | `src/server/main.js:224,242,325,361` 一个相似域实例供关轮、路由和恢复。`drive-single-holder` 2/2，含启动、读瀑布流、关轮和退出的真实进程。 |
| B06 | **闭合** | `foundation.js` 已删，旧引用无命中。`src/server/wiring/similarity.js:63–64` 一处组装、一处返回 `{ read, drive }`。`683-runner-null` 2/2，含未供货时读面可用、驱动空转。 |
| B07 | **点名修复闭合** | `src/web/main.js:54–69,101` 单勾选槽、无注销返回体。`src/server/waterfall/domain.js:38–45` 未向 view 注入 `priority`。`runner.js:86,155` 共用仓库 running 范围，`view.js:39–44` 直接消费展示源。`1068-selection-wiring` 2/2、`686-running-scope-single-source` 2/2、`668-display-source-authority` 1/1。排序工厂另一无读者形参见 S-02。 |
| B08 | **未闭合** | 正常、真实失败、跳过、缺报告和全局错误均有独立运行结果。旧成功文件未能删除时，脚本接受旧 JSON，见 F-04。 |

B01–B07 邻接测试及路由精确键集合跑 **35/35**。独立内存反证均退出 1：删同轮去重，1041 变 1/2。候选页键压成 `null`，683 变 2/5。加入模块级驱动，持有处断言变 0/1。重复公开出口，683 装配变 1/2。runner 改走旧自行选轮入口，686 变 1/2。N-01 的 `versions/availability/metadata` 三个覆写已从工厂删除。N-02 由 `src/server/platform/works/metadata.js:12–20,63` 解析后经 `tagsOf` 出料，瀑布流 :88 消费数组。

其余 seq 按命名前缀独立聚焦复跑 **99/99**，含 675–682 同画师、逐页、簇定位／连续和比较器，683–687 准入、成轮、复用、结算与恢复，751–761 标记、补回、重试、账号完成端点，以及元数据、瀑布流视图。另跑 admission、cluster、dpy、similarity-subscription 四个浏览器 spec，4/4。124、125 不涉及。封面与逐账号供货归 @B06，通知展示归 @B08。本审的通知证据覆盖向该展示口交付的已核证事实。

## §4 结构四条

按实际 import、导出和调用方判。下表说明移走对应问题时失效的输出、公开调用边和状态归属。组合方式逐文件比对 r7 候选，没有新增 `extends`、顶层可变绑定或 `@state-holder`。独立快照 `stateHolders=[]`，人工复核的修改面与快照相符。

| 文件 | 接口与共同失效范围 | 状态 |
|---|---|---|
| `src/web/waterfall/similarity-session.js` | 移走完成事实消费，根装配和 SSE 驱动、核证、重试、游标、视图订阅和通知共同失效。视图契约是无参异步回调，去掉了序列供应。 | 队列、游标、去重集合、定时器归会话实例。读取和提交在会话内部，持久游标的顺序缺陷见 F-02。 |
| `src/web/waterfall/WaterfallPage.vue` | 移走瀑布流页面，分页、筛选、保位、刷新和完成订阅共灭。调用 store、会话和 DOM 锚点公开函数。 | 卡片、版本提交和订阅归组件生命周期；store 既有读写面。 |
| `src/web/waterfall/view-anchor.js` | 页面 :296 调唯一导出；移走视口锚点求值，唯一输出消失。 | 参数化 DOM 读取，无可变状态。 |
| `src/web/waterfall/similarity-api.js` | 会话消费按轮读和按游标读。移走相似轮 HTTP 客户端，两路出料共灭。 | 请求局部。 |
| `src/web/waterfall/similarity-model.js` | API 消费 URL，根装配和会话消费勾选范围，完成会话读写游标；移走相似轮客户端消费契约，这些调用失去用途。 | 存储经参数注入，没有模块级持有。 |
| `src/server/waterfall/snapshot.js` | 移走冻结文档，`freeze/seek/anchorByCurrent` 一起失效，生产调用方为 view :54–62。运行时唯一 import 是本域 `paging.js`，无相似域深引。 | 文档 Map、编号归工厂实例，冻结写入，寻页查询。 |
| `src/server/waterfall/view.js` | 路由调用建视图、寻页，移走浏览视图这两项失效。696 的既有定位转发独立，r7 后为注释改动。`clusterKey` 在 :32 写成员映射，:43 给真实响应卡片关联 `clusterId`，HTTP 集成验过同一 ID。 | 快照由工厂实例持有；簇身份 Map 归一次构建。 |
| `src/server/waterfall/repository.js` | 视图、预览、排序、DPY、相似读取作品页、展示来源或补回；移走作品页投影，这些输出失效。独立的画师归属转发仍可用，见 S-03。标签走元数据公开面，补回直接读抓取存储列见 S-01。 | 库和 gates 归工厂，候选页映射、去重归调用。 |
| `src/server/crawl/artist-round-repository.js` | 经抓取仓库汇出。移走轮次范围、结算与重扫读面，轮次查询失效，`artistOfWork` 仍可查登记归属，见 S-03。 | 注入 `one/all`，没有模块级状态。 |
| `src/server/platform/works/metadata.js` | 移走作品元数据读写，`tagsOf`、访问更新、优先源更新均失效。瀑布流读解析结果，保留存储列在模块内。 | 写入经数据库事务。 |
| `src/server/waterfall/domain.js` | 移走瀑布流域组装，仓库、排序、视图和相似读面接线共同失效。 | 组装值及取值函数归实例。 |
| `src/server/waterfall/order.js` | 移走瀑布流可见全序，view 与 runner 的排序出料共同失效，展示源随卡片出料。无读者的站点注入见 S-02。 | 卡片、排序键、查页 Map 归调用。 |
| `src/server/waterfall/routes.js` | 移走瀑布流 HTTP 协议，视图、翻页、刷新、定位、相似 GET 均失去入口；调用装配方给出的正式方法。 | 请求局部。 |
| `src/server/wiring/similarity.js` | 移走相似域装配，`read/drive` 两面共灭，真实调用方为主入口、瀑布流域和 HTTP。 | 仓库、执行器、runner 归组装实例。 |
| `src/server/similarity/runner.js` | 移走轮次推进，开轮、running 推进和恢复三项消失；通过正式仓库、执行器和 `orderKeys` 组合。计算范围缺陷见 F-03。 | `inFlight` 为 runner 实例，`runRoundOnce` 查、写及最终删除。 |
| `src/server/similarity/cluster.js` | 移走相似簇成形和顺序投影，簇计算、时间、页身份键、簇排序及轮完成键序比较失去这些调用。runner、order、view 走导出面。 | 纯计算及局部集合。 |
| `src/server/similarity/repository.js` | 移走相似轮事实持久化，页对、簇、运行状态和完成读写共同失效；写者为 executor／runner，HTTP 走 read。 | SQLite 事务，无模块级缓存。 |
| `src/server/similarity/read.js` | 移走相似域对外查询，路由和视图使用的轮、簇和游标事实面共灭。 | 注入仓库，无自持可变状态。 |
| `src/server/similarity/drive.js` | 移走轮的生产驱动，进页、结算、恢复输出共灭；组合根至 runner 的函数调用。 | 工厂闭包持有依赖。 |
| `src/server/similarity/admission.js` | 移走相似准入，预热和必要对收据共灭，经注入的候选、归属和执行器接口。 | 操作局部集合。 |
| `src/web/main.js` | 移走装配入口，面板、SSE、会话和根组件一并失去装配。 | 勾选槽在 bootstrap 内，退出时清理。 |
| `src/web/shell/stream-wiring.js` | 移走 SSE 分发，面板、审核、抓取和瀑布流各事件绑定一起消失。 | 无 EventSource 持有。 |
| `src/web/shell/store.js` | 移走 UI 共享状态契约，订阅、路由及相关视图出料随之失去载体。旧重排字段和 setter 均无命中。 | 既有豁免。与 r7 字节相同，比较相关调用面无新增读写。 |
| `src/web/shell/panel-stream.js` | 移走共享事件流连接，取得、监听与关闭失去载体；根装配和退出调用既有导出。 | 既有豁免。与 r7 字节相同，无新增读写。 |
| `tests/integration/waterfall/689-reorder-ignore-page.test.js` | 移走翻页对完成通知的隔离契约，真 HTTP 页片、回顶、真假通知对照共同失效。 | 服务、库和页片归用例。 |
| `tests/unit/waterfall/689-reorder-fact.test.js` | 移走完成通知契约，无参应用和旗标断言共灭。 | 用例状态。 |
| `tests/unit/waterfall/similarity-session.test.js` | 移走完成消费，范围、游标、去重、应用和通知断言共灭。 | 用例状态。 |
| `tests/unit/web/689-document-reorder.test.js` | 移走轮事实通知透传，正反值、挂起、丢响应及缺值断言共同失效。 | Promise 和通知记录归各用例。 |
| 已删 `src/web/waterfall/card-sequence.js`、`tests/unit/web/689-card-sequence.test.js` | 顺序供应、比较及专用测试同时清除，生产 import、回退和读写零命中。 | 无存续状态。 |
| `artifacts/B05/m5/build/run-e2e-1068.ps1` | 移走浏览器门禁，构建、运行、收尾和退出判定一起失效。调度和判决分别读日志与报告。 | 进程属单次调用，固定报告文件的跨次污染见 F-04。 |

## §5 第二套事实

**没有并存的第二条重排计算或缓存路径。** `rg -n 'orderChanged|reorderedBy|\breordered\b' src` 核得唯一判定为 `src/server/similarity/cluster.js:128` 的比较，由 `runner.js:70–81,131` 交给 `repository.js:301,305–309` 在完成迁移时写 `similarity_round.reordered`。完成 SSE :135 来自同一迁移。按轮、最新轮、游标补取在 `repository.js:133–156,172–188` 读取，通过 `read.js:6–10` 和 `src/server/waterfall/routes.js:98,102,122` 出料。会话 :152 只透传核证结果，独立反置 SSE 旗标未改变通知。真 SQLite 和回环 HTTP 实得 `latest=[2,false]`、`byId=[1,true]`、`since(0)=[[1,true],[2,false]]`。

`rg -n 'reorderedOf|setWaterfallOrderChanged|waterfallUi\.orderChanged|payload\.reordered|sequenceProvider|provideSequence|baselines|card-sequence' src` 零命中。GET／refresh／seek 精确键集测试通过。视口锚点和普通刷新仍有独立功能，均不参与通知旗标。F-03 是唯一计算点的范围错误。

## §6 本轮全量复验发现的阻断

### F-01 · 保位刷新抢先提交后，完成操作停在第 2 页（B01）

- 缺陷。 `src/web/waterfall/WaterfallPage.vue:288–291,317–329` 把被更新版本取代的完成刷新当作已应用。后完成的普通刷新可以合法保留第 2 页，滚动到 0 只会滚到该页顶部。
- 复现。用 `node --input-type=module -` 启动真 SQLite 与瀑布流 HTTP 路由，播种 41 卡、取第 2 页。加载候选组件的 `applyView/refreshView/applySimilarityCompletion/onBlacklistChanged` 原方法及真实会话。先让完成请求在服务端生成无锚 `v2/page=1`，延迟响应。让普通刷新以作品 41 为锚，先提交 `v3/page=2`，再释放完成响应。
- 期望完成后提交全流第 1 页。只跑完成请求时实得 `page=1 first=1 notices=[1]`，退出 0。交错时实得 `page=2 first=41 scroll=[[0,0]] notices=[1]`，页码断言 `2 !== 1`，退出 1。
- 判据。最高要求 1，GM-319、RUN-02 与 B01 的跨页无锚义务。

### F-02 · 后轮推进持久游标，前轮应用失败后跨重载永久漏取（B02）

- 缺陷。 `src/web/waterfall/similarity-session.js:50–72,113–121,169–175,185–200` 把失败前轮留在内存，却允许后轮独立把持久游标推进到更大的完成序。 `src/server/similarity/repository.js:172–180` 按严格大于游标补取。
- 复现。真 SQLite、真回环 HTTP、默认生产客户端。以已存游标 0 接收同画师轮 1，令视图刷新失败。接收轮 2 时，轮 1 重试再失败，轮 2 应用成功。用同一存储启新浏览会话，通过真实勾选回调补取，并允许全部应用。
- 期望两轮各交付一次。实跑服务器从 0 返回 `[[1,true],[2,false]]`。第一次会话只交付 `[[2,false]]`，写游标 2。新会话从 2 得 `[]`，轮 1 永无通知。总通知断言退出 1。先前的单轮失败／重试与重放用例仍绿。
- 判据。最高要求 1，GM-320、G14 完成事实的一次交付和 B02 的失败后补取义务。

### F-03 · 画师取消勾选后，后台轮把本轮实际重排记成未重排（B04）

- 缺陷。 `src/server/similarity/runner.js:70–81` 用完成瞬间的勾选列表做两次比较，列表可能从投影同时排除本轮画师。生产 `src/server/wiring/similarity.js:54–57` 确实传当前勾选。 `drive.js:15–24` 的结算和恢复仍能完成该画师的 running 轮。随后读面返回同一个错误布尔值。
- 复现。用真 SQLite、真实 runner、仓库、排序与会话，以确定性比较输入让画师 7 的四卡仅 `1↔4` 相似。选中 7 时开启轮，完成前把列表改成 `[8]`。完成后重新选 7，用已存游标 0 补取。另保持 7 被选作对照。
- 期望画师全流 `[1,2,3,4]→[2,3,1,4]`，本轮持久事实和补取通知均为 `true`。保持勾选实跑为 `true/true`，退出 0。取消勾选时同样换序，事件与库中为 `false`，补取通知 `[[1,false]]`，断言退出 1。进程内仅令比较范围取本轮画师后，同场景退出 0，用于定位缺陷。
- 判据。最高要求 1，GM-319、GM-320、G14 的画师全流和真实重排通知。

### F-04 · 门禁接受上次遗留的成功 JSON（B08）

- 缺陷。 `artifacts/B05/m5/build/run-e2e-1068.ps1:41,127–130` 复用固定报告文件，删除失败被吞掉。 `:184–225` 接着读取原路径，无法识别本次未产报告。
- 复现。仓外副本使用原脚本。在私有 `TEMP/r275-e2e-1068/results.json` 放入三例成功、含两目标 spec 的合法旧摘要，设 Windows 只读。用 Node preload 仅为 Playwright CLI 清除 `PLAYWRIGHT_JSON_OUTPUT_NAME`，并在副本 1068 用例注入真实失败。保持原脚本 SHA 不变。
- 期望本次没有新报告且有失败，退出 1。实得 `vite exit: 0 / runner exit: 1 / expected=3 unexpected=0 skipped=0 flaky=0 errors=0 / GATE_EXIT=0`。日志确认真实断言失败，旧文件字节和 mtime 均不变。相同缺 JSON 路径在没有旧文件时正常退出 1。
- 判据。最高要求 1，门禁必须给出本次候选的实际运行证据。

### S-01 · 瀑布流补回读取抓取域原始存储列（seq 755／756）

- 缺陷。 `src/server/waterfall/repository.js:193–196` 读取 `releasedRound.started_at`。抓取域 `src/server/crawl/repository.js:39–41` 从 `SELECT *` 原样出料，瀑布流取的是对方列名。
- 复现。用 `node:module.registerHooks` 在进程内仅将 `crawlRepo.getRound` 返回的 `started_at` 映为 `startedAt`，保持时间值、查询、发布和标记数据不变，执行 `tests/integration/waterfall/756-recovery-filter.test.js`。
- 期望补回端只依赖公开的轮次时间投影。原样 1/1、HTTP 200。映射后 0/1，真实 `GET /api/waterfall?strict=strict` 返回 500，断言 `500 !== 200`。
- 判据。最高要求 2 的接口依赖，以及 5 的修改空间。

### S-02 · 排序工厂公开无人读取的站点函数形参

- 缺陷。 `src/server/waterfall/order.js:11` 接收 `siteOriginOf`，生产在 `domain.js:34` 传入；排序模块从未读取。该函数的真实读者在 `view.js:42`，走另一条已存在的装配边。
- 复现。 `rg -n siteOriginOf src/server/waterfall/{order,domain,view}.js`（PowerShell 分列路径）。进程内只把排序收到的 `siteOriginOf` 换成一调用就抛错的函数，保留视图实参，合跑 756 补回、688 排序投影、瀑布流路由。
- 期望排序工厂的公开形参有实际消费者。源码仅有形参声明，四条用例均通过，证明这条额外注入无运行用途。
- 判据。最高要求 4。

### S-03 · 作品登记归属与抓取轮查询未共同失效（B03）

- 缺陷。 `src/server/crawl/artist-round-repository.js:8–11` 输出不限轮次的作品归属，:13–70 输出轮次关联、结算与补回查询。 `src/server/waterfall/repository.js:151–153` 再把归属转发给真正的调用者相似准入（`src/server/wiring/similarity.js:39`）。
- 复现。进程内从抓取工厂移除七个轮次方法，仅留 `artistOfWork`。执行 `tests/integration/waterfall/683-artist-of-crawl-work.test.js`。反查 `artistOfWork` 和 `admittedPagesOf` 的生产调用边。
- 期望同一模块输出随该问题一起失效。实跑三条独立归属断言仍绿，含已发布、未发布和跨轮登记；需要候选轮范围的第四条才因 `latestTaskRoundForArtist is not a function` 变红。相似准入在该条同时使用两个可独立读取的事实。
- 判据。最高要求 2 的单一职责。

## §7 gate 全量实跑

| 命令或场景 | 本席输出 |
|---|---|
| `node --test` | 经候选哈希核对的仓外仓根副本，保留同样的根发现范围。 `tests 1198 / pass 1197 / fail 0 / skipped 1 / cancelled 0 / EXIT=0`。 |
| 钩子扩展名统计 | 依 `.git/hooks/pre-commit:5,18` 以字节数统计，`CODE_COUNT=0`。`WaterfallPage.vue=19472`、`similarity-session.js=11878`、门禁脚本 `11652` B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7 / EXIT=0`。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19） / EXIT=0`。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05 / EXIT=0`。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1095 / EXIT=0`。 |
| `node tools/export-contract.mjs --out <仓外临时文件>` | `modules=228 seq=29/30 missing=2 state=0 / EXIT=0`，缺 124、125。实数 28 个范围内命中，另有前缀 668。 |
| 原样 `run-e2e-1068.ps1` | `vite exit: 0 / runner exit: 0 / expected=3 unexpected=0 skipped=0 flaky=0 errors=0 / GATE_EXIT=0`。真 JSON 两个目标 spec 齐全。 |
| 全局收尾错误 | 同一注入，当前脚本 `runner=1 expected=3 errors=1 GATE_EXIT=1`，r7 脚本 `runner=1 expected=3 GATE_EXIT=0`。真 JSON 的错误信息为 `r9 independent global teardown after passing specs`。 |
| 假 stdout、真失败 | 输出 `3 passed (1s)` 后用例断言失败，`expected=2 unexpected=1 GATE_EXIT=1`。 |
| 跳过 | `runner=0 expected=2 skipped=1 GATE_EXIT=1`。 |
| 缺本次 JSON | 干净目录 `runner=0 / JSON report missing/unparsable / GATE_EXIT=1`。旧报告无法删除且当前用例失败时 `runner=1 / GATE_EXIT=0`，F-04。 |
| 四条额外 Chromium spec | `admission`、`cluster`、`dpy`、`similarity-subscription`，`4 passed / EXIT=0`。 |

## §8 观察项（非阻断）

- **O-01** 组件距硬限 528 B，会话 11,878 B。两者本轮均未超限。
- **O-02** `similarity-started` 仍由 `runner.js:147` 经 SSE 发送，`689-http-sse-contract.test.js:127,136` 实测事件传输。当前会话只消费完成事件。根据本轮给定的 @B08 归属，记录为待通知侧消费的事件契约。
- **O-03** `snapshot.js:81` 仍指向 `SIM/RUN:reorderWholeFlow`，全仓源码只有这一处命中。实际无锚入口为 `WaterfallPage.vue:288–291`，快照没有该分支。
- **O-04** 本机 CIM 查询拒绝访问，仓外副本按脚本现有降级路径完成。全量测试和浏览器构建、反例均在核对候选字节的仓外副本执行，避免仓内 `dist/web/assets` 权限问题。
