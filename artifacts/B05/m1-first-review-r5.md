# B05 施工 · M1 一审增量 r5（只判 I3 下游引用同步）

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**；超限只能按功能边界拆分，禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本轮范围：r4 唯一阻断（M1 报告未随整改同步）是否闭合 ＋ 是否引入**新的同源失配**。不重判方案（已两审收口）、不重跑功能面（本轮零代码改动）、不重判 seq 覆盖（仍 153/153）。

**结论：阻断闭合，`FIRST_REVIEW: PASS/5`（5 项观察，均不占阻断位）。**

审核对象（自核哈希，未采信派单）：`m1-fix-r3.md` 14158 B／`34e52949fe8577fa`，mtime 20:43，末行 `FIX: 4/4`；`m1-report.md` 20778 B，mtime 20:41；`construction-plan.md` 144652 B／`ac78309e…`，mtime 20:01（未动）；`rule-table.md` 102100 B／`b43b7d96…`，mtime 10:42（未动）；`m1-first-review-r4.md` 23206 B／`8d4100c8…`，mtime 20:34（未动）。

---

## ① 四项逐条：改前 → 改后 → 复算命令与实际输出

### ①-a 行号指针

**改前（r4 记录）**：`m1-report.md:17` 写 `construction-plan.md:523`，而 523 当时已是空行。

**改后实际**：

```text
$ awk 'NR==526{print substr($0,1,60)}' artifacts/B05/construction-plan.md
| M1 读模型与排序筛选（服务端） | 4、640—674、1034、1069、1073 | 39 | `waterf
$ sed -n '523p' artifacts/B05/construction-plan.md | cat -A
$
$ grep -n "construction-plan.md:[0-9]" artifacts/B05/m1-report.md
17:- 范围＝方案 §9 M1 行（`construction-plan.md:526`（M1 行））：39 条 seq——4、640—674、1034、1069、1073。
```

报告只有这一处指向方案行号，取值为 **526**，与 awk 打出的 M1 行同号；无「改前 523／改后 526」并存的自相矛盾。**闭合。**

### ①-b 交付面表：9 行旧字节 ＋ 1 件已删文件

**改前（r4 记录）**：`TABLE_ROWS_OK=12 TABLE_ROWS_STALE=9`，含 `MISSING_FILE … services.js declared=1292`。

**改后实际**：

```text
$ node D:/tmp/b05-r4-m1report.cjs
TABLE_ROWS_OK=20 TABLE_ROWS_STALE=0
$ grep -n "services\.js" artifacts/B05/m1-report.md
（无输出，exit=1）
```

`TABLE_ROWS_OK` 12→20、`STALE` 9→0，与派单预期（8 行改对＋1 行删除）一致；`services.js` 在全文零命中，既不在交付面表也不在实现位置列。表内 20 行逐行对树（脚本按 `stat` 实测，不读散文）。**闭合。**

### ①-c 把已删文件当权威实现点

**改前（r4 记录）**：L30 `posted-at.js#toPostedAtMs`、L108 `输出侧权威 posted-at.js`、L188 `waterfall/services.js＝瀑布流域装配`、L225 `waterfall/services.js`。

**改后实际**：

```text
$ grep -n "posted-at\.js\|waterfall/services\.js\|createWaterfallServices" artifacts/B05/m1-report.md
（无输出，exit=1）
$ grep -n "yandere.js:22" artifacts/B05/m1-report.md
30:| 642 | `platform/adapters/yandere.js:22#toPostedAtMs`（B05-N7 定名）…
107:| `src/server/platform/adapters/yandere.js` / `danbooru.js` | `fetchPosts` 输出 `postedAt`（输出侧权威 `yandere.js:22#toPostedAtMs`，`danbooru.js` 从其导入；B05-N1 实际路径） |
```

642 的实现位置落到 `yandere.js:22`，本席上树核该行：

```text
$ awk 'NR==22{print}' src/server/platform/adapters/yandere.js
export function toPostedAtMs(raw, unit) {
$ sed -n '1,10p' src/server/platform/adapters/danbooru.js | grep -n "toPostedAtMs"
7:import { toPostedAtMs } from './yandere.js';
```

单一权威未复制（danbooru 从 yandere 导入）。另核 `createWaterfallRoutes` 是否为真符号：

```text
$ awk 'NR==48{print NR": "$0}' src/server/main.js
48:import { createWaterfallRoutes } from './waterfall/routes.js';
$ grep -rn "createWaterfallServices" src tests | wc -l
0
```

**闭合。**

### ①-d 修改面字节

**改前（r4 记录）**：`m1-report.md:104` 写 `src/server/main.js`（19747 B）。

**改后实际**：

```text
$ stat -c%s src/server/main.js
19906
$ awk 'NR==103{print substr($0,1,90)}' artifacts/B05/m1-report.md
| `src/server/main.js`（19906 B） | B05 装配接线（`createWaterfallRoutes`＋路由 spread；`crawl/startup.js` 拆分后回限内） |
```

报告值与实测值一致。同表另抽 3 条对树（该表只写「改什么」，故核断言是否为真）：

```text
$ grep -n "checkKey\|validatePrefValue" src/server/crawl/task-routes.js | head -3
22:function checkKey(key) {
23:  if (key !== TASK_SPLIT_RATIO && !isWaterfallPref(key)) fail(404, 'pref_not_found');
64:        return { key: params.key, value: prefs.set(params.key, validatePrefValue(params.key, body?.value)) };
$ grep -n "listRoundIds" src/server/crawl/repository.js | head -2
189:    listRoundIds() {
$ grep -n "setSelection(artistId, true)" src/server/identity/binding.js
206:    repo.setSelection(artistId, true);
```

三条断言（白名单＋PUT 按键值校验、`listRoundIds()`、否认分支增 `setSelection`）均与树一致。**闭合。**

### ①-e 是否引入新的同源失配（全文件审计，不只四项）

按「报告里出现的每个文件路径＋字节」与「每个源码行号指针」逐一对树，不看散文：

```text
$ node D:/tmp/b05-r4-m1report.cjs
TABLE_ROWS_OK=20 TABLE_ROWS_STALE=0
$ grep -no "[a-z-]*\.js:[0-9]\+\(—[0-9]\+\)\?" artifacts/B05/m1-report.md | sort -u
28:binding.js:204        → src/server/identity/binding.js:204-206（204/205 注释，206 setSelection）✓
28:repository.js:241     → identity/repository.js:241 ensureArtistFromFolder ✓
30:yandere.js:22         → adapters/yandere.js:22 toPostedAtMs ✓
107:yandere.js:22        → 同上 ✓
171:pixiv.js:46           → adapters/pixiv.js:46 async fetchIllust ✓
$ grep -c "19747\|3018\|3612\|3337\|4732\|2485\|1292\|5371\|14322\|4936" artifacts/B05/m1-report.md
0
```

五处源码行号指针逐条上树核对全部命中；九个旧字节数零残留；`4935` 只剩 1 处（`repository.js` 的现值，未变，正确）。其余字节表述仅 `19906 B`（现值）、`20000 B`（上限）、`21364 B`（拆分前历史值，见 O-r5-4）、`4631 B`（夹具）、`5000 B`（新文件上限）。**未引入新的同源失配。**

---

## ② I1—I4 增量资格

| 判定项 | 结论 | 证据 |
|---|---|---|
| **I1 改动完备性** | 申报 4 项＝实际 4 块，无多改 | 整改窗口（20:35 后）全仓只有两个文件变动：`m1-report.md`（20:41）与新建的 `m1-fix-r3.md`（20:43）——`find artifacts ledger src tests -type f -newermt "2026-11-15 20:35"` 输出仅此两行。`src`／`tests` 指纹未变、方案 `ac78309e…` mtime 20:01 未动、`rule-table.md` `b43b7d96…` mtime 10:42 未动、上轮报告 `8d4100c8…` mtime 20:34 未动。四项逐条对表见 §①。 |
| **I2 红→绿复现** | 四条全部红→绿 | a：`523`（空行）→`526`（M1 行）；b：`STALE 9→0`、`MISSING services.js→0 命中`；c：`posted-at.js／services.js／createWaterfallServices` 4 处→0 处，642 落 `yandere.js:22`；d：`19747→19906`＝`stat` 实测。命令与输出见 §①，均为本席本轮重跑，未引整改报告数字。 |
| **I3 消费端反证** | 通过 | 账目回填要引「实现位置＋字节」：20 行交付面表逐行存在且字节相符；642 的实现位置指向真实存在的 `yandere.js:22`；修改面表 `main.js` 为现值。任一处仍指向旧值/已删文件＝0（§①-b／①-c／①-e 三处扫描均空）。 |
| **I4 增量资格** | 成立 | 本轮只动一份报告文档：候选 `FILE=375 BYTES=24853 SHA=a4e8754e…` 与 r4 完全相同（零代码改动）；新增产物只有 `m1-fix-r3.md`。按增量审，不重判方案与功能面。 |

---

## ③ 候选指纹与体积（本席实跑）

```text
$ node D:/tmp/b05-fp.cjs
FILE=375 BYTES=24853
SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162

$ find src tests -type f (12 扩展名) -size +20000c | wc -l
0
COUNT_GT20K=0
CODE_FILES=357

$ find src tests -type f -newermt "2026-11-15 20:35"
（无输出）
```

SHA 与 r4 开工／收工逐字节相同 ⇒ `src`＋`tests` 本轮零改动，符合派单要求。

功能面仅作反证（本轮零代码改动，不据此判功能）：

```text
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 837
ℹ pass 836
ℹ fail 0
ℹ skipped 1
EXIT=0
```

---

## ④ 五项最高要求逐条表态

1. **功能完整——满足（本轮范围）。** 本轮零代码改动，`src`＋`tests` 指纹与 r4 逐字节相同；39 条 seq 判定不变（沿用 r4 §④：16 已实现／6 部分／17 未实现有归属）；`node --test` 837／836／0 fail／1 skip 仅作反证。本轮不重判 seq 覆盖。
2. **模块化——满足。** `COUNT_GT20K=0`、`CODE_FILES=357`；`main.js` 19906 B／`startup.js` 1317 B 均 ≤20000；报告引用的 `yandere.js:22`、`routes.js` 装配点与树一致，依赖方向未被报告改写。
3. **禁止补丁套补丁——满足。** 本轮只修正报告的过期引用，未新增任何实现或旁路；`services.js`／`posted-at.js` 的职责各自有唯一落点（`routes.js`／`yandere.js`），报告与树现已一致，不再出现「同一事实两处互斥」。
4. **禁止给不存在的东西加判定——满足。** 未新增公开面、未新增校验、未新增口径段；`createWaterfallServices`（不存在符号）已从报告移除，改为真实符号 `createWaterfallRoutes`（`main.js:48`）。
5. **必须留下良好的修改空间——满足。** 20 行交付面表逐行对树（`STALE=0`）；五处源码行号指针全部命中；九处旧字节零残留。报告现在只反映一份事实，账目回填可直接引用其实现位置与字节。

---

## ⑤ 本轮没验证到什么（诚实清单）

1. **没有逐字节 diff 报告改前／改后。** 改前副本未留存（无 git 基线、无 `.bak`），故「无多改」是由三条间接证据合成的：① 整改窗口内全仓只有两个文件变动；② 四项申报内容逐条在改后文本中命中且值正确；③ 全文件审计（20 行字节表＋5 处行号指针＋旧值扫描）零失配。若有第五处「改了但没申报且改后仍自洽」的编辑，本席这套方法查不出来。
2. **没核整改报告对「改前行号」的引用是否精确。** 整改报告用 `L78/L81/…` 指改前行号，本席只核了改后行号与内容，未复原改前文件逐行比对（同上，无基线）。
3. **没跑 e2e／Playwright**（本轮无前端改动，且 `test:e2e` 不在 `test` 脚本内）。
4. **没重跑方案校验器**（`verify-batch-plan`／`verify-schedule`／`verify-batch-table`／`verify-readers`）——本轮方案与账目零改动、`rule-table.md` 哈希未变，重跑不产生新信息；如主控要求出口 gate 齐全，可另跑。
5. **没核 `m1-report.md` 中非文件／非行号的叙述性断言**（例如 `21364 B` 这一拆分前历史值、§5-1 的 P 侧缺口描述），这些无法从当前树复算，见 O-r5-4。

---

## ⑥ 观察项（不占阻断位，与阻断分开编号）

- **O-r5-1｜整改报告的文件数写错。** `m1-fix-r3.md:75` 写「全表 21 文件逐行实测」，实际交付面表为 **20 行**（删掉 `services.js` 后由 21 变 20；`9+1` 服务端＋1 sql＋3 unit＋6 integration＝20）。该数字在整改报告里，不影响 `m1-report.md` 的正确性；建议下一轮顺手改为 20。
- **O-r5-2｜行号指针的括号嵌套。** `m1-report.md:17` 现为「（`construction-plan.md:526`（M1 行））」，两层全角括号相连，内容正确但读起来费劲；可写成「（`construction-plan.md:526`，M1 行）」。
- **O-r5-3｜`m1-report.md:68` 仍写「服务端 9 文件」。** 该句是对方案 §9 L526 的转述，而 §9 本轮按派单不得改；`waterfall/` 9 文件本身仍为真（`crawl/startup.js` 属既有 crawl 域）。承 r4 O-r4-2，属方案表述口径，不占阻断位。
- **O-r5-4｜`m1-report.md:186` 的 `21364 B` 无法复算。** 该值是拆分前的 `main.js` 历史尺寸（叙事用），当前树无历史版本可比对；同段 `:190` 的「拆后 19906 B」为现值、可复算。
- **O-r5-5｜测试总数口径。** 本席用 `package.json:13` 的 glob 得 837；此前 r4 报告与变更一审用裸 `node --test` 得 928。两者发现范围不同，不可互相引用。

---

## ⑦ 末行

四项阻断全部闭合：行号指针 523→526 与方案实际一致；交付面表 `TABLE_ROWS_OK=20 / STALE=0`、`services.js` 零命中；四处已删文件引用清零且 642 落 `yandere.js:22`（上树核实）；`main.js` 19747→19906＝`stat` 实测。整改只动 `m1-report.md` 一份文档，`src`＋`tests` 指纹与 r4 逐字节相同（`a4e8754e…`），未引入新的同源失配。

FIRST_REVIEW: PASS/5
