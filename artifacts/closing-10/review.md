# CLOSING-10 独立审核

范围为派单列出的六项实机行为、相关改动及全仓门禁。基线提交为 `684d1b07c5eba52abe6b44bdf82009447ca4f2cc`，审核对象为当前工作树候选。

## 构建与候选指纹

用 Node `v24.21.0` 执行 `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing10-independent/web --emptyOutDir`，退出 0，`754 modules transformed`，`built in 16.93s`。产物 `index-2MOQ7-a2.js` 的 SHA-256 为 `e11dc4b10e8e184e3eed4c47f85972f0d3bf12921c8d72ea01eebcce0bc9b9f2`，与施工报告一致。系统 Chrome 为 `158.0.8127.89`。Vite 本身报告 Sass 弃用与分块体积提示。

候选清单覆盖 `src/`、`tests/`、构建与测试配置、依赖清单、启动器和施工报告，共 1546 个文件。按路径排序取相对路径、字节数及逐文件 SHA-256，验证期间两次计算一致，清单 SHA-256 为 `7d021642de503f43cbd2d194eb935e2659e08661bd487c80323c089e07c6f15f`。

## 六项独立验证

```powershell
$auditRoot = 'D:/tmp/r275-closing10-independent'
$env:R275_E2E_WEB_ROOT = "$auditRoot/web"
$env:R275_E2E_SCREENSHOTS = "$auditRoot/shots"
node node_modules/@playwright/test/cli.js test -c tests/closing-10.playwright.config.mjs --workers=2 --reporter=line --output "$auditRoot/results" '654-dashboard-exit' '654-selection-rebuild-top' '654-closing-7-ux' 'fast-scroll' '262-source-ports' 'platform-accounts.spec' '1098-pixiv-home-login' 'artist-panel/selection' 'artist-panel/panel-shell'
```

系统 Chrome 独立构建定向套件退出 0，`50 passed (52.2s)`。截图和日志见上述临时目录的 `shots/`、`results/` 和 `chrome.log`。

| 项 | 通过路径和证据 |
| --- | --- |
| 1. 名称独占、复选框多选 | `ArtistRow.vue:37` → `ArtistPanel.vue:374` → `identity/routes.js:31` → `identity/binding.js:24`。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:15` 检查新目标为唯一持久勾选、旧作品退出视图、无锚回顶，以及复选框追加后持久集合含两名画师。`selection.spec.js:97,119,133` 覆盖取消、快捷多选和失败反馈。 |
| 2. 左右边缘悬停 | `App.vue:36` 与 `NotificationSidebar.vue:53` 挂载同一 `ViewportEdge.vue`。`tests/e2e/artist-panel/654-closing-7-ux.spec.js:12,32` 覆盖真实视口左右边缘展开、入栏持续与移出收起。默认产物见 F-01。 |
| 3. 拖滑块不选字 | `FastScroll.vue:12,18` 阻止默认选字。`tests/e2e/artist-panel/fast-scroll.spec.js:74,88` 用真实鼠标拖至列表内，列表滚动且 `getSelection().isCollapsed === true`，同文件第 106、148 行复验轨道定位及取消。 |
| 4. 十张端口卡 | `PortCard.vue:86` 挂载 `PortAccount`。`tests/e2e/dashboard/262-source-ports-and-gallery-import.spec.js:30` 用账号接口受控响应验证十口分别显示名字、邮箱，登录及退出逐口匹配。第 72 行用隔离的生产组合根验证十口实际空账状态和登录入口。默认产物见 F-01。 |
| 5. Pixiv 首页慢登录 | `tests/e2e/settings/1098-pixiv-home-login.spec.js:4` 在系统 Chrome 的独立受控上下文停留假站首页，跨过 42 次状态查询，成功后设置页显示会话已保存和 UID `777`。该例注入 Playwright 启动器，实际 Puppeteer 探针另见下文。 |
| 6. 仪表盘两种退出 | `TopBar.vue:188,194–201` 共用切换。`tests/e2e/dashboard/654-dashboard-exit.spec.js:4` 从瀑布流点同一个图标进入仪表盘，再分别以图标和 Esc 回到瀑布流。默认产物见 F-01。 |

补充第 1 项。系统 Chrome 接真实选择路由与临时库，先将三位画师勾选，搜索后只显示已选目标，再点目标的名称。清空搜索后用复选框追加和取消另一画师。SQLite 集合实测为 `[1,2,3] → [2] → [2,3] → [2]`，确认隐藏的已选行也被清除。日志为 `selection-hidden.log`。

## 五项判据与问题单

### F-01 · 默认启动持续提供缺少本轮交互的前端产物

类别为 `REVIEW.md` §1.1，涉及验收项 2、4、6 与最高要求 1。`启动R275.bat:14–21` 只在入口 HTML 不存在时构建。已有 `dist/web/index.html` 的启动路径直接启动 `src/server/main.js`，`src/server/config.js:36` 将该目录作为静态根。当前默认产物为 `dist/web/assets/index-C3N4OVQK.js`，SHA-256 `0b5d314c2c5f25300a307420fa6e13f5c6b17be4dfa60e74b8d3ea6008549773`。

用相同系统 Chrome，将 `R275_E2E_WEB_ROOT` 指向当前 `dist/web`，对 `654-dashboard-exit`、`654-closing-7-ux`、`262-source-ports` 执行 `--grep '悬停展开|R-24|仪表盘可用'`，结果 `5 failed`。真实视口左右移动都未出现侧栏，7911 展开后找不到账号操作区，实际组合根未收到端口账号请求，同一仪表盘图标复点后瀑布流未出现。五条在新构建均通过。未启动现有实例，隔离夹具沿用静态托管路径读取同一默认产物。日志见 `D:/tmp/r275-closing10-independent/default-chrome.log`。

### F-02 · 发起第二个平台登录会停止观察仍在运行的第一个登录

类别为 `REVIEW.md` §1.2、§1.5，涉及验收项 5 与 seq 1098 的登录结果反馈。设置页的 Pixiv、Danbooru 入口均可点击（`src/web/platform/AccountPanel.vue:27–29`）。`AccountPanel.vue:94–96` 每次发起登录都中止同一个前端控制器。`src/web/api.js:50–57` 停止查询旧流程，`AccountPanel.vue:113` 忽略这次主动取消。服务端 `src/server/platform/accounts/login.js:100–115` 按平台各自持有流程，第一个登录继续执行并保存。

系统 Chrome 使用独立构建，接 `startPlatformE2eEnv` 的真实登录路由和临时库。先点 Pixiv，待首次状态查询完成后点 Danbooru，再让 Pixiv 假站返回已登录，Danbooru 保持在等待期。实测 `pState=success dState=awaiting pBefore=1 pAfter=1 visible=0 persisted=777`。Pixiv 已落库，账号区无 Pixiv 行，界面只保留 Danbooru 等待提示。预期 `account-uid-P` 出现 1 个，实际断言 `0 !== 1`。日志及截图位于 `D:/tmp/r275-closing10-independent/concurrent-login.log`、`concurrent-login.png`。

对照使用默认前端产物和同一后端及夹具，Pixiv 已保存、Danbooru 仍等待时 `visible=1`。对照日志为 `concurrent-login-default.log`。

### 验证边界 · 生产受控浏览器

独立探针通过真实 `POST /api/platform/login` 调用 `src/server/platform/accounts/browser.js:24` 的生产 Puppeteer 启动器，导航目标仅为本地 Pixiv 夹具。30 秒后返回 `PRODUCTION_LAUNCH_ERROR Timed out after waiting 30000ms`、`PRODUCTION_FLOW failed browser_launch_failed LOCAL_PATHS []`。单独在同一审核环境用 `puppeteer-core` 启动系统 Chrome，`dumpio` 记录 `GPU process isn't usable`，浏览器在访问夹具前退出。该环境的生产启动验证未到达 Cookie 提取或会话识别，真实 Pixiv 账号登录未实测。日志为 `production-login.log`、`puppeteer-diagnostic.log`。第 5 项的单流程绿证据来自系统 Chrome 受控上下文与本地站点，候选造成的独立回归见 F-02。

### 结构核对

- 独占写入在身份域经已有 `requireArtist`、选择仓储与事务完成，视图通过现有选择版本信号重建。`setArtistSelection`、`writeSelection` 有正常生产调用方。快滑块修正只改原事件入口。
- 账号界面共用 `api.js` 的终态轮询，Pixiv 会话解析供登录、存档复查与端口资格沿同一路径消费。组件实例持有取消控制器，未新增模块级可变状态或 `extends`。本轮跨流程投影失联的具体联动见 F-02。
- 独立运行 `node tools/export-contract.mjs --seqs 262,654,1098 --out D:/tmp/r275-closing10-independent/contract.json` 得 `modules=464 seq=274/3 missing=0 state=22`。对照直接消费方，账号域的既有 `login-flows` 登记在 `accounts/login.js:80`。
- 相关新增调用面有生产读点，未发现深引用内部字段或第二套相同规则实现。最高要求 1 因 F-01、F-02 未满足。第 2–5 项的其余审查未发现新增阻断。

## 全仓门禁

| 命令 | 实测结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1886`，退出 0 |
| `Get-ChildItem src,tests -Recurse -File` 再按钩子代码后缀统计 `Length -gt 20000` | `CODE_COUNT=0` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，`zip_compared=true` |
| `node --test --test-concurrency=1` 定向账号、端口、选择仓储与导出面 5 文件 | `26 pass / 0 fail / 0 skipped`，退出 0 |
| `node --test --test-concurrency=1` 全仓串行 | `2662 tests / 2661 pass / 0 fail / 1 skipped`，退出 0，`493568.5389 ms` |

全仓跳过项为 `r5 B1 监听不过`。全部候选口已被外部占用，无法构造该用例所需的自持监听。完整日志为 `D:/tmp/r275-closing10-independent/node-all.log`。Chrome 截图包括 `shots/` 的 87 张图及 `results/` 中的账号画面。

## 结论

默认启动产物仍复现左右悬停、端口卡账号与仪表盘退出缺陷。独立构建另外复现先发起的 Pixiv 登录成功后设置页不更新。两项阻断有独立 Chrome 证据。

CLOSING10_AUDIT: FAIL
