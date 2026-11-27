# B09 施工二审增量 r7

## §0 指纹

同一二审会话续轮。相对二审 r6 副本 `D:/tmp/b09-second-r6-independent`，取证副本 `D:/tmp/b09-second-r7-independent` 用全树 SHA-256 对照 r12、r13 累计内容。

- `python -B D:/tmp/b09-second-r7-independent/compare.py`：变动 **5 件**（`ArtistPanel.vue`、`open-artist.js`、525 定位、生命周期、检索归属三件用例），B09 外额外变动 0。大小、哈希前 16 位与 r14/r15 对应冻结值 **5/5**。
- 候选清单 `manifest.tsv` **67 文件／7721 B／SHA-256 `37f00e55cc358239c8603f160ce2429aa9a5a23cffe2182d2eb4e2016c89c23c`**，`live drift 0`。
- 两轮整改派单 `D:/tmp/b09fx12.md`、`D:/tmp/b09fx13.md` 各第 18、20 行覆盖本轮差异，包含侧栏单文件补充授权。实得 `outside dispatch: []`、`other artist-panel files: []`。服务端、共享目录、其余侧栏文件未改。

## §1 逐条判定

独立取证目录 `D:/tmp/b09-second-r7-independent`。 `headless.mjs` 用真实 Vue 2 实例运行侧栏的生产生命周期及方法，以响应式 watcher 模拟 App 的 `v-if`；查询使用可控返回，滚动使用可见集合替身。除特别注明，以下探针均用 `node D:/tmp/b09-second-r7-independent/<脚本>` 执行。

| 项 | 判定与实测 |
|---|---|
| **N08 · 指定反例闭合** | `ArtistPanel.vue:311,329–344` 以一次递增序号隔离本地名/UID 搜索。 `ownership.mjs` 在同一实际侧栏发 #1、#2，先让 #2 成功，再分别让 #1 失败或成功。两次最终均 `term:"Y:777",focusId:2,hits:[2],error:"",busy:false`。r6 基线 `responses.mjs` 在同轮自跑再现旧失败清空命中并挂错误。 |
| **N09 · 已开路径闭合** | `open-artist.js:13–16` 将未登记用 `artistId:null` 与当前检索词送入同一事件。 `ownership.mjs` 模拟已开面板切 `Y:999`，令首次读取失败并使用现有重试；两个请求均为 `/api/artist-panel?q=Y%3A999`，最终 `term:"Y:999",focusId:null,error:""`。r6 基线同类点击仅改输入，重试仍打旧 UID。关闭态新回归见 N11。 |
| **N10 · 名称／UID 清空闭合** | `ArtistPanel.vue:378–382` 清空走 `applySearch('')`，第 311 行使旧请求失效，第 316–320 行复位。 `ownership.mjs` 在途后清空，旧成功或旧失败均保持 `uiTerm:"",rawHits:null,error:"",busy:false`；清空后立即搜 #3，旧响应到达时新检索 `term:"Y:888",focusId:3,busy:true`，新响应才写 `hits:[3]` 并清忙态；无在途清空不新增请求，重开 `networkDelta:0,focusId:null`。 `replay.mjs` 只把清空方法换成 r6 原字节，`525-artist-search-ownership.test.js` 红 2 pass／2 fail，恢复绿 4／0。 |
| **归属单一性 · 未通过全路径** | `rg -n 'searchSeq' src/web` 只有 `ArtistPanel.vue:124,311,329,334,339,344`，仅一处产生；本地响应、错误、忙态、清空、重试共享序号，重试从 `:389` 原样传入本次词与目标。实际同一侧栏的主页 URL 识别会写同一 `busy/searchError/identify`，却无归属约束，见 N12。 |
| **N04–N07 抽查** | `lifecycle.mjs` 复跑同 flush 双击 `seen:[1,2],focusId:2`；两次普通重开 (Y:888、Y:777) 的 `focusId` 都为 null，888 按普通搜索定位 #3，重复挂载未叫回旧订阅。 `rg -n 'touchedImageIds\s*\?\?|next\.term|takeArtistFocusIntent|setArtistFocusIntent' src/web/misc-search src/web/artist-panel/ArtistPanel.vue` 零命中；`open-artist.js:9` 仍一次规范化并向两处复用。 |

## §2 新增缺陷

- **N11 · 关闭态点击未登记画师重复检索，后一次失败掩盖前一次成功。** G546 第 3 段要求本次只进入所点画师的既有核实流程。 `open-artist.js:12–16` 同时打开面板并发布 `artistId:null`，新面板 `ArtistPanel.vue:240` 收事件先查询。随后 `:249–251,383–387` 的挂载恢复因 `focusId=null` 同样成立，再查询同词。 `edge.mjs` 实跑关闭态单击 `Y:999`，请求数组为两条相同 `/api/artist-panel?q=Y%3A999`，序号已到 2。令第一条成功、重复第二条失败，界面显示 `hits:[],error:"检索失败，请重试"`。r6 留存副本 `unregistered-cold.mjs` 同形起点只出一条请求，成功返回 `hits:[9],error:""`。本轮统一事件发布引入重复检索，不能用注册目标是否为 null 区分「事件已处理」与「未执行挂载恢复」。
- **N12 · 主页 URL 识别绕过本单要求的统一归属。** `PanelHeader.vue:38–42,100–103` 的输入框允许用 Enter 提交 URL、空词或新检索词。 `ArtistPanel.vue:270–307` 的 URL 分支不产生/消费 `searchSeq`，却写共享识别结果、错误和忙态。 `edge.mjs` 驱动实际提交方法，URL 请求未返回时提交空词，随后旧 URL 成功把 `identify:{outcome:"candidate",label:"fixture previous URL"}` 写回 `term:""` 的侧栏。再并发 URL 与 `Y:888`，旧 URL 失败在新查询仍待返回时实际写 `busy:false,error:"识别失败，请重试"`；新查询成功后仍挂旧错误。此 URL 分支为既有代码，本轮并未改写它，本席按§2.4「响应／错误／忙状态／取消／重试全部消费同一归属」直接判缺口，不虚报为 r13 新增 URL 功能。G-CAND-526 原件 4605–4607 明确它是同一侧栏的既有搜索能力。

### 五项最高要求

| 项 | 判定 |
|---|---|
| 1 功能完整 | **FAIL**。N08、N09、N10 原路径已通过，N11 的关闭态点击和 N12 的跨入口取消／响应仍产生错误状态。 |
| 2 模块化 | **PASS（本轮四子条）**。接口、共灭、组合、状态登记与 20 KB 核查如下。 |
| 3 禁止补丁套补丁 | **FAIL**。一次点击同时由事件和挂载恢复发起检索，URL 识别绕过同侧栏请求归属。 |
| 4 禁止给不存在的东西加判定 | **PASS**。序号防止实测可达的乱序写回，本轮无无调用的公开面，N05、N07 的缺省未回退。 |
| 5 必须留下良好的修改空间 | **FAIL**。发起同一检索的权威分散于点击事件与挂载恢复，URL 和本地搜索各自写共同状态（N11、N12）。 |

### 模块化四子条

1. **接口依赖通过。** `open-artist.js:4,16` 经事件公开面发布，`ArtistPanel.vue:100,240,260` 经公开面订阅和退订，既有单向图未变，未访问其它模块内部字段。
2. **单一职责共灭通过。** 移走「向侧栏交付点击检索」，`open-artist.js` 的检索词、查看目标、开栏与发布一起失效；页面的两类点击是其消费入口。移走「运行侧栏检索」，候选组件改动段的请求序号、结果/错误/忙态写入、重试与取消同失效，消费方为侧栏头部、结果列表、挂载生命周期与 B09 事件。问题在同一职责内部的第二触发路径，非独立模块混置。
3. **组合通过。** 未新增 `extends`；仍经发布、挂载订阅与组件方法组合。
4. **状态纪律通过。** `searchSeq` 是 `ArtistPanel.vue:124` 的组件实例字段，唯一生产写者是 `:311`，实际读方在响应及忙态守卫。归属快照唯一模块级持有者仍为 `artist-focus.js:4` 的监听 Set，读写方未变。N12 判覆盖面，未发现新全局状态。

## §3 观察

- **B03 侧栏回归。** `rg --files tests/unit/web -g '*.test.js'` 展开 `store`、`panel-stream`、`panel-selection`、`artist-panel-model`、`675-artist-scope`、525 名称定位／生命周期／检索归属／杂图查看 4 件、526 关闭／继续／恢复／恢复后继续 4 件，合计 13 文件。 `node --test --test-timeout=60000 @files` 实跑 **45 passed／0 failed**，退出 0。
- **B09 定向。** `rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'` 加 `rg --files tests/unit/web -g '52[2-6]-*.test.js'`，共 34 文件，实跑 **148 passed／0 failed**，退出 0。
- **全量。** 本轮裸 `node --test` 首跑 **1542 tests／1541 pass／0 fail／1 skipped**，退出 0，未重现 r6 首跑的登录夹具 `waitFor timeout`。r6 当时用同一裸命令全量复跑为 1538/1537/0/1；此轮相对该绿态多 4 条，与新增检索归属用例一致。本轮原始输出 `D:/tmp/b09-second-r7-full.tap.txt`。
- **体积／校验。** 11 类代码扩展名按 `Length -gt 20000` 检查，**CODE_COUNT=0**，侧栏 19847 B。需求包 `PASS_PACKAGE_CHECKS_ONLY`，四校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B09`、`PASS ZERO-READER keys=1284`。归属快照 `modules=278 seq=70/5 missing=0 state=1`。
- **残余观察。** B09 批次表仍 `SKIP T6 无 fill.json`。组件取证使用真实 Vue 生命周期和生产方法，宿主装配／滚动及接口响应由探针控制。按本单未运行构建或浏览器 e2e。候选指纹末查无漂移。
- **不具备全量终局闸条件。** N08、N09、N10 的指定原反例计三项通过，N11 新回归及 N12 全路径归属缺口计两项失败。N04–N07 抽查与 gate 记录独立、不再计票。修复后仍须另派全量。

B09_BUILD_REVIEW_SECOND: PASS 3 / FAIL 2
