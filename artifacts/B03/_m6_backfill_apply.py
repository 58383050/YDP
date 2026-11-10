#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""B03 M6 收口：13 条引用记录行回填（§9.5「跟随主记录回填，不另判」）。
只动 fill.json 这 13 行的 status/ev（1028 只追加 ev）；CSV 本轮零触碰（F17 行不在 G-CAND 勾选表）。
内置断言：快照一致、196 键、变更字段恰好、分布 94/44/58。"""
import json, hashlib, sys

FILL = 'artifacts/B03/fill.json'
SNAP = 'artifacts/B03/snapshots/fill-pre-m6.json'
DAY = '2026-11-10'

raw = open(FILL, 'rb').read()
assert raw == open(SNAP, 'rb').read(), 'fill.json 与改前快照不一致，拒绝开写'
f = json.loads(raw)
assert len(f['rows']) == 196

# 锚行 → 引用行 → 追加的 ev 证据索引（锚行用例名均实测于 tests/e2e/，锚行状态为回填时点实况）
M6 = 'M6 收口(' + DAY + ')'
APPEND = {
    '1009': ('126', '已实现',
             '锚行证据＝e2e source-manager 用例（tests/e2e/artist-panel/source-manager.spec.js，'
             'tests/ 内 seq 命名用例覆盖渲染/焦点圈定/Esc/写入两入口）；锚行 loc 字面锚 SourceManagerModal.vue。'),
    '1010': ('127', '已实现',
             '锚行证据＝e2e 用例 panel-shell 127（tests/e2e/artist-panel/panel-shell.spec.js，'
             '离栏收起/延迟内回入取消/模态期暂停）；锚行 loc 字面锚 ArtistPanel.vue scheduleLeave/cancelLeave。'),
    '1013': ('129', '已实现',
             '锚行证据＝甲类缺席可证（grep v-navigation-drawer|nav_drawer|navigation-drawer → 0 命中）'
             '＋aside 唯一（App.vue `<div data-testid="panel-host">`）；引用记录，不另判。'),
}
for ref, anchor in [('1019', '175'), ('1020', '176'), ('1021', '177'), ('1022', '178'),
                    ('1023', '179'), ('1024', '180'), ('1025', '181'), ('1026', '182'),
                    ('1027', '183')]:
    APPEND[ref] = (anchor, '已实现',
                   '锚行证据＝tests/e2e/account-buttons-visual.spec.js 对应 seq 命名用例（锚行 ev 所引行号）；'
                   '引用记录，不另判。')
APPEND['1028'] = ('184', None,
                  '锚行 seq 184 现状＝未实现（局部已实现：悬停精简提示/右键详细记录入口已交付；'
                  '缺段＝详细记录进入既有 F13 处理入口，随 M4 待提供的登记见锚行 ev）；'
                  '引用记录跟随锚行保持未实现，不另判（§9.5）。')

changed = []
for ref, (anchor, new_status, note) in APPEND.items():
    row = f['rows'][ref]
    assert '引用记录' in row['loc'] and ('跟随 seq ' + anchor) in row['loc'], ref + ' 落点非跟随 ' + anchor
    ev = row['ev']
    assert M6 not in ev, ref + ' 已含 M6 收口追加，勿重复执行'
    if new_status is not None:
        assert row['status'] == '未实现', ref + ' 现状非未实现'
        row['status'] = new_status
        ev += '\n' + M6 + '：状态与 seq ' + anchor + ' 同步（已实现）；' + note
        changed.append((ref, 'status'))
    else:
        ev += '\n' + M6 + '：' + note
        changed.append((ref, 'ev only'))
    row['ev'] = ev
    changed.append((ref, 'ev'))

out = json.dumps(f, ensure_ascii=False, indent=2) + '\n'
open(FILL, 'wb').write(out.encode())

# ---- 终验断言 ----
f2 = json.loads(open(FILL, 'rb').read())
assert len(f2['rows']) == 196
pre = json.loads(open(SNAP, 'rb').read())
diff = []
for k in f2['rows']:
    for fld in ('status', 'loc', 'ev', 'depends', 'id', 'plan'):
        if f2['rows'][k].get(fld) != pre['rows'][k].get(fld):
            diff.append((k, fld))
expect = {('1028', 'ev')}
for ref in APPEND:
    if ref != '1028':
        expect.add((ref, 'status'))
    expect.add((ref, 'ev'))
assert set(diff) == expect, '变更字段超界: ' + str(set(diff) ^ expect)
dist = {}
for v in f2['rows'].values():
    dist[v['status']] = dist.get(v['status'], 0) + 1
assert dist == {'已实现': 94, '待依赖': 44, '未实现': 58}, '分布异常: ' + str(dist)
print('M6 backfill OK; changed fields =', len(diff), '; dist =', dist)
print('sha256 =', hashlib.sha256(out.encode()).hexdigest()[:16], '; bytes =', len(out.encode()))
