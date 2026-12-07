# CLOSING-29 独立二审 r10

B02 / seq 1098。基线为 `artifacts/closing-29/review-r9.md`，复核范围为 seq 92／821 的账目锚点、直接消费方及全仓门禁。

## 候选与 r9 差异

HEAD 为 `256f6a5eeab1879c566c39f10041622962b3c806`，暂存区 0 项。沿用 r9 清单范围和算法，按 UTF-8 路径排序，散列路径、NUL 和文件 SHA-256 原始摘要。开审实测 `FILES=146 SHA256=d57f82065304d0b9ddcd3f2b2cac24e069d3c646493cd535dd9e19f57ed48398 INDEX_COUNT=0`。

用 `rem-r10.err.log:1627–1643,1705–1706` 的对应差异在内存中还原 B02 fill 四行及 G 工作副本一行，按还原的 fill 在内存再生 B02 批次表，得到 `67af96ed7c2dd180762eb7b709be51f2ee9239ca1c75e55ce178307a6c0d8256`，与 r9 指纹逐字一致。r10 差异为 `fill.json:74,76,404,406`、`rule-table.md:21,64` 和 G 工作副本 `:93`。生产代码、测试和其他候选文件与 r9 字节一致。

## 账目与可运行证据

原件为 `G_CURRENT_EFFECTIVE_CLEAN.json:597–600`（G-CAND-98）和 `GM_F14.json:1`（GM-196）。本轮复核 429 冷却、全口冷却后继续持有原口约束并保留重试任务的义务段。

| seq | 账目同步 | 当前实现与可运行证据 |
| --- | --- | --- |
| 92 / G-CAND-98 | `artifacts/B02/fill.json:74,76`、`artifacts/B02/rule-table.md:21`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv:93` | `src/server/download/transfer.js:99–150` 覆盖原图入池、全口冷却时的原口交接（113–121）及 429 结算和回传（137–143）。`src/server/cover/fetcher.js:33–78` 覆盖封面入池、全口冷却时的原口交接（49–59）及 429 结算和回传（69–78）。四类消费方证据在 `tests/integration/platform/92-eight-ports-consumers.test.mjs:14`。 |
| 821 / GM-196 | `artifacts/B02/fill.json:404,406`、`artifacts/B02/rule-table.md:64` | `src/server/platform/port-pool.js:112–121,193–207` 统一结算和更新冷却截止值。下载 `transfer.js:91–92,137–143` 保留响应头并传回期限和原口。封面 `fetcher.js:110–113,148–151,158` 保留响应头，`:69–78,218–219` 覆盖池结算和两处回传。GM-196 在 G 工作副本内无独立行，由 G-CAND-98 引用。 |

在内存中以当前 fill 运行批次表导出器，整文件 `REGENERATED_MATCH B02 true`。解析 CSV 实测 `CSV_ROWS=555 G=536 LATER=19 G98=1 GM196=0 LOC_EQUAL=True EV_EQUAL=True PLAN_EQUAL=True STATUS_EQUAL=True`。在三份账目检索 r9 列明的旧范围，`STALE_ANCHOR_HITS=0`。

两条账目均补入 `tests/integration/closing29/1098-f04-exhaustion-gate.test.mjs:38,230`。原图用例核对原口延期后 7912 未提前重发、7911 到期重发并完成落盘。封面用例核对全口暂冷却时返回原口。另三份登记用例核对单一截止值、正式下载和封面的等待行为，以及后到 429 延期后重发前的重查。账目所列四文件定向命令实测 13 项全通过。

定位说明：`rem-r10.md:21` 所列 `fetcher.js:175–177` 初始化汇集变量，实际汇集在 `:206–207`，越过函数边界的返回在 `:218–219`。`port-pool.js:348–351` 可定位 `cooldownRemaining`，计算并返回剩余量在紧接的 `:352`。B02 对应锚点可定位实际结算和回传，并有上述回归覆盖。

## 最高要求五项

1. **功能完整**。r9 阻断所指的 429 实现和回传锚点已闭合。seq 92／821 都可沿账目定位当前实现，四文件回归可运行且覆盖 r9 的全口冷却分支。全仓门禁结果见下节。
2. **模块化**。端口池拥有资格、授槽和冷却状态，封面取件和正式原图取件各自产出下载结果，生成器和下载执行器各自安排重试。消费方经注入的池接口、授槽凭证和公开结果字段交接。只在内存运行归属导出器，实测 `SNAPSHOT modules=499 seq=294/5 missing=0 state=29`（seq 92–95、1098），其中 F-04 用例文件 5 份。核对实际消费方，`port-pool.js:46` 有状态登记，`generator.js:90–99`、`runner.js:25–42` 的重试状态留在各自实例内。本轮生产差异为零，体积检查通过。
3. **禁止补丁套补丁**。唯一冷却截止值由 `port-pool.js:112–121` 更新。`:193–207` 结算 429 并释放共享槽位，`:350–352,358–360` 分别为重查和授槽读取同一事实。下载和封面均以原口标识回到此处查询。
4. **禁止给不存在的东西加判定、校验**。原图失败结果的 `retryPort` 在 `runner.js:119–125` 有生产读点，封面结果的同名字段在 `generator.js:112–119` 有生产读点。两者再次入池时均使用原口约束，池的授槽和排位分别在 `port-pool.js:256,277` 调用同一个闸门。
5. **必须留下良好的修改空间**。实际冷却期限留在端口池，消费者携带原口并安排下次尝试。B02 批次表由 fill 再生，G 工作副本的引用内容与 B02 对应字段一致。

## 独立门禁

| 命令或检查 | 本席实测 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap`，输入 B02 账目登记的 `1098-f04-cooldown-authority.test.mjs`、`1098-f04-cooldown-consumers.test.mjs`、`1098-f04-late-429-recheck.test.mjs`、`1098-f04-exhaustion-gate.test.mjs`（均在 `tests/integration/closing29/`） | 13 tests / 13 pass / 0 fail / 0 skipped，exit 0 |
| 同命令核 F-04 及直接消费方，输入五个 `tests/integration/closing29/1098-f04-*.test.mjs`、`tests/unit/platform/` 下的 `port-pool-switch.test.js` 和 `port-pool-eligibility.test.js`、`tests/integration/platform/` 下 seq 92–94 用例及 `tests/integration/preview/95-cooldown-arbitration.test.mjs` | 35 tests / 35 pass / 0 fail / 0 skipped，exit 0 |
| `node --test --test-concurrency=1 --test-reporter=tap` 全量 | 2917 tests / 2916 pass / 0 fail / 1 skipped / 0 cancelled，872511.9714 ms，exit 0 |
| `src/`、`tests/` 机检 12 种代码后缀，阈值 20000 B | `SCANNED=1504 CODE_COUNT=0 MAX_BYTES=19926`（`tests/integration/waterfall/view.test.js`） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（75 条，已实现 46 / 未实现 18 / 不涉及 4 / 待依赖 7），exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2053`，exit 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0，exit 0 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B01 artifacts/B02 artifacts/acceptance` | exit 0 |
| `node tools/check-dispatch.mjs artifacts/closing-29/dispatch-review-r10.md` | `OK (11 lines)`，exit 0 |

唯一跳过为 `tests/unit/platform/port-qualification.test.js:204` 的监听失败夹具（TAP #2315）。测试输出说明本机候选口已被外部占用，无法构造该条件。`rem-r10.md` 记载的首轮 seq 799、809 恢复测试失败在本席全量中未复现。全量结束后复算，候选与开审同为 146 件、`d57f82065304d0b9ddcd3f2b2cac24e069d3c646493cd535dd9e19f57ed48398`，暂存区 0 项。

## 结论

r9 的账目阻断已关闭。seq 92／821 的实现与证据锚点均指向实际落点，五项判据及规定门禁通过。

CLOSING29_AUDIT_R10: PASS
