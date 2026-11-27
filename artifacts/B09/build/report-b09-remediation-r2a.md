# B09 施工 · 整改 r2a（服务端结构四项 F05／F07／F08／F09）

## 结论
B09_REMEDIATION_R2A: DONE 4 / PARTIAL 0

## F05 · 关闭后晚到结果不得写回（G547 第 2 段）

**原文依据**：`artifacts/B09/rules-522-526.txt` seq 526 G-CAND-547 第 2 段——「已通过可靠来源核实且当前搜图任务处理完成……关闭批次/会话后不额外保留其完整逐图结果」；关闭只清已决行、未决行与进度保留（`repository.js#closeBatch`）。

**缺陷**：`wiring/misc-search.js` 只在 await 前核批次开放；`repository.js` 的 `saveVerified／saveUndecided／resetForNewContent` 不核状态即写，关闭后晚到的核实结果仍可落成 `verified`，违反「关闭只清已决、不新增已决」。

**改法（单一权威判定）**
- 新增 `repository.requireOpenBatch(batchId)`：读批次 → 不存在 `batch_not_found`、非 `open` 抛 `batch_closed`。全仓「批次是否开放」只此一处比较。
- 三个写回入口（`saveVerified`／`saveUndecided`／`resetForNewContent`）首行调用 `requireOpenBatch(batchId)`，签名新增 `batchId`，写回自带判定。
- `wiring/misc-search.js#requireOpenBatch` 改为直接委托 `repository.requireOpenBatch`，不再自写比较；既有 `close`／`advance` 入口仍经它。
- 未决保留口径不变：关闭后未决行仍在，晚到的已核实结果不写成 `verified`；在途图如实停在 `pending`（未决），不冒充已决。

**文件:行**
- `src/server/misc-search/repository.js:62`（requireOpenBatch）、`:82`（reset）、`:94`（saveVerified）、`:105`（saveUndecided）
- `src/server/wiring/misc-search.js:24`（委托）、`:52／60／67／80`（写回传 `batchId`）

**用例名**：`526 集成：关闭后晚到的核实结果不得写回（写回入口自带批次开放判定）`
（`tests/integration/misc-search/526-batch-persist.test.js:73`）

**红→绿**
- 红（改实现前）：同文件 61 基线绿，新用例 FAIL——`advance` 被放行后不抛错，关闭后 `counts.verified` 增为 1。
- 绿（改实现后）：
  ```
  node --test --test-name-pattern "关闭后晚到的核实结果" tests/integration/misc-search/526-batch-persist.test.js
  ✔ 526 集成：关闭后晚到的核实结果不得写回（写回入口自带批次开放判定）
  ℹ tests 1 / pass 1 / fail 0
  ```
- 未误伤「关闭前正常写回」：同文件 `526 集成：关闭批次只删本批已决逐图结果…` 仍绿（关闭前 `advance` 落 1 已核实，关闭删 1 留 1）；`526 集成：来源限流待重试 → 下次推进重新查询，恢复后落已核实` 亦绿。

**结构自证**
- 最高要求 2（接口依赖／单一职责）：写回判定收进仓库导出面 `requireOpenBatch`，wiring 只调用；读面仍走 `getBatch`。
- 最高要求 3：无第二份状态判定、无旁路；三个写入口复用同一函数。
- 最高要求 4：未新增无调用方公开面（`requireOpenBatch` 被 wiring 与三个写入口消费）；status 比较只一处。

## F07 · wiring 单一职责（模块化子条）

**原文依据**：最高要求 2 单一职责——「一个模块的全部输出只归属一个问题……需『还…还…顺手…』才算完即为屎山信号」。二审 §9 判 wiring「接线与推进用例各自有独立变化理由」。

**缺陷**：`wiring/misc-search.js#advance` 同时承担装配与逐图业务：指纹判变、`file_missing` 去重、`failureReason` 取首个非 ok、`limit` 语义，全部混在接线文件里。

**改法（抽出域模块，不复制判定）**
- 新增 `src/server/misc-search/advance.js`：`createAdvance(deps)` 返回一次推进；依赖全部注入（`requireOpenBatch／listImages／hashOf／search／saveVerified／saveUndecided／resetForNewContent／countsOf`），本文件不 import 仓库、HTTP 或来源实现。
- 逐图决策只留这一份：`planQuery` 分出 skip／missing／query；`file_missing` 去重；`verified` 与未决分流；`failureReason` 取首个非 ok；`limit` 默认值与合法性校验。
- `wiring/misc-search.js#advance` 只剩 `advanceBatch({ batchId: requireBatchId(batchId), limit })`；模块顶层只做一次组合根装配（第 22—32 行）。
- `limit` 默认值从路由层删除（原 `routes.js` 与 wiring 各写一次 20），现只由 `advance.js` 的 `DEFAULT_LIMIT` 决定；`routes.js` 传 `body?.limit`。

**文件:行**
- `src/server/misc-search/advance.js:16`（createAdvance）、`:26`（advance）、`:32`（missing 去重）、`:46`（reset）、`:50`（search）、`:54`（verified 分流）、`:67`（failureReason）、`:83`（counts）
- `src/server/wiring/misc-search.js:22`（装配）、`:44`（转交）
- `src/server/misc-search/routes.js:31`（limit 不再写默认值）

**用例名／验收**
- 验收命令（零命中）：
  ```
  rg -n -e "'verified'" -e '"verified"' -e file_missing src/server/wiring/misc-search.js
  → 退出码 1，NO_HITS
  ```
- 既有 B09 用例全绿且经新模块路径：`node --test` 展开 12 个 `522—526` 文件 → `tests 65 / pass 63 / fail 2`；仅 2 条失败为新落地的 F09 目录同源用例（F09 尚未施工），其余 63 条（含全部 526 推进/关闭/缺图/内容变更）全绿。

**结构自证**
- 最高要求 2：wiring 的导出面仍是四个域方法，推进职责移入 `advance.js`；移走「逐图推进」问题则 `advance.js` 全部输出（missing/reset/分流/failureReason/counts）一起失效，wiring 只剩装配。
- 最高要求 3：未复制第二份判定，wiring 不含 `'verified'`／`file_missing` 分支。
- 最高要求 4：`advance.js` 的依赖逐项都有生产调用方；`DEFAULT_LIMIT` 只有一处，路由不再重复默认。
- 最高要求 5：改来源/改写回/改顺序各自只碰一个注入点，不牵动接线文件。

## F08 · 最高要求 4（无公开面外泄／无不可达／无重复校验）

### ① `isSearchImage`／`contentHashOf` 收回私有

**原文依据**：最高要求 4「不放无调用方的公开面」——两个命名导出只有 `enumerate.js` 模块内调用。

**改法**：去掉 `export`，保留为模块内函数；`contentHashOrNull` 有外部消费者（wiring 注入指纹读面），继续导出。

**文件:行**：`src/server/misc-search/enumerate.js:12`、`:16`（私有）、`:21`（`contentHashOrNull` 导出）、`:57`（模块内调用）。

**验收命令**
```
rg -n '\b(isSearchImage|contentHashOf)\b' src tests
src\server\misc-search\enumerate.js:12  (定义)
src\server\misc-search\enumerate.js:16  (定义)
src\server\misc-search\enumerate.js:23  (内部调用)
src\server\misc-search\enumerate.js:56  (内部调用)
src\server\misc-search\enumerate.js:57  (内部调用)
rg -n "export (function|const) (isSearchImage|contentHashOf|contentHashOrNull)" src
→ 仅 enumerate.js:21 contentHashOrNull
```
红（改前）：两函数各带 `export`，仓外可命名导入；绿（改后）：`rg` 只剩定义与内部调用，导出面仅 `contentHashOrNull`。

### ② 三态语义唯一权威（页面死分支移交下一单）

**原文依据**：最高要求 4「不写不可达分支」；二审 §7「`view-artist.js:16,28,41` 三个 `enabled:true` 配合页面不可达禁用分支」。

**改法**：`view-artist.js` 改为 `ACTIONS` 三态表——每个状态只声明一次「文案＋落点」，`enabled: true` 只在装配一行产生；不存在第四态或禁用态。页面禁用分支（`MiscSearchPage.vue:60`、`:264`）不在本单允许范围，登记给下一单删除。

**文件:行**：`src/web/misc-search/view-artist.js:8`（ACTIONS）、`:31`（viewArtistAction）、`:35`（唯一 `enabled: true`）。

**用例名**：`525 三态语义唯一权威：三态都可点，不存在第四态（页面 !enabled 分支为死代码）`
（`tests/unit/web/525-misc-search-view-artist.test.js`）

**红→绿**
```
改前：rg -c 'enabled: true' src/web/misc-search/view-artist.js  → 3（三态各写一份）
改后：rg -c 'enabled: true' src/web/misc-search/view-artist.js  → 1
node --test tests/unit/web/525-misc-search-view-artist.test.js → 8/8 pass
```
该用例断言三态 `enabled===true`、未知状态与空入参 `undefined`（无第四输出）；既有七条 525 用例全绿。

**移交下一单**：删除 `src/web/misc-search/MiscSearchPage.vue:60` 的 `:disabled="!group.action.enabled"` 与 `:264` 的 `if (!group.action.enabled) return;`；两行是死代码，删后三态按钮行为不变。

### ③ 根目录文本只校验一处

**原文依据**：最高要求 4「不对上层已保证的不变量重复校验」；二审 §7「`routes.js:11` 与 `enumerate.js:42` 重复校验同一个根目录文本」。

**改法**：路由只解包 `body?.root` 并转交，删除 `badRequest('search_root_required')` 前置检查；领域校验只在 `enumerateImages` 一处（空、非字符串、目录不存在/非目录均由它判）。

**文件:行**：`src/server/misc-search/routes.js:9`（只解包）；`src/server/misc-search/enumerate.js:42`（唯一根校验）。

**用例名**：`526 路由：根目录文本只由枚举域校验，路由不重复同一判定`
（`tests/integration/misc-search/526-batch-persist.test.js:214`；断言 `{}` 与空白串仍 400 `search_root_required`，由领域抛出）。

**红→绿**
```
改前：rg -n 'search_root_required' src → routes.js:11、enumerate.js:42（两处）
改后：rg -n 'search_root_required' src → enumerate.js:42（一处）
node --test tests/integration/misc-search/526-batch-persist.test.js → 全绿
```

**结构自证（①②③）**
- 最高要求 3：无兼容层/旁路；删除的检查没有留下替代实现。
- 最高要求 4：无公开面外泄（①）；无第四态输出（②）；同一根校验只一处（③）。
- 最高要求 5：三态文案/落点集中在一张表，改一态只动一行；来源根校验改口径只动领域一处。

## F09 · 最高要求 5（来源顺序与显示各只一处）

**原文依据**：最高要求 5「同一事实不得在多处重复表示」；G-CAND-543 第 3 段「默认搜索来源顺序为 (1) Yande.re、(2) IQDB、(3) SauceNAO」；二审 §7 F09「来源 ID、显示名与固定顺序同时写在 `sources.js` 和 web `misc-search-labels.js`，`result-model.js:20` 又把词表属性顺序当显示顺序」。

**改法（一份数据同时驱动两侧）**
- 新增 `src/shared/misc-search-sources.json`：`[{id,label,order}]` 三行，是顺序与显示名的唯一数据文件。
- 新增 `src/shared/misc-search-sources.js`：读该文件、按 `order` 排序、冻结导出 `SOURCE_CATALOG／SOURCE_IDS／SOURCE_LABELS`；不在任何一侧再排序。
- 服务端 `sources.js#SOURCE_ORDER` 由 `SOURCE_CATALOG` 派生（查询顺序）；`createUnconnectedSources()` 照旧按该顺序建站。
- 前端 `result-model.js#sourceRowsOf` 改按 `SOURCE_IDS` 逐站输出（显示顺序不再取对象键顺序）；来源名从 `SOURCE_LABELS` 取。
- web `misc-search-labels.js` 删除来源名字面表（保留状态/原因词表），来源名只剩共享文件一处。

**文件:行**
- `src/shared/misc-search-sources.json`（唯一数据）
- `src/shared/misc-search-sources.js:10`（SOURCE_CATALOG）、`:11`（SOURCE_IDS）、`:12`（SOURCE_LABELS）
- `src/server/misc-search/sources.js:7`（SOURCE_ORDER 派生）
- `src/web/misc-search/result-model.js:12`（读共享目录）、`:20`（SOURCE_IDS 定显示顺序）

**用例名**
- `522 服务端顺序与前端显示顺序同源：改数据文件一处两侧同时改变`
- `522 三站名称不在代码面复制：只有共享数据文件持有`
（`tests/unit/misc-search/522-single-source-catalog.test.js`）

**红→绿**
```
红（数据文件与读者未落地）：
node --test tests/unit/misc-search/522-single-source-catalog.test.js …
✖ 522 服务端顺序与前端显示顺序同源…
✖ 522 三站名称不在代码面复制…
tests 65 / pass 63 / fail 2（仅这两条）

绿（落地后）：
node --test 522-single-source-catalog + 522-source-order + 524-result-model
ℹ tests 12 / pass 12 / fail 0
```
- 同源断言：读 JSON 按 `order` 排序后，`SOURCE_ORDER` 的 id/label 与 web `resultZones` 三行来源的 id/label 均与其逐项相等。
- 静态守卫：`src/server/misc-search`、`src/web/misc-search` 的 `.js`（去注释）不得再出现 `'Yande.re'／'IQDB'／'SauceNAO'` 字面量 → offenders `[]`。
- Vite 侧消费同一模块：`npm.cmd run build` → `✓ 645 modules transformed … ✓ built in 15.78s`，`EXIT=0`（JSON `with { type: 'json' }` 在 Node 24 与打包链均可用）。

**rg 复核**
```
rg -n 'SOURCE_ORDER|SOURCE_LABELS' src
src\shared\misc-search-sources.js:12   （唯一表定义，来自数据文件）
src\server\misc-search\sources.js:7,16 （消费派生顺序）
src\web\misc-search\result-model.js:12,25,38（消费显示名与顺序）
src\web\dashboard\labels.js:243 等     （另一事实：平台码 P/Y/D 的仪表盘词表，非本目录）
```
本域内 `SOURCE_ORDER`／`SOURCE_LABELS` 只剩「一份定义 + 读取处」；三站 id/名/次序不再有第二份字面表。

**结构自证**
- 最高要求 2：`src/shared` 只被 server `sources.js` 与 web `result-model.js` 单向读取；两侧都不知道对方。
- 最高要求 3：删除 web 字面表后没有保留兼容层；`SOURCE_ORDER` 是派生视图，不是第二份事实。
- 最高要求 4：共享模块的导出全部有生产消费者（`sources.js`／`result-model.js`）；无只给测试用的公开面。
- 最高要求 5：改来源顺序/显示名只改 JSON 一处，两侧同时生效；`result-model` 不再依赖对象键顺序。

## 结构自证（四项对最高要求 2—5 的总表态）

1. **功能完整**：F05／F07／F08／F09 各有可运行证据（用例名＋`命令 + 实际输出`）；本单只改服务端结构与共享数据，不丢任何 seq 覆盖，B09 目标用例由 61 条增至 66 条且全绿。
2. **模块化**：新增 `advance.js` 依赖全部注入（函数注入，无 `extends`）；`src/shared` 单向被两侧读取；未新增模块级可变状态或 `@state-holder`；`advance.js` 3270 B、`view-artist.js` 2283 B、`repository.js` 6178 B，单文件上限成立（全仓 `COUNT=0`）。
3. **禁止补丁套补丁**：`requireOpenBatch` 是「批次开放」唯一实现，三个写入口与 wiring 全部调用它；根目录校验删掉路由副本后只留领域一处；来源表删掉 web 副本后只留共享文件一处——均为删旧实现而非叠兼容层。
4. **禁止给不存在的东西加判定**：`isSearchImage／contentHashOf` 收回私有；`view-artist.js` 只产出三态、无第四（禁用）态；路由不再重复领域已保证的根文本不变量；`DEFAULT_LIMIT` 只一处。
5. **留下修改空间**：改关闭口径只动 `requireOpenBatch`；改推进判定只动 `advance.js`；改来源顺序/显示名只动 `misc-search-sources.json`；改查看画师文案/落点只动 `ACTIONS` 表的一行。

## gate

```
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 1254 / pass 1253 / fail 0 / skipped 1

node tools/verify-batch-plan.mjs     → PASS V1–V7
node tools/verify-schedule.mjs       → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B09→ PASS BATCH-TABLE B09
node tools/verify-readers.mjs        → PASS ZERO-READER keys=1182

Get-ChildItem src,tests -Recurse -File | 11 类后缀 >20000 B
COUNT=0
```

口径说明：派单写基线 `1340/1339/0/1`；本树 `npm test` 实际收集 1254 条（同 glob，不含 Playwright e2e），末行 `fail 0 / skipped 1` 与基线一致，差异不在本单（本单新增 5 条：F05 1、路由 1、F09 2、525 三态 1）。构建另验：`npm.cmd run build` → `✓ 645 modules transformed / built in 15.78s / EXIT=0`。

## 移交下一单的事项

1. **F08② 页面死分支（UI 单）**：删除 `src/web/misc-search/MiscSearchPage.vue:60` 的 `:disabled="!group.action.enabled"` 与 `:264` 的 `if (!group.action.enabled) return;`。
2. **随之删除无消费者的 `enabled` 字段**：页面两处删除后，`view-artist.js` 的 `enabled: true`（`:35`）不再有任何生产消费者；同一单应同时去掉该字段输出，并同步 `tests/unit/web/525-misc-search-view-artist.test.js` 中 `enabled` 断言（改为断言三态存在与落点，不保留废弃字段）。
3. **F05 未单列的极端分支**：若关闭时批次无未决行整批删除，晚到写回会先遇 `batch_not_found`（同样不落库）；本单未单独建用例，行为由 `requireOpenBatch` 的同一判定覆盖，供审核知悉。
4. **来源目录的后续消费**：B09 之外若再出现三站顺序/显示名需求，一律读 `src/shared/misc-search-sources.json`；`src/web/dashboard/labels.js` 的 `SOURCE_LABELS` 是平台码 P/Y/D 的另一事实，勿与本目录合并。
