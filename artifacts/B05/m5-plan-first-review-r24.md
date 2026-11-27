# B05 M5 方案 · 一审增量 r24

审核对象：`artifacts/B05/m5-plan.md`（一审 r23 FAIL/3 后的整改 r24）。整改报告＝`artifacts/B05/m5-plan-remediation-r24.md`（仅作指针核验对象，不作判据）。本轮只核 r24 改动段落与其直接后果；结论全部基于文件字节、现行源码行与独立复算。未改动段落的既有缺陷不重判，除非被 r24 新引入或放大。

## §一、指纹复核

| 口径 | 实测 | 与派单／自报比对 |
|---|---|---|
| 整文件 | **136320 B / 681 行（CRLF=681）/ SHA-256 `7cc57e6c7952bfeb74e10e0ea01e5ef21b9eb967dddf469df7c0f7ac2c63918d`** | 与派单逐字相等；与 `artifacts/B05/m5-plan-remediation-r24.md` 末行 `REMEDIATION_R24: DONE bytes=136320 lines=681 sha256=7cc57e6c…` 逐字相等 |
| 正文（末行及其前导 CRLF、文件末尾 CRLF 均不计入） | **136202 B / 679 行（LF=679）/ SHA-256 `85ad9fd3d19ae73cd940a2434d0243bf2ee243e53000c5e5732b99a50e0d897e`** | 与 `:681` 自报 `bytes=136202 lines=679 sha256=85ad9fd3…` 逐字相等 |
| 对照：正文含末行前导 CRLF | 136204 B / 680 行 / `3dc2af55185812ca5d2cd5881af91e13a97d279f0994526aac0ae4adb1585ac6` | 仅对照，不成立 |

字节形态：首三字节 35,32,66（`#`、空格、`B`）——**无 BOM**；CRLF=681、孤立 LF=0、孤立 CR=0、C0 控制字符=0、U+FFFD=0。

## §二、逐项判定

| # | 必核项 | 位置＋证据 | 判定 |
|---|---|---|---|
| 1 | B23-01 闭合 | `:203` `runPending({artistId, roundId}?) -> void`；`:204` 写“传参时只处理该 (artistId, roundId)；roundId 为 null／该轮已关闭或不存在→返回；不传参保持全量；同一对只一次 complete”；`:416` 入口 3 调 `onRescanSettled({artistId: entry.artist_id, roundId: entry.origin_round_id})`，内部 `runPending({artistId, roundId})`；`:245` 已指 `:416`；`:618` 已用同一具名形态；engine／gates 不 import SIM/RUN。 | **FAIL（B24-01）**：过滤的 `roundId` 是 crawl 轮还是 similarity 轮未定义；`该轮已关闭` 的早退可跳过目标 S(C)。其余调用面通过。 |
| 2 | B23-02 闭合 | `:619` origin=C 变体已补：E 为 queued/running/failed_retryable → `startup.register()`／`queue.recover()` → running/failed_retryable 回 queued、done 不回置；`rescan_queue.status`／`origin_round_id` 同态；settled 仍 false、不 complete／不报完成／不回顶；E 重启后真 done → 同一入口唯一一次完成；三项负向仍在。 | **PASS**（E-done 的再执行路径见 O24-02） |
| 3 | B23-03 闭合 | `:419` 表已补 E 生命期：崩溃瞬间 running；queue.recover 后 queued；断点 1/2 回滚后重新认领 E、新建任务并同事务重建关联；断点 3 复用已提交任务/关联、INSERT OR IGNORE；不变式“任一时刻不存在有任务无关联”；“一律不执行 T”已删。 | **FAIL（B24-02）**：断点 3 的“不重复执行 E”在 `runTasks` 先于 `enqueueRescan` 时为假。 |
| 4 | O23-01／02／03 改净 | `:618` 已补“子进程＋可注入 db 代理／测试 hook 或 SQLite trigger；生产代码不留测试分支”（O23-01）；`:510` 已加 `scheduler.js` 纯 pass-through 行（O23-02）；`:419` 用 `withTransaction／repository.transaction`（`db.js:21`）；全文 `BEGIN IMMEDIATE` **0 命中**；`candidate ∪ gate_pending` **1 命中**（O23-03）。 | **PASS** |
| 5 | 新引入缺陷 | `:203`/`:204` 的过滤与既有 `runPending`“每轮只消费自身冻结 relatedRoundId”未对齐（B24-01）；`:419` 断点 3 与 `:618` 重启路径未定义 `runTasks`／`enqueueRescan` 的顺序/守卫（B24-02）；`:522` main.js 行未提 `onRescanSettled`（O24-01）；`:619` 未写 E done 的再执行步（O24-02）。 | **FAIL（B24-01／B24-02）** |
| 6 | I1—I4 | 见 §五。I1 plan 文本改动面与 r24 报告基本一致，但报告的行号有 +1 漂移（`:512` 实为 `:513`、`:662` 实为 `:663`、`:558` 实为 `:559`，O24-03）；I2 F8-02 因 B24-01、F8-01 因 B24-02 不可复现；I3 `roundSettledOf` 三条件已接入，但入口 3 的过滤目标未定（B24-01）且重启再执行未定（B24-02）；I4 见 §五。 | **I1 部分／I2 部分／I3 部分／I4 作废** |

## §三、阻断

### B24-01 · `runPending` 过滤的 `roundId` 域未定义，closed 早退会跳过目标 S(C)

**方案位置**：`artifacts/B05/m5-plan.md:203`、`:204`（并见 `:416` 的 `onRescanSettled({..., roundId: entry.origin_round_id})`）。

**违反项**：最高要求 1（功能落地/可运行证据）／第 4 项（未定义输入域的可达分支）。

**独立可达反例**：

1. C 是 **crawl_round**（`entry.origin_round_id=C`）；S(C) 是 017 `similarity_round`，其 `relatedRoundId=C`、status=`running`。E 为 `origin_round_id=C` 且 queued；`roundSettledOf(C,A)=false` 仅因第三条件。
2. E done → `:416` 入口 3 调 `onRescanSettled({artistId:A, roundId:C})` → `runPending({artistId:A, roundId:C})`。若 `runPending` 按 `similarity_round.id === C` 过滤（`roundId` 字面就是相似轮 id 的常见读法），S(C) 的 id 不是 C（C 是 crawl id），结果“该轮不存在”→ 直接返回，S(C) 永不完成。
3. 若按 `relatedRoundId === C` 过滤，还需避开 `:204` 的“该轮已关闭→返回”：C 的 crawl 任务已 done、C 可能已 closed；若把 `closed` 判在 crawl 轮上，入口 3 恰在 C closed 后调用，会在完成 S(C) 之前早退。计划未说明 `closed` 指 crawl 轮还是 similarity 轮。
4. 两种实现都可由 `:203`/`:204` 的字面推出，且 `:619` 的 origin=C 变体（“E done 后一次完成”）会分别表现为“永不完成”或“正常完成”。这是过滤语义的未定义，不是措辞问题。

**闭合要求**：在 `:203`/`:204` 明定 `roundId` 是 **crawl 相关轮**（`relatedRoundId`/`crawlRoundId`），过滤谓词＝`similarity_round.related_round_id === roundId AND status='running'`；`roundId=null` 或找不到该 related 轮的 running 相似轮→返回；已完成的同一 related 轮不重复 `completeRound`（沿用 `completedSeq` 去重）；不得以 crawl 轮的 `closed` 状态早退（crawl closed 且 E done 正是入口 3 要完成的场景）。

### B24-02 · 重启执行协议未定义，断点 3 可重复执行 E，且 `:618` 的重启路径到不了 E done

**方案位置**：`artifacts/B05/m5-plan.md:419`（断点 3“不重复执行 E”）与 `:618`（`'683 ensureTask事务断点'` 的“重启 startup.register→普通 runTasks … E done 后”）。

**违反项**：最高要求 1（可运行证据）／第 3 项（同一任务只一个执行权威）／本轮必核项 3、5。

**独立可达反例**：

1. 断点 3：事务已 COMMIT，T1 为 `queued`、关联 `(E,H1)` 存在、E 为 `running`；进程退出。
2. 重启：`startup.register()` 的 `ensureTask`（无 rescanId）复用 T1；`queue.recover()` 把 E 回 `queued`。
3. 先 `runTasks()`：`claimNext` 取 T1（queued）→ running → `executeTask(T1)` 完成；E 仍 `queued`。
4. 再 `enqueueRescan()`：`claimNextRescan` 取 E；`openRescanRound()` 开 H2；`ensureTask({...,rescanId:E})` 因 T1 已 done（非 active）新建 T2→H2；执行 T2，E done。**E 对应的重扫工作被第二次执行（T1 之后又跑 T2）**，关联追加 `(E,H2)`；断点表“复用 T1 与已有关联，不重复执行 E”为假。
5. 若 `:618` 的测试只按现文跑“startup.register→普通 runTasks”，则 E 始终 `queued`，第 4 步不发生；测试随后断言的“E done 后 applySimilarity 发布 S”不可达——测试只覆盖了负向半段。

**闭合要求**：明定重启用例的执行顺序或守卫：①启动链先 `queue.recover()`→`enqueueRescan()`（E 先认领并复用 T1），再 `runTasks()`；或②`runTasks`/`claimNext` 跳过已有未 done rescan 执行关联的 queued 任务，使 `executeRescanEntry` 成为该任务唯一执行权威；③`:618` 的重启步补 `queue.recover`＋`enqueueRescan`（或 `executeRescanEntry`），断言 E done 仅一次、T1 只执行一次、H1 释放在 E done 后；④断点表行 3 改为“复用 T1、E 只 done 一次、`INSERT OR IGNORE` 不新增 H2 行”，不再写无机制的“不重复执行 E”。

## §四、非阻断观察

- **O24-01**：`:522` `main.js` 的一句职责只写“装配相似/DPY 域、pairs 接缝与引擎…”，未提 `onRescanSettled`。建议补一句“组合根装配 `onRescanSettled = ({artistId, roundId}) => runner.runPending({artistId, roundId})`”，与 `:245`／`:416` 对齐。
- **O24-02**：`:619` 的 origin=C 变体只写“E 重启后真正 done”，未写再执行路径。建议明确 `queue.recover()`＋`enqueueRescan()` 使 E 重新认领 T1、`executeRescanEntry` 置 E done，再触发 `onRescanSettled`；与 B24-02 的顺序/守卫一致。
- **O24-03**：r24 报告 §五的行号有 +1 漂移（`:512` 实为 `:513` 仓库行、`:558` 实为 `:559` GM-325 行、`:662` 实为 `:663` §1 行）；方案文本本身无此问题（`:245`→`:416`、`:510` scheduler、`:619` 均正确），仅记录报告指针滞后。

## §五、I4 判定

**增量资格仍作废，下一轮须全量。** r23 已因 `roundSettledOf` 第三条件（新增完成判据）作废；r24 又新增 `runPending` 的过滤签名/公开面与 `onRescanSettled` 注入面，未恢复增量资格。下一轮（二审）须按全量审，不得沿用本轮增量结论。

## §六、结论

- **B24-01**：`:203`/`:204` 未定义 `runPending` 的 `roundId` 是 crawl 相关轮还是 similarity 轮；按 similarity id 过滤会找不到 S(C)，按 crawl `closed` 早退会在入口 3 该完成时返回。
- **B24-02**：`:419` 断点 3 的“不重复执行 E”在 `runTasks` 先于 `enqueueRescan` 时为假；`:618` 的重启只跑 `runTasks`，E 到不了 done，正向断言不可达。

M5_PLAN_FIRST_REVIEW_R24_INCREMENTAL: FAIL/2
