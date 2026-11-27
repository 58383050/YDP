PLAN_CHANGE_REVIEW: PASS/0

# B05 方案范围变更 r2 · 一审（内容层 · 全量 · 第 1 轮）

判据 ＝ 项目最高要求（原文照抄，`AGENTS.md` 顶部）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

审查方式：只读（除本报告外零写入）；临时脚本与副本只落 `D:/tmp/`。审查时点：`2026-11-16 01:14—01:23`（本地）。

**报告落点说明（偏离派单路径，请主控裁定）**：派单指定 `artifacts/B05/plan-change-review-r2.md`，该路径已被「变更 r1 的一审 r2」占用（12094 B／`bcbb3a79f5473ff1…`／末行 `FIRST_REVIEW: PASS/0`），并被 `m1-first-review-r4.md:11/56/60/172`、`m1-second-review-r4.md:408` 按字节引用为证据。按 `AGENTS.md` §4.6「证据只增不改」，本轮**不覆盖**该文件，改落本文件（对象＋轮次显式命名）。若需统一命名，请主控裁定后由记录方迁移；本席不自行改写既有证据文件。

---

## 0. 候选与基线（可复算）

```text
$ sha256sum artifacts/B05/construction-plan.md artifacts/B05/plan-change-r2.md
1cab60988707a9be422fa47104a4c36b22fe6d6003a461c949db69498179f4d3  construction-plan.md  145257 B / 773 行
9b02069100ac543c58917bc1c2c35f36e3bec4bf0153097bc4aa1eb15b1841c6  plan-change-r2.md       7046 B

$ cd /d/tmp && cp recon-r1-after.md pc2-base.md && patch -p0 pc2-base.md < b05pc-r2-diff.txt
patching file pc2-base.md
$ wc -c pc2-base.md && sha256sum pc2-base.md
144652 pc2-base.md
ac78309efbd778e660d7cde1176eb7c52b54a3648eb6c69a254cc9783f044227  pc2-base.md

$ diff -u /d/tmp/pc2-base.md artifacts/B05/construction-plan.md | grep -c "^@@"
4
```

- 基线 `ac78309e…`／144652 B 与变更前登记值（`plan-change-review-r2.md:13`、`m1-first-review-r4.md:11`）**逐字节相同** → 可作「改前」权威对照。`artifacts/B05/` 在 git 中为未跟踪目录，无法用 git 取改前，故用「r1 审后基线 ＋ 当时补丁」重建（重建值与该轮审核记录互相印证，非自报）。
- 实际改动：**4 hunk／5 行**（`:336`、`:467`、`:527`、`:529`、`:577`），与提案 §3 表 5 行逐行对应；全文其余零字节变化（773 行不变）。

---

## 1. 事实链（1.1）

### 1.1.1 原方案是否真把「B05-R3 展示面」与「seq 41 译文四态 e2e」记在 M2 —— **成立**

改前原文（`/d/tmp/pc2-base.md`，与现方案行号相同）：

- `pc2-base.md:577`：`| B05-R3（标签展示面） | tests/e2e/waterfall/tag-display.spec.js（含 B05-R3） | M2 |`
- `pc2-base.md:527`（M2 出口）：`…卡片比例/8px 节奏/hover/右键/外链/黑名单/翻译四态 e2e+unit 绿；甲族 0 命中；B05-R3/R5 断言；单文件 count=0 |`

改后原文（现方案）：

- `construction-plan.md:577`：`| B05-R3（标签展示面） | …（含 B05-R3；变更 r2：M2 只留缺席反证，展示面与译文四态随本列归 M4） | M4 |`
- `construction-plan.md:527`：`…黑名单/翻译词典与端点可用性＋旧行为复现可跑；甲族 0 命中；B05-R5 断言；标签展示位缺席反证；单文件 count=0。（变更 r2：译文四态 e2e 与 B05-R3 展示面实体随 M4 详情标签区交付，本条件不列入 M2 出口。）`

提案 §3 的「改前」列（`翻译四态 e2e+unit 绿`、`B05-R3/R5 断言`、`| M2 |`）与基线逐字对上 → **提案所述冲突真实存在，不是叙述需要**。

### 1.1.2 M2 是否存在可承载标签展示的实体 —— **不存在（成立）**

- `src/web/waterfall/` 实列 11 文件（审查时点 01:20）：`BlacklistModal.vue`／`CardActions.vue`／`CardContextMenu.vue`／`ViewFilterControl.vue`／`WaterfallCard.vue`／`WaterfallMasonry.vue`／`WaterfallPage.vue`／`external-links.js`／`layout-model.js`／`preview-model.js`／`waterfall-model.js` —— 只有卡片／瀑布流／筛选／黑名单面，**无详情宿主、无预览工具条**。
- `grep -rn "PreviewToolbar" src/ tests/` → **0 命中**；仅方案登记：`construction-plan.md:275`（`PreviewDialog.vue`）、`:277`（`PreviewToolbar.vue`「详情标签区与外链…」）。
- M2 的标签侧证据本身就是「缺席反证」：`tests/e2e/waterfall/tag-display.spec.js:22`（`'41 保留原文'`）断言 `:37` `.img_detail_tag` count 0、`:38` `[data-testid^="tag-"]` count 0；`:74`（`'1040 标签展示位'`）断言 `:85` `.img_detail_tag, [class*="tag_type_"]` 0 命中。

### 1.1.3 M4 的定义是否真的含详情面 —— **含（成立）**

- `construction-plan.md:529`（M4 行）：产物 `PreviewDialog/PreviewImage/PreviewToolbar`、`preview-model.js`、`preview/` 3 文件…；出口含「详情标签展示与原站链接、标签中文译文四态（真实标签/成功/失败/选文不跳变）e2e 绿」。
- `construction-plan.md:277`：`| PreviewToolbar.vue | 详情标签区与外链、旋转按钮、下载悬停菜单 2/3/4、只下当前张 | 7100 |`
- §7 的 690—707 确有详情面消费点：`construction-plan.md:431`（seq 699 `WW/PVTB:downloadCurrent`）。
- 旁证：§1.2 接收行 B05-R3 的执行位置本就把 `WW/PVTB` 列为消费端（`construction-plan.md:46`）→ 改前「§10.3 记 M2」与 §1.2／§3.1 自相矛盾；本变更把该矛盾收成一处。

### 1.1.4 §10.3 是否还有其他行把 B05-R3／seq 41 展示段记在 M2 或他批 —— **无（未漏改）**

§10.3 全部行（`:568` 起，表体 `:572`—`:580`）：REQ-D019-1 断言 7/8 → M2＋M4；REQ-D019-4 → M4；REQ-D019-1 断言 9 → `@B06`；B05-R1 → M4；B05-R2 → M4；**B05-R3 → M4**；B05-R4 → M3；B05-R5 → M2（视觉基线，另一义务）；B05-R6 → M1。除 B05-R3 外无任何行涉及标签展示面或译文四态。

---

## 2. 判据是否被放宽（1.2 四问）

### 2.1 M2 的验收是否减少义务 —— **未放宽**

改后 M2 出口（`construction-plan.md:527`）三项＋四态 unit 的落点：

| 义务 | 改后要求的可运行证据 | 审查时点状态 |
|---|---|---|
| 标签展示位缺席反证 | `T/E/waterfall/tag-display.spec.js` 的 `'41 保留原文'`／`'1040 标签展示位'`（`:37/38/85` 全页 0 命中） | 在位 |
| 词典数据／端点可用性 | 同 spec `:27-32` 断言 `GET /api/waterfall/tag-cn` 200＋真实键形；端点 `src/server/waterfall/routes.js:91`；数据 `src/server/tag-cn.json` | 在位 |
| 旧行为复现 | `artifacts/B05/evidence/old-translation-repro.md`（冻结原件 L288—321 逐字节抽取、桩环境运行，§5 附复跑命令） | 在位 |
| 四态（unit） | `§7:336` 证据列仍列 `T/U/tag-cn.test.js::'41 翻译四态与选文不跳变'`；`§10.1:550` 单元层仍含「翻译四态」；M2 出口「产物测试绿」＋`§1.4:64` gate `node --test` 0 fail 兜住 | **实树 01:19 起缺失**（PC2-08） |

判断：出口行由「四态 e2e+unit 绿」改为「词典/端点可用性＋旧行为复现」，**删掉的是 M2 无实体可产出的那一段（四态 e2e），并在 M4 以同措辞补回**；四态 unit 仍由 §7 证据项＋产物测试绿＋批 gate 承载。故**方案文本层面义务未减**。须并列记录的两点：出口行不再点名「unit 绿」（PC2-05）；并行整改已把 unit 用例移除（PC2-08）——二者叠加会使 M2 在无四态证据时通过 M2 出口，须在 M2 收口前处置（不阻断本变更）。

### 2.2 G-CAND-46 延期到 M4 后是否保留强度 —— **保留（未放宽）**

原件原文（`ledger/rules.jsonl:41`，G-CAND-46）：「…先做旧翻译行为实机复现；**修复后以有真实标签、翻译成功、翻译失败、选择文本时不跳变的测试证据验收**…」。改后 M4 出口逐字列出四态（`construction-plan.md:529`「标签中文译文四态（真实标签/成功/失败/选文不跳变）e2e 绿」）。G-CAND-46 的验收单位是**批次**（B05），M4 属 B05，M6 出口（`:531`）仍做 B05-R1…R6 汇总复核 → 强度未降；且由「M2 声称的 e2e（无展示面）」变为「有展示面的 M4 e2e」，可实现性提高。

### 2.3 M4 出口是否新增同强度验收、且未吞掉 M2 缺口 —— **是**

`construction-plan.md:529` 出口新增「详情标签展示与原站链接、标签中文译文四态（…）e2e 绿」。M2 的缺口四处显名而非隐去：`:336`（seq 41 证据列附注）、`:527`（M2 出口附注「不列入 M2 出口」）、`:529`（M4 入口「变更 r2 由 M2 移入」）、`:577`（§10.3 三列）。

### 2.4 partial 缺段去向是否从「含糊」变「明确」 —— **是（属收紧）**

改前：M2 判 partial 只能写「→ M4」，而方案 §10.3 记 M2、§9 M2 出口要四态 e2e → 去向与方案互斥（这正是 `m2-first-review-r1.md:137`、`m2-seq-table.md:25` 记录的张力）。改后：四处一致记 M4，M2 只留缺席反证＋数据/端点/复现。把「方案说 M2、实际 M4」的双轨改成单轨，**不是把「未做」改成「不提」**。

---

## 3. 单一表示核对（1.3）

grep 全部命中逐条判（`artifacts/B05/construction-plan.md`）：

| 词 | 命中行 | 判定 |
|---|---|---|
| `B05-R3` | 46／336／467／527／529／577 | 46＝批级接收行（归属 B02、执行位 `WW/PVTB`／`WW/WC`，不含里程碑）；336／467＝跟随行附注→M4；527＝M2「不列入出口」；529＝M4 产物；577＝§10.3→M4。**无一处把展示面记在 M2** |
| `四态` | 336／527／529／550／577 | 336＝义务原文＋unit 证据；527＝「e2e 随 M4」；529＝M4 e2e；550＝单元层分层；577＝「随本列归 M4」。一致 |
| `seq 41`（字面） | 0 | 方案写作「41」；无独立短语可误判 |
| `1040` | 15／33／467／473／527／535 | 15／33／473／535＝覆盖索引与跟随行清单（1040 属 M2 seq 集，主落点 seq 2/6）；467＝附注「展示面实体随 M4」；527＝M2 seq 列表。无冲突 |
| `tag-display` | 46／336／341／467／577／713 | 46＝B05-R3 证据文件；336／467＝seq 41/1040 证据；341＝seq 51（M2，负向，另一义务）；577＝§10.3；713＝§14.2 文件预算。同一文件被 M2（缺席）与 M4（展示）先后使用，不构成双重判定 |
| `WW/PVTB` | 46／59／319／431／467／588 | 319＝seq 2 的 `tagHref` 落点（见 PC2-04）；431＝seq 699（M4）；467＝1040 次落点；余为方案登记 |

落点对账：提案 §3 表 5 行 ↔ 实际 diff 4 hunk／5 行，**逐行对上，无漏改、无多改、无改了不登记**（§0 diff 可复算）。

自计数句未失真（本次不新增/删除文件，diff 不触及）：`§1:16`「四域＝20 文件」、`§3.1:161`「合计服务端 21 文件（四新域 20 ＋ 既有 crawl 域拆出 1）」、`§6:257`「前端 22 文件」、`§14.2:713` `tag-display.spec.js` 行 —— 全部字节未变，计数仍自洽（9+1+4+4+3＝21）。

---

## 4. 发现（PC2-01 起）

| # | 位置 | 原文依据 | 问题 | 阻断 |
|---|---|---|---|---|
| PC2-01 | `plan-change-r2.md:22` | 「## 3. 落点（四处，均在 `artifacts/B05/construction-plan.md`）」 | 表内 5 行，标题写「四处」；同文 `:32` 已解释「5 行＝4 语义＋1 跟随」 | 否（措辞） |
| PC2-02 | `plan-change-r2.md:18`、`:44` | 「方案 L273 已登记该组件」 | `construction-plan.md:273` 实为 `TopBar.vue`；`PreviewToolbar` 在 `:277`。事实成立但锚点错 4 行（改前后行号一致，非漂移） | 否（方案本体无误；提案记录须更正） |
| PC2-03 | `plan-change-r2.md:19` | 「二审 `m2-second-review-r1.md` §2/§6 已据此判 partial」 | 该文档按 `HANDOFF.md` §0 属未授权来源伪二审（结论不作数）。以「二审」称之并作触发依据，会把非权威结论抬成事实来源 | 否（事实链已由基线文本＋代码独立成立；记录须改述为「线索」） |
| PC2-04 | `construction-plan.md:319` | 「2 ｜ `WW/LINK:sourceWorkHref` + `WW/PVTB:tagHref` ｜ …」 | 同一详情面的第三个消费段仍挂在 M2 的 seq 2 行且无 M4 附注；M2 出口「外链」未区分卡片级／详情级。`m2-seq-table.md:9` 已判 seq 2 partial→M4、M4 出口 `:529` 已含「原站链接」→ 判定不丢，但「义务归属一处表示」尚差这一处 | 否（非本次变更引入；建议主控决定是否补同型附注） |
| PC2-05 | `construction-plan.md:527` | 改后出口「翻译词典与端点可用性＋旧行为复现可跑」 | 删去「unit 绿」字样；单元四态仍由 `:336` 证据项、`:550` 分层、`§1.4` gate 兜住，但出口行不再点名 → 可被读成 M2 不要求四态 unit | 否（建议补回「四态 unit 绿」或在 `:336` 明标「unit 层」） |
| PC2-06 | `tests/e2e/waterfall/tag-display.spec.js:37/38/85` | 全页 0 命中断言 | 该 spec 是 M2 的永久回归用例；M4 建详情面后若 `PreviewDialog` 常挂（v-show）而非 `v-if`，此断言会误红。属 M4 施工约束，方案未写 | 否（M4 期核对） |
| PC2-07 | `plan-change-r2.md:49` | 「方案字节：改前 144652 B → 改后见落盘实测（主控记录）」 | 提案未落改后字节；实测 **145257 B**／`1cab6098…` | 否（记录缺项） |
| PC2-08 | `src/web/waterfall/tag-cn.js`、`tests/unit/waterfall/tag-cn.test.js` | `§7:336` 仍列 `T/U/tag-cn.test.js::'41 翻译四态与选文不跳变'`；`§9:527` 产物仍列 `tag-cn.js` | **审查窗口内（01:17—01:19）并行整改把这两个文件从树中移除**（`ls` 实列 `src/web/waterfall/` 11 件、`tests/unit/waterfall/` 6 件；`grep -rn "loadTagCN\|tagTextOf" src/ tests/` 0 命中）；`tag-display.spec.js:5` 注释仍指向该 unit 文件，`§7:336` 证据指针因此空转。属 M2 施工面（并行整改 r2 在跑），非本变更引入 | 否（对**本变更**不阻断；**M2 收口前必须恢复或按内容层改登记**，否则 seq 41 的四态证据只剩 M4 e2e） |

---

## 5. 四校验器实跑（末行原文）

```text
$ node tools/verify-batch-plan.mjs
PASS V1–V7                                        EXIT=0
$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）         EXIT=0
$ node tools/verify-batch-table.mjs B05
统计：（待填） 114 / 未实现 30 / 已实现 8 / 待依赖 1
PASS BATCH-TABLE B05                              EXIT=0
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=866                         EXIT=0
```

- `verify-readers` 本轮两次实跑：01:19 前 `keys=867`、01:21 后 `keys=866`，**均 PASS**；差值来自并行整改的 `src` 改动（PC2-08 同源），与本次方案变更无关。
- 20 KB 钩子：`.md` 不在 `pre-commit` 扩展名白名单内；本变更 diff 只含 `.md` 5 行、未引入代码文件 → 不适用，无新增超限面。

---

## 6. 自检

- **只读**：除本报告外未改任何文件。`D:/tmp/` 只写 `pc2-base.md`（基线重建副本）与 `pc2-change.diff`（diff 副本）。审查前后方案 sha 均为 `1cab6098…`／145257 B；提案 7046 B 未改；账目未动（`rule-table.md`／`fill.json` mtime 22:06，非本窗口）。
- **逐项覆盖**：1.1 四问（§1.1.1—1.1.4）／1.2 四问（§2.1—2.4）／1.3 三问（§3 grep 表＋落点对账＋自计数）／1.4 三问（校验器见 §5；20 KB 见 §5；「以后可能」预建：变更未新增任何文件或组件，M4 出口引用的 `PreviewToolbar`／`external-links` 均为方案既有 → 无预建）。全部已判。
- **未做**：G 行终态复判（按最高要求 1 第二段，B00—B12 全完工后一次性执行）；M2 交付判定（属 M2 一审，不在本变更范围）。
- **未采信**：`m2-second-review-r1.md` 的结论（伪二审），只把其 §2 线索当线索，并用基线文本＋代码独立复核（PC2-03）。
- **落点命名偏离**：见文首说明（未覆盖被引用的 `plan-change-review-r2.md`）。
- **并发改动**：审查窗口内 `src/`／`tests/` 有并行整改写入（01:17—01:19，含 `tag-cn.js` 与 unit 用例移除），本报告对代码侧的陈述均标时点（PC2-08），不代表该树状态稳定。
- **判定纪律**：阻断项 0（无「事实不成立」「判据被放宽」「双重表示」「与原件冲突」）；PC2-01—08 均为记录／措辞／施工面事项，按纪律不阻断，但 PC2-02／PC2-03／PC2-05／PC2-08 建议在提案归档与 M2 收口前处置。
