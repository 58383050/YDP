B05M5_BUILD_REVIEW_SECOND: FAIL 2

## §1 结论

FAIL 2，M5 未达到终局收口。B04 在刷新响应丢失或被后来刷新抢先提交时漏报重排。B08 可把用例自己的 stdout 当作完整汇总提前判绿。N-01、N-02 与 B01–B03、B05–B07 的复核通过。

候选 `src/`、`tests/` 共 571 文件，按路径排序的 `path<TAB>SHA-256<TAB>bytes<LF>` 清单 SHA-256 `30016aade3e5c2464b55ff62cdc2b7d05140c780ebad729f54cd06e91684b9c2`。相对 r5 新增 3、修改 18、删除 0。门禁脚本 SHA-256 `1a6c94097a159cfd4816903c4fa22976e2e01a498caf427fb742d8ce4cfb8b21`，单独纳入审核。代码超 20,000 B 计数为 0。

## §2 三条阻断逐条

| 条目 | 结论 | 代码和独立运行证据 |
|---|---|---|
| B04 | 未闭合 | r5 的共享模式槽已消失。`server/main.js:224–234` 只交仓库和排序投影，`wiring/similarity.js:55` 直传 `orderKeys`，轮级仍经持久偏好计算。文档级在 `waterfall/snapshot.js:42–65` 按本 `viewId` 比较。真实双文档用例得到宽松 `false`、严格 `true`、轮级 `true`。`WaterfallPage.vue:324` 在应用响应后写，`similarity-session.js:138–155` 等待后读取。恢复 r12 的提前读取，`689-document-reorder.test.js` 由 4/4 变 2/4，两向对照分别实得 `false≠true` 与 `true≠false`。响应丢失／抢先提交仍破坏本次事实，见 §5。 |
| N-01 | 闭合 | `server/waterfall/repository.js:13–16` 的形参已去掉 `versions/availability/metadata` 三种覆写，直接使用域工厂。`rg -n -F 'createWaterfallRepository(' src tests` 只有该定义与 `domain.js:22` 真实装配。候选页、画师读面相关用例纳入 §3 的 17/17 实跑。 |
| N-02 | 闭合 | `platform/works/metadata.js:12–20,63` 在域内解析，公开 `tagsOf` 返回数组，`waterfall/repository.js:87–88` 只取数组。元数据、视图、路由合跑 23/23。进程内只把存储读取投影为 `tags_json AS encoded`，同步域内字段读取，黑名单用例仍 1/1。把 `tagsOf` 置空则同用例 0/1，证明消费链有效。 |

文档级与轮级的计算职责、数据与消费者已经区分。B04 残留在浏览器实际已提交版本与服务器刚生成版本脱节，以及通知读取了后来刷新写入的文档槽。两种复现均没有回退到轮级旗标。

## §3 B01—B08 全量逐条

| 条目 | 结论 | 代码与本轮证据 |
|---|---|---|
| B01 | 闭合 | `WaterfallPage.vue:281,290–314,341`，完成与主动筛选不含锚，普通刷新仍含锚。`688-refresh-body.test.js` 4/4，把完成调用改回默认保位后 3/4。独立原门禁的 688 两条及 1068 一条均通过，覆盖两种轮级旗标、第 2 页完成后落回无锚的第 1 页，以及后台跨页保位。 |
| B02 | 闭合（核证、重放、去重） | `similarity-session.js:53–101,115–155`，核证失败仍进 verify，只有 completed 事实能申请视图应用，提交经同一已消费集合。`1041-verify-retry` 2/2，绕过核证及删去重各独立 1/2。正常复跑 `1041-apply-result` 同绿。重试的旗标归 B04。 |
| B03 | 闭合 | `waterfall/repository.js:36–37,151–152,219–250` 经抓取导出读面及单点行投影生成候选页，P 多页保留 `p0/p1`，合法 Y 单页保留 `null`。`683-admitted-pages-identity` 五例和 `683-artist-of-crawl-work` 四例均通过，B01–B03 聚焦命令合计 17/17。 |
| B04 | 未闭合 | 正常双文档、首屏和稳定序均已覆盖，689 相关五文件合跑 15/15。带真实路由、真实快照和实际组件方法的独立反例仍报错，详见 §5。 |
| B05 | 闭合 | `server/main.js:224,242,325,361` 单一相似域实例驱动关轮、HTTP 和恢复。`drive-single-holder.test.js` 两例运行通过，含真实进程启动、读视图、关轮及退出。 |
| B06 | 闭合 | `foundation.js` 不存在、旧入口无命中，`wiring/similarity.js:63–64` 一次构造、一个 `{ read, drive }` 出口。`683-runner-null.test.js` 2/2，包含供货未就位的真实仓库分支及形态断言。 `689-http-sse-contract.test.js` 2/2。 |
| B07 | 闭合 | `similarity/runner.js:86,155` 共用仓库 running 范围；`web/main.js:54–69,101` 单一勾选槽；`waterfall/view.js:39–44` 消费排序投影的展示源，`domain.js:38–45` 无 view 的 `priority` 死参。`686-running-scope-single-source` 2/2、`668-display-source-authority` 1/1、`1068-selection-wiring` 2/2。B05–B07 聚焦合跑 9/9。 |
| B08 | 未闭合 | 原脚本运行可得到正确的 3/3，普通失败和跳过分别退出 1。第三条尚未完成时，只要先前日志里已有两个文件名，用例输出一行类似汇总的文字即可令 `:118,157–160,211–221` 误判，原版脚本实跑退出 0。见 §5。 |

M5 其余 seq 的取证按交付范围核对。124、125 仍归不涉及。675–682 的同画师、页键、簇定位、比较器和展示，用 `675-artist-scope`、`676-cluster-pages`、`677-cluster-time`、`680-cluster-placement`、`681-comparator-production` 与 `cluster.spec.js` 取证。683–687 的必要对、成轮、复用、结算和恢复，用 `683-entry-drive`、`684-round-complete-once`、`685-pair-reuse`、`686-crawl-settle-drive`、`687-resume-drive` 取证。751–761 对应 18 个命名测试文件，独立执行 `23 pass / 0 fail`，并复跑 `dpy.spec.js`。1041／1068 的消费、刷新、保位由上表和 `similarity-subscription.spec.js` 覆盖。上述 Node 用例在全量复跑中通过。封面与逐账号供货仍归 @B06，通知展示归 @B08，B04 的通知载荷属于本 M 审核。
## §4 增量面结构四条

逐文件核对导出与调用边。测试模块向测试运行器注册断言，测试状态归用例／夹具。下表的「移走」列按各模块实际用途判断输出是否共同失效。

| 文件 | 接口、移走的问题与输出 | 可变状态 |
|---|---|---|
| `src/server/main.js` | 进程入口无导出。移走启动和组合，HTTP、瀑布流、相似轮和恢复装配共灭。增量移除 `view` 注入，供排序、读面、驱动的输入仍为域导出对象。 | 无新增模块级持有者。 |
| `src/server/platform/works/metadata.js` | `tagsOf` 供瀑布流，`applyVisit/applyTagsFromVisit` 承载更新。移走元数据规则，标签投影和写入共灭；存储字段留在域内。 | 数据库事务内写入。 |
| `src/server/waterfall/repository.js` | 路由、排序、预览、相似和 DPY 通过仓库接口读页、发布和关系。移走瀑布流作品页投影，卡片、预览、来源日期、候选页及补回投影失去用途；原有画师归属转发可独立于作品页投影，本轮保持既有职责。新增标签依赖是 `tagsOf`，三个覆写形参已删。 | 工厂持有库接口，页集和去重集合归调用。 |
| `src/server/waterfall/snapshot.js` | `view.js` 直接消费 `freeze/seek/anchorByCurrent`；`clusterKey` 与 `orderChanged` 通过既有导出签名。移走冻结分页，视图构建、寻页、归页锚点和重建差异一起失效。 | `documents/nextId` 随快照工厂实例持有，`freeze` 更新，`seek` 只读。 |
| `src/server/waterfall/view.js` | 路由消费建视图和翻页。view 把有序卡片交给 `freeze`，读取它生成的重排行为，模式不再跨文档保存在 view。移走冻结视图，建视图和翻页失效。既有本地文件定位转发不随快照共灭，此分支未改。 | 无新增可变状态，删除 `currentStrict` 实例槽。 |
| `src/server/wiring/similarity.js` | `main.js` 和域测试消费工厂，构造读面和驱动。移走相似域组装，两面共同失效。完成排序经 `orderKeys` 签名调用，无 view 字段读写。 | 仓库、执行器、runner 为单次组装的实例。 |
| `src/web/main.js` | 无导出的页面入口。移走根装配，面板同步、会话、事件和退出连接共灭。`reorderedOf` 从 store 导出 getter 读页面值。 | 勾选槽在 `bootstrap` 内，初始化、同步与销毁路径持有。 |
| `src/web/shell/store.js` | 共享 UI 状态面，移走它则路由、瀑布流与壳层读写失去承载。新增值经 `setWaterfallOrderChanged` 唯一 setter，页面首屏与刷新共两处调用，`main.js:58` 一处业务读取。 | 使用既有 `store.js` 豁免持有者。单 setter 并不提供操作归属，B04 两个反例已验证不同请求何时写、会话何时读。 |
| `src/web/waterfall/WaterfallPage.vue` | 路由组件，移走网页瀑布流，筛选、刷新、翻页、锚点和完成消费都失去用途。锚求值经导出函数，重排行为沿 HTTP 结果和 store 传递。 | 组件实例持有 items 和订阅，页面经 store 接口写版本和顺序值。 |
| `src/web/waterfall/similarity-session.js` | 根装配与 SSE 模块驱动，页面订阅应用。移走完成事实消费，核证、重试、应用、去重、游标和通知均失去用途。事件处理不读取轮旗标，文档旗标经注入 getter。 | 队列、订阅集合、游标缓存和定时器均在单会话。`consumeCompletion` 提交，`stop` 清定时器。 |
| `src/web/waterfall/view-anchor.js` | 单导出 `visibleAnchorWorkId`，页组件唯一生产调用方。移走视口锚点求值，唯一输出失效。通过参数读 DOM。 | 无跨调用状态。 |
| `tests/e2e/waterfall/similarity-subscription.spec.js` | 移走相似完成事件驱动页面刷新，订阅、核证与真实刷新断言共灭。调用正式 HTTP 夹具和浏览器接口。 | 夹具与响应记录归本套用例。 |
| `tests/integration/similarity/689-http-sse-contract.test.js` | 移走真实完成事实交付，读路由、SSE 事件和订阅消费断言失效。 | 真库、服务器和会话归用例。 |
| `tests/integration/waterfall/689-document-reorder.test.js` | 移走文档快照顺序比较，双文档、稳定顺序、首屏基线断言共灭，轮级对照属于同一契约。 | 数据库、图像、文档和 runner 按夹具持有。 |
| `tests/integration/waterfall/routes.test.js` | 移走瀑布流路由协议，初始载荷、刷新与分页路径断言失效。通过正式 HTTP／fixture。 | 服务器、库与请求归用例。 |
| `tests/unit/platform/works-metadata.test.js` | 移走元数据表的业务读写，更新、保留、优先源和标签投影断言共灭。 | 持久化库与种子归测试。 |
| `tests/unit/similarity/689-reordered-strict.test.js` | 移走按模式比较的轮级排序，布尔结果、投影和落库对照共同失效。已删共享模式槽的旧断言。 | 数据库和比较输入归用例。 |
| `tests/unit/waterfall/689-reorder-fact.test.js` | 移走通知载荷取本文档事实，无参视图回调与真假旗标断言失效。 | 会话桩和记录归测试。 |
| `tests/unit/waterfall/similarity-session.test.js` | 移走会话完成消费，范围、应用结果、游标与通知断言共同失效。 | 事件、会话和内存存储按用例持有。 |
| `tests/unit/web/688-refresh-body.test.js` | 移走刷新锚点语义，请求体、回顶入口和锚点结构断言失效；通过固定源码读入断言。 | 源码数据固定，测试不持有产品状态。 |
| `tests/unit/web/689-document-reorder.test.js` | 移走本文档完成事实消费，双文档及提交前后时序断言共灭；调用会话公开面。 | 模拟响应与时序值均在用例形参和闭包。 |
| `artifacts/B05/m5/build/run-e2e-1068.ps1` | 移走浏览器门禁，构建、运行、读结果与退出判定均失去用途。产物走独立进程和日志；用例日志与 runner 结论共用信道，见 B08。 | 单次脚本调用持有进程、端口与日志状态。 |

组合优先与状态登记独立比较了 21 个增量文件与已验 r5 文件字节，`UNVERIFIED=[] / STRUCTURAL_MARKS=[]`，即未新增 `extends`、`@state-holder` 或顶层 `let/var`。本席生成的快照 `stateHolders=[]`，与新增字段落在既有 store、其它状态位于工厂和用例内相符。门禁脚本状态另按一次进程复核。

## §5 新引入问题

### B04 · 重试或并发覆盖让浏览器已换序而通知漏报

- 缺陷。`src/server/waterfall/snapshot.js:43–65` 在发送响应前以服务器当前版本为基线并替换快照。`src/web/waterfall/WaterfallPage.vue:304–324` 的刷新请求不携带浏览器已应用版本，且旧响应早退 `true` 时未写本次旗标。`src/web/waterfall/similarity-session.js:138–155` 读取页面共享槽中的最近一次值，无法把它限定到正在消费的完成操作。
- 复现。使用 `tests/integration/waterfall/689-document-reorder.test.js:43–108` 的真库、真比较器与真实域。以严格模式打开四卡文档，跑完 `1↔4` 的相似轮。将真实 `waterfall/routes.js:53–66` 连接到 `WaterfallPage.vue` 的 `applyView`、`refreshView` 与 `applySimilarityCompletion`，会话用实际 store 与 `reorderedOf`，采集通知参数。先用正常响应作对照。然后让第一次响应在服务端成功 freeze 后报传输错误，以同一完成事件触发重试。另一次对照保留首个响应，先让普通刷新返回，再释放首个响应。
- 期望 vs 实际。三次都从浏览器 `[1,2,3,4]` 应用到 `[2,3,1,4]`，轮级均为 `true`。正常运行 `v1→v2(true)`，通知 `[true]`。丢响应运行的第一次服务端 `v2(true)` 后，客户端仍 `v1`、通知 0、游标空。重试服务端返回 `v3(false)`，页面终于换序，通知 `[false]`、游标 `1`。抢先刷新运行由普通请求应用 `v3(false)`，迟到的 `v2(true)` 走早退，通知也为 `[false]`。实际换序应只发一次 `true`，独立探针 `node --input-type=module -` 对该断言退出 1，`actual=false expected=true`。
- 对应最高要求 1、5。违反 GM-320 的准确通知，也未将完成通知用的顺序事实与浏览器本次提交对应上。

### B08 · 用例 stdout 能伪装成门禁汇总

- 缺陷。`run-e2e-1068.ps1:107–134` 扫描混有用例日志的 stdout。`:157–160` 收到足够汇总数字立即定论，`:211–221` 仅查两个文件名曾在输出出现。真实逐例完成数不参与最终通过判断。
- 复现。只在本席临时副本的 `688-completion-rescroll.spec.js:92` 第三条用例开头加入 `console.log('  3 passed (1s)')`，延迟 3.5 秒后执行必失败断言 `expect(1).toBe(2)`。以原字节 PowerShell 脚本执行，两条先完成的用例自然使两个 spec 文件名均已存在。
- 期望 vs 实际。第三条在门禁判定时没给出 Playwright 整轮结果，应退出非 0。实得 stdout 只有 `ok 1`、`ok 2`、上述用例日志，脚本报 `summary-complete / passed=3 failed=0 skipped=0 flaky=0 / EXIT=0`，收尾杀掉 runner，第三条未执行到断言。两条未伪装的对照均正确判红，见 §6。
- 对应最高要求 1 与项目批次 gate 的实际全绿证据。用例日志可以代替真实测试结果，当前门禁不能证明三例全部通过。
## §6 gate 实跑

| 检查 | 本席输出 |
|---|---|
| `node --test` | 仓外副本的 `src/tests` 清单与候选一致。仓根口径含归档测试，`1199 tests / 1198 pass / 0 fail / 1 skipped / 0 cancelled`，退出 0。 |
| 单文件体积 | `src/tests` 按钩子扩展名统计 `>20000 B`，`CODE_COUNT=0`。`WaterfallPage.vue` 为 19,801 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1095`，退出 0。 |
| `node tools/export-contract.mjs --out <临时文件>` | `SNAPSHOT modules=228 seq=29/30 missing=2 state=0`，`missing seq: 124,125`，退出 0。临时快照 `stateHolders=[]`。 |
| 原样 e2e `run-e2e-1068.ps1` | 仓外哈希相同，`vite exit: 0`、`expected tests: 3`、`settled by: summary-complete`、`passed=3 failed=0 skipped=0 flaky=0`，退出 0。stdout 含 `ok 1/2/3` 及 `3 passed (8.6s)`。CIM 拒绝访问后正常降级。 |
| e2e 同脚本反例 | 正常失败 `passed=2 failed=1`，退出 1。`test.skip` 变体 `passed=2 skipped=1`，退出 1。用例先打印汇总形状再等待的反例为 `passed=3 failed=0`，退出 0，见 B08。 |
| 额外浏览器复核 | 仓外 `vite build` 后运行 `admission`、`cluster`、`dpy`、`similarity-subscription`，各 spec 使用自身的本地真 HTTP 夹具，复用项目 Chromium 配置并省去额外全局 webServer。`4 passed (5.8s)`，退出 0。 |

独立变异使用 Node 内存加载钩子，或使用只供本次运行的临时副本。工作区只落本报告。
## §7 观察项

- **O-01** `WaterfallPage.vue` 实测余 199 B，当前符合 20,000 B 上限。
- **O-02** 仓内 `dist/web/assets` 所有者实测为 `LAPTOP-1D4DKA43\CodexSandboxOffline`，本轮构建依据是仓外副本。
