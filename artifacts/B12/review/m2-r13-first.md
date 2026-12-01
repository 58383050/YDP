M2_R13_FIRST: FAIL

# B12 M2 r13 一审增量：832 兜底 / 945 确认归档 / 跨域写入

## 0. 范围与独立取证

- 判据来源：`artifacts/B12/review/m2-r12-second.md` 末行 `closed=2/4 fail=3 warn=5`，本轮只判 F-01（832 不可达兜底）、F-02（945 确认归档被复查复活）、F-03（945 路由改写健康域对象）。
- 候选：`HEAD 797ed3b` + 工作区未提交 diff；Node v24.21.0。关键文件 SHA-256 前 16 位：`account-health/routes.js 2B4C30B1…`、`http/routes.js CBF213A1…`、`renamer.js 01A45EA3…`、`package-link.js 6C4BABC8…`、`artist-panel/query.js C8E018AD…`、`SourceManagerModal.vue D9003F19…`、`main.js C735401E…`。
- 独立会话独立取证，未引用一审结论；只写本文件，不提交。运行日志：`D:\tmp\b12-r13-first-832.tap`、`-945.tap`、`-b12.tap`、`-full.tap`、`-gate.txt`、`-contract.json`。

## 1. 三条判定

| 项 | 判定 | 一句话证据 |
|---|---|---|
| F-01 | 已闭合 | `prior.moves ?? []`、`prior.moves?.length ?? 0`、撤销点的 `targetDirs = []` 默认值均已删除；成功返回三数组由 `doRename` 唯一保证；832 用例 12/12。 |
| F-02 | 已闭合 | 单账号与批量复查均先排除 `archive_confirmed`；确认归档账号 `checked=0`、身份 `archived`、健康 `disabled`、平台零请求；`pending_archive + disabled` 仍可复查；前后端同一判据。 |
| F-03 | 未闭合（残留登记） | 跨域改写已删除、提供方/消费方清晰、`createRoutes` 前后形状一致；但 `http/routes.js:120–123` 仍保留旧 `@state-holder archived-review`，快照出现两个同名持有者（`state=21`，r12 为 20），登记与代码不一致。 |

### F-01 · 832 兜底清理

- 删除事实：
  - `src/server/library/renamer.js:26` 已改为 `function removeEmptyTargets(fsOps, targetDirs)`，无默认值；`:220` 直接传 `prior.targetDirs`。
  - `src/server/library/renamer.js:219` 为 `undoMoves(fsOps, prior.moves, prior.moves.length, prior.sourceDirs)`；`:223` 直接遍历 `prior.moves`。
  - `rg -n 'prior\.moves \?\? \[\]|prior\.moves\?\.length \?\? 0' src` 零命中（exit 1）。
  - `rg -n 'targetDirs = \[\]' src` 只剩 `renamer.js:78`（`doRename` 内真实累加器，`:117` 赋值）与 `package-link.js:31`（`prepare()` 实际创建目录的累加器，`:62–68` 返回 `created`），均为真实使用点，不是撤销兜底。
- 不变量成立：`doRename` 唯一 `renamed:true` 成功返回在 `renamer.js:134–143`，`allMoves/sourceDirs/targetDirs` 均为数组；`newDir === oldDir` 的 `renamed:false` 分支在 `:69` 返回，并在 `applyNameOrderRenames` 的 `:206` 被 `continue` 跳过，不会进入 `completed`。因此撤销点无需再兜底，删除符合最高要求第 4 项。
- 绿态：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs` → `tests 12 / pass 12 / fail 0`，exit 0（`b12-r13-first-832.tap`）。

### F-02 · 945 确认归档不复活

- 后端判据：`src/server/account-health/routes.js:26–27` 批量筛选为 `health.state === 'disabled' && !isArchiveConfirmed(account.id)`；`:43–45` 单账号同一判据；`:34–42` 只有 `unarchive` 决策才调用身份恢复。
- 事实来源：`src/server/main.js:89` 用 `repo.listEvents('archive_confirmed')` 判定 `account:${id}`；`:90–92` 的身份恢复只对进入决策的账号执行，确认归档账号根本不在 `reviewable` 清单内。
- 前端同源：`src/server/artist-panel/query.js:15,47` 从同一事件表投影 `archiveConfirmed`；`src/web/artist-panel/SourceManagerModal.vue:135–136` 复查按钮条件为 `health.state === 'disabled' && archiveConfirmed !== true`，与后端逐字同判据。
- 反例实测：
  - 单账号：`tests/integration/b12/945-archive-confirmed.test.mjs` 走真实 HTTP `disable → pending_archive → 待确认列表 → archived + confirmArchive`，断言 `reviewButtons=0`、`body={checked:0,restored:0}`、身份 `archived`、健康 `disabled`、平台 `requests=[]`。
  - 批量：`945-archive-confirmed-bulk.test.mjs` 同时放确认归档与 `pending_archive+disabled` 两个账号，断言 `checked=1/restored=1`（只算待确认账号）、确认账号身份仍 `archived`、健康仍 `disabled`、平台只请求 `94502`。
  - 前端：`tests/unit/b12/945-ui-review-entry.test.mjs` 的 `archiveConfirmed:true + health.disabled` 用例断言复查/恢复按钮均为 0。
- 未回退 r7 场景：`945-review-pending-disabled.test.mjs` 仍断言 `pending_archive+disabled` 显示恢复+复查、复查 `checked=1/restored=1`，身份保持 `pending_archive`；通过。
- 绿态：945 全部 7 个文件 9 条用例 `pass 9 / fail 0`，exit 0（`b12-r13-first-945.tap`）。

### F-03 · 945 跨域写入（功能已改，登记未收口）

已达成部分：

- 提供方：`src/server/account-health/routes.js:66–70` 由健康域工厂直接导出 `reviewOne`、`reviewArchivedAccounts`；`:80` 路由工厂从 `services` 解构消费；`:85–95` 两个复查端点只调用工厂能力。
- 消费方：`src/server/http/routes.js:145–148` 仅用 `{ ...health, reviewPublish }` 生成独立依赖对象，`:183` 交给 `createAccountHealthRoutes`；全文件无 `health.xxx =` 赋值（`rg -n 'health\.[A-Za-z_$][A-Za-z0-9_$]*\s*=' src tests` 只命中 `src/web/main.js:51` 的比较表达式，不是赋值）。
- 形状一致：独立脚本构造真实 `createAccountHealthServices` 后调用 `createRoutes`，前后键集合均为 `["accountOf","clock","faultNotices","publish","repo","reviewArchivedAccounts","reviewOne","runner"]`，`sameKeys=true`、`sameFn=true`，路由数 82。
- `rg -n -F 'reviewArchivedAccounts' src tests` 只命中 `src/server/account-health/routes.js` 的提供与消费行，无路由层赋值。

未达成部分（本轮 FAIL 的唯一根因）：

- `src/server/http/routes.js:120–123` 仍保留旧登记：
  `// @state-holder archived-review — 后端复查节流时间戳，唯一读写方在本组合闭包内。`
- 该文件实际没有任何节流状态：`rg -n 'archivedCheckState|lastAt' src/server/http/routes.js` 零命中（exit 1）；真实持有者在 `src/server/account-health/routes.js:20–21`，读写于 `:57,60`。
- `node tools/export-contract.mjs --seqs 832,945` 的快照 `state=21`，`stateHolders` 中 `archived-review` 出现两次：`src/server/account-health/routes.js:20` 与 `src/server/http/routes.js:121`。r12 同一命令为 `state=20`，说明本轮是“移动持有者”而非“新增持有者”，旧登记未撤即重复。
- 违反最高要求第 2 项状态纪律“登记与代码不一致即违规”，并违反第 5 项“同一事实不得在多处重复表示”；审核快照因此指向一个不存在的读写方，后续按快照核对读写方会得到错误结论。
- 修法：删除 `src/server/http/routes.js:120–123` 整段旧登记（如需保留说明，只能写成指向 `account-health/routes.js` 的普通注释，不得再带 `@state-holder`）；重跑 `export-contract` 应回到 `state=20`。这是四行删除，不涉及行为改动。

## 2. 联动回归 gate

| 命令 | 独立结果 |
|---|---|
| 832 十二条 | `tests 12 / pass 12 / fail 0`，exit 0（`b12-r13-first-832.tap`） |
| 945 全部用例 | `tests 9 / pass 9 / fail 0`，exit 0（`b12-r13-first-945.tap`） |
| `tests/unit/b12/**` + `tests/integration/b12/**` | 46 文件，`tests 65 / pass 65 / fail 0`，exit 0（`b12-r13-first-b12.tap`） |
| 串行全量 `node --test --test-concurrency=1 --test-reporter=tap` | `FULL_EXIT=0`；末 12 行 `tests 2309 / pass 2308 / fail 0 / skipped 1`，`duration_ms=367034.9`（`b12-r13-first-full.tap`） |
| `npm.cmd run build` | exit 0，`743 modules transformed`，`built in 16.26s` |
| 12 后缀体积 | `SCANNED=1249 CODE_COUNT=0 MAX=19912`（JSON 数据文件不计入钩子 12 后缀） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`（已实现 148 / 待依赖 3 / 未实现 11） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1761` |
| `node tools/export-contract.mjs --seqs 832,945` | `modules=434 seq=251/2 missing=0 state=21`（`state=21` 即上节重复登记） |
| `python -B …/核查R275.py --zip …` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102 G=536 nonG=572 zip_compared=true` |

## 3. WARNING

- W-01 · 安全依赖的 fail-open 默认值：`src/server/account-health/routes.js:14` 给 `identityAccounts = () => []`、`archiveConfirmedOf = () => false`、`applyIdentityRestore = () => {}` 都留了默认值。生产 `main.js:83–93` 已全部注入，当前候选无真实触发路径；但未来若有装配漏注入 `archiveConfirmedOf`，确认归档账号会静默回到复查清单，属安全规则 fail-open。建议把 `archiveConfirmedOf` 改为必填（删除默认值），或在组合根显式声明。归 WARNING，不阻断本轮。
- W-02 · 构建告警：Vite 报 Sass 弃用告警与单 chunk >500 kB 提示，`build` exit 0，源码体积门禁 `CODE_COUNT=0`；为既有告警，非本轮引入。
- W-03 · 串行全量 1 项跳过：`b12-r13-first-full.tap` 的 `skipped 1` 为浏览器端口类用例的既有跳过，与 r12 W-05 同源；本轮 832/945 定向用例均实跑通过。

## 4. 结构与越界

- 本轮 diff 的 `account-health/routes.js`、`http/routes.js`、`renamer.js`、`artist-panel/query.js`、`SourceManagerModal.vue`、`main.js` 无新增 `extends`（`rg -n '\bextends\b'` 零命中）。
- 新增模块级可变状态只有 `archivedCheckState` 一个，已在 `account-health/routes.js:20` 登记；问题仅是本轮未撤 `http/routes.js:121` 的旧登记，见 F-03。
- 单一职责：832 的搬盘/回退仍由 `renamer.js` 单点承担，`rename-undo.js` 保持唯一回退实现；945 的复查资格与执行收回健康域工厂，路由只做参数校验与响应，未出现第二套实现。
- 未触碰生产实例、未使用生产凭据；仅新增本报告，未修改源码、账目或其他 artifacts。

## 5. 结论

832 的 F-01 已按最高要求第 4 项闭合；945 的 F-02 功能义务与 F-03 跨域写入主体均已闭合，但 F-03 整改遗留 `http/routes.js:120–123` 的旧 `@state-holder` 登记，使审核快照出现重复且指向不存在的持有者，按最高要求第 2 项状态纪律判未闭合。删除该四行、重跑 `export-contract`（应 `state=20`）后，945 可转 PASS；本轮 832 可单独判闭合。

M2_R13_FIRST_END: closed=1/2 fail=1 warn=3
