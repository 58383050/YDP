# CLOSING-32 整改 r23：从现行 fill.json 生成 rows-update-r23.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r23.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致），
# 再由 node tools/export-batch-table.mjs B03 再生 rule-table.md。
# 本轮不改任何 seq 的义务段与状态，只把 F-12 词尾的重设计落进 loc/plan/ev：
# 连字符不再参与词尾判定；账号自己的名字由调用方传入的已核实标识按出现位置排除（审核 r23）。
# 每条替换都断言命中次数，命中数不符即中止（不静默跳过）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r23.json')

LOC_REPLACEMENTS = [
    # 行号随重设计移动：判据块与入口锚点同步。
    ('page-notice.js:20-86', 'page-notice.js:21-118'),
    ('page-notice.js:83-86', 'page-notice.js:108-118'),
    # 旧措辞把连字符当成「标识延续」的形状判据，正是 r20—r22 三轮缺口所在，必须改净。
    (
        '告示词须独立成词（`unavailablealice`/`unavailable_alice`/`unavailable-alice` 一类账号名前缀不算告示）',
        '告示词须独立成词（`unavailablealice`/`unavailable_alice` 是标识符延续），'
        '账号自己的名字（`unavailable-alice`）按调用方传入的已核实标识排除',
    ),
    (
        'page-notice.js:47-52`（词尾边界：字母、数字、下划线由 `\\b` 排除；连字符只在紧接标识符字符时才算标识延续'
        '（`unavailable-alice`），后接空白/标点/行尾仍是告示（`Unavailable- please try again later.`）；'
        '句号仍是句末标点，紧凑告示照旧拦截）',
        'page-notice.js:49-75`（词尾：`unavailable` 只要求独立成词（`\\b`）；连字符不参与词尾判定，'
        '`Unavailable-<a>Retry</a>`（渲染成连续的 `Unavailable-Retry`）与 '
        '`This page is unavailable-please try again later.` 都是紧凑告示；唯一例外是账号自己的名字，'
        '由调用方传入的已核实标识按出现位置排除，同页另有真告示时照旧命中）',
    ),
]

PLAN_REPLACEMENTS = [
    (
        '、r22 一个回归：词尾只在连字符后紧接标识符字符时排除）',
        '、r22 一个回归：词尾只在连字符后紧接标识符字符时排除'
        '、r23 熔断重设计：连字符不参与词尾判定，账号名由已核实标识按出现位置排除）',
    ),
]

EV_REPLACEMENTS = [
    ('artifacts/closing-32/rem-r10.md…rem-r22.md',
     'artifacts/closing-32/rem-r10.md…rem-r23.md'),
]

EV_R23 = (
    '；审核 r23 增补用例：`tests/unit/account-health/155-page-notice-tight-hyphen.test.mjs`'
    '（连字符紧接链接或重试文案的不可用告示不判恢复；以告示词开头的账号名不判告示、同页真告示仍拦截）、'
    '`tests/unit/account-health/155-trusted-404-notice.test.mjs`'
    '（可信 404/410 的紧凑链接与紧凑重试文案保持不确定）、'
    '`tests/unit/account-health/155-pixiv-homepage-notice.test.mjs`'
    '（P 站主页的紧凑重试链接不判恢复、不调画师接口）、'
    '`tests/integration/b03/155-saved-homepage-maintenance.test.mjs`'
    '（真实停用链：紧凑链接与紧凑重试文案保持停用并按不确定复检）'
)

SEQS = ['148', '156', '158']


def apply(text, field, pairs):
    for old, new in pairs:
        found = text.count(old)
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
    if EV_R23 in ev:
        raise SystemExit(f'seq {seq}: r23 用例指针已存在')
    ev += EV_R23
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
