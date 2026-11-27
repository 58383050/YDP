FIRST_REVIEW_INCREMENTAL: PASS/0

# B05 施工 M2 · 一审增量 r14（独立复核）

判整改 r12（`artifacts/B05/m2-fix-r12.md`，自报 `PASS 1/1`）对二审全量 r10 唯一阻断 **M2S10-01** 的闭合。基线＝`artifacts/B05/m2-first-review-r13.md`（`PASS/0`）。候选＝`FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d`（开审 11:23、中途 11:26、收尾 11:31 三次取样一致）。

## §0 路径冲突与本报告的效力范围

**派单指定的报告路径 `artifacts/B05/m2-first-review-r14.md` 已被另一个正在运行的会话占用，本席未覆盖它。** 观测事实：

| 时刻 | 事实 |
|---|---|
| 11:23 | 本席开审取样，该路径**不存在** |
| 11:26:06 | `dist/web/assets/index-Elbc0esc.js` 被重建（本席未执行任何构建；重建后 sha 与本席 11:24 备份同为 `036603e8…8ce5ed`，内容等价） |
| 11:28 | 该路径出现 25,760 B 报告；同时出现 `evidence/probes/r14-{a,b}.mjs`、`evidence/m2-first-review-r14-probes.txt`（均非本席产物） |
| 11:29:39 → 11:30:50 | 该文件 26,840 → 27,396 → 28,959 B，**仍在增长**（本席收尾时仍未停止） |

该报告首行同为 `FIRST_REVIEW_INCREMENTAL: PASS/0`，但其探针（`r14-a.mjs`／`r14-b.mjs`）与证据文件不是本席产物。按纪律「不覆盖既有报告」，本席把本轮独立复核落在此文件名下（`-seat-b`），并**不改动**该路径、不改动其证据文件。两份报告若结论一致，可作为同轮双席位互证；若主控只认一份，请明确指定，本席不自行合并。

**附带更正**：该报告 §1.3 把两件源码的 `mtime 11:24:55` 判为「外部构建/监听进程触碰时间戳」。实际原因是**本席在 11:24:55 做 E06 红态复现后按备份还原**（sha256 与还原前逐字节相同：`page 6766aae6…`、`store 96ffcd79…`）。结论（内容零改动、非候选漂移）不受影响，仅成因需更正。

## §1 增量资格与指纹

### 1.1 增量资格

- 上一轮 r13 判 `PASS/0`，基线无阻断遗留；本轮对象是 r10 全量 `FAIL/1` 的唯一阻断 M2S10-01 与整改 r12 的两件改动。
- 阻断有 r10 §8 的原文反证（`PAYLOAD_REPAIR_EXPRESSIONS`、`SETTER_SYNTHETIC_INVALID_REPAIRED`）与整改的改前/改后两段输出，均可独立重跑；本席自写五条探针，未复用整改脚本。
- 候选指纹与主控给定值逐字相同（§1.2），三次取样不变，无候选漂移。

### 1.2 指纹（开审 / 中途 / 收尾）

```text
开审（11:23）: FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
中途（11:26）: FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
收尾（11:31）: FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
```

`BYTES=26496` 是清单文本长度（每行 sha16＋8 位宽＋路径）；本轮两件改动仍是 5 位字节数，行宽不变，故与 `FILE=400` 同一口径。

### 1.3 改动面（自报 2 件 vs 实际 2 件）

```text
$ find src tests -type f -newermt "2026-11-16 11:00" -printf "%TH:%TM:%TS %s %p\n" | sort
11:12:59 13586 src/web/waterfall/WaterfallPage.vue
11:12:59 12453 src/web/shell/store.js
```

（`find` 于 11:24 与 11:31 各跑一次，均为这两条；11:24:55 的 mtime 变化是本席 E06 还原所致，sha256 不变。）

| 文件 | 字节 | sha256 | 与整改 §6 登记备份比对 |
|---|---:|---|---|
| `src/web/waterfall/WaterfallPage.vue` | 13586 | `6766aae6402312c49e06fb0b3066f0ef32c19bab6f39c111c16ce95b4b447ad4` | 逐字节相同 |
| `src/web/shell/store.js` | 12453 | `96ffcd7953663c484a2ec288dbfaf78fd8498249518881b736787f1d85630082` | 逐字节相同 |

无新建文件（400→400）；`tests/` 零改动（`find tests -newermt 11:00` 为空）。

**E05 的 `git status` 口径说明**：仓库 HEAD 为 `1f3a277`（2026-11-11），B05 全部产物尚未入库，`git status` 会把 B03/B04/B05 的既有文件一并列为 `M`／`??`，**不能**用来判本轮改动面（派单预期的「只含两文件」在本仓状态下不成立）。本席改用 `find -newermt` ＋ 指纹 ＋ 两文件 sha 三路互证，结论同：本轮只动这两件。

**写入披露**：跑 e2e 时 `tests/e2e/fixtures/proof.js` 的截图钩子重写了 `artifacts/B03/screenshots/` 下 43 张 PNG（gate 副作用）；除本报告与 `evidence/m2-first-review-r14/` 外无其它写入。

## §2 E01—E08 逐项（命令＋实际输出）

### E01 修补表达式清零（`src/` 全仓）

```text
$ grep -rn "payload\.items[[:space:]]*??" src tests
EXIT=1                      ← 0 命中
$ grep -rn "payload\.pageCount[[:space:]]*??" src tests
EXIT=1
$ grep -rn "viewId[[:space:]]*??" src tests
EXIT=1
$ grep -rnE "Number\([^)]*\)[[:space:]]*\|\|[[:space:]]*0" src tests
EXIT=1
$ grep -rn "Number.isInteger(page)" src tests
src/server/waterfall/routes.js:61:        if (viewId == null || !Number.isInteger(version) || !Number.isInteger(page)) {
EXIT=0
```

`routes.js:61` 是 `/api/waterfall/page` 的入参校验（不合法 → `fail(400, 'invalid_seek')`），不是「缺省补成功值」的修补：它在 HTTP 边界拒绝外部输入，符合第 4 项「系统边界才校验」，与 r10 指的「对上游已保证字段补 `[]`/`0`/第 1 页」不同类。故不计命中。

提交点现值：

```text
WaterfallPage.vue:144  const pageItems = payload.items;
WaterfallPage.vue:148  this.pageCount = payload.pageCount;
WaterfallPage.vue:149  this.pageCountKnown = payload.pageCountKnown === true;   ← r10 O20 明确保留
WaterfallPage.vue:150  setWaterfallView({ viewId: payload.viewId, version: payload.version, page: payload.page });
store.js:261  wf.viewId = viewId;
store.js:262  wf.version = version;
store.js:263  wf.page = page;
```

原文见 `evidence/m2-first-review-r14/e01-grep.txt`。

### E02 setter 直传（隔离 Node 进程，自写探针）

```text
$ node evidence/m2-first-review-r14/e02-setter.mjs
E02_INITIAL={"value":{"viewId":null,"version":0,"page":1},"types":{"viewId":"object","version":"number","page":"number"}}
E02_INVALID_PASSTHROUGH={"value":{"version":"bad","page":0},"types":{"viewId":"undefined","version":"string","page":"number"}}
E02_LEGAL={"value":{"viewId":"wf-2-1700000000000","version":2,"page":2},"types":{"viewId":"string","version":"number","page":"number"}}
E02_EMPTY_ARGS={"value":{},"types":{"viewId":"undefined","version":"undefined","page":"undefined"}}
E02_RESULT=PASS
E02_SAME_OBSERVABLE=true
EXIT=0
```

`{viewId:undefined, version:'bad', page:0}` 原样落库（`viewId` 的 `undefined` 被 `JSON.stringify` 省略，`types` 行显示仍是 `undefined`，不是 `null`）；`{}` 三个 `undefined` 也原样写入。合法值原样。没有任何类型/范围改写。

`E02_INITIAL` 的 `{null,0,1}` 是 `uiState.waterfallUi` 的启动初值（`store.js:65-70`），不是 setter 补出来的——E02_EMPTY_ARGS 证明 setter 会把初值覆盖成 `undefined`。

### E03 成功契约不变（隔离真服务＋真库）

```text
$ node evidence/m2-first-review-r14/e03-contract.mjs
E03_REAL_SNAPSHOT_CONTRACT=[{"name":"empty","status":200,"items":0,"pageCount":1,"viewId":"wf-1-1700000000000","version":1,"page":1},{"name":"initial","status":200,"items":40,"pageCount":2,"viewId":"wf-2-1700000000000","version":1,"page":1},{"name":"refresh","status":200,"items":40,"pageCount":2,"viewId":"wf-2-1700000000000","version":2,"page":1},{"name":"page","status":200,"items":5,"pageCount":2,"viewId":"wf-2-1700000000000","version":2,"page":2}]
E03_TYPES=[{"name":"empty","items":"array","pageCount":"number","viewId":"string","version":"number","page":"number","pageCountKnown":"boolean"}, … 同型 4 条]
E03_KEYS=["anchor","items","page","pageCount","pageCountConfirmed","pageCountKnown","pageSize","totalKnown","version","viewId"]
E03_CHECK_empty=PASS
E03_CHECK_initial=PASS
E03_CHECK_refresh=PASS
E03_CHECK_page=PASS
E03_RESULT=PASS
EXIT=0
```

与 r10 §8 `REAL_SNAPSHOT_CONTRACT` 逐字段一致（`items` 0/40/40/5、`pageCount` 1/2/2/2、`version` 1/1/2/2、`page` 1/1/1/2、`viewId` 同为 `wf-1…`／`wf-2…`）。空集合 `pageCount=1` 再次证伪「空集合需要补 0」——补 0 会让空态从「第 1 页/共 1 页」变成「共 0 页」。

### E04 失败不兜成成功（真浏览器，首屏 GET 500）

```text
$ node evidence/m2-first-review-r14/e04-failure.mjs
E04_CONTROL={"state":"ready","items":12,"pageCount":1,"pageCountKnown":true,"viewId":"wf-1-1700000000000","version":1,"page":1,"errorMessage":"","refreshError":""}
E04_INTERCEPTED=1
E04_FAILURE={"state":"error","errorMessage":"HTTP 500","refreshError":"","items":0,"pageCount":0,"pageCountKnown":false,"wf":{"viewId":null,"version":0,"page":1},"cards":0,"emptyState":false,"errorText":"瀑布流读取失败：HTTP 500"}
E04_ANCHOR={"before":"","after":""}
E04_CHECK state error=PASS
E04_CHECK items not committed=PASS
E04_CHECK pageCount not committed=PASS
E04_CHECK wf untouched=PASS
E04_CHECK no empty-success frame=PASS
E04_CHECK error text from existing handler=PASS
E04_CHECK anchor not written=PASS
E04_CHECK control is ready=PASS
E04_RESULT=PASS
```

对照组（不拦截）首屏 `ready`／12 张；实验组 `state=error`、`items=0`／`pageCount=0`／`wf` 仍为启动初值、`cards=0`、不出现空态成功画面（`emptyState=false`），错误文案来自既有失败处理（`init` 的 `catch` → `瀑布流读取失败：HTTP 500`）。锚点在实验前被清成 `''`，失败后仍为 `''`，证明没有半截视图落到持久面。

### E05 无越界

```text
$ grep -n "^export" src/web/shell/store.js | tail -3
253:export function getWaterfallUi()
259:export function setWaterfallView({ viewId, version, page })
267:export function setWaterfallStrict(strict)

$ sed -n '267,269p' src/web/shell/store.js
export function setWaterfallStrict(strict) {
  uiState.waterfallUi.strict = typeof strict === 'string' ? strict : '';
}
```

- `setWaterfallView` 签名、导出名、返回值（无）未变；`setWaterfallStrict` 的 `typeof` 判定未被顺手改（r10 O20 要求保留）。
- `pageCountKnown === true` 保留（`:149`）；`append` 语义保留（`:146`，加载更多＝`[...this.items, ...pageItems]`，其余＝整页替换）。
- 无新导出、无新文件（`FILE=400` 不变）、`tests/` 零改动。
- `dist` 与源码一致：`dist/web/assets/index-Elbc0esc.js`（359811 B，sha `036603e8…8ce5ed`）内 `const s=e.items;`、`this.pageCount=e.pageCount,`、`function Zd({viewId:e,version:t,page:s}){const i=$.waterfallUi;i.viewId=e,i.version=t,i.page=s}` 三处均为直传，无 `??` 修补。
- 三种真实状态（`evidence/m2-first-review-r14/probes.txt`）：空列表 `items=0/pageCount=1/pageCountKnown=true`、空态文案可见、无「加载更多」；首屏 12 张／`pageCount=1`／无「加载更多」；45 张末页 `page=2/pageCount=2`／「加载更多」消失／`version` 保持 1（加载更多不换代）。

### E06 红→绿可复核（本席自造红态）

```text
$ node evidence/m2-first-review-r14/e06-probe.mjs        ← 绿态基线
E06_CHECK store-invalid-passthrough=PASS {"version":"bad","page":0}
E06_CHECK store-legal-passthrough=PASS {"viewId":"wf-9-1","version":3,"page":2}
E06_CHECK component-no-repair-expressions=PASS []
E06_CHECK component-direct-mapping=PASS
E06_RESULT=PASS
GREEN_EXIT=0

$ python -B evidence/m2-first-review-r14/red.py
RED_APPLIED …/WaterfallPage.vue 13597
RED_APPLIED …/store.js 12516

$ node evidence/m2-first-review-r14/e06-probe.mjs        ← 红态
E06_CHECK store-invalid-passthrough=FAIL {"viewId":null,"version":0,"page":1}
E06_CHECK store-legal-passthrough=PASS {"viewId":"wf-9-1","version":3,"page":2}
E06_CHECK component-no-repair-expressions=FAIL ["payload.items ??","payload.pageCount ??"]
E06_CHECK component-direct-mapping=FAIL
E06_RESULT=FAIL/3
RED_EXIT=1

$ cp 备份 → 两文件；sha256 复核
RESTORED src/web/waterfall/WaterfallPage.vue 13586 6766aae6…47ad4 MATCH
RESTORED src/web/shell/store.js 12453 96ffcd79…30082 MATCH

$ node evidence/m2-first-review-r14/e06-probe.mjs        ← 还原后
E06_RESULT=PASS
GREEN_EXIT=0

$ node D:/tmp/b05-fp.cjs
FILE=400 BYTES=26496 SHA=3a4bc2b2…c02d
```

红态的 `{"viewId":null,"version":0,"page":1}` 与 r10 的 `SETTER_SYNTHETIC_INVALID_REPAIRED` 逐值相同，证明修补确实存在过、现在确实删净；还原后两文件 sha256 与开审逐字节一致、指纹回到候选。

说明：组件侧的「修补存在与否」只能做源码级判定——真实载荷恒含 `items`/`pageCount`，补与不补在运行期是恒等变换，任何浏览器探针都无法区分（这正是 r10 判它为「不可达分支」的理由）。故 E06 用「store 运行期直传＋组件源码零修补」两段合一，而不是假装能跑出行为差异。

### E07 gate 亲跑

```text
$ node --test
EXIT=0
ℹ tests 938
ℹ pass 937
ℹ fail 0
ℹ skipped 1
ℹ duration_ms 16911.8264
```

```text
$ npx playwright test tests/e2e/waterfall --reporter=line --output=D:/tmp/b05-m2r14pw
[42/44] … paging.spec.js:215:1 › 118/119 乱序刷新不得回滚视图，加载更多仍可用
[43/44] … paging.spec.js:274:1 › 118/119 已销毁首屏实例的迟到响应不回写共享视图，加载更多仍可用
[44/44] … paging.spec.js:332:1 › 118/119 两页签各自冻结分页：第二页签首次加载不使第一页签分页过期
  44 passed (23.9s)
EXIT=0
```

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

```text
$ 体积机检（只计 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）
ALL_COUNT=400  CODE_COUNT=381  OVER=0
TOP3=[[19923,"src\server\main.js"],[19819,"src\server\crawl\repository.js"],[19732,"tests\integration\waterfall\view.test.js"]]
```

`OVER=0` 即代码后缀文件无一件 >20000 B；最大代码文件是 `main.js` 19923 B（余 77 B），与 r13 M2R13-02 一致。

未遇端口假红：本轮 e2e 首跑即 44 passed，未出现 `15199 is already used`；`npx playwright test` 直接可用（派单原命令在本 shell 因 PATH 形态找不到 `node`，属 r13 M2R13-03 已登记现象，本席改用 `npx`）。

### E08 五项表态

见 §5。

## §3 义务表 21 行逐行判定

来源：`D:/tmp/b05-m2-r14-obligations.md`（机检生成，21 行，禁抽样禁合并）。判定口径：`闭合`／`未闭合`／`不适用`（引导词、标题、判断陈述无独立义务，标「不适用」并说明）。

| 行 | 义务要点 | 判定 | 本轮核法（输出见 §2） |
|---|---|---|---|
| O01 | 阻断标题：成功快照消费/提交端为缺字段输入造回退 | 不适用（标题） | 该阻断已由 E01/E02/E06 证明消失 |
| O02 | 「位置：」引导词 | 不适用（引导） | — |
| O03 | `WaterfallPage.vue:143` `payload.items ?? []` | 闭合 | E01：`grep` 0 命中；现值 `:144` 为 `const pageItems = payload.items;` |
| O04 | `WaterfallPage.vue:147` `payload.pageCount ?? 0` | 闭合 | E01：0 命中；现值 `:148` 为 `this.pageCount = payload.pageCount;` |
| O05 | `store.js:258–262` 的 `null`／`Number(...)||0`／页号夹取 | 闭合 | E01：`viewId ??`／`Number(...)||0` 均 0 命中；E02：非法值原样落库 |
| O06 | 唯一生产链：`snapshot.js` head 出料、`freeze:45–54` 建字段、GET/POST/page 共用、`Page:149` 是唯一生产调用 | 闭合 | E03 四条均从同一 head 出料且字段齐；`grep setWaterfallView` 仅声明 `:259` ＋调用 `:150` |
| O07 | 冲突陈述：违反第 4 项，属既存残留、非 r11 改坏、非旧阻断重计 | 不适用（判断陈述） | 该残留本轮已删净（E01/E06），无需再判成因 |
| O08 | 「上游保证与消费者：」引导词 | 不适用（引导） | — |
| O09 | `items` 恒为 `slicePage` 数组（空结果也是 `[]`）；`pageCount` 恒由 `pageCountOf` 生成 | 闭合 | E03：四条 `items` 类型 `array`、`pageCount` 类型 `number`；空集合 `pageCount=1` |
| O10 | `viewId` 字符串、`version` 同文档递增整数、成功 `page` 正整数、失败不返回半截 head | 闭合 | E03：`viewId` 均 `wf-*` 字符串、`version` 1/1/2/2、`page` 1/1/1/2；E04：500 时无任何字段被提交 |
| O11 | 三种 HTTP 取数路径先查 `response.ok`；非 2xx／JSON 失败进入既有失败处理 | 闭合 | 代码 `:106-109`／`:178-182`／`:225-230` 均 `.then(r => { if (!r.ok) throw … })` 先于 `applyView`；E04 实测 500 → `state=error` |
| O12 | `setWaterfallView` 生产调用仅 `Page:149`＋声明；无「传部分字段重置」调用；启动默认值在 uiState | 闭合 | `grep setWaterfallView src tests`：仅 `store.js:259`、`WaterfallPage.vue:48/150`（其余两处为注释）；初值在 `store.js:65-70` |
| O13 | 「本席反证命令：」引导词 | 不适用（引导） | — |
| O14 | 「持久副本可在仓库根运行：」引导词 | 不适用（引导） | — |
| O15 | 真实空集合/首屏/刷新/分页均经真服务观察 | 闭合 | E03 本席独立复现，四行与 r10 原文逐字段一致 |
| O16 | 隔离 setter 证明修补存在；不称生产会发坏载荷；空集合 `pageCount` 仍为 1 | 闭合 | E02（现值直传）＋E06 红态复现（修补存在时被改成 `null/0/1`）＋E03 空集合 `pageCount=1` |
| O17 | 为何阻断而非观察：直接违反第 4 项；verify-readers 不能否证 | 不适用（判断陈述） | 阻断已闭合；`verify-readers` 仍 PASS（`keys=861`），与本项无冲突 |
| O18 | 「最小修法边界：」引导词 | 不适用（引导） | — |
| O19 | 只改两个提交职责，按载荷直接映射，删除默认成功值与重复类型/范围修补 | 闭合 | 改动面恰为这两件（§1.3）；E01 五类表达式全 0 命中；E03 契约不变 |
| O20 | 保留 uiState 初值、真实可缺失来源/元数据、失败提示、销毁判活、`ownerVersion` 判据 | 闭合 | 初值 `store.js:65-70`；`pageCountKnown` 保留 `:149`；失败提示 E04；`_isDestroyed` `:101/:141`、`ownerVersion` `:175/:184/:190`（seekTo）与 `:220/:238`（refreshView）未改 |
| O21 | 不新增 schema 校验器、适配层、重置入口、坏载荷修复器；不新造消费者；不代写代码 | 闭合 | 无新文件（`FILE=400`）、无新导出（E05）、无新增校验/回退（E01） |

**统计：闭合 13 行／不适用 8 行（均为标题、引导词或判断陈述）／未闭合 0 行。**

## §4 反例清单 6 条结论

**1. 是否另有位置对同一载荷做缺省修补。**
逐点核过：`payload` 在组件内只读 6 处（`:115` anchor、`:144` items、`:148` pageCount、`:149` pageCountKnown、`:150` setter、`:233` version 比较），无第二处修补；`src/web/waterfall/` 内其余 `??` 都是不同事实（`external-links` 的 originUrl、`layout-model` 的 resolution 文本、`preview-model` 的角度表、`WaterfallMasonry` 的 pageKey）。
**唯一同类残留**：`waterfall-model.js:25` `anchorWorkOf(items)` 内 `(items ?? []).find(...)`。判**未打破本阻断**，理由三条：① 它不消费载荷，只消费已提交的 `this.items`（唯一调用方 `WaterfallPage.vue:156` 的 `writeAnchor()`，恒传数组）；② 它不在 r10 点名的两个提交职责内，也不在本轮改动面内（本轮零改动该文件）；③ 其 `null` 返回是「无锚点」的合法业务态，不是「把坏载荷修成成功画面」。**登记为观察项 M2R14b-01**（一行可删：`(items ?? [])` → `items`），交二审决定是否折入下一轮。

**2. `append=true` 语义是否变。**
未变：`this.items = append ? [...this.items, ...pageItems] : pageItems;`（`:146`）。真实数组下语义与改前逐字相同，e2e 45 张用例绿（`paging.spec.js:7` 断言 40 → 45、`unique=45`）。若载荷缺 `items`，现在会在 `[...]` 展开时抛错而不是静默空页——这是**期望**；且三个调用点都在 `try` 内（`:111`／`:185`／`:234`），异常落到既有失败处理（首屏 → `state=error`；跳页/刷新 → `refreshError`），不会白屏无提示。E04 已实测该失败面。

**3. 既有 938 例与 44 例是否变成空转。**
未空转。本席做了一次变异实验（`evidence/m2-first-review-r14/e05-mutation-{red,green}.txt`）：把构建产物里 `this.pageCount=e.pageCount,` 改成 `this.pageCount=e.pageCount+1,`，`paging.spec.js` 首例在 `:40`（末页入口应消失）红：

```text
Error: expect(locator).toHaveCount(expected) failed
Expected: 0
Received: 1
> 40 |     await expect(more).toHaveCount(0); // 末页（page === pageCount）→ 入口消失
1 failed
RED_EXIT=1
```

还原 bundle（sha `036603e8…` MATCH）后同一例 `1 passed (5.0s)`、`GREEN_EXIT=0`。变异只落在 `dist`（构建产物），未改 `src`／`tests`，还原后字节一致。

**4. 失败路径是否被误判为成功。**
否。`response.ok` 判定在三处都早于 `applyView`（`:106-109`／`:178-182`／`:225-230`）；E04 实测首屏 500 → `state=error`、`items/pageCount/wf` 全为初值、空态不出现、锚点未写。

**5. 是否新增公开面／新文件／新导出。**
否。`setWaterfallView` 签名 `({ viewId, version, page })`、导出名、返回值（无）未变；`store.js` 导出列表 30 条与改动前同（`getWaterfallUi`／`setWaterfallView`／`setWaterfallStrict` 三条瀑布流相关，位置 `:253/:259/:267`）；`FILE=400` 不变，无新文件。

**6. 是否用「恒等变换」当免回归理由而无输出。**
本席不采信整改报告的自述作为证据：E03 由本席独立跑出四条契约，E02/E06 由本席独立复现红绿，§2 所有输出均为本席命令结果。整改 `before.txt`／`after.txt` 只作线索，未作为判定依据。

## §5 五项表态

**F01 功能完整 —— 成立。** 本轮无新增功能，整改只删回退，不改变任何 seq 的可观测行为：E03 四条成功契约与 r10 原文逐字段一致（`items` 0/40/40/5、`pageCount` 1/2/2/2、`version` 1/1/2/2、`page` 1/1/1/2），说明删除在真实载荷上是恒等变换，不丢 seq 覆盖。可运行证据：`evidence/m2-first-review-r14/` 下 `e01-grep.txt`、`e02-setter.mjs`、`e03-contract.mjs`、`e04-failure.mjs`、`e05-states.mjs`、`e06-red-green.txt` ＋ gate 原文（§2 E07）。25 行 seq 判定按派单「不要重做清单」不重判；M2 交付项登记与 G 行终态仍待全量审核与第二段统一执行，本报告不代填。

**F02 模块化 —— 成立。** 改动只在 `WaterfallPage.applyView`（提交点）与 `store.setWaterfallView`（唯一写入口）两个既有函数体内，依赖方向未变（组件 → store，未反向）；无新增依赖、无新增文件（`FILE=400` 不变）。体积：两文件 13586 B／12453 B，`src,tests` 内代码后缀超 20000 B 的文件数 `OVER=0`（最大 `main.js` 19923 B，本轮未动）。领域可脱离 UI 测试：`setWaterfallView` 在隔离 Node 进程里直接可测（E02）。

**F03 禁止补丁套补丁 —— 成立。** 删除的是同一事实的第二套表示（「成功载荷一定有的字段」被读端再解释一次），删后每个字段只有一处语义：服务端 `head()` 出料 → `applyView` 直接映射 → `setWaterfallView` 直接写。没有新增适配层、兼容层、后置迁移或修复器（E01 五类表达式 0 命中，E05 无新导出/新文件）；也没有把回退换个形式留下（无「校验后抛错」「先补再判」「默认参数」——`setWaterfallView({})` 实测三个 `undefined`，不补任何值）。

**F04 禁止给不存在的东西加判定 —— 成立。** 删掉的三段正是「上游不可能产出的坏输入」的处理：`items` 恒为 `slicePage` 数组（空结果也是 `[]`）、`pageCount` 恒为 `pageCountOf` 结果（≥1）、`viewId` 恒为 `wf-<n>-<clock>` 字符串、`version` 恒为同文档递增整数、成功 `page` 恒为正整数——E03 逐条实测字段类型与取值。保留项均属真实可缺失/可非字符串事实：`pageCountKnown === true`（G-CAND-121 末页未确证态）、`setWaterfallStrict` 的 `typeof`、`uiState` 启动初值、失败提示、销毁判活与 `ownerVersion`——都有当前生产触发。未新增无调用方的公开面（E05）。

**F05 良好修改空间 —— 成立。** 两个函数各收敛一处语义，后续协议变更只需改服务端 `head()`；提交策略若变（如加归属字段）也只动 `applyView` 一处。同一事实不再多处表示：`payload.items` 只在 `:144` 取一次、`pageCount` 只在 `:148` 取一次、`wf` 三字段只在 `:261-263` 写一次。

## §6 结论与观察项

**判定：`PASS/0`（唯一阻断 M2S10-01 闭合）。**

1. **M2S10-01 闭合。** 五处修补（`payload.items ?? []`、`payload.pageCount ?? 0`、`viewId ?? null`、`Number(version) || 0`、`Number.isInteger(page) && page >= 1 ? page : 1`）在 `src/` 全仓 0 命中；现值是直接映射＋三行直写。E06 自造红态复现出 r10 的 `{"viewId":null,"version":0,"page":1}`，还原后逐字节一致、指纹回到候选——修补确实存在过、确实删净。
2. **不是换皮。** 无「校验后抛错」「dev 断言」「默认参数」「先补再判」；`setWaterfallView` 仍是唯一写入口（`WaterfallPage.vue:150` 唯一调用）且仍是纯写入（三行赋值，无返回）。
3. **契约面成立。** `items` 数组、`pageCount` 数值（空集合为 1）、`viewId` 字符串、`version` 同文档递增、成功 `page` 正整数，四条成功路径实测与 r10 原文一致；失败一律由 `response.ok` 拦截，500 时不写 `items`／`pageCount`／`wf`、不写锚点。
4. **测试零改动。** 未改任何测试文件，不存在「改输入」「删用例」「给测试加回兜底」；被删修补在 `tests` 下零消费者。既有 938／44 未空转（变异实验红→还原→绿）。
5. **三种真实状态正常。** 空列表 `items=0/pageCount=1/page=1`＋空态文案；首屏 12 张／`pageCount=1`；末页 45 张 `page=2/pageCount=2` 且「加载更多」消失。`store` 初始态 `{null,0,1}` 可用，`setWaterfallView` 未被提前调用。
6. **gate 全绿。** `node --test` 938/937/0/1（首跑即绿）；waterfall e2e **44 passed (23.9s)**／7 文件（首跑即绿，未遇端口假红）；四校验器 `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=861`；`OVER=0`；开/收尾指纹同为 `FILE=400 BYTES=26496 SHA=3a4bc2b2…c02d`。

### 观察项（均非阻断）

| 编号 | 内容 | 处置建议 |
|---|---|---|
| **M2R14b-01** | `waterfall-model.js:25` `anchorWorkOf(items)` 内 `(items ?? [])`：唯一调用方恒传数组，属不可达守卫，与 M2S10-01 同类但不在其点名范围与本轮改动面。 | 一行可删（`(items ?? [])` → `items`）；建议下次触碰该文件时一并处理，或由二审裁定是否折入下一轮。本轮不据此判未闭合（理由见 §4 反例 1）。 |
| **M2R14b-02** | 两件源码 `mtime 11:24:55` 是本席 E06 红态复现后按备份还原所致；sha256 与开审逐字节相同（`6766aae6…`／`96ffcd79…`），指纹三次取样不变。 | 漂移判定一律用 sha/指纹，不用 mtime。另：并发会话的报告把该 mtime 归因为「构建/监听进程」，成因需更正（§0）。 |
| **M2R14b-03** | 跑 e2e 时 `proof.js` 截图钩子重写 `artifacts/B03/screenshots/` 下 43 张 PNG（gate 副作用）。 | 由主控在收口时统一还原；本席不执行写操作。 |
| **M2R14b-04** | 仓库 HEAD `1f3a277`（2026-11-11）早于 B05，`git status` 不能作为本轮改动面证据（E05 派单预期不成立）。 | 后续派单的 E05 建议直接写「用 `find -newermt` ＋ 指纹」，不要以 `git status` 为判据。 |
| **M2R14b-05** | 派单报告路径 `m2-first-review-r14.md` 在 11:28 被另一会话占用并持续写入（11:29:54 仍增长），其探针/证据非本席产物。本席未覆盖，改落本文件。 | 请主控确认「同轮双席位」是否预期；若不是，需排查派单重复。两份报告结论同为 `PASS/0`。 |
| **M2R14b-06** | `setWaterfallView` 无直接单元测试，其直传语义目前只由 e2e 间接覆盖＋本席探针证明。 | 不构成缺陷（本轮是纯删除）；M3 若扩展该 setter，建议补一条 `tests/unit/web` 用例锁住「按值直传」。 |
| **M2R14b-07** | `snapshot.js:6` 仍称「方案 §5.1 把 viewId 列为 GET 与 /page 入参」，与 r13 后 GET 不接受 `viewId` 的现状不符（r10 O10-01 已登记）。 | 维持 r13 M2R13-01 的处理口径：下次触碰该文件时改一句，不为一句注释单开整改轮。 |
| **M2R14b-08** | 派单原命令 `node node_modules\@playwright\test\cli.js …` 在本 shell 因 PATH 形态找不到 `node`（r13 M2R13-03 同现象）；本席用 `npx playwright test`，`44 passed`、exit 0。 | 后续 gate 统一 `npx`（或用 Windows 终端跑原命令）；「无汇总行/exit 1」不等于用例失败。 |

**效力边界。** 本报告是**增量**一审 PASS。按 AGENTS.md §5「增量 PASS 后补一次全量，全量 PASS 才算收口」，**不构成 M2 收口**，也不构成功能已实现；M2 交付项登记与 G 行终态仍待全量审核与第二段统一执行。M2R14b-01～08 为观察项，不阻断二审入口。

**本轮证据。** `artifacts/B05/evidence/m2-first-review-r14/`：`e01-grep.txt`、`e02-setter.mjs`、`e03-contract.mjs`、`e04-failure.mjs`、`e05-states.mjs`、`e06-probe.mjs`、`red.py`、`probes.txt`（四探针原始输出）、`e06-red-green.txt`（红→绿与还原哈希）、`e05-mutation-{red,green}.txt`（变异实验）、`node.txt`／`e2e.txt`／`validators.txt`／`size.txt`／`fp.txt`（gate 原文）。
