# -*- coding: utf-8 -*-
"""r6 数据底座（只读实测，不改任何产品文件）
1) 196 行分类（按 02 原件来源文件归属：G / GM_F01 / GM_F02 / UI）
2) 4 条被点名行的原件 rule 原文（逐字）
3) 全 src/ 调度原语清单
4) 70 条已实现行的统一口径实测：原件运行期义务 / 锚定模块 / 调度原语 / 关键符号生产调用方
输出 _r6_data.out / _r6_data.json，供抽核表与报告引用。
"""
import json, re, os, glob, io, sys
from collections import defaultdict, Counter

RULE_DIR = '_intake/extracted/R275_D018/02_现行规则原件_已修正'
FILL = 'artifacts/B03/fill.json'
IDX = 'artifacts/B03/_r5_index.json'

d = json.load(open(FILL, encoding='utf-8'))
R = d['rows']
index = json.load(open(IDX, encoding='utf-8'))
fnrows = {r['name']: r for r in index['rows']}

# ---- 1) 原件索引：id -> (文件名, 原文(list/str), 顶层分项) ----
rule_idx = {}
file_ids = defaultdict(set)
for f in sorted(glob.glob(RULE_DIR + '/*.json')):
    obj = json.load(open(f, encoding='utf-8'))
    items = obj if isinstance(obj, list) else (obj.get('rules') or obj.get('items') or [])
    if not isinstance(items, list):
        continue
    for it in items:
        if isinstance(it, dict) and 'id' in it:
            rule_idx.setdefault(it['id'], []).append((os.path.basename(f), it))
            file_ids[os.path.basename(f)].add(it['id'])

def classify(rid):
    hits = rule_idx.get(rid, [])
    if not hits:
        return 'NOT-FOUND'
    f = hits[0][0]
    if f.startswith('GM_F01'):
        return 'GM_F01'
    if f.startswith('GM_F02'):
        return 'GM_F02'
    if 'UI' in f or 'CHOICES' in f:
        return 'UI'
    return 'G'

def rule_text(rid):
    hits = rule_idx.get(rid, [])
    if not hits:
        return ('', 'NOT-FOUND', 0)
    f, it = hits[0]
    raw = it.get('rule')
    if raw is None:
        ref = it.get('decision_ref')
        for f2, it2 in rule_idx.get(ref, []):
            if 'rule' in it2:
                raw, f = it2['rule'], f2 + '(via %s)' % ref
                break
    if raw is None:
        return (json.dumps(it, ensure_ascii=False)[:300], f + '(no rule)', 0)
    if isinstance(raw, list):
        return ('；'.join(str(x) for x in raw), f, len(raw))
    return (str(raw), f, 1)

out = io.StringIO()
P = lambda *a: print(*a, file=out)

# ---- 2) 196 行分类 ----
cls_all = Counter()
cls_impl = Counter()
for s in R:
    c = classify(R[s]['id'])
    cls_all[c] += 1
    if R[s]['status'] == '已实现':
        cls_impl[c] += 1
P('=== 196-ROW CLASS COMPOSITION (by 02 source file) ===')
P('ALL:', dict(cls_all))
P('已实现 (pre-r6, 74):', dict(cls_impl))

# ---- 3) 4 行原件逐字 ----
P('')
P('=== 4 NAMED ROWS ORIGINAL RULE (verbatim) ===')
for s in ('145', '150', '153', '575'):
    rid = R[s]['id']
    txt, src, items = rule_text(rid)
    P('--- seq %s id=%s src=%s items=%d class=%s ---' % (s, rid, src, items, classify(rid)))
    P(txt)
    P('')

# ---- 4) 全 src/ 调度原语 ----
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
P('=== SCHEDULER PRIMITIVES IN src/ (uniform full scan) ===')
P('files_with_primitives=%d' % len(sched_by_file))
for k in sorted(sched_by_file):
    P('  %s|%d' % (k, sched_by_file[k]))

json.dump(dict(cls_all=dict(cls_all), cls_impl=dict(cls_impl),
               sched=sched_by_file,
               named={s: dict(id=R[s]['id'], cls=classify(R[s]['id']),
                              rule=rule_text(R[s]['id'])[0],
                              src=rule_text(R[s]['id'])[1],
                              items=rule_text(R[s]['id'])[2]) for s in ('145', '150', '153', '575')}),
          open('artifacts/B03/_r6_data.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open('artifacts/B03/_r6_data.out', 'w', encoding='utf-8').write(out.getvalue())
sys.stdout.write('wrote _r6_data.out (%d chars); cls_all=%s cls_impl=%s sched_files=%d\n'
                 % (len(out.getvalue()), dict(cls_all), dict(cls_impl), len(sched_by_file)))
