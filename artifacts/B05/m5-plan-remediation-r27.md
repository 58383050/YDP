# B05 M5 方案 · 整改 r27（runTasks 双源收尾、调度守卫）

- 改前对象（r26）：**139623 B / 681 行 / SHA-256 `18993e3ec3487423e8271958b655c71aea5470c2d06b3f6784ed96f8b75de8de`**。
- 改后对象：整文件 **141390 B / 681 行 / SHA-256 `3d5357dd231e8942631c65ea203c711f763e1d48b50788ffaa00e0308a8a8078`**；正文 **141272 B / 679 行 / `3b04e82b36d7cc8146952df63c6ba40f18b823d7f6785f5212b041203fb7577e`**。

## 一、F10-01：既有 runTasks 增加重扫收尾相位

落点：

- `artifacts/B05/m5-plan.md:422`：`runTasks` 单循环扩展——先 `claimNext→executeTask`；`claimNext` 为空且 `countActiveIncrementalTasks()==0` 时，唯一地 `claimNextRescan→executeRescanEntry`，执行后回到循环开头；两源皆空才返回。
- `:509`：`executeRescanEntry` 返回后回 `runTasks` 循环，不递归 `enqueueRescan`；`enqueueRescan` 保留 `engine.js:198`「有活动增量即返回」的早退，不承担唤醒。
- 串行化：同一时刻只允许既有单一 `runTasks` drain；重入按既有 drain 串行语义，不新增锁表。一次循环最多认领一个重扫项，失败重试/档位/让位语义不变。
- 未新增公开入口：`runTasks` 仍是既有内部编排；没有新增第二队列、定时器、轮询、映射缓存或第二 drain 调度器。

## 二、F9-01：唤醒域覆盖 origin ∪ execution，O26-01 加画师过滤

- `artifacts/B05/m5-plan.md:203`、`:204`：签名 `runPending({ artistId, crawlRoundId }?)`；过滤谓词为 `similarity_round.artist_id==artistId` **且** `related_round_id==crawlRoundId` **且** `status='running'`。`crawlRoundId=null`、无 running 轮直接返回；不从 crawl 轮 `closed` 早退；重复只允许一次 `completeRound`（沿用既有 `completed_seq`/`getLatestCompletedRound`）。
- `:245`、`:416`、`:513`、`:522`：`rescanRoundsOf(rescanId)` 由 crawl repository 只读提供，返回 origin∪execution、去重去 NULL；engine 入口只交 `{artistId, rescanId}`；组合根按每个 `crawlRoundId` 调 `runPending`。
- `:619`：F9-01 反例/多执行轮/重启/`origin=NULL` 断言；O26-01 共享轮断言 `S(B,C)` 只能由 B 自身唤醒完成，A 的 `runPending({artistId:A,crawlRoundId:C})` 不得完成它。

## 三、F9-02：两个调度消费点共用 `isClaimable`

- `artifacts/B05/m5-plan.md:510`：`isClaimable(task)` 是唯一边界判据，内部只读查询：
  `EXISTS (SELECT 1 FROM rescan_execution_round x JOIN rescan_queue q ON q.id=x.rescan_id WHERE x.round_id=T.round_id AND q.status <> 'done')`。
- `claimNext` 过滤候选；`atBoundary` 统计更高档时也使用同一判据（`:432`、`:510`）。守卫覆盖 `queued` 与 `yielding`，被挡任务不会因让位成 yielding 绕过；任务仍留在队列，不抢占不执行。无关联/关联 done 任务按原档位；GM-326 保留。
- `:618`：F9-02/F10-01 真实验收——A档1、B档3、B一条合法记录；COMMIT后`executeTask`前退出→`startup.register`＋`queue.recover`；分别先 `runTasks` 再 `enqueueRescan`、先 `enqueueRescan` 再 `runTasks`。两者均断言 `runTasks` 同一次调用内完成 B 收尾→无活动增量→认领 E→执行一次→返回；B record 推进且不重复；E 自动认领（测试尾不手工调用）；T_A 一次、关联只新增实际 H；E done 后相关轮各完成一次；无 yielding 死循环。

## 四、观察项

- O26-01：已落 `:204` 的 `artist_id` 过滤与 `:619` 的 S(B,C) 共享轮断言。
- O26-06：已落 `:510`，守卫覆盖 `queued` 与 `yielding`。
- 旧写残留：`bindRescanExecutionRound`=0；裸 `BEGIN IMMEDIATE`=0；旧 `runPending({artistId,roundId})`/`onRescanSettled({artistId,roundId})`=0。
- `rescanRoundsOf` 出现于 `:245`、`:416`、`:513`、`:522`、`:619`；`:676` 指针仍指向实际载体 r26（本报告不改变该指针目标）。

## 五、双口径指纹

- 正文（末行及其前导 CRLF 均不计入）：**141272 B / 679 行 / SHA-256 `3b04e82b36d7cc8146952df63c6ba40f18b823d7f6785f5212b041203fb7577e`**；与方案末行一致。
- 整文件：**141390 B / 681 行 / SHA-256 `3d5357dd231e8942631c65ea203c711f763e1d48b50788ffaa00e0308a8a8078`**；本报告末行记录同值。
- U+FFFD=0；孤立 LF=0；BEL／其它非法 C0=0；CRLF=681；`:618`／`:619` 两列数据行各 3 个表格竖线。

REMEDIATION_R27: DONE bytes=141390 lines=681 sha256=3d5357dd231e8942631c65ea203c711f763e1d48b50788ffaa00e0308a8a8078
