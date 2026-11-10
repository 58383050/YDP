# B03 M7 记账收尾 · 一审 r5（核整改 r4 是否把二审四条改净）

判据 = 项目最高要求（五项原文照抄，缺一不可）：
1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的原始 grill 勾选表行全部勾满（工作副本逐行填实现位置／实际证据／状态；后发 SUP/REQ 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（pre-commit `LIMIT=20000`），超限只能按功能拆分，禁 `--no-verify`、禁调阈值、禁压缩/生成绕过。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

本轮身份：**一审**。任务：(A) 二审 r1 四条（M7S-E01…E04）是否真改净；(B) 整改 r4 有没有引出新的账目错误（尤其误改别的批次）。**不采信「已有一审 r4 PASS」与作者 A1—A9 自证**：以下全部为本人独立跑脚本、回原件、读源码、重算哈希所得。全程只读，未修改任何候选／源码／账目。

---

## §1 候选字节与哈希（§0 硬门槛，先核）

派单给定四候选（任一不符即 FAIL 并立即上报）。本人以 `hashlib.sha256(open(p,'rb').read())` 现测：

| 文件 | 派单字节 | 实测字节 | 派单 sha256 | 实测 sha256 | 判定 |
|---|---:|---:|---|---|---|
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 283558 | 283558 | `213678357fd968540f3b9a90b8f9c9571499b87cbd42c6cdec10400e418e6c57` | 同左 | PASS |
| `artifacts/B03/fill.json` | 338471 | 338471 | `3298908179a33360b7f56b53d81e0f5109d2c8fc6f149b7dece9a523396fd985` | 同左 | PASS |
| `artifacts/B03/rule-table.md` | 507108 | 507108 | `e49260140c97eb4860e52c4ed479f911d614024da70fe97519c4933a45a8bc51` | 同左 | PASS |
| `artifacts/B03/fillback-m7-report.md` | 41055 | 41055 | `c97a4afc42d3d95b9674d6b6699badc62d808b24ba125c48840adf0b6239a005` | 同左 | PASS |

四项逐字节、逐哈希完全一致 → §0 门槛 PASS，候选即本轮被审对象。

辅助材料（已全文读）：`fillback-m7-second-review-r1.md`（9052 B，`FINAL: FAIL/4`，四条定义）、`fillback-m7-remediation-r4.md`（9163 B，作者改法与 A1—A9 自证）、`fillback-m7-first-review-r4.md`（22427 B，r4 时点基线证据）、`fillback-m7-remediation-r2.md`（r2 时点 seq 184 口径）。**均只作线索，不作结论依据。**

---

## §2 A 组：二审四条逐条核（每条给 核法／实读证据／判定）

三账列名对照（本人独立解析）：CSV `[0]`=规则ID `[6]`=实现位置 `[8]`=实际证据 `[9]`=状态（BOM+CRLF，`csv.reader`→556 行：1 表头＋555 数据）；`rule-table.md` 10 列管道表，`[1]`=seq `[2]`=规则ID `[5]`=原文 `[6]`=实现位置 `[7]`=验收计划 `[8]`=证据 `[9]`=状态（196 数据行，单元格转义 `\|`）；`fill.json` = `{rows:{seq:{id,loc,plan,ev,status,depends?}}}`（196 键）。B03 G 行白名单取自 `ledger/BATCH_PLAN.json` `assignments` 过滤 `batch=='B03' ∧ id.startswith('G-CAND')` → 121 唯一 G id（`G-CAND-126…130` 各 2 次引用记录，seq 1004—1008）。

### E01 — G-CAND-495（seq 474，CSV 物理行 475）

**核法**：(1) 状态是否恰为 `未实现`；(2) 证据列是否点名 `societies.js:37` 与 `:80-87` 两处缺口并指向原文位置；(3) 有无残留「整行已实现／缺口已闭合」类表述（子义务可写已交付，但须同时声明整行未实现）；(4) 改判方向——缺口属本批内部义务还是他批交付，按 `ledger/BATCH_PLAN.md` §6.1 只能 `未实现` 不得 `待依赖`。

**实读证据**：
- CSV 行 475 状态列 = `未实现`（全行仅此一处 G-CAND-495，无重复行）。
- 实现位置列起首：`部分交付：列表混排与行内类型标识段已交付…整行状态＝未实现，因原文第二段「社团出现条件」义务段未闭合`。
- 证据列（原文照录关键段）：`societies.js:37 status 仅由 name 有无定 confirmed/pending_evidence、:80-87 listForPanel 只按 confirmed 过滤，均不核账号证据与既有实际接入/可用条件（原文要求见 02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json G-CAND-495 第二段「社团仅在其身份与账号确有可信证据且满足既有实际接入/可用条件时出现，不能凭示例社团X创建记录」）；缺段属本批内部义务、不属任何他批交付项（§6.1(c) 不成立）→ 整行未实现（2026-11-10 整改 r4 撤回 r2b 升级）；「社团类型标识持续可见」子义务已交付：ArtistRow.vue:27 + tests/e2e/artist-panel/row-state.spec.js:162-182 实跑绿…`。
- `fill.json` seq 474 `status=未实现`、`depends` 无键；`rule-table.md` seq 474 `[9]=未实现`。
- 残留全文扫描（限 121 个 B03 G 行的三列）：`缺口已闭合／整行已实现／缺口闭合／已交付行内标识／M5 已交付` 在 CSV／fill／rule-table 命中数均 **0**。

**判定**：(1) ✓ 状态 `未实现`；(2) ✓ 点名 `:37`／`:80-87` 并指向 `G_CURRENT_EFFECTIVE_CLEAN.json G-CAND-495 第二段`；(3) ✓ 无残留，且「子义务已交付」与「整行未实现」同句并存；(4) ✓ 明确写「缺段属本批内部义务、不属任何他批交付项（§6.1(c) 不成立）」→ 方向为 `未实现` 而非 `待依赖`，与 §6.1／`BATCH_PLAN.md:245` 段级最严一致。**E01 PASS**。

### E02 — G-CAND-174（seq 166，CSV 物理行 167）

**核法**：(1) 状态 `未实现`；(2) 证据列须写「唯一调用点 `probe-runner.js:51`」且「`routes.js:79` 是只读」；(3) 无残留「待依赖 @B04、@B08」，`fill.json` `depends` 已删；(4) **本人独立 grep** `recordTrusted404`／`createProbeRunner`，确认无其他生产调用方（不采信报告）。

**实读证据**（CSV 行 167 证据列）：`写入链无生产调用方：recordTrusted404（faults.js:24）唯一调用点在 probe-runner.js:51，而 createProbeRunner 仅在 account-health/routes.js:12 构造、runProbe/deliverResult 无生产调用方（全 src/ grep 仅 probe-runner.js 内部 :65/:23/:81 定义与内部调用）；routes.js:79 是只读 faultsForAccount（faults.js:74），非归并写入；原件 G-CAND-174 要求写入进入既有 F13 处理路径 → §6.1(b) 不成立 → 未实现（2026-11-10 整改 r4 撤销「待依赖 @B04、@B08」）；局部证据保留：tests/unit/account-health/faults.test.js:112…`；状态列 `未实现`。

**本人独立 grep（Grep 工具，按内容检索，不用 `git grep`）**：
- `recordTrusted404`：`faults.js:24` 定义、`faults.js:42` 注释、`probe-runner.js:9` import、`probe-runner.js:51` **唯一调用**。无第二生产调用点。
- `createProbeRunner`：`probe-runner.js:17` 定义、`routes.js:6` import、`routes.js:12` **唯一构造点**。
- `faultsForAccount`：`faults.js:74` 定义、`routes.js:79` 只读返回（`:79 return { faults: faultsForAccount(...) }`）。
- `runProbe|deliverResult|checkArchivedAccounts|runner.`：仅 `probe-runner.js:23/:65/:81/:100/:125` 内部定义与 `return {…}` 导出，加 `human-actions.js:52` 注释、`http-get.js:11` 注释；**全 `src/` 无 `.runProbe(`／`.deliverResult(`／`runner.` 生产调用方**。
- `fill.json` seq 166 `depends` = `<no key>`；r4 时点基线 `fillback-m7-first-review-r4.md:184` 原文记载 `G-CAND-174: fill.depends=['B04','B08']  CSV@=['B04','B08']  OK=True` → 证明确由 r4 删除。

**判定**：(1) ✓ `未实现`；(2) ✓ 两处表述齐备；(3) ✓ `depends` 已删、状态不再为 `待依赖`；(4) ✓ 独立 grep 证实无其他生产调用方，与 二审 M7S-E02「生产调用链不实」结论一致。**残留字面说明**：该行确含 `待依赖`／`@B04`／`@B08` 三串，但仅出现在 `（2026-11-10 整改 r4 撤销「待依赖 @B04、@B08」）` 这一**带日期的撤销批注**内，语义是「否定该依赖」而非「仍以该依赖分类」；状态列 `未实现`、`depends` 已删、证据列明写「写入链无生产调用方」。据此判为更正记录，不构成残留依赖主张（见 §6 观察项 O1，交二审复核）。**E02 PASS**。

### E03 — `rule-table.md` seq 184（G-CAND-192，CSV 物理行 185）

**核法**：该行 `[6]` 实现位置、`[8]` 证据是否与 `fill.json` seq 184 `loc`／`ev` **逐字相等**；旧「局部已实现…是否需人工」措辞删除；`[9]`=`未实现`。

**实读证据**：本人写转义感知的管道单元格切分器，对 `[6]`／`[8]` 做三层比较：

| 列 | 管道原格 vs fill | 去首尾空格后 | 仅去 1 个标准填充空格后 | 长度 |
|---|---|---|---|---|
| `[6]` loc | `raw==fill → False` | `strip==fill → True` | `rm1pad==fill → True` | rt 260 / fill 258（差 2＝左1＋右1） |
| `[8]` ev  | `raw==fill → False` | `strip==fill → True` | `rm1pad==fill → True` | rt 469 / fill 467（差 2＝左1＋右1） |

**填充惯例全表统计**（196 行 × 列6/列8 = 392 个单元格）：`leading-space {1:392}`、`trailing-space {1:392}` —— 即**每一个**单元格都恰有 1 个前导＋1 个尾随空格，为 `| cell |` 的固有填充；seq 184 不异常。管道表原始格与 JSON 值不可能逐字节相等（否则全表 196 行无一能满足），故「逐字相等」只能、且必须按去除该固有填充后的**单元格内容**判定 → 结果为 True（内容逐字相等）。
- `[9]` = `未实现`，与 `fill.json` seq 184 `status=未实现`、CSV 行 185 状态列 `未实现` 一致。
- 旧措辞扫描：seq 184 行内含 `局部已实现`？**否**；`是否需人工`？**否**。
- 二审 M7S-E03 原指「第三本账仍留相反的旧交付说明」；现 `[6]` 起首 `部分交付：悬停前两要素数据派生已交付…第三要素常量缺陷…`，`[8]` 含 `结论：第三要素为 SourceButtons.vue:179 硬编码常量 manual:'已进入人工处理' 不读状态…按 BATCH_PLAN.md:245 段级最严整行记未实现…`，与 fill `ev` 同文。

**判定**：内容逐字相等（去固有填充）、旧措辞删除、`[9]`=`未实现`，三项齐备。**E03 PASS**。

### E04 — CSV 状态列四值精确

**核法**：(1) B03 121 行状态集 ⊆ `{已实现, 待依赖, 未实现, 不涉及}`；(2) 被剥离的后缀仍留在同一行（迁实现位置／证据列），`@Bxx` 行内可 grep —— 信息零丢失；(3) 三账**原值**（非前缀归一）逐行相等；(4) 四态计数 = 64 / 25 / 32 = 121。

**实读证据**（本人独立 `csv.reader`＋三账逐行比对脚本）：
- B03 121 G 行状态分布：`{'待依赖':25, '已实现':64, '未实现':32}`；四值子集=True；`不涉及/其它`=0；合计 121。
- 后缀零丢失：`待依赖` 行缺 `@Bxx` = **0**；`已实现` 行仍含「已验收」= **0**；非四值状态行 = **0**。后缀已迁入证据列末尾并以 `；` 连接，实样例（G-CAND-128 行 121）：`…；@B04、@B08（已交付渲染/交互，完整功能待该批落地）`。
- 三账**原值**逐行比对（121 G 行）：`121 行三账不等数 0`；全 196 行 `MISMATCH 0`，`fill` 与 `rule-table` 状态分布同为 `{'待依赖':43,'已实现':94,'未实现':59}`，fill 196 键、extra 0／missing 0。

**判定**：(1)(2)(3)(4) 全成立，四态 64/25/32 精确。**E04 PASS**。

---

## §3 B 组：整改有没有引出新账目错误（尤其误改别的批次）

### B1 — 非 B03 行零改动（给证明）

**核法**：只允许 B03 的 121 个 G 行变化；B02 22 行、B04—B11 占位行、SUP-01…15／REQ-D019-1…4 状态列不得变。派单另给等价不变量集：`未设定/未实现/未验收 ×393、B02 三分法 3/2/17、SUP-06 已实现、SUP-11/13 未实现`。

**实读证据**（对全部 555 数据行统计，不依赖 `git diff` 基线）：
- 四值 `{"已实现","待依赖","未实现","不涉及"}` 在 555 行中出现 **123** 次 = B03 的 121 G 行 ＋ **SUP-11／SUP-13 各 1**（两者状态本就为 `未实现`，正是派单不变量明示的例外，非 B03 G 行）。
- **非 B03 的 G 行携带四值状态数 = 0**（415 行：393 占位 ＋ 22 B02）。
- 393 占位行状态分布：`{'未设计/未实现/未验收':393}`，与不变量一致。
- B02 22 行粗分：`已实现` 3 ／ `待依赖` 2 ／ `未实现` 17 = **3/2/17**，与不变量一致；全部为带描述性后缀的原值（如 `未实现（整簇移交 B05-03；随 B05-03 收口回填）` ×10、`待依赖 @B04（…）` ×2 等），**无一行被归一化成四值** → 证 r4 的状态归一化脚本作用域恰为 B03 121 行。
- SUP/REQ 19 行逐行现值：`SUP-06=已实现/已验收`、`REQ-D019-2/-3=已实现/已验收`、`SUP-11/SUP-13=未实现`、其余 14 行 `未设计/未实现/未验收` —— 与 r4 时点基线（`fillback-m7-first-review-r4.md:158` O4 记载 3/2/14 分布）逐行相同，`状态被改: []`。
- `git status --short -- artifacts/` 另显示 `M artifacts/B02/fill.json`、`M artifacts/B02/rule-table.md`。**裁定**：两文件 mtime `2026-11-10 03:20`／`03:20`，比本轮 r4 窗口（fill 16:34、rule-table 16:36、CSV 16:36、report 16:39）早约 13 小时；`git diff -- artifacts/B02/fill.json artifacts/B02/rule-table.md` 含 r4 特征短语（`societies.js:37|recordTrusted404|probe-runner.js:51|§6.1(c)|撤销「待依赖`）计数 = **0**，diff 内容为 B02 自身 `loc`／`ev` 增量（konachan.js、managedAccounts 等），B02 CSV 状态亦未被归一化。故为**先于 r4 的在途状态、非 r4 引入的跨批改动**（见 §6 观察项 O2）。

**判定**：非 B03 行状态分布与派单不变量逐项吻合，B03 以外零四值化，SUP/REQ 零改动 → **B1 PASS**。

### B2 — `fill.json` 仅 seq 474/166 变化

**核法**：仅 seq 474、166 的 `status/loc/ev`（＋166 `depends` 删除）可变；其余 194 相对整改前（338314 B／`a316112d4470bff91c2ab4c885f4f9d7205edfe19296a582948f092485c67905`）零变化。

**基线可取得性（如实说明）**：r4 基线哈希由 `fillback-m7-first-review-r4.md:27/:64/:290`、`fillback-m7-second-review-r1.md:10`、`fillback-m7-remediation-r2.md:133` 四处一致记载；但基线**字节**不可得——`git log -- artifacts/B03/fill.json` 仅 2 个旧提交，`git show HEAD` 为 195924 B 的 M7 前版本（非 r4 时点），无 stash，全盘（含 `D:/tmp`、`C:/Users/24964`）无 ~338314 B 副本。故**无法做字面 byte-diff**；改以下最强等价验证，直击「误改别的记录」这一实质关切：

- **记录集守恒**：fill 196 键，`verify-batch-table.mjs B03` T6「196 键全部命中」／T7「已填行 id 全部对齐」PASS，extra 0／missing 0。
- **r4 新增措辞局部性**（在 196 条记录内全文搜）：`societies.js:37`／`:80-87`／`§6.1(c) 不成立`／`整行状态＝未实现` → 仅 seq **474**；`recordTrusted404（faults.js:24）唯一调用点`／`probe-runner.js:51`／`routes.js:79 是只读`／`撤销「待依赖` → 仅 seq **166**；`第三义务段未交付` → 仅 seq **184**（r2 既有口径，非 r4 新增，见 `fillback-m7-remediation-r2.md:25`）。无任何第 4 条记录沾染 r4 新增文字。
- **depends 守恒不变量**：`持有 depends 的记录集 == status=='待依赖' 的记录集`，两边各 **43**，`SET EQUAL = True`，`depends but NOT 待依赖 = []`、`待依赖 but NO depends = []`。seq 166（现 `未实现`）恰无 `depends`；43 个待依赖行的 `depends` 全部保留，无记录被误删／误加。
- **三账状态原值**：196 行 `fill vs rule-table 状态 mismatch = 0`；validator T4「原文逐字」／T5「状态与证据」／T6／T7 全 PASS（若任一无关记录被脚本改坏且未同步三账，必现 mismatch 或被 validator 拦下）。
- **LOC/EV 列与 rule-table 的 7 处差异已定性为 pre-existing**：`LOC norm1 差异 4` 行（473/482/486/492）全部同一模式——rule-table 将 `008_attribution_columns.sql` 缩写成 `008 迁移`；`EV norm1 差异 83` 行中 80 行是 `<br>`↔`\n` 格式差，余 3 行（191/195/491）为 `条件 ` 3 字插入或同一迁移缩写。**7 行均不含任何 r4 特征短语，且 r4 只改 rule-table 的 474/166/184 三行与 fill 的 474/166 两行**，故为 M4/M5 期固有文字差，非 r4 引入，且属 LOC/EV 列（E03 只约束 seq 184、三账原值相等只约束状态列），不在本轮四条范围。

**判定**：记录集、depends 集、r4 措辞作用域、三账状态、四道 validator 五重等价验证均成立，无「误改别的记录」证据 → **B2 PASS**（基线字节不可得见 §6 观察项 O3）。

### B3 — 守恒

- `git status --short -- src/ tests/`：M=32、??=64，合计 **96**（派单 96）。
- `src/`+`tests/` 最新 mtime：`2026-11-10 05:59:35.1420244000 src/web/main.js` ≤ 06:00。
- `find src tests -type f -size +20000c | wc -l` = **7**（`review.js` 28471、`decisions.test.js` 28223、`ArtistPanel.vue` 26590、`port-pool.test.js` 25027、`review-workbench.spec.js` 24699、`ReviewItem.vue` 21050、`refresh.test.js` 20060），未增加。
- **B3 PASS**。

### B4 — 报告自洽

- 权威节（`fillback-m7-report.md` §248—258）四值各出现 **1** 次：`21367835`=1、`32989081`=1、`e4926014`=1、`4c0c73db`=1；旧哈希 `7730d2ed`=0、`7f9e54f0`=0、`a316112d`=0、`386a7d94`=0；报告不自写整文件哈希 `c97a4afc`=0（正确）。`f5f6e327`=1，仅为 L216 已标注的 r2b 时点值（历史节 L26 声明 §A—§F/r2b/r3 为时点记录、终态以权威节为准），非矛盾块。
- 按其约定（删末行哈希行与尾部空行，对其余 payload 求 sha256，`b'\n'.join(...)+b'\n'`）：payload **40918 B**，sha256 **`4c0c73dbe6c6e903d8595b1dc84ad4dbf481fc1b923ec9657e4d3cb6d3df4e24`** —— 与 L258 自哈希逐字相等。
- **B4 PASS**。

---

## §4 C 组：全量回归（原始输出）

本人现跑，末行原样摘录：

```
=== verify-batch-plan ===            PASS V1–V7
=== verify-schedule ===              PASS S5 批次表与项数 / PASS S6 后发需求对应 — 19 条
                                     PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
=== verify-batch-table B03 ===       PASS T4 原文逐字 / PASS T5 状态与证据
                                     PASS T6 fill 键集合 — 196 键全部命中
                                     PASS T7 fill 行对齐 — 已填行 id 全部对齐
                                     统计：待依赖 43 / 已实现 94 / 未实现 59
                                     PASS BATCH-TABLE B03
=== verify-readers ===               PASS ZERO-READER keys=542
=== node --test ===                  ℹ tests 641 / ℹ suites 0 / ℹ pass 640 / ℹ fail 0
                                     ℹ cancelled 0 / ℹ skipped 1 / ℹ todo 0
                                     ℹ duration_ms 8460.213     NODE_EXIT=0
```

五道全绿，`verify-batch-table B03` 统计 `待依赖 43 / 已实现 94 / 未实现 59` 与派单预期一致，`node --test` 641/640/0/1 与基线一致。**C PASS**。

---

## §5 D 组：≥6 行回原件逐条核（实取 7 行，含 174/495/192 之外）

原件：`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`（536 行 list，按 `id` 取 `rule` 逐字）。7 行：4 已实现 + 3 待依赖，均非 174/495/192。已实现判「证据须证明所有义务段，非仅一段」；待依赖判「三条件：交付证据／生产调用链／确有他批 seq」。所引 spec 文件本人逐一 `find` 确认存在（`panel-shell`／`exception-filter`／`source-manager`／`fast-scroll`／`row-state`／`account-buttons-interaction`），所引源码文件存在。

| # | 行 | seq | 状态 | 原件义务段 vs 证据 | 三条件 | 判定 |
|---|---|---|---|---|---|---|
| 1 | G-CAND-126 | 119 | 已实现 | 原件 500px 覆盖／不改 #app 顶栏宽度／不重算列数锚点／关闭不重置／P/Y/D＋P1P2／G136 覆盖／不凭相似合并／不凭空生成。M5 回填列 义务①(乙+甲，附 `grep -rnE "offsetWidth\|clientWidth\|columnCount\|grid-template\|columns" src/web → 0 命中` 缺席可证) ②(乙) ③(乙+甲)；G557 PARTIAL_G136_CORRECTED 处理覆盖段；跨批引用登记至 B05/B10；用例 `panel-shell` 119/1004 文件在 | — | 多义务段（乙交付＋甲缺席）齐证，非单段；Grill 只读／未来 CSS 适配等明确非本轮交付项以跨批登记表示，合第 5 项单一表示 → PASS |
| 2 | G-CAND-170 | 163 | 已实现 | 原件核心「探活非免死金牌」：恢复后仅清当次故障／不加永久白名单／新 404 重入 F13／区分迟到结果／依 G174 合并／G175—179／G181。`loc`=`human-actions.js:7 decideAction`（normal 分支 :30 `plan 重置 pending 清零`）←`routes.js:39`；`ev`=`actions.test.js:105 '163 人工正常提交成功清除当次 open 故障、按既有规则落账（r2 / 172 同故障 ID）'`（seq 命名用例 6 例，该用例名 grep 命中 1 文件）＋全量绿 log | — | 本行自身交付面（normal 动作路径）由具名集成测试＋6 用例＋绿日志证明；其余子义务多为对 G174/G175—179/G181 的明确交叉引用，按第 5 项不在此行重复举证 → PASS（证据较紧凑，见 O4） |
| 3 | G-CAND-204 | 196 | 已实现 | 原件：清零自动退出异常筛选／可见结果区最上端一次性 3 秒提示／不滚首行不抢焦点不改勾选／不放右通知栏不建主待办／D002 恢复草稿。M5 回填 ①(乙 sticky top+`notice.durationMs`) ②(甲 0 scroll/focus/写请求) ③(甲 左侧局部元素) ④(乙 `leaveException`)；用例 `exception-filter` 192/196 文件在 | — | 4 段（乙+甲）齐证 → PASS |
| 4 | G-CAND-133 | 126 | 已实现 | 原件：屏幕居中独立模态／不悬第二浮层／侧栏保留／Esc 只关模态／焦点圈定／打开编辑不跳转不查新／保留增改标无效删除。M5 回填 ①(乙 flex 居中+fixed inset) ②(乙 侧栏不卸载+`:633` 暂停收起+Esc 阻断) ③(乙 遮罩+Tab 圈定) ④(甲 0 出网) ⑤(乙 真实端点)；用例 `source-manager` 126×3 文件在 | — | 5 段（乙+甲）齐证 → PASS |
| 5 | G-CAND-129 | 122 | 待依赖 @B04 | 原件快滚轨道／滑块比例长度／命中色值／名称排序首字母浮窗／状态文案统一。`ev` 明列 义务①—⑤ 与**三条件：(a) 滑块与文案映射已交付 (b) 生产链 ArtistPanel.vue:83-91 → FastScroll.vue:104-138、ArtistRow→RowStatus.vue:51-53 (c) tasks 数据归 B04（GM-223）**；`depends=['B04']`；跨批登记目标 seq 629(GM-223)｜B04 等；用例 `fast-scroll` 122/1007×5 文件在 | (a)✓ (b)✓ (c)✓ | PASS |
| 6 | G-CAND-130 | 123 | 待依赖 @B04 | 原件非错误进度文字可点进 S04 精准定位同一任务／不得拼猜路由／只导航不改任务。`ev` **三条件：(a) 入口已交付 (b) 生产链 ArtistRow.vue:40-44 → RowStatus.vue:54-64 → routes.js:29-32 (c) B04 注册 task 目标并下发任务标识**；`depends=['B04']`；目标 seq 1092(S04)｜B04；用例 `row-state` 123/1008 文件在 | (a)✓ (b)✓ (c)✓ | PASS |
| 7 | G-CAND-128 | 121 | 待依赖 @B04、@B08 | 原件多状态主行直显／错误文字复用 F13 同报错处理区／点击隔离。`ev` **三条件：(a) 渲染与点击已交付 (b) 生产链 ArtistPanel.vue:58-69 → ArtistRow.vue:40-44 → RowStatus.vue:54-64 → routes.js:29-32 (c) B04 产任务状态、B08 注册 F13 目标**；`depends=['B04','B08']`；目标 seq 1103(S10-2 F13 入口)｜B08；用例 `row-state` 121/1006 文件在 | (a)✓ (b)✓ (c)✓ | PASS |

**E04 后缀迁移在 D 行上的实证**：第 5—7 行 CSV 证据列末尾均为 `；@B04（已交付渲染/交互，完整功能待该批落地）`／`；@B04、@B08（…）`，状态列为裸 `待依赖` —— 后缀以 `；` 迁入证据列、`@Bxx` 行内可 grep，信息零丢失在行级再获确认。

**D PASS**（7/7，含 4 条已实现多义务段、3 条待依赖三条件）。

---

## §6 问题清单与观察项

**问题清单：0 条，无 `M7R5-E` 项。** 本轮未发现阻断项；四条二审发现全部改净，B1—B4 无新账目错误，C 全绿，D 7 行回原件成立。按派单格式「`M7R5-E01…` 带 `文件:行号` ＋ 原文要求／方案声称／实际 三列」——无条目可列。

非阻断**观察项**（不计入 FINAL 计数，交二审裁量）：

- **O1（E02 撤销批注字面）**：`artifacts/acceptance/G_需求到新实现_验收矩阵.csv:167` 证据列含 `（2026-11-10 整改 r4 撤销「待依赖 @B04、@B08」）`，字面命中「待依赖 @B04、@B08」。本人判为带日期的撤销更正记录（状态 `未实现`、`fill.json` seq 166 `depends` 已删、证据明写「写入链无生产调用方」），非残留依赖主张，故 E02 仍判 PASS。若二审采「字面零出现」口径，可要求改为不含该字面串的等价表述——但那将是措辞细化，不改变当前分类正确性。
- **O2（`M artifacts/B02/*` 先于 r4）**：`git status` 显示 B02 fill/rule-table 为 `M`，mtime `03:20` 早于 r4 窗口 `16:34—16:39` 约 13 小时，diff 含 r4 特征短语计数 0、B02 CSV 状态未四值化。判为非 r4 引入的在途改动；若二审以「`git diff -- artifacts/` 对 HEAD」为口径，这两文件会浮出，但不属本轮整改产物。
- **O3（r4 基线字节不可得）**：整改前 `fill.json` 338314 B／`a316112d…67905` 仅存哈希、无字节副本（HEAD 为 195924 B 的 M7 前版本，无 stash/快照）。B2 无法做字面 byte-diff，改以「记录集守恒＋depends⟺待依赖 集相等＋r4 措辞局部性＋三账状态零 mismatch＋T4/T5/T6/T7」五重等价验证替代，均为本人独立现跑。
- **O4（G-CAND-170 证据粒度）**：`artifacts/B03/fill.json` seq 163 证据较紧凑（1 具名集成测试＋6 seq 命名用例＋全量绿 log），其余子义务依赖对 G174/G175—179/G181 的交叉引用。按第 5 项「同一事实不得在多处重复表示」此为正解；且该行 r4 未改、属 M5/M6 两审已接受内容，不构成 r5 新账错误。
- **O5（7 处 LOC/EV 旧文字差）**：`rule-table.md` seq 473/482/486/492（`008 迁移` 缩写）、191/195（`条件 ` 3 字）、491（同迁移缩写）与 `fill.json` 有 pre-existing 文字差，另 80 行 EV 为 `<br>`↔`\n` 格式差；均不含 r4 短语、不在 E03(seq 184)／状态列原值比对范围，非本轮回归。

---

## §7 五项判据自证（逐条表态）

1. **功能完整**：本轮为记账审核非施工；已逐条核 121 G 行四态 64/25/32、196 行三账原值 `MISMATCH 0`、四条 C-gate 覆盖（1120 条／55 项／后发 19）、7 行回 `G_CURRENT_EFFECTIVE_CLEAN.json` 原件逐字核义务段，不丢 seq 覆盖；四条二审发现改净。勾选表本批 G 行状态口径与 §6 收口判据一致（收口另案逐行回填，本审核不冒充收口）。**成立**。
2. **模块化**：`find src tests -size +20000c` = 7（未增加）、`git status src/tests` = 96、最新 mtime ≤ 06:00、pre-commit 阈值未被绕过；`node --test` 641/640/0/1 绿，领域测试独立于 UI。**成立**。
3. **禁止补丁套补丁**：E01/E02 改判方向落回 §6.1／`BATCH_PLAN.md:245` 段级最严，E03 第三本账改回与 fill 一致的唯一口径，未用覆写／旁路／兼容层；r4 措辞局部性证明无第 4 条记录被装修补。**成立**。
4. **禁止给不存在的东西加判定**：`verify-readers.mjs` `PASS ZERO-READER keys=542`；E02 独立 grep 证实 `recordTrusted404` 仅 1 生产调用点、`createProbeRunner` 仅 1 构造点、`runProbe/deliverResult` 无生产调用方，未为不存在的调用链造判定。**成立**。
5. **必须留下良好的修改空间**：`depends ⟺ 待依赖` 集相等（43/43）保证单一表示；D 行 7 例交叉引用规则不重复举证（G-CAND-170 等）；四候选哈希在报告权威节各 1 次单处表示，自哈希按约定可复算；7 处旧文字差定性为 pre-existing，未牵动无关行。**成立**。

五项同时成立，且功能完整不与第 2—5 项相抵。

---

FINAL: PASS/0
