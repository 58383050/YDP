# B09 施工二审增量 r5

## §0 指纹

同一二审会话续轮。取二审 r4 留存副本 `D:/tmp/b09-second-r4-independent` 为基线，独立副本 `D:/tmp/b09-second-r5-independent` 字节比对。

- `python -B D:/tmp/b09-second-r5-independent/compare.py` 确认 B09 变动 **7 件**，4 件生产、3 件测试，与 r12 冻结表逐件字节数及 SHA-256 前 16 位全等。另有 5 件并行 B06 下载与迁移改动。B09 未改服务端、共享来源或其余侧栏文件。
- 候选 `manifest.tsv` **65 件／7480 B／SHA-256 `7a4764fe0cf8db68fecafafc45c99d0cc77eea4e33d7c054c7399b3179723866`**。`live drift 0`。
- 按整改派单正文 `D:/tmp/body-b09-fx10.md:5,7` 核范围，`outside dispatch: []`、`other artist-panel files: []`。获追加授权的 `ArtistPanel.vue` 19848 B／`ee3963050e403317…`，改动前后 SFC 差异在副本 `artist.diff`。

## §1 逐条判定

以下为本席自跑。 `scope.mjs`、`focus.mjs`、`lifecycle.mjs` 和 `replay.mjs` 均在 `D:/tmp/b09-second-r5-independent/`。范围探针沿用本席 r4 的原反例布置（新建临时 SQLite，真实关库再开，回环 HTTP，执行候选 Vue 方法）。定位探针走真实 B09 点击、会话态与侧栏方法。

| 项 | 判定与直接证据 |
|---|---|
| **F04 · 闭合** | G547 第 1、3 段。`MiscSearchPage.vue:193–205` 识别 `reused:true` 且同 batchId，使用当前恢复范围。`node D:/tmp/b09-second-r5-independent/scope.mjs` 实测 `before:2,after:2,pending:["b.png"],scope:[4],verified:[],calls:[]`，请求 `POST /batches → GET /batches/2?restore=1&scope=4`。另一同形批次点击「继续」实测查询并展示 `b.png`，不展示 `a.png`。副本删掉同批判断，`526-restore-takeover.test.js` 红 1 pass／1 fail，恢复 2／0。 |
| **F06 · 原重试反例闭合** | G546 第 2 段。`ArtistPanel.vue:308–312,342–349,388–390` 在「重试」原样传 `focusId`。 `focus.mjs` 实跑首次 `focusId:1,emptyState:"error"`，HTTP 重试成功只命中另一人时 `focusId:1,nameHits:[2],attempts:[1],focused:[],note:"点击的画师 #1 不在当前结果中",error:""`。槽已消费，重试只用组件内目标。副本仅去掉重试的第二参，`525-artist-focus.test.js` 红 7／1，恢复 8／0。 |
| **N04 · 原普通重开反例闭合** | `ArtistPanel.vue:382–386` 以点击意图取目标，普通搜索仍从 `:282` 调 `applySearch(term)`，不读长期查看 ID。 `focus.mjs` 在无待处理点击时，比对完全相同的 `viewing:1,term:"Y:888",uidHits:[3]`，r4 尝试 #1；r5 实跑 `focusId:null,attempts:[3],focused:[3],note:""`。副本恢复 r4 的查看 ID 推断，用例红 7／1，恢复 8／0。带滞留意图的普通重开另见 N06。 |
| **N05 · 闭合** | `MiscSearchPage.vue:225` 直接展开 `result.touchedImageIds`。 `rg -n 'touchedImageIds\s*\?\?' src/web/misc-search` 无命中，退出 1。 `advance.js:29,84` 所有成功分支交数组，`node --test --test-timeout=60000 tests/integration/misc-search/526-restore-continue-scope.test.js` 实跑 1／0，覆盖零处理时 `[]`。 |

### 状态纪律与三条路径

- `artist-focus.js:5` 是由模块持有的可变 `let intent`。登记必要，快照 `state=1` 唯一条目在该文件第 4 行。 `open-artist.js:13,16` 是唯一生产写入口；`ArtistPanel.vue:385` 是唯一生产取入口；`artist-focus.js:14` 在取出时清空。测试显式清槽或读取，`rg` 未找到其它读写路径。
- 普通提交传空目标，已取得点击意图的组件重试沿用目标，重开只从显式槽取目标。这三条路径在参数层共用 `applySearch(term, focusId)`，移除了 r4 的两处分散推断。连续分轮完成的点击实测分别取 #1、#2；同实例失败重试未留槽。消费依赖实际重挂载，批处理及失配时会滞留，因而全路径生命周期未满足，见 N06。

## §2 新增缺陷

- **N06 · 点击意图的生命周期依赖重挂载时序。** `open-artist.js:19–31` 对已打开面板先设 false 再排队重开。两个定位点击在同一次 Vue 更新前进入时，第一个设 false，第二个走「未开」分支同步设 true；`App.vue:24–25,93–94` 的 `v-if` 只见批处理后的 true，`ArtistPanel.vue:242–251,382–386` 的挂载消费跳过。 `node D:/tmp/b09-second-r5-independent/lifecycle.mjs` 使用真实 Vue 2 调度、真实 store、两次真实入口调用，以订阅面板开关模拟 `v-if` 挂载并执行真实 `restoreSearch`，实跑 `two clicks before Vue flush {"open":true,"term":"Y:777","events":[]}`。后续普通重开搜索 `Y:888`，槽失配读 `id:null` 且仍未清。再普通重开 `Y:777`，未调用 B09 入口，却读到 `id:2`。已有测试覆盖直接取一次和顺序点击，缺这个交错与普通重开。需让本次点击的交付或失效由明确的请求边界决定，不能取决于某次 remount 恰好发生。按最高要求 1、2、5 阻断。
- **N07 · 新槽重复兜底上游已规范的词。** `open-artist.js:16` 是唯一非空生产写入方，传入的 `term` 已是 `target.term ?? ''`。 `artist-focus.js:8` 又执行 `next.term ?? ''`，对已有契约下的输入不可达。 `replay.mjs` 在副本只去该二次缺省，两个 525 文件 17/17，恢复后亦 17/17。此项是新增代码，按最高要求 4 阻断，与 N05 原字段回退的闭合独立。

### 五项最高要求

| 项 | 判定 |
|---|---|
| 1 功能完整 | **FAIL**。四条原反例本轮通过；并发点击与取消后的普通重开仍会丢失或错误消费目标（N06）。 |
| 2 模块化 | **FAIL**。接口、共灭、组合和 20 KB 通过；状态登记正确，读写时序仍不成立（N06）。 |
| 3 禁止补丁套补丁 | **PASS（增量）**。点击目标在槽中显式产生并通过 `focusId` 交给唯一定位判定，移除 `viewingArtistId` 推断。同批接管与继续使用同一恢复读面。 |
| 4 禁止给不存在的东西加判定 | **FAIL**。N05 改净，新增槽有真实消费者，但 N07 重复上游不变量。 |
| 5 必须留下良好的修改空间 | **FAIL**。定位交付依赖 App 的开关批处理、侧栏挂载以及下一次重开的词值相等。改装配或重挂载时机即可改变用户可见行为（N06）。 |

### 模块化四子条

1. **接口依赖通过。** `artist-focus.js` 零 import，`open-artist.js:5` 和 `ArtistPanel.vue:100` 经公开函数调用，互相不读取内部字段；结果页仍经导出的 API 方法访问服务端。未形成反向环。
2. **共灭通过。** 移走「传递一次 B09 点击定位」，槽的发布、取出与清除全部失效，写方为 `openArtistTarget`，消费方为 `restoreSearch`，测试显式验证。移走「既有侧栏检索定位」，SFC 的重开、重试和目标反馈全部失去消费者；普通筛选、选择等旧职责的实现未动。移走「当前杂图结果页」，同批接管、恢复范围和续跑刷新同步失效，宿主为 App，运行证据为 526。
3. **组合通过。** 本轮无新增 `extends`。点击入口、槽与侧栏以函数组合。
4. **状态纪律未通过。** 新增共享状态真实、登记位置与读写方一致，无过度登记。N06 实证状态可脱离原点击存续并被普通重开领取，销毁/失配时没有使旧意图失效的边界。

## §3 观察

- **B03 侧栏回归。** `rg --files tests/unit/web -g '*.test.js'` 展开同口径 11 件：`store`、`panel-stream`、`panel-selection`、`artist-panel-model`、`675-artist-scope`、`525-artist-focus`、`525-misc-search-view-artist`、`526-close-reload`、`526-misc-search-continue`、`526-misc-search-page-restore`、`526-misc-search-restore-advance`。 `node --test --test-timeout=60000 @files` **40 passed／0 failed**，退出 0。
- **B09 定向与全量。** `rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'` 加 `rg --files tests/unit/web -g '52[2-6]-*.test.js'` 展开 32 件，**143 passed／0 failed**，退出 0。裸 `node --test` **1537 tests／1536 pass／0 fail／1 skipped**，退出 0。相比 r4 的 1532 条净增 5，定向亦净增 5。
- **体积、校验与归属。** `Get-ChildItem src,tests -Recurse -File` 按 11 类代码扩展名过滤 `Length -gt 20000` → **CODE_COUNT=0**。需求包自核 `PASS_PACKAGE_CHECKS_ONLY`。四校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B09`、`PASS ZERO-READER keys=1284`。 `node tools/export-contract.mjs --out D:/tmp/b09-second-r5-independent/contract.json --seqs 522-526` → `modules=278 seq=70/5 missing=0 state=1`。
- **残余观察。** 获准改动的侧栏 19848 B，距上限 152 B。批次表仍 `SKIP T6 无 fill.json`，终态勾选留到全工程。取证用了真实 SQLite、回环 HTTP、Vue 响应式调度及组件方法，未运行构建或浏览器 e2e。
- **不具备全量终局闸条件。** 原四项闭合，新增 N06、N07 两项阻断。I4 因新生产模块和导出面触发，修复后仍需另行全量复核。

B09_BUILD_REVIEW_SECOND: PASS 4 / FAIL 2
