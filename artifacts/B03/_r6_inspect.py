# -*- coding: utf-8 -*-
import json, io, sys

FILL = 'artifacts/B03/fill.json'
CSV  = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'

d = json.load(open(FILL, encoding='utf-8'))
rows = d['rows']

def dump_row(seq):
    r = rows[str(seq)]
    print('=' * 100)
    print('SEQ', seq)
    for k in ('id', 'loc', 'plan', 'ev', 'status'):
        print('--- %s ---' % k.upper())
        print(r[k])

out = io.StringIO()
_old = sys.stdout
sys.stdout = out
for s in (145, 150, 153, 575):
    dump_row(s)
print('=' * 100)
print('LAST 4 NOTES:')
for i in range(len(d['notes']) - 4, len(d['notes'])):
    print('notes[%d] = %s' % (i, d['notes'][i]))
sys.stdout = _old
open('artifacts/B03/_r6_inspect_fill.out', 'w', encoding='utf-8').write(out.getvalue())
print('wrote _r6_inspect_fill.out', len(out.getvalue()), 'chars')

# CSV: dump raw bytes info + specific rows + a sample unticked row
raw = open(CSV, 'rb').read()
print('CSV bytes:', len(raw), 'BOM:', raw[:3] == b'\xef\xbb\xbf', 'CRLF:', raw.count(b'\r\n'), 'bare LF:', raw.count(b'\n') - raw.count(b'\r\n'), 'quotes:', raw.count(b'"'))
text = raw.decode('utf-8-sig')
lines = text.split('\r\n')
if lines and lines[-1] == '':
    lines = lines[:-1]
print('CSV lines (excl trailing empty):', len(lines))
# header
hdr = lines[0].split(',')
print('header cols:', len(hdr), hdr)
# status index
print('status col index:', hdr.index('状态'))

def show(ln):  # 1-based incl header
    parts = lines[ln - 1].split(',')
    print('ROW %d (%d cols): id=%r status=%r' % (ln, len(parts), parts[0], parts[9] if len(parts) > 9 else '?'))
    for j, p in enumerate(parts):
        print('    c[%d]=%r' % (j, p))

out2 = io.StringIO()
sys.stdout = out2
for ln in (146, 151, 154):
    show(ln)
# find first unticked G-CAND row for convention
print('=' * 100)
print('SAMPLE UNTICKED G-CAND ROWS:')
cnt = 0
for i, L in enumerate(lines[1:], start=2):
    p = L.split(',')
    if p[0].startswith('G-CAND-') and len(p) > 9 and p[9].strip() == '':
        show(i)
        cnt += 1
        if cnt >= 4:
            break
print('unticked-sample count printed:', cnt)
# also show a ticked G-CAND row for contrast
print('=' * 100)
print('SAMPLE TICKED G-CAND ROW:')
for i, L in enumerate(lines[1:], start=2):
    p = L.split(',')
    if p[0].startswith('G-CAND-') and len(p) > 9 and p[9].strip() != '':
        show(i)
        break
sys.stdout = _old
open('artifacts/B03/_r6_inspect_csv.out', 'w', encoding='utf-8').write(out2.getvalue())
print('wrote _r6_inspect_csv.out', len(out2.getvalue()), 'chars')
