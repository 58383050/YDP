# D001—D006 缺口修复与验证

2026-12-14。依据 raw-grill-b1.md 的 effective_requirement 下标核对。D001 无缺口，D002—D006 共 8 条部分达成，未达成 0 条。下列结果限本轮代码与实测，未改验收矩阵、未发布、未重启生产服务。生产 SQLite 只以 DatabaseSync 的 readOnly 模式打开，并开启 PRAGMA query_only。测试写入限内存库、临时库。

## 逐条证据

|条目|根因与修复|红态与绿态|
|---|---|---|
|D002[4] · 525|异常退出恢复误用显式检索的定位行为。src/web/misc-search/artist-search.js:207 让会话内恢复只应用本地条件，保留原挂载和显式提交语义。|tests/unit/web/525-grill-run.test.mjs 的 D002 先收到定位 [8]，期望 []。修后同一命中恢复不滚动，显式提交仍定位 [8]。exception-filter.spec.js 覆盖手动与后台清零。|
|D003[0] · 525 / SUP-13|只在新网页初始化时清词，存活页面持有旧命中。src/web/shell/store.js:161–175 复用 runId 换代分支，src/web/artist-panel/ArtistPanel.vue:251–253 在换代时清会话并令在途结果过期。|525-grill-run 的 search 用例原为 ['old','old']，修后两项均空。同 runId 的通知更新不清搜索。|
|D003[3] · 525 / SUP-13|异常模式仍保存旧草稿。换代同时清 panelDraft，不触碰画师勾选、待办或数据库。|525-grill-run 的 exception 用例原能恢复 old，修后为空。tests/e2e/artist-panel/sup-13-restart-search-empty.spec.js:141–158 实际停启临时后端，同一标签页收到新通知快照后退出异常模式，两画师均可见、无旧 q 请求。随后重开页面，勾选、审核、抓取、下载、偏好快照相等。|
|D004[0] · 105|过去只读最大轮号和前端已知轮次。src/server/similarity/round-view.js:15–21 通过既有 listRunningRounds 按画师列出未完成的其他轮。src/web/shell/similarity-notifications.js:95 经原有 accept 归并，沿用轮号去重、代际和完成顺序。|tests/integration/similarity/105-grill-cold.test.mjs 在内存 SQLite 中建两旧活动轮、一新完成轮及另一画师。原返回绿色 0，修后重建为红色 2，逐轮完成后红色 1、绿色 0，取消勾选为空。|
|D004[1] · 105|读面原无 residual。017_similarity.sql 轮状态仅 running/completed。runner.js:139–146 在失败或未决页对仍存在时不提交完成。round-view.js:7 由每轮持久状态明确投影 residual，全部活动轮参与既有 badgeState。|同上用例核完整时序且冷启动期间无瞬时绿。tests/e2e/artist-panel/105-grill-badge.spec.js 使用临时真库读面接入 Chrome，真实 DOM 先为 1、rgb(255, 170, 174)，完成并重读后为 0、rgb(196, 255, 199)。该例由 Playwright 提供读面响应，生产样本另走下文 HTTP。|
|D005[4] · 330/332|生产历史样本缺 artists，不能据此推算旧成果。另实测单任务查询会为其他画师计算轮终切片。src/server/crawl/counters.js:204–226 仅整轮快照生成全部画师切片。工作区同步改动的 task-view.js:59–66、TaskHistory.vue:222 分开画师来源与整轮汇总。|tests/integration/crawl/330-grill-snapshot.test.mjs 先记录到无关作品 [5]，修后 []。临时 SQLite 从真实登记生成轮终快照，经 HTTP 核 Y 一件、低频 K 两件及作品 2/3 的记录、本画师 3 页 3 完整、整轮 4 页 4 完整、部分 0，读取前后持久表逐项相等。低频 K 为测试数据，未声称生产已接入。|
|D005[5] · 287–289|窄屏返回时销毁 TaskDetail，局部 openGroup 随之丢失。src/web/shell/store.js 的 taskUi.openGroup 与 setTaskOpenGroup 保存会话值，TaskDetail.vue:132–135 使用计算属性访问，保留原单开规则。|tests/e2e/dashboard/288-grill-narrow.spec.js 在 600×900 下原 aria-expanded 为 false，预期 true。修后同任务返回保留历史组，45 轮第 3 页为 5 条，浏览零写请求。task-sup.spec.js 另核多次往返、载荷不变。|
|D006[2] · 288/289|与上一条同根因。只继承主组类型，任务切换仍由 TaskHistory 重置内部轮次。TaskDetail.vue:157–162 初次挂载及更新均处理确证空历史。|同一窄屏用例从任务 1 第 3 页展开旧轮后改选 3，主组仍开，回第 1 页 20 条且无旧详情。主动收起后改选仍收起，确证空历史禁用且不在后续任务自动重开。|

## 阻塞复现与只读复核

原服务 127.0.0.1:3001，PID 32996。GET /api/dashboard/tasks 在 4.015 秒时收到 0 字节，后续 /api/health 3 秒仍超时。未停止或替换此进程。下列耗时在同机独立进程取得，不能外推原进程已经恢复。

1. 使用生产库和 createTaskServices，向 listVersions 注入对 createVersions(db).listByWork 的计数。修前列表 855 项，602 ms。任务 677、678 的 cardCount 均为 0，却各查询 3,250 次版本，分别耗时 131,308、140,247 ms。SQLite 查询计划显示 SCAN work_version。同步处理期间事件循环无法服务其他请求。这证明任务详情存在足以导致超时的阻塞点，未对在跑进程做堆栈采样，无法判定它当时唯一的阻塞来源。
2. 修后同一处理函数分别为 23、19 ms，版本读取均为 0。整轮关闭时仍生成全体切片。用 createHandler、createTaskServices 的两个 GET 及 createWaterfallRoutes 的相似轮 GET 在回环临时端口监听，fetch 限时 5 秒，读完整 JSON 后计时。第二次实测如下。

|GET|HTTP|毫秒|响应核对|
|---|---:|---:|---|
|/api/dashboard/tasks|200|79|855 条|
|/api/dashboard/tasks/677|200|34|任务 677|
|/api/dashboard/tasks/678|200|39|任务 678|
|/api/waterfall/similarity/round?artistId=582|200|4|轮 926，running，residual=true，其他活动轮 0|

## 门禁与复跑

- Node 相关集 280/280，0 fail、0 skip。补强 K 作品明细及跨画师整轮汇总后单跑 330-grill-snapshot 再过 1/1。非全仓测试。
- Vite 构建通过。Chrome 23/23，24.1 秒。构建、截图、服务端与数据目录在 D:/tmp/r275-b1-isolated，临时 Playwright 配置继承项目 Chrome 配置，15199 指向隔离服务。SUP-13 单独起同源临时实例，未用生产目录启动测试。
- 需求包 PASS_PACKAGE_CHECKS_ONLY，102 文件。verify-batch-plan 末行 PASS V1–V7，verify-schedule 末行 PASS SCHEDULE（55 项 / 1120 条 / 后发 19），verify-batch-table 对 B03/B04/B05/B08/B09 各 PASS，verify-readers 末行 PASS ZERO-READER keys=2205。
- 按 pre-commit 代码扩展名扫描 src、tests，CODE_COUNT=0，store.js 最后复核 19,912 B。export-contract --seqs 105,288,330,525 输出至临时目录，missing=0。工作区同时存在其他施工变更，运行结果针对当时共享候选，未回退他人的修改。

~~~powershell
node --test --test-concurrency=4 "tests/integration/crawl/*.test.*" "tests/integration/similarity/*.test.*" "tests/unit/web/*similarity*.test.*" "tests/unit/web/*a01*.test.*" "tests/unit/web/525*.test.*" tests/unit/web/task-state.test.js
node --test tests/integration/crawl/330-grill-snapshot.test.mjs
# 验证后已关闭临时服务。复跑时先在单独的 PowerShell 窗口执行下一行（不在工程根目录启动）
# Set-Location D:/tmp/r275-b1-isolated; $env:R275_PORT=15199; node src/server/main.js
$env:R275_E2E_WEB_ROOT='D:/tmp/r275-b1-isolated/dist/web'
$env:R275_E2E_SCREENSHOTS='D:/tmp/r275-b1-isolated/shots'
node node_modules/@playwright/test/cli.js test -c D:/tmp/r275-b1-isolated/pw.mjs 105-grill-badge 288-grill-narrow task-other-sources.spec task-sup.spec sup-13-restart-search-empty exception-filter.spec --workers=2 --timeout=45000
~~~

## 第 2—5 项自证

2. 模块化。搜索会话只负责检索和定位，store 持有运行期状态，详情只消费 getter/setter，轮读面聚合持久事实，通知模型负责归并，counters 负责统计范围。沿用既有装配和状态持有者，未新增继承、跨模块私有字段访问或模块级可变状态。代码体积门禁通过。
3. 禁止补丁套补丁。修改恢复、换代、读面、统计和分组原职责。沿用既有轮枚举与完成提交、统计口径、单开函数。无覆写、历史回填、迁移或旁路。
4. 禁止无对象判定。新增的 earlierActive、residual 和分组写入口均有生产消费方。空历史取真实 confirmedEmpty，缺历史数据不伪造。新增用例覆盖真缺口和实际调用。
5. 修改空间。同一换代信号供草稿和已挂载会话共用。宽窄屏只持一份主组状态，子轮次仍由历史组件管理。画师和整轮统计共用 metricsFor，单任务查询不复制整轮计算。

