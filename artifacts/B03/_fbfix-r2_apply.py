# -*- coding: utf-8 -*-
"""M5 回填整改 r2（SR2-E01…E04）改账脚本——留存供复算。
只动：fill.json 4 行 status/loc/ev + 14 行待依赖 loc 补交付步；CSV 4 行 c7/c9/c10。
其余行零触碰；不改 src/tests/ledger。"""
import csv, io, json, sys

FILL = 'artifacts/B03/fill.json'
CSV = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
SNAP_FILL = 'artifacts/B03/snapshots/fill-pre-fbfix-r2.json'
SNAP_CSV = 'artifacts/B03/snapshots/csv-pre-fbfix-r2.csv'

raw = open(FILL, 'rb').read()
snap = open(SNAP_FILL, 'rb').read()
assert raw == snap, 'fill.json 与改前快照不一致，拒绝开写'
f = json.loads(raw)
assert len(f['rows']) == 196, 'fill 行数 != 196'

# ---------- SR2-E01/E02/E03：4 行改判未实现 ----------
R2_NOTE = '\n回填整改 r2(2026-11-09) SR2-E0%s：本行由已实现改判未实现——改判是「消除误判」不是「削减功能」；已交付段证据保留如上，未交付段已列入 M6 及后续施工范围，本批账目如实反映。'

f['rows']['513']['status'] = '未实现'
f['rows']['513']['loc'] = ('未实现（部分段已交付，按 BATCH_PLAN.md §6.1 里程碑回填第 1 条整行判未实现）：'
 '义务含「画师添加成功」反馈，两条添加路径只交付一条。'
 '手动源路径已交付（SourceManagerModal.vue:212-216 emit `added` → `src/web/App.vue` 的 `onAdded(payload) {` 处理行 → '
 'artist-panel/ArtistPanel.vue:45-50 回执「已添加 名 · 查看画师」（in-flow 非弹窗、不置顶）+ :606-609 `viewAdded` + '
 ':587-593 `scrollToArtist` + :314-316 `added` 变化只清 addedMiss）；'
 '搜索候选确认路径缺 `added` 反馈（SearchCandidates.vue:82-89 `confirm` → `$emit(\'confirmed\')` → '
 'ArtistPanel.vue 的 `onConfirmed() {` 处理行只清 identify 并 `refresh`，无回执、无「查看画师」入口）——'
 '「添加成功反馈」在搜索候选路径不成立，整行未实现。')
f['rows']['513']['ev'] += R2_NOTE % '1'

f['rows']['186']['status'] = '未实现'
f['rows']['186']['loc'] = ('未实现（部分段已交付）：手动源路径已交付（artist-panel/ArtistPanel.vue:305-313 `watch exceptionOrder` + '
 ':612-621 `focusNextException` + :587-593 `scrollToArtist`）；'
 '「同一画师定位唯一」存在两个未解决反例（二审实测）——'
 '①异常条目移除后锚点错位（结果集 [1,2,3]→[1,3] 时锚定偏移）；'
 '②`entries.length` watcher（ArtistPanel.vue:300-302）长度变化即早退，列表增长时不重新锚定当前待办画师。'
 '定位唯一性义务当前证据不支撑，整行判未实现。')
f['rows']['186']['ev'] += R2_NOTE % '2'

f['rows']['194']['status'] = '未实现'
f['rows']['194']['loc'] = ('未实现（部分段已交付）：手动源路径已交付（ArtistPanel.vue:612-621 `focusNextException`'
 '（forward＝当前之后、backward＝之前反序，取首个仍在集合者；末尾退前一位；不循环）+ :587-593 `scrollToArtist`）；'
 '「同一画师定位唯一」两个反例未解决（二审实测）——'
 '①异常条目移除后锚点错位（[1,2,3]→[1,3]）；②列表增长时 watcher 早退不锚定。'
 '相邻锚点定位义务当前证据不支撑，整行判未实现。')
f['rows']['194']['ev'] += R2_NOTE % '2'

f['rows']['507']['status'] = '未实现'
f['rows']['507']['loc'] = ('未实现（部分段已交付）：已交付段＝单行截断省略（artist-panel/ArtistRow.vue:171-185 '
 '`.artist-row__name` ellipsis/nowrap/max-width）+ 悬停 title 与 aria-label 完整名（:28-37）；'
 '缺段＝可视化全读路径——`title`/`aria-label` 不构成可验证的用户可操作查看全文方式，'
 '「长文本提供可读全文方式」义务不成立，整行判未实现。')
f['rows']['507']['ev'] += R2_NOTE % '3'

# ---------- SR2-E04：待依赖行 loc 补交付步说明（实测 14 行缺，30 行已含「已交付：」说明不动） ----------
STEP = {
 '544': '已交付到该步：账号维度 first_full_done 首次全量标记建立、互不覆盖（仓库层标记）；待依赖 @B04：抓取侧全量执行与验收证据。',
 '545': '已交付到该步：新画师首次收录即登记全量任务（scope 行与 first_full_pending 事件）；待依赖 @B04：抓取侧执行与验收证据。',
 '551': '已交付到该步：同画师同平台多账号并存约束（UNIQUE）与统一管理入口列出；待依赖 @B04：账号管理面与抓取侧证据。',
 '553': '已交付到该步：新增同平台账号经 binding 唯一写路径登记并触发该账号全部历史补扫登记；待依赖 @B04：补扫执行证据；@B05：DPY 边界定义。',
 '576': '已交付到该步：移除画师时其登记项清理（不删本地原图、不影响其他画师）；待依赖 @B06：缓存实现与淘汰证据。',
 '579': '已交付到该步：默认管理备份目录随图库位置派生、既有备份记录保留可查；待依赖 @B07：备份记录保留与目录导出证据。',
 '580': '已交付到该步：路径切换闸门状态机（切换期暂停、安全切换后自动恢复、不产生半写文件）；待依赖 @B06：下载暂停/恢复执行证据。',
 '582': '已交付到该步：该画师作品元数据与下载登记清除、不清理其他画师、清理可重入；待依赖 @B05：相似关系证据；@B06：下载记录证据。',
 '583': '已交付到该步：确认移除后读模型即时消失、未确认前不提前移除；待依赖 @B05：展示侧刷新证据。',
 '587': '已交付到该步：本地原图存在性统一核查入口（createPresence.verifyPresence）与缺席型「软件内无删除原图路由」核验；待依赖 @B06：缺失标记消费与恢复链证据。',
 '1005': '已交付到该步：同 seq 120 的渲染侧构件（引用行，构件与状态随锚行同步）；待依赖 @B04：同 seq 120 的产出侧字段。',
 '1006': '已交付到该步：同 seq 121 的渲染侧构件（引用行，构件与状态随锚行同步）；待依赖 @B04/@B08：同 seq 121。',
 '1007': '已交付到该步：同 seq 122 的渲染侧构件（引用行，构件与状态随锚行同步）；待依赖 @B04：同 seq 122 的产出侧字段。',
 '1008': '已交付到该步：同 seq 123 的渲染侧构件（引用行，构件与状态随锚行同步）；待依赖 @B04：同 seq 123 的 S04 任务目标。',
}
assert set(STEP) == {'544','545','551','553','576','579','580','582','583','587','1005','1006','1007','1008'}
for s, txt in STEP.items():
    r = f['rows'][s]
    assert r['status'] == '待依赖', 'seq %s 非待依赖' % s
    loc = r['loc']
    assert '已交付' not in loc, 'seq %s loc 已含交付说明，勿重复' % s
    r['loc'] = loc + '——' + txt

open(FILL, 'wb').write((json.dumps(f, ensure_ascii=False, indent=2) + '\n').encode())

# ---------- CSV：4 行 c7/c9/c10 同步 ----------
craw = open(CSV, 'rb').read()
assert craw[:3] == b'\xef\xbb\xbf', 'CSV BOM 缺失'
assert craw.count(b'\r\n') == 556 and b'\n' not in craw.replace(b'\r\n', b''), 'CSV 行尾结构异常'
rows = list(csv.reader(io.StringIO(craw.decode('utf-8-sig'))))
assert len(rows) == 556 and {len(r) for r in rows} == {10}, 'CSV 结构异常'

CSV_NEW = {
 'G-CAND-534': (
   f['rows']['513']['loc'],
   'M5 回填(2026-11-09)：入库后位置保持、回执非弹窗、仅「查看画师」按稳定 ID 定位（ArtistPanel.vue:45-50/587-609；`src/web/App.vue` 的 `onAdded(payload) {` 处理行）。用例 source-manager 126(5)。',
   '未实现',
 ),
 'G-CAND-194': (
   f['rows']['186']['loc'],
   'M5 回填(2026-11-09)：集合变化即定位下一位/末尾退前一位（ArtistPanel.vue:305-313/612-621）；L02 排序在包内缺件、未自拟。用例 exception-filter 186/194。回填整改 r2：定位唯一性两反例（锚点错位/增长早退）未解决，改判未实现。',
   '未实现',
 ),
 'G-CAND-202': (
   f['rows']['194']['loc'],
   'M5 回填(2026-11-09)：相邻下一位/末尾前一位/不循环（ArtistPanel.vue:612-621）；锚点算法原件未定、未自拟。用例 exception-filter 186/194。回填整改 r2：定位唯一性两反例未解决，改判未实现。',
   '未实现',
 ),
 'G-CAND-528': (
   f['rows']['507']['loc'],
   'M5 回填(2026-11-09)：单行省略 + title/aria 完整名（ArtistRow.vue:28-37/171-185）；数据不改写。用例 row-state 507。回填整改 r2：可视化全读路径缺，title/aria 不构成可操作查看方式，改判未实现。',
   '未实现',
 ),
}

hit = {}
for r in rows:
    if r and r[0] in CSV_NEW:
        loc, ev, st = CSV_NEW[r[0]]
        r[6] = loc
        r[8] = ev
        r[9] = st
        hit[r[0]] = True
assert set(hit) == set(CSV_NEW), 'CSV 未命中全部 4 行: %s' % hit

buf = io.StringIO()
w = csv.writer(buf, lineterminator='\r\n')
w.writerows(rows)
out = b'\xef\xbb\xbf' + buf.getvalue().encode('utf-8')
assert out.count(b'\r\n') == 556, '写出后行数异常'
open(CSV, 'wb').write(out)

# ---------- 结构守恒断言 ----------
f2 = json.loads(open(FILL, 'rb').read())
assert len(f2['rows']) == 196, '改后行数 != 196'
pre = json.loads(snap)
changed = []
for k in f2['rows']:
    for fld in ('status', 'loc', 'ev'):
        if f2['rows'][k].get(fld) != pre['rows'][k].get(fld):
            changed.append((k, fld))
st_changes = [k for k, fld in changed if fld == 'status']
loc_changes = sorted({k for k, fld in changed if fld == 'loc'})
ev_changes = sorted({k for k, fld in changed if fld == 'ev'})
assert sorted(st_changes) == ['186', '194', '507', '513'], 'status 变更行异常: %s' % st_changes
assert loc_changes == sorted(set(STEP) | {'186', '194', '507', '513'}), 'loc 变更行异常: %s' % loc_changes
assert ev_changes == ['186', '194', '507', '513'], 'ev 变更行异常: %s' % ev_changes
dist = {}
for v in f2['rows'].values():
    dist[v['status']] = dist.get(v['status'], 0) + 1
print('CHANGED status:', sorted(st_changes))
print('CHANGED loc:', loc_changes)
print('DIST:', json.dumps(dist, ensure_ascii=False))
print('OK')
