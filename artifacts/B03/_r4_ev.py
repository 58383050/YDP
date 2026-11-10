# -*- coding: utf-8 -*-
import json
O = open('artifacts/B03/_r4_ev.out', 'w', encoding='utf-8')
d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
rows = {str(k): v for k, v in d['rows'].items()}
for s in ('159', '160', '165', '168', '560', '579', '555'):
    r = rows[s]
    print('=== seq ' + s + ' ' + r['id'] + ' status=' + r['status'], file=O)
    print('EV|' + r['ev'], file=O)
    print('', file=O)
O.close()
print('done')
