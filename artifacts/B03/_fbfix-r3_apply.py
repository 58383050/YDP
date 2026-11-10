# -*- coding: utf-8 -*-
"""M5 回填整改 r3（SR4-E01…E03）改账脚本——留存供复算。
E01：seq 186/194 loc 机制描述改正（实读源码：entries.length watcher 仅 measure；exceptionOrder :307 同长度早退）。
E02：seq 579/551 loc 降回 ev 可支撑范围。
E03：CSV 第 131 行（G-CAND-136，0-based 130）原始字节从 csv-pre-fbfix-r2.csv 恢复。
只动 fill 4 行 loc；CSV 3 行重排 + 1 行字节恢复；不改 src/tests/ledger。"""
import csv, io, json

FILL = 'artifacts/B03/fill.json'
CSV = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
PRE2_CSV = 'artifacts/B03/snapshots/csv-pre-fbfix-r2.csv'
SNAP_FILL = 'artifacts/B03/snapshots/fill-pre-fbfix-r3.json'
SNAP_CSV = 'artifacts/B03/snapshots/csv-pre-fbfix-r3.csv'

raw = open(FILL, 'rb').read()
pre_r3 = open(SNAP_FILL, 'rb').read()
if raw != pre_r3:
    # 续跑：核验 fill 已处预期 r3 态（恰 4 行 loc 变更、分布不变）
    pre = json.loads(pre_r3); cur = json.loads(raw)
    ch = [(k, fld) for k in cur['rows'] for fld in ('status', 'loc', 'ev', 'depends', 'id')
          if cur['rows'][k].get(fld) != pre['rows'][k].get(fld)]
    assert sorted(ch) == sorted([('551', 'loc'), ('186', 'loc'), ('194', 'loc'), ('579', 'loc')]), \
        'fill 当前状态既非改前也非预期 r3 态: %s' % ch
    print('fill: 已应用（续跑核验通过）')
f = json.loads(raw)
assert len(f['rows']) == 196

# ---------- E01：机制描述改正（186/194） ----------
old_bad = '②`entries.length` watcher（ArtistPanel.vue:300-302）长度变化即早退，列表增长时不重新锚定当前待办画师。'
fix_tail_186 = ('②真实机制（r3 实读源码改正）：锚定入口 `exceptionOrder` watcher（ArtistPanel.vue:305-313）在 :307 '
 '`next.length === before.length` 同长度变化即早退——成员更换 [1,2,3]→[1,3,4] 不定位（二审实跑复现）；'
 '`entries.length` watcher（:300-302）仅调 `measure`、不含锚定逻辑；'
 '长度增长 [1,2,3]→[1,2,3,4] 走 `focusNextException`（二审实跑「调用定位」），定位唯一性义务仍不成立。')
old194 = '②列表增长时 watcher 早退不锚定。'
fix_tail_194 = ('②真实机制（r3 实读源码改正）：`exceptionOrder` watcher :307 同长度变化早退——[1,2,3]→[1,3,4] 不定位（二审实跑复现）；'
 '`entries.length` watcher 仅调 `measure`；[1,2,3]→[1,2,3,4] 走 `focusNextException`（二审实跑「调用定位」），定位唯一性义务仍不成立。')

loc186 = f['rows']['186']['loc']
if old_bad in loc186:
    f['rows']['186']['loc'] = loc186.replace(old_bad, fix_tail_186)
else:
    assert 'r3 实读源码改正' in loc186, '186 loc 既非原句也非已改'
loc194 = f['rows']['194']['loc']
if old194 in loc194:
    f['rows']['194']['loc'] = loc194.replace(old194, fix_tail_194)
else:
    assert 'r3 实读源码改正' in loc194, '194 loc 既非原句也非已改'

# ---------- E02：579/551 降回 ev 可支撑范围 ----------
loc579 = f['rows']['579']['loc']
old579 = '已交付到该步：默认管理备份目录随图库位置派生、既有备份记录保留可查；待依赖 @B07：备份记录保留与目录导出证据。'
new579 = ('已交付到该步：默认管理备份目录随图库位置派生、旧备份目录字符串留存可查'
 '（path-config.js:79 仅把旧 backupDir 字符串推入 backupHistory；:64 仅测旧路径存在性）；'
 '待依赖 @B07：备份记录保留与目录导出证据。')
if old579 in loc579:
    f['rows']['579']['loc'] = loc579.replace(old579, new579)
else:
    assert '字符串留存可查' in loc579, '579 loc 既非原句也非已改'

loc551 = f['rows']['551']['loc']
old551 = '待依赖 @B04：账号管理面与抓取侧证据。'
new551 = '待依赖 @B04：抓取遍历数量比对证据。'
if old551 in loc551:
    f['rows']['551']['loc'] = loc551.replace(old551, new551)
else:
    assert '抓取遍历数量比对证据' in loc551, '551 loc 既非原句也非已改'

open(FILL, 'wb').write((json.dumps(f, ensure_ascii=False, indent=2) + '\n').encode())

# ---------- CSV：194/202 行 c7/c9 同步 + 130 行原始字节恢复 ----------
clines = open(CSV, 'rb').read().split(b'\r\n')
assert len(clines) == 557 and clines[-1] == b'', 'CSV 原始行结构异常'
pre2 = open(PRE2_CSV, 'rb').read().split(b'\r\n')
assert len(pre2) == 557, 'pre2 快照行结构异常'

# E03：G-CAND-136 行（split 索引 129；二审「0-based 130」实测为 129——含表头计数差 1，以字节实测为准）恢复 r2 改前原始字节
assert clines[129].startswith(b'G-CAND-136,') and pre2[129].startswith(b'G-CAND-136,'), '129 行非 G-CAND-136'
clines[129] = pre2[129]

# E01：G-CAND-194 / G-CAND-202 c7 同步 fill 新 loc，c9 追加 r3 说明
rows = list(csv.reader(io.StringIO(open(CSV, 'rb').read().decode('utf-8-sig'))))
targets = {'G-CAND-194': ('186', None), 'G-CAND-202': ('194', None)}
seen = {}
for i, r in enumerate(rows):
    if r and r[0] in targets:
        seq = targets[r[0]][0]
        r[6] = f['rows'][seq]['loc']
        assert '回填整改 r2' in r[8]
        r[8] += ' 回填整改 r3：机制描述改正——早退在 exceptionOrder :307 同长度变化，entries.length watcher 仅 measure。'
        seen[r[0]] = i
assert set(seen) == set(targets), 'CSV 目标行未命中'

# 行序对齐：rows 0-based == clines split 索引（clines[0]=表头行）；重排行单独 writerow（lineterminator=''）
final = list(clines)
for gid, idx in seen.items():
    b = io.StringIO()
    csv.writer(b, lineterminator='').writerow(rows[idx])
    final[idx] = b.getvalue().encode('utf-8')
assert len(final) == 557 and final[-1] == b''
open(CSV, 'wb').write(b'\r\n'.join(final))
print('OK')
