# -*- coding: utf-8 -*-
# r4 数据收口：基线哈希、三处目标行逐字、CSV 结构/GM 行核查、修正后的 0 调用方清单。
import json, os, re, collections, hashlib
O = open('artifacts/B03/_r4_final.out', 'w', encoding='utf-8')
def p(*a):
    print(*a, file=O)

def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()

# ---------- 基线哈希 ----------
p('=== BASELINE HASHES (full 64-hex) ===')
for f in ['artifacts/B03/fill.json',
          'artifacts/acceptance/G_需求到新实现_验收矩阵.csv',
          'artifacts/B03/fillback-fix-report-r3.md',
          'artifacts/B03/fillback-second-review-r3.md']:
    p(os.path.basename(f) + '|' + sha(f))

# ---------- 三处目标行逐字 ----------
d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
rows = {str(k): v for k, v in d['rows'].items()}
p('')
p('=== TARGET ROWS VERBATIM ===')
p('rows=' + str(len(rows)) + ' notes=' + str(len(d['notes'])))
p('status_dist=' + str(dict(collections.Counter(v['status'] for v in rows.values()))))
for s in ('555', '560', '579'):
    r = rows[s]
    p('--- seq ' + s + ' id=' + r['id'] + ' status=' + r['status'])
    p('LOC|' + r['loc'])
    p('PLAN|' + r['plan'])
    p('EV|' + r['ev'])
p('')
p('notes[0]|' + d['notes'][0])
p('notes[19]|' + d['notes'][19])
p('notes[20]|' + d['notes'][20])

# ---------- CSV 结构 + GM 行核查 ----------
csv_path = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
raw = open(csv_path, 'rb').read()
text = raw.decode('utf-8-sig')
p('')
p('=== CSV STRUCTURE & GM-ROW CHECK ===')
p('BOM=' + str(raw[:3] == b'\xef\xbb\xbf'))
crlf = raw.count(b'\r\n')
bare_lf = raw.count(b'\n') - crlf
p('lines(text splitlines)=' + str(len(text.splitlines())))
p('CRLF=' + str(crlf) + ' bareLF=' + str(bare_lf))
p('has_doublequote=' + str('"' in text))
lines = text.splitlines()
colcounts = collections.Counter(len(ln.split(',')) for ln in lines)
p('column_counts=' + str(dict(colcounts)))
# 规则ID 在第 1 列
ids = [ln.split(',')[0] for ln in lines]
gm_rows = [(i + 1, ln.split(',')[0]) for i, ln in enumerate(lines) if 'GM-' in ln.split(',')[0]]
p('CSV rows whose col1 contains GM- : ' + str(len(gm_rows)))
# 任一列出现 GM-239 / GM-172
for key in ('GM-239', 'GM-172', 'GM-170'):
    hits = [(i + 1, ln.split(',')[0]) for i, ln in enumerate(lines) if key in ln]
    p('CSV lines containing ' + key + ': ' + str(hits))
# 内容关键词行（归档/备份/图库位置）——看是否存在对应 G-CAND 行
for kw in ('归档时长', '取消归档', '备份目录', '备份记录', '图库位置'):
    hits = [(i + 1, ln.split(',')[0]) for i, ln in enumerate(lines) if kw in ln]
    p('CSV kw ' + kw + ': ' + str(hits[:12]))
# 状态列（第 10 列）
st = collections.Counter(ln.split(',')[9].strip() if len(ln.split(',')) >= 10 else '?' for ln in lines[1:])
p('status_col_dist=' + str(dict(st)))
ticked = [(i + 1, ln.split(',')[0]) for i, ln in enumerate(lines[1:], 1)
          if len(ln.split(',')) >= 10 and ln.split(',')[9].strip() in ('已实现', '已验收', '已实现已验收')]
p('ticked_rows=' + str(len(ticked)))

# ---------- 修正后的调用方统计 ----------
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
    i = line.find('//')
    return line[:i] if i >= 0 else line

# 定义点：区分 function / 常量
defs = collections.defaultdict(list)  # name -> [(file,line,kind)]
for f, t in src_text.items():
    for i, line in enumerate(t.splitlines(), 1):
        code = strip_comment(line)
        for m in re.finditer(r'\bfunction\s+(\w+)\s*\(', code):
            defs[m.group(1)].append((f, i, 'function'))
        # 箭头函数 const NAME = (...) => / const NAME = async (...) =>
        for m in re.finditer(r'\b(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[\w]+)\s*=>', code):
            defs[m.group(1)].append((f, i, 'function'))
        # 纯常量 const NAME = <literal/obj/array> （非箭头、非 function）
        for m in re.finditer(r'\b(?:const|let|var)\s+(\w+)\s*=\s*(?![^(]*=>)', code):
            nm = m.group(1)
            if not any(dd[0] == f and dd[1] == i for dd in defs[nm]):
                defs[nm].append((f, i, 'constant'))

kind_of = {}
for n, ds in defs.items():
    kinds = set(k for _, _, k in ds)
    kind_of[n] = 'function' if 'function' in kinds else 'constant'

def is_def_line(name, code):
    if re.search(r'\bfunction\s+' + re.escape(name) + r'\s*\(', code):
        return True
    if re.search(r'\b(?:const|let|var)\s+' + re.escape(name) + r'\s*=', code):
        return True
    return False

def count_in(texts, name, mode):
    n = 0
    pat_call = re.compile(r'\b' + re.escape(name) + r'\s*\(')
    pat_word = re.compile(r'\b' + re.escape(name) + r'\b')
    for f, t in texts.items():
        for line in t.splitlines():
            code = strip_comment(line)
            if is_def_line(name, code):
                continue
            if mode == 'call' and pat_call.search(code):
                n += 1
            elif mode == 'ref' and pat_word.search(code):
                n += 1
            elif mode == 'import' and re.search(r'\bimport\b', code) and pat_word.search(code):
                n += 1
    return n

p('')
p('=== 0-CALLER FUNCTION INVENTORY (corrected: constants excluded; refs counted) ===')
p('format: name|kind|src_calls|src_refs|src_imports|test_calls|defs')
fn_zero = []
all_fn = []
for n in sorted(defs):
    if kind_of[n] != 'function':
        continue
    all_fn.append(n)
    c = count_in(src_text, n, 'call')
    ref = count_in(src_text, n, 'ref')
    imp = count_in(src_text, n, 'import')
    tc = count_in(tst_text, n, 'call')
    ds = [(a, b) for a, b, k in defs[n]]
    if c == 0:
        fn_zero.append(n)
        p('ZERO|' + n + '|function|calls=' + str(c) + '|refs=' + str(ref) +
          '|imports=' + str(imp) + '|tests=' + str(tc) + '|defs=' + str(ds))
p('total_functions=' + str(len(all_fn)) + ' zero_caller_functions=' + str(len(fn_zero)))
p('zero_caller_names=' + ','.join(fn_zero))
# 常量单列（说明是常量误报，不计公开面）
consts = [n for n in sorted(defs) if kind_of[n] == 'constant' and count_in(src_text, n, 'call') == 0]
p('')
p('=== CONSTANTS with 0 NAME( call sites (NOT public surfaces / regex artifacts) ===')
p('count=' + str(len(consts)))
p(','.join(consts))

# ---------- 77 行 → 锚定文件 → 公开面函数 → 真实调用方 ----------
impl = {k: v for k, v in rows.items() if v['status'] == '已实现'}
ANCH = re.compile(r'src/[A-Za-z0-9_./-]+\.(?:js|mjs|vue|ts)')
def public_fns(file):
    t = src_text.get(file, '')
    names = set()
    for line in t.splitlines():
        code = strip_comment(line)
        for m in re.finditer(r'\bexport\s+(?:async\s+)?function\s+(\w+)\s*\(', code):
            names.add(m.group(1))
        for m in re.finditer(r'\bexport\s+(?:const|let|var)\s+(\w+)\s*=', code):
            names.add(m.group(1))
        if re.search(r'\breturn\s*\{', code):
            for m in re.finditer(r'(\w+)\s*(?::|,|\})', code):
                names.add(m.group(1))
    return {n for n in names if kind_of.get(n) == 'function'}

p('')
p('=== 77 IMPLEMENTED ROWS -> anchored public fns with zero callers ===')
p('format: seq|id|anchored files|zero-caller fns (among that file public fns)')
flagged = []
for s in sorted(impl, key=lambda x: int(x)):
    r = impl[s]
    hay = r['loc'] + ' ' + r['ev']
    files = sorted(set(m.group(0) for m in ANCH.finditer(hay)) & set(src_text.keys()))
    zs = []
    for f in files:
        for n in sorted(public_fns(f)):
            if count_in(src_text, n, 'call') == 0:
                zs.append(n + '@' + f.split('/')[-1])
    if zs:
        flagged.append((s, r['id'], zs, files))
        p('ROW|' + s + '|' + r['id'] + '|' + ','.join(f.split('/')[-1] for f in files) + '|' + ','.join(zs))
p('flagged_rows=' + str(len(flagged)))
O.close()
print('done')
