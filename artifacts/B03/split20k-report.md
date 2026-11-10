# split20k-report — 7 个超 20 KB 文件按功能拆分施工报告

判据 = 项目最高要求五项（AGENTS.md 顶部原文照抄）。施工日期 2026-11-10。方案与逐文件职责登记见 `artifacts/B03/split20k-plan.md`。

## 一、实际做了什么

按派单边界把 7 个超限文件按既有职责边界拆分，全部断言、用例文本、HTTP 契约、DB schema、seq 覆盖逐字保留：

1. `review.js` → `confirm.js`（各 kind 确认写入体）+ `transfer.js`（导入导出契约）；kind 分派 switch 因 `dependency-direction.test.js` 机检（kind 字面量唯一表示）留在 review.js。
2. `decisions.test.js` → confirm/correct/gate/undo 四簇文件 + `_decide-helpers.js`（21 例）。
3. `ArtistPanel.vue` → `panel-model.js`（纯派生函数）+ `PanelList.vue`（列表区渲染与滚动几何子组件）；补 `tests/unit/web/artist-panel-model.test.js` 极小单测（无 DOM 执行证明，不加业务断言）。
4. `port-pool.test.js` → eligibility/switch/slots/dispatch 四簇文件 + `port-pool-helpers.js`（27 例）。
5. `review-workbench.spec.js` → list/decide/failure 三 spec + `fixtures/workbench-seed.js`（17 例）；每 spec 独立 m3-env 实例（临时库＋空闲端口，天然无共享态）。
6. `ReviewItem.vue` → `item-model.js`（纯派生/判定），组件留渲染与接线；不拆子组件。
7. `refresh.test.js` → `refresh-verify.test.js`（D4/D5）+ `_refresh-helpers.js`。

未做（书面登记）：reversal.js 未抽（review.js 拆后 16514 B，再拆即为拆而拆）；cssVars 留在组件（node --test 不能解析裸 JSON 导入）；原 `decisions.test.js` L6 无使用方的 `writeBinding` 导入按「迁移即使用」处理未复制。

## 二、体积前后对照（B）

| 原文件 | 拆前 | 拆后 | 状态 |
|---|---:|---:|---|
| src/server/attribution/review.js | 28471 | 16514 | ≤20000 ✓ |
| tests/integration/attribution/decisions.test.js | 28223 | （删除，21 例迁 4 文件） | — |
| src/web/artist-panel/ArtistPanel.vue | 26590 | 18700 | ≤20000 ✓ |
| tests/unit/platform/port-pool.test.js | 25027 | （删除，27 例迁 4 文件） | — |
| tests/e2e/review-workbench.spec.js | 24699 | （删除，17 例迁 3 spec） | — |
| src/web/review/ReviewItem.vue | 21050 | 18545 | ≤20000 ✓ |
| tests/integration/platform/refresh.test.js | 20060 | 12836 | ≤20000 ✓ |

| 新增文件 | 字节 | | 新增文件 | 字节 |
|---|---:|---|---|---:|
| src/server/attribution/confirm.js | 11243 | | tests/e2e/fixtures/workbench-seed.js | 2005 |
| src/server/attribution/transfer.js | 3312 | | tests/e2e/review-workbench-list.spec.js | 8927 |
| tests/integration/attribution/_decide-helpers.js | 678 | | tests/e2e/review-workbench-decide.spec.js | 8482 |
| tests/integration/attribution/decisions-confirm.test.js | 9426 | | tests/e2e/review-workbench-failure.spec.js | 8035 |
| tests/integration/attribution/decisions-correct.test.js | 7004 | | src/web/review/item-model.js | 3701 |
| tests/integration/attribution/decisions-gate.test.js | 7625 | | tests/integration/platform/refresh-verify.test.js | 4095 |
| tests/integration/attribution/decisions-undo.test.js | 5967 | | tests/integration/platform/_refresh-helpers.js | 5098 |
| src/web/artist-panel/PanelList.vue | 7361 | | tests/unit/web/artist-panel-model.test.js | 2523 |
| src/web/artist-panel/panel-model.js | 5122 | | （最大新增 11243 B，全部 ≤20000） | |
| tests/unit/platform/port-pool-helpers.js | 1246 | | tests/unit/platform/port-pool-eligibility.test.js | 7121 |
| tests/unit/platform/port-pool-switch.test.js | 5919 | | tests/unit/platform/port-pool-slots.test.js | 6499 |
| tests/unit/platform/port-pool-dispatch.test.js | 6540 | | | |

## 三、gate 实跑输出

1. **体积（PowerShell）**：
   ```
   Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
   → （无输出行）count=0
   ```
2. **全量 `node --test`**（与基线同口径，裸命令递归发现）：
   ```
   ℹ tests 642 / ℹ pass 641 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 1 / ℹ todo 0
   ```
   基线 641/640/1/0 → 拆后 642/641/1/0：差 = +1（新增 panel-model 极小单测），无用例丢失、无新增 skip。
   `npm test`（package.json test script，unit+integration 两 glob）口径：551/550/1/0 fail（551 与 641 之差 = 裸发现多扫到的 tests 之外文件，与本次拆分无关，拆前拆后同）。
3. **e2e**：e2e 为 Playwright spec（`package.json` test:e2e = `playwright test`），`node --test tests/e2e/` 不适用（spec 经 proof.js 从 @playwright/test 取 test/expect，只能在 playwright runner 下执行）。实跑：
   ```
   npx playwright test → 83 passed (36.4s)
   ```
   拆分前同口径 83 passed；17 例 workbench 分布在 list/decide/failure 三 spec 全绿，画师侧栏全量（panel-shell/source-manager 等）同步验证 ArtistPanel/PanelList/ReviewItem 重构。
4. **四支校验器**：
   ```
   node tools/verify-batch-plan.mjs    → 末行 PASS V1–V7
   node tools/verify-schedule.mjs      → 末行 PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
   node tools/verify-batch-table.mjs B03 → 末行 PASS BATCH-TABLE B03
   node tools/verify-readers.mjs       → 末行 PASS ZERO-READER keys=582
   ```

## 四、五项自证逐条表态

1. **功能完整**：不违反。本单不交付新功能、不新增 seq；全部既有用例（unit+integration 551、e2e 83）逐字保留并全绿，`node --test` 与基线差恰为 +1 个新增单测，0 fail；四支校验器 PASS。种子/夹具行为不变（proof.js、m3-env.js、_fixture.js 零改动，新增的 workbench-seed/_decide-helpers/_refresh-helpers/port-pool-helpers 只收敛重复表示）。
2. **模块化**：满足且正是本单目的。体积机检 count=0 达成；每个新模块对应一句可陈述的既有职责（写入面/文件契约/行数据派生/滚动几何/展示分组判定/目标枚举核验），依赖单向（confirm/transfer 不 import review.js、panel-model 无 Vue 依赖、无任何环——`dependency-direction.test.js` 的 import 图无环用例与 verify-readers PASS 佐证）；领域判定可脱离 UI 跑（panel-model/item-model 纯函数，前者有单测佐证）。
3. **禁止补丁套补丁**：不违反。全部改法落回既有职责的新文件承载，无覆写、旁路、兼容层、再导出垫片（原文件中被迁逻辑一律删除，被拆测试文件删除本体）；同名辅助在多处重复的（decisions 的 receive/decide、port-pool 的夹具、workbench 种子、refresh 的 setup）收敛为单一 helper 文件，是消除既有重复而非新增包装。
4. **禁止给不存在的东西加判定、校验**：不违反。所有导出函数均有实际调用方（confirm 的六个写入体由 review.js 分派调用；panel-model/item-model 各函数由组件计算属性或方法调用）；未新增校验分支、未为「以后可能」写回退；`PanelList` 的 `$refs.list` 存在性检查对应组件未挂载的真实时序（与原 measure 的 `if (!el) return` 同型防护，非不可达分支）。
5. **必须留下良好的修改空间**：满足。新增一个 kind 只动 review.js 的分派 case + confirm.js 加写入体；新增派生规则只动 panel-model/item-model；模块化铁律自此有机检保障，后续 B04 施工在方案阶段按功能预拆即可守住 count=0；原文件两处重复的名称比较器、四份重复的用例夹具收敛为单一表示，修改点减少。

## 五、约束遵守登记

- 未改 `.git/hooks/pre-commit`、阈值、未用 `--no-verify`、未压缩/生成绕过（判定是职责变小而非字节变少）。
- 未改 `artifacts/acceptance/*.csv`、`artifacts/B03/` 既有账目（fill.json、rule-table.md、既有报告）；本单仅新增 split20k-plan.md / split20k-report.md。
- 未改测试断言文字与期望值、未增删用例、未加 skip；依赖-direction 等结构性测试零改动且全绿。
- 未引入新依赖；package.json 未动。
- 注：review.js/confirm.js 等文件行号相对账目引用（如 fill.json 中 `review.js:483 importRecords`）已漂移——B03 记账冻结中，位置重登记随第二段/解冻统一处理，非本单范围。

FINAL: 7/7 ≤ 20000 B, tests 0 fail（node --test 642/641 pass/0 fail、e2e 83 passed、四校验器 PASS、size count=0）
