# B09 施工二审全量 r8

## §0 对象与指纹

- 全量终局闸。对象为 seq 522—526、N01—N13、B09 服务端与 Web、共享来源目录和侧栏入口。一审 r17 与整改 r9—r15 用作定位索引。规则回原件，行为以本轮运行与源码为证。
- 候选固定于 `D:/tmp/b09-second-r8-independent/`。B09 与侧栏清单 82 件，9373 B，SHA-256 `80c6a2476420d7e6ddd613778618ff423968c394d91ba6d6bc74d29cd7e1180e`。重算 `Get-FileHash D:/tmp/b09-second-r8-independent/manifest.tsv`。
- `src/web/artist-panel/ArtistPanel.vue` 19955 B，SHA-256 `88075c9fd8c31e2c0a0bec1ef0dbcb5cb33fc80178d48b76349248ea6a4bf95c`。同目录 `PanelHeader.vue` 5759 B。相对 r7 冻结候选，差异为 ArtistPanel 及 5 个 525 用例文件。
- 仓内写入面为本报告。单测、集成测试及仓外探针取证。

## §1 逐条实测

### N01—N13

下表 `forms.mjs`、`ownership.mjs`、`lifecycle.mjs`、`scope.mjs` 均用 `node D:/tmp/b09-second-r8-independent/<文件>` 执行。前三个探针使用真实 Vue 2 的生命周期及 tick、候选组件方法、真实 store 和点击事件。HTTP 响应及滚动受控。恢复探针使用真实 SQLite 重开及本机 HTTP。

| 项 | 判定与证据 |
|---|---|
| N01 | **闭合。** 补列授权见 `D:/tmp/b09r8.md:24` 及 `body-b09-r8.md:5`。共享 JSON 和 JS 与 r7 字节一致，顺序与标签由 `src/shared/misc-search-sources.json:1–5` 单处声明，`sources.js:5–9`、`result-model.js:15,59–69` 各消费投影。重跑 `522-single-source-catalog.test.js` 两条通过。 |
| N02 | **原范围问题闭合。** `D:/tmp/b09r9fix.md:20` 单文件授权，r14／r15 正文另见 `D:/tmp/b09fx14.md:20`、`b09fx15.md:20`。r7→r8 字节差仅 `ArtistPanel.vue` 和五个 525 用例，`PanelHeader.vue` 及同目录其余文件未动。本轮异常退出及草稿恢复虽在同一文件内，行为回归独立见 N14。 |
| N03 | **闭合。** `ArtistPanel.vue:167–173,355–383` 的成功零结果保持 ready，`EmptyState.vue:6–19,47–51` 的 no-match 提供「清空搜索」。本轮复跑 `525-artist-focus.test.js`，包括成功零结果与失败后重试，8/8。G530 原件 4651–4655。 |
| N04 | **闭合。** `restoreSearch` 在 `ArtistPanel.vue:389–395` 从普通词恢复，`focusId` 默认 null。实跑 `lifecycle.mjs`，普通重开 Y:888 → `focusId:null,focused:[3]`，Y:777 → `focusId:null,focused:[2]`。保留旧查看对象的定向用例也通过。 |
| N05 | **闭合。** `advance.js:29,84` 始终回数组，`MiscSearchPage.vue:225` 直接展开，`rg -n 'touchedImageIds\s*\?\?' src/web/misc-search` 无命中。`526-misc-search-restore-advance.test.js` 3/3，与本轮定向同候选。 |
| N06 | **闭合。** `App.vue:24–25` 的 v-if、`ArtistPanel.vue:235–260` 的订阅生命周期和 `artist-focus.js:9–17` 的 Vue tick 交付。实跑 `lifecycle.mjs`，关闭态点击交付一次，同 flush 两次点击 `seen:[1,2]`，普通重开无旧意图，7 次挂载后 `oldSubscribersCalled:0`。显式关掉尚未挂载的侧栏后取消交付。 |
| N07 | **闭合。** 定位事件词的缺省只在 `open-artist.js:9`，`artist-focus.js:14–17` 原样交付，`rg -n 'next\.term\|takeArtistFocusIntent\|setArtistFocusIntent' src/web/misc-search` 无命中。`lifecycle.mjs` 的词与 ID 均按本次点击抵达。 |
| N08 | **闭合。** `ArtistPanel.vue:309–351`，`ownership.mjs` 连发 #1 / #2，#2 先成功，#1 晚失败和晚成功两组均为 `focusId:2,hits:[2],error:"",busy:false`。 |
| N09 | **闭合。** `open-artist.js:9–16` 与 `ArtistPanel.vue:312–314,397–399`。实跑 `ownership.mjs`，已开侧栏切 Y:999，发起和手动重试各一次，均为 `GET /api/artist-panel?q=Y%3A999`，目标 `focusId:null`。 |
| N10 | **闭合。** `ArtistPanel.vue:309–311,316–330,385–387`。实跑 `ownership.mjs`，清空后旧成功和旧失败均 `rawHits:null,error:"",busy:false`，立即再搜时旧请求结束仍 `busy:true` 直至新请求完成，空闲清空后重开 `networkDelta:0,focusId:null`。 |
| N11 | **闭合。** `ArtistPanel.vue:312–314,389–395` 挂载前已交付点击即跳过恢复。实跑 `forms.mjs`，关闭侧栏时点击未登记入口仅一次 `GET /api/artist-panel?q=Y%3A999`。 |
| N12 | **闭合。** `ArtistPanel.vue:277–351`，`beginSearch` 是生产唯一递增点。实跑 `forms.mjs`，旧 URL 候选及旧 URL 拒绝到达时均 `identify:null,error:"",busy:true`，新 Y:888 完成才退出忙态。URL 后清空且旧候选到达，仍无候选。 |
| N13 | **指定重试反例闭合。** `ArtistPanel.vue:272–275,397–399`。独立 `forms.mjs`，合法不可达 `https://example.invalid/artist` 初次及重试均 `POST /api/identify`，body 保持原 URL，两次错误均为 `识别失败（upstream_unreachable）`；形似 URL 但非法的 `https://` 初次及重试均 `GET /api/artist-panel?q=https%3A%2F%2F`，最终成功空集。不可达由受控响应模拟。 |

### 形态、交错与入口

- `rg -n 'asHttpUrl|identifyByUrl\(|this\.submit\(' src/web/artist-panel`。唯一实际形态判断在 `ArtistPanel.vue:274`，`panel-model.js:8` 提供 URL 解析。提交 :268–270、重试 :397–399、挂载恢复 :389–395、异常退出 :438–441 均调用统一分派。B09 点击 :312–314 也进入同一分派。
- `forms.mjs` 连续提交名称→URL，旧名称先回时保持 `busy:true,hits:null`，随后保留本次 URL 候选。URL→名称交错的旧候选和错误实测见 N12。URL 重试期间再提交 Y:888，旧重试最后回仍为 `hits:[3],identify:null,busy:false`。空词重试 `newCalls:0,refreshed:"refresh",busy:false,error:""`。
- 同一探针的草稿恢复和异常退出均观察到 `POST /api/identify`，详见 §2。
### 五 seq 全量证据

原件锚点均在 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`。以下用例全在本轮 154 条定向范围内。

| seq | 原件义务与本轮证据 |
|---|---|
| 522 | G543:4805–4816。库外目录只读逐图枚举并取内容指纹，父目录名不参与身份判定（`enumerate.js:41–61`、`wiring/misc-search.js:49–52`）。来源顺序及标签见 N01，`522-source-order.test.js` 验顺序、默认未接入与静态零外连。三站可注入并分别如实报告实际可用性。 |
| 523 | G544:4821–4829。`search-image.js:47–80` 按三站顺序，`verify.js:8–35` 只接受处于成功查询中的原创链接及稳定作者证据，冲突、转载及受限不提前结束。`523-stop-on-verified.test.js` 覆盖原创即停、转载继续、受限和错误有留痕。线上核实能力依赖真实供方，默认均未接入。 |
| 524 | G545:4833–4842。`group-results.js:7–29` 用来源限定 ID 分组，`result-model.js:18–129` 逐图给实际站点、原创、候选及冲突标签。`MiscGroupPanel.vue:19–45` 沿用 rowKey，`MiscImageRow.vue:7`、`MiscImageDetail.vue:8` 都用 `MiscThumb`。本轮跑 `524-group-by-artist`、`524-verified-evidence`、`524-misc-search-conflict-authority`、`524-misc-search-page-wiring` 及 `526-batch-persist.test.js:198,232` 的真实缩略图读面。UI 按服务端 verdict 标级，绑定冲突候选有实际消费者。 |
| 525 | G546:4846–4856。`view.js:13–64` 仅稳定身份匹配，`view-artist.js:7–50` 产出三态动作，`open-artist.js:6–17` 只把单次点击交给既有侧栏；`ArtistPanel.vue:355–383,516–517` 优先以点击 ID 定位，指向 `PanelList.vue:179` 的真实定位方法。525 同名与绑定冲突集成、缺目标不改指及失败重试均绿。未登记点击保持 `Y:777` 等来源限定；进的是既有单画师检索与核实入口，正式确认添加仍归 `@B03 seq 505`。跨入口误发识别请求仍阻断，见 N14。 |
| 526 | G547:4860–4869。`020_misc_search.sql` 与 `repository.js:132–159,178–227` 保存真实检查点及未决，批次代际阻断关闭后的晚写。真实 SQLite 关闭与查询交错、零处理、重开恢复均有 526 集成用例。独立 `scope.mjs` 续跑 `pending:["b.png"],verified:["b.png"],calls:["b.png"]`；同批接管 `before:2,after:2,scope:[4],verified:[],calls:[]`，落请求 `POST /batches → GET /batches/2?restore=1&scope=4`。 |

视觉规则以冻结原件 63–66 行为准。8 px 间距、4 px 圆角、2 px／4 px 标签边距与 .8 悬停透明度由 `524-misc-search-page-wiring.test.js:50–92` 实扫。可追溯例为 `MiscSearchPage.vue:268–289` 及 `MiscImageDetail.vue:63–95`，颜色与字值来自现有令牌及冻结样式块。本轮侧栏差异无 CSS 行。
## §2 阻断

1. **N14 · 草稿恢复自动请求主页识别。** `ArtistPanel.vue:247–250,263–275,389–395,438–441` 将尚未提交的输入草稿交给可外连的链接识别。D002 原件 `R275-GRILL-D002_用户裁决.json:9–14` 将异常自动清零的恢复限于普通名称条件，明确排除因此发起账号抓取、重试。实际识别处理器 `src/server/identity/identify.js:49–53,114–123` 对有效 URL 会调用 `httpGet`。重开侧栏也越过了 `PanelHeader.vue:34–51,100–102` 的用户提交边界。
   - 在探针目录实跑 `node D:/tmp/b09-second-r8-independent/draft-replay.mjs`。先输入 `https://example.invalid/artist`，从未提交。重开、异常清零回普通模式各得到一次 `POST /api/identify`，均携带该草稿 URL，末态 `error:"识别失败（upstream_unreachable）"`。将环境变量 `B09_BASELINE_PANEL` 设为 r7 副本的 `src/web/artist-panel/ArtistPanel.vue` 重跑，同两处仅发本地 `GET /api/artist-panel?q=https%3A%2F%2Fexample.invalid%2Fartist`，`error:""`。真实 fetch 由受控响应替代。另跑 `name-handoff.mjs`：无平台 UID 的可信画师按名称进入既有检索，若名称形似完整 URL，`view-artist.js:25` 与 `ArtistPanel.vue:312–314` 的实际消费从本地 GET 变为识别 POST。同一原因归 N14。
   - 同一个回归计一次。显式提交／手动重试的形态判断与请求归属均通过。需保留草稿恢复的普通检索语义与显式链接请求的触发边界。
2. **N15 · 普通查询重复整理同一个词。** `rg -n 'applySearch\(|trim\(' src/web/artist-panel/ArtistPanel.vue` 显示 `:273` 已执行 `String(text).trim()`，`:274` 传规范词给 `applySearch`，`:317` 又执行 `String(term).trim()`。生产唯一其他调用是 `:387` 固定空串。整理前后的边界已经由调用方保证。按最高要求 4 判阻断，与 N07 已闭合的跨模块第二次缺省分账。仅在仓外副本把第二次整理改为直接取入参，再跑 `forms.mjs` 得 `EXIT=0 SAME_OUTPUT=True ROWS=10`。
3. **N16 · 侧栏检索分派与列表投影的共灭边界未成立。** `panel-model.js:8–17` 的 `asHttpUrl` 只有 `ArtistPanel.vue:274` 这个生产消费者，用来选择是否执行主页识别。移走条目投影（`panel-model.js:37–108`，消费方 `ArtistPanel.vue:138–175,525–527`），完整 URL 判定仍有作用。反向移走链接识别，UID 匹配、排序、分组、异常定位和浮层行仍工作。当前被 B09 复用和扩面的提交分派还在 `ArtistPanel.vue:268–399` 内承担请求和异步结果归属，移走检索也不影响 :446–502 的勾选提交及浮层处理。这是独立于 N14 行为的模块边界缺陷。存量方案对离栏定时器的保留裁定（`ledger/legacy-remediation-plan.md:99`）仍适用。
## §3 观察

- B09 尚无 `fill.json`。`node tools/verify-batch-table.mjs B09` 实报 `SKIP T6 无 fill.json`、5 行待填，末行 `PASS BATCH-TABLE B09`。属回填项，独立于本轮阻断。三站真实供方、正式确认添加的边界见五 seq 表。
- 体积按 20000 B 钩子实算，`ArtistPanel.vue` 余 45 B。`python D:/tmp/b09-second-r8-independent/size-delta.py` 实报 `R7 19847 R8 19955 deleted-comment-bytes 379 projected-with-comments 20334`。删的是开头侧栏规则注释、检索分节标题及同源请求说明。逐块看差异，执行语句仍按原格式，未发现压缩或合并执行行、生成绕限与钩子改动。记录注释删减及余量。
- `restore-plan.js:19` 的 `batchNeedsRestore` 实际只有 `526-restore-plan.test.js` 测试消费者。生产侧 `repository.js:132–156` 只消费 `needsRestore`，两边使用同一逐图判定。公开面观察项。
- `stale-visible.mjs` 的 Alice 已成功、再提交 Bob 仍在途，得到 `current:"Bob",whilePending:true,hits:[2]`。r7 与 r8 输出相同，记录普通检索过渡期继续显示上次列表的既有行为。N08 所测的旧响应覆写另见 §1。

### Gate 实数

| Gate | 本轮命令与实际末行／计数 |
|---|---|
| B03 侧栏 | `rg --files tests/unit/web -g '*.test.js'` 按文件名匹配 `^(store\|panel-stream\|panel-selection\|artist-panel-model\|675-artist-scope\|525-.*\|526-misc-search-.*\|526-close-reload)\.test\.js$`，`node --test --test-timeout=60000 @files`。15 文件，`tests 51 / pass 51 / fail 0 / skipped 0`。 |
| B09 定向 | `rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'` 加 `rg --files tests/unit/web -g '52[2-6]-*.test.js'`，`node --test --test-timeout=60000 @files`。36 文件，`tests 154 / pass 154 / fail 0 / skipped 0`，退出 0。原始输出 `D:/tmp/b09-r8-targeted.txt`。 |
| 全量 unit＋integration | `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`。首跑 `1454 / 1451 / 2 / 1`（总数／通过／失败／跳过），两条 `588-redownload-triggers.test.js` 断言实得 0、预期 1，无登录夹具超时报错。单跑该文件 3/3；原命令原范围复跑 `1454 / 1453 / 0 / 1`，取消 0。首跑与复跑日志 `D:/tmp/b09-r8-unit-integration{,-retry}.tap.txt`，末行复跑 `duration_ms 59009.0353`。r7 裸命令曾计 1542，发现范围不同。 |
| 单文件体积 | `python D:/tmp/b09-second-r8-independent/inspect.py` 按钩子后缀在 `src,tests` 实扫 `SCANNED 725 COUNT 0`，最大 19992 B。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`。 |
| 批次计划 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。 |
| 排期 | `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| B09 对照表 | `node tools/verify-batch-table.mjs B09` → `PASS BATCH-TABLE B09`。 |
| 读者 | `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1306`。 |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-second-r8-independent/contract.json --seqs 522-526` → `SNAPSHOT modules=283 seq=71/5 missing=0 state=1`，输出在仓外。 |
| 迁移与候选 | `Get-FileHash` 对 r7 与 r8 副本的 `017_similarity.sql`、`018_dpy.sql`、`019_rescan_origin.sql`、`020_misc_search.sql` 分别回 `SAME=True`，无多余修缮迁移。候选 82 件活文件按字节数及 SHA 比对，`DRIFT=0`。 |
## §4 结构与五项表态

### 模块化四子条

1. **依赖接口通过。** 服务端组合根 `src/server/main.js:44,253` → `wiring/misc-search.js:5–12,24–46` → 领域模块。HTTP 由 `src/server/http/routes.js:27,113` 消费 `misc-search/routes.js:4–58`；领域无反向导入 HTTP、Vue。仓库不交出 SQL 行或事务帮助器，wiring 通过读取、状态更新、写回函数装配。Web 为 `App.vue:24–25,61` → 页面／侧栏 → 组件 props、事件与函数签名。侧栏定位生产跨模块边是 `open-artist.js:4,16` → `artist-focus.js:14` → `ArtistPanel.vue:96,239,259`。侧栏从 `store.js:101–139` 读公开会话键、写用 setter，与已批准契约 `ledger/legacy-remediation-plan.md:71,169–175` 一致。
2. **单一职责未通过。** 以源码导出和生产调用边为据逐问，N16 给出当前侧栏不能共灭的边界。下表模块名按目录归组。
3. **组合优先通过。** 对 B09 server／web、侧栏与 wiring 执行 `rg -n '\bextends\b'` 无命中。推进经 `createAdvance` 注入查询、哈希、落库与计数函数；路由／视图工厂及事件订阅同样通过组合接入。
4. **状态纪律通过。** 快照唯一持有者为 `artist-focus.js:4`。实际 Set 在 :7，登记/移除在 :9–11，发布遍历在 :14–17；组件创建订阅 :239、销毁退订 :259，生产发布者为 `open-artist.js:16`。没有模块级待领点击。序号与挂载消费标志均在组件 data（`ArtistPanel.vue:121–124`）；序号唯一写点 :309–311，响应与忙态守卫消费，标志 :313 写入、:391–393 读取并清除。恢复范围和展开键跟随页面实例。服务端 SQLite 写面受仓库约束，来源常量及内部判定集合运行期无写方。
5. **体积通过。** 实际 `CODE_COUNT=0`，组件 19955 B。字节核算及每处注释删减性质见 §3。

### 共灭与实际消费

| 模块 | 移走该问题时失效的输出和调用者 |
|---|---|
| 服务端 `enumerate.js:21,41`、`image-bytes.js:14,31` | 移走库外输入识别与指纹，枚举快照及当前指纹查询失效，均由 wiring 消费。移走逐图只读文件寻址，缩略读面以及同路径解析供推进、wiring 的输出一起失效。 |
| `sources.js:5–23`、`shared/misc-search-sources.js:4–14` | 移走站点目录，查询顺序、未接入来源实例、身份平台映射失效（wiring、search-image、view）。共享目录被服务端和 `result-model.js:15` 消费，其有序目录、ID、名称投影一起失效。 |
| `verify.js:26`、`search-image.js:47` | 移走单站核实等级，唯一输出及 `search-image.js:6` 对它的消费失效。移走单图顺序查询，逐站访问、停查、逐图结论一起失效，生产由 wiring 注入推进。 |
| `advance-plan.js:13,18`、`advance.js:13–84` | 移走批次可执行查询计划，待处理顺序和再查／失效决定都失效。消费者为 advance 与仓库进度投影。移走执行计划，推进调用、写回事务及触及图片 ID 的回执随之消失。生产执行边仅 wiring :33 装配及 :63 调用。 |
| `restore-plan.js:13–21`、`repository.js:39–227` | 移走恢复资格，逐图及测试中的集合聚合一起失效。移走杂图 SQLite 状态，供 wiring 的批次发现、恢复范围、代际、计数、读写与关闭结果一起失效。再查与恢复判定分别由独立函数提供。 |
| `group-results.js:25–32`、`view.js:13–64` | 移走分组，已核实组与各未决区失去结果分类来源，生产由 view 消费。移走四区读模型，视图给 wiring 的组、逐图证据和稳定身份动作一起失效。 |
| `wiring/misc-search.js:24–103`、`routes.js:4–58` | 移走 B09 域的装配，提供给既有路由的建批、发现、推进、读、缩略与关闭入口整体消失，推进业务独立留在 advance。移走 B09 HTTP 映射，这些同源路由处理器从组合路由表整体消失。 |
| `misc-search-api.js:14–56`、`page-restore.js:4–6`、`batch-close.js:4–12` | 移走 B09 同源请求，页面的建批、列表、推进、读、关闭及 `MiscThumb` 的地址构造一起失效。移走恢复发现或关闭刷新，各自只使 `MiscSearchPage.vue:163` 或 :233 的一个功能入口失效。 |
| `result-model.js:87–134`、`misc-search-labels.js:4–73`、`view-artist.js:44–50` | 移走杂图结果投影，页面消费的分区、逐图行、真实计数失效。移走结果文案，结果／动作消费者取不到同词表的状态、原因和标签。移走画师动作映射，三态动作一起失效，生产由 result-model 消费。 |
| `open-artist.js:6–17`、`artist-focus.js:9–17` | 移走进入既有侧栏的动作，页面的会话设置与本次交付一起失效。移走事件通讯，发布以及订阅／退订同时没有调用目的。 |
| `MiscSearchPage.vue:85–258` 与分区组件 | 移走杂图结果页，批次控制、复原、分区展现及点击交接从 App 消失。独立移走某一展示职责，`MiscGroupPanel` 的组展开和组动作、`MiscPendingZone` 待处理行、`MiscUndecidedZone` 未决行及核实入口各自一并消失，消费者都是页面。 |
| `MiscImageRow.vue:1–24`、`MiscImageDetail.vue:1–58`、`MiscThumb.vue:1–39`、`MiscCandidateList.vue:1–44` | 移走简行，分区失去该行的缩略图与选择事件；移走详情，页面失去逐站／候选证据与关闭详情事件；移走缩略，行和详情同失去加载及错误占位；移走候选证据，详情失去候选的链接、作者与冲突显示。 |
| 侧栏 `PanelHeader.vue:13–103`、`PanelList.vue:19–59,119–184`、`panel-selection.js` | 移走侧栏顶部交互，宿主失去输入、显隐及提交等头部事件；移走列表呈现，宿主失去行展示、可见范围、滚动与定位接口；移走勾选，PanelList 的选择集合与范围、宿主的写入一起失效。 |
| 侧栏展示子件 | `ArtistRow` 的行状态及选择事件随行移除（PanelList）；`EmptyState` 的状态、重试及清空随空态移除（PanelList）；`FastScroll` 的拖动条及位置事件随快滚移除（PanelList）；`SearchCandidates` 的证据、确认及收起随候选区移除（PanelList）。`ExceptionFilterBar`、`OtherSourcesPopover` 的筛选/浮层事件各随对应区域移除（ArtistPanel）；`RowStatus` 的状态展示及状态集合随行状态移除（ArtistRow）；`SourceButtons` 的账号按钮和标签由 ArtistRow／OtherSourcesPopover 消费；`SourceManagerModal` 随来源管理操作移除（App）。 |
| 侧栏 `ArtistPanel.vue`、`panel-model.js` | **未通过，见 N16。** 主组件通过 App 装入，各子件经事件接入。现有列表派生与主页识别都有真实调用者，移走其中一个业务问题时，另一个仍有独立运行入口。 |

### 最高要求

| 项 | 全量结论 |
|---|---|
| 1 功能完整 | **FAIL。** 522—526 都有本轮可运行覆盖，525 新分派使原本的普通草稿恢复或名称交接触发主页识别（N14）。 |
| 2 模块化 | **FAIL。** 单一职责 N16。接口依赖、组合、状态登记和体积各自通过，领域用例独立于 UI 实跑。 |
| 3 禁止补丁套补丁 | **PASS。** 020 作为唯一杂图迁移，017—019 字节不漂移。推进、识别序号、冲突判级及关闭去向各有一处权威实现；B09 只进入既有单画师流程。 |
| 4 禁止给不存在的东西加判定 | **FAIL。** 原 F08 的局部帮助器取消外露，路由与枚举不重复校验目录非空，不可达的禁用分支无回退。当前普通词已有上游规范化，仍重复整理（N15）。 |
| 5 修改空间 | **FAIL。** 来源顺序/标签、逐站证据、待办资格及关闭去向均有单一事实来源。当前需在同一个分派同时处理来源不同的用户动作，已造成普通草稿触发识别；同一检索词的规范化还要维护两处（N14／N15）。 |

**不具备 B09 批次第一段收口条件。** PASS 计 N01—N13 的指定复核，FAIL 计 §2 三个独立阻断。Gate、观察及同一缺陷触及的多个最高要求均不重复计票。运行口径为单测、集成和受控 Vue 探针。

B09_BUILD_REVIEW_SECOND: PASS 13 / FAIL 3
