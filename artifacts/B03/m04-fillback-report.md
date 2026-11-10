# M4 账目回填报告（r14：28 行 fill.json + 勾选表 + 派生表）

判据＝项目最高要求五项（派单原文照抄，§6 逐条表态）。本轮为 B03 账目四文件的第一次 M4 回填改动（前序 r11—r13 均已两审收口），改完须回一审＋二审。

## §0 开工核验

1. **git status --porcelain**：`artifacts/B03/fill.json`、`artifacts/B03/rule-table.md` 为 M（r7—r13 账目链既有未提交改动），另有 B02 并行会话改动（`src/server/main.js`、`src/web/App.vue`、`artifacts/B02/fill.json` 等）与本轮无关；四份账目文件中归类表与验收矩阵为未跟踪（`??`）。
2. **开工三命令末行**（实跑）：`PASS BATCH-TABLE B03`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS V1–V7`。
3. **开工四文件 SHA256**（实算，与派单逐项一致）：
   - `artifacts/B03/fill.json` = `1715a3d3…afeaa6`（261931 B）✓
   - `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` = `8a9eed42…0f5508`（229270 B）✓
   - `artifacts/B03/rule-table.md` = `b83b08ad…48b2b3e9`（431656 B）✓
   - `artifacts/B03/fillback-196-classification.csv` = `f5958c22…dc73850`（88385 B）✓
4. 28 行开工现状：seq 63＝已实现；其余 27 行（472—479、481—499）＝未实现，`loc` 均为「—（无代码…）」占位。
5. 已读 `ledger/BATCH_PLAN.md` §6.1（判定分支 D、待依赖三条件、跨批可变文件符号锚口径）、`fillback-first-review-r13.md`、`fillback-second-review-r8.md`（不回退已闭合口径）、`m04-build-report.md` 全文、`m04-plan-report-r5.md`（§1.3 G-CAND-500 勾满时机约定）。

## §1 28 行判定总表

| seq | id | 义务类型 | 状态 | loc 摘要（详见 fill.json） | 判定一句 | 依据（本轮实读） |
|---|---|---|---|---|---|---|
| 63 | G-CAND-69 | 甲 | 已实现（维持） | 缺席证明＋M4 复核：review.js:17 KINDS 八类不含该类 | 否定型义务，M4 受理面枚举仍不含跨来源风险提醒类，缺席可证 | review.js:17-26；reminder-type-negative.test.js:13/:20 |
| 472 | G-CAND-493 | 甲+乙 | 已实现 | main.js 装配锚 → routes.js:84 → societies.js:27（:10 证据门、:37 pending_evidence） | 建档＋证据门＋五类线索反例全交付，生产链经端点 #10 | societies.js:10/27/37/44；societies.test.js:14/38/54；reception.test.js:12 |
| 473 | G-CAND-494 | 乙 | 已实现 | routes.js:30/:43 → review.js:185 → ownership.js:11（唯一写入口）→ 008:6/:13 | 主作者归入＋参与关联＋事实证据 append-only 全交付 | decisions.test.js:18；ownership.test.js:149 |
| 474 | G-CAND-495 | 乙 | 待依赖[B04] | 读面已交付（query.js:77←societies.js:80）；行内渲染归 B04 | (b) 成立（读面生产链）、(c) 成立（S04 侧栏渲染＝seq 1092 归 B04） | query.js:77；reception.test.js:75 |
| 475 | G-CAND-496 | 乙 | 已实现 | routes.js:20/#1＋:30/#2 → review.js:73 | 待核集合查询＋受理＋工作台查看入口全交付 | reception.test.js:25；routes.test.js:60 |
| 476 | G-CAND-497 | 乙 | 已实现 | routes.js:90/#11 → societies.js:55（:71 退出置 ended） | 建立/退出/重加入＋有证据历史全交付，经真实 API 重启读回 | societies.test.js:65/89；reception.test.js:96 |
| 477 | G-CAND-498 | 乙 | 已实现 | societies.js:8 RELATION_KINDS 两类冻结（:58 清单外 400） | 两类枚举唯一实现＋历史状态位，生产入口端点 #11 | societies.js:8/58；societies.test.js:102 |
| 478 | G-CAND-499 | 乙 | 待依赖[B08] | 受理边界已交付（review.js:96-97）＋集合查询；挂载区归 B08 | (b) 成立（受理边界生产链）、(c) 成立（G28 右侧分区＝seq 1052 归 B08） | review.js:96/97；reception.test.js:44 |
| 479 | G-CAND-500 | 乙 | 未实现（维持） | 两落点 ownership.js:112/:128（生产调用方 0） | (b) 不成立（仅规格函数＋测试），不得判待依赖；plan r5:39 明文 M4 不勾满 | grep src/ 0 命中；ownership.test.js:38/48/57/87 |
| 481 | G-CAND-502 | 乙 | 已实现 | routes.js:43 → review.js:170-191 work_coop | 整 PID 审核能力保留（487 反转后剩余有效内容），范围与身份核实有链 | decisions.test.js:35 |
| 482 | G-CAND-503 | 乙 | 已实现 | review.js:240/:241 relink（解除旧链＋建新链） | 原 Y 审计保留（008:5 yid＋evidence append-only），缺证不猜 PID | decisions.test.js:50/:268 |
| 483 | G-CAND-504 | 甲+乙 | 已实现 | review.js:217/:221 block 分支 | 只屏蔽错属、保留待核（status open），无自动认定路径 | decisions.test.js:76 |
| 484 | G-CAND-505 | 甲+乙 | 已实现 | review.js:271/:279 writeBinding＋ownership.js:72 | 缺对象 400 不写绑定＋账号级继承读时派生 | decisions.test.js:99；ownership.test.js:128；source-preference.test.js:98 |
| 485 | G-CAND-506 | 乙 | 已实现 | review.js:140/:142 other_note | 备注非空校验＋计入待核队列 | review.test.js:56；decisions.test.js:120 |
| 486 | G-CAND-507 | 乙 | 已实现 | review.js:253/:260 dispute/restore＋008:8 p_link_state | 保存于人工核对入口全交付；前台展示消费归 B05（原文之外下游，见 §3） | decisions.test.js:134；ownership.test.js:119 |
| 487 | G-CAND-508 | 乙 | 已实现 | review.js:174/:181（page 留痕、同一 PID） | 单页确认扩展全 PID（G502 门槛按本条废除） | decisions.test.js:153 |
| 488 | G-CAND-509 | 乙 | 已实现 | review.js:247/:248 unlink-only | 解除与替换分离，不以找到正确 PID 为前提 | decisions.test.js:171/:322 |
| 489 | G-CAND-510 | 乙 | 已实现 | review.js:275/:279（人工确认即绑定） | 人工确认即账号级绑定（484 后发放宽以本条为准） | decisions.test.js:191 |
| 490 | G-CAND-511 | 乙 | 已实现 | review.js:143 → ai-proposals.js:8/:11 | 备注转 AI 待处理任务（任务原文即备注） | ai-gate.test.js:7；ai-proposals.test.js:17 |
| 491 | G-CAND-512 | 乙 | 已实现 | routes.js:65/#7 → ai-proposals.js:54/:61＋routes.js:59/#6→:20 | 建议产出＋人工闸门＋可审计链全交付，建议零写入 | ai-gate.test.js:31；ai-proposals.test.js:43/78；dependency-direction.test.js:65 |
| 492 | G-CAND-513 | 乙 | 已实现 | ReviewItem.vue:246 → routes.js:43/:53 → review.js:341/:395 | 选择即存＋真实撤销＋审计链（008 before/supersedes/status） | decisions.test.js:209/:243；review.test.js:83；routes.test.js:49 |
| 493 | G-CAND-514 | 甲+乙 | 已实现 | web/review 三文件＋main.js:23/:26＋App.vue 符号锚 | 局部规则不强套（e2e 反例）＋主题复用既有键＋功能清单走通 | review-workbench.spec.js:47/:87/:320/:174；build-report §F:193、§E |
| 494 | G-CAND-515 | 乙 | 已实现 | review.js:125-131 pause＋:455 countItems＋UI :43/:29 | 暂不处理留待办并计数、无授权副作用 | review.test.js:73；decisions.test.js:398 |
| 495 | G-CAND-516 | 乙 | 已实现 | ownership.js:65←review.js:58/:91/:306 | 冲突闸门唯一判定点＋人工裁决关闭＋原始证据可回查 | review.test.js:24；decisions.test.js:343/:418/:303 |
| 496 | G-CAND-517 | 乙 | 已实现 | review.js:289/:301/:303 → ownership.js:17 | 人工指定唯一社团（无默认路径）、裁决解除冲突 | decisions.test.js:369；reception.test.js:44 |
| 497 | G-CAND-518 | 甲+乙 | 已实现 | review.js:105/:320 → library/routes.js:75/:76 → repair.js:55 | 批准前 0 文件操作＋只信批准记录＋SHA256 核验/回滚 | repair-flow.test.js:88/102/132/177/212/235；library/routes.test.js |
| 498 | G-CAND-519 | 甲+乙 | 已实现 | routes.js:30/:78 → review.js:506/:511 | 新记录一律 open、导入只作追溯、不无声覆盖 | review.test.js:108；records-io.test.js:25/:71/:119 |
| 499 | G-CAND-520 | 乙 | 待依赖[B08] | shell/routes.js:4/:10/:16＋main.js＋Workbench | 定位器/未找到退路已交付；F13 提醒卡片入口本体归 B08 | web/routes.test.js:7/:16；e2e :109/:118/:125 |

## §2 状态迁移统计

- **开工**：已实现 1（seq 63）／未实现 27。
- **结束**：已实现 24（63 维持＋472/473/475/476/477/481—498 改判 23）／待依赖 3（474、478、499）／未实现 1（479 维持）。
- **fill.json 全局三元组**：41/21/134 → **64/24/108**（=196；`depends` 键 24 行＝待依赖 24 行，无 B03 自依赖）。
- 改判理由逐条见 §1「判定一句」列；3 行待依赖的三条件逐条写在 fill `ev`（原文条款＋他批交付范围）；479 维持未实现的三列登记写在归类表 `depends_or_target`。

## §3 对施工报告的核对结果（推翻/修正处，如实写）

1. **e2e 用例数出入**：`m04-build-report.md` §A/§F 记 `tests/e2e/review-workbench.spec.js` 7 用例、四 spec 合计 28 passed；本轮实测该文件 `^test(` 计数＝**17**（:47—:349）。文件为未跟踪（`??`）无法 diff 出处。本轮 e2e 未重跑（按派单），运行记录仍引用 §F:193（28 passed）并注明出处——**请主控核实 17 用例的来历**（疑为两审轮之间扩充）。
2. **ownership 判定函数生产调用方为 0**：全仓 grep `resolveArchiveTarget|societyWorksForArtist|effectiveOwnership|sourceProjection|resolveMainSource`（排除 ownership.js 自身）＝**0 命中**。施工报告 §2 的测试列均属实，但据此修正两点判定：479 的待依赖条件 (b) 不成立（维持未实现，与 plan r5:39 一致）；484 的生产链走 `writeBinding`（HTTP #4），不依赖 effectiveOwnership 有生产调用方。
3. **008 迁移 evidence 列行号**：实测 `:13`（初写误为 :11→:12，经 `r10_check` 两次拦截后以 `grep -n` 实测定准）。
4. **归类表配对错误三处**（r10_check 当场拦下，非施工报告错误，属本轮写入缺陷）：473 漏一个显式 ref、483 expect 顺序与 refs 错配、491 漏计 `ai-proposals.js:20`——均已修正，终态 PASS 196。
5. 其余逐条核对（review.js/ownership.js/societies.js/ai-proposals.js/routes.js×3/repair.js/web 五文件/007/008 迁移的全部引用行）**与施工报告 §2 无出入**。

## §4 勾选表勾选说明

- **新勾 23 行**（判「已实现」且证据完整：生产链＋用例名＋两审 PASS＋370/370）：矩阵行 473/474/476/477/478/482—499（seq 472/473/475/476/477/481—498），状态列＝`已实现/已验收`，实现位置/实际证据两列按本轮实测填写。
- **不勾 4 行**：行 475（seq 474 待依赖 B04）、行 479（seq 478 待依赖 B08）、行 480（seq 479 未实现——plan r5:39 明文 M4 收口不勾满，读面测试通过不写「视图已验收」）、行 500（seq 499 待依赖 B08）。这 4 行的实现位置/实际证据两列已填「已交付到哪一步」，状态列保持 `未设计/未实现/未验收`。
- **seq 63（行 64）原已勾**（r12 已含于 26 行），本轮未动。
- 全表勾选数：26 → **49**；状态列其他 529 行未动。

## §5 收尾命令原始末行与结束哈希

```
node tools/verify-batch-table.mjs B03   → PASS BATCH-TABLE B03
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-plan.mjs        → PASS V1–V7
node tools/export-batch-table.mjs B03   → B03：196 条，已判定 196，未判定 0（rule-table.md 重生成）
node D:/tmp/r10_check.mjs               → PASS CLASSIFICATION 196
```

结束 SHA256（实算）：

| 文件 | 结束 SHA256 |
|---|---|
| `artifacts/B03/fill.json` | `5a80c6f1fbdc9b5b6d04a87882920339a14b2e59b3dfc201be4703d255a8abad` |
| `artifacts/B03/fillback-196-classification.csv` | `ae20c004f208dad385cd89d725e87053cf916609538609f8eeabadd1fc099aad` |
| `artifacts/B03/rule-table.md` | `97e30f91fe0be58ec3f42bd9abe9e6dadc47f8bee1251d3e827a3d260be9891f` |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `c4f8c255eb8ee4af64b281916fa16563bb4ccac4e2283e3a3eae38eeacb3ad68` |

附加一致性实测：归类表 `status_now` 与 fill `status` 逐行比对 **196/196 一致、0 不一致**；验收矩阵引号感知解析 **10 列违例 0**、CRLF 556 保留、已勾 49；`src/server/main.js` 的 `createAttributionRoutes({ review, ai, societies })` 与 `createPanelRoutes({ repo, health: health.repo, stream, societies })` 符号锚唯一命中（各 1）。

## §6 五项表态

1. **功能完整**：28 行逐一按判定分支 D 重判（每行先写甲/乙再定状态），seq 覆盖 196 无缺号；23 行已实现均有生产链 `文件:行` ＋用例名＋可回查报告出处；3 行待依赖三条件逐条成立并写明原文条款与他批范围；479 按 (b) 不成立如实维持未实现并三列登记；勾选表只勾有完整证据的 23 行，待依赖/未实现不勾满。缺口＝§7.1 的 e2e 用例数出入，不影响本轮判定链。
2. **模块化**：未改任何 `src/`/`tests/`；账目引用的链路本身即分层证据（路由→服务→仓储单向），472/474/477 经端点 #10/#11 进 identity 域、其余经 attribution 域端点，无跨域直连表述。
3. **禁止补丁套补丁**：账目层零覆写/旁路——27 行占位 loc 重写为实际承载是「落账」非「装修」；同一事实单一表示（loc 与 CSV carrier 同口径、depends 只在 fill 结构化字段一处、479 的登记只在归类表 `depends_or_target` 一处）。
4. **禁止给不存在的东西加判定**：479 因生产调用方 0 拒绝判待依赖（ resist 把规格函数＋单测记成「待依赖」）；478/499 不把本批已交付的读面/定位器冒充完整功能；493 的 e2e 运行记录只引用已注明出处的 §F，不虚构本轮重跑。
5. **必须留下良好的修改空间**：改动严格限定 28 行＋其派生；未动 notes、未动其他 seq、未动已闭合口径；跨批可变文件全部符号锚（无新增裸行号）；执行插曲两处（矩阵引号、归类表配对）均当场修复并全表机检验证，未留尾巴。

## §7 未决/移交

1. **e2e 用例数出入**（§3.1）：build report 记 7、实测 17，请主控核实来历并决定是否补一轮 `npx playwright test` 实跑记录。
2. **矩阵/归类表仍未纳入版本控制**：两文件均 `??`，本轮矩阵修复时无 git 基线可用（`git show HEAD:…` rc=128），只能算术重建；r13 §9(a) 已提请，再次建议纳入。
3. **479 的 B06 目标 seq 未编**：B06 fill 未建，三列登记暂以「接缝登记见 m04-plan.3e99fd4f 卷 3 §9.1」代替，B06 批内建账时回填目标 seq。
4. **membershipOf 生产调用方 0**（仅测试引用，verify-readers TEST_ONLY 已归属）：信息项，不阻断。
5. **执行插曲如实登记**：① 验收矩阵首轮写入时 m7/m9 文本含 ASCII 逗号未加引号，破坏 10 列结构，当场以「m7/m9 字节比对＋算术重建＋RFC4180 引号」修复，全表复验 0 违例；② 归类表三处 expect/ref 配对错误由 r10_check 拦下修正。两处修复均在本轮内完成，结束态已全表机检通过。
