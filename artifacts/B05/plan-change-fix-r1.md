# B05 方案范围变更 · 整改 r1（闭环 E01＋N1/N2 注释）

判据源：`artifacts/B05/plan-change-review-r1.md`（`FIRST_REVIEW: FAIL/1`，唯一阻断 E01；N1/N2 不阻断随本批一并改）。判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部）：功能完整／模块化（单文件 ≤20 KB）／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间。

## 1. E01（唯一阻断）· §3.1 合计行口径同步

**改前**（`construction-plan.md:161`）：

```text
合计服务端 20 文件 + 3 迁移 + 1 数据文件；前端 22 文件见 §6.1。
```

**改后**：

```text
合计服务端 21 文件（四新域 20 ＋ 既有 crawl 域拆出 1）+ 3 迁移 + 1 数据文件；前端 22 文件见 §6.1。
```

**依据**：一审 E01——§3.1 表内服务端代码文件现为 waterfall 9 ＋ crawl 1 ＋ similarity 4 ＋ dpy 4 ＋ preview 3 = 21，合计行仍写 20＝同一事实两处表示且互斥（最高要求 5）。修法照一审原文逐字采用；`:16` 的「四域＝20 文件」仍为真，未动（守约）。第四处落点「§3.1 合计行口径同步」已写入提案 `plan-change-r1.md` §2 变更范围，提案 §6 的落点清点句同步改为「共动四处」，自证句随之成立。

## 2. N1 · `src/server/main.js:268-269` 注释改指方案

**改前**：

```text
// 启动轮登记与恢复编排（B04 seq 614/616/621/628/631）：组合根字节已满，经 R03 字节测算
// 折回不可行，保留域内文件 crawl/startup.js（方案范围变更提案见 m1-fix-r2.md R03）。
```

**改后**：

```text
// 启动轮登记与恢复编排（B04 seq 614/616/621/628/631）：组合根字节已满，经 R03 字节测算
// 折回不可行，保留域内文件 crawl/startup.js（方案范围变更见 artifacts/B05/construction-plan.md §3.1）。
```

结构决策的权威指针收归方案 §3.1 一处，不再引用会被后续轮次取代的审核报告（一审 O-r3-3 / 最高要求 5）。**连带**：该注释属折回脚本的锚点之一且其字节差进入 `ORIG_MAIN` 快照——脚本锚点已同步更新并重跑（§4）；注释在折叠中被删除，故 `FOLDED_MAIN=20056`／超限 56 B 不变，仅 `ORIG_MAIN` 由 19888 变 19906（+18＝新旧行 269 的字节差）。`node --check src/server/main.js` 通过。

## 3. N2 · `src/server/crawl/rounds.js:6` 注释与实际链一致

**改前**：

```text
// 唯一开轮位＝组合根启动链（main.js 启动钩子调 ensureStartupRound；seq 614/1100：仅启动触发，
// 无 06:00 定时、无手动新轮入口——本文件没有任何定时器注册，调用方枚举只有启动链）。
```

**改后**：

```text
// 唯一开轮位＝组合根启动链（main.js 启动钩子调 crawl/startup.js#register，register 调
// ensureStartupRound，即 main → startup → rounds；seq 614/1100：仅启动触发，
// 无 06:00 定时、无手动新轮入口——本文件没有任何定时器注册，调用方枚举只有启动链）。
```

语义不变（唯一开轮位、仅启动触发、无定时器），只把调用链表述改准为 `main → startup → rounds`（`main.js` 启动钩子 → `startup.js#register` → `rounds.ensureStartupRound`）。注释性改动，`node --check` 通过。

## 4. 折回复算重跑（N1 连带，输出原文）

```text
$ node D:/tmp/b05-fold-check.cjs && cmp D:/tmp/b05-fold-check-main.mjs D:/tmp/b05-fold-main.js && echo FOLDED_IDENTICAL_TO_REVIEWER
ORIG_MAIN=19906
STARTUP=1317
FOLDED_MAIN=20056
OVER_20K=56
SYNTAX_OK
FOLDED_IDENTICAL_TO_REVIEWER
```

提案 `plan-change-r1.md` §4 的脚本全文与输出已同步更新；内嵌脚本与 `D:/tmp/b05-fold-check.cjs` 经 `cmp` **逐字节相同**，折叠产物与一审 r3 §R03 产物**逐字节相同**——「自含可重跑」与「与一审同值」两个断言均保持成立。

**观察项（报主控，不在本批修）**：方案 §3.1 折回注中 `ORIG_MAIN=19888` 是提案 r1 时点快照；N1 注释换文本后当前树实跑为 19906。`FOLDED_MAIN=20056`／超限 56 B 为不变量、仍与方案注一致；ORIG_MAIN 快照是否随下一轮同步（或方案注只引两个不变量），由主控裁定——方案本轮按派单只许动合计行一处，未顺改。

## 5. 守约清单

- `artifacts/B04/fill.json` 未动（N1 提到的 loc 漂移由主控另记）；`rule-table.md`／`ledger/`／`tests/` 逻辑未动。
- 除 E01 一句散文与 N1/N2 两处注释，方案与代码零改动；§3.1 其余行未加东西；`:16`「四域＝20 文件」未动。
- 指纹（记录层改动如实登记）：`node D:/tmp/b05-fp.cjs` 改前 `FILE=375 BYTES=24853 / SHA=703c6750…` → 改后 `FILE=375 BYTES=24853 / SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162`（fp 的 BYTES 是清单文本宽度，单文件尺寸变化不改变 8 位宽尺寸字段，故字节数不变、SHA 变＝本轮两处注释 + 方案合计行的如实反映；`main.js` 19906 B／`rounds.js` 3637 B，均 ≤20000）。

## 6. 自检（实跑输出原文）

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

$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"   # 末段
ℹ tests 837
ℹ pass 836
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0

$ find src tests -type f \( 12 扩展名 \) -size +20000c | wc -l
0

$ grep -n "合计服务端" artifacts/B05/construction-plan.md
161:合计服务端 21 文件（四新域 20 ＋ 既有 crawl 域拆出 1）+ 3 迁移 + 1 数据文件；前端 22 文件见 §6.1。
```

方案终态：`144652 B`／`ac78309efbd778e660d7cde1176eb7c52b54a3648eb6c69a254cc9783f044227`（144606→144652，+46＝合计行一句）。

## 7. 五项最高要求逐项自证

1. **功能完整**：不改任何 seq 义务段与验收断言；§7 153 行、§9 六里程碑自检全绿；N1/N2 只改注释，`node --test` 837 用例 0 fail。
2. **模块化**：合计行 21 与表内行数一致后，拆分口径单一表示；两处注释所在的 `main.js` 19906 B／`rounds.js` 3637 B 均 ≤20000，`COUNT_GT20K=0`；依赖链表述改准（`main → startup → rounds`）未改任何 import。
3. **禁止补丁套补丁**：E01 是散文口径同步，不是旁路或兼容层；N1 把第二处结构决策表示（报告指针）撤除，权威只剩方案 §3.1。
4. **禁止给不存在的东西加判定**：三处改动均为既有文本的修正，不新增公开面、不预置预拆文件、不加无调用方判定。
5. **必须留下良好的修改空间**：E01 一行、N1 两行、N2 三行注释，改动面最小；折回数字以 §4 重跑为唯一口径并在提案 §4 登记快照漂移原因；ORIG_MAIN 快照差异已显式报主控，不留隐性失配。

FIX: 1/1