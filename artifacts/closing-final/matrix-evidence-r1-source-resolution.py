import json
import pathlib
import re
from collections import defaultdict

root=pathlib.Path.cwd()
out=root/'artifacts/closing-final'
base='matrix-evidence-r1-'
rows=json.loads((out/(base+'rows.json')).read_text(encoding='utf8'))['rows']
candidates=defaultdict(list)
for file in (root/'src').rglob('*'):
    if file.is_file() and file.suffix in {'.js','.mjs','.css','.vue','.json','.sql'}:
        candidates[file.name].append(file.relative_to(root).as_posix())
short=re.compile(r'`(?P<path>[\w./-]+?\.(?:vue|js|mjs|json|css|sql))(?::(?P<lo>\d+)(?:[-–—](?P<hi>\d+))?)?`')
results={}
for row in rows:
    if 'implemented_without_valid_loc' not in row['structure_issues']:
        continue
    refs=[]
    for m in short.finditer(row['declared_implementation']):
        bare=m['path']
        matching=[file for file in candidates[pathlib.Path(bare).name] if file.endswith('/'+bare)]
        start=int(m['lo']) if m['lo'] else None
        end=int(m['hi']) if m['hi'] else start
        hit=[]
        for rel in matching:
            lines=(root/rel).read_text(encoding='utf-8-sig').splitlines()
            exact=lines[start-1:end] if start and end<=len(lines) else []
            if len(matching)==1 or exact:
                hit.append({'path':rel,'line_count':len(lines),'anchor_sample':exact[:2]})
        refs.append({'raw':m.group(),'start':start,'end':end,'candidates':hit})
    results[row['id']]=refs
(out/(base+'source-resolution.json')).write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
print('rows',len(results),'unique_refs',sum(len(a['candidates'])==1 for refs in results.values() for a in refs))
