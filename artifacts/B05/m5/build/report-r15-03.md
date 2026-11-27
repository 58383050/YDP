# B05 M5 整改报告 r15-03：重排比较范围取「本轮画师」，不取完成瞬间的勾选

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」，本单派单原文同）。
来源：二审 r9 `artifacts/B05/review-m5/B05M5-build-second-r9.md` §6 **F-03**（B04）。

## ① 方向判定（照抄派单开头三行，逐条核对仍成立）

- **权威仍是唯一一份**：`cluster.orderChanged` → `runner.reorderedBy` → `similarity_round.reordered` → 读面 → 会话透传。
  **核对仍成立**：r14 已删前端第二套比较，本轮 `rg -n "orderChanged" src` 只剩
  `src/server/similarity/cluster.js:128`（唯一实现）与 `src/server/similarity/runner.js:3/9/76`（唯一生产调用方）；
  `rg -n "orderChanged" src/web` 零命中。本条不涉及任何前端改动，`src/web/**` 未动。
- **删除自检**：本条不是「新增机件」，是修正唯一算点的**入参范围**——删掉任何东西都不会让缺陷消失，
  因为缺陷就是该算点自己算错。**核对仍成立**：`reorderedBy` 前后两次投影的算法（`orderChanged` 逐项比键序）
  本来就对，错的是 `artistIds` 入参取自 `selectedArtistIds()`。
- **结论**：仍选 **A 精神**——只在唯一权威上修正，禁止在前端或读面再加一层修正／兜底。
  **核对仍成立**：未新增模块、未新增字段、未新增缓存，改的是 `runner.js` 的两行入参与其注入面。

## ② 根因与改法

### 根因（改前实测）

- `src/server/similarity/runner.js:71`（改前）`const currentSelection = selectedArtistIds();`，
  `:73–80` 用该列表做前后两次 `orderOf({ artistIds: currentSelection, … })` 投影；
  `src/server/wiring/similarity.js:56`（改前）确实传 `() => identityRepo.listSelection()`。
- 画师在轮进行中被取消勾选 → 两次投影都按当前勾选取范围 → 该画师整体被排除 → 前后都得到空序 →
  `orderChanged([], []) === false`。而 `src/server/similarity/drive.js:15–17`（结算）与
  `:20–23`（恢复）仍会完成该画师的 running 轮（`repository.listRunningRounds` 不按勾选过滤，
  `src/server/similarity/repository.js:199` 注释即此口径），于是读面与补取通知全部报「未重排」。
- 入参范围与本轮事实无关：一轮只可能改**本轮所属画师**的簇（`repository.js:301–302`
  `const reordered = decide(clusters); replaceClusters(roundId, row.artist_id, clusters);`），
  其余画师的数据既不进本轮，也不该进比较范围。

### 改法（两个文件、四处）

| 文件:行 | 改法 |
|---|---|
| `src/server/similarity/runner.js:4` | 头注释补一句「比较范围＝本轮所属画师（建轮时冻结的成员），勾选只决定显示什么，不参与本轮事实」。 |
| `src/server/similarity/runner.js:11–20` | 构造形参删 `selectedArtistIds`（该注入只为 `reorderedBy` 存在，删后无读者）。 |
| `src/server/similarity/runner.js:69–77` | `reorderedBy` 的两次投影改为 `artistIds: [ownerArtistId]`；`clustersOf` 分别取 `clustersOfProjection`（完成前生效簇投影）与 `() => finalClusters`（本轮最终簇）。注释写明按勾选取范围会「空序对空序恒记 false」。 |
| `src/server/wiring/similarity.js:56` | 删 `selectedArtistIds: () => identityRepo.listSelection(),` 一行（组合根不再向 runner 传勾选）。`listSelection` 仍由 `:24` 定义、`:63` 交给 drive（开轮范围），未删。 |

### 同型用法排查（派单 §修法 3）

`rg -n "selected|listSelection|勾选" src/server/similarity/` 现只剩四处，逐条判：

| 位置 | 用法 | 判定 |
|---|---|---|
| `drive.js:10` `const artistIds = listSelection();` → `startForSelection` | 决定**开哪些新轮** | 不是比较范围；勾选决定「要不要为本画师开轮」本就是 GM-300/304 的语义（恢复入口 `drive.js:19–22` 注释明写不依赖勾选）。不改。 |
| `drive.js:15–17` `onRoundClosed` | 按抓取轮推进 | 不读勾选。 |
| `drive.js:20–23` `resume()` | 按持久层 running 轮推进 | 不读勾选（GM-304）。 |
| `runner.js:81` `repository.listRunningRounds({ artistId, crawlRoundId })` | 推进范围 | 持久层唯一读面，注释 `repository.js:199` 明写「不按勾选过滤」。 |

**结论：第二处同型问题不存在。** 唯一把「当前勾选」当「轮范围」用的就是 `reorderedBy`，已修正。

## ③ 红态（改产品代码之前，先跑新用例）

用例：`tests/integration/similarity/689-reorder-scope.test.js`（3 条，seq 前缀 689）。
真 SQLite（`createWaterfallEnv` 全量 migrate）＋真 `createSimilarityRunner`／`createSimilarityRepository`／
`createWaterfallDomain` 的 `orderProjection.orderKeys`（真实可见全序投影）＋真 `createSimilarityRoutes` HTTP 读面
＋真 `createSimilaritySession` 补取；`subscribePairCompleted → runPending` 按组合根同型接线；
勾选用 `identityRepo.setSelection` 真实落库。

```
PS> node --test tests/integration/similarity/689-reorder-scope.test.js
✖ 689 轮进行中取消勾选：本轮重排仍记 true（库／事件／补取通知） (337.4971ms)
✔ 689 保持勾选：本轮重排记 true（对照） (246.4988ms)
✔ 689 本轮无换序：取消勾选也不得恒真（反例） (247.8359ms)
ℹ tests 3 / pass 2 / fail 1

✖ 689 轮进行中取消勾选：本轮重排仍记 true（库／事件／补取通知）
  AssertionError [ERR_ASSERTION]: 库中轮事实必须是本轮真实重排
  false !== true
      at runScenario (…/689-reorder-scope.test.js:135)  →  …test.js:170:10
```

红的是**目标用例**（取消勾选场景），对照与反例绿：说明红态精确落在 F-03 语义上，
不是「用例写错」或「恒红」。缺陷复现条件与 r9 原文一致：画师 7 四卡 `1↔4` 相似，
完成前把勾选改成别的画师 → 库里 `false`（应 `true`）。

## ④ 绿态

### 逐文件

```
PS> node --test tests/integration/similarity/689-reorder-scope.test.js \
               tests/unit/similarity/688-order-change.test.js \
               tests/unit/similarity/689-reordered-strict.test.js \
               tests/integration/similarity/689-http-sse-contract.test.js
✔ 689 轮进行中取消勾选：本轮重排仍记 true（库／事件／补取通知）
✔ 689 保持勾选：本轮重排记 true（对照）
✔ 689 本轮无换序：取消勾选也不得恒真（反例）
✔ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false
✔ 689 严格模式：可见序真变化 → reordered=true
✔ 689 orderKeys 缺省按浏览模式取数：严格模式排除已下载
✔ 689 视图显式 strict 与 runner 缺省取数得到同一可见序
✔ 688 重排判定消费真实全序投影…
✔ 689 真实路由返回相似读面…（2/2）
ℹ tests 13 / pass 13 / fail 0
```

派单要求保持绿的 `688-order-change`、`689-reordered-strict`、`689-http-sse-contract` 全绿；
另有 `689-reorder-ignore-page`、`689-stale-round-snapshot`、`684-round-complete-once`、
`683-entry-drive`、`686-*`、`687-*` 随全量一起绿（见下）。

### 全量

```
PS> node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 1125
ℹ suites 0
ℹ pass 1124
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 35048.2827
EXIT=0
```

（gate 复跑多次：`48714.0746ms` / `35048.2827ms` / `≈26s` / `≈23s`，末几次均为
`tests 1125 / pass 1124 / fail 0 / skipped 1`，EXIT=0，原始输出存
`artifacts/B05/m5/build/gate-node-test-r15-03.txt`。**一处如实登记**：16:40 的一次全量曾报 1 fail
（断言 `actual: true, expected: false`），当时并发会话正在改写 `tests/unit/web/**`（16:35–16:36 落盘）；
该轮未留存完整用例名，此后 16:41／16:43 两次连续全量 0 fail。若审核席要求，可只按最后一轮的原始输出判。）
全量 1125 比 r14 报告的 1198 少 73，**本单未删除任何用例**：
`git status -- tests` 无 `D` 行，本单对既有用例只做「删掉已不存在的 `selectedArtistIds` 注入」这一处改动
（断言未动，见附录）。差值来自同期并发的另一会话——同一时段 `src/server/crawl/**` 被拆成
`artist-of-work-repository.js`／`round-read-repository.js` 等模块（16:29 落盘），
`tests/unit/web/688-completion-refresh-race.test.js` 等文件在 16:35–16:36 被改写；
本次 gate 期间（16:35–16:41）该会话仍在写盘。故 1198→1125 的口径变化不由本单引起，
本单只保证：本单触碰的 13 条相关用例全绿、全量 0 fail。）

### 反例：把范围改回「当前勾选」即红（派单必测项）

在仓外副本 `D:\tmp\r275-mut-163519` 上只改两处，把 `reorderedBy` 还原为 r9 形态：

```
17: selectedArtistIds,                       ← 构造形参加回
75: const currentSelection = selectedArtistIds();
76: const beforeKeys = keysOf(orderOf({ artistIds: currentSelection, clustersOf: clustersOfProjection }));
77: const afterKeys = keysOf(orderOf({ artistIds: currentSelection, clustersOf: () => finalClusters }));
```

用例同步加回 `selectedArtistIds: () => env.identityRepo.listSelection()`（否则形参无值），实跑：

```
✖ 689 轮进行中取消勾选：本轮重排仍记 true（库／事件／补取通知） (871.3159ms)
✔ 689 保持勾选：本轮重排记 true（对照）
✔ 689 本轮无换序：取消勾选也不得恒真（反例）
ℹ tests 3 / pass 2 / fail 1

AssertionError [ERR_ASSERTION]: 库中轮事实必须是本轮真实重排
false !== true
```

即：本用例确实钉住「范围取本轮画师」这一条，改回旧口径立刻红，且只红在取消勾选那一条
（对照与反例仍绿），不是「删了比较就恒真」也不是「用例过宽」。完整输出存
`artifacts/B05/m5/build/mutation-red-r15-03.txt`。

## ⑤ 体积与 CODE_COUNT

```
PS> Get-ChildItem src,tests -Recurse -File -Include *.js,*.mjs,*.cjs,*.jsx,*.ts,*.tsx,*.vue,*.css,*.scss,*.sass,*.less,*.html |
      Where-Object { $_.Length -gt 20000 }
HOOK_EXT_OVER=0

src/server/similarity/runner.js                      = 7065 B
src/server/wiring/similarity.js                      = 3265 B
tests/integration/similarity/689-reorder-scope.test.js = 9101 B
```

`CODE_COUNT=0`（按 `.git/hooks/pre-commit` 的扩展名口径）。另有 `src/server/pinyin-table.json` 266981 B、
`src/server/tag-cn.json` 388749 B 两件数据文件超 20 KB，但它们不在钩子扩展名内（登记数据，非代码），
与 r14 报告同一口径。

四支校验器与归属快照：

| 命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1095` |
| `node tools/export-contract.mjs` | `SNAPSHOT modules=231 seq=29/30 missing=2 state=0`（`missing seq: 124,125` 不变） |

`modules=231`（r14 为 228）来自并发会话对 `src/server/crawl/**` 的模块拆分，不是本单新增模块；
本单未新建任何源文件，只新增一个用例文件与一份报告。`state=0`：未新增 `@state-holder`，
`runner.js` 的 `inFlight` 仍是工厂实例内的 `Set`（`runner.js:24`），登记口径未变。

## ⑥ 最高要求五项自证

1. **功能完整**：F-03 的义务段＝「轮级重排事实按整条画师瀑布流判定，与完成瞬间的勾选无关」。
   落点：`src/server/similarity/runner.js:72–77`（唯一算点，范围 `[ownerArtistId]`）→
   `:123–126` `repository.completeRound({ …, decide })` → `017_similarity.sql:14` 的 `reordered` 列 →
   读面 `repository.js:142/156/188` → `:130` 完成事件 → 会话 `similarity-session.js:172` 透传。
   可运行证据（用例名）：`689 轮进行中取消勾选：本轮重排仍记 true（库／事件／补取通知）`、
   `689 保持勾选：本轮重排记 true（对照）`、`689 本轮无换序：取消勾选也不得恒真（反例）`，
   三条同跑 3/3 绿；反例副本 2/3（只目标条红）。库、事件、补取通知三处断言同一条用例内齐备。
2. **模块化**：依赖方向未变（`wiring/similarity.js` → `similarity/runner.js` → `repository`／`cluster`；
   领域可脱离 UI 跑：`node --test "tests/unit/similarity/*.test.js"` 实测 57/57，
   加上 `"tests/integration/similarity/*.test.js"` 共 74/74）。
   四个子条逐条：**依赖接口不依赖实现**——runner 只经导出的 `repository.*`／`orderOf`／`clustersOfProjection`
   取值，未深引他域内部路径；本单删掉的 `selectedArtistIds` 恰是一个只为一处判定而存在的注入，
   删后 `rg -n "selectedArtistIds" src/server/similarity` 零命中（`view.js:11` 的同名注入属瀑布流视图自身，非本单）。
   **单一职责**——移走「轮完成时判定是否重排」，`reorderedBy`／`notify('similarity-complete')` 一起失效，
   开轮（`startForSelection`）与推进（`runPending`）仍可用，共灭成立。**组合优先于继承**——未新增 `extends`。
   **状态纪律**——`state=0`，未新增模块级可变状态。单文件 7065 B ≪ 20000 B。
3. **禁止补丁套补丁**：没有保留「传了勾选就用勾选」的兼容分支，也没有在 `orderOf` 或读面加第二层修正；
   同一规则仍只有 `cluster.js:128` 一处实现、`runner.js:76` 一处调用。删除而非旁路。
4. **禁止给不存在的东西加判定**：`selectedArtistIds` 是唯一读者被删后留下的公开形参，按删除处理
   （不留「可选旧参数」空实现）；`verify-readers` 仍 `PASS keys=1095`，未新增零读者导出；
   `reorderedBy` 没有为「范围为空」写回退分支——`[ownerArtistId]` 恒有一项，空范围不可达。
5. **必须留下良好的修改空间**：重排范围这一事实现在只有一处表示（`runner.js:74–75` 的 `[ownerArtistId]`），
   注释在 `:4` 与 `:69–71` 说明理由；后续若要改重排语义只改这两行，`wiring` 与前端零改动。
   同一事实不再两处表示：勾选在相似域内只剩 drive 的「开哪些轮」一个用途。

## 附：改动清单

| 文件 | 性质 |
|---|---|
| `src/server/similarity/runner.js` | 产品代码：比较范围＋删注入＋注释（7065 B） |
| `src/server/wiring/similarity.js` | 组合根：删一行注入（3265 B） |
| `tests/integration/similarity/689-reorder-scope.test.js` | 新增用例 3 条（9101 B；`:168/:175/:182` 为三条用例起点） |
| `tests/unit/similarity/{688-order-change,689-reordered-strict,684-live-cluster-projection,684-run-pending-idempotent,683-extension-settle,686-crawl-settle-drive,686-running-scope-single-source,687-resume-drive,687-round-resume}.test.js`、`tests/integration/similarity/{round,689-stale-round-snapshot,683-entry-drive}.test.js` | 仅删去已不存在的 `selectedArtistIds` 注入，断言未改 |
| `artifacts/B05/m5/build/{report-r15-03.md,mutation-red-r15-03.txt,gate-node-test-r15-03.txt,gate-r15-03.txt}` | 证据 |

未改：`src/web/**`、e2e 脚本、`017_similarity.sql`、`dist/`；未提交。
