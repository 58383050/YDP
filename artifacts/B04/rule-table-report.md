# B04 规则对照表执行报告

- 批次：B04（315 条）｜HEAD 基线：`dacec4e`（main）
- 产物：`artifacts/B04/fill.json`、`artifacts/B04/rule-table.md`（`node tools/export-batch-table.mjs B04` 机械生成，未手改）、本报告
- 状态口径：315 行 status 一律「未实现」；loc 一律「—（无代码；将来落 …）」，未把不存在文件写成已实现位置
- 范围声明：未改 `ledger/`、`src/`、`tests/`、`artifacts/B03/`；仓库内新增仅上述三份文件

## 1. 315/315 覆盖自证（比对脚本输出原文）

比对方式：`ledger/BATCH_PLAN.json` 中 `batch==="B04"` 的 assignments 键集合（seq 逐字符串）与 `fill.json.rows` 键集合逐一比对；id 另与 `ledger/rules.jsonl` 同 seq 逐字比对。

```
plan B04 数: 315  fill rows: 315
仅在 plan: 无
仅在 fill: 无
plan 内重复 seq: 无
fill id 与 plan id 不一致: 无
键集合逐一相等: 是
fill id 与 rules.jsonl 逐字不一致: 无
status 取值集合: 未实现
```

附加机械核验（防编造）：315 行 ev 逐行解析「文件:行号 / list[i] / index」，回读 `_intake/extracted/R275_D018/02_现行规则原件_已修正/` 对应位置，记录 id 与 fill.id 一致：

```
抽验行数: 315  异常: 0
ALL EV OK — 每个 ev 的 文件:行号/list[i]/index 处记录 id 与 fill.id 一致
```

## 2. 五条自验命令末行原文

```
node tools/export-batch-table.mjs B04
→ B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md

node tools/verify-batch-table.mjs B04
→ PASS BATCH-TABLE B04

node tools/verify-schedule.mjs
→ PASS SCHEDULE（55 项 / 1120 条）

node tools/verify-batch-plan.mjs
→ PASS V1–V7

node -e "const j=require('./artifacts/B04/fill.json');console.log('rows',Object.keys(j.rows).length,'notes',j.notes.length)"
→ rows 315 notes 19
```

`verify-batch-table.mjs B04` 明细：T1 行数 315/315、T2 seq 序列一致、T3 id/原件/条目、T4 原文逐字、T5 状态与证据、T6 fill 键集合 315 全命中、T7 fill 行对齐，末行 `PASS BATCH-TABLE B04`；统计「未实现 315」。

## 3. 登记清单

### 3.1 归属异常
无。`verify-schedule.mjs` PASS（S1—S5、漏 0 多 0）；`BATCH_PLAN.json` 归属一字未改。

### 3.2 「不涉及」判定
0 行。G557 fully_invalid 清单 13 个完全失效 G（G-CAND-10/11/12/19/112/171/391/392/393/442/443/444/445）与本批 315 个 id 逐一比对 0 命中；本批无 dup 行（dupOf 全空），故 315 行全部判「未实现」。

### 3.3 同题双登记互认（8 行，引用/汇总行不单独实现、验收跟随被引行）
| 引用行 | 被引行 | 说明 |
|---|---|---|
| seq 1015（F17-S04-CONTENT-C01，decision_ref=G-CAND-138） | seq 131 | 默认任务范围 |
| seq 1016（…-C02，decision_ref=G-CAND-139） | seq 132 | 任务行基础信息 |
| seq 1017（…-C03，decision_ref=G-CAND-140） | seq 133 | 完整失败恢复记录 |
| seq 1018（…-C04，decision_ref=G-CAND-141） | seq 134 | 完整运行监控信息类型 |
| seq 1067（RUN-01 运行口径汇总） | seq 636—639（GM-324/325/326/327） | 同批入流口径 |
| seq 1078（RUN-12 运行口径汇总） | seq 828（GM-167） | 诊断包导出口径 |

### 3.4 后发覆盖登记
- 跨批 1 组 2 行：seq 828（GM-167）/seq 1078（RUN-12）——G-CAND-36=A 后发允许手动导出脱敏诊断包，GM-167 旧拒绝该单项被局部覆盖；其余（保留真实日志/证据）与 S11=B 拒绝独立技术日志页（seq 1104）继续有效。
- 同批 2 组 5 行：seq 299/301 ↔ seq 306（G-CAND-320 局部覆盖 G313/G315 中恢复故障链 UI 合并被取代部分，其余有效）；seq 398 ↔ seq 409（G-CAND-426 局部覆盖 G415「区内滚动不停其他计时」一句，其余有效）。覆盖关系两侧行 ev 对写。

### 3.5 同批细化 / 撤销 / 冲突复核 / 部分有效 / 先后两答（均在行 ev 登记）
- 同批细化 3 行：seq 197/198（G-CAND-205/206 细化 seq 136）、seq 205（G-CAND-213 明确 seq 202）。
- 后发撤销 3 行：seq 208（用户纠错「抓取和下载是两件事」；MP07 原题撤销，账内无行）、seq 212（SL02 撤销重拟，账内无行）、seq 254（G265 移除，账内无行）。
- 同批撤销 1 行：seq 226（G234—G237、SD01—SD07 整组撤销，均不在 1120 条账内）。
- 冲突复核 1 行：seq 377（G-CAND-394 恢复 seq 360 原决定，覆盖已撤销 G391—G393）。
- 部分有效 1 行：seq 411（G-CAND-428 按 G557 partially_effective / R182 收窄口径）。
- 用户裁定/说明 2 行：seq 435（「直接复制」G337 配置至批次三卡，填补 seq 431 未决指标字段）等。
- 同题先后两答 2 行：seq 362（PG94 先 B 后 A，按 A 登记）、seq 444（PG185 先 A 后 B，按后发 B 登记）。

### 3.6 跨批引用登记（BATCH_PLAN.md §6 三列）
| 源 seq | 目标 seq | 最终验收证据所在批 |
|---|---|---|
| 636（GM-324） | 674（GM-323 发布排序） | B05 |
| 828（GM-167） | 31（G-CAND-36=A） | B08 |
| 1078（RUN-12） | 31（G-CAND-36=A） | B08 |

单一权威实现互指 1 行：seq 239（G-CAND-251）端口→节点/IP 唯一分配权威实现归 B02 seq 90 端口池域，本行只验约束与冲突证据。

### 3.7 跨批移交
无新移交。SCHEDULE §2 B 块接收验收 B04-R1…R6（seq 49、90、594、818、820、1081）均归属 B02，不在本批行内。

## 4. 逐条表态：本账如何满足第 1—5 项

1. **功能完整**：315/315 键集合与 BATCH_PLAN.json B04 assignments 逐一相等（§1 比对输出），无缺无多无重复；每行 plan 给出可执行验收计划（验点、断言方向、unit/integration/e2e 形态、判据指向原件 seq/行号）。本条说明的是「账齐=可开工」：账本层面覆盖守恒且每条有验收路径，**不代表功能已实现**——315 行全部「未实现」，功能验证待 B04 施工后按 plan 逐条出证据。
2. **模块化**：loc 落点按域分层——抓取轮次域（server 调度/编排/轮次/入流）、重扫队列域（server 队列/合并/恢复）、S04 仪表盘域（web 呈现）、日志域（server 持久化+web 查询入口）；每行 plan 的形态标注（unit/integration/e2e）保证领域判定可脱离 UI 测试（如 seq 614/1100 的轮次边界用 integration，web 只验不新起轮次与无控件）。
3. **禁止补丁套补丁**：同一业务规则只设一个权威实现点并在 plan 中声明「他处只引用不复制」——相似度门槛唯一落 seq 636（seq 620/621/635/637/639/1067 引用）、日志唯一存储（seq 630/827/828/1104 共用）、FIFO 队列单实现（seq 633）、端口分配权威归 B02 seq 90（seq 239 登记）；引用行（1015—1018、1067、1078）明确「不建第二套判定」。
4. **禁止给不存在的东西加判定**：315 行 loc 均为「将来落」而非已实现位置，未给不存在的代码写校验；否定型规则（seq 618/622/627/630/635/1100/1102/1104/1108 等）的 plan 均为「枚举 0 命中 + 正向共存回归」双断言，不写不可达分支、不为「以后可能」设回退；seq 224 登记了原件明示的「未定实现边界」，不臆造判定。
5. **必须留下良好的修改空间**：每行只落一个职责点、不改 BATCH_PLAN 归属、ev 只增不改（本批新证据目录独立为 `artifacts/B04/`）；引用/覆盖关系记在行 ev 与 notes，不在多处重复表示同一事实；M05 271 条拆 B04-01…B04-07 勾选子项只动验收粒度不动结构，后续施工按行 plan 单点落地、小改不牵连。

## 5. 附：M05 勾选子项与行数（SCHEDULE §4 拆分，归属未改）

| 子项 | 内容 | seq 范围 | 行数 |
|---|---|---|---|
| B04-01 | 抓取轮次/全量重扫/排队与合并（M05） | 131-142、197-455 | 271 |
| B04-02 | 抓取侧通用规则（GM_F04） | 614-639 | 26 |
| B04-03 | 抓取侧决定 | 1092、1100、1102、1104、1108 | 5 |
| B04-04 | 后台日志（GM_F15） | 825-828 | 4 |
| B04-05 | 引用记录（UI_CHOICES） | 1015-1018 | 4 |
| B04-06 | 抓取侧全局条目（GENERAL） | 1032、1033、1038 | 3 |
| B04-07 | 抓取侧领域登记（DOMAIN） | 1067、1078 | 2 |
| 合计 | | | **315** |
