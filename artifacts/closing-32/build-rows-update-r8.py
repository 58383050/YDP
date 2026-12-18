# CLOSING-32 整改 r8：从现行 fill.json 生成 rows-update-r8.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r8.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r8.json')

PLAN_SUFFIX = (' 正常资料页另要求一级标题不在站点布局（header/nav/footer）内，'
               '页面可见文本未自报失败或维护状态。')
EV_SUFFIX = ('；F-12 r8：站点布局回显账号名的 200 错误页、正文报加载失败、隐藏子元素里的账号名均不判恢复，'
             '标题自报失败状态不判恢复，脚本/模板/隐藏区域的失败文案不影响正常页恢复')

# 锚点随实现移动（r8 词法统一为 nextToken；结构证据新增站点布局与失败声明两条）。
# 顺序有意义：先改 158 的独立描述串，再统一移动 :319-327。
LOC = [
    ('page-identity.js:188-271',
     'page-identity.js:106-132`（唯一 HTML 记号扫描：注释、声明、畸形标签只在此跳过）、`:195-259'),
    ('、可继承',
     '、可继承，隐藏后代的文本不并入可见祖先记录，并标记站点布局（header/nav/footer）'),
    ('可见性含 hidden 与内联隐藏样式）、`:319-327`',
     '可见性含 hidden 与内联隐藏样式、隐藏后代文本不并入记录、站点布局标记）、`:319-327`'),
    (':319-327', ':312-322'),
    ('文档标题与首个可见一级标题两处独立位置都以此账号名开头',
     '文档标题与首个可见非布局一级标题两处独立位置都以此账号名开头，页面可见文本不得自报失败或维护状态'),
]

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)
rows = fill['rows']


def take(seq):
    r = rows[seq]
    return {'id': r['id'], 'loc': r['loc'], 'plan': r['plan'], 'ev': r['ev'], 'status': r['status']}


upd = {}
for seq in ('148', '156', '158'):
    r = take(seq)
    for old, new in LOC:
        if old in r['loc']:
            r['loc'] = r['loc'].replace(old, new)
    r['plan'] += PLAN_SUFFIX
    r['ev'] = r['ev'].rstrip('）') + EV_SUFFIX + '）'
    upd[seq] = r

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
