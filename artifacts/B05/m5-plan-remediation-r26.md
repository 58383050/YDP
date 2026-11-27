# B05 M5 方案 · 整改 r26（唤醒域、调度守卫）

- 改前对象（r25）：**137837 B / 681 行 / SHA-256 `f14fc141668f1bc07777c4dc014cc481de471d7f8f3b69d2fded459466b5a23b`**。
- 改后对象：整文件 **139623 B / 681 行 / SHA-256 `18993e3ec3487423e8271958b655c71aea5470c2d06b3f6784ed96f8b75de8de`**；正文 **139505 B / 679 行 / `8a5cae705c11bf4b677fa0d60034139e8f91dc0888b9652007a9e42425e4a6d9`**。

## 一、F9-01：唤醒域＝origin ∪ execution

- `artifacts/B05/m5-plan.md:416`：入口 3 只交 `onRescanSettled({ artistId: entry.artist_id, rescanId: entry.id })`，不再自行挑选 origin 或 execution 轮。
- `:513`：crawl/repository 增加唯一只读导出 `rescanRoundsOf(rescanId)`，返回 `origin_round_id` 与该 rescan 在 `rescan_execution_round` 中的全部 round_id，取并集、去重、去 NULL；未新增第二查询面或映射缓存。
- `:522`：组合根装配 `onRescanSettled = ({artistId, rescanId}) => rescanRoundsOf(rescanId).forEach(crawlRoundId => runner.runPending({artistId, crawlRoundId}))`；`engine`／`gates` 不 import SIM/RUN。
- `:245`：重求值入口使用同一 `rescanRoundsOf` 逐轮调用；`resume()` 仍只负责无参全量重启。
- `:619`：F9-01 验收覆盖 C 零结果 done → 真实 `queue.submit(A)` → 执行轮 H 零结果、S_H（`related_round_id=H`）→ E done 后仅入口 3 触发；`rescanRoundsOf(E)` 返回 `{C,H}`，S_H 与受影响的 S_C／其它 running 轮各唯一 complete；另覆盖 origin=NULL、H1/H2 多执行轮、重启同态、无关轮不完成。

## 二、F9-02：唯一 `isClaimable` 判据

- `:510`：scheduler 内唯一判据 `isClaimable(task)`，内部只读查询：
  `EXISTS (SELECT 1 FROM rescan_execution_round x JOIN rescan_queue q ON q.id=x.rescan_id WHERE x.round_id=T.round_id AND q.status <> 'done')`。
- `claimNext` 过滤候选；`atBoundary` 统计「更高档排队」时使用同一 `isClaimable`。`被挡 T 仍留在 queued，不抢占、不执行；E done 后守卫失效，下一次 `claimNext` 可正常取到。
- `:432` 同步注明 `claimNext`／`atBoundary` 共用判据；无关联或关联 done 的普通任务仍按原档位，GM-326 不变。
- `:618` 新增 F9-02 真实顺序验收：A 档1、B 新任务档3、B 一条合法记录；COMMIT 后、`executeTask` 前退出 → `startup.register`（A 复用 T_A、B 新建 T_B）→ `queue.recover`（E→queued）→ 先 `runTasks`／先 `enqueueRescan` 两顺序均验证 B record 推进、runTasks 返回、无 yielding 死循环；E 经唯一 `executeRescanEntry` 认领一次、T_A 一次、关联不新增 `(E,H2)`。

## 三、断点表与 O9

- **O9-01**（`:419`）：断点 1/2 拆为新建分支与复用分支：新建回滚后本次任务/关联皆不存在；复用回滚后已提交 T1 与既有旧关联保留，仅撤销本次未提交的 `(E,T1.round_id)`。断点 3 保持 `COMMIT` 后复用 T1、`runTasks` 守卫跳过、`enqueueRescan` 复用执行一次。
- **O9-02**：`:651` 完成输入改为三条件（无未定任务＋无待发布残留＋无未终态重扫，第三项复用同一 `hasUnsettledRescanForArtistRound`）；`:676` 指纹指针改为 `artifacts/B05/m5-plan-remediation-r26.md` 末行。

## 四、改动面

- F9-01：`:203`、`:204`、`:245`、`:416`、`:513`、`:522`、`:619`。
- F9-02：`:432`、`:510`、`:618`。
- O9：`:419`、`:651`、`:676`。
- 指纹：`:680` 末行重算。

旧写残留实测：`bindRescanExecutionRound` = **0**；`BEGIN IMMEDIATE` = **0**；`runPending({artistId, roundId})`/`onRescanSettled({artistId, roundId})` 旧形 = **0**。`rescanRoundsOf` 出现在 `:245`、`:416`、`:513`、`:522`、`:619`。

## 五、双口径与形态

- 正文（末行及其前导 CRLF 均不计入）：**139505 B / 679 行 / SHA-256 `8a5cae705c11bf4b677fa0d60034139e8f91dc0888b9652007a9e42425e4a6d9`**；与方案 `M5_PLAN: PASS-READY` 三项一致。
- 整文件：**139623 B / 681 行 / SHA-256 `18993e3ec3487423e8271958b655c71aea5470c2d06b3f6784ed96f8b75de8de`**；本报告末行记录同值。
- U+FFFD=0；孤立 LF=0；BEL／其它非法 C0=0；CRLF=681；`:618`／`:619` 两列数据行各 3 个表格竖线。

REMEDIATION_R26: DONE bytes=139623 lines=681 sha256=18993e3ec3487423e8271958b655c71aea5470c2d06b3f6784ed96f8b75de8de
