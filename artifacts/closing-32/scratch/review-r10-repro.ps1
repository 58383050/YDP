# review-r10.md §F-12 独立复跑脚本原样执行（只把输出落盘）。
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { exit 2 }
$caseBlock=@'
const cases = [
  ['standaloneMaintenance', '<main><h1>db-3</h1>\n<p>Temporarily unavailable. Please try again later.</p></main>', 'uncertain'],
  ['explicitPageErrorControl', '<main><h1>db-3</h1>\n<p>This page is temporarily unavailable. Please try again later.</p></main>', 'uncertain'],
  ['renderedAccessDenied', '<main><h1>db-3</h1><p>Access&nbsp;denied</p></main>', 'uncertain'],
  ['literalAccessDeniedControl', '<main><h1>db-3</h1><p>Access denied</p></main>', 'uncertain'],
  ['commissionPageStatus', '<main><article><header><h1>db-3</h1></header><p>My commission page is temporarily unavailable while I update prices.</p></article></main>', 'success'],
  ['commissionPageControl', '<main><article><header><h1>db-3</h1></header><p>My commission page is available while I update prices.</p></article></main>', 'success'],
  ['hiddenBreakInIdentity', '<main><h1><span>db-</span><br hidden><span>3</span></h1><p>Artist profile.</p></main>', 'success'],
  ['inlineIdentityControl', '<main><h1><span>db-</span><span>3</span></h1><p>Artist profile.</p></main>', 'success'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{ param($match) $caseBlock })
$program | node --input-type=module -
exit $LASTEXITCODE
