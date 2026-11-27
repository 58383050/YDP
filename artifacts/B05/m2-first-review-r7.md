FIRST_REVIEW_INCREMENTAL: FAIL/1

# B05 施工 M2 · 一审增量 r7

本轮基线为二审增量 r3（`artifacts/B05/m2-second-review-r3.md`，`FAIL/1`：M2S3-01 旧分页响应覆盖已提交的新筛选视图；M2S3-02 方案表头措辞非阻断），不是整改方自述，也不是一审 r6 的 PASS。只判 M2S3-01 的闭合、本轮是否留下真实缺口与新引入问题；不重判 25 行全量表、不填 G 行终态。

**结论**：功能面闭合——旧视图的等待中分页响应（成功与失败）都已被归属判据整份丢弃，在途锁不泄漏，同视图双击/失败提示未回归，末页入口仍由模板管。**结构面不闭合**：`stale` 判据三个析取项中，前两条（`payload.viewId`、`payload.version` 与归属比较）在现有服务端契约下恒假，实测该场景 `COND1=false / COND2=false / COND3=true`；只有 `this.wf.version !== owner.version` 有真实消费。按最高要求第 4 项（重复校验上层已保证的不变量）与第 5 项（同一事实多处表示）判 **M2R7-01 阻断**，见 §6.1。另有三条非阻断观察（§6.2—§6.4）。

## §1 增量资格／指纹／改动面

### 1.1 增量资格

- 基线明确：二审 r3 的 `FAIL/1` 是同一审核链上一轮的结论；本轮对象是整改 r5（`m2-fix-r5.md` ＋ `evidence/m2-fix-r5-{red,green,gate,probe,fp}.txt`）。
- 范围按派单限定：M2S3-01 三件事、真实缺口、新用例覆盖力、既有用例零改动、I1/I2/I3、gate。未自行扩大为 25 行表全量复判；M2S3-02 属方案表头，本轮只核方案侧是否已改（已改，见 1.3）。
- 方案变更 r5 已另派一审并 PASS（`plan-change-r5-review-r1.md` 首行 `PLAN_CHANGE_REVIEW_INCREMENTAL: PASS/0`）；方案语义不在本轮射程，只核它与实现引用是否一致。

### 1.2 指纹（开审）

亲跑 `node D:/tmp/b05-fp.cjs`：

~~~text
FILE=398 BYTES=26348
SHA=1e5589cb18de82a3c4a6f6e58786c69eaf67bc111d695dfddf6c51828542eabf
~~~

与派单一致。`BYTES` 是指纹清单（398 行 `sha16 + 8 位宽大小 + 路径`）的字节数，不随源码体积变化；源码总体积变化见 1.3。

### 1.3 改动面（独立核，不采信整改自述）

`src,tests` 内 mtime ≥ 03:19 的文件**只有两件**：

| 文件 | 大小 | mtime | 变化 |
|---|---:|---|---|
| `src/web/waterfall/WaterfallPage.vue` | 11160 → **11906** | 03:44:22 | `seekTo` 请求归属与失效丢弃 |
| `tests/e2e/waterfall/paging.spec.js` | 6790 → **10408** | 03:43:59 | 文件尾追加两例 |

两条独立佐证：

1. **单次编辑**：整改会话日志（`D:/tmp/b05m2Fix5.out`，413 条 function_call／1201 条记录）中，`WaterfallPage.vue` 在 03:44:22 只有一次 `Edit`（old 606 字符 → new 1130 字符，覆盖原 `:158-187` 守卫块）；此前对同一文件的编辑均在 03:13:56 及更早（r4 期）。无第二次写入。
2. **纯追加**：`paging.spec.js` 中新块 `// G-CAND-122…` 起始于字节 **6791**，其前一字（字节 6790）是追加串首字符的换行，前缀 **6790 B 恰为 r4 体积**（二审 r3 §1.2 表：`无 → 6790`）→ 追加式写入，原 4 例字节未动（另见 §3.4 的 `--list` 与用例总数对照）。

其余：`waterfall.spec.js` 仍 14284 B／mtime 02:57（未写）；`waterfall-model.js`、`routes.js`、`main.js`、`m7-negatives.test.js`、`tag-display.spec.js` 均停 02:50；`tests/` 其余文件无新写入。

记录层：`m2-report.md` 03:47 追加 §12（旧段未改）；`m2-seq-table.md` 仍 03:14（未改，与整改声明一致）；`construction-plan.md` 03:43 改 §14.2 表头（**147006 B**，sha256 前缀 `78da6a8b…`；派单记 147098 B，差 92 B，见 §6.4）；`evidence/m2-fix-r5-*` 03:46 生成。

`dist/web/assets/index-CE7Dowom.js` 构建于 **03:44:43**，晚于 03:44:22 的源码改动 21 秒 → 本轮 e2e 跑的是含归属判据的新包；红态跑在 03:44:01，早于该构建，故红态用的是 r4 包。

## §2 M2S3-01 是否闭合

### 2.1 归属判据只用既有事实——成立

`WaterfallPage.vue:162`：

~~~js
      const owner = { viewId: this.wf.viewId, version: this.wf.version };
~~~

- 两个字段都取自 `this.wf`（`getWaterfallUi()`，`shell/store.js`）；`setWaterfallView` 仍是唯一写入点：定义在 `store.js:258`，全仓唯一调用在 `WaterfallPage.vue:137`（`applyView` 内）。本轮未新增 `data()` 字段（`:57-69` 与 r4 相同，仅 `pendingPage`）、无时间戳、无页缓存、无 `Set` 清洗。
- `owner` 是 `seekTo` 内的局部常量，随请求存活、不参与渲染，不构成「第二份当前视图」。
- `pageQuery(this.wf, page)`（`waterfall-model.js:14-20`）把 `viewId/version/page` 写进查询串，与 `owner` 同一 tick 读取同一 `this.wf`，两者不可能分叉。

### 2.2 三个条件：只有第三条有真实消费——不成立（M2R7-01）

代码 `:171-175`：

~~~js
        const stale =
          payload.viewId !== owner.viewId ||
          payload.version !== owner.version ||
          this.wf.version !== owner.version;
        if (stale) return;
~~~

服务端契约（决定这三条能不能成立）：

- `routes.js:56-66`：`/page` 把 `viewId/version` 原样交给 `view.seekPage`，`!result.ok` 时 `fail(409, reason)`——**版本不符永远不会以 200 载荷返回**。
- `snapshot.js:53-62`：`seek` 先判 `viewId !== current.viewId || version !== current.version` → `{ok:false, reason:'stale_view'}`；通过后才 `head(current, page)`，而 `head`（`:13-25`）的 `viewId/version` 只取自 `current`，即刚刚校验通过的那一份。
- 客户端请求由同一 `this.wf` 构造（2.1）。

因此对任何 `ok` 载荷：`payload.viewId === 请求 viewId === owner.viewId`、`payload.version === 请求 version === owner.version`——前两个析取项恒假。

本轮仓外探针（stdin 执行，真实服务＋Chrome `channel:'chrome'`，临时库 finally 关闭；脚本 `D:/tmp/r7-probe1.mjs`）在同一场景（分页在途 → 切严格 → 放行旧响应）同时打印请求、响应与三个条件：

~~~text
REQ={"viewId":"wf-1-1700000000000","version":"1","page":"2"}
RESP={"viewId":"wf-1-1700000000000","version":1,"page":2,"items":5}
BEFORE_REFRESH={"version":1,"viewId":"wf-1-1700000000000","page":1,"pendingPage":2}
FRESH={"version":2,"viewId":"wf-1-1700000000000","page":1}
AFTER={"version":2,"viewId":"wf-1-1700000000000","page":1,"items":40}
COND1_payload_viewId_ne_owner=false
COND2_payload_version_ne_owner=false
COND3_wf_version_ne_owner=true
~~~

即：判据真正生效的那一次，**只有第三条为真**；前两条在同一时刻都为假，且不可能为真。跨标签探针（`D:/tmp/r7-probe2.mjs`）从反面补证——让服务端快照前进到 v2 而页面 A 仍持 v1，A 点「加载更多」：

~~~text
A_VERSION=1 B_VERSION=2
CROSS_TAB_STATUS=409
CROSS_TAB_NOTICE=" 刷新失败：HTTP 409（继续显示上次的页面） "
A_STATE={"version":1,"page":1,"items":40,"pendingPage":null}
~~~

服务端只回 409，不存在「版本不符的 200 载荷」给第二条判。结论：第 4 项（对上层已保证的不变量重复校验）与第 5 项（`owner.version` 与 `payload.version` 是同一事实两处表示）不成立，详见 §6.1。**这不是功能缺陷**——行为正确；但五项须同时成立。

### 2.3 成功与失败都被挡住，`finally` 仍清在途锁——成立

- 旧成功响应：探针 1 `AFTER={"version":2,"page":1,"items":40}`（未写 items/page/pageCount、未 `writeAnchor`、未 `scrollTo`——`:176-178` 全在 `if (stale) return` 之后）。
- 旧失败响应：探针 4 段 A（`D:/tmp/r7-probe4.mjs`，挂起后放行 500）：

~~~text
STALE_FAILURE={"version":2,"page":1,"items":40,"pendingPage":null,"refreshError":""} BANNER=0
~~~

- 早退不泄漏锁：`:184-186` 的 `finally` 在 try 与 catch 的两条 `return` 上都执行；探针 1／4 收尾 `pendingPage` 均为 `null`，随后新视图的「加载更多」可再次发起（探针 5：放行后再点，`REQ_COUNT` 1→2、items 40→45）。

### 2.4 既有保证未回归——成立

~~~text
SAME_VIEW_FAILURE={"version":3,"page":1,"items":40,"pendingPage":null,"refreshError":"HTTP 500"}
SAME_VIEW_DOUBLE={"version":4,"page":2,"items":45,"pendingPage":null,"refreshError":""} UNIQUE=45 REQS=1
~~~

- 同视图失败仍写同一提示位（`refreshError='HTTP 500'`），旧页保留。
- 同视图双击仍只发 1 次、只追加一页、无重复键（`UNIQUE=45`）。
- 末页入口仍由模板 `:22` 的 `v-if="pageCountKnown && page < pageCount"` 管，`:23` 仍是唯一按钮；`applyView :134` 仍是唯一 items 写入，无 `Set` 清洗（`grep "new Set" WaterfallPage.vue` → 0）。
- waterfall e2e 全量 **37 passed**（§5.2），其中 `paging.spec.js:7`（双击 1 次请求/45 张/末页入口消失）、`:46`（失败提示与恢复）两条既有例全绿。

### 2.5 缺口

- **没有**发现 `refreshView`／`init` 与分页之间新的跨视图写入路径：分页响应在 `seekTo` 内被挡；`init` 只在挂载期跑一次，早于任何分页；`refreshView` 提交的是新快照本身。
- 但存在两条**既有**、非本轮引入的边界（§6.2 两次刷新乱序、§6.3 旧请求在途时新视图点击被吞），按可达性判为非阻断观察。

## §3 新用例是否真覆盖真实 UI 交错

### 3.1 触发方式：真实控件、真实 HTTP

`paging.spec.js:137`（旧成功）与 `:178`（旧失败）都用 `getByTestId('waterfall-load-more')` 与 `getByTestId('filter-strict')` 两个真实按钮触发，`/refresh` 是真实 POST；没有调用组件方法、没有直接改 `vm` 状态、没有伪造成功载荷。

- 例 1（`:149-154`）：`page.route` 里先 `await route.fetch()` 让**服务端真实生成**第 2 页（v1 的合法响应），再挂起、等刷新提交后 `route.fulfill({ response })` 放行——延迟的是真实响应，符合派单要求。
- 例 2（`:189-193`）：`page.route` 直接 `route.fulfill({ status: 500, body: 'stale-seek' })`，**没有** `route.fetch()`——失败分支的 500 是网络层合成的，不是服务端产物。判为可接受但须明确边界：它证明的是 `catch` 内归属判据，不是服务端 409 路径；后者由本席探针 2（`CROSS_TAB_STATUS=409`）另行证明。这与既有例 `:53`（同文件，`route.fulfill({status:500})`）的既有做法一致，未引入新的测试手法。

### 3.2 断言是否真能区分修前/修后

- 例 1 的断言是四元组 `{version, viewId, page, items}` 全等（`:171`）＋ DOM 卡数 40（`:172`）。红态实测（`evidence/m2-fix-r5-red.txt`，`:171`）：

~~~text
    -   "items": 40,
    -   "page": 1,
    -   "version": 2,
    +   "items": 45,
    +   "page": 2,
    +   "version": 1,
~~~

  差异恰好落在修前「旧页被追加、页码被回写」的两处，不是靠文案或计数偶合。
- 例 2 的断言是 `waterfall-refresh-error` 计数 0（`:205`）＋ 卡数 40（`:206`）。红态实测 `Expected: 0 / Received: 1`（`red.txt` 第二段），正是修前 catch 无条件写提示的行为。
- 红态可信度：红跑在 03:44:01、`dist` 于 03:44:43 才重建（§1.3），且 `red.txt` 引用的行号 `:171`／`:205` 与当前文件逐字对应（`:171`＝`expect(after).toEqual(...)`、`:205`＝`toHaveCount(0)`）→ 红态用的是与现在同一份测试、上一版产品包，不是「先写测试再改行号」的错位证据。

### 3.3 覆盖力边界

两例都只让**第三条**判据（`this.wf.version !== owner.version`）为真（探针 1：`COND3=true`，`COND1/2=false`）。因此：

- 它们能证明「跨视图旧响应被丢弃」这一行为成立；
- 它们**不能**为前两条判据提供任何消费场景——不是测试写得不够，而是那两条在本契约下无法为真（§2.2）。这与 M2R7-01 同源：测试覆盖的正是唯一活的那条。

### 3.4 既有用例零改动——可复核

| 证据 | 原文 |
|---|---|
| `paging.spec.js` 原 4 例行号 | 本轮亲跑 `--list`：`7`／`46`／`69`／`97`，与 r3 拆分、r4、r5 记录逐字相同；新例只在 `137`／`178` |
| 追加式写入 | 新块起始字节 6791、前缀 6790 B＝r4 体积（§1.3） |
| 总数 | waterfall e2e 35 → **37**（+2，无删改）；本轮亲跑 37 passed |
| `waterfall.spec.js` | 14284 B、mtime 02:57（r3 拆分时点），本轮未写 |

## §4 I1／I2／I3

| 项 | 判定 | 本席证据与边界 |
|---|---|---|
| I1 改动完备性 | **成立** | `src,tests` 仅 2 件变化（§1.3），各为一次编辑/一次尾部追加；用会话日志的 `Edit` 计数与追加偏移两条独立路径核对，无第三件、无暗改。记录层三处（`m2-report.md` §12 追加、`m2-seq-table.md` 未改、方案 §14.2 表头）均按落点实核。 |
| I2 红→绿复现 | **成立** | 红：03:44:01 跑 r4 包（构建时刻 03:14，重建 03:44:43），两条新例按预期失败，失败文本与断言行号对得上；绿：03:44:46 跑新包 2 passed；本轮我亲跑全量 37 passed（§5.2），其中两条新例在列。未改产品代码重造红。 |
| I3 消费端反证 | **不成立** | 归属判据的三条里只有第三条有可达场景（探针 1／2）；前两条恒假、无用例覆盖（§2.2、§3.3）。「无第二份视图状态」这一半成立：`owner` 为请求内局部常量，无新 `data` 字段、无时间戳、无缓存。另：`owner.version` 与 `payload.version` 是同一事实的两处表示（第 5 项）。 |

## §5 gate 亲跑原文

全部本轮亲跑；E2E 一律 `--output=D:/tmp/…`，未改 `playwright.config.js`、未用 `test-results/`。

### 5.1 `node --test`

~~~text
$ node --test
ℹ tests 936
ℹ suites 0
ℹ pass 935
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 17521.1127
~~~

### 5.2 waterfall E2E

~~~text
$ export PATH="/c/Program Files/nodejs:$PATH"
$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall --reporter=line --output=D:/tmp/b05-r7-pw
[30/37] [chromium] › tests\e2e\waterfall\paging.spec.js:137:1 › 121/122 旧视图在途页不得回滚新筛选（G-CAND-122）
[35/37] [chromium] › tests\e2e\waterfall\paging.spec.js:178:1 › 121/122 旧视图在途页失败不写入新视图提示（G-CAND-122）
  37 passed (18.6s)
~~~

本轮该命令一次跑完并自行退出（exit 0），未出现前几轮的 WebServer 收尾挂起。

### 5.3 四支校验器

~~~text
$ node tools/verify-batch-plan.mjs
PASS V1–V7
$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05
统计：（待填） 114 / 未实现 30 / 已实现 8 / 待依赖 1
PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs
  TEST_ONLY  createOtherSourcesState.methods.toggleOtherItem  (src/web/dashboard/other-sources-state.js:74)  src=0 tests=3
  TEST_ONLY  createErrorReport.capture  (src/web/shell/error-report.js:48)  src=0 tests=4
  TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:48)  src=0 tests=5
PASS ZERO-READER keys=863
~~~

### 5.4 体积（钩子口径）

~~~text
388749  src\server\tag-cn.json
266981  src\server\pinyin-table.json
ALL_COUNT=2 CODE_COUNT=0
MAIN_JS=<20000>
11906 src/web/waterfall/WaterfallPage.vue
10408 tests/e2e/waterfall/paging.spec.js
~~~

两件超限均为登记数据文件（`.json`，非钩子统计后缀）；代码文件 `CODE_COUNT=0`。

### 5.5 指纹（收尾）

~~~text
FILE=398 BYTES=26348
SHA=1e5589cb18de82a3c4a6f6e58786c69eaf67bc111d695dfddf6c51828542eabf
~~~

与开审相同：审核期间候选未被改动。

## §6 本轮新引入／新暴露的问题

### 6.1 M2R7-01 · 阻断：`stale` 判据前两条析取项恒假（第 4／5 项）

**位置**：`src/web/waterfall/WaterfallPage.vue:171-174`（`const stale = …` 三条）；相关注释 `:169-170`；整改自证 `m2-fix-r5.md` §6.4、`m2-report.md` §12 末条。

**冲突项**：最高要求 4「不对上层已保证的不变量重复校验，不写不可达分支」；最高要求 5「同一事实不得在多处重复表示」。

**事实**：

1. 请求由 `pageQuery(this.wf, page)`（`:164`）构造，`viewId/version` 与 `:162` 的 `owner` 在同一 tick 读同一 `this.wf`——两者不可能不同。
2. 服务端 `snapshot.js:53-62` 对 `viewId/version` 不符一律 `{ok:false,'stale_view'}`，`routes.js:64` 转成 **409**；只有校验通过才 `head(current)`，而 `head` 的 `viewId/version` 就是刚校验过的 `current`——**成功载荷的 `viewId/version` 必然等于请求值**。
3. 实测（§2.2 探针 1）：判据生效的那一次 `COND1=false`、`COND2=false`、`COND3=true`；跨标签探针（探针 2）里服务端只回 409，根本不存在「版本不符的 200 载荷」。

即：`payload.viewId !== owner.viewId` 与 `payload.version !== owner.version` 两条永远为假，唯一有真实消费的是 `this.wf.version !== owner.version`；注释「响应不属于发起视图」描述的情形在现有契约下不会发生（第 4 项的误导性注释面）。同时 `owner.version` 与 `payload.version` 表示同一事实（请求时版本），构成第 5 项的多处重复表示。

**为什么阻断**：五项须同时成立。这是 r5 的 M2R5-01（`page <= this.page` 死分支）同型问题：行为上无害、真实点击不可达，但正是第 4 项禁止的形态。整改自证明确写了「未加不可达分支」（`m2-fix-r5.md` §6.4），与本席实测相反，故不能按「已自证成立」放过。

**边界（不夸大）**：这不是功能缺陷。M2S3-01 的**功能面**（旧成功/旧失败均被挡、锁不泄漏、同视图义务不回归）本轮实测成立（§2.3、§2.4）；本条只判结构面，不重开二审 r3 的功能结论，也不把它重复计作「旧响应覆盖新视图未修」。

**最小修法（不代写）**：失败分支需要「请求时的版本」这一事实，成功分支可由载荷直接得到同一值，因此只保留一个局部数值即可：

~~~js
const ownerVersion = this.wf.version;            // :162 起，不再带 viewId
// 成功：if (this.wf.version !== ownerVersion) return;
// 失败：if (this.wf.version !== ownerVersion) return;
~~~

删去 `payload.viewId`／`payload.version` 两条与相应注释半句；不新增状态、不加时间戳、不引缓存。若确要防御服务端契约被破坏，应落在服务端契约的测试（`snapshot`/`routes` 的 409 与 `head` 回显），不在客户端重复判。该修法属内容层（改 `src/`），改完必须回一审、一审 PASS 且候选一致才可二审。

### 6.2 M2R7-02 · 非阻断（观察）：两次刷新响应乱序会回滚已提交的新视图

**位置**：`WaterfallPage.vue:192-205`（`onStrictChange` 每次点击都 `await refreshView()`，无在途互斥）、`:209-225`（`refreshView` 的 `applyView` 无归属判）。

**实测**（`D:/tmp/r7-probe3.mjs`，真实按钮＋真实 `/refresh`，仅挂起第一次响应）：

~~~text
MID={"version":1,"strict":"strict","pendingPage":null}
AFTER_R2={"version":3,"strict":"lenient","items":40}
AFTER_R1_LATE={"version":2,"strict":"lenient","items":40}
REFRESH_CALLS=2
~~~

先点「严格」（R1，v2）并挂起，再点「宽松」（R2，v3）提交，然后放行 R1 → `wf.version` 由 3 退回 **2**，画面换成 strict 快照，而 store 的 `strict` 仍是 `lenient`——按钮高亮与画面不一致。

**判为非阻断的理由**：① 既有行为，r4 的 `refreshView` 同样无归属判，非本轮引入；② G-CAND-122 的强制子句限定「等待中的旧快照**跳页**」，本例是两次刷新，不属该句义务；③ 我只能用「挂起 R1」复现，未观察到自然乱序（同源请求在本机通常按序返回）。是否把归属判扩到 `refreshView`（同一处事实、同一形态）属主控裁量，本席不据此判 FAIL。

### 6.3 M2R7-03 · 非阻断（观察）：旧请求在途时，新视图的「加载更多」点击被静默吞掉

**实测**（`D:/tmp/r7-probe5.mjs`）：刷新已提交（新视图 40 张、按钮可见），旧分页请求仍被挂起时点「加载更多」：

~~~text
BTN_VISIBLE=1
CLICK_WHILE_STALE_DURING={"version":2,"page":1,"items":40,"pendingPage":2} REQ_COUNT=1
AFTER_RELEASE={"version":2,"page":1,"items":40} REQ_COUNT=1
CLICK_AFTER_RELEASE={"version":2,"page":2,"items":45} REQ_COUNT=2
~~~

`pendingPage !== null`（`:158`）使这次点击直接返回，不发起请求；旧响应放行后再点即正常。既有单飞锁的副作用（r4 同样如此），不产生错数据、不需二次修复动作，仅需用户再点一次。记录为观察，供 M3 页码面设计时参考。

### 6.4 M2R7-04 · 非阻断（记录层）：两处行号偏一行、方案体积与派单差 92 B

- `m2-fix-r5.md` §1.1 表：`:168-175` 实际为 `:169-175`（`:168` 是 `});`）；`:178-182` 实际为 `:179-183`（`catch` 在 `:179`）。两处均偏一行，指向的仍是同一块，不影响判定，但按 `文件:行` 口径应改准。
- 派单记方案 **147098 B**，实测 `construction-plan.md` **147006 B**（sha256 前缀 `78da6a8b…`，无 BOM）。差异不影响本轮任何判断；若派单数字来自另一次测量，请主控核对口径（是否含换行/BOM 或测量时点不同）。

## §7 自检

- **判定范围**：只判 M2S3-01 闭合＋本轮缺口＋新问题；未重判 25 行全量表、未填 G 行终态、未审方案语义（方案 r5 另有一审 PASS/0，本轮只核其落点是否已改）。
- **只读**：除本报告外零写入。`find src tests -newermt "2026-11-16 03:19"` 仍只有整改 r5 的两件（03:43／03:44），本轮无新增；`fill.json`／`rule-table.md`／`sources/frozen/`／既有审核报告未动；未执行 `git commit`／`checkout`／`stash`；未改 20 KB 阈值与 `playwright.config.js`。
- **红态**：引既有 `evidence/m2-fix-r5-red.txt`，未改产品代码造红；本轮全部行为探针（§2.2 探针 1／2、§2.3—2.4 探针 4、§6.2 探针 3、§6.3 探针 5）经 `D:/tmp/*.mjs` 在仓外运行，临时库与浏览器在 `finally` 关闭。
- **gate**：`node --test`、waterfall e2e、四校验器、体积、指纹（开审/收尾）均亲跑；e2e 用 `--output=D:/tmp/b05-r7-pw`，未改配置。
- **副作用**：e2e 的 `fixtures/proof.js` 按其既有逻辑写出 **37 张**截图到 `artifacts/B03/screenshots/`（03:52—03:53，覆盖同路径）；`dist/web` 未由本席重建（03:44:43 为整改方构建，晚于 03:44:22 的源码改动）。
- **落点**：`artifacts/B05/m2-first-review-r7.md`（新文件；r1—r6 未覆盖）。
- **判定含义**：本轮 `FAIL/1` 只针对 M2R7-01 的结构面；M2 仍未达成五项同时成立。后续整改仍需回一审；增量 PASS 之后按 AGENTS.md §5 补一次全量，全量 PASS 才算收口。
