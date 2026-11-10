# -*- coding: utf-8 -*-
# §三(b) 补证：被 23 行锚定的 6 个文件里，哪些函数有 src/ 真实调用方、哪些为 0。
import os, re, json
ROOT = 'src'
O = open('artifacts/B03/_r4_callers2.out', 'w', encoding='utf-8')
def p(*a): print(*a, file=O)

files = {}
for dp, dn, fn in os.walk(ROOT):
    for f in fn:
        if f.endswith(('.js', '.vue')):
            path = os.path.join(dp, f).replace('\\', '/')
            files[path] = open(path, encoding='utf-8').read().splitlines()

def strip_comment(line):
    i = line.find('//')
    return line if i < 0 else line[:i]

# 收集所有函数定义
defs = []
FN = re.compile(r'(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(|(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>')
for path, lines in files.items():
    for ln, line in enumerate(lines, 1):
        s = strip_comment(line)
        m = FN.search(s)
        if m:
            name = m.group(1) or m.group(2)
            defs.append((name, path, ln))

ANCHORED = ['src/server/account-health/probe-runner.js',
            'src/server/account-health/probe-plan.js',
            'src/server/identity/binding.js',
            'src/server/identity/names.js',
            'src/server/attribution/ownership.js',
            'src/server/library/renamer.js']

p('=== 6 个被锚定文件内全部函数定义 + src/ 调用方计数（非注释行）===')
p('格式 name|def@file:line|src_CALLS(NAME(...))|src_REFS(任意词)|test_CALLS')
for name, path, ln in sorted(defs, key=lambda x: (x[1], x[2])):
    if path not in ANCHORED: continue
    calls = []
    refs = []
    for p2, lines in files.items():
        for l2, line in enumerate(lines, 1):
            s = strip_comment(line)
            if p2 == path and l2 == ln: continue
            if re.search(r'\b' + re.escape(name) + r'\s*\(', s):
                calls.append(p2 + ':' + str(l2))
            if re.search(r'\b' + re.escape(name) + r'\b', s):
                refs.append(p2 + ':' + str(l2))
    tcalls = []
    tdp = 'tests'
    for dp, dn, fn in os.walk(tdp):
        for f in fn:
            if not f.endswith('.js'): continue
            tp = os.path.join(dp, f).replace('\\', '/')
            for l2, line in enumerate(open(tp, encoding='utf-8').read().splitlines(), 1):
                s = strip_comment(line)
                if re.search(r'\b' + re.escape(name) + r'\s*\(', s):
                    tcalls.append(tp + ':' + str(l2))
    p(name + '|' + path + ':' + str(ln) + '|calls=' + str(len(calls)) + '|refs=' + str(len(refs)) + '|tests=' + str(len(tcalls)))
    if calls:
        p('   SRCCALL|' + ', '.join(calls[:8]) + (' …' if len(calls) > 8 else ''))
p('')
p('=== probe-runner.js 工厂返回成员与生产引用 ===')
for p2, lines in files.items():
    for l2, line in enumerate(lines, 1):
        s = strip_comment(line)
        if 'deliverResult' in s or 'createProbeRunner' in s or 'runProbe' in s or 'checkArchivedAccounts' in s:
            p(p2 + ':' + str(l2) + '|' + s.strip()[:160])
O.close()
print('done')
