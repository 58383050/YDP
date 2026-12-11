# CLOSING-32 整改 r11：从现行 fill.json 生成 rows-update-r11.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r11.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r11.json')

# 锚点随实现移动（r11：HTML 文档模型拆到 html-document.js；子句边界与接稿范围重写）。
LOC = [
    ('page-identity.js:115-138', 'html-document.js:116-139'),
    (':224-288', 'html-document.js:225-289'),
    (':381-392', 'page-identity.js:112-123'),
    ('html-document.js:116-139',
     'html-document.js:9-24（字符引用解码唯一实现：命名引用按小写名字查表（大小写不敏感，'
     '`&nbsp;`/`&NonBreakingSpace;`、`&thinsp;`/`&ThinSpace;` 同值）、数字引用按码点、单次扫描）、'
     '`html-document.js:116-139'),
]

# 现行判据的表述（loc 与 plan 各一处），按 r11 的实现改写。
JUDGEMENT = [
    ('（明确错误文案在正文任意位置算；`unavailable` 族只在子句起点、主语为当前文档或无主语独立告示时算，'
     '账号主人的接稿状态不算；字符引用按渲染结果解码）',
     '（明确错误文案在正文任意位置算；`unavailable` 族只在同一子句内成立——主语与状态之间不跨子句边界，'
     '主语为当前文档或无主语独立告示时算，无主语告示后接账号主人的服务范围'
     '（`for commissions`/`to new clients`/`while I …`）才是资料内容，原因与时段补语说的是当前页面；'
     '字符引用按渲染结果解码，命名引用大小写不敏感）'),
]

EV_SUFFIX = ('；tests/unit/account-health/155-preload-data-entity-decoding.test.mjs'
             '（F-12 r11：大写命名引号 `&QUOT;` 的 meta-preload-data 仍进入同 UID 核实并调用一次画师接口；'
             '二次转义 `&amp;QUOT;` 不构成结构证据；引号形态不改变 UID 归属）；'
             'F-12 r11（集成：原因补语与命名空白引用不误恢复，后一子句状态不误停用）')

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)
rows = fill['rows']


def take(seq):
    r = rows[seq]
    return {'id': r['id'], 'loc': r['loc'], 'plan': r['plan'], 'ev': r['ev'], 'status': r['status']}


def apply(r, pairs, field, seq):
    for old, new in pairs:
        if old not in r[field]:
            raise SystemExit(f'seq {seq} {field} 未命中: {old[:40]}')
        r[field] = r[field].replace(old, new)


upd = {}
for seq in ('148', '156', '158'):
    r = take(seq)
    apply(r, LOC, 'loc', seq)
    apply(r, JUDGEMENT, 'loc', seq)
    apply(r, JUDGEMENT, 'plan', seq)
    r['ev'] = r['ev'] + EV_SUFFIX
    upd[seq] = r

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
