# B08 M3 施工交付

## 六条义务对照

| seq | 判定 | 实现位置 | 可运行证据与边界 |
|---:|---|---|---|
| 105 | 待依赖 @B05 | `similarity-badge.js:4`、`similarity-notifications.js:18`、`NotificationSidebar.vue:30` | `105-similarity-badge.test.js` 断言任务计数及红、绿、空，以及部分发布和残留不出绿。现有读面只覆盖已知轮。 |
| 810 | 已实现 | `stream-wiring.js:32`、`main.js:116`、`App.vue:36` | `810-similarity-background.test.js` 断言离开画师后仍接事件，并按画师与轮次重取后更新侧栏。 |
| 1043 | 已实现 | `similarity-notifications.js:26`、`NotificationSidebar.vue:163`、`notification-text.js:42` | `1043-similarity-entry.test.js` 断言同键合并、进度取自真实分组、两种完成文案、手动清理、重复事件与过期响应。 |
| 1053 | 待依赖 @B07/@B12 | `zone-registry.js:55`、`notification-model.js:43` | `1053-similarity-important-order.test.js` 断言 A01 进入固定顺序，A09 注入排序夹具。恢复模式的真实 A09 供方尚未接入。 |
| 1054 | 待依赖 @B05、@B07/@B12 | `NotificationSidebar.vue:183`、`similarity-notifications.js:99` | `1054-similarity-restart.test.js` 断言活跃轮重建、已完成历史不恢复、旧运行迟到响应不落入新运行。启动时未知的范围外任务与 A09 需供方。 |
| 1089 | 待依赖 @B05 | 与 105 同源 | `1089-similarity-badge-scope.test.js` 断言勾选变更及后台完成调用同一徽标判定。 |

## 供方边界

- [选择] 沿用单画师 GET，初始查询当前查看及勾选画师，按事件补充已知轮，重连核对已知运行轮。替代方案是引入范围级任务读面。现行 B05 读面返回单个轮次和已发布分组，范围级读面另由 @B05 承接。未查到轮次时按未知标红，数字只统计有事实支持的任务。取消或反复勾选只改变读范围。
- [选择] A01 接在应用级 F13 生命周期，复用 `waterfall-changed` 单条流。替代方案是在瀑布流组件接线，该订阅会随路由卸载。
- A09 的管理数据损坏处理由恢复模式提供。本次账目按 @B07/@B12 登记其 F13 接线，排序用例以夹具证实槽位。

## 门禁

- 初始红态见 `red.tap`，6 个 seq 测试文件均因交付模块尚未存在而失败。
- 施工定向回归见 `targeted-final.tap`，313 通过，0 失败。
- `npm.cmd run build` 退出 0，转换 729 个模块。Windows PowerShell 用 `npm.cmd` 调用同一 npm 构建命令。
- `node artifacts/B08/m3/browser-smoke.mjs` 通过。Chrome 使用临时数据库和真实轮次 GET，通过 EventSource 测试注入触发页面上的监听器。验证红底 1、离开瀑布流后实时绿底 0、重排文案、单条卡和手动清理。控制台与页面错误均为 0。截图 `a01-running.png`、`a01-completed-away.png`、`a01-cleared.png`。
- `node tools/export-batch-table.mjs B08` 输出 24 已判定、0 未判定。20 已实现、4 待依赖。
- 需求包校验 `PASS_PACKAGE_CHECKS_ONLY`。四校验器输出 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=1732`。
- `export-contract.mjs --seqs "105,810,1043,1089,1053,1054" --out artifacts/B08/m3/contract-snapshot.json` 输出 `missing=0 state=16`。
- 体积 `CODE_COUNT=0`。服务端入口 19,430 B，前端 store 17,275 B。
- 全量 `node --test --test-reporter=tap` 输出 2,122 条，2,110 通过、11 失败、1 跳过，详见 `full-final.tap`。在施工前 HEAD `d06f11cf9834` 的临时副本复现 9 条，涉及 780、56、迁移表清单、两条 scope-gate、29 和三条 720 尺寸用例，详见 `baseline-checks.tap`。其余两条为 721 换版及 798 同名碰撞后历史显示。四文件对照中 798 复跑通过，721 在当前工作树仍有一次失败、HEAD 本轮通过。全仓门禁待绿。
- 全量串行复跑见 `full-serial.tap`，2,112 通过、9 失败、1 跳过。9 个失败名与施工前 HEAD 复现的 9 条一致。721 和 798 在该轮通过。

本报告记录执行席交付。批次收口还需全仓门禁及独立全量审核。

## 最高要求第 2—5 项

2. 模块化。徽标函数只计算任务数和颜色，轮次控制器只维护 A01 读取与更新，会话模型继续负责条目生命周期，注册表共同提供固定位次。实例状态随侧栏或组合根创建，未增加模块级可变状态和继承。
3. 单一权威。轮次完成、重排和分组来自已有 B05 GET，重要区顺序取自现有通知注册表。SSE 负责触发核对。
4. 公开面。应用入口实际消费订阅、侧栏控制器与共享排序函数。未新增 A09 模拟生产卡和端点。
5. 修改空间。徽标判定、A01 文案、固定排序和会话合并各在原职责入口调整，105 与 1089 共享实现。
