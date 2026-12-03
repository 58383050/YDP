# CLOSING-3 · B05 GM-114 独立审核

## 候选与规则

审核范围为 B05 seq 24、696，以及 seq 38 的无路径复制回归。基线为 `e49140a7b92cecf63575b7b8385f97ebf2d8d40f`。核对 `artifacts/closing-3/gm114-report.md`、三份候选 Diff，以及定位链和共享种子的直接消费方。候选 SHA-256 如下。

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `tests/e2e/fixtures/waterfall-env.js` | 13,092 | `022d19ebc8e14da1b4733cb24f45d69c6d1aedd070c7274e4e15a6af69869dd0` |
| `tests/e2e/waterfall/waterfall.spec.js` | 18,529 | `c0558839018fe12dc1fa877a4a0a890ac979ed6aa58b3f31c6288b5b81a0d245` |
| `tests/e2e/waterfall/paging.spec.js` | 19,389 | `6e23cc7e187cb75f6e0f2b16cc709e7b223154e487c14f3a91b530350bd3f876` |

`02_现行规则原件_已修正/GM_F07.json:1` 第 7 条 GM-114=A 要求卡片提供在 Windows 资源管理器中定位其本地原始文件的操作。`G_CURRENT_EFFECTIVE_CLEAN.json:189` 的 G-CAND-29=A 确认保留该能力，`:273` 的 G-CAND-43=B 禁止单图一键复制真实 Windows 原图路径。`artifacts/acceptance/stage2-audit-r3.md:21` 的 F-03 记录了两个定位浏览器用例此前的失败，以及补齐版本关联后同一路由由 404 转为 200 的探针结果。

## 指定独立验证

Node `v24.21.0`，系统 Chrome `158.0.8127.89`。从仓库根目录执行以下命令。临时 Playwright 配置导入仓库配置并保留 `Desktop Chrome` 和 `channel: 'chrome'`，将 `testDir` 指向本仓 `tests/e2e` 的绝对路径，设置 `webServer: undefined`。两个 spec 自行启动回环服务并使用临时 SQLite 数据库。

```powershell
$qa = 'D:/tmp/r275-gm114-audit-e5b9cccfeacc4d05bd43ce8e0195798b'
$env:R275_E2E_WEB_ROOT = Join-Path $qa 'web'
$env:R275_E2E_SCREENSHOTS = Join-Path $qa 'screenshots'
node node_modules/vite/bin/vite.js build --outDir "$env:R275_E2E_WEB_ROOT"
node node_modules/@playwright/test/cli.js test --config "$qa/playwright.config.mjs" --workers=1 --retries=0 --reporter=list --output "$qa/results" tests/e2e/waterfall/waterfall.spec.js tests/e2e/waterfall/paging.spec.js
```

| 验证 | 独立结果 |
| --- | --- |
| Vite 构建 | `748 modules transformed`，`BUILD_EXIT=0`。输出含 Sass 弃用和打包体积提示。 |
| 系统 Chrome 两份指定 spec | 分页 9 项、瀑布流 21 项，`30 passed (30.3s)`，`CHROME_EXIT=0`。 |
| `node --test tests/integration/waterfall/routes.test.js` | `tests 2 / pass 2 / fail 0`，含「696 资源管理器定位」，退出 0。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1867`，退出 0。 |
| `Get-ChildItem -LiteralPath src,tests -Recurse -File`，筛项目钩子约束的 12 种代码后缀且 `Length -gt 20000` | `CODE_COUNT=0`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，退出 0。 |
| `git -c core.whitespace=cr-at-eol diff --check --` 后跟三份候选文件 | 无输出，退出 0。 |

主复跑落盘 30 张截图，目录为 `$qa/screenshots`。多页、单卡和无路径复制分别见 `paging/04-24-多页卡片定位：p1-卡定位到-p1-自己的文件（不取同作品-p0）.png`、`waterfall/18-24-卡片定位动作直达既有-reveal-端点（随-696-证据，spawn-注入桩）.png`、`waterfall/15-38-无路径复制.png`。用例通过既有 `proof.js:32` 控制台守卫。定位命令和参数在进程注入边界断言，实际 Explorer 窗口未纳入本轮自动化验证。

## 逐项证据

| 规则或回归 | 审核证据 |
| --- | --- |
| Seq 24、696 单卡 | `waterfall-env.js:176,252` 将已取得在盘的 PNG 和本地文件记录绑定到单页版本。`waterfall.spec.js:202` 从真实卡片点击进入定位，监听该本机服务的 `POST /api/waterfall/reveal`，断言 HTTP 200、`ok === true` 以及唯一一次 `explorer /select,` 调用的完整参数。 |
| Seq 24、696 多页 | `paging.spec.js:129` 按 `p0`、`p1` 分别播种各自的版本及 PNG。先点击 p1，断言 HTTP 200、`ok === true` 和唯一一次 Explorer 调用选中 p1 文件，再点击 p0 并核对第二次调用选中 p0。两页路径均不同。 |
| Seq 696 路由 | `tests/integration/waterfall/routes.test.js:35` 验证缺少本地文件返回 404、有版本关联返回 200 并生成准确的 Explorer 参数、非法请求返回 400。 |
| Seq 38 回归 | `waterfall.spec.js:187` 在已渲染的真实瀑布流页面扫描文本和交互面，路径复制入口命中数为 0。 |

运行链为 `CardActions.vue:14` → `WaterfallCard.vue:33` → `WaterfallMasonry.vue:24` → `WaterfallPage.vue:355` → `reveal-api.js:3` → `src/server/waterfall/routes.js:76` → `view.js:67` → `repository.js:148` → `reveal.js:19`。夹具装配实际瀑布流路由与定位函数，注入 `spawn` 记录调用。

## 结构核对

1. 夹具的版本查询调用 `createVersions(db).versionRows(workId)` 的公开投影，使用 `id`、`pageKey` 两项公开字段，文件记录经 `libraryRepo.upsertFile` 播种。`versionIdOf` 两个调用点分别关联单页和多页文件。
2. 新逻辑归属夹具播种、用例环境隔离或测试断言。三份候选均未新增继承或模块级状态。瀑布流 spec 现有 `env`、`ids` 的赋值和销毁改为每例执行，隔离偏好与锚点。视觉用例复用标准种子，事件清单的 `redownload` 可追至 `WaterfallCard.vue:35`、`WaterfallMasonry.vue:28`、`WaterfallPage.vue:34`。
3. 文件选择继续由既有真实路由和本地原图选择路径处理。单页种子在同一轮播种中生成关联，删除原视觉用例的重复播种。页键确保用例内的文件名和版本 ID 来自同一页，使用已断言的具体文件名作结果对照。

## 共享夹具回归

`node --test --test-concurrency=1 tests/integration/b12/888-preview-detail-rotates.test.mjs tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs` 独立复跑 2 通过、0 失败，退出 0。

按 `seedWaterfall` 与 `_preference-fixture`、`_extension-fixture` 的调用关系选取另外 36 份浏览器 spec，使用同一构建和系统 Chrome 单 worker、零重试复跑，结果 `139 passed / 7 failed`，退出 1。记录位于 `$qa/consumer-results`。扩展复跑触发 B10 用例硬编码的截图路径，9 份已有截图按 Git 原始字节恢复，1 份新增截图已清除。随后核对 `git status --short --untracked-files=all -- artifacts/B10` 无输出。

### F-01 · 共享测试种子变更导致直接消费方回归

`tests/e2e/fixtures/waterfall-env.js:252` 给标准种子的两张已取得作品写入 `versionId`，影响所有 `seedWaterfall` 调用方。`tests/e2e/settings/_preference-fixture.js:42,71` 用这个标准种子打开图库，需要 12 张作品以测试导入前后状态。`tests/e2e/settings/84-preference-refresh.spec.js:29,36` 在打开前保存 `lenient`，`src/server/waterfall/filter.js:37` 在该模式仅保留未取得的作品。两张种子卡的下载状态生效后，起始预期 12 张，实际 10 张，seq 84 在执行导入和验证刷新前失败。该回归归入 `REVIEW.md` §1.1 的运行证据缺失和 §1.2 的既有消费方契约回归。

沿用主复跑配置和环境变量，将 spec 参数替换为 `tests/e2e/settings/84-preference-refresh.spec.js --grep '84 应用后主题'`，指定独立的 `--output`。候选在扩展复跑和定向复跑都报 `Expected: 12 / Received: 10`，断点为 `_preference-fixture.js:71`，定向输出位于 `$qa/comparison-results`。在 `$qa/baseline` 临时副本中只把 `tests/e2e/fixtures/waterfall-env.js` 替换为 `git show e49140a7b92cecf63575b7b8385f97ebf2d8d40f:tests/e2e/fixtures/waterfall-env.js` 的内容，沿用同一前端构建、系统 Chrome 和运行参数，通过 `$qa/baseline.config.mjs` 指向副本测试目录。基线 `84-preference-refresh.spec.js` 10 项全部通过，完整对照日志另含主题与顶栏用例。整改取证须保留 seq 84 的导入及刷新断言，并绿验这两个 GM-114 定位用例。

同目录配对实验在 `$qa/baseline` 依次装入原夹具和候选夹具，其他源文件、测试文件和构建产物保持一致。用 `$qa/baseline.config.mjs` 运行 `tests/e2e/settings/84-preference-refresh.spec.js tests/e2e/waterfall/restart-strict.spec.js --grep '84 应用后主题|648/653 真实重启'`，seq 84 在原夹具通过、在候选再次报 `Expected: 12 / Received: 10`，结果目录分别为 `$qa/baseline-paired-results` 与 `$qa/candidate-paired-results`。

### 基线也可复现的失败

| 用例 | 候选与原夹具均复现的断点和输出 |
| --- | --- |
| `shell/theme.spec.js:79`，seq 521 | `locator('header')` 命中两个元素，报 strict mode violation。 |
| `shell/topbar.spec.js:49`，seq 456 | 相邻差 `Expected: 1 / Received: 0`。 |
| `shell/topbar.spec.js:190`，seq 107/992 | `locator('header')` 命中两个元素，报 strict mode violation。 |
| `waterfall/admission.spec.js:24`，seq 683 | 预期相似轮请求为 `[]`，两版均观察到 `/api/waterfall/similarity/rounds`。 |
| `waterfall/preview.spec.js:92`，seq 691 | Blob 计数预期 `created=1, revoked=1`，两版均为 `created=8, revoked=1`。 |
| `waterfall/restart-strict.spec.js:80`，seq 648/653 | 配对实验的真实重启共用独立构建。首屏 `strict` 请求参数在两版均为 `null`，预期为 `strict`。 |

原夹具对照的输出位于 `$qa/baseline-results`、`$qa/baseline-waterfall-results`，使用主复跑相同的 Chrome 参数。以上断点在替换为原夹具后保持，归为基线观察。

## 结论

Seq 24、696 的单卡与逐页实际定位证据均已补齐，seq 38 回归通过。候选共享种子引入 F-01，导致既有 seq 84 设置导入与刷新用例提前失败，本轮独立审核失败。

本轮 Node 独立取证共 4 项。全仓 Node 结果引用执行席报告的已有记录为背景。浏览器取证到 Explorer 参数注入边界。

GM114_AUDIT: FAIL
