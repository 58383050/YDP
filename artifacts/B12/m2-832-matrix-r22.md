# B12 M2 整改 r22（删除 archiveConfirmedSince 整簇）

## §1 一审引用

- 派单判据：`artifacts/dispatch/B12-m2-832-matrix-r22.md`。
- 一审报告：`artifacts/B12/review/m2-r21-first.md`，首行 `M2_R21_FIRST: FAIL`，末行 `M2_R21_FIRST_END: closed=0/2 fail=2 warn=3`。
- **F-01（本轮处理）**：`archiveConfirmedSince(a, s)` 首行即 `if (!archiveConfirmedOf(a)) return false;`，故 `archiveConfirmedSince || isArchiveConfirmed` 恒等于 `isArchiveConfirmed`；`startedEventId`、`currentEventId`、`archiveEvents` 参数对输出无影响。
- **F-02（登记，不在本轮写入）**：`src/server/library/rename-undo.js` 的 `existedAsDirectory && EEXIST` 折叠无真实生产写入点。本派单 `MUTATE` 与「允许写」清单均不含该文件，故未越权改码；按要求在此列出并交主控另派处理。
- 派单首行五项原文照抄已核验通过；本轮只改允许清单内文件，不提交、不回填账目。

## §2 删除点与 grep 反证

| 删除点 | 文件与位置 | 处置 |
|---|---|---|
| `archiveEvents` 参数 | `src/server/account-health/routes.js` `createAccountHealthServices` 入参 | 删除 |
| `archiveConfirmedSince` 整函数 | `src/server/account-health/routes.js` | 删除 |
| `currentEventId` 整函数 | `src/server/account-health/routes.js` | 删除 |
| 两处 `startedEventId` 局部 | `src/server/account-health/routes.js` `reviewOne` / `reviewArchivedAccounts` | 删除 |
| `isSettledDuringReview` | `src/server/account-health/routes.js` | 收敛为 `(accountId) => isArchiveConfirmed(accountId)` |
| 生产未用实参 | `src/server/main.js` 组合根注入 | 删除 `archiveEvents` 注入 |
| 测试未用实参 | 4 个 `tests/integration/b12/945-*.test.mjs` 服务工厂 | 删除 `archiveEvents` 注入 |
| `probe-runner.js` | `src/server/account-health/probe-runner.js` | 全文无该簇引用，未作改动 |

可执行反证：`tests/unit/b12/945-ui-review-entry.test.mjs` 新增用例 `945 归档复查裁决只由 isArchiveConfirmed 提供`，断言 `isSettledDuringReview` 仅调用 `isArchiveConfirmed`，且服务源码与生产组合根不含被删标识符；标识符由码点重建，避免源码二次表示。

grep 反证（`rg -n "archiveConfirmedSince|startedEventId|currentEventId|archiveEvents" src tests`）：退出码 1，无输出 → `GREP_ZERO=1`。

## §3 用例绿态

命令（20 个文件）：`node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-*.test.mjs tests/unit/b12/945-*.test.mjs tests/integration/account-health tests/unit/account-health`

```text
TEST_FILES=20
1..137
# tests 137
# pass 137
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 15676.917
EXIT=0
```

## §4 技术出口

| 出口 | 命令 | 实际结果 |
|---|---|---|
| 构建 | `node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" run build` | `✓ built in 16.68s`、`BUILD_EXIT=0` |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Name -match '12' -and $_.Length -gt 20000 }` | `COUNT12=0` |
| 归属快照 | `node tools/export-contract.mjs --seqs 945 --out D:/tmp/b12-r22-contract.json` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20`、`CONTRACT_EXIT=0` |
| grep 反证 | `rg -n "archiveConfirmedSince|startedEventId|currentEventId|archiveEvents" src tests` | `GREP_ZERO=1` |

`git diff --stat`（当前工作树累计，相对 HEAD）：

```text
 88 files changed, 8700 insertions(+), 3785 deletions(-)
```

本轮增量仅涉及 `src/server/account-health/routes.js`、`src/server/main.js`、4 个 945 集成用例与 `tests/unit/b12/945-ui-review-entry.test.mjs`；`probe-runner.js` 因无该簇引用未改。

seq=1/1 gate=PASS
