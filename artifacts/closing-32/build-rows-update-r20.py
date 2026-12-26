# CLOSING-32 整改 r20：从现行 fill.json 生成 rows-update-r20.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r20.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致），
# 再由 node tools/export-batch-table.mjs B03 再生 rule-table.md。
# 本轮不改任何 seq 的义务段与状态，只把两个缺口修法落进 loc/plan/ev 并更新行号锚点：
# ① 告示读取按 HTML 隐式 body 取用户可见正文（省略 <body> 时正文仍计入）；
# ② 告示词须独立成词（unavailablealice 一类账号名前缀不算告示）。
# 每条替换都断言命中次数，命中数不符即中止（不静默跳过）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r20.json')

LOC_REPLACEMENTS = [
    ('html-document.js:264-332`（', 'html-document.js:264-346`（'),
    ('page-notice.js:20-82`（', 'page-notice.js:20-81`（'),
    (
        '`hasPageNotice` 是 200 两条身份路径与可信 404/410 的共同入口）',
        '`hasPageNotice` 是 200 两条身份路径与可信 404/410 的共同入口；告示词须独立成词，'
        '`unavailablealice` 一类账号名前缀不算告示）、'
        '`page-notice.js:78-81`（可见文本入口：`visibleText` 取标题＋正文）、'
        '`html-document.js:337-346`（`documentElements` 与 `visibleText`：正文按隐式 body 取，'
        '省略 `<body>` 时正文仍计入）',
    ),
]

PLAN_REPLACEMENTS = [
    (
        '（用户 2026-12-09 裁决；审核 r19 三个缺口）',
        '（用户 2026-12-09 裁决；审核 r19 三个缺口、r20 两个缺口：省略 `<body>` 的正文读取与'
        '告示词词尾边界）',
    ),
]

EV_REPLACEMENTS = [
    ('artifacts/closing-32/rem-r10.md…rem-r19.md 为历史轮次的逐条证据',
     'artifacts/closing-32/rem-r10.md…rem-r20.md 为历史轮次的逐条证据'),
]

EV_R20 = (
    '；审核 r20 增补用例：`tests/unit/account-health/155-page-failure-notice.test.mjs`'
    '（以告示词开头的账号名不判为告示）、`tests/unit/account-health/155-pixiv-homepage-notice.test.mjs` '
    '与 `tests/unit/account-health/155-trusted-404-notice.test.mjs`（省略 `<body>` 的隐式正文，'
    '单元与真实停用链各一组）'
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
    if not ev.endswith(EV_R20):
        ev += EV_R20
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
