M3_PLAN_FIRST_REVIEW: FAIL/3

# B05 M3 施工方案 · 一审 r5（复审 v5）

审核对象：`artifacts/B05/m3-plan.md`（v5，342 行）
上一轮：`artifacts/B05/m3-plan-first-review-r4.md`（E1—E4 + O-01…O-08）
义务判据：`D:\tmp\b05-m3-obligations.md`（41 条逐句原文）
日期：2026-11-16　判据回原件与现存代码，不以方案自洽代替。

---

## §1 E1—E4 闭合表

| 项 | v5 落点 | 判定 | 依据 |
|---|---|---|---|
| **E1** `getExecutors` 已删、`createRoutes(services, hooks)` 与 `main.js:279—320` 一致、自导入写明 | 注 A L88—96；注 B L100—107；§4.2 L117 | **闭合** | ① `getExecutors` 已删，注 A L96 给出删除理由（三个执行器无 `stop`/`close`/`dispose`），与 `src/server/crawl/{scheduler,queue,startup}.js` 实况一致。② 18 字段逐一核对：`repo, library, health, stream, societies, logJournal, logQuery, logDiagnostics, crawlQueue, portObserver, crawlRepo, crawlVersions, db, clock, review, ai, platformRepo, platformLogin`，与 `main.js:279—320` 的取用完全对齐（含 `library.repo`／`library.pathConfig.root()`、`health.repo`、`crawlVersions.listByWork` 三种派生用法，均可由 `services.library`／`services.health`／`services.crawlVersions` 取得）。③ 新增形参只有 `hooks.getServer`，并如实写明「不称不加新依赖」。④ `isManaged`（`main.js:42`）与 `createConnectionState`（`:23`）由 `http/routes.js` 自行 import 已写明（L94），二者确不依赖装配段局部变量。⑤ 时序成立：`main.js:332` 的 `const server` 晚于装配，闭包只创建不求值。 |
| **E2** 在途排队语义唯一可实现、不与 `pendingPage` 打架 | §5.2 L183—186 | **部分闭合** | ① 排队语义已写死且可实现：`watch seekRequest.seq` → `pendingPage===null` 立即 `seekTo`；非空则排队、`seekRequest` 不清；`watch pendingPage` 归零重放、`seq` 不变；`latest-wins` 覆盖并 `seq+1`。与 `WaterfallPage.vue:172` 守卫不冲突（重放时 `pendingPage` 已归零，守卫放行）。② **但版本换代路径未覆盖**：`seekTo` 在 `if (this.wf.version !== ownerVersion) return;` 处早退，既不算「成功」也不算「失败/超时」，按 v5 文字 `seekRequest` 不被清；`finally` 把 `pendingPage` 置空 → 触发 `watch pendingPage` → 重放 → 在新视图上执行旧跳页。与 §5.2 L192「旧快照在途跳页失效（seq 115）」及原件 seq 115「等待中的旧快照跳页必须失效或被取消」直接冲突（见 E5）。 |
| **E3** `setWaterfallView` 唯一写入方、模板两条件已改、`applyView` 只映射 | §4.2 L119、L122；§5.2 L166 | **闭合（三点）** | ① L119／L122 明确 `page` 与 `pageCount` 统一由 `setWaterfallView({viewId,version,page,pageCount})` 写入，`applyView` 只做 `pageCountKnown===false → null` 映射后转调、不再直接赋值——与 `store.js:259—264` 现状可对接。② 模板 `:22`／`:27` 两条件改为 `pageCount !== null` 已写明（L122），对应 `WaterfallPage.vue:22`／`:27` 两处旧读取点。③ `pageCountKnown` 局部字段删除后无第二读取点（除上述两处，全文无第三处）。**但**该模板条件与 §6 113 断言互斥（见 E6），且 `null` 分支在现协议下无载荷可触发（见 O-03）。 |
| **E4** §6 109 两条断言、`queue.js:17—20` 可引、下载检查点 `@B06` | §6 L267；§5.4 L226—228；§7.1 L316 | **闭合** | ① L267 已补「退出时等待在途 HTTP 连接结束，超时如实报未完成」与「抓取任务经 `queue.recover()` 可续（下载任务检查点 `@B06`）」两条，与 §5.4 清理清单第 1、2 条一致。② §5.4 L226 已把口径限定为「HTTP 连接，不含后台 `fetch`」，消除 O-04 的口径漂移。③ `queue.js:17—20` 复核为真：L17 注释「running（进程中断残留）/failed_retryable 全部回 queued」，L18—20 `recover()` 按 `listRescanByStatus(['running','failed_retryable'])` 回写 `queued`——可作「既有落盘/恢复载体」引用。④ §7.1 L316 已登记 seq 109 下载检查点 → `@B06`。 |
