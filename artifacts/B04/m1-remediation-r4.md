# B04 · M1 整改 r4 — 关闭二审 r1 五条阻断（E01—E05）＋2 项精度

二审报告：`artifacts/B04/m1-second-review-r1.md`（FINAL: FAIL/5）。本轮实跑全部 gate（二审因沙箱未实跑，本报告 §3 提供机器原文供主控复核其结论是否被消解）。

FINAL: 5/5 已改

## §1 逐阻断改法表

| 阻断 | 事实 | 改法落点（文件:行） | 验收断言名／验证 | 实测输出 |
|---|---|---|---|---|
| **E01** | `m1-report.md:45` 曾自设豁免口径（把部分行判为「义务段免于生产链检验」），致 `createEngine`/`createGates`/`routeDiscovery` 等无生产调用方的正向行为记「已实现」 | `m1-report.md` §2 判定口径整段重写（该豁免整段删除，改为「凡义务段含任一段无生产调用链 → 整行未实现（欠账）」规则）＋30 行判定列逐行重判（对照表见 §2）＋§4-1 计数（21/8/1→**3/26/1**）＋§5 欠账清单重写 | 豁免措辞 0 命中：对 `m1-report.md` 全文 grep 旧豁免措辞两个词面均 0 命中（exit 1）；计数与 §2 逐行一致（已实现 3＝614/617/619，未实现 26，待依赖 1＝625） | `grep` exit 1；§2 30 行判值与 §4-1 一致 |
| **E02** | `scope.js:14` 导出 `isManaged` 仅测试调用；`main.js:240` 用闭包 `repo.getFetchScope(artistId) != null` 重复实现同一规则 | `main.js:39` import 增 `isManaged`；`main.js:240` 改为 `isManaged: (artistId) => isManaged(repo.getFetchScope(artistId))`；`scope.js:11—12` 注释按实际调用方更新（组合根消费注入路由，现为真） | `grep -n "getFetchScope(artistId) != null" src/server/ -r` → **0 命中**；`grep -rn "isManaged(" src/server/` → 定义 1（scope.js:14）＋生产装配 1（main.js:240）＋路由消费注入参数 1（routes.js:18，同一实现的调用点）；行为不变：`rescan-queue.test.js` 625 用例（含 400 分支）pass | 0 命中（exit 1）；3 处命中如上；625 用例 pass（见 §3 子集 603 pass/0 fail） |
| **E03** | `engine.js:36` revisited 在配对检查前整条跳过 → 首次相似度失败的作品永远无法重试（违反 GM-325） | `engine.js:34—42`：revisited 语义改为「只跳过已有成功相似度回执（任意轮，最新一条判定）的记录；失败/缺失回执照常进候选/配对并落新回执」；`repository.js` 新增只读查询 `hasSuccessfulPairReceipt({source,sourcePid})`（json_extract 取最新 pair 事件，无写路径）；复用既有 `pairs.findRecord`（已成功配对跨轮复用闸）与 `gates.listPairReceipts`（最新回执即门槛输入），未新增表/列/公开写面 | 新用例 `637/GM-325 相似度失败的内容未变作品必须自动重试：revisited 仍进配对、成功后落回执入流；已成功配对不重算（D019-2）`（`tests/unit/crawl/engine.test.js`）：①内容完全不变、首次 `ok:false` → 第二轮 `pairs.similarity` 被调用 **2 次**、成功后入流（`releaseSet` 1）；②反例：已成功配对再处理 `similarity` **不再被调用**（保持 2） | 用例 pass（crawl 域 53/53）；`verify-readers` PASS keys=635（新导出有消费方） |
| **E04** | `engine.js:113—124` `runTasks` 先取空 queued 才 `resumeYielded()`，若无 failed_retryable 则刚回队的让位任务停在 queued 等下一次外部调用 | `engine.js:113—126`：`resumeYielded()` 移入既有 `for(;;)` 循环——`claimNext()` 取空时归队 yielding 并立即再认领，同一调用内接续（未新增对外方法、未加触发器，scheduler 未改） | 新用例 `SUP-05/D019-3 一次 runTasks 内完成插队与接续：低档在作品边界让位 → 高档执行完 → 同一调用内低档按持久化进度续跑至 done`（`tests/unit/crawl/engine.test.js`）：断言让位任务调用返回时 `done`（非 queued/yielding）、高档 `done`、`paired=['90','10','11','12']`（不重配对）、进度游标 `{account:0,record:3}` | 用例 pass（crawl 域 53/53） |
| **E05** | 报告 `:49`/`:51` 的 `crawlStartup.register()` 字面在 main.js 各命中 2 行（三元两分支）；`:51` 声称「方法体」实指调用位 | `m1-report.md:43` 口径改「该文件内 `grep -c` = 1」；`:49`（614）主锚改授权分支全字面 `qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound()).then(() => crawlStartup.register())`＋无授权分支 `Promise.resolve(startupRefresh.startRound()).then(() => crawlStartup.register())`（分别标注）；`:51`（616）主锚改 `register() {` 方法体，括注 `crawlScheduler.recover()`（:220）／`crawlQueue.recover()`（:221）各 1 命中 | 三条 `grep -c` = 1：`qualifyPixivPorts(auth.accountUid).then(`→1；`register() {`→1；`createCrawlRoutes({ queue: crawlQueue`→1（main.js 实测，证据文件 §4） | 全部 = 1（见 §3） |
| **P1** | 报告称「unit 33＋integration 18」，二审实测 `^test\(` 为 31＋20 | `m1-report.md` §3 按实测更正并给出计数命令；新增 E03/E04 两用例后复测 | `grep -c "^test(" tests/unit/crawl/*.test.js tests/integration/crawl/*.test.js` | **unit 33（engine 8＋gates 9＋queue 7＋scheduler 5＋scope 4）＋ integration 20（3＋6＋6＋5）＝53** |
| **P2** | 报告 `:75` 称 1032 证据「真实池＋夹具源」不准确（用例用 `stubPool()`） | §2 1032 行改如实表述：「验证以注入替身承载请求 tier 参数传递，不证明真实池仲裁在本用例运行」（该行同时按 E01 改判未实现） | §2 1032 行判值 | 已改（§2） |

## §2 E01 的 30 行旧值→新值对照表

| seq | 旧值（整改 r3 后） | 新值（整改 r4/E01） | 改判理由（缺什么半区＋去向） |
|---:|---|---|---|
| 614 | 已实现 | **已实现**（不变） | 启动链生产接线，义务段全部有生产链 |
| 615 | 已实现 | **未实现（欠账）** | 隔离/重试在 engine 执行链，无生产调用链；去向＝组合根接线（B05/B06） |
| 616 | 已实现 | **未实现（欠账）** | 回队半区已接线（register 方法体 :220/:221）；恢复后执行 drain 无触发；去向＝组合根接线 |
| 617 | 已实现 | **已实现**（不变） | decideFetchMode 启动登记生产链 |
| 618 | 未实现 | **未实现**（不变） | UI 主落点 @M4 |
| 619 | 已实现 | **已实现**（不变） | ensureTask 启动登记生产链 |
| 620 | 已实现 | **未实现（欠账）** | 门槛判定在 createGates 内无生产调用方；去向＝组合根接线 |
| 621 | 已实现 | **未实现（欠账）** | 进度持久化/续跑在 engine 执行链；去向＝组合根接线 |
| 622 | 未实现 | **未实现**（不变） | 引擎半区无调用方＋UI @M4 |
| 623 | 已实现 | **未实现（欠账）** | routeDiscovery 无生产调用方（§14.1 接缝随 M3）；去向＝M3 接缝 |
| 624 | 已实现 | **未实现（欠账）** | 「限已管理画师」段 E02 后有生产链；「revisited 补缺漏执行」段无生产链；L247 整行未实现；去向＝组合根接线 |
| 625 | 待依赖 @M4 | **待依赖 @M4**（不变） | 服务半区生产链成立（E02 后判定面单一实现）；UI @M4 |
| 626 | 未实现 | **未实现**（不变） | 缺增量完成后 kick 半区；去向＝组合根接线 |
| 627 | 已实现 | **未实现（欠账）** | 负向半区（甲）成立；claim 防重执行段无生产链；L247 整行；去向＝组合根接线 |
| 628 | 已实现 | **未实现（欠账）** | recover 回队半区已接线（:221）；「恢复排队执行」段无生产链；L247 整行；去向＝组合根接线 |
| 629 | 未实现 | **未实现**（不变） | 零交付，UI @M4 |
| 630 | 未实现 | **未实现**（不变） | done 结算半区无调用方＋LJ @M2 |
| 631 | 已实现 | **未实现（欠账）** | FIFO 认领在 engine 重扫执行链；去向＝组合根接线 |
| 632 | 未实现 | **未实现**（不变） | 缺持续重试触发源；去向＝组合根接线 |
| 633 | 已实现 | **未实现（欠账）** | 队列唯一结构成立；共用 FIFO 执行段无生产链；L247 整行；去向＝组合根接线 |
| 634 | 已实现 | **未实现（欠账）** | 合并半区有生产链（route→queue.submit→repository）；执行承载段无生产链；L247 整行；去向＝组合根接线 |
| 635 | 未实现 | **未实现**（不变） | 门槛半区无调用方＋执行本体 747—749 @B06 |
| 636 | 已实现 | **未实现（欠账）** | 统一入流判定在 createGates 内无生产调用方；去向＝组合根接线 |
| 637 | 已实现 | **未实现（欠账）** | GM-325 重试语义已交付（E03 实测）；发布判定在 createGates 内无生产调用方；L247 整行；去向＝组合根接线 |
| 638 | 已实现 | **未实现（欠账）** | 分派判定无生产调用方（M3 接缝）＋开轮动作由调用方执行；去向＝M3＋组合根 |
| 639 | 已实现 | **未实现（欠账）** | 并入分派＋执行均无生产调用方；去向＝组合根接线 |
| 1032 | 已实现 | **未实现（欠账）** | 注入替身验证 tier 参数传递（不证明真实池仲裁，P2）；取数链无生产调用链；去向＝组合根接线 |
| 1033 | 未实现 | **未实现**（不变，补 E01 理由） | (a) 在 createEngine 内无调用方＋(b) 缺 B05/B06 本体＋pairs 注入（§10.4 L707） |
| 1038 | 已实现 | **未实现（欠账）** | 前置判定在 engine 执行链；去向＝组合根接线 |
| 1067 | 已实现 | **未实现（欠账）** | 四行为观察有测试证据，但经 engine/gates 执行链无生产调用方；去向＝组合根接线 |

计数：旧 **21 已实现 / 8 未实现 / 1 待依赖** → 新 **3 已实现（614/617/619）/ 26 未实现（欠账）/ 1 待依赖（625）**。与二审方向逐行一致，无偏离；624 按派单示例复核（E02 修好「限已管理画师」段后执行段仍缺 → 整行未实现）。

## §3 gate 原文（全部实跑，全文机器原文 `artifacts/B04/evidence/m1-node.txt` 164604 B，整改 r4 整份重跑覆盖）

```
== 裸 node --test ==
ℹ tests 695 / ℹ pass 694 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 1 / ℹ duration_ms 10503.2145
== unit+integration 子集 ==
ℹ tests 604 / ℹ pass 603 / ℹ fail 0 / ℹ skipped 1 / ℹ duration_ms 9226.6447
== npx.cmd playwright test --reporter=line ==
  83 passed (37.1s)
== find src tests -type f -size +20000c ==
count=0
== node tools/verify-batch-plan.mjs ==
PASS V1–V7
== node tools/verify-schedule.mjs ==
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
== node tools/verify-batch-table.mjs B04 ==
PASS BATCH-TABLE B04
== node tools/verify-readers.mjs ==
PASS ZERO-READER keys=635
== git status --porcelain -uall -- src/ tests/ ==（22 行；tracked 改 3 件＝main.js、db.test.js、egress-whitelist.test.js，
   未跟踪 19 件＝crawl 域 8＋010＋crawl 测试 10；与整改 r3 后集合一致，本轮新增改动仅在其中既有文件内）
== E02 grep ==
getFetchScope(artistId) != null → 0 命中（exit 1）
isManaged( → routes.js:18 / scope.js:14（定义）/ main.js:240（生产装配）
== E05 锚点 grep -c ==
qualifyPixivPorts(auth.accountUid).then( → 1
register() { → 1
createCrawlRoutes({ queue: crawlQueue → 1
crawlScheduler.recover() → :220；crawlQueue.recover() → :221（各 1 命中）
== node --check（本轮改动的每个 src 文件）==
engine.js / repository.js / main.js / scope.js → 全部通过
== P1 计数 ==
unit 33（engine 8＋gates 9＋queue 7＋scheduler 5＋scope 4）＋ integration 20（3＋6＋6＋5）＝53
```

代码改动文件字节数（≤20000 B 逐一复核）：`engine.js` 7717→8215、`repository.js` 9606→10260、`main.js` 15497→15511、`scope.js` 917→1029、`engine.test.js` 7516→11612。`m1-report.md` 21760→25041 B。断言零删除、零弱化；既有用例全部通过（无因语义变更需删改的断言——E03 语义下 `1033 复用` 与 `639 只补缺漏` 用例凭「已有成功回执即跳过」路径自然通过）。

## §4 五项逐条表态

1. **功能完整**：30 行判定按 BATCH_PLAN §6.1 生产链判据逐行重判（3/26/1，与 §2 逐行一致）；E03/E04 两条验收用例实跑通过补齐「失败可重试」「让位即接续」的执行语义证据；gate 全绿（603 pass/0 fail＋e2e 83 passed＋四校验器 PASS）；未实现行逐条有去向（欠账清单），G 行终态随第二段统一执行。
2. **模块化**：E03 只新增 repository 只读查询（无新表/列/写路径），E04 改动落在 engine 既有 `runTasks` 循环内（未新增对外方法、未加触发器）；依赖方向不变 `routes → crawl/* → repository → db`；全部文件 ≤20000 B（最大 repository.js 10260 B），size count=0。
3. **禁止补丁套补丁**：E02 消除「已管理」判定双实现（生产改消费 scope.isManaged 单一权威，删除 main.js 重复闭包）；E03 复用既有 `findRecord`/`listPairReceipts` 判定面，未建第二套重试机制；E04 未建外部触发器/轮询补丁，落回 drain 既有职责。
4. **禁止给不存在的东西加判定**：新增导出仅 `hasSuccessfulPairReceipt`（verify-readers PASS keys=635，消费方＝engine revisited 重试判定）；未为缺席被调方造 stub/开关/回退；`createEngine`/`createGates` 生产接线缺位维持为 §5-1 登记的功能欠账，不以第 4 项覆盖。
5. **必须留下良好的修改空间**：E02 后「已管理」事实单处表示（scope.isManaged）；pair 回执仍单处存储（crawl_task_event kind='pair'），E03 重试不新增存储表示；E04 未扩 scheduler 对外面；报告锚点全部符号字面（grep -c=1），后续 main.js 注释增删不再联动改报告；本轮改动文件 5 个，均在既有职责内就地修改。

## §5 未做/存疑

1. 二审未能实跑 gate（沙箱 MUTABILITY_UNPROVEN）——本轮 §3 已实跑全绿；若二审对某判值结论依赖其源码实读之外的运行观察，请主控以本轮机器原文复核。
2. E02 验收「`grep -rn "isManaged(" src/server/` → 定义 1＋生产装配 1」实测为 3 处命中：第三处是 `routes.js:18` 对注入参数的调用（同一单一实现的消费点，非第二实现）；如主控要求字面仅 2 处，需改 routes 的参数名——属代码改动，本轮未自行取舍。
3. E03 的 `hasSuccessfulPairReceipt` 采用「任意轮最新回执」口径（跨轮成功即不重算）；同轮失败→他轮成功→同轮再失败的场景由「最新一条」判定，与 `listPairReceipts` 同口径，无第二套判定。
4. 其余无。
