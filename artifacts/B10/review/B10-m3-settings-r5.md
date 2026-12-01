SCOPED_REVIEW: FAIL

# B10 M3 设置候选 · r5 熔断后增量复审

R4-01、R4-02 原反例和 R4-03 已闭合。新增阻断 R5-01，剪贴板替换之后的黑名单编辑被前序队列任务消费。

## 范围与候选

B10 seq 84、1079。复核 R4-01、R4-02、R4-03、本轮差异与直接消费方。派单指纹 `FILE=1221 BYTES=86986 SHA=f44dae2f17804adfa7b5ec866987f961d6ae161bd02c730f2c83e5115bc071cc`。

## 核验证据

### 候选与隔离

仓库和独立副本 `D:/tmp/b10m3r5-review` 均实测派单指纹，派单 `OK (11 lines)`。已核对 r4 审核及本轮施工记录，后者的 `uv_spawn` 只说明施工席未自测。r4 → r5 实际生产改动四文件，候选测试新增一文件、修改五文件。施工记录写明当时 R4-03 尚红，本轮候选已另有六端点断言，结论以候选与实测为准。所有验证使用回环地址和隔离数据。

`npm.cmd run build` 成功。26 个定向文件之外另包含任务组合根及键位服务端权威用例，定向 Node 合计 **95 pass / 0 fail**。四校验器为 `PASS V1–V7`、`PASS SCHEDULE`、`PASS BATCH-TABLE B10`、`PASS ZERO-READER keys=1743`。`CODE_COUNT=0`，`BlacklistModal.vue` 9,727 B，`84-preference-overlap.spec.js` 10,116 B。归属快照 `modules=434 missing=0 state=19`，本轮无新增模块级可变状态。

### R4-01、R4-02、R4-03 原反例

- **R4-01 服务端权威**。`src/web/shell/hotkeys.js:61-77` 将增量送实际 PATCH，并消费服务端冲突理由。`src/server/platform/ui-pref-catalog.js:108-116,130-135` 以当前已存键位合并并验证。`84-hotkeys-server-authority.test.mjs:15` 与 `84-commit-boundary.test.mjs:115` 通过，涵盖旧表看似冲突的合法动作能够提交、真实重键返回 `duplicate_key`，拒绝时库和生效表保持。实际 Chrome 复跑另见下节。
- **R4-02 偏好包交错**。`src/web/waterfall/BlacklistModal.vue:144-164` 增删发动作差量，`src/server/crawl/task-routes.js:78-85` 在同一事务读、并、写，`src/server/platform/ui-pref-catalog.js:138-144` 并入当前名单。`84-commit-boundary.test.mjs:126` 通过，覆盖加、删和显式整份 PUT。原偏好包反例与删除场景的界面证据另见下节。剪贴板与普通增删的新增交错缺陷见 R5-01。
- **R4-03 组合根清单**。`tests/integration/crawl/task-routes.test.js:258-278` 实测 PASS。原四项精确顺序保留，追加键位和黑名单两个生产 PATCH，总计六项。`src/server/http/routes.js:144-152` 经 `crawl/dashboard-services.js:7-17`、`task-routes.js:91-100` 注入同一 SQLite 连接。`SettingsDrawer.vue:370` 是 `saveBindings` 唯一生产调用者，黑名单 UI 增删和剪贴板替换由 `BlacklistModal.vue:144-177` 触发。来源排序仍由 `SourcePrioritySection.vue:173-194` 发已编辑组，`settings/routes.js:9-17,28-32` 在事务中补当前组。
- **F02/F03 提交顺序与 F04**。`84-commit-boundary.test.mjs:61,76,85,95` 真实路由断言导入先落库保留未编辑单元，保存先落库时按勾选决定整项覆盖或保留本机，非法合并一并拒绝。`84-preference-preview-readonly.test.mjs` 和 `84-preference-apply-validates-once.test.mjs` 复测预览零写、校验一次及失败原子回滚。新增权限路径仍经当前值合并，`onPrefUpdated` 在组合根只消费日备保留数量，两个 PATCH 所写键由既有实际界面回执驱动刷新。

### R5-01 · FAIL · 有序写入丢失后发黑名单增删

类别为**增量意图越过显式替换边界**（`REVIEW.md §1.2、§1.5`）。`src/web/waterfall/BlacklistModal.vue:132-150` 让排队的增删在**执行时**读取共享的 `edits`。`:172-177` 把剪贴板整份替换排进同一链。较早的增删任务因此会携带用户在剪贴板替换之后点的动作，并在 `:137-141` 清除这些动作。PUT 再覆盖掉它们，真正排在 PUT 后面的增删已无动作可提交。

复现只用单窗口普通按钮和原生剪贴板。隔离 `review-r5-queue.spec.js:5` 仅扣住第一次 PATCH。用户依次添加 `first`、添加 `before_import`、点击从剪贴板导入 `replacement`、添加 `after_import`。确认剪贴板读取完成再点击最后一次添加。放行后真实 HTTP 请求及实库为：

1. `PATCH {changes:{add:['first'],remove:[]}}`
2. `PATCH {changes:{add:['before_import','after_import'],remove:[]}}`
3. `PUT {value:'replacement'}`
4. `PATCH {changes:{add:[],remove:[]}}` 返回 200。

最终实库与弹窗只有 `replacement`，明确在导入后添加的 `after_import` 消失，未显示保存失败。`queue-r5.log` 输出 `R5_QUEUE_LOST_EDIT` 和完整请求体。命令 `node node_modules/@playwright/test/cli.js test --config review-chrome.config.mjs review-r5-queue --workers=1 --output=queue-r5-output`。此 `1 passed` 表示缺陷复现。与本轮 diff 的联系是新增共用意图表及延迟快照；r4 的调用点把名单快照传入各自队列任务。本轮应按剪贴板整项替换前后的编辑边界核对添加、删除及失败重试。此问题属于本轮新交错路径，R4-02 的原偏好包整份覆盖另有独立证据。

### Chrome 原反例及直接联动实测

首组合运行在旧侧栏用例期间触发套件及清理的全局超时，日志 `chrome-review.log` 显示已过 11 条，41 条未运行，超时发生于测试外。随后单 worker 按范围隔离复跑 `chrome-scoped.log` 得 **37 pass / 0 fail**，另以 `chrome-direct.log` 复跑改键两个消费端及瀑布流不多选 **2 pass / 0 fail**。前次未完成用例未计入这 39 条。

- `review-r5-conflict-replay.spec.js:5` 沿用 r4 触发顺序。在偏好包写入 N 后恰好一次读得到 503，恢复传输，用户保存关闭键 ArrowRight。实际 PATCH 返回成功，关闭及下一张分别持久化为 ArrowRight、N。仓库 `84-preference-overlap.spec.js:100,130` 复测该场景与真实重键拒绝。R4-01 闭合。
- `review-r5-blacklist-replay.spec.js:20` 复现 r4 的弹窗先读 `old`、偏好包再落 `imported`、随后只添加 `mine` 顺序。请求只带 `mine` 增量，实库为 `['imported','mine']`。仓库 `84-preference-overlap.spec.js:161` 的添加及删除两例均通过，删除只影响目标词；普通失败继续保存与关闭后重建也通过。R4-02 原反例闭合。剪贴板替换与本地排队增删另有 R5-01。
- `84-preference-overlap.spec.js:43,65,178,204`、`review-r4-replay.spec.js:24,49` 复跑两个提交次序、未编辑组、动作与未改的单值。导入先到时普通保存只改变已编辑的单元，已选整项覆盖的导入后到时按包内整项落库。真实路由另测试未选择覆盖原样保留。`515-priority-save.spec.js` 与 `516-priority-input.spec.js` 复跑草稿保护、非法提交回滚和来源资格。R4-03 的六条精确清单已由定向 Node 实测关闭。

复跑入口：

```powershell
node node_modules/@playwright/test/cli.js test --config review-chrome.config.mjs 84-preference review-r4-replay review-r5-conflict-replay review-r5-blacklist-replay 515-priority-save 516-priority-input waterfall/blacklist --workers=1 --output=chrome-scoped-output
node --test tests/integration/settings/84-commit-boundary.test.mjs tests/integration/settings/84-preference-preview-readonly.test.mjs tests/integration/settings/84-preference-apply-validates-once.test.mjs tests/integration/crawl/task-routes.test.js tests/unit/web/hotkeys.test.js tests/unit/web/84-hotkeys-server-authority.test.mjs tests/unit/web/84-hotkeys-latest-read.test.mjs
```

### 五项判据

| 判据 | 本轮结果 |
| --- | --- |
| 功能完整 | FAIL。R4-01、R4-02 原反例和 R4-03 皆通过。R5-01 抹掉剪贴板导入之后的明确黑名单编辑，影响 seq 84 的设置边界与 seq 4 直接联动。 |
| 模块化 | 写入合并由既有偏好域提供，路由负责装配，名单队列为组件实例状态。实际读写方可达，无新增继承，20 KB 体积门禁通过。 |
| 禁止补丁套补丁 | 键位冲突权威收归服务端，旧本地预检已移除。名单明确替换走 PUT，增删走当前值事务合并的 PATCH。 |
| 禁止给不存在的东西加判定 | 原伪冲突闭合。F04 单次校验通过。R5-01 暴露无待提交意图的 PATCH，原因是后发意图被错误的前序任务消费。 |
| 良好修改空间 | FAIL。R5-01 的全队列共享意图跨越整项替换边界，使较早任务消费后续命令。复审锁这一根因、本轮差异和直接消费方。 |

### 全量门禁及最终范围

隔离副本完成 `node --test --test-concurrency=2`，**2,224 tests / 2,212 pass / 11 fail / 1 skip**，exit 1，见 `full-node-control.log`。逐条按测试名称对照 `D:/tmp/b10m3r1-head/baseline-full-node.log` 及 r4，实测 `BASELINE_MATCH=11 NEW_GATE_FAILURES=0 R4_ROUTE_GATE_RESOLVED=true`。基线项为 780、721、56、迁移清单、scope-gate 两项、SSE 声明边、29 和 720 三项。r4 的组合根清单新红在 r5 消失。R5-01 的真实缺陷由独立 Chrome 探针捕捉，现有全量 Node 无新增断言红。

本轮仅写本报告，测试、构建、截图和快照均留在 `D:/tmp/b10m3r5-review`，未提交、未接生产、未使用真实凭据。
