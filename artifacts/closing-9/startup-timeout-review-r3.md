SECOND_REVIEW_INCREMENTAL: PASS/0

# B05 seq 640 · 启动探活与异步扫描容错独立审核 r3

## 范围与候选

基线为 `artifacts/closing-9/startup-timeout-review-r2.md` 的 F-02。按 `REVIEW.md` §4.2 核对 `startup-timeout-rem-r3.md` 的整改、扫描调用链和测试夹具的直接消费方。规则依据为 `GM_F05.json:1` 的 GM-016、`GM_F02.json:1` 的 GM-079／GM-080，以及 `artifacts/B12/rulings.md:372` 的 R-27。

候选为 HEAD `472a26eaf8b641cd164ba48f6c89c6efa42619b7` 上的工作树。下列散列在独立运行前后相同，三个整改文件与 r3 整改报告一致，四个直接关联文件与 r2 审核报告一致。

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `src/server/library/scanner.js` | 7,123 | `7eea949bc2964989fb43b86170b0c819cce46a54e7b425cb637b968855de64ed` |
| `tests/integration/library/640-startup-library-scan.test.mjs` | 12,934 | `dad916c6b7eecec6f8140f3cbaf3b7c81eaffb1caf5d6ef174c0e183fc9da99b5` |
| `tests/integration/library/_fixture.js` | 4,767 | `8482fbedf7f1b8bb72fe8d179a1d9ef318d9110a76a257ad904b080fd65fcc09` |
| `src/server/main.js` | 19,509 | `456369a34953b4d492dd700d241203aa2fd1a5dbc9965095cc969df701697e39` |
| `src/server/library/presence.js` | 2,083 | `72fd277635ec675f51b99143544f327782f3875697f23f7a592c179ed440ff3c` |
| `src/server/library/routes.js` | 7,091 | `aab2f1483a05a982b6791bc2b63b1e4cea2c83e2162cae7536905e640a1d5f6c` |
| `启动R275.bat` | 2,972 | `95451fb9ca264f0c14cd1eb6f95d44ce9fa6e5c0d11126317327d68d0a63ef0a` |

## F-02 已闭合

`src/server/library/scanner.js:14` 集中处理局部读取的 `ENOENT`／`ENOTDIR`，其余错误继续抛出。画师目录枚举（`:94`）、一级子目录枚举（`:110`）和原图读盘（`:51`）各自在对应循环跳过已消失的子项。整目录缺席经 `:116`、`:121` 复核，由 `:125` 调用统一的画师移除入口。保留目录中的缺图经 `src/server/library/routes.js:36` 的同轮扫描与存在性核查，由 `src/server/library/presence.js:28`、`:38` 更新原有记录。

`640-startup-library-scan.test.mjs:193` 的四个子用例用真实改名和异步 I/O 触发上述路径。`:237` 至 `:250` 断言后续画师与原图入库、整个丢失目录及其文件记录被清除，以及保留目录中的旧记录标为 `present=0`、同目录其他原图正常收录。夹具在 `_fixture.js:38`、`:59` 透传现有 `fsOps`，用例调用生产服务的 `verifyAtStartup()`。

另用 `node --input-type=module -` 执行独立探针。每轮通过真实图库服务在临时 SQLite 库中收录 `a-moved/101 p0 a-moved.jpg`，加入尚未收录的 `z-untouched/102 p0 z-untouched.jpg`，再在动态回环端口启动 `node --import=data:… src/server/main.js`。预加载探针在目标 `fs.promises.readdir` 或 `fs.promises.readFile` 调用前用 `fs.renameSync` 移出 `a-moved`，记录真实文件系统返回的错误后原样抛回扫描器。两轮均在首次启动扫描完成后查询数据库及目录记录，并经 HTTP 正常退出。

| 自然触发的错误 | 启动扫描后的 `local_file` | 旧画师目录记录 | 实际 HTTP 与退出结果 |
| --- | --- | --- | --- |
| `readdir ENOENT:scandir` | `[{"rel_path":"z-untouched/102 p0 z-untouched.jpg","present":1}]` | `REMOVED_FOLDER=true` | `HOME_HTTP=200 EXIT_HTTP=200 CHILD_EXIT=0` |
| `readFile ENOENT:open` | `[{"rel_path":"z-untouched/102 p0 z-untouched.jpg","present":1}]` | `REMOVED_FOLDER=true` | `HOME_HTTP=200 EXIT_HTTP=200 CHILD_EXIT=0` |

## 独立验证

Windows Node `v24.21.0`。表内命令退出码均为 `0`。

| 命令或验证口径 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/library/640-startup-library-scan.test.mjs` | `tests 11 / pass 11 / fail 0 / skipped 0`。读盘期间 Node 入口的首页和 JS 分别为 HTTP 200、23 ms 和 13 ms，批处理入口为 HTTP 200、4 ms 和 9 ms。 |
| `node --test --test-concurrency=1 tests/integration/library/scanner.test.js tests/integration/library/presence.test.js tests/integration/library/routes.test.js tests/integration/migration/517-offline-startup-presence.test.js tests/integration/import/795-presence-refresh.test.js` | `tests 18 / pass 18 / fail 0 / skipped 0`。覆盖手动刷新、离线冻结、导入后的存在性核查和夹具直接调用方。 |
| `Get-ChildItem src,tests -Recurse -File`，按 `.git/hooks/pre-commit:18` 的代码扩展名筛选 `Length -gt 20000` | `CODE_COUNT=0` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1874` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY` |
| `git -c core.whitespace=cr-at-eol diff --check -- src/server/library/scanner.js tests/integration/library/640-startup-library-scan.test.mjs tests/integration/library/_fixture.js` | 无诊断输出 |

全仓串行结果由整改报告记录为 `2662 tests / 2661 pass / 0 fail / 1 skipped`。本席独立运行范围为表中测试和真实入口探针。

## 五项判据

1. **功能完整通过。** F-02 的两个原失败路径在真实服务中均完成收录及移除。专项用例补齐一级子目录和单张原图消失的证据，seq 640 的 P/Y/D 导入、画师初始勾选与反查早停用例均通过。
2. **模块化通过。** `createScanner()` 的唯一输出 `scan()` 负责磁盘条目同步。生产消费方 `routes.js:25`、`:38` 通过该接口编排，测试夹具调用同一实现。存在性核查与目录移除仍由各自服务承担。本轮新增函数为扫描器私有函数，差异未引入继承、跨模块内部访问或模块级可变状态，体积门禁通过。
3. **禁止补丁套补丁通过。** 启动、手动刷新和迁移后刷新共用 `routes.js:36` 的 `rescan()`。整改落在该链的原有读取点。
4. **禁止给不存在的东西加判定、校验通过。** 三处局部跳过均有真实文件系统错误和继续执行的证据，目录缺席复核也消费同一私有错误处理函数。
5. **修改空间通过。** 局部缺失错误的处理集中在 `scanner.js:14`，根路径可用性由原有 `pathUnavailable` 接口负责，移除与 `present` 更新各经原有写入入口。

F-02 闭合 1/1，新增阻断 0。

STARTUP_TIMEOUT_AUDIT_R3: PASS
