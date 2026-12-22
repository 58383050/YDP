# 第二阶段五项 Bug 独立绿态复验报告（r2）

日期：2026-12-20

## 环境与范围

- 共享仓库分支：`main`
- 共享仓库 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`
- Node.js：`v24.21.0`
- 系统 Chrome：`158.0.8127.108`
- 直接 Node 测试在共享工作树逐文件执行；测试临时目录通过 `TEMP`、`TMP`、`TMPDIR` 指向本轮证据目录下的独立子目录。
- 隔离副本：`D:\tmp\r275-phase2-five-bugs-green-r2-20261220-081525`
- 隔离副本未包含共享 `.data`、`dist`、`artifacts`、`.git`；当前共享 19 个目标产品/测试文件与隔离副本逐一 SHA-256 相同。
- 证据根目录：`artifacts/B03/circle-y123-20261218/phase2-five-bugs-green-r2/independent-20261220-081525/`

## 隔离构建

工作目录：`D:\tmp\r275-phase2-five-bugs-green-r2-20261220-081525`

```text
npm.cmd run build
```

- 退出码：`0`
- 耗时：`22517 ms`
- 产物：`dist/web` 存在，共 `3` 个文件，合计 `1554200` 字节
- 日志：`build.log`

## 直接 Node 测试

逐文件命令均为 `node --test --test-reporter=spec <文件>`，每个文件单独启动 Node 进程。

| 文件 | 退出码 | tests | pass | fail | skipped |
|---|---:|---:|---:|---:|---:|
| `tests/integration/identity/25-mixed-folder-two-first-authors.test.mjs` | 0 | 1 | 1 | 0 | 0 |
| `tests/integration/identity/544-first-full-ownership.test.mjs` | 0 | 1 | 1 | 0 | 0 |
| `tests/integration/identity/562-account-name-evidence.test.mjs` | 0 | 2 | 2 | 0 | 0 |
| `tests/integration/identity/835-import-identity-boundaries.test.mjs` | 1 | 5 | 4 | 1 | 0 |
| `tests/unit/b03/1046-artist-hash.test.mjs` | 0 | 1 | 1 | 0 | 0 |

直接 Node 合计：`5` 个文件，`10` 个用例，`9` 通过、`1` 失败、`0` 跳过。

失败事实：

- 用例定义位置：`tests/integration/identity/835-import-identity-boundaries.test.mjs:54`
- 失败断言位置：`tests/integration/identity/835-import-identity-boundaries.test.mjs:71`
- 实际值：`[]`
- 期望值：`["502"]`
- 日志：`node-04-tests_integration_identity_835-import-identity-boundaries.test.mjs.log`

## 相邻名称回归

逐文件命令均为 `node --test --test-reporter=spec <文件>`。

| 文件 | 退出码 | tests | pass | fail | skipped |
|---|---:|---:|---:|---:|---:|
| `tests/integration/identity/562-account-standard-name.test.mjs` | 0 | 9 | 9 | 0 | 0 |
| `tests/integration/identity/names.test.js` | 1 | 12 | 11 | 1 | 0 |

相邻名称合计：`2` 个文件，`21` 个用例，`20` 通过、`1` 失败、`0` 跳过。

失败事实：

- 用例定义位置：`tests/integration/identity/names.test.js:162`
- 失败断言位置：`tests/integration/identity/names.test.js:169`
- 实际值：`["P_OLD", "Y_OLD"]`
- 期望值：`["Y_OLD"]`
- 日志：`node-07-tests_integration_identity_names.test.js.log`

失败文件复跑：

| 文件 | 退出码 | tests | pass | fail | skipped |
|---|---:|---:|---:|---:|---:|
| `tests/integration/identity/835-import-identity-boundaries.test.mjs` | 1 | 5 | 4 | 1 | 0 |
| `tests/integration/identity/names.test.js` | 1 | 12 | 11 | 1 | 0 |

复跑日志：`node-rerun-01-tests_integration_identity_835-import-identity-boundaries.test.mjs.log`、`node-rerun-02-tests_integration_identity_names.test.js.log`。

## 隔离 E2E

工作目录：`D:\tmp\r275-phase2-five-bugs-green-r2-20261220-081525`

每个 spec 独立执行，使用端口 `15199`、隔离 `dist/web`、独立 `R275_E2E_RUN_ROOT`/`R275_DATA_DIR`、系统 Chrome、`--workers=1`。命令均为：

```text
node_modules\.bin\playwright.cmd test <spec> --workers=1 --reporter=line,json
```

| spec | 退出码 | tests | pass | fail | skipped | flaky |
|---|---:|---:|---:|---:|---:|---:|
| `tests/e2e/artist-panel/1046-live-identity.spec.js` | 0 | 2 | 2 | 0 | 0 | 0 |
| `tests/e2e/artist-panel/3-verified-home-readonly.spec.js` | 0 | 1 | 1 | 0 | 0 | 0 |
| `tests/e2e/artist-panel/510-filtered-selection.spec.js` | 0 | 1 | 1 | 0 | 0 | 0 |
| `tests/e2e/artist-panel/835-identify-search.spec.js` | 0 | 6 | 6 | 0 | 0 | 0 |

E2E 合计：`4` 个 spec，`10` 个用例，`10` 通过、`0` 失败、`0` 跳过、`0` flaky。

- E2E 运行后端口 `15199` 无监听。
- 运行前后目标文件哈希复核：`20` 项检查，`0` 项变化。

## 客观结果

- 隔离构建：退出码 `0`。
- 直接 Node 核心 5 文件：`9` 通过、`1` 失败、`0` 跳过。
- 相邻名称回归：`20` 通过、`1` 失败、`0` 跳过。
- 直接 E2E：`10` 通过、`0` 失败、`0` 跳过。
- 指定 Node 文件中有 `2` 个退出码为 `1`，因此本轮不能登记为全部指定复验绿态。

## 证据索引

- 环境与版本：`environment.json`、`chrome.json`
- Git 与差异：`git-status.txt`、`git-log.txt`、`target-status.txt`、`target-diff-unstaged.diff`、`target-diff-cached.diff`
- 隔离与哈希：`isolation.json`、`target-hashes.json`、`snapshot-hashes.json`、`post-run-hashes.json`、`readonly-check.json`
- 构建：`build.json`、`build.log`
- Node：`node-summary.json`、`node-runs.csv`、`node-*.log`、`node-reruns.json`、`node-rerun-*.log`
- E2E：`e2e-summary.json`、`e2e-runs.csv`、`e2e-*.log`、`playwright-*.json`、`port-after.json`
