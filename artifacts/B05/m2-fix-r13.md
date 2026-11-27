# B05 M2 · 整改 r13（闭合二审全量 r12 的 M2S12-01、M2S12-02）

- 对象：`artifacts/B05/m2-second-review-r13.md`（`FAIL/2`）
- 基线候选：`FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d`
- 判据：`AGENTS.md` 顶部五项最高要求（原文照抄见派单 §0，本报告 §5 逐条自证）
- 纪律执行：未 `git commit`／`checkout`／`stash`；未改方案文档、`ledger/`、`fill.json`、`rule-table.md`、`m2-report.md`、`m2-seq-table.md`、既有审核报告、`sources/frozen/`、`playwright.config.js`、20 KB 阈值；未扩边到 M3。

## §1 逐条

### M2S12-01（第 4 项）· 数组消费端重复补空 —— 四处全删

| # | 位置（修后行号） | 修法 | 为何不是补丁 | 是否新增公开面 | 用例／实跑 |
|---|---|---|---|---|---|
| 1 | `src/web/waterfall/waterfall-model.js:26` | `(items ?? []).find(...)` → `items.find(...)` | 权威保证在生产端：`Page.items` 初值 `[]`（`WaterfallPage.vue:62`），成功载荷只取 `snapshot.head` 的 slice 数组（`WaterfallPage.vue:144` 直接 `payload.items`），`anchorWorkOf` 唯一调用点 `WaterfallPage.vue:156` 传 `this.items`；把补空挪到调用方才是补丁 | 否（函数签名与导出不变） | 空页 `anchorWorkOf([]) === null`；`[{workId:7}]`→`7`；`[{workId:null},{workId:9}]`→`9` |
| 2 | `src/web/waterfall/waterfall-model.js:36-38` | `(card.sources ?? []).find(...)` → `card.sources.find(...)`；末尾 `?? null` 保留（把 `find` 的 `undefined` 归一为本函数声明的 `null` 返回契约，是真实结果不是补空） | `repository.sourcesOf:28` 的 SQL `all` 恒产数组，`cardOf:53/76` 原样承载；补空处不在生产者 | 否 | `displaySource:null`→`null`；无匹配行→`null`；已确认失效→`null`；命中行返回原行（`pickedRow:"Y"`） |
| 3 | `src/web/waterfall/WaterfallMasonry.vue:40` | `items: { type: Array, default: () => [] }` → `items: { type: Array, required: true }` | 缺省数组＝在消费端伪造上游保证；改为声明契约（唯一宿主 `WaterfallPage.vue:16` 显式传 `:items="items"`） | 否（同一 prop，仅收紧声明；无新 prop／新事件／新方法） | prop 行无 `default`；`waterfall` e2e 44 passed（真实挂载路径全绿） |
| 4 | `src/server/waterfall/filter.js:13` | `(blacklist ?? []).map(...)` → `blacklist.map(...)` | 唯一生产调用 `view.js:21` 传 `currentBlacklist`，必经 `parseBlacklistPref`（缺失偏好归一 `[]`）与 `validatePrefValue`（保证数组 JSON）；再在谓词里补空＝第二处表示同一事实 | 否 | 空名单全保留 3；大小写不敏感 2；非命中词 3 |

**测试侧调整（唯一一处测试改动）**：`tests/unit/waterfall/filter.test.js:21-23`
删掉 `assert.deepEqual(applyBlacklist(cards, null).length, 3);`——该断言要求生产代码为人为 `null` 补空，即测不可达分支（上游 `parseBlacklistPref` 已归一 `[]`）。同一用例内既有的空数组断言保留，并补 `assert.deepEqual(applyBlacklist(cards, []), cards)`（真实空集合＝恒等，不削弱语义）。用例总数不变（删除的是用例内断言，不是 `test()`）。

**未动的合法业务结果**（全部保留并有断言）：空页 `null` anchor、无展示来源 `null`、无匹配行 `null`、空名单全保留、无 anchor 不阻断。

### M2S12-02（第 4 项）· 列放置重复夹取 —— 删除

- 位置：`src/web/waterfall/layout-model.js:49`（原 `const count = Math.max(1, columns | 0);`）
- 修法：改为 `const tops = new Array(columns).fill(0);`，循环上界与比较直接使用 `columns`（`:52`）；`Math.max` 与 `| 0` 全删，最短列放置算法与 `columnCount:13-19` 的偏好／断点语义未改。
- 为何不是补丁：唯一生产调用 `WaterfallMasonry.vue:76` 传 `this.cols`，其值源自 `columnCount` 的偏好／断点结果；夹取是第三处重复表达「列数必为正整数」。未在调用方加判断，未新增上限或状态。
- 是否新增公开面：否（`placeColumns` 签名、返回形状不变）。
- 用例／实跑：手写几何 `placeColumns([16000,300,300,300],1)`、`([1000,300,300,300],3)` 逐值不变（期望值手写，不复用同一条公式）；真实 `waterfall` e2e 44 passed（含多列／长图／旋转用例）。

## §2 修前红 / 修后绿

证据目录：`artifacts/B05/evidence/m2-fix-r13/`（探针脚本 `m2s12-01-probe.mjs`、`m2s12-02-probe.mjs`，四份 before/after 输出，以及本轮**临时还原复跑**的 `r13-red-01.txt`／`r13-red-02.txt`）。

复跑方式（派单 §4.3）：先备份四个源文件 → 按基线原文把五处回退（`(items ?? [])`、`(card.sources ?? [])`、`default: () => []`、`(blacklist ?? [])`、`const count = Math.max(1, columns | 0)` 与 `count` 上界）→ 跑两条探针得 exit=1 → `cp` 回备份并 `cmp` 四文件逐字节一致（`RESTORE_BYTE_IDENTICAL`）→ 复跑两条探针 `PASS` → 收尾指纹回到 `e9bbdd44…`（§4）。

```
$ node D:/tmp/m2s12-01-probe.mjs   # 临时还原后
exit=1
CHECK_ARRAY_REPAIR_SITES={"hits":["src/web/waterfall/waterfall-model.js:26:const first = (items ?? []).find((c) => c.workId != null);","src/web/waterfall/waterfall-model.js:36:return (card.sources ?? []).find(","src/web/waterfall/WaterfallMasonry.vue:40:items: { type: Array, default: () => [] },","src/server/waterfall/filter.js:13:const words = (blacklist ?? []).map((w) => String(w).toLowerCase());"],"ok":false}
$ node D:/tmp/m2s12-02-probe.mjs   # 临时还原后
exit=1
CHECK_COLUMNS_REPAIR_SITES={"hits":[{"line":49,"text":"const count = Math.max(1, columns | 0);"}],"ok":false}
$ cmp ×4 → RESTORE_BYTE_IDENTICAL ; node D:/tmp/m2s12-01-probe.mjs → M2S12_01_CONTRACT: PASS ; node D:/tmp/m2s12-02-probe.mjs → M2S12_02_CONTRACT: PASS
```

### M2S12-01 修前（`m2s12-01-before.txt`，exit=1）

```
CHECK_ARRAY_REPAIR_SITES={"hits":["src/web/waterfall/waterfall-model.js:25:const first = (items ?? []).find((c) => c.workId != null);","src/web/waterfall/waterfall-model.js:35:return (card.sources ?? []).find(","src/web/waterfall/WaterfallMasonry.vue:40:items: { type: Array, default: () => [] },","src/server/waterfall/filter.js:13:const words = (blacklist ?? []).map((w) => String(w).toLowerCase());"],"ok":false}
CHECK_SENTINEL_ANCHOR_MISSING_ARRAY={"null":{"value":null},"undefined":{"value":null},"ok":false}
CHECK_SENTINEL_SOURCES_MISSING_ARRAY={"sourcesUndefined":{"value":null},"ok":false}
CHECK_SENTINEL_BLACKLIST_MISSING_ARRAY={"null":{"value":[...]},"undefined":{"value":[...]},"ok":false}
CHECK_MASONRY_ITEMS_PROP_NO_DEFAULT={"line":"items: { type: Array, default: () => [] },","ok":false}
CHECK_LEGAL_INPUTS_UNCHANGED={... "ok":true}          ← 合法输入在修前也须为真（证明探针不误伤）
AssertionError: actual [ 'ARRAY_REPAIR_SITES', 'SENTINEL_ANCHOR_MISSING_ARRAY', 'SENTINEL_SOURCES_MISSING_ARRAY', 'SENTINEL_BLACKLIST_MISSING_ARRAY', 'MASONRY_ITEMS_PROP_NO_DEFAULT' ] expected []
```

### M2S12-01 修后（`m2s12-01-after.txt`，exit=0）

```
CHECK_ARRAY_REPAIR_SITES={"hits":[],"ok":true}
CHECK_SENTINEL_ANCHOR_MISSING_ARRAY={"null":{"threw":"TypeError"},"undefined":{"threw":"TypeError"},"ok":true}
CHECK_SENTINEL_SOURCES_MISSING_ARRAY={"sourcesUndefined":{"threw":"TypeError"},"ok":true}
CHECK_SENTINEL_BLACKLIST_MISSING_ARRAY={"null":{"threw":"TypeError"},"undefined":{"threw":"TypeError"},"ok":true}
CHECK_MASONRY_ITEMS_PROP_NO_DEFAULT={"line":"items: { type: Array, required: true },","ok":true}
CHECK_LEGAL_INPUTS_UNCHANGED={... "ok":true}
M2S12_01_CONTRACT: PASS
```

修后 `null`／`undefined` 输入不再被静默修成合法结果（`TypeError`）＝四条回退确实不可达；合法输入逐值不变（`emptyPage:null`、`firstCard:7`、`skipNullWorkId:9`、三类 `null` 来源结果、`pickedRow:"Y"`、名单 3/2/3/2）。

### M2S12-02 修前（`m2s12-02-before.txt`，exit=1）

```
CHECK_COLUMNS_REPAIR_SITES={"hits":[{"line":49,"text":"const count = Math.max(1, columns | 0);"}],"ok":false}
CHECK_SENTINEL_COLUMNS_ZERO={"zero":{"value":[{"column":0,"top":0,"bottom":10},{"column":0,"top":10,"bottom":20}]},"ok":false}
CHECK_LEGAL_GEOMETRY_UNCHANGED={"single":[[0,0,16000],[0,16000,16300],[0,16300,16600],[0,16600,16900]],"three":[[0,0,1000],[1,0,300],[2,0,300],[1,300,600]],"ok":true}
AssertionError: actual [ 'COLUMNS_REPAIR_SITES', 'SENTINEL_COLUMNS_ZERO' ] expected []
```

### M2S12-02 修后（`m2s12-02-after.txt`，exit=0）

```
CHECK_COLUMNS_REPAIR_SITES={"hits":[],"ok":true}
CHECK_SENTINEL_COLUMNS_ZERO={"zero":{"value":[{"column":0,"bottom":null},{"column":0,"top":null,"bottom":null}]},"ok":true}
CHECK_LEGAL_GEOMETRY_UNCHANGED={"single":[[0,0,16000],[0,16000,16300],[0,16300,16600],[0,16600,16900]],"three":[[0,0,1000],[1,0,300],[2,0,300],[1,300,600]],"ok":true}
M2S12_02_CONTRACT: PASS
```

即 `COLUMNS_DOWNSTREAM_REPAIR` 同类探针：命中 1 → 0；列数 0 不再被修成「1 列完整几何」（几何含 `null` 上/下沿）；1 列与 3 列手写几何逐值不变。

## §3 gate 原文

环境：`Windows 10 / Node v24.21.0`，仓根 `D:/program files/tools/codeg-YDP`。

```
$ node --test
ℹ tests 938
ℹ pass 937
ℹ fail 0
ℹ skipped 1
exit=0
```

```
$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall --output=D:/tmp/b05-fix13pw
  44 passed (24.1s)
```

```
$ node tools/verify-batch-plan.mjs    | tail -1 → PASS V1–V7
$ node tools/verify-schedule.mjs      | tail -1 → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05| tail -1 → PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs       | tail -1 → PASS ZERO-READER keys=861
```

```
$ Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000
ALL_COUNT=2
CODE_COUNT=0
266981 …\src\server\pinyin-table.json
388749 …\src\server\tag-cn.json
```

`CODE_COUNT=0`（两件超限均为 `.json` 数据表，不受钩子扩展名约束；未新增文件，未触碰阈值）。e2e 前按改动的 `.vue` 重新 `npm run build`（`✓ built in 16.57s`），未改 `playwright.config.js`。

## §4 指纹（收尾）

```
$ node D:/tmp/b05-fp.cjs
FILE=400 BYTES=26496
SHA=e9bbdd4454b8b502c96e2d0486d65cc6609a126f79c6fdfa94cb9cb98f684c29
```

与基线 `3a4bc2b2…c02d` 的差异全部来自本轮五处改动＋`filter.test.js` 的 null 用例替换；字节数 26496 不变属巧合（删 `?? []`／`?? 0` 与新增 `required: true`、注释字数相抵），已核对文件数与行数未变。工作区无探针脚本残留（探针与输出只位于 `artifacts/B05/evidence/m2-fix-r13/` 与 `D:/tmp`）。

## §5 五项自证

1. **功能完整**：M2S12-01 四处、M2S12-02 一处各有「修前红／修后绿」实跑输出（§2），合法业务结果逐值断言未变（空页／无来源／无匹配行／空名单／真实列数几何），`node --test` 938、e2e 44 passed。25 行 seq 的归属不变，本轮不新增也不回收 seq（纯结构整改）。
2. **模块化**：只改 4 个既有源码文件（`waterfall-model.js`、`WaterfallMasonry.vue`、`filter.js`、`layout-model.js`）＋1 个既有测试文件；未新建文件；依赖方向不变（web 组件 → web model；server filter 仍只被 `view.js` 消费）；单文件均 <20 KB（`CODE_COUNT=0`）。
3. **禁止补丁套补丁**：删的是消费端重复补空／夹取，**未挪到调用方**、未加默认参数、未加「校验后 throw」；权威保证各自仍在生产端单点（`snapshot.head` 出料／`repository.sourcesOf` 的 SQL `all`／`parseBlacklistPref` 归一／`columnCount` 偏好断点）。同一事实只有一处表示。
4. **禁止给不存在的东西加判定**：删净后 `(items ?? [])`、`(card.sources ?? [])`、`default: () => []`、`(blacklist ?? [])`、`Math.max(1, columns | 0)` 五种回退全部不可达（探针以 `null`／`undefined`／`0` 输入反证为 `TypeError`／`null` 几何）；未新增调用方、校验器、dev 断言或公开面；未删任何合法结果分支。
5. **修改空间**：每处改动收敛在一行（第 2 处连带删 `?? null` 一行）；「数组必有值」「列数已确定」两条契约只在生产者处表达，消费端留白，后续改列数语义只需动 `columnCount` 一处。

## §6 未闭合项

- 本轮无新增未闭合项；M2S12-01／M2S12-02 两条阻断均已闭合，等待一审增量复核与二审全量复核。
- 范围外（沿用既有状态）：B05 M2 全量二审 r10 尚待跑（r10 的增量已 PASS，全量未出）；M2 记账回填未开始；M3 未启动。
- 观察（非阻断）：`node --test` 首跑偶发 exit 1 栈指 `artifacts/B03/snapshots/…`、e2e 偶发 15199 残留进程，按派单 §4.4 重跑处理，未改配置。本轮实测均一次通过。

EXEC_M2_FIX13: PASS 2/2
