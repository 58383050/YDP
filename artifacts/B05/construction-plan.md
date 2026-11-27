# B05 施工方案（瀑布流、排序与预览）

- 依据：`AGENTS.md` 全文（§0 视觉基线／§3 禁止事项／§4 重做协议／§6 校验入口／§7 状态）；`artifacts/B05/rule-table.md`（153 行，原文列逐字、判定列全为「（待填）」，本批唯一账目载体）；`ledger/SCHEDULE.md` §1/§2 B05 段（123—141 行）与 §6 的 `@B05` 行；`ledger/BATCH_PLAN.md` §2/§6（6.1 待依赖三条件、判定分支 D、跨批可变文件锚定）／§8；`_intake/extracted/R275_D018/02_现行规则原件_已修正/`；`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` 第 63/64/66 行样式块与实际行为；`src/`（B01—B04 已交付）与 `tests/` 现状；`artifacts/B04/construction-plan.md`（只学 §0—§18 骨架与颗粒度，不抄结论）。
- 本文件只回答四件事：模块怎么分、文件放哪里、怎么构建、每条规则落在哪个文件的哪个符号。**规则是什么、怎么判，一律回 `02_现行规则原件_已修正/` 与 `artifacts/B05/rule-table.md` 各行原文**，本文件不复述规则原文。
- 本单**只出方案、零代码、零账目变更**：不写 `src/`、`tests/`；不改 `artifacts/B05/rule-table.md`、`fill.json`（若新建）、`ledger/`、`tools/`、CSV、`_intake/`。方案阶段所有判定留在方案与报告里。
- 判据 = 项目最高要求五项（`AGENTS.md` 顶部 2026-11-04 原文，逐字照抄见派单正文）；每项设计自证见 §17，报告侧见 `plan-report-r1.md` 第 4 项。
- 不读取旧工程、旧补丁链、tag `pre-redo-2026-11-03`。判断标准只有一条：每行都能由规则原件 + 本方案推出。
- 本文件是方案，不是证据；不构成 B05 收口、不构成功能已实现、不预支勾选表终态（终态随最高要求 1 第二段在全工程完成后一次性执行）。

## 0. 一页结论

| 项 | 取值 |
|---|---|
| 交付形态 | 继承 B03/B04 已定形态（本机 Node + 同端口静态前端与 `/api`、`node:sqlite` 单文件库、Vue 2.7.16 + Vuetify 2.7.2、`platform/http-get.js` 唯一出网点），**零新增运行时依赖**（标签中文映射为仓内数据文件 `tag-cn.json`，沿 B04 §11 P5 先例，见 §11 P5） |
| 规则落点 | **153 / 153** 条各有一处主落点（§7，逐行覆盖、不抽样、不合并解释）；引用／汇总行（991—1003、1012、1014、1034、1040、1041、1068、1069、1073）跟随被引行并逐行注明，不建第二套判定 |
| 模块数 | 服务端新增 `waterfall`（9）／`similarity`（4）／`dpy`（4）／`preview`（3）四域＝20 文件，迁移 `016`—`018` 三份，数据文件 1 份；前端新增 `web/waterfall` 22 文件；既有文件增量接线 14 处（§2.4）；测试新增 unit/integration/e2e 共 3 组（§10.1） |
| 需裁定 | **0 项阻断**；§11 `[选择]` 12 项自决供否决；§18 已知未决 9 项逐项给默认选择与影响，均不阻断开工（口径自决，功能裁定一次列全） |
| 待依赖预期 | 相似检索完成通知的**渲染**归 `@B08`（依赖点 seq 689／1041／1068）；REQ-D019-1/4 的**下载／自动选档／落盘／`.rot` 写入**归 `@B06`（依赖点 seq 89、708—739、740—750）；高清缓存与正式下载共享归 `@B06`（704/705/706）；S12 安全退出执行本体归 `@B10`／seq1105（§10.4／§18-6）；本批只交付带生产调用链的自有部分，按 (a)(b)(c) 逐条实判，方案阶段不预支 |
| 他批接缝 | B02（posted_at 采集／`priority.pick`／`failure.previewFallbackPermitted`／出网白名单）、B03（`local_file`／`artist_selection`／画师侧栏来源按钮／`SourceManagerModal` 同类构件）、B04（`gates.releaseSet()`／`ui_prefs`／SSE 单流／`crawl_task_event(kind='pair')` 回执／七入口 S04）、B06（下载／封面缓存／HD 共享）、B08（F13 通知渲染）、B10（设置面，仅登记）— §14.1 |

## 1. 范围与出口

### 1.1 本批负责（A 块，153 条）

| 项 | 条数 | 范围 |
|---|---:|---|
| B05-01 瀑布流布局、卡片与排序基础 | 53 | seq 2,4-6,14,15,17-22,24,25,32,36,38,41-43,47,48,51,57,75,85,106-118,124,125,128,130,456-464,521 |
| B05-02 排序、筛选、展示与位置恢复 | 35 | seq 640—674（GM_F05 整册） |
| B05-03 大图预览、高清缓存与导航 | 18 | seq 690—707（GM_F07 整册） |
| B05-04 相似簇聚合与相似检索 | 15 | seq 675—689（GM_F06 整册） |
| B05-05 引用记录（跟随同编号 G） | 15 | seq 991—1003, 1012, 1014（UI_CHOICES，`decision_ref` 跟随） |
| B05-06 DPY 历史标记点 | 11 | seq 751—761（GM_F10 整册） |
| B05-07 瀑布流侧全局条目 | 3 | seq 1034, 1040, 1041 |
| B05-08 瀑布流侧领域登记 | 3 | seq 1068, 1069, 1073 |

合计 53+35+18+15+15+11+3+3 = 153，与 `SCHEDULE.md` §B05、`artifacts/B05/rule-table.md` 153 行、`BATCH_PLAN.md` §2 B05 构成（M01 53 + GM_F05 35 + GM_F07 18 + GM_F06 15 + GM_F10 11 + DOMAIN 3 + UI 15 + GENERAL 3）逐项一致。

### 1.2 本批接收验收（B 块，B05-R1…R6，归属 B01/B02）

只验各该行 `artifacts/B01|B02/rule-table.md` 的 plan 列中**指向本批**的部分；不代实现、不代改他批账目、不因「已登记移交」整条豁免。判据原文回对应批 plan 列（本方案不复述）。

| 行 | seq | 归属 | 本批验什么（执行口径） | 执行位置 |
|---|---|---|---|---|
| B05-R1 | 101 | B02 | Pixiv 高清详情「可重新获取临时图片缓存」24h 有效期在**本批高清预览缓存**上落地：成功写入校验完成起算、重复访问不续期、过期不作可信命中、容量与有效期共同限制；不改正式原图／长期封面／持久数据 | `tests/integration/waterfall/preview-cache.test.js`（用例名含 `B05-R1`）、`PV/CACHE:expiresAt` |
| B05-R2 | 598 | B02 | `failure.previewFallbackPermitted`（B02 已交付符号面）在**本批高清预览取图链**有唯一生产调用方：许可当且仅当跨源且同页；正式下载不因临时故障改选源 | `tests/integration/waterfall/hd-fetch.test.js`（含 `B05-R2`）、`PV/HD:selectPreviewSource` |
| B05-R3 | 612 | B02 | 标签**展示面**在本批复刻冻结原件既有显示位（详情标签区 `customStyle` 同类构件），不新增标签展示位／控件／卡片信息区；标签来源优先级 Q310（Y>D>P）、单源标签 Q311-B 仍由 B02 `work_meta.meta_source` 承载 | `tests/e2e/waterfall/tag-display.spec.js`（含 `B05-R3`）、`WW/PVTB`、`WW/WC` |
| B05-R4 | 1064 | B01 | UI 预实现阶段四类产物（组件契约／只读页面流程／交互式预览／验收用例）落 `artifacts/B05/`；严格采用 G479 七顶栏、G126 500px 覆盖侧栏等现行 Locked；视觉未锁细节只标原型建议、不登记新功能决定 | `artifacts/B05/ui-contract.md`（记录型，方案阶段不产出，施工期落）、`tests/e2e/waterfall/topbar.spec.js` |
| B05-R5 | 1065 | B01 | 瀑布流主界面继承原项目真实视觉语言：Vue/Vuetify Material、多列原始比例、紧凑卡片、约 8px 间距、原浏览／悬停／右键行为；不重画为后台仪表盘、不复活已取消功能、演示数据不作验收基线 | `tests/e2e/waterfall/waterfall.spec.js`（含 `B05-R5`，计算样式断言）、§6.3 视觉常量表 |
| B05-R6 | 1072 | B02 | `priority.pick`（B02 序表种子 + 解析器）在**名称／标签维**有生产消费方；预览临时回退不改变正式图源／原字节／命名 | `tests/integration/waterfall/sort-key.test.js`（含 `B05-R6`）、`WF/SK:displaySource` |

接收项复核记录落 `artifacts/B05/evidence/receipts.md`，通过后按 `SCHEDULE.md` §2 B 块「只追加证据、不改原判定文字」回填归属批。

### 1.3 后发需求断言（`SCHEDULE.md` §6 的 `@B05` 行）

本批方案逐行给落点与验收断言；原文逐字回 `artifacts/requirements/R275-GRILL-D019.md`（D019-1 §20—28、D019-4 §45—49、验收断言 §61—71），本方案不复述。

| 行 | 内容 | 本批落点 | 验收断言 | 跨批 |
|---|---|---|---|---|
| REQ-D019-1 | 封面／详情旋转按钮 + 下载按钮悬停菜单 2/3/4（自动选档，落盘 `画师/<数字>/`） | `WW/CA:rotateButton`（卡片）、`WW/PVTB:rotateButton`（详情）、`WW/PVM:rotationState`（实时角度，单一事实）、`WW/PVTB:downloadMenu`（悬停展开 2/3/4，替代原三档） | 断言 7（点击实时旋转 90°、`.rot` 不变）、断言 8（菜单只有 2/3/4、无样品/高清/原文件）、`tests/e2e/waterfall/rotate-download.spec.js` | 自动选档（`seq 89`）、落盘 `画师/<数字>/`、断言 9（子目录创建）归 `@B06`；本批只交 UI 与角度状态，按跨批三列登记，不代实现 |
| REQ-D019-4 | 旋转只改显示，`.rot` 在下载时按实时角度写入 | `WW/PVM:rotationState`（只改显示角度，不写盘）、`PV/HD:attachRotationAtDownload`（下载时读实时角度） | 断言 7 后半（下载后 `.rot` 写入当时角度、产出图片按该角度旋转）、`tests/e2e/waterfall/rotate-download.spec.js` | 正式下载执行链归 `@B06`；本批不新造第二套角度存储，读既有 `.rot` 配对规则（B03 `seq 566(3)`） |

两行在 §10.3 给用例名与里程碑（M2 交按钮与角度状态、M4 交下载时角度附着）；终态随 `@B06` 收口，方案阶段不判已实现。

### 1.4 出口定义

按 `AGENTS.md` 最高要求 1 **第一段**（2026-11-10 裁定）核三项，**不做 G 行终态复判**：

1. **本批交付的每个 seq 有可运行证据**（`文件:行`、用例名，或 `命令 + 实际输出`），逐条落 §10.2 证据盘；引用／汇总行随被引行的证据，不另造。
2. **本批 gate 全绿**：`node --test` 0 fail；`Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000` **count=0**；四支校验器末行 PASS（`verify-batch-plan`／`verify-schedule`／`verify-batch-table B05`／`verify-readers`）。
3. **本批未交付的 seq 逐条有归属**（`depends` 指向 `@Bxx` 并写具体依赖点 seq，或列入本批欠账清单并写去向）；「待依赖」是归属指针，不是欠账、不是阻断。

出口分两层：**技术出口**（gate 绿 ＋ 单文件 count=0）＋ **交付登记**（一审、二审 PASS 后把本 M 交付的 seq 记为「已实现」并附可运行证据，未交付项登记 `@Bxx` 或本批欠账）。按 `BATCH_PLAN.md` §6 里程碑回填三条（按义务段判、回填前两次机械扫描、不引用施工报告完成声明）逐 M 回填；**M 出口不做 G 行终态复判**。任一 M 验收 PASS 不构成批次收口依据（沿 B03 `prove-it-验收.md` §判据范围分账口径）。

## 2. 运行形态与基线（只写增量）

### 2.1 形态（继承，不重述）

B03/B04 形态全部沿用：本机 Node 单进程；`src/server/http.js` 一个 `createHandler({routes, staticRoot})`；`node:sqlite` 单文件库（`db.js` 迁移按 `user_version` 顺序执行）；`platform/http-get.js` 是唯一平台出网点（出网白名单登记制）；前端 hash 路由在 `App.vue` 内容槽 `v-if` 链，`shell/store.js`（Vue.observable）为会话态中枢，单条 SSE `artist-panel/stream.js`。B05 增量：

```
[本机 Node 进程]
    ├─ （既有）http / identity / attribution / account-health / library / artist-panel / platform / crawl / logs
    ├─ waterfall/   已发布作品读模型：排序键／筛选／40 张逻辑页／冻结视图／偏好（016）（新）
    ├─ similarity/  同画师相似簇与整轮检索执行（017）（新，经 B04 engine 既有注入缝 pairs.similarity）
    ├─ dpy/         DPY 历史标记点计算与恢复（018）（新）
    ├─ preview/     高清预览有限容量缓存、按需取图、预取（新，出网经 http-get，白名单 +1）
    └─ node:sqlite 增 016—018 三份迁移（分配见 §4；B06 取 ≥019）
[浏览器]
    └─ home 内容槽（现 SourceButtons.vue）替换为 WaterfallPage.vue（App.vue else 分支）
       顶栏 AppBar.vue 由 3 按钮扩为「左页面信息＋右七快捷入口」，沿用单条 v-app-bar
```

### 2.2 技术栈

零变化（`package.json` 不动）。不引入：虚拟滚动库（沿用冻结原件 `VirtualWaterfall` L1145—1264 的最短列算法，自研纯函数见 §8.1）、图片缓存库（LRU 自研，§8.7）、拼音/翻译 npm 包（数据文件，§11 P5）、WebSocket（沿用 SSE）、新状态管理（沿用 `store.js`）、ORM。

### 2.3 构建与脚本

零变化：`npm run dev / build / start / test / test:e2e` 照旧。新增测试目录 `tests/unit/waterfall/`、`tests/integration/waterfall/`、`tests/e2e/waterfall/`，夹具 `tests/e2e/fixtures/waterfall-env.js`（沿 `m3-env.js`／`m5-env.js`：真实 in-process server + 临时真库 + 经端点播种，不为验收新增产品面）。

### 2.4 既有文件增量接线（全部为内容层，回一审）

跨批可变文件（`src/server/main.js`、`src/web/App.vue`）**只写唯一可 grep 的符号字面，不写裸行号**（`BATCH_PLAN.md` §6 锚定口径）；其余本批自有文件按 `文件:行` 写。

| 文件 | 改什么 | 唯一可 grep 字面（禁裸行号锚定） |
|---|---|---|
| `src/server/main.js` | 装配 4 个新域的路由工厂与仓库；**组合根（唯一）实例化既有工厂**：`createEngine(...)`／`createGates(...)` 在此构造、`pairs.similarity` 依赖注入到 `similarity/runner.js`、由既有启动流程触发生产检索链；逐项区分 B05 本批接线（路由/仓库/runner 注入）与 B06 未交付部分（cover 缺席段责任随 `@B06`）；未形成生产链的义务登记「未实现」并写去向，不以夹具驱动称生产链成立；`createHandler` 的 `routes` 数组追加 | `createPlatformRoutes(...)` 装配行（其后插入 `createWaterfallRoutes(...)` 等）；`const routes = [`；`const engine = createEngine(...)`（组合根实例化，当前生产尚未构造，见 §8.6／§14.1） |
| `tests/unit/platform/egress-whitelist.test.js`（B02） | 出网白名单 +1：登记 `src/server/preview/hd.js`。**白名单权威是本文件的 `EGRESS_WHITELIST` 常量，不在 main.js**；不登记则 M4 `node --test` 在「不在出网白名单」断言处红 | `const EGRESS_WHITELIST = new Set([` |
| `src/web/App.vue` | home 内容槽 `SourceButtons` → `WaterfallPage`（B04 方案 §2.4 已登记「B05 替换此槽」）；`SourceButtons.vue` 不删除，仍为画师侧栏来源主页按钮面（V08 规则 461/463/464 落此） | `<SourceButtons v-else :accounts="accounts" :refresh="refresh" />`（整行替换，骨架不动） |
| `src/web/shell/AppBar.vue` | 单条顶栏扩为「左页面信息区（页码 + 日志入口）＋右七快捷入口」；注册 `scroll-visibility` 指令做下滚隐藏／上滑恢复 | `<v-app-bar app flat dense color="appBar">`（在其上注册指令；按钮区替换为 `TopBar.vue` / `TopBarActions.vue` 挂载） |
| `src/web/shell/store.js` | 增瀑布流会话态（viewId、冻结快照版本号、当前页、草稿、筛选、位置锚点、预览导航序列、主题会话值、七入口横向滚动位） | `const uiState = Vue.observable({` 旁新增独立命名导出（`get*`/`set*`），不改既有键 |
| `src/web/shell/theme.js` | 明暗主题持久化接线：`createVuetify(initialDark)` 只接收已解析布尔（`dark` 初值由该布尔给出，不再读 `ui_pref`）；**不做网络取数**，启动 bootstrap 见下表 `src/web/main.js` 行 | `export function createVuetify(` |
| `src/web/main.js`（前端入口） | 主题启动 bootstrap：`new Vue` 之前 `await fetch('/api/ui-prefs/waterfall_theme')`（失败/空→`null`，**不在本文件判默认色**），再 `createVuetify(initialDark(pref))`——`initialDark` 取自 `theme-state.js`（`WW/THEME:DEFAULT_LIGHT` 唯一实现）；使 seq 128/521「重启恢复上次明确生效主题／首次默认 light」在首屏成立（同步 `createVuetify()` 读不到 sqlite 的异步 `ui_pref`） | `vuetify: createVuetify(),` |
| `src/web/shell/tokens.json` | **新增 `waterfall.*` 令牌组**（`waterfall.*` 按视觉角色只取冻结原件 L63/64/66 的实际值或同类构件；L1348—1365 仅作原件记录、不作为新增令牌取值源，见 §6.3），不改动既有 `colors.*`／`layout.*` | `"layout": {`（其后并列新增 `"waterfall": {`） |
| `src/web/shell/routes.js` | **不改**：瀑布流是 home（else 分支），无新 hash 形态；`TARGETS` 不注册新目标 | 无 |
| `src/server/identity/binding.js`（B03） | `denyCandidate` 的 `createIndependentArtist` 分支建后调既有写者 `repo.setSelection(artistId, true)` | `export function denyCandidate(repo, candidateId, { createIndependentArtist = false } = {}) {` |
| `src/server/crawl/task-routes.js` | B04 既有 `GET/PUT /api/ui-prefs/:key` 的 `checkKey` 白名单增 B05 的键（严格/宽松、主题、列数、黑名单、位置锚点、键位 `waterfall_hotkeys`）；**PUT 值校验按键分派**：`task_split_ratio` 保留 `Number(value)`＋`(0,1)`，B05 键按字符串/整数/列表/按键值各自校验（键位键做按键值合法性校验）（否则 `Number('dark')=NaN` 直接 400）——复用既有偏好端点，不建第二套 | `const TASK_SPLIT_RATIO = 'task_split_ratio'`（`checkKey` 白名单内并列增行）；`const value = Number(body?.value);`（值校验分支） |
| `src/server/artist-panel/stream.js`（server） | 单条 SSE 增事件 `waterfall-changed`（载荷＝变更提示；相似整轮完成信号复用同一流的独立事件类） | `export const CRAWL_CHANGED = 'crawl-changed';`（其后并列增 `WATERFALL_CHANGED`） |
| `src/server/platform/works/admission.js`（B02）＋`platform/works/adapters/*`／`recordFetcher`／`backfill.js`（增量接线） | 原站上传日期 `posted_at` 的**完整增量链**：既有适配器从来源响应输出日期字段 → `createRecordFetcher` 透传 → `backfill.js` 重构记录带日期 → `admission.js` 创建参数 → 唯一写库点 `INSERT` 扩 `posted_at`；日期单位与转换只在适配器输出侧单点定义（唯一权威），不以 `created_at`／入库日期替代；验收从来源响应进入生产构造链（§7 642/643/666/667），不直接向末端夹具补日期（见 §4／§11 P3／§18-2） | `INSERT INTO work_source (work_id, source, source_pid, status, origin_url)`（列清单与 VALUES 同步扩 `posted_at`）＋适配器输出键／`createRecordFetcher` 透传点 |
| `src/web/artist-panel/SourceButtons.vue`（B03） | V08 三态瞬时视觉：hover 轻微高亮（461）、按下加深（463）、不新增持续选中态（464）；故障/待确认专色优先 | `@contextmenu.prevent="openMenu(item)"`（同一按钮元素加 hover/pressed class，不改右键菜单项） |
| `src/web/artist-panel/PanelList.vue`（B03） | 85 侧栏选择职责补齐：在现有侧栏选择职责上补当前筛选结果全选（Ctrl+A）、锚点范围选择（Shift）、单项切换（Ctrl+点击）及事件接线，仍调用既有 `selection` 端点与 `setSelection`，不重写；补真实 UI 三种操作断言；瀑布流**不**接多选 | `data-testid="panel-list"` 容器（在既有多选处理器内补齐，不新增处理器） |

不改：`platform/port-pool.js`／`works/admission.js` 的准入判定分支（只加列不改判定）；`adapters/*`／`recordFetcher`／`backfill.js` 的 `posted_at` 输出与透传属上行登记的完整增量链（改的是字段透传、不是准入判定）、`platform/failure.js`（只被 `PV/HD` 调用，不复制其许可判定）、`platform/priority.js`（只被 `WF/SK` 调用）、`crawl/gates.js`（只被 `WF/REPO` 调用 `releaseSet`）、`crawl/engine.js`（不改引擎编排；其工厂实例化与 `pairs.similarity` 注入由组合根 `main.js` 登记，见 §2.4／§8.6，不复制引擎、不建旁路）、`library/*`（只读 `local_file`）、`attribution/*`、`identity/*`（仅 `binding.js` 一行调用增量）。`ui_pref` 表（014）与 `createUiPrefs` 读写器不改，只增键行。

## 3. 模块划分

分界线沿「变什么」切：读模型（排序/筛选/分页/冻结）、相似簇、DPY 标记、高清缓存各自独立成点；纯算法一律抽成可脱离 UI 的 `.js`。

### 3.1 新增模块表（文件、职责、行数预估、被谁调用）

| 模块／文件 | 职责（一句话） | 行数预估 | 被谁调用 |
|---|---|---:|---|
| `server/waterfall/repository.js` | B05 表单一写者；经 `gates.releaseSet()` 取已发布集合，join `work`／`work_source`／`work_version`／`work_meta`／`local_file` 装配卡片事实 | ~190 | `view.js`、`routes.js`、`reveal.js` |
| `server/waterfall/sort-key.js` | 纯函数：`postedAtOf`（展示来源 P>Y>D 的实际上传日期）、`compareWorks`（GM-199/200）、`pageOrder`（p0/p1）、`clusterAnchor`、`noPin` | ~140 | `view.js`、`similarity/cluster.js` |
| `server/waterfall/filter.js` | 纯函数：黑名单命中、`excludeDownloaded`／`onlyUndownloaded` 两个独立谓词、`DELETED_LABEL`、`noImmediateFilter` | ~150 | `view.js` |
| `server/waterfall/paging.js` | 纯函数：`PAGE_SIZE=40` 唯一定义、`pageBounds`、`resolveTargetPage`（越界归真正末页）、原子提交契约 | ~130 | `view.js`、`snapshot.js` |
| `server/waterfall/snapshot.js` | 冻结视图（viewId＋version）、刷新替换、旧快照跳页失效、位置锚点保位／回顶 | ~150 | `view.js`、`routes.js` |
| `server/waterfall/view.js` | 编排：`buildView({selection,strict,blacklist})` → 过滤＋排序＋簇展开＋逻辑页；`seekPage` | ~170 | `routes.js` |
| `server/waterfall/prefs.js` | `ui_pref` 键读写（严格/宽松、主题、列数、黑名单名单、位置锚点、键位 `waterfall_hotkeys` 含按键值校验）；黑名单复制/导入/导出纯函数 | ~110 | `routes.js`、前端 `/api/ui-prefs/:key` |
| `server/waterfall/routes.js` | `createWaterfallRoutes`：`/api/waterfall*` 端点表（§5.1） | ~180 | `main.js` |
| `server/waterfall/reveal.js` | 「在资源管理器定位原文件」：由 `local_file.rel_path`＋`library_config.library_root` 解析路径，`spawn` 数组参数调用，**无 shell 拼接**（命令注入防护） | ~80 | `routes.js`、`preview/routes.js` |
| `server/crawl/startup.js` | 启动轮登记与恢复编排（seq 614/616/248/619/621/628/631）：唯一开轮位 `register()`（仅启动触发）、中断任务按已持久化进度回队、重扫队列恢复且顺序不变、经既有单一 `crawl-changed` SSE 发一次提示（§5.2／§11 P9，无第二事件类）；由组合根按功能边界拆出的域内文件（折回不可行，量化依据见下方注） | 实测 1317 B | `main.js`（组合根构造，依赖经注入；启动链调用 `register()`） |
| `server/similarity/cluster.js` | 纯函数：同画师约束、簇定位（最新合格新图）、优先于 p0/p1、默认展开、无组别标记 | ~170 | `runner.js`、`waterfall/view.js` |
| `server/similarity/runner.js` | 整轮检索执行：进入即启动、逐组实时更新、完成信号、整轮统一重排、合并单一通知 | ~230 | B04 `engine.js` 注入缝、`routes.js`（只读态） |
| `server/similarity/pairing.js` | 复用已完成配对、新图逐一配旧图＋新图互配、后台续跑、重启恢复 | ~140 | `runner.js` |
| `server/similarity/repository.js` | `similarity_cluster`／`similarity_cluster_member`／`similarity_round` 单一写者；先区分「逐作品发布门槛回执」（B04 `crawl_task_event(kind='pair')` 单作品布尔、按 `source:sourcePid` 留最新）与「逐对完成事实」（两端身份＋逐对结果＋逐对完成状态，供 GM-302 复用与恢复查询）；逐对事实在既有 `similarity_cluster_member` 职责内扩展承载并登记接口／数据变化，不把单作品布尔当逐对回执，也不保留两套逐对事实 | ~160 | `runner.js`、`pairing.js` |
| `server/dpy/marker.js` | 纯函数：按画师/平台/账号计算边界、确认前置、不凭滚动、不即时过滤（不反调协调器） | ~200 | `computation.js`（单向） |
| `server/dpy/computation.js` | 多画师独立、失败可重试不全体回滚、重启恢复未完成、并发协调防旧覆盖新、全账号成功才完成（调纯 `marker.js`、由 `routes.js` 单向调用） | ~140 | `routes.js`（单向协调） |
| `server/dpy/repository.js` | `dpy_marker`／`dpy_computation` 单一写者 | ~150 | `marker.js`、`computation.js` |
| `server/dpy/routes.js` | 右键确认后的标记端点、恢复态只读查询 | ~100 | `main.js` |
| `server/preview/cache.js` | 有限容量自动淘汰、预取下一张、优先本地原图、下载共享读面、24h 失效、关闭不终止（调 `hd.js`、不反调） | ~170 | `routes.js`（单向取图链）；B06 共享读面仅登记依赖（§10.4） |
| `server/preview/hd.js` | 高清取图（经 `http-get`）、成功替换预览、动画类排除、跨源临时回退许可、下载时角度附着 | ~160 | `cache.js`（单向，不反调） |
| `server/preview/routes.js` | `GET /api/preview/hd/:workId`（raw 二进制）、`POST /api/preview/prefetch` | ~100 | `main.js` |
| `server/db/migrations/016_waterfall_meta.sql` | `ALTER TABLE work_source ADD COLUMN posted_at` ＋ 索引 | ~10 | `db.js` |
| `server/db/migrations/017_similarity.sql` | `similarity_cluster` / `_member` / `similarity_round` 三表＋`_member` 逐对列（`work_id`／`peer_work_id`／`pair_result`／`pair_state`）与恢复读面 `SIM/REPO#listPairFacts(roundId)`（同 §4 017 行） | ~30 | `db.js` |
| `server/db/migrations/018_dpy.sql` | `dpy_marker` / `dpy_computation` 两表 | ~25 | `db.js` |
| `server/tag-cn.json` | 标签中文映射数据文件（**非代码**，不进 20 KB 钩子 `case` 白名单，沿 B04 §18-1 实核） | 数据 | `web/waterfall/tag-cn.js`（**M4 建，变更 r2**；经 `GET /api/waterfall/tag-cn` 只读取，§5.1） |

> **折回不可行（量化依据，可复算；R03 方案范围变更，正式提案 `artifacts/B05/plan-change-r1.md`）**：把 `crawl/startup.js` 折回组合根 `main.js`（① `createCrawlStartup` 调用点内联、② `decideFetchMode` 并入既有 `./crawl/scope.js` 导入行、③ 去掉折回说明注释）后 `ORIG_MAIN=19888`／`STARTUP=1317`／`FOLDED_MAIN=20056 B`，**超限 56 B**——20 KB 为硬上限、禁压缩，故按功能边界拆出域内文件；复算脚本与输出原文见提案 §4。

合计服务端 21 文件（四新域 20 ＋ 既有 crawl 域拆出 1）+ 3 迁移 + 1 数据文件；前端 22 文件见 §6.1。

### 3.2 硬纪律（沿 B03/B04 §3.2）

1. **表只有一个写者**：016/017/018 各表只由对应域 `repository.js` 写；`ui_pref`（014）仍只由组合根注入的 `createUiPrefs` 写；`work_source.posted_at` 只由 `admission.js`（B02 增量）写；跨域只读走查询函数。
2. **同一业务规则只有一个权威实现点**：排序比较只 `WF/SK:compareWorks`；页尺寸只 `WF/PG:PAGE_SIZE`；视图冻结只 `WF/SNP`；黑名单过滤只 `WF/FLT:applyBlacklist`；严格/宽松两谓词只 `WF/FLT`；簇定位只 `SIM/CLUS:clusterTime`；配对复用只 `SIM/PAIR`；DPY 边界只 `DPY/MK`；HD 容量/淘汰/共享只 `PV/CACHE`；旋转角度只 `WW/PVM:rotationState`；七入口全序常量仅定义于 `src/web/waterfall/topbar-model.js`（`WW/TBM:SEVEN_ENTRIES`）、`TopBarActions.vue` 只消费；布局列数只 `WW/LAYOUT:columnCount`；标签中文映射只 `WW/TAGCN`；顶栏滚动显隐只 `shell/scroll-visibility.js`；视觉常量只 `tokens.json`。§7 是这一点的逐条版本。
3. **依赖单向**：`web → /api → routes → 服务/纯函数 → repository → db`；域间只调用对方导出的用例函数（登记见 §3.3）；禁反向 import；前端不 import 服务端模块。**两条域内单向链**：预览取图 `routes → cache → hd`（`cache.js` 调 `hd.js`、`hd.js` 不反调，§3.1/§8.7）；DPY 协调 `routes → computation → 纯 marker`（`computation.js` 调纯 `marker.js`、`marker.js` 不反调协调器，§3.1/§8.8）。
4. **零重复表示**：`posted_at`（原站上传日期）与 `created_at`（记录创建时间）是不同事实，不互相冒充（GM-018）；`similarity_cluster` 只存「分组决定」＋逐对完成事实（在其 `_member` 既有职责内扩展、单一写者，§4／§7 685），`crawl_task_event(kind='pair')` 只存「逐作品发布门槛回执」（单作品布尔），互不复制、不保留两套逐对事实；下载状态只读 `local_file`，不在瀑布流表复制一份 `downloaded` 标志。

### 3.3 跨域调用点（登记式）

| 调用方 | 被调用 | 用途 |
|---|---|---|
| `waterfall/repository.js` | `crawl/gates.js#releaseSet`（B04） | 已发布集合唯一入口（B04 §14.1 已登记「B05 消费 released」） |
| `waterfall/repository.js` | `library/repository.js`（B03，只读） | `local_file.present/owned/rel_path` → 下载状态／已删除态／原图路径 |
| `waterfall/sort-key.js` | `platform/priority.js#pick`（B02） | 展示来源 P>Y>D、名称/标签 Y>D>P（B05-R6） |
| `waterfall/repository.js` | `platform/works/metadata.js`（B02，只读） | `work_meta.tags_json/meta_source` → 详情标签与外链 |
| `preview/hd.js` | `platform/http-get.js`（B02） | 高清取图唯一出网点（白名单 +1） |
| `preview/hd.js` | `platform/failure.js#previewFallbackPermitted`（B02） | 跨源临时回退许可唯一消费方（B05-R2） |
| `similarity/runner.js` | `crawl/engine.js` 的 `pairs.similarity` 注入缝（B04）；实例由组合根 `main.js` 的 `createEngine` 装配、不复制引擎、不建旁路 | 检索执行本体（B04 方案 §10.4 已登记「相似检索执行本体为 B05 自身行」）；B05 本批接线＝路由/仓库/runner 注入，B06 未交付＝cover 缺席段；未形成生产链的义务登记「未实现」并写去向，不以夹具驱动称生产链成立（§2.4／§8.6／§14.1） |
| `similarity/repository.js` | `crawl/task-event-repository.js#listLatestPairReceipts`（B04，逐作品发布门槛回执，只读） | 区分逐作品回执与逐对完成事实；逐对两端身份（`work_id`／`peer_work_id`）、逐对结果（`pair_result`）、逐对完成状态（`pair_state`）落 §4 017 行 `similarity_cluster_member` 扩展列，恢复查询／指针查询唯一出口 `SIM/REPO#listPairFacts(roundId)`，验收见 §7 685；不把单作品布尔当逐对回执、不另建 `similarity_pair` 第二套逐对事实 |
| `web/waterfall/*` | `shell/store.js`／`shell/tokens.json`／`shell/scroll-visibility.js` | 会话态、视觉常量、顶栏显隐（既有单一实现） |
| `web/waterfall/*` | `/api/ui-prefs/:key`（B04 端点） | 偏好持久化（**复用，不新建偏好端点**） |
| `dpy/marker.js` | B04 补扫入流链（跨批登记） | DPY 边界值供 GM-092/093 突破判定消费（本批不代改 B04 判定） |
| `similarity/runner.js` | B08 F13 通知栏（跨批登记） | 整轮完成单一信号（本批不渲染通知） |

## 4. 数据所有权与表

**接 015 之后，迁移号显式分配（唯一权威表示；号序＝落地序，严格递增）**——沿 B04 §4 硬约束：`db.js:56` `if (version <= current) continue`，后落地的低号文件会被静默跳过，故 M1 落 016、M5 落 017/018，M2/M3/M4 无新表不占号；**B06 取 ≥019**（§14.1 接缝）。

| 迁移号 | 文件 | 里程碑 | 表／列 | 服务的规则组 |
|---|---|---|---|---|
| 016 | `016_waterfall_meta.sql` | M1 | `ALTER TABLE work_source ADD COLUMN posted_at INTEGER` ＋ `idx(work_source.posted_at)` | 642/643/666/667/659/674（排序键）；**新事实**，不是 `created_at` |
| 017 | `017_similarity.sql` | M5 | `similarity_cluster(id, artist_id, anchor_work_id, round_id)`、`similarity_cluster_member(cluster_id, work_id, peer_work_id, pair_result, pair_state)`（逐对完成事实：两端身份 `work_id`／`peer_work_id`、逐对结果 `pair_result`、逐对完成状态 `pair_state`；成员行后三列为 NULL，配对行填两端与结果；恢复查询唯一读面 `SIM/REPO#listPairFacts(roundId)`；不另建 `similarity_pair`）、`similarity_round(artist_id, round_id, status, completed_at)` | 675—689、1041、1068 |
| 018 | `018_dpy.sql` | M5 | `dpy_marker(artist_id, platform, boundary_work_id, updated_at)`、`dpy_computation(id, artist_id, status, snapshot_json, started_at)` | 751—761、755/756（边界值） |

**不与 B03/B04 表重复表示同一事实**（逐项核对，复用而非重建）：

| 事实 | 已有载体（不改） | B05 如何消费 |
|---|---|---|
| 作品身份 | `work.id`、`work_source(source,source_pid,origin_url)`、`work_version(resolution,content_key,page_key,page_basis)`、`work_meta(tags_json,meta_source)`（009） | `WF/REPO` 只读 join；016 只加 `posted_at` 一列 |
| 已发布／发布门槛 | `crawl_work.release_state/settlement`（010/012）、`gates.releaseSet`（B04） | 只读，不复制「已发布」标志 |
| 下载状态／本地文件 | `local_file(present,owned,rel_path)`、`artist_folder`、`library_config.library_root`（004/005） | 只读；**不建** per-work `downloaded` 列 |
| 画师勾选 | `artist_selection`（001，B03） | 既有事实只读；640 的首次收录默认勾选由两条生产建档入口（`ensureArtistFromFolder` 既有链与 `denyCandidate` 独立建档分支）落既有写者 `identity/repository.js#setSelection`，落点／验法见 §2.4／§7；本批不新增实现、不改既有判定、不新建表 |
| UI 偏好 | `ui_pref(key,value)`（014，B04 读写器） | 只增键行；不建偏好表、不建第二个偏好端点 |
| 来源优先级 | `source_priority`（009 种子） | `priority.pick` 只读；不复制顺序常量 |
| 配对回执／逐对完成事实 | `crawl_task_event(kind='pair')`（010，B04，逐作品发布门槛回执：单作品布尔、按 `source:sourcePid` 留最新） | `listLatestPairReceipts` 只读；逐对完成事实（两端身份＋逐对结果＋恢复查询）在 017 `similarity_cluster_member` 既有职责内扩展承载、单一写者，登记接口／数据变化；017 不保留第二套逐对事实、不把单作品布尔当逐对回执 |
| 轮次统计快照 | `crawl_round_stat.snapshot_json`（012） | 不复用为视图快照（不同事实）；视图冻结为会话内存态，不落表 |

**不为不存在的东西建表**：高清预览缓存为进程内有限容量 LRU（关闭预览不终止、重启不要求恢复），**不落 DB 表**；冻结视图映射为会话内存态（viewId＋version），不落表；位置锚点走 `ui_pref` 键，不建表；列数／主题／黑名单走 `ui_pref` 键，不建表。每列每表都有 seq 指得到（§4 服务规则组列）。

## 5. 接口面与界面边界

### 5.1 端点（全部 `/api` 前缀；JSON 除注明 raw；只读除注明写）

| 方法 | 路径 | 所属 | 性质 |
|---|---|---|---|
| GET | `/api/waterfall?viewId=&scope=&strict=&blacklist=` | waterfall | 首次加载／刷新建立冻结视图，返回 `{viewId, version, page, pageSize:40, totalKnown, pageCountKnown, pageCountConfirmed, items[]}`；`totalKnown/pageCountConfirmed` 未知时如实标 false，不冒充总数（G121/G119） |
| GET | `/api/waterfall/page?viewId=&page=` | waterfall | 目标逻辑页定位：未加载目标页按既有发布协议受控按需读取；超界归真正末页；**页码与画面原子提交**（G121）；失败／取消保留旧页并给原因 |
| POST | `/api/waterfall/refresh` | waterfall | 写（语义）：按当前已合法发布+筛选建立新一致性快照，成功后原子切换并清更新提示；失败保留旧快照（G122）；**不触发查新/重启/新一轮** |
| POST | `/api/waterfall/reveal` | waterfall | 写（本机动作）：资源管理器定位已下载原文件（696/24）；`spawn` 数组参数，无 shell 拼接，路径由 `library_root＋rel_path` 单一构造点产出 |
| GET/PUT | `/api/ui-prefs/:key` | **B04 既有**，不改 | 复用：B05 在 `checkKey` 白名单增 `waterfall_*` 键（严格/宽松／主题／列数／黑名单名单／位置锚点／键位 `waterfall_hotkeys` 含按键值校验）；SUP-09/10 的「重启回第 1 页」保持——页码不落此表 |
| POST | `/api/waterfall/dpy/mark` | dpy | 写：右键确认后按画师/平台/账号计算标记；返回各画师独立成败；不即时过滤当前视图 |
| GET | `/api/preview/hd/:workId` | preview | raw 二进制：高清取图（优先本地原图 → 跨源许可回退 → 合法网络）；成功替换预览；24h 临时缓存（B05-R1） |
| POST | `/api/preview/prefetch` | preview | 写（内存）：预取下一张高清（694）；有限容量自动淘汰（693/703） |
| 登记（本批不建） | `/api/waterfall/hd-cache/:workId` | @B06 | 本批在既有预览链 `/api/preview/hd/:workId` 内实现唯一缓存及在途共享责任；此额外公开路由随 B06 实际消费者接线时建立，本批仅登记依赖、不预置公开面、不新建第二缓存（704/705/706，§10.4／§14.1） |
| GET | `/api/waterfall/tag-cn` | waterfall | 只读 JSON：`server/tag-cn.json` 的中文映射（`WW/TAGCN` 唯一数据源；失败如实报错，前端保留原文不跳变）。**变更 r3：端点随 M4 与 `WW/TAGCN`／详情标签区同批建；M2 不建，避免零生产消费者的公开面（第 4 项）。** |
| GET | `/api/waterfall/similarity/round?artistId=` | similarity | 只读：整轮检索状态与完成信号（供 SSE 重取；不暴露手动重跑） |

**没有**端点：按标签/平台/格式/尺寸/评分/时间的筛选接口（甲族）、正向标签搜索、批量下载、批量 URL 导出、收藏/星标、随机浏览、EXIF、复制路径/URL、独立语言切换、手动新一轮、缓存清理入口、拆簇/合簇工具、DPY 撤销、多图预览复制——§13 负向清单逐条对应。

### 5.2 瀑布流数据从哪来、怎么分页、怎么复用 B04 成果接口

- **来源**：卡片事实＝B04 `gates.releaseSet(roundId)`（已发布 `crawl_work` 集合）→ B02 `work`/`work_source`/`work_version`/`work_meta` → B03 `local_file`。**不消费** `/api/dashboard/results`（那是画师分组视图，非作品），也不重建第二套作品库。这正是 B04 §14.1 登记的「B04 → B05 瀑布流消费 released」接缝。
- **分页**：服务端 `WF/VIEW` 在「当前画师勾选 × 严格/宽松 × 黑名单 × 其他合法过滤」筛后、按 GM-200 稳定排序的**已合法发布序列**上，以 `WF/PG:PAGE_SIZE=40` 连续切分逻辑页（G119/G120）。页尺寸常量只在服务端定义一次，前端**不持有**该常量、不本地二次切页（沿 B04 §11 P11）。`page` 请求携带 `viewId`（冻结快照版本），远处逻辑页须与同一快照版本一致、已合法发布，否则如实报「末页暂不可确认／本次跳转未完成」，不拼接不同版本（G121/G122）。
- **复用 B04 成果接口**：① 偏好持久化复用既有 `GET/PUT /api/ui-prefs/:key`（只扩白名单，不建第二套）；② SSE 复用 `artist-panel/stream.js` 单条流增 `waterfall-changed`（单事件类＋变更提示载荷，沿 B04 §11 P9）；③ 服务端「先筛后分页」纪律沿用 `crawl/results.js` 的口径（**口径不复制实现**，页尺寸本批为 40、B04 成果页为 20，各自定义一次）；④ 已发布集合复用 `gates.releaseSet`。这四项是「基于现有代码接线、不自建第二套壳」的落点。

### 5.3 只读纪律

| 档 | 动作 | 是否出网 |
|---|---|---|
| 自动 | 打开/滚动/翻页/切严格宽松/切画师/页码输入/主题/全屏/七入口横向滚动/筛选 | 否，只读本地 `/api` |
| 自动 | SSE 到达后重取对应 GET；HD 预取 | HD 预取经服务端 `http-get`（白名单 +1），仅预览类目 |
| 自动 | 相似检索后台执行、DPY 标记计算 | 否（本地计算／DB）；抓取发起仍属 B04 引擎，不由瀑布流触发 |
| 提交 | 右键确认 DPY 标记、旋转按钮、点击下载（B06）、资源管理器定位（本机） | 否平台出网；定位为本机 shell 动作 |
| 提交 | 主动「刷新当前瀑布流」 | **只读已有数据**（GM-048），不触发查新 |

瀑布流**永不**：因打开/滚动/翻页发起平台请求；因切页触发抓取/下载/网络探测（SUP-12 同族口径）；显示手动重试/新一轮/缓存清理/拆簇工具。

### 5.4 路由与入口

- 瀑布流＝home（`#/` 或任何非精确形态，`parseHash` 回 `{page:'home'}`）；**无新 hash 形态**，不改 `TARGETS`。
- 顶栏七入口从左到右固定 `SEVEN_ENTRIES`（G479）：画师列表 → 下载任务与进度 → S04 抓取仪表盘 → 明暗主题 → 瀑布流整页全屏 → 软件设置 → 安全退出。S04 只导航（`#/dashboard`，B04 既有），不启动抓取。
- 「日志」入口（B04 seq 827 已交付）**归入左侧页面信息区**，不占右侧七快捷位；此形态为 `[选择]` P8（§11），解决 G479「总共七项」与 B04 日志按钮的兼容，不新增第 8 个快捷入口。
- 严格/宽松单一控件在**右下角**（G115 明确「不移到顶栏、不造第二套」），入口 `WW/VFC`；黑名单配置由该控件内的配置项进入 `BlacklistModal.vue`（`[选择]` P6），不占顶栏槽位。

## 6. 前端结构（`src/web/waterfall/`，22 文件）

### 6.1 文件、职责、单文件预估字节、状态归属、拆法

> 预估字节为**方案阶段按功能预拆后的值**（施工不得产出超限再补救，违反第 3 条）。「原整块预估」列给出若不拆的自然体量，用于 §14.2 与报告第 2 项的拆后清单核对。

| 文件 | 职责 | 预估字节 | 状态归属 | 是否需预拆／拆法 |
|---|---|---:|---|---|
| `WaterfallPage.vue` | home 壳：初始加载/加载更多、位置恢复、SSE 重取、更新提示、预览开合 | 9200 | store（viewId/页/锚点） | 原整块约 34 KB → 拆出 `WaterfallMasonry`／`WaterfallCard`／`CardActions`／`CardContextMenu`／`ViewFilterControl` |
| `WaterfallMasonry.vue` | 多列原始比例布局、最短列放置、可见附近卡片渲染（GM-197） | 8200 | store（列数） | 同上 |
| `WaterfallCard.vue` | 单卡：固有长宽比、清晰封面、状态角标、已删除态、来源/ID 展示位、无额外角标 | 9000 | 组件内（hover/选中态不持久化） | 同上 |
| `CardActions.vue` | hover 四动作（新标签打开／下载／定位原图／旋转）；REQUIRED 旋转按钮在此 | 6100 | 组件内 | 同上 |
| `CardContextMenu.vue` | 右键菜单（DPY 标记／下载／新标签打开）；单一 v-menu | 5600 | 组件内 | 同上 |
| `ViewFilterControl.vue` | 右下角单一严格/宽松控件（保留单一控件、不预置枚举；实际枚举及谓词映射待允许来源证据）、黑名单配置入口 | 4600 | `ui_pref`（strict） | 同上 |
| `BlacklistModal.vue` | 黑名单名单复制/导入/导出、增删（复用 `SourceManagerModal` 同类构件） | 6200 | `ui_pref`（blacklist） | 不拆 |
| `PageInput.vue` | 可编辑页码框：↑↓翻页、←→光标、Enter 提交、Esc/失焦恢复、草稿态 | 7200 | store（draft/committedPage） | 原整块约 15 KB → 逻辑抽 `page-input-model.js` |
| `TopBar.vue` | 单条顶栏宿主：左页面信息（页码＋日志）、右七入口、滚动显隐注册、窄屏局部滚动 | 7000 | store（显隐/横向滚动位） | 原整块约 28 KB → 拆 `TopBarActions`＋`topbar-model.js`＋`PageInput` |
| `TopBarActions.vue` | 消费 `topbar-model.js` 的七入口全序常量（不定义）、窄屏单行、边缘渐隐、滑动吸附、重新显示回首、聚焦保护 | 8100 | store | 同上 |
| `PreviewDialog.vue` | 大图预览宿主：开合、HD 替换、导航序列冻结、关闭返回位置 | 9000 | store（navSequence） | 原整块约 30 KB → 拆 `PreviewImage`／`PreviewToolbar`／`preview-model.js` |
| `PreviewImage.vue` | 缩放/旋转/原始比例、HD 占位→替换、动画类排除 | 8000 | 组件内（zoom/rotation 读 `rotationState`） | 同上 |
| `PreviewToolbar.vue` | 详情标签区与外链、旋转按钮、下载悬停菜单 2/3/4、只下当前张 | 7100 | 组件内 | 同上 |
| `waterfall-model.js` | 纯函数：筛选组合、排序键消费、视图版本、位置锚点计算 | 6000 | 无（纯） | 原整块约 26 KB → 拆 `layout-model.js`／`page-input-model.js`／`topbar-model.js`／`preview-model.js` |
| `layout-model.js` | 纯函数：列数断点、`rowSpan` 比例跨度、虚拟窗口计算 | 3600 | 无（纯） | 拆出 |
| `page-input-model.js` | 纯函数：草稿状态机（十进制正整数、临时空白、非法不提交、原子提交、Esc/blur 恢复） | 5100 | 无（纯） | 拆出 |
| `topbar-model.js` | 纯函数：滚动方向判定、**七入口全序常量唯一定义**（`TopBarActions.vue` 只消费，§3.2-2）、溢出/渐隐/吸附/重新显示位置 | 4600 | 无（纯） | 拆出 |
| `preview-model.js` | 纯函数：导航序列冻结、缩放态、**rotationState（单一事实）**（HD 容量/淘汰只在 `PV/CACHE`，不在此重复） | 5200 | 无（纯） | 拆出 |
| `external-links.js` | 纯函数：来源作品 ID／标签原站外链构造（只基于有来源依据的 origin_url 与现行有效标签） | 2600 | 无（纯） | 不拆 |
| `hotkeys.js` | 纯函数：可配置键位注册表、冲突校验、默认 Windows 习惯；瀑布流严格单选约束 | 4100 | `ui_pref`（hotkeys） | 不拆 |
| `tag-cn.js` | 纯函数：经 `GET /api/waterfall/tag-cn`（§5.1）异步取 `tag-cn.json`、缓存、只读中文译文渲染（保留原文）、失败不跳变。**M4 建，变更 r2**（M2 不建，避免零消费者公开面） | 3100 | 组件内缓存 | 不拆 |
| `theme-state.js` | 纯函数：偏好值解析为初始布尔（`initialDark`，首次默认 light；**被 `src/web/main.js` bootstrap 调用**）、主题切换的纯判定；**不做网络持久化**——持久化由 `src/web/main.js` bootstrap（读 `GET /api/ui-prefs/:key`）与既有 `PUT /api/ui-prefs/:key`（写，§5.1）承担 | 2600 | `ui_pref`（theme，经既有端点） | 不拆 |

**22 文件逐一给预估，全部 < 20000 B**；合计约 132 KB，拆后无单文件超限。§14.2 与报告第 2 项给「原整块 → 拆后清单」的逐文件核对。

### 6.2 状态归属

| 状态 | 存哪 | 生命周期 |
|---|---|---|
| 作品事实／发布集合／配对回执 | sqlite（009/010/012，只读消费） | 持久（他批所有） |
| 相似簇分组／整轮状态／DPY 标记与计算 | sqlite（017/018） | 持久（本批所有） |
| 严格/宽松、主题、列数、黑名单名单、位置锚点、键位 | sqlite `ui_pref`（014，B04 读写器） | 跨刷新/重启 |
| 冻结视图映射（viewId＋version）、当前页、页码草稿、筛选快照、预览导航序列、七入口横向滚动位、更新提示 | `shell/store.js` | 同次运行（重启回第 1 页，SUP-09；位置锚点单独持久化） |
| HD 预览缓存（有限容量 LRU、24h、在途请求） | 进程内存 `PV/CACHE` | 进程内；关闭预览不终止；重启不要求恢复 |
| hover／按下／缩放／选中瞬时态、旋转实时角度 `rotationState` | 组件内／`preview-model.js` | 交互生命周期；`.rot` 只在下载时写（D019-4） |

### 6.3 视觉常量（唯一基线＝冻结原件，不自造体系）

- **基线行号**：L63 `prepareStyle`（`#enter-masonry` 圆角 6px、粉渐变）、L64 `ydStyle`（`.mm-masonry` CSS Grid `--col-width:240`／`--gap:24`／`grid-row-end:span var(--img-proportional-height)`，`a.thumb` `#232322`／`:visited #ffaaae`，`img.preview` 圆角 5px）、L66 `customStyle`（`.posts-image-card{margin-bottom:8px}`、`.justified-container{gap:8px}`、`.posts-image-actions` hover 显隐、`rgba(0,0,0,.4)` 遮罩、`.theme--light .v-app-bar` `#f6f8fc`／`#c2e7ff` 按钮／`#1a73e8` 文字、`.theme--dark` `#121212`／`#ba68c8`）；L65 `knStyle` 是旧站补丁，**不作基线**。Vuetify 主题定义 L1348—1365（light `primary:#1a73e8`/`accent:#c2e7ff`；dark `primary:#BA68C8`/`accent:#FF80AB`）**仅作原件记录、不作为 `waterfall.*` 新增令牌取值源**：`#BA68C8`／`#FF80AB` 只出现在该主题定义，不在 L63/64/66 三个基线样式块（L66 实际值为 `#ba68c833`／`#ba68c8b3`／`#1a73e8`／`#c2e7ff`），透明度不同的值不视为同值。
- **继承的同类构件**（类名逐字沿用，不改语义）：`.posts-image-card`、`.posts-image-actions`、`.posts-image-wh`、`.posts-image-checkbox`、`.posts-image-type`、`.virtual-waterfall > [data-index]`、`.mm-masonry`／`.mm-masonry__item`、`.justified-container`、`.img_detail_tag`／`tag_type_*`、`.img_detail_cont`、`.poa_left_center`／`.poa_right_center`、`#enter-masonry`。
- **间距唯一权威（瀑布流卡片间距）**：取 `tokens.waterfall.cardGapPx = 8`，值出自 L66 `.justified-container{gap:8px}`／`.posts-image-card{margin-bottom:8px}`；`WaterfallMasonry` 的 `--gap` 由该令牌注入（8px 有承载元素），B05-R5/M2 的 8px 计算样式断言只针对 `cardGapPx`。**L64 `.mm-masonry{--gap:24}` 的 24px 不采纳、只作原件记录、不进入 `waterfall.*` 令牌**（`[选择]` P12）：依据是 seq 1065（`G-GOV-UI-ORIGINAL-WATERFALL-20261029`，Locked，用户 2026-10-29 明确纠错后发覆盖）明文「紧凑图片卡片与约8px间距」，按 `AGENTS.md` §2 权威顺序规则原件高于代码现状，故 8px 为唯一权威、两值不并存。圆角：`4px` 取 L66 `.virtual-waterfall>[data-index]`／`.virtual-waterfall .posts-image-card`，`5px` 取 L64 `img.preview`，`6px` 取 L63 `#enter-masonry`；不新造间距刻度／圆角档。
- **tokens.json 处置**：新增并列 `waterfall.*` 令牌组承载上述**从冻结原件取回的**值；**不改动、不继续扩散**既有 `colors.*`（AGENTS.md §0 已登记「Vuetify 默认值未继承原件」缺口，另案修正）；组件零字面色值，一律 CSS 自定义属性取自 `waterfall.*`。明暗两套只按 L66 `.theme--light/.theme--dark` 的实际值对齐（L1348—1365 仅作原件记录、不取其 `#BA68C8`／`#FF80AB`），不引入新配色体系；`waterfall.*` 为唯一 token 载体，不新增第二取值来源。
- **行为继承**：hover 动作条（L66 `.posts-image-actions`）、右键 `v-menu`（L9752—9763／L9912—9922）、预览键鼠（L9535—9555／L9485—9497）、下载悬停菜单（L9645—9656 → D019-1 把三项换为 2/3/4）、旋转（L9475—9478／L9606—9610 → D019-1 复制到卡片与详情下载按钮左）。

## 7. 逐条落点表（153 行，全覆盖、不抽样、不合并解释）

用法：按 seq 回 `artifacts/B05/rule-table.md` 读该行原文；本表只给**落点（文件:符号）／判法／验法**，不复述规则原文、不重复判定。判法按 `BATCH_PLAN.md` §6 判定分支 D：**甲**＝否定型/保留型义务（缺席可证：独立扫 `src/` 与入口/路由枚举）；**乙**＝正向行为义务（须有 `入口 → … → 承载符号` 生产调用链，仅规格函数＋单测不算）；**甲+乙**＝逐段取最严；**跟随**＝引用/汇总行不单独实现、验收随被引行；**登记**＝范围/交接核对，无产品代码；**待依赖**＝按 (a)(b)(c) 三条件实判后才可写，方案阶段不预支。

缩写前缀（服务端＝`src/server/`，前端＝`src/web/`）：
`WF/REPO`=waterfall/repository.js、`WF/SK`=waterfall/sort-key.js、`WF/FLT`=waterfall/filter.js、`WF/PG`=waterfall/paging.js、`WF/SNP`=waterfall/snapshot.js、`WF/VIEW`=waterfall/view.js、`WF/PREF`=waterfall/prefs.js、`WF/RT`=waterfall/routes.js、`WF/REV`=waterfall/reveal.js；`SIM/CLUS`=similarity/cluster.js、`SIM/RUN`=similarity/runner.js、`SIM/PAIR`=similarity/pairing.js、`SIM/REPO`=similarity/repository.js；`DPY/MK`=dpy/marker.js、`DPY/COMP`=dpy/computation.js、`DPY/REPO`=dpy/repository.js、`DPY/RT`=dpy/routes.js；`PV/CACHE`=preview/cache.js、`PV/HD`=preview/hd.js、`PV/RT`=preview/routes.js；`MIG016/017/018`=db/migrations/016_waterfall_meta.sql / 017_similarity.sql / 018_dpy.sql；`B02/*`=platform/works/*、platform/priority.js、platform/failure.js、platform/http-get.js；`B03/*`=library/*、artist-panel/query.js；`B04/*`=crawl/gates.js、crawl/task-event-repository.js、crawl/task-routes.js、artist-panel/stream.js；`WW/*`=waterfall/*（前端 22 文件）；`SH/*`=shell/*；`AP/SB`=artist-panel/SourceButtons.vue、`AP/PL`=artist-panel/PanelList.vue；`EV`=`artifacts/B05/`（登记型/负向枚举证据载体）；`T/U`=tests/unit/waterfall/、`T/I`=tests/integration/waterfall/、`T/E`=tests/e2e/waterfall/。
跨批可变文件（`main.js`／`App.vue`／`AppBar.vue`）的落点只写 §2.4 的唯一 grep 字面，不写裸行号。

| seq | 落点（文件:符号） | 判法 | 验法 |
|---:|---|---|---|
| 2 | `WW/LINK:sourceWorkHref` + `WW/PVTB:tagHref` | 乙+甲：外链构造有生产链（origin_url／有效标签 → href）；作品ID/标签搜索模块与额外卡片字段缺席可证 | `T/U/external-links.test.js::'2 来源作品页直达'`；`T/E/waterfall.spec.js::'2 无新增搜索模块'` |
| 4 | `WF/FLT:applyBlacklist` + `WF/PREF:importBlacklist` + `WW/BL` | 乙+甲：隐藏命中、名单复制/导入/导出有链；不删数据/不停抓取/不默认成人过滤缺席可证；单源标签 Y>D>P 随 `B02/META` | `T/U/filter.test.js::'4 黑名单只隐藏不删数据'`；`T/E/blacklist.spec.js::'4 黑名单UI段：名单读取/添加/删除/复制/剪贴板导入规范化与视图重建联动'` |
| 5 | `EV`（负向枚举） | 甲：多图 URL 清单批量导出入口/信号 0 命中；单图直达与外链保留随 seq 2 | `T/E/waterfall.spec.js::'5 无多图URL导出'`（枚举 0 命中） |
| 6 | `EV`（负向枚举） | 甲：作品标签纯文本独立复制/导出入口 0 命中；既有标签展示与黑名单名单导出不受影响 | `T/E/waterfall.spec.js::'6 无标签文本导出'`（枚举 0 命中） |
| 14 | `EV`（负向枚举） | 甲：收藏/星标及集中浏览入口 0 命中 | `T/E/waterfall.spec.js::'14 无收藏星标'` |
| 15 | `EV`（负向枚举） | 甲：随机浏览独立入口 0 命中；不扩展至程序内部正常算法 | `T/E/waterfall.spec.js::'15 无随机入口'` |
| 17 | `EV`（负向枚举） | 甲：横竖图/宽高比临时筛选 0 命中；封面比例随 `WW/LAYOUT` | `T/E/waterfall.spec.js::'17 无构图筛选'` |
| 18 | `WF/SK:compareWorks` + `EV` | 甲+乙：时间区间筛选 0 命中；发布时间排序不取消（随 seq 667 生产链） | `T/E/waterfall.spec.js::'18 无时间区间筛选'`；`T/U/sort-key.test.js::'667 发布时间排序'` |
| 19 | `EV`（负向枚举） | 甲：文件格式筛选 0 命中 | `T/E/waterfall.spec.js::'19 无格式筛选'` |
| 20 | `EV`（负向枚举） | 甲：文件大小区间筛选 0 命中 | `T/E/waterfall.spec.js::'20 无大小筛选'` |
| 21 | `EV`（负向枚举） | 甲：分辨率阈值筛选 0 命中；准入尺寸由 B02 承载 | `T/E/waterfall.spec.js::'21 无分辨率筛选'` |
| 22 | `EV`（负向枚举） | 甲：来源站评分范围筛选 0 命中 | `T/E/waterfall.spec.js::'22 无评分筛选'` |
| 24 | `WF/REV:revealLocalFile`（跟随 seq 696） | 跟随被引行 696；本行只核「确认保留」不新增 FS，不重写实现 | 随 696 证据 `T/I/routes.test.js::'696 资源管理器定位'` |
| 25 | `EV`（负向枚举） | 甲：独立 EXIF 查看模块 0 命中 | `T/E/waterfall.spec.js::'25 无EXIF模块'` |
| 32 | `EV`（负向枚举） | 甲：单图复制来源页面 URL 0 命中；外链随 seq 2 保留 | `T/E/waterfall.spec.js::'32 无来源URL复制'` |
| 36 | `EV`（负向枚举） | 甲：调用外部图片程序打开原图 0 命中；内置预览与定位保留 | `T/E/waterfall.spec.js::'36 无外部程序打开'` |
| 38 | `EV`（负向枚举） | 甲：复制本地原图路径到剪贴板 0 命中 | `T/E/waterfall.spec.js::'38 无路径复制'` |
| 41 | `WW/TAGCN:translateTags` + `tag-cn.json`（数据源登记 `sources/SOURCE_RECORD.json`）；**变更 r2/r3：`WW/TAGCN` 纯函数、`GET /api/waterfall/tag-cn` 端点与展示消费随 M4，M2 只落数据文件与来源登记** | 乙：施工前仅使用授权冻结原件完成旧翻译行为运行复现，记录真实标签输入、映射可用性、触发、缓存及异常提示证据（M2 登记对应证据文件）；标签中文异步翻译有生产链（真实标签/成功/失败/选文不跳变四态）；标题/简介管理模块缺席可证；只译标签（其他字段实际存在才补，不预建） | `T/E/tag-display.spec.js::'41 保留原文'`（页面无标签展示位/译文渲染的缺席反证）；`artifacts/B05/evidence/old-translation-repro.md`（旧翻译行为运行复现证据）。**变更 r2/r3：M2 只交词典数据文件、来源登记与旧行为复现；`tag-cn.js` 纯函数、端点与译文四态 e2e 随 B05-R3 归 M4（M2 期不建，避免零消费者公开面），对应单测同随 M4 重建。** |
| 42 | `EV`（负向枚举） | 甲：用户手动低资源模式开关 0 命中；虚拟瀑布流随 `WW/WM` | `T/E/waterfall.spec.js::'42 无低资源模式'` |
| 43 | `EV`（负向枚举） | 甲：同 PID 多页连续浏览独立模式 0 命中；按当前顺序预览导航随 seq 692 | `T/E/preview.spec.js::'43 无独立多页模式'` |
| 47 | `EV`（负向枚举） | 甲：最近浏览历史 0 命中；GM-052/127/DPY 保留（随 651/663/752） | `T/E/waterfall.spec.js::'47 无最近浏览历史'` |
| 48 | `EV`（负向枚举） | 甲：静态自动轮播 0 命中；手动前后导航随 692 | `T/E/preview.spec.js::'48 无自动轮播'` |
| 51 | `EV`（负向枚举） | 甲：用户自定义翻译纠错词典 0 命中；G-CAND-46 中文翻译随 41 实际可用 | `T/E/tag-display.spec.js::'51 无纠错词典'` |
| 57 | `EV`（负向枚举） | 甲：预览图像像素复制到剪贴板 0 命中 | `T/E/preview.spec.js::'57 无图像复制'` |
| 75 | `WW/PVM:restoreOnStartup` + `WF/PREF:anchor` | 甲+乙：重启不自动恢复未关闭预览（缺席可证）；位置恢复随 651/663/700 生产链 | `T/E/preview.spec.js::'75 重启不恢复未关闭预览'`；`T/I/prefs-restart.test.js::'651 位置锚点'` |
| 85 | `WW/HOT:createHotkeys` + `AP/PL`（增量接线） | 乙+甲：可配置键位＋冲突校验有链；侧栏在既有选择职责上补齐当前筛选结果全选／锚点范围选择／单项切换及事件接线（仍调既有 `selection` 端点与 `setSelection`），补真实 UI 三种操作断言；瀑布流严格单选/不多选缺席可证 | `T/U/hotkeys.test.js::'85 键位冲突校验'`；`T/E/panel-list.spec.js::'85 侧栏全选/范围/单项切换三种操作'`；`T/E/waterfall.spec.js::'85 瀑布流无多选'` |
| 106 | `SH/SV`（接线） + `WW/TB:scrollVisibility` + `WW/TBM:scrollDirection` | 乙：下滚隐藏/上滑恢复/聚焦保护/不影响状态有生产链；原文 scrollY>100/8px/180ms 为调优参考、不作固定验收值（`[选择]` P10） | `T/E/topbar.spec.js::'106 下滚隐藏上滑恢复聚焦保护'` |
| 107 | `WW/THEME:persistTheme` + `WW/TBA:fullscreenToggle` + `SH/THEMEJS` | 乙+甲：明暗主题手动切换、整页全屏有链；独立语言切换入口/弹层/配置 0 命中；切换不清筛选/锚点/任务 | `T/E/theme.spec.js::'107 主题与全屏'`、`T/E/topbar.spec.js::'107 无语言切换'` |
| 108 | `WW/TBM:SEVEN_ENTRIES` + `WW/VFC:strictLenient` | 乙+甲：七项合法入口与 G479 全序有链；严格/宽松为右下角单一控件、不造第二套/不进顶栏；语言切换/一键重置/左主导航缺席可证 | `T/E/topbar.spec.js::'458 七入口全序'`；`T/E/waterfall.spec.js::'108 单一严格宽松控件'` |
| 109 | `WW/TBA:requestSafeExit`（确认框） | 乙+甲：顶栏退出＝S12 整软件安全退出确认（非仅关闭页）有链；取消/Esc/焦点切换不结束应用、不误杀外部进程、防重入缺席可证；S12 执行本体归 `@B10`／seq1105（§10.4／§18-6） | `T/E/topbar.spec.js::'109 退出确认与取消'`；S12 本体接缝 `EV/receipts.md` |
| 110 | `WW/TB:layout` + `WW/TBM:SEVEN_ENTRIES` + `WW/PI` | 乙：单条顶栏左页面信息＋右七集中快捷、极窄仅快捷区横向滚动有链；页码输入/跳转保留（随 111） | `T/E/topbar.spec.js::'110 左信息右七项单行'` |
| 111 | `WW/PI` + `WW/PIM:commit` + `WF/RT`（`/api/waterfall/page`） | 乙：可编辑页码输入＋合法跳页有生产链（不降格为标签、不复用原站 page）；焦点/输入/键盘行为随 116/117/118 | `T/E/page-input.spec.js::'111 可编辑页码与跳页'` |
| 112 | `WF/VIEW:buildView` + `WF/PG:pageBounds` | 乙：当前筛选后已发布稳定序列固定容量逻辑分页有链；不把上游 page/抓取批次当用户页号；GM-200 排序随 667 | `T/I/view.test.js::'112 筛后逻辑分页边界'` |
| 113 | `WF/PG:PAGE_SIZE` | 乙：每逻辑页固定 40、不可配置有链（常量单一定义，前端不持有）；末页不足 40 正常显示 | `T/U/paging.test.js::'113 固定40与末页'` |
| 114 | `WF/SNP:seekPage` + `WW/PIM:atomicCommit` | 乙：未加载目标页受控按需读取、超界归真正末页、页码与画面原子提交有链；等待期草稿与已提交页分离 | `T/I/view.test.js::'114 超大页归末页原子提交'`；`T/U/page-input-model.test.js::'114 草稿隔离'` |
| 115 | `WF/SNP:freezeView` / `refreshView` | 乙：浏览期冻结成员/顺序/页号映射、非阻塞更新提示、主动刷新后原子换快照有链；失败保留旧快照 | `T/I/view.test.js::'115 冻结与刷新替换'` |
| 116 | `WW/PIM:onKey` | 乙：焦点内 ↑↓ 翻页、←→ 光标、Enter 提交有链；不照搬旧四向键；不在页码框时不扩为全局键 | `T/E/page-input.spec.js::'116 上下翻页左右光标'` |
| 117 | `WW/PIM:parseDraft` | 乙：十进制正整数输入、允许临时空白、非法不提交、长数安全有链；不静默抽取粘贴数字 | `T/U/page-input-model.test.js::'117 非法输入与临时空白'` |
| 118 | `WW/PIM:discardDraft` | 乙：Esc/失焦丢弃未提交草稿、恢复真实页码有链；不取消已提交合法跳页；顶栏输入时不因隐藏造失焦 | `T/E/page-input.spec.js::'118 Esc失焦恢复实际页'` |
| 124 | `sources/SOURCE_RECORD.json` + `EV`（目录枚举） | 登记/甲：V5 外壳及专属代码不进核心依赖；`src/` 无 V5 文件缺席可证；不改需求包 | `T/U/single-representation.test.js::'124 无V5依赖'`（目录枚举） |
| 125 | `sources/SOURCE_RECORD.json` + `EV` | 登记/甲：仅 V5 专属文件不交接、其他真实源码（含冻结原件）按原字节交接；核对目录清单，不擅改实现 | `EV/handoff-check.md`（施工期落；方案阶段只登记） |
| 128 | `WW/THEME:restoreTheme`（`ui_pref`） | 乙：重启恢复上次明确生效主题有链；不每次重置/不被系统覆盖；首次默认随 521 | `T/E/theme.spec.js::'128 重启恢复主题'` |
| 130 | `WW/TBM:SEVEN_ENTRIES[2]`（S04 入口） | 乙+跟随 B04：顶栏 S04 直达入口存在、只导航不抓取；四内页不上全局顶栏；六项原功能保留随 108 | `T/E/topbar.spec.js::'130 S04入口只导航'` |
| 456 | `WW/TBM:SEVEN_ENTRIES` | 乙：S04 与下载任务入口相邻、中间不插其他项（G477）；不推定左右全序（由 458 锁） | `T/E/topbar.spec.js::'456 下载与S04相邻'` |
| 457 | `WW/TBA:narrowSingleRow` + `WW/TBM:overflow` | 乙：窄屏七项单行紧凑图标、极窄仅右侧快捷区内部横向滚动有链；不删项/不二级更多/不整页横向滚动 | `T/E/topbar.spec.js::'457 窄屏单行局部滚动'` |
| 458 | `WW/TBM:SEVEN_ENTRIES` | 乙：七入口从左到右完整全序 画师→下载→S04→主题→全屏→设置→退出（G479）单一常量；不复活历史误记顺序 | `T/E/topbar.spec.js::'458 七入口全序'`；`T/U/topbar-model.test.js::'458 SEVEN_ENTRIES 常量'` |
| 459 | `WW/TBA:fadeEdges` + `WW/TBM:overflow` | 乙：真实溢出时边缘渐隐、到尽头消失、七项全可见不显示有链；不占第八槽/不吞指针事件 | `T/E/topbar.spec.js::'459 边缘渐隐'` |
| 460 | `WW/TBA:snapToBoundary` | 乙：滑动结束后按钮边界轻度吸附有链；不改次序/尺寸/激活态、不误点击、150ms Ease-out 随既有令牌 | `T/E/topbar.spec.js::'460 滑动吸附'` |
| 461 | `AP/SB:hoverClass`（增量接线） | 乙：正常来源按钮 hover 轻微背景高亮有链；故障陶土红/待确认紫/2px 状态边框优先不被覆盖；不新建视觉体系 | `T/E/source-buttons.spec.js::'461 悬停轻微高亮'`（计算样式） |
| 462 | `WW/TBA:resetScrollOnReshow` | 乙：重新显示/重新进入时右快捷区水平视口回第一个入口有链；持续可见时不反复重置 | `T/E/topbar.spec.js::'462 重新显示回首入口'` |
| 463 | `AP/SB:pressedClass`（增量接线） | 乙：来源按钮按下背景较 hover 再加深一档、松开恢复有链；不改尺寸/边框/布局；故障态优先 | `T/E/source-buttons.spec.js::'463 按下加深'` |
| 464 | `AP/SB`（无 selected 态） + `EV` | 甲+乙：来源主页按钮不新增持续选中背景/边框/selected 字段缺席可证；G482/G484 瞬时反馈与故障/待确认业务态保留 | `T/E/source-buttons.spec.js::'464 无持续选中态'`（无 selected 类/字段） |
| 521 | `WW/THEME:DEFAULT_LIGHT` | 乙：首次无有效偏好默认亮色有链；已选深色不被覆盖（随 128） | `T/E/theme.spec.js::'521 首次默认亮色'` |
| 640 | 两条生产建档入口均落既有写者 `identity/repository.js#setSelection`：①`ensureArtistFromFolder`（`setSelection(artistId, true)`，入口链 `library/routes.js → scanner.js:86`）；②`denyCandidate` 的 `createIndependentArtist` 分支（入口链 `identity/routes.js:34-39 → binding.js:195`，本批补一行 `repo.setSelection(artistId, true)`）。`registerArtist()` 在生产代码零调用方（仅测试夹具），**不作落点、不在其内新增默认勾选** | 乙：首次收录新画师默认勾选经既有 `artist_selection` 写入有链（两条入口各一断言）；不新建表/不改 B03 判定、不新建写者 | `T/I/view.test.js::'640 首次收录默认勾选'`（经 `ensureArtistFromFolder` 真链）；`T/I/binding.test.js::'640 否认后独立建档默认勾选'` |
| 641 | `WF/FLT:excludeDownloaded` / `onlyUndownloaded` | 乙：两个**独立**谓词（不与 DPY 历史边界混同）有链；各自语义分别断言 | `T/U/filter.test.js::'641 两谓词互不等价'` |
| 642 | `WF/SK:postedAtOf` + `MIG016` + `B02/ADM`（增量） | 乙：按原来源平台实际上传日期、旧图优先有链；不以创作/发现/入库日期替代；`posted_at` 新列由 B02 采集（§18-2 默认） | `T/U/sort-key.test.js::'642 上传日期非created_at'`；`T/I/view.test.js::'642 posted_at 写入链'`（从来源响应进入 `adapters → recordFetcher → admission → 唯一写库` 生产构造链，不向末端夹具补日期） |
| 643 | `WF/SK:displaySource`（消费 `B02/PRI:priority.pick`） | 乙：多来源取优先选中来源时间信息、图片来源 P>Y>D 有链（B05-R6）；不合并他源标签 | `T/I/sort-key.test.js::'643 展示来源PYD'`（含 `B05-R6`） |
| 644 | `EV`（登记） | 甲/登记：「来源缺上传日期」假设不成立、不实现新排序机制；获取日期失败归既有异常机制（不锁 A/B/C） | `EV/receipts.md`（登记，不建代码） |
| 645 | `WF/FLT:DELETED_LABEL` + `WW/WC:statusBadge`（消费 `B03/LIBREPO`） | 乙：本地删除后用「图片已删除」可辨识状态、显示与筛选有链；不直接丢历史 | `T/I/view.test.js::'645 已删除态'` |
| 646 | `WF/REPO:listReleased`（`work_version.page_key` → 一页一卡） | 乙：多页 PID 各页独立卡片、分别参与展示与下载状态有链 | `T/I/view.test.js::'646 同PID各页独立卡片'` |
| 647 | `WF/SK:pageOrder` + `SIM/CLUS:clusterPriority` | 乙：同 PID 合格多页 p0/p1 连续排列、一页一卡有链；遇相似簇按 676 优先 | `T/U/sort-key.test.js::'647 p0p1连续与簇优先'` |
| 648 | `WF/PREF:strictMode`（`ui_pref`） | 乙：重启恢复上次严格/宽松模式有链；与页码回第 1 页分账 | `T/I/prefs-restart.test.js::'648 重启恢复筛选模式'` |
| 649 | `B03/artist_selection`（只读） + `WF/VIEW` | 乙/跟随 B03：勾选画师名单重启后保留（既有表持久），本批消费不复制 | `T/I/view.test.js::'649 勾选名单持久'` |
| 650 | `WF/SNP:anchorByCurrent` + `WW/WP:onBackgroundUpdate` | 乙：普通后台更新以当前浏览作品为锚点保位有链；GM-319 整轮重排例外随 688 | `T/I/view.test.js::'650 后台更新保位'` |
| 651 | `WF/PREF:anchor` + `WW/WP:restoreAnchor` | 乙：重启优先回到上次浏览作品附近有链（锚点键持久）；不新增强制定位的过强约束 | `T/E/waterfall.spec.js::'651 重启回到上次附近'` |
| 652 | `WW/WC:statusBadge` | 乙：下载成功立即更新状态角标有链；不强制即时重算整个筛选（缺席可证） | `T/E/waterfall.spec.js::'652 角标即时更新'` |
| 653 | `WW/VFC:onModeChange` + `WW/WP:scrollTop` | 乙：主动切换严格/宽松回顶部有链 | `T/E/waterfall.spec.js::'653 切换筛选回顶'` |
| 654 | `WW/WP:onSelectionChange` | 乙：手动改画师勾选范围从顶部显示有链 | `T/E/waterfall.spec.js::'654 改勾选回顶'` |
| 655 | `WW/WC:coverStyle`（L66 无模糊） | 乙+甲：符合展示条件封面清晰显示有链；额外模糊遮罩 0 命中 | `T/E/waterfall.spec.js::'655 封面无模糊遮罩'`（计算样式） |
| 656 | `WW/LAYOUT:rowSpan`（L64 `--img-proportional-height`） | 乙：封面保持固有长宽比、不强制裁方图有链（比例跨度计算） | `T/U/layout-model.test.js::'656 固有比例跨度'` |
| 657 | `EV`（负向枚举） | 甲：新版本图片「新版本」特殊标志 0 命中 | `T/E/waterfall.spec.js::'657 无新版本标志'` |
| 658 | `EV`（负向枚举） | 甲：单独 P/Y/D 作品 ID 检索入口 0 命中；导航沿用既有 | `T/E/waterfall.spec.js::'658 无ID检索入口'` |
| 659 | `WF/SK:noPin`（跟随 667） | 乙：新增账号补扫旧作按全局时间排序、不额外置顶有链（与 674 同一 `noPin`） | `T/U/sort-key.test.js::'659 补扫不置顶'` |
| 660 | `B03/AP`（画师列表既有排序） + `EV` | 跟随 B03/甲：画师列表保持旧项目实际排序、重构不擅改；缺席可证（未改排序键） | `T/E/panel-list.spec.js::'660 画师列表序不变'` |
| 661 | `WW/WP:initialLoad` + `WF/VIEW` | 乙：保留启动与预填充、不新增「全部加载完才能打开」阻塞有链 | `T/E/waterfall.spec.js::'661 启动不阻塞'` |
| 662 | `AP/PL`（既有多选） + `EV` | 甲+跟随 B03：画师列表只保留既有多选、不新增全选复杂控制（0 命中） | `T/E/panel-list.spec.js::'662 无新增全选'` |
| 663 | `WW/WP:onF5` | 乙：F5 后滚动位置沿用旧版真实行为（浏览器原生 `scrollRestoration`），不擅定不同策略 | `T/E/waterfall.spec.js::'663 F5位置恢复'` |
| 664 | `WW/WM:virtualWindow`（L1237—1261） | 乙：前端只渲染当前可见附近卡片有链；网络封面加载与后台相似度处理不被阻塞 | `T/U/layout-model.test.js::'664 可见窗口'` |
| 665 | `EV`（负向枚举） | 甲：年份/月度快速跳转控件 0 命中 | `T/E/topbar.spec.js::'665 无年月跳转'` |
| 666 | `WF/SK:compareWorks` | 乙：平台内按作品 ID 旧到新、跨平台同时间 P>Y>D 有链 | `T/U/sort-key.test.js::'666 平台内ID序与PYD并列'` |
| 667 | `WF/SK:compareWorks` + `WF/VIEW:buildView` | 乙：**全局排序唯一权威**：发布时间旧→新、同时间 P>Y>D、作品 ID 稳定；有生产调用链（GATES→REPO→VIEW） | `T/U/sort-key.test.js::'667 全局旧到新PYD稳定ID'`；`T/I/view.test.js::'667 生产调用链'` |
| 668 | `WW/WC:sourceIdDisplay` + `EV` | 乙+甲：来源平台/ID 卡片展示沿用旧版有链；额外 P/Y/D 角标或专门字段 0 命中 | `T/E/waterfall.spec.js::'668 无额外角标'` |
| 669 | `B03/AP`（画师搜索） + `EV` | 甲+跟随 B03：画师搜索只筛画师列表、不改勾选范围/作品范围（缺席可证） | `T/E/panel-list.spec.js::'669 搜索只筛列表'` |
| 670 | `EV`（负向枚举） | 甲：按作品标签筛选 0 命中（黑名单是隐藏、非正向筛选） | `T/E/waterfall.spec.js::'670 无标签筛选'` |
| 671 | `EV`（负向枚举） | 甲：按来源平台 P/Y/D 单独筛选 0 命中；保持混合展示 | `T/E/waterfall.spec.js::'671 无平台筛选'` |
| 672 | `WF/SNP:anchorByCurrent` + `SIM/RUN:reorderWholeFlow` | 乙：普通批次更新保位有链；GM-319 整轮重排例外随 688（不保锚点） | `T/I/view.test.js::'672 保位与重排例外'` |
| 673 | 跟随 seq 646 / 647 | 跟随被引行：同 PID 各页单独展示、单独下载（已有功能），不重写、不双计 | 随 646/647 证据 |
| 674 | `WF/SK:noPin` + `DPY/MK`（职责分离） | 乙：漏抓/补录不临时置顶、按 GM-199/200 与簇规则排序有链；DPY 标记点独立更新/成败规则保留但不控制置顶 | `T/U/sort-key.test.js::'674 不置顶'`；B04 636—639 依赖点即本行 |
| 675 | `SIM/CLUS:sameArtistGuard` | 乙：相似度比较仅同一画师集合内、不跨画师有链 | `T/U/cluster.test.js::'675 同画师约束'` |
| 676 | `SIM/CLUS:clusterPriority` | 乙：相似簇聚合在排序上优先于同 PID 多页连续有链 | `T/U/cluster.test.js::'676 簇优先于p0p1'` |
| 677 | `WF/VIEW:expandClusters` | 乙：相似簇默认展开、不必额外点击有链 | `T/E/cluster.spec.js::'677 默认展开'` |
| 678 | `SIM/CLUS:clusterTime` | 乙：簇按符合条件新图时间定位、不被旧图拖到错误位置有链 | `T/U/cluster.test.js::'678 新图时间定位'` |
| 679 | `SIM/CLUS:latestAnchor` | 乙：多个合格新图关联同一簇时以最新合格新图为定位基准有链 | `T/U/cluster.test.js::'679 最新合格新图基准'` |
| 680 | `EV`（负向枚举） | 甲：手工拆簇/合簇修正工具 0 命中 | `T/E/cluster.spec.js::'680 无拆簇合簇工具'` |
| 681 | `SIM/RUN:qualityGate` + `EV`（算法允许来源登记 §8.6／`EV/receipts.md`） | 乙+甲：明确综合质量/覆盖算法的允许来源、函数及输入输出／质量覆盖判定；无法取得允许来源时将该义务登记为缺口及去向，不以 `qualityGate` 符号或「无用户阈值」测试证明算法交付，不自行创造算法后称「沿用」；用户阈值设置 0 命中 | `T/I/similarity-round.test.js::'681 无用户阈值'`（仅负向段）；算法允许来源／输入输出／判定的证据登记 `EV/receipts.md`，未取得时登记缺口与去向（§8.6） |
| 682 | `WF/VIEW:expandClusters` + `EV` | 乙+甲：默认展开有链；组别标记等冗余 UI 0 命中 | `T/E/cluster.spec.js::'682 无组别标记'` |
| 683 | `SIM/RUN:startOnEnter` | 乙：进入大画师瀑布流立即启动已准入图片的封面获取与相似度检索有链；DOM 仍按 664 可见渲染、不跳过发布门槛（接缝 B06 封面缓存） | `T/I/similarity-round.test.js::'683 进入即启动'` |
| 684 | `SIM/RUN:onGroupFound` / `roundComplete` | 乙：发现一组实时更新、全部完成提示有链（完成提示渲染归 B08） | `T/I/similarity-round.test.js::'684 逐组更新与完成'` |
| 685 | `SIM/PAIR:reuseAndPair` + `SIM/REPO#listPairFacts(roundId)`（逐对完成事实唯一写者／恢复查询唯一读面；消费 `B04/TER:listLatestPairReceipts` 仅作逐作品回执） | 乙：区分逐作品回执与逐对完成事实（两端身份 `work_id`／`peer_work_id`、逐对结果 `pair_result`、逐对完成状态 `pair_state` 落 §4 017 行 `similarity_cluster_member` 扩展列）；复用已完成旧旧配对、新图逐一配旧图且新图互配有链；`listPairFacts(roundId)` 按 `pair_state` 区分「簇内已算完的配对」与「部分完成／重启续跑未完成」供 GM-302 复用；不保留两套、不另建 `similarity_pair` | `T/U/cluster.test.js::'685 配对复用与全配对'`；`T/I/similarity-round.test.js::'685 逐对完成事实与恢复查询'`（查 §4 017 行 `similarity_cluster_member(work_id, peer_work_id, pair_result, pair_state)` 与 `SIM/REPO#listPairFacts(roundId)`，断言两端身份／结果／状态及续跑复用） |
| 686 | `SIM/RUN:priority` | 乙：后台继续、前台加载/下载/排列/检索最高优先有链（不改 B02 池 tier 语义） | `T/I/similarity-round.test.js::'686 后台优先级'` |
| 687 | `SIM/RUN:resume` + `MIG017:similarity_round` | 乙：未重开画师瀑布流也自动后台继续、复用已完成配对有链（整轮状态持久） | `T/I/similarity-round.test.js::'687 重启续跑'` |
| 688 | `SIM/RUN:reorderWholeFlow` + `WF/VIEW` | 乙：整轮真正完成时按簇与既定排序统一全流重排、不保滚动/观看锚点有链；检索期间不即时移动卡片 | `T/I/similarity-round.test.js::'688 整轮重排不保锚点'` |
| 689 | `SIM/RUN:singleSignal` | 乙：完成状态与全流重排状态合并为唯一准确通知（一次、不误报）有链；**渲染待依赖 @B08**（F13 栏，§10.4） | `T/I/similarity-round.test.js::'689 单一合并信号'`；`EV/receipts.md` 三列登记 |
| 690 | `WW/PD:open` | 乙：点击瀑布流图片在软件内部打开大图预览有链 | `T/E/preview.spec.js::'690 点击开预览'` |
| 691 | `PV/HD:fetchAndReplace` + `WW/PVIMG:replace` | 乙：打开预览后后台取高清原图、成功替换有链（低清占位→替换） | `T/E/preview.spec.js::'691 高清替换'` |
| 692 | `WW/PVM:navigationSequence` | 乙：上一张/下一张按当前瀑布流实际排序+筛选后卡片顺序导航有链 | `T/E/preview.spec.js::'692 按当前顺序导航'` |
| 693 | `PV/CACHE:evict` | 乙：高清预览缓存有限容量自动淘汰、区别于长期封面缓存有链 | `T/I/preview-cache.test.js::'693 缓存上限'` |
| 694 | `PV/CACHE:prefetchNext` | 乙：查看预览时预取下一张高清有链 | `T/I/preview-cache.test.js::'694 预取下一张'` |
| 695 | `PV/HD:isAnimatable` | 乙：排除 ugoira/动态 GIF/WebP、静态 WebP 按普通图片有链 | `T/U/preview-model.test.js::'695 动画类排除'` |
| 696 | `WF/REV:revealLocalFile` | 乙：图片卡片提供资源管理器定位本地原文件有链（`spawn` 数组参数、路径单一构造） | `T/I/routes.test.js::'696 资源管理器定位'` |
| 697 | `WW/LAYOUT:columnCount` + `WF/PREF`（`ui_pref`） + `EV` | 乙+甲：保留既有列数/布局控制方式（单一列数设置）有链；第二套列数设置 0 命中 | `T/E/waterfall.spec.js::'697 单一列数控制'` |
| 698 | `WW/PVM:keys`（L9535—9555） + `EV` | 乙+甲：保留既有预览键鼠快捷操作有链；擅自新增按键 0 命中 | `T/E/preview.spec.js::'698 既有键鼠保留'` |
| 699 | `WW/PVTB:downloadCurrent` | 乙：预览页点击下载只下载当前所看图片、不自动跳下一张有链（接缝 B06 执行） | `T/E/preview.spec.js::'699 只下当前张'` |
| 700 | `WW/WP:onPreviewClose`（跟随 651/663） | 乙：关闭预览后保持旧软件返回位置/滚动恢复有链；不新增强制定位最后预览图/回顶 | `T/E/preview.spec.js::'700 关闭返回位置'` |
| 701 | `WW/PVIMG:zoom`（L9485—9497） | 乙：保持既有放大缩小交互有链（FitToPage/Width/Height/Original） | `T/E/preview.spec.js::'701 缩放交互'` |
| 702 | `PV/HD:preferLocal`（消费 `B03/LIBREPO`） | 乙：高清预览优先使用本地已有对应完整原图有链 | `T/I/hd-fetch.test.js::'702 优先本地原图'` |
| 703 | `PV/CACHE:evict` + `EV` | 乙+甲：按既有容量限制与自动淘汰有链；多余手动清理入口 0 命中 | `T/I/preview-cache.test.js::'703 无手动清理'` |
| 704 | `PV/CACHE:shareForDownload` | 乙：已完整取得可作正式原图内容、点击下载可复用有链；**下载执行待依赖 @B06**（§10.4） | `T/I/preview-cache.test.js::'704 复用已取得内容'`；三列登记 B06 |
| 705 | `PV/CACHE:inFlightShare` | 乙：原图正在获取时点击正式下载复用同一请求、避免重复网络有链；**待依赖 @B06** | `T/I/preview-cache.test.js::'705 在途请求复用'` |
| 706 | `PV/CACHE:detachOnClose` | 乙：关闭预览不终止已启动高清缓存获取有链；共享任务完成保存到 1an **待依赖 @B06** | `T/I/preview-cache.test.js::'706 关闭不终止'` |
| 707 | `WW/PVM:freezeSequence` | 乙：预览打开时冻结上/下张导航序列、后台新图不改当次顺序、下次打开用最新有链 | `T/E/preview.spec.js::'707 导航序列冻结'` |
| 751 | `DPY/MK:boundary` + `EV` | 甲+乙：已看状态按 DPY 标记点及人工更新逻辑有链；不凭滚动自动替用户标记已看缺席可证 | `T/I/dpy-markers.test.js::'751 不自动标记'` |
| 752 | `WW/CTX:markDpy` + `DPY/RT` + `DPY/MK` | 乙+甲：右键明确设置、各勾选画师分别计算边界有链；凭滚动自动改标记 0 命中 | `T/E/contextmenu.spec.js::'752 右键设置DPY'` |
| 753 | `DPY/COMP:perArtist` | 乙：多画师更新各自独立、成功保留失败可重试、不全体回滚有链 | `T/I/dpy-markers.test.js::'753 独立成败'` |
| 754 | `WW/CTX:confirm` + `EV` | 乙+甲：更新前用户确认有链；额外撤销机制 0 命中 | `T/E/contextmenu.spec.js::'754 确认前置'` |
| 755 | `DPY/MK:boundary`（跨批登记 B04 补扫入流） | 乙/接缝：边界值供「此前失败后又抓到的作品重启/刷新后进候选」消费；本批不代改 B04 判定，按三列登记 | `EV/receipts.md`（三列登记）；`T/I/dpy-markers.test.js::'755 边界可读'` |
| 756 | `WF/FLT:boundaryBreak` + `B02/admission`（尺寸准入只读） | 乙/接缝：合格补回/漏抓新图可突破已下载或历史边界、不突破硬性尺寸准入有链；尺寸判定不复制（用 B02 准入） | `T/I/view.test.js::'756 边界突破不破尺寸'` |
| 757 | `WF/FLT:noImmediateFilter` | 甲+乙：人工更新 DPY 标记后不即时强制过滤当前已有图片（缺席可证）；现有即时可视状态照常刷新 | `T/I/view.test.js::'757 不即时过滤'` |
| 758 | `DPY/COMP:recover` + `MIG018:dpy_computation` | 乙：重启恢复未完成 DPY 标记计算有链（计算状态持久） | `T/I/dpy-markers.test.js::'758 重启恢复计算'` |
| 759 | `DPY/COMP:coordinate` | 乙：前一计算未结束允许新请求、协调防旧计算覆盖新决定有链 | `T/I/dpy-markers.test.js::'759 并发协调'` |
| 760 | `DPY/MK:perPlatform` | 乙：同画师同平台多账号共用一套该画师该平台 DPY 标记要求有链 | `T/I/dpy-markers.test.js::'760 同平台共用'` |
| 761 | `DPY/COMP:allAccountsDone` | 乙：只有该画师同平台所有已绑定账号都满足成功条件才算完成有链 | `T/I/dpy-markers.test.js::'761 全账号成功'` |
| 991 | 跟随 seq 106（F17-UI-02，decision_ref G-CAND-113） | 跟随被引行，不单独实现、不重写判定、不双计 | 随 106 证据 |
| 992 | 跟随 seq 107（F17-UI-02-FUNC-01，G-CAND-114） | 跟随被引行 | 随 107 证据 |
| 993 | 跟随 seq 108（F17-UI-02-SHORTCUT-01，G-CAND-115） | 跟随被引行（其 `PARTIAL_SUPERSESSION` 状态由 108 承担） | 随 108 证据 |
| 994 | 跟随 seq 109（F17-UI-02-EXIT-01，G-CAND-116） | 跟随被引行 | 随 109 证据 |
| 995 | 跟随 seq 110（F17-UI-02-LAYOUT-01，G-CAND-117） | 跟随被引行 | 随 110 证据 |
| 996 | 跟随 seq 111（F17-UI-02-PAGE-01，G-CAND-118） | 跟随被引行 | 随 111 证据 |
| 997 | 跟随 seq 112（F17-UI-02-PAGE-02，G-CAND-119） | 跟随被引行 | 随 112 证据 |
| 998 | 跟随 seq 113（F17-UI-02-PAGE-03，G-CAND-120） | 跟随被引行 | 随 113 证据 |
| 999 | 跟随 seq 114（F17-UI-02-PAGE-04，G-CAND-121） | 跟随被引行 | 随 114 证据 |
| 1000 | 跟随 seq 115（F17-UI-02-PAGE-05，G-CAND-122） | 跟随被引行 | 随 115 证据 |
| 1001 | 跟随 seq 116（F17-UI-02-PAGE-06-KEY-01，G-CAND-123） | 跟随被引行 | 随 116 证据 |
| 1002 | 跟随 seq 117（F17-UI-02-PAGE-06-INPUT-01，G-CAND-124） | 跟随被引行 | 随 117 证据 |
| 1003 | 跟随 seq 118（F17-UI-02-PAGE-06-FOCUS-01，G-CAND-125） | 跟随被引行 | 随 118 证据 |
| 1012 | 跟随 seq 128（F17-UI08-THEME-INIT01，G-CAND-135） | 跟随被引行；「首次默认未锁定」由 521 补齐，不在本行另判 | 随 128/521 证据 |
| 1014 | 跟随 seq 130（F17-UI02-S04-TOPBAR-ENTRY，G-CAND-137） | 跟随被引行 | 随 130 证据 |
| 1034 | 跟随 seq 646/647/673（G06 同 PID 各页） | 跟随被引行并补「保存图片≠瀑布流新增作品」的登记核对，不单独实现 | 随 646/647 证据 + `EV/receipts.md` |
| 1040 | 跟随 seq 2/6 + `WW/PVTB:tagChips`（B05-R3 展示面） | 跟随被引行；「标签展示位沿用旧项目、不新增位置/控件/卡片信息区」缺席可证；Q310/Q311-B 由 `B02/META` 承载 | `T/E/tag-display.spec.js::'1040 标签展示位'`（含 `B05-R3`；变更 r2：展示面实体随 M4） |
| 1041 | 跟随 seq 688/689（G14 相似检索全流重排与通知） | 跟随被引行；「统一右侧固定通知栏」渲染归 `@B08`，本行不代实现、只登记 | 随 688/689 证据 + `EV/receipts.md` 三列登记 |
| 1068 | 跟随 seq 688/689/650/672（RUN-02 汇总） | 跟随被引行汇总，不独立登记依赖、不重写判定 | 随 688/689 证据 |
| 1069 | 跟随 seq 674/659（RUN-03 汇总） | 跟随被引行汇总；DPY 标记点独立职责随 751—761 | 随 674/659 证据 |
| 1073 | 跟随 seq 648/651/650/672/664/683（RUN-07 汇总） | 跟随被引行汇总；封面加载与可见 DOM 分层随 664，正常更新保位随 650/672 | 随各被引行证据 |

**跟随行清单（逐行注明，共 23 行；其中 1034/1040/1041 为「跟随＋次落点」）**：24、673、991—1003（13）、1012、1014、1034、1040、1041、1068、1069、1073；另 108/130/456—458/659/674 等为「同族单一实现」行，§3.2 已点名，不双计。**机检覆盖与两算见报告第 1 项**：§7 数据行 = 153，§1.1 八子项合计 = 153，§9 六里程碑两两不交合计 = 153。

## 8. 算法与口径（输入／输出／边界／与原件行为的一致性依据）

### 8.1 布局算法（多列原始比例）

- **输入**：容器可用宽度 `W`、列数设置 `cols`（单一 `ui_pref` 键，断点表）、每张卡 `w/h`（来自 `work_version.resolution`；缺失时用占位比例，占位本体归 B06 740—750）。**输出**：列数 `n`、每卡 `left/top`（最短列）或 `grid-row-end:span`（CSS Grid 比例跨度）、虚拟渲染窗口 `[start,end]`。**边界**：`w/h` 缺失不伪造比例、不裁成方图（GM-115）；`cols=0` 按视口断点自适应；只渲染可见附近（GM-197），容器高度取各列最高。
- **一致性依据**：冻结原件 L64 `.mm-masonry`（CSS Grid `repeat(auto-fill,minmax(var(--_col-width-px),1fr))` + `--img-proportional-height: calc(var(--h)*var(--_col-width)/(var(--w)))`，`grid-row-end:span` 保持比例）；L66 `.justified-container{gap:8px}`、`.posts-image-card{margin-bottom:8px}`；L2376—2395 `columnCount` 断点；L1145—1264 `VirtualWaterfall` 最短列 `columnsTop.indexOf(Math.min(...))`；L1237—1261 虚拟窗口；L9731—9738 `imgCardStyle` 设 `--w/--h`。`[选择]` P2：取**单一 CSS Grid 比例跨度**方案（不重建原件的 masonry/grid/justified/virtual/masonry2 四套布局），列数控制只有一处。**间距唯一权威见 §6.3／§11 P12**：本布局卡片间距只取 `cardGapPx = 8`（L66），L64 `--gap:24` 只作原件记录、不作间距权威（不采纳），故此处 L64 仅用于 CSS Grid 比例跨度算法、与 L66 的 8px 不构成两个间距权威。

### 8.2 排序键（旧→新、P>Y>D、稳定 ID）

- **输入**：已合法发布作品集合（B04 `gates.releaseSet`）＋ 每作品各来源的 `posted_at`（016）＋ `source_priority`（009）＋ `work_source.source_pid`／`work.id`。**输出**：稳定全序序列。**边界**：`posted_at` 缺失按既有异常机制（GM-020），**不**用 `created_at`／发现／入库日期替代（GM-018）；同时间以展示来源 P>Y>D 打破并列、再以作品 ID 稳定（GM-199/200）；多来源取优先选中来源时间、不合并他源（GM-019）；漏抓/补录不置顶（GM-323/674/GM-133/659）。
- **一致性依据**：**排序口径来自规则原件 GM-199/200/018/019（02 GM_F05.json），不是冻结原件行为**——冻结原件 L2344 `imageList:[]`、L8071—8074 仅 `uniqBy([...],'id')` 按抓取顺序 append，**无 `imageList.sort()`**（仅 L7102/7384/9141 为标签按类型排序）；L6284—6295 只把 `created_at` 解析为展示用数字。故本批排序是**新增构造**，不声称原件已有；`createdAt` 解析行号仅作「原站帖确实带上传日期」的证据。展示来源优先级复用 009 `source_priority` 种子与 `priority.pick`（B05-R6）。

### 8.3 筛选组合（黑名单／严格宽松／已删除／DPY 边界）

- **输入**：画师勾选集 `artist_selection`、严格/宽松模式、黑名单名单、作品标签（`work_meta.tags_json`）、`local_file.present/owned`、DPY 边界值。**输出**：过滤后已发布序列。**边界**：黑名单只隐藏命中作品，不删数据/不停抓取/不改准入（G-CAND-04），用户不配置时不默认屏蔽、不擅自加成人过滤（GM-082）；`excludeDownloaded` 与 `onlyUndownloaded` 为**两个独立谓词**，下载状态排除不等同 DPY 历史边界（GM-017）；「图片已删除」为可辨识状态非丢历史（GM-026）；人工更新 DPY 标记后不即时强制过滤已有图片（GM-121）；合格补回/漏抓新图可突破已下载/历史边界但不突破尺寸准入（GM-093，尺寸判定用 B02 准入，不复制）；**不**提供正向标签筛选（GM-244）、平台单筛（GM-245）、格式/大小/分辨率/评分/时间筛选（甲族）。
- **一致性依据**：冻结原件 L90 `blacklist`（localStorage）、L8038—8054 `handleBlacklist`（`results.filter(e => !blacklist.some(w => tags.includes(w.toLowerCase())))`）、L8809—8815 `v-combobox.blacklist_combobox`、L8692—8704 剪贴板导入/导出；L66 `.blacklist_combobox` 类。严格/宽松单控件在**冻结原件缺席**（§10 明示；仅 L8863 "Hide held posts" 设置开关与 L9922—9924 粉色刷新 FAB），故两谓词语义只由规则原件 GM-017/043/071 推出，标 `[选择]` P4、**不猜测旧状态代码映射**（§16-1／§18-1）。

### 8.4 位置恢复（重启／F5／后台更新／关闭预览）

- **输入**：`ui_pref` 位置锚点（上次浏览作品 ID）、当前冻结视图成员序列、后台更新事件、整轮重排事件、预览开合事件。**输出**：滚动目标（作品锚点或顶部）。**边界**：重启优先回到上次浏览附近（GM-052）；F5 沿用旧版真实行为、不擅定不同策略（GM-194）；普通后台更新以当前作品为锚点保位（GM-051/250），**GM-319 整轮重排例外不保锚点**；切严格/宽松（GM-071）、改画师勾选（GM-081）回顶；关闭预览保持旧返回位置（GM-127）；重启不自动恢复未关闭的高清预览（G-CAND-81）。锚点须在当前合法筛选视图内有确定归属，不支持时明确反馈、不串画师/不展示错误图片。
- **一致性依据**：冻结原件**无** `scrollRestoration`/`scrollIntoView`/`popstate`（§8 明示；仅 L8036/8246/8327/8360 `replaceState/pushState` 改 URL、L6686/8095/8126 `scrollTop=0/1` 为虚拟布局 reflow 触发）——故恢复行为为**新增构造**，口径回规则原件；`history` 只作 URL 证据，不作恢复锚点依据。

### 8.5 逻辑分页与视图冻结（40 张／原子提交／越界归末页）

- **输入**：当前筛选后已发布稳定序列、`viewId`＋`version`、目标页码草稿、受控按需读取结果。**输出**：`[(p-1)*40, min(p*40, len))` 边界、原子提交的「页码＋画面」事件。**边界**：页容量固定 40 不可配置（G120），常量只在 `WF/PG` 定义一次；筛除项不计入页号、不形成空洞页码；总页数未知时如实标 `pageCountConfirmed=false`，不把已加载末页/批次号当末页；超大正整数在确证真实末页后夹取并**一次性**同步页码与画面（G121）；等待期草稿与已提交页分离、失败/取消保留旧页并给原因；冻结视图的远处逻辑页须与同一快照版本一致，不拼不同版本（G122）；刷新只读已有数据（GM-048），不触发查新/重启。
- **一致性依据**：冻结原件 L8444—8457 `keyActions`/`goToPage`（Enter 跳、↑/← 前页、↓/→ 后页）与 L8512—8513 `keyup` 绑定、L8115—8119 `loadPostsByPage`（清空 `imageList` 替换）是**旧站 page 参数模型**，G118—125 明文「不照搬旧四向键」「不等价于上游 page 参数」；本批取 G123 的 ↑↓ 翻页、←→ 光标，取 G119—122 的筛后 40 张冻结快照模型。B04 `crawl/results.js` 的「先筛后分页＋超界钳末页」为**服务端纪律口径**（页尺寸各自定义一次，不复制 20）。

### 8.6 相似簇聚合与相似检索

- **输入**：同画师作品集、配对回执（`crawl_task_event(kind='pair')`）、新图合格性、发布时间、整轮状态（`similarity_round`）。**输出**：簇分组（默认展开、无组别标记）、簇定位时间、整轮完成单一信号。**边界**：仅同画师内比较（GM-015）；簇优先于 p0/p1 连续（GM-031）；按最新合格新图定位、不让旧图拖错位（GM-033/034）；不提供手工拆/合簇工具（GM-070）、不加用户阈值（GM-085）；检索期间不即时移动已显示卡片，整轮真正完成才统一全流重排且不保锚点（GM-319）；完成与重排合并为唯一通知（GM-320）；部分成功先入流不宣称整轮完成；复用已完成配对、新图逐一配旧图且新图互配（GM-302）、后台续跑（GM-304）。**综合质量/覆盖算法（seq 681）**：须先明确允许来源（`02_` 规则原件／授权冻结原件中的具名函数）与输入输出／质量覆盖判定；允许源码中被点名的算法实现未取得，冻结原件仅命中 `order:quality` 查询选项（非算法），故该义务登记为缺口及去向（`EV/receipts.md`＋`evidence/open-deferred.md`），不以 `SIM/RUN:qualityGate` 符号或「无用户阈值」自测证明交付，不自行创造算法后称「沿用」（§7 681）。
- **一致性依据**：冻结原件 §8 明示**无相似簇**（只有 L9871/L9898/L9672—9677 的 parent/child 徽标，非相似度分组）——簇聚合为**新增构造**，口径回 GM_F06 规则原件；已进入大画师即启动（GM-300）复用 B04 `engine.js` 的 `pairs.similarity` 注入缝（B04 §10.4 已登记执行本体为 B05 自身行），不改引擎编排；组合根 `main.js` 列出 `createEngine`／`createGates` 既有工厂实例化、`pairs.similarity` 依赖注入与生产触发链（§2.4），逐项区分 B05 本批接线与 B06 未交付部分（cover 缺席段登记「未实现」＋去向 `@B06`），不以夹具驱动称生产链成立。

### 8.7 大图预览、高清缓存与导航

- **输入**：当前卡片顺序、预览开合、高清取图结果、有限容量上限、24h 有效期、本地原图路径、下载共享请求、动画类标记。**输出**：预览图（低清占位→高清替换）、冻结的导航序列、缓存命中/淘汰/预取、下载复用内容。**边界**：缓存有限容量自动淘汰（GM-038/195）、区别于长期封面缓存；预取下一张（GM-039）；优先本地已有完整原图（GM-162）；动画类排除、静态 WebP 正常（GM-067）；关闭预览不终止已启动获取（GM-205）；已取得/在途内容供正式下载复用、避免重复网络（GM-203/204）；打开时冻结导航序列（GM-225）；下载只下当前张（GM-125）；Pixiv 高清详情临时缓存 24h（B05-R1／seq 101），容量与有效期共同限制；跨源临时回退只用于预览、不改正式下载选源（B05-R2／seq 598）。
- **一致性依据**：冻结原件 L9243—9252 `imgSrc`/`imgLasySrc`（sample/fileUrl 与 previewUrl 占位）、L9350—9372 `preloadNextImg`（`new Image()` 预取）、L9380—9405 `showPrevPost`/`showNextPost`、L9435—9483 HD/zoom/rotate、L9535—9555 wheel/keyup、L9219—9567 `PostDetail`、L9645—9656 下载悬停菜单（sample/jpeg/original → D019-1 改为 2/3/4）、L9475—9478／L9606—9610 rotate。**冻结原件只有浏览器 `new Image()` 预取，无持久／有限容量缓存**（§5 明示）——GM-038 的「有限容量自动淘汰」是**新增构造**，`PV/CACHE` 为唯一实现；缓存不落 DB 表（§4）。

### 8.8 DPY 历史标记点

- **输入**：右键确认、勾选画师集、各画师同平台账号集（B03 `account`）、补扫/漏抓作品、未完成计算快照。**输出**：每画师/平台边界值、各画师独立成败、单一协调后的新决定。**边界**：只由右键明确设置、绝不凭滚动自动改（GM-040）；更新前确认、不构造撤销（GM-046）；多画师独立、成功保留失败可重试不全体回滚（GM-045）；重启恢复未完成计算（GM-122）；前计算未结束允许新请求但防旧覆盖新（GM-123）；同平台多账号共用一套、全账号成功才算完成（GM-184/185）；人工更新后不即时强制过滤（GM-121）；边界值供补扫突破判定消费但不控制置顶（GM-323）。
- **一致性依据**：冻结原件无 DPY 符号（§5）；右键 `contextmenu`→`v-menu` 的**单一菜单构件**沿用 L9752—9763／L9912—9922（DPY 标记作为其中一项加入，**不建第二套右键菜单**）；口径回 GM_F10 规则原件。

### 8.9 标签中文辅助翻译

- **输入**：`work_meta.tags_json`（单源标签）、`tag-cn.json` 映射、异步取图状态、选择文本事件。**输出**：`标签原文 [ 中文译文 ]` 只读渲染。**边界**：保留原文、不覆盖、不改写元数据；翻译失败/映射缺失时只显示原文、不跳变；选择文本时不触发重渲染跳变；只译标签（其他文本字段确认实际存在且已显示才补，不预建）；不新增标题管理模块、不新增用户纠错词典（G-CAND-51）。
- **一致性依据**：冻结原件 L288—302 `translateTags`（`all_tags_cn.min.json`→`window.__tagsCN`）、L303—321 `translateDanbooruTags`（`sessionStorage` 缓存）、L9205—9216 `tagText: ${tag} [ ${tagCN} ]`、L66 `.img_detail_tag.tag_type_*` 配色。映射数据文件沿用 B04 §11 P5 先例（仓内数据、登记数据源、不引入 npm 依赖、`.json` 不进 20 KB 钩子）。

## 9. 施工顺序与里程碑

| 里程碑 | 范围（seq） | 条数 | 产物 | 出口 gate | 预估证据文件 |
|---|---|---:|---|---|---|
| M1 读模型与排序筛选（服务端） | 4、640—674、1034、1069、1073 | 39 | `waterfall/` 9 文件、016 迁移、`/api/waterfall*` 端点、`ui-prefs` 白名单增量、排序/筛选/分页/冻结纯函数、posted_at 采集增量 | 排序链（GATES→REPO→VIEW）unit+integration 绿；两谓词/40 张/越界归末页/冻结刷新/位置锚点用例绿；四校验器 PASS；size count=0 | `artifacts/B05/evidence/m1-node.txt` |
| M2 瀑布流本体（卡片/布局/外链/黑名单/翻译/负向） | 2、5、6、14、15、17—22、24、25、32、36、38、41—43、47、48、51、57、75、1040 | 25 | `WaterfallPage/Masonry/Card/CardActions/CardContextMenu/ViewFilterControl/BlacklistModal`、`waterfall-model.js`、`layout-model.js`、`external-links.js`、`tag-cn.json`（`tag-cn.js` 与 `/api/waterfall/tag-cn` 端点随 M4，见下条）、`App.vue` home 槽替换、`SourceButtons` 增量、REQ-D019-1 旋转按钮（卡片）、负向枚举族 | 卡片比例/8px 节奏/hover/右键/外链/黑名单/翻译词典数据文件与来源登记＋旧行为复现可跑；甲族 0 命中；B05-R5 断言；标签展示位缺席反证；单文件 count=0。**（变更 r2/r3：译文四态 e2e、B05-R3 展示面实体与翻译端点随 M4 交付，本条件不列入 M2 出口。）** | `evidence/m2-node.txt`、`m2-e2e.txt`、`evidence/old-translation-repro.md`（41 旧翻译运行复现：真实标签输入／映射可用性／触发／缓存／异常提示证据） |
| M3 顶栏、页码、主题与引用 | 85、106—118、128、130、456—464、521、991—1003、1012、1014 | 41 | `TopBar/TopBarActions/PageInput`、`topbar-model.js`、`page-input-model.js`、`hotkeys.js`、`theme-state.js`、`AppBar.vue` 增量、`tokens.json` waterfall 组、`theme.js` 增量、15 行引用行随被引行 | 七入口全序/窄屏单行/渐隐/吸附/重新显示/滚动显隐/聚焦保护/页码草稿态/主题记忆 e2e+unit 绿；23 行跟随行覆盖复算；单文件 count=0 | `evidence/m3-e2e.txt`、`m3-node.txt` |
| M4 大图预览与高清缓存 | 690—707 | 18 | `PreviewDialog/PreviewImage/PreviewToolbar`、`preview-model.js`、`preview/` 3 文件、**`tag-cn.js`＋`tests/unit/waterfall/tag-cn.test.js`＋`GET /api/waterfall/tag-cn` 端点（变更 r2/r3 由 M2 移入）**、出网白名单 +1、REQ-D019-4 下载时角度附着、B05-R1/R2 断言、**B05-R3 标签展示面（变更 r2 由 M2 移入）** | 预览开合/HD 替换/导航冻结/容量淘汰/预取/动画排除/本地优先/下载复用/24h e2e+integration 绿；**详情标签展示与原站链接、标签中文译文四态（真实标签/成功/失败/选文不跳变）e2e 绿**；单文件 count=0 | `evidence/m4-node.txt`、`m4-e2e.txt` |
| M5 相似簇与 DPY 标记点 | 675—689、751—761、1041、1068 | 28 | `similarity/` 4 文件、`dpy/` 4 文件、017/018 迁移、SSE `waterfall-changed`、整轮单一信号、右键 DPY 菜单项、跨批三列登记（B06/B08/B04） | 簇定位/配对复用/整轮重排不保锚点/单一信号/DPY 独立成败/重启恢复/并发协调 unit+integration 绿；单文件 count=0 | `evidence/m5-node.txt`、`m5-e2e.txt` |
| M6 收口与交接登记 | 124、125 | 2 | 交接范围登记、`sources/SOURCE_RECORD.json` 核对、B05-R1…R6 汇总复核、REQ-D019-1/4 跨批登记复核、欠账清单与 `@Bxx` 归属、`fill.json` 回填（内容层→一审） | §1.4 三条同时成立；六段两两不交复算；四校验器末行 PASS；全批 size count=0 | `evidence/m6-closeout.md` |

**覆盖自检（可复算，逐 seq 只在主落点里程碑计入一次）**：
M1 = 1(seq 4) + 35(640—674) + 1(1034) + 1(1069) + 1(1073) = 39；
M2 = 24(B05-01 本体段) + 1(1040) = 25；
M3 = 18(85/106—110/128/130/456—464/521) + 8(111—118) + 15(991—1003/1012/1014) = 41；
M4 = 18(690—707)；M5 = 15(675—689) + 11(751—761) + 1(1041) + 1(1068) = 28；M6 = 2(124/125)。
**39+25+41+18+28+2 = 153**，与 §7 行数、§1.1 八子项合计、rule-table 153 行相等；六段两两不交，次落点随该里程碑一并交付验证（如 24 的 `WF/REV` 随 M2 卡片动作面、1041 的通知渲染随 M5 三列登记、1014 的 S04 入口随 M3）。

每个里程碑出口分两层：**技术出口**（上表 gate：产物测试绿 ＋ 单文件 count=0）＋**记账出口**（技术出口过一审、二审 PASS 后立即按判定分支 D 逐段回填本 M 全部 seq——回填内容层变更回一审）→ 才进下一 M。M6 只做汇总复核（覆盖复算、seq 索引核、接收项与后发行勾行、四校验器），不补做前 M 回填；**M 出口不做 G 行终态复判**。

顺序理由：先读模型与数据（M1）再视图本体（M2）再顶栏壳与页码主题（M3）再预览（M4）最后后台域（M5）——M2/M3/M4 全部消费 M1 定型的 `buildView/seekPage` 与 40 张分页契约；M5 的整轮重排与 DPY 边界回写 M1 的视图/筛选面，故置于其后。REQ-D019-1 的 UI 随 M2、下载时角度附着随 M4、B06 执行链留跨批登记；SUP 无 `@B05` 行（SCHEDULE §6 中 B05 相关仅 REQ-D019-1/4）。

## 10. 验收与证据

### 10.1 测试分层与命名（沿 B03/B04 §10.1）

| 层 | 位置 | 覆盖 |
|---|---|---|
| 单元 | `tests/unit/waterfall/*.test.js` | 纯函数：排序比较、两谓词、页尺寸/边界/目标解析、草稿状态机、布局比例跨度/虚拟窗口、簇定位、导航冻结、外链构造、键位冲突、翻译四态（**随 M4 建，变更 r2**）、七入口常量；`node --test` + `node:assert/strict`，不 import `.vue` |
| 集成 | `tests/integration/waterfall/*.test.js` | 路由→真库（临时文件）；`gates.releaseSet`→`view` 生产调用链；posted_at 写入、偏好重启、冻结刷新、相似整轮、DPY 恢复/协调、HD 缓存 24h、跨源回退许可、资源管理器定位（spawn 注入）、B05-R1…R6 |
| E2E | `tests/e2e/waterfall/*.spec.js` | 8px 节奏/比例/圆角计算样式、hover/右键、顶栏全序/窄屏/渐隐/吸附/显隐、页码框键位与草稿、主题记忆、预览开合/缩放/导航、旋转按钮实时角度、黑名单导入导出、簇默认展开、甲族负向枚举；全部接 `tests/e2e/fixtures/proof.js`（console 守卫 + auto `shotAfterEach`）+ `waterfall-env.js` |

每条规则用例名固定含 seq（如 `test('667 全局旧到新PYD稳定ID', ...)`）；接收项用例名含 `B05-R*`；后发断言用例名含 `REQ-D019-1/4`；负向断言＝枚举 0 命中（控件/路由/写路径/字段），承载在对应 spec 的独立用例。`.vue` 文件如需结构断言，沿 `review-feedback.test.js` 先例以 `fs.readFileSync` 读文本核「单一表示」，不挂载组件。

### 10.2 证据落盘

```
artifacts/B05/evidence/
  m1..m6-<layer>.txt       各里程碑测试输出机器原文（含 pass/fail 与用例名）
  seq-index.csv            seq,主落点,证据种类,证据位置 —— 人工索引，不自动校验
  receipts.md              B05-R1…R6 复核记录 + 跨批三列登记（源seq｜目标seq｜最终验收证据所在批）
  handoff-check.md          124/125 交接范围核对（目录枚举 + SOURCE_RECORD）
  manual-*.md              肉眼判项（8px 节奏观感、明暗主题可读性、渐隐/吸附动效观感）
  open-deferred.md          §18 未决项的默认选择与影响登记（不判 PASS/RESOLVED）
```

### 10.3 后发断言与接收项落位

| 项 | 用例 | 里程碑 |
|---|---|---|
| REQ-D019-1 断言 7/8（旋转实时、菜单只有 2/3/4） | `tests/e2e/waterfall/rotate-download.spec.js`（含 `REQ-D019-1`） | M2（按钮/角度）＋ M4（下载时角度） |
| REQ-D019-4 断言 7 后半（下载时写 `.rot`） | 同上（含 `REQ-D019-4`），B06 执行链留三列登记 | M4 |
| REQ-D019-1 断言 9（子目录创建）／自动选档／落盘 | 跨批登记 `@B06`，本批不代验 | — |
| B05-R1（24h 缓存） | `tests/integration/waterfall/preview-cache.test.js`（含 `B05-R1`） | M4 |
| B05-R2（跨源回退许可消费） | `tests/integration/waterfall/hd-fetch.test.js`（含 `B05-R2`） | M4 |
| B05-R3（标签展示面） | `tests/e2e/waterfall/tag-display.spec.js`（含 `B05-R3`；变更 r2：M2 只留缺席反证，展示面与译文四态随本列归 M4） | M4 |
| B05-R4（UI 预实现 Locked 采用） | `tests/e2e/waterfall/topbar.spec.js` ＋ `artifacts/B05/ui-contract.md` | M3 |
| B05-R5（原视觉基线） | `tests/e2e/waterfall/waterfall.spec.js`（含 `B05-R5`） | M2 |
| B05-R6（名称/标签维 `priority.pick` 消费） | `tests/integration/waterfall/sort-key.test.js`（含 `B05-R6`） | M1 |

### 10.4 状态回填与「待依赖」预期（回填时按判定分支 D 逐段判）

- 回填三条件沿 `BATCH_PLAN.md` §6 里程碑回填三条；跨批可变文件（`main.js`／`App.vue`／`AppBar.vue`）只写 §2.4 唯一 grep 字面，不写裸行号；执行时机＝每 M 二审 PASS 后立即回填本 M 的 seq。
- **预期待依赖（(a)(b)(c) 三条件同时成立才可写；否则「未实现」＋跨批三列登记；每项列：本批生产链与验收用例 / @批次 / 目标 seq / 依赖文件·函数。尚未形成契约者不预列待依赖，登记「未实现」及去向）**：
  - seq 689／1041／1068 的**通知渲染**：本批生产链＝`SIM/RUN:singleSignal`（完成＋重排合并为唯一信号），验收用例 `T/I/similarity-round.test.js::'689 单一合并信号'`；(c)＝「统一右侧固定通知栏」呈现归 `@B08`，目标 seq 810／1045—1059，依赖文件/函数＝B08 F13 通知栏渲染本体（本批不建）→ `depends=["B08"]`。1068/1041 为汇总行，跟随 689 同判、不独立登记。
  - seq 704/705/706 的**正式下载执行**：本批生产链＝`PV/CACHE` 在既有预览链内的唯一缓存与在途共享（`shareForDownload`／`inFlightShare`／`detachOnClose`），验收用例 `T/I/preview-cache.test.js::'704 复用已取得内容'`／`'705 在途请求复用'`／`'706 关闭不终止'`；704/705 须明确「点击正式下载」的消费者＝`@B06` 下载执行链（当前未接线，不凭未来共享读面预认本批端到端生产链成立），(c)＝保存到 1an 执行链归 `@B06`，目标 seq 708—739，依赖文件/函数＝B06 下载执行本体 → `depends=["B06"]`；706 的「关闭预览不终止获取」段义务全在本批、可独立验收，不并入待依赖。
  - REQ-D019-1/4 的**自动选档/落盘/`.rot` 写入**：本批生产链＝`WW/CA`／`WW/PVTB` 旋转按钮＋`WW/PVM:rotationState`＋`PV/HD:attachRotationAtDownload`，验收用例 `tests/e2e/waterfall/rotate-download.spec.js`（断言 7/8）；(c)＝下载执行归 `@B06`，目标 seq 89，依赖文件/函数＝B06 自动选档/落盘/`.rot` 写入执行本体 → 跨批三列登记，方案阶段不预支。
  - seq 683 的**封面获取执行**：本批生产链＝`SIM/RUN:startOnEnter`（进入即启动检索编排），验收用例 `T/I/similarity-round.test.js::'683 进入即启动'`；(c)＝封面缓存存储本体归 `@B06`，目标 seq 740—750，依赖文件/函数＝B06 封面缓存存储 → 按义务段判：编排段本批可交付，封面存储段三列登记，不整行预支已实现。
  - seq 109 的 **S12 安全退出执行本体**：本批生产链＝`WW/TBA:requestSafeExit`（顶栏入口＋确认框＋取消/Esc/防重入），验收用例 `T/E/topbar.spec.js::'109 退出确认与取消'`；S12 本体归属据 `ledger/BATCH_PLAN.csv`（`1105,S12,S_CURRENT.json,B10,record:S_CURRENT.json`）＝`@B10`／目标 seq 1105，依赖文件/函数＝B10 安全退出执行本体 → 按三列登记、不整行预支；归属已定（`@B10`／seq1105）。
  - **不进待依赖**（义务全在本批、或 (b) 不成立只能登记）：seq 622 类比——本批 645/652/648/651 等义务段全在本批可交付，按 (a)(b)(c) 实判；seq 124/125 为登记型，不进待依赖；seq 755/756 的 B04 补扫消费为本批产出边界值（有链），不代改他批判定，按三列登记引用关系而非依赖点。
- 待依赖行不计入本批已实现；依赖批收口后由**本批（单一写入者）**改判并补最终证据，不由他批代改。方案阶段一律保持「未实现」不预支。

## 11. `[选择]`（原件未写的取舍，供否决或改选）

| # | 事项 | 取舍 | 理由 | 替代方案 | 影响文件 |
|---|---|---|---|---|---|
| P1 | 瀑布流数据装配与 B04 成果接口的关系 | 服务端 `WF/VIEW` 装配（消费 `gates.releaseSet`＋B02/B03 事实），**不消费** `/api/dashboard/results`（画师分组视图）；偏好复用既有 `/api/ui-prefs/:key`、SSE 复用单流、分页复用「先筛后分页」纪律口径 | B04 §14.1 已登记「B05 消费 released」；`/api/dashboard/results` 载荷是画师组、无作品字段，消费它会造第二套作品来源；单一权威 | 前端自行拼装已取集合（无法保证逻辑页总数与筛后分页正确性）；新建第二套偏好端点 | `WF/*`、`WW/*`、`B04/TR` |
| P2 | 布局算法与列数控制 | 取**单一 CSS Grid 比例跨度**（L64 `.mm-masonry`），一个 `ui_pref` 列数键；不重建原件 masonry/grid/justified/virtual/masonry2 四套 | GM-116「保留旧项目现有列数/布局控制方式，不新增另一套列数设置」；四套布局是原件历史选项，非本批授权 | 复刻四套布局选择器（扩锁面、自造分类）；绝对定位最短列（与可见窗口另成一套） | `WW/LAYOUT`、`WW/WM` |
| P3 | 上传日期 `posted_at` 事实的落地 | 016 给 `work_source` 加 `posted_at`，B02 `admission.js` 增量写入（内容层回一审），B05 读；与 `created_at` 明确区分 | GM-018 排序键是「原来源平台实际上传日期」，现有 schema 只有记录创建时间；冻结原件 L6284 证明原站帖带该日期 | 用 `work.created_at` 冒充（违 GM-018）；完全交 B02 新增（本批排序链改判待依赖，见 §18-2） | `MIG016`、`B02/ADM`、`WF/SK` |
| P4 | 严格/宽松状态枚举 | 保留单一控件、不预置枚举；实际枚举及谓词映射尚待允许来源证据，不猜测旧状态代码映射；`WF/FLT` 两个**独立**谓词；未落实义务登记缺口与去向，不以三态切换测试代替枚举核验，枚举核对列 §18-1 | GM-017 只锁「两者遵循不同规则」、G115 要求「按旧状态代码核验、不能猜测」；旧状态代码属禁读旧工程 → 只按规则原件可推出的最小语义（两独立谓词＋保留单一控件）落地，枚举本身不预置 | 猜测枚举/二态映射（违反「不能猜测映射」）；把两谓词合并为一个（违 GM-017） | `WF/FLT`、`WW/VFC`、`EV`（缺口与去向登记） |
| P5 | 标签中文映射数据来源 | 仓内数据文件 `tag-cn.json`，新来源登记 `sources/SOURCE_RECORD.json`，不引入 npm 运行时依赖；`.json` 不进 20 KB 钩子 | 沿 B04 §11 P5 已裁定先例；冻结原件 L288—302 用 `all_tags_cn.min.json` 数据文件 | npm 翻译库（运行时依赖、体积/许可另审）；硬编码少量映射（功能降级） | `WW/TAGCN`＋数据文件 |
| P6 | 黑名单配置入口形态 | B05 自托管 `BlacklistModal.vue`，由右下角严格/宽松控件内的配置项进入；**不占顶栏第 8 槽** | G479 锁死七入口全序、G115 禁造第二套控件；B10 设置面未建，挂 B10 会变待依赖；复用 `SourceManagerModal` 同类构件（冻结原件 L8809 在设置抽屉，但本工程设置面未交付） | 挂 B10 设置页（跨批待依赖）；顶栏新增第八按钮（违 G479） | `WW/BL`、`WW/VFC` |
| P7 | 高清预览缓存形态 | 进程内有限容量 LRU ＋ 24h 失效，**不落 DB 表**；本批在既有预览链内实现唯一缓存及在途共享责任，不为 B06 预置额外公开路由（随 B06 实际消费者接线时建立，§5.1／§10.4） | GM-038/195 只锁结果（有限容量自动淘汰）、不锁机制；关闭预览不终止＝进程内态即可满足；落表会造无 seq 支撑的表（第 4 项） | sqlite 缓存表（多一处事实表示、需无依据的清理器） | `PV/CACHE`、`PV/RT` |
| P8 | 日志入口与 G479 七项全序的兼容 | 「日志」按钮归入**左侧页面信息区**（非右侧七快捷区），保留 B04 seq 827 且不新增第八快捷项 | G117 锁「左页面信息＋右集中快捷」分区；G479 锁右侧总共七项；二者可同时满足而不动功能语义 | 删除日志按钮（破坏 B04 已交付 seq 827）；塞进右区（违 G479 七项） | `WW/TB`、`SH/APPBAR` |
| P9 | 冻结视图快照载体 | 会话内存（viewId＋version），不落表；位置锚点/偏好走既有 `ui_pref` | G122 冻结的是「本次浏览视图」，刷新/重启用新快照；落表会与 `crawl_round_stat.snapshot_json` 混淆且无 seq 支撑 | 持久化视图表（需定义失效/清理，原件未写） | `WF/SNP`、`WW/MODEL` |
| P10 | 顶栏滚动显隐阈值 | 只实现「下滚隐藏／上滑恢复／聚焦时保持可达／不影响状态」的**行为**，复用 `scroll-visibility.js` 指令；不把 scrollY>100/8px/180ms 当固定验收值 | G-CAND-113 原文明确这些是「静态实现证据/调优参考，不是本条单独固定的产品验收数值」；阈值未锁，标 `[选择]` 不写成断言 | 照抄三个数值当验收断言（越权固定未锁值） | `SH/SV`、`WW/TB` |
| P11 | 相似配对结果来源 | 先区分「逐作品发布门槛回执」（B04 `crawl_task_event(kind='pair')` 单作品布尔，经 `listLatestPairReceipts` 只读）与「逐对完成事实」（两端身份＋逐对结果＋逐对完成状态，供 GM-302 复用/恢复）；逐对事实在 `SIM/REPO` 既有职责（017 `similarity_cluster_member`）内扩展承载并登记接口/数据变化，017 单一写者，不把单作品布尔当逐对回执、也不保留两套逐对事实 | B04 现有回执只存单作品 `workId/source/sourcePid/coverOk/similarityOk`、按单 `source:sourcePid` 留最新，无另一端身份/逐对结果，承载不了逐对复用；复制会造同一事实两处表示（第 5 项） | 新建 `similarity_pair` 表另存一套逐对事实（重复表示、单一写者被破） | `SIM/REPO`、`SIM/PAIR` |
| P12 | 瀑布流卡片间距 | 取 **8px**：`tokens.waterfall.cardGapPx = 8`，值出自 L66 `.justified-container{gap:8px}`／`.posts-image-card{margin-bottom:8px}`，`WaterfallMasonry` 的 `--gap` 由该令牌注入；L64 `.mm-masonry{--gap:24}` 的 24px **不采纳、只作原件记录、不进入 `waterfall.*` 令牌** | seq 1065（`G-GOV-UI-ORIGINAL-WATERFALL-20261029`，Locked，用户 2026-10-29 明确纠错后发覆盖）明文「紧凑图片卡片与约8px间距」；按 `AGENTS.md` §2 权威顺序规则原件高于代码现状，8px 为唯一权威，故两值不并存 | 保留 L64 24px（与 seq 1065 冲突，不采纳） | `tokens.json` 的 `waterfall.*`、`WaterfallMasonry.vue` |

## 12. 改动影响面（小改动不牵全局，反证第 5 项）

| 改什么 | 只动 | 连带 |
|---|---|---|
| 排序口径／并列规则 | `WF/SK:compareWorks` 一处 | 其单测；659/666/667/674/642/643 的引用断言（互认不双计） |
| 页尺寸／目标页解析 | `WF/PG` 一处 | 其单测；`WW/PI` 只消费响应载荷，不持常量 |
| 某筛选谓词 | `WF/FLT` 一处 | 其单测；641 两谓词各自独立回归 |
| 严格/宽松枚举（若 §18-1 裁定） | `WW/VFC` + `WF/PREF` 的键释义 | 641/648/653 三用例，不动排序/分页 |
| 视图冻结／刷新 | `WF/SNP` 一处 | 其集成测试；114/115/650/672/700 的引用断言 |
| 簇定位基准 | `SIM/CLUS:clusterTime` 一处 | 其单测；676—679 回归 |
| DPY 并发协调 | `DPY/COMP:coordinate` 一处 | 其集成测试；759/760/761 回归 |
| HD 容量／24h | `PV/CACHE` 一处 | 其单测/集成；693/703/704—706 与 B05-R1 回归 |
| 七入口全序 | `WW/TBM:SEVEN_ENTRIES` 一个常量 | 108/110/130/456—458/462 的 e2e 断言（同一常量，不改多处） |
| 页码草稿状态机 | `WW/PIM` 一处 | 111/114/116—118 用例；`PageInput.vue` 只渲染状态 |
| 某卡片展示字段 | `WW/WC` 一处 | 其 e2e；颜色才动 `tokens.json` 的 `waterfall.*` |
| 旋转角度 | `WW/PVM:rotationState` 一处 | REQ-D019-1/4 两处按钮消费同一状态，不各存一份 |
| 视觉常量（8px/圆角/色） | `tokens.json` 的 `waterfall.*` 一组 | 组件零字面色值，改一处全跟随 |
| 新增一来源按钮视觉态 | `AP/SB` 一处 | 461/463/464 三用例，不动故障态专色 |
| 表结构 | 新迁移 + 对应域 `repository.js` | 无历史文件改动（016—018 只追加） |
| 新增一顶栏入口 | **不适用**（七项已锁，G479 禁第八项） | — |

## 13. 本批不建（负向清单，防越界扩张）

- **甲族缺席可证**（逐条对应 §7）：不新建收藏/星标、随机浏览、横竖图/比例筛选、时间区间筛选、格式/大小/分辨率/评分筛选、最近浏览历史、自动轮播、低资源模式开关、同 PID 独立连续浏览模式、EXIF 模块、单图复制来源 URL/本地路径、外部图片程序打开、预览像素复制、标签纯文本独立导出、多图 URL 清单导出、作品标签正向筛选、平台单筛、年份/月跳转、P/Y/D 作品 ID 检索、额外角标/专门字段、「新版本」标志、翻译纠错词典、独立语言切换（按钮/弹层/配置）、第二套列数设置、第二套严格/宽松控件、第八个顶栏快捷入口、拆簇/合簇工具、用户相似度阈值、DPY 撤销机制、缓存手动清理入口、预览新增按键、作品标题管理模块。
- 不建第二套：作品库/发布集合、偏好端点、SSE 流、顶栏、右键菜单、配对表、旋转角度存储、标签中文映射、列数控制、排序实现。
- 不建 B04/B06/B08/B10 本体：抓取引擎/调度/S04 四内页（B04）、正式原图下载/自动选档/落盘/封面缓存存储（B06）、F13 通知渲染（B08）、设置页（B10）、备份（B07）、反向搜图（B09）。
- 不建：手动新一轮、手动重试按钮、取消排队、暂停/终止任务、探活、端口切换、Cookie 刷新、跳过/排除控件、独立统计/诊断/技术日志页、独立左主导航与 3px 热区/252px 浮层。
- 不预置：无调用方的公开面、未接入来源的占位卡、演示 HTML 作验收基准、无 seq 支撑的字段/表/端点、为「以后可能」的回退/兼容层、后置迁移修缮基线。
- 不因旧证据锚点改产品结构；不复活旧工程/V5/旧补丁链；不改冻结原件逐字节。

## 14. 风险与待办

### 14.1 他批接缝（不代验、不代实现）

| 方向 | 内容 | 现状 |
|---|---|---|
| B02 → B05 | `posted_at` 写入（016＋admission 增量，§18-2 默认）；`priority.pick` 名称/标签维消费（B05-R6）；`failure.previewFallbackPermitted` 消费（B05-R2）；`http-get` 白名单 +1；24h 临时缓存口径（B05-R1） | B02 已收口；增量改动属内容层回一审 |
| B03 → B05 | `local_file`／`artist_selection`／`library_root` 只读；`SourceButtons.vue`（V08 三态）与 `PanelList.vue`（多选一致性）增量；`SourceManagerModal` 同类构件复用；`.rot` 配对规则（B03 seq 566(3)）读取 | B03 已收口；增量改动属内容层回一审 |
| B04 → B05 | `gates.releaseSet()` 已发布集合；`/api/ui-prefs/:key` 复用；`stream.js` 单 SSE 增事件；`crawl_task_event(kind='pair')` 回执复用；`engine.js` 的 `pairs.similarity` 注入缝由组合根 `main.js` 实例化既有工厂并注入（§2.4，不复制引擎/不建旁路），未成链的 cover 段责任随 `@B06` 登记「未实现」＋去向、不以夹具驱动称生产链成立；**B04 636—639 待依赖的依赖点＝seq 674**（B05 交付排序呈现后由 B04 改判，不由 B05 代改）；S04 入口只导航 | B04 M6 二审在途（HANDOFF 在途），本批开工前核其第一段收口；未收口项按「夹具驱动＋接缝现状」写证据，不写成端到端已通 |
| B05 → B06 | 封面缓存存储本体（740—750）、正式下载执行（708—739）、自动选档/落盘 `画师/<数字>/`（seq 89、REQ-D019-1）、`.rot` 下载时写入（REQ-D019-4）；HD 缓存共享读面（704—706）：本批在既有预览链内实现唯一缓存及在途共享，额外公开路由 `GET /api/waterfall/hd-cache/:workId` 随 B06 实际消费者接线时建立、本批仅登记依赖不预置公开面（§5.1／§10.4） | B06 未施工；跨批三列登记，本批不预支 |
| B05 → B08 | 相似整轮完成＋重排合并的单一信号（689/1041/1068）由 F13 右侧固定栏渲染 | B08 未施工；`depends=["B08"]` |
| B05 → B10 | 设置面（黑白名单/键位/主题若未来迁入）仅登记，不代建 | B10 未施工 |
| 迁移号 | 016—018 归 B05；**B06 取 ≥019**（`db.js` `version <= current` 静默跳过，禁止插号/回头补低号） | 预先登记，避免后续批次占用 |

### 14.2 20 KB 钩子风险（按功能预拆，单文件 ≤20 KB；逐文件预估见 §6.1）

| 原整块（若不拆） | 预估 | 拆法（拆后清单，均 <20 KB） |
|---|---|---|
| 单块 `WaterfallPage.vue`（壳＋布局＋卡片＋动作＋菜单＋筛选控件） | 约 34 KB | `WaterfallPage.vue`(9.2K) + `WaterfallMasonry.vue`(8.2K) + `WaterfallCard.vue`(9K) + `CardActions.vue`(6.1K) + `CardContextMenu.vue`(5.6K) + `ViewFilterControl.vue`(4.6K) |
| 单块 `TopBar.vue`（七入口＋滚动＋窄屏＋渐隐＋吸附＋页码） | 约 28 KB | `TopBar.vue`(7K) + `TopBarActions.vue`(8.1K) + `PageInput.vue`(7.2K) + `topbar-model.js`(4.6K) + `page-input-model.js`(5.1K) |
| 单块 `PreviewDialog.vue`（宿主＋图像＋工具条＋缓存/导航/旋转） | 约 30 KB | `PreviewDialog.vue`(9K) + `PreviewImage.vue`(8K) + `PreviewToolbar.vue`(7.1K) + `preview-model.js`(5.2K) |
| 单块 `waterfall-model.js`（筛选＋分页＋布局＋草稿＋顶栏＋预览逻辑） | 约 26 KB | `waterfall-model.js`(6K) + `layout-model.js`(3.6K) + `page-input-model.js`(5.1K) + `topbar-model.js`(4.6K) + `preview-model.js`(5.2K) |
| 单块 `server/waterfall/view.js`（排序＋筛选＋分页＋冻结＋装配） | 约 30 KB | `sort-key.js`(4.5K) + `filter.js`(5K) + `paging.js`(4.5K) + `snapshot.js`(5K) + `view.js`(5.5K) + `repository.js`(7K) |
| 单块 `server/similarity/runner.js`（执行＋配对复用＋重排＋通知＋续跑） | 约 23 KB | `runner.js`(9K) + `pairing.js`(4.5K) + `cluster.js`(6K) + `repository.js`(5.5K) |
| 单块 `server/dpy/marker.js`（边界＋计算＋恢复＋并发） | 约 22 KB | `marker.js`(8K) + `computation.js`(4.5K) + `repository.js`(5K) + `routes.js`(3.5K) |
| `tag-cn.json`（数据） | 数据体量以数据源实测为准 | **数据文件，非代码**；实核 `.git/hooks/pre-commit` 的 `case` 白名单仅含代码后缀、`*.json` 走 `*) continue` 兜底，不被 size-check（沿 B04 §18-1），无需裁定 |

**§14.2 补齐 · 六件服务端新文件逐件字节预算**（§3.1 只给行数、§14.2 上表「拆后清单」未覆盖的六件；均为代码后缀、在 20 KB 钩子 `case` 白名单内）：

| 新文件（`src/server/`） | 职责（单一） | 字节预算 | 预拆边界（预算 >20000 B 才按功能边界拆） |
|---|---|---:|---|
| `waterfall/prefs.js` | `ui_pref` 键读写（含 `waterfall_hotkeys` 按键值校验）、黑名单导入/导出纯函数 | 5200 | 不拆；若超，按「键读写／纯函数」拆 `prefs-blacklist.js` |
| `waterfall/routes.js` | `createWaterfallRoutes`：`/api/waterfall*` 端点表装配 | 7600 | 不拆；若超，按端点族拆 `routes-view.js`／`routes-prefs.js` |
| `waterfall/reveal.js` | `revealLocalFile`（`spawn` 数组参数、路径单一构造） | 3400 | 不拆 |
| `preview/cache.js` | 有限容量淘汰／预取／在途共享（唯一缓存） | 7100 | 不拆；若超，拆 `cache-evict.js` 纯函数 |
| `preview/hd.js` | 高清取图／替换／动画类排除／跨源回退／下载时角度附着 | 6800 | 不拆；若超，拆 `hd-source.js` |
| `preview/routes.js` | `GET /api/preview/hd/:workId`（raw）／`POST /api/preview/prefetch` | 4200 | 不拆 |

§3.1 其余服务端新文件（`sort-key.js`／`filter.js`／`paging.js`／`snapshot.js`／`view.js`／`repository.js`／`similarity/*` 4 件／`dpy/*` 4 件）已在 §14.2 上表「拆后清单」逐件给字节（`view.js` 行 `4.5K／5K／4.5K／5K／5.5K／7K`、`runner.js` 行 `9K／4.5K／6K／5.5K`、`marker.js` 行 `8K／4.5K／5K／3.5K`），不重复登记。

**§14.2 补齐 · 测试与 fixture 逐文件清单**（常规测试 36 件＝T/U 13＋T/I 10＋T/E 13；另 `T/E 后发` 1、fixture 3、既有增量 1，全表 41 行。均为代码后缀、受 20 KB 钩子约束；逐件预算均 <20000 B，单件超 20000 B 才按用例族/功能边界拆。含五件非 §7 命名件：后发 `rotate-download.spec.js`、变更 r4 `paging.spec.js`、变更 r4b `waterfall-model.test.js`、变更 r6 `snapshot-scope.test.js`／`restart-strict.spec.js`）：

| 层 | 文件 | 字节预算 | 预拆边界 |
|---|---|---:|---|
| T/U | `tests/unit/waterfall/cluster.test.js` | 9000 | 不拆；超按用例族拆 |
| T/U | `tests/unit/waterfall/external-links.test.js` | 9000 | 不拆；超按用例族拆 |
| T/U | `tests/unit/waterfall/filter.test.js` | 9000 | 不拆；超按用例族拆 |
| T/U | `tests/unit/waterfall/hotkeys.test.js` | 9000 | 不拆；超按用例族拆 |
| T/U | `tests/unit/waterfall/layout-model.test.js` | 9000 | 不拆；超按用例族拆 |
| T/U | `tests/unit/waterfall/page-input-model.test.js` | 9000 | 不拆；超按用例族拆 |
| T/U | `tests/unit/waterfall/paging.test.js` | 9000 | 不拆；超按用例族拆 |
| T/U | `tests/unit/waterfall/preview-model.test.js` | 9000 | 不拆；超按用例族拆 |
| T/U | `tests/unit/waterfall/single-representation.test.js` | 9000 | 不拆；超按用例族拆 |
| T/U | `tests/unit/waterfall/sort-key.test.js` | 9000 | 不拆；超按用例族拆 |
| T/U | `tests/unit/waterfall/tag-cn.test.js` | 9000 | **M4 建，变更 r2**；不拆；超按用例族拆 |
| T/U | `tests/unit/waterfall/topbar-model.test.js` | 9000 | 不拆；超按用例族拆 |
| T/U | `tests/unit/waterfall/waterfall-model.test.js`（变更 r4b：整改 r2 新建；三例＝646 卡片身份、REQ-D019-1 前景自适应含暗底分支、645/668 角标与展示位，暗底分支由 `rotate-download.spec.js:46` 转交本单测承载） | 实测 2518 | 不拆；若再超，按「视图模型」与「前景自适应」两支拆 |
| T/I | `tests/integration/waterfall/binding.test.js` | 11000 | 不拆；超按用例族拆 |
| T/I | `tests/integration/waterfall/dpy-markers.test.js` | 11000 | 不拆；超按用例族拆 |
| T/I | `tests/integration/waterfall/hd-fetch.test.js` | 11000 | 不拆；超按用例族拆 |
| T/I | `tests/integration/waterfall/prefs-restart.test.js` | 11000 | 不拆；超按用例族拆 |
| T/I | `tests/integration/waterfall/preview-cache.test.js` | 11000 | 不拆；超按用例族拆 |
| T/I | `tests/integration/waterfall/routes.test.js` | 11000 | 不拆；超按用例族拆 |
| T/I | `tests/integration/waterfall/snapshot-scope.test.js`（变更 r6：整改 r9 新建；两例＝118/119 两浏览文档各自冻结、122 同文档刷新后旧版本 seek 409 且不存在的文档不静默新建） | 实测 5937 | 不拆；两例同属「冻结视图的文档作用域」一个契约，拆开会把成立与反证分到两文件 |
| T/I | `tests/integration/waterfall/similarity-round.test.js` | 11000 | 不拆；超按用例族拆 |
| T/I | `tests/integration/waterfall/sort-key.test.js` | 11000 | 不拆；超按用例族拆 |
| T/I | `tests/integration/waterfall/view.test.js` | 11000 | 不拆；超按用例族拆 |
| T/E | `tests/e2e/waterfall/blacklist.spec.js` | 11000 | 不拆；超按用例族拆 |
| T/E | `tests/e2e/waterfall/cluster.spec.js` | 11000 | 不拆；超按用例族拆 |
| T/E | `tests/e2e/waterfall/contextmenu.spec.js` | 11000 | 不拆；超按用例族拆 |
| T/E | `tests/e2e/waterfall/page-input.spec.js` | 11000 | 不拆；超按用例族拆 |
| T/E | `tests/e2e/waterfall/panel-list.spec.js` | 11000 | 不拆；超按用例族拆 |
| T/E | `tests/e2e/waterfall/preview.spec.js` | 11000 | 不拆；超按用例族拆 |
| T/E | `tests/e2e/waterfall/restart-strict.spec.js`（变更 r6：整改 r9 新建；648/653 真实重启恢复筛选模式，自带「旧进程收尾→复制库→新进程→新浏览器」完整生命周期） | 实测 4923 | 不拆；单例自带独立进程与浏览器生命周期，无法与共享夹具用例共文件 |
| T/E | `tests/e2e/waterfall/source-buttons.spec.js` | 11000 | 不拆；超按用例族拆 |
| T/E | `tests/e2e/waterfall/tag-display.spec.js` | 11000 | 不拆；超按用例族拆 |
| T/E | `tests/e2e/waterfall/theme.spec.js` | 11000 | 不拆；超按用例族拆 |
| T/E | `tests/e2e/waterfall/topbar.spec.js` | 11000 | 不拆；超按用例族拆 |
| T/E | `tests/e2e/waterfall/waterfall.spec.js` | 11000 | 不拆；超按用例族拆（变更 r4：已拆出 `paging.spec.js`，见下行） |
| T/E | `tests/e2e/waterfall/paging.spec.js`（变更 r4：由 `waterfall.spec.js` 按用例族「分页追加／跳页失败／长图窗口／多页定位」拆出，118/119＋121＋664＋24 四例；用例名与断言逐字未改） | 实测 6790 | 不拆；若再超，按「分页追加」与「窗口/定位」两组拆 |
| T/E 后发 | `tests/e2e/waterfall/rotate-download.spec.js`（REQ-D019-1/4） | 11000 | 不拆；若超，按断言 7/8 拆 |
| fixture | `tests/e2e/fixtures/waterfall-env.js`（真实 in-process server＋临时真库＋经端点播种） | 6400 | 不拆；若超，拆 `waterfall-env-db.js` |
| fixture（T/I） | `tests/integration/waterfall/_waterfall-fixture.js`（临时真库 migrate 全量＋既有域工厂真装配与组合根同型＋`seed` 播种器；消费方＝`view`／`sort-key`／`routes`／`prefs-restart` 四件 T/I） | 实测 4631 | 不拆；若超，按「装配／播种」拆 `_waterfall-fixture-seed.js` |
| fixture 既有 | `tests/e2e/fixtures/proof.js`（console 守卫＋auto `shotAfterEach`） | 既有 | 接线不改 |
| 既有增量 | `tests/unit/platform/egress-whitelist.test.js`（B02，出网白名单 +1） | 既有 | 只增一行登记 |

**迁移表**：016—018 三份 `.sql` 为迁移脚本，`*.sql` 不在 `.git/hooks/pre-commit` 的 `case` 代码后缀白名单（同 §14.2 `tag-cn.json` 实核口径、`*) continue` 兜底），行数预估见 §3.1，不进代码面 size count、无需字节预算。

全部预估在**方案阶段**给出（含本补齐的两张逐文件清单），施工按拆后清单落地；每 M 技术出口跑 `Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000` 必须 count=0；超限只按功能边界再拆，禁压缩/生成绕过/`--no-verify`/上调阈值。

### 14.3 验收观感风险

- B04 M6 若尚未第一段收口，B04 636—639 与本批 674 的交点证据须写明「夹具驱动＋接缝现状」，不得写成端到端已通。
- 计时/动效类断言（150ms Ease-out、渐隐、吸附）用注入 clock 的 unit 或计算样式承载；e2e 只验存在性与终态，不拿真实墙钟赌毫秒；8px 节奏/圆角/主题可读性用 `getComputedStyle` 断言 + `manual-*.md` 肉眼项分账。
- 「末尾页数未知」「末页暂不可确认」等未知态必须如实标 `pageCountConfirmed=false`，不得以已加载末页/批次号冒充；e2e 须覆盖「第 2 页输入 9999、等待期页码与画面不动、确证 126 页后一次性跳」的原子提交反例。
- 严格/宽松枚举未由规则原件完全锁定（§18-1），不预置枚举、不猜测映射，未落实义务登记缺口与去向；验收只断言「两谓词互不等价 + 重启恢复」，不以三态切换测试代替枚举核验。
- 冻结 `posted_at` 采集增量若改选「待依赖 @B02」（§18-2），排序链的乙段证据须相应改判，方案不预支已实现。

## 15. 派单与审核

1. 本方案先过目：用户直接裁定，或走一审（只读、对 `02_` 原件 + `artifacts/B05/rule-table.md` 各行原文）→ 二审（单一 `gpt-6.1-sol / ultra` 只读）。同一任务一套审核会话逐轮 `--resume`；全量/增量审核按 `AGENTS.md` §5（2026-11-15 试行）：首次一审、首次二审全量；FAIL 后各轮增量；增量二审 PASS 后仍须再跑一次**全量二审**，全量二审 PASS 才算收口。
2. 通过后按 §9 里程碑派执行 Agent（**编码一律派执行 Agent，主控不写产品代码**；席位按 `codeg.db` 实读顺序消耗、用到无法响应进冷却才换下一席并整体转交剩余范围）；派单一律带五项原文开头；方案不作通过条件，判定以 02 原文与各行 plan 收窄；一审/二审共用清单（§3.5 口径）逐字相同。
3. 每里程碑完成后主控核产物字节、跑测试、对 §7 逐条核对落点 → 一审 → 二审；**二审 PASS 后立即回填本 M 的 seq**（判定分支 D 在此刻执行，§10.4；同一 CSV 工作副本单一写者、快照先行），再进下一里程碑；候选字节变化按改动层判定是否回一审（记录层/内容层，`fill.json` 判定字段任何改动都是内容层）。
4. 全批收口：M6 汇总复核（全表覆盖复算、seq 索引核、B05-R1…R6 与 REQ-D019-1/4 勾行、四支校验器末行 PASS、全批 size count=0、`node --test` 0 fail）→ 收口审核；各 M 的 seq 已逐里程碑回填，M6 不集中补做；**不做 G 行终态复判**。

## 16. 账目问题清单（只登记，不改账）

对 `artifacts/B05/rule-table.md`（153 行，原文列逐字、判定列全「（待填）」）、`SCHEDULE.md` §B05、`BATCH_PLAN.md` §2 B05 构成做了覆盖与一致性核对：

1. **覆盖一致，无错行/缺行/重复**：153 行 seq 与 §1.1 八子项、SCHEDULE §3 B05 八项、`BATCH_PLAN.md` §2 B05 构成逐项相等；接收项 R1—R6 六行、后发 `@B05` 两行（REQ-D019-1/4）在 §1.2/§1.3 逐行给落点与断言。
2. **登记一处（不阻断、不停工）**：seq 108（G-CAND-115）原文含「其实际状态枚举须根据旧状态代码及 GM-017/043/071、GM-047/081 核验，不能猜测映射」。本工程 §3／§0 明令**不读取旧工程、旧补丁链**，该「旧状态代码」核验手段在本工程不可用；本方案按规则原件可推出的最小语义（两独立谓词＋保留单一控件、不预置枚举）落地，实际枚举及谓词映射尚待允许来源证据，未落实义务登记缺口与去向，不以三态切换测试代替枚举核验，并明确**不猜测映射**（§11 P4／§18-1）。此为该行验收口径的账目疑点，随第二段统一执行时由主控/用户裁定，方案阶段只登记、不改账。
3. **登记二处（判定分支 D 适用提醒，非缺陷）**：seq 106—118（G-CAND-113…125）原文末尾普遍含「本轮仅更新需求与档案，不修改/运行应用实现代码」「整个 Grill 仍严格只读，等待用户明确结束 Grill 且另行授权开发」「Grill 阶段静态记录，不修改实现源码」等写作当时的实施状态注记。按 `BATCH_PLAN.md` §6 判定分支 D：此类注记**既不豁免**（不得据此把未接线行为判「已实现」）**也不构成要求永不实施**（不得据此把已接线行为判「未实现」）。本方案 §7 对这 13 行一律按义务段甲/乙判并给生产链或 0 命中枚举，不引用注记作依据。
4. **登记三处（引用行性质）**：B05-05 的 15 行均为 UI_CHOICES `decision_ref` 引用记录，与 `BATCH_PLAN.md` §3「32 条带 decision_ref 走第 2 级跟随被决议 G」一致；§7 逐行注明跟随的被引 seq，不独立实现、不双计。seq 1012 原文括注「首次默认未锁定」由 seq 521（G-CAND-542）后发补齐，二者非矛盾，§7 已注明不在 1012 另判。
5. **登记四处（义务对象不同）**：seq 124/125 是「从新核心交接剔除 V5 专属实现」的**范围/交接登记**，义务对象是交接物目录与 `SOURCE_RECORD.json`，不是 `src/` 产品代码；其证据形态（目录枚举/清单核对）与其余 151 行不同。§7 标「登记」，§10.2 单列 `handoff-check.md`，不由本方案顺手改账、不判「未实现/不涉及」。
6. **结论**：无需回退账目审核，方案继续；以上五处均为「只登记、不改账」，符合本单 §0 边界。

## 17. 五项逐条表态（结论 + 本方案的依据）

1. **功能完整：满足** — §7 表 **153/153** 每条一处主落点、不丢 seq（行序＝rule-table 序号自检；引用/汇总行逐行注明跟随，不抽样、不合并解释）；§1.1 八子项、§9 六里程碑两两不交且 39+25+41+18+28+2=153 可复算；每条「已实现」预判都能落到 `文件:符号` 或用例名（§7 验法列逐行给测试名/命令）；接收项 R1—R6 逐行给执行口径（§1.2）、后发 REQ-D019-1/4 逐行给落点与断言（§1.3/§10.3）；排序链（GATES→REPO→VIEW）、分页契约、HD 共享面闭环可验；待依赖预期逐条给具体依赖点 seq 与 (c) 条款（§10.4），方案阶段不预支；收口按最高要求 1 第一段三项、终态随第二段，方案不作收口依据。
2. **模块化：满足** — 四新域各自拥有表与唯一写者（§3.1/§4），016—018 显式分配、号序＝落地序；领域逻辑（排序比较/两谓词/页尺寸/草稿状态机/布局跨度/簇定位/缓存淘汰/DPY 协调）全部抽成可脱离 UI 的纯 `.js`（§8/§10.1），`.vue` 只渲染与接线；依赖单向 `web → /api → routes → 服务/纯函数 → repository → db`，跨域调用逐行登记（§3.3）；单文件上限 20 KB 由 §6.1/§14.2 **方案阶段逐文件预估＋按功能预拆**兜住（拆后清单全部 <20 KB），不施工后补救。
3. **禁止补丁套补丁：满足** — 每一业务规则单一权威实现点在 §3.2 逐一点名（排序 `WF/SK`、页尺寸 `WF/PG`、冻结 `WF/SNP`、黑名单/两谓词 `WF/FLT`、簇 `SIM/CLUS`、配对 `SIM/PAIR`、DPY `DPY/MK`、HD `PV/CACHE`、旋转角度 `WW/PVM:rotationState`、七入口 `WW/TBM:SEVEN_ENTRIES`、列数 `WW/LAYOUT`、翻译 `WW/TAGCN`、显隐 `scroll-visibility.js`、常量 `tokens.json`）；B02/B03/B04 权威（准入/优先级/回退许可/池/发布集合/偏好端点/SSE/配对回执）只引用、只增量接线，不复制不覆写；引用/汇总行跟随不重写（§7 尾注）；不用兼容层、不用后置迁移修缮基线（016—018 只追加）。
4. **禁止给不存在的东西加判定、校验：满足** — §5.1 端点表带「没有端点」清单、§13 负向清单逐条对应甲族 seq 的 0 命中枚举；无调用方的公开面不建（无第二套偏好端点/无配对表/无视图快照表/无 HD 缓存表/无第八顶栏项/无未接入来源占位卡）；不对上层已保证的不变量重复校验（尺寸准入用 B02、发布门槛用 B04 `releaseSet`、下载状态用 B03 `local_file`）；未知如实标未知（`pageCountConfirmed=false`、末页不可确认、翻译失败显原文、缺证不伪造），不以 0 代未知（§14.3）；不写不可达分支、不为「以后可能」加回退；`tag-cn.json` 不被 20 KB 钩子拦截为实核事实（§14.2），全文无为其预留的裁定分支。
5. **必须留下良好的修改空间：满足** — §12 影响面表逐项「只动 + 连带」（改排序只 `WF/SK`、改页尺寸只 `WF/PG`、改全序只 `SEVEN_ENTRIES` 一个常量、改角度只 `rotationState`、改视觉只 `waterfall.*` 一组）；同一事实单一表示（§3.2-4：`posted_at` vs `created_at`、分组决定 vs 配对回执、下载状态不复制、页尺寸前端不持有、旋转两处按钮共一状态、常量不扩散）；跨批可变文件只留唯一 grep 字面锚（§2.4）；迁移只追加不改旧；每 M 两审后立即回填、账目不积压（§9/§15）；20 KB 风险文件预拆（§14.2）；预拆按功能边界而非纯搬运命名空间（§6.1 每文件有独立职责）。

## 18. 本方案的已知未决（需主控/用户裁定；逐项给问题、影响、默认选择）

> 全部为口径/记录层或跨批归属问题，按「只向用户要功能裁定、其余自决」处置；**均不阻断开工**，默认选择已写入方案，攒批待用户打断时一次确认。

1. **严格/宽松状态枚举与「旧状态代码」核验**：seq 108 原文要求按旧状态代码核验、不能猜测映射，而旧工程属禁读范围。**影响**：若必须精确复刻旧枚举，641/648/653 的断言口径需改。**默认**：按规则原件可推出的最小语义（两独立谓词＋保留单一控件、不预置枚举）落地，实际枚举及谓词映射尚待允许来源证据，未落实义务登记缺口与去向，不以三态切换测试代替枚举核验（§11 P4／§16-2）；枚举核对随第二段统一执行时裁定。
2. **上传日期 `posted_at` 的写入方**：B02 适配器为已收口交付物，B05 是否可对其做增量接线。**影响**：若裁定 B02 交付物冻结，642/643/666/667 排序链的乙段改判「待依赖 @B02」，本批只交比较器与读面。**默认**：B05 对 `admission.js` 做增量（内容层回一审），016 加列，排序链本批闭环（§11 P3／§2.4）。
3. **日志入口与 G479 七项全序的兼容形态**。**影响**：顶栏左侧页面信息区宽度分配。**默认**：日志按钮归左区、不占右区七快捷位（§11 P8），保留 B04 seq 827。
4. **REQ-D019-1/4 的 B06 部分**（下载悬停菜单 2/3/4 自动选档、落盘 `画师/<数字>/`、`.rot` 下载时写入）。**影响**：该两后发行的终态随 B06 收口。**默认**：B05 只交 UI 按钮、角度状态、下载时角度附着读面，跨批三列登记 `@B06`，不代实现（§1.3/§10.4）。
5. **相似整轮完成通知的渲染归属**（689/1041/1068 的「统一右侧固定通知栏」）。**影响**：通知呈现终态随 B08。**默认**：B05 产出单一合并信号，`depends=["B08"]`（§10.4）。
6. **S12 安全退出执行本体归属**（seq 109/994）。**影响**：若 S12 本体属未交付批，109 的退出执行段只能三列登记，不整行预支。**默认**：S12 归属据 `ledger/BATCH_PLAN.csv`（`1105,S12,S_CURRENT.json,B10,record:S_CURRENT.json`）＝`@B10`／目标 seq 1105；B05 交顶栏入口＋确认框＋取消/Esc/防重入，执行本体按 `@B10` 三列登记（§10.4）；归属已据现账确定、不再待核，此项仅作登记。
7. **封面占位/封面缓存与瀑布流卡片接缝**（B06 740—750）。**影响**：`w/h` 缺失时的占位观感。**默认**：B05 卡片消费既有 `work_version`/`local_file`，占位由 B06 提供，683 的封面存储段三列登记，不预支（§10.4）。
8. **B04 M6 第一段收口状态**（HANDOFF 在途：二审会话续跑）。**影响**：B04 636—639 待依赖依赖点 674 的承接证据须写「夹具驱动＋接缝现状」。**默认**：本批开工前核 B04 收口；未收口不阻断本批 M1（674 排序呈现是本批自有链），证据如实标注（§14.1/§14.3）。
9. **迁移号占用**：016—018 归 B05，B06 须取 ≥019（§4）。**影响**：若后续批次并行占用 016 会触发 `db.js` 静默跳过。**默认**：预先登记、按批次顺序施工、不插号不回头补低号；`tag-cn.json` 数据文件不受 20 KB 钩子拦截为实核（§14.2），非未决、无需裁定。
