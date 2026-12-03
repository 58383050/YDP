# CLOSING-6 整改 r1

B05 seq 653、669。旧候选的三个 Chrome 反例已在真实 `src/server/main.js` 上复现，再用本轮独立构建复跑。每次启动使用临时 SQLite、临时图库及回环地址。

## 阻断与逐 seq 证据

| 阻断 | seq | 整改落点 | 可运行证据 |
| --- | --- | --- | --- |
| F-01 | 669 | `src/server/http/routes.js:154` 为侧栏路由注入图库目录路径，复用现有绝对路径解析。原侧栏查询读取目录 mtime。 | `tests/e2e/artist-panel/669-search-sort.spec.js:40` 启动真实 `main.js`，断言 API 返回两个实盘目录时间和无目录行的 `null`，Chrome 验证用户名序、日期倒序及实时过滤。独立探针红态为两个 `null`、日期序 `["Artist 2","Artist 10"]`，绿态 HTTP 200 返回 `1793577600000`、`1794268800000`，日期序为 `["Artist 10","Artist 2"]`。 |
| F-02 | 653 | `src/server/main.js:251` 注入既有标记查询函数，`src/server/waterfall/order.js:30` 传本次排序的 `artistIds`。首屏、刷新和相似度排序共用此入口。 | `tests/integration/waterfall/653-r18-filter-modes.test.mjs:53` 覆盖有其他已勾选画师时的独立浏览及两种模式。Chrome 探针点击未勾选画师，请求 `?strict=strict&artistId=2` 返回 200，红态 `[7,8]` → 绿态 `[8]`。主页宽松 `[1,2,3,4,5,6]`，严格 `[2,4,6,10]`。 |
| F-03 | 669 | `src/web/artist-panel/panel-model.js:68` 将排序函数收为模块内部实现，由 `buildEntries` 调用。 | `tests/unit/web/artist-panel-model.test.js:17` 经 `buildEntries` 验证自然名称序、目录时间倒序和同日期按名排列。`rg -n '\bsortRows\b' src tests` 仅命中模块内部定义及调用。 |
| F-04 | 653 | `src/server/waterfall/filter.js:39` 直接应用下载谓词，`order.js:27` 接收下载筛选结果后才执行 DPY 边界筛选。合格补回的历史边界例外只作用于通过下载筛选的作品。 | `tests/integration/waterfall/756-recovery-filter.test.js:28` 覆盖边界前后各一个已有在盘原图的补回作品，同时验证无在盘原图的合格补回。Chrome 探针真实刷新中，`owned=1,present=1` 的作品 9 在红态回包出现，绿态排除。边界后的已删除作品 10 在严格模式仍出现。 |

首次全量运行暴露了 945 侧栏集成夹具用空对象代替图库仓储的问题。相同路由装配的 945/526 夹具统一使用各自现有临时 SQLite 的真实图库仓储。定向复跑 12 项全过。Chrome 的 669 目录排序与 648/653 重启用例复用同一个隔离主程序启动夹具。

## 门禁

日志与截图目录为 `D:/tmp/r275-closing6-rem-r1/`。三个入口探针为该目录下的 `production-sort.mjs`、`production-filter.mjs`、`production-recovery.mjs`，逐个用 `node` 执行。红、绿输出分别在对应的 `*-red.log` 与 `*-green.log`。

- 前端独立构建 `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing6-rem-r1/web` → 749 modules transformed，25.70s，退出 0。构建输出含 Sass 弃用及包体积提示。
- Chrome 158.0.8127.89，`node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing6-rem-r1/playwright.config.mjs --workers 1 --output D:/tmp/r275-closing6-rem-r1/playwright-output-final`，追加 `669-search-sort`、`835-identify-search`、`654-selection-rebuild-top`、`blacklist`、`restart-strict` 对应 spec。设置 `R275_E2E_WEB_ROOT` 为独立构建目录，`R275_E2E_SCREENSHOTS` 为 `screenshots-final` 绝对路径。27 项通过，58.7s。截图在 `screenshots-final/669-search-sort/`，包含用户名排序、文件夹日期排序和即时过滤。
- 定向 Node `node --test` 追加 `653-r18-filter-modes`、`756-recovery-filter`、`dpy-filter`、`688-order-projection`、`boundary-filter`、`filter`、`756-recovery-break`、`artist-panel-model`、`525-search-session` 的测试路径，24 通过、0 失败。`node --test --test-concurrency=1 'tests/integration/b12/945*.test.mjs' tests/integration/misc-search/526-create-routes-wiring.test.js` → 12 通过、0 失败。
- `node --test --test-concurrency=1` → 2646 项，2645 通过、0 失败、1 跳过，退出 0，607.358s。跳过项为环境无法构造的 `r5 B1 监听不过`。完整日志 `D:/tmp/r275-closing6-rem-r1/node-full-final.log`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1871`。
- `src/、tests/` 按钩子代码扩展名扫描 `>20000 B` → `CODE_COUNT=0`，`src/server/main.js` 为 19,841 B。离线需求包核查为 `PASS_PACKAGE_CHECKS_ONLY`。归属快照 `node tools/export-contract.mjs --seqs 653,669 --out D:/tmp/r275-closing6-rem-r1/contract.json` → `SNAPSHOT modules=458 seq=271/2 missing=0 state=21`。

## 五项自核

1. 功能完整。653 与 669 的实现位置和实测证据见上表，含真实入口和定向回归。
2. 模块化。HTTP 装配路径依赖并由侧栏查询读取 mtime，排序仍由面板模型负责。瀑布流排序通过注入的查询函数读取 DPY 标记，下载与历史边界继续由筛选模块顺序求值。改动没有新增继承或模块级可变状态。体积实测见门禁。
3. 禁止补丁套补丁。目录路径复用既有解析，画师范围直接来自本次排序，下载状态使用既有谓词。四项修改均落在各自权威路径。
4. 禁止给不存在的东西加判定、校验。删除仅测试使用的 `sortRows` 导出和失去共享用途的 `boundaryBreak` 包装。目录查无记录时沿用侧栏查询的 `null` 契约。测试夹具补齐实际仓储依赖。
5. 必须留下良好的修改空间。目录、画师范围、下载状态各从原有事实源取得。名称与日期排序共用 `buildEntries` 调用链。

本轮执行整改。独立复审留原会话，未提交 Git。
