# B05 M5 施工报告（接手盘点到收口）

生成时点：2026-11-20。盘点依据：`artifacts/B05/m5/contract/index.json` ＋ 8 个域契约文件 × `src/`、`tests/` 实际文件。

## 接手盘点

**contract 模块数 / 已落地数 / 缺口数：67 / 54 / 13**（按契约路径逐文件核对，脚本事实）。

| 域 | 契约模块 | 同路径已落地 | 缺口 |
|---|---|---|---|
| crawl | 12 | 8 | 4（drain、task-steps、rescan-execution、rescan-partial-release-test） |
| db | 3 | 3 | 0 |
| dpy | 6 | 6 | 0 |
| platform | 1 | 1 | 0 |
| similarity | 17 | 12 | 5（cover-state、admission-test、artist-scope-test、comparator-fixtures、comparator-constants-test） |
| waterfall | 14 | 13 | 1（dpy-model-test：契约路径拼写 `walfall`，实际文件在 `tests/unit/web/752-dpy-model.test.js`） |
| web | 9 | 8 | 1（dpy-confirm） |
| wiring | 5 | 3 | 2（crawl、http） |

补充口径：13 条路径缺口中，4 条为测试/证据模块且已由 seq 前缀用例或等价证据承载（artist-scope→`tests/unit/web/675-artist-scope.test.js`、comparator-constants→`tests/unit/web/681-comparator-constants.test.js`、dpy-model→`tests/unit/web/752-dpy-model.test.js`、comparator-fixtures 由 `681-comparator-vectors`＋`comparator-vectors.json` 覆盖），故按功能计 58/67；其余 9 条为源模块或 @B06 依赖测试，处置见下节。

## 缺口处置

| 契约 id | 契约路径 | seqs | 处置 |
|---|---|---|---|
| crawl/drain | `src/server/crawl/drain.js` | 686/755 | 不另立：`requestDrain` 生产触发链随 686 执行段 @B06；现有 `engine.js` 的 `runTasks`/`enqueueRescan` 即 B04 权威实现，新增无调用方公开面违反最高要求 4。 |
| crawl/task-steps | `src/server/crawl/task-steps.js` | — | 不另立：`processRecord`/`afterTask` 内联于 `engine.js`（14757 B，未超限）；无 seq 义务，纯拆分不重做。 |
| crawl/rescan-execution | `src/server/crawl/rescan-execution.js` | 755 | 不另立：`enqueueRescan`/`executeRescanEntry` 内联于 `engine.js`，755 补扫执行段按方案归 @B04 既有。 |
| crawl/rescan-partial-release-test | `tests/integration/crawl/rescan-partial-release.test.js` | 755 | @B06：部分发布证据依赖封面现态（683/686 执行段）；现有 `gates-flow.test.js`、`b04-r2-seq90-gate.test.js` 覆盖 @B04 侧。 |
| similarity/cover-state | `src/server/similarity/cover-state.js` | 683 | @B06：唯一消费方＝gates 形态 2 条件②，输入 `factsOf` 由 B06 封面供货；未就位不构造。 |
| similarity/admission-test | `tests/integration/similarity/admission.test.js` | 683 | @B06：现有 `tests/integration/similarity/round.test.js` 以测试替身覆盖 admission 装配；生产链待 B06。 |
| similarity/artist-scope-test | `tests/unit/similarity/artist-scope.test.js` | 675 | 已由 `tests/unit/web/675-artist-scope.test.js` 承载（seq 前缀规则优先），断言不复制。 |
| similarity/comparator-constants-test | `tests/unit/similarity/comparator.constants.test.js` | 681 | 已由 `tests/unit/web/681-comparator-constants.test.js` 承载。 |
| similarity/comparator-fixtures | `tests/unit/similarity/comparator.fixtures.json` | 681 | 契约注明「可选回归样例」；681 向量证据＝`artifacts/B05/m5/comparator-vectors.json` ＋ `681-comparator-vectors.test.js`。 |
| waterfall/dpy-model-test | 契约原文 `tests/unit/walfall/dpy-model.test.js`（拼写 `walfall`） | 752 | 已由 `tests/unit/web/752-dpy-model.test.js` 承载。 |
| web/dpy-confirm | `src/web/waterfall/dpy-confirm.js` | 752/753/754 | 同职责由 `DpyAction.vue`＋`DpyConfirmDialog.vue` 承载；752/753/754 确认、展开、边界段已可运行（服务端 `computation.mark`）。 |
| wiring/crawl | `src/server/wiring/crawl.js` | 683/755 | 不另立：`main.js`（16744 B）已内联同装配职责；两阶段拆分属方案架构，按 686/683 @B06 后再评估。 |
| wiring/http | `src/server/wiring/http.js` | — | 不另立：`main.js`＋`http/routes.js` 已内联同装配职责；无 seq 义务。 |

## 三个硬伤核查

- **repository.js 体积**：`src/server/crawl/repository.js` 实测 15641 B ≤ 20000 B，未超限（任务单所述 21288 B 与实际不符）；M5 新增只读查询已由 `artist-round-repository.js` 按功能边界承载并在 `createCrawlRepository` 读面组合，调用面不变。
- **seq 前缀命名**：30 seq 中 28 条已由 `<seq>-<语义>.test.js` 覆盖（124/125 契约标记不涉及）。`node tools/export-contract.mjs` 输出 `seq=28/30 missing=2`（仅 124/125）。
- **report.md**：本文件即交付物，随施工持续更新。

## 30 seq → 用例文件映射

| seq | 用例文件 | 断言侧面 | 交付段 |
|---|---|---|---|
| 124 | — | 契约 `notApplicable`（机检事实） | 不涉及 |
| 125 | — | 契约 `notApplicable`（机检事实） | 不涉及 |
| 675 | `tests/unit/web/675-artist-scope.test.js` | 跨画师不并簇、不跨画师配对、executor 落账 | 交付 |
| 676 | `tests/unit/similarity/676-cluster-pages.test.js` | 页级簇身份与锚点 | 交付 |
| 677 | `tests/unit/similarity/677-cluster-time.test.js` | 定位时间只看合格新图 | 交付 |
| 678 | `tests/unit/similarity/678-cluster-old-only.test.js` | 合格新图无日期不定位 | 交付 |
| 679 | `tests/unit/similarity/679-cluster-visibility.test.js` | 簇块按时间插入位置 | 交付 |
| 680 | `tests/unit/similarity/680-cluster-order.test.js` | 多簇各自落位 | 交付 |
| 681 | `tests/unit/web/681-comparator-constants.test.js`、`tests/unit/web/681-comparator-vectors.test.js` | 常量结构对齐＋18 向量判定 | 交付 |
| 682 | `tests/unit/similarity/682-cluster-e2e.test.js` | 簇投影无组别标记（e2e `cluster.spec.js`） | 交付 |
| 683 | `tests/unit/similarity/683-runner-null.test.js` | coverProvider 未就位不构造相似域 | 执行段 @B06 |
| 684 | `tests/unit/similarity/684-round-complete.test.js`、`tests/integration/similarity/684-round-complete-once.test.js` | 完成序推进＋完成迁移幂等 | 执行段 @B06 |
| 685 | `tests/unit/similarity/685-pair-reuse.test.js` | 跨轮复用不重复入 pending | 执行段 @B06 |
| 686 | `tests/unit/similarity/686-round-admission.test.js`、`tests/integration/similarity/684-round-complete-once.test.js` | 后台轮以 running 进入＋生产监听下只完成一次 | 执行段 @B06 |
| 687 | `tests/unit/similarity/687-round-resume.test.js`、`tests/integration/similarity/684-round-complete-once.test.js` | resume 恢复 running 轮＋重启补跑只完成一次 | 执行段 @B06 |
| 688 | `tests/unit/similarity/688-order-change.test.js` | 顺序变化含成员数变化 | 交付 |
| 689 | `tests/unit/similarity/689-round-reorder.test.js` | notify 载荷含 completedSeq | 渲染段 @B08 |
| 751 | `tests/unit/dpy/751-marker-boundary.test.js` | 边界无早页不定位、同日已看 | 交付 |
| 752 | `tests/unit/web/752-dpy-model.test.js` | 仅正整数 ID 产生锚点 | 交付 |
| 753 | `tests/unit/dpy/753-mark-targets.test.js` | 逐 target 账号结果落账 | 交付 |
| 754 | `tests/unit/dpy/754-confirm-gate.test.js` | 未确认零写入 | 交付 |
| 755 | `tests/unit/dpy/755-marker-filter.test.js`、`tests/unit/crawl/755-rescan-origin.test.js` | 同日已看隐藏＋重扫未定阻断 | 交付（视图筛选段）；补扫段 @B06 |
| 756 | `tests/unit/dpy/756-recovery-break.test.js` | 无谓词不筛选且返回新数组 | 交付 |
| 757 | `tests/unit/dpy/757-no-refresh.test.js` | mark 期间不重建视图 | 交付 |
| 758 | `tests/unit/dpy/758-resume-arbitration.test.js` | resume 不抛错且无遗留 running | 交付 |
| 759 | `tests/unit/dpy/759-newer-wins.test.js` | 更大决定序可应用 | 交付 |
| 760 | `tests/unit/dpy/760-account-gate.test.js` | 单账号/缺失 ok 判失败 | 交付 |
| 761 | `tests/unit/dpy/761-platform-complete.test.js` | 缺一成功不判平台完成 | 交付 |
| 1041 | `tests/unit/waterfall/1041-complete-once.test.js` | 同轮只消费一次（notify/applied 均一次） | 渲染段 @B08 |
| 1068 | `tests/unit/waterfall/1068-out-of-scope.test.js` | 无关画师不消费、不 GET | 渲染段 @B08 |

域命名既有用例（`cluster.test.js`、`comparator.test.js`、`pairing.test.js`、`round.test.js`、`marker.test.js`、`mark.test.js`、`similarity-model.test.js`、`similarity-session.test.js`、`cluster-order.test.js`、`dpy-filter.test.js`、e2e `cluster/dpy/admission.spec.js`）保持原样作为综合断言；seq 用例各断言不同侧面，不复制断言体。

## 出口 gate（2026-11-20 实测）

| 检查 | 命令 | 结果 |
|---|---|---|
| 全量测试 | `node --test` | tests 1098 / pass 1097 / fail 0 / skipped 1 |
| 单文件体积 | code 扩展名逐文件 `>20000` | count=0（`pinyin-table.json`、`tag-cn.json` 为登记数据文件，非代码扩展名） |
| 批次计划 | `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | 末行 `PASS BATCH-TABLE B05`（未实现 41 / 已实现 66 / 待依赖 15 / 待填 30 / 不涉及 1） |
| 零读者 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1072` |
| 归属快照 | `node tools/export-contract.mjs` | `modules=221 seq=28/30 missing=2`（124/125 不涉及），快照 `artifacts/B05/m5/build/contract-snapshot.json` |
| repository.js | `Get-Item src/server/crawl/repository.js` | 15641 B |

## 未交付项去向

- 683/684/685/686/687：执行段 @B06（封面 `factsOf`/`coverOf`/`coverStatesOf`/`coverStatesOfPair`/`subscribeCoverSettled` 供货后补证）；本批已交付接缝、装配契约与替身证据。
- 689/1041/1068：渲染段 @B08（右侧通知栏与文案）；本批只发唯一事实信号，消费动作不判整段已交付。
- 752/753/761：逐账号真实成功事实本批不交付（承接方 `accountBoundaryOf` 无既有批次）；确认/展开/边界值/门槛段已交付。
- 755 补扫段：`submitCacheRescan` 注入点随 @B06 封面读面就位；视图筛选段已交付。
- 契约路径缺口 13 条：逐条处置见「缺口处置」，无未登记欠账。

## 整改 r1（对应一审 r1 FAIL 13）

整改方式：每条阻断先落可复现失败用例（红），再改实现（绿）。R1-B02/B03/B04/B06/B09 属「同一规则两套表示/两条路径」，一律删旧留一，不加兼容分支；R1-B04/B05 走组合根真实构造，用例从组合根入口断言。

### 批次 1（R1-B01 / R1-B12 / R1-B13）

| 阻断号 | 改法（一句话） | 删掉/替换了什么 | 新增或改写用例文件 | 红证据（命令+失败行） | 绿证据（用例名 pass） | 残留/留待 |
|---|---|---|---|---|---|---|
| R1-B01 | `planPairs` 的「已完成免配」改为比较规范化后的两端点键（`canonicalPairKey`），不再把事实与自身比较 | 删掉 `pairKeyOf(pageIdOf(row), pageIdOf(row))` 自比式过滤（旧式恒把任意已完成事实当成任意待办对的豁免） | 改写 `tests/unit/similarity/685-pair-reuse.test.js`（+1 条） | `node --test tests/unit/similarity/685-pair-reuse.test.js` → `✖ 685 新图 × 多旧图：已完成的 1↔2 不吞掉未完成的 1↔3`，`AssertionError ... actual: [] expected: [ '1|p0~3|p0' ]`（`685-pair-reuse.test.js:35`） | `✔ 685 新图 × 多旧图：已完成的 1↔2 不吞掉未完成的 1↔3`；`✔ 685 跨轮复用：已完成的页对进入 reused 且不再排入 pending` | 无 |
| R1-B12 | 删除零断言空测试（seq 683 已有真实用例 `tests/unit/similarity/683-runner-null.test.js` 与新增 683 准入结果用例） | 删掉 `tests/integration/similarity/round.test.js` 中 `test('683 未就位不构造相似域…'){ assert.ok(true) }` 整条 | `tests/integration/similarity/round.test.js`（-6 行） | `rg -n "assert\.ok\(true\)" tests/` → 0 命中（删前 1 命中） | `node --test tests/integration/similarity/round.test.js` → 4 条全 `✔`（683/684、685、687/688） | 无 |
| R1-B13 | `runNecessaryPairs` 去掉恒真的 `failed` 计数，改为逐对 try/catch 真实反映结果 | 删掉 `let failed = 0` 与 `return failed === 0`（不可能为假的判定） | 新增 `tests/unit/similarity/683-admission-outcome.test.js`（2 条） | `node --test tests/unit/similarity/683-admission-outcome.test.js` → `✖ 683 准入接缝的 ok 反映真实执行结果：executor 抛错即 false`，`Error: cover_pending` 直接上抛（`admission.js:10`） | `✔ 683 准入接缝的 ok 反映真实执行结果：executor 抛错即 false`；`✔ 683 准入接缝：全部落账才 ok=true` | 无 |

### 批次 2（R1-B03 / R1-B02 / R1-B09）

| 阻断号 | 改法（一句话） | 删掉/替换了什么 | 新增或改写用例文件 | 红证据（命令+失败行） | 绿证据（用例名 pass） | 残留/留待 |
|---|---|---|---|---|---|---|
| R1-B03 | 簇持久化改为「整轮一次替换」：`saveClusters({roundId, artistId, clusters})` 在同一事务里清一次、循环插全部簇 | 删掉逐簇 `saveCluster`（每簇先 DELETE 本轮全部簇/成员、只剩最后一簇）；调用点 `runner.materialize`／完成段两次改为整轮写 | 新增 `tests/unit/similarity/676-cluster-persist.test.js`（2 条）；改写 `tests/integration/waterfall/cluster-order.test.js` 调用面 | `node --test tests/unit/similarity/676-cluster-persist.test.js` → `TypeError: repository.saveClusters is not a function`（旧码无此方法）；实测旧码同轮存 2 簇后 `listClusters(round).length = 1` | `✔ 676/679/680 同轮多簇全部落账：整轮一次替换，不逐簇互相清除`；`✔ 676/679/680 整轮替换语义：同一轮再存一次，旧簇整体消失且不残留成员` | 无 |
| R1-B02 | `runPending` 只推进 `status === 'running'` 的轮，删掉未使用的 `completedPairs` 参数；完成即终态 | 删掉 `runPending/runRound` 的 `completedPairs` 形参与 `runRound` 的全轮遍历语义（旧码会把已完成轮再完成一遍、`completedSeq` 递增并重复发完成事件） | 新增 `tests/unit/similarity/684-run-pending-idempotent.test.js`；`src/server/wiring/similarity.js:53` 调用面同步简化 | `node --test tests/unit/similarity/684-run-pending-idempotent.test.js`（临时还原旧 filter）→ `✖ 684/686 第二次 runPending 不推进 completedSeq、不重复发完成事件`，`AssertionError: 2 !== 1`（`684-run-pending-idempotent.test.js:49`，`actual: 2 expected: 1`） | `✔ 684/686 第二次 runPending 不推进 completedSeq、不重复发完成事件` | 无 |
| R1-B09 | 完成时的重排判定统一走 `orderChanged`，入参由 `clusterKey(entry.card)` 投影出可见键序列；删旧 `JSON.stringify(entries)` 比较与注释 | 删掉 runner 里对整条目对象做 JSON 串比较的第二套表示（派生键变化即误报重排）及 `runner.js:3` 与代码不符的注释；`orderChanged` 由零调用变为唯一判定点 | 改写 `tests/unit/similarity/688-order-change.test.js`（+3 条经 runner 的两态/派生键用例） | `node --test tests/unit/similarity/688-order-change.test.js`（临时还原 JSON 串比较）→ `✖ 688 经 runner：条目派生键变化不算重排（只比可见序列）`，`AssertionError: true !== false`（`688-order-change.test.js:104`，`actual: true expected: false`） | `✔ 688 经 runner：全序变化才 reordered，通知载荷同源`；`✔ 688 经 runner：全序未变则 reordered=false（判定可能为假）`；`✔ 688 经 runner：条目派生键变化不算重排（只比可见序列）` | 无 |

### 批次 3（R1-B04 / R1-B08 / R1-B06 / R1-B05 / R1-B07）

| 阻断号 | 改法（一句话） | 删掉/替换了什么 | 新增或改写用例文件 | 红证据（命令+失败行） | 绿证据（用例名 pass） | 残留/留待 |
|---|---|---|---|---|---|---|
| R1-B04 | 组合根从 `similarity/comparator.js` 注入 `metricsOfPair`／`comparePair`，`coverProvider` 只供 `factsOf`／`coverOf`／`admittedPagesOf` | 删掉 `executor` 从 `coverProvider.metricsOfPair/comparePair` 取比较函数的第二套来源（providre 未供即 TypeError、生产不可达） | 新增 `tests/unit/similarity/681-comparator-production.test.js`；`src/server/wiring/similarity.js:8` 新增 import | `node --test tests/unit/similarity/681-comparator-production.test.js` → `✖ 681 生产注入：组合根用 comparator.js 判定…`，`TypeError: metricsOfPair is not a function`（`executor.js:29`） | `✔ 681 生产注入：组合根用 comparator.js 判定，不向封面提供方取比较函数`；`✔ 681-comparator-vectors`；`✔ 681-comparator-constants` | 顺手修了用例暴露的 comparator 缺陷：dHash「距离」原为两张图各自梯度位计数，非汉明距离（同图被误判 no_match）——改为逐位比较后 dev 判 match，见「本批额外修正」 |
| R1-B08 | 相似轮完成判定改用画师维度 `countPendingWorksForArtist(roundId, artistId)` | 删掉 `roundSettledOf` 里的 `crawlRepo.countPendingWorks(crawlRoundId)` 全轮计数（他画师待发布作品会阻止本画师完成）；该方法在 crawl 轮关闭语义中保留原用途 | 新增 `tests/unit/similarity/684-artist-settle.test.js` | `node --test tests/unit/similarity/684-artist-settle.test.js` → `✖ 684/686 同轮他画师有待发布作品时本画师仍可完成`，`AssertionError: 'running' !== 'completed'`（:52） | `✔ 684/686 同轮他画师有待发布作品时本画师仍可完成` | 无 |
| R1-B06 | `computation.mark` 调 `repository.startComputation` 时传 `retryOf`，重试继承源决定序 | 删掉「重试不传 retryOf → 取 MAX+1 自造更大决定序」的旧路径（旧计算会覆盖期间的新决定 marker） | 新增 `tests/unit/dpy/759-retry-newer-wins.test.js` | `node --test tests/unit/dpy/759-retry-newer-wins.test.js` → `✖ 759 C1 失败→C2 新决定→重试 C1 不得覆盖 C2`，`AssertionError: 重试继承源决定序，不自造新决定`，`3 !== 1`（:44） | `✔ 759 C1 失败→C2 新决定→重试 C1 不得覆盖 C2`（marker 仍为 C2 的 `boundaryWorkId=2`，重试结果 `superseded`） | 无 |
| R1-B05 | 组合根真构造 DPY 编排（`createDpyFoundation` 内建 `computation`），`main.js` 以 `pagesOf/postedAtOf` 注入、`accountBoundaryOf=null`（@B06 供货），端点据实返回 503 | 删掉 `services.dpyComputation = null`（`TypeError` 500）；`createDpyRoutes` 不再收到 null | 新增 `tests/integration/dpy/752-route-provider-unavailable.test.js`（真实 HTTP handler＋组合根入口） | `node --test tests/integration/dpy/752-route-provider-unavailable.test.js` → `✖ 752 组合根未接账号提供方：mark 端点 503，且零落账`，`AssertionError: 500 !== 503`（:39） | `✔ 752 组合根未接账号提供方：mark 端点 503，且零落账`（`dpy_computation/target/account_result/marker` 全 0） | `accountBoundaryOf` 真实提供方仍 @B06；就位后同一端点即走成功路 |
| R1-B07 | 启动链在 crawl 登记完成后续跑 `dpyFoundation.computation.resume()`；758 用例先造 running target 再断言仲裁终态 | 删掉「resume 零调用方」的空公开面；旧 758 用例「先跑到 completed 再 resume」的空实现也绿路径作废（保留为回归） | 改写 `tests/unit/dpy/758-resume-arbitration.test.js`（+2 条：真实 running target 仲裁、启动链调用点） | `node --test tests/unit/dpy/758-resume-arbitration.test.js` → `✖ 758 启动链调用 resume（RESUME_CALLER）`，`AssertionError … expected: /dpyFoundation\.computation\.resume\(\)/` | `✔ 758 恢复：未完成 target 在 resume 时按决定序仲裁到终态`（旧→`superseded`，新→`running`，`listRecoverable=[新]`）；`✔ 758 启动链调用 resume（RESUME_CALLER）` | 最新决定的「续跑」动作等 @B06 账号提供方就位 |

### 批次 4（R1-B10 / R1-B11）

| 阻断号 | 改法（一句话） | 删掉/替换了什么 | 新增或改写用例文件 | 红证据（命令+失败行） | 绿证据（用例名 pass） | 残留/留待 |
|---|---|---|---|---|---|---|
| R1-B10 | 簇成员身份随卡片出料（`view.sortedCards` 标 `clusterId`），瀑布流按此出 `data-cluster`；e2e 断言簇成员默认可见且文档序连续、无折叠控件/组别徽标 | 删掉「677 只有 `clusterTime` 断言、GM-032 零证据」的缺口；不新增折叠开关，也不加徽标（默认展开＝成员本就连续可见） | 改写 `tests/e2e/waterfall/cluster.spec.js`（真夹具＋连续性与无折叠断言）；`src/server/waterfall/view.js` 新增 `clusterId` 投影，`WaterfallMasonry.vue` 新增 `:data-cluster` | `node --test` 不含 `.spec.js`，故以 e2e 实测为红：旧 spec 的 `[data-cluster="true"]` 在 `src/` 零产出 → 该 locator 计数恒 0，原 `expect(count).toBeGreaterThan(0)` 必然失败（`cluster.spec.js:9`） | `ok 1 [chromium] › tests\e2e\waterfall\cluster.spec.js:19:1 › 677/682 簇默认展开：成员连续渲染，无折叠开关、无组别徽标 (1.9s)` | 无 |
| R1-B11 | 三条 e2e 全部改为「进程内真夹具（waterfall-env）＋真实 DOM 钩子」，删掉依赖不存在钩子的写法；补齐 `context-menu` testid | 删掉 `window.__similarityStartedCalls`（全仓不存在）、无 testid 的菜单定位、以及对旧 `dist/web` 的依赖（重新 `vite build`）；`admission.spec.js` 改为「不出相似轮请求」的可观测断言 | 改写 `tests/e2e/waterfall/dpy.spec.js`、`tests/e2e/waterfall/admission.spec.js`；`CardContextMenu.vue` 加 `data-testid="context-menu"`；`tests/e2e/fixtures/waterfall-env.js` 增 `seed.cluster` 与相似域注入 | 改写前实跑：`page.evaluate(() => window.__similarityStartedCalls)` 恒 `null` → 原 admission 断言必然失败；`getByTestId('context-menu')` 在 src 零命中 → dpy 等待超时（`dpy.spec.js` 旧 :8） | `ok 2 … admission.spec.js:17:1 › 683 封面未就位：瀑布流照常渲染，不发起相似轮请求 (1.4s)`；`ok 3 … dpy.spec.js:17:1 › 752/754 右键设置 DPY 历史标记点，确认后才生效 (1.5s)` | 三条 spec 在本沙箱 teardown 极慢（Playwright 收尾 ~3—8 min），断言本体各 1—2 s；运行入口 `artifacts/B05/m5/build/run-e2e-m5.ps1`，出齐 3 条结果即退出 |

## 整改 r1 期间发现并修掉的两处产品缺陷（不在 13 条内，但阻断一切瀑布流 e2e）

改写 e2e 后三条 spec 全部失败在「页面无任何卡片」，实测浏览器控制台为
`PAGEERROR DpyAction is not defined`。两处缺陷都在 `src/web/waterfall/WaterfallPage.vue`，均为 M5 施工遗留：

| 缺陷 | 现象 | 根因 | 改法 |
|---|---|---|---|
| 组件未 import | 整页渲染抛错、瀑布流 0 卡（旧 `dist/web` 里同样是坏的，只是三条旧 spec 从不真跑） | `components` 注册了 `DpyAction`，但 `<script>` 里没有 `import DpyAction from './DpyAction.vue'` | 补 import（`WaterfallPage.vue:80`） |
| 模板绑定未定义属性 | `ctx` 已写入但右键菜单永不挂载（`CardContextMenu` 从未创建） | 模板写 `@mark-dpy="dpy.openDpy"`，实例上无 `dpy`；`ref="dpy"` 只是 ref，不是属性 | 改为页面方法 `openDpy(anchor)` → `this.$refs.dpy.openDpy(anchor)`（`WaterfallPage.vue:53,360`） |

**回归范围（e2e 全量实跑）**：`tests/e2e` 341 passed / 1 failed；失败项为 `tests/e2e/shell/topbar.spec.js:45`
（`456 下载与 S04 相邻`），单文件复跑 8/8 passed——高并发下该用例在 `page.goto` 后立刻
`evaluateAll` 读按钮，无等待导致的既有竞态，与本次改动文件无交集（`src/web/shell/*` 未改）。

## 整改 r1 出口 gate（2026-11-20 实测）

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 全量用例 | `node --test` | `ℹ tests 1116` / `ℹ pass 1115` / `ℹ fail 0` / `ℹ skipped 1` |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 }` | 仅 2 件登记数据文件：`src/server/pinyin-table.json`（266981 B）、`src/server/tag-cn.json`（388749 B），非钩子管辖扩展名；`.js/.mjs/.vue/...` 类 count=0（钩子口径） |
| 批次计划 | `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | 末行 `PASS BATCH-TABLE B05`（未实现 41 / 已实现 66 / 待依赖 15 / 待填 30 / 不涉及 1） |
| 零读者 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1074` |
| 归属快照 | `node tools/export-contract.mjs` | `SNAPSHOT modules=221 seq=28/30 missing=2 state=0`（missing＝124/125，不涉及；`state=0` 与代码内零 `@state-holder` 一致） |
| M5 e2e | `powershell -File artifacts/B05/m5/build/run-e2e-m5.ps1` | `RESULTS after 4s (ok=3 notok=0)` → `3 passed`（`cluster` / `dpy` / `admission`） |
| 瀑布流 e2e 回归 | `powershell -File artifacts/B05/m5/build/run-e2e-all.ps1 -SpecPath tests/e2e/waterfall -Workers 4` | `81 passed (2.0m)` |
| 全量 e2e | 同上 `-SpecPath tests/e2e` | `341 passed / 1 failed`（失败项为既有并发竞态，单跑 8/8 passed） |

## 整改 r1 五项自证

1. **功能完整**：13 条阻断逐条有「红命令＋失败行 → 绿用例名」；每条的落点见上四张表，无一条只写声明。B10/B11 的证据是 e2e 实跑（`ok 1/2/3`），不是文档。
2. **模块化**：新增边只有 `wiring/similarity.js → similarity/comparator.js`（组合根注入导出函数）与 `view.js` 读 `similarity.listClusters` 既有导出；无深引用、无 `extends`、无新增 `@state-holder`（快照 `state=0` 与代码一致）；`createDpyFoundation` 仍是组合根装配，DPY 域不反向 import 上层。
3. **禁止补丁套补丁**：B02/B03/B04/B06/B09 都是删旧留一——删掉自比式过滤、逐簇 `saveCluster`、`coverProvider` 的第二套比较函数、重试的 MAX+1 决定序、`JSON.stringify(entries)` 比较；没有加兼容分支或回退层。
4. **禁止给不存在的东西加判定**：删掉了恒真的 `failed === 0`、`services.dpyComputation = null`、`completedPairs` 未使用形参、`assert.ok(true)` 空测试；`resume` 现在有真实调用方；503 分支由真实 HTTP 用例走到。
5. **修改空间**：`saveClusters` 一个整轮写面替掉 N 次单簇写；`countPendingWorksForArtist` 与既有 `countUnsettledTasksForArtist` 同文件同形；`clusterId` 是卡片上的一处投影，前端不再自行判定簇归属；DPY 编排在 `createDpyFoundation` 一处构造。

## 整改 r2（整改 r1 引入 2 处红）

**现场**：`node --test` `tests 1112 / pass 1109 / fail 2 / skipped 1`。两处同一根因，均在
`tests/integration/similarity/round.test.js`（683/684、685 两条）。

**派单给的根因与实际不符，按实测更正（不照抄错误前提）**：

| 派单表述 | 实测 | 依据 |
|---|---|---|
| `orderOf` 绑定 `orderKeys`，它返回「簇块序列」，块上无 `.card` | 不成立。`orderKeys` 返回**页条目** `{ card, key }` | `orderWithClusters` 只 push `entryByKey.get(...)`＝条目本身（`src/server/similarity/cluster.js:100`、`:105`、`:108`）；`src/server/waterfall/order.js:42-48` 直接返回其结果 |
| 消费方按 `.card` 取键＝取错层 | 不成立。`.card` 就是该表示的成员；`view.js:50` 同形消费 `entry.card` | `src/server/waterfall/view.js:50` |
| 改法：投影改成「簇块 → 块内页 → clusterKey」 | **反向错误**。真实输出上该投影恒得 `[]`，`orderChanged` 恒 `false`，GM-319 重排判定永久失效 | 探针：`orderKeys` 输出 2 条，`block.members` 全 undefined → `flatMap` 得 `[]` |

**真实根因**：整改 r1 的 R1-B09 把 `keysOf` 从 `JSON.stringify(entries)` 改为 `clusterKey(entry.card)`，
把 runner 的入参契约收紧为「条目带 `.card`」；`round.test.js:28` 的替身仍返回裸字符串 `"1|"`，
与 684/688 两条已对齐的替身（`{ card: member }`）不一致。是**测试替身没跟上实现**，不是生产代码取错层。

**改法（一处）**：`tests/integration/similarity/round.test.js:28` 替身改为返回条目形状
`{ card: member }`，与真实 `orderKeys` 输出及另两条替身同形。生产代码 `runner.js`、`cluster.js` 未改——
它们本已一致：`runner.js:51` 产扁平键序列，`cluster.js:113` `orderChanged(beforeKeys, afterKeys)` 收扁平键序列，
`runner.js:3` 注释所述「完成前／本轮最终簇投影键」即该序列。

**补一条真实接缝用例（防同类错位复发）**：`tests/integration/similarity/688-order-projection.test.js`。
此前 runner 的 5 个用例全用替身，没有任何用例绑定真实 `orderKeys`——这正是表示错位能漏过的原因。
新用例用真库＋真 `orderKeys`＋真簇，断言条目带 `card`、键序列覆盖全部可见页、簇成员相邻。

**红→绿与变异反证**：

| 步骤 | 命令 | 实际输出 |
|---|---|---|
| 红（现状） | `node --test tests/integration/similarity/round.test.js` | `✖ 683/684 进入即启动…`、`✖ 685 复用已完成配对…`；`TypeError: Cannot destructure property 'workId' of 'undefined'`（`cluster.js:6` ← `runner.js:51`）；`ℹ fail 2` |
| 绿（改后） | `node --test tests/integration/similarity/round.test.js` | 3 条全 `✔`；`ℹ pass 3 / fail 0` |
| 变异反证（按派单改法） | 把新用例投影临时改为「簇块 → 块内页」 | `✖ 688 重排判定消费真实全序投影…`，`AssertionError: actual: false, expected: true`（`memberIndexes` 全 -1）；还原后 `ℹ fail 0` |

**出口 gate（整改 r2 实测）**：

| 项 | 命令 | 末行/结果 |
|---|---|---|
| 全量用例 | `node --test` | `tests 1113 / pass 1112 / fail 0 / skipped 1`（新增 1 条接缝用例） |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 }` | `2`——均为登记数据文件 `src/server/pinyin-table.json`（266981 B）、`src/server/tag-cn.json`（388749 B），非代码；`.js` 类 count=0 |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 校验器 3 | `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| 校验器 4 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1074` |
| 归属快照 | `node tools/export-contract.mjs` | `SNAPSHOT modules=221 seq=28/30 missing=2 state=0`（missing＝124/125，不涉及） |

**五项自证**：

1. 功能完整：683/684/685 三条用例 0 fail；GM-319 重排判定仍由唯一 `orderChanged` 承载，未被削弱（变异反证证明判定仍可判真）。
2. 模块化：未新增 `extends`、未新增公开导出、未新增状态持有者；runner 仍只认注入的 `orderOf` 函数签名，未深引用瀑布流内部路径。新增用例是测试文件，不参与产品依赖图。
3. 禁止补丁套补丁：没有为两套表示留兼容层或回退；改为让替身与既有唯一表示一致，删掉了「替身自带第三种表示」的旁路。
4. 禁止给不存在的东西加判定：未加无调用方的公开面、未加不可达分支、未对上游不变量重复校验。
5. 修改空间：一处替身（1 行）＋一条接缝用例；同一事实（全序投影形状）现在只在真实实现定义一次，用例与替身都指向它，不再各自表示。

## 整改 r3（对应一审增量 r2 FAIL 1：N-01 同轮并发重入）

**审核判定**：`artifacts/B05/review-m5/B05M5-build-first-r2.md` §1／§4 N-01 —— 12 条关闭、R1-B02 计未关闭：
顺序调用已修好（`completedSeq` 1→1），但 `wiring/similarity.js` 把每次页对落账回调直接接到 `runPending`，
而 `runRound → executor.ensure` 落账后又同步 `emit`，于是同一轮在等待期间被并发重入、反复完成。
整改 r1 只加了 runner 闭包内的在途标记（`runRoundOnce`），**没有**持久层的条件迁移：`completeRound`
仍是无条件 `UPDATE`，后到链照样推进 `completed_seq` 并发通知。本次按派单两条一起补。

| 项 | 内容 |
|---|---|
| 阻断号 | N-01（与 R1-B02 同根因，不另计数） |
| 改法 1（完成幂等在持久层） | `repository.completeRound` 改为 `UPDATE ... WHERE id = ? AND status = 'running'`，返回 `Number(info.changes) > 0`；`runner.completeRound` 只在返回 true 时 `notify({ kind: 'similarity-complete' })`。不是「先查再写」两步判断，判定与写入在同一条语句、同一事务内 |
| 改法 2（同轮不可重入） | `runPending`／`resume` 统一经 `runRoundOnce`：`inFlight` 按 `round.id` 去重，同一轮同时只有一条执行链；重入调用直接返回，由在跑的链推进到终态 |
| 为什么两条都要 | 改法 2 单独在时序上成立但没有任何持久层证据：把 `inFlight` 短路掉，完成次数断言仍全绿，只是耗时从 0.6 s 涨到 224 s（重复执行但完成仍只有一次）——它防的是重复计算，不是重复完成。改法 1 单独则让并发链各自算完、靠 0 行受影响兜底，仍会重复求值页对、重复解码封面。两者共同构成「一轮只完成一次」 |
| 删掉/替换了什么 | 删掉 `tests/unit/similarity/684-round-complete-once.test.js`（整改 r1 放在 unit 下、只有完成次数断言、无并发观测面），改写为 `tests/integration/similarity/684-round-complete-once.test.js`；删掉 `completeRound` 的无条件 `UPDATE`；删掉「落账回调无条件新起一条 `runRound`」的重入路径 |
| 未改动 | `wiring/similarity.js:59` 的 `subscribePairCompleted → runPending` 装配保留（689/1041 的完成通知语义依赖它）；`executor` 的 `emit` 时机未改为延迟或丢事件 |

**用例（`tests/integration/similarity/684-round-complete-once.test.js`，5 条）**：

| 用例名 | 断言 |
|---|---|
| `684/686 生产监听下 6 张卡只完成一次` | `completedSeq === 1`、`similarity-complete` 恰 1 条、`status === 'completed'`、`maxLive === 1`、同轮页对不重复求值 |
| `684/686 生产监听下 4 张卡同样只完成一次`／`5 张卡…` | 完成通知 1 条、`completedSeq === 1`（审核给的爆炸档位） |
| `686 重启路径：resume() 补跑同一轮只完成一次` | 封面未就位中断 → 轮留 `running`、`completedSeq === null` → 恢复后 `resume()` 补跑 → `completedSeq === 1`、通知 1 条、`maxLive === 1` |
| `684 完成迁移幂等：第二次 completeRound 不推进 completed_seq` | 首次返回 `true`、二次返回 `false`；`completedSeq` 不推进、`reordered` 不被后到者覆写 |

用例走组合根真实装配（`createSimilarityDomain`，含生产 `subscribePairCompleted → runPending` 监听、真实
`createPairExecutor`、真实 sharp 解码、`:memory:` 真库），不是替身。观测面取组合根注入的 `coverProvider.factsOf`：
它是该域唯一的事实入口，同轮多条链在飞即表现为并发求值与同页对重复求值。

**红→绿证据（实测，非声明）**：

| 步骤 | 命令 | 实际输出 |
|---|---|---|
| 红（整改 r1 状态） | `node --test tests/integration/similarity/684-round-complete-once.test.js` | `✖ 684/686 生产监听下 6 张卡只完成一次`：`AssertionError: completedSeq 应只推进一次，实得 16385`；`✖ …4 张卡`：`完成通知应只有 1 条，实得 33`；`✖ …5 张卡`：`实得 513`；`✖ 684 完成迁移幂等`：`undefined !== true`（`completeRound` 无返回值）；`ℹ pass 1 / fail 4` |
| 绿（两条改法落地） | 同上 | 5 条全 `✔`，`ℹ pass 5 / fail 0`，单文件 2.6 s |
| 变异反证 A（只短路 `inFlight`） | `if (inFlight.has(round.id)) return;` → `if (false && …) return;` | `✖ 6 张卡`：`同一轮同一页对不得被重复求值`；`✖ 686 重启路径`：并发断言失败；4/5 卡仍绿（卡数小时重入链少）。还原后 `fail 0` |
| 变异反证 B（只去掉条件迁移） | `UPDATE` 去掉 `AND status = 'running'`、恒 `return true` | `✖ 684 完成迁移幂等`；三条并发用例仍绿（在飞标记挡住了完成重复）。还原后 `fail 0` |

两条反证互为补充：A 证明改法 2 有独立断言，B 证明改法 1 有独立断言，没有一条改法靠另一条掩盖。

**观察项处置（r2 §5）**：

| 观察 | 处置 |
|---|---|
| O-1 两次 `planPairs` 各算一遍 | 保留。同一函数、同一事实，不是第二套表示；重入修掉后两次求值读同一快照 |
| O-2 全量 e2e 在并发下 worker 崩溃 | 未改（环境问题，非 M5 产品缺陷）；M5 三条 spec 实跑 `3 passed` |
| O-3 `admission.spec` 走夹具而非组合根 | spec 注释已写明夹具口径；组合根 `similarity=null` 路径由 `683-runner-null.test.js` 覆盖 |
| O-4 `build/` 留有整改前探针与旧失败日志 | 已清：`build/` 下现无 `probe-*.mjs`（r1 已删 16 个）；整改前那份记录 3 条失败的 `e2e-m5.log` 已删除，由本次实跑重写为 `3 passed (7.5s)`（`19:27`） |
| O-5 `DpyAction` 成功后把 `retryOf` 置成 `computationId` | 未改（非阻断，r1 O-14 同一项）。属确认框交互语义，另账 |
| O-6 `advanceCursor` 仍无调用方 | 未改（非阻断，r1 O-09 同一项） |
| O-7 `WaterfallPage.vue` 贴近上限 | 未改（19864 B，仍 ≤20000）；预拆属 M6 范围 |
| O-8 `contract/index.json` 手写 stateHolders 未重生成 | 未改（非阻断，该表按裁定只作索引） |

**整改 r3 出口 gate（2026-11-20 复跑）**：

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 全量用例 | `node --test` | `ℹ tests 1118` / `ℹ pass 1117` / `ℹ fail 0` / `ℹ skipped 1`（连续 3 次复跑同结果） |
| 单文件体积（钩子口径） | `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 且 `>20000` | `COUNT=0`（最大代码文件 `waterfall.spec.js` 19992 B、`WaterfallPage.vue` 19864 B） |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1074` |
| 归属快照 | `node tools/export-contract.mjs` | `SNAPSHOT modules=221 seq=28/30 missing=2 state=0`（missing＝124/125，不涉及） |
| M5 e2e | `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-m5.ps1` | `RESULTS after 4s (ok=3 notok=0)` → `3 passed` |

**整改 r3 五项自证**：

1. **功能完整**：N-01 的两条改法各有独立变异反证；红证据为实测 `completedSeq 16385`、通知 `33` 条（4 卡）／`513` 条（5 卡），绿为 `1 / 1`；覆盖 4/5/6 三档与重启路径，GM-301/320「完成是终态」由组合根真实装配（含生产监听、真实解码）验证。
2. **模块化**：改动只在 `similarity/repository.js`（一条条件 UPDATE）与 `similarity/runner.js`（一处返回值判断）内部；`inFlight` 是闭包内 `Set`，不是模块级状态（`export-contract` 的 `state=0` 未变）；未新增导出、未新增依赖边、未 `extends`。
3. **禁止补丁套补丁**：完成只有一个权威实现——持久层的条件迁移；runner 不再自己判断「是否已完成」，只消费迁移结果。没有兼容分支，也没有在 `completeRound` 外再包一层去重。
4. **禁止给不存在的东西加判定**：没有新增「重复完成」的独立判定分支（条件即写语句自身）；没有为不存在的并发引入锁库；在途标记随 `finally` 释放。`completeRound` 的布尔返回值有唯一消费方 `runner.completeRound`，不是无调用方的公开面。
5. **修改空间**：一处 SQL 条件 ＋ 一处 `if (!…) return;`；`runRound` 的完成判定、`saveClusters` 写面、监听装配均未动，后续改完成条件仍只改一处。

## 整改 r4a（二审全量 r1 的相似核心 3 条：R2-B02 / R2-B04 / R2-B05）

本轮只改这三条；其余 8 条留后续两轮。每条改完立即落盘并复跑。

### R2-B02（684/688/689：跨轮陈旧快照）

- 改法：推进前一律在事务内条件读 `status='running'` ＋ 当前页集；扩页、物化、完成都只走该条件读写面。
- 删了什么：`runRound` 不再用入口行对象/入口页集做推进依据；`materialize`/`expandRound` 的无条件写版本不再被 runner 调用；完成时簇与状态在同一事务内落，非 running 零变更。
- 唯一权威落点：`src/server/similarity/repository.js:readRunningRound/expandRunningRound/materializeRunningClusters/completeRound`（事务内条件读与写）；`src/server/similarity/runner.js:runRound`（所有推进都经该读面）。
- 用例：`tests/integration/similarity/689-stale-round-snapshot.test.js`。
- 红：`AssertionError: 已完成轮页集不得变化`，陈旧入口给已完成轮补了 work 5（`actual` 5 页 vs `expected` 4 页）。
- 绿：同上文件 `pass 1 / fail 0`；`tests/unit/similarity` ＋ `tests/integration/similarity` 全量 `49 pass / 0 fail`。
### R2-B04（676/678/679/680/688：簇定位与未匹配卡）

- 改法：只有 completed＋match 事实把页并成簇；同间隙多个定位块按各自定位时间、再按原全序最早位置（稳定顺位）排序后输出。
- 删了什么：`buildClusters` 的「每页先建一组」路径（未匹配单页不再成簇）；`orderWithClusters` 按簇枚举顺序压入同一间隙的写法。
- 唯一权威落点：`src/server/similarity/cluster.js:buildClusters`（簇只由 match 事实产生）、`orderWithClusters`（块放置与同间隙合并）。
- 用例：`tests/unit/similarity/680-cluster-placement.test.js`（无匹配 / 同间隙多簇 / 跨 PID 簇优先三类）；旧断言同步修正：`682-cluster-e2e`、`cluster.test.js`、`676-cluster-persist`、`integration/waterfall/cluster-order`、`675-artist-scope`（不再把单页当簇）。
- 红：`actual [10,45,46,35,36,50]` vs `expected [10,35,36,45,46,50]`；无匹配用例 `buildClusters` 返回 3 个单页簇。
- 绿：三条 `✔`；`node --test` 全量 `1122 tests / 1121 pass / 0 fail / 1 skipped`。
### R2-B05（683—687/689/1068：完成判定与恢复驱动）

- 改法：扩展成员后先跑完新增必要对、再以最新页集重算待配对才结算；进页／关轮／启动恢复三处接真实生产驱动；候选识别走已准入公开读面。
- 删了什么：完成判定用扩展前页集的写法；`resume()` 只遍历当前勾选的写法；`startForSelection` 之后无推进的「只预热」路径；`createWaterfallRoutes` 的 `runner/listSelection` 双参（改传单一 `drive`）；组合根里已无人消费的 `listSelection` 服务位。
- 唯一权威落点：`src/server/similarity/runner.js:runRound/resume`（扩展后补配对、恢复按持久层 running 轮）；`src/server/similarity/drive.js`（进页／关轮／恢复三处接线唯一处）；`src/server/crawl/rounds.js:closeIfIdle`（关轮回调 `onRoundClosed`）；`src/server/wiring/similarity.js`（`admittedPagesOf` 取瀑布流仓库公开读面；封面字节／优先级仍 `coverProvider`＝@B06 接缝）；`src/server/waterfall/routes.js`（GET /api/waterfall → `drive.onEntry`）。
- 用例：`tests/unit/similarity/683-extension-settle.test.js`、`687-resume-drive.test.js`、`686-crawl-settle-drive.test.js`、`tests/integration/similarity/683-entry-drive.test.js`。
- 红：`683-extension-settle` 两条（扩展成员必要对未跑）`actual 'running' / expected 'completed'`、`扩展成员的必要对必须全部落账`；`687`／`686` 恢复与关轮驱动 `actual 'running'`。变异反证：还原扩展前页集判定→683 两条复红；还原 `resume()` 按勾选→687 复红。
- 绿：四文件 7 条全 `✔`；`node --test` 全量 `1128 tests / 1127 pass / 0 fail / 1 skipped`。
### 整改 r4a 出口 gate（2026-11-20 实测）

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 全量用例 | `node --test` | `ℹ tests 1128` / `ℹ pass 1127` / `ℹ fail 0` / `ℹ skipped 1` |
| 单文件体积（钩子口径） | `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 且 `>20000` | `CODE_COUNT=0` |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1084` |
| 归属快照 | `node tools/export-contract.mjs` | `SNAPSHOT modules=222 seq=28/30 missing=2 state=0`（missing＝124/125 不涉及） |
| M5 e2e | `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-m5.ps1` | `RESULTS after 4s (ok=3 notok=0)` → `3 passed` |

**整改 r4a 五项自证**

1. **功能完整**：三条各有独立红→绿证据（B02 陈旧页集扩张、B04 簇枚举顺序、B05 扩展前完成判定与勾选限定恢复）；B05 另有两条变异反证（还原扩展前判定→683 复红；还原 `resume()` 按勾选→687 复红）。
2. **模块化**：新驱动单文件 `similarity/drive.js`（1142 B）只做接线；事务条件读/写在 `similarity/repository.js`；簇放置纯函数仍在 `similarity/cluster.js`。未新增 `extends`；`export-contract` `state=0` 未变；路由由 `runner+listSelection` 双参收敛为单一 `drive`，组合根不再转发无人消费的 `listSelection`。
3. **禁止补丁套补丁**：完成只有一处权威写面 `completeRound`（条件迁移＋簇物化同事务），种子与生产走同一签名；旧的独立 `saveClusters` 公开面已删除（物化只有 `materializeRunningClusters` 一处），未加兼容分支。
4. **禁止给不存在的东西加判定**：`admittedPagesOf` 只在准入接缝消费（取瀑布流仓库既有导出）；`listRunningRounds` 只服务恢复与结算两处真实入口；`crawl-drive.js` 已删，未留双份驱动。
5. **修改空间**：改簇放置只动 `cluster.js`，改完成条件只动 `repository.completeRound`，改驱动入口只动 `drive.js`；页身份、簇身份、完成序各自单一表示。

## 整改 r4b（2026-11-20）

### R2-B01（758：resume 只淘汰不续跑）

- 改法：首次计算与恢复共用 `executeTarget`，按当前账号全集补齐已落事实、结算并在全账号成功时写 marker。
- 删了什么：`mark` 内重复的账号循环与结算块；`resume` 只仲裁不执行的分支。
- 唯一权威落点：`src/server/dpy/computation.js:executeTarget`（`mark` 与 `resume` 共用）。
- 用例：`tests/unit/dpy/758-resume-arbitration.test.js`。
- 红：`actual 'running' / expected 'completed'`；补跑用例 `actual [] / expected ['u2']`。
- 绿：同文件 5/5 `✔`（含旧决定 superseded＋最新决定 completed＋marker；已成功账号不重算；目标展开不再复制账号全集）。
- 复核补正：`expandTargets` 曾另算一份 `accountUids`/`key`（`executeTarget` 已按 `accountsOfTarget` 现取），属同一事实两处表示。已删：目标只留 `{artistId, platform, anchorPostedAt}`，重试目标同样只留三字段；`targetKey` 随之不再被本文件使用。

### R2-B03（682/684/688/689/1041/1068：HTTP 无相似读面、事件契约错位）

- 改法：相似域导出 `read`（轮/簇/完成序），瀑布流域转发同一读面；runner 只发详情，SSE 事件名由组合根唯一绑定。
- 删了什么：视图直接拿域包裹对象的隐含层；`publish('waterfall-changed', detail)` 把事件名当数据的双参数用法；前端按 `event` 而非 `event.data` 解析。
- 唯一权威落点：`src/server/similarity/read.js:createSimilarityRead`（读面唯一工厂，wiring 与 e2e 夹具共用）；`src/server/main.js`（`similarityRead`／`similarityDrive` 两处注入 ＋ `publishWaterfall`）；`src/server/waterfall/domain.js`（形参即 `similarityRead`）；`src/server/similarity/runner.js:notify`；`src/web/main.js`（`JSON.parse(event.data)`）。
- 用例：`tests/integration/similarity/689-http-sse-contract.test.js`（真实路由＋真实 SSE＋同一 session 消费；不注入仓库）；`tests/unit/waterfall/689-similarity-read-face.test.js`（域只收读面＋组合根/夹具都注入 read 面）。
- 红：SSE data 为 JSON 字符串 `"waterfall-changed"`，`similarity-started` 断言不成立；`689-similarity-read-face` 红态 `actual {getLatestCompletedRound, listClusters} / expected null`（裸仓库被静默当读面）。修后两文件 `✔`。
- 复核补正：首轮整改留下 `similarity?.read ?? similarity` 的兼容回退，e2e 夹具正以裸仓库注入绕边（R2-B03 明文禁止）。已删回退：读面收敛为 `createSimilarityRead` 单一工厂，域形参改名为 `similarityRead`，夹具改注入 `createSimilarityRead(similarityRepo)`；装配层也不再解域包裹对象——`main.js` 直接传 `similarityRead: similarityDomain.read` 与 `similarityDrive: similarityDomain.drive`，`routes.js` 只收这两个面；顺带更正 `http/routes.js` 头注释的 services 字段数（18→22，与 main.js 实际 22 项一致）。

### R2-B07（751/755/756：marker 未进生产投影、下载筛选恒 null、recoveryOf 漏参与拿错回执）

- 改法：HTTP 组合根把 marker 函数传进唯一瀑布流投影；`strict` 从 GET 经 view 进入 orderKeys；`recoveryOf` 改走 crawl 公开轮/作品/回执读面，source 与 sourcePid 两参数齐全。
- 删了什么：`createRoutes` 不传 markers 的隐式默认；`applyDownloadFilter(..., { strict: null })` 常量；`recoveryOf` 直查 `crawl_task_event` 且取任意 pair 的写法；按 workId 单参数判尝试/更早发布。
- 唯一权威落点：`src/server/http/routes.js`（markers 注入）；`src/server/waterfall/view.js:sortedCards(blacklist, strict)`；`src/server/waterfall/order.js:orderKeys(..., strict)`；`src/server/waterfall/repository.js:recoveryOf`；`crawl/artist-round-repository.js`、`crawl/task-event-repository.js`（公开事实读面）。
- 用例：`tests/integration/waterfall/756-recovery-filter.test.js`（真实 `createRoutes` 装配＋真 HTTP；含失败后补回、已成功、硬准入未过、已成功且硬准入未过四例）。
- 红：`actual [2,3,4,6] / expected [3,6]`（已看与已成功未隐藏、合格补回可见性未验证）；绿：同用例 `✔`。

### R2-B10（752/753/760/761：逐账号提供方归属）

- 改法：在 `ledger/SCHEDULE.md` §6 登记 `DPY-ACCOUNT-PROVIDER-01 @B06`（规则依据 GM-040/045/122/184/185，依赖点＝B06 按账号历史读面接本接缝）；补两画师隔离与部分失败重试用例。
- 删了什么：无代码删除；B05 保留注入接缝与真实无供方 503，不造替代提供方。
- 唯一权威落点：`src/server/dpy/computation.js#accountBoundaryOf`（唯一注入点）；归属登记 `ledger/SCHEDULE.md` §6。
- 用例：`tests/unit/dpy/753-multi-artist-retry.test.js`；反例沿用 `tests/integration/dpy/752-route-provider-unavailable.test.js`（真实无供方 503、零落账）。
- 红：不适用——逐目标执行/重试实现已成立，本条为证据与去向登记缺失；首跑即绿。
- 绿：`753` 1/1 `✔`（两画师 marker 互不串、重试仅失败目标、成功者保留）；`752` 503 用例保持 `✔`。

### 整改 r4b 出口 gate（2026-11-20 实测）

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 全量用例 | `node --test` | `ℹ tests 1135` / `ℹ pass 1134` / `ℹ fail 0` / `ℹ skipped 1` |
| 单文件体积（钩子口径） | `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 且 `>20000` | `COUNT=0` |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1096` |
| 归属快照 | `node tools/export-contract.mjs` | `SNAPSHOT modules=223 seq=28/30 missing=2 state=0`（missing＝124/125 不涉及） |
| M5 e2e | `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-m5.ps1` | `RESULTS after 4s (ok=3 notok=0)` → `3 passed` |

**整改 r4b 五项自证**

1. **功能完整**：四条各有可运行证据——`758` 恢复续跑至 marker、`689-http-sse-contract` 真实两轮 GET 与单一 SSE 消费、`756-recovery-filter` 真实 `createRoutes` 下 marker＋strict＋补回反例、`753-multi-artist-retry` 两画师隔离/重试/成功保留；`752` 503 反例保持。
2. **模块化**：相似读面只在 `similarity/read.js:createSimilarityRead` 定义、由 `wiring/similarity.js` 调一次并挂在 `domain.read`；HTTP 层只收 `similarityRead`/`similarityDrive` 两个面，不再解域包裹对象；瀑布流只认 `similarityRead`；`recoveryOf` 全走 crawl 公开读面（`getRound`/`recoveryRoundsForArtist`/`workAttemptedInRound`/`workReleasedInRound`/`hasSuccessfulPairReceiptInRounds`），无深引用；未新增 `extends`；`export-contract` `state=0`。
3. **禁止补丁套补丁**：`executeTarget` 为 DPY 目标唯一执行实现（首次与恢复共用）；SSE 事件名只在组合根绑定一次；`recoveryOf` 只保留一处判定，删除直查 `crawl_task_event` 的旁路。
4. **禁止给不存在的东西加判定**：未造替代提供方；`DPY-ACCOUNT-PROVIDER-01` 归属 @B06；新增 crawl 读面均有 waterfall 消费方；未加不可达分支。
5. **修改空间**：模式只从 `view → orderKeys` 单链进入；marker 经一个注入函数进入投影；补回判定的轮/作品/回执事实各自只有一个读面。

## 整改 r4c（2026-11-20，二审全量 r1 的 R2-B06/B08/B09/B11）

### R2-B11（未登记可变全局）

- 改法：比较器固定阈值在定义处深冻结；组合根删除无消费者的 `window.__similarityNotified`，通知按 @B08 分界留可选回调端口、无消费者即不注入。
- 删了什么：`window.__similarityNotified` 的创建与 push（全仓零读取方）；`CONSTANTS` 的可外部改写面（原仅顶层 const 绑定，`direct`/`aligned` 嵌套对象均可写）。
- 唯一权威落点：`src/server/similarity/comparator.js:deepFreeze`＋`CONSTANTS`（冻结在定义处一次完成，不另建只读投影）；`src/web/main.js:createSimilaritySession`（不再注入 notify 实现）。
- 用例：`tests/unit/similarity/681-comparator-immutable.test.js`、`tests/unit/web/689-notify-sink.test.js`。
- 红：`AssertionError: 顶层必须冻结 —— false !== true`；`AssertionError: window 通知数组无消费者，不得保留`。
- 绿：两条同文件 `✔`；`comparator.test.js`／`681-comparator-constants.test.js` 常量逐键相等与逐门边界 6/6 `✔`（冻结不改取值）。

### R2-B09（688/689/1041/1068/754：无调用公开面、重复校验与重复表示）

- 改法：`view` 删第二套 fallback 排序（`orderProjection` 是所有构造方都注入的必需项）；确认门槛只留路由一处；页身份键收归 `clusterKey`；`alignedHitOf` 与 `flush` 两个无生产调用的公开面删除，测试改走真实入口。
- 删了什么：`view.js` 的 `orderProjection ? … : applyBlacklist(listCards()).sort(compareWorks…)` 回退及其 `keyOf`/`currentBlacklist`/`rankOf`；`repository.listCards()` 及其返回值键、`createWaterfallRepository` 的 `listSelection` 形参（唯一消费者是被删的回退）；`computation.mark` 的 `confirmed` 复判与签名参数；`comparator.alignedHitOf`；`similarity-session` 导出的 `flush`。
- 唯一权威落点：可见全序＝`src/server/waterfall/order.js:orderKeys`；确认门槛＝`src/server/dpy/routes.js`；页身份键＝`src/server/similarity/cluster.js:clusterKey`；会话推进入口＝`similarity-session.js:handleWaterfallEvent`／`handleSelectionChanged`／`start`（三者返回内部推进链，测试可 await，无测试专用面）。
- 用例：`tests/unit/waterfall/688-page-identity.test.js`（页键单处拼接、view 无第二套排序、repository 无 `listCards`）、`tests/unit/similarity/681-comparator-surface.test.js`、`tests/integration/dpy/754-confirm-single-gate.test.js`、`tests/unit/waterfall/1041-session-entry.test.js`。
- 红：`顶层必须冻结` 之外本条的初始红态为 `session.flush is not a function`（旧测试依赖测试专用面）与 `Error: confirmation_required`（`computation.mark` 复判）；修后同批 `1041-session-entry` 3/3、`similarity-session`＋`1041-complete-once`＋`1068-out-of-scope`＋`689-round-reorder`＋`689-http-sse-contract` 10/10 `✔`。

### R2-B08（684/688：同一事实多处构建）

- 改法：running 轮的簇重建只留 runner 物化写面一处；相似域读面改读同一份已物化簇，删除仓库里另拼页/页对的第二套投影。
- 删了什么：`src/server/similarity/repository.js:listLiveClusters`（自建 pages＋pairFacts 再 `buildClusters`）与其 `buildClusters` import；`getLatestRound` 的 running 分支改走 `listClusters`。
- 唯一权威落点：`src/server/similarity/runner.js:clustersOf`（经 `materializeRunningClusters` 落库）＝簇投影唯一构造方；读面 `repository.listClusters` 只读该结果。
- 用例：`tests/unit/similarity/684-live-cluster-projection.test.js`（running 轮读面与物化面 anchor/members 逐字段相等）。
- 红：`actual 'completed' / expected 'running'`（原先 related 轮为空即结算，无法停在 running）→ 修正夹具后本用例暴露第二套投影的 id 前缀差异 `c1-7` vs `c1`；绿：删除第二套投影后 `✔`，同批 `similarity`＋`cluster-order` 64/64 `✔`。
- 复核补正（同条其余三处）：
  - 瀑布流基础：`src/server/waterfall/domain.js` 收归为唯一装配（`priority`／`prefs`／`siteOriginOf` 各构造一次，返回值补 `orderProjection`）；`src/server/waterfall/foundation.js` 改成 domain 的两面投影（不再自建 repository/orderProjection，也不再传已无消费者的 `listSelection`）；`src/server/http/routes.js` 删自建 `createWaterfallDomain` 与 `createAdapterRegistry` import，改收组合根传入的 `waterfallDomain`；`src/server/main.js` 只装配一次，marker 注入在此，`services` 里以 `waterfallDomain` 取代 `dpyMarkers`。用例 `tests/integration/waterfall/684-single-waterfall-assembly.test.js`（真实 HTTP 下 marker 生效＝同实例注入；红 `actual [1,2] / expected [2]`）。
  - DPY 工厂：`src/server/wiring/dpy.js` 独立承载 `createDpyFoundation`，`wiring/similarity.js` 不再同时拥有两个可独立生存的工厂；5 个消费夹具改 import 该文件。
  - 浏览器客户端：`waterfall-api.js` 拆成 `similarity-api.js`（两个轮次 GET）与 `dpy-api.js`（人工 mark），`similarity-session.js` 与 `DpyAction.vue` 各自 import 自己的出口。用例 `tests/unit/web/754-dpy-client-boundary.test.js`（红：两文件均不存在）。

### R2-B06（688/689/1041/1068：会话消费与刷新语义）

- 改法：会话对完成事实只有一个消费契约——入口判当前范围、逐个等视图真实结果、应用后再判是否已跨画师切换，唯一提交点才写游标／发通知；视图刷新按 Promise 真假续跑并接收「是否重排」事实，完成与普通后台刷新各自明确保位／回顶。
- 删了什么：`similarity-session.js` 里「先写游标、发通知，再调回调」的旧路径与测试专用 `flush` 导出；`detail` 里缺失的 `reordered` 事实（原先视图无从知道要不要回顶）；`WaterfallPage.vue` 的 `subscribeApplied(() => { this.refreshView(); })`（不看结果、无条件回顶）与无返回值的 `refreshView`；`main.js` 的空 `selectedArtists:` 常量与静态订阅（勾选变化从不通知会话）；页面自持的 `runPage`／`consumeSeek`／`clearIntent`／`commit` 一套（收归翻页通道，同时消除 20 KB 超限）。
- 唯一权威落点：会话消费＝`src/web/waterfall/similarity-session.js:consumeCompletion`（`:108`）＋`commitConsumption`（`:94`）＋`replayPending`（`:45`）＋`applyToViewers`（`:32`）；位置语义＝`src/web/waterfall/waterfall-model.js:refreshPositionOf`（`:33`）；勾选投影＝`src/web/waterfall/similarity-model.js:selectedArtistIdsOf`（`:39`），变更通知＝`src/web/main.js:syncSelection`（`:62`）；翻页通道＝`src/web/waterfall/page-navigation.js:createPageNavigator`（页面仅装配）。
- 用例：`tests/unit/waterfall/688-session-scope.test.js`、`tests/unit/waterfall/1041-apply-result.test.js`、`tests/unit/waterfall/689-reorder-fact.test.js`、`tests/unit/waterfall/688-refresh-position.test.js`、`tests/unit/waterfall/689-page-navigation.test.js`、`tests/unit/web/1068-selection-wiring.test.js`。
- 红：`688-session-scope` 在途切走勾选后仍消费并写游标（对照条同时防「恒真」误绿）；`1041-apply-result` 把 `Promise<false>` 当真值（应用失败仍提交）；`689-reorder-fact` 回调收到的 `reordered` 为 `undefined`；`689-page-navigation` 模块不存在（`ERR_MODULE_NOT_FOUND`）；`1068-selection-wiring` 页面不按重排事实决定保位、生产会话范围是空数组常量。
- 绿：上列 6 文件 17/17 `✔`（含 `689-page-navigation` 在途单飞／跨版本丢弃／空视图／跳页回顶 5 条）；随之回归 `tests/unit/waterfall`＋`tests/unit/web`＋`tests/integration/similarity`＋`egress-whitelist` 共 176/176 `✔`；`WaterfallPage.vue` 21045 B → 19033 B（≤20000，钩子口径）。
- e2e 反证（同条，施工中实测发现）：把会话范围接上真实勾选后，进页即发 `rounds?limit=1`／`rounds?limit=20` 两条相似轮请求，打红 `admission.spec.js`（seq 683／GM-300「封面未就位：瀑布流照常渲染，不发起相似轮请求」）。根因两处：`start()` 代为 `flush()`；首屏面板读取被当成「勾选变化」通知。修法：启动只订约（补取与消费只由 SSE 完成事件与**真实**勾选变化驱动）；`syncSelection` 首次只建基线，后续才比对通知。用例 `tests/unit/waterfall/683-start-no-poll.test.js`（红：启动后 `since=1`，期望 0）；e2e 红：`expected [] / received [rounds?limit=1, rounds?limit=20]` → 修后 `ok=3 notok=0`。

### 整改 r4c 出口 gate（2026-11-20 实测）

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 全量用例 | `node --test` | `ℹ tests 1166` / `ℹ pass 1165` / `ℹ fail 0` / `ℹ skipped 1` |
| 单文件体积（钩子口径） | `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 且 `>20000` | `COUNT=0` |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1097` |
| 归属快照 | `node tools/export-contract.mjs` | `SNAPSHOT modules=226 seq=28/30 missing=2 state=0 out=artifacts/B05/m5/build/contract-snapshot.json`（missing＝124/125 不涉及） |
| M5 e2e（先重建 `dist/web`） | `node node_modules/vite/bin/vite.js build` → `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-m5.ps1` | 构建 `exit=0`；`RESULTS after 4s (ok=3 notok=0)`（admission 683／cluster 677/682／dpy 752/754） |

**整改 r4c 五项自证**

1. **功能完整**：四条各有可运行证据——`R2-B11` 阈值冻结＋无消费者通知数组删除（`681-comparator-immutable`／`689-notify-sink`）；`R2-B09` 第二套排序、重复确认门槛、页键重复拼接、`alignedHitOf`／`flush` 无调用面全部删除（`688-page-identity`／`681-comparator-surface`／`754-confirm-single-gate`／`1041-session-entry`）；`R2-B08` 四处重复构建各收归一处（`684-live-cluster-projection`／`684-single-waterfall-assembly`／`754-dpy-client-boundary`）；`R2-B06` 会话消费、结果续跑、重排事实、保位分界（17 条用例＋`683-start-no-poll` 2 条＋e2e 683 反证）。前两轮 r4a／r4b 实现未改动。
2. **模块化**：新增的 `page-navigation.js` 只承载「跳页与加载更多的执行链」一个问题的全部输出（意图槽／在途槽／版本归属／提交判定），移走该问题则整文件失去意义；页面只经注入的视图快照、提交面与提示位装配，不深引用模块内部；未新增 `extends`；`export-contract` `state=0`，`@state-holder` 与代码一致。
3. **禁止补丁套补丁**：翻页链由页面内一套收为 `page-navigation.js` 一处，未保留覆写或旁路；`WaterfallPage` 的 `consumeSeek`／`commit`／`runPage` 方法删除后不留兼容壳；会话 `flush` 公开面删除后测试改走真实入口，不另建测试专用通道。
4. **禁止给不存在的东西加判定**：`alignedHitOf`、`flush`、`window.__similarityNotified`、`repository.listCards`、`compareWorks` 回退均为零生产者/零消费者面，直接删除而非注释保留；`start()` 不再代为轮询，也未新增「相似域是否可用」的客户端探测（该判定仍归服务端 503）。
5. **修改空间**：勾选事实只有 `selectedArtistIdsOf` 一处派生；位置语义只有 `refreshPositionOf` 一处判定；页请求参数只在 `page-navigation.js` 构造；簇投影只由 runner 物化写面产出；瀑布流领域装配只经 `domain.js` 一次。单一事实不再多处表示，小改动不必同时改两个以上装配点。
