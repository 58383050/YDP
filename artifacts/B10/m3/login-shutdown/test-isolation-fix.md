# B10 M3 退出测试替身生命周期整改（F03，seq 1105）

状态：**代码已改，一条测试都没有运行**（`uv_spawn`）。

## 1. 反例与根因

反例取自 `artifacts/B10/review/B10-m3-login-scoped-r3.md` §5（审核席实测）：

```text
R3_F03 {"namedPass":1,"realImportUnchanged":true,"observerAfter":1,"leakedGlobal":false,"cachedTestBrowser":"object","cachedCloseCalls":1}
```

根因：替身是一个 data URL 模块，浏览器对象写在它的模块级 `double.browser` 上。`t.after` 只注销解析钩子，模块留在缓存里，对象比用例活得长，也没有 `@state-holder`。

## 2. 修法

只改 `tests/integration/lifecycle/1105-exit.test.mjs`。

- 不再造替身模块，也不再挂解析钩子。`useBrowser` 用 `t.mock.method(ChromeLauncher.prototype, 'launch', …)`，随用例结束由 Node 还原；浏览器对象只被这个用例级 mock 的闭包引用。
- 调用链（读码）：`accounts/browser.js` → 真实 `puppeteer-core` 的 `launch` → `PuppeteerNode.launch`（`node/PuppeteerNode.js:116–125`）→ `ChromeLauncher.launch`。生产启动器和库入口现在原样执行，比原先整包替换多覆盖一段。
- 增加 `import 'puppeteer-core';`：真实库在 `fs.existsSync` 被替换之前装载完。
- `useBrowser`、`launchedChrome`、`swallowingChrome` 不再需要异步，去掉 `async` 及五处 `await`。移除 `registerHooks` 导入。
- 用例名称、数量和断言未改。生产代码与 `_exit-fixture.mjs` 未改。

没有选「在 `t.after` 里清空 `double.browser`」：那样仍留着一个未登记的模块级可变对象。

代价与边界：

- 依赖库内部委派关系（`./internal/*` 导出路径）。当前安装版本 25.16.0。
- 若库升级后不再经 `ChromeLauncher.launch`，这几条用例会尝试启动本机真实浏览器并失败。
- `PuppeteerNode` 会自己缓存一个启动器实例和浏览器类型名；其中没有测试对象。

## 3. 同类句柄排查

读了两份 1105 用例和夹具全文（Grep 起不来，没有做模式搜索）。

| 句柄 | 用例结束后的去向 |
|---|---|
| data URL 替身模块、解析钩子 | 本轮移除 |
| `process.exit`、`fs.existsSync`、`ChromeLauncher.prototype.launch` | `t.mock` 还原 |
| 浏览器、进程、`CdpBrowser` 替身 | 用例内局部对象 |
| 回环 HTTP 服务、站点服务、`freePort` | `t.after` 或用例内关闭 |
| 子进程（真实后端） | `t.after` 结束 |
| 内存库、临时目录、导入唤醒定时器 | `t.after` 关闭、删除、`shutdown` |
| 登录轮询定时器 | 通过路径上由 `shutdown` 清除；恢复用例第三条留下的新 P 流程由 `loginEnv` 的 `cancelFlow('P')` 清除 |
| 挂起的关窗与导入 Promise | 各用例在结束前放行 |
| `sessions.js` 模块级会话 | 属生产状态；两份用例的通过路径都不激活会话 |
| 模块级常量 `unused`、`importState`、`reset` | 不持有任何用例对象；三个文件没有模块级 `let`／`var` |

结论：同类残留只有 §1 这一处。恢复用例文件不在本单 MUTATE，读后没有发现需要改的地方。

## 4. 实际验证

| 尝试 | 结果 |
|---|---|
| Bash：`node --version && wc -c …` | `EUNKNOWN: unknown error, uv_spawn` |
| PowerShell：`node --test --test-concurrency=1` 两份 1105 用例 | 同上 |
| Grep | 同上 |

**本轮没有任何实测输出。** 深导入 `puppeteer-core/internal/node/ChromeLauncher.js` 能否解析、mock 是否命中、18 条是否仍全绿、文件字节数，都未验证。r3 对上一版测得的 69 pass 不能代表本候选。

## 5. 未执行项与取证命令

仓库根，PowerShell。以下全部未执行。

```powershell
node --test --test-concurrency=1 tests/integration/lifecycle/1105-exit.test.mjs tests/integration/lifecycle/1105-exit-recovery.test.mjs
Get-ChildItem tests/integration/lifecycle -File | Select-Object Name, Length
Select-String -Path tests/integration/lifecycle/*.mjs -Pattern 'registerHooks|data:text|globalThis'
git diff --check -- tests/integration/lifecycle
node D:/tmp/b05-fp.cjs
```

`Select-String` 预期无匹配。

teardown 反例探针（同进程跑一条启动器用例，再核对两处替换已还原）：

```powershell
@'
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { run } from 'node:test';
import 'puppeteer-core';
import { ChromeLauncher } from 'puppeteer-core/internal/node/ChromeLauncher.js';
const launch = ChromeLauncher.prototype.launch;
const exists = fs.existsSync;
let pass = 0;
const suite = run({ files: ['tests/integration/lifecycle/1105-exit.test.mjs'], isolation: 'none', testNamePatterns: ['导航失败：登录域仍握有它'] });
for await (const event of suite) {
  if (event.type === 'test:fail') throw event.data.details.error;
  if (event.type === 'test:pass' && event.data.name.includes('导航失败：登录域仍握有它')) pass += 1;
}
assert.equal(pass, 1);
assert.equal(ChromeLauncher.prototype.launch, launch);
assert.equal(fs.existsSync, exists);
console.log('F03_TEARDOWN_OK');
'@ | node --input-type=module -
```

**r3 §7 第二个探针不再适用**：它在外层挂哨兵，前提是用例内的局部钩子拦住启动器的导入。现在启动器导入的是真实库，哨兵会在用例内抛错。

r3 §7 第三块里 `ownership` 变体改的是生产 `browser.js`，仍可用来给两条 F02 用例取红。

## 6. 最高要求 2–5 自证

施工方自述，不替代审核。

- **2 模块化**：测试替身的持有期等于用例，三个文件没有模块级可变状态，无 `extends`。测试深引用了第三方库的 `internal` 导出路径（原有 `CdpBrowser` 之外新增 `ChromeLauncher`）；项目模块之间的接口依赖未变。20000 B 上限**未实测**，本轮对主文件是净删减。
- **3 不套补丁**：原替身机制整体换掉，没有在它外面加清理层，两份 1105 用例里只剩这一种启动器替身写法（未做全仓搜索）。
- **4 不加不存在的东西**：没有新增判定、公开面或回退；没有为通过路径上不存在的残留加清理。
- **5 修改空间**：启动器替身只在 `useBrowser` 一处；换库版本时只需改这一处和文件头两行导入。
