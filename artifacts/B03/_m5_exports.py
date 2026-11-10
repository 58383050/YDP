import os
import re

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
TARGETS = [
    'src/web/artist-panel/ArtistPanel.vue',
    'src/web/artist-panel/ArtistRow.vue',
    'src/web/artist-panel/EmptyState.vue',
    'src/web/artist-panel/ExceptionFilterBar.vue',
    'src/web/artist-panel/FastScroll.vue',
    'src/web/artist-panel/OtherSourcesPopover.vue',
    'src/web/artist-panel/PanelHeader.vue',
    'src/web/artist-panel/RowStatus.vue',
    'src/web/artist-panel/SearchCandidates.vue',
    'src/web/artist-panel/SourceButtons.vue',
    'src/web/artist-panel/SourceManagerModal.vue',
    'src/web/shell/store.js',
    'src/web/shell/routes.js',
    'src/server/artist-panel/query.js',
    'src/server/artist-panel/routes.js',
]


def hits(sym, paths):
    pat = re.compile(r'(?<![A-Za-z0-9_$])' + re.escape(sym) + r'(?![A-Za-z0-9_$])')
    res = []
    for p in paths:
        for i, line in enumerate(open(p, encoding='utf-8'), 1):
            if pat.search(line):
                res.append((p, i, line.strip()))
    return res


print('| 导出符号 | 定义 | src 非定义读点 | tests 读点 | 判定 |')
print('|---|---|---:|---:|---|')
for f in TARGETS:
    for i, line in enumerate(open(f, encoding='utf-8'), 1):
        m = re.match(r'\s*export (?:async )?(?:function|const|let) ([A-Za-z0-9_$]+)', line)
        if not m:
            continue
        sym = m.group(1)
        s = [h for h in hits(sym, SRC) if not (h[0] == f and h[1] == i)]
        t = hits(sym, TESTS)
        verdict = 'ZERO_READER' if (len(s) == 0 and len(t) == 0) else ('TEST_ONLY' if len(s) == 0 else 'PROD')
        print('| %s | %s:%d | %d | %d | %s |' % (sym, f, i, len(s), len(t), verdict))
