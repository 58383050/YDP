# B04 · M3+M4 记账一审 r3（只读；对象＝seq324 补齐后的账目增量）

> 只读审核。唯一写入文件＝本报告。探针／快照／导出副本／实跑输出一律在 `D:/tmp/`：
> `r3review-candidate.cjs`、`r3review-diff.cjs`、`r3review-rest.cjs`、`r3review-export.mjs`、
> `r3review-rule-table-gen.md`、`r3review-dist.cjs`、`r3review-dist2.cjs`、
> `r3review-final-probes.cjs`、`r3review-supplement.cjs`、`r3review-anchors324.cjs`、
> `r3review-nodetest.txt`、`r3review-pw199.txt`、`r3review-pw-full.txt`。
> 未改 `fill.json`、`rule-table.md`、`src/`、`tests/`、任何旧报告；未 `git add/commit/stash/checkout`；
> 未派 agent。`node --test`、`npx playwright test`（单用例 :199＋全量）、四校验器、体积门、
> 三本账比对、324 锚点逐个打开、dist 产物核对、源码级反例探针均为本轮**亲自实跑**，不只引报告声明。

---

## §0 判据与阻断口径

**判据＝项目最高要求（AGENTS.md 原文，五项，缺一不可，逐字照抄）**：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**阻断口径（用户 2026-11-13 裁定，逐字照抄）**：**只有功能缺漏判阻断**：① 功能未落地 ② 实测判错 ③ 数字失真 ④ 崩溃/不可达 ⑤ 缺可运行证据。记账环节＝把无证据行判「已实现」、把有证据行判「未实现」、状态与事实相反、数字失真、`loc`/`ev` 指向不存在的位置。**描述层降观察项，不计数、不阻断、不要求重审。**

**本单适用**：只审 `rows["324"]` 补齐后的账目增量是否账实相符，不重审代码（代码增量已施工一审 r12 PASS/0、二审 r6 PASS/0）。判「已实现」以可运行证据为准；`loc`/`ev` 判据沿用一审 r2 §2 必判 3 口径（`FILE_MISSING=0 / OVER_EOF=0`、逐个打开）。描述层（措辞、锚点语义漂移、台账描述与实现表述不一致、计时/worker 差异、旧报告未勘误）一律降观察项。

---

## §1 候选核对（自测 sha／体积）

| 对象 | 本轮自测 | 派单 §1／r3 报告声明 | 结论 |
|---|---|---|---|
| `artifacts/B04/fill.json` | `328365 B` / `sha256 0c55ff841c0269da…cbbd63` | `328365 B / 0c55ff84…` | ✓ |
| `artifacts/B04/rule-table.md` | `879713 B` / `sha256 a9c13885ab6648b4…3e823f` | `879713 B / a9c13885…` | ✓ |
| `artifacts/B04/m3m4-fillback-r3.md` | `20091 B` / `9158e110…`，末行 `M3M4 FILLBACK R3 DONE 324=容器查询+e2e 142=99/3/40` | r3 报告末行一致 | ✓ |
| 改前基线 `D:/tmp/fill-before-r3.json` | `326884 B` / `b6a77dac1f72…` | r3 §4 自称 `326884 B`；与一审/二审 r2 共同候选（`326884 B / b6a77dac…`）一致 | ✓ 基线真实、非事后拼凑 |

`fill.json` 结构 `TOP_KEYS=["batch","rows","notes"]`，`rows` 为对象 315 键。`rows["324"]` 字段：`id=G-CAND-338`、`status=已实现`、`loc/plan/ev`（本轮全文见 `r3review-candidate.cjs` 输出）。

**未改仓库文件的旁证**：`git status --short -- src tests`=66 行、`-uall`=100 行，与 r3 报告 §5(6) 一致；`srfixhash3.cjs`=`648624/83/0` 与 r3 新基线一致。本轮只读，未写 `fill.json`/`rule-table.md`/`src`/`tests`/旧报告。

---

## §2 必判 1—7（逐条给证据）

### 必判 1 · 324 现状是否账实相符（核心）

**(a) `TaskRoundSummary.vue` 容器查询改法，自己开文件核行号与语义**：

- `.trs`（:72—78）：新增 `:76` 注释「以本组件可用宽度（＝右侧可用区域）为查询容器，不取视口宽度」＋`:77` `container-type: inline-size;`。`.trs` 是 `.trs__kpis`（:80）的**祖先**，符合容器查询约束，查询对象是组件可用宽度而非视口。
- `:126` `@container (max-width: 640px) {` → `:127—129` `.trs__kpis { flex-direction: column }`、`:130—133` `.trs__kpi + .trs__kpi { border-left: 0; border-top: 1px solid var(--dash-border) }`、`:134` `}`。
- 全组件 `container-type` 出现 **1** 次、`@container` **1** 次、`@media` **0** 次（`r3review-supplement.cjs`）→ **无残留视口查询、无双表示**。`flex-direction:column` 出现 4 次是 4 个不同选择器各自的固有声明（`.trs`/`.trs__kpi`/`.trs__rows`/`@container .trs__kpis`），不是同一事实多处重复表示（第 5 项）。
- **dist 产物已重编**：`index-Z7LLTXeq.css` mtime `12:03:28Z` 晚于源码 `12:03:00Z`；产物含 `.trs[data-v-e7e68369]{…container-type:inline-size}`、`@container (max-width: 640px){.trs__kpis[data-v-e7e68369]{flex-direction:column}.trs__kpi+.trs__kpi[data-v-e7e68369]{border-left:0;border-top:1px solid…}}`；`TRS_CONTAINER_COLUMN_RULE=true`、`TRS_BORDER_SWAP_IN_CONTAINER=true`、`TRS_MEDIA_COLUMN_RULE=false`（`r3review-dist2.cjs`）。`playwright.config.js:16—21` webServer=`node src/server/main.js`、`main.js:333` `staticRoot`，e2e 服务的是 `dist/web` 真实产物。
- 全局残留的 **1 个** `@media (max-width: 640px)` 是 `.tlr__cards[data-v-fc07d2c7]`（TaskLastRound 来源卡），与三卡 `.trs__kpis[data-v-e7e68369]` 不同 scoped 域——恰好印证「只限三卡、不影响来源卡/其他响应式」义务，不是三卡视口查询残留。

**(b) 新 e2e `task-scroll.spec.js:199`，自己开文件核断言**：

用例名（与实际 spec 第 199 行逐字一致，`EV_CONTAINS_FULL_NAME=true`）：`324 右侧可用区域变窄（宽视口拖窄右栏）触发三 KPI 纵排：逐张占满一行、顺序不变、分隔改上边框；宽屏默认比例仍横排`。

| 段 | 行 | 断言（逐行核） |
|---|---|---|
| 触发条件 | `:200—204` | 视口全程 `1280×900`（宽屏），点开 `task-group-head-lastRound`，`task-kpi` count=3 |
| 反例（非无条件纵排） | `:211—218` | 三卡同 `y`（差<2）、`x` 递增；`border-left-width=1px`、`border-top-width=0px` |
| 真实 UI 拖拽 | `:220—228` | `page.mouse.move/down/move(steps:8)/up` 拖 `task-split-handle` 至右缘，断言 `task-page` `data-ratio='0.8000'`（`clampRatio` 钳到 0.8），不绕过 UI 注入样式 |
| 纵排几何 | `:230—237` | 每卡 `width≈容器宽`（差<4）、`x` 相同（差<2）、`y` 递增（≥前卡 y+height-1） |
| 顺序①②③ | `:238—244` | `[data-kpi]` 顺序 `['newPages','completeWorks','partialWorks']`；文案①新收录图片页②完整收录作品③部分收录作品；`kpis.nth(1)` 含「未知/待核实」 |
| 分隔切换 | `:245—248` | 第 2、3 卡 `border-left-width=0px`、`border-top-width=1px` |

**自己实跑该用例**（`D:/tmp/r3review-pw199.txt`）：

```
$ npx playwright test tests/e2e/dashboard/task-scroll.spec.js:199 --workers=1 --reporter=line
Running 1 test using 1 worker
[1/1] [chromium] › tests\e2e\dashboard\task-scroll.spec.js:199:1 › 324 右侧可用区域变窄…仍横排
  1 passed (2.9s)
PW199_EXIT=0
```

全量(`D:/tmp/r3review-pw-full.txt`)中 `ok [125/154] … task-scroll.spec.js:199:1 …` 亦通过（见必判 6）。

**(c) `rows["324"]` 的 `loc`/`ev` 指向真实行与真实用例**：`r3review-anchors324.cjs` 抽出 `loc`+`ev`+`plan` 全部 16 个 `文件:行` 锚点，逐个解析打开；7 个带全路径直接命中，9 个短名（`TasksPage.vue:32` 等）解析到 `src/web/dashboard/`、`tests/e2e/dashboard/`、`tests/unit/web/` 后全部命中，**`over_eof=0`，无 `FILE_MISSING`（短名解析后）**。关键锚点原文：

| 锚点 | 打开原文 |
|---|---|
| `TaskRoundSummary.vue:76` | `/* 324：以本组件可用宽度…不取视口宽度。 */` |
| `task-state.js:169` | `export function kpiDisplay(kpis, labels) {` |
| `labels.js:238` | `export const KPI_LABELS = Object.freeze({` |
| `task-state.test.js:142` | `test('321—325/336—339/432 整轮三固定 KPI：缺可信数保留卡位显示未知/待核实，不填 0', …` |
| `task-scroll.spec.js:185` | `test('432 窄栏三 KPI 纵排：每卡独占一行、顺序固定', …` |
| `task-scroll.spec.js:199` | `test('324 右侧可用区域变窄（宽视口拖窄右栏）触发三 KPI 纵排…', …` |
| `task-last-round.spec.js:17` | `test('313/315/316/317/321/322/325/432 最近一轮与整轮汇总…', …` |
| `G_CURRENT_EFFECTIVE_CLEAN.json:2514` | `{`（index=324 对象起始行） |

`status=已实现` 现在有据：容器查询有 `文件:行`（`TaskRoundSummary.vue:76—77`、`:124—134`）＋具名用例（`task-scroll.spec.js:199`）＋`命令 + 实际输出`（`1 passed (2.9s)`／全量绿）＋dist 产物一致性。**二审 r2 `R2-E01`（324 只按视口查询、不能判已实现）已关闭**：触发对象从 viewport 改为组件可用宽度，且 e2e 在宽视口 1280 拖窄右栏（`data-ratio=0.8000`）真断言纵排，不只是 600px 窄视口分支。

**(d) 源码级反例探针复跑**：`node D:/tmp/r3-source-probe.cjs` → `OLD_MEDIA_GONE=true CONTAINER_QUERY_PRESENT=true CONTAINER_TYPE_ON_ANCESTOR=true BUILT_CSS_CONSISTENT=true NEW_E2E_PRESENT=true COMMENT_ALIGNED=true / SOURCE_PROBE_RESULT=PASS`（`OLD_MEDIA_GONE=true` 断言旧 `@media` 已从源码消失，与本轮 (a) 自数 `@media`=0 互证）。

**判定：必判 1 成立。**

### 必判 2 · 反向检查：324 是否仍有义务段未覆盖

按一审 r2 §2 必判 1(B) 自切的 324 义务段，逐段核本次补齐是否留缺口：

| 义务段 | 证据 | 是否覆盖 |
|---|---|---|
| 可用区域变窄逐张纵排、顺序①②③不变 | 容器查询 `:126—134`；e2e `:199`（`:230—237` 几何、`:238—240` order） | ✓ |
| 不锁未经核查的像素断点／以真实可用宽度为准 | 原件此句为规则作用域限定；实现以 `.trs` `container-type` + `@container` 按右侧可用宽度适配，沿用既有 `640px` 阈值、未新引入断点；e2e 在 1280 拖窄右栏与窄视口 600px（`task-scroll.spec.js:185`）两种真实可用宽度验证 | ✓ |
| 单位 | `task-state.js:169` kpiDisplay 输出 `unit`；`TaskRoundSummary.vue:16` `<small v-if="k.showUnit"> {{ k.unit }}</small>`；`task-state.test.js:151/154/158` 断言页/个/个 | ✓ |
| 未知/待核实不填 0、真实 0 才显示 0 | `task-state.js:174 `kpi.value == null ? '未知/待核实' : String(...)`；`task-state.test.js:159`（不以 0 代未知）、`:161`（`value:0`→`'0'`）；e2e `:199` `:243` `kpis.nth(1)` 含「未知/待核实」 | ✓ |
| 只限本三卡、不改来源卡/任务页窄屏 | `@container` 规则选择器仅 `.trs__kpis`（:127）/`.trs__kpi + .trs__kpi`（:130）；`.trs__rows`（:20—31）恒平铺不参与；来源卡 `.tlr__cards` 仍是独立 `@media`（dist 残留那个 media 即它）；e2e `:211—218` 宽屏默认横排反例 | ✓ |
| 分隔随纵排切换为横线 | `:130—133`；e2e `:245—248` | ✓ |
| 不删卡/截断 | `kpiDisplay` 对 `null` 保留卡位；e2e `:204` count=3、`:203` 三卡全在 | ✓ |

**未发现任何义务段无实现或无证据**。324 `plan` 末句「判已实现」，`缺口/缺段/待补/补齐` 措辞 count 全 0（`r3review-supplement.cjs`）——r3 §4 声称的「清除缺口措辞」属实。**判定：必判 2 成立。**

### 必判 3 · 改动边界（自建 JSON 级 diff，权威）

`node D:/tmp/r3review-diff.cjs`（`D:/tmp/fill-before-r3.json` 326884 B / `b6a77dac…` vs 当前 328365 B / `0c55ff84…`）：

```
ROWS_BEFORE 315 ROWS_AFTER 315 KEY_SET_IDENTICAL true
CHANGED_KEYS [324]   CHANGED_N 1   FIELD_TALLY {"loc":1,"plan":1,"ev":1}
324 field_changes=[loc,plan,ev]  status: 已实现 -> 已实现
  loc 517->751 chars  plan 293->611 chars  ev 629->980 chars
ID_CHANGED_ANYWHERE 0   OUTSIDE_CHANGED [] COUNT 0
TOP batch SAME true   TOP notes SAME true
FRONT 10 ROWS: 250/301/302/303/318/1015/1016/1018/1108 IDENTICAL true；仅 324 IDENTICAL false
FULL STATUS DIST {已实现:106, 未实现:205, 待依赖:4}
DEPENDS SHAPE array 55 / missing 260 / other 0
```

- **只变 324 一行**：成立。`outside_changed=0`、315 行与键集合不变、`id` 零改动、`batch`/`notes` 顶层未动。
- **前 10 行 r2 结论未被破坏**：成立，9 行逐字节相同，仅 324 变。派单说「除 324 的 loc/ev 外应逐字节相同」，实测 324 变 `loc/plan/ev` 三字段（r3 §4 亦记 plan 293→611）——`plan` 同步补 324 新用例验法属同一行内的合理记录更新，非范围外改动，不影响其余 9 行结论（描述层措辞，不阻断）。
- 字符数增量与 r3 §4 声明一致（`loc 517→751`、`plan 293→611`、`ev 629→980`）。

**判定：必判 3 成立。**

### 必判 4 · 行号漂移检查（按派单字面范围 ＋ 主动扩扫全表）

**派单字面判据**：「扫全表是否还有别的行引用 `TaskRoundSummary.vue:12x` 及以上行号而失效，有则属 `loc` 失效 → 阻断」。

`r3review-final-probes.cjs` 抽全表所有 `TaskRoundSummary.vue:N` 前缀锚点：

```
PREFIXED_ANCHORS_PER_ROW {"318":[6],"321":[6],"322":[11],"324":[47,76],"325":[25],"432":[78]}
NON324_ROWS_WITH_>=120_PREFIXED (必判4 字面范围) []      ← 无任何别的行引用 :12x 及以上
MAX_PREFIXED_ANCHOR_NON324 78
```

**`:12x 及以上` 范围内无别的行引用 → 派单必判 4 字面成立**。324 自身唯一的 `:124—134` 是本次新写、逐个打开全部真实（`r3review-final-probes.cjs` C 段）：`:124—125` 注释、`:126` `@container`、`:127`/`:129` `.trs__kpis` 开合、`:130`/`:133` 分隔规则开合、`:134` `}`。

**但本轮主动把扫描扩到「不限 12x、全表、逐个打开 loc 全文」，发现一个派单范围外的低位语义漂移，如实登记（不隐瞒）**：

- `rows["432"]`（`status=已实现`，`G-CAND-453`）的 `loc` 写 `TaskRoundSummary.vue:78 .trs__kpis（连续边框）／:92—93 .trs__kpi + .trs__kpi { border-left: 1px solid … }`。
- 改前交叉印证：`m4-report.md:155` 写「432 … `TaskRoundSummary.vue:78` `.trs__kpis`（连续边框）／`:92—93` …」；`fill-before-r3.json` 的 432 行 loc 与当前**逐字节相同**（`432_IDENTICAL=true`）——即 r2 时这两个锚点是对的，r3 未动 432 行。
- r3 在 `.trs` 块 `:76—77` **插入 2 行**（注释＋`container-type`），令其后所有行号 +2。当前文件（`r3review-final-probes.cjs` C 段）：
  ```
  :78 "}"                                   ← 432 loc 声称的 .trs__kpis，实际是 .trs 闭合
  :80 ".trs__kpis {"                        ← .trs__kpis 连续边框现位于 :80
  :92 "  padding: var(--dash-gap);"  :93 "}"  ← 432 loc 声称的 border-left，实际是 padding/闭合
  :94 ".trs__kpi + .trs__kpi {"  :95 "  border-left: 1px solid …"  ← 分隔规则现位于 :94—95
  ```
- 即 432 的 `:78`/`:92—93` 现在指向**存在的行号但语义滞后**（该文件 136 行，`:78`/`:92`/`:93` 均 `OVER_EOF=0`，文件/用例均存在），`.trs__kpis` 连续边框与 `border-left` 竖线分隔**功能真实仍在**（:80—85、:94—96），e2e `task-last-round.spec.js:17`（`:41—44` 三 KPI 连续布局）与单测 `task-state.test.js:142` 均实跑通过。

**定性（为什么按 §0.1 判「不阻断，描述层观察项」）**：
1. 派单必判 4 的阻断触发器明确限定为「`TaskRoundSummary.vue:12x` 及以上行号而失效」；432 引用 `:78`/`:92—93`（<120），不在该范围，且范围内实扫为空。
2. §0.1 阻断口径：只有「`loc`/`ev` 指向**不存在的位置**」等五类功能缺漏才阻断。此处行号存在（无 `OVER_EOF`、无 `FILE_MISSING`）、功能真实落地、`status=已实现` 与事实相符、`ev` 证据用例齐全且通过、统计数字不失真——**不命中任何一类功能缺漏**。
3. 该情形恰是 §0.1 与一审 r2 §0 明确列举的描述层「**台账描述与实现表述不一致**」：锚点数字滞后、实现仍在，属记录层，降观察项，**不计数、不阻断、不要求重审**。
4. 432 行 r2→r3 逐字节未变（`432_IDENTICAL=true`），与本单「仅 `rows["324"]`、其余 314 行逐字节未变」的授权边界一致——本单没有、也不应越界去改 432。

据此，本项列入 §3 新发现（标不阻断）与 §4 观察项，建议由主控在后续批次/终局勾选前统一刷新 432 的 loc 行号（非本单整改项、不触发重审）。**判定：必判 4 按派单字面范围成立；范围外发现一项，不阻断。**

### 必判 5 · 三本账

- **`fill.json` ↔ `rule-table.md`**：把唯一授权导出器复制成 `D:/tmp/r3review-export.mjs`，仅把写盘目标改到 `D:/tmp/r3review-rule-table-gen.md`（**未改仓库文件**），`node D:/tmp/r3review-export.mjs B04` → `B04：315 条，已判定 315，未判定 0`；`GEN_BYTES 879713 REPO_BYTES 879713 BYTE_IDENTICAL true`。
- **`verify-batch-table.mjs B04`**（本轮实跑）：`PASS T1…T7`；`统计：已实现 106 / 未实现 205 / 待依赖 4`；末行 `PASS BATCH-TABLE B04` —— 与派单 **106 / 205 / 4** 一致。
- **142 行口径**（不用 r3 自述，自己重建，`r3review-rest.cjs`）：从 `m3-report.md:4` spec（`134、212—243、245—247、251、252、254、255、258、263、268—271、273—277、434、1092、1100、1102、1108`）展开得 M3=56，从 `m4-report.md` §2 表首列得 M4=86，`交集=[] / 并集=142`；分布 `{已实现:99, 未实现:40, 待依赖:3}` —— 与派单 **99 / 40 / 3** 一致（r3 末行 `142=99/3/40` 为「已实现/待依赖/未实现」顺序，数字集合相同，非失真）。
- **CSV 占位**（`r3review-final-probes.cjs` A 段）：`G-CAND-338`（seq324）、`G-CAND-453`（seq432）两行仍是 `待新E1设计 / 未执行 / 未设计/未实现/未验收` 占位。按最高要求 1 第二段，536 G 行＋19 后发行的逐行终态在 B00—B12 全部施工完成后一次性执行，此处不预填即不冲突；r3 不改 CSV，属正确。

**判定：必判 5 成立。**

### 必判 6 · gate 自己实跑

| # | 命令 | 本轮实际输出 | 派单期望 |
|---|---|---|---|
| 1 | `TEMP=D:/tmp TMP=D:/tmp node --test` | `ℹ tests 836 / ℹ pass 835 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 1`，`NODE_TEST_EXIT=0`（`D:/tmp/r3review-nodetest.txt`） | 0 fail ✓ |
| 2 | `npx playwright test --workers=1 --retries=1`（全量） | `153 passed (2.5m)` + `1 flaky`（`task-scroll.spec.js:132`「274/E09 恢复一次性结束」重试后通过），`PWFULL_EXIT=0`，`ok [125/154] … task-scroll.spec.js:199:1` 通过；`grep "failed ("` 无命中（**0 failed**）（`D:/tmp/r3review-pw-full.txt`） | 全绿、记 passed 数 ✓ |
| 2b | `npx playwright test tests/e2e/dashboard/task-scroll.spec.js:199 --workers=1` | `1 passed (2.9s)`，`PW199_EXIT=0` | 自己跑该用例 ✓ |
| 2c | `npx playwright test tests/e2e/dashboard/task-scroll.spec.js:132 --workers=1` | `1 passed (3.9s)`（flaky 用例单独重跑绿，证明为环境/时序抖动非断言失败） | — |
| 3 | PowerShell `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | `SIZE_GT_20000_COUNT=0` | count=0 ✓ |
| 4 | 四条校验器末行 | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B04`（106/205/4）/ `PASS ZERO-READER keys=801` | 末行 PASS ✓ |
| 5 | `node D:/tmp/srfixhash3.cjs` | `TOTAL_BYTES=648624 FILES=83 MISSING=0`（与 r3 §5(5) 新基线一致） | 记新基线 ✓ |
| 6 | `git status --short -- src tests \| wc -l` | `66`；`-uall` `100`；两件改动文件 `?? src/web/dashboard/TaskRoundSummary.vue`、`?? tests/e2e/dashboard/task-scroll.spec.js` 在位 | 记行数 ✓ |

**如实记录与 r3 报告的口径差异（不阻断）**：r3 §5(2) 记全量 `154 passed (2.3m)`；本轮 `--workers=1 --retries=1` 得 `153 passed + 1 flaky`（154 个 spec 全部最终绿、0 failed、EXIT=0）。差异来自 `--retries=1` 把 `:132` 一次偶发抖动记为 flaky（重试通过），r3 报告 §5(2) 亦自记同类 IME/恢复用例偶发抖动；单独重跑 `:132` → `1 passed (3.9s)`。属环境层计时/重试，非断言失败、非功能缺漏，按 §0.1 降观察项。

### 必判 7 · 五项逐条表态

| 项 | 结论 | 理由＋证据 |
|---|---|---|
| **1 功能完整** | **成立** | 324 的「右侧可用区域变窄则三 KPI 逐张纵排」由 `@container` 真落地（`TaskRoundSummary.vue:76—77`、`:124—134`），有 `文件:行`＋具名用例 `task-scroll.spec.js:199`＋`命令 + 实际输出`（`1 passed (2.9s)`、全量绿）＋dist 产物一致性；反向义务段（单位／未知不填 0／只限三卡／顺序／分隔）逐段全覆盖（必判 2）。R2-E01 关闭。`rows["324"]` 的 16 个锚点逐个打开真实、`status=已实现` 有据、不是把无证据行判已实现。数字 `106/205/4`、`99/40/3`、315 行、只变 1 行均自测无失真。G 行终态随第二段统一执行，本单不预填、不冒充收口。 |
| **2 模块化** | **成立（本单范围）** | 本单零产品代码改动（记账增量），领域权威 `task-state.js:169 kpiDisplay` 可脱离 UI 由 `task-state.test.js:142` 独立运行；`>20000 B` count=0；`node --test` 835 pass/0 fail；改动落在组件既有 scoped 样式块与既有 spec 内，未加跨层依赖。`fill.json`/`rule-table.md` 为 `.json`/`.md`，不在 pre-commit 20 KB 硬拒扩展名集合内。 |
| **3 禁止补丁套补丁** | **成立** | 响应式纵排只有一个权威实现（`.trs` 容器＋`@container` 一处），组件内 `@media`=0、`@container`=1、`container-type`=1，旧视口查询被**替换**而非并存；dist `TRS_MEDIA_COLUMN_RULE=false`。账目是对同一权威 `fill.json` 单行字段的订正，无补丁文件／覆写链／旁路／后置迁移；`rule-table.md` 仅由唯一授权 `export-batch-table.mjs B04` 确定性重生成（导出到 D:/tmp 副本 `BYTE_IDENTICAL: YES`、仓库文件未动）。 |
| **4 禁止给不存在的东西加判定** | **成立** | 未新增公开面／JS 状态／ref／事件／computed／watch／校验分支／不可达分支；未写 `ResizeObserver` 回退（容器查询在 Chrome 157／Playwright 1.64.1 实测可用）；未留第二处 `@media` 做双保险。`verify-readers.mjs` `PASS ZERO-READER keys=801` 印证无零读者新增面。r3 §4 清除的「缺口/缺段/待补/补齐」措辞 count 全 0。 |
| **5 必须留下良好的修改空间** | **成立** | 改动集中 `rows["324"]` 的 `loc/plan/ev` 三字段，其余 314 行逐字节未变（`outside_changed=0`）、`id` 0 改动、`batch`/`notes` 顶层未动；`fill.json` 仍是 `rule-table.md` 单一来源（导出逐字节一致）。「可用宽度变窄则纵排」这一事实在 CSS 中只有 `@container` 一处表示、在账目中只有 `rows["324"]` 一处表示，阈值沿用既有 `640px`、未扩散新刻度。 |

---

## §3 新发现（标「阻断／不阻断」）

- **新发现 1（不阻断，描述层／观察项）**：`rows["432"]` 的 `loc` 锚点 `TaskRoundSummary.vue:78`（声称 `.trs__kpis` 连续边框）／`:92—93`（声称 `.trs__kpi + .trs__kpi { border-left }`）因 r3 在 `.trs` 块 `:76—77` 插入 2 行而**语义滞后**：现 `:78`=`}`、`.trs__kpis` 在 `:80`、`border-left` 在 `:95`（`:92`/`:93` 为 `padding`/`}`）。改前交叉印证：`m4-report.md:155` 与 `fill-before-r3.json` 的 432 行均写 `:78`/`:92—93`，且 432 行 r2→r3 逐字节未变。按 §0.1：行号存在（无 `OVER_EOF`/`FILE_MISSING`）、功能真实仍在（:80—85、:94—96，e2e `task-last-round.spec.js:17`＋单测 `task-state.test.js:142` 通过）、`status=已实现` 与事实相符、数字不失真 → 属「台账描述与实现表述不一致」的描述层，不命中任何一类功能缺漏，**不阻断、不计数、不要求重审**。且不在派单必判 4「`:12x` 及以上」字面范围内（实扫 `[]`）。建议主控在后续批次/终局勾选前统一刷新 432 的 loc 行号（非本单授权范围，本单只读未改）。
- **新发现 2（不阻断，描述层）**：`rows["324"]` 的 `plan` 字段本次也变更（293→611 字符，补 `:199` 用例验法），派单必判 3 措辞为「除 324 的 loc/ev 外应逐字节相同」。属同一行内的记录更新，其余 9 行逐字节相同、边界仍干净；措辞简化，不改变「只变 324 一行」结论。
- **新发现 3（不阻断，环境层）**：全量 playwright 本轮 `153 passed + 1 flaky`（`:132` 重试通过、单独重跑 `1 passed (3.9s)`），r3 报告记 `154 passed`。差异来自 `--retries=1` 与偶发时序抖动，0 failed、EXIT=0、`:199` 通过；非断言失败、非功能缺漏。
- **新发现 4（不阻断，描述层／反证义务）**：dist 全局残留 1 个 `@media (max-width:640px)` 属来源卡 `.tlr__cards[data-v-fc07d2c7]` 的独立响应式，非三卡 `.trs__kpis` 视口查询残留；与三卡不同 scoped 域，恰好印证「只限三卡、不改来源卡/其他响应式」义务，不是缺陷。
- **新发现 5（不阻断，描述层）**：`r3review-anchors324.cjs` 首轮抽到 9 个短名锚点（`TasksPage.vue:32` 等 `FILE_MISSING`），系生产链描述里的文件名简写；解析到 `src/web/dashboard/`、`tests/e2e/dashboard/`、`tests/unit/web/` 后全部命中真实行（本轮已逐个打开），非「指向不存在的位置」。

**阻断项：0 条。** 未发现「把无可运行证据的行判已实现」「把有证据的行判未实现」「状态与代码/测试事实相反」「数字与实际行数不符」「`loc`/`ev` 指向不存在的文件/行/用例」中任一情形。

---

## §4 未验证项／观察项分列

**未验证项（均不影响本单判定）**

- 代码增量本身未重审（派单明确「本单只审记账增量，不重审代码」）；施工一审 r12 PASS/0、二审 r6 PASS/0 只作为候选一致性背景，不引为功能证据。但本轮独立核了 `TaskRoundSummary.vue` 全文、dist 产物、e2e `:199` 断言与实跑，足以支撑账目判定。
- r3 的浏览器级反例探针（`D:/tmp/r3-container-probe.mjs`、`r3-old-css-red.mjs`）本轮未重跑（仅复跑源码级 `r3-source-probe.cjs` → PASS）；`D:/tmp/r3-pw-full.txt`、`r3-nodetest.txt` 等 r3 既有证据文件核存在、未重新执行。本单以自己实跑 `:199`＋全量＋`node --test` 为可运行证据。
- 默认 7 workers 的 `npx playwright test` 未重演（r3 报告自记该跑法在本机 OOM/并发争用）；本轮用 `--workers=1 --retries=1` 取得权威全绿。
- CSV 逐行终态判定（最高要求 1 第二段）不属本单范围，未判。
- `node --test` 的 1 个 skipped 用例未展开核查（全量 0 fail 已成立，派单只要求 0 fail）。

**观察项（§0.1 描述层，不计数、不阻断、不要求重审）**

- O1：`rows["432"]` 的 `loc` 锚点 `:78`/`:92—93` 语义滞后（详见 §3 新发现 1）；实现真实仍在，属记录层，建议后续统一刷新。
- O2：全量 playwright 1 flaky（`:132`）与 r3 报告 154 passed 的口径差异（§3 新发现 3）。
- O3：`rows["324"]` 的 `plan` 亦变更、派单「loc/ev」措辞简化（§3 新发现 2）。
- O4：dist 残留 `@media 640` 属来源卡独立响应式（§3 新发现 4），非三卡缺陷。
- O5：生产链锚点短名写法（§3 新发现 5），与 r2 一审「双锚：对象起始行＋短名」既有口径一致。
- O6：r3 报告 §5(6) 已记 `git status --short` 对未跟踪目录按目录汇总（编辑目录内文件不增短状态行数），本轮 66/100 与其一致，非「没改到」。

---

## §5 结论

必判 1—7 全部成立：`rows["324"]` 的容器查询补齐账实相符（组件 `:76—77`＋`:126—134` 真落地、dist 产物一致、e2e `:199` 自己实跑 `1 passed (2.9s)`、16 个锚点逐个打开真实、`status=已实现` 有据），R2-E01 关闭；反向义务段（单位／未知不填 0／只限三卡／顺序／分隔）逐段无缺口；改动边界干净（只变 324 一行、`loc/plan/ev` 三字段、其余 314 行逐字节未变、`id` 0 改动、前 10 行 9 行逐字节相同）；行号漂移按派单字面范围（`:12x 及以上`）实扫无失效行，范围外发现一项 432 低位锚点语义滞后按 §0.1 降观察项；三本账一致（导出逐字节一致、`106/205/4`、142 口径 `99/40/3`、CSV 占位延后）；gate 全绿（`node --test` 835/0、playwright `1 passed (2.9s)`＋全量 153 passed+1 flaky/0 failed、size count=0、四校验器末行 PASS、`648624/83/0`、`git status src tests`=66）；五项最高要求逐条成立。**阻断项 0 条。**

FINAL: PASS/0
