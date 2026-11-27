# B05 M5 方案 · 一审增量 r25

审核对象：`artifacts/B05/m5-plan.md`（一审 r24 FAIL/2 后的整改 r25）。整改报告＝`artifacts/B05/m5-plan-remediation-r25.md`（仅作指针核验对象，不作判据）。本轮只核 r25 改动段落与其直接后果；结论全部基于文件字节、现行源码行与独立复算。未改动段落的既有缺陷不重判，除非被本次改动新引入或放大。

## §一、指纹复核

| 口径 | 实测 | 与派单／自报比对 |
|---|---|---|
| 整文件 | **137837 B / 681 行（CRLF=681）/ SHA-256 `f14fc141668f1bc07777c4dc014cc481de471d7f8f3b69d2fded459466b5a23b`** | 与派单逐字相等；与 `artifacts/B05/m5-plan-remediation-r25.md` 末行 `REMEDIATION_R25: DONE bytes=137837 lines=681 sha256=f14fc141…` 逐字相等 |
| 正文（末行及其前导 CRLF、文件末尾 CRLF 均不计入） | **137719 B / 679 行（LF=679）/ SHA-256 `9133e39c605161d940f4508b53b3273ed9e2b7ee685feb7fc07bad498b81216e`** | 与 `:681` 自报 `bytes=137719 lines=679 sha256=9133e39c…` 逐字相等 |
| 对照：正文含末行前导 CRLF | 137721 B / 680 行 / `945b2012e7dcbe427ff1d92a5436991a9daf8b74244e3a45efa438d7fb67ced1` | 仅对照，不成立 |

字节形态：首三字节 35,32,66（`#`、空格、`B`）——**无 BOM**；CRLF=681、孤立 LF=0、孤立 CR=0、C0 控制字符=0、U+FFFD=0。

## §二、逐项判定

| # | 必核项 | 位置＋证据 | 判定 |
|---|---|---|---|
| 1 | B24-01 闭合 | `:203` `runPending({artistId, crawlRoundId}?)`；`:204` `crawlRoundId`＝crawl 相关轮（同 `roundSettledOf`），谓词 `similarity_round.related_round_id==crawlRoundId AND status='running'`；null／无 running 轮直接返回；禁止 crawl closed 早退；不传参全量；同一对一次 complete；`:416`／`:245`／`:522` 同一 `crawlRoundId`；`:618`／`:619` 同域；旧 `runPending({...,roundId})`／`onRescanSettled({...,roundId})` 0 命中。 | **PASS**（谓词补 `artist_id` 见 O25-01） |
| 2 | B24-02 闭合 | `:510` `claimNext` 守卫 `EXISTS (SELECT 1 FROM rescan_execution_round x JOIN rescan_queue q ON q.id=x.rescan_id WHERE x.round_id=T.round_id AND q.status <> 'done')`；命中跳过、交 `executeRescanEntry` 唯一执行；`:419` 行 3 与 `:618`／`:619` 均含 `startup.register`／`queue.recover`／`runTasks 跳过`／`enqueueRescan 认领`／`onRescanSettled`；`queue.recover` 只回状态不删关联；GM-326 仅同 round_id 命中；顺序无关。 | **PASS**（返回/null、E 永不被认领的说明见 O25-02／O25-03） |
| 3 | 断点表行 3 可判 | `:419` 行 3：`startup.register` 复用 T1 → `queue.recover` E→queued → `runTasks` claimNext 跳过 T1 → `enqueueRescan` 复用 T1 执行一次 → E done → `onRescanSettled`；断言 T1 只一次、E 只 done 一次、`rescan_execution_round` 不新增 `(E,H2)`；断点 1/2 旧事务回滚后同事务重建；不变式“无任务无关联”保持。 | **PASS**（H1 释放断言见 O25-05） |
| 4 | 验收步可达 | `:618` 三断点重启含 `startup.register`→`queue.recover`→`runTasks`（跳过 T1）→`enqueueRescan`（E done）→`onRescanSettled`；`:619` origin=C 变体含同一序列、`S(C)` 由 `related_round_id=C` 查得、`crawlRoundId=null`／无 running 轮零副作用；三项负向仍在。 | **PASS** |
| 5 | 新引入缺陷 | 守卫不改变 T1 的 queued 状态，故 `roundHasUnsettledTasks`／`roundSettledOf` 仍见其未定，不会误判结算；`onRescanSettled` 只由组合根装配（`:416`／`:522`），engine／gates 不 import SIM；`runPending` 过滤复用既有完成链，无第二状态机/第二完成判定。 | **PASS**（O25-01—O25-06 为非阻断锐边） |
| 6 | I1—I4 | I1 r25 报告 §四行号与实测相符（`:203`／`:204`／`:245`／`:416`／`:419`／`:510`／`:522`／`:618`／`:619`／`:663`）；I2 B24-01 的旧反例（similarity id 过滤／crawl closed 早退）与 B24-02 的旧反例（runTasks 先抢 T1／E 到不了 done）在新文本下均不再成立；I3 入口 3→`runPending({artistId,crawlRoundId})`→`roundSettledOf` 三条件贯通；I4 见 §五。 | **PASS**（I4 见 §五） |

## §三、阻断

无阻断。B24-01 与 B24-02 的旧反例已由 r25 的 `crawlRoundId` 谓词、`claimNext` 守卫、`:419` 行 3 序列与 `:618`／`:619` 验收步闭合。

## §四、非阻断观察

- **O25-01**：`:204` 的 SQL 谓词只写 `related_round_id==crawlRoundId AND status='running'`；`artistId` 只在“只处理该 (artistId, crawlRoundId)”的散文里。共享 crawl 轮 C 同含 A、B 时，`runPending({artistId:A, crawlRoundId:C})` 若按该谓词字面实现会同时匹配 B 的 running 相似轮，违反 GM-326/GM-015。建议把 `similarity_round.artist_id == artistId` 写进谓词，并在 `:619` 加 A/B 共享 C 的断言（S(B,C) 不被处理）。
- **O25-02**：`:510` 只写“命中即跳过、交 executeRescanEntry 唯一执行”，未写“`claimNext` 返回下一个可执行任务或 null、不空转轮询”，也未写“被跳过的 T 保持 queued，故 B04 `roundHasUnsettledTasks`／`roundSettledOf` 仍见其未定、不误判结算”。r25 报告 §二有这些句子，建议同步进方案 `:510`。
- **O25-03**：`:510` 未说明“E 永不被认领时 T 是否永久不可执行”。T1 的执行权归 `executeRescanEntry`，rescan drain 是唯一认领方（626 等待完成后必然认领 E）；建议在 `:510`／`:417` 补一句“若 drain 未接线属组合根功能欠账，不是 T1 被饿死；626 的等待是同一重扫范围的暂缓”。
- **O25-04**：守卫只覆盖 `queued` T。`claimNext` 的候选集含 `yielding`；若 rescan 任务在边界让位后成为 `yielding`，`runTasks` 仍可 claim 它并绕过守卫。建议把守卫扩为 `queued/yielding`，或明写“rescan 任务不会 yielding（tier/atBoundary 约束）”。
- **O25-05**：`:419` 行 3 的四条断言写全了 T1 只一次、E 只 done 一次、不新增 `(E,H2)`；H1 释放（`applySimilarity` 发布 S）在 `:618` 的“E done 后发布 S”里。建议在行 3 补“H1 在 E done 后由 applySimilarity 释放 S”，或注明该断言落在 `:618`。
- **O25-06**：`:204` 的谓词用 `similarity_round.related_round_id`，但 `:484` 的 017 状态行只写“建轮冻结的相关抓取轮身份”，未钉列名。建议在 `:484`／`:506` 写明 `related_round_id`（与 JS 字段 `relatedRoundId` 的映射），避免施工时列名漂移。
- **O25-07**：`partialReleaseEligible({roundId, artistId})` 与 `markScanComplete`／`applySimilarity` 仍用 `roundId` 指 crawl 轮；它们属 gates/crawl 域，不是 `runPending` 的 SIM 域旧写法。若要求全文统一 `crawlRoundId`，可另列改名；不构成本轮阻断。

## §五、I4 判定

**增量资格仍作废，下一轮须全量。** r23 已因 `roundSettledOf` 第三条件作废；r24/r25 又新增 `runPending` 过滤签名与 `onRescanSettled` 注入面、`claimNext` 守卫，未恢复增量资格。下一轮（二审）须按全量审，不得沿用本轮增量结论。

## §六、结论

B24-01 已闭合：`runPending({artistId, crawlRoundId})` 的域写死为 crawl 相关轮，谓词 `related_round_id==crawlRoundId AND status='running'`、null／无 running 轮返回、不以 crawl closed 早退、同一对只一次 complete；`:416`／`:245`／`:522`／`:618`／`:619` 同域。B24-02 已闭合：`claimNext` 守卫按 `x.round_id=T.round_id AND q.status<>'done'` 跳过，重启序列 `startup.register→queue.recover→runTasks 跳过 T1→enqueueRescan 复用 T1 执行一次→E done→onRescanSettled` 与四条断言在 `:419`／`:618`／`:619` 齐备。观察 7 条（O25-01—O25-07）均非阻断。

M5_PLAN_FIRST_REVIEW_R25_INCREMENTAL: PASS
