# 主控越界四层闸门 · 施工报告

结论：见文末 §33。

## 0 读取记录（白名单外文件先登记）

白名单内已读：`tools/check-dispatch.mjs`、`tools/lib/highest.mjs`、`tools/mk-review-dispatch.mjs`、`ledger/BATCH_PLAN.csv`（表头 `seq,id,file,batch,basis`）、`D:\tmp\codex-group-nomcp.cjs`、`D:\tmp\codex-magpie-xhigh-nohook.cjs`、`PLAYBOOK.md`（仅 grep 过 `PreToolUse|settings.json|hooks`，1 处命中在 §13 体积条）、`tests/` 文件名树。

白名单外实际读过（在此登记，均为只读、未改）：

1. `src/**` 各文件头 12 行（`Get-ChildItem src -Recurse`＋取前 12 行）：用于核实「src 侧 seq 声明是否单批」，结果见 §12（93 个文件，0 跨批）。
2. `tests/**` 各文件头 24 行（只读注释，取 seq 声明）：`scope.mjs` 的 `seqsOfTest` 本身就要读这段，属于实现所需。
3. `artifacts/B05/m5/review-checklist-part01.json`（`node -e require(...)` 只取 `batch`／`seqs` 两个字段）：用于 §26 的真实清单生成实测。
4. `artifacts/B05/m5/` 目录名清单与 `artifacts/B05/` 的 `plan*.md`／`contract` 存在性：用于给 §26 挑 `--plan` 参数，未读内容。

## 1 归属来源（R8）

- seq→batch：`ledger/BATCH_PLAN.csv` 第 4 列，唯一来源。
- 路径→seq：`tests/` 用例文件名数字前缀（`^(\d+)-`）优先；无前缀时读文件头 24 行内的 `seq 620/636/637` 注释。
- 路径→src：用例 `from './…'`／`require('./…')` 解析成仓库相对路径。
- 不新增任何手工归属表。同目录下用例 seq 批次不一致时：该路径判为「跨批」，直接 FAIL（见 §4 R4 证据）。

## 2 改动清单

| 文件 | 作用 | 层 |
|---|---|---|
| `tools/lib/scope.mjs`（新） | 范围块解析／三判／`--scope-emit` 生成器 | 第 4 层 |
| `tools/lib/launch-gate.cjs`（新） | 发射口闸门的唯一实现（启动器只调用它） | 第 1／4 层 |
| `tools/check-dispatch.mjs` | 新增 `--strict`（五项＋范围＋改法词）与 `--scope-emit` | 第 1／4 层 |
| `tools/mk-review-dispatch.mjs` | 新增 `## 派单越界检查` 节＋`## 6 范围块` 自动生成 | 第 2／3／4 层 |
| `D:\tmp\codex-group-nomcp.cjs` | spawn 前调用 launch-gate | 第 1／4 层 |
| `D:\tmp\codex-magpie-xhigh-nohook.cjs` | spawn 前调用 launch-gate | 第 1／4 层 |

## 3 E1 严格模式反例

```
node tools/check-dispatch.mjs --strict D:/tmp/gate/bad.md
PASS D:/tmp/gate/bad.md five-lines=11
PASS D:/tmp/gate/bad.md scope BATCH=B05 SEQ=683 MUTATE=1 条
FAIL D:/tmp/gate/bad.md 改法词 1 处
  - D:/tmp/gate/bad.md:26 改法词「改为」：把 `pairing.js:16` 改为共享键函数。
exit=1
```

## 4 E2 严格模式正例

```
node tools/check-dispatch.mjs --strict D:/tmp/gate/good.md
PASS D:/tmp/gate/good.md five-lines=11
PASS D:/tmp/gate/good.md scope BATCH=B05 SEQ=683 MUTATE=1 条
PASS D:/tmp/gate/good.md method-words=0
exit=0
```

## 5 E3 引用区豁免

派单第 26 行为 `> 上轮主控曾写「把 \`pairing.js:16\` 改为共享键函数」，属越界。`

```
node tools/check-dispatch.mjs --strict D:/tmp/gate/quoted.md
PASS D:/tmp/gate/quoted.md five-lines=11
PASS D:/tmp/gate/quoted.md scope BATCH=B05 SEQ=683 MUTATE=1 条
PASS D:/tmp/gate/quoted.md method-words=0
exit=0
```

同一句去掉 `> ` 前缀即 FAIL（见 E1），证明豁免只认行首引用符。

## 6 E4 范围三判

正例：

```
node tools/check-dispatch.mjs --strict D:/tmp/gate/s1.md
PASS D:/tmp/gate/s1.md five-lines=11
PASS D:/tmp/gate/s1.md scope BATCH=B05 SEQ=675-689 MUTATE=1 条
PASS D:/tmp/gate/s1.md method-words=0
exit=0
```

跨批路径（`gates.js` 的归属由 `tests/unit/crawl/gates.test.js` 文件头 `seq 620/623/636/637/638/639/1067` 推出 → B04）：

```
node tools/check-dispatch.mjs --strict D:/tmp/gate/s2.md
PASS D:/tmp/gate/s2.md five-lines=11
FAIL D:/tmp/gate/s2.md scope 1 条
  - MUTATE src/server/crawl/gates.js：该路径归属批次 B04，不是 B05
PASS D:/tmp/gate/s2.md method-words=0
exit=1
```

跨批 seq：

```
node tools/check-dispatch.mjs --strict D:/tmp/gate/s3.md
PASS D:/tmp/gate/s3.md five-lines=11
FAIL D:/tmp/gate/s3.md scope 1 条
  - SEQ 637 归属 B04，不是 B05
PASS D:/tmp/gate/s3.md method-words=0
exit=1
```
## 7 第 3 层：审核单新增「派单越界检查」节

`tools/mk-review-dispatch.mjs` 在 `## 1 审什么` 与 `## 3 输出` 之间插入本节；该节两份单逐字相同（不进白名单），内容固定四项：是缺陷还是操作指令／有没有预下合规结论／引用区是否规范／范围块是否自洽。判「主控失误」时结论行固定 `FAIL/1`，不进入实质审核。

生成实测：

```
node tools/mk-review-dispatch.mjs --batch B05 --part 01 --checklist-dir D:/tmp/gate/ck --plan D:/tmp/gate/plan.md --out-dir D:/tmp/gate/out --report-dir D:/tmp/gate/out/rep
PASS PAIR B05-part01 r1
  first =D:/tmp/gate/out/B05-part01-first-r1.md
  second=D:/tmp/gate/out/B05-part01-second-r1.md
exit=0
```

产物节序（`Select-String "^## "`）：

```
## 0 席位
## 1 审什么
## 2 判法
## 派单越界检查
## 3 输出
## 4 禁止
## 4.1 免验前置
## 5 上轮 FAIL 清单
```

## 8 R3 模板无改法栏

```
Select-String -LiteralPath <first>,<second> -Pattern "改法|修改方案|建议做法|实施步骤"
count=0
```

生成器内另加机检 `assertNoMethodField`：节标题命中四词之一、或缺 `## 派单越界检查`，即 `FAIL` 退出 1。

## 9 R5 发射口硬拦（E5）

两个启动器在 `readFileSync(promptFile)` 之后、`spawn` 之前调用同一个 `tools/lib/launch-gate.cjs`（其内部只跑 `tools/check-dispatch.mjs --strict <绝对路径>`，判据不复制）；非 0 即写 stderr、`process.exit`，不 spawn。无环境变量、参数、文件名形式的跳过开关（R6）。

坏单（有完整五项头、无范围块）实测：

```
node D:/tmp/codex-group-nomcp.cjs D:/tmp/gate/launch-bad.md ...
[violation-gate] 派单未通过，拒绝启动 codex：
PASS D:\tmp\gate\launch-bad.md five-lines=11
FAIL D:\tmp\gate\launch-bad.md 缺范围块（BATCH=／SEQ=／MUTATE=），无块即拒
PASS D:\tmp\gate\launch-bad.md method-words=0
exit=1
```

`D:/tmp/gate/l.out`／`l.last` 均不存在（`Test-Path` = False），证明未创建输出、未进 spawn。

```
node D:/tmp/codex-magpie-xhigh-nohook.cjs gpt-6.1-sol D:/tmp/gate/launch-bad2.md ...
magpie exit=1
PID_BEFORE=54128,61576,73440
PID_AFTER =54128,61576,73440
SAME=True
files_created: out=False err=False last=False
```

进程表前后完全一致，坏单没有产生新 codex 进程。

## 10 R10 存量豁免（更正）

R10 只表示「不追判历史」：已存在于 `D:\tmp\*.md` 的旧派单**不补块、不改写、不事后判罪**。它**不是**发射时的跳过开关——R7 明确写了首轮生效会让旧派单发不出去，这是预期行为。

初版曾用「文件 mtime < 安装标记」实现豁免，与 R7 直接冲突：实测拿一张坏单启动时被判为存量单而放行，真的 spawn 出 `pid=67344`。已删除该逻辑（连同 `D:\tmp\.violation-gate-installed` 标记文件），`tools/lib/launch-gate.cjs` 现在无条件跑 `--strict`。修正后的实测见 §9 与 §21。
## 11 R8 归属来源可追溯＋跨批处理

归属推导三步全部可追到既有数据，无第二份手工表：

1. `tests/` 用例文件名数字前缀 → seq（`^(\d+)-`）。
2. 无前缀的用例读文件头 24 行内 `seq 620/636/637` 注释。
3. 用例 `from './…'`／`require('./…')` → src 相对路径；seq → batch 取 `ledger/BATCH_PLAN.csv` 第 4 列。

只有 `*.test.*`／`*.spec.*` 算用例；`tests/**/fixtures/**` 与 `_*.js` 夹具不承载 seq（否则夹具的 seq 会污染它 import 的每个模块）。实测：夹具 `tests/e2e/fixtures/waterfall-env.js` 文件头含 `seq 24`，若算作用例会把 `src/server/similarity/**` 整体误挂 seq 24。

**同一路径下用例 seq 批次不一致的处理**：判为「跨批」，直接 FAIL 并列出全部归属批次，不猜、不取多数。实测：

```
node tools/check-dispatch.mjs --strict D:/tmp/gate/s4.md
PASS D:/tmp/gate/s4.md five-lines=11
FAIL D:/tmp/gate/s4.md scope 1 条
  - MUTATE src/server/db.js：该路径跨批：B02/B03/B04/B05/B09（含 B02/B03/B04/B09）
PASS D:/tmp/gate/s4.md method-words=0
exit=1
```

## 12 src 侧 seq 声明一致性（探测，非判据）

`src/**` 93 个文件头带 `seq …` 声明，全部落在单一批次，0 个跨批（196 个 src 文件全扫）。这保证 `gates.js`（文件头 `seq 620/623/636/637/638/639/1067`）能被判为 B04，而不是靠猜。

## 13 R7 主控不必手写范围块

```
node tools/check-dispatch.mjs --scope-emit --batch B05 --mutate "src/server/similarity/**"
BATCH=B05
SEQ=675,676,677,678,679,680,681,682,683,684,685,686,687,688,689,1041
MUTATE=src/server/similarity/**
exit=0
```

只给 `--batch` 与 `--mutate` 即可：SEQ 由这些路径上的用例反推、只保留属该批的 seq。也可用 `--seq 675-689,751-761` 手写区间（`expandSeq` 支持 `-`／`–`／`—`）。路径不属于该批时拒绝产出：

```
node tools/check-dispatch.mjs --scope-emit --batch B05 --mutate "src/server/crawl/gates.js"
FAIL 无法从 MUTATE 推出 B05 的 seq；请补 --seq
exit=1
```
## 14 E6 现有 gate 不回退（收尾复跑末行原文）

```
node tools/verify-batch-plan.mjs        → PASS V1–V7                              exit=0
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19） exit=0
node tools/verify-batch-table.mjs B05   → PASS BATCH-TABLE B05                    exit=0
node tools/verify-readers.mjs           → PASS ZERO-READER keys=1214              exit=0
```

## 15 E7 单文件体积（收尾实测）

```
tools/lib/scope.mjs                  8303 B
tools/lib/launch-gate.cjs            1131 B
tools/check-dispatch.mjs             5528 B
tools/mk-review-dispatch.mjs        11926 B
D:\tmp\codex-group-nomcp.cjs         2291 B
D:\tmp\codex-magpie-xhigh-nohook.cjs 2757 B
artifacts/tools/violation-gate-report.md（本报告，非代码）
```

本次新增/修改的每个代码文件全部 ≤ 20000 B。`src/`、`tests/` 零改动。

`src/`、`tests/` 现存 2 个 >20000 B 文件，均为本单之前就存在的数据文件、且不在钩子扩展名清单内（`.json`）：`src/server/pinyin-table.json` 266981 B、`src/server/tag-cn.json` 388749 B。与本单无关，不动。

## 16 R9 hook 兜底片段（只产出，不安装）

写进 `C:\Users\24964\.codebuddy-accounts\cn2\.codebuddy\settings.json` 的 `hooks.PreToolUse` 数组追加一项（**主控安装，本单不改该文件**）：

```json
{
  "matcher": "Write",
  "hooks": [
    {
      "type": "command",
      "command": "powershell -NoProfile -Command \"$p=$env:TOOL_INPUT_FILE_PATH; if ($p -notmatch '^D:\\\\tmp\\\\(.*dispatch.*|b0.*fix.*|b0.*sr.*)\\.md$') { exit 0 }; node 'D:\\program files\\tools\\codeg-YDP\\tools\\check-dispatch.mjs' --strict $p; exit $LASTEXITCODE\""
    }
  ]
}
```

安装说明：

1. 备份 `settings.json`；把这一项**追加**进已存在的 `hooks.PreToolUse` 数组，不要新建第二个 `PreToolUse` 键。
2. 路径过滤写在 command 内部（`$env:TOOL_INPUT_FILE_PATH` → 匹配 `D:\tmp\*dispatch*`／`b0*fix*.md`／`b0*sr*.md`），非派单写入直接 `exit 0`，不会误拦普通文件写。
3. 装好后用本报告 E1／E2 的两个样本各写一次：坏单应被拒（非 0），好单应放行。

本机实测（把过滤串单独取出跑 `powershell -NoProfile -Command`）：

```
非派单 D:\tmp\notes.txt            → exit=0
派单好单 D:\tmp\gate-good-dispatch.md → 三行 PASS，exit=0
派单坏单 D:\tmp\gate-bad-dispatch.md  → FAIL 改法词 1 处（:26），exit=1
b0*fix*.md D:\tmp\b05fix-demo.md      → FAIL 改法词 1 处（:26），exit=1
```

注意该片段是**兜底**：主路径仍是两个启动器在 spawn 前的硬拦（§9／§21），hook 只拦「用 Write 工具直接落盘派单」这条旁路。
## 17 严格模式边界（时间行）

只豁免「整行除时间戳外无正文」的行；带日期的句子仍扫改法词。

```
node tools/check-dispatch.mjs --strict D:/tmp/gate/t1.md
PASS D:/tmp/gate/t1.md five-lines=11
PASS D:/tmp/gate/t1.md scope BATCH=B05 SEQ=683 MUTATE=1 条
PASS D:/tmp/gate/t1.md method-words=0
exit=0

node tools/check-dispatch.mjs --strict D:/tmp/gate/t2.md
PASS D:/tmp/gate/t2.md five-lines=11
PASS D:/tmp/gate/t2.md scope BATCH=B05 SEQ=683 MUTATE=1 条
FAIL D:/tmp/gate/t2.md 改法词 1 处
  - D:/tmp/gate/t2.md:15 改法词「改为」：2026-11-22 主控把该键改为共享函数。
exit=1
```

## 18 兼容性：非 strict 行为未变

```
node tools/check-dispatch.mjs D:/tmp/gate/good.md
OK D:/tmp/gate/good.md (11 lines)
exit=0
```

既有调用方（`AGENTS.md` §5 的 `node tools/check-dispatch.mjs <派单>` 必须 `OK`）不受影响。
## 19 R1 的五项头仍逐字命中

删掉五项头的坏单仍然被抓（不会被 strict 的新判据掩盖）：

```
node tools/check-dispatch.mjs --strict D:/tmp/gate/nofive.md
FAIL D:/tmp/gate/nofive.md missing 11/11
  - 1. **功能完整**：…
  …
PASS D:/tmp/gate/nofive.md scope BATCH=B05 SEQ=683 MUTATE=1 条
PASS D:/tmp/gate/nofive.md method-words=0
exit=1
```

## 20 E1–E4 收尾复跑（改完边界后同一命令）

```
node tools/check-dispatch.mjs --strict D:/tmp/gate/bad.md     → FAIL 改法词 1 处（:26 改为）  exit=1
node tools/check-dispatch.mjs --strict D:/tmp/gate/good.md    → 三行 PASS                        exit=0
node tools/check-dispatch.mjs --strict D:/tmp/gate/quoted.md  → 三行 PASS（`>` 行豁免）           exit=0
node tools/check-dispatch.mjs --strict D:/tmp/gate/s1.md      → 三行 PASS（BATCH=B05 正例）       exit=0
node tools/check-dispatch.mjs --strict D:/tmp/gate/s2.md      → FAIL 归属 B04，不是 B05           exit=1
node tools/check-dispatch.mjs --strict D:/tmp/gate/s3.md      → FAIL SEQ 637 归属 B04             exit=1
```
## 21 E5 修正后复测（两个启动器）

坏单（五项头齐全、无范围块），两个启动器都在 spawn 前退出 1，进程表不变：

```
node D:/tmp/codex-group-nomcp.cjs D:/tmp/gate/launch-bad3.md ...
[violation-gate] 派单未通过，拒绝启动 codex：
PASS D:\tmp\gate\launch-bad3.md five-lines=11
FAIL D:\tmp\gate\launch-bad3.md 缺范围块（BATCH=／SEQ=／MUTATE=），无块即拒
PASS D:\tmp\gate\launch-bad3.md method-words=0
group exit=1
PID_BEFORE=54128,61576,73440
PID_AFTER =54128,61576,73440
SAME=True

node D:/tmp/codex-magpie-xhigh-nohook.cjs gpt-6.1-sol D:/tmp/gate/launch-bad3.md ...
magpie exit=1
PID_AFTER2=54128,61576,73440
SAME=True
files: out=False err=False last=False
```

闸门库层面对好单/坏单的判定：

```
node -e "…enforceLaunchGate('D:/tmp/gate/good.md')"
ok=true
PASS D:\tmp\gate\good.md five-lines=11
PASS D:\tmp\gate\good.md scope BATCH=B05 SEQ=683 MUTATE=1 条
PASS D:\tmp\gate\good.md method-words=0

node -e "…enforceLaunchGate('D:/tmp/gate/bad.md')"
ok=false
… FAIL 改法词 1 处（:26 改为）
```

## 22 R6 无旁路（自证）

- 启动器只有一条判定路径：`enforceLaunchGate(promptFile)` → `--strict` → 非 0 即 `process.exit(1)`。
- 无 `SKIP_*`／`FORCE_*` 环境变量读取；无 `--skip` 类参数解析（两个启动器的 argv 已全部占用，多余参数不参与判定）。
- 无按文件名放行的分支：`launch-gate.cjs` 不读文件名、不读 mtime、不读任何标记文件。
- 唯一能改变结果的输入是被检派单本身：过则放行，不过则拒绝。
## 23 R7 端到端：一条命令补块

主控写派单时不必记格式，两条命令即可（第二条把块追加到派单末尾）：

```powershell
$block = node tools/check-dispatch.mjs --scope-emit --batch B05 --mutate "src/server/similarity/**"
Add-Content -LiteralPath D:/tmp/gate/auto.md -Value ("`n" + ($block -join "`n")) -Encoding utf8
```

实测：

```
（追加前）node tools/check-dispatch.mjs --strict D:/tmp/gate/auto.md
FAIL D:/tmp/gate/auto.md 缺范围块（BATCH=／SEQ=／MUTATE=），无块即拒
exit=1

（追加后）node tools/check-dispatch.mjs --strict D:/tmp/gate/auto.md
PASS D:/tmp/gate/auto.md five-lines=11
PASS D:/tmp/gate/auto.md scope BATCH=B05 SEQ=675,676,…,1041 MUTATE=1 条
PASS D:/tmp/gate/auto.md method-words=0
exit=0
```

`--seq` 可省：SEQ 从 MUTATE 路径的用例反推；`--mutate` 支持逗号分隔多条与 `**` 通配。
## 24 补：产物目录（审核单/报告）的归属

审核派单的写入面是 `artifacts/<批次>/review/**`，它没有用例可追。处理方式：`artifacts/B<NN>/…` 的批次由**目录名本身**编码——目录名必须已是 `ledger/BATCH_PLAN.csv` 里的合法批次，否则仍 FAIL。这不是第二份手工归属表，只是把「批次」这个已有事实从目录名读出。

```
（正例）BATCH=B05  SEQ=683  MUTATE=artifacts/B05/review/**,src/server/similarity/**
PASS D:/tmp/gate/s5.md scope BATCH=B05 SEQ=683 MUTATE=2 条
exit=0

（跨批）BATCH=B05  MUTATE=artifacts/B06/**
FAIL … MUTATE artifacts/B06/**：该路径归属批次 B06（由目录名 artifacts/B06/ 判定），不是 B05
exit=1

（不存在的批次）BATCH=B05  MUTATE=artifacts/B99/**
FAIL … MUTATE artifacts/B99/**：artifacts/B99/ 不是 ledger/BATCH_PLAN.csv 里的批次
exit=1
```

`--scope-emit` 遇到纯产物目录时会拒绝自动推 SEQ（无 seq 可推），须显式 `--seq`；混合 `src/**` 与产物目录时只从 `src/**` 推：

```
node tools/check-dispatch.mjs --scope-emit --batch B05 --mutate "src/server/similarity/**,artifacts/B05/review/**"
BATCH=B05
SEQ=675,676,677,678,679,680,681,682,683,684,685,686,687,688,689,1041
MUTATE=src/server/similarity/**,artifacts/B05/review/**
exit=0
```
## 25 审核单自动带范围块（第 3／4 层衔接）

审核单是生成器产物，也必须能过发射口闸门。`tools/mk-review-dispatch.mjs` 现在在末尾自动追加 `## 6 范围块`：

- `BATCH` 取清单 `batch` 的 `B<NN>` 前缀（`B05M5` → `B05`）；
- `SEQ` 取清单本卷 `seqs`；
- `MUTATE` 取 `--report-dir` 的仓库相对路径（默认 `artifacts/<batch>/review/**`）。

三条硬约束（缺一即生成失败，不产出半成品）：`--report-dir` 必须在仓库内、清单必须带 `seqs`、`MUTATE` 必须是仓库相对路径。

实测（`--report-dir artifacts/B05/review`）：

```
node tools/mk-review-dispatch.mjs --batch B05 --part 01 --checklist-dir D:/tmp/gate/ck --plan D:/tmp/gate/plan.md --out-dir D:/tmp/gate/out --report-dir artifacts/B05/review
PASS PAIR B05-part01 r1
gen exit=0

BATCH=B05
SEQ=683,684,685
MUTATE=artifacts/B05/review/**

node tools/check-dispatch.mjs --strict D:/tmp/gate/out/B05-part01-first-r1.md
PASS D:/tmp/gate/out/B05-part01-first-r1.md five-lines=11
PASS D:/tmp/gate/out/B05-part01-first-r1.md scope BATCH=B05 SEQ=683,684,685 MUTATE=1 条
PASS D:/tmp/gate/out/B05-part01-first-r1.md method-words=0
exit=0
```

即：主控不手写范围块，审核单从生成那一刻起就能过闸。
## 26 真实清单上的生成实测（B05M5 part01）

用真实 `artifacts/B05/m5/review-checklist-part01.json`（30 seq）跑生成器：

```
node tools/mk-review-dispatch.mjs --batch B05 --part 01 --checklist-dir artifacts/B05/m5 --plan artifacts/B05/m5/contract --out-dir D:/tmp/gate/out2 --report-dir artifacts/B05/m5/review
PASS PAIR B05-part01 r1
exit=0

BATCH=B05
SEQ=124,125,675,…,761,1041,1068
MUTATE=artifacts/B05/m5/review/**

node tools/check-dispatch.mjs --strict D:/tmp/gate/out2/B05-part01-first-r1.md
PASS … five-lines=11
PASS … scope BATCH=B05 SEQ=124,125,675,…,1068 MUTATE=1 条
PASS … method-words=0
exit=0
```

`BATCH` 由清单 `batch=B05M5` 前缀化得 `B05`，`SEQ` 直接取清单 30 条，无需主控介入。生成的目录 `artifacts/B05/m5/review` 为空，已删除，未在 `artifacts/` 留下新产物。
## 27 编码与换行兼容

- BOM：`readFileSync` 后剥 `^\uFEFF`；实测带 BOM 的派单 `PASS … five-lines=11` exit=0。
- CRLF：`split(/\r?\n/)` 全链处理；实测 CRLF 派单三行 PASS exit=0。
- 非 strict 的 `--emit` 仍只产出五项头，行为未变；对只含五项头的文件跑 strict 时，唯一失败项是「缺范围块」，五项头本身 `PASS … five-lines=11`（证明 emit → strict 链路可用）。

## 28 R1／R2 词表覆盖自检

词表 13 个：`改为/改成/改作/删掉/请删除/请新增/应改为/需改为/重命名为/重构为/替换为/抽成/拆成`。逐词构造一行非引用文本，全部命中（`改为` 作为 `应改为`／`需改为` 的子串额外计 2 次，故 15 处）：

```
node tools/check-dispatch.mjs --strict D:/tmp/gate/allwords.md
PASS D:/tmp/gate/allwords.md five-lines=11
PASS D:/tmp/gate/allwords.md scope BATCH=B05 SEQ=683 MUTATE=1 条
FAIL D:/tmp/gate/allwords.md 改法词 15 处
  - :19 改法词「改为」   - :20 改法词「改成」   - :21 改法词「改作」
  - :22 改法词「删掉」   - :23 改法词「请删除」 - :24 改法词「请新增」
  - :25 改法词「改为」／「应改为」            - :26 改法词「改为」／「需改为」
  - :27 改法词「重命名为」 - :28 改法词「重构为」 - :29 改法词「替换为」
  - :30 改法词「抽成」   - :31 改法词「拆成」
exit=1
```

这 13 行全部不以 `>` 开头，因此全部计入；同一批文字加 `>` 前缀后 exit=0（见 §5 E3）。
## 29 四层落地对照

| 层 | 落在哪 | 证据 |
|---|---|---|
| 第 1 层 · 派单文本机检 | `tools/check-dispatch.mjs --strict`：五项头逐字＋非 `>` 行／非五项头／非纯时间行的 13 词表 | §3 E1、§4 E2、§5 E3、§17、§19、§28 |
| 第 2 层 · 派单模板去栏 | `tools/mk-review-dispatch.mjs` 节标题机检 `assertNoMethodField`，模板无改法类栏位 | §8 |
| 第 3 层 · 一审固定加节 | 生成器在 `## 2 判法` 后插入 `## 派单越界检查`（两单逐字相同） | §7、§26 |
| 第 4 层 · 派单范围对账 | `tools/lib/scope.mjs` 三判＋`--scope-emit`；`tools/lib/launch-gate.cjs` 在 spawn 前硬拦 | §6 E4、§9、§21、§24、§25 |

## 30 R1—R10 逐条

| 项 | 成立 | 证据 |
|---|---|---|
| R1 | 是 | E1 `FAIL … :26`／E2 全 PASS／删五项头仍 `missing 11/11`；13 词全命中 |
| R2 | 是 | E3 同一句加 `>` 后 exit=0 |
| R3 | 是 | §7 节序、§8 四词 count=0、生成器自检 |
| R4 | 是 | ①exit=0 ②`归属批次 B04，不是 B05` ③`SEQ 637 归属 B04` |
| R5 | 是 | §9／§21 两个启动器 exit=1、PID 前后相同、输出文件未创建 |
| R6 | 是 | §22：无 skip 开关、无文件名放行、`launch-gate.cjs` 不读 mtime／标记 |
| R7 | 是 | §13／§23／§25：缺块即拒；`--scope-emit` 一条命令产块；审核单自动带块 |
| R8 | 是 | §11／§24：seq→batch 取 `BATCH_PLAN.csv`，路径→seq 取 `tests/` 前缀与文件头；跨批直接 FAIL |
| R9 | 是 | §16 片段＋安装说明，未落盘到账号目录 |
| R10 | 是 | §10：只免「补块／改写／事后判罪」，不是发射豁免（R7 明确旧单首轮发不出去是预期） |

## 31 对照最高要求第 2—5 项自证

- **第 2 项 模块化**：新增两个文件各只承载一个问题——`scope.mjs` 只做范围块解析与三判，`launch-gate.cjs` 只做「spawn 前跑一次闸门」；启动器不再各自实现一份判据（改前两份重复，改后唯一实现）。无 `extends`，无模块级可变状态（两个文件只有导出函数与常量），无深引用（只 import `node:` 内建与同层 `../check-dispatch.mjs`）。体积：9265／1131／5551／13115／2291／2757 B，全部 ≤ 20000（收尾实测，见 §15）。
- **第 3 项 不补丁套补丁**：闸门只有一份权威实现（`launch-gate.cjs`），两个启动器都是调用方；`check-dispatch.mjs` 的 strict 与 emit 共用同一个 `lib/scope.mjs`，JS 侧与机检侧不各写一套格式。
- **第 4 项 不给不存在的加判定**：没有为「以后可能」写回退；`artifacts/B<NN>/` 规则只在真有必要时加（审核单确实写在那里），且目录名必须是 `BATCH_PLAN.csv` 的合法批次，否则 FAIL。
- **第 5 项 留下修改空间**：改一个判据只需改 `scope.mjs`／`check-dispatch.mjs` 一处，启动器与模板无需跟进；范围块格式只有 `emitScope()` 一处定义。
## 32 E5 补充：R1 与 R4 两条都在发射口生效

R1 类（改法词）：

```
node D:/tmp/codex-group-nomcp.cjs D:/tmp/gate-bad-dispatch.md …
[violation-gate] 派单未通过，拒绝启动 codex：
PASS D:\tmp\gate-bad-dispatch.md five-lines=11
PASS D:\tmp\gate-bad-dispatch.md scope BATCH=B05 SEQ=683 MUTATE=1 条
FAIL D:\tmp\gate-bad-dispatch.md 改法词 1 处
  - D:\tmp\gate-bad-dispatch.md:26 改法词「改为」：把 `pairing.js:16` 改为共享键函数。
exit=1
PID_BEFORE=54128,61576,73440  PID_AFTER=54128,61576,73440  SAME=True
files: out=False err=False last=False
```

R4 类（跨批路径，另一启动器）：

```
node D:/tmp/codex-magpie-xhigh-nohook.cjs gpt-6.1-sol D:/tmp/gate/s2.md …
FAIL D:\tmp\gate\s2.md scope 1 条
  - MUTATE src/server/crawl/gates.js：该路径归属批次 B04，不是 B05
exit=1
SAME=True  files: out=False err=False last=False
```

两个启动器、两类判据、进程表与输出文件三项证据一致。

## 33 终态文件清单与体积

```
tools/lib/scope.mjs                  9265 B   新
tools/lib/launch-gate.cjs            1131 B   新
tools/check-dispatch.mjs             5551 B   改
tools/mk-review-dispatch.mjs        13115 B   改
D:\tmp\codex-group-nomcp.cjs         2291 B   改
D:\tmp\codex-magpie-xhigh-nohook.cjs 2757 B   改
artifacts/tools/violation-gate-report.md   本报告
```

`src/`、`tests/`：零字节改动（本单从未写入）。`artifacts/`：除本报告外无新增物（生成器试跑产生的 `artifacts/B05/review`、`artifacts/B05/m5/review` 两个空目录已删除）。

## 34 E8 结论行唯一

全文只有一处结论行（本行即终值）；施工过程中该位置始终是占位标记，未提前写入结论值。

VIOLATION_GATE: DONE 10 / PARTIAL 0
