# B05 M5 施工 · 一审增量 r2（只审 r1 的 13 条整改）

- 审核对象：`artifacts/B05/review-m5/B05M5-build-first-r1.md` §5 的 R1-B01…R1-B13 关闭情况，以及整改引入的新问题。
- 变更面：`src/server/similarity/*`、`src/server/dpy/*`、`src/server/wiring/similarity.js`、`src/server/main.js`、`src/server/waterfall/view.js`、`src/server/crawl/artist-round-repository.js`、`src/web/waterfall/{WaterfallPage,WaterfallMasonry,CardContextMenu}.vue`、`tests/unit/{similarity,dpy}/*`、`tests/integration/{similarity,dpy,waterfall}/*`、`tests/e2e/waterfall/*`、`tests/e2e/fixtures/waterfall-env.js`（按 mtime 取 2026-11-20 16:30 之后 33 个文件，无越界改动）。
- 审核方式：只读取证；自行复跑 gate、逐条读整改用例体与实现、五条必做项用 `:memory:` SQLite 与真实路由/组合根复现、三条 e2e 实跑。允许写本文件，未改源码、未提交、未用 `--no-verify`。

## §1 结论

**FAIL 1。**

13 条阻断中 12 条关闭，**R1-B02 部分关闭**：整改把「顺序调用两次 `runPending`」修好了（实测 `completedSeq` 1→1、完成事件 1→1），但没有修掉 r1 点名的同一条生产链——`wiring/similarity.js:59` 把每次页对落账回调直接接到 `runPending`，而 `runPending → runRound → executor.ensure` 的 `ensure` 内部又同步 `emit`，于是**同一轮被并发重入、反复完成**。实测同一轮：4 张卡 → 完成 28—29 次；5 张卡 → 219 次；6 张卡 → 2439 次，`completedSeq` 同步递增并每次发一条 `similarity-complete`。这既是 r1 所述「已完成轮反复重完成、`completedSeq` 递增、重复发完成通知」的未修净，也直接违反 GM-301/320「完成是终态」。

其余 12 条均有可运行证据：R1-B01 的配对键、R1-B03 的整轮替换、R1-B04 的比较器注入、R1-B05 的 503 零落账、R1-B06 的重试继承决定序、R1-B08 的画师维度计数、R1-B09 的单一表示、R1-B10/B11 的 e2e、R1-B12 的空测试删除、R1-B13 的真假判定，均已复现成立。

## §2 十三条逐条关闭判定

| 阻断号 | 关闭判据（r1 §5 原话摘要） | 实测事实 | 判定 |
|---|---|---|---|
| R1-B01 | 按规范化后的两端点比较；补「1 新 × 2 旧，其一已完成」用例，断言 pending 含未完成对 | `src/server/similarity/pairing.js:85` 用 `canonicalPairKey` 建已完成集合（`pairing.js:81-95`），自比式 `pairKeyOf(pageIdOf(row), pageIdOf(row))` 已删。自行复现 cards=`[1\|p0 新, 2\|p0 旧, 3\|p0 旧]`、1↔2 completed → `pending = ['1\|p0~3\|p0']`、`reused = 1`。用例 `tests/unit/similarity/685-pair-reuse.test.js:24` 断言同一事实，绿。 | **已关闭** |
| R1-B02 | 只处理 running 轮、完成幂等；补「第二次 `runPending` 不推进 `completedSeq`、不重复发事件」用例 | **顺序路径已修**：`runner.js:66-69` 只取 `status === 'running'`；自行复现 2 张卡连跑三次 `runPending` → `seq 1 / 1 / 1`、完成事件 1 条，用例 `tests/unit/similarity/684-run-pending-idempotent.test.js` 绿。**并发路径未修**：`wiring/similarity.js:59` 的 `subscribePairCompleted → runPending` 与 `runner.js:80-86` 的 `ensure` 循环构成重入，`runRound` 在 `runner.js:97` 完成前不重读轮状态。自行复现（组合根 + 真实 executor，`:memory:`）：4 张卡 `completedSeq=28`、完成事件 28、`maxInflight=28`；5 张卡 219 次；6 张卡 2439 次；重启路径 `runner.resume()` 同样 33 次。全部集中在同一 `roundId`。 | **部分关闭（计未关闭）** |
| R1-B03 | 改为整轮一次替换 `saveClusters(roundId, clusters)`；补 repository 级多簇用例 | `repository.js:230-246` 一次事务内先清本轮全部簇/成员再循环插；逐簇 `saveCluster` 已无定义（`rg "saveCluster\b"` 仅命中 `saveClusters`）。自行复现同轮存 2 簇 → `listClusters` 长度 2、成员数 `[2,1]`、锚点分别 1 与 3；同轮再存 1 簇 → 长度 1 且成员表仅 1 行。用例 `tests/unit/similarity/676-cluster-persist.test.js` 两条绿。 | **已关闭** |
| R1-B04 | 组合根 import `comparator.js` 并注入两函数；`coverProvider` 只供 `factsOf/coverOf/admittedPagesOf`；补经组合根的注入断言 | `wiring/similarity.js:8` `import { metricsOfPair, comparePair } from '../similarity/comparator.js'`，`:33-34` 注入 `createPairExecutor`；`executor.js:29-30` 只用注入面，不再向 provider 取。`rg "similarity/comparator" src/` 命中 `wiring/similarity.js`。用例 `tests/unit/similarity/681-comparator-production.test.js` 用「只供封面事实、不供比较函数」的 provider 构造组合根并落账 `match`，绿。 | **已关闭** |
| R1-B05 | 组合根构造可返回 503 的 computation；补真实路由入口 + provider=null 断言 503 且四表零落账 | `main.js:207-214` 真构造 `createDpyFoundation`（`accountBoundaryOf: null`），`main.js:299` 传 `dpyFoundation.computation`；`services.dpyComputation = null` 已删。自行用真实路由 `createDpyRoutes({computation})` 以 `{confirmed:true}` 调用 → `status 503 / dpy_account_provider_unavailable`，`dpy_computation/target/account_result/marker` 均 0 行。集成用例 `tests/integration/dpy/752-route-provider-unavailable.test.js` 绿。 | **已关闭** |
| R1-B06 | 重试调用传 `retryOf` 继承源 `decision_seq`；补「C1 失败→C2 新决定→重试 C1 不得覆盖 C2」用例 | `computation.js:46-52` 传 `retryOf`；`repository.js:15-20` 继承源 `decision_seq`。自行复现：C1 `seq=1 partial` → C2 `seq=2 completed`、marker `boundaryWorkId=2` → 重试 C1 得 `seq=1`、`status=superseded`、marker 仍为 2。用例 `tests/unit/dpy/759-retry-newer-wins.test.js` 绿。 | **已关闭** |
| R1-B07 | 启动链在提供方就位时调用 `resume`；758 用例先造 running target 再断言仲裁 | `main.js:330` 启动链 `.then(() => dpyFoundation.computation.resume())`。用例 `tests/unit/dpy/758-resume-arbitration.test.js:47` 用 `startComputation` 造两条 running，`resume()` 后旧决定 `superseded`、最新保留 `running`、`listRecoverable=[最新]`，绿；`:86` 断言 `main.js` 含调用点，绿。 | **已关闭**（注：`resume` 是 R1-B02 重入的第三个入口，缺陷计在 B02） |
| R1-B08 | 改用 `countPendingWorksForArtist(roundId, artistId)`；补「同轮他画师有待发布作品时本画师仍可完成」用例 | `wiring/similarity.js:46` 已改；`crawl/artist-round-repository.js:23` 提供按 `round_id + artist_id` 的查询并在 `crawl/repository.js:315` 组合进读面；`wiring` 内已无 `countPendingWorks(` 全轮调用。用例 `tests/unit/similarity/684-artist-settle.test.js:26-31` 令全轮计数=2、本画师=0，断言本画师轮 `completed`，绿。 | **已关闭** |
| R1-B09 | 统一 `orderOf` 的键投影，重排判定只走 `orderChanged`；删旧表示与注释；补经 runner 的 reordered 断言 | `runner.js:51` `keysOf = entries.map((e) => clusterKey(e.card))`，`:60` 唯一判定点；`JSON.stringify` 比较已删；`runner.js:3` 注释与代码一致；`orderChanged` 现由 runner 调用。用例 `688-order-change.test.js` 三条经 runner 的两态/派生键断言绿；`tests/integration/similarity/688-order-projection.test.js` 绑真实 `orderKeys`，绿。 | **已关闭** |
| R1-B10 | 断言簇默认展开（无折叠控件、初始可见），或修正 seq 映射 | `tests/e2e/waterfall/cluster.spec.js:19` 断言成员卡 `toBeVisible()`、文档序连续、`cluster-badge/cluster-toggle` 计数 0；`src/web/waterfall/WaterfallMasonry.vue:15` 提供 `data-cluster` 真钩子。实跑该 spec：`1 passed (568ms)`。 | **已关闭** |
| R1-B11 | 落对应可观测钩子并实跑 `npm run test:e2e`，或删除/改写；不得以不可运行文件充当证据 | 钩子已落：`WaterfallMasonry.vue:15`（`data-cluster`）、`CardContextMenu.vue:14,18`（`context-menu` / `menu-mark-dpy`）、`DpyConfirmDialog.vue:2`（`dpy-confirm-dialog`）。实跑三条：`cluster.spec` 1 passed、`dpy.spec` 1 passed、`admission.spec` 1 passed（共 `3 passed`）。全量 `test:e2e` 运行中三条同样通过（见 §5 O-2）。 | **已关闭** |
| R1-B12 | 删除空测试，或改为真实构造 | `rg "assert\.ok\(true\)" tests/ src/` → 0 命中。`tests/integration/similarity/round.test.js` 现为 3 条真实断言（683/684、685、687/688），单独实跑 `3 passed`。 | **已关闭** |
| R1-B13 | 删除恒真计数与返回值，或真实捕获/计数失败 | `admission.js:9-18` 改为逐对 `try { await ensure } catch { return false }`，返回值可为假。用例 `tests/unit/similarity/683-admission-outcome.test.js:17` 令 executor 抛 `cover_pending` → `{ ok: false }`；`:24` 全落账 → `{ ok: true }` 且只调 1 次，两条绿。 | **已关闭** |

补充：任务单要求判「派单的改法方向是反的，真实根因是测试替身」这一结论是否成立。**成立**。自行取真实投影：`createWaterfallOrder(...).orderKeys()` 返回 2 条 `{ card, key }`（`Object.keys` = `card,key`），条目上**无** `members` 字段；`orderWithClusters` 只 push `entryByKey.get(...)` 即条目本身（`cluster.js:99,104,108`），`waterfall/order.js:42-47` 直接返回其结果。故「簇块 → 块内页 → clusterKey」投影恒得 `[]`，`orderChanged` 恒 `false`。派单方向确为反的，真实根因是 `round.test.js:28` 替身返回裸字符串未跟上 `{ card }` 形状（现为 `{ card: member }`）。

## §3 gate 实测（自行复跑）

| 检查 | 命令 | 末行/结果原文 |
|---|---|---|
| 全量单测 | `node --test` | `ℹ tests 1113` / `ℹ pass 1112` / `ℹ fail 0` / `ℹ skipped 1` |
| 单文件体积（代码扩展名） | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -in '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html' -and $_.Length -gt 20000 }` | 无输出，count=0 |
| 单文件体积（AGENTS §6 原文口径，全部文件） | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 }` | 2 件，均为登记数据文件：`src/server/pinyin-table.json` 266981 B、`src/server/tag-cn.json` 388749 B；`.js` 类 0 |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | `统计：未实现 41 / 已实现 66 / 待依赖 15 / （待填） 30 / 不涉及 1` → `PASS BATCH-TABLE B05` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1074` |
| 归属快照 | `node tools/export-contract.mjs` | `SNAPSHOT modules=221 seq=28/30 missing=2 state=0`（missing＝124,125） |

五条必做实测（`:memory:` SQLite / 真实路由，全部自跑）：

1. R1-B01：`planPairs` 1 新 × 2 旧、1↔2 已完成 → `pending = ['1|p0~3|p0']`、`reused = 1`。
2. R1-B03：同 round `saveClusters` 存 2 簇 → `listClusters.length = 2`（成员 `[2,1]`）；再存 1 簇 → 长度 1、成员表 1 行。
3. R1-B02：同一 artist 连跑 `runPending` 三次（无监听）→ `completedSeq` 1/1/1、完成事件 1/1/1；**有生产监听时**同一轮 4 张卡 → `completedSeq 28`、完成事件 28。
4. R1-B06：C1 `seq=1 partial` → C2 `seq=2 completed`、marker `boundaryWorkId=2` → 重试 C1 `seq=1`、`superseded`、marker 仍 2。
5. R1-B05：`confirmed:true` + `accountBoundaryOf=null` 经真实路由 → `503 dpy_account_provider_unavailable`，四表 0 行。

## §4 新问题

**N-01（阻断，与 R1-B02 同根因，不另计数）｜同一相似轮被并发重入完成，完成次数随卡数爆炸**

- 位置：`src/server/wiring/similarity.js:59`（`executor.subscribePairCompleted((event) => runner.runPending({ artistId: event.artistId }))`）× `src/server/similarity/runner.js:80-86`（`runRound` 在 `ensure` 循环内等待，`ensure` 落账后同步 `emit`）× `runner.js:97`（完成前不重读轮状态）。
- 机制：`runPending` 的 running 过滤只在入口求值一次（`runner.js:66-69`）；`ensure` 落账后同步 `emit`（`executor.js:39`）触发新一次 `runPending`，新调用再走 `runRound`，两条链各自持有「本轮仍 running」的旧快照，先后调用 `completeRound`。
- 实测（组合根 + 真实 executor，`:memory:`）：4 张卡 `completedSeq=28`、完成事件 28、`maxInflight=28`、全部同一 `roundId`；5 张卡 219 次；6 张卡 2439 次；`runner.resume()` 重启路径 33 次。每次完成都写一次 `similarity_round` 并发一条 `similarity-complete`。
- 影响：GM-301/320「完成是终态、不再重算、不再发事件」被击穿；`completedSeq` 是跨端游标（`similarity-session.js` 按 `completedSeq` 补取），被推高后客户端会拉取不存在的历史轮；卡数一多即退化为不可用的重复计算与 SSE 洪泛。
- 与既有用例的关系：`684-run-pending-idempotent.test.js` 只覆盖顺序调用；`688-order-change.test.js`、`round.test.js` 的 `orderOf` 替身返回 `[]` 或恒定序，天然不触发重入。整改未新增任何并发重入断言。

**N-02（非阻断，观察）｜`681` 的 dHash 语义修正混在 R1-B04 接线整改里**

`comparator.js:141-150` 把 dHash 从「两图各自梯度位计数」改为逐位比较（报告「本批额外修正」）。改动本身落在同一权威实现内、未引入第二套表示，`comparator-vectors.json`（2026-11-19，早于本次改动）仍全绿，`681-comparator-production` 亦绿，故不阻断；但这是 GM-085 度量语义变更，与「接线」不是同一问题，建议后续按单一问题单独留证，不要并入接线整改的关闭理由。

**N-03（非阻断）｜整改未引入新空测试、新死判定、新第二套表示**

`rg "assert\.ok\(true\)"` → 0；`orderChanged` 为唯一重排判定；`keysOf` 单一投影；`saveClusters` 为唯一簇写面（`rg "saveClusters"` 命中 runner 2 处 + 测试 + fixture，无逐簇写残留）。三条 e2e 均可运行且单独绿。

## §5 观察项

- O-1｜`src/server/similarity/runner.js:87` 的 `pending` 二次 `planPairs` 与 `:78` 的首次 `planPairs` 各自重算同一事实；虽非第二套表示（同一函数），但在重入缺陷修掉前，这两次求值都会被并发链读到不同快照。
- O-2｜全量 `node node_modules/@playwright/test/cli.js test`（342 例）实测 `250 passed / 92 failed`，失败原因集中于 worker 进程异常退出（`worker process exited unexpectedly (code=4294967295, signal=null)`）后 `ERR_CONNECTION_REFUSED`；`tests/e2e/dashboard --workers=1` 为 `146 passed / 3 failed`，3 条同样在服务进程死亡后失败；把被点名的 spec 单独跑（`logs-modal`+`port-card-states`+`port-live`）→ `14 passed`。据此判为环境/资源导致的整轮不稳定，**非 M5 产品缺陷**，也未影响 M5 三条 spec（全量运行中同样通过）。但批次 gate 若引用全量 e2e，须先解决该不稳定，否则「全量 e2e 绿」不可复现。
- O-3｜`tests/e2e/waterfall/admission.spec.js` 的夹具走 `startWaterfallEnv()`（进程内服务），与 `playwright.config.js` 的 `webServer` 无关；因此该 spec 证明的是「夹具装配下不发相似轮请求」，不是组合根 `main.js` 的 `similarity=null` 路径。组合根路径由 `683-runner-null.test.js` 覆盖，两者不重复，但 spec 注释宜写明。
- O-4｜`artifacts/B05/m5/build/` 下留有施工期探针 `probe-ctx*.mjs`、`probe-page.mjs`、`probe-env.mjs`（12 个）与 `e2e-m5.log`；`e2e-m5.log` 记录的是整改前的 3 条失败，与当前事实相反，易被下轮误读，建议清理或改名标注为历史证据。
- O-5｜`src/web/waterfall/DpyAction.vue:36` 首次成功后把 `retryOf` 置为 `computationId`，对话框「确认」再点一次即变成重试（r1 O-14 未处理）；无失败目标时得 400 `no_failed_targets`。仍属非阻断。
- O-6｜`src/web/waterfall/similarity-session.js:28` `advanceCursor` 仍无调用方（r1 O-09 未处理）；`verify-readers` 的 TEST_ONLY 清单已含 `createSimilaritySession.flush`，但内部函数不在其扫描面内。
- O-7｜`src/web/waterfall/WaterfallPage.vue` 19871 B，距 20000 B 上限仅 129 B；下一次任何 UI 追加都会撞钩子，建议按功能边界预拆，避免事后拆分。
- O-8｜`artifacts/B05/m5/contract/index.json` 手写的 8 个 stateHolders（含不存在的 `drain.js`）仍未重生成，与代码/快照 `stateHolders=[]` 不一致（r1 O-15 未处理）；按裁定该表只作索引，不阻断。

B05M5_BUILD_REVIEW: FAIL 1
