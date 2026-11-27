# B09 施工整改 r5b（只修 N2：可继续判定错）

B09_REMEDIATION_R5B: DONE 1 / PARTIAL 0
- 已读 5 个指定文件：repository.js / view.js / group-results.js / page-restore.js / MiscSearchPage.vue。
- 根因：repository.js 的 UNDECIDED 把 no_match 也算作未决（旧 :9、:12），progressOf 据此给 canContinue（旧 :110）。
- 对照：advance-plan.js 的 planQuery 只对 pending/failed 重问，no_match/conflict/verified 一律 skip；advance.js 对 file_missing 也 continue 不做功。
- 判据：G-CAND-547 第 3 段「下次打开只恢复未决待办和未完任务」——no_match 是已判定结果，不是待办。

## 修法
- src/server/misc-search/repository.js:9    STATUSES 只作计数列，不再兼任「未决集合」。
- src/server/misc-search/repository.js:12-19 awaitingWork(image)：唯一状态判定——pending，或 failed 且非 file_missing。
- src/server/misc-search/repository.js:57  同根复用改调 hasAwaitingWork（原来按 undecidedCount 复用）。
- src/server/misc-search/repository.js:112-121 progressOf/hasAwaitingWork 只取 status/failure_reason 两列；progressOf 的 canContinue 改调它。
- 判定只有一处权威实现：progressOf 与 createBatch 复用共用 hasAwaitingWork→awaitingWork；前端 page-restore.js 与 MiscSearchPage.vue 未改，仍只消费服务端 canContinue。
- 未改 advance-plan.js / advance.js：不在允许写清单内；其行为（skip / file_missing continue）正是判定依据，二者现由 awaitingWork 保持一致。
- N1 未回退：requireWritable 的 closedAt !== sessionGeneration 世代比对原样（repository.js:133-137）。

## 红→绿
- 新增 tests/unit/misc-search/526-can-continue.test.js：红态实测 canContinue=true（期望 false）、reused=true（期望 false），2 条断言失败。
- 新增 tests/integration/misc-search/526-can-continue-closeout.test.js：真实 SQLite 文件 + 关库后新库对象重开。
- 用例 1：只剩 no_match 时 read.canContinue=false、list().batches[0].canContinue=false（红态为 true 且点继续 processed:0）。
- 用例 2：重开后仍有 2 条真实待办时 processed=2（非 0 空转），推进到只剩 no_match 后 canContinue=false。
- 边界：只剩 conflict 不可继续（advance 对它只 skip，人工核实走结果页冲突区）；只剩 failed(file_missing) 不可继续（advance 对它 continue）。
- 同根复用：只剩已判定行的 open 批次不再被当作未完成任务复用（改为新扫描）。
- 更正过期断言：tests/integration/misc-search/526-batch-continue.test.js 末条原按旧事实断言「仅剩 no_match 时 canContinue=true」，改为 false，并保留 counts.no_match=1 断言（同一事实不留第二份判定）。

## 证据（命令 + 实际输出）
- node --test tests/integration/misc-search/526-batch-persist.test.js tests/unit/misc-search/** tests/unit/web/** → tests 206 / pass 206 / fail 0 / skipped 0。
- node --test tests/integration/misc-search/** → tests 22 / pass 22 / fail 0。
- node tools/verify-readers.mjs → 末行 PASS ZERO-READER keys=1214。
- 体积：repository.js 10178 B、526-can-continue.test.js 3813 B、526-can-continue-closeout.test.js 3875 B；>20000 B 的 count=0。
- 注：Node v24.21.0 的 node --test <dir> 不接受目录（Cannot find module），gate 用等价 glob 展开，覆盖同一批文件。

## 自证不违反最高要求第 2—5 项
- 第 2 项 模块化：判定下沉到 repository 单函数 awaitingWork/hasAwaitingWork，无新模块、无新 extends、无新增全局可变状态；三文件均 <20 KB。
- 第 3 项 禁止补丁套补丁：删除旧 UNDECIDED/undecidedCount 计算，canContinue 与同根复用收敛到同一判定，未叠兼容层。
- 第 4 项 禁止给不存在的东西加判定：未新增对外公开面（hasAwaitingWork 供本仓库两个内部调用方），未写不可达分支或未来回退。
- 第 5 项 修改空间：同一事实（能否继续）只有一处实现；改判定只动 awaitingWork 一处，页面与用例不改。

