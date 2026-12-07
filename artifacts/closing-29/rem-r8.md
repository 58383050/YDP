# CLOSING-29 整改 r8（F-04 熔断重设计：共享池授槽受原口延长冷却约束）

BATCH=B02　SEQ=1098　基线=`artifacts/closing-29/review-r7.md`

本轮只处理 F-04；F-01/02/03/05/06/07/08 未改动；不提交 git。

## 1. 熔断重设计的根因与数据流

r5—r7 的失败点不在“排期时是否读到冷却”，而在**冷却约束只存在于调度器、没有进入共享池的授槽判定**：

1. 封面/正式原图收到 429 后，调度器只保存“等多久”，重试重新入池时以 `onlyPort = null` 入池；
2. 池的授槽只看每个候选口自身是否冷却。7911 仍在冷却、7912 合格时，7912 释放槽位即可把重试授出去；
3. 后到的 429 若发生在重试**已入池等待之后**，调度器已经不再持有该任务，r7 的“取任务前重查”看不到这次延长。

r8 把约束下沉到唯一的授槽点：

- 重试条目保存原获授口，重新入池时以 `gatePort` 交给池；
- 池的 `gateOpen(waiter, at)` 读取该口当前 `cooldownUntil`（仍只由 `markRateLimited` 写入），冷却未到期时该等待者不参与任何端口的授槽；
- 冷却到期由既有一次性唤醒定时器重新仲裁，等待者才可按池的正常候选顺序获授（本反例中为 7911）。

调度器 r7 的“入池前重查”保留为排期优化：已知冷却被延长时先重排定时器，避免白占一个池等待位；真正阻止提前重发的权威在池内。两者读取同一个 `cooldownUntil`，没有新增第二套冷却状态或第二套头解析。

## 2. 改动点

| 文件 | 改动 |
| --- | --- |
| `src/server/platform/port-pool.js:355-361` | 新增 `gateOpen`：`gatePort` 冷却未到期即关闭 |
| `src/server/platform/port-pool.js:256` | `arbitrate` 跳过闸门未开的等待者 |
| `src/server/platform/port-pool.js:277` | `competingPorts` 在闸门关闭时不参与排位 |
| `src/server/platform/port-pool.js:363,371` | `acquire` 接受 `gatePort` 并随等待者保存 |
| `src/server/cover/fetcher.js:33,39` | `withPool` 首次授槽携带 `gatePort`；换口后由 `onlyPort` 接管 |
| `src/server/cover/fetcher.js:157,198,217,237` | 重试原口从生成器透传到取图 |
| `src/server/cover/generator.js:101,112,145,168,194,204,208` | 重试条目保存原口，取任务时作为 `gatePort` 传入 |
| `src/server/download/transfer.js:99,108` | 正式原图首次授槽携带 `gatePort` |
| `src/server/download/runner.js:26,42,48-52,97,100` | 重试条目原口随任务派发；`run` 把 `gatePort` 交给传输 |
| `src/server/download/worker.js:22-23` | 执行器包装转发 `gatePort` 选项 |

没有新增 `extends`、没有新增模块级可变状态。`retryPorts` 是 `createRunner` 闭包内的派发交接（与既有 `readyRetries` 同一作用域），本改动范围内端口池仍是唯一登记的状态持有者（`port-pool.js:46`）。

## 3. 红 → 绿证据

新增 `tests/integration/closing29/1098-f04-pool-wait-gate.test.mjs`，复刻 r7 §2 的共享池等待场景：

- `:203` 封面先 429、6 秒后入池；原图在 7 秒时以 60 秒 429 把 7911 冷却延长到 67000；
- `:207` 原图先 429、6 秒后入池；封面在 7 秒时以 60 秒 429 延长同口；
- 两条均在 7 秒释放 7912 的槽位，断言 HTTP 请求数仍为 2；到 67000 才允许重发。

红态（临时令 `gateOpen` 恒真以复现修复前行为，日志 `artifacts/closing-29/rem-r8-red.log`；随后已恢复实现）：

```text
not ok 1 - 1098 封面先 429 入共享池、原图后 429 延长同口冷却：不得提前从另一口重发
  同口冷却未到期前不得从另一合格口提前重发
  3 !== 2
not ok 2 - 1098 原图先 429 入共享池、封面后 429 延长同口冷却：不得提前从另一口重发
  同口冷却未到期前不得从另一合格口提前重发
  3 !== 2
# tests 2
# pass 0
# fail 2
```

绿态（最终代码）：

```text
node --test --test-concurrency=1 tests/integration/closing29/1098-f04-pool-wait-gate.test.mjs
# tests 2 / pass 2 / fail 0

node --test --test-concurrency=1 tests/unit/platform/port-pool-switch.test.js \
  tests/integration/closing29/1098-f04-cooldown-authority.test.mjs \
  tests/integration/closing29/1098-f04-cooldown-consumers.test.mjs \
  tests/integration/closing29/1098-f04-late-429-recheck.test.mjs \
  tests/integration/closing29/1098-f04-pool-wait-gate.test.mjs
# tests 19 / pass 19 / fail 0
```

注：r7 §4 的复现脚本在修复后不会在 7000 产生第三个请求，因此其末尾等待完成信号前必须继续把时钟推进到 67000；本轮用例已把“7000 先断言不重发、67000 再断言重发”显式写入，避免该脚本在修复后停在完成等待处。

另在 `tests/integration/closing29/1098-f04-cooldown-authority.test.mjs:97` 增加池级契约用例：
`gatePort` 冷却未到期前，即使 7912 空闲也不授槽；冷却到期由同一权威时钟唤醒后授 7911。
该文件 5 tests / 5 pass / 0 fail。

## 4. 门禁复核

| 检查 | 实际结果 |
| --- | --- |
| 全量 `node --test --test-concurrency=1` | **2915 tests / 2914 pass / 0 fail / 1 skipped**，869515.5254 ms，exit 0（`artifacts/closing-29/rem-r8-full.log`） |
| 唯一跳过 | `tests/unit/platform/port-qualification.test.js:204` 既有 r5 B1 监听故障夹具，运行时全部候选口被外部占用，环境不可构造 |
| 定向 5 文件 | **19 tests / 19 pass / 0 fail**，exit 0 |
| 单文件体积（钩子 12 种后缀） | **CODE_COUNT=0**，最大 `tests/integration/waterfall/view.test.js` 19,926 B；`port-pool.js` 19,517 B、`fetcher.js` 9,741 B、`generator.js` 11,245 B、`runner.js` 5,134 B、`transfer.js` 6,080 B、`worker.js` 2,226 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（75 条：已实现 46 / 未实现 18 / 不涉及 4 / 待依赖 7） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2053` |
| `python -B …/核查R275.py --zip …` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0 |
| `git -c core.whitespace=cr-at-eol diff --check`（src/tests/B02/acceptance） | exit 0 |

## 5. 账目与 seq 归属

本批（B02 / 1098）F-04 对应的限流义务：

| seq | 规则 | 实现位置 | 可运行证据 | 状态 |
| --- | --- | --- | --- | --- |
| 92 | G-CAND-98：429 严格遵守 GM-196 冷却/退避，不能通过切换代理绕过 | `port-pool.js:256,277,355-371`；`cover/fetcher.js:33-39,157-237`；`cover/generator.js:101-208`；`download/transfer.js:99-108`；`download/runner.js:26-100` | `1098-f04-pool-wait-gate.test.mjs:203,207`；`1098-f04-cooldown-authority.test.mjs:97` | 已实现（待独立审核） |
| 821 | GM-196：网络请求限速与节流保持既有机制；冷却截止值单一权威 | `port-pool.js:112-121`（唯一写入）、`:355-361`（闸门只读） | 同上两条用例；定向 19 pass、全量 0 fail | 已实现（待独立审核） |

`fill.json` / `rule-table.md` 的最终回填由主控按本报告 seq 表并入施工收口；本轮不另改账目文件。r7 的 `cooldownRemaining` 生产读点仍在（封面/下载入池前重查），不构成无主公开面。

## 6. 对最高要求 2—5 的逐条表态

- **第 2 项 模块化 · 不违反。** 消费方只通过 `pool.acquire` 的公开选项 `gatePort` 传入原口，不读取池内字段；闸门读取池自己的 `cooldownUntil`。没有新增 `extends`；`retryPorts` 是执行器实例闭包内的派发交接，不是模块级可变状态；本改动范围内端口池仍是唯一 `@state-holder`。单一职责未混入“还…还…”：池只做授槽/冷却，封面与下载只做重试排期与原口传递。体积 `CODE_COUNT=0`。
- **第 3 项 禁止补丁套补丁 · 不违反。** 冷却截止值仍只在 `markRateLimited` 写入一次；闸门只读同一事实，没有第二套冷却状态、覆写、旁路或兼容层。429 仍由 `switchPort` 拒绝换口；本轮修的是封面/正式原图重试重新入池这一条 F-04 边界。
- **第 4 项 禁止给不存在的东西加判定 · 不违反。** `gatePort` 有两个生产生产者/消费者（封面链、下载链），并有池级与两条集成用例；`gateOpen` 的 `gatePort == null` 分支对应非重试请求，真实可达。没有新增无调用方的公开面、没有重复解析 Retry-After、没有不可达分支或“以后可能”的回退。
- **第 5 项 良好修改空间 · 不违反。** 冷却截止值仍只有池内一处表示；未来调整冷却策略只改池。原口作为普通值沿既有重试条目传递，不新增持久字段或第二套时钟；任何后续跨重试消费者可复用同一 `gatePort` 契约。
- **第 1 项 功能完整 · 成立（待独立审核）。** 两种响应次序均有红→绿回归；全量 0 fail、体积 0 超限、四支校验器与需求包核查 PASS。

## 7. 结论

CLOSING29_REM_R8: F-04 待独立审核
