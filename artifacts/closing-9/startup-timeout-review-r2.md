SECOND_REVIEW_FULL: FAIL/1

# B05 seq 640 · 启动探活与首屏阻塞独立审核 r2

## 候选与范围

基线为本席上一轮 `artifacts/closing-9/startup-timeout-review.md` 的 F-01，整改报告为 `artifacts/closing-9/startup-timeout-rem-r2.md`。候选为 HEAD `472a26eaf8b641cd164ba48f6c89c6efa42619b7` 上的工作树。核对 F-01、整改差异和直接消费方。规则依据为 `GM_F05.json:1` 的 GM-016、`artifacts/B12/rulings.md:372` 的 R-27，以及异步扫描复用链直接涉及的 `GM_F02.json:1` 的 GM-079／GM-080。下表散列在验证前后相同。

| 候选文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `src/server/main.js` | 19,509 | `456369a34953b4d492dd700d241203aa2fd1a5dbc9965095cc969df701697e39` |
| `src/server/library/scanner.js` | 6,932 | `6c048fcaab90a13372bcb02352f8664491403a4c93623cde3b3b5326662d3b8b` |
| `src/server/library/presence.js` | 2,083 | `72fd277635ec675f51b99143544f327782f3875697f23f7a592c179ed440ff3c` |
| `src/server/library/routes.js` | 7,091 | `aab2f1483a05a982b6791bc2b63b1e4cea2c83e2162cae7536905e640a1d5f6c` |
| `启动R275.bat` | 2,972 | `95451fb9ca264f0c14cd1eb6f95d44ce9fa6e5c0d11126317327d68d0a63ef0a` |
| `tests/integration/library/640-startup-library-scan.test.mjs` | 9,859 | `abe44230994099443a42332eb8914cbcea4754eb0d6948fc318427c59b5e9f98` |

## F-01 · 首屏等待原图读盘，已闭合

Windows Node `v24.21.0` 独立执行 `node --test --test-concurrency=1 tests/integration/library/640-startup-library-scan.test.mjs tests/integration/b12/862-no-daily-global-round.test.mjs`，退出 `0`，7 通过、0 失败、0 跳过。

| 真实入口 | `GET /` | `GET /assets/index-C3N4OVQK.js` |
| --- | --- | --- |
| `node src/server/main.js` | HTTP 200，22 ms | HTTP 200，9 ms |
| `cmd.exe /d /c call 启动R275.bat` | HTTP 200，4 ms | HTTP 200，5 ms |

`640-startup-library-scan.test.mjs:29` 的预加载探针对同一张原图分别延迟同步和异步读盘 31 秒。`:134` 等到原图开始读取才发请求，批处理分支还等到真实探活读完整个响应体后输出 `Opening`（`启动R275.bat:67`）。两个响应体都在原图读取结束前读完。`:149` 至 `:168` 核对零入库记录、扫描完成后的 SSE 刷新事件与入库记录，以及 `POST /api/exit` 和进程退出码 0。两路均使用临时库和动态回环端口，由 HTTP 探针接手浏览器请求。本轮测量 HTTP 响应，未测浏览器渲染耗时。

另用 `node --input-type=module` 运行独立探针。每次启动前在临时图库生成 40 个画师目录与 12,000 个符合命名规则的 8 KiB 文件。使用真实启动入口及空白数据库，不注入延时。轮询 `SELECT count(*) FROM local_file`，达到 500 后顺序请求首页和它引用的 JS、CSS。每个请求都测到读完整个响应体。

| 真实入口 | 请求前 → 请求后已入库 | 首页 | `index-C3N4OVQK.js` | `index-BultLH1Q.css` | 最终入库 |
| --- | ---: | --- | --- | --- | ---: |
| `node src/server/main.js` | 511 → 557 | HTTP 200，45 ms | HTTP 200，12 ms | HTTP 200，17 ms | 12,000 |
| `cmd.exe /d /c call 启动R275.bat` | 507 → 521 | HTTP 200，5 ms | HTTP 200，9 ms | HTTP 200，11 ms | 12,000 |

两轮均实际输出 `EXIT_HTTP=200 CHILD_EXIT=0 LISTENER_CLOSED=true`。

## F-02 · 单个画师目录移走后整轮扫描中止

**FAIL，REVIEW.md §1.1、§1.5。问题类别为异步扫描期间路径失效使整轮同步中止。** 本轮在 `src/server/library/scanner.js:82` 枚举根目录后逐个异步读取目录和原图。`:46` 的读取可先于 `:47`、`:48` 的快照核对抛出 `ENOENT`。`src/server/library/routes.js:38` 接到拒绝后，跳过同轮存在性核查。`:48` 只记录启动扫描出错，`src/server/main.js:402` 得不到刷新结果。其余在盘画师因此漏导入，已移走的画师也可以继续显示为有原图。

Windows 上用 `node --input-type=module` 启动真实 `node src/server/main.js` 子进程。用真实图库服务先导入临时图库的 `a-moved/101 p0 a-moved.jpg`，随后新增 `z-untouched/102 p0 z-untouched.jpg`。用 `NODE_OPTIONS=--import=data:text/javascript;base64,…` 仅延迟目标原图的真实 `fs.promises.readFile` 调用 2 秒，收到读盘探针后用 `fs.renameSync` 把 `a-moved` 移出图库。文件系统自然返回 `ENOENT`。

```text
library startup scan failed Error: ENOENT: no such file or directory, open '…\gallery\a-moved\101 p0 a-moved.jpg'
    at async scanDir (src/server/library/scanner.js:46:21)
    at async Object.scan (src/server/library/scanner.js:98:7)
启动扫描退出后 local_file = [{"rel_path":"a-moved/101 p0 a-moved.jpg","present":1}]
GET / → HTTP 200
POST /api/library/rescan → HTTP 200，added=["z-untouched"]，removedFolders=["a-moved"]
手动刷新后 local_file = [{"rel_path":"z-untouched/102 p0 z-untouched.jpg","present":1}]
POST /api/exit → HTTP 200，子进程退出码 0
```

同一问题也在真实大图库中无延时复现。用同一独立探针生成 `audit00-artist` 至 `audit39-artist`，每目录 150 个文件，直接启动 Node。SQLite 显示已收录 157 个文件时，执行 `fs.renameSync(path.join(library, 'audit20-artist'), path.join(tempRoot, 'audit20-artist'))`。实际输出 `ENOENT: no such file or directory, scandir '…\library\audit20-artist'`，栈顶为 `src/server/library/scanner.js:88:23`。目录移走后盘上仍有 5,850 张，最终只入库 3,000 张，`audit39-artist` 无目录记录。退出接口 HTTP 200，子进程退出码 0，监听已关闭。

GM-079 要求同步目录新增和移除，R-27 要求启动时导入供反查。两个复现共用同一根因。r2 的异步读盘让用户能在一次扫描中变更磁盘目录，源路径失效会终止整个扫描。现有慢读用例保持目录稳定。两条启动路径共用同一扫描入口。

## 定向回归与门禁

| 命令或范围 | 独立输出 |
| --- | --- |
| `node --test --test-concurrency=1` 加本轮改动的 42 个测试文件（seq 640 单列）和 `795-presence-refresh.test.js`、`waterfall/binding.test.js` | 44 文件，177 通过、0 失败、0 跳过，退出 0 |
| `Get-ChildItem src,tests -Recurse -File`，按提交钩子代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`，`src/server/main.js = 19,509 B` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | 退出 0，`PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=1874` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY` |
| `git -c core.whitespace=cr-at-eol diff --check -- src/server tests 启动R275.bat` | 退出 0 |

独立复跑范围为派单要求和直接消费方。全仓串行结果见整改报告。

## 五项判据

1. **功能完整未通过。** seq 640 的首屏响应、P/Y/D 收录、新画师初始化勾选和反查早停用例均通过（`640-startup-library-scan.test.mjs:66`、`:173`、`:193`、`:215`）。F-02 的启动扫描遗漏仍可复现。
2. **模块化通过。** `main.js:402` 调用图库服务入口。图库服务负责串行编排，扫描器负责枚举和收录，存在性模块负责在册文件核查。目录名提取和路径错误分类的新增导出均有生产调用方。面板事件由 `src/web/shell/stream-wiring.js:21` 消费。扫描队列归单个图库服务实例，差异无新增继承、跨模块私有字段访问或模块级可变状态。体积门禁通过。
3. **禁止补丁套补丁通过。** 启动、手动刷新、迁移后刷新共用 `src/server/library/routes.js:36` 的扫描链。同步原图读取已被扫描入口内的异步读取替换，摘要算法仍归 `content-key.js:9`。
4. **禁止给不存在的东西加判定、校验通过。** 根目录、画师目录和文件记录的核对对应异步读取期间真实可变的路径和记录。新增导出由扫描及存在性核查消费。
5. **修改空间通过。** 根路径和文件归属通过已有图库接口读取，客户端经既有面板事件刷新。定向回归覆盖真实迁移、改名、导入后核验和下载调用面。

STARTUP_TIMEOUT_AUDIT_R2: FAIL
