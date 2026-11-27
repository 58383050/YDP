B05M5_BUILD_REVIEW_FIRST: PASS 5

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。

## §1 结论

增量面（相对 r4 基线 568 文件）实测：修改 11、新增 0、删除 0（`D:\tmp\b05m5-r11-current.tsv` 与 `D:\tmp\b05m5-r9-current.tsv` 比对；与派单申报逐项一致）。`snapshot.js` 与 `tests/unit/similarity/689-reordered-strict.test.js` 曾在 git 内为未跟踪文件，按文件哈希实测本轮字节回到 r4 状态、不在增量面内——派单预判属实。

B03、B04、B06、B07 四条全部闭合（§2）。全量 `node --test` 1193 / pass 1192 / fail 0 / skip 1，EXIT=0（§5-1）；e2e 3/3 ok（§5-2）；体积 `CODE_COUNT=0`（§5-3）；四校验器全 PASS（§5-4）；快照 `SNAPSHOT modules=227 seq=29/30 missing=2 state=0`（§5-5）。四条结构判据在增量面成立（§3）；未发现本轮整改引入的新问题（§4）。

## §2 四条逐条

### B03 候选页身份：唯一解包点

**闭合。**

- 解包点唯一：`src/server/waterfall/repository.js:32-34` `crawlRowOf(row) { return { workId: row.work_id, artistId: row.artist_id, source: row.source }; }`，仅消费 `work_id / artist_id / source` 三列，`round_id` 已删（无消费方）。调用点两处：`cardsOf`（`:152` 经 `listReleased()`）与 `admittedPagesOf`（`:227` 候选集合）。
- 之后内存只用 camelCase：`admittedPagesOf`（`:222-252`）候选分支只读 `row.artistId / row.workId / row.source`；已发布分支只读 `card.*`；`rg -n "artist_id|work_id" src/server/waterfall/repository.js` 仅 `:33` 解包点与两条注释命中。
- 可运行反证（副本 `D:\tmp\b05m5-r11-20261121`）：把 `admittedPagesOf` 的候选集合改回 r4 残留 `gates.pendingSet(latestRoundId).filter((row) => row.artist_id === artistId)` 后，`node --test tests/integration/waterfall/683-admitted-pages-identity.test.js` → **5/5 红**（候选集合为空：P 两页/待定/Y 单图/同页/投影全挂，`EXIT=1`，日志 `D:\tmp\b05m5-r11-b03-mut-red.log`）；恢复后 5/5 绿（`D:\tmp\b05m5-r11-683-green.log`，`ℹ tests 5 … pass 5 … fail 0`）。另把 `crawlRowOf` 加回 `roundId` 后，投影用例红：`actual: { work_id: 1, artist_id: 1, round_id: 1 }` vs `expected: { artist_id: 1, work_id: 1 }`（`EXIT=1`）——删除 `roundId` 有校验，不是恒真。

### B04 reordered 模式来源唯一且生产真实生效

**闭合。**

- 模式单一来源：`src/server/waterfall/view.js:72` `currentStrictOf: () => currentStrict`（工厂闭包内实例态，`:13` 声明、`:57` 仅成功 build 推进）；唯一调用方 `src/server/wiring/similarity.js:54-57`：`orderOf: (args) => { const strict = waterfallFoundation.view?.currentStrictOf(); return waterfallFoundation.orderProjection.orderKeys(strict === undefined ? args : { ...args, strict }); }`。分页载荷 `strict` 已撤销（`snapshot.js:17-27` head 无该键），同一事实不再两处表示。
- 生产接线真实生效：`src/server/main.js:227-232` `waterfallFoundation: { repository: waterfallDomain.repository, orderProjection: waterfallDomain.orderProjection, view: waterfallDomain.view }`（`rg` 实测 `:231` 命中）；集成测试 `689 wiring` 用例经真实 `createWaterfallDomain` ＋ `createSimilarityDomain` 装配、不手工传 `orderOf`（`tests/unit/similarity/689-reordered-strict.test.js:232-272`），断言两次 `orderOf` 均收到视图模式 `lenient`（`:281-288`）。
- 可运行反证（副本）：把 `view.js:72` 的 `currentStrictOf` 从返回体删除后，同文件 6 用例 → 4 pass / 2 fail（B04 remediation 与 wiring 用例均红，`EXIT=1`，日志 `D:\tmp\b05m5-r11-b04-mut-red.log`）；恢复后 6/6 绿（`D:\tmp\b05m5-r11-689-green.log`）。把 wiring 的 `orderOf` 注入改回直传 `orderProjection.orderKeys` 后，wiring 用例红：两次调用 `strict: undefined`、`workIds:[1]`（`EXIT=1`）。撤销 `strict` 载荷有校验：`snapshot.js` head 加回 `strict` 后 `routes.test.js` M1 端点用例红（键集多 `'strict'`，`EXIT=1`，日志 `D:\tmp\b05m5-r11-strict-mut-red.log`）；恢复后 `routes.test.js` 2/2 绿（`D:\tmp\b05m5-r11-routes-green.log`）。

### B06 `{ read, drive }` 出口唯一

**闭合。**

- 结构：`src/server/wiring/similarity.js:29` `let runner = null;` → `:30 if (coverProvider) { … }`（域内构造，runner 不外露）→ `:65 const drive = createSimilarityDrive({ runner, listSelection });` → `:66 return { read, drive };`。`rg "return \{" src/server/wiring/similarity.js` 仅 `:66` 一处命中。
- 可运行反证：把出口拆回两处（coverProvider 分支内 `return { read, drive }` ＋ 尾部 `return { read, drive }`）后，`node --test tests/unit/similarity/683-runner-null.test.js` → **红**：`similarity export shape assembled 2 times, actual: 2, expected: 1`（`EXIT=1`，日志 `D:\tmp\b05m5-r11-b06-mut-red.log`）；恢复后 2/2 绿（`ℹ tests 2 … pass 2 … fail 0`）。形态断言不是恒真。

### B07 注销返回体与 `priority` 注入删除

**闭合。**

- `src/web/main.js:57-60` `subscribeSelectionChanged: (cb) => { selectionSubscribers = cb; }`——无返回体；注销唯一途径是 `:96-101` `beforeDestroy` 清 `selectionSubscribers = null`（同一持有者）。
- `src/server/waterfall/domain.js:38-44` `createWaterfallView({ repository, siteOriginOf, orderProjection, similarityOf, selectedArtistIds, clock })`——无 `priority`；`view.js` 全文无 `priority` 形参、无 displaySource 复算（展示来源仍只读 `order.js` 的 `card.displaySource`，`668-display-source-authority.test.js:45-49` 断言）。
- 无行为损失的可运行反证：给 `subscribeSelectionChanged` 加回返回体后 `1068-selection-wiring` ＋ `1041-stream-wiring` 5/5 仍绿（无消费者）；给 `domain.js` 加回 `priority` 注入后 `668-display-source-authority.test.js` 仍 1/1 绿（view 现实现不复算，注入是死参）；把 `metadata.js:57` 的 `getMeta` 从返回体删除后 `works-metadata.test.js` 键集断言红（`actual: ['applyTagsFromVisit','applyVisit']` vs `expected: […,'getMeta']`，`EXIT=1`，日志 `D:\tmp\b05m5-r11-b07-mut-red.log`）、`683-artist-of-crawl-work` 准入用例红（`TypeError: metadataRepo.getMeta is not a function`）——`getMeta` 有真实消费方，保留不是死面。

## §3 增量面结构四条（仅 11 个文件）

- **依赖接口不依赖实现**：`repository.js` 与平台仓的解包只在 `crawlRowOf / sourcesOf / versionRowsOf / cardOf` 四处出料口；`wiring/similarity.js` 只消费 `waterfallFoundation.repository / orderProjection / view` 的导出面；`main.js` 只装配既有导出实例。无新增深引用边。
- **单一职责**：`metadata.js` 只做元数据域（getMeta/applyVisit/applyTagsFromVisit，一个导出面）；`view.js` 只承载视图编排（当前模式是其唯一实例态职责）；`wiring/similarity.js` 只装配相似域（出口唯一）；`repository.js` 仍只做瀑布流读模（候选身份投影归属该问题，移走则 `admittedPagesOf` 全部输出共灭）。
- **组合优先于继承**：增量面无新增 `extends`；依赖仍走 `createXxx(deps)` 参数注入（`rg -n "extends " <增量面>` 0 命中）。
- **状态纪律**：增量面无新增模块级可变状态；`currentStrict` 是 `view.js` 工厂闭包内实例态（非模块级）；`@state-holder` 全仓 `rg` 0 命中、快照 `stateHolders=0`，登记与代码一致。单文件体积：增量面最大 `repository.js` 14000 B、`main.js` 18941 B，`CODE_COUNT=0`。

## §4 是否引入新问题

未发现。要点：① `getMeta` 回归是恢复既有真实消费面（`repository.js:87`），有键集断言＋准入用例双向锚定，不是补丁套补丁；② 撤销 `strict` 载荷把「当前模式」收回单一表示，`routes.test.js` 红绿对照证明不是绕判据；③ `view.js` 的 `currentStrictOf` 是新增导出但有唯一真实调用方（`wiring/similarity.js:55`），变异红证明不是死面；④ `crawlRowOf` 删 `roundId` 有投影用例变异红锚定。整改中报告自述的中间红（22 条）均已被后续修复收口，当前全量 0 fail（§5-1）。

## §5 gate 复核实际输出（仓外副本 `D:\tmp\b05m5-r11-20261121`，`src/tests` 与产品仓 `COPY_DIFFS=0`）

1. **`node --test` 全量**（含归档快照口径）：`ℹ tests 1193 / pass 1192 / fail 0 / skipped 1`，EXIT=0（`D:\tmp\b05m5-r11-node-test-final.log`）。初跑 1 例 `fetch` 环境失败（`task-routes.test.js:218` ui-prefs PUT，单独复跑通过），复跑两次均 1193/1192/0/1。
2. **e2e（list reporter，1068＋688，`--workers=1`）**：`3 passed (2.3m)` / `3 passed (2.9m)` 两次，逐例 `ok 1`、`ok 2`、`ok 3`（`D:\tmp\b05m5-r11-e2e-list.log`、`-list3.log`）。`run-e2e-1068.ps1` 本机在 `:49 Get-CimInstance` 处 `PermissionDenied`（沙箱拒绝 CIM，`SCRIPT_EXIT=1`）——环境触发点，脚本判定逻辑（`:82 PLAYWRIGHT_JSON_OUTPUT_NAME`、`:95-97 stats` 判定）与 r9 一致、未改坏；按主控实测 `vite exit 0 / expected=3 unexpected=0 / EXITCODE=0` 认 gate 绿，本席以独立 list 3/3 ok 佐证。
3. **单文件体积**：`src`/`tests` 钩子扩展名 `>20000 B` → **CODE_COUNT=0**（产品仓与副本各测一次）。`WaterfallPage.vue` 19886 B（不在本轮增量面）。
4. **四校验器**（副本补齐 ledger/artifacts 只读输入后）：`verify-batch-plan` → `PASS V1–V7`；`verify-schedule` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`verify-batch-table B05` → `PASS BATCH-TABLE B05`；`verify-readers` → `PASS ZERO-READER keys=1094`。
5. **归属快照**：`node tools/export-contract.mjs` → `SNAPSHOT modules=227 seq=29/30 missing=2 state=0`、`missing seq: 124,125`；副本快照 `stateHolders=0` 与 `rg -n "@state-holder" src` 0 命中一致。

## §6 观察项（非阻断，5 条）

1. `snapshot.js:47` 仍写 `filter` 字段（`freeze(sortedCards, filter, …)`），head 载荷已不读它；`view.js:57` 仍传 `{ strict }`。该中间态不影响正确性（head 不出料即无消费），彻底移除需动 `view.js` 的 freeze 调用面，留待下次触碰 `view.js` 时一并收口。
2. `main.js` 仍有 4 个模块级 `let`（authorization/library/recordFetcher/portObserver，存量组合根惰性接线，登记在 `ledger/legacy-audit.md`）；本轮快照 `state=0` 不含存量项，快照口径仍是「仅 `@state-holder` 登记」，建议另案统一（与 r9 相同观察，不属增量面）。
3. `689-reordered-strict.test.js:127-129` 的 B04 用例断言 `currentStrictOf()`，与生产消费方同型；但 `wiring` 覆盖目前仅此一条用例承载，后续若拆 `wiring/similarity.js` 建议同步补独立装配用例，避免单点承载。
4. e2e gate 脚本 `:49 Get-CimInstance` 在受限沙箱内 PermissionDenied 即整体退出 1；判定逻辑本身可用（主控实测 PASS）。建议后续把清残留服务改为不依赖 CIM 的实现（如按端口持有者清理），提升沙箱可用性。
5. 副本施工说明：`artifacts/B05/m5/legacy-similarity-constants.json` 与 `comparator-vectors.json` 需在副本补齐才能跑全量（681 两条用例引用），产品仓内均存在；属副本拷贝范围问题，非产品缺陷。
