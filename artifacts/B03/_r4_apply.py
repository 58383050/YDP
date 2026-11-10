# -*- coding: utf-8 -*-
# r4 落地：只改 fill.json 的三处 seq（560/579/555）与追加 notes[21]；CSV 经核查无可撤行，零改动。
import json, hashlib, copy
P = 'artifacts/B03/fill.json'
raw = open(P, 'rb').read()
s = raw.decode('utf-8')
d = json.loads(s)
before = copy.deepcopy(d)
R = d['rows']

def sha(b): return hashlib.sha256(b).hexdigest()

# ---------- seq 560 (GM-239) ----------
old560_plan = "验三点：(1) 后端按低频周期检查已归档可靠身份账号；(2) 检查频率不暴露为用户可配项（原件未给数值，见 notes [选择]）；(3) 检查失败不影响主流程，仅留痕。"
new560_plan = "验三点：(1) 恢复账号后归档时长内是否自动取消归档——恢复/确认账号夹具上比对归档标记与归档时长内状态；(2) 归档复查是否按低频内置周期触发、检查频率不暴露为用户可配项（原件未给数值，见 notes [选择]）——调度与配置面断言；(3) 检查失败不影响主流程，仅留痕——故障注入断言。"
old560_ev = R['560']['ev']
app560 = ("；回填整改 r4(2026-11-08)：局部已实现 外部恢复账号后的单次归档复查与 unarchive 决策"
          "（src/server/account-health/probe-runner.js:100 接收外部传入账号后执行一次检查、:116 仅生成 unarchive 决策、:122 返回决策与留痕；"
          "tests/integration/account-health/runner-core.test.js:159 为 seq 命名用例、:163 为手工调用、:172 只断言决策数组）；"
          "归档时长内取消归档未闭环，checkArchivedAccounts 生产调用方 0"
          "（src/server/account-health/probe-runner.js:125 仅在工厂返回对象暴露，src/ 内无定期调度与决策落库），移交 B04")
assert R['560']['status'] == '已实现'
assert R['560']['plan'] == old560_plan, '560 plan mismatch'
assert R['560']['loc'] == 'src/server/account-health/probe-runner.js:95'
R['560']['status'] = '未实现'
R['560']['plan'] = new560_plan
R['560']['ev'] = old560_ev + app560

# ---------- seq 579 (GM-172) ----------
old579_plan = "验三点：(1) 默认管理备份目录随图库位置更新；(2) 既有备份记录保留可查；(3) 更新失败不覆盖旧配置。"
new579_plan = "验三点：(1) 图库位置变化后默认管理备份目录是否随之安全更新——切换前后配置与目录快照比对；(2) 既有备份记录是否保留可查——备份记录夹具在切换前后逐条比对；(3) 更新失败不覆盖旧配置——失败注入断言。"
old579_ev = R['579']['ev']
app579 = ("；回填整改 r4(2026-11-08)：局部已实现 默认管理备份目录随图库位置派生与旧备份目录字符串留存"
          "（src/server/library/path-config.js:79 仅把旧 backupDir 字符串推入 backupHistory、:82 派生新备份目录；"
          "tests/integration/library/path-config.test.js:53 为 seq 命名用例、:64 仅断言 backupHistory 包含该旧路径）；"
          "备份记录工具逻辑切换前后的保留验证未落地，备份记录保留未闭环，移交 B07（GM_F11）")
assert R['579']['status'] == '已实现'
assert R['579']['plan'] == old579_plan, '579 plan mismatch'
assert R['579']['loc'] == 'src/server/library/path-config.js:7'
R['579']['status'] = '未实现'
R['579']['plan'] = new579_plan
R['579']['ev'] = old579_ev + app579

# ---------- seq 555 (GM-170) plan(3) ----------
old555_3 = ("(3) 旧项目绑定界面的具体形态仍按缺件处理：本行不宣称 seq 126 模态或 seq 119 侧栏即旧界面对应实现，"
            "也不因缺少旧基线判已实现；seq 126 的添加、修改、标无效、删除及证据门槛按其自身正文验收。")
new555_3 = ("(3) 旧项目绑定界面的具体形态按缺件登记处理（包内不可核，见 notes[8](1)），验："
            "人工画师身份绑定沿用现有操作界面，不新增复杂的平行绑定入口——界面入口枚举与文案比对断言，平行绑定界面 0 命中；"
            "seq 126 的添加、修改、标无效、删除及证据门槛按其自身正文逐条比对。")
assert R['555']['status'] == '未实现'
assert old555_3 in R['555']['plan'], '555 plan(3) not found'
assert '判已实现' in R['555']['plan']
R['555']['plan'] = R['555']['plan'].replace(old555_3, new555_3)
assert '判已实现' not in R['555']['plan']
# 「不留结论词」只约束本轮被改写的「该句」（plan(3)），不扩写 555 其余既有互指句（§二 只这三处）
assert new555_3 in R['555']['plan']
assert '已实现' not in new555_3 and '未实现' not in new555_3 and '验收' not in new555_3
assert '判已实现' not in new555_3

# ---------- notes[21] 新权威计数 ----------
note21 = ("回填整改 r4 判定计数（2026-11-08，权威现状，取代 notes[20] 的 r3 计数；"
          "notes[0] 为本表建立时 M0 空基座的未实现快照、notes[19] 为 r2 整改后快照、notes[20] 为 r3 整改后快照，"
          "三者均按当时状态登记、与本条不构成相反判定，权威链为 notes[0]→notes[19]→notes[20]→本条逐级取代）："
          "rows 共 196 行，status=已实现 75 行、未实现 121 行；"
          "其中回填范围 M1/M2/M3 104 行为已实现 75 / 未实现 29"
          "（552/555/558/564 为 r1 已登记未实现，21 条为 r2 按 B-1 改判，"
          "158/166 共 2 条为 r3 按二审 B-1 改判，560/579 共 2 条为 r4 按二审 B-1 改判）；"
          "其余 92 行（M4/M5/M6）未实现。完成判定只由 status 承载；"
          "plan 与 ev 已去除完成判定句，仅保留验收断言、落点与缺什么的事实描述。")
assert len(d['notes']) == 21
d['notes'].append(note21)

# ---------- 不变量断言 ----------
assert json.dumps(before, ensure_ascii=False, indent=2) + '\n' == s  # 序列化可复原
assert len(R) == 196 and len(d['notes']) == 22
for k in before['rows']:
    assert R[k]['id'] == before['rows'][k]['id'], 'id changed: ' + k
changed = [k for k in before['rows'] if R[k] != before['rows'][k]]
assert sorted(changed, key=int) == ['555', '560', '579'], changed
sd = {}
for k, v in R.items(): sd[v['status']] = sd.get(v['status'], 0) + 1
assert sd == {'未实现': 121, '已实现': 75}, sd

out = json.dumps(d, ensure_ascii=False, indent=2) + '\n'
open(P, 'wb').write(out.encode('utf-8'))

print('OLD fill.json sha256=' + sha(raw))
print('NEW fill.json sha256=' + sha(out.encode('utf-8')))
print('changed rows=' + ','.join(sorted(changed, key=int)))
print('status_dist=' + str(sd))
print('notes=' + str(len(d['notes'])))
print('555 plan(3) rewritten, 560/579 downgraded, ev appended (old ev kept verbatim)')
