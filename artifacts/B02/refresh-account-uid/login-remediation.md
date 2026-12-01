# B02 启动查新失效事件账号归属：登录发布端整改（seq 90、812）

状态：**代码已落盘，绿态未运行，待主控复跑。** 授权：`shared-login-change-declaration.md`。续接 `report.md`（其 §2 待授权项由本单落实）。

## 1. 范围

本单只改 `src/server/platform/accounts/login.js`，另写本报告。授权内的 `812-startup-refresh-lapse-account.test.mjs` 未改。未提交，未接生产，未用真实凭据，未动 B10 退出逻辑。

## 2. 改动

`login.js` 的 `markSessionInvalid`（定义前注释加一行）：

```diff
-  function markSessionInvalid(platform) {
+  // accountUid＝发出请求的授权账号；调用方未知时省略，落盘后即平台级失效事实。
+  function markSessionInvalid(platform, accountUid) {
     invalidateSession(platform);
-    publish({ type: 'login_invalidated', platform });
+    publish({ type: 'login_invalidated', platform, accountUid });
   }
```

未传 UID 时：内存事件对象带一个值为 `undefined` 的 `accountUid` 键；`fact-journal.js:14` 经 `JSON.stringify` 落盘时省去该键，落盘内容与改前一致，读侧 `login-facts.js:34` 取 `null`。故不加条件分支。直接对未传 UID 的内存事件做 `deepStrictEqual` 的断言会看到这个键；读过的两处无参调用方用例（504、1054）都经 journal 落盘后读取。

## 3. 消费链核对（阅读代码，未运行）

| 环节 | 位置 | 结论 |
|---|---|---|
| 调用方传值 | `refresh.js:102` | 传 `auth.accountUid`（授权账号），不是画师 `uid` |
| 发布端 | `login.js` `markSessionInvalid` | 本单补齐 |
| 组合根 | `main.js:134`、`322-324` | `publishLoginFact` 原样 append，无字段筛选 |
| 落盘 | `fact-journal.js:12-15` | 有 UID 则保留 |
| 现行失效判定 | `wiring/login-facts.js:29-44` | 按（平台，账号）记；他账号的 `login_bound` 不删本条 |
| 账号列表（504） | `http/routes.js:165` → `platform/routes.js:14-20` | 带 UID 的失效只标该账号 |
| A02 通知 | `wiring/notification-domain.js:27-29`、`login-facts.js:55-63` | 该账号仍启用才展示；停用后不再提醒 |
| 解除 | `main.js:138-139` | 本账号重登记 `login_bound`（带 UID），删本条 |

## 4. 运行命令与实际结果

| 时点 | 命令 | 结果 |
|---|---|---|
| 改前（派单给出，非本会话运行） | 运行 `812-startup-refresh-lapse-account.test.mjs` | 1 pass / 2 fail |
| 改前（本会话，PowerShell） | `node --test --test-concurrency=1 tests/integration/platform/812-startup-refresh-lapse-account.test.mjs` | `EUNKNOWN: unknown error, uv_spawn`，未运行 |
| 改后（本会话，PowerShell） | 同上 | `EUNKNOWN: unknown error, uv_spawn`，未运行 |

Bash、Glob、Grep 同样报 `uv_spawn`。**本单没有绿态证据，gate、单文件体积、四校验器、`git diff` 均未跑。**

主控复跑（仓库根，PowerShell）：

```powershell
node --test --test-concurrency=1 tests/integration/platform/812-startup-refresh-lapse-account.test.mjs
node --test --test-concurrency=1 tests/integration/platform/refresh.test.js tests/integration/platform/refresh-verify.test.js tests/integration/platform/accounts.test.js tests/integration/platform/504-account-login-state.test.mjs tests/integration/notifications/1054-login-restart.test.js
node --test
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B03
node tools/verify-readers.mjs
git status --short
git diff -- src/server/platform/refresh.js src/server/platform/accounts/login.js
```

第一条预期 3 pass / 0 fail（静态推断）。

## 5. 逐 seq 证据

| seq | 实现位置 | 用例 | 状态 |
|---:|---|---|---|
| 812 | `refresh.js:102`；`login.js` `markSessionInvalid` | `812 startup refresh lapse names the authorization account, not the checked artist`；`812 another account re-login keeps the startup refresh lapse and its notice` | 已落盘，待运行 |
| 90 | `refresh.js:101-104`、`113-131`（行为未改） | `90 requires_login checks each artist once in the round and leaves both pending` | 待运行 |

## 6. 观察项（未改）

1. `report.md` §6 的三项仍在：清会话不看归属；同轮其余画师继续用失效 Cookie 请求；`artifacts/B02/fill.json` seq 90 证据引文与行号过时。
2. `verifyStored` 在线核验成功时发的 `login_restored` 不带 UID，解除不了账号级失效；账号级失效靠重登的 `login_bound` 解除。读过的 `main.js`、`refresh.js`、`authorization.js`、`platform/routes.js` 里没有 `verifyStored` 调用。
3. 全仓搜索未做（Grep 不可用）：`markSessionInvalid` 是否另有生产调用方、是否另有对无参事件做严格比较的用例，由主控复跑与搜索确认。

## 7. 最高要求 2—5 自证

阅读代码所得，未经机检。

- **2 模块化**：值经 `login` 的导出入口传递，消费方只读事件字段；无新 import、`extends` 或可变状态。单一职责归属未变。`login.js` 体积未实测（净增一行注释和一个形参）。
- **3 禁补丁套补丁**：改在原发布点；失效事实仍只由 `login.js` 发布，无旁路、兼容层或后置迁移。
- **4 禁无用判定**：无新分支、校验、回退或公开面；新形参的生产调用方是 `refresh.js:102`，字段读者是 `login-facts.js:34`。
- **5 修改空间**：账号标识沿既有链传一次；字段名与 `verifyStored` 发布的事件一致，事件格式未新增第二种表示。
