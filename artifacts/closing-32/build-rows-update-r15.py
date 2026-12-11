# CLOSING-32 整改 r15：从现行 fill.json 生成 rows-update-r15.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r15.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致），
# 再由 node tools/export-batch-table.mjs B03 再生 rule-table.md。
# 幂等：替换目标已是新文本时跳过，重复执行不重复追加证据。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r15.json')

# r15：接口词是否说明请求去向改按语法位置判定（紧贴两义名词 / 介词短语宾语中心词），
# 只属于账号主人的接稿服务名（`commissions` 等）不受接口词影响；逗号后另起子句不再并入
# 前一句的 `for` 补语。loc/plan 里转述该判据的整段同步改写；isNormalHomepage 因新增判定
# 函数而下移，锚点同步。
R14_RULE = (
    '补语里出现接口/协议/基础设施名（`for API requests`、`for requests to the API`、'
    '`for requests from this network`、`for requests from your IP`）即站点接口告示，'
    '名词后的补语不再另判（`for API requests for this work`）；来源是客户群'
    '（`for requests from new clients`）仍是接稿范围；'
)
INTERIM_RULE = (
    '接口词只在紧贴服务名词（`for API requests`）或作服务名词后介词短语的宾语中心词'
    '（`for requests to our server`、`for requests from this network`）时才是站点接口告示，'
    '修饰委托对象的接口词（`for Discord server icon commissions`）仍是接稿范围，'
    '名词后的补语不再另判（`for API requests for this work`）；逗号后另起子句不属于前一句的补语'
    '（`for maintenance, work will be completed shortly` 仍是维护告示）；来源是客户群'
    '（`for requests from new clients`）仍是接稿范围；'
)
NEW_RULE = (
    '接口词只在紧贴两义名词（`for API requests`）或作其介词短语的宾语中心词'
    '（`for requests to our server`、`for requests from this network`）时才是站点接口告示，'
    '`commissions`/`hire`/`orders`/`trades` 只属于账号主人（`for Discord server icon '
    'commissions` 仍是接稿范围），名词后的补语不再另判（`for API requests for this work`）；'
    '逗号后另起子句不属于前一句的补语（`for maintenance, work will be completed shortly` '
    '仍是维护告示）；来源是客户群（`for requests from new clients`）仍是接稿范围；'
)
ANCHORS = ('page-identity.js:162-173', 'page-identity.js:189-200')
NEW_ANCHOR = 'page-identity.js:196-207'

EV_SUFFIX = (
    '；tests/unit/account-health/155-notice-attribution.test.mjs（F-12 r15：'
    '`for Discord server icon commissions` 的 `server` 修饰委托对象不误停用，'
    '`for maintenance, work will be completed shortly` 的逗号后子句不误恢复）；'
    'tests/integration/b03/155-homepage-notice-vocabulary.test.mjs（F-12 r15 真实停用链逐例：'
    '图标委托恢复，维护告示保持停用并复检）'
)

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)
rows = fill['rows']


def take(seq):
    r = rows[seq]
    return {'id': r['id'], 'loc': r['loc'], 'plan': r['plan'], 'ev': r['ev'], 'status': r['status']}


def apply_rule(r, field, seq):
    for old in (R14_RULE, INTERIM_RULE):
        if old in r[field]:
            r[field] = r[field].replace(old, NEW_RULE)
            return
    if NEW_RULE not in r[field]:
        raise SystemExit(f'seq {seq} {field} 未命中判据段')


def apply_anchor(r, field, seq):
    for old in ANCHORS:
        if old in r[field]:
            r[field] = r[field].replace(old, NEW_ANCHOR)
            return
    if NEW_ANCHOR not in r[field]:
        raise SystemExit(f'seq {seq} {field} 未命中锚点')


upd = {}
for seq in ('148', '156', '158'):
    r = take(seq)
    apply_rule(r, 'loc', seq)
    apply_rule(r, 'plan', seq)
    apply_anchor(r, 'loc', seq)
    if not r['ev'].endswith(EV_SUFFIX):
        r['ev'] += EV_SUFFIX
    upd[seq] = r

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
