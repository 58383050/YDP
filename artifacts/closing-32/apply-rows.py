# 把 artifacts/closing-32/rows-update.json 的逐行判定同时写回：
#   1) artifacts/B03/fill.json（rows[seq] = {id, loc, plan, ev, status, depends?}）
#   2) artifacts/acceptance/G_需求到新实现_验收矩阵.csv（第 6/7/8/9 列，按规则ID 对齐）
# 两载体同步是 AGENTS.md §5 的硬要求（只填一个视为未回填）。
# 用法：python artifacts/closing-32/apply-rows.py [rows-update-*.json]
import csv
import io
import json
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
CSV = os.path.join(ROOT, 'artifacts', 'acceptance', 'G_需求到新实现_验收矩阵.csv')
UPD = os.path.join(ROOT, 'artifacts', 'closing-32', sys.argv[1] if len(sys.argv) > 1 else 'rows-update.json')

with io.open(UPD, encoding='utf-8') as f:
    updates = json.load(f)

# ---- fill.json（按 seq 键）----
with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)

for seq, row in updates.items():
    cur = fill['rows'].get(seq, {})
    rid = cur.get('id') or row['id']
    if cur.get('id') and cur['id'] != row['id']:
        raise SystemExit(f'fill seq {seq} id mismatch: {cur["id"]} != {row["id"]}')
    entry = {'id': rid, 'loc': row['loc'], 'plan': row['plan'], 'ev': row['ev'], 'status': row['status']}
    if row.get('depends'):
        entry['depends'] = row['depends']
    fill['rows'][seq] = entry

fill['notes'] = fill.get('notes', [])
note = 'CLOSING-32（2026-12-08）：B03 剩余缺口逐行复核；两载体（fill.json 与 G_需求到新实现_验收矩阵.csv）同步再生。'
if note not in fill['notes']:
    fill['notes'].append(note)

with io.open(FILL, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(fill, f, ensure_ascii=False, indent=2)
    f.write('\n')

# ---- CSV（按规则ID 对齐；保留 BOM 与 CRLF）----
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
        row[6] = u['loc']
        row[7] = u['plan']
        row[8] = u['ev']
        row[9] = u['status']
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
