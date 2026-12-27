import io
import re

FENCE = '`' * 3
md = io.open('artifacts/closing-32/review-r23.md', encoding='utf-8').read()
m = re.search(FENCE + r'powershell\r?\n([\s\S]*?)\r?\n' + FENCE, md)
body = m.group(1)
io.open('artifacts/closing-32/_repro-r23-extracted.ps1', 'w', encoding='utf-8', newline='\n').write(body + '\n')
print('extracted chars', len(body))

a = io.open('artifacts/closing-32/_repro-r23.ps1', encoding='utf-8').read()
b = io.open('artifacts/closing-32/_repro-r23-extracted.ps1', encoding='utf-8').read()
norm = lambda s: s.replace('\r\n', '\n')
print('IDENTICAL' if norm(a) == norm(b) else 'DIFF')
if norm(a) != norm(b):
    import difflib
    for line in difflib.unified_diff(norm(a).split('\n'), norm(b).split('\n'), 'mine', 'review', lineterm=''):
        print(line)
