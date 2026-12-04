# CLOSING-10 实机缺陷修复报告

## 六项验收

| 项 | 根因与落点 | 可运行证据 |
|---|---|---|
| 1 | 名称事件只增选目标。现由 `ArtistPanel.vue` 发出独占写入，服务端 `identity/binding.js` 在同一事务内更新全库勾选集合，刷新沿用原入口。复选框继续多选。 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js` 首例。旧构建中旧画师仍勾选，候选中只剩目标，瀑布流回顶后可用复选框追加。 |
| 2 | 启动器复用缺少 `ViewportEdge` 的旧前端产物。现有 `shell/ViewportEdge.vue` 在新构建中以真实视口左右边缘工作。 | `tests/e2e/artist-panel/654-closing-7-ux.spec.js` 两侧共 6 条。旧产物的左右两条展开探针均失败。 |
| 3 | 自制滑块的 pointerdown 未阻止浏览器选字。用 `FastScroll.vue` 的事件入口阻止默认选择，保留滑块及轨道定位。 | `tests/e2e/artist-panel/fast-scroll.spec.js` 真鼠标把滑块拖进画师列表时，旧版 `Selection.isCollapsed=false`，候选为 `true`，同时列表实际滚动。 |
| 4 | 原启动产物缺少 `PortAccount`。独立构建验证了 `PortMonitorPage.vue → PortCard.vue → PortAccount.vue` 的实际挂载链。 | `tests/e2e/dashboard/262-source-ports-and-gallery-import.spec.js` 两条 R-24。十张端口卡分别验证按钮、已登录名字与邮箱、退出及未登录状态。实际组合根验证十张端口卡未登录回执。 |
| 5 | 原轮询等待个人主页路径，并依赖专用身份响应头。现按 Pixiv 作用域提取会话，使用 `accounts/pixiv-session.js` 登录首页的当前账号数据验证 UID，同一核验用于存档复查和端口资格。设置页和端口卡共用服务端终态轮询，移除设置页固定约 20 秒的前端截断。 | `tests/integration/platform/sessions.test.js` 覆盖首页、匿名及身份冲突、加密落库和失效恢复。`262-port-accounts.test.mjs` 覆盖端口隔离。`1098-pixiv-home-login.spec.js` 为受控 Chrome 本地站点探针。 |
| 6 | 原启动产物缺少仪表盘退出逻辑。现有 `shell/TopBar.vue` 中图标与 Esc 走同一退回路径。 | `tests/e2e/dashboard/654-dashboard-exit.spec.js` 经同一个顶栏图标进入，两次分别用图标和 Esc 回瀑布流。旧产物未退出。 |

## 旧构建与上线范围

现有 `dist/web/assets/index-C3N4OVQK.js` 的三个标志 `viewport-edge`、`port-account`、`toggleDashboard` 均不存在。用该产物跑 2、4、6 的五条 Chrome 探针，**5 failed**。同一套探针读取独立构建时全绿。`启动R275.bat` 遇到已有 `dist/web/index.html` 会直接启动服务。当前独立产物在 `D:/tmp/r275-closing10-web`，启动脚本和本机默认产物的更新待扩大写入授权。

## 最高要求自核

1. 功能完整。上表逐项登记源码与实跑用例。默认启动产物的交付状态见上一节。
2. 模块化。独占规则留在身份域，Vue 仅发起动作并刷新。Pixiv 会话核验由登录域调用，浏览器启动器只管进程、Cookie 和只读账号资料。新增代码未引入继承及模块级可变状态。代码体积机检为 `CODE_COUNT=0`。
3. 单一实现。勾选复用原端点和持久层。Pixiv 会话核验替换旧路径，设置与端口卡共享轮询。边缘、端口卡与仪表盘复用已有实现。
4. 实际调用。新增行为有名称点击、账号面板、端口卡及服务端核验调用。匿名与错 UID 用本地站点实际响应验证。
5. 修改空间。独占写入的事务边界在身份域，具体的站点会话解析在账号域单文件，滑块改动只在其事件入口。

## 门禁

- Vite 独立构建通过。Vuetify 依赖报告既有 Sass 弃用警告，Vite 报告产物体积提示。
- 四校验器末行通过。`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1886`。
- 离线需求包核查 `PASS_PACKAGE_CHECKS_ONLY`，ZIP 逐项校验通过。
- 针对性 Node 测试 34 pass / 0 fail。全仓 `node --test --test-concurrency=1` 为 2662 tests / 2661 pass / 0 fail / 1 skipped。跳过项需要至少一个可自持的候选端口，此机全部候选口已被占用。
- Chrome E2E 最终 50 passed / 0 failed。截图保存在 `D:/tmp/r275-closing10-shots` 和 `D:/tmp/r275-closing10-results`。后者含三个来源的已登录账号区截图 `account-7911.png`、`account-7907.png`、`account-8377.png`。
- Pixiv 主页响应格式参考公开客户端的自账号响应解析：[pxve-api](https://raw.githubusercontent.com/asadahimeka/pxve-api/main/src/services/pixiv/pixiv-now.ts)。验收使用本地站点和临时数据库。

## 复验命令和覆盖边界

以下命令使用 PowerShell，测试只连接隔离服务。先独立构建，再从测试夹具提供新产物。

```powershell
node node_modules/vite/bin/vite.js build --outDir "$env:TEMP/r275-closing10-web" --emptyOutDir
$env:R275_E2E_WEB_ROOT = "$env:TEMP/r275-closing10-web"
$env:R275_E2E_SCREENSHOTS = "$env:TEMP/r275-closing10-shots"
node node_modules/@playwright/test/cli.js test -c tests/closing-10.playwright.config.mjs --workers=2 --output "$env:TEMP/r275-closing10-results" '654-dashboard-exit' '654-selection-rebuild-top' '654-closing-7-ux' 'fast-scroll' '262-source-ports' 'platform-accounts.spec' '1098-pixiv-home-login' 'artist-panel/selection' 'artist-panel/panel-shell'
node --test --test-concurrency=1
```

- 独立构建输出 `index-2MOQ7-a2.js`，SHA-256 为 `e11dc4b10e8e184e3eed4c47f85972f0d3bf12921c8d72ea01eebcce0bc9b9f2`。
- 慢登录对照中，旧前端在第 41 次查询后停止，候选跨过 42 次查询，收到本地站点的已登录响应后显示已保存。Chrome E2E 使用 Playwright 驱动受控窗口，生产 Puppeteer 入口直跑未取得本地首页请求。生产启动器的关闭、导航失败与退出重试路径另由 Node 集成覆盖。真实 Pixiv 账号登录未实测。
- 归属快照生成于 `D:/tmp/r275-closing10-contract.json`。生成器没有从现有 `fast-scroll.spec.js` 的文件名识别 seq 122，实际用例及 Chrome 结果见表。