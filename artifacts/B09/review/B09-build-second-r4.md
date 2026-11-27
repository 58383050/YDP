# B09 施工二审增量 r4

## §0 指纹

同一二审会话续轮，以二审 r3 副本 `D:/tmp/b09-second-r3-independent` 对照本轮副本 `D:/tmp/b09-second-r4-independent`。

- `python -B D:/tmp/b09-second-r4-independent/compare.py` 对照两棵树的路径、长度、SHA-256。B09 内容差异 **10 件**（生产 7、用例 3），逐件长度及哈希前 16 位与一审 r11 冻结表一致。其余差异 31 件归属同期 B06 下载、图库及迁移链。
- B09 候选 `manifest.tsv` **63 文件／7246 B／SHA-256 `4191e7184840c7edac5fccca1144aa372be926c199829d8eb0acf646de8dd690`**，对照工作树 `LIVE B09 DRIFT 0`。 `src/web/artist-panel/ArtistPanel.vue` 为 19995 B、`4dd6a44cd6426ebe…`，该目录其余差异 0。
- 生产与测试变动均匹配 `D:/tmp/b09r9fix.md:18` 的 MUTATE 或其第 20 行单文件追加授权。实测 `OUTSIDE B09: []`、`OTHER PANEL FILES CHANGED: []`。代码分支语义另见 §1、§2。

## §1 逐条判定

独立运行 `node D:/tmp/b09-second-r4-independent/scope.mjs`（真实 SQLite 重开、回环 HTTP、直接驱动候选 Vue 方法）、`node D:/tmp/b09-second-r4-independent/focus.mjs`（从 B09 点击入口进入既有侧栏，驱动候选组件及空态方法）。`replay.mjs` 用 r3 原字节在副本重跑 r9 用例，再恢复候选，均保留工作树原字节。

| 项 | 判定与实测 |
|---|---|
| **F04 · 未闭合** | G547 第 1、3 段。原「继续反查」路径已修：`MiscSearchPage.vue:206–225` 回读时合并恢复范围与 `advance.js:47,81,84` 的本次处理 ID，经过 `routes.js:26–34` 和 `repository.js:149–156`，回环 HTTP 输出 `pending:["b.png"],scope:[2],verified:["b.png"],calls:["b.png"]`，请求 `POST /1/advance → GET /1?restore=1&scope=2`。`526-misc-search-restore-advance.test.js` 红 1 pass／2 fail → 绿 3／0。但恢复页的目录已预填，用户点「开始反查」也可接管原批次：`repository.js:76–84` 返回相同 batchId，`MiscSearchPage.vue:193–203` 无条件走普通回读，清掉范围。对另一个真实重开批次实测 `before:2,after:2,pending:["b.png"],scope:null,verified:["a.png"],calls:[]`，请求 `POST /batches → GET /batches/2`。旧已决行未经本会话查询即重现。 |
| **F06 · 未闭合** | G546 第 2 段。正常点击路径保持 `Y:777`，`ArtistPanel.vue:380–385,307–311,341–348` 消费点击 ID。快照仅有他人 #2 时，实测 `focusId:1,uidHits:[],nameHits:[2],attempts:[1],focused:[],note:"点击的画师 #1 不在当前结果中"`。然而首次读取失败后，当前真实「重试」路径 `:388–390` 调用 `applySearch(this.appliedTerm)`，默认覆盖 `focusId=null`，下一次收到 #2 名称命中即静默滚过去。实跑首次 `focusId:1,emptyState:"error"`；重试后 `focusId:null,focused:[2],note:"",error:""`。 `525-artist-focus.test.js` 与 N03 共用红 1／4 → 绿 5／0；该文件只驱动直接检索，未覆盖重试。 |
| **N02 · 授权与文件范围闭合** | `D:/tmp/b09r9fix.md:20` 明确追加授权单文件。通过 `compare.py` 的字节差和 `artist-panel.diff` 的逐块审查，组件执行代码变更只触及 `:20,122–123,263–281,307–311,341–385` 的检索定位及提示，另四处为注释精简。其它侧栏文件、异常筛选算法、排序、选择、浮层和离栏路径均无字节差。改动引入的普通检索行为变化单计 N04（§2）。 |
| **N03 · 闭合** | G-CAND-530 原件 4651–4655。 `ArtistPanel.vue:168–173` 只从 `searchError` 选择读取错误，`:369` 的普通零命中赋空 `searchNote`。实际 HTTP 成功空结果形状下探针得到 `error:"",note:"",emptyState:"ready",kind:"no-match",hasClear:true`；`EmptyState.vue:6–19,47–51` 中 `no-match` 提供「清空搜索」、真实 error 提供「重试」。首次请求失败探针对照仍落 error。 |

## §2 新增缺陷

- **N04 · 普通平台 UID 检索重开误用旧查看对象。** `ArtistPanel.vue:385` 仅凭检索词的冒号前缀，将共享 `ui.viewingArtistId` 解释为本次 B09 点击目标。该字段也由普通行内单独查看（`:453`）写入，普通输入（`:263–267`）会换检索词并保留该查看对象。 `focus.mjs` 对同一状态 `viewing:1,term:"Y:888",uidHits:[3]` 驱动两版组件：r3 `focused:[3]`；r4 `focusId:1,attempts:[1],focused:[],note:"点击的画师 #1 不在当前结果中"`。正常重开侧栏的精确命中被旧查看对象挡住，且出现一次实际未发生的点击提示。该回归独立于 F06 的「同次定位重试丢 ID」。
- **N05 · 恢复页新增无来源缺省分支。** `advance.js:29,84` 在每个成功载荷里都返回数组 `touchedImageIds`，零处理时也是 `[]`；`wiring/misc-search.js:61–63`、`routes.js:18–23` 不改成功载荷。 `MiscSearchPage.vue:222` 再使用 `result.touchedImageIds ?? []`，而空结果已在 `:220` 被拦截。此分支无法从成功生产者到达，且会静默吞掉契约变化。 `node D:/tmp/b09-second-r4-independent/no-array-fallback.mjs` 在副本移除缺省，三条 Web 用例 **3/3**，真实续跑及同根复用探针仍保持原输出，恢复后候选指纹一致。按最高要求 4 判阻断。

### 五项最高要求

| 项 | 判定 |
|---|---|
| 1 功能完整 | **FAIL**。定向覆盖五 seq，实际恢复接管、点击定位重试与普通检索重开仍有缺口（F04／F06／N04）。 |
| 2 模块化 | **PASS**。本轮四子条通过，`CODE_COUNT=0`。 |
| 3 禁止补丁套补丁 | **FAIL**。「点击定位」由普通检索词形状与长期查看 ID 组合推断，形成绕过显式点击意图的第二入口（N04）；同批接管还可绕过已恢复的范围（F04）。 |
| 4 禁止给不存在的东西加判定 | **FAIL**。N05 是对上游已保证成功载荷的新增回退。F08 既有结论此次未重审。 |
| 5 必须留下良好的修改空间 | **FAIL**。查看对象状态被重用作定位命令，改变普通搜索或重试会改变点击目标语义。范围已可沿 API 传递，仍须覆盖同批接管的真实入口。 |

### 模块化四子条

1. **依赖接口通过。** 页面 → `misc-search-api.js:27–44` → `routes.js:18–34` → wiring → 仓库与推进。注入上游掌握的来源、文件指纹和数据库事务，没有新增反向 import 或域外内部字段访问。侧栏读取既有公开会话态并通过现有列表接口定位。
2. **单一职责共灭通过。** 移走「推进一批杂图」，`advance.js` 交给 wiring 的本次处理数、状态统计与处理 ID 同时失效。移走「B09 持久化与投影」，仓库的状态、批次发现、范围查询及计数共同失效，实际消费者为 wiring 与 SQLite 用例。移走「杂图结果页」，页面的恢复范围、请求回读、交互状态共灭，消费者为 App 及页面用例。移走「侧栏检索与定位」，组件的搜索提交、稳定定位与提示新输出同失效，由 PanelHeader、PanelList 及测试承载。N04 判的是定位输入语义，所在层仍属侧栏定位职责。
3. **组合通过。** `rg -n '\bextends\b|@state-holder' src/server/misc-search src/server/wiring/misc-search.js src/web/misc-search src/web/artist-panel/ArtistPanel.vue` 无新增继承。推进与仓库通过装配接线，Web 保持组件与现有事件组合。
4. **状态纪律通过。** `node tools/export-contract.mjs --out D:/tmp/b09-second-r4-independent/contract.json --seqs 522-526` 输出 `modules=276 seq=70/5 missing=0 state=0`。 `touchedImageIds` 为单次推进局部，`restoreScope/searchNote/focusId` 为组件实例字段，现有 shell 会话态的写者未增，未发现新增模块级可变状态。

## §3 观察

- **B03 侧栏回归。** 用 `rg --files tests/unit/web -g '*.test.js'` 展开同口径 11 件：`store`、`panel-stream`、`panel-selection`、`artist-panel-model`、`675-artist-scope`、`525-artist-focus`、`525-misc-search-view-artist`、`526-close-reload`、`526-misc-search-continue`、`526-misc-search-page-restore`、`526-misc-search-restore-advance`。 `node --test --test-timeout=60000 @files` 实跑 **37 passed／0 failed**，退出 0。
- **B09 定向与全量。** `rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'` 加 `rg --files tests/unit/web -g '52[2-6]-*.test.js'`，31 文件，**138 passed／0 failed**，退出 0；三份 r9 直接相关测试文件 **9/9**。裸全量 `node --test --test-reporter=spec` **1532 tests／1531 pass／0 fail／1 skipped**，退出 0。相对 r3 的 1498 条增加 34，B09 定向 +5，其余净增 29，副本 diff 记录同期 B06 更新。
- **体积与校验。** 11 类代码扩展名按 `Length -gt 20000` 检查，**CODE_COUNT=0**。需求包自核 `PASS_PACKAGE_CHECKS_ONLY`。四校验器末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B09`、`PASS ZERO-READER keys=1272`。批次表仍报 `SKIP T6 无 fill.json`。
- **残余观察。** `ArtistPanel.vue` 实测 19995 B，距上限 5 B。 `batchNeedsRestore` 仍仅由测试消费，此轮未动；r9 的集成用例在重开前显式关闭，旧已决已物理移除，本席另用仅关 SQLite 会话而保持批次 open 的探针验证真实同批回读。范围变异均在 D:/tmp 副本；未运行构建或浏览器 e2e。
- **不具备全量终局闸条件。** F04、F06、N04、N05 仍阻断。I4 因此次新增文件及接口数据形状变化触发，终局需依另行派单做全量。计数为 N02、N03 两项闭合，F04、F06 与新增 N04、N05 共四项未通过。

B09_BUILD_REVIEW_SECOND: PASS 2 / FAIL 4
