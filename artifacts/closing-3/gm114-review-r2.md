# CLOSING-3 · B05 GM-114 独立审核 r2

## 候选与范围

以上一轮 `artifacts/closing-3/gm114-review.md` 的 F-01 为复核基线，核对 `artifacts/closing-3/gm114-rem-r1.md` 所列整改、三份候选差异和直接调用方。Git HEAD 为 `e49140a7b92cecf63575b7b8385f97ebf2d8d40f`。以下工作树文件的 SHA-256 与整改报告一致，复跑前后相同。

| 候选文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `tests/e2e/fixtures/waterfall-env.js` | 13,265 | `1fd93dc5eeab6d8902339d2fa5e46a355db74e4c2413b71aa826c44594e9613b` |
| `tests/e2e/waterfall/waterfall.spec.js` | 18,556 | `b6f80865b8302ad301f35fc4102ea98242fbc31298e6afe6527f1da742b44d91` |
| `tests/e2e/waterfall/paging.spec.js` | 19,414 | `47ec941f2faa9e155aab67c9386b3fc82ddd6b7ad2c0235daf1a0ce2e7859565` |

## F-01 复核

**F-01 已闭合。** 上一轮标准种子给两份本地文件关联作品版本，导致 seq 84 的 `lenient` 初始视图仅显示 10 张。现在 `tests/e2e/fixtures/waterfall-env.js:231,251–262` 的标准种子默认保留两条无版本关联的本地文件记录，仅在调用方显式启用 `linkLocalVersions` 时关联已有作品版本。`tests/e2e/settings/_preference-fixture.js:42,69–73` 保持默认调用及 12 张起始断言。`84-preference-refresh.spec.js:26–73` 完成偏好包导入，验证主题、键位、列数、来源优先级和图库刷新，最终断言仍是同一文档。该用例实测通过，同文件其余 9 项也通过。

四处启用版本关联的调用均有下载态断言。单卡定位、下载态视觉断言和筛选恢复分别见 `tests/e2e/waterfall/waterfall.spec.js:202,220,295`。分页乱序刷新在 `tests/e2e/waterfall/paging.spec.js:254–299` 验证迟到响应到达后仍可加载第 2 页，宽松视图共 43 张，两张已取得的作品均缺席。以上用例实测通过。

## 义务与结构核对

| 义务 | 本轮独立证据 |
| --- | --- |
| seq 24（G-CAND-29=A）与 seq 696（GM-114=A） | 现行规则原件 `G_CURRENT_EFFECTIVE_CLEAN.json:189`、`GM_F07.json:1` 第 7 条要求从图片卡片定位已下载本地原图。`tests/e2e/waterfall/waterfall.spec.js:202–218` 点击卡片后断言真实定位请求 HTTP 200、`ok: true`、一次 `explorer /select,` 调用及准确文件名。`tests/e2e/waterfall/paging.spec.js:129–177` 分别点击 p1、p0，核对提取出的两个文件名各归本页，并对 p1 核对 HTTP 200 及响应成功。两项 Chrome 用例通过。 |
| seq 696 路由 | `tests/integration/waterfall/routes.test.js:35–58` 实测缺文件返回 404、已有本地版本返回 200 且调用参数正确、非法请求返回 400。 |
| seq 38（G-CAND-43=B）回归 | 现行规则原件 `G_CURRENT_EFFECTIVE_CLEAN.json:273`。`tests/e2e/waterfall/waterfall.spec.js:187–191` 在真实页面核对路径复制入口缺席，用例通过。 |

版本查询沿用 `createVersions().versionRows()` 的公开投影（`src/server/platform/works/versions.js:61,127`），单页及多页的调用均通过 `versionIdOf` 按页键取得版本。夹具经既有库文件写入接口保存记录，共用一次标准种子写入流程，起始 PID 同时供作品与文件名使用。新增选项由四处测试消费，作用域是单次种子调用。候选差异的职责分别为夹具装配、单卡验证与分页验证，未引入继承、模块级可变状态或第二条产品定位链。真实定位仍经卡片事件、`POST /api/waterfall/reveal` 与版本对应的原图选择进入 `src/server/waterfall/reveal.js:19–23`。

## 独立运行

Node `v24.21.0`，Vite `5.4.21`，系统 Chrome `158.0.8127.89`。从仓库根目录运行下列命令。临时 Playwright 配置继承仓库的 `Desktop Chrome` 和 `channel: 'chrome'`，将 `testDir` 设为仓库测试目录的绝对路径，并禁用全局 `webServer`。三个 spec 自启回环服务并使用临时 SQLite。前端构建直接载入仓库的 Vite 配置，产物、用例临时目录和截图均在 `$qa` 下。

```powershell
$qa = 'D:/tmp/r275-gm114-audit-r2-20c4d93871ab438fbcc426741ce47ae8'
$env:TEMP = Join-Path $qa 'temp'
$env:TMP = $env:TEMP
$env:R275_E2E_WEB_ROOT = Join-Path $qa 'web'
$env:R275_E2E_SCREENSHOTS = Join-Path $qa 'screenshots'
@'
import { build } from 'vite';
import config from './vite.config.js';
await build({
  ...config,
  configFile: false,
  build: { ...config.build, outDir: process.env.R275_E2E_WEB_ROOT },
});
'@ | node --input-type=module -
node node_modules/@playwright/test/cli.js test --config "$qa/playwright.config.mjs" --workers=1 --retries=0 --reporter=list --output "$qa/results" tests/e2e/waterfall/waterfall.spec.js tests/e2e/waterfall/paging.spec.js tests/e2e/settings/84-preference-refresh.spec.js
```

| 验证 | 实际输出 |
| --- | --- |
| 前端构建 | `748 modules transformed`，`built in 27.39s`，退出 0。构建输出含 Sass 弃用及打包体积提示。 |
| 三份指定 spec，系统 Chrome | `40 passed (54.4s)`，退出 0。瀑布流 21、分页 9、偏好刷新 10。结果文件 `failedTests: []`。 |
| `node --test --test-concurrency=1 tests/integration/waterfall/routes.test.js` | `tests 2 / pass 2 / fail 0`，退出 0。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1867`，退出 0。 |
| `Get-ChildItem -LiteralPath src,tests -Recurse -File`，筛钩子列出的 12 种代码后缀且 `Length -gt 20000` | `CODE_COUNT=0`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，退出 0。 |
| 对三份候选执行 `git -c core.whitespace=cr-at-eol diff --check` | 无输出，退出 0。 |

构建与 Chrome 日志分别位于 `$qa/build.log`、`$qa/chrome.log`。截图共 30 张，位于 `$qa/screenshots/waterfall`（21 张）和 `$qa/screenshots/paging`（9 张）。单卡与逐页定位以注入点捕获的 Explorer 命令及参数为实测边界，未启动资源管理器窗口。

## 结论

F-01 闭合，指定回归及门禁均通过，审核范围内新增阻断 0 项。

GM114_AUDIT_R2: PASS
