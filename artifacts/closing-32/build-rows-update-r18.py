# CLOSING-32 整改 r18：从现行 fill.json 生成 rows-update-r18.json（只改本轮动过的行）。
# 用法：python artifacts/closing-32/build-rows-update-r18.py
# 产出交 apply-rows.py 同步写回 fill.json 与验收矩阵（两载体必须一致），
# 再由 node tools/export-batch-table.mjs B03 再生 rule-table.md。
# 幂等：判据段已换新、锚点已新、r18 证据已登记时跳过，重复执行不重复追加。
import io
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILL = os.path.join(ROOT, 'artifacts', 'B03', 'fill.json')
OUT = os.path.join(ROOT, 'artifacts', 'closing-32', 'rows-update-r18.json')

# r18（用户 2026-12-09 裁决）：页面出现维护/不可用提示一律判不确定，不再抠接稿例外。
# 归属判定（服务名词、接口词、逗号子句）整体移除，loc/plan 里转述该判据的整段同步改写；
# isNormalHomepage 因删除辅助函数上移，锚点同步。
SPAN_START = '无主语告示后接账号主人的服务范围'
SPAN_END = '原因与时段补语说的是当前页面；'
NEW_RULE = (
    '补语不参与判定——用户 2026-12-09 裁决：停用账号的定期探活中，页面只要出现'
    '维护/不可用提示一律判不确定，不再从这类提示里抠接稿例外（告示后接接稿名词、接口词、'
    '并列项、客户范围、时段都不改变结论；`for maintenance, work will resume after we process '
    'queued requests`、`for API, mobile, and browser requests` 同判不确定）；账号本人作主语的'
    '句子（`I am currently unavailable for commissions`、`My commission page is temporarily '
    'unavailable`）仍是资料内容，'
)
OLD_ANCHOR = 'page-identity.js:238-249'
NEW_ANCHOR = 'page-identity.js:121-132'

EV_SUFFIX = (
    '；F-12 r18（用户 2026-12-09 裁决）：停用账号定期探活中页面只要出现维护/不可用提示一律判'
    '不确定，不再抠接稿例外——`for maintenance, work will resume after we process queued '
    'requests`、`for API, mobile, and browser requests` 两项反例同判不确定；'
    'tests/unit/account-health/155-notice-fail-safe.test.mjs（F-12 r18：两项反例与全部接稿措辞'
    '同判不确定，账号本人状态句仍是资料内容）；'
    'tests/integration/b03/155-homepage-notice-vocabulary.test.mjs（F-12 r18 真实停用链逐例：'
    '两项反例与全部接稿措辞保持停用并复检，账号本人状态句与正常资料页恢复）'
)
# 用例文件已更名：历史条目里的旧路径改指向现存文件，并标注原名。
OLD_REF = '155-notice-attribution.test.mjs（F-12 r'
NEW_REF = '155-notice-fail-safe.test.mjs（原 155-notice-attribution.test.mjs；F-12 r'
# 历史条目里「接稿措辞判恢复」的断言按裁决统一改为不确定，一处登记。
SUPERSEDE = (
    '；用户 2026-12-09 裁决：上述 r11—r17 条目中「接稿范围/接稿措辞判恢复」的断言一律改为同判'
    '不确定（`for commissions`/`for custom commissions`/`for custom illustration commissions`/'
    '`for requests from new clients`/`PORTRAIT requests`/`for Discord server icon commissions`/'
    '`for Discord server icon design requests`/`to new clients`/`while I …`）'
)

with io.open(FILL, encoding='utf-8') as f:
    fill = json.load(f)
rows = fill['rows']


def take(seq):
    r = rows[seq]
    return {'id': r['id'], 'loc': r['loc'], 'plan': r['plan'], 'ev': r['ev'], 'status': r['status']}


def apply_rule(r, field, seq):
    text = r[field]
    if NEW_RULE in text:
        return
    start = text.find(SPAN_START)
    end = text.find(SPAN_END)
    if start < 0 or end < 0 or end < start:
        raise SystemExit(f'seq {seq} {field} 未命中判据段')
    r[field] = text[:start] + NEW_RULE + text[end:]


def apply_anchor(r, field, seq):
    if OLD_ANCHOR in r[field]:
        r[field] = r[field].replace(OLD_ANCHOR, NEW_ANCHOR)
        return
    if NEW_ANCHOR not in r[field]:
        raise SystemExit(f'seq {seq} {field} 未命中锚点')


def rebuild_ev(ev):
    base = ev[:-len(EV_SUFFIX)] if ev.endswith(EV_SUFFIX) else ev
    base = base.replace(OLD_REF, NEW_REF)
    if SUPERSEDE not in base:
        base += SUPERSEDE
    return base + EV_SUFFIX


upd = {}
for seq in ('148', '156', '158'):
    r = take(seq)
    apply_rule(r, 'loc', seq)
    apply_rule(r, 'plan', seq)
    apply_anchor(r, 'loc', seq)
    r['ev'] = rebuild_ev(r['ev'])
    upd[seq] = r

with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(upd, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f'OK rows={len(upd)} -> {os.path.relpath(OUT, ROOT)}')
