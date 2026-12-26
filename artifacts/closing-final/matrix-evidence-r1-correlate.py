import csv
import json
import pathlib
import re
from collections import Counter, defaultdict

ROOT=pathlib.Path.cwd()
OUT=ROOT/'artifacts/closing-final'
BASE='matrix-evidence-r1-'
def get(name):
    return OUT/(BASE+name)
def read(name):
    return json.loads(get(name).read_text(encoding='utf-8-sig'))
def write(name, value):
    get(name).write_text(json.dumps(value,ensure_ascii=False,indent=2), encoding='utf-8')
def exit_code(name):
    file=get(name)
    if not file.exists(): return None
    values=re.findall(r'^EXIT_CODE=(\d+)',file.read_text(encoding='utf-8-sig'),re.M)
    return int(values[-1]) if values else None
def path_of(text):
    m=re.search(r'(?:^|[\\/])((?:tests|artifacts)[\\/].+)',text or '')
    return m[1].replace('\\','/') if m else None

data=read('rows.json')
ast=read('test-spans.json')
commands=read('commands.json')
target=set(commands['node']+commands['playwright'])
cases=defaultdict(list)
node_code=exit_code('node-meta.log')
pw_code=exit_code('playwright-run.log')
event_errors=0
source=get('node.ndjson')
if source.exists():
    with source.open(encoding='utf-8-sig') as handle:
        for log_line,raw in enumerate(handle,1):
            try: event=json.loads(raw)
            except ValueError:
                event_errors+=1
                continue
            file=path_of(event.get('file'))
            if file not in target or event['type'] not in ('test:pass','test:fail'):
                continue
            if event.get('testType')=='suite' and event['type']=='test:pass':
                continue
            status=('skip' if 'skip' in event else 'todo' if 'todo' in event else
                'pass' if event['type']=='test:pass' else 'fail')
            cases[file].append({
                'name':event['name'],'line':event.get('line'),'status':status,'error':event.get('error'),
                'runner':'node','run_exit_code':node_code,'log':BASE+'node.ndjson','log_line':log_line,
            })
def collect(suites):
    for suite in suites:
        yield from suite.get('specs',[])
        yield from collect(suite.get('suites',[]))
replay_code=exit_code('playwright-replay.log')
replayed=defaultdict(dict)
for log, code in [('playwright.json',pw_code),('playwright-replay.json',replay_code)]:
    if not get(log).exists() or code is None:
        continue
    for spec in collect(read(log)['suites']):
        raw=spec['file'].replace('\\','/')
        path=raw if raw.startswith('tests/') else 'tests/e2e/'+raw
        for idx,test in enumerate(spec['tests']):
            for ridx,result in enumerate(test['results']):
                labels={'passed':'pass','failed':'fail','timedOut':'fail','interrupted':'blocked','skipped':'skip'}
                status=labels.get(result['status'],result['status'])
                if test['expectedStatus']!='passed':
                    status='expected_'+status
                observation={
                    'name':spec['title'],'line':spec['line'],'status':status,'error':result.get('error'),
                    'runner':'playwright','run_exit_code':code,'log':BASE+log,
                    'spec_id':spec['id'],'project':test['projectName'],'test_index':idx,'result_index':ridx,
                }
                if log=='playwright-replay.json':
                    replayed[path][(spec['line'],spec['title'],test['projectName'])]=observation
                else:
                    cases[path].append(observation)

for path, observations in cases.items():
    for case in observations:
        if case['runner']=='playwright' and (case['line'],case['name'],case['project']) in replayed[path]:
            case['default_viewport_replay']=replayed[path][(case['line'],case['name'],case['project'])]

manual = read('manual.json') if get('manual.json').exists() else {}
corrections = {item['id']:item['correction'] for item in read('source-corrections.json')}
SCHED={'SUP-01','SUP-02','SUP-06','SUP-11','SUP-13','REQ-D019-1','REQ-D019-2','REQ-D019-3','REQ-D019-4'}
for row in data['rows']:
    row['runs']=[]
    row['gaps']=[]
    row['files_only']=[]
    row['schedule_unchecked']=row['id'] in SCHED
    decision=manual.get(row['id'],{})
    row['manual']=decision
    row['source_corrections']=corrections.get(row['id'],[])
    if row['anchor_issues']:
        row['gaps'].append({'kind':'invalid_anchors','items':row['anchor_issues']})
    if any(item.startswith('status_mismatch') for item in row['structure_issues']):
        row['gaps'].append({'kind':'matrix_fill_status_mismatch'})
    if decision.get('disposition')=='authority_behavior_mismatch':
        row['gaps'].append({'kind':'authority_behavior_mismatch',
                            'authority':decision['authority'],'log':decision['log']})
    evidence_paths=[ref for ref in row['references']['evidence'] if ref['runner']]
    for ref in evidence_paths:
        name=ref['path']
        result=cases[name]
        if not result:
            row['gaps'].append({'kind':'not_run_or_no_test_outcome','reference':ref})
            continue
        start=ref['start']
        end=ref['end']
        spans=ast.get(name,{}).get('calls',[])
        if start:
            match=[case for case in result if case['line'] is not None and start<=case['line']<=end]
            inside=[span for span in spans if span['start']<=start<=span['end']]
            if inside:
                closest=max(inside,key=lambda span:span['start'])
                match+= [case for case in result if case['line']==closest['start']]
            confidence='anchored_case'
        else:
            initials=re.compile(r'^\s*(?:\[)?(?:'+re.escape(row['id'])+'|'+str(row['seq'] or -1)+r')(?!\d)')
            match=[case for case in result if initials.search(case['name'])]
            confidence='rule_or_seq_title'
            if not match and len(result)==1:
                match=result
                confidence='single_case_file'
        # Resolve a quoted title only within its own referenced file.
        if not match:
            token=name+(f':{start}' if start else '')
            title_pattern=re.escape(token)+r'(?:[-–—]\d+)?\s*「([^」]+)」'
            for title in re.findall(title_pattern,row['declared_evidence']):
                stem=title.strip().rstrip('…。').strip()
                exact=[case for case in result if case['name']==stem or case['name'].startswith(stem)]
                if len(exact)==1:
                    match=exact
                    confidence='quoted_title'
        # Retain per-case observations from the referenced file without claiming obligation linkage.
        if not match:
            row['files_only'].append({'ref':ref,'outcomes':Counter(case['status'] for case in result),
                                      'run_log':result[0]['log'],'candidates':result})
            row['gaps'].append({'kind':'no_local_test_assertion_link','reference':ref})
            continue
        seen=set()
        for case in match:
            unique=(case['line'],case['name'],case['status'])
            if unique in seen: continue
            seen.add(unique)
            row['runs'].append({'path':name,'match':confidence,'reference_line':start,**case})
    counts=Counter(case.get('default_viewport_replay',case)['status'] for case in row['runs'])
    node_paths=sorted({ref['path'] for ref in evidence_paths if ref['runner']=='node'})
    browser_paths=sorted({ref['path']+(f":{ref['start']}" if ref['start'] else '') for ref in evidence_paths if ref['runner']=='playwright'})
    row['replay_inputs']={'node':node_paths,'playwright':browser_paths}
    factor=decision.get('disposition')
    if factor=='non_behavior_verified':
        row['decision']=factor if not row['gaps'] else 'evidence_gap'
    elif row['matrix_status']=='不涉及':
        row['decision']='not_applicable_verified' if factor=='not_applicable_verified' else 'non_applicability_needs_basis'
    elif counts['fail']:
        row['decision']='command_failed'
        row['gaps'].append({'kind':'matched_case_failed','count':counts['fail']})
    elif any(counts[key] for key in ['blocked','skip','expected_skip','expected_fail','todo']):
        row['decision']='not_replayable' if not counts['pass'] else 'evidence_gap'
        row['gaps'].append({'kind':'skips_or_nonpass_outcomes','counts':dict(counts)})
    elif factor=='special_runtime_verified':
        row['decision']=factor if not row['gaps'] else 'evidence_gap'
    elif counts['pass']:
        row['decision']='runtime_anchor_verified' if not row['gaps'] else 'evidence_gap'
    else:
        row['decision']='evidence_gap'
        row['gaps'].append({'kind':'no_verified_run_or_non_behavior_evidence'})
data['run_exit_codes']={'node':node_code,'playwright':pw_code,'playwright_default_viewport_replay':replay_code}
data['runner_files_with_outcome']=sum(bool(entries) for entries in cases.values())
data['incomplete_or_non_json_node_events']=event_errors
data['decisions']=dict(Counter(row['decision'] for row in data['rows']))
data['gap_ids']=[row['id'] for row in data['rows'] if row['decision'] in
    ['evidence_gap','command_failed','not_replayable','non_applicability_needs_basis']]
write('linked.json',data)
write('schedule-nine.json',[r for r in data['rows'] if r['schedule_unchecked']])
write('gaps.json',[r for r in data['rows'] if r['id'] in data['gap_ids']])
print('ROWS',len(data['rows']),'OUTCOMES',data['runner_files_with_outcome'],'DECISIONS',data['decisions'],'GAPS',len(data['gap_ids']))


