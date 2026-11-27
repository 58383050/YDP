# B05 M5 出口复跑（r13 B08）：清残留服务 → 重建 dist/web → 跑两例 e2e → 只按 Playwright 的 JSON 判定 → 收尾杀端口。
# 两例 spec：688-completion-rescroll（整轮完成一律回顶，reordered 两态 + 跨页反例）
#           1068-keep-position（普通后台刷新保位）。
#
# 判定只读 JSON（二审 r6 B08）：
#   旧脚本在混有用例日志的 stdout 里找「  3 passed (…)」这类汇总数字，用例一句 console.log 就能冒充整轮结果：
#   实测第三条只打印汇总形状、还没执行断言，脚本已报 passed=3 failed=0 并 exit 0。
#   现在唯一判定来源是 Playwright 在整轮结束时自己写出的 $jsonPath（--reporter=list,json ＋
#   PLAYWRIGHT_JSON_OUTPUT_NAME）：stats.expected 必须等于 spec 里的用例数，unexpected/skipped/flaky 必须为 0，
#   运行级 errors 数组必须为空（globalSetup/globalTeardown 抛错时用例统计可全绿，整轮仍失败），
#   两个 spec 文件都必须出现在 suites[].file 里。stdout 的数字一律不参与判定。
#
# stdout 只有一个调度用途——何时释放 webServer 端口：
#   本机 Playwright 发出「Terminating the WebServer」后，node src/server/main.js 不响应终止信号，
#   runner 停在收尾阶段不退出；而 JSON 只在收尾（onEnd）才落盘。因此轮询 stdout 的逐例结果行
#   （`  ok 1 [chromium] › …`，Windows 非 UTF-8 终端的 mark 为 ok/x/-），条数达到期望用例数时清掉
#   15199 的持有者，让 runner 走完收尾、写出 JSON。这一步不判成败，成败只由下面的 JSON 决定。
#
# 为什么要先杀残留服务（本轮实测的 EPERM）：
#   `vite build` 的 emptyOutDir 要删 dist/web/assets，而遗留的 `node src/server/main.js`
#   正从该目录提供静态文件，句柄未释放 → EPERM、退出 1。production 目录是共享产物，
#   构建前必须保证没有读者。受限环境里 CIM 查询会抛 0x80041003（拒绝访问），
#   所以 Stop-StaleServers 失败只记一行并继续；Clear-Port15199 的 netstat 路径是可用清理口。
#
# 为什么要自己收尾：端口放掉后 runner 仍可能卡在收尾不退出，窗口结束必须按 $runner.Id 主动杀，再清端口，
#   否则下一轮 build 又被占住。不用 CIM 二次枚举（受限环境 0x80041003）；端口持有者由 netstat 路径清理。
#
# 用法：powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1
#   退出码 0 ＝ JSON 里 expected=期望数、unexpected/skipped/flaky 全 0、errors=0、两个 spec 都跑到。
#   非 0 ＝ 构建失败、有用例红/跳过、用例没跑满、JSON 有运行级错误、或没拿到可解析的 JSON。
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$root = (Resolve-Path (Join-Path $PSScriptRoot '../../../..')).Path
Set-Location $root
$logDir = Join-Path $env:TEMP 'r275-e2e-1068'
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
$buildLog = Join-Path $logDir 'vite-build.log'
$buildErrLog = Join-Path $logDir 'vite-build.err.log'
$runnerOutLog = Join-Path $logDir 'e2e.out.log'
$runnerErrLog = Join-Path $logDir 'e2e.err.log'
# 报告路径带本次运行的唯一标识：上一轮的 JSON 不可能落在这个路径上，因此既不用在运行前删旧文件，
# 也不用再判文件时间是否够新——「这份 JSON 是本次写的」由路径本身保证。
$jsonPath = Join-Path $logDir ('results-' + [guid]::NewGuid().ToString('N') + '.json')

$specs = @(
  'tests/e2e/waterfall/688-completion-rescroll.spec.js',
  'tests/e2e/waterfall/1068-keep-position.spec.js'
)

function Clear-Port15199 {
  $procIds = netstat -ano | Select-String ":15199" |
    ForEach-Object { ($_ -split '\s+')[-1] } | Sort-Object -Unique
  foreach ($procId in $procIds) {
    if ($procId -match '^\d+$') { Stop-Process -Id ([int]$procId) -Force -ErrorAction SilentlyContinue }
  }
}

# 遗留的服务进程会占着 dist/web，是 EPERM 的成因；构建前一律清掉。
# CIM 在受限环境不可用（0x80041003）：失败只记一行，清理继续走 netstat 端口路径。
function Stop-StaleServers {
  try {
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Where-Object { $_.CommandLine -match 'src[/\\]server[/\\]main\.js' } |
      ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  } catch {
    Write-Output "=== stale cleanup: skipped ($($_.Exception.Message)) ==="
  }
}

function Show-Tail {
  param([string]$Path, [int]$Count = 30)
  if (Test-Path -LiteralPath $Path) {
    Get-Content -LiteralPath $Path -Encoding UTF8 -ErrorAction SilentlyContinue | Select-Object -Last $Count | ForEach-Object { $_ }
  } else {
    Write-Output "(missing: $Path)"
  }
}

# list reporter 的逐例结果行，只用来决定何时释放 webServer；数字本身不参与判定。
function Get-ResultLineCount {
  param([string]$Path)
  if (-not (Test-Path -LiteralPath $Path)) { return 0 }
  try {
    $text = Get-Content -LiteralPath $Path -Raw -Encoding UTF8 -ErrorAction Stop
  } catch {
    return 0
  }
  if (-not $text) { return 0 }
  return ([regex]::Matches($text, '(?m)^\s+(ok|x|-)\s+\d+\s+\[')).Count
}

# JSON reporter 的 suites 是树：顶层按文件，内层可能还有 describe 分组，逐层收集 file。
function Get-SuiteFiles {
  param($Suites)
  $found = @()
  foreach ($suite in @($Suites)) {
    if ($null -eq $suite) { continue }
    if ($suite.file) { $found += [string]$suite.file }
    $found += @(Get-SuiteFiles $suite.suites)
  }
  return $found
}

Clear-Port15199
Stop-StaleServers
Start-Sleep -Seconds 2

# 直调 node 而非 npx：本机 PowerShell 执行策略禁止 npx.ps1（UnauthorizedAccess），与产物无关。
# 用 Start-Process -Wait 而非 `& node`：Vuetify 的 sass 弃用告警走 stderr，在 Windows PowerShell
# 下会被当成 NativeCommandError 打断脚本；这里只认进程退出码，告警全量进日志文件。
$buildArgs = @('node_modules/vite/bin/vite.js', 'build')
$build = Start-Process -FilePath 'node' -ArgumentList $buildArgs -RedirectStandardOutput $buildLog -RedirectStandardError $buildErrLog -NoNewWindow -Wait -PassThru
Get-Content -LiteralPath $buildLog -Encoding UTF8 | Select-Object -Last 3 | ForEach-Object { $_ }
Write-Output "=== vite exit: $($build.ExitCode) ==="
if ($build.ExitCode -ne 0) {
  # 让 EPERM／解析失败这类真实错误直接可见：弃用告警会把这行埋在 1.5 MB 日志深处。
  $real = Select-String -Path $buildErrLog -Pattern 'error during build|EPERM|Could not resolve|Rollup failed' -Context 0,2
  if ($real) { $real | ForEach-Object { $_.Line; $_.Context.PostContext } }
  throw "vite build failed: $($build.ExitCode) (see $buildErrLog)"
}

# 期望用例数取自 spec 本身：改了用例数不用改脚本，也不会出现「脚本说 2、spec 有 3」的死锁。
$expected = 0
foreach ($spec in $specs) {
  $expected += (Select-String -Path $spec -Pattern '^\s*test\(').Count
}
Write-Output "=== expected tests: $expected ==="
Write-Output "=== report: $jsonPath ==="

$env:PLAYWRIGHT_JSON_OUTPUT_NAME = $jsonPath
$runnerArgs = @('node_modules/@playwright/test/cli.js', 'test') + $specs + @('--reporter=list,json', '--workers=1')
# 用 .NET Process 直起 node：PowerShell 5.1 的 Start-Process -PassThru 不给 ExitCode（实测恒为空），
# 而 ExitCode 要进 `=== runner exit: N ===`，所以两路输出由 CopyToAsync 自管，写进与旧脚本同名的日志文件。
# FileStream 缓冲区取 1 字节：调度侧要实时读 e2e.out.log 数结果行，不能让缓冲区压着不落盘。
$quotedArgs = ($runnerArgs | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }) -join ' '
$runnerPsi = New-Object System.Diagnostics.ProcessStartInfo
$runnerPsi.FileName = 'node'
$runnerPsi.Arguments = $quotedArgs
$runnerPsi.UseShellExecute = $false
$runnerPsi.RedirectStandardOutput = $true
$runnerPsi.RedirectStandardError = $true
$runnerPsi.CreateNoWindow = $true
$runnerPsi.WorkingDirectory = $root
$outStream = New-Object System.IO.FileStream($runnerOutLog, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write, [System.IO.FileShare]::ReadWrite, 1)
$errStream = New-Object System.IO.FileStream($runnerErrLog, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write, [System.IO.FileShare]::ReadWrite, 1)
$runner = [System.Diagnostics.Process]::Start($runnerPsi)
$outPump = $runner.StandardOutput.BaseStream.CopyToAsync($outStream)
$errPump = $runner.StandardError.BaseStream.CopyToAsync($errStream)

# 4 分钟总 deadline 兜住「用例卡死」；释放端口后最多再等 30 秒让它收尾写 JSON。
$deadline = (Get-Date).AddMinutes(4)
$released = $false
$releasedAt = Get-Date
while (-not $runner.HasExited) {
  if ((Get-Date) -ge $deadline) { break }
  if ($released -and ((Get-Date) -ge $releasedAt.AddSeconds(30))) { break }
  Start-Sleep -Milliseconds 500
  if (-not $released) {
    $resultLines = Get-ResultLineCount $runnerOutLog
    if ($resultLines -ge $expected) {
      # 只做调度：放掉 webServer，让 runner 走完收尾、写出 JSON。成败不在这里判。
      Clear-Port15199
      $released = $true
      $releasedAt = Get-Date
      Write-Output "=== teardown: released port 15199 after $resultLines/$expected result lines ==="
    }
  }
}

# 收尾：窗口结束仍不退出的，按 Id 杀掉；JSON 是否存在仍按下面唯一判定。
if (-not $runner.HasExited) {
  Stop-Process -Id $runner.Id -Force -ErrorAction SilentlyContinue
  [void]$runner.WaitForExit(5000)
}
[void]$outPump.Wait(5000)
[void]$errPump.Wait(5000)
$outStream.Dispose()
$errStream.Dispose()
Write-Output "=== runner exit: $($runner.ExitCode) ==="
# JSON 在 runner 退出瞬间落盘：给它一拍再读。
Start-Sleep -Seconds 1
Clear-Port15199
Stop-StaleServers

$report = $null
if (Test-Path -LiteralPath $jsonPath) {
  try {
    $raw = Get-Content -LiteralPath $jsonPath -Raw -Encoding UTF8 -ErrorAction Stop
    if ($raw) { $report = $raw | ConvertFrom-Json -ErrorAction Stop }
  } catch {
    $report = $null
  }
}

if ($null -eq $report -or $null -eq $report.stats) {
  Write-Output '=== summary: JSON report missing/unparsable ==='
  Write-Output '=== runner stdout (last 30) ==='
  Show-Tail $runnerOutLog
  Write-Output '=== runner stderr (last 30) ==='
  Show-Tail $runnerErrLog
  Write-Output 'exit 1'
  exit 1
}

$jsonExpected = [int]$report.stats.expected
$unexpected = [int]$report.stats.unexpected
$skippedCount = [int]$report.stats.skipped
$flakyCount = [int]$report.stats.flaky
# 运行级错误（globalSetup/globalTeardown、reporter 自身异常等）不在用例统计里：用例全绿也可能整轮失败，
# 必须与用例统计一起进同一个判红表达式。
$errorCount = @($report.errors | Where-Object { $null -ne $_ }).Count

# 两个 spec 都必须真的跑到，避免「只跑了一个也算绿」。
$suiteFiles = @(
  Get-SuiteFiles $report.suites |
    ForEach-Object { [IO.Path]::GetFileName([string]$_) } |
    Sort-Object -Unique
)
$missingSpec = $false
foreach ($spec in $specs) {
  if ($suiteFiles -notcontains [IO.Path]::GetFileName($spec)) { $missingSpec = $true }
}

Write-Output "=== summary: expected=$jsonExpected unexpected=$unexpected skipped=$skippedCount flaky=$flakyCount errors=$errorCount (spec tests=$expected) ==="

if ($missingSpec -or $jsonExpected -ne $expected -or $unexpected -ne 0 -or $skippedCount -ne 0 -or $flakyCount -ne 0 -or $errorCount -ne 0) {
  Write-Output '=== runner stdout (last 30) ==='
  Show-Tail $runnerOutLog
  Write-Output '=== runner stderr (last 30) ==='
  Show-Tail $runnerErrLog
  Write-Output 'exit 1'
  exit 1
}
Write-Output 'exit 0'
exit 0
