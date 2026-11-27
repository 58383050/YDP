# B05 M5 方案 · 整改 r30（生命周期状态表收口）

- 改前对象（r29）：**144045 B / 684 行 / SHA-256 `9254ac81c0d30da179d2bed8591fc32bb38bd25f42e8de9398fc4a296b8fd77e`**。
- 改后对象：整文件 **146701 B / 702 行 / SHA-256 `681e25d0f867c56ea035274d564386d75ea80e952c8e14c9be3790afb3cc847e`**；正文 **146583 B / 700 行 / `d245d54f2de6447cb82b92a289e96f8c0ab631bdbd1391d2aca06df1aecf9240`**。

## 一、生命周期状态表

唯一权威表位于 `artifacts/B05/m5-plan.md:424`—`:439`（§2.4.1）。共 **12 个状态等价类行**：

- 可达且需要动作：**9 格**（表行 2、3、4、5、6、7、8、9、12）。
- 合法稳定终态：**2 格**（表行 1 空队列、10 E/T 均 done）。
- 明确不可达：**1 格**（表行 11，E done/T 非 done，`updateRescan` 仅在 task done 时置 E done）。

表中每行均给出「可达路径／下一动作／稳定或不可达依据」；下一动作只使用既有函数：`claimNext`、`claimNextRescan`、`executeRescanEntry`、`executeTask`、`promoteFailedRescan`、`queue.recover`、`updateRescan`、`onRescanSettled`。没有任何「可达但无下一动作且非稳定」的格子。

## 二、断言归属

- 表行 1（空）：F10-01 空队列返回。
- 表行 2、5、7、8、9：F11-01／F12-01 的回队、认领与失败返回断言。
- 表行 3、4：F10-01／F11-01 的普通源优先、guard 与两源收尾断言。
- 表行 6：F12-01 的跨 drain 执行断言。
- 表行 10：F9-01／F10-01／F12-01 的完成与唤醒断言。
- 表行 12：F9-01／F12-01 的 origin=NULL、execution H 及关联轮唤醒断言。
- 表行 11：无断言，因不可达不是状态转移要求；已由 `updateRescan` 结算条件排除。

现有断言仍位于 `artifacts/B05/m5-plan.md:639`（F12-01/F11-01 所在 683 行；原 `:621`，表插入导致 +18）与 `:640`（F9-01/O26-01 所在 684 行；原 `:622`）。

## 三、四个不变式

1. **进展性**：表行 2—9、12 均在「下一动作」列给出具体函数；稳定只出现在行 1、10，行 11 为不可达。`runTasks` 的重扫相位与 `:639` 的 F11/F12 断言把每一可达动作连到调用点。
2. **有界性**：`artifacts/B05/m5-plan.md:422` 写死每 drain 回队预算 1 次；`retryPass` 二次不另给；持续失败返回，E 保持 `failed_retryable`，不忙等、不空转。
3. **优先级**：`:422`／`:509` 保持普通 `claimNext` 先于重扫；`countActiveIncrementalTasks()>0` 不认领 E；E 失败不提前退出吞掉 E2，E2 留在取源/后续 drain。
4. **闸门不放宽**：`:419`／`:639`／`:640` 保持 `partialReleaseEligible` 第三条件；E `failed_retryable` 与关联未 done 期间不发布、不完成；成功后才由唯一 `applySimilarity` 发布、唯一完成入口收回。

## 四、改动面与自核

- 生命周期表：`:424`—`:439`（12 行等价类，含 9 个可达动作格）。
- 回队相位：`:422`、`:509`。
- F12/F11/F10/F9 断言同步：`:639`、`:640`。
- §5.1 索引：`:610`—`:612`（753／1041／1068）。
- 指针：`:697` 改为实际 r28 报告；`:509` 摘要同步。
- `promoteFailedRescan` 方案出现 2 处（`:422`、`:509`），仍同一函数/SQL/写者；`bindRescanExecutionRound`=0；裸 `BEGIN IMMEDIATE`=0。
- 未新增队列、定时器、轮询、映射缓存、第二发布器或第二完成闸。

U+FFFD=0；孤立 LF=0；BEL／其它非法 C0=0；CRLF=702；`:639`／`:640` 两列数据行各 3 个表格竖线。

## 五、双口径指纹

- 正文（末行及前导 CRLF 均不计入）：**146583 B / 700 行 / SHA-256 `d245d54f2de6447cb82b92a289e96f8c0ab631bdbd1391d2aca06df1aecf9240`**；与方案末行一致。
- 整文件：**146701 B / 702 行 / SHA-256 `681e25d0f867c56ea035274d564386d75ea80e952c8e14c9be3790afb3cc847e`**；本报告末行记录同值。

REMEDIATION_R30: DONE bytes=146701 lines=702 sha256=681e25d0f867c56ea035274d564386d75ea80e952c8e14c9be3790afb3cc847e
