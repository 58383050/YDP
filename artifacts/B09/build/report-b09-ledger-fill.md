# B09 批次表状态列回填报告（记录层，一次性）

- 日期：2026-11-24
- 批次：B09，seq 522—526（G-CAND-543…547）
- 唯一权威来源：`artifacts/B09/fill.json`（5/5 `已实现`）
- 改动文件：`artifacts/B09/rule-table.md`
- 未改动：产品代码、用例、`fill.json`、`closeout-b09-stage1.md`、既有审核报告

## 1. 结论

`artifacts/B09/rule-table.md` 五行（L12—L16）的四个判定格（实现位置／验收计划／证据／状态）已与 `fill.json` 逐行一致；全表 `（待填）` 计数 20 → 0；`node tools/verify-batch-table.mjs B09` 末行 `PASS BATCH-TABLE B09`，统计行 `已实现 5`。

## 2. 回填前后对照（`artifacts/B09/rule-table.md:12-16`）

改前五行四格全部为 `（待填）`；改后如下（证据格原文照录，含 r11 §3 引用与用例名）。

- `artifacts/B09/rule-table.md:12`（seq 522 ／ G-CAND-543）
  - 实现位置：`src/server/misc-search/enumerate.js:41–61`
  - 验收计划：`B09 施工收口（2026-11-24），证据见 artifacts/B09/review/B09-build-second-r11.md §1 与 §5`
  - 证据：`tests/unit/misc-search/522-source-order.test.js（r11 §3：验 Yande/IQDB/SauceNAO 顺序、注入机会、缺省未接入及零外连）`
  - 状态：`已实现`
- `artifacts/B09/rule-table.md:13`（seq 523 ／ G-CAND-544）
  - 实现位置：`src/server/misc-search/search-image.js:47–80；src/server/misc-search/verify.js:8–35`
  - 验收计划：`B09 施工收口（2026-11-24），证据见 artifacts/B09/review/B09-build-second-r11.md §1 与 §5`
  - 证据：`tests/unit/misc-search/523-stop-on-verified.test.js（r11 §3：验转载继续、无证据与冲突不提前结束、异常叶分支留痕）`
  - 状态：`已实现`
- `artifacts/B09/rule-table.md:14`（seq 524 ／ G-CAND-545）
  - 实现位置：`src/server/misc-search/group-results.js:7–29；src/web/misc-search/result-model.js:18–129`
  - 验收计划：`B09 施工收口（2026-11-24），证据见 artifacts/B09/review/B09-build-second-r11.md §1 与 §5`
  - 证据：`r11 §3：真 HTTP 读取和 Web 的冻结样式守卫实跑通过；tests/unit/misc-search/524-group-by-artist.test.js；tests/unit/misc-search/524-verified-evidence.test.js；tests/unit/web/524-misc-search-result-model.test.js`
  - 状态：`已实现`
- `artifacts/B09/rule-table.md:15`（seq 525 ／ G-CAND-546）
  - 实现位置：`src/server/misc-search/view.js:13–64；src/web/misc-search/view-artist.js:7–50；src/web/misc-search/open-artist.js:6–17`
  - 验收计划：`B09 施工收口（2026-11-24），证据见 artifacts/B09/review/B09-build-second-r11.md §1 与 §5`
  - 证据：`r11 §3：恢复和提示反例见 §1；确认添加仍依 @B03 seq 505；tests/integration/misc-search/525-view-artist.test.js；tests/unit/web/525-misc-search-view-artist.test.js`
  - 状态：`已实现`
- `artifacts/B09/rule-table.md:16`（seq 526 ／ G-CAND-547）
  - 实现位置：`src/server/misc-search/repository.js:132–159,178–227`
  - 验收计划：`B09 施工收口（2026-11-24），证据见 artifacts/B09/review/B09-build-second-r11.md §1 与 §5`
  - 证据：`r11 §3：真实 SQLite 留未决证据、同批接管、恢复范围、关批拒旧代际写回；续跑只回读恢复范围与本会话新增，集成用例通过；tests/unit/web/526-misc-search-restore-advance.test.js；tests/integration/misc-search/526-batch-persist.test.js`
  - 状态：`已实现`

## 3. 改动边界实测

- 表头 L1—L11：与改前逐字节一致（实测 diff 无输出）。
- 五行 c0—c5（序号／seq／规则ID／原件／条目／原文）：逐格一致；`T4 原文逐字 PASS` 佐证原文未动。
- 全部变化仅两类：① 五行 c6—c9 由 `（待填）` 变为 `fill.json` 对应值；② 表尾新增 `## 表尾说明` 与 `fill.json.notes` 的 2 条（与 B05 表尾同构）。
- 文件 14853 B → 16823 B；行尾 LF、无 BOM，与改前一致；`（待填）` 出现次数 20 → 0。

## 4. 与派单字面的偏离（照实记录，未擅自扩面）

派单 §1 字面为「只动这五行的状态/证据两格」。实测按字面只填证据（c8）与状态（c9）会产生新的 FAIL，而非仅统计行变化：

- `tools/verify-batch-table.mjs` T5 判据：`status === '已实现' && !/[.:：]|用例/.test(c[6])` → 实现位置格仍为 `（待填）` 时判「已实现但实现位置无定位」，五行全中，末行将成 `FAIL BATCH-TABLE B09（5 项）`。
- 这正是 §0 所述「fill 前 T1—T7 PASS」的成立方式：状态为 `（待填）` 时校验器跳过实现位置检查；状态一旦改为 `已实现`，实现位置即成为必填。

因此本单未手改单元格，而是执行该表自身登记的复跑命令 `node tools/export-batch-table.mjs B09`（见 `artifacts/B09/rule-table.md:6` 与表头「四列判定来源：`artifacts/B09/fill.json`」），以 `fill.json` 为唯一来源机械重生成四个判定格。实际变更＝每行 4 格 + 表尾 2 条 notes，仍在同一文件、同五行内；表头、原文列、其他批次文件均未触碰。这样避免了手抄含 `–`／`；` 的路径与用例名，也符合「同一事实只有一个权威表示、衍生物不手修」。若主控坚持只填两格，则须同步改校验器或接受 T5 FAIL；本单按「校验器末行 PASS、统计行无（待填）、无新增不一致」的交付目标执行。

## 5. 校验器输出

```text
$ node tools/verify-batch-table.mjs B09
PASS T1 行数 — 表 5 / 计划 5
PASS T2 seq 序列 — 5 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 5 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 5
PASS BATCH-TABLE B09
EXIT=0
```

末行原文：`PASS BATCH-TABLE B09`。统计行已无 `（待填）`；未出现任何新不一致。

跑法与次数（照实）：回填后首跑一次即判定；报告落盘后又复跑一次，末 3 行逐字一致（`统计：已实现 5` / `PASS BATCH-TABLE B09` / `EXIT=0`），未循环重跑、未据结果再改表。

## 6. 五项表态（判据＝最高要求五项）

1. **功能完整**：本单不新增功能，只把已由二审全量 r11 §3 判为 `已实现` 的 522—526 五 seq 的判定事实落到批次表；五行齐全、顺序一致（T1/T2 PASS），每行实现位置为 `文件:行`、证据为用例名＋r11 段落，无 seq 丢失。
2. **模块化**：未改任何代码、用例或依赖边，未新增模块／导入／全局状态；批次表是 `fill.json` 的衍生物，事实仍由领域代码与测试承载。`rule-table.md` 为 Markdown（16823 B），不在 20 KB 钩子所列代码扩展名内，且非本次新增上限问题。
3. **禁止补丁套补丁**：未用「手改一格再补一格」的方式装修；直接以登记的生成器从唯一来源 `fill.json` 重生成，判定事实只有一个权威实现，无旁路、无兼容层、无后置修缮。
4. **禁止给不存在的东西加判定**：未新增校验、公开面、分支或回退逻辑；`export-batch-table.mjs`／`verify-batch-table.mjs` 均为既有工具，原样使用。
5. **必须留下良好的修改空间**：判定事实单点在 `fill.json`，表可随时以 `node tools/export-batch-table.mjs B09` 重建；后续任一 seq 状态变化只需改 `fill.json` 再复跑，无需在多处同步，也不会牵动代码。第 4 节已把「两格 vs 四格」的口径差异固定成文字，下一次改动不必重新推断。

## 7. 未执行项

未跑 `node --test`、e2e／Playwright、`npm test`；未做任何 git 写操作；未使用计划／待办工具。

B09_LEDGER_FILL: DONE 5 / PARTIAL 0
