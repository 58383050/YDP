M2_R19_FIRST: PASS

# B12 M2 r19 一审增量 · 945 不可达复原分支删除

## 0. 范围与取证口径

- 判据：派单开头「项目最高要求（五项原文照抄）」；按 `REVIEW.md` 只判 945 不可达分支是否真删除、删除后是否还有「仅测试可达」状态分支、945 全部用例与两个在途用例是否绿。
- 候选：工作区 HEAD `797ed3b` + r19 未提交改动，按实际代码、用例与门禁审核；本轮只写本报告，未改源码、用例、账目或其他 artifacts，未提交。
- 独立日志：`%TEMP%/b12-r19-b12.tap`（B12 54 个用例文件）、`%TEMP%/b12-r19-full.tap`（串行全量）、`%TEMP%/b12-r19-contract.json`（归属快照）、`%TEMP%/b12-r19-probe-sequential.mjs`（在途顺序可达性探针）。

## 1. 判定表

| 项 | 判定 | 独立证据 |
|---|---|---|
| 945 不可达复原分支已删除 | **PASS** | `rg -n "applyIdentityRestore" src/server/account-health src/server/main.js tests/integration/b12 tests/unit/b12` 退出码 1、零命中；`src/server/account-health/routes.js:42-49` 不再读取账号身份状态、不再注入身份复原。 |
| 删除后无「仅测试可达」状态分支 | **PASS** | `rg -n -g '945-*.test.mjs' 'repo\.updateAccount' tests/integration/b12 tests/unit/b12` 退出码 1、零命中；945 用例只经 `writeBinding` / `requestArchive` / 生产 `PATCH` 建状态；`src/server/identity/binding.js:239-251` 同事务写 `archived` + `archive_confirmed`。 |
| 945 全部用例与两个在途用例保持绿 | **PASS** | 945 全量 `tests 13 / pass 13 / fail 0`；single/bulk 在途与两账号在途三条均绿。 |
| 联动回归 | **PASS** | B12 `84/84`；串行全量 `2327 pass / 0 fail / 1 skip`；build、12 后缀体积、四校验器、`export-contract --seqs 945 state=20` 全绿。 |

## 2. 删除点与反证

### 2.1 复原分支已删除

r18 点名的 `routes.js:48-49`（`accountOf` + `applyIdentityRestore`）已不存在。当前结算函数只剩计数语义：

```text
src/server/account-health/routes.js:42-49
42:  const isSettledDuringReview = (accountId, startedEventId) => (
43:    archiveConfirmedSince(accountId, startedEventId) || isArchiveConfirmed(accountId)
44:  );
45:  const settleArchivedReview = (accountId, action, startedEventId) => {
46:    if (action !== 'unarchive') return 0;
47:    if (isSettledDuringReview(accountId, startedEventId)) return 0;
48:    return 1;
49:  };
```

组合根也不再注入复原依赖（`src/server/main.js:83-91` 只注入 `identityAccounts` / `archiveEvents` / `archiveConfirmedOf`）。反证命令：

```text
rg -n "applyIdentityRestore" src/server/account-health src/server/main.js tests/integration/b12 tests/unit/b12
RG_EXIT=1
```

### 2.2 测试不再制造「archived 无事件」状态

r18 指出的 `945-archived-account-review.test.mjs` / `945-real-panel.test.mjs` 直写 `repo.updateAccount(..., {status:'archived'})` 已删除。两文件现在只通过 `writeBinding`、`requestArchive` 与生产 `PATCH` 建状态；`permanent` 只是从未归档的 `active` 账号，`manualArchived` 只是身份 `active` + 健康 `disabled`。反证命令：

```text
rg -n -g '945-*.test.mjs' 'repo\.updateAccount' tests/integration/b12 tests/unit/b12
RG_EXIT=1
```

新增 `tests/integration/b12/945-settle-has-no-identity-restore.test.mjs` 走生产 `PATCH {status:'archived', confirmArchive:true}`，断言同事务产生 `archive_confirmed`、复查 `{checked:0, restored:0}`、身份保持 `archived`、健康态不被写入、无平台探测、无 `archive_restored` 事件。

### 2.3 剩余判定是否可达

- `routes.js:46` `action !== 'unarchive'`：runner 只在 `src/server/account-health/probe-runner.js:128` 产 `action:'unarchive'`，该守卫恒假；无行为影响，列 W-01。
- `routes.js:47` `isSettledDuringReview`：在顺序批量中真实可达。A 先交付成功（decision 已入列），B 在途时用户确认 A，结算 A 时该守卫返回 0，`restored` 只计 B。独立探针 `node %TEMP%/b12-r19-probe-sequential.mjs` 实测：

```json
{
  "aBefore": { "status": "pending_archive", "health": "active" },
  "confirmStatus": 200,
  "review": { "checked": 2, "restored": 1 },
  "aAfter": { "status": "archived", "health": "active" },
  "bAfter": { "status": "pending_archive", "health": "active" },
  "archiveRestored": 0
}
```

`restored=1`（而非 2）证明 A 的 decision 被 `:47` 排除，故该守卫不是「仅测试可达」分支。r18 §4.2「该守卫同样无法为真」只对单账号路径成立，批量顺序路径可达。

## 3. 联动回归

```text
node --test --test-concurrency=1 tests/integration/b12/945-*.test.mjs tests/unit/b12/945-*.test.mjs
ℹ tests 13 / pass 13 / fail 0 / skipped 0 / duration_ms 8308.9431

node --test --test-concurrency=1 --test-reporter=tap <tests/unit/b12 + tests/integration/b12 共 54 个 .test.mjs>
1..84
# tests 84 / pass 84 / fail 0 / skipped 0 / duration_ms 45585.6333

node --test --test-concurrency=1 --test-reporter=tap   # 串行全量，输出 %TEMP%/b12-r19-full.tap
1..2328
# tests 2328 / pass 2327 / fail 0 / skipped 1 / duration_ms 365853.8234
EXIT=0
```

两个在途用例（均在 13/13 内）：`945 single 在途复查期间确认归档后不得写回 active`、`945 bulk 在途复查期间确认归档后不得写回 active`；两账号在途 `945 两账号批量复查：首账号在途确认归档后跳过写回，次账号正常恢复` 亦绿。

| 出口 | 命令 | 实际末行 / 结果 |
|---|---|---|
| 构建 | `node node_modules/vite/bin/vite.js build` | `✓ built in 17.32s`；`BUILD_EXIT=0` |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Name -match '12' -and $_.Length -gt 20000 }` | `count12=0` |
| 代码体积 | 代码扩展名扫描 `src,tests` | `CODE_FILES=1257 CODE_COUNT=0 MAX=19912` |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| B12 规则表 | `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`；`已实现 148 / 待依赖 3 / 未实现 11` |
| 读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1761` |
| 归属快照 | `node tools/export-contract.mjs --seqs 945 --out %TEMP%/b12-r19-contract.json` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20` |

## 4. 五项表态

1. **功能完整**：945 复原分支已删除（rg 零命中），测试不再直写无事件 `archived`；945 全量 13/13、B12 84/84、串行全量 2327 pass / 0 fail，seq 945 有新增生产路径用例与独立探针。
2. **模块化**：未新增 `extends`、未新增模块级可变状态；`archivedCheckState` 仍登记 `@state-holder archived-review`，读写限本工厂闭包；归属快照 `state=20` 与登记一致。
3. **禁止补丁套补丁**：改动是删除复原注入与测试直写状态，落回既有 `settleArchivedReview` / 组合根，无兼容层、覆写链或第二权威。
4. **禁止给不存在的东西加判定**：r18 点名的「archived 无事件」状态分支与复原注入已删除；剩余 `action !== 'unarchive'` 为无行为影响的重复守卫（W-01），不构成新的可达分支。
5. **必须留下良好的修改空间**：结算语义集中在 `settleArchivedReview` 一处，测试改用生产路径建状态；删除后调用面更窄，后续改动不再牵涉身份写回。

## WARNING

- **W-01 无行为影响的重复守卫**：`src/server/account-health/routes.js:46` 的 `action !== 'unarchive'` 恒假（`probe-runner.js:128` 只产 `unarchive`）。不影响结果，建议下次触碰时删除或把 runner 的 decision 类型收窄。
- **W-02 依赖默认分支仅测试可达**：`routes.js:28` 的 `if (!archiveEvents) return true;` 只在测试未注入 `archiveEvents` 时走到；生产 `src/server/main.js:89` 必注入。属配置默认分支，不是状态分支；建议把 `archiveEvents` 设为必填或注明测试专用。
- **W-03 交付说明与用例判别力**：`artifacts/B12/m2-832-matrix-r19.md` §1「两个真实可达判定」对 `:46` 不准确；新增 `945-settle-has-no-identity-restore.test.mjs` 在 r18 代码上也会通过（该 archived 账号 `health=active`，先被 `reviewableAccounts` 的 `disabled` 过滤排除），不是删除分支的红态判别。删除证据应以 `rg` 零命中 + 旧直写夹具移除为准。
- **W-04 UI 夹具使用不可产生状态**：`tests/unit/b12/945-ui-review-entry.test.mjs:28` 用 `status:'archived', archiveConfirmed:false`，生产不可产生；`isReviewable` 分支本身经 `active + disabled` 可达（`945-real-panel` 的 94501 已覆盖），故不构成「仅测试可达」分支，但夹具应改用真实状态。
- **W-05 死参数未清（沿用 r18 W-01）**：`src/server/account-health/probe-runner.js:109` 的 `ctx.onChecked?.(...)` 在 `src tests` 内仍零调用方；超出本轮范围，建议 B12 收口前删除或接线。
- **W-06 顺序批量观察（不阻断本轮）**：独立探针复现「A 先交付、B 在途时确认 A」时 A 为 `archived + active`（见 §2.3）。r17 二审 F-04 曾以 `disabled` 为期望；r18 已 PASS 的两账号用例只覆盖「确认发生在首账号交付前」的顺序，未覆盖此顺序。F-04 本轮不重开，留给 B12 收口裁定是否补测。
- **W-07 既存空白问题（沿用 r18 W-03）**：`git diff --check` 仍报 `src/server/library/rename-undo.js:94`、`src/web/waterfall/PreviewDialog.vue`、`tests/unit/platform/m7-negatives.test.js` 的空白问题；均不在 r19 改动文件内，不阻断。

M2_R19_FIRST_END: closed=1/1 fail=0 warn=7
