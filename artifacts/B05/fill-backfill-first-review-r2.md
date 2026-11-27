FILL_BACKFILL_REVIEW_INC: PASS/4

# B05 记账回填一审 r2（增量，只审整改差异）

## 1. 审核对象与材料

- 候选 1：`artifacts/B05/fill.json`，67420 B，SHA256 `e8f853ad710bb9adc9d2b9326b8d181b66bd213c6174acf87b3a49a29c7467a3`（r1 为 `0be622ec…`）。
- 候选 2：`artifacts/B05/rule-table.md`，151860 B，SHA256 `46a8676a06e731e582b7a4dd6f9a35c7c2fb7cce5557a4d38b6110e398f7bde7`（r1 为 `1725d0b7…`）。
- 对照：`artifacts/B05/fill-backfill-first-review-r1.md`（r1 阻断 B-01—B-03、观察 O-01—O-05、裁定 §6.1/§6.2）＋整改说明 r1。
- 本轮只读：未改 `fill.json`／`rule-table.md`／`src/`／`tests/`；唯一新增产物为本报告。

## 2. 结论摘要

- 整改 8 项逐项闭合：B-01 符号名、B-02 ev 用例名（25 处）、B-03 子计数、§6.1 三行回写、O-04 列举行行号、§6.2 维持与承接登记。
- 状态／行集守恒：105 键不变；53 已实现／10 待依赖／42 未实现不变；M2 13/12、M3 32/9 不变；66 新键 id/seq 全对齐；M1 39 行未动。
- gate：`verify-batch-table B05` T1—T7 全 PASS、`verify-schedule` S1—S6 PASS；`rule-table.md` 用导出器逻辑在内存复现与文件逐字节相同。
- 观察 4 项（不阻断）：loc 字段仍残留 5 处 B-02/O-04 同类问题（4 错名＋seq 38 旧行号）；note 5 陈旧；HANDOFF 未记 M4 §7.1 承接；seq 2 ev 漏引单测。

## 3. 逐项闭合核对

### 3.1 B-01（seq 2 loc 符号名）— 闭合

`fill.json` seq 2 loc 现为 `external-links.js:13#sourceWorkHref`，与 `src/web/waterfall/external-links.js:13 export function sourceWorkHref` 一致；`grep sourceWorkHover src/` 0 命中已消除。

### 3.2 B-02（M2 ev 用例名）— ev 闭合

21 行 25 处替换到位：现 `ev` 内 29 个带 seq 前缀的「…」引用全部在 `tests/` 命中（0 miss），且与 `m2-seq-table.md` 证据列原文对应（例：seq 2→`2 无新增搜索模块`、14→`14 无收藏星标`、15→`15 无随机入口`、22→`22 无评分筛选`、32→`32 无来源URL复制`、47→`47 无最近浏览历史`、75→`75 重启不恢复未关闭预览`、1040→`1040 标签展示位`）。状态字段未动（M2 仍 13/12）。
**注意**：同一批错名在 `loc` 仍有残留，见 O-01（非 ev 范围，不阻断本轮）。

### 3.3 B-03（M3 子计数）— 闭合

`fill.json` notes[6] 现为「已实现 32／待依赖 9」，与实测行数一致；与同单总账 53/10/42 自洽（M1 8/1/30＋M2 13/0/12＋M3 32/9/0）。未为凑 14 改判任何行。

### 3.4 §6.1 裁定回写（seq 47/75/663）— 闭合

- seq 47 ev：「F5 回位（seq 663）→ @B05/M4（与 700 同面，回填一审 r1 §6.1 裁定）」。
- seq 75 ev：同句，指向 `@B05/M4`。
- seq 663 ev：陈旧「本批欠账 @B05/M2」已改为「@B05/M4（与 700 同面，M1 欠账补做；回填一审 r1 §6.1 裁定）」。
- 三行 status 仍 `未实现`（未改判）。

### 3.5 O-04（M2 loc 行号）— 列举行闭合

逐项对当前源码核：seq 17 `layout-model.js:33#cardSpan`（实 33）、seq 24 `WaterfallPage.vue:327#reveal`（实 327）＋`view.js:62#locateRevealTarget`（实 62）、seq 36 标「同 seq 24」、seq 42 `WaterfallMasonry.vue:75#spaces/:78#layout`（实 75/78）＋`layout-model.js:48#placeColumns/:65#visibleFlags`（实 48/65）、seq 47/75 `WaterfallPage.vue:190#writeAnchor`（实 190）。全部相符。
**注意**：seq 38 loc 仍有 `WaterfallPage.vue:215#reveal`，见 O-01。

### 3.6 §6.2（seq 128）— 闭合

seq 128 仍 `待依赖`、`depends=["@B08"]`；notes[7] 记录「M4 方案 §7.1 须承接两行：seq 128 F13 主题一致子句 → @B08、seq 663（M1 欠账补做）→ 与 700 同面」。HANDOFF 同步情况见 O-03。

## 4. 观察项（不阻断，建议 M6 收口前随下一次内容层改动一并修正）

- **O-01 loc 字段仍残留 B-02/O-04 同类问题（5 处）**：`ev` 已改、`loc` 未同步。以下 `loc` 的「…」用例名在 `tests/` 内 0 命中，`seq 38` 行号仍指向旧位置：

  | 位置 | 现值（错） | 应为 |
  |---|---|---|
  | seq 14 loc | 14 无收藏部标 | 14 无收藏星标 |
  | seq 15 loc | 15 无重复部 | 15 无随机入口 |
  | seq 22 loc | 22 无类型筛选 | 22 无评分筛选 |
  | seq 32 loc | 32 无来源URL部 | 32 无来源URL复制 |
  | seq 38 loc | `WaterfallPage.vue:215#reveal` | `WaterfallPage.vue:327#reveal` |

  说明：r1 B-02 的标题与整改说明均限定在 `ev`，故本轮不按「未闭合」计；但这 5 处与 B-02/O-04 同属「证据引用不可 grep 复核」，且 seq 38 与 seq 24（已改 327）自相矛盾，建议尽早一并修正，不改状态。
- **O-02 note 5 陈旧**：notes[5] 仍写「两行去向标注异常待回填一审裁：seq 47/75 的 F5 回位（663）…」。r1 §6.1 已裁定、notes[7] 已记录；建议把 notes[5] 的「待裁」改为「已裁 @B05/M4（见 notes[7]）」，避免同一事实两处表示不一致。
- **O-03 HANDOFF 未同步 M4 §7.1 承接**：派单称「已记入 notes 与 HANDOFF」，但 `HANDOFF.md:15` 仍写「两点待一审裁…回填一审在跑」，未记「M4 方案 §7.1 须承接 seq 128→@B08、seq 663→与 700 同面」。notes[7] 已有；建议 M4 方案派单时在 HANDOFF 补一行，避免承接指令只活在 fill notes。
- **O-04 seq 2 ev 漏引单测**：`m2-seq-table.md` seq 2 证据列同时引 `T/U/external-links.test.js::'2 来源作品页直达'`（实存于 `tests/unit/waterfall/external-links.test.js:7`）与 e2e；fill ev 只引 e2e＋window.open 断言。不影响状态，属证据完整性；可在 O-01 同批补引。

## 5. 状态／行集守恒与 gate

- 键集：105＝M1 39＋M2 25＋M3 41；新增键仍恰 66，无增删。
- 状态：53 已实现／10 待依赖／42 未实现（M2 13/12、M3 32/9），与 r1 一致，无改判。
- id 对齐：66 新键 `key==seq`、`id` 与 `rules.jsonl` 一致，0 错行。
- M1 39 行 ev 仍全部指 `m1-second-review-r4.md`，未被整改波及。
- `verify-batch-table B05`：T1—T7 全 PASS（153 行；105 键全命中；已填行 id 全对齐）；`verify-schedule`：S1—S6 PASS（55 项／1120 条／后发 19）。
- `rule-table.md`：与「fill.json＋rules.jsonl＋BATCH_PLAN」内存复现逐字节相同，确认系重导而非手改。

## 6. 五项逐条表态（对本轮整改）

| 最高要求 | 结论 |
|---|---|
| 1. 功能完整 | 状态判定与行集未变且正确；B-01—B-03 在声明范围内闭合；loc 5 处残留见 O-01，不影响状态，但须在终局勾选前清掉以保证证据可 grep。 |
| 2. 模块化 | 本单只改账目，不涉代码结构；无新增 `extends`／全局状态／公开面。 |
| 3. 禁止补丁套补丁 | 整改为原位改字段，未新建文件或旁路；seq 663 去向落回 M4 既有位置恢复面。 |
| 4. 禁止给不存在的东西加判定 | 已消除 ev 中对不存在用例名的引用（B-02）；loc 残留 4 处同类引用见 O-01。 |
| 5. 必须留下良好的修改空间 | 计数、去向、行号各一处权威表示；O-02 的 note 5 与 notes[7] 双表示建议收敛。 |

## 7. 终局结论

`FILL_BACKFILL_REVIEW_INC: PASS/4`

- B-01—B-03（声明范围）、§6.1 回写、O-04 列举行、§6.2 维持与承接登记均闭合；状态/行集/gate 守恒。
- 观察 4 项：O-01 loc 残留 5 处（4 错名＋seq 38 旧行号）、O-02 note 5 陈旧、O-03 HANDOFF 未同步、O-04 seq 2 漏引单测。
- 本结论只判整改差异，不构成 B05 批次收口，也不替代终局 536＋19 行勾选；O-01/O-02 建议在 M6 收口前处理。
