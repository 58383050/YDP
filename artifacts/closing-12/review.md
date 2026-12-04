SECOND_REVIEW_FULL: FAIL/1

# CLOSING-12 独立二审 r1

## 审核范围与候选

- 派单标识为 B05 / SEQ=654。按本轮派单正文审核 7911 端口账号登录 `status_403` 的根因修复、直接消费方及现有 `dist/web` 构建产物。
- 候选基线 `dffa1ca7de113e2f7640daf379f3dc94857d4307`。产品源码变更只有 `src/web/dashboard/PortAccount.vue`，另有测试夹具变更和新增的端口登录浏览器用例。
- 候选 SHA-256 已记录。`PortAccount.vue` 为 `93143af2259631af8fbcd993f27285b769c57907ef421629e2e7d32eaf646dea`，`_fixture.js` 为 `539c548cc98e2235ec458faeaa8ad88185f3e23d1a67361e709f3959fc380329`，`262-port-login-forbidden.spec.js` 为 `e1a6201a998effe762d9d6d7a6d28d1e0520927d4d55bd7a9b91b612d224bd1d`。
- `ledger/BATCH_PLAN.csv:655` 和需求原件 `02_现行规则原件_已修正/GM_F05.json:1` 将 seq 654 定义为 GM-081「用户手动改变勾选画师范围时，瀑布流重新从顶部显示」。`artifacts/B05/rule-table.md:79` 已列回顶证据。登录故障以本轮明示义务和续跑派单为准，对照 `S_CURRENT.json:1` 中 `S08-3/Pixiv` 的受控浏览器自动提取、验证及账号隔离要求。另据 `ledger/BATCH_PLAN.csv:263`，新增用例文件名前缀 `262` 对应 B04 `G-CAND-276`，实际义务是画师任务详情的来源进度。`tools/export-contract.mjs:75–84` 按前缀建立检索索引，该用例会被索引到 262。记录为归属观察，现有账目未改。

## 阻断项

**F-01 · 功能完整，`REVIEW.md` §1.1。受控浏览器已经提供会话 Cookie 时，7911 仍因 Node 首页探测返回 403 而无法绑定。**

- `src/server/platform/routes.js:39–44` 将端口登录交给 `startLogin`。`src/server/platform/accounts/login.js:125–132` 为 7911 启动受控浏览器并设定端口出网，`:145–151` 取 Cookie 和 UID 后调用会话校验。`src/server/platform/accounts/pixiv-session.js:16–24` 用同一 Cookie 通过该端口请求首页，并把 403 转成 `status_403`。`login.js:153–167` 随即将流程置为失败，只有校验成功才进入 `:181–191` 读取浏览器账号资料并绑定。
- `src/web/api.js:45–61` 通过既有端点读取流程状态。候选的 `src/web/dashboard/PortAccount.vue:57–65` 在失败时显示新提示并返回。`tests/e2e/dashboard/262-port-login-forbidden.spec.js:25–46` 在 403 时断言「尚未登录」及退出按钮不可用，随后撤掉假站点的 403 并再次点击登录。独立复跑该用例 1 通过，覆盖失败提示和站点恢复后的手动重登。
- 用 `node --input-type=module -` 执行独立本地探针。以 `tests/integration/platform/_fixture.js:347–385` 的真路由和临时库起应用，注入从假站点登录响应取 Cookie、可返回同 UID 账号资料的浏览器替身。真实本地 HTTP 代理转发探测请求。两轮均调用 `POST /api/platform/ports/7911/account`，轮询 `GET /api/platform/login/:flowId`，再查询 `GET /api/platform/ports/7911/account`。403 对照 200 的实际输出如下，`detailsCalls` 为两轮累计读取浏览器账号资料的次数。

  ```text
  {"status":403,"cookiePresent":true,"flow":"failed","reason":"status_403","account":null,"detailsCalls":0}
  {"status":200,"cookiePresent":true,"flow":"success","reason":null,"account":{"accountUid":"777","email":null,"name":"browser-account"},"detailsCalls":1}
  LOCAL_PROBE_EXIT=0
  ```

- 复审验收断言应覆盖一次端口登录请求中浏览器身份与 Cookie 已得到可靠核验、Node 首页探测仍返回 403 时，登录成功且 GET 返回正确绑定。执行报告第 5–8 行亦记录交付仅覆盖提示及重试，现场 403 的返回方与成因尚无证据。

<details>
<summary>独立探针复现代码</summary>

从仓库根目录用 `node --input-type=module -` 运行下列代码。

```js
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { fakeProxyLine, startPlatformEnv, call } from './tests/integration/platform/_fixture.js';
import { httpGet } from './src/server/platform/http-get.js';

const cleanup = [];
const hooks = { after: (fn) => cleanup.push(fn) };
const proxy = await fakeProxyLine(hooks);
let env;
let detailsCalls = 0;
const checks = [];
try {
  env = await startPlatformEnv(hooks, {
    async browserLauncher() {
      const login = await fetch(env.fakeP.origin + '/login.php');
      const cookie = login.headers.get('set-cookie').split(';')[0];
      return {
        cookies: async () => cookie,
        accountDetails: async () => {
          detailsCalls++;
          return { uid: '777', username: 'browser-account' };
        },
        close: async () => {},
      };
    },
    async request(url, { egress, ...options }) {
      assert.deepEqual(egress, { kind: 'port', port: 7911 });
      const result = await httpGet(url, { ...options, egress: { kind: 'proxy', url: proxy.url } });
      checks.push({ status: result.status, cookiePresent: Boolean(options.headers?.cookie) });
      return result;
    },
  });
  hooks.after(() => env.login.shutdown());
  const endpoint = '/api/platform/ports/7911/account';
  for (const forbidden of [true, false]) {
    env.fakeP.state.homeForbidden = forbidden;
    const { json: started } = await call(env.origin, 'POST', endpoint);
    let flow;
    for (let i = 0; i < 100; i++) {
      ({ json: flow } = await call(env.origin, 'GET', '/api/platform/login/' + started.flowId));
      if (flow.status === 'failed' || flow.status === 'success') break;
      await sleep(20);
    }
    const { json: account } = await call(env.origin, 'GET', endpoint);
    const result = { ...checks.at(-1), flow: flow.status, reason: flow.reason, account, detailsCalls };
    console.log(JSON.stringify(result));
    assert.equal(result.cookiePresent, true);
    if (forbidden) {
      assert.equal(result.status, 403);
      assert.equal(result.flow, 'failed');
      assert.equal(result.reason, 'status_403');
      assert.equal(result.account, null);
      assert.equal(detailsCalls, 0);
    } else {
      assert.equal(result.status, 200);
      assert.equal(result.flow, 'success');
      assert.equal(result.account.name, 'browser-account');
      assert.equal(detailsCalls, 1);
    }
  }
  assert.equal(checks.length, 2);
} finally {
  for (const close of cleanup.reverse()) await close();
}
```

</details>

## 其余判据与构建产物

- 第 2 项模块化。`src/web/dashboard/PortCard.vue:20` 渲染 `PortAccount`，后者经 `src/web/api.js:45–61` 消费路由公开状态。移走端口账号交互，组件内读取、登录、退出及反馈一起失去用途。候选新增零 import、零 `extends`、零全局或模块级可变状态，服务端领域可独立于 UI 测试。体积检查见门禁。
- 第 3 项权威实现。服务端校验和绑定各走原有路径，新增 UI 分支只投影失败状态。第 4 项可达性。本地假站点 403 命中该分支，卡片状态区实际渲染该提示，无新增公开面。第 5 项修改空间。HTTP 状态到流程原因的映射仍由服务端生成，卡片内集中控制新提示，夹具仅提供测试场景。第 2–5 项在本轮变更范围内无阻断。
- 以现有 `vite.config.js` 调用 Vite `build`，设 `configFile: false` 和 `build.write: false` 后对内存产物逐字节比较。退出码 0，755 模块转换成功。`dist/web/index.html`（445 B）、入口 JS `index-Z1Ec18RP.js`（656340 B）及 CSS `index-IQ0yRl_v.css`（826582 B）均 `MATCH`。浏览器回归通过 `tests/e2e/fixtures/waterfall-env.js:53–55`、`:143` 托管该 `dist/web`，读取到新提示。构建输出 Sass 弃用警告。

## 运行门禁

| 独立命令或检查 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1` | `tests 2664 / pass 2663 / fail 0 / skipped 1`，`duration_ms 509243.1161`，退出码 0 |
| `src/`、`tests/` 代码后缀体积扫描 | `CODE_COUNT=0`，共 1392 件，最大 `src/server/identity/repository.js` 19957 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，153 条 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1887` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`zip_compared: true` |
| `git --no-optional-locks diff --check` | 退出码 0 |
| `node --test --test-concurrency=1 tests/integration/platform/262-port-accounts.test.mjs tests/integration/platform/654-port-login-timeout.test.mjs` | 2 通过，0 失败 |
| `node node_modules/@playwright/test/cli.js test --config artifacts/closing-12/playwright.local.config.mjs 262-port-login-forbidden 262-source-ports-and-gallery-import --output <临时目录>` | Chromium 6 通过，0 失败，退出码 0 |

CLOSING12_AUDIT_R1: FAIL
