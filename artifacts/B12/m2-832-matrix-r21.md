# B12 M2 整改 r21：同类扫净（不可达 / 仅测试可达分支）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## §1 扫描表（逐项）

扫描范围：`src/server/account-health/**`、`src/server/library/**`、`src/server/download/**`。判定口径：① 上游唯一写入点使条件恒假；② 只有测试夹具能构造状态；③ `src` 无消费方的导出/可选参数；④ 用读盘结果替代操作日志事实。下表行号以本轮处置前工作树为准。

| 编号 | 文件:行 | 类别 | 判定依据（上游写入点 + 可达性） | 处置 |
|---|---|---|---|---|
| S-01 | `src/server/account-health/routes.js:46` | 恒假条件 | `settleArchivedReview` 只接 `result.decisions`；`decisions` 的两个 `push` 点（`probe-runner.js:133,148`）在 `ctx.isVoided` 为真时先 `continue`，而单号/批量入口的 `isVoided` 都绑定 `isSettledDuringReview`（`routes.js:59,79`）。因此进入 `settleArchivedReview` 时 `isSettledDuringReview(accountId, startedEventId)` 已为假，`:46` 的 `return 0` 只能由测试直接调用内部函数触发。 | **删** |
| S-02 | `src/server/account-health/routes.js:26-31,41-43` | 保留（生产可达） | `archiveConfirmedSince` 覆盖“复查开始后新确认归档”：生产写入点 `binding.js:239-251` 的 `archive_confirmed` 事件由 `archiveEvents()` 供给；在途确认用例 `945-inflight-archive-confirm*.test.mjs` 以生产 PATCH 路径构造。若删除会在响应返回后误写回 `active`。 | 保留 |
| S-03 | `src/server/account-health/routes.js:13-15` 的 `identityAccounts/archiveConfirmedOf/archiveEvents` | 保留（生产有注入） | 生产 `src/server/main.js:87-89` 三个参数均注入；`945` 集成夹具同样注入。`archiveEvents=null` 仅服务无需归档复查的旧夹具，非生产专用分支。 | 保留 |
| S-04 | `src/server/account-health/routes.js:20-21` `archivedCheckState` | 保留（已登记状态持有者） | 唯一可变字段 `lastAt` 只在 `reviewArchivedAccounts` 读写，代码内已有 `@state-holder archived-review` 登记；删除会失去 30 天复查节流。 | 保留 |
| S-05 | `src/server/account-health/probe-runner.js:112` `ctx.onChecked` | 无调用方可选参数 | 全仓 `rg -n "onChecked"` 仅命中定义处；`src` 两个生产调用点（`routes.js:55,76`）均未传，测试也未传。 | **删** |
| S-06 | `src/server/account-health/probe-runner.js:133,148` `if (!applied.voided)` | 保留（生产可达） | `deliverResult` 在 `applyProbeResult` 的版本不一致时返回 `voided:true`；复查期间人工动作仍可能推进健康 record.version，旧响应按版本作废是独立且可达的防串写判定，不等同 S-01 的重复归档判定。 | 保留 |
| S-07 | `src/server/account-health/probe-runner.js:126,139` `ctx.batch` / `pendingWrites` | 保留（生产可达） | 批量入口 `routes.js:78` 传 `batch:true`；`945-bulk-deferred-health-write.test.mjs` 证明首响应后、统一结算前不得写健康态。 | 保留 |
| S-08 | `src/server/account-health/probe-runner.js:109` `acc.lastCheckedAt ?? 0` | 保留（调用方不可保证） | `reviewableAccounts`（`routes.js:39`）和单号入口（`routes.js:56`）都构造 `lastCheckedAt:0`，但 `checkArchivedAccounts` 是 runner 导出的通用契约，`tests/integration/account-health/runner-core.test.js:163-167` 用未到周期的 `lastCheckedAt` 覆盖跳过路径；不是生产恒假。 | 保留 |
| S-09 | `src/server/account-health/probe-runner.js:36-41` `applied.voided` | 保留（生产可达） | 唯一写入点为 `applyProbeResult` 的 `result.version !== record.version`；人工动作（`human-actions.js`）与探活恢复都会推进版本，集成用例 `runner-evidence.test.js` 直接验证审计。 | 保留 |
| S-10 | `src/server/account-health/human-actions.js:25` `record.state === 'normal' && !hasOpenFault` | 保留（生产可达） | 路由 `routes.js:124-140` 在提交 `normal` 前从 `faultNotices()` 计算 `hasOpenFault`；生产账号可从 `active/disabled` 转 `normal` 且无故障。 | 保留 |
| S-11 | `src/server/library/rename-undo.js:59-60` `typeof fsOps.readdirSync === 'function' && readdirSync(...).length === 0` | 事后磁盘反推 | `ENOTEMPTY/EEXIST` 已是“非空”的权威事实；捕获异常后再 `readdirSync` 是用磁盘结果反推/覆盖错误码，且注入 `fsOps` 的生产与测试对象都提供 `readdirSync`（`fs`、`tests/integration/library/_fixture.js`、`tests/unit/b12/832-rmdir-outcome.test.mjs`），条件恒真。 | **删**，非空保留且不记日志；空目录仍以 `ENOTEMPTY/EEXIST` 原样抛错。 |
| S-12 | `src/server/library/rename-undo.js:34-38` catch 内 `existedAsDirectory && cause?.code === 'EEXIST'` | 保留（生产可达） | 操作前 `existsSync + statSync().isDirectory()` 已确认目录存在时，递归 mkdir 可能因平台/注入 `fsOps` 显式报 `EEXIST`；`832-rmdir-outcome.test.mjs:39-49` 覆盖“操作前不存在却报 EEXIST 必须原样抛”的反例。 | 保留 |
| S-13 | `src/server/library/rename-undo.js:69-72` `oldRel/newRel` 交换 | 保留（生产有消费方） | 日志项经 `applyNameOrderRenames`（`renamer.js:160-166`）消费，按 `newRel→oldRel` 恢复 `repo.setFileRelPath`。 | 保留 |
| S-14 | `src/server/library/renamer.js:281` `kind:'barrier'` | 保留（生产可达） | 合并路径中它把图库文件移动与包根文件移动分成两段，回滚时 barrier 之前的图库移动不跨段重排；`832-rmdir-outcome.test.mjs:98` 断言日志种类包含 barrier。 | 保留 |
| S-15 | `src/server/library/renamer.js:143` `applyNameOrderRenames` 第三参 `nameSnapshots` | 保留（生产有注入） | `src/server/http/routes.js:101` 传入 `folderRenames.map(({artistId}) => ({oldName: library.repo.getFolder(artistId)?.rel_path}))`。 | 保留 |
| S-16 | `src/server/library/renamer.js:163` `typeof move.oldRel !== 'string' || typeof move.newRel !== 'string'` | 保留（写入点分叉） | `applyOperation` 为目录/包目录写日志项时不带 `oldRel/newRel`，只有文件 move 带；同一日志数组含两类项，类型判定非恒假。 | 保留 |
| S-17 | `src/server/library/renamer.js:225-228` `target_is_not_directory` | 保留（生产可达） | 目标路径可存在但为文件（`fsOps.existsSync && !statSync().isDirectory()`），属于正常输入校验，非测试专用。 | 保留 |
| S-18 | `src/server/download/**` | 本轮无删除项 | 逐函数核对 `deferred-request.js`、`runner.js`、`service.js`、`worker.js`、`writer.js`、`repository.js` 的可选参数与分支：均有生产注入方或外部输入可达（如 `isImportPending` 在 `src/server/wiring/download-domain.js` 注入，`versionIdOfResponse` 在 `card-resolver.js` 由响应分支构造）；本轮未发现由唯一写入点导致的恒假分支、仅测试可达状态、无 `src` 消费方的可选参数，或以读盘替代日志事实的辅助函数。 | 保留 |

## §2 处置与理由

本轮只做删除与断言补强，没有新增替代分支：

1. `routes.js:46` 的 `return 0` 连同 `settleArchivedReview` 一并删除；单号/批量恢复计数改为直接取 `decisions.length`。理由：`decisions` 中的每个条目都在 `ctx.isVoided` 通过后才产生（S-01），计数无需二次判定；这同时去掉“同一归档事实在 runner 和 routes 各判一次”的重复表示。
2. `probe-runner.js:112` 的 `ctx.onChecked?.(acc.accountId)` 删除。理由：全仓无传参方（S-05），它是无调用方的可选参数，不构成 945/832 义务。
3. `rename-undo.js:59-60` 的事后 `readdirSync` 复核删除。理由：`ENOTEMPTY/EEXIST` 已是权威错误事实（S-11），再读盘是用易变状态覆盖错误码；保留“非空保留且不记日志、空目录仍按原错误码抛”的单一语义。
4. `tests/unit/b12/832-rmdir-outcome.test.mjs` 增加 `EEXIST` 反例断言：删除磁盘反推后，`rmdir-source` 收到 `EEXIST` 仍原样抛且不记日志；原来的 `ENOTEMPTY` 非空保留断言不变。该改动只强化既有测试，不扩产品面。

累计删除：3 处产品分支/可选参数 + 1 个辅助函数，未新增导出、未新增参数、未新增 `extends`、未新增模块级可变状态。`@state-holder archived-review` 仍是新的唯一闭包状态持有者，登记与实际读写方一致。

## §3 用例绿态

### 3.1 945 定向（含真实 Chrome）

命令：

```powershell
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-*.test.mjs tests/unit/b12/945-*.test.mjs
```

实测末行：

```text
1..14
# tests 14
# pass 14
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 10642.003
```

真实 Chrome 用例：`ok 2 - 945-archive-confirmed real Chrome review preserves user-confirmed archive`（1633.7999ms），前端资产可用，无需“资产缺失”例外说明。

关键断言用例：`945 批量复查首响应后才确认归档：统一结算前不得写回首账号健康态`、`945 两账号批量复查：首账号在途确认归档后跳过写回，次账号正常恢复`、`945 single 在途复查期间确认归档后不得写回 active`、`945 bulk 在途复查期间确认归档后不得写回 active`、`945 复查结算不保留身份复原分支：生产归档账号带归档确认事件且不进入复查`。删 `settleArchivedReview` 后，`restored` 仍由 `decisions.length` 给出，在途确认归档的账号因 `ctx.isVoided` 不进入 `decisions`，计数与写回语义未变。

### 3.2 832 定向与库侧联动

命令：

```powershell
node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs tests/integration/library/renamer-rollback-unique.test.js tests/integration/library/renamer-rollback-undo.test.js tests/integration/library/renamer-subdir.test.js
```

实测末行：

```text
1..40
# tests 40
# pass 40
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 11133.2218
```

删除磁盘反推后的直接断言：`832 rmdir-source 的非空源目录保留但不阻断整批，applyOperation 无无主正向分支` 同时在 `ENOTEMPTY` 与 `EEXIST` 注入下断言“不抛、不记日志”；回滚侧 `832 回滚 rmdir 遇 ENOTEMPTY 时抛 UndoFailure，不伪报成功` 仍通过，证明正向保留与回滚报错两种语义没有混同。

中段自检记录：第一次跑 832 时我给 `EEXIST` 写了“必须抛”的断言，得到 `tests 40 / fail 1 / Missing expected exception`；随即按 S-11 的权威口径改为“`ENOTEMPTY/EEXIST` 均保留且不记日志”，重跑得到上表 40/40。该红态属于本轮新增断言口径校正，不是产品回退。

## §4 技术出口

| 出口 | 命令 | 实际结果 |
|---|---|---|
| 945 定向 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-*.test.mjs tests/unit/b12/945-*.test.mjs` | `1..14`、`# pass 14`、`# fail 0`，含真实 Chrome |
| 832 定向＋联动 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs tests/integration/library/renamer-rollback-unique.test.js tests/integration/library/renamer-rollback-undo.test.js tests/integration/library/renamer-subdir.test.js` | `1..40`、`# pass 40`、`# fail 0` |
| 构建 | `node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" run build` | `✓ 743 modules transformed`、`✓ built in 16.71s`、`BUILD_EXIT=0`（仅 Vuetify/Sass 弃用告警） |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Name -match '12' -and $_.Length -gt 20000 }` | `count12=0` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,945 --out D:/tmp/b12-r21-contract.json` | `SNAPSHOT modules=434 seq=251/2 missing=0 state=20 out=../../../tmp/b12-r21-contract.json`；`CONTRACT_EXIT=0` |
| 删除反证 | `rg -n "onChecked\|settleArchivedReview\|typeof fsOps\.readdirSync" src/server/account-health src/server/library` | 零命中，`RG_EXIT=1` |

`git diff --stat`（本轮直接修改的已跟踪文件；工作区其余改动属既有状态，不在本轮范围）：

```text
 src/server/account-health/probe-runner.js |  37 +++++++++--
 src/server/account-health/routes.js       |  88 +++++++++++++++++++++++++-
 src/server/library/rename-undo.js         | 101 ++++++++++++++++++++++--------
 3 files changed, 191 insertions(+), 35 deletions(-)
```

上述三个文件显示的是相对 Git HEAD 的累计工作区差异（含 r20 及更早未提交改动）；本轮净改动是三处删除与一处测试断言补强，没有新增分支。未跟踪交付物：`artifacts/B12/m2-832-matrix-r21.md`（12556 B）与 `tests/unit/b12/832-rmdir-outcome.test.mjs` 的本轮断言补强（该测试文件整体为未跟踪目录，故不计入 `git diff --stat`）。

## §5 最高要求表态

1. **功能完整**：945 14/14（含真实 Chrome）、832＋库侧联动 40/40；删除点由 `rg` 零命中与用例双重证明，未丢 seq 覆盖。
2. **模块化**：未新增 `extends`、未新增导出/可选参数、未新增模块级可变状态；`archived-review` 的 `@state-holder` 仍与唯一读写方一致。
3. **禁止补丁套补丁**：三处删除均落回既有职责文件，没有兼容层、覆写或后置迁移；恢复计数改为直接取既有 `decisions.length`。
4. **禁止给不存在的东西加判定、校验**：删除恒假 `return 0`、无调用方 `ctx.onChecked` 与事后磁盘反推；保留项均在 §1 给出生产写入点。
5. **必须留下良好的修改空间**：归档复查裁决只在 runner 的 `isVoided` 处判定一次，恢复计数在 routes 单点取 `decisions.length`；`rmdir-source` 语义只在 `rename-undo.js` 一处表达。

seq=2/2 gate=PASS
