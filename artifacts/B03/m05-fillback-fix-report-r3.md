# M5 回填整改 r3 报告（处置二审 SR4-E01…E03）

- 作者会话（续本任务作者）；日期：2026-11-09。
- 本轮只动账目层：`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、派生表 `artifacts/B03/rule-table.md`（导出重生成）；不改 `src/**`、`tests/**`、`ledger/**`。
- 改账脚本留存：`artifacts/B03/_fbfix-r3_apply.py`（含断言，可复跑；支持续跑核验）。

## §0 快照与哈希链

| 件 | 改前（r3 快照） | 改后 |
|---|---|---|
| `fill.json` | `39a92902b2757b98…`（334920 B）→ `snapshots/fill-pre-fbfix-r3.json` | `5b3ad05d82b6499a…`（335629 B） |
| 勾选表 CSV | `7cedcd990c0c0b0d…`（278659 B）→ `snapshots/csv-pre-fbfix-r3.csv` | `e237c998cc8788a9…`（279513 B） |
| `rule-table.md`（派生，导出重生成） | `e3c8d5317e40d9d0…`（503570 B） | `ffcbb91fe10e7ecd…`（504279 B） |

两份快照均与改前现件字节一致（脚本断言）。

## §1 逐条处置

### SR4-E01（seq 186/194 loc 机制写错）→ 已改正

- **实读源码确认**：`entries.length` watcher（ArtistPanel.vue:300-302）仅调 `measure`、不含锚定逻辑；真正的锚定入口是 `exceptionOrder` watcher（ArtistPanel.vue:305-313），其 :307 `if (before.length === 0 || next.length === before.length) return;` 同长度变化即早退。
- 改正后 loc（186/194 同口径）：②真实机制（r3 实读源码改正）——`exceptionOrder` watcher :307 同长度变化早退——成员更换 [1,2,3]→[1,3,4] 不定位（二审实跑复现）；`entries.length` watcher 仅调 `measure`；长度增长 [1,2,3]→[1,2,3,4] 走 `focusNextException`（二审实跑「调用定位」），定位唯一性义务仍不成立。
- **登记一处派单转述偏差**：派单写「[1,2,3]→[1,3,4] / [1,2,3]→[1,2,3,4] 均不定位」，但二审报告原文实测为「[1,3,4]：不调用定位；[1,2,3,4]：调用定位」，且源码 :307 早退条件只命中等长变化——按源码与二审报告原文写入，未采用「均不定位」表述。
- CSV：G-CAND-194（187 行）/G-CAND-202（195 行）c7 同步新 loc，c9 追加「回填整改 r3：机制描述改正」。

### SR4-E02（14 行补句中 2 行越权）→ 已改写，复扫 14 行通过

- **seq 579**：loc「既有备份记录保留可查」降回「旧备份目录字符串留存可查（path-config.js:79 仅把旧 backupDir 字符串推入 backupHistory；:64 仅测旧路径存在性）」——作者实读 :79 确为 `history.push(c.backupDir)`。
- **seq 551**：删「账号管理面」，改「待依赖 @B04：抓取遍历数量比对证据。」——按 ev 原文（「统一管理入口列出」已交付、账号作品归属断言随 M4、抓取遍历数量比对随 B04）收窄，未凭 @B04 扩写。
- **复扫**：14 行补句的 `@Bxx` 批次集合与各自 `depends` 数组逐行比对全等（脚本实测）；其余 12 行零触碰。

### SR4-E03（CSV 原始字节 5 行 ≠ 4 行）→ 已恢复

- `G-CAND-136` 行（split 索引 129；二审「0-based 130」实测为 129，差 1 系含表头计数，以字节实测为准）原始字节从 `snapshots/csv-pre-fbfix-r2.csv` 逐字节恢复。
- **恢复后实测**：CSV 对 `csv-pre-fbfix-r2.csv` 的原始字节 diff **恰 4 行**（187/195/508/514，1-based），其余 552 行逐字节相同；556 行/10 列/BOM/CRLF 结构保持。

### 结构守恒断言（脚本实测）

- fill 196 键不变；对 r3 快照变更字段恰＝**loc×4**（seq 186/194/551/579），status/ev/depends/id 零变动；分布不变 **82 已实现 / 44 待依赖 / 70 未实现**。
- B02 22 行逐字节零触碰（包含于「其余 552 行逐字节相同」断言）。

## §2 机检末行（作者实跑）

```
node tools/export-batch-table.mjs B03
B03：196 条，已判定 196，未判定 0 → artifacts/B03/rule-table.md
node tools/verify-batch-plan.mjs
PASS V1–V7
node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03
PASS BATCH-TABLE B03
node tools/verify-readers.mjs
PASS ZERO-READER keys=542
```

## §3 五项自证（逐条表态）

1. **功能完整**：不违反。本轮只做描述精度修正与字节恢复，196 行判定与分布（82/44/70）不变，四机检与导出统计全过；seq 覆盖无丢失。
2. **模块化**：不违反。账目分层派生关系保持 fill → export → rule-table，CSV 与 fill 同源；本轮零代码改动。
3. **禁止补丁套补丁**：不违反。机制描述改为与源码一致的唯一表述（早退点＝exceptionOrder :307），不是叠加第二套说法；579/551 收窄回 ev 可支撑范围，消除的事实夸大而非制造新表示。
4. **禁止给不存在的东西加判定、校验**：不违反。删掉的恰是两处超出证据的声称（备份记录保留可查、账号管理面已交付）；新增文字全部来自源码实测（:79/:64/:307）与二审报告原文。
5. **必须留下良好的修改空间**：不违反。改动面恰＝fill 4 行 loc + CSV 3 行重排 + 1 行字节恢复，其余逐字节零触碰；后续复核只需看这 4 行与 4 行 CSV。

FINAL: DONE
