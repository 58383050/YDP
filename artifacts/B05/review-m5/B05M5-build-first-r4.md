# B05 M5 施工 · 一审增量 r4（二审全量 r1 的 11 条关闭判定）

- 审核对象：`artifacts/B05/review-m5/B05M5-build-second-r1.md` §7 的 `R2-B01…R2-B11`，
  以及 `artifacts/B05/m5/build/report.md` 的 r4a／r4b／r4c 三批整改。
- 范围：只判 11 条是否关闭、三批整改是否引入新问题；不做全量重审（§2 seq 全量已在
  一审 r1—r3 与二审全量 r1 完成，本报告不重复）。
- 方式：只读取证 ＋ 自建独立反证（`node --test`、`:memory:` 真库、真实 `main.js` 进程、
  真实 `dist/web` 打包 + 真实 Chrome）。反证脚本写在仓外 `D:\tmp\b05m5r4\`，
  未改任何源码、未提交。
- 唯一交付物：本文件。

## §1 结论

**FAIL 3。** 11 条中 8 条关闭（R2-B01／B02／B04／B07／B08／B09／B10／B11），
3 条未关闭，且这 3 条都不是「证据不足」而是**生产链上仍然断着**：

| 未关闭 | 一句话 | 生产实锤 |
|---|---|---|
| R2-B03 | 组合根仍不向瀑布流域注入相似读面；`http/routes.js` 解构后从不使用 | 真实 `node src/server/main.js` 下两个轮次 GET 仍 `503 similarity_unavailable` |
| R2-B05 | 三处驱动真实存在，但 `createEngine` 无生产装配 → 抓取结算驱动与 `pairs.similarity` 生产不可达 | `rg "createEngine" src/` 仅定义、无调用；`closeIfIdle` 唯一调用点在 `engine.js:174` |
| R2-B06 | 会话层 13 条断言全绿，但生产页面根本没订阅上 | 真实打包下 `WaterfallPage.offApplied === undefined`，触发完成事件后零刷新请求 |

三批整改没有新增第二套表示，但 r4b 为 R2-B03 新增的「证据」是**文本级断言**
（`689-similarity-read-face.test.js` 用正则匹配 `main.js` 里的字面串），
它恰恰在装配断线时通过——这本身是本轮新问题（§4 N-01）。

## §2 十一条逐条关闭表

判定口径：关闭＝二审给出的关闭判据在本轮实测下成立，且**生产组合根**上可运行；
「单元/夹具层成立、生产装配未闭合」一律不判关闭（最高要求 1：可运行证据须是
该规则的真实运行路径，不是替身）。

| 阻断号 | 二审关闭判据（原文摘要） | 本轮实测事实 | 判定 |
|---|---|---|---|
| **R2-B01**（758） | 首次计算与恢复走同一目标执行职责；重启前持久 running 目标、重启后最新目标真实完成并写 marker；已成功账号不重算 | `repro-b01-b05.mjs` 8/8 PASS：重启前 running＋无 marker → `resume()` 后 `completed`、marker `{artistId:7, platform:'P', boundaryWorkId:11}`、已成功账号调用面 `["u2"]`（不重算）、旧决定 `superseded`／最新 `completed`、恢复后无残留 running | **关闭** |
| **R2-B02**（684/688/689） | 两轮并存＋第一轮挂起时第二轮完成＋陈旧入口再推进；已完成轮页集、簇、`completedSeq`、通知均不再变化 | `repro-b02.mjs`：R1 挂起、R2 由他入口完成（`completedSeq=1`）后放行陈旧入口 → 页集 `6→6`、簇不变、`completedSeq 1→1`、通知 `1→1`。结构面：`repository.js:99/114/123/292` 四个推进面全部事务内条件读 `status='running'` | **关闭** |
| **R2-B03**（682/684/688/689/1041/1068） | 组合根传真正相似读面并按单一事件契约发布；补真实路由与同一 SSE 消费断言，不靠夹具注入 repo 掩盖边 | **真实 `main.js` 进程**：`GET /api/waterfall/similarity/round?artistId=1` → `503 {"error":"similarity_unavailable"}`；`/rounds` 同 503；`GET /api/waterfall` → 200 但卡片 `clusterId=[null]`。根因两处：①`main.js:225` 构造 `createWaterfallDomain` 未传 `similarityRead`（相似域在 `:235` 之后才构造，之后无回填；全仓 `.similarity =` 回填 0 命中）；②`http/routes.js:52` 解构 `similarityRead` 后**全文再无第二次出现**（`grep -c = 1`）。`689-http-sse-contract.test.js` 自己另建 domain 并传 `similarityRead`，绕过生产顺序 | **未关闭** |
| **R2-B04**（676/678/679/680/688） | 未匹配卡保持正常全序；真实簇按定位时间与既定稳定顺位合并；补无匹配／同间隙多簇／跨 PID 簇优先三类断言 | `repro-b04.mjs` 7/7 PASS：无 match → `[]` 簇且全序 `[30,20,10]` 不变；同间隙按定位时间 `[10,20,40,50]`；同时间按稳定顺位 `[10,20,50,60]`（不按 id 字典序）；跨 PID 簇各自连续 `[10,35,36,45,46,50]` 且簇枚举倒序输出相同；无定位时间簇回锚点原位 `[10,20,21,30]`。`cluster.js:16-52` 只有 match 事实建簇、`:51` 过滤 `members.length > 1` | **关闭** |
| **R2-B05**（683—687/689/1068） | 扩展成员后先跑必要配对再结算；进页／抓取结算／不重开页面的恢复三处接真实生产驱动；候选识别走已准入公开读面 | 三处驱动本身成立且被调用（`waterfall/routes.js:30` `drive.onEntry`；`main.js:204` `onRoundClosed`；`main.js:346` `similarityDrive.resume`），`admittedPagesOf` 走公开读面，扩展后补配对 `runner.js:120-131` 已在。**但抓取结算驱动的触发源不存在**：`createEngine` 全仓仅 `crawl/engine.js:9` 定义，`src/` 无任何调用；`closeIfIdle` 唯一调用点 `engine.js:174`（在 engine 内）。`repro-b01-b05.mjs` 明确 `FAIL B05【生产】抓取引擎被组合根构造`。另 `repro-admission.mjs`：候选作品 `artistOf(w1)=null`（`repository.js:134-140` 只查 released），`admission.similarity` 抛 `artist_not_found`，636 入流链在 candidate 阶段前置断裂 | **未关闭** |
| **R2-B06**（688/1041/1068） | 以实际勾选装配会话，响应后遵守当前范围，按真实应用结果续跑；经页面验证完成未换序／真换序／普通更新各自的刷新与位置语义 | 会话层 13/13 PASS（`repro-b06.mjs`）：跨画师切换不消费／不写游标／不回调；`Promise<false>` 不当真、重试成功才提交；`reordered` 真传到视图；top／keep 唯一判定；`selectedArtistIdsOf` 派生 `[3,9]` 正确。**但生产页面订阅不上**：真实 `main.js` + 真实 `dist/web` + Chrome，`WaterfallPage.offApplied === undefined`；`main.js:129` `$mount('#app')` 早于 `:131` `Vue.prototype.$similarity = ...`，而唯一订阅点在 `WaterfallPage.vue:171` 的 `mounted()`（全仓第二订阅点 0 处）。触发完成事件后 `/api/waterfall*` 请求增量 = 0。零订阅者时 `applyToViewers` 空集返回 `true` → 完成事实被直接提交（游标写入 `similarity_cursor_7=42`），视图从未刷新 | **未关闭** |
| **R2-B07**（751/755/756） | marker 与当前模式流入生产唯一投影；用抓取公开作品/来源回执事实；复测合格补回可突破两类可见筛选、已成功及硬准入未过不突破 | `repro-b07.mjs` 8/8 PASS（真实 `createRoutes`＋真 HTTP＋真 marker 注入）：已看卡被隐藏；`strict` 从 GET 进 view；合格补回同时突破下载与边界两类筛选；已成功不突破；边界作品本身保留；新图不受影响；隔离对照（未看的已下载卡无 strict 时可见、strict 下被排除）。`order.js:26-27` 两谓词同链；`repository.js:177-197` `recoveryOf` 参数齐（`source`＋`sourcePid`＋`roundIds`） | **关闭** |
| **R2-B08**（684/688） | 复用单一瀑布流基础与簇物化职责，按业务边界收归两组独立工厂与客户端，保留每个消费接口的真实调用 | `buildClusters` 唯一调用方 `runner.js:40`；`listLiveClusters` 全仓 0 命中；簇物化只经 `materializeRunningClusters`；`waterfall/domain.js` 是唯一装配（`main.js:225` 唯一生产调用，`foundation.js:8` 只是投影）；`wiring/dpy.js` 独立；`similarity-api.js`／`dpy-api.js` 各有真实消费方（`similarity-session.js:7`、`DpyAction.vue`）；`rg "extends " src/` 仅 B03 存量 `UndoFailure extends Error` | **关闭** |
| **R2-B09**（688/689/1041/1068/754） | 删除不可达排序与无人使用公开层，确认规则留一处，页身份单一权威 | `view.js:12-48` 无 `orderProjection ?` 回退、无 `applyBlacklist/compareWorks`；`repository.listCards` 0 命中（`688-page-identity.test.js:27` 反证）；`computation.js` 无 `confirmed` 复判（门槛只在 `dpy/routes.js:15`）；`alignedHitOf` 0 命中；`similarity-session` 无 `flush` 导出（内部 `flush` 是私有推进链，不导出）；页身份只由 `cluster.js:7` `clusterKey` 产出（`order.js`／`view.js`／`runner.js` 全部 import 它） | **关闭** |
| **R2-B10**（752/753/760/761） | 登记有依据的账号提供方去向或交付生产供应；补多画师成功/失败/重试断言且保留成功者；保留真实无供货 503 反例 | `ledger/SCHEDULE.md:267` 已登记 `DPY-ACCOUNT-PROVIDER-01 @B06`，写明依据 GM-040/045/122/184/185 与依赖点；`753-multi-artist-retry.test.js` 实测 PASS：两画师（7／8）互不干扰、部分失败 `partial`、重试只覆盖失败目标 `['7|P','8|Y']`、成功者保留（marker `P:107`／`Y:107` 等）；`752-route-provider-unavailable.test.js` PASS 保留 503＋四表零落账 | **关闭（归属有据）** |
| **R2-B11**（comparator / main.js） | 固定算法参数实际不可变；移除无真实消费的全局记录；按 B08 已登记分界接收通知回调 | `Object.isFrozen(CONSTANTS)=true`、`direct`／`decision` 均 true（`comparator.js:11-17` 定义处 `deepFreeze`）；`rg "__similarityNotified" src/` **0 命中**（全仓唯一命中是 `689-notify-sink.test.js:10` 的否定断言）；`web/main.js` 不写 window、无 `notify:` 注入；快照 `state=0`，`rg "state-holder" src/` 0 命中（与豁免名单不冲突：名单项是文档声明，`store.js:9`／`panel-stream.js:5` 是仅有的模块级可变状态，二者均在豁免名单内） | **关闭** |

计数：8 关闭 / 3 未关闭。未关闭的 3 条都不是「用例没写」，而是「用例没接生产路径」。

## §3 gate 实测

全部自跑，命令与输出如下（Node v24.x，Windows PowerShell，UTF-8 控制台）。

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 全量用例 | `node --test` | `tests 1166` / `pass 1165` / `fail 0` / `skipped 1` / `duration_ms 27084` |
| 单文件体积（钩子口径） | `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | 仅 `src/server/pinyin-table.json`（266981 B）、`src/server/tag-cn.json`（388749 B）两个数据文件；按钩子代码后缀 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 计 **COUNT=0** |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | `PASS S5 批次表与项数` / `PASS S6 后发需求对应 — 19 条` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | `PASS T5 状态与证据` / `PASS T6 fill 键集合 — 123 键全部命中` / `PASS T7 fill 行对齐` / `统计：未实现 41 / 已实现 66 / 待依赖 15 /（待填）30 / 不涉及 1` / `PASS BATCH-TABLE B05` |
| 零读者 | `node tools/verify-readers.mjs` | `判定：ZERO_READER 0 / TEST_ONLY 89 / 通过 1008` / `PASS ZERO-READER keys=1097`（TEST_ONLY 含 `createEngine.executeTask`／`runTasks`，正是 R2-B05 未关闭的机器旁证） |
| 归属快照 | `node tools/export-contract.mjs --out D:\tmp\b05m5r4\snapshot-r4.json` | `SNAPSHOT modules=226 seq=28/30 missing=2 state=0`；`missing seq: 124,125`（本轮不涉及，与一审 r1—r3 同口径） |
| M5 三条 e2e | `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-m5.ps1` | `RESULTS after 4s (ok=3 notok=0)`；`admission` 663ms／`cluster` 757ms／`dpy` 545ms，`3 passed` |
| 需求包完整性 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、G 536、nonG 572、`zip_compared=true` |

gate 全绿不改变 §2 的三条未关闭：B03／B05／B06 的断点全部落在「gate 覆盖不到的生产装配」上，
这正是本轮的实质发现（§4 N-01 给出机制解释）。

## §4 新问题

### N-01（阻断，随 R2-B03）｜文本级断言让「装配断线」在 gate 内合法通过

`tests/unit/waterfall/689-similarity-read-face.test.js` 的第二个用例只读文件字符串：

```js
assert.match(main, /similarityRead: similarityDomain\.read/);
assert.match(fixture, /similarityRead: createSimilarityRead\(/);
```

它验证的是「`main.js` 里出现过这行字」，不是「`createWaterfallDomain` 收到了这个值」。
实测该用例 `✔ pass`，而真实进程两个轮次 GET 仍 503（§2 R2-B03）。
同类问题还有 `tests/unit/web/1068-selection-wiring.test.js`（`assert.match(page, /subscribeApplied\(/)`）——
页面确实写了 `subscribeApplied(`，但它在 `this.$similarity?.` 之后，`$similarity` 在 mount 时还不存在，
于是断言通过而订阅从未成立（§2 R2-B06）。

这不是「用例写得不够多」，而是**断言对象选错**：把「源码里有没有这个记号」当成「装配有没有闭合」。
与最高要求 1「可运行证据」和 2026-11-03「不解析散文」裁定冲突——正则匹配源码属于同类。
建议整改方向：这类断言要么换成真实装配下的行为断言（如本报告 §2 的做法），要么删除，
不得作为 R2-B03／R2-B06 的关闭证据。

### N-02（阻断，随 R2-B03）｜`http/routes.js` 的解构项是死接线

`src/server/http/routes.js:52` 解构 `similarityRead`，全文再无第二次出现（`grep -c = 1`）。
`main.js:314` 确实把它放进了 `services`，但接收方既不解包也不用，等于「传了但没人接」。
这正是 AGENTS.md 第 4 项「不放无调用方的公开面」的反面：**有一个有值但无读者的注入位**。
`689-similarity-read-face.test.js` 用 `assert.match(routes, /similarityRead,/)` 把这个死接线
固化成了「证据」。整改时该行要么删（路由不需要就直接不传），要么真正接到
`createWaterfallRoutes({ domain })` 的 `domain.similarity` 上——现在两条路都没走。

### N-03（阻断，随 R2-B05）｜`createEngine` 无生产装配，`pairs` 契约整段不可达

B04 `m1-report.md` 已把 engine 接线登记为欠账「随 B05/B06」，M5 未承接：
`rg "createEngine" src/` 只有 `crawl/engine.js:9` 的定义；`closeIfIdle` 唯一调用点
`engine.js:174` 在 engine 内；`pairs.similarity`（`engine.js:93`）同理。
`verify-readers.mjs` 把 `createEngine.executeTask`／`runTasks` 标为 `TEST_ONLY`，
是机器侧对同一事实的独立旁证。
连带后果：`admission.similarity` 的候选识别（`admission.js:25`）走 `artistOf`，
而 `artistOf` 只查 released（`repository.js:134-140`），候选阶段必然 `artist_not_found`。
所以即便 engine 明天接上，636 入流链仍会在第一个 candidate 处断掉。
这两处必须一起整改，只接 engine 不修 `artistOf` 会得到「接上了但每轮都失败」的假绿。

### N-04（阻断，随 R2-B06）｜`$similarity` 赋值晚于 `$mount`，页面订阅永不成立

`src/web/main.js:129` `}).$mount('#app')` → `:130` `similaritySession.start()` → `:131`
`Vue.prototype.$similarity = similaritySession`。Vue 2 的 `mounted()` 在 `$mount` 内同步触发，
所以 `WaterfallPage.vue:171` 读到的 `this.$similarity` 是 `undefined`，可选链直接短路，
`offApplied` 永远是 `undefined`。真实浏览器实测：`offApplied === undefined`，
触发完成事件后 `/api/waterfall*` 请求增量 0。
更糟的是会话侧把「零订阅者」当成「已应用」（`similarity-session.js:32-43` 空集 `for` 直接 `return true`），
于是游标被写、完成事实被提交，而视图一次都没刷新——这是「静默丢事实」，比报错更难发现。
整改必须同时动两处：赋值前移到 `$mount` 之前（或改为注入 `provide/inject`），
以及会话对「无订阅者」返回 `false` 而不是 `true`。

### N-05（非阻断，观察）｜`createWaterfallFoundation` 只有测试读者

`src/server/waterfall/foundation.js:7` 的 `createWaterfallFoundation` 在 `src/` 内 0 读者，
唯一消费者是 `tests/integration/similarity/689-http-sse-contract.test.js:50`。
它本身是「domain 的两面投影」，不构成第二套事实，但按第 4 项「不放无调用方的公开面」
应当由集成用例改走 `createWaterfallDomain` 后删除，或明确登记为测试夹具。
不阻断本轮（它不承载业务规则），但会持续误导「基础面已生产接线」的读者。

### N-06（非阻断，观察）｜三批整改未新增第二套表示、空测试、`extends`、未登记状态

逐项核过：`rg "assert\.ok\(true\)" tests/` 0 命中；`rg "extends " src/` 仅 B03 存量
`UndoFailure`；`export-contract` `state=0` 与代码一致；`page-navigation.js` 真被
`WaterfallPage.vue:85` import 并在 `created()` 装配（`689-page-navigation.test.js` 走真实
`createPageNavigator` + 真实 `store`）。r4a／r4b／r4c 的删改都是「删旧留一」，
没有兼容分支。这一项不阻断。

## §5 观察项

- **O-01（沿用二审 O-02，未整改）**｜`tests/unit/similarity/677-cluster-time.test.js` 实际断言的是
  678／679 的语义；`tests/unit/dpy/760-account-gate.test.js` 实际验的是 761 的门槛。
  用例绿、语义错位，回填锚点会指错 seq。不阻断本轮（两条规则的实现另有证据），但记账时必须按真实断言回填。
- **O-02（沿用二审 O-04，未整改）**｜`tests/integration/dpy/757-no-refresh.test.js` 的
  `buildView` 计数未接到被测对象（计数恒 0）。757 的负向义务目前靠代码读证，不靠该用例。
- **O-03**｜`artifacts/B05/m5/build/report.md`「未交付项去向」写 752/753/761「承接方 `accountBoundaryOf` 无既有批次」，
  与 `ledger/SCHEDULE.md:267` 的 `@B06` 登记不一致。以 SCHEDULE 为准（本轮按此判 R2-B10 关闭），
  但报告文字应更正，否则下一轮审核会再次撞上同一矛盾。
- **O-04**｜`tests/e2e/fixtures/waterfall-env.js:83` 自行注入 `similarityRead: createSimilarityRead(similarityRepo)`，
  与生产装配（未注入）不同型。三条 e2e 全绿不能证明 R2-B03 关闭——这是本轮把 B03 判未关闭的
  方法学依据，也提醒后续不要用夹具绿替代生产绿。
- **O-05**｜`src/server/similarity/admission.js:28` 用 `pages.filter((page) => page.workId === ref.workId)`
  取「本作品页」，但 `admittedPagesOf` 对 candidate 行返回 `pageKey: null`，多页作品的必要对会被
  折叠成单页。当前被 N-03 的 `artist_not_found` 遮住，修 `artistOf` 后需一并复测。
- **O-06**｜`src/web/waterfall/similarity-model.js` 的 `similarityRoundUrl`／`similarityRoundsUrl`／
  `similarityCursorKey` 在 `src/` 内 0 读者（只有用例读）。实际 URL 拼装在 `similarity-api.js`，
  两者是同一事实的两处表示。不阻断（都不承载业务规则），但属第 5 项「同一事实不得在多处重复表示」
  的候选，建议随 B08 文案轮一并收。
- **O-07**｜本轮 `node --test` 为 `1166`，二审 r1 为 `1118`；差额来自 r4a/r4b/r4c 新增用例，
  与报告自述一致，非异常。

B05M5_BUILD_REVIEW: FAIL 3
