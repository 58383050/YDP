M2_R20_FIRST: FAIL

# B12 M2 r20 一审增量（945 批量写回时点 / 不可达判定）

## §0 范围与候选

- 只判 945 的 F-04、F-05。候选 `artifacts/B12/m2-832-matrix-r20.md`（末行 `seq=1/1 gate=PASS`）。
- 只读核验 `src/server/account-health/routes.js`、`src/server/account-health/probe-runner.js`、`tests/integration/b12/945-bulk-deferred-health-write.test.mjs` 及 945 既有用例；独立探针、日志、镜像均在 `%TEMP%`。
- 本轮仓库内仅写本报告，无提交。

## §1 F-04 · 批量写回时点 —— PASS

改法落在原 `checkArchivedAccounts` 权威路径：批量成功响应只记 `pendingWrites`（`probe-runner.js:126-127`），全部响应收齐后统一结算（`:139-148`）；结算前逐账号经 `ctx.isVoided` 复核，命中即 `continue`，既不写健康也不产生 decision（`:140-143`）。批量入口 `routes.js:76-80` 传 `batch:true` 与 `isVoided`；单账号入口 `routes.js:55-60` 不传 `batch`，仍走 `:128-133` 的到达即写回，行为不变。

实测：

- `node --test --test-concurrency=1 tests/integration/b12/945-bulk-deferred-health-write.test.mjs tests/integration/b12/945-inflight-archive-confirm-two-accounts.test.mjs` → `tests 2 / pass 2 / fail 0`。
- 945 定向全集（含真实 Chrome）`node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-*.test.mjs tests/unit/b12/945-*.test.mjs` → `1..14`、`# pass 14`、`# fail 0`。
- 新用例断言与 F-04 逐条对应：首响应放行后、第二响应未放行时首账号 `version === versionsBefore[0]`（等价 `healthWrites=0`）；结算后首账号 `state='disabled'`、`status='archived'`，次账号 `state='active'` 且 `version=before+1`，`{checked:2,restored:1}`，无 `archive_restored` 事件。
- 既有两账号在途用例（首响应到达前确认归档）同批保持绿；`tests/integration/account-health` + `tests/unit/account-health` 联动 `122 pass / 0 fail`。

F-04 判定 PASS。

## §2 F-05 · 不可达判定 —— FAIL

已删项成立：`rg -n "action !== 'unarchive'" src/server/account-health` 退出码 1、零命中。`decisions` 消费点仅 `routes.js:61-64` 与 `routes.js:82-84`。

但本轮新增了一个不可达校验分支，违反最高要求 4 与 `REVIEW.md` §1.4「不可达校验分支」：

**F-05 · `settleArchivedReview` 的 `return 0`（`src/server/account-health/routes.js:46`）在 r20 后不可达。**

确切运行路径：

1. `decisions` 只在两处 push：单账号 `probe-runner.js:133`、批量结算 `:148`；两处之前都先过 `if (ctx.isVoided?.(...)) { traces.push(...); continue; }`（单账号 `:122-125`、批量结算 `:140-143`）。故每条 decision 都对应一个 push 时 `isVoided === false` 的账号。
2. `ctx.isVoided` 就是 `isSettledDuringReview(accountId, startedEventId)`（`routes.js:59`、`:79`）；`settleArchivedReview` 判定的也是同一个 `isSettledDuringReview`（`routes.js:46`）。
3. push 与 `settleArchivedReview` 之间没有 `await`：单账号在 `deliverResult`（同步）后 push、return，调用方 reduce 同步；批量结算循环同步，return 后调用方 for-of 同步。`deliverResult` 只写 account-health 域，不写 `archive_confirmed`，故该窗口内 `isSettledDuringReview` 不会由假变真。
4. 因此每条 decision 在 `routes.js:46` 处 `isSettledDuringReview` 恒为假，`return 0` 不可达；`settleArchivedReview` 恒返回 1，`restored` 实际等于 `decisions.length`。

实测（独立探针，`%TEMP%`）：两账号批量、`isVoided` 对 101 在结算时返回 true，直接调 `health.runner.checkArchivedAccounts`：

```text
CALLS=[101,102,101,102]
DECISIONS=[{"accountId":102,"action":"unarchive"}]
TRACES=[{"accountId":101,"verdict":"voided"}]
```

被作废账号在结算阶段已被排除出 `decisions`，不会进入 `settleArchivedReview`。

变异反证（镜像 `src`+`tests` 到 `%TEMP%`、junction `node_modules`、删除 `routes.js:46` 后重跑）：新用例 `pass 1 / fail 0`；945 全集 `13 pass / 1 fail`，唯一失败是 `945-archive-confirmed real Chrome ...` 的 `locator.click ... getByTestId('panel-toggle')` 超时；把 `routes.js:46` 原样恢复后，同一镜像该 Chrome 用例仍同样超时（镜像缺构建前端资产，属环境差异）。即删除 `routes.js:46` 不改变任何服务端用例结果，该分支确为死分支。

补充：`isSettledDuringReview = archiveConfirmedSince(...) || isArchiveConfirmed(...)`（`routes.js:42-44`）中 `archiveConfirmedSince ⊆ isArchiveConfirmed`，整体恒等于 `isArchiveConfirmed`；`startedEventId`/`currentEventId`/`archiveEvents` 对判定无影响。这也印证结算处再判 `isSettledDuringReview` 是重复校验。

候选 `m2-832-matrix-r20.md` §2 称「批量恢复计数仍保留真实可达的 `isSettledDuringReview` 判定（`routes.js:42-47`）」不成立：r19 的 `accountSettle` 变异（删结算处判定 → `restored` 1→2）在 r20 已不再复现，因为 r20 把作废过滤前移到了 `probe-runner.js:140-143`。

整改方向（供执行席，不由本席改码）：按 F-05「`decisions` 直接消费」删除 `settleArchivedReview`，`restored` 直接取 `decisions.length`；若确需独立的计数判定，必须是与 `isVoided` 不同的真实谓词，否则仍属重复校验。

## §3 门禁表

| 出口 | 命令 | 实际结果 |
|---|---|---|
| 945 定向（含真实 Chrome） | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-*.test.mjs tests/unit/b12/945-*.test.mjs` | `# tests 14`、`# pass 14`、`# fail 0` |
| b12 unit 全量 | `node --test --test-concurrency=1 --test-reporter=tap <tests/unit/b12/**/*.test.mjs>` | `# tests 46`、`# pass 46`、`# fail 0` |
| b12 integration 全量 | `node --test --test-concurrency=1 --test-reporter=tap <tests/integration/b12/**/*.test.mjs>` | `# tests 39`、`# pass 39`、`# fail 0` |
| 构建 | `node ".../npm-cli.js" run build` | `✓ built in 17.89s`、`BUILD_EXIT=0` |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Name -match '12' -and $_.Length -gt 20000 }` | `count12=0` |
| 校验器 | `node tools/verify-batch-plan.mjs` / `verify-schedule.mjs` / `verify-batch-table.mjs B12` / `verify-readers.mjs` | 末行分别 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B12`、`PASS ZERO-READER keys=1761` |
| 归属快照 | `node tools/export-contract.mjs --seqs 945 --out %TEMP%/b12-r20-contract.json` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20`、`CONTRACT_EXIT=0` |

## §4 最高要求表态

- **功能完整**：F-04 有代码、用例与实测证据；F-05 的 `action` 删除成立，但「无新增不可达分支」未成立，故本项整体不通过。
- **模块化**：未新增 `extends`、未新增模块级可变状态；但结算处重复校验 `isVoided` 已保证的不变量，属结构违规（最高要求 4）。
- **禁止补丁套补丁**：无覆写/旁路；但保留死分支不符合「同一规则单一权威实现」的清理要求。
- **禁止给不存在的东西加判定、校验**：`routes.js:46` 即对上游已保证不变量重复校验，本轮未清。
- **必须留下良好的修改空间**：作废过滤已有单一位置（`probe-runner.js:140-143`），结算处应直接消费 `decisions`，不应保留第二处同义判定。

## §5 WARNING

- **W-01 · 死参数（沿用 r18 W-01 / r19 W-05）**：`probe-runner.js:112` 的 `ctx.onChecked?.(...)` 在 `src tests` 内仍零调用方；超出本轮 F-04/F-05 范围，建议 B12 收口前删除或接线。
- **W-02 · 构建诊断（沿用 r19 W-02）**：构建日志仍报 Sass 旧接口/弃用与单个 chunk 最小化后 >500 kB；构建正常退出，非阻断。

M2_R20_FIRST_END: closed=0/1 fail=1 warn=2
