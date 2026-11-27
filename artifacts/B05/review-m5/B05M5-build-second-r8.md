B05M5_BUILD_REVIEW_SECOND: PASS 2

## §1 结论

PASS 2。R7-01 至 R7-04 均有本席红绿证据，实际增量与逐路径申报名单一致，未发现新增阻断。此次结论为二审增量通过。

本轮候选为 `src/`、`tests/` 571 个文件，排序清单 SHA-256 `0bcfcbf9ca01ecbb8a1cf6cbad86c257429362517fbe3f50a7d0dccba5376d72`。门禁脚本 11,652 B，SHA-256 `e7137b8aa7e8b3b89505c79ae189fbb43015c1c56c0b30300648aefb5cfee210`。

## §2 R7-01…R7-04 逐条

| 条目 | 结论与位置 | 本席实跑 |
|---|---|---|
| R7-01 | 闭合。`WaterfallPage.vue:167–176` 只注册和释放刷新回调，原卡片序列供应已删除。`similarity-session.js:137–154` 等待视图成功并通过当前范围判定之后，在 `:152` 唯一读取 `fact.reordered`。 | `689-document-reorder.test.js` 候选 5/5。仅把 `:152` 置为常量 `false` 后 2/5，正例和丢响应重试都实报 `false !== true`。另暂停真实会话的第一条视图应用，在其成功前强制断言读次数与通知次数均为 0。释放后记录读取时点 `[[1,"apply-1-success"],[2,"apply-2-success"]]`，退出 0。 |
| R7-02 | 闭合。真 HTTP 测试 `tests/integration/waterfall/689-reorder-ignore-page.test.js:60–92` 落库并读到轮级 `false`，把第 2 页 `[41]` 换为第 1 页 `[1…40]`。`:101–115` 调用真实会话，由 `similarity-session.js:173–175` 核证、`:152–154` 取值并提交。 | 指定文件 1/1。反例把 `:152` 置为常量 `true` 后 0/1，在通知断言实报 `true !== false`。另仅恢复 r7 已验字节的 `similarity-session.js` 和 `card-sequence.js`，同一用例也是 0/1，重现回顶误报。测试传入的旧 `sequenceOf` 是反证输入，结论由产品通知写出。 |
| R7-03 | 闭合。`similarity-session.js:58–82,169–175,190–194` 始终以事件或队列的 `roundId` 核证并传入对应 `fact`，`:208–217` 仅排完成事件。`baselines`、按画师的基线和缺基线分支均已删除。 | 独立挂起同画师轮 1 的核证，在此期间送轮 2 的开始／完成，故意把两个 SSE 旗标置成与核证结果相反，最后重放轮 1。实得通知 `[[1,true],[2,false]]`、共两次应用，每轮只读自己的事实。恢复 r7 字节后，现有并发用例 0/1。候选的缺 `reordered` 值用例为 `false`，无开始事件也可传出已核证的 `true`。 |
| R7-04 | 闭合。`run-e2e-1068.ps1:77–87,149–164` 的 stdout 只调度释放端口。`:178` 打印 runner 退出值。`:184–201` 拒绝缺报告，`:203–225` 从同一 JSON 取得统计、目标 spec 和 `errors`，`:225` 将 `$errorCount -ne 0` 并入唯一报告判决。 | 本席自建副本不改两条 spec，给 Playwright 加 `globalTeardown` 并在三例通过后主动抛错。同一注入令 r7 门禁实得 runner 1、JSON `errors` 非空、脚本 0，r8 实得 runner 1、`errors=1`、脚本 1。原样脚本正常退出 0。仅让 Playwright CLI 不写目标 JSON 时 runner 0、门禁 1。详见 §5。 |

聚焦 `node --test` 合跑新增分页集成及三个相关会话单测文件，`12 tests / 12 pass / 0 fail / EXIT=0`。前端变异经 `node:module.registerHooks` 在进程内装载。r7 源码取自经 SHA-256 核对的基线副本，仅用于反证。门禁反例在本席临时副本执行同字节脚本。
## §3 第二套事实

**未引入并存的第二个权威。** `rg -n 'orderChanged|reorderedOf|setWaterfallOrderChanged|waterfallUi\.orderChanged|payload\.reordered|sequenceProvider|provideSequence|baselines|card-sequence' src` 只命中 `cluster.js:128` 和 `runner.js:3,8,81`。前端旧读写与快照响应字段均无命中。`store.js`、`web/main.js` 与已验 r7 基线字节一致。

| 层 | `rg` 命中及核对结果 |
|---|---|
| 唯一判定 | `src/server/similarity/cluster.js:128` 定义比较，`runner.js:70–81` 的 `reorderedBy` 唯一生产调用，`wiring/similarity.js:55` 注入既有全序投影。 |
| 落库、事件 | `runner.js:131,135` 提供 `decide` 并发布本次已落库结果。`repository.js:301,305–309` 只有状态迁移事务写入 `similarity_round.reordered`，并返回同一布尔。 |
| 三条读面 | `repository.js:133–156,172–188` 的按轮、最新轮、完成游标补取均把该列解为布尔。`read.js:6–10` 和 `waterfall/routes.js:98,102,122` 只转交。 |
| 页面消费 | `similarity-api.js:5,12` 带上轮号或完成游标。会话核证后在 `similarity-session.js:152–154` 透传；SSE 自带旗标未参与消费判定。 |

本席以真 SQLite 和回环 HTTP 写出两个完成轮 `true/false`。实得 `LATEST 2 false`、`BY_ID 1 true`、`COMPLETED_SINCE [[1,true],[2,false]]`。用缺省生产 HTTP 客户端，再送旗标恰好相反的两个 SSE 事件，实际有按轮号 `1`、`2` 的 GET，通知仍是 `[[1,true],[2,false]]`，退出 0。真实排序、HTTP/SSE 及视图路由的四个既有用例文件再合跑 `9/9 / EXIT=0`。依 PLAYBOOK §3.9，前端序列比较文件、取值注入与缓存共同删除后，轮事实仍能独立覆盖通知。
## §4 增量资格四项

| 项 | 判定与证据 |
|---|---|
| I1 改动完备性 | 通过。将 r7 的原始列表恢复成 `path<TAB>SHA-256<TAB>bytes<LF>`，剔除两个明确的副本注入文件后，572 路径 SHA-256 为 `c60ab4876fde53c9a75c5fed0f0c447a09e56fcf744c228d6a1b136c3c67a00b`，与二审 r7 原记录相同。对当前逐项比对，新增 1、修改 8、删除 2，总计 11 个 `src/tests` 路径，逐路径与派单列举相等。门禁脚本另计，前后 SHA 分别为 `9ea0d302…e73b1a9`、`e7137b8a…5cfee210`。 |
| I2 红绿复现 | 通过。常量旗标、恢复旧页片比较、恢复旧并发消费、旧门禁全局抛错假绿，均有独立前后输出，见 §2／§5。 |
| I3 消费端反证 | 通过。三个轮读面都有实际 HTTP 读者及不同值对照。常量 `true` 使页片测试失败，常量 `false` 使真正重排的通知测试失败，反置 SSE 仍从核证 GET 读取。脚本只有门禁调用方消费退出状态，独立反例分别验证绿、运行级红和缺产物红。逐模块出料与消费见下表。 |
| I4 增量资格 | 通过。无额外路径。前端删比较、缓存及无生产读者的导出，保留实际通知布尔契约。`snapshot.js`、`view.js`、`wiring/similarity.js` 与 r7 比对均为仅注释变更，脚本只在唯一 JSON 判据中纳入 `errors`。 |

结构四条按本轮实际改动面复核。与逐文件验过字节的 r7 副本作新增行比较，`MARKERS=[]`，无新增 `extends`、模块级 `let/var` 或 `@state-holder`。归属快照 `stateHolders=[]`，新增状态持有者为 0。

| 模块／文件 | 接口、职责共同失效范围及状态 |
|---|---|
| `src/web/waterfall/similarity-session.js` | 根装配、SSE 和组件调用启动、事件及订阅面。移走完成事实消费，核证、重放、应用、游标和通知均失效。已删顺序读面及缓存，队列和游标仍归单会话。 |
| `src/web/waterfall/WaterfallPage.vue` | 移走瀑布流页面，分页、筛选、刷新与完成回顶均失效。实例持有 items、经既有接口提交视图。与会话只保留页面应用返回值。 |
| `src/server/waterfall/snapshot.js` | 由 view 使用公开工厂。移走文档冻结分页，`freeze/seek/anchorByCurrent` 共同失效。文档 Map 和编号归工厂。 |
| `src/server/waterfall/view.js` | 路由消费视图构建和翻页，移走浏览视图即失去这两项。存量的文件定位转发保持原样。本次仅改重排归属说明，既有 `clusterKey` 仍为实际被读的簇身份签名，未加状态。 |
| `src/server/wiring/similarity.js` | `main.js` 与真实域测试消费 `{ read, drive }`。移走相似域组装，两面共灭。维持单一排序投影输入与实例归属，本次仅更新说明。 |
| `tests/integration/waterfall/689-reorder-ignore-page.test.js` | 移走页片变化下的完成事实传递，真路由翻页、回顶和通知对照共同失效。运行器消费测试，库与服务器由用例持有。 |
| `tests/unit/waterfall/689-reorder-fact.test.js` | 移走本轮通知旗标契约，无参应用和通知值断言共同失效。状态限用例。 |
| `tests/unit/waterfall/similarity-session.test.js` | 移走会话完成消费，游标、范围、去重及载荷断言共同失效。状态限用例。 |
| `tests/unit/web/689-document-reorder.test.js` | 移走按轮透传，真假、晚到、丢响应和缺失值断言共同失效。可控 Promise 和通知记录由用例持有。 |
| `src/web/waterfall/card-sequence.js`、`tests/unit/web/689-card-sequence.test.js` | 旧前端比较和其专测同删，产品无回退、遗留 import 或共享状态。 |
| `artifacts/B05/m5/build/run-e2e-1068.ps1` | 移走 e2e 门禁，构建、运行、收尾及结果退出共同失效。调度日志、进程与 JSON 文件归本次运行，新增错误计数直接投影一次。 |
## §5 gate

| 检查 | 本席实跑 |
|---|---|
| `node --test` | 经候选清单核对的仓外仓根口径，`1198 tests / 1197 pass / 0 fail / 1 skipped / 0 cancelled`，退出 0。 |
| 体积 | 钩子扩展名 `>20000 B` 的 `CODE_COUNT=0`。`WaterfallPage.vue=19472 B`，`similarity-session.js=11878 B`，门禁脚本 `11652 B`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1095`，退出 0。 |
| `node tools/export-contract.mjs --out <临时文件>` | `SNAPSHOT modules=228 seq=29/30 missing=2 state=0`，`missing seq: 124,125`，退出 0。 |
| 原样 e2e | 仓外当前脚本 `vite exit: 0 / runner exit: 0 / expected=3 unexpected=0 skipped=0 flaky=0 errors=0 / EXIT=0`，JSON 中两个目标 spec 均存在。 |
| 本席注入 `globalTeardown` | 同一配置和用例，r7 为 `runner exit: 1 / expected=3 unexpected=0 / EXIT=0`，真实 JSON `errors` 含 `r8 independent global teardown after three passing tests`。r8 为 `runner exit: 1 / expected=3 unexpected=0 errors=1 / EXIT=1`，JSON 同样记录该错误。 |
| 本席注入缺 JSON | 仅对副本 Playwright CLI Node 进程取消 `PLAYWRIGHT_JSON_OUTPUT_NAME`。`runner exit: 0`，目标文件确实不存在，原门禁 `JSON report missing/unparsable / EXIT=1`。 |

## §6 观察项（非阻断）

- **O-01** 派单小标题的「9 路径＋1 脚本」与其逐路径名单的数量不一致。本席以名单核对，实得 **11 路径＋1 脚本**，无边界外改动。
- **O-02** 本机 CIM 查询返回 `0x80041003`。原脚本在本席仓外副本降级继续，正常、全局抛错和缺 JSON 均有独立退出码。全部运行避开了仓内构建产物。
