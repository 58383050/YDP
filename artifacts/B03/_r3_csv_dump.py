# -*- coding: utf-8 -*-
CSVP = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
OUT = open('artifacts/B03/_r3_csv_dump.out', 'w', encoding='utf-8')
lines = open(CSVP, encoding='utf-8', newline='').read().splitlines(keepends=True)
for n in (159, 167):
    body = lines[n - 1].rstrip('\r\n')
    parts = body.split(',')
    OUT.write(f'LINE {n}  ncols={len(parts)}\n')
    for i, v in enumerate(parts):
        OUT.write(f'  [{i}] {v}\n')
OUT.write(f'total lines {len(lines)}\n')
OUT.close()
