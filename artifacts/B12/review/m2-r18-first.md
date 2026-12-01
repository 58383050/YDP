M2_R18_FIRST: FAIL

# B12 M2 r18 一审增量 · F-04 / F-05

候选＝当前工作区（HEAD `797ed3b` ＋ 未提交 r18 改动），按实际代码、用例与门禁审核。
独立日志：`%TEMP%/b12-r18-full.tap`（串行全量）、`%TEMP%/b12-r18-gates.log`（构建/体积/校验器）、
`%TEMP%/b12-r18-probe/reachability.mjs`（945 复原分支可达性探针）。
本轮只写本报告；未改源码、用例、账目或其他 artifacts；未提交。

## 1. 判定表

| 项 | 判定 | 独立证据 |
|---|---|---|
| F-04 · 945 两账号批量首账号在途确认归档 | **PASS** | `945-inflight-archive-confirm-two-accounts.test.mjs` 1/1 绿；945 全量 9/9；单账号与单账号批量不回退 |
| F-05 · 832 `rmdir-target` 正向分支 | **PASS** | `rg -n "rmdir-target" src tests` 零命中；`applyOperation` 只余 mkdir / rmdir-source / move；832 全量 27/27 |
| F-05 · 945 不可达复原分支 | **FAIL** | 复原分支仍只由测试直写 `repo.updateAccount(status:'archived')` 的状态到达；生产唯一归档写者同事务写 `archive_confirmed`，该账号永远被 `isSettledDuringReview` 排除 |

F-05 按整项计：832 半边闭合，945 半边未闭合，故 F-05 不闭合。

## 2. F-04 · PASS

### 2.1 用例与实测

```text
node --test --test-concurrency=1 tests/integration/b12/945-inflight-archive-confirm-two-accounts.test.mjs
✔ 945 两账号批量复查：首账号在途确认归档后跳过写回，次账号正常恢复 (197.8746ms)
ℹ tests 1 / pass 1 / fail 0
```

该用例在平台请求在途时对首账号执行 `PATCH {status:'archived', confirmArchive:true}`，
随后断言 `{checked:2, restored:1}`、首账号 `identity=archived / health=disabled`、
次账号 `identity=pending_archive / health=active`、`archive_restored` 事件数为 0
（`tests/integration/b12/945-inflight-archive-confirm-two-accounts.test.mjs:123-128`）。

### 2.2 代码路径

- 批量入口在开工时按 `isSettledDuringReview` 预筛，并把同一判定作为 `isVoided` 传入：
  `src/server/account-health/routes.js:75-82`。
- 探活在写回前先查 `isVoided`，命中即只留 `voided` 轨迹、不调用 `deliverResult`：
  `src/server/account-health/probe-runner.js:119-122`；成功结果再经 `deliverResult`
  的版本判定后才进入 `decisions`：同文件 `:123-128`。
- 结算处再次按 `isSettledDuringReview` 跳过，且只对 `status='archived'` 调身份复原：
  `src/server/account-health/routes.js:45-51`。
- 单账号入口与批量共用同一 `settleArchivedReview`：`routes.js:52-70`。

### 2.3 回归

```text
node --test --test-concurrency=1 tests/integration/b12/945-*.test.mjs
ℹ tests 9 / pass 9 / fail 0
```

含 `945-inflight-archive-confirm.test.mjs` 的 single/bulk 两条（`checked=1, restored=0`、
身份 `archived`、健康 `disabled`、零 `archive_restored`）与
`945-archive-confirmed-bulk.test.mjs` 的预确认账号不发探活断言，均绿。

## 3. F-05 · 832 半边 PASS

- `rg -n "rmdir-target" src tests` → 退出码 1、零命中；工作区已无该 kind。
- `src/server/library/rename-undo.js:21-72`：`applyOperation` 只显式处理 `mkdir`
  （`:22-45`）、`rmdir-source`（`:46-64`），其余走 `move`（`:65-71`）；
  无 `rmdir-target` 正向分支。
- 生产调用方 `src/server/library/renamer.js:68-77,277-295` 只提交
  `mkdir / move / rmdir-source`；`barrier` 在 `:281` 直接入日志、不经 `applyOperation`。
- `tests/unit/b12/832-rmdir-outcome.test.mjs:91-99` 核对 kind 集合；
  `node --test --test-concurrency=1 tests/unit/b12/832-*.test.mjs` → `tests 27 / pass 27 / fail 0`。

## 4. F-05 · 945 半边 FAIL

### 4.1 生产唯一归档写者必写 `archive_confirmed`

```text
src/server/identity/binding.js:239-245
239: export function archiveAccount(repo, accountId, { confirmed = false } = {}) {
243:     repo.updateAccount(accountId, { status: 'archived' });
245:     repo.addEvent('archive_confirmed', `account:${accountId}`, `artist:${account.artist_id}`);
```

`rg -n "archived" src/server --glob '!*.json' | Select-String status` 只得到四处：
`db/migrations/001_identity.sql:27`（CHECK 约束）、`identity/repository.js:11`（读过滤）、
`identity/binding.js:243`（唯一写者）、`account-health/routes.js:49`（读判断）。
即生产路径上 `status='archived'` ⇒ 同事务存在 `archive_confirmed` 事件。

### 4.2 复原分支被前置判定永久排除

```text
src/server/account-health/routes.js:42-50
42:   const isSettledDuringReview = (accountId, startedEventId) => (
43:     archiveConfirmedSince(accountId, startedEventId) || isArchiveConfirmed(accountId)
44:   );
45:   const settleArchivedReview = (accountId, action, startedEventId) => {
46:     if (action !== 'unarchive') return 0;
47:     if (isSettledDuringReview(accountId, startedEventId)) return 0;
48:     const account = accountOf(accountId);
49:     if (account?.status === 'archived') applyIdentityRestore(accountId);
50:     return 1;
```

生产组合根把 `isArchiveConfirmed` 定义为“存在任一 `archive_confirmed` 事件”
（`src/server/main.js:89-91`）。因此任何生产创建的 `archived` 账号在 `:47` 即返回 0，
`:49` 的 `applyIdentityRestore` 在生产路径上不可达。

同一 `:47` 判定还是调用方已保证的不变量之重复校验：
批量入口 `:75-76` 已排除 settled，探活 `probe-runner.js:119-122` 又在返回 decision 前
排除在途作废者；从探活返回到 `:84-86` 结算之间没有 `await`，decision 不可能在结算时
新变为 settled。该守卫同样无法为真。

### 4.3 运行时探针

`%TEMP%/b12-r18-probe/reachability.mjs`：`prod` 走生产路径
（`pending_archive` → `archived + confirmArchive`），`direct` 走用例的直写路径
（`repo.updateAccount(..., {status:'archived'})`，无事件）；两者健康均为 `disabled`。

```text
prod status/confirmed archived true
direct status/confirmed archived false
bulk {"checked":1,"restored":1}
restoredCalls [2] prod= 1 direct= 2
after prod archived disabled
after direct active active
```

生产创建的归档账号未被复查、未被复原；唯一进入 `applyIdentityRestore` 的是无事件直写的
`direct` 账号。即：复原分支只在“测试制造的、产品无法产生的状态”上运行。

### 4.4 唯一覆盖该分支的用例也在制造该状态

`tests/integration/b12/945-archived-account-review.test.mjs:37-43` 对 `permanent` 与
`manualArchived` 都直接调用 `repo.updateAccount(..., {status:"archived"})`，没有经过
`archiveAccount` / `confirmArchive`，因此两账号都没有 `archive_confirmed` 事件；
`:42-43` 的 `manualArchived` 正是唯一走到 `applyIdentityRestore` 的路径。
产品 API 的 `archived` 只能经 `binding.js:269-271` → `archiveAccount` 产生，必带事件
（`binding.js:245`），无法复现该测试状态。

结论：r17 点名的“945 不可达复原分支”没有被删除，也没有获得真实生产调用方；它被移入
`settleArchivedReview` 后仍被 `isSettledDuringReview` 永久排除。F-05 的 945 半边未闭合。

整改方向（供执行席选择，不代替设计）：要么删除 `routes.js:49` 的复原分支与该测试直写状态，
让 GM-238 只由 `pending_archive + disabled` 的健康复原承担；要么给出真实生产状态并去掉
`:47` 的重复守卫。二者只能选一，不能保留“仅测试可达”的分支。

## 5. 联动回归与技术出口

| 出口 | 命令 | 实际末行 / 结果 |
|---|---|---|
| 832 全部 | `node --test --test-concurrency=1 tests/unit/b12/832-*.test.mjs` | `tests 27 / pass 27 / fail 0` |
| 945 全部 | `node --test --test-concurrency=1 tests/integration/b12/945-*.test.mjs` | `tests 9 / pass 9 / fail 0` |
| B12 全量 | `node --test --test-concurrency=1 <unit/b12 + integration/b12 共 53 个 test.mjs>` | `tests 83 / pass 83 / fail 0` |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap`（输出 `%TEMP%/b12-r18-full.tap`） | `1..2327`；`tests 2327 / pass 2326 / fail 0 / skipped 1`；`duration_ms 366120`；exit 0 |
| 构建 | `node node_modules/vite/bin/vite.js build` | `✓ built in 17.04s`；`BUILD_EXIT=0` |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Name -match '12' -and $_.Length -gt 20000 }` | `count12=0` |
| 代码体积 | 代码扩展名扫描 `src,tests` | `SCANNED=1256 CODE_COUNT=0 MAX=19912` |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| B12 规则表 | `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`；`已实现 148 / 待依赖 3 / 未实现 11` |
| 读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1761` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,945 --out %TEMP%/b12-r18-contract.json` | `SNAPSHOT modules=434 seq=251/2 missing=0 state=20` |

补充：不加扩展名过滤时 `src,tests` 有 2 个 >20000 B 文件，均为数据 JSON
（`src/server/tag-cn.json` 388749 B、`src/server/pinyin-table.json` 266981 B），
不在 pre-commit 的代码扩展名名单内；代码文件仍为 `CODE_COUNT=0`。

## 6. 五项表态

1. **功能完整**：F-04 有两账号在途归档红→绿用例与 945 全量 9/9；F-05 的 832 半边有零命中与
   27/27。F-05 的 945 半边仍无生产可达路径，故本轮不能判 PASS。
2. **模块化**：未新增 `extends`、未新增模块级可变状态；945 判定集中在
   `settleArchivedReview`，832 操作日志语义集中在 `rename-undo.js`。但不可达分支与死参数
   属于第 4 项问题。
3. **禁止补丁套补丁**：两项改动均落回既有职责文件，无兼容层、无覆写链；但把不可达分支
   从 Set 移到 `settleArchivedReview` 只是位置变化，未消除不可达性。
4. **禁止给不存在的东西加判定、校验**：**不成立**。`routes.js:49` 的复原分支只在
   “产品无法产生的 `archived` 无事件状态”上可达；`routes.js:47` 与
   `probe-runner.js:109` 的 `ctx.onChecked` 均无真实运行路径/调用方。
5. **必须留下良好的修改空间**：945 的结算入口单一、832 的 kind 集合与生产一致，方向正确；
   但残留的不可达分支与制造该状态的测试会误导后续维护，需按第 4 节整改。

## WARNING

- **W-01 死参数与账目描述不符**：`src/server/account-health/probe-runner.js:109`
  `ctx.onChecked?.(...)` 在 `src tests` 内零调用方（`rg -n "onChecked" src tests` 只命中该行）；
  `m2-832-matrix-r18.md` §1 却称批量 `checked` 由 `ctx.onChecked` 反馈，
  实际 `routes.js:88` 返回 `reviewable.length`。该参数应删除或接线，矩阵说明需改为实际实现。
- **W-02 红态证据与交付用例不一致**：`m2-832-matrix-r18.md` §0 写红态
  `actual={checked:2,restored:1} / expected={checked:1,restored:1}`，但交付用例
  `945-inflight-archive-confirm-two-accounts.test.mjs:123` 断言 `{checked:2,restored:1}`
  （本席实测绿）。按交付用例无法复现“expected checked:1”的红态；红态证据需按最终用例重录。
- **W-03 行尾空行**：`git diff --check` → `src/server/library/rename-undo.js:94: new blank line at EOF.`
  （r17 W-02 遗留，未阻断）。
- **W-04 832 反证用例的覆盖面**：`tests/unit/b12/832-rmdir-outcome.test.mjs:97-98` 用正则抓
  `renamer.js` 源码里的 `kind:` 字面量，并未直接断言 `applyOperation` 的分支集合；
  经 spread 或他模块产生的 kind 不会被该断言发现。当前真正的守卫是
  `rg -n "rmdir-target" src tests` 零命中。

M2_R18_FIRST_END: closed=1/2 fail=1 warn=4
