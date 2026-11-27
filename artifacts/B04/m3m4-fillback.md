# B04 · M3+M4 记账回填（施工两审已 PASS：一审 r11 PASS/0、二审 r5 PASS/0）

> 本单只做记账回填重做：对 M3 56 条 + M4 86 条共 142 行，逐行按当前工作树重核「状态 + 实现位置 + 可运行证据」，把错的改对、把证不出来的降级。代码两审 PASS（`artifacts/B04/m3m4-fix-review-r11.md`、`m3m4-second-review-r5.md`），本单不改 `src/`、`tests/`，不重跑施工审核。

## §1 范围与计数

- 范围：M3 56 条（`artifacts/B04/m3-report.md:4`）+ M4 86 条（`artifacts/B04/m4-report.md` §2 交付表）= **142 行**；M1/M2 的 47 行、M5/M6 的 126 行一个字未改。
- 判定口径：`ledger/BATCH_PLAN.md` §6.1（L206 状态非空即有归属、L210-215 待依赖、L216-222 判定分支 D、L223-226 跨批文件锚定、L227-229 不涉及、L231 证据只增不改）。

| 状态 | 改前 | 改后 | 变化 |
|---|---|---|---|
| 已实现 | 91 | 91 | 0 |
| 待依赖 | 2 | 2 | 0 |
| 未实现 | 49 | 49 | 0 |
| 合计 | 142 | 142 | 0 改判 |

**0 改判、0 降级**：逐行重核后，91 已实现行的可运行证据全部闭合、49 未实现是既有诚实判定（非「证不出来却标已实现」）、2 待依赖三条件满足（见 §4）。改的是**失效指针**：68 处 `labels.js` 行号锚点（34 行 `loc`）+ 2 处 `ev` 测试行号锚点（seq272），共 **70 处 / 35 行**（改前快照 vs 当前逐字段 diff：status 改动 0 行、depends 改动 0 行）。

- 全表 315 行状态未变（`verify-batch-table.mjs B04`：已实现 98 / 未实现 214 / 待依赖 3，与改前一致）。
- 改前基线：`fill.json` 316878 B / sha `ed7c141f…`、`rule-table.md` 868066 B / sha `8d0dbe86…`、候选哈希 `TOTAL_BYTES=645394 FILES=83 MISSING=0`（`srfixhash3.cjs`）。

## §2 M3 56 行逐行表

| seq | 状态 | 实现位置 | 可运行证据（用例名/命令+输出） | 本次改动 |
|---|---|---|---|---|
| 134 | 已实现 | src/web/dashboard/RuntimePage.vue data-testid="runt… | 「134 runtimeView：调度状态计数来自 …」等3例 | 无 |
| 212 | 已实现 | src/web/dashboard/PortMonitorPage.vue data-testid="… | 「212/215/213 GET /api/dash…」等3例 | 无 |
| 213 | 已实现 | src/web/dashboard/PortCard.vue data-testid="port-ca… | 「213 端口状态推导：冷却 > 运行中 > 空闲 …」等3例 | 无 |
| 214 | 已实现 | src/web/dashboard/PortCard.vue .pc ＋ src/web/dashbo… | 「213/216/240 八张 Pixiv 候选口独…」等2例；命令+输出 m3-e2e.txt | 无 |
| 215 | 已实现 | src/web/dashboard/PortCard.vue data-testid="port-ca… | 「215（PT03=C）端口视图全集：不可证字段如实…」等3例 | 无 |
| 216 | 已实现 | src/web/dashboard/PortMonitorPage.vue | 「213/216/240 八张 Pixiv 候选口独…」等1例；命令+输出 m3-e2e.txt | 无 |
| 217 | 已实现 | src/web/dashboard/PortCard.vue .pc__head | 「217/223/231/255 标题栏原位展开：上…」等1例；命令+输出 m3-e2e.txt | 无 |
| 218 | 已实现 | src/web/dashboard/PortMonitorPage.vue onCrawlChanged | 「218 crawl-changed 订阅链：bum…」等2例；命令+输出 m3-node.txt | 无 |
| 219 | 已实现 | src/web/dashboard/PortCard.vue data-testid="port-ca… | 「215（PT03=C）端口视图全集：不可证字段如实…」等1例；命令+输出 m3-node.txt | 无 |
| 220 | 已实现 | src/server/crawl/port-observer-query.js summarizeWi… | 「220/232 时间窗（PT09=C/PT15=A…」等2例；命令+输出 m3-node.txt | 无 |
| 221 | 已实现 | src/web/dashboard/PortCardDetail.vue data-testid="p… | 「221/222 本次运行累计：重启前历史（ts<r…」等3例 | 无 |
| 222 | 已实现 | src/server/crawl/port-observer-query.js deriveCoold… | 「222（PT08）冷却窗：末次 429＋Retry…」等1例；命令+输出 m3-node.txt | 无 |
| 223 | 已实现 | src/web/shell/store.js togglePortExpanded | 「217/223/231/255 标题栏原位展开：上…」等2例 | 无 |
| 224 | 已实现 | src/web/dashboard/PortCard.vue staleVisible/data-te… | 「215（PT03=C）端口视图全集：不可证字段如实…」等2例；命令+输出 m3-node.txt | 无 |
| 225 | 已实现 | src/web/dashboard/PortCard.vue <PortCardDetail v-if… | 「221/233 详情（真实服务）：详情在场＋本次运…」等2例；命令+输出 m3-e2e.txt | 无 |
| 226 | 已实现 | src/server/crawl/port-observer-query.js deriveFrequ… | 「226/229/230（NH01/NH03/NH0…」等1例；命令+输出 m3-node.txt | 无 |
| 227 | 已实现 | src/server/crawl/port-observer-query.js deriveState… | 「227（NH01=C）双状态独立：节点通＋Pixi…」等1例；命令+输出 m3-node.txt | 无 |
| 228 | 已实现 | src/web/dashboard/PortCardStatus.vue joinDualState | 「241/215 卡片三信息区与首层字段：状态、双事…」等1例；命令+输出 m3-e2e.txt | 无 |
| 229 | 已实现 | src/web/dashboard/PortCard.vue frequencyVisible | 「226/229/230（NH01/NH03/NH0…」等1例；命令+输出 m3-node.txt | 无 |
| 230 | 已实现 | src/web/dashboard/PortCard.vue recoveredVisible；src… | 「226/229/230（NH01/NH03/NH0…」等1例；命令+输出 m3-node.txt | 无 |
| 231 | 已实现 | src/web/shell/store.js togglePortExpanded | 「217/223/231/255 标题栏原位展开：上…」等2例 | 无 |
| 232 | 已实现 | src/web/dashboard/PortCard.vue zeroVisible/data-tes… | 「220/232 时间窗（PT09=C/PT15=A…」等3例 | 无 |
| 233 | 已实现 | src/web/dashboard/PortCardDetail.vue filteredEvents | 「221/233 详情事件列表：本次运行范围、倒序直…」等4例 | 无 |
| 234 | 已实现 | src/server/crawl/port-observer-query.js deriveLast4… | 「234（PT17=B）429 恢复提示与切换结果四…」等1例；命令+输出 m3-node.txt | 无 |
| 235 | 已实现 | src/web/dashboard/PortCardStatus.vue nodeText2 | 「241/215 卡片三信息区与首层字段：状态、双事…」等1例；命令+输出 m3-e2e.txt | 无 |
| 236 | 已实现 | src/server/crawl/port-observer-query.js classifySwi… | 「236（PT19=C）切换 L 级四级互斥：链证据…」等3例；命令+输出 m3-node.txt | 无 |
| 237 | 已实现 | src/web/dashboard/PortCard.vue switchText | 「236（PT19=C）切换 L 级四级互斥：链证据…」等2例；命令+输出 m3-node.txt | 无 |
| 238 | 已实现 | src/web/dashboard/PortCard.vue 负向 | 「246/238 脱敏与负向：错误摘要一行截断；页面…」等2例 | 无 |
| 239 | 已实现 | src/server/crawl/port-observer.js decideExitRegistr… | 「239 登记链①：可验证且无冲突＝setExitM…」等5例；命令+输出 m3-node.txt | 无 |
| 240 | 已实现 | src/web/dashboard/PortMonitorPage.vue | 「213/216/240 八张 Pixiv 候选口独…」等1例；命令+输出 m3-e2e.txt | 无 |
| 241 | 已实现 | src/web/dashboard/PortCard.vue 三信息区 pc__section | 「241/215 卡片三信息区与首层字段：状态、双事…」等1例；命令+输出 m3-e2e.txt | 无 |
| 242 | 已实现 | src/web/dashboard/PortMonitorPage.vue data-testid="… | 「247 其他来源分组：无逐口数据时一行紧凑空态，不…」等1例；命令+输出 m3-e2e.txt | 无 |
| 243 | 未实现 | 未交付：web 半区＋RS 出口均未建 | 本批无独立用例（去向 ["@M5"]） | 无 |
| 245 | 已实现 | src/web/dashboard/PortMonitorPage.vue @container | 「213/216/240 八张 Pixiv 候选口独…」等1例；命令+输出 m3-e2e.txt | 无 |
| 246 | 已实现 | src/web/dashboard/PortCard.vue .pc__error | 「246 脱敏收口：失败行只存错误类摘要，不含 Co…」等2例 | 无 |
| 247 | 已实现 | src/web/dashboard/PortMonitorPage.vue data-testid="… | 「247 其他来源分组：无逐口数据时一行紧凑空态，不…」等1例；命令+输出 m3-e2e.txt | 无 |
| 251 | 已实现 | src/web/dashboard/DashboardPage.vue cssVars | 「251 S04 视觉走 tokens（S04_FO…」等1例；命令+输出 m3-e2e.txt | 无 |
| 252 | 已实现 | src/web/dashboard/DashboardPage.vue 负向 | 「252/254/258 壳负向：无独立大标题/副说…」等1例；命令+输出 m3-e2e.txt | 无 |
| 254 | 已实现 | src/web/shell/AppBar.vue data-testid="dashboard-tog… | 「252/254/258 壳负向：无独立大标题/副说…」等1例；命令+输出 m3-e2e.txt | 无 |
| 255 | 已实现 | src/web/dashboard/PortCard.vue 负向 | 「217/223/231/255 标题栏原位展开：上…」等1例；命令+输出 m3-e2e.txt | 无 |
| 258 | 已实现 | src/web/dashboard/DashboardPage.vue/PortCard.vue 负向 | 「252/254/258 壳负向：无独立大标题/副说…」等1例；命令+输出 m3-e2e.txt | 无 |
| 263 | 已实现 | src/web/dashboard/RuntimePage.vue data-testid="runt… | 「134/263/268 运行状态视图：请求计数＋调…」等3例 | 无 |
| 268 | 已实现 | src/web/dashboard/RuntimePage.vue 独立内页 | 「268 内容归属：运行状态独立页承载缓存/调度健康…」等1例；命令+输出 m3-e2e.txt | 无 |
| 269 | 已实现 | src/web/dashboard/labels.js TABS | 「269/270/271 四内页正式名称与固定顺序：…」等1例；命令+输出 m3-e2e.txt | 无 |
| 270 | 已实现 | src/web/dashboard/DashboardTabs.vue | 「269/270/271 四内页正式名称与固定顺序：…」等1例；命令+输出 m3-e2e.txt | 无 |
| 271 | 已实现 | src/web/dashboard/DashboardTabs.vue data-testid="da… | 「269/270/271 四内页正式名称与固定顺序：…」等1例；命令+输出 m3-e2e.txt | 无 |
| 273 | 已实现 | src/web/shell/store.js portExpanded | 「273 跨内页展开记忆：切走再回保留展开卡；上限跨…」等2例 | 无 |
| 274 | 已实现 | src/web/dashboard/DashboardPage.vue saveScroll/rest… | 「274 四内页各自滚动记忆：切走再回恢复原位，不跳…」等2例 | 无 |
| 275 | 已实现 | src/web/shell/scroll-visibility.js scrollVisibility… | 「275 页签滚动显隐：下滑隐藏、上滑立即重现、页顶…」等1例；命令+输出 m3-e2e.txt | 无 |
| 276 | 已实现 | src/web/dashboard/DashboardPage.vue DEFAULT_TAB = '… | 命令+输出 m3-e2e.txt | 无 |
| 277 | 待依赖 | 已交付：src/web/shell/store.js portExpanded/dashboardSc… | 「273 跨内页展开记忆：切走再回保留展开卡；上限跨…」等3例 | 无 |
| 434 | 已实现 | src/web/dashboard/PortCard.vue .pc | 「434 端口卡保留各自独立边框与卡间距（非零间距连…」等1例；命令+输出 m3-e2e.txt | 无 |
| 1092 | 待依赖 | 已交付：src/web/shell/AppBar.vue data-testid="dashboard… | 「252/254/258 壳负向：无独立大标题/副说…」等2例 | 无 |
| 1100 | 已实现 | 负向与启动触发与 614 同一生产链 | 「614 已收录画师的新作品自动检查仅在应用启动时按…」等2例 | 无 |
| 1102 | 已实现 | 负向：顶栏与 S04 无统计导航/统计展示 | 「252/254/258 壳负向：无独立大标题/副说…」等2例 | 无 |
| 1108 | 未实现 | 已交付：负向半区——src/web/shell/AppBar.vue 无队列导航；src/web/sh… | 「252/254/258 壳负向：无独立大标题/副说…」等1例；命令+输出 m3-e2e.txt | 无 |

## §3 M4 86 行逐行表

| seq | 状态 | 实现位置 | 可运行证据（用例名/命令+输出） | 本次改动 |
|---|---|---|---|---|
| 131 | 已实现 | src/web/dashboard/TaskGroups.vue:108 / src/server/c… | 「131/260/132/286/208 左栏默认集…」等2例 | 无 |
| 132 | 已实现 | src/web/dashboard/TaskGroups.vue:47 / src/server/cr… | 「131/260/132/286/208 左栏默认集…」等2例 | 无 |
| 133 | 未实现 | src/server/crawl/task-view.js:28 / src/server/crawl… | 「133/244/249/262/299/313/3…」等1例；命令+输出 m4-node.txt | 无 |
| 135 | 未实现 | src/web/dashboard/labels.js:227 / src/web/dashboard… | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×3 |
| 136 | 未实现 | src/web/dashboard/labels.js:227 / src/web/dashboard… | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×3 |
| 137 | 未实现 | src/web/dashboard/labels.js:227 / src/web/dashboard… | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×3 |
| 138 | 未实现 | src/web/dashboard/labels.js:227 / src/web/dashboard… | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×3 |
| 139 | 未实现 | src/web/dashboard/labels.js:227 / src/web/dashboard… | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×3 |
| 140 | 未实现 | src/web/dashboard/labels.js:227 / src/web/dashboard… | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×3 |
| 141 | 未实现 | src/web/dashboard/labels.js:227 / src/web/dashboard… | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×3 |
| 142 | 未实现 | src/web/dashboard/labels.js:227 / src/web/dashboard… | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×3 |
| 201 | 未实现 | src/web/dashboard/labels.js:228 SOURCE_ID_LABEL | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×2 |
| 202 | 未实现 | src/web/dashboard/labels.js:228 SOURCE_ID_LABEL | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×2 |
| 203 | 未实现 | src/web/dashboard/labels.js:228 SOURCE_ID_LABEL | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×2 |
| 204 | 未实现 | src/web/dashboard/labels.js:228 SOURCE_ID_LABEL | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×2 |
| 206 | 未实现 | src/web/dashboard/labels.js:228 SOURCE_ID_LABEL | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×2 |
| 208 | 已实现 | src/web/dashboard/TaskGroups.vue:58 / src/web/dashb… | 「131/260/132/286/208 左栏默认集合」等2例 | 改 loc×2 |
| 209 | 未实现 | src/web/dashboard/labels.js:228 SOURCE_ID_LABEL | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×2 |
| 211 | 未实现 | src/web/dashboard/labels.js:228 SOURCE_ID_LABEL | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×2 |
| 244 | 未实现 | src/server/crawl/task-view.js:28 / src/server/crawl… | 「133/244/249/262/299/313/3…」等1例；命令+输出 m4-node.txt | 无 |
| 249 | 未实现 | src/server/crawl/task-view.js:28 / src/server/crawl… | 「133/244/249/262/299/313/3…」等1例；命令+输出 m4-node.txt | 无 |
| 250 | 已实现 | src/web/dashboard/DashboardPage.vue:39 / src/web/da… | 本批无独立用例（去向 @本批欠账） | 无 |
| 260 | 已实现 | src/web/dashboard/TaskGroups.vue:49 / src/server/cr… | 「131/260/132/286/208 左栏默认集…」等3例 | 无 |
| 261 | 未实现 | src/web/dashboard/labels.js:186 TASK_TERMS | 本批无独立用例（去向 ["@M4"]） | 改 loc×3 |
| 262 | 已实现 | src/web/dashboard/TaskSourceProgress.vue:27 / src/s… | 「290/262/292/293 来源进度：Y>P>…」等2例 | 无 |
| 264 | 未实现 | src/web/dashboard/labels.js:186 TASK_TERMS | 本批无独立用例（去向 ["@M4"]） | 改 loc×3 |
| 267 | 未实现 | src/web/dashboard/DashboardPage.vue:39 / DashboardT… | 「269/270/271 四内页正式名称与固定顺序：…」等1例；命令+输出 m4-node.txt | 无 |
| 272 | 已实现 | src/web/dashboard/TasksPage.vue:105—109 / src/web/s… | 「272 切走再返回任务页：恢复所选任务、搜索与筛选…」等6例 | 改 ev×2 |
| 278 | 已实现 | src/web/dashboard/TasksPage.vue:10 / src/web/dashbo… | 「278/279/280/281/282 宽屏双栏骨…」等3例 | 无 |
| 279 | 已实现 | src/web/dashboard/TasksPage.vue:22 / src/web/dashbo… | 「278/279/280/281/282 宽屏双栏骨…」等2例 | 无 |
| 280 | 已实现 | src/web/dashboard/TasksPage.vue:17 / src/web/dashbo… | 「278/279/280/281/282 宽屏双栏骨…」等1例 | 无 |
| 281 | 已实现 | src/web/dashboard/TasksPage.vue:176 / src/server/cr… | 「278/279/280/281/282 宽屏双栏骨…」等1例 | 无 |
| 282 | 已实现 | src/web/dashboard/TasksPage.vue:176 / src/server/cr… | 「278/279/280/281/282 宽屏双栏骨…」等3例 | 无 |
| 283 | 已实现 | src/web/dashboard/TasksPage.vue:38 / src/web/dashbo… | 「283 窄屏二级视图：先列表→点任务进详情→返回列…」等2例 | 无 |
| 284 | 未实现 | src/web/dashboard/task-state.js:12 DEFAULT_SPLIT_RA… | 「278/279/284 分栏比例：默认 35%，拖…」等1例；命令+输出 m4-node.txt | 无 |
| 285 | 未实现 | src/web/dashboard/task-state.js:12 DEFAULT_SPLIT_RA… | 本批无独立用例（去向 ["@M4"]） | 无 |
| 286 | 已实现 | src/web/dashboard/TaskGroups.vue:9 / src/web/shell/… | 「131/260/132/286/208 左栏默认集…」等1例 | 无 |
| 287 | 已实现 | src/web/dashboard/TaskDetail.vue:30 / src/web/dashb… | 「287/288/289/278 右侧主分组手风琴：…」等2例 | 无 |
| 288 | 已实现 | src/web/dashboard/TaskDetail.vue:137 / src/web/dash… | 「287/288/289/278 右侧主分组手风琴」等2例 | 无 |
| 289 | 已实现 | src/web/dashboard/TaskDetail.vue:39 / src/web/dashb… | 「287/288/289/278 右侧主分组手风琴」等2例 | 无 |
| 290 | 已实现 | src/web/dashboard/TaskSourceProgress.vue:70 / src/w… | 「290/262/292/293 来源进度：Y>P>…」等2例 | 无 |
| 291 | 未实现 | src/web/dashboard/task-state.js:8 SOURCE_PRIORITY | 「290/291/295 Y>P>D 异常优先：只认…」等1例；命令+输出 m4-node.txt | 无 |
| 292 | 已实现 | src/web/dashboard/TaskSourceProgress.vue:15 / task-… | 「290/262/292/293 来源进度」等2例 | 无 |
| 293 | 已实现 | src/web/dashboard/TaskSourceProgress.vue:15 / src/w… | 「290/262/292/293 来源进度」等2例 | 无 |
| 294 | 未实现 | src/web/dashboard/task-state.js:8 SOURCE_PRIORITY | 「294/295/308/309/310 运行中新可…」等1例；命令+输出 m4-node.txt | 无 |
| 295 | 未实现 | src/web/dashboard/task-state.js:8 SOURCE_PRIORITY | 「290/291/295 Y>P>D 异常优先：只认…」等1例；命令+输出 m4-node.txt | 无 |
| 296 | 未实现 | src/web/dashboard/task-state.js:8 SOURCE_PRIORITY | 本批无独立用例（去向 ["@M4"]） | 无 |
| 297 | 未实现 | src/web/dashboard/task-state.js:8 SOURCE_PRIORITY | 「297/298/311/312 切画师：新任务可信…」等1例；命令+输出 m4-node.txt | 无 |
| 298 | 未实现 | src/web/dashboard/task-state.js:8 SOURCE_PRIORITY | 「297/298/311/312 切画师：新任务可信…」等1例；命令+输出 m4-node.txt | 无 |
| 299 | 已实现 | src/web/dashboard/TaskFailureTimeline.vue:98 / src/… | 「299/300/306/308/309/310 失…」等2例 | 无 |
| 300 | 已实现 | src/web/dashboard/TaskFailureTimeline.vue:34 / src/… | 「299/300/306/308/309/310 失…」等2例 | 无 |
| 301 | 未实现 | src/web/dashboard/task-state.js:93 / labels.js:233 … | 「300—305/314/315/318 事件详情单…」等1例；命令+输出 m4-node.txt | 改 loc×1 |
| 302 | 未实现 | src/web/dashboard/task-state.js:93 / labels.js:233 … | 「300—305/314/315/318 事件详情单…」等1例；命令+输出 m4-node.txt | 改 loc×1 |
| 303 | 未实现 | src/web/dashboard/task-state.js:93 / labels.js:233 … | 「300—305/314/315/318 事件详情单…」等1例；命令+输出 m4-node.txt | 改 loc×1 |
| 304 | 未实现 | src/web/dashboard/task-state.js:93 / labels.js:233 … | 「300—305/314/315/318 事件详情单…」等1例；命令+输出 m4-node.txt | 改 loc×1 |
| 305 | 未实现 | src/web/dashboard/task-state.js:93 / labels.js:233 … | 「300—305/314/315/318 事件详情单…」等1例；命令+输出 m4-node.txt | 改 loc×1 |
| 306 | 已实现 | src/server/crawl/scheduler.js:94 / src/server/crawl… | 「306/308 同链失败→恢复：真库调度落链关联、…」等5例 | 无 |
| 307 | 未实现 | src/web/dashboard/task-state.js:93 / labels.js:233 … | 「292/293/306/307/308 来源次级单…」等1例；命令+输出 m4-node.txt | 改 loc×1 |
| 308 | 已实现 | src/web/dashboard/task-state.js:93—122 / src/web/da… | 「299/300/306/308/309/310 失…」等3例 | 无 |
| 309 | 已实现 | src/web/dashboard/TaskFailureTimeline.vue:52 / src/… | 「299/300/306/308/309/310 失…」等2例 | 无 |
| 310 | 已实现 | src/web/dashboard/TaskFailureTimeline.vue:52 / src/… | 「299/300/306/308/309/310 失…」等2例 | 无 |
| 311 | 未实现 | src/web/dashboard/task-state.js:93 / labels.js:233 … | 「297/298/311/312 切画师：新任务可信…」等1例；命令+输出 m4-node.txt | 改 loc×1 |
| 312 | 未实现 | src/web/dashboard/task-state.js:93 / labels.js:233 … | 「297/298/311/312 切画师：新任务可信…」等1例；命令+输出 m4-node.txt | 改 loc×1 |
| 313 | 已实现 | src/web/dashboard/TaskLastRound.vue:12 / src/server… | 「313/315/316/317/321/322/3…」等1例 | 无 |
| 314 | 未实现 | src/web/dashboard/task-state.js:143 / labels.js:228… | 「300—305/314/315/318 事件详情单…」等1例；命令+输出 m4-node.txt | 改 loc×2 |
| 315 | 已实现 | src/web/dashboard/TaskLastRound.vue:23 / src/web/da… | 「313/315/316/317/321/322/3…」等7例；命令+输出 m4-node.txt | 无 |
| 316 | 已实现 | src/web/dashboard/TaskLastRound.vue:33 / src/web/da… | 「313/315/316/317/321/322/3…」等2例 | 无 |
| 317 | 已实现 | src/web/dashboard/TaskLastRound.vue:33 / src/web/da… | 「313/315/316/317/321/322/3…」等2例 | 无 |
| 318 | 未实现 | src/web/dashboard/task-state.js:143 / labels.js:228… | 「300—305/314/315/318 事件详情单…」等1例；命令+输出 m4-node.txt | 改 loc×2 |
| 319 | 未实现 | src/web/dashboard/task-state.js:143 / labels.js:228… | 「313—319/331/332/333 最近一轮来…」等1例；命令+输出 m4-node.txt | 改 loc×2 |
| 321 | 已实现 | src/web/dashboard/TaskRoundSummary.vue:6 / src/web/… | 「313/315/316/317/321/322/3…」等1例 | 无 |
| 322 | 已实现 | src/web/dashboard/TaskRoundSummary.vue:11 / src/web… | 「313/315/316/317/321/322/3…」等2例 | 改 loc×1 |
| 323 | 未实现 | src/web/dashboard/task-state.js:169 / src/web/dashb… | 「321—325/336—339/432 整轮三固定…」等1例；命令+输出 m4-node.txt | 改 loc×2 |
| 324 | 未实现 | src/web/dashboard/task-state.js:169 / src/web/dashb… | 「321—325/336—339/432 整轮三固定…」等1例；命令+输出 m4-node.txt | 改 loc×2 |
| 325 | 已实现 | src/web/dashboard/TaskRoundSummary.vue:25 / src/web… | 「313/315/316/317/321/322/3…」等2例 | 改 loc×1 |
| 326 | 已实现 | src/web/dashboard/TaskHistory.vue:23 / src/server/c… | 「326/327/328/329/330 历史轮次：…」等2例 | 无 |
| 327 | 已实现 | src/web/dashboard/TaskHistory.vue:30 / src/web/dash… | 「326/327/328/329/330 历史轮次」等2例 | 无 |
| 328 | 已实现 | src/web/dashboard/TaskHistory.vue:40 / src/web/dash… | 「326/327/328/329/330 历史轮次」等2例 | 无 |
| 329 | 已实现 | src/web/dashboard/TaskHistory.vue:115 / src/web/das… | 「326/327/328/329/330 历史轮次」等2例 | 无 |
| 330 | 已实现 | src/web/dashboard/TaskHistory.vue:47 / src/web/dash… | 「326/327/328/329/330 历史轮次」等2例 | 无 |
| 432 | 已实现 | src/web/dashboard/TaskRoundSummary.vue:78 / src/web… | 「313/315/316/317/321/322/3…」等2例 | 无 |
| 433 | 未实现 | src/web/dashboard/labels.js:228 SOURCE_ID_LABEL | 本批无独立用例（去向 ["@B05/B06","@M4"]） | 改 loc×2 |
| 1015 | 未实现 | RuntimePage.vue | 本批无独立用例（去向 @本批欠账） | 无 |
| 1016 | 未实现 | RuntimePage.vue | 本批无独立用例（去向 @本批欠账） | 无 |
| 1017 | 未实现 | RuntimePage.vue | 本批无独立用例（去向 @本批欠账） | 无 |
| 1018 | 未实现 | RuntimePage.vue | 本批无独立用例（去向 @本批欠账） | 无 |

## §4 改判明细（逐行重核结论：0 改判）

判据见 §1。**没有任何一行被改判或降级**，因为逐行重核后证据链闭合。以下列出「曾疑似需改判、经核排除」的全部情形（诚实留痕，非为好看保留旧判定）：

1. **91 已实现行**：核对通道 = 全仓 `tests/` 全部 `test()/it()` 声明 **898 个标题**（unit 383 / integration 362 / e2e 153），而非仅 `node --test` 的 835 个 spec 标题。89 行用例名直接命中；`seq250` 严格匹配疑似「无任何可运行证据」，经去书名号模糊匹配命中 `tests/e2e/dashboard/dashboard-shell.spec.js:26`「250/276 首次进入与每次重开默认…」，且有 `m4-e2e.txt`（39 passed）命令+输出 → 证据成立，保留已实现。
2. **9 个「MISS」用例名** = 6 个嵌套书名号被 `[^」]+` 截断（去书名号后全部 HIT：`runtime-page.spec.js:14/27`、`dashboard-shell.spec.js:26`、`counters.test.js:131`）+ 3 个断言短语（`MP07=C`、`不含原图文件下载结果`、`失败/恢复各一顶层条目`、`不得合并失败/恢复` 系 ev 叙述引用的断言目标文字，非用例名）。前次 `fb-verify.mjs`/`fb-analyze.mjs` 已分类：ELLIPSIS 56 / LITERAL 7 / TRUNCATED_FRAGMENT 7 / GENUINE_MISSING 3，且 GENUINE_MISSING 亦为断言短语，无真实用例消失。
3. **45 行「未实现 + depends」**：`depends` 是跨批引用登记 / 去向指针（`BATCH_PLAN.md` L219「未实现并按本节三列做跨批引用登记」、L206「状态非空即算有归属，含未实现」），不是「待依赖依赖点」，不违反 §6.1 待依赖三条件（三条件约束的是 status=待依赖 行）。这些行 status 已是未实现，`plan`/`ev` 末尾写明去向（`@M4`/`@M5`/`@B05/B06`）→ 合法，保持。
4. **2 待依赖行（277、1092）**：`depends=["@M4"]` / `["@M4","@M5"]`，`loc` 写明「已交付到哪一步」（如 277 store.js 跨内页记忆唯一持有者 + 生产链），`ev` 有用例名命中（277 命中 3 例、1092 命中 2 例），三条件满足 → 保持待依赖。
5. **29 行「无 node-passing case」的已实现行**：均为 e2e-only 证据，全部有 `ev` 内「全文 `artifacts/B04/evidence/*.txt`」命令+输出（`m3-e2e.txt` / `m4-e2e.txt` 39 passed / `m3m4-srfix-r11-e2e.txt` 153 passed）。按 §1 口径「命令 + 实际输出」即成立，不降级。
6. **功能真的没落地的行**：本批无新发现。49 未实现行在 m3/m4-fillback 时即诚实登记为未交付 / 半区证据（如 `seq243` 未交付 web 半区＋RS 出口、`seq135` labels.js 仅定义词汇无指标承载），`plan` 写明归属去向，符合最高要求第 1 项第一段「未交付项有归属」。

## §5 指针修复明细

### §5.1 `loc` 的 68 处 `labels.js` 行号锚点（34 行）

依据：`BATCH_PLAN.md` L223-226（本批自有文件按 `文件:行` 写、行号随施工漂移须改对、`loc`/`ev` 不得冲突）。`labels.js` 是 M4 自有的 S04 状态短标签唯一出处，r1—r12 改码致常量行整体下移。项目自带权威校验器 `artifacts/B04/evidence/m4-anchor-scan.cjs`（默认扫 `fill.json`）改前报 **ANCHORS FAIL（68 个 bad）**，改后 **ANCHORS OK n=69**。

11 个符号的「旧行 → 真实行」映射（与 `m4-anchor-scan.cjs` 同口径）：

| 符号 | 旧行 | 真实行 | 偏移 |
|---|---|---|---|
| `SOURCE_LABELS` | 212 | 227 | +15 |
| `SOURCE_ID_LABEL` | 213 | 228 | +15 |
| `SOURCE_STATE_UNKNOWN` | 214 | 229 | +15 |
| `KPI_LABELS` | 224 | 238 | +14 |
| `SUMMARY_ROW_LABELS` | 229 | 243 | +14 |
| `CRAWL_DOWNLOAD_NOTE` | 254 | 269 | +15 |
| `crawlVsDownload` | 183 | 198 | +15 |
| `TASK_TERMS` | 171 | 186 | +15 |
| `TASK_SHORT_NOTE` | 179 | 194 | +15 |
| `TECH_TERM_NOTE` | 186 | 201 | +15 |
| `EVENT_KIND_LABELS` | 218 | 233 | +15 |

涉及 34 行 seq：135、136、137、138、139、140、141、142、201、202、203、204、206、208、209、211、261、264、301、302、303、304、305、307、311、312、314、318、319、322、323、324、325、433。

改法：按 `m4-anchor-scan.cjs` 锚点正则（`labels.js:N` `SYM` / 续接 `:N` `SYM`）定位，逐符号把 N 换成该符号真实定义行；full 37 处 + cont 31 处 = 68 处。`plan` 字段 0 处、`ev` 字段 0 处（不触碰禁改的 `plan`；ev 内 13 处 `:N` 是测试文件续接行号，最近文件名非 labels.js，不构成 labels 锚点，L226 不冲突）。改后 `POSTCHECK_BAD=0`、`m4-anchor-scan.cjs` PASS。

### §5.2 `ev` 的 2 处失效测试行号锚点（seq272）

依据：任务核对动作 2「引用文件行号失效的改正」。`IN_RANGE_CHECK` 改前 `over_eof=1`：seq272 ev 续接锚点 `:278` 指向 `tests/e2e/dashboard/task-page.spec.js`（当前 269 行）。系统扫全 142 行 ev 的 116 个测试锚点，仅 2 处指向非 `test()` 声明行：

| 原锚点 | 新锚点 | 用例名 | 依据 |
|---|---|---|---|
| `:278` | `:257` | 272 返回时任务已不可访问：如实提示不可用，不冒充成功 | `task-page.spec.js:257` 现为该 test() 声明行；原 278 超文件 269 行 |
| `:226` | `:205` | §5.4 深链 #/dashboard/task/:id 与 openTarget | `task-page.spec.js:205` 现为该 test() 声明行；原 226 落在别的用例体内（≤269 但语义错，r12 的「只验范围」盲点）|

改后 `EV_TEST_ANCHORS total=116 in_range_checked=116 BAD=0`、`IN_RANGE_CHECK over_eof=0`。

## §6 机检输出（命令 + 实际输出）

```
$ node --test
NODE_TEST_EXIT=0
ℹ tests 836
ℹ pass 835
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ duration_ms 14251.7264

$ Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000
GT20000_COUNT=0

$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B04
PASS BATCH-TABLE B04

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=801

$ node tools/export-batch-table.mjs B04
B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md

$ node D:/tmp/srfixhash3.cjs | tail -1
TOTAL_BYTES=645394 FILES=83 MISSING=0

$ node artifacts/B04/evidence/m4-anchor-scan.cjs   # 权威指针校验（附加）
scanned=69 anchors against src/web/dashboard/labels.js (159 symbols)
ANCHORS OK n=69

$ node D:/tmp/fb-byte-selfcheck.cjs   # 自检 1/2
BYTE_SELFCHECK orig_rows=315 cur_rows=315 scope=142 outside=173
  outside_changed=0 in_scope_changed=35
  orig_bytes=316878 cur_bytes=316878

$ node D:/tmp/fb-in-range-check.cjs   # 自检 2/2
IN_RANGE_CHECK checked=588 over_eof=0 unresolved=0 skipped_non_src_ref=0
```

- `fill.json` 316878 B / sha `f5cae06f…`；`rule-table.md` 868066 B / sha `fbe3fb00…`（字节守恒，行号 3 位→3 位）。改前 `fill.json` 快照 `D:/tmp/fb-fill-original.json` sha `ed7c141f…`。
- 候选集 83 件字节身份 `645394/83/0` 未变 → `src/`、`tests/` 未改，符合本单「记账环节不碰代码」。
- 只读探针/脚本均在 `D:/tmp/`（`fb-*.cjs`/`fb-*.mjs`），未写入仓库。

## §7 五项逐条表态（AGENTS.md 最高要求）

1. **功能完整**：142 行逐行重核状态/实现位置/可运行证据；91 已实现行全部有可运行证据（全仓 898 个 test/it 标题命中或命令+实际输出），49 未实现行有归属去向，2 待依赖三条件满足；70 处失效指针改对，不丢 seq 覆盖。0 改判有逐行核对留痕（§4）。
2. **模块化**：本单只改账目（`fill.json` 的 `loc`/`ev`）与导出表（`rule-table.md`），未改产品代码、未新增源文件；`GT20000_COUNT=0`；领域/UI 依赖单向性不因记账变化。
3. **禁止补丁套补丁**：无覆写、无旁路、无兼容层、无后置迁移；`labels.js` 行号改对是「同一事实单一表示」的归位（L223-226），不是新增判定；未新建装修补文件。
4. **禁止给不存在的东西加判定、校验**：未新增公开面/校验分支/不可达分支；逐行判定只依据当前工作树里真实存在的 `文件:行` 与 test() 声明；`verify-readers.mjs` 零读者键 PASS。
5. **必须留下良好的修改空间**：`loc`/`ev`/`plan` 三处不矛盾（改后 `m4-anchor-scan.cjs` PASS、`EV_TEST_ANCHORS BAD=0`、`IN_RANGE_CHECK` 全绿）；同一事实单一表示；`rule-table.md` 只由 `export-batch-table.mjs B04` 重生成，未手改；改动集中在 35 行账目，未扩散。

M3M4 FILLBACK DONE 142=已实现91/待依赖2/未实现49
