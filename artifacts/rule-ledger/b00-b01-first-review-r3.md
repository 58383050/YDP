# B00/B01 规则对照表与分批计划修订 一审报告（R3）

- 结论：**FIRST_REVIEW_PASS**（阻断 0 项；R2 的 FR-01…FR-04 四项全部闭合；本轮新增 2 项非阻断同步问题）
- 席位：一审（非 GPT，只读，独立会话；本轮除本报告外未改任何既有文件）
- 来源执行助手：ID 9；账号/模型：`custom:workbuddy-cn2` / `deepseek-v4.1-flash`
- 审核会话：`01a19f8a-6fe1-7698-b056-da63937c5f80`（记录 `C:\Users\24964\.codebuddy-accounts\codeg-team\workbuddy-cn2\projects\d-program files-tools-codeg-YDP\01a19f8a-6fe1-7698-b056-da63937c5f80.jsonl`；与 R1 `01a19ef7-…`、R2 `01a19f7d-…` 均不同）
- 日期：2026-11-03
- 判据顺序：用户 2026-11-03 R3 指令 → `_intake/extracted/R275_D018/` 原件 → `04_开发执行与验收/G_需求到新实现_验收矩阵.csv` → `09_需求补全与用户裁决/` → `ledger/rules.jsonl`（仅对照）
- 不作判据：`artifacts/B00/recheck*.md`、`artifacts/B01/recheck*.md`（作者自查）、`artifacts/B01/remap-proposal.md` 结论段
- 问题编号：本轮新号 `N-01…N-02`；R2 编号 `FR-01…FR-04` 沿用

## ① 结论

**FIRST_REVIEW_PASS** — 阻断 0 项。R2 唯一阻断 FR-01 已闭合：删字段后 `BATCH_SUMMARY.json` 不再承载任何构成信息，全仓无 `scope` 消费者，§2 为唯一权威且逐批构成与逐条归属全等。

## ② 哈希表（SHA256，本轮实测）

| 文件 | 本轮 | 与 R2 比对 |
|---|---|---|
| `ledger/BATCH_PLAN.md` | `bb3a45aad3e4b5268f26ccb956b1bedef05dfbff1d129dabc9f46918d0fddc2e` | 变（R2 `98d43ed…`） |
| `ledger/BATCH_PLAN.json` | `cbef51efbd8683aa6463ecde62d2c778aaae20be7082e8113da0d5a1bf4f371e` | **未变**（= R2 = R1） |
| `ledger/BATCH_PLAN.csv` | `eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9` | **未变** |
| `ledger/BATCH_SUMMARY.json` | `453885b1a593c0a06cb6d2255d5601a331f275efb028c301bdf4752adad3ed92` | 变（R2 `2344d9c…`） |
| `tools/export-batch-plan.mjs` | `22bc37684c302db0a8ec4196b755a2a37128b13d19669352e73631de586ef16a` | 变（R2 `f70c350…`） |
| `tools/verify-batch-plan.mjs` | `750ae2d2021ce7573e7975b7c5ce28a56d5a7c0df2ecb764e33fb2df30b74ce0` | **未变** |
| `tools/verify-batch-table.mjs` | `8c13bf841e9769efe2a7bb548b01fcca108333bcdbe75662cb6700cab5e161cf` | **未变** |
| `tools/export-batch-table.mjs` | `cc79f198d146bb524b1b27866989d7c79d8e7efe9a93021650c18c274cd05aee` | **未变** |
| `artifacts/B00/fill.json` | `446e966ec8ac536ce8e89412dc4ab841d0a474163a84811612364eddf202971d` | **未变** |
| `artifacts/B00/rule-table.md` | `f811a51d713cd239ef1f86ea44089fa376a1a1de0ca91942b58588354ebb191c` | **未变** |
| `artifacts/B01/fill.json` | `34f693954c1ccca3e6155a6ab16fb53d70f70daf7be8a28068004d1804f28baf` | 变（R2 `ccf387d…`） |
| `artifacts/B01/rule-table.md` | `3352c34604cb8d836a125cef6841be9e0b27eab141dd23840af041d6de8c9758` | 变（R2 `ed622b2…`） |
| `artifacts/B01/remap-proposal.md` | `8f6b491dcb939fa7474be2ad6f420bbcccd45185b728c68957b54c1cd28f4134` | **未变** |
| `ledger/README.md`（非本轮候选，仅用于 ④ 比对） | `b11139ac26b2680e3d681cfca8f5d581f103a5a36c555da0a6bf06cba7dd665e` | 未变 |

`BATCH_PLAN.json`/`.csv` 与 R2 哈希逐字节相同：本轮未动逐条归属；13 批 `records` 实测仍为 **17 / 10 / 75 / 196 / 315 / 153 / 76 / 52 / 24 / 5 / 19 / 16 / 162**（合计 1120），与 `BATCH_SUMMARY.json`、`verify-batch-plan.mjs` 输出三方一致。

## ③ R2 四项逐条闭合

### FR-01（原阻断）`BATCH_SUMMARY.json` 的 `scope` 与 §2 双权威 — **闭合**

按三项要求逐项验：

1. **是否真的只剩一个权威**（不只是"不再矛盾"）

| 检索位置 | 结果 |
|---|---|
| `tools/`（含 `export-batch-plan.mjs`、`verify-batch-plan.mjs`、`export/verify-batch-table.mjs`、`export-rule-ledger.mjs`） | **0 命中**，无 `scope` 读取、无写入 |
| `ledger/BATCH_SUMMARY.json` | 键集实测 `id,name,order,deps,modules,records,note`，**无 `scope`**；13 批中仅 B00/B04/B12 带 `note`，三条 `note` 均无条数（B00 只含 `E1-D012-01/02/03` 编号） |
| `ledger/BATCH_PLAN.md` | 仅 `:273` 一处，为审计行「…删除 `BATCH_SUMMARY.json` 的 `scope` 构成串；批次构成唯一权威为本文 §2」，是历史陈述、非第二份构成 |
| `AGENTS.md`、`ledger/README.md` | 无 `scope` 字样 |
| `artifacts/review-dispatch/b00-b01-first-review.md:13`、`artifacts/B01/recheck.md:24/38`、`artifacts/B01/recheck-r2.md:59/64` | 派单文档与作者自查文档的过期引用（见 N-02），不是消费者 |
| 其余命中 | 全部落在 `sources/`、`_intake/` 的无关字段（Vue `scopeId`、D 裁决的 `scope`、排除条目文件名） |

权威声明同时落在三处且口径一致：`BATCH_PLAN.md:8`「…（该文件只给批次清单与条数，构成以 §2 为准）」、`tools/export-batch-plan.mjs:30`「…本文件不再产出构成串」、`:166`「构成串不在此产出（唯一权威：ledger/BATCH_PLAN.md §2）」。**判：单权威成立。**

2. **V5 条数校验有没有变弱** — **没有**。`tools/verify-batch-plan.mjs:87-95` 只用到 `b.records`（与用 `plan.assignments` 重算的 `counts` 逐批比对）、`b.records===0` 空批检查、`total !== records.length` 合计检查；批次枚举走 `:36` 的 `summary.batches` id 集合、`:48` 的「批次必须在表内」。删除 `scope` 前后 V5 的判据集合完全相同（R2 已确认 V5 从不读 `scope`），条数仍由「逐条归属」独立重算，未被推导式校验替代。

3. **§2 是否仍逐批给出构成、且与逐条归属一致** — **是**。用独立脚本解析 `BATCH_PLAN.md:28-48` 的 13 行，逐项与 `BATCH_PLAN.json` 按 `file`/矩阵模块统计比对：

```
B00 md=17  构成和=17 实际=17 OK      B07 md=52  构成和=52 实际=52 OK
B01 md=10  构成和=10 实际=10 OK      B08 md=24  构成和=24 实际=24 OK
B02 md=75  构成和=75 实际=75 OK      B09 md=5   构成和=5  实际=5  OK
B03 md=196 构成和=196 实际=196 OK    B10 md=19  构成和=19 实际=19 OK
B04 md=315 构成和=315 实际=315 OK    B11 md=16  构成和=16 实际=16 OK
B05 md=153 构成和=153 实际=153 OK    B12 md=162 构成和=162 实际=162 OK
B06 md=76  构成和=76 实际=76 OK
```

要求点名的三批逐项命中：B02 `22+20+14+9+8+2=75`（实际 `G_CURRENT_EFFECTIVE_CLEAN(M03) 22 / GM_F03 20 / GM_F14 14 / DOMAIN_LOCKED 9 / S_CURRENT 8 / GENERAL 2`）、B03 `121+28+29+18=196`（`M02 121 / GM_F01 28 / GM_F02 29 / UI 18`）、B08 `5+1+1+1+16=24`（`M09 5 / GM_F13 1 / DOMAIN 1 / S 1 / GENERAL 16`）。其余 10 批同样逐项全等，无一处"总数对、分项错"。

**§2 是否可计算校验**：现状**不可**，但**不构成本轮新问题、也不是回归**——删除前 `scope` 同样不被任何工具读取，V5 从不看它；删除只是消掉一个从未被校验、且已发生漂移的副本，校验覆盖面未缩小。残余缺口（唯一权威无机器消费者）记入 **N-01**。

### FR-02（非阻断）`UI` 组名在 SUMMARY 中系统性消失 — **闭合**

`scope` 整体删除后该问题失去对象。UI 分布信息未丢失：`BATCH_PLAN.md:99-102` 仍写明「5 条按同编号 G 走第 1 级（M02 → B03）、32 条带 `decision_ref`、1 条 `DEFERRED` 归 B00」与「实际分布：**B03 18 / B04 4 / B05 15 / B00 1**，B10 不含 UI 条目」；实测 `UI_CHOICES_EFFECTIVE.json` 逐批为 `{B03:18, B04:4, B05:15, B00:1}`（合计 38），与文字全等。

### FR-03（非阻断）`scope` 丢失逐条编号括注与 PF/FS 分布 — **闭合**

- PF/FS 数字仍在：`BATCH_PLAN.md:95`（`status` 分布 `LOCKED 96 / REMOVED 15 / NO_GRILL 10`）、`:96`（`decision` 共 28 种取值）、`:222-226`（B12 出口条件按 96/15/10 分流 + FS 按 decision 判）；本轮 grep 复核三项均在，未随 `scope` 消失。
- 逐条编号括注：`scope` 里的 `DOMAIN 9（RUN-06、R09×5、G-108/109/110）`、`S 8（S03/S06/S08 系）` 等已随字段删除，但**可重建**：按 `file=DOMAIN_LOCKED.json & batch=B02` 过滤 `BATCH_PLAN.json` 得 `RUN-06 | R09-FRESH-01 | R09-CACHE-01 | R09-PORT-01 | R09-IMAGE-SHARED-03 | R09-DETAIL-BG-01 | G-CAND-108 | G-CAND-109 | G-CAND-110`（即 `R09×5` + `G-108/109/110`）；`S 8` 同理得 `S03-1/S03-2/S06/S08/S08-1/S08-2/S08-3/S08-3/Pixiv`。§4 的 64 行（`record:` 归属）实测 64 条、与 `plan` 的 `basis=record:` 64 条逐条一致，其中 GENERAL 28 行与 28 条映射逐条一致（V4 亦在校验）。**无可重建信息丢失。**
- `[选择]` 说明三条（B00/B04/B12）逐字保留在 `note`，与 R2 版 `scope` 中的 `[选择]` 段落同源，无改写丢项。

### FR-04（非阻断）1064 未登记移交 — **闭合**

`artifacts/B01/fill.json` 的 `notes[3]` 与 `artifacts/B01/rule-table.md:27` 同文案：「移交：seq 1064、1065 —源 B01 → 验收证据在 B05（M01 瀑布流 / UI 阶段）—B01 不得当作已验」；`rows` 仍 10 键（`536,1029,1037,1042,1060,1061,1062,1063,1064,1065`），两条状态仍「未实现」，无「已验」误述。沿用 R2 已认定的口径：该条属**验收落点移交**（1064/1065 是被移交的 GENERAL 规则本体，B05 内无对应单条目标规则），故不套 `BATCH_PLAN.md:216` 的「源 seq｜目标 seq｜批」三列；R2 对 1065 的同一处理已判不阻断，本轮 1064 采同一形式，口径一致。

## ④ 本轮新问题（均为非阻断，不影响结论）

### N-01（非阻断，性质为残余缺口而非本轮回归）唯一权威 §2 无机器校验，且现文本对朴素解析器不友好

- 事实：V1–V7 均不解析 `BATCH_PLAN.md` §2；`verify-batch-plan.mjs` 只校验 `records`/`deps`/`order`/`(seq,id,file)`。删 `scope` 前后这一覆盖面未变化（删掉的东西从未被校验），故不算回归。
- 附带实测：§2 的 B00 行 `DOMAIN 3（RUN-09/10/11）+ S10` 的 `+` 前无空格（其余行均为 ` + `）。按 `/\s\+\s/` 切分时该行被并成一段（`构成和` 算成 16）；改用 `+` 切分后该行正常（12+3+1+1=17，与 `records` 与实际归属三者相等）。即只是切分敏感性，不是数字错；但说明现文本距离「可机械计算」还差一步规范化。
- 判断：不影响本轮结论（13 批人工/脚本双算全等）；仅提示「唯一权威 = 一段无校验的散文表」这一事实，不要求本轮改。

### N-02（非阻断）存量文档仍按删字段前的结构描述交付物

- `ledger/README.md:14`：`BATCH_SUMMARY.json | 13 个批次的顺序、前置、规则数与构成` —— 该文件现只给顺序/前置/规则数，构成在 §2（`BATCH_PLAN.md:8` 已写明）。属指向性过期，不含任何构成数字，故不构成第二权威。
- `ledger/README.md:45`「账本（规则导出）与分批计划**各自两审通过**」与 `AGENTS.md` §7「已过两审」并存于 `BATCH_PLAN.md:271`「此前两审结论对 BATCH_PLAN 的适用范围作废」之后：审核状态文字未同步（AGENTS/README 未在本轮改动）。属状态描述滞后，不是构成冲突。
- `artifacts/review-dispatch/b00-b01-first-review.md:13`、`artifacts/B01/recheck.md:24/38`、`recheck-r2.md:59/64` 仍提问/描述 `scope`；均为派单与作者自查文档，不作判据。
- 判断：三处都只需文字同步，不影响本轮任何数字；**不升级为阻断**，何时同步由主控安排。

## ⑤ 复跑命令与末行

### 5.1 语法与导出（仓库内，两次连跑，产物逐字节稳定）

```
$ node --check tools/export-batch-plan.mjs
（无输出，exit=0）

$ node tools/export-batch-plan.mjs
records=1120 batches=13 unresolved=0
B00	  17	效力、结案与待决登记（不施工）
...
B12	 162	功能清单回扫
basis 分布 {"matrix":545,"file":475,"ref":36,"record":64}

$ node tools/export-batch-plan.mjs      # 第二次
records=1120 batches=13 unresolved=0
...
basis 分布 {"matrix":545,"file":475,"ref":36,"record":64}
```

两次连跑后三份产物 SHA256 与跑前完全相同（亦 = 仓库现值）：

```
ledger/BATCH_PLAN.json     cbef51efbd8683aa6463ecde62d2c778aaae20be7082e8113da0d5a1bf4f371e  （两次同）
ledger/BATCH_PLAN.csv      eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9  （两次同）
ledger/BATCH_SUMMARY.json  453885b1a593c0a06cb6d2255d5601a331f275efb028c301bdf4752adad3ed92  （两次同）
```

### 5.2 校验器

```
$ node tools/verify-batch-plan.mjs
记录 1120｜批次 13｜判断性归属 64
逐条归属指纹（sha256）：BATCH_PLAN.csv eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9
...
PASS V1–V7

$ node tools/verify-batch-table.mjs B00
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：不涉及 16 / 未实现 1
PASS BATCH-TABLE B00

$ node tools/verify-batch-table.mjs B01
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 9 / 不涉及 1
PASS BATCH-TABLE B01
```

（三个命令 exit=0；`verify-batch-plan` 打印的 `判断性归属 64` 与 §1「第 3 级 64 条」、§4 的 64 行一致。）

### 5.3 独立复核（不依赖作者的计数，脚本在 `D:\tmp\r275-r3\`，用后已删）

- 逐批构成解析：13 批 `规则数 = 构成各项之和 = 实际逐条数`，且每项与 `BATCH_PLAN.json` 按 `file`/矩阵模块统计全等（输出见 ③ FR-01 第 3 条）。
- §4 行数 64；各批 `{B00:5,B02:12,B04:10,B05:6,B06:5,B07:1,B08:17,B10:2,B11:6}`，GENERAL 28 行与 `plan` 的 `record:GENERAL_LOCKED.json` 28 条逐条一致。
- `BATCH_SUMMARY.json` 键集 `id,name,order,deps,modules,records,note`，`scope` 不存在。
- 跑完 `git status --porcelain` 与开审前完全一致（只有本轮之前的 6 个修改文件 + 未跟踪目录/报告），**复跑未写入任何差异**。

## ⑥ 未核验项（不影响本结论）

- `06_全局最终裁决与待核证据/00_G557_ARBITRATION_LOCKED.md` 正文：包内不存在（登记为排除项），只能核排除登记与重映射哈希；与 R1/R2 相同。
- R255/R256/R254/V5 的运行外壳与真实截图：包内按文件名 0 命中；1064/1065 的视觉基线与阻断解除仍属**不可核**，表内已写「属不可核，非已核通过」。
- 旧项目 947 份源码：包内 `old_implementation_files=0`；seq 1029 的「回旧源码核对」不可验，表内已声明未回源。
- 未重做 R1 已通过的 B00 17 条 / B01 10 条逐条原件核对：B00 两个文件哈希未变，R1 结论继续有效；B01 变动仅 `notes[3]` 与 `rule-table.md:27`（1064/1065 移交）已逐字复核，其余行未变。
- §2/§7.1 中「主题唯一指向」「B03/B04 不拆」等定性判断：本轮只核数字与构成，不重判主题归属（R1/R2 已判，且归属未变即哈希未变）。
- 作者是否同步更新 `artifacts/**/recheck*.md`：自查文档不作判据，未核。

---

**本轮唯一写入**：本报告。其余文件仅读取；导出的两个命令产物经 SHA256 前后比对未变；临时脚本目录 `D:\tmp\r275-r3` 已删除。
