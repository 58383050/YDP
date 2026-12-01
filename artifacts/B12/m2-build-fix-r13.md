# B12 M2 整改 r13（832 兜底清理 / 945 确认归档不可复活 + 跨域写入）

判据源：`artifacts/B12/review/m2-r12-second.md` 末行 `M2_R12_SECOND_END: closed=2/4 fail=3 warn=5`；884、907 保持已闭合。

## F-01 · 832 上层已保证的不变量仍被兜底

- 二审引用：F-01 定位 `src/server/library/renamer.js:134–143` 是唯一成功返回，`allMoves/sourceDirs/targetDirs` 均为数组；`:208–215` 按原值保存后，`:219` 仍有 `prior.moves ?? []` 与 `prior.moves?.length ?? 0`；`:26` 的 `targetDirs = []` 默认值已失去触发路径。
- 根因：上层 `applyNameOrderRenames` 在 `completed.push` 时写入 `result.allMoves/result.sourceDirs/result.targetDirs`，成功返回保证三者为数组。回滚代码仍按“可能缺失/可能非数组”做兜底，属于给上层已保证的不变量重复校验（最高要求 4）。
- 改动：`src/server/library/renamer.js:26` 删除 `targetDirs = []` 默认值，改为 `function removeEmptyTargets(fsOps, targetDirs)`；`src/server/library/renamer.js:219` 改为 `undoMoves(fsOps, prior.moves, prior.moves.length, prior.sourceDirs)`；`src/server/library/renamer.js:220` 继续使用 `prior.targetDirs`，`src/server/library/renamer.js:223` 继续使用 `prior.moves`。
- 红态：二审在该类兜底被破坏时给出 `832-repo-red.tap` / `832-independent-red.tap` 等单点注入红态（详情见 `artifacts/B12/review/m2-r12-second.md`）。本轮不重新制造不可达兜底；以静态反证证明该路径无残余。
- 绿态：`tests/unit/b12/832-*.test.mjs` 12/12 通过；`node --test --test-concurrency=1 --test-reporter=tap <12 个 832 用例>` 末行 `pass 12 / fail 0`，日志见 `D:/tmp/b12-r13-b12-final.tap` 所含同轮 B12 全跑。
- 反证：`rg -n 'prior\.moves|targetDirs = \[\]' src` 仅剩真实使用点 `src/server/library/renamer.js:219,223` 与 `src/server/library/package-link.js:31`、`src/server/library/renamer.js:78` 的正常局部数组初始化；`prior.moves ?? []`、`prior.moves?.length ?? 0` 零命中。

## F-02 · 945 已确认归档的账号被复查写回 active

- 二审引用：F-02 真 HTTP 依次 disable → pending_archive → 待确认列表 → archived + confirmArchive；`src/server/identity/binding.js:240–245` 持久化 `archived` 与 `archive_confirmed`，健康记录仍 `disabled`；随后单账号 `/api/accounts/:id/archived-review` 与批量 `/api/account-health/archived-review` 均返回 `checked=1 restored=1`，身份与健康写回 `active`。`src/server/account-health/probe-runner.js:95–98` 明示由调用方排除永久注销归档。
- 根因：复查资格只取健康 `state === 'disabled'`，缺少“已确认归档”这个身份域事实；前端 `SourceManagerModal.vue` 也只看 `health.disabled`，前后端共享了不充分的判据。
- 改动：
  - `src/server/account-health/routes.js:14–15,25–27,37–39,49–53`：复查资格由 `health.state === 'disabled' && !archiveConfirmedOf(accountId)` 决定；单账号与批量使用同一判据；`archive_confirmed` 事实由组合根注入 `src/server/main.js:89`。
  - `src/server/artist-panel/query.js:15,47`：面板读模型暴露 `archiveConfirmed`，来源同为 `repo.listEvents('archive_confirmed')`。
  - `src/web/artist-panel/SourceManagerModal.vue:135–136`：复查按钮条件为 `health.disabled && archiveConfirmed !== true`，与后端同源；`pending_archive + disabled` 仍可复查。
  - 测试：`tests/integration/b12/945-archive-confirmed.test.mjs:26`、`945-archive-confirmed-bulk.test.mjs:26`、`945-archive-confirmed-chrome.test.mjs:26` 为真 HTTP/真 Chrome 反例；`tests/unit/b12/945-ui-review-entry.test.mjs:69` 覆盖按钮反例。
- 红态：三条反例探针在最初实施前均 fail：`945-archive-confirmed.test.mjs` 实际 `{checked:1,restored:1}`、身份/健康变 `active`、平台收到 `/profile/p/94501`，预期 `{checked:0,restored:0}`、身份 `archived`、健康 `disabled`、零请求；bulk 实际 `checked=2/restored=2` 且确认账号被复活；Chrome 实际 `reviewButtons=1` 且复查复活。
- 绿态：三条探针修复后均 `ok 1 / fail 0`；`tests/unit/b12/945-ui-review-entry.test.mjs` 与既有 `945-archived-account-review.test.mjs`、`945-review-pending-disabled.test.mjs`、`945-real-panel.test.mjs` 全绿。B12 全跑 65 tests / 65 pass / 0 fail。
- 反证：已有 `945-review-pending-disabled.test.mjs` 保持 `pending_archive + disabled` 的 `restore=1, review=1` 且复查 `checked=1/restored=1`，证明未回退 r7 场景。确认归档后三条新探针均断言 `checked=0/restored=0`、身份 `archived`、健康 `disabled`、平台零请求。

## F-03 · 945 路由改写健康域对象

- 二审引用：F-03 定位 `src/server/main.js:83` 创建健康域服务，`src/server/http/routes.js:148` 直接在注入对象上挂 `health.reviewArchivedAccounts`，`:188` 的 handler 是唯一调用方；`rg -n -F 'reviewArchivedAccounts' src tests` 只命中两行。
- 根因：路由消费方把能力写回注入的健康域对象，制造隐藏的跨层字段写入；能力与提供方契约不在工厂返回值中，依赖方向失真（最高要求 2）。
- 改动：`src/server/account-health/routes.js:37–64` 由健康域工厂直接返回 `reviewOne` 与 `reviewArchivedAccounts`；`src/server/http/routes.js:146–147,185` 仅用 `{...health, reviewPublish}` 生成独立路由依赖并完成消费，不再改写 `health`；`src/server/http/routes.js` 删除原 `health.reviewArchivedAccounts = ...` 与重复路由块。
- 红态：二审注入实测原始对象改写路径：`health.reviewArchivedAccounts` 由 `undefined` 变为函数，且 `createRoutes` 前后形状不一致；该事实见 F-03 报告。
- 绿态：`rg -n -F 'reviewArchivedAccounts' src tests` 现命中提供方 `src/server/account-health/routes.js:55,69` 与消费方 `src/server/account-health/routes.js:80,86`，无路由层赋值；`node --input-type=module` 构造 `createRoutes` 后原 `health` 对象无 `reviewArchivedAccounts` 新增字段（以源码静态证据和 65/65 B12 全跑为准）。
- 反证：`rg -n -F 'health.reviewArchivedAccounts'` 零命中；`src/server/http/routes.js` 无对 `health` 的赋值；`createRoutes` 路由装配只读取 `health` 的导出字段。

## § 技术出口

| 项 | 命令/证据 | 实际结果 |
|---|---|---|
| 三条二审探针 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-archive-confirmed{,-bulk,-chrome}.test.mjs` | 修复前 3 fail；修复后 3/3 `ok 1`，`fail 0` |
| 832 用例 | `node --test --test-concurrency=1 --test-reporter=tap <tests/unit/b12/832-*.test.mjs>` | `tests 12 / pass 12 / fail 0` |
| 945 全部用例 | B12 全跑同轮 | `945-*` 8 tests 全绿（unit + integration，含三条新探针） |
| B12 单元＋集成 | `node --test --test-concurrency=1 --test-reporter=tap <tests/unit/b12/**,tests/integration/b12/**>` | `tests 65 / pass 65 / fail 0`，日志 `D:/tmp/b12-r13-b12-final.tap` |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap > D:/tmp/b12-r13-full.tap` | `FULL_EXIT=0`；末 12 行 `tests 2309 / pass 2308 / fail 0 / skipped 1` |
| 构建 | `npm.cmd run build` | `exit 0`；`✓ built in 15.89s` |
| 单文件体积（12 后缀） | `Get-ChildItem src,tests -Recurse -File` + `.git/hooks/pre-commit` 后缀过滤器 | `HOOK_SUFFIX_SCAN=1249 CODE_COUNT=0`；JSON 数据文件不属于钩子 12 后缀 |
| 批量计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排程 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| B12 账目表 | `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1761` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,945 --out D:/tmp/b12-r13-contract.json` | `SNAPSHOT modules=434 seq=251/2 missing=0 state=21` |

## § 最高要求表态

1. **功能完整**：832 的 12 条用例、945 的全部用例、三条二审探针及全量 2308 pass/0 fail 均有可运行证据；账目由主控回填，终态勾选仍按第二段统一执行。
2. **模块化**：复查能力由健康域工厂提供、路由以独立依赖消费；无新增 `extends`；`@state-holder archived-review` 唯一持有者为健康域闭包；无新增未登记全局状态；12 后缀 `CODE_COUNT=0`。
3. **禁止补丁套补丁**：未新增覆写、旁路或兼容层；删掉路由侧兜底与重复路由，把复查资格能力收回健康域单一实现。
4. **禁止给不存在的东西加判定、校验**：删除 `?? []`、`?.length ?? 0` 与失去调用方的默认值；单/批量共享 `archive_confirmed` 判据，不为未来假想状态增加分支。
5. **必须留下良好的修改空间**：`archive_confirmed` 事实只在组合根读取一次并注入健康域，面板与前端从同一读模型取 `archiveConfirmed`；同一事实不多处硬编码。

seq=2/2 gate=PASS
