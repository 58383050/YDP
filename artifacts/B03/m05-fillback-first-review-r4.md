# B03 M5 账目回填 · 一审 r4（复核整改 r3，独立只读审核）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部，2026-11-04 定）：**1 功能完整**（本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的原始 grill 勾选表行全部勾满；项目工作副本逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4 与 G 行同为收口判据）；**2 模块化**（依赖单向，职责分层，领域可脱离 UI 测试）；**3 禁止补丁套补丁**（同一业务规则只有一个权威实现，不用覆写、旁路、兼容层，不用后置迁移修缮基线）；**4 禁止给不存在的东西加判定、校验**；**5 必须留下良好的修改空间**（一个小改动不能牵涉太多更改；同一事实不得在多处重复表示）。功能完整与第 2—5 项并列；审核 PASS 需五项同时成立。

**本轮性质**：本任务（M5 账目回填）的锁定一审，续 r1→r2→r3 同一会话。r1 `FAIL/1`（F1-E01 裸行号锚）、r2 `PASS/0`、r3 `PASS/0`（O1—O3 不阻断）；二审 r2 `FAIL/3`（SR4-E01…E03，报告 `artifacts/B03/m05-fillback-second-review-r2.md`）。作者交整改 r3 报告 `artifacts/B03/m05-fillback-fix-report-r3.md`、改前快照 `snapshots/fill-pre-fbfix-r3.json` / `snapshots/csv-pre-fbfix-r3.csv`、改账脚本 `artifacts/B03/_fbfix-r3_apply.py`。本轮按派单只复核四项：SR4-E01 watcher 机制与二审转述更正、SR4-E02 两行 loc 与 14 行 depends、SR4-E03 独立原始字节 diff 与结构、守恒与机检四支；r1/r2/r3 已通过的段（哈希链／51 行判定／44 行计数／B02 行／字面锚）以 diff 守恒复验未被波及，不重开全文逐条判定。

**只读声明**：本会话未改动 `src/**`、`tests/**`、`ledger/**`、`sources/**`、`tools/**` 及任何现件；唯一写入本文件。全部探针在 `D:/tmp/` 与隔离目录 `D:/tmp/r4_sim/`、`D:/tmp/r4_exp/` 运行，只做字节比对、只读复算与沙箱重放；四个 `verify-*.mjs` 源码写调用（`writeFileSync|appendFileSync|mkdirSync|rmSync|unlinkSync|createWriteStream`）本轮 Grep 命中 **0**，机检只读。**不采信整改报告自述，不以 r1/r2/r3 PASS 段替代本轮实测；所有数字均为写报告前末次复跑的当前盘面值。**

**结论速览**：二审 SR4-E01…E03 三项逐条实测闭合——E01 实读 `ArtistPanel.vue:300-313 / :612-622` 确认「`exceptionOrder` :307 同长度早退；`entries.length` 仅 `measure`」，改正后 loc 与源码、二审原文一致，作者登记的「派单转述偏差」按源码处理正确、模拟四例复现；E02 seq 579/551 两行 loc 收窄回 `path-config.js:79`（`history.push(c.backupDir)`）与 `test:64`（仅断言旧路径存在）所能支撑的事实，14 行 `@Bxx == depends` 14/14、ev 零触碰、12 行零变动；E03 CSV 对 `csv-pre-fbfix-r2.csv` 的原始字节 diff **恰 4 行**（187/195/508/514），`G-CAND-136`（split 索引 129）已逐字节恢复，r3 O2 由此解除。守恒 196 键 / 分布 82-44-70 / 对 r3 快照变更恰 `loc×4`、对 r2 快照累计 26 字段（ev×4＋loc×18＋status×4）；沙箱重放 `_fbfix-r3_apply.py` 与派生表隔离重生成均逐字节相等于现件；四支机检末行全 PASS。五项同时成立，**无新增阻断**；两项观察 O1/O2 不阻断，交主控排期。

---

## §0 送审件与快照哈希链（写报告前末次实测，非采信报告）

`D:/tmp/r4_core.py` §A、`D:/tmp/r4_final_hash.py` 逐文件 SHA-256（列前 16 位）＋字节数：

| 件 | 字节 | SHA-256(前16) | 说明 |
|---|---:|---|---|
| `artifacts/B03/fill.json`（现件） | 335629 | `5b3ad05d82b6499a` | 与整改报告 §0 改后值一致 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（现件） | 279513 | `e237c998cc8788a9` | 同上 |
| `artifacts/B03/rule-table.md`（派生，现件） | 504279 | `ffcbb91fe10e7ecd` | 同上；隔离重生成逐字节相等 |
| `snapshots/fill-pre-fbfix-r3.json` | 334920 | `39a92902b2757b98` | r3 改前态＝r3 候选（一审 r3 所审）；整改报告 §0「改前」同哈希，未被改写 |
| `snapshots/csv-pre-fbfix-r3.csv` | 278659 | `7cedcd990c0c0b0d` | 同上 |
| `snapshots/fill-pre-fbfix-r2.json` | 330641 | `f630b6223cbf8052` | r2 候选（二审 r1 所审），未改写 |
| `snapshots/csv-pre-fbfix-r2.csv` | 277458 | `3019ae5af6dc48e5` | **SR4-E03 指定对表基线**，未改写 |
| `artifacts/B03/m05-fillback-second-review-r2.md` | 3601 | `01bd270fb28b2019` | 本轮对表依据（FAIL/3，SR4-E01…E03） |
| `artifacts/B03/m05-fillback-fix-report-r3.md` | 5239 | `83307914dd7e6a1a` | 整改报告 |
| `artifacts/B03/_fbfix-r3_apply.py` | 5761 | `87d8512af5bd2254` | 改账脚本（含断言、支持续跑） |

四代链（每代改前基线即上一候选，全链哈希未被改写）：

- fill：`e71b05a1`（r1 候选）→ `f630b622`（r2 候选／二审 r1 所审）→ `39a92902`（r3 候选／一审 r3 所审）→ `5b3ad05d`（现件）
- CSV：`3019ae5a`（r2 候选／SR4-E03 基线）→ `7cedcd99`（r3 候选／二审 r2 所审）→ `e237c998`（现件）
- 派生表：`fc6786a6` → `e3c8d531`（r3 候选）→ `ffcbb91f`（现件）

整改报告 §0 三组「改前／改后」哈希与字节数（fill `39a92902…`/334920→`5b3ad05d…`/335629；CSV `7cedcd99…`/278659→`e237c998…`/279513；rule-table `e3c8d531…`/503570→`ffcbb91f…`/504279）与实测逐项吻合。二审 r2 第 58 行自述候选哈希 `39a92902…`／`7cedcd99…`／`e3c8d531…` 恰为 r3 快照态，链连续。

---

## §1 SR4-E01：watcher 机制实读与二审转述更正

### 1.1 源码独立复测（本轮直接读 `ArtistPanel.vue`，不采信任何报告自述）

| 二审断言 | 本轮实测定位 | 结果 |
|---|---|---|
| `entries.length` watcher 只 `measure`、无早退 | `:300-302` `'entries.length'() { this.$nextTick(this.measure); }` | ✓ 仅 measure，无 return、无锚定 |
| 真正早退在 `exceptionOrder`，条件 `next.length === before.length` | `:305-313`，`:307` `if (before.length === 0 \|\| next.length === before.length) return;` | ✓ 同长度变化即早退 |
| 长度变化走 `focusNextException`（非早退） | `:312` `this.focusNextException(before, next);` | ✓ |
| `viewingArtistId` 覆盖刚退出者 | `:612-622`，`:613-614` `before.includes(this.ui.viewingArtistId) ? this.ui.viewingArtistId : before.find(…)` | ✓ 反例可复现 |

`D:/tmp/r4_core.py` §G 按 `:305-313`＋`:612-622` 逐句沙箱模拟（Python 等价重放，非运行前端）：

```text
[1,2,3]→[1,3,4]                 : early-return at :307，不定位
[1,2,3]→[1,2,3,4]              : focusNextException → scroll 1（调用定位）
[1,2,3]→[1,3]  viewingArtistId=1: focusNextException → scroll 1（二审第一反例复现）
[1,2,3]→[1,3]  viewingArtistId=None: focusNextException → scroll 3
```

四例与二审 r2 第 12—17 行实测逐字一致：`[1,3,4]` 不定位（同长早退）、`[1,2,3,4]` 调用定位（长度增长）、移除 2 后 `viewingArtistId=1` 定位 1 而非相邻的 3。源码事实确认「增长早退」不存在、早退只在 `exceptionOrder :307` 同长度变化。

### 1.2 改正后 loc 对表

| seq | 改正前（r3 候选）错误措辞 | 改正后（现件） | 守恒 |
|---|---|---|---|
| 186 | 「②`entries.length` watcher（:300-302）长度变化即早退，列表增长时不重新锚定当前待办画师」 | 「②真实机制（r3 实读源码改正）：锚定入口 `exceptionOrder`（:305-313）在 :307 同长度变化即早退——成员更换 `[1,2,3]→[1,3,4]` 不定位；`entries.length`（:300-302）仅调 `measure`、不含锚定逻辑；长度增长 `[1,2,3]→[1,2,3,4]` 走 `focusNextException`…」 | ev 未动 ✓／status 未实现→未实现 ✓／depends None ✓／`——` 前基段未动 ✓／r3 实读源码改正标记 ✓ |
| 194 | 「②列表增长时 watcher 早退不锚定」 | 同口径改正（`:307` 同长度早退、measure-only、`[1,2,3,4]` 走 `focusNextException`） | 同上 ✓ |

两行 loc 均保留「整行判未实现」结论不变，只把第二个反例的机制描述改正为与源码一致；`fill.json` 现件残留错误措辞复扫：增长早退 **0**、列表增长时不重新锚定 **0**；唯一 `长度变化即早退` 命中 1 处，位于改正后句子内描述 `exceptionOrder :307` 同长度变化，**属准确表述、非残留**（`D:/tmp/r4_textscan_out.txt`）。CSV 的 G-CAND-194/202 c7 同源等于 `fill.loc`、c9 追加「回填整改 r3：机制描述改正」；派生表 `rule-table.md` 两行含 `r3 实读源码改正` 标记（×2）。

### 1.3 二审转述偏差更正（派单 vs 二审原文）

派单复核范围第 1 项写「`[1,2,3]→[1,3,4]` / `[1,2,3]→[1,2,3,4]` 均不定位」。但二审 r2 报告原文（第 12—14 行）为「`[1,2,3] → [1,3,4]`：不调用定位；`[1,2,3] → [1,2,3,4]`：调用定位」，且源码 `:307` 早退条件只命中等长变化——长度增长必然落入 `:312` `focusNextException`。整改报告 §1 第 23 行**如实登记此偏差**，按源码与二审原文写入（未采用「均不定位」），并在 186/194 loc 明写「长度增长 `[1,2,3]→[1,2,3,4]` 走 `focusNextException`（二审实跑『调用定位』）」。本轮独立复测（§1.1 模拟第二例）确认该处理正确：**不属越权改写判据，恰是拒绝把不存在的事实写进账目**。SR4-E01 闭合。

---

## §2 SR4-E02：seq 579/551 loc 收窄与 14 行 depends 逐行对表

### 2.1 两行 loc 实读对表（与 ev、源码、测试三方核对）

- **seq 579**：现件 loc 由「既有备份记录保留可查」改为「旧备份目录字符串留存可查（`path-config.js:79` 仅把旧 `backupDir` 字符串推入 `backupHistory`；`:64` 仅测旧路径存在性）」。本轮实读 `path-config.js:79` 确为 `history.push(c.backupDir);`（只推旧目录字符串，不落备份记录）；`tests/integration/library/path-config.test.js:64` 为 `assert.ok(after.backupHistory.includes(oldBackup));`（只断言旧路径字符串在列）。测试标题虽写「既有备份记录保留可查」，但断言仅路径成员关系——**ev 限定「备份记录保留验证未落地」成立，改正后 loc 不夸大**。「既有备份记录保留可查」现件 loc 不再出现（实测 True）。
- **seq 551**：现件 loc 由「待依赖 @B04：账号管理面与抓取侧证据。」收窄为「待依赖 @B04：抓取遍历数量比对证据。」。`账号管理面` 不再出现（实测 True）；与 ev「统一管理入口已交付、B04 承接抓取遍历数量比对」一致，未凭 `@B04` 扩写新交付面。

两行 `——` 前基段、`ev`、`status`（待依赖→待依赖）、`depends`（`['B04']`／`['B07']`）均未动（§C）。

### 2.2 14 行 STEP 补句复扫（`D:/tmp/r4_core.py` §D）

以 44 行 `status=='待依赖'` 为全集、脚本 `STEP` 14 行为核对集：

- 44/44 行 `loc` 含「已交付」；14 行补句 `@Bxx` 集合与各行 `depends` 数组（归一化为 `@Bxx` 后）**14/14 全等**（差异 `[]`）。
- 14 行 `ev` 相对 r3 快照 **14/14 零触碰**；`——` 前基段 14/14 未动。
- 12 行 loc 与 r3 快照**逐字节相同**（`544/545/553/576/580/582/583/587/1005/1006/1007/1008`）；仅 `551/579` 两行因本项整改变动——与整改报告 §1「其余 12 行零触碰」一致。
- 复扫未发现其余 12 行有新造事实（沿用一审 r3 §2 的逐行摘录核对，diff 守恒表明未被波及）。

SR4-E02 闭合。

---

## §3 SR4-E03：CSV 原始字节 diff 独立复算与结构

`D:/tmp/r4_core.py` §E：以 `csv-pre-fbfix-r2.csv`（`3019ae5a…`）为指定基线，对现件 CSV（`e237c998…`）做**原始字节**逐行 `split(b'\r\n')` 比对（非解析后比对）：

```text
RAW DIFF vs pre2 idx [186, 194, 507, 513]   count 4
  idx 186 → 1-based 187  G-CAND-194
  idx 194 → 1-based 195  G-CAND-202
  idx 507 → 1-based 508  G-CAND-528
  idx 513 → 1-based 514  G-CAND-534
line[129] == pre2[129]  True    ← G-CAND-136 原始字节已恢复
line[129] == pre3[129]  False   ← r3 候选此处为过度转义版
line[130] == pre2[130]  True
non-diff lines byte identical to pre2  True（其余 552 行逐字节相同）
B02 found 22 byte identical  True
```

- 原始字节 diff **恰 4 行**，即 187/195/508/514，与整改报告 §1「恰 4 行」、二审要求「其余行逐字节相同」一致。**r3 观察 O2（5 行 vs 4 行）由此解除**——多出的 `G-CAND-136`（split 索引 129）证据字段已由脚本从 `csv-pre-fbfix-r2.csv` 逐字节恢复，解析单元格本就与基线相同（实测 `G-CAND-136 parsed cells == pre2 True`）。二审「0-based 130」与脚本「129」差 1 系含表头计数口径，以字节实测为准，整改报告 §1 已登记，不影响结论。
- 解析后逐格 diff 同为 4 行，变更列 `[6,8,9]`（c7 实现位置／c9 实际证据／c10 状态），与原始字节 diff 行集一致。
- 结构：UTF-8 BOM ✓、CRLF 556、裸 LF 0、556 行 × 10 列、3 份 line array 均 557 且末元素为空（`b''`）；表头与 r1/r3 一致。

SR4-E03 闭合。

---

## §4 结构守恒、沙箱重放、派生表与机检四支

### 4.1 fill 守恒（两路独立复算，写报告前末次复跑）

`D:/tmp/r4_core.py` §B：

- 现件 vs `fill-pre-fbfix-r3.json`：**196 键、键集相等**；字段全集 `{depends, ev, id, loc, plan, status}`；变更字段恰 **4 = loc×4**；变更对恰 `[('186','loc'), ('194','loc'), ('551','loc'), ('579','loc')]`；**非 loc 变更 `[]`**。
- 状态分布 **已实现 82 / 待依赖 44 / 未实现 70**（与 `verify-batch-table.mjs` 统计行逐字一致）。
- 现件 vs `fill-pre-fbfix-r2.json`（累计到 r2 候选）：变更 26 字段 = `ev×4 + loc×18 + status×4`，与一审 r3 §3.1 一致——本轮 4 行 loc 改动叠加在既有 18 行 loc 之上，未回撤、未重复计数。

### 4.2 沙箱重放改账脚本（`D:/tmp/r4_sim.py`）

在 `D:/tmp/r4_sim/` 复制 r3 快照为「现件」＋快照、复制 `_fbfix-r3_apply.py`，以该目录为 cwd 运行：

```text
SCRIPT returncode 0  stdout: OK
SIM fill.json  5b3ad05d82b6499a / 335629 == ACT 5b3ad05d82b6499a / 335629  True
SIM CSV        e237c998cc8788a9 / 279513 == ACT e237c998cc8788a9 / 279513  True
SIM keys 196  changed 4 {'loc': 4}  DIST 待依赖 44 / 已实现 82 / 未实现 70
```

现件**完全由留存脚本从 r3 快照确定性产出**，无隐藏写入、无第二套文本；脚本内 `raw != pre_r3` 续跑安全断言（变更对恰 4 行 loc）与 CSV `clines[129].startswith(b'G-CAND-136,')`、`clines[129] = pre2[129]` 字节恢复路径均经实测复现。

### 4.3 派生表隔离重生成（`D:/tmp/r4_exp.py`）

隔离目录复制 `ledger/BATCH_PLAN.json`、`ledger/rules.jsonl`、`artifacts/B03/fill.json`、`tools/export-batch-table.mjs`，运行 `node tools/export-batch-table.mjs B03` → `B03：196 条，已判定 196，未判定 0`；产物 `ffcbb91fe10e7ecd / 504279` 与现件逐字节相等（`equals True`）。派生表含 `r3 实读源码改正` ×2、`字符串留存可查`、`抓取遍历数量比对证据`；派生链 `fill → rule-table` 单向、由既有工具生成、未手写。

### 4.4 机检四支末行（本轮实跑，`D:/tmp/r4_machine.mjs`，ESM）

```text
node tools/verify-batch-plan.mjs        → PASS V1–V7
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03   → 统计：待依赖 44 / 已实现 82 / 未实现 70；PASS BATCH-TABLE B03
node tools/verify-readers.mjs           → ZERO_READER 0 / TEST_ONLY 87 / 通过 455；PASS ZERO-READER keys=542
```

末行与整改报告 §2 逐字一致；`ZERO_READER 0` 表明未新增无调用方公开面。四个 `verify-*.mjs` 源码写调用本轮 Grep 命中 **0**，机检只读。

---

## §5 五项表态（整改段逐项自证复核）

1. **功能完整 —— 不违反、未削弱。** 本轮只做描述精度修正（2 行机制、2 行事实收窄）与 1 行字节恢复，196 行判定与分布 82/44/70 不变、seq 覆盖无丢失、导出「已判定 196 / 未判定 0」；勾选表四行 c7／c9／c10 三项齐全且可回查（c7≡fill.loc 实测 True×4）；44 行待依赖交付步 44/44 齐；B02 22 行与 19 行后发裁决零触碰。勾选表勾满以「逐行状态与证据可回查」为准，不以「全部已实现」为准。
2. **模块化 —— 不违反。** 本轮零 `src/**`、`tests/**`、`ledger/**` 改动；账目层 `fill.json` → 派生层 `rule-table.md`（工具重生成）／CSV（同源镜像）单向关系保持，隔离复现逐字节相等。
3. **禁止补丁套补丁 —— 不违反。** 未新建整改补丁文件、未加覆写／旁路／兼容层；4 行 loc 改动均落在既有 `fill` 行字段内，同一义务仍只有 `fill` 一处权威判定＋两处同源镜像；机制描述改为与源码一致的唯一表述（早退点＝`exceptionOrder :307`），不是叠加第二套说法；现件可由留存脚本从快照确定性重放（沙箱逐字节相等）。
4. **禁止给不存在的东西加判定、校验 —— 不违反。** 删掉的恰是两处超出证据的声称（备份记录保留可查、账号管理面）与一处不存在的机制（增长早退）；新增文字全部来自源码实测（`:79`/`:64`/`:307`）、二审报告原文与既有 `ev`；14 行补句 `@Bxx == depends` 14/14、ev 零触碰，未新造事实；未加校验器、未写字面唯一性机读断言、未写「以后可能」回退；`ZERO_READER 0`。
5. **必须留下良好的修改空间 —— 不违反。** 改动面恰 `fill` 4 行 loc ＋ CSV 3 行同源改写 ＋ 1 行字节恢复，其余 192 行 fill 与 552 行 CSV 逐字节未动；一处事实一种表示（c7≡fill.loc，c10≡status，c9 为 fill.ev 的压缩摘要，未新增第三套文本）；后续 M6 只需覆盖新判未实现行，无需回撤本轮表述。

五项同时成立。

---

## §6 阻断清单

**空。** 二审 SR4-E01…E03 三项逐条实测闭合，派单复核四项（含守恒与机检）全部满足；本轮未发现新的违反五项或派单判据之处。若需编号，自 F4-E01 起，本轮 **0 项**。

---

## §7 观察项（不阻断，交主控排期／裁示）

- **O1（G-CAND-194 的 c9 残留旧 r2 措辞，与 c7 新机制并列）**：`D:/tmp/r4_textscan_out.txt` 实测 `G-CAND-194` c9 仍含二审点名的「增长早退」二字（「回填整改 r2：定位唯一性两反例（锚点错位/**增长早退**）未解决」），同格又追加「回填整改 r3：机制描述改正——早退在 exceptionOrder :307 同长度变化，entries.length watcher 仅 measure。」；c7 现为正确机制（含「同长度变化即早退」、不含「增长早退」），`fill.json`／`rule-table.md` 现件「增长早退」命中均 **0**。c9 一格内新旧措辞并列、字面不自洽，但 r3 更正注明确覆盖旧注、c7 为权威实现位置、`fill.ev` 原文完整，按一审 r1 §7 O2 已确立的「c9 为压缩摘要」口径，此残留**不构成事实矛盾、不丢可回查性、不产生第二套判定**，故不阻断。建议后续 tidy 把该格旧「增长早退」删去或改为「同长度早退」，使四行口径一致；本轮不以此返工。
- **O2（承一审 r3 O3：G-CAND-534 的 c9 与其余三行不对称）**：c9 仍缺 r2 注与「/513」用例后缀（`用例 source-manager 126(5)`，而 `fill.ev` 权威证据完整保留「126(5)/513」只增不改）；且本行无 r3 更正注（正确——本行无机制描述变更）。`D:/tmp/r4_core.py` §E2 实测四行 c7≡fill.loc 均 True、c10 均 `未实现`；c9 r2 注 / r3 注分布为 194／202 True-True、528 True-False、534 False-False。按同一「压缩摘要」口径不阻断；建议 tidy 一并补齐，使四行 c9 口径一致。
- **O3（r3 O2 已解除 / 复核范围）**：r3 观察「原始字节 diff 5 行 vs 逐格 diff 4 行」经本轮 `G-CAND-136` 字节恢复后，原始字节 diff 恰 4 行、与逐格 diff 行集一致，O2 闭合，无需再作口径区分说明。本轮按派单只复核三项阻断＋守恒机检；r1/r2/r3 已通过的 51 行逐条判定、44 行独立计数、原件抽验、字面锚唯一性以「对 r3 快照变更恰 loc×4 / 对 r2 快照累计 26 字段 / 14 行 ev 零触碰 / B02 22 行一致 / 机检末行一致」复验其未被波及，未重开全文逐条核对。收口建议：本轮 PASS 且候选字节一致后，按 §5「同一任务一套审核会话」续同一二审会话（`--resume`）送二审 r3。

---

FINAL: PASS/0
