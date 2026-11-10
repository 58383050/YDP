M4_PLAN_DONE

# B03 / M4 施工方案执行报告（r1）

- 候选（唯一逻辑候选，分两卷，均 `artifacts/B03/candidates/`）：`m04-plan.0b8bbceb.1.md`（16762 B，§0—§5）＋ `m04-plan.0b8bbceb.2.md`（14612 B，§6—§11）。sha8＝`0b8bbceb`＝两卷按 1→2 顺序字节拼接的 SHA256 前 8 位；两卷均 UTF-8 无 BOM、LF、各 <20000 B。候选层恒一份（此前无 m04 候选，无需删除）。
- 状态行：**本候选未宣布 PASS**（候选卷 2 §11 重申）。

## 1. 做了什么

1. 按派单顺序通读：AGENTS.md → `construction-plan.md`（§1.1/1.4/2.5/3/4/5.1/5.3/6.3/6.4/7 第 9 与 83—110 行/§8 M4/§9/§9.4/§10/§11/§12/§13）→ `rule-table.md` 28 行（63、472—479、481—499）原文/loc/plan 逐条 → `fill.json` 28 行判定 + notes[2]/[4]/[7]/[13]/[16]/[17]/[18] → 原件位置以各行 ev（`G_CURRENT_EFFECTIVE_CLEAN.json:423—4533` 等）回指，判据只认原件与 rule-table 逐字原文 → `HANDOFF-2026-11-07.md` §7/§9/§10 → `remediation-plan-r8.md` §0.2/§1.1 格式参照 → `ledger/DECISION_LEDGER.md` SUP-06 原句与验收断言、`ledger/SCHEDULE.md` §1/§2。
2. 现场核对接收面：`evidence/m1-deferred.md`（552/542 移交 M4）、fill notes[18] 与 `candidates/m03-plan.8419ba14.md` §6.4-2（184→M4 宿主与入口路由）、`src/server/artist-panel/query.js:25-27`（sharedIssueId 即接登记）、`src/server/library/repair.js` 头注（497 验收归 M4）、`002_attribution.sql`/`001_identity.sql` 骨架、`http.js`/`main.js`/`stream.js`/`store.js`/`SourceButtons.vue` 既有接缝。
3. 产出候选两卷：§0 一页结论（10 新产品文件、9 改 1 测试、2 迁移、11 端点、4 项 `[选择]`）；§2 数据模型（007/008 只追加）；§3 领域逻辑与状态机唯一定义点 + 3 行新跨域调用登记；§4 端点 11 个（含错误码；不建 `POST /attribution/:pid/owner`，差异登记）；§5 前端三文件 + `shell/routes.js`（M4 只注册 review 目标，§5.4 提前动因＝184 接收）；§6 落点表 28 行（用例名全含 seq）；§7 验收与证据（SUP-06 反向注入：弄坏受理去重分支必 FAIL）；§8 `[选择]` 4 项（零改选既有取舍）；§9 接缝三列表 + 与 construction-plan 差异登记 4 条；§10 影响面与不变量（B24 等不得回退项在列）；§11 状态行。
4. 未写 `src/`、`tests/`、`package.json` 任何一行；`git status --porcelain` 仅新增候选两卷与报告。工作区另有既有未跟踪 `artifacts/B04/`（fill.json/rule-table，B04 对照表预备产物，非本席所建），本席零触碰。

## 2. 测试：`npm test`（node --test tests/unit tests/integration，既有全量）→ 通过 276，失败 0

另跑三支校验器：`node tools/verify-batch-plan.mjs` → `PASS V1–V7`；`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条）`；`node tools/verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`。本轮零代码改动，以上为方案轮基线证明（既有判定层与测试未受影响）；M4 新用例的运行证据待施工轮按候选 §7.1 取证。

## 3. 截图：无，方案轮

本轮无任何 UI 改动（未写 `src/web/`），无 Playwright 运行，无截图可交；493/499/184 的 UI 证据计划见候选 §6/§7.1，随施工轮 E2E 落 `evidence/m4-e2e.txt` 与截图。

## 4. 没验证到的

1. 候选全部运行断言（11 端点行为、SUP-06 唯一性、撤销链、反向注入）——方案轮无产物可跑，待 M4 施工后按 §7 取证。
2. SUP-06 反向注入与 E2E 反向的「弄坏必失败」输出——属施工轮动作（候选 §7.2），本轮仅写明做法。
3. 端点入参/返回的字节级形状与 11 个端点的实现可行性——方案层论证，未经编码验证；一审如判某端点无 seq 支撑，按差异登记（候选 §9.2）逐条复核。

## 5. 收尾自证（对五项之 2/3/4/5 逐条；第 1 项由 §6 的 28 行覆盖自检承载）

- **第 2 项（模块化）**：attribution 域 5 文件职责单一（候选 §3.1），表唯一写者（repository）、依赖单向（3 行新跨域调用全部「调用对方导出用例函数」型并登记）；最易违反处＝review.js 同时管受理/结论/撤销而膨胀成第二「上帝文件」；挡法＝结论语义只落 verdict 分支表、文件操作一律外调 library 公开面，且配 `dependency-direction.test.js` 静态断言（M3 同型）。
- **第 3 项（禁止补丁套补丁）**：归属判定/结论语义/关系历史/AI 闸门各只有一个定义点（候选 §3.2 表），撤销走只追加链而非覆写；最易违反处＝SUP-06 若用查询去重绕开 UNIQUE(kind,subject_key)；挡法＝候选 §10 明文「任何整改不得绕过唯一键」，sup-06 用例直接断言结构防线。
- **第 4 项（不加不存在的东西）**：不建无调用方的 `POST /attribution/:pid/owner`（§9.2 差异登记）；不设 operator 常量列；冲突状态由 open 事项派生不加列；184 只接宿主不预建 F13 卡片；最易违反处＝为「B04 将来接入」预置 ingested 端点；挡法＝候选 §2.1 每列标支撑 seq、§4 每端点标支撑行，审核可逐条反查。
- **第 5 项（良好修改空间）**：M4 预留面全部按既有设计收口——removal cleanups 数组加一行、stream.js 加一常量、routes.js M5 只补 openTarget、query.js 数组附加不动既有消费；最易违反处＝SourceButtons 184 改造牵动 M3 用例；挡法＝候选 §10 逐文件写明改动理由与「不得触碰配色面（B24）」边界，测试改造单列一行登记。

## 6. 28 条覆盖自检（逐条 seq｜落点，详见候选卷 2 §6）

63｜review.js KINDS 负向；472｜societies.js+007；473｜ownership.applyOwnerDecision；474｜societies.listForPanel+query.js；475｜review 受理 work_owner_pending；476｜societies 关系生命周期+007；477｜007 kind CHECK+societies；478｜review 集合边界；479｜ownership.resolveArchiveTarget；481｜review work_coop 范围；482｜review 纠错+ownership 链路；483｜review artist_label；484｜review→binding.writeBinding；485｜review other_note 校验；486｜ownership p_link_state；487｜review 单页扩展整 PID；488｜review 解除/替换分离；489｜review→writeBinding；490｜review→ai-proposals 任务；491｜ai-proposals 闸门；492｜review 结论/撤销/审计；493｜ReviewWorkbench.vue；494｜review verdict=pause；495｜ownership 冲突闸门；496｜review+ownership 唯一社团指定；497｜review file_repair+library/repair.js；498｜review 受理独立核实+导入；499｜shell/routes.js+Workbench 定位器。28/28，缺 0。
