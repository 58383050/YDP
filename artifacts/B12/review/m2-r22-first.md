M2_R22_FIRST: PASS

# B12 M2 r22 一审增量（`archiveConfirmedSince` 整簇删除）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。本席只判本轮范围，不改码、不提交。

## §0 范围与候选

- 只判 945：`archiveConfirmedSince`／`currentEventId`／`startedEventId`／`archiveEvents` 整簇是否删净、有无替代分支、945 定向与 account-health 联动是否保持绿、全量门禁。
- 候选指纹（本席实测）：`src/server/account-health/routes.js` 8119 B / `B17A2705C96D92A47B7745CA121503F6`；`src/server/main.js` 19698 B / `2F71A6BBB5420B114300FD64CE30DBD1`；`tests/unit/b12/945-ui-review-entry.test.mjs` 4349 B / `50EE37E5BBE118BFF026ABAF2BCA1DD7`。三者 mtime 16:40:32—16:42:38，本席全部验证命令均在其后运行，证据与候选同源。
- 交付物：`artifacts/B12/m2-832-matrix-r22.md`（3728 B，末行 `seq=1/1 gate=PASS`）。
- 一审 r21 的 F-02（`rename-undo.js` `existedAsDirectory && EEXIST` 折叠）仍存在（`src/server/library/rename-undo.js:30,36-38`），本派单允许写清单不含该文件，本轮只核其登记状态，不判落码。

## §1 判定总览

| 项 | 结论 |
|---|---|
| 整簇已删、grep 零命中 | PASS |
| `main.js` 无未使用实参 | PASS |
| 无新增替代分支 | PASS |
| 945 定向与 account-health 联动保持绿 | PASS |
| 全量门禁（含 build／体积／四校验器／归属快照） | PASS |

## §2 删除点核验

| 删除点 | 位置 | 现状 |
|---|---|---|
| `archiveEvents` 入参 | `src/server/account-health/routes.js:12-15` | 已删，签名仅 `db, clock, publish, baseUrl, fetchGet, accountOf, identityAccounts, archiveConfirmedOf` |
| `archiveConfirmedSince` | 原 `routes.js:26-32` | 已删 |
| `currentEventId` | 原 `routes.js:41` | 已删 |
| 两处 `startedEventId` 局部 | 原 `routes.js:50,63` | 已删 |
| `isSettledDuringReview` | `routes.js:33` | 收敛为 `(accountId) => isArchiveConfirmed(accountId)` |
| 生产注入 | `src/server/main.js:83-90` | 注入 6 项（`db/clock/publish/accountOf/identityAccounts/archiveConfirmedOf`），全部被消费；无 `archiveEvents` |
| 消费方契约 | `src/server/account-health/probe-runner.js:121,139` | `ctx.isVoided?.()` 未改，行为面不变 |

`isArchiveConfirmed`（`routes.js:24`）是归档裁决的唯一入口；`reviewOne:35`、`reviewArchivedAccounts:53` 与两处 `isVoided`（`:43,:59`）均只经它取值，无第二套判定。

## §3 grep 反证

| 命令 | 实际结果 |
|---|---|
| `rg -n "archiveConfirmedSince\|startedEventId\|currentEventId\|archiveEvents" src tests` | 退出码 1，无输出 → `GREP_ZERO=1` |
| 仓库级复核 `rg -n <同四项> --glob "!artifacts/**" --glob "!_intake/**" --glob "!.git/**" .` | 退出码 1，无输出 → 无仓内其它调用方 |

## §4 用例

| 出口 | 命令 | 实际结果 |
|---|---|---|
| 945 定向 | `node --test --test-concurrency=1 --test-reporter=tap <tests/integration/b12/945-*.test.mjs + tests/unit/b12/945-*.test.mjs，11 文件>` | `1..15` / `# pass 15` / `# fail 0` / `duration_ms 10885` |
| account-health 联动 | `node --test --test-concurrency=1 --test-reporter=tap <tests/integration/account-health + tests/unit/account-health，9 文件>` | `1..122` / `# pass 122` / `# fail 0` / `duration_ms 5297` |
| b12 unit 全量 | 29 文件 | `# tests 47` / `# pass 47` / `# fail 0` |
| b12 integration 全量 | 26 文件 | `# tests 39` / `# pass 39` / `# fail 0` |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap`（输出 `%TEMP%/b12-r22-full.tap`） | `1..2330` / `# tests 2330` / `# pass 2329` / `# fail 0` / `# skipped 1` / `duration_ms 379910` / exit 0 |

注：派单写「945 定向 14 条」，实测 15 条——本轮新增 `945 归档复查裁决只由 isArchiveConfirmed 提供`（`tests/unit/b12/945-ui-review-entry.test.mjs:80`），比 r21 多 1 条；全量同步由 2329 增至 2330。属预期增量，非覆盖漂移。

## §5 门禁

| 出口 | 命令 | 实际结果 |
|---|---|---|
| 构建 | `npm run build` | `✓ built in 15.99s` / `BUILD_EXIT=0`（仅 Sass 旧接口与 >500 kB chunk 警告） |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Name -match '12' -and $_.Length -gt 20000 }` | `COUNT12=0` |
| 全量体积 | 同式不限 `12`，限 12 类扩展名 | `CODE_COUNT=0` |
| 校验器 | `verify-batch-plan` / `verify-schedule` / `verify-batch-table B12` / `verify-readers` | `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B12`、`PASS ZERO-READER keys=1761` |
| 归属快照 | `node tools/export-contract.mjs --seqs 945 --out %TEMP%/b12-r22-contract.json` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20` / `CONTRACT_EXIT=0`；`stateHolders` 20 项，`src/server/account-health/routes.js:19`（archived-review）在册 |

## §6 五项表态

- **功能完整**：整簇删除有 grep 反证与逐点位置；945 定向 15 条、联动 122 条、全量 2330 条均 0 fail，证据可复跑。PASS。
- **模块化**：未新增 `extends`、未新增模块级可变状态（`archivedCheckState` 为在册 `@state-holder`，`routes.js:19`），依赖方向未变（本域仍不 import identity）。PASS。
- **禁止补丁套补丁**：删除落回既有职责，无覆写、无兼容层、无新增旁路；同一裁决只剩 `isArchiveConfirmed` 一条权威实现。PASS。
- **禁止给不存在的东西加判定**：不可达的 `archiveEvents = null` 分支与两处 `startedEventId` 一并消失，未新增无调用方的公开面。PASS。
- **必须留下良好的修改空间**：业务侧已收敛为单点；余下 4 条 WARNING 属表示层冗余与测试耦合，未构成业务规则二次表示，见 §7。

## §7 WARNING

- **W-01 · 别名三层（非阻断）**：`routes.js:33` 的 `isSettledDuringReview` 已是 `isArchiveConfirmed` 的纯别名，两处调用又包一层 `(accountId) => isSettledDuringReview(accountId)`（`:43,:59`）。保留别名是为 `isVoided` 契约命名，可接受；但箭头包装可直接传 `isSettledDuringReview`，减少一层同一布尔的表示。建议下一轮顺手收敛，不阻断。
- **W-02 · 新用例以源码文本断言（非阻断，同 r21 W-02 类）**：`tests/unit/b12/945-ui-review-entry.test.mjs:89-91` 读 `routes.js` 文本并正则断言 `const isSettledDuringReview = … isArchiveConfirmed(accountId)`。这钉住了内部实现行：日后把别名内联（即 W-01 的收敛）会先撞测试，属「同一代码事实第二处表示」。建议改为断言行为（如注入 `archiveConfirmedOf` 后观察 `reviewArchivedAccounts` 不再复查该账号），或只保留 `doesNotMatch` 反向断言。
- **W-03 · 死标识符以码点编码绕过 grep（非阻断）**：同一用例把 4 个已删标识符以 `String.fromCodePoint(...)` 拼出（`:92-100`），使 `rg` 零命中成立但仓库内仍以数字形式保存了这些名字。删除本身已由本席读文件确认（§2），故不阻断；但「grep 零命中」作为证据的强度被该用例自身削弱，建议在用例注释里写明这一点，或把该守卫移到构建期检查。
- **W-04 · `main.js` 体积余量 302 B（非阻断，风险预警）**：`src/server/main.js` 19698 B，距 20000 B 仅 302 B。本轮删除净减后仍逼近阈值，下一次向组合根追加注入即可能触发 pre-commit 拒绝；按「编码前按功能预拆」，建议 B12 后续里程碑把组合根按域再切一刀，而不是等到超限。
- **W-05 · 构建诊断沿旧（非阻断）**：Sass 旧接口弃用与单 chunk >500 kB 警告仍在，构建正常退出。

M2_R22_FIRST_END: closed=1/1 fail=0 warn=5
