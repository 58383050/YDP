# -*- coding: utf-8 -*-
import subprocess, hashlib
for path in ('artifacts/B03/fill.json', 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'):
    r = subprocess.run(['git', 'show', 'HEAD:' + path], capture_output=True)
    h = hashlib.sha256(r.stdout).hexdigest() if r.returncode == 0 else 'ERR'
    print(path, r.returncode, len(r.stdout), h)
