SCOPED_REVIEW: PASS

# B10 M3 设置候选 · r6 熔断后增量复审

R5-01 已闭合。本轮无新增阻断，11 项全量基线红另列。

## 范围与候选

B10 seq 84、1079。复核 R5-01、本轮黑名单队列差异及直接消费者。派单指纹 `FILE=1221 BYTES=86986 SHA=3677c50d97839125d2be214461d5a0636a8de49ee609f380ece5d328ef59dd3a`。

## 核验证据

### 候选锁定与定向门禁

仓库与 `D:/tmp/b10m3r6-review` 隔离副本各自得到派单指纹。派单 `OK (11 lines)`。已核阅 r5 反例与 `artifacts/B10/m3/blacklist-order.md`，施工席 `uv_spawn` 未运行。本轮候选只改生产 `src/web/waterfall/BlacklistModal.vue` 和 `tests/e2e/waterfall/blacklist.spec.js`，五条新用例覆盖跨替换增删、两类写失败语义和剪贴板读取失败。

实际 `npm.cmd run build` 成功。26 个设置/相邻领域定向文件另加键位权威测试及任务路由组合面，共 **95 pass / 0 fail**（`directed-review.log`）。四校验器均通过，`PASS ZERO-READER keys=1743`，`CODE_COUNT=0`；`BlacklistModal.vue` 10,224 B，`blacklist.spec.js` 16,757 B。临时归属快照 `modules=434 missing=0 state=19`。Node 和 Chrome 均使用隔离 SQLite、回环端点和合成数据。

### R5-01 调用边界

`BlacklistModal.vue:144-155` 在用户增删时封存本次意图，串行任务组装请求时只合并此前发送失败的意图。`queued` 仅在 `:94-99` 投影界面并由该实例任务逐项出队。`:178-190` 在点剪贴板导入时占据队列位置，读取失败只跳过当次任务；PUT 成功后仅清除前序失败意图。移走名单编辑，增删、替换、复制、读面与成功通知共同失去调用目的。新增状态都归弹窗实例，无新增继承、模块级可变状态或公开导出。

`TopBar.vue:32-35,52` 是弹窗唯一生产挂载者，经公开 `onSaved` 调 `store.js:436` 的修订信号，`WaterfallPage.vue:199` 经修订观察重建过滤视图。抽屉和原过滤入口打开同一组件。弹窗仍通过 `task-routes.js:62-85` 的 PUT 和 PATCH 调用原存储服务，普通编辑在事务内并入当前名单，只有剪贴板明确替换使用 PUT。偏好包的事务合并、只读预览及同步通知路径均走原实现。

### R5-01 原反例与失败恢复

| 验证路径 | 实测结果 |
| --- | --- |
| r5 原序列 → r6 | 隔离 `review-r6-replay.spec.js:5` 沿用 r5 的真实点击、剪贴板读取和第一条 PATCH 延迟。r6 请求严格依次 `PATCH +first` → `PATCH +before_import` → `PUT replacement` → `PATCH +after_import`。最后一次 PATCH 非空，数据库与弹窗均为 `['replacement','after_import']`。日志 `R6_R5_REPLAY`。 |
| 添加、删除跨替换 | `tests/e2e/waterfall/blacklist.spec.js:223,240` 两项通过。替换后删除请求只含目标词，数据库与界面最终为 `['new']`。 |
| 失败增删与替换边界 | `blacklist.spec.js:254,267,295` 三项通过。替换成功使先前的失败意图作废；替换失败保留它们，下一次增删重发；一次网络层失败后能继续保存。 |
| 剪贴板等待与拒绝 | `blacklist.spec.js:281` 通过。独立 `review-r6-pending-clipboard.spec.js:33` 两项同时把后续添加、删除排在慢读取之后。读取成功时 HTTP 顺序为 PUT → PATCH 添加 → PATCH 删除，持久与界面为 `['replacement','new']`；读取被拒时仅发两条 PATCH，持久与界面为 `['new']`。日志 `R6_CLIPBOARD_TAIL`。 |
| 偏好包交错和实际调用方 | `84-preference-overlap.spec.js` **9 项通过**，包括黑名单导入先落库后添加和删除、键位和来源排序交错及冲突语义。`blacklist.spec.js:19,81,129` 三项通过，覆盖原读写、模态关闭后宿主仍重建以及普通增删串行结果。 |

隔离 Chrome 主跑 **21 pass / 0 fail**，涵盖 9 条黑名单仓库用例、9 条偏好包交错用例、1 条 r5 回放与 2 条独立慢剪贴板探针。核心复跑命令：

```powershell
node node_modules/@playwright/test/cli.js test --config review-chrome.config.mjs waterfall/blacklist 84-preference-overlap review-r6-replay review-r6-pending-clipboard --workers=1 --output=chrome-scoped-output
```

**R5-01 闭合**。请求意图属于入队操作，后发操作不会被早到任务的请求体取走。这轮检查覆盖同一弹窗中的增、删、剪贴板替换和失败路径。施工报告所列跨弹窗实例并发属于既有生命周期范围，本轮没有候选引入回归的实证。

独立对照在 r5 隔离副本复跑未改的 `review-r5-queue`，`queue-r5-confirm.log` 再现 `R5_QUEUE_LOST_EDIT`。真实数据库只有 `['replacement']`，第 2 个请求提前带 `after_import`、第 4 个请求体为空。r6 回放只更新期望，使用相同的真实点击与扣住第 1 条写请求的方式。

### 五项最高要求

| 判据 | 本轮结论 |
| --- | --- |
| 功能完整 | 锁定 R5-01 原反例闭合，扩展到加、删、权限失败、写失败、显式替换和偏好包交错的实测通过。 |
| 模块化 | 队列、失败暂存和待投影编辑由弹窗实例持有。宿主经公开 `onSaved` 消费成功通知，两条服务端写接口均有实际调用者，无新继承。 |
| 禁止补丁套补丁 | 共享意图表已移除，每条串行任务只带自己的编辑及前序失败项，由服务端同一事务合并。剪贴板仍用单一明确替换路径。 |
| 禁止给不存在的东西加判定 | 剪贴板读取失败和两类写失败均有可复跑反例，未发现新增无调用方公开面。 |
| 良好修改空间 | 待完成队列只用于显示未落库编辑，发送内容按当前明确动作和前序失败项生成，替换成功在同一队列边界清空前序失败项。 |

### 全量门禁与结论

`node --test --test-concurrency=2` 在隔离副本实测 **2,224 tests / 2,212 pass / 11 fail / 1 skip**，exit 1，日志 `full-node-control.log`。逐项对照 r5 与原 HEAD 输出得到 `BASELINE_MATCH=11 R5_FAILURE_SET_EQUAL=true NEW_GATE_FAILURES=0`。既有 11 项由 780、721、56、迁移清单、scope-gate 两项、SSE 声明边、29 与 720 三项构成。增量复审 PASS，R5-01 闭合，无新增阻断。项目全量 Node 的旧红另行保留，批次整体门禁仍为红。

仓库新增交付仅本报告。构建、探针、截图、日志和归属快照均留在隔离目录，仓库候选指纹收尾复验一致。未提交，未接生产，未用真实凭据。
