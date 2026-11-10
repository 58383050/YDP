# -*- coding: utf-8 -*-
import json, os
OUT = open('artifacts/B03/_r4_probe.out', 'w', encoding='utf-8')
def p(*a):
    print(*a, file=OUT)

d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
rows = {str(k): v for k, v in d['rows'].items()}
notes = d['notes']
p('rows:', len(rows), 'notes:', len(notes))
impl = [k for k, v in rows.items() if v['status'] == '已实现']
unimpl = [k for k, v in rows.items() if v['status'] == '未实现']
p('impl:', len(impl), 'unimpl:', len(unimpl))

for s in ('555', '560', '579'):
    r = rows[s]
    p('')
    p('=== seq ' + s + ' ===')
    p('id   : ' + r['id'])
    p('loc  : ' + r['loc'])
    p('status: ' + r['status'])
    p('plan : ' + r['plan'])
    p('ev   : ' + r['ev'])

p('')
p('=== notes[0] ===')
p(notes[0])
p('=== notes[19] ===')
p(notes[19])
p('=== notes[20] ===')
p(notes[20])

# CSV: find the lines whose 规则ID matches a G-CAND id of any of the 3 target seqs
CSV = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
text = open(CSV, 'rb').read().decode('utf-8-sig')
lines = text.split('\r\n')
if lines and lines[-1] == '':
    lines.pop()
p('')
p('CSV lines:', len(lines))
p('CSV header:', lines[0])
# Build a map of the 3 target seqs' ids and also any seq whose id starts with GM-
tgt_ids = {rows[s]['id']: s for s in ('555', '560', '579')}
p('target ids:', str(tgt_ids))
for i, ln in enumerate(lines):
    f = ln.split(',')
    if f[0] in tgt_ids:
        p('CSV line ' + str(i + 1) + ' MATCH id=' + f[0] + ' (seq ' + tgt_ids[f[0]] + ')')
        p('  [6]=' + f[6])
        p('  [8]=' + f[8])
        p('  [9]=' + f[9])
# how many CSV rows have GM- ids at all
gm_rows = [ln.split(',')[0] for ln in lines[1:] if ln.split(',')[0].startswith('GM-')]
p('CSV rows with GM- id:', len(gm_rows))
# any seq with id starting GM- that is 已实现?
gm_impl = [(k, v['id']) for k, v in rows.items() if v['id'].startswith('GM-') and v['status'] == '已实现']
p('fill.json 已实现 rows with GM- id:', len(gm_impl), str(gm_impl))
gm_unimpl = [(k, v['id']) for k, v in rows.items() if v['id'].startswith('GM-') and v['status'] == '未实现']
p('fill.json 未实现 rows with GM- id:', len(gm_unimpl), str(gm_unimpl))
OUT.close()
