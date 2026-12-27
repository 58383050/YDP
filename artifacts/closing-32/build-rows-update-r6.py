# CLOSING-32 整改 r6：从现行 fill.json 生成 rows-update-r6.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r6.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r6.json')

PLAN_SUFFIX = (
    ' 正常主页结构由文档标题与首个可见一级标题两处独立位置共同确认：'
    '单处提及、注释/惰性内容与他人标识前缀都不构成恢复证据。'
)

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

# 148（G-CAND-155）：结构证据改为两处独立位置共同确认。
r = take('148')
replace(r, 'loc',
        '`src/server/account-health/page-identity.js:183-210`（结构证据唯一判定：标题首段或一级标题起始处的完整标识；链接目标与句中提及不作证据）',
        '`src/server/account-health/page-identity.js:161-215`（文档级词法：注释、惰性内容、原始文本与属性值内的文本不作元素）、'
        ':245-269（结构证据唯一判定：文档标题与首个可见一级标题两处独立位置都以此账号名开头；'
        '账号名边界含 -_.；单处提及与他人标识前缀不作证据）')
r['plan'] += PLAN_SUFFIX
replace(r, 'ev',
        'tests/unit/account-health/probe-verdict.test.js（F-12：保存主页 200 错误页/空 HTML 不判恢复；'
        '错误页回显原 URL 不提供身份证据；其他账号 UID 子串不判同一账号；维护页原页重试链接/标题句中 UID 不判恢复）',
        'tests/unit/account-health/155-normal-homepage-structure.test.mjs（F-12：登录表单/200 错误页/空 HTML/回显 URL/'
        'UID 子串不判恢复；维护页重试链接与标题句提及不判恢复；标题带标识但一级标题为维护文案、注释旧标题、'
        '他人标识前缀、惰性/外来内容均不判恢复；标题与一级标题共同自报身份仍恢复）')
replace(r, 'ev',
        'tests/integration/b03/155-saved-homepage-maintenance.test.mjs（F-12：维护页含原页重试链接不判恢复、保持停用；同页自报身份的正常页面仍可恢复）',
        'tests/integration/b03/155-saved-homepage-maintenance.test.mjs（F-12：维护页含原页重试链接不判恢复、保持停用；'
        '真实停用链上标题带标识的维护页/注释旧标题/他人标识前缀均保持停用；同页两处自报身份的正常页面仍可恢复）')
upd['148'] = r

# 156（G-CAND-163）：正常主页结构的判定内容。
r = take('156')
replace(r, 'loc',
        '`page-identity.js:183-210`（isNormalHomepage：完整文档＋非空 title＋标题首段或一级标题起始处的完整标识＋非登录表单；链接目标与正文提及不作证据）',
        '`page-identity.js:161-215`（文档级词法：注释、惰性内容、原始文本与属性值内的文本不作元素）、'
        ':245-269（isNormalHomepage：真实 body＋非登录表单＋文档标题与首个可见一级标题两处独立位置都以此账号名开头；'
        '单处提及与他人标识前缀不作证据）')
r['plan'] += PLAN_SUFFIX
replace(r, 'ev',
        'tests/unit/account-health/probe-verdict.test.js（F-12：错误页回显 URL、其他账号 UID 子串均不判同一账号；'
        '维护页原页重试链接/标题句中 UID 不判恢复）',
        'tests/unit/account-health/155-normal-homepage-structure.test.mjs（F-12：错误页回显 URL、其他账号 UID 子串均不判同一账号；'
        '维护页重试链接与标题句提及不判恢复；标题带标识但一级标题为维护文案、注释旧标题、他人标识前缀、'
        '惰性/外来内容均不判恢复）')
upd['156'] = r

# 158（G-CAND-165）：各来源正常主页结构的证据位置。
r = take('158')
replace(r, 'loc',
        '`src/server/account-health/page-identity.js:183-210`（结构证据：标题首段或一级标题起始处的完整标识）',
        '`src/server/account-health/page-identity.js:161-215`（文档级词法）、'
        ':245-269（结构证据：文档标题与首个可见一级标题两处独立位置都以此账号名开头）')
r['plan'] += PLAN_SUFFIX
replace(r, 'ev',
        'tests/unit/account-health/probe-verdict.test.js（F-12：查询串账号不同/登录表单/200 错误页/UID 子串均不判恢复；'
        '维护页原页重试链接/标题句中 UID 不判恢复）',
        'tests/unit/account-health/probe-verdict.test.js（F-12：查询串账号不同不判恢复）；'
        'tests/unit/account-health/155-normal-homepage-structure.test.mjs（F-12：登录表单/200 错误页/UID 子串均不判恢复；'
        '维护页重试链接与标题句提及不判恢复；标题带标识但一级标题为维护文案、注释旧标题、他人标识前缀、'
        '惰性/外来内容均不判恢复）')
upd['158'] = r

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
