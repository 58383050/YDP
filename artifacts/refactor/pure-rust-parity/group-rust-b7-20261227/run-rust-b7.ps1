$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$evidence = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-rust-b7-20261227'
$logs = Join-Path $evidence 'logs'
$scopeFile = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\scope-b7.txt'
$contractsFile = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\astra-b7\contracts.csv'
$toolchain = Join-Path $workspace 'tmp\step22-astra'
$target = Join-Path $runner 'tmp\pure-rust-parity-target'
$temp = Join-Path $runner 'tmp\pure-rust-parity-temp'
$dbFile = Join-Path $workspace '.data\r275.db'

New-Item -ItemType Directory -Force -Path $logs, $target, $temp | Out-Null

function Write-Json([string]$Path, $Value) {
  $json = $Value | ConvertTo-Json -Depth 16
  [System.IO.File]::WriteAllText(
    $Path,
    $json + "`n",
    (New-Object System.Text.UTF8Encoding($false))
  )
}

function Get-Sha256([string]$Path) {
  return (Get-FileHash -Algorithm SHA256 -LiteralPath $Path).Hash
}

function Get-Metadata([string]$Path) {
  if (-not (Test-Path -LiteralPath $Path)) { return $null }
  $item = Get-Item -LiteralPath $Path
  return [ordered]@{
    path = $item.FullName
    bytes = $item.Length
    mtimeUtc = $item.LastWriteTimeUtc.ToString('o')
  }
}

function Get-ProductionState {
  $listener = Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue |
    Select-Object -First 1 LocalAddress, LocalPort, OwningProcess
  $process = if ($listener) {
    Get-CimInstance Win32_Process -Filter ('ProcessId = ' + $listener.OwningProcess) |
      Select-Object ProcessId, Name, CommandLine
  } else {
    $null
  }
  return [ordered]@{ listener = $listener; process = $process }
}

function Get-RunnerNativeFiles {
  $native = Join-Path $runner 'native'
  return @(
    Get-ChildItem -LiteralPath $native -Recurse -File |
      ForEach-Object { $_.FullName.Substring($runner.Length + 1).Replace('\', '/') } |
      Sort-Object
  )
}

$scopeRows = @(
  Get-Content -Encoding UTF8 -LiteralPath $scopeFile |
    Where-Object { $_.Trim() } |
    ForEach-Object {
      $parts = $_ -split '\s+'
      [pscustomobject]@{ path = $parts[0]; bytes = [int64]$parts[1] }
    }
)

if ($scopeRows.Count -ne 152) {
  throw "expected 152 B7 scope rows, got $($scopeRows.Count)"
}
$seen = @{}
foreach ($row in $scopeRows) {
  if (-not $row.path.StartsWith('native/') -or $seen.ContainsKey($row.path)) {
    throw "invalid or duplicate scope row: $($row.path)"
  }
  $seen[$row.path] = $true
  $sourceFile = Join-Path $workspace $row.path
  if (-not (Test-Path -LiteralPath $sourceFile)) {
    throw "missing candidate: $($row.path)"
  }
  if ((Get-Item -LiteralPath $sourceFile).Length -ne $row.bytes) {
    throw "scope size mismatch: $($row.path)"
  }
}

$runnerFilesBefore = Get-RunnerNativeFiles
$candidateBefore = @()
foreach ($row in $scopeRows) {
  $source = Join-Path $workspace $row.path
  $destination = Join-Path $runner $row.path
  $candidateBefore += [ordered]@{
    path = $row.path
    sourceSha256 = Get-Sha256 $source
    runnerSha256 = if (Test-Path -LiteralPath $destination) { Get-Sha256 $destination } else { $null }
  }
}

$prestate = [ordered]@{
  timestampUtc = [DateTime]::UtcNow.ToString('o')
  sourceRoot = $workspace
  fixedWorkdir = $runner
  reusedExistingDirectory = $true
  fullCopyPerformed = $false
  gitHead = (& git -C $workspace rev-parse HEAD).Trim()
  gitStatusShort = @(& git -C $workspace status --short --branch)
  production = Get-ProductionState
  productionDbMetadata = Get-Metadata $dbFile
  productionDbSha256 = if (Test-Path -LiteralPath $dbFile) { Get-Sha256 $dbFile } else { $null }
  scopeFile = 'artifacts/refactor/pure-rust-parity/scope-b7.txt'
  scopeCount = $scopeRows.Count
  runnerNativeFilesBefore = $runnerFilesBefore
}
Write-Json (Join-Path $evidence 'prestate.json') $prestate
Write-Json (Join-Path $evidence 'candidate-hashes-before.json') $candidateBefore

$copied = @()
$unchanged = @()
foreach ($row in $scopeRows) {
  $source = Join-Path $workspace $row.path
  $destination = Join-Path $runner $row.path
  if ((Test-Path -LiteralPath $destination) -and
      (Get-Sha256 $source) -eq (Get-Sha256 $destination)) {
    $unchanged += $row.path
    continue
  }
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $destination) | Out-Null
  if (Test-Path -LiteralPath $destination) {
    Set-ItemProperty -LiteralPath $destination -Name IsReadOnly -Value $false
  }
  Copy-Item -LiteralPath $source -Destination $destination -Force
  $copied += $row.path
}

$candidateAfterSync = @()
foreach ($row in $scopeRows) {
  $sourceSha = Get-Sha256 (Join-Path $workspace $row.path)
  $runnerSha = Get-Sha256 (Join-Path $runner $row.path)
  $candidateAfterSync += [ordered]@{
    path = $row.path
    sourceSha256 = $sourceSha
    runnerSha256 = $runnerSha
    equal = $sourceSha -eq $runnerSha
  }
}
if (@($candidateAfterSync | Where-Object { -not $_.equal }).Count -ne 0) {
  throw 'fixed runner hash mismatch after incremental B7 sync'
}
Write-Json (Join-Path $evidence 'candidate-hashes.json') $candidateAfterSync

$runnerFilesAfter = Get-RunnerNativeFiles
$scopePathSet = @{}
foreach ($row in $scopeRows) { $scopePathSet[$row.path] = $true }
$extras = @($runnerFilesAfter | Where-Object { -not $scopePathSet.ContainsKey($_) })
$runnerFileSet = @{}
foreach ($file in $runnerFilesAfter) { $runnerFileSet[$file] = $true }
$missing = @($scopeRows | Where-Object { -not $runnerFileSet.ContainsKey($_.path) } | ForEach-Object { $_.path })
if ($extras.Count -ne 0 -or $missing.Count -ne 0) {
  throw "runner native file set mismatch extras=$($extras.Count) missing=$($missing.Count)"
}

$sizeRows = @(
  $scopeRows |
    Where-Object { $_.path -ne 'native/Cargo.lock' } |
    ForEach-Object {
      [pscustomobject]@{
        path = $_.path
        bytes = $_.bytes
        over20000 = $_.bytes -gt 20000
      }
    } |
    Sort-Object bytes -Descending
)
$overLimit = @($sizeRows | Where-Object { $_.over20000 })
$largest = $sizeRows[0]
$nativeSize = [ordered]@{
  checkedScopeRows = $scopeRows.Count
  checkedNonLockFiles = $sizeRows.Count
  limitBytes = 20000
  exempt = @('native/Cargo.lock')
  overLimit = $overLimit
  largest = $largest
  rows = $sizeRows
}
Write-Json (Join-Path $evidence 'native-size.json') $nativeSize

$sync = [ordered]@{
  fixedWorkdir = $runner
  scopeFile = 'artifacts/refactor/pure-rust-parity/scope-b7.txt'
  reusedExistingDirectory = $true
  fullCopyPerformed = $false
  incremental = [ordered]@{
    checked = $scopeRows.Count
    copiedCount = $copied.Count
    copied = $copied
    unchangedCount = $unchanged.Count
    scopeOnly = $true
  }
  runnerNativeFilesBefore = $runnerFilesBefore.Count
  runnerNativeFilesAfter = $runnerFilesAfter.Count
  runnerNativeExtrasAfter = $extras
  runnerNativeMissingAfter = $missing
  allRunnerHashesEqualSource = @($candidateAfterSync | Where-Object { -not $_.equal }).Count -eq 0
  sizeGate = [ordered]@{
    checkedNonLockFiles = $sizeRows.Count
    limitBytes = 20000
    overLimitCount = $overLimit.Count
    largest = $largest
  }
}
Write-Json (Join-Path $evidence 'sync.json') $sync

$env:PATH = "D:\tmp\r275-astra24-bin;$toolchain\bin;$toolchain\lib\rustlib\x86_64-pc-windows-gnu\bin\self-contained;$env:PATH"
$env:CARGO_HOME = Join-Path $toolchain 'cache'
$env:CARGO_TARGET_DIR = $target
$env:CARGO_NET_OFFLINE = 'true'
$env:CC = Join-Path $toolchain 'zigcc.cmd'
$env:AR = Join-Path $toolchain 'zigar.cmd'
$env:ZIG_CC_PATH = Join-Path $toolchain 'cc\ziglang\zig.exe'
$env:CARGO_ENCODED_RUSTFLAGS = "-Cdlltool=$toolchain\llvm-dlltool.cmd" + [char]31 + "-Clinker=rust-lld" + [char]31 + "-Clinker-flavor=ld.lld"
$env:CARGO_BUILD_JOBS = '4'
$env:TEMP = $temp
$env:TMP = $temp

$cargo = Join-Path $toolchain 'bin\cargo.exe'
$rustc = Join-Path $toolchain 'bin\rustc.exe'
$results = @()

function Invoke-Check($id, $file, $arguments, $cwd) {
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $stdout = Join-Path $logs "$id.stdout.log"
  $stderr = Join-Path $logs "$id.stderr.log"
  $argLine = ($arguments | ForEach-Object {
    if ($_ -match '\s') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
  }) -join ' '
  $process = Start-Process -FilePath $file -ArgumentList $argLine -WorkingDirectory $cwd -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  $sw.Stop()
  $out = if (Test-Path -LiteralPath $stdout) { [System.IO.File]::ReadAllText($stdout, [System.Text.Encoding]::UTF8) } else { '' }
  $err = if (Test-Path -LiteralPath $stderr) { [System.IO.File]::ReadAllText($stderr, [System.Text.Encoding]::UTF8) } else { '' }
  $combined = ($out + "`n" + $err).Trim()
  $tail = @($combined -split "`r?`n" | Select-Object -Last 20)
  $script:results += [ordered]@{
    id = $id
    command = @($file) + $arguments
    cwd = $cwd
    exitCode = $process.ExitCode
    durationMs = [int]$sw.ElapsedMilliseconds
    stdoutBytes = [System.Text.Encoding]::UTF8.GetByteCount($out)
    stderrBytes = [System.Text.Encoding]::UTF8.GetByteCount($err)
    tail = $tail
    stdoutLog = $stdout
    stderrLog = $stderr
  }
  Write-Host "$(if ($process.ExitCode -eq 0) { 'PASS' } else { 'FAIL' }) $id ($([int]$sw.ElapsedMilliseconds) ms)"
  return $process.ExitCode
}

$buildCode = Invoke-Check 'rust-build' $cargo @(
  'build', '--release', '--locked', '--manifest-path', 'native/Cargo.toml',
  '--bins', '--example', 'observe'
) $runner
$testCode = Invoke-Check 'rust-test' $cargo @(
  'test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml',
  '--no-fail-fast', '--', '--nocapture'
) $runner
$nativeL0 = Join-Path $target 'release\native-l0.exe'
$nativeCode = Invoke-Check 'rust-native-l0' $nativeL0 @($scopeFile) $runner

$testStdout = [System.IO.File]::ReadAllText((Join-Path $logs 'rust-test.stdout.log'), [System.Text.Encoding]::UTF8)
$testStderr = [System.IO.File]::ReadAllText((Join-Path $logs 'rust-test.stderr.log'), [System.Text.Encoding]::UTF8)
$summaryRegex = 'test result: (ok|FAILED)\. (\d+) passed; (\d+) failed; (\d+) ignored; (\d+) measured; (\d+) filtered out'
$summaryMatches = [regex]::Matches($testStdout, $summaryRegex)
$runningNames = @([regex]::Matches($testStderr, '(?m)^\s*Running\s+(\S+)') | ForEach-Object { $_.Groups[1].Value })
$docTestsSeen = $testStderr.Contains('Doc-tests r275_lab')
if ($docTestsSeen) { $runningNames += 'doc-tests:r275_lab' }

$suiteSummaries = @()
$passed = 0
$failed = 0
$ignored = 0
for ($i = 0; $i -lt $summaryMatches.Count; $i++) {
  $match = $summaryMatches[$i]
  $passed += [int]$match.Groups[2].Value
  $failed += [int]$match.Groups[3].Value
  $ignored += [int]$match.Groups[4].Value
  $suiteSummaries += [ordered]@{
    suite = if ($i -lt $runningNames.Count) { $runningNames[$i] } else { "summary-$i" }
    status = $match.Groups[1].Value
    passed = [int]$match.Groups[2].Value
    failed = [int]$match.Groups[3].Value
    ignored = [int]$match.Groups[4].Value
    filtered = [int]$match.Groups[6].Value
  }
}

$failedTests = @([regex]::Matches($testStdout, '(?m)^test (\S+) \.\.\. FAILED') | ForEach-Object { $_.Groups[1].Value })
$parityTests = @([regex]::Matches($testStdout, '(?m)^test contracts::(\w+)::\S+ \.\.\. (ok|FAILED)'))
$contracts = @(Import-Csv -Encoding UTF8 -LiteralPath $contractsFile)
$b7Results = @()
foreach ($row in $contracts) {
  $pattern = "^test $([regex]::Escape($row.TestId)) \.\.\. (ok|FAILED)$"
  $match = [regex]::Match($testStdout, $pattern, [System.Text.RegularExpressions.RegexOptions]::Multiline)
  $b7Results += [ordered]@{
    suite = $row.Suite
    name = $row.TestId
    seen = $match.Success
    result = if ($match.Success) { $match.Groups[1].Value } else { $null }
  }
}

$moduleNames = @('selection', 'lookup', 'blocklist', 'groups')
$moduleResults = @()
foreach ($module in $moduleNames) {
  $moduleRows = @($b7Results | Where-Object { $_.name -match "::${module}::" })
  $moduleResults += [ordered]@{
    module = $module
    total = $moduleRows.Count
    passed = @($moduleRows | Where-Object { $_.result -eq 'ok' }).Count
    failed = @($moduleRows | Where-Object { $_.result -ne 'ok' }).Count
  }
}

$namedTests = @(
  'contracts::arrivals::unread_artist_filter_does_not_select_the_matching_row_or_change_the_page',
  'contracts::sources::unknown_dimensions_are_admitted_and_height_equality_is_inclusive',
  'contracts::feed::recovery_cuts_off_earlier_failures_and_finished_tasks_do_not_reopen',
  'contracts::feed::repeated_failures_choose_the_newest_target_per_artist_and_cause',
  'contracts::reader::escape_in_page_editor_discards_draft_without_leaving_fullscreen'
)
$namedResults = @()
foreach ($name in $namedTests) {
  $pattern = "test $([regex]::Escape($name)) \.\.\. (ok|FAILED)"
  $match = [regex]::Match($testStdout, $pattern)
  $namedResults += [ordered]@{
    name = $name
    seen = $match.Success
    result = if ($match.Success) { $match.Groups[1].Value } else { $null }
  }
}

$nativeLines = @(
  [System.IO.File]::ReadAllLines((Join-Path $logs 'rust-native-l0.stdout.log'), [System.Text.Encoding]::UTF8) |
    Where-Object { $_.Trim() }
)
$nativeSummary = [ordered]@{
  exitCode = $nativeCode
  outputLines = $nativeLines.Count
  okLines = @($nativeLines | Where-Object { $_ -match ' OK$' }).Count
  scopeRows = $scopeRows.Count
}

$binaryRecords = @()
foreach ($binaryName in @('r275-lab.exe', 'native-l0.exe')) {
  $binary = Join-Path $target "release\$binaryName"
  if (Test-Path -LiteralPath $binary) {
    $item = Get-Item -LiteralPath $binary
    $binaryRecords += [ordered]@{
      name = $binaryName
      path = $binary
      bytes = $item.Length
      mtimeUtc = $item.LastWriteTimeUtc.ToString('o')
      sha256 = Get-Sha256 $binary
    }
  }
}

$postSyncByPath = @{}
foreach ($row in $candidateAfterSync) {
  $postSyncByPath[$row.path] = $row
}
$postRows = @()
foreach ($row in $candidateBefore) {
  $sourceSha = Get-Sha256 (Join-Path $workspace $row.path)
  $runnerSha = Get-Sha256 (Join-Path $runner $row.path)
  $postSync = $postSyncByPath[$row.path]
  $postRows += [ordered]@{
    path = $row.path
    sourceSha256 = $sourceSha
    runnerSha256 = $runnerSha
    sourceUnchanged = $sourceSha -eq $row.sourceSha256
    runnerUnchanged = $runnerSha -eq $postSync.runnerSha256
    equal = $sourceSha -eq $runnerSha
  }
}

$production = Get-ProductionState
$dbMetadata = Get-Metadata $dbFile
$dbSha = if (Test-Path -LiteralPath $dbFile) { Get-Sha256 $dbFile } else { $null }
$poststate = [ordered]@{
  timestampUtc = [DateTime]::UtcNow.ToString('o')
  sourceRoot = $workspace
  fixedWorkdir = $runner
  production = $production
  productionDbMetadata = $dbMetadata
  productionDbSha256 = $dbSha
  productionDbUnchanged = ($dbMetadata | ConvertTo-Json -Depth 5) -eq ($prestate.productionDbMetadata | ConvertTo-Json -Depth 5)
  productionDbSha256Unchanged = $dbSha -eq $prestate.productionDbSha256
  productionListenerUnchanged = ($production | ConvertTo-Json -Depth 6) -eq ($prestate.production | ConvertTo-Json -Depth 6)
  candidateCount = $postRows.Count
  sourceUnchangedCount = @($postRows | Where-Object { $_.sourceUnchanged }).Count
  runnerUnchangedCount = @($postRows | Where-Object { $_.runnerUnchanged }).Count
  equalCount = @($postRows | Where-Object { $_.equal }).Count
  mismatches = @($postRows | Where-Object { -not $_.sourceUnchanged -or -not $_.runnerUnchanged -or -not $_.equal })
  runnerNativeFileCount = $runnerFilesAfter.Count
}
Write-Json (Join-Path $evidence 'poststate.json') $poststate

$rustcVersion = (& $rustc --version) -join ' '
$cargoVersion = (& $cargo --version) -join ' '
$payload = [ordered]@{
  toolchain = [ordered]@{
    cargo = $cargo
    rustc = $rustc
    rustcVersion = $rustcVersion
    cargoVersion = $cargoVersion
    cargoHome = $env:CARGO_HOME
    targetDir = $target
    tempDir = $temp
    jobs = 4
    cc = $env:CC
  }
  commands = $results
  buildExitCode = $buildCode
  testExitCode = $testCode
  nativeL0ExitCode = $nativeCode
  testSummary = [ordered]@{
    suitesWithSummary = $summaryMatches.Count
    total = $passed + $failed + $ignored
    passed = $passed
    failed = $failed
    ignored = $ignored
    cargoRunningTargets = $runningNames.Count
    docTestsSeen = $docTestsSeen
    parity = [ordered]@{
      total = $parityTests.Count
      passed = @($parityTests | Where-Object { $_.Groups[2].Value -eq 'ok' }).Count
      failed = @($parityTests | Where-Object { $_.Groups[2].Value -eq 'FAILED' }).Count
    }
    b7Modules = $moduleResults
    b7Totals = [ordered]@{
      total = $b7Results.Count
      passed = @($b7Results | Where-Object { $_.result -eq 'ok' }).Count
      failed = @($b7Results | Where-Object { $_.result -ne 'ok' }).Count
    }
    b7Tests = $b7Results
    namedTests = $namedResults
    failedTests = $failedTests
    suites = $suiteSummaries
  }
  nativeL0Summary = $nativeSummary
  binaries = $binaryRecords
}
Write-Json (Join-Path $evidence 'rust-results.json') $payload

if ($buildCode -ne 0 -or $testCode -ne 0 -or $nativeCode -ne 0 -or
    $overLimit.Count -ne 0 -or $extras.Count -ne 0 -or $missing.Count -ne 0 -or
    -not $poststate.productionDbUnchanged -or
    -not $poststate.productionDbSha256Unchanged -or
    -not $poststate.productionListenerUnchanged -or
    $poststate.mismatches.Count -ne 0) {
  exit 1
}
exit 0
