# CLOSING-3 · B04 seq 253 / G-CAND-266 整体验收截图复检

**判定：保留 `OPEN_DEFERRED`，终局行继续「未实现」。** 当前应用已经纠正独立标题区、页签位置与顺序、端口详情入口等登记差异。完整转正仍缺本规则指定的原项目源码逐项对照，以及实有任务、成果、错误和恢复的逐项核验。此次还复现了成果提示滚动滑块与右侧通知浮层之间的指针冲突。

## 1. 对象与取证口径

- 候选 HEAD `e49140a7b92cecf63575b7b8385f97ebf2d8d40f`。开始时 `src/` 无工作树差异。瀑布流夹具、分页用例、瀑布流用例已有在途改动，测试运行读取实际工作副本。未提交，仓库内本次唯一交付为本报告。
- 判据为原件 `G_CURRENT_EFFECTIVE_CLEAN.json:1613–1616`、`artifacts/B04/evidence/open-deferred.md:27–45`、`artifacts/acceptance/stage2-audit-r2.md:21–23`。冻结脚本 SHA256 为 `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc`，与 `sources/SOURCE_RECORD.json` 一致。视觉对照取 `prepareStyle`（63）、`ydStyle`（64）、`customStyle`（66）及 Vuetify 主题值（1354–1366）。63 行的站外挂载按钮无 S04 同类区域，故 S04 按现行 Locked 及同类控件样式核对。
- 系统 Chrome `158.0.8127.89`，1440 × 900，DPR 1，实际顶栏入口切换主题。前端使用本次 Vite 构建。S04 四内页、端口详情、设置、下载、F13 面板使用完整应用服务 `src/server/main.js`、回环 HTTP 和新建临时 SQLite。S04 实拍未拦截或替换 API。瀑布流及画师侧栏实拍使用现有夹具的临时库、真实 API 和测试种子，补证布局与交互。KPI 有值、最近一轮、端口恢复等受控状态由现有 E2E 验证。全程未使用生产库、账号或凭据。
- 工程只登记一份授权既有业务脚本。包校验 `PASS_PACKAGE_CHECKS_ONLY`，`files=102, G=536, nonG=572, old_implementation_payloads=0, source_archive_compared=false`。原 947 份非 V5 源码字节与逐文件哈希未在授权输入内交接。本次据授权原件对照样式，完整原项目源码对照缺证。

## 2. 实拍差异

截图在 `D:/tmp/r275-s04-recheck/live-shots/`，每对对应同一视口下实际亮／暗主题。尺寸、计算色、节点和请求记录见 [capture.json](D:/tmp/r275-s04-recheck/capture.json)、[panels.json](D:/tmp/r275-s04-recheck/panels.json)、[extra.json](D:/tmp/r275-s04-recheck/extra.json)。

| 区域／原件 | 实拍与差异结论 | 亮／暗截图 |
|---|---|---|
| S04 上部独立标题区，G264 | 两主题的 S04 均无独立大标题、副说明或演示徽标，实拍直接从顶栏进入内页签。可见文本检测 `dashboardTitleBlock=false`，四页 `h1=[]`。 | [亮](D:/tmp/r275-s04-recheck/live-shots/s04-ports-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/s04-ports-dark.png) |
| S04 页签，G267、G283–285 | 页签在内容区顶部（x=8、y=56、间隔 8px），从左到右为端口监控、抓取任务、抓取成果、运行状态。首次从全局入口打开即端口监控，切页各自呈现内容。两主题均具备相同结构。 | [亮](D:/tmp/r275-s04-recheck/live-shots/s04-tasks-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/s04-tasks-dark.png) |
| 全局顶栏，G267、G479，冻结 66 行 | 左页码，右七入口实际为画师／下载／S04／主题／全屏／设置／退出，下载与 S04 相邻且分别点击成功。下载打开面板并保持 `/`，S04 点击进入仪表盘。实测明暗栏高 48px，底色分别 `#fff`、`#252525`。冻结 66 行对亮色 `.v-app-bar` 有后置 `#f6f8fc` 和 64px 的 `!important` 声明，当前 48px 白底与这条声明有字面差异。七入口规则和冻结声明对照分别留证。 | [亮](D:/tmp/r275-s04-recheck/live-shots/s04-runtime-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/s04-runtime-dark.png) |
| 主题、边框、圆角，冻结 63、66、1354–1366 行 | S04 CSS 变量实测亮 `#dadada / #e9eef6 / #1a73e8`，暗 `#363636 / #252525 / #BA68C8`（边／面／主色），间距 8px、圆角 6px。主色与冻结主题匹配，边框色在冻结 66 行有来源。S04 端口卡 6px 与瀑布流卡 4px 各自可见，6px 也出现于冻结 63 行挂载按钮。暗主题应用底层实际为 `#121212`，与 `tokens.colors.dark.background=#212121` 有差异。 | [亮](D:/tmp/r275-s04-recheck/live-shots/s04-ports-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/s04-ports-dark.png) |
| 端口字段与详情，G262、G267 | 实际 7911–7918，双列四排，其他来源在八口后显示真实空态。卡首层可见网络状态、近五分钟请求及 HTTP 错误与恢复。未采集标为未知，标题栏点击展开详情，出现本次运行分类计数、状态筛选和暂无记录。真实临时库缺失败及恢复事件，分类、429 恢复、频率恢复由 `port-card-states.spec.js` 的受控载荷覆盖。 | [列表底部亮](D:/tmp/r275-s04-recheck/live-shots/s04-ports-bottom-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/s04-ports-bottom-dark.png)，[详情亮](D:/tmp/r275-s04-recheck/live-shots/s04-port-detail-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/s04-port-detail-dark.png) |
| 抓取任务、抓取成果、运行状态，G262、G279 | 任务保留搜索、状态筛选、双栏，真实空态提示选择任务查看详情并明确排除原图下载结果。成果三 KPI 一圈外框，下方有批次、范围、口径及来源，随后是筛选和无参与画师。运行状态分开显示请求计数、调度、封面缓存和 Pixiv P AJAX 缓存。Chrome 捕获四条 S04 GET（`ports/tasks/results/runtime`）各两次 HTTP 200，页面异常 0。该次真实空库取证覆盖当前可见字段及空态，真实非空历史、成果计数和恢复链仍待完整对照。 | [任务亮](D:/tmp/r275-s04-recheck/live-shots/s04-tasks-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/s04-tasks-dark.png)，[成果亮](D:/tmp/r275-s04-recheck/live-shots/s04-results-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/s04-results-dark.png)，[运行亮](D:/tmp/r275-s04-recheck/live-shots/s04-runtime-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/s04-runtime-dark.png) |
| 画师侧栏，G126/127，冻结 66 行 | 左侧覆盖宽 500px，x=0、y=48，明暗面色 `#e9eef6 / #252525`，实拍有 P1、P2、Y。现有用例实测固定覆盖及展开前后应用与顶栏等宽。侧栏宽度判据取 G126，原件 66 行供抽屉同类构件对照。 | [亮](D:/tmp/r275-s04-recheck/live-shots/artist-panel-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/artist-panel-dark.png) |
| 瀑布流，冻结 64、66 行 | 三列，间隔约 8px，圆角 4px，卡底 `#dcdcdc`。前三张约为 469 × 352、469 × 704、469 × 261，宽度近同、高度随原比例。鼠标悬停出现卡动作，右键出现「打开原站页面」。固定色块和重连横幅来自测试夹具环境，几何和交互以实际页面测得。 | [亮](D:/tmp/r275-s04-recheck/live-shots/waterfall-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/waterfall-dark.png)，[悬停亮](D:/tmp/r275-s04-recheck/live-shots/waterfall-hover-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/waterfall-hover-dark.png)，[右键亮](D:/tmp/r275-s04-recheck/live-shots/waterfall-context-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/waterfall-context-dark.png) |
| 设置、下载、右侧通知浮层 | 设置在右侧 400px，面色 `#fff / #363636`，两主题有独立日志入口；图中底部瀑布流筛选按钮与设置表单重叠。下载呈单独对话框，显示本次运行和完成空态。F13 右侧 500px，x=940、y=48，面色 `#e9eef6 / #121212`，覆盖 S04 右列。E2E 另实测成果提示区域的滑块被展开 F13 拦截，见 §3。 | [设置亮](D:/tmp/r275-s04-recheck/live-shots/settings-panel-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/settings-panel-dark.png)，[下载亮](D:/tmp/r275-s04-recheck/live-shots/download-panel-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/download-panel-dark.png)，[通知亮](D:/tmp/r275-s04-recheck/live-shots/notification-panel-light.png) / [暗](D:/tmp/r275-s04-recheck/live-shots/notification-panel-dark.png) |

## 3. 命令与实际输出

| 命令 | 输出 |
|---|---|
| `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-s04-recheck/web` | exit 0，`748 modules transformed`，`built in 22.42s`。产物 `index-B27gwNML.css` 和 `index-DnULl2Z9.js`；有 Sass 弃用与产物体积告警。[构建日志](D:/tmp/r275-s04-recheck/build.log) |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`。见 §1。 |
| `node D:/tmp/r275-s04-recheck/capture.mjs`，`node D:/tmp/r275-s04-recheck/panels-r3.mjs`，`node D:/tmp/r275-s04-recheck/extra.mjs` | 系统 Chrome，合计 26 张 PNG。后两次分别输出 6 张面板和 4 张下载／端口页底截图。F13 用真实鼠标移入打开。 |

### Playwright

从仓库根目录运行下列命令。临时配置沿用系统 Chrome，`webServer.cwd` 指向隔离副本 `D:/tmp/r275-s04-recheck/app`。先复制完整 `src/server` 与 `src/shared`，把副本 `dist/web` 接到本轮构建；首跑缺 `src/shared/identify-id.js` 因而未起服，补齐临时副本后重跑。首跑日志保存在 `e2e.err`。环境变量只定向构建与截图路径。

```powershell
$env:R275_E2E_WEB_ROOT='D:/tmp/r275-s04-recheck/web'
$env:R275_E2E_SCREENSHOTS='D:/tmp/r275-s04-recheck/spec-shots'
node node_modules/@playwright/test/cli.js test --config=D:/tmp/r275-s04-recheck/playwright.config.mjs --output=D:/tmp/r275-s04-recheck/test-results --workers=1 --reporter=list dashboard/ shell/theme.spec.js shell/topbar.spec.js artist-panel/panel-shell.spec.js waterfall/waterfall.spec.js
```

主轮最终输出 `6 failed`、`188 passed (8.2m)`，合计 194 项。KPI 11/11、最近一轮 1/1、端口监控 9/9、端口状态 9/9、画师面板 10/10、瀑布流 `waterfall.spec.js` 21/21。此次实际 S04 文件位于 `tests/e2e/dashboard/`。完整输出见 [e2e-r2.out](D:/tmp/r275-s04-recheck/e2e-r2.out)，失败详情在 `D:/tmp/r275-s04-recheck/test-results/*/error-context.md`。

| 失败 | 观测与分诊 |
|---|---|
| `dashboard-shell.spec.js` 252/254/258、`logs-modal.spec.js` 828/1104、`theme.spec.js` 521、`topbar.spec.js` 107/992 | 通用 `locator('header')` 同时匹配产品顶栏与隐藏的扩展设置头部，Playwright 严格模式提前失败。真实顶栏与 S04 标题区用各自根节点另测，隐藏扩展头 `extensionHeaderVisible=false`。 |
| `topbar.spec.js` 456 | 首次 `evaluateAll` 得到下载与 S04 索引差 0，断言处没有等待按钮就位。实拍补测先等右区七按钮就绪，然后分别点击下载和 S04，两入口相邻、分别开到面板和仪表盘。现有用例仍保留实际失败结论。 |
| `results-toast-region.spec.js` 398/399/406/416/417/418/419/429 | 悬停 `new-artist-toast-thumb` 30 秒超时，事件被 F13 的 `notification-scroll` 或关闭按钮拦截。失败截图右侧浮层覆盖成果区，属于浏览器实测命中冲突。[截图](<D:/tmp/r275-s04-recheck/spec-shots/results-toast-region/01-398-399-406-416-417-418-419-429-限高最多完整-3-条、溢出常显细滑块、轨道恒预留-14px.png>) |

受控状态另存有 [非空任务用例截图](<D:/tmp/r275-s04-recheck/spec-shots/task-last-round/01-313-315-316-317-321-322-325-432-最近一轮与整轮汇总：三来源卡、通栏单开、三KPI未知不填0.png>) 及 [窄屏成果 KPI 截图](<D:/tmp/r275-s04-recheck/spec-shots/results-kpi/03-436-449-窄屏三卡按固定顺序纵向三行，超长整数缩字号仍完整显示.png>)。420px 的 KPI 竖排与长数字断言通过，截图顶部另外可见页码区域与快捷入口文字重叠，作为窄屏观察项。

### 定向重跑

`playwright-recheck.config.mjs` 复用同一测试服务，仅去除 Playwright 托管启动与收尾。以 `dashboard-shell.spec.js results-kpi.spec.js task-last-round.spec.js logs-modal.spec.js results-toast-region.spec.js shell/theme.spec.js shell/topbar.spec.js` 运行，输出 `35 passed / 8 failed`。六个主轮失败均重现，另两项 CSS 断言读取采图脚本保存在临时服务中的暗色偏好，按亮色预期失败。随后通过顶栏恢复亮色，刷新验证已保存，并用 `-g '251 S04|452/453/454/455'` 重跑这两项，输出 `2 passed (3.1s)`，exit 0。通过正常退出入口关闭临时应用，服务返回 `200 {"ok":true}`，主轮随后输出汇总。 [定向日志](D:/tmp/r275-s04-recheck/e2e-focus.out) · [亮色复跑](D:/tmp/r275-s04-recheck/e2e-light.log)
## 4. 终局行处置

本报告为 seq 253 提供 S04 真实应用上部与四内页的亮暗对照、字段与空态、侧栏和瀑布流联动，以及可重跑的命令证据。保持 `OPEN_DEFERRED`。后续完整复检需按 G266 与延期登记，逐项补齐授权源码、全量 Locked 对照和真实非空状态证据，并复核成果提示与 F13 的叠层冲突。报告采用冻结脚本作为样式参照，通过当前计算样式与实拍记录差异。S04 缺冻结版同页面，未作整页像素对照。矩阵与延期登记原件由各自流程维护。