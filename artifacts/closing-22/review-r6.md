# CLOSING-22 独立二审 r6

B02 · seq 1098。基线为 `artifacts/closing-22/review-r5.md`。审核范围为 F-07、F-09、本轮差异以及直接消费方。

## 候选与差异

Git HEAD 为 `4967394509cd78ddbaed279062ec895e0530ac03`。比较 r5 基线副本与 r6 候选的 `src/`、`tests/`，各 1,579 件。按路径排序，以 LF 连接 `相对路径 SHA-256`（末行无 LF），重算 r5 指纹 `1ee95e4d32cfab9422dbc4bac35ca5024de3ec451cf614357762c10584edf575`，与 r5 报告一致。r6 指纹为 `46c07f8203f5ce18352713d11ef498afd9cb2408539f1e1515054e45e6a9c2df`。

新增和删除文件均为 0，唯一差异为 `tests/integration/identity/1098-startup-source-discovery.test.mjs:293–323` 新增 F-07 红态用例。产品文件差异为 0。全量串测在隔离副本运行，启动前与工作区逐文件一致（`SNAPSHOT_DIFF_COUNT=0`）。

## F-07 与 F-09

从需求原件核对 `S_CURRENT.json` 的 `S08-3/Pixiv`，以及 `GM_F01.json` 的 GM-003（强证据自动关联）、GM-010（可靠绑定后纳入抓取）和 GM-065（重新收录时重建历史与状态）。本轮两项存量行为按派单验收。

`node --test --test-concurrency=1 --test-name-pattern 'F-07|F-09' tests/integration/identity/1098-startup-source-discovery.test.mjs` 退出 1，4 项，3 通过，1 失败，0 跳过。F-09 与两条有移除记录的 F-07 用例通过。无移除记录的 F-07 在 `tests/integration/identity/1098-startup-source-discovery.test.mjs:318` 失败，实测 `pending_identity`，预期 `confirmed`。

另以真实绑定、解绑路由与图库扫描建立三个临时 SQLite 库，通过启动发现调用回环站点。三个库均保留旧式解绑事件 `id=2, subject=account:1, detail=artist:1`。ID 重用两例均确认删除了旧行，且新记录复用 ID 1。

| 场景 | 移除事件 ID | 实际作品请求 | 画师状态 | 账号 | 待确认候选 | 抓取范围 |
| --- | --- | --- | --- | --- | --- | --- |
| F-09，同一画师仍在库，曾手动解绑 P/777 | 无 | `/ajax/illust/61` | `pending_identity` | 空 | P/777 | 空 |
| **F-07，旧画师解绑后移除，新画师复用 ID** | **无** | `/ajax/illust/62` | **`pending_identity`** | **空** | P/888 | **空** |
| F-07，有边界的对照 | 3 | `/ajax/illust/62` | `confirmed` | P/888（`auto`） | 空 | 已入围 |

**F-07 继续阻断，类别为存量解绑事件归属错误（`REVIEW.md` §1.1、§1.2）。** `src/server/main.js:426` 启动发现经 `src/server/wiring/startup-identity.js:77` 进入事务。无移除记录时，`src/server/identity/identity-events.js:28–36` 把事件序号下界取为 0，前一画师的解绑事件命中。独立探针在前两行均读到 `hasBindingRemoval=true`，在有移除事件的对照读到 `false`。`src/server/identity/startup-discovery.js:44–65` 因此把 F-07 的强证据转入候选分支，未进入 `src/server/identity/binding.js:178–186` 的自动落库路径，也未触发同文件 `:41–46` 的抓取入围。**F-09 已闭合**，定向用例在 `tests/integration/identity/1098-startup-source-discovery.test.mjs:177–198`。

复核 `rem-r5.md` 的持久化证据。独立探针用同名目录、相同平台名、相同历史事件时间构造「原画师仍在库」和「移除后重新收录」两库，逐行比较 `artist`、`artist_name`、`artist_folder`、`artist_selection`、`artist_fetch_scope`、`account`、`binding_candidate`、`identity_event`，得到 `IDENTITY_DB_EQUAL=8/8`，1 通过、0 失败。`PRAGMA table_info` 实测 `artist=[id,source_names,status]`、`artist_folder=[artist_id,rel_path]`、`identity_event=[id,kind,subject,detail,at]`。这组可达数据在当前查询输入上无法区分。记录了事件时间的 `src/server/db/migrations/001_identity.sql:52` 和仅插入状态的 `src/server/identity/repository.js:57–61` 与实测一致。

## 最高要求五项

| 判据 | 本轮核对 |
| --- | --- |
| 1. 功能完整 | **FAIL**。F-09 和有移除边界的 F-07 通过。无移除记录的 F-07 缺自动绑定与抓取入围。新增用例保留了这一义务的直接证据。 |
| 2. 模块化 | 范围内无新增结构违规。身份事件模块集中承载追加、列表、解绑记录、移除记录和解绑归属查询。移去身份事件职责，这些输出一并失效。仓储装配与移除写入在 `repository.js:33,283`，解绑写入在 `binding.js:253`，归属查询由 `startup-discovery.js:46` 消费。追加接口由身份绑定、命名和仓储消费，列表接口承载 `artist-panel/query.js:30` 与 `main.js:99` 的归档确认读取。域测试直接经过这些接口。与 r5 比对，归属快照的模块、依赖、seq 与 28 个状态持有者一致。唯一差异为用例，新增 `extends`、模块级可变状态及私有字段访问均为 0。体积检查通过。 |
| 3. 禁止补丁套补丁 | 解绑归属仍集中在 `hasBindingRemoval`，绑定与候选仍走 `autoAssociate`。本轮的 SQLite 事件修改仅用于测试夹具复原存量数据。 |
| 4. 禁止给不存在的东西加判定、校验 | 本轮新增公开接口与产品分支均为 0。测试在调用上游发现前实测解绑事件、移除缺席和 ID 重用。现有解绑查询有真实生产调用。 |
| 5. 必须留下良好的修改空间 | 两种解绑明细共享同一查询，自动确认和抓取入围由现有绑定链承载。本轮沿用集成夹具，无新增产品事实表示。 |

## 门禁与结论

| 命令或检查 | 独立结果 |
| --- | --- |
| F-07、F-09 定向串测 | 退出 1。4 项，3 通过，1 失败，0 跳过。失败为 F-07 无移除记录。 |
| `node --test --test-concurrency=1` 加直接联动回归清单 | 33 文件，退出 1。203 项，202 通过，1 失败，0 跳过。唯一失败为 F-07 无移除记录。清单含 `tests/integration/identity` 与 `tests/integration/library` 的全部测试、通知 1046/1053、抓取 `1098-catalog-start` 和 `task-routes`、平台 `1098-account-port-binding`、`1098-port-credentials`、`1098-pixiv-port-browser-session`、导入 `779-r2-roundtrip`。 |
| `node --test --test-concurrency=1`，隔离副本，Node v24.21.0，默认发现 | 退出 1。2,619 项，2,617 通过，1 失败，1 跳过，`duration_ms=626947.4845`。唯一失败为 F-07 无移除记录，实测 `pending_identity`，期望 `confirmed`。跳过的是 r5 B1 监听失败用例，全部候选端口被外部占用，夹具无法构造。 |
| `Get-ChildItem src,tests -Recurse -File`，按项目代码后缀筛选 `Length -gt 20000` | `SRC_CODE_COUNT=0`、`TESTS_CODE_COUNT=0`、`CODE_COUNT=0`。最大代码文件为 `src/server/main.js`（19,924 B）与 `tests/integration/waterfall/view.test.js`（19,926 B）。本轮用例文件 18,581 B。 |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B02` | 退出 0，`PASS BATCH-TABLE B02`。 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=1987`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`。102 文件，536 G，572 非 G，逐字节核查 38 项，`zip_compared=true`。 |
| `node tools/export-contract.mjs --seqs 1098 --out <临时目录>/contract.json` | 退出 0，`SNAPSHOT modules=481 seq=274/1 missing=0 state=28`。 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests`，另对唯一差异文件执行 `diff --no-index --check` | 工作区检查退出 0。基线比较有 1 个文件差异，空白诊断 0 条。 |

隔离副本覆盖当前候选的全部 `src/`、`tests/` 和当前测试使用的工件。`artifacts/B03/snapshots/` 历史副本未纳入本轮默认发现，其 91 项曾被 r5 的默认发现一并执行。比对两轮用例输出，r6 增加 F-07 红态 1 项，少跑上述历史用例 91 项，解释总数从 2,709 到 2,619 的差异。全量运行结束后，工作区与隔离副本的 1,579 个源码和测试文件各自与开跑前逐文件一致，`WORKTREE_DIFF_COUNT=0`、`SNAPSHOT_DIFF_COUNT=0`。全量日志为 `D:/tmp/r275-closing22-r6-zernz1rq/full.out`，标准错误 0 字节。

F-09 已闭合。F-07 仍阻断，新画师复用 ID 且库中缺少移除事件时，仍然无法自动确认和进入抓取范围。本轮功能完整与全量零失败门禁未通过。

CLOSING22_AUDIT_R6: FAIL
