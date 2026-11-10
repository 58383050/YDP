# -*- coding: utf-8 -*-
# 修正 CSV 两行的列错位（[6] 实现位置 / [8] 实际证据），并对最终态做全量复核。
import json, hashlib, subprocess, os

OUT = open('artifacts/B03/_r3_fix.out', 'w', encoding='utf-8')  # 覆盖为权威最终日志
def p(*a):
    print(*a, file=OUT)

FILL = 'artifacts/B03/fill.json'
CSV = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()

# ---------- 1. CSV 列错位修正 ----------
lines = open(CSV, encoding='utf-8', newline='').read().splitlines(keepends=True)
orig = list(lines)
outl = []
fixed = []
for idx, line in enumerate(lines):
    eol = '\r\n' if line.endswith('\r\n') else ('\n' if line.endswith('\n') else '')
    body = line[:len(line) - len(eol)]
    parts = body.split(',')
    if idx in (158, 166):  # 1-based 159 / 167
        assert parts[0] in ('G-CAND-165', 'G-CAND-174'), parts[0]
        assert parts[9] == '未设计/未实现/未验收', parts[9]
        # 当前（错位）状态：[6]=回退说明+（局部），[8]=实现位置
        assert parts[6].startswith('回填整改 r3 回退：'), parts[6][:20]
        assert parts[6].endswith('（局部）'), parts[6][-12:]
        loc = parts[8]
        note = parts[6][:-len('（局部）')]
        parts[6] = loc + '（局部）'
        parts[8] = note
        body = ','.join(parts)
        fixed.append((idx + 1, parts[0]))
    outl.append(body + eol)
assert len(fixed) == 2, fixed
changed = [i for i in range(len(lines)) if outl[i] != orig[i]]
p(f'CSV column-swap corrected lines: {fixed}')
p(f'lines changed by correction: {changed}')
assert changed == [158, 166]

raw = ''.join(outl).encode('utf-8')
n_crlf = raw.count(b'\r\n'); n_lf = raw.count(b'\n')
has_bom = raw[:3] == b'\xef\xbb\xbf'
colset = {len(outl[i].rstrip('\r\n').lstrip('\ufeff').split(',')) for i in range(len(outl))}
p(f'CSV bytes {len(raw)} lines {len(outl)} ncols {colset} BOM {has_bom} '
  f'CRLF {n_crlf} bareLF {n_lf - n_crlf}')
assert len(outl) == 556 and colset == {10} and has_bom and n_crlf == 556 and n_lf - n_crlf == 0
open(CSV, 'wb').write(raw)

# ---------- 2. fill.json 最终态复核 ----------
d = json.load(open(FILL, encoding='utf-8'))
rows = d['rows']
JUDG = ('判未实现', '判定为未实现', '改判未实现')
impl = [s for s, r in rows.items() if r['status'] == '已实现']
notimpl = [s for s, r in rows.items() if r['status'] == '未实现']
p(f'rows {len(rows)} impl {len(impl)} notimpl {len(notimpl)}')
assert (len(rows), len(impl), len(notimpl)) == (196, 77, 119)
assert rows['158']['status'] == '未实现' and rows['166']['status'] == '未实现'
plan_j = {'已实现': 0, '未实现': 0}
ev_j = {'已实现': 0, '未实现': 0}
for s, r in rows.items():
    if any(w in r['plan'] for w in JUDG):
        plan_j[r['status']] += 1
    if any(w in r['ev'] for w in JUDG):
        ev_j[r['status']] += 1
p(f'PLAN judg (已实现/未实现): {plan_j}')
p(f'EV   judg (已实现/未实现): {ev_j}')
assert plan_j == {'已实现': 0, '未实现': 0} and ev_j == {'已实现': 0, '未实现': 0}
assert len(d['notes']) == 21
p(f'notes[20]: {d["notes"][20]}')

# ---------- 3. 勾选双向对账 ----------
should = set(r['id'] for r in rows.values()
             if r['status'] == '已实现' and r['id'].startswith('G-CAND-'))
actual = set()
g_total = later_total = ticked_all = 0
for i, line in enumerate(outl):
    if i == 0:
        continue
    parts = line.rstrip('\r\n').split(',')
    if parts[0].startswith('G-CAND-'):
        g_total += 1
        if parts[9] == '已实现/已验收':
            actual.add(parts[0])
    if parts[0].startswith('SUP-') or parts[0].startswith('REQ-D019-'):
        later_total += 1
    if parts[9] == '已实现/已验收':
        ticked_all += 1
p(f'G-CAND rows {g_total} later-decision rows {later_total}')
p(f'should-tick {len(should)} actual-tick {len(actual)} '
  f'gaps {sorted(should - actual)} wrong {sorted(actual - should)} ticked-all {ticked_all}')
assert should == actual and len(should) == 41 and ticked_all == 43 and g_total == 536 and later_total == 19

# ---------- 4. 新哈希 ----------
h_fill = sha(FILL); h_csv = sha(CSV)
p('=== FINAL HASHES ===')
p(f'fill.json {h_fill}')
p(f'matrix    {h_csv}')
p('=== OTHER NEW FILES ===')
for f in ['artifacts/B03/_fillback_analyze_r3.py', 'artifacts/B03/_r3_analyze.out',
          'artifacts/B03/_fillback_recheck77.py', 'artifacts/B03/_r3_recheck.out',
          'artifacts/B03/_fillback_fix_r3.py', 'artifacts/B03/_r3_verify_dump.py',
          'artifacts/B03/_r3_verify.out', 'artifacts/B03/_r3_csv_dump.py',
          'artifacts/B03/_r3_finalize.py']:
    if os.path.isfile(f):
        p(f'{sha(f)}  {f}')

# ---------- 5. 校验器末行 ----------
p('=== VERIFIERS (final state) ===')
for c in [['node', 'tools/verify-schedule.mjs'],
          ['node', 'tools/verify-batch-plan.mjs'],
          ['node', 'tools/verify-batch-table.mjs', 'B03']]:
    r = subprocess.run(c, capture_output=True, text=True, encoding='utf-8', errors='replace')
    ls = [x for x in (r.stdout or '').splitlines() if x.strip()]
    p(f'{" ".join(c[1:])}: rc={r.returncode} last={ls[-1].strip() if ls else "(no stdout)"}')

OUT.close()
print('FINAL fill=%s csv=%s' % (h_fill[:12], h_csv[:12]))
