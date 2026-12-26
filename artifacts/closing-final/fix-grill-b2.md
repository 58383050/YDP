# D007—D012 修复与验证

原始核查 12 条部分达成，0 条未达成。条款下标从 0 开始。

## 逐条证据

|裁决|根因及修复|运行证据|
|---|---|---|

|D007[2]|TaskHistory.vue:175 同页直接返回，真正换页才清展开数组。|244-grill-history.spec.js、328-grill-page.test.mjs、329-grill-collapse.test.mjs|
|D008[2]|旧轮未取故障链。artist-results.js:4 按任务读取失败与恢复，TaskHistory.vue:31–68 保留在右栏自然流中。|330-grill-evidence.test.mjs 多画师用例、327-grill-details.spec.js|
|D008[3]|原来用画师数代替整轮。task-view.js:59–67 分离快照切片和顶层汇总，TaskHistory.vue:222 仅取后者。|330-grill-evidence.test.mjs 画师 3 页、整轮 91 页、部分作品未知，326-grill-order.test.mjs|
|D008[5]|只保存像素会丢失内容高度，节点脱离文档后还会读到 0。TasksPage.vue:210–264、TaskDetail.vue:118–166、TaskHistory.vue:139–163 按同一任务还原页号、展开项和低频子项，再应用滚动位置。|274-grill-tabs.spec.js、277-grill-reopen.spec.js 分别验证切页签和关闭重开，第二页展开 80、79、78，右栏恢复 650 像素。|
|D009[0]|快照计数缺作品和事件。round-read-repository.js:8、artist-results.js:39 关联同轮同画师的作品、来源 ID 和记录，主来源直接展开。|327-grill-details.spec.js、330-grill-evidence.test.mjs 的作品 11、PID 123、排除乙的 D 事件|
|D009[1]|engine.js:165–260、scheduler.js:112 在执行账号时写入已知来源。result-fields.js:16–65 展示真实时间、状态、逐 PID 页信息、作品登记与结算、故障链。|failure-stage.test.js 真实取数、封面、写入三类注入；330-result-fields.test.mjs 缺分子和缺分类断言|
|D009[2]|按有证据的来源集合分区，末尾三项只读整轮快照。缺快照不以画师数或跨站加和替代。|330-grill-evidence.test.mjs 多画师及损坏快照两例、327-grill-details.spec.js 整轮 678|
|D009[4]|复用 D007 同页判断，保留主动跨页和换任务重置。|244-grill-history.spec.js、task-page.spec.js、task-sup.spec.js、288-grill-narrow.spec.js|
|D010[2]|task-view.js:26–70 核对旧轮任务、作品、参与、快照和孤立关联。无法核实则提示异常，缺任务不造轮次，已证空才禁用。|330-grill-evidence.test.mjs 旧参与、仅快照、补回任务和坏 JSON；249-grill-unknown.spec.js、task-sup.spec.js SUP-03|
|D010[5]|有旧轮时沿用历史分组、倒序、20 轮分页、多开和来源直显。|326-grill-order.test.mjs 同刻倒序及同轮多任务，244-grill-history.spec.js、327-grill-details.spec.js|
|D011[1]|results.js:34–47 使用同一证据投影。ResultsArtistGroups.vue:46、114 和 result-fields.js:54 取代七项白名单，展示有效详情、基本详情、页信息、状态和异常。|330-grill-evidence.test.mjs 真 HTTP 批次响应，342-grill-results.spec.js 展开即见 37、40、4/5 和两类事件|
|D012[3]|翻页后沿用 D011 画师明细，不改变整批总览、搜索或分页策略。|342-grill-results.spec.js 第二页、366-grill-last-page.spec.js 第三页 5 人、results-paging.spec.js|

以上服务端路径相对 `src/server/crawl/`，视图路径相对 `src/web/dashboard/`。测试分别位于 `tests/integration/crawl/`、`tests/unit/web/` 和 `tests/e2e/dashboard/`。

## 验证

### 红态与复测

- 改前运行 `node --test tests/integration/crawl/330-grill-evidence.test.mjs`，3 项全红，分别缺 summary、错误确证为空、basicDetail 未定义。给 failure-stage.test.js 加来源断言后 12 过 1 失败。新增 330-result-fields.test.mjs 首跑 2 失败。
- 初始浏览器 5 例均失败，覆盖同页、切页签、历史证据、未知、成果页。首轮修复后 44/44。扩展到关闭整个 S04 后复现 650→0，44 过 1 失败。补齐位置采集并将场景按 seq 分文件后，最终 47/47。
- `node --test --test-concurrency=1 "tests/unit/crawl/**/*.test.*" "tests/integration/crawl/**/*.test.*" tests/unit/web/330-result-fields.test.mjs tests/unit/web/task-state.test.js tests/unit/web/results-format.test.js` 实得 279 tests / 279 pass / 0 fail / 0 skipped。
- 后补排序和开合边界单独跑 `node --test tests/integration/crawl/326-grill-order.test.mjs tests/unit/web/328-grill-page.test.mjs tests/unit/web/329-grill-collapse.test.mjs` 实得 3 pass / 0 fail。合计相关 Node 282 项，未宣称全仓测试。
- 浏览器在 `D:/tmp/b2-grill-1214` 的隔离副本使用本次 Vite 构建。原 15199 已占用，临时配置及副本中硬编码的测试地址换到 25784。R275_DATA_DIR、R275_LIBRARY_ROOT、截图及输出都在临时目录。运行 `node node_modules/@playwright/test/cli.js test --output=D:/tmp/b2-grill-1214/recheck --workers=1 244-grill 342-grill task-sup.spec task-page.spec task-other-sources.spec results-artist-groups.spec results-paging.spec 249-grill 274-grill 277-grill 288-grill-narrow 327-grill 366-grill`，实得 `47 passed (40.2s)`。浏览器以受控路由验证 UI，后端用内存 SQLite 和真实路由另测。临时服务已停止。未操作生产数据库，未更新生产构建。
- 门禁前后均通过。末轮 `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` 得 PASS_PACKAGE_CHECKS_ONLY。`node tools/verify-batch-plan.mjs` 得 PASS V1–V7，`node tools/verify-schedule.mjs` 得 PASS SCHEDULE（55 项 / 1120 条 / 后发 19），`node tools/verify-batch-table.mjs B04` 得 PASS BATCH-TABLE B04，`node tools/verify-readers.mjs` 得 PASS ZERO-READER keys=2206。另核 B03 通过。按项目代码后缀扫描 src、tests，`CODE_COUNT=0`。
- `node tools/export-contract.mjs --out D:/tmp/b2-grill-1214/contract.json --seqs 244,249,274,277,326-330,342,366` 得 `SNAPSHOT modules=537 seq=400/11 missing=0 state=33`。11 个目标 seq 均有文件名前缀。未修改终局矩阵。
- 工作区同期有其他任务改动。这里沿用主组会话态、逐 PID 页数投影和来源标签，未回退或认领这些并行改动。[选择] 旧失败无来源时按任务单列，恢复仅在同任务同链有来源依据时关联。按参与来源猜测会误归因。若所有独立痕迹都已消失，现有数据无法还原旧轮次。

## 第 2—5 项自证

2. **模块化**　来源证据由 artistResults 供历史及批次消费。移除证据展示时 result-fields 的指标行与记录行同时失效。滚动位置由组件方法与既有会话接口传递，WeakMap 随任务页实例销毁。无新增继承、模块级可变状态或超限代码。
3. **禁止补丁套补丁**　同页判断落在原 goPage，来源落在现有失败写者，历史与成果页共用读面。计数仍由 counters 或其历史快照提供，无迁移或覆写。
4. **禁止无对象判定**　新增读面、展示函数与位置接口均有调用者。空历史异常对应可复现的缺关联或损坏记录。缺数字保持未知，不补不存在的来源。
5. **修改空间**　两页复用字段和证据格式，来源顺序沿用 source-order，历史和画师分页仍分别维护。调整证据呈现无需分别修改两个页面的字段清单。
