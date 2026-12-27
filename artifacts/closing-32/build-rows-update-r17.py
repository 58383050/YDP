# CLOSING-32 整改 r17：从现行 fill.json 生成 rows-update-r17.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r17.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致），
# 再由 node tools/export-batch-table.mjs B03 再生 rule-table.md。
# 幂等：替换目标已是新文本时跳过，重复执行不重复追加证据。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r17.json')

# r17：① 接口词只有作为修饰区并列块的末词时才说明请求去向，复合修饰语内部的接口词
# （`Discord server icon design requests` 的 `server`）修饰的是复合词里的另一个名词；
# ② 服务名词是补语中心词还是新子句主语，看它后面接什么（介词短语/并列连词/并列服务名词/
# 结束），不列谓语词表（`work resumes shortly`）。loc/plan 里转述该判据的整段同步改写；
# isNormalHomepage 因新增辅助函数下移，锚点同步。
R16_RULE = (
    '接口词作两义名词的修饰语（`for API requests`，并列修饰语 `for API and browser requests` '
    '同样在修饰区内）或作其介词短语的宾语中心词（`for requests to our server`、'
    '`for requests from this network`）时才是站点接口告示，`commissions`/`hire`/`orders`/'
    '`trades` 只属于账号主人（`for Discord server icon commissions` 仍是接稿范围），'
    '名词后的补语不再另判（`for API requests for this work`）；逗号只在后接带谓语的新子句时'
    '结束补语（`for maintenance, work will be completed shortly` 仍是维护告示），连接并列'
    '修饰语的逗号不截断（`for detailed, full color portrait commissions` 仍是接稿范围）；'
    '来源是客户群（`for requests from new clients`）仍是接稿范围；'
)
R17_RULE = (
    '接口词本身是修饰区某个并列块的末词（`for API requests`、并列修饰语 `for API and browser '
    'requests`）或作其介词短语的宾语中心词（`for requests to our server`、`for requests from '
    'this network`）时才是站点接口告示，复合修饰语内部的接口词（`for Discord server icon '
    'design requests` 的 `server`）说的是委托画什么，`commissions`/`hire`/`orders`/`trades` '
    '只属于账号主人（`for Discord server icon commissions` 仍是接稿范围），名词后的补语不再'
    '另判（`for API requests for this work`）；服务名词后接介词短语、并列连词、并列服务名词或'
    '就此结束时才是补语中心词，接别的词即为新子句主语（`for maintenance, work resumes '
    'shortly`、`for maintenance, work will be completed shortly` 仍是维护告示），连接并列修饰语'
    '或并列服务名的逗号不截断（`for detailed, full color portrait commissions`、'
    '`for commissions, orders and trades` 仍是接稿范围）；'
    '来源是客户群（`for requests from new clients`）仍是接稿范围；'
)
OLD_ANCHOR = 'page-identity.js:218-229'
NEW_ANCHOR = 'page-identity.js:238-249'

EV_SUFFIX = (
    '；tests/unit/account-health/155-notice-attribution.test.mjs（F-12 r17：维护告示的谓语在'
    '词表外仍是新子句，复合修饰语里的接口词不改变接稿归属）；'
    'tests/integration/b03/155-homepage-notice-vocabulary.test.mjs（F-12 r17 真实停用链逐例：'
    '`work resumes shortly` 保持停用并复检，`Discord server icon design requests` 恢复）'
)

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)
rows = fill['rows']


def take(seq):
    r = rows[seq]
    return {'id': r['id'], 'loc': r['loc'], 'plan': r['plan'], 'ev': r['ev'], 'status': r['status']}


def apply_rule(r, field, seq):
    if R16_RULE in r[field]:
        r[field] = r[field].replace(R16_RULE, R17_RULE)
        return
    if R17_RULE not in r[field]:
        raise SystemExit(f'seq {seq} {field} 未命中判据段')


def apply_anchor(r, field, seq):
    if OLD_ANCHOR in r[field]:
        r[field] = r[field].replace(OLD_ANCHOR, NEW_ANCHOR)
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
