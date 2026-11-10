# -*- coding: utf-8 -*-
import hashlib, os
files = [
    'artifacts/B03/fillback-second-review-r2.md',
    'artifacts/B03/fillback-first-review-r2.md',
    'artifacts/B03/fillback-fix-report-r2.md',
    'ledger/SCHEDULE.md',
    'ledger/README.md',
    'tools/verify-schedule.mjs',
    'artifacts/B03/_r3_fix.out',
    'artifacts/B03/_r3_verify.out',
    'artifacts/B03/_r3_csv_dump.out',
    'artifacts/B03/_r3_analyze.out',
    'artifacts/B03/_r3_recheck.out',
]
OUT = open('artifacts/B03/_r3_baseline_check.out', 'w', encoding='utf-8')
for f in files:
    if os.path.isfile(f):
        h = hashlib.sha256(open(f, 'rb').read()).hexdigest()
        OUT.write(f'{h}  {f}\n')
    else:
        OUT.write(f'MISSING  {f}\n')
OUT.close()
