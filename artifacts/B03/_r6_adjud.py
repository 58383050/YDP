# -*- coding: utf-8 -*-
"""逐条列出 34 个 duty 信号候选的原件逐字 + plan + 锚定实测，供人工裁定。
不带关键词先验：候选 = 统一实测中 duty>0 且 sched_in_mods==0 的已实现行，
仅作为「需逐条看原件」的队列，不是结论、也不是筛掉其他行的依据。
"""
import json, io
E = json.load(open('artifacts/B03/_r6_exhaust.json', encoding='utf-8'))
rows = E['rows']
cand = [r for r in rows if r['status'] == '已实现' and r['duty_hits'] > 0 and r['sched'] == 0]
out = io.StringIO()
P = lambda *a: print(*a, file=out)
P('candidates=%d' % len(cand))
for r in cand:
    P('=' * 96)
    P('seq=%s id=%s cls=%s src=%s items=%d' % (r['seq'], r['id'], r['cls'], r['rsrc'], r['rule_items']))
    P('RULE: %s' % r['rule'])
    P('DUTY: %d [%s]  mods=%d fns=%d prod=%d prodrefs=%d testcalls=%d sched=%d' % (
        r['duty_hits'], r['duty_words'], len(r['mods']), r['fn_count'], r['prod'],
        r['prodrefs'], r['testcalls'], r['sched']))
    P('ZERO: %s' % ','.join(r['zero']))
    P('PLAN: %s' % r['plan'])
open('artifacts/B03/_r6_adjud.out', 'w', encoding='utf-8').write(out.getvalue())
print('wrote _r6_adjud.out', len(out.getvalue()), 'chars; candidates=', len(cand))
