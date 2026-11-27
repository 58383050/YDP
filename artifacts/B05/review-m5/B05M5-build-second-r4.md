B05M5_BUILD_REVIEW_SECOND: FAIL 4

## §1 结论

FAIL 4。B03 仍依赖抓取域表行，B04 仍会误报重排，B06 的公开装配有两处定义，B07 引入没有消费方的注销逻辑并留下失去读者的注入。

候选 `D:/tmp/b05m5-r4-cand.tsv` SHA-256 `64c3ac59531aee46bf8df9d9defb48302cbb16215bca96be03356e256f871201`，实际比较 568 个路径、SHA-256 和字节数，缺失／多出／不符均为 0。相对 r3 为新增 7、修改 20、删除 1，逐路径匹配派单。29 个审查对象含这 28 个候选差异及 B08 的 PowerShell 脚本。`CODE_COUNT=0`。

## §2 B01—B08

| 阻断 | 闭合／未闭合 | 证据 | 残留问题 |
|---|---|---|---|
| B01 | 闭合 | `WaterfallPage.vue:278,288,306–320` 两个回顶入口均显式关锚，POST 请求体一处构造。`688-refresh-body.test.js:55–79` 4/4，完成入口还原为 `refreshView()` 后 3/4。浏览器记录与 `688-completion-rescroll.spec.js:151–197` 对应，覆盖两种旗标、请求无锚字段与响应第 1 页。 | 普通刷新仍带锚，1068 保位断言见留存浏览器变异日志。 |
| B02 | 闭合 | `similarity-session.js:50–98,127–151` 核证失败留待核证，已核证但视图失败才携完整事实入视图槽，重试共用唯一消费提交。`1041-verify-retry.test.js:38–88` 2/2，绕过失败核证、移除 `consumed.has(roundId)` 各独立得到 1/2。 | 两条变异分别击中禁止应用和禁止重复应用断言。 |
| B03 | 未闭合 | `waterfall/repository.js:146–147,213–242` 已迁出抓取 SQL 并逐页产出。`683-admitted-pages-identity.test.js` 4/4，页键改 `null` 后 2/4，删最新任务接线后 1/4。`683-artist-of-crawl-work.test.js` 4/4，画师查询改返回 `null` 后 0/4。 | 最高要求 2。新增候选路径直接读 `artist_id`、`work_id`。限定扩展至 `crawl/gates.js:54–55` 和 `crawl/repository.js:173–178`，确认出料就是 `SELECT *` 的存储行。保持相同候选集合，内存里只用 `artistId`、`workId`、`source` 投影出料，集成用例即为 1/4。新增 `artistOfWork` 的职责判定见 §3。 |
| B04 | 未闭合 | `waterfall/order.js:20` 按持久偏好缺省，`view.js:39,52–55` 仍按实际请求模式。`689-reordered-strict.test.js` 4/4，缺省还原 `null` 为 1/4。独立复现 `onStrictChange('lenient')` 的 PUT 抛错，已保存模式仍是 `strict`，含一张已取得但文件已删的卡时，两次真实视图均为 `[2,3,4]`，真实 runner 发出 `reordered=true` 且持久事实同为 `true`。 | 最高要求 1、5。GM-320 的原误报仍可到达。限定扩展至 `ViewFilterControl.vue:16–19`、`filter.js:19–38`，确认两种合法模式和文件删除态的不同可见性。 |
| B05 | 闭合 | `server/main.js:224,239,322,358` 单一实例通过关轮回调、HTTP 注入、启动恢复消费。`drive-single-holder.test.js:25–43` 1/1，注回模块级 `let similarityDrive` 后 0/1。 | 真实进程用例见一审留存记录。本席复跑结构断言。 |
| B06 | 未闭合 | `foundation.js` 文件与引用均归零。`683-runner-null.test.js` 1/1，加回 `repository` 后 0/1。`684-round-complete-once.test.js` 5/5，断开有供货时的 `drive.onEntry` 后 1/5。 | 最高要求 5。`wiring/similarity.js:29,61–62` 两个分支各构造 drive 并各定义 `{ read, drive }`。封面有无决定 runner 是否存在，两个分支的对外签名相同。断言已证旧零读者字段清退和驱动有效，公开签名仍需同步两处。 |
| B07 | 未闭合 | running 范围变异 `686-running-scope-single-source.test.js` 2/2→1/2，覆盖回到原始行筛选。展示源变异 `668-display-source-authority.test.js` 1/1→0/1，覆盖视图改写投影。实际 `bootstrap` 与会话组合复放迟到面板响应，r3 补取 `[8,9]`，r4 补取 `[8]`。 | 最高要求 4。`web/main.js:59–61` 新注销返回体无消费方，`similarity-session.js:242` 丢弃返回值，真实销毁直接清槽 `main.js:99–103`。删返回体实测仍为 `[8]`。`waterfall/domain.js:40` 的 `priority` 在本次 `view.js:11` 删除形参后也失去读者。 |
| B08 | 闭合 | 当前脚本与 `D:/tmp/b05m5-r9-script-copy.ps1` SHA-256 同为 `4dca0a1dd23cf309a873b34da3b5f2113ad3db6e7e080a5ef52754bf1f7a32c7`。使用原脚本计数、等待、退出判定复放留存的 `D:/tmp/r275-e2e-1068/results.json`，先读 1 个结果再读全量，实得 `stats-complete / expected=3 unexpected=0 skipped=0 flaky=0 / EXIT=0`。失败、缺 spec、进程提前退出但只有一个结果均为 `EXIT=1`。 | `Get-Acl` 复核 `dist/web/assets`、`test-results` 均由 `LAPTOP-1D4DKA43\24964` 拥有，同用户有 `FullControl`。本席复核 ACL、留存输出与判定代码，浏览器运行值取自留存记录。 |

**旧写法反查（仓库根目录，`rg` 无命中时退出 1）**

| 阻断 | 命令 | 实际结果 |
|---|---|---|
| B01 | `rg -n -e 'refreshView\(' -e 'keepPosition \? \{ anchorWorkId' src/web/waterfall/WaterfallPage.vue` | `278,288` 回顶传 `false`，`344` 普通刷新缺省，`306` 定义、`318` 唯一锚字段选择。 |
| B02 | `rg -n -e "phase\s*=\s*'view'" -e 'applyToViewers\(\)' -e 'commitConsumption\(' src/web/waterfall/similarity-session.js` | 旧降级赋值无命中。定义 `36,113`，调用 `136,150`，两条执行边均在 `consumeCompletion` 内。 |
| B03 | `rg -n -e 'FROM crawl_task' -e 'FROM crawl_round' -e 'FROM crawl_work' -e 'pageKey: null' src/server/waterfall/repository.js` | 0 命中。`rg -n -e 'pendingSet' -e 'SELECT \* FROM crawl_work' src/server/crawl src/server/waterfall/repository.js` 可沿 `waterfall/repository.js:217` 追到抓取侧 `gates.js:54`、`repository.js:176` 的原始行。 |
| B04 | `rg -n -e 'strict = null' -e 'strict = prefs.get' -e 'orderOf\(' src/server/waterfall/order.js src/server/similarity/runner.js` | 旧 `strict = null` 无命中。缺省读取 `order.js:20`，两次完成计算仍省略模式 `runner.js:73,77`。 |
| B05 | `rg -n -e 'let similarityDrive' -e '^\s*similarityDrive\s*=' -e 'similarityDomain\.drive' src/server/main.js` | 只有三处实例消费，`239,322,358`。 |
| B06 | `Test-Path src/server/waterfall/foundation.js`；`rg -n -e 'waterfall/foundation' -e 'return \{ read, drive' src tests` | `False`，旧 import 0 命中，两条返回分别为 `wiring/similarity.js:29,62`。 |
| B07 | `rg -n -e 'listRoundsByArtist' -e 'selectionListeners' -e 'displaySourceOf' src/server/similarity/runner.js src/server/similarity/repository.js src/web/main.js src/server/waterfall/view.js` | 0 命中。`rg -n 'subscribeSelectionChanged' src/web/main.js src/web/waterfall/similarity-session.js` 命中提供面 `main.js:57`、注入形参 `similarity-session.js:15`、唯一调用 `:242`。 |
| B08 | `rg -n -e 'ok=' -e 'not ok=' -e 'stats-complete' -e 'exit [01]' artifacts/B05/m5/build/run-e2e-1068.ps1` | `ok=1` 只命中 `7` 的旧故障注释。`97` 等到完整 stats，`120,138–139` 按报告判退出。 |

**复现范围。** 本席以 Node `--input-type=module -` 导入表列用例，分别运行候选与单点变异。JS 变异经 `node:module.registerHooks` 替换加载文本，B01／B05 结构断言用同进程 `node:fs` 读取替换。683 和 689 共用的集成夹具只在进程内换成 `DatabaseSync(':memory:')`，沿用完整迁移、产品仓库和接线。B05 仅选名称含「一个持有处」的用例，浏览器和真实进程留存结果分别取 `D:/tmp/r275-e2e-1068/results.json`、一审 r9 §2／§5。`Get-Content -Tail 8 D:/tmp/b05m5-r9-node-test-root2.log` 复核上游全量输出 `1189/1188/0/1`。

- B04 复现使用 `689-reordered-strict.test.js:14–75` 的真实仓库／runner 接线，卡片 1 设 `owned=1,present=0`，配对 `[1,4]`。执行 `WaterfallPage.vue:267–279`，让偏好 PUT 抛错，捕获刷新模式。将该 `lenient` 传入真实 `createWaterfallView.buildView`，分别注入无旧完成簇和本轮落库簇，得到表中序列和旗标。规则锚点为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F06.json:1` 的 GM-320，明确要求确实重排才提示已重排。
- B07 复现用 r3 与候选的 `bootstrap`，同用实际会话，Vue 与请求响应在内存注入。按 `[7]` 建基线、`[8]` 触发勾选补取、销毁后释放在途 `[9]` 响应，记录 `fetchSince` 的画师 ID。删注销返回体是第三次独立运行。补跑 `1068-selection-wiring` 2/2、`1068-out-of-scope` 1/1、`689-reorder-fact` 2/2。
- B08 复放执行脚本 `34–37,74–78,87–106,113–139`，在内存提供部分／完整报告与 runner 状态，捕获原判定的退出码。留存 JSON 的 SHA-256 为 `4f0213d2a783dda6f4582fe63dc6791b4dbb4cfe1e9e6091fc89cf272e443d85`，包含两个目标 spec。`D:/tmp/b05m5-r9-e2e-noscroll.log` 中两条 688 变异红，`D:/tmp/b05m5-r9-e2e-noanchor.log` 中 1068 变异红。

## §3 增量面四子条

逐文件比对已验哈希的 r3 副本。`R3_BASELINE_UNVERIFIED []`、`ADDED_EXTENDS_OR_STATE_TAG []`、`NEW_TOP_LET_VAR 0`。新增 Map／Set 都在工厂、单次调用或用例里。服务端 `main.js` 的存量模块级变量与浏览器原有装配保持在本轮范围以外。以下源文件逐个按移走该模块所负责的问题检验其产出。

| 源模块 | 导出／消费边与职责共灭判定 | 状态与读写方 |
|---|---|---|
| `server/crawl/artist-round-repository.js` | 由 `crawl/repository.js:315` 汇出。相似装配读取关联轮和结算三条件，瀑布流读取补回历史及尝试／发布事实。移走「按画师查抓取轮次」会消去这些轮次事实，新增 `artistOfWork` 仍独立供准入定位画师，新增输出与原职责不共灭，归 B03。 | 注入 `one/all` 读库，无模块级可变状态。 |
| `server/main.js` | 入口无导出。移走进程组合与启动，域装配、HTTP 装配及启动恢复均失去用途。用相似域的公开实例，经 `rounds.js:52`、`http/routes.js` 至瀑布流路由和启动链消费。 | 删除全局 `similarityDrive` 回填，唯一实例字段供三处读取，见 B05。 |
| `server/similarity/admission.js` | `wiring/similarity.js:37–43,58` 和准入测试调用工厂。移走准入页必要对处理，预热与逐对收据失去用途。通过注入函数消费候选、画师与执行器。 | `pages`、`pairs` 属单次处理，按注入执行器写配对。 |
| `server/similarity/repository.js` | 装配把同一持久面交给 `runner`、`executor`、`read`，本轮唯一新增范围参数只供 runner 的运行／恢复使用。移走相似域持久事实，轮次、页、簇、完成游标和配对读写一并失去用途。配对复用仍经已有存储接口。 | 写者是执行器与 runner 经仓库事务，读取方为 runner、executor、read；无进程全局可变缓存。 |
| `server/similarity/runner.js` | 装配订阅配对完成，`drive` 调 `startForSelection`、`runPending`、`resume`。移走相似轮推进，三项同行为共灭。只经仓库选 running 范围、经排序口取可见序，模式分叉见 B04。 | `inFlight` 属 runner 实例，`runRoundOnce` 负责查、加及 `finally` 删除；持久化经仓库。 |
| `server/waterfall/domain.js` | `server/main.js`、瀑布流夹具与 689 HTTP 测试使用；移走瀑布流装配，仓库、排序、视图及延迟相似读面都失去用途。`view`、路由和下游组合通过返回签名取能力。`priority` 的多余注入归 B07。 | 构造实例只在工厂内持有，视图读面为 getter。 |
| `server/waterfall/order.js` | `domain.js:30–37`、view 和 runner 消费 `orderKeys`。移走可见全序，展示源卡片、排序键和簇排序结果一同失去用途。偏好通过正式 `get` 读取。 | 卡片列表、页键 Map 均为调用级，仓库、偏好和边界标记只读。 |
| `server/waterfall/repository.js` | `view`／HTTP 读取卡片与本地图像，排序取卡片、日期及补回，DPY 取页集与时间，相似域取已发布卡片、候选页和画师。移走瀑布流作品页投影，卡片、预览、展示时间及页投影消失。仅供相似准入的作品归属转发仍可独立存在。候选新增读存储行字段，归 B03。 | 页身份 Map 与文件索引为调用级，抓取状态经注入读面读，仓库无模块级可变状态。 |
| `server/waterfall/view.js` | 装配与 668/689 单测调用工厂，`waterfall/routes.js:31,47,60,77` 消费三个入口。移走冻结视图，建视图和跳页共灭，原有定位本地文件仍是独立输出，本轮未动。此次展示来源取排序输出，删除形参后留下调用面问题 B07。 | 冻结存储归视图实例，`buildView` 冻结、`seekPage` 读取，邻层只调用导出函数。 |
| `server/wiring/similarity.js` | `server/main.js:224` 和五个改接用例消费工厂。移走相似域组合，HTTP／瀑布流读面与进入／关轮／恢复驱动共灭。读面与驱动各有生产调用，内部实例已移出返回对象。装配出口重复见 B06。 | 仓库、执行器及 runner 为一次构造，订阅者经公开 `runPending` 访问，无全局状态。 |
| `server/waterfall/foundation.js` | 已删除。r3 唯一调用为 689 HTTP 测试，现已改用与入口一致的 `createWaterfallDomain`。模块、公开面与 import 同时消失。 | 无存续状态。 |
| `web/main.js` | 入口无导出。移走根实例启动与挂载，Vue 装配、勾选桥与 SSE／退出连接都失去用途。会话经工厂与事件接口连接，注销返回面无读者见 B07。 | `selection`、`selectionKnown`、单槽均属 `bootstrap`，`syncSelection` 写范围、会话回调读取、`beforeDestroy` 清槽。 |
| `web/waterfall/similarity-session.js` | `web/main.js` 使用启停，`shell/stream-wiring.js:14` 转发 SSE，`WaterfallPage.vue:171` 消费应用订阅。移走完成事实的会话消费，启停、事件、订阅、补取、通知和游标全部失去用途。 | 队列、计时器、游标缓存及订阅归会话，事件与勾选触发推进，`consumeCompletion` 提交，`stop` 清理计时器。外部经注入订阅、选集、存储与通知访问。 |
| `web/waterfall/WaterfallPage.vue` | 瀑布流路由组件。移走瀑布流浏览页面，筛选、快照、导航、锚点和完成消费都失去用途。B01 改动走组件方法和 HTTP 载荷。B04 扩展检查合法筛选事件与后端选择谓词。 | `wf` 经已有 shell store 接口读写，订阅解绑归组件实例，`keepPosition` 属单次调用。 |

测试模块全部只向测试运行器注册用例，跨模块通过公开工厂、测试夹具或 HTTP／SSE。下表逐个列出移走问题后共同失效的输出。表内模块级路径、输入或夹具是固定测试数据。闭包、实例、数据库由各用例／夹具持有。

| 测试模块 | 移走的问题与失效的断言 | 状态 |
|---|---|---|
| `integration/server/drive-single-holder.test.js` | 相似驱动进入真实进程的装配与生命周期。移走装配，单实例源断言、进程启动与退出端点断言失效。 | 子进程、夹具目录与日志在用例内构造及清理。 |
| `integration/waterfall/683-admitted-pages-identity.test.js` | 准入候选的页身份。移走候选页投影，P 多页必要对、P 未就绪、Y 单图及已发布去重断言共灭。 | 库及调用记录按用例持有。 |
| `integration/waterfall/683-artist-of-crawl-work.test.js` | 抓取登记给准入提供画师归属。移走归属读面，待发布／已发布／跨轮及准入链断言共灭。 | 库和抓取种子按用例持有。 |
| `unit/similarity/686-running-scope-single-source.test.js` | 运行轮范围。移走范围查询，数据库筛选与 runner 委托断言共灭。 | 库与调用记录按用例持有。 |
| `unit/similarity/689-reordered-strict.test.js` | 当前筛选下的重排判定。移走可见顺序比较，真假事件、落库及视图／runner 对照共灭。原用例只覆盖请求和持久模式相同，见 B04。 | 库、卡片和事件按用例持有。 |
| `unit/waterfall/1041-verify-retry.test.js` | 失败到成功的完成事实消费。移走核证后重试，拦截未证实事实及防重复提交断言共灭。 | 会话记录与模拟存储归 `setup()` 调用。 |
| `unit/waterfall/668-display-source-authority.test.js` | 视图消费排序出料的展示源。移走展示源投影，来源一致性断言失效。 | 卡片与投影视图按用例持有。 |
| `unit/web/688-refresh-body.test.js` | 刷新请求的锚点语义。移走请求构造，锚字段、两回顶入口、普通刷新及锚点求值断言共灭。 | 固定源码文本与固定组件桩；无写方。 |
| `e2e/waterfall/688-completion-rescroll.spec.js` | 整轮完成后回全流顶部。移走完成刷新，两旗标回顶与跨页无锚断言共灭。 | 既有 Playwright suite 夹具在 `beforeAll/afterAll` 创建与收尾，本轮新增调用记录归用例。 |
| `integration/similarity/684-round-complete-once.test.js` | 相似轮完成幂等。移走完成迁移，4/5/6 卡监听推进、重启恢复与完成序断言共灭。 | 数据库与事件归各用例工厂。 |
| `integration/similarity/689-http-sse-contract.test.js` | 相似完成事实经 HTTP／SSE 交付并被消费。移走该交付，读路由、独立事件与有无订阅时的消费断言共灭。实跑 2/2。 | 服务、存储、事件与会话归各用例。 |
| `unit/similarity/681-comparator-production.test.js` | 生产注入比较器。移走真实比较器接线，跨图比较结果断言失效。实跑 1/1。 | 数据库、图像与域归用例。 |
| `unit/similarity/683-runner-null.test.js` | 无封面供货时的装配边界。移走该路径，读面可用、公开字段及驱动空转断言共灭。 | 数据库与域归用例。 |
| `unit/similarity/684-artist-settle.test.js` | 画师内的结算范围。移走按画师结算，同轮其他画师不阻塞的断言失效。实跑 1/1。 | 数据库、图像、域和事件归用例。 |

第 29 项 `run-e2e-1068.ps1` 为发布前浏览器门禁入口。移走该门禁，构建、目标用例运行、等待报告和判退出共同失效。脚本变量归一次调用，输出为本地进程结果。该项扩面限于 B08、1068 用例计数和现有运行记录。其余扩面限于上述生产调用边、夹具和相同义务的用例。以派单确定的增量资格出结论。

## §4 观察项（非阻断）

- **O-01** `WaterfallPage.vue` 实测 19,886 B，距 20,000 B 上限 114 B。
- **O-02** `D:/tmp/b05m5-r9-e2e-green.log` 虽带 `green` 文件名，原文是 `deadline / no parsable JSON report`。B08 的通过证据使用较晚留存 JSON 与一审 r9 §5 的成功记录，两个日志分别对应不同运行。此次 ACL 复核确认当前权限，历史失败原因采用主控记录。
