# 一审（增量）：B12 M3 r3

范围：只核 `artifacts/B12/review/m3-r2-first.md` 的唯一 FAIL（F-02）是否真闭合、W-10／W-11／W-12／W-13 是否真收、W-14 归因，以及本轮 Diff 的直接消费方；已通七条不重开。候选 `artifacts/B12/m3-r3.md`，代码为当前工作区未提交状态。

**结论：FAIL / 1。** F-02 未闭合：生产启动序在端口池完成资格登记之前就取 `existencePorts()` 快照，快照恒为空，`confirmArtistAbsence` 直接 `no_port`，生产仍一次存在性请求都不发；组合用例用 stub 池绕过了这一时序。W-11 未收（WARNING）：`lookup_failed` 换成了同样未登记的 `temporary`，`work_not_found` 也未登记，`classifyOutcome` 对两者均抛 `unknown_outcome`。

## 阻断

### F-02 生产启动序取到空口快照，`absent` 仍不可达

- `src/server/main.js:392` 在 `server.listen` 回调里先调用 `createStartupArtistRenameWiring(...)`；端口资格登记在 `:404` 的 `authorization.qualifyPixivPorts(auth.accountUid)`，排在 `portObserver.observeExits()`（`:403`）之后。`platformPool` 在 `:105` 新建；`main.js` 内 `qualifyPixivPorts` 仅 `:136`（登录 `onBound` 回调）与 `:404`（roundJob）两处，均不在 `:392` 的同步装配之前。
- `src/server/wiring/startup-artist-rename.js:28` 把 `pool?.existencePorts?.()` 作为一次性快照传入；`:30-37` 原样透传给 `startArtistRenameAtStartup`；`src/server/wiring/artist-rename-startup.js:20-22` 把它闭包进 `existenceCheck`。
- `src/server/identity/artist-existence.js:59-60` 空列表直接 `uncertain('no_port')`，一次 `probe` 都不发。
- 生产同序自跑（真实 `createPortPool()`，按 `main.js` 顺序：先 wiring，后 `setQualification`）：

```text
$ node %TEMP%\b12-m3r3-probe.mjs
A production-order  existenceRequests= 0 events= ["setSourceName","setCurrentName",{"kind":"artist-rename","artistId":1,"from":"旧名","to":"新名"}]
B pre-qualified     existenceRequests= 5 events= []
```

  A＝生产序：0 次存在性请求，画师照常改名；B＝把资格登记提到 wiring 之前：4 口探测＋1 次对照＝5 次请求，判 `artist_absent`、不改名。差别只在快照时点，证明 `absent` 在生产启动序不可达。
- 报告 `§1` 的 `existenceRequests=2` 可复现（`D:/tmp/b12-m3-r3-red/fixed-snapshot.mjs` 实际输出 `existenceRequests:2`），但该脚本的池是 `existencePorts: () => LIMITS.PORT_CANDIDATES.slice(0,2)` 的 stub（`:3,19`），不是 `createPortPool()`；组合用例 `tests/unit/b12/946-composition-ports.test.mjs:24-29,64` 同样注入 stub 池。两者都证明「wiring 会消费供给」，不证明「生产池在该时点有供给」。
- 违反最高要求 1（无生产可运行证据证明 946 的「画师不存在」在服务里生效）与最高要求 4（`absent` 生产不可达）。建议：口供给改为检查时惰性取值（如 `getPorts: () => pool.existencePorts()`，在 `confirmArtistAbsence` 调用前求值），或把改名作业排到 `qualifyPixivPorts` 之后；并以「真实 `createPortPool()`＋`setQualification` 后再跑 wiring」的用例固定该时序。

## 未收（WARNING）

### W-11 `lookup_failed` 换成了同样未登记的 `temporary`

- `src/server/identity/work-artist.js:9` `outcome: result?.outcome ?? 'temporary'`；`:55` `outcome: 'work_not_found'`。
- `src/server/platform/failure.js:19-33` 的 `classifyOutcome` 只登记 `timeout/connection/read_failed/http_403/http_429/http_401/requires_login/scan_missing` 与 `source_confirmed_deleted`、`http_5xx`；`temporary` 与 `work_not_found` 都不在表内。
- 自跑：

```text
$ node -e "import('./src/server/platform/failure.js').then(m=>{for(const o of ['temporary','work_not_found','lookup_failed']){try{console.log(o,'=>',m.classifyOutcome(o))}catch(e){console.log(o,'=> THROW',e.message)}}})"
temporary => THROW unknown_outcome:temporary
work_not_found => THROW unknown_outcome:work_not_found
lookup_failed => THROW unknown_outcome:lookup_failed
```

- 报告 `§2` 称「失败回退为 `result?.outcome ?? 'temporary'`，与 `failure.js:20-31` 已登记 outcome 一致」——该句不成立：`'temporary'` 是 `classifyOutcome` 的返回值标签（`failure.js:31`），不是它接受的输入名；把它写进 `outcome` 会在下一次分类时抛 `unknown_outcome:temporary`。另 `src/server/wiring/artist-rename.js:47` 仍以 `'lookup_failed'` 作 skipped `reason` 兜底（虽非 `outcome` 字段，「`lookup_failed` 不再产出」的字面口径仍未满足）。
- 按 r2 的严重度（`outcome` 无消费方、产品无影响）仍记 WARNING，但报告表述须更正；修法应改用 `classifyOutcome` 已登记名或在不产出 `outcome` 时省略该字段。

## 已收

### W-10 已收：对照取「该平台确有来源名」的画师，缺失时不发对照请求

- `src/server/wiring/startup-artist-rename.js:12-21` 遍历 `listArtists()`，经 `currentSourceNames(artist.id)` 按 Y→D→P 取第一个有记录名的平台；无记录返回 `null`。`src/server/wiring/artist-existence-control.js:5-9` 对 `null` 返回 `uncertain('no_control')`，不调 `probe`。
- 自跑（真实池、资格已登记、`currentSourceNames` 返回 `{}`）：

```text
$ node %TEMP%\b12-m3r3-control-missing.mjs
{"result":{"renamed":1,"skipped":[]},"existenceRequests":4,"controlRequests":0}
```

  4 次多口探测、0 次对照请求，未伪造对照；`D:/tmp/b12-m3-r3-red/control-missing.mjs` 同样输出 `controlRequests:[]`。

### W-12 已收：Y 分支端口断言与 P/D 同等

- `tests/unit/b12/946-work-artist-reverse.test.mjs:38-40` 的 Y `fetchPosts` 解构 `{tags, egress}` 并 `assert.deepEqual(egress,{kind:'port',port:7914})`；P `:29`、D `:60` 同型。

### W-13 已收：`clients:` 对象 fixture 零残留

- `rg -n "clients:\s*\{" tests/unit/b12` → exit 1（零命中）。`946-work-artist-reverse.test.mjs` 四个用例只传 `clientFor(source)` 函数。
- 残留的 `clients:` 均为函数值或 API 形参，不是对象 fixture：`tests/unit/b12/883-cover-reuses-local-original.test.mjs:13` `clients: () => ({...})`；`tests/unit/b12/946-production-injection.test.mjs:32,66,80` `clients: platformClient`（`startArtistRenameAtStartup` 的形参）。

### W-14 归因成立：`existencePorts` 是真实新增导出，枚举测试未弱化

- `src/server/platform/port-pool.js:368` 返回对象新增 `existencePorts`；`tests/unit/platform/port-pool-switch.test.js:95-104` 仍以 `assert.deepEqual(Object.keys(pool).sort(), [...8 键])` 全量枚举，未退化为「只断言存在某个键」。首次全量 1 fail 的解释（枚举表缺新导出）与代码结构一致；历史日志未留存，按可复核的结构证据采信。

## 观察（非阻断）

- **W-1 `existencePorts` 会登记端口状态**：`src/server/platform/port-pool.js:249` 对未登记口调 `portState(port)`，`:46-64` 内 `ports.set(port, s)`。在空池上调用会新增 8 个 `qualified:false` 条目——「不改池状态」的字面声明不成立；不分配槽、不改资格/冷却，行为无影响。建议只读 `ports.get(port)` 并跳过未登记口，或把该登记写进注释。
- **W-2 空数组默认值残留**：`src/server/wiring/artist-existence-control.js:3`、`src/server/wiring/artist-rename-startup.js:14`、`src/server/identity/artist-existence.js:58` 仍有 `ports = []` 默认参数；报告「不再自带空数组常量」不成立。生产调用方虽已传值，但任何漏传都会静默回到 `no_port`（F-02 的原故障形态）。
- **W-3 `maxPorts = 4` 字面量重复**：`src/server/platform/port-pool.js:246` 与 `src/server/identity/artist-existence.js:58` 的 `maxPorts = 4` 与 `src/server/platform/limits.js:15` `MAX_ALTERNATE_PORTS = 4` 是同一事实的三处表示（最高要求 5）。
- **W-4 `uncertain` 时画师仍被改名**：探针 A 的 `events` 含 `setSourceName/setCurrentName/artist-rename`；`src/server/wiring/artist-rename.js:61` 只在 `absent` 时跳过，其余继续改名。按 r2 口径「uncertain≠absent、作业继续」可接受；按 R-07:158「原状态不动」／R-08:177「保留原名、本轮跳过」的字面口径则不一致，建议主控澄清后固定用例名（现用例名「uncertain 保留原状态」与断言 `renamed:1` 相反）。
- **W-5 组合用例未接真实池**：`tests/unit/b12/946-composition-ports.test.mjs:24-29,64` 以 `poolWithPorts()` stub 提供 `existencePorts`，`946-port-pool-query.test.mjs` 只单测真实池；两者从未在同一用例里串起来，故 F-02 的生产时序未被覆盖。

## 联动回归

- 端口池新导出的调用方：`rg -n "existencePorts" src` → 仅 `src/server/wiring/startup-artist-rename.js:28`；无第二消费方。
- 装配链唯一：`rg -n "createStartupArtistRenameWiring" src` → `main.js:47` import、`main.js:392` 唯一调用；`rg -n "http.createServer" src/server/main.js` → `:385` 唯一。
- 定向 gate：117/0（见下）；`CODE_COUNT=0`；`main.js=19652 B`。
- 832/946 定向用例：gate 内全绿；未发现 832 事务文件被本轮改动（`renamer.js`／`rename-undo.js` 的 mtime 早于本轮）。

## 复跑记录（实际输出）

```text
$ node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" "tests/unit/platform/egress-whitelist.test.js" tests/unit/platform/port-pool-switch.test.js
# tests 117
# pass 117
# fail 0

$ node --test --test-reporter=spec tests/unit/b12/946-composition-ports.test.mjs tests/unit/b12/946-port-pool-query.test.mjs tests/unit/b12/946-work-artist-reverse.test.mjs
ℹ tests 6 / pass 6 / fail 0

$ node --test --test-reporter=spec tests/unit/b12/946-production-injection.test.mjs tests/unit/b12/946-artist-existence.test.mjs
ℹ tests 9 / pass 9 / fail 0

$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Name -match '\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
COUNT=0
main.js=19652
```

M3_R3_FIRST_END: closed=0/1 fail=1 warn=6
