# CLOSING-32 整改 r7：从现行 fill.json 生成 rows-update-r7.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r7.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r7.json')

PLAN_SUFFIX = ' 可见性按 hidden 属性与内联隐藏样式判定（含祖先），不可见标题不作证据。'
EV_SUFFIX = ('；隐藏/祖先隐藏标题、嵌套模板内标题、模板内保留的账号标题均不判恢复，'
             '隐藏旧标题后的首个可见一级标题仍恢复')

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)
rows = fill['rows']


def take(seq):
    r = rows[seq]
    return {'id': r['id'], 'loc': r['loc'], 'plan': r['plan'], 'ev': r['ev'], 'status': r['status']}


def replace(row, field, old, new):
    if old not in row[field]:
        raise SystemExit(f'{row["id"]} {field} 未命中: {old[:60]}')
    row[field] = row[field].replace(old, new)


upd = {}

# 148（G-CAND-155）：词法锚点改为可见性感知的文档级扫描，结构证据锚点随实现移动。
r = take('148')
replace(r, 'loc',
        '`src/server/account-health/page-identity.js:161-215`（文档级词法：注释、惰性内容、原始文本与属性值内的文本不作元素）、'
        ':245-269（结构证据唯一判定：文档标题与首个可见一级标题两处独立位置都以此账号名开头；'
        '账号名边界含 -_.；单处提及与他人标识前缀不作证据）',
        '`src/server/account-health/page-identity.js:188-271`（文档级词法：注释、惰性/外来内容按同名标签配平越过、'
        '原始文本与属性值内的文本不作元素；元素可见性含 hidden 与内联隐藏样式、可继承）、'
        '`:319-327`（结构证据唯一判定：文档标题与首个可见一级标题两处独立位置都以此账号名开头；'
        '账号名边界含 -_.；单处提及、不可见标题与他人标识前缀不作证据）')
r['plan'] += PLAN_SUFFIX
replace(r, 'ev', '惰性/外来内容均不判恢复；标题与一级标题共同自报身份仍恢复）',
        '惰性/外来内容均不判恢复' + EV_SUFFIX + '；标题与一级标题共同自报身份仍恢复）')
replace(r, 'ev', '同页两处自报身份的正常页面仍可恢复）',
        '同页两处自报身份的正常页面仍可恢复；隐藏/嵌套模板/模板内账号标题均保持停用，'
        '隐藏旧标题后的可见标题仍恢复）')
upd['148'] = r

# 156（G-CAND-163）：isNormalHomepage 取首个可见一级标题。
r = take('156')
replace(r, 'loc',
        '`page-identity.js:161-215`（文档级词法：注释、惰性内容、原始文本与属性值内的文本不作元素）、'
        ':245-269（isNormalHomepage：真实 body＋非登录表单＋文档标题与首个可见一级标题两处独立位置都以此账号名开头；'
        '单处提及与他人标识前缀不作证据）',
        '`page-identity.js:188-271`（文档级词法：注释、惰性/外来内容按同名标签配平越过、'
        '原始文本与属性值内的文本不作元素；元素可见性含 hidden 与内联隐藏样式、可继承）、'
        '`:319-327`（isNormalHomepage：真实 body＋非登录表单＋文档标题与首个可见一级标题两处独立位置都以此账号名开头；'
        '单处提及、不可见标题与他人标识前缀不作证据）')
r['plan'] += PLAN_SUFFIX
replace(r, 'ev', '惰性/外来内容均不判恢复）', '惰性/外来内容均不判恢复' + EV_SUFFIX + '）')
upd['156'] = r

# 158（G-CAND-165）：各来源共用同一可见性感知词法。
r = take('158')
replace(r, 'loc',
        '`src/server/account-health/page-identity.js:161-215`（文档级词法）、'
        ':245-269（结构证据：文档标题与首个可见一级标题两处独立位置都以此账号名开头）',
        '`src/server/account-health/page-identity.js:188-271`（文档级词法：注释、惰性/外来内容配平、'
        '可见性含 hidden 与内联隐藏样式）、`:319-327`（结构证据：文档标题与首个可见一级标题两处独立位置都以此账号名开头）')
r['plan'] += PLAN_SUFFIX
replace(r, 'ev', '惰性/外来内容均不判恢复）', '惰性/外来内容均不判恢复' + EV_SUFFIX + '）')
upd['158'] = r

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
