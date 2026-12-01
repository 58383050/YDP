# 一审（增量）：B12 M3 r2

范围：B12 M3 八条阻断（F-01—F-08）的闭合复核，兼核 W-01/W-02/W-03/W-05/W-07/W-08 与联动回归。
候选：`artifacts/B12/m3-r2.md`（末行 `seq=2/2 gate=PASS`）；代码为当前工作区未提交状态。
上一轮 `artifacts/B12/review/m3-first.md` 只作为 FAIL 清单与红态基线，本报告不引用其结论，逐条自跑。

**结论：FAIL / 1。** F-01、F-03、F-04、F-05、F-06、F-07、F-08 已真闭合；**F-02 未闭合**：生产调用链已有，但生产装配把 `ports` 固定为 `[]`，`confirmArtistAbsence` 直接返回 `uncertain('no_port')`，运行中的服务一次存在性请求都不发，`absent` 分支在生产不可达，DEBT-11 仍是原状。报告用 `exists` 桩直接注入证明「absent 改变行为」，绕过了生产组合，不能作为生产接线的证据。

## 阻断

### F-02 生产接线只到「有调用边」，`absent` 在生产不可达

- 生产装配把口列表写死为空：
  `src/server/wiring/artist-existence-control.js:10` `return { probe, control, ports: [] };`
- 启动装配原样透传：
  `src/server/wiring/artist-rename-startup.js:14` `ports = []`，
  `:20-21` `existenceCheck = exists ?? (control ? (target) => confirmArtistAbsence({ probe, control, ports, target }) : null)`。
  `src/server/wiring/startup-artist-rename.js:19-23` 构造 existence 时也没有把 `pool` 传进去（函数签名 `:18` 收了 `pool`，只用于名字反查）。
- 空口列表直接短路：
  `src/server/identity/artist-existence.js:59-60` `const checked = ports.slice(...); if (checked.length === 0) return uncertain('no_port');`
- 生产同构复现（`createArtistExistenceWiring` 的真实返回值 → 生产 `exists` 表达式）：

```text
node $env:TEMP\b12-f02.mjs
ports= []
with production ports: {"verdict":"uncertain","reason":"no_port"}
same probe with one port: {"verdict":"absent","reason":"confirmed","ports":[7912]}
control not on Y: {"verdict":"uncertain","reason":"control_unavailable","ports":[7912]}
```

  同一 probe/control 只要给一个口就判出 `absent`，证明缺的只是生产口的供给，不是判定逻辑。
- 把该 existence 原样接进 `startArtistRenameAtStartup` 跑一次生产作业，存在性请求数为 0：

```text
node $env:TEMP\b12-f02b.mjs
run= {"renamed":1,"skipped":[]} existenceRequests= 0
```

  再用 `main.js:392` 实际调用的组合函数 `createStartupArtistRenameWiring` 跑一次，并截获 `globalThis.fetch`：

```text
node $env:TEMP\b12-f02d.mjs
run= {"renamed":1,"skipped":[]} httpGetFetches= 0
```

  即生产路径不会执行 R-07 的任何判定；`uncertain` 保留原状态成立，但「判 `absent` 确实改变行为」在生产不成立。
- 报告引用的绿态 `tests/unit/b12/946-production-injection.test.mjs:63-74` 直接注入 `exists: async () => ({ verdict: 'absent', reason: 'confirmed' })`（`:72`），跳过了 `confirmArtistAbsence` 与生产装配；它证明的是 `artist-rename.js` 在给定判决下的行为，不是生产能产出该判决。
- 全仓无测试覆盖该组合：

```text
rg -n "createStartupArtistRenameWiring|createArtistExistenceWiring" src tests
src\server\wiring\startup-artist-rename.js:4:import { createArtistExistenceWiring } from './artist-existence-control.js';
src\server\wiring\startup-artist-rename.js:18:export function createStartupArtistRenameWiring({ db, identityRepo, library, clientFor, pool, publishPanel }) {
src\server\wiring\startup-artist-rename.js:19:  const existence = createArtistExistenceWiring({
src\server\wiring\artist-existence-control.js:3:export function createArtistExistenceWiring({ originOf, httpGet, findControl }) {
src\server\main.js:47:import { createStartupArtistRenameWiring } from './wiring/startup-artist-rename.js';
src\server\main.js:392:  createStartupArtistRenameWiring({
# tests 零命中
```

- 违反最高要求 1（无可运行证据证明 946 的「画师不存在」在服务里生效）、最高要求 4（`absent` 路径在生产不可达）。

## 已闭合

### F-01 注入契约：单一函数形态，生产同构改名生效

- 生产组合根：`src/server/main.js:109` `const platformClient = createPlatformClientFactory(db);`，`:392-399` 以 `clientFor: platformClient` 注入。
- 消费面只认函数：`src/server/wiring/startup-artist-rename.js:27` `clients: clientFor`；`src/server/wiring/artist-rename-startup.js:19` `createArtistRenameLookup({ clientFor: clients })`；`src/server/identity/work-artist.js:26` `const client = clientFor?.(source);`；`src/server/identity/artist-rename-service.js:12` 传 `clientFor`。
- 全仓无对象下标/兼容分支：`rg -n "clients\?\.\[|clients\[source\]|clients\.P|clients\.Y|clients\.D" src` → exit 1（零命中）。
- 自跑：

```text
node $env:TEMP\b12-m3r2-verify.mjs
F-01 result= {"renamed":1,"skipped":[]} clientCalls= [{"source":"P","id":"144510338","options":{"egress":{"kind":"port","port":7912}}}]

node --test --test-reporter=spec tests/unit/b12/946-production-injection.test.mjs
✔ 946 生产同构函数注入下启动改名真正生效且请求带槽位端口
ℹ tests 2 / pass 2 / fail 0
```

### F-03 P 的 `absent` 按真实 `httpGet` 契约可达

- `src/server/platform/http-get.js:103-111`：正文读完即 `ok:true`，404 也是 `ok:true, errorKind:null`。
- `src/server/identity/artist-existence.js:15-21`：先挡 `ok!==true`/`errorKind`，再判 `status===404` 且正文含专属句 → `absent`；通用 404 → `uncertain('generic_404')`。
- 用真实 `httpGet` 对本地 404（专属正文）取证：

```text
node $env:TEMP\b12-m3r2-verify.mjs
F-03 httpGet raw= {"ok":true,"status":404,"errorKind":null,"body":"{\"error\":true,\"message\":\"User has left pixiv or the user ID does not exist.\",\"body\":[]}"}
F-03 probe= {"verdict":"absent","reason":"pixiv_missing_user","uid":"18026"}
```

- 用例不再伪造 `{ok:false,status:404}`：`rg -n "ok: ?false, ?status: ?404" tests/unit/b12` 零命中；`tests/unit/b12/946-artist-existence.test.mjs:20-38` 用 `ok:true,status:404,errorKind:null`。该文件 7/0。

### F-04 任一口 `present` 不得判 `absent`

- `src/server/identity/artist-existence.js:61-67`：任一口 `present` 立即返回 `present`；非 `absent`/非 `present` 返回 `uncertain('port_not_conclusive')`；只有全口 `absent` 才进入对照与最终 `absent`。
- 自跑：

```text
node $env:TEMP\b12-m3r2-verify.mjs
F-04 mixed= {"verdict":"present","ports":[7912,7913]}

node --test --test-reporter=spec tests/unit/b12/946-artist-existence.test.mjs
✔ 946 两口 present/absent 混合不得判 absent
```

- 红态基线（上一轮同一谓词的实际输出）：`{"verdict":"absent","reason":"confirmed","ports":[7912,7913]}`（`m3-first.md` F-04 节）；当前绿。

### F-05 两导出同契约可组合

- `src/server/identity/artist-existence.js:58,62,68` 以目标对象调用 `probe({...target, egress})`；`:91-96` 的 `probe({platform,uid,name,egress})` 与之一致；`:78-81` 把 `egress` 传给 `httpGet`；`:92` 空名直接 `uncertain('missing_name')`，不发查询。
- 自跑：

```text
node $env:TEMP\b12-m3r2-verify.mjs
F-05 urls= ["https://example.test/artists.json?search[name]=someone","https://example.test/artists.json?search[name]=someone"] egress= [{"kind":"port","port":7912},{"kind":"port","port":7913}] verdict= {"verdict":"absent","reason":"confirmed","ports":[7912,7913]}
F-05 empty-name= {"verdict":"uncertain","reason":"missing_name"}

node $env:TEMP\b12-f05b.mjs
verdict= {"verdict":"uncertain","reason":"missing_name"} httpGetCalls= 0
```

### F-06 端口槽进入反查请求

- `src/server/wiring/artist-rename-startup.js:27-34`：`pool.acquire(...)` → `await handle.wait` → `egress={kind:'port',port:slot.port}` → `lookup.resolveNames({source,workId,egress})`。
- `src/server/identity/artist-rename-service.js:11-12` 接收并下传；`src/server/identity/work-artist.js:30,41,51` 分别传给 P/D/Y 适配器；`src/server/platform/adapters/pixiv.js:59-60`、`danbooru.js:54-55`、`yandere.js:50-55` 透传。
- 自跑：F-01 输出 `clientCalls[0].options.egress={"kind":"port","port":7912}`；`tests/unit/b12/946-work-artist-reverse.test.mjs` 的 P/D 两条断言 7912/7913（6/0）。

### F-07 改名后 `currentName` 与目录一致，二次启动不重复，广播带 detail

- `src/server/wiring/artist-rename.js:74-76`：事务成功后同时 `setSourceName` / `setCurrentName`，并 `publish?.({kind:'artist-rename',artistId,from,to})`。
- `src/server/artist-panel/query.js:57` 读 `repo.currentName`；`src/server/main.js:81` `publishPanel=(detail)=>stream.publish(PANEL_CHANGED, detail)` 单参不丢载荷。
- 自跑：

```text
node --test --test-reporter=spec tests/integration/b12/946-startup-autorename.test.mjs
✔ 946 目录名与标准名不同时图库、子目录图片与包根三处一起改
ℹ tests 4 / pass 4 / fail 0
```

  用例 `:78-85` 断言目录与 `currentName` 均为 `新名`、第二次 `run()` 为 `{renamed:0,skipped:[]}`；`:80-83` 断言事件 `kind/artistId/from/to`。

### F-08 `source_not_found` / `isPermanentLookupFailure` 零残留

```text
rg -n "source_not_found|isPermanentLookupFailure" src tests
exit=1
```

`src/server/identity/work-artist.js:5-15` 只保留真实 `outcome` 与 `reason:'temporary'`；`src/server/platform/failure.js` 未被改成接纳该名字。未发现换名后的新判据（`lookup_failed` 的遗留见 W-11）。

本项只按 F-08 的判据闭合；DEBT-10 的「永久/暂时失败状态机」仍是 946 的独立欠账，不因删除死判据而消失（本轮未动 `fill.json` / `rule-table.md`）。

## 观察项闭合核对

- **W-01 已闭合**：`rg -n "chooseStandardName" src tests` → exit 1；标准名成形只剩 `src/server/identity/names.js` 的 `resolveStandardName`，`946-name-source-precedence.test.mjs` 2/0。
- **W-02 已闭合**：`src/server/platform/http-get.js:212` 采集 `cfMitigated: headers.get('cf-mitigated')`；`src/server/identity/artist-existence.js:10` 读 `res.headers.cfMitigated`，键名一致。
- **W-03 已闭合**：`src/server/main.js:81` 单参 `publishPanel(detail)`；`src/server/wiring/artist-rename.js:76` 单参 `publish(detail)`；集成用例断言 detail 四字段。
- **W-05 已闭合**：`src/server/identity/artist-existence.js:77` 的 `createArtistExistenceProbe({originOf, httpGet})` 无 `clients`；`egress` 经 `:81`/`:94` 进请求。
- **W-07 已闭合**：`src/server/wiring/artist-rename.js:38-52` 单个样本失败 `continue`；`946 单个代表作品反查失败时其余样本继续参与改名` 通过（4/0）。
- **W-08 已闭合**：`src/server/wiring/artist-rename.js:18-23` 未知来源返回 `null` 并跳过，不再映射为 `P`。

## 新增观察（非阻断）

### W-10 对照查询样本取「图库第一个画师」，数据相关地可能恒为 `uncertain`

- `src/server/wiring/startup-artist-rename.js:12-16`：`controlArtist` 取 `identityRepo.listArtists()` 的第一条，固定用 `platform:'Y'` + 其 `currentName` 作对照。
- 若该画师在 Y 无记录，对照返回 `absent` → `control_unavailable`，所有画师的 `absent` 判定被挡。自跑（对照名不在 Y）：

```text
node $env:TEMP\b12-f02.mjs
control not on Y: {"verdict":"uncertain","reason":"control_unavailable","ports":[7912]}
```

  结果安全（保留原状态），但「对照查询正常」没有被真实保证；F-02 修口供给时应同时确定一个已知存在的对照样本。

### W-11 `lookup_failed` 是未登记 outcome，且 `outcome` 无消费方（W-04 仍为潜在）

- `src/server/identity/work-artist.js:9` `outcome: result?.outcome ?? 'lookup_failed'`；`src/server/platform/failure.js:19-33` 的 `classifyOutcome` 未登记 `lookup_failed`，一旦被分类即抛 `unknown_outcome:lookup_failed`。
- 唯一调用方 `src/server/wiring/artist-rename.js:46-48` 只读 `resolved.reason`，不读 `outcome`；因此「三态可区分」仍停留在返回值里，未进入任何日志/账目。

### W-12 报告行号锚点偏移；Y 分支的端口断言缺失

- `m3-r2.md` F-06 称 `946-work-artist-reverse.test.mjs:61` 断言第二参端口；实际 `:58-61` 的 Y `fetchPosts` 只解构 `{tags}`，无 egress 断言（P/D 两条确有）。
- `m3-r2.md` F-07 称 `artist-rename.js:64` 写两名；实际 `:74-75`。F-02 称 `artist-rename.js:43` 调 `exists`；实际 `:54-62`。W-07 称 `:37`；实际循环 `:38-52`。措辞/行号偏移，按 WARNING。

### W-13 反查用例仍保留死 `clients:` 对象 fixture

- `tests/unit/b12/946-work-artist-reverse.test.mjs:11-22,48-55,74-82,102-105` 仍构造 `clients: {P:{...}}` 对象；`resolveWorkArtist`（`work-artist.js:25`）已无该参数，对象被忽略。产品无影响，但测试里残留对象形态，和 F-01 的单一函数契约相反，易误导后续改动。

### W-14 定向 gate 首次运行出现 1 例失败，未能复现

- 首次执行派单命令得 `# tests 109 / # pass 108 / # fail 1`（输出未留存，未定位到具体子测试）；随后连续 12 次均为 `109/0`，全量 `2351/2350/0/1`。仓内存在时间敏感用例（`907-restart-force` 等待 3250 ms、`862` 等待 800 ms、`839` 3 s），本次未能把失败归因到本轮 Diff，按未证实风险挂 WARNING。

## 联动回归

- **组合根唯一**：`rg -n "createStartupArtistRenameWiring" src` → `main.js:47` 一处 import、`:392` 一处调用；`rg -n "http.createServer" src/server/main.js` → `:385` 一处。`main.js` 19652 B。
- **`publishPanel` 签名**：`src/server/main.js:81` 单参定义，`:85` 单参转发，`:342` 注入 services；`src/server/http/routes.js:107` 单参调用 `services.publishPanel?.({kind:'name-priority'})`；无两参调用方。
- **`http-get` 新采集头**：`collectHeaders` 只新增 `cfMitigated` 键；全量 2351/0、`tests/unit/platform/**` + config 128 pass/0 fail，既有消费方未见回归。
- **832 改名事务**：`src/server/library/renamer.js` mtime 13:50、`rename-undo.js` 16:13，均早于本轮（19:0x）；`tests/unit/b12/832-*` 与 `946-startup-autorename` 全绿，未见二次修改。
- **体积**：`CODE_COUNT=0`（钩子扩展名内 >20000 B 为零）；`main.js=19652`。

## 复跑记录（实际输出）

```text
# 派单命令（首次）
node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" "tests/unit/platform/egress-whitelist.test.js"
# tests 109 / # pass 108 / # fail 1

# 随后连续 12 次
# tests 109 / # pass 109 / # fail 0

# 全量
node --test --test-reporter=tap
# tests 2351 / # pass 2350 / # fail 0 / # skipped 1

# 定向
946-production-injection.test.mjs      tests 2 / pass 2 / fail 0
946-artist-existence.test.mjs          tests 7 / pass 7 / fail 0
946-work-artist-reverse + precedence   tests 6 / pass 6 / fail 0
946-startup-autorename.test.mjs        tests 4 / pass 4 / fail 0

# 平台侧抽查
tests/unit/platform/** + config + danbooru-fetch-post   tests 129 / pass 128 / fail 0（1 skip）

# 结构门
CODE_COUNT=0
main.js=19652

node tools/verify-batch-plan.mjs        → PASS V1–V7
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B12   → 已实现 153 / 待依赖 3 / 未实现 6；PASS BATCH-TABLE B12
node tools/verify-readers.mjs           → PASS ZERO-READER keys=1816
```

## 判据对照

- **最高要求 1（功能完整）**：F-02 不成立——946 的 `absent` 在生产无路径，DEBT-11 未落地；其余 7 条有可运行证据。
- **最高要求 2（模块化）**：新文件无 `extends`、无新增 `@state-holder`；依赖方向 wiring→domain；`main.js` 19652 B、`CODE_COUNT=0`。结构面无新增阻断。
- **最高要求 3（禁止补丁套补丁）**：`clientFor(source)` 单一契约，无对象兼容层；832 事务复用未改。
- **最高要求 4（禁止给不存在的东西加判定）**：F-02 的 `absent` 生产不可达，属不可达分支；`lookup_failed` 为无消费方的未登记 outcome（W-11）。
- **最高要求 5（修改空间）**：组合根只剩一次装配；control 样本选择与口供给耦合在同一装配处（W-10），修 F-02 时需一并收口。

M3_R2_FIRST_END: closed=7/8 fail=1 warn=5
