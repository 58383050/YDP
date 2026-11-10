# prove-it 验收（B03 M6 收口后重跑，2026-11-10；整改 r1 后）

执行席：续作者会话 ｜ 对照物 = `prove-it-tidy-接入-预置.md` §4 六条 gate 原文 ｜ 判据 = 项目最高要求（五项原文见派单）。
上一轮（M3 时点，2026-11-07）快照存档于 `prove-it-验收-m3.md`（与原文件逐字节同哈希 `500d33dbfdefa21c`，未覆盖销毁）。本轮全部现场重跑，不沿用旧结论。
一审 r1（`prove-it-first-review-r1.md`）结论 **FAIL/2**（PVR-E01 截图覆盖声明与实产不符、PVR-E02 缺口漏登）；二审 r1 结论 **FAIL/1**（PVS-E01：报告把「功能完整 PASS」写成整批成立，范围外溢）。r1/r2 整改后全文更新，整改记录见 §整改 r1、§整改 r2 与 §判据范围与批次收口状态，未触碰清单见文末。

## 交付四行（P3 固定格式）

```
做了什么：M6 收口后 prove-it 重跑——六条 gate 逐项现场实跑（build / 单测+集成 / e2e 全量 / smoke / 截图程序核 / 控制台守卫反向验证）；P1 守卫+P2 截图接线从 4 个 spec 扩至全部 12 个 e2e spec（platform 2 个补接，各只改 import 一行，单一实现 proof.js 不变）；M3 轮报告字节级存档；产品代码零改动（gate-4 反向探针注入已逐字节还原，SHA-256 前=后）。整改 r1（一审 FAIL/2）：proof.js 顶层 `test.afterEach` 只对触发模块求值的 spec 生效（PVR-E01 根因），改为随 `base.extend` 的 auto fixture（`shotAfterEach`，与 `consoleGuard` 同构），`shot()`/slug/序号/目录推导仍只此一处，`consoleGuard` 一行未改；12 个 spec、m3-env/m5-env、src/** 零改动。
测试（整改 r1 后四项重跑，末行原文见 prove-m6fix-*）：vite build → exit 0（`✓ built in 13.25s`）；npm test → 550 例 / 549 pass / 0 fail / 1 skipped（exit 0）；npx playwright test（全量）→ 83 passed / 0 failed（exit 0，37.2s，proof.js 改动未增删用例）；smoke 单独 → 1 passed（exit 0）；反向验证：src/web/main.js 头部注入 console.error('prove-it-reverse-probe') → 重建 → smoke 1 failed（守卫逐条列出探针原文）→ 逐字节还原（SHA-256 前=后 `526fcdcb2d46bff0`）→ 重建 → smoke 1 passed（证明见 prove-m6-reverse-*.raw.*，一审 r1 已独立复算闭环，本轮未重做、未触碰）。
截图：artifacts/B03/screenshots/（磁盘合计 200 张 = 12 个 spec 目录 192 张 + 6 个历史残留目录 8 张（__probe/__probe2/dbg/dbg-dark/dbg2/dbg3，不计入 gate 3 判定）；spec 目录含 platform-accounts 3 张、platform-connection 2 张；s1—s6 六个交互步骤齐全；逐张 >0 B、PNG 签名 + IHDR 尺寸程序核 spec 目录 192/192 有效（另残留 8 张同样有效，不计入）——spec 目录口径 1280×720 为主（78 张，含 platform 面 5 张，默认视口 1280×720）、artist-panel 面 1200×800（65 张，来自 tests/e2e/fixtures/m5-env.js:80 setViewportSize）、长页面 fullPage 更高，字节范围 4513–248969 B；明细 prove-m6fix-shots2.txt（分集合统计，`_prove_m6fix_shots2.py` 产出）；prove-m6fix-shots.txt 为全盘含残留 200 口径，原样保留；修复前旧态 195 张 / 10 spec 目录的清单 prove-m6-shots.txt 保留不改，对应修复前一轮）。
没验证到的：性能（无性能基准测试）；断电/磁盘级恢复场景；真实 500px 平台行为（e2e 全程本地假平台 socket）；gate 6 一审/二审独立复算（本轮后执行，见 gate 表 ⏳）；截图「抽 3 张人工目验」（执行席无图像查看工具，按 P4 归一审/二审现场执行，程序核 192/192（spec 目录）已过）；screenshots/ 下 6 个历史调试残留目录（__probe/__probe2/dbg/dbg-dark/dbg2/dbg3，共 8 张，先前会话探针产物——只登记不代删，见 §登记）；**PVR-E02 缺口登记**：本轮首轮全量运行中，新接线的 platform 两 spec 5 例零落图（子集单跑有图、全量无图，一审 r1 以反证固定）；根因 = proof.js 顶层 `test.afterEach` 注册于导出 test 的模块顶层，ESM 模块在 worker 内只求值一次，hook 只落到触发求值的那一个 spec 文件，而 `consoleGuard` 走 `base.extend`+`{auto:true}` 是 fixture 故天然全局生效（这正是 P1 12/12 成立、P2 对 5 例不成立的原因）；修复 = 落图改为同构 auto fixture（见 §整改 r1）；修复后实证 = 全量重跑 12/12 spec 目录、spec 192 张（磁盘合计 200 = spec 192 + 残留 8；prove-m6fix-shots2.txt），子集幂等复跑文件名与张数一致（prove-m6fix-subset-before/after.txt）；**兜底观察：此后任何一轮 prove-it 或常规运行若再出现某 spec 零落图，即视为回归**。以上各有归属或已登记，无一 silently 跳过。
```

## gate 六条（预置单 §4 逐条，本轮实测）

| # | 项 | 状态 | 证据（本轮实跑） |
|---|---|---|---|
| 1 | `vite build` exit 0 | ✅ | `prove-m6fix-build.raw.out` 末段：`✓ built in 13.25s`，exit=0（另：产物 dist/web/assets/index-PMYtpaxe.js 212.29 kB） |
| 2 | 单测+集成 / e2e / smoke 全绿 | ✅ | `prove-m6fix-node.raw.out`：550 / 549 pass / 0 fail / 1 skipped；`prove-m6fix-e2e.raw.out`：83 passed（37.2s）；`prove-m6fix-smoke.raw.out`：1 passed（2.5s）；三者 exit 均 0 |
| 3 | 截图 ≥27、s1—s6 齐全 | ✅ | **192 张**（≥27）、**12 个 spec 目录**（磁盘合计 200 张 = spec 192 + 6 个历史残留目录 8 张，残留不计入 gate 3 判定；含 platform-accounts 3 张、platform-connection 2 张，整改 r1 后实产）；s1—s6 全在 `account-buttons-interaction/`（文件名逐一含 `-s1-`…`-s6-` 标签）；程序核：逐张 >0 B（4513–248969 B，spec 目录口径）、PNG 签名与 IHDR 尺寸 **192/192 有效**（另残留 8 张同样有效不计入；`prove-m6fix-shots2.txt`）；人工抽 3 张目验按 P4 归审核席 |
| 4 | 控制台 0、pageerror 0；注入能 FAIL | ✅ | 83 例守卫全过即现场 0 错误（守卫 12/12 spec 全覆盖：含 platform 2 spec 5 例、artist-panel 6 spec 40 例、其余 4 spec（visual/interaction/review-workbench/smoke）38 例）；反向：`prove-m6-reverse-fail.raw.out` → 1 failed、守卫列出 `prove-it-reverse-probe`；`prove-m6-reverse-restore.raw.out` → 1 passed，src/web/main.js SHA-256 前=后 `526fcdcb2d46bff0`（逐字节还原；一审 r1 独立复算同口径闭环，本轮未重做） |
| 5 | 四行齐备 | ✅ | 本文件 §交付四行（「没验证到」非空话） |
| 6 | 一审 + 二审独立复算 | ⏳ | 待本批后审核执行（五项全复算，PASS 后方可拆新主干） |

## §判据范围与批次收口状态（二审 r1 PVS-E01 登记）

- **本验收项判据** = `prove-it-tidy-接入-预置.md` §2 P1—P4 + §4 六条 gate，**不含 B03 批次收口**。本报告任何结论（含各 gate ✅ 与五项自证）**不得被引作 B03 收口依据**——批次收口唯一判据是原始 grill 勾选表逐行勾满（AGENTS.md 最高要求 1 与收口判据条）。
- **勾选表现状（本席独立实算，脚本 `_b03_grows_count.py` → `grows-b03-count.txt`，可复算）**：`artifacts/B03/fill.json` G-CAND 键 126（唯一规则 ID 121；重复键 id 5 个：G-CAND-126…130 各在键 119/1004、120/1005、121/1006、122/1007、123/1008 出现两次，状态一致），关联工作副本勾选表 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 第 10 列：**合计 121 = 已实现 64 / 待依赖 19 / 未实现 38**——与二审 r1 实算（121/64/19/38）一致。分类口径：状态以「已实现/待依赖/未实现」开头判定，其余归未实现。
- **SUP-06 / SUP-11 / SUP-13 记账滞后登记**（只登记，本轮不改 CSV）：

  | CSV 行 | 规则ID | CSV 现状（第7列/第9列/第10列） | M6 实产（文件与可回查证据） | 记账状态 |
  |---|---|---|---|---|
  | L543 | SUP-06 | 待新E1设计 / 未执行 / 未设计·未实现·未验收 | `tests/integration/attribution/sup-06-coop-review-unique.test.js`（2 例）实跑输出 `evidence/m4-sup06.txt`（2/2 pass）；`m06-build-report.md` §3 | 滞后待回填 |
  | L548 | SUP-11 | 同上 | `tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js`（1 例）→ `evidence/m6-sup11.txt`；`m06-build-report.md` §3（§1.4 出口） | 滞后待回填 |
  | L550 | SUP-13 | 同上 | `tests/integration/artist-panel/sup-13-restart-snapshot.test.js`（1 例）→ `evidence/m6-sup13.txt`；`m06-build-report.md` §3 | 滞后待回填 |

  CSV 回填属 B03 收口批次事项，须单独走审核链（`ledger/BATCH_PLAN.md` §6），不得混进 prove-it 的候选字节。
- **B03 未收口，本报告不主张收口。**

## 本轮与 M3 轮差异（2026-11-07 → 2026-11-10）

| 维度 | M3 轮 | 本轮（M6 后） | 差异来源 |
|---|---|---|---|
| 单测+集成 | 276（D10 口径） | **550 例 / 549 pass / 1 skipped** | M4 审核工作台、M5 画师侧栏（11 组件 + e2e 配套集成）、M6 收口（B03-R1、SUP-11/13）、B02 platform 域 |
| e2e | 20（buttons）+ 1（smoke） | **83 passed** | +review-workbench 17（M4）、+platform-accounts/connection 5（B02）、+artist-panel 40（6 spec：M5 36 + M6 4，M6 e2e 承载 192/196 承接项）；visual 11 / interaction 9 不变 |
| 截图 | 27 张 | **192 张**（12 spec 目录；磁盘合计 200 = spec 192 + 残留 8） | 新 spec 全部经 proof.js auto fixture（`shotAfterEach`）落图；review-workbench 用例内多步 shot()。整改 r1 前首轮误报「12 目录」实为 10（顶层 `test.afterEach` 只对触发模块求值的 spec 生效，PVR-E01），修复后 12/12 实产 |
| 守卫接线 | 3 spec（visual/interaction/smoke），M4 增 review-workbench | **12/12 spec**（本轮补 platform 2 个） | P1 单一实现不变，调用面扩全 |
| 门内新增覆盖 | — | M4/M5/M6 面全部在守卫+截图下实跑（截图覆盖经整改 r1 修复后成立） | 守卫下 83 例零 console error / 0 pageerror；截图 12/12 spec 目录实产（修复前 platform 两 spec 5 例零落图，已登记 §没验证到的 PVR-E02 条目） |

## P1 / P2 接线现状（单一实现核对）

- **P1** ✅：守卫唯一实现在 `tests/e2e/fixtures/proof.js`（console error 排除 `Failed to load resource` 前缀、pageerror 全收、afterEach 断言为空）——本轮未改其一行；调用面 12/12 spec（本轮 platform-accounts / platform-connection 各改 1 行 import：`@playwright/test` → `./fixtures/proof.js`，断言零改动）。artist-panel 6 spec 经 `m5-env.js:9` 既有转出早已接入，本轮核实非补接。
- **P2** ✅（整改 r1 后）：每例结束后落图与 slug/序号/目录推导仍只在 proof.js 一处；实现形态改为随 `base.extend` 的 auto fixture `shotAfterEach`（与 `consoleGuard` 同构、`{auto:true}`），不再有顶层 `test.afterEach`（旧形态只对触发模块求值的 spec 生效，PVR-E01 根因，已删）；s1—s6 仍只由 interaction spec 调 `shot()`（调用≠实现）。
- **P3** ✅：本文件。

## §登记事项（只登记，不代处置）

1. **调试残留目录 6 个**：`screenshots/{__probe,__probe2,dbg,dbg-dark,dbg2,dbg3}` 共 8 张 PNG，为先前会话（审核/调试探针）产物，非本轮生成；是否清理由主控裁定（证据目录「只增不改」纪律下不代删）。
2. **本轮测试面改动**：首轮仅 2 行 import 接线（platform 两 spec）；整改 r1 另改 `tests/e2e/fixtures/proof.js` 一处（顶层 `test.afterEach` → auto fixture `shotAfterEach`，见 §整改 r1）；12 个 spec、`m3-env.js` / `m5-env.js`、`src/**` 零改动。
3. **src/web/main.js mtime 变化说明**：gate-4 探针注入→还原循环触碰了 mtime（05:00），内容逐字节未变（SHA-256 前=后 `526fcdcb2d46bff0` 实证）；`src/**` 其余文件本轮零触碰（git M 标记均为历轮未提交工作树既有状态）。
4. 冻结件 SHA-256 仍 `c2e1aee9f250f170…`（本轮前后各核一次）。

## 整改 r1 记录（一审 FAIL/2 → PVR-E01/E02）

- **根因**：`tests/e2e/fixtures/proof.js` 顶层 `test.afterEach` 注册于导出 `test` 的模块顶层——ESM 模块在 worker 内只求值一次，hook 只落到触发求值的那一个 spec 文件，后续 spec 拿不到；`consoleGuard` 走 `base.extend`+`{auto:true}` 是 fixture，天然全局生效。故首轮全量 12 spec 运行下 platform 两 spec 5 例零落图（子集单跑有图，一审反证固定）。
- **修法（唯一代码改动点）**：删顶层 `test.afterEach`，落图收进 `base.extend` 的 auto fixture `shotAfterEach`（`async ({ page }, use, testInfo) => { await use(); await shot(testInfo, page); }` + `{ auto: true }`），与 `consoleGuard` 同构。`shot()`、slug、序号（SN）、目录推导仍只此一处；`consoleGuard` 一行未改；12 个 spec、`m3-env.js` / `m5-env.js` 零改动，未在任何 spec 另写落图/监听/afterEach（AGENTS.md §3 禁补丁套补丁；P2 单一实现口径不变）。
- **四项重跑末行原文**（prove-m6fix-*.raw.out）：
  - build：`BUILD_EXIT=0`，`✓ built in 13.25s`
  - npm test：`NODE_EXIT=0`，`ℹ tests 550 / pass 549 / fail 0 / skipped 1`
  - e2e 全量：`E2E_EXIT=0`，`83 passed (37.2s)`（proof.js 改动未增删用例）
  - smoke：`SMOKE_EXIT=0`，`1 passed (2.5s)`
- **全量落图实证**：12 个 spec 目录齐全（新增 platform-accounts 3 张 + platform-connection 2 张），spec 目录合计 **192 张** PNG，磁盘合计 200 = spec 192 + 6 个历史残留目录 8 张（不计入 gate 3 判定）；程序核 spec 目录 192/192 有效、另残留 8 张同样有效不计入（`prove-m6fix-shots2.txt`，由 `_prove_m6fix_shots2.py` 分集合只读扫描产出；`prove-m6fix-shots.txt` 为全盘含残留 200 口径，原样保留）。
- **顺序扰动验证**（证明不再依赖加载顺序）：全量后单跑 `npx playwright test tests/e2e/platform-accounts.spec.js tests/e2e/platform-connection.spec.js` → `SUBSET_EXIT=0`，`5 passed (24.8s)`；两轮文件名与张数完全一致（`prove-m6fix-subset-before.txt` vs `prove-m6fix-subset-after.txt`，diff 为空，幂等覆盖）。
- **口径补正（主控复核）**：首版 prove-m6fix-shots.txt 把「spec 目录」与「全盘含残留」两个集合混成一个数（200/200、84/67、4254–248969 均为全盘口径挂在 12 目录名下，PVR-E01 同类形态）；改用 `_prove_m6fix_shots2.py` 分集合重算：spec 目录 192 张（192/192 有效、1280×720=78 含 platform 5、1200×800=65、字节 4513–248969 B），残留目录 8 张（同样有效，不计入 gate 3 判定），磁盘合计 200；全报告数字统一为「磁盘 200 = spec 192 + 残留 8」两口径，尺寸/字节一律 spec 口径。
- **证据只增不改**：本轮新证据全部用 prove-m6fix-* 新文件名；`prove-m6-*.raw.*`、`prove-m6-shots.txt`（对应修复前 195 张 / 10 spec 目录旧态）保留未动；`prove-it-验收-m3.md` 未触碰。

## 整改 r2 记录（二审 FAIL/1 → PVS-E01）

- **新增 §判据范围与批次收口状态**（gate 表后）：把「本交付项验收」与「B03 批次收口」分开记账；勾选表现状本席独立实算（`_b03_grows_count.py` → `grows-b03-count.txt`）：**121 = 64/19/38，与二审一致**（差异来源说明：fill.json 126 键含 5 个重复键 id，唯一规则 ID 口径即 121）；SUP-06/11/13 三行 CSV 现状与 M6 实产逐行登记，**只登记不改 CSV**。
- **五项自证第 1 条改写**：「本交付项 PASS」与「B03 批次收口未达成」分句表述，消除「整批功能完整 PASS」的读法。
- **L39 笔误**：artist-panel 5 spec → 6 spec（`grep -rln m5-env tests/e2e/artist-panel/` 实数 6：panel-shell/row-state/other-sources/source-manager/fast-scroll/exception-filter）。
- **gate 表 L20/L21 证据指针**切至本轮实跑 `prove-m6fix-build/node/e2e/smoke.raw.out`（13.25s / 550·549·0·1 / 83 passed 37.2s / 1 passed 2.5s），删旧指针（同一事实单一表示；旧文件 `prove-m6-build/node/e2e/smoke.raw.*` 保留不动）。

## 五项自证（含整改 r1/r2，逐条表态）

1. **功能完整**：**本交付项 PASS** — 六条 gate 现场实跑全绿（末行原文落 prove-m6fix-*）、P2 83/83 例落图、12/12 spec 目录（spec 192 张，程序核 192/192）、PVR-E01/E02 已收口。**B03 批次收口未达成**：勾选表 B03 G 行 121 = 已实现 64 / 待依赖 19 / 未实现 38（本席独立实算，见 §判据范围与批次收口状态），另案按 `ledger/BATCH_PLAN.md` §6 回填；本报告不主张、也不得被引作 B03 收口依据。
2. **模块化**：**PASS** — 消费面（12 spec import）与实现面（proof.js）分层不变；落图修复落回 proof.js 既有职责，未产生新跨层依赖；领域单测/集成与 e2e 各走各的公开面。
3. **禁止补丁套补丁**：**PASS** — 同一落图规则仍只有一个权威实现（proof.js auto fixture），删旧顶层 hook 而非并存；未在 spec / env 文件出现第二套落图或监听；零产品代码改动，冻结件 SHA 不变（`c2e1aee9f250f170…`）。
4. **禁止给不存在的东西加判定**：**PASS** — 未新增产品面或校验面；`shotAfterEach` 只对既有 P2 职责换生效机制，无新增判定分支、无预防性回退；反向验证证明守卫有捕获力，不是摆设。
5. **必须留下良好的修改空间**：**PASS** — 整改 r1 净改动 = proof.js 一处（删 3 行顶层 hook、增 6 行同构 fixture）+ 报告原地更正 + 只增证据文件；整改 r2 为纯报告层订正（判据范围节、五项第 1 条改写、笔误、指针切换）+ 只增实算脚本/结果文件，代码与 CSV 零改动；slug/序号/目录推导单一表示未动；勾选表现状与 SUP 三行各只在一处登记（§判据范围节），不重复表示。

**本次整改未触碰清单**：gate 1/2 三项统计口径与结论（证据指针按整改 r2 切至 prove-m6fix-*，旧文件保留）、gate 3 程序核方法与两集合数字、gate 4 反向验证结论、守恒结论、§3 禁止项 1/2/3/5、P1 守卫实现与 12/12 接线、PVR-E01/E02 收口结论（历轮已核实项零改动）；`tests/e2e/fixtures/proof.js`（r1 后零改动）、`consoleGuard`、`shot()`/slug/SN/目录推导；12 个 spec 文件、`m3-env.js`/`m5-env.js`；`artifacts/B03/screenshots/**` 任何字节（6 个调试残留目录 8 张原样保留）；勾选表 **CSV（`artifacts/acceptance/*.csv`，本轮零改动，回填另案走审核链）**、一审报告 `prove-it-first-review-r1.md`、二审报告（`D:/tmp/b03proveSR1-last.md`）、`prove-m6-*.raw.*`、`prove-m6-shots.txt`、`prove-m6fix-shots.txt`、`prove-m6fix-shots2.txt`、`prove-it-验收-m3.md`（M3 存档）；`src/**`；冻结件（SHA `c2e1aee9f250f170…`）。

FINAL: DONE
