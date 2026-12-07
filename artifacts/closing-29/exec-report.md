# CLOSING-29 执行报告（B01 1 行 + B02 18 行）

- 批次：B01 / B02（跨批补缺单）
- 日期：2026-12-07
- 范围：`artifacts/acceptance-final/gap-scan-report.md` 中归属 B01 的 1 行与 B02 的 18 行 `未实现` G-CAND 条目（共 19 行）；另同步修正 1086 的账目状态（矩阵原已 `已实现`、`fill.json` 仍为 `未实现`）。
- 交付：产品实现（`src/`）、seq 前缀回归用例（`tests/`）、验收矩阵与 B01/B02 `fill.json`/`rule-table.md` 同步、本报告；未提交 git。

## 0. 结论

19 行矩阵条目全部 `已实现`，每行均有实现坐标与可运行用例；工作副本矩阵的 B01/B02 行已无 `未实现`。最终态全量串行测试 **2849 tests / 2848 pass / 0 fail / 1 skipped**；代码文件体积 **CODE_COUNT=0**；四支校验器与需求包核查全部 PASS。B01/B02 批次账中仍有与本单 19 行无关的流程/GM 残项，见 §7。

## 1. 范围与账目同步

### 1.1 本单 19 行

B01（1 行）：536。

B02（18 行）：9、49、60、76、88、90、92、93、94、95、96、97、98、99、100、101、1087、1088。

另：1086（G-CAND-108）在矩阵中原本已是 `已实现`，但 `artifacts/B02/fill.json` 仍为 `未实现`，属扫描报告登记的账目不一致；本单按实际实现补齐证据并把 fill 状态改为 `已实现`。

### 1.2 同步方式

- 矩阵：只改第 7—10 列（实现位置、验收计划、实际证据、状态），前六列与原件逐行逐字一致；保留 BOM 与 CRLF，557 行（536 G + 19 后发 + 表头 + 末尾空行）。
- `fill.json`：按 seq 写回 `loc`、`plan`、`ev`、`status`，并在 `notes` 追加 CLOSING-29 说明。
- `rule-table.md`：用 `node tools/export-batch-table.mjs B01`、`B02` 从 fill 再生，两载体同源。
- 账目脚本 `artifacts/closing-29/sync-ledgers.mjs` 为一次性施工工具，交付前删除；矩阵与 fill 的最终内容以本报告 §2 为准。

## 2. 逐行落点与可运行证据

下表共 20 行：前 19 行为本单矩阵缺口（B01 1 + B02 18）；末行 1086 为账目一致性补录（矩阵原本已 `已实现`，本单修正 fill 状态并补强证据），不计入 19 行缺口。

| CSV 行 | 规则 | seq | 实现位置 | 可运行证据 |
| ---: | --- | ---: | --- | --- |
| 537 | G-CAND-557 | 536 | `src/server/arbitration/pending-queue.js:8-78`（五字段缺一 400、同编号重复 409、只追加 resolve）；`src/server/arbitration/routes.js:5-24`（GET/POST `/api/arbitration/pending`、POST `/:id/resolve`）；`src/server/main.js:120`（组合根装配，落 `<dataDir>/pending-arbitration.jsonl`）；`src/server/http/routes.js:279`（HTTP 面接线） | `tests/unit/arbitration/536-pending-queue.test.mjs:26/35/53`；`node --test tests/unit/arbitration/536-pending-queue.test.mjs` → 3 pass 0 fail |
| 10 | G-CAND-09 | 9 | `src/server/platform/adapters/konachan.js:10-13`（`KONACHAN_ORIGIN` 唯一常量 `https://konachan.com`）；`src/server/wiring/platform-clients.js:14`（K 客户端 origin 只取该常量） | `tests/unit/platform/9-konachan-com-only.test.mjs:14/26`；`node --test tests/unit/platform/9-konachan-com-only.test.mjs` → 2 pass 0 fail |
| 50 | G-CAND-54 | 49 | `src/server/platform/network-health.js:15-41`（`isLineFault`、`verifyLine`、`pickHealthyLine`）；`src/server/platform/accounts/login.js:73`（S06-B 用真实会话核验在环境代理/直连间自愈，不额外探测） | `tests/integration/platform/49-network-self-heal.test.mjs:31/50`；`node --test tests/integration/platform/49-network-self-heal.test.mjs` → 2 pass 0 fail |
| 61 | G-CAND-65 | 60 | `src/server/platform/adapters/registry.js:46-73`（单源 disable/enable，拒绝基础 P/Y/D，不删三序与管理数据）；`src/server/platform/source-routes.js:20-34`（disable/enable 端点）；`src/server/wiring/platform-clients.js:48`（`activeAccountsOf` 只枚举 active） | `tests/unit/platform/60-source-toggle.test.mjs:20/34/48`；`node --test tests/unit/platform/60-source-toggle.test.mjs` → 3 pass 0 fail |
| 77 | G-CAND-82 | 76 | `src/server/platform/source-priority-defaults.js:3-11`（image=P,Y,D；name/tag=Y,D,P）；`src/server/platform/priority.js:32-75`（新源三序队尾、基础子序列不可逆序、可选枚举只含 active） | `tests/unit/platform/76-new-source-tail.test.mjs:22/29/47`；`node --test tests/unit/platform/76-new-source-tail.test.mjs` → 3 pass 0 fail |
| 89 | G-CAND-94 | 88 | `src/server/platform/adapters/registry.js:75-164`（Booru 实例输入校验、六阶段验收全过才 active）；`src/server/platform/source-routes.js:36-44`（`POST /api/sources/instances`） | `tests/integration/platform/88-instance-registration.test.mjs:66/85/94`；`node --test tests/integration/platform/88-instance-registration.test.mjs` → 3 pass 0 fail |
| 91 | G-CAND-96 | 90 | `src/server/wiring/startup-jobs.js:7`（启动编排唯一入口）；`src/server/main.js:413`（组合根调用 `startStartupJobs`）；`src/server/platform/refresh.js:151-185`（缓存先行、逐管理账号核验、同轮去重） | `tests/integration/platform/90-startup-refresh.test.mjs:22/54`；`node --test tests/integration/platform/90-startup-refresh.test.mjs` → 2 pass 0 fail |
| 93 | G-CAND-98 | 92 | `src/server/preview/detail-channel.js:7-41`（详情用尽全部 8 个合格口、429 冷却停止、非线路故障停）；`src/server/platform/port-pool.js:263`（`detailPorts`）；`src/server/download/transfer.js:94-136`（P 原图共享池、最多 4 个备用口）；`src/server/cover/fetcher.js:192`（封面池换口） | `tests/integration/platform/92-eight-ports-consumers.test.mjs:14`；`node --test tests/integration/platform/92-eight-ports-consumers.test.mjs` → 1 pass 0 fail |
| 94 | G-CAND-99 | 93 | `src/server/platform/port-pool.js:145`（每口 3 槽合计）、`:271`（`acquire` 统一图片槽）；`src/server/download/transfer.js:102`（original 共用池）；`src/server/preview/hd.js:83`（preview 共用池） | `tests/integration/platform/93-shared-three-slots-consumers.test.mjs:13`；`node --test tests/integration/platform/93-shared-three-slots-consumers.test.mjs` → 1 pass 0 fail |
| 95 | G-CAND-100 | 94 | `src/server/platform/port-pool.js:189-215`（`rankOf`：preview 优先、download 超 `FAIRNESS_WAIT_MS` 升到 0、background 最后）；`src/server/download/transfer.js:103`（download 层）；`src/server/preview/hd.js:83`（background 预取） | `tests/integration/platform/94-preview-download-fairness-consumers.test.mjs:14/43`；`node --test tests/integration/platform/94-preview-download-fairness-consumers.test.mjs` → 2 pass 0 fail |
| 96 | G-CAND-101 | 95 | `src/server/preview/detail-queue.js:11-129`（当前详情直通、离开未完成入 LIFO）；`src/server/preview/detail-channel.js:7`（详情通道）；`src/server/preview/routes.js:28-49`（GET 走 `detail.open`）、`:67-75`（leave） | `tests/integration/preview/95-detail-direct.test.mjs:11/36/49`；`node --test tests/integration/preview/95-detail-direct.test.mjs` → 3 pass 0 fail |
| 97 | G-CAND-102 | 96 | `src/server/preview/detail-queue.js:11`（独立调度，不调用 `pool.acquire/run`）；`src/server/preview/detail-channel.js:7-41`（独立传输）；`src/server/platform/port-pool.js:263`（候选仍以 8 口为上限） | `tests/integration/preview/96-detail-isolation.test.mjs:10/21`；`node --test tests/integration/preview/96-detail-isolation.test.mjs` → 2 pass 0 fail |
| 98 | G-CAND-103 | 97 | `src/server/preview/detail-queue.js:9`（`DETAIL_CONCURRENCY=2` 受控并行）、`:48-61`（pump：已开始任务不因后来者取消） | `tests/integration/preview/97-detail-parallel.test.mjs:10`；`node --test tests/integration/preview/97-detail-parallel.test.mjs` → 1 pass 0 fail |
| 99 | G-CAND-104 | 98 | `src/server/preview/detail-queue.js:59`（`background.pop()` 严格 LIFO，无年龄晋升/例外） | `tests/integration/preview/98-detail-lifo.test.mjs:10`；`node --test tests/integration/preview/98-detail-lifo.test.mjs` → 1 pass 0 fail |
| 100 | G-CAND-105 | 99 | `src/server/preview/detail-key.js:3-5`（`scope#workId#pageKey`，队列与缓存共用）；`src/server/preview/detail-queue.js:76-109`（只入实际打开过的页，重复打开复用任务）；`src/server/preview/routes.js:28-49`（实际打开触发 open） | `tests/integration/preview/99-detail-multipage.test.mjs:11/38`；`node --test tests/integration/preview/99-detail-multipage.test.mjs` → 2 pass 0 fail |
| 101 | G-CAND-106 | 100 | `src/server/preview/detail-queue.js:116-126`（`clear()` 清空等待项与在途跟踪）；`src/server/http/routes.js:249`（进程退出统一 clear） | `tests/integration/preview/100-detail-process-only.test.mjs:8`；`node --test tests/integration/preview/100-detail-process-only.test.mjs` → 1 pass 0 fail |
| 102 | G-CAND-107 | 101 | `src/server/preview/cache.js:9-17`（`ttlMs=24h`）、`:45-54`（到期删除并重取）、`:68`（`expiresAt=成功写入时刻+ttl`，命中不续期） | `tests/integration/preview/101-detail-cache-24h.test.mjs:14`；`node --test tests/integration/preview/101-detail-cache-24h.test.mjs` → 1 pass 0 fail |
| 103 | G-CAND-108 | 1086 | `src/server/preview/cache.js:68`（`expiresAt` 固定从成功写入起算）、`:45-54`（过期删除后重取重新计时）、`:81-83`（get 命中路径） | `tests/integration/preview/1086-detail-cache-ttl-start.test.mjs:14/41`；`node --test tests/integration/preview/1086-detail-cache-ttl-start.test.mjs` → 2 pass 0 fail |
| 104 | G-CAND-109 | 1087 | `src/server/preview/cache.js:93-97`（clear 丢弃已完成临时字节）；`src/server/preview/detail-queue.js:116-126`（clear 丢在途跟踪）；`src/server/http/routes.js:249-250`（退出统一 clear） | `tests/integration/preview/1087-detail-exit-discard.test.mjs:9/26`；`node --test tests/integration/preview/1087-detail-exit-discard.test.mjs` → 2 pass 0 fail |
| 105 | G-CAND-110 | 1088 | `src/server/preview/detail-key.js:3-5`（key 含 scope，队列与缓存共用）；`src/server/preview/cache.js:9-17`（`versionOf`）、`:45-54`（版本不一致安全失效）；`src/server/preview/hd.js:92-118`（详情取图） | `tests/integration/preview/1088-detail-cache-scope-version.test.mjs:7/31`；`node --test tests/integration/preview/1088-detail-cache-scope-version.test.mjs` → 2 pass 0 fail |

## 3. 实现簇说明

### 3.1 seq 536：五字段待核队列

- `pending-queue.js` 是唯一载体：`FIELDS=id/conflict/evidencePath/risk/verification`，缺一即 400；同编号重复 409；`resolve` 只追加 `resolve` 事件，不改写原 `add` 行；`fold` 只折叠状态。
- `routes.js` 只转发队列，不复制校验；`main.js` 在组合根构造一次并挂到 `/api/arbitration/pending`。
- 队列为空不阻塞任何模块；未找到真实冲突时不凭空阻塞。

### 3.2 来源适配与网络（9/49/60/76/88/90）

- 9：K 的 origin 只来自 `KONACHAN_ORIGIN`，数据库中的 `.net` 值不参与客户端构造；`tools/scan-konachan-net.mjs` 负向扫描 `src/` 命中 0。
- 49：`pickHealthyLine` 进入真实登录会话核验链；只有 `connection/timeout/read_failed` 换线，403/429 停在当前线路，不额外发探测请求。
- 60：`registry.disable/enable` 只动 `source_adapter.state`；基础 P/Y/D 拒绝；未验收源不得借 enable 绕过验收；`activeAccountsOf` 让已关闭源退出发现/抓取枚举。
- 76：新源三序队尾登记；基础子序列不可逆序；可选枚举只含 `active`。
- 88：实例输入只接受 Booru 实例 origin；六阶段全过才 active 并进入三序队尾；协议不兼容/认证未拒绝/缺原图/缺 tag 端点均不得 active。
- 90：启动编排拆到 `wiring/startup-jobs.js`，组合根只调用一次；`startupRefresh.startRound` 只在启动编排调用（用例静态扫描）；缓存先行事实先于在线核验；逐管理账号核验、同轮去重。

### 3.3 端口池四类消费方（92/93/94）

- 元数据 `record-fetcher` 走 `pool.run`（`ajax/catalog`）；封面 `cover/fetcher` 走 `pool.acquire`（`image/cover`）；高清预取 `hd.fetchPrefetch` 走 `pool.run`（`image/preview`）；正式原图 `transfer` 走 `pool.acquire`（`image/original`）。
- 详情通道 `detail-channel` 使用 `pool.detailPorts` 的全部合格口，不调用 `acquire/run`，不占每口 3 槽；429 只登记冷却并停止，403/404 不换口。
- 普通池的 `switchPort` 最多 4 个备用口；`rankOf` 保持 preview 优先、download 公平晋升、background 最后。

### 3.4 详情调度（95—100）

- `detail-queue.js` 只做调度：`open` 当前详情立即入场（受控并行 2），`leave` 未开始任务进入后台 LIFO，已开始任务不中断；`background.pop()` 严格 LIFO；`clear()` 进程退出丢弃等待项与在途跟踪。
- `detail-key.js` 提供唯一页身份键，队列去重与缓存键共用，避免两处格式漂移。
- `routes.js` 的 `GET /api/preview/hd/:workId` 走 `detail.open`，`POST /api/preview/detail/leave` 走 `detail.leave`；前端 `PreviewDialog.vue` 在关闭、切图、销毁时发 leave 通知。

### 3.5 详情缓存（101/1086/1087/1088）

- `cache.js` 的 TTL 从成功写入起算，命中只刷新 LRU 次序不续期；过期删除后再次访问才重取；失败不入缓存。
- `clear()` 递增 generation，迟到结果不落缓存；应用内 leave 不清已完成缓存；退出路由统一调用 `detailQueue.clear()` + `previewCache.clear()`。
- 缓存 key 含 `scope`，`versionOf` 在命中时比较版本；作用域/版本变化安全失效；失败不冒充有效缓存。

## 4. seq 76 权威口径校正（重要观察）

施工前代码种子为 image `Y>P>D`、tag `Y>P>D`，与现行规则原文相反。本单按规则校正为：

- image：`P > Y > D`
- name：`Y > D > P`
- tag：`Y > D > P`

依据（逐字核验，均来自 `ledger/rules.jsonl`）：

- `G-CAND-82`（seq 76）：图片 `P＞Y＞D`；名称及标签 `Y＞D＞P`。
- `GM-019`（seq 643）、`GM-131`（552）、`GM-199`（666）、`GM-200`（667）、`GM-245`（671）、`GM-323`（674）：跨平台展示/排序 `P>Y>D`。
- `GM-310`（610）：标签 `Y＞D＞P`，并明确「不混淆图片展示来源 P＞Y＞D、画师名称来源 Y＞D＞P」。
- `RUN-06`（1072）、`G09`（1036）、`S03-2`（1091）：正式原图 `P>Y>D`；名称/标签 `Y>D>P`；三序独立。

改法：只改唯一权威 `src/server/platform/source-priority-defaults.js`，`priority.js`、`display-source.js` 从该常量派生/引用；不建兼容层、不保留旧顺序分支。受影响的测试夹具按新顺序校正（settings 514/515/516/84、e2e 516、B12 832/960、crawl 611、priority/works-metadata/sort-key/external-links 等），断言的是规则真值而不是为通过而放宽。

## 5. 最高要求第 2—5 项逐条自证

### 5.1 模块化（第 2 项）

- **依赖接口不依赖实现**：`http/routes.js` 只 import 各模块导出的工厂（`createDetailChannel`、`createDetailQueue`、`createSourceRoutes`、`createArbitrationRoutes`）；`hd.js` 只 import 既有导出 `displaySourceOf`、`previewFallbackPermitted`、`classifyOutcome`、`httpGet`；`detail-channel.js` 只 import 导出的 `isLineFault`；`startup-jobs.js` 只 import 导出的 `startCacheMaintenance`、`createStartupArtistRenameWiring`、`discoverPendingArtists`。路由/队列/注册表均通过参数注入，不读写对方内部字段。
- **单一职责**：新增模块逐个回答「移走该问题，哪些输出一起失效」——`pending-queue`/`arbitration/routes` 全部输出随待核队列消失；`source-routes` 四条路由随图源状态 HTTP 面消失；`detail-channel` 的 `run/tried/cooldown` 随详情传输消失；`detail-queue` 的 `open/leave/clear` 随详情调度消失；`startup-jobs` 的全部启动时序随启动编排消失；`detail-key` 的键随页身份问题消失。`hd.js` 保持单一「高清取图」问题，详情/预取只是两个 loader；`platform-clients.js` 保持单一「来源可用性与客户端构造」问题。无「还…还…顺手…」型模块。
- **组合优先于继承**：新增代码 `extends` 计数为 0（`rg "\bextends\b"` 在新增/改动模块无命中）；复用一律工厂注入与组合根装配（`createRoutes(deps)`、`startStartupJobs({...})`、`createHdFetcher({pool, detailChannel})`）。
- **状态纪律**：新增模块无模块级可变状态；`detail-queue` 的 `tasks/background/running`、`cache` 的 `entries/inflight/generation`、`refresh` 的 `round` 都在工厂闭包内，随实例创建/销毁；未新增 `@state-holder` 持有者，现有 `store.js`/`panel-stream.js` 及 `main.js` 组合根槽未改登记方式。
- **20 KB**：`CODE_COUNT=0`；最大代码文件 `tests/integration/waterfall/view.test.js` 19,926 B，`src/server/main.js` 19,109 B；新增文件均 < 5 KB。编码前按功能拆分，无压缩/生成绕过。

### 5.2 禁止补丁套补丁（第 3 项）

- seq 76 只在 `source-priority-defaults.js` 修正一次，所有消费方读同一常量/解析器；没有第二套顺序、没有旧顺序兼容分支。
- 详情缓存/队列/通道各只有一个权威实现；路由只转发，不在路由层复制 TTL、LIFO、429 规则。
- 图源状态只在 `adapters/registry.js` 写 `source_adapter.state`；`source-routes.js` 只调用注册表；`activeAccountsOf` 只读状态，不另建开关。
- 待核队列只有 JSONL 追加载体；`resolve` 不改写历史行，无迁移修补基线。
- `startup-jobs.js` 是从 `main.js` 按功能边界拆出的原启动序列，`main.js` 不再保留第二份；不是在新文件上再套补丁。

### 5.3 禁止给不存在的东西加判定（第 4 项）

- 新公开面均有生产调用方：`pendingArbitration` → `http/routes.js:279`；`adapterRegistry` → `http/routes.js:225`；`detailQueue/detailChannel` → `http/routes.js:238`、`hd.js`；`startup-jobs` → `main.js:413`；`detailKeyOf` → `cache.js` + `detail-queue.js`；`activeAccountsOf` → `main.js:353`；`validateInstanceInput` → `runVerification`；`detailPorts` → `detail-channel.js`。
- 不重复校验上层不变量：路由不重复五字段校验（队列做）；`source-routes` 不重复基础源判定（注册表做）；`preview/routes` 不重复 TTL/版本判定（缓存做）。
- 未新增不可达分支或「以后可能」回退；`detail-channel` 的 `pool==null` 与 `hd.js` 的无池分支是既有纯函数/单测装配缝，生产组合根始终注入真实池/通道，不改变用户行为。

### 5.4 必须留下良好的修改空间（第 5 项）

- 页身份只表示一次（`detail-key.js`），队列与缓存不再各写一份 `keyOf`；改键格式只改一处。
- 来源默认顺序只表示一次（`source-priority-defaults.js`）；改默认顺序只改常量，解析器/展示面自动跟随。
- 启动时序集中在 `startup-jobs.js`；新增启动步骤只改一个文件，`main.js` 不膨胀。
- 路由层保持薄；新增图源动作只在 `source-routes.js` 加一个 handler，不改注册表消费方。
- `hd.js` 的 `fetchThrough(loader)` 共享候选排序/回退，详情与预取只差一个 loader；新增通道只加一个 loader，不复制整段取图逻辑。
- 小改动影响面：TTL 只动 `cache.js`；详情换口只动 `detail-channel.js`；图源开关只动 `registry.js`；无需跨多文件同步同一事实。

## 6. Gate 运行记录（最终态）

| 命令 | 结果 |
| --- | --- |
| `node --test --test-concurrency=1` | `tests 2849` / `pass 2848` / `fail 0` / `cancelled 0` / `skipped 1` / `todo 0`，duration 846,721.96 ms，exit 0 |
| 代码文件体积检查（`src/`、`tests/`，扩展名 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`，>20000 B） | `CODE_COUNT=0` |
| `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B01` | `PASS BATCH-TABLE B01`（已实现 1 / 未实现 8 / 不涉及 1） |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（已实现 46 / 未实现 18 / 不涉及 4 / 待依赖 7） |
| `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=2012` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`（files=102、G=536、nonG=572、module_G_coverage=536、old_implementation_payloads=0） |
| 证据锚点范围自检（19 行 loc/ev 的 `path:line` 均在文件行数内） | 108 anchors / 0 bad |

说明：过程中一次与其它 `node` 进程并行的全量运行在 `tests/integration/restore/799-pending-nonblocking.test.js:126` 出现时序抖动；该用例单独连续 5 次 5/5 通过，最终在无并行负载下串行全量复跑 0 fail，上表以最终态为准。

## 7. 未纳入本单的账面残项

本单只关闭 gap-scan 中 B01/B02 的 19 行矩阵条目，不把批次账里的其它记录冒充为已实现：

- B01 `fill.json` 仍有 8 行非矩阵流程/治理记录为 `未实现`（G01、G10、G04-SOURCE-AUDIT、1061、1062、1063、1064、1065）；这些是基线盘点/流程约束，不是产品功能，未在本单范围。
- B02 `fill.json` 仍有 18 行非矩阵记录为 `未实现`，包括 103/104（与 1087/1088 同规则的 G_CURRENT 平行记录，验收计划更宽：三种终止路径、源变化/权限变化/损坏三类注入等）、以及 GM-012/060/076/208/296/312/174/188/212/215、G09/RUN-06/R09-IMAGE-SHARED-03/R09-DETAIL-BG-01/S03-2/S06 等符号面/包内不可核条目。它们不在 gap-scan 的 19 行矩阵缺口内；本单不据此宣称已实现。

## 8. 交付物与提交状态

- 新增 `src/`：`arbitration/pending-queue.js`、`arbitration/routes.js`、`platform/source-routes.js`、`preview/detail-channel.js`、`preview/detail-queue.js`、`preview/detail-key.js`、`wiring/startup-jobs.js`。
- 修改 `src/`：`main.js`、`http/routes.js`、`platform/network-health.js`、`platform/accounts/login.js`、`platform/adapters/registry.js`、`platform/port-pool.js`、`platform/priority.js`、`platform/source-priority-defaults.js`、`platform/http-get.js`、`wiring/platform-clients.js`、`wiring/download-domain.js`、`download/transfer.js`、`download/domain.js`、`cover/fetcher.js`、`preview/cache.js`、`preview/hd.js`、`preview/routes.js`、`waterfall/display-source.js`、`web/waterfall/PreviewDialog.vue`。
- 新增 `tests/`：20 个 seq 前缀用例（536、9、49、60、76、88、90、92、93、94、95—101、1086—1088）＋ `tests/integration/platform/_pool-recorder.js`、`tests/unit/preview/_detail-helpers.js`。
- 修改 `tests/`：优先序校正的 settings/e2e/B12/crawl/platform 夹具（见 §4）。
- 账目：`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B01/fill.json`、`artifacts/B01/rule-table.md`、`artifacts/B02/fill.json`、`artifacts/B02/rule-table.md`。
- 未提交 git；未修改生产实例/数据库/凭据。

## 9. 逐项表态（最高要求第 2—5 项）

- **第 2 项（模块化）**：不违反。新增/改动模块只依赖导出接口；每个模块的输出随其单一问题共灭；无新增 `extends`；无新增模块级可变状态/未登记 `@state-holder`；`CODE_COUNT=0`。
- **第 3 项（禁止补丁套补丁）**：不违反。seq 76 只在唯一权威常量修正，详情缓存/队列/通道与图源状态各只有一个权威实现，路由只转发，无覆写/旁路/兼容层/后置迁移。
- **第 4 项（禁止给不存在的东西加判定）**：不违反。新公开面均有生产调用方；不在路由层重复上层校验；无不可达分支、无「以后可能」回退；无新增设置/UI/开关。
- **第 5 项（必须留下良好的修改空间）**：不违反。页身份、来源默认顺序各只表示一次；启动时序集中一处；路由与取图 loader 保持薄；小改动只动对应模块，不需要跨多文件同步同一事实。
