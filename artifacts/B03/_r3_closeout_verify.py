# -*- coding: utf-8 -*-
# r3 收口独立复核：不依赖此前的 .out 日志，直接从当前数据文件重算。
import hashlib, subprocess, os, re, json
OUT = open('artifacts/B03/_r3_closeout_verify.out', 'w', encoding='utf-8')
def p(*a):
    print(*a, file=OUT)
def sha(f):
    return hashlib.sha256(open(f, 'rb').read()).hexdigest()

OK = True
def chk(name, cond, extra=''):
    global OK
    if not cond:
        OK = False
    p(('PASS  ' if cond else 'FAIL  ') + name + (('  | ' + str(extra)) if extra else ''))

# ---------- 1. 报告 §1 所列哈希与当前文件实算比对 ----------
EXPECT = {
 'artifacts/B03/fill.json': 'ae97d0274b1153dafff547e5d021e19d44dd630b82cc2a7e5d822a1e5672aada',
 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv': '840541dd1c81973c0ef8aebfdf1e6e4bae112f59d0f3ade6bb653ee96e9802ab',
 'ledger/SCHEDULE.md': '23bfaaa643193c12255bdc21180636fba999f4444da099c3e7126be50b3fb537',
 'artifacts/acceptance/README.md': '863c3f877a0f04e6e732bde15fadb191bf9502e2d43378ee0630ce96035831d6',
 'tools/verify-schedule.mjs': 'b19d357cc051ced713f91df094952f33570a93cb08541fe31e2f6d32b98d9f84',
 'artifacts/B03/fillback-second-review-r2.md': '594e8f8cb52ef8e3a2afcb0aabdbbbb0f3a4b95581894f40d99d13aba74f4f11',
 'artifacts/B03/fillback-first-review-r2.md': '57d9ae52d3d39734e16bbb9012ba754513139d86e64870889d2d7731eec3bdb4',
 'artifacts/B03/_fillback_analyze_r3.py': '51e32ea3573fb5a591b6952ac85b3753b05407ff0876da4661418d95dbedc21e',
 'artifacts/B03/_r3_analyze.out': 'efbd43c1bb2f37c30d957d61d54ff7d5be59f2cdca3fb53150c2a6b90640ced0',
 'artifacts/B03/_fillback_recheck77.py': '00ea411dfa2657ba971d6794a1daab410600868a4c150507af325b26ff67d609',
 'artifacts/B03/_r3_recheck.out': '427470aa4268ece91d616a89b75d2a6db901d3c58b6c99bb55de6d02a3b3d37e',
 'artifacts/B03/_fillback_fix_r3.py': 'fdb61816d082912c95ca553b9d126cb6bb8f06ba95e2223256ca22a85ebd30b4',
 'artifacts/B03/_r3_verify_dump.py': 'c0286d008ecdd3edb41542cd54b70aa4b564648650c3873a5dad57e766918202',
 'artifacts/B03/_r3_verify.out': '62a14db3b984fd3e8f59034df5b0f297748ad2220edd908b194d1b2da726fea3',
 'artifacts/B03/_r3_csv_dump.py': '96e3171e90d39014180da755ec5418ddad47e6952fd2df9e22e0db595ae20a02',
 'artifacts/B03/_r3_finalize.py': '2d0be88d6851d323c2df9ea46270c3db2178caf0c017b8e88155e1d52495a5f8',
 'artifacts/B03/_r3_fix.out': '930e588129dd49ed99fd25e965ac7558d5ea3130f7185a1fa573806af396451c',
 'artifacts/B03/_r3_csv_dump.out': '3e5feba06b2968a0e57107d5dd92895555e13b993c02c331afa7419496a18c6f',
}
p('=== 1. 报告 §1 哈希与当前文件实算比对 ===')
for f, h in EXPECT.items():
    if not os.path.isfile(f):
        chk('hash ' + f, False, 'MISSING FILE')
        continue
    cur = sha(f)
    chk('hash ' + f, cur == h, ('actual=' + cur) if cur != h else '')

REPF = 'artifacts/B03/fillback-fix-report-r3.md'
p('')
p('REPORT CURRENT HASH (report declares self-hash N/A): ' + sha(REPF))
p('REPORT SIZE: ' + str(os.path.getsize(REPF)))

# ---------- 2. fill.json 当前态独立重算 ----------
p('')
p('=== 2. fill.json 当前态独立重算 ===')
d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
rows = {str(k): v for k, v in d['rows'].items()}
notes = d['notes']
chk('rows = 196', len(rows) == 196, 'len=' + str(len(rows)))
impl = {k: v for k, v in rows.items() if v['status'] == '已实现'}
unimpl = {k: v for k, v in rows.items() if v['status'] == '未实现'}
other = {k: v for k, v in rows.items() if v['status'] not in ('已实现', '未实现')}
chk('status only 2 values', len(other) == 0, 'others=' + str(list(other)[:5]))
chk('已实现 77 / 未实现 119', len(impl) == 77 and len(unimpl) == 119,
    'impl=' + str(len(impl)) + ' unimpl=' + str(len(unimpl)))
JUDG = ('判未实现', '判定为未实现', '改判未实现')
def has_judg(t):
    return any(w in t for w in JUDG)
pi = sum(1 for v in impl.values() if has_judg(v['plan']))
pu = sum(1 for v in unimpl.values() if has_judg(v['plan']))
ei = sum(1 for v in impl.values() if has_judg(v['ev']))
eu = sum(1 for v in unimpl.values() if has_judg(v['ev']))
chk('plan 判定词 已实现=0', pi == 0, 'count=' + str(pi))
chk('plan 判定词 未实现=0', pu == 0, 'count=' + str(pu))
chk('ev   判定词 已实现=0', ei == 0, 'count=' + str(ei))
chk('ev   判定词 未实现=0', eu == 0, 'count=' + str(eu))
chk('全仓 plan/ev 判定词残留=0', pi + pu + ei + eu == 0, 'total=' + str(pi + pu + ei + eu))
chk('158 status=未实现', rows['158']['status'] == '未实现')
chk('166 status=未实现', rows['166']['status'] == '未实现')
chk('158 loc 保留', rows['158']['loc'] == 'src/server/platform/profile.js:1', rows['158']['loc'])
chk('166 loc 保留', rows['166']['loc'] == 'src/server/account-health/faults.js:68', rows['166']['loc'])
chk('158 ev 无判定词', not has_judg(rows['158']['ev']))
chk('166 ev 无判定词', not has_judg(rows['166']['ev']))
chk('158 ev 含 r3 局部事实', '回填整改 r3' in rows['158']['ev'] and '局部已实现' in rows['158']['ev'])
chk('166 ev 含 r3 局部事实', '回填整改 r3' in rows['166']['ev'] and '局部已实现' in rows['166']['ev'])
chk('notes len = 21', len(notes) == 21, 'len=' + str(len(notes)))
chk('notes[19] 载 79/117', ('79' in notes[19]) and ('117' in notes[19]))
chk('notes[20] 载 77/119', ('77' in notes[20]) and ('119' in notes[20]))
chk('notes[20] 声明取代 notes[19]', 'notes[19]' in notes[20])
chk('158/166 plan 未引入判定词', (not has_judg(rows['158']['plan'])) and (not has_judg(rows['166']['plan'])))

# ---------- 3. CSV 当前态独立重算 ----------
p('')
p('=== 3. CSV 当前态独立重算 ===')
CSV = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
raw = open(CSV, 'rb').read()
has_bom = raw[:3] == b'\xef\xbb\xbf'
n_crlf = raw.count(b'\r\n')
n_lf = raw.count(b'\n')
n_barelf = n_lf - n_crlf
chk('UTF-8 BOM', has_bom)
chk('556 CRLF', n_crlf == 556, 'n=' + str(n_crlf))
chk('0 bare LF', n_barelf == 0, 'n=' + str(n_barelf))
text = raw.decode('utf-8-sig')
parts = text.split('\r\n')
if parts and parts[-1] == '':
    parts.pop()
chk('556 lines', len(parts) == 556, 'n=' + str(len(parts)))
ncols = set(len(x.split(',')) for x in parts)
chk('恒 10 列', ncols == {10}, 'cols=' + str(ncols))
chk('字段内无引号(即无内嵌逗号)', '"' not in text)
fields = [x.split(',') for x in parts]
ticked = [f for f in fields if f[9] == '已实现/已验收']
g_ticked = [f for f in ticked if f[0].startswith('G-CAND-')]
g_all = [f for f in fields if f[0].startswith('G-CAND-')]
later = [f for f in fields if f[0].startswith('SUP-') or f[0].startswith('REQ-D019-')]
chk('已勾合计 43', len(ticked) == 43, 'n=' + str(len(ticked)))
chk('G-CAND 已勾 41', len(g_ticked) == 41, 'n=' + str(len(g_ticked)))
chk('G-CAND 总行 536', len(g_all) == 536, 'n=' + str(len(g_all)))
chk('后发裁决行 19', len(later) == 19, 'n=' + str(len(later)))
chk('line 159 = G-CAND-165 未设计/未实现/未验收',
    fields[158][0] == 'G-CAND-165' and fields[158][9] == '未设计/未实现/未验收',
    fields[158][0] + ' / ' + fields[158][9])
chk('line 167 = G-CAND-174 未设计/未实现/未验收',
    fields[166][0] == 'G-CAND-174' and fields[166][9] == '未设计/未实现/未验收',
    fields[166][0] + ' / ' + fields[166][9])
chk('159 [6] 局部锚点', fields[158][6].endswith('（局部）'), fields[158][6])
chk('167 [6] 局部锚点', fields[166][6].endswith('（局部）'), fields[166][6])
chk('159 [8] 含 r3 回退理由', '回填整改 r3 回退' in fields[158][8])
chk('167 [8] 含 r3 回退理由', '回填整改 r3 回退' in fields[166][8])
# 双向对账
should = set(v['id'] for v in impl.values() if v['id'].startswith('G-CAND-'))
actual = set(f[0] for f in g_ticked)
chk('应勾=41', len(should) == 41, 'n=' + str(len(should)))
chk('实勾=41', len(actual) == 41, 'n=' + str(len(actual)))
chk('漏勾(应-实)=0', len(should - actual) == 0, str(sorted(should - actual)))
chk('错勾(实-应)=0', len(actual - should) == 0, str(sorted(actual - should)))

# ---------- 4. 报告结构 ----------
p('')
p('=== 4. 报告结构 ===')
rep = open(REPF, encoding='utf-8').read()
sections = re.findall(r'^## (\d+)\.', rep, re.M)
chk('报告 8 节 [1..8]', sections == ['1','2','3','4','5','6','7','8'], str(sections))
sec22 = rep.split('### 2.2')[1].split('### 2.3')[0]
r22 = re.findall(r'^\| (\d+) \| (维持|改判) \|', sec22, re.M)
chk('§2.2 逐条表 77 行', len(r22) == 77, 'n=' + str(len(r22)))
chk('§2.2 seq 互异 77', len(set(x[0] for x in r22)) == 77)
chk('§2.2 维持 77 / 改判 0', sum(1 for x in r22 if x[1] == '维持') == 77 and sum(1 for x in r22 if x[1] == '改判') == 0)
sec23 = rep.split('### 2.3')[1].split('## 3.')[0]
r23 = re.findall(r'^\| (\d+) \((r2|r3)\) \|', sec23, re.M)
chk('§2.3 反向表 23 行', len(r23) == 23, 'n=' + str(len(r23)))
chk('§2.3 r2=21 r3=2', sum(1 for x in r23 if x[1] == 'r2') == 21 and sum(1 for x in r23 if x[1] == 'r3') == 2)
chk('§2.3 结论 0 过判', '0 条过判' in sec23)
chk('§7 对 587/568 明确表态', '**587' in rep and '**568' in rep and '接受' in rep.split('## 7.')[1].split('## 8.')[0])
chk('§8 逐条自证第 2—5 项', all(('**第 ' + str(n) + ' 项') in rep.split('## 8.')[1] for n in (2,3,4,5)))

# ---------- 5. 三条校验器 ----------
p('')
p('=== 5. 三条校验器（改动后最终态）===')
for c in [['node', 'tools/verify-schedule.mjs'],
          ['node', 'tools/verify-batch-plan.mjs'],
          ['node', 'tools/verify-batch-table.mjs', 'B03']]:
    r = subprocess.run(c, capture_output=True, text=True, encoding='utf-8', errors='replace')
    ls = [x for x in (r.stdout or '').splitlines() if x.strip()]
    last = ls[-1].strip() if ls else '(none)'
    ok = r.returncode == 0 and (last.startswith('PASS'))
    chk(' '.join(c[1:]) + ' -> ' + last, ok, 'rc=' + str(r.returncode))

# ---------- 6. 硬约束：未改 src/tests/ledger/tools ----------
p('')
p('=== 6. git status（src/tests/ledger/tools）—— 信息项，§5 已说明为轮前既有 M ===')
r = subprocess.run(['git', 'status', '--porcelain', '--', 'src', 'tests', 'ledger', 'tools'],
                   capture_output=True, text=True, encoding='utf-8', errors='replace')
p(r.stdout.strip() if r.stdout.strip() else '(clean)')

p('')
p('=== CLOSEOUT OVERALL: ' + ('ALL PASS' if OK else 'HAS FAILURE') + ' ===')
OUT.close()
