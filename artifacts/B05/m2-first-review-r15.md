FIRST_REVIEW_INCREMENTAL: PASS/0

# B05 施工 M2 · 一审增量 r15

判整改 r13（`artifacts/B05/m2-fix-r13.md`，自报 `PASS 2/2`）对二审全量 r13（`artifacts/B05/m2-second-review-r13.md`，`FAIL/2`＝M2S12-01／M2S12-02）的闭合。基线＝本会话 `artifacts/B05/m2-first-review-r14.md`（`PASS/0`）。候选＝`FILE=400 BYTES=26496 SHA=e9bbdd44…4c29`（主控给定，本席开审与收尾两次实跑同值）。

本轮只判：M2S12-01 闭合、M2S12-02 闭合、测试改法、回归、gate 与指纹、新引入面。不重判 r14 已 PASS 的 M2S10-01 与更早实现链，不填 G 行终态，不改账目。增量 PASS 不构成 M2 收口。

证据目录 `artifacts/B05/evidence/m2-first-review-r15/`（下文 E/）。临时脚本与 Playwright 输出只在 `D:/tmp/r15`。代码简称 W＝`src/web/waterfall/`、S＝`src/server/waterfall/`。

## §1 增量资格与指纹

### 1.1 增量资格

- 上一轮（r14）判 `PASS/0`，基线无遗留阻断；本轮对象是 r13 全量 `FAIL/2` 与整改 r13 的改动。
- 两条阻断均有 r13 §5 的原文反证，整改给出改前/改后两段；本席另写独立探针 `E/r15-a.mjs`（静态＋纯函数）、`E/r15-b.mjs`（真 Chrome＋真服务＋真库）、`E/r15-c.mjs`（404 归属）、`E/r15-d.mjs`（旧表达式红态复现），未复用整改脚本。
- 改动面自报「4 件源码＋1 件测试」，实测恰好 5 件、无新建文件（400→400，见 1.3）。本轮无临时还原、未改源码。

### 1.2 指纹（开审 / 收尾）

```text
开审（本会话首条命令）: FILE=400 BYTES=26496 SHA=e9bbdd4454b8b502c96e2d0486d65cc6609a126f79c6fdfa94cb9cb98f684c29
收尾（gate 全跑完）    : FILE=400 BYTES=26496 SHA=e9bbdd4454b8b502c96e2d0486d65cc6609a126f79c6fdfa94cb9cb98f684c29
```

与派单逐字相同；审期内候选无漂移。`BYTES=26496` 为清单文本长度（每行 sha16＋8 位宽＋路径），文件数 400 同口径。收尾原文 `E/fp.txt`。

### 1.3 改动面（5 件，与自报逐件一致）

```text
== changed files (src/tests, mtime > 2026-11-16 12:00) ==
      2021 2026-11-16T12:42:28.4272126000 src/server/waterfall/filter.js
      4877 2026-11-16T12:42:28.3865559000 src/web/waterfall/WaterfallMasonry.vue
      4060 2026-11-16T12:42:28.4659227000 src/web/waterfall/layout-model.js
      4665 2026-11-16T12:42:28.3480910000 src/web/waterfall/waterfall-model.js
      2639 2026-11-16T12:35:39.8525880000 tests/unit/waterfall/filter.test.js
== sha256 ==
9fee5337… src/web/waterfall/waterfall-model.js
04ce79d5… src/web/waterfall/WaterfallMasonry.vue
8159288a… src/web/waterfall/layout-model.js
04f87727… src/server/waterfall/filter.js
0f6e2925… tests/unit/waterfall/filter.test.js
```

原文 `E/files.txt`（含完整 sha256 与截图副作用计数）。四件源码 mtime 同为 12:42:28，与整改 §2「备份→还原→cmp 逐字节一致」的批量落盘形态一致；审期内（12:46—12:55）无文件再变。

**e2e 读的是修后包（不是旧 bundle）**：`dist/web/assets/index-D0V1tU-e.js` 构建于 12:41:00，早于源码 mtime，故逐条核了包内容——

```text
items:{type:Array,required:!0}     ← Masonry 修后 prop
new Array(t).fill(0)               ← placeColumns 修后首行
items??[]      count=0
columns|0      count=0
```

`default:()=>[]` 在包内仍出现 2 次，均属 artist-panel/dashboard 组件的其它 prop（`src/web/artist-panel/*`、`src/web/dashboard/*`），不在 M2 瀑布流面，也不是 r13 点名的四处。

## §2 M2S12-01 闭合

### 2.1 r13 反证原文（`m2-second-review-r13.md` §5.1）

```text
ARRAY_REPAIR_SITES={"anchor":["  const first = (items ?? []).find((c) => c.workId != null);"],"masonry":["    items: { type: Array, default: () => [] },"]}
SOURCE_ROWS_REPAIR={"line":"  return (card.sources ?? []).find(","missingSources":null,"realSource":["Y","Y","Y"]}
BLACKLIST_REPAIR_SITE=["  const words = (blacklist ?? []).map((w) => String(w).toLowerCase());"]
```

r13 的判据是第 4 项：生产端已保证数组，消费端仍为「不存在的缺字段输入」定义正常空结果。

### 2.2 现状（grep 原文，逐处）

```text
SITE_ANCHOR_LINE="26:  const first = items.find((c) => c.workId != null);"
SITE_SOURCES_LINE="36:  return card.sources.find("
SITE_PROP_LINE="40:    items: { type: Array, required: true },"
SITE_BLACKLIST_LINE="13:  const words = blacklist.map((w) => String(w).toLowerCase());"
SITE_COLUMNS_LINE="49:  const tops = new Array(columns).fill(0);"
SITE_COLUMNS_LOOP_LINE="52:    for (let i = 1; i < columns; i += 1) {"
```

五处修补表达式全部不存在（正则逐文件扫描，`hits:[]`），也没有换皮：`|| []`、`Array.isArray`、`(items|columns|blacklist) = []` 默认参数在四文件内命中 0（`CHECK_NO_RELOCATED_FALLBACK`）。

`waterfall-model.js` 的 anchor/sources 两处行号由 r13 的 `:25`／`:35` 变为 `:26`／`:36`：文件在 `anchorWorkOf` 上方多一行说明性注释（现第 24 行「不是『数组缺失』」），与整改自报「注释字数相抵」一致；表达式本身与 r13 引用逐字对应，行为行无其它位移。

### 2.3 旧表达式红态复现（纯内存，不改源码）

把 r13 引用的旧写法逐字重写进 `E/r15-d.mjs` 跑一遍，证明「补空」确实把缺失数组变成正常结果：

```text
OLD_ANCHOR_NULL={"value":null}
OLD_ANCHOR_UNDEF={"value":null}
OLD_SOURCE_UNDEF={"value":null}
OLD_BLACKLIST_NULL_KEPT={"value":2}
OLD_COLUMNS_ZERO={"value":[{"column":0,"top":0,"bottom":10},{"column":0,"top":10,"bottom":30}]}
OLD_COLUMNS_NEGATIVE={"value":[{"column":0,"top":0,"bottom":10},{"column":0,"top":10,"bottom":30}]}
```

### 2.4 现行代码实跑（哨兵 + 合法结果）

同一判据在现源码上重跑（`E/r15-a.mjs`，exit 0）：

```text
SENTINEL={"anchorNull":{"threw":"TypeError"},"anchorUndefined":{"threw":"TypeError"},"sourcesUndefined":{"threw":"TypeError"},"sourcesNull":{"threw":"TypeError"},"blacklistNull":{"threw":"TypeError"},"blacklistUndefined":{"threw":"TypeError"},"columnsZero":{"value":[{"column":0,"bottom":null},{"column":0,"top":null,"bottom":null}]},"columnsNegative":{"threw":"RangeError"}}
LEGAL={"emptyPage":null,"firstCard":7,"skipNullWorkId":9,"allNullWorkId":null,"noDisplaySource":null,"undefinedDisplaySource":null,"noMatchingRow":null,"confirmedUnavailable":null,"pickedRow":"Y","emptyBlacklistKeeps":3,"emptyBlacklistIdentity":true,"caseInsensitive":2,"upperWord":2,"nonHit":3}
CHECK_SENTINEL_ALL_NOT_SILENT=… ok=true
CHECK_LEGAL_UNCHANGED=… ok=true
```

**合法结果未被误删**（逐项对派单要求）：

| 合法事实 | 实跑 |
|---|---|
| 空集合（空页） | `anchorWorkOf([]) === null`；真实空列表 UI 见 §4 |
| 无展示来源 | `displaySource:null` 与字段缺失均返回 `null`；无匹配行、已确认失效同样 `null` |
| 无 anchor | 全 `workId:null` 的列表返回 `null`；真实空列表不发 anchor PUT（§4） |
| `parseBlacklistPref` 未配置归一 | `parseBlacklistPref(null)`／`(undefined)` 均 `[]`；`'[]'`→`[]`；`'["touhou"]'`→`["touhou"]` |

`displaySourceRow` 末尾 `?? null` 保留，是把 `find` 的 `undefined` 归一为本函数声明的 `null` 返回契约，属真实结果而非补空；`if (card?.displaySource == null) return null` 是「无展示来源」这一真实业务分支，不是为缺失数组兜底。

### 2.5 数组由谁保证（逐条生产链）

| 函数 | 唯一生产输入 | 保证 |
|---|---|---|
| `anchorWorkOf(items)` | `WaterfallPage.vue:156` 传 `this.items` | `data.items: []`（`:62`）；成功载荷 `payload.items`（`:144`）来自 `snapshot.js:30 slicePage`（恒数组） |
| `displaySourceRow(card)` | `external-links.js:14`、`waterfall-model.js:69` | `card.sources` ← `repository.js:53 sourcesOf()` → `:29-33` `db.prepare(...).all()` 恒数组，`cardOf:75` 原样承载 |
| `applyBlacklist(cards, blacklist)` | `view.js:21` 传 `currentBlacklist()` | `view.js:39-41` → `parseBlacklistPref`（`prefs.js:97-100`，缺失→`[]`）；写入侧 `validatePrefValue:45-53` 只接受数组/文本并落 JSON |
| `placeColumns(spans, columns)` | `WaterfallMasonry.vue:76` 传 `this.cols` | `columnCount`（`layout-model.js:13-20`）恒返回正整数（偏好正整数或断点 1/2/3/4） |
| `items` prop | `WaterfallPage.vue:16` `:items="items"` | 唯一宿主；`items` 初值 `[]` |

`grep -rn "WaterfallMasonry" src tests` 只有 `WaterfallPage.vue` 一处宿主，无测试直接挂载该组件——删 `default` 不会让测试挂载缺 prop。

### 2.6 判

**闭合。** 四处补空删净且未换皮；哨兵输入不再得到正常空结果；四类合法结果逐值保留；`items` 契约收紧为 `required: true` 后唯一宿主恒传数组，真实挂载无 Vue 缺 prop 警告（§4 `A_NO_VUE_REQUIRED_WARNING`）。

## §3 M2S12-02 闭合

### 3.1 r13 反证原文

```text
COLUMNS_DOWNSTREAM_REPAIR=["  const count = Math.max(1, columns | 0);"]
COLUMNS_NO_PRODUCER_INPUT={"null":[{"column":0,"top":0,"bottom":10},{"column":0,"top":10,"bottom":30}],"zero":[…],"negative":[…]}
```

### 3.2 现状

`layout-model.js:49` 已是 `const tops = new Array(columns).fill(0);`，循环上界 `:52 i < columns`，文件内 `count` 变量 0 命中、`Math.max(1, columns | 0)` 0 命中（同 §2.2 grep）。`Math.max(1, Math.ceil(...))` 仍存在于 `:40`，那是 `cardSpan` 的内容高下界（`w>0 && h>0` 已在上两行判定），不是列数夹取。

### 3.3 红态 / 绿态

旧写法在内存中复现（§2.3 末两行）：`columns=0`／`-2` 都被修成 1 列完整几何。现行代码：

```text
columnsZero      → [{"column":0,"bottom":null},{"column":0,"top":null,"bottom":null}]   （几何已破坏，未被悄悄改成 1 列）
columnsNegative  → RangeError: Invalid array length
```

### 3.4 几何回归（手写期望，不复用同一条公式）

```text
GEOM_ONE_COLUMN=[[0,0,16000],[0,16000,16300],[0,16300,16600],[0,16600,16900]]
GEOM_THREE_COLUMN=[[0,0,1000],[1,0,300],[2,0,300],[1,300,600]]
GEOM_ROTATION=[0,1,2,0]
COLUMN_PRODUCER=[1,2,4,4,6,4,2]
```

最短列放置算法未变（并列取靠前列；四张等高在 3 列下轮转 `0,1,2,0`）；`columnCount` 的偏好与断点语义未变（`'0'`＝跟随断点仍为 4）。

### 3.5 判

**闭合。** 已确定列数被直接消费，`Math.max` 与位运算全删；最短列放置与列数生产者语义逐值不变；非法列数不再获得「1 列完整几何」的正常结果。

## §4 测试改法与回归

### 4.1 测试侧唯一改动

`tests/unit/waterfall/filter.test.js:21-23`：删除 `assert.deepEqual(applyBlacklist(cards, null).length, 3);`，保留空数组断言并补 `assert.deepEqual(applyBlacklist(cards, []), cards);`。

- 被删断言要求生产代码为人为 `null` 补空，即**测不可达分支**（上游 `parseBlacklistPref` 已归一 `[]`）；改为真实空集合（恒等）而不是把生产代码改回去。
- 未反向给生产代码加回退：四文件 `NO_RELOCATED_FALLBACK hits=[]`。
- 全仓无其它测试以 `null`/`undefined` 输入要求这三处补空（`grep -rn "anchorWorkOf|displaySourceRow|sources: null|items: null|placeColumns(…,0)" tests` 0 命中）；`WaterfallMasonry` 无测试挂载。
- 用例总数不变：`node --test` 仍 938；`filter.test.js` 仍是 2 个 `test()`。

### 4.2 回归（各一次实跑，`E/r15-b.mjs`，exit 0）

```text
A_LAYOUT={"cols":3,"gridWidth":1264,"colWidth":416,"spans":[320,632,8328,240,320,320],"layout":[{"workId":1,"column":0,"top":0,"span":320,"rendered":true},{"workId":2,"column":1,"top":0,"span":632},{"workId":3,"column":2,"top":0,"span":8328},{"workId":4,"column":0,"top":320,"span":240},{"workId":5,"column":0,"top":560,"span":320},{"workId":6,"column":1,"top":632,"span":320}]}
A_DOM=[{"workId":"1","columnStart":"1","rowStart":"1","rowEnd":"span 320","height":312,"sourceText":"Y 201"},{"workId":"2","columnStart":"2","rowStart":"1","rowEnd":"span 632","height":624,"sourceText":"Y 202"},{"workId":"3","columnStart":"3","rowStart":"1","rowEnd":"span 8328","height":8320,"sourceText":"Y 203"},{"workId":"4","columnStart":"1","rowStart":"321","rowEnd":"span 240","height":232,"sourceText":"Y 204"},{"workId":"5","columnStart":"1","rowStart":"561","rowEnd":"span 320","height":312,"sourceText":"Y 205"},{"workId":"6","columnStart":"2","rowStart":"633","rowEnd":"span 320","height":312,"sourceText":null}]
A_ANCHOR_PUTS=["{\"value\":\"1\"}"]
A_PAGE_ERRORS=[]
B_BLACKLIST={"put1":{"status":200,"body":"…\"[\\\"touhou\\\"]\""},"afterArray":5,"put2":{"status":200,"body":"…\"[\\\"touhou\\\",\\\"d\\\"]\""},"afterText":4,"put3":{"status":200,"body":"…\"[]\""},"afterEmpty":6}
B_BLACKLIST_BAD={"bad1":{"status":400,"body":"{\"error\":\"invalid_pref_value\"}"},"bad2":{"status":400,"body":"{\"error\":\"invalid_pref_value\"}"}}
C_EMPTY={"emptySnap":{"items":0,"pageCount":1,"pageCountKnown":true,"state":"ready"},"emptyState":1,"gridItems":0,"anchorPuts2":[],"errors2":[]}
RESULT A_REAL_COLUMNS=PASS / A_REAL_SPANS=PASS / A_DOM_GEOMETRY=PASS / A_LONG_IMAGE_RENDERED=PASS / A_NO_DISPLAY_SOURCE_CARD=PASS / A_ANCHOR_FIRST_CARD=PASS / A_NO_VUE_REQUIRED_WARNING=PASS / A_NO_PAGE_ERROR=PASS / B_BLACKLIST_REAL_PATH=PASS / B_BLACKLIST_BAD_400=PASS / C_EMPTY_LIST_LEGAL=PASS
```

逐项：

- **真实列数几何**：1280 视口、页面左右各 8px → 网格实宽 1264、3 列、列宽 416；四类比例跨度 320/632/8328/240 与手算一致，DOM 高＝跨度−8（312/624/8320/232），列号/行起/跨度与 `placeColumns` 逐卡相等。
- **长图**：800×16000 卡跨度 8328、DOM 高 8320，首屏 `rendered:true`，未被平均高度裁掉。
- **多列**：三列均被占用（0/1/2），最短列优先的落点与手算一致。
- **无展示来源**：`source:'X'`（不在 image 维序表）的卡片照常渲染、`card-source` 元素不存在（`sourceText:null`），其余五张来源位 `Y 20x` 均保留——`displaySourceRow` 返回 `null` 的合法分支未被删。
- **无 anchor**：空列表下 `items=0/pageCount=1`、空态提示 1 个、网格 0 卡、anchor PUT 0 次、无 pageerror。
- **真实空集合**：同上一行，空列表仍是合法成功视图而不是错误态。
- **黑名单真实链路**：PUT 数组→5 卡、PUT 文本（`touhou\nd` 经 `importBlacklist` 规范化）→4 卡、PUT `[]`→6 卡；数字/对象仍 400。`filter.js` 直接 `blacklist.map` 在 `view.js` 传值路径上恒有数组（静态链见 §2.5，动态见本条）。
- **waterfall e2e**：44 passed（§5.2）。

`A_CONSOLE` 有一条 404：经 `E/r15-c.mjs` 定位为 `GET /api/platform/connection`（该 fixture 未装配的平台连接端点），与本次四处改动无关，见 §6。

## §5 gate 原文

仓库根 `D:/program files/tools/codeg-YDP`；完整输出见 E/{node,e2e,validators,size,fp}.txt。

### 5.1 `node --test`

```text
$ node --test
EXIT=0
ℹ tests 938
ℹ pass 937
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 21728.3327
```

首跑即绿，无 `artifacts/B03/snapshots` 假红，未重跑。相关用例逐条通过：`4 黑名单只隐藏不删数据`、`641 两谓词互不等价`、`656 固有比例跨度…`、`664 可见窗口`、`697 单一列数设置…`。

### 5.2 waterfall e2e

```text
$ npx playwright test tests/e2e/waterfall --reporter=line --output=D:/tmp/r15/pw
  44 passed (29.7s)
EXIT=0
$ npx playwright test tests/e2e/waterfall --list
Total: 44 tests in 7 files
```

跑前 `netstat` 无 15199 LISTEN；跑后仅 TIME_WAIT，无残留服务。

### 5.3 四支校验器

```text
$ node tools/verify-batch-plan.mjs        | tail -1
PASS V1–V7
$ node tools/verify-schedule.mjs          | tail -1
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05   | tail -1
PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs           | tail -1
PASS ZERO-READER keys=861
```

### 5.4 单文件体积

```text
ALL_COUNT=2
CODE_COUNT=0
266981 …\src\server\pinyin-table.json
388749 …\src\server\tag-cn.json
```

`CODE_COUNT=0`（两件超限均为 `.json` 数据表，不在钩子扩展名内）；未改 `LIMIT=20000`。

### 5.5 指纹

见 §1.2；收尾原文 `E/fp.txt` 与开审同值。

## §6 观察项（不占阻断数）

| 编号 | 内容 | 处置建议 |
|---|---|---|
| **M2R15-01** | `S/repository.js:62` 仍有 `filesByArtist.get(row.artist_id) ?? []`。该 Map 的两条调用路径（`listCards:91` 先 set、`revealTarget:104` 建单键 Map）都保证键存在，形态上与 M2S12-01 同族；但它不在 r13 点名的四处，本轮未改，也不是本轮新引入。 | 不在本轮射程（只判 r13 两条＋新引入）。建议下一次全量审核决定是否并入同族：若判同族，修法是删 `?? []`，不另造调用方。 |
| **M2R15-02** | `W/waterfall-model.js` 在 `anchorWorkOf` 上方多一行说明注释（现第 24 行），使 anchor/sources 行号 +1；整改报告已声明「注释字数相抵」。 | 记录层，不影响行为；不阻断。后续引用行号以本报告 `:26`／`:36` 为准。 |
| **M2R15-03** | `dist/web/assets/index-D0V1tU-e.js` 构建于 12:41:00，早于四件源码 mtime 12:42:28；已逐项核对包内含修后代码（`required:!0`、`new Array(t).fill(0)`，`items??[]` 与 `columns` 位或 0 均为 0），e2e 归因成立。 | 后续若再改 `.vue`，跑 e2e 前须重建；本轮无需重建。 |
| **M2R15-04** | 真实页面有一条 `404 /api/platform/connection`（`E/r15-c.mjs` 定位），该 fixture 未装配此端点；与瀑布流四处改动无关，`pageerror=[]`。 | 既有夹具缺口，不属 M2 阻断；如要消除噪声，由主控在夹具层统一处理。 |
| **M2R15-05** | 跑 e2e 时 `tests/e2e/fixtures/proof.js` 截图钩子重写了 `artifacts/B03/screenshots/` 下 43 张 PNG。 | 属 gate 命令既有副作用，非人工改动；收口时由主控统一还原。 |
| **M2R15-06** | 最大代码文件仍是 `src/server/main.js` 19923 B（余 77 B），其次 `crawl/repository.js` 19819 B。 | M2R13-02／M2R14-04 沿用；M3 起新增须先按功能预拆。 |
| **M2R15-07** | `snapshot.js:6` 顶注仍写「viewId 列为 GET 与 /page 入参」，GET 自 r13 起已不接受 `viewId`。 | M2R13-01／M2R14-03 沿用，纯注释；建议 B05 收口前一次性改。 |

## §7 结论

**判定：`PASS/0`。**

1. **M2S12-01 闭合。** 四处补空删净：`waterfall-model.js:26 items.find`、`:36 card.sources.find`、`WaterfallMasonry.vue:40 required:true`（无 `default`）、`filter.js:13 blacklist.map`；正则全文件扫描 `hits:[]`，无 `|| []`／`Array.isArray`／默认参数换皮。哨兵 `null`／`undefined` 均 `TypeError`（列数负数 `RangeError`），而合法结果逐值保留：空页 `null`、无展示来源 `null`、无 anchor `null`、空名单恒等、`parseBlacklistPref` 未配置 `[]`。
2. **M2S12-02 闭合。** `layout-model.js:49` 直接 `new Array(columns)`，循环用 `columns`，`count`／`Math.max(1, columns|0)` 0 命中；`columns=0` 不再得到 1 列完整几何；1/3 列手写几何与最短列轮转逐值不变；真实 3 列几何 416 宽、312/624/8320/232 高误差 0。
3. **测试改法正确。** 唯一测试改动是把「人为 `null` 要求补空」的断言删除并改为真实空集合恒等，属删除不可达分支的测试要求；未反向给生产代码加回退；无其它测试依赖被删的修补。
4. **回归通过。** 真实空列表、无展示来源卡、无 anchor、真实列数几何、长图、多列各一次实跑全 PASS；黑名单真实链路（数组/文本/空/非法）行为正确；waterfall e2e 44 passed。
5. **gate 全绿。** `node --test` 938/937/0/1；四校验器 PASS；`CODE_COUNT=0`；开审与收尾指纹同为 `FILE=400 BYTES=26496 SHA=e9bbdd44…4c29`。
6. **新引入面安全。** 删 `default` 后 Masonry 唯一宿主恒传 `items`（初值 `[]`），真实挂载无缺 prop 警告、无 pageerror；`filter.js` 直接 `blacklist.map` 在 `view.js` 路径上恒有数组（`parseBlacklistPref` 归一 + `validatePrefValue` 只放行数组/文本，非法值 400 实测）。

**效力边界。** 本报告是**增量**一审 PASS，按 AGENTS.md §5「增量 PASS 后补一次全量，全量 PASS 才算收口」，不构成 M2 收口，也不构成功能已实现；G 行终态随第二段统一执行。M2R15-01（`repository.js:62` 同族形态）与 M2R15-03～07 为观察项，不阻断二审入口。

**本轮证据（均为本席产物，E/ 下）**：`r15-a.mjs`／`r15-a.txt`（静态＋纯函数，exit 0）、`r15-b.mjs`／`r15-b.txt`（真 Chrome＋真服务＋真库，exit 0）、`r15-c.mjs`（404 归属）、`r15-d.mjs`／`r15-d.txt`（旧表达式红态）、`node.txt`／`e2e.txt`／`validators.txt`／`size.txt`／`fp.txt`／`files.txt`（gate 与改动面原文）。除本报告与该目录外无仓内写入；临时文件仅在 `D:/tmp/r15`；未 commit／checkout／stash，未改阈值或配置。
