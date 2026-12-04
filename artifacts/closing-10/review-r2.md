# CLOSING-10 独立审核 r2

上轮基线为 `artifacts/closing-10/review.md` 的 F-01、F-02，整改对照为 `artifacts/closing-10/rem-r1.md`。审核覆盖这两项的根因、整改改动及直接消费面。当前工作树基线提交为 `684d1b07c5eba52abe6b44bdf82009447ca4f2cc`，候选包含工作树改动。使用隔离副本执行验证，构建产物、临时数据库和截图均落在 `D:/tmp/r275-closing10-r2-5bd9e69e/`。

候选指纹覆盖 `src/`、`tests/`、`tools/`、`ledger/`、来源与规则原件、两份 B05 账目、启动器、依赖清单、构建与浏览器测试配置、上轮审核与整改报告。清单按相对路径排序，每行记录路径、字节数和文件 SHA-256。验证期间与结束后重算，工作树与验证副本均为 `FILES=1707 SHA256=467b71e9b791a77264de6e4d8ff612ab775d388862c29a2bf83f5075bb06c81a`。

## 启动器与默认前端产物（F-01）

**闭合**。复制启动器与当前构建输入，在隔离目录的 `dist/web/index.html` 写入旧标记 `AUDIT_STALE_DIST`，以短生命周期的服务器入口读取默认产物。执行 `.\启动R275.bat` 后，`启动R275.bat:14–18` 调用实际 `npm.cmd run build`，Vite 转换 754 个模块，耗时 18.91 秒。随后第 22 行启动入口，输出 `SERVER_ENTRY_FRESH_DEFAULT=assets/index-BOJ4WtUw.js SHA256=d62f550af7a46858365fea923f8e04328219fe76953697a5f51c383f0620ebf7`，退出 0。默认产物的 HTML、JS、CSS 与工作树现有 `dist/web` 逐文件哈希一致。另在隔离目录使构建退出 7，启动器打印构建失败，返回 7，服务器入口调用次数为 0。原始日志为 `launcher-build.log`、`launcher-failed.log`。

系统 Chrome 158.0.8127.89 使用启动器生成的默认 `dist/web`，定向套件退出 0，`51 passed (56.6s)`。其中，上轮默认产物失败的五例均通过。

| 运行路径 | 回归证据 |
| --- | --- |
| 左右边缘悬停展开、移入持续、移出收起 | `tests/e2e/artist-panel/654-closing-7-ux.spec.js:32` 的左右两例 |
| 十张端口卡的账号与操作、隔离组合根的实际未登录态 | `tests/e2e/dashboard/262-source-ports-and-gallery-import.spec.js:30`、`:72` |
| 同一顶栏图标和 Esc 退出仪表盘 | `tests/e2e/dashboard/654-dashboard-exit.spec.js:4` |

定向套件从隔离候选根目录执行，`R275_E2E_WEB_ROOT` 未设置，截图写入 `$auditRoot/shots`。输出见 `chrome.log`。

```powershell
$auditRoot = 'D:/tmp/r275-closing10-r2-5bd9e69e'
$env:R275_E2E_SCREENSHOTS = "$auditRoot/shots"
node node_modules/@playwright/test/cli.js test -c tests/closing-10.playwright.config.mjs --workers=2 --reporter=line --output "$auditRoot/results" '654-dashboard-exit' '654-selection-rebuild-top' '654-closing-7-ux' 'fast-scroll' '262-source-ports' 'platform-accounts.spec' '1098-pixiv-home-login' 'artist-panel/selection' 'artist-panel/panel-shell'
```

另以工作树现有的 `D:/program files/tools/codeg-YDP/dist/web` 为静态目录重跑上轮的同一组五例，`5 passed (9.0s)`，退出 0。实际命令在上例基础上设置 `R275_E2E_WEB_ROOT`，文件过滤为 `654-dashboard-exit`、`654-closing-7-ux`、`262-source-ports`，用例过滤为 `--grep '悬停展开|R-24|仪表盘可用'`。输出见 `worktree-default-chrome.log`。

全仓重跑中的 `tests/integration/library/640-startup-library-scan.test.mjs:66` 另以真实服务器入口和临时图库运行批处理启动器。启动探活通过后，测试记录 `GET / HTTP 200 3 ms, GET /assets/index-BOJ4WtUw.js HTTP 200 7 ms during original read`，子用例 `Windows batch startup after launcher probe` 通过。

## 两个平台的登录观察（F-02）

**闭合**。`AccountPanel.vue:77` 的控制器表归面板实例持有。第 98–108 行只取消同平台的上一次观察，并把当前平台信号传给 `api.js:50–57` 共用的轮询。`AccountPanel.vue:81` 在面板销毁时取消全部观察，第 120 行让被替换的旧观察保留新控制器。后端登录流程和状态路径继续按各自的 flow ID 工作，见 `src/server/platform/routes.js:88–105` 和 `src/server/platform/accounts/login.js:93`。

定向套件中，`tests/e2e/settings/1098-pixiv-home-login.spec.js:49` 验证 Danbooru 等待时 Pixiv 的 UID 与保存反馈已出现，两边随后均完成。第 5 行的慢登录用例跨过 42 次状态查询后保存 Pixiv 会话。两条均通过。

独立探针 `node D:/tmp/r275-closing10-r2-5bd9e69e/concurrent-login.mjs` 使用默认构建、系统 Chrome、真实登录路由、本地假站与临时库。它捕获两个实际 flow ID 的查询，在两个流程都还等待时观察到两边计数同时增长。第一边完成后，第二边仍为 `awaiting`，最终页面显示两个 UID。第三例人为延迟仅含 Pixiv 的首次账号列表响应，在两账号列表先渲染后释放旧响应，页面仍显示两行。输出见 `concurrent-login.log`，退出 0。

```text
LOGIN_ORDER=D->P polling=2,1->3,2 otherAtFirstSuccess=awaiting ui=d1,777
LOGIN_ORDER=P->D polling=2,1->3,2 otherAtFirstSuccess=awaiting ui=777,d1
REFRESH_ORDER=P->D heldOld=P olderReturned=true ui=777,d1
```

## 五项判据

1. F-01 的五条默认产物回归、F-02 的慢登录及并发结果均有可运行证据。当前候选也通过 `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:15,65` 的手动勾选、回顶与复选框追加验证。原件 `GM_F05.json` 的 GM-081 对应 seq 654，`S_CURRENT.json` 的 S08-3/Pixiv 对应 seq 1098。
2. 启动器消费现有 npm 构建命令。账号设置由 `src/web/shell/settings-extension/AccountSection.vue:4` 挂载面板，面板只消费 `api.js` 的登录、列表和停用接口。轮询与列表请求的可变控制状态归该面板实例，直接消费者 `PortAccount.vue:56` 仍使用同一轮询入口。复核改动无新增继承或模块级可变状态，两文件分别 2919 和 11436 字节。归属索引 `node tools/export-contract.mjs --seqs 262,654,1098 --out D:/tmp/r275-closing10-r2-5bd9e69e/contract.json` 输出 `modules=464 seq=274/3 missing=0 state=22`。
3. 默认构建时机由启动器直接控制。会话终态仍由服务端投影和 `waitForLogin` 消费，面板复用现有账号列表请求。
4. 启动器使用实际构建退出码。面板的请求身份比较处理已验证的列表响应乱序，控制器用于已存在的登录、重新登录和组件销毁路径。
5. 构建配置仍集中在 `vite.config.js`。登录取消范围直接使用入口传入的平台，账户列表显示取自同一读取接口。

预置旧产物的批处理探针用短生命周期入口读取构建结果，真实服务器启动由 640 集成用例验证。登录验证覆盖真实本地路由和数据库，外部平台与生产 Puppeteer 启动链未在本轮实测。

## 全仓门禁

| 命令 | 实际输出 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，153 行 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1886` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，`zip_compared=true` |
| 按钩子代码后缀统计 `src/`、`tests/` 中大于 20000 字节的文件 | `CODE_COUNT=0` |
| `node --test --test-concurrency=1` | `2662 tests / 2661 pass / 0 fail / 1 skipped`，退出 0，`494376.0366 ms` |

首轮全仓命令在隔离副本的默认产物写入前启动，seq 888、913、945 的浏览器集成用例等待页面超时，`node-all.log` 记录 `2658 pass / 3 fail / 1 skipped`。默认构建就绪后独立重跑这三份文件，`3 pass / 0 fail`，输出见 `seeded-dist-targeted.log`。随后完整串测通过，三例均转绿。完整日志 `node-all-rerun.log` 第 2137–2138 行记录唯一跳过项 `r5 B1 监听不过`，原因是候选端口已被外部进程占用，无法构造自持监听。

## 结论

两项既有阻断均闭合，整改改动及直接消费面未发现新增阻断。默认产物回归、并发登录、四支校验器、体积门禁和全仓串测均通过。

CLOSING10_AUDIT_R2: PASS
