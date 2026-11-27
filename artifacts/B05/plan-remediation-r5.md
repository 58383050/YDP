# B05 施工方案 · 整改 r5（只闭环一审 r5 的 1 条阻断 B05P-E01 / S06）

`MODE: 局部 Edit`（执行席位，非审核席）。判据＝项目最高要求五项原文（派单 §0 已逐字给出），PASS 须五项同时成立。本轮唯一判据源＝`artifacts/B05/plan-first-review-r5.md`（19609 B，末行 `FIRST_REVIEW: FAIL/1`）；格式照 `artifacts/B05/plan-remediation-r4.md`。

**受审对象**：`artifacts/B05/construction-plan.md`
- 改前：`142109 B` / SHA-256 `89236BA20BE76F62BF3CCAF977DCC8DB5E70F2071C0CEA664E6812BBFD58165E` / `wc -l 769`（纯 LF，`CRLF=0`）——与本轮开工前 `sha256sum` 复核一致，与派单逐字一致。
- 改后：`143224 B` / SHA-256 `484D5C4B9A28D89A9AFE5A732CBB8318FCD5A79A1DE034CC2BDF8A72EBFFE606` / `wc -l 769`（纯 LF，`CRLF=0`）。净 `+1115 B / +0 行`：**4 处均为单行内文本替换，不增删行、不改 §7 行数与 §9 里程碑条数**；改动全部落在 §3、§4、§7 既有章节。
- 仅 `MultiEdit` 局部替换（无整篇 `Write` 重写 construction-plan.md、无删章增章、无新建代码文件）；方案期零代码：`src/`＋`tests/` manifest 不变（见 §3 ③）。

**改动面与纪律（本轮实核）**：
- 只写 `artifacts/B05/construction-plan.md`（mtime `2026-11-15 16:10:56`，本轮唯一写）＋新建本报告。
- 禁改文件未动：`artifacts/B05/rule-table.md`（判定列 `（待填）` 612 处、SHA `b43b7d961d16f093…` / 102100 B，mtime `10:42:39`）、`src/`、`tests/`（manifest `de68bdd9…a36b60fe` 不变）、`ledger/`、`AGENTS.md`（mtime `10:05:36`）、`PLAYBOOK.md`（mtime `2026-11-14 21:51:22`）、判据源 `plan-first-review-r5.md`（mtime `15:55:23`）。上述 mtime 全部早于本轮 `16:10:56`。
- `git status` 全仓仍显示大量 `M`/`??`（B03/B04 施工期 `src`/`tests`/`ledger` 等），均为**本轮之前既有的工作区状态**：`src`＋`tests` 的 manifest 逐字节复算不变，故非本轮所致；本轮零代码、零账目变更。
- 不得顺手处理观察项 B05-N1…N9：本轮**未改**方案正文去迎合任何观察项（N1…N9 逐条「本轮不动／理由」见 §4）；未新增「判定层/校验层」机制；不 `git add/commit/tag`、不 build、不装包；不读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链、`05_`/`07_`/`08_`/`10_` 禁读目录。

---

## 1. B05P-E01 整改（改前 → 改后 → 依据）

> 命中位置用**改前行号**（＝一审 r5 受审候选 `89236BA2…` 的行号）。本轮 4 处均单行内替换、不改行号：`§3.1 :154`、`§3.3 :178`、`§4 :191`、`§7 685 :414`。

### 1.1 主改：§4 `:191` 017 迁移行（照 §6 diff 原文）

- **改前**：
  `| 017 | \`017_similarity.sql\` | M5 | \`similarity_cluster(id, artist_id, anchor_work_id, round_id)\`、\`similarity_cluster_member(cluster_id, work_id)\`、\`similarity_round(artist_id, round_id, status, completed_at)\` | 675—689、1041、1068 |`
  —— `similarity_cluster_member` 只有 `(cluster_id, work_id)` 两列，仅能表达成员关系，装不下两端身份／逐对结果／逐对完成状态；无恢复查询读面函数名。
- **改后**（逐字采用 `plan-first-review-r5.md §6` 的 `diff` 之 `+` 行）：
  `| 017 | \`017_similarity.sql\` | M5 | \`similarity_cluster(id, artist_id, anchor_work_id, round_id)\`、\`similarity_cluster_member(cluster_id, work_id, peer_work_id, pair_result, pair_state)\`（逐对完成事实：两端身份 \`work_id\`／\`peer_work_id\`、逐对结果 \`pair_result\`、逐对完成状态 \`pair_state\`；成员行后三列为 NULL，配对行填两端与结果；恢复查询唯一读面 \`SIM/REPO#listPairFacts(roundId)\`；不另建 \`similarity_pair\`）、\`similarity_round(artist_id, round_id, status, completed_at)\` | 675—689、1041、1068 |`
- **依据**：review §6 diff（唯一阻断 E01 的「改法方向」＝在 §4 017 行补齐承载列与恢复查询读面，仍单表、单一写者 `SIM/REPO`，不建 `similarity_pair` 第二套）；派单 §1「按 §6 给出的 diff 改」。承载列 `work_id`＋`peer_work_id`＋`pair_result`＋`pair_state` 与 `SIM/REPO#listPairFacts(roundId)` 指针查询唯一出口、「不建第二张 `similarity_pair` 表」三条要求全部落入该行。

### 1.2 三处一致化（派单 §1「同步保持三处一致」，各 1 处）

| # | 位置 | 改前 | 改后 | 依据 |
|---|---|---|---|---|
| ① | §3.1 `:154`（017 迁移文件摘要） | `\`similarity_cluster\` / \`_member\` / \`similarity_round\` 三表` | `… 三表＋\`_member\` 逐对列（\`work_id\`／\`peer_work_id\`／\`pair_result\`／\`pair_state\`）与恢复读面 \`SIM/REPO#listPairFacts(roundId)\`（同 §4 017 行）` | review §6「配套」：`§3.1（:154）017 行摘要同步为「三表＋逐对列」`；派单 §1「§3.1 `:154` 的 017 摘要句与 §4 行同步」 |
| ② | §3.3 `:178`（`similarity/repository.js` 登记件） | `…（接口／数据变化登记见 §4／§7 685），不把单作品布尔当逐对回执、不另建第二套逐对事实` —— 悬空指针「→ §4／§7 685」 | `逐对两端身份（\`work_id\`／\`peer_work_id\`）、逐对结果（\`pair_result\`）、逐对完成状态（\`pair_state\`）落 §4 017 行 \`similarity_cluster_member\` 扩展列，恢复查询／指针查询唯一出口 \`SIM/REPO#listPairFacts(roundId)\`，验收见 §7 685；不把单作品布尔当逐对回执、不另建 \`similarity_pair\` 第二套逐对事实` —— 指针改为实指（列名＋读面函数名＋验收行） | review §6 E01 红证据 3「`:178`…悬空指针」＋§6「配套」：`:178` 的「登记见 §4／§7 685」在 §4 补齐后即成实指；派单 §1「`:178`…改为实指向」。派单要求把空转指针一并改实，故本轮把列名与唯一出口写进本行，不只靠 §4 补齐 |
| ③ | §7 685 `:414`（验收项） | 落点 `\`SIM/PAIR:reuseAndPair\` + \`SIM/REPO\``；验法 `\`T/I/similarity-round.test.js::'685 逐对完成事实与恢复查询'\`` 无表可查 | 落点补 \`SIM/REPO#listPairFacts(roundId)\`（恢复查询唯一读面）；判法补列名与 \`listPairFacts(roundId)\` 按 \`pair_state\` 区分「簇内已算完」与「部分完成／重启续跑未完成」供 GM-302 复用；验法补「查 §4 017 行 \`similarity_cluster_member(work_id, peer_work_id, pair_result, pair_state)\` 与 \`SIM/REPO#listPairFacts(roundId)\`，断言两端身份／结果／状态及续跑复用」 | review §6 E01 红证据 1/4「§4 017 表无逐对事实列、\`'685 逐对完成事实与恢复查询'\` 无表可查、\`reuseAndPair\` 无法区分已算完/未完成，GM-302 不可验」；派单 §1「§7 685 的验收项要与新 schema 对得上」「\`T/I/similarity-round.test.js::'685 逐对复用与指针查询'\` 与 \`SIM/PAIR:reuseAndPair\` 这些可运行证据在方案里无落点」 |

**三处一致核对**：① `:154`、② `:178`、③ `:414` 三处所指列名集合均为 `{work_id, peer_work_id, pair_result, pair_state}`，恢复/指针查询唯一出口均为 `SIM/REPO#listPairFacts(roundId)`，且与 §4 `:191` 新 schema 逐字一致（单表 `similarity_cluster_member` 扩展、不另建 `similarity_pair`、成员行后三列 NULL／配对行填两端与结果）；`:178` 的「§4／§7 685」与 `:414` 的「§4 017 行」互相指得到实内容，不再空转。全文 `similarity_cluster_member(cluster_id, work_id)`（旧两列表述）残留 `0`（`grep` 实跑，见 §3 ⑥）；`SIM/REPO#listPairFacts(roundId)` 现于 `:154`、`:178`、`:191`、`:414` 四处出现，指向同一唯一出口，未新增第二套事实或第二张表。

### 1.3 依据汇总（不自行发挥）

- 唯一判据源：`plan-first-review-r5.md` §6 `B05P-E01`（FAIL/1 的唯一阻断）＋§6 `diff`；派单 §1 逐点（含「同步保持三处一致，否则下一轮会再判不完备」）。
- 本轮只改 E01 相关的表 schema 描述与其三处索引一致性，未动 `SIM/PAIR:reuseAndPair` 的算法语义（GM-302 复用、GM-304 续跑沿用 §8.6 既有表述），未新增判定层/校验层机制。
- review §6 注明 `:178`「在 §4 补齐后即成实指，不需再改」；派单 §1 明确要求把 `:178` 改为实指向，二者不冲突——本轮按更高优先级的**用户当前明确指令**（`AGENTS.md` §2 权威顺序第 1）把 `:178` 写成列名＋读面函数名的实指，而非仅靠 §4 补齐间接成立。

---

## 2. 五项最高要求逐项自证

1. **功能完整**：E01 的 685 乙段此前「无表可查」——\``'685 逐对完成事实与恢复查询'`\` 与 `SIM/PAIR:reuseAndPair` 的「复用已完成旧旧配对」（GM-302）无可运行证据。改后 §4 `:191` 给出 4 个逐对列＋`listPairFacts(roundId)` 唯一读面，§7 685 验法明确断言两端身份／结果／状态及续跑复用，`:178` 登记件指针改实；本批交付 seq 有可运行证据链。§7 `153/uniq 153`、§9 并集 `153`／重叠 `0` 均未变（不丢 seq 覆盖）。**本项成立**（E01 唯一阻断已闭环；勾选表逐行判终态按最高要求 1 第二段，不属本批）。
2. **模块化**：4 处均为 §3.1/§3.3/§4/§7 既有表格行内的单行替换，依赖单向（`web → /api → routes → 服务 → repository → db`）不变，领域仍为可脱离 UI 的纯 `.js`；`src`＋`tests` 未动，单文件体积机检不受影响（本轮零代码、无超限文件产出）。**本项成立**。
3. **禁止补丁套补丁**：逐对完成事实只在 017 `similarity_cluster_member` 一张表扩展承载，`SIM/REPO` 单一写者、`listPairFacts(roundId)` 唯一读面，明确「不另建 `similarity_pair`」；无覆写链、无旁路、无兼容层、无后置迁移修缮基线。**本项成立**。
4. **禁止给不存在的东西加判定、校验**：未新增判定层/校验层机制；新增列名是对**存在且已被 review 判缺失的**逐对事实的 schema 落地，`listPairFacts(roundId)` 有明确消费方（§7 685 验法、`reuseAndPair` 复用），非无调用方公开面；不写不可达分支、不为「以后可能」写回退。**本项成立**。
5. **必须留下良好的修改空间**：逐对事实 schema 的**唯一权威表示**在 §4 `:191` 一行，`:154`/`:178`/`:414` 三处为指向该行的索引（同 §4 017 行／§7 685），不是重复定义；`+0 行`、§7 153 行与 §9 六段计数未动，一个小改动只牵涉这 4 行。**本项成立**。

---

## 3. 自检实跑输出（本轮收工，原样粘贴）

**① §7 覆盖**（`node D:/tmp/b05-plan-check.cjs`）
```text
§7 rows(seq-首列)= 153 uniq= 153
子项计数 B05-01=53 B05-02=35 B05-03=18 B05-04=15 B05-05=15 B05-06=11 B05-07=3 B05-08=3 total= 153
MISSING_IN_PLAN 0 
EXTRA_IN_PLAN 0 
DUP 0 
SHORT_ROWS 0 
```

**② §9 六里程碑**（`node D:/tmp/b05-plan-milestones.cjs`）
```text
M1 claim=39 expand=39
M2 claim=25 expand=25
M3 claim=41 expand=41
M4 claim=18 expand=18
M5 claim=28 expand=28
M6 claim=2 expand=2
UNION 153 SUM_EXPAND 153
OVERLAP 0 
M_NOT_IN_S7 0 
S7_NOT_IN_M 0 
```

**③ `src`＋`tests` manifest**（`node D:/tmp/cand.cjs | head -1`）
```text
COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
```
（派单口径 `FILE=355 BYTES=23570`／`de68bdd92492252b…2a36b60fe` 与本跑 `COUNT=355` 同一计数、SHA 逐字相同。）

**④ `rule-table.md` 判定列未动**
```text
（待填）count=612
b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195 *artifacts/B05/rule-table.md
```
（612 ＝ 153×4；SHA `B43B7D96…`、尺寸 102100 B 与派单一致。）

**⑤ 受审对象终态**
```text
143224 artifacts/B05/construction-plan.md
484d5c4b9a28d89a9afe5a732cbb8318fcd5a79a1de034cc2bdf8a72ebffe606 *artifacts/B05/construction-plan.md
LINES=769 CRLF=0
```

**⑥ 残留/一致化扫描**（`grep -o … | wc -l`）
```text
接口／数据变化登记见 => 0
登记见 §4／§7 685 => 0
similarity_cluster_member(cluster_id, work_id) => 0      （旧两列表述已无）
```
（此项 `grep` 无命中返回码 1，属预期「残留为 0」，非报错。）

**⑦ 观察项 N1…N9 残留（证明未动方案正文去迎合）**（`grep -o … | wc -l`）
```text
platform/works/adapters => 1        （N1 路径笔误仍在）
无新增全选 => 1                     （N2 seq 662 用例名仍在）
dpy/repository.js...marker.js...computation.js => 1   （N3 调用列仍在）
高清缓存与正式下载共享归 => 1        （N4 §0 表述仍在）
两谓词互不等价 + 重启恢复 => 1       （N5 §14.3 表述仍在）
不新增实现 => 1                     （N8 §10.2 表述仍在）
日期单位与转换只在 => 1             （N7 单点表述仍在）
```
（N6 证据目录未列 `old-translation-repro.md`、N9 `:178` 指针空转：N9 与 E01 同源，已随 E01 §1.2②/③ 一并修好；N6 属证据目录清单，本轮未动、见 §4。）

---

## 4. 观察项 B05-N1…N9 逐条「本轮不动／理由」

> 派单 §2 硬约束：观察项不占本轮，只逐条写「本轮不动／理由」，**不许改方案正文去迎合**。以下 9 条本轮均未另作改动（N9 的 `:178`／§7 685 是本轮 E01 本身的整改对象，不是为迎合观察项而动）。

| # | 本轮不动 | 理由 |
|---|---|---|
| **B05-N1** | 本轮不动 | 适配器路径 `platform/works/adapters/*` 笔误（实仓 `platform/adapters/`）属 S03 整改的遗留观察项，与 E01（017 表逐对事实列）无关；按派单只闭环 E01，不夹带。残留 `=1`（§3 ⑦），证明未改。 |
| **B05-N2** | 本轮不动 | seq 662「无新增全选」与 seq 85「补齐全选」的用例名分工属 S02/S04 观察项，非本轮范围；并存的原件判断留待后续。残留 `=1`，证明未改。 |
| **B05-N3** | 本轮不动 | `dpy/repository.js` 调用列「`marker.js`、`computation.js`」与纯函数语义冲突属 S10 之前的存量观察项，与 E01 无关。残留 `=1`，证明未改。 |
| **B05-N4** | 本轮不动 | §0 待依赖「高清缓存与正式下载共享归 `@B06`」与 §7 704/705 表述张力属 S08/S09 观察项，不占本轮。残留 `=1`，证明未改。 |
| **B05-N5** | 本轮不动 | §14.3「两谓词互不等价 + 重启恢复」是否补回「切换回顶」属 S02 观察项，不占本轮。残留 `=1`，证明未改。 |
| **B05-N6** | 本轮不动 | §10.2 证据目录未列 `old-translation-repro.md` 属 S01 证据目录一致性观察项，与 E01 无关；本轮未向该清单增删任何行。 |
| **B05-N7** | 本轮不动 | 「日期单位与转换只在适配器输出侧单点定义」未点名单点载体属 S03 观察项，与 E01 无关。残留 `=1`，证明未改。 |
| **B05-N8** | 本轮不动 | §10.2「不新增实现」与 §7「补一行 `setSelection`」字面张力（r4 的 N13 未处理）属跨段措辞观察项，不占本轮。残留 `=1`，证明未改。 |
| **B05-N9** | 本轮不动（作为独立观察项） | N9 与 E01 同源、review §7 自述「E01 修好后自然消失」。本轮对 `:178` 改为实指向、§7 685 验法对齐新 schema，是**派单 §1「三处一致」明列的 E01 整改本身**，不是为迎合 N9 另作改动；N9 随 E01 闭环自然消解，故不单列处理、不计入 n。 |

---

## 5. 交付清单

- `artifacts/B05/construction-plan.md`：改后 `143224 B` / `484D5C4B…E606` / 769 行（4 处单行内替换，`§3.1 :154`、`§3.3 :178`、`§4 :191`、`§7 685 :414`）。
- `artifacts/B05/plan-remediation-r5.md`：本报告（新建）。
- 禁改：`rule-table.md` 判定列、`src/`、`tests/`、`ledger/`、`AGENTS.md`、`PLAYBOOK.md`、`plan-first-review-r5.md` 全部未动；不 `git add/commit/tag`、不 build、不装包。
- 本轮只闭环 1 条阻断：`B05P-E01`（S06 逐对完成事实 schema 落地 + 三处一致化）。观察项 N1…N9 逐条「本轮不动／理由」已列 §4，未改方案正文迎合。

FIX: 1/1
