LEGACY_BUILD_SECOND_REVIEW_INCREMENTAL_R2: FAIL/1

# 存量整改施工二审 · 增量 r2

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

日期：2026-11-17。范围仅为整改 r1/r2/r3 的差异及上轮 R1/R2 闭环，不重审方案，不重做45条全量审核。仅允许新建本报告，其余候选保持只读。

## 审结与候选

- **R1 闭合**：`1.3-17` 现行登记、摘要、索引与实码一致；该行转 CLOSED。其余44条维持上轮判定，45条施工项均 CLOSED。
- **R2 未闭合**：接受 `workers:4` 为本单授权的运行形态变更，KPI 判据未变；但本会话必跑验证仍有 EPERM，未取得两轮完整的0 failed。阻断数1只计 R2 验收出口，不另造产品代码缺陷。
- 本轮 node 全量 **1023 pass / 0 fail / 1 skip**；四校验器 PASS；**CODE_COUNT=0**。
- 两次原命令均在启动前 `.last-run.json` EPERM；两次临时output目录完整运行均为 **4 workers / 224 passed / 3 failed**。六条失败均为同三张截图写入EPERM；KPI和两条spawnCalls用例两轮全部通过。没有把输出目录回避运行冒充原命令全绿。
- 本报告是增量结论；即使增量通过也不替代项目规定的终局全量二审。

实测指纹：

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `ledger/legacy-remediation-plan.md` | 101040（869行） | `d732ca55b3b96c2f9b93ace2644a7f68b429ba22b1733afbb569a157aa6296fa` |
| `playwright.config.js` | 2318 | `b8dc06f2e4db4be416f0ef4f55546be7eb0afcb46c8fe8d7605df2f890a025fa` |
| `ledger/legacy-remediation-plan-closeout.md` | 3931 | `6a66b5d10a1c8363c5037f3c51b5929d4dfc6cab7dbe4c3c4c7a48f708c90488` |
| `ledger/legacy-remediation-progress.md` | 4677 | `8baa01f85f0b5af0247bbded6d37e280ee23f9968832f8464f97a1a8ed3814dc` |
| `tests/e2e/dashboard/results-kpi.spec.js` | 18223 | `894c614bd871087aec9dcf3c3cf1ba1baf0d962e267ca877cf2ed91b8f42a468` |
| `tests/e2e/waterfall/paging.spec.js` | 18793 | `16e2ec38a3dfbc9dceb18b0a4c3acff559a6c1d0f0d492339f7f7e9094a26746` |
| `tests/e2e/waterfall/waterfall.spec.js` | 19914 | `9d8210d1601286514c167c07060f75b3eab6f79b3205af76b20f66fc6c214da6` |

## K1 · R1 是否闭合

**判定：闭合，1.3-17＝CLOSED。**

### 四处一致性与实码

| 位置 | 独立实读 | 结论 |
|---|---|---|
| 方案 §3.3，`:435—437` | 三条调用方均为 `waterfall/domain.js`，分别到 `createGates/createPriorityResolver/createUiPrefs` | 符号和调用方正确 |
| 方案 §1.2，`:86` 改法列 | “装配点登记为 `waterfall/domain.js`”，并把 `routes.js:14/:15/:16` 显式标为审计时点，指回 §3.3 | 旧登记值已替换 |
| progress §2 第11行，`:34` | `waterfall/domain.js → gates／priority／ui-prefs`，索引 `L435—437` | 与登记表一致 |
| closeout `:10/:14` | 当前指纹与实测一致；说明 routes→domain 是 r1 修正、r3 只改 §1.2 表述 | 没有把 routes 留作现行登记 |

实码 `src/server/waterfall/domain.js:6/:7/:8` 导入，`:15/:23/:22` 实例化；目标分别确有导出：`crawl/gates.js:9`、`platform/priority.js:13`、`crawl/ui-prefs.js:4`。`waterfall/routes.js` 三符号检索0命中，`:22` 只消费 `{domain,reveal}`。不要求代码回迁。

`rg -n '1\.3-17|waterfall/(routes|domain)\.js|装配点登记为'` 对三份账本的全部命中已读：

- `plan:86` 的位置列保留旧时点，改法列已明确历史语境；不是另一个现行登记。
- `plan:442` 说明旧调用方“不再是调用方”，以 domain 为准。
- `plan:103` 是另一条 `2-11` 的历史文件边界；`:795` 是 W-08 修订史；均非 `1.3-17` 现行登记。
- `closeout:14` 的 routes→domain 是改前/改后关系，progress `:34` 是现行索引。

因此没有剩余把 routes 当作 `1.3-17` 现行登记值的条目。

### J2 独立逆向指纹复核

**独立复核通过。** 全程只在内存还原，没有写临时副本，更没有改账本。整改报告中的改前/改后原句仅作定位输入；还原结果必须等于已知旧哈希，报告的自述不能使断言通过。

实际命令：

```powershell
@'
const fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict'),cp=require('child_process');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const plan=fs.readFileSync('ledger/legacy-remediation-plan.md','utf8');
const config=fs.readFileSync('playwright.config.js','utf8');
const r=fs.readFileSync('artifacts/B05/legacy-remediation-build-remediation-r3.md','utf8').split(/\r?\n/);
function reverseOne(text,from,to){
 assert.equal(text.split(from).length-1,1);return text.replace(from,to);
}
const p2=reverseOne(plan,r[45],r[39]);
const c2=reverseOne(config,r[69],r[63]);
assert.equal(sha(p2),'ee747fb86e3e693d75c031b815995915a7613b57d78f52a96974ebf296a0c744');
assert.equal(sha(c2),'6b56b356c910682c243a8105399d7ddbfc98eaadb07c6db62beadf702e2ee7a9');
const rows=p2.split('\n');
for(let i=434;i<=436;i++){
 assert.ok(rows[i].startsWith('| `waterfall/domain.js` |'));
 rows[i]=rows[i].replace('waterfall/domain.js','waterfall/routes.js');
}
rows.splice(440,2);
const original=rows.join('\n');
assert.equal(sha(original),'a02672e6fcf6380ae1b9eafc30f3635dd607a097ac856e07269c76c623d28201');
const base=config.split('\n').filter((_,i)=>i<14||i>22).join('\n');
assert.equal(sha(base),sha(cp.execFileSync('git',['show','HEAD:playwright.config.js'])));
for(const [name,s] of [['plan_reverse_r3',p2],['config_reverse_r3',c2],
 ['plan_reverse_all',original],['config_remove_added_block',base]])
 console.log(name+' bytes='+Buffer.byteLength(s)+' sha='+sha(s));
console.log('J2_REVERSE_PASS=4');
'@ | node
```

实际输出：

```text
plan_reverse_r3 bytes=100950 sha=ee747fb86e3e693d75c031b815995915a7613b57d78f52a96974ebf296a0c744
config_reverse_r3 bytes=2248 sha=6b56b356c910682c243a8105399d7ddbfc98eaadb07c6db62beadf702e2ee7a9
plan_reverse_all bytes=100557 sha=a02672e6fcf6380ae1b9eafc30f3635dd607a097ac856e07269c76c623d28201
config_remove_added_block bytes=1242 sha=5cd83850057294c64510ff5253e3d2259b36ba8c561c0bdb13d95d00bede7d5c
J2_REVERSE_PASS=4
```

前两个结果复核一审 J2；第三个进一步精确回到本二审 r1 审过的方案原字节。第四个证明 config 除新增的9行外，其余内容与 HEAD 的本工程 config 相同。`git diff HEAD` 仅用于这个已跟踪的 config，没有拿它证明 untracked 的 src/tests 零改动。其余44条方案义务/标签没有夹带变化。

## K2 · R2 是否闭合

### 1. 改并发是否等于改判据

**本次不是改产品判据；接受4为本单授权的运行形态。** 用户本轮明确要求“读 config 的4”，覆盖上轮解除说明里“默认 worker 数不变”的运行形态约束；不能再拿上轮的7作为额外硬门槛。

完整 KPI 文件 SHA 与本二审 r1 的独立取值、首轮一审使用的版本一致：`18223 B / 894c614b…f42a468`。不是只比6行：整份文件逐字节未变，包含所有断言、阈值、40ms刺激间隔及等待逻辑。

| 当前行 | 仍执行的原断言 |
|---|---|
| `results-kpi.spec.js:168` | `dispatch2At-on.t >= 30` |
| `:170` | `assign2.flash === true` |
| `:173` | `lit.length === 1` |
| `:175` | `off.t-on.t >= 120` |
| `:177` | `off.t-on.t < 200` |
| `:180` | `off.t-assign2.t < 140` |

独立 `git diff -- playwright.config.js` 只有新增8行注释及 `workers:4`，没有 retries、skip、test.slow、超时放宽、筛掉用例或另起配置。新运行仍列出227例。

**机制判断**：并发数会改变本机CPU争抢、页面事件调度和 Node 路由桩响应时机，因此会改变刺激到达的工况；不能泛称“并发永远与测量无关”。本例要在同一个150ms窗口内完成第二次网络载荷更新，降低同时占用浏览器/服务的数量能减少测试驱动错过窗口。它没有删除“第二次值须在亮态应用”或“不得重启窗口”的断言，也没有把时间界限调松。本任务没有另外提出7 worker负载性能义务，所以在授权的4 worker环境执行原功能判据是可接受的，不因worker数变化本身判FAIL。

当前结论只认可判据未变和运行形态合法，不把有限轮次绿推成“4并发永久无抖动”。

### 2. spawnCalls 零等待残余红是否必须当场阻断

**可作为测试确定性欠账另派；但不能豁免发生红态的当前验收轮。** 两个层面必须分开：

- **施工正确性**：`waterfall.spec.js:207→209`、`paging.spec.js:151→152` 及 `:158→159` 是 click 后同步读服务端 spy 数组，没有等待HTTP处理。`WaterfallPage.vue:357—363` 的 reveal 是异步fetch；服务端 `routes.js:75—77` 解析目标后才调用 `reveal.js:23` 的spawn。click完成不构成这条异步链完成的保证。`[]` 与这种抢读一致，不能仅据该数组暂空就判本轮产品代码回归。
- **技术出口**：正在验收的一轮如果实际报1 failed，就仍是红，不能因为“已记债”改写为0 failed；单独补跑该例通过也不能把原整套结果改绿。另派改等待后，应保留目标参数/页级身份断言，再跑完整gate，不能加skip、retries或删spy断言。

本轮独立核 `paging` 和 `waterfall` 文件SHA分别仍为 `16e2ec38…94a26746`、`9d8210d1…c214da6`，与上轮二审工具取值相同。它们没有因整改 r1—r3 被改写。欠账在一审 r2 `:324—330` 已明确去向 `@B05` 的“e2e注入桩读等待”单，含两处 reveal 及 `results-restart` 请求日志抢读；这个归属可以保留。**记债不等于当前gate过关，也不允许后续遇同型红就永久忽略。**

已独立读取历史原始日志，正确处理一审日志的UTF-16LE编码，得到：

| 会话/原始日志 | 完整套数 | 绿/红 | 原样汇总/失败 |
|---|---:|---|---|
| `D:/tmp/e2e-r2-run1…9.log` | 9 | 7绿/2红 | 第3轮 `waterfall.spec.js:202`；第6轮 `paging.spec.js:129`；第7/8/9轮均 `227 passed (5.1m)` |
| `e2e-r2-review-a.log` / `-b.log` | 2 | 2绿 | `227 passed (5.4m)`、`227 passed (4.6m)` |
| `r3-e2e.log` / `r3-e2e-run2.log` | 2 | 1红/1绿 | `1 failed / 226 passed (6.9m)`；`227 passed (8.9m)` |
| `e2e-r3-review.log` / `e2e-r3-review2.log` | 2 | 1红/1绿 | `1 failed / 226 passed (5.7m)`；`227 passed (5.7m)` |

共15份，11绿4红，与本轮派单描述相符。这是对既有原始运行记录的核对，不冒充本二审重跑15轮，也不以这些历史日志替代下面两轮必跑。

### 3. 连续3轮绿能否替代0 failed；R2最终判定

连续3轮若每轮都是227 passed、0 failed，那是**三次实际满足0 failed**，不需要发明另一套判据；其日志确有这些结果。它们足以证明那个历史时点在4 worker下能完整通过，不证明以后不再红，也不能用来抵消本轮必跑失败。

本轮要求是亲跑两轮全套，本会话仍复现输出权限障碍。**R2 未闭合。** 当前唯一阻断是验收出口未取得本轮要求的两次0 failed，见下节原样输出；不是“改成4就算掩盖”，也不是要求修完所有历史测试债才肯审。

**明确解除判据**：在测试产物路径可写、没有并行任务写同一固定输出文件的环境，保持当前候选、全部auto fixture、断言与阈值，执行本单原命令两轮，均读取 config 的4并实际取得227 passed／0 failed。可由有环境维护授权的会话处理文件访问问题；本单不改ACL、不删除原运行产物，不绕过截图。无需恢复7 worker，也不新增无限复跑或永久稳定的条件。

## K3 · 是否新增同一事实两处表示

### config里的轮次数字

**有重复引述历史统计，但没有第二个运行时配置值。** `workers:4` 只在config执行面一处；“9轮7绿／7并发5轮2绿”重复了整改报告的历史统计。作为整改 r2 的固定样本记录，跑第10轮不会让“曾有那9轮”变假，不应每跑一轮就滚动更新这段注释。

当前注释没有被代码解析、也没有成为验收比例阈值；“7/9即可通过”从未加入gate。它的用途是解释已标 `[选择]` 的原因，故本轮作为可维护性观察，不因这段非执行文字另加阻断。权威的逐轮结果仍应读原始日志/对应报告；后续若把该句当累计实时统计并在多处更新，就会制造需要同步维护的事实，应在原注释处收敛为机制说明加证据指针，而非再建统计账。详见观察 O-2。

### §1.2 与 §3.3

**登记权威只有一处：§3.3的三条调用边。** 物理上不止一个 `domain.js` 字符串：§1.2是改法摘要及显式指针，progress是索引，漂移段是历史说明；它们没有另列一套可与§3.3竞争的现行调用方。§1.2已消除旧routes登记值。这属于同一权威表及其索引，不宣称全文只出现一次路径。

## K4 · 一审两次增量是否有漏

1. **一审增量r2对R1有过漏判**：其 `:69`、O-1（`:338`）承认 §1.2 改法列仍写“装配点登记为 routes.js”，却将其当作时点观察并判R1闭合。那一列是改法/登记表述，不是位置列中的历史引用；当时与§3.3仍相冲突。整改r3已在原句修正，本轮独立逆向指纹核实，所以这次不再遗留R1阻断。
2. **一审r3的J1—J4，内容核查通过**：新句唯一、旧句消失，J2可精确还原，B/P0标签及其余44条规则未变，§3.3为权威。没有发现这四项当前仍未完成却被判完成的条目。
3. **不能将r3的PASS/0扩张成R2闭合**：r3自身 `:268/:286` 已明写“当轮226/1对B05收口闸是硬阻断”。其J1—J4对两处文本的PASS可以成立；把它读成全套gate闭合就错了。r2当时两轮实际全绿的证据也不能证明本会话的EPERM已永久消失。
4. **44条CLOSED维持**：本轮方案逆向还原精确回到上轮SHA，证明规则/标签没有其他内容变化；另把上轮工具实测的22个施工文件SHA逐个重算，实际 `comparedWithR1ToolFingerprints=22, mismatches=[]`。它覆盖15个产品文件与7个测试文件，包括KPI、分页、瀑布流、store及P5全部拆分面；没有借mtime证明字节相同。未发现本轮差异推翻那44条的证据。

## 必跑命令与实际输出

### node --test

运行原命令；shell只筛去成功逐例行，保留错误、诊断和汇总，没有改测试参数。汇总原文：

```text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 30255.3631
EXIT_CODE=0
```

与上轮相同，本机7911—7918被外部代理进程占用，部分端口全链只执行退化断言，另有1条明确skip；没有把这些分支写成全链已跑。`refresh.test.js` 本轮未红。

### e2e 两轮

两轮按顺序执行，没有并行启动本审的两套runner。每轮先执行指定原命令，均启动前报以下原文，exit 1，未出现 `Running`，因此不能虚构该阶段的worker或通过数：

```text
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard
Error: EPERM: operation not permitted, unlink 'D:\program files\tools\codeg-YDP\test-results\.last-run.json'

Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\test-results\.last-run.json'
```

按既有 PLAYBOOK §13 的临时output目录方法，分别继续执行全部227例。只增加运行产物目录参数，没有传workers、retries、grep、skip等参数。运行前仅在当前测试shell清除代理环境，避免上轮已知的socks5h启动探针问题，不读取/修改持久代理配置：

```powershell
$env:HTTP_PROXY=$null
$env:HTTPS_PROXY=$null
$env:ALL_PROXY=$null
$env:NO_PROXY='127.0.0.1,localhost'
# 第一轮完整执行
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard --output=D:/tmp/legacy-build-second-r2-a
# 第二轮完整执行（第一轮结束后）
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard --output=D:/tmp/legacy-build-second-r2-b
```

**第一轮完整执行原样摘录**（只省略成功逐例行）：

```text
[WebServer] (node:50956) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)

Running 227 tests using 4 workers
  ok  51 [chromium] › tests\e2e\dashboard\results-kpi.spec.js:100:1 › 441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口 (1.1s)
  ok 161 [chromium] › tests\e2e\waterfall\paging.spec.js:129:1 › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0） (743ms)
  ok 222 [chromium] › tests\e2e\waterfall\waterfall.spec.js:202:1 › 24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩） (503ms)
  3 failed
    [chromium] › tests\e2e\waterfall\preview.spec.js:42:1 › 690 点击封面在软件内部打开大图预览（不离开瀑布流页面） ──────────
    [chromium] › tests\e2e\waterfall\tag-display.spec.js:70:1 › 41/B05-R3 迟到译表不改写已选文本：挂起取表→交互边界→释放响应
    [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 ──
  224 passed (1.3m)
```

**第二轮完整执行原样摘录**：

```text
[WebServer] (node:49864) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)

Running 227 tests using 4 workers
  ok  50 [chromium] › tests\e2e\dashboard\results-kpi.spec.js:100:1 › 441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口 (1.0s)
  ok 161 [chromium] › tests\e2e\waterfall\paging.spec.js:129:1 › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0） (698ms)
  ok 222 [chromium] › tests\e2e\waterfall\waterfall.spec.js:202:1 › 24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩） (575ms)
  3 failed
    [chromium] › tests\e2e\waterfall\preview.spec.js:42:1 › 690 点击封面在软件内部打开大图预览（不离开瀑布流页面） ──────────
    [chromium] › tests\e2e\waterfall\tag-display.spec.js:70:1 › 41/B05-R3 迟到译表不改写已选文本：挂起取表→交互边界→释放响应
    [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 ──
  224 passed (1.3m)
```

每轮各224条ok、3条x，runner均自然以1退出，本轮**没有停任何webServer**，不存在通过人工停服取得绿色末行的情况。

两轮的失败直接原因相同，三个文件错误原文及共同调用栈如下：

```text
Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\artifacts\B03\screenshots\preview\01-690-点击封面在软件内部打开大图预览（不离开瀑布流页面）.png'
Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\artifacts\B03\screenshots\tag-display\04-41-B05-R3-迟到译表不改写已选文本：挂起取表→交互边界→释放响应.png'
Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\artifacts\B03\screenshots\waterfall\22-697-列数单一设置：全档可选、-8-档生效并刷新保持、自动回断点表.png'

       at fixtures\proof.js:51

      49 |     async ({ page }, use, testInfo) => {
      50 |       await use();
    > 51 |       await shot(testInfo, page);
         |       ^
      52 |     },
      53 |     { auto: true },
      54 |   ],
        at Object.base.extend.shotAfterEach.auto (D:\program files\tools\codeg-YDP\tests\e2e\fixtures\proof.js:51:7)
```

`proof.js:25` 的截图路径是固定目录，不受 `--output` 控制，所以回避 `.last-run.json` 的写入路径后仍会命中这三个错误。失败不是源码断言、KPI阈值或spawn参数错误，不能扩大成产品回归；但固定fixture本身也是本套gate的一部分，不能删掉其错误宣称0 failed。日志能定位“写路径EPERM”，不能据此唯一确定ACL、占用或其他访问限制的根因；本轮串行仍复现，因此不沿用整改报告“根因已经确定是并发写”的推断。

### 四校验器末行

```text
node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05

node tools/verify-readers.mjs
PASS ZERO-READER keys=971
```

四命令均 exit 0。它们不校验散文中的登记事实，不能替代K1实读。

### 体积与指纹命令

```powershell
Get-FileHash ledger/legacy-remediation-plan.md,playwright.config.js -Algorithm SHA256
$bad=@(Get-ChildItem src,tests -Recurse -File | Where-Object {
 $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$'
})
"CODE_COUNT=$($bad.Count)"
```

```text
D732CA55B3B96C2F9B93ACE2644A7F68B429BA22B1733AFBB569A157AA6296FA
B8DC06F2E4DB4BE416F0EF4F55546BE7EB0AFCB46C8FE8D7605DF2F890A025FA
CODE_COUNT=0
```

## 观察项及为什么不阻断

| 编号 | 观察 | 为什么不另加阻断 |
|---|---|---|
| O-1 | `spawnCalls`／`results-restart` 的零等待确定性欠账 | 字节与上轮一致，已定位异步链与明确另派去向；可与本轮文本/配置整改分开。发生于某轮gate时仍按红处理，详见K2.2；本轮不以此豁免R2。 |
| O-2 | config复制了历史轮次数字，注释偏长 | 是有限样本的历史引述，不是要求同步变化的当前统计或验收比例；没有新增执行状态。下次运行不需要为它另改配置，不把“9轮7绿”当及格线。 |
| O-3 | `plan:11` 仍记100557 B，`progress:3` 引用旧v4指纹；closeout:10记录101040 B | 原终局字节与后续登记修订可以分别追溯，本轮实际候选由closeout修订说明和本报告实测指纹唯一确定；不影响当前三条调用边，未拿旧指纹认证新字节。属于收口索引的历史标注尾账。 |
| O-4 | config:19仍说trace显示每次窗口约150ms，但所引历史失败日志只列两次点亮时刻 | 仅由两个点亮时间不能实测推出各窗口时长；该句应被理解为结合未改产品逻辑的推断，不能当日志直读证据。本轮判据未变的依据是文件SHA和实码，不依赖这句注释。 |

EPERM及本轮gate未过列在R2，不放进观察栏降级。

## 五项与写入边界

1. **功能完整**：45条施工项维持/补齐为CLOSED；但本轮R2技术出口未满足，故不能PASS。
2. **模块化**：改动为现行登记归属修正、config单点运行形态；未改变模块接口、继承或状态持有者，CODE_COUNT=0。
3. **禁止补丁套补丁**：直接改原登记句、原表及原config，没有第二配置或代码回迁；旧句替换已由逆向SHA证明。
4. **禁止给不存在的东西加判定**：未改原断言、阈值，没有新增验证分支、无读者公开面或失败回退；本审不要求新增7worker或无限稳定性条件。
5. **良好修改空间**：调用边以§3.3为权威、摘要有指针；worker执行值只在config一处。历史统计注释作为观察明确其固定样本性质，不建立需要每次运行同步的状态。

审核开始/结束对 src、tests、tools、ledger 全树及 AGENTS/HANDOFF/PLAYBOOK/playwright.config.js 的SHA清单逐路径比较，实际结果为 `files=485, changed=[], removed=[]`；候选未在测试与审核期间漂移。

本轮唯一手工交付为本报告。没有修改产品、测试、账本、config、钩子、AGENTS/HANDOFF，未执行git add/commit/checkout/stash。测试运行产物由既有fixture自动产生；没有删除、改权限或改写测试设施以求绿。

**增量审结：R1闭合，R2未闭合；FAIL/1。**
