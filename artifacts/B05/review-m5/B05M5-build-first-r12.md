B05M5_BUILD_REVIEW_FIRST: FAIL 2

## §1 结论

FAIL 2。B04 **未闭合**（通知取的是本次刷新写回之前的值）；N-01、N-02 闭合；e2e 门禁脚本在本机仍不可用（结转 B08，非本轮引入）。

| # | 阻断 | 一句话 | 最高要求 |
|---|---|---|---|
| 1 | B04 | `similarity-session.js:138` 在 `applyToViewers()`（`:139`）之前求值 `reorderedOf()`，而本次快照的 `reordered` 要到 `WaterfallPage.vue:324` 才写进 store；通知恒落后一拍。 | 1、5 |
| 2 | B08／gate | `run-e2e-1068.ps1`（7252 B／`4dca0a1d…`）绕开 CIM 后仍固定 `settled by: deadline` ＋ `no parsable JSON report` → EXIT=1；主控申报的 `settled by stats-complete` 在同一字节上不可复现。 | 1 |

### 阻断 1 · B04 未闭合

- **缺陷一句话**：完成通知的 `reordered` 在本次「完成→刷新→写回顺序事实」这条链的**写回之前**读取，所以文案描述的是上一次重建，不是本次重建；首屏 `init()` 写入 `false` 后，第一次真重排必报 `false`，下一次没重排反而可能报 `true`。
- **可复现步骤**：
  1. 仓外副本 `D:\tmp\b05m5-r12-20261121`（`src/tests` 与产品仓逐字节一致，`COPY_DIFFS=0`）放 `repro-order-real-store.mjs`：用产品 `src/web/shell/store.js` 的 `getWaterfallUi/setWaterfallOrderChanged`，按 `src/web/main.js:58` 同型注入 `reorderedOf: () => getWaterfallUi().orderChanged`，订阅者按 `WaterfallPage.applySimilarityCompletion` 同型在应用成功时写 `setWaterfallOrderChanged(true)`；首屏按 `init()` 先写 `false`，再送一条 `similarity-complete`。
  2. `node repro-order-real-store.mjs`。
  3. 对照读 `src/web/waterfall/similarity-session.js:138-139` 与 `src/web/waterfall/WaterfallPage.vue:322-324`。
- **期望 vs 实际**：本次刷新结果是「重排」，通知应为 `reordered=true`；实际：

```
{"notifiedReordered":false,"storeAfterRefresh":true}
```

  反向亦然（`refreshSays=false`、上次残留 `true` 时通知报 `true`）：

```
{"label":"本次刷新重排=true","refreshSays":true,"seededOrderChanged":false,"notifiedReordered":false,"orderChangedAfter":true}
{"label":"本次刷新重排=false（上次残留 true）","refreshSays":false,"seededOrderChanged":true,"notifiedReordered":true,"orderChangedAfter":false}
```

- **对应最高要求**：1（GM-320「确实重排才提示」没有正确的可运行结果）；5（文档级事实由快照产出、经 store 传到会话，但读取点早于写入点，交接处没有同步点）。
- **缺口**：把 `detail` 求值移到 `await applyToViewers()` 之后（或让订阅回调返回本次快照的 `reordered`），并补一条「刷新写 true → 通知 true／刷新写 false 且上次残留 true → 通知 false」的用例。现有单测抓不到：`tests/unit/web/689-document-reorder.test.js:33-34` 注入的是常量函数，`:23-26` 的订阅者不写 store，故「读早于写」在夹具里不可见。

### 阻断 2 · 门禁脚本（B08，结转）

- **缺陷一句话**：脚本 `:83` 用 `--reporter=json`，`:92-99` 却要求在 runner 退出前读到 `stats`；Playwright 的 JSON 只在运行收尾时落盘，而 runner 又卡在 `Terminating the WebServer` 不退出（脚本 `:18-20` 自述），于是 `:109` 先杀 runner、`:113-115` 再去读一个从未生成的文件。
- **可复现步骤**：
  1. `powershell -NoProfile -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1`（原字节，SHA `4dca0a1dd23cf309a873b34da3b5f2113ad3db6e7e080a5ef52754bf1f7a32c7`）→ 在 `:49 Get-CimInstance` 处 `PermissionDenied / HRESULT 0x80041003`，`SCRIPT_EXIT=1`。
  2. 副本内只把 `Stop-StaleServers` 的 CIM 管道改成 no-op（保留 BOM，其余字节不动），再跑同一脚本。
  3. 另跑 `node node_modules/@playwright/test/cli.js test <两 spec> --reporter=list --workers=1` 看产品行为。
- **期望 vs 实际**：脚本应给出 `settled by: stats-complete` ＋ `expected=3 unexpected=0` ＋ 退出 0；实际：

```
=== vite build ===
✓ built in 16.43s
=== vite exit: 0 ===
=== expected tests: 3 ===
=== playwright: 688-completion-rescroll + 1068-keep-position ===
=== settled by: deadline ===
=== summary: no parsable JSON report ===
SCRIPT_EXIT=1
```

  同时 `%TEMP%\r275-e2e-1068\results.json` 不存在；`e2e.out.log` 只到 `[3/3] …` 的启动行。list reporter 同两 spec 实测 `ok 1 / ok 2 / ok 3`（3/3 通过，`D:\tmp\b05m5-r12-e2e-list.log`），但进程在用例结束后不退出，4.5 分钟后仍需手动杀。即**产品行为 3/3 绿，门禁脚本无法给出判定**。
- **对应最高要求**：1（本批 gate 没有全绿的可运行证据；主控申报的 green 无法复现）。注：该项不是本轮整改引入，r5/r11 采信的是主控自述；本轮按同一字节复跑得到相反结果，按实际输出登记。

## §2 三条逐条

### B04 · 未闭合

| 判据抓法 | 结论 | 证据 |
|---|---|---|
| 实例级模式槽已删且无替代同型共享槽 | 成立 | `src/server/waterfall/view.js:52-58,71` 无 `currentStrict`；`rg -n "currentStrict|currentStrictOf" src tests` → 0 命中（EXIT=1）；`src/server/waterfall/snapshot.js` 无 `strict` 字段（`rg -n "strict"` EXIT=1）；`src/server/main.js:227-230` 只交 `repository`／`orderProjection`；`src/server/wiring/similarity.js:55` 直接用 `orderProjection.orderKeys` |
| `reordered` 由该文档快照自己前后可见序得出 | 成立 | `src/server/waterfall/snapshot.js:47-50`（同一 `viewId` 的 `existing.items` vs 本次 `sortedCards`）与 `:65`（随 `head()` 出料）；独立探针（真夹具＋真两域，与组合根同型）输出 `documentReordered {A:false,B:true}`、`roundReordered true`；把该行强制 `false` 后 `node --test tests/integration/waterfall/689-document-reorder.test.js` → `false !== true`（`:131`），还原后 SHA 一致 |
| 生产装配真接到通知文案 | **不成立** | `src/web/main.js:58` 注入 `reorderedOf: () => getWaterfallUi().orderChanged`；`WaterfallPage.vue:324` 在 `refreshView` 成功后才写；`similarity-session.js:138` 在 `:139 await applyToViewers()` 之前读。真实 store 复现：`{"notifiedReordered":false,"storeAfterRefresh":true}` |
| 轮级 `similarity_round.reordered` 已退出通知文案路径 | 成立 | `rg -n "fact\.reordered" src tests` → 0 命中（EXIT=1）；`similarity-session.js:138` 唯一来源是 `reorderedOf`；轮级字段仍在 SSE 载荷（`src/server/similarity/runner.js:135`）与读面（`repository.js:142/156/188`），属另一事实 |
| 文档级／轮级并存是否＝同一事实多处表示 | 否（粒度不同），但交接错位 | 独立复现分化：同一 `roundReordered=true` 下，lenient 文档 `[2,3,4]→[2,3,4]` 且 `reordered=false`，strict 文档 `[1,2,3,4]→[2,3,1,4]` 且 `reordered=true`（`D:\tmp` 探针输出；`689-document-reorder.test.js:111-136` 同结论）。两者不是同一事实；缺陷在把文档级事实交给通知时的读取时点 |

独立分化探针实跑输出：

```
{
  "before": { "A": ["2","3","4"], "B": ["1","2","3","4"] },
  "after":  { "A": ["2","3","4"], "B": ["2","3","1","4"] },
  "documentReordered": { "A": false, "B": true },
  "roundReordered": true, "roundStatus": "completed"
}
```

### N-01 · 闭合

- `src/server/waterfall/repository.js:13-16` 签名只剩 `{ db, gates, roundIds, libraryRepo, priority, crawlRepo }`，`versionsRepo/availabilityRepo/metadataRepo` 均直接调用工厂，无 `??` 左支。
- `rg -n -F 'createWaterfallRepository(' src tests` → 仅 `repository.js:13`（定义）与 `src/server/waterfall/domain.js:22`（唯一装配）；`domain.js:22-29` 不传这三个键。
- 与本轮基线的 diff 为纯删除：

```
-export function createWaterfallRepository({ db, gates, roundIds, libraryRepo, priority, crawlRepo, versions, availability, metadata }) {
-  const versionsRepo = versions ?? createVersions(db);
-  const availabilityRepo = availability ?? createAvailability(db);
-  const metadataRepo = metadata ?? createMetadata(db, { priority });
+export function createWaterfallRepository({ db, gates, roundIds, libraryRepo, priority, crawlRepo }) {
+  const versionsRepo = createVersions(db);
+  const availabilityRepo = createAvailability(db);
+  const metadataRepo = createMetadata(db, { priority });
```

### N-02 · 闭合

- `src/server/platform/works/metadata.js:17-20` 新增 `tagsOf`，存储列名与 `JSON.parse` 留在本域；`:63` 导出面为 `{ tagsOf, applyVisit, applyTagsFromVisit }`。
- `src/server/waterfall/repository.js:87-88` 只调 `metadataRepo.tagsOf(workId)`；`rg -n "tags_json" src/server/waterfall` → 0 命中；`rg -n "JSON\.parse" src/server/waterfall` 仅剩 `routes.js:24`（tag-cn 表）与 `prefs.js:99`（偏好解析），与 `work_meta` 无关。
- 独立变异（域内把 `SELECT *` 改成 `tags_json AS tags` 并让 `tagsOf` 读 `row.tags`，存储、夹具、序列化均不变）：`node --test tests/integration/waterfall/view.test.js` → `15/15 pass`，即瀑布流对存储字段名/序列化已无耦合；还原后 SHA 与产品仓一致（`121058161800584db521aac9a4f5c93c0411e999e7fc658c5f354502ca0958ef`）。

## §3 白名单外两点裁定

| 位置 | 实测差异 | 裁定 |
|---|---|---|
| `tests/integration/waterfall/routes.test.js:70` | 与 r11 副本逐行比对，**只多** `'reordered'` 一个键；断言仍是 `assert.deepEqual(Object.keys(head.json).sort(), [...])` 的精确键集（`:68-71`） | **可接受**。这是把精确键集收紧到新契约（GET/refresh 多出 `reordered`），不是放宽或删除断言 |
| `tests/unit/waterfall/similarity-session.test.js:21` | 与 r11 副本逐行比对，**只多** `reorderedOf: () => true,` 一行；`:35-36` 的 `notified[0].reordered === true` 与其它断言一字未改 | **可接受**。只换数据来源，断言意图不变；属派单「清理仍把 reordered 塞进 fetchRound 假事实」的同类 |

## §4 增量面结构四条

增量面＝相对 r11 基线的 21 个路径（ADDED=3／MODIFIED=18／DELETED=0，自建清单 571 文件，与申报一致；副本 `COPY_DIFFS=0`）。产品文件 11 个：

| 文件 | 职责共灭（移走该问题，哪些输出一起失效） | 状态 |
|---|---|---|
| `src/server/main.js` | 进程组合根；移除相似域对 `view` 的注入（`:227-230`），只传既有两个导出面 | 无新增模块级可变状态（存量 4 个 `let` 见 §7） |
| `src/server/platform/works/metadata.js` | `work_meta` 读投影 `tagsOf`＋写 `applyVisit/applyTagsFromVisit`；移走作品元数据，三者同灭 | 闭包内 `db` 注入，无模块级状态 |
| `src/server/waterfall/repository.js` | 瀑布流读模型；移走读模型，卡片/页/来源/预览/恢复/准入页全部同灭 | 全部调用级；`tagsOf` 为唯一跨域标签读口 |
| `src/server/waterfall/snapshot.js` | 冻结视图；`freeze/seek/anchorByCurrent` 与 `reordered` 同属「建立/替换本文档快照」，同灭 | `documents` Map 在工厂闭包内，`MAX_DOCUMENTS` 不可变 |
| `src/server/waterfall/view.js` | 读模型编排；移走编排，`buildView/seekPage` 同灭 | 已无实例级模式槽 |
| `src/server/wiring/similarity.js` | 相似域装配；`read` 与 `drive` 是唯一出口，`runner` 为域内构造物 | runner 存在性只在 `:29-62` 一处组装 |
| `src/web/main.js` | 前端启动/装配；移走启动，主题、绑定、会话、根实例一并失效 | 会话状态在 `bootstrap` 闭包；新增仅读口注入 |
| `src/web/shell/store.js` | 会话态持有者（豁免名单）；`waterfallUi` 字段同属该持有者 | 新增 `orderChanged` 只在此持有者内，写口 `:328-330` 唯一 |
| `src/web/waterfall/similarity-session.js` | 完成事实的一次性消费与视图应用；移走它，游标、重试、通知同灭 | 状态全在工厂闭包 |
| `src/web/waterfall/WaterfallPage.vue` | 瀑布流页面；首屏/刷新/跳页/锚点同属该页面 | 新增写口两处，均经 `setWaterfallOrderChanged` |
| `src/web/waterfall/view-anchor.js`（新增） | 只回答「视口顶部是哪个作品」；移走它，锚点求取整体失效，组件只剩转调 | 纯函数，零 import、零状态 |

- **依赖接口不依赖实现**：改动文件的直接消费方均只认导出函数——`createWaterfallDomain`→`repository/orderProjection/view`（`domain.js:22-45`），`createSimilarityDomain` 只取 `repository`＋`orderProjection`（`main.js:227-230`），`WaterfallPage`→`visibleAnchorWorkId` 单函数（`:84,298`），`repository`→`tagsOf` 单函数（`:88`）。无跨模块读写内部字段。
- **组合优先于继承**：11 个产品文件 `rg -n "extends"` → 0 命中；全部经工厂/注入装配。
- **状态纪律**：`rg -n "@state-holder" src` → 0 命中，与 `export-contract` 快照 `state=0` 一致；新增可变状态只有 `store.js` 内的 `waterfallUi.orderChanged`（豁免持有者，单写口＋既有读口）。
- **20 KB**：钩子扩展名 `CODE_COUNT=0`；`WaterfallPage.vue` 19801 B／405 行／最长行 133 字符／平均 35.8 字符，拆出 `view-anchor.js`（762 B）是净减 85 B 的功能拆分，不是压缩（最大行远低于任何压缩形态）。

## §5 是否引入新问题

1. **是，1 条**：B04 的时序缺陷是本轮整改引入的——改前 `detail` 取 `fact.reordered`（当时可取），改后换成 `reorderedOf?.()` 但求值点未随「先刷新、后取事实」的顺序移动（`similarity-session.js:138-139`）。
2. 除该条外，未发现本轮引入的新行为缺陷：全量 `node --test` 0 fail；N-01/N-02 的删除无第二实现或旁路；两个白名单外改动均为收紧/换源（§3）。
3. 门禁脚本失败是结转问题（B08），不是本轮改动造成；但它使本轮 gate 不能判绿（§6）。

## §6 gate 复核实际输出

全部在仓外副本 `D:\tmp\b05m5-r12-20261121`（`src/tests` 与产品仓逐字节一致）执行：

| 检查 | 本席实跑输出 |
|---|---|
| `node --test` | `tests 1197 / suites 0 / pass 1196 / fail 0 / cancelled 0 / skipped 1 / todo 0`，`EXIT=0`（`D:\tmp\b05m5-r12-node-test.log`） |
| 单文件体积 | 钩子扩展名扫 `src`、`tests`：`CODE_COUNT=0`；`WaterfallPage.vue=19801` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，EXIT=0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，EXIT=0 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，EXIT=0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1095`，EXIT=0 |
| `node tools/export-contract.mjs` | 末行 `SNAPSHOT modules=228 seq=29/30 missing=2 state=0 out=../b05m5-r12-contract.json`；下一行 `missing seq: 124,125`；`@state-holder` 0 命中，与 `state=0` 一致 |
| `run-e2e-1068.ps1`（原字节） | `:49 Get-CimInstance` → `PermissionDenied / HRESULT 0x80041003`，`SCRIPT_EXIT=1` |
| `run-e2e-1068.ps1`（仅 CIM 段 no-op） | `vite exit: 0`／`expected tests: 3`／`settled by: deadline`／`summary: no parsable JSON report`／`SCRIPT_EXIT=1`；`results.json` 未生成 |
| e2e 独立 list（同两 spec、`--workers=1`） | `ok 1`、`ok 2`、`ok 3`（3/3 通过），runner 用例结束后不退出（`D:\tmp\b05m5-r12-e2e-list.log`） |

## §7 观察项（非阻断）

1. **O-01** `src/web/main.js:55-62` 未注入 `notify`（注释称通知出口归 @B08）。即当前生产不会真的渲染 GM-320 文案；B04 只能核到「交给 notify 的 detail」。B08 接线后阻断 1 会立即变成用户可见的错报，故不因「暂无消费者」而降级。
2. **O-02** 派单称 `snapshot.js`「字节回到 r4 状态、不在增量面内」不属实：r4 字节为 5269 B／`1196c8ee…`，当前为 5767 B／`c3d1ebeb…`，且自建清单明确列为 MODIFIED。仅「无 `strict` 载荷字段」这半句属实（`rg -n "strict"` 0 命中）。
3. **O-03** `tests/unit/waterfall/similarity-session.test.js:14,34` 仍把 `reordered: true` 放进轮级假事实/事件，代码已不读；属死夹具字段，建议随下次改动清掉。
4. **O-04** `src/server/waterfall/view.js:67-69` 的 `locateRevealTarget` 仍是「资源管理器定位」的第二问题（存量，本轮未改）；不构成本轮增量违规，登记为后续单一职责候选信号。
5. **O-05** `src/server/main.js` 仍有 4 个模块级 `let`（`:55 authorization`、`:66 library`、`:108 recordFetcher`、`:116 portObserver`），无 `@state-holder` 登记；属存量组合根惰性接线（r9 已登记），`export-contract` 的 `state=0` 再次说明该快照不是模块级可变状态的完整清单。
6. **O-06** `WaterfallPage.vue` 19801 B，距 20 KB 上限仅 199 B；下一次在该文件加功能前需先按功能边界再拆一块。
7. **O-07** `view.buildView` 对「省略 strict」仍走 `strict ?? null`（不筛选），而轮级 `orderKeys` 缺省回落持久偏好（`order.js:20`）；真实客户端两处请求恒带 `strict`（`WaterfallPage.vue:192,311`），属已登记口径，非本轮新增。
