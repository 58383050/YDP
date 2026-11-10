# B04 施工方案 · 整改 r2 报告（执行席 cn1，续会话 r275-b04-plan1）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部，2026-11-04 定；缺一不可）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`，536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

受审对象：`artifacts/B04/construction-plan.md`（二审 r1 版 72550 B / SHA-256 `7df6f9cc…11ba64b17`；一审 r2 已 PASS/0）。判据文件：`D:\tmp\b04planSR1-last.md`（逐字）。整改范围：**只改该一份文件**；`fill.json`、`rule-table.md`、CSV、`src/**`、`tests/**` 零改动（哈希对账见 §四）。

九条均无「二审判断有误」情形——逐条实读取证后全部照改，无反驳项。逐条如下。

---

## E01 端口观测建立在不存在的接口和未成立的约束上 → §8.6 全链重写

- **问题**：方案引用池「既有只读快照」，实核 `port-pool.js:323` 返回面无快照函数；seq 239 的互异约束现有资格判定只查跨账号共享（同账号两端口登记同出口仍 `qualified:true`）；`setExitMapping` 无生产调用方。
- **改法**（§8.6 重写为「记录面＋239 出口观测与登记链」四段）：
  1. **观测**：启动窗（main.js 启动链，先于 `qualifyPixivPorts`）逐候选口经 `http-get({egress:{kind:'port',port}})` 做一次出口观测，取得可验证出口事实（真实出口公网 IP＋上游节点安全标识）。观测目标＝公网出口回显端点（`[选择]` P8 内更新；替代＝复用平台校验路径——不回显 IP，无法满足 239「可验证」前提）；若 B02 出网白名单不容该端点 → 登记「B02 供应方增量」（内容层，回一审），未裁定前相关口按 239 原文如实「待确认」暂停（原文自身定义的缺证行为，非停工条件）。
  2. **登记**：可验证且无冲突 → `setExitMapping(port, exitIP)`（池头注指定的唯一登记口，B04 成为其首个生产调用方——`port-qualification.js` 头注原文「出口观测登记的生产供给方＝B04 seq 239 承接（登记点 pool.setExitMapping）」）；登记前与 `port_observation` 已登记事实比对，**同出口 IP 或同上游节点已被他口占用 → 该口不登记**（exitKey 保持 null）＋冲突证据行落表（239「保存冲突证据」）。
  3. **约束执行＝既有资格链**：exitKey null → `exitSharedWithOtherAccount` 三态 null → port-qualification 既有判定 isolation=null → 整口不合格并暂停该口（r5/r6 已实装，即 239「标为不可用/待确认并暂停，不能假装满足 8 口」）；后登记遇冲突即不登记 → 合格口集合天然互异。**不建第二套资格判定、不新增池读取面**。
  4. **切换验证**：`run()` 换口只在 qualified 口中选且排除同 exitKey（池既有判定）→ 切换不制造冲突；证据＝观测记录行。
- **现有覆盖/缺口的表述**：跨账号共享＝既有 `exitSharedWithOtherAccount`（唯一生产读点，r6 R3-B01 链，不动）；同账号互异与节点维度＝本批供给链补齐（观测→不登记→既有链暂停），不是在池内加判定。
- **落点**：§8.6 全节、§2.4 main.js 行（观测挂启动链）、§3.3 port-observer 行、§4 表 port_observation 列（增 exit_ip/verified，239 支撑）、P8、P10、§14.1 B04→B02 行、§9 M3 gate、§17.3/17.4。
- **自证**：池分配/资格语义零改动（第 3 项：登记/暂停全走既有 API 与既有判定链）；出口事实单一存储 `port_observation`、登记唯一口 `setExitMapping`（第 5 项）；观测目标端点若需白名单增量已显式登记为 B02 供应方增量并回一审，不在方案内预支（第 4 项）。

## E02 客户端搜索 × 服务端分页无法先筛后分页 → 匹配全量服务端化

- **问题**：P1/P7 客户端匹配＋P11 服务端分页矛盾；366（G-CAND-380）D012=B 明令先筛后分页，「当前页无、后页有」会漏、总页数失真。
- **改法**：**成果页筛选与匹配全部服务端化**——`crawl/results.js`（RS，既有缩写复用）成为「先筛后分页」唯一执行体：来源 OR（364/378）→ 与文本 AND（365/G379）→ 多关键词逐词 AND（361/G375）→ 连续包含（350/351）→ 大小写折叠（353）→ 字段（350/G364）＋拼音形式（354/355 经 SM）→ 筛后集合按 CR=20 分页，载荷含 `total/page/pageSize`。端点改 `GET /dashboard/results?sources=&q=&page=`；客户端只发送与呈现，不本地匹配、不本地切页。§8.9 重写为完整链。
- **落点**：§8.9 全节重写、§5.1 端点行、§6.1 RSP/RSF 行、§7 行 350/351/353/361/366、P1（重写）、§9 M5 gate、§17.1。
- **自证**：单一匹配权威（第 3 项：成果页组合只在 RS）；客户端零匹配逻辑，无重复表示（第 5 项）；无新增产品面（只读端点参数扩展，364 原文点名 server 出口）（第 4 项）；依赖单向 web→/api→RS（第 2 项）。

## E03 画师列表匹配权威定位错 → 复用既有 query.js 链，search-match 收窄为拼音派生

- **问题**：方案把落点放 `PanelHeader.vue`（只发事件、无过滤函数）；真实链 `ArtistPanel.vue:390` → `/api/artist-panel?q=` → `query.js:69` → names.js → 仓储 SQL；又禁改 `identity/*` 却宣布新 `shell/search-match.js` 唯一权威，未安排接入；多词 AND 须不扩到画师列表。
- **改法**：
  1. `search-match.js` 从 web/shell **移到服务端** `src/server/search-match.js`，职责收窄为**拼音派生纯函数**（中文显示名 → 全拼候选串＋逐字首字母缩写）＋数据文件 `pinyin-table.json`——**不含任何匹配组合逻辑**，故不与既有链形成第二实现。
  2. 画师列表：**复用既有 `query.js` 链**——§2.4 增 `src/server/artist-panel/query.js` 行（锚 `const hits = new Set(searchArtists(repo, needle)…)` 实核 1 命中）：在既有 `searchArtists` 命中集上**并集**拼音命中（354/355 列表面）；352 连续包含语义由既有 SQL 承载（unit 断言），**多词 AND 不引入画师列表**（365 原文明令）；`PanelHeader.vue` 无需改动（§2.4 该行删除）。`PanelHeader` 不改 identity 写路径，`identity/*` 维持禁改。
  3. §3.2/§13 权威清单改写：拼音派生只此一处（SM）；成果页筛选组合只归 RS；画师列表匹配只归既有 AQP 链；「不建第三套匹配」。
- **落点**：§3.1 模块表、§3.2(2)、§3.3（新增 RS→SM、AQP→SM 两行，web/dashboard 依赖行更新）、§2.4、§8.9、§7 缩写表与行 352/354/355、§12、§17.3。
- **自证**：替换关系明确——旧路径（searchArtists SQL）保留为包含执行体、新派生经并集接入同一点（query.js），匹配语义每表面一个权威点（第 3 项）；多词 AND 边界按原文钉死（不越原文）；AQP 为既有生产链，无新增无调用方的面（第 4 项）。

## E04 P5 用「常用字表」缩减拼音搜索范围 → 全量字表

- **问题**：G-CAND-368/369（354/355）针对真实已登记中文显示名，无「仅常用字」限制；主动排除表外合法名称属功能降级，`[选择]` 无权授权。
- **改法**：P5 重写——仓内**全量**拼音映射数据文件 `src/server/pinyin-table.json`，覆盖 CJK 统一表意文字基本区＋扩展A 全部有标准读音的汉字；数据来源为开源拼音字典（MIT，如 mozillazg/pinyin-data），新来源先登记 `sources/SOURCE_RECORD.json`；无标准读音的字不产生拼音字母、该名称仍可经普通文本包含命中——这是「该字无拼音可言」的如实表现，不是范围缩减；不引入 npm 运行时依赖。P7 新增多音字口径 `[选择]`（逐字标准读音全部组合，任一候选命中；超界如实保留主读音组合并登记边界）。§14.2 体量预估改 100—300 KB（`.json` 不受钩子拦截为实核事实）。
- **落点**：P5、P7（重写）、§8.9 拼音段、§14.2 行。
- **自证**：覆盖边界＝「有标准读音的汉字全覆盖」，与原文无范围缩减冲突（第 1 项）；未映射字的处置为如实缺证非回退分支（第 4 项）；数据文件单一、派生函数单一（第 3/5 项）。

## E05 任务跳转注册名不符 → 注册 `task` 目标＋携带任务 ID 的精确路由

- **问题**：`TARGETS` 只 `{review}`、`openTarget` 精确查 `TARGETS[kind]`，而 `RowStatus.vue:57` 传 `'task'`；增 `dashboard` 键不可达；未定义任务身份路由与详情消费链。
- **改法**（实核 B03 账目后落设计）：`TARGETS` 增 `task: (id) => '#/dashboard/task/' + encodeURIComponent(id)`——B03 账目 seq 123 明写「待依赖 @B04：S04 任务详情目标（task）与任务标识字段」、seq 1008 同；`parseHash` 增精确形态 `/^\/dashboard\/task\/([^&]+)$/` → `{page:'dashboard',view:'task',taskId}`（499 纪律：仅精确形态，非精确回 home）；消费链＝App.vue dashboard 分支 → TasksPage 左栏选中该任务 → TaskDetail 右栏展示（seq 278 双栏；验收＝同一画师同一轮次/任务 ID 同一任务，seq 123 plan(1)）。**`notification` 不在本批注册**：B03 账目 seq 558 明写「深链目标随 B08」、`routes.js:1` 头注「task/notification 由 B04/B08 各加一行」——归 B08，其 null→「该报错暂不可处理」反馈保持不变。
- **落点**：§2.4 routes.js/App.vue 行、§5.4、§14.1 B03→B04 行。
- **自证**：只注册一个有真实调用方的目标（第 4 项：notification 无本批调用面，不预置）；路由与目标身份单一表示于 `TARGETS`/`parseHash`（第 5 项）；不改 routes.js 既有键（第 3 项）。

## E06 S11 前端异常持久化无接线 → 采集→传输→脱敏→持久化全链

- **问题**：1104 要求前端异常采集继续后台持久化；方案端点只有查询/导出，写入方只列引擎与队列；`src/` 无任何 errorHandler 接线。
- **改法**：新增 `web/shell/error-report.js`（§3.1）：`window.onerror`＋`unhandledrejection`＋`Vue.config.errorHandler` 统一入口，缓冲批量 `POST /api/logs/ui`（§5.1 增端点，写）；装配于 `src/web/main.js`（§2.4 增行，锚 `new Vue({` 实核 1 命中）；服务端复用 `LJ` 唯一脱敏器过滤后落 `log_entry`（category='ui'，同表同写者、同 30 天保留 825）；查看仅经 827 模态——**无独立技术日志页**（1104 负向边界保留，路由枚举 0 命中）。断言＝integration 逐类（账目 1104 plan(2)）＋e2e 页面枚举（plan(1)）；§5.3 分档表增「自动：前端异常批量上报（仅本地回环）」；§9 M2 产物与 gate 补该链。
- **落点**：§3.1、§5.1、§5.3、§8.7、§2.4、§7 行 1104（次落点 LJ/ERP、层 SRV/UI）、§9 M2。
- **自证**：端点有真实调用方（error-report）且属 1104 原文正向义务（第 4 项）；脱敏单一实现复用 LJ（第 3/5 项）；web→/api→logs 单向（第 2 项）。

## E07 seq 1033 预判「未实现」与完整交付承诺冲突 → 义务段拆判＋承担链

- **问题**：L18/L572/L676 称三项义务全部本批交付，L676 又无条件规定「整行回填判未实现」，§13 排除相似检索执行本体；未说明逐对处理/复用如何交付，无改判条件。
- **改法**：**承担链**（§8.2 重写「1033/1038 承担链」）——(1) 准入获取＝engine 引用 admission 判定；(2) 逐对进行＝engine 每作品处理序「封面候选处理 → 相似度匹配投递」逐对落队（unit 顺序断言），不先攒一批再匹配；(3) 复用＝配对记录已存在的旧作品不重算不重投（integration 断言）。三段断言全在本批（unit+integration，即账目 plan 形态——账目两审 PASS 的 plan 是判据锚）。**回填判法**（§10.4 重写）：方案阶段记账保持「未实现」（不预支）；回填按 (a)(b)(c) 对三段实际产物判「已实现/未实现」，**不无条件预判**；相似检索执行本体（B05 自身行 683/686）与封面缓存存储本体（B06 自身行 740—750）作跨批三列登记（引用关系），不充当依赖点、不影响本批三段断言可判性。§13 括注与 §0 L18 同步对齐。
- **落点**：§8.2、§10.4、§13、§0 L18。
- **自证**：判法闭合——承诺与判定使用同一套 (a)(b)(c) 条件，无摇摆分支（第 5 项）；不预支已实现也不无条件判未实现（第 4 项：不为不存在的状态预写结论）；B05/B06 本体仍各归其行，不建第二套（第 3 项）。

## E08 施工流程漏「每里程碑两审后立即记账」 → 逐 M 回填

- **问题**：`ledger/README.md:92` 明定「二审 PASS 即记账」；§9 只 M6 列回填、§15.4 才全批回填。
- **改法**：§9 增「出口分两层」段——每里程碑**技术出口**（gate 测试绿）＋**记账出口**（一审→二审 PASS 后立即回填本 M 全部 seq，判定分支 D 在此刻执行，同一 CSV 单一写者＝本批记录员，快照先行；回填内容层变更回一审）→ 才进下一 M；M6 只汇总复核（全表两两不交复算、seq 索引核、SUP 十行与 A/B 两块勾行、四支校验器），不补做前 M 回填。§15.3/15.4 同步改写；§10.4 前言补执行时机。
- **落点**：§9、§10.4 前言、§15.3/15.4。
- **自证**：账目随里程碑即时收敛，不再积压到全批末尾（第 5 项）；单一写者与快照先行沿既有协作细则，无新机制（第 3 项）。

## E09 定位锚不唯一/不存在 → 换真实唯一锚

- **问题**：`startupRefresh.startRound()` 在 main.js 2 命中；所称 stream.js「`PANEL_CHANGED, REVIEW_CHANGED` 导出行」0 命中（两常量分别导出）。
- **改法**：main.js 锚换为整行 `qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound())`；stream.js 锚拆为两行 `export const PANEL_CHANGED = 'panel-changed';` 与 `export const REVIEW_CHANGED = 'review-changed';`（`CRAWL_CHANGED` 常量行插于两者之后）。§10.4 前言补「已逐字面 grep -c=1 实核」。
- **落点**：§2.4 两行、§10.4 前言、§17.5。
- **自证**：实产见 §三.3——九个锚逐字面 `grep -c` 全部 =1（第 5 项：锚唯一可回查）。

---

## 三、改净自检（实产贴出）

1. **§7 覆盖**：`§7 rows 315 unique 315 == fill keys? True`（行序与 fill.json 键序一致）。
2. **§9 六段**：`OVERLAP []`；per-seg parsed==declared：M1 30/30、M2 17/17、M3 56/56、M4 86/86、M5 121/121、M6 5/5；declared sum 315、parsed sum 315、union 315。
3. **E09 锚命中数**（逐字面 `grep -c`，目标文件内命中）：
   ```
   main.js       qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound())   = 1
   stream.js     export const PANEL_CHANGED = 'panel-changed';                                 = 1
   stream.js     export const REVIEW_CHANGED = 'review-changed';                               = 1
   web/main.js   new Vue({                                                                     = 1
   query.js      const hits = new Set(searchArtists(repo, needle).map((hit) => hit.artistId)); = 1
   routes.js     if (h === '/platform') return { page: 'platform' };                           = 1
   routes.js     const TARGETS = {                                                             = 1
   App.vue       <SourceButtons v-else :accounts="accounts" :refresh="refresh" />              = 1
   main.js       createPanelRoutes({ repo, health: health.repo, stream, societies })           = 1
   ```
4. **残留扫描**：`grep -nE '只读快照|shell/search-match|常用字表|不oload|第四类|panel-observer'` 仅命中 P5 理由列的「无『仅常用字』边界——用常用字表属功能降级」（对既有误法的否定引用，非残留）；「池只读快照」表述 0 残留；`需你裁定` 唯一命中 §0 表头行且值为 0 项。
5. **纪律对账**：`fill.json`（222563 B / `603c7d1c…`）、`rule-table.md`（776043 B / `5dc3cf6f…`）、CSV（280299 B / `a589ce6a…`）与二审 r1 记录逐字节一致；`git status` 中 `src/`、`tests/` 零改动；已成立项（§7 覆盖、七子项计数、§9 不交、SUP 十项与 B 块落位、上轮 E01—E04 改净面）未回退。

## 四、五项逐条表态

1. **功能完整 — 本轮整改后成立**：315/315 覆盖不变；成果页先筛后分页链（§8.9）与 239 出口观测执行链（§8.6）闭环可验；前端异常采集→持久化链补齐（§8.7）；task 目标消费链闭合（§5.4）；1033 承担链与判据闭合（§10.4）；每 M 回填即时记账（§9/§15.3）。
2. **模块化 — 本轮整改后成立**：出口登记供给链在 crawl 域、登记走池既有 API（依赖单向不反转）；匹配三链各归唯一落点（RS/SM/AQP）；error-report→logs 单向；无跨层判定。
3. **禁止补丁套补丁 — 本轮整改后成立**：画师列表匹配复用既有 query.js 链不另建；出口登记唯一口＝池 setExitMapping、资格判定不建第二套；相似检索/封面缓存本体仍归 B05/B06；§3.2 权威清单逐点更新。
4. **禁止给不存在的东西加判定 — 本轮整改后成立**：删除「池只读快照」不存在接口前提（P8/P10/§8.6 改经既有 API 与本批观测记录）；撤销常用字范围缩减（P5）；notification 不预置；每 M 回填按实际证据判不预写结论。
5. **必须留下良好的修改空间 — 本轮整改后成立**：九个锚逐字面唯一（grep -c=1 实核）；拼音派生单一、数据文件单一；匹配组合每表面唯一落点；账目随里程碑即时回填不积压；文件清单口径统一。

## 五、新候选

- 文件：`artifacts/B04/construction-plan.md`
- 字节数：**84981 B**
- SHA-256：`ce685ea6d967503311e1afe7bb25ec60382832d865178492eedc9416eacab4cd`

FINAL: DONE
