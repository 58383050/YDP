# -*- coding: utf-8 -*-
"""r5 补充实测：统一口径（无行预筛）
1) 全 src/ 每个文件的调度原语计数（setInterval/setTimeout/setImmediate/cron/schedule(）
2) 每条已实现行：原件正文的「自主运行期义务」标记计数 + 锚定模块的调度原语数
3) 输出行数：duty>0 且 sched_in_mods==0 且带非 B03 移交 的行（559 类形状候选）
纯实测，不做任何「已核无问题」结论，供报告逐行引用。
"""
import json, re, glob

rows = json.load(open('artifacts/B03/_r5_scan.json', encoding='utf-8'))

SCHED = re.compile(r'setInterval|setTimeout|setImmediate|cron|schedule\(')
sched_by_file = {}
for f in glob.glob('src/**/*.*', recursive=True):
    if not f.endswith(('.js', '.mjs', '.vue')):
        continue
    t = open(f, encoding='utf-8').read()
    t2 = '\n'.join(l.split('//')[0] for l in t.split('\n'))  # 去行注释（保守）
    n = len(SCHED.findall(t2))
    if n:
        sched_by_file[f.replace('\\', '/')] = n

out = []
out.append('=== FILES WITH SCHEDULER PRIMITIVES (uniform full src/ scan) ===')
out.append('count=%d' % len(sched_by_file))
for k in sorted(sched_by_file):
    out.append('%s|%d' % (k, sched_by_file[k]))

DUTY = re.compile(r'自动|定期|周期|低频|持续监听|后台|运行时|调度|轮询|7天复检|启动')
out.append('')
out.append('=== ALL 75 IMPLEMENTED ROWS — UNIFORM RUNTIME-DUTY TALLY ===')
out.append('seq|id|duty_hits|duty_words|sched_in_mods|shifts|prod|testcalls|zero_n')
cand = []
for r in rows:
    if r['status'] != '已实现':
        continue
    hits = DUTY.findall(r['rule'])
    words = '/'.join(sorted(set(hits)))
    sched = sum(sched_by_file.get(m, 0) for m in r['mods'])
    other = [b for b in r['shifts'] if b != 'B03']
    out.append('%s|%s|%d|%s|%d|%s|%d|%d|%d' % (
        r['seq'], r['id'], len(hits), words, sched, ','.join(r['shifts']),
        r['prod'], r['testcalls'], len(r['zero'])))
    if len(hits) > 0 and sched == 0 and other:
        cand.append((r['seq'], r['id'], len(hits), r['shifts'], r['prod'], r['testcalls']))

out.append('')
out.append('=== 559-CLASS SHAPE CANDIDATES (duty>0 AND sched_in_mods==0 AND has non-B03 shift) ===')
out.append('count=%d' % len(cand))
for c in cand:
    out.append('%s|%s|duty=%d|shifts=%s|prod=%d|testcalls=%d' % c)

open('artifacts/B03/_r5_duty.out', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('sched files=%d  implemented=%d  shape-candidates=%d' % (
    len(sched_by_file), sum(1 for r in rows if r['status'] == '已实现'), len(cand)))
for c in cand:
    print('  CAND', c)
