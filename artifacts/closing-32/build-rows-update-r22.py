# CLOSING-32 整改 r22：从现行 fill.json 生成 rows-update-r22.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r22.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致），
# 再由 node tools/export-batch-table.mjs B03 再生 rule-table.md。
# 本轮不改任何 seq 的义务段与状态，只把 F-12 词尾判据的更正落进 loc/plan/ev：
# 连字符只在紧接标识符字符时才算账号标识延续；后接空白/标点/行尾仍是告示（审核 r22 回归）。
# 每条替换都断言命中次数，命中数不符即中止（不静默跳过）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r22.json')

LOC_REPLACEMENTS = [
    (
        '（词尾边界：字母、数字、下划线由 `\\b` 排除，连字符由负向前瞻排除；句号仍是句末标点，紧凑告示照旧拦截）',
        '（词尾边界：字母、数字、下划线由 `\\b` 排除；连字符只在紧接标识符字符时才算标识延续'
        '（`unavailable-alice`），后接空白/标点/行尾仍是告示（`Unavailable- please try again later.`）；'
        '句号仍是句末标点，紧凑告示照旧拦截）',
    ),
]

PLAN_REPLACEMENTS = [
    (
        'r21 两个缺口：noscript 文本范围与连字符账号名）',
        'r21 两个缺口：noscript 文本范围与连字符账号名、r22 一个回归：词尾只在连字符后紧接标识符字符时排除）',
    ),
]

EV_REPLACEMENTS = [
    ('artifacts/closing-32/rem-r10.md…rem-r21.md',
     'artifacts/closing-32/rem-r10.md…rem-r22.md'),
]

EV_R22 = (
    '；审核 r22 增补用例：`tests/unit/account-health/155-page-failure-notice.test.mjs`'
    '（连字符后接空白或行尾的不可用告示不判恢复）、'
    '`tests/unit/account-health/155-trusted-404-notice.test.mjs`'
    '（可信 404/410 的连字符分隔告示保持不确定）、'
    '`tests/unit/account-health/155-pixiv-homepage-notice.test.mjs`'
    '（P 站主页的连字符分隔告示不判恢复、不调画师接口）、'
    '`tests/integration/b03/155-saved-homepage-maintenance.test.mjs`'
    '（真实停用链：连字符分隔告示保持停用并按不确定复检）'
)

SEQS = ['148', '156', '158']


def apply(text, field, pairs):
    for item in pairs:
        old, new = item[0], item[1]
        required = item[2] if len(item) > 2 else True
        found = text.count(old)
        if found == 0 and not required:
            continue
        if found != 1:
            raise SystemExit(f'{field}: 期望 1 处命中，实际 {found} 处：{old[:40]}')
        text = text.replace(old, new)
    return text


with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)

upd = {}
for seq in SEQS:
    cur = fill['rows'][seq]
    loc = apply(cur['loc'], 'loc', LOC_REPLACEMENTS)
    plan = apply(cur['plan'], 'plan', PLAN_REPLACEMENTS)
    ev = apply(cur['ev'], 'ev', EV_REPLACEMENTS)
    if EV_R22 in ev:
        raise SystemExit(f'seq {seq}: r22 用例指针已存在')
    ev += EV_R22
    if loc == cur['loc'] or plan == cur['plan'] or ev == cur['ev']:
        raise SystemExit(f'seq {seq}: 本轮改动未落到 loc/plan/ev')
    upd[seq] = {
        'id': cur['id'],
        'loc': loc,
        'plan': plan,
        'ev': ev,
        'status': cur['status'],
    }
    if cur.get('depends'):
        upd[seq]['depends'] = cur['depends']

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
