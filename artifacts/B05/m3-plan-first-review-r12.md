M3_PLAN_FIRST_REVIEW: FAIL/2（INCREMENTAL：v11 → v12）

- 对象：`artifacts/B05/m3-plan.md` v12 —— **422 行** / 52360 B / SHA256 前 16 位 `9DDFFDF0ACE82C7B`（`wc -lc` → `422 52360`；`sha256sum | cut -c1-16` → `9ddffdf0ace82c7b`；首行 `# B05 M3 施工方案（薄规格）v12`）。字节与哈希与派单一致。
- 上一轮一审：`artifacts/B05/m3-plan-first-review-r11.md`（`FAIL/2`：B-1 退出排空不收敛、B-2 `toggleId` 零读者）。
- 本轮范围：只判 r11 的 B-1／B-2 与七条观察是否改净、是否引入新问题；对改动触及的义务落点回原件与现存代码核。
- 判据 = 项目最高要求（五项，见 §4 原文表态）。

---

## §1 逐项判定

### 1.1 B-1（退出排空）——判据选对了，但读不到

| 核点 | 实读事实 | 判定 |
|---|---|---|
| `panel-stream.js` 是唯一 EventSource 持有者 | §4.1 L90（`stream()` 惰性建唯一实例、`close()` 关闭并置空）；§2 L37 新增一行「面板变更 SSE 连接」并把「不得再 `new EventSource` 第二处」写进不得存在列；`grep -rn "new EventSource" src/` 现仅 `src/web/main.js:43` | **成立** |
| `confirmExit()` 在 POST 前 `close()` | §5.4 L254「`confirmExit()` … 先 `panel-stream.close()` 退订，再 POST」；清理清单第 0 步 L260 同 | **成立** |
| `web/main.js` 的 `created`/`beforeDestroy` 改走它 | §4.2 L133：`this.es = stream()`；`beforeDestroy` 的 `this.es.close()` 改 `panel-stream.close()` | **成立** |
| `close()` 后不再重连 | `EventSource.close()` 置 `readyState=2` 且不重连（规范行为）；§6 L341 把「`readyState→2`、无重连请求」写成可观测断言 | **成立** |
| `/api/exit` 声明 `raw: true` 且自写 `Connection: close` | §4.1 L91「`raw: true`，响应由本路由自写」；§5.4 L249、L265 `res.writeHead(200, {…, Connection: 'close'})` + `res.end()`；范式 `src/server/artist-panel/routes.js:27` 实读有 `raw: true` | **成立** |
| 排空判据换成 `handle.inflight()` | §5.4 L263「读 `http.js` 的在途计数 `handle.inflight()`…只读口，唯一消费方＝本路由」；§4.2 L132「返回的 handler 挂只读 `inflight()`」 | **判据本身正确，注入路径缺失（见 §2 B-1）** |
| 超时仍回 `{ok:false}` 且不退出 | L263「`{ok:false, error:'requests_not_drained', pending:n}`，`exiting` 复位，服务继续可服务、进程不退出」；§6 L341 同 | **成立**（探针复现，见下） |
| `process.exit(0)` 只在 `res.finish` 后 | L266；§5.4 L275 响应时序同口径 | **成立** |

**按 §5.4 第 0—6 步自行复算**（探针 `D:/tmp/b05-m3-r12-inflight.cjs`，按 `http.js` 现有结构加 +1／`finally` −1，SSE 为 `raw` 路由、`close()` 与 `stream.js:40—43` 同形）：

```text
INFLIGHT_BEFORE_EXIT 0
FINISH → process.exit(0) would run
EXIT {"ok":true} elapsed=7ms
```

结论：**`inflight` 判据能收敛**。原因是 SSE 路由的 handler 在 `subscribe()` 后立即返回，`finally` 已 −1，故常驻 SSE 不计入在途；退出请求自身计入 1，`=== 1` 当场成立，`{ok:true}` 7 ms 返回。长在途请求的超时分支同法复算（`D:/tmp/b05-m3-r12-timeout.cjs`，5 s 慢请求在途）：

```text
EXIT {"ok":false,"error":"requests_not_drained","pending":2} elapsed=3791ms inflight=1
SERVER_STILL_UP true
```

即「有长在途请求 → 3 s 到点 → `{ok:false}` → 进程存活」两向都成立。**r11 的因果缺口（`getConnections()` 恒 ≥2）已消除**；本轮剩下的问题不是判据，而是这个判据拿不到。

### 1.2 B-2 与七条观察

| 项 | 实读落点 | 判定 |
|---|---|---|
| B-2 删 `toggleId` | `grep -n toggleId` 全文 2 处：L7（修订史）、L289（负向「不设 toggleId：Ctrl 分支只需 `selected: !entry.selected`…」）；§5.5 契约段已无该导出 | **已删净** |
| O-01 前导零 | §4.1 L119「先跳过前导零（不参与计数）…`000…001` 这类必须判 `valid(1)`」；§5.2 L189／L193 同；§6 L349「`000…001`（长前导零）判 `valid(1)`」——三处对「长前导零＋小值」一致 | **已落实**（空串分类另有残留，见 §3 O-01） |
| O-02 五处调用 | §2 L34「唯一清理函数 `clearIntent`，五处调用均经它：空视图、版本不符、`commit`、失败/超时、`seekTo` 早退」 | **已落实** |
| O-03 `SourceButtons` 随模式取值 | §4.2 L131「`cssVars:135—137` 的 `--sb-*-light` 三行改随模式取 `palette.text/surface/border`，变量名去 `-light`，`:308—309`／`:318—321` 的 tooltip 与账号菜单同步改引用」 | **方向对，引用清单不全（见 §2 B-2）** |
| O-05 体积措辞 | §4.2 L135 已改「18700 + ≤550 B → ≈19250 B，按 ≤650 B 留缓冲」；§8 L420 仍写「合计 ≤19350 B」 | **只改一处，见 §3 O-02** |
| O-06 幂等键 | §5.4 L251「防重入＝模块级 `exiting` 布尔（不是请求携带的幂等键）」 | **已落实** |
| O-07 seq 85 锚点 | §6 L337「连选两次时第二次的起点＝第一次的目标行（锚点随每次动作前移）」 | **已落实** |

### 1.3 新增面是否合规

| 核点 | 实读事实 | 判定 |
|---|---|---|
| `panel-stream.js`（新建第 15 个）有真实消费方 | §4.1 L90 消费方 `web/main.js`（`stream()`＋监听）、`exit-flow.js`（`close()`）；`close()` 另由 `web/main.js` 的 `beforeDestroy` 调，两处都在 §4.2 的改动行内 | **成立** |
| `inflight()` 有真实消费方 | 声明唯一消费方＝`/api/exit` 的排空判定（L132/L263/L422），但该消费方拿不到 `handle`（§2 B-1） | **不成立** |
| 是否形成第二处事实表示 | `panel-stream` 持实例、`web/main.js` 另存 `this.es`（同一对象的第二个引用，非第二实例）；`inflight` 是新增唯一计数，服务端无第二套排空计数（`getConnections` 已被负向第 11 条禁掉） | **无第二套判据**（`this.es` 见 §3 O-07） |
| `http.js` 4153 → ≈4260 | 实读 `src/server/http.js` **4153 B**；+1／−1／属性三处约 95—110 B，估值合理 | **自洽** |
| `web/main.js` 3519 → ≈3560 | 实读 `src/web/main.js` **3519 B**；`new EventSource('…')`→`stream()` 约 −37 B、import 约 +55 B、`this.es.close()`→`close()` 约 −7 B，净增约 +11 B，估值为上界 | **自洽（偏保守）** |
| `§4.2 增量（14 个）` | 标题 14；实读以 `src/` 开头的表行（L121—139）= **14**；§4.1 标题 15、实读 **15**；两表合计 **29**，与全文同口径计数一致 | **一致** |
| 规模守恒 | §6 断言表以数字开头的行（L333—378）计数 = **41**，编号 85…1014 齐全；§1 分组 14+16+5+2+1+3 = 41 | **一致** |

---

## §2 阻断

### B-1：排空判据 `handle.inflight()` 没有注入路径，第 3 步按方案写不出来

- **方案位置**：§5.4 L263「读 `http.js` 的在途计数 `handle.inflight()`（…只读口，唯一消费方＝本路由），等到 `=== 1`」；§4.2 L132「返回的 handler 挂只读 `inflight()`（唯一消费方＝`/api/exit` 的排空判定）」；§8 L422 同。
- **装配契约（同一文件内）**：
  - §4.1 L92：`...createLifecycleRoutes({ getServer })` —— 只传一个 `getServer`。
  - §4.1 L105：`hooks = { getServer: () => server }  // 唯一的惰性形参`。
  - §4.1 L107：「**新增形参只有 `hooks.getServer` 一个**」。
  - §4.1 L91／§3 L63：`createLifecycleRoutes`「消费 `services.stream`（`close()`）与 `hooks.getServer`」——**没有 `inflight`，且 L92 的调用连 `stream` 都没传**。
- **现存代码**：`src/server/main.js:332` 实读 `const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));` —— `createHandler` 的返回值**内联传入、没有绑定到任何变量**，全文无 `handle` 标识符；`routes` 又先于 `handle` 构造（`createRoutes` 在 L279—320 位置），故退出路由即使想闭包取 `handle` 也无处可取。
- **后果**：`lifecycle/routes.js` 拿不到 `handle`，第 3 步无法按方案实现；若改由实现者自行猜测注入方式，`inflight()` 就成为「声明了唯一消费方但消费方不可达」的零读者公开面，直接违反最高要求 4（方案自己在 L241 用同一理由删 `getTheme`）。
- **修法要求**（一处收口，不新增机制）：
  1. `main.js` 把 `createHandler(...)` 的返回值存入 `let handle`（`const server = http.createServer(handle)`），与既有 `let`／惰性闭包同形——`server` 已是「先声明后赋值」的写法，`handle` 照同一范式即可；
  2. `hooks` 增加 `getInflight: () => handle.inflight()`，与 `getServer` 同为惰性形参；L105／L107 的「唯一形参」表述同步改；
  3. §4.1 L92 的调用改为 `createLifecycleRoutes(services, { getServer, getInflight })`（或等价解构），把 `services.stream` 一并传入，与 L91／L63 的「消费 `services.stream`」对齐；
  4. §4.2 的 `src/server/main.js` 行（L125）补一句「`createHandler` 返回值存入 `handle` 供惰性取用」。
- **不成立的辩解**：不能把 `inflight` 做成 `http.js` 的模块级全局——L132 明写「**返回的 handler** 挂只读 `inflight()`」，即按实例持有；也不能让 `lifecycle/routes.js` 反向 import `main.js`（会形成组合根反向依赖）。
- **影响的五项**：1（seq 109 第 3 步无法落地）、4（无调用方公开面）。

### B-2：O-03 的 `--sb-*-light` 引用清单只列两处，实读五处；按字面改名会掉边框

- **方案位置**：§4.2 L131「`cssVars:135—137` 的 `--sb-*-light` 三行改随模式取 `palette.text/surface/border`，**变量名去 `-light`**，`:308—309`／`:318—321` 的 tooltip 与账号菜单同步改引用（v12 O-03）」。
- **实读引用点**（`grep -n "sb-border-light" src/web/artist-panel/SourceButtons.vue`）：

```text
278:  border: 1px solid var(--sb-border-light);   // .account-button--normal
295:  border: 1px solid var(--sb-border-light);   // .source-buttons__theme
306:  border: 1px solid var(--sb-border-light);   // .account-tooltip（边框，非 308—309 的背景/前景）
318:  border: 1px solid var(--sb-border-light);   // .account-menu
327:  border: 1px solid var(--sb-border-light);   // .account-menu__action
```

  方案只点名 `:308—309`（tooltip 背景/前景）与 `:318—321`（账号菜单边框＋背景＋前景），**278／295／306／327 四处未列**。
- **后果**：把定义行改名为 `--sb-border` 后，上述四处的 `var(--sb-border-light)` 变成未定义变量；`border: 1px solid var(--未定义)` 在计算值阶段失效（`border` 不可继承，回落到 `none`），按钮与主题按钮丢边框、盒子尺寸变化 2px——直接违反本批 seq 461／463 的「**不改尺寸/位置/边框**」。
- **另一处同源遗漏**：L131 只写「删除局部 `dark`（`:127`）」，但 `dark` 在组件里还有两个读点——`:4` 模板 `:class="{ 'source-buttons--dark': dark }"` 与 `:191` `background(item)` 的 `if (!this.dark)`。若按字面删字段，模板类名恒不生效、暗色样式整块丢失。**用 computed `dark()` 承接 `$vuetify.theme.dark` 则两处读点无需改**，这是最小改法，方案应写明。
- **修法要求**：二选一——(a) 保留变量名、只把三行定义的值改成 `palette.*`（则无需改任何引用，改名条款删掉）；或 (b) 保留改名，把 278／295／306／318／327 五处引用全部列出，并写明 `dark` 以 computed 承接（`:4`／`:191` 不动）。两种改法都仍只有一处取色来源，不新增第二份状态。
- **影响的五项**：1（seq 461／463 的「不改边框」被破坏）、5（同一变量名的引用散落未收敛）。

---

## §3 观察

| 编号 | 观察 | 建议 | 是否阻断 |
|---|---|---|---|
| O-01 | **空串分类三处不一致**：§4.1 L119 写「全零/**空串** → `invalid`」，§5.2 L190 写「空串 -> `empty`；全零 -> `invalid`」，§6 L349 写「临时空串允许」。按 §4.1 读，空串是非法输入；按 §5.2／§6 读，空串是可编辑的临时态。 | 统一为「空串 → `empty`，全零 → `invalid`」，与 seq 117「临时空白可编辑不可提交」一致。 | 否。`empty` 与 `invalid` 在 `submit()` 上同为「不写意图」，差别只在提示态；但三处应同口径，否则施工与验法各取一边。 |
| O-02 | O-05 只改了一处：§4.2 L135 已改「≈19250 B，按 ≤650 B 留缓冲」，§8 L420 仍写「≤400 B 转调，B-05 只加 ≈150 B 取色分支（**合计 ≤19350 B**）」。 | 把 §8 L420 同步成「≤550 B（按 ≤650 B 留缓冲，≈19250—19350 B）」。 | 否。两种写法都 <20000，属措辞未统一。 |
| O-03 | **退出失败后 SSE 不再恢复**：`confirmExit()` 在 POST 前 `close()` 了 EventSource，但 `{ok:false}`／网络中断分支没有重开；`web/main.js` 也不会重建（只在 `created` 建一次）。此时界面虽可点，面板变更不再实时刷新，与 §6 L341「界面可继续操作」有落差。 | 在 `confirmExit()` 的失败分支调一次 `stream()` 重订阅，或在 §5.4 明写「失败后需刷新页面才恢复实时刷新」。 | 否。seq 109 只要求「失败如实提示、界面可操作」，未要求恢复推送；但这是新引入的可观测副作用，应显式择一。 |
| O-04 | **L260 的因果句是旧判据的**：「`close()` 后浏览器不再自动重连。**这是排空判据能收敛的前提**」。在 `inflight` 判据下，SSE 路由的 handler 早已返回、本就不计入（探针 `INFLIGHT_BEFORE_EXIT 0`），不关也能收敛；关流的真实作用是「避免 3 s 窗口内重连产生新请求」。 | 改为「避免重连在排空窗口内产生新在途请求」，不再说成收敛前提。 | 否。结论（要关）不变，只是理由需与新判据对齐。 |
| O-05 | **3 s 上界按 60×50 ms 实现时实测 3791 ms**（探针 `elapsed=3791ms`，计时器漂移＋每轮开销）。若 e2e 断言「≤3 s 返回」会失败。 | 用 `deadline = Date.now() + 3000` 的绝对截止时间，而不是固定轮数。 | 否。断言目前只写「超时回 `ok:false`」，未写精确时长；但实现方式应改成截止时间。 |
| O-06 | **静态文件流不计入 `inflight`**：`http.js:57—83` 的 `sendStatic` 用 `fs.createReadStream(...).pipe(res)` 后 handler 立即返回，`finally` 已 −1。退出时若有静态下载在途，会被 `process.exit(0)` 截断。 | 在 §5.4 注明「只保证 API 请求排空，静态资源流不在此列」；或把 `pipe` 的 `close` 也纳入计数（会牵动 20 KB 预算，不建议）。 | 否。静态资源是本应用自带 bundle，截断不产生数据损失。 |
| O-07 | `web/main.js` 仍保存 `this.es`（同一 EventSource 的第二个引用），与「`panel-stream.js` 是唯一持有者」并存。不是第二实例，`beforeDestroy` 也已改为调模块的 `close()`，故不违反 §2 L37。 | 可改为 `created` 内局部常量 `const es = stream()`，只在 `addEventListener` 期间使用，进一步收紧「唯一持有」。 | 否。同一对象，不是同一事实的两份表示。 |
| O-08 | `SourceButtons.vue` 若按 O-03 改成 palette 驱动的 `--sb-*`，`--sb-dark-bg`／`--sb-dark-text`（`:133—134`，用于 `:247—248`／`:283`）在暗色下与 `palette.background`／`palette.text` 取同一值，形成同色的两套变量。 | 随同一次改动删掉 `--sb-dark-*`，或说明保留理由（例如暗色块与页面底色有意不同）。 | 否。值与事实一致，只是多一个名字。 |

---

## §4 五项逐条表态

**1. 功能完整——不成立。** B-1 使 seq 109 的第 3 步无法按方案落地（判据本身已证明可收敛，但拿不到计数）；B-2 使 seq 461／463 的「不改边框」在照字面执行时被破坏。其余 39 条 seq 的断言与落点未动，§6 仍 41 行齐全。

**2. 模块化——成立。** `panel-stream.js` 单一职责（唯一 EventSource 生命周期），依赖单向：`exit-flow`／`web/main.js` → `panel-stream`，无反向 import；`inflight` 属 `http.js` 的既有组合根职责，不新建层。15 个新建、14 个增量与实读行数一致；`http.js` 4153→≈4260、`web/main.js` 3519→≈3560 的基数已核，均在 20000 以内。

**3. 禁止补丁套补丁——成立。** 退出只有一条链：`panel-stream.close()`（前端退订）→ `services.stream.close()`（服务端关流）→ `inflight` 排空 → `server.close()` → 单次响应 → `finish` 后退出；`getConnections` 已被负向第 11 条明确禁掉，没有两套判据并存；`raw: true` 用的是既有 `artist-panel/routes.js:27` 范式，不是新旁路。

**4. 禁止给不存在的东西加判定——不成立。** `inflight()` 声明的唯一消费方（`/api/exit`）按现方案不可达，等价于零读者公开面（B-1）。其余面核过：`panel-stream.stream()` 有 `web/main.js` 一个真实调用方、`close()` 有 `exit-flow` 与 `beforeDestroy` 两处、`hooks.getServer` 有停监听真实消费、`parseDraft` 的 `overflow` 可达。

**5. 必须留下良好的修改空间——成立（含 B-2 的收窄）。** B-1 的修法只是把 `handle` 绑定成变量并加一个惰性 hook，不动退出链顺序；B-2 的修法是把同一变量的引用收敛到一处来源（改名就列全五处，或保留名只改值）。两者都不需要新增队列、时间戳或兼容层。

---

**M3_PLAN_FIRST_REVIEW: FAIL/2**。r11 的 B-2、O-02、O-06、O-07 已改净，O-01 的「长前导零」三处一致（空串分类留作观察）、O-05 只改了 §4.2 一处；r11 的 B-1 其**判据选型**已被本轮复算证明可收敛（`{ok:true}` 7 ms、超时分支进程存活），未闭合的是 `inflight()` 的注入路径（本轮 B-1）与 O-03 的引用清单（本轮 B-2）。修法边界见 §2，不代写产品代码。
