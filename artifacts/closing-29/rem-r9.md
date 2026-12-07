# CLOSING-29 整改 r9

BATCH=B02 / SEQ=1098。对照 `artifacts/closing-29/review-r8.md` 关闭 F-04，并删除 `gateOpen` 不可达分支。
本报告只登记本轮改动；未提交 git。

## 1. 根因

r8 反例链（`review-r8.md` §F-04）：

1. 正式原图在 7911 收到 429，`transfer.js` 把 `retryPort=7911` 交回执行器，`runner.js:124` 记入 `readyRetries`。
2. 重试已排定但四个执行位被占满，任务停在 `pending`；槽位释放时（7911 已被后到的 429 延到 67 s），`runner.js:48-52` 以 `gatePort=7911` 派发。
3. `acquire` 此刻两口皆冷却，`hasEligible=false`；`transfer.js` 取消等待，抛出**只含错误码**的 `download_no_eligible_port`。
4. `runner.js:121-124` 只读 `err.retryPort`（空），下一次重试成为无原口约束的普通任务，10 s 从 7912 重发。

冷却权威在 `port-pool.js`（`markRateLimited` 唯一写点，`gateOpen` 已能挡住带闸门的等待者）。丢失发生在**错误回传**这一跳：闸门还在池里，原口号被扔了。

## 2. 改动

| 位置 | 改动 |
| --- | --- |
| `src/server/download/transfer.js:113-121` | 无口可用时，若本次 `acquire` 带了原口闸门（`options.gatePort`），错误携带 `retryPort`。下一轮仍以 `gatePort` 入池；`runner.js:33-39` 的 `cooldownRemaining(retry.port)` 重查把排期落到 67 s，而不是 3 s 后无约束重发。 |
| `src/server/platform/port-pool.js:355-361` | 删除 `gateOpen` 中不可达的 `s == null` 分支。`gatePort` 只来自 `makeGrant` 授出的端口，其状态必在 `ports`；封面与下载两个生产入口都只从 `makeGrant` 的端口生成重试原口（`fetcher.js:77`、`transfer.js:142`）。 |
| `src/server/cover/fetcher.js:49-59` | 同类路径（r8 §直接消费方点名 `fetcher.js:39-52,198-213`）：封面在带闸门且全口暂冷却时同样回传 `retryPort`，避免下一轮退化成无原口约束取件。 |
| `tests/integration/closing29/1098-f04-exhaustion-gate.test.mjs` | 新增两条回归：正式原图全口暂冷却（`:38`）、封面全口暂冷却（`:230`）。 |

`runner.js` 未改：r7 的“重发前重查原口剩余冷却”本就是正确排期点，缺的只是被错误吞掉的原口号。

## 3. 红 → 绿

### 3.1 正式原图（主判据）

红：`node --test --test-concurrency=1 --test-reporter=tap tests/integration/closing29/1098-f04-exhaustion-gate.test.mjs`

```text
not ok 1 - 1098 全口暂冷却后正式原图重试仍受原口延长冷却约束，不得从另一口提前重发
  error: 原口冷却未到期前不得从另一口重发
  actual:   [ 7911, 7912 ]
  expected: [ 7911 ]
1 test / 0 pass / 1 fail
```

日志 `artifacts/closing-29/rem-r9-red.log`。这正是 r8 反例：10 s 时从 7912 提前重发。

绿（修复后，同一命令）：`rem-r9-green-targeted.log`，1 test / 1 pass / 0 fail。

用例断言链（`1098-f04-exhaustion-gate.test.mjs:190-214`）：

- 7 s 全口暂冷却 → 任务记 `download_no_eligible_port`，7912 剩 2 s、7911 剩 60 s；
- 10 s 执行 3 s 定时器 → **不发请求**，按原口剩余冷却重排 57 000 ms；
- 67 s 定时器触发 → 唯一新请求为 `{kind:'original', port:7911, at:67000}`，落盘字节等于供应 PNG；
- 正式原图全程端口序列 `[7911, 7911]`。

### 3.2 封面（同类路径）

红：以 `node:module` 的 `registerHooks` 在内存中删掉 `fetcher.js` 的 `retryPort` 回传后重跑该用例，
`rem-r9-red-cover.log`：`undefined !== 7911`，1 fail。

绿：`rem-r9-targeted-green.log`，2 tests / 2 pass / 0 fail。

### 3.3 定向回归

| 命令范围 | 结果 |
| --- | --- |
| 四条既有 F-04 用例 + 新用例 + `port-pool-switch` + `port-pool-eligibility`（`rem-r9-targeted.log`） | 30 tests / 30 pass / 0 fail |
| 166 文件扩大定向（`tests/integration/{closing29,cover,download}`、`tests/unit/{cover,download,platform,arbitration}`、`tests/integration/platform/{92,93,94}-*.test.mjs`、`tests/integration/preview/95-cooldown-arbitration.test.mjs`，`rem-r9-scope2.log`） | 448 tests / 447 pass / 0 fail / 1 skipped |

唯一跳过项与 r8 相同：`tests/unit/platform/port-qualification.test.js:204` 的监听故障夹具（全部候选口被外部占用，环境不可构造）。

## 4. 门禁（最终树）

| 命令 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1` | 2917 tests / 2916 pass / **0 fail** / 1 skipped，exit 0（`rem-r9-full.log`） |
| 单文件体积（`src/`、`tests/` 12 种钩子后缀，`-gt 20000`） | `CODE_COUNT=0`，1504 件，最大 19 926 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2053` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B01 artifacts/B02 artifacts/acceptance` | exit 0 |

全量中的唯一跳过项是 `r5 B1 监听不过…环境不可构造，跳过`（`rem-r9-full.log:14074`），与 r8 基线一致。

## 5. 边界与观察

- **r8 复现脚本不再适用，非“修复无效”。** 该脚本在 10 s 处 `await originalSettled[3]`，即以“原图此刻落盘”为前置；修复后 10 s 本就不该落盘（改为 57 s 后重排），脚本会在此等待到超时。同一时序已由新用例以正确期望断言（3.1）。临时脚本副本已删除。
- **观察（非本批，未修改）**：`tests/integration/restore/809-restore-composite-download.test.js` 在首轮全量运行中出现过一次测试结束后的异步活动 `Error: database is not open`；随后单独与重复运行 restore 目录共 21 次，仅首轮 3 次中复现 1 次，其余 18 次全通过。该夹具的传输注入为纯桩（`tests/integration/restore/_fixture.js:93`），全目录不引用端口池、`transfer.js` 或 `fetcher.js`，与本次改动无调用关系。最终全量为 0 fail。
- **未改的相邻分支**：`transfer.js:122-126` 对 `handle.wait` 的 `catch` 只在 `cancel()` 拒绝时进入，而 `cancel()` 只在 `:113-121` 分支内、`await` 之前调用；本轮未把它纳入 F-04 改动面，保持 r8 原状。

## 6. 五项判据逐条表态

1. **功能完整 — 成立。** F-04 的复现时序（全口暂冷却 → 下一轮重试）有可运行证据：`tests/integration/closing29/1098-f04-exhaustion-gate.test.mjs:38`，红态 `rem-r9-red.log`（`[7911, 7912]`）、绿态 `rem-r9-targeted-green.log`；seq 1098 覆盖未减少，全量 2917 条 0 fail。
2. **模块化 — 成立。** 依赖方向不变：下载链 `runner → transfer → portPool`、封面链 `generator → fetcher → portPool`，只经 `pool.acquire` 的公开选项传原口，未深引用池内字段；无新增 `extends`；无新增模块级可变状态（`port-pool.js:46` 的 `@state-holder` 仍是唯一登记点）；改动文件均低于 20 KB（`port-pool.js` 19 568 B、`transfer.js` 6 444 B、`fetcher.js` 10 091 B、新用例 10 512 B），`CODE_COUNT=0`。
3. **禁止补丁套补丁 — 成立。** 没有新增旁路或兼容层：冷却截止值仍只有 `markRateLimited` 一个写点，闸门判定仍只有 `gateOpen` 一处；本轮只是把已存在的原口号沿既有 `retryPort → retryPorts → gatePort` 通道交回，不新增第二套约束。
4. **禁止给不存在的东西加判定 — 成立。** 反而删除了 `gateOpen` 中不可达的 `s == null`；新增的 `retryPort` 只在 `options.gatePort != null`（本次 `acquire` 确实带了闸门）时出现，有生产读点（`runner.js:124`、`generator.js:194`）；未新增无调用方的公开面。
5. **必须留下良好的修改空间 — 成立。** 一处规则一处落点：闸门判定在池、排期重查在执行器、原口回传在传输/取件；同一事实（原口）只以端口号传递，不复制冷却值；后续若要调整排期策略，只需改 `runner.js:33-39` 或 `generator.js` 的同一处。
