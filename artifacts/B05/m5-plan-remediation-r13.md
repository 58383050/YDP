# B05 M5 方案整改 r13（二审 r12 F12-01 闭合：B 前提解除后的真实推进入口）

- 对象：`artifacts/B05/m5-plan.md`。基线＝r12 后候选 **107850 B／645 行／SHA-256 `690577b8dc5cb87ecc14625f914f97f396231d9bc9b9e34c9a81f73b25d97443`**。
- 按「入口与时点 → 参数范围 → 验收断言 → 自证」顺序逐条落盘；终态 `m5-plan.md` 整文件实测 **111408 B／649 行／SHA-256 `beba2fbbc2ac84f51d8861ebc2c6537c0392e39e694d3d8521adfa6eced73975`**（与本报告末行一致；方案正文口径见其末行 `M5_PLAN: PASS-READY bytes=111293 lines=648 sha256=743f8c5d…`，两口径并列防漂移）。
- 本轮只写 `artifacts/B05/m5-plan.md` 与本报告；未跑构建/测试/校验器/提交。

## 入口与时点（第 1 步）

- **改了什么**：§2.4 部分发布推进段钉定 `gates.advancePartialRelease` 的**三个真实生产入口与时点**——全部挂在 engine 既有流程的既有事件点上，无定时器、无轮映射缓存、无第二触发器：
  - **入口 1 · 任务失败分支**：executeTask catch→`scheduler.failRetryable`（engine.js:153—158）后 → `advancePartialRelease({ roundId: task.round_id, artistId: task.artist_id })`（r12 既有，持续失败画师）。
  - **入口 2 · 任务完成收尾 guard 失败**：afterTask（engine.js:168—175）既有全轮 guard（:169）失败——该轮仍有其它画师未定任务、既有全轮 `markScanComplete`（:170）不执行——时，对刚完成任务所属画师 → `advancePartialRelease({ roundId, artistId })`；guard 通过时既有全轮路径逐字不变（:170 原样）。覆盖反例主时间线「B 的 R 任务在重扫完成后成功收尾，但被 A 的未定任务挡住全轮 guard」——B 的自身收尾就是 B 的推进触发点。
  - **入口 3 · 重扫队列终态**：executeRescanEntry 中该画师重扫任务 done → 队列项置 done（engine.js:219）后 → `advancePartialRelease({ artistId })`（画师全域形态）。覆盖「B 的 R 任务先收尾（当时前提未满足、入口 2 无操作）、重扫后完成」的交错；H 自身已由其 afterTask（engine.js:148）正常收尾、revisited 成功不在 H 复制候选（engine.js:49—54 跳过），对 H 无操作。
  时点＝每个入口实时求值前提；入口 2/3 合计覆盖两种交错；B04 全轮 guard（engine.js:169—170）常规路径原样保留。
- **落在哪**：`m5-plan.md:389-393`（入口 1/2/3 与时点）。

## 参数范围（第 2 步）

- **改了什么**：①前提补「入口 3 的画师全域形态＝对该画师每个含候选行的未关轮**逐组**求值同一前提（候选行按既有 `crawl_work.round_id` 分组，不建映射缓存）」；②动作补参数两形态——`{ roundId, artistId }`（入口 1/2，单轮单画师）与 `{ artistId }`（入口 3，gates 按该画师候选行的既有 round_id 分组、对每组执行同一画师域两步）。两形态都在 gates 内、都经 `markScanComplete`/`applySimilarity` 的画师域参数执行；发布仍唯一归 `applySimilarity`；`closeIfIdle` 仍全轮计数。
- **落在哪**：`m5-plan.md:394-395`。

### B 前提解除后谁在什么时点调 mark/apply（函数名＋参数＋触发条件）

- **触发条件与入口**（二选一，均 engine 既有流程）：
  1. **B 的 R 任务在重扫完成后成功收尾** → `engine.afterTask(B 的任务)`（executeTask 成功路径 engine.js:147—148）→ 全轮 guard 失败（A 的 failed_retryable 使 `roundHasUnsettledTasks(R)`=true）→ **入口 2**：`gates.advancePartialRelease({ roundId: R, artistId: B })`。
  2. **B 的 R 任务已在重扫进行中先收尾**（入口 2 当时因「B 有进行中重扫」前提未满足、无操作）→ B 的重扫任务在 H 内 done、队列项置 done（engine.js:219）→ **入口 3**：`gates.advancePartialRelease({ artistId: B })`。
- **gates 内动作**（前提按 B 求值通过后）：`gates.markScanComplete(R, { artistId: B })`——只把 (R,B) 的候选 b 转 gate_pending（行级 `crawl_work.artist_id` 过滤；A 的行不动）→ `gates.applySimilarity(R, { artistId: B })`——只按既有发布判定发布 B 的 gate_pending 行：b latest 回执 similarityOk=true → released（因 A 的 candidate/gate_pending 残留如实落 **partial_released**）。发布判定本体零改动、仍唯一归 `applySimilarity`。

### A 持续失败时 R 为何仍不关闭、不提前发整轮完成

**R 不关闭**：`rounds.closeIfIdle(R)` 的关轮前置＝该轮无未定任务（queued/running/yielding/failed_retryable 皆无）且无 candidate/gate_pending 待发布残留——A 持续失败使 A 的任务停留 failed_retryable、f 停 candidate/gate_pending，两项前置均不满足（repository.js:61—79 全轮计数语义不变）；入口 2/3 的画师域推进不迁移 A 的任何行，也不触碰该计数。**不提前发整轮完成**：A 的 f 必要对未终态 → A 相似轮 `planPairs` 有 pending、页对未全终态；且 `roundSettledOf(R,A)`=false（A 在 R 有未定任务/待发布残留）——完成判据两条件均不成立，`completeRound` 不发（§2.1）；B 侧：b 发布后 B 自身范围（无未定任务、无待发布残留）settle=true，B 的相似轮按自身页对终态正常唯一完成——两画师完成互不等待也互不误报（GM-325 成功部分先显示、GM-326 独立轮不等待）。

## 验收断言（第 3 步）

- **改了什么**：§6 683 共享轮变体整段重写——真实共享 R、B 重扫队列、admission／engine／gates 进入，禁手动 mark／直接调 advance(B) 替代生产入口、禁以 A 成功为 B 发布前置；B 前提解除后的两个推进入口（①入口 2 afterTask guard 失败推进、②入口 3 重扫队列终态推进，H 全复用 b 成功回执、不在 H 复制候选）各自断言：b 经原 R 发布（partial_released 形态如实）、A 的 f 仍不发布、R 不关闭、不提前发整轮完成（`roundSettledOf(R)=false`）、各画师范围真正 settle 后才各自唯一完成；含任务阶段重启（恢复后各入口实时重判前提）。§6 684「部分发布推进隔离」的 B 发布链同步改为入口 2/3 真实 engine 调用。
- **落在哪**：`m5-plan.md:589`（§6 683）、`:590`（§6 684）。

## 自证（第 4 步）

- **改了什么**：§4 crawl/engine.js 职责行改「三个调用点（任务失败分支、afterTask 全轮 guard 失败时对刚完成画师、重扫队列项 done 后按画师全域），不改记录处理、回执、既有全轮 guard 与重试链」；§5 接缝行改「三入口推进」；§8 模块化行同步；指纹口径指针 r12→r13。
- **落在哪**：`m5-plan.md:482`（§4 engine）、`:530`（§5 接缝行）、`:633`（§8 模块化）、`:645`（指纹口径段）。

## 五项要求逐条表态（每项改法逐条一句，不总括）

- **入口与时点**：②③三个入口全部挂在 engine 既有事件点（失败分支、既有 afterTask guard、既有重扫队列终态），无第二触发器/定时器/映射缓存；④入口 2 只在既有全轮 guard 判定为失败后才调用、guard 通过路径逐字不变，无重复判定面；⑤入口定义一处、时点写实（engine.js 行号），不新增状态表示。
- **参数范围**：②画师全域形态在 gates 内按既有 `crawl_work.round_id` 分组逐组推进，复用既有事实查询、无缓存；③发布仍唯一归 `applySimilarity`、`closeIfIdle` 全轮计数不变，无双发布器；④两形态均有具名入口调用方与 §6 断言，非无调用方公开面；⑤分组规则一处（既有 round_id 列），与单轮形态共用同一画师域两步。
- **验收断言**：②③④从真实共享 R、B 重扫队列、admission／engine／gates 链进入，禁手动 mark/替身/以 A 成功为前置；⑤两交错变体与重启落既有 §6 683/684 结构，复用 closeIfIdle 与 settle 闸既有口径，无新夹具层。
- **自证同步**：②③④仅职责/接缝措辞对齐三入口契约，不新增接口；⑤供货、判定、验收指向同一入口集，无第二份表示。

REMEDIATION_R13: DONE bytes=111408 lines=649 sha256=beba2fbbc2ac84f51d8861ebc2c6537c0392e39e694d3d8521adfa6eced73975
