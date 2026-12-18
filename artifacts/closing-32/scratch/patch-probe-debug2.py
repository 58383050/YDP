path = 'src/server/account-health/probe-runner.js'
s = open(path, encoding='utf-8').read()
old = "        const { verdict } = await classifyObservation(obs, {"
assert old in s
s = s.replace(old, "        const classified = await classifyObservation(obs, {", 1)
old2 = """          homepageUrl: url,
        });"""
assert old2 in s
s = s.replace(old2, """          homepageUrl: url,
        });
        const { verdict } = classified;
        console.log('PROBE CLASS', JSON.stringify(classified));""", 1)
open(path, 'w', encoding='utf-8', newline='\n').write(s)
print('patched')
