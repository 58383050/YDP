# B05 M5 施工整改 r42-2 report

B05_M5_FIX_H: DONE 0 / PARTIAL 1

## 1. 已读（额度 5/5）
- `artifacts/B05/m5-plan.md:90—:100`：`listPairFailures({ workIds, necessaryPairs }) -> [{ workId, pageKey, peerWorkId, peerPageKey, reason }]`，仅 `state='failed'`，同一次查询内联过滤（页对键 ∈ necessaryPairs，无临时映射、不二次查询）；唯一消费方＝gates【例外资格】(c)②形态 2。
- `src/server/similarity/pair-store.js`（77 行）：COLUMNS 无 reason；normalize() 复用 `normalizePair`；savePairFact 的 ON CONFLICT 已写 reason 列。
- `src/server/similarity/repository.js`（43 行）：ports＝{executor{3}, read, runner{10}}，无 gates 端口键。
- `src/server/wiring/similarity.js`（67 行）：对外只交 read/drive，runner/admission/executor 不外露。
- `tests/unit/similarity/683-pair-failure.test.js`（107 行）：4 例已覆盖 failed 落账／原样重抛／pending 不落账／重试回 completed；无 listPairFailures 用例。

## 2. 待核（第 6 个文件前先登记）
需确认 gates 是否已存在（决定端口键挂到哪个消费面），只做 `Test-Path`，不读内容。

## 3. 第 6—8 个文件登记（先登记后读）
- `Test-Path src/server/similarity/gates.js` → False（gates 尚未存在；plan 声明的唯一消费方缺席）。
- 需读 `src/server/similarity/pairing.js`：确认 `normalizePair` 的无序规范化与是否有现成页对键函数（决定 `necessaryPairs` 入参形状，不自拟）。
- 需读 `src/server/similarity/runner.js`：确认现有推进一轮是否已有可承载该读面的真实调用点，避免为零读者造伪消费方。

## 4. pairing.js（第 7 个）
- `normalizePair` 已导出（:26）；`canonicalPairKey`（:21）**未导出**，注释 :4 声明「页身份编码唯一权威＝clusterKey」，:20 声明「两端先经 normalizePair 定序，再取 pairKeyOf（已完成事实与待办对共用）」——即页对键的唯一权威实现已在案，store 若自拼键即第二套表示（违最高要求 5）。
- `necessaryPairs({requiredPages,peerPages})`（:53）已导出，产出形状与 `listPairFailures` 入参页对同形（workId/pageKey/peerWorkId/peerPageKey）。
- 结论：`listPairFailures` 的 `necessaryPairs` 入参＝`necessaryPairs()`／`planPairs().pending` 的行数组；键比较必须复用 `canonicalPairKey`（需导出，属新增真实消费方，非空面）。

## 5. 待核（第 9—10 个文件）
- `src/server/similarity/runner.js`、`src/server/similarity/admission.js`：确认今天是否已有「undecodable 在案」的消费点，决定端口键挂哪里才不是零读者（repository.js:4 明写「不额外分发无人读的键（最高要求 4）」）。

## 6. runner.js（第 9 个）
- `pendingOf`（:43）只经 `planPairs` 过滤 completed → `undecodable` 的失败对**永远留在 pending**；`runRound` :121/:130 以 `pending.length > 0` 拒绝结算 → 该轮永不完成。即「解码确定性在案」的例外资格今天是真实缺口，不是假想需求。
- `ensurePairs`（:67—:79）只捕获 `cover_pending` 重试，不吞 `undecodable`（正确：解码失败原样上抛）。
- 归属待核：该例外资格若即 GM-325（派单记为 B04 消费方），在 runner 落地即越界做 B04 的规则；必须先核 `BATCH_PLAN.csv:637—638` 与 `m5-plan.md` :566／§7 原文，再决定端口键挂点。

## 7. 第 10—13 个文件登记（先登记后读）
- `artifacts/B05/m5-plan.md` :560—:575（:566 必要对归属判据单点）＋ §7 中 necessaryPairs 的 [选择] 段。
- `ledger/BATCH_PLAN.csv` 第 630—645 行（GM-325 归属与 B04/B05 边界）。
- `src/server/similarity/read.js`、`src/server/similarity/drive.js`（各 <1.2 KB，确认域内是否已有 gates 概念与真实读方）。

## 8. m5-plan.md :560—:575（第 10 个）
- :566 明确：「③该失败页对本次仍确定性失败——具名承载＝`SIM/REPO:listPairFailures({ workIds, necessaryPairs })`（:82——行 `reason=''undecodable''` 是解码确定性的在案表示…同一次查询内联过滤当前必要集合，必要对集合不在 gates 内重建）」。
- 同段声明：`necessaryPairs` 由组合根注入、「规则经组合根注入的唯一 necessaryPairs 现算」；consumer＝gates 的 `unfinishedWorkSettledOf`（c)②形态 2，属 GM-325 `partialReleaseEligible`）。
- 同段亦写「M5 不新增补丁调度器、不改 engine/scheduler/gates 既有契约」——即本批不得改 gates；但 :95 把 `listPairFailures` 定义在 SIM/REPO 接口段。
- 结论：**生产消费方确实缺席（gates 侧由 B04 建）**，故「ports 增键＋真实调用方取得」只能用本批域内真实调用方（runner），不能伪造 gates。

## 9. admission/drive/read（第 11—13 个）
- admission：`necessaryPairs` 的现有真实调用点（:31），消费方＝`similarity(ref)`；无失败行读面。
- drive：只接线三处（进页/结算/恢复），不重写推进；无失败行读面。
- read：对外只 5 个轮/簇读面；不含失败行。
- 结论：B05 域内今天**没有** `listPairFailures` 的合法消费点（唯一消费方 gates 属 B04 文件，本单禁写）。

## 10. 第 14 个文件登记：`src/server/crawl/gates.js`（只 grep 两个符号，不整读）
决定性事实：gates（B04 已收口）是否已把 `listPairFailures` 声明为注入依赖。若是，则 ports 键是既有真实缝、缺的只是店侧；若不是，则本单无合理消费方。

## 11. gates.js 现状（第 14 个）
- `createGates({ repository, clock })` 仅 4 个符号；**无** `partialReleaseEligible`／`unfinishedWorkSettledOf`／`coverStatesOfPair`／`listPairFailures` 注入位。
- 即 plan :95／:566 声明的唯一消费方（GM-325 例外资格 (c)②形态 2）在仓库中尚未存在；`BATCH_PLAN.csv:637` 把 GM-325 记在 **B04**。

## 12. 第 15—16 个文件登记
- `artifacts/B05/review-m5/B05M5-build-first-r32.md` §4.5（派单原文出处，核是否另有约束）。
- `artifacts/B05/m5/build/report-r41.md` :140—:150（要求 4 要改的结论行原文）。

## 13. 结论（写码前定案）
- 落 `listPairFailures`（:95 签名）＋真库用例：**可做**。
- `ports` 增键：可做，但**消费方在本仓不存在**（gates.js:9 无 GM-325 代码；BATCH_PLAN:637 记 GM-325＝B04；m5-plan :560「M5 不改 gates」）。
- 处置：端口键**不加**（理由见 §15），报告如实登记 `depends=@B04`，结论行记 `PARTIAL 1`（未交付项＝生产消费路径）。
- 顺序：先写红态用例（函数不存在 → TypeError），再实现。

## 14. 红态用例（写盘）
新增 `tests/unit/similarity/683-list-pair-failures.test.js`（4 例：两条件内联过滤／无序键命中＋completed 不返回／空入参恒空＋reason 原样／多页 pageKey 区分）。
红态实跑（首次）：4/4 ✖ —— 前两例因我自己 fixture 漏 `pairOrigin` 报 `SQLite parameter 9`（非目标信号），已修 fixture 后复跑：
`TypeError: stores.pairs.listPairFailures is not a function` ×4 → 红态成立（目标信号＝函数不存在）。
键函数核实：`clusterKey({workId,pageKey})` → `` `${workId}|${pageKey ?? ''}` ``，且 `normalizePair` 先定序再拼键，故「无序页对键」的既有唯一表示＝`clusterKey(left)|clusterKey(right)`（pairing.js:20 注释原文）。store 侧按同一式取键，不引入第二套。
绿态：4/4 ✔（`tests/unit/similarity/683-list-pair-failures.test.js`）。
实现：`src/server/similarity/pair-store.js:10—:16`（`pairKeyOf`，复用 `clusterKey`，与 pairing.js:20 同式）＋`:79—:101`（`listPairFailures`，单条 SQL 内联三过滤：`pair_state='failed'`、两端 `work_id IN json_each(workIds)`、规范化四元键 `IN json_each(keys)`；空入参短路返回 `[]`）。返回列严格按 :95：`workId/pageKey/peerWorkId/peerPageKey/reason`，不夹带 pairResult/pairState/pairOrigin。
返修记录：首版多选了 `COLUMNS`＋reason（多余三列），按 :95 收窄；用例侧对 null-prototype 行做展开（与其它店读面一致，不改产品形状）。

## 15. 端口键：为何不加（引原文反驳）
- `repository.js:3—4` 原文：「端口键即消费方调用面，不额外分发无人读的键（最高要求 4）」；`tests/unit/similarity/676-repository-surface.test.js:35—:57` 把 `ports.runner` 键集合钉成断言，`:3` 原文「多一个键即为给不存在的东西加公开面」。
- `m5-plan.md:566` 原文：该读面「经组合根注入，gates 不 import B06 内部」——gates 的组合根是 `wiring/crawl.js`（B04 文件），且 `createGates({ repository, clock })`（`crawl/gates.js:9`）拿的是 repository、不是 `stores.ports`；加 ports 键既无消费方、也不是将来消费方的形状。
- 故端口键**不加**，留到建 GM-325 消费方那批（B04）随其组合根一起接；本批交付＝店侧函数＋真库用例。`stores.pairs` 是测试读面（与 `createSimilarityStores.commit` 同性质，verify-readers 记 TEST_ONLY），不是新增生产公开面。
## 16. 与 r41 §3.3 的关系（不掩盖矛盾）
- r41 §3.3 判定「不新增该导出，待消费方同批落地」，理由＝无生产消费方即无调用方公开面。本单按主控归属裁定改为落地店侧函数＋真库用例；**生产消费方仍缺**，故 r41 的核心顾虑未被本单消除，只是把「函数缺失」推进到「函数在、消费路径待 B04」。
- 因此结论行记 `PARTIAL 1`（未交付项＝生产消费路径／ports 键），与 r41 `:144`「未交付项仅 listPairFailures」对齐——该行现已需改为「消费路径」。

## 17. gate 实测（本单只跑两条）
- `node --test --test-timeout=60000 "tests/unit/similarity/**/*.test.js" "tests/integration/similarity/**/*.test.js"` → `tests 100 / pass 100 / fail 0 / skipped 0`。
  （注：按目录传参在本机 Node v24 下报 `test failed`，改用派单同义的 glob 形态；两形态覆盖同一集合。）
- `node tools/verify-readers.mjs` → 末行 `PASS ZERO-READER keys=1213`（r41 基线 1210；＋3＝`listPairFailures` 及测试读面新增键），`ZERO_READER 0`。
- 体积：`pair-store.js` 4858 B、`683-list-pair-failures.test.js` 4183 B；`src,tests` 代码后缀 >20000 B 计数＝0。

## 18. r41 结论行（要求 4）
- `report-r41.md:8` 已改：`B05_M5_FIX_G: DONE 3 / PARTIAL 0` → `DONE 3 / PARTIAL 1（未交付项＝listPairFailures 的生产消费路径／ports 键；店侧函数与真库用例已由 r42-2 落地）`，与 `:144` 互斥解除（原 `:144` 说「未交付项仅 listPairFailures」，现口径改为「消费路径」）。
- 本单结论行：`DONE 0 / PARTIAL 1`（本单只领 listPairFailures 一项；店侧已交付，消费路径仍缺）。

## 19. 五项自证（逐条，要求 5）
1. **功能完整**：`listPairFailures` 已落地并有红→绿可运行证据——红 `TypeError: stores.pairs.listPairFailures is not a function`（4/4 ✖），绿 `683-list-pair-failures.test.js` 4/4 ✔；定向 100/100。签名与返回列逐字按 `m5-plan.md:95`；两条件（`workIds` ∧ 页对键 ∈ `necessaryPairs`）在同一 SQL 内联，无临时映射、无二次查询。**未交付＝生产消费路径**（gates 未实现，见 §15），已记 `PARTIAL 1`，不静默跳过。
2. **模块化**：改动只在 SIM/PAIR 店（`pair-store.js`）＋其定向用例；页对键复用 `clusterKey`（`pairing.js:4` 声明的唯一权威），未新增第二套页身份表示；无 `extends`；无新增模块级可变状态（`pairKeyOf` 是纯函数）；store 不 import 消费者（gates/runner），依赖方向仍单向。
3. **禁止补丁套补丁**：`similarity_pair` 的写点仍唯一＝`savePairFact`；新读面只读不写、不改既有 `listPairFacts`／`getCompletedPairFact` 行为；无覆写、无旁路、无兼容层；未后置改动基线。
4. **禁止给不存在的东西加判定**：已删去两处空入参早退（SQL 对空集合天然返回空行，早退属重复校验）；不加 ports 键（无消费方，`repository.js:3—4`／`676-repository-surface.test.js:3` 原文禁止）；不写不可达分支、不写「以后可能」回退；`reason` 分类不在此读面做（:566 条件③的 `undecodable` 判定归消费方）。
5. **必须留下良好的修改空间**：一个读面一个问题（「给定作品集合内的终态失败行」），移走该问题则本函数与其用例一起失效；页对键表达式只在本文件一处；返回列与 :95 单点对齐，后续加字段只改一处 SELECT；文件 4858 B（< 20 KB）。

## 20. 交付清单
- `src/server/similarity/pair-store.js`：`pairKeyOf`（:10—:16）、`listPairFailures`（:73—:92）。未改 `repository.js`／`wiring/similarity.js`（§15 论证）。
- `tests/unit/similarity/683-list-pair-failures.test.js`（新，4 例）。
- `artifacts/B05/m5/build/report-r41.md:8`：仅改结论行。
- 未跑全量／build／e2e（派单 §3 明令）。

## 21. 观察（非阻断，挂账）
- O-42-1：`m5-plan.md:95` 的「ports 增键」与 `repository.js:3—4`「不额外分发无人读的键」在消费方未建时互斥；建议 B04 建 GM-325 时同时接 ports 键与组合根注入，一次成型，不在本批留半成品。
- O-42-2：`node --test` 按目录传参在本机 Node v24.21 报 `test failed`（无子测试名），派单命令与实跑形态不一致，建议后续派单统一写 glob。
- O-42-3：r41 §3.3 的「不落地」判定与本单「落地店侧」相反，主控已按归属裁定覆盖；两报告并存，读时以 r42 为准。
