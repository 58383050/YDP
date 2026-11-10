# -*- coding: utf-8 -*-
# 重点自查：77 条已实现行 -> ev/loc 锚定的 src 文件 -> 该文件导出/工厂返回的函数
# -> 用 grep 口径统计每个函数在 src/ 的真实调用方数量，列出 0 调用方的行。
import json, os, re, collections
O = open('artifacts/B03/_r4_callers.out', 'w', encoding='utf-8')
def p(*a):
    print(*a, file=O)

# ---- 收集 src/ 与 tests/ 全部文本文件 ----
def collect(root, exts):
    out = []
    for dp, dn, fs in os.walk(root):
        for f in fs:
            if any(f.endswith(e) for e in exts):
                out.append(os.path.join(dp, f).replace('\\', '/'))
    return out

SRC = collect('src', ('.js', '.mjs', '.vue', '.ts'))
TST = collect('tests', ('.js', '.mjs', '.vue', '.ts'))
src_text = {f: open(f, encoding='utf-8').read() for f in SRC}
tst_text = {f: open(f, encoding='utf-8').read() for f in TST}

def strip_comment(line):
    # 去掉 // 之后的内容（本工程无含 http:// 的字符串参与函数匹配的行）
    i = line.find('//')
    return line[:i] if i >= 0 else line

# ---- 定义点：模块级 export function / 工厂内 function / export const 工厂 / 箭头 ----
defs = collections.defaultdict(list)   # name -> [(file,line,kind)]
for f, t in src_text.items():
    for i, line in enumerate(t.splitlines(), 1):
        code = strip_comment(line)
        for m in re.finditer(r'\bfunction\s+(\w+)\s*\(', code):
            defs[m.group(1)].append((f, i, 'function'))
        for m in re.finditer(r'\bexport\s+(?:const|let|var)\s+(\w+)\s*=', code):
            defs[m.group(1)].append((f, i, 'export-const'))
        for m in re.finditer(r'\b(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[\w.]+)\s*=>', code):
            defs[m.group(1)].append((f, i, 'arrow'))

# ---- 调用点口径 ----
# 调用方 = src/ 内 NAME( 的出现（含 obj.NAME( 属性调用），且：
#   - 不是该名字的定义行（function NAME( / const NAME = (...)
#   - 不是纯注释行
# 另外单独统计 import { NAME } 的生产引用数，以及 tests/ 内的调用数（仅作说明）。
def is_def_line(name, code):
    if re.search(r'\bfunction\s+' + re.escape(name) + r'\s*\(', code):
        return True
    if re.search(r'\b(?:const|let|var)\s+' + re.escape(name) + r'\s*=', code):
        return True
    return False

def src_calls(name):
    out = []
    pat = re.compile(r'\b' + re.escape(name) + r'\s*\(')
    for f, t in src_text.items():
        for i, line in enumerate(t.splitlines(), 1):
            code = strip_comment(line)
            if not pat.search(code):
                continue
            if is_def_line(name, code):
                continue
            out.append((f, i, code.strip()[:130]))
    return out

def src_imports(name):
    out = []
    for f, t in src_text.items():
        for i, line in enumerate(t.splitlines(), 1):
            code = strip_comment(line)
            if re.search(r'\bimport\b', code) and re.search(r'\b' + re.escape(name) + r'\b', code):
                out.append((f, i))
    return out

def tst_calls(name):
    out = []
    pat = re.compile(r'\b' + re.escape(name) + r'\s*\(')
    for f, t in tst_text.items():
        for i, line in enumerate(t.splitlines(), 1):
            code = strip_comment(line)
            if pat.search(code) and not is_def_line(name, code):
                out.append((f, i))
    return out

# ---- 每个 src 文件的「公开面函数」：export 函数 + 工厂 return {...} 里的方法名 ----
def public_fns(file):
    t = src_text.get(file, '')
    names = set()
    for i, line in enumerate(t.splitlines(), 1):
        code = strip_comment(line)
        for m in re.finditer(r'\bexport\s+(?:async\s+)?function\s+(\w+)\s*\(', code):
            names.add(m.group(1))
        for m in re.finditer(r'\bexport\s+(?:const|let|var)\s+(\w+)\s*=', code):
            names.add(m.group(1))
        # 工厂 return { a, b, c } / return { a: ..., }
        if re.search(r'\breturn\s*\{', code):
            for m in re.finditer(r'(\w+)\s*(?::|,|\})', code):
                names.add(m.group(1))
    return {n for n in names if n in defs}

# ---- 77 行映射 ----
d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
rows = {str(k): v for k, v in d['rows'].items()}
impl = {k: v for k, v in rows.items() if v['status'] == '已实现'}
ANCH = re.compile(r'src/[A-Za-z0-9_./-]+\.(?:js|mjs|vue|ts)')

p('=== TABLE: 77 implemented rows -> anchored src files -> public fns -> src/ caller counts ===')
p('format: seq|id|anchored .js files|public functions with src_calls count|MIN|0-caller?')
flagged = []
for s in sorted(impl, key=lambda x: int(x)):
    r = impl[s]
    hay = r['loc'] + ' ' + r['ev']
    files = sorted(set(m.group(0) for m in ANCH.finditer(hay)))
    jsfiles = [f for f in files if f in src_text]
    fninfo = []
    for f in jsfiles:
        for n in sorted(public_fns(f)):
            c = len(src_calls(n))
            im = len(src_imports(n))
            tc = len(tst_calls(n))
            fninfo.append((n, c, im, tc, f))
    mins = min([x[1] for x in fninfo], default=-1)
    zero = [x for x in fninfo if x[1] == 0]
    is0 = len(zero) > 0
    if is0:
        flagged.append((s, r['id'], zero, fninfo))
    p('ROW|' + s + '|' + r['id'] + '|files=' + ','.join(jsfiles) +
      '|fns=' + ';'.join(n + ':' + str(c) + '/imp' + str(im) + '/tst' + str(tc) for n, c, im, tc, f in fninfo) +
      '|MIN=' + str(mins) + '|ZERO=' + str(is0))

p('')
p('=== FLAGGED ROWS (any anchored public fn has 0 src/ callers) ===')
p('count: ' + str(len(flagged)))
for s, rid, zero, fninfo in flagged:
    p('FLAG|' + s + '|' + rid + '|zero=' + ','.join(n + '(' + f + ' imp' + str(im) + ' tst' + str(tc) + ')' for n, c, im, tc, f in zero))

p('')
p('=== 0-caller function inventory in src/ (module-level exported + factory-returned) ===')
allzero = []
for n in sorted(defs):
    c = len(src_calls(n))
    if c == 0:
        allzero.append(n)
        p('ZEROFN|' + n + '|defs=' + str([(a, b) for a, b, k in defs[n]]) +
          '|imports=' + str(len(src_imports(n))) + '|tests_calls=' + str(len(tst_calls(n))))
p('ZEROFN count: ' + str(len(allzero)))

p('')
p('=== checkArchivedAccounts special ===')
for n in ('checkArchivedAccounts', 'createProbeRunner', 'runProbe', 'deliverResult',
          'deriveBackupDir', 'createPathConfig', 'commitRoot', 'listArtistPanel'):
    p(n + '|src_calls=' + str(len(src_calls(n))) + '|src_imports=' + str(len(src_imports(n))) +
      '|tests_calls=' + str(len(tst_calls(n))) + '|' + str([(a, b) for a, b, c in src_calls(n)][:8]))
O.close()
