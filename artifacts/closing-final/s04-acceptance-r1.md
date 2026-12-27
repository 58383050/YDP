# G-CAND-266 · S04 整体验收取证 r1

状态：取证完成，发现实机差异

## 候选和有效来源

- 取证候选 HEAD 为 `7b0c4d4d858271f692ed1614250638d1b18668c6`。启动前 `git status --short -- src tests` 输出为空。
- 终局工作矩阵的 SHA-256 为 `0B438935B8A86D9B19AF5DFA8B862B3C5914AF0763654A17168F98F91B46029D`。本轮对应原矩阵第 254 行 G-CAND-266 和工作 seq 253。

- `06_后发工程决定与裁决/R275_后发工程决定.md` §1–5 明确从零独立建设，唯一业务代码基底为授权冻结 JS，保留原瀑布流合法视觉和行为；旧路径、运行旧工程、947 文件以及借旧源码取证是被覆盖的工程手段。G557 的产品规则效力、撤销与据实取证继续有效。`G557_规则效力裁决.md`「R275 工程适用边界」明确同一边界。
- `open-deferred.md` §一和 §三定位上部区域。§四第 2 项的旧源码路径由工程决定覆盖。真实呈现来自当前新工程，不以演示 HTML 和演示图片判断。G-CAND-269 第③阶段取证成立的需求前提是 G-CAND-279 已确认功能内容覆盖，现行 G-CAND-283–285、289、479 分别提供名称、顺序、位置、滚动显隐和全局七入口的 Locked 判据。G-CAND-265（页签搬顶栏）已撤销，G-CAND-272 未进入现行规则。G-CAND-285 中尺寸、颜色、过渡细节以及各页内部排布与响应式取值仍属未定，不借实机尺寸锁定。
- 原件核对位置为 `G_CURRENT_EFFECTIVE_CLEAN.json:1595–1640,1748–1826`（G-CAND-262–270、279–285）及 G-CAND-289、479。G-CAND-266 保留原登记状态，等待独立审核和归账。

## 真实应用启动与复现

以 `playwright.config.js` 的现有测试入口启动真实 `node src/server/main.js`，端口 15199，bind=127.0.0.1。临时目录复制当前 `src/`、`package.json`、`vite.config.js`，以只读依赖入口引用现有 node_modules，临时构建 dist/web。Vite 实测 775 模块构建成功、退出 0。新数据库和图库分别由 `R275_DATA_DIR`、`R275_LIBRARY_ROOT` 指向临时目录，未读取工作区常规配置文件或数据库。HTTP 代理变量和 R275 凭据密钥在测试进程清除。Node 守卫只允许 TCP 回环测试端口 15199，拒绝本机既存代理端口与外部地址；Chrome 使用独立临时配置、禁用代理和背景联网，并限制 DNS 为回环访问。

使用隔离配置执行 `node node_modules/@playwright/test/cli.js test --config <临时目录>/playwright-local.mjs --reporter=line dashboard-shell.spec.js port-monitor.spec.js port-live.spec.js port-card-states.spec.js`。Chrome 158.0.8127.108，1280×900，实测 **31 passed（20.5s），退出 0**。`s04-acceptance-r1-playwright.log` 记录真实服务启动、用例与进程结果。`s04-acceptance-r1-e2e-shots/` 由项目既有 prove-it fixture 自动生成实机截图。状态类与可见性用例替换相应 HTTP/SSE 夹具，真实进程和前端保留；下节另列不替换 API 的端口数据证据。

## 现行义务逐段实测

| 义务 | 实机或定向实测 |
| --- | --- |
| G-CAND-264 顶部独立大标题、副说明、示例徽标 | 从瀑布流点顶栏「仪表盘」进入，S04 内 h1=0。「独立预览」「全部数据为示例」与 Material 主题演示副说明均未出现。页签下直接呈现端口卡。见 live.log 的 LAYOUT、live-top.png，dashboard-shell.spec.js:135 同验。 |
| G-CAND-262、267、283–285、289 页签、默认页和内容边界 | 四签 x=8/90/172/254，依序端口监控、抓取任务、抓取成果、运行状态，位于 S04 自身内容区且在端口区之上（页签底边 y=106，端口区顶边 y=114）。全局顶栏内四签为 0。首入仅端口监控激活，首屏没有任务、成果、运行状态的可见区块。壳用例实点切换、重开默认端口、内页分别记忆滚动、向下隐藏及向上重现均通过。实机只观察到读取请求，未启动抓取或下载。运行状态组件在 DOM 中使用 v-show，其 GET 与可见区域分开。DashboardPage.vue:13–28。 |
| G-CAND-117、267、477–479 与后发 R-13 全局入口 | 实机七个直接入口及从左到右功能顺序为画师、下载、仪表盘、明暗主题、全屏、设置、退出。下载与 S04 邻接。左 ≡ x=16，实点打开画师面板，页面仅一个画师按钮。右区六项 x=1004…1224。以较新的 R-13 裁决保留左侧同一画师入口，具体效力见下节。 |
| G-CAND-222–225、238、255–259 端口范围与呈现 | Pixiv 八张 7911–7918 固定升序，1280px 实机两列 x=8/644；再下为 D 7907、Y 8377。现有实机用例验证 600px 单列、独立卡片边框、标题栏原位展开、两卡上限以及跨页展开记忆。空分组与 HTTP 503 首读分支分别断言简短空态和读取失败，未出现编造卡片。 |
| G-CAND-216、226、228–229、239、245–246 统计、错误与恢复 | 真实应用读取隔离 SQLite 观察记录。7911 新库缺证显示「未知／未采集（近5分钟）」。429 行令节点「可连接」、Pixiv「限流处理中」，显示冷却与 HTTP 429，未提前标恢复。异口同链成功与本口后续成功后，显示「已恢复 · 最近出现429 · 节点切换成功」，7912 的自有 429 记录仍为 null。本次运行成功、4xx、5xx、429 各 1，事件 200、503、404、429 倒序；筛选 5xx 留 HTTP 503。此时真实页面运行不足 5 分钟，口径覆盖未确认，首层仍显示「未知／未采集」。可见性、已记录读面、频率独立提示和错误摘要截断另由现有接口边界夹具通过。 |
| G-CAND-263 明暗与原件同类视觉 | dashboard-shell.spec.js:163 的亮/暗主题和与冻结原件相符的取值用例通过。冻结 prepareStyle:63 有 6px 圆角，customStyle:66 有 8px 间距、明暗边框色及浅蓝灰表面，主题块 1354–1366 确认明暗主色与强调色。当前 S04 取 shell tokens 并随真实全局主题切换。未定精确规格仍按原件适用范围保留。 |

## 差异及后续范围

### 已复现产品差异 · G-CAND-227、232

G-CAND-227（原件 1409–1412）要求端口卡保留最后可信历史数值、最后更新时间与过期标记。G-CAND-232（1439–1442）要求当前状态缺证时仍保留这些历史数值及时间。G-CAND-228（1415–1418）要求本次运行统计不混入重启前的历史。这三段可同时成立，留存的旧数值应明确为历史。

同一真实服务先前启动后，向独立 SQLite 写入一个窗口起点之前的真实记录形状，再在近 5 分钟写入 200、503。仅测试子进程的可测试时钟被快进 310 秒，用于形成可核实的五分钟观测覆盖。真实 GET 与真实页面显示 `covered=true`、成功 1、5xx 1，详情本次运行成功 2。关闭这一测试实例，使用同一临时 SQLite 重新启动并重载 S04。未写入新的 7911 观测，原来的三个记录仍可读。重启后 API 返回 `stale=true`，`lastUpdateAt` 保持相同，本次运行计数正确归零，卡片历史数值全部消失，位置换成「未知／未采集（近5分钟）」。见 `s04-acceptance-r1-window-restart.log` 与 `s04-acceptance-r1-window-before-restart.png`、`s04-acceptance-r1-window-after-restart.png`。探针退出 0 表示复现过程完成，结果键 `RESTALE_WINDOW_VISIBLE_VALUES false` 为验收红态。

调用链是 `src/server/main.js:306–315` 组合端口观察器，经 `src/server/http/routes.js:195–201` 与 `src/server/crawl/routes.js:15–17` 返回 GET。 `src/server/crawl/port-observer.js:273–295` 仅读本次运行全量及每口最近一条历史行。`src/server/crawl/port-observer-query.js:34–55,269–297` 对窗口先限定本次运行，历史侧只有时间/节点事实流入视图，当前返回形态没有上一可信窗口汇总。`src/web/dashboard/PortMonitorPage.vue:89–100` 消费视图，`src/web/dashboard/PortCard.vue:23,43–55` 同时呈现过期标记与未知文案。现有陈旧测试只断言 stale 与时间等单个字段，未还原一份曾经可靠的窗口再重启。本发现交主控按 G-CAND-227 对应 seq 219 和 G-CAND-232 对应 seq 224 登记整改，按 G-CAND-228 对应 seq 220 同步回归本次运行与历史口径边界。

### 后发裁决 · 全局画师入口

G-CAND-117（原件 711 起）、G-CAND-478（4102 起）、G-CAND-479（4112 起）的旧区域字面是七项都放右边。2026-12-03 用户 R-13 明确要求左侧保留 ≡ 和页数信息（`artifacts/B12/rulings.md:302–305`）。`artifacts/closing-4/ui-align-report.md:14–31` 记录 R-13 顶栏和截图，`artifacts/closing-31/review.md:49` 独立确认左侧 ≡ 承载画师并与 R-13 界面一致。本轮实点左 ≡ 打开画师面板，唯一同名按钮计数 1。右区六项狭宽 410px 时同一行，按钮条宽 208、内容宽 260，横向滚动 52px，文档视口宽与横向内容宽均为 410。见 `s04-acceptance-r1-live.log` 的 R13_ARTISTS、LAYOUT、G479_RIGHT_GROUP、R13_NARROW 与对应 PNG。调用链 `TopBarInfo.vue:2–6` → `TopBar.vue:18,165` → `store.js:98–100` → `App.vue:26,121–123`。

按当前用户的裁决优先级，对 G117/G478/G479 仅采用 R-13 覆盖画师入口的物理分区。其余合法功能数、入口从左到右的相对顺序、下载紧邻 S04、单条顶栏与右快捷区局部横向滚动仍成立。R-13 没有授权在右侧增加第二个画师入口。右六的观察属于现场事实，本轮不列为待改项。

### 复跑文件

`s04-acceptance-r1-fixture-source.log` 保存本轮五份临时夹具源。将各段写到新建的系统临时目录（包含当前 src、package.json、vite.config.js 及指向当前 node_modules 的依赖目录），在该目录执行 `node node_modules/vite/bin/vite.js build`。Playwright 配置以文件 URL 指向当前仓库的 playwright.config.js。启动前从测试进程删除 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY、NODE_USE_ENV_PROXY、R275_CREDENTIAL_KEY；将 NODE_OPTIONS 设为 `--require "<临时目录>/loopback-only.cjs"`。S04_REPO 为当前仓库根，S04_ISOLATED 为新建临时目录。给已有 Playwright 配置提供 R275_DATA_DIR、R275_LIBRARY_ROOT、R275_PLATFORM_BASE_URL 和 R275_E2E_SCREENSHOTS 指向隔离根、回环和证据路径。将 S04_EVIDENCE 设为获准证据目录，依次运行 `node <临时目录>/s04-live-probe.mjs` 与 `node <临时目录>/s04-window-restart.mjs`。每个探针自行选取新建临时数据库目录，依次独占回环端口 15199 并在结束关闭自己的实例。实机日志无拦截到的外部浏览器请求、无 Node 回环守卫拒绝、无页面异常。

G-CAND-266 暂按存在实际差异交回主控。保留 OPEN_DEFERRED 及终局矩阵状态。

## 最高要求 2—5

2. 模块化。本单无源码、用例、接口、继承或全局状态修改。使用既有应用入口、端口读面与 Playwright 用例，补充夹具位于临时目录。
3. 禁止补丁套补丁。未改产品路径。仅隔离进程网络与测试子进程时钟，真实数据读面和 Vue 渲染原样执行。
4. 禁止给不存在的东西加判定、校验。没有添加产品公开面、产品校验或重复判定。
5. 必须留下良好的修改空间。取证未改写规则、源码、账目或候选。结束状态见 s04-acceptance-r1-after.log，HEAD 和矩阵 SHA-256 与开始一致，src/tests 状态为空。

S04_ACCEPTANCE_R1: REMEDIATION_NEEDED
