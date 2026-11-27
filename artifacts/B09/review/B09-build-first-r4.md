# B09 施工一审增量 r4

## §1 结论

B09_BUILD_REVIEW: PASS 6 / FAIL 4

判定对象＝工作树当前 B09 面；判据锚点＝二审 r1 §9 的 F01—F10（原文见本轮派单 §1，未改写）。
逐条：F01 闭合、**F02 未闭合**、F03 闭合、**F04 未闭合**、F05 闭合、**F06 未闭合**、F07 闭合、F08 闭合、F09 闭合、**F10 未闭合**。
五条最高要求：功能完整 FAIL（F02/F04/F06）｜模块化 PASS（四子条＋20 KB）｜禁止补丁套补丁 PASS｜禁止给不存在的东西加判定 PASS｜留下修改空间 FAIL（F02 候选两套表示、F10 死变量与不可追溯色值）。
定向 14 文件 79 条全绿、全量 `node --test` 1363/1362/0/1、体积 COUNT=0、四校验器 PASS；本轮 FAIL 均为功能/视觉义务缺口，不是用例红。

## §2 F01—F10 逐条

| 项 | 判定 | 自跑命令与实际输出 | 原文句 / 落点 |
|---|---|---|---|
| F01 · 524 | **闭合** | `node --test --test-reporter=spec --test-name-pattern="缩略图" tests/integration/misc-search/526-batch-persist.test.js` → `✔ 524 集成 HTTP：缩略图读面返回原始文件字节与真实类型，只按 batch+image 定位`，`tests 2 / pass 2 / fail 0`。`tests/unit/web/524-misc-search-page-wiring.test.js` 的「图行与详情都渲染逐图缩略图」亦绿。 | G545 第 3 段：「每张原图仍有独立可追踪的本地路径/文件标识、缩略图、逐来源…实际查询状态」。落点：`MiscThumb.vue:8-16`（`thumbUrlOf` 唯一地址面）、`MiscImageRow.vue:10`、`MiscImageDetail.vue:6`、`routes.js:25-39`（raw 字节）、`image-bytes.js:31-43`（404/415 区分）。观察 O1：字节是原图直出，无服务端缩放。 |
| F02 · 524/525 | **未闭合** | 探针 `node D:\tmp\b09-r4\probe.mjs`：`F02 detailBoundCandidateKeys ["artist","kind","originalUrl","workUrl"]`；`F02 detailBoundValues {"sourceLabel":null,"kindLabel":null,"artistName":null,"artistId":null,"conflict":null}`；同一载荷的 `F02 flattenedRow` 为 `{"sourceId":"yande","sourceLabel":"Yande.re","kindLabel":"原创","artistId":"a1","artistName":"甲","conflict":false}`。 | G545 第 3 段「匹配候选及冲突证据」；G546 第 4 段「用户可查看相关真实候选证据及进入既有核实流程」。缺陷：`result-model.js:70` 把**原始** `attempt.candidates` 交给详情（`MiscImageDetail.vue:30` `:candidates="source.candidates"`），而 `MiscCandidateList.vue:13,14,23-24,29` 读的是模型 flatten 后的 `sourceLabel/kindLabel/artistName/artistId/conflict`；两套形状未对齐，作者、来源、类型、冲突标记全为空。链接可见、作者证据不可见，故不满足「作者证据」。 |
| F03 · 524/525 | **闭合** | 探针：`F03 groupKeys ["yande\|dup","saucenao\|dup"]`、`F03 rowKeys` 同值、`F03 pageToggleByRowKey true`、`F03 panelKeyAndOpenUseRowKey true`。变异副本把 `groupKeyOf` 改为裸 ID：`node --test … 524-group-by-artist.test.js` → `✖ 524 同 ID 不同来源各自成组：组键带来源限定…`，`tests 8 / pass 7 / fail 1`；同一组用例在未变异候选上 `23/23` 绿。 | 来源限定标识贯穿：`group-results.js:7-9`（唯一组键＝来源+稳定 ID）、`view.js:42`（`key: group.key`）、`result-model.js:112`（`rowKey: group.key`）、`MiscGroupPanel.vue:10,13,22,39`（`:key`/展开/上抛全用 `rowKey`）、`MiscSearchPage.vue:138-142`（`toggle(rowKey)`）。 |
| F04 · 526 | **未闭合** | 探针（真实 migrate＋SQLite，重开新域对象）：`F04 restartRead {"batchId":1,"status":"open","counts":{"pending":2,…},"zones":["groups","unknown","conflict","failed"]}`；`F04 sameRootCreatesSecondBatch {"first":1,"second":2}`；`F04 routes` 仅 5 条、无批次发现端点；`F04 pageRestoreHooks {"onMounted":false,"browserStorage":false,"autoRead":true}`（`autoRead` 仅指已知 id 的 `readBatch`）。 | G547 第 1 段「跨会话持久保存…以及已启动但尚未完成的搜图进度」；第 3 段「下次打开只恢复未决待办和未完任务」。缺陷：`MiscSearchPage.vue:88-98` 初始 `data:null`，`:177` 只按已知 `batchId` 回读；无列表端点、无挂载恢复；`group-results.js:11-33` 不输出 pending，`result-model.js:126-134` 的 `zoneTotals` 也不含 pending；同目录再开必然新建第二批次，旧 pending 永久不可达。 |
| F05 · 526 | **闭合** | `node --test --test-reporter=spec tests/integration/misc-search/526-batch-persist.test.js` → 12/12，含 `✔ 526 集成：关闭后晚到的核实结果不得写回（写回入口自带批次开放判定）`。变异副本删掉 `saveVerified` 内的 `this.requireOpenBatch(batchId)`：`tests 12 / pass 11 / fail 1`，恰是该用例红。 | G547 第 2 段「关闭批次/会话后不额外保留其完整逐图结果、已核实画师分组」。落点：`repository.js:87,99,110` 三个写回入口都走 `requireOpenBatch`；`advance.js:53-55,79` 注释与调用边同源；用例覆盖「阻塞来源→关闭→放行」交错，关闭后 `verified=0`、`groups=[]`、`pending` 保留。 |
| F06 · 525 | **未闭合** | 探针：`F06 afterRegisteredClick {"viewingArtistId":9,"panelSearch":"previous","panelOpen":true}`；`F06 unregisteredTarget {"kind":"artist-search","term":"777"}`；`F06 uidMatchesBare [7,9]`、`F06 uidMatchesQualified [9]`。 | G546 第 2 段「按稳定且核验可信的现有画师ID/合法来源身份定位…不按重名」；第 3 段「只允许进入现有『一次处理一位画师』的…流程」。缺陷：`open-artist.js:13` 只写 `viewingArtistId`，不清/不换检索词，也不调用既有 `scrollToArtist/focusArtist`（`ArtistPanel.vue:474-486` 仅在 `focusSingleHit/viewAdded/focusNextException` 调用）；`view-artist.js:21` 的未登记 term 只用裸 `accountUid`，丢掉 `platform`（`Y:777` 才是既有 `uidMatchIds` 的平台限定形态，`panel-model.js:21-35`）。 |
| F07 · 结构 | **闭合** | `rg -n "orderForAdvance\|for \(const image" src/server` → 仅 `advance.js:4,27` 与 `advance-plan.js:12`；`wiring/misc-search.js:10,29-38` 只 `createAdvance({…deps})` 注入，无第二份循环。 | F07 原文「wiring 共灭不成立…推进的职责已由实际调用边识别，勿另加复制实现」。现在推进的读/判/问/写回全在 `advance.js:20-81`；wiring 只剩装配与 id 校验。 |
| F08 · 最高要求 4 | **闭合** | `rg -n "export function (isSearchImage\|contentHashOf)" src/server/misc-search/enumerate.js` → 0 命中（仅 `contentHashOrNull`/`enumerateImages` 导出）；`rg -n "enabled" src/web/misc-search` → 0 命中；`✔ 526 路由：根目录文本只由枚举域校验，路由不重复同一判定`（2/2 绿）。 | F08 三项均收：私有函数 `enumerate.js:11-18`；三态无 `enabled`（`view-artist.js:7-37`）；根路径非空只在 `enumerate.js:42` 一处。观察 O2：`repository.js:37` 的 `transaction` 仍是返回对象成员，仓外无消费方，建议下轮随边界收紧。 |
| F09 · 最高要求 5 | **闭合** | `rg -n "SOURCE_ORDER\|SOURCE_LABELS\|SOURCE_CATALOG\|SOURCE_IDS" src/server/misc-search src/web/misc-search src/shared` → 顺序/名只在 `src/shared/misc-search-sources.json` 与其派生模块；`sources.js:5-9` 派生 `SOURCE_ORDER`，`result-model.js:15,58` 只消费 `SOURCE_IDS/SOURCE_LABELS`。`tests/unit/misc-search/522-single-source-catalog.test.js` 2/2 绿。 | F09 原文「服务器顺序与 UI 词表排序两处同义表示…需以一处权威来源目录/顺序驱动显示和查询」。观察 O3：`sources.js:13` 的 `SOURCE_PLATFORM` 仍按 id 列平台，但它是身份平台映射（非顺序/名），不构成 F09 复现。 |
| F10 · 视觉基线 | **未闭合** | `rg -n -- "var\(--ms-gap\)\|var\(--ms-radius\)" src/web/misc-search` → 0 命中；`MiscSearchPage.vue:126-127` 定义后无人使用；`tokens.json:26` `radiusPx:6` 与组件 literal `4px` 冲突；`rg -n "252525" "sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js"` → 0 命中，但 `tokens.json:16` 深色 `surface:"#252525"` 被 `--ms-surface` 使用；`MiscImageRow.vue:43-45` 整行 `:hover{opacity:.8}`。 | 冻结原件 L66 的 `.posts-image-card:hover .posts-image-actions{opacity:1;visibility:visible}` 是「悬停显内层动作」，不是整行变暗；L63 `#enter-masonry:hover{opacity:.8}` 是按钮悬停档，不能外推成静态弱化文字/禁用态。`--ms-gap/--ms-radius` 是死声明且 radius=6 ≠ 实际 4；深色 `#252525` 不在基线 63/64/66。 |

## §3 F04／F06／F10 特别核

F04、F06、F10 在三份整改报告中均无章节（r1 只交 R1/R2/R4/R5/N2；r2a 只交 F05/F07/F08/F09；r2b 只交 F01/F02/F03/F08②）。实读实跑结论如下，**三条均不是「原本已满足」，而是仍然缺**。

### F04 · 跨会话恢复与继续

- **数据层有持久化，缺恢复入口。** 真实 SQLite 重开新域对象后，`read({batchId})` 能读回 `status:"open"`、`counts.pending:2`（探针 `F04 restartRead`），说明 020 表与仓库层确实跨会话存活；但页面没有「发现批次」的入口：`MiscSearchPage.vue:88-98` 初始 `data:null`，`:177` 的 `readBatch(batchId)` 只在已拿到 id 时调用，全目录 `rg "onMounted|localStorage|sessionStorage"` 零命中，`routes.js:5-45` 也没有 `GET /api/misc-search/batches` 列表端点。于是「下次打开」只能靠用户记住批次号，或重新填同一目录。
- **同目录重开必建第二批次。** 探针 `F04 sameRootCreatesSecondBatch {"first":1,"second":2}`：`createBatch` 无幂等/复用判定，旧 pending 行留在批次 1，页面却只认批次 2；G547 第 3 段「下次打开只恢复未决待办和未完任务」没有落地。
- **pending 不可见。** `group-results.js:11-33` 只交 `groups/unknown/conflict/failed`，`result-model.js:126-134` 的 `zoneTotals` 只映射 `verified/no_match/conflict/failed`；探针 `zones` 键不含 pending。G547 第 1 段把「已启动但尚未完成的搜图进度」列入持久范围，当前既不显示也不能从 UI 继续。
- **关闭后继续被硬拒。** 探针 `probe-f04b.mjs`：`close {"removed":0,"remaining":1,"batchKept":true}`，随后 `advanceAfterClose {"status":400,"message":"batch_closed"}`；页面「继续反查」在 `status!=='open'` 时禁用（`MiscSearchPage.vue:18-24`）。这与 r1 F04 的 `advanceError:"batch_closed"` 完全同形，未整改。
- **判定：未闭合。** 这不是「恢复证据不足」，而是恢复/展示/继续三条链都没有可跑落点；原文义务见 G547 第 1、3 段。

### F06 · 稳定身份定位与来源限定

- **已登记只写查看 ID，不定位。** 探针 `F06 afterRegisteredClick {"viewingArtistId":9,"panelSearch":"previous","panelOpen":true}`：`open-artist.js:13` 只 `setViewingArtist(9)`；既有定位能力在 `ArtistPanel.vue:474-486`（`scrollToArtist→PanelList.focusArtist`，`PanelList.vue:179-187`），但只在 `focusSingleHit`（`:343`）、`viewAdded`（`:480`）、`focusNextException`（`:486`）调用，B09 入口没有调用。旧检索词 `previous` 仍保留，目标 9 会被既有筛选排除，页面也没有「不可定位/当前筛选条件」提示。G546 第 2 段要求「按稳定且核验可信的现有画师ID/合法来源身份定位」，未满足。
- **未登记丢平台限定。** 探针：`F06 unregisteredTarget {"kind":"artist-search","term":"777"}`；`F06 uidMatchesBare [7,9]`、`uidMatchesQualified [9]`。`view.js:30-32` 明明给出 `platform:"Y", accountUid:"777"`，`view-artist.js:21` 只取 `accountUid`，丢掉 `platform`；既有检索的限定形态是 `Y:777`/`Y/777`（`panel-model.js:19-35`），裸 `777` 会同时命中 P 站 7 与 Y 站 9。G546 第 2 段「不按重名…跨来源合并」被实际破口复现。
- **判定：未闭合。** 不存「只预填不触发检索」是否算进入流程的争议：本条要的是**定位/限定**，当前是既未定位、也未保持来源限定。

### F10 · 视觉基线

- **不是「已满足」，是只换了数值。** `MiscImageRow.vue:43-45` 仍是 `.row:hover{opacity:0.8}`（整行变暗）；冻结原件 L66 的悬停语义是 `.posts-image-card:hover .posts-image-actions{opacity:1;visibility:visible}`（显内层动作），L63 的 `.8` 只属于 `#enter-masonry:hover` 按钮。当前把弱化值一律取 0.8，只是把数值对齐到基线里出现过的数字，悬停作用对象仍是整行，r1 §6 指出的「整体悬停效果没有继承来源」未变。
- **死变量与冲突刻度。** `MiscSearchPage.vue:126-127` 定义 `--ms-gap`、`--ms-radius`，全目录 `rg "var\(--ms-gap\)\|var\(--ms-radius\)"` **0 命中**；`tokens.json:26` `layout.radiusPx:6` 被写进 `--ms-radius`，而所有组件实际用 literal `4px`。同一事实（间距/圆角）两处表示且其中一处不可达，违反最高要求 5。
- **深色色值不可追溯。** `tokens.json:16` `surface:"#252525"` 经 `--ms-surface` 进入 `MiscGroupPanel.vue:79`、`MiscUndecidedZone.vue:53`；`rg "252525"` 在冻结原件（含 63/64/66 三行）**0 命中**。`#dadada`、`#e9eef6`、`#212121`、`#363636` 可追溯，`#252525` 不可追溯，按 F10「逐项追溯色值」不成立。
- **判定：未闭合。** 结论来自样式逐项比对＋两条零命中命令，不是「看起来差不多」。

## §4 新缺陷与消费端反证

### I1 · 改动完备性

1. r2a/r2b 的 7 项整改面（F01/F02/F03/F05/F07/F08/F09）都有对应代码与用例；但 F04/F06/F10 三条**无整改章节**，工作树也没有补齐（见 §3）。这是三处「未完成整改」而非「报告漏写」。
2. `image-bytes.js` 的新读面有真实生产消费：`wiring/misc-search.js:11,27,71-77` 构造、`thumb` 读面；`routes.js:25-39` 的 raw 端点；集成用例用真实 HTTP 比对字节与 `Content-Type`（`526-batch-persist.test.js` 的「缩略图读面」）。缺文件 404、非图像 415 有反例用例，不落 500。
3. `groupKeyOf` 的组键已贯穿全部消费方：服务端 `group-results.js:7-9` → `view.js:42` → 前端 `result-model.js:112` → `MiscGroupPanel.vue:10,13,22,39` → `MiscSearchPage.vue:138-142`。探针 `F03` 与变异「改回裸 ID」的红（7/1）互为反证。
4. r2b 删 `enabled` 后无残留死分支：`rg "enabled" src/web/misc-search` 零命中；`view-artist.js:7-37` 只有三态，`MiscGroupPanel.vue:27` 的 `v-if="group.action"` 仍是**理论上**可空的守卫（服务端 `view.js` 只产三态，生产上 action 恒有值），登记为观察 O4，不作阻断。
5. `batch-close.js` 的导出有真实调用方：`MiscSearchPage.vue:77` 导入、`:188-199` 消费；`verify-readers.mjs` 从 keys=1193 增至 **1207**，ZERO_READER 仍 0，`batch-close` 未新增 TEST_ONLY。公开面检查通过。

### I3 · 消费端反证（新阻断）

- **N1（阻断）· 候选证据两套形状未对齐。** `result-model.js:55-88` 的 `sourceRowsOf` 把 `attempt.candidates` **原样**放进 `source.candidates`（`:70`），而 `MiscCandidateList.vue:13-29` 读的是 `sourceLabel/kindLabel/artistName/artistId/conflict`——这些字段只存在于 `candidatesOf()` 的 flatten 行（`:20-46`）。探针实测：详情绑定的候选键只有 `["artist","kind","originalUrl","workUrl"]`，五个读取字段全部 `null`；同载荷的 flatten 行为 `{"sourceLabel":"Yande.re","kindLabel":"原创","artistId":"a1","artistName":"甲"}`。结果：链接可见、**作者/来源/类型/冲突标记不可见**，F02 的「作者证据」在生产 UI 不成立。现有用例 `524 详情模板真正读候选数组` 只匹配模板字面量，未验证数据形状，因此绿态不能反证。
- **N2（观察）· 冲突行预填首位作者。** `result-model.js:48-52` 的 `verifyEntryOf` 用 `candidates.find(c => c.artistName)` 取第一位作者作检索词；冲突图的两个作者中必有一位被预填。G546 第 4 段要求「不可自动指定某一作者」。未阻断是因为它只是检索提示、仍需人工确认；建议下轮改为空检索或携带全部候选证据。
- **N3（F10 内）· 死变量。** `--ms-gap`/`--ms-radius` 定义后零消费，且 `--ms-radius` 为 6px、实际组件 4px。见 §3。

## §5 结构四条全量

### 1. 依赖接口不依赖实现 —— PASS

生产调用链：`main.js:44,239,330` → `wiring/misc-search.js` → 仓库／枚举／推进／搜图／视图；`http/routes.js:27,111` → B09 五个路由 → 注入域。服务端 `misc-search/*` 不 import wiring/HTTP（`rg "wiring|routes" src/server/misc-search` 零命中）；视图只调注入的 `identityRepo` 既有读面（`view.js:13-35`），不深引用 identity 内部路径；前端只经 `misc-search-api.js` 四个端点＋`thumbUrlOf`，不 import 任何 server 实现；跨层只共享 `src/shared/misc-search-sources.{json,js}`（数据目录，不是实现）。PASS。

### 2. 单一职责 —— PASS（逐模块共灭问答）

| 模块 | 移走「该问题」后一起失效的输出 | 判定 |
|---|---|---|
| `repository.js` | 批次/逐图持久化全部方法＋事务舵水（create/get/requireOpen/list/find/count/reset/saveVerified/saveUndecided/close） | 共灭 |
| `advance.js` | `createAdvance`/`advance` 及其读-判-问-分流写回 | 共灭 |
| `advance-plan.js` | `orderForAdvance`/`planQuery` | 共灭 |
| `image-bytes.js` | `absoluteImagePath`＋`createImageReader/read`（定位单图这一件事；advance 只用路径半面，缩略图只用字节半面） | 共灭 |
| `group-results.js` | `groupByArtist` 与来源限定组键 | 共灭 |
| `view.js` | `createResultView/viewOf` 与三态判定 | 共灭 |
| `sources.js` | `SOURCE_ORDER`/`SOURCE_PLATFORM`/`createUnconnectedSources` | 共灭 |
| `enumerate.js` | `enumerateImages`/`contentHashOrNull`（只读枚举＋指纹） | 共灭 |
| `search-image.js` | `searchImage`（逐站编排＋停搜） | 共灭 |
| `verify.js` | `judgeSourceResult`（原创核实判定） | 共灭 |
| `routes.js` | B09 五个 HTTP 端点 | 共灭 |
| `wiring/misc-search.js` | `createMiscSearchDomain` 与五个域输出（纯装配） | 共灭 |
| `result-model.js` | `imageRowOf`/`resultZones`/`zoneTotals` | 共灭 |
| `view-artist.js` | `viewArtistAction` 与三态 ACTIONS | 共灭 |
| `open-artist.js` | `openArtistTarget` 三处会话态写入 | 共灭 |
| `batch-close.js` | `closeAndReload` 关闭后唯一去向 | 共灭 |
| 六个 Vue 组件 | 各自面板／区／详情／候选／图行／缩略图的模板与事件 | 共灭 |

无「还…还…顺手…」型模块。F07 的 wiring 已只留装配；推进循环只在 `advance.js:27`。PASS。

### 3. 组合优先于继承 —— PASS

`rg -n "extends" src/server/misc-search src/web/misc-search src/server/wiring/misc-search.js` → 0 命中。复用全部走函数注入（`createAdvance({…})`、`createResultView({identityRepo})`）、事件（Vue `$emit`）与组合根（`createMiscSearchDomain`）。PASS。

### 4. 状态纪律 —— PASS

`node tools/export-contract.mjs --out D:/tmp/b09-r4/contract.json --seqs 522-526` → `SNAPSHOT modules=262 seq=34/5 missing=0 state=0`；B09 面 `rg "@state-holder"` 零命中，`rg "^let |^var |globalThis\."` 零命中。模块级只有冻结常量；可变状态在 Vue 组件 `data()`（实例级）与既有豁免 `store.js`（会话态）。PASS。单文件上限：12 类后缀 `Length -gt 20000` → `COUNT=0`。PASS。

### 5. 新增公开面

`batch-close.js` 的 `closeAndReload` 由 `MiscSearchPage.vue:77,188-199` 真实调用；`verify-readers.mjs` → `PASS ZERO-READER keys=1207`（ZERO_READER 0），从 r3 的 1193 增至 1207，未出现 `batch-close` 的 TEST_ONLY。PASS。观察 O2/O3 见 §8。

## §6 五条最高要求表态

| 最高要求 | 裁定 | 依据 |
|---|---|---|
| 1 功能完整 | **FAIL** | 522/523 闭合；524 的 F02、525 的 F06、526 的 F04 未闭合（见 §2/§3）。seq 覆盖表存在，但「逐来源实际查询状态＋缩略图＋候选作者证据」与「跨会话恢复继续」「稳定身份定位」三条义务没有可运行落点。 |
| 2 模块化 | PASS | 依赖单向（服务端域不回头依赖 wiring/HTTP，前端不 import server）；单模块共灭问答全部成立；无新增 `extends`；无未登记模块级可变状态（snapshot state=0）；单文件 COUNT=0。四子条＋20 KB 同时成立。 |
| 3 禁止补丁套补丁 | PASS | 020 是唯一迁移、无 021；批次/逐图只有一个写者 `repository.js`；关闭只有 `closeBatch` 一处权威；来源顺序/名只有 `shared/misc-search-sources.json` 一处；无第二套注册或覆写层。 |
| 4 禁止给不存在的东西加判定 | PASS | `verify-readers` ZERO_READER 0；`isSearchImage/contentHashOf` 已私有；`action.enabled` 与页面 `!action.enabled` 分支已删（普通 `busy` 禁用是另一事实）；根路径非空只在 `enumerate.js:42` 一处。残项 `repository.transaction`（无仓外调用方）、`advance.processed`（TEST_ONLY）登记为观察 O2/O3，不构成新增阻断。 |
| 5 必须留下良好的修改空间 | **FAIL** | F02 的候选数据有两套表示：`result-model.js:55-88` 的 flatten 行与 `:70` 的原始数组，详情消费后者，作者/类型/冲突字段全部丢失；F10 的 `--ms-gap/--ms-radius` 定义后零消费且 radius 6≠实际 4，深色 `#252525` 不在基线。改一个事实要动多处或改不到。 |

## §7 gate

**B09 定向（14 文件，79 条）**——按文件列表跑，不按目录：

```text
tests/unit/misc-search/：522-single-source-catalog、522-source-order、523-stop-on-verified、
524-group-by-artist、524-verified-evidence、525-view-artist、526-persist-undecided
tests/integration/misc-search/：525-view-artist、526-batch-persist、526-create-routes-wiring
tests/unit/web/：524-misc-search-page-wiring、524-misc-search-result-model、
525-misc-search-view-artist、526-close-reload
```

`node --test …` 实际：`tests 79 / pass 79 / fail 0 / skipped 0`，退出 0。

**全量** `node --test`：`tests 1363 / pass 1362 / fail 0 / skipped 1 / duration_ms 35868.0599`。本次无 similarity/waterfall 红；并行会话的改动未造成本域失败。

**体积**：`src,tests` 按 12 类代码后缀过滤 `Length -gt 20000` → `COUNT=0`。

**四校验器末行**：

| 命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B09` | `PASS BATCH-TABLE B09`（`SKIP T6 无 fill.json`，5 行待填） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1207`（ZERO_READER 0 / TEST_ONLY 91） |

**变异反证**：F05 去掉 `saveVerified` 的 `requireOpenBatch` → `526-batch-persist` `tests 12 / pass 11 / fail 1`（恰好「关闭后晚到」）；F03 把组键改回裸 ID → `524-group-by-artist` `tests 8 / pass 7 / fail 1`（恰好「同 ID 不同来源各自成组」）。变异均在 `D:\tmp\b09-r4\mutf05` 副本，工作树未改。

本单未跑构建/提交；除本报告外未写工作树。

## §8 新问题与观察项

| 编号 | 内容 | 处置 |
|---|---|---|
| N1 | 候选证据两套数据形状（§4·I3）：详情读原始数组，组件读 flatten 字段，作者/来源/类型/冲突全空。 | **阻断**，计入 F02 |
| N2 | 冲突行的「进入既有核实」用 `find(artistName)` 预填首位作者（`result-model.js:48-52`），与 G546 第 4 段「不可自动指定某一作者」有张力。 | 观察，建议下轮改空检索或带全部候选 |
| O1 | 缩略图端点直出原图字节、无服务端缩放（`image-bytes.js:31-43`）；大批次宽/高图会放大带宽与内存。功能上逐图可显示、失败态可区分。 | 观察，非阻断 |
| O2 | `repository.js:37` 的 `transaction` 仍是返回对象成员，仓外 0 调用方。 | 观察，建议随功能边界收紧 |
| O3 | `verify-readers` 报 `TEST_ONLY createAdvance.processed (advance.js:79)`；`advance` 响应里的 `processed` 生产页面不读。 | 观察，机检未阻断 |
| O4 | `MiscGroupPanel.vue:27` 的 `v-if="group.action"`：服务端只产三态且每态都有 action，该守卫生产上不可达。 | 观察 |
| O5 | `image-bytes.absoluteImagePath` 用字符串拼接、未做根目录包含校验；当前 `relPath` 只来自 `readdir` 枚举（无 `..`），无外部写入口，暂不构成越界读。 | 观察 |
| O6 | `tests/integration/misc-search/526-batch-persist.test.js` 16850 B，逼近 20 KB 上限；后续加用例需先按功能边界拆。 | 观察 |
| O7 | B09 无 `fill.json`，`verify-batch-table` 的 T6 按既有口径 SKIP；批次收口时需按 §5 记账回填。 | 既有口径 |
| O8 | F10 的深色 `#252525` 来自既有 `tokens.json`，属 AGENTS.md 已登记缺口；本轮页面继续使用该值，未收口。 | 计入 F10 |

**本轮操作披露**：只读工作树；探针与变异副本全部位于 `D:\tmp\b09-r4`（含 `probe.mjs`、`probe-f04b.mjs`、`mutf05` 与 `node_modules` junction），未在工作树内建目录或改任何 B09 源码；`export-contract` 输出显式指向 `D:/tmp/b09-r4/contract.json`。变异副本与 `node_modules` junction 已清理，两个只读探针脚本保留供复核。
