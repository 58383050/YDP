# CLOSING-29 整改 r7（F-04 后到 429 延长同口冷却后不得改口重发）

BATCH=B02　SEQ=1098　基线=`artifacts/closing-29/review-r6.md`

本轮只处理 F-04。F-01/02/03/05/06/07/08 未改动；不提交 git。

## 1. F-04 根因与改法

r6 反例的根因：两条生产重试只记住了「等多久」，没有记住「哪个口」。原计划时点到达后，
重试重新进入端口池选口；先失败的 7911 仍在冷却，池便授予尚可用的 7912，形成限流旁路。

改法只补「原获授口」这一条丢失的事实，并在真正重发前重查池内最新期限；冷却截止值仍只有
一个权威写入点，不新增第二套冷却状态或第二套头解析：

- `src/server/platform/port-pool.js:348-351`：新增只读查询 `cooldownRemaining(port)`，
  返回该口当前剩余冷却毫秒；截止值仍由 `settleGrant`（`:193-207`）→`markRateLimited`
  （`:112-121`，只延长）写入。
- `src/server/cover/fetcher.js:63-71`：429 结算后除 `retryAfterMs` 外回传 `retryPort`；
  `:169`、`:211` 把它带出 `fetchFromRemote`。
- `src/server/cover/generator.js:80-99`：重试条目保存 `port`；`:118` 接收 `produced.retryPort`；
  `:183-191` 在 `nextScheduled` 真正取任务前重查该口最新剩余期限，未到期则按剩余期限重新排期。
- `src/server/download/transfer.js:132-136`：429 结算后把 `grant.port` 附到失败。
- `src/server/download/runner.js:27-41`：重试队列条目保存 `port`；`pump` 在调用 `retry.run()`
  前重查该口最新剩余期限，未到期则重新排期；`:117-125` 从 `err.retryPort` 取原口。
- `src/server/download/domain.js:133`：组合根把池的只读查询注入执行器；
  `src/server/download/worker.js:9,53` 透传给 `runner`。

### 20 KB 边界拆分

新增只读查询后 `src/server/platform/port-pool.js` 为 20,313 B，超过 20,000 B 硬限。
按钩子要求「Split by feature before committing」，把该文件头注已单列的「请求链执行器 run()」
整体移到 `src/server/platform/request-chain.js:1-47`：只注入 `acquire`/`switchPort`/`hasPort`/
`sameCredential`/`disqualify`/`isLineFault`，不持有端口状态，行为不变。
拆分后 `port-pool.js` 为 19,014 B、`request-chain.js` 为 2,064 B。未压缩、未生成绕过、未上调阈值。

## 2. 红 → 绿证据

新增 `tests/integration/closing29/1098-f04-late-429-recheck.test.mjs`：

- `:183` 封面先失败、后到 429 延长同口冷却：原计划 30 秒时点不得从 7912 重发，
  按延长后的剩余 31 秒重新排期，61 秒到期才重发。
- `:187` 正式原图同序：先失败的原图在 30 秒时点不得从 7912 重发，61 秒到期才重发并完成落盘。

红态（修复前，`artifacts/closing-29/rem-r7-red.log`）：

```text
1..2
# tests 2
# pass 0
# fail 2
```

两条失败点相同：`延长后的冷却期限内不得从另一合格端口重发`，`3 !== 2`
（两个初始请求之外，30 秒时又从 7912 发出第三个请求）。

绿态（修复后）：

```text
node --test --test-concurrency=1 tests/integration/closing29/1098-f04-late-429-recheck.test.mjs
# tests 2 / pass 2 / fail 0

node --test --test-concurrency=1 tests/unit/platform/port-pool-switch.test.js \
  tests/integration/closing29/1098-f04-cooldown-authority.test.mjs \
  tests/integration/closing29/1098-f04-cooldown-consumers.test.mjs \
  tests/integration/closing29/1098-f04-late-429-recheck.test.mjs
# tests 16 / pass 16 / fail 0
```

日志：`artifacts/closing-29/rem-r7-targeted.log`、`artifacts/closing-29/rem-r7-f04.log`。

注：r6 报告 §4 的复现脚本在修复后会停在 `coverWritten` / `originalWritten` 等待处——
30 秒时点已不再重发，`timers[first]` 被替换为按剩余 31,000 ms 的新排期；需继续驱动该新排期到
61 秒才能观察重发，或直接运行本轮用例。这正是修复的预期表现。

直接消费方扩大回归（162 个文件：closing29、cover、download、platform 单元与 seq 92–94、
preview 95 冷却仲裁）实测 **439 tests / 438 pass / 0 fail / 1 skipped**，exit 0
（`artifacts/closing-29/rem-r7-consumers.log`）。跳过项为既有 r5 B1 监听故障夹具。

## 3. 门禁复核

| 检查 | 实际结果 |
| --- | --- |
| 全量 `node --test --test-concurrency=1` | **2912 tests / 2911 pass / 0 fail / 1 skipped**，870732.2335 ms，exit 0 |
| 唯一跳过 | `r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过）`，既有夹具 |
| 单文件体积（钩子 12 种后缀） | `CODE_COUNT=0 MAX=19926`（最大 `tests/integration/waterfall/view.test.js`；`port-pool.js` 19,014 B） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（75 条：已实现 46 / 未实现 18 / 不涉及 4 / 待依赖 7） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2053` |
| `python -B …/核查R275.py --zip …` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0 |
| `git -c core.whitespace=cr-at-eol diff --check`（src/tests/B02/acceptance） | exit 0 |

全量日志：`artifacts/closing-29/rem-r7-full.log`。

## 4. 账目更新

- `artifacts/B02/fill.json` seq 821（GM-196）：`loc`/`ev` 同步到当前
  `settleGrant`、`cooldownRemaining`、封面/下载两条重发前重查链，并附本轮双路径用例与 10 pass 命令。
- `artifacts/B02/fill.json` seq 92（G-CAND-98）：`loc`/`ev` 同步到 `detailPorts`、
  `cooldownRemaining`、`request-chain.js` 与两条 429 消费链，追加本轮双路径用例。
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` G-CAND-98 行：实现位置与实际证据同步为
  fill.json seq 92 的同一事实（矩阵只收 536 G + 19 后发行，GM-196 无独立行）。
- `node tools/export-batch-table.mjs B02` 再生 `artifacts/B02/rule-table.md`；
  `verify-batch-table.mjs B02` 末行 `PASS BATCH-TABLE B02`，计数不变。

## 5. 对最高要求 2—5 的逐条表态

- **第 2 项 模块化 · 不违反。** 消费方只调用池导出的 `cooldownRemaining` 只读函数，不读写池内字段；
  `request-chain.js` 通过函数注入取得全部依赖，不持有端口状态。没有新增 `extends`；
  端口池仍是唯一登记的状态持有者（`port-pool.js:46` `@state-holder`），新模块无模块级可变状态。
  领域路径可在无 UI 的 `node --test` 下运行；体积 `CODE_COUNT=0`。
  20 KB 超限按功能边界拆出请求链执行器，未压缩或绕过。
- **第 3 项 禁止补丁套补丁 · 不违反。** 冷却截止值仍只在
  `port-pool.js:112-121/193-207` 写入一次；封面与下载只消费同一事实并在重发前重查，
  没有第二套冷却状态、覆写、旁路或兼容层。429 仍不换口。
- **第 4 项 禁止给不存在的东西加判定 · 不违反。** `cooldownRemaining` 有两个生产读点
  （`cover/generator.js:185`、`download/domain.js:133`→`runner.js:32`）；
  `retryPort` 只在真实 429 分支产生；没有新增无调用方的公开面、没有重复解析限流头、
  没有不可达分支或「以后可能」的回退。
- **第 5 项 良好修改空间 · 不违反。** 「剩余冷却期限」仍只有池内一处表示；
  两条重试只记住原获授口并在重发前查询同一权威，未来调整冷却策略只改池。
  请求链拆分后 `port-pool` 与 `request-chain` 各自只承载一个问题，行为未变。
- **第 1 项 功能完整 · 成立（待独立审核）。** 封面与正式原图双路径各有红→绿回归，
  r6 反例的两个响应次序均被覆盖；全量 gate 0 fail。

CLOSING29_REM_R7: F-04 待独立审核
