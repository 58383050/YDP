# 第二阶段 L2 浏览器 E2E 独立复验报告 r2

日期：2026-12-20  
席位：`group/group`  
仓库 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`（`main...origin/main [ahead 2]`）  
Node.js：`v24.21.0`  
npm：`11.19.0`  
系统 Chrome：`158.0.8127.108`  
隔离副本：`D:\tmp\r275-phase2-l2-e2e-r2-20261220-125338\repo`  
证据目录：`artifacts/B03/circle-y123-20261218/phase2-l2-e2e-r2/20261220-125338/`

## 结论

**本轮限定范围的隔离构建与完整 Artist Panel 浏览器 E2E 复验通过。**

- 隔离构建 `npm.cmd run build` 退出码 `0`，耗时 `16912.278 ms`，生成 `dist/web` 3 个文件、共 `1,554,361` 字节。
- 完整目录 E2E 退出码 `0`：`77 passed / 0 failed / 0 skipped / 0 flaky`。
- 共运行 `17` 个 spec，全部通过；失败项：无；跳过项：无。
- 端口 `15199` 运行前监听数 `0`，运行后监听数 `0`。
- 本轮未修改产品源码或测试源码，未提交、未推送，未启动或重启生产服务，未修改 `.data/r275.db`。

本报告只证明本轮隔离构建及完整 `tests/e2e/artist-panel` 浏览器 E2E 的结果，不宣称完整第二阶段 L2 Node 门禁、L3、最终验收或发布通过。

## 隔离与环境

- 隔离副本排除了 `.git`、`.data`、`dist`、`artifacts`、`node_modules`；`node_modules` 以目录联接复用共享仓库依赖。
- 隔离检查结果：`git=false`、`data=false`、`distBeforeBuild=false`、`artifacts=false`、`nodeModulesIsReparsePoint=true`。
- 初始快照复制并逐一校验 `2311` 个文件，SHA-256 不一致数 `0`。
- E2E 使用端口 `15199`，`playwright.config.js` 为 `channel: 'chrome'`、`reuseExistingServer: false`。
- E2E 使用独立运行目录：`D:\tmp\r275-phase2-l2-e2e-r2-20261220-125338\e2e-artist-panel-all`；数据目录、截图目录、Web 构建目录均为该隔离副本下的独立路径。
- 运行前清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 及对应小写环境变量。
- 生产库 `.data/r275.db` 运行前后核对一致：长度 `3375947776` 字节，最后写入时间 `2026-12-20T02:16:58.8822980Z`，本轮未写入。

## 隔离构建

工作目录：`D:\tmp\r275-phase2-l2-e2e-r2-20261220-125338\repo`

```text
npm.cmd run build
```

- 退出码：`0`
- 实际耗时：`16912.278 ms`（Vite 输出 `built in 15.54s`）
- `dist/web` 存在，共 3 个文件、合计 `1,554,361` 字节。
- 非致命构建提示：Sass legacy JS API 弃用警告，以及 Vite 提示部分 chunk 超过 500 kB。

| 产物 | 字节 | SHA-256 |
|---|---:|---|
| `dist/web/index.html` | 445 | `bd1cc3ea0c255f4ba37aead6ec41620500577d0f35eff1a98566295f19dbb327` |
| `dist/web/assets/index-lQVAEszR.css` | 829443 | `e9d24ead1f233a6f68942db0129e9ad761a553d296e81885edee7f1c9303c1cc` |
| `dist/web/assets/index-D6pEFsiJ.js` | 724473 | `0ef4742b3b84fe6f62c28a56396e4219751b33ca74fcfc5b678cfbb0772f4d08` |

最终采信记录为 `build.json`、`build.stdout.log`、`build.stderr.log`；`build-attempt1.*`、`build-attempt2.*` 为日志捕获包装层尝试记录，不作为构建结论。

## 完整 Artist Panel E2E

工作目录：`D:\tmp\r275-phase2-l2-e2e-r2-20261220-125338\repo`

```text
node_modules\.bin\playwright.cmd test tests/e2e/artist-panel --workers=1 --reporter=line,json
```

- 退出码：`0`
- 耗时：`107320.141 ms`（Playwright line 输出 `77 passed (1.8m)`）
- JSON 统计：`expected=77`、`unexpected=0`、`skipped=0`、`flaky=0`、`errors=0`
- 结果：`77 passed / 0 failed / 0 skipped / 0 flaky`
- 失败项：无
- 日志：`e2e-artist-panel-all.stdout.log`、`e2e-artist-panel-all.stderr.log`
- JSON：`playwright-artist-panel-all.json`、`playwright-artist-panel-all-summary.json`
- 结果与逐 spec 汇总：`e2e-artist-panel-all-result.json`、`e2e-artist-panel-all-specs.json`

当前隔离快照共包含 17 个 Artist Panel spec、77 条用例；本轮按当前工作树全目录实测，未沿用历史 82 条计数。

| spec | tests | pass | fail |
|---|---:|---:|---:|
| `tests/e2e/artist-panel/1046-live-identity.spec.js` | 2 | 2 | 0 |
| `tests/e2e/artist-panel/105-grill-badge.spec.js` | 1 | 1 | 0 |
| `tests/e2e/artist-panel/191-grill-new.spec.js` | 1 | 1 | 0 |
| `tests/e2e/artist-panel/3-verified-home-readonly.spec.js` | 1 | 1 | 0 |
| `tests/e2e/artist-panel/510-filtered-selection.spec.js` | 1 | 1 | 0 |
| `tests/e2e/artist-panel/625-rescan-context-menu.spec.js` | 1 | 1 | 0 |
| `tests/e2e/artist-panel/654-closing-7-ux.spec.js` | 7 | 7 | 0 |
| `tests/e2e/artist-panel/669-search-sort.spec.js` | 2 | 2 | 0 |
| `tests/e2e/artist-panel/835-identify-search.spec.js` | 6 | 6 | 0 |
| `tests/e2e/artist-panel/exception-filter.spec.js` | 6 | 6 | 0 |
| `tests/e2e/artist-panel/fast-scroll.spec.js` | 5 | 5 | 0 |
| `tests/e2e/artist-panel/other-sources.spec.js` | 2 | 2 | 0 |
| `tests/e2e/artist-panel/panel-shell.spec.js` | 10 | 10 | 0 |
| `tests/e2e/artist-panel/row-state.spec.js` | 10 | 10 | 0 |
| `tests/e2e/artist-panel/selection.spec.js` | 10 | 10 | 0 |
| `tests/e2e/artist-panel/source-manager.spec.js` | 11 | 11 | 0 |
| `tests/e2e/artist-panel/sup-13-restart-search-empty.spec.js` | 1 | 1 | 0 |

测试 stderr 中存在非断言的隔离服务提示，例如 `artist profile refresh failed D 1 no_eligible_port`、`library startup scan incomplete: path_unavailable`；不影响退出码、测试统计或断言结果。

## 运行后完整性

- 产品与测试范围（`src/**`、`tests/**`、`package.json`、`package-lock.json`、`playwright.config.js`、`vite.config.js`）共 `2133` 个文件，运行后与隔离副本逐一 SHA-256 一致，`mismatchCount=0`。
- 运行期间共享仓库的 `docs/workflow.md` 发生并行更新；该文件不在本轮产品与测试范围，隔离副本保留启动时快照。
- 端口 `15199` 运行前与运行后监听列表均为空。
- 本轮未修改 `src/`、`tests/`、`package.json`、`playwright.config.js`，未提交或推送。

## 证据索引

- 环境与隔离：`environment.json`、`isolation.json`、`post-run.json`、`post-run-scope-integrity.json`
- 构建：`build.json`、`build.stdout.log`、`build.stderr.log`
- E2E：`e2e-artist-panel-all-result.json`、`e2e-artist-panel-all-specs.json`、`e2e-artist-panel-all.stdout.log`、`e2e-artist-panel-all.stderr.log`
- Playwright 原始 JSON：`playwright-artist-panel-all.json`、`playwright-artist-panel-all-summary.json`
- 端口：`port-15199-before.json`、`port-15199-after-all.json`

## 剩余事项

- 本轮限定范围内的隔离构建与完整 Artist Panel 浏览器 E2E 均为 PASS，可由主控按当前流程收口。
- 完整第二阶段 L2 Node 门禁、有效矩阵审计、L3、最终验收与发布不在本轮结论内，仍需按相应层级单独实测。
