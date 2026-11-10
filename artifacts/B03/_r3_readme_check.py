# -*- coding: utf-8 -*-
import hashlib, os
for f in ['artifacts/acceptance/README.md', 'README.md']:
    if os.path.isfile(f):
        print(hashlib.sha256(open(f, 'rb').read()).hexdigest(), f)
