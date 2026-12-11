import sys

path = sys.argv[1]
mode = sys.argv[2]
s = open(path, encoding='utf-8').read()
if mode == 'strip-guard':
    old = "      if (!Number.isInteger(noteVersion) || typeof taskText !== 'string') throw conflict('note_unverifiable');\n"
    assert old in s, 'guard not found'
    s = s.replace(old, '')
elif mode == 'restore-guard':
    anchor = "      const { taskText, noteVersion } = decision.payload;\n"
    assert anchor in s
    s = s.replace(
        anchor,
        anchor + "      if (!Number.isInteger(noteVersion) || typeof taskText !== 'string') throw conflict('note_unverifiable');\n",
    )
open(path, 'w', encoding='utf-8', newline='\n').write(s)
print('patched', mode)
