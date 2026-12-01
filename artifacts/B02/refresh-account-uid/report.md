# B02 启动查新失效事实保留账号标识（seq 90、812）

状态：**PARTIAL，修复尚未生效。** 还需改 `src/server/platform/accounts/login.js`，该文件不在本单 MUTATE 内，未改。全部命令未运行（本会话起不了子进程）。

## 1. 缺口与账号口径

- 缺口有两处，B10 收口按「1 行修复」登记，只覆盖了第一处：
  1. `src/server/platform/refresh.js:102` 调用 `markSessionInvalid` 时没传已知的授权账号。本单已改。
  2. `src/server/platform/accounts/login.js:305-308` 的 `markSessionInvalid(platform)` 只收一个参数，发布 `{ type, platform }`。多传的 UID 在这里被丢弃。**未改。**
- 失效事件应带 `auth.accountUid`（发出请求、提供 Cookie 的授权账号），不是被核验的画师账号 `uid`。依据：`refresh.js:64-73`；`artifacts/B10/review/B10-m2-build-second-r3.md` F02。
- 原件：seq 812＝GM-134（`ledger/rules.jsonl:812`），seq 90＝G-CAND-96（`ledger/rules.jsonl:90`）。
- 后果（r3 审核席探针实测，本单未复跑）：无 UID 的事实退为平台级，同平台任一账号重登即解除，p1 仍失效但提示消失（`src/server/wiring/login-facts.js:34-39`）。

## 2. 改动

已落盘：

- `src/server/platform/refresh.js:102`：`login.markSessionInvalid('P')` → `login.markSessionInvalid('P', auth.accountUid)`。
- 新增 `tests/integration/platform/812-startup-refresh-lapse-account.test.mjs`（3 条用例）。
- 本报告。

待授权（`src/server/platform/accounts/login.js`）：

```diff
-  function markSessionInvalid(platform) {
+  function markSessionInvalid(platform, accountUid) {
     invalidateSession(platform);
-    publish({ type: 'login_invalidated', platform });
+    publish({ type: 'login_invalidated', platform, accountUid });
   }
```

静态判断：现有不传 UID 的调用（`504-account-login-state.test.mjs:47、57`）落盘时 `accountUid: undefined` 会被 `JSON.stringify` 省去，平台级行为不变。读过的生产代码里，只有 `refresh.js` 调用此入口（`backfill.js`、`authorization.js` 不调用）；全仓搜索因子进程故障未做。

未在 `refresh.js` 里自行发布失效事实绕过 `login.js`：那会让 812 事实出现第二个发布点。

## 3. 红态

**未实际观测。** `node --test` 返回 `EUNKNOWN: unknown error, uv_spawn`。用例先于 `refresh.js` 改动写入。

按代码静态推断，改动前与当前工作树结果相同（`login.js` 仍丢弃 UID）：

| 用例 | 预期 | 原因 |
|---|---|---|
| `812 startup refresh lapse names the authorization account, not the checked artist` | 失败 | 事件缺 `accountUid` |
| `90 requires_login checks each artist once in the round and leaves both pending` | 通过 | 固定既有同轮行为 |
| `812 another account re-login keeps the startup refresh lapse and its notice` | 失败 | `lapseOf('P','777')` 取到无 UID 的平台级事实 |

因此**当前工作树预计有 2 条红用例**，补上 §2 的差异前 gate 不应判绿。

## 4. 绿态

**无。** 没有任何命令跑过。补 `login.js` 后复跑（仓库根，PowerShell）：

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

红态补证：临时把 `refresh.js:102` 与 `login.js` 还原为单参数后跑第一条命令，应为 1 pass / 2 fail。用手工还原，不要 `git checkout`，工作树里有未提交的 B10 M3 施工。

## 5. 逐 seq 证据

| seq | 实现位置 | 用例 | 状态 |
|---:|---|---|---|
| 812 | `refresh.js:102`（已改）；`login.js:305-308`（待改） | `812 startup refresh lapse names…`、`812 another account re-login keeps…` | 未闭合，无运行证据 |
| 90 | `refresh.js:101-104`、`113-131` | `90 requires_login checks each artist once…` | 行为未改动；用例未运行 |

同轮行为（静态阅读）：两个画师账号各请求一次、不重试，均以 `requires_login` 进 `pending` 并落 `refresh_check_pending`（记画师 uid）；失效事件逐次发布，两条都记授权账号。

## 6. 观察项（本单未改）

1. `markSessionInvalid` 清掉该平台当前会话，不看归属（`login.js:306`、`sessions.js:43-47`）。若当前会话属于 p2，而查新用的是排序在前的 p1，p2 的会话也会被清。`sessionDisabled`（`login.js:313-315`）已按账号判断。是否同样处理需另行裁定。
2. 第一个画师账号返回 `requires_login` 后，同轮其余画师仍用同一失效 Cookie 逐个请求。
3. `artifacts/B02/fill.json` seq 90 的证据逐字引用旧的 `markSessionInvalid('P')`，行号 93-95 也已过时。该文件不在 MUTATE 内，未改。

## 7. 最高要求 2—5 自证

针对已落盘改动与 §2 待改差异；均为阅读代码所得，未经机检。

- **2 模块化**：仍经 `login` 的导出入口传值，不读写对方内部字段；无新 import、`extends` 或可变状态。单文件体积未实测（本次源码只增一个实参）。
- **3 禁补丁套补丁**：失效事实仍只由 `login.js` 发布，没有旁路或后置修正。当前只改了一半，传入的参数暂无人接收。
- **4 禁无用判定**：未加分支、校验或回退。新实参要到 `login.js` 改完才有读者。
- **5 修改空间**：账号标识沿既有调用链传一次，事件格式沿用 `verifyStored` 已有的 `accountUid` 字段。
