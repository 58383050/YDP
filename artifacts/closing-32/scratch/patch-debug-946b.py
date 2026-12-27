import sys

path = sys.argv[1]
s = open(path, encoding='utf-8').read()
old_return = "  return `http://127.0.0.1:${port}`;"
assert old_return in s, 'return anchor missing'
s = s.replace(old_return, "  globalThis.__lastLog = () => log;\n" + old_return, 1)
old_dbg = "  console.log('DEBUG body', await response.clone().text());"
assert old_dbg in s, 'debug anchor missing'
s = s.replace(old_dbg, old_dbg + "\n  console.log('CHILD LOG', globalThis.__lastLog());", 1)
open(path, 'w', encoding='utf-8', newline='\n').write(s)
print('patched')
