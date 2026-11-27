# B05 M5 整改 r14-b08：e2e 门禁把 Playwright JSON 的运行级 `errors` 计入判定（二审 r7 R7-04）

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

产品仓内本单只写两个文件：`artifacts/B05/m5/build/run-e2e-1068.ps1`、`artifacts/B05/m5/build/report-r14-b08.md`。`src/`、`tests/` 本单零写入（14:53—14:58 产品仓另有并行 B04 整改落盘，见 ③ 末注）；未提交、未打 tag。

## ① 改法（文件:行）

判定仍只有一个权威来源：Playwright 在整轮结束时写出的 `$jsonPath`（`--reporter=list,json` ＋ `PLAYWRIGHT_JSON_OUTPUT_NAME`）。stdout 仍只用于释放 webServer 端口的调度，不参与成败。

`:210` 从 JSON 根字段 `errors` 取非空项条数，与既有 `stats` 四项并列：

```text
210:$errorCount = @($report.errors | Where-Object { $null -ne $_ }).Count
```

- `:223` summary 行加入 `errors=$errorCount`：

```text
223:Write-Output "=== summary: expected=$jsonExpected unexpected=$unexpected skipped=$skippedCount flaky=$flakyCount errors=$errorCount (spec tests=$expected) ==="
```

- `:225` 仍是同一个判红表达式，只增加 `-or $errorCount -ne 0`，不新建第二判据：

```text
225:if ($missingSpec -or $jsonExpected -ne $expected -or $unexpected -ne 0 -or $skippedCount -ne 0 -or $flakyCount -ne 0 -or $errorCount -ne 0) {
```

- `:178` `runner exit` 仍只打印，未进入判定：

```text
178:Write-Output "=== runner exit: $($runner.ExitCode) ==="
```

- 注释同步（同一事实不在多处重复表示）：
  - `:10` 运行级 `errors` 数组必须为空；
  - `:29` 退出码 0 含 `errors=0`；
  - `:30` 非 0 含「JSON 有运行级错误」。

上述 `文件:行` 均由 `rg -n` 复核，实际输出：

```text
$ rg -n -e "运行级 errors 数组" -e "errors=0、两个 spec" -e "JSON 有运行级错误" -e "runner exit" -e "errorCount" -e "summary: expected" -e "missingSpec" artifacts/B05/m5/build/run-e2e-1068.ps1
10:#   运行级 errors 数组必须为空（globalSetup/globalTeardown 抛错时用例统计可全绿，整轮仍失败），
29:#   退出码 0 ＝ JSON 里 expected=期望数、unexpected/skipped/flaky 全 0、errors=0、两个 spec 都跑到。
30:#   非 0 ＝ 构建失败、有用例红/跳过、用例没跑满、JSON 有运行级错误、或没拿到可解析的 JSON。
178:Write-Output "=== runner exit: $($runner.ExitCode) ==="
210:$errorCount = @($report.errors | Where-Object { $null -ne $_ }).Count
218:$missingSpec = $false
220:  if ($suiteFiles -notcontains [IO.Path]::GetFileName($spec)) { $missingSpec = $true }
223:Write-Output "=== summary: expected=$jsonExpected unexpected=$unexpected skipped=$skippedCount flaky=$flakyCount errors=$errorCount (spec tests=$expected) ==="
225:if ($missingSpec -or $jsonExpected -ne $expected -or $unexpected -ne 0 -or $skippedCount -ne 0 -or $flakyCount -ne 0 -or $errorCount -ne 0) {
```

`errors` 是 Playwright JSON reporter 的真实根字段；缺失时 `$report.errors` 为 `$null`，`Where-Object { $null -ne $_ }` 过滤后计数 0，不新增回退分支。改前（r7 候选）→ 新脚本的 diff（节选）为 8 增 4 删；语义上只有三处改写（usage 注释、summary、判红条件）＋四处纯新增（1 行头注释、3 行 `$errorCount`）：

```diff
@@ -7,6 +7,7 @@
 #   实测第三条只打印汇总形状、还没执行断言，脚本已报 passed=3 failed=0 并 exit 0。
 #   现在唯一判定来源是 Playwright 在整轮结束时自己写出的 $jsonPath（--reporter=list,json ＋
 #   PLAYWRIGHT_JSON_OUTPUT_NAME）：stats.expected 必须等于 spec 里的用例数，unexpected/skipped/flaky 必须为 0，
+#   运行级 errors 数组必须为空（globalSetup/globalTeardown 抛错时用例统计可全绿，整轮仍失败），
 #   两个 spec 文件都必须出现在 suites[].file 里。stdout 的数字一律不参与判定。
@@ -25,8 +26,8 @@
 # 用法：powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1
-#   退出码 0 ＝ JSON 里 expected=期望数、unexpected/skipped/flaky 全 0、两个 spec 都跑到。
-#   非 0 ＝ 构建失败、有用例红/跳过、用例没跑满、或没拿到可解析的 JSON。
+#   退出码 0 ＝ JSON 里 expected=期望数、unexpected/skipped/flaky 全 0、errors=0、两个 spec 都跑到。
+#   非 0 ＝ 构建失败、有用例红/跳过、用例没跑满、JSON 有运行级错误、或没拿到可解析的 JSON。
@@ -204,6 +205,9 @@
 $flakyCount = [int]$report.stats.flaky
+# 运行级错误（globalSetup/globalTeardown、reporter 自身异常等）不在用例统计里：用例全绿也可能整轮失败，
+# 必须与用例统计一起进同一个判红表达式。
+$errorCount = @($report.errors | Where-Object { $null -ne $_ }).Count
@@ -216,9 +220,9 @@
-Write-Output "=== summary: expected=$jsonExpected unexpected=$unexpected skipped=$skippedCount flaky=$flakyCount (spec tests=$expected) ==="
+Write-Output "=== summary: expected=$jsonExpected unexpected=$unexpected skipped=$skippedCount flaky=$flakyCount errors=$errorCount (spec tests=$expected) ==="
-if ($missingSpec -or $jsonExpected -ne $expected -or $unexpected -ne 0 -or $skippedCount -ne 0 -or $flakyCount -ne 0) {
+if ($missingSpec -or $jsonExpected -ne $expected -or $unexpected -ne 0 -or $skippedCount -ne 0 -or $flakyCount -ne 0 -or $errorCount -ne 0) {
```

未改：reporter 参数、`PLAYWRIGHT_JSON_OUTPUT_NAME`、teardown 调度（`Get-ResultLineCount`）、vite build 段、CIM 降级段、4 分钟 deadline、`Get-SuiteFiles` 的两 spec 覆盖检查。

## ② 四条实跑（仓外副本）

副本：`D:\tmp\r275-e2e-repro-b08-20261121-145229`（本单新建；`node_modules` 为指向产品仓的 junction；`src/tests` 为 14:52 只读快照；`dist` 由副本内 vite build 重建）。
改前脚本：`D:\tmp\r275-e2e-repro-b08-20261121-145229\artifacts\B05\m5\build\run-e2e-1068.before.ps1`，11183 B，SHA-256 `9ea0d302017d49997bef6af7a7f606599245c7eebbdef2b6269239791e73b1a9` —— 与二审 r7 §1 记载的门禁脚本 SHA 逐字节一致。
r7 注入只改副本：`playwright.config.js` 增加 `globalTeardown: './tests/e2e/global-teardown.audit.mjs'`，teardown 在三条用例通过后抛 `Error('independent audit teardown failed after tests')`。两个 spec 未改，产品仓与副本 SHA 一致：

```text
688-completion-rescroll.spec.js  prod=copy=2e3d36e5d00115e1f89b4ad995be89bbeba9da87c4f06395500511571341f556
1068-keep-position.spec.js       prod=copy=4bee146f45b2336b935cac1e3d493377fd05c4cae6d5839a5fc06f2a721a6a53
```

### 2.1 绿对照（原字节用例，`errors=0`）

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "D:\tmp\r275-e2e-repro-b08-20261121-145229\artifacts\B05\m5\build\run-e2e-1068.ps1"
```

```text
=== vite exit: 0 ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 0 ===
=== summary: expected=3 unexpected=0 skipped=0 flaky=0 errors=0 (spec tests=3) ===
exit 0
SCRIPT_EXIT=0
```

JSON：`stats={expected:3,unexpected:0,skipped:0,flaky:0}`；`errors=0`；`suites=[1068,688]`。

### 2.2 r7 反例 · 改前（复现旧脚本误判绿）

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "D:\tmp\r275-e2e-repro-b08-20261121-145229\artifacts\B05\m5\build\run-e2e-1068.before.ps1"
```

```text
=== vite exit: 0 ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 1 ===
=== summary: expected=3 unexpected=0 skipped=0 flaky=0 (spec tests=3) ===
exit 0
SCRIPT_EXIT=0
```

JSON：`stats={expected:3,unexpected:0,skipped:0,flaky:0}`；`errors=1`；`message=Error: independent audit teardown failed after tests`；`suites=[1068,688]`。整轮已失败，旧脚本仍 `EXIT=0`，r7 复现。

### 2.3 r7 反例 · 改后（同一副本、同一注入）

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "D:\tmp\r275-e2e-repro-b08-20261121-145229\artifacts\B05\m5\build\run-e2e-1068.ps1"
```

```text
=== vite exit: 0 ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 1 ===
=== summary: expected=3 unexpected=0 skipped=0 flaky=0 errors=1 (spec tests=3) ===
Error: independent audit teardown failed after tests
  3 passed (9.7s)
  1 error was not a part of any test, see above for details
exit 1
SCRIPT_EXIT=1
```

JSON：`stats={expected:3,unexpected:0,skipped:0,flaky:0}`；`errors=1`；`message=Error: independent audit teardown failed after tests`。`errors` 进入判红表达式后，门禁由 `EXIT=0` 变为 `EXIT=1`。

### 2.4 回归：`test.skip` 与伪 stdout

#### 2.4.1 `test.skip` 变体

副本把 `1068` 的 `test(` 改为 `test.skip(`；脚本仍按 `^\s*test\(` 计得 2 条。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "D:\tmp\r275-e2e-repro-b08-20261121-145229\artifacts\B05\m5\build\run-e2e-1068.ps1"
```

```text
=== vite exit: 0 ===
=== teardown: released port 15199 after 2/2 result lines ===
=== runner exit: 0 ===
=== summary: expected=2 unexpected=0 skipped=1 flaky=0 errors=0 (spec tests=2) ===
  1 skipped
exit 1
SCRIPT_EXIT=1
```

JSON：`stats={expected:2,unexpected:0,skipped:1,flaky:0}`；`errors=0`。

#### 2.4.2 伪 stdout 后真实失败

副本在 `1068` 用例开头注入 `console.log('  3 passed (1s)')`，随后 `expect(1, '伪 stdout 后真实失败').toBe(2)` 真实失败。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "D:\tmp\r275-e2e-repro-b08-20261121-145229\artifacts\B05\m5\build\run-e2e-1068.ps1"
```

```text
=== vite exit: 0 ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 1 ===
=== summary: expected=2 unexpected=1 skipped=0 flaky=0 errors=0 (spec tests=3) ===
      28 |   console.log('  3 passed (1s)');
  1 failed
exit 1
SCRIPT_EXIT=1
```

JSON：`stats={expected:2,unexpected:1,skipped:0,flaky:0}`；`errors=0`；`1068` 的测试 `stdout` 含 `"  3 passed (1s)\n"`。伪汇总未改变判定，真实失败判红。

## ③ 产品仓正常跑

在 `D:\program files\tools\codeg-YDP` 仓根执行同一脚本：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "artifacts/B05/m5/build/run-e2e-1068.ps1"
```

```text
=== vite exit: 0 ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 0 ===
=== summary: expected=3 unexpected=0 skipped=0 flaky=0 errors=0 (spec tests=3) ===
exit 0
SCRIPT_EXIT=0
```

JSON：`stats={expected:3,unexpected:0,skipped:0,flaky:0}`；`errors=0`；`suites=[1068,688]`。`dist/web` 按正常构建路径重建；`test-results/` 为 Playwright 例行输出。

注（非本单写入）：产品仓 `src/`、`tests/` 在 14:53—14:58 有并行 B04 整改落盘 9 个路径（3 个 `src` 修改：`src/server/waterfall/snapshot.js`、`src/web/waterfall/similarity-session.js`、`src/web/waterfall/WaterfallPage.vue`；4 个测试修改/新增：`tests/unit/waterfall/689-reorder-fact.test.js`、`tests/unit/waterfall/similarity-session.test.js`、`tests/unit/web/689-document-reorder.test.js`、`tests/integration/waterfall/689-reorder-ignore-page.test.js`；2 个删除：`src/web/waterfall/card-sequence.js`、`tests/unit/web/689-card-sequence.test.js`）。本单 14:52 只读副本与产品仓逐文件 SHA-256 对比恰好只差这 9 个路径（另加副本自带的 2 个注入/备份文件：`global-teardown.audit.mjs`、`1068-keep-position.spec.orig.js`）；门禁的两个 spec 两侧 SHA 一致，见 ②。本单没有写这些路径。

## ④ 新脚本字节与 SHA-256

```text
新脚本：11652 B
SHA-256：e7137b8aa7e8b3b89505c79ae189fbb43015c1c56c0b30300648aefb5cfee210
改前：11183 B
SHA-256：9ea0d302017d49997bef6af7a7f606599245c7eebbdef2b6269239791e73b1a9
```

复核命令：`Get-Item artifacts\B05\m5\build\run-e2e-1068.ps1 | Select-Object Length`、`Get-FileHash ... -Algorithm SHA256`。

## 禁改核对

- `src/`、`tests/`：本单零写入；所有反例注入都在 `D:\tmp\r275-e2e-repro-b08-20261121-145229` 副本内。并行 B04 落盘的 9 个路径与本单无关（见 ③ 末注）。
- `report-r13-b08.md`（11575 B，14:26:01）、`report-r13-b04.md`（11229 B，14:12:05）、`report-r13-clean.md`（6721 B，14:30:51）未改。
- 未提交、未打 tag；除正常构建的 `dist/web` 与 Playwright 例行 `test-results/` 外，未动其它构建产物。

## ⑤ 最高要求五项自证

1. **功能完整**：R7-04 已闭合。改前脚本在同一 r7 反例上 `errors=1` 仍 `EXIT=0`；改后 `summary` 出现 `errors=1` 且 `EXIT=1`。上述六次实跑（②③）均给出命令、关键输出、JSON `stats`／`errors` 与 `SCRIPT_EXIT`。
2. **模块化**：只改一个门禁脚本，未新增模块、`extends`、公开面或状态持有者；判定仍读 Playwright JSON 这一唯一权威来源，脚本职责未变。
3. **禁止补丁套补丁**：`errors` 作为同一个 `$errorCount` 进入既有 `:225` 判红表达式，没有第二判据、没有旁路或兼容层；`runner exit`（`:178`）仍只打印。
4. **禁止给不存在的东西加判定**：`errors` 是 Playwright JSON reporter 的真实根字段，r7 反例实测为 1、正常路径实测为 0；缺失时 `$report.errors` 为 `$null`，过滤后计数 0，不写不可达分支或「以后可能」的回退。
5. **必须留下良好的修改空间**：同一事实（运行级错误）只在一处读取（`:210`），summary 与判红共用 `$errorCount`；注释同步；diff 为 8 增 4 删（语义上三处改写＋四处纯新增），未触碰 reporter／env／teardown／build／CIM／deadline／`Get-SuiteFiles`。
