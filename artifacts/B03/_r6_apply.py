# -*- coding: utf-8 -*-
"""r6 落地 A：只改 fill.json 的 seq 145/150/153/575 三字段 + 追加 notes[23]。
不变量写入前全断言；序列化格式与既有文件逐字节一致（UTF-8 无 BOM / LF / indent2 / 尾换行）。
改前态落 _r6_pre.json 供报告自算前后摘要。
"""
import json, hashlib, copy
from collections import Counter

PATH = 'artifacts/B03/fill.json'
BASELINE_HASH = '7c77e39ceadf1e005e295157e4e7b8f3b50216382b375b6e9ac29712c1f35913'

raw0 = open(PATH, 'rb').read()
PRE_HASH = hashlib.sha256(raw0).hexdigest()
PRE_BYTES = len(raw0)
assert PRE_HASH == BASELINE_HASH, '起点不是被审状态 %s，禁止写入' % PRE_HASH
d0 = json.loads(raw0.decode('utf-8'))
d = copy.deepcopy(d0)
R = d['rows']

# ---------- 改前四行三字段 ----------
pre = {}
for s in ('145', '150', '153', '575'):
    pre[s] = {k: R[s][k] for k in ('id', 'loc', 'plan', 'ev', 'status')}

# ---------- 1) plan：只写「怎么验」，无完成判定词 ----------
PLAN = {
 '145': (
    '验五点：(1) 人工标停用后是否仅隐藏该账号来源按钮、画师／UID／历史抓取与审核记录／同画师其他账号是否不受影响'
    '——前后快照比对；(2) 停用账号是否按用户指定的 1/2/4 个月间隔进入主页探活轮询、间隔是否按 '
    'G-CAND-153/154 同批——计划表与调度登记断言（检测驱动）；(3) 主页真实恢复可访问后同一账号按钮是否自动重现、'
    '是否不额外发恢复提示或新待办——恢复事件注入与通知计数断言；(4) 各阶段衔接是否按 '
    'G-CAND-156/157/158/159/160/161 同批；(5) 是否不自动删除身份绑定、不改画师归属——绑定与归属快照断言。'
 ),
 '150': (
    '验四点：(1) 软件离线错过一个或多个探活日期后恢复运行，是否只补检一次、不补发每个过期节点'
    '——启动后请求计数断言；(2) 补检有可靠结论但未恢复时，后续锚点是否改为本次有效补检完成时刻'
    '——计划表断言；(3) 补检结果为不确定时是否不推进阶段（G-CAND-156 同批）；'
    '(4) 启动瞬间大量账号检查是否节流、是否遵守 G-CAND-158 限流要求——并发时间线断言。'
 ),
 '153': (
    '验三点：(1) 补检可信且仍未恢复时，是否按停用以来总时长选档、不按已完成检查次数重走短间隔、'
    '不从 30 天重启——240 天样本断言下一档 120 天、下次第 360 天；(2) 新锚点是否为本次有效补检完成时刻；'
    '(3) 补检不确定时是否不推进（G-CAND-156 优先）。'
 ),
 '575': (
    '验三点：(1) 内部文件增删是否在程序启动与手动刷新时均被扫描——启动入口与刷新入口两路注入新增图片后'
    '比对已拥有／缺失标记；(2) 是否不注册文件系统持续监听（监听注册枚举为空）；'
    '(3) 扫描结果是否更新已拥有／缺失标记。'
 ),
}

# ---------- 2) ev：旧文逐字作前缀 + 追加（局部证据 + 实测缺口 + 再验收条件） ----------
APPEND = {
 '145': (
    '；回填整改 r6(2026-11-08)：局部已实现 人工停用后隐藏来源按钮／恢复后按钮重现的界面与状态处理、'
    '1/2/4 个月间隔算法（src/server/account-health/human-actions.js:18、src/server/account-health/probe-plan.js；'
    'tests/e2e/account-buttons-interaction.spec.js:146、tests/unit/account-health/probe-plan.test.js 为测试驱动）；'
    '停用账号进入定期主页探活轮询的运行期触发未闭环（runProbe 生产调用方 0，'
    'src/server/account-health/probe-runner.js:65 定义、:125 仅工厂返回公开面；'
    'src/server/account-health/routes.js:12 创建 runner 后 :23 只解构 {repo,clock,publish} 丢弃 runner；'
    '全 src/ 调度原语仅 presence.js/renamer.js/http-get.js 共 5 处且均为 setImmediate 让出／setTimeout 后台重试／请求超时，'
    '无 setInterval／cron 探活调度），运行期接入完成后再验收，调度落点随 B04（抓取轮次与后台任务，'
    '与 GM-239/560 已登记调度落点同组）'
 ),
 '150': (
    '；回填整改 r6(2026-11-08)：局部已实现 离线错过多个节点后单次补检只发一个请求的算法与状态处理'
    '（src/server/account-health/probe-plan.js:59、:91；'
    'tests/integration/account-health/runner-core.test.js:108 为测试驱动）；'
    '恢复运行后仅做一次合法受限补检的运行期触发未闭环（planAfterCatchup 生产调用方 0，'
    'src/server/account-health/probe-plan.js:61 定义、仅测试直接驱动；'
    'src/server/account-health/human-actions.js:72 始终调 planAfterVerdict；'
    'probe-plan.js:91 按原阶段加一；runProbe 生产调用方 0，无启动／周期调度），'
    '运行期接入与补检结果重排完成后再验收，调度落点随 B04（抓取轮次与后台任务，与 GM-239/560 同组）'
 ),
 '153': (
    '；回填整改 r6(2026-11-08)：局部已实现 按停用以来总时长选档算法'
    '（src/server/account-health/probe-plan.js:47；tests/unit/account-health/probe-plan.test.js:100 为测试驱动）；'
    '补检结果重排未闭环（实际调用链 applyProbeResult 输入「停用第240天、可信仍未恢复」输出 '
    'stage=1／nextDay=300（voided=false），与原件「下一次第360天」不符；'
    '仅单独调未接入的 planAfterCatchup 才得 stage=3／nextDay=360，planAfterCatchup 生产调用方 0；'
    'src/server/account-health/probe-plan.js:91 按原阶段加一），'
    '补检结果重排接入完成后再验收，调度落点随 B04（抓取轮次与后台任务，与 GM-239/560 同组）'
 ),
 '575': (
    '；回填整改 r6(2026-11-08)：局部已实现 手动刷新时内部图片文件增删扫描'
    '（src/server/library/scanner.js:66、src/server/library/routes.js:49 手动刷新 handler；'
    'tests/integration/library/scanner.test.js:88 为测试驱动）；'
    '程序启动时扫描缺口未闭环（全 src/ 中 scanner.scan() 生产调用方仅 1，'
    '即 src/server/library/routes.js:49 手动刷新；启动入口 src/server/main.js:75 只调 verifyPresence()，'
    '后者遍历已登记文件、不能发现新增图片；verifyPresence 生产调用方 2 为 routes.js:49 与 main.js:75），'
    '启动接入完成后补验新增图片发现'
 ),
}

for s in ('145', '150', '153', '575'):
    old_ev = pre[s]['ev']
    R[s]['status'] = '未实现'
    R[s]['plan'] = PLAN[s]
    R[s]['ev'] = old_ev + APPEND[s]

# ---------- 3) notes[23] ----------
NOTE = (
    '回填整改 r6 判定计数（2026-11-08，权威现状，取代 notes[22] 的 r5 计数；'
    'notes[0] 为本表建立时 M0 空基座的未实现快照、notes[19] 为 r2 整改后快照、notes[20] 为 r3 整改后快照、'
    'notes[21] 为 r4 整改后快照、notes[22] 为 r5 整改后快照，五者均按当时状态登记、与本条不构成相反判定，'
    '权威链为 notes[0]→notes[19]→notes[20]→notes[21]→notes[22]→本条逐级取代）：'
    'rows 共 196 行，status=已实现 70 行、未实现 126 行；'
    '其中回填范围 M1/M2/M3 104 行为已实现 70 / 未实现 34'
    '（552/555/558/564 为 r1 已登记未实现，21 条为 r2 按 B-1 改判，158/166 共 2 条为 r3 按二审 B-1 改判，'
    '560/579 共 2 条为 r4 按二审 B-1 改判，559 为 r5 按一审 B-1-r4-1 改判，'
    '145/150/153/575 共 4 条为 r6 按二审 B-1-r5-1／B-1-r5-2 改判）；其余 92 行（M4/M5/M6）未实现。'
    '完成判定只由 status 承载；plan 与 ev 已去除完成判定句，仅保留验收断言、落点与缺什么的事实描述。'
)
d['notes'].append(NOTE)

# ================= 不变量断言 =================
assert set(d.keys()) == set(d0.keys()), '顶层键变化'
assert len(d['rows']) == 196, '行数变化'
assert len(d['notes']) == len(d0['notes']) + 1 == 24, 'notes 数量变化'
diffs = []
for k in d0['rows']:
    a, b = d0['rows'][k], d['rows'][k]
    for f in ('id', 'loc', 'plan', 'ev', 'status'):
        if a[f] != b[f]:
            diffs.append((k, f))
assert set(k for k, _ in diffs) == {'145', '150', '153', '575'}, '改动溢出到四行以外: %s' % diffs
assert set(f for _, f in diffs) == {'status', 'plan', 'ev'}, '改动字段集合异常: %s' % diffs
assert all(d0['rows'][k]['id'] == d['rows'][k]['id'] for k in d0['rows']), 'id 变化'
assert all(d['rows'][s]['loc'] == pre[s]['loc'] for s in ('145', '150', '153', '575')), 'loc 不应变化'
dist = dict(Counter(r['status'] for r in d['rows'].values()))
assert dist == {'已实现': 70, '未实现': 126}, 'status 分布异常: %s' % dist
BAD = ('判未实现', '判为未实现', '判已实现', '已验收', '未闭环', '移交 B')
for s in ('145', '150', '153', '575'):
    for w in BAD:
        assert w not in d['rows'][s]['plan'], 'seq %s plan 含判定词 %s' % (s, w)
    assert d['rows'][s]['ev'].startswith(pre[s]['ev']), 'seq %s ev 旧文未逐字保留' % s
# 序列化格式
out = (json.dumps(d, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
assert json.loads(out.decode('utf-8')) == d, '序列化回读不一致'
assert out[:3] != b'\xef\xbb\xbf', '出现 BOM'
assert b'\r' not in out, '出现 CR'
assert json.dumps(d0, ensure_ascii=False, indent=2).encode('utf-8') + b'\n' == raw0, \
    '既有序列化口径与文件不符，禁止写入'
# ================= 写入 =================
open(PATH, 'wb').write(out)
POST_HASH = hashlib.sha256(out).hexdigest()

snapshot = dict(
    pre_hash=PRE_HASH, pre_bytes=PRE_BYTES,
    post_hash=POST_HASH, post_bytes=len(out),
    pre_notes=len(d0['notes']), post_notes=len(d['notes']),
    dist=dist,
    pre={s: pre[s] for s in ('145', '150', '153', '575')},
    post={s: {k: d['rows'][s][k] for k in ('id', 'loc', 'plan', 'ev', 'status')}
          for s in ('145', '150', '153', '575')},
    note=d['notes'][23],
    diffs=sorted(diffs),
)
json.dump(snapshot, open('artifacts/B03/_r6_pre.json', 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)
print('PRE_HASH  =', PRE_HASH, PRE_BYTES)
print('POST_HASH =', POST_HASH, len(out))
print('dist      =', dist, 'notes=', len(d['notes']))
print('changed   =', sorted(diffs))
print('wrote _r6_pre.json')
