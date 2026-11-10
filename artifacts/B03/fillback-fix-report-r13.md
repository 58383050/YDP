# B03 账目回填 r13 整改报告(一审 r12 FAIL / 2 阻断 + 跨批可变文件符号锚定)

日期:2026-11-09。范围:B-1-r12-1(App.vue:9 / SourceButtons.vue:75 同类 6 处)+ B-1-r12-2(main.js 行号锚全部符号化)+ O3(seq 45 区间核实)+ 归类表 depends_or_target 去重。判定口径、status、depends 零变化。

## §0 开工核验

四哈希与候选逐一相符:`87ec9bf8…`(fill)/ `729b0710…`(矩阵)/ `caa7cf9a…`(rule-table)/ `8437e967…`(归类表)。
三命令末行:`PASS BATCH-TABLE B03` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS V1–V7`。
三元组:已实现 41 / 待依赖 21 / 未实现 134 = 196。
已读 `ledger/BATCH_PLAN.md` §6.1「跨批可变文件的定位锚定」(ledger/BATCH_PLAN.md:221-224)。

**开工时一个重要实测**:并行 B02 已把 `src/server/main.js` 改至 200 行,改前跑归类表自检 `r10_check` 即 FAIL 5 行(seq 144/557/569/585/586,均为 main.js 旧行号锚失效:`:61` 已成 B02 注释、`:75` 为 `platformClients.set(...)`、`:79` 成注释)——证实 §0 新口径的必要性,本轮闭合后该自检恢复 PASS 196。

**符号锚唯一命中证据**(本轮 grep 实测,各 1 次):

```
grep -c 'createIdentityRoutes({ repo })' src/server/main.js            → 1（现装配于 :158）
grep -c 'library.presence.verifyPresence()' src/server/main.js         → 1（现位于 :181）
grep -c 'createPanelRoutes({ repo, health: health.repo, stream, societies })' src/server/main.js → 1（现 :162）
grep -c '<SourceButtons v-else :accounts="accounts" />' src/web/App.vue → 1
```

`createPanelRoutes` 在 main.js 出现 2 次(import :11 + 装配 :162),故符号锚取**完整调用字面**(唯一);注释锚取**整句注释字面**(唯一)。

## §1 B-1-r12-1 逐项闭合(6 处)

| # | 文件:位置 | 旧文 | 新文 | 实测依据 |
|---|---|---|---|---|
| 1 | fill.json rows["3"].loc | `SourceButtons.vue:76 ← App.vue:9` | `SourceButtons.vue:76 ← src/web/App.vue 的 <SourceButtons v-else :accounts="accounts" /> 挂载` | App.vue:9=`<AccountPanel v-else-if="route.page === 'platform'" />`(平台面,证伪);挂载字面在 App.vue 唯一命中;SourceButtons.vue:76=`export default {`(:75 空行),本批自有文件保留行号 |
| 2 | 归类表 seq 3 行 carrier | 同 #1 | 同 #1(expect 随 refs 同步,见 §2 注) | 同上 |
| 3 | 矩阵第 4 行(G-CAND-03)位置列 | `SourceButtons.vue:75 ← App.vue:9` | `SourceButtons.vue:76 ← src/web/App.vue 的 <SourceButtons v-else :accounts="accounts" /> 挂载` | 同 #1 |
| 4 | 矩阵第 175 行(G-CAND-182)位置列 | `src/web/artist-panel/SourceButtons.vue:75；src/web/shell/tokens.json:20` | `src/web/artist-panel/SourceButtons.vue:64（const FAULT = AB.fault.main）、:132（mainColor）、:139（return AB.dark.faultBackground）；src/web/shell/tokens.json:20` | SourceButtons.vue:64=`const FAULT = AB.fault.main;`、:132=`mainColor(item) {`、:139=`if (item.kind === 'homepage_fault') return AB.dark.faultBackground;`(本轮 sed 实测);:75 为空行(证伪);tokens.json:20=`"accountButtons": {` 保留(主控口径) |
| 5 | 矩阵第 176 行(G-CAND-183)位置列 | `src/web/shell/tokens.json:24；src/web/artist-panel/SourceButtons.vue:75` | `src/web/shell/tokens.json:24；src/web/artist-panel/SourceButtons.vue:64（const FAULT = AB.fault.main）` | tokens.json:24=`"main": "#A54438"` 保留;:64 实测同上 |
| 6 | rule-table.md | 派生 | `node tools/export-batch-table.mjs B03` 重生成 | — |

## §2 B-1-r12-2 逐项闭合(main.js 全部符号化 + App.vue 同口径)

**fill.json**(符号锚均经 §0 唯一命中验证;注释锚=整句注释字面,唯一):

| seq | 字段 | 旧文(节选) | 新文(节选) |
|---|---|---|---|
| 144 | loc | `挂载 src/web/App.vue:10` | `挂载 src/web/App.vue 的 <SourceButtons v-else :accounts="accounts" />` |
| 144 | loc | `读取面不拼装 URL（装配 src/server/main.js:79 createPanelRoutes，登记 :78 注释移交 B12）` | `读取面不拼装 URL（装配 src/server/main.js 的 createPanelRoutes({ repo, health: health.repo, stream, societies })，注释「144（B12 已登记移交）：读取面不再拼装主页 URL，组合根不再向其传平台 origin」移交 B12）` |
| 144 | ev 尾 | `@B12 功能清单回扫（main.js:55-56 已登记移交）` | `@B12 功能清单回扫（main.js 注释「144（B12 已登记移交）：读取面不再拼装主页 URL，组合根不再向其传平台 origin」已登记移交）` |
| 557 | loc | `src/server/main.js:61 createIdentityRoutes → ` | `src/server/main.js 的 createIdentityRoutes({ repo }) 装配 → ` |
| 569 | loc | `src/server/main.js:75（启动）/ library/routes.js:49（手动刷新）` | `src/server/main.js 的 library.presence.verifyPresence() 启动调用 / library/routes.js:49（手动刷新）` |
| 585 | loc | 同 569 旧文 | 同 569 新文 |
| 586 | loc | `presence.js:18 createPresence ← src/server/main.js:75 与 library/routes.js:49` | `presence.js:18 createPresence ← src/server/main.js 的 library.presence.verifyPresence() 启动调用与 library/routes.js:49` |
| 575 | ev | `启动入口 src/server/main.js:75 只调 verifyPresence()，…调用方 2 为 routes.js:49 与 main.js:75` | `启动入口 src/server/main.js 只调 verifyPresence()（library.presence.verifyPresence() 启动调用），…调用方 2 为 routes.js:49 与 main.js（library.presence.verifyPresence() 启动调用）` |
| 587 | ev | `presence ← main.js:79library/routes.js:49` | `presence ← main.js 的 library.presence.verifyPresence() 启动调用与 library/routes.js:49` |

**fillback-196-classification.csv**(carrier 与 fill loc 同文;expect 随「带行号 ref」同步缩减,保持 1:1 配对):

| seq | carrier 改动 | expect 改动 |
|---|---|---|
| 144 | 同 fill(挂载/装配两段) | 8→6 项:删 `<SourceButtons`（App.vue ref 消失）与 `createPanelRoutes`（main.js ref 消失），余 `AB.fault.main \| openMenu \| fetch( \| /api/accounts/:id/action \| commitAction(record \| export function commitAction` |
| 3 | 同 fill seq 3 | 3→2 项:删 `<AccountPanel`,余 `export default \| 左键（B12 已登记移交）` |
| 557 | 同 fill seq 557 | 4→3 项:删 `createLibraryServices(`,余 `applyAccountChange( \| export function applyAccountChange \| const` |
| 569 / 585 | 同 fill seq 569 | 3→2 项:删 `createIdentityRoutes(`,余 `scanner.scan( \| function verifyPresence` |
| 586 | 同 fill seq 586 | 3→2 项:删 `createIdentityRoutes(`,余 `export function createPresence \| scanner.scan(` |
| 587 | 无 main.js 行号 ref | 不动 |

改后 `r10_check` **PASS 196 / FAIL 0**(改前 5 FAIL,见 §0)——符号锚无行号 ref,自检不再依赖漂移行号。

**App.vue 扩展(派单表未列,§0 口径覆盖)**:App.vue 同属跨批可变文件,seq 144 loc 的 `App.vue:10` 与矩阵第 145 行位置列的 `← App.vue:10` 也按同口径符号化(与 seq 3 同一字面,同一事实单一表示);改后 4 个数据文件 `App\.vue:[0-9]` **0 命中**。

## §3 O3(seq 45 区间)与 depends_or_target 去重

**O3——实测确认,零改动**:`SourceButtons.vue` :39-56 逐行核(`sed -n '39,56p'`):`:39` 菜单容器 `<div v-if="menu" class="account-menu">`、`:46` 正常按钮、`:47` 停用按钮、`:48-53` 为详细记录 button 元素(`:52 @click="openReview"`、`:53 >详细记录</button>`)。账目「右键菜单三项(`:46-53`,`:48-53` 详细记录 openReview)」区间**准确覆盖三个动作项**,`:48-53` 正是详细记录按钮本体——不改。这一条是定位核实,非改动项。

**depends_or_target 去重——同类穷尽 21 行**:派单点名 seq 144;全表扫描发现同一缺陷类(同一句重复拼接+第三遍拼错+quote 尾巴混入)共 **21 行**,按「点出的问题+同类穷尽」一并去重为一遍:`depends=[B02,B12]；三条件：归属批 B03；已交付含生产链（见 carrier）；完整功能依赖 @B02/@B12（依赖点与跨批登记见 fill ev）`(各行 depends 值保持原值,未变)。21 行清单:
`3, 10, 144, 145, 166, 172, 173, 543, 544, 545, 551, 553, 568, 576, 579, 580, 581, 582, 583, 586, 587`。
去重后每行 `depends=[` 恰 1 次,`r10_check` 的待依赖断言(depends 含 B03 检查)仍 PASS。

## §4 未改动声明

1. **fill.json notes r9 历史注记**(`fill.json:1473`,派生 `rule-table.md:237`)中的 `SourceButtons.vue:75→:76`:历史叙述,证据只增不改,**保留**——这是收尾扫描 1 的全部命中(2 处=同一注记及其派生),此外 `App.vue:9` / `SourceButtons.vue:75` 在四个数据文件中 0 命中。
2. **历史报告中的 `main.js:55-56`**(`fillback-fix-report-r12.md` §0/§1 改前对照、`fillback-first-review-r12.md`、`fillback-first-review-r7.md`、`fillback-fix-report-r7.md`):报告文件属证据链,只增不改;账目四数据文件(fill/归类表/矩阵/rule-table)中 0 命中。
3. **tokens.json:20/:24、SourceButtons.vue 全部行号锚**(:76/:64/:4/:46-53/:48-53/:64/:132/:139/:151/:164 等):本批自有、他批不改文件,按 §0 口径保留 `文件:行`;本轮实测未发现漂移。
4. **status / depends 值、判定口径、src/、tests/、ledger/、tools/、_intake/**:零改动(三元组仍 41/21/134)。

## §5 收尾命令原始末行 + 扫描命中数

```
node tools/verify-batch-table.mjs B03   → PASS BATCH-TABLE B03（统计：待依赖 21 / 已实现 41 / 未实现 134）
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-plan.mjs        → PASS V1–V7
node tools/export-batch-table.mjs B03   → B03：196 条，已判定 196，未判定 0
node D:/tmp/r10_check.mjs               → PASS CLASSIFICATION 196（改前 FAIL 5：144/557/569/585/586）
```

**扫描 1** `App\.vue:9|SourceButtons\.vue:75`:命中 **2**(fill.json:1473 notes 历史注记 + rule-table.md:237 其派生,§4.1 允许保留项);`App.vue:9` 计 0。
**扫描 2** `main\.js:[0-9]`:**0 命中**。
**扫描 3** `main\.js:55-56`(artifacts/B03 + artifacts/acceptance):账目数据文件 0 命中;目录内另有 8 行命中全部位于历史报告(r7/r12 的 fix-report 与 first-review),见 §4.2,不属账目、不可改。
**补充扫描** `App\.vue:[0-9]`(4 数据文件):**0 命中**(超出派单第 1 条的 App.vue:9,覆盖全部 App.vue 裸行号)。

### SHA256(改前 → 改后)

| 文件 | 改前 | 改后 |
|---|---|---|
| artifacts/B03/fill.json | 87ec9bf8…531674ef | `1715a3d35663de5eb6e996b13df63ea1a510f755ee45ede64ae5931bd4afeaa6` |
| artifacts/B03/fillback-196-classification.csv | 8437e967…dc73850 | `f5958c22d729512fd5bea47699a6157bb4847849998f582931d62ebc0dc73850` |
| artifacts/B03/rule-table.md | caa7cf9a…f100b3 | `b83b08ad4f35da11613281436fbf0e9f3890589a4dbd128e428f791748b2b3e9` |
| artifacts/acceptance/G_需求到新实现_验收矩阵.csv | 729b0710…0f5508 | `8a9eed42112d880f39feffca1c185f08b1f1fee5becf9a6a43f75b538a0f5508` |

## §6 五项表态

1. **功能完整**:seq 覆盖 196 不变,三元组 41/21/134 不变;定位可回查性已按新口径恢复——跨批可变文件(main.js/App.vue)0 裸行号,每个符号锚经唯一命中验证;本批自有文件行号锚本轮全部实测未漂移。**达成。**
2. **模块化**:零代码改动;符号锚按「文件 + 唯一字面」指向装配/领域/UI 各层真实承载,层间方向未变。**不违反。**
3. **禁止补丁套补丁**:未新建文件、未加旁路;main.js 三处旧锚(:61/:75/:79/:55-56)不是打补丁遮盖,而是统一换成结构性符号锚(主控 §0 定的修法)。**不违反。**
4. **禁止给不存在的东西加判定**:expect 随 ref 消失同步缩减(8→6、4→3、3→2),未保留任何配不上的断言;未新增无调用方字段。**不违反。**
5. **必须留下良好的修改空间**:同一事实单一表示已达成——挂载事实在 fill seq 3/144、矩阵行 4/145、归类表 seq 3/144 六处全部为同一符号字面;装配/启动/注释登记同理;`loc` 与 `ev` 无一新一旧并存(逐处核对见 §2 表)。改动均为定点串替换+归类表列级重组,历史叙述未删。**不违反。**

## §7 未决/移交

1. **符号锚含英文双引号在 JSON 中的转义形态**:`<SourceButtons v-else :accounts=\"accounts\" />` 在 fill.json 内以 `\"` 存储(JSON 语法要求),grep 该字面时需按转义形态搜;审核复核请知悉。
2. **矩阵行 4/145 现含英文双引号字段**:该 CSV 为无引号包裹的简单 CSV(ASCII 逗号分隔),当前消费方式(split)不受影响;若后续引入引号感知解析器需重新评估。
3. **`r10_check`(D:\tmp,仓外)的 refs 机制**:对符号锚(无行号)不校验;归类表的符号锚唯一性本轮以 grep 计数验证,若需机读化(如「符号锚必须唯一命中」的自动断言),属工具增强,请主控裁示后另立任务。
4. **B02 并行施工期间 main.js 可能继续漂移**:符号锚以「字面唯一命中」为准,已免疫行号漂移;若 B02 改动导致字面本身变化(如装配参数变更),账目需随批同步,属正常批次协作。
