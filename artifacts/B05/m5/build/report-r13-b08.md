# B05 M5 整改 r13：e2e 门禁只认 Playwright 的 JSON 结论（二审 r6 阻断 2 / B08）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试（四子条：依赖接口不依赖实现／单一职责／组合优先于继承／状态纪律；**单文件上限 20 KB**）。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本单只写两个文件：`artifacts/B05/m5/build/run-e2e-1068.ps1`、`artifacts/B05/m5/build/report-r13-b08.md`。
`src/`、`tests/` 一字未改（见 ⑤ 第 1 条的 mtime 证据）；未提交。

## ① 改法（文件:行）

### 1.1 双 reporter：list 供调度，json 供判定

- `:40` `$jsonPath = Join-Path $logDir 'results.json'`。
- `:127` 每轮先删上一轮 JSON——原字节还在时，runner 没写盘会把旧结论当本轮结论。
- `:128` `$env:PLAYWRIGHT_JSON_OUTPUT_NAME = $jsonPath`。
- `:129` `$runnerArgs = @('node_modules/@playwright/test/cli.js', 'test') + $specs + @('--reporter=list,json', '--workers=1')`。

### 1.2 stdout 只作「解除 webServer 阻塞」的调度信号

- `:77-88` `Get-ResultLineCount`：从 `e2e.out.log` 数逐例结果行，正则逐字为 `^\s+(ok|x|-)\s+\d+\s+\[]`
  （Windows 非 UTF-8 终端的三种 mark）。
- `:156-166` 计数 `>= $expected` 时 `Clear-Port15199` 一次，打印
  `=== teardown: released port 15199 after N/N result lines ===`。
- 该函数返回的数字只进这一行文本与比较，不参与通过/否决（`:221` 的判据里没有它）。
- 反过来也成立：即使用例伪造一行形如 `ok 3 [` 的文本提前触发 teardown，后果只是 webServer 提前退出；
  两例 spec 各自起夹具服务，整轮仍要跑完并由 JSON 给出 3 条 `expected`，跑不完则 JSON 缺失或不足、判红。
  即 teardown 时机不可能把红变绿，只有 JSON 能定成败。

### 1.3 判定只读 JSON

- `:183-191` 读 `$jsonPath`，`ConvertFrom-Json`；失败即 `$report = $null`。
- `:193-201` `$jsonPath` 不存在或不可解析 → `=== summary: JSON report missing/unparsable ===`
  ＋ 两个日志末 30 行 ＋ `exit 1`（`:199-200`）。
- `:203-206` 只取 `stats.expected / unexpected / skipped / flaky`。
- `:208-217` 逐层收集 `suites[].file`（`Get-SuiteFiles`，`:90-99`），两个 spec 的文件名必须都在。
- `:221` 判红条件：`$missingSpec -or $jsonExpected -ne $expected -or $unexpected -ne 0 -or $skippedCount -ne 0 -or $flakyCount -ne 0`；
  `:229-230` 全满足才 `exit 0`。
- 原 `Read-RunnerSummary`（汇总块解析）与 `summary-complete` 分支整段删除，文件内已无该标识符：

```text
PS> Select-String -Path artifacts/B05/m5/build/run-e2e-1068.ps1 -Pattern 'Read-RunnerSummary|summary-complete'
（无输出）
```

### 1.4 运行器起停：ExitCode 要真值，所以用 .NET Process

原脚本 `Start-Process -PassThru` 在本机 PowerShell 5.1 上**拿不到 ExitCode**（实测恒为空），而
`=== runner exit: N ===` 是必须保留的判定行，故改为 .NET 直起 node（`:134-147`）：

```text
PS> $p = Start-Process -FilePath node -ArgumentList '-e','process.exit(7)' -NoNewWindow -PassThru
PS> while (-not $p.HasExited) { Start-Sleep -Milliseconds 100 }; "exitcode=[$($p.ExitCode)]"
exitcode=[]                       # Start-Process -PassThru：空

PS> $psi = … FileName='cmd.exe', Arguments='/c exit 5' …
PS> $p = [System.Diagnostics.Process]::Start($psi); $p.WaitForExit(); "exitcode=[$($p.ExitCode)]"
exitcode=[5]                      # .NET Process：真值

PS> # 强杀路径（本脚本 :169-173 的兜底）：Stop-Process -Id + WaitForExit
exited=True exitcode=[-1]  pump=True faulted=False
```

两路输出由 `CopyToAsync` 写进与旧脚本同名的 `e2e.out.log` / `e2e.err.log`（`:142-146`），
FileStream 缓冲区 1 字节，保证调度侧能实时读到结果行。改 `taskkill` 不可行：本环境下
`taskkill /F /IM node.exe` 返回 `ERROR: Access denied`（沙箱策略），而 `Stop-Process` 可用。

### 1.5 输出行

保留且只保留：`=== vite exit: N ===`、`=== expected tests: N ===`、
`=== teardown: released port 15199 after N/N result lines ===`、`=== runner exit: N ===`、
`=== summary: expected=… unexpected=… skipped=… flaky=… (spec tests=…) ===`、末行 `exit 0/1`
（`Write-Output` 打印后再 `exit`）。删掉了旧的 `=== settled by: ===` 与 `=== playwright: … ===`。
`=== stale cleanup: skipped (…) ===`（CIM 降级，`:57-65`）按本单第 4 条保持现状。
4 分钟总 deadline 仍在（`:149-151`，超时即 `Stop-Process` ＋ 两日志末 30 行 ＋ `exit 1`）。

## ② 正常实跑（产品仓，最终字节）

```text
PS> powershell -NoProfile -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1 ; "SCRIPT_EXIT=$LASTEXITCODE"
=== stale cleanup: skipped (拒绝访问 ) ===
../../dist/web/assets/index-Dyh4bixH.css  770.74 kB │ gzip:  94.41 kB
../../dist/web/assets/index-CihdshAy.js   410.79 kB │ gzip: 122.14 kB
✓ built in 17.60s
=== vite exit: 0 ===
=== expected tests: 3 ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 0 ===
=== stale cleanup: skipped (拒绝访问 ) ===
=== summary: expected=3 unexpected=0 skipped=0 flaky=0 (spec tests=3) ===
exit 0
SCRIPT_EXIT=0
```

`%TEMP%\r275-e2e-1068\results.json` 的 `stats`：

```json
{"expected":3,"skipped":0,"unexpected":0,"flaky":0}
```

## ③ 三类反例（仓外副本）

副本：`D:\tmp\r275-e2e-repro-b08-141408`（`src`/`tests`/`dist`/三个配置文件实拷，`node_modules` 为 junction）。
脚本在副本里同一相对路径，字节与产品仓一致（`11183 B / 9EA0D302…B1A9`）。
注入只改副本的 `tests/e2e/waterfall/688-completion-rescroll.spec.js`，替换点唯一（`const refreshBodies = [];`），
跑完用原字节还原（还原后 11081 B，与产品仓同文件一致）。

每次命令：

```text
PS> cd D:\tmp\r275-e2e-repro-b08-141408
PS> powershell -NoProfile -ExecutionPolicy Bypass -File artifacts\B05\m5\build\run-e2e-1068.ps1 ; "SCRIPT_EXIT=$LASTEXITCODE"
```

### 3.1 假绿反例（r6 原文的复现）

第三条用例开头：`console.log('  3 passed (1s)'); await new Promise((done) => setTimeout(done, 3500)); expect(1).toBe(2);`

```text
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 1 ===
=== summary: expected=2 unexpected=1 skipped=0 flaky=0 (spec tests=3) ===
=== runner stdout (last 30) ===
  ok 1 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:27:1 › … (1.6s)
  ok 2 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:34:1 › … (697ms)
  3 passed (1s)
  x  3 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:92:1 › … (3.8s)
  …
  1 failed
  2 passed (11.3s)
exit 1
SCRIPT_EXIT=1
```

```json
{"expected":2,"skipped":0,"unexpected":1,"flaky":0}
```

日志里那句 `  3 passed (1s)` 仍在 stdout（用例自己的 `console.log`），但**不进判定**：
teardown 只等第三条真出结果行（`x  3`），结论来自 JSON 的 `unexpected=1`。
原字节脚本在同一场景报 `summary-complete / passed=3 failed=0 / EXIT=0`（二审 r6 §5 B08）。

### 3.2 失败通道（真失败）

第三条用例开头：`expect(1).toBe(2);`

```text
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 1 ===
=== summary: expected=2 unexpected=1 skipped=0 flaky=0 (spec tests=3) ===
  x  3 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:92:1 › … (279ms)
  1 failed
  2 passed (8.2s)
exit 1
SCRIPT_EXIT=1
```

```json
{"expected":2,"skipped":0,"unexpected":1,"flaky":0}
```

### 3.3 跳过通道

第三条用例开头：`test.skip(true, 'r13 B08 skip channel');`

```text
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 0 ===
=== summary: expected=2 unexpected=0 skipped=1 flaky=0 (spec tests=3) ===
  -  3 [chromium] › tests\e2e\waterfall\688-completion-rescroll.spec.js:92:1 › …
  1 skipped
  2 passed (7.3s)
exit 1
SCRIPT_EXIT=1
```

```json
{"expected":2,"skipped":1,"unexpected":0,"flaky":0}
```

注意这里 `runner exit: 0`（Playwright 对「有跳过」本身不退非 0），判定仍为 1：
`skipped -ne 0` 与 `expected(2) -ne spec tests(3)` 同时成立，说明结论不依赖进程码。

## ④ 字节与哈希

```text
artifacts/B05/m5/build/run-e2e-1068.ps1  11183 B
SHA-256 9EA0D302017D49997BEF6AF7A7F606599245C7EEBBDEF2B6269239791E73B1A9
```

UTF-8 带 BOM（PowerShell 5.1 解析中文注释所需；无 BOM 会按 ANSI 解码），
`[Parser]::ParseFile` 语法错误 0。

## ⑤ 逐条自证（最高要求 1—5）

1. **功能完整**：本单四条判据全部实跑——正常 `exit 0`（②）、假绿/失败/跳过三例均 `exit 1`（③），
   且结论只来自 JSON `stats` ＋ `suites[].file`（`:203-221`）。产品仓 e2e 结论现在是
   `expected=3 unexpected=0 skipped=0 flaky=0`，不再是 stdout 数字。`src/`、`tests/` 未改：

   ```text
   688-completion-rescroll.spec.js  11081 B  2026/11/21 8:31:13
   1068-keep-position.spec.js        6031 B  2026/11/21 7:19:14
   ```

   批次 gate（本单改动后复跑，`src/tests` 未动）：`node --test` 1199 tests / 1198 pass / **0 fail** / 1 skipped / exit 0；
   单文件体积 `COUNT=0`；`verify-batch-plan` `PASS V1–V7`、`verify-schedule` `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、
   `verify-batch-table B05` `PASS BATCH-TABLE B05`、`verify-readers` `PASS ZERO-READER keys=1096`（均 exit 0）。
2. **模块化**：只动 `artifacts/` 下的门禁脚本，未新增产品模块、未新增 import 边、无 `extends`、
   无模块级可变状态（脚本内变量均为单次运行的局部量），`src/tests` 零改动；
   文件 11183 B，未逼近 20 KB（`.ps1` 不在钩子扩展名清单内，体积按同口径记）。
3. **禁止补丁套补丁**：判定只剩一条权威路径（JSON）；旧的 stdout 汇总解析整段删除，没有「先看 stdout、再兜底看 JSON」
   的双轨，也没有保留兼容分支。调度（何时放端口）与判定（成败）分成两处、互不代偿。
4. **禁止给不存在的东西加判定**：`Get-ResultLineCount` 的返回值只用于 teardown 时机，不进判据；
   `Read-RunnerSummary`、`settled by`、`did not run` 等只服务于旧判定的死代码已删；
   `missingSpec` 是本单硬约束要求的两 spec 覆盖断言（非猜测性冗余）；无「以后可能」的回退分支。
5. **必须留下良好的修改空间**：期望用例数仍由 spec 的 `test(` 条数推出（单一事实来源，`:119-124`），
   改用例数不改脚本；日志文件名、`vite build` 段、CIM 降级段与旧脚本一致，后续替换判定源只需改 `:184-221` 一段；
   「stdout 只调度」与「JSON 才判定」各只有一处实现。
