# B09 施工一审增量 r11

审核对象＝二审增量 r3（`artifacts/B09/review/B09-build-second-r3.md`，`PASS 3 / FAIL 4`）判出的 F04／F06 两项未闭合与 N02／N03 两项新增阻断的整改。整改交付 `artifacts/B09/build/report-b09-remediation-r9.md` 只作定位线索，不作证据。本单只判这四项与其回归；探针一律 `D:/tmp/b09-r11/`，收口已自清理，工作树除本报告外零写入。

## §0 对象与指纹

实测（`Get-FileHash -Algorithm SHA256`，取前 16 位；mtime 为本地时间）：

```text
  3577  858CAD3025BE90C2  11-23 23:45:35  src/server/misc-search/advance.js
 11407  5E618FDBAB2DC4FB  11-23 23:45:40  src/server/misc-search/repository.js
  5362  71EB8A3B843842D6  11-23 23:45:50  src/server/wiring/misc-search.js
  2079  55E0F4CD8C8503F5  11-23 23:45:57  src/server/misc-search/routes.js
  2371  383E1D2D1FDCA644  11-23 23:46:03  src/web/misc-search/misc-search-api.js
 11294  44FA21B2066544AF  11-23 23:46:09  src/web/misc-search/MiscSearchPage.vue
 19995  4DD6A44CD6426EBE  11-23 23:47:15  src/web/artist-panel/ArtistPanel.vue
  3152  619EB075439E372B  11-23 23:46:22  tests/unit/web/526-misc-search-restore-advance.test.js
  4210  E390E72C0C02C08C  11-23 23:47:41  tests/unit/web/525-artist-focus.test.js
  3684  2B043FFC369129FE  11-23 23:52:08  tests/integration/misc-search/526-restore-continue-scope.test.js
```

与 r10 同字节（未改）：`advance-plan.js` 1554 `F260F386…`、`restore-plan.js` 1367 `AA876DC6…`、`result-model.js` 5470 `9DB08F77…`、`view.js` 2687 `DB22BF6B…`。

改动面越界：`src`＋`tests` 中 23:00 后另有 `download/`、`library/` 域改动（B06 并行会话），不属 B09；B09 面 10 件全部落在派单范围或 `D:/tmp/b09r9fix.md:20` 的单文件授权内。`src/web/artist-panel/` 下除 `ArtistPanel.vue` 外无本日改动（其余 mtime ≤ 11-16 20:24:09）。

## §1 四项逐条实测

### 1.1 F04 · 继续反查保留恢复范围

判据原文（二审 r3 §1 F04）："从恢复页点「继续反查」，实际 SFC `:214–217` 省略恢复范围并按完整批次回读，探针 `{"previouslyRestoredPending":["b.png"],"usedRestore":false,"verified":["a.png","b.png"]}`，其中 `a.png` 是上次会话的已决行，未查询，仅被重新展示。续跑需保留恢复范围与本会话新增结果边界。"

链路（实读）：`MiscSearchPage.vue:213` 恢复首帧记 `restoreScope`；`:221-224` 续跑时 `scope=[...restoreScope, ...touchedImageIds]` 并以 `{restore:true, scope}` 回读；`:236` 关闭清空。服务端 `misc-search-api.js:37-44` → `routes.js:27-34` → `wiring/misc-search.js:68-84`（`restorableBatch(batch.id, scope)` 与 `scope: viewed.images.map(id)`）→ `repository.js:149-156`（scope 非空只保留 `keep.has(imageId)`）；`advance.js:29,47,81,84` 交出 `touchedImageIds`。

自跑命令：`node D:\tmp\b09-r11\probe-f04.mjs`（真实 SQLite 文件＋两个 `DatabaseSync`＋两个域对象，跨对象重开）。原始输出：

```text
f04.resumed.pending ["b.png"]
f04.resumed.scope [2]
f04.advance.processed 1
f04.advance.touched [2]
f04.continued.shown ["b.png"]
f04.continued.counts {"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0}
f04.continued.a.pngPresent false
f04.fullRead.verified ["a.png","b.png"]
f04.drift.restoreScope []
f04.drift.advance.processed 1
f04.drift.advance.touched [1]
f04.drift.readback.shown ["a.png"]
f04.drift.readback.counts {"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0}
f04.drift.lost.shown []
```

三点：① 原反例重现条件仍在——不带 `restore` 的完整读面仍返回 `["a.png","b.png"]`，证明反例是真的，不是探针失效；② 修复后 `continued.shown` 只有 `b.png`、`a.pngPresent=false`，`advance.touched=[2]`（a.png 的 id=1 未出现＝未被重查）；③ 本会话新增结果不丢——内容漂移的 a.png 被本会话重处理进 `touched=[1]`，并入 scope 后 `readback.shown=["a.png"]`，不并入（`scope=`）则 `lost.shown=[]`。

**判定：闭合。** `文件:行`：`MiscSearchPage.vue:213,221-224,236`；`repository.js:149-156`；`advance.js:29,47,81,84`；`wiring/misc-search.js:68-84`。

### 1.2 F06 · 稳定 ID 定位与如实反馈

判据原文（二审 r3 §1 F06）："`ArtistPanel.vue:342–365` 未消费点击 ID，目标不在当前侧栏快照且同词命中另一人时，实际走名字单命中分支：`{"selected":1,"term":"Y:777","uidHits":[],"nameHits":[2],"focused":[2],"feedback":"","emptyState":"ready"}`。这是静默定位到另一位。"

链路（实读）：`open-artist.js` 写 `panelSearch`＋`viewingArtistId` 并重开面板；`ArtistPanel.vue:380-387` 只在 `平台:UID`（`/^[A-Za-z]:/`）形态把 `ui.viewingArtistId` 作 `focusId` 传入 `applySearch`；`:307-311` 记录 `focusId`；`:341-348` `focusSingleHit` 第一分支 `target!==null` 只 `scrollToArtist(target)`，不可见即写 `searchNote` 并 `return`，**不再落到名称分支**。`PanelList.vue:179-185` `focusArtist` 查不到行即返回 `false`（探针 harness 以此为准）。

自跑命令：`node D:\tmp\b09-r11\probe-f06-n03.mjs`（Function 切片驱动真实 `ArtistPanel.vue` 方法，`uidMatchIds` 真实）。原始输出：

```text
f06.uidMatchIds.Y777 []
f06.counter.focused []
f06.counter.searchNote "点击的画师 #1 不在当前结果中"
f06.counter.searchError ""
f06.counter.emptyState "ready"
f06.visible.focused [1]
f06.visible.searchNote ""
f06.uidOnly.focused [1]
f06.uidOnly.searchNote ""
f06.restoreSearch.applyArgs ["Y:501,1"]
f06.restoreSearch.focused [1]
f06.viewArtist.registered {"kind":"artist-panel","artistId":1,"term":"Y:501"}
f06.viewArtist.unregistered {"kind":"artist-search","term":"Y:777"}
```

原反例三格全部翻转：`focused:[2]` → `focused:[]`，`feedback:""` → `"点击的画师 #1 不在当前结果中"`，`emptyState:"ready"` 保持。正例（点击 ID 在快照）`focused:[1]`；无点击 ID 的 UID 唯一命中仍 `focused:[1]`；`restoreSearch` 注入 `focusId=1` 后定位到 `[1]`。`view-artist.js` 的 registered/unregistered 落点均保留 `Y:` 平台限定。

**判定：闭合。** `文件:行`：`ArtistPanel.vue:307-311,341-348,380-387`；`open-artist.js:6-26`；`view-artist.js:9-40`。

### 1.3 N03 · 空态区分

判据原文（二审 r3 §2 N03）："普通侧栏搜索空态回归。成功的本地查询返回零条时，`ArtistPanel.vue:365` 将定位反馈写入 `searchError`，`:170–175` 将其解释为读取错误……G-CAND-530（原件 4651–4655）要求区分正常无匹配与真实读取失败。"

链路（实读）：`searchNote` 独立字段（`ArtistPanel.vue:122`），模板 `:message="searchError || searchNote"`（`:20`）；`emptyState` 只看 `searchError`（`:168-171`）；定位反馈全部改写 `searchNote`（`:346,350,356,360,366,369`）；`rg -n "没有命中任何画师" src` 零命中（exit=1）。`EmptyState.vue:46-51` ready→`no-match`，`:6-12` 显示「清空搜索」，`:13-19` 仅 error 显示「重试」。

自跑命令与输出（同上探针）：

```text
n03.zero.searchError ""
n03.zero.searchNote ""
n03.zero.emptyState "ready"
n03.fail.searchError "检索失败，请重试"
n03.fail.emptyState "error"
```

普通搜索零结果保持 `ready` 空态（「清空搜索」可用）；真实读失败（fetch reject）仍进 `error`（「重试」）。原反例 `{"state":"error","feedback":"没有命中任何画师"}` 不再出现。

**判定：闭合。** `文件:行`：`ArtistPanel.vue:20,122,168-174,346-369`；`EmptyState.vue:6-19,46-51`。

### 1.4 N02 · 授权与范围

授权原文（`D:/tmp/b09r9fix.md:20`）："**单文件追加授权**：本单另授权修改 src/web/artist-panel/ArtistPanel.vue（仅该文件，不含同目录其它文件）。"——授权存在，r8 越界定性由派单修正消解。

范围核对：对 r3 副本 `git diff --no-index` 实测 `1 file changed, 31 insertions(+), 22 deletions(-)`。逐块：4 处仅注释压缩（`:1-6`、`:71-74`、`:211-214`、`:224-227`，为压 20000 B 腾字节，无行为）；其余为 `:20` 消息分栏、`:122-123` 新增 `searchNote/focusId`、`:266,273` 输入/提交清 note、`:307-311` `applySearch(term, focusId)`、`:341-369` `focusSingleHit` 点击 ID 分支＋note、`:377` 清 note、`:380-387` `restoreSearch` 注入 focusId——全部落在 F06／N03。未改 `panelSort/filterRows/selection/popover/exception` 任何行为。

B03 侧栏回归（自跑 11 文件，非采信）：`node --test --test-timeout=60000 <11 files>` → `tests 37 / pass 37 / fail 0 / cancelled 0 / skipped 0`，exit 0，0.80 s。与整改方自报 37/37 一致。

**判定：闭合 / N02 消解。** 唯一挂账：`ArtistPanel.vue` 19995 B，距 20000 线仅 5 B（观察 O1）。

## §2 新增缺陷

**无新增阻断。** 按 I1（改动完备性）/I3（消费端反证）核本轮改动：

- `restoreScope`＋`scope` 通道：生产消费方全在（页面 `:213,221-224` → api `:37-44` → routes `:27-34` → wiring `:68-84` → repository `:149-156`），非空面；无第二份恢复范围判定。
- `focusId`／`searchNote`：均由真实页面路径消费（`restoreSearch`→`applySearch`→`focusSingleHit`；模板 `:message`、`emptyState`），无死写。
- `batchNeedsRestore`（`restore-plan.js:19`）在 `src/` 零生产调用、仅 `tests/unit/misc-search/526-restore-plan.test.js` 消费——候选「无调用方公开面」，登记观察 O2（不阻断，verify-readers TEST_ONLY 不拦）。
- `currentSha256Of`：组合根 `wiring/misc-search.js:28` 注入，`repository.js:39` 无默认值——漏注入即 `TypeError`，无「默认答案」回退；生产消费仅仓库一模块（`:135,154`）。
- 三态/空态：`emptyState` 只看 `searchError`，`searchNote` 不再污染空态与重试；无不可达分支残留。

## §3 观察与 gate

### 观察项

- **O1**：`ArtistPanel.vue` 19995 B，距 pre-commit 线 5 B。后续任何加行即拒提交；须按功能边界拆分，不得再压注释。
- **O2**：`batchNeedsRestore` 仅测试消费，`src/` 零生产调用——最高要求 4 的候选信号，非阻断（列此供主控登记）。
- **O3**：B09 无 `fill.json`：`verify-batch-table.mjs B09` → `SKIP T6 无 fill.json`、`统计：（待填） 5`；随 B09 收口回填。
- **O4**：`open-artist.js:3` `import Vue` 仅为 `nextTick`；属框架 API，非继承/非状态，组合优先不禁止。
- **O5**：`page-restore.js` 的恢复候选与 `canContinue` 是两个不同问题（恢复给人判断／再查按 `planQuery`），本轮实测一致（r8 N3 闭合未回退）。
- **O6**：探针与临时文件均在 `D:/tmp/b09-r11/`，已删；工作树除本报告外零写入。

### gate（本域全绿）

| 项 | 命令 | 末行原文 / 实数 | 退出码 |
|---|---|---|---|
| B09 定向 | `node --test --test-timeout=60000 <31 files>` | `tests 138 / pass 138 / fail 0 / skipped 0` | 0 |
| B03 侧栏回归 | `node --test --test-timeout=60000 <11 files>` | `tests 37 / pass 37 / fail 0 / skipped 0` | 0 |
| 全量 | `node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | `tests 1414 / pass 1413 / fail 0 / skipped 1`（33.4 s） | 0 |
| 体积 | 11 扩展名扫 `src`+`tests` `>20000` | `CODE_COUNT=0` | — |
| V1–V7 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| SCHEDULE | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| BATCH-TABLE B09 | `node tools/verify-batch-table.mjs B09` | `PASS BATCH-TABLE B09` | 0 |
| ZERO-READER | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1272` | 0 |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-r11/contract.json --seqs 522-526` | `SNAPSHOT modules=276 seq=69/5 missing=0 state=0` | 0 |

全量无 `similarity`／`waterfall` 失败，无需按 B05 归属登记。

### 结构四条（全量重判）

- **依赖接口**：`rg "from '.*web/" src/server/misc-search src/server/wiring/misc-search.js` 零命中（exit 1）；`rg "from '.*server/" src/web/misc-search` 零命中（exit 1）。页面只经 `misc-search-api.js:37-44` 发 HTTP；UI 的「继续反查」按钮 `MiscSearchPage.vue:21` 消费 `data.canContinue`，其唯一来源是服务端 `progressOf`（`repository.js:132-141`）→ `planQuery`（`advance-plan.js:18`），无第二套判定。
- **单一职责（共灭问答）**：移走 `planQuery` → `advance` 的问/跳/重置（`advance.js:34-76`）、`progressOf.canContinue`（`:132-141`）、`createBatch` 同根复用（`:81`）一起失效；移走 `needsRestore` → `progressOf.canRestore`（`:141`）、`listBatches` 的 canRestore（`:114`）、`restorableBatch` 首帧过滤（`:149-156`）一起失效；移走 `restorableBatch(scope)` → F04 的续跑边界一起失效；移走 `searchNote` → 定位说明与空态/重试分离（N03）一起失效。
- **组合优先**：`rg "\bextends\b"`（四个 B09 目录）零命中（exit 1）；复用全为函数注入（`createMiscSearchDomain({...})`、`createAdvance({...})`、`createResultView({...})`）。
- **状态纪律**：`rg "@state-holder"`（四个 B09 目录）零命中（exit 1）；快照 `stateHolders=0`；`restoreScope/searchNote/focusId` 均为组件实例局部。

### 五条最高要求逐条表态

1. **功能完整 PASS**：四项均有可运行证据（1.1—1.4 的探针输出）；522/523/524/525/526 定向 138/138；G547 恢复/继续语义与 G546 稳定身份定位、G530 空态区分均实测成立。
2. **模块化 PASS**：依赖单向、四子条逐条通过、领域可脱离 UI（真实 SQLite 探针不经 UI）、`CODE_COUNT=0`。
3. **禁止补丁套补丁 PASS**：「要不要再问」唯一 `planQuery`；「要不要恢复」唯一 `needsRestore`；「关闭后不可写」唯一 `requireWritable`；「恢复范围」唯一 `restorableBatch`；N02 授权消解后无补丁文件套补丁。
4. **禁止不存在的判定 PASS**：`currentSha256Of` 无默认回退；无不可达分支（空态只看 `searchError`）；`batchNeedsRestore` 测试专用登记 O2（非阻断）。
5. **修改空间 PASS**：改恢复边界只动 `restorableBatch`＋`advance.touchedImageIds`＋页面 scope 合并；改空态只动 `searchNote`／`emptyState` 一处；同一事实（顺序、冲突、再查）均单一表示。

**结论：四项全闭合、无新增阻断、gate 本域全绿，具备二审增量条件。**

B09_BUILD_REVIEW: PASS 4 / FAIL 0
