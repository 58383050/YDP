SECOND_REVIEW_FULL: FAIL/1

# B05 seq 640 · 启动探活独立审核

本轮核对 GM-016、R-27 与两条启动入口。候选为 HEAD `472a26eaf8b641cd164ba48f6c89c6efa42619b7` 上的工作树。下列文件在独立验证前后的 SHA-256 一致。

| 文件 | SHA-256 |
| --- | --- |
| `src/server/main.js` | `c6cdc62c0d77fe04318907eafa13e42a7dedb761a6d21e177e91bd5112ad76bb` |
| `启动R275.bat` | `95451fb9ca264f0c14cd1eb6f95d44ce9fa6e5c0d11126317327d68d0a63ef0a` |
| `tests/integration/library/640-startup-library-scan.test.mjs` | `884031dea39a4fcc95e65701b13470311d41c10576f669226201153bcf77a098` |
| `artifacts/closing-9/startup-timeout-report.md` | `ba6117d4f10d8f8cd10ea784eecfb6c9766fe36b43a7b19823e312a521a215cb` |

## F-01 · 慢读期间用户首页仍阻塞

**FAIL，`REVIEW.md` §1.5。** 批处理在 `启动R275.bat:67–78` 读完整个探活响应后请求打开浏览器。探活响应的 `finish` 已在 `src/server/main.js:403–415` 放行启动扫描。直接运行时，地址打印后 500 ms 的计时器也会放行扫描。两条路径都进入 `src/server/library/routes.js:35–40` 的同一次同步扫描，沿 `src/server/library/scanner.js:48` 和 `src/server/library/content-key.js:14` 同步读原图。该读操作占用 HTTP 服务的事件循环，后续首页和静态资源要等它结束。

独立复验用 Windows 上的 Node `v24.21.0`，分别把实际入口启动在独立的临时图库、空白数据库和动态回环端口（`R275_PORT=0`）。每个图库含 `audit-artist/101 p0 audit-artist.jpg`。用 `NODE_OPTIONS=--import=data:text/javascript;base64,…` 预载下列探针，令 `R275_AUDIT_IMAGE` 指向该文件的绝对路径。批处理的 `ComSpec` 指向临时目录内不存在的程序，避免唤起用户的默认浏览器。独立 HTTP 客户端在批处理输出 `Opening` 时请求实际首页，以观测浏览器接手后的同一路径。该日志只在真实探活取得 HTTP 200 且读完正文后输出。

```js
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
const read = fs.readFileSync;
fs.readFileSync = function (file, ...args) {
  if (file === process.env.R275_AUDIT_IMAGE) {
    console.log('[audit] slow-read start');
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 31_000);
    console.log('[audit] slow-read end');
  }
  return read.call(this, file, ...args);
};
syncBuiltinESMExports();
```

| 入口与请求时点 | 实际输出（请求时间含读完响应体） |
| --- | --- |
| `cmd.exe /d /c call 启动R275.bat`，在 `[R275] Opening` 后立即请求 `GET /` | 启动后 `1,157 ms` 输出 `Opening`，说明批处理探活成功。随后首页 `HTTP 200` 耗时 `31,078 ms`。慢读从启动后 `1,204 ms` 持续到 `32,204 ms`。 |
| `node src/server/main.js`，在地址输出后等 `1,000 ms` 再发首个 `GET /` | 地址在启动后 `782 ms` 输出。首个首页 `HTTP 200` 耗时 `30,578 ms`。慢读从启动后 `1,329 ms` 持续到 `32,329 ms`。 |
| `node src/server/main.js`，地址输出后立即发 `GET /`，随后请求首页引用的模块脚本 | 首页 `HTTP 200` 耗时 `16 ms`，从启动至读完首页 `813 ms`。随后 `GET /assets/index-C3N4OVQK.js` 返回 `HTTP 200`，耗时 `31,078 ms`。 |

三次运行均通过 `POST /api/exit` 获得 `HTTP 200 {"ok":true}`，进程退出码 `0`，回环监听关闭。实测覆盖真实 HTTP 首页和资源请求，浏览器渲染耗时未测。修复报告的探活结果可重现，用户接手后的首页仍可超过 30 秒。新增集成用例在首次首页成功后只检查收录和退出，未测到这个阻塞（`tests/integration/library/640-startup-library-scan.test.mjs:54–64`）。

## 独立验证与五项判据

| 验证 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/library/640-startup-library-scan.test.mjs tests/integration/b12/862-no-daily-global-round.test.mjs` | 退出 `0`，5 通过、0 失败、0 跳过，其中 seq 640 四例。 |
| `Get-ChildItem src,tests -Recurse -File`，按提交钩子的代码后缀筛查 `Length -gt 20000` | `CODE_COUNT=0`，`src/server/main.js = 19,954 B`。 |
| `node tools/verify-batch-plan.mjs` | 退出 `0`，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | 退出 `0`，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B05` | 退出 `0`，`PASS BATCH-TABLE B05`。 |
| `node tools/verify-readers.mjs` | 退出 `0`，`PASS ZERO-READER keys=1874`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 `0`，`PASS_PACKAGE_CHECKS_ONLY`。 |
| `git -c core.whitespace=cr-at-eol diff --check -- src/server/main.js 启动R275.bat tests/integration/library/640-startup-library-scan.test.mjs` | 退出 `0`。本机默认 `git diff --check` 将批处理的 CRLF 视作行尾空白，退出 `2`。该批处理配置为 `-text`，保留原 CRLF。 |

1. **功能完整未通过。** `GM_F05.json:1` 的 GM-016 和 `artifacts/B12/rulings.md:372–376` 的 R-27 有定向证据。用例 `:67` 验证无首页请求时 P/Y/D 文件收录和新画师默认勾选。`:87` 和 `:109` 验证反查遇匹配即停，以及非匹配后继续反查。迁移就绪、启动扫描、画师反查的生产接线见 `src/server/main.js:414–436`。两条用户启动路径的首页响应阻塞见 F-01。
2. **模块化。** 组合根调度启动时序，通过图库服务入口调用扫描，批处理消费本轮子进程提供的地址。新增请求监听与计时器由监听回调持有。差异中未增深引用、继承或模块级可变状态。体积门禁通过。
3. **同一规则的实现。** 启动仍经单一图库扫描及反查路径。批处理的端口来自本次启动的 IPC 消息，浏览器探活消费该地址。
4. **新增校验的调用方。** 批处理消费实际 HTTP 状态和响应体，首页监听负责释放启动任务并在释放后撤下。差异中未新增业务公开接口。
5. **修改空间。** 绑定后的端口在 `src/server/main.js:57–60` 统一形成 URL，正常模式日志与 IPC 共用。图库扫描和目录早停仍各归现有实现。

全仓串行结果由施工报告提供，本轮独立复跑范围为派单指定的启动验证、seq 640 和相邻 seq 862、体积及四校验器。

STARTUP_TIMEOUT_AUDIT: FAIL
