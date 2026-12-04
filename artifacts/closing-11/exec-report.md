# CLOSING-11 执行报告

B05 / seq 654

## 红态取证

- `node --test tests/unit/web/654-filename-sort.test.mjs tests/integration/platform/654-port-login-timeout.test.mjs` → 0 pass / 2 fail。真实本地代理转发延迟 5.4 秒的登录首页请求，流程终态为 `failed / timeout`。混排将「阿兰、冰芒、张三」放在英文之前。
- 隔离 Chrome 的 `654-closing-7-ux`、`262-source-ports` 对变更前构建产物 → 2 fail。旧本地反查按钮仍在，7911 折叠时找不到账号操作区。输出详见 `red-e2e/`。
- 首轮全仓 `node --test --test-concurrency=1` → 2,657 pass / 6 fail / 1 skip。835 的五个旧测试有四个夹具缺少作品号现在必经的本地查找路由，另一个覆盖显式 UID 提交。端口请求集中到现有 API 模块后，816 的导出白名单也需同步。补真实本地读路由、保留显式 UID 远端识别、登记端口调用后，`node --test tests/unit/platform/m7-negatives.test.js tests/unit/b12/835-compact-prefix-inputs.test.mjs` → 14 pass / 0 fail。

## 实现与绿态取证

| 用户问题 | 实现位置与结果 | 可运行证据 |
| --- | --- | --- |
| 7911 登录超时 | `src/server/platform/accounts/login.js:128` 启动端口专属浏览器，保持同一端口提取 Cookie、核对身份并绑定。`src/server/platform/accounts/pixiv-session.js:16` 原先以固定 5 秒读取完整 Pixiv 首页，任何传输超时立刻把流程变为 `failed`。`src/web/api.js:54` 轮询消费服务端终态，前端没有这个 5 秒计时器。浏览器启动故障走 `browser_launch_failed`，与该红态可区分。 | `node --test tests/integration/platform/654-port-login-timeout.test.mjs tests/integration/platform/262-port-accounts.test.mjs tests/unit/web/654-filename-sort.test.mjs` → 3 pass / 0 fail。7911 逻辑端口在两次请求中相同，测试代理真实转发，首次超时后仍使用同一窗口会话，第二次读取 5.4 秒的首页后绑定成功。 |
| 账号上移 | `src/web/dashboard/PortCard.vue:10` 在标题和状态徽章之间挂载账号栏，折叠按钮与账号按钮分别操作。`src/web/dashboard/PortAccount.vue:2` 显示邮箱或账号 UID、名称以及登录／重新登录和退出。 | `262-source-ports-and-gallery-import.spec.js` 在 Chrome 内验证十张折叠卡的相对布局、登录、重新登录和退出，请求与端口逐一相符。截图见 `green-e2e/` 内的 `account-7911.png`、`account-7907.png`、`account-8377.png`。 |
| 文件名排序 | `src/web/artist-panel/panel-model.js:66` 数字按自然数值，英文忽略大小写，假名、汉字分别按日语、中文拼音排序。目录修改时间相同或均无目录时间时沿用此顺序。 | `654-filename-sort.test.mjs` 覆盖用户给出的数字顺序、英文中的数字、假名、汉字及无名称条目。`669-search-sort.spec.js` 在 Chrome 验证混排，并截图到 `screenshots/669-search-sort/`。 |
| 实时本地作品检查 | `src/server/library/repository.js:114` 从图库已登记的在盘文件用既有命名解析匹配站点和作品 ID。`src/server/artist-panel/query.js:92` 返回该作品对应的画师。`src/web/misc-search/artist-search.js:159` 在显式提交时对作品先查本地，未命中才继续远端。输入 `uid…` 匹配 Pixiv 账号；`PanelHeader.vue:34` 同一输入框已移除独立反查按钮。 | `654-closing-7-ux.spec.js` 扫描真实临时目录，断言 P/Y/D 三种文件即时找到画师，另用相同数字证明作品与账号两种查找各自命中正确画师。Pixiv 用回车提交，Danbooru 用按钮提交，验证远端请求及候选。Yande.re 远端提交由 `835-identify-search.spec.js` 复验。截图见 `screenshots/654-closing-7-ux/`。 |

- [选择] 端口交互式 Pixiv 核验单次预算 15 秒，发生传输超时后同端口重试一次。这样首个慢响应或瞬时停顿有恢复机会，持续超时仍可如实结束。备选是统一提高所有探活的预算，会同时拉长背景资格与存档核验。本次只调整人工登录端口的核验。
- [选择] 中文 Windows 使用场景的混排明确固定为数字、英文、假名、中文拼音，便于浏览器与 Windows 设备间得到稳定结果。备选是调用原生 Shell 比较器，其结果会随 Windows 版本和区域设置变化。覆盖用户给出的顺序及数字自然排序，原生 Shell 所有符号和区域设置的等价性未验证。[Microsoft Learn](https://learn.microsoft.com/en-us/windows/win32/api/shlwapi/nf-shlwapi-strcmplogicalw)
- 验证范围是临时 SQLite、测试代理、测试站点及 Chrome。实机现有 7911 代理线路与 Pixiv 账号未接触，报告中的线上根因范围限于离线复现的服务端核验超时路径。

## 全仓门禁

- 最终 `node --test --test-concurrency=2` → 2,664 tests / 2,663 pass / 0 fail / 1 skip，255.855 秒。完整输出见 `node-test-final.log`。

- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，536 G、572 非 G，zip 比对通过。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。
- `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
- `node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。
- `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1887`。
- `node tools/export-contract.mjs --seqs 654,262,669,835 --out artifacts/closing-11/contract.json` → `modules=464 seq=274/4 missing=0 state=22`。
- 递归检查 `src/`、`tests/` 的代码后缀，`>20000 B` → `CODE_COUNT=0`，最大 19,957 B。`git -c core.whitespace=cr-at-eol diff --check -- src tests` 无输出。
- `npm.cmd run build` → exit 0，755 模块、16.49 秒。产物为 `dist/web/index.html`、`assets/index-LwHPy7jG.js`、`assets/index-BhMFYnwa.css`。构建保留既有 Vuetify/Sass 弃用和包体积提示。仓库忽略生成的 `dist/web`。
- Chrome 仪表盘、画师侧栏与慢登录回归 → 40 passed。标准 Playwright 配置下，Windows 测试服务结束时等待退出，相关 20 例另用无自动启动服务的配置复跑 → 20 passed。隔离服务经自身退出接口正常退出，标准配置补齐 40 例汇总。
- 最终构建复跑（截图根为 `artifacts/closing-11/screenshots`）→ 31 passed，含 654 既有勾选回顶用例。

  ```powershell
  $env:R275_E2E_SCREENSHOTS = (Resolve-Path artifacts/closing-11/screenshots).Path
  node node_modules/@playwright/test/cli.js test -c tests/closing-10.playwright.config.mjs --workers=2 --output=artifacts/closing-11/final-e2e --reporter=line 654-closing-7-ux 262-source-ports 835-identify-search 669-search-sort 1098-pixiv-home-login 654-selection-rebuild-top
  ```

- `browser-server-data/` 为已停止的隔离浏览器测试服务生成的临时库及测试密钥。工具策略拦截了递归清理，该目录留在本地，交付证据以日志、截图和报告为准。

## 最高要求第 2—5 项自证

2. **模块化**。账号组件渲染与交互、平台 API 请求、后台会话核验各经导出接口相接。作品所属画师由图库仓储读取，侧栏查询只消费注入的画师 ID 读取函数，浏览器只消费 HTTP 结果。排序和搜索归属可脱离 Vue/DOM 验证。新增代码无继承，端口重试状态处于既有 `login-flows` 持有者的单流程闭包中。体积机检 `CODE_COUNT=0`。
3. **禁止补丁套补丁**。Pixiv 仍使用同一个登录首页身份核验函数，调整仅发生在交互登录调用时。作品搜索复用共享前缀解析、图库文件名解析和既有 `/api/artist-panel`，账号按钮从原展开区迁到标题栏。
4. **禁止给不存在的东西加判定、校验**。新增图库读取函数由现行侧栏查询调用，端口请求函数由端口账号组件调用。重试由真实传输超时触发，远端由显式提交后的本地未命中触发。项目读者门禁通过。
5. **必须留下良好的修改空间**。作品前缀和文件名的语义各沿用独立的权威解析器。排序方式只更换同一个名称比较器，账号字段和操作在同一组件渲染，超时策略集中在人工端口登录调用点。
