# B05 施工 · M1 整改 r3（唯一阻断：M1 报告未随两轮整改同步）

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**；勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**；超限只能按功能边界拆分，禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本轮只改 `artifacts/B05/m1-report.md`；出口即本报告。全部数字自行复算（`stat -c%s` / `awk` / 一审脚本重跑），未抄派单。改后行号为定稿后的最终行号（`services.js` 表行删除使其后各行号 −1，故改前行号与改后行号不同，均如实标注）。

---

## 第 1 条 · 行号指针失效（2.1）

**改前**（`artifacts/B05/m1-report.md:17`，改前）：

```text
- 范围＝方案 §9 M1 行（`construction-plan.md:523`）：39 条 seq——4、640—674、1034、1069、1073。
```

**改后**（`artifacts/B05/m1-report.md:17`，改后定稿）：

```text
- 范围＝方案 §9 M1 行（`construction-plan.md:526`（M1 行））：39 条 seq——4、640—674、1034、1069、1073。
```

**自证**（行号取自当前方案，实测输出）：

```text
$ awk 'NR==526{print substr($0,1,60)}' artifacts/B05/construction-plan.md
| M1 读模型与排序筛选（服务端） | 4、640—674、1034、1069、1073 | 39 | `waterf
$ sed -n '523p' artifacts/B05/construction-plan.md | cat -A
$
```

526 打出 M1 行首、523 为空行，与一审 §5.4① 判定一致。

**是否越界**：本轮只改了 `artifacts/B05/m1-report.md`（见文末 git 证明）。

---

## 第 2 条 · 交付面表 9 行旧字节 + 1 件已删文件（2.2）

**改前**（`artifacts/B05/m1-report.md` 改前 L78/L81/L82/L84/L85/L87/L90/L94/L98）：

```text
| `src/server/waterfall/sort-key.js` | 3018 |
| `src/server/waterfall/snapshot.js` | 3612 |
| `src/server/waterfall/view.js` | 3337 |
| `src/server/waterfall/prefs.js` | 4732 |
| `src/server/waterfall/routes.js` | 2485 |
| `src/server/waterfall/services.js`（组合根域内装配拆分，见 §5-3） | 1292 |
| `tests/unit/waterfall/sort-key.test.js` | 5371 |
| `tests/integration/waterfall/view.test.js` | 14322 |
| `tests/integration/waterfall/routes.test.js` | 4936 |
```

**改后**（`artifacts/B05/m1-report.md:78/81/82/84/85/89/93/97`，改后定稿；`services.js` 行整行删除）：

```text
78:| `src/server/waterfall/sort-key.js` | 4515 |
81:| `src/server/waterfall/snapshot.js` | 3890 |
82:| `src/server/waterfall/view.js` | 3603 |
84:| `src/server/waterfall/prefs.js` | 5000 |
85:| `src/server/waterfall/routes.js` | 4014 |
89:| `tests/unit/waterfall/sort-key.test.js` | 6423 |
93:| `tests/integration/waterfall/view.test.js` | 19525 |
97:| `tests/integration/waterfall/routes.test.js` | 5076 |
```

汇总量同步重算（表外引用同一张表数字的唯一两处，只换实测值、不新增口径）：`artifacts/B05/m1-report.md:207` 「9+2 个新文件全部 ≤4935 B」→「**9+1 个新文件全部 ≤5000 B**」（`services.js` 删除后瀑布流域仍 9 文件＋`startup.js` 1；10 件中最大为 `prefs.js` 实测 5000）。

**自证 1**（全表 21 文件逐行实测，非抄一审）：

```text
$ stat -c%s 逐行（节选与本条相关行；完整对表见文末附录 A）
4515 src/server/waterfall/sort-key.js
2154 src/server/waterfall/filter.js          （未变）
1564 src/server/waterfall/paging.js          （未变）
3890 src/server/waterfall/snapshot.js
3603 src/server/waterfall/view.js
4935 src/server/waterfall/repository.js      （未变）
5000 src/server/waterfall/prefs.js
4014 src/server/waterfall/routes.js
1189 src/server/waterfall/reveal.js          （未变）
MISSING src/server/waterfall/services.js     （确认已删）
1317 src/server/crawl/startup.js             （未变）
858  src/server/db/migrations/016_waterfall_meta.sql（未变）
6423 tests/unit/waterfall/sort-key.test.js
2963 tests/unit/waterfall/filter.test.js     （未变）
2378 tests/unit/waterfall/paging.test.js     （未变）
4631 tests/integration/waterfall/_waterfall-fixture.js（未变）
19525 tests/integration/waterfall/view.test.js
2457 tests/integration/waterfall/sort-key.test.js（未变）
3960 tests/integration/waterfall/prefs-restart.test.js（未变）
1985 tests/integration/waterfall/binding.test.js（未变）
5076 tests/integration/waterfall/routes.test.js
```

**自证 2**（一审脚本重跑，末行）：

```text
$ node D:/tmp/b05-r4-m1report.cjs
TABLE_ROWS_OK=20 TABLE_ROWS_STALE=0
```

`MISSING_FILE` 不再出现，`TABLE_ROWS_STALE=0`。

**是否越界**：本轮只改了 `artifacts/B05/m1-report.md`。

---

## 第 3 条 · 四处把已删文件当权威实现点（2.3）

先核落点（不落字前先实证）：

```text
$ awk 'NR>=22 && NR<=22{print NR": "$0}' src/server/platform/adapters/yandere.js
22:export function toPostedAtMs(raw, unit) {
$ grep -n "原 services.js 的域内组装折回本文件" src/server/waterfall/routes.js
8:// 装配说明（R03）：原 services.js 的域内组装折回本文件——§3.1「被谁调用」列即 routes 消费
```

**① 改前**（`m1-report.md:30`，改前；seq 642 行）：

```text
| 642 | `platform/adapters/posted-at.js#toPostedAtMs`（B05-N7 定名）＋`yandere.js/danbooru.js` 输出键＋…
```

**① 改后**（`m1-report.md:30`，改后）：

```text
| 642 | `platform/adapters/yandere.js:22#toPostedAtMs`（B05-N7 定名）＋`yandere.js/danbooru.js` 输出键＋…
```

**② 改前**（`m1-report.md:108`，改前；修改面表）：

```text
| `src/server/platform/adapters/yandere.js` / `danbooru.js` | `fetchPosts` 输出 `postedAt`（输出侧权威 `posted-at.js`，B05-N1 实际路径） |
```

**② 改后**（`m1-report.md:107`，改后）：

```text
| `src/server/platform/adapters/yandere.js` / `danbooru.js` | `fetchPosts` 输出 `postedAt`（输出侧权威 `yandere.js:22#toPostedAtMs`，`danbooru.js` 从其导入；B05-N1 实际路径） |
```

（导入关系实测：`danbooru.js:7` `import { toPostedAtMs } from './yandere.js';`，单一权威未复制。）

**③ 改前**（`m1-report.md:187—188`，改前；§5-3）：

```text
3. **组合根按功能边界拆分两文件**：B05 装配增量使 `main.js` 达 21364 B 超 20 KB，按最高
   要求 2 只能按功能边界拆：①`waterfall/services.js`＝瀑布流域装配（gates/priority/prefs/
   repository/view/reveal 的域内组装，组合根只留接线薄层）；②`crawl/startup.js`＝启动轮登记
```

**③ 改后**（`m1-report.md:186—188`，改后）：

```text
3. **组合根按功能边界拆分**：B05 装配增量使 `main.js` 达 21364 B 超 20 KB，按最高
   要求 2 只能按功能边界拆：①瀑布流域装配折回 `waterfall/routes.js`（gates/priority/prefs/
   repository/view/reveal 的域内组装，组合根只留接线薄层）；②`crawl/startup.js`＝启动轮登记
```

**④ 改前**（`m1-report.md:224—225`，改前；§⑥-5）：

```text
   预计算键，扩展点单一）；`main.js` 只增一个装配调用＋一行路由 spread（B05 装配细节全部在
   `waterfall/services.js`）；同一事实单一表示（`posted_at` 只在 work_source、下载状态只读
```

**④ 改后**（`m1-report.md:223—224`，改后）：

```text
   预计算键，扩展点单一）；`main.js` 只增一个装配调用＋一行路由 spread（B05 装配细节全部在
   `waterfall/routes.js`）；同一事实单一表示（`posted_at` 只在 work_source、下载状态只读
```

**自证**（已删文件名全文零命中——按一审「更稳妥做法」执行，交付面表与实现位置列均不含解释性残留）：

```text
$ grep -n "posted-at\.js\|waterfall/services\.js\|services\.js" artifacts/B05/m1-report.md
（无输出，exit=1）
```

**连带披露（同源死符号，随本条一并修正）**：修改面表 `main.js` 行改前写「`createWaterfallServices`＋路由 spread」，该符号已随 `services.js` 删除而不存在：

```text
$ grep -rn "createWaterfallServices" src tests
（无输出，0 命中）
$ awk 'NR==48{print NR": "$0}' src/server/main.js
48:import { createWaterfallRoutes } from './waterfall/routes.js';
$ awk 'NR==311{print NR": "$0}' src/server/main.js
311:  // 域内装配在 createWaterfallRoutes 内（R03），组合根只传域外依赖。
```

改后 `m1-report.md:103` 写 `createWaterfallRoutes`（与 `main.js:48`/`main.js:312` 实际接线一致）。属「同一事实（B05 装配接线点）不得保留已删符号」，非新增口径。

**是否越界**：本轮只改了 `artifacts/B05/m1-report.md`。

---

## 第 4 条 · 修改面字节旧值（2.4）

**改前**（`m1-report.md:104`，改前）：`| `src/server/main.js`（19747 B） | …`（派单 §2.4 写「9747 B」为笔误，改前实际文本为 19747——当前实测 19906，差 18 即 N1 注释增量的字节，与一审 §⑦ O-r4-1 一致。）

**改后**（`m1-report.md:103`，改后）：

```text
| `src/server/main.js`（19906 B） | B05 装配接线（`createWaterfallRoutes`＋路由 spread；`crawl/startup.js` 拆分后回限内） |
```

同表其余条目（`task-routes.js`、`crawl/repository.js`、`identity/binding.js`、`yandere.js`/`danbooru.js`、`backfill.js`、`admission.js`、`m7-negatives.test.js`）均无字节数字段，逐行复核无可改项。同值旧数唯一另一处在 §5-3「拆后 `main.js` 19747 B」（与修改面表重复表示同一事实，不同步则两处互斥），随本条口径同步为 19906：`m1-report.md:190`。

**自证**（对表输出）：

```text
$ stat -c%s 逐行
19906 src/server/main.js
3409  src/server/crawl/task-routes.js        （表内无字节字段）
19819 src/server/crawl/repository.js         （表内无字节字段）
13645 src/server/identity/binding.js         （表内无字节字段）
4923  src/server/platform/adapters/yandere.js（表内无字节字段）
2478  src/server/platform/adapters/danbooru.js（表内无字节字段）
7679  src/server/platform/works/backfill.js  （表内无字节字段）
13838 src/server/platform/works/admission.js （表内无字节字段）
8992  tests/unit/platform/m7-negatives.test.js（表内无字节字段）
$ grep -c "19747" artifacts/B05/m1-report.md
0
```

**是否越界**：本轮只改了 `artifacts/B05/m1-report.md`。

---

## 机检汇总（原文照贴）

```text
$ node D:/tmp/b05-r4-m1report.cjs
TABLE_ROWS_OK=20 TABLE_ROWS_STALE=0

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

$ node D:/tmp/b05-fp.cjs
FILE=375 BYTES=24853
SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162

$ find src tests -type f (12 扩展名) -size +20000c | wc -l
0
```

`src`＋`tests` 零字节改动：SHA 与开工基线 `a4e8754e…` 逐位相同；超 20 KB count=0。按派单 §3 未跑 `node --test`（本轮零代码改动）。

## 越界证明（git / mtime）

```text
$ git status --porcelain | wc -l
807
$ git status --porcelain -- artifacts/B05
?? artifacts/B05/
$ find . -path ./.git -prune -o -type f -newermt "2026-11-15 20:40:00" -print
./artifacts/B05/m1-report.md
$ stat -c "%y %n" artifacts/B05/m1-report.md
2026-11-15 20:41:03 +0800 artifacts/B05/m1-report.md
```

说明：`git status --porcelain` 全量 807 行均为 B03 期 tag 以来既有未提交条目（`m1-report.md` §④ 已登记「HEAD 停留在 B03 期 tag 之前」），未随本轮变化；本轮唯一写入证据取 mtime 扫描——20:40:00（本轮首次写入前一刻）之后全仓仅 `artifacts/B05/m1-report.md` 一件被写。窗口内 `HANDOFF.md`（20:37:26）与 `m1-first-review-r4.md`（20:34:42）的 mtime 早于本轮首写、属派单侧进程产物，非本轮操作。`artifacts/B05/` 整目录为未跟踪状态（`??`），porcelain 无法区分目录内单文件变更，故以 mtime 扫描为准。

## 五项最高要求逐条表态

1. **功能完整——满足。** 本轮零代码改动（指纹 `a4e8754e…` 不变）；39 条 seq 判定、用例名、证据引用全部未动，只把报告中指向旧值的引用同步为当前树实测值。
2. **模块化——满足。** 只改一份报告文档；`COUNT_GT20K=0`；无新文件、无代码组织变化。
3. **禁止补丁套补丁——满足。** 未新增任何兼容表述；同一事实（文件字节、实现位置、装配落点）收敛到当前树实测的单一表示，已删文件名与死符号全文清零。
4. **禁止给不存在的东西加判定——满足。** 顺带清除了 `createWaterfallServices` 死符号引用，未新增任何判定、口径或「补充说明」段落。
5. **必须留下良好的修改空间——满足。** 行号指针取自当前方案定稿行（526），汇总量（9+1／≤5000）随表同步重算，未新增口径；今后方案 §9 前再插行时，报告指针随一审增量单点复核即可。

FIX: 4/4
