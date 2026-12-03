# CLOSING-3 · B05 GM-114 整改 r1

## F-01

`tests/e2e/fixtures/waterfall-env.js:231` 恢复共享种子的默认版本契约。标准种子仍写入原有两条本地文件记录，只有显式传入 `linkLocalVersions: true` 才关联已有作品版本。

`tests/e2e/waterfall/waterfall.spec.js:203,222,296` 分别为单卡定位、下载态视觉基线和筛选恢复显式启用关联。`tests/e2e/waterfall/paging.spec.js:257` 为乱序刷新用例启用关联，保留第 2 页累计 43 张及两张已取得作品缺席的断言。多页定位用例在 `paging.spec.js:129,151` 按 `p0`、`p1` 分别关联文件与版本。

改动前在系统 Chrome 上定向运行 seq 84，`_preference-fixture.js:71` 实测 `Expected: 12 / Received: 10`，`1 failed`，退出码 1。恢复默认值后的首轮三文件复跑中，seq 84 的 10 项已通过，分页乱序刷新出现 `items: 43 → 45`，`39 passed / 1 failed`。该分页用例随后显式启用关联。

## 运行证据

使用 Node `v24.21.0`、系统 Chrome `158.0.8127.89`，从仓库根目录执行以下命令。临时配置导入仓库配置，沿用 `Desktop Chrome` 与 `channel: 'chrome'`，将 `testDir` 指向本仓 `tests/e2e` 的绝对路径，并设 `webServer: undefined`。三个 spec 自启回环服务并使用临时 SQLite。

```powershell
$qa = 'D:/tmp/r275-gm114-rem-2489fa7f'
$env:R275_E2E_WEB_ROOT = Join-Path $qa 'web'
$env:R275_E2E_SCREENSHOTS = Join-Path $qa 'final-screenshots'
node node_modules/vite/bin/vite.js build --outDir "$env:R275_E2E_WEB_ROOT"
node node_modules/@playwright/test/cli.js test --config "$qa/playwright.config.mjs" --workers=1 --retries=0 --reporter=list --output "$qa/final-results" tests/e2e/waterfall/waterfall.spec.js tests/e2e/waterfall/paging.spec.js tests/e2e/settings/84-preference-refresh.spec.js
```

| 验证 | 实际输出 |
| --- | --- |
| Vite 独立构建 | `748 modules transformed`，`BUILD_EXIT=0`。构建输出包含 Sass 弃用提示与 bundle 体积提示。 |
| 系统 Chrome，单 worker，零重试 | `40 passed (53.1s)`，`CHROME_EXIT=0`。瀑布流 21 项、分页 9 项、偏好刷新 10 项。 |
| `node --test --test-concurrency=1 tests/integration/waterfall/routes.test.js` | `tests 2 / pass 2 / fail 0`，退出码 0，含 seq 696 资源管理器定位 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出码 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出码 0 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，退出码 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1867`，退出码 0 |
| `Get-ChildItem -LiteralPath src,tests -Recurse -File`，按提交钩子覆盖的 12 种代码扩展名筛选 `Length -gt 20000` | `CODE_COUNT=0` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，退出码 0 |
| `git -c core.whitespace=cr-at-eol diff --check`，范围为三份候选测试文件 | 无输出，退出码 0 |

seq 24 和 696 的单卡、多页定位均通过真实 reveal 路由，断言 HTTP 200、响应成功与 Explorer 参数。多页用例依次验证 p1、p0 各自的文件。seq 38 无路径复制回归通过。seq 84 原有 12 张起始断言及导入后的原地刷新断言均通过。

日志保存在 `$qa/build.log`、`$qa/red.log`、`$qa/chrome.log`、`$qa/final-chrome.log`。最终截图保存在 `$qa/final-screenshots`，瀑布流 21 张、分页 9 张。

## 候选文件

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `tests/e2e/fixtures/waterfall-env.js` | 13,265 | `1fd93dc5eeab6d8902339d2fa5e46a355db74e4c2413b71aa826c44594e9613b` |
| `tests/e2e/waterfall/waterfall.spec.js` | 18,556 | `b6f80865b8302ad301f35fc4102ea98242fbc31298e6afe6527f1da742b44d91` |
| `tests/e2e/waterfall/paging.spec.js` | 19,414 | `47ec941f2faa9e155aab67c9386b3fc82ddd6b7ad2c0235daf1a0ce2e7859565` |

## 第 2—5 项自检

2. 版本关联属于测试数据装配。夹具沿用版本公开查询和文件公开写入接口，定位用例经真实 HTTP 验证，新增配置随调用传入。
3. 标准种子经同一套本地文件写入逻辑提供两种版本关联方式。定位用例共用既有产品链路。
4. `linkLocalVersions` 有四处现行调用。只为实际已生成的作品查版本，允许 `count` 小于两张时继续保留标准文件记录。
5. 标准种子的起始 PID 在夹具内定义一次，文件名和作品标识均由它推导。各用例在调用处表达对下载态的依赖。

定位的实测边界是调用 Explorer 的命令与参数，实际 Explorer 窗口未纳入自动化验收。
