# CLOSING-22 独立二审 r3

B02 · seq 1098。基线为 `artifacts/closing-22/review-r2.md`，复核 `rem-r2.md` 对 F-06、F-07 的整改、本轮差异及直接消费方。按 `AGENTS.md` 最高要求五项与 `REVIEW.md` 判定。

## 候选与范围

Git HEAD 为 `4967394509cd78ddbaed279062ec895e0530ac03`。r2 副本与本轮候选的 `src/`、`tests/` 均为 1577 文件。逐路径 SHA-256 对比发现四处变动，分别为 `src/server/identity/candidate-reads.js`、`repository.js`、`startup-discovery.js` 和 `tests/integration/identity/1098-startup-source-discovery.test.mjs`。无文件增删。

按路径序数排序的清单指纹，r2 为 `2b9c72000655181a599e360f4e6605dd4a09b59e267803c27045d1d8c4a96351`，与 r2 报告一致。本轮为 `9c8e542673a8e9feef9cf7a476c82321410638859a95af674e366ad5784d07d4`。照 `rem-r2.md` 的 PowerShell `Sort-Object FullName` 顺序复算，本轮为 `22f59d98e2cbf86fe5d5d48af7a1cd1422aa7b8a01feca9cc21dc9c339bfb27e`，与整改报告一致。测试副本逐文件核对 `SNAPSHOT_DIFF_COUNT=0`，位于 `D:/tmp/r275-closing22-r3-gks7l6i_/candidate`。

方案 A 的强证据门以 `artifacts/closing-22/dispatch-exec.md:22` 至 `:25` 为准，核对原件 GM-003、GM-065、GM-073、GM-074、GM-168 和 GM-061。直接消费方覆盖人工绑定与候选处理、图库扫描与移除、通知、抓取任务与账户资格。seq 1098 原件 `S_CURRENT.json` 的 `S08-3/Pixiv` 登录与凭据隔离继续由既有用例验证。

## F-06 · 部分取证后恢复自动绑定

**原复现场景闭合。** `tests/integration/identity/1098-startup-source-discovery.test.mjs:312` 在 Pixiv 作品 62 首次返回 503 时观察到 P/777 为 `pending`，画师为 `pending_identity`，抓取范围为空。恢复后作品 61 总计只请求一次，作品 62 请求两次，画师变为 `confirmed`，P/777 绑定来源为 `auto`，进入抓取范围，待确认列表清空。`src/server/identity/startup-discovery.js:44` 至 `:54` 在同一事务内经 `autoAssociate` 写绑定，并结清匹配的候选。以 `node --test --test-concurrency=1 ../positive-r2.test.mjs` 和 `../positive-r3.test.mjs` 将相同新增用例在两版实码上对跑。r2 退出 1，两条均在确认状态断言失败。r3 退出 0，2 pass。

### F-08 · 现有待确认候选发生冲突时仍自动绑定 · FAIL

问题类别为**候选冲突未进入自动确认门**，属于 `REVIEW.md` §1.1。本轮 `startup-discovery.js:44` 至 `:54` 把 `decisions.length === 0` 改成「已存在候选均是 `pending`」，但 `candidates.size` 只计本次样本返回的账号。已有候选账号与本次唯一账号不同时，`:45` 仍放行，`:53` 只结清本次的匹配行。冲突候选仍待确认，画师已经经 `binding.js:169` 至 `:174` 确认并加入抓取范围，违反方案 A 的多候选与作者冲突只进候选约束。

| 独立复现 | r2 输出 | r3 输出 |
| --- | --- | --- |
| 回环站点首次扫描两件本地作品 61、62，分别得到 P/777、P/888。用户移走 61，加入 63、64，保留 62。第二次扫描的在库作品为 62、63、64，两件采样作品 62、63 同属 888，在库的 64 属于 777。两轮都经真实图库扫描和启动发现入口。 | 退出 0，`pending_identity`，候选 `["777","888"]`，账号 `[]`，`fetchScope=false`。 | 退出 1，`confirmed`，候选 `["777"]`，绑定 `[["888","auto"]]`，`fetchScope=true`。 |
| Pixiv 503 后等待重试期间，经实际 `POST /api/identify` 路由提交同一画师的 D 作品 51，两个站点作者标签分别入队 D/101 和 D/102。随后 Pixiv 恢复，两件本地 Pixiv 作品同属 P/777。 | 退出 0，`pending_identity`，保留 P/777、D/101、D/102，账号 `[]`，`fetchScope=false`。 | 退出 1，`confirmed`，保留 D/101、D/102，自动绑定 P/777，`fetchScope=true`。 |

在测试副本中执行 `node --test --test-concurrency=1 ../startup-only-r2.test.mjs`、`../startup-only-r3.test.mjs`、`../boundary-r2.test.mjs` 和 `../boundary-r3.test.mjs`。首个场景两版实际请求顺序均为 `61 → 62 → 62 → 63`。第二个场景通过 `identify.js:33` 的现有弱证据写入路径建立候选，未直接写测试数据行。

## F-07 · 画师 ID 重用与解绑记录

**由 r3 处理的移除通过，已有库仍可复现 F-07。** `tests/integration/identity/1098-startup-source-discovery.test.mjs:337` 通过实际绑定、解绑、文件夹移除和重用 ID 的链路验证 P/888 自动绑定并进入抓取。新画师再次解绑后仍正确撤出抓取范围。原 F-03 同身份人工解绑保护也通过。

未闭合的根因属于 `REVIEW.md` §1.1、§1.2。Git HEAD 的 `src/server/identity/binding.js:244` 已写入 `binding_removed`，同版本的 `src/server/identity/repository.js:279` 至 `:287` 清理画师时未写入存续期边界。本轮在 `src/server/identity/repository.js:275` 至 `:283` 对此后的移除写入 `artist_removed`。若既有库已经重用了 ID，`:417` 至 `:422` 的默认比较下界为 0，仍把旧画师事件交给 `startup-discovery.js:46` 阻止当前画师确认。这就是 `rem-r2.md` 提到的已有数据限制，受 GM-065 新收录应重新建立状态的要求约束。

用 r2 实码的图库扫描与账号路由建立同一个临时 SQLite 库。旧画师先绑定并解绑 P/777，扫描移除旧目录，随后扫描新目录使不同画师复用 ID 1。实查保有旧 `binding_removed` 的 `["account:1","artist:1"]`，`artist_removed` 行数为 0。再由 r3 发现入口处理同一库，回环站点对新作品 62 返回 P/888。执行 `node --test --test-concurrency=1 --test-name-pattern 'pre-remediation store' ../boundary-r3.test.mjs`，实际为 `pending_identity`、候选 `[["P","888"]]`、账号 `[]`、`fetchScope=false`，预期为 `confirmed` 且进入抓取范围。

## 本轮差异与最高要求五项

| 判据 | 本轮核对 |
| --- | --- |
| 功能完整 | F-06 原路径与本轮新发生的 F-07 通过。F-08 会在候选冲突未裁决时启动抓取。F-07 的已有库路径继续误用旧解绑状态。 |
| 模块化 | `candidate-reads.js` 的输出都属于候选读取，包括候选证据视图、单行、按画师查询及待确认索引。读点为身份仓储、识别结果和通知装配，字段在公开读面上。发现域负责本地样本和自动确认决策，账号写入与抓取入围仍由绑定域和抓取集合承接，清理事件仍由身份仓储事务写入。通知经 `notification-domain.js:41` 与 `:58` 消费待确认索引和候选视图。增量无新增 `extends`、私有字段访问或模块级可变状态。体积通过。 |
| 禁止补丁套补丁 | 绑定仍由 `autoAssociate → writeBinding` 写入，候选状态仍由 `setCandidateStatus` 写入，清理事件使用现有身份事件表。实查本轮没有平行绑定、重写规则或迁移。 |
| 禁止给不存在的东西加判定、校验 | `getCandidate` 与 `listArtistCandidates` 继续由生产调用方消费，新增的候选行 ID 用于结清候选，新事件类由解绑状态读取。确认门的错误放行及错误拦截分别记为 F-08、F-07。 |
| 修改空间 | 候选读取、绑定写入和移除写入边界集中。本轮两个功能阻断分别落在候选冲突的消解条件、解绑事件与画师存续期的关联，均有可运行证据。 |

## 独立门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1`，在隔离副本使用默认测试发现，包含历史验收用例 | 2705 tests / 2704 pass / 0 fail / 1 skipped，`NODE_TEST_EXIT=0`，`duration_ms=599745.976`。跳过项为 r5 B1 监听失败夹具，全部候选端口被外部占用。 |
| `node --test --test-concurrency=1 --test-name-pattern 'F-06\|F-07' tests/integration/identity/1098-startup-source-discovery.test.mjs` | 2 tests / 2 pass / 0 fail，退出 0。 |
| `node --test --test-concurrency=1` 加启动发现、身份绑定／路由／仓储、图库移除、抓取启动／任务路由、账号与端口凭据、Pixiv 会话与换口共 12 个文件 | 89 tests / 89 pass / 0 fail，退出 0。包含 F-01 至 F-07、生产组合根 Pixiv 启动发现、人工绑定与端口凭据隔离、S04 任务读取。 |
| `node --test --test-concurrency=1 tests/integration/identity/transaction.test.js tests/integration/library/renamer-removal.test.js tests/integration/notifications/1046-binding-candidate-view.test.js tests/integration/notifications/1053-dpy-and-candidate-providers.test.js` | 13 tests / 13 pass / 0 fail，退出 0。含事务回滚、按画师清理、A04 候选只读详情与确认后撤卡。 |
| `Get-ChildItem src,tests -Recurse -File`，按规定代码后缀筛选 `Length -gt 20000` | `SRC_CODE_COUNT=0`，`TESTS_CODE_COUNT=0`，`CODE_COUNT=0`。最大源码 `src/server/main.js` 为 19924 B，`identity/repository.js` 为 19908 B，最大用例 `tests/integration/waterfall/view.test.js` 为 19926 B。 |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B02` | 退出 0，`PASS BATCH-TABLE B02`。 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=1986`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`，102 文件，536 G、572 非 G，38 项逐字节核查，`zip_compared=true`。 |
| `node tools/export-contract.mjs --seqs 1098 --out <隔离目录>/contract.json` | 退出 0，`SNAPSHOT modules=480 seq=274/1 missing=0 state=28`。 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests` | 退出 0。 |

全量日志见 `D:/tmp/r275-closing22-r3-gks7l6i_/full.out`，标准错误为空。串测完成后复核工作区及隔离副本，`WORKTREE_FILES=1577 WORKTREE_DIFF_COUNT=0`、`CANDIDATE_FILES=1577 CANDIDATE_DIFF_COUNT=0`。

## 结论

F-06 的原复现闭合。F-07 的新增用例通过，由更早版本形成的 ID 重用仍可复现旧解绑记录阻断新画师。另有本轮引入的 F-08，存在冲突候选时仍会自动确认并加入抓取范围。定向、全量、体积、四支校验器及需求包检查通过，两个独立复现违反功能完整判据。

CLOSING22_AUDIT_R3: FAIL
