SCOPED_REVIEW: FAIL

# B10 M3 退出链 r4 增量复审

派单候选 `FILE=1205 BYTES=85762 SHA=1320021c19e301b39874fdf87ff2d60dd52f0106d2143c760e1eef3388e1138c`。

## 1. 候选、差异与范围

`node D:/tmp/b05-fp.cjs` 前置实测 `FILE=1205 BYTES=85762`、`SHA=1320021c19e301b39874fdf87ff2d60dd52f0106d2143c760e1eef3388e1138c`。与派单一致。`BYTES` 为 `src/` 与 `tests/` 候选清单字节数。

已读 r3 报告 §5／§7、`artifacts/B10/m3/login-shutdown/test-isolation-fix.md` 和 `REVIEW.md` §1–4。本轮核 r3 F03 的 data URL、解析观察器和替身持有期，以及测试文件差异和直接的启动器、依赖关系。现行文件移除 `registerHooks`、data URL 和可变导出，改用 `t.mock.method` 替换安装版 `ChromeLauncher.prototype.launch`，另预载 `puppeteer-core`。施工席因 `uv_spawn` 未执行验证。过往 r3 69 条和该时点的实体浏览器边界不当作本轮结果。

## 2. 隔离运行证据

Node v24.21.0，仓库根实跑：

```powershell
node --test --test-concurrency=1 tests/integration/lifecycle/1105-exit.test.mjs tests/integration/lifecycle/1105-exit-recovery.test.mjs tests/unit/web/1105-exit-confirm.test.mjs tests/unit/web/exit-flow.test.js tests/integration/server/lifecycle.test.js
```

**25 pass / 0 fail / 0 skip，exit 0**。含两份 1105 集成共 18 条、1 条 1105 前端确认及 6 条既有退出前后端回归。本轮测试包含真实隔离后端子进程退出和 SSE 断开；浏览器边界使用用例替身。未在 r4 重新验收实体 Chrome 或其他批次。

`Get-ChildItem src,tests -Recurse -File` 按 20 KB 钩子后缀筛选，实测 `CODE_COUNT=0`。主文件 14225 B，恢复文件 5035 B，夹具 5086 B。搜索三个生命周期文件无 `registerHooks`、`data:text` 或 `globalThis` 命中。

差异身份补证：按 r3 报告和现有文件反转该测试的 helper、导入及异步调用差异（只在内存），把其 14578 B 的结果替换当前候选清单中这一个文件的条目，按 `D:/tmp/b05-fp.cjs` 的规则重算，精确得到 r3 的 `3496eab4…971b51`。原候选重算是 `1320021c…1138c`。在登记的候选指纹口径下，直接相关生产文件、恢复测试和夹具均无 r3→r4 字节变化。

## 3. F03 缓存、解析与观察器

**PASS。r2/r3 的状态根因已闭合。** `1105-exit.test.mjs:269–300` 的浏览器句柄只进入本次测试的 mock 实现闭包；已移除 data URL 替身模块、可变导出和测试自身的解析钩子。Node 测试结束时自动恢复 `ChromeLauncher.prototype.launch` 及 `fs.existsSync`。直接调用路径为测试 `useBrowser` → 生产 `accounts/browser.js:16–29` → 真实 `puppeteer-core` 入口 → 用例期模拟 launch。

按 r3 §7 的同一测试名、同一旧 data URL、同一外层解析观察器复跑。观察器在用例期间透传给真实解析，测试结束后以新 URL 加载启动器并在真实模块解析后由观察器抛哨兵，避免额外启动浏览器。r3 的旧哨兵会在用例内阻断真实解析，因此对观测方式做了这一调整。

实测：

```text
R4_F03 {"namedPass":1,"oldTestModuleLoads":0,"cachedHandle":false,"sameReal":true,"launchRestored":true,"fsRestored":true,"leakedGlobal":false,"seen":[{"phase":"inside","realFile":true,"launchMockActive":true},{"phase":"after","realFile":true,"launchMockActive":false}]}
```

用例期旧 data URL 加载计数为 0；显式读取同一旧地址时没有 `double.browser`。用例前后比对两个属性的完整描述符均相同；用例内外都解析到真实 Puppeteer 文件，外层观察器在结束后仍被调用，真实模块命名空间身份未变。与 r3 的 `cachedTestBrowser:"object", cachedCloseCalls:1` 相比，原反例在本候选已翻转。两项旧事实（进程级解析污染、缓存句柄）均通过。

## 4. 直接联动、五项判据与熔断

### F04 · FAIL · 新增对第三方内部实现路径的直接依赖

**类别：最高要求 2「依赖接口不依赖实现」，REVIEW §1.3 结构违规。** r3→r4 的新增边是 `tests/integration/lifecycle/1105-exit.test.mjs:12` 直接导入 `puppeteer-core/internal/node/ChromeLauncher.js`，在 `:272` 修改其原型方法以提供替身。安装版 25.16.0 的 `package.json:22` 允许解析 `./internal/*`，被引用的 `ChromeLauncher.js:15–18` 显式标为 `@internal`。生产调用从 `src/server/platform/accounts/browser.js:23–29` 经包根入口，再由 `PuppeteerNode.js:116–132` 委托到它。新测试边直接绑定了该内部文件位置。既有 `CdpBrowser` 深引用在本轮前已存在，留在原有归属。

边界经实跑核实：当前安装版包根运行时具名导出的是同一个类，`R4_DEP_EXPORTS {"chromeRoot":"function","sameChromeClass":true,"cdpRoot":"function","sameCdpClass":true,"namedLaunch":"function"}`。只在审核进程内将这条新增 import 改成从包根取类，原五条启动器集成用例仍通过，`R4_ROOT_IMPORT_PROBE {"sameChromeClass":true,"replacedImportInMemory":1,"pass":5}`。本条判的是已发生的深路径依赖，证据和裁决无需假定未来升级。最小范围是该测试的新增 import 边，保留已验证的用例期替身和恢复机制。

| 要求 | 当轮判断 |
| --- | --- |
| 1 功能与证据 | 1105 两份集成共 18 条，退出相关 25 条全绿；原 F03 缓存与解析反例已翻转，F01/F02 的既有候选代码持续不变。 |
| 2 接口、职责、组合、状态 | 新深引用 F04 阻断。移去 1105 的受控退出测试问题，`useBrowser` 和直接消费者的替身输出都随之消失。生产依赖方向未改，新增代码无 `extends`，本轮新增替身状态局限用例、原型与文件系统接口均恢复，体积合格。 |
| 3 单一权威 | 原替身机制全部移除，主文件的五个调用走同一个 `useBrowser`，无并存的另一套生产规则。 |
| 4 有调用方 | `useBrowser` 由 `launchedChrome`、`swallowingChrome` 消费，二者共五条用例。没有新增生产公开面、判定或回退。 |
| 5 修改空间 | 替身设置集中一处；新版文件路径耦合见 F04，该边可单点处理。 |

**熔断判断**：F03 为 r2/r3 的原状态根因，本轮已关闭。F04 为本轮首次出现的接口依赖问题，和 F03 的缓存持有期是两种根因。没有同一根因连续第三轮未闭合。

## 5. 可复跑探针与结论

**SCOPED_REVIEW: FAIL（1 项新结构阻断 F04）。** F03 已关闭，无熔断。本轮仅写本报告，未提交、未接生产、未用真实凭据。

以下从仓库根 PowerShell 运行。第一块复测 F03，旧 data URL 只在用例结束后由观察器显式读取。第二块使审核进程临时从包根导入同一个类，磁盘上的候选不变。两块实际 exit 0。

### F03 原反例与恢复观察

```powershell
@'
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {registerHooks} from 'node:module';
import {run} from 'node:test';
import {ChromeLauncher} from 'puppeteer-core/internal/node/ChromeLauncher.js';

const real = await import('puppeteer-core');
const beforeLaunch = Object.getOwnPropertyDescriptor(ChromeLauncher.prototype,'launch');
const beforeExists = Object.getOwnPropertyDescriptor(fs,'existsSync');
const testFile = 'tests/integration/lifecycle/1105-exit.test.mjs';
const name = '1105 浏览器已起而导航失败：登录域仍握有它，退出完成时已关闭';
const url = 'data:text/javascript,' + encodeURIComponent(
  '// '+name+'\nexport const double = {};\nexport const launch = async () => double.browser;'
);
const launcherFile = '/platform/accounts/browser.js';
const seen = [];
let oldTestModuleLoads = 0, phase = 'inside';
const sentinel = 'R4_OUTSIDE_LAUNCH_STOP';
const observer = registerHooks({
  load(resolved, context, next) {
    if (phase === 'inside' && resolved === url) oldTestModuleLoads++;
    return next(resolved,context);
  },
  resolve(specifier, context, next) {
    const resolved = next(specifier,context);
    const parent = context.parentURL ?? '';
    if (specifier === 'puppeteer-core' && parent.split('?')[0].endsWith(launcherFile)) {
      seen.push({phase,realFile:resolved.url.startsWith('file:') && resolved.url.includes('/node_modules/puppeteer-core/'),
        launchMockActive:ChromeLauncher.prototype.launch!==beforeLaunch.value});
      // After the test, stop the new call at resolution. No browser launches in this extra check.
      if (phase === 'after') throw Error(sentinel);
    }
    return resolved;
  }
});
try {
  let namedPass = 0;
  const stream=run({files:[testFile],isolation:'none',testNamePatterns:['导航失败：登录域仍握有它']});
  for await (const event of stream) {
    if (event.type==='test:fail') throw event.data.details.error;
    if (event.type==='test:pass' && event.data.name===name) namedPass++;
  }
  assert.equal(namedPass,1);
  assert.equal(oldTestModuleLoads,0);
  assert.deepEqual(Object.getOwnPropertyDescriptor(ChromeLauncher.prototype,'launch'),beforeLaunch);
  assert.deepEqual(Object.getOwnPropertyDescriptor(fs,'existsSync'),beforeExists);
  const sameReal = (await import('puppeteer-core'))===real;
  assert.equal(sameReal,true);
  assert.equal(Object.hasOwn(globalThis,'browser1105'),false);
  phase='cache-read';
  const saved = (await import(url)).double;
  assert.equal(Object.hasOwn(saved,'browser'),false);
  phase='after';
  const {puppeteerLauncher}=await import('./src/server/platform/accounts/browser.js?r4-observe');
  fs.existsSync=()=>true;
  try {await assert.rejects(puppeteerLauncher({}),new RegExp(sentinel));}
  finally {Object.defineProperty(fs,'existsSync',beforeExists);}
  assert.deepEqual(seen,[
    {phase:'inside',realFile:true,launchMockActive:true},
    {phase:'after',realFile:true,launchMockActive:false}
  ]);
  console.log('R4_F03',JSON.stringify({namedPass,oldTestModuleLoads,cachedHandle:Object.hasOwn(saved,'browser'),
    sameReal,launchRestored:ChromeLauncher.prototype.launch===beforeLaunch.value,
    fsRestored:fs.existsSync===beforeExists.value,leakedGlobal:Object.hasOwn(globalThis,'browser1105'),seen}));
} finally {observer.deregister();}
'@ | node -
```

### F04 相同类及直接用例证据

```powershell
@'
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {run} from 'node:test';
const root=await import('puppeteer-core');
const deep=await import('puppeteer-core/internal/node/ChromeLauncher.js');
assert.equal(root.ChromeLauncher,deep.ChromeLauncher);
assert.equal(typeof root.ChromeLauncher,'function');
const file='tests/integration/lifecycle/1105-exit.test.mjs';
let changed=0;
const hook=registerHooks({load(url,ctx,next){
  if(!url.endsWith('/'+file))return next(url,ctx);
  const orig=readFileSync(new URL(url),'utf8');
  const needle="from 'puppeteer-core/internal/node/ChromeLauncher.js';";
  assert.equal(orig.includes(needle),true);
  changed++;
  return {format:'module',shortCircuit:true,source:orig.replace(needle,"from 'puppeteer-core';")};
}});
try {
  let pass=0;
  const suite=run({files:[file],isolation:'none',testNamePatterns:[
    '导航失败：登录域仍握有它','取页失败且首次关窗失败','导航在途时停用',
    '库吞掉关闭失败时','自有浏览器进程结束不了时'
  ]});
  for await(const event of suite) {
    if(event.type==='test:fail')throw event.data.details.error;
    if(event.type==='test:pass'&&event.data.name.startsWith('1105 '))pass++;
  }
  assert.equal(changed,1);
  assert.equal(pass,5);
  console.log('R4_ROOT_IMPORT_PROBE',JSON.stringify({sameChromeClass:true,replacedImportInMemory:changed,pass}));
} finally {hook.deregister();}
'@ | node -
```

