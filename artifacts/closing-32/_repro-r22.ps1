$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r20.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@'
const html = (content, uid = 'db-3') => '<html><head><title>' + uid + ' - Danbooru</title>'
  + '</head><body><h1>' + uid + '</h1>' + content + '</body></html>';
const cases = [
  { name: 'savedUnavailableDashNotice', body: html('<p>Unavailable- please try again later.</p>'), expected: 'uncertain' },
  { name: 'savedUnavailableSpacedDashControl', body: html('<p>Unavailable - please try again later.</p>'), expected: 'uncertain' },
  { name: 'savedPageUnavailableDashNotice', body: html('<p>This page is unavailable- please try again later.</p>'), expected: 'uncertain' },
  { name: 'savedPageUnavailableSpacedDashControl', body: html('<p>This page is unavailable - please try again later.</p>'), expected: 'uncertain' },
  { name: 'saved404UnavailableDashNotice', status: 404, body: html('<p>Unavailable- please try again later.</p>'), expected: 'uncertain' },
  { name: 'saved404UnavailableSpacedDashControl', status: 404, body: html('<p>Unavailable - please try again later.</p>'), expected: 'uncertain' },
  { name: 'pixivUnavailableDashNotice', pixiv: true, body: '<title>18026 - pixiv</title><meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'><p>Unavailable- please try again later.</p>', expected: 'uncertain' },
  { name: 'pixivUnavailableSpacedDashControl', pixiv: true, body: '<title>18026 - pixiv</title><meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'><p>Unavailable - please try again later.</p>', expected: 'uncertain' },
  { name: 'savedHyphenatedUsernameControl', uid: 'unavailable-alice', body: html('<p>Gallery and profile.</p>', 'unavailable-alice'), expected: 'success' },
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
