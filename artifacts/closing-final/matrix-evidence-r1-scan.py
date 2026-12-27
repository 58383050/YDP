import csv
import hashlib
import json
import pathlib
import re
import runpy
from collections import Counter

ROOT=pathlib.Path.cwd()
HERE=ROOT/'artifacts/closing-final'
PREFIX=HERE/'matrix-evidence-r1'
SCAN=runpy.run_path('artifacts/acceptance-final/scan_stage2.py')
SCAN['main'].__globals__['OUT']=PREFIX.with_name(PREFIX.name+'-structural.json')
SCAN['main']()
struct=json.loads((PREFIX.with_name(PREFIX.name+'-structural.json')).read_text(encoding='utf-8'))
path=SCAN['MATRIX']
with path.open(encoding='utf-8-sig',newline='') as file:
    matrix=list(csv.DictReader(file))
ref=re.compile(r'(?P<path>(?:src|tests|artifacts|tools|ledger)/[\w./-]+?\.(?:mjs|js|cjs|vue|md|csv|sql|jsonl?|txt|log|tap|py|png))(?::(?P<start>\d+)(?:[-–—](?P<end>\d+))?(?P<extra>(?:/\d+(?:[-–—]\d+)?)*))?(?![\w.])')
run_patterns={
    'node': re.compile(r'(?:\.test\.(?:mjs|js|cjs)|(?:^|/)test-[^/]+\.(?:mjs|js|cjs))$'),
    'playwright': re.compile(r'\.spec\.(?:mjs|js|ts)$'),
}
rows=[]
for data, structure in zip(matrix,struct['rows'],strict=True):
    refs={}
    anchor_issues=[]
    for key, field in [('implementation','新工程实现位置'),('evidence','实际证据')]:
        refs[key]=[]
        for match in ref.finditer(data[field]):
            raw=match.groupdict()
            p=ROOT/raw['path']
            start=int(raw['start']) if raw['start'] else None
            end=int(raw['end']) if raw['end'] else start
            state='available' if p.is_file() else 'missing_path'
            if start and state=='available' and end>len(p.read_bytes().splitlines()):
                state='line_out_of_range'
            if state != 'available':
                anchor_issues.append({'field':key,'ref':match.group(),'reason':state})
            runner=next((runner for runner,pattern in run_patterns.items() if pattern.search(raw['path'])),None)
            item={'path':raw['path'],'start':start,'end':end,'runner':runner,'anchor_check':state}
            if item not in refs[key]:
                refs[key].append(item)
            for detail in (raw.get('extra') or '').split('/')[1:]:
                pieces=re.split(r'[-–—]',detail)
                lo=int(pieces[0])
                hi=int(pieces[-1])
                extra_state='available' if p.is_file() and hi<=len(p.read_bytes().splitlines()) else 'line_out_of_range'
                refs[key].append({**item,'start':lo,'end':hi,'anchor_check':extra_state})
    rows.append({
        'id':structure['id'],'record':structure['line'],'seq':structure['seq'],'batch':structure['batch'],
        'matrix_status':structure['status'],'anchor_issues':anchor_issues,'structure_issues':structure['issues'],
        'topic':data['主题'],'authority_index':data['权威规则文件'],'assertion_plan':data['验收计划'],
        'declared_implementation':data['新工程实现位置'],'declared_evidence':data['实际证据'],
        'references':refs,'decision':'pending_review','runs':[],'gaps':[],
    })
path_counts=Counter(row['id'] for row in rows)
manifest={
    'matrix_sha256':hashlib.sha256(path.read_bytes()).hexdigest(),
    'total':len(rows),'status_counts':dict(Counter(row['matrix_status'] for row in rows)),
    'duplicate_ids':[key for key,count in path_counts.items() if count!=1],
    'rows':rows,
}
def output(suffix):
    return PREFIX.with_name(PREFIX.name+'-'+suffix)
output('rows.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
commands={runner:sorted({a['path'] for row in rows for entries in row['references'].values()
    for a in entries if a['runner']==runner and a['anchor_check']!='missing_path'}) for runner in run_patterns}
output('commands.json').write_text(json.dumps(commands,ensure_ascii=False,indent=2),encoding='utf-8')
print('ROWS',len(rows),'DUPLICATES',manifest['duplicate_ids'],'RUNNERS',{k:len(v) for k,v in commands.items()})


