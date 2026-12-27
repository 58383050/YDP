$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$sourcePath = Join-Path $PSScriptRoot '..\group-l3-recheck-20261227\run-rust-serial.ps1'
$script = [System.IO.File]::ReadAllText($sourcePath, [System.Text.Encoding]::UTF8)
$script = $script.Replace(
  'group-l3-recheck-20261227',
  'group-l3-b1-20261227'
).Replace(
  'combined',
  'parity'
)
Invoke-Expression $script
