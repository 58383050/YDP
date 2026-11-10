# -*- coding: utf-8 -*-
# 独立复核：打印改动后关键行原文（UTF-8 自写文件，避开 PowerShell 管道转码）。
import json
OUT = open('artifacts/B03/_r3_verify.out', 'w', encoding='utf-8')
def p(*a):
    print(*a, file=OUT)

d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
r = d['rows']
for s in ['158', '166']:
    p(f'==== seq {s} | {r[s]["id"]} | {r[s]["status"]} ====')
    p(f'  loc : {r[s]["loc"]}')
    p(f'  plan: {r[s]["plan"]}')
    p(f'  ev  : {r[s]["ev"]}')
p('')
p('==== plan 判定句删除抽样 ====')
for s in ['3', '45', '551', '555', '587', '1019', '1028']:
    p(f'seq {s} | {r[s]["status"]} | plan: {r[s]["plan"]}')
p('')
p('==== ev 纯事实化抽样 ====')
for s in ['552', '555', '558', '564', '587', '1019', '542', '144']:
    p(f'seq {s} | ev: {r[s]["ev"]}')
p('')
p('==== notes 末尾三条 ====')
for i in (0, 19, 20):
    p(f'notes[{i}]: {d["notes"][i]}')
OUT.close()
