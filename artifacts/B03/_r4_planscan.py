# -*- coding: utf-8 -*-
# §三(a) 不带关键词先验的 196 行 plan 重扫：广撒网列出所有「完成态」措辞句子，供逐句裁定。
import json, re
O = open('artifacts/B03/_r4_planscan.out', 'w', encoding='utf-8')
def p(*a):
    print(*a, file=O)
d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
rows = {str(k): v for k, v in d['rows'].items()}

# 广撒网：完成态 / 未完成态 / 判定词 / 跨批范围词（先验尽量宽，不做预设结论）
TERMS = ['已具备', '已闭环', '尚缺', '未闭环', '部分完成', '已完成', '未完成',
         '已实现', '未实现', '已验收', '未验收', '不符', '未落地', '已移除',
         '本批不实现', '不代验', '不据此判', '判据与验收同', '本条固定',
         '不验存储拓扑', '本条验收只看', '只登记为待决', '判已实现', '判不符',
         '已解决', '已确认', '已人工核实', '已正常加载', '已选', '伪报完成',
         '标为已完成', '记为已完成', '已证伪', '已入库', '已核实', '已拥有']
# 按句切分（；。！ 与括号内的分句也切开，便于逐句裁定）
SPLIT = re.compile(r'[；。]')

p('=== §三(a) 196 行 plan 广撒网重扫（完成态措辞命中句） ===')
p('说明：TERMS 仅用于「召回」，是否构成完成判定由逐句人工裁定，命中不等于违规。')
total_hits = 0
per_row = {}
for s in sorted(rows, key=lambda x: int(x)):
    r = rows[s]
    plan = r['plan']
    clauses = [c.strip() for c in SPLIT.split(plan) if c.strip()]
    hits = []
    for c in clauses:
        matched = [t for t in TERMS if t in c]
        if matched:
            hits.append((c, matched))
    if hits:
        per_row[s] = (r['id'], r['status'], hits)
        total_hits += len(hits)
for s, (rid, st, hits) in per_row.items():
    p('SEQ|' + s + '|' + rid + '|' + st + '|clauses=' + str(len(hits)))
    for c, matched in hits:
        p('   HIT[' + ','.join(matched) + ']|' + c)
p('ROWS_WITH_HITS=' + str(len(per_row)) + ' TOTAL_HIT_CLAUSES=' + str(total_hits))

# 单独：ev 是否按名字引用了 24 个 zero-call 函数符号
p('')
p('=== ev 是否引用函数符号（24 个 zero-call 名字在 196 行 ev 中的字面命中） ===')
ZERO = ['applyArtistNames', 'autoAssociate', 'checkArchivedAccounts', 'confirmArtist',
        'cumulativeCheckDays', 'effectiveOwnership', 'falsifyAlias', 'handle', 'httpGet',
        'membershipOf', 'mergeArtistFolders', 'planAfterCatchup', 'publishPanel',
        'publishReview', 'registerArtist', 'renameArtist', 'renameArtistFolder',
        'resolveArchiveTarget', 'resolveMainSource', 'restoreAlias', 'runProbe',
        'societyWorksForArtist', 'sourceProjection', 'togglePanel']
for n in ZERO:
    hit = [s for s, r in rows.items() if n in r['ev'] or n in r['loc']]
    if hit:
        p('EVNAME|' + n + '|seqs=' + ','.join(sorted(hit, key=int)))
p('(above = only rows whose loc/ev literally contain the symbol; empty = none)')
O.close()
print('done')
