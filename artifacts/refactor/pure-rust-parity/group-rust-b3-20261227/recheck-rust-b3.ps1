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
$results = @()

function Invoke-Check($id, $arguments) {
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $stdout = Join-Path $logs "$id.stdout.log"
  $stderr = Join-Path $logs "$id.stderr.log"
  $argLine = ($arguments | ForEach-Object {
    if ($_ -match '\s') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
  }) -join ' '
  $process = Start-Process -FilePath $cargo -ArgumentList $argLine -WorkingDirectory $runner -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  $sw.Stop()
  $out = if (Test-Path -LiteralPath $stdout) { [System.IO.File]::ReadAllText($stdout, [System.Text.Encoding]::UTF8) } else { '' }
  $err = if (Test-Path -LiteralPath $stderr) { [System.IO.File]::ReadAllText($stderr, [System.Text.Encoding]::UTF8) } else { '' }
  $combined = ($out + "`n" + $err).Trim()
  $script:results += [ordered]@{
    id = $id
    command = @($cargo) + $arguments
    cwd = $runner
    exitCode = $process.ExitCode
    durationMs = [int]$sw.ElapsedMilliseconds
    tail = @($combined -split "`r?`n" | Select-Object -Last 20)
    stdoutLog = $stdout
    stderrLog = $stderr
  }
  Write-Host "$(if ($process.ExitCode -eq 0) { 'PASS' } else { 'FAIL' }) $id ($([int]$sw.ElapsedMilliseconds) ms)"
  return $process.ExitCode
}

$codes = @()
$codes += Invoke-Check 'rust-parity-serial' @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--test', 'parity', '--', '--test-threads=1', '--nocapture')
$codes += Invoke-Check 'rust-review-opening-single' @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--test', 'parity', 'contracts::reviews::opening_evidence_and_deferring_preserves_the_exact_issue_until_confirmation', '--', '--exact', '--nocapture')
$codes += Invoke-Check 'rust-review-rejecting-single' @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--test', 'parity', 'contracts::reviews::rejecting_one_conflict_does_not_decide_a_different_record', '--', '--exact', '--nocapture')
$codes += Invoke-Check 'rust-decisions-distinct-single' @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--test', 'parity', 'contracts::decisions::distinct_subjects_have_separate_evidence_and_expansion_state', '--', '--exact', '--nocapture')
$codes += Invoke-Check 'rust-feed-recovery-single' @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--test', 'parity', 'contracts::feed::recovery_cuts_off_earlier_failures_and_finished_tasks_do_not_reopen', '--', '--exact', '--nocapture')
$codes += Invoke-Check 'rust-feed-repeated-single' @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--test', 'parity', 'contracts::feed::repeated_failures_choose_the_newest_target_per_artist_and_cause', '--', '--exact', '--nocapture')
$codes += Invoke-Check 'rust-reader-escape-single' @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--test', 'parity', 'contracts::reader::escape_in_page_editor_discards_draft_without_leaving_fullscreen', '--', '--exact', '--nocapture')

$payload = [ordered]@{
  results = $results
  exitCodes = $codes
  allPassed = @($codes | Where-Object { $_ -ne 0 }).Count -eq 0
}
[System.IO.File]::WriteAllText(
  (Join-Path $evidence 'rust-recheck.json'),
  ($payload | ConvertTo-Json -Depth 10),
  (New-Object System.Text.UTF8Encoding($false))
)

if (-not $payload.allPassed) { exit 1 }
exit 0
