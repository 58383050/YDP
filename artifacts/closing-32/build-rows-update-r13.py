# CLOSING-32 整改 r13：从现行 fill.json 生成 rows-update-r13.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r13.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致）。
# 幂等：替换目标已是新文本时跳过，重复执行不重复追加证据。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r13.json')

# 锚点随实现移动（r13：命名空白引用收全 Tab/NewLine/ThickSpace；无主语告示的补语改按接稿范围判定）。
LOC = [
    ('html-document.js:10-62（字符引用解码唯一实现：命名引用按精确大小写查表（`&quot;`/`&QUOT;` 同值，'
     '`&QuOt;` 不是引用）、历史写法（无分号，`&nbsp`/`&quot`/`&amp` 等）按标准最长匹配解码、'
     '属性值里的历史写法后接字母数字或 `=` 不解码、数字引用按码点、单次扫描）',
     'html-document.js:5-67（字符引用解码唯一实现：命名引用按精确大小写查表（`&quot;`/`&QUOT;` 同值，'
     '`&QuOt;` 不是引用）、渲染成空白的名字按标准收全（`&Tab;`/`&NewLine;`/`&ThickSpace;` 与 '
     '`&#9;` 等数值写法同值）、历史写法（无分号，`&nbsp`/`&quot`/`&amp` 等）按标准最长匹配解码、'
     '属性值里的历史写法后接字母数字或 `=` 不解码、数字引用按码点、单次扫描）'),
    ('html-document.js:116-139', 'html-document.js:156-182'),
    ('html-document.js:225-289', 'html-document.js:264-332'),
    ('page-identity.js:156-167', 'page-identity.js:162-173'),
    ('page-identity.js:152-163', 'page-identity.js:162-173'),
    ('page-identity.js:116-127', 'page-identity.js:162-173'),
]

MID = ('无主语告示后接账号主人的服务范围（`for commissions`/`for custom commissions`/'
       '`for custom illustration commissions`（修饰词不限个数）/`to new clients`/`while I …`）才是资料内容，'
       '带接口/协议名限定的 `requests`（`for API requests`）是站点接口告示，后接 `from …` 的请求来源补语'
       '（`for requests from this network`）说的是页面访问状态')
FIN = ('无主语告示后接账号主人的服务范围（`for commissions`/`for custom commissions`/'
       '`for custom illustration commissions`（修饰词不限个数）/`to new clients`/`while I …`）才是资料内容；'
       '带接口/协议名限定（`for API requests`、`for gRPC requests`）或后接去向/来源介词'
       '（`for requests to the API`、`for requests from this network`）的 `requests` 是站点接口告示')

# 现行判据的表述（loc 与 plan 各一处），按 r13 的实现改写。
JUDGEMENT = [
    ('无主语告示后接账号主人的服务范围（`for commissions`/`for custom commissions`/`to new clients`/'
     '`while I …`）才是资料内容，后接 `from …` 的请求来源补语（`for requests from this network`）'
     '说的是页面访问状态', MID),
    (MID, FIN),
]

EV_OLD = ('；tests/unit/account-health/155-page-failure-notice.test.mjs（F-12 r13：'
          '`for API requests` 的接口请求告示（无主语/有主语）不判恢复，'
          '`for custom illustration commissions` 的多修饰词接稿范围不误停用，'
          '`&Tab;`/`&NewLine;`/`&ThickSpace;` 与 `&#9;` 同判）；'
          'tests/integration/b03/155-homepage-notice-vocabulary.test.mjs（F-12 r13 真实停用链逐例：'
          '接口请求告示保持停用并复检，多修饰词接稿说明恢复，命名制表符与数值写法同判）')
EV_SUFFIX = ('；tests/unit/account-health/155-page-failure-notice.test.mjs（F-12 r13：'
             '`for API requests`/`for gRPC requests`/`for requests to the API` 的接口请求告示不判恢复，'
             '`for custom illustration commissions` 的多修饰词接稿范围与 `for NSFW requests` 不误停用，'
             '`&Tab;`/`&NewLine;`/`&ThickSpace;` 与 `&#9;` 同判）；'
             'tests/integration/b03/155-homepage-notice-vocabulary.test.mjs（F-12 r13 真实停用链逐例：'
             '接口请求告示保持停用并复检，多修饰词接稿说明恢复，命名制表符与数值写法同判）')

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)
rows = fill['rows']


def take(seq):
    r = rows[seq]
    return {'id': r['id'], 'loc': r['loc'], 'plan': r['plan'], 'ev': r['ev'], 'status': r['status']}


def apply(r, pairs, field, seq):
    for old, new in pairs:
        if old in r[field]:
            r[field] = r[field].replace(old, new)
        elif new not in r[field]:
            raise SystemExit(f'seq {seq} {field} 未命中: {old[:48]}')


upd = {}
for seq in ('148', '156', '158'):
    r = take(seq)
    apply(r, LOC, 'loc', seq)
    apply(r, JUDGEMENT, 'loc', seq)
    apply(r, JUDGEMENT, 'plan', seq)
    if r['ev'].endswith(EV_OLD):
        r['ev'] = r['ev'][:-len(EV_OLD)] + EV_SUFFIX
    elif not r['ev'].endswith(EV_SUFFIX):
        r['ev'] += EV_SUFFIX
    upd[seq] = r

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
