# B12 M2 整改 r18（945 批量复查逐账号判归档 / 832 无主分支）

seq=832,945；工作区原样整改；账目由主控回填；本报告只记录本轮三项阻断、定向绿态、技术出口与最高要求表态。

## §0 红态证据（整改前）

新增 `tests/integration/b12/945-inflight-archive-confirm-two-accounts.test.mjs`（首账号在途确认归档、次账号正常），
在现有生产代码上先跑红态：

```text
node --test tests/integration/b12/945-inflight-archive-confirm-two-accounts.test.mjs
✖ 945 两账号批量复查：首账号在途确认归档后跳过写回，次账号正常恢复
AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  actual: { checked: 2, restored: 1 }
  expected: { checked: 1, restored: 1 }
tests 1 / pass 0 / fail 1
```

根因：批量入口 `reviewableAccounts()` 在开工前用 `!isArchiveConfirmed(account.id)` 预筛，
首账号在复查在途才确认归档时无法从复查集合排除；`applyReviewDecisions` 为在途确认归档账号
执行健康状态回写，正是二审观察到的 `identity=archived, health=active`。

## §1 F-04 · 945 两账号批量复查逐账号判归档

- 红：`tests/integration/b12/945-inflight-archive-confirm-two-accounts.test.mjs` 整改前输出
  `actual={checked:2,restored:1} / expected={checked:1,restored:1}`（见 §0）。
- 改动：`src/server/account-health/routes.js`
  - `reviewableAccounts()` 只保留“健康状态 disabled”这一开工时事实，不再在开工前永久排除
    `isArchiveConfirmed`；已确认归档账号由 `isSettledDuringReview` 在进入探活前过滤；
  - `settleArchivedReview(accountId, action, startedEventId)` 是单账号与批量共用的唯一结算函数；
    写回前再次执行 `isSettledDuringReview`，在途确认归档者直接跳过写回、`restored` 不计数；
  - 批量 `checked` 只计实际进入探活的账号（`probe-runner.js` 的 `ctx.onChecked` 反馈），
    已确认归档者不发探活、不出现在 `checked`；
  - `applyIdentityRestore` 仅在 `accountOf(accountId)?.status === 'archived'` 时调用，
    `pending_archive + disabled` 正常复查仍只恢复健康状态，身份保持 `pending_archive`。
- 绿末行：

```text
node --test tests/integration/b12/945-inflight-archive-confirm-two-accounts.test.mjs
✔ 945 两账号批量复查：首账号在途确认归档后跳过写回，次账号正常恢复
ℹ tests 1 / pass 1 / fail 0
```

- 同族断言：`945-inflight-archive-confirm.test.mjs` 的 single/bulk 两账号行为
  （`checked=1, restored=0`、身份 `archived`、健康 `disabled`）仍绿；
  `945-archive-confirmed-bulk.test.mjs` 的预确认账号不发探活、身份/健康保留断言仍绿。

## §2 F-05 · 832 `rmdir-target` 正向分支无生产调用

- `rg -n "rmdir-target" src tests --glob '!node_modules'` → 退出码 1、零命中；
  生产调用方清单在 `src/server/library/renamer.js`，只有 `mkdir` / `move` /
  `rmdir-source` / `barrier` 四种 kind。
- 改动：`src/server/library/rename-undo.js` 删除 `applyOperation` 的正向 `rmdir-target`
  分支；`undoOperations` 仍保留 `rmdir-source` 的逆操作 `mkdir` 和 `mkdir` 的逆操作
  `rmdir`（`rmdir-source` 的非空源目录保留语义不变）。无新增兼容层、无未登记 kind 的正向分支。
- `tests/unit/b12/832-rmdir-outcome.test.mjs` 删除“测试构造 `rmdir-target`”的两条断言，
  改为直接核对生产调用方 `renamer.js` 的 kind 集合
  `['barrier','mkdir','move','rmdir-source']`；该测试只反证无主分支，不再制造无主分支。
- 绿末行：

```text
node --test tests/unit/b12/832-rmdir-outcome.test.mjs
ℹ tests 6 / pass 6 / fail 0
```

## §3 F-05（945 部分）· 不可达的健康复原分支

- 判据：健康复原只有 `src/server/account-health/routes.js` 的 `settleArchivedReview`
  一处入口（先 `isSettledDuringReview`、再 `accountOf(accountId)?.status === 'archived'`、
  最后调用注入的 `applyIdentityRestore`）。
- 改动：删除组合根与 945 用例中“调用方先查 `status === 'archived'` 再决定是否调用”
  的重复守卫（`src/server/main.js`、`tests/integration/b12/945-*.test.mjs`）；
  注入的 `applyIdentityRestore` 直接执行 `applyAccountChange(repo, id, { status:'active' })`。
- 反证：`rg -n "if \\(repo\\.getAccount\\(id\\)\\?\\.status === 'archived'\\)" src tests`
  零命中；`rg -n "state: 'active'" src/server/account-health/routes.js src/server/main.js`
  零命中。健康状态 `active` 的写回仍由 `probe-runner.js` → `deliverResult` → `recoverByProbe`
  的既有权威路径完成，未保留“以后可能用到”的复原分支。
- 证据：`945-archived-account-review.test.mjs` 与 `945-review-pending-disabled.test.mjs`
  在全部 945 定向用例中绿；见 §4。

## §4 技术出口（不含全量）

| 出口 | 命令 | 实际末行 / 结果 |
|---|---|---|
| F-04 红 | `node --test tests/integration/b12/945-inflight-archive-confirm-two-accounts.test.mjs`（整改前） | `fail 1`；`actual={checked:2,restored:1}` |
| F-04 绿 | `node --test tests/integration/b12/945-inflight-archive-confirm-two-accounts.test.mjs` | `tests 1 / pass 1 / fail 0` |
| F-05 832 红 | 删除 `rmdir-target` 前旧用例断言被删除、新反证用例未建立属结构红；整改后 | `tests 6 / pass 6 / fail 0` |
| 832 全部 | `node --test tests/unit/b12/832-*.test.mjs` | `tests 27 / pass 27 / fail 0` |
| 945 全部 | `node --test tests/integration/b12/945-*.test.mjs` | `tests 9 / pass 9 / fail 0` |
| 832+945 合并 | `node --test tests/unit/b12/832-*.test.mjs tests/integration/b12/945-*.test.mjs` | `tests 36 / pass 36 / fail 0` |
| 构建 | `node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" run build` | `✓ built in 16.75s`；`BUILD_EXIT=0` |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Name -match '12' -and $_.Length -gt 20000 }` | `count12=0` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,945 --out D:/tmp/b12-r18-contract.json` | `SNAPSHOT modules=434 seq=251/2 missing=0 state=20` |
| 832 反证 | `rg -n "rmdir-target" src tests --glob '!node_modules'` | 零命中，`RMDIR_TARGET_RG_EXIT=1` |

`git diff --stat`（本轮允许写文件与工作区合并视图；报告与新文件为未跟踪）：

```text
 src/server/account-health/probe-runner.js |  22 ++-
 src/server/account-health/routes.js       | 100 +++++++++++-
 src/server/library/rename-undo.js         | 103 +++++++++----
 src/server/library/renamer.js             | 243 ++++++++++++++++--------------
 src/server/main.js                        |  13 +-
 5 files changed, 329 insertions(+), 152 deletions(-)
?? artifacts/B12/m2-832-matrix-r18.md
?? tests/integration/b12/945-inflight-archive-confirm-two-accounts.test.mjs
```

说明：`renamer.js` 与 `rename-undo.js` 的较大差异为前序 r14—r17 工作区半成品，
本轮在 `rename-undo.js` 只删除正向 `rmdir-target` 分支；`renamer.js` 本轮未改。
未跑串行全量（依派单 §0）；账目由主控回填；不提交。

## §5 最高要求表态

1. **功能完整**：F-04 两账号批量在途归档有红→绿用例，832/945 定向 36/36 绿；
   seq 832 与 945 均有 `文件:行` 与用例名证据。
2. **模块化**：945 判定集中在 `settleArchivedReview`，832 操作日志语义集中在
   `rename-undo.js`；未新增 `extends`、未新增模块级可变状态；`@state-holder archived-review`
   仍是唯一复查节流状态持有者。
3. **禁止补丁套补丁**：三项整改均落回既有职责文件；无兼容层、无旁路、无后置迁移。
4. **禁止给不存在的东西加判定**：删除正向 `rmdir-target`、删除重复守卫与预确认误判；
   未新增无调用方公开面或不可达复原路径。
5. **必须留下良好的修改空间**：逐账号判定只在一处函数表达；kind 集合与生产调用方一致；
   同一事实不在调用方与域内重复表示。

seq=2/2 gate=PASS
