SCOPED_REVIEW: FAIL

# B10 M3 设置候选 · r2 增量复审

F02、F03、F04 仍阻断。F01、F05、F06 和四条 r1 候选新增门禁红闭合。

## 范围与候选

B10 seq 84、86、502、1079。锁定 F01–F06、四条候选新增门禁红、本轮 Diff 与直接消费方。仓库实测 `FILE=1216 BYTES=86577 SHA=78a075f3d2d77353ea5176aeaa11999071fdc33206521575b67164e49eb090b6`，与派单一致。

## 验证记录

### 候选与运行隔离

已读 r1 审核、`settings-fix-r1.md`、`settings-fix-r2.md` 和整改范围登记。两份施工自测均因 `uv_spawn` 未运行。本次独立建 `D:/tmp/b10m3r2-review`，复验指纹完全相同，运行使用临时库和 localhost。与 r1 实测副本比较，生产 diff 为 15 文件（新增 shared 键位模块、恢复组件各一），候选测试 diff 为 8 文件（新增三文件）。原 r1 临时探针独立于仓库候选。

- 构建 `npm.cmd run build` 完成，743 modules。四条 r1 新增门禁文件合跑 17 pass / 0 fail。定向四 seq 加键位、主题、瀑布流偏好重启 42 pass / 0 fail。
- Chrome 32 pass，包括新增不完整键位拒绝、来源排序单次重读与失败重试、键位和显示/缓存草稿、应用在途关闭抽屉，以及两个沿用的真实后端探针。原数据管理进入零写、恢复只登记与手动重启后安全替换、来源排序保存和侧栏键鼠行为均实测。两份实库截图及日志均仅在隔离目录。
- `CODE_COUNT=0`。四校验器 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 19 后发）`、`PASS BATCH-TABLE B10`、`PASS ZERO-READER keys=1742`。临时归属快照 `modules=434 missing=0 state=18`。

### 已核清的 r1 项

| 项 | 复验 |
| --- | --- |
| F01 | 原不完整键位反例闭合。Chrome `84-preference-package.spec.js:115` 验证原生效值与库值均保持。`84-preference-consumer-contract.test.mjs` 验不完整、未知动作、同作用域重键、非法主题、严格值、列数以及合法记号规范化。`src/server/platform/ui-pref-catalog.js:79-113` 和 `src/web/shell/hotkeys.js:33-71` 共用纯键位判定。实际页面可选主题、严格值、原列数档位经 Chrome 和定向回归通过。 |
| F05 | `src/web/shell/PreferencePackagePanel.vue:82-86,165-175` 用组件自有代次和公开销毁钩子完成原检查。Chrome `84-preference-refresh.spec.js:191` 实测关闭抽屉后提交的主题照常生效。 |
| F06 | `src/web/settings/DataManagementPage.vue:11-15` 组合独立导入和恢复，两套操作的路径分别归 `ImportPanel.vue` 和 `BackupRestoreList.vue`。两份 502 Chrome、`502-restore-separation.test.mjs` 均通过。真实组合根恢复 POST 200，活库 901、902，用户手动重启后只留 901 且保留安全副本。 |
| 31 / 37 | 导出方法和可迁移键标识改名。原两份测试未修改，各自通过。 |
| 820 / 688 | 只登记真实设置请求出口。688 保留两类回顶和保位请求合同，且补两个严格模式调用点断言。原测试文件定向复测通过。 |

`86-no-reset-all` 三项、`1079-keep-and-forbidden` 四项均通过。Chrome 画师侧栏 7 项包括 Ctrl+A、Shift 范围、Ctrl 单项、逐项热键保存与图库不多选，502 四项均通过。严格值选择实际限定为现有界面的 `strict`、`lenient`，本次复核仅认现有消费口径和生效行为。

### 仍未闭合的项

**F02 · FAIL，来源排序重复导入的迟到响应使草稿回写旧值（REVIEW.md §1.2）。** 第一轮实测的单次导入和单次重读失败重试均已通过。本轮 `src/web/shell/settings-extension/SourcePrioritySection.vue:72-76,100-116` 增加按组重合并和 `behind`，但每次 `load` 的响应均能更新 `saved`、`draft` 并清掉 `behind`。当前 `:167-181` 随后直接提交该草稿。隔离 Chrome `review-r2-probes.spec.js:35` 保留图片组草稿，连续导入名称排序 `X,Y,D,P` 和 `Y,X,D,P`，只控制第一次 GET 的到达时序。第二次结果先显示且实库为 `Y,X,D,P`，释放第一次结果后界面回到 `X,Y,D,P`。用户保存唯一编辑的图片组，实库名称排序也回退为 `X,Y,D,P`。这仍是 F02 的未编辑组回写，迟到响应直接进入本轮新增的按组合并与 `behind` 清除路径。闭合证据须保留最新导入结果，过期读取不能满足保存前读取条件。

**F03 · FAIL，键位刷新失败后保存另一动作会覆盖新导入键位（§1.2）。** 正常 GET 时逐动作保留草稿已绿，缓存和显示偏好的草稿用例也通过。整改报告列出的重读失败分支在 Chrome `review-r2-probes.spec.js:12` 得到复现。仅把导入后 `/api/ui-prefs/waterfall_hotkeys` 的 GET 回成 503，实际应用和后续保存仍走真路由。预览下一张 N 已应用并入库，用户原先只改了关闭键 Q。界面仍显示 ArrowRight，点击保存，下一张被默默改回 ArrowRight，关闭键 Q 成功写入。`src/web/shell/hotkeys.js:33-37` 保持旧生效表，`SettingsDrawer.vue:239-243` 的新合并逻辑忽略读取结果，`:338-342` 把这份整表交给 `hotkeys.js:58-71`。属于本轮键位草稿合并和原 F03 的同一数据路径，有可达实证。闭合证据须覆盖重读失败时不会提交未编辑动作的陈旧值，并保留用户草稿供重试。

**F04 · FAIL，预览零写已闭合，同一应用事务内重复校验仍在（§1.4，第 4 项最高要求）。** `84-preference-preview-readonly.test.mjs` 与独立 `node review-r2-priority.mjs` 均通过只读连接验收，`PRAGMA query_only=ON` 下预览成功、`total_changes()` 无增加。应用时 `src/server/settings/preference-package.js:52-58,79-84,104-115` 先执行 `checkAll`，并将已检查的排序捕获到同一个同步事务内的写操作。`src/server/platform/priority.js:99-112,115-120` 在落盘前重复执行完整检查。隔离 SQLite 探针记录到同一次 `applyImport` 的活动来源查询两次，`db.isTransaction` 都为 `true`，调用栈分别为 `acceptableOrders` 和 `reorderAll`。检查至写入之间只会落盘 `ui_pref`，源资格和排序前置事实既无外部时序变化，也未经其他写者修改。校验函数已统一，r1 明确指出的重复判定尚未消除。闭合证据须兼有只读预览、原子写入与每次应用只校验一次，不以公开未验证的写入口替代。

两个 Chrome 探针命令 `node node_modules/@playwright/test/cli.js test --config review-chrome.config.mjs review-r2-probes --timeout=13000 --output=chrome-probes-output`。`chrome-probes.log` 的 `2 passed` 表示缺陷均复现。SQLite 调用栈在 `priority-probe.log`。三项均在锁定问题池内，未另列无关问题。

### 全量门禁与基线

`node --test --test-concurrency=2` 实测 2,212 tests / 2,201 pass / 10 fail / 1 skip，exit 1。失败名称逐项对照 r1 原 HEAD 日志 `D:/tmp/b10m3r1-head/baseline-full-node.log` 和 r1 候选日志 `D:/tmp/b10m3r1-1229/full-node-control.log`。十项都是旧红，分别为 780、56、迁移表清单、scope-gate 两项、SSE 导入关系、29 路径扫描和 720 三项。r1 基线的 721 及另一项 720 读故障在本次通过，未计作本轮修复。四条 r1 候选门禁红均消失，**本次全量无候选新增断言失败**。本轮全量输出无 r1 默认并发时的内存或分页文件失败。两个实测 Chrome 数据覆盖和一项重复校验是独立缺陷探针结果，当前全量用例未捕捉这三条路径。

### 五项判据与结论

| 判据 | 本轮结论 |
| --- | --- |
| 功能完整 | FAIL。F02/F03 两条可重现的未编辑值覆盖，影响 seq 84 及 1079 的保留义务。502 分区和恢复行为通过，86 的逐项设置保留及禁项通过。 |
| 模块化 | 本轮未见阻断。F05/F06 闭合。shared 键位校验为纯模块，消费方经导出调用。无新增继承、未登记模块级可变状态或超 20 KB 代码。 |
| 禁止补丁套补丁 | F04 的试写回滚已移除，排序规则合到 `checkAll` 的单一实现。合并导入与恢复业务各自有一条生产路径。 |
| 禁止给不存在的东西加判定 | FAIL。F04 同一事务同一输入重复检查。新增 `checkAll` 等接口有生产调用。 |
| 良好修改空间 | 本轮审查的分层和导出面未发现其他独立阻断，F02/F03/F04 仍须按根因收口。 |

本轮保留 F02、F03、F04；关闭 F01、F05、F06 和四条 r1 新增门禁红。构建、Chrome、探针、截图及 Node 输出保存在 `D:/tmp/b10m3r2-review`。本仓仅写本报告，提交、生产和真实凭据均未涉及。
