# -*- coding: utf-8 -*-
# 对 24 个 zero-call 函数，列出 src/ 中所有非定义、非注释的引用行，判定真实接线方式。
import os, re
O = open('artifacts/B03/_r4_refs.out', 'w', encoding='utf-8')
def p(*a):
    print(*a, file=O)

def collect(root, exts):
    out = []
    for dp, dn, fs in os.walk(root):
        for f in fs:
            if any(f.endswith(e) for e in exts):
                out.append(os.path.join(dp, f).replace('\\', '/'))
    return out
SRC = collect('src', ('.js', '.mjs', '.vue', '.ts'))
src_text = {f: open(f, encoding='utf-8').read() for f in SRC}

ZERO = ['applyArtistNames', 'autoAssociate', 'checkArchivedAccounts', 'confirmArtist',
        'cumulativeCheckDays', 'effectiveOwnership', 'falsifyAlias', 'handle', 'httpGet',
        'membershipOf', 'mergeArtistFolders', 'planAfterCatchup', 'publishPanel',
        'publishReview', 'registerArtist', 'renameArtist', 'renameArtistFolder',
        'resolveArchiveTarget', 'resolveMainSource', 'restoreAlias', 'runProbe',
        'societyWorksForArtist', 'sourceProjection', 'togglePanel']

def strip_comment(line):
    i = line.find('//')
    return line[:i] if i >= 0 else line

for n in ZERO:
    pat = re.compile(r'\b' + re.escape(n) + r'\b')
    p('===== ' + n + ' =====')
    hits = []
    for f, t in src_text.items():
        for i, line in enumerate(t.splitlines(), 1):
            code = strip_comment(line)
            if not pat.search(code):
                continue
            isdef = bool(re.search(r'\bfunction\s+' + re.escape(n) + r'\s*\(', code) or
                         re.search(r'\b(?:const|let|var)\s+' + re.escape(n) + r'\s*=', code))
            call = bool(re.search(r'\b' + re.escape(n) + r'\s*\(', code))
            tag = 'DEF' if isdef else ('CALL' if call else 'VALUE-REF')
            hits.append((f, i, tag, code.strip()[:150]))
    for f, i, tag, code in hits:
        p('  ' + tag + '|' + f + ':' + str(i) + '|' + code)
    p('  TOTAL refs(non-comment)=' + str(len(hits)))
O.close()
print('done')
