# B05 M5 方案整改 r14（二审 r13 F13-01 闭合：终态提交→推进中断窗口的恢复求值入口）

- 对象：`artifacts/B05/m5-plan.md`。基线＝r13 后候选 **111408 B／649 行／SHA-256 `beba2fbbc2ac84f51d8861ebc2c6537c0392e39e694d3d8521adfa6eced73975`**。
- 按「恢复求值入口 → 持久协议 → 重启断言 4 条 → 自证」顺序逐条落盘；终态 `m5-plan.md` 整文件实测 **115442 B／652 行／SHA-256 `6b229aff6e7e144d5a54d49608011d68adadcc2ff60fd8db5f0e4f7c3f6d070c`**（与本报告末行一致；方案正文口径见其末行 `M5_PLAN: PASS-READY bytes=115327 lines=651 sha256=ba4259d8…`，两口径并列防漂移）。
- 本轮只写 `artifacts/B05/m5-plan.md` 与本报告；未跑构建/测试/校验器/提交。

## 恢复求值入口（第 1 步）

- **改了什么**：§2.4 新增**入口 4 · 启动恢复**——入口 1—3 都是「终态提交→推进」两个写点，进程在两者之间退出留下合法持久组合（队列项/任务 done、候选仍 candidate；queue.js:18—22 只回置 running/failed_retryable、scheduler 不重放 done 任务、启动新建任务落较晚未关增量轮 Q 且 revisited 跳过不在 Q 复制候选）。愈合方式＝**组合根启动恢复链**（main.js：`startup.register()` 之后、`SIM/RUN` resume 之前）调用 `gates.recoverPartialRelease()`（无参、每进程启动执行一次）：gates 按既有事实自发现——读全部未关轮 candidate 行（既有 repository 读面，按 `crawl_work.round_id`＋`crawl_work.artist_id` 分组，不建映射缓存），对每组求值**同一①前提**（成功回执＋无进行中历史重扫——已 done 的重扫项不再阻塞），通过则对每组执行同一②画师域两步（复用 `{ artistId }` 形态的分组推进内核）。时点行补「入口 4 愈合『终态提交→推进』中断窗口（入口 2 与入口 3 同类）」。
- **落在哪**：`m5-plan.md:393`（入口 4 定义）、`:394`（时点行愈合说明）。

## 持久协议（第 2 步，如需要）

- **改了什么**：选择「恢复求值入口」而非改写点事务：**不改** engine.js:219 队列终态写、不改 `scheduler.complete` 写点（避免为重放比较把 done 改回未完、避免扩大 B04 写事务面）；中断窗口由入口 4 在下一次进程启动时从**现存持久事实**（候选行＋回执＋重扫终态）重新求值同一推进闭合。参数段补第三形态：无参＝`recoverPartialRelease` 自发现（全部未关轮候选按 (round_id, artist_id) 分组、逐组求值前提后执行同一画师域两步；分组键＝既有候选行列，非缓存）。
- **落在哪**：`m5-plan.md:395-396`（参数三形态）。

### 重启后谁读哪些事实、在哪个入口重新求值 R/B 推进（函数名＋入参）

**读的事实**（全部既有持久读面）：①未关轮全部 `crawl_work` candidate 行（`release_state='candidate' AND round.status!='closed'`，按 `round_id`＋`artist_id` 分组）；②各组内候选的跨轮最新回执（`repository.listLatestPairReceipts` 按 source+workId 命中 similarityOk=true）；③`rescan_queue` 该画师 queued/running 行（进行中重扫→该组前提不满足、跳过；done/failed_retryable 不阻塞）。**入口**：组合根启动恢复链（main.js，`startup.register()` 之后）调用 **`gates.recoverPartialRelease()`**（无参）→ 对 (R,B) 组：前提通过 → `gates.markScanComplete(R, { artistId: B })`（b candidate→gate_pending，行级 artist_id 过滤）→ `gates.applySimilarity(R, { artistId: B })`（既有发布判定：b released，因 A 残留如实 partial_released）。**为何不是定时补洞／映射缓存**：无周期、无轮询、无 setInterval——只在「进程启动」这一真实生命周期事件上执行一次；分组键直接取既有候选行的 round_id/artist_id 列，不存任何「轮↔画师」映射，每次求值都从当前持久事实现算；入口 2/3 的事件点语义不变，入口 4 只覆盖「事件点已越过但推进未执行」的持久组合。

## 重启断言 4 条（第 3 步）

- **改了什么**：§6 683 共享轮变体尾部新增**重启断言四条**（从真实共享 R、B 重扫队列、admission／engine／gates 进入；不得直接调 `advance(B)` 代替被审生产入口——生产入口＝组合根启动恢复链调用的 `gates.recoverPartialRelease()`；不预填 gate_pending／released）：①队列 done 提交后、advance 前中断 → 重启；②重启保留较晚合法未关增量轮 Q、B 新任务落 Q 且 revisited 全复用 b 回执不在 Q 复制候选；③原 R/B 由具名恢复入口发布（`recoverPartialRelease()` → 按 (R,B) 分组 → 画师域两步）——b 经原 R released（因 A 残留如实 partial_released）、A 的 f 不发布、R 不关闭、不提前报 A 完成、B 自身真正 settle 后唯一完成；④入口 2 同类时点（`scheduler.complete` 已持久、推进前中断）由同一入口 4 愈合，并断言 guard 通过路径在重启后仍走既有全轮 `markScanComplete` 逐字不变。§6 684「部分发布推进隔离」的 B 发布链补入口 4。
- **落在哪**：`m5-plan.md:591`（§6 683 重启断言四条）、`:593`（§6 684 同步）。

## 自证（第 4 步）

- **改了什么**：§4 新增 gates 恢复入口职责行、main.js 职责行改启动恢复链顺序（`startup.register()` → `gates.recoverPartialRelease()` → 轮次与 DPY resume）；§5 接缝行补 `recoverPartialRelease` 导出与原件依据（687 未重开瀑布流也自动后台继续）、内部顺序 6 补启动恢复链；§8 模块化行同步；指纹口径指针 r13→r14。
- **落在哪**：`m5-plan.md:485`（§4 gates 恢复入口行）、`:495`（§4 main.js）、`:532`（§5 接缝行）、`:543`（§5 内部顺序）、`:636`（§8 模块化）、`:648`（指纹口径段）。

## 五项要求逐条表态（每项改法逐条一句，不总括）

- **入口 4 定义**：②③恢复入口复用同一画师域推进内核与同一前提求值，无第二发布器、无第二状态机；④挂在组合根启动链这一既有生命周期事件上、有具名调用方（main.js）与 §6 断言，非无调用方公开面；⑤愈合逻辑与入口 2/3 共享同一内核，不新增并行表示。
- **持久协议**：②③不改 engine.js:219 与 `scheduler.complete` 既有写点、不把 done 改回未完、不扩大 B04 写事务面；④窗口由持久事实重新求值闭合，无不可达分支；⑤协议一处（入口 4），被越过的两类窗口同一处理。
- **重启断言**：②③④四条从真实共享 R、B 重扫队列、admission／engine／gates 链进入，被审生产入口＝启动恢复链，禁替身/预填；⑤断言落既有 §6 683 结构、复用 closeIfIdle 与 settle 闸既有口径，无新夹具层。
- **自证同步**：②③④职责/接缝/顺序措辞对齐四入口契约，不新增接口；⑤供货、判定、验收指向同一恢复入口，无第二份表示。

REMEDIATION_R14: DONE bytes=115442 lines=652 sha256=6b229aff6e7e144d5a54d49608011d68adadcc2ff60fd8db5f0e4f7c3f6d070c
