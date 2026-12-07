# CLOSING-29 独立二审 r9

B02 / seq 1098。审核基线为同席 `artifacts/closing-29/review-r8.md`，范围为 F-04、不可达分支、本轮差异及直接消费方。

## 候选与范围

HEAD 为 `256f6a5eeab1879c566c39f10041622962b3c806`，暂存区为空。按 r8 口径，取 `src/`、`tests/`、`artifacts/B01/`、`artifacts/B02/`、`artifacts/acceptance/` 中相对 HEAD 的改动与未跟踪文件，按 UTF-8 路径排序，依次散列路径、NUL 与文件 SHA-256 原始摘要。开审为 `FILES=146 SHA256=67af96ed7c2dd180762eb7b709be51f2ee9239ca1c75e55ce178307a6c0d8256 INDEX_COUNT=0`。

在内存逐处反转 `rem-r9.md` 所列三个生产文件差异，并从清单移除新增用例，得到 `FILES=145 SHA256=1a54be44865b33798e2066f091040e4a33d172b59fb5f860cc9bc91c8ca2e00b`，与 `review-r8.md` 指纹一致。本轮三个生产改动点为 `src/server/download/transfer.js:113–121`、`src/server/cover/fetcher.js:49–59`、`src/server/platform/port-pool.js:355–361`，新增 `tests/integration/closing29/1098-f04-exhaustion-gate.test.mjs`。

F-04 对应 G-CAND-98（seq 92）中 429 合规冷却、禁止通过换口绕过限流以及全口冷却后保留任务的义务（`G_CURRENT_EFFECTIVE_CLEAN.json:597,600`）。GM-196（seq 821）为其引用的节流规则（`GM_F14.json:1`）。本轮按 B02 / seq 1098 派单复核该义务段。

## F-04 与直接消费方

**正式原图的 r8 反例已闭合。** 仓库新增用例 `1098-f04-exhaustion-gate.test.mjs:38,164–220` 使用真实端口池、下载执行器、SQLite 仓储、环回 HTTP 与正式原图落盘，以单执行位构造排队。另在内存扩展同一夹具，恢复 r8 的四个默认执行位、四个其他下载任务，并令封面与原图最初同时占用 7911，独立复跑红绿。红态只在内存加载从候选逆转的三个 r8 生产模块。

| 相对第一条 429 | r8 红态 | r9 绿态 |
| --- | --- | --- |
| 7000 ms | 两口均冷却。原图以 `gatePort: 7911` 入池，`hasEligible: false`。 | 同一准入结果，任务保留为可重试失败。 |
| 10000 ms | 无原口约束再次入池，由 7912 提前重发。 | 原图未再次入池。执行器重排 57000 ms。 |
| 67000 ms | 7911 原约束到期。 | `gatePort: 7911` 入池，7911 实际发出请求。仓储标记 `completed` 且落盘字节等于供应 PNG。 |

四执行位夹具连同封面断言的独立实测，r8 为 0 pass / 2 fail，exit 1。r9 为 2 pass / 0 fail，exit 0。原图端口序列分别是 `[7911, 7912]` 和 `[7911, 7911]`。仓库内可直接复跑 `node --test --test-concurrency=1 tests/integration/closing29/1098-f04-exhaustion-gate.test.mjs`。

生产路径为 `transfer.js:113–121` 将此次仅等待失败的 `gatePort` 随现有错误码交回 `runner.js:119–135`，执行器在 `:30–42` 按同口实时剩余时间重排，再在 `:48–52,97–100` 传回传输方。冷却期内已有其他合格口但任务在池中等槽时，`port-pool.js:250–271,276–287` 对授槽和排位均使用同一闸门。两种在途排队和两种入池前重查时序均随定向通过。

**封面同类路径通过。** `fetcher.js:49–59,204–219` 向 `generator.js:112–119` 返回原口，生成器在 `:182–195` 重新查询剩余冷却并在 `:204–208` 恢复约束。除了仓库用例 `1098-f04-exhaustion-gate.test.mjs:230–272` 的取件返回契约，独立使用真实生成器和端口池，在生成器到期检查完成与取件入池之间结算两个在途 429。只有外部图像响应和时间由夹具注入。还原 r8 的封面返回值时，12 s 从 7912 重发，断言失败（exit 1）。候选在 7 s 的准入保留 7911，12 s 再排 55000 ms，67 s 才从 7911 发出请求并写入封面缓存（exit 0）。

未带原口的准入仍沿用既有无合格口结果。`createHttpTransfer` 的独立实例验收调用方仍经 `src/server/platform/adapters/registry.js:176–190` 按错误码分类。普通 Ajax 和预览通过 `request-chain.js:7–44` 使用原端口池接口，独立详情在 `detail-channel.js:32–33` 只传 `onlyPort`。

## 结构与五项判据

**不可达分支已删除。** `port-pool.js:358–360` 仅判定闸门是否适用，然后读原口的 `cooldownUntil`。生产原口来自 `makeGrant`（池 `:210–220,259–270`，封面 `fetcher.js:69–77`，下载 `transfer.js:137–143`），后续只把同一个端口号传回。池唯一建档点为 `:51–70`。资格变化由 `:73–86` 原位写状态，池中无删除或清空端口记录的路径。

归属导出器在内存运行得到 `SNAPSHOT modules=499 seq=294/5 missing=0 state=29`，范围为 92–95、1098，seq 1098 有五个 F-04 文件。本轮改动模块中端口池状态登记位于 `port-pool.js:46`。封面和下载的重试交接留在各自实例内。B02 批次表在内存再生为 `REGENERATED_MATCH B02 true`。

**阻断项 · 本轮插入代码后，F-04 的账目证据锚点指向错误实现（`REVIEW.md` §1.1）。** 以下是同一类回填缺口，均与 r9 差异直接相关。

| 账目位置 | 候选中的实际指向与正确落点 |
| --- | --- |
| seq 821，`artifacts/B02/fill.json:404,406`、`artifacts/B02/rule-table.md:64` | `transfer.js:132–136` 在经指纹验证的 r8 基线指向 429 结算与剩余冷却回传。r9 在 `:113–121` 插入错误回传字段后，原锚点指向成功返回与普通异常捕获。现行 429 结算与回传在 `:137–143`。 |
| seq 92／821，`artifacts/B02/fill.json:74,404,406`、`artifacts/B02/rule-table.md:21,64`、G 工作副本 `:93` | r8 的 `fetcher.js:63–71` 内有剩余冷却与原口回传。r9 在 `:49–59` 插入无口回传字段后，剩余冷却与原口回传在 `:69–78`。两条账目的现行封面范围均在 `:71` 截止，遗漏实际回传。 |

复核命令 `rg -n -o 'download/transfer.js:91-92,132-136|cover/fetcher.js:63-71,103,169,211' artifacts/B02/fill.json artifacts/B02/rule-table.md` 命中 fill 的 404、406 行与表的 64 行。`rg -n 'grant.release|retryAfterMs|retryPort' src/server/download/transfer.js src/server/cover/fetcher.js` 显示原图在 138、141、142 行执行 429 结算和回传，封面在 69、76、77 行执行同类操作。本轮全口冷却的新落点和可运行证据已经在本报告列出，B02 两个账目载体仍记录 r7 的用例。工作副本只核本轮已经移动的证据锚点。

1. **功能完整 · 实现及回归通过，账目验收 FAIL。** 原图与封面全口冷却回归均闭合。seq 92／821 的候选账目存在上述错误实现锚点。
2. **模块化 · PASS。** 调度与取件通过端口号和公开授槽接口连接。端口池的输出均服务于端口资格、冷却和授槽。下载传输的输出归属正式原图取件，封面取件的输出归属封面供货。无新增继承和模块级状态，文件体积通过。
3. **禁止补丁套补丁 · PASS。** `port-pool.js:112–121,193–207` 管理唯一的冷却截止值。重试排期和授槽闸门均读取这一个值，新的失败结果只交回原端口号。
4. **禁止给不存在的东西加判定、校验 · PASS。** 池中不可达兜底已删除。返回的原口字段由两个生产重试调度器实际消费。
5. **必须留下良好的修改空间 · PASS。** 期限写入、期限读取和各消费者的重试调度各有对应落点。跨层携带的事实为原端口号，消费者按原池状态查当前期限。

## 独立门禁

| 命令或检查 | 实测结果 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` 定向，输入五个 `1098-f04-*.test.mjs` 与 `port-pool-switch.test.js`、`port-pool-eligibility.test.js` | 30 tests / 30 pass / 0 fail / 0 skipped，exit 0 |
| 同命令核直接消费方，输入 `tests/integration/platform/` 的 seq 92、93、94 与 `tests/integration/preview/95-cooldown-arbitration.test.mjs` | 5 tests / 5 pass / 0 fail / 0 skipped，exit 0 |
| `node --test --test-concurrency=1 --test-reporter=tap` 全量 | 2917 tests / 2916 pass / 0 fail / 1 skipped，874437.5568 ms，exit 0 |
| 单文件体积，`src/` 和 `tests/` 十二种钩子后缀 | 1504 件，`CODE_COUNT=0`，最大 19926 B（`tests/integration/waterfall/view.test.js`）。`port-pool.js` 为 19568 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2053`，exit 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0，exit 0 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B01 artifacts/B02 artifacts/acceptance` | exit 0 |
| `node tools/check-dispatch.mjs artifacts/closing-29/dispatch-review-r9.md` | `OK (11 lines)`，exit 0 |

全量唯一跳过项为 `tests/unit/platform/port-qualification.test.js:204` 的监听失败夹具，输出说明全部候选口已被外部占用，无法构造该条件。首个定向进程未返回汇总。单跑其后续文件为 2 pass / 0 fail，相同七个文件重新定向得到表中 30 pass / 0 fail。全量结束后候选指纹、文件计数和暂存状态与开审一致。体积、差异检查、四支校验器与需求包核查再次通过。

## 结论

F-04 的正式原图与封面重试通过独立红绿复验，`s == null` 兜底已删除，规定的运行门禁均通过。seq 92／821 的已登记锚点因本轮差异指向错误实现，触发 `REVIEW.md` §1.1。关闭该项需同步相关账目中的实现位置与新回归证据，并复核实际指向。

CLOSING29_AUDIT_R9: FAIL
