# 第二阶段 L2 隔离构建与受影响浏览器 E2E 门禁报告

日期：2026-12-20  
席位：`group/group`  
仓库 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`（`main...origin/main [ahead 2]`）  
Node.js：`v24.21.0`  
npm：`11.19.0`  
系统 Chrome：`158.0.8127.108`  
隔离副本：`D:\tmp\r275-phase2-l2-e2e-20261220-122105\repo`  
证据目录：`artifacts/B03/circle-y123-20261218/phase2-l2-e2e/20261220-122105/`

## 结论

**本轮隔离构建通过，但受影响浏览器 E2E 未通过，不能登记为第二阶段 L2 浏览器门禁绿态。**

- 隔离构建 `npm.cmd run build` 退出码 `0`，耗时 `18208.328 ms`，生成 `dist/web` 3 个文件、共 `1,554,200` 字节。
- 指定全目录 E2E 命令退出码 `1`：`82 tests / 67 pass / 15 fail / 0 skipped / 0 flaky`。
- 逐 spec 独立运行合计同样为：`82 tests / 67 pass / 15 fail / 0 skipped / 0 flaky`；17 个 spec 中 14 个退出码 `0`，3 个退出码 `1`。
- 两次运行（全目录一次、逐 spec 各一次）在独立数据目录中得到的 15 条失败集合完全一致。
- 端口 `15199` 运行前无监听，全目录运行后及每个 spec 运行后均无监听。
- 本轮未修改产品源码或测试源码，未提交、未推送，未启动或重启生产服务，未修改 `.data/r275.db`。

## 隔离与环境

- 隔离副本排除了 `.git`、`.data`、`dist`、`artifacts`、`node_modules`；`node_modules` 以目录联接复用共享仓库依赖。
- 隔离检查结果：`gitExists=false`、`dataExists=false`、`distBeforeBuild=false`、`artifactsExists=false`。
- E2E 使用端口 `15199`，`playwright.config.js` 中 `channel: 'chrome'`、`reuseExistingServer: false`；每次运行均使用独立 `R275_E2E_RUN_ROOT`、`R275_DATA_DIR`、`R275_E2E_SCREENSHOTS` 与临时目录。
- 运行前清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 及对应小写环境变量。
- 共享仓库 `src`、`tests`、`package.json`、`playwright.config.js` 共 `2130` 个文件与隔离快照逐一 SHA-256 相同，`mismatchCount=0`。
- 生产库 `.data/r275.db` 本轮结束核对时最后写入时间为 `2026-12-20T10:16:58.8822980+08:00`，早于本轮隔离运行开始时间 `12:21`；本轮未写入该库。

## 隔离构建

工作目录：`D:\tmp\r275-phase2-l2-e2e-20261220-122105\repo`

```text
npm.cmd run build
```

- 退出码：`0`
- 实际耗时：`18208.328 ms`（Vite 输出 `built in 17.32s`）
- `dist/web` 存在，共 3 个文件、合计 `1,554,200` 字节。
- 非致命构建提示：Sass legacy JS API 弃用警告，以及 Vite 提示部分 chunk 超过 500 kB。

| 产物 | 字节 | SHA-256 |
|---|---:|---|
| `dist/web/index.html` | 445 | `458f6c302c4c3564120a8ae66e0a3b2e2bf7dd6c296078207aec21b47d701a8a` |
| `dist/web/assets/index-Bq-pNXb0.css` | 829443 | `2c87a9f324261808c45dbc1d6ed58199b07eea737199bff0ccc7fbf200445ba6` |
| `dist/web/assets/index-ZeZ8CDkS.js` | 724312 | `3ccdad921e344aefbab9bf32911bdb5dfa20b8690812364bcf3d0ed8d8c48cff` |

构建日志：`build.stdout.log`、`build.stderr.log`；结构化结果：`build.json`。

## 全目录 E2E 门禁

工作目录：`D:\tmp\r275-phase2-l2-e2e-20261220-122105\repo`

```text
node_modules\.bin\playwright.cmd test tests/e2e/artist-panel --workers=1 --reporter=line,json
```

- 退出码：`1`
- 耗时：`348267.796 ms`
- 统计：`82 tests / 67 pass / 15 fail / 0 skipped / 0 flaky`
- JSON reporter：`expected=67`、`unexpected=15`、`skipped=0`、`flaky=0`
- 运行前端口 `15199` 监听数：`0`；运行后监听数：`0`
- 日志：`e2e-artist-panel-all.stdout.log`、`e2e-artist-panel-all.stderr.log`
- JSON：`playwright-artist-panel-all.json`
- 结果与端口：`e2e-artist-panel-all-result.json`、`port-15199-before.json`、`port-15199-after-all.json`

## 逐 spec 独立运行

每个 spec 均在全新隔离数据目录中按下列命令执行；`<spec>` 为表内完整路径。每个 spec 运行后端口 `15199` 监听数均为 `0`。

```text
node_modules\.bin\playwright.cmd test <spec> --workers=1 --reporter=line,json
```

| spec | 命令 | 退出码 | tests | pass | fail | skip | flaky | 失败位置 |
|---|---|---:|---:|---:|---:|---:|---:|---|
| `tests/e2e/artist-panel/1046-live-identity.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/1046-live-identity.spec.js --workers=1 --reporter=line,json` | 0 | 2 | 2 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/105-grill-badge.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/105-grill-badge.spec.js --workers=1 --reporter=line,json` | 0 | 1 | 1 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/191-grill-new.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/191-grill-new.spec.js --workers=1 --reporter=line,json` | 0 | 1 | 1 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/3-verified-home-readonly.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/3-verified-home-readonly.spec.js --workers=1 --reporter=line,json` | 0 | 1 | 1 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/510-filtered-selection.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/510-filtered-selection.spec.js --workers=1 --reporter=line,json` | 0 | 1 | 1 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/625-rescan-context-menu.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/625-rescan-context-menu.spec.js --workers=1 --reporter=line,json` | 0 | 1 | 1 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/654-closing-7-ux.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/654-closing-7-ux.spec.js --workers=1 --reporter=line,json` | 0 | 7 | 7 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/669-search-sort.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/669-search-sort.spec.js --workers=1 --reporter=line,json` | 0 | 2 | 2 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/835-identify-search.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/835-identify-search.spec.js --workers=1 --reporter=line,json` | 0 | 6 | 6 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/exception-filter.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/exception-filter.spec.js --workers=1 --reporter=line,json` | 0 | 6 | 6 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/fast-scroll.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/fast-scroll.spec.js --workers=1 --reporter=line,json` | 0 | 5 | 5 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/other-sources.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/other-sources.spec.js --workers=1 --reporter=line,json` | 1 | 7 | 0 | 7 | 0 | 0 | `other-sources.spec.js:78,119,148,178,204,242,280` |
| `tests/e2e/artist-panel/panel-shell.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/panel-shell.spec.js --workers=1 --reporter=line,json` | 0 | 10 | 10 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/row-state.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/row-state.spec.js --workers=1 --reporter=line,json` | 1 | 10 | 5 | 5 | 0 | 0 | `row-state.spec.js:171,223,246,276,292` |
| `tests/e2e/artist-panel/selection.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/selection.spec.js --workers=1 --reporter=line,json` | 0 | 10 | 10 | 0 | 0 | 0 | — |
| `tests/e2e/artist-panel/source-manager.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/source-manager.spec.js --workers=1 --reporter=line,json` | 1 | 11 | 8 | 3 | 0 | 0 | `source-manager.spec.js:133,303,363` |
| `tests/e2e/artist-panel/sup-13-restart-search-empty.spec.js` | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/sup-13-restart-search-empty.spec.js --workers=1 --reporter=line,json` | 0 | 1 | 1 | 0 | 0 | 0 | — |

逐 spec 日志与 JSON：`e2e-spec-*.stdout.log`、`e2e-spec-*.stderr.log`、`playwright-spec-*.json`；汇总：`e2e-spec-runs.json`、`e2e-spec-summary.json`。

## 失败事实位置

以下位置均为测试断言或测试操作失败位置，仅记录客观事实，不作根因归属。

| spec 位置 | 结果 | 实际失败事实 |
|---|---|---|
| `tests/e2e/artist-panel/other-sources.spec.js:78:23` | `failed` | `other-sources-a1` 预期数量 `1`，实际 `0`。 |
| `tests/e2e/artist-panel/other-sources.spec.js:119:16` | `timedOut` | 30 秒内等待点击 `other-sources-a1` 超时。 |
| `tests/e2e/artist-panel/other-sources.spec.js:148:71` | `timedOut` | 30 秒内等待点击 `other-sources-a3` 超时。 |
| `tests/e2e/artist-panel/other-sources.spec.js:178:15` | `timedOut` | 30 秒内等待点击 `other-sources-a1` 超时。 |
| `tests/e2e/artist-panel/other-sources.spec.js:204:15` | `timedOut` | 30 秒内等待点击 `other-sources-a1` 超时。 |
| `tests/e2e/artist-panel/other-sources.spec.js:242:15` | `timedOut` | 30 秒内等待点击 `other-sources-a1` 超时。 |
| `tests/e2e/artist-panel/other-sources.spec.js:280:15` | `timedOut` | 30 秒内等待点击 `other-sources-a1` 超时。 |
| `tests/e2e/artist-panel/row-state.spec.js:171:23` | `failed` | `fetch-date-a5` 未找到，预期文本 `26.11.09`。 |
| `tests/e2e/artist-panel/row-state.spec.js:223:44` | `failed` | 名称元素 `title` 属性实际为 `null`。 |
| `tests/e2e/artist-panel/row-state.spec.js:246:113` | `failed` | 来源按钮标签预期 `P1`…`P8`，实际 `PB1`…`PB8`。 |
| `tests/e2e/artist-panel/row-state.spec.js:276:16` | `failed` | 浮层文本预期包含 `各站点用户名：旧 名`，实际为 `当前 名` 与 `其他名称：旧 名`。 |
| `tests/e2e/artist-panel/row-state.spec.js:292:28` | `failed` | 未找到以 `各站点用户名：` 开头的非空行，实际为空字符串。 |
| `tests/e2e/artist-panel/source-manager.spec.js:133:20` | `failed` | 写后重取失败回执实际包含旧名 `已添加 丙 回执失败`。 |
| `tests/e2e/artist-panel/source-manager.spec.js:303:22` | `failed` | 500 错误文本实际包含内部码 `database_locked`。 |
| `tests/e2e/artist-panel/source-manager.spec.js:363:27` | `failed` | 批量部分失败文本实际为 `candidate_not_found`。 |

失败集合核对：`e2e-failure-comparison.json` 记录全目录运行 15 条、逐 spec 运行 15 条，`identical=true`，无仅出现在单次运行的失败项。

## 范围与下一步

- 本轮未修改 `src/`、`tests/`、`package.json`、`playwright.config.js`，未提交或推送。
- 本轮未启动或重启生产服务，未修改 `.data/r275.db`；所有构建与浏览器数据仅写入隔离副本、临时目录及本轮新证据目录。
- 当前事实为：隔离构建通过，浏览器 E2E 有 3 个 spec、15 条用例失败，第二阶段 L2 浏览器门禁未通过。
- 下一步由主控按现行流程将失败事实交 Astra 定位/整改或纠偏测试；本报告不代作根因结论，不宣称完整 L2、L3、验收或发布通过。

## 证据索引

- 环境与隔离：`environment.json`、`isolation.json`、`snapshot-integrity.json`
- 构建：`build.json`、`build.stdout.log`、`build.stderr.log`
- 全目录 E2E：`e2e-artist-panel-all-result.json`、`e2e-artist-panel-all.stdout.log`、`e2e-artist-panel-all.stderr.log`、`playwright-artist-panel-all.json`、`playwright-artist-panel-all-summary.json`
- 逐 spec E2E：`e2e-spec-runs.json`、`e2e-spec-summary.json`、`e2e-spec-*.stdout.log`、`e2e-spec-*.stderr.log`、`playwright-spec-*.json`
- 失败对比与端口：`e2e-failure-comparison.json`、`port-15199-before.json`、`port-15199-after-all.json`
