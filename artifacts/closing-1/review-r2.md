CLOSING1_AUDIT_R2_SUMMARY status=FAIL closed=5/8 fail=6 open=F-01,F-02,F-07 regressions=N-01,N-02,N-03 batch=B04 seq=199,629,1033 full_pass=2611 full_fail=0 full_skip=1 chrome_pass=24

# CLOSING-1 r2 增量复核

## 候选与范围

审核基线为本席 `artifacts/closing-1/review-r1.md`，参考执行席 `artifacts/closing-1/remediation-r1.md`。Git HEAD 为 `764d28003993ad89378434962b83891b2ab23121`。复核八项根因及本轮改动的直接消费方。

候选复算为 67 个 `src/`、`tests/` 文件（53 个跟踪改动、14 个新增）。对基线差异及非忽略新增文件，按路径排序去重，对每份文件生成 `路径 sha256`，以 LF 结尾。清单 6980 B，SHA-256 `923b8967000a741a08b1b7f266316b9f5eed523258fb88cabccf067998bbe3a1`。跟踪差异 `git diff --binary 764d280 | git hash-object --stdin` 为 `1339b7207d2e550822ef11eaccc169c2fe44b076`。新增文件纳入内容指纹，未纳入跟踪差异哈希。

已确认派单范围为 F-01 至 F-08、r1 以后改动与直接消费方，以及派单要求的运行门禁。

## 八项复核

### F-01 至 F-04

| 指纹 | 判定 | 独立证据 |
| --- | --- | --- |
| F-01 · seq 604/609/610/611 | **未闭合** | 原交付两画师回环用例通过。再接入真实绑定与 SQLite 后，Y 的 `artist_a` 被持久化为 `41`，D 的 `artist_b` 被持久化为 `52`。实际 HTTP 发出 `/post.json?tags=41` 和 `/posts.json?tags=52`，两边均得 0 件。本地站点夹具分别为 `artist_a`、`artist_b` 的作品查询提供目录。详见 F-01 复现。 |
| F-02 · seq 1033/637 | **未闭合** | 单轮本地 HTTP 500→恢复用例通过，回调自动写 1 条配对并发布。再用真实 SQLite、抓取／相似组合根交错合法重扫与封面恢复，旧轮从 `settling` 到 `closed`，待定作品从 `gate_pending` 到 `released`，却得到 `similarity_pair=0`。详见 F-02 复现。 |
| F-03 · seq 199/138 | r1 所列路径闭合 | `199 cached-only P round reports a known zero without a new work row` 复跑通过：第二轮没有新增作品行，当轮和归档均为 `0`。生产 `task-view.js:116`、`:141` 对 P 输出数值或 `null`，`TaskSourceProgress.vue:29` 与 `TaskLastRound.vue:45` 消费同一字段文案。独立 Chrome 复跑见末节。历史数据另见增量复核。 |
| F-04 · seq 629/120/121/123 | r1 所列路径闭合 | 真实队列两次执行：排队给 `{id:null,state:"queued"}`，重试运行时给数字任务 2，S04 解析为任务 2，成功后任务数组清空。`engine.js:267` 写 `rescan_execution_round`，`artist-panel-read.js:11` 从关联轮读实际任务，`shell/routes.js:42` 与 `RowStatus.vue:56` 至 `:61` 对缺失任务或报错目标给出不可用反馈。重扫结算对相似轮的联动另见增量复核。 |

### F-05 至 F-08

| 指纹 | 判定 | 独立证据 |
| --- | --- | --- |
| F-05 · seq 74 | r1 两条样本闭合 | `74 page HTTP 500 gives no successful date and same-millisecond empty catalog gives one` 使用真实 P 客户端复跑通过。只有 P 且页接口 500 时存在 `page_facts_pending`，`lastSuccessAt === null`。合法空目录在创建及完成均为 200 时得到 `lastSuccessAt === 200`。同轮其他画师失败另见增量复核。 |
| F-06 · seq 1053/1054 | **闭合** | `1053-recovery-feed.test.mjs` 复跑通过。健康库请求备份恢复前后 `quick_check=ok`，两次通知查询均无 A09。另用临时非 SQLite 数据文件执行真实 `bootstrapDatabase({config})`，经本地 HTTP 读健康与通知，实际输出 `{"mode":"recovery","status":"db_corrupt","cards":[{"code":"A09","rank":3}]}`。排序、客户端 A01 插位与 1054 重启重建用例通过，重要区顺序为 `A02 > A01 > A15 > A09`。 |
| F-07 · SUP-02 | **未闭合** | 第二抓取轮已经结算的原样本复跑通过。同页集合复用且无新事件、零额外预热；加入新页后发出 `similarity-started`，预热 2 次。生产服务允许在新抓取轮尚未结算时进入首屏。此时页集仍未变，实测另开相似轮并额外预热，之后正常完成第二个相似轮。详见 F-07 复现。 |
| F-08 · 模块职责 | **闭合** | 归属快照中 `backfill.js` 仅导出 `createBackfill`，`record-fetcher.js` 仅导出 `createRecordFetcher`，直接 import 均来自 `main.js:26`、`:27`，两模块无相互依赖。沿注入核对 `authorization.js:43` 至 `:48`、`refresh.js:86` 至 `:87` 和 `main.js:339`。移去记录获取职责时，记录枚举和 P 详情资格输出一并消失；移去补捞写入职责时，入库、页事实通知和补捞汇总一并消失。生产 import 图环数 0，混合导出 0。 |

### 未闭合根因的复现

- **F-01 · 画师身份与目录参数契约断裂（REVIEW.md §1.1／§1.2）**。`identity/input-resolve.js:203` 至 `:215` 将 Y/D Artist API 的数字 `id` 作为 `accountUid`，独立保留名字。`main.js:339` 至 `:341`、`crawl/engine.js:40`、`platform/works/record-fetcher.js:83` 把该数字直接作为作品请求的 `tags`。复现命令见下方，分别在 Y 与 D 对 `artist_a` 和 `artist_b` 走真实适配器的身份解析、绑定写库和目录查询，四个请求分别为 `/post.json?tags=41`、`/post.json?tags=52`、`/posts.json?tags=41`、`/posts.json?tags=52`，均返回 0 件。当前 611 交付测试把画师标签本身传作账号 ID，绕过此身份投影。`platform/authorization.js:45` 的绑定补捞也消费同一取数接口。
- **F-02 · 恢复候选的轮次上下文丢失（§1.1／§1.5）**。`main.js:351` 至 `:353` 经 `crawl/engine.js:116` 至 `:124` 确实重放旧回执。调用 `similarity/admission.js:30` 至 `:34` 时，`waterfall/admitted-pages.js:15` 至 `:21` 改按该画师最新抓取轮取待发布页，忽略了旧回执的任务轮。独立探针先放行作品 1 的成功部分，使作品 2 等待封面。第二轮在取数中时，实际可比页从 `[2,1]` 变成 `[1]`。封面恢复后 `requiredPages=[]`，`runNecessaryPairs` 返回成功，回执为 `[[1,true],[2,true]]`，旧轮 `closed`，作品 2 `released`，SQLite `similarity_pair` 仍为 0。相同材料在不插入第二轮时得到 1 条配对。探针用真实准入、发布门槛、相似执行器与 SQLite，封面供货为本地生成图像。
- **F-07 · 启动进行中重复开相似轮及预热（§1.1）**。`main.js:397` 至 `:429` 先监听，再异步登记并执行启动抓取轮。`waterfall/routes.js:30` 允许此时进页。`similarity/runner.js:159` 至 `:168` 在最新抓取轮 `queued` 或 `running` 时关闭跨轮复用，`round-store.js:73` 至 `:89` 搜不到旧轮便新建并预热。`SUP-02` 现行裁决见 `ledger/DECISION_LEDGER.md:49` 至 `:52`。独立探针先完成轮 1，页集只有 `{workId:1,pageKey:"p0"}`；登记轮 2、任务 `queued` 时进页，同一页未变，已产生 `events:["similarity-started"],coverCalls:1`。结算后累计 `["similarity-started","similarity-complete"]`，持久相似轮为 `[{id:1,status:"completed",related_round_id:1},{id:2,status:"completed",related_round_id:2}]`。生产预热读的是已准入页，缓存未命中时可触发取图。本次只统计真实预热接口调用，未连接外站。

从仓库根目录运行以下 PowerShell 命令可重放三份探针。F-01 原探针各站一项，同一循环加上每站第二个绑定后得到上述四项。

```powershell
foreach ($case in 'f01','f02','f07') {
  Get-Content -Raw -Encoding utf8 "D:/tmp/closing1-audit-r2-$case.mjs" | node --input-type=module -
}
```

## 增量回归与结构

### 新增联动阻断

- **N-01 · seq 138/199 历史事实被投影为已知零（§1.1／§1.2）**。`crawl/task-event-repository.js:53` 至 `:63` 将 `page_facts_known` 计入统计是否可知。基线 `764d280` 的 `crawl/engine.js` 已在 P 页数据齐全时写这条事件，基线事件只含 `workId`，无法还原该轮联网验证成功数量。以真实 SQLite、`recordPageFact`、`createCounters` 和 `createTaskView.taskDetail` 逐轮实测：联网合格 `1/1`，已知缓存 `0/0`，无 P 活动 `null/null`，只有旧版 `page_facts_known` 的历史轮 `0/0`（每组顺序为来源进度／最近一轮）。后者按 seq 138 应为未知。最小复现下方 `f03-history`，S04 消费见 `crawl/task-view.js:116`、`:141`。该回归来自此次新增计数 SQL 把旧页事实同时解释为新统计采集事实。
- **N-02 · seq 74 成功日期被其他画师串扰（§1.1）**。`crawl/artist-panel-read.js:21` 至 `:38` 的两个排除子查询按整轮匹配失败任务和待定页。独立 SQLite 探针在同一启动轮运行两个画师的真实任务：画师 1 的已确认来源空目录成功，`status:"done"`、`updatedAt:1700000000006`、事件 `["source_fetched"]`。画师 2 的目录 500，`status:"failed_retryable"`、事件 `["failure"]`。画师 1 的读取结果却为 `{"tasks":[],"lastSuccessAt":null}`。seq 74 要求画师维度的可验证成功，画师 2 的运行状态不能抹去画师 1 的成功。下方 `f05` 可复现。
- **N-03 · seq 629 联动 GM-303/304、SUP-01，重扫完成后相似轮丢失结算唤醒（§1.2／§1.5）**。本轮新增的 `crawl/engine.js:267` 执行轮关联使 `crawl/round-read-repository.js:36` 至 `:44` 在关轮时可查到正在执行的重扫项。`engine.js:273` 执行任务时，`afterTask` 经 `crawl/rounds.js:52` 发出唯一关轮唤醒。这次唤醒经 `similarity/drive.js:24`、`runner.js:126` 和 `wiring/similarity.js:50` 至 `:54` 被判重扫尚未完成。等 `engine.js:277` 将队列置 `done`，已无第二次结算通知。实际结果为 `{"duringClose":{"queue":"running","linked":true},"queue":"done","crawl":"closed","similarity":"running","events":["similarity-started"]}`。同一持久状态人工重放关轮唤醒后得到 `{"afterManualSecondWake":"completed","events":["similarity-started","similarity-complete"]}`。探针用真实 SQLite 和组合根，取数成功且页集为空，无页对完成事件可旁路唤醒。可由运行期间进页、随后重扫完成触发。下方 `rescan-wake` 可复现。

```powershell
foreach ($case in 'f03-history','f05','rescan-wake') {
  Get-Content -Raw -Encoding utf8 "D:/tmp/closing1-audit-r2-$case.mjs" | node --input-type=module -
}
```

### 消费与结构

- S04 的当前进度与最近一轮详情使用同一标签函数，主来源和低频来源展开都走该字段枚举。现有任务切换、历史展开、时间线合并与数字深链经同一候选构建复跑。侧栏的直接消费者 `ArtistRow.vue:40` 传入任务投影，`:117` 消费日期。队列 ID 用于行内键，只有真实任务 ID 用于 S04 路由。日期与通知联动缺陷见上。
- 核对 `similarity/admission.js`、`runner.js`、`round-store.js`、`crawl/engine.js`、`task-event-repository.js`、`artist-panel-read.js` 及其装配和读取面。相似配对执行、发布门槛仍由单个入口承载。问题集中在页集和轮次身份的传递、恢复的就绪时序以及统计来源，详见各指纹。
- 归属快照 454 个模块，import 图环数 0，21 个 `@state-holder` 的路径与登记描述与 r1 相同。核对差异和新增文件的声明，新增 `extends=0`。配对串行尾 Promise 位于 `crawl/engine.js:93` 的引擎实例闭包，唯一写者 `:94` 至 `:97`。封面生成连接仍由 `cover/similarity-provider.js:1` 的已有登记承载。未发现本轮新增未登记的模块级可变状态。
- 代码体积覆盖 `src/`、`tests/` 中钩子规定的扩展名，`CODE_FILES=1345 CODE_COUNT=0 MAIN_BYTES=19967`。两个 JSON 数据表以及 r1 W-01 所列历史产物沿用派单口径。

## 独立复跑

| 命令或用例 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0。2612 项，2611 通过，0 失败，1 跳过（监听候选端口全占用）。耗时 467664.5937 ms。日志 `D:/tmp/r275-review-r2-full-recheck.log`。 |
| `node --test --test-concurrency=1 --test-reporter=spec` 加下列定向文件 | 退出 0，16 通过，0 失败，0 跳过。覆盖 r1 原样本及复核所需的回归用例。 |
| Chrome `199-valid-detail.spec.js`、`task-page.spec.js`、`task-last-round.spec.js` | 退出 0，15 通过。Playwright 使用候选构建、临时库和真实本地 `main.js`，原用例按自身夹具拦截 S04 接口。初启镜像补齐共享源码后通过。跑完浏览器用例后，Windows 的 Playwright 清理阶段等待本地服务退出，经该临时实例 `POST /api/exit` 优雅结束，`.last-run.json` 为 `passed`。 |
| Chrome `row-state.spec.js` 与临时探针 | 退出 0，9 通过。原 8 个用例与额外无任务 ID 的排队点击用例在同一候选构建上通过。排队按钮显示「任务详情暂不可用」，hash 保持原值。任务执行关联另走 SQLite 集成用例。 |
| `npm.cmd run build -- --outDir D:/tmp/r275-closing1-audit-r2-build` | 退出 0，`747 modules transformed`，`built in 23.45s`。保留 Sass 弃用和分包大小提示。日志 `D:/tmp/r275-review-r2-build-recheck.log`。 |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B04` | 退出 0，`PASS BATCH-TABLE B04`。 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=1856`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`，102 个文件、536 条 G，已对照 ZIP。 |
| `node tools/export-contract.mjs --seqs 74,199,611,629,1033,1053-1054 --out D:/tmp/r275-review-r2-contract-recheck.json` | `modules=454 seq=261/7 missing=0 state=21`，SHA-256 `2c5ac6f984ee8bbe3c322985a4bc6fd63bec4acdef4e9fc3ed69563a1db8f66e`。SUP-02 按命名用例和生产调用边核查。 |
| 钩子扩展名筛查与 `git diff --check 764d280` | `CODE_FILES=1345 CODE_COUNT=0 MAIN_BYTES=19967`；空白检查退出 0。 |

定向复跑文件如下。

```powershell
node --test --test-concurrency=1 --test-reporter=spec `
  tests/integration/crawl/611-normal-visit-tags.test.mjs `
  tests/integration/crawl/1033-connected-pairs.test.mjs `
  tests/integration/crawl/199-valid-detail.test.mjs `
  tests/integration/crawl/629-panel-crawl-facts.test.mjs `
  tests/integration/crawl/74-last-success.test.mjs `
  tests/integration/notifications/1053-recovery-feed.test.mjs `
  tests/integration/similarity/sup-02-reselection-completed.test.mjs `
  tests/unit/crawl/199-valid-detail-facts.test.mjs `
  tests/unit/notifications/1053-live-recovery-order.test.mjs `
  tests/unit/web/1053-similarity-important-order.test.js `
  tests/integration/notifications/1054-rebuild-after-restart.test.js
```

Chrome 复跑从 `D:/tmp/r275-review-r2-chrome-e5cd3c60933049d1a6132373784faeec/` 启动，临时配置沿用本仓 Chrome 通道，固定 1 个 worker。S04 四张零值和未知截图在 `results/`，侧栏无目标截图在 `row-results/`，各用例结尾截图在该临时目录的 `artifacts/B03/screenshots/`。候选跟踪差异与 67 文件内容指纹在复跑后重算一致，暂存区为空。报告为本轮仓内唯一写入交付物。

CLOSING1_AUDIT_R2: FAIL
