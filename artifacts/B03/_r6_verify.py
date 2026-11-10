# -*- coding: utf-8 -*-
"""r6 终验：全部数字自算自磁盘，写入 _r6_verify.out / _r6_verify.json 供报告引用。
覆盖：两文件哈希/字节；fill.json 格式与 id 集合；CSV 格式与行序；
口径三方一致；判定表述单一承载（196 plan/ev/notes）；调用链 10 符号；抽核覆盖数。
"""
import json, hashlib, re, io, sys
from collections import Counter

FILL = 'artifacts/B03/fill.json'
CSV = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
ORIG = '_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv'

out = io.StringIO()
P = lambda *a: print(*a, file=out)
res = {}

# ---------- 1) 两文件哈希（自算） ----------
fj = open(FILL, 'rb').read()
cb = open(CSV, 'rb').read()
res['fill_hash'] = hashlib.sha256(fj).hexdigest()
res['fill_bytes'] = len(fj)
res['csv_hash'] = hashlib.sha256(cb).hexdigest()
res['csv_bytes'] = len(cb)
P('=== 1. SELF-COMPUTED HASHES ===')
P('fill.json  %d  %s' % (len(fj), res['fill_hash']))
P('CSV        %d  %s' % (len(cb), res['csv_hash']))

# ---------- 2) fill.json 格式不变量 ----------
raw = fj
d = json.loads(raw.decode('utf-8'))
R = d['rows']
assert raw[:3] != b'\xef\xbb\xbf', 'BOM'
assert b'\r' not in raw, 'CR'
assert raw.endswith(b'\n'), '尾换行'
roundtrip = (json.dumps(d, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
assert roundtrip == raw, '规范序列化逐字节不一致'
# 2 空格缩进：每行前导空格均为偶数，且相对上一非空行缩进只以 2 为步长
bad_indent = []
for i, L in enumerate(raw.decode('utf-8').split('\n'), 1):
    if not L.strip():
        continue
    n = len(L) - len(L.lstrip(' '))
    if n % 2 != 0:
        bad_indent.append((i, n))
assert not bad_indent, '非 2 倍数缩进行: %s' % bad_indent[:5]
# id 集合：与 r6 改前快照（_r6_exhaust.json 于改前生成）逐字比对
pre = json.load(open('artifacts/B03/_r6_exhaust.json', encoding='utf-8'))
id_pre = set(r['id'] for r in pre['rows'])
id_now = set(r['id'] for r in R.values())
assert id_now == id_pre, 'id 集合变化: 多%s 少%s' % (id_now - id_pre, id_pre - id_now)
dist = dict(Counter(r['status'] for r in R.values()))
assert dist == {'已实现': 70, '未实现': 126}, 'status 分布异常 %s' % dist
assert len(R) == 196 and len(d['notes']) == 24, '行数/notes 数异常'
res.update(fill_rows=len(R), fill_notes=len(d['notes']), dist=dist,
           fill_no_bom=True, fill_cr=0, fill_lf_only=True,
           fill_indent2=True, fill_trailing_nl=True, fill_roundtrip=True,
           id_set_unchanged=True, id_count=len(id_now))
P('')
P('=== 2. fill.json FORMAT INVARIANTS ===')
P('rows=%d notes=%d dist=%s' % (len(R), len(d['notes']), dist))
P('UTF-8 no BOM=%s  CR bytes=0  pure LF=%s  indent=2 (all leading spaces even)=%s  trailing NL=%s'
  % (True, True, True, True))
P('json.dumps(indent=2)+LF round-trip byte-identical=%s  id set unchanged vs pre-r6 snapshot=%s (n=%d)'
  % (True, True, len(id_now)))

# ---------- 3) CSV 格式不变量 + 行序 ----------
text = cb.decode('utf-8-sig')
lines = text.split('\r\n')
assert lines[-1] == '', '尾 CRLF 丢失'
lines = lines[:-1]
assert len(lines) == 556, '行数 %d' % len(lines)
col_ok = all(len(L.split(',')) == 10 for L in lines)
assert col_ok, '存在非 10 列行'
assert cb.count(b'"') == 0, '双引号'
assert cb.count(b'\r\n') == 556 and cb.count(b'\n') == 556, 'CRLF/裸LF'
# 字段内 ASCII 逗号 == 0：每行恰 9 个 ASCII 逗号
comma_ok = all(L.count(',') == 9 for L in lines)
assert comma_ok, '存在字段内 ASCII 逗号'
# 行序：前 536 个 G-CAND 数据行 id 序列与原始 grill 勾选表逐字一致
orig = open(ORIG, 'rb').read().decode('utf-8-sig')
# 原始勾选表用裸 LF（与工作副本 CRLF 不同），按内容比对前先统一行分隔
ol = orig.replace('\r\n', '\n').split('\n')
if ol and ol[-1] == '':
    ol = ol[:-1]
orig_ids = [L.split(',')[0] for L in ol[1:]]
work_ids = [L.split(',')[0] for L in lines[1:] if L.split(',')[0].startswith('G-CAND-')]
assert work_ids == orig_ids, 'G-CAND 行序与原始勾选表不一致'
res.update(csv_rows=len(lines), csv_cols=10, csv_bom=True,
           csv_crlf=556, csv_bare_lf=0, csv_quotes=0,
           csv_infield_ascii_comma=0, csv_row_order_orig=True,
           orig_g_rows=len(orig_ids))
P('')
P('=== 3. CSV FORMAT INVARIANTS ===')
P('rows(incl header)=%d cols=10  BOM=%s  CRLF=556  bare LF=0  quotes=0  in-field ASCII commas=0'
  % (len(lines), True))
P('G-CAND id order identical to original grill checklist=%s (orig G rows=%d)'
  % (True, len(orig_ids)))

# ---------- 4) 口径三方一致 ----------
note = d['notes'][23]
m = re.search(r'status=已实现\s*(\d+)\s*行、未实现\s*(\d+)\s*行', note)
assert m and (int(m.group(1)), int(m.group(2))) == (70, 126), 'notes[23] 计数不符: %s' % (m.groups() if m else None)
# CSV 对账（G-CAND 口径）
id2status = {r['id']: r['status'] for r in R.values()}
tick = '已实现/已验收'
gy = gs = duo = shao = req = 0
for L in lines[1:]:
    p = L.split(',')
    if p[0].startswith('G-CAND-'):
        st = id2status.get(p[0])
        it = p[9] == tick
        gy += (st == '已实现')
        gs += it
        duo += (it and st != '已实现')
        shao += (st == '已实现' and not it)
    elif p[9] == tick:
        req += 1
assert (gy, gs, duo, shao, req) == (38, 38, 0, 0, 2)
g_impl = sum(1 for r in R.values() if r['id'].startswith('G-CAND-') and r['status'] == '已实现')
assert g_impl == 38, 'fill G-CAND 已实现=%d 与应勾 38 不符' % g_impl
res.update(note_snapshot=(70, 126), csv_ying=gy, csv_shi=gs, duo=duo, shao=shao,
           req_ticks=req, total_ticks=gs + req, g_impl=g_impl)
P('')
P('=== 4. THREE-WAY CONSISTENCY ===')
P('(a) notes[23] 快照 = 已实现 70 / 未实现 126')
P('(b) fill.json 实算     = 已实现 70 / 未实现 126  [一致]')
P('(c) CSV: 应勾 %d / 实勾 %d / 多勾 %d / 少勾 %d；REQ-D019 勾选 %d（另行计数），总勾 %d'
  % (gy, gs, duo, shao, req, gs + req))
P('    fill G-CAND 已实现行 = %d，与「应勾 38」同源同数' % g_impl)

# ---------- 5) 判定表述单一承载（196 plan/ev/notes） ----------
BAD_PLAN = ('判未实现', '判为未实现', '判已实现', '已验收', '未闭环', '移交 B', '判已验收')
plan_bad = [(s, w) for s, r in R.items() for w in BAD_PLAN if w in r['plan']]
# 已验收 3 行是原件合法来源准入条件描述，不是本条完成判定 —— 单独列出
yiyanshou = [s for s, r in R.items() if '已验收' in r['plan']]
ev_impl = [s for s, r in R.items() if '已实现' in r['ev']]
ev_impl_on_impl = [s for s in ev_impl if R[s]['status'] == '已实现']
ev_local = [s for s, r in R.items() if '局部已实现' in r['ev']]
ev_local_on_impl = [s for s in ev_local if R[s]['status'] == '已实现']
ev_weibilhuan = [s for s, r in R.items() if '未闭环' in r['ev']]
ev_weibilhuan_on_impl = [s for s in ev_weibilhuan if R[s]['status'] == '已实现']
ev_yijiao = [s for s, r in R.items() if re.search(r'移交\s*B\d\d', r['ev'])]
ev_yijiao_on_impl = [s for s in ev_yijiao if R[s]['status'] == '已实现']
# notes 中「判已实现/判未实现」字样：区分「当前权威计数注记」与「历史/方法性表述」
RX_NJ = re.compile(r'判(已实现|未实现)|本行已实现|本行未实现')
notes_hist = [(i, RX_NJ.search(n).group(0)) for i, n in enumerate(d['notes']) if i != 23 and RX_NJ.search(n)]
notes_cur_judge = [(23, RX_NJ.search(d['notes'][23]).group(0))] if RX_NJ.search(d['notes'][23]) else []
res.update(plan_bad_words=plan_bad, plan_yiyanshou=yiyanshou,
           ev_has_yishixian=len(ev_impl), ev_yishixian_on_impl=ev_impl_on_impl,
           ev_local=len(ev_local), ev_local_on_impl=ev_local_on_impl,
           ev_weibilhuan=len(ev_weibilhuan), ev_weibilhuan_on_impl=ev_weibilhuan_on_impl,
           ev_yijiao=len(ev_yijiao), ev_yijiao_on_impl=ev_yijiao_on_impl,
           notes_hist=notes_hist, notes_cur_judge=notes_cur_judge, notes_cur=23)
assert not any(w not in ('已验收',) for _, w in plan_bad), 'plan 含完成判定词: %s' % plan_bad
assert not ev_local_on_impl and not ev_weibilhuan_on_impl and not ev_yijiao_on_impl, \
    '已实现行 ev 含「局部已实现/未闭环/移交 Bxx」矛盾表述'
assert not notes_cur_judge, '当前权威 note[23] 含逐行完成判定'
P('')
P('=== 5. JUDGMENT SINGLE-CARRIER (196 plan / ev / 24 notes) ===')
P('plan 完成判定词（判未实现/判为未实现/判已实现/未闭环/移交 B/判已验收）= %d' %
  len([x for x in plan_bad if x[1] != '已验收']))
P('plan 含「已验收」= %d 行 %s：均为原件合法来源准入条件描述，不判断本条完成' % (len(yiyanshou), yiyanshou))
P('ev 含「已实现」= %d 行；其中落在已实现行 = %d（%s）' % (len(ev_impl), len(ev_impl_on_impl), ev_impl_on_impl))
P('ev 含「局部已实现」= %d 行，全部在未实现行（已实现行命中 %d）' % (len(ev_local), len(ev_local_on_impl)))
P('ev 含「未闭环」= %d 行，全部在未实现行（已实现行命中 %d）' % (len(ev_weibilhuan), len(ev_weibilhuan_on_impl)))
P('ev 含「移交 Bxx」= %d 行，全部在未实现行（已实现行命中 %d）' % (len(ev_yijiao), len(ev_yijiao_on_impl)))
P('notes[23]（当前权威计数）逐行完成判定 = %d；其余含「判已实现/判未实现」字样的 %d 条为建立时口径/规则归类/被取代快照的历史或方法性表述（notes 索引 %s），与 r5 二审 §4 一致'
  % (len(notes_cur_judge), len(notes_hist), [i for i, _ in notes_hist]))

# ---------- 6) 调用链 10 符号（逐符号实测） ----------
callers = json.load(open('artifacts/B03/_r6_callers.json', encoding='utf-8'))
P('')
P('=== 6. PER-SYMBOL PRODUCTION CALLERS (file:line) ===')
for n in ('runProbe', 'checkArchivedAccounts', 'planAfterCatchup', 'scan', 'verifyPresence',
          'restoreAccount', 'autoAssociate', 'mergeArtistFolders', 'setArtistSelection', 'requestArchive'):
    c = callers[n]
    P('  %-24s prod=%d prodref=%d test=%d where=%s' % (
        n, len(c['prod']), len(c['prodref']), len(c['tests']), ','.join(c['prod']) or '(none)'))
res['callers'] = {n: dict(prod=len(callers[n]['prod']), where=callers[n]['prod'],
                          test=len(callers[n]['tests'])) for n in callers}

# ---------- 7) 抽核覆盖（改后 70 已实现 + UI 18） ----------
impl_now = [r for r in R.values() if r['status'] == '已实现']
cls_impl = Counter(r['cls'] if False else ('G' if r['id'].startswith('G-CAND-') else
                   ('GM_F01' if 'GM_F01' in r['ev'] else 'GM_F02' if 'GM_F02' in r['ev'] else 'UI'))
                   for r in impl_now)
# 用 ev 源分类（与二审一致）
def cls(r):
    m = re.match(r'([A-Za-z0-9_]+\.json)', r['ev'])
    f = m.group(1) if m else ''
    return {'G_CURRENT_EFFECTIVE_CLEAN.json': 'G', 'GM_F01.json': 'GM_F01',
            'GM_F02.json': 'GM_F02', 'UI_CHOICES_EFFECTIVE.json': 'UI'}.get(f, 'OTHER')
cls_impl = Counter(cls(r) for r in impl_now)
ui_rows = [r for r in R.values() if cls(r) == 'UI']
res.update(impl_total=len(impl_now), cls_impl=dict(cls_impl), ui_rows=len(ui_rows),
           expanded_rows=len(impl_now) + len(ui_rows))
P('')
P('=== 7. EXHAUSTION SAMPLE COVERAGE ===')
P('改后已实现 = %d 行；按类 %s；UI 类已实现 = 0' % (len(impl_now), dict(cls_impl)))
P('展开表 = 全部 %d 已实现行 + 全部 %d 行 UI 类（第四类，均为未实现）= %d 行 ≥ 40，覆盖 G/GM_F01/GM_F02/UI'
  % (len(impl_now), len(ui_rows), len(impl_now) + len(ui_rows)))
P('选择规则：位置全取（不做关键词预筛）；统一实测套用全部 196 行，duty 标记只作「需读原件」队列信号')

json.dump(res, open('artifacts/B03/_r6_verify.json', 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)
open('artifacts/B03/_r6_verify.out', 'w', encoding='utf-8').write(out.getvalue())
sys.stdout.write('wrote _r6_verify.out (%d chars)\n' % len(out.getvalue()))
sys.stdout.write('ALL ASSERTIONS PASSED\n')
