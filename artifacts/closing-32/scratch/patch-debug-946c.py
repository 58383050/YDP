path = 'tests/unit/b12/_debug-946.test.mjs'
s = open(path, encoding='utf-8').read()
needle = "  console.log('DEBUG body', await response.clone().text());"
i = s.rfind(needle)
assert i >= 0
j = i + len(needle)
s = s[:j] + "\n  console.log('CHILD LOG', globalThis.__lastLog());" + s[j:]
open(path, 'w', encoding='utf-8', newline='\n').write(s)
print('patched last')
