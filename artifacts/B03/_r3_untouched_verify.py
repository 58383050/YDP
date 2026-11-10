# -*- coding: utf-8 -*-
import hashlib
EXPECT = {
    'ledger/SCHEDULE.md': '23bfaaa643193c12255bdc21180636fba999f4444da099c3e7126be50b3fb537',
    'artifacts/acceptance/README.md': '863c3f877a0f04e6e732bde15fadb191bf9502e2d43378ee0630ce96035831d6',
    'tools/verify-schedule.mjs': 'b19d357cc051ced713f91df094952f33570a93cb08541fe31e2f6d32b98d9f84',
}
OUT = open('artifacts/B03/_r3_untouched_verify.out', 'w', encoding='utf-8')
for f, e in EXPECT.items():
    h = hashlib.sha256(open(f, 'rb').read()).hexdigest()
    OUT.write(f'{"MATCH" if h == e else "CHANGED"}  {h}  {f}\n')
OUT.close()
