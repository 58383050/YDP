PLAN_CHANGE_REVIEW_INCREMENTAL: PASS/0

# B05 方案范围变更 r5 · 增量一审 r1（§14.2 表头计数口径）

判据 ＝ 项目最高要求（五项原文，`AGENTS.md` 顶部；本轮在 §1—§2 逐项对表，不重述判定）。

审查方式：只读（除本报告外零写入）；临时副本只落 `D:/tmp/`；未执行 `git commit`／`checkout`／`stash`，未改 20 KB 阈值。审查时点：`2026-11-16 03:43—03:47`（本地）。

## 0. 对象与基线（可复算）

```text
$ wc -c artifacts/B05/construction-plan.md && wc -l artifacts/B05/construction-plan.md && sha256sum artifacts/B05/construction-plan.md
147006 artifacts/B05/construction-plan.md
775 artifacts/B05/construction-plan.md
78da6a8be63800e027b50757ec3eefe8ef568f433413d41fd05bba904252bc48   （mtime 03:43）

$ cp /d/tmp/pc5-base.md /d/tmp/pc6-base.md && patch -p0 pc6-base.md < pc5-r4b.diff   # 复原上一轮候选
patching file pc6-base.md
146916 pc6-base.md / d18458e1cfb18269（＝r4b 审时字节与指纹，逐字节复原）

$ diff -u /d/tmp/pc6-base.md artifacts/B05/construction-plan.md > /d/tmp/pc6-r5.diff ; grep -c "^@@" /d/tmp/pc6-r5.diff
1    # @@ -678,7 +678,7 @@ ＝ 仅 :681 一行
```

- 改前 **146916 B／775 行**；改后 **147006 B／775 行（+90 B）**，**行数不变**（纯行内替换）。
- **字节与派单不一致**：派单 §0 写「当前方案 147098 B」，实件为 **147006 B**（差 92 B）。本报告以实件为准；diff 仍只有 `:681` 一行，未发现第二处改动（若主控手里另有 147098 的版本，需确认哪一版为候选）。
- 提案 `plan-change-r5.md` 1954 B／mtime 03:43，与方案同一分钟；账目、代码未动。
- 触发：二审增量 r3 `m2-second-review-r3.md:216` §3.2 `M2S3-02`（非阻断），其亲数与本席一致（T/U 13、T/I 9、T/E 12；后发 1、fixture 3、既有 1；全表 39）。

## 1. 表头与实际行数逐项（派单第 1 问）

表头当前原文（`:681`）：

```text
**§14.2 补齐 · 测试与 fixture 逐文件清单**（常规测试 34 件＝T/U 13＋T/I 9＋T/E 12；另 `T/E 后发` 1、fixture 3、
既有增量 1，全表 39 行。均为代码后缀、受 20 KB 钩子约束；逐件预算均 <20000 B，单件超 20000 B 才按用例族/功能边界拆。
含三件非 §7 命名件：后发 `rotate-download.spec.js`、变更 r4 `paging.spec.js`、变更 r4b `waterfall-model.test.js`）：
```

自数（脚本按表块首列分组，排除表头与分隔行）：

| 段 | 表头声明 | 实点 | 一致 |
|---|---:|---:|---|
| `T/U` | 13 | **13** | 是 |
| `T/I` | 9 | **9** | 是 |
| `T/E` | 12 | **12** | 是 |
| 常规测试小计 | 34 | **34** | 是 |
| `T/E 后发` | 1 | **1** | 是 |
| fixture（`fixture`＋`fixture（T/I）`＋`fixture 既有`） | 3 | **3**（1＋1＋1） | 是 |
| 既有增量 | 1 | **1** | 是 |
| **全表** | **39 行** | **39** | 是 |

- 39 ＝ 13＋9＋12＋1＋3＋1，逐项可复算；「常规测试 34」与「全表 39」两个数不再互相顶替。
- 判定：**逐项相等，无一处数不对**。

### 1.1 附带复核：与二审 M2S3-02 的数字是否同源

- 二审 `m2-second-review-r3.md:218`：「T/U=13、T/I=9、T/E=12，即常规测试34；另 T/E后发1、fixture3、既有增量1，**全表39行**」。
- 本席独立点数与之一致（三次口径相同：本席 r2 §2、二审 r3、本轮）。表头现文即二审建议的「常规测试 34，其他行另列」写法。
- 判定：**一致**。

## 2. 改动面（派单第 2、3 问）

### 2.1 只改一处

```text
$ diff -u /d/tmp/pc6-base.md artifacts/B05/construction-plan.md | grep -c "^@@"
1
$ diff -u /d/tmp/pc6-base.md artifacts/B05/construction-plan.md | grep -c "^-[^-]"
1        # 删 1 行（旧表头）
$ diff -u /d/tmp/pc6-base.md artifacts/B05/construction-plan.md | grep -c "^+[^+]"
1        # 增 1 行（新表头）
$ wc -l  146916 版 → 775；147006 版 → 775
775
```

- 唯一 hunk 位于 `@@ -678,7 +678,7 @@`，唯一变化行是 `:681` 表头；**无行增删**（775→775）、无其它段落位移。
- 未动：`§7`（153 行证据引用）、`§9`（六里程碑与 seq 集合）、`§10`／`§13`／`§17`／`§18`；`grep -c "waterfall.spec.js::'"` 与上一轮同为 32（§7 证据引用数不变）。
- 判定：**只改表头一处，成立**。

### 2.2 无重复表示（第 5 项）

```text
$ grep -c "34 件测试" artifacts/B05/construction-plan.md
0        # 旧说法「34 件测试＋夹具」已整句消失
$ grep -c "常规测试" artifacts/B05/construction-plan.md
1        # 新口径只出现一次（就在表头）
$ grep -c "39 行" artifacts/B05/construction-plan.md
1
$ grep -c "补登" artifacts/B05/construction-plan.md
0        # 未新增「补登/更正」段
```

- 表头**未同时保留旧说法**，也**未在表外另加纠正段**；新口径与旧口径不并存。
- 同一事实（件数）只在 `:681` 一处表示，行本身不重复写计数。
- 判定：**成立**。

## 3. 四校验器实跑（末行原文）与字节（派单第 4 问）

```text
$ node tools/verify-batch-plan.mjs
PASS V1–V7                                                        EXIT=0

$ node tools/verify-schedule.mjs
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）                          EXIT=0

$ node tools/verify-batch-table.mjs B05
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：（待填） 114 / 未实现 30 / 已实现 8 / 待依赖 1
PASS BATCH-TABLE B05                                              EXIT=0

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=863                                         EXIT=0
```

- 方案：**147006 B／775 行／`78da6a8b…bc48`**（改前 146916／775 行，+90 B）。
- 20 KB 机检口径不变（本轮 diff 只含 `.md`，不触钩子白名单）；`verify-readers` 键数 863 与上一轮相同（无代码改动）。
- 四支末行均为 PASS，与上一轮一致。

## 4. 自检与结论

### 4.1 发现

| 编号 | 位置 | 事项 | 阻断 |
|---|---|---|---|
| — | `:681` | 表头分段口径与实点逐项相等：13／9／12＝34，后发 1、fixture 3、既有 1，全表 39 | 否（**本轮目标项，成立**） |
| — | 改动面 | 单 hunk 单行、775→775 行、§7／§9 未动、证据引用数 33 不变 | 否（成立） |
| — | 第 5 项 | 旧说法 0 残留、新口径仅 1 处、无纠正段 | 否（成立） |
| PC5-01 | `:681` 末句 | 「含三件非 §7 命名件」仍未加限定：按「测试文件」计，表内未被 §7 引用的有 5 个（另含 `tag-cn.test.js`〔M4 前向〕、`egress-whitelist.test.js`〔B02 既有〕）；若把 3 行 fixture 也计入则为 8。此为上一轮 PC4R2-02 原样保留，本轮未改 | 否（与件数口径无关，不涉义务/证据；建议加「由后发/变更引入的」六字） |
| PC5-02 | 派单 §0 | 派单写 147098 B，实件 147006 B（差 92 B） | 否（记录层；以实件为准，diff 仍单处） |

### 4.2 判定

- 派单四问：① 表头口径与行数逐项相等 → **是**（§1，八个数字全中）；② 只改表头一处 → **是**（§2.1，单 hunk 单行、无行增删、无 seq／证据变动）；③ 无重复表示 → **是**（§2.2，旧说法 0 命中、新口径 1 处、无纠正段）；④ 四校验器＋字节 → §3。
- 仅对「事实不成立、判据被放宽、双重表示、与原件冲突」阻断；PC5-01 是表头末句的限定语缺失（不影响 34／39 两个数，也不影响任何登记行），PC5-02 是派单数字与实件不符（以实件为准）→ **PASS/0**。
- 未闭合项：无（PC5-01 为可选措辞收紧）。

### 4.3 自检

- **只读**：除本报告外零写入；`D:/tmp/` 只写 `pc6-base.md`（上一轮候选复原）、`pc6-r5.diff`（本轮 diff）。未覆盖既有六份报告（`plan-change-r2-review-r1/r2/r3.md` 18181／14034／15878 B、`plan-change-r3-review-r1.md` 21161 B、`plan-change-r4-review-r1.md` 17576 B、`plan-change-r4-review-r2.md` 11828 B）；未改方案（审查前后 `78da6a8b…`／147006 B）、未改提案（1954 B）、未改账目、未改代码。
- **未执行** `git commit`／`git checkout`／`git stash`；未改 20 KB 阈值；未新增/删除任何文件。
- **未做**：不重判登记完整性（r2 已闭合 PC4-01／PC4-02）；不做 G 行终态复判；不判 M2 代码（M2S3-01 属二审与整改范围）。
- **PASS 覆盖范围**：只覆盖 146916 → 147006 的 `:681` 一行。后续任何内容层变更须重新增量一审；本 PASS 不构成 B05 批次收口。
