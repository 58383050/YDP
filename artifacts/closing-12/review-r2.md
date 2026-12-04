SECOND_REVIEW_INCREMENTAL: PASS/0

# CLOSING-12 独立二审 r2

## 范围

以上一轮 `artifacts/closing-12/review.md` 为基线，复核 F-01、整改差异和直接消费方，以及工作区 `dist/web`。整改说明见 `artifacts/closing-12/rem-r1.md`。候选以 `dffa1ca7de113e2f7640daf379f3dc94857d4307` 为 Git 基线。

- 派单 B05 / seq 654 对应规则账的 GM-081 回顶义务。本轮据派单正文复核端口登录。新增集成与浏览器用例均按 `ledger/BATCH_PLAN.csv:1099` 的 S08-3/Pixiv（seq 1098）归属。
- 候选 SHA-256。 `browser.js` 为 `6c280e977e4a1901aad8c602b71bd95ccbdd6ce9f2843dda2337918122617c20`，`login.js` 为 `8a56c51ad206381394f18ac6973bbb05e2548a8ca67dc6db2860c5f7405e26f2`，`pixiv-session.js` 为 `acba7d2c41d0a2c0afe713f6c3ff7294f0e1b1b508232fd9e1425cee263756cd`。

## F-01

**F-01 闭合。** `src/server/platform/accounts/login.js:138–167` 仅为 Pixiv 端口登录接入受控浏览器的首页取证。Node 首页 403 后，`pixiv-session.js:34–46` 核对浏览器首页的同源 HTTP 200、导航前后的完整会话 Cookie 以及首页 `self` UID。通过时 `login.js:184–194` 走既有端口绑定，随后 `src/server/platform/routes.js:39–44` 的 GET 返回绑定结果。

- 独立本地 API 探针用 Playwright 启动 Chrome、以真实 Puppeteer CDP 句柄接入，从当前 `browser.js:59–79` 执行原样 Cookie 和首页取证函数。以临时库装配既有平台路由，受控浏览器与 Node 通过同一环回代理访问假站点。仅发送一次端口登录 POST，并查询流程与账号 GET。实际输出如下。

  ```text
  {"posts":1,"nodeStatuses":[403],"flow":"success","getStatus":200,"account":{"accountUid":"777","email":null,"name":"pixiv-user"},"sameProxyHomepageRequests":2}
  ```

- 生产首页读取函数经真实 Puppeteer CDP 的三例对照中，Node 均收到 403，同会话匹配返回 `ok:true`，匿名和 UID 不符返回 `status_403`。三次取证均关闭临时页。`tests/integration/platform/1098-pixiv-port-browser-session.test.mjs:7` 独立复跑还确认，同 UID 会话更换时失败且 GET 为空。
- 用同一合成首页响应在内存执行 Git 基线和当前 `verifyPixivSession`。Node 403 时，基线返回 `status_403`，当前在同源会话匹配时返回 `ok:true`。当前改为异源证据或省略浏览器读取能力时，均返回 `status_403`。对照探针退出码 0。
- 浏览器回归走现有 `dist/web`。两端均返回 403 时卡片保持未登录并显示原因，受控 Chromium 会话通过时卡片显示正确绑定，退出后恢复未登录。
- **W-01 · 启动验证边界。** 单独运行候选和 Git 基线的默认 Puppeteer 启动器时，本地假代理环境下均在 30 秒后返回 `TimeoutError`，假站点均收到 0 次请求。该现象在 `browser.js:24–46` 的既有启动阶段即可复现。上述业务探针以 Playwright 启动 Chrome，再接入真实 Puppeteer CDP，覆盖登录窗口已建立后的取证和绑定。实站登录未验证。

<details>
<summary>同代理 Puppeteer CDP 探针复现代码</summary>

在仓库根目录通过标准输入运行 `node --input-type=module -`。

```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { connect } from 'puppeteer-core';
import { listenFree } from './tests/integration/_listen.js';
import { startPlatformEnv, fakeProxyLine, call } from './tests/integration/platform/_fixture.js';
import { httpGet } from './src/server/platform/http-get.js';

const source = fs.readFileSync('src/server/platform/accounts/browser.js', 'utf8');
const { readHomepage, cookieHeader } = await import('data:text/javascript;base64,' + Buffer.from(source + '\nexport { readHomepage, cookieHeader };').toString('base64'));
const portProbe = http.createServer();
const cdpPort = await listenFree(portProbe);
await new Promise(resolve => portProbe.close(resolve));
const cleanup = [];
const hooks = { after: (fn) => cleanup.push(fn) };
const proxy = await fakeProxyLine(hooks, { loopbackOnly: true });
const chrome = await chromium.launch({ channel: 'chrome', args: [
  `--remote-debugging-port=${cdpPort}`,
  `--proxy-server=${proxy.url}`,
  '--proxy-bypass-list=<-loopback>',
] });
let native;
let env;
try {
  native = await connect({ browserURL: 'http://127.0.0.1:' + cdpPort, defaultViewport: null, protocolTimeout: 5000 });
  const nodeStatuses = [];
  env = await startPlatformEnv(hooks, {
    async browserLauncher({port, loginUrl}) {
      assert.equal(port, 7911);
      const page = await native.newPage();
      assert.equal((await page.goto(loginUrl, {waitUntil: 'domcontentloaded', timeout: 5000})).status(), 200);
      return {
        cookies: () => cookieHeader(page, new URL(loginUrl).origin),
        readPixivHomepage: (url) => readHomepage(native, url),
        accountDetails: async () => null,
        close: () => page.close(),
      };
    },
    async request(url, { egress, headers, ...options }) {
      assert.deepEqual(egress, { kind: 'port', port: 7911 });
      const result = await httpGet(url, { ...options,
        headers: { ...headers, 'x-test-client': 'node' },
        egress: { kind: 'proxy', url: proxy.url } });
      nodeStatuses.push(result.status);
      return result;
    },
  });
  env.fakeP.state.nodeHomeForbidden = true;
  const endpoint = '/api/platform/ports/7911/account';
  let posts = 0;
  const started = await call(env.origin, 'POST', endpoint);
  assert.equal(started.status, 200);
  posts++;
  let flow;
  for (let n = 0; n < 100; n++) {
    ({json:flow} = await call(env.origin, 'GET', '/api/platform/login/' + started.json.flowId));
    if (flow.status === 'success' || flow.status === 'failed') break;
    await sleep(50);
  }
  const { status, json:account } = await call(env.origin, 'GET', endpoint);
  const proxyHomes = proxy.state.forward.filter(({path}) => path === env.fakeP.origin + '/').length;
  assert.equal(flow.status, 'success', flow.reason);
  assert.equal(status, 200);
  assert.deepEqual(account, {accountUid:'777',email:null,name:'pixiv-user'});
  assert.deepEqual(nodeStatuses, [403]);
  assert.equal(proxyHomes, 2);
  console.log(JSON.stringify({posts,nodeStatuses,flow:flow.status,getStatus:status,account,sameProxyHomepageRequests:proxyHomes}));
} finally {
  await env?.login.shutdown();
  native?.disconnect();
  await chrome.close();
  for (const close of cleanup.reverse()) await close();
}
```

</details>

## 本轮差异及构建

- 第 2 项模块化。浏览器句柄负责提供 Cookie、响应与生命周期，身份核验由 Pixiv 会话模块收敛，流程模块只装配能力并提交绑定。移走浏览器登录操作时，句柄上的观察和关闭能力一同失去用途。新增零深引用、零继承、零模块级可变状态，实际调用可脱离 UI。
- 第 3–5 项。Node 与浏览器的首页身份判定均经过 `verifyIdentity`，Cookie 格式均由 `sessionCookie` 解析，端口绑定只走 `completePortLogin`。浏览器能力有真实调用点，状态、同源、完整会话和 UID 的条件各约束一项实际观测。账号信息和状态继续走端口 GET 与流程 GET。
- 直接消费方。账号设置的登录及后台端口资格核验未注入浏览器首页读取能力，沿用 Node 核验。相关定向测试覆盖端口隔离、超时重试、403 和 429 分类。既有资格测试的固定端口被占用，运行其退化断言。F-01 独立探针经临时端口验证了代理到假站点的实链。
- 使用 `vite.config.js` 在内存构建，设置 `configFile: false`、`build.write: false`，比较生成字节与 `dist/web`。退出码 0，三个产物均为 `MATCH`，分别为 `index.html`（445 B）、`assets/index-Z1Ec18RP.js`（656340 B）、`assets/index-IQ0yRl_v.css`（826582 B）。

## 门禁

| 独立命令或检查 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1` | 2669 项，2668 通过、0 失败、1 跳过，`duration_ms 515657.6819`，退出码 0 |
| `src/`、`tests/` 代码后缀扫描 | `CODE_COUNT=0`，1393 件，最大 `src/server/identity/repository.js` 19957 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1881` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`zip_compared: true` |
| `git --no-optional-locks -c core.whitespace=cr-at-eol diff --check` | 退出码 0 |
| `node --test --test-concurrency=1 tests/integration/platform/1098-pixiv-port-browser-session.test.mjs tests/integration/platform/262-port-accounts.test.mjs tests/integration/platform/654-port-login-timeout.test.mjs tests/integration/platform/port-qualification.test.js tests/integration/platform/refresh-challenge.test.js` | 14 通过、0 失败，退出码 0 |
| `node node_modules/@playwright/test/cli.js test --config artifacts/closing-12/playwright.local.config.mjs 1098-pixiv-port-login-forbidden 262-source-ports-and-gallery-import --output <临时目录>` | Chromium 6 通过、0 失败，退出码 0 |

F-01 闭合 1/1，本轮新增阻断 0，验证边界 1。候选五项判据与派单门禁通过。

CLOSING12_AUDIT_R2: PASS
