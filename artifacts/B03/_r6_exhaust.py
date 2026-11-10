# -*- coding: utf-8 -*-
"""r6 同类穷尽（要求 1）：不带关键词先验——对 196 行统一套用同一组实测口径。
每行统一测量（无任何行被关键词预筛排除）：
  - 02 原件 rule 原文（逐字归一化）、顶层分项数、正文分项数
  - 运行期义务标记（自动/定期/周期/低频/持续监听/后台/运行时/调度/轮询/7天复检/启动/恢复/失败后…）——
    这是「统一计数信号」，在全部 196 行上同法统计，不用于预筛行
  - 锚定 src 模块、模块内调度原语数、锚定函数生产调用方合计、0 生产调用方符号、仅测试驱动符号
  - 关键符号（10 符号）生产调用方实测数（来自 _r6_callers.json）
  - 分类（ev 源，G/GM_F01/GM_F02/UI）、status、Bxx 移交注记
输出 _r6_exhaust.out（196 行机器表 + 候选信号 + 74 已实现行原文/plan/ev 人读块）、_r6_exhaust.json。
"""
import json, re, os, glob, io, sys
from collections import defaultdict, Counter

FILL = 'artifacts/B03/fill.json'
IDX = 'artifacts/B03/_r5_index.json'
CALLERS = 'artifacts/B03/_r6_callers.json'
RULE_DIR = '_intake/extracted/R275_D018/02_现行规则原件_已修正'

d = json.load(open(FILL, encoding='utf-8'))
R = d['rows']
index = json.load(open(IDX, encoding='utf-8'))
fnrows = {r['name']: r for r in index['rows']}
callers = json.load(open(CALLERS, encoding='utf-8'))
srcset = set(f.replace('\\', '/') for f in index['src'])

# ---- 原件索引 ----
rule_idx = {}
for f in sorted(glob.glob(RULE_DIR + '/*.json')):
    obj = json.load(open(f, encoding='utf-8'))
    items = obj if isinstance(obj, list) else (obj.get('rules') or obj.get('items') or [])
    if not isinstance(items, list):
        continue
    for it in items:
        if isinstance(it, dict) and 'id' in it:
            rule_idx.setdefault(it['id'], []).append((os.path.basename(f), it))

def rule_of(rid):
    hits = rule_idx.get(rid, [])
    if not hits:
        return '', 'NOT-FOUND', 0
    f, it = hits[0]
    raw, src = it.get('rule'), f
    if raw is None:
        ref = it.get('decision_ref')
        for f2, it2 in rule_idx.get(ref, []):
            if 'rule' in it2:
                raw, src = it2['rule'], '%s→%s(%s)' % (f, f2, ref)
                break
    if raw is None:
        return json.dumps(it, ensure_ascii=False)[:200], f + '(no rule)', 0
    if isinstance(raw, list):
        return '；'.join(str(x) for x in raw), src, len(raw)
    return str(raw), src, 1

# ---- 分类（ev 源，与 r5 二审 121/28/29/18 口径一致） ----
def cls_of(r):
    m = re.match(r'([A-Za-z0-9_]+\.json)', r['ev'])
    f = m.group(1) if m else ''
    return {'G_CURRENT_EFFECTIVE_CLEAN.json': 'G', 'GM_F01.json': 'GM_F01',
            'GM_F02.json': 'GM_F02', 'UI_CHOICES_EFFECTIVE.json': 'UI'}.get(f, 'OTHER:' + f)

# ---- 测试→模块别名表（确定性显式登记，与 r5 同源） ----
ALIAS = {
 'tests/e2e/account-buttons-interaction.spec.js': ['src/web/artist-panel/SourceButtons.vue', 'src/server/account-health/human-actions.js'],
 'tests/e2e/account-buttons-visual.spec.js': ['src/web/artist-panel/SourceButtons.vue', 'src/web/shell/theme.js'],
 'tests/integration/account-health/actions.test.js': ['src/server/account-health/human-actions.js', 'src/server/account-health/probe-runner.js'],
 'tests/integration/account-health/runner-core.test.js': ['src/server/account-health/probe-runner.js', 'src/server/account-health/probe-plan.js', 'src/server/account-health/faults.js', 'src/server/account-health/repository.js'],
 'tests/integration/account-health/runner-evidence.test.js': ['src/server/account-health/probe-runner.js', 'src/server/account-health/probe-plan.js'],
 'tests/integration/identity/binding.test.js': ['src/server/identity/binding.js'],
 'tests/integration/identity/conflicts.test.js': ['src/server/identity/conflicts.js'],
 'tests/integration/identity/names.test.js': ['src/server/identity/names.js'],
 'tests/integration/identity/repository.test.js': ['src/server/identity/repository.js', 'src/server/identity/binding.js'],
 'tests/integration/identity/routes.test.js': ['src/server/identity/routes.js'],
 'tests/integration/identity/schema-negative.test.js': ['src/server/identity/repository.js'],
 'tests/integration/library/path-config.test.js': ['src/server/library/path-config.js'],
 'tests/integration/library/presence.test.js': ['src/server/library/presence.js', 'src/server/library/repository.js'],
 'tests/integration/library/removal.test.js': ['src/server/library/removal.js'],
 'tests/integration/library/renamer-core.test.js': ['src/server/library/renamer.js'],
 'tests/integration/library/routes.test.js': ['src/server/library/routes.js'],
 'tests/integration/library/scanner.test.js': ['src/server/library/scanner.js'],
 'tests/unit/account-health/faults.test.js': ['src/server/account-health/faults.js'],
 'tests/unit/account-health/human-actions.test.js': ['src/server/account-health/human-actions.js'],
 'tests/unit/account-health/probe-plan.test.js': ['src/server/account-health/probe-plan.js'],
 'tests/unit/account-health/probe-verdict.test.js': ['src/server/account-health/probe-verdict.js'],
 'tests/unit/identity/names.test.js': ['src/server/identity/names.js'],
 'tests/unit/library/naming.test.js': ['src/server/library/naming.js'],
}

mod_fns = defaultdict(list)
for r in index['rows']:
    for df in r['defs']:
        mod_fns[df.rsplit(':', 1)[0].replace('\\', '/')].append(r)

def anchors_for(row):
    blob = row['ev'] + '|' + row['loc']
    lit = set()
    for p in re.findall(r'src/[A-Za-z0-9_./-]+\.(?:js|mjs|vue)', blob):
        p = p.replace('\\', '/')
        if p in srcset:
            lit.add(p)
    tests = set(re.findall(r'tests/[A-Za-z0-9_./-]+\.(?:test|spec)\.(?:js|mjs)', blob))
    mod = set(lit)
    for t in tests:
        for m in ALIAS.get(t, []):
            if m in srcset:
                mod.add(m)
    return sorted(mod), sorted(tests)

# ---- 调度原语 ----
SCHED = re.compile(r'setInterval|setTimeout|setImmediate|cron|schedule\(')
sched_by_file = {}
for f in glob.glob('src/**/*.*', recursive=True):
    if not f.endswith(('.js', '.mjs', '.vue')):
        continue
    t = open(f, encoding='utf-8').read()
    t2 = '\n'.join(l.split('//')[0] for l in t.split('\n'))
    n = len(SCHED.findall(t2))
    if n:
        sched_by_file[f.replace('\\', '/')] = n

# ---- 统一运行期义务标记（全部 196 行同法计数） ----
DUTY = re.compile(r'自动|定期|周期|低频|持续监听|后台|运行时|调度|轮询|7天复检|启动|恢复运行|恢复后|失败后|离线|错过|节流|每7天|每次|重新参与|全量补扫')

def clause_count(text):
    if not isinstance(text, str):
        text = str(text)
    return len([p for p in re.split(r'[；。，]', text) if p.strip()])

rows_out = []
for s in sorted(R, key=int):
    row = R[s]
    rid = row['id']
    rule, rsrc, items = rule_of(rid)
    mods, tests = anchors_for(row)
    fnames, prod, prodrefs, testcalls, zero = [], 0, 0, 0, []
    for m in mods:
        for r in mod_fns.get(m, []):
            if r['name'] not in fnames:
                fnames.append(r['name'])
                prod += r['prod_calls']
                prodrefs += r['prod_refs']
                testcalls += r['test_calls']
                if r['prod_calls'] == 0:
                    zero.append(r['name'])
    test_only = [n for n in zero if fnrows[n]['test_calls'] > 0]
    sched = sum(sched_by_file.get(m, 0) for m in mods)
    duty = DUTY.findall(rule)
    shifts = sorted(set(re.findall(r'(?<![A-Za-z0-9])(B0[0-9]|B1[0-2])(?![0-9])',
                                   row['ev'] + '|' + row['plan'])))
    rows_out.append(dict(
        seq=s, id=rid, status=row['status'], cls=cls_of(row),
        rule=rule, rsrc=rsrc, rule_items=items, rule_clauses=clause_count(rule),
        plan=row['plan'], ev=row['ev'], loc=row['loc'],
        plan_clauses=clause_count(row['plan']),
        mods=mods, tests=tests, fn_count=len(fnames),
        prod=prod, prodrefs=prodrefs, testcalls=testcalls,
        zero=zero, test_only=test_only, sched=sched,
        duty_hits=len(duty), duty_words='/'.join(sorted(set(duty))),
        shifts=shifts,
    ))

# ---- 关键符号生产调用方（逐符号实测） ----
KEY = {n: dict(prod=len(callers[n]['prod']), prodref=len(callers[n]['prodref']),
               test=len(callers[n]['tests']), where=callers[n]['prod']) for n in callers}

out = io.StringIO()
P = lambda *a: print(*a, file=out)
P('=== UNIFORM MEASUREMENT SUMMARY (all 196 rows, no keyword pre-screen) ===')
P('rows=%d  status=%s  cls=%s' % (len(rows_out),
   dict(Counter(r['status'] for r in rows_out)), dict(Counter(r['cls'] for r in rows_out))))
P('cls_implemented(pre-r6)=%s' % dict(Counter(r['cls'] for r in rows_out if r['status'] == '已实现')))
P('scheduler primitive files=%d %s' % (len(sched_by_file), sched_by_file))
P('')
P('=== 196-ROW MACHINE TABLE ===')
P('seq|id|cls|status|rule_items|rule_clauses|duty|duty_words|mods|fns|prod|prodrefs|testcalls|sched|zero|test_only|shifts')
for r in rows_out:
    P('%s|%s|%s|%s|%d|%d|%d|%s|%d|%d|%d|%d|%d|%d|%s|%s|%s' % (
        r['seq'], r['id'], r['cls'], r['status'], r['rule_items'], r['rule_clauses'],
        r['duty_hits'], r['duty_words'], len(r['mods']), r['fn_count'], r['prod'],
        r['prodrefs'], r['testcalls'], r['sched'], ','.join(r['zero']),
        ','.join(r['test_only']), ','.join(r['shifts'])))
P('')
P('=== UNIFORM DUTY SIGNAL CANDIDATES (duty>0 AND sched_in_mods==0) — signal only, NOT conclusion ===')
sig = [r for r in rows_out if r['status'] == '已实现' and r['duty_hits'] > 0 and r['sched'] == 0]
P('count=%d' % len(sig))
for r in sig:
    P('  seq=%s id=%s cls=%s duty=%d[%s] mods=%d prod=%d testcalls=%d zero=[%s] test_only=[%s] shifts=[%s]'
      % (r['seq'], r['id'], r['cls'], r['duty_hits'], r['duty_words'], len(r['mods']),
         r['prod'], r['testcalls'], ','.join(r['zero']), ','.join(r['test_only']), ','.join(r['shifts'])))

# ---- 人读块：74 已实现行（逐字原文/plan/ev + 实测） ----
with open('artifacts/B03/_r6_impl_dump.out', 'w', encoding='utf-8') as fo:
    impl = [r for r in rows_out if r['status'] == '已实现']
    fo.write('=== %d IMPLEMENTED ROWS (pre-r6) — VERBATIM DUMP ===\n\n' % len(impl))
    for r in impl:
        fo.write('--- seq %s id=%s cls=%s src=%s items=%d ---\n' % (r['seq'], r['id'], r['cls'], r['rsrc'], r['rule_items']))
        fo.write('RULE: %s\n' % r['rule'])
        fo.write('MEAS: rule_clauses=%d duty=%d[%s] mods=%d fns=%d prod=%d prodrefs=%d testcalls=%d sched=%d zero=[%s] test_only=[%s] shifts=[%s]\n'
                 % (r['rule_clauses'], r['duty_hits'], r['duty_words'], len(r['mods']), r['fn_count'],
                    r['prod'], r['prodrefs'], r['testcalls'], r['sched'], ','.join(r['zero']),
                    ','.join(r['test_only']), ','.join(r['shifts'])))
        fo.write('MODS: %s\n' % ','.join(r['mods']))
        fo.write('PLAN: %s\n' % r['plan'])
        fo.write('EV  : %s\n\n' % r['ev'])

json.dump(dict(rows=rows_out, sched=sched_by_file, key=KEY,
               cls_all=dict(Counter(r['cls'] for r in rows_out)),
               cls_impl=dict(Counter(r['cls'] for r in rows_out if r['status'] == '已实现'))),
          open('artifacts/B03/_r6_exhaust.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open('artifacts/B03/_r6_exhaust.out', 'w', encoding='utf-8').write(out.getvalue())
sys.stdout.write('wrote _r6_exhaust.out (%d chars) / _r6_impl_dump.out / _r6_exhaust.json\n' % len(out.getvalue()))
sys.stdout.write('duty&sched0 signal candidates=%d  implemented=%d\n' % (len(sig), len(impl)))
