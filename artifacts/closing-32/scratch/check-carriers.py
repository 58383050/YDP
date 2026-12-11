# 三载体逐字段核对：fill.json / rows-update-r14.json / 验收矩阵 CSV / rule-table.md。
import csv
import io
import json

ROOT = '.'
with io.open('artifacts/B03/fill.json', encoding='utf-8') as f:
    fill = json.load(f)['rows']
with io.open('artifacts/closing-32/rows-update-r14.json', encoding='utf-8') as f:
    upd = json.load(f)

csv_rows = {}
with io.open('artifacts/acceptance/G_需求到新实现_验收矩阵.csv', encoding='utf-8-sig', newline='') as f:
    for row in csv.reader(f):
        if row:
            csv_rows[row[0]] = row

table = io.open('artifacts/B03/rule-table.md', encoding='utf-8').read()

ok = 0
for seq, u in upd.items():
    f = fill[seq]
    c = csv_rows[u['id']]
    checks = {
        'fill.loc': f['loc'] == u['loc'],
        'fill.plan': f['plan'] == u['plan'],
        'fill.ev': f['ev'] == u['ev'],
        'fill.status': f['status'] == u['status'],
        'csv.loc': c[6] == u['loc'],
        'csv.plan': c[7] == u['plan'],
        'csv.ev': c[8] == u['ev'],
        'csv.status': c[9] == u['status'],
        'table.has_loc_tail': '`for PORTRAIT requests` 与 `for portrait requests` 同判' in table,
    }
    bad = [k for k, v in checks.items() if not v]
    print(seq, u['id'], 'OK' if not bad else f'FAIL {bad}')
    ok += 0 if bad else 1
print(f'CONSISTENT={ok}/{len(upd)}')
