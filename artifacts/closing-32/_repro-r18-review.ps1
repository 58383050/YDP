# 原样复现 review-r18.md「可运行复现」段：只替换 r9 夹具的样本。
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@'
const profile = (message) => '<main><h1>db-3</h1><p>' + message + '</p></main>';
const cases = [
  ['siteMaintenanceQueuedRequests', profile('Temporarily unavailable for maintenance, work will resume after we process queued requests. Please try again later.'), 'uncertain'],
  ['siteMaintenanceQueueControl', profile('Temporarily unavailable for maintenance, work will resume after we clear the queue. Please try again later.'), 'uncertain'],
  ['siteCoordinatedApiMobileBrowser', profile('Temporarily unavailable for API, mobile, and browser requests. Please try again later.'), 'uncertain'],
  ['siteCoordinatedApiBrowserControl', profile('Temporarily unavailable for API and browser requests. Please try again later.'), 'uncertain'],
  ['artistDiscordServerIconDesignControl', profile('Artist profile. Temporarily unavailable for Discord server icon design requests. Existing clients can still contact me.'), 'uncertain'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
