# B09 整改 r1（一审 r2 FAIL 2 后）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）；逐条自证见 §8。
来源：`artifacts/B09/review/B09-build-first-r2.md` §7-N1／§3-①／§7-N2／§8-6／§8-1、§8-2。
交付顺序：用例（红）→ 实现（绿）；每条 seq 至少一条用例，文件名以 seq 开头。

## 1. 红态总览（实现前实跑）

| 项 | seq | 用例 | 红态实测 |
|---|---|---|---|
| R1 | 524 | `tests/unit/misc-search/524-verified-evidence.test.js`：`524 已核实行从真实 SQLite 读回逐站状态…` | `attempts=null`，断言 `[['yande','verified']]` 失败 |
| R1 | 524 | 同文件：`524 已核实行前端映射不再三站全 absent…` | `actual: ['absent','absent','absent']` / `expected: ['queried','not_queried','not_queried']` |
| R1 | 526 | `tests/unit/misc-search/526-persist-undecided.test.js`：`526 未决原因与检查点分别落库…` | 旧断言 `attempts===null` 失败（已改为逐站状态） |
| R1 | 526 | `tests/integration/misc-search/526-batch-persist.test.js`：`526 集成：关闭批次只删本批已决逐图结果…` | 读回已核实行 `attempts` 为 `null` |
| R2 | 525 | `tests/unit/web/525-misc-search-view-artist.test.js`：`525 未登记：可点进入…` | `enabled: false, expected: true` |
| R2 | 525 | 同文件：`525 未登记且无平台身份…` | `target: null, expected: {kind:'artist-search', term:'画师丙'}` |
| R2 | 525 | 同文件：`525 点未登记入口：写三处既有会话态…` | 无 target 可点，落点断言失败 |
| R4 | 526 | `tests/unit/web/526-close-reload.test.js` | `ERR_MODULE_NOT_FOUND: src/web/misc-search/batch-close.js` |
| R5-1 | 524 | `tests/unit/web/524-misc-search-result-model.test.js`：`524 状态与原因只经一张词表…` | `actual: 'not_connected' / expected: '未接入'` |

汇总：`node --test`（R1 三文件）`18 tests / 14 pass / 4 fail`；R2 单文件 `7 / 4 / 3`；
R4 单文件 `1 / 0 / 1`；R5 单文件 `5 / 4 / 1`。

## 2. R1（阻断 · seq 524，N1）已核实图保留逐站查询状态

原文（G-CAND-545 rule 3）：「每张原图仍有独立可追踪的本地路径/文件标识、缩略图、**逐来源 Yande/IQDB/SauceNAO 实际查询状态**、可信原作品链接、匹配候选及冲突证据」。

改法（只用现有 `attempts`／`notQueried` 一份表示，不建第二张表、不加「是否已决」布尔）：

1. `saveVerified` 收 `attempts`／`notQueried`，按与未决行相同的形状写进 `evidence`：
   `src/server/misc-search/repository.js:82`（签名为 `{..., attempts, notQueried}`）、
   `:86`（`evidence = ?`），写入点唯一。
2. 调用方把 `searchImage` 已产出的两份事实原样传入，不在 wiring 二次推导：
   `src/server/wiring/misc-search.js:68`、`:73`（`attempts: result.attempts, notQueried: result.notQueried`）。
3. 迁移就地改（未发布基线，未新增 021）：删掉「`verified ⇒ evidence IS NULL`」，
   仍保留 `verified ⇒ verified_artist_id + original_url` 与「未决行不得带已核实画师」：
   `src/server/db/migrations/020_misc_search.sql:32`、`:33`。
4. 关闭批次仍只删 `status='verified'` 行（`repository.js:105`），逐站状态只服务当前结果页，不构成跨会话历史。

红态实跑（实现前）：
```
✖ 524 已核实行从真实 SQLite 读回逐站状态…（attempts=null）
✖ 524 已核实行前端映射不再三站全 absent…
  actual:   [ 'absent', 'absent', 'absent' ]
  expected: [ 'queried', 'not_queried', 'not_queried' ]
✖ 526 未决原因与检查点分别落库…（旧断言 attempts===null）
✖ 526 集成：关闭批次只删本批已决逐图结果…（读回 attempts=null）
tests 18 / pass 14 / fail 4
```

绿态实跑（实现后）：
```
node --test tests/unit/misc-search/524-verified-evidence.test.js \
  tests/unit/misc-search/526-persist-undecided.test.js \
  tests/integration/misc-search/526-batch-persist.test.js
ℹ tests 18 / pass 18 / fail 0
```

证据落点：`tests/unit/misc-search/524-verified-evidence.test.js`（三条：SQLite 读回、前端映射、CHECK 反例）、
`tests/unit/misc-search/526-persist-undecided.test.js:65` 起（旧错误契约改为逐站状态）、
`tests/integration/misc-search/526-batch-persist.test.js`（wiring 端到端读回）。

## 3. R2（阻断 · seq 525，一审 §3-①）`unregistered` 接回既有画师流程

原文（G-CAND-546 rule 3）：「当点击的可信画师尚未入库时，只允许**进入现有「一次处理一位画师」的搜索、证据复核、身份确认及添加流程**，最终仍须用户明确核实与确认」。

改法（不新建第二套注册）：

1. `view-artist.js` 的 `unregistered` 分支改为可点，落点是既有侧栏检索：
   `src/web/misc-search/view-artist.js:27`（`enabled: true`）、`:30`（按钮旁提示）、`:32`（`kind: 'artist-search'`）。
   检索词取 `accountUid ?? artist.name`：平台命中预填可信 UID；IQDB/SauceNAO 算法命中无平台 UID，
   只以画师名作检索提示，不伪造 UID。
2. 落点只写 `shell/store.js` 三处既有会话态：`src/web/misc-search/open-artist.js:9-12`
   （回检索模式 → `setPanelSearch(term)` → `setViewingArtist(null)` → `setPanelOpen(true)`）。
   清空旧查看对象，避免侧栏仍停在上一位画师。
3. 按钮文案仍为「核实并添加画师」，旁注 `VIEW_ARTIST_HINTS.unregistered`＝
   「下一步需在画师侧栏人工确认并添加；本页不新建画师」：
   `src/web/misc-search/misc-search-labels.js:55`、`src/web/misc-search/MiscSearchPage.vue:61-68`。
4. 交付边界：最终「确认并添加」仍依赖 `@B03 seq 505`（`artifacts/B03/fill.json` G-CAND-526 `未实现`）。
   本批只交付入口与检索预填，不补 505、不假装已通；`registerArtist()` 仍是**零生产调用方**。

红态实跑（实现前）：
```
✖ 525 未登记：可点进入既有画师侧栏检索… actual: false / expected: true
✖ 525 未登记且无平台身份… actual: null / expected: { kind: 'artist-search', term: '画师丙' }
✖ 525 点未登记入口：写三处既有会话态…（无 target 可点）
tests 7 / pass 4 / fail 3
```

绿态实跑（实现后）：
```
node --test tests/unit/web/525-misc-search-view-artist.test.js
ℹ tests 7 / pass 7 / fail 0
```

反向断言：`tests/unit/web/525-misc-search-view-artist.test.js` 的 `525 点未登记入口…`
核对 `ui.panelSearch === '777'`、`ui.viewingArtistId === null`、`ui.panelOpen === true`，
并核对本域 api 仍只有四个既有端点（无建画师端点）；`525 未登记且无平台身份…` 核对 target 不携带 `artistId`。

行为边界（为何只预填、不代跑检索）：既有侧栏的规则是「输入过程不发请求、提交才发」
（`ArtistPanel.vue:271-284` `onSubmit`；`panel-model.js` 注释「输入过程不发请求」）。
侧栏未开时，`setPanelOpen(true)` 触发挂载，`restoreSearch()` 按会话态自动应用该检索词
（`ArtistPanel.vue:252-254`、`:353-356`）；侧栏已开时只更新检索框，由用户按「搜索/Enter」提交——
不新增「外部强制搜索」通道，避免与上述既有规则打架。

## 4. R3（必改 · 文字）「零调用方」→「零生产调用方」

原文要求：结论方向不变，只把不实文字改准——`registerArtist()` 有测试调用方。

- `artifacts/B09/build/report-b09-web.md:61` 改为「**零生产调用方**（全仓 `rg "registerArtist\("`
  另有测试调用方，生产代码零调用）」。
- `src/web/misc-search/view-artist.js:25` 注释同步为「零生产调用方」。

实测：`rg -n "registerArtist" src tests` 在 `tests/unit/identity/societies.test.js`、
`tests/integration/artist-panel/sup-13-restart-snapshot.test.js` 等处有测试调用；`src/` 内零调用。

## 5. R4（必改 · 观察 6）关闭全部已决批次后不再回读已删批次

现状：`repository.closeBatch` 在 `remaining===0` 时连批次行一起删（`repository.js:105-108`），
而页面 `close()` 随后 `refresh(result.batchId)` → `GET` 抛 `batch_not_found`，用户看到「关完报错」。

改法（页面去向只留一处判定，判定依据是服务端已返回的 `batchKept`，不猜）：

1. 新增 `src/web/misc-search/batch-close.js:5-13`：`closeAndReload({ closeBatch, readBatch, batchId, apply })`——
   `batchKept===false` 时 `apply(null)` 并返回 `null`，**不发第二次读**；`batchKept===true` 才 `readBatch`。
2. `MiscSearchPage.vue` 的 `close()` 只调这一个入口，关闭成功即回空态（同时清 `selected`／`openGroups`）：
   `src/web/misc-search/MiscSearchPage.vue:248-259`。
3. 服务端不变：关闭仍删 `status='verified'` 行、无剩余才删批次（`repository.js:105-108`），
   与 526「关闭批次删除已决逐图结果」一致。

红态实跑（实现前）：`tests/unit/web/526-close-reload.test.js` → `ERR_MODULE_NOT_FOUND:
src/web/misc-search/batch-close.js`（`tests 1 / pass 0 / fail 1`）。

绿态实跑（实现后）：
```
node --test tests/unit/web/526-close-reload.test.js
✔ 526 关闭全部已决批次后不再发 GET：直接回空态且无错误态
✔ 526 批次保留时才回读：未决项仍在同一批次进度里
ℹ tests 2 / pass 2 / fail 0
```

用例断言：`calls === [['close', 9]]`（只有关闭一次、无 `read`）、`applied === null`、未抛错（页面无错误态）；
对照用例断言 `batchKept===true` 时 `calls === [['close',9],['read',9]]` 且回读载荷被应用。

## 6. R5（必改 · 观察 1／2）一张词表；删不可达分支

### R5-1 状态词与来源实际用词不一致（观察 1）

原文口径：同一事实只有一张词表。选「统一来源侧状态词」方向——**词表补实际键**，不另造映射层：

- 来源实际返回 `status: 'limited'`（`tests/unit/misc-search/523-stop-on-verified.test.js:124`、
  `tests/integration/misc-search/526-batch-persist.test.js:230`），而词表只有 `rate_limited`。
  `ATTEMPT_STATUS_LABELS` 的键改为 `limited`：`src/web/misc-search/misc-search-labels.js:16-22`。
- 原因词 `rate_limited`／`deadline_exceeded`／`not_connected` 原先经 `String(attempt.reason)` 直出英文。
  合并为一张 `REASON_LABELS`（同一原因既可能是 `attempt.reason`，也可能是图的 `failure_reason`），
  删除原 `FAILURE_REASONS`：`misc-search-labels.js:26-33`。
- 唯一消费点改经 `labelOf(REASON_LABELS, …)`：`src/web/misc-search/result-model.js:31`（attempt.reason）、
  `:56`（failureReason）。`labelOf` 对未登记键仍保留原文（不臆造说法）。

说明：`failureReason` 写入端仍是 `wiring/misc-search.js:75-77` 的
`attempts.find(status !== 'ok')?.reason ?? 'source_failed'`，所以 `not_connected`/`rate_limited`/`deadline_exceeded`
都会出现在这张表里；`file_missing`/`source_failed` 同表覆盖，不留第二份。

红态实跑（实现前）：`✖ 524 状态与原因只经一张词表…  actual: 'not_connected' / expected: '未接入'`
（`tests 5 / pass 4 / fail 1`）。

绿态实跑（实现后）：`node --test tests/unit/web/524-misc-search-result-model.test.js`
→ `ℹ tests 5 / pass 5 / fail 0`（断言 `limited→受限`、`timeout→超时`、`rate_limited→来源限流`、
`deadline_exceeded→查询超时`、`not_connected→未接入`）。

### R5-2 `unknown_state` 不可达分支（观察 2）

服务端 `view.js#artistViewOf` 只产 `registered`／`unregistered`／`disputed` 三态。
按最高要求 4 删除兜底分支与其词表键，不新增回退：

- `src/web/misc-search/view-artist.js:37-45` 之后不再有第四种返回；`VIEW_ARTIST_REASONS` 整表删除
  （禁用态已不存在，键无处可指）。
- `src/web/misc-search/misc-search-labels.js` 现只留 `VIEW_ARTIST_HINTS`（未登记按钮的下一步提示）。
- 页面不再引用 `REASON_TEXT`／`action.reason`：`MiscSearchPage.vue:61-68` 改用 `action.hint`。

实测：`rg -n "unknown_state|VIEW_ARTIST_REASONS|FAILURE_REASONS" src tests` → 零命中。

## 7. gate 实测（本批收口口径）

| 项 | 命令 | 实测 |
|---|---|---|
| B09 十文件 | `node --test`（522/523/524×2/525×2/526×2 单元 + 525/526×2 集成 + 524/525/526 web） | `tests 61 / pass 61 / fail 0` |
| 全量 | `node --test` | `tests 1329 / pass 1328 / fail 0 / skipped 1` |
| 单文件体积 | 十一种扩展名扫 `src,tests`，`>20000` | `COUNT=0`（本批最大件 `MiscSearchPage.vue` 14 270 B） |
| 批量计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次表 | `node tools/verify-batch-table.mjs B09` | `PASS BATCH-TABLE B09` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1195`（本批无新增导出面） |
| 构建 | `node node_modules/vite/bin/vite.js build` | `✓ built in 18.99s`，`EXIT=0` |

迁移命名：`020_misc_search.sql` 就地改，未新增 `021_*`；017—019 未触碰。

## 8. 五项自证（逐条表态）

1. **功能完整**：R1—R5 每条都有可运行证据，且红态→绿态都留了实跑记录（§1—§6）。
   seq 524 三条用例（含真实 SQLite 读回）、seq 525 三条、seq 526 三条（含关闭不再回读）；
   seq 522/523 未改动，原用例仍在 61 条内全绿。未交付部分只有 §3-④ 的 `@B03 seq 505`，
   已在 §3-④ 写明依赖点与本批边界，不冒充已实现。
2. **模块化**：
   - 依赖单向：`batch-close.js` 只吃注入的 `closeBatch`/`readBatch`，不 import 组件、不碰网络；
     `open-artist.js` 仍只 import `shell/store.js`；`misc-search/*` 无新增反向 import。
   - 单一职责：`batch-close.js` 的全部输出（是否回读、回读到什么）只归属「关闭后页面去向」一个问题，
     移走它则关闭后回读行为一起失效（页面不再有第二处 `batchKept` 判定）。
     `view-artist.js` 仍只管「三态→按钮文案/可用性/落点」，未把检索执行搬进来（执行在 `open-artist.js`）。
     另记一处**既有**（非本批改动）：`result-model.js` 同时负责「四区载荷→渲染行」与「逐图来源状态→渲染行」，
     两者由同一份载荷派生、当前由页面一处消费；本轮不拆，作为单一职责候选信号交审核席判定。
   - 组合优先：本批零新增 `extends`；`closeAndReload` 走依赖注入，未建类、未改继承链。
   - 状态纪律：无新增模块级可变状态，未新增 `@state-holder`；会话态仍只经 `shell/store.js` 既有函数写入。
   - 单文件 ≤ 20 KB：`COUNT=0`（本批最大 14 270 B）；新增文件最大 2 134 B。
3. **禁止补丁套补丁**：`020_misc_search.sql` 就地改，没有 021 补丁；逐站状态只有 `evidence` 一处表示，
   `attempts`/`notQueried` 两份事实由 `searchImage` 唯一产出、`saveVerified`/`saveUndecided` 同一形状写入；
   状态与原因词只有 `ATTEMPT_STATUS_LABELS` + `REASON_LABELS` 两张表，删掉旧 `FAILURE_REASONS` 不留兼容层；
   关闭后去向只有 `closeAndReload` 一处。
4. **禁止给不存在的东西加判定**：删掉不可达的 `unknown_state` 分支及其词表键（服务端只出三态）；
   不再对 `action.reason` 做「可能为空」的页面兜底，改由 `hint` 直接给出既有文案；
   `closeAndReload` 只判服务端已返回的 `batchKept`，不另设「批次可能不存在」的预检；
   未新增无调用方的公开面（`verify-readers` 仍 PASS，keys 未增）。
5. **必须留下良好的修改空间**：加一种查询原因只改 `REASON_LABELS` 一处；
   加一种画师态只改 `view-artist.js` 一处（`view.js` 是其唯一来源）；
   改关闭后去向只改 `batch-close.js` 一处。同一事实不重复表示：已决/未决共用 `evidence`，
   词表不重复（`FAILURE_REASONS` 已并入），关闭判定不在页面重复一次。
