$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$evidence = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-rust-b3-20261227'
$logs = Join-Path $evidence 'logs'
$toolchain = Join-Path $workspace 'tmp\step22-astra'
$target = Join-Path $runner 'tmp\pure-rust-parity-target'
$temp = Join-Path $runner 'tmp\pure-rust-parity-temp'

New-Item -ItemType Directory -Force -Path $logs, $target, $temp | Out-Null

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

$buildCode = Invoke-Check 'rust-build' $cargo @('build', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--bins', '--example', 'observe') $runner
$testCode = Invoke-Check 'rust-test' $cargo @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--no-fail-fast', '--', '--nocapture') $runner

$nativeL0 = Join-Path $target 'release\native-l0.exe'
$scope = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\scope-b3.txt'
$nativeCode = Invoke-Check 'rust-native-l0' $nativeL0 @($scope) $runner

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

$namedTests = @(
  'contracts::reviews::opening_evidence_and_deferring_preserves_the_exact_issue_until_confirmation',
  'contracts::reviews::rejecting_one_conflict_does_not_decide_a_different_record',
  'contracts::decisions::distinct_subjects_have_separate_evidence_and_expansion_state'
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

$testSummary = [ordered]@{
  suitesWithSummary = $summaryMatches.Count
  total = $passed + $failed + $ignored
  passed = $passed
  failed = $failed
  ignored = $ignored
  cargoRunningTargets = $runningNames.Count
  docTestsSeen = $docTestsSeen
  namedTests = $namedResults
  suites = $suiteSummaries
}

$nativeLines = @([System.IO.File]::ReadAllLines((Join-Path $logs 'rust-native-l0.stdout.log'), [System.Text.Encoding]::UTF8) | Where-Object { $_.Trim() })
$nativeSummary = [ordered]@{
  exitCode = $nativeCode
  outputLines = $nativeLines.Count
  okLines = @($nativeLines | Where-Object { $_ -match ' OK$' }).Count
  scopeRows = 129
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
      sha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $binary).Hash
    }
  }
}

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
  testSummary = $testSummary
  nativeL0Summary = $nativeSummary
  binaries = $binaryRecords
}
[System.IO.File]::WriteAllText(
  (Join-Path $evidence 'rust-results.json'),
  ($payload | ConvertTo-Json -Depth 10),
  (New-Object System.Text.UTF8Encoding($false))
)

if ($buildCode -ne 0 -or $testCode -ne 0 -or $nativeCode -ne 0) { exit 1 }
exit 0
