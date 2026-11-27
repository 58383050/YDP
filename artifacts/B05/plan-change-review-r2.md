# B05 方案范围变更 · 一审 r2（增量，只判 E01 与两处注释）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部）：功能完整（每条规则有可运行证据、不丢 seq）／模块化（依赖单向、单文件 ≤20 KB）／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间（同一事实不得多处重复表示）。

审查方式：只读；临时脚本与产物只落 `D:/tmp/`。本轮不扩面：只判 r1 的 E01、N1/N2 两处注释，以及三层判据（I1／I2／I3）。

---

## ① 候选复算

```text
$ sha256sum artifacts/B05/construction-plan.md artifacts/B05/plan-change-r1.md artifacts/B05/plan-change-fix-r1.md artifacts/B05/rule-table.md
ac78309efbd778e660d7cde1176eb7c52b54a3648eb6c69a254cc9783f044227  construction-plan.md
a0c2ec68cb7abfe5f3c2e19376db0c0121b79c913dc33517ac8f1e5c2a893331  plan-change-r1.md
eaec93750f9faf140a33bee7d683b529bce1bff09b5043d7cc7df9024facc19d  plan-change-fix-r1.md
b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195  rule-table.md
```

**基线重建**（用 r1 审后基线 `65DCD45D`，不重建则无法证明改动集）：

```text
$ cp recon-r6-out.md recon-r1-after.md && patch -p0 recon-r1-after.md < b05pc-diff.txt
patching file recon-r1-after.md
65dcd45deea6eeb1ee99ae01e0a910bde10bcabe481b522c3202b0967868a757  recon-r1-after.md   144606
```

体积与行数：方案 144652 B／773 行；提案 14358 B／198 行（末行 `PLAN_CHANGE: 2/2` 未变）；整改报告 7237 B／127 行（末行 `FIX: 1/1`）；账目 102100 B。

与派单「变更前 144606 B／`65DCD45DEEA6EEB1…`」逐字节相同。

**候选指纹（反推法证明「只动两处注释」）**：把当前 `main.js:269` 与 `rounds.js:6-8` 的注释**反向替换**为 r1 文本后重算全仓指纹：

```text
$ node D:/tmp/b05-pc-r2-check.cjs
MAIN_NOW=19906 MAIN_BEFORE=19888
ROUNDS_NOW=3637 ROUNDS_BEFORE=3559
BEFORE FILE=375 BYTES=24853 SHA=703c6750d65975752b8ff4707befe1e4db4255bd54a91479f10c17279506d32e
AFTER  FILE=375 BYTES=24853 SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162
```

反推值 `703c6750…` 与 r1 开工/收工指纹**逐字节相同** → 除这两处注释外，`src`＋`tests` 其余 373 个文件零改动（任何第三个文件变动都会使该值不同）。`AFTER` 值 `a4e8754e…` 与整改报告 §5 自报一致。

---

## ② I1 申报完备性对照

```text
$ diff -u D:/tmp/recon-r1-after.md artifacts/B05/construction-plan.md   # 节选：全文仅此 1 hunk，上下文行略
@@ -158,7 +158,7 @@
-合计服务端 20 文件 + 3 迁移 + 1 数据文件；前端 22 文件见 §6.1。
+合计服务端 21 文件（四新域 20 ＋ 既有 crawl 域拆出 1）+ 3 迁移 + 1 数据文件；前端 22 文件见 §6.1。
```

| # | 整改报告申报 | 实际改动 | 字节 | 判定 |
|---|---|---|---:|---|
| 1 | 方案 `:161` 合计句 | 方案 diff **仅 1 hunk**（`@@ -158,7 +158,7 @@`），单行替换；全文 773 行不变 | 84→130（+46） | 对上 |
| 2 | `main.js:268-269` 注释 | 仅 `:269` 单行替换（`:268` 未动） | 109→127（+18）；文件 19888→19906 | 对上 |
| 3 | `rounds.js:6` 注释 | `:6-7` 两行 → `:6-8` 三行 | 文件 3559→3637（+78） | 对上 |
| 4 | 提案同步（§2 第四处／§4 输出／§6 共动四处） | 提案 13437→14358（+921） | 文档更新，不占方案落点 | 对上 |

- **未申报改动 0**：方案侧 diff 只有 1 hunk；代码侧由 ① 的反推指纹证明只有两处注释（其余 373 文件零改动）。
- **允许集之外零改动**：`artifacts/B04/fill.json` mtime 仍 `2026-11-15 13:42`（未动）；`tests/` 未动（反推指纹已含）。
- **判定：申报 3/3 ＋ 提案同步，逐块对上，无多一处。**

---

## ③ I2 逐点判定（红→绿）

**1）`:161` 与表内行数一致？——是。**

```text
$ grep -n "合计服务端" artifacts/B05/construction-plan.md
161:合计服务端 21 文件（四新域 20 ＋ 既有 crawl 域拆出 1）+ 3 迁移 + 1 数据文件；前端 22 文件见 §6.1。
$ node -e '…§3.1 表行计数…'
CODE_ROWS 21 {"waterfall":9,"crawl":1,"similarity":4,"dpy":4,"preview":3} MIG 3 DATA 1
```

9＋1＋4＋4＋3 = 21，与句中「21 文件（四新域 20 ＋ 既有 crawl 域拆出 1）」逐项对上；迁移 3、数据 1 亦对上。**E01 红→绿成立。**

**2）`:16`「四域＝20 文件」仍为真且未改？——是。**

- 方案 diff 只 1 hunk（`:161`），`:16` 不在改动集内（字节未变）。
- 该句为「`waterfall`（9）／`similarity`（4）／`dpy`（4）／`preview`（3）四域＝20 文件」＝9+4+4+3 = 20，与表内四新域行数一致；`crawl/startup.js` 属既有 crawl 域，不入该计数——两处口径不再互斥。

**3）`main.js` 注释是否改指方案、不再出现报告文件名？——是。**

```text
$ grep -n "m1-fix-r2\|construction-plan" src/server/main.js
269:// 折回不可行，保留域内文件 crawl/startup.js（方案范围变更见 artifacts/B05/construction-plan.md §3.1）。
$ grep -rn "m1-fix-r2" src/ tests/   # 无输出＝0 命中

$ node --check src/server/main.js && echo MAIN_OK
MAIN_OK
```

指针收归方案 §3.1 一处；`:268` 的「经 R03 字节测算」是评审项编号、不是文件名，保留可接受。**N1（注释指针）红→绿成立。**

**4）`rounds.js:6` 与 `main → startup → rounds` 一致？——是。**

```text
6:// 唯一开轮位＝组合根启动链（main.js 启动钩子调 crawl/startup.js#register，register 调
7:// ensureStartupRound，即 main → startup → rounds；seq 614/1100：仅启动触发，
8:// 无 06:00 定时、无手动新轮入口——本文件没有任何定时器注册，调用方枚举只有启动链）。
```

逐跳对代码：`main.js:348`／`:349` 调 `crawlStartup.register()` → `startup.js:11` 调 `rounds.ensureStartupRound()` → `rounds.js:23` 定义。语义（唯一开轮位、仅启动触发、无定时器）未变。`node --check src/server/crawl/rounds.js` → `ROUNDS_OK`。**N2（注释措辞）红→绿成立。**

**5）提案已把「§3.1 合计行口径同步」写进变更范围并保持自证成立？——主体成立。**

- §2 第 24 行：「变更落点共四处（整改 r1 增补第四处）……§3.1 合计行口径同步（20→21）」。
- §6 第 158 行：「方案共动四处……§3.1 合计行口径同步 20→21」。
- §4 输出已同步为 `ORIG_MAIN=19906／STARTUP=1317／FOLDED_MAIN=20056／OVER_20K=56／SYNTAX_OK／FOLDED_IDENTICAL_TO_REVIEWER`。
- 决策不变量（`FOLDED_MAIN=20056`、超限 56 B）与方案注一致，自证主体成立；`ORIG_MAIN` 快照的 19888↔19906 差异见 ⑤ N2（属主控裁定项，不构成本轮阻断）。

---

## ④ I3 不变式（本席实跑原文）

```text
$ node D:/tmp/b05-plan-check.cjs
§7 rows(seq-首列)= 153 uniq= 153
子项计数 B05-01=53 B05-02=35 B05-03=18 B05-04=15 B05-05=15 B05-06=11 B05-07=3 B05-08=3 total= 153
MISSING_IN_PLAN 0
EXTRA_IN_PLAN 0
DUP 0
SHORT_ROWS 0

$ node D:/tmp/b05-plan-milestones.cjs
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

$ sha256sum artifacts/B05/rule-table.md && wc -c artifacts/B05/rule-table.md
b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195  artifacts/B05/rule-table.md
102100 artifacts/B05/rule-table.md

$ grep -o "（待填）" artifacts/B05/rule-table.md | wc -l
612

$ node --test        # 末段
ℹ tests 928
ℹ suites 0
ℹ pass 927
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 21816.817

$ find src tests -type f \( -name "*.js" -o -name "*.mjs" -o -name "*.cjs" -o -name "*.jsx" -o -name "*.ts" -o -name "*.tsx" -o -name "*.vue" -o -name "*.css" -o -name "*.scss" -o -name "*.sass" -o -name "*.less" -o -name "*.html" \) -size +20000c | wc -l
0
```

- §7 153／uniq 153／八子项合计 153 ✓；§9 并集 153、重叠 0、与 §7 双向差集空 ✓
- 账目指纹 `B43B7D96…`／102100 B／612 个「（待填）」与 r1 完全一致 ✓
- `node --test` **928 用例／0 fail**（1 skip 为既有）；`COUNT_GT20K=0` ✓
- 单文件：`main.js` 19906、`rounds.js` 3637、`startup.js` 1317，均 ≤20000 ✓
- **判定：不变式全部保持。**

---

## ⑤ 观察项（含上一轮 N1／N3／N4 是否恶化）

**N1（r1 遗留，未恶化）· B04 账 loc 锚点**：`artifacts/B04/fill.json` 616／628 的 `main.js:275—276` 仍未改（mtime `13:42`，本轮零改动，属守约——不在三处允许集内）。未恶化。

**N2（本轮新出，需主控裁定）· `ORIG_MAIN` 快照漂移**：
- 方案 `:159` 折回注写 `ORIG_MAIN=19888`（r1 时点快照），提案 §4 实跑为 `19906`（+18 = `main.js:269` 新旧行字节差 127−109）。
- 决策不变量未变：`FOLDED_MAIN=20056`、超限 56 B，方案注与提案 §4 同值。
- 连带：提案 §5 第 5 条「§3.1 注引用同值」对 `FOLDED`／`OVER` 成立，对 `ORIG_MAIN` 已不成立；提案 §6 自检块仍是 r1 时点（`144606`／`65dcd45d`／指纹 `703c6750`），仅以括注补了尺寸/哈希、未补指纹（现 `a4e8754e`）。
- 为何不阻断：关闭它要么改方案 `:159`（＝第 4 处方案落点，超出本轮派单「多一处即 FAIL」），要么只改提案文档（方案注的 19888 仍留）。整改报告 §4 已显式上报并请主控裁定，属「越权修 vs 上报待裁」中的正确一侧。
- 建议（供主控）：① 下轮把方案注改为只引两个不变量（`FOLDED_MAIN=20056`／超限 56 B），不再引 `ORIG_MAIN` 快照；或 ② 同步为 19906 并在提案 §4 保留快照说明。两种都不影响「折回不可行」的结论。

**N3（r1 遗留，未恶化）· §3.1 列名与单位**：列名仍「行数预估」、值仍「实测 1317 B」，本轮未动。

**N4（r1 遗留，未恶化）· §9 M1 交付物未列 `startup.js`**：本轮未动 §9（守约）。

**既往项（非本轮引入，不计）**：`main.js:233` 仍引 `artifacts/B04/m1-report.md`（B04「engine 未构造」功能欠账指针，与 R03 折回注释不同事）；反推指纹证明该行本轮未变，不在 I2 判定范围。

---

## ⑥ 五项认定

| 项 | 结论 | 依据 |
|---|---|---|
| 1 功能完整 | 成立 | 本轮只改合计句与两处注释，不触任何 seq 义务段；§7 153／§9 153 不变（④）；`node --test` 928 用例 0 fail |
| 2 模块化 | 成立 | `main.js` 19906／`rounds.js` 3637／`startup.js` 1317 均 ≤20000，`COUNT_GT20K=0`；两处注释只改文字，未动任何 import 与依赖方向 |
| 3 禁止补丁套补丁 | 成立 | 合计句是口径同步（不是旁路或兼容层）；报告指针撤除后，结构决策权威只剩方案 §3.1 一处 |
| 4 禁止给不存在的东西加判定 | 成立 | 三处均为既有文本修正：无新增公开面、无预拆文件、无不可达分支 |
| 5 修改空间／单一事实 | 成立（附 N2） | 合计 21 ＝ 表内 21 行，`:16` 仍真且未改；折回决策不变量 `FOLDED=20056/56` 单一。`ORIG_MAIN` 快照 19888↔19906 属主控裁定项（⑤ N2），不构成规则事实的两处互斥 |

---

## ⑦ 结论

- E01 红→绿：`:161` = 21 文件（9+1+4+4+3），与表内行数、迁移 3、数据 1 逐项对上；`:16` 未动且仍真。
- N1／N2 两处注释红→绿：`main.js:269` 指方案 §3.1 且无报告文件名；`rounds.js:6-8` 与 `main → startup → rounds` 逐跳一致；两文件 `node --check` 通过。
- I1 申报 3/3 全对、允许集外零改动（反推指纹 `703c6750` 逐字节复原为证）；I3 六项不变式全绿。
- 唯一遗留为 ⑤ N2（`ORIG_MAIN` 快照 19888↔19906 与提案 §5/§6 的措辞/块同步），关闭它需要第 4 处方案落点，超出本轮派单范围，已由整改报告上报主控——**不计入本轮阻断**。

FIRST_REVIEW: PASS/0
