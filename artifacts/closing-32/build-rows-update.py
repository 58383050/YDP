# 从执行席报告表格汇总逐行判定，合并手工复核项，生成 artifacts/closing-32/rows-update.json。
# 只解析报告表格（不改报告本身）；未闭合/部分闭合行不写入，保持矩阵原状。
import io
import json
import os
import re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update.json')
PENDING = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-pending.json')

reports = [
    'artifacts/closing-32/exec-account-health.md',
    'artifacts/closing-32/exec-artist-panel.md',
    'artifacts/closing-32/exec-attribution.md',
    'artifacts/closing-32/exec-ui-rows.md',
]
DEFAULT_DIR = {
    'artifacts/closing-32/exec-account-health.md': 'tests/integration/b03/',
    'artifacts/closing-32/exec-attribution.md': 'tests/integration/b03/',
}

ledger = {}
with io.open(os.path.join(ROOT, 'ledger', 'rules.jsonl'), encoding='utf-8') as f:
    for line in f:
        if not line.strip():
            continue
        r = json.loads(line)
        ledger[r['seq']] = r

CLOSED = {'已闭合', '已实现', '已实现（待依赖复核）', '闭合'}
# 主控复核后判未闭合/部分闭合的行：不写入矩阵，由主报告逐条说明根因。
EXCLUDE = {188, 191, 195, 473, 479, 486, 1006}


def topic_of(seq):
    r = ledger.get(seq)
    if not r:
        return ''
    text = r.get('text', '')
    m = re.search(r'^topic:\s*(.+)$', text, re.M)
    if m:
        return m.group(1).strip()
    return text.strip().splitlines()[0][:120]


def first_evidence(cell, default_dir):
    text = cell.replace('`', '')
    m = re.search(r'tests/[^\s；;，,）)]+', text)
    if m:
        return m.group(0).rstrip('。.')
    m = re.search(r'\b\d+[A-Za-z0-9_.-]*\.test\.(?:mjs|js)(?::\d+)?', text)
    if m:
        return default_dir + m.group(0)
    return text.strip()


rows = {}


def parse_report(path, default_dir):
    if not os.path.exists(os.path.join(ROOT, path)):
        return 0
    count = 0
    with io.open(os.path.join(ROOT, path), encoding='utf-8') as f:
        for line in f:
            if not line.startswith('| '):
                continue
            c = [x.strip() for x in line.strip().strip('|').split('|')]
            if len(c) < 6 or not c[0].isdigit() or not c[1].startswith('G-'):
                continue
            seq = int(c[0])
            rid = c[1]
            if seq in EXCLUDE:
                continue
            if len(c) >= 7 and c[2] in CLOSED | {'未闭合'}:
                status = c[2]
                loc, test = c[3], c[4]
            else:
                status, loc, test = '已闭合', c[2], c[3]
            if status not in CLOSED:
                continue
            ev = first_evidence(test, default_dir)
            plan = f'复核义务（{rid}）：{topic_of(seq)}。以 tests/ 内 seq 命名用例与真实运行输出为准；实现位置见 loc。'
            rows[str(seq)] = {
                'id': rid,
                'status': '已实现',
                'loc': loc,
                'plan': plan,
                'ev': ev,
            }
            count += 1
    return count


total = 0
for r in reports:
    total += parse_report(r, DEFAULT_DIR.get(r, 'tests/unit/b03/'))

with io.open(PENDING, encoding='utf-8') as f:
    pending = json.load(f)
rows.update(pending)

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(dict(sorted(rows.items(), key=lambda kv: int(kv[0]))), f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'report rows={total} pending={len(pending)} total={len(rows)} -> {OUT}')
missing = [s for s in rows if int(s) not in ledger]
if missing:
    print('WARN 未在账本的 seq:', missing)
