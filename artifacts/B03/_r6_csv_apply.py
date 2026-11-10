# -*- coding: utf-8 -*-
"""r6 落地 B：只改 CSV 第 146/151/154 行的 c[6]/c[8]/c[9] 三列（回退勾选）。
沿用 CSV 既有「回退未勾行」规范（对照 L145/L159/L167/L173/L174/L185）：
  c[6] = 原 src 路径 + （局部）
  c[8] = 回填整改 rN 回退：…；原件…要求…，现<实测缺口>；局部证据：…；fill.json 对应 seq status=未实现
  c[9] = 未设计/未实现/未验收
保留 UTF-8 BOM / CRLF / 556 行 / 10 列 / 无引号 / 字段内无 ASCII 逗号 / 行序。
改前态落 _r6_csv_pre.json 供报告自算前后三列。
"""
import hashlib, json

PATH = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
BASELINE_HASH = '840541dd1c81973c0ef8aebfdf1e6e4bae112f59d0f3ade6bb653ee96e9802ab'
FILL = 'artifacts/B03/fill.json'

raw0 = open(PATH, 'rb').read()
PRE_HASH = hashlib.sha256(raw0).hexdigest()
PRE_BYTES = len(raw0)
assert PRE_HASH == BASELINE_HASH, 'CSV 起点不是被审状态 %s，禁止写入' % PRE_HASH
assert raw0[:3] == b'\xef\xbb\xbf', '缺少 BOM'
text0 = raw0.decode('utf-8-sig')
lines = text0.split('\r\n')
assert lines and lines[-1] == '', '尾换行形态异常'
lines = lines[:-1]
assert len(lines) == 556, '行数不是 556'
assert all(len(L.split(',')) == 10 for L in lines), '存在非 10 列行'
assert raw0.count(b'"') == 0, '原文件含双引号（不应）'

hdr = lines[0].split(',')
assert hdr[0] == '规则ID' and hdr[9] == '状态', '表头异常'

NEW = {
 146: (
   'src/server/account-health/human-actions.js:18（局部）',
   '回填整改 r6 回退：seq 145 按二审 B-1-r5-1 回退勾选（status=未实现）；'
   '原件 G-CAND-152 要求「停用账号进入用户指定的1/2/4个月主页探活轮询」，'
   '现 runProbe 生产调用方 0（src/server/account-health/probe-runner.js:65 定义、:125 仅工厂返回公开面）、'
   '全 src/ 无 setInterval／cron 探活调度、src/server/account-health/routes.js:12 创建 runner 后 :23 丢弃；'
   '局部证据：人工停用后隐藏来源按钮／恢复后按钮重现的界面与状态处理、1/2/4 个月间隔算法'
   '（tests/e2e/account-buttons-interaction.spec.js:146、tests/unit/account-health/probe-plan.test.js 为测试驱动）；'
   'fill.json 对应 seq status=未实现',
   '未设计/未实现/未验收',
 ),
 151: (
   'src/server/account-health/probe-plan.js:59（局部）',
   '回填整改 r6 回退：seq 150 按二审 B-1-r5-1 回退勾选（status=未实现）；'
   '原件 G-CAND-157 要求「恢复运行后对该账号仅做一次合法受限补检」，'
   '现 planAfterCatchup 生产调用方 0（src/server/account-health/probe-plan.js:61 定义、仅测试直接驱动）、'
   'src/server/account-health/human-actions.js:72 始终调 planAfterVerdict、runProbe 生产调用方 0、'
   '无启动／周期调度；'
   '局部证据：离线错过多个节点后单次补检只发一个请求的算法与状态处理'
   '（tests/integration/account-health/runner-core.test.js:108 为测试驱动）；'
   'fill.json 对应 seq status=未实现',
   '未设计/未实现/未验收',
 ),
 154: (
   'src/server/account-health/probe-plan.js:47（局部）',
   '回填整改 r6 回退：seq 153 按二审 B-1-r5-1 回退勾选（status=未实现）；'
   '原件 G-CAND-160 要求「停用240天后有效补检仍未恢复则下一次第360天」，'
   '现实际调用链 applyProbeResult 输入该样本输出 stage=1／nextDay=300（voided=false）与原件不符、'
   '仅单独调未接入的 planAfterCatchup 才得 stage=3／nextDay=360（planAfterCatchup 生产调用方 0）；'
   '局部证据：按停用以来总时长选档算法（tests/unit/account-health/probe-plan.test.js:100 为测试驱动）；'
   'fill.json 对应 seq status=未实现',
   '未设计/未实现/未验收',
 ),
}

# 改前：三行三列 + 行序 id 列表
pre_rows = {}
for ln in (146, 151, 154):
    p = lines[ln - 1].split(',')
    pre_rows[ln] = dict(id=p[0], c6=p[6], c7=p[7], c8=p[8], c9=p[9])
id_order_pre = [L.split(',')[0] for L in lines]

# 新字段不得引入 ASCII 逗号或双引号（否则破坏 10 列/无引号不变量）
for ln, (c6, c8, c9) in NEW.items():
    assert ',' not in c6 and ',' not in c8 and ',' not in c9, 'L%d 新字段含 ASCII 逗号' % ln
    assert '"' not in c6 and '"' not in c8 and '"' not in c9, 'L%d 新字段含双引号' % ln

# 落地：只改 c[6]/c[8]/c[9]
for ln, (c6, c8, c9) in NEW.items():
    p = lines[ln - 1].split(',')
    assert p[0] == {146: 'G-CAND-152', 151: 'G-CAND-157', 154: 'G-CAND-160'}[ln], 'L%d id 不符' % ln
    p[6], p[8], p[9] = c6, c8, c9
    lines[ln - 1] = ','.join(p)

out = ('\r\n'.join(lines) + '\r\n').encode('utf-8-sig')
POST_HASH = hashlib.sha256(out).hexdigest()

# ================= 不变量断言 =================
lines1 = out.decode('utf-8-sig').split('\r\n')
assert lines1[-1] == '', '尾换行丢失'
lines1 = lines1[:-1]
assert len(lines1) == 556, '行数变化'
assert all(len(L.split(',')) == 10 for L in lines1), '出现非 10 列行'
assert out[:3] == b'\xef\xbb\xbf', 'BOM 丢失'
assert out.count(b'\r\n') == 556 and out.count(b'\n') == 556, 'CRLF/裸 LF 异常'
assert out.count(b'"') == 0, '出现双引号'
assert [L.split(',')[0] for L in lines1] == id_order_pre, '行序变化'
# 只有三行的三列变化
diffs = []
for i, (a, b) in enumerate(zip(text0.split('\r\n')[:-1], lines1), start=1):
    if a != b:
        pa, pb = a.split(','), b.split(',')
        for j in range(10):
            if pa[j] != pb[j]:
                diffs.append((i, j))
assert set(i for i, _ in diffs) == {146, 151, 154}, '改动溢出到三行以外: %s' % diffs
assert set(j for _, j in diffs) == {6, 8, 9}, '改动列集合异常: %s' % diffs
assert len(diffs) == 9, '改动单元格数应为 3 行 × 3 列 = 9: %s' % diffs

# 勾选对账（G-CAND 口径，与 r5 二审 §5 的 41/38 口径一致）
d = json.load(open(FILL, encoding='utf-8'))
id2status = {r['id']: r['status'] for r in d['rows'].values()}
tick = '已实现/已验收'
g_ying = g_shi = duo = shao = 0
req_ticks = 0
for L in lines1[1:]:
    p = L.split(',')
    if p[0].startswith('G-CAND-'):
        st = id2status.get(p[0])
        is_tick = (p[9] == tick)
        if st == '已实现':
            g_ying += 1
        if is_tick:
            g_shi += 1
        if is_tick and st != '已实现':
            duo += 1
        if st == '已实现' and not is_tick:
            shao += 1
    elif p[9] == tick:
        req_ticks += 1
assert (g_ying, g_shi, duo, shao) == (38, 38, 0, 0), \
    '勾选对账异常 应勾=%d 实勾=%d 多勾=%d 少勾=%d' % (g_ying, g_shi, duo, shao)
assert req_ticks == 2, 'REQ-D019 勾选数异常: %d' % req_ticks

# ================= 写入 =================
open(PATH, 'wb').write(out)
json.dump(dict(
    pre_hash=PRE_HASH, pre_bytes=PRE_BYTES,
    post_hash=POST_HASH, post_bytes=len(out),
    pre_rows=pre_rows,
    post_rows={ln: dict(id=lines1[ln - 1].split(',')[0],
                        c6=lines1[ln - 1].split(',')[6],
                        c7=lines1[ln - 1].split(',')[7],
                        c8=lines1[ln - 1].split(',')[8],
                        c9=lines1[ln - 1].split(',')[9]) for ln in (146, 151, 154)},
    diffs=sorted(diffs),
    g_ying=g_ying, g_shi=g_shi, duo=duo, shao=shao, req_ticks=req_ticks,
    total_ticks=g_shi + req_ticks,
), open('artifacts/B03/_r6_csv_pre.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

print('PRE_HASH  =', PRE_HASH, PRE_BYTES)
print('POST_HASH =', POST_HASH, len(out))
print('diffs     =', sorted(diffs))
print('G-CAND 应勾=%d 实勾=%d 多勾=%d 少勾=%d  REQ-D019 勾选=%d  总勾=%d'
      % (g_ying, g_shi, duo, shao, req_ticks, g_shi + req_ticks))
print('wrote _r6_csv_pre.json')
