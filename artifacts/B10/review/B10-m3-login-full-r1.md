FULL_REVIEW: FAIL

# B10 M3 共用登录与退出链全量审核 r1

候选指纹（派单）`FILE=1203 BYTES=85606 SHA=bbd0b3c4299b4c98873dea721f294bc8f47b56c31da86e17f3fea162d1b9f679`。

审核范围为 S12 seq 1105 和 B02 seq 90／812 连带的共用登录、刷新失效、通知与退出装配。设置页与偏好包全量审核属后续 M3 候选。

## 1. 候选身份、声明与规则来源

独立执行 `node D:/tmp/b05-fp.cjs`，得到 `FILE=1203 BYTES=85606` 与 `SHA=bbd0b3c4299b4c98873dea721f294bc8f47b56c31da86e17f3fea162d1b9f679`，与派单一致。该工具对 `src/` 与 `tests/` 排序生成 manifest，BYTES 为 manifest 文本大小。Node `v24.21.0`。

已对照三份授权声明：`artifacts/B10/m3/shared-login-change-declaration.md`（退出关窗）、`artifacts/B10/m3/shared-routes-change-declaration.md`（1105 退出与 84 设置两处装配）、`artifacts/B02/refresh-account-uid/shared-login-change-declaration.md`（失效 UID）。已读两份施工报告 `artifacts/B10/m3/login-shutdown/report.md`、`artifacts/B02/refresh-account-uid/report.md`，并以 `artifacts/B02/refresh-account-uid/login-remediation.md` 交叉核对。B02 初报的 PARTIAL 描述中间状态，当前差异已在 `refresh.js:102 → accounts/login.js:318–321` 接通；`http/routes.js:167` 的 seq 84 接线在同一指纹内，其设置行为留待后续候选。

原件以 `02_现行规则原件_已修正` 为准：`S_CURRENT.json` S12（明确入口、确认、安全停前后端及自建进程、退出不自启）及相邻 S12-A；`G_CURRENT_EFFECTIVE_CLEAN.json:585–588` G-CAND-96（缓存先行、授权上下文隔离、启动轮逐画师核验/同轮去重、合法失败待办，不用缓存充当成功，继续按既有门控与恢复）；`GM_F14.json` GM-134（确认登录过期时明显提醒重登）。对照 `ledger/BATCH_PLAN.csv:91,813,1106`。

## 2. 独立隔离验证

补充复跑：

```powershell
node --test --test-concurrency=1 tests/integration/platform/sessions.test.js tests/integration/platform/port-qualification.test.js tests/integration/backup/782-exit-drain.test.js tests/unit/import/793-exit.test.js tests/unit/import/1071-running-exit.test.js
```

实际 **14 pass / 0 fail / 0 skip，exit 0**。P 登录取凭据并验证稳定 UID、D 登录与存储凭据复用、会话过期/恢复、同平台在途去重、缺密钥、导入停止及日备排空超时回归均通过。端口组输出诊断 7911–7918 已被占用，相关用例只跑了无资格退化断言，未证明正向真实出口探测。两轮合计 **54 pass / 0 fail**。

另用 `node -`、`node:module.registerHooks` 的内存加载变更及 `node:test.run({files, isolation:'none', testNamePatterns:[...]})` 对同一候选做独立反证，逐次只变一处、仓库源码未写：

| 临时变更 | 实际结果 |
| --- | --- |
| 删除 await verify 后的 exiting 返回（`login.js:162`） | 迟到校验用例 1 fail，凭据条数 `1 !== 0`（测试 :151） |
| 删除 startLogin 的 503 拒绝（`login.js:116`） | 拒绝新登录用例 1 fail，`Missing expected exception`（测试 :163） |
| 停用取消时暂置 `flow.launch=undefined` 再调用 failFlow（`login.js:338`） | 启动中取消后退出用例 1 fail，过早结束 `true !== false`（测试 :176） |
| 退出时启动登录 shutdown 但只 await 导入（`http/routes.js:181`） | 组合根行为用例 1 fail，关窗未完成即读到 `{ok:true}`（测试 :244） |
| 只从 `markSessionInvalid` 的发布对象去掉 `accountUid`（`login.js:320`） | 812 两项红、90 一项绿，`1 pass / 2 fail`（812 测试 :28、:62） |

上表是本轮做的反证，原有施工时间点的红态仍按下文日志认定。

首轮 PowerShell 实跑（仓库根）：

```powershell
node --test --test-concurrency=1 tests/unit/web/1105-exit-confirm.test.mjs tests/integration/lifecycle/1105-exit.test.mjs tests/integration/platform/812-startup-refresh-lapse-account.test.mjs tests/integration/platform/refresh.test.js tests/integration/platform/refresh-verify.test.js tests/integration/platform/accounts.test.js tests/integration/platform/504-account-login-state.test.mjs tests/integration/notifications/1054-login-restart.test.js tests/integration/server/lifecycle.test.js tests/unit/web/exit-flow.test.js tests/integration/misc-search/526-create-routes-wiring.test.js
```

实际 **40 pass / 0 fail / 0 skip，exit 0**。1105 两文件合计 8 条，含真实后端子进程退出。812 回归文件 3 条，refresh 两文件共 10 条。其余覆盖停用、账号列表/A02、路由和退出失败/排空。具体范围以下逐义务区分。

红态边界：`artifacts/B10/m3/red-node-main.txt` 有基线实跑，1105 红 3 条（两条缺 `shutdown`、一条为已替换的接线文本断言），真实后端退出和前端确认当时已绿。施工报告 §2 所列 3 条新增行为用例和 1 条替换接线用例未在施工前实跑。B02 `main-verification.txt` 与增补报告记录当时 1 pass / 2 fail；施工席自身仍因 `uv_spawn` 未执行。本轮实跑针对当前候选，和原始施工时序证据分别记载。

`Get-ChildItem src,tests -Recurse -File` 按钩子十种代码后缀过滤、`Length -gt 20000` 后 `Count=0`。

## 3. S12 seq 1105 义务判定

| 义务 | 审核判定 | 证据 |
| --- | --- | --- |
| 明确「退出 Grill-me」入口，取消无请求，确认才开始退出 | PASS | `TopBar.vue:183,216–220` 调用退出流程。`1105-exit-confirm.test.mjs` 在 fetch/EventSource 替身下跑真实 `exit-flow.js:18–51`；既有前端回归验证失败后重开 SSE 与防重入。 |
| 安全退出的正常时序 | PASS（正常路径） | `lifecycle/routes.js:30–54` 先关 SSE、排空 /api、等 `http/routes.js:178–181` 日备 stop／导入 shutdown／登录 shutdown、停监听、写成功、finish 后退出。1105 行为用例经过真实 createRoutes 和 /api/exit handler，以替身控制导入和浏览器各自的结束时间；既有生命周期用例跑真实 HTTP 的排空、503 与防重入。 |
| 真实后端装配及退出后不自启 | PASS（隔离主进程范围） | `main.js:130–150,341–389` 同一登录实例提供平台操作与退出。`1105-exit.test.mjs:23–57` 用临时库、回环端口和占位密钥运行真实 main.js，SSE EOF、HTTP 200、子进程退出 0 且端口不重新可用。源码检索另见 `waterfall/reveal.js:23` 的独立系统资源管理器定位操作。 |
| 正常关窗、启动中退出、已经开始在线校验时退出 | PASS（替身覆盖的正常路径） | `accounts/login.js:140–175,219–235,343–346` 等待启动完成后关闭并停轮询，关闭时拒绝新启动，迟到验证结果不落凭据、不激活。1105 相应测试实跑通过；在线校验使用本机假站点。 |
| 既有取消与停用 | 常规 PASS，另见在途回调边界 | 1097 HTTP 原有二次确认、仅停用目标账号和不触远端回归通过。启动中取消经 `platform/routes.js:54` → `cancelFlow` → `failFlow` 共用关闭完成事实，1105 的「先取消后退出」通过。 |
| 关窗异常后的安全退出 | FAIL F01 | 真实 HTTP 探针实测首次退出 500、再次退出 409、再登录 503，关闭尝试只有一次。诊断见 §5。 |

## 4. B02 seq 90／812 义务判定

| Seq | 本轮判定 | 原则与独立取证 |
| --- | --- | --- |
| **90 / G-CAND-96** | **PASS（本轮联动回归）** | `main.js:389–407` 在服务启动链发轮，`refresh.js:44–52,148–160` 目标来自管理中的 P 画师，先报告缓存可用，6 小时 TTL 不跳实时核验。 `:64–72` 请求使用授权账号及该账号的 Cookie，交既有后台 Ajax 池，画师 UID 只用作请求目标。 `:78–98` 成功后写差分，经既有记录获取与准入；`:101–131` 登录失效、429、线路错误按原分流，既有轮内去重与恢复载体保持。刷新回归实测缓存先行、轮内去重、准入入口、三种失败和无手动/定时路由；新增用例实测画师 555、888 各在线一次、均 pending、文件内未完成明细分别保留画师 UID。本轮未重新验收已分账的展示、池和恢复等跨批功能。 |
| **812 / GM-134** | **PASS（失效事实及通知联动）** | `refresh.js:102` 传授权账号而非核验目标，`accounts/login.js:318–321` 发布该 UID；`main.js:63,134,322–324` 接回现行日志。 `wiring/login-facts.js:29–61` 内，同平台另一账号恢复不会清除此账号的失效，停用账号不再贡献 A02；`wiring/notification-domain.js:27–39` 与 `platform/routes.js:14–20` 分别供通知及账号列表消费。812 专项实测事件 UID=777（目标 555/888），p2 重登事实落盘后 777 仍有失效、p2 无失效、A02 提供方仍产出 P。504 实测登录状态与真实运行后端读同一日志，1054 实测经通知 HTTP 组装生成“重要”A02 卡并随停用/重登解除。没有 UID 时 JSONL 序列化省略该字段，504、1054 无参调用回归通过。 |
 
补充边界：`verifyStored` 在当前 `src/` 内无生产调用方，既有测试覆盖它的失效及恢复事件。生产的重登路径以 `main.js:138–139` 落 `login_bound`，可解除对应账号 UID 的失效。 `markSessionInvalid` 仍以平台清内存会话，该既有行为与本次事件 UID 修正的作用域不同，详见 §5。 `artifacts/B02/fill.json` seq 90 的原调用引文和行号已过时，证据应指 `refresh.js:101–104` 及 §2 实跑；本轮判的是代码联动，不改既有账状态。

## 5. 最高要求 2–5 与发现项

### F01 · FAIL · 退出清理拒绝后服务卡在半退出状态（本轮新增触发源）

`accounts/login.js:219–224,343–346` 把关窗拒绝记入每个 flow 的 `closing`，并在退出时等所有流程，包括已经结束的历史流程。 `http/routes.js:178–181` 将拒绝交给 `lifecycle/routes.js:34,50–54`。该处理器已关 SSE、已置退出锁，只有排空超时路径会解除锁。关窗拒绝到 `http.js:124` 变成 500，后端仍监听，第二次退出被锁拦成 409，新登录被登录域拦成 503。同一个可恢复错误也没有再次调用关窗的机会。

复现见 §6 探针 A。登录启动 HTTP 200；受控关窗替身仅第一次拒绝，实测 `500 {"error":"local_close_failed_once"} → 409 {"ok":false,"error":"exit_in_progress"} → 503 {"error":"app_exiting"}`，流程已经 failed/app_exit，`closeCalls=1`。这是单个窗口的一次关窗错误。一次拒绝还可由已停用或已完成的旧流程留到日后退出。

最小影响范围为已有登录关窗完成状态及已有退出编排的清理失败语义（`accounts/login.js`、`lifecycle/routes.js`，通过现有 `http/routes.js` 接线）。验收应包含关窗失败时如实反馈、重试可达，以及重试成功后才停监听并报完成。已有导入拒绝走同一 HTTP 错误分支，修复应在同一个清理失败出口收口。

### F02 · FAIL · 浏览器已起、页面初始化失败时退出假报清理完成

`accounts/browser.js:20–39` 在 `puppeteer.launch` 完成后才取页面并导航，返回 `close` 的时点在导航之后。页面读取、新建页面或导航拒绝，调用方只拿到启动 Promise 拒绝。`accounts/login.js:176–177,219–224` 把拒绝当作没有句柄，清理按已完成处理。普通站点连接重置即可进入这个分支。

复现见 §6 探针 B。只替换 Puppeteer 的 launch 返回值，保留生产 launcher、登录服务、组合根、HTTP 与退出处理。浏览器模拟先启动，`page.goto()` 抛出 `net::ERR_CONNECTION_RESET`，实测 `browser_launch_failed` 后退出 `200 {"ok":true}` 并到达 finish，`launches=1, closes=0, stillOwned=true`。finish 的 `process.exit` 在探针中记录后返回，以观测应用层在响应和 finish 时仍未关窗。此证据支持「应用没有完成显式关窗就已报成功」，真实 Chromium 是否在随后被 Puppeteer 的进程退出钩子终止超出探针范围。

最小影响范围为现有 launcher 的浏览器所有权（`accounts/browser.js:20–39`）及其对登录域的启动/关闭契约。启动器取得浏览器后的初始化异常应仍可清理或交还可关闭资源，单独补覆盖导航失败的回归。与 F01 独立，F02 即使没有任何关窗拒绝也能复现。

### 其余最高要求

| 判据 | 审核结果 |
| --- | --- |
| 2 · 接口与组合 | 本轮通过。HTTP 装配经 `platformLogin.shutdown()`，查新经 `markSessionInvalid(platform, accountUid)`，消费者读公开快照或事件字段。扫描实际 diff 未见新深引用、读写 flow 私有字段、反向依赖或 `extends`。 |
| 2 · 单一职责 | 本轮通过。移去 P/D 登录凭据与受控授权会话问题，`createAccountLogin` 的发起/查询/取消/退出资源回收、凭据提供、会话核验/失效都会失去消费语义。调用方分别是平台路由、查新/授权/历史取数、端口资格核验和退出组合根；`browser.js` 独立持有生产启动器，`sessions.js` 保存当前会话，事实读模型在 wiring。移去启动查新问题则 refresh 的轮启动和在途缓存键一起失效。移去正常 HTTP 组合装配则 `createRoutes` 及其退出钩子一起失效，模块本身不管理浏览器。 |
| 2 · 状态与体积 | 本轮通过。快照登记 `accounts/login.js:95 login-flows`；flows、同平台在途索引、退出开关和 flow 的启动/关闭/轮询字段都在工厂闭包读写。外部只能读快照或调用方法。代码超限为 0，`login.js` 16,154 B、HTTP routes 10,574 B、refresh 9,315 B、1105 集成 8,752 B、812 集成 3,048 B。 |
| 3 · 单一权威 | 本轮未发现新增覆写或旁路。查新经既有登录入口单点发布，通知和名单共享失效投影，关窗尝试集中在 `closeBrowser`。F01/F02 是现有所有权和状态收尾问题，可在原职责内处理。 |
| 4 · 新调用面及可达性 | `shutdown` 有生产调用方。退出等待时服务仍接 HTTP，503 分支可达；await 后保护可由现有迟到验证测试独立反证；启动中的取消和缺凭据/启动失败状态均可达。未发现本轮新增死面。存量 `verifyStored` 当前仅测试调用，原来的两条失效发布分支也未统一转用 `markSessionInvalid`，均未由本轮增设。 |
| 5 · 修改空间 | 授权 UID 沿既有请求上下文到事件，画师 UID 与授权 UID 代表不同事物。正常关窗有单一入口；F01 所示失败状态需在现有关闭完成事实与退出编排边界内处理。 |

观察项（与阻断分开）：

- **O01 存量停用竞争。** 本轮独立对候选与当前仓 HEAD 做同一隔离探针。D 登录请求等回环 `/profile.json` 响应时，经真实停用 handler 确认停用同一账号；先看到 `failed/account_disabled`，放行响应后两版本均变成 `success`、`listAccounts()=['d1']`、关窗一次。`platform/routes.js:54–56 → accounts/login.js:161–164,181–198`。这是存量在途停用义务风险，与本轮退出期间阻拦迟到结果的路径有清晰区分。
- **O02 存量会话作用域。** `markSessionInvalid` 仍调用 `invalidateSession(platform)`，当前内存会话有可能是同平台另一账号；本轮的 UID 修复约束了日志及提示的归属，保留了既有的内存失效行为。`authorization.js:9–20` 与 `sessions.js:43–47` 是实际路径。设置面与整个账号会话模型留在各自归属。
- **O03 归属索引。** `node tools/export-contract.mjs --seqs 90,812,1105 --out <系统临时路径>` 输出 `modules=430 … missing=1 state=17`、`missing seq: 90`。90 有实跑用例名，因用例放在 812 前缀文件内，仅 filename 归属缺失。本专项派单的 BATCH/SEQ 为 B10/1105，1105 和 812 均有文件索引；主控在登记 90 的测试资产时应保留其文件归属，同时更新过时的证据引文。
- **O04 存量状态登记。** `sessions.js:8–10` 的三项模块级可变状态已列于 `ledger/legacy-audit.md:128`，当前文件没有 `@state-holder`，快照也未列它。登录模块本轮新增的 `login-flows` 登记独立成立。此处沿用原有会话存储接口，既有登记缺口应回存量归属处理。

## 6. 证据边界与结论

- **1105 / S12：FAIL，F01 与 F02。** 正常的确认、清理、真实后端退出和退出不自启已通过。关窗失败卡死及启动后导航失败时报成功均已隔离复现。
- **B02 90：PASS（本次变更联动）。** 同轮逐画师核验及未完成记录保持。文件名前缀索引与证据引文见 O03。
- **B02 812：PASS（本次事件和通知联动）。** 证据涵盖事件、日志、通知提供方、真实后端账号列表及通知 HTTP。此次未在浏览器验证已打开侧栏在事件当下刷新。`main.js:322–324` 发布走日志，测试证明重新读取可见 A02。
- 真实后端进程用例没有开启登录窗口。行为用例与下方探针使用可注入的浏览器对象。审核席另用实际 `puppeteerLauncher` 指向回环假站点及独立临时 profile，Chromium/CDP 未进入可取证阶段，直接调用实测 `TimeoutError: Timed out after waiting 30000ms`。实际 Chrome 收尾与 Puppeteer 进程退出钩子后果均未验证。没有使用生产实例或真实凭据。
- 前后两次 `node D:/tmp/b05-fp.cjs` 一致，`FILE=1203 BYTES=85606 SHA=bbd0b3c4299b4c98873dea721f294bc8f47b56c31da86e17f3fea162d1b9f679`。本轮证据范围为隔离选测与反证。仓库交付只写本报告，未构建、未提交。

### 可复跑探针 A/B（在仓库根 PowerShell 执行）

临时库及目录隔离，HTTP 只使用回环，探针 B 记录并拦截进程退出。探针退出码 0 表示成功复现。输出前缀分别为 `CLOSE_FAIL_THEN_RETRY` 和 `NAV_FAIL_BEFORE_HANDLE`。

```powershell
@'
import {registerHooks} from 'node:module';
const puppeteerStub = 'data:text/javascript,'+encodeURIComponent('export async function launch(){return globalThis.__reviewBrowser;}');
registerHooks({resolve(specifier,ctx,next){
  if(specifier==='puppeteer-core' && ctx.parentURL?.endsWith('/accounts/browser.js')) return {url:puppeteerStub,shortCircuit:true};
  return next(specifier,ctx);
}});

import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { openDatabase, migrate } from './src/server/db.js';
import { createAccountRepository } from './src/server/platform/accounts/repository.js';
import { createAccountLogin } from './src/server/platform/accounts/login.js';
import { createHandler } from './src/server/http.js';
import { createRoutes } from './src/server/http/routes.js';

const unused = new Proxy(() => {}, {get: () => unused, apply: () => unused});
const keys = 'repo library health societies logJournal logQuery logDiagnostics crawlQueue portObserver crawlRepo crawlVersions clock review ai platformClient dpyComputation dpyRepository waterfallDomain similarityDrive miscSearch download'.split(' ');
async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port;
}
async function fixture(t, options = {}) {
  const fake = http.createServer(options.target ?? ((req,res) => res.end('local only')));
  const source = await listen(fake);
  const db = openDatabase(':memory:');
  migrate(db);
  db.prepare('UPDATE source_adapter SET target_domain=? WHERE source IN (?, ?)').run(source,'P','D');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-review-1105-'));
  const platformRepo = createAccountRepository(db);
  const platformLogin = createAccountLogin({db, repo:platformRepo, publish:()=>{}, credentialKey:'test-only-key', dataDir:dir, pollMs:options.pollMs ?? 1000, ...(options.launcher ? {browserLauncher:options.launcher}: {})});
  let handle, app;
  const routes = createRoutes({
    ...Object.fromEntries(keys.map(key=>[key,unused])),
    db, platformRepo, platformLogin,
    stream:{close(){}, publish(){}},
    backupDomain:{routes:[], daily:{stop(){}}},
    importDomain:{routes:[],registerWorker(){},shutdown(){}}
  }, {getServer:()=>app,getInflight:()=>handle.inflight()});
  handle = createHandler({routes,staticRoot:null});
  app = http.createServer(handle);
  const origin = await listen(app);
  t.push(() => {
    app.closeAllConnections(); app.close();
    fake.closeAllConnections(); fake.close();
    db.close();
    try { fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100}); } catch (err) { console.log('PROFILE_CLEANUP', err.code); }
  });
  const call = async (route, body, method = body ? 'POST' : 'GET') => {
    const r = await fetch(origin + route, {method,...(body ? {headers:{'content-type':'application/json'}, body:JSON.stringify(body)} : {})});
    return [r.status,await r.json()];
  };
  return {call,dir,platformLogin,platformRepo};
}
const exit = '/api/exit';
const start = '/api/platform/login';
async function until(check, timeout=8000) {
  const end = Date.now()+timeout;
  while (Date.now()<end) { const result=await check(); if(result) return result; await delay(25); }
  throw new Error('observation timed out');
}

{
const clean=[];
try {
  let closeCalls=0;
  const {call}=await fixture(clean,{launcher:async()=>({cookies:async()=>'',pageUrl:async()=>'',close:async()=>{if(++closeCalls===1) throw new Error('local_close_failed_once');}})});
  const [startStatus, f]=await call(start,{platform:'P'});
  assert.equal(startStatus, 200);
  const first=await call(exit,null,'POST');
  const again=await call(exit,null,'POST');
  const later=await call(start,{platform:'P'});
  const state=await call(start+'/'+f.flowId);
  assert.deepEqual([first[0],again[0],later[0],closeCalls],[500,409,503,1]);
  console.log('CLOSE_FAIL_THEN_RETRY',JSON.stringify({first,again,later,flow:state[1],closeCalls}));
} finally {for(const f of clean.reverse()) f();}

}
{

let launches=0, closes=0, finish=0, owned=false;
Object.defineProperty(globalThis,'__reviewBrowser',{get(){
  launches++; owned=true;
  return {pages:async()=>[{goto:async()=>{throw Error('net::ERR_CONNECTION_RESET');}}],close:async()=>{closes++;owned=false;}};
}});
const clean=[];
const nativeExit=process.exit;
process.exit=(code)=>{assert.equal(code,0);finish++;};
try {
 const {call}=await fixture(clean);
 const [,flow]=await call(start,{platform:'P'});
 const failed=await until(async()=>{
   if (launches===0) return null;
   const [,state]=await call(start+'/'+flow.flowId);
   return state.status==='failed' ? state : null;
 });
 const reply=await call(exit,null,'POST');
 assert.deepEqual([failed.reason,reply[0],owned,closes,finish],['browser_launch_failed',200,true,0,1]);
 console.log('NAV_FAIL_BEFORE_HANDLE',JSON.stringify({failed,reply,stillOwned:owned,launches,closes,finish}));
} finally {process.exit=nativeExit;for(const f of clean.reverse()) f();}

}
'@ | node --input-type=module -
```

**终判：FULL_REVIEW: FAIL（2 项阻断）。**

