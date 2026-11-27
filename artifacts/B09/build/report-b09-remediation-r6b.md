# B09 施工整改 r6b 报告

B09_REMEDIATION_R6B: DONE 1 / PARTIAL 0


## 1. 已读清单（只读）
- artifacts/B09/build/report-b09-r6a.md（事实表，已复核）
- src/server/misc-search/repository.js（awaitingWork/progressOf/closeBatch）
- src/server/misc-search/advance-plan.js（planQuery）
- src/web/misc-search/page-restore.js（canContinue 消费）
- tests/integration/misc-search/526-batch-persist.test.js（现有 526 断言）
- src/server/misc-search/view.js（只读核对，不涉及本改）
- 第 6 个：src/server/wiring/misc-search.js（推进编排，先登记后读）
- 第 7 个：src/server/misc-search/advance.js（skip/processed 语义，先登记后读）

## 2. 改法（恢复／再查分离，各一处权威）
- 恢复侧新权威 src/server/misc-search/restore-plan.js:10-18：
eedsRestore 认 pending／no_match／conflict／可重试 failed；erified 不恢复（G547 第 2 段）。
- 再查侧原权威 src/server/misc-search/advance-plan.js:14-17 
eedsQuery（pending＋非 file_missing 的 failed）与 :26-31 planQuery；no_match／conflict 仍 skip，N2 不变。
- 仓库只做接线 src/server/misc-search/repository.js:106-126：progressOf 同出 canContinue（needsQuery）与 canRestore（batchNeedsRestore），两个问题各自唯一来源。
- 页面恢复 src/web/misc-search/page-restore.js:6 改读 canRestore；继续按钮仍读 canContinue，两件事不再互相冒充。
- 删除仓库内重复的 waitingWork 副本，hasAwaitingWork 复用 
eedsQuery（同一事实只表示一处）。

## 3. failed(file_missing) 口径
- 采用口径：**不恢复、可补问**。依据：G547 第 1 段列举「原创或画师身份尚未核实、来源候选冲突、无匹配待人工判断、被限流/网络失败待重试、以及已启动但尚未完成的搜图进度」不含「文件不存在」；第 2 段只禁止为清历史删原图，不判该行去留 → **恢复侧原文未覆盖**，不推断新增保留义务（estore-plan.js:5,7,13）。
- 再查侧仍属单图 query 集合（dvance-plan.js:8,29）；文件恢复可读时补问一次，读不到则如实记 missing。该不对称由用例 526-restore-plan.test.js:22-32 锁住。

## 4. 红→绿证据
- 红态（临时把 page-restore 还原为 canContinue，跑完即还原）：
  
ode --test tests/integration/misc-search/526-restore-undecided.test.js → fail 1，断言「页面恢复选择能取到该批次」失败；用例内 emaining:2 却恢复不到。
- 绿态（现行字节）：同命令 2/2 pass；gate 全量 	ests 222 / pass 222 / fail 0。
- 新用例：	ests/unit/misc-search/526-restore-plan.test.js（4 条判定）、	ests/integration/misc-search/526-restore-undecided.test.js（2 条真实 SQLite 跨对象重开：只剩 no_match／conflict 恢复且推进 0 查询；恢复后只推进 pending）。

## 5. 不回退核对（N1／N2／F04）
- N1 关闭后晚到不写回：epository.js 的 equireWritable／equireOpenBatch 未改；用例 526-batch-persist.test.js「关闭后在途晚到结果不得写回」仍 pass（gate 内）。
- N2 只剩 no_match 不可推进：canContinue 仍只认 needsQuery；526-can-continue-closeout.test.js、526-can-continue.test.js 全 pass。
- F04 closed 批次可继续：openBatchForContinue 未改；526-batch-continue.test.js、526-continue-batch.test.js 全 pass。

## 6. gate 实测（仅本单允许项）
- 
ode --test --test-timeout=60000 "tests/unit/misc-search/**/*.test.js" "tests/integration/misc-search/**/*.test.js" "tests/unit/web/**/*.test.js" → 	ests 222 / pass 222 / fail 0 / skipped 0。
- 
ode tools/verify-readers.mjs → 末行 PASS ZERO-READER keys=1215。
- 体积：代码扩展名（js/mjs/cjs/jsx/ts/tsx/vue/css/scss/sass/less/html）CODE_MAX=19992、CODE_OVER=0；超 20 KB 的 2 件为既有 JSON 数据表（pinyin-table.json、	ag-cn.json），不在钩子扩展名内、本单未触碰。

## 7. 五项自证（逐项一行）
1. 功能完整：G547 第 1／3 段恢复义务落到 estore-plan.js:10-18，证据为 526-restore-undecided.test.js 两条真实 SQLite 用例（重开后恢复到列表、推进 0 查询、pending 可续推）。
2. 模块化：恢复判定与再查判定各自纯函数、单向被 repository 引用；无新 extends；无新增全局可变状态；单文件最大 19992 B ≤ 20000。
3. 禁止补丁套补丁：删掉仓库内 waitingWork 副本，canContinue 与 canRestore 各只有一处权威，无覆写／旁路。
4. 禁止给不存在的东西加判定：canRestore／
eedsQuery 均有真实消费方（页面恢复、progressOf），无不可达分支。
5. 修改空间：新增恢复规则只改 estore-plan.js 一处；再查规则只改 dvance-plan.js 一处；同一事实不再两处表示。

B09_REMEDIATION_R6B: DONE 1 / PARTIAL 0
