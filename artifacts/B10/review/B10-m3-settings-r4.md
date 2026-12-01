SCOPED_REVIEW: FAIL

# B10 M3 设置候选 · r4 熔断后增量复审

原 F02/F03 两条交错提交反例已通过，F04 保持闭合。三条阻断为键位伪冲突、黑名单同类覆盖及直接调用方新增门禁红。

## 范围与候选

B10 seq 84、1079。复核 F02、F03 的提交边界、本轮 Diff 与直接消费方，保留 F04 只读预览断言。派单指纹 `FILE=1220 BYTES=86907 SHA=cd60f59091540f8c96e59423a8eeb617db651486c60379e38a62791c6e1ae38e`。

## 逐项验证

### 隔离与定向实测

仓库和隔离副本 `D:/tmp/b10m3r4-review` 均实测 `FILE=1220 BYTES=86907 SHA=cd60f59091540f8c96e59423a8eeb617db651486c60379e38a62791c6e1ae38e`。派单校验 `OK (11 lines)`。已核阅 r3 审核、熔断分析、施工报告及范围声明。Sonnet `uv_spawn` 未自测，本轮用真实回环接口、隔离 SQLite 和实体 Chrome 实跑。候选生产 diff 六文件，测试新增两文件并修改八文件。其余临时探针与截图均不属于候选。

- `npm.cmd run build` 成功，`CODE_COUNT=0`，`SettingsDrawer.vue` 18,653 B，`84-preference-overlap.spec.js` 6,856 B。四校验器退出 0，其中 `PASS ZERO-READER keys=1747`。临时归属快照 `modules=434 missing=0 state=19`。
- `node --test --test-concurrency=2` 定向 26 个文件，**83 pass / 0 fail**。五条 `84-commit-boundary` 均通过。导入先落库时后到保存保留未提交动作和组，普通保存先落库时已勾选导入覆盖整项，未勾选保留本机且如实报冲突。真实重键、未知动作、非法来源组一并拒绝且库不变，无记录时从默认键位表合并。
- F04 保持闭合。`84-preference-preview-readonly.test.mjs` 只读连接预览成功且无行变更。`84-preference-apply-validates-once.test.mjs` 导入与直接保存各校验一次，写入失败整批回滚。`priority.js` 与 `preference-package.js` 本轮内容未改。

### 原 F02 与 F03 交错提交

- **F02 的 r3 来源排序反例已通过新断言。** `src/web/shell/settings-extension/SourcePrioritySection.vue:101-105,173-194` 按组提取编辑项，浏览器 PUT 仅含 `{image}`。`src/server/settings/routes.js:9-17,28-32` 在同一事务读当前三序、合并并交给排序域。导入先落库为 `X,Y,D,P` 后，释放修改图片组的 PUT，实库名称组仍为 `X,Y,D,P`。反向顺序也实测，普通保存先完成，用户明确勾选后导入覆盖整项，实库与界面三组一致。仓库 `84-preference-overlap.spec.js:100`、隔离 `review-r4-replay.spec.js` 与 `review-r4-extra.spec.js:20`。
- **F03 的 r3 键位覆盖反例已通过新断言。** `src/web/shell/SettingsDrawer.vue:368-380` 仅发送相较草稿基线改过的动作，`src/web/shell/hotkeys.js:63-76` 发 PATCH。`src/server/crawl/task-routes.js:74-82` 事务内读、合并、写，合并使用 `src/server/platform/ui-pref-catalog.js:126-132` 的当前表和既有整表校验。r3 同一按键流程捕获 `{changes:{'preview.close':'Q'}}`，晚到的保存后实库仍为下一张 N、关闭 Q。反向顺序的明确整项覆盖、保存在途继续编辑、未改列数和缓存零请求都通过。仓库 `84-preference-overlap.spec.js:43,65,83,126`。
- 实际消费者经全仓检索确认，`SettingsDrawer.vue:370` 是 `saveBindings` 唯一生产调用者，`SourcePrioritySection.vue:52,179` 是来源排序 PUT 唯一生产调用者。`src/server/http/routes.js:144` 经过 `dashboard-services.js:10`、`task-routes.js:89-98` 给 PATCH 装配同一实际 SQLite 连接。通用 `PUT /api/ui-prefs/:key` 仍服务其他偏好项，生产键位保存使用 PATCH。`514`、`515`、`516` 的直接保存、固定相对顺序及来源验收回归均绿。

### 本轮阻断

**R4-01 · FAIL，过期客户端状态产生伪冲突，阻断有效保存（REVIEW.md §1.2）。** `src/web/shell/SettingsDrawer.vue:368-380` 本轮移除了保存前读，改成调用增量 `saveBindings`。`src/web/shell/hotkeys.js:63-71` 仍先用 `{...current,...changes}` 判重，失败提前返回，使服务器当前值事务合并无法执行。隔离真实页面让导入后的**一次**键位 GET 返回 503，随后恢复 GET。有效导入已把下一张由 ArrowRight 改为 N，原占用键 ArrowRight 已释放。用户把关闭键改为 ArrowRight 并点击保存，r4 报「与同作用域其他动作冲突」，保存触发零 GET、零 PATCH。将同一动作增量提交实际 PATCH 路由，返回 200 且实库兼有 N 和 ArrowRight。完全相同的单次 503 然后恢复流程在 r3 经 GET + PUT 成功。证据 `tests/e2e/settings/review-r4-conflict-only.spec.js:5`、`conflict-r4.log` 和 `D:/tmp/b10m3r3-review/conflict-r3.log`，输出分别为 `UI conflict and 0 requests; identical PATCH=200` 与 `recovered GET + PUT accepted valid edit`。这是本轮删除保存前读取并保留基于旧生效表提前拒绝的直接回归。真实冲突被当前服务端拒绝且库不变的测试已经通过，伪冲突是独立阻断。

**R4-02 · FAIL，同类整块写回仍存在于黑名单增删（§1.2、§1.5，§4.3 同类补证）。** `SettingsDrawer.vue:23,286-289` 从正在应用偏好包的同一个抽屉打开实际黑名单组件。`BlacklistModal.vue:89-107,124-142` 打开时读取当前名单，添加或删除沿用旧 `this.list` 快照发整份 PUT。单窗口 Chrome 仅延迟应用请求的到达，让弹窗先载入 `['old']`，放行已勾选导入并等库变成 `['imported']`，然后在同一弹窗只添加 `mine`。实际 PUT 请求 `{value:['old','mine']}` 返回 200，库里 `imported` 消失。证据 `review-r4-extra.spec.js:72`、`chrome-review.log` 的 `R4_BLACKLIST`。弹窗文件与 r3 副本哈希一致。这是本轮施工声明明确要求「复现后纳入」的同类问题，实证满足条件，归 F02/F03 的写入单位大于编辑单位。同类排查须涵盖共用 `persist()` 的添加与删除，用户明确选择整份替换的剪贴板导入仍为独立意图。

### Chrome 结果与复跑位置

`D:/tmp/b10m3r4-review/chrome-review.log` 主跑 **49 passed**，其中 47 条验证预期行为，2 条专门断言复现上述阻断。仓库新 `84-preference-overlap` 五项全部通过，两个 r3 场景用原脚本操作顺序复跑，仅将提交方法和最终断言改为应保持已导入值。源排序两种写入次序与键位两种写入次序都核对了界面和实库。两次单项键位对照探针另外各 `1 passed`，用于确认回归。既有黑名单本地串行增删、失败继续保存用例通过，其覆盖面未包含与偏好包交错。

```powershell
node node_modules/@playwright/test/cli.js test --config review-chrome.config.mjs 84-preference-overlap review-r4-replay review-r4-extra --output=review-output
node node_modules/@playwright/test/cli.js test --config review-chrome.config.mjs review-r4-conflict-only --output=conflict-r4-output
```

在 r3 隔离目录用相同第二条命令和 `$env:REVIEW_SETTINGS_EXPECT_R3='1'` 对照。独立探针只暂停请求或模拟一次失败，所有实际导入、增量或名单保存均由真实回环应用路由处理。组合根 Chrome 的偏好导出、预览、取消、应用及恢复探针也保持通过。

### 全量门禁

`node --test --test-concurrency=2` 实测 **2,221 tests / 2,207 pass / 13 fail / 1 skip**，日志 `full-node-control.log`。12 项与 r1 同仓 HEAD 基线的失败名称一致。相较 r3 多出现的 720 读故障重试也有 HEAD 基线红记录。r4 唯一候选新增的全量断言失败如下。

**R4-03 · FAIL，直接调用方的路由清单门禁失配（§1.2）。** `src/server/crawl/task-routes.js:75-82` 新增生产 PATCH 端点，`tests/integration/crawl/task-routes.test.js:258-275` 的 `createTaskServices` 组合面仍精确期望四条，实测多出 `PATCH /api/ui-prefs/waterfall_hotkeys`。隔离在两个候选分别执行 `node --test --test-name-pattern '组合根装配面 createTaskServices' tests/integration/crawl/task-routes.test.js`，r4 exit 1，r3 exit 0。输出在 `task-routes-r4.log` 与 `D:/tmp/b10m3r3-review/task-routes-r3.log`。真实新端点已通过保存、拒绝与事务合并测试，这条红定位在直接调用方的覆盖清单。复审须锁定实际接口清单，保留原四条断言的精确性。

### 五项判据

| 判据 | 本轮结论 |
| --- | --- |
| 功能完整 | FAIL。F02/F03 原交错数据覆盖反例转绿，实际保存仍有 R4-01，黑名单同类 R4-02 已由单窗口真实路径复现，直接调用方新增 R4-03。 |
| 模块化 | 生产新增写入在既有路由和偏好域内，调用面公开且有实际消费者，未增加模块级可变状态或继承。状态登记与 r3 一致，20 KB 结果为零。 |
| 禁止补丁套补丁 | 已删除 r3 保存前读取和 `stale`。服务端当前值合并路径成立，但 R4-01 仍可在到达权威保存前由陈旧客户端状态提前判定。 |
| 禁止给不存在的东西加判定 | F04 单次作用域校验通过，真实冲突拒绝有证据。R4-01 实测旧表产生不存在的冲突。 |
| 良好修改空间 | F02/F03 的新提交单位缩至动作与组。黑名单增删的提交单位仍大于编辑单位，见 R4-02 同类。 |

r3 熔断后采用的事务内增量主路径实跑有效。后续复审锁 R4-01、R4-02、R4-03、本轮差异与直接消费者。候选指纹收尾复验一致。仓库仅写本报告，构建、日志、快照、截图和独立探针在隔离目录。未提交、未接生产、未用真实凭据。
