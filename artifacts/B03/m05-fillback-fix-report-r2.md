# M5 回填整改 r2 报告（处置二审 SR2-E01…E04）

- 作者会话（续本任务作者）；日期：2026-11-09。
- 本轮只动账目层：`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、派生表 `artifacts/B03/rule-table.md`（导出重生成）；不改 `src/**`、`tests/**`、`ledger/**`。
- 改账脚本留存：`artifacts/B03/_fbfix-r2_apply.py`（含结构守恒断言，可复跑）。

## §0 快照与哈希链

| 件 | 改前 | 改后 |
|---|---|---|
| `fill.json` | `f630b6223cbf8052…`（330641 B）→ 快照 `snapshots/fill-pre-fbfix-r2.json`（同哈希） | `39a92902b2757b98…`（334920 B） |
| 勾选表 CSV | `3019ae5af6dc48e5…`（277458 B）→ 快照 `snapshots/csv-pre-fbfix-r2.csv`（同哈希） | `7cedcd990c0c0b0d…`（278659 B） |
| `rule-table.md`（派生，导出重生成） | `fc6786a69ed5ab45…`（499279 B） | `e3c8d5317e40d9d0…`（503570 B） |

快照均与改前现件字节一致（脚本首行断言 `raw == snap`，不符即拒绝开写）。

**登记**：二审报告 `artifacts/B03/m05-second-review-r1.md`（回填任务 FAIL/4 版本）未在工作区落盘——盘上同名文件是 M5 代码二审（N-1…N-5，FAIL/5），两者不是同一件。SR2-E01…E04 按派单原文施工，审核报告缺口只登记、不代写。

## §1 逐条处置

### SR2-E01（seq 513 / G-CAND-534）→ status 已实现→未实现

- 一审指出现状：义务含「画师添加成功」反馈；搜索候选确认路径无反馈。
- 改法：整行改判**未实现**。`loc` 写明两段：手动源路径已交付（SourceManagerModal.vue:212-216 emit `added` → `src/web/App.vue` 的 `onAdded(payload) {` 字面锚 → ArtistPanel.vue:45-50 回执 + :606-609/:587-593/:314-316）；搜索候选确认路径缺 `added` 反馈（SearchCandidates.vue:82-89 `confirm` → `$emit('confirmed')` → `ArtistPanel.vue` 的 `onConfirmed() {` 处理行只清 identify 并 `refresh`——作者实测该行，与二审一致）。`ev` 保留已交付段证据 + r2 改判说明。
- CSV：G-CAND-534（第 514 行）c7/c9/c10 同步。

### SR2-E02（seq 186 / G-CAND-194、seq 194 / G-CAND-202）→ 两行 status 已实现→未实现

- 改法：两行整行改判**未实现**。`loc` 写明：手动源路径已交付（186＝`watch exceptionOrder`+`focusNextException`+`scrollToArtist`；194＝forward/backward 相邻锚点+`scrollToArtist`）；两个反例场景未解决（二审实测）——①异常条目移除后锚点错位（[1,2,3]→[1,3]）；②`entries.length` watcher（ArtistPanel.vue:300-302）长度变化早退、列表增长不重新锚定。`ev` 各附 r2 改判说明。
- CSV：G-CAND-194（第 187 行）、G-CAND-202（第 195 行）c7/c9/c10 同步。

### SR2-E03（seq 507 / G-CAND-528）→ status 已实现→未实现

- 改法：整行改判**未实现**。`loc` 写明已交付段（单行截断省略 ArtistRow.vue:171-185 + hover title/aria :28-37）与缺段（可视化全读路径——title/aria-label 不构成可验证的用户可操作查看全文方式）。
- CSV：G-CAND-528（第 508 行）c7/c9/c10 同步。

### SR2-E04（待依赖行 loc 交付步说明）→ 实测 14 行补句，30 行已合规

- **实测偏差登记**：二审称 44 行「只有文件:行定位」；逐行实测 44 条待依赖行中 **30 行 loc 已含「已交付：构件说明」前缀**（seq 3/10/74/120/121/122/123/144/145/166/172/173/188/190/465—471/478/499/500/501/511/543），仅 **14 行**为裸定位（seq 544/545/551/553/576/579/580/582/583/587/1005/1006/1007/1008）。按「只修点名处＋以实测为准」原则只补 14 行，30 行零触碰；清单在此登记供复核。
- 改法：14 行 `loc` 末尾追加「——已交付到该步：<构件/能力一句>；待依赖 @Bxx：<依赖点>」，内容全部从各件 `ev` 已有文字与 `depends` 数组提炼（如 544「账号维度 first_full_done 标记建立、互不覆盖」、587「createPresence.verifyPresence + 缺席型无删除路由核验」、1005—1008「同锚行 120—123 渲染侧构件」），**不新造事实**；`ev` 不动。
- CSV 无对应改动（14 行不在本批 46 行勾选内，属跨批待依赖；B02/他批行零触碰）。

### 结构守恒断言（脚本实测，非目测）

- fill 196 键不变；变更字段恰＝status×4（seq 186/194/507/513）＋ loc×18（上 4 行 + 14 待依赖行）＋ ev×4（上 4 行），无其他字段变动（脚本断言全表逐字段 diff）。
- 状态分布改后实测：**已实现 82 / 待依赖 44 / 未实现 70**（与派单预期一致；派单「3 个 status」与其所列 4 个 seq 不符，实测 4 处改判，分布吻合预期，已在 §0 表如实呈现）。
- CSV：556 行/10 列/BOM/CRLF 保持、裸 LF 0；与改前快照逐格 diff＝**恰 4 行**（187/195/508/514），变更列 ⊆ {7,9,10}；其余 552 行逐字节相同；B02 22 行零触碰。
- 派生表 `rule-table.md` 由 `node tools/export-batch-table.mjs B03` 重生成（未手写），4 行同步未实现（grep 实测）。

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

1. **功能完整**：不违反。改判 4 行是消除与实测证据不符的「已实现」误判，未删任何 seq 覆盖；196 行全判定、四机检与导出统计全过；未实现行已列入 M6 及后续施工范围，本批账目如实反映——勾选表勾满以「逐行状态与证据可回查」为准，不是以「全部已实现」为准。
2. **模块化**：不违反。本轮零代码改动，账目分层（fill/CSV/派生表）单向派生关系保持：fill → export → rule-table，CSV 与 fill 同源。
3. **禁止补丁套补丁**：不违反。未用覆写/旁路修缮账目——改判写入的是真实状态与真实缺口描述（锚点错位、增长早退、缺全读路径、缺 added 反馈），同一义务仍只有一处权威判定（fill 行）＋两处同源镜像（CSV/派生表），无第二套事实。
4. **禁止给不存在的东西加判定、校验**：不违反。14 行交付步说明全部提炼自各件已有 ev 与 depends，不新造事实；未为「以后可能」预写任何状态或证据。
5. **必须留下良好的修改空间**：不违反。改动面恰为 4 行改判 + 14 行补句，脚本断言其余 178 行零触碰；后续 M6 施工只需覆盖新判未实现的行，无需回撤本轮任何表述。

FINAL: DONE
