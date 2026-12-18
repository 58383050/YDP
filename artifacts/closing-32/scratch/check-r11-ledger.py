# CLOSING-32 整改 r11：三载体一致性核对（fill.json / 验收矩阵 CSV / rule-table.md）。
# 只读；对 seq 148、156、158 的 loc/plan/ev/status 逐字比对。
import csv
import io
import json
import os
import re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
CSV = os.path.join(ROOT, 'artifacts', 'acceptance', 'G_需求到新实现_验收矩阵.csv')
RT = os.path.join(ROOT, 'artifacts', 'B03', 'rule-table.md')
SEQS = ('148', '156', '158')

fill = json.load(io.open(FILL, encoding='utf-8'))['rows']

with io.open(CSV, encoding='utf-8-sig', newline='') as f:
    csv_rows = {r[0]: r for r in csv.reader(f) if r}

text = io.open(RT, encoding='utf-8').read()
md = {}
for line in text.split('\n'):
    if not line.startswith('|'):
        continue
    cells = [c.strip() for c in re.split(r'(?<!\\)\|', line)[1:-1]]
    if len(cells) != 10 or not cells[2].startswith('G-CAND-'):
        continue
    md[cells[2]] = cells[6:10]

bad = 0
for seq in SEQS:
    row = fill[seq]
    rid = row['id']
    want = [row['loc'], row['plan'], row['ev'], row['status']]
    csv_cell = csv_rows.get(rid)
    got_csv = [csv_cell[6], csv_cell[7], csv_cell[8], csv_cell[9]] if csv_cell else None
    got_md = md.get(rid)
    for name, got in (('csv', got_csv), ('rule-table', got_md)):
        if got is None:
            print(f'FAIL seq={seq} {rid} {name} 未命中')
            bad += 1
            continue
        norm = [g.replace('\\|', '|') for g in got]
        for field, a, b in zip(('loc', 'plan', 'ev', 'status'), want, norm):
            if a != b:
                bad += 1
                print(f'FAIL seq={seq} {rid} {name}.{field} 不一致\n  fill={a[:120]!r}\n  {name}={b[:120]!r}')
    print(f'{"PASS" if bad == 0 else "...."} seq={seq} {rid} 四列与 csv/rule-table 比对完成')

print(f'{"PASS" if bad == 0 else "FAIL"} THREE-CARRIER seq={len(SEQS)} bad={bad}')
raise SystemExit(0 if bad == 0 else 1)
