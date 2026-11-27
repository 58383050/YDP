# B05 M5 方案 · 整改 r28（重扫失败回队、F11 收尾）

- 改前对象（r27）：**141390 B / 681 行 / SHA-256 `3d5357dd231e8942631c65ea203c711f763e1d48b50788ffaa00e0308a8a8078`**。
- 改后对象：整文件 **142967 B / 684 行 / SHA-256 `fc44d4847618b708f0f1ce81aeda812734e777f10cd60601be29c055c13fd868`**；正文 **142849 B / 682 行 / `c156cb070c15394bd951d2bff2ffa20a50b1303b248c09f10b23562c10325125`**。

## 一、F11-01：失败 E 接回既有 promoteFailedRescan

- `artifacts/B05/m5-plan.md:422`：`runTasks` 单循环在 `executeRescanEntry` 返回 `failed_retryable` 后，按本 drain 预算 **1 次**调用既有 `crawl/repository.promoteFailedRescan()`；当前唯一既有调用点为 `engine.js:203—204`，同一函数／SQL／写者，无新回队 SQL或队列。
- 回队后回循环开头，仍先普通 `claimNext`；`claimNext` 空且 `countActiveIncrementalTasks()==0` 才认领 E。失败 E 保持 `failed_retryable`，不把 `failed_retryable` 当作可取源；预算耗尽或仍未成功则 `runTasks` 正常返回，下一既有 `runTasks` 入口续跑，不忙等。
- 普通任务失败重试（`engine.js:188—191`）与 E 回队互不吞噬；`enqueueRescan` 的 `engine.js:198` 活动增量早退保持，不承担唤醒。
- 失败窗口 `partialReleaseEligible` 第三条件仍为假（`hasUnsettledRescanForArtistRound` 视 `failed_retryable` 为未完成），不放宽发布或完成。

## 二、`runTasks` 双源与 F11 验收

`artifacts/B05/m5-plan.md:422` 的循环保持：

1. 先 `claimNext→executeTask`；
2. `claimNext` 空且 `countActiveIncrementalTasks()==0` 时，唯一 `claimNextRescan→executeRescanEntry`；
3. E 返回 `failed_retryable` 时最多一次 `promoteFailedRescan` 并回循环；
4. 两源皆无可做才返回；`executeRescanEntry` 返回后不递归 `enqueueRescan`。

### `:621`（原 `:618`，三条索引行导致 +3）

`F11-01` 验收覆盖：

- 两种顺序（先 `runTasks`／先 `enqueueRescan`）从真实 `queue/engine/admission/gates` 进入；E 首抛后下一次成功，首抛项自动再入；已 completed 页对不重算；E 仅 done 一次并唤醒 `rescanRoundsOf` 全部关联轮；不从测试尾补调 `enqueueRescan`。
- 持续失败分支：比较器对同画师持续抛错且另有 E2；E 按每 drain 1 次上限有限重试后 `runTasks` 返回、不忙等；E 保持 `failed_retryable`、`(E,H)` 保留；E2 照常处理并完成；发布/完成闸拒绝。
- 同一 `:621` 也保留 F10-01/F9-02 两种顺序与 `claimNext` 守卫断言。

## 三、O11 观察项

- **O11-01**：`:679` 指纹指针改为 `artifacts/B05/m5-plan-remediation-r27.md`（r27 报告末行记录 141390/681/`3d5357dd…`），不指 r22。
- **O11-02**：`:419` 断点新/复用分支已明确：新建回滚任务与关联皆不存在；复用回滚保留已提交 T1 与既有旧关联，仅撤本次 `(E,T1.round_id)`。`:622`（原 `:619`）明写 `crawlRoundId=null` 跳过 NULL，但有 execution=H 时仍完成 S_H 一次。
- **O11-03**：`:592`—`:594` 补 §5.1 索引行 753／1041／1068（只索引，不预支交付）。

## 四、自核与改动面

- `promoteFailedRescan` 方案出现：`:422` 1 处；调用面为既有 `engine.js:203—204` 与本轮 `runTasks` 失败重试相位，无第二回队实现。`bindRescanExecutionRound` = **0**；裸 `BEGIN IMMEDIATE` = **0**。
- `isClaimable` 仍只在 `:432`、`:510` 两处；`rescanRoundsOf` 出现于 `:245`、`:416`、`:513`、`:522`、`:621`、`:622`。
- 旧 F10-01 双源循环、F9-01 唤醒域、F9-02 守卫与 O26 断言未回退；`:676`→`:679` 指针仅为行号顺延后的实际位置。

## 五、双口径指纹

- 正文（末行及前导 CRLF 均不计入）：**142849 B / 682 行 / SHA-256 `c156cb070c15394bd951d2bff2ffa20a50b1303b248c09f10b23562c10325125`**；与方案末行一致。
- 整文件：**142967 B / 684 行 / SHA-256 `fc44d4847618b708f0f1ce81aeda812734e777f10cd60601be29c055c13fd868`**；本报告末行记录同值。
- U+FFFD=0；孤立 LF=0；BEL／其它非法 C0=0；CRLF=684；`:621`／`:622` 两列数据行各 3 个表格竖线。

REMEDIATION_R28: DONE bytes=142967 lines=684 sha256=fc44d4847618b708f0f1ce81aeda812734e777f10cd60601be29c055c13fd868
