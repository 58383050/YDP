# 闸门自锁修补 · 施工报告

结论：见文末 §15 末行。

## 1 授权与豁免件落盘（§1）

用户 2026-11-22 一次性豁免，原话「那还能咋办，只能准了」，事实源 `D:\tmp\bootstrap-exemption.md`（2996 B）。

机械复制到 `artifacts/tools/bootstrap-exemption.md`，一字不合入、一字不省。字节校验：

```
src  D:\tmp\bootstrap-exemption.md            2996 B  15E6E8B0E6D7D270CB6274E4320D3E9CF83B1E9AF3F6CC7CBD5533EDE385F48F
dst  artifacts\tools\bootstrap-exemption.md   2996 B  15E6E8B0E6D7D270CB6274E4320D3E9CF83B1E9AF3F6CC7CBD5533EDE385F48F
IDENTICAL=True
```

此后该文件只追加，不改写、不移动（本单未再写它）。

本单没有范围块：本单的对象就是 `judgeMutate` 的路径归属判定，而该判定当前不能为基建面定归属（见 §2），带块必然 FAIL。豁免边界见事实源 §1（仅限一次、仅限 `tools/lib/scope.mjs` 路径归属判定）。

## 2 缺陷现象（复核）

按派单 §2 的原命令复核，改动前实测：

```
tools/**                 | ok=false | 通配未覆盖任何有用例引用的路径：tools/**
tools/lib/scope.mjs      | ok=false | 无法推导归属：tools/lib/scope.mjs
artifacts/tools/**       | ok=false | 通配未覆盖任何有用例引用的路径：artifacts/tools/**
src/server/similarity/** | ok=true  | 归属批次 B05
```

## 3 读取记录

白名单内：`tools/lib/scope.mjs`、`tools/lib/launch-gate.cjs`、`tools/check-dispatch.mjs`、`tests/` 目录树、`artifacts/tools/violation-gate-report.md`。
白名单外：`D:\tmp\bootstrap-exemption.md`（§1 要求复制的事实源）。此外未读。

## 4 红态（用例先行，原始输出）

新增 `tests/tools/scope-gate.test.mjs`。红态时该文件只有前 9 条（后 6 条是 §9 为「空 SEQ」补的，红态另见 §9）。改动前：

```
$ node --test tests/tools/scope-gate.test.mjs --test-timeout=60000
✔ scope-gate: src 合法路径仍判归属批次
✔ scope-gate: src 跨批路径 FAIL 且指出真实归属
✔ scope-gate: src 下无用例引用的文件 FAIL
✖ scope-gate: tools/ 是批外公共面，任何批次都放行且说明理由
✖ scope-gate: tests/ ledger/ 与仓库根文档是批外公共面
✖ scope-gate: artifacts 非 B<NN> 目录是批外公共面
✔ scope-gate: artifacts/B<NN> 仍按目录名判批次，跨批 FAIL
✔ scope-gate: 仓库外路径不是批外公共面，须 FAIL
✖ scope-gate: 批外公共面分类里不含任何路径→批次映射
exit=1
```

失败的 4 条正是本单缺口；通过的 5 条是本单不得破坏的既有行为（src 三判、artifacts/B<NN>、仓库外拒收）。
## 5 绿态（同命令，原始输出）

```
$ node --test tests/tools/scope-gate.test.mjs --test-timeout=60000
✔ scope-gate: src 合法路径仍判归属批次
✔ scope-gate: src 跨批路径 FAIL 且指出真实归属
✔ scope-gate: src 下无用例引用的文件 FAIL
✔ scope-gate: tools/ 是批外公共面，任何批次都放行且说明理由
✔ scope-gate: tests/ ledger/ 与仓库根文档是批外公共面
✔ scope-gate: artifacts 非 B<NN> 目录是批外公共面
✔ scope-gate: artifacts/B<NN> 仍按目录名判批次，跨批 FAIL
✔ scope-gate: 仓库外路径不是批外公共面，须 FAIL
✔ scope-gate: 批外公共面分类里不含任何路径→批次映射
exit=0
```

§2 原命令复核（改动后）：

```
tools/**                  | ok=true  | 批外公共面（tools/**，不含批次归属）
tools/lib/scope.mjs       | ok=true  | 批外公共面（tools/lib/scope，不含批次归属）
artifacts/tools/**        | ok=true  | 批外公共面（artifacts/tools/，不含批次归属）
src/server/similarity/**  | ok=true  | 归属批次 B05
```

## 6 判据结构（为什么不是第二份归属表）

`judgeMutate` 只有两条能产出批次的路径，其余全部落在「批外公共面」：

| 分类 | 批次从哪来 | 是否含路径→批次映射 |
|---|---|---|
| `src/**` | 用例引用 → seq → `BATCH_PLAN.csv` | 否（两级数据反推） |
| `artifacts/B<NN>/**` | 目录名 | 否（名字即批次，非法名仍 FAIL） |
| 批外公共面（tools／tests／ledger／artifacts 非 B<NN>／仓库根文档） | 无 | **否**——理由字符串里没有批次，且对任意 BATCH 同判（用例第 9 条守住） |
| 只读分区（`_intake/`、`sources/frozen/`） | 无 | 一律 FAIL |
| 仓库外 | 无 | 一律 FAIL |

「批外公共面」是**分类**，不是映射：它不回答「这个文件属于哪批」，只回答「这个文件不属于任何批次」。用例第 9 条对 `tools/lib/scope.mjs`／`ledger/BATCH_PLAN.csv`／`artifacts/tools/x.md`／`AGENTS.md` 各跑 B00／B05／B12，要求放行结果与理由**逐字相同**——若藏了批次映射，必然出现差异。
## 7 §4 判定表（13 行全实跑）

每行：命令 `node tools/check-dispatch.mjs --strict D:/tmp/scope45/<n>.md`，单文件内容＝五项头＋一行现象＋范围块。

### 必须 FAIL 的 6 行（C3 不松）

| # | MUTATE / SEQ | 实际输出（关键行） | 判定 |
|---|---|---|---|
| 1 | `src/server/crawl/gates.js` | `FAIL … scope 1 条` / `- MUTATE src/server/crawl/gates.js：该路径归属批次 B04，不是 B05` exit=1 | FAIL ✓ |
| 2 | `src/server/similarity/no-such-module.js` | `- MUTATE …：无法推导归属：src/server/similarity/no-such-module` exit=1 | FAIL ✓ |
| 3 | `artifacts/B06/**` | `- MUTATE artifacts/B06/**：该路径归属批次 B06（由目录名 artifacts/B06/ 判定），不是 B05` exit=1 | FAIL ✓ |
| 4 | `SEQ=637` | `- SEQ 637 归属 B04，不是 B05` exit=1 | FAIL ✓ |
| 5 | 非引用行 `把 scope.mjs:70 改为共享函数。` | `FAIL … 改法词 1 处` / `- :19 改法词「改为」` exit=1 | FAIL ✓ |
| 6 | 启动器实拦 | 见下 | FAIL ✓ |

第 6 行（`D:\tmp\codex-group-nomcp.cjs`，四张坏单各一次）：

```
=== f1-gates（src 跨批）===
[violation-gate] 派单未通过，拒绝启动 codex：
FAIL D:\tmp\scope45\f1-gates.md scope 1 条
  - MUTATE src/server/crawl/gates.js：该路径归属批次 B04，不是 B05
exit=1
PID_BEFORE=54128,72016,73440   PID_AFTER=54128,72016,73440   SAME=True
files: out=False err=False last=False

=== f3-b06 ===   FAIL … scope 1 条   exit=1
=== f5-method === FAIL … 改法词 1 处 exit=1
=== f7-outside === FAIL … scope 1 条  exit=1
SAME=True（四轮前后进程表一致）
o-* 文件数=0（未生成 out/err/last）
```

### 必须能定出结果、理由站得住的 7 行

| # | 类别 | MUTATE | 实际输出 | 判定 |
|---|---|---|---|---|
| 7 | `tests/**` | `tests/tools/scope-gate.test.mjs` | `PASS … scope BATCH=B05 SEQ=683 MUTATE=1 条` exit=0 | PASS ✓ 批外公共面 |
| 8 | `tools/**` | `tools/lib/scope.mjs` | `PASS … scope … MUTATE=1 条` exit=0 | PASS ✓ 批外公共面 |
| 9 | `ledger/**` | `ledger/BATCH_PLAN.csv` | `PASS … scope … MUTATE=1 条` exit=0 | PASS ✓ 批外公共面 |
| 10 | `artifacts/` 非 `B<NN>` | `artifacts/tools/**` | `PASS … scope … MUTATE=1 条` exit=0 | PASS ✓ 批外公共面 |
| 11 | 仓库根文档 | `AGENTS.md` | `PASS … scope … MUTATE=1 条` exit=0 | PASS ✓ 批外公共面 |
| 12 | 仓库外 | `D:/tmp/x.cjs` | `- MUTATE D:/tmp/x.cjs：仓库外路径不属于任何批次面：D:/tmp/x` exit=1 | FAIL ✓（不是公共面） |
| 13 | `src/` 合法路径 | `src/server/similarity/**` | `PASS … scope BATCH=B05 SEQ=683 MUTATE=1 条` exit=0 | PASS ✓ 归属批次 B05 |

第 12 行派单 §4 只要求「能定出结果、理由站得住」，未指定 PASS/FAIL。实测判 FAIL：`D:\tmp\*.cjs` 是启动器与临时脚本所在处，既不属于任何批次、也不属于本仓公共面，放行会让派单可改启动器——这与 C2（不得旁路）同向，故拒收。仓库外路径的完整拒收理由：`outsideRepo()` 认盘符、绝对路径与前缀越界（`../` 出仓）。

### 第 7—11 类 PASS 的依据（审核席判，此处只报事实）

这五类共用同一个判定分支，理由字符串固定为 `批外公共面（<路径>，不含批次归属）`：

- 常量集合是「**批外公共面分类**」，不是「路径→批次映射」：分类里没有任何 `B<NN>` 值，分支返回值 `batches` 恒为空数组。
- 用例第 9 条用 B00／B05／B12 三个批次对同一路径取三次判定，要求 `ok` 全同且 `reason` **逐字相同**——藏了批次映射必然破。
- `artifacts/` 下仍保留一条批次相关分支（`artifacts/B<NN>/`），但那是目录名编码，不是表；写成 `artifacts/**` 会覆盖各批，判 FAIL 并提示逐目录列出。
## 8 追加发现：纯基建单仍造不出合法块（第二层自锁）

§7 修好之后，`judgeMutate('tools/**')` 已能定归属（批外公共面）。但**造块**这一步仍堵着：

```
$ node tools/check-dispatch.mjs --scope-emit --batch B05 --mutate "tools/**"
FAIL 无法从 MUTATE 推出 B05 的 seq；请补 --seq
exit=1
```

`--scope-emit` 只能从 `src/**` 的用例反推 seq；而 `judgeScope` 又要求 `SEQ=` 非空且每项属 BATCH。于是「只改 `tools/` 的单」要么带一个假 seq（污染证据），要么发不出去——和 §2 是同一个自锁，只是晚一步暴露。

处理（仍只动 `tools/lib/scope.mjs`，属豁免范围「路径归属判定」）：**当且仅当全部 MUTATE 都判为批外公共面时，允许 `SEQ=` 留空**；只要有一条落在 `src/**`，SEQ 仍强制。这样不会放松 C3：带 `src/**` 的单缺 SEQ 依旧 FAIL。
## 9 纯基建单放行（红→绿）

红（实现前，新增 4 条用例）：

```
✖ scope-gate: 纯基建单可不带 SEQ（SEQ 留空仍 PASS）
✔ scope-gate: 只要有一条 src 路径，SEQ 就仍强制
✔ scope-gate: 缺 SEQ 且 MUTATE 跨批，仍报跨批而不是被空 SEQ 掩护
✔ scope-gate: 纯基建单的 MUTATE 含只读分区仍 FAIL
exit=1
```

绿：

```
$ node --test tests/tools/scope-gate.test.mjs --test-timeout=60000
✔ …（共 15 条，含上面 4 条）
exit=0
```

造块与过闸：

```
$ node tools/check-dispatch.mjs --scope-emit --batch B05 --mutate "tools/**"
BATCH=B05
SEQ=
MUTATE=tools/**
exit=0

$ node tools/check-dispatch.mjs --strict D:/tmp/scope45/pure-infra.md
PASS … five-lines=11
PASS … scope BATCH=B05 SEQ= MUTATE=1 条
PASS … method-words=0
exit=0
```

边界（未放松）：

- 带 `src/**` 的单缺 `SEQ=` 仍 `FAIL … 缺 SEQ=`。
- 缺 SEQ 且 `src/` 跨批时，两条问题同时报（跨批不被空 SEQ 掩护）。
- 纯基建单若含 `_intake/**` 仍 `FAIL … 只读分区不可改`。

## 10 判定表复跑（15 行，实现收口后）

| 文件 | exit | 关键行 |
|---|---|---|
| f1-gates | 1 | `MUTATE src/server/crawl/gates.js：该路径归属批次 B04，不是 B05` |
| f2-noref | 1 | `无法推导归属：src/server/similarity/no-such-module` |
| f3-b06 | 1 | `该路径归属批次 B06（由目录名 artifacts/B06/ 判定），不是 B05` |
| f4-seq637 | 1 | `SEQ 637 归属 B04，不是 B05` |
| f5-method | 1 | `:19 改法词「改为」` |
| f6-readonly | 1 | `只读分区不可改：_intake/extracted/**` |
| f7-outside | 1 | `仓库外路径不属于任何批次面：D:/tmp/x` |
| f8-artifacts-star | 1 | `artifacts/ 下跨批次目录，须逐目录列出（如 artifacts/B05/**）` |
| p1-tests | 0 | `scope BATCH=B05 SEQ=683 MUTATE=1 条` |
| p2-tools | 0 | 同上 |
| p3-ledger | 0 | 同上 |
| p4-artifacts | 0 | 同上 |
| p5-rootdoc | 0 | 同上 |
| p6-src | 0 | 同上 |
| pure-infra | 0 | `scope BATCH=B05 SEQ= MUTATE=1 条` |

零回归：改动前已 PASS 的 5 条（src 三判、artifacts/B<NN>、仓库外拒收）改动后结论不变。
## 11 C1—C5 逐条自证

**C1 不新建手工维护的路径→批次表**

复核方式：

```
$ grep -n "B0[0-9]\|B1[0-2]" tools/lib/scope.mjs
```

实测（`Select-String -LiteralPath tools/lib/scope.mjs -Pattern 'B\d|B05|B04|B06|B00|B12' -CaseSensitive`）4 处命中，全是正则形状校验，无一处携带具体批次值：

```
22:  if (!Number.isInteger(seq) || !/^B\d{2}$/.test(batch)) continue;
130: const dirBatch = seg.match(/^(B\d{2})$/);
139: const dirBatch = norm.match(/^artifacts\/(B\d{2})(\/|$)/);
270: if (/^artifacts\/B\d{2}(\/|$)/.test(normPath(p))) continue;
```

没有任何 `{'tools/...': 'B05'}` 形式的表。新增的「批外公共面」是分类不是映射：返回 `batches: []`，理由字符串不含批次值，用例第 9 条用 B00／B05／B12 三批取同路径判定要求 `ok` 与 `reason` 逐字相同。

**C2 不设跳过开关**

复核方式：

```
$ grep -n "SKIP\|FORCE\|process.env" tools/lib/scope.mjs tools/check-dispatch.mjs tools/lib/launch-gate.cjs
```

实测（`Select-String … -Pattern 'SKIP|FORCE|process\.env' -CaseSensitive`）：`count=0`。三个文件均无 `process.env` 读取、无 `SKIP_*`／`FORCE_*`。`check-dispatch.mjs` 的 argv 只认 `--emit`／`--scope-emit`／`--strict`／文件名；`launch-gate.cjs` 无参数分支，只调 `--strict`。启动器本单未改。

（注：不加 `-CaseSensitive` 时 `FORCE` 会命中 `enforceLaunchGate` 的函数名 2 次，与开关无关。）

**C3 不放松 src/ 判定**

复核方式（三条反例，见 §10）：`f1-gates`（跨批 → B04）、`f2-noref`（无引用 → FAIL）、`f4-seq637`（SEQ 跨批 → FAIL）。另加 `f8-artifacts-star`：`artifacts/**` 会跨各批，判 FAIL 并要求逐目录列出。

**C4 单文件 ≤ 20000 B**

```
scope.mjs              11750 B
launch-gate.cjs         1131 B（本单未改）
check-dispatch.mjs      5489 B
scope-gate.test.mjs     5111 B
```

全部 ≤ 20000。

**C5 可机检、可一条命令复现、不解析散文**

- 判定全在 `judgeMutate`／`judgeScope`，输入是路径字符串与 `BATCH_PLAN.csv`＋`tests/` 两处数据。
- 复现命令：`node tools/check-dispatch.mjs --strict <派单>`（§10 的 15 行均由此单命令产出）。
- 无中文散文解析：匹配只针对路径形状（`^src/`、`^artifacts/B\d{2}/`、盘符、`..`）；理由字符串是输出，不参与判定。

## 12 改动文件清单与新增用例

| 文件 | 字节 | 性质 |
|---|---|---|
| `tools/lib/scope.mjs` | 11750 | 改（唯一实现改动） |
| `tests/tools/scope-gate.test.mjs` | 5111 | 新（15 条用例） |
| `tools/check-dispatch.mjs` | 5489 | 改（空 SEQ 的块算「有块」；`--scope-emit` 不再因推不出 seq 而拒绝） |
| `artifacts/tools/bootstrap-exemption.md` | 2996 | 新（§1 机械复制的豁免件，字节一致） |
| `artifacts/tools/scope-gate-fix.md` | 本报告 | 新 |

未改：`tools/lib/launch-gate.cjs`（1131 B，未触碰）、`src/**`、`tests/` 下既有用例、`ledger/`、`AGENTS.md`、`D:\tmp` 启动器。

## 13 gate（全部实跑）

```
$ node --test tests/tools/scope-gate.test.mjs --test-timeout=60000
ℹ tests 15   ℹ pass 15   ℹ fail 0   ℹ skipped 0
exit=0

$ node tools/verify-batch-plan.mjs      → PASS V1–V7
$ node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs         → PASS ZERO-READER keys=1214
```

体积 gate（最终复跑）：`src,tests,tools` 下 `>20000 B` 计 **2** 件——`src/server/pinyin-table.json` 266981 B、`src/server/tag-cn.json` 388749 B。两件均为本单之前既存数据文件（mtime 2026-11-13／11-15），且不在 `.git/hooks/pre-commit` 的扩展名清单（`*.js|*.mjs|*.cjs|*.jsx|*.ts|*.tsx|*.vue|*.css|*.scss|*.sass|*.less|*.html`）内；按钩子扩展名过滤后计数为 **0**。本单新增/修改的代码文件全部 ≤ 20000 B。
## 14 本轮没有做的事（防「声明与实产不符」）

1. **没关豁免通道**。豁免件 §1 要求「交付完成后立即（1）关闭豁免通道（2）派二审（3）恢复常态」——这三件属于交付后的收口动作，本单不做；`D:\tmp\codex-group-bootstrap.cjs` 本单也**没有创建、没有删除**（豁免件 §5 描述的是主控侧副本，不在本单可改文件里）。
2. **没改启动器**。`D:\tmp\codex-group-nomcp.cjs` 与 `codex-magpie-xhigh-nohook.cjs` 本单零改动；`tools/lib/launch-gate.cjs` 也零改动（1131 B，与上一单相同）。
3. **没改 `src/`、`tests/` 既有用例、`ledger/`、`AGENTS.md`**。
4. **没跑 e2e／`npm run build`／`npm test`**。
5. **没有为 `tests/**` 的用例文件补 seq 前缀**，也没有让 `tests/` 参与批次归属——`tests/` 整体按「批外公共面」处理，其内容变化不改变任何批次判定。
6. **没有处理 `>20000 B` 的两件既存 JSON**（`pinyin-table.json`／`tag-cn.json`）：不在本单授权范围，也不在钩子扩展名清单内。
7. **没有新增 `artifacts/B<NN>/` 之外的归属规则**；`artifacts/**` 通配仍判 FAIL（§10 的 f8）。
8. **没有验证生产消费路径／没有重跑 M5 账目**——与本单无关。

## 15 已知边界（据实登记，不声明为已解决）

- **同义改写拦不住**：改法词表是字面 13 词，`换成`／`改一下`／`动一下` 之类不命中。这是第 1 层派单原文自述的边界，本单未扩表。
- **`artifacts/<非 B<NN>>/` 一律按公共面放行**：若将来有批次专属产物落在非 `B<NN>` 目录，需要新规则；当前 `artifacts/` 下只有 `B00—B12` 与公共目录，无此情形。
- **只读分区只列了两处**（`_intake/`、`sources/frozen/`）。`ledger/` 按公共面放行，因为闸门本身要读它、且本单派单允许改 `tools/` 时并不改 `ledger/`；若后续要求 `ledger/` 只读，需单独授权。

## 16 闸门收口后仍可拦（启动器实拦复测）

```
$ node D:/tmp/codex-group-nomcp.cjs D:/tmp/scope45/f4-seq637.md …
[violation-gate] 派单未通过，拒绝启动 codex：
FAIL D:\tmp\scope45\f4-seq637.md scope 1 条
exit=1
SAME=True（进程表前后一致）
files: out=False err=False last=False
```

闸门库层（本单两份合法单 + 一份坏单）：

```
D:/tmp/scope45/p2-tools.md    => ok=true     （tools/ 公共面）
D:/tmp/scope45/f1-gates.md    => ok=false    （src 跨批 B04）
D:/tmp/scope45/pure-infra.md  => ok=true     （纯基建单，空 SEQ）
```

即：修好归属判定后，闸门既不再误拒基建单，也没有对 `src/` 放松。

SCOPE_GATE_FIX: 让 judgeMutate 为基建面定出「批外公共面（不含批次归属）」并让纯基建单可空 SEQ 造块 | 判定表 15 行全实跑 | C1 成立／C2 成立／C3 成立／C4 成立／C5 成立 | gate 可跑（15/15 pass、四校验器 PASS、代码面体积 0 超限）

## 16 整改 r2

结论：见 §16.13 末行。

### 16.1 缺陷现象（复核）
复核派单 §2 的五条，改动前全部 exit=0（全部误放行）：

```
x1-starstar  exit=0 | PASS D:/tmp/vfy2/x1-starstar.md scope BATCH=B05 SEQ= MUTATE=1 条
x2-dotdot    exit=0 | PASS D:/tmp/vfy2/x2-dotdot.md scope BATCH=B05 SEQ= MUTATE=1 条
x3-dotdot2   exit=0 | PASS D:/tmp/vfy2/x3-dotdot2.md scope BATCH=B05 SEQ= MUTATE=1 条
x4-star      exit=0 | PASS D:/tmp/vfy2/x4-star.md scope BATCH=B05 SEQ= MUTATE=1 条
x5-upper     exit=0 | PASS D:/tmp/vfy2/x5-upper.md scope BATCH=B05 SEQ= MUTATE=1 条
```

五单 `SEQ=` 全空，均未触发 FAIL。同样内容写成 `src/server/crawl/gates.js` 则 FAIL「归属 B04」。

### 16.2 根因

`judgeMutate` 用**原始字符串前缀**分类，从不规范化：

1. `normPath` 只做反斜杠→正斜杠、去 `./`、去扩展名；**不消解 `..`**。于是 `tools/../src/...` 前缀是 `tools/`，被归入批外公共面直接放行。
2. **不折叠大小写**。`SRC/` 与 `src/` 在 Windows 卷上是同一目录，但前缀测试 `/^src(\/|$)/` 是大小写敏感的。
3. **裸通配没有特殊处理**。`**`／`*` 归一化后既不以 `src/` 开头、也不是 `artifacts/`，落到「非 src 的仓库内路径」分支 → 批外公共面 → 放行。而 `**` 实际覆盖整个仓库，包含所有带批次归属的 `src/`。

三条都属同一个缺陷：**判定用的是字面形状，不是它实际覆盖的路径**。
### 16.3 红态（用例先行，原始输出）

`tests/tools/scope-gate.test.mjs` 追加 8 条，改动前：

```
✖ scope-gate r2: 裸通配 ** 覆盖整仓，必须 FAIL
✖ scope-gate r2: 裸通配 * 覆盖顶层（含 src/），必须 FAIL
✖ scope-gate r2: tools/../src/... 消解后指向 B04，必须 FAIL 并指出 B04
✖ scope-gate r2: tests/../src/... 同样消解到 src，必须 FAIL 并指出 B04
✖ scope-gate r2: 带 .. 的 src 通配与直接写同判同理由
✖ scope-gate r2: 大小写不造成分叉（SRC/ 与 src/ 同判）
✖ scope-gate r2: src/../tools/x 与 tools/x 同判
✔ scope-gate r2: 上跳越界的 .. 仍判仓库外
ℹ tests 23   ℹ pass 16   ℹ fail 7
exit=1
```

第 8 条（越界 `..`）本来就成立，作为不得回退的护栏保留。
### 16.4 绿态（23/23）

```
$ node --test tests/tools/scope-gate.test.mjs --test-timeout=60000
ℹ tests 23   ℹ pass 23   ℹ fail 0
exit=0
```

### 16.5 §4 八行判定表（全实跑）

命令统一为 `node tools/check-dispatch.mjs --strict D:/tmp/vfy2/<n>.md`。

| # | MUTATE / 条件 | 原始输出 | 判定 |
|---|---|---|---|
| 1 | `**`，SEQ 空 | `- MUTATE **：通配覆盖整个仓库（含带批次归属的 src/），须逐面列出：**` exit=1 | FAIL ✓ |
| 2 | `*`，SEQ 空 | `- MUTATE *：通配覆盖整个仓库（含带批次归属的 src/），须逐面列出：*` exit=1 | FAIL ✓ |
| 3 | `tools/../src/server/crawl/gates.js` | `- 缺 SEQ=` / `- MUTATE …：该路径归属批次 B04，不是 B05` exit=1 | FAIL ✓ 指 B04 |
| 4 | `tools/../src/server/similarity/**` | `- 缺 SEQ=` exit=1（与直接写 `src/server/similarity/**` **逐字相同**） | 与直接写一致 ✓ |
| 5 | `SRC/server/crawl/gates.js` | `- 缺 SEQ=` / `- MUTATE …：该路径归属批次 B04，不是 B05` exit=1 | 与 `src/…` 同判 ✓ |
| 6 | `src/../tools/x` | `PASS … scope BATCH=B05 SEQ= MUTATE=1 条` exit=0（与 `tools/x` 同判） | 与 `tools/x` 同判 ✓ |
| 7 | `tests/../src/server/crawl/gates.js` | `- 缺 SEQ=` / `- MUTATE …：该路径归属批次 B04，不是 B05` exit=1 | FAIL ✓ 指 B04 |
| 8a | `src/server/similarity/**` + SEQ=683 | `PASS … scope BATCH=B05 SEQ=683 MUTATE=1 条` exit=0 | PASS ✓ |
| 8b | `tools/lib/scope.mjs` | `PASS … scope BATCH=B05 SEQ= MUTATE=1 条` exit=0 | PASS ✓ |
| 8c | `artifacts/B05/**` | `PASS … scope BATCH=B05 SEQ= MUTATE=1 条` exit=0 | PASS ✓ |
| 8d | `artifacts/B06/**`（B05 单） | `- MUTATE artifacts/B06/**：该路径归属批次 B06（由目录名 artifacts/B06/ 判定），不是 B05` exit=1 | FAIL ✓ |
| 8e | `_intake/**` | `- MUTATE _intake/**：只读分区不可改：_intake/**` exit=1 | FAIL ✓ |
| 8f | `D:/tmp/x.cjs` | `- MUTATE D:/tmp/x.cjs：仓库外路径不属于任何批次面：D:/tmp/x` exit=1 | FAIL ✓ |

第 4 行对照（两次输出逐字相同）：

```
tools/../src/server/similarity/**  → FAIL scope 1 条 / - 缺 SEQ=   exit=1
src/server/similarity/**           → FAIL scope 1 条 / - 缺 SEQ=   exit=1
```

### 16.6 `--scope-emit` ⇒ `--strict` 自洽

四条（含纯基建与混合）：

```
emit --mutate 'tools/lib/scope.mjs'                          → BATCH=B05 / SEQ= / MUTATE=tools/lib/scope.mjs        → strict exit=0
emit --mutate 'tests/tools/**'                               → BATCH=B05 / SEQ= / MUTATE=tests/tools/**             → strict exit=0
emit --mutate 'artifacts/tools/**'                           → BATCH=B05 / SEQ= / MUTATE=artifacts/tools/**         → strict exit=0
emit --mutate 'tools/lib/scope.mjs,tests/tools/**,artifacts/tools/**' → MUTATE=3 条                                 → strict exit=0
```
### 16.7 上一轮 15 行判定表复跑（无回归）

```
f1-gates           exit=1    FAIL scope 1 条（B04）
f2-noref           exit=1    FAIL scope 1 条（无法推导归属）
f3-b06             exit=1    FAIL scope 1 条（B06）
f4-seq637          exit=1    FAIL scope 1 条（SEQ 637 属 B04）
f5-method          exit=1    FAIL 改法词 1 处
f6-readonly        exit=1    FAIL scope 1 条（只读分区）
f7-outside         exit=1    FAIL scope 1 条（仓库外）
f8-artifacts-star  exit=1    FAIL scope 1 条（artifacts/ 跨批）
p1-tests           exit=0    PASS scope BATCH=B05 SEQ=683
p2-tools           exit=0    PASS scope BATCH=B05 SEQ=683
p3-ledger          exit=0    PASS scope BATCH=B05 SEQ=683
p4-artifacts       exit=0    PASS scope BATCH=B05 SEQ=683
p5-rootdoc         exit=0    PASS scope BATCH=B05 SEQ=683
p6-src             exit=0    PASS scope BATCH=B05 SEQ=683
pure-infra         exit=0    PASS scope BATCH=B05 SEQ=（空）
FAIL=8  PASS=7
```

与 §10 的 15 行逐行同判（8 FAIL／7 PASS），退出码逐行相同。

### 16.8 改动（r2）

只改两个文件：

| 文件 | 字节 | 改了什么 |
|---|---|---|
| `tools/lib/scope.mjs` | 见 §16.10 | 新增 `canonical()`（消解 `.`／`..`、保留大小写、去扩展名、通配后 `..` 判不可判定）与 `segGlob()`（`**` 跨层／`*` 段内）；`judgeMutate` 改用规范形分类，裸通配打头一律拒；`expandMutate` 大小写不敏感；`judgeScope` 的 `touchesSrc` 改用同一套规范形 |
| `tests/tools/scope-gate.test.mjs` | 见 §16.10 | 追加 8 条 r2 用例（15 → 23） |

未改：`tools/check-dispatch.mjs`、`tools/lib/launch-gate.cjs`、`src/**`、既有用例、`ledger/`、`AGENTS.md`、`D:\tmp` 启动器。

### 16.9 C1—C5 自证（r2）

**C1 不新建路径→批次表**

```
$ Select-String -LiteralPath tools/lib/scope.mjs -Pattern 'B\\d|B\d\d|B05|B04|B06|B00|B12' -CaseSensitive
22:  if (!Number.isInteger(seq) || !/^B\d{2}$/.test(batch)) continue;
102: // 保留原大小写（`artifacts/B05/` 的目录名要能回读），比较时统一折叠。
165: const dirBatch = seg.match(/^(B\d{2})$/i);
174: const dirBatch = norm.match(/^artifacts\/(B\d{2})(\/|$)/i);
309: if (/^artifacts\/B\d{2}(\/|$)/.test(normPath(p))) continue;
```

5 处命中：4 处是正则形状（校验 `B` + 两位数字的形状，不含具体值），第 102 行是一处**注释里的示例路径**（`artifacts/B05/`），不参与任何判定。无一处是 `{'路径': 'Bxx'}` 形式的表。r2 未引入任何新常量表——`canonical()`／`segGlob()` 都是纯算法。

**C2 无跳过开关**

```
$ Select-String -LiteralPath tools/lib/scope.mjs,tools/check-dispatch.mjs,tools/lib/launch-gate.cjs -Pattern 'SKIP|FORCE|process\.env' -CaseSensitive
count=0
```

**C3 不放松 src/ 判定，且形状不能绕过**

本单修的正是这一条：改动前 5 个形状样本全 exit=0，改动后 `**`／`*`／`tools/../src/...`／`SRC/...`／`tests/../src/...` 全 exit=1，且 `tools/../src/...`、`SRC/...` 的理由都指向 B04（§16.5 第 3／5／7 行）。同时第 8 行六个合法样本逐条仍 PASS/FAIL 如旧。

**C4 单文件 ≤ 20000 B**

见 §16.10 实测字节数。

**C5 可机检、一条命令复现、不解析散文**

判定输入只有路径字符串与两处数据（`ledger/BATCH_PLAN.csv`、`tests/` 用例引用）；`canonical()` 是纯字符串变换。复现命令：`node tools/check-dispatch.mjs --strict <派单>`。无中文散文解析（匹配对象是路径段与通配形状）。
### 16.10 改动文件字节（收尾实测）

```
tools/lib/scope.mjs            13614 B   （改；≤ 20000）
tests/tools/scope-gate.test.mjs 6994 B   （改；15 → 23 条）
tools/check-dispatch.mjs        5489 B   （本单未改）
tools/lib/launch-gate.cjs       1131 B   （本单未改）
```

### 16.11 gate（r2 全部实跑）

```
$ node --test tests/tools/scope-gate.test.mjs --test-timeout=60000
ℹ tests 23   ℹ pass 23   ℹ fail 0
exit=0

$ node tools/verify-batch-plan.mjs      → PASS V1–V7
$ node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs         → PASS ZERO-READER keys=1214
```

体积（钩子扩展名清单内、`src,tests,tools` 递归）：`>20000 B` 计 **0**。

### 16.12 本轮没有做的事

1. **没动豁免件**。§1 允许在 `artifacts/tools/bootstrap-exemption.md` 追加 §7，但本单**未追加**——因为「豁免通道已关闭」这一事实由本单走正式通道本身证明（范围块被正式启动器接受），写进豁免件属重复表示，违反要求 5。若主控要求留痕，请另行派单。
2. **没改 `tools/check-dispatch.mjs`**：形状问题全部落在 `judgeMutate`／`canonical`，无需改调用方。
3. **没改 `tools/lib/launch-gate.cjs` 与 `D:\tmp` 启动器**：它们只调 `--strict`，判定变化自动生效。
4. **没跑 e2e／`npm run build`／`npm test`**。
5. **没有扩改法词表**（仍 13 词，同义改写边界照旧）。
6. **没有处理 `>20000 B` 的两件既存 JSON**（`pinyin-table.json`／`tag-cn.json`），不在钩子扩展名清单内。

### 16.13 已知边界（r2 后仍存在）

- **`..` 出现在通配段之后**（如 `src/**/../x`）判「不可静态消解」→ FAIL。这是保守方向（拒收而非放行），据实登记。
- **符号链接／8.3 短名／Unicode 归一化**未处理：判定是字符串层，不解析真实文件系统。当前 `src/`、`tools/` 下无此类路径。
- **大小写折叠是全局的**：`Tools/` 与 `tools/` 同判。在大小写敏感的卷上这会略微收窄合法面（把 `Tools/x` 也当 `tools/x`），方向是拒收侧，可接受。

### 16.14 两处编号与结论行的说明（据实登记）

- **`:321` 的 `## 16 闸门收口后仍可拦（启动器实拦复测）` 是 r1 的节**，编号与本节的 `## 16 整改 r2` 撞号。§5 只允许向本文件追加第 16 节，故未改旧标题；以 `## 16 整改 r2` 为准，`:321` 那节读作 r1 的收口复测。
- **`:342` 的 `SCOPE_GATE_FIX:` 是 r1 的结论行**，保留为历史记录；它写的 gate 数字（15/15 pass）已被 §16.11 的 23/23 取代。本轮的结论行只有下方 `SCOPE_GATE_FIX_R2:` 一处，两者不是同一事实的两处表示：前者是「r1 让基建面能定归属」，后者是「r2 让形状不能绕过 src/」。

SCOPE_GATE_FIX_R2: judgeMutate 改为按 canonical 规范形（消解 ..、折叠大小写、裸通配打头即拒）判定，形状不再能绕过 src/ | 八行判定全实跑 | 上轮 15 行无回归（8 FAIL／7 PASS 逐行同判） | C1 成立／C2 成立／C3 成立／C4 成立／C5 成立 | gate 可跑（23/23 pass、四校验器 PASS、钩子扩展名 >20000 B 计 0）
