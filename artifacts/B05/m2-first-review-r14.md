FIRST_REVIEW_INCREMENTAL: PASS/0

# B05 施工 M2 · 一审增量 r14

判整改 r12（`artifacts/B05/m2-fix-r12.md`，自报 `PASS 1/1`）对二审全量 r10 唯一阻断 **M2S10-01** 的闭合。基线＝本会话 `artifacts/B05/m2-first-review-r13.md`（`PASS/0`）。候选＝`FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d`（开审、中途、还原后、收尾四次取样一致）。

本轮只判 M2S10-01＋换皮＋契约面＋测试改动＋新引入＋回归，不重判 r11/r12/r13 已 PASS 项；增量 PASS 不构成 M2 收口。

## §1 增量资格与指纹

### 1.1 增量资格

- 上一轮（r13）判 `PASS/0`，基线无阻断遗留；本轮对象是 r10 全量 `FAIL/1` 与整改 r12 的两件改动。
- 阻断有 r10 §8 原文反证（`PAYLOAD_REPAIR_EXPRESSIONS`／`SETTER_SYNTHETIC_INVALID_REPAIRED`）与整改的改前/改后两段输出，均可独立重跑；本席另写两条探针，不复用整改脚本。
- 候选指纹与主控给定值逐字相同（见 1.2），不存在候选漂移。

### 1.2 指纹（开审 / 中途 / 收尾）

```text
开审（11:23）: FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
中途（11:26）: FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
收尾（11:28）: FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
```

`BYTES=26496` 为清单文本长度（每行 sha16＋8 位宽＋路径）；两件改动后字节数仍为 5 位，行宽不变，故与文件数 `400` 一起构成同一口径。

### 1.3 改动面（自报 2 件 vs 实际 2 件）

`find src tests -type f -newermt "2026-11-16 11:00"` 恰好两条，与整改自报逐件一致；无新建文件（400→400），无测试文件改动：

| 文件 | 字节 | mtime | Δ（整改自报） | sha256 |
|---|---:|---|---:|---|
| `src/web/waterfall/WaterfallPage.vue` | 13586 | 11:28:41 | +96 | `6766aae6402312c49e06fb0b3066f0ef32c19bab6f39c111c16ce95b4b447ad4` |
| `src/web/shell/store.js` | 12453 | 11:28:41 | +32 | `96ffcd7953663c484a2ec288dbfaf78fd8498249518881b736787f1d85630082` |

其余 398 个 `src,tests` 文件 mtime 均早于 11:00。构建产物 `dist/web/assets/index-Elbc0esc.js`（359811 B @11:26:06）晚于两件源码，且包内 `items??[]`／`pageCount??0` 命中数为 0（`grep -c` 退出 1）——本轮 e2e 读的是修后包。

**并发写入披露（本轮最需注意的一条）**：两件文件 mtime 在审期内变动两次，且**第二次不是单纯触碰时间戳**：

1. 11:24:55 两件 mtime 被外部改动（整改自报写入时刻为 11:12:59），`dist` 于 11:26:06 重建；此时 sha256 仍为 `6766aae6…`／`96ffcd79…`，与整改 §6 备份值逐字节相同，指纹 `3a4bc2b2…` 不变。
2. 11:27—11:28 期间，工作树被**临时还原成 M2S10-01 未修状态**：本席归档重跑探针 B 时实测到 `B_SETTER_RAW_PASSTHROUGH={"viewId":"null","version":0,"page":1}`、`B_APPLYVIEW_LINES` 中 `:144 const pageItems = payload.items ?? [];`／`:148 this.pageCount = payload.pageCount ?? 0;`、`B_NO_SECOND_FALLBACK=FAIL`（`nullishArray:true`／`numberOr:true`／`isInteger:true`），该次输出留档于 `evidence/m2-first-review-r14-probes-contaminated.txt`。
3. 11:28:41 两件文件被还原为修后状态，sha256 回到 `6766aae6…`／`96ffcd79…`；本席随后重跑两条探针（`R14A_FAILURES=0`／`R14B_FAILURES=0`）与 `node --test`（938/937/0/1），指纹仍为 `3a4bc2b2…`。

判定：**候选字节在本轮判定所依据的时点上与主控给定值一致**（开审 11:23、11:26、还原后 11:29、11:31 四次取样同值），上述还原—还原属仓外进程的红/绿演练（与整改 §6 所述「临时还原造红态」同型），不构成候选漂移；但它确实污染了本席一次归档重跑，已按原样留档并重跑取代，记录为观察项 M2R14-09。本轮一切漂移判定以 sha/指纹为准，不以 mtime 为准。

**写入披露**：按派单 §3 跑 e2e 时，`tests/e2e/fixtures/proof.js` 的截图钩子重写了 `artifacts/B03/screenshots/` 下 44 张 PNG（`find … -newermt "2026-11-16 11:00" | wc -l` = 44）。属 gate 命令的既有副作用，非人工改动；除此之外本轮只新增本报告与 `evidence/m2-first-review-r14-*`。

## §2 M2S10-01 闭合

### 2.1 r10 反证原文（`m2-second-review-r10.md` §8）

```text
位置：
- W/WaterfallPage.vue:143：const pageItems = payload.items ?? []。
- W/WaterfallPage.vue:147：this.pageCount = payload.pageCount ?? 0。
- src/web/shell/store.js:258–262：setWaterfallView将viewId再补null、version经Number(...) || 0、page再判整数/正数并补1。
本席反证命令：
PAYLOAD_REPAIR_EXPRESSIONS=["payload.items ?? []","payload.pageCount ?? 0"]
SETTER_LEGAL={"viewId":"wf-2-1700000000000","version":2,"page":1}
SETTER_SYNTHETIC_INVALID_REPAIRED={"viewId":null,"version":0,"page":1}
```

### 2.2 我的实跑（`D:/tmp/r14-a.mjs`，真 Chrome＋真服务＋真库，45 张已发布）

首屏 → 加载更多 → 跳页(replace) → 刷新，逐次读 `wf` 四字段＋`items`／`pageCount`：

```text
A_INITIAL={"wf":{"viewId":"wf-1-1700000000000","version":1,"page":1,"strict":""},"items":40,"pageCount":2,"pageCountKnown":true,"state":"ready","refreshError":"","errorMessage":""}
A_LOAD_MORE={"wf":{"viewId":"wf-1-1700000000000","version":1,"page":2,"strict":""},"items":45,"pageCount":2,"pageCountKnown":true,"state":"ready","refreshError":"","errorMessage":""}
A_LAST_PAGE_ENTRY={"loadMoreButtons":0,"cards":45}
A_JUMP={"wf":{"viewId":"wf-1-1700000000000","version":1,"page":1,"strict":""},"items":40,"pageCount":2,"pageCountKnown":true,"state":"ready","refreshError":"","errorMessage":""}
A_REFRESH={"wf":{"viewId":"wf-1-1700000000000","version":2,"page":1,"strict":""},"items":40,"pageCount":2,"pageCountKnown":true,"state":"ready","refreshError":"","errorMessage":""}
RESULT A_INITIAL_CONTRACT=PASS
RESULT A_LOAD_MORE_SAME_DOC=PASS
RESULT A_LAST_PAGE_NO_ENTRY=PASS
RESULT A_JUMP_REPLACE=PASS
RESULT A_REFRESH_VERSION_MONOTONIC=PASS
```

失败路径两条（409 与 500），读同一组字段：

```text
A_FAIL_409={"serverVersion":3,"before":{"wf":{"viewId":"wf-1-1700000000000","version":2,"page":1,"strict":""},"items":40,"pageCount":2,...},"after":{"wf":{"viewId":"wf-1-1700000000000","version":2,"page":1,"strict":""},"items":40,"pageCount":2,"state":"ready","refreshError":"HTTP 409","errorMessage":""}}
RESULT A_FAIL_409_NO_WRITE=PASS
A_FAIL_500={"before":{...,"items":40,"pageCount":2,"refreshError":"HTTP 409"},"after":{...,"items":40,"pageCount":2,"refreshError":"HTTP 500"}}
RESULT A_FAIL_500_NO_WRITE=PASS
```

- 成功三路径：`items` 40→45→40→40、`pageCount` 恒 2、`page` 1→2→1→1、`version` 1→1→1→2、`viewId` 同一字符串。删兜底后**没有任何一处落回 `[]`／`0`／第 1 页**——字段值全部等于服务端载荷值。
- 末页：`page===pageCount===2` 时加载更多入口 `count=0`、卡片 45 张（末页判定仍由 `pageCountKnown && page < pageCount` 驱动，未受删除影响）。
- 失败 409（服务端版本已被推到 3、客户端仍持 2）：`refreshError="HTTP 409"`，`items`／`pageCount`／`wf.version`／`wf.page` 与失败前逐值相同，`state` 仍 `ready`。
- 失败 500（刷新端点被拦成 500）：`refreshError="HTTP 500"`，`items`／`pageCount`／`wf.version` 不变，旧页可继续浏览。

### 2.3 三种真实状态与 store 初值（`r14-a.mjs` B/C/D ＋ `r14-b.mjs`）

```text
B_EMPTY={"wf":{"viewId":"wf-1-1700000000000","version":1,"page":1,"strict":""},"items":0,"pageCount":1,"pageCountKnown":true,"state":"ready","emptyState":1}
RESULT B_EMPTY_CONTRACT=PASS
C_BOOT_500={"wf":{"viewId":null,"version":0,"page":1,"strict":""},"items":0,"pageCount":0,"pageCountKnown":false,"state":"error","errorMessage":"HTTP 500","anchorPref":null}
RESULT C_BOOT_500_NO_HALF_STATE=PASS
D_IN_FLIGHT={"wf":{"viewId":null,"version":0,"page":1,"strict":""},"items":0,"pageCount":0,"pageCountKnown":false,"state":"loading",...}
RESULT D_STORE_INITIAL_BEFORE_COMMIT=PASS
D_AFTER_COMMIT={"wf":{"viewId":"wf-1-1700000000000","version":1,"page":1,...},"items":40,"pageCount":2,"pageCountKnown":true,"state":"ready"}
RESULT D_COMMIT_WRITES_ONCE=PASS
```

- **空列表**（0 张）：`items=0`／`pageCount=1`／`page=1`，空态提示 `waterfall-empty` 命中 1——「空集合需要补 0」的辩解被真实数据证伪（`paging.js:9` `Math.max(1, …)`）。
- **首次挂载**：首屏 GET 被延迟 900 ms 期间 `state='loading'`、`wf` 仍是启动初值 `{null,0,1,''}`，证明 `setWaterfallView` 未被提前调用；提交后 `wf={viewId:'wf-1-…',version:1,page:1}`、`items=40`。**启动初值与成功提交是两个职责，删修补后仍各自成立。**
- **首屏 500**：`state='error'`、`items=0`／`pageCount=0`／`wf` 仍为启动初值、`anchorPref=null`——失败不写半截视图，也不落锚点。

store 面（隔离 Node 进程，`r14-b.mjs`）：

```text
B_STORE_INITIAL={"viewId":null,"version":0,"page":1,"strict":""}
RESULT B_STORE_INITIAL_USABLE=PASS
B_SETTER_LEGAL={"viewId":"wf-9-1700000000000","version":7,"page":3,"strict":""}
RESULT B_SETTER_LEGAL_IDENTITY=PASS
B_SETTER_RAW_PASSTHROUGH={"viewId":"undefined","version":"bad","page":0}
RESULT B_SETTER_NO_REPAIR=PASS
B_SETTER_NO_ARGS={"viewId":"undefined","version":"undefined","page":"undefined"}
RESULT B_SETTER_NO_DEFAULTS=PASS
B_STRICT_KEEP={"fromNumber":"","fromString":"strict"}
RESULT B_STRICT_UNTOUCHED=PASS
B_SOURCE_SCAN={"patterns":{"nullishArray":false,"nullishZero":false,"numberOr":false,"isInteger":false,"throwInApply":false,"devAssert":false,"defaultParam":false,"setterWrites":["wf.viewId =","wf.version =","wf.page ="]},"applyViewLen":1791,"setterLen":212}
RESULT B_NO_SECOND_FALLBACK=PASS
B_SETTER_CALLERS=["src/web/waterfall/WaterfallPage.vue:150"]
RESULT B_SINGLE_WRITE_ENTRY=PASS
```

`setWaterfallView({viewId:undefined,version:'bad',page:0})` 落地为 `{"undefined","bad",0}`（r10 反例为 `{null,0,1}`）；`setWaterfallView({})` 落地为三个 `undefined`（旧实现会补 `null/0/1`）——修补确已删除，且**没有换成默认参数**（`defaultParam:false`）。`setWaterfallStrict` 的 `typeof` 判定保留（真实可非字符串事实，不在本轮射程）。

### 2.4 提交端代码面（删净）

```text
144:      const pageItems = payload.items;
148:      this.pageCount = payload.pageCount;
150:      setWaterfallView({ viewId: payload.viewId, version: payload.version, page: payload.page });
```

```text
261:  wf.viewId = viewId;
262:  wf.version = version;
263:  wf.page = page;
```

`grep -nE "\?\? \[\]|\?\? 0|Number\(.*\) \|\| 0|\?\? 1" src/web/waterfall/WaterfallPage.vue src/web/shell/store.js` → **0 命中（`EXIT=1`）**。两文件其余 `??` 逐条核过，均非本轮删除的那一类：

| 位置 | 表达式 | 为何不是「缺字段修补」 |
|---|---|---|
| `snapshot.js:46` | `(existing?.version ?? 0) + 1` | 生产者内部：无既有文档＝版本从 0 起，不是消费端修补载荷 |
| `view.js:51` | `strict ?? null`／`anchor?.page ?? 1` | 入参规范化＋「无锚点＝第 1 页」这一真实缺省事实 |
| `WaterfallPage.vue:124/191/239` | `String(err?.message ?? err)` | 错误消息兜底，与 `items/pageCount/viewId/version/page` 无关 |
| `WaterfallPage.vue:256` | `pageKey ?? null` | seq 646「缺省 null＝单页卡」的真实可缺省字段 |
| `store.js:123` | `artistId ?? null` | 画师面板，与瀑布流无关 |

### 2.5 测试改动

**本轮零测试文件改动**（`find tests -newermt "2026-11-16 11:00"` 空；§1.3 只有两件 `src`）。因此不存在「把输入改成合法契约值」「删除测不可达分支的用例」「给测试加回兜底」三种情形，也没有被删用例需要说明。

零消费者亦已核：`grep -rn "waterfallUi\|setWaterfallView" tests` → 0 命中（测试从不对 setter 直调，也不读 `uiState.waterfallUi`），删掉的三段修补无任何测试依赖其返回值。

### 2.6 判

**闭合。** 四处修补（`items ?? []`、`pageCount ?? 0`、`viewId ?? null`＋`Number(...)||0`＋页号夹取）全部删净，`grep` 0 命中；真实三路径与失败两路径的字段值与载荷逐值相等，无一处落回默认成功值；空列表／首次挂载／末页三种状态正常；`setWaterfallView` 仍是唯一写入口（唯一调用点 `WaterfallPage.vue:150`），仍是纯写入。

## §3 换皮与新引入

### 3.1 服务端契约面：成功载荷五个字段确实由一处保证

| 字段 | 唯一产地 | 代码 | 保证方式 |
|---|---|---|---|
| `items` | `snapshot.js:30` | `items: slicePage(snapshot.items, page)` | `slicePage` 恒返回数组（`paging.js:18-21` `Array.prototype.slice`）；合法空结果即 `[]` |
| `pageCount` | `snapshot.js:50` | `pageCount: pageCountOf(sortedCards.length)` | `paging.js:8-10` `Math.max(1, Math.ceil(total/40))` ⇒ 恒为 ≥1 整数 |
| `viewId` | `snapshot.js:42` | `` `wf-${nextId}-${clock()}` `` ／ 既有文档 `existing.viewId` | 恒为字符串；GET 与 `/refresh` 都经 `freeze` 出料 |
| `version` | `snapshot.js:46` | `(existing?.version ?? 0) + 1` | 同文档单调递增整数；刷新只加不减（`seek` 严格等值比对 `:67`） |
| `page` | `snapshot.js:59`／`:75` | `head(snapshot, initialPage)`／`head(snapshot, target.page)` | `initialPage` ＝ `anchor?.page ?? 1`（`view.js:51`，`anchorByCurrent` 恒 ≥1）；`seek` 侧 `resolveTargetPage` 拒绝 `<1` 与非整数 |

三条成功入口（`routes.js:46-53` GET、`:54-68` /page、`:69-85` /refresh）都只把 `freeze`／`seek` 的结果原样返回，端点层不重组字段；`/page` 在 `result.ok=false` 时 `fail(409)`（`:65`），`/refresh` 在 `!result` 时 `fail(409)`（`:82`），**不存在「返回半个成功 head」的分支**。

失败路径不写状态：`applyView` 只在 `fetch(...).then(r => { if (!r.ok) throw })` 之后被调用（`WaterfallPage.vue:105-111` 首屏、`:178-185` 分页、`:222-234` 刷新），`response.ok` 为假时直接进 `catch`，不触碰 `items`／`pageCount`／`setWaterfallView`——§2.2 的 409／500 两行即其行为证据。

### 3.2 是否换皮（有没有第二种兜底）

```text
B_SOURCE_SCAN={"nullishArray":false,"nullishZero":false,"numberOr":false,"isInteger":false,"throwInApply":false,"devAssert":false,"defaultParam":false,"setterWrites":["wf.viewId =","wf.version =","wf.page ="]}
```

逐项否定：

- **不是「校验后抛错」**：`applyView` 内 `throw` 命中 `false`（`throwInApply:false`）；失败判定仍只在三个取数函数的 `response.ok` 一处。
- **不是 dev 断言**：`console.assert`／`invariant`／`__DEV__` 命中 `false`。
- **不是默认参数**：`setWaterfallView({ viewId, version, page })` 无默认值（`defaultParam:false`），且 `setWaterfallView({})` 实测落地三个 `undefined` 而非 `null/0/1`。
- **不是「先补再判」**：`setter` 体只剩三行直写（`setterWrites` 恰为三条），无 `if`／无 `Number()`／无 `Number.isInteger`。
- **仍是唯一写入口、仍是纯写入**：全仓 `setWaterfallView(` 调用点只有 `WaterfallPage.vue:150`；函数无返回值、无副作用以外的职责（不触发重取、不写锚点）。

### 3.3 新引入面

**(a) 两处注释改动只陈述既有事实。** `WaterfallPage.vue:143`「成功载荷由服务端 head 统一出料，items/pageCount 恒在——不做缺省修补」与 `store.js:257-258`「字段由服务端快照 head 保证，此处按值直传，不做类型/范围修补」：两句都能由 §3.1 的产地表直接读出，不是新规则，也没有「以后可能」「兼容旧版」类预留说明。注释与代码同址，未另建文档表示同一事实（第 5 项）。

**(b) 保留项仍各有真实触发。** `pageCountKnown === true`（`WaterfallPage.vue:149`）保留正确：G-CAND-121 的「末页未确证」是真可缺省态，`snapshot.js:51` 当前恒 `true` 但语义上是三态字段，不属「不存在的输入」。`setWaterfallStrict` 的 `typeof` 同理（用户可传任意值，实测数字→`''`、字符串→原值）。

**(c) 删除未波及调用链。** `applyView` 的返回值（`true/false`）、`_isDestroyed` 判活、`ownerVersion` 归属、`append` 语义、`writeAnchor()` 全部原样（`B_APPLYVIEW_LINES` 逐行核对，`:141`／`:147`／`:151`／`:152` 未变）。

**(d) 体积未逼近钩子。** 两件改动后 13586 B／12453 B，`CODE_COUNT=381 OVER=0`；全仓最大仍是 `src/server/main.js` 19923 B（余 77 B，M2R13-02 沿用，见 §6）。

## §4 I1—I4

| 项 | 结论 | 证据 |
|---|---|---|
| **I1 改动完备性** | **成立** | 自报 2 件与实际 2 件逐件一致（§1.3）；无新建文件（400→400）；其余 398 件 mtime 早于 11:00；两件 sha256 与整改 §6 备份值逐字节相同；`dist` 晚于源码且包内兜底串命中 0。mtime 被外部构建触碰一事已单列 M2R14-01，判定改用 sha/指纹。 |
| **I2 反证亲跑** | **成立** | 正常三路径（首屏／加载更多／跳页 replace）＋刷新共四次读 `wf` 五字段；失败两路径（409／500）各一次；另跑空列表、首屏 500、首屏在途三态与 store 隔离进程检查。全部自跑（`r14-a.mjs` 11 项、`r14-b.mjs` 8 项，均 exit 0），未引用整改日志。 |
| **I3 零消费者/真实消费** | **成立** | 删掉的三段修补：`grep -rn "waterfallUi\|setWaterfallView" tests` = 0 命中（无测试依赖）；组件侧 `applyView` 是唯一提交点且已改为直传。保留的真实消费：`pageCountKnown`（末页入口 `v-if`）、`setWaterfallStrict`（`ViewFilterControl` 回写）、`wf.version`（`ownerVersion` 归属判定）、`wf.page`（`loadMore` 目标页）。`setWaterfallView` 唯一调用点仍在 `WaterfallPage.vue:150`。 |
| **I4 增量资格** | **成立** | 只判 M2S10-01＋换皮＋契约面＋测试改动＋新引入＋回归；r13 已 PASS 的四条实现链（GET 无 `viewId`／`prefs`+`repository` 无回空／无 `currentHead`+`currentSnapshot`／旋转覆盖层）本轮零改动，对应 e2e（`rotate-download.spec.js:106`、`paging.spec.js:178/215/274/332`、`waterfall.spec.js:287`）与 `node --test` 全绿且断言未放宽。 |

## §5 gate 原文

仓库根 `D:/program files/tools/codeg-YDP`；完整输出见 `artifacts/B05/evidence/m2-first-review-r14-{node,e2e,validators,size,fp}.txt`。

### 5.1 `node --test`

```text
$ node --test
EXIT=0
ℹ tests 938
ℹ pass 937
ℹ fail 0
ℹ skipped 1
ℹ duration_ms 17037.9676
```

与整改 `m2-fix-r12/gate.txt` 的 938/937/0/1 一致；首跑即绿，无 r13 记录的 B03 快照瞬时失败。

**还原后复跑**（11:30，见 §1.3 并发写入披露）：

```text
$ node --test
EXIT=0
ℹ tests 938
ℹ pass 937
ℹ fail 0
ℹ skipped 1
ℹ duration_ms 16994.0612
```

两次同值，且两次都在修后状态下取得（首跑 11:22 时 sha=`6766aae6…`／`96ffcd79…`，复跑 11:30 同值）。

### 5.2 waterfall e2e（44 例 / 7 文件）

```text
$ npx playwright test tests/e2e/waterfall --reporter=line --output=D:/tmp/b05-r14pw
[40/44] … paging.spec.js:178:1 › 121/122 旧视图在途页失败不写入新视图提示（G-CAND-122）
[41/44] … waterfall.spec.js:287:1 › 122 刷新失败保留旧已提交页面可用并给出错误提示
[42/44] … paging.spec.js:215:1 › 118/119 乱序刷新不得回滚视图，加载更多仍可用
[43/44] … paging.spec.js:274:1 › 118/119 已销毁首屏实例的迟到响应不回写共享视图，加载更多仍可用
[44/44] … paging.spec.js:332:1 › 118/119 两页签各自冻结分页：第二页签首次加载不使第一页签分页过期
  44 passed (24.5s)
EXIT=0
```

```text
$ npx playwright test tests/e2e/waterfall --list
Total: 44 tests in 7 files
```

**首跑即绿，无整改 §4.1 记录的 `paging.spec.js:332` flake。** 跑前 `netstat -ano | grep 15199` 为空（无残留 `src/server/main.js` 占端口），未改 `playwright.config.js`。派单提到的「端口 15199 被残留 main.js 占用导致假红」本轮未复现，故只能登记「本席一次跑通、44 passed」的事实，不对整改那次 flake 的成因另作结论。

### 5.3 四条校验器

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
ALL_COUNT=400  CODE_COUNT=381  OVER=0
TOP5=[[19923,"src\server\main.js"],[19819,"src\server\crawl\repository.js"],[19732,"tests\integration\waterfall\view.test.js"],[19506,"tests\integration\crawl\counters-settlement.test.js"],[19133,"src\server\library\renamer.js"]]
```

`OVER=0`，钩子口径无一件 >20000 B；两件改动文件分别 13586 B／12453 B。

### 5.5 指纹（开审 / 收尾一致）

```text
开审（11:23）: FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
中途（11:26）: FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
还原后（11:29）: FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
收尾（11:31）: FILE=400 BYTES=26496 SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
```

与主控给定候选逐字相同；本轮未做任何临时还原/重写（无红态自造需求：整改已给出改前/改后两段，且本席用独立探针复现了同一组事实），源码字节全程未变。

## §6 观察项（M2R14-xx）

| 编号 | 内容 | 处置建议 |
|---|---|---|
| **M2R14-01** | 两件改动文件 mtime 于本轮 11:24:55 被触碰、`dist` 于 11:26:06 重建，而 sha256（`page 6766aae6…`、`store 96ffcd79…`）与四次指纹取样不变。仓内 `npm run dev` 为 `vite build --watch`＋`node --watch`，迹象与外部监听/构建进程一致；本席未启动任何构建。 | 后续审核的漂移判据一律用 sha/指纹，mtime 不作证据。若需干净工作树，由主控统一处理；本席不执行写操作。 |
| **M2R14-02** | 跑 e2e 时 `proof.js` 截图钩子重写了 `artifacts/B03/screenshots/` 下 44 张 PNG（工作树出现 44 个 modified 二进制文件）。 | 属 gate 副作用，非人工改动；同 M2R13-04，收口时由主控统一还原。 |
| **M2R14-03** | `src/server/waterfall/snapshot.js:6` 仍写「方案 §5.1 把 viewId 列为 GET 与 /page 入参」，而 GET 自 r13（M2S8-01）起已不接受 `viewId`。纯注释，不影响行为。 | r13 已登记 M2R13-01，本轮不在判据范围（只判 M2S10-01＋新引入）。建议 B05 收口前一次性改这一句，不为一句注释单开整改轮。 |
| **M2R14-04** | 全仓最大代码文件仍是 `src/server/main.js` **19923 B（余 77 B）**，其次 `crawl/repository.js` 19819 B。两者本轮未改动。 | M2R13-02 沿用；M3 起任何对 `main.js` 的新增都会撞 20 KB 钩子，方案阶段按 §14.2 预拆。 |
| **M2R14-05** | M2 壳尚无跳页输入（`seekTo(page, {append:false})` 目前只有 `loadMore` 以 `append:true` 调用）。本轮「跳页」反证由探针直调该同一方法完成，覆盖的是 replace 提交分支，不是真实 UI 点击。 | M3 接壳与页码导航时应补一条真实点击的跳页 e2e；本项不构成现缺陷（M2 交付范围内跳页 UI 不在本批）。 |
| **M2R14-06** | 409（stale_view）与 500 共用 `refreshError` 提示位，文案为 `HTTP <status>`；两者都不写 `items`／`pageCount`／`wf`。 | 符合 G121/G122「失败保留旧页并给原因、不建第二套错误状态机」；记录备查，不需处置。 |
| **M2R14-07** | 整改 §4.1 自报 `paging.spec.js:332` 首跑失败一次且 trace 被覆盖未留；本轮首跑即 44 passed，无法复核该次成因。 | 只登记事实，不对该 flake 下结论；若再现，按栈定位端口/时序竞争。 |
| **M2R14-09** | **审期内工作树被仓外进程临时还原成未修状态**（11:27—11:28）：本席归档重跑探针 B 时实测 `B_SETTER_RAW_PASSTHROUGH={"viewId":"null","version":0,"page":1}`、`APPLYVIEW` 第 144／148 行回到 `?? []`／`?? 0`、`B_NO_SECOND_FALLBACK=FAIL`；11:28:41 恢复为修后状态（sha 与整改 §6 备份值逐字节相同），重跑两条探针与 `node --test` 全绿，指纹不变。该次输出按原样留档 `evidence/m2-first-review-r14-probes-contaminated.txt`。同一时段出现 `evidence/m2-first-review-r14/`（`e01`—`e06`、`red.py`，11:28 写入），其 `red.py` 正是把上述五处表达式改回旧形态的脚本——**该目录不是本席产物**，本席未写入、未引用。 | 属红/绿演练类操作，与整改 §6 自述同型，**不构成候选漂移**（判定所用四个时点指纹一致）；但同仓并发写会让任何一轮的证据中途失真。建议主控在派发下一轮前确认无并行会话在写 `src/`，并要求下一轮开审即取指纹。 |
| **M2R14-08** | 派单原命令 `node node_modules\@playwright\test\cli.js test …` 在本 shell 仍会因 PATH 形态找不到 `node`（r13 已登记 M2R13-03），本轮改用 `npx playwright test` 并附 `--output=D:/tmp/b05-r14pw`。 | 后续 gate 统一 `npx playwright test`；不要把「无汇总行」误读成失败。 |

## §7 结论

**判定：`PASS/0`。**

1. **M2S10-01 闭合。** `WaterfallPage.vue:144` 直接取 `payload.items`、`:148` 直接取 `payload.pageCount`；`store.js:261-263` 三段直写、无 `null`／`Number(...)||0`／页号夹取。`grep -nE "\?\? \[\]|\?\? 0|Number\(.*\) \|\| 0|\?\? 1"` 两文件 **0 命中**。
2. **不是换皮。** 无「校验后抛错」（`applyView` 内 `throw` 命中 false）、无 dev 断言、无默认参数（`setWaterfallView({})` 实测三个 `undefined`）、无「先补再判」；`setWaterfallView` 仍是唯一写入口（唯一调用点 `WaterfallPage.vue:150`）且仍是纯写入（三行赋值）。
3. **契约面成立。** 五个字段各由 `snapshot.head()` 一处出料（`items`←`slicePage`、`pageCount`←`pageCountOf`≥1、`viewId`←`wf-<n>-<clock>`、`version`←同文档 +1、`page`←`initialPage`／`resolveTargetPage`）；三条成功入口原样返回、无半截 head；失败一律由 `response.ok` 拦截，不进 `applyView`。实测：成功三路径＋刷新共四次读 `wf` 五字段与载荷逐值相等；409／500 两路径 `items`／`pageCount`／`wf` 逐值不变。
4. **测试零改动。** 未改任何测试文件，故不存在改输入、删用例或给测试加回兜底；删掉的三段修补在 `tests` 下零消费者（`grep` 0 命中）。
5. **三种状态正常。** 空列表 `items=0/pageCount=1/page=1` 且空态提示可见；首次挂载在途时 `wf` 保持启动初值（`setWaterfallView` 未被提前调用），提交后一次写对；末页 `page===pageCount` 时入口消失、45 张卡片齐全；首屏 500 时 `wf` 仍为初值、`anchorPref=null`。
6. **gate 全绿。** `node --test` 938/937/0/1（首跑与还原后复跑两次同值）；waterfall e2e **44 passed (24.5s)**／7 文件（首跑即绿，无 flake）；四校验器 `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=861`；`CODE_COUNT=381 OVER=0`；开/收尾指纹同为 `FILE=400 BYTES=26496 SHA=3a4bc2b2…c02d`。

**效力边界。** 本报告是**增量**一审 PASS。按 AGENTS.md §5「增量 PASS 后补一次全量，全量 PASS 才算收口」，**不构成 M2 收口**，也不构成功能已实现；M2 交付项登记与 G 行终态仍待全量审核与第二段统一执行。M2R14-01～09 为观察项，不阻断二审入口；其中 M2R14-01（mtime/构建触碰）、M2R14-02（截图重写）与 **M2R14-09（审期内工作树被并发临时还原）** 是取证口径提示——判定所依据的四个时点指纹一致、源码字节与整改备份值逐字节相同，故不构成候选漂移，但下一轮开审须先取指纹并确认无并行会话在写 `src/`。

**本轮证据（均为本席产物）。** `artifacts/B05/evidence/m2-first-review-r14-probes.txt`（两条探针原始输出，11:29 重跑）、`m2-first-review-r14-probes-contaminated.txt`（被并发还原污染那一次的节选）、`probes/r14-{a,b}.mjs`（自写、可重跑，exit 0）、`m2-first-review-r14-{node,node-after-restore,e2e,validators,size,fp}.txt`（gate 原文）。**`evidence/m2-first-review-r14/`（目录，含 `e01`—`e06`、`red.py`）非本席产物**，请勿归入本报告。
