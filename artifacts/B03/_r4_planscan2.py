# -*- coding: utf-8 -*-
# §三(a) 补充：真正「不带关键词先验」——全量逐句 dump + 独立机制交叉检测。
# scan1 (_r4_planscan.py) 用广撒网 TERMS 做召回；本脚本不预设「哪些词算完成态」，
# 而是把 196 行 plan 的每一句全部列出供逐句语义裁定，并用 3 套与 scan1 不同的独立机制交叉召回。
import json, re
d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
rows = {str(k): v for k, v in d['rows'].items()}
O = open('artifacts/B03/_r4_planscan2.out', 'w', encoding='utf-8')
def p(*a):
    print(*a, file=O)

SPLIT = re.compile(r'[；。]')

allc = []
for s in sorted(rows, key=lambda x: int(x)):
    r = rows[s]
    for i, c in enumerate([c.strip() for c in SPLIT.split(r['plan']) if c.strip()], 1):
        allc.append((s, r['id'], r['status'], i, c))

# --- 机制 A：全量逐句 dump（无任何关键词先验，供人工逐句语义裁定）---
p('=== A. 全量逐句 dump（196 行 plan 全部句子，无关键词先验）===')
p('格式 C|seq|id|status|第几句|原句')
for s, rid, st, i, c in allc:
    p('C|' + s + '|' + rid + '|' + st + '|' + str(i) + '|' + c)
p('TOTAL_ROWS=' + str(len(rows)) + ' TOTAL_CLAUSES=' + str(len(allc)))

# --- 机制 B：plan 是否回显了 status 字面词（「这条完成了/没完成」最直接的形式）---
p('')
p('=== B. plan 中回显 status 字面词（已实现/未实现/已验收/未验收）===')
STAT = ['已实现', '未实现', '已验收', '未验收']
for s, rid, st, i, c in allc:
    hit = [t for t in STAT if t in c]
    if hit:
        p('B|seq=' + s + '|' + rid + '|' + st + '|clause' + str(i) + '|' + ','.join(hit) + '|' + c)

# --- 机制 C：自指主语 + 判定/完成动词（结构性，不依赖完成态词表）---
p('')
p('=== C. 自指主语（本条/本行/此条/该条/本批/本需求）+ 完成或判定动词 结构命中 ===')
SELF = re.compile(r'(本条|本行|此条|该条|这条|本需求|该需求|本项|本批|本阶段)')
VERDICT = re.compile(r'(完成|实现|落地|闭环|收口|交付|验收|判|定|符|具备|就绪|到位|达标|缺|尚|未提供|未建|不验|代验|另立|固定|只验|只看|只登记)')
for s, rid, st, i, c in allc:
    if SELF.search(c) and VERDICT.search(c):
        p('C|seq=' + s + '|' + rid + '|' + st + '|clause' + str(i) + '|' + c)

# --- 机制 D：扩展完成态词（scan1 TERMS 未收录的同义/近义替换）---
p('')
p('=== D. 扩展完成态/缺失态词（scan1 TERMS 未含，含同义替换）===')
T1 = set(['已具备', '已闭环', '尚缺', '未闭环', '部分完成', '已完成', '未完成',
          '已实现', '未实现', '已验收', '未验收', '不符', '未落地', '已移除',
          '本批不实现', '不代验', '不据此判', '判据与验收同', '本条固定',
          '不验存储拓扑', '本条验收只看', '只登记为待决', '判已实现', '判不符',
          '已解决', '已确认', '已人工核实', '已正常加载', '已选', '伪报完成',
          '标为已完成', '记为已完成', '已证伪', '已入库', '已核实', '已拥有'])
EXT = ['闭环', '暂缺', '尚无', '已落地', '已交付', '已收口', '就绪', '到位', '达标',
       '齐备', '全备', '已齐', '已无', '未提供', '具备', '收口', '完成态',
       '已备', '备齐', '配齐', '已支持', '已覆盖', '已满足', '已具有', '具有',
       '已存在', '已登记', '已建', '已建成', '待建', '待实现', '待补', '待验',
       '未建', '未交付', '未就绪', '未到位', '缺口', '留白', '缺件', '不闭环',
       '未收口', '已封闭', '已具备', '已齐备', '已达标', '已就位', '已配齐',
       '未具备', '尚未', '暂未', '仍缺', '已完结', '完结', '已了结', '了结']
EXT = [t for t in EXT if t not in T1]
for s, rid, st, i, c in allc:
    hit = [t for t in EXT if t in c]
    if hit:
        p('D|seq=' + s + '|' + rid + '|' + st + '|clause' + str(i) + '|' + ','.join(hit) + '|' + c)
O.close()
print('done')
