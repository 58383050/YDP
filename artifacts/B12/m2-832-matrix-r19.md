# B12 M2 整改 r19：945 不可达复原分支

seq=945；按 r18 一审 F-05 的 945 半边整改。账目由主控回填；本轮不提交。

## §1 一审引用与删除点

- 依据 `artifacts/B12/review/m2-r18-first.md` §4：生产唯一归档写者 `src/server/identity/binding.js:239-251` 在同事务写 `status='archived'` 与 `archive_confirmed`；任何生产创建的归档账号都会被 `isSettledDuringReview` 排除，原 `routes.js:49` 的 `applyIdentityRestore` 分支只能通过测试直接写库到达。
- 删除点：
  - `src/server/account-health/routes.js`：服务工厂移除 `applyIdentityRestore` 注入，`settleArchivedReview` 只保留 `action !== 'unarchive'` 与 `isSettledDuringReview` 两个真实可达判定，不再读取账号身份状态，不再触发身份复原。
  - `src/server/main.js`：组合根不再注入 `applyIdentityRestore`。
  - `tests/integration/b12/945-archived-account-review.test.mjs` 与 `tests/integration/b12/945-real-panel.test.mjs`：删除直接写 `status:'archived'` 且无 `archive_confirmed` 事件的 `permanent` / `manualArchived` 夹具；断言改为健康域恢复、身份状态不被复查改写。
  - 全部 945 集成用例：删除不再存在的 `applyIdentityRestore` 注入键。
- 新增 `tests/integration/b12/945-settle-has-no-identity-restore.test.mjs`：走生产 `PATCH {status:'archived', confirmArchive:true}`，断言同事务产生 `archive_confirmed`，复查 `checked=0/restored=0`，身份保持 `archived`、健康状态不被写入、无平台探测、无 `archive_restored` 事件。

## §2 删除后可达性反证（grep）

```text
rg -n "applyIdentityRestore" src/server/account-health src/server/main.js tests/integration/b12 tests/unit/b12
(no matches)
RG_EXIT=1

rg -n -g '945-*.test.mjs' 'repo\.updateAccount' tests/integration/b12 tests/unit/b12
(no matches: no test writes account status directly)
RG_EXIT=1

rg -n "isSettledDuringReview|settleArchivedReview|action !== 'unarchive'" src/server/account-health/routes.js
43:  const isSettledDuringReview = (accountId, startedEventId) => (
45:  const settleArchivedReview = (accountId, action, startedEventId) => {
46:    if (action !== 'unarchive') return 0;
47:    if (isSettledDuringReview(accountId, startedEventId)) return 0;
48:    return 1;
```

反证说明：生产 `archived` 必然由 `archiveAccount` 写 `archive_confirmed`，`isArchiveConfirmed` 在批量入口预筛与结算处排除；测试中不再存在“无事件 archived”夹具。结算函数仅依据 `unarchive` 决策与 `archive_confirmed` 事件计数，没有仅测试可达的状态分支。

## §3 945 用例绿态

```text
node --test --test-concurrency=1 tests/integration/b12/945-*.test.mjs tests/unit/b12/945-*.test.mjs
✔ 945-archive-confirmed bulk review keeps user-confirmed archive (207.3793ms)
✔ 945-archive-confirmed real Chrome review preserves user-confirmed archive (1615.7549ms)
✔ 945-archive-confirmed after manual disable keeps user-confirmed archive (176.7771ms)
✔ 945 复查只处理人工停用账号：健康域恢复，身份状态不被复查改写，UI 入口经复查 (199.2699ms)
✔ 945 两账号批量复查：首账号在途确认归档后跳过写回，次账号正常恢复 (170.7537ms)
✔ 945 single 在途复查期间确认归档后不得写回 active (164.4591ms)
✔ 945 bulk 在途复查期间确认归档后不得写回 active (108.7894ms)
✔ 945 复查只处理人工停用账号：健康域恢复，身份状态不被复查改写，UI 入口经复查 (198.8422ms)
✔ 945 pending_archive + disabled 同时显示恢复与复查入口，永久注销不显示复查 (192.2207ms)
✔ 945 复查结算不保留身份复原分支：生产归档账号带归档确认事件且不进入复查 (153.4178ms)
✔ 945 已归档账号的恢复入口走复查，不直写 active (38.7187ms)
✔ 945 待归档确认仍走既有拒绝归档决定，不误用复查入口 (13.33ms)
✔ 945 archiveConfirmed account has no review button even when health is disabled (1.3884ms)
ℹ tests 13
ℹ pass 13
ℹ fail 0
```

在途两用例分别为 “945 single/bulk 在途复查期间确认归档后不得写回 active”，均保持绿。

## §4 技术出口

| 出口 | 命令 | 实际末行 / 结果 |
|---|---|---|
| 945 用例 | `node --test --test-concurrency=1 tests/integration/b12/945-*.test.mjs tests/unit/b12/945-*.test.mjs` | `tests 13 / pass 13 / fail 0` |
| 构建 | `node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" run build` | `✓ built in 18.10s`；`BUILD_EXIT=0` |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Name -match '12' -and $_.Length -gt 20000 }` | `count12=0` |
| 归属快照 | `node tools/export-contract.mjs --seqs 945 --out D:/tmp/b12-r19-contract.json` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20`；`CONTRACT_EXIT=0` |

`git diff --stat`（已跟踪文件，本轮相关范围）：

```text
 src/server/account-health/routes.js | 98 +++++++++++++++++++++++++++++++++++--
 src/server/main.js                  | 12 ++++-
 2 files changed, 106 insertions(+), 4 deletions(-)
```

`tests/integration/b12/` 整体为未跟踪目录，`git diff --stat` 不计入；本轮相关测试文件字节数：

```text
   5160  945-archive-confirmed.test.mjs
   5325  945-archive-confirmed-bulk.test.mjs
   5024  945-archive-confirmed-chrome.test.mjs
   6374  945-archived-account-review.test.mjs
   5482  945-inflight-archive-confirm.test.mjs
   5260  945-inflight-archive-confirm-two-accounts.test.mjs
   7685  945-real-panel.test.mjs
   5175  945-review-pending-disabled.test.mjs
   4212  945-settle-has-no-identity-restore.test.mjs
```

五项表态：① 功能完整——945 全量 13/13，生产归档路径反证用例落盘；② 模块化——未新增 `extends`、未新增模块级可变状态，判定集中在 `settleArchivedReview`；③ 无补丁套补丁——删除原有不可达分支与专用注入，不新增兼容层；④ 无不存在判定——删去身份状态读取、复原注入与测试专用无事件归档状态；⑤ 修改空间——结算语义单点表示，夹具不再制造生产无法产生的状态。

seq=1/1 gate=PASS
