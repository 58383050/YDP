# B05 施工 · M1 一审增量 r4（闭环 R03）

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**；超限只能按功能边界拆分，禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：方案 `construction-plan.md` 144652 B／`ac78309e…`；变更提案 `plan-change-r1.md` 14358 B／`a0c2ec68…`；变更整改 `plan-change-fix-r1.md` 7237 B／`eaec9375…`；变更一审 r2 `plan-change-review-r2.md` 12094 B／`bcbb3a79…`；方案全量二审 r4 `plan-second-review-r4.md` 59266 B／`a3f4c261…`。

本席结论：**FAIL/1**。R03 的四个子项（a 折回不可行／b 清单外归位／c 变更身份链／d 不留旧数）**全部闭合**，方案侧零漏报；唯一阻断在 **I3 的下游引用同步**：M1 报告 `m1-report.md` 未随方案变更同步，含一处**由本次变更直接造成的失效行号指针**（`construction-plan.md:523`，现 M1 行在 526）与九行旧字节／一件已删文件。

---

## ① 候选与改动面复算

### 1.1 指纹与派单「事实」的差异（先说清）

```text
$ node D:/tmp/b05-fp.cjs
FILE=375 BYTES=24853
SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162
```

派单 §1 写「FILE=375 BYTES=24853 与 r3 审核对象同一字节集（r3 记 703c6750…）」「src/、tests/ 本轮 0 差异」——**两句都不成立**：件数与清单宽度相同（`BYTES` 是清单文本宽度，8 位宽尺寸字段不随文件尺寸变化），但 SHA 已从 `703c6750…` 变为 `a4e8754e…`。

实际差异来自两处**注释性**改动（mtime 20:01）：

```text
$ find src tests -type f -newermt "2026-11-15 19:23" -printf '%TH:%TM %8s %p\n' | sort
20:01     3637 src/server/crawl/rounds.js
20:01    19906 src/server/main.js
```

两处改动均在 `plan-change-fix-r1.md` §2（N1）／§3（N2）**如实申报**，且该报告 §5 记录了同一指纹迁移（`703c6750…` → `a4e8754e…`）。故属「派单事实块不准」，不是「作者瞒报」。

### 1.2 反推证明「除这两处注释外零改动」

把当前树里 `main.js:269` 与 `rounds.js:6-7` 反向替换为改前文本，按同一协议重算全仓清单：

```text
$ node D:/tmp/b05-r4-reverse.cjs
REPLACED main=1 rounds=1
REVERSED FILE=375 BYTES=24853
REVERSED SHA=703c6750d65975752b8ff4707befe1e4db4255bd54a91479f10c17279506d32e
TARGET_SHA=703c6750d65975752b8ff4707befe1e4db4255bd54a91479f10c17279506d32e
```

反推值逐字节等于 r3 开工／收工指纹 ⇒ 除这两行注释外，`src`＋`tests` 其余 373 个文件零改动（任何第三个文件变动都会改变该值）。

### 1.3 变更链产物体积／哈希（与派单逐项对上）

```text
$ sha256sum artifacts/B05/{construction-plan,plan-change-r1,plan-change-fix-r1,plan-change-review-r2,plan-second-review-r4}.md | cut -c1-16
ac78309efbd778e6  construction-plan.md          144652
a0c2ec68cb7abfe5  plan-change-r1.md              14358
eaec93750f9faf14  plan-change-fix-r1.md           7237
bcbb3a79f5473ff1  plan-change-review-r2.md       12094
a3f4c261e05dea7b  plan-second-review-r4.md       59266
```

五件体积与哈希全部与派单一致，无二次提交。

---

## ② I1 申报完备性

### 2.1 方案侧：反向重建到变更前，逐字节对上

变更提案（经整改 r1 增补后）声明方案只动**四处**：§3.1 新增 `server/crawl/startup.js` 行、§3.1 表后「折回不可行」量化注、§14.2 新增 `_waterfall-fixture.js` 行、§3.1 合计行 20→21。

本席把当前方案按这四处**反向撤销**（删三行＋一处连带空行、合计行还原为改前句），重算体积与哈希：

```text
$ node D:/tmp/b05-r4-recon.cjs
IDX startup=142 note=159 fixture=719 total=161
RECON_BYTES=143224
RECON_SHA=484d5c4b9a28d89a9afe5a732cbb8318fcd5a79a1de034cc2bdf8a72ebffe606
TARGET_BYTES=143224
TARGET_SHA=484d5c4b9a28d89a
```

重建结果 **143224 B／`484d5c4b9a28d89a…`**，与 r3 §5.4 记录的变更前方案（`484d5c4b9a28d89a`／143224）**逐字节相同**。这是一条强判据：只要方案里还有第五处改动（多一句、少一字、换行差异），重建值就不会等于旧哈希。⇒ **申报四处＝实际四处，未申报改动 0。**

### 2.2 申报 vs 实际逐块对表

| # | 申报（提案 §2／整改 §1—§3） | 实际 | 字节 | 判定 |
|---|---|---|---|---|
| 1 | §3.1 新增 `server/crawl/startup.js` 行（职责／预算／调用方／预拆） | L142 单行，职责＋「实测 1317 B」＋`main.js` | +430 左右 | 对上 |
| 2 | §3.1 表后「折回不可行」量化注 | L159 单行（含 20056／56 与提案指针） | +约 460 | 对上 |
| 3 | §14.2 新增 `_waterfall-fixture.js` 行 | L719 单行（4631＋拆法） | +约 300 | 对上 |
| 4 | §3.1 合计行 20→21 | L161 单行替换 | 84→130（+46） | 对上 |
| 5 | `main.js:269` 注释改指方案（整改 N1） | 单行替换 | 109→127（+18） | 对上 |
| 6 | `rounds.js:6-7` 调用链表述（整改 N2） | 两行→三行 | 3559→3637（+78） | 对上 |

合计四处方案落点＋两处代码注释，与 §2.1 的反向重建（方案）和 §1.2 的反推指纹（代码）**双向闭合**，无多一处。§3.1 合计行「21」与表内代码行数的一致性见 §③-b。

### 2.3 未申报面

- `artifacts/B05/rule-table.md` 102100 B／`b43b7d96…`（与 r2、r3 同值，未动）；
- `artifacts/B05/fill.json` 不存在（账目未回填）；
- `tests/` 零改动（§1.2 反推已含）。

---

## ③ R03-a—d 逐条判定

### R03-a · 折回不可行 —— 闭合

按方案 L159 的量化依据，用**当前仓库真实文件**自己折回（① `createCrawlStartup({...})` 调用点内联为 `{ register() {...} }`；② `decideFetchMode` 并入既有 `./crawl/scope.js` 导入行；③ 去掉折回说明两行注释），不引用任何他人数字：

```text
$ node D:/tmp/b05-fold.cjs && node --check D:/tmp/b05-fold-main.js
ORIG_MAIN=19906
STARTUP=1317
FOLDED_MAIN=20056
OVER_20K=56
SYNTAX_OK
```

同一口径再跑作者随提案自含的脚本，并把两份折叠产物逐字节比对：

```text
$ node D:/tmp/b05-fold-check.cjs
ORIG_MAIN=19906
STARTUP=1317
FOLDED_MAIN=20056
OVER_20K=56
SYNTAX_OK
$ cmp D:/tmp/b05-fold-check-main.mjs D:/tmp/b05-fold-main.js && echo IDENTICAL
IDENTICAL
```

**判定：折回后 20056 B，超硬上限 56 B（>0），拆分依据成立。** 本席脚本与作者脚本产出同一文件、同一数字；`ORIG_MAIN` 取当前树值 19906（方案注写 19888，属快照漂移，见 §⑦ O-r4-1，不影响 `FOLDED_MAIN` 不变量）。

### R03-b · 清单外文件归位 —— 闭合

两件清单外文件已在方案预算面逐行登记，且带预估字节与拆法：

```text
$ grep -n "crawl/startup.js\|_waterfall-fixture" artifacts/B05/construction-plan.md
142:| `server/crawl/startup.js` | 启动轮登记与恢复编排（seq 614/616/248/619/621/628/631）…由组合根按功能边界拆出的域内文件（折回不可行，量化依据见下方注） | 实测 1317 B | `main.js`（组合根构造，依赖经注入；启动…）
159:> **折回不可行（量化依据，可复算；R03 方案范围变更，正式提案 `artifacts/B05/plan-change-r1.md`）**：…`ORIG_MAIN=19888`／`STARTUP=1317`／`FOLDED_MAIN=20056 B`，**超限 56 B**…
719:| fixture（T/I） | `tests/integration/waterfall/_waterfall-fixture.js`（…消费方＝`view`／`sort-key`／`routes`／`prefs-restart` 四件 T/I） | 实测 4631 | 不拆；若超，按「装配／播种」拆 `_waterfall-fixture-seed.js` |
```

- `startup.js`：§3.1 模块表（服务端文件表）L142，预算「实测 1317 B」＝实测 1317 ✓，调用方 `main.js` ✓，拆出理由由 L159 量化注承担 ✓；
- `_waterfall-fixture.js`：§14.2 测试与 fixture 逐文件清单 L719，预算「实测 4631」＝实测 4631 ✓，拆法「按装配／播种拆 `_waterfall-fixture-seed.js`」✓，消费方四件 T/I 与 `grep -rln` 实测一致 ✓；
- 两件分属两张表是方案既有分工：服务端模块预算在 §3.1，测试／fixture 预算在 §14.2（r4 报告亦按此解析），不是漏登。

合计行与表内行数一致（脚本按 §3.1 表逐行解析，不采信散文自报）：

```text
$ node D:/tmp/b05-r4-rows.cjs
ROWS_TOTAL=25
GROUPS={"waterfall":9,"crawl":1,"similarity":4,"dpy":4,"preview":3,"db":3,"tag-cn.json…":1}
CODE_ROWS=21
TOTAL_LINE=合计服务端 21 文件（四新域 20 ＋ 既有 crawl 域拆出 1）+ 3 迁移 + 1 数据文件；前端 22 文件见 §6.1。
FIXTURE_HITS=1
```

代码行 9＋1＋4＋4＋3＝**21**，迁移 3、数据 1，与合计行逐项对上；`:16` 的「四域＝20 文件」仍为真且未被改（四新域不含 crawl）。**表与散文一致，闭合。**

### R03-c · 变更身份链 —— 闭合

| 环节 | 实物 | 字节／哈希 | 审的哪一版 |
|---|---|---:|---|
| 提案 | `plan-change-r1.md` | 14358／`a0c2ec68…` | 提案自身；§4 自含折回脚本与输出 |
| 整改 | `plan-change-fix-r1.md` | 7237／`eaec9375…` | 闭环变更一审 r1 的 E01＋N1/N2 |
| 变更一审 r2 | `plan-change-review-r2.md` | 12094／`bcbb3a79…` | §① 记方案 `ac78309e…`／144652，`FIRST_REVIEW: PASS/0` |
| 方案全量二审 r4 | `plan-second-review-r4.md` | 59266／`a3f4c261…` | §1 记方案 `ac78309e…`／144652、manifest `a4e8754e…`，`SECOND_REVIEW: PASS/0` |
| 当前方案 | `construction-plan.md` | 144652／`ac78309e…` | 与上述两处审的对象同一字节 |

四者首尾相接：提案 §4 的输出（20056／56）与整改 §4 重跑一致 → 变更一审 r2 审的是 `ac78309e…` → r4 审的也是 `ac78309e…` → 当前方案仍是 `ac78309e…`。r4 的 manifest `a4e8754e…` 与本席 §1.1 实算相同，说明它审的是**含 N1/N2 注释的当前树**，不是更早的 `703c6750…`。**链未断。**

### R03-d · 不留旧数 —— 闭合（附一处快照漂移）

```text
$ grep -c "20684" artifacts/B05/construction-plan.md artifacts/B05/plan-change-r1.md artifacts/B05/plan-change-fix-r1.md
artifacts/B05/construction-plan.md:0
artifacts/B05/plan-change-r1.md:0
artifacts/B05/plan-change-fix-r1.md:0
```

方案与提案中 `20684` 命中 0；折回值一律写 `FOLDED_MAIN=20056 B`／**超限 56 B**。全仓仍出现 `20684` 的只有两类：① 已被取代的历史报告 `m1-fix-r2.md`（§R03 原文，保留不改是正当的）；② 审核报告引用该错误值做对照。**方案本体无旧折回值残留。**

唯一残留是**输入快照**而非折回值：L159 的 `ORIG_MAIN=19888` 是 N1 改注释前的 `main.js` 尺寸，当前为 19906（差 18）。折回时该注释被删除，故 `FOLDED_MAIN=20056`／56 不变，决策不变量成立。此项由 r4 报告 B05-N10 登记、建议「快照显式带时点或只列两个不变量」，本席按 §⑥ I4 不重判方案全量结论，记 §⑦ O-r4-1。

---

## ④ 受影响 seq 重判 ＋ 沿用清单

### 4.1 本轮重判：0 行

R03 是**结构登记项**，不承载任何 seq 的义务段：本轮改动全部落在方案文本与两行注释（§1.2／§2.1 已证），`src` 逻辑与 `tests` 断言零变化。故不存在「因 R03 而改变判定」的 seq。

### 4.2 沿用清单（39 条逐条）

沿用依据＝r2 §⑤.5（33 条）＋r2 §④（受影响 6 条）＋r3 §④（9 条重判）。本轮无代码改动，全部维持：

| 状态 | 条数 | seq |
|---|---:|---|
| 已实现 | 16 | 640、642、643、644、646、648、649、650、659、666、667、672、673、674、1034、1069 |
| 部分（有归属） | 6 | 4（前端黑名单面）、641（DPY 边界映射不预置）、645（已删除态前端呈现）、647（簇优先随 M5/676）、651（浏览器附近恢复随前端）、1073（跟随段） |
| 未实现（有归属） | 17 | 652—658、660—665、668—671（全为 e2e／前端用例，随 §9 M2；665 随 M3） |

16＋6＋17＝**39**，与 `D:/tmp/b05-m1-obligations.md`（`EXPECTED=39 EXTRACTED=39`）逐条对齐。与 r3 相比零变化；与 r2 相比唯一差别是 642 由「部分」升「已实现」（r3 因 R01 红→绿改判，本轮沿用）。

其中 642 的「已实现」有本轮新增证据支撑（R01 红→绿 7/7，见 r3 §③），且 `evidence/receipts.md` 已同步写「`toPostedAtMs` 现宿主 `yandere.js`（R03 折回）」——证据面与实现面一致。

---

## ⑤ I3 改动面反证（实跑原文）

### 5.1 全量测试（口径随证据注明）

```text
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 837
ℹ pass 836
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
EXIT=0
```

与 `package.json:13` 的 `test` 脚本同口径。r4 报告 §④ 用裸 `node --test` 得 928，发现范围更宽，两者不可混读；本席只认本条命令的 837。

### 5.2 四支校验器

```text
$ node tools/verify-batch-plan.mjs
PASS V1–V7                                          [EXIT=0]
$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）           [EXIT=0]
$ node tools/verify-batch-table.mjs B05
统计：（待填） 153
PASS BATCH-TABLE B05                                [EXIT=0]
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=856                           [EXIT=0]
```

### 5.3 体积与代码文件数

```text
$ find src tests -type f (12 扩展名) -size +20000c
（无输出）
COUNT_GT20K=0
CODE_FILES=357
MAIN=19906 ROUNDS=3637 STARTUP=1317
```

### 5.4 下游引用同步（本轮阻断所在）

**（1）§3.1 合计行——已同步。** 21＝9＋1＋4＋4＋3，见 §③-b 实跑。

**（2）§7 覆盖 153/153——未受影响，仍成立。**

```text
$ node D:/tmp/b05-plan-check.cjs
§7 rows(seq-首列)= 153 uniq= 153
MISSING_IN_PLAN 0 / EXTRA_IN_PLAN 0 / DUP 0 / SHORT_ROWS 0
$ node D:/tmp/b05-plan-milestones.cjs
M1 claim=39 expand=39 … UNION 153 OVERLAP 0 / M_NOT_IN_S7 0 / S7_NOT_IN_M 0
```

**（3）§9 M1 交付物未列 `crawl/startup.js`——属 r4 已判项，本席按 I4 不重判**（r4 报告登记为 N4）。方案 L526 仍写「`waterfall/` 9 文件…」，与 §3.1 的 21 文件登记不冲突（9 是 waterfall 域内数），但未把 startup 列入 M1 产物枚举。记 §⑦ O-r4-2。

**（4）M1 报告与证据——证据已同步，报告未同步（阻断）。**

`evidence/receipts.md` 已同步（写明 `toPostedAtMs` 现宿主 `yandere.js`、642 不得整行记已实现）。但 `m1-report.md` 仍停在 r2 整改前的交付面，四处硬伤：

**① 由本次变更直接造成的失效行号指针**（最直接的一处）：

```text
$ sed -n '17p' artifacts/B05/m1-report.md
- 范围＝方案 §9 M1 行（`construction-plan.md:523`）：39 条 seq——4、640—674、1034、1069、1073。
$ sed -n '523p' artifacts/B05/construction-plan.md | cat -A
$
$ awk 'NR==526 {print substr($0,1,60)}' artifacts/B05/construction-plan.md
| M1 读模型与排序筛选（服务端） | 4、640—674、1034、1069、1073 | 39 |
```

本次变更在 §9 之前插入三行（L142 行、L159 注、L160 空行），M1 行由 **523 位移到 526**；报告仍指 523，而 523 现在是空行。这是「方案变更段的下游引用仍指向旧值」的教科书样本。

**② 交付面表 9 行旧值／1 件已删文件**（脚本逐行核，不采信散文）：

```text
$ node D:/tmp/b05-r4-m1report.cjs
BYTES_DIFF L78 src/server/waterfall/sort-key.js declared=3018 actual=4515
BYTES_DIFF L81 src/server/waterfall/snapshot.js declared=3612 actual=3890
BYTES_DIFF L82 src/server/waterfall/view.js declared=3337 actual=3603
BYTES_DIFF L84 src/server/waterfall/prefs.js declared=4732 actual=5000
BYTES_DIFF L85 src/server/waterfall/routes.js declared=2485 actual=4014
MISSING_FILE L87 src/server/waterfall/services.js declared=1292
BYTES_DIFF L90 tests/unit/waterfall/sort-key.test.js declared=5371 actual=6423
BYTES_DIFF L94 tests/integration/waterfall/view.test.js declared=14322 actual=19525
BYTES_DIFF L98 tests/integration/waterfall/routes.test.js declared=4936 actual=5076
TABLE_ROWS_OK=12 TABLE_ROWS_STALE=9
```

`services.js` 已在 r2 整改中删除（职责折回 `routes.js`），报告仍以「新增文件 1292 B」列着它。

**③ 仍把已删文件当权威实现点**（直接影响账目回填的实现位置）：

```text
STALE_REF L30   | 642 | `platform/adapters/posted-at.js#toPostedAtMs`（B05-N7 定名）…
STALE_REF L108  | `src/server/platform/adapters/yandere.js` / `danbooru.js` | `fetchPosts` 输出 `postedAt`（输出侧权威 `posted-at.js`…）
STALE_REF L188  …①`waterfall/services.js`＝瀑布流域装配…
STALE_REF L225  `waterfall/services.js`）；同一事实单一表示…
```

`posted-at.js` 与 `services.js` 均已删除；642 的实现位置现为 `platform/adapters/yandere.js:22`。

**④ 修改面字节旧值**：`m1-report.md:104` 写 `src/server/main.js`（19747 B），当前 19906 B。

**判定：I3 不通过（1 个阻断）。** 上述四项同源（M1 报告未随两轮整改同步），计 1 个阻断；其中 ① 是本次方案变更直接造成，②③④ 是 r2 整改遗留（r3 已挂 O-r3-5「回填前必改」），但本轮派单 I3 明确「M1 报告与证据里引用到的文件数／预算项……任一处仍指向旧值即记为阻断」，故不再挂账、记为阻断。

---

## ⑥ I4 增量资格

| 判定项 | 结论 | 根据 |
|---|---|---|
| 全量结论归属 | r4 | 方案新增一行条目属条目结构变化，已在 `plan-second-review-r4.md` C1—C10 全量判过（C1 覆盖、C8 预算、C9 四要素、C10 折回均含该行）；本席**不重判**方案全量，也不把 r4 的 PASS 转写成 r4 的判定 |
| 本轮增量范围 | R03 闭合＋下游引用同步 | §③ 判四子项、§⑤ 判下游引用；未扩面到 §7 规则义务、未重跑 seq 覆盖以外的功能面 |
| 候选同源 | 是 | 五件实物哈希与派单一致（§1.3）；`src`＋`tests` 相对 r3 只多两行注释（§1.2 反推证明） |
| 新增功能面 | 无 | 无新文件、无新导出、无新端点；`verify-readers keys=856` 不变，`CODE_FILES=357` 不变 |
| 增量资格结论 | **成立** | 本轮可按增量审；因下游引用未同步，下一轮范围应收窄为「M1 报告同步」单点（行号指针＋9 行字节＋2 处已删文件引用＋main.js 字节），不需重跑方案全量、不需重跑功能面 |

---

## ⑦ 观察项（不计入阻断数）

- **O-r4-1｜`ORIG_MAIN` 快照漂移（承 r4 报告 N10）。** 方案 L159 写 `ORIG_MAIN=19888`，当前树 19906（差 18＝N1 改注释的字节差）；`FOLDED_MAIN=20056`／超 56 B 为不变量、仍可复算。建议按 r4 建议改为只引两个不变量，或给快照显式标时点。
- **O-r4-2｜§9 M1 产物未列 `crawl/startup.js`（承 r4 报告 N4）。** L526 仍写「`waterfall/` 9 文件…」。该行属 r4 全量已判项，本席不重判；建议下一轮随方案微调一并补 `crawl/startup.js` 或改成「四新域 9＋crawl 1」。
- **O-r4-3｜§3.1 列名与单位不符（承 N3）。** 列名「行数预估」，startup 行填「实测 1317 B」。不影响判定，属表述口径。
- **O-r4-4｜派单「事实」块两处不准。** ①「与 r3 同一字节集」不成立（`a4e8754e…` ≠ `703c6750…`）；②「src/、tests/ 本轮 0 差异」不成立（两处注释改动）。两处改动均已在整改报告申报，故是派单描述问题，不是作者瞒报；建议后续派单以现场复算值为准。
- **O-r4-5｜测试总数口径三种。** `test` 脚本 glob＝837；裸 `node --test`＝928（r4 报告与变更一审 r2 均用后者）。两者发现范围不同，不可互相引用；本席只用 837。
- **O-r4-6｜本席没验证到的。** ① 未逐件复核 r4 报告附表的 78 项预算（只核了两件新增与 20 KB 机检）；② 未跑 e2e／Playwright（本轮无前端改动）；③ 未独立验证 `_waterfall-fixture.js` 的「与组合根同型装配」是否逐域一致，只核了消费方四件与字节；④ 未核对 `plan-change-review-r1.md`（变更一审 r1，FAIL/1）全文，只读了整改报告对其 E01 的转述。

---

## ⑧ 五项最高要求逐条表态

1. **功能完整——满足。** 本轮零功能改动；39 条 seq 全部沿用（16 已实现／6 部分／17 未实现有归属，§④.2 逐条列出），无一条因本轮变化；`node --test` 837／836／0 fail／1 skip（§5.1）。
2. **模块化——满足。** R03 闭合：折回实测 20056 B／超 56 B（自算＋作者脚本产出同一文件，§③-a）；两件清单外文件已在 §3.1 L142／§14.2 L719 逐行登记，预算与实测逐字节一致（1317／4631）；合计 21＝表内 21 行（§③-b）；`COUNT_GT20K=0`、`CODE_FILES=357`（§5.3）。
3. **禁止补丁套补丁——满足。** 登记不是旁路：方案清单与实际交付面收成单一表示，未新建兼容层；`main.js:269` 的结构决策权威已从审核报告收归方案 §3.1（§2.2 第 5 行）；`grep -rn "m1-fix-r2" src/` 0 命中。
4. **禁止给不存在的东西加判定——满足。** 本轮只加文档条目与两行注释，无新公开面、无新分支、无预拆文件；`verify-readers keys=856` 与上轮同值（§5.2）。
5. **必须留下良好的修改空间——不满足（阻断）。** 同一事实两处表示且互斥：`m1-report.md` 的交付面表与当前树 9 行不符、列着一件已删文件（`services.js`）、把 `posted-at.js` 仍写作 642 的权威实现点、行号指针 `construction-plan.md:523` 因本次变更位移而失效（§5.4 四项实跑）。这正是「同一事实不得在多处重复表示」要防的失配。

**阻断计数：1**（最高要求 5 · I3 下游引用同步）。

---

## ⑨ 末行

R03 四子项全部闭合（a 20056>20000／b 两件归位且 21＝21／c 五件哈希首尾相接／d 方案无 20684）。唯一阻断在 M1 报告未随变更同步：`m1-report.md:17` 的行号指针因本次插入三行而失效（523 现为空行，M1 行在 526），另有 9 行旧字节、1 件已删文件、2 处已删文件被当作权威实现点。

FIRST_REVIEW: FAIL/1
