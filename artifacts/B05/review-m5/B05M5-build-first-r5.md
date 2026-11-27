# B05 M5 施工 · 一审增量 r5

- 审核对象：`artifacts/B05/review-m5/B05M5-build-first-r4.md`（`FAIL 3`：R2-B03／R2-B05／R2-B06，
  附 N-01…N-04 四条根因）与本轮五份整改报告（`report-r5c.md`、`report-r5d1.md`、`report-r5d1b.md`、
  `report-r5d2.md`、`report-r5e.md`）。
- 范围：只判 r4 三条是否关闭、四条新风险（N-01 复发／第二套表示／结构约束／gate）是否成立；
  seq 全量不重做（一审 r1—r3 与二审全量 r1 已完成）。
- 方式：只读代码取证 ＋ 独立反证。三条链均**不抄报告**：`probe-r5d1.mjs` 自跑真实 `node src/server/main.js`
  子进程；B06 用真实 `dist/web` 打包 ＋ 真实 Chrome（仓外 `D:\tmp\b05m5r5\probe-b06.mjs`）复跑；
  文本断言用**变异实验**反证（改副本、不动产品文件）。
- 未改任何源码、未提交。唯一交付物：本文件。

## §1 结论

**B05M5_BUILD_REVIEW: FAIL 1**

r4 的三条生产断线**全部关闭**（B03／B05／B06 均有本轮自跑的真实进程／真实浏览器证据）。唯一阻断项是
**N-01 未整改完**：r4 判为阻断的「grep 源码文本型断言」仍在用例里，且经变异实验证明它无法区分
装配是否断线——删掉生产的勾选通知、把保位判定改成恒假分支，断言依然全绿。

## §2 三条逐条关闭表

| 编号 | 判定 | 依据（文件:行 或 命令＋实际输出） |
|---|---|---|
| **R2-B03**（682/684/688/689/1041/1068） | **关闭** | ①死接线已删：`rg -n "similarityRead" src/server/http/routes.js` → 0 命中（exit=1）；`src/server/http/routes.js:51` 只解构 `waterfallDomain`，`:100` `createWaterfallRoutes({ domain: waterfallDomain, … })`。②读面收敛为一条：`src/server/waterfall/domain.js:21` 归一 `similarityOf`，`:52-54` `get similarity() { return similarityOf(); }`；两条端点只读它——`src/server/waterfall/routes.js:95`、`:114` `const similarity = domain.similarity;`。③生产注入：`src/server/main.js:233` `similarityRead: () => similarityDomain.read`。④真实进程：`node artifacts/B05/m5/build/probe-r5d1.mjs` → `GET /api/waterfall/similarity/round?artistId=1 -> 200 OK`、`GET /api/waterfall/similarity/rounds?artistId=1&afterCompletedSeq=0 -> 200 OK`、`PROBE RESULT (after): PASS`（本轮自跑，非转抄） |
| **R2-B05**（683—687/689/1068） | **关闭（带观察 O-01）** | ①生产装配：`src/server/main.js:290` `const crawlWiring = createCrawlEngineWiring({…})`；`src/server/wiring/crawl-engine.js:18` `const engine = createEngine({…})`。②三链：恢复＝`main.js:354/358` `crawlWiring.engine.runTasks()`；进页＝`main.js:313` `crawlQueue: crawlWiring.rescanQueue` → wiring `:61-67` `submit` 内 `pump()`；结算＝`src/server/crawl/engine.js:174` `rounds.closeIfIdle` → `main.js:205` `onRoundClosed` → `similarityDrive.onRoundClosed`。③`artistOf` 候选口径：`src/server/waterfall/repository.js:133-138` 注释与实现同口径（读 `crawl_work`、`ORDER BY id LIMIT 1`、不限发布状态），唯一业务消费点 `src/server/similarity/admission.js:25`；`node --test tests/integration/waterfall/683-artist-of-crawl-work.test.js` → `tests 3 / pass 3 / fail 0`（本轮自跑）。④`pairs.similarity`：`wiring/crawl-engine.js:27-30` 恒返回 `{ok:false, reason:'cover_provider_pending'}`，`engine.js:93` 真实调用、`:107` 落 `similarityOk:false` 回执——`@B06` 未就位时如实不可用，无伪成功事实 |
| **R2-B06**（688/1041/1068） | **关闭** | ①顺序：`src/web/main.js:75` `similaritySession.start();`、`:76` `Vue.prototype.$similarity = similaritySession;`，`:78` 才 `new Vue`，`:136` `}).$mount('#app')`——赋值先于挂载。②零订阅者：`src/web/waterfall/similarity-session.js:35` `if (appliedSubscribers.size === 0) return false;`；`:120` 取 `applied` 后 `:123-131` 失败只入 `pendingRefresh`、`return { consumed: false }`，游标写入与 `commitConsumption` 在 `:132-133` 且不可达。③真实副作用断言：`tests/integration/similarity/689-http-sse-contract.test.js:186-187` 断言 `storage.writes === []` 与 `notified === []`（真实写盘调用与回调实参），`:193-200` 挂订阅者后恰一次并写游标一次。④真实浏览器：`node D:\tmp\b05m5r5\probe-b06.mjs`（真实 `dist/web` ＋ Chrome）→ `SUBSCRIBED {"hasVm":true,"offApplied":"function"}`、`REFRESH_DELTA 1`、`CURSOR 1`、`PROBE_DONE`（本轮自跑） |

计数：3 关闭 / 0 未关闭。

## §3 新问题

### N-01（阻断，r4 的 N-01 未整改完）｜grep 源码文本断言仍在，且无法区分装配断线

r4 已把「文本级断言让装配断线在 gate 内合法通过」判为**阻断**，并给出修法：换成真实装配下的行为断言或删除。
本轮只删了一处（`routes`），其余原样留下：

| 位置 | 断言 | 状态 |
|---|---|---|
| `tests/unit/waterfall/689-similarity-read-face.test.js:41` | `assert.match(main, /similarityRead: \(\) => similarityDomain\.read/)` | 未改 |
| `tests/unit/waterfall/689-similarity-read-face.test.js:43` | `assert.match(fixture, /similarityRead: createSimilarityRead\(/)` | 未改 |
| `tests/unit/web/1068-selection-wiring.test.js:10,11,15,16,20,21` | 六条 `assert.match/doesNotMatch` 对 `main.js`／`WaterfallPage.vue` 源码文本 | 全部未改 |

**变异实验（本轮自证，不是读报告）**：把 `src/web/main.js` 复制到仓外，只删一行生产通知
`if (changed) selectionSubscribers();`（`src/web/main.js:69`），其余不动，再跑 `1068-selection-wiring`
的同一组断言：

```
PASS       T1 doesNotMatch empty-range
PASS       T1 match selectedArtistIdsOf
PASS       T2 match subscribeSelectionChanged:
PASS       T2 match selectionListeners
PASS       T3 match subscribeApplied(
```

把 `WaterfallPage.vue` 的保位判定改成死分支 `if (false && refreshPositionOf(detail) === 'top')`，
`assert.match(page, /refreshPositionOf\(/)` 仍 `PASS`。即：**勾选变化不再通知会话、页面不再按重排事实保位，
这两条用例依然全绿**——它们验的是「源码里有没有这个记号」，不是「装配有没有闭合」。

这不是「用例写得不够多」，是断言对象选错，与最高要求 1「可运行证据」及 2026-11-03「机器校验不解析散文」
裁定冲突；按最高要求 4「不加无意义校验」也属该条禁止项——恒真断言没有失败可能，等于没有校验。
`artifacts/B05/m5/build/report.md:451-452` 仍把 `1068-selection-wiring` 列为 R2-B06 的红→绿证据，
而本轮实测表明它不能承担这个角色。

修法指向（择一，不得两条并存）：

1. 删除 `689:41/43` 与 `1068-selection-wiring.test.js` 全文，把 1068 的「会话范围来自真实勾选记录、勾选变化
   触发补取」下沉成会话层行为断言（`createSimilaritySession` 注入真实 `selectedArtists` 桩，改勾选后断言
   `fetchSince` 被调用且范围随之变化）；
2. 或把已存在的真实浏览器探针（`tests/e2e/waterfall/similarity-subscription.spec.js` 的形态）扩成
   「改勾选 → 产生真实补取请求」的 e2e，作为 1068 装配义务的证据。

`689:38`（`assert.doesNotMatch(routes, /similarityRead/)`）同样是文本断言，但它断言的是**删除**，
删掉后恒成立、不会误报为「已装配」，故不单独计阻断；建议与上述同批清理。

### N-02（非阻断）｜`main.js` 陈旧注释仍称「本 M 未构造 engine」

`src/server/main.js:190-192`「执行编排（crawl/engine.js）…本 M 未构造 engine（功能欠账…接线随 B05/B06 组合根落地）」、
`:195-196`「engine 生产接线仍随 B05/B06 组合根落地」——本轮 `main.js:290` 已装配 `createCrawlEngineWiring`，
两处注释与代码相反。属最高要求 5「同一事实不得多处重复表示」的过时表示，会误导下一轮审核。
修法：删这两段，事实只留在 `main.js:288-289` 一处。

## §4 gate 实测

全部本轮自跑（Windows PowerShell，UTF-8 控制台）。

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 全量用例 | `node --test` | `tests 1171` / `pass 1170` / `fail 0` / `cancelled 0` / `skipped 1` / `todo 0` / `duration_ms 24116.2816` |
| 单文件体积（钩子扩展名） | `Get-ChildItem src,tests -Recurse -File` ＋ 扩展名过滤 `>20000` | `CODE_COUNT=0` |
| 单文件体积（全文件字面口径） | 同上，不过滤扩展名 | `COUNT=2`：`src/server/pinyin-table.json 266981`、`src/server/tag-cn.json 388749`（既有登记数据文件，非代码扩展名，钩子不拦） |
| `main.js` / 新文件 | `Get-Item` | `main.js=19289`、`crawl-engine.js=2264`（均 ≤20000） |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | `PASS S6 后发需求对应 — 19 条` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | `PASS T7 fill 行对齐 — 已填行 id 全部对齐` / `统计：未实现 41 / 已实现 66 / 待依赖 15 /（待填）30 / 不涉及 1` / `PASS BATCH-TABLE B05` |
| 零读者 | `node tools/verify-readers.mjs` | 仅余 `TEST_ONLY createEngine.executeTask (src/server/crawl/engine.js:227) src=0 tests=39`；`PASS ZERO-READER keys=1100`（`createEngine.runTasks` 已不在 TEST_ONLY，与 R2-B05 关闭一致） |
| 归属快照 | `node tools/export-contract.mjs --out D:\tmp\b05m5r5\snapshot.json` | `SNAPSHOT modules=227 seq=28/30 missing=2 state=0`；`missing seq: 124,125`（不涉及，同前几轮口径） |
| 真实进程读面 | `node artifacts/B05/m5/build/probe-r5d1.mjs` | 两个 GET 均 `200 OK`；`PROBE RESULT (after): PASS` |
| 真实浏览器订阅 | `node D:\tmp\b05m5r5\probe-b06.mjs` | `SUBSCRIBED {"hasVm":true,"offApplied":"function"}` / `REFRESH_DELTA 1` / `CURSOR 1` / `PROBE_DONE` |
| 683 归属用例 | `node --test tests/integration/waterfall/683-artist-of-crawl-work.test.js` | `tests 3 / pass 3 / fail 0 / skipped 0` |

gate 全绿（含 `node --test` 0 fail、`CODE_COUNT=0`、四校验器 PASS）**不改变** §1 结论：N-01 是断言质量问题，
gate 恰恰会把恒真断言算成通过，这正是 r4 判它阻断的原因。

## §5 观察项

- **O-01（沿 r4 观察，新证据）｜`@B06` 未就位期间抓取轮永不关闭**：`pairs.similarity` 恒 `ok:false` →
  `src/server/crawl/gates.js:30-46` `applySimilarity` 无 `similarityOk` 回执可翻转 → 作品停在 `gate_pending` →
  `src/server/crawl/rounds.js:44` `countPendingWorks(roundId) > 0` 时 `closeIfIdle` 恒返 `false` →
  `main.js:205` 的 `onRoundClosed` → 相似结算链永不触发。属已登记 `@B06` 依赖，**非阻断**；但意味着
  B06 就位前生产上无新作品发布、无轮次关闭，验收时应据此预期，不得当成 M5 缺陷。
- **O-02（沿 r4 观察）｜`pairs.similarity` 复用了 `cover_provider_pending` 文案**：`wiring/crawl-engine.js:30`
  的 reason 与封面同一字符串，语义不准（相似取数不可用不是封面未就位）。不影响 `ok:false` 判定，建议随 B06 接线一并改名。
- **O-03（沿 r4 观察）｜`createWaterfallFoundation` 仍只有测试读者**：`src/server/waterfall/foundation.js:7`
  在 `src/` 内 0 消费，唯一读者 `tests/integration/similarity/689-http-sse-contract.test.js:50`。不承载业务规则，
  但属最高要求 4「无调用方公开面」候选，建议集成用例改走 `createWaterfallDomain` 后删除。
- **O-04（沿 r4 观察）｜用例语义错位未改**：`tests/unit/similarity/677-cluster-time.test.js` 实际断言 678／679 语义；
  `tests/unit/dpy/760-account-gate.test.js` 实际验 761 门槛（`allAccountsSucceeded`）。用例绿、语义错位，
  回填锚点会指错 seq，记账时须按真实断言回填。
- **O-05（沿 r4 观察）｜`757-no-refresh` 计数未接被测对象**：`tests/unit/dpy/757-no-refresh.test.js:31-34`
  包装 `domain.view.buildView` 计数，但 `computation.mark()` 不经过该视图，`viewCalls` 恒 0。757 的负向义务
  目前靠代码读证，不靠该用例。
- **O-06（沿 r4 观察）｜e2e 夹具注入 read 面**：`tests/e2e/fixtures/waterfall-env.js` 自建 `similarityRead`，
  与生产装配形态不同；夹具绿不能替代生产绿（本轮已用真实进程补上，故不阻断）。
- **O-07（沿 r4 观察）｜`admission.js:28` 多页作品必要对折叠**：`pages.filter((page) => page.workId === ref.workId)`
  在候选行 `pageKey: null` 时把多页折叠成单页。`artistOf` 修好后该路径可达，需复测多页作品的必要对是否完整。
- **O-08（沿 r4 观察）｜`similarity-model.js` URL 拼接与 `similarity-api.js` 重复表示**：`src/web/waterfall/similarity-model.js`
  的 `similarityRoundUrl`／`similarityRoundsUrl`／`similarityCursorKey` 在 `src/` 内 0 读者，同一事实两处表示，
  建议随 B08 文案轮收。
- **O-09（本轮新增）｜`report-r5d1b.md` 自述「`:41` 断言意图不变」与实际不符**：该行断言的对象是源码字面串，
  不是行为；报告把「跟随实现改正则」当成等价改动，正是 N-01 得以延续的认知来源。整改时应改断言对象，而非改正则文本。

B05M5_BUILD_REVIEW: FAIL 1
