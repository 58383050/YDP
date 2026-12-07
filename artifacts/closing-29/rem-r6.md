# CLOSING-29 整改 r6（F-04 冷却期限内不得授槽或改口重发）

BATCH=B02　SEQ=1098　基线=`artifacts/closing-29/review-r5.md`

本轮只处理 F-04 与 GM-196 账目。F-01/02/03/05/06/07/08 未改动。

## 1. F-04 根因与改法

r5 指出两条生产路径各自丢失同一个限流事实：

- 封面：`httpGet` 已采集 `Retry-After`，但 `cover/fetcher.js` 的取图与元数据失败只把 `outcome` 交给 `grant.release`，池未登记冷却就先释放槽位。
- 正式下载：流式传输已把头值交给池结算并登记冷却，但执行器固定 3 秒后重试，下一次从所有合格口重新选口，冷却期内改口重发。

改法只把池已经产出的剩余冷却期限接到既有消费点，不新增第二套冷却状态或解析：

- `src/server/cover/fetcher.js:61-66`：429 结算后把 `verdict.retryAfterMs` 回传给调度方。
- `src/server/cover/fetcher.js:94-101`：图像响应保留 `headers.retryAfter`。
- `src/server/cover/fetcher.js:132-146`：P/Y/D 元数据失败保留适配器透传的 `retryAfter`。
- `src/server/cover/fetcher.js:170-205`：失败事实携带 `retryAfterMs` 到 `fetchCover` 结果。
- `src/server/cover/generator.js:80-91,110`：自动重试取 `max(既有 5 秒退避, 剩余冷却期限)`。
- `src/server/download/transfer.js:89-93`：缓冲取件失败保留 `Retry-After`（流式路径既有 `httpStream` 已保留）。
- `src/server/download/transfer.js:128-136`：429 结算后把 `verdict.retryAfterMs` 附到失败。
- `src/server/download/runner.js:105-118`：自动重试取 `max(既有 3 秒退避, 剩余冷却期限)`。

唯一权威未变：`src/server/platform/port-pool.js:192-206` 在 `settleGrant` 内用
`src/server/platform/failure.js:66-72` 的 `parseRetryAfterMs` 解析秒数与 HTTP 日期，
先登记冷却再释放槽；`src/server/platform/http-get.js:261-269` 只采集头值。

## 2. 红 → 绿证据

新增 `tests/integration/closing29/1098-f04-cooldown-consumers.test.mjs`：

- `:45` 封面 429 冷却期内不授槽，排队封面不得拿到同一口。
- `:128` 封面 429 的自动重试排期不早于池登记的冷却期限。
- `:170` 正式下载 429 冷却期内不改口重发，重试等待池冷却期限。
- `:257` 缓冲取件 429 同样登记冷却并回传剩余期限（P 站 ≤32 MiB 原图走缓冲路径）。

红态（修复前，`artifacts/closing-29/rem-r6-red.log`）：

```text
1..3
# tests 3
# pass 0
# fail 3
```

失败点分别为：封面失败结果未把 429 头送入池结算（`outcome`/`retryAfterMs` 均未回传）；
封面重试 `5000 !== 30000`；下载重试 `3000 !== 30000`。

缓冲取件用例的独立红态（`artifacts/closing-29/rem-r6-red-buffered.log`）：
`# tests 1 / pass 0 / fail 1`，失败点 `retryAfterMs undefined !== 30000`。

绿态（修复后）：

```text
node --test --test-concurrency=1 tests/integration/closing29/1098-f04-cooldown-consumers.test.mjs
# tests 4 / pass 4 / fail 0

node --test --test-concurrency=1 tests/integration/closing29/1098-f04-cooldown-authority.test.mjs tests/integration/closing29/1098-f04-cooldown-consumers.test.mjs
# tests 8 / pass 8 / fail 0
```

日志：`artifacts/closing-29/rem-r6-targeted.log`、`artifacts/closing-29/rem-r6-f04.log`。

## 3. 账目更新

- `artifacts/B02/fill.json` seq 821（GM-196）：`loc`/`ev` 改为当前唯一权威
  `port-pool.js:192-206` + `failure.js:66-72` + 两条消费路径，并附 8 条用例与命令。
- `artifacts/B02/fill.json` seq 92（G-CAND-98）：证据追加本轮的封面/下载冷却消费用例。
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` G-CAND-98 行：实现位置与实际证据同步为
  fill.json seq 92 的同一文本（矩阵只收 536 G + 19 后发行，GM-196 无独立行；GM-196 账目载体为
  fill.json 与再生的 `artifacts/B02/rule-table.md`）。
- `node tools/export-batch-table.mjs B02` 再生规则表；`node tools/verify-batch-table.mjs B02` 末行
  `PASS BATCH-TABLE B02`（75 条：已实现 46 / 未实现 18 / 不涉及 4 / 待依赖 7）。

## 4. 门禁复核

| 检查 | 实际结果 |
| --- | --- |
| 全量 `node --test --test-concurrency=1` | **2910 tests / 2909 pass / 0 fail / 1 skipped**，871011.0503 ms，exit 0 |
| 唯一跳过 | `r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过）`，既有夹具，非本轮改动 |
| 定向消费方回归（cover/download/92/93/94 等 253 tests） | 253 pass / 0 fail，`artifacts/closing-29/rem-r6-targeted-consumers.log` |
| 单文件体积（钩子 12 种后缀） | `SCANNED=1500 CODE_COUNT=0 MAX=19942`（最大 `src/server/platform/port-pool.js`） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B01` / `B02` | `PASS BATCH-TABLE B01` / `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2027` |
| `python -B …/核查R275.py --zip …` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0 |
| `git diff --check`（src/tests/B02/acceptance/closing-29） | exit 0 |

全量日志：`artifacts/closing-29/rem-r6-full.log`。

观察（非阻断）：中间一次全量运行在既有 `799 跨作品等键复用` 用例上出现一次时序失败
（`tests/integration/restore/799-cross-work-reuse.test.js:60`，单跑 3/3 通过，最终全量 0 fail）。
该用例不在本轮改动范围，未修改；其失败点是 pending 暴露与完成状态之间的检查竞态。

## 5. 对最高要求 2—5 的自证

- **第 2 项 模块化 · 不违反**：冷却期限只在 `port-pool.settleGrant` 计算一次；封面与下载只消费
  `retryAfterMs`，没有新增模块级可变状态、没有 `extends`、没有跨模块深引用。改动后四个文件均
  小于 20 KB；`transfer`/`runner`/`generator` 的判定可在无 UI 的 `node --test` 中运行。
- **第 3 项 禁止补丁套补丁 · 不违反**：没有第二套冷却实现，也没有覆写或旁路；修复是把池已有的
  冷却事实接到既有重试排期点，429 仍只由 `settleGrant` 登记、仍不换口。
- **第 4 项 禁止给不存在的东西加判定 · 不违反**：`retryAfterMs` 只在池确实登记了冷却（>0）时产生，
  消费方仅在存在该值时延长等待；没有新增无调用方的公开面、没有重复校验上层不变量、没有不可达分支。
- **第 5 项 良好修改空间 · 不违反**：同一事实（剩余冷却期限）只有一处表示、从池单向流向两个消费点；
  以后调整冷却策略只改池，封面/下载的排期代码不需要跟着改。
- **第 1 项 功能完整 · 成立**：F-04 两条生产路径各有红→绿用例，GM-196 账目已指向当前实现与
  可运行证据；全量 gate 0 fail。

未提交 git。
