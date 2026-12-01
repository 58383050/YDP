# B10 批次第一段收口登记

- **批次**：B10（19 seq：`52, 84, 86, 502, 504, 514, 515, 516, 527, 528, 529, 530, 531, 532, 533, 534, 535, 1079, 1105`）
- **收口时间**：2026-11-29 01:10 +08:00
- **三个里程碑**：M1（`artifacts/B10/m1-closeout.md`）／M2（`m2-closeout.md`）／M3（`m3-closeout.md`）
- **候选指纹**：`FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`

## 第一段三条件

| 条件 | 事实 | 判 |
|---|---|---|
| ① 本批交付的每个 seq 有可运行证据 | 15 条 `已实现` 每条在 `fill.json` 有 `loc` ＋ 用例名；M3 五条由二审逐条复跑（84 `31/31`、86 `3/3`、502 `4/4`、1079 `4/4`、1105 `19/19`） | 成立 |
| ② 本批 gate 全绿 | `node --test` 2226 项 / 2225 pass / 0 fail / 1 skip；`vite build` exit 0；`CODE_COUNT=0`；包核查 PASS；四校验器 PASS；归属快照 `missing=0` | 成立 |
| ③ 未交付 seq 逐条有归属 | 4 条 `待依赖`：`514`/`515`/`516` → `@B04 + @B12`；`532` → `@B06 + @B12` | 成立 |

## 账目分布

`artifacts/B10/fill.json` 与 `artifacts/B10/rule-table.md` 同步：19 行＝**已实现 15 / 待依赖 4 / 待填 0**；`node tools/verify-batch-table.mjs B10` 末行 `PASS BATCH-TABLE B10`。

## 审核链总览（B10 全程）

- M1：二审 r2 `PASS 6 / FAIL 0`（`artifacts/B10/review/B10-m1-build-second-r2.md`）。
- M2：二审 r3 `PASS 3 / FAIL 1` → 主控分诊降 WARNING → `B10_M2_CLOSEOUT: CLOSED`。
- M3：一审 r1 `FAIL/2` → 整改 → 一审 r2 `FAIL/1`（降 WARNING）→ 二审全量 `PASS 0 / FAIL 0`（`artifacts/B10/review/B10-m3-closeout-second.md`）。
- 全量门禁基线 11 项（780／721×1／56／迁移清单／scope-gate×2／SSE 方向／29／720×3）由 W1/W2/W3 三组处置，W3 二审 `PASS 4 / FAIL 0`（`artifacts/B10/review/project-baseline-w3-r2-first.md`，经用户裁定按二审采信）。

## 观察挂账（不阻断）

- `W-01` 施工报告 §F 引用片段错行（86 `task-routes.js:60`）。
- `W-02` `@state-holder` 登记未同步（`theme-state.js:8–9`、`exit-flow.js:7`），随存量整改账处理。
- `W-03` 1105 用例计数表述（16+4+1 → 实为 14+4+1=19）。
- 基线 W1 观察 `W1-O01`／`W1-O02`（`artifacts/B10/review/project-baseline-w1-r1.md`）、W3 观察 `W01`（提交时序探针）保留原报告。

## 结论

`B10_STAGE1_CLOSEOUT: PASS`（19 行＝15 已实现／4 待依赖／0 待填）→ 下一步 **B11（16 seq）**，其后 **B12**
