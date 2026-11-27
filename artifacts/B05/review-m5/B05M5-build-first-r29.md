# B05 M5 施工 · 一审增量 r29（r37＋r38 整改后）

判据原文：`artifacts/B05/m5-plan.md:685—692`（`m5/r9-reconstructed.md` 作废）。
范围：只判增量 `report-r37.md`（S-03 双关卡、G-01 成员重叠保号）、`report-r38.md`（N-04 页身份编码收口）；
r36a/r36b 已由 r28 `PASS 5 / FAIL 0` 判过，本轮不重判，只核「是否推翻 r28 已依据的行为」。

## §1 结论

B05M5_BUILD_REVIEW: PASS 3 / FAIL 0

S-03、G-01、N-04 三项闭合，探针可复现；结构四条通过；gate 全绿（`node --test` 1340／1339／0 fail／1 skip、
相似域 263／263、`COUNT=0`、四校验器 PASS），候选末态与派单冻结逐字节一致。

审核期间发生过一次并发写入（15:48:11 把 `similarity-session.js` 改为 19400 B／`c60e49b6…`，
删掉 N-02 的 `rows.sort` 行），15:57:00 又恢复为冻结字节；两段波动均已实测，见 §2。
末态复核（16:02 及收尾）稳定在 19450 B／`f91cab7b…`，判据以末态为准。

## §2 候选冻结复核（I4）

派单发出时冻结值与本席 15:41 首测逐项一致（长度、mtime、SHA-256 前 16 位全中）。

| 文件 | 冻结 | 首测 15:41 | 15:48 波动 | 末态 16:02＋收尾 | 判定 |
|---|---|---|---|---|---|
| `similarity-session.js` | 19450 B／`f91cab7b…`／15:23 | 一致 | 19400 B／`c60e49b6…`／15:48:11 | **一致（15:57:00）** | 已复原 |
| `cluster.js` | 6501 B／`807c48f1…`／15:22 | 一致 | 一致 | 一致 | 未变 |
| `repository.js` | 15424 B／`b3ec4feb…`／15:27 | 一致 | 一致 | 一致 | 未变 |
| `pairing.js` | 3771 B／`433fdcec…`／15:34 | 一致 | 一致 | 一致 | 未变 |
| `runner.js` | 7657 B／未改 | 一致 | 一致 | 一致 | 未变 |

15:48 波动的内容（`git diff --no-index` 冻结快照 ↔ 当时文件，全文件仅此一处）：

```text
@@ -88,7 +88,6 @@ export function createSimilaritySession({
       rows.push({ roundId, attempts: nextAttempts, phase });
-      rows.sort((a, b) => a.roundId - b.roundId);
     }
```

该波动使当时的全量 `node --test` 为 1340／1338／1 fail（`1041-slot-order` 红）。
归属核对：本席全部写操作只落在 `D:\tmp\b05m5-r29\`（镜像仓与探针），工作树产品文件从未被本席写入；
`similarity-session.js` 无硬链接（`fsutil hardlink list` 只列自身），镜像仓内同类变异均已还原且哈希仍为 `f91cab7b…`。
15:57 复原后 `rows.sort` 回位、`1041-slot-order` 2/2 绿、全量 0 fail；16:02 复量仍是冻结字节，此后无再变动。
按 I4「mtime 与哈希须复核」判：**末态一致，I4 通过**；波动本身记 §9 观察项（需主控查明写入来源）。

## §3 S-03（含探针输出）

原文 :692④「无挂载订阅者时定时器暂停、列表保留，下次 mount 的 flush 先在处理游标前调 `replayPending`」；
:689「`ok=false` 即把 `{roundId, attempts:0, phase:'view'}` 按同一升序追加到 `pendingRefresh[artistId]`」。
双关卡位置：`similarity-session.js:159—166`（timer 回调：先出 map，再判 `appliedSubscribers.size === 0`，
再以 `requireViewer:true` 入链）与 `:260`（链上执行时再判一次）。注销清理：`:358—366`（最后一位订阅者离开即清全部 timer，槽保留）。
两处判定时点不同（入链时 vs 上链执行时），队列可跨过注销时刻，不是同一不变量的重复校验。

探针（冻结字节，`node D:\tmp\b05m5-r29\s03a.mjs` 与 `s03bcd.mjs`）：

```text
{"case":"A-real-clock","untilUnmount":2,"afterInFlightGets":2}
{"case":"B-unmount-before-expiry","afterFail":{"gets":1,"timers":[5000]},"afterUnmount":{"timers":[]},"afterAdvance":{"gets":1,"notices":0,"timers":[]}}
{"case":"C-expiry-then-unmount","gets":2,"notices":0,"timers":[]}
{"case":"D-remount-replay","offPage":{"gets":1,"timers":[],"notices":0},"remount":{"gets":2,"applied":1,"notices":1}}
EXIT=0
```

- **到期前注销**（B）：首失败 1 次 GET、登记 5000 ms；注销后 `timers=[]`；推进 60 s 不再新增 GET、无通知。
- **到期后注销**（C，上轮 3 次 GET 的 `timer-dequeued-after-unmount`）：定时器回调已入链、随后注销、再放行在途 GET 返回未完成，GET 停在 **2**（上轮 3）。
- **A** 为 r15 §2 原文可复制反例原样复跑：`afterInFlightGets` 由 3 变 2。
- **D** 补证「列表保留」：离页期间槽未丢，回挂 flush 重放恰一次、通知恰一次。

S-03 闭合。r28 已依据的离页不排定时器、最后注销清 timer 两条（B、前两条用例）未因本轮改动退化。

## §4 G-01（含探针输出与两个边界）

原文 :685「`clusterId` 可在本轮簇集合解析、`clusterCount` 与当前集合大小一致」。
保号实现：`repository.js:47—98` `replaceClusters`——旧行按成员建 `oldIdByMember`（`:50—58`），
新簇按成员命中数产出 claim（`:62—70`），`count` 降序＋`oldId` 升序分配（`:71`），
`usedIds` 挡复用（`:75`），未命中者走无 id 的 INSERT（`:81—89`）。

探针（真 SQLite＋生产 runner，`node D:\tmp\b05m5-r29\g01a.mjs`）：

```text
{"case":"G01-expansion","before":[{"id":"c1","anchor":2,"members":[2,3]}],"after":[{"id":"c1","anchor":1,"members":[1,2,3]}],
 "groups":[{"clusterId":"c1","clusterCount":1},{"clusterId":"c1","clusterCount":1}],
 "idPreserved":true,"eventIdsResolvable":true,"countMatches":true}
EXIT=0
```

上轮同款场景（`before` 锚点 2、成员 `[2,3]`；`after` 扩员为 `[1,2,3]`、锚点变 1）现持久 id 仍为 `c1`，
不再是 `c2`；两条逐组事件的 `clusterId` 均在持久集合内、`clusterCount` 与 `listClusters` 集合大小一致。

两个边界（`node D:\tmp\b05m5-r29\g01b.mjs`、`g01c.mjs`）：

```text
{"case":"B1-tie-1hit-each","old":["c1","c2"],"after":[{"id":"c1","members":[1,3]},{"id":"c2","members":[2,4]}],"distinct":true,"noReuseConflict":true}
{"case":"B1b-tie-3claims","old":["c1","c2"],"after":[{"id":"c1","members":[1,3]},{"id":"c2","members":[4]},{"id":"c3","members":[2]}],"distinct":true,"newIds":["c3"]}
{"case":"B2-no-hit","old":["c1"],"after":["c2","c3"],"noReuse":true,"distinct":true}
{"case":"preserved-high-id","old":["c1","c2"],"after":[{"id":"c2","members":[3,4]},{"id":"c3","members":[5,6]}],"distinct":true,"preservedHigh":true,"noDuplicate":true}
{"dbIds":["c2","c3"]}
EXIT=0
```

- **① 命中数并列**（B1／B1b）：每个新簇对各旧 id 各命中 1 次时，`usedIds` 保证同一旧 id 只被一个 claim 认领，第三簇只能新增 `c3`；无重复 id、无同 id 双簇。
- **② 未命中任何旧簇**（B2）：只新增 `c2`、`c3`，不复用 `c1`。
- 追加一例（`preserved-high-id`）：保留高号 `c2` 同时新增簇，新簇得 `c3` 而非复用 `c2`，DB 行 id 唯一。

G-01 闭合。

## §5 N-04

判据：最高要求 5「同一事实不得在多处重复表示」；页身份编码只许 `cluster.js:8` 一处。

```text
> rg -n '\$\{[^}]*workId[^}]*\}' src/server/similarity
src/server/similarity\cluster.js:8:  return `${workId}|${pageKey ?? ''}`;
```

唯一命中 `cluster.js:8`。`pairing.js` 改后只组合：`:6` `import { clusterKey } from './cluster.js'`、
`:16—18` `pairKeyOf(left, right) = \`${clusterKey(left)}|${clusterKey(right)}\``（页对键是两页事实的组合，
分隔符只出现在页对键这一层，不是第三套页身份编码）、`:85` 成员键与 `:92` 复用判定均调 `clusterKey(pageIdOf(...))`。

残留核查：

```text
> rg -n 'pageKeyOf' src tests
src\server\preview\routes.js:13:function pageKeyOf(query) {
src\server\preview\routes.js:33:  ... pageKey: pageKeyOf(query)
```

`pairing.js` 的 `pageKeyOf` 已整删，测试与注释无残留引用；上列命中是 `preview` 域把 HTTP query 串
（`pageKey=` 参数解析，空串→null）转成参数值，产出的是 query 值而非页身份键，与 `clusterKey` 不同事实，
不属相似域页身份编码。`samePage`（`pairing.js:12—14`）只判布尔相等、不产编码，亦不合并。

语义等价（探针 `node D:\tmp\b05m5-r29\n04.mjs`：以旧编码重写 `planPairs` 作对照，逐输入比对）：

```text
{"case":1,"same":true,"pending":1,"reused":0}
{"case":2,"same":true,"pending":3,"reused":0}     // 同 workId 不同 pageKey
{"case":3,"same":true,"pending":0,"reused":1}     // 已完成事实复用
{"case":4,"same":true,"pending":2,"reused":1}     // 页对键反向输入
{"case":5,"same":true,"pending":0,"reused":0}     // 成员外事实不复用
{"distinctPages":true,"allSame":true}
EXIT=0
```

五种输入下新旧实现 `pending`／`reused` 逐项相同（同 `(workId, pageKey)` ⇒ 同 `clusterKey`），
且不同页不被塌缩成同键。N-04 闭合（`pairing.js` 哈希全程未变，未受 §2 波动影响）。

## §6 I1—I4 增量资格

- **I1 改动完备性。** 15:00 之后 `src/`＋`tests/` 变动恰 7 件：四件产品码
  （`cluster.js` 15:22、`similarity-session.js` 15:23→15:48、`repository.js` 15:27、`pairing.js` 15:34）
  与三件用例（`684-group-identity.test.js` 15:24、`688-s03-offpage-timer.test.js` 15:24、`pairing.test.js` 15:34）。
  与 r37／r38 申报的「四文件＋`pairing.test.js`」相比，多出 `684-group-identity`、`688-s03-offpage-timer`
  两件用例——两者都是 r37 自报的配套用例（报告 §C1／§C2 明列），非未申报产品改动。
  **但** `similarity-session.js` 在申报时段之后（15:48）被第三方再改一次，属未申报改动 → I4 FAIL。
- **I2 红→绿可复现**（镜像仓 `D:\tmp\b05m5-r29\repo`，产品字节与冻结候选同哈希；变异只在镜像内）：

```text
基线（四文件 14 条用例）      tests 14 / pass 14 / fail 0
删 rows.sort → 1041-slot-order   pass 1 / fail 1  ✖ 槽内升序的唯一权威是入槽排序
清空 oldIdByMember → 684-group-identity  pass 0 / fail 3（重入／增量／扩员全红）
删 timer 入口判 + 链上 requireViewer 判 → 688-s03-offpage-timer  pass 2 / fail 1  ✖ 到期回调先出队再注销
```

  三类各复现一次，恢复后逐条回绿；镜像内产品字节复核仍为冻结 SHA。
- **I3 消费端反证。** 删排序只让多槽队首次序回到到达序（`1041-slot-order` 第二条源码断言红）；
  清空成员索引使扩员后旧事件 id 无法在相同集合解析（三条用例红）；删双关卡使离页后多发第三次 GET（探针 A/C 由 2 变 3）。
- **I4 变更清单与资格。** 首测哈希与派单冻结逐项一致；15:48 出现一次非本席的并发改写
  （`similarity-session.js` 19450→19400 B，`f91cab7b…`→`c60e49b6…`，删 `rows.sort`），15:57 复原；
  末态与冻结逐字节一致（16:02 及收尾两次复量），`1041-slot-order` 与全量 gate 均绿。**I4 通过**（波动记 §9）。

## §7 结构四条

- **依赖方向**：`pairing → cluster`（`pairing.js:6`）与 `repository → {pairing, cluster}`（`repository.js:5—6`）
  单向；`cluster.js` 零 import（`rg -n '^import' src/server/similarity/cluster.js` 无输出），不成环。
  跨域只经 `../db.js` 的 `withTransaction`。
- **单一职责**：`repository.js` 15,424 B 只回答「相似域持久事实的唯一写面」——移走该问题，
  `replaceClusters`／`listClusters`／`materializeRunningClusters`／`completeRound`／页对落账全部一起失效；
  纯函数 `buildClusters`／`orderWithClusters`／`changedClusterOf` 留在 `cluster.js`，runner 只编排。
  `pairing.js` 3,771 B 只回答「哪些页对要比较」。未出现「还…还…顺手…」式输出。
- **无新增 `extends`**：`rg -n '\bextends\b' src/server/similarity src/web/waterfall/similarity-session.js` 无输出。
- **状态纪律**：`similarity-session.js` 模块级可变状态全在工厂闭包内（`pendingRefresh`、`refreshRetryTimers`、
  `consumedRounds`、`pendingCompletions`、`flushChains`、`appliedSubscribers`、`started`，`:32—38`），
  无模块顶层可变绑定；`repository.js` 新增状态只在事务内局部（`oldIdByMember`、`claims`、`usedIds`，`:50—77`）。
  本次无新增 `@state-holder` 豁免需求（`rg -n '@state-holder' src/` 在相似域无命中）。

## §8 gate

末态（冻结字节）复跑：

```text
> node --test
ℹ tests 1340 / pass 1339 / fail 0 / cancelled 0 / skipped 1 / todo 0
EXIT=0

> node --test "tests/unit/similarity/*.test.js" "tests/unit/waterfall/*.test.js" \
                 "tests/integration/similarity/*.test.js" "tests/integration/waterfall/*.test.js"
ℹ tests 263 / pass 263 / fail 0 / skipped 0

> node --test tests/unit/similarity/684-group-identity.test.js \
                tests/unit/waterfall/688-s03-offpage-timer.test.js \
                tests/unit/similarity/pairing.test.js
ℹ tests 12 / pass 12 / fail 0
```

15:48—15:57 波动期同一条全量为 1340／1338／1 fail（`1041-slot-order`），复原后复跑 0 fail（见 §2）。
`D:\tmp` 镜像仓同四目录曾为 262／1 fail，唯一失败是 `681 常量一致`——该用例按相对路径读
`artifacts/B05/m5/legacy-similarity-constants.json`，镜像仓无 `artifacts/`，属镜像环境缺失；
已在真实仓复跑 263／263 排除。

| 校验器 | 末行 | 退出 |
|---|---|---|
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 | 0 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） | 0 |
| `node tools/verify-batch-table.mjs B05` | PASS BATCH-TABLE B05 | 0 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=1193 | 0 |

四校验器 PASS；单文件 `>20000 B` **COUNT=0**；`pairing.js` 3,771 B；
`similarity-session.js` 19,450 B（＝冻结值，≪ 20 KB）。**gate 全绿。**

## §9 观察项（不阻断）

- `changedClusterOf` 注释（`cluster.js:112—114`）仍称「持久层簇 id 每次整体替换都会重发」，
  与 r37 后的成员保号事实不符；r15 §7 已挂账，属注释漂移，功能身份由 G-01 用例承担。
- `drainRefresh` 的 `'paused'` 返回值无消费者区分（r15 §4 已挂账），本轮未改。
- `pairing.test.js` 新增的 `685 页对键由 clusterKey 组合` 在旧实现下亦绿（r38 已自报），
  N-04 的收口证据是 `rg` 唯一命中而非该用例；后续若要行为级护栏，应断言「改 `clusterKey` 格式即同时改变页对键」。
- 本轮探针全部在 `D:\tmp\b05m5-r29\`，工作树只新增本报告；镜像仓的变异均已还原并复核哈希。
- **15:48 并发写入（不阻断本轮结论，但需主控查明）**：`similarity-session.js` 于 15:48:11 被改为
  19400 B／`c60e49b6…`（删 N-02 的 `rows.sort`），15:57:00 又恢复为 19450 B／`f91cab7b…`。
  本席未写工作树产品文件（无硬链接，写操作只在 `D:\tmp` 镜像）。若属执行席误改，建议连带确认
  是否还有其它文件被同一进程改动；本轮 15:00 后除该文件外无第二件产品码变动。
  该波动曾使全量 gate 短暂 1 fail，若后续再出现同类写入，应视为候选未冻结并按 I4 重判。


