M3_PLAN_FIRST_REVIEW: FAIL/4

# B05 M3 施工方案 · 一审 r4（复审 v4）

审核对象：`artifacts/B05/m3-plan.md`（v4，334 行）
上一轮：`artifacts/B05/m3-plan-first-review-r3.md`（N-01/N-02 未完全闭合 + N-03…N-15）
义务判据：`D:\tmp\b05-m3-obligations.md`（41 条逐句原文，唯一来源）
日期：2026-11-16　判据回原件与现存代码，不以方案自洽代替。

---

## §1 四件事逐项判定

### 1. r3 N-01 三个子项

| 子项 | v4 落点 | 判定 | 依据 |
|---|---|---|---|
| ① `createLifecycleRoutes({ getServer, getExecutors })` 惰性闭包 | §4.1 注 B L100—104 | **部分闭合** | 闭包本身成立：`getServer: () => server` 在装配时只创建不求值，`POST /api/exit` 执行时 `server` 已初始化（`main.js:332`），不改变启动顺序。**但闭包没有进入 `createRoutes(services)`**：注 A L91—96 的 18 个字段无 `getServer`/`getExecutors`（也无 `crawlScheduler`/`crawlStartup`），`http/routes.js` 拿不到这三个值，无法在其内部写 `createLifecycleRoutes({ getServer: () => server, … })`；若改在 `main.js` 里建闭包，又与「`http/routes.js` 再加 `...createLifecycleRoutes`」冲突。注入点仍未唯一。 |
| ② `createRoutes(services)` 字段与 `main.js:279—320` 一一对应 | §4.1 注 A L88—98 | **未闭合** | 注 A 的 18 字段与现有路由的局部变量基本对齐（`repo/library/health/stream/societies/logJournal/logQuery/logDiagnostics/crawlQueue/portObserver/crawlRepo/crawlVersions/db/clock/review/ai/platformRepo/platformLogin`），但：**(a)** 新增退出路由所需的 `getServer`/`getExecutors` 不在表内——缺字段，施工方要猜；**(b)** `getExecutors` 返回的 `crawlScheduler`/`crawlStartup` 也不在表内，`http/routes.js` 无法构造该闭包；**(c)** 注 A 自称「不加新依赖」，与注 B 的 `getServer`/`getExecutors` 新依赖直接矛盾；**(d)** `isManaged`（`main.js:42` 导入）与 `createConnectionState`（`main.js:23` 导入）虽非局部变量、可在 `http/routes.js` 重导入，但注 A 未说明导入迁移，仍属要猜。 |
| ③ `main.js` 净减是否成立 | §3 L51；§4.2 L114 | **成立（数字不一致）** | `sed -n '279,320p' src/server/main.js \| wc -c` = **2371 B**，`main.js` 现 19923 B。以 `createRoutes({…})`（含 import，约 400—550 B）替换，可降至约 17.9—18.1 KB，20 KB 余量恢复。**但** §3 L51 写「可降约 1.9 KB」、§4.2 L114 写「净减约 1.5 KB」，两处不一致；方向成立，数值需统一。 |

### 2. r3 N-02 两个子项

| 子项 | v4 落点 | 判定 | 依据 |
|---|---|---|---|
| ① `seekRequest` 与 `pendingPage` 分立、守卫与 `loadMore` 不互触 | §2 L41；§4.2 L119；§5.2 L158—180 | **部分闭合** | 数据分立成立：`seekRequest`（用户意图，store）与 `pendingPage`（加载守卫，`WaterfallPage` 局部）是两个不同事实；watch 只挂在 `seekRequest.seq`，`loadMore` 只写 `pendingPage`，两者**不会互相触发 watch**。**但「两条路径不互触」不成立**：二者共用 `WaterfallPage.vue:172` 的 `if (this.pendingPage !== null) return;`。若 `loadMore` 在途（`pendingPage !== null`），用户提交页码 → watch 调 `seekTo(target)` → 守卫首行返回 → 跳页丢失；`seekRequest` 不清（方案只说「成功/失败清」），watch 不会重发（`seq` 未变）。方案未写「在途时 `seekRequest` 排队/拒绝/重试」的语义。 |
| ② `applyView` 唯一映射 `pageCountKnown===false → pageCount:null`、无第二处读旧字段 | §4.2 L119；§5.2 L166 | **未闭合** | `applyView` 的映射点本身写对了（`WaterfallPage.vue:148—149` 改为 `pageCount = payload.pageCountKnown === false ? null : payload.pageCount`，删 `pageCountKnown`）。**但模板仍两处读旧字段**：`WaterfallPage.vue:22` `v-if="pageCountKnown && page < pageCount"`、`:27` `v-else-if="pageCountKnown && items.length === 0"`。方案只写「删除局部 `pageCount`/`pageCountKnown`」，未写这两处条件改为 `pageCount !== null`；删数据属性后模板读 `undefined`，「加载更多」与空态都不再出现。 |

### 3. 新缺陷（ExitConfirmDialog / preview 延后 / 停面不新增）

| 项 | v4 落点 | 判定 | 依据 |
|---|---|---|---|
| `ExitConfirmDialog` 改名 | §4.1 L85；§3 L59；§4.2 L115 | **通过** | 只此一处调用方，命名收窄正确；新建文件仍 13 个，消费方 `TopBar`，宿主 `App.vue`；无越界。 |
| `preview` 分支延后 | §5.5 L236—239 | **通过（有缺口）** | `DEFAULT_BINDINGS` 保留 `preview` 数据，`resolveKey` 作用域收为 `'list'|'pageInput'|'waterfall'|'other'`，不再开无调用方分支（符合最高要求 4）。缺口：seq 85 的「预览前/后一张、关闭预览默认键位」在 M3 只登记数据、不可验；§7.1 `depends` 表未登记「预览键 → M4」，施工方与验收方会误以为已交付。 |
| 停面「不新增」 | §5.4 L219—222 | **通过（有缺口）** | 不新增 `scheduler.stop`/`queue.stop`/`startup.stop` 的理由成立（三者现均无 stop 导出，为退出新建只调一次的公开面违反最高要求 4）；任务状态由既有 DB 写入/结算承担。缺口：`server.close()` 只等在途 HTTP 请求，不等后台抓取/下载任务；「尽最大允许程度完成状态落盘」缺少「等待在途抓取任务落盘」的落点。 |

### 4. 41 条覆盖与 §6 断言一致性

| 项 | 判定 | 依据 |
|---|---|---|
| §6 109 断言 vs §5.4 清理清单 | **不一致（阻断）** | §5.4 L219—222 新增「停 HTTP 服务 + 等待在途请求」「任务状态由既有结算与 `ui-prefs` 落盘」「不新增 stop 面」；§6 L260 仍只写「确认退出/不自动拉起/取消不动/不按进程名杀/防重入/页面切换不触发 S12」，**未加「等待在途请求」与「状态落盘」断言**。契约改了、断言没跟着改。 |
| §6 85 断言 vs §5.5 preview 延后 | **部分一致** | §6 L256 只写「默认键位可改、冲突被拒」，未提预览键；§5.5 已把预览键降为 `DEFAULT_BINDINGS` 数据、`resolveKey` 不开 `'preview'`。断言未覆盖预览键的「已登记但未激活」，且 §7.1 无 `depends`。 |
| §6 111/114/116/117/118 vs §5.2 `seekRequest` | **一致** | 断言均为行为级（提交跳转、末页未知不改数字、↑↓翻页、非法文本、Esc/失焦），未引用 `pendingPage`/`seekRequest` 字段名，字段改名不影响断言。 |
| §6 108/110 vs §4.1 注 A/B | **一致** | 断言只验七项顺序与结构，不引用 `createRoutes` 签名；注 A/B 改动不影响这两行。 |
| §6 456/458 vs §7.1 `depends` | **一致** | 下载面 `@B06` 的降级口径仍在。 |

**41 条行数**：v4 §6 仍为 41 行（85、106—118、128、130、456—464、521、991—1003、1012、1014），无漏条。

---

## §2 阻断（4）

### E1｜`createRoutes(services)` 字段集不闭合；`getExecutors` 是无消费方公开面

**方案原文位置**：§4.1 注 A L88—98（18 字段表）、注 B L100—104（`createLifecycleRoutes({ getServer: () => server, getExecutors: () => ({ crawlQueue, crawlScheduler, crawlStartup }) })`）、§4.2 L113（`const routes = createRoutes({ …deps });`）。

**原件义务与现存代码事实**：

- `src/server/main.js:279—320` 装配段实际取用的局部变量为 `repo, library, health, stream, societies, logJournal, logQuery, logDiagnostics, crawlQueue, portObserver, crawlRepo, crawlVersions, db, clock, review, ai, platformRepo, platformLogin`——18 个，注 A 对齐。此外该段还用到：`isManaged`（L42 导入，L298 以内联闭包 `(artistId) => isManaged(repo.getFetchScope(artistId))` 使用）、`createConnectionState()`（L23 导入，L311 直接调用）、`crawlScheduler`（L241 定义）、`crawlStartup`（L270 定义）。
- 注 B 的两个新形参 `getServer`／`getExecutors` 不在注 A 的 18 字段内，`http/routes.js` 只拿到 `services`，**无法构造注 B 的调用**；`getExecutors` 返回的 `crawlScheduler`／`crawlStartup` 同样不在表内。注 A 自称「不加新依赖、只是把该段字面量搬进函数形参」，与注 B 直接矛盾。
- `getExecutors` 在全文只出现一次（L102），**无任何消费方说明**。§5.4 L219—222 明令「不新增 `scheduler.stop`/`queue.stop`/`startup.stop`」；实测 `src/server/crawl/{scheduler,queue,startup}.js` 均无 `stop`/`close`/`dispose` 导出（`grep -n "stop\|close\|dispose" src/server/crawl/*.js` 无命中）。三个执行器传进退出路由后没有任何方法可调。

**判据**：最高要求 1（缺字段＝施工方必须猜接线，交付后无法逐行对上 `文件:行` 证据）＋最高要求 4（`getExecutors` 是「无调用方的公开面」）。

**修法要求**：① 若 §5.4 不新增停面，则删掉 `getExecutors` 形参，注 B 只留 `getServer`；② 若确有消费（如「报告在途任务数」），须在 §5.4 写出消费点与失败语义，并把 `crawlScheduler`/`crawlStartup` 补进注 A；③ 删除注 A 的「不加新依赖」表述，改为如实列出新增形参；④ 写明 `isManaged`/`createConnectionState` 由 `http/routes.js` 自行导入（二者不依赖装配段局部变量），避免施工方误以为需从 `services` 传入。

### E2｜`seekRequest` 与 `pendingPage` 共用 `WaterfallPage.vue:172` 守卫，在途加载期间用户跳页被静默丢弃

**方案原文位置**：§5.2 L179—180——「`WaterfallPage` watch `seekRequest.seq` → 调**既有** `seekTo(target)`（其内部的 `pendingPage` 守卫与 `loadMore` 共用，保持不变，**不另写第二套守卫**）」；同段「`loadMore` 只写 `pendingPage`，不写 `seekRequest`，两条路径不互触」。

**原件义务与现存代码事实**：`src/web/waterfall/WaterfallPage.vue:172` `if (this.pendingPage !== null) return;` 位于 `seekTo` 首行、早于版本校验与请求；`:196—198` `loadMore()` 直接调 `seekTo(this.page + 1, { append: true })`。原件 seq 111 义务：「页码可输入并提交跳转」。

**后果**：`loadMore` 在途（`pendingPage !== null`）时用户提交页码 → watch 触发 → `seekTo` 首行返回 → 跳页丢失；`seekRequest` 未被清（方案只写「成功后／失败后清」），`seq` 未变，watch 不再触发，用户无任何反馈。§5.2 的 `canCommit(kind, seekRequest)` 若以 `seekRequest` 非空判「已在途」，此后会长期返回 `false`，输入面卡死。「两条路径不互触」只在数据层成立，在守卫层不成立。

**判据**：最高要求 1（义务在「上滑加载更多进行中」这一常见路径下不成立，无可运行证据）＋最高要求 5（同一守卫承担两种语义，方案却声称不互触）。

**修法要求**：在 §5.2 给出在途时的唯一语义并落进 §6：**排队**（`pendingPage` 归零后若 `seekRequest` 非空则重放，`seq` 不清）或**拒绝**（立即清 `seekRequest`，经 `PageInput` 回可理解原因）。二者择一，不得留空；同时在 §6 的 111／114 行加一条「加载更多在途时提交跳页」的断言。

### E3｜删 `pageCountKnown` 后模板两处仍读旧字段

**方案原文位置**：§4.2 L119——「`pageCount` 改由 `store.waterfallUi` 读写（删除局部 `pageCount`/`pageCountKnown`，`applyView` 内把 `pageCountKnown===false` 映射为 `pageCount:null`）」；§5.2 L166——「`pageCountKnown=false` 的载荷在 `applyView` 内映射为 `pageCount:null`（唯一映射点）」。

**现存代码事实**：`src/web/waterfall/WaterfallPage.vue:22` `v-if="pageCountKnown && page < pageCount"`（「加载更多」入口）；`:27` `v-else-if="pageCountKnown && items.length === 0"`（空态）。`:148—149` 现为 `this.pageCount = payload.pageCount; this.pageCountKnown = payload.pageCountKnown === true;`。`src/web/shell/store.js:259—264` 的 `setWaterfallView` 现只写 `viewId/version/page`。

**后果**：删数据属性后模板读 `undefined`，两处恒假——「加载更多」与空态同时消失（seq 112/113/114 的可操作面消失）。方案未写这两处条件改为 `pageCount !== null`；也未给 `waterfallUi.pageCount` 的唯一写入方签名，与 §2「当前页／页数／跳页意图……写入方唯一」不闭合——若 `applyView` 直接 `store.waterfallUi.pageCount = …`，则 `page` 与 `pageCount` 由两个不同函数写，仍属两处表示。

**判据**：最高要求 1（删字段后功能面消失，断言跑不通）＋最高要求 5（同一事实的读取点未清干净、写入方未唯一）。

**修法要求**：① §4.2 明写模板 `:22`/`:27` 条件改为 `pageCount !== null`；② 写明 `pageCount` 唯一写入方——扩 `setWaterfallView({ viewId, version, page, pageCount })` 或新增单一 setter，并说明 `applyView` 不再直接赋值；③ §6 的 113／114 行加「末页未知时无加载更多入口、空结果不显示为末页」的断言。

### E4｜seq 109 断言未跟 §5.4 清理清单；「下载任务检查点」无载体且未登记 `depends`

**方案原文位置**：§5.4 L219—222（清理清单第 1、2 条）；§6 L260（seq 109 断言行）；§7.1 L304—310（`depends` 登记表）。

**原件义务原文（seq 109 / G-CAND-116）**：「确认后执行现有S12语义：安全保存合法抓取/下载任务检查点、尽最大允许程度完成状态落盘，停止本应用自有前端会话、后端服务及自建附属进程」。

**事实**：§6 L260 断言仅覆盖「一次点击进确认／确认后退出且不自动拉起／取消不动任何状态／不按进程名批量杀／重复点击不重入／页面切换与关面板不触发 S12」，**未含** §5.4 已写死的「等待在途请求结束（设上限，超时如实返回未完成）」与「状态落盘」两项——契约改了、断言没跟。另：`grep -rn "checkpoint" src/server` 无命中；抓取任务侧唯一既有载体是 `src/server/crawl/queue.js:17—20` 的启动 `recover()`（`running`/`failed_retryable` → `queued`），可引为「落盘/恢复」证据；但**下载任务检查点在本项目不存在**（`ls src/server` 无下载域），§7.1 只登记了「下载目标面 → `@B06`」，未登记 seq 109 的「下载任务检查点落盘」去向。

**判据**：最高要求 1（义务段有原文、无断言、无证据；未交付项无归属）＋最高要求 5（同一清理清单在 §5.4 与 §6 两处表示不一致）。

**修法要求**：① §6 L260 补两条断言——「退出时等待在途 HTTP 请求结束，超时如实返回未完成」「抓取任务状态经既有 `recover` 载体可续」；② §7.1 增一行「seq 109 下载任务检查点 → `@B06`（M3 无下载域，不假报已保存）」；③ §5.4 引 `queue.js:17—20` 作为「既有结算」的具名载体，避免施工方另造 `checkpoint` 格式（与最高要求 3 冲突）。

---

## §3 观察

| 编号 | 观察 | 建议 |
|---|---|---|
| O-01 | 净减数值两处不一致：§3 L51「可降约 1.9 KB」、§4.2 L114「净减约 1.5 KB」。实测 `sed -n '279,320p' src/server/main.js \| wc -c` = 2371 B；扣掉 `createRoutes` 的 import 与调用（约 400—550 B），净减约 1.8—1.9 KB。 | 统一为「下沉 2371 B，净减约 1.8—1.9 KB」，并保留实测命令。 |
| O-02 | `preview` 键降为 `DEFAULT_BINDINGS` 数据（§5.5 L233—239）方向正确，但 §7.1 无「预览键 → M4」登记，§6 L256 也未写「已登记、未激活」。 | §7.1 增一行；§6 85 行补「预览键在 M3 仅登记默认值，激活随 `@M4`」。 |
| O-03 | §5.4「任务状态的落盘由既有结算与 `ui-prefs` 承担」未引具名载体，施工方可能另造 checkpoint 格式。 | 直接引 `src/server/crawl/queue.js:17—20`（`recover()`）与 `ui_pref` 写入点；与 E4 同批修。 |
| O-04 | `server.close()` 只等在途 HTTP 连接，不等后台抓取/下载的 `fetch`。若按 E4 补断言，须限定「在途请求＝HTTP 连接」，否则验收口径漂移。 | 在 §5.4 括注该口径。 |
| O-05 | `isManaged`／`createConnectionState` 的导入迁移未写。二者不依赖装配段局部变量，可 `http/routes.js` 自行导入。 | 与 E1 ④ 同批补一句。 |
| O-06 | §5.5 注释「M4 接面时再加」与 §7.1 无对应行，与 O-02 同源。 | 合并处理。 |
| O-07 | `canCommit(kind, seekRequest)` 以 `seekRequest` 非空判在途；若 E2 不修，`seekRequest` 长期不清会让输入面持续拒绝提交。 | 修 E2 时一并验该判定。 |
| O-08 | 正向：`ExitConfirmDialog` 改名（§4.1 L85／§3 L59／§4.2 L115）调用方唯一、宿主明确；`waterfallView`／`pageCountKnown`／`getShell()` 均为减法，未新增第二套主题或七项表；§7.2 八条负向边界与原件 seq 85/107/113/464、G136/G267 对得上。 | 保持。 |

**正向核对（不改判定，仅记录已成立项）**：`main.js:332` 的 `const server = http.createServer(...)` 确实晚于装配段，注 B 的「装配时只创建闭包、执行时求值」在时序上成立；`crawlScheduler`（L241）、`crawlStartup`（L270）均在装配段之前定义，若补进注 A 不存在时序障碍。

---

## §4 五项表态

1. **功能完整——不成立。** 41 条无漏条（85、106—118、128、130、456—464、521、991—1003、1012、1014 逐行在表，索引 15 行按 `decision_ref` 回指），但 E2／E3／E4 使 seq 111、112、113、114、109 的义务段在真实路径下没有可运行证据：跳页被守卫吞掉、加载更多与空态入口消失、退出落盘无断言且下载检查点无归属。「有断言」不等于「断言跑得通」。
2. **模块化——本条无阻断。** `main.js` 19923 B、距 20 KB 仅 77 B，下沉 2371 B 的方向与实测一致；`createRoutes` 是搬移不是叠加，未产出超限文件，也未引入第二组合根。E1 属接口未定，不属体积或分层问题。
3. **禁止补丁套补丁——未发现。** `createRoutes` 下沉、`ExitConfirmDialog` 改名、`preview` 降为数据、删 `waterfallView`／`pageCountKnown`／`getShell()` 全部是减法；未出现覆写层、旁路或兼容垫片。
4. **禁止给不存在的东西加判定——违反一处。** `getExecutors` 在 §5.4「不新增停面」的前提下无任何可调用方法，是典型的无调用方公开面（E1）。其余：`preview` 不开 `resolveKey` 分支、不新增 `stop` 面、`resolveKey` 作用域收窄，方向均正确。
5. **必须留下良好的修改空间——不成立。** `pageCountKnown` 的读取点未清（模板 `:22`／`:27`）、`pageCount` 写入方未唯一（E3）；seq 109 的清理清单在 §5.4 与 §6 两处表示不一致（E4）；`seekRequest` 与 `pendingPage` 的语义边界只写在数据层、未写进守卫层（E2）。

**结论**：`FAIL/4`——E1（`createRoutes` 字段集与 `getExecutors` 无消费方）、E2（共用守卫吞掉在途跳页）、E3（模板仍读 `pageCountKnown`）、E4（seq 109 断言与 `depends` 未跟）。四项修完并自证不引入新的第二处表示后可进 r5；本轮不构成放行。

**审核边界**：本轮为只读文档审核，未修改 `src/`、`tests/`、`ledger/` 与方案文件，未提交，未使用 `--no-verify`，未运行 gate（文档轮不要求）；未引用旧工程、旧补丁链或 tag `pre-redo-2026-11-03`；判定均回原件义务与现存代码（`main.js:279—320`／`:332`、`WaterfallPage.vue:22`／`:27`／`:172`／`:196—198`、`store.js:259—264`、`crawl/queue.js:17—20`），未以方案自洽代替核对。
