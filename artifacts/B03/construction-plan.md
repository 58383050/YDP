# B03 施工方案（定稿 r2）

- 依据：`AGENTS.md` §7.3；`ledger/SCHEDULE.md` B03；`ledger/BATCH_PLAN.md` §2/§6；`artifacts/B03/rule-table.md`（196 行，两审通过）。
- 本文件只回答四件事：模块怎么分、文件放哪里、怎么构建、每条规则落在哪个文件的哪个符号。
  **规则是什么、怎么判，一律回 `02_现行规则原件_已修正/` 与 `artifacts/B03/rule-table.md` 的 loc/plan 列**，本文件不复述。
- 本文件是方案，不是证据；不修改 `02`、`ledger/`、`tools/`、`artifacts/B03/fill.json`、`rule-table.md`。
- 已定裁定（用户 2026-11-04，原文三项）：C1＝本机 Node 进程 + 回环 Web；C3＝用 `node:sqlite`；C12＝回车或点搜索时同步查一次，输入过程与自动行为不联网。
  裁定之外的落地方式（同端口、迁移方式、重试策略等）见 §10.1，标「实现细节」，不属裁定。
- 本文件过目前不写任何产品代码。

## 0. 一页结论

| 项 | 取值 |
|---|---|
| 交付形态 | 本机 Node 进程 + 回环 Web 前端（同一仓库、同一工具链），非 userscript 注入 |
| 规则落点 | 196 / 196 条各有一处主落点，见 §7；无一条落在两个文件上「各实现一半」 |
| 模块数 | 服务端 6 个域 + 前端 3 个域 + 基座；文件清单见 §2.5 |
| 新增依赖 | 服务端 0 个（全用 Node 标准库）；前端 2 个、构建 3 个、测试 1 个，见 §2.4 |
| 需你裁定 | 0 项功能问题；3 项已由你 2026-11-04 裁定（C1/C3/C12），§10 其余 9 项为 `[选择]` 供你否决或改选；§10.1 的 3 项是实现细节，非裁定、可改 |
| 需回一审的内容层变更 | 4 项：seq 129 的 plan(3)、seq 558 的 plan(3)（r6 已改）、notes[0] 实测重写、notes[15] 授权登记；均已改，待一审 r8 收口 |
| 他批依赖 | B02（会话/网络）、B04（行级任务状态）、B05（瀑布流）、B06（下载）、B08（F13 入口）、B10（图库根与端口设置界面）——均为接口接缝，见 §13.1 |

## 1. 范围与出口

### 1.1 本批负责（A 块）

| 项 | 条数 | 范围 |
|---|---:|---|
| B03-01 画师身份、绑定、卡片与展示 | 126 | 身份写域、账号健康、作品归属与审核、画师侧栏全部展示面 |
| B03-02 1an 画师目录增删改与本地同步 | 29 | 图库路径、扫描、改名/合并、存在性核查、移除编排 |
| B03-03 画师跨平台身份绑定与命名 | 28 | 绑定仲裁、标准名/别名、归档状态机 |
| B03-04 引用记录 | 13 | 无独立代码；证据取 B03-01 同源产物（§7 已逐条指向） |

### 1.2 本批接收（B 块）

- **B03-R1 / seq 88（归属 B02）**：只验 `artifacts/B02/rule-table.md` 该行**实现位置列（loc）**中指向本批的部分——画师人工确认与禁错跨源关联。执行口径见 §9.3。

### 1.3 断言随批执行

- `SUP-06`、`SUP-11`、`SUP-13`（均在 B03-01）。其余 SUP 项归 B04-01 / B08-02，本批不代验。
- 三条的验收范围按 `ledger/DECISION_LEDGER.md` 原句收窄，见 §9.4。

### 1.4 出口定义

1. 196 条逐条有 `文件:行` 或 `用例名`，且该断言的运行证据在 `artifacts/B03/evidence/` 可复跑得到。
2. B03-R1 有独立记录；SUP-06/11/13 有独立记录。
3. 三支校验器仍 PASS，且 `src/`、`tests/` 未进入 `ledger/` 的任何机械校验（它们不读 `src`）。

## 2. 运行形态与基线（E0）

### 2.1 形态

```
[浏览器]  http://127.0.0.1:<port>/         ← 同一端口：静态前端 + /api
    │  只发 /api 请求（无任何外部域名请求）
    ▼
[本机 Node 进程]
    ├─ http 层：路由、JSON、静态文件
    ├─ 身份 / 归属审核 / 账号健康 / 本地图库 四个写域
    ├─ artist-panel 读模型 + SSE
    ├─ 后台工作器：探活调度；识别为提交时同步调用（唯一出网点：platform/http-get.js）
    └─ node:sqlite 单文件库 + 1an 图库目录（真实文件 I/O）
```

理由：本地目录操作、跨月定时探活、多实例访问在 02 中都是「本机后端进程」的事实（B02 的 822—824 引用），浏览器内无法承载；`G-CAND-03` 把来源主页作为**外链**打开，说明本产品不是站点内注入。

### 2.2 技术栈（版本锁定，写入 `package.json`）

| 层 | 选型 | 说明 |
|---|---|---|
| 运行时 | Node ≥ 24（`engines.node: ">=24"`） | 仅用标准库：`node:http` / `node:sqlite` / `node:fs` / `node:test` |
| 前端框架 | `vue@2.7.16` + `vuetify@2.7.2` | 与冻结脚本加载的版本逐号一致，视觉基线不重建 |
| 构建 | `vite@5.4.x` + `@vitejs/plugin-vue2@2.3.x` + `sass` | 只做 SFC 编译与打包；不引入 SSR、不引入 TS |
| 测试 | `node:test`（单元/集成）+ `@playwright/test`（E2E，仅 Chromium） | 几何、键盘、指针时序判据必须真实浏览器 |

### 2.3 构建与脚本

| 脚本 | 作用 |
|---|---|
| `npm run dev` | 两个进程、同一端口：`vite build --watch`（输出 `dist/web/`）+ `node --watch src/server/main.js`；浏览器只访问 `127.0.0.1:<port>`（默认 3001） |
| `npm run build` | `vite build` → `dist/web/`；服务端不打包，直接运行源码 |
| `npm start` | `node src/server/main.js`：打开库 → 挂路由 → 监听 127.0.0.1:<port> → 打印访问地址**不自动拉起浏览器**（824 的打开方式归 B02） |
| `npm test` | `node --test tests/unit tests/integration` |
| `npm run test:e2e` | Playwright，前置 `npm run build` 并由测试自起服务进程 |

端口：只在 `config.js` 一处；交付与开发都只有这一个端口（静态前端 + `/api` 同源）。不设第二个前端端口、不设代理。同端口是落地方式（§10.1 D1），不是用户裁定。

### 2.4 依赖清单

| 依赖 | 类型 | 为什么必须 |
|---|---|---|
| `vue@2.7.16`、`vuetify@2.7.2` | prod | 冻结脚本同版本视觉基线 |
| `vite`、`@vitejs/plugin-vue2`、`sass` | dev | SFC 编译与 Vuetify 主题变量编译 |
| `@playwright/test` | dev | 500px 几何、重叠检测、指针/键盘时序无替代 |

不引入：Express/Fastify（`node:http` 足够）、ORM、状态库、i18n、TypeScript、日期库、uuid 库（用 `crypto.randomUUID`）。

### 2.5 目录

```
src/
  server/
    main.js                  进程入口与装配（组合根：注入 db、clock、fetch、路径）
    config.js                端口、数据目录、图库根的唯一读取点
    http.js                  极简路由表 + JSON + 静态文件 + CSP
    errors.js                统一 badRequest/notFound（带 status，无 import）
    db.js                    打开库、按序号执行迁移、`user_version`
    db/migrations/
      001_identity.sql       身份域完整表（含证据列，一次成型）
      002_attribution.sql    归属与审核域表
      003_account_health.sql 账号健康域表
      004_library.sql        本地图库域表
    identity/
      repository.js          身份域表读写（唯一写入口）
      account-guard.js       账号存在性守卫 requireAccount（唯一实现；names 不 import binding）
      names.js               标准名/别名/改名历史/检索
      binding.js             绑定仲裁与账号写入（唯一绑定写路径）
      conflicts.js           只读冲突检测（不写）
      societies.js           社团身份与关系
      identify.js            单条 URL/编号识别：提交时同步一次出网检索（经 platform/http-get），结果直接返回候选；无队列、无 worker、无请求表
      routes.js              /api/artists*、/api/accounts*、/api/identity*、/api/identify
    attribution/
      repository.js          归属域表读写
      ownership.js           作品归属、参与、待核集合、社团归档决策
      review.js              审核事项、结论、撤销、审计
      ai-proposals.js        AI 建议与人工确认闸门
      routes.js              /api/review*、/api/attribution*
    artist-panel/
      query.js               侧栏读模型（跨域只读组装，不写表）
      stream.js              SSE：变更事件广播
      routes.js              /api/artist-panel*
    account-health/
      repository.js          健康域表读写
      faults.js              故障记录、归并、主待办与事件历史
      probe-plan.js          纯函数：阶段、间隔、锚点、按经过时间选档、离线补检的间隔重排、7 天复检节奏
      probe-verdict.js       纯函数：结果分类（成功/不确定/仍未恢复）
      probe-runner.js        调度执行、在途作废与审计（间隔重排与 7 天节奏在 probe-plan.js）
      human-actions.js       停用/正常：幂等、保存顺序、优先级、冷却
      routes.js              /api/accounts/:id/action、/api/accounts/:id/faults
    library/
      repository.js          图库域表读写
      path-config.js         图库根、备份目录派生、路径切换闸门
      naming.js              纯函数：标准名→目录名、图片名替换、非法字符映射
      scanner.js             文件夹级同步、启动/手动扫描、路径不可用冻结
      renamer.js             改名、合并、失败分支
      presence.js            原图存在性核查（后台任务）
      removal.js             画师移除编排（唯一删除入口）
      repair.js              本地归档纠错（批准后执行）
      routes.js              /api/library*
    platform/
      http-get.js            唯一出网点（B02 将在此加代理/健康/限速）；调用方白名单见 §5.3
      sessions.js            已授权会话读取（当前返回无；B02 提供）
      profile.js             平台主页 URL 与身份标识解析（P/Y/D 分支；仅实现已明确的主页/标识解析，各平台判定细则 PENDING，本批不填）
  web/
    main.js                  挂载 Vue + Vuetify
    App.vue                  顶栏 + 内容槽 + 面板宿主 + 模态宿主（无左主导航）
    shell/
      tokens.json            颜色/尺寸/间距唯一出处
      theme.js               Vuetify 主题与 tokens 映射（明暗两套；明暗切换 B05 建面时重建）
      store.js               会话内 UI 状态（开合、模式、草稿、滚动、浮层）
      AppBar.vue             顶栏（本批只放面板开关；B05 在同类加控件）
    artist-panel/
      ArtistPanel.vue       覆盖层容器、开合、离栏收起、相邻定位、新增回执
      PanelHeader.vue       标题/搜索/排序/已选计数/批量区
      ArtistRow.vue         行结构、别名悬停、日期、勾选、社团类型标识（仅社团行）、单独查看、行内溢出
      RowStatus.vue         行内状态标签与两个入口
      SourceButtons.vue     P/Y/D、P1/P2、单账号状态色、右键处置、悬停说明
      OtherSourcesPopover.vue 其他来源浮层
      FastScroll.vue        右缘轨道、滑块几何、拖动浮窗
      EmptyState.vue        搜索无匹配空态与清空
      SearchCandidates.vue  候选摘要、证据展开（绑定入口①）
      ExceptionFilterBar.vue 异常筛选、计数、新增提示、退出
      SourceManagerModal.vue 居中模态来源管理（绑定入口②）
    review/
      ReviewWorkbench.vue   审核列表与路由定位
      ReviewItem.vue        单事项与结论动作
      EvidencePanel.vue     证据引用展示
tests/
  unit/                      纯函数与读模型
  integration/               路由 + 临时库 + 临时图库目录 + 本地假平台服务
  e2e/                       Playwright
```

## 3. 模块划分

分界线沿「变什么」切，不沿「页面哪一块」切：时间策略、结果分类、身份仲裁、本地命名、配色各自独立成点，所以改一条规则的语义只落到一个文件（§11 是这张表的使用版）。

### 3.1 模块表

| 模块 | 职责（一句话） | 拥有的表 | 对外 | 允许依赖 |
|---|---|---|---|---|
| `identity` | 画师、平台账号、别名、绑定、社团的身份事实 | 001 全部 | 写 API；供 `artist-panel/query` 只读 | `db`、`platform`（仅 `identify.js` 经 `http-get`） |
| `attribution` | 作品归属、参与关系、审核事项与结论、AI 建议 | 002 全部 | 写 API；供 query 只读 | `db` |
| `account-health` | 账号故障、探活计划与结果、人工处置 | 003 全部 | 写 API；供 query 只读 | `db`、`platform` |
| `library` | 图库路径、扫描、命名、改名、存在性、移除 | 004 全部 | 写 API | `db`、`identity`（只调用其用例函数建档） |
| `artist-panel` | 侧栏读模型与推送 | 无 | `GET /api/artist-panel`、SSE | 上述四域的只读查询 |
| `platform` | 出网与会话 | 无 | 函数调用 | 无 |
| `web/shell` | 布局、主题、路由、会话内状态 | 无 | — | `/api` |
| `web/artist-panel`、`web/review` | 展示与交互 | 无 | — | `shell`、`/api` |

### 3.2 三条硬纪律（结构性，不靠评审记性）

1. **表只有一个写者**：每张表只被其归属模块的 `repository` 写；跨域只读走 `query`/`repository` 的查询函数。改一张表只动一个 repository + 一个迁移文件。
2. **同一规则只有一个实现点**：绑定只经 `identity/binding.js`；命名只经 `identity/names.js`；探活时间只经 `probe-plan.js`；结果分类只经 `probe-verdict.js`；移除只经 `library/removal.js`；配色只经 `tokens.json`。§7 的表是这一点的逐条版本。
3. **依赖单向**：`web → /api → routes → 服务/纯函数 → repository → db`。禁反向 import；禁两个域直接读写对方的表。域间只允许调用对方导出的**用例函数**，且调用点必须登记在 §3.3，新增一处登记一行。

### 3.3 全部跨域调用点（新增一处就在这里加一行）

| 调用方 | 被调用 | 用途 |
|---|---|---|
| `library/scanner.js` | `identity/repository.js#ensureArtistFromFolder` | 目录出现新画师文件夹时建档（表仍由 identity 写） |
| `library/removal.js` | 各域 `clearForArtist(artistId)` | 移除画师时的分域清理 |
| `artist-panel/query.js` | `identity`/`attribution`/`account-health`/`library` 的只读查询函数 | 侧栏读模型组装（只读，不写表） |

```js
// removal.js 中的显式数组；B04/B05/B06 建好后各自加一行，不引入事件总线
const cleanups = [identityCleanup, attributionCleanup, healthCleanup];
```

## 4. 数据所有权与表

只列表、键、归属。非键列在实现时由具体 seq 推出，**不预置没有 seq 支撑的列**。

| 表 | 主键 / 唯一 | 归属 | 服务的规则组 |
|---|---|---|---|
| `artist` | id | identity | 537—561、565—567、571—577、583 |
| `artist_name` | id；唯一(artist_id,name) | identity | 26、72、541、550、562—564 |
| `account` | id；唯一(artist_id,platform,account_uid) | identity | 484—489、551、556—561 |
| `binding_candidate` | id | identity | 539、540、548、549、505 |
| `artist_selection` | artist_id | identity | 568（SUP-11/13 的断言对象） |
| `artist_fetch_scope` | artist_id | identity | 543、544、547、568 |
| `society` | id | identity | 472、474、476、477 |
| `society_relation` | id | identity | 476—478 |
| `work_attribution` | pid | attribution | 473、475、478、479、486、495、496、552 |
| `work_participant` | (pid,artist_id) | attribution | 473、475 |
| `review_item` | id；唯一(kind,subject_key) | attribution | 481—499、SUP-06 |
| `review_decision` | id | attribution | 492、494 |
| `ai_proposal` | id | attribution | 490、491 |
| `account_fault` | id | account-health | 144—184 |
| `fault_event` | id | account-health | 160、166、168、172 |
| `account_check` | account_id + kind | account-health | 145—169、560 |
| `account_action` | id | account-health | 154、161—164、167、170、171 |
| `library_config` | 单行 | library | 578—580 |
| `artist_folder` | artist_id | library | 565—567、589—593 |
| `local_file` | id；唯一(artist_id,rel_path) | library | 569、572、573、585—588 |
| `library_repair` | id | library | 497 |

`binding_candidate` 只存待人工确认的候选；548 的「不落库」指不写绑定/账号表，确认前 `account` 行数为 0。

迁移规则（实现细节，见 §10.1 D2）：只追加新编号文件，不改旧文件；开发期可删库重建，交付后不做回滚脚本。改列 = 新迁移 + 对应 repository，不写「兼容旧结构」的分支。

## 5. 接口面与界面边界

### 5.1 端点（全部 JSON，`/api` 前缀）

| 方法 | 路径 | 所属 | 性质 |
|---|---|---|---|
| GET | `/artist-panel?mode=&q=` | artist-panel | 只读 |
| GET | `/artist-panel/stream` | artist-panel | SSE，只读 |
| POST | `/artists/:id/selection` | identity | 写（勾选） |
| POST | `/identify` | identity | 写（用户提交的一次同步检索；经 `platform/http-get` 出网一次，返回候选；强证据按 seq 539 走 `writeBinding`） |
| POST | `/binding-candidates/:id/confirm` | identity | 写（绑定入口①，经候选确认） |
| POST | `/binding-candidates/:id/deny` | identity | 写 |
| POST | `/accounts` | identity | 写（绑定入口②，来源管理弹窗） |
| PATCH | `/accounts/:id` | identity | 写（改显示名/URL、标无效） |
| DELETE | `/accounts/:id` | identity | 写（来源管理：删除账号；不新增绑定入口） |
| POST | `/accounts/:id/action` | account-health | 写（正常/停用） |
| GET | `/identity/conflicts` | identity | 只读 |
| GET | `/review/items` | attribution | 只读 |
| POST | `/review/items/:id/decision` | attribution | 写 |
| POST | `/review/decisions/:id/undo` | attribution | 写 |
| POST | `/ai-proposals` | attribution | 写（外部 AI 流程写入建议；本批不内置模型调用） |
| POST | `/ai-proposals/:id/:verdict` | attribution | 写 |
| POST | `/attribution/:pid/owner` | attribution | 写 |
| GET | `/library/status` | library | 只读 |
| POST | `/library/root` | library | 写（切换） |
| POST | `/library/rescan` | library | 写（手动刷新） |
| POST | `/library/redownload` | library | 写（seq 588 触发面；只发触发，执行归 B06，已登记 588→738） |
| POST | `/library/repair/:id/apply` | library | 写（批准后执行，仅临时图库验） |

本地筛选（含 seq 66 的只读 UID 精确检索）走 `GET /artist-panel?q=`：只读、不出网、不写库。seq 588 的重新下载执行面归 B06（已登记 588→738）；B03 只保留触发端点，不实现下载执行。

**没有**端点：删除本地原图、触发抓取、暂停/取消任务、批量添加画师、分组/关注、私人备注、识别请求队列。

### 5.2 推送

单条 SSE 流，事件只有三类：`panel-changed`、`review-changed`、`library-changed`。载荷是「变了什么」，不推全量；前端收到后重取 `GET /artist-panel`。

### 5.3 裁定三与 C12 的落地（界面不驱动抓取）

裁定三的可观察面是各行 plan 已写的只读与「操作前后快照不变」断言（`notes[13]` 第 3 条），裁定三的证据只取这些断言；C12 单独授权「回车或点搜索」的一次提交检索。两者边界如下：

1. 前端只拼 `/api` 相对路径（本批不保留通用封装文件，M5 随首个消费者重建）；前端除来源主页 `<a href>` 外链外，无任何绝对外部 URL 的请求。外链是导航，不是抓取。
2. 服务端出网只有一个模块 `platform/http-get.js`，调用方是固定白名单，逐一列出：`account-health/probe-runner.js`（定时探活）、`identity/identify.js`（用户提交的一次检索）；B06 的下载器在 B06 加入此表。除列出的文件外，任何文件不得 import 它；`tests/unit/platform/egress-whitelist.test.js` 静态扫描 import 断言这一点。该扫描是工程守卫，只证模块依赖，不作为裁定三的通过条件；M0 阶段无文件时的空通过不计证据。
3. `http.js` 统一发 `Content-Security-Policy: connect-src 'self'`，交付与开发同值。这是部署加固：只限制前端脚本发起的连接类请求（fetch/XHR/WebSocket/EventSource/beacon），不覆盖 `<img>`/`<script>`/`<iframe>`，因此不作为裁定三的证据；裁定三仍以各行 plan 的只读与快照断言为准。

界面动作分两档（本条所称「自动行为」指界面动作：渲染/滚动/展开/开关弹窗/筛选/排序/勾选/SSE 重读，不含后台定时探活），这是 126 plan(4)「打开与编辑不触发筛选/跳转/自动查新」与 505 plan(4)「展开不触发全库抓取」的可执行边界：

| 档 | 动作 | 是否出网 |
|---|---|---|
| 自动 | 渲染、滚动、展开依据、开/关弹窗与浮层、筛选、排序、勾选、SSE 到达后重读 | 否，只读本地 `/api` |
| 提交 | 搜索框回车/点搜索（添加画师或 UID/URL 识别） | 是，一次请求（C12 授权范围） |
| 提交（他批） | 点下载（B06） | 是；出网依据在 B06 自身规则，不属 C12 |

提交的工程口径（实现细节，非裁定，见 §10.1 D3）：一次提交只发一次；失败在界面报错，不自动重试。搜索框输入过程只做本地筛选（含已入库画师的 UID 精确检索），不联网；只有提交才发——这与 seq 66 的只读精确检索同向。

### 5.4 目标路由（只做本批已有的目标）

目标解析（本批不保留文件；接口与语义不变，M5 随 seq 121/123 的侧栏入口落地）：

```js
openTarget(kind, id) // 返回路由或 null；null 时调用方按该行 plan 的既有失败反馈显示，不假跳转
```

本批不保留文件；M5 建面时只注册 `review` 目标（`#/review/:itemId?`），`task`（S04）与 `notification`（F13）由他批各加一行；seq 121/123 的落点仍为 M5 重建后的 `web/shell/routes.js`。未注册的目标不预置页面、不预置成功态，也不在 B03 造第二套任务/通知列表。

### 5.5 绑定入口只有两处（裁定一）

所有绑定写入只经 `identity/binding.js#writeBinding`。人工绑定入口只有两处：

- 入口①：`SearchCandidates.vue` → `POST /identify` 返回候选 → `POST /binding-candidates/:id/confirm`
- 入口②：`SourceManagerModal.vue` → `POST /accounts`

强证据自动关联（seq 539）由 `identify.js` 内部调用同一 `writeBinding`，不是人工入口，不新增界面，也不改变上述两处。`PATCH/DELETE /accounts/:id` 是入口②内的来源管理编辑（修改/标无效/删除），不是第三条绑定入口。除此之外没有第二条人工绑定路径；这一条由端点表（§5.1）与 §7 的 seq 555 落点共同固定。

## 6. 前端结构

### 6.1 壳

`App.vue` = `AppBar` + `content slot`（B05 填瀑布流）+ `ArtistPanel`（左侧 500px 覆盖）+ `ModalHost`。**无左主导航容器**（seq 129 的负向落点就在这里）。内容槽在 B03 阶段为空，B05 接入时不改 `App.vue` 的布局骨架。

### 6.2 画师侧栏（11 个文件）

| 文件 | 承载 |
|---|---|
| `ArtistPanel.vue` | 覆盖层容器、开合、离栏收起、相邻定位、新增回执 |
| `PanelHeader.vue` | 标题/搜索/排序/已选计数/批量区，滚动显隐；单条 URL/编号提交经 `/api/identify` 取候选，浏览器不发外网请求 |
| `ArtistRow.vue` | 行结构：名称、别名悬停、日期、勾选、社团类型标识（仅社团行、位于社团名称左侧；画师行不显示所属社团、不加成员角标）、单独查看、行内溢出 |
| `RowStatus.vue` | 行内状态标签、错误文字入口、非错误状态入口、账号待确认 |
| `SourceButtons.vue` | P/Y/D、P1/P2、单账号状态色、右键「正常/停用」、悬停说明 |
| `OtherSourcesPopover.vue` | 其他来源浮层：布局、限高、翻转、关闭、单开、锚定、实时刷新 |
| `FastScroll.vue` | 右缘轨道、滑块几何、拖动浮窗 |
| `EmptyState.vue` | 搜索无匹配空态与清空 |
| `SearchCandidates.vue` | 候选摘要、证据展开（绑定入口①） |
| `ExceptionFilterBar.vue` | 异常筛选、计数、新增提示、退出与清零提示 |
| `SourceManagerModal.vue` | 居中模态来源管理（绑定入口②） |

### 6.3 审核工作台（3 个文件）

`ReviewWorkbench.vue`（列表与路由定位）、`ReviewItem.vue`（单事项与结论动作）、`EvidencePanel.vue`（证据引用展示）。入口路由 `#/review/:itemId?`；F13 深链由 B08 注册到该路由。

### 6.4 状态归属

| 状态 | 存哪 | 生命周期 |
|---|---|---|
| 画师/账号/别名/归属/审核/故障/计划 | sqlite | 持久 |
| 勾选集 | sqlite（`artist_selection`） | 持久（SUP-11/13 的快照对象） |
| 面板开合、筛选模式、浮层、滚动位置 | `shell/store.js` | 会话内 |
| 搜索草稿 | `shell/store.js` | 仅同次运行（重启清空） |

### 6.5 视觉常量

`tokens.json` 是唯一出处（500px 宽、8px 间距、状态色、边框 2px、圆点 6px、滑块 8/12/40/14px 等）。组件只读 token，不写字面色值；改配色只改这一个文件。

## 7. 逐条落点表（196 条）

用法：按「序号」回 `artifacts/B03/rule-table.md` 读该行 loc/plan；本表只给落点与层，不重复判定。

- `SRV` = 服务端（node:test 单元/集成）；`UI` = 前端（Playwright）；`DB` = 表结构（由迁移与 repository 共同验）；`负向` = 只验不存在，无实现文件。
- 否定型规则（`fill.json` loc 标「否定型规则，无正向实现位置」）的「实现位置」指核验其不存在的位置（例如在迁移文件上核验未新增字段），不新增正向实现；层列仍按核验手段标 `DB`/`UI`/`SRV`。
- 一条规则只认定**第一个**文件为主落点；第二个文件是同一条规则的另一侧面，不构成第二实现。

| 序号 | seq | 规则ID | 实现位置（主 → 次） | 层 |
|---:|---:|---|---|---|
| 1 | 3 | G-CAND-03 | src/web/artist-panel/SourceButtons.vue | UI |
| 2 | 10 | G-CAND-14 | src/web/artist-panel/PanelHeader.vue<br>src/server/identity/identify.js | UI/SRV |
| 3 | 11 | G-CAND-15 | src/server/db/migrations/001_identity.sql | DB |
| 4 | 12 | G-CAND-16 | src/server/db/migrations/001_identity.sql<br>src/web/artist-panel/PanelHeader.vue | DB/UI |
| 5 | 26 | G-CAND-31 | src/server/identity/names.js<br>src/web/artist-panel/ArtistRow.vue | SRV/UI |
| 6 | 45 | G-CAND-50 | src/web/artist-panel/ArtistRow.vue | UI |
| 7 | 56 | G-CAND-61 | src/server/db/migrations/001_identity.sql | DB |
| 8 | 58 | G-CAND-63 | src/server/identity/conflicts.js | SRV |
| 9 | 63 | G-CAND-69 | —（负向核验：提醒类型清单；相似簇/源记录归 B05、B06） | 负向 |
| 10 | 66 | G-CAND-72 | src/server/artist-panel/query.js<br>src/web/artist-panel/PanelHeader.vue | SRV/UI |
| 11 | 67 | G-CAND-73 | src/server/db/migrations/001_identity.sql | DB |
| 12 | 72 | G-CAND-78 | src/server/identity/names.js | SRV |
| 13 | 74 | G-CAND-80 | src/server/artist-panel/query.js<br>src/web/artist-panel/ArtistRow.vue | SRV/UI |
| 14 | 119 | G-CAND-126 | src/web/artist-panel/ArtistPanel.vue<br>src/web/artist-panel/SourceButtons.vue | UI |
| 15 | 120 | G-CAND-127 | src/web/artist-panel/RowStatus.vue<br>src/web/shell/tokens.json | UI |
| 16 | 121 | G-CAND-128 | src/web/artist-panel/RowStatus.vue<br>src/web/shell/routes.js | UI |
| 17 | 122 | G-CAND-129 | src/web/artist-panel/FastScroll.vue | UI |
| 18 | 123 | G-CAND-130 | src/web/artist-panel/RowStatus.vue<br>src/web/shell/routes.js | UI |
| 19 | 126 | G-CAND-133 | src/web/artist-panel/SourceManagerModal.vue | UI |
| 20 | 127 | G-CAND-134 | src/web/artist-panel/ArtistPanel.vue<br>src/web/shell/store.js | UI |
| 21 | 129 | G-CAND-136 | src/web/App.vue | UI |
| 22 | 143 | G-CAND-150 | src/server/artist-panel/query.js<br>src/web/artist-panel/ExceptionFilterBar.vue | SRV/UI |
| 23 | 144 | G-CAND-151 | src/web/artist-panel/SourceButtons.vue<br>src/server/account-health/faults.js | UI/SRV |
| 24 | 145 | G-CAND-152 | src/server/account-health/human-actions.js<br>src/web/artist-panel/SourceButtons.vue | SRV/UI |
| 25 | 146 | G-CAND-153 | src/server/account-health/probe-plan.js | SRV |
| 26 | 147 | G-CAND-154 | src/server/account-health/probe-plan.js | SRV |
| 27 | 148 | G-CAND-155 | src/server/account-health/probe-verdict.js | SRV |
| 28 | 149 | G-CAND-156 | src/server/account-health/probe-verdict.js | SRV |
| 29 | 150 | G-CAND-157 | src/server/account-health/probe-plan.js | SRV |
| 30 | 151 | G-CAND-158 | src/server/account-health/probe-plan.js | SRV |
| 31 | 152 | G-CAND-159 | src/server/account-health/probe-verdict.js | SRV |
| 32 | 153 | G-CAND-160 | src/server/account-health/probe-plan.js | SRV |
| 33 | 154 | G-CAND-161 | src/server/account-health/human-actions.js | SRV |
| 34 | 155 | G-CAND-162 | src/server/account-health/probe-verdict.js | SRV |
| 35 | 156 | G-CAND-163 | src/server/account-health/probe-verdict.js | SRV |
| 36 | 157 | G-CAND-164 | src/server/platform/sessions.js<br>src/server/account-health/probe-verdict.js | SRV |
| 37 | 158 | G-CAND-165 | src/server/platform/profile.js<br>src/server/account-health/probe-verdict.js<br>（仅已明确的主页/标识解析；各平台判定细则 PENDING，本批不填） | SRV |
| 38 | 159 | G-CAND-166 | src/server/account-health/probe-runner.js | SRV |
| 39 | 160 | G-CAND-167 | src/server/account-health/probe-runner.js | SRV |
| 40 | 161 | G-CAND-168 | src/server/account-health/human-actions.js | SRV |
| 41 | 162 | G-CAND-169 | src/server/account-health/human-actions.js | SRV |
| 42 | 163 | G-CAND-170 | src/server/account-health/human-actions.js | SRV |
| 43 | 164 | G-CAND-172 | src/server/account-health/human-actions.js | SRV |
| 44 | 165 | G-CAND-173 | src/server/account-health/probe-runner.js | SRV |
| 45 | 166 | G-CAND-174 | src/server/account-health/faults.js | SRV |
| 46 | 167 | G-CAND-175 | src/server/account-health/human-actions.js | SRV |
| 47 | 168 | G-CAND-176 | src/server/account-health/probe-runner.js | SRV |
| 48 | 169 | G-CAND-177 | src/server/account-health/probe-plan.js | SRV |
| 49 | 170 | G-CAND-178 | src/server/account-health/human-actions.js | SRV |
| 50 | 171 | G-CAND-179 | src/server/account-health/human-actions.js | SRV |
| 51 | 172 | G-CAND-180 | src/server/account-health/faults.js | SRV |
| 52 | 173 | G-CAND-181 | src/server/account-health/probe-verdict.js<br>src/web/artist-panel/SourceButtons.vue | SRV/UI |
| 53 | 174 | G-CAND-182 | src/web/shell/tokens.json<br>src/web/artist-panel/SourceButtons.vue | UI |
| 54 | 175 | G-CAND-183 | src/web/shell/tokens.json | UI |
| 55 | 176 | G-CAND-184 | src/web/shell/tokens.json | UI |
| 56 | 177 | G-CAND-185 | src/web/shell/tokens.json | UI |
| 57 | 178 | G-CAND-186 | src/web/shell/tokens.json | UI |
| 58 | 179 | G-CAND-187 | src/web/shell/tokens.json | UI |
| 59 | 180 | G-CAND-188 | src/web/shell/tokens.json | UI |
| 60 | 181 | G-CAND-189 | src/web/shell/tokens.json | UI |
| 61 | 182 | G-CAND-190 | src/web/shell/tokens.json | UI |
| 62 | 183 | G-CAND-191 | src/web/shell/tokens.json | UI |
| 63 | 184 | G-CAND-192 | src/web/artist-panel/SourceButtons.vue | UI |
| 64 | 185 | G-CAND-193 | src/web/shell/store.js | UI |
| 65 | 186 | G-CAND-194 | src/web/artist-panel/ExceptionFilterBar.vue | UI |
| 66 | 187 | G-CAND-195 | src/web/artist-panel/ExceptionFilterBar.vue | UI |
| 67 | 188 | G-CAND-196 | src/web/artist-panel/ExceptionFilterBar.vue<br>src/web/shell/store.js | UI |
| 68 | 189 | G-CAND-197 | src/web/shell/store.js | UI |
| 69 | 190 | G-CAND-198 | src/web/shell/store.js | UI |
| 70 | 191 | G-CAND-199 | src/web/artist-panel/ExceptionFilterBar.vue | UI |
| 71 | 192 | G-CAND-200 | src/web/artist-panel/ExceptionFilterBar.vue | UI |
| 72 | 193 | G-CAND-201 | src/web/artist-panel/ExceptionFilterBar.vue | UI |
| 73 | 194 | G-CAND-202 | src/web/artist-panel/ArtistPanel.vue | UI |
| 74 | 195 | G-CAND-203 | src/web/artist-panel/ExceptionFilterBar.vue | UI |
| 75 | 196 | G-CAND-204 | src/web/artist-panel/ExceptionFilterBar.vue | UI |
| 76 | 465 | G-CAND-486 | src/web/artist-panel/OtherSourcesPopover.vue | UI |
| 77 | 466 | G-CAND-487 | src/web/artist-panel/OtherSourcesPopover.vue | UI |
| 78 | 467 | G-CAND-488 | src/web/artist-panel/OtherSourcesPopover.vue<br>src/web/shell/tokens.json | UI |
| 79 | 468 | G-CAND-489 | src/web/artist-panel/OtherSourcesPopover.vue | UI |
| 80 | 469 | G-CAND-490 | src/web/artist-panel/OtherSourcesPopover.vue | UI |
| 81 | 470 | G-CAND-491 | src/web/artist-panel/OtherSourcesPopover.vue | UI |
| 82 | 471 | G-CAND-492 | src/web/artist-panel/OtherSourcesPopover.vue | UI |
| 83 | 472 | G-CAND-493 | src/server/identity/societies.js<br>src/server/attribution/ownership.js | SRV |
| 84 | 473 | G-CAND-494 | src/server/attribution/ownership.js | SRV |
| 85 | 474 | G-CAND-495 | src/web/artist-panel/ArtistRow.vue<br>src/server/identity/societies.js | UI/SRV |
| 86 | 475 | G-CAND-496 | src/server/attribution/ownership.js | SRV |
| 87 | 476 | G-CAND-497 | src/server/identity/societies.js | SRV |
| 88 | 477 | G-CAND-498 | src/server/identity/societies.js | SRV |
| 89 | 478 | G-CAND-499 | src/server/attribution/ownership.js | SRV |
| 90 | 479 | G-CAND-500 | src/server/attribution/ownership.js<br>src/server/library/path-config.js | SRV |
| 91 | 480 | G-CAND-501 | src/web/artist-panel/ArtistRow.vue<br>src/server/identity/societies.js<br>（核验不存在的位置：画师行不显示所属社团、不加成员角标，不新增正向展示） | UI/SRV |
| 92 | 481 | G-CAND-502 | src/server/attribution/review.js | SRV |
| 93 | 482 | G-CAND-503 | src/server/attribution/review.js | SRV |
| 94 | 483 | G-CAND-504 | src/server/attribution/review.js | SRV |
| 95 | 484 | G-CAND-505 | src/server/identity/binding.js | SRV |
| 96 | 485 | G-CAND-506 | src/server/attribution/review.js | SRV |
| 97 | 486 | G-CAND-507 | src/server/attribution/ownership.js | SRV |
| 98 | 487 | G-CAND-508 | src/server/attribution/review.js | SRV |
| 99 | 488 | G-CAND-509 | src/server/attribution/review.js | SRV |
| 100 | 489 | G-CAND-510 | src/server/identity/binding.js | SRV |
| 101 | 490 | G-CAND-511 | src/server/attribution/ai-proposals.js | SRV |
| 102 | 491 | G-CAND-512 | src/server/attribution/ai-proposals.js | SRV |
| 103 | 492 | G-CAND-513 | src/server/attribution/review.js | SRV |
| 104 | 493 | G-CAND-514 | src/web/review/ReviewWorkbench.vue<br>src/web/review/ReviewItem.vue<br>src/web/shell/theme.js | UI |
| 105 | 494 | G-CAND-515 | src/server/attribution/review.js | SRV |
| 106 | 495 | G-CAND-516 | src/server/attribution/ownership.js | SRV |
| 107 | 496 | G-CAND-517 | src/server/attribution/ownership.js | SRV |
| 108 | 497 | G-CAND-518 | src/server/library/repair.js | SRV |
| 109 | 498 | G-CAND-519 | src/server/attribution/review.js | SRV |
| 110 | 499 | G-CAND-520 | src/server/attribution/review.js<br>src/web/review/ReviewWorkbench.vue | SRV/UI |
| 111 | 500 | G-CAND-521 | src/web/artist-panel/OtherSourcesPopover.vue | UI |
| 112 | 501 | G-CAND-522 | src/web/artist-panel/OtherSourcesPopover.vue | UI |
| 113 | 505 | G-CAND-526 | src/web/artist-panel/SearchCandidates.vue<br>src/server/identity/binding.js | UI/SRV |
| 114 | 506 | G-CAND-527 | src/web/artist-panel/PanelHeader.vue | UI |
| 115 | 507 | G-CAND-528 | src/web/artist-panel/ArtistRow.vue | UI |
| 116 | 508 | G-CAND-529 | src/web/artist-panel/ArtistRow.vue | UI |
| 117 | 509 | G-CAND-530 | src/web/artist-panel/EmptyState.vue | UI |
| 118 | 510 | G-CAND-531 | src/web/artist-panel/PanelHeader.vue | UI |
| 119 | 511 | G-CAND-532 | src/web/artist-panel/ArtistRow.vue<br>src/web/shell/store.js | UI |
| 120 | 512 | G-CAND-533 | src/web/artist-panel/ArtistRow.vue | UI |
| 121 | 513 | G-CAND-534 | src/web/artist-panel/ArtistPanel.vue<br>src/web/shell/store.js | UI |
| 122 | 537 | GM-001 | src/server/identity/binding.js | SRV |
| 123 | 538 | GM-002 | src/server/identity/binding.js | SRV |
| 124 | 539 | GM-003 | src/server/identity/binding.js | SRV |
| 125 | 540 | GM-004 | src/server/identity/binding.js | SRV |
| 126 | 541 | GM-005 | src/server/identity/names.js | SRV |
| 127 | 542 | GM-009 | src/server/identity/binding.js | SRV |
| 128 | 543 | GM-010 | src/server/identity/binding.js<br>src/server/identity/repository.js | SRV |
| 129 | 544 | GM-011 | src/server/identity/binding.js | SRV |
| 130 | 545 | GM-027 | src/server/identity/repository.js | SRV |
| 131 | 546 | GM-065 | src/server/identity/repository.js | SRV |
| 132 | 547 | GM-073 | src/server/identity/repository.js | SRV |
| 133 | 548 | GM-074 | src/server/identity/binding.js | SRV |
| 134 | 549 | GM-075 | src/server/identity/binding.js | SRV |
| 135 | 550 | GM-090 | src/server/identity/names.js | SRV |
| 136 | 551 | GM-130 | src/server/identity/binding.js<br>src/server/db/migrations/001_identity.sql | SRV/DB |
| 137 | 552 | GM-131 | src/server/attribution/ownership.js | SRV |
| 138 | 553 | GM-132 | src/server/identity/repository.js | SRV |
| 139 | 554 | GM-168 | src/server/identity/repository.js | SRV |
| 140 | 555 | GM-170 | src/web/artist-panel/SearchCandidates.vue<br>src/web/artist-panel/SourceManagerModal.vue | UI |
| 141 | 556 | GM-213 | src/server/identity/repository.js | SRV |
| 142 | 557 | GM-236 | src/server/identity/repository.js | SRV |
| 143 | 558 | GM-237 | src/web/artist-panel/RowStatus.vue | UI |
| 144 | 559 | GM-238 | src/server/identity/repository.js | SRV |
| 145 | 560 | GM-239 | src/server/account-health/probe-runner.js | SRV |
| 146 | 561 | GM-240 | src/server/identity/repository.js | SRV |
| 147 | 562 | GM-243 | src/server/identity/names.js | SRV |
| 148 | 563 | GM-294 | src/server/identity/names.js<br>src/server/identity/repository.js | SRV |
| 149 | 564 | GM-295 | src/web/artist-panel/ArtistRow.vue<br>src/server/identity/names.js | UI/SRV |
| 150 | 565 | GM-006 | src/server/library/renamer.js | SRV |
| 151 | 566 | GM-007 | src/server/library/naming.js | SRV |
| 152 | 567 | GM-008 | src/server/library/renamer.js | SRV |
| 153 | 568 | GM-014 | src/server/identity/repository.js<br>src/server/db/migrations/001_identity.sql | SRV/DB |
| 154 | 569 | GM-025 | src/server/library/presence.js | SRV |
| 155 | 570 | GM-061 | src/server/library/removal.js | SRV |
| 156 | 571 | GM-062 | src/server/library/scanner.js | SRV |
| 157 | 572 | GM-063 | src/server/library/scanner.js | SRV |
| 158 | 573 | GM-064 | src/server/library/scanner.js | SRV |
| 159 | 574 | GM-079 | src/server/library/scanner.js | SRV |
| 160 | 575 | GM-080 | src/server/library/scanner.js | SRV |
| 161 | 576 | GM-142 | src/server/library/removal.js | SRV |
| 162 | 577 | GM-143 | src/server/library/scanner.js | SRV |
| 163 | 578 | GM-171 | src/server/library/path-config.js | SRV |
| 164 | 579 | GM-172 | src/server/library/path-config.js | SRV |
| 165 | 580 | GM-173 | src/server/library/path-config.js | SRV |
| 166 | 581 | GM-175 | src/server/library/removal.js | SRV |
| 167 | 582 | GM-226 | src/server/library/removal.js | SRV |
| 168 | 583 | GM-227 | src/server/library/removal.js<br>src/web/shell/store.js | SRV/UI |
| 169 | 584 | GM-228 | src/server/library/removal.js | SRV |
| 170 | 585 | GM-251 | src/server/library/presence.js | SRV |
| 171 | 586 | GM-252 | src/server/library/presence.js | SRV |
| 172 | 587 | GM-272 | src/web/artist-panel/ArtistRow.vue<br>src/server/library/routes.js | UI/SRV |
| 173 | 588 | GM-288 | src/server/library/routes.js<br>src/server/library/presence.js | SRV |
| 174 | 589 | GM-289 | src/server/library/renamer.js | SRV |
| 175 | 590 | GM-290 | src/server/library/renamer.js | SRV |
| 176 | 591 | GM-291 | src/server/library/renamer.js | SRV |
| 177 | 592 | GM-292 | src/server/library/naming.js | SRV |
| 178 | 593 | GM-293 | src/server/library/renamer.js | SRV |
| 179 | 1004 | G-CAND-126 | src/web/artist-panel/ArtistPanel.vue | UI |
| 180 | 1005 | G-CAND-127 | src/web/artist-panel/RowStatus.vue | UI |
| 181 | 1006 | G-CAND-128 | src/web/artist-panel/RowStatus.vue | UI |
| 182 | 1007 | G-CAND-129 | src/web/artist-panel/FastScroll.vue | UI |
| 183 | 1008 | G-CAND-130 | src/web/artist-panel/RowStatus.vue | UI |
| 184 | 1009 | F17-UI04-SOURCE-UI01 | src/web/artist-panel/SourceManagerModal.vue | UI |
| 185 | 1010 | F17-UI04-CLOSE-01 | src/web/artist-panel/ArtistPanel.vue | UI |
| 186 | 1013 | F17-UI01-MAINNAV-CANCEL | src/web/App.vue | UI |
| 187 | 1019 | F17-UI04-ACCOUNT-COLOR-V01 | src/web/shell/tokens.json | UI |
| 188 | 1020 | F17-UI04-ACCOUNT-COLOR-V02 | src/web/shell/tokens.json | UI |
| 189 | 1021 | F17-UI04-ACCOUNT-COLOR-V03 | src/web/shell/tokens.json | UI |
| 190 | 1022 | F17-UI04-ACCOUNT-COLOR-V04 | src/web/shell/tokens.json | UI |
| 191 | 1023 | F17-UI04-ACCOUNT-COLOR-V05 | src/web/shell/tokens.json | UI |
| 192 | 1024 | F17-UI04-ACCOUNT-COLOR-V06 | src/web/shell/tokens.json | UI |
| 193 | 1025 | F17-UI04-ACCOUNT-COLOR-V07 | src/web/shell/tokens.json | UI |
| 194 | 1026 | F17-UI04-ACCOUNT-COLOR-V09 | src/web/shell/tokens.json | UI |
| 195 | 1027 | F17-UI04-ACCOUNT-COLOR-V10 | src/web/shell/tokens.json | UI |
| 196 | 1028 | F17-UI04-ACCOUNT-COLOR-V11 | src/web/artist-panel/SourceButtons.vue | UI |

自检：196 行 / 196 个 seq；行序与 `fill.json` 的 `rows` 键序逐行相同（脚本核对），无重复、无缺行。`node tools/verify-batch-table.mjs B03` 校验的是 `fill.json` / `rule-table.md`，不读本表。

## 8. 施工顺序与里程碑

| 里程碑 | 范围（seq） | 产物 | 出口 |
|---|---|---|---|
| M0 基座 | — | 2.5 的 `main/config/http/db`、四份迁移、空白壳、E2E 脚手架 | `npm start` 后手开浏览器可得空白壳与 `/api` 响应；`npm test` 绿；三支校验器仍 PASS |
| M1 身份核心（B03-03 + B03-01 身份面） | 11、12、56、58、67、72、537—559、561—564（33 条） | identity 域、conflicts、societies、读模型 | 绑定仲裁、命名、归档、冲突检测的单元与集成绿；seq 555 的服务端入口面（不建平行绑定写入口）绿。558/564/555 的 UI 展示面与 seq 555 入口枚举 E2E（`tests/e2e/artist-panel/binding-entry.spec.js`）随 M5 建面后执行，M1 证据登记所留 seq |
| M2 本地图库（B03-02） | 565—593（29 条） | library 域、repair | 临时图库目录上的真实文件 I/O 用例绿 |
| M3 账号健康 | 144—184、560（42 条） | account-health 域、SSE 事件 | 计划/分类/处置的单元与集成绿（含本地假平台服务） |
| M4 归属与审核 | 63、472—479、481—499（28 条） | attribution 域、审核工作台 | 归属、待核唯一性（SUP-06）、撤销与审计绿 |
| M5 画师侧栏（B03-01 展示面） | 3、10、26、45、66、74、119—123、126—127、129、143、185—196、465—471、480、500—501、505—513、1004—1008（51 条） | 11 个面板组件 + tokens | Playwright 全绿 |
| M6 收口 | 1009、1010、1013、1019—1028（13 条） | 证据索引、status/ev 回填（内容层→一审）；B03-R1、SUP-11、SUP-13 在本里程碑执行（SUP-06 已在 M4 出口执行并留证） | §1.4 三条同时成立 |

覆盖自检：上表 M1—M6 的 seq 并集为 33+29+42+28+51+13 = 196 条，无遗漏、无重复（M0 不含 seq）。同一 seq 只在主落点里程碑计入；次落点随该里程碑一并验，不另立里程碑。

顺序理由：先事实（身份/账号）再文件（图库）再时间（探活）再裁决（归属）最后装配展示；前一里程碑的出口是后一里程碑的输入，不并行抢同一文件。

## 9. 验收与证据

### 9.1 测试分层与命名

| 层 | 位置 | 覆盖 |
|---|---|---|
| 单元 | `tests/unit/<module>/<file>.test.js` | 纯函数、读模型组装、状态判定 |
| 集成 | `tests/integration/<module>/<file>.test.js` | 路由 → 真库（临时文件）→ 真文件系统（临时目录）；探活用**本地 HTTP 假平台**（真实 socket，不 mock） |
| E2E | `tests/e2e/<area>.spec.js` | 几何、键盘、指针时序、SSE 更新 |

每条规则的用例名固定包含 seq：`test('146 探活间隔序列', ...)`。证据列的「用例名」即此串，可在测试报告里检索。

所有文件操作只发生在测试进程自建的临时图库目录；seq 497 的「批准后执行」也只在临时目录上验，不触碰真实 1an 库（与该行 plan(5) 同向）。

夹具一律经真实 API 建立（不直接写库、不加测试专用开关）；唯一例外是纯函数单元测试直接传参。

### 9.2 证据落盘

```
artifacts/B03/evidence/
  m0..m6-<layer>.txt     各里程碑测试输出的机器原文（含 pass/fail 与用例名）
  seq-index.csv          seq,状态,证据种类,证据位置 —— 人工索引，不做自动校验
  manual-*.md            必须肉眼判的项（配色观感、悬停提示文字）
```

不在 `fill.json` 里写代码行号以外的解释；`status` 与 `ev` 的回填按 §9.5。

### 9.3 B03-R1（seq 88）在本批的验收

只验 B02 该行实现位置列（loc）中指向本批的两项：

1. **画师人工确认路径存在且按既有约束**：以「新验收通过的实例带入一个账号」为夹具，断言弱证据候选不经确认就不产生 `account` 记录；确认只走 §5.5 两入口。强证据自动关联（seq 539）按自身规则执行，不并入本条。
2. **禁错跨源关联**：同一平台同一账号 ID 被挂到两个画师时只产生只读冲突，不自动合并/拆分/改身份；跨平台无证据不合并。

证据：`tests/integration/identity/b03-r1-seq88.test.js` + `artifacts/B03/evidence/m6-r1.txt`。**不验**实例登记流水线本身（归 B02）。

### 9.4 SUP-06 / SUP-11 / SUP-13（按原句收窄）

三项均无 seq，用例名带 SUP 编号；证据落 `artifacts/B03/evidence/`。

| 项 | 本批验的（逐句回 `ledger/DECISION_LEDGER.md`） | 用例名 / 证据位置 | 本批不代的 |
|---|---|---|---|
| SUP-06 | 同一合作作品只有一条作品级待办与一条可定位的待核记录；参与者增减不新增第二条；**画师列表异常筛选不因该作品待核而新增条目**（该分句的筛选口径由 seq 143 plan(4) 承载，断言取 `GET /artist-panel?mode=exception` 的集合与计数，参与画师不因该作品待核入选）；任何参与画师都不被写入账号故障状态；且唯一性不得仅靠通知合并实现——关掉通知合并后仍只一条（通知侧为 B08，此处以「无通知实现时也不产生第二条」判） | `tests/integration/attribution/sup-06-coop-review-unique.test.js`（用例名含 `SUP-06`）→ `artifacts/B03/evidence/m4-sup06.txt`（M4 出口执行） | F13 的展示合并（B08） |
| SUP-11 | 触发 `G200` 真实清零自动退出前后，比对五类持久数据快照完全相同：画师勾选集、人工待办与审核历史、抓取任务与历史成果、下载任务与已下载文件、UI 偏好（分栏比例、明暗主题）；搜索框内恢复并应用原草稿；3 秒提示（`G204`）出现与消失不改任何持久数据。本批只验已建成的两类——画师勾选集、人工待办与审核历史；其余三类本批未建，按跨批登记移交，不代验 | `tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js`（用例名含 `SUP-11`）→ `artifacts/B03/evidence/m6-sup11.txt` | 抓取任务与历史成果、下载任务与已下载文件、UI 偏好（分栏比例、明暗主题）——见下表登记 |
| SUP-13 | 重启后五类快照不变（画师勾选集、人工待办与审核历史、抓取任务与历史成果、下载任务与已下载文件、UI 偏好）；搜索框为空、无草稿、不自动应用上次关键词。本批只验已建成的两类，其余三类同上表登记 | `tests/integration/artist-panel/sup-13-restart-snapshot.test.js`（用例名含 `SUP-13`）→ `artifacts/B03/evidence/m6-sup13.txt` | 同上三类 |

五类清单只在 SUP-11 定义一次，SUP-13 直接引用；`artist`/`artist_name`/`account` 不在 D020-4 五类清单内，按「清单外不新增」不列入本条断言。未建三类的跨批登记（三列格式按 `ledger/BATCH_PLAN.md` §6；SUP 项无 seq，源列写条目编号，目标列写承接该类别持久数据断言的规则 seq）：

| 未建类别 | 源 seq | 目标 seq | 目标批 |
|---|---|---|---|
| 抓取任务与历史成果 | SUP-11/13（无 seq） | 1092 | B04 |
| 下载任务与已下载文件 | SUP-11/13（无 seq） | 738 | B06 |
| UI 偏好（分栏比例、明暗主题） | SUP-11/13（无 seq） | 282（分栏比例）→B04；128（明暗主题跨重启）→B05 | B04／B05 |

上表三行只登记移交，本批不产生这三类的证据；本批 SUP-11/13 的证据只覆盖已建成的两类快照，未建三类的「快照差集为空」是空真，不计证据。

### 9.5 状态回填

每条施工完成后：`fill.json` 的 `status` 改「已实现」、`ev` 增证据指针——`fill.json` 属内容层，必须回一审；`rule-table.md` 由导出器重生成，不手改。B03-04 的 13 条引用记录跟随其主记录回填，不另判。

## 10. `[选择]`（原件未写的取舍）

`fill.json` notes[3] 已定的 12 项（涉及 13 行：seq 122/467/539/540/560/550/551/565/567/568/578/591/592）沿用，本方案不重开。下表是本方案的 12 项工程选择；其中 C1/C3/C12 的「取舍」列只写用户 2026-11-04 裁定原文，其余 9 项仍属 `[选择]`，供你否决或改选。裁定之外的落地方式另列 §10.1，不属裁定。

| # | 事项 | 取舍 | 理由 | 替代方案 | 影响文件 |
|---|---|---|---|---|---|
| C1 | 运行形态 | 本机 Node 进程 + 回环 Web（用户 2026-11-04 裁定原文） | 已由用户裁定；同端口等落地方式见 §10.1 D1，非裁定 | userscript 注入站点页 + 本地服务（裁定已排除） | 全局 |
| C2 | 前端基线 | Vue 2.7.16 + Vuetify 2.7.2 + Vite 5，不用 TS/i18n/状态库 | 与冻结脚本同版本，视觉不重建；依赖最少 | Vue 3 + 自绘 Material | `package.json`、`web/` |
| C3 | 存储 | 用 `node:sqlite`（用户 2026-11-04 裁定原文） | 已由用户裁定；迁移方式见 §10.1 D2，非裁定 | better-sqlite3（要预编译二进制）；JSON 文件（约束手写） | `db.js`、`migrations/` |
| C4 | 进程与监听 | B03 落最小承载（127.0.0.1、固定端口、无自启）；822—824 语义归 B02 | 不做则 B03 不可运行；三条是 B02 规则，B03 不宣称 | B03 只做库、不落进程，改用测试内嵌宿主 | `main.js`、`config.js` |
| C5 | 面板展开入口 | 顶栏一个「画师」按钮 | 左主导航已取消，原件未写展开触发点 | 侧边把手 / 快捷键（快捷键另有禁令） | `AppBar.vue`、`store.js` |
| C6 | 配置来源 | 配置文件（数据目录/图库根/端口），设置界面归 B10 | B10 才有设置项规则，本批不抢 | 本批做目录选择器 | `config.js` |
| C7 | 面板更新 | 单条 SSE，事件分 `panel-changed` / `review-changed` / `library-changed` 三类 | 两处规则要求列表内即时出现/消失 | 2 秒轮询 | `stream.js`（`api.js` 本批删除，M5 重建） |
| C8 | 审核入口 | 路由 `#/review/:itemId?` | 需可深链定位；F13 卡片归 B08 | 全屏浮层 | `routes.js`、`review/` |
| C9 | 勾选与抓取集合 | 两张表各存 | notes[3](9) 已选「各自独立存储」的落地形态；两张表可用快照差集直接验「抓取集合不因勾选变化」，同表两列在读侧误用一位即静默耦合且不报错 | 同表两列 | `001_identity.sql` |
| C10 | E2E 引擎 | Playwright / Chromium | 几何重叠、指针时序、键盘焦点无替代 | jsdom（无布局，几何判据不可验） | `tests/e2e/` |
| C11 | AI 建议的产出方 | 只做建议的接收端点、结构与人工闸门；不内置模型、不做提示词、不联网。无外部 AI 时，seq 490 的「其他，见备注」任务以「待 AI 处理」持久保存，不自动裁决、不转普通人工待核；外部流程经 `POST /ai-proposals` 写入建议 | 02 只说「AI 流程读取并处理」，未指定实现；闸门与审计链是可验部分 | 内置模型调用（引入外部服务与不可复现的验收） | `attribution/ai-proposals.js` |
| C12 | 检索的触发粒度 | 回车或点搜索时同步查一次，输入过程与自动行为不联网（用户 2026-11-04 裁定原文） | 已由用户裁定；直接返回候选、一次只发一次、失败不重试属实现细节，见 §10.1 D3 | 后台队列 + worker（原件无此要求）；输入即搜（每次按键打站点） | `identity/identify.js`、`PanelHeader.vue` |

### 10.1 工程实现细节（非裁定，可改）

以下不是用户裁定，也不是 02 规则，是本方案的落地选择；改动它们不改任何规则判定，也不需重新裁定。

| # | 事项 | 取法 | 说明 |
|---|---|---|---|
| D1 | 前端与 `/api` 的端口 | 同一端口（静态前端 + `/api`），不设第二个前端端口、不设代理 | 见 §2.3；改为分端口 + 代理不影响任何判定 |
| D2 | 迁移方式 | 只追加新编号 SQL 文件、不改旧文件；开发期可删库重建，交付后不做回滚脚本 | 见 §4；改为带回滚的迁移不影响任何判定 |
| D3 | 检索结果与重试 | 提交后结果直接返回候选；一次提交只发一次，失败在界面报错、不自动重试 | 见 §5.3；重试策略可改，不改 C12 的「输入过程与自动行为不联网」 |

## 11. 改动影响面（小改动不牵全局）

| 改什么 | 只动 | 连带 |
|---|---|---|
| 配色 / 尺寸 / 间距 | `web/shell/tokens.json` | 无（组件只读 token） |
| 探活间隔、档位、锚点算法 | `account-health/probe-plan.js` | 其单元测试 |
| 探活结果的成功/不确定/未恢复判定 | `account-health/probe-verdict.js` | 其单元测试 |
| 某平台的 URL 与身份标识解析 | `platform/profile.js` | 无 |
| 绑定/解绑门槛 | `identity/binding.js` | `001_identity.sql` 的唯一键（改约束才动迁移） |
| 标准名优先级与别名检索 | `identity/names.js` | 无 |
| 冲突检测口径 | `identity/conflicts.js` | 无 |
| 本地目录名/图片名规则 | `library/naming.js` | 无 |
| 改名/合并/失败分支 | `library/renamer.js` | 无 |
| 扫描时机 | `library/scanner.js` | 无 |
| 移除时清哪些数据 | `library/removal.js` 的 `cleanups` 数组 | 被清域自己的清理函数 |
| 侧栏某行展示 | 对应 `.vue` + （颜色才动 tokens） | 无 |
| 异常筛选行为 | `ExceptionFilterBar.vue` + `shell/store.js` | 无 |
| 绑定入口位置（裁定一） | `SearchCandidates.vue` / `SourceManagerModal.vue` + `identity/binding.js#writeBinding` | 端点表 §5.1；不新增第三条入口 |
| 识别触发时机（C12） | `identity/identify.js` + `PanelHeader.vue` | 无队列、无 worker、无请求表 |
| 出网白名单（工程守卫，非裁定三证据） | `platform/http-get.js` 的调用方表 + `tests/unit/platform/egress-whitelist.test.js` | 无；该扫描只证模块依赖，M0 空通过不计证据 |
| 表结构 | 新增一份迁移 + 一个 repository | 无历史文件改动 |
| 多一个页面 | `routes.js` 加一行 + `web/<page>/` | `App.vue` 不动 |

## 12. 本批不建（负向清单）

- 不建瀑布流、卡片、预览、下载队列、封面缓存、相似度、S04 仪表盘、F13 通知栏、设置页、备份迁移、来源适配器、排除项——各归其批。
- 不做 userscript 注入、浏览器扩展或站点内脚本（C1：本机 Node + 回环 Web）；不用 better-sqlite3、不用 JSON 文件作主存储（C3：`node:sqlite`）。
- 不复制冻结脚本任何代码；`sources/frozen/` 只读。
- 不建通用事件总线、插件系统、规则引擎、策略配置化层、ORM、依赖注入容器。
- 不建识别请求表、识别队列、识别 worker、`/identify-requests` 端点或后台识别任务（C12：提交时同步一次）。
- 不建输入校验框架、权限/多用户、鉴权、日志框架、i18n、主题编辑器。
- 不为「将来可能要用」加字段、加表、加参数开关；每列每表都要有一个 seq 指得到。
- 不做占位假数据、假成功、静默降级；做不到就返回明确的 unavailable，并让界面按规则要求如实反馈。
- 不为兼容旧产物写迁移或双读。

## 13. 风险与待办

### 13.1 他批接缝（不代验、不代实现）

| 方向 | 内容 | 现状 |
|---|---|---|
| B02 → B03 | `platform/sessions.js` 无合法会话时返回空；此时仅当访问需要登录、或页面身份无法可靠核实时，探活才落「不确定」分支（seq 157：优先按合法公开主页核验，不因无会话就直接判不确定） | B02 未施工 |
| B03 → B04 | 行级任务状态字段（重扫/排队/失败）与「最近成功抓取日期」的写入方是 B04；B03 只渲染，跨批登记见各行 ev | 已登记 |
| B03 → B04/B08 | 行内状态点击的 S04/F13 目标由 B04/B08 注册；B03 只渲染控件，未注册时 `openTarget` 返回 null | 已登记 |
| B03 → B05 | 500px 侧栏不动瀑布流几何、移除后瀑布流即时消失 | notes[7] 已登记 |
| B03 → B06 | 重新下载执行、封面缓存清理、下载记录清理 | 已登记（588→738、576→740、561→738 等，见各行 ev） |
| B03 → B08 | F13 卡片、冲突提醒的侧栏展示、深链 | 已登记 |
| B03 → B10 | 图库根与端口设置界面 | 本批用配置 |

### 13.2 需回一审的内容层变更

- **4 项，已改，待一审 r8 收口**：`rows["129"].plan(3)`（按目标批收窄，r7）、`rows["558"].plan(3)`（条件式深链，r6）、`notes[0]`（按 M0 实际产出重述，r8）、`notes[15]`（用户「开工」授权登记，r7）；`rule-table.md` 同步重导出。
- seq 588 的跨批登记已在 `fill.json` 该行 ev 内（源 seq 588｜目标 seq 738｜B06），该行 ev 与 status 未改。
- 【已授权】见 `fill.json` `notes[15]`：用户 2026-11-04「开工」，M0 按追认处置。

### 13.3 验收观感风险

- 行级状态、最近成功日期、S04/F13 跳转在 B04/B08 建成前只能以夹具驱动：真实数据为空是**事实**，不是失败；证据须写明「夹具驱动 + 接缝未实现」，不得写成端到端已通。

### 13.4 体量风险

- 196 条跨 6 个域，若一次性交一版会重演「改一处破一处」。本方案用 §8 的里程碑切分与 §11 的影响面收敛，评审按里程碑做，不按「整批一把过」。

## 14. 派单与审核

1. 本方案先过目：你直接裁定，或走一审（只读、对原件+对照表）→ 二审（`gpt-6.1-sol / ultra`）。
2. 通过后按 §8 里程碑派执行 Agent（席位顺序 3 → 5 → 24 → 28 → 12，停滞即换席并整体转交）。
3. 派单时必须写明：方案不作通过条件，按 02 原文与 `rule-table.md` 各行 plan 收窄；判定列的「已实现」必须有运行证据。
4. 每里程碑完成后主控核产物字节、跑测试、对 §7 逐条核对落点，再进下一里程碑。
5. 全批收口后：`fill.json` 回填（内容层）→ 一审 → 二审，三支校验器末行 PASS。

## 15. 与 §7.3 的对应

| §7.3 要求 | 本文位置 |
|---|---|
| 模块划分 | §3 |
| 文件结构 | §2.5 |
| 构建方式 | §2.2—2.3 |
| 每条规则落点引用对照表 loc/plan | §7（196 行，序号与 seq 双键） |
| 绑定入口只两处 | §5.5 + §7 的 seq 555/505/126 |
| 界面不驱动抓取 | §5.3 |
| SUP-01…15 随 B03-01 | §1.3 + §9.4（只列属本批的 3 项） |
| 不重述规则、选择标 `[选择]` | 全文；§10 |
| C1/C3/C12 已定裁定 | §0、§2.3、§5.3、§10、§10.1（实现细节）、§12 |
| 主控不写产品代码 | §14 |
