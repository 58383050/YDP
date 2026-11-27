# B09 施工 · 一审全量 r2

判据 = 项目最高要求（五项，源 `AGENTS.md`「最高要求」）；规则回 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`。
审核对象：代码＋用例＋归属快照。`artifacts/B09/plan.md` 按 2026-11-20 裁定作废，不作判据。
变异实验只在仓外副本 `D:\tmp\` 做。

## §1 结论

B09_BUILD_REVIEW: PASS 3 / FAIL 2

五 seq：522 PASS、523 PASS、524 **FAIL 1**（§7-N1）、525 **FAIL 1**（§3-①）、526 PASS。
缺口两条：① `unregistered` 无入口＝义务未完成（FAIL，阻塞点 `@B03 seq 505`）；
② 缩略图＝原文未要求（不 FAIL，归属 `@B10`）。
结构四条全过；零外连与 UI 继承全过；gate 全绿（1321/1320/0/1、COUNT=0、四校验器 PASS）。
两条 FAIL 均为「义务段无可运行证据」，不是 gate 红。

## §2 五 seq 逐条

原文核对：`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`
中 G-CAND-543/544/545/546/547 逐字与 `artifacts/B09/rules-522-526.txt` 一致（已 diff 字段 `rule[]`）。
自跑：`node --test` 十个 B09 文件 → `tests 53 / pass 53 / fail 0`。

### seq 522（G-CAND-543）

| 义务段 | 实现 | 用例（全部实测 ✔） |
|---|---|---|
| 321 顺序 Yande.re→IQDB→SauceNAO | `src/server/misc-search/sources.js:5-9`（`SOURCE_ORDER`，唯一顺序事实） | `522 来源顺序固定为 Yande.re → IQDB → SauceNAO` |
| 三者均保留、不得只启用一站 | `search-image.js:52`（按传入数组遍历，无 sourceId 分支） | `522 三站都必须有机会被调用，不得只跑一站`（断言三源 `calls.length===1`） |
| 顺序覆盖临时建议（换序不改判定） | `search-image.js:47` 默认参数、`:52` 循环 | `522 顺序是数据不是分支：换顺序只换调用次序，判定逻辑不变` |
| 接入状态不得虚构（Y 旧脚本≠新版已接；IQDB/SauceNAO 不得假称有 API） | `sources.js:15-22` `createUnconnectedSources()` 三站如实 `unavailable/not_connected`；`wiring/misc-search.js:18` 生产默认即此实现 | `522 生产默认来源未接入：不传来源即零外连、如实回报`（不传 `sources` 路径） |
| 不擅自外发图片/不建库（只读输入） | `enumerate.js:41-61` 只有 readdir/stat/read；`repository.js` 只写 020 两表 | `526 集成：关闭不删原图、不删图库表、不碰旧状态文件`（目录清单/`.yande_state.json` 字节不变） |
| 混合画师、逐图独立身份与证据（不按父目录推断） | `enumerate.js:50` 只记 `relPath`，无父目录画师字段；逐图行在 `misc_search_image` | `524 未核实记录不得凭猜测归组：无 verifiedArtist 一律不进画师组`（含 `parentFolder` 反例） |

判定：**PASS**。8 段义务的落法：①撤销 G19＝本功能存在（整批）；②混合画师＝本表第 6 行；
③321 顺序＝第 1—3 行；④出处可信度＝第 5 行＋seq 523 的核实判定；⑤只读不建库＝第 5 行；
⑥旧脚本隔离＝第 5 行（`rg "yande_similar|open_artist_waterfall" src` 零命中；`pick(` 的三处命中
分别是 `group-results.js:27-29` 的本地过滤器与 `waterfall/sort-key.js`、`platform/priority.js` 的同名局部函数，与旧脚本无关）；
⑦接入不得虚构＝第 4 行；⑧【已由后发 G544—G547 定案】为指向 523/524/525/526 的交叉引用段，由后四 seq 承接。
「接入不得虚构」为如实回报而非假实现，与原文「需要核实实时服务限制和合法访问方式」不冲突。

### seq 523（G-CAND-544）

| 义务段 | 实现 | 用例 |
|---|---|---|
| 依序搜索、核实即停（不强制三站全查） | `search-image.js:52-68`（`stopped` 后余站入 `notQueried`） | `523 核实到原创发布链接＋作者即停止后续来源`（断言 `sources[1/2].calls.length===0`） |
| 区分匹配与原创：转载/相似/相同/无 source 继续查 | `verify.js:6-16`（只认 `kind==='original'`＋非空 `originalUrl`＋`artist.id/name`） | `523 只命中转载图继续下一站，命中即停`、`523 相似图／相同图不算核实：仍需原创链接与作者` |
| 作者冲突不算核实，继续下一站 | `verify.js:29-34`（同站多作者＝`conflict`） | `523 单来源内作者冲突不算核实，继续下一站` |
| 耗尽/受限/超时/异常不冒充已查，逐项留痕 | `search-image.js:39-44`（`failed`≠`no_match`）、`:24-36`（抛错记 `error`） | `523 三站耗尽：无命中记为 no_match，逐项留痕`、`523 受限／超时／无法调用：不冒充已查，状态 failed 并逐项记错误`、`523 抛错的来源按 error 记录，其余来源继续查` |
| 继承 G543 安全范围（逐图、不改名/搬移/建库） | 同 522 只读链 | `526 集成：关闭不删原图、不删图库表、不碰旧状态文件` |

判定：**PASS**。5 段义务逐行对应（①依序停搜 ②匹配≠原创 ③耗尽/受限/异常 ④继承安全范围 ⑤不扩大范围＝分组留给 524）；
四类「不算核实」（转载、相似、相同、无 source）与作者冲突各有用例；`failed` 与 `no_match` 分离有断言。

### seq 524（G-CAND-545）

| 义务段 | 实现 | 用例 |
|---|---|---|
| 默认按已核实画师分组，非混排长列表 | `group-results.js:23-30`（`groups/unknown/conflict/failed` 四区） | `524 按已核实画师分组，数量只来自真实结果`、`524 四区互斥独立：…` |
| 名称/稳定 ID＋本批真实数量 | `group-results.js:17`（组内 `images`）、前端 `result-model.js:65` `count=group.images.length` | `524 分组数量只取返回载荷：组内 images.length，区总数取 counts` |
| 仅可靠身份归组；未知/冲突/失败另列；区分无出处与服务故障 | `group-results.js:24-29`（`no_match`→unknown、`conflict`→conflict、`failed`→failed） | `524 证据不足进 unknown，与服务失败 failed 分开`、`524 多候选冲突单列 conflict，不并入任何画师组` |
| 逐图独立留证（本地路径、三站状态、可信链接、候选、冲突证据） | **未决行**有（`repository.js:9-27`）；**已核实行没有**：`saveVerified` 把 `evidence` 置 NULL（`repository.js:81-89`），020 的 CHECK 更强制 `verified ⇒ evidence IS NULL`（`020_misc_search.sql:32`） | `524 逐图证据按来源返回顺序呈现…` 只喂合成载荷，不覆盖「已核实行从库里读回」路径（见 §7-N1 实测） |
| 分组仅为视图、不合并原创网址 | `group-results.js:17-19`（组只存 `{artist, images}`） | `524 分组不合并原创网址：同一画师各图保留各自证据` |
| 分组顺序稳定（不依赖字典序） | `group-results.js:20`（Map 插入序） | `524 分组顺序稳定：按首次出现，不依赖字典序` |
| 绝不借分组自动建库（无写入） | `group-results.js`/`view.js` 无 INSERT/UPDATE | `525 未核实记录不进画师组，也不给「查看画师」入口`、`525 只读面：本域 api 只导出四个既有端点调用…` |

判定：**FAIL 1**（逐图「逐来源实际查询状态」在已核实行丢失，见 §7-N1；`缩略图` 见 §3-②）。
6 段义务：①默认分组＋真实数量 ②仅可靠身份归组＋区分无出处/故障 ③逐图独立留证（**FAIL**）
④继承来源与停止条件（由 522/523 承接）⑤绝不借分组建库 ⑥入口/留存指向 525/526（交叉引用段）。其余 5 段 PASS。

### seq 525（G-CAND-546）

| 义务段 | 实现 | 用例 |
|---|---|---|
| 只对用户点击的那一个已核实组给入口；无隐式建档 | `view.js:38-53` 仅 `groups` 带 `viewArtist`；`MiscSearchPage.vue:55-63` 按钮只在组标题行 | `525 未核实记录不进画师组，也不给「查看画师」入口`（三区记录无 `viewArtist` 键） |
| 已存在绑定：按稳定身份定位，不按重名/父目录/转载 tag，不跨来源合并 | `view.js:14-36` 只查 `listAccountsByPlatformUid(platform, artist.id)`、`listConflictRows`；`group-results.js:7-9` 分组键含 `verifiedSourceId` | `525 已登记：按来源稳定 ID 命中现有画师…`（`lookups==[['Y','a1']]`）、`525 重名不合并、不定位…`、`525 跨来源不合并…`（单元＋集成） |
| 尚未登记：只允许进入既有「一次处理一位画师」核实/添加流程 | 现状：按钮禁用并给原因（`view-artist.js:22-34`） | `525 未登记：既有「一次处理一位画师」落库面不存在，按钮禁用并如实给原因`（见 §3-①） |
| 存疑/多候选保持未核实，不把「查看画师」当身份确认绕道 | `view.js:21-29`（`disputed` 不给 `artistId`）；`view-artist.js:35-44`（只展开证据） | `525 冲突：同一稳定身份被绑到多个画师 → disputed…`（单元＋集成）、`525 存疑：只给查看证据，不提供任何确认身份的落点` |
| G14 与只读边界：无批量添加/导入/改名/移动/删除 | `misc-search-api.js` 只导出四端点；页面无多选/批量控件 | `525 只读面：本域 api 只导出四个既有端点调用…`（导出面清单反证） |

判定：**FAIL 1**（`unregistered` 无入口，见 §3-①）。
7 段义务：①只对点击组给入口 ②已存在绑定按稳定身份 ③尚未登记（**FAIL**）④存疑/多候选 ⑤G14 与只读边界
⑥继承前序（交叉引用，由 522—524 承接）⑦只读审计（Grill 轮次说明，非实现义务）。其余 5 段 PASS。

### seq 526（G-CAND-547）

| 义务段 | 实现 | 用例 |
|---|---|---|
| 跨会话只留待办/未完成：未核实、冲突、无匹配待判、限流待重试、未完成进度 | `020_misc_search.sql:20-23`（`status` 五值，`verified` 之外皆未决）；`misc_search_batch.status` 保存进度 | `526 新建批次：逐图 pending，进度可跨会话读回`、`526 未决原因与检查点分别落库：失败不等于无命中` |
| 已决结果不留长期历史；关闭只删本批已决 | `repository.js:103-114`（`DELETE … status='verified'`；无剩余才删批次） | `526 关闭批次：删已核实且已完成，保留未决项与批次进度`、`526 集成：关闭批次只删本批已决逐图结果，未决项与批次进度保留`、`526 全部已决时关闭批次：批次一并消失，不留空壳历史` |
| 不删原图/正式图库/索引/旧状态文件 | 同一 SQL 只触 `misc_search_image`；`enumerate.js` 只读 | `526 集成：关闭不删原图、不删图库表、不碰旧状态文件` |
| 未决≠失败可忽略：各自保留真实原因、稳定标识、指纹、来源状态、候选、检查点 | `repository.js:9-27`（`relPath`/`sha256`/`attempts`/`notQueried`/`failureReason`） | `526 未决原因与检查点分别落库：失败不等于无命中`、`526 集成 HTTP：默认来源零外连，三站如实报未接入并留待重试` |
| 待重试必重问（不得永久跳过） | `advance-plan.js:8`（`AWAITING_QUERY={pending,failed}`）、`:20` | `526 推进判定：限流/网络失败待重试与尚未处理都再问一次…`、`526 集成：来源限流待重试 → 下次推进重新查询，恢复后落已核实` |
| `limit` 只决定本次张数、进度可续、不饿死后面 | `advance-plan.js:12-15`（未问过先于待重试）、`wiring/misc-search.js:41-89` | `526 推进顺序：未问过的先问，待重试的后问…`、`526 集成 HTTP：limit 按张数截断，分次推进续上同一批进度` |
| 内容变更不复用过期结果 | `advance-plan.js:17-22`（`reset`）、`repository.js:70-79`（同一 UPDATE 换指纹清结论） | `526 内容变更不复用旧结论：重置只清本图，指纹同步换新`、`526 集成：内容变了不复用旧结论，重跑后按新内容重新判定`、`526 集成：文件…消失 → failed(file_missing)` |
| 只限新版搜图结果（不覆写旧 `.yande_state.json`） | 020 两表 + `repository.js` 唯一写者 | `526 集成：关闭不删原图、不删图库表、不碰旧状态文件` |

判定：**PASS**。6 段义务逐段有对应行（①保留范围 ②已决不留历史 ③未决不忽略 ④只限新版 ⑤前序保留 ⑥工程细节非用户选择）；
`planQuery` 是「要不要再问」的唯一判定，无重复实现。



## §3 缺口裁定

两条均回原文判定；原文引自 `G_CURRENT_EFFECTIVE_CLEAN.json` G-CAND-546 rule 3、G-CAND-545 rule 3。

### ① `unregistered` 无「新建画师并绑定」入口 → **义务未完成（FAIL）**

原文（G-CAND-546 rule 3）：「当点击的可信画师尚未入库时，**只允许进入现有「一次处理一位画师」的搜索、
证据复核、身份确认及添加流程**，最终仍须用户明确核实与确认」。
这是 seq 525 的「尚未登记」义务段本身，不是可选增强；它要求的是**入口**，不是「按钮禁用＋原因」。

施工现状：`view-artist.js:22-34` 对该态返回 `enabled:false`、`reason:'missing_single_artist_add_flow'`，
`target:null`（无落点）。页面因此不提供任何进入路径（`MiscSearchPage.vue:254-262` 对 `!enabled` 直接 return）。

该态的真实原因经核：目标流程本身尚未跑通，登记在案——
`artifacts/B03/fill.json` rows[505]（G-CAND-526）`status=未实现`，原文为「真实 UI 链路无法进入人工确认：
UI 唯一 `/api/identify` 调用方只提交 `{ url }`，该分支候选不带 `candidateId`，`SearchCandidates.vue:35`
仅在 `c.candidateId` 存在时才渲染『确认绑定』」。即：组件与端点碎片都在
（`identity/identify.js:83-95`、`binding.js:156-166`、`identity/routes.js:28-32`、`SearchCandidates.vue:33-43`），
**端到端入口不在**。

因此本段的义务在当前仓库里无法完成，但「无法完成」≠「原文未要求」：
原文明确要求该入口存在，B09 交付的是禁用按钮，该义务段无可运行证据。判 **义务未完成**。

归属与整改口径：阻塞点在 seq 505（`@B03`，`未实现`），不在 B09 自造第二套注册。
但 B09 侧并非无事可做——入口所需的会话态写入口已存在（`shell/store.js:117` `setPanelSearch`、
`:137` `setViewingArtist`），把该画师的可信来源 UID 预填进既有侧栏检索是一次接线，不是新子系统；
当前 `open-artist.js:5-10` 只写 `panelMode/viewingArtist/panelOpen`，未预填检索词，也未对 `unregistered` 分支接线。
整改应：`unregistered` 组按钮指向「打开既有侧栏＋预填该画师可信 UID/主页」，
由 505 修好后再打通到确认/添加；在此之前该 seq 记 FAIL 并写明依赖 `@B03 seq 505`。

另：报告 `report-b09-web.md:5` 称 `registerArtist()`「全仓 rg 只命中定义本身」不实（多处测试调用它）；
正确表述是「零生产调用方」。结论方向不变，证据文字须更正（见 §7-N2）。

### ② 无杂图缩略图端点、只显示本地路径 → **原文未要求，归属 `@B10`**

原文（G-CAND-545 rule 3）：「每张原图仍有独立可追踪的本地路径/文件标识、**缩略图**、
逐来源…实际查询状态、可信原作品链接、匹配候选及冲突证据」。

「缩略图」在本工程内只能由后端提供杂图本地字节；现有 `preview` 域只服务已入库作品
（`src/server/preview/routes.js:29` `/api/preview/hd/:workId`，读 `waterfall` 记录）。
本批 5 条规则（543—547）中没有任何一条规定缩略图的尺寸、来源或渲染要求，
也没有规定结果页必须渲染图片；自造字节端点属「为不存在的东西加公开面」（最高要求 4）。

结论：**本批原文未要求缩略图渲染**——该词出现在「逐图留证」的构成列举里，
而本批可核的留证载体是路径/标识/状态/链接/候选/冲突证据（均已实现）。
按 §2 判定口径，此项**不计 FAIL**；显示本地路径已满足「可追踪」。
若后续确要缩略图，需新增只读杂图字节端点（新公开面＋路径安全边界），归属 **`@B10`**（设置与界面批，
`SCHEDULE.md:199` 列 seq 504 为该批的预览卡片网格条目），不在 B09 记欠账。

> 口径说明：判据取「本批未规定其形态＝不构成本批义务」；若二审认为列举本身即义务，
> 本项应改判 FAIL 并归 `@B10` 承接，请二审明示。


## §4 结构四条

依据：真实 `import`（`node tools/export-contract.mjs` → `artifacts/B05/m5/build/contract-snapshot.json`，
247 模块）＋逐文件读导出面与全部调用方。

### 4.1 依赖单向 · PASS

`misc-search/*` 的 import 面只有三项：域内文件（`./sources.js`、`./verify.js`、`./group-results.js`）、
`../db.js`（`repository.js:5`，事务包装）、`../errors.js`（`routes.js:3`、`enumerate.js:8`）。
无一条指向 `../http/*`、`../wiring/*`、`../main.js`。

`src/web/misc-search/*` 只 import 同目录文件、`../shell/tokens.json`、`../shell/store.js`（`open-artist.js:3`）；
不 import `src/server/*`。

装配方向单向：`main.js:239` 构造域 → `:330` 注入 `services.miscSearch` → `http/routes.js:111`
`...createMiscSearchRoutes({ miscSearch })`。`misc-search/routes.js` 只解包参数、调域方法（`:10-32`），
不写判定。

唯一可议点（不阻断）：`src/server/http/routes.js:65` 的 `readBytes` 经 `reveal.absolutePathOf` 读本地字节，
与杂图无关、未被 misc-search 使用；不构成 misc-search 的依赖。

### 4.2 单一职责（共灭问答）· PASS

逐个模块答「移走这个问题，哪些输出一起失效」：

| 模块 | 承担的问题 | 移走后一起失效的输出 | 判定 |
|---|---|---|---|
| `sources.js` | 三站身份与顺序、生产默认未接入实现 | `SOURCE_ORDER` 顺序、`SOURCE_PLATFORM` 平台映射、`createUnconnectedSources` 默认源；`searchImage` 默认参数、`view.js:15` 平台判定全部失效 | 单一 |
| `verify.js` | 单站结果「算不算核实原创」 | `attempt.verdict`、`searchImage` 的 `stopped` 触发、`statusOf` 的 `conflict` 分支 | 单一 |
| `search-image.js` | 单图三站依次外查编排（含停搜与留痕） | `attempts`/`notQueried`/`verifiedArtist`/`verifiedSourceId`/`originalUrl`/`status` 一起消失 | 单一（编排） |
| `group-results.js` | 记录 → 四区（按核实画师分组） | `groups`/`unknown`/`conflict`/`failed` 四区与组内 `images` 一起消失 | 单一 |
| `view.js` | 结果页视图：四区 + 每组「查看画师」三态 | `read()` 返回的 `groups[].viewArtist` 与四区（`viewOf` 是唯一调用 `groupByArtist` 的地方，`view.js:39`）一起消失 | 单一 |
| `repository.js` | 020 两表的唯一读写面 | 建批次/进度/逐图结论/证据/关闭清理全部失效 | 单一 |
| `advance-plan.js` | 「这张图现在要不要再问、先问谁」 | `advance()` 的 `skip/missing/query(reset)` 判定与推进顺序一起消失 | 单一 |
| `enumerate.js` | 用户目录只读枚举＋内容指纹 | `createBatch` 的图清单与 `content_sha256` 一起消失 | 单一 |
| `misc-search/routes.js` | 四端点参数解包 | 四个 HTTP 路径消失 | 单一 |
| `wiring/misc-search.js` | 域装配与四个消费面 | `createBatch/advance/read/close` 一起消失 | 单一（组合根） |
| `MiscSearchPage.vue` | 结果页渲染与交互 | 页面本身 | 单一 |
| `result-model.js` | 载荷 → 渲染行/四区/总数 | 页面四区与逐图三行来源 | 单一 |
| `view-artist.js` | 三态 → 按钮可用性/文案/落点 | 组标题按钮三态 | 单一 |
| `open-artist.js` | 「查看画师」→ 既有侧栏会话态 | 唯一落点（`MiscSearchPage.vue:261`） | 单一 |
| `misc-search-api.js` | 四端点唯一 HTTP 出口 | 页面全部网络调用 | 单一 |
| `misc-search-labels.js` | 文案唯一出处 | 页面与两个模型的全部中文文案 | 单一 |

重点复核 `repository.js`：16 个方法（`createBatch/getBatch/listImages/countByStatus/resetForNewContent/
saveVerified/saveUndecided/closeBatch` 等）全部围绕「020 两表的读写」一个问题——移走「杂图搜图持久化」
这个题，它们无一会剩下独立价值，符合共灭。它不承担 HTTP、不承担分组、不承担指纹计算（指纹由 `enumerate.js` 算好传入），
没有「还…还…顺手…」。

重点复核 `wiring/misc-search.js`：只做三件事——构造域内实例（`:19-21`）、把推进/读/关闭串成四个用例面（`:30-109`）、
把 `planQuery` 的结论落到仓库调用。分组、视图、枚举、指纹、判定都不在本文件实现。四个导出面即该域对外全部能力。

重点复核 `MiscSearchPage.vue`（14 026 B，本批最大文件）：模板=四区＋单图详情；脚本=调用 api、持有本地 UI 态
（`root/busy/error/openGroups/selected`）、把 action 转给 `openArtistTarget`。没有身份判定、没有数量计算、
没有网络细节。职责为「结果页渲染与交互」一件。

### 4.3 组合优先于继承 · PASS

`rg -n "extends" src/server/misc-search src/web/misc-search src/server/wiring/misc-search.js` 零命中。
复用全部走函数注入与组合根：`createMiscSearchDomain({ db, identityRepo, sources, fsOps, clock })`、
`createResultView({ identityRepo })`、`createMiscSearchRoutes({ miscSearch })`、`searchImage({ image, sources })`。
`MiscSearchPage.vue` 是 `export default { name, data, computed, methods }` 的普通对象组件，非 mixin 链。

### 4.4 状态纪律 · PASS

`contract-snapshot.json` 的 `stateHolders` 为空数组，本域 16 个模块无一条 `@state-holder` 登记，与代码一致：
- `src/server/misc-search/*`：无模块级 `let/var`；`repository.js` 的可变状态只在 `createMiscSearchRepository`
  闭包内（`db` 句柄、`clock`），不跨实例共享。
- `src/web/misc-search/*`：`MiscSearchPage.vue` 的 `data()` 是组件实例态（Vue 组件态，非模块级）；
  `open-artist.js` 写的是既有 `shell/store.js`（豁免名单内）的会话态，不自建第二份。
- 其余全部纯函数：`verify.js`、`group-results.js`、`advance-plan.js`、`result-model.js`、`view-artist.js`、`misc-search-labels.js`。

### 4.5 单文件 20 KB · PASS

十一种扩展名扫 `src,tests`：`>20000` count=**0**（两份 JSON 数据文件 `pinyin-table.json`/`tag-cn.json` 不在扩展名内）。
本批最大件 `MiscSearchPage.vue` 14 026 B，其余 ≤ 5 325 B。


## §5 零外连与 UI 继承

### 5.1 零外连 · PASS

`rg -n "fetch\(|undici|node:https?|require\('https?'\)|from 'net'|node:net|node:dns|node:tls"`
扫 `src/server/misc-search`、`src/server/wiring/misc-search.js`：
**零命中**（唯一 `fetch(` 在 `src/web/misc-search/misc-search-api.js:15/23/31/35`，
都是同源 `/api/misc-search/...` 相对路径字面量，属浏览器侧同源调用，不是外连）。

仓外副本变异（`D:\tmp\b09-mut-20261122a`，仅复制 `src/server/misc-search/*.js` 与
`tests/unit/misc-search/522-source-order.test.js`）：

```
基线    : tests 5 / pass 5 / fail 0
注入    : sources.js 末尾追加 `const _m = () => fetch('https://example.test/x');`
结果    : ✖ 522 杂图搜图模块不含任何网络能力（静态守卫）   fail 1
还原后  : tests 5 / pass 5 / fail 0
```

静态守卫有效（`522-source-order.test.js:79-93`，禁 `node:(http|https|net|dns|tls)`、`undici`、`fetch(`）。

生产默认路径另有两重证据：`sources.js:15-22` 的 `query()` 只有一条 `return`；用例
`522 生产默认来源未接入：不传来源即零外连、如实回报` 与
`526 集成 HTTP：默认来源零外连，三站如实报未接入并留待重试` 分别钉住函数层与域层。

### 5.2 UI 继承原件 · PASS

取值来源逐一核对（`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`）：

| 本页取值 | 位置 | 原件出处 |
|---|---|---|
| 间距 8px（`--ms-gap`） | `MiscSearchPage.vue:183` ← `tokens.layout.gapPx=8` | 第 66 行 `customStyle` `.posts-image-card{margin-bottom:8px}`（偏移 4349 实测命中） |
| 圆角 4px（`--ms-radius`） | `:184` ← `tokens.layout.radiusPx`；行/区/详情另硬编码 `4px`（`:323/:376/:394`） | 第 66 行 `.justified-container .post-image{border-radius:4px}`（偏移 5190 实测命中） |
| 卡片底色 `#dcdcdc` | `:418` `.ms__path` | 第 66 行 `.justified-container .posts-image-card{background-color:#dcdcdc}`（偏移 4818 实测命中） |
| 悬停反馈（`opacity`+过渡） | `:382-386` `.ms__row:hover` | 第 66 行 `.posts-image-card:hover`（偏移 6228 实测命中） |
| 字号/控件高 | `:185-186` ← `tokens.layout.controlFontSizePx=13`、`titleFontSizePx=18` | 第 63 行 `#enter-masonry{…font-size:13px…}`、`:64` 同类构件 |
| 预览圆角 5px / `--gap:24` 参照 | 报告 `report-b09-web.md` §7 引用 | 第 64 行 `img.preview{border-radius:5px}`（偏移 1360）、`.mm-masonry{--gap: 24}`（偏移 1467）——均实测存在 |

无自造配色体系：全部颜色走 `tokens.colors.{light,dark}`（`:187-190`），`#dcdcdc` 与 `#000000de`
两处字面量与原件/既有 token 同值。无新间距刻度（只用 8/4/2px 三档，2px 见 `:367/:425/:438` 为同组内间隔）。
不引入与原件不兼容的视觉体系：无图标库、无新字体、无新阴影。

### 5.3 只读边界 · PASS

`enumerate.js:41-61` 只有 `readdirSync/statSync/readFileSync`；`repository.js` 只写 020 两表；
页面无改名/移动/删除/导入控件（`MiscSearchPage.vue` 模板中按钮只有 开始/继续/关闭/组展开/单图/查看画师）。
`526 集成：关闭不删原图、不删图库表、不碰旧状态文件` 以目录清单、`.yande_state.json` 字节、`local_file` 行数三条断言钉住。

## §6 gate

全部由本席实跑（`cwd = D:\program files\tools\codeg-YDP`）。

| 项 | 命令 | 末行 / 结果 |
|---|---|---|
| B09 53 条用例 | `node --test` 十个文件（5 单元 + 3 集成 + 2 web） | `tests 53 / pass 53 / fail 0` |
| 全量 | `node --test` | `tests 1321 / pass 1320 / fail 0 / skipped 1`（＝基线） |
| 单文件体积 | 十一种扩展名扫 `src,tests`，`>20000` | `COUNT=0` |
| 批量计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次表 | `node tools/verify-batch-table.mjs B09` | `PASS BATCH-TABLE B09` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1200`（`TEST_ONLY createStreamHandlers.waterfall-changed`，非本批） |
| 迁移命名 | `^\d{3}_[a-z_]+\.sql$` 逐名核对 | 020_misc_search.sql ✔；编号接 019；017—019 mtime 均 2026-11-20（020 为 11-22），早于本批施工，未被改写（均为未跟踪文件，无 git diff 可判，故以 mtime 为据） |

补充实测（非 gate 项）：`export-contract.mjs` → `modules=247 seq=34/30 missing=2 state=0`，
`seqMissing=[124,125]`（B05 M5 遗留，非 B09）。红态未重跑全量（报告所载移走 `view.js`/`repository.js`/
`advance-plan.js` 后 `fail 1/2`）；本席另在仓外副本复现了 `fetch(` 守卫红态（§5.1），与报告一致。

## §7 新问题

### N1（阻断）· 已核实图的「逐来源查询状态」在持久化后丢失 — seq 524

原文（G-CAND-545 rule 3）：「每张原图仍有独立可追踪的本地路径/文件标识、缩略图、
**逐来源 Yande/IQDB/SauceNAO 实际查询状态**、可信原作品链接、匹配候选及冲突证据」。

实测（仓外探针 `D:\tmp\b09-probe-attempts3.mjs`，真实 `migrate`＋真实域＋真实 SQLite）：
假源在 yande 返回 1 条 `original`（含作者/链接）＋1 条 `similar`，然后

```
status= verified attempts= null notQueried= null
```

即：一张已核实的图，经 `domain.read()` 读回时 `attempts`/`notQueried` 均为 `null`。
前端 `result-model.js:17-43` 因此把三站全渲染成 `absent`（「未查询」），
而事实上 yande 查过、iqdb/saucenao 因核实即停未查——正是原文要逐图留证的两种事实。

成因是设计层（不是漏写）：
- `saveVerified` 写 `evidence = NULL`（`repository.js:81-89`）；
- 迁移用 CHECK 把它变成库级不变量：`status <> 'verified' OR (… AND evidence IS NULL)`（`020_misc_search.sql:32`）；
- 用例 `526 未决原因与检查点分别落库…` 还断言 `rows[0].attempts === null`（`526-persist-undecided.test.js:65`），
  把「已决行不留逐站证据」固化成了通过条件。

为什么算「义务未完成」而不是「原文未要求」：原文这句的主语是「每张原图」，
没有排除已核实的图；且同一句紧接着要求「匹配候选及冲突证据」——冲突候选恰恰只出现在
已核实过程里（`verify.js:29-34` 的 `conflict` 判定、`attempts[].candidates`）。
只有未决行留证，等于把这条义务砍掉一半。

另与 526 无冲突：526 要求「关闭批次后不额外保留**已决定结果的完整历史**」，
管的是**跨会话保留范围**；524 要求的是**当前结果页**上逐图可追溯。
两者不矛盾——保留「本站查了没、另两站为何没查」这一行状态，不构成「完整逐图历史」。
但 526 侧现有用例把「已决行 evidence 为 NULL」当成不变量，整改时须同步改该断言，
否则两条规则会互相打。

整改方向（不指定实现，供施工方选择）：让 `verified` 行保留最小逐站状态
（哪站核实、哪站因停搜未查、哪站查了没中），与「关闭批次删除已决行」解耦；
或把「逐站状态」放进独立的、随批次关闭一并清理的表。两种都不违反 526。

### N2（非阻断，证据文字须更正）· `registerArtist` 「零调用方」表述不实

`report-b09-web.md:5` 与 `view-artist.js:23` 注释均称 `registerArtist()` 全仓只命中定义本身。
实测 `rg -n "registerArtist" src tests` 命中 `tests/unit/identity/societies.test.js:12/16/40…`、
`tests/integration/artist-panel/sup-13-restart-snapshot.test.js:18` 等多处调用。
正确表述是「零**生产**调用方」。结论方向不变（它不是入口），但注释与报告是给后续维护者的线索，
须改准；否则下一轮审核会按不实文字判。

### N3（非阻断）· 报告自报 gate 与实测不一致

`report-b09-store.md` §4b 自报「全仓 `node --test` 不是全绿，8 条失败在 similarity 域」；
本席实跑全量为 `1321/1320/0/1`，全绿。报告写于并行会话在途时点，属时间差，不作为本批缺陷；
仅提示：批次收口证据须以收口时点实跑为准。

## §8 观察项

1. 状态词表与来源实际用词不一致：`misc-search-labels.js:16-22` 的 `ATTEMPT_STATUS_LABELS`
   键为 `ok/unavailable/rate_limited/timeout/error`，但来源侧实际返回 `status:'limited'`
   （`523-stop-on-verified.test.js:124`）与 `status:'timeout'`；`labelOf` 查不到就回退
   `String(key)`（`misc-search-labels.js:60-63`），于是详情里出现原文 `limited`。
   同理 `result-model.js:29` 的 `reasonLabel` 直接 `String(attempt.reason)`，`deadline_exceeded`
   这类原因不经词表。不违反原文（原文只要求「如实」），但同一条事实在两处用两套词。
2. `view-artist.js:45-46` 的 `unknown_state` 分支：服务端 `view.js` 只产出三态，此分支不可达。
   与最高要求 4「不写不可达分支」擦边；因是纯展示函数的防御性兜底且有用例覆盖，
   建议整改时要么删、要么在 `view.js` 侧写明唯一三态来源。
   （同型：`result-model.js:37` 的 `absent` 态在「已核实行」路径上恒真——因为 §7-N1 让
   `attempts/notQueried` 都是 `null`；N1 修好后该态才只代表「后端真没这条」，语义才会恢复。）
3. `wiring/misc-search.js:21` `absoluteOf` 用 `'/'` 硬拼路径；Windows 下 `rootPath` 已是反斜杠，
   得到混合分隔符。`fs` 在 Windows 上容忍，功能不受影响；跨平台一致性可由后续统一路径构造点收敛。
4. `advance()` 的 `missing` 分支对 `image.status === 'failed' && failureReason === 'file_missing'`
   直接 `continue` 且不计入 `processed`（`wiring/misc-search.js:51-59`）。语义上是「已如实记过、不重复写」，
   但循环不因「连续无进展」提前结束——若整批都是 file_missing，单次 `advance` 会把整批扫一遍
   （只读 stat/read，不查询），`processed` 返回 0。
   与 526「limit 只决定本次问几张」不冲突（没问），但建议在报告里写明，避免后续误判为饥饿。
5. `526-batch-persist.test.js:124` 断言 `counts` 全字段相等；将来新增状态值即红，属轻微风险，非本批问题。
6. 关闭「全部已决」的批次后页面报错：`repository.closeBatch` 在 `remaining===0` 时连批次行一起删
   （`repository.js:107-108`），而 `MiscSearchPage.vue:248-252` 的 `close()` 随后 `refresh(result.batchId)`
   → `GET` 命中 `notFound('batch_not_found')`（`wiring/misc-search.js:93-94`）。
   实测（`D:\tmp\b09-probe-close.mjs`）：`closed={"removed":1,"remaining":0,"batchKept":false}`，
   紧接着 `read` 抛 `batch_not_found`。
   未违反原文（原文未规定 UI 错误形态），但用户体验上是「关完报错」，建议整改时 `batchKept===false`
   直接回空态而不是再读一次。
