# B04 M6 记账回填 · 一审 r2（席位原文归档，增量补判）

- 席位：`workbuddy-intl4` / `deepseek-v4.1-flash-sg`；会话：`r275-b04-m6-fillback-review-i4`（续同一会话）
- 运行：`wb-direct.cjs --mode review --no-proxy`（`-y --disallowedTools Edit Write NotebookEdit`），2025-11-15 10:25:50 结束，exit=0
- 范围：增量——上轮 FAIL 两项（C8、候选复算）＋整改说明核对；C1—C7 沿用 r1 PASS
- 结论：`FINAL: PASS/0`；观察项 O-01…O-05（处置见 `m6-fillback-fix-r1.md` §7）
- 派单：`D:/tmp/b04-m6-fillback-review-i2.md`；原始事件流：`D:/tmp/b04m6fbi2.out`

---
## 沿用（r1 PASS）

C1 … C7：**沿用 r1 PASS**。

依据（三件账目文件＋终态来源在 r1 之后字节未变，与 r1 候选逐字相同）：

| 文件 | sha256[:16] | size | 与 r1 候选 |
|---|---|---:|---|
| `artifacts/B04/fill.json` | `ce4f4bbad5ad9426` | 402180 | 同 |
| `artifacts/B04/rule-table.md` | `7efd8235b5723c01` | 946737 | 同 |
| `ledger/SCHEDULE.md` | `a1831751d22df99d` | 16722 | 同 |
| `artifacts/B04/m6-sweep.md`（终态来源） | `e6cd3305f92fb96f` | 60629 | 同 |

mtime：`fill.json` 09:57:42／`SCHEDULE.md` 09:58:14／`m6-sweep.md` 09:54:20，均早于 r1 报告落盘（`m6-fillback.md` 原版 5056 B），r1 之后无写入。故 C1—C7 的判定输入未变，沿用成立。

## C8

工作目录 `D:\program files\	ools\codeg-YDP`，全部实跑：

| # | 命令 | 实际末行原文 | EXIT |
|---|---|---|---:|
| 1 | `node tools/verify-batch-table.mjs B04` | `统计：已实现 261 / 待依赖 50 / 未实现 4`<br>`PASS BATCH-TABLE B04` | 0 |
| 2 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| 3 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| 4 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=823` | 0 |

（1 的逐项：`PASS T1 行数 — 表 315 / 计划 315`／`PASS T2 seq 序列 — 315 条顺序一致`／`PASS T3 id/原件/条目`／`PASS T4 原文逐字`／`PASS T5 状态与证据`／`PASS T6 fill 键集合 — 315 键全部命中`／`PASS T7 fill 行对齐 — 已填行 id 全部对齐`。3 的逐项：`PASS S1 行格式 — 55 项`／`PASS S2`／`PASS S3`／`PASS S4 覆盖完整 — 漏 0 条；多 0 条`／`PASS S5`／`PASS S6 后发需求对应 — 19 条`。4 的判定行：`判定：ZERO_READER 0 / TEST_ONLY 92 / 通过 731`。）

| # | 检查 | 实际输出 |
|---|---|---|
| 5 | `node tools/export-batch-table.mjs B04` ×2 幂等 | `B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md`（两次）<br>`PRE  SHA=7EFD8235B5723C0181B5D8111CB8845626CB840C60F5398A8AD87703E29B8E57`<br>`POST1 SHA=7EFD8235B5723C01…`／`POST2 SHA=7EFD8235B5723C01…`<br>`IDEMPOTENT=True`／`UNCHANGED_VS_PRE=True` |
| 6 | `git status --porcelain -- src tests` | `LINES=96`；逐条均为 `src/**` 或 `tests/**`，**含 `artifacts/` = 否**（全仓 `TOTAL=785`，其中 `artifacts/` 条目属未跟踪证据目录） |
| 7 | 体积（白名单扩展名） | `FILES=338`／`OVER20K=0` |

**C8 = PASS**。补注两点事实：① 96 条未提交项是 B04 施工累积（HEAD 未含 M4—M6），不是本次回填造成的变更；本次窗口 `src`/`tests` 未变的正面证据是最新 mtime `2026-11-15 09:02:30 src/server/crawl/engine.js`（早于回填窗口 10:00）＋候选开工＝收工（见下）。② 体积按 `pre-commit` 白名单扩展名统计为 338 文件／count=0；全文件扫描会命中 `src/server/pinyin-table.json`（266981 B，`.json` 不在白名单）。

## 候选复算

口径按 §4 自算（`D:/tmp/cand.cjs`，src+tests 全文件、路径升序、`sha256[:16] + ' ' + size(8 pad) + '  ' + rel`、`\
` 连接后补尾 `\
` 再取 sha256）：

```
开工：COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
收工：COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
一致：是
```

PICK（两次相同）：

```
fa0f0be39b2e22ad    14757  src/server/crawl/engine.js
a1ccf9d4ec6e6d53     6953  src/server/crawl/scheduler.js
6c3db3f811fc98bf    11497  tests/integration/crawl/failure-stage.test.js
```

三件与整改说明 §4 所列 `14757 / 6953 / 11497` 逐字相符；`engine.js` 大小亦与 GAP-01 裁定 §3「`engine.js` 14757 B／09:02:30」一致。

## 整改说明核对

1. **§2 根因 — PASS（自洽）**。`wb-direct.cjs` 现状（第 81—87 行）：

```
81: else if (mode === 'review') {
82:   // 2026-11-15 fix: review mode formerly used --permission-mode plan, which also denied
83:   // Bash, so read-only criteria that must run validators or hash files could never be
84:   // executed (B04 M6 fillback first review FAIL/2 came from exactly this).
85:   // Bash stays available for read-only commands; Edit/Write are denied at the tool layer.
86:   cliArgs.push('-y', '--disallowedTools', 'Edit', 'Write', 'NotebookEdit');
87: }
```

即：根因描述（原 `--permission-mode plan` 连 Bash 一并拒）与现状（`-y` 放行命令、`--disallowedTools` 拒写）方向一致，且本轮实测 `PROBE: OK`＋四支校验器全跑通，可证。**注**：派单 §5.3 写「该行已是 `--permissions allow`」与实况不符——实际是 `-y --disallowedTools …`；整改说明 §3 已明确 `--permissions allow` 属另一 CLI（`error: unknown option`），以整改说明为准（见 O-02）。

2. **§4 候选 SHA — PASS**。§4 记 `COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe`，与我自算的开工/收工值**逐字相同**。

3. **§5「C1—C7 沿用」— PASS（三份账目文件未改）**。`fill.json`／`rule-table.md`／`SCHEDULE.md` 三件 sha256[:16] 与 r1 候选逐字相同（见上表），mtime 均 ≤ 09:58:14，早于 r1 报告落盘；`git status` 显示三件为 ` M`（相对 HEAD 的累积改动），不构成「r1 之后被改」的证据。故 C1—C7 的判定输入未变，沿用成立。**但** §5 括号内把 `m6-fillback.md` 也列入「字节相同、改动集为空」，与实况不符——见 O-01。

## 观察项

- **O-01（事实陈述不符，非账目缺陷）** `m6-fillback.md` 在 r1 之后被改过：r1 候选 `a74f4c7b3a6f59ca / 5056`，现值 `71b1117e955e4cea / 5404`（mtime `2026-11-15 10:11:13`），新增的是第 63 行整段：

  ```
  **完整留痕**：`artifacts/B04/evidence/m6-fillback-gate.txt`（四支校验器末 4 行原文、
  `export-batch-table` 幂等复算 `BEFORE=AFTER=7efd8235b5723c01`、候选两次 SHA 一致、
  `CODE_FILES=338 / COUNT_GT20K=0`、`src/tests` 最新 mtime `2026-11-15T01:02:30Z`＝本地 09:02:30
  早于回填窗口、窗口内变更 0 文件）。
  ```

  该段内容经我逐项核实**全部属实**（gate 文件存在且四项 PASS／幂等 `BEFORE=AFTER=7efd8235b5723c01`／`CODE_FILES=338`、`COUNT_GT20K=0`／最新 mtime `2026-11-15T01:02:30.754Z`）。不影响 C1—C7（判定输入 `fill.json`／`rule-table.md`／`SCHEDULE.md`／`m6-sweep.md` 四件均字节未变，`m6-fillback.md` 只是回填报告，非判定输入）。建议把整改说明 §5 该括号改为「账目三件＋sweep 字节相同；`m6-fillback.md` 于 10:11:13 追加 §6 留痕段（内容经核属实）」。
- **O-02（派单措辞）** 派单 §5.3 的「当前该行已是 `--permissions allow`」与仓库实况不符，实际为 `-y --disallowedTools Edit Write NotebookEdit`；整改说明 §3 的探针表已正确记录 `--permissions allow` 对该 CLI 不存在。建议派单以整改说明 §3 为准。
- **O-03（留痕文件自洽）** `m6-fillback-gate.txt` 的 R1/R2 两轮把 `m6-fillback.md` 记为 `a74f4c7b3a6f59ca 5056`（`time=2026-11-15T02:11:03Z`），而该文件在 10 秒后（10:11:13）被编辑；留痕未重生成，故其「两次读一致」对 `m6-fillback.md` 一行已不代表磁盘现值。其余四行（`fill.json`／`rule-table.md`／`SCHEDULE.md`／`m6-sweep.md`）与现值一致。
- **O-04（本席执行披露）** C8 第 5 项按设计调用了 `export-batch-table` 两次，会重写 `rule-table.md`；字节未变（`PRE = POST1 = POST2 = 7EFD8235B5723C01…`），仅 mtime 变为 10:24:34。未产生内容改动，特此披露以便后续 mtime 判据不被误读。
- **O-05（口径）** 体积检查若用全文件扫描会命中 `src/server/pinyin-table.json`（266981 B）；按 `pre-commit` 白名单扩展名统计为 338 文件、count=0。建议留痕文件同时写明白名单口径，避免「>20 KB count=0」被全量扫描推翻。

## 结论

```
FINAL: PASS/0
```

上轮两条 FAIL 均已转绿并留下本席自跑的原文：C8 四条校验器末行全 PASS、`export-batch-table` 幂等（`BEFORE=AFTER=7efd8235b5723c01`）、`git status --porcelain src tests` 96 条且不含 `artifacts/`、体积 count=0；候选复算开工＝收工（`COUNT=355 BYTES=23570 SHA=de68bdd9…a36b60fe`），三件关键文件 `PICK` 行与整改说明 §4 逐字相符。C1—C7 沿用 r1 PASS 成立（三件账目文件＋`m6-sweep.md` 字节未变）。O-01/O-03 为事实陈述层面的瑕疵，不涉及账目、状态或证据缺失，不占阻断名额。",
    "uuid": "01a1dd06-7419-7fae-af57-782e10f816f4
