F-04 整改完成，报告写入 `artifacts/closing-29/rem-r6.md`，未提交 git。

**改动**
- 封面路径：`src/server/cover/fetcher.js:61-66,94-101,132-146,170-205` 不再丢失 429 的 `Retry-After`，结算后把池的剩余冷却期限回传；`src/server/cover/generator.js:80-91,110` 按 `max(5s 退避, 剩余冷却)` 排重试。
- 下载路径：`src/server/download/transfer.js:89-93,128-136` 流式与缓冲取件都保留头值并回传 `retryAfterMs`；`src/server/download/runner.js:105-118` 不再固定 3 秒重试。
- 唯一权威仍是 `src/server/platform/port-pool.js:192-206` + `src/server/platform/failure.js:66-72`，未新增第二套冷却实现。

**回归证据**
- 新增 `tests/integration/closing29/1098-f04-cooldown-consumers.test.mjs`：封面不授槽、封面重试不早于冷却、正式下载不改口重发、缓冲取件同规则，共 4 条；红态 3+1 失败，绿态 8/8 通过（含既有 authority 4 条）。
- 全量 `node --test --test-concurrency=1`：**2910 tests / 2909 pass / 0 fail / 1 skipped**（唯一跳过为既有 B1 监听夹具）。
- 体积：`SCANNED=1500 CODE_COUNT=0 MAX=19942`。
- 四支校验器全 PASS；需求包核查 `PASS_PACKAGE_CHECKS_ONLY`；`git diff --check` exit 0。

**账目**
- `artifacts/B02/fill.json` seq 821（GM-196）与 seq 92（G-CAND-98）已更新为当前实现与 8 条用例证据。
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 的 G-CAND-98 行已同步（矩阵无 GM-196 独立行，GM-196 载体为 fill.json/rule-table）。
- `artifacts/B02/rule-table.md` 已再生，`PASS BATCH-TABLE B02`。

报告已记录中间一次既有 `799` 用例的时序失败：单跑 3/3 通过，最终全量 0 fail，未修改该用例。