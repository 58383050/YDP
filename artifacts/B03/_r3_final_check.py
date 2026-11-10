# -*- coding: utf-8 -*-
import hashlib, subprocess, os, re
OUT = open('artifacts/B03/_r3_final_check.out', 'w', encoding='utf-8')
def p(*a):
    print(*a, file=OUT)

def sha(f):
    return hashlib.sha256(open(f, 'rb').read()).hexdigest()

for f in ['artifacts/B03/fill.json',
          'artifacts/acceptance/G_需求到新实现_验收矩阵.csv',
          'artifacts/B03/fillback-fix-report-r3.md']:
    p(f'{sha(f)}  {os.path.getsize(f)}  {f}')

rep = open('artifacts/B03/fillback-fix-report-r3.md', encoding='utf-8').read()
# 统计 2.2 表中 "| NNN | 维持" 行数
sec = rep.split('### 2.2')[1].split('### 2.3')[0]
rows = re.findall(r'^\| (\d+) \| (维持|改判) \|', sec, re.M)
p(f'section 2.2 table rows: {len(rows)}; distinct seq: {len(set(x[0] for x in rows))}')
p(f'  verdicts: {dict((v, sum(1 for x in rows if x[1]==v)) for v in ("维持","改判"))}')
sec3 = rep.split('### 2.3')[1].split('## 3.')[0]
rows3 = re.findall(r'^\| (\d+) \((r2|r3)\) \|', sec3, re.M)
p(f'section 2.3 table rows: {len(rows3)}; r2={sum(1 for x in rows3 if x[1]=="r2")} r3={sum(1 for x in rows3 if x[1]=="r3")}')
sections = re.findall(r'^## (\d+)\.', rep, re.M)
p(f'report sections: {sections}')

p('--- verifiers ---')
for c in [['node', 'tools/verify-schedule.mjs'],
          ['node', 'tools/verify-batch-plan.mjs'],
          ['node', 'tools/verify-batch-table.mjs', 'B03']]:
    r = subprocess.run(c, capture_output=True, text=True, encoding='utf-8', errors='replace')
    ls = [x for x in (r.stdout or '').splitlines() if x.strip()]
    p(f'{" ".join(c[1:])}: rc={r.returncode} last={ls[-1].strip() if ls else "(none)"}')

p('--- git status (src/tests/ledger/tools) ---')
r = subprocess.run(['git', 'status', '--porcelain', '--', 'src', 'tests', 'ledger', 'tools'],
                   capture_output=True, text=True, encoding='utf-8', errors='replace')
p('(empty means untouched)' if not r.stdout.strip() else r.stdout.strip())
OUT.close()
