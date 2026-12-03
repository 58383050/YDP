# CLOSING-7 独立审核

## 候选与范围

基线为 `3a0687922ee2eb689b105480f9aa7423c600bc21`。施工报告 `ux-report.md` 的 SHA-256 为 `e85de237649059693121abd3d219a9452b52f90eb51f87400fa77d4a7dae7e48`。审核 CLOSING-7 的浏览器改动、测试和直接消费面。原 seq 654（GM-081）手动改变画师勾选范围后回顶，按回归项核查。范围内 15 个改动文件及施工报告的路径、字节数和内容 SHA-256 清单指纹为 `6a71590f125f81f22b5ee58b2bd0aef39c6a5a7391d01e24b369120227443976`。

## 已复验通过

- Vite 独立构建，753 个模块，23.04 s，退出 0。测试使用该产物、临时 SQLite、临时图库和回环地址上的测试服务。
- 系统 Chrome 158.0.8127.89，施工报告列出的五组 31 条用例全过。两边进入侧栏后移出均能收起。空库和已有库的目录导入、作品号反查、seq 654 回顶均通过用例。
- 独立导入探针扫描了真实 PNG `本地文件验证/555 p0 本地文件验证.png`，返回 `scan.updated` 且画师行可见。图库根临时不可用时，服务返回 `frozen=true`、`removedFolders=[]`，页面显示冻结反馈并保留原画师。取该文件作品号输入 `pid555` 后，`POST /api/identify` 返回 `accountUid=9001`，候选区可见。
- 从当前 HEAD 提取构建输入，独立重建改动前的前端，使用同一测试文件复跑得 `3 failed`。失败定位分别为左侧画师栏未出现、右侧通知栏未出现、导入按钮未出现。
- 核对规则原件 `GM_F05.json` GM-081、`GM_F02.json` GM-062／GM-080 和 `GENERAL_LOCKED.json` G-N13-N16，以及 `artifacts/B12/rulings.md:281–295` 的 R-11。画师目录扫描沿用既有库域，手动输入紧凑前缀进入现有作品号识别。
- 按五项要求查了新模块的调用与状态。`ViewportEdge` 的进入事件由左右各一个调用方消费。`LocalLibraryImport` 的扫描和回执都归于图库导入，刷新由现有 props 注入。导入和反查分别复用既有扫描与识别链，无新增继承或模块级可变状态。悬停开合的功能缺口见 F-01。

## 阻断

### F-01 · 边缘触发后移出，侧栏可能持续遮住内容

Chrome 中从内容区进入 1 px 触发区，侧栏一可见即回到内容区。在卡住的样本里，事件记录只有触发区的可信 `mouseenter`，侧栏无 `mouseenter` 或 `mouseleave`。左侧 `src/web/App.vue:25–35` 展开即卸载触发区，收起只由 `src/web/artist-panel/ArtistPanel.vue:7,452–460` 的侧栏离开事件安排。右侧 `src/web/shell/NotificationSidebar.vue:5,19–26,235–250` 同样依赖新节点接到离开事件。仅进入过边缘触发节点的这次悬停没有结束信号，400 ms 的收起计时未启动。施工用例在移开前先将光标移入侧栏内部（`tests/e2e/artist-panel/654-closing-7-ux.spec.js:19–25`），因此该路径全绿。

独立探针实测，1200 × 800 视口，每侧先做五次直接移开，再做一次进入栏内后移开的对照。测试中使用 Chrome 实际鼠标事件，事件记录的 `isTrusted=true`。

| 操作 | 左侧保持展开 | 右侧保持展开 |
| --- | --- | --- |
| 从边缘 y=130 进入后直接回到内容区 x=600 | 3 / 5 | 2 / 5 |
| 从边缘 y=63 下移到 y=65 触发展开，再原地上移 2 px | 2 / 5 | 1 / 5 |
| 触发后先进入栏内，再移出（每轮各 1 次） | 0 / 2 | 0 / 2 |

```js
// 系统 Chrome，独立构建产物，临时库。每次从新加载的页面开始。
await page.setViewportSize({ width: 1200, height: 800 });
await page.goto(env.baseUrl);
await page.mouse.move(x, 63);         // x = 0 或 1199
await page.mouse.move(x, 65);
await drawer.waitFor({ state: 'visible', timeout: 3000 });
await page.mouse.move(x, 63);
await drawer.waitFor({ state: 'hidden', timeout: 1500 });
```

实际失败样本超出 1500 ms 后侧栏仍可见，已经超过既有 400 ms 收起延迟。施工报告宣称的移出收起未覆盖此路径，按 `REVIEW.md` §1.1／§1.5 判阻断。复核时应覆盖「进入触发区即移出」及正常进入栏内再移出两条路径。

## 复跑入口

临时目录为 `D:/tmp/r275-closing7-review-a6fe442f`。Chrome 配置沿用仓库的 `chromium` project 和系统 `chrome` channel，指向绝对 `testDir`，由测试夹具自启服务。

```powershell
$run = 'D:/tmp/r275-closing7-review-a6fe442f'
node node_modules/vite/bin/vite.js build --outDir "$run/web" --emptyOutDir
$env:R275_E2E_WEB_ROOT = "$run/web"
$env:R275_E2E_SCREENSHOTS = "$run/screenshots"
node node_modules/@playwright/test/cli.js test --config "$run/playwright.config.mjs" '654-closing-7-ux.spec.js' 'panel-shell.spec.js' '835-identify-search.spec.js' '654-selection-rebuild-top.spec.js' '654-r13-topbar.spec.js' --workers=2 --reporter=list "--output=$run/e2e-results"
node "$run/edge-probe.mjs"
node "$run/edge-two-pixels.mjs"
node "$run/import-probe.mjs"
```

实测日志为 `e2e.log`、`red.log`、`edge-probe.log`、`edge-two-pixels.log`、`import-probe.log`、`build.log` 和 `node.log`。

## 门禁

| 检查 | 独立输出 |
| --- | --- |
| 需求包独立核查 | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 non-G |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1871` |
| `src/` 和 `tests/`，钩子代码后缀，`Length -gt 20000` | `CODE_COUNT=0`，最大 19,957 B |
| `node tools/export-contract.mjs --out "$run/contract.json" --seqs 654` | `SNAPSHOT modules=461 seq=272/1 missing=0 state=21` |
| `git -c core.whitespace=cr-at-eol diff --check` | 退出 0 |
| `node --test --test-concurrency=1` | 2647 tests / 2646 pass / 0 fail / 1 skipped，477817.9864 ms，退出 0。跳过项为既有 r5 B1 端口占用环境用例。 |

全仓串行复跑覆盖当时工作树内的并行候选。CLOSING-7 候选清单复核为 `CANDIDATE_CHANGED=0`。本轮 1 项阻断，左右两侧均可复现同一根因。

CLOSING7_AUDIT: FAIL
