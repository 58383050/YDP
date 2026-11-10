# -*- coding: utf-8 -*-
"""r5 落地：只改 seq 559 的 status/plan/ev，并追加 1 条 notes。
所有不变量在写入前断言；序列化格式与既有文件逐字节一致（UTF-8 无 BOM / LF / indent2 / 尾换行）。
"""
import json, hashlib, copy

PATH = 'artifacts/B03/fill.json'
raw0 = open(PATH, 'rb').read()
d0 = json.loads(raw0.decode('utf-8'))
d = copy.deepcopy(d0)

PRE_HASH = hashlib.sha256(raw0).hexdigest()
PRE_BYTES = len(raw0)

# ---- 记录改前 559 三字段 ----
pre559 = dict(d0['rows']['559'])
print('PRE_HASH   =', PRE_HASH, 'bytes=', PRE_BYTES)

# ---- 1) status ----
d['rows']['559']['status'] = '未实现'

# ---- 2) plan：只写「怎么验」，不带完成判定词 ----
d['rows']['559']['plan'] = (
    '验三点：(1) 已归档账号经可靠恢复检测后是否自动取消归档、回到原画师绑定且不新建身份'
    '——恢复事件注入后比对账号状态、artist_id 与身份记录条数；'
    '(2) 取消归档后是否重新纳入正常抓取集合——抓取集合成员与 getFetchScope 断言；'
    '(3) 该取消归档是否由低频周期复查自动触发、而非仅人工 PATCH 入口——'
    '调度登记与 restoreAccount 调用链断言（检测驱动），检查失败仅留痕不影响主流程——故障注入断言。'
)

# ---- 3) ev：旧文逐字作前缀 + 追加一句（缺什么 + 移交哪批 + 可回查局部锚点） ----
OLD_EV = pre559['ev']
assert OLD_EV.startswith('GM_F01.json:1 list[22]（index=23）choice=B'), '旧 ev 前缀不符，停止'
APPEND = (
    '；回填整改 r5(2026-11-08)：局部已实现 恢复后取消归档／回到原画师／纳入抓取／不新建身份的'
    '状态迁移助手（src/server/identity/binding.js:251-260；'
    'tests/integration/identity/repository.test.js:169-184 为手工调用）；'
    '恢复检测与自动触发未闭环（restoreAccount 生产调用方恒为 1，经 binding.js:268 的 '
    'ACCOUNT_CHANGES 表→identity/routes.js:56 的 PATCH 人工入口，全 src/ 无定期调度、'
    'checkArchivedAccounts/runProbe 生产调用方 0），移交 B04（GM-239/560 同组）'
)
d['rows']['559']['ev'] = OLD_EV + APPEND

# ---- 4) notes 追加 1 条 ----
NOTE = (
    '回填整改 r5 判定计数（2026-11-08，权威现状，取代 notes[21] 的 r4 计数；'
    'notes[0] 为本表建立时 M0 空基座的未实现快照、notes[19] 为 r2 整改后快照、'
    'notes[20] 为 r3 整改后快照、notes[21] 为 r4 整改后快照，四者均按当时状态登记、'
    '与本条不构成相反判定，权威链为 notes[0]→notes[19]→notes[20]→notes[21]→本条逐级取代）：'
    'rows 共 196 行，status=已实现 74 行、未实现 122 行；'
    '其中回填范围 M1/M2/M3 104 行为已实现 74 / 未实现 30'
    '（552/555/558/564 为 r1 已登记未实现，21 条为 r2 按 B-1 改判，'
    '158/166 共 2 条为 r3 按二审 B-1 改判，560/579 共 2 条为 r4 按二审 B-1 改判，'
    '559 为 r5 按一审 B-1-r4-1 改判）；其余 92 行（M4/M5/M6）未实现。'
    '完成判定只由 status 承载；plan 与 ev 已去除完成判定句，仅保留验收断言、落点与缺什么的事实描述。'
)
d['notes'].append(NOTE)

# ================= 不变量断言 =================
# (a) 只改了 559 的 status/plan/ev 三个字段 + notes
assert set(d.keys()) == set(d0.keys()), '顶层键变化'
assert len(d['rows']) == 196, '行数变化'
assert len(d['notes']) == len(d0['notes']) + 1 == 23, 'notes 数量变化'
diffs = []
for k in d0['rows']:
    a, b = d0['rows'][k], d['rows'][k]
    for f in ('id', 'loc', 'plan', 'ev', 'status'):
        if a[f] != b[f]:
            diffs.append((k, f))
assert all(x[0] == '559' for x in diffs), '改动溢出到 559 以外的行: %s' % diffs
assert set(f for _, f in diffs) == {'status', 'plan', 'ev'}, '559 改动字段集合异常: %s' % diffs
# (b) ids 未变
assert all(d0['rows'][k]['id'] == d['rows'][k]['id'] for k in d0['rows']), 'id 变化'
# (c) loc 未变
assert d['rows']['559']['loc'] == pre559['loc'], 'loc 不应变化'
# (d) status 分布
from collections import Counter
dist = dict(Counter(r['status'] for r in d['rows'].values()))
assert dist == {'已实现': 74, '未实现': 122}, 'status 分布异常: %s' % dist
# (e) plan 不含完成判定词
for w in ('判未实现', '判为未实现', '判已实现', '已验收', '未闭环', '移交 B'):
    assert w not in d['rows']['559']['plan'], 'plan 含判定词: %s' % w
# (f) ev 旧文是逐字前缀
assert d['rows']['559']['ev'].startswith(OLD_EV), 'ev 旧文未逐字保留'
# (g) 序列化格式：与既有写法逐字节一致
out = (json.dumps(d, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
assert json.loads(out.decode('utf-8')) == d, '序列化回读不一致'
assert out[:3] != b'\xef\xbb\xbf', '出现 BOM'
assert b'\r' not in out, '出现 CR'
# 旧字节按同法 dump 应与原文件逐字节相同（证明本写法就是文件既有写法）
assert json.dumps(d0, ensure_ascii=False, indent=2).encode('utf-8') + b'\n' == raw0, \
    '既有序列化口径与文件不符，禁止写入'
# ================= 写入 =================
open(PATH, 'wb').write(out)

POST_HASH = hashlib.sha256(out).hexdigest()
print('POST_HASH  =', POST_HASH, 'bytes=', len(out))
print('status_dist=', dist, ' notes=', len(d['notes']))
print('changed    =', diffs)
print()
print('=== seq 559 BEFORE / AFTER ===')
for f in ('status', 'plan', 'ev'):
    print('--- %s BEFORE ---' % f)
    print(pre559[f])
    print('--- %s AFTER ---' % f)
    print(d['rows']['559'][f])
    print()
print('=== notes[22] ===')
print(d['notes'][22])
