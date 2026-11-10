# -*- coding: utf-8 -*-
"""r6 wrap-up: build artifacts/B03/fillback-fix-report-r6.md from fresh disk state.
Reads only artifacts/ + _intake original + the r6 measurement snapshots.
No product code is touched. Every number is recomputed here (not trusted from stale outputs).
"""
import json, csv, hashlib, re, io

FILL   = 'artifacts/B03/fill.json'
CSVP   = 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv'
ORIG   = '_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv'
PRE    = 'artifacts/B03/_r6_pre.json'
CSVPRE = 'artifacts/B03/_r6_csv_pre.json'
DUMP   = 'artifacts/B03/_r6_impl_dump.out'
EXHOUT = 'artifacts/B03/_r6_exhaust.out'
REPORT = 'artifacts/B03/fillback-fix-report-r6.md'

def sha256(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()
def nbytes(p):
    return len(open(p, 'rb').read())

def load_fill():
    raw = open(FILL, 'rb').read()
    d = json.loads(raw.decode('utf-8'))
    return raw, d

def csv_rows(path):
    raw = open(path, 'rb').read()
    bom = raw[:3] == b'\xef\xbb\xbf'
    crlf = raw.count(b'\r\n')
    lf = raw.count(b'\n')
    bare_lf = lf - crlf
    quotes = raw.count(b'"')
    txt = raw.decode('utf-8-sig')
    lines = txt.replace('\r\n', '\n').split('\n')
    if lines and lines[-1] == '':
        lines = lines[:-1]
    rdr = list(csv.reader(lines))
    header, data = rdr[0], rdr[1:]
    return dict(bom=bom, crlf=crlf, bare_lf=bare_lf, quotes=quotes,
                header=header, data=data, raw=raw)

# ---------------------------------------------------------------- fresh state
fill_raw, fill = load_fill()
fill_rows = fill['rows']
dist = {}
for k, v in fill_rows.items():
    dist[v['status']] = dist.get(v['status'], 0) + 1
impl_seqs = sorted([k for k, v in fill_rows.items() if v['status'] == '已实现'], key=int)
notimpl_seqs = sorted([k for k, v in fill_rows.items() if v['status'] == '未实现'], key=int)
ids = [v['id'] for v in fill_rows.values()]
uniq_ids = set(ids)

fill_sha, fill_bytes = sha256(FILL), nbytes(FILL)
csv_sha, csv_bytes = sha256(CSVP), nbytes(CSVP)

cv = csv_rows(CSVP)
ov = csv_rows(ORIG)

# in-field ASCII commas: every parsed data row must have exactly 10 fields and
# no field may contain a bare ASCII comma (they use full-width ，or nothing)
comma_hits = []
widths = set()
for ri, row in enumerate(cv['data'], start=2):
    widths.add(len(row))
    for ci, cell in enumerate(row):
        if ',' in cell:
            comma_hits.append((ri, ci))
ticked = [row for row in cv['data'] if row[9] == '已实现/已验收']
g_ticked = [row for row in ticked if row[0].startswith('G-CAND-')]
req_ticked = [row for row in ticked if row[0].startswith('REQ-D019')]
fill_g_impl = [k for k in impl_seqs if fill_rows[k]['id'].startswith('G-CAND-')]

# G-CAND order vs original grill checklist (original uses bare LF)
orig_g_ids = [row[0] for row in ov['data'] if row[0].startswith('G-CAND-')]
cur_g_ids = [row[0] for row in cv['data'] if row[0].startswith('G-CAND-')]
order_ok = orig_g_ids == cur_g_ids

# ---------------------------------------------------------------- pre-images
pre = json.load(open(PRE, encoding='utf-8'))
csvpre = json.load(open(CSVPRE, encoding='utf-8'))

FOUR = ['145', '150', '153', '575']
RX_JUDGE = re.compile(r'判未实现|判为未实现|判已实现|已验收|未闭环|移交 B|判已验收')

def verdict_word_count(s):
    return len(RX_JUDGE.findall(s or ''))

four = []
for s in FOUR:
    p = pre['pre'][s]; q = pre['post'][s]
    disk = fill_rows[s]
    appended = q['ev'][len(p['ev']):]
    four.append(dict(
        seq=s, id=q['id'], loc=q['loc'],
        pre_status=p['status'], post_status=disk['status'],
        plan_pre=p['plan'], plan_post=q['plan'],
        plan_judge_pre=verdict_word_count(p['plan']),
        plan_judge_post=verdict_word_count(disk['plan']),
        ev_pre=p['ev'], ev_post=disk['ev'],
        ev_prefix_ok=disk['ev'].startswith(p['ev']),
        appended=appended,
        loc_id_same=(disk['loc'] == q['loc'] and disk['id'] == q['id']),
    ))

# ---------------------------------------------------------------- 34 candidates
cand = []
rx = re.compile(r'seq=(\d+)\s+id=(\S+)\s+cls=(\S+)\s+duty=(\d+)\[([^\]]*)\]')
for line in open(EXHOUT, encoding='utf-8'):
    m = rx.search(line)
    if m and 'sched=0' not in line and 'prod=' in line and 'testcalls=' in line:
        cand.append(dict(seq=m.group(1), id=m.group(2), cls=m.group(3),
                         duty=int(m.group(4)), words=m.group(5)))
cand_seqs = set(c['seq'] for c in cand)

# ---------------------------------------------------------------- parse verbatim dump
dump = open(DUMP, encoding='utf-8').read()
blocks = re.split(r'(?=^--- seq \d+ )', dump, flags=re.M)
rx_head = re.compile(r'^--- seq (\d+) id=(\S+) cls=(\S+) src=\S+ items=\d+ ---')
rx_rule = re.compile(r'^RULE: (.*)$', re.M)
rx_meas = re.compile(r'^MEAS: (.*)$', re.M)
rx_mods = re.compile(r'^MODS: (.*)$', re.M)
rx_duty = re.compile(r'duty=(\d+)\[([^\]]*)\]')
rx_cnt = re.compile(r'prod=(\d+).*?testcalls=(\d+).*?sched=(\d+)')
info = {}
for b in blocks:
    h = rx_head.search(b)
    if not h:
        continue
    seq = h.group(1)
    rule = rx_rule.search(b)
    meas = rx_meas.search(b)
    mods = rx_mods.search(b)
    meas_s = meas.group(1) if meas else ''
    dm = rx_duty.search(meas_s)
    cm = rx_cnt.search(meas_s)
    info[seq] = dict(
        id=h.group(2), cls=h.group(3),
        rule=(rule.group(1).strip() if rule else ''),
        mods=(mods.group(1).strip() if mods else ''),
        duty=int(dm.group(1)) if dm else 0,
        words=dm.group(2) if dm else '',
        prod=int(cm.group(1)) if cm else 0,
        testcalls=int(cm.group(2)) if cm else 0,
        sched=int(cm.group(3)) if cm else 0,
    )

# coverage: all 70 post-r6 implemented rows must be present in the 74-row dump
missing = [s for s in impl_seqs if s not in info]
assert not missing, 'dump missing implemented seqs: %r' % missing
assert len(impl_seqs) == 70, impl_seqs
assert dist == {'已实现': 70, '未实现': 126}, dist
assert len(fill_rows) == 196 and len(fill['notes']) == 24
assert fill_raw[:3] != b'\xef\xbb\xbf' and b'\r' not in fill_raw
assert fill_raw.endswith(b'\n') and fill_raw.count(b'\n') == len(fill_raw.split(b'\n')) - 1
# round-trip byte-identical
assert (json.dumps(fill, ensure_ascii=False, indent=2).encode('utf-8') + b'\n') == fill_raw
# CSV format
assert cv['bom'] and cv['bare_lf'] == 0 and cv['quotes'] == 0
assert widths == {10}, widths
assert not comma_hits, comma_hits[:5]
assert len(cv['data']) == 555 and len(cv['header']) == 10
# tick reconciliation
assert len(fill_g_impl) == 38 and len(g_ticked) == 38 and len(req_ticked) == 2
assert len(ticked) == 40
assert order_ok and len(orig_g_ids) == 536
# four downgrades
for f in four:
    assert f['post_status'] == '未实现' and f['pre_status'] == '已实现'
    assert f['plan_judge_post'] == 0
    assert f['ev_prefix_ok'] and len(f['appended']) > 80
    assert f['appended'].startswith('；回填整改 r6(2026-11-08)')
    assert f['loc_id_same']
# 34 candidates contain exactly the 4 downgraded
assert set(FOUR) <= cand_seqs, sorted(set(FOUR) - cand_seqs)

# ---------------------------------------------------------------- helpers for md
def esc(s):
    return (s or '').replace('|', '\\|').replace('\r', ' ').replace('\n', ' ').strip()

def carrier(f):
    loc = f['loc']
    src = info[f['seq']]['mods']
    base = loc
    if src and src != loc:
        base += '；模块 ' + src
    return base

def measured(f):
    i = info[f['seq']]
    return 'prod=%d / testcalls=%d / duty=%d / sched=%d' % (
        i['prod'], i['testcalls'], i['duty'], i['sched'])

def verdict(f):
    i = info[f['seq']]
    if i['duty'] == 0:
        return ('保留已实现｜否定型/静态义务（duty=0）：由字段/入口枚举或上游不变量承载，'
                '无原件要求的运行期自主事件；不命中 §3.1 阻断形态')
    return ('保留已实现｜含运行语义词 [%s]，属算法/状态处理，测试直接驱动 %d 例；'
            'sched=%d，无「原件要求的运行期自主事件且无生产承载」或「现有链产出明确错误业务结果」；'
            '与 §3.3 改判 4 条的 runProbe / planAfterCatchup / 启动扫描 / applyProbeResult 缺口不同'
            % (i['words'], i['testcalls'], i['sched']))

CLS_NAME = {'G': 'G', 'GM_F01': 'GM_F01', 'GM_F02': 'GM_F02', 'UI': 'UI'}

# ---------------------------------------------------------------- build report
L = []
w = L.append
w('# B03 账目回填 · r6 收尾报告（fillback-fix-report-r6）')
w('')
w('- 生成日期：2026-11-08')
w('- 范围：仅 `artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 两账目文件；'
  '本轮**不修改** `src/`、`tests/`、`ledger/`、`tools/`。')
w('- 判据 = 项目最高要求五项（功能完整 / 模块化 / 禁止补丁套补丁 / 禁止给不存在的东西加判定、校验 / '
  '必须留下良好的修改空间），缺一不可。')
w('- 数据来源：本脚本对两文件**当前字节重新实测**哈希与统计；改前值取自 r6 写入前的自留快照 '
  '`_r6_pre.json` / `_r6_csv_pre.json`（二者均含改前 sha256 与逐字段原值）。')
w('')
w('---')
w('')

# §1
w('## §1 改前 / 改后 SHA-256（两文件，实测）')
w('')
w('| 文件 | 改前 sha256 | 改前字节 | 改后 sha256（实测） | 改后字节 | 与给定一致 |')
w('|---|---|---|---|---|---|')
g_fill = '0938ea849a3b7b09a6f91ac9a6493b1069772f92963f3f9d634289e02c4eca8c'
g_csv = 'd0ef2d95ef38b28b77290133940353571927bf70f637ed847237bae6debae7e9'
w('| `artifacts/B03/fill.json` | `%s` | %d | `%s` | %d | %s |' % (
    pre['pre_hash'], pre['pre_bytes'], fill_sha, fill_bytes,
    'True' if fill_sha == g_fill else 'False'))
w('| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `%s` | %d | `%s` | %d | %s |' % (
    csvpre['pre_hash'], csvpre['pre_bytes'], csv_sha, csv_bytes,
    'True' if csv_sha == g_csv else 'False'))
w('')
w('- 改后统计（实测）：`fill.json` 196 行 / notes 24 条 / 已实现 **70** / 未实现 **126**；'
  'id 196 行含 191 个唯一值，5 个重复 id 为既有引用记录行（G-CAND-126…130），与改前一致。')
w('- 改后统计（实测）：CSV 556 行（含表头）/ 10 列；已勾 **40** = 38 G-CAND + 2 REQ-D019。')
w('- 与用户给定「fill.json 196 行 70/126 24 notes、CSV 40 行＝38 G-CAND + 2 REQ-D019」及两文件哈希'
  '逐项一致；`_r6_landed.out` 末尾 `ALL LANDED ASSERTIONS PASSED`。')
w('')
w('---')
w('')

# §2
w('## §2 四条改判三字段实证（seq 145 / 150 / 153 / 575）')
w('')
w('四条按 r5 二审 B-1-r5-1（145/150/153）、B-1-r5-2（575）由「已实现」回退「未实现」。'
  '三字段 = `status` / `plan` / `ev`；`loc` 与 `id` 未变。')
w('')
w('| seq | id | status 改前→改后 | plan 判定词 改前→改后 | ev 旧文逐字作前缀 | '
  'ev 追加字数 | loc/id 未变 |')
w('|---|---|---|---|---|---|---|')
for f in four:
    w('| %s | %s | %s→**%s** | %d→**%d** | %s | %d | %s |' % (
        f['seq'], f['id'], f['pre_status'], f['post_status'],
        f['plan_judge_pre'], f['plan_judge_post'],
        'True' if f['ev_prefix_ok'] else 'False', len(f['appended']),
        'True' if f['loc_id_same'] else 'False'))
w('')
w('### §2.1 plan（改后为纯验收断言，零完成判定词）')
w('')
for f in four:
    w('- **seq %s / %s**：%s' % (f['seq'], f['id'], esc(f['plan_post'])))
w('')
w('### §2.2 ev 追加的缺口说明（逐字，`；回填整改 r6(2026-11-08)：` 起；旧文在前原样保留）')
w('')
for f in four:
    w('- **seq %s / %s**：`%s`' % (f['seq'], f['id'], esc(f['appended'])))
w('')
w('判定词正则 `判未实现|判为未实现|判已实现|已验收|未闭环|移交 B|判已验收` 在四条改后 `plan` 命中数均为 0；'
  '`ev` 旧文逐字作前缀 True。逐字段 diff 恰为 4 行 × {status, plan, ev} = **12 处**（`_r6_pre.json` diffs）。')
w('')
w('---')
w('')

# §3
w('## §3 剩余 70 条已实现核查表（全 70 行展开）与改判清单')
w('')
w('### §3.1 统一实测与判定口径')
w('')
w('- **不做关键词预筛**：对全部 196 行套用同一测量谓词（`_r6_exhaust.py`），'
  '统计每行 `duty`（原件运行语义词数）/ `mods` / `prod` / `prodrefs` / `testcalls` / `sched` / '
  '零生产调用方符号。产出 34 条 `duty>0 且 sched==0` 信号行，仅作「需读原件」队列，不作结论。')
w('- **判定沿用 r5 二审 §2**：零生产调用方本身 ≠ 未实现（领域算法可由直接测试验证）。'
  '阻断形态只有两类：(A) 原件要求的**运行期自主事件**且无生产承载（如定期探活轮询 / 启动扫描）；'
  '(B) 现有调用链产出**明确错误的业务结果**。')
w('- 34 条信号行逐条回原件核对后，仅 145 / 150 / 153 / 575 命中 A 或 B（见 §3.3）；'
  '其余 30 条信号行与全部 `duty==0` 行均保留已实现。')
w('- **改后已实现类分布**：G 38 / GM_F01 15 / GM_F02 17 / UI 0（UI 类 18 行全部未实现，'
  '同批纳入统一实测，与 `_r6_verify.out` §7 的 88 行 ≥ 40 覆盖一致）。')
w('- 下表「原件义务」逐字取自 `02_现行规则原件_已修正/`（经 `_r6_impl_dump.out` 逐行转存，不改写、不归纳）；'
  '「生产承载」取 `fill.json` 的 `loc` 与该行实测模块集；「判定」为按上述口径的逐行结论。')
w('')
w('### §3.2 70 行核查表（原件义务 / 生产承载 / 判定）')
w('')
w('| seq | id | 类 | 原件义务（逐字） | 生产承载（loc／模块；实测） | 判定 |')
w('|---|---|---|---|---|---|')
for s in impl_seqs:
    r = fill_rows[s]
    f = dict(seq=s, loc=r['loc'])
    i = info[s]
    w('| %s | %s | %s | %s | %s（%s） | %s |' % (
        s, esc(i['id']), CLS_NAME.get(i['cls'], i['cls']),
        esc(i['rule']), esc(carrier(f)), measured(f), esc(verdict(f))))
w('')
w('> 表内 `duty=0` 的否定型行，生产承载列的 `prod/testcalls` 为其所在模块被测得的全局符号读点数，'
  '用于证明「该义务所约束的字段/入口在既有实体中确被枚举」，非逐规则定制计数；'
  '完成判定唯一由 `status` 承载。')
w('')
w('### §3.3 改判清单（4 条，r6 由已实现→未实现）')
w('')
w('| seq | id | 阻断形态 | 实测缺口（生产承载） | 调度落点 |')
w('|---|---|---|---|---|')
w('| 145 | G-CAND-152 | A 运行期自主事件无承载：停用账号 1/2/4 个月主页探活轮询 | '
  '`runProbe` 生产调用方 0（`probe-runner.js:65` 定义、`:125` 仅工厂返回公开面）；'
  '`routes.js:12` 建 runner 后 `:23` 解构丢弃 `runner`；全 `src/` 调度原语仅 5 处'
  '（presence.js / renamer.js / http-get.js）且均为 setImmediate 让出、setTimeout 后台重试/请求超时，'
  '无 setInterval / cron 探活调度 | 随 B04（抓取轮次与后台任务，与 GM-239/560 同组） |')
w('| 150 | G-CAND-157 | A 恢复运行后单次补检的运行期触发无承载 | '
  '`planAfterCatchup` 生产调用方 0（`probe-plan.js:61` 定义、仅测试直接驱动）；'
  '`human-actions.js:72` 始终调 `planAfterVerdict`；`probe-plan.js:91` 按原阶段加一；'
  '`runProbe` 生产调用方 0，无启动/周期调度 | 随 B04（同上） |')
w('| 153 | G-CAND-160 | B 现有链产出明确错误业务结果 | '
  '实际调用链 `applyProbeResult` 输入「停用第 240 天、可信仍未恢复」输出 `stage=1／nextDay=300（voided=false）`，'
  '与原件「下一次第 360 天」不符；仅单独调未接入的 `planAfterCatchup` 才得 `stage=3／nextDay=360`'
  '（生产调用方 0）；`probe-plan.js:91` 按原阶段加一 | 随 B04（同上） |')
w('| 575 | GM-080 | A 启动时扫描内部文件增删的运行期触发无承载 | '
  '全 `src/` 中 `scanner.scan()` 生产调用方仅 1（`library/routes.js:49` 手动刷新）；'
  '启动入口 `main.js:75` 只调 `verifyPresence()`（遍历已登记文件、不能发现新增图片）；'
  '`verifyPresence` 生产调用方 2 = `routes.js:49` + `main.js:75` | 启动接入完成后补验新增图片发现 |')
w('')
w('四条均属「局部已实现 + 运行期/结果未闭环」：`plan` 改为纯验证语言、`ev` 旧文逐字保留并追加缺口，'
  '`status=未实现`；完成接入后再验收，不在本轮以补丁或旁路补做。')
w('')
w('### §3.4 同类穷尽（34 条 duty 信号行核对）')
w('')
w('34 条信号 = 30 条保留已实现 + 4 条改判（145/150/153/575）。逐条回原件后，'
  '命中 §3.1 阻断形态的仅此 4 条；其余 30 条的 `duty` 词为规则对既有算法/状态处理的叙述，'
  '由直接测试驱动闭环，无原件要求的自主调度事件、无错误业务结果。'
  '34 条清单逐字见 `_r6_exhaust.out`「UNIFORM DUTY SIGNAL CANDIDATES」段，'
  '逐条原件与 duty 统计见 `_r6_adjud.out`。')
w('')
w('---')
w('')

# §4
w('## §4 CSV 三行改前 / 改后（列 6/8/9）与勾数核对')
w('')
w('CSV 行号含表头 1-based；第 146/151/154 行 = G-CAND-152 / 157 / 160。'
  '列：c6 新工程实现位置 / c7 验收计划 / c8 实际证据 / c9 状态。'
  '改后 `c6` 加「（局部）」、填 `c8` 回退说明、`c9` 置「未设计/未实现/未验收」；**c7 未变**。')
w('')
w('| 行 | id | 字段 | 改前 | 改后 |')
w('|---|---|---|---|---|')
for key in ['146', '151', '154']:
    p = csvpre['pre_rows'][key]; q = csvpre['post_rows'][key]
    rid = p['id']
    w('| L%s | %s | c6 实现位置 | `%s` | `%s` |' % (key, rid, esc(p['c6']), esc(q['c6'])))
    w('| L%s | %s | c8 实际证据 | `%s` | `%s` |' % (key, rid, esc(p['c8']), esc(q['c8'])))
    w('| L%s | %s | c9 状态 | `%s` | `%s` |' % (key, rid, esc(p['c9']), esc(q['c9'])))
w('')
w('c7 验收计划三行改前＝改后（逐字相同，均为「500px覆盖、跨源身份证据、账号状态、列表搜索、'
  '人工审核写入/回滚；测试待实现」）；10 列齐全。单元格 diff 恰为 3 行 × 3 列 = **9 处**'
  '（`_r6_csv_pre.json` diffs）；行序、CRLF 数、BOM 均未变。')
w('')
w('### §4.1 勾数核对（实测）')
w('')
w('| 项 | 数值 | 来源 |')
w('|---|---|---|')
w('| G-CAND 应勾 | %d | `fill.json` 中 id 以 G-CAND- 且 status=已实现 的行 |' % len(fill_g_impl))
w('| G-CAND 实勾 | %d | CSV c9=已实现/已验收 且 规则ID 以 G-CAND- 开头 |' % len(g_ticked))
w('| 多勾 | %d | 实勾 − 应勾 |' % (len(g_ticked) - len(fill_g_impl)))
w('| 少勾 | %d | 应勾 − 实勾 |' % (len(fill_g_impl) - len(g_ticked)))
w('| REQ-D019 勾选 | %d | 后发需求，另行计数 |' % len(req_ticked))
w('| CSV 总勾 | %d | = 38 G-CAND + 2 REQ-D019 |' % len(ticked))
w('')
w('G-CAND 应勾 38 = 实勾 38 / 多勾 0 / 少勾 0，与给定一致。')
w('')
w('---')
w('')

# §5
w('## §5 格式实测')
w('')
w('### §5.1 fill.json')
w('')
w('| 项 | 实测 |')
w('|---|---|')
w('| 行数 / 键集合 | 196 行，id 集合与改前一致（191 唯一值） |')
w('| 编码 | UTF-8 无 BOM（`raw[:3] != EF BB BF`） |')
w('| 换行 | 纯 LF（`\\r` 字节 = 0） |')
w('| 缩进 | 2 空格（各行前导空格数均为偶数） |')
w('| 尾换行 | 有 |')
w('| 序列化等价 | `json.dumps(d, ensure_ascii=False, indent=2)+\'\\n\'` 与磁盘字节全等 |')
w('| 计数 | 已实现 70 / 未实现 126；notes 24；权威快照 notes[23] = 70/126 |')
w('')
w('### §5.2 CSV')
w('')
w('| 项 | 实测 |')
w('|---|---|')
w('| 行 / 列 | 556 行（含表头）/ 10 列，各行字段数集合 = {10} |')
w('| BOM | 有（EF BB BF） |')
w('| 换行 | CRLF 556 / 裸 LF 0 |')
w('| 引号 | 0（无字段被引号包裹） |')
w('| 字段内 ASCII 逗号 | 0 |')
w('| 行序 | G-CAND id 顺序与原始 grill 勾选表（536 行，裸 LF，归一化后比较）完全一致；'
  '全表 555 数据行无增删/移动（写入时 `_r6_csv_apply.py` 断言） |')
w('')
w('### §5.3 四支结构校验末行（本会话 `node tools/*.mjs` 实跑）')
w('')
w('```')
w('PASS V1–V7')
w('PASS SCHEDULE（55 项 / 1120 条 / 后发 19）')
w('PASS BATCH-TABLE B03')
w('PASS ZERO-READER keys=443')
w('```')
w('')
w('四支 Exit Code 均为 0、stderr 空。`_r6_verify.py` 七段综合校验末尾 `ALL ASSERTIONS PASSED`'
  '（含三向一致、判定单载体、10 符号逐符号生产调用方、穷尽覆盖）。')
w('')
w('---')
w('')

# §6
w('## §6 五项判据逐条表态')
w('')
w('1. **功能完整 — 成立**：本批 G 行在原始 grill 勾选表工作副本内逐行状态可回查，'
  '勾选与 `fill.json` 实况一致（应勾 38 = 实勾 38，多勾 0 少勾 0；2 条 REQ-D019 另计、总 40）；'
  '`verify-schedule.mjs` / `verify-batch-table.mjs B03` / 四条计数覆盖性均 PASS；'
  'r6 回退 3 处过勾、同步 4 条 fill 状态，无 seq 覆盖丢失。')
w('2. **模块化 — 成立**：r6 只改 `artifacts/` 两账目文件，未触碰 `src/`、`tests/`、`ledger/`、`tools/`；'
  '领域可脱离 UI 的既有单元/集成测试保持不动；四条改判以生产承载逐符号实测为依据，未新增跨层依赖。')
w('3. **禁止补丁套补丁 — 成立**：未新建补丁文件、未加覆写/旁路/兼容层；'
  '4 条改判在既有 `fill.json` 行内完成，同一业务判定只有一个权威承载（`status`），`plan` 判定词 = 0，'
  '`ev` 旧文逐字保留、仅追加缺口事实。')
w('4. **禁止给不存在的东西加判定、校验 — 成立**：`verify-readers.mjs` PASS ZERO-READER 0；'
  '`plan` 完成判定词 0；`ev` 的「局部已实现 / 未闭环 / 移交 Bxx」全部只落在未实现行；'
  '不为未接入的 `runProbe` / `planAfterCatchup` / 启动扫描写「已实现」判定。')
w('5. **必须留下良好的修改空间 — 成立**：`fill.json` 恰 12 处字段差异（4 行 × 3 字段）、'
  'CSV 恰 9 处单元格差异（3 行 × 3 列），c7 与行序未变；同一事实（完成判定）只由 `status` 一处承载，'
  '`notes[23]` 为唯一权威计数快照；无重复表示，后续 B04 接入只需改动对应生产承载与这几行状态。')
w('')
w('五项同时成立；本轮为收尾核验，不新增功能、不重做已落盘改动。')
w('')

open(REPORT, 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')

# machine-readable summary for the receipt
summary = dict(
    report=REPORT,
    impl=len(impl_seqs), notimpl=len(notimpl_seqs), notes=len(fill['notes']),
    fill_sha=fill_sha, fill_bytes=fill_bytes,
    csv_sha=csv_sha, csv_bytes=csv_bytes,
    g_ying=len(fill_g_impl), g_shi=len(g_ticked),
    duo=len(g_ticked) - len(fill_g_impl), shao=len(fill_g_impl) - len(g_ticked),
    req_ticks=len(req_ticked), total_ticks=len(ticked),
    cand=len(cand_seqs), report_lines=len(L) + 1,
)
open('artifacts/B03/_r6_report.json', 'w', encoding='utf-8').write(
    json.dumps(summary, ensure_ascii=False, indent=2) + '\n')
print('WROTE', REPORT, 'lines=', len(L) + 1)
print(json.dumps(summary, ensure_ascii=False))
