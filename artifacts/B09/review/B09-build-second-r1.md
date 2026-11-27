## §1 结论

B09_BUILD_REVIEW_SECOND: PASS 5 / FAIL 10

PASS 计五个整改项 R1／R2／R4／R5／N2，均经独立红→绿。FAIL 计 §9 的十个全量阻断。B09 定向用例 61/61，完整 `node --test` 1340 条、1339 通过、0 失败、1 跳过，体积与四校验器均绿。主要功能缺段集中在逐图证据、画师定位、未决恢复与关闭后留存。原件明确要求缩略图，仍归 seq 524。

## §2 五 seq 逐条

规则位置均指需求原件 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`。五个摘录与原件的规则数组逐字相同，总计 32 个义务段。以下按原件段序列出落点，测试文件清单与总数见 §8。

### 522 · G-CAND-543（4809–4816）

1. 库外目录独立输入，`enumerate.js:41–61` 用用户指定目录，不依赖正式图库路径。526 HTTP 建批用例使用外部临时目录。
2. 逐图的相对路径和指纹经 `020_misc_search.sql:14–30` 及 `wiring/misc-search.js:45–64` 保存与推进。525 集成用同一目录含不同作品；未知/冲突分区另由 `524-group-by-artist.test.js` 验证。
3. 321 来源顺序在 `sources.js:5–9` 固定，`522-source-order.test.js` 验三站都有机会、默认顺序与替换顺序。
4. `verify.js:7–37` 接受原创级候选才停，`search-image.js:10–18,36–41` 留候选与记录失败。证据由 523 相似/转载/冲突/耗尽/异常用例覆盖。
5. `enumerate.js` 只读文件，B09 仓库只写新表。526 关闭隔离用例验原图及正式图库保留。
6. 本域没有旧脚本调用边，526 隔离用例用合成旧状态文件验关闭前后字节相同。
7. `main.js:239` 的默认来源如实返回未接入，522 静态及 526 HTTP 用例可跑。三站实际接入、外发合规、限额与超时约束仅有注入边界证据，真实服务能力不计通过。
8. 后发停止/分组/人工入口/未决留存分别按下方 523–526 判定。

### 523 · G-CAND-544（4825–4829）

1. `search-image.js:47–75` 逐站处理，注入核实链接和作者后停。 `523-stop-on-verified.test.js` 验核实站的调用与停搜原因。
2. `verify.js:7–37`、`search-image.js:10–18` 的用例分别验转载继续、相似或相同图继续、同站候选作者冲突继续。必要核对由来源交付证据承担，本轮仅测注入。
3. `search-image.js:24–41,53–60` 区分未查、耗尽与不可用，保留错误和候选。523 用例覆盖受限/超时/抛错，526 集成另验限流后重试。
4. `wiring/misc-search.js:47,63–85` 按图处理，正式系统写入隔离延续 522 第 5、6 段的 526 用例。
5. `search-image.js` 只产逐图结果；分组在 `group-results.js`。绿态只证明现行零外连边界内的编排。

### 524 · G-CAND-545（4837–4842）

1. `group-results.js:7–20` 默认按来源限定的稳定身份分组，`result-model.js:61–69` 显示名称/ID 和实际图数。 `524-group-by-artist.test.js` 与 Web 数量断言绿，页面键丢来源限定（F03）。
2. `group-results.js:23–30` 将未找到、冲突、失败分区，不按文件夹或猜名归属。分组及四区互斥用例绿。
3. `524-verified-evidence.test.js` 验真实 SQLite 至 Web 模型的逐站状态；分组用例验同组两图各自可信网址。页面详情可见路径、状态与链接文本，缩略图和实际候选/冲突详情仍缺（F01/F02）。
4. 522/523 顺序与停止约束经各自用例覆盖，结果分组没有引入外查调用。
5. 分组与视图只读，526 隔离用例及 525 Web 四端点枚举验无批量建档或文件变动。
6. 由 525 人工侧栏动作与 526 结果保存承接，缺段见对应条目。

### 525 · G-CAND-546（4850–4856）

1. `MiscSearchPage.vue:55–68,263–270` 把单组点击交给显式处理，`525-misc-search-view-artist.test.js` 验动作与会话状态；无页面加载建档。
2. `view.js:14–35` 按稳定身份解析，不按同名。525 同名集成覆盖服务端决策；页面尚缺按 ID 定位或不可见反馈，见 F06。
3. `open-artist.js:5–15` 已接既有检索入口，真实范围与 `@B03 seq 505` 依赖见 §4。未登记 UID 未保持来源限定（F06）。
4. 525 存疑用例验不自动指认，已绑定冲突在 SQLite 集成出现 `disputed`。未核实候选的证据呈现和复核入口仍缺（F02）。
5. 四端点及旧状态隔离用例验写入限于搜图任务，无第二套注册或批量添加。
6. 522–524 对应前序用例绿，B09 页面点击只针对现有组。
7. 旧脚本审计结语不是新版验收证据，当前执行路径以此处源码与用例认定。

### 526 · G-CAND-547（4864–4869）

1. `020` 与 `repository.js:70–114` 保存逐图检查点与未决证据，显式关闭清除已核实行。526 SQLite 持久化测试绿；跨会话可用性缺段见 F04/F05。
2. 真实 SQLite 集成验关闭以本批已核实行为清理边界，前端两条关闭去向用例绿；关闭时还在途的结果可回写，违反已决留存限制（F05）。
3. `advance-plan.js:12–21` 先推进 pending、后重试失败，指纹变化即失效。 526 失败/缺图/内容变更/限流/分次推进均实跑；下次打开无法从产品面恢复并继续（F04）。
4. 526 关闭隔离集成验原图/图库表/合成旧状态全部保持，写入仅见 020 本域两表。
5. 前序顺序、归组及人工操作由 522–525 的测试复核，未新增对图库或身份的写入。
6. 已有异常和显式关闭证据，用户自定义留存边界仍有 F04/F05 的缺口。

## §3 整改五条复判

复跑入口 `node D:/tmp/b09-second-r1-independent/mutations.mjs`。该脚本在 `D:/tmp/b09-second-r1-independent` 的源码与测试副本内逐次变异，验证不同退出码，逐个按原始字节恢复。下表测试文件均以副本根为起点，计数为通过／失败。

| 条目 | 原文或判据 | 命令、变异与输出 | 裁定 |
|---|---|---|---|
| R1 | G545 第 3 段「逐来源Yande/IQDB/SauceNAO实际查询状态」（4839） | `node --test --test-reporter=spec tests/unit/misc-search/524-verified-evidence.test.js`。将 `saveVerified` 的逐站证据改成 SQL NULL：**1／2**，SQLite 读回与前端状态均红。还原 **3／0**。 | 通过。已查和停搜状态进同一 `evidence`；迁移约束对照用例仍绿。 |
| R2 | G546 第 3 段「进入现有『一次处理一位画师』的搜索、证据复核、身份确认及添加流程」（4852） | `node --test --test-reporter=spec tests/unit/web/525-misc-search-view-artist.test.js`。未登记入口改 `enabled:false`：**6／1**，可点断言红。还原 **7／0**。 | 入口整改通过。用例证实检索落点及会话态，完整用户确认添加仍未交付（§4）。 |
| R4 | G547 第 2 段「关闭批次/会话后不额外保留其完整逐图结果」（4865） | `node --test --test-reporter=spec tests/unit/web/526-close-reload.test.js`。删去 `batchKept=false` 的提前返回：**1／1**，全已决关闭后仍发 GET。还原 **2／0**。 | 该整改通过。保留批次仍回读，生命周期缺口单列 §9。 |
| R5 | G544 第 3 段「分别记录已查询、未查询、跳过原因、错误与候选证据」（4827）；最高要求 4 无不可达分支 | `node --test --test-reporter=spec tests/unit/web/524-misc-search-result-model.test.js`。逐站原因绕过共享词表：**4／1**，文案断言红。还原 **5／0**。脚本再用 `node --input-type=module -e …` 直接断言只存在三态的模型对于 `unknown_state` 无第四输出：加回该分支退出 1（`unexpected fourth branch`），恢复退出 0（`undefined`）。 | 本次词表合并和删除第四输出通过。限流与超时是原文义务，在注入来源的真实处理链可达，当前默认来源仅产出未接入。页面仍有另一处不可达禁用分支（§7）。 |
| N2 | G546 第 3、5 段限制注册及落库（4852、4854）；整改项只核文案事实 | 同脚本以 `node --input-type=module -e …` 断言注释承认零生产调用，且测试确实调用。换成「全仓无调用方」退出 1（措辞断言失败）；还原退出 0，输出 `{"src":0,"tests":74}`。独立 `rg -n '\bregisterArtist\b' src` 仅命中定义及该注释。 | 通过。证据是源码调用与措辞检查。 |

## §4 缺口两项

1. **未登记入口成立到侧栏检索，G546 第 3 段的完整入口仍有缺段。** `MiscSearchPage.vue:263` → `open-artist.js:5` → shell 会话态 → `App.vue:24`。关闭的侧栏会挂载并由 `ArtistPanel.vue:245,353` 读取预填词，`:309–338` 走既有本地检索。已打开的侧栏接收预填，用户提交才触发检索（`PanelHeader.vue:33–45`、`ArtistPanel.vue:271–284`）。UID/名称仍只是检索词，未登记 B09 路径没有传入证据或进入 `identifyByUrl` 的交接。当前可实证落点是既有流程的检索入口，无法证明用户由此进入可确认、可添加的闭环。
   - 依赖归属真实：`artifacts/B09/build/report-b09-remediation-r1.md` 的 R2 交付边界与 `view-artist.js:24–25` 指向 `@B03 seq 505`；`artifacts/B03/fill.json` 的 505 行为「未实现」，记载真实 UI 拿不到 `candidateId`。B09 批次表五行仍待回填，暂无 B09 `fill.json` 中的机读 `depends`。本席按已交付检索入口、确认添加归属明确的部分交付口径判定。
2. **缩略图是明确的 B09 义务。** G545 第 3 段（4839）逐字列有「本地路径/文件标识、缩略图、逐来源…实际查询状态」，三个并列项。 `MiscSearchPage.vue:106–134` 只显示路径、状态、可信链接文本和候选计数，四个 API 也无缩略图数据面。排期 `ledger/SCHEDULE.md:191,199` 将 524 放在 B09，B10 的缩略图相关文字在其规则表第 25 行，是统一图库显示偏好，不能承接库外杂图逐图留证。未找到后发裁决移交义务，故当前归属 B09 seq 524，见 F01。

## §5 结构四条

归属索引实跑 `node tools/export-contract.mjs --out D:/tmp/b09-second-r1-independent/contract.json --seqs 522-526` → `SNAPSHOT modules=248 seq=34/5 missing=0 state=0`。五个 seq 分别对应 1／1／3／3／4 个测试文件。空状态清单仍以源码读写为准。

1. **依赖接口与方向通过。** 生产调用链 `main.js:44,239`→`wiring/misc-search.js`→仓库、枚举、推进判定、单图搜图与结果视图。 `http/routes.js:27,111`→B09 路由→注入域公开方法。视图只调用注入的身份查询接口并消费其返回字段。前端 `App.vue:61`→页面→同源 API、纯视图模型、关闭去向、侧栏动作→shell 导出接口。B09 服务侧无回指 wiring/HTTP，web 侧无回指页面或直接 import server 内部实现。
2. **单一职责未通过（F07）。** 以下共灭问答以导出面与全部调用方为准。

| 模块 | 移走哪个问题，哪些输出一起失效 |
|---|---|
| `repository.js` | 移走杂图批次的关系持久化，`createBatch/getBatch/listImages/countByStatus/resetForNewContent/saveVerified/saveUndecided/closeBatch` 以及事务胶水共同失效。域装配与相应用例消费这些批次数据操作。关闭的跨会话语义及内部事务公开面另外核对。 |
| `wiring/misc-search.js` | 移走依赖装配，当前唯一导出同时消失，但 HTTP 的建批、推进、读、关仍必须执行。尤其 `:45–89` 自行决定文件消失、重置、分派写入、失败原因及逐图推进。接线与推进用例的业务行为可独立存在，当前文件将其并置。调用方是 `main.js:239` 与 525/526 集成测试。 |
| `MiscSearchPage.vue` | 移走结果页，四区、单图详情、输入、进度、关闭、侧栏委托均失去唯一展示宿主。页面消费模型、API 和动作模块，产品主要判定已委托；真实消费的功能缺口见 §9。生产宿主为 `App.vue:16,61`。 |
| `batch-close.js` | 移走关闭后页面去向，服务端回读的决策、传给 apply 的数据及返回值一起失效。由页面关闭方法及 526 Web 用例消费。 |
| `view-artist.js` | 移走「现有画师状态怎样呈现成可点击动作」，文案、提示、目标一起失效。由 `result-model.js:69` 及 525 Web 用例消费。 |
| `open-artist.js` | 移走 B09 点击后交接侧栏，模式、检索词、查看对象、展开动作一起失效。由页面 `:270` 及 525 Web 用例消费。 |
| 其他 B09 模块 | 枚举及指纹同属本地文件读面，`advance-plan` 只决定顺序及是否推进，`search-image/verify/sources` 分别产逐图编排、候选判级、来源描述与默认占位，`group-results/view` 分别做结果分组和页面组视图。前端 API/词表/结果模型的输出移走该结果页协议各自共灭。路由只暴露本域 HTTP 入口，但仍有与枚举重复的输入检查。 |
 
3. **组合通过。** `rg -n '\bextends\b' src/server/misc-search src/web/misc-search src/server/wiring/misc-search.js` 零命中。域、来源与关闭动作均经函数装配或注入。
4. **状态纪律通过。** 私有模块级 Set/数组只有读，词表冻结，批次持久写方是仓库，局部列表状态由 Vue 实例持有。B09 只通过 `shell/store.js` 的四个 setter 写既有豁免会话态。未发现新增模块级状态写者或登记不符。代码体积 `COUNT=0`，B09 生产最大 `MiscSearchPage.vue` 14270 B。

## §6 零外连与 UI 继承

- **B09 自身网络面通过。** `rg -n 'fetch\s*\(|XMLHttpRequest|WebSocket|EventSource|node:(http|https|net|tls|dns)|undici|axios|https?://|child_process|sendBeacon' src/server/misc-search src/server/wiring/misc-search.js src/web/misc-search` 只命中 `misc-search-api.js:15,23,31,35` 的四个同源 `/api/misc-search` 调用。实际生产 `main.js:239` 未传自定义 sources，默认三站无 I/O。既有侧栏检索的下游是同源 GET；用户另外手动提交 URL 才可能进入侧栏自身的识别流程。
- **静态守卫变异通过。** `node D:/tmp/b09-second-r1-independent/mutations.mjs` 的最后一项仅在副本 `sources.js` 加入 `if (false) fetch("/offline-review-inert");`。 `node --test --test-reporter=spec tests/unit/misc-search/522-source-order.test.js` 命中静态守卫，红 **4／1**，恢复绿 **5／0**。该断言实际扫描 `src/server/misc-search/*.js`，wiring 和 web 由上面的独立扫描覆盖。
- **视觉继承未完全通过（F10）。** `MiscSearchPage.vue:140,182–193` 继承 tokens 的主题/字号/外层间距，`:332,385,426–428` 的 4px 圆角、`#dcdcdc`、`#000000de` 可回溯到冻结原件第 66 行。对原件 63/64/66 行去空白比较，`gap:8px`、`border-radius:4px` 存在；页面 `:313,319,397,434` 的 `opacity:0.45/0.75/0.7` 与 `gap:2px 12px` 在基线样式及既有 tokens 均无对应。页面 `:391–394` 整行和按钮悬停调 opacity，冻结原件的 `.posts-image-card:hover` 选择器作用于内层动作与复选控件。结论来自样式及构件逐条比对。

## §7 五条最高要求表态

| 最高要求 | 裁定 | 依据 |
|---|---|---|
| 1 功能完整 | FAIL | 61 个用例全绿，缺少 B09 实际义务的覆盖。缩略图、候选证据、分组稳定性、画师交接，以及未决恢复和关闭一致性见 F01–F06（seq 524–526）。确认添加的 `@B03 seq 505` 有明确归属。 |
| 2 模块化 | FAIL | 依赖方向、函数组合、状态纪律与体积通过。wiring 同时包含装配和可独立测试的推进业务（F07）。 |
| 3 禁止补丁套补丁 | PASS | `020_misc_search.sql` 就地作为当前基线，020 结论与逐站证据由唯一仓库写入，迁移目录无 021。同一侧栏及身份域复用，无第二套注册和新建画师端点。 |
| 4 禁止给不存在的东西加判定 | FAIL | `verify-readers` 绿。人工搜全仓发现 `enumerate.js:12,16` 的两个命名导出只在模块内部调用，仓库 `transaction` 无外部消费；`view-artist.js` 三态全部 `enabled:true`，页面仍禁用并检查 `!enabled`；`routes.js:11` 与 `enumerate.js:42` 重复校验同一个根目录文本（F08）。逐站限流、超时及未处理状态确有规则和可达输入。 |
| 5 必须留下良好的修改空间 | FAIL | 单图逐站状态经同一 SQLite `evidence` 读写，已查询的失败原因用一张词表，关闭去向由 `closeAndReload` 统一消费服务端 `batchKept`。来源 ID、显示名与固定顺序同时写在 `sources.js:5–9` 和 web `misc-search-labels.js:4–8`，`result-model.js:20` 又把词表属性顺序当显示顺序（F09）。 |

## §8 gate

**B09 目标用例（仓库根，按文件列表展开）**

```powershell
$files = @(rg --files tests/unit/misc-search tests/integration/misc-search tests/unit/web |
    Where-Object { $_ -match '[\\/]52[2-6]-' })
node --test @files
```

展开 12 文件，分别为：

- `tests/unit/misc-search/` 下的 `522-source-order`、`523-stop-on-verified`、`524-group-by-artist`、`524-verified-evidence`、`525-view-artist`、`526-persist-undecided`
- `tests/integration/misc-search/` 下的 `525-view-artist`、`526-batch-persist`、`526-create-routes-wiring`
- `tests/unit/web/` 下的 `524-misc-search-result-model`、`525-misc-search-view-artist`、`526-close-reload`，以上均以 `.test.js` 结尾

实际 `tests 61 / pass 61 / fail 0 / skipped 0`，退出 0。

**全量 `node --test`（仓库根）** 退出 0，1340 条，末六行如下。该次运行无 similarity 失败。

```text
ℹ pass 1339
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 44615.7446
```

| 命令 | 实际输出 / 末行 |
|---|---|
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102，ZIP 已比对；五条摘录规则数组与包内原件逐字相同。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B09` | `PASS BATCH-TABLE B09`；`SKIP T6 无 fill.json`，5 行待填。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1193` |
| `Get-ChildItem src,tests -Recurse -File` 按钩子规定的 11 类代码后缀过滤 `Length -gt 20000` | `COUNT=0` |
| `Get-FileHash` 比对本轮开始的副本与一审 r3 留存副本内的 017–020 | 四件与当前均逐字节相同（SHA256）。017 `CD4DF159…`、018 `DA7826B1…`、019 `B41C74D1…`、020 `B286D6FE…`。017–020 当前未被 Git 跟踪，历史核对依据是一审副本。 |
| 列举 `src/server/db/migrations` | 唯一末号 `020_misc_search.sql`；017–019 文件名和一审副本一致，未见 021。 |
| 本轮临时副本对照当前候选 | 授权 B09 范围 30 文件，`changed_since_copy=0`；所有变异已还原。 |

## §9 新问题与观察项

F01–F10 是全量复核阻断。独立行为探针在同一副本用 `node D:/tmp/b09-second-r1-independent/obligation-probes.mjs` 复跑，实际执行 SQLite、B09 的域/视图以及既有侧栏筛选纯函数。探针输出当前行为并断言可以复现。

| 编号 | 阻断、反证与闭合条件 |
|---|---|
| F01 · 524 | G545 第 3 段的缩略图缺失。探针 `imageTag:false`，`MiscSearchPage.vue:106–134` 和四端点无真实缩略图。需在图行/详情获得可用、逐图对应的缩略图及可跑验收，归属见 §4。 |
| F02 · 524/525 | G545 第 3 段、G546 第 4 段要求可查看真实候选及冲突证据。 `result-model.js:32` 保存候选数组，`MiscSearchPage.vue:119–133` 只显示长度，`:266` 展组也不读 `action.target.candidates`；未核实区没有委托安全复核的入口。探针 `candidateCountOnly:true, actualCandidateLoop:false`。需验用户可看到实际来源/候选链接与作者证据，并由可用的既有核实入口人工处理。 |
| F03 · 524/525 | 同 ID 不同来源在服务器分组保留两组，前端把两个 key 都降为裸 ID。探针 `serverGroups:2, clientKeys:["dup","dup"]`。 `MiscSearchPage.vue:44,50,70,197–203` 用同一个 key 和展开状态，两个组联动且 Vue key 重复。需让来源限定的标识贯穿模型、渲染 key 及组展开。 |
| F04 · 526 | G547 第 1、3 段的跨会话恢复和继续处理缺失。新挂载 `MiscSearchPage.vue:151–160,225–248` 无发现批次的入口或会话恢复，唯一 GET 按已知 batchId，关闭后继续按钮禁用。用真实仓库和新域对象重开，输出 `kept:true,status:"closed",failed:1,advanceError:"batch_closed",getRoutes:["/api/misc-search/batches/:id"]`。 `group-results.js:23–30` 不输出 pending 图且页面不呈现 `counts.pending`。需从下次打开定位、展示并继续未决/未完成项。 |
| F05 · 526 | G547 第 2 段约束关闭后的已决保留。先阻塞来源 Promise，关闭批次，再让查询返回真实形状的核实结果。输出 `removed:0,remaining:1,batchKept:true,afterStatus:"closed",verified:1,groups:1`。 `wiring/misc-search.js:42,63–75` 只在 await 前核批次开放，`repository.js:82–89,104–113` 允许晚到结果写回已关闭批次。需有关闭与进行中查询交错的用例，关闭后的可读状态符合只留未决的规则。 |
| F06 · 525 | 现有画师手动点击只写查看 ID，未走既有真实定位。探针 `viewing:9,term:"previous",scroll:128,visible:[7]`。 `PanelList.vue:33` 该 ID 只控制描边，现有的 `focusArtist` 在 `:179`，B09 没有调用或不可定位反馈。未登记探针另证 `term:"777",matches:[7,9],qualifiedMatches:[9]`，`view-artist.js:33` 丢掉已有平台限定。需按稳定身份定位或如实反馈当前条件，并保持候选检索的来源限定。 |
| F07 · 结构 | wiring 共灭不成立（§5），依赖接线与推进用例各自有独立变化理由。推进的职责已由实际调用边识别，勿另加复制实现。 |
| F08 · 最高要求 4 | `rg -n '\b(isSearchImage|contentHashOf)\b' src tests` 仅 `enumerate.js:12,16,23,56,57` 命中；仓库事务可保持私有。`view-artist.js:16,28,41` 三个 `enabled:true` 配合页面不可达禁用分支；根路径非空验证两处同义。需收紧公开面与不可达/重复检查。 |
| F09 · 最高要求 5 | `rg -n 'SOURCE_ORDER|SOURCE_LABELS' src/server/misc-search src/web/misc-search` 揭示服务器顺序与 UI 词表排序两处同义表示。修改三站名或顺序须同步多个位置。需以一处权威来源目录/顺序驱动显示和查询。 |
| F10 · 视觉基线 | 页面新增透明度、间距组合与整体悬停效果没有继承来源。见 §6 的冻结样式与 tokens 比对。需能逐项追溯相关构件的色、间距和悬停。 |

**观察**

- O01 · 记账：B09 五行待回填，`@B03 seq 505` 当前有报告与源码指针。批次交付回填时仍需登记实际证据与依赖，G 勾选表终态随全工程统一复核。
- O02 · 在线证据边界：522/523 此轮绿态来自默认未接入路径与注入来源。候选的 `kind:"original"` 与已核实身份由来源合约提供，真实服务的合规、原创必要核对和限速不在这次零外连实验的证据内。
- O03 · 未跑浏览器和构建。候选 UI 的审阅证据为 Vue 模板/样式、真实视图模型和侧栏纯函数。本轮仅写报告及授权的仓外实验副本。

