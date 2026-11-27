# B08 M3 二审 r2 整改交付

执行席已复现并复验 F02、F03、F04。逐项证据见下表。

| 阻断 | seq | 落点 | 可运行证据 |
|---|---|---|---|
| F02 | 810、1043 | `src/web/shell/similarity-notifications.js:98` | `810-a01-reconnect.test.js` 的 `F02_BASELINE_RETRY`。首次完成序分页失败后保留此前已核实的历史完成序。重连从 1 补取轮 2，后续重连不重复出卡。 |
| F03 | 1043、1054 | `src/web/shell/NotificationSidebar.vue:168`、`:188` | `1054-a01-run-fence.test.js` 复跑 `F03_DOUBLE_OPEN` 的快照未返回与首个快照失败两种情形。两者均重核 7/2，在新代际得到 `A01:7`。`F03_NOTIFICATION_REVISION` 断言多次修订合并为一次快照补读，B04 出卡。 |
| F04 | 105、1089、1054 | `src/web/shell/similarity-notifications.js:121`、`:126`、`:165` | `1054-similarity-restart.test.js` 的 `F04_REBUILD_RETRY` 让精确 GET 连续两次返回 503。已知轮号继续随重连重核，等待态红底 0，核实活动后红底 1。 |

## 原始探针复跑

从二审报告直接读取两段脚本，分别运行 SQLite 探针和 Vue/事件探针，后者额外按 `B08_M3_FIRST_SNAPSHOT_FAIL=1` 再运行一次。整改前复现空游标跳过轮 2、连续 open 丢卡、修订无补读及重建后假绿。新增 5 个针对性断言整改前全红，整改后通过。原探针关键输出如下。

```text
F02_BASELINE_RETRY {"cursors":[null,1,2,2],"cards":["A01:8"],"actual":"completed"}
F04_REBUILD_RETRY {"reads":[3,null,3,null,3],"shown":["running","running"],"afterReset":{"count":0,"state":"red"},"afterReconnect":{"count":1,"state":"red"},"actual":"running"}
F03_DOUBLE_OPEN {"runId":"new","roundReads":[[7,2]],"cards":["A01:7"]}
F03_NOTIFICATION_REVISION {"revision":4,"snapshotReadsBefore":4,"snapshotReadsAfter":5,"cards":["A01:7","B04:4"]}
```

设置首个快照失败后，F03 两项输出一致。定向回归也覆盖 r1 的 F01、F05 和运行身份双到达顺序。

## 门禁与记账

- `npm.cmd run build` 退出 0，729 个模块。
- 派单指定的串行定向回归 325 通过、0 失败、0 跳过。
- `CODE_COUNT=0`，服务端入口 19,430 B，前端 store 17,275 B。
- 四校验器末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=1733`。需求包核查为 `PASS_PACKAGE_CHECKS_ONLY`。
- `node tools/export-contract.mjs --seqs "105,810,1043,1089,1053,1054" --out artifacts/B08/m3/contract-snapshot.json` 输出 `modules=420 seq=190/6 missing=0 state=16`。
- `fill.json` 已刷新本轮移动的定位，B08 仍为 20 已实现、4 待依赖。生成对照表保留上一版，完整范围级任务事实及 A09 依赖仍按原归属登记。全仓门禁沿用此前登记，批次收口待独立复审及全仓门禁。

## 最高要求第 2—5 项执行席自证

2. **模块化**。完成水位与待核轮号随 A01 控制器实例保存，排队事件与修订补读随侧栏连接持有，调用继续通过现有轮次 GET、通知快照和 SSE 契约。零新增继承及模块级可变状态。
3. **单一权威实现**。首次分页失败取已核实的历史轮作水位，恢复仍调用既有完成序分页。重新握手沿用同一快照请求，精确读取仍经同一轮次入口。
4. **调用和判定**。继续使用现有导出和调用方。待核轮号直接服务实际重连重核，修订检测只在共用握手请求结束时决定是否补读。
5. **修改空间**。补取水位、活动轮重建和快照刷新分别留在原职责函数，徽标算法、卡片文案及排序继续使用既有入口。
