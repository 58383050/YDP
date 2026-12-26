# CLOSING-32 整改 r14：从现行 fill.json 生成 rows-update-r14.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r14.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致），
# 再由 node tools/export-batch-table.mjs B03 再生 rule-table.md。
# 幂等：替换目标已是新文本时跳过，重复执行不重复追加证据。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r14.json')

# r14：告示归属改为「补语按词切分后整体判定」，不再有「修饰词是接口名 / 名词后接介词」两条分支，
# 也不再按大写字母个数推断缩写。loc/plan 里转述该判据的整段同步改写。
OLD = (
    '无主语告示后接账号主人的服务范围（`for commissions`/`for custom commissions`/'
    '`for custom illustration commissions`（修饰词不限个数）/`to new clients`/`while I …`）才是资料内容；'
    '带接口/协议名限定（`for API requests`、`for gRPC requests`）或后接去向/来源介词'
    '（`for requests to the API`、`for requests from this network`）的 `requests` 是站点接口告示'
)
NEW = (
    '无主语告示后接账号主人的服务范围（`for commissions`/`for custom commissions`/'
    '`for custom illustration commissions`（修饰词不限个数）/`to new clients`/`while I …`）才是资料内容；'
    '补语里出现接口/协议/基础设施名（`for API requests`、`for requests to the API`、'
    '`for requests from this network`、`for requests from your IP`）即站点接口告示，'
    '名词后的补语不再另判（`for API requests for this work`）；来源是客户群'
    '（`for requests from new clients`）仍是接稿范围；归属按词形辨认、大小写不敏感'
    '（`for PORTRAIT requests` 与 `for portrait requests` 同判）'
)

EV_SUFFIX = (
    '；tests/unit/account-health/155-notice-attribution.test.mjs（F-12 r14：'
    '`for requests from new clients`/`for requests from customers`/`for requests and commissions` '
    '的接稿来源不误停用，`PORTRAIT requests` 的大小写与全大写写法同判，'
    '`for API requests for this work` 的接口请求告示不判恢复）；'
    'tests/integration/b03/155-homepage-notice-vocabulary.test.mjs（F-12 r14 真实停用链逐例：'
    '接稿来源与大小写恢复，接口请求后接作品补语保持停用并复检）'
)

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)
rows = fill['rows']


def take(seq):
    r = rows[seq]
    return {'id': r['id'], 'loc': r['loc'], 'plan': r['plan'], 'ev': r['ev'], 'status': r['status']}


def apply(r, field, seq):
    if OLD in r[field]:
        r[field] = r[field].replace(OLD, NEW)
    elif NEW not in r[field]:
        raise SystemExit(f'seq {seq} {field} 未命中判据段')


upd = {}
for seq in ('148', '156', '158'):
    r = take(seq)
    apply(r, 'loc', seq)
    apply(r, 'plan', seq)
    if not r['ev'].endswith(EV_SUFFIX):
        r['ev'] += EV_SUFFIX
    upd[seq] = r

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
