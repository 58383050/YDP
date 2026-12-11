import sys

path = sys.argv[1]
s = open(path, encoding='utf-8').read()
old = "  assert.equal(response.status, 200);\n  assert.deepEqual(await response.json(), { checked: 1, restored: 1 });"
assert old in s, 'anchor missing'
new = (
    "  console.log('DEBUG status', response.status);\n"
    "  console.log('DEBUG observed', fs.readFileSync(observe, 'utf8'));\n"
    "  console.log('DEBUG body', await response.clone().text());\n"
    + old
)
open(path, 'w', encoding='utf-8', newline='\n').write(s.replace(old, new))
print('patched')
