$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$sourcePath = Join-Path $PSScriptRoot '..\group-l3-20261227\run-rust.ps1'
$script = [System.IO.File]::ReadAllText($sourcePath, [System.Text.Encoding]::UTF8)
$script = $script.Replace(
  'group-l3-20261227',
  'group-l3-recheck-20261227'
).Replace(
  'artifacts\refactor\pure-rust-parity\scope.txt',
  'artifacts\refactor\pure-rust-parity\astra-fix-20261227\scope.txt'
)
Invoke-Expression $script
