# -*- coding: utf-8 -*-
import io, sys, json, collections

CSV  = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
FILL = 'artifacts/B03/fill.json'

raw = open(CSV, 'rb').read()
text = raw.decode('utf-8-sig')
lines = text.split('\r\n')
if lines and lines[-1] == '':
    lines = lines[:-1]

d = json.load(open(FILL, encoding='utf-8'))
rows = d['rows']
# id -> seq
id2seq = {}
for k, v in rows.items():
    id2seq[v['id']] = k

out = io.StringIO()
P = lambda *a: print(*a, file=out)

P('TOTAL LINES (incl header):', len(lines))
hdr = lines[0].split(',')
P('HEADER:', hdr)

# status distribution
dist = collections.Counter()
ticked_lines = []
for i, L in enumerate(lines[1:], start=2):
    p = L.split(',')
    dist[p[9]] += 1
    if p[9] == '已实现/已验收':
        ticked_lines.append((i, p[0], p[1]))
P('\n=== c[9] STATUS DISTRIBUTION ===')
for k, v in dist.most_common():
    P(repr(k), v)
P('\n=== TICKED ROWS (c[9]=已实现/已验收):', len(ticked_lines), '===')
for i, rid, mod in ticked_lines:
    P('  line %d %s %s fillseq=%s fillstatus=%s' % (i, rid, mod, id2seq.get(rid, '-'), rows.get(id2seq.get(rid, ''), {}).get('status', '-')))

# ticked grouping by prefix
pref = collections.Counter()
for i, rid, mod in ticked_lines:
    pref[rid.split('-')[0] + ('-' + rid.split('-')[1] if '-' in rid and rid[:2] == 'GM' else '')] += 1
P('\n=== TICKED BY ID PREFIX (rough) ===')
for k, v in pref.most_common():
    P('  ', k, v)

# neighborhood 138-160 with c6,c8,c9
P('\n=== NEIGHBORHOOD lines 138-162 (c0,c1,c6,c8,c9) ===')
for ln in range(138, 163):
    if ln > len(lines):
        break
    p = lines[ln - 1].split(',')
    P('L%d %s | %s | c6=%r | c8=%r | c9=%r' % (ln, p[0], p[1], p[6], p[8], p[9]))

# unticked M02 sample rows (full 10 cols)
P('\n=== UNTICKED M02 SAMPLE ROWS (full) ===')
cnt = 0
for ln in range(2, len(lines) + 1):
    p = lines[ln - 1].split(',')
    if p[1] == 'M02' and p[9] == '未设计/未实现/未验收':
        P('L%d:' % ln)
        for j, x in enumerate(p):
            P('    c[%d]=%r' % (j, x))
        cnt += 1
        if cnt >= 3:
            break
P('unticked M02 count printed:', cnt)

# unticked rows that still carry a real src/ path in c6 (partial-evidence style)
P('\n=== UNTICKED ROWS WITH c6 containing "src/" ===')
cnt = 0
for ln in range(2, len(lines) + 1):
    p = lines[ln - 1].split(',')
    if p[9] != '已实现/已验收' and 'src/' in p[6]:
        P('  L%d %s c6=%r c8=%r c9=%r' % (ln, p[0], p[6], p[8], p[9]))
        cnt += 1
P('count:', cnt)

sys.stdout.write('')
open('artifacts/B03/_r6_csvscan.out', 'w', encoding='utf-8').write(out.getvalue())
print('wrote _r6_csvscan.out', len(out.getvalue()), 'chars')
