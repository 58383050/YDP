import json
import os
import re
import sys

FILL = 'artifacts/B03/fill.json'
SEQS = [3, 10, 26, 45, 66, 74] + list(range(119, 124)) + [126, 127, 129, 143] + \
    list(range(185, 197)) + list(range(465, 472)) + [480, 500, 501] + \
    list(range(505, 514)) + list(range(1004, 1009))

FULL = re.compile(r'((?:src|tests|ledger|artifacts|sources)/[A-Za-z0-9_./\-]+\.(?:vue|js|json|sql|md)):(\d+)(?:-(\d+))?')
SHORT = re.compile(r'(?<![/\w])([A-Za-z0-9_\-]+\.(?:vue|js|json|sql)):(\d+)(?:-(\d+))?')

# basename -> paths
index = {}
for base in ('src', 'tests', 'ledger'):
    for dp, dn, fn in os.walk(base):
        dn[:] = [d for d in dn if d not in ('node_modules', '.git', 'dist')]
        for f in fn:
            index.setdefault(f, []).append(os.path.join(dp, f).replace(os.sep, '/'))

rows = json.load(open(FILL, encoding='utf-8'))['rows']
bad = []
quotes = {}
count = 0
for s in SEQS:
    r = rows[str(s)]
    for field in ('loc', 'ev'):
        text = r[field]
        consumed = []
        for m in FULL.finditer(text):
            count += 1
            path, a, b = m.group(1), int(m.group(2)), m.group(3)
            consumed.append((m.start(), m.end()))
            if not os.path.exists(path):
                bad.append((s, field, path, a, 'MISSING'))
                continue
            lines = open(path, encoding='utf-8').read().split('\n')
            hi = int(b) if b else a
            if hi > len(lines):
                bad.append((s, field, path, a, 'RANGE n=%d' % len(lines)))
                continue
            quotes.setdefault((path, a), lines[a - 1].strip()[:150])
        for m in SHORT.finditer(text):
            if any(st <= m.start() < en for st, en in consumed):
                continue
            count += 1
            name, a, b = m.group(1), int(m.group(2)), m.group(3)
            cands = index.get(name, [])
            if len(cands) != 1:
                bad.append((s, field, name, a, 'AMBIGUOUS/MISSING %d' % len(cands)))
                continue
            path = cands[0]
            lines = open(path, encoding='utf-8').read().split('\n')
            hi = int(b) if b else a
            if hi > len(lines):
                bad.append((s, field, path, a, 'RANGE n=%d' % len(lines)))
                continue
            quotes.setdefault((path, a), lines[a - 1].strip()[:150])

print('anchor refs=%d unique=%d bad=%d' % (count, len(quotes), len(bad)))
for x in bad:
    print('BAD', x)
if '-q' in sys.argv:
    sys.exit(0)
for (path, a), t in sorted(quotes.items()):
    print('%s:%d | %s' % (path, a, t))
