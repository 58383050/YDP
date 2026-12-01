# B10 M3 退出时清理受控登录浏览器（seq 1105）

状态：代码与用例已写完，**未运行验证**（`uv_spawn`），待主控复跑；不构成收口。

## 1. 范围与依据

- 原件 S12（`_intake/extracted/R275_D018/02_现行规则原件_已修正/S_CURRENT.json`，`id: S12`；账本 `ledger/rules.jsonl` seq 1105）："新版须提供明确的「退出 Grill-me」操作。用户确认主动退出后，安全停止属于该应用的前端会话、后端服务及其自建附属进程，而非仅关闭网页、刷新页面或重启后端。退出完成后不得由应用自己的后台恢复守护机制立即重新拉起。"
- 声明：`artifacts/B10/m3/shared-login-change-declaration.md`、`shared-routes-change-declaration.md`。
- 本单只交付 seq 1105；seq 84 既有接线与 B02 账号失效标识（`markSessionInvalid`／`verifyStored` 的 `accountUid`）未改。
- 改动文件：`src/server/platform/accounts/login.js`、`src/server/http/routes.js`、`tests/integration/lifecycle/1105-exit.test.mjs`、本报告。

## 2. 红态

- 派单给出的接单时状态：1105 用例已有 3 条红态（两条 `login.shutdown` 用例、一条组合根源码断言）。本会话未能复现（见 §4）。
- 本单在实现前追加／替换的用例（`tests/integration/lifecycle/1105-exit.test.mjs`），**红态均未实跑**：
  - `1105 登录校验在途时退出，迟到的通过结果不再落盘也不激活`（新增）
  - `1105 退出清理开始后不再拉起新的受控浏览器`（新增）
  - `1105 启动中的登录流程先被停用取消，退出仍等其窗口关闭`（新增）
  - `1105 退出响应等备份停止、导入清理与受控浏览器关闭都完成后才写出`（替换原源码断言）
- 组合根改为行为用例：在测试内用真实 `createRoutes`、真实 `/api/exit` handler、真实登录域装配；浏览器、备份、导入及无关领域用替身。全部在 MUTATE 范围内完成，没有写范围外文件。
- 该用例未覆盖：真实 `main.js` 进程内的真实浏览器关闭（`browserLauncher` 不能从进程外注入）。

## 3. 实现

| 义务段 | 位置 | 验收用例 |
|---|---|---|
| 关闭自建受控浏览器、结束在途登录 | `login.js` `shutdown` | `1105 退出时登录域关闭自建受控浏览器并结束在途登录` |
| 浏览器尚在启动：等启动完成再关 | `login.js` `closeBrowser`、`runFlow` | `1105 浏览器仍在启动时退出…`、`1105 启动中的登录流程先被停用取消…` |
| 登录校验在途：迟到结果不落盘、不激活 | `login.js` `runFlow` 的 `exiting` 返回 | `1105 登录校验在途时退出…` |
| 清理期间拒绝新登录（503 `app_exiting`） | `login.js` `startLogin` | `1105 退出清理开始后不再拉起新的受控浏览器` |
| 等清理完成后才报退出完成；备份停止与导入清理保留 | `routes.js` `onExit` | `1105 退出响应等备份停止、导入清理与受控浏览器关闭都完成后才写出` |

相对原行为的变化（审核须看）：

- `flow.handle` 去掉，改为 `flow.launch`（启动结果）＋ `flow.closing`（唯一一次关闭）。成功、失败、停用、退出四条路径共用 `closeBrowser`。
- 停用账号（`cancelFlow`）时窗口仍在启动：原先该窗口启动后无人关闭，现在启动完成即关。
- `handle.close()` 由同步发起变为经过微任务后发起。若有既有用例在 `cancelFlow` 后同步断言已关闭，会受影响，需复跑确认。
- 新增 `// @state-holder login-flows` 登记：`flows`、`inflightByPlatform` 原先未登记，本次与 `exiting` 一并登记。
- `onExit` 直接调用 `platformLogin.shutdown()`，不加可选链（`main.js` 总是提供 `platformLogin`）。

## 4. 命令与实际结果

本会话的 Bash、PowerShell、Glob、Grep 全部返回 `EUNKNOWN: unknown error, uv_spawn`，**没有任何测试、gate 或校验器被执行过**。只用 Read／Write／Edit 完成。

| 尝试 | 实际结果 |
|---|---|
| `git status --short`（Bash） | `EUNKNOWN: unknown error, uv_spawn` |
| `node --test tests/integration/lifecycle/1105-exit.test.mjs`＋体积检查（PowerShell） | `EUNKNOWN: unknown error, uv_spawn` |

请主控复跑：

```powershell
node --test tests/integration/lifecycle/1105-exit.test.mjs
node --test
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B03
node tools/verify-readers.mjs
node tools/export-contract.mjs
git diff --stat
```

- `login.js` 与测试文件的字节数未实测（`login.js` 按行估算约 17 KB，估算不作证据）。
- 如需补红态：只回退 `login.js` 与 `routes.js` 的本单改动后跑 1105 用例；工作树里有前序未提交改动，不要整文件 `git checkout`。

## 5. 未覆盖项与上报

均在 MUTATE 之外或不属本单，未改；以下为读代码所得，未实跑。

1. `src/server/lifecycle/routes.js`：`await services.onExit?.()` 没有捕获。清理拒绝时由 `http.js` 回 500 `{error}`，不是文件头注释所说的 `{ok:false}`；模块的 `exiting` 不复位，再次退出得 409，而 SSE 此时已关。既有行为（导入清理同样如此），本单多了一个拒绝来源（浏览器关闭失败）。
2. `src/server/platform/accounts/browser.js`：`puppeteer.launch` 成功后若 `page.goto` 失败，启动器直接抛出、不关浏览器，登录域拿不到句柄，`shutdown` 关不到它。进程退出时 puppeteer 是否代为结束该进程，本单未验证。属 S12「自建附属进程」的可能缺口，建议另单处理。
3. 退出要等启动中的浏览器启动完成，耗时受 puppeteer 启动与页面加载超时约束，可能达数十秒；未设另外的截止时间。
4. 停用账号时若校验已在途，迟到的通过结果仍会走 `completeLogin`（账号重新置 active）。既有行为，本单只拦退出场景。
5. 轮询定时器在 `verifying` 期间触发会被清掉，随后校验结果让状态回到 `awaiting` 时不再轮询。既有行为。
6. 本单未跑真实浏览器、未接生产、未用真实凭据；测试里的凭据为占位串，在途校验用本机假站点。

## 6. 最高要求 2—5 自证

此为施工方自述，不替代审核。

- **2 模块化**：浏览器生命周期仍归登录域；组合根只调用导出的 `shutdown()`，不读流程内部字段。无新 `extends`，无新 import 边（测试新增对 `createRoutes` 的引用）。可变状态已登记 `@state-holder login-flows`。领域用例不依赖 UI。20 KB 上限待复跑确认。
- **3 不套补丁**：关窗只有 `closeBrowser` 一处实现，原两处 `handle.close()` 已收进去；无覆写、旁路或兼容层。
- **4 不加不存在的判定**：`shutdown` 有唯一生产调用方（`routes.js`）。`exiting` 的判定对应可达时序：清理等待期间服务仍监听、定时器回调与校验请求仍在途。没有加超时或回退分支。
- **5 修改空间**：调整关窗方式只改 `closeBrowser`；增删退出清理项只改 `onExit`。启动结果与关闭事实各存一份（`flow.launch`、`flow.closing`）。
