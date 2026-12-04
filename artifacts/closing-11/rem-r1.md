# CLOSING-11 整改 r1

B05 · seq 654。基线为同目录 `review.md` 的 F-01、F-02、F-03。派单头机检返回 `OK … (11 lines)`。

## 红态证据

在旧 `dist/web` 和整改前的服务端源码上执行新增或扩充的三个 Chrome 用例。结果为 **0 通过、3 失败**，详见 `rem-r1-red.log`。

| 阻断 | 红态实测 |
| --- | --- |
| F-01 | `669-search-sort.spec.js` 的 Windows 对照期望 `artist002 → artist02 → artist2 → artist-2`。旧侧栏显示 `artist-2 → artist2 → artist02 → artist002`。 |
| F-02 | `654-closing-7-ux.spec.js` 实扫 `artist-2` 时将 `555 p0 artist-2.jpg`、`D_888 artist-2.jpg` 和另一个同文法 D 文件列为 `unattributed`。 |
| F-03 | `262-source-ports-and-gallery-import.spec.js` 的 7911 首次 GET 返回 503，卡片仍显示「正在读取端口账号」，登录留在禁用状态。 |

## 根因整改与同类检查

- **F-01**。`src/server/artist-panel/name-order.js` 在 Windows 主机用 `StrCmpLogicalW` 批量计算名称排名，个人画师和社团共用排名。完整 `/api/artist-panel` 附带该排名，`panel-model.js` 在名称排序和日期并列时直接消费。搜索 GET 只读命中集合。`src/web/main.js` 只应用最新一次完整面板读取，避免异步排序拉长旧请求时覆盖新快照。`buildEntries` 的生产调用只有 `ArtistPanel.vue`。
- **F-02**。`src/server/library/naming.js` 以已知名称匹配文件名中的完整画师段。只有完整段未匹配且去掉一层冲突后缀后确实匹配，才按去重名解释。扫描以当前画师文件夹为已知名称，改名沿用同一规则处理已知旧名，作品 ID 提取仍读独立的 `work` 和 `page`。核对了 `parseImageName`、`replaceArtistName` 的扫描、目录改名、杂图链接和图库作品索引调用方。
- **F-03**。`src/web/dashboard/PortAccount.vue` 首次加载失败后显示原有错误与「重试读取」。点击直接复用挂载时的读取入口。成功后恢复登录与退出控件。十张卡共用此组件，无须重挂载卡片，重试只请求原端口。

[选择] Windows 使用一个由 Node 异步启动的系统 PowerShell 进程对一份名称快照排序。选择 Shell 原生比较是为保留本机规则，替代方案是在浏览器维护近似比较器。每个路由实例只保留最近一份名称快照和排名请求，相同名称数据直接复用。非 Windows 环境沿用原有自然排序实现。

## 绿态取证与已完成门禁

| seq / 阻断 | 实现位置与运行证据 |
| --- | --- |
| 654 / 669 · F-01 | `src/server/artist-panel/name-order.js:8`、`routes.js:26`、`src/web/artist-panel/panel-model.js:73`。`669-search-sort.spec.js:47` 用 Python `ctypes` 独立调用本机 `StrCmpLogicalW`，同一浏览器列表的名称排序和日期并列顺序均与之相同。原有中英日混排和真实目录日期排序继续通过。 |
| 654 / 835 · F-02 | `src/server/library/naming.js:137`、`scanner.js:27`。`654-closing-7-ux.spec.js:57` 以有效 JPEG 复验 `pid555`、`did888`、只有去重文件的 `did890` 以及 `yid1234` 均实时命中 `artist-2`。同号 UID 仍命中另一画师。已命中作品显式提交时远端请求为零，未命中作品按回车或点击搜索后才访问假平台。`tests/unit/library/naming.test.js` 的改名断言覆盖完整名称、真实去重和 D 前缀。 |
| 654 / 262 · F-03 | `src/web/dashboard/PortAccount.vue:7`、`:32`。`262-source-ports-and-gallery-import.spec.js:85` 注入首个 GET 503，原卡内依次观测 `GET → GET → POST → GET`，无需展开即可恢复并完成登录，卡片显示 UID 和名称。十张卡隔离用例继续通过。 |

- Node 定向测试 **19 通过 / 0 失败**，实跑命令与输出见 `rem-r1-targeted.log` 和下方命令段。
- Chrome 改动面和直接消费方 **33 通过 / 0 失败，50.9 秒**，命令见下，输出见 `rem-r1-e2e.log`。排序与本地反查截图位于 `rem-r1-screenshots/`，账号首读失败及恢复截图为 `rem-r1-e2e/**/account-read-failed.png`、`account-read-recovered.png`。
- 侧栏扩展回归 **26 通过 / 0 失败，25.8 秒**，输出见 `rem-r1-panel-regression-final.log`。首次跑 SUP-13 E2E 时夹具只登记下载文件，启动扫描发现未登记的目录 `artist` 并正确新增第 3 位画师，导致勾选数由预期 1 变 2。旧侧栏构建和旧扫描代码均复现，见 `rem-r1-panel-baseline.log`。只补齐 `sup-13-restart-search-empty.spec.js` 内的画师目录归属，未改启动扫描产品逻辑。
- 最终候选合跑上述两组 Chrome 用例 **59 通过 / 0 失败，约 1.2 分钟**，输出见 `rem-r1-e2e-final.log`。
- 用 Chrome 额外暂扣第一次真实 `/api/artist-panel` 响应，改名后触发 `panel-changed`，见新名后再释放旧响应。观察到 `PANEL_READS=2 NEWEST_NAME=visible LATE_NAME=absent`，见 `rem-r1-panel-race.log`。
- `npm.cmd run build` 退出 0，755 模块、18.68 秒，更新 `dist/web/index.html`、`assets/index-Dx9q_KY8.js`、`assets/index-DaaAX0I-.css`。保留既有 Sass 弃用与包体积提示。
- 代码后缀体积检查 `CODE_COUNT=0 CHECKED=1391`，最大 19,957 B；`git -c core.whitespace=cr-at-eol diff --check -- src tests` 退出 0。
- 需求包 `PASS_PACKAGE_CHECKS_ONLY`，四门禁依次为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1887`。
- `node tools/export-contract.mjs --seqs 654,262,669,835 --out artifacts/closing-11/rem-r1-contract.json` → `modules=465 seq=274/4 missing=0 state=23`。
- 首轮全仓串测仅有 seq 37 的禁止类词法守卫报错，命中备用排序函数名 `portableIndices`。改名为 `localizedIndices`，守卫保持原样。`node --test --test-concurrency=1 tests/unit/migration/37-no-portable-autostart.test.js tests/unit/web/654-filename-sort.test.mjs` → 3 通过 / 0 失败。首轮日志 `rem-r1-node.log`。
- 最终 `node --test --test-concurrency=1` 退出 0，**2,664 项 / 2,663 通过 / 0 失败 / 1 跳过 / 0 取消，497.505 秒**。日志 `rem-r1-node-final.log`。
- 最终源码和测试相对 HEAD 的变更清单共 33 个文件。按相对路径排序后逐文件 SHA-256 汇总指纹为 `374f2ca136d74f877fa83b8e69ef2c43644d8a3ea14c7b49431b0b5f57b191c9`。

账号流程使用隔离站点、代理及注入测试响应。未验证实机 7911 的实际站点线路。Windows 排序对照在本机运行。非 Windows 分支以 Node 单进程注入平台值核对混排结果，输出 `LOCALIZED_NAME_ORDER: PASS`，未在非 Windows 主机运行。未提交 Git。

```powershell
node --test --test-concurrency=1 tests/unit/web/654-filename-sort.test.mjs tests/unit/web/artist-panel-model.test.js tests/unit/library/naming.test.js tests/integration/library/scanner.test.js tests/integration/download/736-conflict-name-rescan.test.js tests/integration/platform/654-port-login-timeout.test.mjs tests/integration/platform/262-port-accounts.test.mjs
$env:R275_E2E_SCREENSHOTS = (Resolve-Path artifacts/closing-11).Path + '/rem-r1-screenshots'
node node_modules/@playwright/test/cli.js test -c tests/closing-10.playwright.config.mjs --workers=2 --output=artifacts/closing-11/rem-r1-e2e --reporter=line 654-closing-7-ux 262-source-ports 835-identify-search 669-search-sort 1098-pixiv-home-login 654-selection-rebuild-top
node node_modules/@playwright/test/cli.js test -c tests/closing-10.playwright.config.mjs --workers=2 --output=artifacts/closing-11/rem-r1-panel-regression-final --reporter=line exception-filter fast-scroll panel-shell source-manager sup-13-restart-search-empty
```

## 最高要求第 2—5 项施工自证

2. **模块化**。名称排序模块只产出名称排名，HTTP 读取面装配排名，侧栏纯函数消费排名。命名判断仍归图库纯函数。账号组件负责本卡读取及反馈。各调用经导出接口，未新增继承。`panel-name-order` 登记路由实例持有的最近快照，面板刷新序号和账号状态留在独立实例内。`CODE_COUNT=0`。
3. **禁止补丁套补丁**。Windows 排名由系统比较器生成，浏览器不再自行比较名称。扫描和改名共用现有文件名解析，未添加扫库迁移。账号重试走现有账号 GET。
4. **禁止给不存在的东西加判定、校验**。`createNameOrder` 由 `createPanelRoutes` 调用，`nameRank` 由 `buildEntries` 消费，`loadAccount` 由挂载与实际首读失败界面调用。已知目录和旧名由现有调用方提供。候选通过零读者校验。
5. **必须留下良好的修改空间**。名称规则的修改点集中在 `name-order.js`，`-数字` 的归属修改点集中在 `naming.js`，账号恢复流程集中在 `PortAccount.vue`。名称排名与数据库记录分离。文件名仍保留现行去重形式，未新增持久化字段。
