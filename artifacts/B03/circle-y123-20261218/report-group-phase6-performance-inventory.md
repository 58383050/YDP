# B03 · 第6阶段｜性能与最终验收前置调研

**任务**：只读现状查证与前置调研，不实施整改、不跑测试/构建/门禁、不启动服务、不接触生产库与凭据、不检查其他后台任务。本报告只写 `artifacts/B03/circle-y123-20261218/report-group-phase6-performance-inventory.md`。

**基线**：代码 HEAD `7562eb7`（`git log -3 --oneline`）；工作树存在大量并行任务未提交改动（身份/备份/下载/瀑布流仓储/640 启动用例等），本单未暂存、未清理、未改动任何其他文件。所有"当前实况"指工作树现状，不等于已装载生产版本；`pending-user-requirements-20261219.md` 已明确"不能用未提交或构建成功判断服务已装载"。

**口径**：以下"用户目标/当前实况/代码位置与直接调用方/原始规则/现有测试与冲突/须保留断言/新增场景/可执行测试入口"逐项给出。技术结论与真正未决的业务问题分开标注。UI 项按原件完整提取相关构件参数、属性、类名及外层样式/主题。

---

## 0. 总览：本阶段五条主线与现状一句话

| 主线 | 一句话现状 | 真正未决 |
|---|---|---|
| 快启动/桌面首屏 | astra 快启动改动已在工作树，隔离 7/7 绿，但当前工作树 640 全量运行在首个下载处失败（`source_deferred`） | 需用户裁定 640 失败归属（快启动改动 vs 549 身份改动）并授权整改 |
| 站点调度与限流 | 调度按"站点×端口"独立计槽，G/R34 共口不互阻，历史实机显示 Y 有队列低利用、B 有积压、Tumblr 历史 429 | 需新实例按 `docs/site-rate-limits.md` 逐口核算利用率，历史数据不能当当前通过 |
| 封面/预览/详情/下载优先级 | 实现分层完整（visible>imminent>rest；详情最高优先 LIFO；下载本地命中优先），有定向用例 | 历史实机吞吐不足，需与调度主线一起在新实例验证 |
| 全量回归与结构门禁 | 既有门禁报告 34 失败（17 本轮 549 / 7 环境 proxy / 10 基线既有），四条结构校验器 PASS，构建 PASS | 失败须逐项有结论并处理，未通过不得登记完成 |
| T+0/5/10/15 实机取证 | 取证入口、快照脚本与单次 group 检查规则齐备，依赖真实快捷方式启动与全仓门禁并行 | 待构建完成后由主控按裁定执行，本单不采样 |

**本单边界声明**：全程仅静态/历史证据研究。未运行 `node --test`、`npm run build`、四条校验器、20 KB 扫描、`git diff --check`，未启动服务或浏览器，未访问 `.data` 生产库、账号、Cookie 或图片，未派发任何席位，未改动产品代码与测试。

---

## 1. 快启动与真实桌面首屏

### 1.1 用户目标
- 双击真实桌面「启动瀑布流」后，几秒内卡片、可见封面、滚动和基本操作可用（`pending-user-requirements-20261219.md:85`）。
- 复用现有快启动 astra 改动与阶段证据，补真实生产首屏计时和性能瓶颈核验。

### 1.2 当前实况（工作树，未提交）
- 快启动改动已落在工作树：`启动R275.bat`、`src/server/db-bootstrap.js`、`src/server/main.js`、`src/server/cover/cache.js`、`src/server/cover/generator.js`、`src/server/crawl/port-observer.js`、`src/server/crawl/port-history.js`（`git status --short`）。
- 实现要点（据 `report-astra-fast-start.md`、`report-astra-fast-start-r3.md`）：
  - `启动R275.bat:33-54` `currentBuild()` 复用新鲜构建物，缺件或前端输入较新才 `npm run build`；`启动R275.bat:56-110` 以 `--desktop` 起服务，等 IPC 通知绑定地址后拉首页，30 秒超时兜底（`:84`）。
  - `src/server/db-bootstrap.js:74` 桌面同版无恢复时走检查期读面，主连接 `query_only`，独立工作线程跑完整 `PRAGMA quick_check`，要求唯一 `ok` 且主连接 `data_version` 未变；校验通过前不启动日备/图库扫描/抓取/续跑等写任务（`src/server/main.js:488` 之后）。
  - `src/server/main.js:127/:183` 检查期开放主题、画师面板、瀑布流等读路由，健康为 `checking`、写口 503；`:477` 复用同一端口与冻结快照接完整路由，保持 viewId/version/SSE，退出排空计入检查期请求，正常模式接管后才起网络任务。
  - `src/server/cover/cache.js:47/:54/:106` 按需读盘、按键查成员、在途旧读取失效；`src/server/cover/generator.js:19/:285` 共用整图解码校验、后台每批 48 项让出事件循环。
  - 历史瓶颈拆分（`report-astra-fast-start.md`）：`src/server/crawl/port-observation-repository.js:72` 的 `portObservationCollections()` 在 100003 条观测夹具上 355.6 ms，是启动同步段最慢项；`src/server/waterfall/repository.js` 的 `previewFacts` 默认跨轮 `listReleased().find(...)`，与静态流共享事件循环。生产 12.1 秒内各项确切占比无独立分段证据。

### 1.3 代码位置与直接调用方
- 启动装配：`src/server/main.js` → `src/server/db-bootstrap.js`、`src/server/http/routes.js`、`src/server/wiring/`。
- 真实桌面入口：`启动R275.bat`（用户双击）→ `node src/server/main.js --desktop`。
- 封面按需读：`src/server/cover/cache.js`、`src/server/cover/generator.js`、`src/server/cover/fetcher.js`。
- 首屏查询：`src/server/waterfall/repository.js`。

### 1.4 原始规则/seq
- seq 640（桌面冷启与首屏阅读）。`ledger/BATCH_PLAN.csv:641` 对应 GM-016「首次收录新画师默认勾选」、GM-148「保留旧版瀑布流启动与预填充行为，不另增画师全部数据加载完才打开的阻塞流程；最终从 A 改 C」。

### 1.5 现有测试与最新预期冲突
- **640 全量当前失败**：`tests/integration/library/640-fast-start.test.mjs:127`（主用例）在首个下载处失败。`:165-169` 发 `api/download/request`，`:169` 断言 `result.created === true`，实际返回 `{accepted:true, created:false, reason:'source_deferred'}`，下载被挂起而非建单。
- 失败调用链（已核对代码）：
  `src/server/download/service.js:281-304` `requestCard` → `:253-276` `runAdmission` → `src/server/download/card-resolver.js:134-141` `resolveCard`（`creditOwner?.()` 返回 `{deferred:true}` 时直接返回 deferred）→ `src/server/identity/credit-import.js:58-92` `creditOwner`。当标签事实缺失或读取失败时（`credit-import.js:65` `if (!facts) return { deferred: true }`，或 `:74/:83/:87/:92` 各 deferred 分支），`creditOwner` 返回 deferred，下载被 `src/server/download/deferred-request.js:55-58` `hold` 成 `source_deferred`。
- **冲突本质**：640 夹具（`tests/integration/library/640-scale-fixture.mjs:13-22`）只写入 `artist/work/work_source/work_version/crawl_work`，未写入作品标签事实（`tags`/`tagTypes`/`tagSource`）。旧 `card-resolver`（`git diff` 前的 `creditOwner(found)` 整对象）在无标签时不触发 deferred；新实现改为 `creditOwner?.({ ...found, sources: usable })`（`card-resolver.js:140`），无标签事实时落入 `credit-import.js` 的 deferred 分支，于是下载被挂。
- **这是真实未决问题，需用户裁定归属**：是快启动改动波及（门禁归因 `report-group-gate-circle.md:91` 记为"640 快启动并行改动引起"），还是 549 身份改动（`credit-import.js` 大改，`git diff --stat` 186 行）引入的回归。二者同在工作树，不能由本单判定。

### 1.6 须保留断言 / 负例
- 保留：`640-fast-start.test.mjs:127` 检查期可写（设置 PUT/GET 200）、`connected=true`、通知/下载列表数组、SSE `: connected` 与 `identity-changed`、翻页、封面 320px、`purge-artist` 204、`localOnly=1`、放行后同视图第三页。
- 保留负例：`640-fast-start.test.mjs:179` 损坏库同端口转 `db_corrupt`、业务 GET/POST 404。
- 需保留：下载建单成功时 `created:true`、落盘目录 `Reader/<tier>`、原图字节一致（`:169-172`）——这三条是本阶段性能主线的正向锚点，不能为迁就 deferred 而改断言。

### 1.7 新增场景
- 真实桌面 T+0 首屏可阅读 + 封面/滚动/基本操作的实测计时（不属于单测，归主控实机取证）。
- 640 夹具补作品标签事实，使下载在快启动检查期可建单（若用户裁定归属后授权）。

### 1.8 可执行测试入口
- `node --test tests/integration/library/640-fast-start.test.mjs`（隔离数据目录 + 空闲端口）。
- `node --test --test-concurrency=1 tests/integration/library/640-fast-start.test.mjs tests/integration/backup/773-corrupt-recovery-mode.test.js tests/integration/backup/774-pre-migration-snapshot.test.js`（快启动联合定向，据 r3 报告）。
- 真实首屏：主控双击「启动瀑布流」后按 §7 实机采样（本单不执行）。

---

## 2. 站点调度、共口独立限流与不互阻

### 2.1 用户目标
- G/R34 共口独立调度；不同站点不互相校验/排斥出口 IP（如 P `7914` 与 Twitter `8020` 互不冲突，仅同站点多端口内隔离）。
- 结合端口固定材料核 Y/P/B/Tumblr 等历史积压、429 及低利用率（`pending-user-requirements-20261219.md:86`）。

### 2.2 当前实况（工作树）
- **间隔与限流范围**（`docs/site-rate-limits.md`，固定材料）：P Ajax 1600 ms/口、P 批量图片 1000 ms/口独立时钟；D/Y/S 800 ms/口；G 300 ms/口；R34 1000 ms **全站所有端口合计**；Twitter/DeviantArt 3000 ms；Tumblr/Weibo 2000 ms；Bilibili 1500 ms；12 个一手源 1500 ms。429 优先 Retry-After，缺失/无效冷却 60 秒，不得切出口绕过冷却。
- **实现位置**：
  - `src/server/platform/request-interval.js:4-13` 间隔表；`src/server/platform/limits.js:1-10` P 双时钟阈值。
  - `src/server/platform/request-lanes.js:9-13` 请求时钟按 `[platform, proxy origin, P-binary]` 键控，R34 走全站单时钟（`:10`）。
  - `src/server/platform/site-ports.js:30-33` 调度键 `sitePortKey(source, port)`（站点×端口），`:63-111` `signal()` 授槽；`:89` 就绪时间 `ready = max(route.cooldown, source==='R34' ? rule34Start : route.nextStart)`，`:99-101` 授予后写回 `nextStart`/`rule34Start`。
  - `src/server/platform/site-network.js` 向真实出口传递动态优先级。
- **不互阻**：调度键含 source，G 与 R34 队列/状态分开（`site-ports.js:30-33`），不同站点各按自身 `nextStart` 计时，R34 另用全站 `rule34Start`，互不阻塞。出口 IP 复用由 `src/server/platform/port-pool.js` 与 `src/server/platform/site-ports.js:47-53`（`accountSource`/`usable`）管理，同物理代理不同站点分别计时。

### 2.3 历史实机证据（仅历史，不能当当前通过）
- `artifacts/B05/live-7562eb7-20261217-234019/cross-day-live-review/report-review.md`（PID 79404，窗口 09:14:18–09:19:18）：
  - **Y 四口 0% 且有队列**：`Y/8377/8388/8389/8390` 均 `idle/true`、窗口 0 次、`queued=32`，运行累计有 ok 但窗口无发起（`report-review.md:95-98`）。即有积压但窗口内未发起，属低利用/积压，需新实例核因。
  - **B 站积压**：`BILIBILI/0` 窗口 102 次（51.0%）、`queued=75`，末次发起 `09:17:44.496`，窗口末段约 93.5 s 无发起（`report-review.md:75/:106`）。
  - **P 低利用**：窗口仅 7 次 Ajax、0 次图片，各口 `queued=0`，请求集中在窗口末段（`report-review.md:107`）。
  - **Tumblr 历史 429**：历史 `port_observation` 共 1866 条 429，最后一条 `2026-12-18 00:03`（`report-review.md:40`）；窗口内 Tumblr `7897` idle、0 次。
  - **高利用对照**：ARTSTATION 7897 99.5%、D 7907/7908 各 98.9%、G 7897/8000 各 96.8%、R34 全站 99.0%（`report-review.md:104-159`）。窗口内低于间隔的记录仅 4 条（各差 1 ms）。
  - **缺口**：快照无逐请求排队等待、许可等待、派发延迟等阻塞原因，不能由单快照推断低利用/积压根因（`report-review.md:172`）。

### 2.4 现有测试与最新预期冲突
- **`tests/integration/platform/239-site-isolation.test.mjs:30`（821 共口隔离）**：R34 与 G 共享 `7897` 分别计槽。用例在 R34 得 429 后 `tick(100)` 断言第二个 G 立即起（`:45-46` 期望 `[['G',7897],['G',7897]]`）。
- **冲突**：G 自身 `requestInterval('G')=300 ms`，`site-ports.js:99-101` 授予 G 后写 `route.nextStart = deadline`。第一个 G 起后，同一口第二个 G 须等自身 300 ms 就绪，`tick(100)` 不足以让第二个 G 起。G 与 R34 的队列/状态确实分离（不互阻成立），但 G 自身的每口最小间隔会把同站第二个请求推迟到 100 ms 之外。**此为未决的测试-代码-限流三角冲突，本单只报不修**：是放宽测试预期、还是确认 G 在共口下应共享/复用 R34 之外的独立 300 ms 口窗，需用户裁定。门禁归因 `report-group-gate-circle.md:88` 记为"821 端口隔离问题，未涉及 549 代码"。
- **须保留断言**：`239-site-isolation.test.mjs:17-28`（Twitter 与 P 双向复用同一 IP、同站独占出口）——这是"不同站点不互阻"的核心正向锚，必须保留。
- **新增场景**：G/R34 共口下，R34 429 冷却期间 G 不受影响、G 自身相邻请求遵守 300 ms；多站点共享同一物理出口时各站独立计时不互斥。

### 2.5 可执行测试入口
- `node --test tests/integration/platform/239-site-isolation.test.mjs`
- `node --test tests/integration/platform/821-worker-rate.test.mjs`（D/G/R34 分工人共享起始时钟）
- `node --test tests/unit/platform/821-bilibili-backlog.test.mjs`（B 站退避恢复）
- 逐口利用率实机核算归主控 T+0/5/10/15 采样（本单不执行）。

---

## 3. 封面、预览、详情、下载优先级与实际调度

### 3.1 用户目标
- 核封面、预览、详情和下载优先级及实际调度；对照 `docs/site-rate-limits.md` 与历史实机证据（`pending-user-requirements-20261219.md:86`）。

### 3.2 当前实况
- **封面优先级**：`src/server/cover/generator.js:3/:69-71` 三组队列 `visible > imminent > rest`，`:212-222` 按队列低/高分配 `preview`/`background` 池层；`:246-252` 仅在导入完成且队列非空时排程。视口分组由 `src/web/waterfall/layout-model.js` 的 `viewportGroups/placeColumns/visibleFlags` 计算（`tests/integration/cover/746-visible-priority-and-pool-tier.test.js:25` 的 F01 即验证此分层）。
- **封面取件**：`src/server/cover/fetcher.js:37-113` `withPool` 按 `kind=ajax/image`、`category=detail/cover`、`tier=poolTier` 申请端口池；`:64-74` 无合格端口立即取消转退避、不占死调度槽；`:99-107` 429 结算进池冷却、重试不得早于剩余期限。
- **详情优先级**：`src/server/preview/detail-queue.js:1-20` 当前详情最高优先立即入场，离开详情后未开始的任务进专属 LIFO 队列；`src/server/preview/detail-channel.js:4` 详情通道向池申请。覆盖用例 `tests/integration/preview/95-admission-priority.test.mjs`、`95-detail-admission/95-detail-direct/95-prefetch-promotion/98-detail-lifo` 等。
- **下载优先级**：`src/server/download/service.js:240-304` 意图序号去重、`holdClick`/`runAdmission`、`deferred-request.js` 挂起/释放；本地命中优先（`card-resolver.js:146-147` `place()` 返回 `localComplete`）。
- **后发裁决对齐**：封面占位 + `preview`/预加载最高优先级（AGENTS 开头第 7 条）；详情页仅保留抓取站点本身标签。

### 3.3 UI 原件提取（性能相关构件）
- **`src/web/waterfall/WaterfallCard.vue`**（单卡，外层 `.posts-image-card` `:184-190` `position:relative`、圆角令牌 `--wf-radius`、悬停 `:197-207` `z-index:1` 显隐动作条）：
  - 封面占位：`:13-24` `v-if="coverUrl"` 显示 `data-testid="card-cover"`，`v-else` 渲染同跨度占位 `.post-image-v`，`:24` 失败重试按钮 `.cover-retry`（`:228-240` 绝对居中）。封面占位保持与卡片同跨度，是首屏可读与滚动流畅的关键。
  - 角标体系（同一 `.posts-image-type` 构件，`:241-251` `position:absolute!important`、`top:0;right:0`、遮罩 `--wf-mask`、`backdrop-filter:blur(10px)`）：站点简称 `:32`（`data-testid="card-source"`，右上角）、`.association-badge` `:258-269`（左上角，`below-status` 下移 26px）、`.cluster-badge` `:252-256`（左下角）。
  - 下载状态角标 `.dl-badge` `:285-296`：`position:absolute;top:4px;left:4px;z-index:50`、`pointer-events:none`，浅/深主题用 `--wf-status-*` 令牌。**注意**：`z-index:50` 是门禁记录的"下载角标层级穿透画师面板"待整改项（`pending-user-requirements-20261219.md:106`），本阶段性能主线需一并核实机是否穿透。
  - 主题令牌集中在 `src/web/waterfall/` 的 `tokens.waterfall`（`--wf-card-bg/--wf-radius/--wf-mask/--wf-status-*`），未扩散非原件配色与间距。

### 3.4 现有测试与冲突
- 封面/预览/详情有较完整定向用例（`746-*`、`95-*`、`94-*`、`96-99`、`100/101/1086-1088`），未见与本阶段性能主线直接冲突的断言失败。
- **冲突点在实机而非用例**：历史实机（`B05/1217-six-local/report.md`、`cross-day-live-review/report-review.md`）显示封面/详情吞吐不足、B 站积压、Y 低利用，但旧测试绿态不能证明当前性能通过。需新实例把"优先级实现"与"实际调度吞吐"分开验证。

### 3.5 须保留断言 / 负例
- 保留：`746` 的 `visible>imminent>rest` 分层、port-pool `preview`/`background` 让位仲裁；`95` 的详情最高优先、离开 LIFO；`98-detail-lifo` 的严格后入先出。
- 保留负例：无合格端口立即取消不占死槽（`fetcher.js:64-74`，对应 F02/F04 负例）；429 冷却不得早于剩余期限。

### 3.6 新增场景
- 封面 `preview` 层在真实首屏滚动时的优先供给与后台 `background` 退避的实测吞吐（归实机）。
- 下载在检查期（快启动 `checking` 阶段）能否建单，与 640 主线联动（见 §1.5）。

### 3.7 可执行测试入口
- `node --test tests/integration/cover/746-visible-priority-and-pool-tier.test.js tests/integration/preview/95-admission-priority.test.mjs`
- 实机优先级吞吐归主控 T+0/5/10/15 采样。

---

## 4. 全量回归、结构/体积/diff/构建与 T+0/5/10/15 取证准备

### 4.1 用户目标
- 全仓独立回归、原件和四条结构门禁、20 KB 扫描、diff 检查、构建，所有失败都有结论并处理；未通过不得登记完成（`pending-user-requirements-20261219.md:87`）。
- 全绿后依授权选择性提交推送；生产按 T+0/5/10/15 全维度采样，T+10 后只派一次 high group，T+15 差异由主控记账（`:88`）。

### 4.2 既有门禁证据（历史，未重跑）
- `artifacts/B03/circle-y123-20261218/report-group-gate-circle.md`：全量串行 `node --test --test-concurrency=1` 总计 3955，**失败 34**（17 本轮 549 引起 / 7 环境 proxy / 10 基线既有）。
  - 归为基线既有的含 `640-fast-start.test.mjs:127`（快启动并行改动）、`239-site-isolation.test.mjs:30`（821 端口隔离）、`773-corrupt-recovery-mode.test.js:193`（夹具缺迁移列）、`25-real-startup.test.mjs:55`（用户预告 stalled）等。
- 四条结构门禁（据报告，本单未重跑）：
  - `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`。
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
  - `node tools/verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`；`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=2424`。
- **20 KB 体积扫描**：报告命令 `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' -and $_.Length -gt 20000 }`。据 r3 报告，选定路径最大 `src/server/main.js` 18808 字节，未超限。本单未重扫，最终以当轮扫描为准。
- **diff 检查**：`git diff --check` 在报告时点对 `启动R275.bat` 有 26 条 CRLF trailing whitespace 告警（该文件 i/crlf、w/crlf 属性所致），其余无。本单未重跑。
- **构建**：报告记录构建通过，但测试失败，故门禁不通过、不得提交推送。

### 4.3 T+0/5/10/15 实机取证准备与依赖
- **入口**：真实桌面「启动瀑布流」快捷方式（`启动R275.bat`）。有序退出旧生产服务后再启动，核对新进程、版本、HTTP 200、浏览器页面、首屏可阅读、封面及基本操作。
- **快照脚本**：`artifacts/B05/live-7562eb7-20261217-234019/snapshot.ps1`、`T0/T5/T10/T15*.json`（历史实例 PID 78944）。当前实例取证依赖构建完成 + 独立数据目录/端口 + 全仓门禁并行（不共享 dist 并发构建）。
- **单次 group 检查**：T+10 采样后，主控经 Magpie 显式派发一个 `group/group`（high）只读取证，覆盖 `/api/health`、`artist_profile_sync/profile/error`、`binding_candidate`、`crawl_task`、`download_task`、`rescan_queue`、`.data/cover` 封面数、逐端口状态（运行态/在途/排队/5m 实际发起/成功/429/错误/耗时/相邻间隔/积压无发起窗口、P Ajax 与图片分算、R34 全站合计、对照 `docs/site-rate-limits.md` 核算每口真实限流利用率与满速瓶颈）、封面抓取与网络调度、勾选画师优先推进、不同站点共享端口各自限流不互阻、网络错误 vs 调度积压、Node 主线程与 Python 子进程 CPU、Python 进程创建退出频率、本地 HTTP 响应耗时。只读、不批判、不执行 3+1。
- **依赖**：构建完成、全仓门禁启动、真实快捷方式可用、固定材料 `docs/site-rate-limits.md` 就位。本单未启动、未采样。

### 4.4 须保留断言 / 负例
- 保留门禁判据：四条结构校验器 + 20 KB 扫描 + `git diff --check` + 全量回归 0 fail，缺一不得登记完成。
- 保留负例：`773-corrupt-recovery-mode.test.js:193`（夹具迁移列缺失）、`25-real-startup.test.mjs:55`（stalled）等基线既有失败须有结论，不得掩盖。

### 4.5 可执行测试入口
- 全量回归：`node --test --test-concurrency=1`（在主控派发 group 时执行）。
- 结构/体积/diff：见 §4.2 四条校验器 + 体积扫描 + `git diff --check`。
- 实机：主控 T+0/5/10/15（本单不执行）。

---

## 5. 真正未决的业务问题 vs 技术选择（分列）

**业务问题（需用户裁决，非本单技术判断）**
1. **640 下载 `source_deferred` 归属**：快启动改动（`main.js`/`db-bootstrap.js`/`cover/*`）与 549 身份改动（`credit-import.js`/`card-resolver.js`）同在工作树，640 首个下载被 deferred。需裁定是哪条改动引入，及快启动检查期是否应允许下载建单。
2. **239/821 G 共口 100 ms 起发冲突**：G 自身 300 ms/口间隔与用例 `tick(100)` 期望第二个 G 立即起冲突。需裁定是放宽用例预期，还是确认 G 在共口下的独立口窗语义。
3. **历史积压/低利用的当前根因**：Y 四口有队列低利用、B 站有积压、P 低窗口、Tumblr 历史 429。历史快照无阻塞原因字段，须新实例采样后才能区分"网络错误 vs 调度积压"，不能凭历史下结论。
4. **下载角标 `z-index:50` 穿透**：`WaterfallCard.vue:289` 的 `.dl-badge` 层级待整改与实机核验（属功能/交互，与性能主线并行）。

**技术选择（已落地、非业务未决）**
- 调度键 `sitePortKey(source, port)`、R34 全站单时钟、G 每口 300 ms 独立口窗、P Ajax/图片双时钟——均为已实现技术方案，符合 `docs/site-rate-limits.md`，不构成未决业务问题，仅需实机验证利用率。
- 封面/预览/详情/下载优先级分层实现完整且有定向用例，属技术方案，历史吞吐不足是待验证项而非方案未决。

---

## 6. 后续可执行测试入口汇总（供主控派 group）

| 主线 | 测试/取证入口 | 说明 |
|---|---|---|
| 640 快启动 | `node --test tests/integration/library/640-fast-start.test.mjs` | 当前失败，需先裁定归属 |
| 共口隔离 | `node --test tests/integration/platform/239-site-isolation.test.mjs`、`821-worker-rate.test.mjs`、`tests/unit/platform/821-bilibili-backlog.test.mjs` | 239 当前冲突待裁定 |
| 封面/预览/详情 | `node --test tests/integration/cover/746-visible-priority-and-pool-tier.test.js tests/integration/preview/95-admission-priority.test.mjs` | 用例绿，实机吞吐待验 |
| 全量回归 | `node --test --test-concurrency=1` | 主控派 group，34 失败须逐项结论 |
| 结构/体积/diff | 四条校验器 + 20 KB 扫描 + `git diff --check` | 历史 PASS，当轮重跑 |
| 实机取证 | 主控 T+0/5/10/15 + T+10 单次 group | 本单不执行 |

**本单结论**：第6阶段前置调研完成。快启动改动、调度/限流、优先级分层的代码位置与直接调用方已定位，历史实机与门禁证据已整理，受影响测试（尤其 640 与 239）的预期冲突与须保留断言已列明。真正未决的是 4 项业务问题（见 §5），需用户裁决后再授权整改与验证。本单未实施任何整改、未跑验证、未派席位，静待主控外层唤醒。