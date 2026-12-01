SCOPED_REVIEW: FAIL

# B10 M3 退出链 r3 增量复审

派单候选 `FILE=1205 BYTES=85762 SHA=3496eab4613bff1f90083a152a1dca39e6a3ab084cdf5cb452730075b9971b51`。按 REVIEW.md §1–4 续核 r2 F01／F02／F03、本轮差异及直接调用方。

## 1. 候选与范围

`node D:/tmp/b05-fp.cjs` 审前输出 `FILE=1205 BYTES=85762`、`SHA=3496eab4613bff1f90083a152a1dca39e6a3ab084cdf5cb452730075b9971b51`，吻合派单。候选指纹覆盖 `src/` 与 `tests/`。

已读 `B10-m3-login-full-r2.md`、`login-shutdown/remediation-r2.md`、`login-shutdown/test-completion.md` 及 `REVIEW.md` §1–4。整改报告 §3.1 的四条用例及共享夹具已由后续交付落盘，候选内两个 1105 集成文件确有 14＋4 条。r3 实质差异为退出清理的顺序及导入忙碌接线、登录失败后复位及迟到结果归属、生产 launcher 的进程退出确认，以及测试替身作用域。只据此和直接消费者评判，B02 的 UID 现行行为做联动回归。

## 2. 隔离实跑与证据边界

Node v24.21.0，仓库根实跑：

```powershell
node --test --test-concurrency=1 tests/integration/lifecycle/1105-exit.test.mjs tests/integration/lifecycle/1105-exit-recovery.test.mjs tests/unit/web/1105-exit-confirm.test.mjs tests/unit/web/exit-flow.test.js tests/integration/server/lifecycle.test.js tests/integration/platform/sessions.test.js tests/integration/platform/accounts.test.js tests/integration/platform/504-account-login-state.test.mjs tests/integration/platform/812-startup-refresh-lapse-account.test.mjs tests/integration/notifications/1054-login-restart.test.js tests/integration/backup/782-exit-drain.test.js tests/unit/import/793-exit.test.js tests/unit/import/1071-running-exit.test.js tests/integration/import/764-safety-snapshot.test.js tests/integration/import/771-write-protection.test.js tests/integration/import/789-readonly-prepare.test.js tests/integration/import/795-presence-refresh.test.js
node --test --test-concurrency=1 tests/integration/import/783-cover-drain.test.js tests/unit/import/783-background-drain.test.js tests/unit/import/787-stop-before-start.test.js tests/unit/import/785-download-retry-yield.test.js tests/integration/platform/refresh.test.js tests/integration/platform/refresh-verify.test.js tests/integration/misc-search/526-create-routes-wiring.test.js
```

第一组 **54 pass / 0 fail / 0 skip**（两个 1105 文件 18 条，另有 1105 前端确认）；第二组 **15 pass / 0 fail / 0 skip**。两组 exit 0，合计 **69 pass / 0 fail**。直接调用方覆盖登录和停用、退出排空／防重入、日志／通知、日备、实际导入和封面等待。本轮没有重做批次验收。

两份施工材料的 CLI 环节均因 `uv_spawn` 未运行，历史报告里的预期不计作证据。r2 的 500 后半停机、Puppeteer 吞错报成功及全局替身是原候选的历史反例。§3–5 是本候选的独立运行输出，§7 收录探针。

体积检查 `CODE_COUNT=0`，`login.js=16705 B`、`1105-exit.test.mjs=14578 B`、`1105-exit-recovery.test.mjs=5035 B`、`_exit-fixture.mjs=5086 B`。四个差异生产文件 `git diff --check` exit 0。只往系统临时目录导出 `tools/export-contract.mjs --seqs 1105,812 --out <临时路径>`，`missing=0 state=18`；生产登记为 `login-flows`（login:95）、`exit-lock`（lifecycle:24）。

## 3. F01 失败取消与业务可用性

**PASS，r2 根因已闭合。** `http/routes.js:176–183` 先等待可拒绝的登录关窗，再停日备与等待导入；关窗一拒 `login.js:348–357` 和 `lifecycle/routes.js:54–59` 两侧解锁。退出锁通过 `lifecycle/routes.js:27 → import-domain.js:20,45–55,62` 挂入已有忙碌枚举；锁内队列不开始，解锁后通过原唤醒继续。实际生产导入 `queue.js:76–81` 的 shutdown 使用已启动工作，普通导入失败在队列内部形成失败状态（`:42–66`）。本轮不把注入的无来源导入拒绝判作生产回归。

**独立 R3_F01** 使用真实 `confirmExit/cancelExit`、HTTP、生产导入和回环 D 站，SSE 用计数替身。首次关窗失败，前端 `failed`；取消回到 `idle` 后 SSE 共建两次，实际登录 HTTP 200 且最终 `success`，新的导入预览 HTTP 200、日备 stop=0；再次退出 HTTP 200、关窗总计两次、finish=1。用例 `1105-exit.test.mjs:157–189` 另实测排队导入在关窗期间保持 queued、失败后完成；`1105-exit-recovery.test.mjs:12–40` 实测续退仍等真实在途导入。原 r2 500 后登录 503、导入 409 的反例已反转。探针使用日备 stop 计数，另有 782 实跑验证排空超时后正常日备。

本轮 `login.js:159,163,240` 的迟到校验/启动失败防护及两窗口重试，分别由恢复文件 :43、:71、:97 的三条用例实跑通过。关闭失败时，已经取消的旧授权流程要重新发起。未取得同一 Chrome profile 仍被旧窗口占用时的实体登录证据，按已知边界登记。

## 4. F02 浏览器关闭所有权及完成判据

**PASS，r2 的误报路径已闭合。** 生产启动器在 `browser.js:23–38` 从自己启动的浏览器取 `browser.process()`，库 close 返回后看 `exitCode/signalCode`，仍存活则在对这个 ChildProcess 操作前先订阅它的 exit；直接关闭错误拒绝、登录清除失败的关窗 Promise 后可重试（`login.js:221–229`）。`browser.js:40–45` 仍把导航初始化失败后的关闭句柄交给登录域。未出现进程名或端口匹配。

**独立 R3_F02_OS_CHILD** 复用 r2 的真实安装版 `CdpBrowser.close` 与 `BrowserLauncher.closeBrowser`，继续注入 CDP 拒绝和库的关闭拒绝。句柄这次绑定一个真实的本机临时 Node 子进程，退出通过真实 `/api/exit`。实测 `cdpCloses=1, fallbackCalls=1, actualExit=true, signalCode="SIGTERM", pidStillExists=false`（对该 PID 的存活查询报 ESRCH），然后才收到 `200 {ok:true}`，finish=1。这个证据覆盖真实 Windows ChildProcess 的退出观察，浏览器对象及 CDP 边界受控。

候选用例 `1105-exit.test.mjs:320–355` 覆盖取页／导航失败交接；`:359–385` 验证库吞错后 exit 前不判成功及真实 Node 事件契约形状的 EPERM 拒绝与重试。系统 Chrome 用临时 profile 和回环站点直接调用生产 launcher，实测 `R3_REAL_CHROME_ERROR TimeoutError Timed out after waiting 30000ms`，exit 1。实体 Chrome 及 Windows 上 Chromium 子进程树的关闭未证实。未证实的进程树和等待上界风险按 REVIEW §2 归边界，不作为新 FAIL。

## 5. F03 测试替身作用域

**FAIL（最高要求 2 状态纪律，REVIEW §1.3）。** r2 的全局解析污染已关闭，仍有本轮替换机制引入的模块级可变句柄残留。

`1105-exit.test.mjs:268–283` 把 resolver 放入用例，只命中生产 `accounts/browser.js` 导入，`t.after` 登记 `hooks.deregister()`，不再用 `globalThis.browser1105`。独立同进程探针执行真实导航失败用例，通过外层哨兵确认用例内只有局部钩子响应，结束后哨兵重新收到启动器的导入，普通 `puppeteer-core` 模块保持同一对象。

同一探针检查替身句柄时，按 `:271–274` 的地址导入用例生成的 data URL，**用例 teardown 后仍能读出原 `double.browser`，`closed=1`**。新 data URL 模块的 `export const double={}` 是模块级可变对象，`double.browser` 由测试写入、临时 launch 读取，teardown 仅撤销 resolver，未清空也无 `@state-holder`。实测 `R3_F03 {"namedPass":1,"realImportUnchanged":true,"observerAfter":1,"leakedGlobal":false,"cachedTestBrowser":"object","cachedCloseCalls":1}`。此为直接复现的未登记状态与持有期问题，普通模块导入污染本身已消除。

最小影响范围是同一测试文件的 `useBrowser` 夹具与释放点。句柄应归属于用例生命周期。按状态持有期看为 r2 同类问题的第二次未闭合；从解析污染机制看，r2 的全局钩子已移除，r3 的缓存持有是新引入机制。无第三次连续失格。

## 6. 差异联动、最高要求和终判

| 要求 | r3 判定 |
| --- | --- |
| 1 功能与证据 | 1105 实跑覆盖恢复、进程退出确认、路由正常收尾和两文件共 18 条。r2 F01/F02 的限定根因通过独立探针。B02 90/812 的查新、通知直接回归均绿。 |
| 2 模块化 | 接口与组合同意。生命周期模块的全部输出随应用退出问题一起失效，含退出路由及它提供的忙碌读口；装配模块消费已公开的 `registerWorker`、`shutdown`，导入继续持有队列与唤醒，登录继续持有登录状态，启动器继续持有浏览器关闭事实。新增路径无继承、无私有字段穿透。生产状态登记和体积通过。测试替身的新增模块级状态违反 F03。 |
| 3 单一权威 | 退出顺序唯一在组合装配；导入继续读已有退出锁，关闭完成依据启动器返回与其拥有的进程。无新增产品覆写或旁路。 |
| 4 调用面与可达性 | 退出忙碌经生产导入枚举实际消费；注册 worker 的空 `resume` 满足既有消费者合同，已有 migration 同类 registration，解除忙碌靠既有唤醒。失败复位、迟到守卫及进程关闭等待均有实跑路径。 |
| 5 修改空间 | login 和 route 各持有自身职责状态，退出 busy 直接读取现有路由锁。浏览器完成事实以及导入可恢复边界集中在各自原职责，F03 可限于一个测试夹具修复。 |

`rg -n 'registerImportActivity|registerWorker\(|registerWorker:|createLifecycleRoutes\(' src tests` 核到主要消费方为 import-domain 的 workers 数组、生产迁移/封面/相似任务登记、HTTP 装配及独立生命周期用例；未发现捕获最后一次登记的调用方。真实 783 封面排空测试及导入相关单元测试均通过。原件编号、B02 发布及设置接线未被本轮实现重写。

| 问题 | 结果 | 根因是否续算／熔断 |
| --- | --- | --- |
| F01 | 关闭 | 同一退出失败半停机根因已复测闭合；无熔断。 |
| F02 | 关闭 | 所拥有进程的完成判据已复测闭合；实体 Chrome 边界单列；无熔断。 |
| F03 | 未关闭 | 状态超过用例生命周期，r2→r3 二轮；原进程级解析污染已关闭，新增载体是 data URL 缓存；无熔断。 |

**SCOPED_REVIEW: FAIL，1 项结构阻断（F03）。** 尚无同一根因连续第三轮未闭合。仅写入本报告。未构建、未提交、未接生产。

## 7. 可复跑探针

以下 PowerShell 块在仓库根执行。前两块 exit 0 对应上文的实际观察。第一块只使用回环、临时数据库/profile 和自行启动的临时子进程，失败分支通过该 ChildProcess 句柄清理。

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
import { spawn } from 'node:child_process';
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
import { requestExit, confirmExit, cancelExit, getExitState } from './src/web/shell/exit-flow.js';
import { stream, close as closeStream } from './src/web/shell/panel-stream.js';

{
  const clean=[];
  const nativeFetch=globalThis.fetch, NativeSource=globalThis.EventSource, realExit=process.exit;
  let streamOpens=0, closes=0, finish=0;
  globalThis.EventSource=class { constructor(){streamOpens++;} addEventListener(){} removeEventListener(){} close(){} };
  process.exit=()=>{finish++;};
  try {
    const {call,origin,file,app,backupStops}=await fixture(clean, {
      target(req,res){res.end(req.url==='/profile.json'?JSON.stringify({id:'r275-d',name:'isolated'}):'local');},
      pollMs:20,
      launcher:async ({platform})=>({
        cookies:async()=>platform==='D'?'test-session=1':'',
        pageUrl:async()=> 'http://127.0.0.1/login',
        close:async()=>{ if(platform==='P'&&++closes===1) throw Error('local_close_failed_once'); }
      })
    });
    globalThis.fetch=(url,options)=>nativeFetch(new URL(url,origin),options);
    assert.equal((await call('/api/import/prepare',{file}))[0],200);
    assert.equal((await call(start,{platform:'P'}))[0],200);
    stream({'panel-changed':()=>{}});
    requestExit();
    const initial=await confirmExit();
    const failed=getExitState().phase;
    cancelExit();
    const idle=getExitState().phase;
    const [loginStatus,flow]=await call(start,{platform:'D'});
    const loggedIn=await until(async()=>{
      const [, state]=await call(start+'/'+flow.flowId);
      return state.status==='success'&&state.status;
    });
    const [prepare]=await call('/api/import/prepare',{file});
    const stops=backupStops();
    assert.deepEqual([initial,failed,idle,streamOpens,loginStatus,loggedIn,prepare,stops,app.listening,finish],[
      {ok:false,error:'local_close_failed_once'},'failed','idle',2,200,'success',200,0,true,0
    ]);
    const retry=await call(exit,null,'POST');
    assert.deepEqual([retry,closes,finish],[[200,{ok:true}],2,1]);
    console.log('R3_F01',JSON.stringify({initial,failed,idle,streamOpens,loginStatus,loggedIn,prepare,stops,retry,closes,finish}));
  } finally {
    closeStream();globalThis.fetch=nativeFetch;globalThis.EventSource=NativeSource;process.exit=realExit;
    for(const f of clean.reverse()) f();
  }
}

{
  const clean=[];
  const owned=spawn(process.execPath,['-e',"process.stdout.write('ready\\n');setInterval(()=>{},500)"],{windowsHide:true});
  let actualExit=false, cdpCloses=0, fallbackCalls=0, finish=0;
  owned.once('exit',()=>{actualExit=true;});
  await once(owned.stdout,'data');
  const realExit=process.exit;
  process.exit=()=>{finish++;};
  try {
    const realLauncher=new BrowserLauncher({},'chrome');
    const connection=Object.assign(new EventEmitter(),{
      closeBrowser:async()=>{ cdpCloses++; throw Error('local CDP refusal'); },
      dispose(){}
    });
    const chrome=new CdpBrowser(connection,[],undefined,owned,()=>realLauncher.closeBrowser({
      close:async()=>{fallbackCalls++; throw Error('local library process cleanup refusal');}
    },connection));
    chrome.pages=async()=>[{goto:async()=>{}}];
    Object.defineProperty(globalThis,'__reviewBrowser',{value:chrome,configurable:true});
    const {call}=await fixture(clean);
    assert.equal((await call(start,{platform:'P'}))[0],200);
    assert.equal(actualExit,false);
    const reply=await call(exit,null,'POST');
    let pidStillExists=true;
    try { process.kill(owned.pid,0); } catch(err) { if(err.code!=='ESRCH') throw err; pidStillExists=false; }
    assert.deepEqual([reply,actualExit,pidStillExists,cdpCloses,fallbackCalls,finish],[
      [200,{ok:true}],true,false,1,1,1
    ]);
    console.log('R3_F02_OS_CHILD',JSON.stringify({reply,actualExit,exitCode:owned.exitCode,signalCode:owned.signalCode,pidStillExists,cdpCloses,fallbackCalls,finish}));
  } finally {
    if(!actualExit) {owned.kill();await once(owned,'exit');}
    delete globalThis.__reviewBrowser;process.exit=realExit;for(const f of clean.reverse()) f();
  }
}
'@ | node --input-type=module -
```

同进程运行一条真实导航失败测试，观察替身 resolver teardown 和已缓存句柄：

```powershell
@'
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { run } from 'node:test';
import { puppeteerLauncher } from './src/server/platform/accounts/browser.js';

const real = await import('puppeteer-core');
const file = 'tests/integration/lifecycle/1105-exit.test.mjs';
const appLauncher = '/platform/accounts/browser.js';
let watchCount = 0;
const observer = registerHooks({resolve(specifier,context,next) {
  if (specifier === 'puppeteer-core' && context.parentURL?.endsWith(appLauncher)) {
    watchCount++;
    throw new Error('observer reached after test hook removed');
  }
  return next(specifier,context);
}});
try {
  const suite = run({files:[file],isolation:'none',testNamePatterns:['导航失败：登录域仍握有它']});
  let namedPass = 0;
  for await (const event of suite) {
    if (event.type === 'test:fail') throw event.data.details.error;
    if (event.type === 'test:pass' && event.data.name.includes('导航失败：登录域仍握有它')) namedPass++;
  }
  assert.equal(namedPass,1);
  assert.equal(watchCount,0);
  const outside = await import('puppeteer-core');
  assert.equal(outside,real);
  const original = fs.existsSync;
  try {
    fs.existsSync = () => true;
    await assert.rejects(puppeteerLauncher({}),/observer reached after test hook removed/);
  } finally {fs.existsSync = original;}
  assert.equal(watchCount,1);
  const name = '1105 浏览器已起而导航失败：登录域仍握有它，退出完成时已关闭';
  const url = 'data:text/javascript,' + encodeURIComponent(
    '// '+name+'\nexport const double = {};\nexport const launch = async () => double.browser;'
  );
  const saved = (await import(url)).double;
  console.log('R3_F03', JSON.stringify({namedPass, realImportUnchanged:outside===real, observerAfter:watchCount,
    leakedGlobal:Object.hasOwn(globalThis,'browser1105'), cachedTestBrowser:typeof saved.browser, cachedCloseCalls:saved.browser?.closed}));
} finally {observer.deregister();}
'@ | node -
```

事后内存反证独立执行三个测试。三次 Node 均 exit 1，分别观察到进程尚在即完成 `true !== false`、新流程 ID 被旧流程打断、旧校验落盘 `1 !== 0`。这是本轮反证，历史施工席运行状态见 §2。

```powershell
$source = @'
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { run } from 'node:test';
import { spec } from 'node:test/reporters';
const token = process.env.R275_R3_RED_CASE;
const login = '/src/server/platform/accounts/login.js';
const browser = '/src/server/platform/accounts/browser.js';
const recovery = '1105-exit-recovery.test.mjs';
const cases = {
  'ownership':[browser, "    await browser.close();\n    if (owned.exitCode", "    return browser.close();\n    if (owned.exitCode", '库吞掉关闭失败时', '1105-exit.test.mjs'],
  'late-launch':[login,'if (inflightByPlatform.get(flow.platform) === flow.flowId) inflightByPlatform.delete(flow.platform);', 'inflightByPlatform.delete(flow.platform);','旧流程迟到的启动失败',recovery],
  'late-verdict':[login,"if (flow.status === 'failed') return;",'if (exiting) return;','旧流程迟到的校验通过',recovery]
};
const [file,from,to,pattern,test] = cases[token];
registerHooks({load(url,ctx,next){
  if(!url.endsWith(file)) return next(url,ctx);
  const old=readFileSync(new URL(url),'utf8').replace(/\r\n/g,'\n');
  if(!old.includes(from)) throw Error('mutation anchor missing');
  return {format:'module',shortCircuit:true,source:old.replaceAll(from,to)};
}});
const events=run({files:['tests/integration/lifecycle/'+test],isolation:'none',testNamePatterns:[pattern]});
events.on('test:fail',(result)=>{process.exitCode=1; console.log('R3_RED_DETAILS',result.name,JSON.stringify({actual:result.details.error?.cause?.actual,expected:result.details.error?.cause?.expected,message:result.details.error?.cause?.message})); setTimeout(()=>process.exit(1),250);});
events.compose(spec).pipe(process.stdout);
'@
foreach ($variant in @('ownership','late-launch','late-verdict')) {
  $env:R275_R3_RED_CASE=$variant
  "AUDIT_RED $variant"
  $source | node -
  "EXIT=$LASTEXITCODE"
}
```

