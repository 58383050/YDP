# B03 M4 回填整改 r1 第四轮一审（r4）

判据 = 项目最高要求五项（派单原文照抄）：功能完整／模块化／禁止补丁套补丁／禁止给不存在的东西加判定、校验／必须留下良好的修改空间。本审核只读仓库，仅新建本报告一个文件。

## §0 哈希复算与候选一致性

`sha256sum` + `wc -c` 实算，5 项全部与送审值一致，候选无漂移：

| 文件 | 实算 SHA256（前 16） | 实算字节 | 送审值 | 判定 |
|---|---|---:|---|---|
| `artifacts/B03/fill.json` | `f79a8cce2370bebd` | 289009 | 一致 | ✓ |
| `artifacts/B03/fillback-196-classification.csv` | `da78385daeafe547` | 97161 | 一致 | ✓ |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `dd2417c160ac9356` | 242178 | 一致 | ✓ |
| `artifacts/B03/rule-table.md` | `e05902eed048281a` | 458596 | 一致 | ✓ |
| `artifacts/B03/m04-fillback-fix-report-r1.md` | `ab6b36194b9b45a2` | 15758 | 一致 | ✓ |

`git status --porcelain` 与 B03/B02 相关的说明：

- 已修改（M）：`artifacts/B03/fill.json`、`artifacts/B03/rule-table.md`（本轮整改对象本身）、`artifacts/B02/fill.json`、`artifacts/B02/rule-table.md`（B02 既有账目，非本轮范围）、`AGENTS.md`、`ledger/*`、`src/**`、`tests/**`、`tools/*`——后五类属更早的 M4 施工链（m04-code 系列两审的已审核对象），本轮 r1 自述「零 src/tests/ledger 改动」与之不矛盾。
- 未跟踪（??）中本轮新增：`artifacts/B03/m04-fillback-fix-report-r1.md`（送审候选）、`artifacts/B03/_r4_*`（本轮工作脚本与输出，位于证据区，见 O-4）。**未发现本轮越界改动**：候选哈希与派单一致即证明整改产物恰为四个载体＋报告。

## §1 三条改判逐条复核（B-1 处置是否成立）

### 1.1 事实表（src/ 含 .vue、排除 tests/，实跑）

| 符号 | 实跑命令 | 命中 | 生产消费方 | 判定 |
|---|---|---|---|---|
| `listAttributionsByMainArtist` | `grep -rn … src/` | 1 | 0（仅 repository.js:72 定义；verify-readers TEST_ONLY 亦示 src=0） | 读面无生产消费链 ✓ |
| `listParticipantWorks` | 同上 | 2 | 0 条视图消费链（repository.js:89 定义＋ownership.js:129 调用，而调用者 societyWorksForArtist 自身 src 内 0 生产调用） | 同上 ✓ |
| `effectiveOwnership` | 同上 | 1 | 0（仅 ownership.js:72 定义；TEST_ONLY 示 effectiveOwnership.* src=0） | 继承读面无运行期消费 ✓ |
| `resolveArchiveTarget`/`societyWorksForArtist`（479 对照） | 同上 | 4 | 0（112/:124 注释/:128 定义） | 479 维持未实现 ✓ |

### 1.2 判法（判定分支 D＋待依赖三条件）

`ledger/BATCH_PLAN.md` §6.1（:208–:217）：乙型正向义务须本批生产调用链；「待依赖」须同时满足 (a) 本批已交付部分有 `文件:行` 证据、(b) 本批已有可运行交付、(c) **他批**明确承接运行期。承载方为本批自身（后继里程碑）时 (c) 不成立 → `待依赖` 非法，只能 `未实现`。

- **473**：plan 卷 3 第 12 行归属列＝`B04；B03`，且明注「479（视图显示唯一验收点）」——作品视图显示的唯一验收点 seq 479 是本批自身行；第 17 行（seq 479 行）归属列＝`B04；B06；B03/M5`，M5 接＝画师作品视图渲染（`m04-plan-report-r5.md:38/:39`：「M5 接＝画师作品视图渲染……渲染验收随 M5 完成后该行才勾满（B03 批内）」）。承载方＝本批 → `未实现` 为唯一合法结论 ✓。B04 部分（seq 208）已按跨批引用三列登记维持 ✓。
- **484**：缺口＝第 3 段乙型继承读面（effectiveOwnership 0 消费）；该规格为本批自有 `[选择] S4`，无任何他批承接登记 → `未实现` ✓。甲类第 2 段缺席可证的判法与分支 D 一致 ✓。
- **486**：缺口＝首段乙型前台消费。`m04-plan.3e99fd4f.3.md:17` 归属列确含 `B03/M5`（事实核验通过），主控裁定承载方＝本批 M5 → `待依赖` 非法、`未实现` 合法 ✓。plan 第 18 行该 seq 归属记 `B05（判定面本批取证）`，与本判的表述张力见 O-2；本轮依派单载明的主控裁定为准。
- **证据保留**：三行 loc 均保留完整局部链路（473 装配→routes:30/:43→review:185→ownership:11→upsert；484 routes:43→review:267-283→writeBinding:279；486 review:249-261→008:8），缺口与未交付义务如实写明——**未删证据** ✓。三行 `plan` 与整改前义务表述一致（473 四验点、484 四验点、486 四验点均在，无缩小原文义务）✓。
- **横向一致**：seq 479（G-CAND-500）维持 `未实现` ✓；待依赖行 G-CAND-495（seq 474，depends=[B04]）、G-CAND-499（seq 478，depends=[B08]）、G-CAND-520（seq 499，depends=[B08]）依赖均为他批、与三条 `未实现` 口径一致——**无同型两判** ✓。

**§1 结论：B-1 处置成立。**

## §2 486 专项裁决：转述式删除留痕——**允许**

理由：

1. 账目的**操作面判定**已完全按原件处理：分段判定明写「首段即原文要求的前台不展示义务……本批未交付」，判定分支 D 落点判乙型不成立 → 整条未实现。原件 index=486 第 1 段（G-CAND-507，数组位 485、行锚 4396）经我直读核对，确为瀑布流前台不展示义务——账目表述与原件一致。
2. 留痕句把原错误结论置于**四重否定框**内：「错误裁量」＋「与原件 index=486 第 1 段直接冲突」＋「已删除」＋「删除为主控裁定，属删除错误判断、非删证据」。原句精确字面（「原文未含前台展示义务」「原文之外的下游展示位置选择」）在 fill.json、勾选表 G-CAND-507 行、rule-table.md 均 **0 残留**（实跑 grep）——留痕用转述而非复刻，读者不可能把被删结论当现行判断。
3. 「证据只增不改」原则要求留删除痕迹；不留痕反而使后续轮次无法追溯改动依据。

**约束（成为判例的条件）**：该转述只允许存在于「已删除＋错误」否定框内，不得迁入 `plan`/`loc`，不得在后续轮次被剥离否定框单独引用为依据；违反即升级为阻断。勾选表 G-CAND-507 行（实际证据列同款留痕＋状态未设计/未实现/未验收）按同一判据同样允许。

## §3 seq 493 定位逐行核（B-2 处置）

- `fill.json` seq 493（G-CAND-514）loc 挂载写法＝`挂载＝src/web/App.vue 的 <ReviewWorkbench v-if="route.page === 'review'" :route="route" />（唯一字面，不写行号）`；实跑 `grep -n -F "ReviewWorkbench v-if" src/web/App.vue` → **仅 1 命中（App.vue:8）**，字面逐字符一致。
- 三个 UI 文件与路由文件 `文件:行` 全量抽验（20/20，超过派单要求的 8 处），逐行真实承载：

| 文件:行 | 实测内容 | 与声明一致 |
|---|---|---|
| ReviewWorkbench.vue:2 | 根容器 `data-testid="review-workbench"` | ✓ |
| :6 / :11 / :18 | 状态/类型/对象三筛选（review-filter-status/kind/subject） | ✓ |
| :23 / :24 | 刷新按钮 / 导出链接 | ✓ |
| :25 / :27 | 导入 label / file input | ✓ |
| :29 | 待核计数 `review-counts` | ✓ |
| :47 / :54 | 列表容器 / 逐条卡片 @refresh | ✓ |
| ReviewItem.vue:7 / :26 / :37 / :97 / :103 | 卡片根 / 保存备注 / 结论下拉 review-verdict / 撤销 review-undo / 修复批准 review-repair-apply | ✓ |
| EvidencePanel.vue:11 / :24 | 作者 UID / Y/P 来源链接 | ✓ |
| main.js:23 / :26 | hashchange 监听 / review-changed 订阅 bumpReviewRevision() | ✓ |
| shell/routes.js:4 | `export function parseHash(hash)` | ✓ |

- 第二种表示残留：`内容槽切换` 在 fill.json、rule-table.md 均 0 命中；勾选表 **1 命中**——位于 G-CAND-514 行**实际证据列**的整改留痕括注（「原「内容槽切换」非唯一 grep 字面，二审 B-2」），权威定位列（实现位置）已用唯一字面。按 §2 同一判据：**允许**（更正留痕不构成第二种权威表示），如实登记为 O-3。
- 派生表 rule-table.md:115（seq 493）实现位置与 fill 同步 ✓；归类表 seq 493 carrier 已重写为真实承载行、depends_or_target=`-` ✓。

**§3 结论：B-2 处置成立。**

## §4 穷尽筛查抽验

### 4.1 定位口径（独立复跑，覆盖全部 196 行 loc）

- 指向 `src/server/main.js` 的 loc 共 12 行（144/472/473/474/475/476/478/481/557/569/585/586），全部为符号锚（`createAttributionRoutes({ review, ai, societies })` 装配／`createPanelRoutes(...)` 装配／`createIdentityRoutes({ repo })` 装配／`library.presence.verifyPresence()` 启动调用），**裸行号 0**。
- 指向 `src/web/App.vue` 的 loc 共 3 行（3/144/493），全部为唯一字面（SourceButtons 字面实跑计 1；ReviewWorkbench 字面计 1）。
- 「内容槽／挂载点／挂载区」在 loc 层 0 命中（「挂载区」仅出现在 seq 478 对未交付义务的描述中，非定位锚）。
- **ev 层发现 1 处残留**：seq 499（G-CAND-520）ev 链路叙述含「App.vue 内容槽」——见 O-1（观察项，不阻断，理由见该条）。

### 4.2 「局部交付写成整条已实现」抽验（61 行已实现随机抽 10，种子 20261109）

抽中 11、56、147、162、178、183、477、485、494、585（9 行未被整改报告 §3.2 点名）。逐行实跑：

| seq | 最后一跳 | 生产消费方实跑证据 | 判定 |
|---|---|---|---|
| 11 / 56 | migrations/001_identity.sql:2 | `src/server/db.js:46-47` readdirSync 生产加载迁移；表结构为装配面 | ✓ |
| 147 | probe-plan.js:18 stageIntervalMs | 同模块 :28/:40/:52/:53/:67/:96 消费 → initialPlan 入 human-actions.js:4/:16 → decideAction :40 ← commitAction :39 ← routes.js:39 | ✓ |
| 162 | human-actions.js:39 commitAction | account-health/routes.js:7 import、:39 调用 | ✓ |
| 178 | SourceButtons.vue:146 | 模板 :14 `:style="buttonStyle(item)"` 消费；组件经 App.vue 唯一字面挂载 | ✓ |
| 183 | tokens.json:33（dark.faultBackground） | SourceButtons.vue:139 `AB.dark.faultBackground` 消费 | ✓ |
| 477 | societies.js:55 createRelation | societies.js:20 包装 ← attribution/routes.js:90 端点 #11 | ✓ |
| 485 | review.js:137-149 other_note | 端点 #4 决策链＋review.js:383；ReviewItem.vue:44 选项 | ✓ |
| 494 | review.js:455 countItems | repository.js:144 定义 ← review.js:455（端点 #1 counts）；ReviewItem.vue:43「暂不处理」 | ✓ |
| 585 | presence.js:35 verifyPresence | main.js:183 启动调用＋library/routes.js:49 | ✓ |

**10/10 成立，无追加改判**。整改报告 §3.2 的 179 误报解释经核验成立（SourceButtons.vue:66 `const BORDER = AB.stateBorderWidthPx` → :146 消费）。

## §5 载体一致性与勾选表结构

### 5.1 四载体同值（抽 473/484/486/493＋已实现 63/477/485/494 共 8 行）

| seq | fill.json | fillback CSV（status_now） | 勾选表 | rule-table.md | 一致 |
|---|---|---|---|---|---|
| 473 | 未实现 | 未实现 | G-CAND-494 未设计/未实现/未验收（已撤勾） | :95 未实现 | ✓ |
| 484 | 未实现 | 未实现 | G-CAND-505 未勾 | :106 未实现 | ✓ |
| 486 | 未实现 | 未实现 | G-CAND-507 未勾（留痕同款） | :108 未实现 | ✓ |
| 493 | 已实现 | 已实现 | G-CAND-514 已实现/已验收（唯一字面锚） | :115 已实现 | ✓ |
| 63 / 477 / 485 / 494 | 已实现 | 已实现 | 已勾 | 已实现 | ✓ |

loc/carrier 文字逐项比对同值（473/484/486 的「无跨批依赖：完整功能承载方本批 M5」在 CSV depends_or_target 列同款）；quote_sha256 抽验 473（a291165a…）、486（d6362120…）重算吻合。

### 5.2 勾选表结构（自算，不采信报告）

| 项 | 实算 | 派单要求 | 判定 |
|---|---:|---|---|
| 逻辑行（含表头）/ 数据行 | 556 / 555 | 555 数据行 | ✓ |
| 组成 | 536 G-CAND＋15 SUP＋4 REQ-D019 | 同 | ✓ |
| 重复 ID | 0 | 无 | ✓ |
| 列数 | 556 行全 10 列 | 10 列 | ✓ |
| CRLF / 裸 LF | 556 / 0 | CRLF 556 | ✓ |
| 已勾 | 46＝44 G-CAND＋REQ-D019-2、3 | 46（44＋2） | ✓ |
| 已勾行 loc/ev 为空 | 0 | — | ✓ |
| 状态分布 | 未设计/未实现/未验收 509＋已实现/已验收 46 | 同 | ✓ |

fillback CSV：197 逻辑行（表头＋196）全 10 列 ✓。四支机检本轮全部实跑，末行：`PASS BATCH-TABLE B03`（统计行 61/24/111）、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS V1–V7`、`PASS ZERO-READER keys=531`（TEST_ONLY 85，与二审 §5 一致）。

## §6 报告实数复核（报告值｜实算｜判定）

| 报告位置 | 报告值 | 我的实算 | 判定 |
|---|---|---|---|
| §1.1 grep：repo.js:72／:89＋ownership.js:129／ownership.js:72 | 同左 | 同左 | ✓ |
| §2 App.vue:8 唯一命中；内容槽切换 0 | 同左 | 同左 | ✓ |
| §2/§3 三 UI 文件承载行、main.js:23/:26、routes.js:4 | 同左 | 20/20 实测吻合 | ✓ |
| §3.1 改后 loc 违例 0 | 同左 | loc 层 0（ev 层见 O-1） | ✓（口径内） |
| §3.2 嫌疑 2＝484＋179 误报 | 同左 | 抽样 10 行支持 | ✓ |
| §4 四支机检末行（含 keys=531、TEST_ONLY 85） | 同左 | 同左 | ✓ |
| §4 矩阵 555／10 列／46（44＋2）／CRLF 556／509+46 | 同左 | 同左 | ✓ |
| §0 改后哈希/字节：fill `55a01bd2…`/288986、rule-table `e8ec4cdc…`/458573、矩阵 `81cf6c1f…`/242035 | **与送审候选不符**（实 `f79a8cce…`/289009、`e05902ee…`/458596、`dd2417c1…`/242178） | **✗ → B-1(b)** |
| §0 改后 fillback CSV `da78385d…`/97161 | 同左 | ✓ |
| §0 改前四值（fill 5a80c6f1/284312 等） | 与二审 §0 互证一致（原文件已不在树内，无法直接复算） | ✓（互证） |
| §6 「B05 156 条无…承载」 | **B05 实为 153 条**（BATCH_SUMMARY.json records=153；BATCH_PLAN §4 行 39 同值；13 批合计 1120 吻合） | **✗ → B-1(a)** |

## §7 阻断清单

**B-1：整改报告 r1 实数不实（两点，同一整改对象——报告本身，不涉账目内容层）**

- **(a)** §6 写「B05 156 条无『按主作者归属渲染作品视图』承载」。B05 权威条数为 **153**（`ledger/BATCH_SUMMARY.json` 与 `ledger/BATCH_PLAN.md` §4 一致；13 批 17+10+75+196+315+153+76+52+24+5+19+16+162=1120）。报告支撑论据引用了错误的批条数。
- **(b)** §0「改后 SHA256/字节」列有三行与送审候选不符（fill.json、rule-table.md、验收矩阵，见 §6）。报告仅在 §4 末尾以「r1 收尾更正」文字登记了内容性更正，未回填 §0、亦未给出最终候选哈希——该报告不能作为送审候选的哈希依据，读者无法从报告复算出候选。

整改要求：更正报告两处实数（B05 153；§0 改后列更新为最终四文件哈希/字节），不涉 fill.json/勾选表/派生表任何改动。按内容层/记录层判定，报告属记录层，但报告是本轮送审物，须重送一审（同一任务锁定会话续审）。

## §8 观察项（不阻断）

- **O-1**：seq 499（G-CAND-520）ev 链路叙述残留「→ App.vue 内容槽 →」。这是二审 B-2 点名的同一非唯一描述类，残留在 ev 层；整改 §3.1 的穷尽筛查口径仅覆盖 loc。App.vue 的该挂载事实在 493 loc 已有唯一字面，建议下轮把该 hop 改为唯一字面或删除中间 hop 叙述（记录层单点修改）。
- **O-2**：`m04-plan.3e99fd4f.3.md` 行号引用精度——第 17 行是 **seq 479 行**（归属 `B04；B06；B03/M5`）；seq 473 的 plan 行是第 12 行（`B04；B03`，明注 479 为视图显示唯一验收点）；seq 486 的 plan 行是第 18 行（`B05（判定面本批取证）`）。486 ev 引 plan:17 作「前台消费归本批 M5」依据与 plan 第 18 行的 B05 归属存在表述张力；本轮依派单载明的主控裁定（承载方＝本批 M5，B05 无该承载）判 `未实现` 成立。建议 486 行 ev 改记裁定出处，而非仅引 plan:17。
- **O-3**：勾选表 G-CAND-514 行实际证据列含「原「内容槽切换」」留痕括注，使该字面在勾选表 grep 计 1（非权威定位列，§2/§3 判据下允许）。若主控要求字面级清零，属记录层微改。
- **O-4**：`artifacts/B03/_r4_*` 等未跟踪脚本/输出为整改过程临时工作产物，位于证据区、不影响候选；建议批次收口时归置（移 D:/tmp 或登记为过程证据）。

## §9 五项表态（本审）

1. **功能完整**：三条改判与撤三勾成立、493 定位闭合、勾选表结构与覆盖核验全过——账目载体层本轮合格；阻断仅因报告实数不实（记录层）。
2. **模块化**：未发现新增依赖倒置；改判把 UI/视图职责如实留在 M5，未挪入领域。
3. **禁止补丁套补丁**：改判落回 fill.json 唯一权威账目＋派生重生成，未见旁路文件或覆写链。
4. **禁止给不存在的东西加判定**：本轮实质是把 0 消费方读面从已实现撤下（与该条同向）；verify-readers ZERO_READER 0。
5. **修改空间**：四载体同值、单一表示原则在 loc 层成立（ev 层 O-1 一处残留待清扫）。

**最终结论：阻断 1 项（B-1，报告实数不实两点）。账目四个载体的整改实质成立，但报告不可作为候选的哈希与论据依据，须更正后重送一审。**

```
FINAL: FAIL / 1
```
