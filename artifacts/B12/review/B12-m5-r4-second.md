不通过（FAIL/1）

# B12 M5 r4 独立增量二审

## 候选与范围

`node D:/tmp/b05-fp.cjs` 实测 `FILE=1350 BYTES=97061 SHA=915a0627d157cd13f57fd618e462daced3e7331abb499354858a9bb941c9d12c`，与派单一致。以上轮同席位报告 `artifacts/B12/review/B12-m5-r3-second.md` 的 F-01、F-02 为复审基线。变更范围为 `port-pool.js`、`download-domain.js`、`artist-rename-startup.js`、`946-port-pool-query.test.mjs` 和 `946-success-window-original-port.test.mjs`，以及直接消费方。此前已闭事项仅纳入回归。末行分母为上轮待闭合两项，`fail` 为本轮全部阻断数。

## 既有两项复审

| 项 | 结论 | 独立验证 |
| --- | --- | --- |
| F-01 同时段成功证据 | **闭合** | `src/server/wiring/download-domain.js:34-38,89-92` 以服务创建时间和当前 15 分钟窗口下界的较晚者调用 `hasSuccessSince`，仍传当前账号。重跑上轮同席位附录，隔日成功只出现 `/pages` 初查，来源保持 `failed_temporary`。同账号在窗口内真实抓取成功后，两个口均获缺失信号，写入 `unavailable_confirmed`。独立边界测试显示恰好 900000 ms 的成功纳入窗口，900001 ms 的成功已过期。 |
| F-02 实际原口排序 | **闭合** | 上轮槽竞争反例中初查获授 7912，复核也先打 7912，读到匹配 PID 后状态为 `available`，同一 Cookie 的两条请求都走 7912，未请求会返回 403 的备用口 7911。作品与画师装配分别在 `src/server/wiring/download-domain.js:40-42` 和 `src/server/wiring/artist-rename-startup.js:27-34` 调用同一个 `orderExistencePorts`。画师确认消费首口顺序并保留已观测原口的去重语义。 |

## F-06 排序复用后留下无生产调用方的接口（REVIEW.md §1.4）

问题类别为无主公开面。本轮两个生产调用方都用 `orderExistencePorts(originalPort, ports)` 取代了对 `EXISTENCE_PORT_COUNT` 的直接使用，见 `src/server/wiring/download-domain.js:12,40-42` 和 `src/server/wiring/artist-rename-startup.js:6,27-29`。上限继续被 `src/server/platform/port-pool.js:43,230` 在本模块内消费，然而第 39 行仍向外导出它。全仓源码和测试检索显示，唯一模块外读取是 `tests/unit/b12/946-r8-first-port.test.mjs:193-194`。这是本轮改接调用方后产生的公开面退化。

同一接口在 `port-pool.js:43-48` 还公开了可改上限的第三参数。全仓检索中两个生产调用与五个现有用例调用都只传两参，仓库已经有唯一口数上限。两处装配生产侧都消费 `existencePorts()` 的数组返回契约（`port-pool.js:229-242`），画师装配在缺方法时也明确给出 `[]`（`artist-rename-startup.js:28`）。`Array.isArray(ports) ? ports : []` 的非数组回退因此在生产调用链不可达。三处表现归同一个接口问题。

复现命令与实际输出

```powershell
rg -n 'EXISTENCE_PORT_COUNT|orderExistencePorts' src tests
@'
import * as api from './src/server/platform/port-pool.js';
console.log('EXPORTS=' + Object.keys(api).join(','));
console.log('DEFAULT_LIMIT=' + JSON.stringify(api.orderExistencePorts(6,[1,2,3,4,5,6])));
console.log('UNUSED_OPTION=' + JSON.stringify(api.orderExistencePorts(6,[1,2,3,4,5,6],2)));
'@ | node --input-type=module -
```

```text
EXPORTS=EXISTENCE_PORT_COUNT,createPortPool,orderExistencePorts
DEFAULT_LIMIT=[6,1,2,3,4]
UNUSED_OPTION=[6,1]
```

整改可将上限留为模块内部常量，排序接口只保留两个实参并直接消费数组。现有 `946-port-pool-query.test.mjs:67-70` 已从公开排序行为断言五口上限。

## 本轮 Diff 与五项判据

- 成功证据仍由 `port-pool.run()` 在 `outcome === 'ok'` 时登记（`port-pool.js:283-294,336-337`），窗口由下载装配计算，作品状态只经现有 `availability` 写入口。15 分钟是派单指定的工程窗口，原裁决的“同一批次／同时段”见 `artifacts/B12/rulings.md:84,119`。
- 依赖沿组合根到端口池的导出签名，作品和画师确认各自保留原有输入与结果契约。端口集合上限与排序随端口候选职责共灭，作品与画师装配的排序由同一函数完成。三个生产变更文件均无新增模块级可变状态，五个变更文件中 `extends` 为 0。
- 最高要求 4 因 F-06 未通过。成功窗口、端口上限及排序规则各有一个权威实现，最高要求 2、3、5 的本轮边界检查通过。

## 独立门禁

- Node `v24.21.0`。定向从 `rg --files tests` 枚举 946、960、857 前缀的 30 个测试文件，使用 `node --unhandled-rejections=strict --test --test-concurrency=1 --test-reporter=tap` 执行。152 通过、0 失败。B12 回归用同一命令执行 `tests/unit/b12` 与 `tests/integration/b12` 下 94 个文件，288 通过、0 失败。
- 直接消费方专项以同一命令执行 `946-success-window-original-port.test.mjs`、`946-port-pool-query.test.mjs`、`946-r8-first-port.test.mjs` 和 `946-r13-source-gate.test.mjs`。20 通过、0 失败。报告中两段 PowerShell 复现命令也已提取重跑，均退出 0。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 个文件，`zip_compared=true`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B12` → `PASS BATCH-TABLE B12`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1830`。四项均退出 0。
- 源码和测试按钩子后缀统计 `CODE_COUNT=0`，`main.js=19596 B`，`port-pool.js=15885 B`。本轮五个路径 `git diff --check` 退出 0。
- 原归属脚本使用 `--seqs 946,960,857`，快照从进程内读取。实测 `SNAPSHOT modules=447 seq=256/3 missing=0 state=20`，946、960、857 分别有 28、1、1 个归属测试文件，三个生产变更模块新增状态登记为零。
- 全量串行 `node --test --test-concurrency=1 --test-reporter=tap` 退出 0，2533 项，2532 通过、0 失败、1 跳过、0 取消，耗时 403212 ms。跳过项为所有候选端口均已被占用时无法构造的监听失败用例。
- 全量结束后复验 `node D:/tmp/b05-fp.cjs`，`FILE=1350 BYTES=97061 SHA=915a0627d157cd13f57fd618e462daced3e7331abb499354858a9bb941c9d12c`，与开审一致。

## 附录 · 上轮反例复跑

在仓库根运行以下 PowerShell 命令。脚本取自上轮同席位报告，使用真实端口池、下载装配和 SQLite 内存库，MockAgent 封闭出网。最后两次仅替换“下一批开始”的受控时钟，分别测试证据恰好满 15 分钟和刚过 15 分钟。

```powershell
$text = Get-Content -Raw -Encoding UTF8 'artifacts/B12/review/B12-m5-r3-second.md'
$match = [regex]::Match($text, '(?ms)^@''\r?\n(.*?)\r?\n''@ \| node --input-type=module -$')
if (!$match.Success) { throw 'r3 repro missing' }
$script = $match.Groups[1].Value
$script | node --input-type=module -
if ($LASTEXITCODE) { exit $LASTEXITCODE }
$step = 'now = 1 + 24 * 60 * 60 * 1000 + 2;'
if (!$script.Contains($step)) { throw 'clock substitution not found' }
foreach ($age in 900000, 900001) {
  $script.Replace($step, "now = 2 + $age;") | node --input-type=module - |
    Where-Object { $_ -match '^STALE_SUCCESS' } | ForEach-Object { 'AGE_MS=' + $age + ' ' + $_ }
  if ($LASTEXITCODE) { exit $LASTEXITCODE }
}
```

实测关键输出

```text
STALE_SUCCESS status=failed_temporary result="source_deferred" wire=[{"path":"/ajax/illust/9403/pages","port":7911,"sameCookie":true}]
ORIGINAL_ORDER status=available result="source_deferred" wire=[{"path":"/ajax/illust/9404/pages","port":7912,"sameCookie":true},{"path":"/ajax/illust/9404","port":7912,"sameCookie":true}]
CURRENT_SUCCESS status=unavailable_confirmed result="card_source_unavailable" wire=[{"path":"/ajax/illust/9407/pages","port":7911,"sameCookie":true},{"path":"/ajax/illust/9407","port":7911,"sameCookie":true},{"path":"/ajax/illust/9407","port":7912,"sameCookie":true}]
AGE_MS=900000 STALE_SUCCESS status=unavailable_confirmed result="card_source_unavailable" wire=[{"path":"/ajax/illust/9403/pages","port":7911,"sameCookie":true},{"path":"/ajax/illust/9403","port":7911,"sameCookie":true},{"path":"/ajax/illust/9403","port":7912,"sameCookie":true}]
AGE_MS=900001 STALE_SUCCESS status=failed_temporary result="source_deferred" wire=[{"path":"/ajax/illust/9403/pages","port":7911,"sameCookie":true}]
```

B12_M5_R4_SECOND_END: closed=2/2 fail=1 warn=0
