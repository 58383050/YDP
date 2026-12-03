# CLOSING-9 · R-27 执行报告

本单为 B05 seq 640（GM-016）。规则原文「首次收录新画师时，默认在画师列表中勾选该画师。」见需求原件 `GM_F05.json`。启动扫描与反查早停见 `artifacts/B12/rulings.md:372`。

| seq | 义务段 | 实现与运行证据 |
| --- | --- | --- |
| 640 | 启动扫描、文件入库、新画师默认勾选 | `src/server/main.js:400` 调用图库启动入口，`src/server/main.js:418` 等待扫描后启动反查。`src/server/library/routes.js:35` 复用图库扫描与按盘核验。`tests/integration/library/640-startup-library-scan.test.mjs:22` 已通过。 |
| 640 | PID / YID / DID 反查及目录级早停 | `tests/integration/library/640-startup-library-scan.test.mjs:42` 已复现当前反查循环对三个来源分别多请求作品 102。对应循环位于 `src/server/wiring/artist-rename.js:26`，超出派单正文允许写入的路径，等待扩权。 |

## 运行记录

- 改代码前运行 `node --test tests/integration/library/640-startup-library-scan.test.mjs`，2 例、0 通过、2 失败。真实服务未收录磁盘画师。反查在三个来源各访问了 101、102。
- 启动扫描接线后运行 seq 640、图库扫描和离线启动核验用例，10 例、9 通过、1 失败，失败为早停断言。
- 迁移续传、切换导入、图库路由和存在性核验定向回归，15 例通过。
- R-07/R-08 启动自动改名、存在性与端口相关回归，159 例通过。
- 加入 seq 640 用例前启动的全仓串行运行退出码 0，2,649 例、2,648 通过、0 失败、1 跳过。
- 当前候选 `node --test --test-concurrency=1` 退出码 1，2,651 例、2,649 通过、1 失败、1 跳过，耗时 476.9 秒。唯一失败是 seq 640 的早停用例。
- `CODE_COUNT=0`，`src/server/main.js` 为 19,666 B。
- 四校验器末行依次为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1872`。
- 需求包检查为 `PASS_PACKAGE_CHECKS_ONLY`。归属快照 `node tools/export-contract.mjs --seqs 640 --out "$env:TEMP/r275-r27-contract.json"` 输出 `modules=461 seq=273/1 missing=0 state=21`。

## 结构自检

2. 组合根调度启动作业，图库服务装配现有本地读写能力。沿用现有导出接口，新增状态限于启动回调里的 Promise，未增加继承。
3. 启动、手动和迁移复用同一个图库扫描与存在性核验入口。
4. 新增启动调用使用已装配的图库服务。目录不可访问时由已有扫描与核验路径处理。
5. 文件名文法、画师默认勾选以及存在性写入继续由现有模块分别持有。
