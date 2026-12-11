$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@'
const profile = (message) => '<main><h1>db-3</h1><p>' + message + '</p></main>';
const cases = [
  ['artistCoordinateAdjectives', profile('Artist profile. Temporarily unavailable for detailed, full color portrait commissions. Existing clients can still contact me.'), 'success'],
  ['artistAdjectivesWithoutCommaControl', profile('Artist profile. Temporarily unavailable for detailed full color portrait commissions. Existing clients can still contact me.'), 'success'],
  ['siteCoordinatedApiRequests', profile('Temporarily unavailable for API and browser requests. Please try again later.'), 'uncertain'],
  ['siteApiRequestsControl', profile('Temporarily unavailable for API requests. Please try again later.'), 'uncertain'],
  ['siteMaintenanceCommaControl', profile('Temporarily unavailable for maintenance, work will be completed shortly. Please try again later.'), 'uncertain'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
