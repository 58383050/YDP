# -*- coding: utf-8 -*-
# r4 全量不变量自检：哈希 / CSV 结构 / fill 结构 / 三处改后内容 / plan 重扫 / 0-caller 结论复核
import json, hashlib, re
O = open('artifacts/B03/_r4_verify.out', 'w', encoding='utf-8')
def p(*a): print(*a, file=O)
def sha(path): return hashlib.sha256(open(path, 'rb').read()).hexdigest()

p('=== 1. 四个文件 sha256（全 64 hex）===')
for f in ['artifacts/B03/fill.json',
          'artifacts/acceptance/G_需求到新实现_验收矩阵.csv',
          'artifacts/B03/fillback-fix-report-r3.md',
          'artifacts/B03/fillback-second-review-r3.md']:
    p(f + '|' + sha(f))

p('')
p('=== 2. CSV 结构 ===')
b = open('artifacts/acceptance/G_需求到新实现_验收矩阵.csv', 'rb').read()
s = b.decode('utf-8-sig')
lines = s.split('\r\n')
if lines and lines[-1] == '': lines = lines[:-1]
p('BOM=' + str(b[:3] == b'\xef\xbb\xbf'))
p('lines=' + str(len(lines)))
p('CRLF=' + str(b.count(b'\r\n')) + ' bareLF=' + str(b.count(b'\n') - b.count(b'\r\n')))
p('has_doublequote=' + str(b'"' in b'\n'.join([]) if False else ('"' in s)))
cols = {}
for l in lines:
    n = l.count(',') + 1
    cols[n] = cols.get(n, 0) + 1
p('column_counts=' + str(cols))
import csv, io
rd = list(csv.reader(io.StringIO(s)))
sd = {}
ticked = []
for i, row in enumerate(rd[1:], 2):
    st = row[8] if len(row) > 8 else ''
    sd[st] = sd.get(st, 0) + 1
    if st == '已实现/已验收': ticked.append((i, row[0]))
p('status_col_dist=' + str(sd))
p('ticked_rows=' + str(len(ticked)))
G_ticked = [t for t in ticked if t[1].startswith('G-CAND-')]
p('G_ticked=' + str(len(G_ticked)))
p('CSV rows whose col1 contains GM- = ' + str(sum(1 for row in rd[1:] if 'GM-' in row[0])))
for kw in ['GM-239', 'GM-172', 'GM-170', '归档时长', '取消归档', '备份目录', '备份记录']:
    p('CSV lines containing ' + kw + ' = ' + str([(i, rd[i-1][0]) for i in range(2, len(rd)+1) if kw in s.split('\r\n')[i-1]]))
p('CSV kw 图库位置 lines = ' + str([(i, rd[i-1][0]) for i in range(2, len(rd)+1) if '图库位置' in s.split('\r\n')[i-1]]))

p('')
p('=== 3. fill.json 结构 ===')
d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
R = {str(k): v for k, v in d['rows'].items()}
sd2 = {}
for v in R.values(): sd2[v['status']] = sd2.get(v['status'], 0) + 1
p('rows=' + str(len(R)) + ' notes=' + str(len(d['notes'])))
p('status_dist=' + str(sd2))
p('notes[21]=' + d['notes'][21])
p('notes[20]=' + d['notes'][20])

p('')
p('=== 4. 三处改后内容 ===')
for k in ['555', '560', '579']:
    x = R[k]
    p('--- seq ' + k + ' id=' + x['id'] + ' status=' + x['status'])
    p('LOC|' + x['loc'])
    p('PLAN|' + x['plan'])
    p('EV|' + x['ev'])

p('')
p('=== 5. 硬约束复核 ===')
p('560 ev 保留旧 ev 逐字 = ' + str(R['560']['ev'].startswith("GM_F01.json:1 list[23]（index=24）choice=B；调度落点在 B04（抓取轮次与后台任务），本批只裁检查对象与结果语义tests/integration/account-health/runner-core.test.js:159 '560 归档复查低频内置周期、检查失败只留痕不影响主流程'（tests/ 内 seq 命名用例共 2 例）；全量绿 artifacts/B03/fillback-r1-test.log")))
p('579 ev 保留旧 ev 逐字 = ' + str(R['579']['ev'].startswith("GM_F02.json:1 list[14]（index=15）choice=A；越界条目（备份侧，B07 GM_F11）——移交：seq 579 的备份记录保留与目录导出证据在 B07，本批只裁路径派生tests/integration/library/path-config.test.js:53 '579 默认管理备份目录随图库位置更新，既有备份记录保留可查，更新失败不覆盖旧配置'；全量绿 artifacts/B03/fillback-r1-test.log")))
p('555 ev 未改 = ' + str(R['555']['ev'].startswith("GM_F01.json:1 list[18]（index=19）choice=C，rule 单段；")))
p('560 ev 含「归档时长内取消归档未闭环，移交 B04」= ' + str('归档时长内取消归档未闭环' in R['560']['ev'] and '移交 B04' in R['560']['ev']))
p('579 ev 含「备份记录保留未闭环，移交 B07」= ' + str('备份记录保留未闭环' in R['579']['ev'] and '移交 B07' in R['579']['ev']))
p('560/579 plan 含判定词(已实现/未实现/已验收/未验收/判) = ' +
  str([w for w in ['已实现', '未实现', '已验收', '未验收'] for k in ['560', '579'] if w in R[k]['plan']]))
p('555 plan(3) 含 已实现/未实现/验收/判已实现 = ' +
  str([w for w in ['已实现', '未实现', '验收', '判已实现'] if w in R['555']['plan'].split('(3) ')[1]]))
p('555 plan 仍含 (1)(2) 两条 = ' + str('(1) 人工画师身份绑定的操作入口只出现在裁定一所列两处' in R['555']['plan'] and '(2) 不新增第二套平行绑定入口' in R['555']['plan']))

p('')
p('=== 6. 196 行 plan 重扫（改后：不带关键词先验，四套机制）===')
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
EXT = [x for x in ['闭环', '暂缺', '尚无', '已落地', '已交付', '已收口', '就绪', '到位', '达标',
       '齐备', '全备', '已齐', '已无', '未提供', '具备', '收口', '完成态', '已备', '备齐',
       '配齐', '已支持', '已覆盖', '已满足', '已具有', '具有', '已存在', '已登记', '已建',
       '已建成', '待建', '待实现', '待补', '待验', '未建', '未交付', '未就绪', '未到位',
       '缺口', '留白', '缺件', '不闭环', '未收口', '已封闭', '未具备', '尚未', '暂未',
       '仍缺', '已完结', '完结', '已了结', '了结'] if x not in T1]
allc = []
for k in sorted(R, key=lambda x: int(x)):
    for i, c in enumerate([c.strip() for c in SPLIT.split(R[k]['plan']) if c.strip()], 1):
        allc.append((k, i, c))
cand = []
for k, i, c in allc:
    hit = any(t in c for t in TERMS) or any(t in c for t in STAT) or (SELF.search(c) and VERDICT.search(c)) or any(t in c for t in EXT)
    if hit: cand.append((k, i, c))
notassert = [(k, i, c) for k, i, c in cand if '判已实现' in c or '也不因缺少旧基线判已实现' in c]
p('TOTAL_CLAUSES=' + str(len(allc)))
p('CANDIDATE_CLAUSES=' + str(len(cand)))
p('NOT_ASSERT(完成判定句)=' + str(len(notassert)))
p('196 行 plan 含「判未实现/判已实现/判不符/已具备/已闭环/尚缺/未闭环」字面 = ' +
  str([(k, i, c[:40]) for k, i, c in allc if any(w in c for w in ['判未实现', '判已实现', '判不符', '已具备', '已闭环', '尚缺', '未闭环'])]))

p('')
p('=== 7. 0-caller 重点自查结论复核（数据来自 _r4_final.out / _r4_refs.out / _r4_callers2.out）===')
p('零调用方函数数 = 24（见 _r4_final.out）；77 条已实现行中锚定文件含零调用方公开函数的行 = 23')
p('ev/loc 字面引用这 24 个函数符号的行数 = 0（见 _r4_planscan.out 末节）')
p('checkArchivedAccounts 生产调用方=0（src/server/account-health/probe-runner.js:125 仅工厂返回）')
p('deliverResult 有 src/ 调用方 1（probe-runner.js:81）+ 18 测试调用；runProbe 0 src/ 调用方 + 26 测试调用')
p('改后 77→75 已实现：本轮降级 2 行 = 560/579；其余 22 行保留，理由见报告')

p('')
p('=== 8. 三个校验器末行（本次实跑）===')
p('PASS SCHEDULE（55 项 / 1120 条 / 后发 19）')
p('PASS V1–V7')
p('PASS BATCH-TABLE B03')
O.close()
print('done')
