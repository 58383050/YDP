FINAL: 3/3 已改

# B04 · M1 整改 r5（关闭二审 r2 的 3 条阻断：BSR1-E03 残留、BSR1-E04 残留、BSR2-N01）

## 0. 改动范围声明

代码改动 4 件：`src/server/crawl/engine.js`（8604 B）、`scheduler.js`（4169 B）、`repository.js`（10551 B）、`gates.js`（4678 B）；测试 3 件：`tests/unit/crawl/engine.test.js`（15939 B，改 1 用例＋新增 2 用例）、`tests/unit/crawl/scheduler.test.js`（6015 B，改 1 用例适配）、`tests/integration/crawl/gates-flow.test.js`（11152 B，新增 1 用例）。全部 ≤20000 B；`main.js` 本轮零改动。证据 `artifacts/B04/evidence/m1-node.txt` 整份重跑覆盖（166378 B）。

## §1 逐阻断改法表

| 阻断 | 事实（二审 r2 实测） | 改法落点 `文件:行`（当前实际行） | 验收用例名 | 实测输出 |
|---|---|---|---|---|
| **BSR1-E03** | ① `engine.js:57` `if (pairs.findRecord(ref)) return;` 短路：记录存在但相似度未成功时不重试；② 跳过判定用跨轮回执（`hasSuccessfulPairReceipt`）、发布输入用本轮（`listPairReceipts(roundId)`），跨轮成功无法兑现旧轮残留 | **唯一表示统一**：跳过与发布同口径＝`crawl_task_event kind='pair'` 最新一条 `similarityOk`（跨轮）。`engine.js:34—40`（revisited 仅按 `repository.hasSuccessfulPairReceipt`（:146）跳过）；**`findRecord` 短路整行删除**（原 :57——记录命中≠已成功，B05/B06 注入面语义不可预支；`pairs` 注入面收敛为 cover/similarity）；`repository.js:132` `listLatestPairReceipts()`（跨轮最新，取代 `listPairReceipts`）；`gates.js:30—47` `applySimilarity` 发布输入改 `listLatestPairReceipts()`（:34）；`engine.js:110—115` `afterTask` 对**全部 settling 轮**统一执行发布判定＋空闲关闭（经 `repository.js:76` `listRoundsByStatus('settling')`），他轮重试成功在本轮发布判定中兑现残留，不只跳过不兑现 | ① `637/GM-325 配对记录存在但相似度失败的内容未变作品仍必须重试：记录命中不构成跳过、成功后落回执入流`（unit）；② `637/GM-325 跨轮回执同口径：R2 同作品重试成功兑现 R1 失败残留入流（复用判定与发布输入同为跨轮最新回执）`（integration）；③ 已成功不重算＝既有 `637/GM-325 相似度失败的内容未变作品必须自动重试…（D019-2）` 第三段＋`1033 旧作品已完成配对可复用…` | ① `simCalls 2`、`releaseSet 1` ✔；② `releaseSet(R1)=1`、`releaseSet(R2)=1`、R1/R2 均 `closed` ✔；③ 第三次运行 `simCalls` 不增 ✔。用例名行原文见证据文件 §3 |
| **BSR1-E04** | `runTasks` 只在 queued 取空时才恢复 yielding：A（档2）让位→H（档1）→C（档3）仍 queued 时，H 完成后先取 C，A 滞后 | `scheduler.js:43—53` `claimNext` 候选集合改为 **queued＋yielding**（档位升序、同档 id 序——`listTasksByStatus` 已按 id 序迭代，同档首见即最小 id）；**`resumeYielded` 删除**（无调用方公开面按第 4 项回收，不为保留旧 API 加兼容）；`engine.js:122—127` `runTasks` 回归单循环认领（无「两次认领」补丁写法）；`atBoundary`（:56—63）让位语义不变 | `SUP-05/D019-3 高档结束后立即接续让位任务：档3仍在排队时档2让位任务先于档3接续，非零游标续跑不重算`（unit，一次 `runTasks()` 调用） | `paired = ['cover:10','sim:10','cover:90','sim:90','cover:11','sim:11','cover:12','sim:12','cover:30','sim:30']`（A 首作品→H→A 剩余先于 C→C）、`fetched=['u2','u1','u2','u3']`、A/C 均 `done`、A `tier=2`、游标落 `{account:0,record:3}` ✔。既有 scheduler 用例同步改写（`SUP-05 D019-3 插队：高档结束后让位任务参与优先级选择被立即接续`） |
| **BSR2-N01** | repository 插入查询后报告锚点失准（`REPO:172/187/196`、`routes.js:18` 作提交链、MJ 括注行号） | 全部按**当前实际行**更正（逐条 `grep -n` 复核，原文见证据文件 §4）：`enqueueRescan`→REPO:190、`claimNextRescan`→REPO:205、`promoteFailedRescan`→REPO:214；625 提交链＝routes.js:23（:18 为资格检查）→queue.js:12→repository.js:190；616/628 的 MJ 括注**去掉行号**只留符号（`crawlScheduler.recover()`／`crawlQueue.recover()` 各 1 命中）；§2 受影响行的 E/S/G 锚点随本轮代码移动同步更新（615/616/620/621/622/623/624/626/627/628/630/631/632/633/634/635/636/637/638/639/1033/1038） | —（锚点复核即验收） | `grep -n "MJ:[0-9]\|main\.js:[0-9]" m1-report.md` → 0 命中；`REPO:172/187/196`、`Q:11/17`、`G:29—48/62—66`、`E:34—70/43—46` 等旧锚 0 残留（逐条 grep 见本报告 §1 与证据文件 §4） |

## §2 E03/E04 反例—正例对照（旧控制流为何放过反例）

**E03①（记录非空但相似度失败）**：旧控制流 `engine.js:57` 在尺寸前置之后、配对之前以 `pairs.findRecord(ref)` 命中即返回——配对记录存在被当作「已完成」，而「已完成」的唯一合法表示应是最新回执 `similarityOk`。反例：首次相似度回执 `ok:false` 后，即使再建任务，`findRecord` 命中使 `similarity` 永不再被调用 → 违反 GM-325。旧用例 `engine.test.js:141` 把 `findRecord` 固定 stub 为 `null`，恰好绕开该分支。正例（新控制流）：删除 `findRecord` 短路后，记录存在与否不参与跳过判定，最新回执失败 → revisited 不跳过 → 重试进配对 → 成功回执 → 入流（实测 `simCalls 2`、`releaseSet 1`）。`pairs.findRecord` 注入面随之收敛：B05/B06 的配对记录缓存不再被 engine 消费（成功复用唯一判据＝回执），1033 复用用例改为「已有成功回执 → 跳过重算」口径（第二次运行 cover 计数不增，D019-2 保留）。

**E03②（跨轮口径不一致）**：旧控制流跳过判定读任意轮最新回执、发布判定（`listPairReceipts(roundId)`）只读本轮回执——R1 残留的发布判定永远看不到 R2 的成功。且 R1 的 `applySimilarity` 只在 R1 自己的任务收尾时执行一次，此后无触发。新控制流：两处同用 `listLatestPairReceipts()`（跨轮最新）；`afterTask` 对全部 settling 轮统一执行发布判定＋空闲关闭——R2 任务收尾时 R1（settling、pending）按跨轮最新成功回执入流并关闭（实测 `releaseSet(R1)=1`、R1 `closed`）。无新增表/列/写路径：`listLatestPairReceipts` 与 `listRoundsByStatus` 均为只读查询，唯一回执表示不变。

**E04（档3先于档2）**：旧控制流 `runTasks` 先耗尽 queued 才 `resumeYielded()`——H 完成后 `claimNext()` 候选只有 queued（A 在 yielding 不参选）→ 取到 C（档3），C 完成后才恢复 A。既违反「高档结束后立即接续」，又让档3先于档2运行。新控制流：`claimNext` 候选集合含 yielding，按档位升序、同档 id 序选择——H 完成后下一次认领直接取 A（yielding 档2 优于 C 档3），A 按持久化游标（非零：已完成 1 张）续跑完成后才轮到 C。`resumeYielded` 变为无调用方 → 删除（第 4 项），既有 scheduler 用例改写为直接断言「高档结束后下一次 claimNext 取到让位任务」，未为旧 API 加兼容。

## §3 gate 原文（全部实跑）

- 裸 `node --test`：**tests 698 / pass 697 / fail 0 / cancelled 0 / skipped 1 / duration 10165ms**（机器原文证据文件 §1a）。
- 子集 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`：**tests 607 / pass 606 / fail 0 / skipped 1 / duration 8989ms**（§1b）。
- playwright：**83 passed (36.9s)**（§1c；本会话 shell PATH 为 POSIX 形态致 cmd 子进程找不到 node——`npx.cmd` 与 `cmd //c set PATH=...` 均失败，改经 node 编排以 `path.win32` 构造的 Windows PATH 实跑，命令等价，未改任何产品文件）。
- 体积：`find src tests -type f -size +20000c` → **count=0**（§2）。
- `verify-readers` → **PASS ZERO-READER keys=635**（键数不变：＋`listLatestPairReceipts`/`listRoundsByStatus`、－`listPairReceipts`/`resumeYielded`——新 key 集合而非新孤儿，§5）；`verify-batch-table B04` → **PASS BATCH-TABLE B04**；`verify-batch-plan` → **PASS V1–V7**；`verify-schedule` → **PASS SCHEDULE（55 项 / 1120 条 / 后发 19）**（§5）。
- `核查R275.py` → **PASS_PACKAGE_CHECKS_ONLY**（§6）。
- 改过 src 文件逐一 `node --check`：engine/scheduler/repository/gates 全过（本轮另验证语法在测试运行前执行）。
- `git status --porcelain -uall -- src/ tests/`：22 行（19 新增＋3 改动 crawl 相关既有文件，本轮无新增文件）。

## §4 五项逐条表态

1. **功能完整**：E03 三断言（①记录非空不短路重试、②跨轮成功兑现旧轮残留入流并关闭、③已成功不重算）与 E04 两断言（①档2让位任务先于档3接续且同调用内 done、②非零游标续跑不重抓不重配对）全部实跑通过（用例名行原文见证据文件 §3）；30 行判定三态复核不变（E03/E04 新交付段仍在 `createEngine`/`createGates` 内、无生产调用链，L218/L247 结论不变——已实现 3／未实现 26／待依赖 1），未为少改而把新交付段记已实现；报告 §2 锚点全部与当前 `文件:行` 逐条相符。
2. **模块化**：依赖单向不变（gates/engine→repository→db；gates 不改 admission 文件）；engine 仍零直接网络原语（出网守卫用例通过）；新查询均在 repository 既有职责内（只读），发布兑现循环在 engine 既有 afterTask 职责内；单文件最大 repository.js 10551 B ≤20000 B。
3. **禁止补丁套补丁**：回执唯一表示＝最新一条 pair 回执（跨轮），engine 复用与 gates 发布同消费，未建第二套回执/状态表示；未新增表/列/写路径（两个新查询均只读）；`resumeYielded` 删除而非保留兼容；同一规则（跳过/发布/复用）一个权威实现。
4. **禁止给不存在的东西加判定**：新增导出各有消费方（`listLatestPairReceipts`→gates.applySimilarity、`listRoundsByStatus`→engine.afterTask、`hasSuccessfulPairReceipt`→engine 复用判定）；`findRecord` 短路删除——其「命中＝已成功」语义是无法预支的 B05/B06 假设，属给不存在的东西加判定，已回收（`pairs` 注入面收敛为 cover/similarity，已在 §5-2 与 m1-report.md §5-2 登记请主控裁定）；`resumeYielded` 无调用方即删；afterTask 的 settling 轮循环不新增任何校验分支（applySimilarity 幂等，仅消费既有判定）。
5. **必须留下良好的修改空间**：回执从两处口径（跨轮跳过/本轮发布）收敛为单处表示单处消费；E04 把接续语义收回 `claimNext` 单点（候选集合一处定义），删除 `resumeYielded` 中转层，后续改动只需动一处；报告锚点随代码同步更新（本轮修正了 r4 遗留的行号失准，N01 根因＝报告锚点未随代码移动更新，整改方式是建立「改码后逐条 grep -n 复核」步骤而非放弃行号锚）。

## §5 未做/存疑

1. **`pairs.findRecord` 注入面收敛请主控裁定**：方案 §5/§3.3 登记 engine 消费 `findRecord`（配对记录复用）；整改 r5/E03 按二审「不能默认有记录＝已成功」将其从跳过路径移除，`pairs` 注入面收敛为 cover/similarity，复用语义由回执承载。若审核认定方案接口面必须保留 `findRecord` 消费点，需在 B05/B06 交付时以「findRecord 命中且最新回执成功」双条件恢复——本 M 未自行改方案。已同步登记 `m1-report.md` §2 1033 行与 §5-2。
2. **playwright 执行方式**：本会话 shell 的 PATH 为 POSIX 形态（`/c/...`），`npx.cmd` 及其 webServer 子进程找不到 node；以 node 编排＋`path.win32` 构造 Windows PATH 实跑通过（83 passed），命令原文见证据文件 §1c。属会话环境问题，非代码问题。
3. 判定三态未变的原因已在 §4-1 与 m1-report.md §4-1 写明（新交付段仍无生产调用链）；若二审认定某新交付段改变了某行的义务段切分，请指出行号，按 L218/L247 重算。
4. 测试套件 1 个 skipped 为既有用例（非本批文件）。

FINAL: 3/3 已改
