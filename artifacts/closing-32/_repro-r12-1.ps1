$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { exit 2 }
$caseBlock=@'
const cases = [
  ['networkRequestNotice', '<main><h1>db-3</h1><p>Temporarily unavailable for requests from this network. Please try again later.</p></main>', 'uncertain'],
  ['networkRequestNoticeControl', '<main><h1>db-3</h1><p>This page is temporarily unavailable for requests from this network. Please try again later.</p></main>', 'uncertain'],
  ['customCommissions', '<main><h1>db-3</h1><p>Temporarily unavailable for custom commissions.</p></main>', 'success'],
  ['customCommissionsControl', '<main><h1>db-3</h1><p>Temporarily unavailable for commissions.</p></main>', 'success'],
  ['legacySpace', '<main><h1>db-3</h1><p>Access&nbsp denied</p></main>', 'uncertain'],
  ['legacySpaceControl', '<main><h1>db-3</h1><p>Access&nbsp; denied</p></main>', 'uncertain'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{ param($match) $caseBlock })
$program | node --input-type=module -
exit $LASTEXITCODE
