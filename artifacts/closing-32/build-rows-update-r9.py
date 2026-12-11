# CLOSING-32 整改 r9：从现行 fill.json 生成 rows-update-r9.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r9.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r9.json')

# 锚点随实现移动（r9：正文块级分行、页面级失败声明、分段内容内 header 不算站点布局）。
LOC = [
    ('page-identity.js:106-132', 'page-identity.js:109-132'),
    (':195-259', ':218-280'),
    ('并标记站点布局（header/nav/footer）',
     '正文按块级元素与 br 分行，行内元素不断行，站点布局只在不属于 article/aside/main/nav/section 时成立',
     'optional'),
    ('站点布局标记）',
     '正文按块级元素与 br 分行、行内元素不断行、站点布局只在不属于分段内容时成立）', 'optional'),
    (':312-322', ':356-365'),
    ('页面可见文本不得自报失败或维护状态',
     '页面可见文本不得含页面级失败或维护声明（主语须为服务/站点/页面/资料本身，或明确错误文案；账号主人的接稿状态不算）'),
]
PLAN = [
    ('正常资料页另要求一级标题不在站点布局（header/nav/footer）内，页面可见文本未自报失败或维护状态。',
     '正常资料页另要求一级标题不在站点布局内（article/aside/main/nav/section 内的 header/footer 属内容区），'
     '页面可见文本不含页面级失败或维护声明（主语须为服务/站点/页面/资料本身，或明确错误文案）。'
     '正文按块级元素与 br 分行，行内元素不断行。'),
]
EV_SUFFIX = ('；F-12 r9：紧凑拒绝访问页（无源码换行）不得误恢复，正常资料页的“currently unavailable '
             'for commissions”与 article>header 一级标题不得被误判（块级分行、页面级失败声明、'
             '分段内容内 header 三条一并修正）')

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
    r['ev'] = r['ev'].rstrip('）') + EV_SUFFIX + '）'
    upd[seq] = r

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
