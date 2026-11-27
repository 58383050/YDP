FIRST_REVIEW_INCREMENTAL: FAIL/1

# B05 施工 M2 · 一审增量 r11

本轮基线为本会话一审增量 r10（`artifacts/B05/m2-first-review-r10.md`，`PASS/0`），对象是二审全量 r6（`artifacts/B05/m2-second-review-r6.md`，`FAIL/7`＝M2S6-01…07）的整改 r9（`artifacts/B05/m2-fix-r9.md` ＋ `artifacts/B05/evidence/m2-fix-r9-{probes,gate,fp,size}.txt` ＋ `probes/m2s6-probes.mjs`）。只判 r6 七项是否真的闭合、本轮是否新引入问题、I1—I4 与 gate；不重判 r10 已 PASS 的旧项（除回归）、不判方案（`plan-change-r6.md` 已同步派审）、不填 G 行终态。

**结论**：七项中 **六项闭合**（01/02/03/04/06/07，均有本席自跑证据，r6 的反证数值逐条由「修复后终态」替代），**M2S6-05 只闭合了「多文档隔离」这一半，另一半未闭合**——`POST /api/waterfall/refresh` 缺 `viewId` 实测 **200 并静默新建一个文档**（`wf-2`／`wf-3`，version 1），而整改 §1 自报「`viewId` 缺失或不存在→409」、`routes.js:83` 注释写「文档已过期：如实拒绝」，派单 §1.5 亦明确要求「`POST /refresh` 缺 `viewId`→409」。故阻断 1（**M2R11-01**），其余 6 项判闭合；另有 5 条非阻断观察（§5）。gate 全绿（938/937/0/1、42 passed、四校验器同末行、`CODE_COUNT=0`），开审／收尾指纹均为 `842ede6e…b527e`。

## §1 增量资格与指纹

### 1.1 增量资格

- 基线是本会话上一轮 `PASS/0`（r10），对象是二审全量 `FAIL/7` 的整改；判据范围＝派单 §1 的九点（七项闭合＋新引入＋改动面与回归），不重开 25 行全量表。
- 方案变更 `plan-change-r6.md` 已同步派审，本轮不判方案。记录层本轮被整改方改动的只有 `construction-plan.md`（147006→147758 B @07:57：§14.2 表头 34/39→36/41 并补登两件新测试，实测 5937／4923 与实物一致）与 `m2-fix-r9.md`、`plan-change-r6.md`；`m2-report.md`（04:29）、`m2-seq-table.md`（03:14）、`fill.json`、`rule-table.md` 未动。
- 二审 r6 的七条反证原文已逐条取回（§2 各条首段引用），不依赖整改自述。

### 1.2 指纹（开审／收尾）

```text
$ node D:/tmp/b05-fp.cjs          # 开审 07:59 与收尾 08:04 各一次，输出相同
FILE=400 BYTES=26496
SHA=842ede6e50eb8000ee01ec9686779bb2cba3b906b218d84b52843f9cc31b527e
```

与整改 §4、`evidence/m2-fix-r9-fp.txt` 逐字一致；r8 基线为 `FILE=398 BYTES=26348 SHA=05e58b2e…3aca`，文件数 +2＝两件新测试（`snapshot-scope.test.js`、`restart-strict.spec.js`）。收尾与开审相同 ⇒ 本轮只新增本报告，未改 `src`／`tests`。

### 1.3 改动面（独立核）

```text
$ find src tests -newermt "2026-11-16 05:00" -type f | sort     # 16 件
src/server/waterfall/{routes,snapshot,view}.js
src/web/waterfall/{BlacklistModal,WaterfallCard,WaterfallMasonry,WaterfallPage}.vue
src/web/waterfall/layout-model.js
tests/unit/waterfall/layout-model.test.js
tests/integration/waterfall/{routes,view}.test.js
tests/integration/waterfall/snapshot-scope.test.js
tests/e2e/waterfall/{blacklist,paging,waterfall}.spec.js
tests/e2e/waterfall/restart-strict.spec.js
```

- 与整改自报「8 源＋8 测试」**逐条对上，无多无少**（I1 见 §3）。
- `paging.spec.js` 18323 B，前 13403 B 的 sha16＝`176d057ab1a5c844`（＝r9 时整文件哈希）⇒ 原 7 例一字未动，两个新例为纯追加。
- 构建产物 `dist/web/assets/index-CM6QTi6m.js`（359799 B @07:46:37）晚于全部改动源（最新 `WaterfallPage.vue` @07:44:11）⇒ 本轮探针与 e2e 跑的是修后包，不是旧产物。

## §2 七项逐条闭合（r6 反证原文 → 本轮实跑 → 判）

### 2.1 M2S6-01 跨度保真 —— **闭合**

- r6 原文：`GEOMETRY` 三卡 `cardHeight` 308／624／8419，`errorPx` −4／0／**99**，`span` 316／632／8427。
- 本轮实跑（仓外 `D:/tmp/r11-a.mjs`，真实服务＋Chrome，1280 视口，三卡 800x600／600x900／800x16000）：

```text
A_1280=[{"workId":1,"resolution":"800x600","innerWidth":1280,"gridWidth":1264,"cols":3,"colWidth":416,"cardWidth":416,"cardHeight":312,"expectedHeight":312,"errorPx":0,"span":"span 320","gap":"8px"},{"workId":2,"resolution":"600x900",...,"cardHeight":624,"expectedHeight":624,"errorPx":0,"span":"span 632"},{"workId":3,"resolution":"800x16000",...,"cardHeight":8320,"expectedHeight":8320,"errorPx":0,"span":"span 8328"}]
A_1280_MAX_ABS_ERROR=0
A_SPAN_MINUS=[0,0,0]
B_1000=[{"cols":2,"colWidth":488,"cardWidth":488,"cardHeight":366,"expectedHeight":366,"errorPx":0,"span":"span 374"},{"cardHeight":732,"errorPx":0},{"cardHeight":9760,"errorPx":0}]
B_1000_MAX_ABS_ERROR=0
```

（完整单行见 `artifacts/B05/evidence/m2-first-review-r11-probes.txt`；报告内以 `...` 省略重复字段，未改数值。）

- 判：`cardSpan`（`layout-model.js:37-46`）仍是唯一比例实现，比例基准＝实测卡宽；`measure()` 取 `this.$refs.grid.getBoundingClientRect().width`（`WaterfallMasonry.vue:103-113`），`colWidth` 用它按 1fr 同式求（`:68-70`）；`placeColumns`／`visibleFlags` 语义未改（本次只改了 `spans` 的入参与注释）。换列数（2 列）同一误差界，说明不是对 3 列特调。**闭合。**

### 2.2 M2S6-02 销毁实例回写 —— **闭合**

- r6 原文：`REMOUNT_OLD_ARRIVED={"version":1,…}`（新实例为 2）；`REMOUNT_LOAD={"status":409,…}`。
- 本轮实跑（`D:/tmp/r11-b.mjs`，真实 S04 顶栏离开＋浏览器返回＋离开期间新增一件已发布作品）：

```text
B_NEW={"oldView":{"viewId":"wf-1-…","version":1},"freshView":{"viewId":"wf-2-…","version":1},"now":{"viewId":"wf-2-…","version":1,"page":1,"items":40}}
B_OLD_ARRIVED={"viewId":"wf-2-1700000000000","version":1,"page":1,"items":40,"pendingPage":null,"error":""}
B_LOAD={"status":200,"viewId":"wf-2-1700000000000","version":1,"page":2,"items":46,"pendingPage":null,"error":""}
```

- 判：`applyView`（`WaterfallPage.vue:140-152`）是唯一提交点，`_isDestroyed` 时返回 `false` 且不写 `items`／`setWaterfallView`／锚点；三个调用方都按返回值短路（`:111` init、`:184` seekTo、`:233` refreshView）；`init` 在 prefs 的 `await` 边界另判活（`:101`）。旧响应到达后共享视图仍是新文档、后续「加载更多」200 且取回 46 张。**闭合。**

### 2.3 M2S6-03 黑名单写入串行 —— **闭合**

- r6 原文：`BLACKLIST_LATE_ADD={"writes":[{"order":1,…["touhou"]},{"order":2,…[]}],"uiChips":0,"stored":"[\"touhou\"]","items":0,"message":0}`。
- 本轮实跑（`node artifacts/B05/evidence/probes/m2s6-probes.mjs`，p3：真实添加＋真实 chip 关闭删除，第一条 PUT 压住）：

```text
BLACKLIST_REMOVE_COMMITTED={"chips":0,"items":12,"writes":1}
BLACKLIST_LATE_ADD={"writes":[{"order":1,"value":["touhou"]},{"order":2,"value":[]}],"uiChips":0,"stored":"[]","items":12,"message":0}
```

- 判：`enqueue`（`BlacklistModal.vue:110-114`）是唯一提交入口（`this.writes` 只在 `:71` 初始化、`:111` 赋值），`persist`（`:116-118`）快照该次名单，导入（`:137-140`）走同一链；名单仍只有 `this.list` 一份（`:92` 唯一赋值点）。终态 `stored="[]"`／`uiChips=0`／页面 12 张三者一致。**闭合**（串行化带来的新失败模式另见 §5 M2R11-02）。

### 2.4 M2S6-04 启动恢复筛选 —— **闭合**

- r6 原文：`NEW_PROCESS_NEW_BROWSER={"stored":"strict","queryStrict":null,"browserPreferenceRequests":[],"strict":"","active":0,"items":40}`。
- 本轮实跑（探针 p4：复制临时库 → 真 `src/server/main.js` 新进程 → 全新 Chrome）：

```text
BEFORE_RESTART={"stored":"strict","strict":"strict"}
NEW_PROCESS_NEW_BROWSER={"stored":"strict","queryStrict":"strict","browserPreferenceRequests":["GET"],"strict":"strict","active":1,"items":40}
```

- 判：`init`（`WaterfallPage.vue:95-104`）并行读 `waterfall_anchor`／`waterfall_strict`，经既有 `setWaterfallStrict`（`store.js:267-269`）写入会话快照，`viewQuery(this.wf.strict)` 直接用于首屏；值原样使用，无模式→谓词猜测、无第二套偏好读面（`fetchColumns` 只读 `waterfall_columns`，是既有列数偏好）。**闭合。**

### 2.5 M2S6-05 快照文档作用域 —— **部分闭合（阻断 M2R11-01）**

- r6 原文：`TAB_TWO` 与 `TAB_ONE` 同 `viewId` `wf-1-…`；`TAB_ONE_LOAD={"status":409,"server":{"error":"stale_view"},…}`。
- 本轮实跑（`D:/tmp/r11-c.mjs`，同 context 两页签，45 张）：

```text
C_TAB_ONE={"viewId":"wf-1-1700000000000","version":1,"page":1,"items":40}
C_TAB_TWO={"viewId":"wf-2-1700000000000","version":1,"page":1,"items":40}
C_TAB_ONE_LOAD={"status":200,"server":{"ok":true,"viewId":"wf-1-…","version":1,"page":2,"pageCount":2,"items":[5 张]},"page":{"viewId":"wf-1-…","version":1,"page":2,"items":45,"error":""}}
C_TAB_ONE_REFRESH={"viewId":"wf-1-1700000000000","version":2}
C_TAB_TWO_LOAD_AFTER={"status":200,"page":{"viewId":"wf-2-…","version":1,"page":2,"items":45}}
C_SAME_DOC_OLD_VERSION={"status":409,"body":{"error":"stale_view"}}
```

（`C_TAB_ONE_LOAD.server.items` 的 5 条卡片载荷在报告内简写为 `[5 张]`，原文见同一证据文件。）

- 上半（多文档隔离）成立：`snapshot.js:18` `documents: Map`、`:59` 上限 8、`:57-60` 唯一替换点、`:67-71` `seek` 只比本文档版本；两页签各自冻结，第二页签首载不使第一页签过期，第一页签刷新只替换自己（版本 +1、viewId 不变），同文档旧版本仍 409。
- **下半不成立**（`D:/tmp/r11-e.mjs`，同一真实服务）：

```text
E_FIRST_GET={"status":200,"viewId":"wf-1-1700000000000","version":1}
E_REFRESH_EMPTY_BODY={"status":200,"viewId":"wf-2-1700000000000","version":1,"items":40,"error":null}
E_REFRESH_NO_VIEWID={"status":200,"viewId":"wf-3-1700000000000","version":1,"items":40,"error":null}
E_REFRESH_GHOST={"status":409,"viewId":null,"version":null,"items":null,"error":"stale_view"}
E_REFRESH_OK={"status":200,"viewId":"wf-1-1700000000000","version":2,"items":40,"error":null}
E_GET_GHOST={"status":409,"viewId":null,"version":null,"error":"stale_view"}
E_REFRESH_TWICE_NO_ID={"a":{"status":200,"viewId":"wf-4-…","version":1},"b":{"status":200,"viewId":"wf-5-…","version":1},"distinct":true}
```

`POST /api/waterfall/refresh` 缺 `viewId`（`{}` 或 `{strict:null}`）返回 **200 并新建文档**（version 1、新 viewId），连发两次各建一份（`wf-4`／`wf-5`）。代码路径：`routes.js:81` 把缺失值映射成 `null` → `snapshot.js:41` `existing = viewId == null ? null : documents.get(viewId)` → `:42` 的 409 只拦「非空但查不到」→ `:43` 走「首次加载新文档」。这与三处书面承诺相反：整改 §1「`POST /refresh` 必须指出所属文档（`viewId` 缺失或不存在→409）」、`routes.js:83` 注释「文档已过期：如实拒绝」、派单 §1.5「`POST /refresh` 缺 `viewId`→409」。副作用：每次无 id 刷新都占一份文档配额（`MAX_DOCUMENTS=8`），足以把真实页签的文档逐个挤出。现有测试无一条覆盖「缺 viewId」（`grep -rn "waterfall/refresh" tests` 的 4 处调用都带 `viewId`），故该缺口未被 gate 拦下。**判：未闭合，阻断 M2R11-01。**

### 2.6 M2S6-06 `open` 事件移除 —— **闭合**

- r6 原文：`OPEN_EVENT_CONSUMERS={"cardListeners":["open","reveal","ctx"],"masonryListeners":["ctx","reveal"],"coverRole":"button"}`。
- 本轮实跑（探针 p6 ＋ 源码 grep）：

```text
OPEN_EVENT_CONSUMERS={"cardListeners":["reveal","ctx"],"masonryListeners":["ctx","reveal"],"coverRole":null,"coverTabindex":null,"coverCursor":"auto"}
$ grep -rn "emit('open'\|@open=\|emit(\"open\"" src tests   → 无命中（GREP_EXIT=1）
```

- 判：`WaterfallCard.vue:7-12` 封面只剩 `class`／`data-testid`／`:style`，无 `@click`／`role`／`tabindex`／`cursor:pointer`；Masonry 只转发 `reveal`／`ctx`（`:24-25`）。是净删除而非挂空处理器。**闭合**（模板闭合问题见 §5 M2R11-04）。

### 2.7 M2S6-07 坏 JSON 回空删除 —— **闭合**

- r6 原文：`PREF_WRITER={…,"malformedJsonFromAcceptedWrites":0,"uiBadJsonFallbackPresent":true}`。
- 本轮实跑（探针 p7：真实 PUT 五种输入＋三种非法类型）：

```text
PREF_WRITER={"accepted":[{"input":"","stored":"[]"},{"input":"not-json","stored":"[\"not-json\"]"},{"input":"[bad-json","stored":"[\"[bad-json\"]"},{"input":["touhou","hakurei_reimu"],"stored":"[\"touhou\",\"hakurei_reimu\"]"},{"input":[],"stored":"[]"}],"rejected":[{"input":3,"status":400},{"input":[3],"status":400},{"input":{},"status":400}],"malformedJsonFromAcceptedWrites":0,"uiBadJsonFallbackPresent":false,"missingValueBranchPresent":true}
```

- 判：`BlacklistModal.vue:82-93` 只剩 `this.list = body.value ? JSON.parse(body.value) : []`（缺失值→空名单），`try/catch` 回空已删；HTTP 读取失败反馈保留（`:84-87` `读取失败（HTTP n）`）。上游 `validatePrefValue` 仍是唯一规范化点，前端不复制。**闭合。**

## §3 I1—I4

| 项 | 结论 | 证据 |
|---|---|---|
| I1 改动完备性 | **成立** | `find src tests -newermt 05:00` 恰 16 件，与自报 8 源＋8 测试逐条对应（§1.3）；无「声明了没改」（16 件全部有实质改动：源侧 3 服务端＋5 前端，测试侧 3 改＋2 新建＋3 e2e 改）也无「改了没声明」。记录层 `m2-fix-r9.md`、`plan-change-r6.md` 属本轮整改自报，不计入改动面。 |
| I2 红→绿复现 | **成立** | 七条全跑：01（`r11-a.mjs`，自写）、02（`r11-b.mjs`，自写）、05（`r11-c.mjs`＋`r11-e.mjs`，自写）、03/04/06/07（`probes/m2s6-probes.mjs` 亲跑，末行 `M2S6_PROBES: PASS 7/7`）。r6 反证值逐条被终态替代：99px→0；409→200/46；`stored:"[\"touhou\"]"`→`"[]"`；`queryStrict:null`→`"strict"`；409→200/45；`open`→无；`uiBadJsonFallbackPresent:true`→false。**唯一例外**：05 的「缺 viewId→409」在 r6 原文里没有对应反证句（r6 只测了两页签），本轮按派单 §1.5 单测，实测 200 ⇒ M2R11-01。 |
| I3 消费端反证 | **成立（一处待议）** | 删除项零消费者：`open` 在 `src`／`tests` 无 `$emit('open'`／`@open=`（Card 的 `$listeners` 实测只剩 `reveal`／`ctx`）；坏 JSON 回空删除后无其他读取点（`reload` 是唯一读面）。新增 `viewId`：`POST /refresh` 有真实前端调用方（`WaterfallPage.vue:225` 传 `this.wf.viewId`），`snapshot-scope.test.js` 走真端点（无 mock）；`GET /api/waterfall?viewId=` 无生产调用方（仅 `snapshot-scope.test.js:96` 的 ghost 用例）→ §5 M2R11-03。 |
| I4 增量资格 | **成立** | 只判 r6 七项＋新引入；r10 已 PASS 的 r7／r8 判据逐字未变（`WaterfallPage.vue:232` `payload.version < this.wf.version`、`:237` `this.wf.version !== ownerVersion`、`:183`／`:189` seekTo 两条），`paging.spec.js:215` 仍绿。**旧 PASS 项未受影响**；无「r10 项被本轮破坏」的情况。 |

## §4 gate 原文

### 4.1 `node --test`

```text
ℹ tests 938
ℹ suites 0
ℹ pass 937
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 17238.7709
EXIT=0
```

### 4.2 waterfall E2E

```text
$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall --output=D:/tmp/b05-r11pw
  ok 41 [chromium] › tests\e2e\waterfall\paging.spec.js:274:1 › 118/119 已销毁首屏实例的迟到响应不回写共享视图，加载更多仍可用 (1.7s)
  ok 42 [chromium] › tests\e2e\waterfall\paging.spec.js:332:1 › 118/119 两页签各自冻结分页：第二页签首次加载不使第一页签分页过期 (1.7s)

  42 passed (25.1s)
EXIT=0
```

`--list`：42 例／7 文件；新增 4 例＝`paging.spec.js:274`、`paging.spec.js:332`、`blacklist.spec.js:80`、`restart-strict.spec.js:14`，均带真实断言增量（§2 各条引用其断言链）。

### 4.3 四支校验器

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=863
```

### 4.4 体积（钩子口径）

```text
388749 src\server\tag-cn.json
266981 src\server\pinyin-table.json
ALL_COUNT=2  CODE_COUNT=0
```

代码后缀最大者为 `tests/integration/waterfall/view.test.js` 19568 B（<20000，余 432 B）；`WaterfallPage.vue` 13490、`paging.spec.js` 18323。

### 4.5 指纹（收尾）

```text
$ node D:/tmp/b05-fp.cjs
FILE=400 BYTES=26496
SHA=842ede6e50eb8000ee01ec9686779bb2cba3b906b218d84b52843f9cc31b527e
```

与开审一致（本轮只新增本报告，未改源码／测试／记录层）。

## §5 新引入问题与观察项

### M2R11-01 · **阻断**：`POST /api/waterfall/refresh` 缺 `viewId` 时静默新建文档，而非 409

- 实测：`E_REFRESH_EMPTY_BODY`／`E_REFRESH_NO_VIEWID` 均 200、`version:1`、新 `viewId`；连发两次得 `wf-4`／`wf-5` 两份新文档（§2.5 原文）。
- 冲突面：整改 §1 自报「`viewId` 缺失或不存在→409」；`routes.js:83` 注释「文档已过期：如实拒绝」；派单 §1.5。三者都以「刷新必须指出所属文档」为前提，实物的缺失值分支走的是 `snapshot.js:43`「首次加载新文档」。
- 为何是阻断而非观察：它不是「未来可能」的回退缺失，而是**本轮新增语义的一半没有落地**——G122 的「不拼不同版本、不静默换新」在多文档化之后，唯一能防止「静默换新」的就是这条缺失值判据；缺了它，任何不带 `viewId` 的刷新都会把调用方悄悄挪到另一份快照，并占用 `MAX_DOCUMENTS=8` 的配额（8 次即可把真实页签的文档逐个挤出，届时真实页签的「加载更多」才开始 409）。且无任何用例覆盖该分支，gate 拦不住。
- 最小修法边界（不要扩边）：在 `routes.js` 的 `POST /api/waterfall/refresh` 处理器内，`body?.viewId == null` 时 `fail(409, 'stale_view')`（与「文档不存在」同一原因码，不新增第二套错误语义、不改 `snapshot.js` 的 `freeze`——`viewId == null` 对 `GET /api/waterfall` 的首次加载仍是合法语义，不能一刀切改 `freeze`）；在 `snapshot-scope.test.js` 的第二例补一条 `POST /refresh {}` → `409 stale_view` 的断言（现有 ghost 用例只覆盖「给了但不存在的 id」）。

### M2R11-02 · 非阻断（新引入）：黑名单写入链在单次 `fetch` 抛错后永久失效

- 实测（`D:/tmp/r11-d.mjs`：第一次 PUT `route.abort('failed')`，随后再添加一个词）：

```text
D_AFTER_FAILED_WRITE={"puts":1,"chips":1,"message":0,"msgText":null}
D_AFTER_SECOND_EDIT={"puts":1,"stored":null,"chips":2}
D_PAGE_ERRORS=[]
```

第二次编辑**没有发出任何 PUT**（`puts` 停在 1），持久值仍是 `null`，UI 显示 2 个 chip、无提示、无 pageerror。原因：`enqueue`（`BlacklistModal.vue:110-114`）用 `this.writes = this.writes.then(...)` 串行，`put`（`:94-108`）对 `!res.ok` 返回 `false` 但对**抛出的 fetch 错误**没有捕获，链一旦 reject 就再也不会执行后续 `.then`。
- 与既有口径不一致：同文件 `reload` 用 `!res.ok` 反馈、`WaterfallPage.writeAnchor` 用 `try/catch`「失败不打断浏览」；串行化把「一次失败只影响一次编辑」变成了「一次失败终止本模态的保存能力」。
- 触发条件：仅网络层失败（本机服务不可达/重启）；HTTP 4xx/5xx 不触发（`put` 返回 false，链继续）。修法建议：`put` 内 `try/catch` 统一返回 `false`（失败已由 `message` 明示），或链尾 `.catch(() => false)` 保活——两者都不新增状态、不改串行语义。

### M2R11-03 · 非阻断：`GET /api/waterfall?viewId=` 无生产调用方

`src/web` 对 `GET /api/waterfall` 只有 `WaterfallPage.vue:106` 一处，且不带 `viewId`（首次加载＝新文档）；带 `viewId` 的 GET 仅出现在 `snapshot-scope.test.js:96` 的 ghost 用例。方案 §5.1 把它登记为入参，故不是自造公开面；但若 M3 不打算用「按 viewId 重建文档」，这条入参与它的 409 分支属零消费者面（第 4 项）。与 M2R11-01 无关：修 01 不需要动 GET 分支。

### M2R11-04 · 非阻断：`WaterfallCard.vue` 模板少一个闭合 `</div>`，DOM 嵌套偏离冻结原件

- 实测（`D:/tmp/r11-d.mjs`）：

```text
D_DOM={"coverTag":"DIV","coverChildren":["posts-image-type","posts-image-wh","posts-image-actions"],"cardChildren":["post-image-v"],"typeInsideCover":true}
```

`WaterfallCard.vue:7-12` 里 `.post-image-v` 未闭合（Vue 在模板末尾自动闭合根元素，构建不报错），结果来源位／状态角标／动作条成了**封面**的子节点；冻结原件是 `.posts-image-card` 的直接子节点（原件 L9865：`_c("div",{staticClass:"posts-image-card"},[_c("img",{staticClass:"post-image-v",…}), …posts-image-type/wh/actions…])`）。
- 影响：无可见或行为差异——`.post-image-v` 未设 `position`，绝对定位子节点仍相对 `.posts-image-card` 解析，`B05-R5` 的圆角／遮罩／悬停／`card-cover` 尺寸断言全绿（42 passed）。属结构隐患（后续在封面后追加兄弟节点会落进封面里）。
- 归因：`src/` 在 HEAD 未跟踪（`git ls-files` 命中 0），无 r9 前副本，无法判定是否本轮改动引入；不据此计阻断。建议随 M4 预览接线重建封面时补齐闭合。

### M2R11-05 · 非阻断：`currentHead()`／`last` 语义已随多文档化改变

`snapshot.js:19` `last` 与 `:90-92` `currentSnapshot()` 现在表示「最近一次建立/替换的快照」，而 `view.js:66-76` 的 `currentHead()` 名字仍像「当前唯一视图」。唯一读者是 `view.test.js:171/178`（刷新失败保留旧快照的断言），因此不构成零读者面；但多文档下它不再是「全局当前」，M3 若复用需按文档读取。

### M2R11-06 · 口径（非缺陷）：02 的「版本回退」判据不再适用

文档作用域化后每个浏览文档从 `version 1` 起，r6 的 `REMOUNT_OLD_ARRIVED.version=1`（新实例 2）不再能表达「回退」。整改 §2 已把 02 的判据改为**视图身份＋成员数**（旧文档 45 张 vs 新文档 46 张），e2e `paging.spec.js:274` 同口径（`viewId` 断言 + 46 张）。这是判据随契约变更，不是放宽：若旧响应真的写入，`viewId` 会退回旧文档、后续分页只能取回 45 张。

## §6 结论

**`FIRST_REVIEW_INCREMENTAL: FAIL/1`。**

- **已闭合（6 项，不重做）**：M2S6-01 跨度保真（误差 0/0/0，含 2 列复核）、M2S6-02 销毁实例回写（旧响应不写共享视图、加载更多 200/46）、M2S6-03 黑名单串行（终态 `stored="[]"`／0 chip／12 张）、M2S6-04 启动恢复筛选（首屏 `strict=strict`、控件单选、40 张）、M2S6-06 `open` 净删除（`$listeners` 只剩 `reveal`/`ctx`、无 role/tabindex/手型）、M2S6-07 坏 JSON 回空删除（结构断言 false／缺失值分支 true）。
- **未闭合（1 项）**：M2S6-05 的「刷新必须指出所属文档」半段——`POST /refresh` 缺 `viewId` 实测 200 并静默新建文档（**M2R11-01**）。多文档隔离半段已成立，不需要重做。
- **回归面**：无。r10 已 PASS 的 r7／r8 判据（`:232`／`:237`／`:183`／`:189`）逐字未变且用例全绿；`routes.test.js`／`view.test.js` 的断言只随契约改调用（`buildView({viewId})`、refresh 带 `viewId`），未放宽——「同文档刷新 viewId 不变、version+1、旧版本 seek=409」「刷新失败保留旧快照」仍在。
- **整改下一步（增量复审即可）**：只修 M2R11-01（`routes.js` POST 处理器加缺失值判据 ＋ `snapshot-scope.test.js` 一条断言），并自行决定是否顺带修 M2R11-02（一行 `try/catch`）；其余六项与 §5 的 03/04/05/06 观察项不构成本轮阻断。复审范围＝§2.5 下半段＋新增断言＋02 的链保活（若改）＋gate 与指纹。

### 6.1 自检

- **只读（口径）**：开审后仓内新增的非截图文件只有本报告一件；本轮 e2e 按套件既定行为重写了 `artifacts/B03/screenshots/` 下 41 张用例截图（`find -newermt 08:00` 计数：blacklist 2／paging 9／preview 4／rotate-download 3／tag-display 3／waterfall 20），这些路径在 HEAD 已跟踪，故 `git status` 显示 `M`——这是套件行为，不是本轮对源码／报告的写入；指纹只走 `src,tests`，收尾仍 `842ede6e…b527e`。
- **未做**：未重判 25 行全量表、未填 G 行终态、未判方案（`plan-change-r6.md` 另行派审）、未读 `HANDOFF.md`／`PLAYBOOK.md`、未轮询进程、未扩边到 M3。
- **证据落盘**：五条自写探针脚本 `artifacts/B05/evidence/probes/r11-{a,b,c,d,e}.mjs`，亲跑原文 `artifacts/B05/evidence/m2-first-review-r11-probes.txt`（重跑五次均 exit 0）。
- **亲跑清单**：指纹开／收各一次；`find` 改动面；`paging.spec.js` 前缀 sha16；`stat` 源码与 bundle 时间序；`node --test`；waterfall e2e 全量（`--output=D:/tmp/b05-r11pw`）；`--list`；四校验器；体积机检；`probes/m2s6-probes.mjs`（7/7）；自写探针 `D:/tmp/r11-{a,b,c,d,e}.mjs`（01／02／05／03+06／refresh 缺参）；`m2-fix-r9-{probes,gate,fp,size}.txt` 与 `m2-second-review-r6.md` §7 逐条对照。
