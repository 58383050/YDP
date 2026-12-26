# 第四阶段｜瀑布流筛选、UI 与反查前置调研报告（只读）

- 日期：2026-12-19
- 身份：单个 Magpie `group/group`（high）只读现状查证与精确代码定位
- 仓库：`D:\program files\tools\codeg-YDP`
- 基线：工作树未提交改动密集，`HEAD` 为 `7562eb7`（`git log -3`）。本报告只对照工作树现状，不区分未提交与基线时点，除非显式说明。
- 范围：第四阶段全部最新用户裁决（见 `artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md` 第 54—67 行与同目录 `dispatch-group-phase4-waterfall-ui-inventory.md`）。
- **只读声明**：本轮未修改产品源码或测试、未写运行库、未启动/停止生产服务、未访问真实外站、未复制或移动任何用户图片、未派发其他席位、未提交、未运行测试/构建/验证、未检查其他后台任务进度或日志。生产库、凭据、运行服务与图片一律未接触。本单只新增本报告文件。
- **用词口径**：「未实现／部分实现／已实现」只代表本轮只读核对源码、规则账与既有报告的结果，不代表整批验收或真实外站联调通过。

## 0. 一句话结论

第四阶段的**骨架已在，但关键能力是「半成品」**：杂图反查的编排、持久化、页面与「查看画师」三态已经落码，但**三站只接了 IQDB、且 IQDB 只产相似候选无法核实，所以默认路径根本产生不了已核实画师**；反查没有可见导航入口、没有「导入到画师列表」按钮、没有原图大图展示；**三站确无结果后移动到 `not found`、通知栏、杂图默认路径设置、同簇最高分辨率去重**这些最新裁决**全部尚未动工**；**瀑布流没有分辨率筛选**（只有下载侧固定尺寸门槛）；**社团标签圈色、下载角标层级、下载/旋转按钮色号**存在可确认的、可落地的 UI 差异。下面按用户目标逐项说明，最后给未决业务问题与测试建议。

---

## 1. 杂图反查独立功能区（M08，seq 522—526 / G-CAND-543—547）

### 用户目标
在瀑布流右上角功能区新增可见反查入口（初步顺序最左）；按 Yande.re → IQDB → SauceNAO 顺序逐图查询、核实到原创即停、保留未确认状态；页面可查看被检索的原图、有清晰可点击的画师主页入口、为检索所得画师单设「导入到画师列表」按钮；用户主动点击后复用现有核实/建联/完整导入流程，已有画师复用，证据不足或冲突进既有确认流程。

### 当前实况
**编排、持久化、页面、三态入口已落码；但「真实三站 + 核实 + 入口 + 导入 + 原图」五个环节只有骨架，默认路径实际走不通。**

- **顺序正确、是数据不是分支**：`src/server/misc-search/sources.js:5-7` 从共享目录派生，`src/shared/misc-search-sources.json` 是唯一权威顺序 `yande→iqdb→saucenao`；`src/server/misc-search/search-image.js:50` 按传入数组顺序编排，核实即停（`stopped_after_verified` 记入 `notQueried`）。这与用户「三站顺序」裁决一致。
- **只接了 IQDB，且 IQDB 无法核实**：`src/server/misc-search/sources.js:15-22` 的 `createDefaultSources()` 只把 `iqdb` 换成真实实现，`yande`、`saucenao` 一律返回 `{ status:'unavailable', reason:'not_connected' }`。`src/server/misc-search/iqdb.js:15` 只解析 Yande 锚点、返回 `kind:'similar'`，**不带作者、`originalUrl`、原创链接**；而 `src/server/misc-search/verify.js:8` 的核实门槛要求 `kind==='original'` 且非空 `originalUrl` + `artist.id/name`。两者不匹配，**默认来源下 `judgeSourceResult` 永远得 `none`，`search-image.js:40-43` 的 `statusOf` 永远落在 `failed`/`no_match`，不会产生 `verified`**。
- **编排/持久化完整**：`advance.js`（`src/server/misc-search/advance.js`）+ `advance-plan.js`（纯函数，`pending`/`failed` 再问、已决 `skip`，未问过的排在待重试前防饥饿）；`repository.js`（`src/server/misc-search/repository.js:11` 五态 `pending/verified/no_match/conflict/failed`，`closeBatch` 只删已核实行）；路由 `src/server/misc-search/routes.js`（批次发现/创建/推进/回读/缩略图/关闭六端点）；组合根 `src/server/main.js:308,419` 装配。
- **无可见导航入口**：`rg` 全仓，`#/misc-search` 只命中 `src/web/shell/routes.js:36`（精确 hash）与 `src/web/App.vue:15`（页面挂载）。顶栏右侧功能区 `src/web/shell/topbar-model.js:5-21` 的 `ACTIONS` 只有画师列表/下载/仪表盘/主题/全屏/设置/退出，**没有杂图反查入口**；瀑布流页与设置页也没有链接到该页。页面是「手动地址栏可达」，不是功能区可见入口。
- **无「导入到画师列表」按钮**：`src/web/misc-search/open-artist.js` 只打开既有侧栏（`setPanelMode/setPanelSearch/setPanelOpen/setViewingArtist`）；`src/web/misc-search/view-artist.js` 只给已登记/未登记/存疑三态，未登记态进的是既有「一次一位画师」检索，**没有为检索所得画师单独设计的导入按钮**。
- **原图展示只有 28px 缩略图**：`src/web/misc-search/MiscImageDetail.vue:6` 只嵌 `MiscThumb`（`src/web/misc-search/MiscThumb.vue`，28px 见方），**没有查看被检索原图的大图/原图展示**；接口面也只有缩略图端点，没有原图直出。

### 准确代码位置与直接调用方
- 顺序与来源：`src/shared/misc-search-sources.json` → `src/server/misc-search/sources.js` → 消费方 `src/server/misc-search/search-image.js:50`、`src/server/wiring/misc-search.js:23`（`createMiscSearchDomain` 默认 `createDefaultSources()`）。
- 编排：`src/server/misc-search/search-image.js`（消费方 `advance.js:56`）；推进判定 `src/server/misc-search/advance-plan.js`（消费方 `advance.js:30`）。
- 持久化：`src/server/misc-search/repository.js`（消费方 `wiring/misc-search.js`、`view.js`）。
- 路由：`src/server/misc-search/routes.js`（消费方 `createRoutes` 装配）。
- 前端：`src/web/misc-search/*`（`MiscSearchPage.vue` 装配，`result-model.js` 纯函数，`open-artist.js`/`view-artist.js` 落点，`misc-search-api.js` 唯一 HTTP 出口）。

### 原始规则 / seq
- seq 522（G-CAND-543）：来源顺序 321（Yande→IQDB→SauceNAO）、只读不移动、接入状态不得虚构、旧脚本收尾隔离。
- seq 523（G-CAND-544）：核实到原创即停。
- seq 524（G-CAND-545）：结果分组、可查看原图、逐站状态、冲突。
- seq 525（G-CAND-546）：用户主动进入既有画师核实流程、重名不定位、跨来源不合并。
- seq 526（G-CAND-547）：仅保留待处理/未完成状态、恢复继续、关闭。

### 相关现有测试（目标 / 最新预期冲突 / 保留断言 / 新增场景 / 入口）
- `tests/unit/misc-search/522-source-order.test.js`：已实现顺序、三站都有机会、顺序是数据。**保留**：顺序与调用次序断言。**冲突**：`522 默认来源按配置顺序，未接入和缺文件各报实际原因`（第 64 行）当前把 `unavailable/not_connected` 当合规，接入真实三站后该断言需按新接入事实调整。
- `tests/unit/misc-search/523-stop-on-verified.test.js`：核实即停、转载/相似不算核实、冲突、三站耗尽、受限不冒充。**保留全部**；这是核实语义的权威负例。**冲突**：默认来源无 `original` 候选，现有用例需注入真实三站替身才能继续覆盖「已核实即停」。
- `tests/unit/misc-search/524-verified-evidence.test.js`、`524-group-by-artist.test.js`：已核实分组、证据不足进 unknown、冲突单列。**保留**。
- `tests/unit/misc-search/525-view-artist.test.js`、`tests/integration/misc-search/525-view-artist.test.js`：已登记按稳定 ID、未登记进核实、冲突、重名不合并、跨来源不合并。**保留**；这些是「导入到画师列表」复用既有建联流程的地基。
- `tests/unit/misc-search/526-*.test.js` + `tests/integration/misc-search/526-*.test.js`：恢复、继续、关闭、持久化、恢复范围。**保留**。
- `tests/unit/web/525-misc-search-view-artist.test.js:107`：断言前端 API 面只有五个读/推进端点 + 缩略图构造，**明确无改名/移动/删除/导入/建画师入口**。**冲突**：新增「导入到画师列表」按钮若复用既有 `/api/identify` 建联链而非新增杂图域接口，该「无导入入口」断言的措辞需按裁定更新；若选择在杂图域新增导入接口，则该断言本身需改写。
- `tests/unit/web/524-misc-search-ui-baseline.test.js`、`524-misc-search-page-wiring.test.js`：新元素样式只取原件同类值、无死分支。**保留**（是「UI 对齐原件」的守门负例）。

### 后续可执行测试入口
- 三站真实顺序与核实：注入 Yande/IQDB/SauceNAO 三个替身源，覆盖「每站都有 original 候选才核实」「转载/相似停但不核实」「冲突不指认」。
- 入口可见性：顶栏/瀑布流右上角出现杂图反查入口，点按跳转 `#/misc-search`，初始顺序最左。
- 导入按钮：对已核实分组点「导入到画师列表」复用既有建联/建表/目录创建，已有画师复用不新建。
- 原图展示：详情页可查看被检索的原图（大图），与缩略图区分。

### 真正未决的业务问题（非技术选择）
1. **默认来源接哪几站、各自产出什么粒度**：用户裁决要求三站真实顺序与证据，但 IQDB 免费档只产相似图、Yande.re 无公开以图搜图 API、SauceNAO 需要账号/额度。**接哪站、每站返回什么候选形态、由谁判定「已核实原创」**，是业务待定，不是纯技术问题。
2. **「导入到画师列表」与既有「查看画师 → 核实」的边界**：是给已核实分组直接一键导入，还是仍要求用户先过既有核实？裁决要求单设导入按钮并复用现有流程，但「复用」与「一键」的交互边界需明确。
3. **证据不足与网络失败的最终去处**：用户已裁定「三站确无结果 → 移入 `not found`」「网络失败进通知栏」，但这是下一步整改范围，当前未动工，属于已授权待落地项。

---

## 2. 画师建表反查补充证据（优先于手动杂图反查）

### 用户目标
当其他已有识别方式都无法确认图片归属时，依次 Yande.re → IQDB → SauceNAO 反查；有可靠证据即停并接入现有建联流程，按最新个人首位作者/独立证据/手动绑定保护/同站候选规则处理；来源与证据耗尽后才进通知栏，区分网络/配额受限与真实无证据；建表反查网络调度优先级高于杂图反查。

### 当前实况
**只有一条「启动期、窄条件、只 IQDB」的自动补查链路，不是「建表时随时可用的三站反查」。**

- 启动自动补查仅在 **P 单件、无 Y 绑定** 条件触发：`src/server/identity/startup-discovery.js:223` `if (!pixivOnly && works.size === 1 && pixiv && !bound.has('Y'))` 才调 `yandeBacklinks`；`yandeBacklinks`（`src/server/identity/cross-source-evidence.js:69-140`）先按 PID 回链，**无回链时才用 `searchYandeImages` 上传本地图片到 IQDB**，再核对 Pixiv 回链与同图像素/内容指纹，至少两件独立作品才达自动绑定阈值。
- `searchYandeImages` 默认实现只走 IQDB：`src/server/wiring/startup-identity.js:22-31` `createYandeImageSearch` 从 `createDefaultSources()` 里取 `iqdb`，**只查 IQDB，不查 Yande/SauceNAO**；wiring 在 `:237` 注入该默认。
- 触发时机在库就绪后的启动扫描：`src/server/wiring/startup-jobs.js:36-61` 在 `libraryReady` 后 `discoverPendingArtists`。
- **没有「建表反查优先级高于杂图反查」的调度实现**：杂图反查走独立批次推进（`advance`），与建表发现是两套互不相干的队列，未发现共享限流/优先级的落码。

### 准确代码位置与直接调用方
- 启动发现：`src/server/identity/startup-discovery.js`（消费方 `src/server/wiring/startup-identity.js:237`、`startup-jobs.js:61`）。
- 跨来源证据：`src/server/identity/cross-source-evidence.js`（`pixivBacklinks`/`yandeBacklinks`/`danbooruBacklinks`，消费方 `startup-discovery.js:224`）。
- IQDB 上传适配：`src/server/wiring/startup-identity.js:22`。

### 原始规则 / seq
- seq 1098（S08-3/Pixiv）：启动跨来源发现与证据链；对照 seq 522—526 的杂图三站顺序。

### 相关现有测试
- `tests/integration/identity/1098-startup-source-discovery.test.mjs`（13 项）、`1098-cross-source-discovery.test.mjs`、`1098-yande-corroboration.test.mjs`、`1098-again-backlinks.test.mjs`：启动发现、回链、IQDB 上传、回链校验、仲裁。**保留**：已验证「P 单件无 Y 绑定才补查」「IQDB 上传本地字节」的既有行为。
- **冲突/缺口**：现有用例的 IQDB 是回环替身，**没有覆盖 SauceNAO、没有覆盖真实三站顺序、没有覆盖「建表反查优先级高于杂图反查」**；接入真实三站后需新增三站顺序与优先级调度用例。

### 后续可执行测试入口
- 注入 Yande/IQDB/SauceNAO 三站替身，验证建表反查的三站顺序、有证据即停、无证据再进候选。
- 验证建表反查与杂图反查共享限流且建表优先。

### 真正未决的业务问题
1. **启动补查与手动杂图反查是否同一调度面**：裁决要求「统一接入现有限流与运行可观测入口，建表优先」，当前两套队列未联通，属待落地。
2. **SauceNAO/真实 Yande 的接入形态与额度归属**：同 §1，业务待定。

---

## 3. 杂图默认路径 `D:\1uid备份\新建文件夹` 与设置位置

### 用户目标
设置页在图库、壁纸库路径设置的同一位置增加可配置的杂图文件夹路径，默认 `D:\1uid备份\新建文件夹`；用户授权用该目录内杂图做真实联网验收样本。

### 当前实况
**无杂图路径设置，也无壁纸路径设置。**
- 全仓 `rg` 无 `1uid备份`、`新建文件夹`、`miscFolder`、`杂图路径` 等任何命中。
- 设置页（`src/web/shell/SettingsDrawer.vue` + `src/web/settings/`）现有路径类设置只有：图库迁移（`MigrationPanel.vue`，`/api/library/root`、`path-config.js:160,175` 的 `stageRoot/commitRoot`）、备份目录（`BackupPanel.vue`，`/api/library/backup-dir`）。**没有「壁纸库路径」设置**（`tests/unit/download/87-no-wallpaper-copy.test.js` 只证明不复制壁纸，不提供壁纸路径配置面）。
- 杂图反查当前路径由用户在页面输入框手填（`src/web/misc-search/MiscSearchPage.vue:11-13`，`createBatch({ root })`），**没有默认值、没有持久化设置**。

### 准确代码位置与直接调用方
- 现有路径设置：`src/web/settings/MigrationPanel.vue`（图库）、`BackupPanel.vue`（备份）；`src/server/library/path-config.js`（唯一路径读写装配）。
- 杂图反查当前入口：`src/web/misc-search/MiscSearchPage.vue:11-13` → `src/server/misc-search/routes.js:15` → `wiring/misc-search.js:48`。

### 原始规则 / seq
- 用户 2026-12-19 后发裁决（5—7 项，见 `pending-user-requirements-20261219.md` 与 `dispatch-group-phase4-waterfall-ui-inventory.md`）；无独立 G-CAND 行，属后发裁决新增义务。

### 相关现有测试
- 无杂图路径设置用例；`87-no-wallpaper-copy.test.js` 仅证明无壁纸复制。**缺口**：需新增「默认路径、改路径、设置持久化、改后即时生效」用例。

### 后续可执行测试入口
- 设置页在图库/备份路径同位出现杂图路径项，默认值正确、可改、可持久化，反查页默认取该值。

### 真正未决的业务问题
1. **「壁纸库路径」指什么**：当前无壁纸路径设置，「与图库、壁纸库路径设置同一位置」中的壁纸位置是空位，需在整改时明确是「图库区同位」还是另有壁纸设置位（当前并不存在）。这是业务定位待定项。

---

## 4. 通知栏（杂图反查失败/无法确认作者）

### 用户目标
杂图反查失败或无法确认作者须进入通知栏，页面同步呈现状态。

### 当前实况
**无杂图/反查专用通知码，也没有通知装配。**
- 通知分区唯一数据面 `src/server/notifications/zone-registry.js` 共 34 码 A01—A15/B01—B12/C01—C04/D01—D03 + 规则码 `S10-2/G499/G174/G199`，**没有反查失败/无证据的码**；文案 `LABELS` 无对应项。
- 卡片聚合 `src/server/notifications/cards.js` 的提供方（爬取失败、下载、账号等）**不含杂图反查**；`rg` 全仓 `misc-search`/`杂图`/`反向搜图`/`反查` 在 `src/server/notifications`、`NotificationSidebar.vue` 零命中。
- 反查失败状态目前只落在杂图页与杂图库（`status`/`failureReason`），**不会进通知栏**。

### 准确代码位置与直接调用方
- 通知聚合：`src/server/notifications/cards.js`（消费方通知路由/`NotificationSidebar.vue`）；分区：`zone-registry.js`。

### 原始规则 / seq
- 用户后发裁决（5—7 项）；无独立 G-CAND 行。

### 相关现有测试
- `tests/integration/notifications/*`、`tests/e2e/settings/504-notification-history.spec.js` 覆盖既有通知分区。**缺口**：需新增反查失败/无证据通知出卡与页面同步用例。

### 后续可执行测试入口
- 注入「三站失败」「无证据」两种事实，断言通知栏出现对应卡、页面状态同步。

### 真正未决的业务问题
1. **反查失败与无证据是复用既有通知码还是新设码**：裁决要求「进通知栏并区分网络/配额受限与真实无证据」，是否新设通知码是业务选择，需裁定。

---

## 5. 三站确无结果 → 移入 `not found`；网络失败区别

### 用户目标
三站依次查询均实际完成且均未找到结果的杂图，移动到杂图目录的 `not found` 子文件夹；区分网络/配额/请求失败与真正无结果，保持文件和记录一致，避免重复/覆盖。

### 当前实况
**完全未实现，是本阶段最大的功能缺口。**
- **无文件移动逻辑**：`src/server/misc-search/enumerate.js` 明确只读（`readdir/stat/read`，不创建/改名/移动/删除）；`advance.js` 只写库状态，**不搬文件**；`rg` 全仓 `not found`/`not_found` 子目录创建与移动，在杂图域零命中（仅 `batch_not_found` 等 HTTP 错误码，语义无关）。
- **网络失败 vs 无结果已有区分基础**：`src/server/misc-search/search-image.js:42-43` `statusOf` 里「有非 `ok` 尝试 → `failed`」「全 `ok` 且无核实 → `no_match`」；`advance.js:69-71` 把失败原因（首个非 `ok` 尝试的 `reason`，缺省 `source_failed`）写进 `failureReason`。**这是「区分网络/配额失败与真正无结果」的现成判定基础，但尚未接到「不移动文件 / 移动文件」的决策上。**

### 准确代码位置与直接调用方
- 只读枚举：`src/server/misc-search/enumerate.js`；推进与状态写回：`src/server/misc-search/advance.js`；状态判定：`search-image.js:39-43`。
- 文件搬移若落地，会触到 `src/server/library/`（本地文件操作）与 `local-placement.js`（阶段三链）。

### 原始规则 / seq
- 用户后发裁决（5—7 项）：移动规则是对原始杂图「只读约束」的最新明确例外。

### 相关现有测试
- `tests/unit/misc-search/526-persist-undecided.test.js:40`「失败不等于无命中」是**必须保留的负例**，正好是「区分网络失败与无结果」的地基。
- **缺口**：需新增「三站都完成且都无结果 → 移入 `not found`」「有失败 → 不移、进通知、可重试」「文件与记录一致、不重复不覆盖」用例。

### 后续可执行测试入口
- 注入三站 `ok` 且无核实 → 断言文件移入 `not found` 子目录、库记录 `no_match`、无覆盖；
- 注入某站失败 → 断言不移动、状态 `failed`、通知出卡。

### 真正未决的业务问题
1. **「三站均实际完成」的判定口径**：是三站都 `ok` 且无核实，还是含 `failed` 也算完成？裁决文字为「均实际完成且均未找到结果」，边界需在整改时明确。
2. **`not found` 是否跟随 `not_queried`（已核实即停）情形**：只对全查完且无结果的图移动，需明确。

---

## 6. 同簇最高分辨率 + 统一阈值（相似度去重后反查）

### 用户目标
复用瀑布流相似度算法与同一阈值，先按相似度成簇，同一簇只选分辨率最高的图片发三站反查，保存簇成员与检索结果对应关系，避免重复消耗外站配额；选择标准、真实图片关联与结果传播边界须经前置调研确认。

### 当前实况
**未实现「同簇选最高分辨率代表反查」。**
- 相似度簇是**展示层**簇：`src/server/similarity/cluster.js:7-55` `buildClusters` 按 `workId+pageKey` 并匹配事实成簇，供瀑布流投影；`orderWithClusters` 只做放置，**不涉及「选哪张图送反查」。**
- 多来源页的「代表页」是 `src/server/waterfall/publications.js:16-21` `preferred`，判据是 **已保存证据 > 来源档位 > workId > 页键**，**不含分辨率**，且用途是展示代表，不是反查代表。
- 卡片已带每页首条非空 `resolution`（`src/server/waterfall/repository.js:93-103`），**但没有任何「按分辨率挑代表送反查」的谓词或统一阈值配置**。
- 相似度阈值是 `src/server/similarity/comparator.js:19-54` 的 `CONSTANTS` 固定字面量（`deepFreeze`），**无用户阈值入口**；裁决要求「复用瀑布流相似度算法及同一阈值，避免两处重复配置」，当前没有可复用的统一阈值配置面。

### 准确代码位置与直接调用方
- 簇构建：`src/server/similarity/cluster.js`（消费方 `src/server/waterfall/order.js:52`、`publications.js`）；阈值：`src/server/similarity/comparator.js`。

### 原始规则 / seq
- 用户后发裁决（同簇最高分辨率 + 统一阈值，见 `dispatch-group-phase4-waterfall-ui-inventory.md` 正文与 `pending-user-requirements-20261219.md`）；无独立 G-CAND 行。

### 相关现有测试
- `tests/unit/waterfall/similarity-model.test.js`、`similarity-session.test.js`、`tests/e2e/waterfall/cluster.spec.js` 覆盖簇展示。**保留**：簇是展示层，不与反查选择混写。
- **缺口**：需新增「同簇选分辨率最高图送反查、保存簇成员↔结果映射、不重复上传」用例。

### 后续可执行测试入口
- 造同簇多分辨率图，断言只选最高分辨率的一张发查询、簇成员与结果映射持久化。

### 真正未决的业务问题
1. **「分辨率最高」的口径**：按像素长边/短边/面积？裁决文字是「分辨率最高」，需明确判据。
2. **阈值复用范围**：是否把 `comparator.js` 的固定字面量抽成可配置、与瀑布流共用，是技术选择但影响「避免两处重复配置」，需在整改方案中说明。

---

## 7. 瀑布流分辨率筛选（用户倾向②）

### 用户目标
设置页支持宽/高比较条件自由增删、与/或/非自由组合、嵌套条件组、整组开关、保存后即时作用于瀑布流；两个阈值均为下限（示例 `(x≥1700 或 y≥1700) 且 (x≥770 且 y≥770)`）。先核对 Powerful Pixiv Downloader 源码的筛选能力，参考已有功能、不受其表达能力限制。覆盖条件增删、嵌套、取非、边界、持久化、存量可恢复、分页/去重/多页/跨源选择。

### 当前实况
**瀑布流无分辨率筛选。**
- 瀑布流筛选唯一实现 `src/server/waterfall/filter.js` 只有黑名单、下载严格/宽松、DPY 边界三类谓词，**没有宽/高谓词**；`src/server/waterfall/order.js:18-70` 是可见全序唯一入口，串联黑名单→下载筛选→边界→聚类→排序，**无分辨率判定位**。
- 卡片已带 `resolution`（`src/server/waterfall/repository.js:93-103`），`WaterfallCard.vue:34-35` 仅用于「显示分辨率」开关（`showResolution`），**不是筛选**。
- 设置目录 `src/server/platform/ui-pref-catalog.js:51-57` `WATERFALL_PREF_KEYS` 与 `src/server/settings/preference-package.js` 的 `TRANSFERABLE_KEYS` 均**无分辨率筛选键**；`SettingsDrawer.vue` 有显示偏好（版式/列数/缩略图/显示分辨率/预加载），**无分辨率阈值筛选面板**；`ViewFilterControl.vue` 只有严格/宽松下载胶囊。
- **固定尺寸门槛在下载侧、不是瀑布流筛选**：`src/server/download/size-admission.js:14` `width<1700 || height<770 → reject`。用户已裁定取消该固定门槛，它与瀑布流分辨率筛选是**两件不同的事**（见既有 `report-resolution-admission-options.md` §4.3）。

### 准确代码位置与直接调用方
- 瀑布流全序：`src/server/waterfall/order.js`（消费方 `view.js`、相似度完成判定）；筛选谓词：`filter.js`；偏好目录：`ui-pref-catalog.js`；设置界面：`SettingsDrawer.vue`。

### 原始规则 / seq
- 用户 2026-12-19 倾向②裁决（见 `dispatch-group-phase4-waterfall-ui-inventory.md` 正文）；相关既有：DL-01/1066 的同尺寸小版承诺（仅版本正确性，非固定像素准入）。

### 相关现有测试
- `tests/unit/waterfall/filter.test.js`、`boundary-filter.test.js`、`paging.test.js`、`single-representation.test.js`：覆盖黑名单/下载/边界/分页/单表示。**保留**：这些是可见全序的既有权威，分辨率筛选应作为新谓词接入同一入口，不另起第二套可见序。
- **冲突/缺口**：`720-obtained-size-admission.test.js`、`720-reject-release-retry.test.js` 断言固定 `1700/770` 拒绝，**取消固定门槛后需同步更新**（属阶段三下载链义务，本阶段只登记冲突）；本阶段需新增分辨率筛选的增删/嵌套/取非/边界/持久化/分页多页跨源用例。

### 后续可执行测试入口
- 纯函数层：条件树求值（增删、与/或/非、嵌套、边界、缺失尺寸语义）。
- 集成层：设置保存即时生效、存量可恢复、与分页/去重/多页/跨源组合。
- 设置包层：新键随偏好包迁移（`preference-package.js`）。

### 真正未决的业务问题
1. **缺失/未知尺寸的语义**：参考项目（见下）是「缺失/0 放行不拒绝」，本工程卡片分辨率可能缺失（622 页展示来源无版本行），筛选对缺失图如何处置是业务口径待定。
2. **跨源语义**：同一作品多源版本行时按「展示来源行」还是「任一来源满足」判定（既有报告 §5.2 已量化 3 例跨源反转），需裁定，影响不误杀跨源作品。

---

## 8. Powerful Pixiv Downloader 筛选实现核对（公开源码只读）

**来源与版本**：`xuejianxianzun/PixivBatchDownloader`，默认分支 `master`，`HEAD` commit `0d44190f0f4b4b99044ae6afffe54529ab021244`（提交时间 `2026-11-23T22:37:20+08:00`，信息 `📦package v19.7.0`），许可证 GPL-3.0。本地浅检出 `D:\tmp\ppd-research-20261218125150`（不在仓库内，未并入）。**其筛选能力与本工程需求的关系如下（仅取行为，不搬代码）：**

- **比较符**：宽、高各自独立，比较符只有三种 `>=`、`=`、`<=`（`Filter.ts:996-1014`），**无区间比较符**。
- **组合**：只有宽高之间的**一个**且/或选择 `setWidthAndOr`（`&` 默认 / `|`，`Filter.ts:991-993`），**无嵌套条件组、无取非、无多个条件自由增删**。这正是本工程需求「自由增删、与/或/非、嵌套」要**超出**参考项目的表达能力，不能照搬。
- **开关与取值**：总开关 `setWHSwitch`；`0` 表示该项不参与过滤（`compareNumberBySetting`，`Filter.ts:1001-1004`）；未知/缺失尺寸直接放行（`Filter.ts:962-970`）。
- **持久化**：`browser.storage.local`，键 `xzSetting`，`store()` 50ms debounce 保存，`restore()` 逐键 `setSetting` 类型转换并兼容旧值，随导入导出 JSON 迁移（`Settings.ts:1528-1555,1658-1680`）。**本工程等价物是 SQLite `ui_pref` + `/api/ui-prefs` + `preference-package.js`，机制不同不可照搬。**
- **生效阶段**：抓取列表预筛（单图用第一张宽高，多图传 0 跳过）、下载前逐页检查（`Download.ts:575-599`），**下载完成后不按宽高复检**。本工程按**页/版本**判（`page_key` 粒度），且瀑布流跨源聚合，语义不同。
- **结论**：参考项目提供「总开关 + 各自比较符 + 单层且/或 + 0 不参与 + 未知放行 + 随设置迁移」的成熟规则模型可借鉴；其**不支持嵌套/取非/多条件增删**，本工程须自建该表达力，不受其限制。建议的测试维度：条件增删、与/或/非、嵌套条件组、整组开关、边界（含 `0`/缺失/负数）、持久化与存量恢复、分页/去重/多页/跨源组合。

---

## 9. UI 原件对齐：社团颜色、状态角标层级、下载/旋转按钮色号

**原件**：`sources/Yande.re 瀑布流浏览-0.39.2.user.js`（用户后发允许只读参考，未登记；冻结基线为 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`）。以下取值均取自 0.39.2 原件，并与当前 `src/web/waterfall/` 组件逐一比对。

### 9.1 社团标签颜色（青底白字）——**有可确认差异**
- 原件标签色表 `tagInfoMap`（原件 L12279-12285）：社团 `#26C6DA`、画师 `#FB8C00`、版权 `#AB47BC`、角色 `#66BB6A`、general `#E87A90cc`、faults `#AB3B3Ada`；`tagSortOrder` 社团在首位（L12287）。
- 原件 `v-chip` 用法：社团走 `color:"#26C6DA" + text-color:"#ffffff"`（L15743、L15814），即**青底白字**；画师/版权/角色另有 `.img_meta_tag_list .img_detail_tag.tag_type_*` 专属色（L21802 附近：artist `#c97000/#ffdcb0`、copyright `#ae3fc1/#f9d5ff`、character `#0c9312/#c4ffc7`）。
- 当前 `src/web/waterfall/PreviewToolbar.vue`：有 `.tag_type_artist/copyright/character` 专属规则，**没有 `.tag_type_circle` 规则**，社团 chip 落到通用 `--pt-tag-bg`（`#c2e7ff`）/ `--pt-tag-text`（`#1a73e8`，见 `src/web/shell/tokens.json:116-117` 与 `PreviewDialog.vue:102-103`）。**社团当前是浅蓝底深蓝字，不是原件的青底白字 `#26C6DA`。**
- **冲突测试**：`tests/e2e/waterfall/r13-visual-alignment.spec.js:148` 当前断言社团 `circle_tag` 背景为 `rgb(194,231,255)`（= `#c2e7ff`），**这是「当前非原件」的现状被固化成断言**，对齐原件后此断言需改为 `#26C6DA`（`rgb(38,198,218)`）。`tag-display.spec.js:15,48` 只断言社团标签文本与类名，不涉色，可保留。
- **注意**：`tests/unit/waterfall/single-representation.test.js` 要求组件零字面色值、一律取 `tokens.waterfall.*`，社团色需落在 `tokens.json`，不得在组件内写死。

### 9.2 下载状态角标层级——**有可确认差异（层级穿透）**
- 当前 `src/web/waterfall/WaterfallCard.vue:285-292` `.dl-badge` 为 `position:absolute; top:4px; left:4px; z-index:50`；`.posts-image-card` 悬停时 `z-index:1`（`:200-204`）。
- 画师面板 `src/web/artist-panel/ArtistPanel.vue:517` 是 `position:fixed; z-index:5`。
- **差异**：角标 `z-index:50` 高于面板 `z-index:5`，且角标在卡片内、卡片在面板之上叠放时，角标可能绘制在画师面板之上，**存在层级穿透**。原件 0.39.2 **没有 `.dl-badge`**（`rg -c "dl-badge"` 为 0），用的是 `.posts-image-actions`（底部动作条）与 `.posts-image-checkbox`（左上复选框，`top:5px;left:5px`，无独立状态角标）。
- **现有测试**：`tests/e2e/waterfall/r16-status-colors.spec.js`、`tests/unit/download/r16-card-states.test.js`、`tests/unit/waterfall/r16-status-badge.test.js` 覆盖角标**配色与状态**，**没有覆盖角标与画师面板的层级关系**。**缺口**：需新增浏览器实测角标不穿透面板的用例。

### 9.3 下载/旋转按钮色号与交互
- 原件卡片动作条 `.posts-image-actions`（L16158 附近）用 `v-btn color:"#fff"`，即**白色图标按钮**叠在 `rgba(0,0,0,.4)` 遮罩上；`.posts-image-wh`（分辨率显示）在左下、`padding:0 8px; color:#fff; background:rgba(0,0,0,.4)`。
- 当前 `src/web/waterfall/CardActions.vue` `.posts-image-actions` 用 `color: var(--wf-mask-text)`（= `#fff`，`tokens.json` `maskTextColor`），`.card-act` `color: inherit`，**与原件白色一致**；`WaterfallCard.vue:277-284` `.posts-image-wh` 与原件一致。**此处无色号差异。**
- 详情工具条：原件 `.img_detail_btn_color .v-btn` 亮色 `#c2e7ff`/`#1a73e8`、暗色 `rgba(186,104,200,.7)`；当前 `PreviewToolbar.vue` 经 `PreviewDialog.vue:98-105` 注入 `--pt-btn-*`、`--pt-tag-*`，取值与原件一致（`tokens.json` `actionButtonBackground/Text`、`previewButtonBackgroundDark`）。**无差异。**
- **旋转图标**：`src/web/waterfall/RotateIcon.vue` 的 `ROTATE_PATH` 与原件 `mdiRotateRight` 一致（REQ-D019-1）；`tests/e2e/waterfall/rotate-download.spec.js` 覆盖旋转、全白/全黑封面白色图标、多页角度、预览内旋转。**保留。**
- **来源登记**：0.39.2 未登记在 `sources/SOURCE_RECORD.json`（登记的是 0.37.5），本轮只读参考，如需长期采用应先登记。

### 9.4 原件组件属性/类名/外层样式/主题完整提取（供整改对齐）
- **标签 chip**：类名 `img_detail_tag`，类型类 `tag_type_{type}`，`color`/`text-color` 来自 `tagInfoMap`；标签区容器 `img_detail_tag_list`、`img_meta_tag_list`；顺序 `tagSortOrder` 社团→画师→版权→角色→general。当前 `PreviewToolbar.vue` 复用同名分母件与顺序，仅缺社团专属色规则。
- **卡片**：`posts-image-card`（`margin-bottom:8px`）、`posts-image-actions`（底部，`rgba(0,0,0,.4)`+blur）、`posts-image-checkbox`（左上）、`posts-image-type`（右上，`rgba(0,0,0,.4)`）、`posts-image-count`（右上偏下）、`posts-image-wh`（左下）。当前 `WaterfallCard.vue` 有 `posts-image-card/actions/wh`，**无** `checkbox/type/count` 对应件（与状态角标为本项目新增件，需与原件形态核对层级）。
- **主题变量**：亮 `#c2e7ff/#1a73e8`，暗 `rgba(186,104,200,.7)`；遮罩 `rgba(0,0,0,.4)`/亮 `rgba(255,255,255,.4)`。当前统一收敛到 `tokens.json` 的 `waterfall.*`，单一表示。

---

## 10. 与第二、三阶段接口依赖

- **第二阶段（画师/社团/归属/链接导入）**：杂图反查的「导入到画师列表」与建表反查均需复用第二阶段的身份建联链——`artist-search.js` 的 `createSearchSession` → `/api/identify` → `binding.js` 建联、`open-artist.js` 侧栏会话、`credit-import.js` 第一顺位作者。**当前反查页只是「查看画师」进既有核实，没有直接接建联写入库。** 整改需复用，不得新建第二套注册（`view-artist.js` 注释已声明）。
- **第三阶段（下载/分辨率链）**：杂图「三站无结果 → 移入 `not found`」会触到本地文件搬移（`src/server/library/`、`local-placement.js`、`card-file.js`）；固定尺寸门槛取消（`size-admission.js:14`）与瀑布流分辨率筛选是两件独立义务，须分开整改；下载停止按钮（阶段三）与反查无直接依赖，但共用下载面板/通知面。
- **依赖边界**：杂图反查域（`src/server/misc-search/*`）依赖注入 `identityRepo`（`wiring/misc-search.js:23`），单向、不反向，符合模块化子条；新加的「导入」「移动文件」不得在杂图域深引用身份域内部字段，应走既有导出函数签名。

## 11. 明确真正未决的业务问题（与技术选择区分）

**业务问题（需用户裁定，非技术取舍）：**
1. 杂图反查默认接哪几站、各站产出候选的形态与「已核实原创」判定方（§1/§2）。
2. 「导入到画师列表」是一键导入还是仍过既有核实的交互边界（§1）。
3. 三站「均实际完成」的判定口径与 `not found` 移动的适用边界（§5）。
4. 通知栏对反查失败/无证据是复用既有码还是新设码（§4）。
5. 瀑布流分辨率筛选对缺失尺寸、跨源多版本的判定口径（§7）。
6. 壁纸库路径设置位当前不存在，「与图库、壁纸库路径同位」的落位（§3）。

**技术选择（可在整改方案内定，非业务裁定）：**
- 嵌套条件组的数据结构与求值实现（§7/§8）；阈值抽为可配置并复用（§6）；角标层级修正的具体 z-index/结构方案（§9.2）；社团色落 `tokens.json`（§9.1）。

## 12. 局限性与只读声明

- 本轮为**只读现状查证**，未运行测试/构建、未启动服务、未访问真实外站、未接触生产库/凭据/图片、未派发其他席位、未提交。所有「未实现/部分实现」仅代表本轮源码与既有报告核对，不代表整批验收或外站联调通过。
- 真实联网样本（三站实际反查、`not found` 移动、通知、分辨率筛选即时生效）的端到端验收按用户授权留待后续整改与实机阶段，本单不提前实施。
- 工作树存在大量并行未提交改动；本报告不替并行任务作结论，引用的行号为本轮读取时点。
- 已有历史报告（`report-group-reverse-image-search-gap.md`、`report-group-link-one-click-import.md`、`report-resolution-admission-options.md`、`report-circle-and-download-grill.md`、`report-circle-attribution-and-badge.md`）作为原材料复用，未重复调查已确证项。