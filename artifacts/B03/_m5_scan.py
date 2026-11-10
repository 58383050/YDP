import os
import re
import sys

SEP = '/'


def walk(base, exts):
    out = []
    for dp, dn, fn in os.walk(base):
        dn[:] = [d for d in dn if d not in ('node_modules', '.git', 'dist')]
        for f in fn:
            if any(f.endswith(e) for e in exts):
                out.append(os.path.join(dp, f).replace(os.sep, SEP))
    return sorted(out)


SRC = walk('src', ('.js', '.vue'))
TESTS = walk('tests', ('.js', '.vue'))


def hits(sym, paths):
    pat = re.compile(r'(?<![A-Za-z0-9_$])' + re.escape(sym) + r'(?![A-Za-z0-9_$])')
    res = []
    for p in paths:
        for i, line in enumerate(open(p, encoding='utf-8'), 1):
            if pat.search(line):
                res.append((p, i, line.strip()))
    return res


def scan(sym):
    s = hits(sym, SRC)
    t = hits(sym, TESTS)
    print('### ' + sym)
    print('  src=%d tests=%d' % (len(s), len(t)))
    for p, i, l in s:
        print('    src  %s:%d  %s' % (p, i, l[:160]))
    for p, i, l in t[:4]:
        print('    test %s:%d  %s' % (p, i, l[:130]))


if __name__ == '__main__':
    for s in sys.argv[1:]:
        scan(s)
