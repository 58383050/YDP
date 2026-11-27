# B05 M5 方案整改 r17（二审全量 r5 FAIL/3 → F01／F02／F03 闭合，O1 随改）

- 对象：`artifacts/B05/m5-plan.md`。基线＝r16 后候选 **121643 B／667 行／SHA-256 `5dce1b68718c01db51f3dafe5116fcf1225322b72636417e9ec04d301f505ee1`**（整文件）。
- 按 F01 → F02 → F03 → O1 顺序逐条落盘；终态 `m5-plan.md` 整文件实测 **128537 B／680 行／SHA-256 `882739c79fdc48e397943dbd425af0c86824585e2c55a71268677b2e48ce7313`**（与本报告末行一致；方案正文口径见其末行 `M5_PLAN: PASS-READY bytes=128421 lines=679 sha256=3b7cb38f…`，两口径并列防漂移）。
- 本轮只写 `artifacts/B05/m5-plan.md` 与本报告；未跑构建/测试/校验器/提交。

## F01（阻断闭合）：完成重排判定取「两个簇投影」

- **改前原文摘录**（`orderOf` 注释）：`clusters 必传＝本轮完成物化后的簇（无缺省——重排判定只比较同一最终成员下完成前后的实际全序，不允许静默回退别的轮次簇）`；（runPending 判定）：`beforeKeys＝**完成物化前**对同一最终成员求值的 orderOf(artistId, 最终簇) 实际全序`。
- **改后原文摘录**（`m5-plan.md:157-161`）：`clusters 必传＝调用方显式给定的簇投影（无缺省）。完成重排判定取两次调用、同一最终成员：完成前＝「当前已生效簇投影」（view 当时实际在用的簇——getLatestCompletedRound→listClusters，无完成轮＝[]）；完成物化后＝「本轮最终簇投影」。不取 running 轮已物化尚未生效的簇充作完成前投影——view 在 running 期只读上一完成轮簇（§2.1）`；（`m5-plan.md:226-233` runPending）：`beforeKeys＝orderOf(artistId, 完成前当前已生效簇投影)——当前生效簇＝getLatestCompletedRound(artistId)→listClusters（复用既有只读读面，与 view 同源；无完成轮＝[]）；afterKeys＝orderOf(artistId, 本轮最终簇投影)＝本轮完成物化后的 listClusters`。
- **落在哪**：`m5-plan.md:157-161`（orderOf）、`:226-233`（runPending 判定契约）、`:88-90`（completeRound reordered 语义）、`:130-136`（orderChanged 输入契约）、`:612`（§6 688 两条具名断言重写）、`:613`（§6 689 生效簇投影→最终簇投影）。
- **断言**（§6 688）：普通新增（no_match）→ 完成前（生效簇投影＝[]）[O,N]、完成后同序 → **false** 只通知；**三页反例**：O@10、X@20、生效完成轮簇为空；N×O=match、N×X=no_match 部分发布 → 普通 refresh 输出 **[O,X,N]** 保位；T_old 结束 settle → 最终成员 {O,X,N}、最终簇 K={O,N} 定位 30 → 完成前（生效簇投影＝[]）**[O,X,N]**、完成后（K）**[X,O,N]** → **true** → 刷新/不保锚点/回顶各 1 次、唯一通知；失败／未提交不登记负向保留。

### ① 两次 orderOf 调用的实际参数与供货函数

- **beforeKeys**＝`orderOf({ artistId, clusters: 当前已生效簇投影 })`；供货＝既有 `repository.getLatestCompletedRound(artistId)` → `repository.listClusters(其 roundId)`（无完成轮 → 空数组）——与 view `sortedCards` 的簇读面**同源同值**（view 在 running 期只读上一完成轮簇，故这就是完成动作发生时用户眼前的排序投影）。
- **afterKeys**＝`orderOf({ artistId, clusters: 本轮最终簇投影 })`；供货＝本轮完成物化后的 `repository.listClusters(本 roundId)`。
- **两次调用同一最终成员**（冻结∪扩员）——成员集相同，差异只能来自簇投影变化（无簇→有簇、簇定位变化）造成的实际顺序变化。**不取 running 轮已物化尚未生效的簇**：逐组物化的簇行对本轮 view 尚未生效（view 只读 completed 轮），把它当「完成前」会把从未展示过的顺序当基准、漏掉真实置换。

## F02（阻断闭合）：重扫范围＝`origin_round_id` 权威关联事实

- **改前原文摘录**（前提①）：`重扫范围判定＝该候选行的批次归属：…实现＝按本轮候选行 (source, workId) 与重扫轮 H 的 crawl_work 登记行求交集（既有 repository 读面），交集非空且 H 的重扫队列仍有 queued/running → 前提 false；交集为空或 H 队列已终态 → 前提 true`。
- **改后原文摘录**（`m5-plan.md:410-411`）：`既有事实缺口正面处理…**权威关联事实＝M5 新增迁移 019_rescan_origin.sql：rescan_queue 增列 origin_round_id**——唯一写方＝crawl/repository.enqueueRescan（提交时写「该画师当时最新登记任务所属轮」，复用既有 latestTaskRoundForArtist 只读查询；该画师无任务行 → NULL）；认领/执行/失败重试/done/重启只翻转 entry 状态、不改 origin…前提消费＝M5 在 crawl/repository 追加只读查询 hasUnsettledRescanForArtistRound(artistId, roundId)：存在 artist_id=该画师 AND origin_round_id=该轮 AND status IN (queued/running/failed_retryable) 的队列行 → 该轮前提 false…origin_round_id 不同的队列行…不属于本轮范围，不阻塞当前轮（GM-326）…origin=NULL 行不参与任何轮的前提判定`。
- **落在哪**：`m5-plan.md:410-411`（前提定义）、`:414`（GM-326 落实句改 origin 口径）、`:507`（§3 rescan_queue.origin_round_id 登记行）、`:507-509`（§4 019 迁移行＋crawl/repository 职责行加写点与查询）、`:551-552`（§5 依赖行）、`:564`（§5 内部顺序 019 前置）、`:652`（§7 [选择]「重扫范围关联取法」）、`:607`（§6 683 无关旧轮与共享轮变体改 origin 口径）、`:608`（§6 684 隔离子句）、`:649`（§8 功能完整行）。
- **验收四项**（§6 683 同一前提）：①无关旧 E_H（origin=更早轮）重启回 queued 不挡独立 C/S——origin≠C，前提 true，S 发布、F 不发布、H 未关闭、不发 C 整轮 complete；②B 自身 queued 且零 H 登记（origin=R）不得迁移——`hasUnsettledRescanForArtistRound(B,R)`=true，零迁移；③自身 running 但零作品／全复用不得提前发布——origin=R 且 running，仍阻塞；④done 解除后入口 2/3 与启动入口 4 兑现原 R/B——A/f 不发布、全轮不关闭、不提前 complete。不预填 released／gate_pending、不手动 mark、不以 A 成功替代 B 前提。

### ② 重扫范围权威事实的读写矩阵

| 生命周期事件 | 谁写（唯一写方） | 写什么 | 谁读 |
|---|---|---|---|
| 提交（queue.submit→enqueueRescan） | `crawl/repository.enqueueRescan` | `{artist_id, origin_round_id=latestTaskRoundForArtist(artist), status='queued'}` 一次写入 | gates 前提（`hasUnsettledRescanForArtistRound`）、入口 1-4 |
| 认领（claimNextRescan） | `crawl/repository.claimNextRescan` | 仅 status→running；origin 不变 | 同上（running 仍阻塞） |
| 执行（executeRescanEntry→executeTask） | engine 经既有 scheduler/repository 写任务与 H 登记行；entry 不改 origin | H 轮/任务/作品照 B04 既有 | 无新增读方 |
| 失败重试（promoteFailedRescan） | `crawl/repository.promoteFailedRescan` | 仅 status→queued；origin 不变 | 同上（仍阻塞） |
| done（任务 done→updateRescan done） | `crawl/repository.updateRescan` | 仅 status→done；origin 不变 | 前提查询不再命中 → 解除 |
| 重启（queue.js:18—22 recover） | queue.js | 仅 running/failed_retryable→queued；origin 不变 | 同上（仍阻塞） |
| 前提求值（入口 1-4） | 只读 | — | `crawl/repository.hasUnsettledRescanForArtistRound(artistId, roundId)`（M5 追加只读导出） |

原件依据：GM-325「本轮历史重扫（如有）已完成」——前提对象必须是「与本轮关联」的重扫；GM-324 扫描期分离；GM-326 独立轮不等无关旧队列。`019_rescan_origin.sql` 为唯一持久结构变更（[选择] 见 §7）。

## F03（阻断闭合）：完成序 `completedSeq` 选轮

- **改前原文摘录**（`:67`）：`getLatestCompletedRound(artistId) -> { roundId, completedAt } | null  // 只取 status='completed'；按 completedAt 最大取最新完成轮，同刻并列按 roundId 最大，保证重复调用同一结果`。
- **改后原文摘录**（`m5-plan.md:67`）：`getLatestCompletedRound(artistId) -> { roundId, completedAt, completedSeq } | null  // 只取 status='completed'；按 completedSeq 最大（完成序，唯一单调）取最新完成轮——同刻 completedAt 无法区分完成先后，completedAt 仅随行返回供展示；保证重复调用同一结果`；（`:88-89` completeRound）：`同一次写入持久 completed_seq＝当时 similarity_round 全表 MAX(completed_seq)+1（完成序，唯一单调、持久恢复同态）——getLatestCompletedRound 的选轮依据`。
- **落在哪**：`m5-plan.md:67`（签名）、`:88-89`（completeRound 写点）、`:485`（§3 similarity_round 行加 completedSeq）、`:508`（§4 017 职责行）、`:653`（§7 [选择]「完成序取法」）、`:610`（§6 676 同刻 completedAt 分支）、`:622`（§6 687 completedSeq 持久恢复同态）、`:649`（§8）。
- **断言**（§6 676）：交错用例加**同刻 completedAt 分支**——两次 completeRound 注入同一 clock 值 T（main.js:63 Date.now 无必异值保证）→ getLatestCompletedRound 按 completedSeq 最大选中**后完成**的 S1（完整簇）而非先完成的 S2（roundId 更大但 seq 更小）→ 完成后真实 GET／view 及重启读取均消费 S1 的完整 O/N1/N2 连续簇；§6 687：completedSeq 持久恢复同态。

### ③ 完成先后事实的持久与选择依据

持久事实＝`similarity_round.completed_seq`（017 迁移列）；**唯一写点＝`completeRound`**（完成动作一次写入 `MAX(completed_seq)+1`，写序单调唯一，不受墙钟同刻影响）；**选择依据＝`getLatestCompletedRound` 按 `completedSeq` 最大**；**恢复口径＝seq 随行持久，重启后选择不变**；**消费方不变**＝view `sortedCards` 与完成事实核对仍经 `getLatestCompletedRound→listClusters` 单轮读。`completedAt` 保留为完成时刻展示事实（随行返回），不再承担选轮。无 sleep、无缓存、无前端拼簇、无第二轮状态机。

## O1（随改）

- **改前原文摘录**（`:676`）：`整文件实测（含末行）另记于 `m5-plan-remediation-r14.md` 末行`。
- **改后原文摘录**：`整文件实测（含末行）另记于 `m5-plan-remediation-r17.md` 末行`。
- **落在哪**：`m5-plan.md:676`。未改旧证据文件。

## 五项要求逐项表态（每项改法一句，不总括）

- **F01 两投影比较**：②③④before 供货与 view 同源（getLatestCompletedRound→listClusters 既有只读读面）、判定单点在 orderChanged，前端/B08 不加判定；⑤判定契约一处（completeRound 契约＋runPending），base_order_keys 仍单点审计。
- **F02 origin 关联**：②③origin 唯一写点在 enqueueRescan、前提查询唯一导出在 crawl/repository，复用 GM-325 既有前提语义，无第二发布器/映射缓存/定时补洞；④生命周期矩阵每个事件有唯一写方与读方、四项断言从真实域链进入；⑤关联事实一处持久（origin 列一处），四入口共用同一查询。
- **F03 completedSeq**：②③④写点唯一（completeRound）、列登记 §3、选择单点（getLatestCompletedRound），无 sleep/缓存/拼簇；⑤完成序一处持久一处消费，completedAt 降为展示事实一处声明。
- **O1 指针**：②③④仅登记指向对齐本轮载体，不改旧证据文件；⑤指纹口径单点表述。

REMEDIATION_R17: DONE bytes=128537 lines=680 sha256=882739c79fdc48e397943dbd425af0c86824585e2c55a71268677b2e48ce7313
