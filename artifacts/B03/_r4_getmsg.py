# -*- coding: utf-8 -*-
import json
p = r'C:\Users\24964\.codebuddy-accounts\codeg-team\workbuddy-intl1\projects\d-program files-tools-codeg-YDP\r275-b03-fillback2.jsonl'
O = open('artifacts/B03/_r4_getmsg.out', 'w', encoding='utf-8')
def walk(x, out):
    if isinstance(x, str):
        out.append(x)
    elif isinstance(x, dict):
        for v in x.values():
            walk(v, out)
    elif isinstance(x, list):
        for v in x:
            walk(v, out)
lines = open(p, encoding='utf-8').read().splitlines()
for i, ln in enumerate(lines, 1):
    try:
        obj = json.loads(ln)
    except Exception:
        continue
    out = []
    walk(obj.get('message', obj), out)
    txt = '\n'.join(out)
    if '重点自查' in txt or '降级或补真实调用方' in txt:
        O.write('===== LINE %d type=%s =====\n' % (i, obj.get('type', '?')))
        O.write(txt)
        O.write('\n\n')
O.close()
print('done')
