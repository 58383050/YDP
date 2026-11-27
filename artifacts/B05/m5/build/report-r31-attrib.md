# R31 归因单补正 — 进度与结论

## 三行待补正项

1. U8 申报「已删」，但字节仍是 r29 形式（`const nextAttempts = existing ? existing.attempts + 1 : attempts;`）。
2. `rows.sort` 删除未进矩阵，而它是 `m5-plan.md:689` / `:692 ④` 升序排队的唯一执行点。
3. 还原装置对 `ALL` / `U2` / `U6` 抛 `pattern count 0`，矩阵不可复跑。

## 唯一可改文件

`src/web/waterfall/similarity-session.js`

## 承诺

每条命令都必须由第三方复跑：报告里给出的每条命令、退出码、输出均为实际执行结果，第三方按同样步骤可一行不差复现。

## 进展落盘

| 06:36 | 建骨架并回读 | 656 B，三行待补正项已入 |
| 06:38 | 读 r23 §1—§7 与 build 目录清单 | 三处缺陷定位：U8 字节、rows.sort 漏行、ALL/U2/U6 跑不通 |
| 06:42 | 读 r30 报告 + 当前代码 309 行 | r30 自述 8 行矩阵、U4/U8 已删；当前 15157 B |
| 06:44 | diff fixed.js→当前（unified=0） | 24 组 hunk；fixed.js 不含 rows.sort，r22 基线 :90 含 |
| 06:47 | 复制 r22 基线为 pre-r31 副本并 diff | 4 处：queueForRetry 早退、rows.sort 删、U4 删、flushForArtist 包裹 |
| 06:55 | 逐点还原跑探针＋三文件用例（Q1/Q1,Q2/U4G/F/U8） | 全部 EXIT=0、20/20 绿；仅 U8 timers 5000→10000 |
| 07:02 | 全量 node --test（R31_UNIT=Q1,Q2） | tests 1247 / pass 1246 / fail 0 / skip 1，EXIT=0 |
| 07:10 | 保存 r30 候选副本并改产品字节 | 候选 SHA=4eb764c7…；删 Q1/F、恢复 rows.sort、U8 回 fixed 语义 |
| 07:20 | 重写 revert-r31.mjs（候选快照为基、U1—U8＋Q1/Q2、ALL=整文件 fixed）并逐点复跑 | 11 个单元全部 EXIT=0，无 pattern 失败；U1/U2/U3/U5 红，Q1/Q2/U4/U6/U8 绿 |
