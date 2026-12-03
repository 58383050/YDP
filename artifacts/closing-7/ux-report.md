# CLOSING-7 · 两侧悬停与本地画师入口

## 义务、实现和证据

| 本轮义务 | 运行落点 | Chrome 证据 |
|---|---|---|
| 左缘悬停打开画师侧栏，移出后收起 | `src/web/App.vue` 的 `<ViewportEdge v-else side="left" @enter="openPanel" />` → `setPanelOpen(true)`；`src/web/artist-panel/ArtistPanel.vue` 的 `scheduleLeave` | `654 左缘画师悬停展开，进入栏内保持，移出后收起` |
| 右缘悬停打开 F13 通知，移出后收起 | `src/web/shell/NotificationSidebar.vue:5` → `expand`，离开侧栏走 `scheduleCollapse` | `654 右缘通知悬停展开，进入栏内保持，移出后收起` |
| 空库与已有库都能导入本地画师目录 | `src/web/artist-panel/LocalLibraryImport.vue:32` 读取配置路径，`:47` 调用 `POST /api/library/rescan`，扫描完成后调用既有 `refresh`。端点由 `src/server/library/routes.js:84` 装配 | `654 空库及已有库可导入配置目录，并从本地作品号反查画师`，打开页面及导入面板均不扫描。确认后先后扫描两次，实际响应 `scan.added` 含对应目录，画师行更新 |
| 空库与已有库都有本地反查入口 | `src/web/artist-panel/PanelHeader.vue:104` 聚焦既有搜索框并显示作品号输入说明。搜索复用 `src/web/misc-search/artist-search.js:118` 的 `POST /api/identify` | 同一用例验证空库下可点、已有库下提交 `pid555`，响应返回账号 `9001` 且页面显示候选 |
| 原 seq 654（GM-081）勾选范围改变后回顶 | `src/web/waterfall/WaterfallPage.vue` 的既有勾选重建链 | `654-selection-rebuild-top.spec.js`，覆盖单点画师名、手动勾选、对账逆序、排队跳页以及失败保留页 |

Seq 654 在权威规则账对应 GM-081「用户手动改变勾选画师范围时，瀑布流重新从顶部显示」。本轮新增交互来自 CLOSING-7 用户派单，分别衔接 B03 的 571/575、B08 的 1057、B12 的 835。归属保持原账，证据在上表登记。

- [选择] 触发区使用顶栏下方的左右最外侧 1 个 CSS 像素，与侧栏覆盖区域齐平，复用各侧栏既有的离栏延迟与手动入口。可采用整高边缘监听，但顶栏内触发会使指针落在侧栏覆盖区域之外。
- [选择] 导入同步界面上显示的已配置图库根，并在提交前提示对磁盘已删除目录记录的同步。路径切换与现有图库扫描是两个操作，本入口执行后者。反查入口沿用现有作品号搜索，用户从本地图片取得 PID、YID 或 DID 后输入。

## Chrome 红态与绿态

测试文件为 `tests/e2e/artist-panel/654-closing-7-ux.spec.js`。使用仓库的 Chrome project、真实路由、临时 SQLite 库和磁盘目录。识别上游指向本机测试站。浏览器用例自行启动临时服务，临时 Playwright 配置关闭仓库级 `webServer`，Chrome 通道继承仓库配置。首次用默认配置运行红态时，共享 webServer 退出挂起，后续以下述独立运行结果为准。

```powershell
$run = 'D:/tmp/r275-closing7'
# 临时配置继承仓库 playwright.config.js，保留 Chrome project；testDir 用绝对路径，webServer 设为 undefined。
$env:R275_E2E_WEB_ROOT = "$run/web" # 改码前的 Vite 产物
$env:R275_E2E_SCREENSHOTS = "$run/red-final-shots"
node node_modules/@playwright/test/cli.js test --config "$run/playwright.config.mjs" '654-closing-7-ux.spec.js' --workers=1 "--output=$run/red-final-results"
# 3 failed：artist-panel 未展开、notification-panel 未展开、导入本地目录按钮缺失。

node node_modules/vite/bin/vite.js build --outDir "$run/web-green" --emptyOutDir
# 753 modules transformed，built in 17.11s，exit 0。
$env:R275_E2E_WEB_ROOT = "$run/web-green"
$env:R275_E2E_SCREENSHOTS = "$run/final-shots"
node node_modules/@playwright/test/cli.js test --config "$run/playwright.config.mjs" '654-closing-7-ux.spec.js' 'panel-shell.spec.js' '835-identify-search.spec.js' '654-selection-rebuild-top.spec.js' '654-r13-topbar.spec.js' --workers=2 "--output=$run/final-results"
# 31 passed (33.8s)，exit 0。
```

截图来自 `prove-it` Chrome 夹具，浏览器 JS 异常与非网络控制台错误均由夹具守卫。截图中顶栏的连接横幅来自现有瀑布流夹具的连接探测面，实际扫描和识别请求均连到测试服务。

- [左侧展开](<D:/tmp/r275-closing7/final-shots/654-closing-7-ux/01-654-左缘画师悬停展开，进入栏内保持，移出后收起-artist-panel.png>)
- [右侧展开](<D:/tmp/r275-closing7/final-shots/654-closing-7-ux/03-654-右缘通知悬停展开，进入栏内保持，移出后收起-notification-panel.png>)
- [空库导入](<D:/tmp/r275-closing7/final-shots/654-closing-7-ux/05-654-空库及已有库可导入配置目录，并从本地作品号反查画师-导入-本地画师甲.png>)
- [已有库导入](<D:/tmp/r275-closing7/final-shots/654-closing-7-ux/06-654-空库及已有库可导入配置目录，并从本地作品号反查画师-导入-本地画师乙.png>)
- [作品号反查结果](<D:/tmp/r275-closing7/final-shots/654-closing-7-ux/07-654-空库及已有库可导入配置目录，并从本地作品号反查画师-本地作品号反查结果.png>)

## 全仓门禁

| 命令 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1` | `2646 tests / 2645 pass / 0 fail / 1 skipped`，`549679.1367 ms`。跳过项是既有 r5 B1 端口占用环境用例 |
| 通知侧栏五个 SFC 注入测试文件单独复跑 | `14 tests / 14 pass / 0 fail`。五处夹具各声明新的 `ViewportEdge` 子组件，原有断言保留 |
| `node --test tests/unit/platform/m7-negatives.test.js` | `8 tests / 8 pass / 0 fail`。820 路径守卫登记显式提交的本地磁盘扫描，Chrome 核实其触发时点 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，536 G，572 non-G |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1871` |
| `Get-ChildItem src,tests -Recurse -File` 按钩子代码后缀及 `Length -gt 20000` 过滤 | `CODE_COUNT=0` |
| `node tools/export-contract.mjs --out D:/tmp/r275-closing7/contract.json --seqs 654` | `SNAPSHOT modules=460 seq=271/1 missing=0 state=21` |
| `git -c core.whitespace=cr-at-eol diff --check` | exit 0。保留测试源文件原有 CRLF |

## 最高要求自检

1. 功能证据见上表，Chrome 对两边独立取证，导入检查真实磁盘输入、API 响应与可见画师行，反查检查真实端点及候选 UI。
2. `ViewportEdge` 只发进入事件，各侧栏拥有自身开合。`LocalLibraryImport` 负责图库同步入口和回执，搜索框保持原有识别职责。组件经事件和 props 装配，可变状态限组件实例，文件体积检查通过，新增代码无继承。
3. 两侧开合、目录扫描、画师识别均复用各自的现有实现链。
4. 新增接口只有实际消费者所用的 `ViewportEdge` 进入事件和导入组件的刷新函数。错误提示对应真实的 HTTP 失败或扫描冻结。
5. 边缘命中几何共用一个组件，目录路径以服务端状态为准，作品号从既有搜索链提交。
