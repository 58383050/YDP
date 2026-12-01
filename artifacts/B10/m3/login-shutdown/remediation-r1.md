# B10 M3 退出链整改 r1（F01／F02，seq 1105）

状态：**代码与用例已写完，一条测试都没有运行**（`uv_spawn`）。红态、绿态、gate、候选指纹全部未取得，不构成收口，须由能起进程的席位取证。

## 1. 范围与授权

- 来源：`artifacts/B10/review/B10-m3-login-full-r1.md` F01、F02。
- 授权：`shared-login-change-declaration.md`、`shared-routes-change-declaration.md`、`exit-chain-remediation-declaration.md`（均在 `artifacts/B10/m3/`）。
- 本轮改动：

| 文件 | 改动 |
|---|---|
| `src/server/platform/accounts/login.js` | 仅 `closeBrowser` |
| `src/server/platform/accounts/browser.js` | 取页／导航失败时交还可关闭资源 |
| `src/server/lifecycle/routes.js` | 清理失败出口；退出锁补 `@state-holder exit-lock` |
| `tests/integration/lifecycle/1105-exit.test.mjs` | 新增 6 条用例；组合根装配提为 `compose`，原用例断言未改 |
| 本报告 | 新建 |

- `src/server/http/routes.js` 在授权内，本轮**未改**。seq 84 接线、`markSessionInvalid`／`verifyStored`（B02 账号失效 UID）未改。

## 2. 根因

- **F01**：`closeBrowser` 把失败的关闭 Promise 永久记在 `flow.closing`，再次退出拿到同一个拒绝；`/api/exit` 对 `onExit` 拒绝没有出口，退出锁不解。导入清理拒绝走同一缺口。
- **F02**：`puppeteerLauncher` 在 `launch` 成功后才返回句柄，取页或导航抛错时浏览器无人持有；登录域把启动失败一律当作没有窗口。

## 3. 用例与红态

新增用例（均在 `1105-exit.test.mjs`）：

| 用例名 | 覆盖 |
|---|---|
| `1105 受控浏览器关闭首次失败：回失败且不停监听，再次退出成功后才停监听并报完成` | F01；真实 HTTP、真实 `createRoutes`、真实登录域 |
| `1105 导入清理首次失败：回失败且不停监听，再次退出成功后才停监听并报完成` | 导入清理经同一出口（导入域为替身） |
| `1105 停用时关窗失败的旧流程，退出时重新关闭` | F01 旧流程残留、停用联动 |
| `1105 浏览器已起而导航失败：登录域仍握有它，退出完成时已关闭` | F02；生产 `puppeteerLauncher`，只替换 `puppeteer-core` |
| `1105 浏览器已起而取页失败且首次关窗失败：退出时再次关闭` | F01＋F02 |
| `1105 导航在途时停用并退出，导航随后失败仍关闭浏览器后才完成` | 在途启动、停用、退出 |

原有 7 条保留（正常退出、真实后端进程、启动中退出、在线校验中退出、拒绝新登录、取消后退出、完成时序）。

**红态：未执行。** 用例先于实现写盘，但当时就跑不起来（`uv_spawn`）。下面的命令只在内存里撤掉本轮三处实现改动，不写仓库，供独立席位补取红态（仓库根，PowerShell）：

```powershell
$hook = @'
import { registerHooks } from 'node:module';
const undo = {
  '/accounts/login.js': [['.catch((err) => err.handle)', '.catch(() => null)'], ['flow.closing = null;', '']],
  '/accounts/browser.js': [['throw Object.assign(err, { handle: { close } });', 'throw err;']],
  '/lifecycle/routes.js': [['exiting = false; // 清理未完成', '//'], ['writeJson(res, 500, { ok: false, error: err.message });', 'throw err;']],
};
registerHooks({ load(url, context, next) {
  const out = next(url, context);
  const key = Object.keys(undo).find((k) => url.endsWith('/src/server' + (k === '/lifecycle/routes.js' ? k : '/platform' + k)));
  if (!key) return out;
  let source = Buffer.from(out.source).toString('utf8');
  for (const [from, to] of undo[key]) {
    if (!source.includes(from)) throw new Error('red_patch_miss ' + from);
    source = source.replace(from, to);
  }
  return { ...out, source };
} });
'@
node --import ("data:text/javascript," + [uri]::EscapeDataString($hook)) tests/integration/lifecycle/1105-exit.test.mjs
```

按读码推断的结果（**不是实测**）：新增 6 条失败，原有 7 条通过。

## 4. 实现

| 义务段 | 位置 | 做法 |
|---|---|---|
| 关窗失败可重试 | `login.js` `closeBrowser` | 失败后清掉 `flow.closing` 并继续抛出；成功结果照旧复用 |
| 导航失败仍持有资源 | `browser.js` `puppeteerLauncher` | 取页／导航抛错时抛原错误，附 `err.handle = { close }` |
| 同上，消费端 | `login.js` `closeBrowser` | 启动失败取 `err.handle`；`runFlow → failFlow` 立即关，关不掉则退出时再关 |
| 失败如实反馈、解锁 | `lifecycle/routes.js` `/api/exit` | `onExit` 拒绝 → 500 `{ok:false,error}`，解锁，不停监听，不退进程 |
| 成功才停监听、报完成 | 同上 | 原顺序不变 |

**[选择] 清理失败后只保证「可以再次退出」，不恢复已停掉的部分。** 确认退出后停下的三项在重试成功或重启应用前保持停止：

- 新登录返回 503 `app_exiting`；
- 导入预览／确认返回 409 `already_running`（文案与实情不符）；
- 每日备份定时器已停，不再执行。

理由：派单要求的是失败反馈、可重试、成功才停监听；三项一致地单向关闭，不会出现部分恢复后与重试并发的窗口。审核 r1 把「再登录 503」列在 F01 后果里，**这一项本轮没有消除**，请主控裁定。

替代方案：给登录域和导入队列加恢复口，退出失败时统一恢复并重启日备。需要改 `src/server/import/queue.js`（不在本单 MUTATE），且登录轮询里 `if (exiting) return` 须改为按流程状态判弃，否则恢复后迟到的校验结果会落盘。

## 5. 联动核对（读码所得，未实跑）

- **B05 退出**：`lifecycle.test.js` 三条覆盖成功、排空超时、防重入，这些分支未改。
- **B07 日备**：`782-exit-drain.test.js` 走排空 503（在 `onExit` 之前），不经新分支。清理失败后日备停止见 §4。
- **B07 导入**：`793-exit`、`1071-running-exit` 直测队列，队列未改。现行 `queue.execute` 自行吞掉导入错误，真实导入清理极少拒绝；用例用替身制造拒绝。
- **前端**：`exit-flow.js` 对非 2xx 读 `body.error`、重开 SSE、保持确认框可再点；`stream.close()` 可重复调用。未改前端。
- **B02／B08 登录与通知**：失效事实发布路径未改。停用仍经 `cancelFlow → failFlow`；关窗失败现在不再留成永久拒绝。
- **正常退出**：关闭成功时 `closeBrowser` 行为与整改前相同。

审核时请注意：

1. **r1 探针 A 不能原样复跑**：现在第二次退出会成功，`finish` 会真的执行 `process.exit(0)`，脚本会在探针 B 之前结束。须先拦截 `process.exit`，且第三步登录会连接失败（已停监听）。
2. 探针 B 的预期应变为 `closes=1`，其原断言会失败。
3. 关窗若持续失败，每次退出都回 500，应用内无法完成退出；没有加强制退出或截止时间。
4. 既有行为未改：登录成功后关窗失败时，轮询的 `catch` 会把流程从 `success` 改成 `failed/verify_failed`（现在还会随即再关一次）；该分支没有用例。
5. 既有行为未改：停用后启动又失败时，原因被覆盖为 `browser_launch_failed`；r1 观察项 O01（校验在途时停用）仍在。
6. 真实 Chrome 未验证；`puppeteer-core` 为替身。未接生产、未用真实凭据、未读旧工程、未提交。

## 6. 实际验证与未执行项

本会话实际结果：

| 尝试 | 结果 |
|---|---|
| `git status`、`node --version`（Bash） | `EUNKNOWN: unknown error, uv_spawn` |
| `node --test … 1105-exit.test.mjs`（写完用例后、写完实现后，Bash／PowerShell） | 同上 |
| Glob、Grep | 同上 |

只用了 Read／Write／Edit。因此没有 Grep 过全仓：`puppeteerLauncher`、`createLifecycleRoutes` 的其他调用方只按 `main.js`、`http/routes.js` 与已读用例核对。

CLI **未执行**，请独立席位在仓库根运行（另加 §3 的取红命令）：

```powershell
node --test --test-concurrency=1 tests/integration/lifecycle/1105-exit.test.mjs
node --test --test-concurrency=1 tests/unit/web/1105-exit-confirm.test.mjs tests/unit/web/exit-flow.test.js tests/integration/server/lifecycle.test.js tests/integration/backup/782-exit-drain.test.js tests/unit/import/793-exit.test.js tests/unit/import/1071-running-exit.test.js
node --test --test-concurrency=1 tests/integration/platform/812-startup-refresh-lapse-account.test.mjs tests/integration/platform/refresh.test.js tests/integration/platform/refresh-verify.test.js tests/integration/platform/accounts.test.js tests/integration/platform/504-account-login-state.test.mjs tests/integration/platform/sessions.test.js tests/integration/platform/port-qualification.test.js tests/integration/notifications/1054-login-restart.test.js tests/integration/misc-search/526-create-routes-wiring.test.js
node --test
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B03
node tools/verify-readers.mjs
node tools/export-contract.mjs --seqs 812,1105 --out $env:TEMP\export-1105.json
node D:/tmp/b05-fp.cjs
git diff --stat
```

## 7. 当前候选

- 工作树未提交状态，叠加在审核 r1 的候选（`SHA=bbd0b3c4…1b9f679`）之上，本轮改动见 §1。
- **新指纹未计算**；r1 指纹已失效。
- 文件字节数未实测。按行数估计均低于 20000 B（测试文件约 15 KB、`login.js` 约 16.5 KB），估计不作证据。

## 8. 最高要求 2–5 自证

施工方自述，不替代审核。

- **2 模块化**：浏览器所有权在启动器与登录域之间只经启动结果传递（成功返回句柄，失败附 `err.handle`），登录域只调 `close()`。启动器契约因此多了失败时的一项，已写在 `browser.js` 文件头。`lifecycle` 只认 `onExit` 成败。无新 `extends`、无新生产 import 边；无新增状态，补登记 `exit-lock`。
- **3 不套补丁**：关窗仍只有 `closeBrowser` 一处；浏览器与导入失败共用同一个 `catch` 出口；没有覆写、旁路或兼容层。
- **4 不加不存在的判定**：新增分支都有用例触发（关窗拒绝、取页／导航拒绝、`onExit` 拒绝）。无新公开面、无超时或回退。
- **5 修改空间**：改关闭重试只动 `closeBrowser`；改失败反馈只动 `/api/exit`；浏览器的关闭动作在启动器内只有一个 `close`，成功与失败路径共用。
