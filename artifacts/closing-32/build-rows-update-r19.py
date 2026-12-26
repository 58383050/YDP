# CLOSING-32 整改 r19：从现行 fill.json 生成 rows-update-r19.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r19.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致），
# 再由 node tools/export-batch-table.mjs B03 再生 rule-table.md。
# 本轮三件事：① 告示判据加上「无时间副词的无主语告示」；② 同一判据用于 P 站解析分支与
# 可信 404/410；③ ev 只列现行证据（历史轮次留在 artifacts/closing-32/rem-r*.md）。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r19.json')

HD_FULL = (
    '`src/server/account-health/html-document.js:5-67（字符引用解码唯一实现：命名引用按精确大小写查表'
    '（`&quot;`/`&QUOT;` 同值，`&QuOt;` 不是引用）、渲染成空白的名字按标准收全（`&Tab;`/`&NewLine;`/'
    '`&ThickSpace;` 与 `&#9;` 等数值写法同值）、历史写法（无分号，`&nbsp`/`&quot`/`&amp` 等）按标准'
    '最长匹配解码、属性值里的历史写法后接字母数字或 `=` 不解码、数字引用按码点、单次扫描）、'
    '`html-document.js:156-182`（唯一 HTML 记号扫描：注释、声明、畸形标签只在此跳过）、'
    '`html-document.js:264-332`（文档级词法：注释、惰性/外来内容按同名标签配平越过、原始文本与'
    '属性值内的文本不作元素；元素可见性含 hidden 与内联隐藏样式、可继承，隐藏后代的文本不并入'
    '可见祖先记录，正文按块级元素与 br 分行，行内元素不断行，不可见元素（含 hidden 的 br）不产生'
    '换行，站点布局只在不属于 article/aside/main/nav/section 时成立）'
)

HD_SHORT = (
    '`src/server/account-health/html-document.js:5-67（字符引用解码唯一实现：命名引用按精确大小写查表'
    '（`&quot;`/`&QUOT;` 同值，`&QuOt;` 不是引用）、渲染成空白的名字按标准收全（`&Tab;`/`&NewLine;`/'
    '`&ThickSpace;` 与 `&#9;` 等数值写法同值）、历史写法（无分号，`&nbsp`/`&quot`/`&amp` 等）按标准'
    '最长匹配解码、属性值里的历史写法后接字母数字或 `=` 不解码、数字引用按码点、单次扫描）、'
    '`html-document.js:156-182`（唯一 HTML 记号扫描：注释、声明、畸形标签只在此跳过）、'
    '`html-document.js:264-332`（文档级词法：注释、惰性/外来内容配平、可见性含 hidden 与内联隐藏'
    '样式、隐藏后代文本不并入记录、正文按块级元素与 br 分行、行内元素不断行、不可见元素（含 hidden '
    '的 br）不产生换行、站点布局只在不属于分段内容时成立）'
)

PROBE_SEG = (
    '`src/server/account-health/probe-verdict.js:59-67`（可信 404/410：身份可信后先读页面告示，'
    '带告示保持不确定、不推进档位、不记可信故障）、`:87-100`（P 解析分支先读页面告示再发画师接口；'
    '已保存主页命中后仍须正常主页结构）'
)

PAGE_SEG = (
    '`src/server/account-health/page-notice.js:20-82`（页面级告示唯一判定：错误页文案在可见文本任意'
    '位置算；`unavailable` 族＝主语为当前文档或无主语独立告示，时间副词可有可无；'
    '`hasPageNotice` 是 200 两条身份路径与可信 404/410 的共同入口）、'
    '`page-identity.js:61-70`（结构证据唯一判定：真实 body＋非登录表单＋无页面级告示＋标题与'
    '首个可见非布局一级标题两处独立位置都以此账号名开头）'
)

PLAN_TAIL = (
    ' 页面级失败/维护告示的唯一判据是用户可见文本（标题与正文）：出现错误页文案（access denied、'
    'just a moment…、维护短语等）或 `unavailable` 族（主语是当前文档，或无主语独立告示，时间副词'
    '可有可无）即判不确定。停用账号的定期探活中，200 主页的两条身份路径（P 站平台形态解析、'
    '已保存主页）与可信 404/410 适用同一判据：出现告示即保持停用、不推进复检档位、不记可信故障，'
    '按 7 天安全复检；无告示的可信 404/410 照旧结算为仍未恢复（用户 2026-12-09 裁决；审核 r19 '
    '三个缺口）。账号本人作主语的句子（`I am currently unavailable for commissions`、'
    '`My commission page is temporarily unavailable`）仍是资料内容。正文按块级元素与 br 分行，'
    '行内元素不断行；不可见元素（含 hidden 的 br、脚本、样式、模板）不参与判定；字符引用按渲染'
    '结果解码，命名引用按精确大小写查表（`&QUOT;` 是引号、`&QuOt;` 不是引用），历史写法（无分号）'
    '按标准解码，属性值里的历史写法后接字母数字或 `=` 不解码。'
)

STRUCT_TAIL = (
    ' 正常主页结构由文档标题与首个可见一级标题两处独立位置共同确认：单处提及、注释/惰性内容与'
    '他人标识前缀都不构成恢复证据。 可见性按 hidden 属性与内联隐藏样式判定（含祖先），不可见'
    '标题不作证据。 正常资料页另要求一级标题不在站点布局内（article/aside/main/nav/section 内的 '
    'header/footer 属内容区）。'
)

HISTORY = (
    '；artifacts/closing-32/rem-r10.md…rem-r19.md 为历史轮次的逐条证据（现行断言以本行所列用例为准）'
)

EV_NOTICE = (
    'tests/unit/account-health/155-page-failure-notice.test.mjs（200 页面级告示：`Temporarily '
    'unavailable.`、`Currently unavailable.`、`Unavailable.` 与当前文档作主语的失败告示均判 '
    'uncertain；`I am currently unavailable`、`My commission page is temporarily unavailable` 仍是'
    '资料内容）；tests/unit/account-health/155-notice-fail-safe.test.mjs（维护告示后续 `queued '
    'requests`、`API, mobile, and browser requests` 与全部接稿措辞同判 uncertain）；'
    'tests/unit/account-health/155-pixiv-homepage-notice.test.mjs（F-12 r19：P 站主页可见维护告示判 '
    'uncertain 且不调用画师接口，隐藏告示与正常主页仍 success）；'
    'tests/unit/account-health/155-trusted-404-notice.test.mjs（F-12 r19：带告示的可信 404/410 判 '
    'uncertain，无告示仍 still_not_recovered）；'
    'tests/integration/b03/155-homepage-notice-vocabulary.test.mjs（真实停用链逐例：告示保持停用并'
    '复检，账号本人状态句与正常资料页恢复）；'
    'tests/integration/b03/155-pixiv-homepage-probe.test.mjs（F-12 r19 真实停用链：P 站主页可见维护'
    '告示保持停用并按 7 天复检，画师接口 0 次）；'
    'tests/integration/b03/155-trusted-404-notice.test.mjs（F-12 r19 真实停用链：带告示的可信 404 保持'
    '停用、7 天复检且不记可信故障，无告示仍推进档位）'
)

ROWS = {
    '148': {
        'id': 'G-CAND-155',
        'loc': (
            'src/server/platform/profile.js:10-31（P→`/users/<uid>`；真实域下 Y/D 无模板返回 null）、'
            '`:33-41`（`probeTarget`：已核实主页优先）、'
            '`src/server/account-health/probe-runner.js:78-146`（探活按该目标发请求）、'
            + PROBE_SEG + '、' + PAGE_SEG + '、' + HD_FULL
            + '、`src/server/wiring/startup-jobs.js:41`'
        ),
        'plan': (
            '复核义务（G-CAND-155）：停用账号主页探活成功：必须确认回到相同原账号的真实主页。以 tests/ '
            '内 seq 命名用例与真实运行输出为准；实现位置见 loc。' + STRUCT_TAIL + PLAN_TAIL
        ),
        'ev': (
            'tests/integration/b03/148-same-saved-homepage.test.mjs:20（每个停用账号只探自己已保存身份的'
            '主页）；tests/unit/b03/158-platform-homepage-url.test.mjs（P 规范形态／Y 已保存主页／Y 无主页＝'
            '不确定）；tests/unit/account-health/155-normal-homepage-structure.test.mjs（结构证据：标题与'
            '首个可见非布局一级标题两处自报身份；登录表单、200 错误页、空 HTML、注释/模板/隐藏标题、'
            '他人标识前缀、隐藏换行均不判恢复）；' + EV_NOTICE + HISTORY
        ),
    },
    '156': {
        'id': 'G-CAND-163',
        'loc': (
            '`src/server/account-health/probe-verdict.js:19-38`（最终 URL 账号标识）、'
            + PROBE_SEG + '、' + PAGE_SEG + '、' + HD_FULL
        ),
        'plan': (
            '复核义务（G-CAND-163）：停用账号主页探活：官方最终URL中的既存账号标识与正常主页结构共同'
            '核验。以 tests/ 内 seq 命名用例与真实运行输出为准；实现位置见 loc。' + STRUCT_TAIL + PLAN_TAIL
        ),
        'ev': (
            'tests/integration/b03/156-final-url-identity.test.mjs:20（最终 URL 账号标识不符或主页结构不'
            '正常都不判成功）；tests/unit/account-health/probe-verdict.test.js（查询串账号不同不判恢复）；'
            'tests/unit/account-health/155-normal-homepage-structure.test.mjs（结构证据：标题与首个可见'
            '非布局一级标题两处自报身份；登录表单、200 错误页、UID 子串、注释/模板/隐藏标题、他人标识'
            '前缀均不判恢复）；' + EV_NOTICE + HISTORY
        ),
    },
    '158': {
        'id': 'G-CAND-165',
        'loc': (
            '`src/server/platform/profile.js:10-41`（P→`/users/<uid>`；真实域下 Y/D 无模板、`probeTarget` '
            '只认已核实主页）、`src/server/account-health/probe-verdict.js:19-38`（保存主页同源同路径＋'
            '查询串身份）、' + PROBE_SEG + '、' + HD_SHORT + '、' + PAGE_SEG
            + '、`src/server/main.js:103-109`（装配账号健康）＋`src/server/wiring/account-health.js:17-18`'
            '（homepageOf 注入已核实主页）'
        ),
        'plan': (
            '复核义务（G-CAND-165）：Pixiv/Yande/Danbooru等不同来源采用独立的原平台同账号主页核验规则。'
            '以 tests/ 内 seq 命名用例与真实运行输出为准；实现位置见 loc。' + STRUCT_TAIL + PLAN_TAIL
        ),
        'ev': (
            'tests/unit/b03/158-platform-homepage-url.test.mjs（3 账号：P 规范形态、Y 已保存主页、Y 无主页'
            '→不确定不发请求）；tests/unit/account-health/probe-verdict.test.js（查询串账号不同不判恢复）；'
            'tests/unit/account-health/155-normal-homepage-structure.test.mjs（结构证据：标题与首个可见'
            '非布局一级标题两处自报身份；登录表单、200 错误页、UID 子串、注释/模板/隐藏标题、他人标识'
            '前缀均不判恢复）；' + EV_NOTICE + HISTORY
        ),
    },
}

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)
rows = fill['rows']

upd = {}
for seq, row in ROWS.items():
    cur = rows[seq]
    if cur['id'] != row['id']:
        raise SystemExit(f'seq {seq} id mismatch: {cur["id"]} != {row["id"]}')
    upd[seq] = {
        'id': row['id'],
        'loc': row['loc'],
        'plan': row['plan'],
        'ev': row['ev'],
        'status': cur['status'],
    }

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
