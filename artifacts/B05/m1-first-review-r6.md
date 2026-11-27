# B05 施工 · M1 一审增量 r6（只判 R05 补正申报是否闭合）

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**；勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**；超限只能按功能边界拆分，禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本轮范围＝二审增量 r2 的 **R05／I1**（证据文件实改漏申报）经整改 r4 后是否闭合。r5 已判过的四项（行号指针／交付面表／已删文件引用／`main.js` 字节）不重判；方案与 seq 覆盖不重判。

## 0 · 审核对象（自核哈希，不采信派单）

```text
$ sha256sum artifacts/B05/evidence/receipts.md artifacts/B05/m1-fix-r2.md artifacts/B05/m1-fix-r4.md artifacts/B05/m1-second-review-r2.md
7a74201ee65834c91e81b2d137dd402b13fcb57b6bed825b49ed3f5fcadd5089 *artifacts/B05/evidence/receipts.md
0c702ac649bd6eeda1ff50686ff87e2882ac570d1eae248810c65583a3f55f21 *artifacts/B05/m1-fix-r2.md
8309ef064351321d56f2004e0e69498999a90519a7a769c117398c6024010629 *artifacts/B05/m1-fix-r4.md
7a48d5aa704dd5814c8d795237c0dfa5e025d356fa289e95971a9ef0c635dc13 *artifacts/B05/m1-second-review-r2.md

$ stat -c '%s %y %n' artifacts/B05/evidence/receipts.md artifacts/B05/m1-fix-r2.md artifacts/B05/m1-fix-r4.md artifacts/B05/m1-second-review-r2.md
2245 2026-11-15 19:21:30.837195900 +0800 artifacts/B05/evidence/receipts.md
16075 2026-11-15 19:22:45.091457300 +0800 artifacts/B05/m1-fix-r2.md
8558 2026-11-15 21:14:29.597426700 +0800 artifacts/B05/m1-fix-r4.md
34413 2026-11-15 21:09:33.470585700 +0800 artifacts/B05/m1-second-review-r2.md
```

- 补正申报 `m1-fix-r4.md`：8558 B / `8309ef06…`，末行 `FIX: 1/1`（`tail` 已核）。
- 被判未申报文件 `receipts.md`：2245 B / `7a74201e…`，与二审 r2 `RECEIPTS_NOW` 同值；mtime 19:21:30，**本轮未被改**。
- 被补正旧申报 `m1-fix-r2.md`：16075 B / `0c702ac6…`，与 r3 记录同值；mtime 19:22:45，**本轮未被改**。

## 1 · 四条逐条「红→绿→命令与实际输出」

### ① 补正是否满足二审的最低要求

二审 r2 的最低要求原文（`m1-second-review-r2.md:257-260`）：

```text
最小补正建议：只补齐实改申报，不改判据/产品/账目终态。非代码对象可按以下原文→应改为修订或另附同等清晰的补充申报：

- `m1-fix-r2.md:14` 原文“涉及改动（全部在 src/、tests/）：”→“涉及改动（源码、测试及证据登记同步）：”。
- 在其文件表补一行：`artifacts/B05/evidence/receipts.md`｜跨批登记改为待依赖 @B02（604/609），转换权威宿主改为 yandere.js，明确 642 不得整行记已实现｜依赖登记/证据同步。
```

**红（改前）**——用我自己的命令复现二审所指缺陷：

```text
$ sed -n '14p' artifacts/B05/m1-fix-r2.md
涉及改动（全部在 `src/`、`tests/`）：
$ sed -n '16,23p' artifacts/B05/m1-fix-r2.md
| 文件 | 改动 | 对应 |
|---|---|---|
| `src/server/platform/works/admission.js` | … | R01 |
| `src/server/waterfall/sort-key.js` | … | R02 |
| `src/server/waterfall/prefs.js` | … | R04 |
| `src/server/platform/adapters/yandere.js` ＋ `danbooru.js`；**删除** `posted-at.js` | … | R03 |
| `src/server/waterfall/routes.js` ＋ `src/server/main.js`；**删除** `waterfall/services.js` | … | R03 |
| `tests/integration/waterfall/view.test.js` ＋ … | … | R01/R02 |
$ for f in m1-fix-r1 m1-fix-r2 m1-fix-r3 plan-change-r1 plan-change-fix-r1; do printf "%s HITS=%s\n" "$f" "$(grep -c 'receipts\.md' artifacts/B05/$f.md)"; done
m1-fix-r1 HITS=0
m1-fix-r2 HITS=0
m1-fix-r3 HITS=0
plan-change-r1 HITS=0
plan-change-fix-r1 HITS=0
```

（上表中「改动」列的 `…` 为我摘录时的省略，文件列与「对应」列逐字照录；红态判据只用文件列与命中数。）

即：第 14 行断言「全部在 `src/`、`tests/`」，第 16-23 行六行表只有源码/测试，五份申报对 `receipts.md` 零命中——缺陷成立且可复现。

**绿（改后）**——补正申报是否补齐三件：

```text
$ grep -n 'evidence/receipts\.md' artifacts/B05/m1-fix-r4.md | head -3
30:| 路径 | `artifacts/B05/evidence/receipts.md` | — |
32:| 改后字节 / SHA-256 | 2245 B / `7a74201ee65834c9…` | 本席实算：… |
37:现文位置 `artifacts/B05/evidence/receipts.md:25-29`，逐句原文引用（本席亲自读文件取得，未改写措辞）：

$ sed -n '18,22p' artifacts/B05/m1-fix-r4.md
`artifacts/B05/m1-fix-r2.md` 第 14 行原文：

> 涉及改动（全部在 `src/`、`tests/`）：

这句是**错的**：r2 整改当时除 `src/`、`tests/` 外，还实际修改了 `artifacts/B05/evidence/receipts.md`（2056 → 2245 B），该文件未列入 ：16-23 的文件表，五份整改/变更申报全文对 `receipts.md` 的命中均为 0（二审 r2:230-236 实测）。即二审 r2 §4 R05 所判：**实改存在，申报面未列**，违反 I1。
```

三处改动内容逐条对上：

```text
$ awk 'NR>=47 && NR<=63 {printf "%d: %s\n", NR, $0}' artifacts/B05/m1-fix-r4.md | cut -c1-120
47: **① 跨批定性改判**
50: - 改后说法：「seq 642 的 P 侧日期缺口属**待依赖 @B02（seq 604/609）**（r1 整改改判，见 `m1-report.md` §5-1；原「批内偏差」定性作废）」（:25-26）。
53: **② 转换权威宿主更新**
56: - 改后说法：「接入时走同一 `toPostedAtMs` 权威符号（现宿主 `yandere.js`，R03 折回）」（:28）。
59: **③ 记账红线新增**
62: - 改后说法：「账上 642 不得整行记『已实现』」（:29）。
```

四项判定：

| 要求 | 落点 | 判定 |
|---|---|---|
| 点名路径 | `m1-fix-r4.md:30`（改动账表「路径」行）、`:37`（逐句引用前指位） | 满足 |
| 三处改动内容 | `:47` 跨批定性改判／`:53` 转换权威宿主更新／`:59` 记账红线新增，每处给「改前说法／改后说法／为什么必须改」 | 满足 |
| 认领 `m1-fix-r2.md:14` 为错，含行号且行号自核 | `:18-22`；我用 `sed -n '14p'` 实测该行正是「涉及改动（全部在 `src/`、`tests/`）：」，`:16-23` 实测为六行 src/tests 表 | 满足（行号真实、非自述） |
| 选「另附同等清晰的补充申报」而非改旧句 | `:24` 明写「本补正只补申报面……`m1-fix-r2.md` 及既有报告、证据原样保留」；二审 :257 显式允许两选一（:259-260 给两个具体选项） | 满足（形态合法，见 O-r6-4） |

**结论：① 闭合。** 补正不是自述「已补」，而是把二审点名的三件（路径／三处内容／错误句认领）逐件落到可核行号上，且行号我逐条上树核过。

### ② 数字与哈希

**绿：`receipts.md` 现值的三项实测**

```text
$ stat -c "%s" artifacts/B05/evidence/receipts.md
2245
$ sha256sum artifacts/B05/evidence/receipts.md | cut -c1-16
7a74201ee65834c9
$ sed -n '25,29p' artifacts/B05/evidence/receipts.md
- seq 642 的 P 侧日期缺口属**待依赖 @B02（seq 604/609）**（r1 整改改判，见 `m1-report.md` §5-1；
  原「批内偏差」定性作废）——Y/D 完整生产链已闭环、排序链乙段成立；P 侧取日期须对每个 illust
  加一次 `/ajax/illust/:id` 详情请求，属 B02 采集面（604/609）的消费接线，接入时走同一
  `toPostedAtMs` 权威符号（现宿主 `yandere.js`，R03 折回），无需新迁移、无新机制；
  账上 642 不得整行记「已实现」。
```

期望值 2245 B / `7a74201ee65834c9` 全部对上（我本轮自己算，不采信补正申报的 `stat` 输出）。

**逐句一致：三处「改后说法」对 `receipts.md:25-29`**

先核补正申报的整块引用（`m1-fix-r4.md:40-44`，带行号前缀）与原文（`receipts.md:25-29`）：

```text
$ node D:/tmp/b05-r6-quote2.cjs
BLOCK_LINES=5 TARGET_LINES=5
BLOCK_EXACT=true
```

再核三处内联「改后说法」是否真在原文中（空白归一化后逐字比对）：

```text
$ node D:/tmp/b05-r6-quote3.cjs
Q1=true
Q2=false
Q3_ORIG=true
Q3_NESTED=false

$ node D:/tmp/b05-r6-quote4.cjs
Q2_WS_INSENSITIVE=true
Q3_NESTED_NORMALIZED=true
```

- ① 逐字命中（`Q1=true`）。
- ② 差异只有换行处的空格：原文在「同一」后换行、缩进两格再接 toPostedAtMs，补正写作同一行且两词之间留一个空格；空白归一化后命中。
- ③ 差异只有嵌套引号：原文 `「已实现」`，补正写作 `『已实现』`（因整句已被 `「」` 包住，内层改 `『』` 避免同层引号）；引号归一化后命中。

三处措辞、词序、结论与原文一致；权威的逐句引用（`:40-44` 五整行）为 `BLOCK_EXACT=true`。差异形态记 O-r6-3，不构成阻断。

**改前值 2056 B / `2a3d2cad…`：不可复算，按派单要求记观察项**

```text
$ sed -n '230,236p' artifacts/B05/m1-second-review-r2.md
RECEIPTS_BEFORE 2056 2a3d2cad610e57b72a0581ef52b8ff14992d212c9e8701b91aed98ad6dbb7f59 ORIGINAL_TOOL_BYTES_MATCH=True
RECEIPTS_NOW 2245 7a74201ee65834c91e81b2d137dd402b13fcb57b6bed825b49ed3f5fcadd5089
DECLARED_RECEIPTS_PATH artifacts/B05/m1-fix-r1.md HITS=0
DECLARED_RECEIPTS_PATH artifacts/B05/m1-fix-r2.md HITS=0
DECLARED_RECEIPTS_PATH artifacts/B05/m1-fix-r3.md HITS=0
DECLARED_RECEIPTS_PATH artifacts/B05/plan-change-r1.md HITS=0
DECLARED_RECEIPTS_PATH artifacts/B05/plan-change-fix-r1.md HITS=0
```

- 补正申报 `:31` 引的行号 `m1-second-review-r2.md:230` **正是** `RECEIPTS_BEFORE` 那一行（我用 awk 逐行打印核过：228 空行／229 围栏／230 BEFORE／231 NOW），引用位置准确。
- 改前副本不存在于树：`git status --porcelain artifacts/B05/evidence/receipts.md` 输出 `?? artifacts/B05/evidence/receipts.md`（该文件未被 git 跟踪，`git log` 无任何提交），故 git 侧也没有改前 blob 可取证。按派单明示：**不判它错**，记「改前值不可复算」为观察项（O-r6-1）。
- 补正申报自己也写明了这一点（`:31`「旧文件已不存在，改前值无法重算，只能引用该在案记录」）——没有把不可复算的值当成实测值冒充。

**结论：② 闭合。**

### ③ 越界

**绿：指纹与 mtime**

```text
$ node D:/tmp/b05-fp.cjs
FILE=375 BYTES=24853
SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162
```

与 r5 收工态逐字节相同（`src`＋`tests` 零改动）；补正申报 `:96` 声称「与开工完全一致」成立。

**越界枚举——两种截止时刻都给出来**

```text
$ find . -path ./.git -prune -o -type f -newermt "2026-11-15 21:12:54" -print
./artifacts/B05/m1-fix-r4.md

$ find . -path ./.git -prune -o -type f -newermt "2026-11-15 21:12:00" -print | sort
./HANDOFF.md
./artifacts/B05/m1-fix-r4.md

$ stat -c '%y %s %n' HANDOFF.md artifacts/B05/m1-fix-r4.md
2026-11-15 21:12:33.276738200 +0800 92013 HANDOFF.md
2026-11-15 21:14:29.597426700 +0800 8558 artifacts/B05/m1-fix-r4.md
```

- 按补正申报自述的开工时刻 `21:12:54` 枚举：命中仅本单一件，与其 `:74-78` 的原文一致。
- 按派单字面的 `21:12:00` 枚举：多出 `./HANDOFF.md`（92013 B，21:12:33）——这是**主控的交接文档**，早于开工时刻 21 秒，非 B05 交付物、非执行方产物。两者不冲突，但截止时刻定义必须写明，记 O-r6-2。

**两件被判「未被改」的文件，我自己在文件上核**

```text
$ stat -c "%y %n" artifacts/B05/evidence/receipts.md artifacts/B05/m1-fix-r2.md
2026-11-15 19:21:30.837195900 +0800 artifacts/B05/evidence/receipts.md
2026-11-15 19:22:45.091457300 +0800 artifacts/B05/m1-fix-r2.md
```

两件 mtime 分别为 19:21:30 与 19:22:45，均早于 21:12:54 约 1 小时 50 分；哈希与 r5／r3 在案值相同（`7a74201e…`／`0c702ac6…`）。补正申报 `:86` 的断言成立。

**结论：③ 闭合。**

### ④ 是否引入新的申报面失配

逐项核补正申报新引入的可核断言：

| 补正申报断言 | 我的核法 | 结果 |
|---|---|---|
| `:30` 路径＝`artifacts/B05/evidence/receipts.md` | 文件存在、`stat` 2245 B | 对 |
| `:31` 改前 2056 B / `2a3d2cad…`，来源 `m1-second-review-r2.md:230` | `awk` 打印 `:230` | 行号对、值对（不可复算，见 O-r6-1） |
| `:32` 改后 2245 B / `7a74201e…` | `stat`＋`sha256sum` | 对 |
| `:22` 「该文件未列入 ：16-23 的文件表」 | `sed -n '16,23p'` 六行全为 src/tests | 对 |
| `:22` 「五份申报对 `receipts.md` 命中均为 0」 | 五个 `grep -c` | 全 0，对 |
| `:22` 「二审 r2:230-236 实测」 | 该区间正是 BEFORE/NOW/五条 HITS 块 | 对 |
| `:78` 「命中仅一件」 | 以 `21:12:54` 枚举 | 对（边界见 O-r6-2） |
| `:96` 「指纹与开工完全一致」 | `a4e8754e…` 与 r5 同值 | 对 |
| `:110` 「357 件代码文件 ≤20000 B 态未变」 | 代码扩展名文件计 357，代码扩展名超 20000 B 计 0 | 对（口径见 O-r6-5） |
| `:115` 「未改任何口径、未新增计划、无『后续将……』表述」 | 全文 `grep -n '后续将'` | 唯一命中即 `:115` 这句自述本身（`HITS=1`），无实际前瞻承诺 |

```text
$ find src tests -type f \( -name '*.js' -o -name '*.mjs' -o -name '*.cjs' -o -name '*.jsx' -o -name '*.ts' -o -name '*.tsx' -o -name '*.vue' -o -name '*.css' -o -name '*.scss' -o -name '*.sass' -o -name '*.less' -o -name '*.html' \) | wc -l
357
$ find src tests -type f \( -name '*.js' -o -name '*.mjs' -o -name '*.cjs' -o -name '*.jsx' -o -name '*.ts' -o -name '*.tsx' -o -name '*.vue' -o -name '*.css' -o -name '*.scss' -o -name '*.sass' -o -name '*.less' -o -name '*.html' \) -size +20000c -printf '%s %p\n'
（无输出）
```

未发现新的数字／路径／引用失配。**结论：④ 无新增失配。**

## 2 · 增量资格 I1—I4

| 项 | 定义 | 本轮实测 | 判定 |
|---|---|---|---|
| **I1 改动完备性** | 整改申报必须列全它实际改的每一件 | 本轮整改只新增 `m1-fix-r4.md` 一件（`find -newermt 21:12:54` 唯一命中）；审核对象侧零改动：`receipts.md` 2245 B / `7a74201e…`、`m1-fix-r2.md` 16075 B / `0c702ac6…`、指纹 `a4e8754e…`，三项与 r5 在案值相同 | 通过 |
| **I2 红→绿复现** | 阻断须能用审核方自己的命令复现出「改前红、改后绿」 | 红：`sed -n '14p'` 得假句、`sed -n '16,23p'` 得六行 src/tests 表、五份申报 `HITS=0`；绿：`:30` 路径、`:47/:53/:59` 三处改动、`:18-22` 带行号认领、`BLOCK_EXACT=true` | 通过 |
| **I3 消费端反证** | 改动方向正确还不够，要证明下游消费方与改动同源 | 消费方三处全部同源：`m1-report.md:162`（§5 顶部改判引用块「原『批内偏差』定性作废」）、`m1-report.md:174`（§5-1 第 1 条改判为待依赖 @B02 604/609）、`m1-report.md:30`（seq 642 状态列「Y/D 已实现（写入链闭环）；P 侧**待依赖 @B02（604/609）**」）。全树 `批内偏差` 的现行命中只剩「定性作废」的转述与历史报告，无任何一处仍把它当现行定性 | 通过 |
| **I4 增量资格** | 本轮只能判本轮增量，不得转写旧轮结论 | 相对 r5，`src`＋`tests` 零字节改动（`FILE=375 BYTES=24853 SHA=a4e8754e…`），新增物只有本报告；r5 的 `PASS/5` 未被我引用为本轮结论，本报告只判 R05 | 通过 |

## 3 · 候选指纹与体积（实跑）

```text
$ node D:/tmp/b05-fp.cjs
FILE=375 BYTES=24853
SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162

$ find src tests -type f | wc -l
375
$ find src tests -type f -size +20000c -printf '%s %p\n'
266981 src/server/pinyin-table.json
```

- 指纹与 r4／r5 逐字节相同：本轮无代码改动。
- 超 20000 B 的文件只有 `src/server/pinyin-table.json`（数据表，不在 pre-commit 的 12 个代码扩展名内）；**代码扩展名**超限计 0（见 §1④ 的 find 输出）。口径差异记 O-r6-5，不作为整改要求。

## 4 · 观察项（只列不计阻断）

**O-r6-1 · 改前值 2056 B / `2a3d2cad…` 不可复算。** 改前副本不在树（`git status` 为 `??`，该文件未被 git 跟踪，`git log` 无提交），无法用字节重建证明。补正申报已如实标注「旧文件已不存在，改前值无法重算，只能引用该在案记录」，并给出可核来源 `m1-second-review-r2.md:230`（行号我已上树核过）。按派单明示，不判错。

**O-r6-2 · 越界枚举的截止时刻定义。** 派单字面命令用 `21:12:00`，会同时枚举到 `./HANDOFF.md`（92013 B，mtime 21:12:33）；补正申报用的是自述开工时刻 `21:12:54`，此时只命中它自己。两者不冲突（`HANDOFF.md` 是主控交接文档，早于开工 21 秒，非 B05 交付物），但「越界自证」的截止时刻来自被审方自述，不是外部锚点——若日后要求强约束，宜以派单签发时刻为准。本轮不作为阻断。

**O-r6-3 · 三处内联引用的排印差异。** ② 在换行处补了一个空格：原文把「同一」与 toPostedAtMs 分置两行（第二行缩进两格），补正合成一行并在两词间留一个空格；③ 把内层引号由「已实现」写成『已实现』。词序、措辞、结论均一致，且 `:40-44` 的五整行权威引用为 `BLOCK_EXACT=true`。属排印层面，不构成同源失配。

**O-r6-4 · 旧句本体未改。** 补正选的是二审给出的第二个选项（另附同等清晰的补充申报），`m1-fix-r2.md:14` 原文仍留在原处。二审 `:257` 显式允许「修订或另附同等清晰的补充申报」两选一，且本项目「证据只增不改」要求不改历史报告，故形态合法；代价是只读 `m1-fix-r2.md` 而不读补正的读者仍会看到那句错的，须靠补正 `:18-22` 的显式认领兜住。

**O-r6-5 · 20 KB 口径。** 补正申报 `:110` 的「357 件代码文件 ≤20000 B」按 12 个代码扩展名口径成立（实测 357 件、超限 0）；同目录下 `src/server/pinyin-table.json` 266981 B 属数据文件，不在 pre-commit 的扩展名清单内。仅记录口径边界，不要求整改、不新增校验。

## 5 · 五项最高要求逐条表态（本轮可判范围）

1. **功能完整**——就本轮可判范围满足。本轮无代码、无 seq 义务变化；R05 闭合后，`receipts.md:29` 的「账上 642 不得整行记『已实现』」与 `m1-report.md:30` 的「Y/D 已实现；P 侧待依赖 @B02（604/609）」同源，P 侧缺口没有被补正洗成已实现。M1 的功能完整性判定属全量轮与本批 gate，不由本报告作出。
2. **模块化**——满足。`src`＋`tests` 零字节改动（`a4e8754e…` 与 r5 同值），代码扩展名超 20000 B 计 0；本单只增一份文档。
3. **禁止补丁套补丁**——满足。补正以**新增申报**完成，未在 `m1-fix-r2.md` 上打补丁、未覆写旧结论；同一事实（跨批定性、转换宿主、记账红线）仍只有 `receipts.md:25-29` 一个权威处，`m1-report.md:162/174` 是引用而非第二实现。
4. **禁止给不存在的东西加判定**——满足。补正 `:112` 自述「不新增任何判定/校验/公开面」，我核过：本轮无新代码、无新公开面；② 恰是消除对已删除 `posted-at.js` 的失效指向。
5. **必须留下良好的修改空间**——满足。补正独立成文（8558 B），三处改动逐条给「改前／改后／为什么必须改」，后续勾选可直接引用 `m1-fix-r4.md` 与 `receipts.md:25-29`，不需要再读两份整改报告的交叉推理。

**阻断：0。** 观察项 5 条（O-r6-1…O-r6-5），均不属功能缺漏、也不属同源失配。

## 6 · 本轮未验证清单（诚实清单）

- **未跑 `node --test`**：本轮只新增文档、`src`＋`tests` 零字节改动（指纹与 r5 逐字节相同），但我仍按「未验证」登记，不以推理代替实跑。
- **未复算改前 2056 B / `2a3d2cad…`**：树内无改前副本、git 无该文件提交，无法重建（O-r6-1）。
- **未核二审 r2 的其余结论**（R01—R04、I1—I4 表、`m1-second-review-r2.md` 的其他段落）：本轮只读其 §4 R05 与 `:230-236`、`:257-260` 三处。
- **未核 `HANDOFF.md` 的写入者**：只核到其 mtime 21:12:33 早于补正开工 21:12:54，未追查是主控哪一步写入（O-r6-2）。
- **未核 `src/server/pinyin-table.json` 的来源与用途**：只核到它 266981 B、不在 12 个代码扩展名内、指纹未变（O-r6-5）。
- **未核 seq 覆盖与勾选表**：按派单，seq 覆盖不在本轮范围。

## 7 · 本轮未重判的面

- r5 已判的四项（行号指针 526、交付面表 `STALE=0`、已删文件引用、`main.js` 19906 B）**未重判**，也未把 r5 的 `PASS/5` 当作本轮依据。
- 方案（`construction-plan.md`）与方案变更链、M1 的 39 条 seq 覆盖、r1—r4 已闭合的 F1／F2／F3／R01—R04，**均未重判**。
- 本报告只回答一件事：**R05／I1 经整改 r4 后是否闭合**。答案：闭合。这是增量结论，不构成 M1 的全量验收、不构成 B05 批次收口、也不构成任何 G 行终态判定。

FIRST_REVIEW: PASS/5
