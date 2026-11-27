## 结论

- **F9-01 唤醒域：PASS。** `:416` 入口 3 只交 `onRescanSettled({artistId: entry.artist_id, rescanId: entry.id})`；`:513` 新增唯一只读导出 `rescanRoundsOf(rescanId)`（origin∪execution、去重、去 NULL）；`:522` 组合根逐轮 `runPending({artistId, crawlRoundId})`；`:245` 同域；`:619` 覆盖 `{C,H}`、origin=NULL、H1/H2、重启、无关轮。唤醒集合与第三条件受影响集合（origin 或任一 execution）一致，无第二查询面/映射缓存/定时器，engine／gates 不 import SIM/RUN。
- **F9-02 调度互锁：PASS。** `:510` `claimNext` 与 `atBoundary` 共用唯一 `isClaimable(task)`（`x.round_id=T.round_id AND q.status<>'done'`）；`:432` 同步；`:618` 覆盖 A档1／B档3／B一条记录，两种执行顺序均无 yielding 死循环，E done 后恢复可取；未改 `reTier`／档位规则，无第二优先级状态机。
- **O9-01／O9-02：PASS。** `:419` 断点 1/2 已分新建/复用分支（复用回滚保留 T1 与旧关联，仅撤未提交 `(E,T1.round_id)`）；`:651` 完成输入三条件；`:676` 指针指向 `m5-plan-remediation-r26.md` 末行。

**无阻断。** 观察 9 条（O26-01—O26-09，均非阻断）。

## 指纹

| 口径 | 实测 | 与派单／自报比对 |
|---|---|---|
| 整文件 | **139623 B / 681 行（CRLF=681）/ SHA-256 `18993e3ec3487423e8271958b655c71aea5470c2d06b3f6784ed96f8b75de8de`** | 与派单逐字相等；与 `artifacts/B05/m5-plan-remediation-r26.md` 末行 `REMEDIATION_R26: DONE bytes=139623 lines=681 sha256=18993e3e…` 逐字相等 |
| 正文（不含末行及其前导 CRLF、文件末尾 CRLF） | **139505 B / 679 行 / `8a5cae705c11bf4b677fa0d60034139e8f91dc0888b9652007a9e42425e4a6d9`** | 与 `:681` 自报 `bytes=139505 lines=679 sha256=8a5cae70…` 逐字相等 |
| 对照：正文含末行前导 CRLF | 139507 B / 680 行 / `6327e969cba3e45cf86f54d9faba8343efc5b2138c582152794755bc99214491` | 仅对照，不成立 |

首三字节 35,32,66（无 BOM）；CRLF=681、孤立 LF=0、孤立 CR=0、C0=0、U+FFFD=0。

## I1—I4

- **I1 改动完备性：无应改未改。** F9-01 三落点 `:416`（只交标识）／`:513`（`rescanRoundsOf`）／`:522`（逐轮）已改；`:245`／`:619` 同域。F9-02 `:510`（`isClaimable` 共用）／`:432`（注）／`:618`（真实顺序验收）已改。O9 `:419`（新建/复用分支）／`:651`（三条件）／`:676`（r26 指针）已改。旧形 `bindRescanExecutionRound`=0、`BEGIN IMMEDIATE`=0、`runPending({artistId,roundId})`/`onRescanSettled({artistId,roundId})`=0。
- **I2 红→绿复现：** F9-01 旧反例“只唤醒 origin/execution 一侧、多 execution 漏唤醒”由 `:513` 的 `rescanRoundsOf` 并集与 `:522` 的逐轮调用挡住；F9-02 旧反例“atBoundary 把被挡高档任务算作更高档→yielding 死循环”由 `:510` 的 `isClaimable` 共用（atBoundary 同样过滤）与 `:618` 的 A档1/B档3/B一条记录顺序验收挡住。
- **I3 消费端反证：** `rescanRoundsOf` 出现于 `:245`／`:416`／`:513`／`:522`／`:619`，均 `rescanRoundsOf(rescanId)`；`isClaimable` 出现于 `:432`／`:510`，均 `isClaimable(task)`；`onRescanSettled` 出现于 `:245`／`:416`／`:522`／`:619`，均 `{artistId, rescanId}`；`rescan_execution_round` 仍只有 `ensureTask({...,rescanId})` 一个写者（`:419`／`:488`／`:513`／`:559`）；无新增全局可变状态。
- **I4 增量资格：** 本轮新增 `rescanRoundsOf` 只读面与 `isClaimable` 判据、改唤醒/调度结构，仍属“新增判据/改条目结构”；I4 记录为仍失格。上一轮已判下一轮二审必须全量，本轮不改判。

## 阻断

无阻断。F9-01 的唤醒集合（origin∪execution）与 F9-02 的 `isClaimable` 共用均已落到签名、读取面、组合根与验收；r9 两条反例在当前文本下均被挡住。

## 观察项

- **O26-01**：`:204` 的显式谓词只写 `similarity_round.related_round_id==crawlRoundId AND status='running'`，`artistId` 只在“只处理该 (artistId, crawlRoundId)”的散文里。共享 crawl 轮 C（A、B 各有一条 running S）时，若按显式谓词字面实现，`runPending({artistId:A, crawlRoundId:C})` 会多处理 S(B,C)，与 F9-01“唤醒集合等于受影响集合”差一轮。建议把 `similarity_round.artist_id == artistId` 写进谓词，并在 `:619` 加 A/B 共享 C 的断言（S(B,C) 不完成）。
- **O26-02**：`:619` 先出现的“E 真正 done 后经入口 3 的 `onRescanSettled` → `runPending({artistId,crawlRoundId})`”仍是 r25 的直连简写；同段后部 F9-01 已写 `onRescanSettled({artistId,rescanId:E})→rescanRoundsOf(E)→逐轮 runPending`。建议把前一句改为同一新流程，避免测试作者按旧直连实现。
- **O26-03**：`:619` 的“origin=NULL 零副作用”易被读成“无 execution 也不唤醒”。建议写成“origin=NULL 且 execution 非空时仍按 execution 逐轮唤醒；仅 origin/execution 皆空时零副作用”，与 F9-01 ③ 对齐。
- **O26-04**：`:510` 未写 `claimNext` 的返回语义与跳过后的队列事实。建议补“返回下一个可执行任务或 null、不空转轮询；被跳过 T 仍 queued，故 B04 `roundHasUnsettledTasks`／`roundSettledOf` 仍见其未定，不会被误判结算；E done 后守卫失效、下一次 claimNext 可取”。
- **O26-05**：`:510`／`:417` 未说明“E 永不被认领时 T 是否永久不可执行”。建议补“T 的执行权只归 executeRescanEntry；rescan drain 是唯一认领方，626 等待完成后必然认领 E；若 drain 未接线属组合根功能欠账，不是 T 被饿死”。
- **O26-06**：`isClaimable` 的 claimNext 守卫只覆盖 `queued`；`claimNext` 候选集含 `yielding`。若 rescan 任务在边界让位成 `yielding`，仍可被 claim 并绕过守卫。建议守卫覆盖 `queued/yielding`，或明写“rescan 任务不会 yielding（tier/atBoundary 约束）”。
- **O26-07**：`:419` 断点行 3 的四条断言写全了 T1 只一次、E 只 done 一次、不新增 `(E,H2)`；H1 在 E done 后释放（applySimilarity 发布 S）仍在 `:618`，建议在行 3 补一句或注明落点。
- **O26-08**：`:204` 的谓词用 `similarity_round.related_round_id`，但 `:484` 的 017 状态行只写“建轮冻结的相关抓取轮身份”，未钉列名。建议在 `:484`／`:506` 写明 `related_round_id`（与 JS `relatedRoundId` 映射），避免施工列名漂移。
- **O26-09**：`:513` 同时登记了 `hasUnsettledRescanForArtistRound`（布尔前提）与 `rescanRoundsOf`（唤醒集）两个读面。两者读同一关联事实但粒度不同；建议在 §5 良好修改空间注明不可互替（布尔判定 vs 轮集唤醒），或说明为何不能由 `rescanRoundsOf` 派生布尔前提，避免被判“同一事实两处表示”。

REVIEW_R26: PASS blockers=0 observations=9
