# B04 M5 记账回填（主控，二审 r6 PASS 后执行）

- 依据：用户 2026-11-13 裁定「记账核对并入施工两审；审核席只判不写账，账由主控在二审 PASS 后回填」。
- 前置：施工二审 r6 `FINAL: PASS/0`（`artifacts/B04/m5-second-review-r6.md`）；施工一审 r13 `FINAL: PASS/0`（`artifacts/B04/m5-fix-review-r13.md`）；整改 r10（`artifacts/B04/m5-srfix-r10.md`）。
- 候选：351 文件 / 2537831 B / `MANIFEST 3e2179979fe520a28f4494361351504feae637a99d1215d2c327c5ab01df7db6`（与一审 §1、二审 §1、`evidence/m5-r10-gate-main.txt:58-59` 三方同一）。

## 一、回填数据源（全部机检，不手工归纳）

| 源 | 规模 | 机检结果 |
|---|---|---|
| `artifacts/B04/m5-seq-table.md` | 121 行 seq | 锚点 **191** 条；三级审计 `EXACT=144 / LEAD=38 / TOKEN=9 / BAD=0`（脚本 `D:/tmp/audit-anchors-v3.cjs`：括注整串 → 首标识符 → 内嵌 ASCII 记号） |
| `artifacts/B04/m5-obligation-verdict-r8.md` | 2052 行逐句判定 | `in=1058 / out=0 / 非义务=994`（回填前 `in=1055 / out=3`） |

回填脚本 `D:/tmp/b04m5-fillback.cjs`：只有一处写入路径——把 seq 表的「实现位置」「实测/断言」逐行搬进 `fill.json` 的 `loc`/`ev`，`status` 置 `已实现`，`plan` 尾注 `判未实现` → `判已实现（M5 施工两审 PASS）`；`rev`/`id` 等其他字段不动。**未新增任何人工文字**。

## 二、三条 `out` → `in` 的关闭记录

| itemId | 原判（r8 一审） | 关闭证据（本条为回填时复核） |
|---|---|---|
| 411-01 | `hidden` 分支只 reload 不清提示、计时不终止 | `ResultsPage.vue:270-273`（`clearToasts` 清 timers+toasts）、`ResultsPage.vue:364-371`（`hidden` 调 `clearToasts` 后 return）；`results-toasts.spec.js:226` 断言 hidden 后 0 条、返回仍 0、新事件再生成 1 |
| 452-09 | 外框挂 `section.bkc`，把「最近核实」辅助行包进框内 | `BatchKpiCards.vue:116-122`（`.bkc__cards` 承担 border/border-radius/overflow:hidden）、`BatchKpiCards.vue:140-145`（`.bkc__verified` 在框外、无 border-top）；`results-kpi.spec.js:216` 断言 `cardsBorderTop=1px`、`sectionBorderTop=0px`、`verifiedTop≥cardsBottom-0.5`、`verifiedBorderTop=0px` |
| 454-08 | 与 452-09 同根因（辅助行被外框包住） | `BatchKpiCards.vue:118`（圆角只在 `.bkc__cards` 四外角）、`BatchKpiCards.vue:140-145`（不加上分隔线）；同一条 `results-kpi.spec.js:216` 覆盖 |

三条均属**功能缺漏**（规则明文要求的能力缺失），按阻断处理并已整改；整改记录 `artifacts/B04/m5-srfix-r8.md`（E01 / E02），整改后经一审 r9 判三条真关闭，r10—r13 收尾记账类与 R5-B01。

## 三、回填结果

```
B04 fill.json：315 行 → 已实现 227 / 未实现 84 / 待依赖 4
（回填前：已实现 106 / 未实现 205 / 待依赖 4）
M5 范围 121 行：DONE=121 / SKIP=0 / MISSING=0
```

`artifacts/B04/rule-table.md` 由 `node tools/export-batch-table.mjs B04` 重生成（315 条，已判定 315，未判定 0）。

## 四、gate

| 检查 | 实际输出 |
|---|---|
| `node tools/verify-batch-table.mjs B04` | T1 行数 / T2 seq 序列 / T3 id·原件·条目 / T4 原文逐字 / T5 状态与证据 / T6 fill 键集合 315 / T7 fill 行对齐 —— 七项全 PASS，统计 `已实现 227 / 未实现 84 / 待依赖 4` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=823` |
| 候选字节 | 未变（351 / 2537831 / `3e217997…`）：本次只写 `fill.json` 与 `rule-table.md`，无 `src/`、`tests/` 改动 |
| `node --test` / build / playwright | 未重跑：`src/`、`tests/` 零改动，二审 r6 §五已核 `evidence/m5-r10-gate-main.txt` 与当前候选对应（871/870/0/1、build 15.82s、222 passed） |

## 五、未随本次回填处理的事项（留给 M6 / 第二段）

- **M6 收口 5 seq**：B04 方案 §9 的 M6（收口）尚未施工，下一里程碑。
- **G 行终态**：按最高要求 1 第二段，`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 536 G 行不在单批收口时逐行判终态。
- **观察项**（不阻断，二审 r6 §七）：测试层 3 处消费端死绑定（`source-manager.spec.js:8` 的 `call`、`sup-07-paging-no-side-effect.test.js:7` 的 `HOUR`、`port-pool-switch.test.js:8` 的 `granted`）；r13 扫描法对「对象属性键同名」仍有理论漏报构造，本轮候选未受影响。
