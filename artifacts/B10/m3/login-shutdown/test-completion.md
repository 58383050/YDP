# B10 M3 退出链 r2 四条回归用例落盘（seq 1105）

状态：**四条用例与共享夹具已落盘，一条测试都没有运行**（`uv_spawn`）。红态、绿态、文件字节数均未取得，须由独立审核席取证。

## 1. 范围与交付依据

- 依据：`artifacts/B10/m3/login-shutdown/remediation-r2.md` §3.1。本单授权了它当时缺的两个文件。
- 本轮只动测试与本报告，生产代码未改。落盘前对照读过 `accounts/login.js`、`accounts/browser.js`、`lifecycle/routes.js`、`http/routes.js` 的退出装配、`platform/routes.js`、`sessions.js`，四条用例所依赖的接口与现状一致（读码，非实测）。

## 2. 文件职责与隔离

| 文件 | 职责 |
|---|---|
| `tests/integration/lifecycle/_exit-fixture.mjs`（新） | 装配被测环境：`loginEnv`、`browser`、`memoryDb`、`compose`、`serve`、`realImport`、`until`、`queueImport`；`unused` 仅内部使用 |
| `tests/integration/lifecycle/1105-exit-recovery.test.mjs`（新） | 清理失败后的重试与恢复（四条） |
| `tests/integration/lifecycle/1105-exit.test.mjs` | 原有 14 条；删去已迁出的夹具定义，改为导入 |

- 夹具函数体原样搬迁；清理仍挂在调用它的用例上（`t.after`、`t.mock`），没有模块级可变状态。
- 浏览器进程替身与解析钩子（`ownedProcess`、`useBrowser` 等）只有主文件使用，留在原处；`deregister()` 作用域不变。
- `importState`、`freePort` 只有主文件使用，未迁出。
- `_exit-fixture.mjs` 不匹配 `node --test` 的默认用例命名。

## 3. 用例清单

`1105-exit-recovery.test.mjs`：

| 用例名 | 守的行为 | 性质（读码推断） |
|---|---|---|
| `1105 导入进行中关窗失败：再次退出仍等该导入完成才报完成` | 重试仍等运行中的导入 | 保持类：r2 整改前的生产代码上预计也通过 |
| `1105 一个窗口关闭失败后再次退出，仍等另一个在途关闭完成` | 重试复用在途关闭 | 保持类：同上 |
| `1105 退出失败恢复登录后，旧流程迟到的启动失败不顶掉新流程` | `failFlow` 只摘除自己的在途登记 | 撤去该判断预计转红 |
| `1105 退出失败恢复登录后，旧流程迟到的校验通过仍不落盘` | 轮询按 `flow.status === 'failed'` 丢弃 | 换回 `exiting` 判断预计转红 |

相对 §3.1 原文只有一处改动：第一条末尾增加 `await delay(20)` 与 `assert.equal(exit.code, 0)`（并从 `serve` 取 `exit`）。原文收到响应即结束；响应的 `finish` 若晚于 `process.exit` 替身还原，会真的结束测试进程。其余三条逐字落盘。

主文件 14 条的名称与断言未改。两个文件合计 18 条。

## 4. 运行取证与证据边界

本会话实际结果：

| 尝试 | 结果 |
|---|---|
| Bash：`node --version && git status …&& wc -c` | `EUNKNOWN: unknown error, uv_spawn` |
| PowerShell：`node --version` | 同上 |
| Grep（查 `registerWorker`、`createRoutes(` 等调用方） | 同上 |

因此：

- **没有任何实测输出**。语法、导入解析、18 条结果、红态都未验证。
- 文件字节数未测量。按行数估计：主文件约 15 KB，另两份各约 5 KB，均低于 20000 B；估计不作证据。
- 直接调用方清单沿用 r2 审核的命令与读码，**没有做全仓搜索**。r2 整改报告 §5 提的疑点仍未排除：是否有测试只捕获最后一次 `registerWorker` 登记。全量 `node --test` 可覆盖。
- 归属快照、四条校验器、候选指纹未生成。

## 5. 未执行项与取证命令

以下全部**未执行**。仓库根，PowerShell。

退出与直接调用方回归：

```powershell
node --test --test-concurrency=1 tests/integration/lifecycle/1105-exit.test.mjs tests/integration/lifecycle/1105-exit-recovery.test.mjs
node --test --test-concurrency=1 tests/unit/web/1105-exit-confirm.test.mjs tests/unit/web/exit-flow.test.js tests/integration/server/lifecycle.test.js tests/integration/backup/782-exit-drain.test.js tests/unit/import/793-exit.test.js tests/unit/import/1071-running-exit.test.js
node --test --test-concurrency=1 tests/integration/platform/812-startup-refresh-lapse-account.test.mjs tests/integration/platform/refresh.test.js tests/integration/platform/refresh-verify.test.js tests/integration/platform/accounts.test.js tests/integration/platform/504-account-login-state.test.mjs tests/integration/platform/sessions.test.js tests/integration/platform/port-qualification.test.js tests/integration/notifications/1054-login-restart.test.js tests/integration/misc-search/526-create-routes-wiring.test.js
node --test --test-concurrency=1 tests/integration/import/764-safety-snapshot.test.js tests/integration/import/771-write-protection.test.js tests/integration/import/789-readonly-prepare.test.js tests/integration/import/795-presence-refresh.test.js
```

红态（只在内存里撤去一处实现，不写仓库）。预计 `owner` 只有第三条失败，`discard` 只有第四条失败：

```powershell
$hook = @'
import { registerHooks } from 'node:module';
const undo = {
  owner: ['if (inflightByPlatform.get(flow.platform) === flow.flowId) inflightByPlatform.delete(flow.platform);', 'inflightByPlatform.delete(flow.platform);'],
  discard: ["if (flow.status === 'failed') return;", 'if (exiting) return;'],
}[process.env.UNDO];
registerHooks({ load(url, context, next) {
  const out = next(url, context);
  if (!url.endsWith('/src/server/platform/accounts/login.js')) return out;
  const parts = Buffer.from(out.source).toString('utf8').split(undo[0]);
  if (parts.length < 2) throw new Error('red_patch_miss');
  return { ...out, source: parts.join(undo[1]) };
} });
'@
foreach ($name in 'owner', 'discard') {
  $env:UNDO = $name
  node --import ("data:text/javascript," + [uri]::EscapeDataString($hook)) tests/integration/lifecycle/1105-exit-recovery.test.mjs
}
Remove-Item Env:UNDO
```

gate 与快照：

```powershell
node --test
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
Get-ChildItem tests/integration/lifecycle -File | Select-Object Name, Length
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B03
node tools/verify-readers.mjs
node tools/export-contract.mjs --seqs 1105 --out $env:TEMP\export-1105.json
node D:/tmp/b05-fp.cjs
```

## 6. 最高要求 2–5 自证

施工方自述，不替代审核。

- **2 模块化**：夹具只经生产模块的导出面装配，不读内部字段；依赖方向为用例 → 夹具 → 生产代码。无 `extends`，无模块级可变状态。三份文件各承载一个问题（装配、退出主链、失败恢复）。20000 B 上限**未实测**。
- **3 不套补丁**：夹具定义迁出后主文件不再保留副本，装配只有一处。
- **4 不加不存在的东西**：夹具的每个导出都有用例调用；本轮未改生产代码。
- **5 修改空间**：组合根依赖变化只需改 `compose`；两份用例共用同一装配。主文件中「登录校验在途」一条与恢复文件第四条各自装配带请求计数的登录域，是沿用原用例与 §3.1 原文的写法，本轮没有合并。
