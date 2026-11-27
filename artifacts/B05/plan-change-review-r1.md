# B05 方案范围变更 · 一审 r1（增量，内容层）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**；超限只能按功能边界拆分，禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审查方式：只读（除本报告外未改任何文件）；临时脚本与产物只落 `D:/tmp/`。

---

## ① 候选复算

| 对象 | 体积 | SHA-256 |
|---|---|---|
| 变更后方案 `artifacts/B05/construction-plan.md` | 144606 B／773 行（split 774） | `65DCD45DEEA6EEB1EE99AE01E0A910BDE10BCABE481B522C3202B0967868A757` |
| 变更提案 `artifacts/B05/plan-change-r1.md` | 13437 B／194 行 | `9A25C5AFC311FB4E…345DBC`（末行 `PLAN_CHANGE: 2/2`） |
| 账目 `artifacts/B05/rule-table.md` | 102100 B／153 数据行 | `B43B7D961D16F093…C70195`（与 r6 全量二审同值） |

**基线重建（不重建就无法证明 diff 即真实改动集）**：用已审 r5 重建件 `D:/tmp/recon-r5-out.md`（`89236BA2…`／142109 B）套用 r6 已审 diff：

```text
$ cp recon-r5-out.md recon-r6-out.md && patch -p0 recon-r6-out.md < b05r6-diff.txt
patching file recon-r6-out.md
$ sha256sum recon-r6-out.md && wc -c recon-r6-out.md
484d5c4b9a28d89a9afe5a732cbb8318fcd5a79a1de034cc2bdf8a72ebffe606 *recon-r6-out.md
143224 recon-r6-out.md
```

与派单「变更前 143224 B／`484D5C4B9A28D89A…58165E`」逐字节相同 → 下节 `diff -u` 即真实改动集。

**候选指纹（当前树）**：

```text
$ node D:/tmp/b05-fp.cjs
FILE=375 BYTES=24853
SHA=703c6750d65975752b8ff4707befe1e4db4255bd54a91479f10c17279506d32e
```

方案期为 `FILE=355 BYTES=23570`；+20 文件是 M1 施工产物，不在本次方案变更范围内（其连带影响见 ⑥ N1）。

---

## ② I1 变更完备性对照表

`diff -u D:/tmp/recon-r6-out.md artifacts/B05/construction-plan.md` 共 **3 hunk／+4 行／+1382 B**，逐块对表：

| # | 提案申报落点（§2／§6） | 实际 hunk | 方案行 | 该行字节 | 判定 |
|---|---|---|---:|---:|---|
| 1 | §3.1 模块表新增 `server/crawl/startup.js` 行 | `@@ -139,6 +139,7 @@`（+1） | 142 | 522 | 对上 |
| 2 | §3.1 表后「折回不可行」量化注 | `@@ -155,6 +156,8 @@`（+2＝注＋空行） | 159／160 | 520＋0 | 对上 |
| 3 | §14.2 新增 `_waterfall-fixture.js` 行 | `@@ -713,6 +716,7 @@`（+1） | 719 | 336 | 对上 |

- 字节分解：522＋520＋0＋336 = 1378，加 4 个换行 = **1382**，与 144606−143224 逐字节相符；行数 770→774。
- **未申报改动 0**；§7（153 行）、§9（六里程碑）、§5.1、§6.1、§11、§4 等 **零变更**（全文只有 3 hunk）。
- 变更前 `grep -c startup` = 0、`grep -c _waterfall-fixture` = 0（提案 §2「变更前无登记」属实）。
- **判定：申报 3/3 全对，无漏报、无越界。**

落点完备 ≠ 段落自洽：见 ⑥ E01。

---

## ③ I2 新增条目的实质

### 3.1 `src/server/crawl/startup.js`

| 要素 | 方案写法 | 实核 | 判定 |
|---|---|---|---|
| 职责 | seq 614/616/248/619/621/628/631：唯一开轮位、批次身份复用、任务不重复建、中断回队、重扫队列顺序、单一 SSE 提示 | 与文件头 `startup.js:1` 的 seq 列表逐字一致；`register()` 体（`:11`—`:21`）逐项覆盖 | 齐 |
| 预算 | 实测 1317 B | `ls -l` = 1317 B | 齐 |
| 调用方 | `main.js`（组合根构造，依赖经注入；启动链调用 `register()`） | `main.js:43` 导入、`:270` 构造、`:348`／`:349` 两分支调用；`ensureStartupRound()` 唯一调用点 `startup.js:11`（定义在 `rounds.js:23`） | 齐 |
| 组合根预拆 | 折回不可行，量化依据见 §3.1 注 | 见下 | 齐 |

**折回复算（本席重跑提案 §4 脚本，只读 `src/`，产物只落 `D:/tmp/`）**：

```text
$ node D:/tmp/b05-fold-check.cjs
ORIG_MAIN=19888
STARTUP=1317
FOLDED_MAIN=20056
OVER_20K=56
SYNTAX_OK
$ cmp D:/tmp/b05-fold-check-main.mjs D:/tmp/b05-fold-main.js && echo IDENTICAL_TO_REVIEWER_FOLD
IDENTICAL_TO_REVIEWER_FOLD
```

- 提案内嵌 `javascript` 代码块（3805 B）与 `D:/tmp/b05-fold-check.cjs`（3805 B）**逐字节相同**——「全文随提案自含、可重跑」成立。
- 方案注写 `FOLDED_MAIN=20056 B`、**超限 56 B**，与重跑一致；**全文未出现 20684**，提案 §4 并明写作废该历史口算值。
- `ORIG_MAIN=19888` 与当前 `src/server/main.js` 体积相同、`STARTUP=1317` 与 `startup.js` 相同，脚本锚点未漂移（`ANCHOR_FAIL` 未触发）。

### 3.2 `tests/integration/waterfall/_waterfall-fixture.js`

| 要素 | 方案写法 | 实核 | 判定 |
|---|---|---|---|
| 职责 | 临时真库 migrate 全量＋既有域工厂真装配＋`seed` 播种器 | 文件头 `:1`、`migrate(db)` `:21`、`seed` `:44`；磁盘迁移末号确为 `016_waterfall_meta.sql` | 齐 |
| 预算 | 实测 4631 B | `ls -l` = 4631 B | 齐 |
| 调用方 | 四件 T/I：`view`／`sort-key`／`routes`／`prefs-restart` | `grep -rln "_waterfall-fixture" tests/` 恰 4 件，名单一致 | 齐 |
| 组合根预拆 | 不适用（夹具不进产品组合根）；超限按「装配／播种」拆 `_waterfall-fixture-seed.js` | 触发条件写明，未预建文件 | 齐 |

**判定：2/2 四要素齐备；两处预算与实测逐字节一致；折回数字与重跑一致。**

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
```

- §7 = 153 行／uniq 153／八子项 53+35+18+15+15+11+3+3 = 153 ✓
- §9 = 39/25/41/18/28/2，并集 153、重叠 0、与 §7 双向差集皆空 ✓
- `rule-table.md` 指纹与 r6 全量二审同值、153 数据行、判定列 612 个「（待填）」（153×4）未动 ✓
- **判定：三条不变式全部保持。**

---

## ⑤ I4 增量资格

- 新增公开端点：**0**（§5.1 未动，diff 无该节）。
- 新增迁移号：**0**（016—018 未动；磁盘迁移末号仍 `016`）。
- 新增表：**0**（§4 未动）。
- 新增对外面：`createCrawlStartup` 只被 `main.js:43`／`:270` 引用，无其他读者，不构成对外公开面。
- **判定：本次只有「两条文件登记＋一句量化依据」，增量资格成立**；E01 的修法是同段落散文口径同步（一行），不改变实现面，修完仍按增量闭环。

---

## ⑥ 观察项与阻断

### E01（阻断）· §3.1 合计口径与新增行失配

- 表内服务端代码文件 = waterfall 9 ＋ **crawl 1** ＋ similarity 4 ＋ dpy 4 ＋ preview 3 = **21**（迁移 3、数据 1 另计）。
- 表后 `construction-plan.md:161` 仍写「合计服务端 **20** 文件 + 3 迁移 + 1 数据文件」。
- 变更前表内恰 20 行、该句为真（本席对 `recon-r6-out.md` 同法计数 = 20）；本次新增一行后该句变假 → **同一事实（服务端文件数）在表与合计两处表示且互斥**，直接推翻提案 §1「使方案清单与实际交付面单一表示」的自证（最高要求 5）。
- 范围界定：`:16`「四域＝20 文件」仍为真（四新域 9+4+4+3），**不需改**；需改的只有 `:161` 的「合计」。
- 关闭条件（一行散文，不涉代码/账目）：提案把第四处落点「§3.1 合计行口径同步」写入变更范围，`:161` 改为「合计服务端 **21** 文件（四新域 20 ＋ 既有 crawl 域拆出 1）+ 3 迁移 + 1 数据文件」；改后按增量重判（只判该行 ＋ 重跑 ②③④）。

### N1（不阻断，须同批整改）· B04 账 loc 锚点随拆分失效

`artifacts/B04/fill.json` 中 616（`GM-058`）／628（`GM-222`）的 `loc`／`ev` 仍写「`main.js` `crawlStartup.register()` 方法体内 `crawlScheduler.recover()`／`crawlQueue.recover()`」「`main.js:275—276` 已接线」；实际这两处调用已在 `startup.js:18`／`:19`，`main.js:275—276` 现为工厂参数 `scheduler:`／`queue:`。提案 §5.1「证据归属不丢」在 **ev 列测试名**层成立（`rounds.test.js` 等仍可跑），在 **loc 行号**层不成立。建议与提案已申报的 `main.js:268-269` 注释（O-r3-3）同一派单整改。

### N2（不阻断）· `src/server/crawl/rounds.js:6` 注释措辞

「唯一开轮位＝组合根启动链（`main.js` 启动钩子调 `ensureStartupRound`）」已不精确（实际 `main → startup → rounds`），语义仍真，随 N1 一并修。

### N3（不阻断）· §3.1 列名与单位

列名为「行数预估」，新行值给「实测 1317 B」；因拆分判据是字节，取值可接受，建议在值或列名注明单位，避免与其余行的「~N 行」混读。

### N4（不阻断）· §9 M1 交付物未列该文件

按本次变更范围「§9 动了就是 FAIL」，作者不动 §9 是守约；M1 交付登记以 §3.1 行为准，不要求改 §9。

---

## ⑦ 五项认定

| 项 | 结论 | 依据 |
|---|---|---|
| 1 功能完整 | 基本成立 | 153 seq 行零变更（④）；新增行不承载 B05 seq 义务；阻断点不落此项 |
| 2 模块化 | 成立 | 1317／4631 ≤ 20000；`main → startup → scope` 单向；夹具不进产品依赖图；折回 20056 超 56 B 为可复算硬证据（③） |
| 3 禁止补丁套补丁 | 成立 | 登记非旁路；`register()` 是唯一开轮位（`ensureStartupRound` 仅 `startup.js:11` 调用），无第二实现、无兼容层 |
| 4 禁止给不存在的东西加判定 | 成立 | 两文件均有真实调用方/消费者；预拆文件未预建；无新增公开面 |
| 5 修改空间／单一事实 | **不成立** | §3.1 表 21 行 vs `:161` 合计 20（E01）——同一事实两处表示且互斥 |

五项非同时成立 → 本轮 FAIL。

---

## ⑧ 结论

- 变更落点 3/3 完备（无漏报、无越界）；两处新增条目四要素齐备；预算与折回数字与实测/重跑全对；三条不变式保持；增量资格成立。
- 唯一阻断 E01：新增行未同步 §3.1 合计口径，段落自相矛盾。
- 关闭 E01 只需提案扩一处落点并改一行散文，不涉产品代码、不涉账目；修完按增量重判即可。

FIRST_REVIEW: FAIL/1
