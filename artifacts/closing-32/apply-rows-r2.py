# 把 artifacts/closing-32/rows-update-r2.json 写回两个账目载体：
#   1) artifacts/B03/fill.json（rows[seq]）
#   2) artifacts/acceptance/G_需求到新实现_验收矩阵.csv（第 7—10 列，按规则ID 对齐）
# 只更新 JSON 中出现的字段；未给出的 plan 保持原值。
import csv
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
CSV = os.path.join(ROOT, 'artifacts', 'acceptance', 'G_需求到新实现_验收矩阵.csv')
UPD = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r2.json')

with io.open(UPD, encoding='utf-8') as f:
    updates = json.load(f)

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)

for seq, row in updates.items():
    cur = fill['rows'].get(seq)
    if cur is None:
        raise SystemExit(f'fill 缺 seq {seq}')
    if cur.get('id') != row['id']:
        raise SystemExit(f'fill seq {seq} id mismatch: {cur.get("id")} != {row["id"]}')
    for key in ('loc', 'plan', 'ev', 'status'):
        if key in row:
            cur[key] = row[key]

fill['notes'] = fill.get('notes', [])
note = 'CLOSING-32 整改 r2（2026-12-09）：F-01—F-14 修复后同步 loc/plan/ev；两载体（fill.json 与 G_需求到新实现_验收矩阵.csv）同步再生。'
if note not in fill['notes']:
    fill['notes'].append(note)

with io.open(FILL, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(fill, f, ensure_ascii=False, indent=2)
    f.write('\n')

by_id = {row['id']: row for row in updates.values()}

with io.open(CSV, encoding='utf-8-sig', newline='') as f:
    text = f.read()
lines = text.split('\r\n')
header = lines[0]
out = [header]
seen = set()
for line in lines[1:]:
    if not line.strip():
        continue
    row = next(csv.reader([line]))
    rid = row[0]
    if rid in by_id:
        u = by_id[rid]
        fill_row = fill['rows'][next(seq for seq, r in fill['rows'].items() if r.get('id') == rid)]
        row[6] = u.get('loc', fill_row.get('loc', row[6]))
        row[7] = u.get('plan', fill_row.get('plan', row[7]))
        row[8] = u.get('ev', fill_row.get('ev', row[8]))
        row[9] = u.get('status', fill_row.get('status', row[9]))
        seen.add(rid)
    buf = io.StringIO()
    csv.writer(buf, lineterminator='').writerow(row)
    out.append(buf.getvalue())

missing = set(by_id) - seen
if missing:
    raise SystemExit(f'CSV 未命中规则ID: {sorted(missing)}')

with io.open(CSV, 'w', encoding='utf-8-sig', newline='') as f:
    f.write('\r\n'.join(out) + '\r\n')

print(f'OK fill={len(updates)} csv={len(seen)}')
