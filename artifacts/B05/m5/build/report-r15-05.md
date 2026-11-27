# B05 M5 整改 r15-05：e2e 门禁每次运行使用唯一报告路径（二审 r9 F-04 / B08）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝一审核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（一审全量、二审全量与增量均须判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

产品仓内本单只写两个文件：`artifacts/B05/m5/build/run-e2e-1068.ps1`、`artifacts/B05/m5/build/report-r15-05.md`。`src/`、`tests/` 本单零写入（同期产品仓另有并行 B04 整改落盘，见「禁改核对」）；未提交、未打 tag。

## ① 改法（文件:行）

判定仍只有一个权威来源：Playwright 在整轮结束时写出的 `$jsonPath`（`--reporter=list,json` ＋ `PLAYWRIGHT_JSON_OUTPUT_NAME`）。stdout 仍只用于释放 webServer 端口的调度，不参与成败。

**本次性由路径保证，不加第二套新鲜度判据。** 报告路径带本次运行的 GUID，上一轮的 JSON 不可能落在该路径上，因此既不需要运行前删旧文件，也不需要再判 mtime 是否晚于开始时间（本单第 2 条：两者取一）。

- `:41–43` 报告路径改为唯一路径：

```text
41:# 报告路径带本次运行的唯一标识：上一轮的 JSON 不可能落在这个路径上，因此既不用在运行前删旧文件，
42:# 也不用再判文件时间是否够新——「这份 JSON 是本次写的」由路径本身保证。
43:$jsonPath = Join-Path $logDir ('results-' + [guid]::NewGuid().ToString('N') + '.json')
```

- `:128` 打印本次报告路径（排障用，不参与判定；判定仍只读 `:186–193` 的同一 `$jsonPath`）：

```text
128:Write-Output "=== report: $jsonPath ==="
```

- 原 `:127–128`「上一轮的 JSON 必须清掉」及其 `Remove-Item -LiteralPath $jsonPath -ErrorAction SilentlyContinue` 整段删除，脚本内已无该写法（本单第 3 条：不留「固定路径 + 删除」双路径）：

```text
PS> Select-String -Path artifacts/B05/m5/build/run-e2e-1068.ps1 -Pattern 'Remove-Item|results\.json'
（无输出）
```

- 判定段只改读取目标，逻辑不变（`:185–193` 读 `$jsonPath`；`:195–202` 缺报告分支；`:205–224` `errors`／`stats`／两 spec 覆盖与 summary；`:226–235` 判红表达式与退出码）：

```text
185:$report = $null
186:if (Test-Path -LiteralPath $jsonPath) {
188:    $raw = Get-Content -LiteralPath $jsonPath -Raw -Encoding UTF8 -ErrorAction Stop
196:  Write-Output '=== summary: JSON report missing/unparsable ==='
```

未改：reporter 参数、`PLAYWRIGHT_JSON_OUTPUT_NAME`、`errors`／`stats`／两 spec 覆盖／`runner exit` 只打印、teardown 调度（`Get-ResultLineCount`）、vite build 段、CIM 降级段、4 分钟 deadline、`Get-SuiteFiles`。

diff（改前 → 改后，`git diff --no-index --numstat` 实测 `4 增 3 删`，全部集中在路径定义与一处输出行）：

```diff
@@ -38,7 +38,9 @@
 $runnerErrLog = Join-Path $logDir 'e2e.err.log'
-$jsonPath = Join-Path $logDir 'results.json'
+# 报告路径带本次运行的唯一标识：上一轮的 JSON 不可能落在这个路径上，因此既不用在运行前删旧文件，
+# 也不用再判文件时间是否够新——「这份 JSON 是本次写的」由路径本身保证。
+$jsonPath = Join-Path $logDir ('results-' + [guid]::NewGuid().ToString('N') + '.json')
@@ -123,9 +125,8 @@
 Write-Output "=== expected tests: $expected ==="
+Write-Output "=== report: $jsonPath ==="
-# 上一轮的 JSON 必须清掉：否则本轮 runner 没写盘时会把旧结论当成本轮结论。
-Remove-Item -LiteralPath $jsonPath -ErrorAction SilentlyContinue
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME = $jsonPath
```

## ② 四条实跑（仓外副本）

副本：`D:\tmp\r275-e2e-r15-05-20261121-1615`（本单新建；`node_modules` 为指向产品仓的 junction；`src`／`tests`／`dist` 为 16:15 实拷；`package.json`、`playwright.config.js`、`vite.config.js` 实拷）。

改前脚本：副本内 `artifacts\B05\m5\build\run-e2e-1068.before.ps1`，11652 B，SHA-256 `e7137baa…5cfee210` —— 与 r14 报告 ④ 记录的「新脚本」（11652 B / `e7137baa…`）逐字节一致，即 r9 二审 §6 F-04 所判的候选字节，本轮未改动。
改后脚本：副本内同路径 `run-e2e-1068.ps1`，11812 B，SHA-256 `5144b89d…1f21fb4`，与产品仓同文件逐字节一致（见 ③）。

下文的 `$R` 即副本根 `D:\tmp\r275-e2e-r15-05-20261121-1615`：

```powershell
$R = 'D:\tmp\r275-e2e-r15-05-20261121-1615'
```

驱动脚本 `inject\run-case.ps1` 只做三件事：设 `$env:TEMP` 指向本用例私有目录、可选设 `NODE_OPTIONS` 预载、以 `powershell -File` 跑目标脚本并回显 `SCRIPT_EXIT`。`TEMP` 是脚本 `:35` 的日志根，`-CaseTemp` 即「本用例的 `%TEMP%`」。反例注入只改副本：

- `inject\clear-json-name.cjs`：仅当 `process.argv[1]` 是 `@playwright/test/cli.js` 时删 `PLAYWRIGHT_JSON_OUTPUT_NAME`，让本轮不落 JSON；preload 日志实测只命中 Playwright CLI 主进程，vite build 与 webServer 未命中。
- 1068 用例体首行（`tests\e2e\waterfall\1068-keep-position.spec.js:28`）注入 `expect(1, 'r15-05 反例注入：本次真实失败').toBe(2)`；跑完用副本内原字节还原（`4bee146f…21a6a53`，与产品仓同文件一致）。
- `inject\playwright.config.orig.js` 备份、加 `globalTeardown: './inject/global-teardown.audit.mjs'`，跑完还原（`Select-String globalTeardown` 计数 0）。
- 两个 spec 的 688 文件全程未改：`prod=copy=2e3d36e5…41f556`。

### 2.1 R9 原反例：旧只读成功 JSON + 本次真实失败

私有 `TEMP\r275-e2e-1068\results.json` 预置 r14 正常路径的合法旧摘要（`expected=3 unexpected=0 skipped=0 flaky=0`、`errors=[]`、含 `1068`／`688` 两个 spec），设 Windows 只读。1068 注入真实失败。

改前：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File $R\inject\run-case.ps1 `
  -Script  $R\artifacts\B05\m5\build\run-e2e-1068.before.ps1 `
  -CaseTemp $R\temp\case1b-before -Log $R\run-case1b-before.log
```

```text
=== vite exit: 0 ===
=== expected tests: 3 ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 1 ===
=== summary: expected=3 unexpected=0 skipped=0 flaky=0 errors=0 (spec tests=3) ===
exit 0
SCRIPT_EXIT=0
```

JSON：目录内只有旧 `results.json`（7049 B，mtime 15:00:17，只读），`stats={expected:3,unexpected:0,skipped:0,flaky:0}`、`errors=0`。真实用例失败、`runner exit: 1`，门禁仍 `SCRIPT_EXIT=0` —— r9 F-04 复现。

改后 · 变体 A（同一注入、同一只读旧文件，不预载 `clear-json-name.cjs`，本轮正常写新路径）：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File $R\inject\run-case.ps1 `
  -Script $R\artifacts\B05\m5\build\run-e2e-1068.ps1 `
  -CaseTemp $R\temp\case1b-after -Log $R\run-case1b-after.log
```

```text
=== vite exit: 0 ===
=== expected tests: 3 ===
=== report: $R\temp\case1b-after\r275-e2e-1068\results-a5b78f6ffd04476999ddd315d8ca5c24.json ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 1 ===
=== summary: expected=2 unexpected=1 skipped=0 flaky=0 errors=0 (spec tests=3) ===
exit 1
SCRIPT_EXIT=1
```

本次 JSON `results-a5b78f6f….json`（10644 B，mtime 16:30:40）：`stats={expected:2,unexpected:1,skipped:0,flaky:0}`、`errors=0`、`suites=[1068,688]`。
旧 `results.json` 跑后仍为 7049 B、只读、mtime 15:00:17、SHA-256 `0e7dbe89…cf614d8` —— 未参与判定，也未被改动。

改后 · 变体 B（`inject\clear-json-name.cjs` 预载生效，本轮不落 JSON；私有 `TEMP\r275-e2e-1068` 里只有旧只读 `results.json`，`results-*` 计数 0）：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File $R\inject\run-case.ps1 `
  -Script $R\artifacts\B05\m5\build\run-e2e-1068.ps1 `
  -CaseTemp $R\temp\case1a-after -Log $R\run-case1a-after.log `
  -Preload $R\inject\clear-json-name.cjs
```

```text
=== vite exit: 0 ===
=== expected tests: 3 ===
=== report: $R\temp\case1a-after\r275-e2e-1068\results-7d13e2f677404fb9a1ffed518b80dc8f.json ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 1 ===
=== summary: JSON report missing/unparsable ===
exit 1
SCRIPT_EXIT=1
```

旧 `results.json` 跑后仍 7049 B、只读、mtime 15:00:17、SHA-256 `0e7dbe89…cf614d8`。两变体都证明门禁不再接受上次遗留的 JSON。

### 2.2 正常路径（`GATE_EXIT=0`）

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File $R\inject\run-case.ps1 `
  -Script $R\artifacts\B05\m5\build\run-e2e-1068.ps1 `
  -CaseTemp $R\temp\case2-green -Log $R\run-case2-green.log
```

```text
=== vite exit: 0 ===
=== expected tests: 3 ===
=== report: $R\temp\case2-green\r275-e2e-1068\results-66eb9104f8194739ae0b160f1c114134.json ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 0 ===
=== summary: expected=3 unexpected=0 skipped=0 flaky=0 errors=0 (spec tests=3) ===
exit 0
SCRIPT_EXIT=0
```

JSON：`stats={expected:3,unexpected:0,skipped:0,flaky:0}`、`errors=0`、`suites=[1068-keep-position.spec.js, 688-completion-rescroll.spec.js]`（两 spec 均在），报告文件 7000 B、mtime 16:24:34。

### 2.3 缺本次报告（干净目录）

私有 `TEMP` 为空目录，`inject\clear-json-name.cjs` 让本轮不落 JSON。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File $R\inject\run-case.ps1 `
  -Script $R\artifacts\B05\m5\build\run-e2e-1068.ps1 `
  -CaseTemp $R\temp\case3c-missing -Log $R\run-case3c-missing.log `
  -Preload $R\inject\clear-json-name.cjs
```

```text
=== vite exit: 0 ===
=== expected tests: 3 ===
=== report: $R\temp\case3c-missing\r275-e2e-1068\results-4a873ae1fe6e434ab882b68b105e111a.json ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 0 ===
=== summary: JSON report missing/unparsable ===
exit 1
SCRIPT_EXIT=1
```

目录内 `results-*.json` 计数 0（无本次报告）；脚本 `Show-Tail` 打出的 runner stdout 末 30 行里能看到本轮的 JSON 正文，但那只用于排障，判定只认 `$jsonPath`，路径不存在即判红。

### 2.4 全局收尾抛错（`globalTeardown`）

副本 `playwright.config.js` 加 `globalTeardown`，teardown 在三条用例通过后抛 `Error('independent audit teardown failed after tests')`；两条 spec 未改。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File $R\inject\run-case.ps1 `
  -Script $R\artifacts\B05\m5\build\run-e2e-1068.ps1 `
  -CaseTemp $R\temp\case4-teardown -Log $R\run-case4-teardown.log
```

```text
=== vite exit: 0 ===
=== expected tests: 3 ===
=== report: $R\temp\case4-teardown\r275-e2e-1068\results-86a9d34fdf5b4a949fd35b7b99cd0e86.json ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 1 ===
=== summary: expected=3 unexpected=0 skipped=0 flaky=0 errors=1 (spec tests=3) ===
exit 1
SCRIPT_EXIT=1
```

JSON：`stats={expected:3,unexpected:0,skipped:0,flaky:0}`、`errors=1`、`message=Error: independent audit teardown failed after tests`、`suites=[1068,688]`。用例统计全绿、运行级 `errors=1` 仍判红，r14 结论保持。

### 2.5 汇总

| 用例 | 关键输出 | JSON `stats` | `errors` | `GATE_EXIT` |
|---|---|---|---|---|
| R9 原反例 · 改前 | `runner exit: 1` / `expected=3 unexpected=0` | `{3,0,0,0}` | 0 | **0（误判绿）** |
| R9 原反例 · 改后 | `report: results-a5b78f6f….json` / `expected=2 unexpected=1` | `{2,1,0,0}` | 0 | **1** |
| 正常路径 | `expected=3 unexpected=0` / 两 spec 均在 | `{3,0,0,0}` | 0 | **0** |
| 缺本次报告 | `JSON report missing/unparsable` | 无（目录内 `results-*` 计数 0） | 无报告 | **1** |
| 全局收尾抛错 | `errors=1` | `{3,0,0,0}` | 1 | **1** |

四条即本单要求的四条反例（R9 原反例、正常路径、缺本次报告、全局收尾抛错），另附变体 B（预置只读旧 JSON 且本轮不落 JSON，同样 `1`）。

观察（非阻断）：唯一路径意味着 `%TEMP%\r275-e2e-1068` 下每轮会多一个 `results-<guid>.json`（约 7—11 KB），不再有固定文件名。这是本单第 1 条「运行前不需要删除任何旧文件」的直接结果，脚本不承担清理职责。

观察（非阻断）：本轮未在产品仓原地跑门禁。原因是产品仓 `src/`、`tests/` 正在被并行 B04 整改改写，而脚本开头会 `Clear-Port15199`／`Stop-StaleServers` 并重建 `dist/web`，会打断在途会话；副本内脚本字节与产品仓一致（③ 两条 SHA 相同），四例实跑足以代表同一字节的行为。

本轮收尾时清掉了副本运行留下的 15199 监听进程（`Stop-Process -Id 68668`）。16:41 起 15199 上另有监听（pid 67560），晚于本单最后一次实跑（16:31），属并行会话，未动。产品仓 `dist/web` 未被本单重建。

## ③ 新脚本字节与 SHA-256

```text
新脚本：11812 B
SHA-256：5144b89d76dc402440031983598a0296870a7a8caf3eefd1f605bb3231f21fb4
改前：11652 B
SHA-256：e7137b8aa7e8b3b89505c79ae189fbb43015c1c56c0b30300648aefb5cfee210
```

复核命令与实际输出：

```text
PS> Get-Item artifacts\B05\m5\build\run-e2e-1068.ps1 | Select-Object Length
11812
PS> (Get-FileHash artifacts\B05\m5\build\run-e2e-1068.ps1 -Algorithm SHA256).Hash
5144B89D76DC402440031983598A0296870A7A8CAF3EEFD1F605BB3231F21FB4
PS> (Get-FileHash D:\tmp\r275-e2e-r15-05-20261121-1615\artifacts\B05\m5\build\run-e2e-1068.ps1 -Algorithm SHA256).Hash
5144B89D76DC402440031983598A0296870A7A8CAF3EEFD1F605BB3231F21FB4
```

文件仍为 UTF-8 BOM + LF（`EF BB BF` / CRLF=0 / LF=235），PowerShell 解析错误 0；11812 B 与改前同量级（+160 B）。`.ps1` 不在 pre-commit 钩子的扩展名清单内，本条不涉及 20 KB 机检；`src/`／`tests/` 本单零写入，钩子扩展名文件超限计数仍为 0（本单收尾时实测）：

```text
PS> Get-ChildItem src,tests -Recurse -File -Include *.js,*.mjs,*.cjs,*.jsx,*.ts,*.tsx,*.vue,*.css,*.scss,*.sass,*.less,*.html |
      Where-Object { $_.Length -gt 20000 } | Measure-Object | Select-Object -ExpandProperty Count
0
```

## 禁改核对

- 只改 `artifacts/B05/m5/build/run-e2e-1068.ps1`；本单新增 `artifacts/B05/m5/build/report-r15-05.md`。`src/`、`tests/` 零写入。
- 产品仓 `src/`、`tests/` 在本单时段（16:15—16:35）持续有并行 B04 整改落盘（`src/server/waterfall/*`、`src/server/crawl/*`、`src/web/waterfall/completion-refresh.js`、`tests/unit/web/688-completion-refresh-race.test.js` 等），与本单无关；本单所有反例注入都在 `D:\tmp\r275-e2e-r15-05-20261121-1615` 副本内（`src`／`tests` 为 16:15 实拷），两个门禁 spec 副本与产品仓 SHA 一致（688 `2e3d36e5…41f556`、1068 还原后 `4bee146f…21a6a53`）。
- `report-r13-b08.md`、`report-r14-b08.md` 及其余已交付报告未改。
- 未提交、未打 tag；未新增第二判据、未动 `errors`／`stats`／spec 覆盖／`runner exit`／teardown／vite／CIM／deadline。

## ④ 最高要求五项自证

1. **功能完整**：r9 F-04 已闭合。改前脚本在「旧只读成功 JSON + 本次真实失败」上 `runner exit: 1` 仍 `SCRIPT_EXIT=0`；改后同一注入 `expected=2 unexpected=1` 且 `SCRIPT_EXIT=1`，旧文件字节／只读位／mtime 均未变。四条反例（R9 原反例、正常路径、缺本次报告、全局收尾抛错）各给出命令、关键输出行、JSON `stats`／`errors` 与 `GATE_EXIT`（② 2.1—2.5）。
2. **模块化**：只改一个门禁脚本的路径定义与注释，未新增模块、`extends`、公开面或状态持有者；脚本职责仍是「构建 → 跑两 spec → 只按本次 JSON 判定」，未跨层。
3. **禁止补丁套补丁**：唯一权威仍是 `$jsonPath` 指向的 Playwright JSON；「本次性」由唯一路径这一条事实承载（`:43`），删除旧文件的写法整段移除，没有「固定路径 + 删除」的第二条路径，也没有保留「删不掉就继续读旧文件」的旁路。
4. **禁止给不存在的东西加判定**：没有新增 mtime 新鲜度校验、没有新增第二个报告来源、没有为「以后可能重跑」写回退分支；`Test-Path`／`ConvertFrom-Json` 失败分支是 `:186–193` 既有代码，仅读取目标换成 `$jsonPath`。
5. **必须留下良好的修改空间**：路径只在 `:43` 定义一次，`:130` 写入 env、`:186–193` 读取、`:196` 缺报告分支共用同一变量；diff 实测 4 增 3 删（`git diff --no-index --numstat`），未触碰 reporter／teardown／build／CIM／deadline／`Get-SuiteFiles`，下次改报告格式只需动同一变量。
