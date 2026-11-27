# B05 M5 施工 · 一审增量 r6

- 审核对象：`artifacts/B05/review-m5/B05M5-build-first-r5.md`（`FAIL 1`，唯一阻断 N-01，附 N-02 非阻断）
  与本轮整改 `artifacts/B05/m5/build/report-r6.md`。
- 范围：只判 r5 的两条是否关闭、四项新风险是否成立；seq 全量不重做（一审 r1—r3、二审全量 r1 已完成）。
- 方式：只读取证 ＋ 独立反证。变异实验一律在**仓外副本** `D:\tmp\b05m5r6a`（`src/`＋`tests/`＋
  `package.json`＋`node_modules` 目录联接＋`vite.config.js`＋`dist/`）上做，产品仓零改动
  （`src/web/main.js` 仍 6939 B / `:69` 在原位，`WaterfallPage.vue` 仍 19033 B / `:288` 在原位，
  `tests/e2e/waterfall/1068-keep-position.spec.js` 仍不存在）。
- 未改任何源码、未提交、未跑构建于产品仓。唯一交付物：本文件。

## §1 结论

**B05M5_BUILD_REVIEW: FAIL 1**

**N-01（阻断）：未关闭。** 它的「文本级断言」这个**形态**已清干净（本批两文件内对 `src/` 源码文本的
`assert.match/doesNotMatch` 0 条），但 r5 给出的**验收方式**——「删掉 `src/web/main.js:69` 或把
`WaterfallPage.vue` 的保位判定改成死分支，看 1068 用例是否变红」——本轮实测**仍然全绿**。断言对象从
「源码文本」换成了「纯函数返回值」，却没换成「装配是否闭合」，r5 判 N-01 阻断的实质（无法区分装配断线）
未消除。

**N-02（非阻断）：已关闭。** 两段「本 M 未构造 engine」注释已删，事实只留在 `:283-284` 一处。

必查三项结论：① 删掉的 e2e 无残留引用／无空指针（`src/`、`playwright.config.js`、`package.json` 0 命中），
但 `1068-selection-wiring.test.js:2` 的文件头注释仍指向该路径（非阻断，见 §3 N-01b）；
② seq 覆盖未下降（`seq=28/30`，`1068`／`689` 仍在 `seqTests`）；③ 新用例**会红**（三条对照变异各红 1—2 条），
但红的是「函数自身语义」，不是「装配闭合」——这正是 N-01 未关闭之处。

## §2 两条逐条关闭表

| 编号 | 判定 | 依据（文件:行 或 命令+实际输出） |
|---|---|---|
| **N-01**（阻断）｜`tests/` 内对 `src/` 源码文本的断言，且须经变异实验证明有鉴别力 | **未关闭** | ①形态已清：`tests/unit/waterfall/689-similarity-read-face.test.js` 现仅 `:20-32` 一条行为断言（`domainOf(env, read).similarity === read`），全文无 `readFile`；`tests/unit/web/1068-selection-wiring.test.js` 现仅 `:25-61`、`:63-104` 两条会话层行为断言，全文无 `readFile`。②**变异 1（删 `src/web/main.js:69`）**：在仓外副本删该行后 `node --test` → `tests 1173 / pass 1172 / fail 0 / skipped 1`，`1068-selection-wiring` 两条仍 `✔`。③**变异 2（`WaterfallPage.vue:288` 改死分支 `if (false && …)`）**：副本上 `node --test` → `tests 1173 / pass 1172 / fail 0 / skipped 1`，`1068-keep-position` 四条仍全 `✔`。④对照：新单测本身不是空断言——副本上把 `similarity-session.js:35` 的 `if (appliedSubscribers.size === 0) return false;` 改成 `if (false) return false;`，`1068-selection-wiring` 两条立刻变红（`tests 2 / pass 0 / fail 2`）；把 `refreshPositionOf` 改成恒 `'keep'`，`1068-keep-position` 与 `688-refresh-position` 各红 1 条。即：新用例只钉住「纯函数/会话函数自身语义」，钉不住「组合根有没有把它们接上」。⑤`src/web/main.js:69` 与 `WaterfallPage.vue:288` 这两处**没有任何非 e2e 用例覆盖**——删掉/置死后全量 1173 条 0 fail |
| **N-02**（非阻断）｜`src/server/main.js` 两段「本 M 未构造 engine」陈旧注释 | **关闭** | `rg -n "本 M 未构造\|engine 生产接线仍随" src/` → exit=1（0 命中）。`src/server/main.js:188-195` 现只余 `:193-194`「相似轮的三处生产驱动（进页／抓取结算／恢复）在相似域构造后就位；关轮回调只作接线，相似域未就位（coverProvider 属 @B06）时不推进、不写伪事实」，事实表述唯一落在 `:283-284`「抓取执行驱动（engine 实例＋重扫单飞＋进页提交）由 wiring/crawl-engine.js 承载；组合根只注入既有依赖，不在装配层保留第二份执行逻辑」，紧跟 `:285` `createCrawlEngineWiring({…})`。`main.js` 18805 B（≤20000）。r5 指的两段已删，无第三处重复表示 |

计数：1 关闭（N-02，非阻断）/ 1 未关闭（N-01，阻断）。

## §3 新问题

### N-01a（阻断，N-01 的根因未消除）｜1068 的两类证据都停在「函数自身」，装配断线仍无人守

r5 给出的两条修法（`B05M5-build-first-r5.md` §3 N-01「修法指向」）是择一：把 1068 下沉成会话层行为断言，
或扩成「改勾选 → 产生真实补取请求」的 e2e。本轮取了第一条，但取的**不是** r5 说的那条：

| 位置 | 现在断言什么 | 装配断线时 |
|---|---|---|
| `tests/unit/web/1068-selection-wiring.test.js:25-61` | 自己造 `selectedArtists: () => ids`，改 `ids` 后驱动 `handleWaterfallEvent`，断言 `fetchSince` 收到的范围是 `[1,2]` | 绿——用例自己就是「勾选源」，与 `main.js:63-70` 的 `syncSelection` 无关 |
| 同上 `:63-104` | 自己造 `subscribeSelectionChanged` 把回调存进 `onSelectionChanged`，再手动 `await onSelectionChanged()` | 绿——通知由用例手动发起，`main.js:69` 是否真的调 `selectionSubscribers()` 不影响结果 |
| `tests/unit/web/1068-keep-position.test.js:8-24` | 对 `refreshPositionOf` 纯函数逐态断言 | 绿——不经过 `WaterfallPage.vue:288` 的调用点 |

**变异实测（本轮自跑，副本 `D:\tmp\b05m5r6a`）**：

```
# 删 src/web/main.js:69 "if (changed) selectionSubscribers();"
node --test → tests 1173 / pass 1172 / fail 0 / skipped 1
  ✔ 1068 会话范围取自当前勾选：未接视图不提交，接上后补取范围是活取值 [1,2]
  ✔ 1068 勾选变化真的影响补取：范围外不取轮，范围内每轮恰一次

# WaterfallPage.vue:288 改 "if (false && applied && refreshPositionOf(detail) === 'top')"
node --test → tests 1173 / pass 1172 / fail 0 / skipped 1
  ✔ 1068 整轮重排完成不保位：{ reordered: true } → top
  ✔ 1068 非重排完成保位：{ reordered: false } → keep
```

即 r5 用来判 N-01 阻断的**同一个变异**，本轮结果与 r5 完全一致（全绿），只是红/绿的原因从「读源码文本」
换成了「只测纯函数」。按最高要求 1「可运行证据」与 2026-11-03「机器校验不解析散文」的同一口径，
**能证明函数语义 ≠ 能证明该函数被组合根接上**；1068 的义务段（`DOMAIN_LOCKED.json` RUN-02：
「仅相关整轮相似度真正结束后，统一全流重排且不保护观看/滚动位置；…普通非该事件后台更新仍保位」）
落在「事件 → 会话 → 页面」这条链上，三段里只有中间一段有断言。

同时 `report-r6.md` §4 的红→绿自述与实测不符：报告写「首跑即绿，未取到红态」，并用
`(d) => (d?.reordered ? 'top' : 'keep')` 变异体得到「mutant caught 1/5 assertions」自证有鉴别力。
该变异体只证明「反向断言能抓宽松真值」，**不涉及**「页面有没有调用 `refreshPositionOf`」；
拿它回应 r5 的「删通知／改死分支」两个变异，属答非所问（沿 r5 的 O-09 同一认知）。

修法指向（择一，不得两条并存；本条不指定实现细节，只钉验收口径）：

1. **保留 e2e**：r6 曾写出 `tests/e2e/waterfall/1068-keep-position.spec.js`（内容仍在
   `D:\tmp\playwright-transform-cache\c3\c3b2a14cea_9228c31_1068keeppositionspec.js`）。本轮在仓外副本
   把它放回并**重新 `vite build` 后**跑通（见 §4），且在 `WaterfallPage.vue:288` 改死分支后**变红**
   （`重排完成应回顶：Expected 0 / Received 600`）。它是本轮唯一能同时抓住「页面没调保位判定」的证据。
   若采用，须把它稳定跑绿并进 gate 或明确登记为 M5 出口的必跑项；r6b 那次红的成因见 §5 O-01
   （本轮**未能复现**，两种 bundle 下该 spec 均通过）。
2. **或**把 1068 的装配义务下沉成「组合根可注入的装配函数 + 用例驱动该装配函数」：即让
   `main.js:51-70` 的 `syncSelection`／`selectionListeners` 抽成可测的组合根片段（输入＝panel 载荷，
   输出＝订阅者是否被通知），用例驱动**该片段**而非自造 `subscribeSelectionChanged`。

### N-01b（阻断，随 N-01a 一并判）｜`report-r6.md` §10 把「注释指向已删 e2e」登记为无权改，本轮仍未改

`tests/unit/web/1068-selection-wiring.test.js:2` 仍写「位置语义（页面是否保位）需渲染 `.vue`，
落在 `tests/e2e/waterfall/1068-keep-position.spec.js`」，而该 spec 已删（`Test-Path` → False）。
`report-r6.md` §10 明写「该文件不在本单可写清单内，未改，需另单」。本轮派单把该文件列入改动面，
该指针仍在。它不是功能缺陷，但属最高要求 5「同一事实不得多处重复表示」的失效表示：
同一份报告 §2 说「语义可脱 UI 单测」，§10 的注释说「需渲染 .vue 落 e2e」，两处相反。
与 N-01a 同批修（改指向 `tests/unit/web/1068-keep-position.test.js`，或随 e2e 恢复改回）。

## §4 gate 实测

产品仓本轮自跑（Windows PowerShell，UTF-8 控制台）。

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 全量用例 | `node --test` | `tests 1173` / `suites 0` / `pass 1172` / `fail 0` / `cancelled 0` / `skipped 1` / `todo 0` / `duration_ms 23563.1071` |
| 本批三个用例文件 | `node --test tests/unit/web/1068-selection-wiring.test.js tests/unit/web/1068-keep-position.test.js tests/unit/waterfall/689-similarity-read-face.test.js` | `tests 7 / pass 7 / fail 0`（逐条：`689 相似域读面…`、`1068 整轮重排完成不保位…`、`1068 非重排完成保位…`、`1068 无完成事实的后台更新保位…`、`1068 反向断言…`、`1068 会话范围取自当前勾选…`、`1068 勾选变化真的影响补取…`） |
| 单文件体积（钩子扩展名） | `Get-ChildItem src,tests -Recurse -File` ＋ 扩展名过滤 `>20000` | `CODE_COUNT=0` |
| `main.js` | `Get-Item` | `18805` B（≤20000） |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | `PASS S6 后发需求对应 — 19 条` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | `PASS T7 fill 行对齐 — 已填行 id 全部对齐` / `统计：未实现 41 / 已实现 66 / 待依赖 15 /（待填）30 / 不涉及 1` / `PASS BATCH-TABLE B05` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1100`（TEST_ONLY 仅余既有登记项，`createEngine.runTasks` 不在其中） |
| 归属快照 | `node tools/export-contract.mjs --out D:\tmp\b05m5r6-snapshot.json` | `SNAPSHOT modules=227 seq=28/30 missing=2 state=0`；`missing seq: 124,125`；`seqTests["1068"]` ＝ `1068-out-of-scope`／`1068-keep-position`／`1068-selection-wiring` 三文件，`["689"]` 七文件——seq 覆盖未因删 e2e 下降 |
| 删 e2e 的残留引用 | `rg -n "1068-keep-position" --glob "!node_modules/**"` | `src/`、`playwright.config.js`、`package.json` 内 **0** 命中；`tests/` 内仅 1 处——`tests/unit/web/1068-selection-wiring.test.js:2` 的失效注释（N-01b）；其余命中全在 `artifacts/`（派单与报告自述）。无红 spec 残留、无空指针 |
| 变异 1：删 `src/web/main.js:69` | 副本 `D:\tmp\b05m5r6a`，`node --test` | `tests 1173 / pass 1172 / fail 0`（**全绿**，N-01 未关闭） |
| 变异 2：`WaterfallPage.vue:288` → `if (false && …)` | 同上 | `tests 1173 / pass 1172 / fail 0`（**全绿**，N-01 未关闭） |
| 对照：`similarity-session.js:35` 零订阅守卫 → `if (false)` | 同上，`node --test tests/unit/web/1068-selection-wiring.test.js` | `tests 2 / pass 0 / fail 2`（新用例有鉴别力，但只对函数自身） |
| 对照：`refreshPositionOf` → 恒 `'keep'` | 同上，`1068-keep-position` ＋ `688-refresh-position` | `tests 7 / pass 5 / fail 2`（`688 确实重排：不保位（回顶）`、`1068 整轮重排完成不保位…`） |
| e2e 恢复件（旧 bundle） | 副本，`dist/web` 用产品仓 1:31 旧包，`playwright test tests/e2e/waterfall/1068-keep-position.spec.js` | 通过（`STEP done` / `STEP afterAll closed`）——该包早于 `similarity-session.js`（3:32），不能作为「当前代码通过」的证据 |
| e2e 恢复件（新 bundle，真实代码） | 副本 `vite build` 后同上 | 通过：`STEP kept-ok` / `STEP moved-event` / `STEP done` |
| e2e 恢复件（新 bundle，`WaterfallPage.vue:288` 死分支） | 同上 | **失败**：`Error: 重排完成应回顶` / `Expected: 0` / `Received: 600` / `Timeout 5000ms exceeded` |

gate 全绿（`node --test` 0 fail、`CODE_COUNT=0`、四校验器 PASS）**不改变** §1 结论：恒真断言正好会被
gate 算成通过，这正是 r5 判 N-01 阻断的原因；本轮换了断言对象，同一个变异仍然抓不到。

## §5 观察项

- **O-01（本轮新增，直接影响 r6 的「e2e 稳定失败」定性）｜「稳定失败」未能复现，删除理由缺证据**：
  `tests/e2e/fixtures/waterfall-env.js:53-60` 托管的是仓内 `dist/web`（`index.html` mtime `1:31:47`），
  而 `src/web/waterfall/similarity-session.js` mtime `3:32:32`——包至少落后于会话文件的改动；`dist/` 未入库
  （`git ls-files dist` 0 条），每次 e2e 前是否重建无机制保证。本轮在副本上跑了三次：① 沿用产品仓 1:31 的包
  → 该 spec **通过**（`STEP done`）；② `vite build` 重建后真实代码 → **通过**；③ 重建后把
  `WaterfallPage.vue:288` 改死分支 → **失败**（`Expected 0 / Received 600`）。即 r6b 的
  `Expected 600 / Received 0` 在本轮两个 bundle 下都**没有复现**，不足以支撑「稳定失败」这一删除理由；
  删除动作本身另有问题（见 N-01a）。建议 e2e 夹具启动前强制 `vite build`（或断言 `dist` 不旧于 `src`），
  否则任何 e2e 结论都可能测的是旧包。
- **O-02（本轮新增）｜删除 e2e 的理由与实测不符**：`report-r6.md` §2 写「该 spec 稳定失败，留在 e2e 会让
  全量 e2e 带红」，§7 又写「未定位根因」。按 O-01，本轮两个 bundle 下都跑绿，红既未复现也无根因；
  报告把「未定位根因」直接转成「删除」，缺一步「先重建再复跑」。
- **O-03（沿 r5 O-01）｜`@B06` 未就位期间抓取轮永不关闭**：`pairs.similarity` 恒 `ok:false` →
  `src/server/crawl/gates.js:30-46` 无 `similarityOk` 回执可翻转 → 作品停在 `gate_pending` →
  `rounds.js:44` `countPendingWorks > 0` 时 `closeIfIdle` 恒返 `false` → `main.js:200` `onRoundClosed`
  不触发。属已登记 `@B06` 依赖，非阻断；验收时不得当成 M5 缺陷。
- **O-04（沿 r5 O-02）｜`pairs.similarity` 复用 `cover_provider_pending` 文案**：`wiring/crawl-engine.js:30`
  的 reason 与封面同一字符串，语义不准，建议随 B06 接线改名。
- **O-05（沿 r5 O-03）｜`createWaterfallFoundation` 仍只有测试读者**：`src/server/waterfall/foundation.js:7`
  在 `src/` 内 0 消费，唯一读者 `tests/integration/similarity/689-http-sse-contract.test.js:50`。
  属最高要求 4「无调用方公开面」候选，建议集成用例改走 `createWaterfallDomain` 后删除。
- **O-06（沿 r5 O-04）｜用例语义错位未改**：`tests/unit/similarity/677-cluster-time.test.js` 实际断言
  678／679 语义；`tests/unit/dpy/760-account-gate.test.js` 实际验 761 门槛。记账时须按真实断言回填。
- **O-07（沿 r5 O-05）｜`757-no-refresh` 计数未接被测对象**：`tests/unit/dpy/757-no-refresh.test.js:31-34`
  包装 `domain.view.buildView` 计数，但 `computation.mark()` 不经过该视图，`viewCalls` 恒 0。
- **O-08（沿 r5 O-06）｜e2e 夹具注入 read 面**：`tests/e2e/fixtures/waterfall-env.js` 自建 `similarityRead`，
  与生产装配形态不同；夹具绿不能替代生产绿。
- **O-09（沿 r5 O-07）｜`admission.js:28` 多页作品必要对折叠**：`pageKey: null` 的候选行会把多页作品
  折叠成单页，需复测多页作品的必要对是否完整。
- **O-10（沿 r5 O-08）｜`similarity-model.js` URL 拼接与 `similarity-api.js` 重复表示**：
  `similarityRoundUrl`／`similarityRoundsUrl`／`similarityCursorKey` 在 `src/` 内 0 读者，同一事实两处表示。
- **O-11（本轮新增）｜`report-r6.md` §9 的「2 件超 20 KB」口径正确但易误读**：`pinyin-table.json`
  （266981 B）、`tag-cn.json`（388749 B）不在钩子扩展名清单内，`CODE_COUNT=0` 成立；报告已写明，
  记账时不要把它们算成 gate 红。
- **O-12（本轮新增）｜`tests/` 内仍有 89 条 `assert.match/doesNotMatch`（30 个文件），其中一部分指向
  `src/` 源码文本**：指向源码的正向文本断言（与本轮 N-01 同型、有复发风险）至少包括
  `tests/unit/waterfall/689-page-navigation.test.js:106`（`assert.match(page, /createPageNavigator\(/)`）、
  `tests/unit/library/domain-boundary.test.js:39-40`（`assert.match(main, /verifyPresence/)`）、
  `tests/unit/dpy/758-resume-arbitration.test.js:101`（`assert.match(main, /dpyFoundation\.computation\.resume\(\)/)`）、
  `tests/unit/web/689-notify-sink.test.js:16`（`assert.match(session, /notify\?\.\(/)`）、
  `tests/unit/waterfall/688-page-identity.test.js:15,18`（`clusterKey` 存在性／消费）；
  其余多为「断言删除／断言不存在」的负向断言（删掉即恒真、不会误报为已装配），按 r5 §3 同一口径**不计阻断**。
  建议在 B05 收口前按「正向文本断言一律换成行为断言」统一清一遍，避免下一轮以同样理由复发。
  本条只作候选信号，不作通过／否决结论（2026-11-20 裁定）。
- **O-13（本轮新增）｜r6b 的「改 CRLF 导致整文件假 diff、已还原」复核通过**：`report-r6.md` §收尾二
  自述 `main.js` 曾整文件行尾翻转后还原。本轮实测：`node --check src/server/main.js` → exit 0；
  `crlf 0 / lf 372 / crlfOnly 372`（全文件纯 LF，无混合行尾）；`rg` 陈旧注释 0 命中；`main.js` 18805 B。
  `git diff --numstat src/server/main.js` 现为 `198 108`（整个 M5 的累计改动），故本次 5 行删除只能由
  内容核对确认，无法由 numstat 单独看出——非缺陷，仅说明复核口径。

B05M5_BUILD_REVIEW: FAIL 1
