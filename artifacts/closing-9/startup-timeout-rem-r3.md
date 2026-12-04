# B05 seq 640 · 启动扫描整改 r3

## F-02 红态

基线为 `artifacts/closing-9/startup-timeout-review-r2.md` 的 F-02，基线工作树 HEAD `472a26eaf8b641cd164ba48f6c89c6efa42619b7`。定向命令在修改扫描器前执行。

```powershell
node --test --test-concurrency=1 --test-name-pattern='640 startup scan still imports' tests/integration/library/640-startup-library-scan.test.mjs
```

退出 `1`，`tests 5 / pass 0 / fail 5`（四个子用例和父用例）。测试在真实异步 I/O 发起前移走目标，`fs.promises.readdir` 对画师目录及一级子目录分别返回 `ENOENT`（`scandir`），`fs.promises.readFile` 对画师目录已移走及单张原图已移走分别返回 `ENOENT`（`open`）。四例均触发 `library startup scan failed`，启动扫描返回 `undefined`。

```text
library startup scan failed Error: ENOENT: no such file or directory, scandir 'D:\tmp\r275-m2-OmwN1y\library\a-moved'
library startup scan failed Error: ENOENT: no such file or directory, open 'D:\tmp\r275-m2-NsrBmf\library\a-moved\101 p0 a-moved.jpg'
AssertionError [ERR_ASSERTION]: startup scan completed without swallowing an error
```

## 修复与绿态

[选择] 以单次子项 I/O 为容错边界，复用既有缺失路径判定（`ENOENT`、`ENOTDIR`）。整画师级捕获会连带跳过同目录其他原图，逐项处理能保留它们的导入。全仓搜索异步目录枚举和原图读取后，确认本轮扫描链有三处子项读取会传播缺失异常。`scanner.js:14` 统一处理这三处和目录缺席复核（`:51`、`:94`、`:110`、`:121`）。其他 I/O 错误继续上抛。根目录枚举保留原有错误行为，根路径切换仍由原有快照检查处理。

| seq / 义务 | 实现位置 | 可运行证据 |
| --- | --- | --- |
| 640 / R-27：目录或原图在本轮扫描中消失，后续目录继续导入 | `src/server/library/scanner.js:51`、`:94`、`:110` | `tests/integration/library/640-startup-library-scan.test.mjs:193`。四种移走时机均核对后续在盘画师和原图入库，单图移走时也核对同画师的另一张原图入库。 |
| 640 / GM-079、GM-080：同轮核实移除与缺失状态 | `src/server/library/scanner.js:117`、`src/server/library/routes.js:36`、`src/server/library/presence.js:28` | 同一用例 `:237` 起检查 `removedFolders` 和整目录在册记录清理，或核对保留目录的 `presence.updates` 及在册原图 `present=0`。 |

同一条红态命令修复后退出 `0`，`tests 5 / pass 5 / fail 0 / skipped 0`。用例经生产图库服务的 `verifyAtStartup()` 运行并检查真实 SQLite 记录，夹具借既有 `fsOps` 注入点安排移走时机。

## 门禁

Windows Node `v24.21.0`。

| 命令 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 `0`，`tests 2662 / pass 2661 / fail 0 / skipped 1`，耗时 485.367 秒。跳过项为既有 `r5 B1 监听不过` 的环境条件。 |
| `node tools/verify-batch-plan.mjs` | 退出 `0`，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 `0`，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | 退出 `0`，`PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | 退出 `0`，`PASS ZERO-READER keys=1874` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 `0`，`PASS_PACKAGE_CHECKS_ONLY` |
| `Get-ChildItem src,tests -Recurse -File`，按提交钩子后缀统计 `Length -gt 20000` | `CODE_COUNT=0`，`main.js` 19,509 B，`scanner.js` 7,123 B，seq 640 用例 12,934 B，夹具 4,767 B。不筛后缀的统计为 103 件，涉及 101 个 PNG 和 2 个 JSON，整改前后相同。 |
| `node tools/export-contract.mjs --seqs 640 --out <临时目录>/contract.json` | 退出 `0`，`SNAPSHOT modules=463 seq=273/1 missing=0 state=22` |
| `git -c core.whitespace=cr-at-eol diff --check -- src/server/library tests` | 退出 `0` |

本轮候选 SHA-256：

| 文件 | SHA-256 |
| --- | --- |
| `src/server/library/scanner.js` | `7eea949bc2964989fb43b86170b0c819cce46a54e7b425cb637b968855de64ed` |
| `tests/integration/library/640-startup-library-scan.test.mjs` | `dad916c6b7eecec6f8140f3cbaf3b7c81eaffb1caf5d6ef174c0e183fc9da99b5` |
| `tests/integration/library/_fixture.js` | `8482fbedf7f1b8bb72fe8d179a1d9ef318d9110a76a257ad904b080fd65fcc09` |

## 五项自查

1. **功能完整。** 四个真实路径失效场景均有红绿证据。整目录移除与单张原图缺失分别经既有移除和存在性核查路径验证。
2. **模块化。** 扫描器负责枚举、入库和局部 I/O 失败处理。确认移除仍使用 `removeArtist`，原图缺失仍由存在性核查回写。改动只增加扫描器内部函数和对既有夹具的测试注入，无新增继承、公有接口或模块级可变状态。代码体积门禁通过。
3. **禁止补丁套补丁。** 缺失错误直接在原扫描器的读取点处理，启动、手动刷新和迁移后刷新共用原有扫描链。
4. **禁止给不存在的东西加判定、校验。** 三处跳过分支均对应运行时真实可消失的子项，缺失分类以真实 I/O 结果为依据。
5. **必须留下良好的修改空间。** 子项 I/O 与目录缺席复核共用同一个错误分类函数。移除规则和 `present` 写入规则各由既有职责承载。
