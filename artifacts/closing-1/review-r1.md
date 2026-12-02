CLOSING1_AUDIT_R1_SUMMARY status=FAIL fail=8 warnings=3 batch=B04 seq=199,629,1033 targeted_pass=23 full_pass=2605 full_fail=0 full_skip=1

# CLOSING-1 跨批后端接线独立审核

## 候选与范围

基线为 `764d28003993ad89378434962b83891b2ab23121`。候选包含 36 个已修改后端文件、1 个新增后端文件、10 个新增测试文件、2 个已修改测试文件及 1 个测试夹具。对这 50 个 `src/`、`tests/` 文件按路径排序，以每行 `路径 SHA256` 生成清单，清单 SHA-256 为 `e65994b764f610183c017d8b331d01667c27f9655d150f3b15a35dd7d55e97ca`。已跟踪文件的 `git diff --binary | git hash-object --stdin` 首尾均为 `b0fc12d10c30b403f416d20065870a630799e461`。规则以 `ledger/rules.jsonl`、D001 和 `ledger/DECISION_LEDGER.md:40` 至 :53 为依据。

## 独立复跑

| 命令 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 2606`、`pass 2605`、`fail 0`、`skipped 1`、`duration_ms 473916.6701`。跳过项为端口候选全占用时无法构造的监听测试。日志 `D:/tmp/closing1-audit-full.log`。 |
| `$testpaths = @(git ls-files -m -o --exclude-standard -- tests \| Where-Object { $_ -match '\.test\.(m?js)$' }); node --test --test-concurrency=1 --test-reporter=spec @testpaths` | 10 份新增和 2 份修改测试全部复跑，23 项通过，0 失败。修改的 `platform/_fixture.js` 随 `refresh.test.js` 执行。 |
| `npm.cmd run build -- --outDir D:/tmp/r275-closing1-audit-build` | 退出 0，`747 modules transformed`，`built in 20.14s`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1850` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 个文件，536 条 G，ZIP 对照开启。 |
| `node tools/export-contract.mjs --out D:/tmp/closing1-audit-contract.json` | `modules=453 seq=260/30 missing=2 state=21`。默认范围缺 seq 124、125，二者在派单审核范围之外。 |
| `node tools/export-contract.mjs --out D:/tmp/closing1-audit-scoped-contract.json --seqs 199,629,1033,611,1053` | `modules=453 seq=260/5 missing=0 state=21`，SHA-256 `42B98B9D8060741FF6BEECDCB52E904973D2513587A2FC9CA26FAF5F39D71070`，与交付快照逐字节一致。 |
| `Get-ChildItem src,tests -Recurse -File` 后按钩子扩展名筛选，统计 `Length -gt 20000` | `CODE_FILES=1342 CODE_COUNT=0 CANDIDATE_FILES=50 CANDIDATE_CODE_COUNT=0 MAIN_BYTES=19936`。未筛扩展名时 `ALL_COUNT=2`，为 `pinyin-table.json` 266981 B 和 `tag-cn.json` 388749 B。 |
| `git diff --check` | 退出 0，无空白错误输出。 |

交付日志 `D:/tmp/closing-1-delivery-tests.log` 的实际尾部为 2606 项、2605 通过、0 失败、1 跳过，耗时 457291.1832 ms。SHA-256 为 `586FBCF7B7A65962C7B71040A75A14240B725EDEC6108E8DF266FCFAF71EA328`。统计与独立全仓复跑一致。日志本身未绑定源码指纹，审核采用同轮独立结果。

## 阻断项

### F-01 · 标签抓取作用域丢失

类别为需求义务失真，违反 seq 604／609／610／611 和最高要求 1，属 `REVIEW.md` §1.1。

- 生产启动与重扫从 `src/server/main.js:338` 把画师账号传给记录获取器。`src/server/platform/works/backfill.js:112` 收到 `targetUid`，在非 P 分支的 :125 调用 `client.fetchPosts({})`。Y、D 的适配器分别在 `src/server/platform/adapters/yandere.js:37` 和 `src/server/platform/adapters/danbooru.js:25` 用实际传入的 `tags` 限定目录。默认请求只取全站 20 条。此次新增路径把该列表的标签透传到 `backfill.js:131`，并在 `src/server/platform/works/metadata.js:22` 写入。请求作用域丢失使目标画师的合法作品可能根本未被访问，另一个画师的相同列表则在两个任务里都成为标签写入输入。
- 独立本地 HTTP 实测用真实 `createMoebooruClient` 和 `createRecordFetcher`，分别调用 `fetchAccountRecords('Y', 'artist-one')` 与 `fetchAccountRecords('Y', 'artist-two')`。实际输出为 `{"seen":["/post.json?limit=20","/post.json?limit=20"],"first":[["555",["artist:unrelated","test"]]],"second":[["555",["artist:unrelated","test"]]]}`。交付用例 `tests/integration/crawl/611-normal-visit-tags.test.mjs:17` 自行提供各来源返回值，未验证真实适配器收到画师范围。

### F-02 · 封面恢复后，候选配对没有续跑入口

类别为运行时状态卡死及需求义务缺失，违反 seq 1033 和本链 seq 637 的失败项续跑要求，属最高要求 1 和 `REVIEW.md` §1.1／§1.5。

- `src/server/wiring/crawl-engine.js:31` 至 :36 接通生产提供方。`src/server/similarity/admission.js:9` 至 :17 将封面暂缺的必要配对返回为失败，`src/server/crawl/engine.js:101` 至 :111 写失败回执。该任务仍在 `engine.js:162` 至 :168 进入 `done`，:210 至 :221 的排程只认待跑及失败任务。封面后台重试变为可用后，经 `src/server/wiring/cover-domain.js:27`、`src/server/main.js:350` 只发封面事件，抓取域没有用它推进该失败回执。普通相似轮也无法从该失败回执补写抓取发布事实。`engine.js:195` 仅在另一执行任务结算后重看门槛。
- 独立 SQLite 探针使用 `createCrawlEngineWiring`、`createSimilarityDomain`、`createCoverConnection`，连续送入两件真实准入作品。第二件首次取封面暂不可用时输出 `{"task":"done","round":"settling","works":["partial_released","gate_pending"],"pairs":0}`。让同一个供方恢复，读取 `coverState:"available"` 后复跑 `engine.runTasks()`，任务、轮次、作品和配对行全部保持上面的值。现有跨轮测试通过，覆盖的是人工构造第二轮重新访问同一作品后复用或成功兑现回执。

### F-03 · Pixiv 详情计数缺少可用的零值和 S04 消费

类别为需求义务缺失及跨层契约断裂，违反 seq 199／138 与最高要求 1，属 `REVIEW.md` §1.1／§1.2。

- `src/server/crawl/engine.js:51` 至 :56 在作品已完成配对且无版本变动时跳过当轮作品行。`src/server/crawl/counters.js:33` 至 :36 仅在已有 P 作品指标或有效详情计数大于零时创建指标。已知本轮只使用缓存且作品配对完成时，缺少作品行与正数事件是正常输入。尽管 `engine.js:130` 至 :136 已登记 P 参与，本支路返回的 P 指标缺席，`src/server/crawl/task-view.js:116` 和 :141 最终投影 `validDetail:null`。本轮已有真实 P 取数活动且联网有效数为零的场景被投影成未知。
- 独立 SQLite 探针以同一 PID 跑两轮。第一轮联网详情事实带 `onlineValidDetail:true`，正常走工作准入和成功配对，实际 `roundId:1,status:"done",P.validDetail:1`。第二轮输入同一已完成配对 PID 的缓存页事实，仅省去联网标记，实际 `roundId:2,status:"done",sources.P:undefined`，命令以 `sources.P ?? null` 输出 `"p":null`。交付用例把缓存和 1 个有效 PID 放在同一轮，未覆盖独立零值。
- `rg -n 'validDetail' src/web` 无匹配。任务进度组件 `src/web/dashboard/TaskSourceProgress.vue:119` 只枚举 `src/web/dashboard/labels.js:295` 的 `SOURCE_FIELDS`，最近一轮及成果页也只渲染既有字段，见 `src/web/dashboard/TaskLastRound.vue:116`、`src/web/dashboard/ResultsArtistGroups.vue:69`。后端正数已能计算，S04 的「成功取得有效详情的作品数」仍不可见。

### F-04 · 画师侧栏重扫状态与导航对象不一致

类别为跨层契约断裂及需求义务失真，违反 seq 629／120／121／123 与最高要求 1，属 `REVIEW.md` §1.1／§1.2。

- `src/server/crawl/artist-panel-read.js:34` 至 :36 把已持久化的队列编号拼成 `rescan:<id>` 后放入任务 id 字段。`src/web/artist-panel/RowStatus.vue:56` 至 :57 原样转为 S04 任务链接，`src/web/shell/routes.js:20` 只解析纯数字任务 ID。真实 SQLite 队列 + 路由函数实测输出 `{"queued":{"id":"rescan:1","state":"queued"},"href":"#/dashboard/task/rescan:1","parsed":{"page":"home"},"errorTarget":null}`。点击排队进度落回主页。失败投影也只给 `{ id, state }`，没有通知对象标识。`src/server/notifications/cards.js:31` 至 :34 用画师和失败类型合并 B04 卡，卡当前也无合法处理目标。需沿用 seq 121 对无合法处理目标的回退，不能把数字任务编号当成 F13 的报错对象。
- `src/server/crawl/engine.js:246` 至 :256 每次执行队列项另建轮次和任务。投影在 `artist-panel-read.js:13` 至 :36 枚举全部同画师全量任务，以时间比较猜测队列与任务对应关系，未使用已定义的提交／执行轮关系（`src/server/db/migrations/019_rescan_origin.sql:2` 至 :9）。用真实队列和执行器，第一次取数抛错、第二次成功后，输出 `{"attempts":2,"queue":[{"id":1,"status":"done"}],"afterSuccess":{"tasks":[{"id":1,"state":"retrying"}],"lastSuccessAt":1700000000009},"taskStates":[{"id":1,"status":"failed_retryable"},{"id":2,"status":"done"}]}`。同一次重扫已成功，侧栏仍显示重试。现有 HTTP 测试写入互不关联的队列、成功轮和失败任务，因此看不到这条链。

### F-05 · 抓取成功日期取自任务收尾状态，部分失败也被当成成功

类别为需求义务失真，违反 seq 74（G-CAND-80）与最高要求 1，属 `REVIEW.md` §1.1。

- `src/server/crawl/artist-panel-read.js:19` 至 :24 用任务 `done`、`updated_at > created_at` 和批次参与行推导日期。`src/server/crawl/engine.js:130` 在真实取数之前即记参与，:73 至 :74 允许把失败的 P 页留为待定，`src/server/platform/works/backfill.js:95` 至 :104 把取页失败交作业继续处理。调度器仍在 `src/server/crawl/scheduler.js:106` 写收尾时间。
- 一位仅绑定 P 来源的画师，目录请求成功返回唯一 PID，该 PID 的页请求返回 `http_500`。以实际记录获取器、任务执行器和投影实测输出 `{"taskStatus":"done","panel":{"tasks":[],"lastSuccessAt":1700000000007},"pageEvents":["page_facts_pending"]}`，未取得任何完整详情仍显示成功日期。另以同毫秒的合法空目录成功执行，任务 `done` 且创建和完成时间同为 1700000000000，投影 `lastSuccessAt:null`。时间大小只能辨别部分记录，不能支持报告中的 [选择] 作为成功依据。

### F-06 · A09 把健康库的普通恢复申请报成损坏

类别为需求义务失真，违反 seq 1053／1054（实际存在才出卡，按数据库真实状态重建）与最高要求 1，属 `REVIEW.md` §1.1。

- 正常模式中用户可由 `src/web/settings/BackupRestoreList.vue:30` 至 :33 主动恢复某份备份。生产 `src/server/backup/routes.js:77` 至 :82 写 marker 并发通知刷新。marker 参数是已选备份和申请时间，见 `src/server/backup/restore.js:56`，可以在健康库产生。`src/server/wiring/notification-domain.js:41` 读取该 marker，`src/server/notifications/cards.js:53` 把它与真实 `db_corrupt` 用 OR 合并，错误出「管理数据损坏待选备份」。已选备份和等待重启也与「待选」状态不同。
- 独立探针用内存库、真实 `createBackup` 和 `requestRestore({source:'backup_panel'})`，在写 marker 前后执行 `PRAGMA quick_check` 均得 `ok`。此前卡片 `[]`，之后实际返回 `{"code":"A09","zone":"important","label":"管理数据损坏待选备份","lastAt":43,"rank":3}`（摘取字段）。交付集成测试第 14 至 18 行直接手写 marker 并断言出现 A09，固定了这个误报。

### F-07 · 重启登记新抓取轮后，旧成果被无条件重开相似轮

类别为需求义务失真，违反 SUP-02 与最高要求 1，属 `REVIEW.md` §1.1。

- 启动在 `src/server/crawl/startup.js:11` 至 :17 登记本轮任务。瀑布流首屏 `src/server/waterfall/routes.js:30` 经 `src/server/similarity/drive.js:15` 至 :17 触发相似轮。生产关联号取该画师最新抓取任务轮，见 `src/server/wiring/similarity.js:66`，而 `src/server/similarity/round-store.js:73` 至 :85 按相同抓取轮 ID 搜索完成轮。新登记的抓取轮即使没有新增页或未做配对，也会绕过原成果复用。随后 `src/server/similarity/runner.js:163` 至 :165 发 `similarity-started` 并预热；生产预热经 `src/server/similarity/admission.js:20` 至 :23 调用封面供方，缓存不命中时会取图。旧页对命中仍可复用，但这不能阻止重复开轮及预热。
- 独立 SQLite 探针使用真实抓取仓储、相似存储、runner 和 drive。相同已完成抓取轮下重复进页时，`events:[]`、`coverCalls:0`。然后为同一画师登记并结算第二个抓取轮，页面集保持完全相同，再进页得到 `{"prior":1,"next":2,"events":["similarity-started","similarity-complete"],"coverCalls":1,"rounds":[{"id":1,"status":"completed","related_round_id":1},{"id":2,"status":"completed","related_round_id":2}]}`（摘取字段）。预热调用计数为探针接缝计数，未连接外站。交付 SUP-02 用例在同一个 `relatedRoundId:null` 上直接调用存储，未走生产启动登记和进页。

### F-08 · Pixiv 取数与补捞写库同处一个模块，生产消费独立

类别为单一职责违规，违反最高要求 2，属 `REVIEW.md` §1.3。

- `src/server/platform/works/backfill.js:9` 至 :40 的 `createBackfill` 负责已取得记录的准入写库和补捞统计。`backfill.js:48` 至 :140 的 `createRecordFetcher` 只负责平台在线取数，本轮新增 Pixiv 详情资格和跨源标签投影在此分支。两组导出通过参数交互，没有实现依赖。
- `rg -n 'createBackfill\(|createRecordFetcher\(|runBackfill\(' src/server` 核对独立消费方。`src/server/main.js:113` 装配前者，`src/server/platform/authorization.js:48` 和 `src/server/platform/refresh.js:87` 消费它入库。`main.js:148` 单独装配后者，:338 给日常抓取独立使用，`refresh.js:86` 也在入库调用前单独用它取详情。去掉「历史补捞写库」后，正常抓取仍需平台记录获取，新增的 seq 199 资格输出仍能独立消费，两个导出不共灭。本轮扩大了现存混合职责。

## 其余核查与观察

### 五簇核查的其余结果

| 义务 | 证据及结论 |
| --- | --- |
| 604／609／610／611／613、514／515／516 | 已取得且带标签的记录进入 `src/server/platform/works/metadata.js:18` 至 :24 的统一事务，:64 至 :77 按保存后的 `tag` 序选择单一来源；未带字段时走既有准入。真实永久失效可由 :71 排除，优先级或失效状态本身未触发标签重抓或重写，正常再访问时才整体覆盖。611 新集成验证排序后的标签结果、作品和下载任务数。生产 UI 仍用 `src/web/shell/settings-extension/SourcePrioritySection.vue:180` 的 PUT，原执行派单明确要求 POST 验收。两种方法在 `src/server/settings/routes.js:15`、:29 至 :36 进入同一保存事务。独立复跑 `node --test --test-concurrency=1 --test-reporter=spec tests/integration/settings/515-save-takes-effect.test.mjs tests/integration/crawl/gates-flow.test.js` 为 9 通过、0 失败，包含真实应用保存后读取顺序及失败回滚。画师取数缺陷见 F-01。 |
| 1033 | `src/server/main.js:328` 至 :330 注入真实供方，`src/server/http/routes.js:137` 连接生成器，逐对执行串行调用 `executor.ensure`，它在 `src/server/similarity/executor.js:12` 先读已完成页对。新集成证实两张封面在作品发布前取得、写一条相似事实并放行两个作品。跨轮正常复用由 `engine-egress.test.js` 的「1033 复用」验证，第二次比对调用为零。具体失败续跑见 F-02。 |
| 199 | 新增 unit 和 integration 实际验证完整在线数据计入、重复 PID 去重、缺页字段、页数不符和混合轮缓存排除。真实 Pixiv 适配器在 `src/server/platform/adapters/pixiv.js:93` 核对详情 PID，`src/server/platform/works/backfill.js:64` 至 :67 核对页数、原图地址字段和正整数宽高；`src/server/crawl/task-event-repository.js:43` 至 :50 按轮／画师聚合不同 PID。零值与 S04 消费见 F-03。 |
| 629／74／465、120／121／123 | `src/server/http/routes.js:155` 至 :158 注入实际 SQLite 抓取投影与启用来源。629 HTTP 用例实跑，确认启用的 X 分组出现、禁用的 Q 分组不出现。无新选项时，既有面板调用由可选注入保持原响应形状。真实重扫状态、导航和日期问题见 F-04／F-05。 |
| 1053／1054、SUP-01／SUP-02 | A09 在重要区取第 4 位，A01 经既有客户端合并。新增排序用例实跑。正常模式选中状态写入通过 `src/server/identity/routes.js:31` 发身份事件，`src/web/shell/stream-wiring.js:39` 触发刷新；取消勾选后徽标重评测试通过。持久相似轮推进由 `src/server/similarity/round-store.js:158` 的 running 查找控制，继续执行并发完成事件，已有的是否重排字段经 `runner.js:150` 与 `src/web/shell/notification-text.js:44` 保留。SUP-01 的 SQLite 后台用例和 Web 徽标用例均实跑。A09 事实来源、SUP-02 跨重启范围见 F-06／F-07。 |

补充命令 `node --test --test-concurrency=1 --test-reporter=spec tests/integration/crawl/engine-egress.test.js tests/unit/crawl/755-rescan-origin.test.js tests/unit/web/1053-similarity-important-order.test.js tests/unit/web/516-source-priority-moves.test.mjs` 退出 0，6 通过、0 失败。

### 模块、状态与入口核对

- 按归属快照逐一核对本轮新 import 和直接调用。抓取通过组合根调用封面、相似度的公开函数。瀑布流注入抓取作品归属接口，封面消费者使用已发布或已准入事实。画师面板读抓取侧导出的来源分类及注入投影。恢复路由使用通知域导出的 feed 与卡片生成函数，通知域没有反向导入恢复或抓取。未发现本轮新增依赖环或跨域私有字段读写。模块职责的具体违规见 F-08。
- `git diff --unified=0 -- src tests` 检查新增声明，并直接检查未跟踪的 `src/server/crawl/artist-panel-read.js`。新增 map、变量均为实例或调用局部；封面生成器连接仍由已有 `src/server/cover/similarity-provider.js:1` 的 `@state-holder` 承载。快照 21 条登记，新增 `extends=0`，未发现新增未登记模块级可变状态。
- 标签选择继续由 `createPriorityResolver` 决定，以同一写者保存；合格详情去重由事件仓储统一执行；备份 marker 只在 `src/server/backup/restore.js:16` 解析，:30 的路径投影有备份保留和启动恢复两个生产读取方。POST／PUT 有同一保存处理面与明确调用要求。已核对路由、读面和注入函数的直接消费者，未发现其他重复业务实现或仅供测试使用的新公开面。

### 观察项

- **W-01 · 仓库级文件筛查口径。** 扩展名检查覆盖 1576 个已跟踪及非忽略文件，另有 7 个同后缀大文件。包括 5 个只读原件或视觉资料、已跟踪的 B05 构建取证脚本 `artifacts/B05/m5/build/r32-scratch.mjs`（20531 B）和目前未跟踪且在本批候选范围外的 `artifacts/B05/m5/r10-apply.mjs`（32348 B）。本轮 50 个候选文件超限数为零。后一个脚本不属于此派单交付物，把它列入待提交集会碰到钩子的扩展名限额。
- **W-02 · 活动来源主页和损坏模式的显示证据边界。** 465 的后端真实账号分组已有 HTTP 证据。`src/web/artist-panel/OtherSourcesPopover.vue:24` 只给有 `homepageUrl` 的记录出链接，`src/server/artist-panel/query.js:37` 不产出这个字段，实际低频来源主页访问未得到证实。损坏模式的通知 feed 已供 HTTP，`src/web/main.js:51` 至 :56 仅挂载恢复页，现有恢复页没有加载 F13。观察项限定为派单后端交付之外的页面读面。
- **W-03 · 构建提示。** Sass 依赖使用过时导入/API，Vite 报生成包超过 500 kB。构建退出 0，源代码体积按上表核对。

CLOSING1_AUDIT_R1: FAIL
