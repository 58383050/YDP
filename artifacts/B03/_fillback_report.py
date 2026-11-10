# -*- coding: utf-8 -*-
import json

report = json.load(open('/tmp/report-data.json', encoding='utf-8'))
fill = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))['rows']
g2seqs = {}
for seq, r in fill.items():
    if r['id'].startswith('G-CAND'):
        g2seqs.setdefault(r['id'], []).append(seq)
fillable = [l.strip() for l in open('/tmp/fillable.csv', encoding='utf-8') if l.strip()]

m1 = ["11", "12", "56", "58", "67", "72"] + [str(i) for i in range(537, 560)] + [str(i) for i in range(561, 565)]
m2 = [str(i) for i in range(565, 594)]
m3 = [str(i) for i in range(144, 185)] + ["560"]
ALL = m1 + m2 + m3

def ms(s):
    if s in m1: return 'M1'
    if s in m2: return 'M2'
    return 'M3'

order = m1 + m2 + m3
L = []
L.append('# B03 fillback-r1：M1/M2/M3 账目回填报告（2026-11-08）')
L.append('')
L.append('范围：仅证据回填，不改产品代码、不改测试、不改构造方案。')
L.append('')
L.append('## 1. 结论')
L.append('')
L.append('- 回填 seq 数：104（M1 33 + M2 29 + M3 42）')
L.append('- 已实现 100 / 未实现 4（552 移交 M4；555、558、564 UI 展示面随 M5，按方案 §8 M1 出口登记如实处理）')
L.append('- 勾选表：B03 的 126 行 G-CAND 中填 47 行（状态「已实现/已验收」），保持默认 79 行（M4 28 行、M5/M6 51 行）')
L.append('- 全量测试：`node --test`（unit+integration）276 pass / 0 fail；Playwright E2E 21 passed。输出：`artifacts/B03/fillback-r1-test.log`')
L.append('- CSV 自检：556 行不变；47 个填写行的其余列与源件逐列一致；19 行后发裁决未被本任务改动（REQ-D019-2/3 在本任务之前已填，本任务未触碰）')
L.append('')
L.append('## 2. 104 条逐条表（seq｜规则ID｜实现位置｜证据｜判定）')
L.append('')
L.append('| seq | 规则ID | 实现位置 | 证据 | 判定 |')
L.append('|---:|---|---|---|---|')
for s in order:
    e = report[s]
    ev = e['ev'].lstrip('；')
    ev = ev.replace('；', '；<br>').replace('|', '\\|')
    loc = e['loc'].replace('|', '\\|')
    L.append(f"| {s} | {fill[s]['id']} | {loc} | {ev} | {e['status']} |")
L.append('')
L.append('### 未实现 4 条的缺口说明')
L.append('')
L.append('| seq | 缺哪一面 |')
L.append('|---:|---|')
L.append('| 552 | 实现落点 `src/server/attribution/ownership.js` 未建。M1 出口已按 `artifacts/B03/evidence/m1-deferred.md` §1 移交 M4；`tests/` 无 552 命名用例。 |')
L.append('| 555 | UI 展示面（SearchCandidates.vue / SourceManagerModal.vue）与入口枚举 E2E 未建，随 M5（方案 §8 M1 出口登记）。服务端入口面已实现并绿：`tests/integration/identity/routes.test.js:40` 起共 7 例。 |')
L.append('| 558 | UI 展示面（RowStatus.vue 画师行状态位）未建，随 M5。服务端读模型已备并绿：`tests/integration/identity/repository.test.js:156`。 |')
L.append('| 564 | UI 展示面（ArtistRow.vue 悬停展示）未建，随 M5。服务端数据面已实现并绿：`tests/integration/identity/names.test.js:87`。 |')
L.append('')
L.append('## 3. 勾选表覆盖统计（126 行 G-CAND）')
L.append('')
L.append('填 47 行 / 保持默认 79 行。填写判据：该 G 行对应 seq 全部落在 M1/M2/M3 且均已实现。')
L.append('')
L.append('### 已填 47 行')
L.append('')
byM = {'M1': [], 'M3': []}
for g in fillable:
    seq = g2seqs[g][0]
    byM['M1' if seq in m1 else 'M3'].append(g)
L.append('- M1（6 行，seq 11/12/56/58/67/72）：' + '、'.join(byM['M1']))
L.append('- M3（41 行，seq 144—184）：' + '、'.join(byM['M3']))
L.append('- M2 的 29 条 seq 均为 GM 规则，无对应 G-CAND 行（GM 行只回填 fill.json，不占勾选表行）。')
L.append('')
L.append('### 保持默认 79 行（逐行原因）')
L.append('')
L.append('| 保持默认行数 | 原因 | 涉及 G 行（对应 seq） |')
L.append('|---:|---|---|')
m4 = [g for g in g2seqs if g not in fillable and g2seqs[g][0] in
      ('63', '472', '473', '474', '475', '476', '477', '478', '479') or
      (g not in fillable and 481 <= int(g2seqs[g][0]) <= 499)]
m56 = [g for g in g2seqs if g not in fillable and g not in m4]
L.append('| 28 | 归属 M4（方案 r4 尚在审，未编码；63、472—479、481—499） | ' + '、'.join(f"{g}({','.join(g2seqs[g])})".replace(',', '/') for g in sorted(m4, key=lambda x: g2seqs[x][0])) + ' |')
L.append('| 51 | 归属 M5/M6（未开工：M5 51 条 seq、M6 13 条 seq；含 5 个双 seq 的 G-CAND-126…130） | ' + '、'.join(f"{g}({','.join(g2seqs[g])})".replace(',', '/') for g in sorted(m56, key=lambda x: g2seqs[x][0])) + ' |')
L.append('')
L.append('另：SUP-06 / SUP-11 / SUP-13 三行保持默认（M4/M6 出口才执行，本任务一行未勾）。')
L.append('')
L.append('## 4. 全量测试输出摘要')
L.append('')
L.append('```')
L.append('$ npm test            # node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"')
L.append('ℹ tests 276 / pass 276 / fail 0 / cancelled 0 / skipped 0')
L.append('$ npx playwright test # e2e（account-buttons-visual / account-buttons-interaction / smoke）')
L.append('  21 passed (8.3s)')
L.append('```')
L.append('')
L.append('机器原文：`artifacts/B03/fillback-r1-test.log`（2026-11-08 本次运行落盘）。')
L.append('104 条 seq 中 100 条已实现行均有以其 seq 命名的用例且本次运行通过（174—184 十一条在 E2E 段，其余在 node --test 段）；552 无用例（未实现）。')
L.append('')
L.append('## 5. 自检')
L.append('')
L.append('- fill.json：196 行不变；仅 104 行的 status/loc/ev 三字段变化（对其余 92 行与全部 id/plan 字段做了逐行程序比对，无差异）；JSON 可解析。')
L.append('- 勾选表 CSV：仍 556 行；BOM/CRLF 与建立时一致；47 个填写行只改「新工程实现位置」「实际证据」「状态」三列，其余 7 列与源件（`_intake/extracted/.../G_需求到新实现_验收矩阵.csv`）逐列一致；字段内无 ASCII 逗号、无引号；前 536 行中未填行保持字节不动；19 行后发裁决未被本任务改动（其中 REQ-D019-2/3 在本任务开始前已为非默认值，属 M2 收口时既有登记，本任务未触碰）。')
L.append('- 证据可回查：实现位置为 `文件:行` 且均含该 seq 的规则锚注（本文表内每行由脚本从当前仓库源码提取，非人工誊写）；用例名均可在 `fillback-r1-test.log` 检索。')
L.append('- 副作用说明：为刷新证据重跑了 Playwright，`artifacts/B03/screenshots/` 下截图文件按本次运行重新生成（字节级变化，内容同场景）。')
L.append('')
L.append('## 6. 最高要求第 2—5 项逐条表态')
L.append('')
L.append('2. **模块化**：本任务零代码改动，只在账目层补指针；实现位置本身即按域分层（identity / library / account-health / platform / web），依赖单向已有 `tests/unit/*/dependency-direction.test.js`、`import-graph.test.js`、`domain-boundary.test.js` 把守，本次全绿。')
L.append('3. **禁止补丁套补丁**：回填不新建任何「装修补丁文件」；fill.json 与勾选表是方案 §9.5 既有职责内的账目文件，证据指针直接指向唯一权威实现点（如绑定写入只有 binding.js 一处、改名只经 renamer.js），未发现同一规则第二实现。')
L.append('4. **禁止给不存在的东西加判定**：未为未建面（552/555/558/564 的缺面、M4/M5/M6 全部）标任何「已实现」；4 条未实现行如实登记缺哪一面，79 行勾选表保持默认；未新增任何校验器或判定分支。')
L.append('5. **必须留下良好的修改空间**：每个事实只在账目里表示一次——fill.json 的 ev 指向用例与日志，勾选表三列与 fill.json 同源生成（未复制粘贴第二份描述）；未在 notes 或规则正文追加任何文字，后续 M5/M6 完工后按同一脚本口径续填即可。')
L.append('')

open('artifacts/B03/fillback-report-r1.md', 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')
print('report written, lines:', len(L))
