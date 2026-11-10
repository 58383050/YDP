# -*- coding: utf-8 -*-
"""r6 调用链核对（要求 2）：对 10 个指定符号逐个实算生产调用方，写明文件:行。
不使用「模块汇总调用数」——逐符号、逐调用点，附该行文本以便回查。
清理行注释/块注释/字符串字面量，排除定义行本身；生产=src/，测试=tests/。
输出 _r6_callers.out / _r6_callers.json。
"""
import glob, re, json, io, sys
from collections import defaultdict

SRC = sorted(glob.glob('src/**/*.js', recursive=True) +
             glob.glob('src/**/*.mjs', recursive=True) +
             glob.glob('src/**/*.vue', recursive=True))
TST = sorted(glob.glob('tests/**/*.js', recursive=True) +
             glob.glob('tests/**/*.mjs', recursive=True))

SYMBOLS = ['runProbe', 'checkArchivedAccounts', 'planAfterCatchup', 'scan',
           'verifyPresence', 'restoreAccount', 'autoAssociate', 'mergeArtistFolders',
           'setArtistSelection', 'requestArchive']

def clean(path):
    txt = open(path, encoding='utf-8').read()
    out, in_block = [], False
    for ln in txt.split('\n'):
        s = ln
        if in_block:
            e = s.find('*/')
            if e < 0:
                out.append(''); continue
            s = s[e + 2:]; in_block = False
        while '/*' in s:
            a = s.find('/*'); b = s.find('*/', a + 2)
            if b < 0:
                s = s[:a]; in_block = True; break
            s = s[:a] + s[b + 2:]
        c = s.find('//')
        if c >= 0:
            s = s[:c]
        s = re.sub(r"'(?:[^'\\]|\\.)*'", "''", s)
        s = re.sub(r'"(?:[^"\\]|\\.)*"', '""', s)
        s = re.sub(r'`(?:[^`\\]|\\.)*`', '``', s)
        out.append(s)
    return out

# 定义行识别（用于排除）
DEF = [
    re.compile(r'\b(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\('),
    re.compile(r'\b(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>'),
    re.compile(r'\b(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?function\b'),
    re.compile(r'^\s*(?:async\s+)?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{'),
    re.compile(r'^\s*([A-Za-z_$][\w$]*)\s*:\s*(?:async\s*)?\([^)]*\)\s*=>'),
]

def def_names(line):
    for rx in DEF:
        m = rx.search(line)
        if m:
            return m.group(1)
    return None

src_clean = {f: clean(f) for f in SRC}
tst_clean = {f: clean(f) for f in TST}
# 归一化（正斜杠）行表，供回查行文本用
src_norm = {f.replace('\\', '/'): lines for f, lines in src_clean.items()}

out = io.StringIO()
P = lambda *a: print(*a, file=out)
result = {}

P('=== PER-SYMBOL PRODUCTION CALLER AUDIT (r6, requirement 2) ===')
P('src files=%d  test files=%d  symbols=%d' % (len(SRC), len(TST), len(SYMBOLS)))
P('method: per-symbol call regex (?<![A-Za-z0-9_$])NAME\\s*\\( ; definition lines excluded; comments/strings stripped')
P('')

for name in SYMBOLS:
    call = re.compile(r'(?<![A-Za-z0-9_$])' + re.escape(name) + r'\s*\(')
    ref = re.compile(r'(?<![A-Za-z0-9_$])' + re.escape(name) + r'\b(?!\s*\()')
    prod, prodref, tests, defs = [], [], [], []
    for f, lines in src_clean.items():
        for i, s in enumerate(lines, 1):
            dn = def_names(s)
            for m in call.finditer(s):
                # 定义行上的 NAME( 是定义本身，不是调用；排除
                if dn == name:
                    continue
                prod.append('%s:%d' % (f.replace('\\', '/'), i))
            for m in ref.finditer(s):
                if dn == name:
                    continue
                prodref.append('%s:%d' % (f.replace('\\', '/'), i))
            if dn == name:
                defs.append('%s:%d' % (f.replace('\\', '/'), i))
    for f, lines in tst_clean.items():
        for i, s in enumerate(lines, 1):
            for m in call.finditer(s):
                tests.append('%s:%d' % (f.replace('\\', '/'), i))
    result[name] = dict(prod=prod, prodref=prodref, tests=tests, defs=defs)
    P('--- %s ---' % name)
    P('  definitions       : %s' % (', '.join(defs) or '(none in src/)'))
    P('  PROD callers      : %d  %s' % (len(prod), ', '.join(prod) or '(none)'))
    P('  PROD refs (no ()): %d  %s' % (len(prodref), ', '.join(prodref[:12]) or '(none)'))
    P('  TEST callers      : %d' % len(tests))
    # 附生产调用点行文本，便于回查确为真实调用
    for w in prod:
        f, ln = w.rsplit(':', 1)
        P('     @ %s  | %s' % (w, src_norm[f][int(ln) - 1].strip()[:100]))
    P('')

# 汇总表（10 符号逐个实算，不是模块汇总）
P('=== SUMMARY TABLE (per-symbol, NOT module-aggregated) ===')
P('symbol|prod_callers|prod_refs|test_callers|defs_in_src')
for name in SYMBOLS:
    r = result[name]
    P('%s|%d|%d|%d|%d' % (name, len(r['prod']), len(r['prodref']), len(r['tests']), len(r['defs'])))

open('artifacts/B03/_r6_callers.out', 'w', encoding='utf-8').write(out.getvalue())
json.dump(result, open('artifacts/B03/_r6_callers.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
sys.stdout.write('wrote _r6_callers.out (%d chars)\n' % len(out.getvalue()))
for name in SYMBOLS:
    sys.stdout.write('  %-24s prod=%d prodref=%d test=%d\n' % (
        name, len(result[name]['prod']), len(result[name]['prodref']), len(result[name]['tests'])))
