# B12 M2 整改 r20：945 批量写回时点 / 不可达判定

seq=945。按二审 r19 的 F-04、F-05 整改；账目由主控回填，本轮不提交。

## §1 F-04 · 批量复查逐响应写回

### 根因与改法

- 原实现 `src/server/account-health/probe-runner.js` 在每次响应分类成功后立即调用 `deliverResult`，身份侧归档判定发生在结算处，无法撤回已经发出的健康写回。
- 现于 `checkArchivedAccounts` 增加 `ctx.batch` 契约：批量模式把成功响应记录为 `pendingWrites`，所有响应收齐后统一结算；结算前逐账号经 `ctx.isVoided` 复核归档，命中则既不写健康、也不产生 `decision`。单账号模式不传 `batch`，仍是响应到达即判定、即写回。
- 入口在 `src/server/account-health/routes.js:76-80` 对批量调用传 `batch: true`；单账号入口 `routes.js:55-60` 不变。
- 权威实现位置：`src/server/account-health/probe-runner.js:101-150`、`src/server/account-health/routes.js:45-83`。

### 新增用例与红→绿

新增 `tests/integration/b12/945-bulk-deferred-health-write.test.mjs`：两账号批量，独立放行首响应；待第二请求到达后确认首账号归档，再放行第二响应。断言首账号在统一结算前版本不变（`healthWrites=0` 等价证据），最终 `identity=archived, health=disabled`；次账号健康恢复且版本 +1；`checked=2 restored=1`。

红态（整改前，`node --test --test-concurrency=1 tests/integration/b12/945-bulk-deferred-health-write.test.mjs` 末行）：

```text
ℹ tests 1
ℹ pass 0
ℹ fail 1
AssertionError [ERR_ASSERTION]: 首响应放行后，批量统一结算前不得写回健康态
2 !== 1
```

绿态（整改后，同命令末行）：

```text
ℹ tests 1
ℹ pass 1
ℹ fail 0
```

原有 `945-inflight-archive-confirm-two-accounts.test.mjs`（首响应到达前确认归档）同批复跑保持绿。

## §2 F-05 · `action !== 'unarchive'` 不可达判定

`probe-runner.js` 唯一 `decisions.push` 固定写 `{ action: 'unarchive' }`，无其他写入路径。`settleArchivedReview` 已删除 `action` 参数与恒假判定，直接消费 `decisions`；批量恢复计数仍保留真实可达的 `isSettledDuringReview` 判定（`src/server/account-health/routes.js:42-47`），用于排除复查开始后确认归档的账号。

反证：`rg -n "action !== 'unarchive'" src/server/account-health` 退出码 1、零命中；`decisions` 的消费点只剩 `routes.js:61-64` 与 `routes.js:82-84`。

## §3 技术出口表

| 出口 | 命令 | 实际末行 / 结果 |
|---|---|---|
| 新用例红→绿 | `node --test --test-concurrency=1 tests/integration/b12/945-bulk-deferred-health-write.test.mjs` | 红 `tests 1 / pass 0 / fail 1`；绿 `tests 1 / pass 1 / fail 0` |
| 945 定向（含真实 Chrome） | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-*.test.mjs tests/unit/b12/945-*.test.mjs` | `1..14`、`# tests 14`、`# pass 14`、`# fail 0`，含 `945-archive-confirmed real Chrome review preserves user-confirmed archive` |
| 构建 | `node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" run build` | `✓ built in 16.09s`，`exit 0` |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Name -match '12' -and $_.Length -gt 20000 }` | `count12=0` |
| 归属快照 | `node tools/export-contract.mjs --seqs 945 --out D:/tmp/b12-r20-contract.json` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20`，`CONTRACT_EXIT=0` |

定向用例全集：10 个 `tests/integration/b12/945-*.test.mjs` 加 1 个 `tests/unit/b12/945-*.test.mjs`，共 14 条测试（单文件内含多场景）。

`git diff --stat`（本轮两个目标源文件；仓库其余改动属既有工作区，不在本轮范围）：

```text
 src/server/account-health/probe-runner.js | 38 ++++++++++++++++-------
 src/server/account-health/routes.js       | 98 +++++++++++++++++++++++++++++++++++-
 2 files changed, 128 insertions(+), 8 deletions(-)
```

新增（未跟踪）用例：`tests/integration/b12/945-bulk-deferred-health-write.test.mjs`，144 行，SHA-256 `A1D0E72902FBA37AF70F64D942906B9715E36AA27430AB247B5679F783BF319C`。两个源文件 SHA-256 分别为 `6D114E7AAA6399F87437ED8EAB04FD1E221332A1F74729072EE38F4EC2ABC7C4`、`0039B7DFF9AE52A1823120EDC23AEF714D1EC9FBD0D4E36C7016598F5264EDF2`。

## §4 最高要求表态

- **功能完整**：F-04、F-05 均落到源文件与用例，逐条有命令与实际输出；seq=945 定向 14/14。
- **模块化**：仅通过现有 `ctx` 契约扩展 `batch` 回调，未新增 `extends`、未新增模块级可变状态；领域逻辑仍在 account-health 内，测试可脱离 UI。
- **禁止补丁套补丁**：健康写回时点改在原有 `deliverResult` 权威路径，未加覆写或旁路；不可达判定直接删除。
- **禁止给不存在的东西加判定、校验**：删除恒假 `action !== 'unarchive'`；`batch` 参数有真实批量调用方，归档复核有生产写入路径。
- **必须留下良好的修改空间**：写回时点集中在 `checkArchivedAccounts` 一处；结算判定集中在 `settleArchivedReview` 一处；同一事实不重复表示。

seq=1/1 gate=PASS
