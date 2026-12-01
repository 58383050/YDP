M2_R22_SECOND: PASS

# B12 M2 r22 独立二审

候选为当前未提交工作区，HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`。从工作区复制 1,358 份源码、用例、工具及测试输入，清单 SHA-256 为 `1eaadf62efb204629125145ee56795c1b90d2428f434b17ed78e6ec6f326bcc4`。测试及构建目录为 `D:/tmp/b12-r22-second-3ef_3bs_/candidate`，日志与注入脚本在其上一级。四校验器及需求包校验读取工作区。

## 四条判定表

| seq | 判定 | 证据 |
|---|---|---|
| 832 | PASS | PF-004、GM-006/007/008/289–293、D019-2/3。矩阵 27 格，复跑独立探针 9 项，7 个单点回退均红。生产与用例的 `rmdir-target` 零命中。逐格见下。 |
| 884 | PASS | PF-056。`884-corrupt-cover-rebuilds.test.mjs:121` 证实 IHDR 可解析而 IDAT 解码失败，HTTP 请求单次重建后可完整解码。`884-import-hit.test.mjs:109` 实测 `{"importPending":true,"http":200,"fullyDecodes":true,"sourceFetches":1}`。两入口使用 `src/server/cover/generator.js:60–69,94–96,205–208` 的同一完整像素解码判定。 |
| 907 | PASS | PF-079。`907-ui-redownload-entry.test.mjs:24,40,57,85` 通过，涵盖卡片、详情和 HTTP 意图。独立两个进程经人工 HTTP 入口验证，准备进程 PID 24192 输出 `http=200 deferred=true force=1`，恢复进程 PID 18124 输出 `tasks=2 remaining=0 originalIntact=true`，另存 `91719 p0 审计画师-1.jpg`，两次退出均为 0。`onStop` 零命中。 |
| 945 | PASS | PF-117、GM-236–241。两条闭合。首响应前及首响应后第二响应在途的仓内用例和独立探针均绿。四个删除标识符零命中，归档生效由同一事实决定。详见下节。 |

### 832 矩阵复核

格号按 `m2-832-matrix.md` §1 顺序。P01–P09 来自 `node --test --test-concurrency=1 --test-reporter=tap ../832-independent.test.mjs`，与 945 探针合跑为 14 pass / 0 fail，见 `independent.tap`。仓内用例按文件名唯一定位。

| 格 | 现行证据 |
|---|---|
| 01 不存在、05 正常源、10 正常文件、13 旋转边车、16 平层包根 | P01 核验图库、包根内容和 SQLite 新路径。P03、P05、P06 核验中断回退。 |
| 02 已占用、03 批内重名、04 预存目标、18 同名包根 | `832-name-order-atomic.test.mjs`、`832-name-order-duplicate-target.test.mjs`、`832-preexisting-package-target-root.test.mjs`、`832-merge-preexisting-package-target.test.mjs`，P03 核批内冲突后两树与库复原。 |
| 06 源缺失、24 首项搬完、25 次项搬前 | `832-missing-source.test.mjs`、`832-review-file-path.test.mjs`、P07，核前项撤销及未执行项原样。 |
| 07 空目录、08 仅空子目录 | P02 核成功迁移，`832-empty-first-directory-rollback.test.mjs` 核失败后重建两级空目录。 |
| 09 多层、12 文件冲突、17 多层包根、19 包与二进制边车 | P09 核图库一层和同名去重，P03 与 `832-nested-package-target-cleanup.test.mjs`、`832-package-root-rollback.test.mjs` 核包树、空目录和文件字节复原。 |
| 11 本地同名、14 空包根、15 包根不可访问 | P07 与 `832-middle-same-local-name-rollback.test.mjs` 核无搬移项不参与回滚，`832-empty-package-root-ignores-cwd.test.mjs` 核 cwd 哨兵，P04 核两个根和库都无变化。 |
| 20 生产调度、21 无排队调度、22 重试窗口 | `832-production-retry-consistency.test.mjs` 核批量事务失败后跨重试窗口保持一致，`832-missing-source.test.mjs` 核无排队，P08 核单画师默认重试。 |
| 23 预检中断、26 源目录删除中断、27 库写入中断 | P04 核预检零写入，P05 用本地目录的删除故障核逆序还原，P06 用实际 SQLite trigger 拒绝更新并核两棵目录树、库路径复原。 |

### 945 两条阻断复核

- **F-04 批量写回和在途归档**。批量 HTTP 入口 `src/server/account-health/routes.js:49–63,82–85` 将同一归档判定交给 runner。响应阶段只把成功项入列（`probe-runner.js:108–137`）。全部响应处理完后，在写回每个账号之前读取最新归档事实（`:138–149`），检查与该账号写入之间没有异步间隔。计数消费已产生的恢复决策。仓内两个时序分别由 `945-inflight-archive-confirm-two-accounts.test.mjs:27` 和 `945-bulk-deferred-health-write.test.mjs:27,121,135` 断言。独立 HTTP 与 SQLite 探针 5/5，两种两账号时序均返回 `HTTP 200 {"checked":2,"restored":1}`。首账号在确认前保持 `disabled`，最终为 `archived/disabled`，成功写回事件 0，次账号为 `pending_archive/active`，成功写回事件 1。归档确认事件 1，身份恢复事件 0。
- **F-05 不可达判定**。`rg -n 'archiveConfirmedSince|startedEventId|currentEventId|archiveEvents' src tests tools` 退出 1、零命中。`routes.js:24,33` 的 `isSettledDuringReview` 直接返回 `isArchiveConfirmed(accountId)`，生产组合根 `main.js:89` 查询已确认归档事件。单账号的响应后判定与批量的结算前判定均可到达。两种入口覆盖 true 和 false，旧动作值检查及事件时序兜底均已移除。`945-archive-confirmed-chrome.test.mjs` 实跑桌面 Chrome，对已确认归档项验证真实界面入口与直接 HTTP 复查。

## 门禁表

| 门禁 | 命令 | 实测 |
|---|---|---|
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | exit 0，2,239 项，2,238 pass / 0 fail / 1 skip，372.625 s。唯一 skip 为 B1 全部候选端口被占，环境无法构造监听失败用例。见 `full.log`。运行范围含当前测试树及 B06 独立守卫。 |
| build | `node node_modules/vite/bin/vite.js build` | exit 0，743 模块，耗时 16.65 s，产物 `dist/web`。 |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File` 后按 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 并以 `Length -gt 20000` 计数 | 1,258 件，`CODE_COUNT=0`，最大 19,912 B。 |
| 批次计划 | `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7`。 |
| 排期 | `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| B12 批次表 | `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，162 行，148 已实现 / 3 待依赖 / 11 未实现。 |
| 读者 | `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1761`。 |
| 归属快照 | `node tools/export-contract.mjs --seqs "832,884,907,945" --out ../contract.json` | exit 0，`SNAPSHOT modules=434 seq=251/4 missing=0 state=20`。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 nonG，`zip_compared=true`。 |
| 四条定向与直接消费方 | 四个 seq 的 `tests/unit/b12`、`tests/integration/b12` 用例，加 `tests/integration/library/renamer-*.test.js`、`tests/integration/migration/519-package-rename-link.test.js` 串行跑 | exit 0，86 pass / 0 fail / 0 skip，含真实 Chrome。另有 14 项独立探针 0 fail 及 907 两个独立进程。 |

## 重犯注入证据

在隔离候选运行 `node ../mutation-run.mjs`。每次只用 `node --import ../mutate.mjs` 在进程装载时替换一处，先跑原样再跑单点回退。各回退均有 `R22_INJECTED` 和业务断言失败，原样均 exit 0，回退均 exit 1。可按表中 ID 查 `mutation-<ID>-green.tap` 和 `mutation-<ID>-red.tap`。另以 `R22_MUTANT=accountBatchVoiding` 注入批量入口，两条时序用例从 2 pass 变为 2 fail。

| ID | seq／矩阵格 | 单点回退 | 红态证据 |
|---|---|---|---|
| `occupied` | 832／03 | 移除改名目标占用拒绝 | `832-name-order-duplicate-target` 的批内重名拒绝断言失败。 |
| `directoryUndo` | 832／17 | 回滚跳过删除自建目录 | `832-nested-package-target-cleanup` 的空目录树清除断言失败。 |
| `unchangedLocal` | 832／11 | 将本地名无变化项加入执行完成清单 | `832-middle-same-local-name-rollback` 的原路径恢复断言失败。 |
| `staleRetry` | 832／20 | 批事务改用可登记后台重试的入口 | `832-production-retry-consistency` 的等待窗口后库盘一致性断言失败。 |
| `sidecar` | 832／13 | 跳过 `.rot` 搬移 | P01 的目标目录内容断言失败。 |
| `inaccessibleRoot` | 832／15 | 移除配置包根不可访问的拒绝 | P04 的预检拒绝断言失败。 |
| `skipWriteFailureUndo` | 832／27 | 跳过写库失败后磁盘回退 | P06 的原磁盘树复原断言失败。 |
| `accountSettle` | 945／首响应后确认 | 移除批量逐账号结算前的归档检查（`probe-runner.js:139`） | `945-bulk-deferred-health-write.test.mjs:135`，`restored` 实际 2、预期 1。 |
| `accountEarlySettle` | 945／批量结算时点 | 恢复逐响应写入（`probe-runner.js:125`） | 同用例 `:121`，第二个响应在途时首账号版本实际 2、预期 1。 |
| `accountResponse` | 945／单账号在途 | 移除收到响应后的归档检查（`probe-runner.js:121`） | `945-inflight-archive-confirm.test.mjs:125`，`restored` 实际 1、预期 0。 |
| `accountBatchVoiding` | 945／两种批量时序 | 移除批量入口传入的归档检查（`routes.js:59`） | `945-inflight-archive-confirm-two-accounts`、`945-bulk-deferred-health-write` 均报 `restored` 实际 2、预期 1。 |

## 结构与越界

- 832 的规划、包根移动和逆序执行分别服务目录改名，改名编排通过 `applyOperation`、`undoOperations` 消费同一份日志。现行正向源清理由 `rmdir-source` 承担。`rg -n 'rmdir-target|onStop' src tests tools` exit 1、零命中。既有 `UndoFailure extends Error` 沿用 HEAD 声明。
- 884 在 `generator.js:60–69` 维护唯一的缓存健康判定，普通路径与导入等待路径共同调用。907 人工与恢复路径共用下载准入，`download/repository.js:250–307` 负责持久 `force` 的存取，`library/routes.js:90–101` 消费公开重下接口。
- 945 的账号健康域使用注入的归档查询，组合根与画师面板读取同一 `archive_confirmed` 事件事实。前端 `SourceManagerModal.vue:135–137,208–215` 消费面板投影和复查结果。批量临时队列在函数内持有，节流时间戳在 `routes.js:19–20` 登记，读写均在同一工厂闭包。当前审核范围中的调用边、状态登记、新增继承和复查分支核对通过。
- 构建、日志、脚本、测试数据和临时注入均在隔离目录。全量结束后工作区和隔离目录对清单均为 `INPUT_MATCH=1358/1358 INPUT_CHANGES=0 INPUT_ADDED=0`，含受保护账目 `fill.json`、`rule-table.md`、`debt.md`、`rulings.md`。工作区仅写本报告，无提交。

## WARNING

- **W-01** 832 矩阵 §2 和 §3 留有旧 `rmdir` 术语和行号。现行正向操作为 `rmdir-source`，以上复核按实际用例和调用面定位。
- **W-02** Vite 构建输出 Sass 弃用及大于 500 kB 的 chunk 提示。构建 exit 0。
- **W-03** `git diff --check` 报 `src/server/library/rename-undo.js:92: new blank line at EOF`，属空行格式。

M2_R22_SECOND_END: closed=4/4 fail=0 warn=3
