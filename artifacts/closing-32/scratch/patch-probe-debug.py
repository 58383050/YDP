path = 'src/server/account-health/probe-runner.js'
s = open(path, encoding='utf-8').read()
old = "        const url = acc.homepageUrl ?? probeTarget(acc, baseUrl, homepageOf);"
assert old in s
s = s.replace(old, old + "\n        console.log('PROBE DEBUG', JSON.stringify({ id: acc.accountId, url, platform: acc.platform, uid: acc.accountUid, baseUrl }));", 1)
old2 = "        if (verdict === 'success' && ctx.batch) {"
assert old2 in s
s = s.replace(old2, "        console.log('PROBE VERDICT', JSON.stringify({ verdict, status: obs.status, errorKind: obs.errorKind, reason: obs.headers }));\n" + old2, 1)
open(path, 'w', encoding='utf-8', newline='\n').write(s)
print('patched')
