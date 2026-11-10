# -*- coding: utf-8 -*-
"""
r5 全量 196 行重扫（不带关键词先验）。
对每一行：
  - 从 ev/loc 推导锚定 src 模块（字面路径 + 测试文件→模块别名表）
  - 用 _r5_index.json 的逐符号实测数，汇总生产调用方数（src/ 内 NAME( / .NAME(）
  - 回 02 原件文件取该 id 的 rule 原文，机械计数「原件分项数 / plan 断言数 / ev 锚点数」
  - 记录 ev 里的 B0x 移交注记（作为二次分析信号，不用于筛掉任何行）
产出：
  _r5_scan.out     196 行机器表（每行实测数字）
  _r5_review.out   75 条已实现行的人读核对块（原文/plan/ev/实测数）
  _r5_scan.json    结构化结果（供报告生成）
"""
import json, re, os, glob
from collections import defaultdict

ROOT = 'd:/program files/tools/codeg-YDP'
FILL = 'artifacts/B03/fill.json'
IDX = 'artifacts/B03/_r5_index.json'
RULE_DIR = '_intake/extracted/R275_D018/02_现行规则原件_已修正'

d = json.load(open(FILL, encoding='utf-8'))
R = d['rows']
index = json.load(open(IDX, encoding='utf-8'))
fnrows = {r['name']: r for r in index['rows']}
srcfiles = [f.replace('\\', '/') for f in index['src']]
srcset = set(srcfiles)

# ---------- 1) 规则原文索引 ----------
rule_idx = {}
for f in sorted(glob.glob(RULE_DIR + '/*.json')):
    obj = json.load(open(f, encoding='utf-8'))
    items = obj if isinstance(obj, list) else (obj.get('rules') or obj.get('items') or [])
    if not isinstance(items, list):
        continue
    for it in items:
        if isinstance(it, dict) and 'id' in it:
            rule_idx.setdefault(it['id'], []).append((os.path.basename(f), it))

def rule_of(rid):
    """返回 (原文字符串, 来源, 顶层分项数)。F17-UI 无 rule 字段，回退到 decision_ref 的原文。
    原件 rule 可能是 str 或 list[str]（G-CAND 多项义务）；统一归一化为字符串，
    并单独给出顶层分项数（list 长度 / str 为 1），作为「原件义务数」的机械基线。"""
    hits = rule_idx.get(rid, [])
    if not hits:
        return '', 'NOT-FOUND', 0
    f, it = hits[0]
    raw, src = None, f
    if 'rule' in it:
        raw = it['rule']
    else:
        ref = it.get('decision_ref')
        if ref and ref in rule_idx:
            for f2, it2 in rule_idx[ref]:
                if 'rule' in it2:
                    raw, src = it2['rule'], '%s→%s(%s)' % (f, f2, ref)
                    break
        if raw is None:
            return json.dumps(it, ensure_ascii=False)[:200], f + '(choice,无rule字段)', 0
    if isinstance(raw, list):
        text, top = '；'.join(str(x) for x in raw), len(raw)
    elif isinstance(raw, str):
        text, top = raw, 1
    else:
        text, top = str(raw), 1
    return text, src, top

# ---------- 2) 测试文件 → src 模块别名表（确定性，显式登记） ----------
ALIAS = {
 'tests/e2e/account-buttons-interaction.spec.js': ['src/web/artist-panel/SourceButtons.vue', 'src/server/account-health/human-actions.js'],
 'tests/e2e/account-buttons-visual.spec.js': ['src/web/artist-panel/SourceButtons.vue', 'src/web/shell/theme.js'],
 'tests/integration/account-health/actions.test.js': ['src/server/account-health/human-actions.js', 'src/server/account-health/probe-runner.js'],
 'tests/integration/account-health/runner-core.test.js': ['src/server/account-health/probe-runner.js', 'src/server/account-health/probe-plan.js', 'src/server/account-health/faults.js', 'src/server/account-health/repository.js'],
 'tests/integration/account-health/runner-evidence.test.js': ['src/server/account-health/probe-runner.js', 'src/server/account-health/probe-plan.js'],
 'tests/integration/identity/binding.test.js': ['src/server/identity/binding.js'],
 'tests/integration/identity/conflicts.test.js': ['src/server/identity/conflicts.js'],
 'tests/integration/identity/names.test.js': ['src/server/identity/names.js'],
 'tests/integration/identity/repository.test.js': ['src/server/identity/repository.js', 'src/server/identity/binding.js'],
 'tests/integration/identity/routes.test.js': ['src/server/identity/routes.js'],
 'tests/integration/identity/schema-negative.test.js': ['src/server/identity/repository.js'],
 'tests/integration/library/path-config.test.js': ['src/server/library/path-config.js'],
 'tests/integration/library/presence.test.js': ['src/server/library/presence.js', 'src/server/library/repository.js'],
 'tests/integration/library/removal.test.js': ['src/server/library/removal.js'],
 'tests/integration/library/renamer-core.test.js': ['src/server/library/renamer.js'],
 'tests/integration/library/routes.test.js': ['src/server/library/routes.js'],
 'tests/integration/library/scanner.test.js': ['src/server/library/scanner.js'],
 'tests/unit/account-health/faults.test.js': ['src/server/account-health/faults.js'],
 'tests/unit/account-health/human-actions.test.js': ['src/server/account-health/human-actions.js'],
 'tests/unit/account-health/probe-plan.test.js': ['src/server/account-health/probe-plan.js'],
 'tests/unit/account-health/probe-verdict.test.js': ['src/server/account-health/probe-verdict.js'],
 'tests/unit/identity/names.test.js': ['src/server/identity/names.js'],
 'tests/unit/library/naming.test.js': ['src/server/library/naming.js'],
}

# ---------- 3) 每模块函数清单（来自索引） ----------
mod_fns = defaultdict(list)
for r in index['rows']:
    for df in r['defs']:
        m = df.rsplit(':', 1)[0].replace('\\', '/')
        mod_fns[m].append(r)

def anchors_for(row):
    blob = row['ev'] + '|' + row['loc']
    lit = set()
    for p in re.findall(r'src/[A-Za-z0-9_./-]+\.(?:js|mjs|vue)', blob):
        p = p.replace('\\', '/')
        if p in srcset:
            lit.add(p)
    nonfn = set(re.findall(r'src/[A-Za-z0-9_./-]+\.(?:sql|json)', blob))
    tests = set(re.findall(r'tests/[A-Za-z0-9_./-]+\.(?:test|spec)\.(?:js|mjs)', blob))
    mod = set(lit)
    for t in tests:
        for m in ALIAS.get(t, []):
            if m in srcset:
                mod.add(m)
    return sorted(mod), sorted(tests), sorted(nonfn)

def clause_count(text):
    """机械计数：按 [；。，] 切分的非空片段数（可复现）。兼容 list/非 str。"""
    if isinstance(text, list):
        text = '；'.join(str(x) for x in text)
    if not isinstance(text, str):
        text = str(text)
    parts = [p.strip() for p in re.split(r'[；。，]', text) if p.strip()]
    return len(parts)

def plan_clause_count(plan):
    parts = [p.strip() for p in re.split(r'[；。]', plan) if p.strip()]
    return len(parts)

rows_out = []
for s in sorted(R, key=int):
    row = R[s]
    rid = row['id']
    status = row['status']
    rule, rsrc, rule_items = rule_of(rid)
    ncl = clause_count(rule)
    pcl = plan_clause_count(row['plan'])
    mods, tests, nonfn = anchors_for(row)
    # 实测：锚定模块内函数及其生产调用方
    fnames, prod, prodrefs, testcalls, zero = [], 0, 0, 0, []
    for m in mods:
        for r in mod_fns.get(m, []):
            if r['name'] not in fnames:
                fnames.append(r['name'])
                prod += r['prod_calls']
                prodrefs += r['prod_refs']
                testcalls += r['test_calls']
                if r['prod_calls'] == 0:
                    zero.append(r['name'])
    # ev/plan 里的 Bxx 移交注记（二次信号）。
    # 仅认 B00—B12 合法批次；用 (?!\d) 而非 \b 结尾，以捕获「B04tests/」这类贴合写法。
    shifts = sorted(set(re.findall(r'(?<![A-Za-z0-9])(B0[0-9]|B1[0-2])(?![0-9])',
                                   row['ev'] + '|' + row['plan'])))
    # 运行期无承载候选：锚定函数里 0 生产调用方但 >0 测试调用方
    test_only = [n for n in zero if fnrows[n]['test_calls'] > 0]
    rows_out.append(dict(
        seq=s, id=rid, status=status, rule=rule, rsrc=rsrc,
        rule_items=rule_items, rule_clauses=ncl, plan_clauses=pcl,
        plan=row['plan'], ev=row['ev'], loc=row['loc'],
        mods=mods, tests=tests, nonfn=nonfn,
        fn_count=len(fnames), prod=prod, prodrefs=prodrefs,
        testcalls=testcalls, zero=zero, test_only=test_only,
        shifts=shifts,
    ))

# ---------- 输出机器表（写文件，避免 Windows 控制台长串写入限制） ----------
from collections import Counter
summary = []
summary.append('=== SCAN SUMMARY ===')
summary.append('rows = %d' % len(rows_out))
summary.append('status_dist = %s' % dict(Counter(r['status'] for r in rows_out)))
summary.append('rows with >=1 anchored src module = %d' % sum(1 for r in rows_out if r['mods']))
summary.append('rows with 0 anchored src module = %d' % sum(1 for r in rows_out if not r['mods']))
summary.append('rows with 0-production-caller anchored fn = %d' % sum(1 for r in rows_out if r['zero']))
summary.append('rows with B0x shift note in ev/plan = %d' % sum(1 for r in rows_out if r['shifts']))
summary.append('  shift rows: %s' % [(r['seq'], r['id'], r['shifts']) for r in rows_out if r['shifts']])
summary.append('')
summary.append('=== 196-ROW MACHINE TABLE ===')
summary.append('seq|id|status|rule_items|rule_clauses|plan_clauses|mods|fns|prod_calls|prod_refs|test_calls|zero_caller_fns|test_only|shifts|nonfn_anchors')
for r in rows_out:
    summary.append('%s|%s|%s|%d|%d|%d|%d|%d|%d|%d|%d|%s|%s|%s|%d' % (
        r['seq'], r['id'], r['status'], r['rule_items'], r['rule_clauses'], r['plan_clauses'],
        len(r['mods']), r['fn_count'], r['prod'], r['prodrefs'], r['testcalls'],
        ','.join(r['zero']), ','.join(r['test_only']), ','.join(r['shifts']), len(r['nonfn'])))
with open('artifacts/B03/_r5_scan.out', 'w', encoding='utf-8') as fo:
    fo.write('\n'.join(summary) + '\n')

# ---------- 人读核对块（75 条已实现） ----------
impl = [r for r in rows_out if r['status'] == '已实现']
with open('artifacts/B03/_r5_review.out', 'w', encoding='utf-8') as fo:
    fo.write('=== %d IMPLEMENTED ROWS — HUMAN REVIEW DUMP ===\n' % len(impl))
    fo.write('count=%d\n\n' % len(impl))
    for r in impl:
        fo.write('--- seq %s id=%s ---\n' % (r['seq'], r['id']))
        fo.write('RULE[%s][items=%d] %s\n' % (r['rsrc'], r['rule_items'], r['rule']))
        fo.write('MEAS rule_clauses=%d plan_clauses=%d mods=%d fns=%d prod=%d prodrefs=%d testcalls=%d zero=[%s] test_only=[%s] shifts=[%s]\n'
                 % (r['rule_clauses'], r['plan_clauses'], len(r['mods']), r['fn_count'],
                    r['prod'], r['prodrefs'], r['testcalls'], ','.join(r['zero']),
                    ','.join(r['test_only']), ','.join(r['shifts'])))
        fo.write('MODS %s\n' % ','.join(r['mods']))
        fo.write('PLAN %s\n' % r['plan'])
        fo.write('EV   %s\n\n' % r['ev'])

json.dump(rows_out, open('artifacts/B03/_r5_scan.json', 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)

# 短摘要到 stdout
print('rows=%d status_dist=%s' % (len(rows_out), dict(Counter(r['status'] for r in rows_out))))
print('anchored_modules>=1:%d  zero-module:%d  has-zero-caller-fn:%d  has-shift:%d'
      % (sum(1 for r in rows_out if r['mods']),
         sum(1 for r in rows_out if not r['mods']),
         sum(1 for r in rows_out if r['zero']),
         sum(1 for r in rows_out if r['shifts'])))
print('implemented=%d  wrote _r5_scan.out / _r5_review.out / _r5_scan.json' % len(impl))
