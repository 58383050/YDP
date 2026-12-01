# 一审：B12 M3

范围：seq 946（R-07 画师存在性 / 作品号反查）＋ 832（启动自动改名复用），全量首轮。
候选：`artifacts/B12/m3-artist-autorename.md`（末行 `seq=2/2 gate=PASS`）。
本报告不引用任何历史审核结论，只对本轮工作区代码与用例取证。

**结论：FAIL / 8。** 七组定向用例、B12 101/0、扩展 106/0 均可复现，但绿态与生产接线脱节：
启动改名在生产注入下零改名（F-01），画师存在性模块全仓无生产调用方（F-02），
P 的「查无」分支在真实传输契约下不可达（F-03）。用例之所以全绿，是因为它们伪造了
生产不成立的传输/注入契约（F-03、W-03、W-06），不能作为功能存在的证据。

## 阻断

### F-01 生产注入契约错配：启动自动改名一个画师也不会改

- `src/server/main.js:113` 定义 `function platformClient(source) {…}`（按 source 取客户端的**函数**）；
  `src/server/main.js:410` 以 `clients: platformClient` 注入 `startArtistRenameAtStartup`。
- 消费方却按**对象下标**取客户端：
  `src/server/identity/work-artist.js:18` `const client = clients?.[source];`、
  `src/server/identity/artist-rename-service.js:18` `const client = clients.P;`。
  函数对象上没有 `P`/`Y`/`D` 属性 → 恒 `undefined` → `work-artist.js:19` 直接返回
  `{ok:false,reason:'temporary'}` → `src/server/wiring/artist-rename.js:40` 整画师跳过。
- 复现（生产同款函数注入，客户端本身可用）：

```js
// node $env:TEMP/b12-m3-repro.mjs
import { startArtistRenameAtStartup } from 'file:///D:/program%20files/tools/codeg-YDP/src/server/wiring/artist-rename-startup.js';
const identityRepo = { nameSourceOrder: () => ['Y','D','P'], currentName: () => '旧名', setSourceName: () => {} };
const library = { repo: { listFolders: () => [{ artist_id: 1, rel_path: '旧名' }], listFiles: () => [{ rel_path: '144510338 p0 旧名.jpg' }] }, renamer: { renameArtistFolderOnce: () => ({ ok: true, renamed: true }) } };
const pool = { acquire: () => ({ wait: Promise.resolve({ release() {} }) }) };
const platformClient = () => ({ fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '18026', artistName: '新名' } }) });
const job = startArtistRenameAtStartup({ identityRepo, library, clients: platformClient, pool, publish: () => {}, schedule: () => {} });
console.log(JSON.stringify(await job.run()));
```

```text
{"renamed":0,"skipped":[{"artistId":1,"from":"旧名","reason":"temporary"}]}
```

同一 fixture 仅把 `clients` 换成 map（`{P:{fetchIllust…}}`）即 `{"renamed":1,"skipped":[]}`（见 F-06 输出），
证明失败点只在注入形态，不在业务逻辑。
- 违反 §三 1—5（改名根本没有发生）、§四.1（注入契约不符）、最高要求 1（无可运行证据证明功能存在）。

### F-02 R-07 画师存在性无生产调用方

- `rg -n "artist-existence" src tests` 只命中两个测试：
  `tests/unit/b12/946-artist-existence.test.mjs:8`、`tests/unit/b12/946-name-source-precedence.test.mjs:4`。
  `src/` 内零 import。
- `checkPixivArtist`、`checkNamedArtist`、`confirmArtistAbsence`、`createArtistExistenceProbe`
  （`src/server/identity/artist-existence.js:19,40,60,78`）没有任何生产调用链。
- 派单 §一.7 要求「给出实际调用链 `文件:行`」；报告 §1.2 只列函数定义行，未给调用方，因为不存在。
- 后果：DEBT-11「画师不存在识别不出来」在运行中的服务里仍是原状——没有路径会执行这段判定。
- 违反 §一.7、R-07 落地口径、最高要求 1。

### F-03 P「查无」分支按错误传输契约实现，生产不可达

- `src/server/platform/http-get.js:103-111`：只要正文读完，404 也返回 `ok:true`（`status:404, errorKind:null`）。
  实测报告同口径（`artifacts/B12/seq-946-live-probe-2026-11-30/report.md`：
  「`ok:true` 在这里表示成功读完 HTTP 响应，404 也可得到该值」）。
- `src/server/identity/artist-existence.js:21-26` 把 absent 判据嵌在
  `if (missingRequest(res) || challenge(res))` 内；`missingRequest`（:11-13）只在
  `ok:false` 或 `errorKind!=null` 时为真。生产 404 是 `ok:true`，进不了该分支，
  落到 :33 `body.error===true → uncertain('generic_404')`。
- 反向也不成立：唯一能进 absent 的情形是「读正文失败且状态 404」，此时 body 为空，
  `String(res.body).includes(PIXIV_MISSING_BODY)` 恒 false。
- 即：真正被删的 P 画师永远判不出 `absent`；该分支在生产中不可达。
- 用例为何绿：`tests/unit/b12/946-artist-existence.test.mjs:22,26-32` 伪造
  `{ok:false,status:404,body:…专属正文}`，与 `httpGet` 的真实返回契约相反。
- 违反 §一.2（absent 只认该端点 404＋专属正文）与最高要求 4（不可达分支）。

### F-04 多口一致判定反了：某口 present 仍判 absent

- `src/server/identity/artist-existence.js:63-68`：任一口 `present` 也通过检查
  （只拦「非 absent 非 present」）；循环结束后 :73 无条件 `return {verdict:'absent'}`。
- 复现：

```text
node -e "import('./src/server/identity/artist-existence.js').then(async m=>{const r=await m.confirmArtistAbsence({probe:async(p)=>p===7912?{verdict:'absent'}:{verdict:'present'},control:async()=>({verdict:'present'}),ports:[7912,7913]}); console.log(JSON.stringify(r));})"
{"verdict":"absent","reason":"confirmed","ports":[7912,7913]}
```

- 违反 §一.6「原口＋最多 4 个备用口结论一致才判 absent；任一口非结论即中止」——
  `present` 是相反结论，必须中止或判 present。现实现会把活画师判死，正是 R-07 要防的事故。

### F-05 同模块两个导出不可组合，组合即产出假 absent

- `confirmArtistAbsence({probe})` 以**端口号**调用 `probe(port)`（:64）；
  `createArtistExistenceProbe().probe` 解构 `{platform,uid,name,egress}`（:92）→
  `platform` 为 `undefined` → `checkNamedArtist` 走 D 端点且名字为 `undefined`。
- 复现：

```text
node -e "import('./src/server/identity/artist-existence.js').then(async m=>{const urls=[];const p=m.createArtistExistenceProbe({originOf:()=> 'https://example.test',httpGet:async(u)=>{urls.push(u);return {ok:true,status:200,body:'[]',headers:{}};}});const r=await m.confirmArtistAbsence({probe:p.probe,control:async()=>({verdict:'present'}),ports:[7912,7913]});console.log('urls=',JSON.stringify(urls));console.log('verdict=',JSON.stringify(r));})"
urls= ["https://example.test/artists.json?search[name]=undefined","https://example.test/artists.json?search[name]=undefined"]
verdict= {"verdict":"absent","reason":"confirmed","ports":[7912,7913]}
```

- 违反 §一「任一入口被当作缺失证据即 FAIL」：`200 []` 来自一个错误 URL，却被当成画师不存在的证据。

### F-06 端口池取槽不生效：反查走直连

- `src/server/wiring/artist-rename-startup.js:22-24` 取到 `slot` 后调用
  `lookup.resolveNames({artistId,source,workId})`，未传 `slot.port`；
  `src/server/identity/artist-rename-service.js:11-12` 的 `resolveNames` 也不接收 egress；
  `src/server/identity/work-artist.js:22,38,58` 的 `egress` 因此恒空。
- 复现（pool 授予 7912，记录 `fetchIllust` 第二参）：

```text
summary= {"renamed":1,"skipped":[]}
fetchIllust 2nd arg= [{}]
```

- 后果：P 反查按 `httpGet` 缺省 `{kind:'direct'}` 出网，绕过 R09-PORT-01 端口池；
  注释「名字反查经端口池现有配额执行」（`artist-rename-startup.js:2`）与代码不符。
- 违反 §三（端口池）与最高要求 3（声明与实现两套）。

### F-07 改名成功后画师列表仍显示旧名

- `src/server/artist-panel/query.js:57` 的 `name` 取 `repo.currentName(artist.id)`；
  启动改名只 `identityRepo.setSourceName`（`src/server/wiring/artist-rename.js:54`），
  从不 `setCurrentName`。
- 集成用例把这一状态写成断言：`tests/integration/b12/946-startup-autorename.test.mjs:79`
  `assert.equal(ctx.identityRepo.currentName(artistId), '旧名');`（同用例 :78 已断言目录变成 `新名`）。
- 后果：广播 `panel-changed` → 前端重取 `GET /artist-panel`
  （`src/web/shell/stream-wiring.js:21`）→ 返回的仍是旧名。R-08
  「改名了可是要在瀑布流画师列表那里实时显示的」未达成；下一次启动还会因
  `current !== chosen` 反复尝试改名同一画师。
- 违反 §三.5 与 R-08。

### F-08 `source_not_found` 无生产方，判据为死分支

- 全仓只有消费点 `src/server/identity/work-artist.js:6`；
  `rg -n "source_not_found" src tests` 无任何产生点。
- `src/server/platform/failure.js:32` 仍对未知 outcome 抛错，`source_not_found` 未登记 →
  即便有适配器产出也会抛 `unknown_outcome:source_not_found`。
- 且 `work-artist.js:24-27` 两个分支返回同一对象（`outcome` 已非空，`?? 'lookup_failed'` 不生效），
  整段 `isPermanentLookupFailure` 无行为差异。
- 违反 §四.3「无不可达分支」与最高要求 4「禁止给不存在的东西加判定」。

## 观察

### W-01 标准名求解存在第二份成形逻辑，且仅测试调用

- `src/server/identity/artist-existence.js:101-113` 的 `chooseStandardName` 与
  `src/server/wiring/artist-rename.js:77-86` 的 `resolvedStandardName` 各自把
  `[{source,name}]` 摊成 `resolveStandardName` 的入参快照——同一成形事实两处表示。
- `chooseStandardName` 只被 `tests/unit/b12/946-name-source-precedence.test.mjs` 调用，
  生产零调用方；它又住在「存在性」模块里，越出单一职责。
- 报告 §5.4 称「已移除无调用方的 `resolveStandardName` 注入桩」，与本处留下的无调用方导出不一致。
- `verify-readers.mjs` 只查返回值对象键、不查函数符号，故抓不到这类无调用方导出，
  `PASS ZERO-READER` 不能作为「无无调用方公开面」的证据。

### W-02 `cf-mitigated: challenge` 永不采集

- `src/server/identity/artist-existence.js:16` 依赖 `res.headers['cf-mitigated']`；
  但 `src/server/platform/http-get.js:206-217` 的 `collectHeaders` 只采集
  `x-account-uid/x-page-kind/x-homepage/x-requires-login/retry-after/content-type`，
  从不产出 `cf-mitigated`。该条件恒 false，§一.4 实际只覆盖 403/429。

### W-03 广播载荷丢失

- `src/server/wiring/artist-rename.js:55` 调 `publish?.(panelChanged, {kind:'artist-rename',…})`；
  生产注入的是 `src/server/main.js:83` 的 `publishPanel = (detail) => stream.publish(PANEL_CHANGED, detail)`，
  只收一个参数 → 实际发布 `stream.publish('panel-changed', 'panel-changed')`，改名事实被丢弃。
- 前端仍会 refresh（只认事件名），故 R-08 的「重取」不因此断；但载荷契约与用例
  （`946-startup-autorename.test.mjs:80` 断言两参）不一致，用例无法发现该错配。

### W-04 反查失败一律标 `temporary`，丢失 R-06 三态

- `src/server/identity/work-artist.js:24-27` 对 `http_404` 与网络失败都返回
  `reason:'temporary'`，`outcome` 虽保留但调用方（`artist-rename.js:40`）只读 `reason`。
  作品确认不存在与线路故障在日志/账面上不可区分。

### W-05 探测适配器丢弃 egress，`clients` 为死参

- `src/server/identity/artist-existence.js:78-96`：`createArtistExistenceProbe({clients,…})`
  的 `clients` 未使用；`getJson(platform,path)` 不接收 egress，`httpGet` 只传
  `{timeoutMs:10000}`；`probe` 把 `egress` 拼进**返回对象**而非请求。
  即使接线，所有「口」问的都是同一直连出口，多口一致无从成立。

### W-06 用例把「不传出口」写进断言

- `tests/unit/b12/946-work-artist-reverse.test.mjs:32,61` 断言
  `calls[0].options.egress === undefined`，等于把 F-06 的直连缺陷固化成期望。

### W-07 单个代表作品失败即整画师跳过

- `src/server/wiring/artist-rename.js:34-41`：3 个代表作品中任一 `resolveNames` 失败即
  `return` 整画师跳过；R-08 的「汇总名字」本可在其余样本成功时继续。会降低改名命中率，
  但不产生错误改名。

### W-08 未知来源被猜成 P

- `src/server/wiring/artist-rename.js:18-22` 的 `workArtistSource` 把非 `Y`/`D` 的
  `identity.source`（如 `K`）一律映射为 `P`，属猜来源；当前 `identityOf` 只产
  `Y/P/D`，暂无触发路径。

### W-09 946 账面仍为 `未实现`，gap 文本与 R-06 相反（主控账目项，非本单可改）

- `artifacts/B12/fill.json` 的 `946` 行（PF-118）`status:"未实现"`、`owed:"B12-DEBT-10"`；
  `gap` 仍写「确认缺失还要有历史成功抓取记录才置 `unavailable_confirmed`」，
  与 R-06 第 5 步「不再要求历史成功抓取记录」相反。
- 因此报告末行 `seq=2/2 gate=PASS` 只能读作「本单两 seq 的施工与自测完成」，
  不能读作 946 的 G 行已实现；DEBT-10 的状态机（`source_confirmed_deleted` 生产方、
  `confirmSourceDeletion` 调用方）仍未交付。

## 复跑记录（实际输出）

```text
node --test --test-reporter=tap "tests/unit/b12/946-work-artist-reverse.test.mjs"
# tests 4 / # pass 4 / # fail 0

node --test --test-reporter=tap "tests/unit/b12/946-artist-existence.test.mjs"
# tests 5 / # pass 5 / # fail 0

node --test --test-reporter=tap "tests/unit/b12/946-name-source-precedence.test.mjs"
# tests 2 / # pass 2 / # fail 0

node --test --test-reporter=tap "tests/integration/b12/946-startup-autorename.test.mjs"
# tests 3 / # pass 3 / # fail 0

node --test --test-reporter=tap "tests/integration/b12/946-profile-homepage.test.mjs"
# tests 1 / # pass 1 / # fail 0

node --test --test-reporter=tap "tests/integration/platform/danbooru-fetch-post.test.mjs"
# tests 1 / # pass 1 / # fail 0

node --test --test-reporter=tap "tests/unit/server/config.test.js"
# tests 4 / # pass 4 / # fail 0
```

报告 §4 两项可复现：

```text
node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*"
1..101 / # pass 101 / # fail 0

node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" "tests/integration/platform/danbooru-fetch-post.test.mjs" "tests/unit/server/config.test.js"
1..106 / # pass 106 / # fail 0
```

结构门：

```text
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
→ 仅 src/server/pinyin-table.json、src/server/tag-cn.json（数据文件，不在钩子扩展名内）；代码文件 COUNT=0

node tools/verify-batch-plan.mjs   → PASS V1–V7
node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B12 → 统计：已实现 153 / 待依赖 3 / 未实现 6；PASS BATCH-TABLE B12
node tools/verify-readers.mjs      → PASS ZERO-READER keys=1848
```

新增五个源文件无 `extends`、无 `@state-holder`（`rg` 无命中），单文件均 < 20 KB。

## 判据对照

- §一.1（网络错误优先）：`ok:false` 路径确为 uncertain，但 absent 被错误嵌在该分支内（F-03）。
- §一.2（P 判据唯一）：通用 404 不判缺失成立；专属 404 在生产不可达（F-03）。
- §一.3（Y/D 精确匹配）：成立，`checkNamedArtist` + 用例覆盖 `$am→$ami`。
- §一.4（403/challenge/429）：403/429 成立；`cf-mitigated` 永不采集（W-02）。
- §一.5（站点降级对照）：`confirmArtistAbsence` 有对照查询，但无生产调用方（F-02）。
- §一.6（多口一致）：不成立（F-04），且两导出不可组合（F-05）。
- §一.7（生产接线）：不成立（F-02）；`/users/<uid>` 解析与 baseUrl 注入本身成立。
- §二.1—4（作品号反查）：端点与去重成立；生产因注入错配而永不成功（F-01）。
- §三.1（非阻塞）：成立（`main.js:400-413`，`setTimeout 0`）。
- §三.2（标准名复用）：权威函数复用成立；存在第二份成形逻辑（W-01）。
- §三.3—4（三处事务/逐画师隔离）：832 复用成立，集成用例覆盖三处与占用跳过。
- §三.5（广播与实时显示）：广播事件成立，但列表仍显示旧名（F-07），载荷错（W-03）。
- §四.1（无 extends/注入）：无 extends；注入契约错配（F-01）。
- §四.2（状态纪律）：成立。
- §四.3（无不可达分支）：不成立（F-03、F-08）。
- §四.4（≤20 KB）：成立。
- §四.5（无重复实现）：改名事务复用成立；标准名成形两处（W-01）。

M3_FIRST_END: fail=8 warn=9
