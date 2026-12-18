$rr22=Get-Content -Raw -Encoding UTF8 'artifacts/closing-32/review-r20.md'
$section=[regex]::Match($rr22, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@'
const savedPage = (content, uid = 'db-3') => '<html><head><title>' + uid + ' - Danbooru</title>'
  + '</head><body><h1>' + uid + '</h1>' + content + '</body></html>';
const pixivPage = (content) => '<title>18026 - pixiv</title><meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>' + content;
const compactLink = '<p>Unavailable-<a href="#retry">Retry</a></p>';
const spacedLink = '<p>Unavailable- <a href="#retry">Retry</a></p>';
const cases = [
  { name: 'savedCompactRetryLink', body: savedPage(compactLink), expected: 'uncertain' },
  { name: 'savedSpacedRetryLinkControl', body: savedPage(spacedLink), expected: 'uncertain' },
  { name: 'savedCompactPageNotice', body: savedPage('<p>This page is unavailable-please try again later.</p>'), expected: 'uncertain' },
  { name: 'savedSpacedPageNoticeControl', body: savedPage('<p>This page is unavailable- please try again later.</p>'), expected: 'uncertain' },
  { name: 'saved404CompactRetryLink', body: savedPage(compactLink), status: 404, expected: 'uncertain' },
  { name: 'saved404SpacedRetryLinkControl', body: savedPage(spacedLink), status: 404, expected: 'uncertain' },
  { name: 'pixivCompactRetryLink', pixiv: true, body: pixivPage(compactLink), expected: 'uncertain' },
  { name: 'pixivSpacedRetryLinkControl', pixiv: true, body: pixivPage(spacedLink), expected: 'uncertain' },
  { name: 'savedHyphenatedUsernameControl', uid: 'unavailable-alice', body: savedPage('<p>Gallery and profile.</p>', 'unavailable-alice'), expected: 'success' },
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
