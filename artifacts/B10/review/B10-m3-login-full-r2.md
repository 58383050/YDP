FULL_REVIEW: FAIL

# B10 M3 共用登录与退出链全量审核 r2

候选（派单）`FILE=1203 BYTES=85606 SHA=834b9419e07266ad17d775e6759acb5f8a16acdb3c51d803eafca6b3d8d0db2d`。本轮在 r1 会话续审，范围为 S12 seq 1105、B02 seq 90／812 与既有退出、登录及导入交互。

## 1. 候选、声明与规则来源

审前执行 `node D:/tmp/b05-fp.cjs` 输出 `FILE=1203 BYTES=85606`、`SHA=834b9419e07266ad17d775e6759acb5f8a16acdb3c51d803eafca6b3d8d0db2d`，与派单一致。工具范围为 `src/`、`tests/` 的内容清单。

已读 r1 审核 `artifacts/B10/review/B10-m3-login-full-r1.md`、整改报告 `artifacts/B10/m3/login-shutdown/remediation-r1.md`。对照 B10 的三份声明 `shared-login-change-declaration.md`、`shared-routes-change-declaration.md`、`exit-chain-remediation-declaration.md`，并核读 B02 的 `artifacts/B02/refresh-account-uid/shared-login-change-declaration.md`。本轮实际整改集中在 `accounts/login.js` 关窗 Promise、`accounts/browser.js` 初始化失败资源移交、`lifecycle/routes.js` 失败解锁与响应，以及 1105 集成用例。既有 `http/routes.js` 退出装配、seq 84 设置接线及 B02 UID 传递保持在候选；设置页／偏好包不在本轮判定范围。

对照原件：`02_现行规则原件_已修正/S_CURRENT.json` 的 S12／S12-A，`G_CURRENT_EFFECTIVE_CLEAN.json` 的 G-CAND-116（既有顶栏、失败如实和进程所有权）、G-CAND-96（启动查新），以及 `GM_F14.json` 的 GM-134（确认过期时给出明显重登提示）。回核归属 `ledger/BATCH_PLAN.csv:91,813,1106`。本轮分别判退出 1105 与 B02 90／812 联动。

## 2. 独立复跑与证据边界

本轮用 Node v24.21.0 在仓库根实跑：

```powershell
node --test --test-concurrency=1 tests/unit/web/1105-exit-confirm.test.mjs tests/integration/lifecycle/1105-exit.test.mjs tests/integration/platform/812-startup-refresh-lapse-account.test.mjs tests/integration/platform/refresh.test.js tests/integration/platform/refresh-verify.test.js tests/integration/platform/accounts.test.js tests/integration/platform/504-account-login-state.test.mjs tests/integration/notifications/1054-login-restart.test.js tests/integration/server/lifecycle.test.js tests/unit/web/exit-flow.test.js tests/integration/misc-search/526-create-routes-wiring.test.js tests/integration/platform/sessions.test.js tests/integration/platform/port-qualification.test.js tests/integration/backup/782-exit-drain.test.js tests/unit/import/793-exit.test.js tests/unit/import/1071-running-exit.test.js
```

实际 **60 pass / 0 fail / 0 skip，exit 0**。1105 集成 13 条（含本轮新增 6 条），前端确认 1 条。其余覆盖既有退出排空和防重入、登录与停用、导入排空/取消、日备、刷新查新、账号状态和通知。端口资格文件 7911–7918 被占用，只执行了退化断言；未验证正向出口探测。

```powershell
node --test --test-concurrency=1 tests/integration/import/764-safety-snapshot.test.js tests/integration/import/771-write-protection.test.js tests/integration/import/789-readonly-prepare.test.js tests/integration/import/795-presence-refresh.test.js
```

补充实跑 **4 pass / 0 fail，exit 0**。验证导入安全快照、写保护、只读预览和完成后真实在库检查。两组合计 **64 pass / 0 fail**。

红态区分：

- **历史**：`m3/red-node-main.txt` 为初版真实日志，1105 当时 3 红。r1 审核另做了 4 个 1105 内存反证及 B02 UID 反证。F01/F02 施工席补齐新用例后和落码后均因 `uv_spawn` 未起测试，整改报告的结果预期不计实测。
- **本轮事后反证**：从 `remediation-r1.md` §3 原样取 `$hook`，执行 `node --import ("data:text/javascript," + [uri]::EscapeDataString($hook)) tests/integration/lifecycle/1105-exit.test.mjs`，只于内存撤去三处整改。实测 **7 pass / 6 fail / exit 1**。前两条红于错误体缺 `ok:false`，停用旧流程红于 `Error: close_failed`，后三条关窗次数分别为 `0 !== 1`、`0 !== 2`、`0 !== 1`。该反证不能重建施工时间点证据。
- **本轮独立探针**：沿 r1 HTTP 装配复跑 A/B，追加对实际生产导入及已安装 Puppeteer 关闭实现的联动验证，命令、实测输出和范围见 §3、§5、§6。
- **真实浏览器边界**：真实 `main.js` 子进程退出、断 SSE 与不自启已实跑，测试未启动 Chrome。独立 CDP 关闭探针执行安装的 Puppeteer 代码，注入连接和进程对象。本轮另用 `node --input-type=module -` 调用生产 `puppeteerLauncher({loginUrl:<回环假站点>,userDataDir:<临时profile>})`，结果 `R2_REAL_CHROME_ERROR TimeoutError Timed out after waiting 30000ms`（exit 1）。实际 Chrome 窗口关闭和真实前端点击仍未验证。

机检 `CODE_COUNT=0`，`git diff --check --` 对候选五个生产文件无输出，exit 0。归属快照写入系统临时目录，结果 `modules=430 … missing=1 state=18`，`missing seq: 90`，登记了 `login-flows`（login:95）和 `exit-lock`（lifecycle:23）。

## 3. 1105 逐义务与 r1 阻断复核

| 义务／联动 | 本轮判定 | 运行或消费点证据 |
| --- | --- | --- |
| 顶栏明确入口、取消不发请求、确认才开始退出 | PASS | `TopBar.vue:183,216–220` 到 `exit-flow.js:18–51`。1105 前端确认和既有 109 的失败重连/防重入用例实跑通过。 |
| SSE 断开、在途 HTTP 排空、停日备、等导入与浏览器、停监听、响应写完后退进程 | PASS（正常路径） | `lifecycle/routes.js:30–61 → http/routes.js:176–182`；1105 组合根用例用各自悬挂的导入／关窗 Promise 证明等待，真实 HTTP 109 验证 503 排空及 409 防重入。B07 排空 503 后仍能日备，真实导入用例及 import queue 排空/取消通过。 |
| 正常退出不自启、进程归属 | PASS（隔离进程证据） | `main.js:130–150,341–389` 向平台路由和退出传入同一登录实例；1105 子进程用例独立回环、临时库，实测 SSE 断开、子进程退出 0、监听未复活。代码范围无通用进程名匹配和后台自身重拉起接线。 |
| 浏览器或登录验证在途；正常关闭、取消与停用 | PASS（所列正常用例） | `login.js:140–175,219–240,347–350`。启动时已有 Promise，退出等待它，验证迟到不落凭据，退出在途拒绝新登录；既有 1097 停用按账号、关闭已启动及启动中流程的回归通过。r1 已分别在当前 HEAD 与 r1 候选复现的停用中迟到验证问题仍归存量；本轮修改没有新增该路径。 |
| F01 原反例：首次关窗拒绝，重复退出永久 409 | **重试子段修复，失败后状态仍 FAIL** | A 用真实 HTTP、生产导入和临时备份文件：首次返回 `500 {ok:false,error:"local_close_failed_once"}`，服务继续监听，未执行 finish；再次退出 `200 {ok:true}`，关窗总计两次，finish 一次。两次之间平台登录 503、真实导入准备 409、导入状态 cancelled、日备停止一次。见 §5 F01。 |
| F02 原反例：浏览器已起，取页／导航失败就丢失句柄 | **资源移交已修复，完成判据仍 FAIL** | B 保留实际 launcher 与退出链，导航拒绝后 `browser_launch_failed`、HTTP 200、finish 一次，关窗一次且替身所有权已解除。取页失败、取消并等待导航失败、关窗显式拒绝可重试的新用例均通过。C 使用实际 Puppeteer CDP close，失败仍可被第三方返回值掩盖，见 §5 F02。 |

## 4. B02 seq 90／812

| Seq | 判定 | 证据 |
| --- | --- | --- |
| **90 / G-CAND-96** | **PASS（退出候选对启动查新的联动）** | `main.js:389–407` 启动触发；`refresh.js:44–52,64–74,101–131,148–167` 分别承载稳定画师枚举、授权上下文、失败待办和轮次。refresh 两文件及 812 文件中的 seq 90 用例实跑：缓存先行、TTL 内仍核验、后台池合同、门控接缝、轮内去重，登录失败后目标 555／888 各请求一次并保留各自 pending，429 与线路故障按既有策略处置。F5／手动定时入口和跨批恢复的边界仍按既有分账。 |
| **812 / GM-134** | **PASS（失效事实与通知联动）** | `refresh.js:102 → login.js:322–325 → main.js:322–324` 仍传请求授权 UID。812 复跑确认使用 777，另一账户 p2 重登后 A02 仍保留；504/1054 复跑确认账号列表按账号、重读通知 HTTP 有重要 A02 卡、停用或重登消除对应提醒。无 UID 的既有事件持久化时省略字段，平台级投影回归通过。前端已打开侧栏的当下刷新不由这些测试证明。 |

仍有 r1 已登记的 B02 非本轮新增项：全平台清内存会话的历史语义、seq 90 的旧引文和文件索引缺失。90 有可运行用例，归属工具只认文件名前缀，`90 requires_login ...` 当前位于 812 前缀文件内。此次不重定既有台账状态。

## 5. 最高要求 2–5 与联动发现

### F01 · FAIL · 重试能完成，失败后取消却回到无法导入和登录的页面

`lifecycle/routes.js:50–56` 在清理失败时解开路由锁并仅回 `{ok:false,error}`。此前 `http/routes.js:178–181` 已停日备并调用导入和登录的 shutdown。`accounts/login.js:116,347–350` 的退出标志、`import/queue.js:13,22,76–81` 的关闭状态没有恢复路径。 `exit-flow.js:24–29,42–47` 在该失败响应上重开 SSE，允许取消并回到 `idle`。从该界面继续操作会遇到永久到本进程退出的 503，导入甚至以 `already_running` 拒绝一个空闲/已取消的队列。整改报告 §4 将此明确列为待裁定的设计选择。

- **A** 运行实际登录、退出及导入装配，首次关窗失败后，`500 {ok:false}`、仍监听、finish 0，续点登录 `503 app_exiting`，准备有效备份 `409 already_running`、导入状态 `cancelled`、日备停止一次。再次退出 `200`，关闭调用从 1 到 2，finish 1。
- **UI_CANCEL** 运行真实前端退出状态机与真实回环 HTTP，EventSource 为计数替身。实测 `failed → cancelExit → idle`，SSE 对象建了两次，随后登录 503、真实导入准备 409。此为前端状态与后端能力的直接断裂。
- **IMPORT_DRAINS_ON_RETRY** 把导入保持在 `running` 后让首次关窗拒绝，实测首次 500；重试关窗成功仍等原导入完成才返回 200。导入等待能力通过。

最小整改面为已有退出失败契约、组合根以及其登录／导入／日备消费方。服务回到普通页面时应恢复对应可用性。若采用仅可重试的关闭态，需要经产品裁定并沿现有生命周期链给出一致状态与提示。保留已验证的安全等待与关窗单飞。

### F02 · FAIL · 取得资源后，Puppeteer 的 CDP 关闭实现仍可把失败当作正常完成

`accounts/browser.js:28,34–35` 现在能在取页或导航失败时交还 `close`，B 已证实该缺口修复。但生产 close 直接使用 `browser.close()`。`puppeteer-core@25.16.0` 的 `lib/puppeteer/node/BrowserLauncher.js:158–164,254–268` 有单向 closing 闸；CDP 关闭失败时尝试进程关闭。`lib/puppeteer/cdp/Browser.js:424–434` 会吞掉 close callback 抛出的错误，继续断开连接并 resolve。此时 `accounts/login.js:219–228` 将 resolve 缓存为关窗成功，失败重试代码没有机会运行。退出成功于是可早于所拥有进程真正结束。

**C** 保留候选 launcher、登录域、HTTP 装配和真实安装版 `CdpBrowser.close`／`BrowserLauncher.closeBrowser`。注入的是 CDP 连接和进程关闭边界。模拟 CDP 已失联，进程关闭第一次报 EPERM，第二次如果调用即可成功。实测 `processCloseAttempts=1, disconnects=1, owned=true`，退出却报 `200 {ok:true}` 并到达 finish。这里的 owned 读数属于隔离进程替身，未观测实体 Chrome 是否会在 Node 真正退出后被 Puppeteer 钩子终止。失败被库吞掉、应用提前报成功是本轮已跑到的调用路径。

最小整改面为 `accounts/browser.js` 的自有浏览器关闭完成契约及 `accounts/login.js` 对失败的消费。应以自有进程已结束为完成事实，让未完成状态走同一个失败和重试出口。授权资源移交和错误处理由现有职责承接。

### F03 · FAIL · 新增用例的替身越出用例作用域

`tests/integration/lifecycle/1105-exit.test.mjs:316–335` 在文件加载时注册进程级模块解析钩子，命中任意 `puppeteer-core` 导入，未按调用者收窄或注销。它通过未登记、未清理的 `globalThis.browser1105` 传递可变句柄。实测同进程先导入真实依赖、再导入用例、然后重新导入该依赖，依次得到 `typeof default === "object"` 和 `"undefined"`，模块身份不同。默认文件进程隔离下 13 条均绿，进程级污染仍可复现。违反最高要求 2 的状态纪律和测试隔离。最小范围为这个新增测试夹具的生命周期与父模块作用域，生产路径无需为此增加公开面。

### 其余结构判定

| 判据 | 判定 |
| --- | --- |
| **2 接口／组合** | 生产 diff 无新增 `extends`、逆向依赖或跨域读取 flow 私有字段。退出路由只认 `onExit`，装配调用各域的公开方法。启动器失败附的 `handle.close` 是被 `closeBrowser` 消费的启动契约。F02 证明这一边界的完成保证仍缺一段。 |
| **2 单一职责** | 启动器的浏览器取得／初始化／释放句柄随受控浏览器问题一起失效。`createAccountLogin` 的会话核验、持久凭据、登记和关闭随受控授权问题一起失效，消费者为平台路由、端口资格、授权/查新与退出装配。`createLifecycleRoutes` 只导出应用退出端点，HTTP 聚合器只组装，不保存浏览器状态。导入域仍负责队列与数据提交。 |
| **2 状态／体积** | 两个生产状态持有者已登记。退出锁读写局限路由实例，登录退出标志和 flow 状态局限工厂。全树机检 `CODE_COUNT=0`，整改文件最大为 `login.js` 16,328 B；1105 测试 13,919 B。测试状态未登记见 F03。另保留 r1 已登记的 `sessions.js` 存量缺口。 |
| **3 单一权威** | 正常及初始化失败走同一个关窗入口，浏览器/导入显式错误走同一个路由出口，B02 UID 留在原有发布点。发现项落在原有完成事实和状态契约内。 |
| **4 调用面与可达性** | 新增错误句柄、清理错误分支与重试均有当前调用方和实测触发；未见新增生产死面或重复验证。既有 `verifyStored` 生产调用缺口沿用 r1 存量记录。 |
| **5 修改空间** | 事件 UID 一次贯穿既有链。关闭是否完成须由拥有浏览器的边界报告。F01 的失败返回与各域遗留关闭态需要同一退出生命周期语义，F03 的模块替身和句柄由同一用例作用域持有。 |

## 6. 结论与可复跑探针

**终判 FAIL。** 1105 有 F01、F02 两处退出功能阻断，新增用例另有 F03 状态作用域违规。B02 seq 90／812 联动回归通过。原 r1 的永久 409 已修复，取页／导航失败丢失句柄已修复。独立实跑覆盖 64 条候选用例，另有红态反证、HTTP、前端状态机与安装依赖边界探针。真实 Chrome 尝试超时，未运行全仓测试、构建或提交。

以下命令均从仓库根 PowerShell 运行。独立 HTTP 探针用回环和临时库，退出时以计数替代进程退出。A／B 为 r1 两条独立反例重新取证，C 用安装依赖的关闭实现，UI_CANCEL 与 IMPORT_DRAINS_ON_RETRY 补证与未改消费端的联动。脚本 exit 0 表示得到各段列出的预期观察，其中 C 和 UI_CANCEL 证明问题仍在。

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
import { once, EventEmitter } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { openDatabase, migrate } from './src/server/db.js';
import { createAccountRepository } from './src/server/platform/accounts/repository.js';
import { createAccountLogin } from './src/server/platform/accounts/login.js';
import { createHandler } from './src/server/http.js';
import { createRoutes } from './src/server/http/routes.js';
import { createImportWiring } from './src/server/wiring/import-domain.js';
import { createBackup } from './src/server/backup/create.js';
import { CdpBrowser } from './node_modules/puppeteer-core/lib/puppeteer/cdp/Browser.js';
import { BrowserLauncher } from './node_modules/puppeteer-core/lib/puppeteer/node/BrowserLauncher.js';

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
  const importDomain = createImportWiring({
    db, dataDir: dir, pathConfig: { status: () => ({ backupDir: dir }) },
    clock: Date.now, isBusy: () => false, resume() {}, onImported: options.onImported ?? (() => {})
  });
  const {file} = createBackup({db, backupDir: dir, kind:'manual'});
  let backupStops = 0;
  let handle, app;
  const routes = createRoutes({
    ...Object.fromEntries(keys.map(key=>[key,unused])),
    db, platformRepo, platformLogin,
    stream:{close(){}, publish(){}},
    backupDomain:{routes:[], daily:{stop(){backupStops++;}}},
    importDomain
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
  return {call,dir,platformLogin,platformRepo,app,origin,file,backupStops:()=>backupStops};
}
const exit = '/api/exit';
const start = '/api/platform/login';
async function until(check, timeout=8000) {
  const end = Date.now()+timeout;
  while (Date.now()<end) { const result=await check(); if(result) return result; await delay(25); }
  throw new Error('observation timed out');
}

let finish = 0;
const nativeExit = process.exit;
process.exit = (code) => { assert.equal(code, 0); finish++; };
let controlledBrowser;
Object.defineProperty(globalThis, '__reviewBrowser', {get: () => controlledBrowser});
try {
  const clean = [];
  try {
    let closeCalls = 0;
    const {call,app,file,backupStops} = await fixture(clean, {
      launcher: async () => ({
        cookies: async () => '', pageUrl: async () => '',
        close: async () => { if (++closeCalls === 1) throw Error('local_close_failed_once'); }
      })
    });
    assert.equal((await call('/api/import/prepare',{file}))[0],200);
    assert.equal((await call(start,{platform:'P'}))[0],200);
    const first = await call(exit,null,'POST');
    const stillListening = app.listening;
    const firstFinish = finish;
    const later = await call(start,{platform:'P'});
    const importAfterFailure = await call('/api/import/prepare',{file});
    const importState = (await call('/api/import/status'))[1].state;
    const stopsBeforeRetry = backupStops();
    const again = await call(exit,null,'POST');
    assert.deepEqual([first,again,stillListening,firstFinish,app.listening,closeCalls,finish],[
      [500,{ok:false,error:'local_close_failed_once'}],[200,{ok:true}],true,0,false,2,1
    ]);
    assert.deepEqual([later,importAfterFailure,importState,stopsBeforeRetry],[
      [503,{error:'app_exiting'}],[409,{error:'already_running'}],'cancelled',1
    ]);
    console.log('R2_A', JSON.stringify({first,stillListening,firstFinish,later,importAfterFailure,importState,stopsBeforeRetry,again,closeCalls,finish}));
  } finally { for (const f of clean.reverse()) f(); }

  const nav = async (tag, makeBrowser) => {
    const clean = [];
    try {
      const observations = makeBrowser();
      controlledBrowser = observations.browser;
      const {call} = await fixture(clean);
      const [,flow] = await call(start,{platform:'P'});
      const failed = await until(async () => {
        const [,state] = await call(start+'/'+flow.flowId);
        return state.status==='failed' ? state : null;
      });
      const before = finish;
      const reply = await call(exit,null,'POST');
      assert.equal(failed.reason,'browser_launch_failed');
      assert.deepEqual(reply,[200,{ok:true}]);
      assert.equal(finish-before,1);
      const detail = observations.read();
      console.log(tag, JSON.stringify({flow:failed.reason,reply,finish:finish-before,...detail}));
      return detail;
    } finally { for (const f of clean.reverse()) f(); }
  };

  const navigate = async () => { throw Error('net::ERR_CONNECTION_RESET'); };
  const b = await nav('R2_B', () => {
    let closes=0;
    let owned=true;
    return {browser:{pages:async()=>[{goto:navigate}],close:async()=>{closes++;owned=false;}},read:()=>({closes,owned})};
  });
  assert.deepEqual(b,{closes:1,owned:false});

  const c = await nav('R2_C', () => {
    let processCloseAttempts=0;
    let disconnects=0;
    let owned=true;
    const launcher = new BrowserLauncher({},'chrome');
    const browserProcess = {close: async () => {
      processCloseAttempts++;
      if (processCloseAttempts===1) throw Object.assign(Error('isolated process close refusal'),{code:'EPERM'});
      owned=false;
    }};
    const connection = Object.assign(new EventEmitter(), {
      closeBrowser: async () => { throw Error('isolated CDP connection closed'); },
      dispose: () => { disconnects++; }
    });
    const browser = new CdpBrowser(connection, [], undefined, undefined,
      () => launcher.closeBrowser(browserProcess, connection));
    browser.pages = async () => [{goto:navigate}];
    return {browser,read:()=>({processCloseAttempts,disconnects,owned})};
  });
  assert.deepEqual(c,{processCloseAttempts:1,disconnects:1,owned:true});
} finally { process.exit = nativeExit; }
import { requestExit, confirmExit, cancelExit, getExitState } from './src/web/shell/exit-flow.js';
import { stream, close } from './src/web/shell/panel-stream.js';
{
const cleanup=[];
const originalFetch=globalThis.fetch;
const OriginalEventSource=globalThis.EventSource;
try {
  let streamOpens=0;
  globalThis.EventSource=class {
    constructor(){streamOpens++;}
    addEventListener(){}
    removeEventListener(){}
    close(){}
  };
  const {call,origin,file}=await fixture(cleanup, {
    launcher:async()=>({cookies:async()=>'',pageUrl:async()=>'',close:async()=>{throw Error('local_close_failure');}})
  });
  globalThis.fetch=(url,options)=>originalFetch(new URL(url,origin),options);
  assert.equal((await call(start,{platform:'P'}))[0],200);
  stream({'panel-changed':()=>{}});
  requestExit();
  const result=await confirmExit();
  const failedPhase=getExitState().phase;
  cancelExit();
  const idlePhase=getExitState().phase;
  const login=await call(start,{platform:'D'});
  const prepare=await call('/api/import/prepare',{file});
  assert.deepEqual([result,failedPhase,idlePhase,streamOpens,login,prepare],[
    {ok:false,error:'local_close_failure'},'failed','idle',2,[503,{error:'app_exiting'}],[409,{error:'already_running'}]
  ]);
  console.log('R2_UI_CANCEL', JSON.stringify({result,failedPhase,idlePhase,streamOpens,login,prepare}));
} finally {close();globalThis.fetch=originalFetch;globalThis.EventSource=OriginalEventSource;for(const f of cleanup.reverse()) f();}
}
{
  const clean = [];
  const savedExit = process.exit;
  let finished = 0;
  let release;
  process.exit = () => { finished++; };
  try {
    let closeCalls = 0;
    const imported = new Promise(resolve => { release = resolve; });
    const {call,app,file} = await fixture(clean, {
      launcher: async () => ({
        cookies: async () => '', pageUrl: async () => '',
        close: async () => { if (++closeCalls === 1) throw Error('local_close_failed_once'); }
      }),
      onImported: () => imported
    });
    const [prepared,prep] = await call('/api/import/prepare',{file});
    assert.equal(prepared,200);
    assert.equal((await call('/api/import/confirm',{requestId:prep.requestId}))[0],200);
    await until(async () => (await call('/api/import/status'))[1].state === 'running');
    assert.equal((await call(start,{platform:'P'}))[0],200);
    const first = await call(exit,null,'POST');
    const importState = (await call('/api/import/status'))[1].state;
    let second;
    const retry = call(exit,null,'POST').then(result => { second = result; });
    await until(() => closeCalls === 2);
    const suspended = app.listening && !second && finished === 0;
    release();
    await retry;
    assert.deepEqual([first[0],importState,suspended,second,finished],[500,'running',true,[200,{ok:true}],1]);
    console.log('R2_IMPORT_DRAINS_ON_RETRY',JSON.stringify({first,importState,suspended,second,finish:finished,closeCalls}));
  } finally { release?.(); process.exit = savedExit; for (const f of clean.reverse()) f(); }
}
'@ | node --input-type=module -
```

同进程替身越界探针：

```powershell
@'
const baseline = await import('puppeteer-core');
await import('./tests/integration/lifecycle/1105-exit.test.mjs');
const after = await import('puppeteer-core');
console.log('R2_TEST_HOOK_SCOPE', JSON.stringify({
  baselineDefault:typeof baseline.default, afterDefault:typeof after.default, sameModule:baseline===after
}));
'@ | node -
```

**FULL_REVIEW: FAIL（3 项阻断）。**

