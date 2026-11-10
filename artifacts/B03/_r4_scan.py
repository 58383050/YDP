# -*- coding: utf-8 -*-
# r4 扫描：导出全部 plan；导出已实现行 ev/loc；枚举 src/ 函数定义与其在 src/ 的调用点。
import json, os, re, collections
O = open('artifacts/B03/_r4_scan.out', 'w', encoding='utf-8')
def p(*a):
    print(*a, file=O)

d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
rows = {str(k): v for k, v in d['rows'].items()}
impl = {k: v for k, v in rows.items() if v['status'] == '已实现'}
unimpl = {k: v for k, v in rows.items() if v['status'] == '未实现'}

p('########## SECTION A: ALL 196 PLAN ##########')
for s in sorted(rows, key=lambda x: int(x)):
    r = rows[s]
    pl = r['plan'].replace('\r', '').replace('\n', '\\n')
    p('PLAN|' + s + '|' + r['status'] + '|' + r['id'] + '|' + pl)

p('')
p('########## SECTION B: 77 IMPLEMENTED ev/loc ##########')
for s in sorted(impl, key=lambda x: int(x)):
    r = impl[s]
    p('EV|' + s + '|' + r['id'] + '|LOC=' + r['loc'].replace('\n', '\\n'))
    p('    EV=' + r['ev'].replace('\n', '\\n'))

p('')
p('########## SECTION C: src/ function definitions & call sites ##########')
SRC = 'src'
files = []
for root, dirs, fs in os.walk(SRC):
    for fn in fs:
        if fn.endswith(('.js', '.mjs', '.ts')):
            files.append(os.path.join(root, fn).replace('\\', '/'))
texts = {}
for f in files:
    texts[f] = open(f, encoding='utf-8').read()
p('src js files: ' + str(len(files)))

# 收集所有函数式定义名（含 export function / 内部 function / export const 工厂 / 对象方法简写）
defs = collections.defaultdict(list)  # name -> [(file, line, kind)]
for f, t in texts.items():
    for i, line in enumerate(t.splitlines(), 1):
        for m in re.finditer(r'\bfunction\s+(\w+)\s*\(', line):
            defs[m.group(1)].append((f, i, 'function'))
        for m in re.finditer(r'\bexport\s+(?:const|let|var)\s+(\w+)\s*=', line):
            defs[m.group(1)].append((f, i, 'exportconst'))
        for m in re.finditer(r'\b(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|\w+)\s*=>', line):
            defs[m.group(1)].append((f, i, 'arrow'))

# 统计每个名字在 src/ 内的「调用点」：NAME( 出现且不是定义行、不是 return 对象简写
def call_sites(name):
    out = []
    pat = re.compile(r'\b' + re.escape(name) + r'\s*\(')
    defpat = re.compile(r'\bfunction\s+' + re.escape(name) + r'\s*\(')
    for f, t in texts.items():
        for i, line in enumerate(t.splitlines(), 1):
            if not pat.search(line):
                continue
            if defpat.search(line):
                continue  # 定义行，不算调用
            # export const NAME = (...) => 也是定义
            if re.search(r'\b(?:export\s+)?(?:const|let|var)\s+' + re.escape(name) + r'\s*=', line):
                continue
            out.append((f, i, line.strip()[:120]))
    return out

allnames = sorted(defs)
p('distinct function names: ' + str(len(allnames)))
zero = []
for n in allnames:
    cs = call_sites(n)
    if len(cs) == 0:
        zero.append(n)
p('')
p('---- 0-CALLER names in src/ (definition exists, no NAME( call site in src/) ----')
p('count: ' + str(len(zero)))
for n in zero:
    p(n + '  defs=' + str([(a, b) for a, b, c in defs[n]]))

p('')
p('---- ALL names with their src/ call-site counts ----')
for n in allnames:
    p(n + '|calls=' + str(len(call_sites(n))) + '|' + str([(a, b) for a, b, c in call_sites(n)][:6]))

# 导出函数的 ev 引用：对每个已实现行，找 ev 中出现的所有函数定义名
p('')
p('########## SECTION D: ev-referenced function names per implemented row ##########')
for s in sorted(impl, key=lambda x: int(x)):
    r = impl[s]
    hay = r['ev'] + ' ' + r['loc']
    hits = [n for n in allnames if re.search(r'\b' + re.escape(n) + r'\b', hay)]
    p('ROW|' + s + '|' + r['id'] + '|hits=' + ','.join(hits) + '|calls=' + ','.join(n + ':' + str(len(call_sites(n))) for n in hits))

O.close()
