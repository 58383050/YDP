# CLOSING-32 整改 r21：从现行 fill.json 生成 rows-update-r21.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r21.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致），
# 再由 node tools/export-batch-table.mjs B03 再生 rule-table.md。
# 本轮不改任何 seq 的义务段与状态，只把两个缺口修法落进 loc/plan/ev 并更新行号锚点：
# ① 可见正文排除 noscript（启用脚本时不渲染，审核 r21 缺口 1）；
# ② 告示词尾同时排除连字符（unavailable-alice 一类账号名，审核 r21 缺口 2）。
# 每条替换都断言命中次数，命中数不符即中止（不静默跳过）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r21.json')

LOC_REPLACEMENTS = [
    ('page-notice.js:20-81`（', 'page-notice.js:20-86`（'),
    (
        '告示词须独立成词，`unavailablealice` 一类账号名前缀不算告示）、',
        '告示词须独立成词（`unavailablealice`/`unavailable_alice`/`unavailable-alice` 一类账号名'
        '前缀不算告示）、`page-notice.js:47-52`（词尾边界：字母、数字、下划线由 `\\b` 排除，'
        '连字符由负向前瞻排除；句号仍是句末标点，紧凑告示照旧拦截）、',
    ),
    ('page-notice.js:78-81`（', 'page-notice.js:83-86`（'),
    ('html-document.js:337-346`（', 'html-document.js:340-350`（'),
    (
        'html-document.js:264-346`（文档级词法：',
        'html-document.js:184-188`（原始文本元素集合：`script`/`style`/`title`/`textarea`/'
        '`noscript`，noscript 在启用脚本时是原始文本且不渲染）、`html-document.js:272-350`（文档级词法：',
    ),
    (
        '原始文本与属性值内的文本不作元素',
        '原始文本（含 noscript：启用脚本时不渲染）与属性值内的文本不作元素',
        False,
    ),
]

PLAN_REPLACEMENTS = [
    (
        '审核 r19 三个缺口、r20 两个缺口：省略 `<body>` 的正文读取与告示词词尾边界）',
        '审核 r19 三个缺口、r20 两个缺口（省略 `<body>` 的正文读取、告示词词尾边界）、'
        'r21 两个缺口：noscript 文本范围与连字符账号名）',
    ),
    (
        '不可见元素（含 hidden 的 br、脚本、样式、模板）不参与判定',
        '不可见元素（含 hidden 的 br、脚本、样式、noscript、模板）不参与判定',
    ),
]

EV_REPLACEMENTS = [
    ('artifacts/closing-32/rem-r10.md…rem-r20.md',
     'artifacts/closing-32/rem-r10.md…rem-r21.md'),
]

EV_R21 = (
    '；审核 r21 增补用例：`tests/unit/account-health/155-noscript-visible-text.test.mjs`'
    '（noscript 文本不进入可见正文；同一句进入正文可见段落仍是告示）、'
    '`tests/unit/account-health/155-page-failure-notice.test.mjs`'
    '（`unavailable-alice` 账号名不判告示，`Unavailable.<a>Retry</a>` 紧凑告示照旧拦截）'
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
    if not ev.endswith(EV_R21):
        ev += EV_R21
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
