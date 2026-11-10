# B03 M7 记账收尾 · 整改 r8（只修报告自哈希口径，一处 1 字节偏差）

日期：2026-11-10。判据 = 项目最高要求五项（功能完整／模块化单文件 ≤20 KB／禁止补丁套补丁／禁止给不存在的东西加判定校验／必须留下良好的修改空间）。本轮为 r7 之后的口径修正单：实质内容（三条改判 + 61 行逐段重推台账）不重做，只把 `fillback-m7-report.md` 末行自哈希从「不补 `\n`」的 B 口径统一回文档写明的 A 口径（与 r5/r6 一致）。

## 一、问题复现（主控实测，本轮作者改前独立复现）

`fillback-m7-report.md` 末段口径行（L290）写明：「取本文件删除末尾空行与末行哈希值行之后的全部内容，以 `\n` 连接，**末尾补一个 `\n`**，对得到的字节串求 sha256 与字节数」；而末行（L292）所写 `82663fbde54759e84bfaddccb106b2406190248cca2989d30eaa97663dac988f` · `53140` B 对应的是**不补 `\n`** 的载荷。作者改前用同一脚本实算两种口径：

```
A(补\n): 53141 b6bec369de70dc3690126af8709d9cd7166430f80e4fae589b448095d03309f8
B(不补): 53140 82663fbde54759e84bfaddccb106b2406190248cca2989d30eaa97663dac988f
A 与派单一致: true
B 与当前末行一致: true
```

两组值与主控派单实测逐字一致，偏差确认为口径漂移（r5 45101 B、r6 48687 B 均按 A 闭环，r7 误用 B）。选 **A 口径**：文档文字未改、r5/r6 两轮已按 A 与审核链复核相符，改文字迁就一次误算违反「同一事实不得在多处重复表示」——数值对齐文字，一处改净。

## 二、改法

`artifacts/B03/fillback-m7-report.md` L292 单行等长替换（脚本 `_tmp-r8-fix.mjs` 精确匹配旧行唯一出现后 replace，其余字节零触碰）：

- 改前：`` - `artifacts/B03/fillback-m7-report.md`（本文件）：`82663fbd…988f` · `53140` B（自哈希，口径见上；r7 重算） ``
- 改后：`` - `artifacts/B03/fillback-m7-report.md`（本文件）：`b6bec369…09f8` · `53141` B（自哈希，口径见上；r8 重算） ``

替换前后总字节均为 53320（哈希 64 字符等长、`53140`→`53141` 等长、`r7`→`r8` 等长）。判定、台账、计数、§D 表、哈希节四值、口径行文字一律未动；`r7 重算`→`r8 重算` 属末行自身的重算轮次标记（旧标记在本轮替换后即为虚假陈述，故随行更正）。全文旧值引述清零检查见 §三-1。

## 三、自核输出（原始输出摘录）

**1. A 口径重算闭环（改后实算 vs 末行所写）：**

```
A口径实算: 53141 b6bec369de70dc3690126af8709d9cd7166430f80e4fae589b448095d03309f8
末行所写: 53141 b6bec369de70dc3690126af8709d9cd7166430f80e4fae589b448095d03309f8
逐字相等: true
```

全文旧值/新值引述计数：

```
grep -c "53140\|82663fb" fillback-m7-report.md  → 0
grep -c "53141\|b6bec369" fillback-m7-report.md → 1（仅末行一处）
```

**2. 四件候选改动前基线（与主控派单逐字一致）：**

```
artifacts/acceptance/G_需求到新实现_验收矩阵.csv 298331 c6a211ed0fd8066172a6a35d0054852609c9997bb5fa21b5bd51a7c453a5f347
artifacts/B03/fill.json 345927 7bf7b580658845a58566b6ef928936bcb71c03430c57991ba3b9be462da25983
artifacts/B03/rule-table.md 515010 bcb69de559358b69c8ab6db19ffc5dc39dffc34e5cc2037daaab6599e6a49319
artifacts/B03/fillback-m7-report.md 53320 d1c46a35998b00d25f6e353d12be6f164ad23cc918659c602a1e6af643b0dc28
```

**3. 导出器重跑（自核 3）：**

```
B03：196 条，已判定 196，未判定 0 → artifacts/B03/rule-table.md
identical= true bytes 515010 515010
```

**4. 三账一致与四态计数（自核 4）：**

```
B03 G 主行: {"待依赖":21,"未实现":44,"已实现":56} 总 121 待依赖=depends非空: true
fill 196: {"待依赖":36,"未实现":74,"已实现":86} 总 196
CSV vs fill 状态列: 比对 121 MISMATCH=0
rule-table vs fill 状态列: rows=196 MISMATCH=0
```

**5. 四支校验器末行：**

```
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B03
PASS ZERO-READER keys=542
```

**6. `node --test` 全量（自核 5）：**

```
ℹ tests 641
ℹ pass 640
ℹ fail 0
ℹ skipped 1
not ok 计数: 0
```

**7. 守恒（自核 6）：**

```
git status --short -- src/ tests/ | wc -l  → 96
find src tests -type f -size +20000c | wc -l  → 7
  28471 src/server/attribution/review.js
  28223 tests/integration/attribution/decisions.test.js
  26590 src/web/artist-panel/ArtistPanel.vue
  25027 tests/unit/platform/port-pool.test.js
  24699 tests/e2e/review-workbench.spec.js
  21050 src/web/review/ReviewItem.vue
  20060 tests/integration/platform/refresh.test.js
```

与 §7.2 登记名单逐一致，未新增。

## 四、四件终态字节与 SHA-256（改动后）

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 298331 | `c6a211ed0fd8066172a6a35d0054852609c9997bb5fa21b5bd51a7c453a5f347`（与基线同，未变） |
| `artifacts/B03/fill.json` | 345927 | `7bf7b580658845a58566b6ef928936bcb71c03430c57991ba3b9be462da25983`（与基线同，未变） |
| `artifacts/B03/rule-table.md` | 515010 | `bcb69de559358b69c8ab6db19ffc5dc39dffc34e5cc2037daaab6599e6a49319`（与基线同，未变） |
| `artifacts/B03/fillback-m7-report.md` | 53320 | `d40ec7f813d87391848a9536b48361718d54c32c0daca6f79519611006f79a16`（仅末行值变更） |
| `artifacts/B03/fillback-m7-remediation-r8.md`（本文件） | 6757 | `a43898de8d3c6cc6aa1f25563a1b078e6a46da2e1ba612ba0b76459920cab37a` |

## 五、五项自证（逐条表态）

1. **功能完整**：本轮唯一改动是主报告末行自哈希值与轮次标记，判定/台账/计数/勾选表内容零改动；三账计数改后复测 121 = 56/21/44、fill 196 = 86/36/74 与 r7 终态一致，CSV/rule-table/fill 三件字节哈希与基线逐字相同（未变证明见 §四）。**满足**。
2. **模块化**：未新增、未修改任何代码文件；本轮产物仅两份 markdown 报告，不涉 20 KB 钩子清单内扩展名，且均远低于 20 KB。**满足**。
3. **禁止补丁套补丁**：修的是「口径文字与数值不一致」这同一事实的唯一权威表示——数值对齐既有口径文字，而非另立 B 口径旁路或在新报告中重复表示哈希。**满足**。
4. **禁止给不存在的东西加判定校验**：未新增任何字段、校验器、分支；自核全部使用既有工具与既有口径。**满足**。
5. **必须留下良好的修改空间**：单行等长替换（差值 0 字节），脚本精确匹配旧行唯一出现，正文其余逐字不动；后续复算仍按 L290 既有口径文字执行，无牵连改动。**满足**。

## FINAL

FINAL: 1/1 已改（口径统一为 A），自核全通过
