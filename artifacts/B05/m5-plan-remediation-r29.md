# B05 M5 方案 · 整改 r29（失败回队前移、跨 drain 恢复）

- 改前对象（r28）：**142967 B / 684 行 / SHA-256 `fc44d4847618b708f0f1ce81aeda812734e777f10cd60601be29c055c13fd868`**。
- 改后对象：整文件 **144045 B / 684 行 / SHA-256 `9254ac81c0d30da179d2bed8591fc32bb38bd25f42e8de9398fc4a296b8fd77e`**；正文 **143927 B / 682 行 / `d5a1bb912902d8c6ae1ae31db665ba3f009c72be89972396c3b371d13c9f3e60`**。

## 一、F12-01：失败回队前移

- `artifacts/B05/m5-plan.md:422`：重扫阶段先 `claimNextRescan()`；为空且本 drain 尚未回队时，调用既有唯一 `crawl/repository.promoteFailedRescan()`（现行调用点 `engine.js:203—204`，同函数/ SQL/写者），再 `claimNextRescan()` 一次；仍为空才退出本 drain。
- 预算：每 drain 回队 1 次；与普通任务 `engine.js:188—191` 共用同一逻辑 drain 预算，`retryPass` 二次进入不另给回队预算（防止同一 drain 无限回队）。普通 `claimNext` 始终优先；E 回队后回循环；持续失败保留 `failed_retryable`／关联，下一次既有 `runTasks` 调用续跑。
- `:509`：engine 文件职责同步该相位；`enqueueRescan` 的 `engine.js:198` 有活动增量早退保留；`executeRescanEntry` 返回后回循环，不递归 `enqueueRescan`。
- 失败窗口 `partialReleaseEligible` 第三条件仍为假，不放宽发布/完成；未新增公开入口、队列、定时器或轮询。

## 二、`runTasks` 双源与 §6 断言

- 双源循环仍是：普通 `claimNext→executeTask` 优先；普通源空且 `countActiveIncrementalTasks()==0` 才进入重扫阶段；两源皆空才返回。
- `:621`（原 `:618`，三条 §5.1 索引行导致 +3）新增 F12-01 跨 drain 反证：D1 内 E 连续失败耗尽预算后正常返回（E=`failed_retryable`、关联全保留、E2 可完成）；比较器恢复后由既有 `runTasks` 生产触发进入 D2（不手工 `queue.recover`、不额外 `enqueueRescan`、不直接调 `advance`），断言 E 被回队并可认领、必要对成功、已完成页对不重算、E 仅 `done` 一次、全部关联轮各完成一次；两种认领顺序各一条。
- `:621` 同时保留 F11-01 同 drain 首抛后成功、持续失败不忙等，以及 F10-01 两源收尾与 F9-02 守卫断言；预算口径与 `engine.js:182—204` 普通 retryPass 同段写明。
- `:622` 保留 `origin=NULL` 跳过 NULL、但有 execution=H 时仍完成 S_H 一次；O12-03 的复用分支事务断言在 `:419`／`:621` 对齐。

## 三、观察与改动面

- **O12-01**：`:679` 指针改指 `artifacts/B05/m5-plan-remediation-r28.md`。
- **O12-02**：`:422`／`:509`／`:621` 三处统一写「每 drain 1 次、retryPass 二次不另给」。
- **O12-03**：`:419` 新建/复用分支六格；`:621` 断点语句同步为新建/复用两分支，不写「复用回滚任务/关联皆不存在」。
- **O11-03**：`:592`—`:594` 的三条索引行 753／1041／1068 保持。
- `promoteFailedRescan` 方案出现 **2 处**（`:422`、`:509`）；调用面为既有 `engine.js:203—204` + 本轮 drain 入口相位，同函数/SQL/写者。`bindRescanExecutionRound`=0。

## 四、最高要求 2—5 逐项表态

- **第 2 项**：只在既有 `runTasks`/repository 编排内前移相位，无新队列、锁表、定时器或状态持有者；未新增导出面；单文件规则不涉及。
- **第 3 项**：回队仍只复用 `promoteFailedRescan` 唯一实现，无第二重试器或旁路发布/完成路径。
- **第 4 项**：无测试专用生产分支；预算、失败返回与下一次真实 `runTasks` 触发均有实际调用面；无可达空转分支。
- **第 5 项**：预算口径统一写在 `:422`／`:509`／`:621`，回队/认领/完成仍分别只有一个权威表示。

## 五、双口径指纹

- 正文（末行及前导 CRLF 均不计入）：**143927 B / 682 行 / SHA-256 `d5a1bb912902d8c6ae1ae31db665ba3f009c72be89972396c3b371d13c9f3e60`**；与方案末行一致。
- 整文件：**144045 B / 684 行 / SHA-256 `9254ac81c0d30da179d2bed8591fc32bb38bd25f42e8de9398fc4a296b8fd77e`**；本报告末行记录同值。
- U+FFFD=0；孤立 LF=0；BEL／其它非法 C0=0；CRLF=684；`:621`／`:622` 两列数据行各 3 个表格竖线。

REMEDIATION_R29: DONE bytes=144045 lines=684 sha256=9254ac81c0d30da179d2bed8591fc32bb38bd25f42e8de9398fc4a296b8fd77e
