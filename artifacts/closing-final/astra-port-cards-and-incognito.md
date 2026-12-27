# 仪表盘端口数据与无痕登录

2026-12-13，执行席，起始 HEAD `f9386db`。本轮只改四个源码文件和四个测试文件。未部署，未重启 3001，未改生产数据库，未在生产发起登录、解绑、抓取或探测。测试库、构建、截图和快照均在系统临时目录。其他席位同时修改的端口池、抓取观测和启动链不在本次交付内。

## 实机排查

- `netstat -ano` 显示 Node PID 48560 监听 127.0.0.1:3001。GET `/api/platform/ports` 返回 HTTP 200，10 条，字段为 port、platform、savedAccountUid。首次逐口 GET `/api/platform/ports/{port}/account` 有 5 个账号，其余为空。未记录身份信息或凭据。
- 卡片数据由 `PortMonitorPage.vue` 请求 `/api/dashboard/ports`，pixiv 为 7911–7918，other 为 7907、8377。`PortAccount.vue` 挂载后独立读逐口账号。首次 9 个窗口有覆盖，近五分钟均为零请求，7907 无覆盖。7911 本次运行累计 75 次网络错误，近五分钟 0 次，两种口径不能混加。池没有逐口排队数，观测行也没有 pending 证据时，原有在途和排队均显示未知，未补造 0。
- Chrome 访问 `http://127.0.0.1:3001/#/dashboard`，限制为本机同源 GET。原页面实测 10 个 .pc、10 个 .port-account，标题、账号区、节点和出口已有内容，未复现整页所有字段为空。网络区每张均缺入口号，原 DOM 为「代理入口  · 出口 IP …」。子组件只接收 view，却引用了不存在的 port。
- 另以同形载荷复现窗口不满五分钟时已记录的分类计数被隐藏。服务端 `src/server/crawl/port-observer-query.js:62–75` 独立计算 covered 和计数，前端原逻辑在 covered=false 时只选历史值或未知。这是可复现的第二处显示遗漏，首次实机快照没有出现非零的未满窗口。

## 修复与可运行证据

| seq | 落点 | 证据 |
| --- | --- | --- |
| 235、262 | `src/web/dashboard/PortCardStatus.vue:19` 直接显示 view.entryPort，保持出口 IP 独立 | `262-source-ports-and-gallery-import.spec.js` 的「十张端口卡按端口显示账号并发起登录与退出」逐张核对入口、账号与登录反馈 |
| 215、220、224 | `src/web/dashboard/PortCard.vue:47–52,183–189` 按 WINDOW_STAT 展示未满窗口已有的正计数，明确标注覆盖不足，历史窗口保留独立时间；已覆盖窗口和无样本口径不变 | `224-port-window-evidence.spec.js` 核对成功 4、网络错误 3、旧窗口 5xx 2、未知与恢复完整窗口；`port-card-states.spec.js` 的 215/220/241 分类用例 |
| 1098、262 | `src/server/platform/accounts/login.js:225–240` 首次打开和重开共用 openBrowser。`system-browser.js:5–37` 替换原普通 URL 处理器。`src/web/platform/BrowserLogin.vue:61` 显示无痕启动请求或失败提示 | `tests/unit/platform/1098-private-login.test.mjs` 五例及 `tests/e2e/settings/1098-account-port-binding.spec.js:50` 重开、取消与再次登录，另见十卡用例 |

[选择] 窗口未满时只报已观察到的次数，避免把没有观察到的类别显示为完整窗口零次。仅展示历史值会掩盖当前请求。

[选择] 本机已查到 Chrome 和 Edge。优先 Chrome --incognito，找不到可执行文件时尝试 Edge --inprivate，Linux 也支持 Chromium。Windows 查标准安装目录，macOS 查 /Applications，Linux 按可执行文件名启动。通用 URL 处理器无法指定私密模式，找不到支持的浏览器则保留手动复制和重试。URL 作为独立参数，禁用 shell。进程启动成功只表示已发出请求，浏览器策略和已有无痕窗口的共享状态仍由浏览器管理。没有自动读取登录内容。

## 红绿与门禁

1. 红态在旧构建跑 `224-port-window-evidence` 和 `262-source-ports-and-gallery-import` 对应两例，2 failed，分别为找不到 port-card-partial、期望「代理入口 7911 · 出口 IP」却收到「代理入口  · 出口 IP 未知（未核验）」。无痕测试在旧实现下用进程内空执行器替换 execFile 防止打开真实登录页，5 tests / 0 pass / 5 fail。
2. 绿态执行 `node --test --test-concurrency=1 tests/unit/platform/1098-private-login.test.mjs tests/unit/crawl/port-observer*.test.js tests/integration/crawl/dashboard-routes.test.js tests/integration/crawl/219-port-window-restart.test.mjs tests/integration/platform/262-port-accounts.test.mjs tests/integration/platform/1098-account-port-binding.test.mjs tests/integration/platform/504-account-login-state.test.mjs tests/integration/platform/654-port-login-timeout.test.mjs`，54 tests / 54 pass / 0 fail。最终改为显式注入测试安装目录后重跑无痕单测 5/5。启动参数由替身捕获，未操作个人浏览器登录。
3. `node node_modules/vite/bin/vite.js build --outDir <临时目录>/web` 成功。设置 R275_E2E_WEB_ROOT 指向该目录，复制 src 至临时根，关联 node_modules、dist/web，R275_DATA_DIR 和 R275_LIBRARY_ROOT 均隔离。首次随机端口复跑有旧用例固定访问 15199 导致 ERR_CONNECTION_REFUSED，改用隔离服务监听 15199 后执行 Playwright 的 224-port-window-evidence、262-source-ports-and-gallery-import、1098-account-port-binding、port-card-states、port-monitor.spec、port-live.spec，Chrome 双 worker，**30 passed (25.3s)**。
4. Chrome 在 3001 来源只替换 HTML 和 /assets/ 为临时构建，API 直接使用运行服务，只放行同源 GET。DOM 结果为 `cards=10 entry=10 accounts=6 anonymous=4 zero=8 partial=0`。两次账号数为不同时间的实测值。生产 dist 与服务未换版，正式生效需要重新构建前端并重启后端。
5. 改前包校验、计划、排期、批次通过，ZERO-READER 初检命中并行在改的 createPortPool.hasInFlight，随后已有 port-observer.js 生产调用。本轮未修改这两处。最终 `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` 返回 PASS_PACKAGE_CHECKS_ONLY，zip_compared=true。四类校验器末行如下。

| 命令 | 实测 |
| --- | --- |
| node tools/verify-batch-plan.mjs | PASS V1–V7 |
| node tools/verify-schedule.mjs | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） |
| node tools/verify-batch-table.mjs 分别传 B02、B03、B04 | PASS BATCH-TABLE B02 / B03 / B04 |
| node tools/verify-readers.mjs | PASS ZERO-READER keys=2185 |

按钩子代码扩展名扫描 src、tests，**CODE_COUNT=0**，本轮最大 PortCard.vue 12799 B。不限扩展名另有 101 PNG、2 JSON 超过 20000 B。按仓库 CRLF 口径 diff --check 通过。归属快照 `node tools/export-contract.mjs --out <临时目录>/contract.json --seqs 215,220,224,235,262,1098` 得 modules=533 state=33，215、220、235 缺独立文件名前缀，上表已列实际联合用例。按本轮修改的带前缀文件 224、262、1098 导出 missing=0。未跑全仓 Node，不作独立审核或终局验收结论。

## 第 2—5 项自证

2. 模块化。网络区只消费入口字段，窗口区只呈现统计，启动器只负责进程启动，反馈仍由共用登录组件承担。无新增继承、模块级可变状态或跨层内部字段读取，代码体积达标。
3. 禁止补丁套补丁。直接改原模板和唯一系统启动器，首次登录与重开共用同一条路径，无普通浏览器旁路，无数据迁移。
4. 禁止无对象校验。只消费服务端已有字段，按真实缺失可执行文件处理启动错误，不为未知观测虚构值。无新增公开函数。
5. 修改空间。计数名称复用 WINDOW_STAT，启动路径与私密参数集中在一个模块。平台、端口按钮和重开操作均无需各自维护命令。
