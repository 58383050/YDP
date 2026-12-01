# B10 M3 退出链整改 r2（F01／F02／F03，seq 1105）

状态：**代码已改完，一条测试都没有运行**（`uv_spawn`）；四条用例待新增文件授权（§3.1）。不构成收口。

## 1. 范围与授权

- 来源：`artifacts/B10/review/B10-m3-login-full-r2.md` F01、F02、F03。
- 授权：`shared-login-change-declaration.md`、`shared-routes-change-declaration.md`、`exit-chain-remediation-declaration.md`（均在 `artifacts/B10/m3/`）。
- **不需要改授权外文件**。`import/queue.js`、`wiring/import-domain.js`、`backup/daily.js`、`shell/exit-flow.js` 均未改。

## 2. 根因与阶段顺序核对

原顺序：关 SSE → 排空 → 停日备 ‖ 导入 `shutdown` ‖ 登录 `shutdown` → 停监听 → 报完成 → 退进程。

| 步骤 | 能否失败 | 能否撤回 | 依据 |
|---|---|---|---|
| 关 SSE | 否 | 能（前端重订阅） | `artist-panel/stream.js:53–56` 只清订阅者 |
| 停日备 | 否 | 本链内无撤回 | `backup/daily.js:180–186` 只清定时器 |
| 导入 `shutdown` | 否 | 否 | `import/queue.js:76–81` 置 `closing`、撤销待办；返回的 `running` 不拒绝（`:56–66` 吞掉执行错误） |
| 登录 `shutdown` | **能**（关窗） | 能 | 状态都在 `accounts/login.js` 内 |

- **F01**：唯一会失败的步骤与两个撤不回的步骤并发执行，失败时后两者已经生效；登录域的 `exiting` 也不复位。修法是调整顺序，不加恢复口。
- **F02**：`CdpBrowser.close`（`puppeteer-core/lib/puppeteer/cdp/Browser.js:424–434`）吞掉关闭回调的错误照常 resolve，启动器把 resolve 当作关完。且库的回调有单向闸（`node/BrowserLauncher.js:157–164`），再调一次不会再结束进程。
- **F03**：用例的解析钩子在文件加载时注册、不注销、不看调用方，经 `globalThis` 传句柄。

## 3. 用例与红态

在树内（`tests/integration/lifecycle/1105-exit.test.mjs`）：

| 用例名 | 覆盖 |
|---|---|
| `1105 关窗失败后可照常使用：登录、导入与日备未停，排队导入不在退出途中开跑也不被撤销` | F01；真实 HTTP、`createRoutes`、登录域、导入域；日备是计数替身 |
| `1105 退出响应先等受控浏览器关闭，再停日备、等导入，全部完成后才写出` | 改自原完成时序用例，断言改为新顺序 |
| `1105 库吞掉关闭失败时，自有浏览器进程结束之前不算关闭完成` | F02；安装版 `CdpBrowser.close` |
| `1105 自有浏览器进程结束不了时退出失败，再次退出重新结束它` | F02 失败与重试 |
| 原有三条启动器用例 | F03：钩子只命中 `accounts/browser.js` 的导入，用例结束 `deregister()`；不再经 `globalThis` |

删掉了原参数化用例 `1105 {受控浏览器关闭|导入清理}首次失败…` 两条：

- 浏览器一支并入上表第一条（500、仍监听、未退进程、重试 200、停监听、退出码 0）。
- 导入一支测的是生产中到不了的路径：导入 `shutdown` 不会拒绝（见 §2 表）。新顺序下若它拒绝，登录域和日备也不会恢复。

### 3.1 缺授权、未进树的四条用例

加上这四条，测试文件约 26 KB（按行数估），超过 20000 B。拆分须新增两个**不在本单 MUTATE** 的文件，本轮没有建：

- `tests/integration/lifecycle/_exit-fixture.mjs`：迁出 `loginEnv`、`browser`、`memoryDb`、`compose`、`serve`、`realImport`、`until`、`queueImport`（调用方是两个 1105 测试文件）。
- `tests/integration/lifecycle/1105-exit-recovery.test.mjs`：下面四条。

下面是原文，**从未运行，不作证据**。它们守的是本轮新增行为：后两条分别对应 `login.js` 的 `failFlow` 归属判断和 `status === 'failed'` 丢弃判断。**授权落盘前这两处判断没有在树用例。**

```js
test('1105 导入进行中关窗失败：再次退出仍等该导入完成才报完成', async (t) => {
  let imported;
  let closes = 0;
  const handle = browser();
  handle.close = async () => {
    closes += 1;
    if (closes === 1) throw new Error('close_refused');
  };
  const login = loginEnv(t, async () => handle);
  const { db, importDomain, file } = realImport(t, {
    onImported: () => new Promise((resolve) => { imported = resolve; }),
  });
  const { call, server } = await serve(t, login, { db, importDomain });

  await queueImport(call, file);
  await until(() => imported);
  assert.equal((await call('/api/platform/login', { platform: 'P' }))[0], 200);
  assert.equal((await call('/api/exit'))[0], 500);
  let reply = null;
  const retry = call('/api/exit').then((value) => { reply = value; });
  await until(() => closes === 2);
  await delay(50);
  assert.equal(reply, null, '导入未完成就报了完成');
  assert.equal(server.listening, true);
  imported();
  await retry;
  assert.deepEqual(reply, [200, { ok: true }]);
});

test('1105 一个窗口关闭失败后再次退出，仍等另一个在途关闭完成', async (t) => {
  let pCloses = 0;
  let dClosed;
  let dCloses = 0;
  const handles = { P: browser(), D: browser() };
  handles.P.close = async () => {
    pCloses += 1;
    if (pCloses === 1) throw new Error('close_refused');
  };
  handles.D.close = () => {
    dCloses += 1;
    return new Promise((resolve) => { dClosed = resolve; });
  };
  const login = loginEnv(t, async ({ platform }) => handles[platform]);
  login.startLogin('P');
  login.startLogin('D');
  await delay(0);
  await assert.rejects(login.shutdown(), { message: 'close_refused' });
  let done = false;
  const retry = login.shutdown().then(() => { done = true; });
  await delay(0);
  assert.equal(done, false);
  dClosed();
  await retry;
  assert.equal(pCloses, 2);
  assert.equal(dCloses, 1);
});

test('1105 退出失败恢复登录后，旧流程迟到的启动失败不顶掉新流程', async (t) => {
  const failing = browser();
  let dCloses = 0;
  failing.close = async () => {
    dCloses += 1;
    if (dCloses === 1) throw new Error('close_refused');
  };
  let rejectOld;
  let pLaunches = 0;
  const login = loginEnv(t, ({ platform }) => {
    if (platform === 'D') return Promise.resolve(failing);
    pLaunches += 1;
    if (pLaunches > 1) return Promise.resolve(browser());
    return new Promise((_, reject) => { rejectOld = reject; });
  });
  login.startLogin('D');
  login.startLogin('P');
  await delay(0);
  await assert.rejects(login.shutdown(), { message: 'close_refused' });
  const fresh = login.startLogin('P');
  rejectOld(new Error('late_launch_failure'));
  await delay(10);
  assert.equal(login.startLogin('P').flowId, fresh.flowId);
  assert.equal(pLaunches, 2);
});

test('1105 退出失败恢复登录后，旧流程迟到的校验通过仍不落盘', async (t) => {
  let release;
  let requested;
  const arrived = new Promise((resolve) => { requested = resolve; });
  const site = http.createServer((req, res) => {
    release = () => res.end(JSON.stringify({ id: '7', name: 'n' }));
    requested();
  });
  const port = await listenFree(site);
  t.after(() => {
    site.closeAllConnections();
    site.close();
  });
  const handles = { P: browser(), D: browser() };
  handles.D.cookies = async () => 'session=1';
  let pCloses = 0;
  handles.P.close = async () => {
    pCloses += 1;
    if (pCloses === 1) throw new Error('close_refused');
  };
  const db = memoryDb(t);
  db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'D'").run(`http://127.0.0.1:${port}`);
  let saved = 0;
  const login = createAccountLogin({
    db,
    repo: { ...createAccountRepository(db), saveCredential: () => { saved += 1; } },
    credentialKey: 'test-only-key',
    publish: () => {},
    dataDir: os.tmpdir(),
    pollMs: 10,
    browserLauncher: async ({ platform }) => handles[platform],
  });
  t.after(() => login.cancelFlow('P'));
  login.startLogin('P');
  const { flowId } = login.startLogin('D');
  await arrived;
  await assert.rejects(login.shutdown(), { message: 'close_refused' });
  release();
  await delay(100);
  assert.equal(saved, 0);
  assert.equal(login.holdsSession('D', '7'), false);
  assert.equal(login.getFlow(flowId).reason, 'app_exit');
});
```

### 3.2 红态

**未取得。** 用例先于实现写盘，但进程起不来。按读码推断（不是实测），对实现前代码应失败的是：第一条恢复用例、完成时序用例、两条 F02 用例。

## 4. 实现

| 义务段 | 位置 | 做法 |
|---|---|---|
| 不提前进入撤不回的清理 | `http/routes.js` `onExit` | 先等登录域关窗，成功后才停日备、清导入 |
| 失败后恢复登录 | `accounts/login.js` `shutdown` | 关窗拒绝时复位 `exiting` 再抛出 |
| 迟到结果仍丢弃 | `login.js` 轮询 | `if (exiting)` 改为 `if (flow.status === 'failed')` |
| 旧流程不顶掉新流程 | `login.js` `failFlow` | 只摘除属于自己的在途登记 |
| 退出途中排队导入不开跑 | `lifecycle/routes.js` | 以既有退出锁向导入域的 `registerWorker` 报忙；锁解开即恢复 |
| 关闭完成＝自有进程结束 | `accounts/browser.js` `close` | 库 `close()` 后进程仍在，则对 `browser.process()` 调 `kill()` 并等 `exit`；`kill` 被拒经 `error` 事件抛出 |

报忙登记的理由：原先排队请求在确认退出时立刻撤销。顺序后移后，若不拦，它会在关窗期间开跑（GM-257：后端关闭时未开始的请求撤销）。退出失败时请求保持 `queued`，之后照常执行。

行为变化：

- 排空阶段（关 SSE 后最长 3 秒）排队导入也不开跑。
- 停用账号时正在进行的校验，迟到的通过结果现在也丢弃。这是同一判断带来的，r1 观察项 O01 应随之消除，须审核复核。
- 导入进行中关窗失败时，首次直接回 500，不等该导入；重试成功时照常等它。

限制：

- 关窗失败后在途登录流程已结束（`app_exit`），用户须重新发起。
- 若某平台旧窗口始终关不掉，同一 profile 的新登录会启动失败（`browser_launch_failed`）；另一平台不受影响。手动关掉窗口后可再登录。未用真实 Chrome 验证。
- `kill()` 只针对自有主进程，不按进程名匹配。Windows 上子进程是否随之全部退出未实测。
- 进程收到 `kill` 却一直不结束时，退出请求挂起，不报成功；没有加超时。

## 5. 联动核对（读码所得，未实跑）

- 调用边：`lifecycle/routes.js` `onExit` ← `http/routes.js` → `login.shutdown` → `closeBrowser` → `handle.close`（`browser.js`）。
- **B07 日备**：`782-exit-drain.test.js` 直接装配 `createLifecycleRoutes`，不传 `registerWorker`，走可选调用。
- **B07 导入**：`queue.js` 与 `import-domain.js` 未改；`793`、`1071` 直测队列。
- **B06 封面**：同样经 `registerWorker` 登记，现在多一个登记者。若有测试只捕获最后一次登记，会拿到退出锁的那个；Grep 起不来，**未搜过**。
- **前端**：`exit-flow.js` 未改；失败后重开 SSE、可取消。
- **B02／B08**：失效事实发布与账号 UID 传递未改；偏好包接线未改。

## 6. 实际验证与未执行项

| 尝试 | 结果 |
|---|---|
| Bash：`node --version && git status`；`node --test … 1105-exit.test.mjs` | `EUNKNOWN: unknown error, uv_spawn` |
| PowerShell：列目录；跑 1105 并量文件字节 | 同上 |
| Glob、Grep | 同上 |

**本轮一条测试都没有运行**，只用了 Read／Write／Edit。文件大小、语法、归属快照、gate 均未验证。须特别核对：

1. `1105-exit.test.mjs` 实际字节数。按行数估约 19 KB，余量很小。
2. `puppeteer-core/internal/cdp/Browser.js` 深导入能解析。
3. `deregister()` 后解析确实恢复（Node 24.21 未实测）。

在仓库根运行：

```powershell
node --test --test-concurrency=1 tests/integration/lifecycle/1105-exit.test.mjs
node --test --test-concurrency=1 tests/unit/web/1105-exit-confirm.test.mjs tests/unit/web/exit-flow.test.js tests/integration/server/lifecycle.test.js tests/integration/backup/782-exit-drain.test.js tests/unit/import/793-exit.test.js tests/unit/import/1071-running-exit.test.js
node --test --test-concurrency=1 tests/integration/platform/812-startup-refresh-lapse-account.test.mjs tests/integration/platform/refresh.test.js tests/integration/platform/accounts.test.js tests/integration/platform/504-account-login-state.test.mjs tests/integration/notifications/1054-login-restart.test.js tests/integration/misc-search/526-create-routes-wiring.test.js
node --test
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B03
node tools/verify-readers.mjs
```

取红：把四个生产文件临时还原到 r2 审核候选（`SHA=834b9419…8d0d2db2d`）后跑第一条命令。r2 §6 的探针 A、C、UI_CANCEL 断言的是旧行为，现在应当不再成立。

## 7. 当前候选

- 工作树未提交，叠加在 r2 审核候选之上。改动：`accounts/login.js`、`accounts/browser.js`、`lifecycle/routes.js`、`http/routes.js`、`1105-exit.test.mjs`、本报告。
- 新指纹未计算，r2 指纹已失效。
- **不构成收口**：红态、绿态、gate 未取得，§3.1 的拆分待授权。

## 8. 最高要求 2–5 自证

施工方自述，不替代审核。

- **2 模块化**：只经既有接口（`login.shutdown`、导入域 `registerWorker`、启动器 `close`）；无新 `extends`、无逆向依赖；无新状态持有者，报忙直接读既有 `exit-lock`。`close` 的完成含义写在启动器文件头。20 KB 上限见 §3.1、§6，**未实测**。
- **3 不套补丁**：没有给导入和日备加恢复口，改的是清理顺序；关窗完成事实只在启动器一处。
- **4 不加不存在的判定**：进程已退出的提前返回由正常关闭走到，`kill` 路径由库吞错走到；可选调用对应无导入域的装配。`failFlow` 归属判断和迟到丢弃的触发用例在 §3.1，**尚未进树**。
- **5 修改空间**：退出顺序只在 `onExit`；报忙与退出锁是同一事实，没有第二份标志。
