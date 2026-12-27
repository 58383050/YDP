$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { exit 2 }
$caseBlock=@'
const cases = [
  ['apiRequestsNotice', '<main><h1>db-3</h1><p>Temporarily unavailable for API requests. Please try again later.</p></main>', 'uncertain'],
  ['apiRequestsNoticeControl', '<main><h1>db-3</h1><p>This site is temporarily unavailable for API requests. Please try again later.</p></main>', 'uncertain'],
  ['illustrationCommissions', '<main><h1>db-3</h1><p>Temporarily unavailable for custom illustration commissions.</p></main>', 'success'],
  ['illustrationCommissionsControl', '<main><h1>db-3</h1><p>Temporarily unavailable for custom commissions.</p></main>', 'success'],
  ['namedTab', '<main><h1>db-3</h1><p>Access&Tab;denied</p></main>', 'uncertain'],
  ['numericTabControl', '<main><h1>db-3</h1><p>Access&#9;denied</p></main>', 'uncertain'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{ param($match) $caseBlock })
$program | node --input-type=module -
exit $LASTEXITCODE
