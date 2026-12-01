SECOND_REVIEW_FULL: FAIL/6

# B12 M1 独立全量二审

候选指纹 `FILE=1258 BYTES=89903 SHA=79686bb8860437b3f111c07cbe00db9b7e64515622de759b4a71b0ac8a6c8aa1`。独立核对原件、候选和运行输出。

## S1 账目

`fill.json` 与 `rule-table.md` 均覆盖连续 seq 829—990，共 162 行。独立解析逐行比对 ID、实现位置、计划、证据、状态，结果 `field_conflicts=[]`，两载体均为已实现 160、待依赖 2、待填 0。依赖键仅 830、842，均指向 `@B02`。官方校验器结果见 S5；状态是否有对应义务证据另见 S2—S4。

## S2 十五行抽样

按三段各选五行，兼顾正向流程和禁项。

- A（829—879）采 829、839、847、862、878。
- B（880—930）采 891、907、909、916、930。
- C（931—990）采 934、945、951、971、988。

### A 段

| seq | 现行义务及证据核对 | 登记用例复跑 |
|---|---|---|
| 829 / PF-001 | 强/弱证据由 `binding.js:12–15,156–167` 分流，人工结论优先由 `:84–113` 保证。537/538 的用例按名称找到，实际位于 `binding.test.js:22,51`。账面 `binding.js:253` 落到账户恢复，另两处证据说明仍可定位强证据策略。 | 13/13 |
| 839 / PF-011 | 实际统一发起为 `platform/routes.js:62–67` → `accounts/login.js:21–34,108–129`。504 的 P 登录用例真实调用该路由，使用本地替身来源。账目 `rule-table.md:22` 却把 P 验证锚在 Y 作品适配器首行和会话存储。记 F-03。 | 9/9 |
| 847 / PF-019 | `783-background-drain.test.js:5` 核自动后台排空后开始运行。补源进度页的缺席另由 `tests/unit/b11/1107-no-manual-supplement.test.mjs:73–79` 核真实界面路由与仪表盘标签，两头证据均已复跑。 | 1/1，补充用例通过 |
| 862 / PF-034 | `crawl/startup.js:9–18` 在启动登记增量轮，`server/main.js:403,407` 为生产调用面。账目现有测试只核任务排序、重复触发、重试和分栏偏好恢复。未验证无每天定时的新全局轮，一条以启动轮为正对照的测试另见 `tests/integration/crawl/rounds.test.js:145–146`。记 F-03。 | 6/6 |
| 878 / PF-050 | `platform/failure.js:38–45` 产出登录、403 和传输故障的不同标签，`account-health/faults.js:22–28` 只在可信主页失效时立主待办。账面 unit 探针把登录、403、传输错误全断言为 `temporary`，待办用例只核 404 与不确定故障，未核这些不同标签及各自消费链。记 F-03。 | 22/22 |

### B 段

下列五行的 `loc/ev` 与义务均错配，按同一根因计 F-01。实际义务取自 `PF_CURRENT.json` 的对应 ID。

| seq | 现行义务 | 账实核对 |
|---|---|---|
| 891 / PF-063 | 详情点击来源作品 ID 打开原站 | `rule-table.md:74` 指向旋转按钮和旋转用例。外链义务在账目无对应证据。 |
| 907 / PF-079 | 满足拥有与人工确认规则时手动重下 | `rule-table.md:90` 指向徽标与逐卡状态用例，未证明重下。 |
| 909 / PF-081 | 撤销新增的跨浏览器标签页状态专门同步 | `rule-table.md:92` 指向下载动作与无会话终止用例，未观测标签页同步出面。 |
| 916 / PF-088 | 撤销按源站标签额外屏蔽成人内容 | `rule-table.md:99` 指向跨图切换、浏览锚点和两个预览用例。 |
| 930 / PF-102 | 新版自有备份可恢复、可预览 | `rule-table.md:113` 指向前端错误报告、日志路由、权限字段测试等诊断出面。 |

**F-01 · 账实错配。** `inv-B.md:9–59` 的 51 条 seq 880—930 使用 PF-049—099，账本与现行原件为 PF-052—102。`rg -n '^\| (880|891|930) \|' artifacts/B12/inv-B.md` 与 `rg -n '^\| \d+ \| (880|891|930) \|' artifacts/B12/rule-table.md` 可并排复核。以 891 为例，盘点回填的 PF-060 旋转语义与原件 PF-063 外链语义的落点、测试不同。以 PF ID 重建回填映射后逐行核 `loc/ev`，同轮核对受到影响的守卫，尤其是 S3 的 918—920。

登记的 Node 证据已独立运行。891 的旋转单测 2/2，907 的状态投影 9/9，909 的下载单测 6/6，930 的诊断相关单测与集成 4/4。916 的两条是浏览器用例。

### C 段

| seq | 现行义务及证据核对 | 登记用例复跑 |
|---|---|---|
| 934 / PF-106 | `exit-flow.js:34` → 生命周期路由 → `accounts/browser.js` 所持自有进程。真实退出端点及受控窗口替身分别验证了失败保持、重试关闭和既有进程责任边界。 | Node 17/17 |
| 945 / PF-117 | `human-actions.js:39` 为停用和正常动作，`NotificationSidebar.vue:134` 不是已归档账号复查的入口。1045 观察的是永久注销后的待归档确认；`SourceManagerModal.vue:26–41` 提供归档状态与手动恢复，但所列证据没有核人工停用后的已归档复查，恢复探针也没有生产接线。见 F-04。 | Node 15/15 |
| 951 / FS003 | `panel-selection.js:6,11,21` 对当前筛选集生成选择、连选并逐条发送，`identity/repository.js:243–251` 是真实保存层。已核 unit 的筛选集、闭区间、写失败；浏览器文件覆盖 Ctrl+A、Shift、Ctrl 和失败后持久态。原件 FS003 是画师选择、多选及筛选。 | Node 3/3 |
| 971 / FS023 | `cover/generator.js`、普通封面 cache、高清预览 cache 承担保留部分。账目同时使用直接证明存在按画师手动清理的 743 守卫，和 FS023 的撤销叙述方向相反。与同包 GM 规则冲突，见 F-06。 | Node 16/16 |
| 988 / FS040 | `TopBar.vue:180–181,194–196` 是主题与整页全屏的触发，`theme-state.js:17,31,43` 承担读、写、渲染；用例观察主题切换和持久化、全屏与语言入口。原件仍列 UI-08 具体主题色板和可访问性未决，应保留这一原件状态。 | 库内主题和顶栏单测补跑 8/8，浏览器受环境阻断 |

登记浏览器文件以 `node node_modules/@playwright/test/cli.js test --config=b12-edge.config.mjs --list <7 个登记文件>` 收集，exit 0，38 tests in 7 files。实际执行时，Chrome 在 891 组的浏览器启动阶段报 `DevTools remote debugging requires a non-default data directory`，虽已传入隔离 profile。换 Edge 并使用独立临时 profile、按原测试夹具起本地服务，951、988 的五项仍在浏览器启动阶段同样失败，其断言未执行。该环境限制单独记录，未计为义务缺陷。复跑日志见 `sample-<seq>.log`、`browser-list.log`、`chrome-891.log`、`edge-951-988.log` 和 `node-theme-topbar.log`。

## S3 十八条守卫

以下按现行义务核对守卫语义。定向退出码和计数见 S5。

| seq | 独立查到的观测面与判定 |
|---|---|
| 832 | `832-…test.mjs:39–50` 使用扫描器、迁移后的库和真实原图，核对整目录更名后文件名及字节。用例标题说不搬到新目录，实际断言旧目录移除且原图在新目录。执行路径是 `renamer.js:124–140` 的日常改名，重建数据库的原图路径保护另需相应证据。 |
| 833 | `833-…test.mjs:25–47` 的前置负例只发送 `other_note`。D 分支 `:50–70` 在空证据事项上直接 `confirm`，且断言结案。P 分支的正例带证据，未覆盖空证据直接确认。实参和真实写入路径见 F-02。 |
| 835 | `835-…test.mjs` 运行真实 `/api/identify`，UID 获候选，回环作品 URL 落入不确定且库不新增绑定。它对假 origin 单独调用 `parseHomepageUrl`，HTTP 拒绝覆盖的是未知域名分支。原件 PF-007 的 NO_GRILL 状态另见判据核对。 |
| 837 | `837-…test.mjs` 写入合成密文并经真路由读取账号，断言 200 与输出的 UID、昵称、平台，响应不得呈现密文与敏感字段；组件模板另核绑定。仓库白名单落在 `src/server/platform/routes.js:24` 起。 |
| 841 | `841-…test.mjs` 枚举真实路由，端点全集中的登录面是通用 POST 与流程 GET，可证明所测路由没有独立 Y 入口。HTTP 的 Y=400/P=200 由替身 `startLogin` 决定，生产 P/D 收口需要直接看 `accounts/login.js`。 |

| seq | 独立查到的观测面与判定 |
|---|---|
| 846 | `846-…test.mjs` 真实注册审核路由并请求 404，断言该域无补源端点。它既未枚举应用组合后的路由，也未观察画师页面按钮。 |
| 851 | `851-…test.mjs` 使用真审核与真库，观察未知专用 kind 返回 400、普通冲突确认为人工关单且未写归属。它没有执行施工说明声称的普通归属确认 409；真实 `work_coop` 支路应查它的语义。 |
| 854 | `854-…test.mjs` 真 HTTP 提交备注并观察内容、open、计数与未写归属。实现是 `review.js:96,118–129` 与真实决策路由。 |
| 861 | `861-…test.mjs` 真实抓取路由对新轮入口返回 404，正对照为实际登记的 rescan 路由。临时文件清理见 S5。 |
| 875 | `875-…test.mjs` 迁移真实库、以空夹具出料，只在 `GET /api/waterfall` 断言数组类型、page=1、整数 version 与 DB 文件存在。未种入任何卡片、未请求后续页、未观察先后顺序。参见 F-03。 |

| seq | 独立查到的观测面与判定 |
|---|---|
| 881 | 实际 PF-053 是同画师相似度比较及聚簇。测试调用真实比较器，但对同一图片既接受 match 也接受 no_match，随后自行写入一个与判定无关的单例簇。能证明仓库写读，无法证明比较结果形成正确的同画师簇。见 F-03，计划字段错配归 F-01。 |
| 882 | 实际 PF-054 是同作品多页状态隔离。真实仓库建了两个不同页的任务，但两页均在途；徽标的有、无通过手填 `downloadState` 得到。未让一页状态变化并观察另一页的真实状态投影。见 F-03，计划字段错配归 F-01。 |
| 883 | 实际 PF-055 是封面优先复用已确认对应的本地原图。真实 fetcher 使用已解析 `relPath` 与合成原图，输出 webp、远端调用 0，证明已供给本地原图的复用分支；文件未验证生产侧如何确认对应关系。计划字段错配归 F-01。 |
| 888 | 实际 PF-060 是详情旋转 +90°。测试执行的是换图、按键、高清 URL，旋转处只查两段源码正则。未通过实际详情事件观测角度递增与两处入口同源。见 F-03，计划字段错配归 F-01。 |
| 913 | 实际 PF-085 包括跨图与返回位置。测试覆盖真实序列定位、首尾和缩放限制，未单独验证关闭详情后的页面位置。见 F-03，计划字段错配归 F-01。 |

| seq | 独立查到的观测面与判定 |
|---|---|
| 918 | PF-090 是画师列表键盘批量勾选和快速定位。测试枚举八条瀑布流路由，只观察自动切流缺席（PF-087，实际 seq 915）。F-01 的功能错配。 |
| 919 | PF-091 是出错保留当前内容。测试语义落回正确 PF，但只在空快照上对比前后元素数量，未测已有内容、前端保留或真实错误链。见 F-03，计划字段错配归 F-01。 |
| 920 | PF-092 是图片右键操作后的提示位置，原件标 NO_GRILL。测试观测筛选控件和瀑布流路由，对应 PF-089（实际 seq 917）。见 F-01、F-05。 |

846 可由既有 `tests/unit/b11/1107-no-manual-supplement.test.mjs:17–25` 补足真实前端与跨域注册面。851 的 `work_coop` 进入 `review.js:153–156` 时已明确收到了人工 confirm，承担人工归属裁决。841 生产路由 `platform/routes.js:62–67` 委派登录表，`accounts/login.js:21–68,108–114` 只有 P、D。

逐锚读取后，881 的比较器与簇仓、882 的仓储与徽标、883 的本地读取以及 913 的序列函数均在所引位置。以下锚点需要补正。

- 837 的 `platform/routes.js:24` 是 GET 描述符，真正的账号状态投影在 `:25–28`。当前响应包括身份三字段和 `loginState`。
- 861 的 `crawl/routes.js:24` 是返回路由数组，实质重扫注册和调用位于 `:26–43`。
- 888 的 `PreviewImage.vue:49` 只消费角度，+90° 由 `PreviewDialog.vue:143` 调用 `rotation-model.js:24`。登记的 `preview-model.js:9,21,41` 实现导航。
- 919 的 `view.js:52` 是 `buildView` 函数签名，失配拒绝位于 `snapshot.js:66` 起。920 的 `filter.js:13` 是黑名单处理，其他落点也是筛选，与本 seq 的提示位置无关。

## S4 待依赖

两行依赖点均成立。

| seq | 原件、已交付与阻塞 |
|---|---|
| 830 / PF-002 → @B02 | `G_CURRENT_EFFECTIVE_CLEAN.json:21–28` 的 G-CAND-03 要求对已经核验并保存的来源账号直接打开对应主页。画师行现有挂载 `ArtistRow.vue:47–48` → `SourceButtons.vue:9–26` 已出料，模板无 href。服务器 `artist-panel/query.js:6–7` 指明账号记录缺权威主页字段；`platform/profile.js:13–15,22–32` 的探活构造、反解无法充当已核验并保存的 URL。勾选表工作副本第 4 行已有 B02 登记。 |
| 842 / PF-014 → @B02 | `FS_CURRENT_EFFECTIVE.json:53–54` 的 S02-C 正式启用前须验 403 可用性，`BATCH_PLAN.csv:10` 将 G-CAND-09 归 B02。`adapters/konachan.js:10–13` 已接 `.com` 协议，`009_platform.sql:68–71` 的 K 为 `pending_verification`，`adapters/registry.js:81–114,136–137` 只有逐阶段验收全过才启用。当前独立登录表 `accounts/login.js:21–68` 仅 P、D；状态与账号链缺口明确。本次只验候选的本地配置与验收门控。账面扫描器前缀有误，实际文件为 `tools/scan-konachan-net.mjs`。 |

## S5 串行运行门禁

隔离副本 `D:/tmp/r275-b12-second-79686bb8/candidate`，Node `v24.21.0`。源码、测试、工具、规则账按文件 SHA-256 比对，B12 双账按整文件哈希比对，均与原候选一致。日志位于隔离根下 `logs/`，逐命令退出码在 `gate-results.jsonl`。进程使用单独的临时目录和用户目录，Node 出网护栏仅放行回环。部分测试内写死 `/tmp/r275-b12-*.db`，在 Windows 解析至 `D:/tmp/`，详情见观察。

| 门禁 | 命令及实际结果 |
|---|---|
| Node 全量 | `node --test --test-concurrency=1 --test-reporter=tap`，exit 0，2262 tests / 2261 pass / 0 fail / 1 skip / 0 cancelled。 |
| Vite 构建 | `node node_modules/vite/bin/vite.js build`，exit 0，`743 modules transformed`，`built in 15.25s`，有 chunk 大小提示。 |
| 20 KB 体积 | `src/`、`tests/` 按 hook 的 12 个后缀及生成物排除规则扫描，`SCANNED=1221 CODE_COUNT=0`，最大 `tests/integration/misc-search/526-batch-persist.test.js` 为 19912 B。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip`，exit 0，`PASS_PACKAGE_CHECKS_ONLY`，files=102、G=536、nonG=572、zip_compared=true。 |
| 批次计划 | `node tools/verify-batch-plan.mjs`，exit 0，`PASS V1–V7`。 |
| 排期 | `node tools/verify-schedule.mjs`，exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| B12 规则表 | `node tools/verify-batch-table.mjs B12`，exit 0，`统计：已实现 160 / 待依赖 2`，末行 `PASS BATCH-TABLE B12`。 |
| 读者校验 | `node tools/verify-readers.mjs`，exit 0，`PASS ZERO-READER keys=1743`。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,833,835,837,841,846,851,854,861,875,881,882,883,888,913,918,919,920 --out ../contract-snapshot.json`，exit 0，`SNAPSHOT modules=434 seq=245/18 missing=0 state=19`。 |
| 定向守卫 | `node --test --test-concurrency=1 --test-reporter=tap` 加 `tests/unit/b12` 与 `tests/integration/b12` 的 18 份测试文件，exit 0，19 pass / 0 fail。命名前缀齐全，义务对齐见 S3。 |

交叉验证另运行 875、743、B11 的 1107、抓取轮次、白名单和适配器登记六个文件，共 16 pass / 0 fail，日志 `logs/audit-crosscheck.log`。

**restore 复核。** 串行全量中的 restore 子项通过，中间的 `restore_invalid` 是 773 恢复失败回退用例的预期日志，该用例通过。随后执行三轮 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/restore/799-pending-nonblocking.test.js tests/integration/restore/809-restore-composite-download.test.js`，每轮 6 pass / 0 fail。未复现所报偶发。两条失败现象有同一个可达的测试等待漏洞。`tests/integration/restore/_fixture.js:24–26` 轮询 800 个 `setImmediate` 后无论条件是否成立都返回，直接调用已实测 `{"checks":800,"condition":false,"returnResolved":true}`（`logs/restore-wait-bound.log`）。799 在 `tests/integration/restore/799-pending-nonblocking.test.js:125–126` 承接这个返回后就读取待确认，任务仍在办时 `src/server/restore/pending.js:54–65` 会隐藏条目。809 在 `tests/integration/restore/809-restore-composite-download.test.js:31–38` 只等待受理和队列字段，夹具 `_fixture.js:103–107` 沿用有限轮询后直接关库，此时 `download/runner.js:86–98,118–122` 的后台路径可能仍在 I/O 后继续访问库。独立运行确认等待条件可提前返回，对原失败作夹具时序归因。

## S6 结构与基线

基线使用 B10 收口留存副本 `D:/tmp/b10-m3-second-9a196e48/candidate`，重跑 `node D:/tmp/b05-fp.cjs` 得 `FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`，与 `artifacts/B10/stage1-closeout.md:6` 一致。按相对路径和 SHA-256 比较全部文件，`src_total=474 delta=0`。测试差异 35 个，含 18 个 B12 文件和 17 个 B11 文件，既有测试字节一致。

| 项 | 核对 |
|---|---|
| 接口和方向 | B12 测试引用实际公开路由工厂、领域工厂、组件和测试夹具的导出。运行依赖继续为装配 → 路由 → 审核或抓取、瀑布流域 → 仓储；前端调用状态、角度和预览模块公开面。B12 未改变生产模块依赖。 |
| 单一职责 | 拿掉备注审核动作，854 的 HTTP 回包、待核计数、备注存储断言一同失效。拿掉瀑布流冻结视图，919 的首屏、失配和旧快照读回一同失效。888 内部序列、按键意图与高清地址断言不随旋转功能消失，归入该测试取证不足的 F-03。 |
| 函数组合 | B12 18 份新增文件无 `extends`，测试装配用工厂与函数注入。 |
| 状态 | `@state-holder` 快照 19 个，`src/` 的定义与读写方和 B10 字节一致。新增测试状态在用例或夹具闭包内。基线中 `theme-state.js:8–9`、`exit-flow.js:7` 的持有者已有 `ledger/legacy-audit.md:131–132` 登记，源码注解仍缺，属零源码差异下的存量观察。 |
| 体积 | `CODE_COUNT=0`，见 S5。 |

## 问题与结论

F-01 见 S2 B 段。以下各项按根因计数。

**F-02 · seq 833 的明确证据闸未成立。** `PF_CURRENT.json` PF-005 要求人工批准且有明确证据。`attribution/routes.js:41–46` → `review.js:96,132–162` → `confirm.js:83–93,159–173`，确认证据为空的事项仍可直接写入。隔离副本中执行 `node --test --test-concurrency=1 --test-reporter=tap b12-audit-probe.mjs`，两个真实回环请求分别为 `account_ownership` 与 `artist_label`，结果均为 `initialEvidence=[] status=200 outcome=resolved applied=true`。探针查实际账号绑定／作品主归属写入，日志 `logs/probe-833.log`。现有守卫把 `other_note` 当缺证据时的确认负例，标签分支实际断言空证据确认成功。

**F-03 · 登记用例遗漏相应义务段。** 代表性可复现证据为 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/875-visible-first-fill.test.mjs`，单项在定向守卫中为 `ok`，但 `875-visible-first-fill.test.mjs:22–34,42–54` 的夹具返回空画师与库记录，测试在唯一 HTTP 请求上断言数组类型和 DB 文件存在，没有卡片、后续页或先后观测。`881-same-artist-similarity-clusters.test.mjs:23–44` 接受相反结果并手填簇，`882-multi-page-status-isolation.test.mjs:30–37` 手填徽标状态，`888-preview-detail-rotates.test.mjs:9–18` 只正则匹配旋转源码，`913-cross-image-navigation-preserves-position.test.mjs:13–18` 未返回到瀑布流，`919-error-keeps-current-content.test.mjs:26–32` 比较空快照长度。S2 A 段的 839、862、878 也有同类锚点或断言缺口。复跑时这些探针为绿，不能从绿灯推出被遗漏的行为，修复以现有生产出面和已有强证据为依据。

**F-04 · seq 945 使用永久注销待归档证据替代人工停用后的归档及复查。** `artifacts/B12/rule-table.md:128` 的两个用例独立复跑为 15/15，其中 `1045-pending-archive-entry.test.js:8–39` 把来源账号通过 PATCH 送入 `pending_archive`，`account-health/actions.test.js:9–32` 验的是健康状态停用与正常。`NotificationSidebar.vue:262` 打开 `ArchivePendingDialog.vue:5–19` 的待处理注销账号确认。`rg -n 'checkArchivedAccounts' src tests` 仅得到 `probe-runner.js:100,125` 的定义和导出及 `runner-core.test.js:163` 的测试调用，所指复查未见生产调用。候选其他手动恢复动作见 S2 C 段。

**F-05 · 未决状态被闭合。** `ledger/BATCH_PLAN.md:259` 和 `ledger/SCHEDULE.md:50` 要求 PF NO_GRILL 保持未决。对照现行原件、同 seq 账目原文与状态，`835,857,865,870,894,896,906,920,946,948` 的原文均为 NO_GRILL，`fill.json` 和 `rule-table.md` 却均写已实现。可用 `rg -n 'status: NO_GRILL' artifacts/B12/rule-table.md` 复现 10 行及其末列，如 `rule-table.md:103` 的 920 还明示用户暂缓 UI 审查。保留现状验证结果与原件未决标记，避免把运行现状当裁决。

**F-06 · seq 971 的撤销段与实际出面冲突。** `FS_CURRENT_EFFECTIVE.json:129–133` 的 FS023 明写手动普通封面清理已按后发 Locked 撤销，而 `rule-table.md:154` 的 743 证据明确要求手动清理可用。可运行对照是 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/cover/743-purge-artist-only.test.js`，该文件两项通过，并观测 `CardContextMenu.vue:21–23,82–83` → `cover-api.js:38` → `cover/routes.js:47–53` 实际出面。现行包 `GM_F09.json` 的 GM-139、149、229、313 同时写按画师手动清理。当前记录仅可确认行为存在与原件冲突，需要指出适用裁决后才能判撤销段，账目目前无此取舍。

**观察。** 829 的 537/538 已以用例名重定位，非唯一锚点的补正见 S2。守卫 861、881、882、918、919 共有写死 `/tmp/r275-b12-*.db` 且 ESM 清理里调用未导入的 `require` 的现象，例如 861 用例第 12–19 行。固定文件留在 `D:/tmp`，二次运行不足以保证全新库。验证发现路径已在测试脚本写死，独立数据目录其余使用隔离根。restore 观察和测试证据见 S5。

通过项计 S1 的三方计数一致性、S4 的两条归属、S5 的指定串行门禁、S6 的 B12 变更范围及 B10 源码校验，共四项。S2 和 S3 的义务证据有阻断，F-05 另按项目未决规则计入问题池。F-01 至 F-06 共六个阻断，B12 M1 未过二审终局闸。

B12_M1_SECOND: PASS 4 / FAIL 6
