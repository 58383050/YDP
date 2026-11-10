# -*- coding: utf-8 -*-
# 汇总 §三(a) 四套召回机制的候选句，逐句给出「是否验收断言」裁定，输出 markdown 表。
import json, re
d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
rows = {str(k): v for k, v in d['rows'].items()}
O = open('artifacts/B03/_r4_table.out', 'w', encoding='utf-8')
def p(*a): print(*a, file=O)

SPLIT = re.compile(r'[；。]')
TERMS = ['已具备', '已闭环', '尚缺', '未闭环', '部分完成', '已完成', '未完成',
         '已实现', '未实现', '已验收', '未验收', '不符', '未落地', '已移除',
         '本批不实现', '不代验', '不据此判', '判据与验收同', '本条固定',
         '不验存储拓扑', '本条验收只看', '只登记为待决', '判已实现', '判不符',
         '已解决', '已确认', '已人工核实', '已正常加载', '已选', '伪报完成',
         '标为已完成', '记为已完成', '已证伪', '已入库', '已核实', '已拥有']
STAT = ['已实现', '未实现', '已验收', '未验收']
SELF = re.compile(r'(本条|本行|此条|该条|这条|本需求|该需求|本项|本批|本阶段)')
VERDICT = re.compile(r'(完成|实现|落地|闭环|收口|交付|验收|判|定|符|具备|就绪|到位|达标|缺|尚|未提供|未建|不验|代验|另立|固定|只验|只看|只登记)')
T1 = set(TERMS)
EXT = ['闭环', '暂缺', '尚无', '已落地', '已交付', '已收口', '就绪', '到位', '达标',
       '齐备', '全备', '已齐', '已无', '未提供', '具备', '收口', '完成态',
       '已备', '备齐', '配齐', '已支持', '已覆盖', '已满足', '已具有', '具有',
       '已存在', '已登记', '已建', '已建成', '待建', '待实现', '待补', '待验',
       '未建', '未交付', '未就绪', '未到位', '缺口', '留白', '缺件', '不闭环',
       '未收口', '已封闭', '已具备', '已齐备', '已达标', '已就位', '已配齐',
       '未具备', '尚未', '暂未', '仍缺', '已完结', '完结', '已了结', '了结']
EXT = [t for t in EXT if t not in T1]

clauses = []
for s in sorted(rows, key=lambda x: int(x)):
    r = rows[s]
    for i, c in enumerate([c.strip() for c in SPLIT.split(r['plan']) if c.strip()], 1):
        clauses.append((s, r['id'], r['status'], i, c))

# 类别判定（按命中词/结构归类，用于说明「为什么是/不是验收断言」）
RANGE_T = set(['本批不实现', '不代验', '不据此判', '判据与验收同', '本条固定',
               '不验存储拓扑', '本条验收只看', '只登记为待决', '判不符',
               '本批不据此判不符'])
NOTE_T = set(['已移除'])
CHOICE_T = set(['部分完成'])
VERDICT_T = set(['已实现', '判已实现'])
DOMAIN_T = set(['已核实', '已证伪', '已确认', '已选', '已完成', '记为已完成',
                '已解决', '未完成', '已验收', '未验收', '已人工核实', '已正常加载',
                '已入库', '已拥有', '伪报完成', '标为已完成', '不符'])

def classify(s, c, mechs):
    t = [x for x in TERMS if x in c]
    if ('判已实现' in c) or ('也不因缺少旧基线判已实现' in c):
        return '完成判定句（B-2 阻断）', '否'
    if any(x in c for x in ['本条固定', '判据与验收同', '本条验收只看', '不验存储拓扑',
                            '本批不代验', '本批不据此判不符', '本批不实现', '只登记为待决',
                            '本批不填', '本批不自拟', '本批不指定', '本批登记不实现',
                            '本行不重复验收', '本条不重复验收', '不另立第二套', '本条只作为',
                            '范围限定', '依据引注', '不属本条判据', '不作本条通过条件',
                            '不构成通过条件', '不为本条新增任何断言', '本引注',
                            '本批按正文只验', '只验', '本条验收以', '通过条件仅限',
                            '均为所选路线的属性', '属路线属性', '不作本条通过条件',
                            '执行算法本身不作为本条通过条件', '不把文件夹内部文件增删纳入本条判据',
                            '主键形态本身不构成通过条件', '本批按正文', '不自拟']):
        return '验收范围/口径声明（怎么验、验什么、不验什么、归哪批）', '是'
    if any(x in c for x in ['已移除', '整改', '旧文本']):
        return '二审整改附注（记录旧文本删除的事实，非本条完成结论）', '是'
    if '[选择]' in c or '理由＝' in c or '替代方案' in c or '适用前提' in c:
        return '已标 [选择] 的设计取舍与理由（重做协议 4）', '是'
    if any(x in c for x in DOMAIN_T):
        return '领域对象状态词／原文术语（验收断言所操作对象的状态）', '是'
    return '验收断言（动作＋怎么验）', '是'

out_rows = []
for (s, rid, st, i, c) in clauses:
    mechs = []
    t = [x for x in TERMS if x in c]
    if t: mechs.append('A(广撒网:' + ','.join(t) + ')')
    if any(x in c for x in STAT): mechs.append('B(status词)')
    if SELF.search(c) and VERDICT.search(c): mechs.append('C(自指+判定)')
    ext = [x for x in EXT if x in c]
    if ext: mechs.append('D(扩展词:' + ','.join(ext) + ')')
    if not mechs: continue
    cat, isassert = classify(s, c, mechs)
    out_rows.append((s, rid, i, c, '｜'.join(mechs), cat, isassert))

p('| seq | id | 命中句（plan 原句） | 命中机制 | 是否验收断言 | 类别／裁定 |')
p('|---|---|---|---|---|---|')
for (s, rid, i, c, m, cat, isassert) in out_rows:
    cc = c.replace('|', '\\|')
    p('| ' + s + ' | ' + rid + ' | ' + cc + ' | ' + m + ' | ' + isassert + ' | ' + cat + ' |')
p('')
p('CANDIDATE_CLAUSES=' + str(len(out_rows)))
p('NOT_ASSERT=' + str(sum(1 for r in out_rows if r[6] == '否')))
p('IS_ASSERT=' + str(sum(1 for r in out_rows if r[6] == '是')))
O.close()
print('done')
