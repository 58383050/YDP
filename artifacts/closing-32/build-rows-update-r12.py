# CLOSING-32 整改 r12：从现行 fill.json 生成 rows-update-r12.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r12.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r12.json')

# 锚点随实现移动（r12：字符引用解码改精确大小写表＋历史写法＋属性值规则；接稿范围加修饰词与 from 排除）。
LOC = [
    ('html-document.js:9-24（字符引用解码唯一实现：命名引用按小写名字查表（大小写不敏感，'
     '`&nbsp;`/`&NonBreakingSpace;`、`&thinsp;`/`&ThinSpace;` 同值）、数字引用按码点、单次扫描）',
     'html-document.js:10-62（字符引用解码唯一实现：命名引用按精确大小写查表（`&quot;`/`&QUOT;` 同值，'
     '`&QuOt;` 不是引用）、历史写法（无分号，`&nbsp`/`&quot`/`&amp` 等）按标准最长匹配解码、'
     '属性值里的历史写法后接字母数字或 `=` 不解码、数字引用按码点、单次扫描）'),
    ('page-identity.js:114-125', 'page-identity.js:116-127'),
]

# 现行判据的表述（loc 与 plan 各一处），按 r12 的实现改写。
JUDGEMENT = [
    ('（`for commissions`/`to new clients`/`while I …`）才是资料内容，原因与时段补语说的是当前页面',
     '（`for commissions`/`for custom commissions`/`to new clients`/`while I …`）才是资料内容，'
     '后接 `from …` 的请求来源补语（`for requests from this network`）说的是页面访问状态，'
     '原因与时段补语说的是当前页面'),
    ('命名引用大小写不敏感）',
     '命名引用按精确大小写查表（`&QUOT;` 是引号、`&QuOt;` 不是引用），历史写法（无分号）按标准解码，'
     '属性值里的历史写法后接字母数字或 `=` 不解码）'),
]

EV_OLD = 'F-12 r11（集成：原因补语与命名空白引用不误恢复，后一子句状态不误停用）'
EV_NEW = ('F-12 r11/r12（集成：原因补语、网络请求告示与命名空白引用不误恢复，接稿范围不误停用）；'
          'tests/unit/account-health/155-page-failure-notice.test.mjs'
          '（F-12 r12：`for requests from this network` 的网络请求告示（无主语/有主语）不判恢复，'
          '`for custom commissions` 的资料接稿范围不误停用；无分号的历史空白引用 `&nbsp` 与 `&nbsp;` 同判）；'
          'tests/unit/account-health/155-preload-data-entity-decoding.test.mjs'
          '（F-12 r12：`&QuOt;` 混合大小写不是 HTML 引用，meta-preload-data 不构成结构证据、'
          '不调用画师接口；属性值里的 `&quotuser` 后接字母数字不解码）')

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)
rows = fill['rows']


def take(seq):
    r = rows[seq]
    return {'id': r['id'], 'loc': r['loc'], 'plan': r['plan'], 'ev': r['ev'], 'status': r['status']}


def apply(r, pairs, field, seq):
    for old, new in pairs:
        if old not in r[field]:
            raise SystemExit(f'seq {seq} {field} 未命中: {old[:48]}')
        r[field] = r[field].replace(old, new)


upd = {}
for seq in ('148', '156', '158'):
    r = take(seq)
    apply(r, LOC, 'loc', seq)
    apply(r, JUDGEMENT, 'loc', seq)
    apply(r, JUDGEMENT, 'plan', seq)
    if EV_OLD not in r['ev']:
        raise SystemExit(f'seq {seq} ev 未命中 r11 结尾: {EV_OLD}')
    r['ev'] = r['ev'].replace(EV_OLD, EV_NEW)
    upd[seq] = r

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
