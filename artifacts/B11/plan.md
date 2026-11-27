# B11 施工方案（薄规格）· 首稿（排除项与已撤销入口）

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝一审核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块一句话说得清「它负责什么」；描述里需要「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝方案 §4 每文件一句职责列＋一审对照实际内容，不由用户判（用户 2026-11-16 明示不参与质量抽查）。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许方案 §3 **登记在案的持有者**（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝方案状态持有者登记表＋一审核读写方。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

义务表＝`D:/tmp/b11-obligations.md`（机检生成，`SEQ_TOTAL=16 SEGMENTS_TOTAL=52`，原文逐字禁改写）；规则对照表＝`artifacts/B11/rule-table.md`（导出器生成）；批次定义＝`ledger/BATCH_PLAN.md` §2（B11＝排除项与已撤销入口，16 条：M10 10＋DOMAIN 2＋S 3＋GENERAL 1）。

**施工前置与依赖口径**：B03 已收口；B05 M1—M4 已收口、M5 在途；B06 方案在审；B07 方案草稿未终局、B08 尚未开工，但两者批次序先于 B11。本批的缺席段不消费任何后批产物；保留段按「承接引用」处理——后批未收口时该段判 `待依赖`，不以本批测试冒充已实现，也不重复实现同一规则。

## §1 范围与 seq 归属表

义务类型按 `ledger/BATCH_PLAN.md` §6.1 判定分支 D：甲＝否定型／保留型（缺席可证或引用既有承载），乙＝正向行为（须生产调用链）。本批 16 行全部以甲为主；唯一乙段为 seq 1074 的「外部删除后主动重下成功更新已下载状态」，由 @B06 seq 738 承接，本批只引用不重写。

| seq | 规则ID | 义务类型 | 归属／落点 | 依赖点／保留面引用 |
|---:|---|---|---|---|
| 7 | G-CAND-07 | 甲 | 服务端无「加入源站收藏夹、收藏/点赞/投票写入」端点、导出面与调用路径；出网通道无写方法参数 | 本地单图下载 @B06；画师/作品管理 @B03；原图路径保护 @B03；已锁定作品外链 @B05 |
| 8 | G-CAND-08 | 甲 | 无来源站热门榜、日期热门、作品池列表/详情/池内浏览的路由与入口；顶栏、S04 页签、画师侧栏均不新增 | 画师瀑布流与卡片/详情 @B05；作品原站外链 @B05；画师来源主页直达链接按 B03/B12 既有登记缺口处理（本批不发明 URL、不新建入口） |
| 16 | G-CAND-21 | 甲 | 无图库数量/规模统计端点、独立汇总页与入口；S04 KPI 只承载本轮抓取口径 | 抓取任务进度/状态/必要运行计数/错误诊断 @B04（`counters.js`、`task-routes.js`、`results-routes.js`） |
| 28 | G-CAND-33 | 甲 | 无「全部任务完成→Windows 休眠」的 OS 调用、配置项与完成钩子 | S12 安全退出 @B05 M3；Q316-A 失败持续重试 @B06 |
| 33 | G-CAND-38 | 甲 | 无正式版本检查、更新提醒、自动升级的端点、定时器与 UI | 手动查看发布记录属应用外行为（不建入口）；现有启动与运行健康管理 @B04 |
| 40 | G-CAND-45 | 甲 | 下载域无 `SetThreadExecutionState`/`powercfg` 等阻止闲置睡眠的调用与设置项 | Q280 意外中断恢复 @B04；Q316 下载自动重试 @B06；任务完成不自动睡眠同 seq 28 |
| 44 | G-CAND-49 | 甲 | 服务只绑定 `127.0.0.1`，无局域网监听开关、无手机只读页面/端点 | 本机管理 @B03；备份/迁移 @B07 |
| 78 | G-CAND-84 | 甲 | 无系统托盘驻留、托盘恢复窗口、开机自启入口；无「无托盘⇒关标签即停后端」的生命周期绑定 | 退出 @B05 M3；Q280 恢复与后台常驻 @B04；GM-214 不随开机启动为全局缺席项 |
| 81 | G-CAND-87 | 甲 | 无 CC/版权许可/再分发/商用条件/署名要求/来源证明的作品级字段、视图、索引 | 来源平台/画师归属/作品身份 @B02/B03；原图旁侧元数据文件缺席 @B06 seq 54 |
| 82 | G-CAND-88 | 甲 | 无版本检查、自动检测、官方发布提醒、自动升级的端点与 UI | GM-176 迁移前安全快照与整体回滚 @B07 seq 774（B11 施工前须已收口；否则该段待依赖） |
| 1039 | G12 | 甲 | 作品数据面、API 载荷与界面均无标题字段或标题页面 | 标签与真实元数据同步 @B02 |
| 1074 | RUN-08 | 甲＋乙（乙段引用） | 无跨画师共享专项、无 AI 图片特殊分类、无软件内删除原图；外部删除原图后主动重下成功更新已下载状态引用 @B06 seq 738 | @B06（施工前须已收口；未收口则乙段待依赖，不在本批复制下载链） |
| 1080 | RUN-14 | 甲 | 无作品标题字段、无标题同步功能 | 标签及现有真实元数据更新 @B02 |
| 1093 | S05 | 甲 | 无独立完整图片版本对照工具、用户入口、叠图/并排/闪烁/对比透明度/位移/缩放对齐控件、独立对比页 | 图片查看与真实配对证据、审核操作路径 @B05 M5＋@B03；普通预览缩放/旋转/导航保留 |
| 1106 | S12-A | 甲 | 无「重启当前瀑布流」按钮与独立操作入口；`POST /api/waterfall/refresh` 是只读数据刷新，不是重启，不得混判 | 退出 Grill-me @B05 M3；异常自动恢复/失败重试 @B04/B06；用户主动退出后不自动拉起 @B05 M3 |
| 1107 | S13 | 甲 | 无单画师「检查此画师的补充源」按钮、无人工排队入口、无 `supplement-crawl` 路由 | 后台自动补充/核查/失败重试 @B04；手动历史全量重扫 @B04；S10-1 独立来源进度页取消 @B04；S10-2 F13 右侧边栏 @B08 |

## §2 接口契约

本批不新增生产接口。契约分两半：**缺席声明**（被撤销入口/排除项不得出现）与**保留面声明**（不得以缺席证明反删既有功能）。两者都以结构事实表达，不以中文文案词面作判定（守 2026-11-03「机器校验不解析散文」裁定）。

### 2.1 路由面

- 唯一装配点＝`src/server/http/routes.js#createRoutes(services, hooks)`；本批不新增路由工厂、不在组合根加旁路路由。
- 禁止出现的路径族（大小写不敏感；按 `/` 分隔的整段或段内 `-`/`_` 分隔词匹配，不做裸子串匹配，避免 `plan`/`photo` 一类误命中）：`favorite|bookmark|like|vote|popular|pool|compare|diff|version-compare|restart|supplement|stats|statistics|library-total|update|upgrade|tray|power|sleep|lan|mobile`。
- 三个**必须保留**且不得混判的近邻路由：
  - `POST /api/waterfall/refresh`：只读已有数据重建冻结快照（GM-048/G122），不是「重启当前瀑布流」。
  - `POST /api/crawl/rescan`：手动历史全量重扫（S09 已 Locked 的保留项），不是「检查补充源」。
  - `POST /api/library/redownload`：缺失状态的单图重下触发（执行链归 @B06），不是批量/自动删除或修复。
- 路由断言不比对「路由总数」——后续批次合法增删路由时不得误报；只断言禁止族 0 命中且保留路由仍在。

### 2.2 数据面

- 作品身份最小容器＝`work`；来源侧身份＝`work_source`（`source`、`source_pid`、`status`、`origin_url`、`posted_at`）；页/版本＝`work_version`（`resolution`、`content_key`、`source_work_id`、`page_key`、`page_basis`）；元数据＝`work_meta`（`tags_json`、`meta_source`、`updated_at`）。
- 上列四表不得出现 `title|license|licence|copyright|creative_commons|cc_|rights|redistribut|commercial|attribution_required|provenance` 族列；`work_meta` 不得扩为标题/权利容器。
- 本地文件侧不得出现原图旁侧的 `.json/.txt/.yaml` 元数据文件；既有 `.rot` 边车是旋转角度产物，不属权利元数据。
- 保留列（不得因本批缺席声明删除）：`work.id`、`work_source.source`、`work_source.origin_url`、`work_meta.tags_json`、`work_attribution.main_artist_id`。

### 2.3 出网、宿主与 OS 面

- 唯一出网函数＝`src/server/platform/http-get.js#httpGet(url, { timeoutMs, headers, egress, binary })`；**没有 method 参数**，结构上只能发 GET。适配器除只读 `origin` 常量外只导出 `fetch*` 读方法，不导出 `addFavorite|like|vote|bookmark|write*`。
- 无更新检查出网：不存在 `checkUpdate|latestRelease|release/latest|upgrade` 一类 URL 构造或调用。
- 无 OS 电源/托盘/自启面：`src/` 与启动脚本不得出现 `SetThreadExecutionState|powercfg|powerSaveBlocker|Tray|tray|shell:startup|Run\\|autoLaunch|autostart` 一类符号或注册表/启动目录写入。扫描面排除 `src/server/tag-cn.json`、`src/server/pinyin-table.json` 两个数据词典（标签词条不是控件/设置键/字段）。
- 宿主绑定契约＝`loadConfig().host === '127.0.0.1'`（常量，无环境变量/配置文件覆盖入口），`server.listen(config.port, config.host)`；无 LAN 监听开关。
- 生命周期契约＝应用内唯一退出入口为 `POST /api/exit`（进程信号/系统关机不属应用入口）；不存在 `POST /api/restart*`；前端不得以 `beforeunload/unload` 调 `/api/exit`（关标签不等于停后端）。

### 2.4 界面面

| 面 | 唯一入口表/构件 | 允许项（结构枚举） | 禁止项 |
|---|---|---|---|
| 顶栏 | `src/web/shell/topbar-model.js#ACTIONS` | `artists, downloads, s04, theme, fullscreen, settings, exit` 七项 | 重启瀑布流、版本检查/更新、统计、托盘/自启 |
| 画师行 | `src/web/artist-panel/ArtistRow.vue` | 选择、其他来源、来源管理 | 检查补充源、单画师补充排队、版本对照 |
| 预览工具条 | `src/web/waterfall/PreviewToolbar.vue` | 作品/原站链接、序号、四档缩放、旋转、退出放大、下载、关闭 | 叠图、并排、闪烁、对比透明度/位移/缩放对齐、独立对比页 |
| 设置 | `src/web/shell/SettingsDialog.vue` | 日志、列数、快捷键 | 更新/升级、睡眠/电源、托盘、局域网/手机、统计 |
| S04 页签 | `src/web/dashboard/labels.js#TABS` | 端口监控、抓取任务、抓取成果、运行状态 | 库规模统计、独立来源进度/覆盖统计页 |

界面断言以 `data-testid`、`ACTIONS/TABS` 导出值与 DOM 元素存在性为准；不以按钮中文文案匹配。

### 2.5 保留面声明（不得删除、不得改写）

| 保留事实 | 当前承载（文件／符号） | 归属 |
|---|---|---|
| 退出 Grill-me 的安全停止 | `src/server/lifecycle/routes.js#createLifecycleRoutes`（`POST /api/exit`）；`src/web/shell/exit-flow.js` | B05 M3 已收口 |
| 启动恢复与失败重试 | `src/server/crawl/startup.js#register`（`scheduler.recover()`、`queue.recover()`）；`crawl/scheduler.js` | B04 已收口 |
| 手动历史全量重扫 | `src/server/crawl/routes.js` `POST /api/crawl/rescan`；`src/server/crawl/queue.js` | B04 已收口 |
| 作品原站外链三类构造 | `src/web/waterfall/external-links.js`（`postPageHref/sourceWorkHref/tagHref`） | B05 已收口 |
| 人工身份确认（不得自动确认） | `src/server/identity/routes.js`（`/api/binding-candidates/:id/confirm`、`:id/deny`） | B03 已收口 |
| 审核证据 append-only | `src/server/attribution/repository.js#appendEvidence` 及 `review_item.evidence` 只追加 | B03 已收口 |
| 移除画师不删除本地原图 | `src/server/library/removal.js`（只清记录，不删正式原图） | B03 已收口 |
| 备份/迁移安全快照与整体回滚 | @B07 seq 774（GM-176） | 未收口时该段待依赖 |
| 下载失败持续重试 / 外部删除后重下更新状态 | @B06 seq 738、1070 | 未收口时该段待依赖 |
| 相似簇、图片查看、真实配对证据与审核路径 | @B05 M5、@B03 审核工作台 | 未收口时该段待依赖 |
| F13 右侧通知边栏承接人工审核待办（S10-2） | @B08 seq 1103 | 未收口时该段待依赖 |

## §3 状态持有者登记表

本批新增全局/模块级可变状态＝**0**。

| 持有者 | 状态 | 归属 | 本批处置 |
|---|---|---|---|
| `src/web/shell/store.js` | 会话态（既有豁免） | B03—B05 登记在案 | 不新增键、不读写、不改导出面 |
| `src/web/shell/panel-stream.js` | SSE 实例与处理器登记表（既有豁免） | B05 M3 登记在案 | 不新增事件、不改生命周期 |
| 本批测试文件 | 无模块级可变状态 | 本批 | 仅用局部常量、临时目录与只读文件扫描；不引入测试专用全局开关 |

说明：`src/server/waterfall/snapshot.js` 的 `documents` Map 在工厂闭包内，属实例状态而非模块级全局；本批不触碰。测试若需装配服务，沿用既有 fixture 的工厂返回对象，不在测试文件顶层累积可变单例。

## §4 每文件一句职责

本批**预期新增生产文件 0、修改生产文件 0**：四类被撤销入口在当前 `src/` 中均不存在（§6 逐条以结构断言证明）。若施工审计发现残留入口，唯一改法是在**原承载文件内删除**，不新建补丁文件、不加兼容开关。

| 文件 | 一句职责 |
|---|---|
| `tests/unit/b11/absence-inventory.test.js` | 负责静态/导出面的缺席枚举：路由 path 字面、适配器导出键、出网函数签名、电源/托盘/自启/更新符号、宿主绑定、`ACTIONS/TABS/KPI` 枚举。 |
| `tests/integration/b11/schema-absence.test.js` | 负责数据面缺席：跑全部迁移后用 `PRAGMA table_info` 断列，并断瀑布流卡片 JSON 键无标题/权利族。 |
| `tests/integration/b11/retention-contract.test.js` | 负责证明保留面仍在且未被缺席声明反删：exit、启动恢复、手动全量重扫、外链构造、人工确认、证据 append-only、移除画师不删原图，以及常用 UI 动作后队列/证据不变。 |
| `tests/e2e/b11/exclusions.spec.js` | 负责浏览器面的缺席：顶栏七项、预览工具条、画师行动作、设置面、S04 页签及对应 DOM 元素不存在。 |

测试落位沿用既有目录惯例：unit/integration 都走 `node --test`，e2e 走 Playwright 既有 `testDir: ./tests/e2e`。四文件均不新增生产导出面；断言引用的生产符号只读。

**体积红线**：四文件预估各 5—12 KB；若任一文件逼近 20 KB，按「路由面／数据面／OS 宿主面」功能边界拆成同职责的多个测试文件，禁止压缩、生成或调高阈值。`tests/` 与 `src/` 一并进 `>20000 B` count=0 出口检查。

## §5 依赖顺序表与施工 M 切分建议

### 5.1 本批消费的数据（缺提供方者不得排在前）

| 本批消费 | 提供方 | 提供批次／状态 | 本批用法 |
|---|---|---|---|
| 路由装配与 path 枚举 | `src/server/http/routes.js#createRoutes` | B03—B05 已收口 | 缺席断言读装配后的路由表 |
| 作品/来源/版本/元数据表结构 | `src/server/db/migrations/009_platform.sql`、`016_waterfall_meta.sql` | B02/B05 已收口 | 缺席断言读 `PRAGMA table_info` |
| 唯一出网通道与 GET 语义 | `src/server/platform/http-get.js` | B02 已收口 | 缺席断言核函数签名与适配器导出面 |
| 宿主绑定常量 | `src/server/config.js#loadConfig` | B02 已收口 | 缺席断言核 `host === '127.0.0.1'` |
| 安全退出 | `src/server/lifecycle/routes.js` | B05 M3 已收口 | 保留面断言 `/api/exit` 仍在 |
| 启动恢复、失败重试、手动全量重扫 | `src/server/crawl/startup.js`、`scheduler.js`、`routes.js`、`queue.js` | B04 已收口 | 保留面断言 |
| 作品外链三类构造 | `src/web/waterfall/external-links.js` | B05 已收口 | 保留面断言 |
| 人工身份确认、证据 append-only、移除画师不删原图 | `identity/routes.js`、`attribution/repository.js`、`library/removal.js` | B03 已收口 | 保留面断言 |
| 下载失败持续重试、外部删除后重下更新状态、无旁侧元数据 | @B06 seq 738/1070/54 | 方案在审，未收口 | 乙段引用；未收口则整行该段判待依赖，不在本批复制下载链 |
| GM-176 迁移前安全快照与整体回滚 | @B07 seq 774 | 未开工 | 保留段引用；未收口则 seq 82 该段判待依赖 |
| S10-2 F13 右侧通知边栏 | @B08 seq 1103 | 未开工 | 保留段引用；未收口则 seq 1107 该段判待依赖 |
| 相似簇、图片查看、真实配对证据与审核路径 | @B05 M5、@B03 审核工作台 | M5 在途 | 保留段引用；未收口则 seq 1093 该段判待依赖 |
| 画师来源主页直达链接 | @B03/B12（seq 144 已登记缺口：无权威主页字段，不发明 URL） | 已登记缺口 | 本批不新建、不删除；seq 8 只断言无替代入口 |

### 5.2 施工 M 切分建议（按「服务端/数据面」与「界面/保留链」两条功能边界；共 16 seq）

| M | 主题 | 主责 seq（计数） | 关键产出 |
|---|---|---|---|
| M1 | 缺席清单与结构守卫（服务端/数据面） | 7,8,16,28,33,40,44,78,81,82,1039,1074,1080（13） | `tests/unit/b11/absence-inventory.test.js`、`tests/integration/b11/schema-absence.test.js`、`tests/integration/b11/retention-contract.test.js`；只断缺席段与 B03/B04/B05 已收口保留面 |
| M2 | 界面缺席与保留链回归（浏览器面） | 1093,1106,1107（3）＋全部 16 seq 的 UI 面复核 | `tests/e2e/b11/exclusions.spec.js`；引用 @B06/@B07/@B08 保留段，未收口即标待依赖 |

切分理由：M1 的缺席断言不消费任何后批产物，可先独立跑 `node --test`；M2 的 e2e 与保留链引用必须以 B05 M5、B06、B07、B08 的真实产物为核对对象，故排在 M1 之后。**不按 seq 逐条切 M**：同一「缺席清单」被 16 条规则共用，按 seq 切会把同一扫描实现复制 16 份（违反第 3、5 项）。

B07/B08/B05 M5 的引用只服务保留段验收，**不改变 `BATCH_PLAN.md` 对 B11 的依赖声明（B03/B05/B06），也不阻断本批第一段收口**：届时未收口的段按 `待依赖` 登记，由原批收口后回填；本批不因引用未收口而复制第二套实现。

## §6 验收断言

逐 seq 至少一条可运行断言；用例名形态 `B11-<seq> <语义>`。负向一律用「结构缺席／零调用／零入口」，不用中文文案词面扫描；保留段用「符号/路由仍在」断言，不用复制实现自证。M1 跑 `node --test`，M2 跑 Playwright；两 M 的断言都进本批 gate。静态扫描面一律排除 `src/server/tag-cn.json`、`src/server/pinyin-table.json`（数据词典），并跳过注释文本；判定只看代码/结构事实。

**断言作用域（防误伤）**：以下邻近事实**不是**本批禁止对象，断言不得把它们当命中——
- AI 归属建议闸门（`src/server/attribution/ai-proposals.js`、`/api/ai-proposals`）是画师归属的人工审核建议，不是「AI 图片特殊分类」。
- 合作作者/参与人（`work_participant`、`work_attribution` 的参与者证据）是 B03 既有归属规则，不是「跨画师共享专项」。
- HTML 文档标题（`src/web/index.html` 的 `<title>`）与瀑布流分页元数据（`totalKnown/pageCount`）不是「作品标题字段」或「图库规模统计入口」。
- 缓存清理的 `fs.unlinkSync`（`platform/cache-governor.js:84`）只删缓存；`preview/cache.js` 为内存 LRU（`entries.delete`），不触盘；`attribution/confirm.js` 的 `unlink` 是错链解除动作；两者都不是「软件内删除原图」。
- `POST /api/waterfall/refresh` 是只读快照刷新，不是「重启当前瀑布流」；`POST /api/crawl/rescan` 是手动历史全量重扫，不是「检查补充源」。
- 受控浏览器窗口内用户在源站页面上的手工点击，不是本软件提供的收藏/点赞/投票功能；本批断言的是软件自身的端点、导出面与调用路径。
- 瀑布流快照的 `version/viewId` 是分页一致性版本，不是「图片版本对照」；普通预览的缩放/旋转/CSS `opacity`/导航是查看能力，不是对比专用控件。
- `.img_detail_tag.tag_type_copyright` 是标签类型样式类；`platform/failure.js` 的「许可」是预览回退许可判定；两者都不是作品权利字段。
- `src/server/platform/port-pool.js` 是代理端口池（网络出口），不是作品池（Pool）浏览入口；`hotkeys` 是键位，不是热门榜。
- 源站收藏夹的公开只读浏览与其他信息抓取不在本批撤销范围；若它们在既有 GM 业务中另有独立决定，以既有 Locked 为准（seq 7 第 3 句）。

| seq | 断言 |
|---:|---|
| 7 | `B11-07 无源站收藏写入`：① **写入语义**路由面 0 命中：仅对 `POST|PUT|PATCH|DELETE` 形态的路由注册匹配 path 族 `favorite|bookmark|vote|like`（写端点），`GET` 只读浏览路由不参与判定——正例：只读 `GET` 收藏浏览路由命中禁族 → 不报；反例：写收藏路由（`POST` 形态命中禁族）→ 报；② 三个适配器客户端除只读 `origin` 常量外，导出键全部为 `fetch*` 读方法，无 `addFavorite|like|vote|bookmark|write*`；③ `httpGet` 源码无 `method:` 参数、只发 GET；④ e2e 页面无 `[data-testid*="favorite"]`、`[data-testid*="collect"]`、`[data-testid*="vote"]`；⑤ 保留面：`external-links.js` 三导出仍在，`library/routes.js` redownload 路由仍在。本地下载执行链的完整断言引 @B06。 |
| 8 | `B11-08 无热门/作品池入口`：① 路由 path 族 `popular|pool|ranking|hot|date-popular` 0 命中；② `ACTIONS` 的 id 集合精确等于七项；③ `TABS` 的 key 集合精确等于四项；④ e2e 无 `[data-testid*="popular"]`、`[data-testid*="pool"]`，瀑布流卡片与卡片右键「打开原站页面」仍在；⑤ 画师主页直达链接不新建 URL（B03/B12 seq 144 登记缺口），只断言本批未新增替代入口；⑥ 抓取来源面缺席：`src/server/crawl/source-order.js` 的 `MAIN_SOURCE_KEYS` 精确等于 `['Y','P','D']`，`src/server/platform/adapters/`（`yandere.js`、`danbooru.js`、`konachan.js`、`pixiv.js`、`registry.js`）扫描 `popular|pool|ranking|hot` 族 0 命中（代码面，跳过注释；施工前实测 0 命中）——反例：把热门榜注册为抓取来源（`MAIN_SOURCE_KEYS` 加热门源键，或适配器新增 popular/pool 抓取目标）→ 断言失败。 |
| 16 | `B11-16 无图库规模统计入口`：① 路由 path 族 `stats|statistics|library-total|library-stats|work-total|artist-total` 0 命中；② `KPI_LABELS` 键集合精确等于 `newPages/completeWorks/partialWorks`（本轮抓取口径），无作品总数/按来源总数/按画师总数键；③ `GET /api/library/status` 返回键集合无 `count|total|works|artists` 统计键；④ 保留面：`/api/dashboard/tasks`、`/api/dashboard/results` 仍在，`counters.js` 的轮次计数与错误诊断字段仍在。瀑布流 `totalKnown/pageCount` 属分页元数据，不计入本断言。 |
| 28 | `B11-28 无任务完成自动休眠`：① `src/` 与 `package.json` scripts 扫描 `SetThreadExecutionState|powercfg|shutdown /|rundll32|powerSaveBlocker|hibernate|sleep` 0 命中；② `limits.js` 键集无电源/睡眠项；③ 调度/队列完成路径无 OS 休眠调用（符号扫描 0）；④ 保留面：`POST /api/exit` 仍在；@B06 失败持续重试段＝待依赖，@B06 收口后引用其证据。 |
| 33 | `B11-33 无版本检查与更新提醒`：① 路由 path 族 `update|upgrade|version-check|release` 0 命中；② `src/` 扫描 `checkUpdate|latestRelease|release/latest|autoUpdate|electron-updater|app-update` 0 命中；③ `package.json` 依赖无更新器；④ e2e 无 `[data-testid*="update"]`、`[data-testid*="upgrade"]`；⑤ 保留面：`/api/health` 与 S04 运行状态页仍在。`package.json.version` 与 HTML `<title>` 不参与本断言。 |
| 40 | `B11-40 下载期间不阻止闲置睡眠`：① 下载域（@B06 交付后为 `src/server/download/**`）与 `limits.js` 扫描 40 的同一电源符号集 0 命中；② 下载请求/队列参数无 `preventSleep|keepAwake|power` 键；③ 保留面：Q280 启动恢复（`crawl/startup.js#register`）仍在；@B06 下载重试＝待依赖，@B06 收口后引用其证据；任务完成不自动睡眠同 §6-28。 |
| 44 | `B11-44 仅本机回环、无手机只读面`：① `loadConfig` 在 `R275_HOST=0.0.0.0` 下仍返回 `host === '127.0.0.1'`；② `main.js` 的 `server.listen(config.port, config.host)` 仍在且无第二监听；③ 路由 path 族 `lan|mobile|remote|share|phone` 0 命中；④ `src/` 无 `0.0.0.0` 监听字面；⑤ 保留面：本机图库根/备份目录字段仍在（`path-config.js#status` 的 `root/backupDir`）。 |
| 78 | `B11-78 无托盘与开机自启`：① `src/` 与 `package.json` 扫描 `Tray|tray|autoLaunch|autostart|shell:startup|setLoginItemSettings|CurrentVersion\\Run` 0 命中；② 依赖无 `electron`；③ `src/web` 无 `beforeunload|unload` 调 `/api/exit` 的路径（0 命中）；④ 保留面：`/api/exit` 仍在，B04 后台常驻/恢复链仍在；GM-214 不随开机启动为全局缺席项，不在本批新建开关。 |
| 81 | `B11-81 无作品权利字段`：① 临时库跑全部迁移后，`work/work_source/work_version/work_meta` 的 `PRAGMA table_info` 列名族 `title|license|licence|copyright|creative|rights|redistribut|commercial|provenance` 0 命中；② 路由 path 族 `license|rights|copyright|creative` 0 命中；③ 瀑布流卡片 JSON 键集合无上述族；④ 保留列 `work.id/work_source.source/work_source.origin_url/work_meta.tags_json/work_attribution.main_artist_id` 仍在；⑤ 原图旁侧 `.json/.txt/.yaml` 元数据文件缺席（@B06 seq 54 承接完整断言）。 |
| 82 | `B11-82 无自动升级且保留迁移快照`：① 同 §6-33 的更新检查/自动升级缺席断言；② `package.json` 无升级器依赖；③ e2e 无更新提示横幅；④ 保留段：@B07 seq 774（GM-176 迁移前安全快照与整体回滚）仍在——B11 施工时引用 @B07 证据；@B07 未收口则该段判 `待依赖`，不自行实现快照。 |
| 1039 | `B11-1039 旧项目无作品标题`：① `work/work_source/work_version/work_meta` 列名族 `title` 0 命中；② 瀑布流卡片 JSON 键无 `title`；③ 路由 path 族 `title` 0 命中；④ e2e 无 `[data-testid*="work-title"]`、`[data-testid*="title-edit"]`；⑤ 保留面：预览标签区 `preview-tags` 仍在，标签译文/原文展示不受影响；HTML 文档标题不计入。 |
| 1074 | `B11-1074 旧错误前提不实施`：① `src/`（路由注册面与 `src/web` UI 面）无 `shared-work|cross-artist|share-special` 专项入口（0 命中）；② `src/` 扫描无图片分类字段/接口/UI 符号（`image_class|imageClass|classifyImage|aiCategory|ai_classification|aiImageClass` 0 命中）；③ `src/` 扫描无软件内删除原图端点/按钮（`delete-original|remove-original` 0 命中；`library/removal.js` 仍只清记录）；④ 保留面：合作作者/参与人证据 `work_participant` 与 B03 归属规则仍在（不把合作作者误判为共享专项）；⑤ 乙段：外部删除原图后主动重下成功更新已下载状态引用 @B06 seq 738 的证据；@B06 未收口则乙段待依赖。 |
| 1080 | `B11-1080 无作品标题伪概念`：① 同 §6-1039 的列/键/路由/UI 缺席断言；② `src/` 扫描无 `syncTitle|titleSync|title-sync` 符号（0 命中）；③ 保留面：`work_meta.tags_json` 更新路径与 B02 元数据同步仍在；不把标签同步误判为标题同步。 |
| 1093 | `B11-1093 无版本对照工具`：① e2e 预览工具条包含既有必需 testid（`preview-scale-*`、`preview-rotate`、`preview-zoom-out`、`preview-download`、`preview-close`），且 `compare-*|diff-*|overlay-*|flicker-*|opacity-*|align-*` 族 0 命中；② `src/web/waterfall`、`src/web/review` 无 `Compare*.vue|Diff*.vue` 文件，`src/` 无 `compareMode|flicker|sideBySide|overlayOpacity` 符号；③ 路由 path 族 `compare|diff|version-compare` 0 命中；④ 保留面：预览可打开并显示图片、工具条缩放/旋转/导航仍在，审核工作台的真实配对证据与操作路径仍在（@B05 M5 未收口则相似簇段待依赖）。普通预览缩放/旋转不是对比控件。 |
| 1106 | `B11-1106 无重启瀑布流按钮`：① `ACTIONS` id 集合精确等于七项且无 `restart`；② 路由 path 族 `restart` 0 命中；③ e2e 顶栏无 `[data-testid*="restart"]`，`POST /api/waterfall/refresh` 仍存在且只刷新数据；④ 保留面：退出按钮与 `/api/exit` 仍在；B04 启动恢复/B06 失败重试仍在；⑤ 前端无退出后自动拉起/重启后端的 spawn 路径（0 命中）。 |
| 1107 | `B11-1107 无单画师补充源按钮`：① 画师行动作控件至少含 `artist-select-* / other-sources-* / manage-*`，来源管理模态与画师行均无 `supplement-*`；② 路由 path 族 `supplement|supp-crawl|supplement-crawl` 0 命中；③ e2e 无 `[data-testid*="supplement"]`、`[data-testid*="supp-start"]`；④ 保留面：`POST /api/crawl/rescan` 与 `crawl/queue.js` 重扫队列仍在，`identity` 确认/拒绝路由仍在（无自动确认路径），`review_item.evidence` 仍 append-only；⑤ 本批无移除动作，审计结论＝共享 API/数据依赖未被触碰；走来源管理/画师行常用动作后，`rescan_queue` 行数与 `review_item.evidence` 行数不变、无自动绑定新增；S10-1 无独立来源进度页，S10-2 F13 边栏引用 @B08。 |

## §7 `[选择]` 清单

1. **[选择] 本批新增生产文件 0、修改生产文件 0，交付面＝四份测试（静态/数据面/保留链/浏览器）。** 理由：四类被撤销入口（版本对照、重启按钮、补充源按钮、标题字段）在当前 `src/` 中均无残留；缺席型义务的履行方式就是「缺席可证」，强行改生产文件只会制造空改动。替代方案：加一个「关闭开关」或删除不存在的代码——前者是兼容层/旁路（违反第 3 项），后者是假施工（违反第 1 项）。
2. **[选择] 缺席断言只读结构事实（路由 `path:` 字面、模块导出键、`PRAGMA table_info`、`data-testid`/`ACTIONS`/`TABS` 枚举），不扫描中文文案。** 理由：守 2026-11-03「机器校验不解析散文」裁定；文案会随视觉基线调整，结构事实才是入口是否存在的事实。替代方案：按「重启/对照/补充源」等中文词面 grep——会把注释、文档、邻近功能误判为入口。
3. **[选择] 施工切两个 M：M1 服务端/数据面缺席，M2 界面缺席与保留链回归。** 理由：M1 不消费后批产物，可先独立跑 `node --test`；M2 的 e2e 与 @B06/@B07/@B08 保留段必须以真实产物核对。替代方案：单 M 一次交付——e2e 被后批未收口卡住时，服务端缺席证据也无法先落；或按 seq 切 16 个 M——同一扫描实现被复制 16 份（违反第 3、5 项）。
4. **[选择] 保留段一律「承接引用」，不在本批复制实现。** 理由：下载重试/重下、GM-176 快照、F13 边栏、相似簇各有唯一权威实现；B11 再写一份即第二套。替代方案：在本批补一套下载/迁移/审核实现——直接违反第 3 项，且会把 B11 变成跨域大杂烩。
5. **[选择] 在 §6 明写五类「邻近但不禁」的边界（AI 归属建议、合作作者、HTML 文档标题、分页 `totalKnown`、缓存 `unlink`），并区分 `refresh`/`rescan` 与 `restart`/`supplement`。** 理由：这些事实与禁止项词面相近，若不先划界，审核与机检都会误伤既有合法功能。替代方案：用更宽的 regex 一把扫——命中合法功能后只能靠人工豁免，判据不可复现。
6. **[选择] 画师来源主页直达链接按 B03/B12 seq 144 的既有登记缺口处理：本批不发明 URL、不新建入口。** 理由：当前没有权威主页字段，B03 已裁定不渲染、不发明；B11 若为满足「保留」而拼 URL，反而违反第 3、4 项与 B03 既有裁定。替代方案：用账号 UID 拼主页 URL——未经核实的 URL 猜测，禁止。
7. **[选择] e2e 使用既有 fixture 与既有 `data-testid`，不为测试新增产品侧测试钩子。** 理由：测试钩子也是公开面；没有真实消费方的测试专用属性属「给不存在的东西加判定」。替代方案：给每个被禁入口加 `data-testid="disabled-*"` 再断言不可见——把已撤销入口重新写进产品代码。
8. **[选择] 路由缺席按「禁止 path 族 0 命中」判定，不比对路由总数或完整快照。** 理由：后续批次会合法增删路由，总数快照会把正常演进判成 B11 回归。替代方案：固定路由集合逐字比对——每次他批加路由都要改 B11，违反第 5 项。

## §8 五项要求逐条表态与自检指纹

1. **功能完整**：§1 逐行覆盖 16 seq（`SEQ_TOTAL=16`），每行给义务类型、落点与依赖/保留面；§6 逐 seq 给可运行断言（用例名 `B11-<seq>`）。缺席段以结构 0 命中证明，保留段以既有符号/路由仍在证明；未收口的后批段如实标 `待依赖`，不以测试冒充已实现。
2. **模块化**：本批无生产代码增量，依赖方向不变；§4 四份测试各一句职责（静态缺席／数据面缺席／保留链／浏览器缺席），互不复制扫描实现；无 `extends`；§3 新增状态持有者 0；四份测试均为小文件，施工出口按 `>20000 B` 机检 count=0 复核（测试文件也在 `tests/` 体积检查面内）。
3. **禁止补丁套补丁**：不新建「排除项登记表/开关/兼容层」；保留段全部引用既有唯一实现（exit、startup recovery、rescan、external-links、identity confirm、append-only evidence、library removal），不写第二套下载/迁移/审核链。
4. **禁止给不存在的东西加判定**：不新增无调用方的导出面、不建测试专用产品钩子、不写「以后可能恢复」的回退分支；测试只读既有结构，不为被撤销入口保留任何可执行壳。
5. **必须留下良好的修改空间**：四份测试按功能边界独立，后续若某入口真的复活，只需在原承载文件内实现并改对应一段断言，不牵动另三份；路由/列/入口各自只有一处枚举来源（`createRoutes`、迁移表、`ACTIONS/TABS`），不在测试里复制第二份定义。

指纹口径同 B06 §8：末行指纹对「除末行指纹行外的整文件」实测（指纹行自引用哈希不可自证，复核时去除末行后重算三值即应一致）。

PLAN_B11: DONE bytes=37543 lines=214 sha256=ca4f494c4b219e5e155970a8e89c197d67617809ad06afa7a68df338051cec30
