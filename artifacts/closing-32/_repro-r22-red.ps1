# CLOSING-32 整改 r22：红态取证（临时把词尾常量还原为 r21 的 `\b(?!-)`，跑完立刻还原）。
# 用法：powershell -NoProfile -ExecutionPolicy Bypass -File artifacts/closing-32/_repro-r22-red.ps1
# 还原后核对 SHA-256，与起始一致才算取证成功（不把红态留在工作树）。
$ErrorActionPreference = 'Stop'
$p = 'src/server/account-health/page-notice.js'
$enc = New-Object System.Text.UTF8Encoding($false)
$orig = [System.IO.File]::ReadAllText((Resolve-Path $p))
$hash0 = (Get-FileHash $p -Algorithm SHA256).Hash
# 文件里是 JS 字面量，反斜杠成对出现：搜 `\\b(?!-\\w)`，换成 r21 的 `\\b(?!-)`。
$patched = $orig.Replace('\\b(?!-\\w)', '\\b(?!-)')
if ($patched -eq $orig) { throw '词尾常量未命中，红态无法构造' }
$env:HTTP_PROXY = ''
$env:HTTPS_PROXY = ''
$env:ALL_PROXY = ''
try {
  [System.IO.File]::WriteAllText((Resolve-Path $p), $patched, $enc)
  node --test --test-concurrency=1 `
    tests/unit/account-health/155-page-failure-notice.test.mjs `
    tests/unit/account-health/155-trusted-404-notice.test.mjs `
    tests/unit/account-health/155-pixiv-homepage-notice.test.mjs `
    *> artifacts/closing-32/rem-r22-red-unit.log
  "RED_UNIT_EXIT=$LASTEXITCODE"
  node --test --test-concurrency=1 tests/integration/b03/155-saved-homepage-maintenance.test.mjs `
    *> artifacts/closing-32/rem-r22-red-integration.log
  "RED_INTEGRATION_EXIT=$LASTEXITCODE"
} finally {
  [System.IO.File]::WriteAllText((Resolve-Path $p), $orig, $enc)
  "RESTORED=$((Get-FileHash $p -Algorithm SHA256).Hash -eq $hash0)"
}
