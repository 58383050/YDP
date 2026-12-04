# B05 seq 640 · 启动扫描整改 r2

## F-01 根因与整改

探活完成后，旧启动链开始同步枚举目录、读取原图和写入 SQLite。浏览器接手时，原图读盘可能正占用 HTTP 服务所在的事件循环。直接启动的 500 ms 延时也会进入同一个同步扫描。

[选择] 将图库枚举、原图读取和存在性核查改为异步文件 I/O，继续由现有图库服务负责文件归属与入库。在每次读取之间，HTTP 可处理首页和静态资源。备选的扫描 worker 需要跨线程协调 SQLite 写入、画师移除和任务终止，现有的异步文件接口即可解决 F-01。移除了依赖首页响应或延时来触发扫描的接线。监听后沿迁移就绪链自动扫描，后续画师反查仍等待此次扫描。批处理继续以本次子进程提供的地址做真实 HTTP 探活。

启动、手动刷新和迁移后的刷新共用图库扫描入口。同一图库服务内的请求按次序执行。异步读盘返回后，写入前核对当前图库根、画师目录和文件记录，避免旧数据覆盖并发变更。启动扫描成功后复用 `panel-changed` 事件，已打开的画师面板可重取入库后的数据。

## seq 640 可运行证据

| 义务 | 实现 | 用例 |
| --- | --- | --- |
| 扫描期间首页与静态模块可用 | `src/server/main.js:399`、`src/server/library/scanner.js:46`、`src/server/library/presence.js:20` | `tests/integration/library/640-startup-library-scan.test.mjs:66`，分别运行真实 Node 入口和 Windows 批处理。两条路径均在各自的 31 秒原图读盘窗口内读完首页及其引用的 JavaScript，并核对扫描最终入库、面板收到刷新事件和正常退出。 |
| 每次启动导入 P/Y/D 原图与新画师默认勾选 | `src/server/library/routes.js`、`src/server/library/scanner.js` | `640 real server startup imports disk artists and images and selects new artists`。 |
| P/Y/D 反查命中即停，未命中则继续 | `src/server/wiring/artist-rename.js` | `640 PID, YID and DID lookups stop at the first verified folder match`、`640 an earlier nonmatch does not suppress a later verified folder match`。 |

红态在改源码前运行 `node --test tests/integration/library/640-startup-library-scan.test.mjs`，退出 1。两条入口均在慢读开始后请求首页并触发 `TimeoutError: The operation was aborted due to timeout`。

面板刷新断言单独复现过红态。异步扫描已能并发响应首页和脚本，但缺少扫描完成事件时，两条入口的 SSE 等待均超时。

## 大图库实测

通过 `node --input-type=module` 运行临时探针，生成 40 个画师目录与 12,000 个符合命名规则的 8 KiB 文件。两条入口使用各自的临时数据库和动态回环端口。图库无人工延时。数据库收录超过 1,000 张时发起请求，两项响应均在收录完成前读完。批处理探活后由探针接手浏览器请求。两轮最终均收录 12,000 张。

| 启动入口 | 请求前 → 请求后已收录 | `GET /` | `GET /assets/index-C3N4OVQK.js` |
| --- | ---: | ---: | ---: |
| `node src/server/main.js` | 1,012 → 1,051 | HTTP 200，58 ms | HTTP 200，16 ms |
| `cmd.exe /d /c call 启动R275.bat` | 1,014 → 1,023 | HTTP 200，6 ms | HTTP 200，11 ms |

## 运行结果

Windows Node `v24.21.0` 定向执行 `node --test --test-concurrency=1 tests/integration/library/640-startup-library-scan.test.mjs tests/integration/b12/862-no-daily-global-round.test.mjs`，7 通过、0 失败、0 跳过。31 秒慢读期间的实际响应如下。

| 启动入口 | `GET /` | `GET /assets/index-C3N4OVQK.js` |
| --- | ---: | ---: |
| `node src/server/main.js` | HTTP 200，37 ms | HTTP 200，16 ms |
| `cmd.exe /d /c call 启动R275.bat` | HTTP 200，4 ms | HTTP 200，10 ms |

| 命令 | 结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，2,657 项，2,656 通过、0 失败、1 跳过。跳过项为 `r5 B1 监听不过` 的既有环境条件。全仓运行中，seq 640 的 Node 首页／脚本实测 31／12 ms，批处理实测 3／8 ms。 |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B05` | 退出 0，`PASS BATCH-TABLE B05`。 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=1874`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`。 |
| `Get-ChildItem src,tests -Recurse -File`，按钩子后缀筛查 `Length -gt 20000` | `CODE_COUNT=0`，`src/server/main.js = 19,509 B`。 |
| `git -c core.whitespace=cr-at-eol diff --check -- src/server tests 启动R275.bat` | 退出 0。 |

## 五项自查

1. **功能完整。** seq 640 的启动收录、反查早停与首屏响应均有集成用例。
2. **模块化。** HTTP 组合根调用图库服务公开入口。图库内部由扫描器枚举和登记文件，存在性模块核查在册文件。队列由单个图库服务实例持有。未新增继承、模块级可变状态或超限文件。
3. **禁止补丁套补丁。** 异步读取替换了原扫描器的同步读取。三种扫描来源消费同一扫描和核查实现。
4. **禁止给不存在的东西加判定、校验。** 移除了首页请求监听和启动计时器。写入检查保护异步读盘期间可被改名、切换或下载更新的真实记录。新导出均有生产调用方。
5. **必须留下良好的修改空间。** 文件归属、内容摘要算法和目录分类各由原有职责承载。测试夹具和调用处直接等待扫描完成。

`STARTUP_TIMEOUT_REM_R2_EXECUTION_GATE: PASS`
