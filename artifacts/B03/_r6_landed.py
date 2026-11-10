# -*- coding: utf-8 -*-
"""r6 收尾实证（只读）：四条改判 + CSV 三行回退确实已落在磁盘上。
所有「改前」值取自改前态快照 _r6_pre.json / _r6_csv_pre.json（上一轮落盘前写入）。
输出 _r6_landed.out / _r6_landed.json 供报告引用。
"""
import json, hashlib, re, io, sys
from collections import Counter

FILL = 'artifacts/B03/fill.json'
CSV = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
pre = json.load(open('artifacts/B03/_r6_pre.json', encoding='utf-8'))
cpre = json.load(open('artifacts/B03/_r6_csv_pre.json', encoding='utf-8'))

out = io.StringIO()
P = lambda *a: print(*a, file=out)
res = {}

fj = open(FILL, 'rb').read()
d = json.loads(fj.decode('utf-8'))
R = d['rows']
cb = open(CSV, 'rb').read()
lines = cb.decode('utf-8-sig').split('\r\n')
if lines and lines[-1] == '':
    lines = lines[:-1]

# ---------- 哈希复算与用户给定值比对 ----------
GIVEN_FILL = '0938ea849a3b7b09a6f91ac9a6493b1069772f92963f3f9d634289e02c4eca8c'
GIVEN_CSV = 'd0ef2d95ef38b28b77290133940353571927bf70f637ed847237bae6debae7e9'
P('=== 1. HASH / STAT RE-COMPUTATION vs GIVEN ===')
P('fill.json sha256 实测 %s  == 给定 %s : %s' % (
    hashlib.sha256(fj).hexdigest(), GIVEN_FILL, hashlib.sha256(fj).hexdigest() == GIVEN_FILL))
P('CSV       sha256 实测 %s  == 给定 %s : %s' % (
    hashlib.sha256(cb).hexdigest(), GIVEN_CSV, hashlib.sha256(cb).hexdigest() == GIVEN_CSV))
assert hashlib.sha256(fj).hexdigest() == GIVEN_FILL
assert hashlib.sha256(cb).hexdigest() == GIVEN_CSV
dist = dict(Counter(r['status'] for r in R.values()))
ticked = sum(1 for L in lines[1:] if L.split(',')[9] == '已实现/已验收')
g_ticked = sum(1 for L in lines[1:] if L.split(',')[0].startswith('G-CAND-') and L.split(',')[9] == '已实现/已验收')
req_ticked = sum(1 for L in lines[1:] if not L.split(',')[0].startswith('G-CAND-') and L.split(',')[9] == '已实现/已验收')
P('fill.json: rows=%d notes=%d dist=%s | 给定 196/24/70-126 : %s' % (
    len(R), len(d['notes']), dist, len(R) == 196 and len(d['notes']) == 24 and dist == {'已实现': 70, '未实现': 126}))
P('CSV: 已勾 %d = %d G-CAND + %d REQ-D019 | 给定 40=38+2 : %s' % (
    ticked, g_ticked, req_ticked, ticked == 40 and g_ticked == 38 and req_ticked == 2))
assert len(R) == 196 and len(d['notes']) == 24 and dist == {'已实现': 70, '未实现': 126}
assert (ticked, g_ticked, req_ticked) == (40, 38, 2)
# id 集合细节
ids = [r['id'] for r in R.values()]
dups = {k: v for k, v in Counter(ids).items() if v > 1}
P('id: 196 行 / %d 个唯一值 / 重复 id %s（引用记录行，与改前一致）' % (len(set(ids)), dups))
res.update(fill_hash=hashlib.sha256(fj).hexdigest(), csv_hash=hashlib.sha256(cb).hexdigest(),
           dist=dist, rows=len(R), notes=len(d['notes']), ticked=ticked,
           g_ticked=g_ticked, req_ticked=req_ticked,
           unique_ids=len(set(ids)), dup_ids=dups)

# ---------- 2. 四条改判逐条实证 ----------
BAD = ('判未实现', '判为未实现', '判已实现', '已验收', '未闭环', '移交 B', '判已验收')
P('')
P('=== 2. FOUR DOWNGRADES LANDED (disk vs pre-image) ===')
four = {}
for s in ('145', '150', '153', '575'):
    cur = R[s]
    p = pre['pre'][s]
    ok_status = cur['status'] == '未实现' and p['status'] == '已实现'
    badwords = [w for w in BAD if w in cur['plan']]
    ok_plan = not badwords
    ok_prefix = cur['ev'].startswith(p['ev'])
    appended = cur['ev'][len(p['ev']):]
    ok_append = ('回填整改 r6(2026-11-08)' in appended) and (len(appended) > 80)
    ok_loc = cur['loc'] == p['loc'] and cur['id'] == p['id']
    assert ok_status and ok_plan and ok_prefix and ok_append and ok_loc, 'seq %s 实证失败' % s
    four[s] = dict(id=cur['id'], status=cur['status'], pre_status=p['status'],
                   plan_badwords=badwords, ev_prefix_verbatim=ok_prefix,
                   appended_len=len(appended), appended_head=appended[:60],
                   plan=cur['plan'], pre_ev=p['ev'], cur_ev=cur['ev'])
    P('seq %-4s id=%-12s status %s→%s | plan 判定词=%s | ev 旧文逐字前缀=%s | 追加 %d 字（%s…）| loc/id 未变=%s'
      % (s, cur['id'], p['status'], cur['status'], badwords or '无', ok_prefix,
         len(appended), appended[:34], ok_loc))
res['four'] = four

# ---------- 3. CSV 三行回退逐条实证 ----------
P('')
P('=== 3. CSV THREE ROWS REVERTED (disk vs pre-image) ===')
three = {}
for ln in (146, 151, 154):
    p = lines[ln - 1].split(',')
    pr = cpre['pre_rows'][str(ln)]
    ok_id = p[0] == pr['id']
    ok_c9 = p[9] == '未设计/未实现/未验收' and pr['c9'] == '已实现/已验收'
    ok_c6 = p[6].endswith('（局部）') and p[6] != pr['c6']
    ok_c8 = ('回填整改 r6 回退' in p[8]) and ('fill.json 对应 seq status=未实现' in p[8]) and p[8] != pr['c8']
    ok_c7 = p[7] == pr['c7']  # 验收计划列不变
    ok_cols = len(p) == 10
    assert ok_id and ok_c9 and ok_c6 and ok_c8 and ok_c7 and ok_cols
    three[ln] = dict(id=p[0], pre_c6=pr['c6'], cur_c6=p[6],
                     pre_c8=pr['c8'], cur_c8=p[8], c7=p[7],
                     pre_c9=pr['c9'], cur_c9=p[9])
    P('L%d %-12s status %s→%s' % (ln, p[0], pr['c9'], p[9]))
    P('    c6 : %r  →  %r' % (pr['c6'], p[6]))
    P('    c8 : %r  →  %r' % (pr['c8'][:70] + '…', p[8][:70] + '…'))
    P('    c7 未变=%s  10 列=%s' % (ok_c7, ok_cols))
# 勾数核对
id2status = {r['id']: r['status'] for r in R.values()}
gy = gs = duo = shao = 0
for L in lines[1:]:
    p = L.split(',')
    if p[0].startswith('G-CAND-'):
        st = id2status.get(p[0]); it = p[9] == '已实现/已验收'
        gy += (st == '已实现'); gs += it
        duo += (it and st != '已实现'); shao += (st == '已实现' and not it)
assert (gy, gs, duo, shao) == (38, 38, 0, 0)
P('')
P('G-CAND 应勾 %d / 实勾 %d / 多勾 %d / 少勾 %d  [与给定一致]' % (gy, gs, duo, shao))
res['csv_three'] = three
res.update(csv_ying=gy, csv_shi=gs, duo=duo, shao=shao)

json.dump(res, open('artifacts/B03/_r6_landed.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open('artifacts/B03/_r6_landed.out', 'w', encoding='utf-8').write(out.getvalue())
sys.stdout.write('wrote _r6_landed.out (%d chars)\nALL LANDED ASSERTIONS PASSED\n' % len(out.getvalue()))
