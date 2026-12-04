# B05 seq 640 · R275 启动探活修复

改动前，启动链先绑定回环端口，再通过一次 `setImmediate` 启动图库扫描。扫描同步枚举目录、读取原图并计算内容键。批处理还在运行 `netstat.exe` 查找已绑定的端口时，扫描就可能占用 HTTP 所在的事件循环。用临时图库把一张原图的真实读取推迟 31 秒，改动前的 `main.js` 在扫描开始后收到的 `GET /` 实测 30,014 ms 超时。扫描结束后同一端口返回 HTTP 200。

## 修复与 seq 640 证据

| 义务 | 实现与证据 |
| --- | --- |
| 首次首页 HTTP 响应先于启动扫描 | `src/server/main.js:54` 在端口绑定后把实际地址通过 IPC 交给启动它的批处理。 `启动R275.bat:62` 直接探测该地址，读完整个 HTTP 200 响应后请求打开浏览器。 `src/server/main.js:399` 在首页响应完成后释放启动任务。 `tests/integration/library/640-startup-library-scan.test.mjs:29` 等待绑定通知、确认图库尚未导入、请求真实首页，然后验证收录完成及退出码。 |
| 无浏览器时仍自动扫描并默认勾选新画师 | `src/server/main.js:410` 为直接运行保留 500 ms 启动窗口。 `640 real server startup imports disk artists and images and selects new artists` 在没有请求首页的真进程中验证 P/Y/D 文件入库及新画师勾选。 |
| 扫描后反查及目录内早停 | `src/server/main.js:414` 保持迁移就绪、图库扫描、反查的顺序。seq 640 的两个反查用例验证 P/Y/D 首个匹配即停，以及更早的非匹配不会阻断后续匹配。 |

[选择] 批处理直接通过子进程 IPC 获得地址。延长探活超时仍会让探活与同步扫描争用同一事件循环。直接运行时，500 ms 无请求窗口让启动扫描在无人访问时也会自动执行，并使现有 seq 862 启动轮用例仍在其 800 ms 探针窗口内通过。

## 实测

- 红态运行 `node --test tests/integration/library/640-startup-library-scan.test.mjs`，3 通过、1 失败。新增用例等不到子进程绑定通知。原版顺序的 30 秒超时也用上述慢读复现。
- 绿态运行 `node --test --test-concurrency=1 tests/integration/library/640-startup-library-scan.test.mjs tests/integration/b12/862-no-daily-global-round.test.mjs`，5 通过、0 失败。其中 seq 640 四例。
- 最终候选运行 `node --test --test-concurrency=1`，退出码 0，2,655 例、2,654 通过、0 失败、1 跳过，耗时 505.8 秒。跳过的是已有的 r5 B1 端口占用环境用例。
- 慢读验证分别直接运行 `node src/server/main.js` 与 `cmd.exe /d /c 启动R275.bat`。两者均设置临时数据目录、临时图库和独立回环端口。通过 `NODE_OPTIONS=--require` 只在临时测试中延迟该原图的 `readFileSync` 31 秒，然后调用真实读取。服务完成扫描后发送 `POST /api/exit`，核对 `{ok:true}`、退出码 0 及端口关闭。
- 损坏数据库的独立临时实例以端口 0 启动。IPC 返回实际端口，首页 HTTP 200，`/api/health` 返回 `db_corrupt`。
- 端口已由另一台返回 HTTP 200 的本地测试服务占用时，批处理实测 `EADDRINUSE`、退出码 1，既有服务收到 0 次请求。
- 需求包检查 `PASS_PACKAGE_CHECKS_ONLY`。四校验器末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1874`。
- `CODE_COUNT=0`，按提交钩子的源码扩展名检查 `src/` 与 `tests/`。`src/server/main.js` 为 19,954 B。`git diff --check` 通过，批处理保留 CRLF。

| 启动命令 | 首页 HTTP 200 | 同步原图读取延迟 | 清理结果 |
| --- | ---: | ---: | --- |
| `node src/server/main.js` | 1,067 ms | 31,013 ms | `POST /api/exit` 200，退出码 0，端口关闭 |
| `cmd.exe /d /c 启动R275.bat` | 1,543 ms | 31,007 ms | `POST /api/exit` 200，退出码 0，端口关闭 |

本轮以隔离的临时图库复现磁盘延迟。验证覆盖首页 HTTP 响应及退出清理。扫描期间仍可能延后后续静态资源或 API 请求，浏览器完整首屏渲染耗时未测。

## 结构自检

2. 组合根只持有启动顺序，图库仍通过既有服务入口调用。启动等待限于本次监听回调，不引入继承或模块级可变状态。
3. 启动仍复用已有扫描和反查实现。批处理以子进程通知为唯一监听端口来源。
4. 批处理继续验证实际首页 HTTP 状态。启动等待完成后注销首页监听并清理计时器。
5. 正常模式日志与 IPC 共用绑定后的 URL。配置路径、端口选择、文件名文法及反查判断仍各由原入口负责。
