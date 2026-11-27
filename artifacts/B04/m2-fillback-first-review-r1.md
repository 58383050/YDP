FINAL: PASS/0

B04 · M2 记账出口 一审 r8（内容层改动首审）。审核对象＝`artifacts/B04/fill.json`（17 行判定回填＋1 条 notes）、`artifacts/B04/rule-table.md`（导出器机械再生）、`artifacts/B04/m2-fillback.md`（回填报告）。唯一权威输入＝`artifacts/B04/m2-report.md` §2（一审 r7 PASS/0、二审 r4 PASS/0 锁定；判定分布 已实现 5 / 未实现（欠账）12 / 待依赖 0 / 不涉及 0）。
判据＝项目最高要求五项原文（AGENTS.md 顶部）：1 功能完整／2 模块化（依赖单向、领域可脱离 UI、单文件 ≤20 KB）／3 禁止补丁套补丁／4 禁止给不存在的东西加判定、校验／5 必须留下良好的修改空间；PASS 须五项同时成立，「不得以『功能对』换『结构烂』，也不得以『结构好』补『功能缺』」。本轮只判**记账改动**，不复判 M2 产品代码。
只读审核：除本报告外未改动任何文件；未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链。所有数字均为本会话实跑，不采信被审报告自述。

## 阻断

无（0 条）。A—E 五节、五项逐条、四条校验器＋size＋`node --test` 全部成立；未发现状态与报告不符、行号越界／指错文件符号、用例名不存在、`depends` 越权新增、统计数不符、`src/tests` 被动过、把欠账写成已实现或待依赖。

## 观察项

- O1（非阻断，抽取器误报）：对 17 行 `ev` 内 45 个「」串做 `grep -rF -n -- <串> tests/`，44 个命中，唯一 MISS＝「直接复制」。现场定位 `fill.json` seq 435 `ev`：「登记说明：用户明确「直接复制」G337 配置至批次三卡」——它是规则原文中的**引号短语**，位于「本批证据：」之前，不是被引用的用例名；435 行的 2 个真实用例名均命中。非「用例名不存在」。
- O2（非阻断，r7 已同类登记）：`grep -rn -F "本轮联网取得有效详情" tests/` 命中 `tests/unit/crawl/counters.test.js:4`，内容是「seq 199（本轮联网取得有效详情）缺抓取侧「本轮取得」事实载体，判未实现欠账，去向 @B05/B06；」——**缺口说明注释**，不是用例名；`fill.json` 199 `ev` 未引用任何 199 口径用例名（本就是 欠账、本 M 无该口径可运行证据），与判定一致。
- O3（非阻断）：全表 `待依赖` 1 行＝seq 625 `["@M4"]`，属 M1 记账出口既有行（`plan-first-review-r1.md` 同期口径），不在本轮 17 行内、非本轮新增；派单预期的「待依赖 1」统计数正由此行构成。
- O4（非阻断，报告已自述）：`git diff` 对 `fill.json`/`rule-table.md` 是相对 HEAD（`3d4b107` B03 主干补录）的**累计差**（含 M1 记账、M2 各整改轮），无法单切本轮增量；`m2-fillback.md:84 §5.1` 已如实声明。本单改用 mtime（15:26 后 src/tests 改动＝0）、notes 前缀逐字比对、17 行逐字段 diff 枚举三种方式独立核定，结论不受影响。
- O5（非阻断，不按「报告不够详细」FAIL）：`m2-fillback.md §2` 代码块只贴了 3 条校验器，未贴 `verify-readers.mjs`／size／`node --test` 末行（后两条在 §2.60—65 回归段以描述给出）。本单已自行复跑全部六项并取末行，机检结论完整。

## A/B/C/D/E 五节逐项结论

### A. 17 行与报告 §2 逐行一致性 — PASS

- **status**：`fill.json` 17 行＝已实现 5（825/826/827/828/1078）＋未实现 12（197/198/199/200/205/207/210/248/259/320/435/1104），与 `m2-report.md:62` 判定计数及 `:66—82` 表逐行一致；全表直方图 `{"未实现":307,"已实现":7,"待依赖":1}`。5 行已实现**无 `depends` 键**（`depends=undefined`），`plan` 末句「判已实现」，其余 12 行「判未实现」（逐行打印 17 个 plan 尾 16 字核对）。
- **待依赖 合规**：17 行内 `status==="待依赖"` 计数 0；12 行欠账一律 `未实现`。符合 `BATCH_PLAN.md:219(b)`「本批已有可运行交付（有生产调用链）不成立不得写待依赖」。
- **depends 仅报告已有去向**：197/198/199/200/210/248/259/1104→`["@B05/B06"]`；205/207→`["@B05/B06","@M4"]`；320/435→`["@B05/B06","@M5"]`。与 `m2-report.md:70/71/75/76` 归属列（UI 段 TLR/TH/ TRS/BKC）逐字对应，无新增去向；`m2-fillback.md:35` 声明一致。
- **loc 指向真实行**：见 B 节与锚点清单，全部在文件实际行数内且指向所述符号。
- **ev 用例名实存**：45 个「」串以 `grep -rF -n` 全量核，44 命中；1 个非用例名（O1）。抽样行号：`tests/unit/logs/journal.test.js:151`（826 R2-B1）、`tests/integration/logs/logs-domain.test.js:197`（828 手动导出脱敏诊断包）、`tests/integration/crawl/counters-settlement.test.js:82`（210 P 来源单 PID）。
- **原件坐标未改写**：对 17 行 `ev` 首段坐标（`G_CURRENT_EFFECTIVE_CLEAN.json:1276` 等 `*.json:行`／`index=n`／`choice=…`）与 HEAD 逐行比对，`coord-diff rows 0`；`id` 字段在 17 行 diff 中均未变动。
- **notes 只追加不改旧**：`HEAD notes len 19 | cur notes len 22 | prefix identical: true | cur note[18] identical: true`。HEAD 19 条逐字保留（含末条「范围声明：…」）；追加 3 条＝M1 出口、记账整改 r1、M2 出口（末条即本单）。`git diff` 中该末条出现 `-` 行仅是追加数组时的**尾逗号重序列化**（`- 旧行` / `+ 旧行,`），现场已打印该 hunk，内容逐字相同，非改旧。
- 对 HEAD 逐字段 diff 枚举：17 行各自改动字段为 `loc,ev,depends`（12 欠账）或 `loc,plan,ev,status`（5 已实现）；`id` 未动；`coord-broken rows 0`。其余 298 行本轮未动（累计差里出现的 614—639／1032／1033／1038／1067 等属 M1／M2 早轮，非本轮）。

### B. 报告 §0 自述「一处偏差」11 处引用纠正 — PASS

逐项对现行 `src/`、`tests/` 实证（行号均在文件总行数内，符号与描述一致）：

- 197 聚合行号 `counters.js:43`：`counters.js:14 checkedStat`、`:43 checked: checkedStat({...}).count` ✓
- 199 整行重写「不承载该口径」：`fill.json` 199 `loc`＝「本 M 不承载该口径的纯函数或用例」；`grep -rn "validDetail" src tests` → **0 命中（grep_exit=1）** ✓
- 210 `counters.js:92`：`roundMetrics(roundId) {` ✓
- 248/435 `counters.js:141`：`batchMetrics(batchId) {` ✓
- 320 `counters.js:117`：`roundSnapshot(roundId, { now }) {` ✓
- 435 `metricsFor` 唯一性 `:80`：`counters.js:76—80` 注释「可信性判断（unknown.length）只在 metricsFor 这一处」＋`:80 const unverifiable = unknown.length > 0;`（即该唯一判空行）✓
- 825 `journal.js:62/72/78`、`:12 RETENTION_MS`、`query.js:12`、`diagnostics.js:12`：`journal.js:62 append`／`:72 this.purge`／`:78 purge`／`:12 export const RETENTION_MS = 30 * DAY_MS;`；`query.js:12 const where = ['ts >= ?']; // 825：查询只见保留窗内行`；`diagnostics.js:12 journal.purge({ now: clock() });` ✓
- 826 `journal.js:18—33`（5 模式 `:20/24/27/30/32`）＋`:43 redact` ✓
- 828 `routes.js:53`：**`src/server/logs/routes.js:53 path: '/api/logs/export'`**（`fill.json` 用全路径；`src/server/crawl/routes.js` 不存在该引用，未误指）✓
- 1078 跟随 828：`diagnostics.js:8 exportPackage`，无单独实现 ✓
- §1 表其余锚点：`settlement.js:24/85`、`rounds.js:47/48`、`repository.js:214/237/245`、`error-report.js:12/19/28`、`src/web/main.js:21 keepalive: true`、`logs/routes.js:44`（同字段契约）、`LogsModal.vue:10/17/72/87`、`journal.js:12` — 全部落在本会话／r8 前段已 dump 的真实行（详锚点清单）。
- 生产链佐证：`src/server/main.js:41—44` 四个 logs import → `:221—224` 装配 → `:256 ...createLogRoutes({...})`（唯一字面）→ `logs/routes.js → journal/query/diagnostics`。
- 828/1078 `ev` 的「跨批引用登记：源 seq 828/1078 → 目标 seq 31（G-CAND-36=A）→ B08」在 HEAD 即存在，且见 `plan-first-review-r1.md:135/211`、`rule-table-report.md §3.6`、`rule-table.md:342`，**非本轮新造**。
- 无行号越界（各文件总行数：`counters.js` 167、`settlement.js` 90、`rounds.js` 53、`repository.js` 300、`error-report.js` 49、`web/main.js` 80、`logs/routes.js` 57、`LogsModal.vue` 219、`journal.js` 85、`query.js` 33、`diagnostics.js` 23、`server/main.js` 300），无指错文件／符号。

### C. 机检结果复算（自己跑，不采信报告）— PASS

```
node tools/verify-batch-table.mjs B04
PASS T1 行数 — 表 315 / 计划 315
PASS T2 seq 序列 — 315 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 307 / 已实现 7 / 待依赖 1
PASS BATCH-TABLE B04                         (EXIT1=0)

node tools/verify-schedule.mjs   → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）   (EXIT2=0)
node tools/verify-batch-plan.mjs → PASS V1–V7                                    (EXIT3=0)
node tools/verify-readers.mjs    → PASS ZERO-READER keys=674                     (EXIT4=0)
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 } → SIZE_COUNT=0
node --test → ℹ tests 741 / ℹ suites 0 / ℹ pass 740 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 1 / ℹ todo 0 / ℹ duration_ms 11319.2947；RAW_EXIT=0
```

统计行「未实现 307 / 已实现 7 / 待依赖 1」与派单预期逐字相符；r7 时点为 312/2/1，差量＝5 行由「未实现」转「已实现」（即 825/826/827/828/1078），可解释、非缺口。`node --test` 用 spec reporter（`✔`/`ℹ`），故以 `ℹ fail 0`＋`RAW_EXIT=0` 为 0 fail 证据。校验器本身 `git status --porcelain -uall -- tools/` 为空，未被改动。

### D. 改动面 — PASS

```
git status --porcelain -uall -- src/ tests/   → 27 行（列出略；与 m2-fillback.md:71 的 r7 候选清单一致）
git status --porcelain -uall -- src/ tests/ | wc -l   → 27
git status --porcelain -uall -- tools/    → （空）
git status --porcelain -uall -- ledger/   → （空）
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.LastWriteTime -gt 2026-11-11T15:26:00 } → RECENT_SRCTESTS=0
git diff --stat -- artifacts/B04/fill.json artifacts/B04/rule-table.md artifacts/B04/m2-fillback.md
 → fill.json 346 ± / rule-table.md 99 ±（2 files changed, 247 insertions(+), 198 deletions(-)）
git ls-files → 两者均 tracked；m2-fillback.md 为新增未跟踪，符合「只新建本报告＋三份记账对象」
```

27 行全部是 r7 送审候选的既有改动（11 个 `M` ＋16 个 `??`），本轮 `src/`、`tests/` 无任何新增／修改文件（mtime 判据 0），未见越界改动。

### E. 五项逐条判定（针对本轮记账改动）— PASS

1. **功能完整**：17 行逐行有 `status`＋`loc`＋全名用例／证据文件，`grep` 实证；与报告 §2 逐行对照一致；T2 315 条顺序一致（不丢 seq 覆盖）；199 为 欠账且本 M 无该口径可运行证据，如实登记而非冒充（已删的 4 个 199 用例未被任何 `ev` 引用）。PASS。
2. **模块化／单一数据源**：`fill.json` 为唯一事实载体；`rule-table.md` 由 `node tools/export-batch-table.mjs B04` 机械再生（T4 原文逐字／T5 状态与证据／T7 行对齐 全 PASS）。手工抽样：`rule-table.md:24—37`（197/198/199/200/205/207/210 等）与 `:309—312`、`:321`（825/826/827/828/1078）的「实现位置／验收计划／证据／状态」四列与 `fill.json` 对应行逐字一致。PASS。
3. **禁止补丁套补丁／无第二套判定**：`m2-fillback.md:17—33` §1 表是 fill.json 的摘要，17 行状态与 fill.json 全部相同，无冲突判定、无另立口径；发现旧引用过时是「对齐权威报告 §2」而非新建表示。PASS。
4. **禁止给不存在的东西加判定／校验**：12 行仍为 欠账（不写不存在的生产链为已实现）；`待依赖` 0；`validDetail` 0 命中；199 改写为「不承载＋查证输出」；未保留对已删特性的引用（O2 的注释是缺口说明，非证据引用）。PASS。
5. **必须留下良好的修改空间**：判定只活在 `fill.json`，`rule-table.md` 纯派生；`depends` 只收报告已有去向；本轮只新增 1 条 notes；未触碰 `src/`、`tests/`、`tools/`、`ledger/`、`m2-report.md`、迁移、校验器、`construction-plan.md`。PASS。

## 五项逐条表态

1. **功能完整**：PASS — 17 行回填逐行有判定、落点、可运行证据且与两审锁定的报告 §2 一致，不丢 seq 覆盖，证据真实（44/44 实存用例名，1 个非用例名已辨明），未拿已删旧用例冒充。
2. **模块化**：PASS — 记账单一事实源在 `fill.json`，`rule-table.md` 仅由导出器机械派生并经 T4/T5/T7 机检＋手工抽样验证；`node --test` 0 fail、单文件 >20 KB count=0 证明产品代码零扰动。
3. **禁止补丁套补丁**：PASS — 未建立第二套判定、未覆写／旁路／兼容层、未后置修缮基线；11 处引用纠正是回对齐权威来源，不是叠加新表示。
4. **禁止给不存在的东西加判定、校验**：PASS — 欠账行未自判已实现、未写待依赖、未为不存在的生产链出证据，无不可达分支、无「以后可能」回退。
5. **必须留下良好的修改空间**：PASS — 同一事实（判定）只一处表示，改动面严格限于三份记账对象，后续批次可按同一「已交付：…；缺口：…；去向 …」形态续填。

## 复核过的锚点清单

本会话／r8 前段实际 `grep -n`／`Read` 逐行核过的 `文件:行`：

- `src/server/crawl/counters.js:10,14,22,43,76—80,92,117,141`（总 167 行；`:80` 为 metricsFor 内唯一判空行）
- `src/server/crawl/settlement.js:24,85`（90）、`src/server/crawl/rounds.js:47,48`（53）、`src/server/crawl/repository.js:214,237,245`（300）
- `src/web/shell/error-report.js:12,19,28`（49）、`src/web/main.js:21`（80）、`src/server/logs/routes.js:11,21,44,53`（57）
- `src/web/dashboard/LogsModal.vue:10,17,72,87`（219）、`src/server/logs/journal.js:12,15,18,20,24,27,30,32,33,43,51,62,72,78`（85）
- `src/server/logs/query.js:11,12`（33）、`src/server/logs/diagnostics.js:8,12`（23）、`src/server/main.js:41—44,221—224,256`（300）
- `tests/unit/logs/journal.test.js:151`、`tests/integration/logs/logs-domain.test.js:147,197`、`tests/integration/crawl/counters-settlement.test.js:82`、`tests/unit/crawl/counters.test.js:4`
- `artifacts/B04/m2-report.md:62,64—84`（权威 §2 表）、`artifacts/B04/m2-fillback.md:5,9,13—35,37—72,74—85`
- `artifacts/B04/fill.json`：17 行逐字段＋`notes[0..21]`（含 `:2148`、`:2211`、`:2266` 三处跨批引用登记文本）
- `artifacts/B04/rule-table.md:24—37,309—312,321,342`；`artifacts/B04/plan-first-review-r1.md:135,211`；`artifacts/B04/rule-table-report.md:82`
- `artifacts/B04/m2-second-review-r4.md:25—34,38—43`；`ledger/BATCH_PLAN.md:210—229`；`ledger/README.md:99—114`

FINAL: PASS/0
