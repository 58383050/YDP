$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r20.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@'
const cases = [
  { name: 'savedHeadNoscript', body: '<!doctype html><html><head><title>db-3 - Danbooru</title><noscript>Unavailable. Please enable JavaScript.</noscript></head><body><main><h1>db-3</h1><p>Gallery and profile.</p></main></body></html>', expected: 'success' },
  { name: 'savedHeadWithoutNoscriptControl', body: '<!doctype html><html><head><title>db-3 - Danbooru</title></head><body><main><h1>db-3</h1><p>Gallery and profile.</p></main></body></html>', expected: 'success' },
  { name: 'savedHeadNoticeMovedToBodyControl', body: '<!doctype html><html><head><title>db-3 - Danbooru</title></head><body><main><h1>db-3</h1><p>Unavailable. Please enable JavaScript.</p></main></body></html>', expected: 'uncertain' },
  { name: 'savedHyphenatedUsername', uid: 'unavailable-alice', body: '<html><title>unavailable-alice - Danbooru</title><body><h1>unavailable-alice</h1><p>Gallery and profile.</p></body></html>', expected: 'success' },
  { name: 'savedUnderscoredUsernameControl', uid: 'unavailable_alice', body: '<html><title>unavailable_alice - Danbooru</title><body><h1>unavailable_alice</h1><p>Gallery and profile.</p></body></html>', expected: 'success' },
  { name: 'savedCompactNoticeControl', body: '<html><title>db-3 - Danbooru</title><body><h1>db-3</h1><p>Unavailable.<a href="#retry">Retry</a></p></body></html>', expected: 'uncertain' },
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
