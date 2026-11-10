# -*- coding: utf-8 -*-
"""
r5 全量索引：不带关键词先验，枚举 src/ 全部函数/方法定义，
逐符号统计 src/ 内生产调用点（NAME( / .NAME(）与 tests/ 内测试调用点。
排除：定义行本身、注释、JS 关键字。
输出 _r5_index.out。
"""
import os, re, glob, json
from collections import defaultdict

SRC = sorted(glob.glob('src/**/*.js', recursive=True) +
             glob.glob('src/**/*.mjs', recursive=True) +
             glob.glob('src/**/*.vue', recursive=True))
TST = sorted(glob.glob('tests/**/*.js', recursive=True) +
             glob.glob('tests/**/*.mjs', recursive=True))

KW = set('''if for while switch catch function return typeof new delete void in of do else try
finally class extends super this await async yield throw case default var let const export
import from as get set constructor null true false undefined instanceof break continue
debugger with static implements interface package private protected public enum typeof
Object Array String Number Boolean Math JSON Promise Date RegExp Error Map Set Symbol'''.split())

def clean_lines(path):
    """返回等长行表：去掉行注释、块注释内容、字符串字面量内的伪调用。"""
    txt = open(path, encoding='utf-8').read()
    out = []
    in_block = False
    for ln in txt.split('\n'):
        s = ln
        # 去块注释（跨行）
        if in_block:
            e = s.find('*/')
            if e < 0:
                out.append(''); continue
            s = s[e+2:]; in_block = False
        while '/*' in s:
            a = s.find('/*'); b = s.find('*/', a+2)
            if b < 0:
                s = s[:a]; in_block = True; break
            s = s[:a] + s[b+2:]
        # 去行注释
        c = s.find('//')
        if c >= 0:
            s = s[:c]
        # 去字符串字面量（避免把 'NAME(' 当调用）
        s = re.sub(r"'(?:[^'\\]|\\.)*'", "''", s)
        s = re.sub(r'"(?:[^"\\]|\\.)*"', '""', s)
        s = re.sub(r'`(?:[^`\\]|\\.)*`', '``', s)
        out.append(s)
    return out

# 1) 定义抽取
def_re = [
    # export [async] function NAME(  /  [async] function NAME(
    (re.compile(r'\b(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\('), 'function'),
    # export const NAME = (...) =>   /  const NAME = async (...) =>
    (re.compile(r'\b(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>'), 'arrow'),
    # export const NAME = function(
    (re.compile(r'\b(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\b'), 'fnexpr'),
    # 对象/类方法简写  NAME(...) {
    (re.compile(r'^\s*(?:async\s+)?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{'), 'method'),
    # 对象箭头属性 NAME: (...) =>
    (re.compile(r'^\s*([A-Za-z_$][\w$]*)\s*:\s*(?:async\s*)?\([^)]*\)\s*=>'), 'objarrow'),
]

defs = []            # dict: name,file,line,kind,text
def_lines = set()    # (file, line_index_1based)
for f in SRC:
    lines = clean_lines(f)
    for i, s in enumerate(lines, 1):
        for rx, kind in def_re:
            m = rx.search(s)
            if m:
                name = m.group(1)
                if name in KW:
                    continue
                defs.append(dict(name=name, file=f, line=i, kind=kind, text=s.strip()[:120]))
                def_lines.add((f, i))
                break   # 一行只取一个定义

# 合并同名定义（多行/多文件）
by_name = defaultdict(list)
for d in defs:
    by_name[d['name']].append(d)

def call_sites(name, files_clean, exclude_lines):
    """统计 name( 或 .name( 调用点，排除定义行。"""
    rx = re.compile(r'(?<![A-Za-z0-9_$])' + re.escape(name) + r'\s*\(')
    n = 0
    where = []
    for f, lines in files_clean.items():
        for i, s in enumerate(lines, 1):
            if (f, i) in exclude_lines:
                continue
            c = len(rx.findall(s))
            if c:
                n += c
                where.append('%s:%d' % (f, i))
    return n, where

def ref_sites(name, files_clean, exclude_lines):
    """统计作为值被引用（import / 返回对象 / 传参），不含 ( 。"""
    rx = re.compile(r'(?<![A-Za-z0-9_$])' + re.escape(name) + r'\b(?!\s*\()')
    n = 0
    for f, lines in files_clean.items():
        for i, s in enumerate(lines, 1):
            if (f, i) in exclude_lines:
                continue
            n += len(rx.findall(s))
    return n

src_clean = {f: clean_lines(f) for f in SRC}
tst_clean = {f: clean_lines(f) for f in TST}

# 该名字的所有定义行（排除用）
rows = []
for name in sorted(by_name):
    dl = set((d['file'], d['line']) for d in by_name[name])
    kinds = sorted(set(d['kind'] for d in by_name[name]))
    is_exported = any('export ' in d['text'] or d['text'].startswith('export') for d in by_name[name])
    pc, pw = call_sites(name, src_clean, dl)
    tc, tw = call_sites(name, tst_clean, set())
    pr = ref_sites(name, src_clean, dl)
    rows.append(dict(name=name, kinds=kinds, exported=is_exported,
                     defs=['%s:%d' % (d['file'], d['line']) for d in by_name[name]],
                     prod_calls=pc, prod_refs=pr, test_calls=tc,
                     prod_where=pw[:8]))

print('=== INDEX SUMMARY ===')
print('src files =', len(SRC), '| test files =', len(TST))
print('definitions =', len(defs), '| unique names =', len(rows))
# 真实模块级 0 生产调用方（排除 method/objarrow 的 Vue/对象方法假阳性）
module_zero = [r for r in rows if r['prod_calls'] == 0
               and any(k in ('function', 'arrow', 'fnexpr') for k in r['kinds'])]
print('module-level / factory-level 0-production-caller symbols =', len(module_zero))
print('  names =', ','.join(r['name'] for r in module_zero))
print('all 0-production-caller symbols (incl. methods) =',
      len([r for r in rows if r['prod_calls'] == 0]))
print()
print('=== FULL FUNCTION TABLE ===')
print('name|kinds|exported|defs|prod_calls|prod_refs|test_calls|prod_where')
for r in rows:
    print('%s|%s|%s|%s|%d|%d|%d|%s' % (
        r['name'], ','.join(r['kinds']), int(r['exported']),
        ';'.join(r['defs']), r['prod_calls'], r['prod_refs'], r['test_calls'],
        ','.join(r['prod_where'])))
print()
print('=== PER-MODULE SUMMARY (src/server/**) ===')
mod = defaultdict(lambda: dict(fns=[], prod=0, zero=[]))
for r in rows:
    for d in by_name[r['name']]:
        m = d['file']
        fns = mod[m]['fns']
        if r['name'] not in fns:
            fns.append(r['name'])
        if r['prod_calls'] == 0 and r['name'] not in mod[m]['zero']:
            mod[m]['zero'].append(r['name'])
        mod[m]['prod'] += r['prod_calls']
for m in sorted(mod):
    print('MOD|%s|fns=%d|prod=%d|zero=[%s]' % (
        m, len(mod[m]['fns']), mod[m]['prod'], ','.join(mod[m]['zero'])))

json.dump(dict(rows=rows, src=SRC, tst=TST), open('artifacts/B03/_r5_index.json', 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)
