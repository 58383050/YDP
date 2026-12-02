# CLOSING-1 r2 整改

## 红态

六份审核探针在产品改动前实跑。F-01 请求 `tags=41/52`，作品数均为 0。F-02 封面恢复后旧候选已发布，配对仍为 0。F-07 新任务排队时进页，新增相似轮并调用一次封面预热。N-01 旧页事实投影为 `validDetail=0`。N-02 同轮画师 1 成功、画师 2 失败，画师 1 的成功日期却为空。N-03 关轮时队列仍为 `running`，队列完成后相似轮依旧 `running`，人工二次唤醒才完成。

仓内六个指定文件在产品改动前实跑，合计 16 项，9 通过、7 失败。N-02 分别覆盖另一画师目录失败、另一画师页面待定。

## 逐项验证

| 指纹 | 实现与仓内复现 | 整改后探针 |
| --- | --- | --- |
| F-01 · 604/609/610/611 | `src/server/wiring/crawl-engine.js` 将绑定账户的名称传给抓取执行器，`src/server/platform/authorization.js:45` 将同一事实传给绑定补捞，`src/server/platform/works/record-fetcher.js:83` 统一选择 Y/D 目录标签。`611 identified Y/D bindings use stored artist tags on backfill and normal crawl` 走本地 Artist API、真实身份解析、SQLite 绑定和补捞、真实抓取。 | `tags=artist_a/artist_b`，数字 UID 仍为 41/52，两站各返回 1 件。 |
| F-02 · 1033/637 | `src/server/crawl/engine.js:100`、`:122` 从原回执任务传入抓取轮 ID，`src/server/waterfall/admitted-pages.js:15`按该轮取候选，再与已发布页并集。`1033 connected cover and real similarity admission recover within the original round during rescan` 在第二轮取数悬挂期间恢复封面。 | 旧轮由 `settling` 到 `closed`，旧候选由 `gate_pending` 到 `released`，SQLite 实际配对数从 0 到 1。 |
| F-07 · SUP-02 | `src/server/similarity/round-store.js:66` 复用时对照最近完成轮与已准入页身份，`src/server/similarity/runner.js:102` 在抓取关轮时重核相关的已选画师。`SUP-02 reentry skips warmup for unchanged pages across queued, running and settled startup rounds` 覆盖相同集合和真正新增的待发布页。`SUP-02 close starts a new similarity round if pages arrived after an unchanged entry` 覆盖进页后才发现新页的情况。 | 未结算且同页集时 `events=[]`、`coverCalls=0`、完成轮仍只有 id 1。 |
| N-01 · 199/138 | `src/server/platform/works/record-fetcher.js` 给实取详情标记结果，`src/server/crawl/engine.js:158`、`src/server/crawl/task-event-repository.js:51` 仅按详情事实去重计数。`199 legacy known page facts leave the historical valid detail count unknown` 同时保留旧目录成功事件与旧页事实，断言任务详情两个投影均为 `null`，另有缓存零值和联网正计数用例。 | 历史探针输出只剩旧页事件，统计层没有已知 P 详情计数；任务详情明确输出 `null`。 |
| N-02 · 74 | `src/server/crawl/artist-panel-read.js:28`、`:32` 将任务失败及页待定子查询限定在同一画师。`74 another artist's failed catalog in a shared round leaves the successful date intact` 和同组待定页用例分别覆盖两条排除条件。 | 画师 1 的成功时间为 `1700000000006`，与其成功任务时间一致。 |
| N-03 · 629 / GM-303/304 / SUP-01 | `src/server/crawl/engine.js:179` 在同一事务结清抓取任务及重扫队列，随后走原有 `afterTask` 关轮通知。`629 rescan close wakes its running similarity round after the queue settles` 在目录响应悬挂时建轮，并断言关轮时队列已是 `done`。 | 一次通知后抓取轮 `closed`、相似轮 `completed`，事件顺序为 `similarity-started`、`similarity-complete`，额外调用唤醒后事件数保持 2。 |

F-01 原探针直接把数字 UID 交给取数器，绕开了需要验证的字段传递。绿态复跑保留原探针文件，在送入 Node 前仅补读 SQLite 的 `display_name` 并传入取数选项。仓内 611 用例直接走实际绑定回调和抓取装配，验证同一字段契约。其余五份探针原样复跑。

## 技术门禁

- `node --test --test-concurrency=1` 最终复跑退出 0，2618 项，2617 通过、0 失败、1 跳过。最终日志 `D:/tmp/r275-closing1-r2-final-full.log`。首轮的 594 绑定事件断言已随字段更新，239 端口观测用例单跑和最终全仓复跑均通过。
- 定向回归 21 项全部通过，包含六个指定测试文件、SUP-01 后台完成、1053 恢复通知以及详情资格计数。F-03 的缓存零值、F-04 的重扫任务链接与 S04 导航、F-05 的单画师页接口 500 和同毫秒空目录、F-06 的 A09 均有复跑证据。F-08 仍由取数器和补捞写入各自提供唯一接口。
- 使用 Chrome 在含候选构建及候选服务端的临时目录中复跑 `199-valid-detail.spec.js`、`row-state.spec.js`、`task-page.spec.js`、`task-last-round.spec.js`，23 项通过，退出 0。日志 `D:/tmp/r275-closing1-r2-chrome-final.log`，零值与未知四张截图位于 `D:/tmp/r275-closing1-rem-r2-chrome/results-final/`，每例截图位于同一临时目录下的 `artifacts/B03/screenshots/`。
- `npm.cmd run build -- --outDir D:/tmp/r275-closing1-rem-r2-build` 退出 0，转换 747 个模块。
- `node tools/export-contract.mjs --seqs 74,199,611,629,1033,1053-1054 --out D:/tmp/r275-closing1-rem-r2-contract.json` 输出 `modules=454 seq=261/7 missing=0 state=21`。
- 需求包完整性检验 `PASS_PACKAGE_CHECKS_ONLY`。四条校验末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`、`PASS ZERO-READER keys=1856`。
- 按 r2 审核同口径检查 `src/`、`tests/` 的钩子代码扩展名，得到 `CODE_FILES=1345 CODE_COUNT=0 MAIN_BYTES=19869`。`git diff --check` 退出 0。若将冻结原件、需求材料和存量审核脚本也按后缀纳入，`git ls-files -co --exclude-standard` 另有 6 件存量超限文件，位于 `_intake/`、`sources/frozen/`、`artifacts/B05/`。

## 最高要求第 2—5 项自证

- **2 模块化**。绑定事件、取数函数、准入读面、关轮通知均沿既有依赖方向。身份模块提供账户事实，取数器决定平台请求参数，瀑布流提供指定轮的准入页集，相似模块决定复用和推进，抓取引擎负责执行结算。六条回归均可脱离 UI 运行。本轮无新增 `extends`、模块级可变持有者或产品源文件，体积见门禁。
- **3 单一权威**。目录标签选择只经过记录取数器。页对仍走同一相似执行器，详情计数仍由事件仓储聚合，队列成功状态在任务结清事务内写入并复用原关轮通知。
- **4 公开面与判定**。改动复用现有生产调用入口，复用完成轮按实际页身份，详情已知性来自本轮详情结果，画师成功日期只查相关行。零读者校验为 0。
- **5 修改空间**。候选的轮次从现有任务及回执关系传递，无需在回执中重复持久化。统计以同种详情事件表达观测，基线页事实沿用结算语义。重扫任务和队列的联合完成集中在现有执行器收尾。
