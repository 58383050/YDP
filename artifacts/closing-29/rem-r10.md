# CLOSING-29 整改 r10（B02 / seq 1098）

依据 `artifacts/closing-29/review-r9.md`：F-04 正式原图与封面重试已通过红绿复验，阻断项仅为 seq 92／821 的账目实现锚点仍指向 r7/r8 位置，未随 r9 插入代码同步。本轮只改账目与证据，不改产品代码。

## 一、账目同步

r9 在 `src/server/download/transfer.js:113–121`、`src/server/cover/fetcher.js:49–59` 插入原口回传字段后，429 结算与回传位置后移。本轮按实际代码重定锚点：

| 账目位置 | 改前 | 改后 |
| --- | --- | --- |
| `artifacts/B02/fill.json:74`（seq 92 loc） | `transfer.js:99-140`；`fetcher.js:33-71` | `transfer.js:99-150`（:137-143 结算 429 并回传 `retryAfterMs`/`retryPort`）；`fetcher.js:33-78`（:69-78 回传 `retryAfterMs`/`retryPort`） |
| `artifacts/B02/fill.json:76`（seq 92 ev） | 三份用例，命令 10 pass | 增 `1098-f04-exhaustion-gate.test.mjs:38,230`，命令 13 pass |
| `artifacts/B02/fill.json:404`（seq 821 loc） | `fetcher.js:63-71,103,169,211`；`transfer.js:91-92,132-136` | `fetcher.js:69-78,110-113,148-151,158,175-177,218-219`；`transfer.js:91-92,137-143` |
| `artifacts/B02/fill.json:406`（seq 821 ev） | 同上旧锚点，命令 10 pass | 同上新锚点，增 `1098-f04-exhaustion-gate.test.mjs:38,230`，命令 13 pass |
| `artifacts/B02/rule-table.md:21,64` | 由 `fill.json` 再生前的旧值 | 运行 `node tools/export-batch-table.mjs B02` 再生，与 `fill.json` 一致 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv:93`（G-CAND-98） | `transfer.js:99-140`；`fetcher.js:33-71`；10 pass | 同 seq 92 新锚点；13 pass |

实际代码核对：

- `src/server/download/transfer.js:137–143`：`grant.release` 结算 429，写入 `failure.retryAfterMs` 与 `failure.retryPort` 后抛回执行器；`:99–150` 为正式原图共享池入口全函数。
- `src/server/cover/fetcher.js:69–78`：429 结算后回传 `retryAfterMs` 与原获授口 `retryPort`；`:110–113,148–151,158` 在三处取图失败分支保留 `retryAfter`；`:175–177,218–219` 聚合与返回剩余期限、原口。
- 新增回归用例 `tests/integration/closing29/1098-f04-exhaustion-gate.test.mjs:38`（正式原图全口暂冷却后仍受原口延长冷却约束）、`:230`（封面全口暂冷却时保留原口约束）。

复核命令 `rg -n -o 'cover/fetcher\.js:63-71|download/transfer\.js:132-136|download/transfer\.js:99-140|cover/fetcher\.js:33-71' artifacts src tests` 现仅命中历史报告 `review-r9.md`、`rem-r7.md`（证据只增不改），账目载体 0 命中旧锚点。

## 二、可运行证据

```
node --test --test-concurrency=1 tests/integration/closing29/1098-f04-cooldown-authority.test.mjs tests/integration/closing29/1098-f04-cooldown-consumers.test.mjs tests/integration/closing29/1098-f04-late-429-recheck.test.mjs tests/integration/closing29/1098-f04-exhaustion-gate.test.mjs
→ tests 13 / pass 13 / fail 0
```

`node tools/verify-batch-table.mjs B02` → `PASS BATCH-TABLE B02`（已实现 46 / 未实现 18 / 不涉及 4 / 待依赖 7），确认 `fill.json` 与 `rule-table.md` 同步。

## 三、门禁结果

| 检查 | 实测 |
| --- | --- |
| 全量 `node --test --test-concurrency=1 --test-reporter=tap` | 2917 tests / 2916 pass / **0 fail** / 1 skipped，875899.2629 ms，exit 0 |
| 单文件体积（`src/`、`tests/` 十二种钩子后缀） | 1504 件，`CODE_COUNT=0`，最大 19926 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2053`，exit 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0，exit 0 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B01 artifacts/B02 artifacts/acceptance` | exit 0 |

全量唯一跳过项仍为 `tests/unit/platform/port-qualification.test.js:204` 的监听失败夹具（本机候选口被外部占用，无法构造），与 r9 相同。

说明：首轮全量（`rem-r10-fulltest.tap`）出现 2 fail，均在 restore 域（`tests/integration/restore/799-pending-nonblocking.test.js` 的 TAP #1230、`tests/integration/restore/809-restore-composite-download.test.js` 测试结束后的异步 `database is not open`）。二者单跑均通过（799 单跑 5 pass / 0 fail；809 连续 6 次 0 fail），第二轮无干扰全量 0 fail。该抖动不涉及本轮改动的账目文件，也不涉及 F-04 代码路径。

## 四、五项逐条表态

1. **功能完整**：已实现。seq 92／821 的实现锚点与新增回归证据已同步到 `fill.json`、`rule-table.md` 与 G 工作副本；定向命令 13 pass / 0 fail，全量 0 fail。未新增或删减 seq。
2. **模块化**：已实现。本轮只改账目与证据，未新增模块、依赖边、`extends` 或模块级可变状态；`CODE_COUNT=0`。
3. **禁止补丁套补丁**：已实现。未新增兼容层、覆写或第二套限速实现；仅把既有唯一实现（`transfer.js:137–143`、`fetcher.js:69–78`）的账目锚点改到真实位置。
4. **禁止给不存在的东西加判定、校验**：已实现。未新增公开面、分支或校验；引用行号均指向现有生产代码与现有用例。
5. **必须留下良好的修改空间**：已实现。账目只改必要字段，`fill.json` 为唯一源、`rule-table.md` 由工具再生，同一事实不在多处手写；未改产品结构。

本轮未提交 git。
