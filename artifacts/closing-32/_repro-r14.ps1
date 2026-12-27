$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@"
const profile = (message) => '<main><h1>db-3</h1><p>' + message + '</p></main>';
const cases = [
  ['artistRequestsFromNewClients', profile('Artist profile. Temporarily unavailable for requests from new clients. Existing clients can still contact me.'), 'success'],
  ['artistRequestsFromNewClientsControl', profile('Artist profile. Temporarily unavailable for commissions from new clients. Existing clients can still contact me.'), 'success'],
  ['artistPortraitRequestsUppercase', profile('Artist profile. Temporarily unavailable for PORTRAIT requests.'), 'success'],
  ['artistPortraitRequestsLowercase', profile('Artist profile. Temporarily unavailable for portrait requests.'), 'success'],
  ['siteRequestsFromNetwork', profile('Temporarily unavailable for requests from this network. Please try again later.'), 'uncertain'],
  ['siteApiRequests', profile('Temporarily unavailable for API requests. Please try again later.'), 'uncertain'],
  ['siteApiRequestsForWork', profile('Temporarily unavailable for API requests for this work. Please try again later.'), 'uncertain'],
  ['siteApiRequestsForWorkExplicitSubject', profile('This site is temporarily unavailable for API requests for this work. Please try again later.'), 'uncertain'],
];
"@
$program=[regex]::Replace($section.Groups['program'].Value, '(?s)const cases = \[.*?\];', [System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
