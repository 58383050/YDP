# CLOSING-32 整改 r10：从现行 fill.json 生成 rows-update-r10.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r10.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r10.json')

# 锚点随实现移动（r10：字符引用解码、子句起点的 unavailable 族、不可见元素不产生换行）。
LOC = [
    ('page-identity.js:109-132', 'page-identity.js:115-138'),
    (':218-280', ':224-288'),
    (':356-365', ':381-392'),
    ('正文按块级元素与 br 分行，行内元素不断行，站点布局只在不属于 article/aside/main/nav/section 时成立',
     '正文按块级元素与 br 分行，行内元素不断行，不可见元素（含 hidden 的 br）不产生换行，'
     '站点布局只在不属于 article/aside/main/nav/section 时成立', 'optional'),
    ('正文按块级元素与 br 分行、行内元素不断行、站点布局只在不属于分段内容时成立',
     '正文按块级元素与 br 分行、行内元素不断行、不可见元素（含 hidden 的 br）不产生换行、'
     '站点布局只在不属于分段内容时成立', 'optional'),
    ('（主语须为服务/站点/页面/资料本身，或明确错误文案；账号主人的接稿状态不算）',
     '（明确错误文案在正文任意位置算；`unavailable` 族只在子句起点、主语为当前文档或无主语独立告示时算，'
     '账号主人的接稿状态不算；字符引用按渲染结果解码）'),
]
PLAN = [
    ('页面可见文本不含页面级失败或维护声明（主语须为服务/站点/页面/资料本身，或明确错误文案）。'
     '正文按块级元素与 br 分行，行内元素不断行。',
     '页面可见文本不含页面级失败或维护声明（明确错误文案在正文任意位置算；`unavailable` 族只在子句起点、'
     '主语为当前文档或无主语独立告示时算，账号主人的接稿状态不算；字符引用按渲染结果解码）。'
     '正文按块级元素与 br 分行，行内元素不断行；不可见元素（含 hidden 的 br）不产生换行。'),
]
EV_R9_TAIL = ('（块级分行、页面级失败声明、分段内容内 header 三条一并修正））')
EV_INTEGRATION = ('（块级分行、页面级失败声明、分段内容内 header 三条一并修正）；'
                 'F-12 r10：无主语维护告示与字符引用拦截页不误恢复，接稿页状态与隐藏换行不误判）')
EV_SUFFIX = ('；tests/unit/account-health/155-page-failure-notice.test.mjs'
             '（F-12 r10：无主语维护告示（`Temporarily unavailable. Please try again later.`）'
             '与字符引用渲染的拦截文案（`Access&nbsp;denied`）不得误恢复；资料正文的接稿页状态'
             '（`My commission page is temporarily unavailable while I update prices.`）'
             '与隐藏换行元素拼出的可见账号名不得被误判；子句起点判据、字符引用解码、'
             '不可见元素不换行三处一并修正）')

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)
rows = fill['rows']


def take(seq):
    r = rows[seq]
    return {'id': r['id'], 'loc': r['loc'], 'plan': r['plan'], 'ev': r['ev'], 'status': r['status']}


def apply(r, pairs, field, seq):
    for pair in pairs:
        old, new = pair[0], pair[1]
        optional = len(pair) > 2 and pair[2] == 'optional'
        if old not in r[field]:
            if optional:
                continue
            raise SystemExit(f'seq {seq} {field} 未命中: {old}')
        r[field] = r[field].replace(old, new)


upd = {}
for seq in ('148', '156', '158'):
    r = take(seq)
    apply(r, LOC, 'loc', seq)
    apply(r, PLAN, 'plan', seq)
    if EV_R9_TAIL not in r['ev']:
        raise SystemExit(f'seq {seq} ev 未命中 r9 尾段')
    r['ev'] = r['ev'].replace(EV_R9_TAIL, EV_INTEGRATION) + EV_SUFFIX
    upd[seq] = r

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
