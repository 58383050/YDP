FIRST_REVIEW_INCREMENTAL: PASS/0

# B05 施工 M2 · 一审增量 r9

本轮基线为二审增量 r4（`artifacts/B05/m2-second-review-r4.md`，`FAIL/1`＝M2S4-01：乱序刷新把 `wf.version` 回滚，随后正常「加载更多」被判 `stale_view`→409），对象是整改 r7（`m2-fix-r7.md` ＋ `artifacts/B05/evidence/m2-fix-r7-{red,green,gate,probe,fp}.txt`）。只判 M2S4-01 的闭合、是否有新引入问题、新用例是否真正伪证、既有 6 例零改动、I1/I2/I3 与 gate；不重判 25 行全量表、不填 G 行终态、不审方案语义。

**结论**：M2S4-01 **闭合**。成功分支 `:218` `if (payload.version < this.wf.version) return;` 有真实消费（乱序旧响应到达后版本仍 3、items 40），且 r4 记的 409 反例在本轮实测为 `200`／45 张；判据在调用方提交之前，`applyView` 的提交职责未变（`:129` 定义、`:134` 唯一 items 写、`:137` 唯一 `setWaterfallView`）。失败分支 `:223` 的 `ownerVersion` **可达且非恒假**——构造「R1 失败在 R2 提交后到达」实测：整份丢弃、`BANNER=0`；同视图失败仍出 `BANNER=1`。两条判据**事实来源不同**（成功取 `payload.version`、失败取发起时版本），且在同一请求上会给出相反判决（请求侧倒序实测），不是同一事实重复表示。功能面未回归（38 passed、原 6 例逐字未动、黑名单路径与旧锁行为不变）。阻断 0，非阻断观察 3 条（§7）。

## §1 增量资格／指纹／改动面

### 1.1 增量资格

- 基线是同一审核链上一轮的 `FAIL/1`（二审 r4 §5.1 的阻断项与最小修法边界），不是整改自述；本轮不重开全量。
- 范围按派单限定六点：M2S4-01 四条判据、新引入问题（两组到达序／回顶／黑名单／旧锁）、新用例伪证力、既有 6 例零改动、I1/I2/I3、gate。
- 方案与账本本轮未动：`construction-plan.md` 147006 B @03:43、`m2-seq-table.md` 13224 B @03:14。

### 1.2 指纹（开审）

亲跑 `node D:/tmp/b05-fp.cjs`：

```text
FILE=398 BYTES=26348
SHA=0b91ceb51288ec070330e4a758b0a1dac4fdcbb2b6623626d18014f9d81f6762
```

与 `m2-fix-r7.md` §6 逐字一致；改前基线（r6 收工／二审 r4 记录）为 `4238a67d…0132`。

### 1.3 改动面（独立核）

- `find src tests -newermt "2026-11-16 03:00" -type f` → **恰两件**：`src/web/waterfall/WaterfallPage.vue`（12238 B @04:25）、`tests/e2e/waterfall/paging.spec.js`（13403 B @04:25）。
- 测试是**纯追加**：前 10408 B 的 sha256 前缀 `20480bef217c72da`（＝r6 时 `paging.spec.js` 的体积与哈希）⇒ 原 6 例逐字未动；`tests/e2e/waterfall/waterfall.spec.js` 14284 B @02:57，本轮未写。
- `dist/web/assets/index-Dx12Qgtr.js`（359528 B @04:26）内含 `version<this.wf.version` ⇒ 本轮 e2e 与探针跑的是**修后包**，不是旧产物。
- 口径说明：本仓 `src/`、`tests/` 在 HEAD 未跟踪（`git ls-files` 对两文件命中 0），变更面不能由 `git status` 举证，以上以指纹＋mtime＋前缀哈希为证。

## §2 M2S4-01 是否闭合

### 2.1 ① 成功分支：真实消费、必要、不与 `applyView` 冲突

代码（`:216-219`）：

```js
        // 快照版本由服务端单调分配：小于已提交版本＝已被更新的刷新取代，整份丢弃（不提交、
        // 不清提示）；相等＝同一版本重复提交，按幂等接收——写入的是同一份快照，不产生倒退。
        if (payload.version < this.wf.version) return;
        this.applyView(payload);
```

实测（仓外 `D:/tmp/r9-p1.mjs`，真实服务＋本机 Chrome，45 张，每场景独立环境）：

```text
B_NEW_COMMITTED={"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","scrollY":0} FRESH_V=3
B_OLD_ARRIVED={"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","scrollY":0}
B_LOAD=200 {"version":3,"strict":"lenient","page":2,"items":45,"pendingPage":null,"error":"","scrollY":4761}
```

旧响应（v2）到达后 `wf.version` 仍 3（r7 红态同处为 2）⇒ 判据被真实消费。

**必要性反证**（`D:/tmp/r9-p3.mjs` D 场景）：服务端已到 v3 时，用 lenient 载荷的 `viewId/version` 直接取页：

```text
D_COMMIT_LENIENT_WOULD_409={"status":409,"body":"...stale_view..."} LENIENT_V=2
```

（body 原文为 `{"error":"stale_view"}`。）即「谁到就提交谁」会直接复现 r4 的 409，`<` 不是可选优化。

**不误杀按序**（同脚本 A 场景）：`A_ORDER_SEQ={"version":3,...} CALLS=2`，1→2→3 两次都提交。

**与 `applyView` 不冲突**：`applyView` 定义 `:129`、唯一 items 写 `:134`、唯一 `setWaterfallView` `:137`；`:218` 在其之前 `return`，提交点仍唯一，未出现第二个「当前视图」写入者。

### 2.2 ② 失败分支：构造可达场景实测，非恒假

场景 C（`D:/tmp/r9-p2.mjs`）：R1（strict）请求已到服务端（v2 已冻结）、响应压住；R2（lenient）正常送达并提交 v3；随后 R1 以 **500** 返回：

```text
C_NEW_COMMITTED={"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","state":"ready","scrollY":0} BANNER=0
C_OLD_FAILED_ARRIVED={"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","state":"ready","scrollY":0} BANNER=0
```

`ownerVersion=1`、`wf.version=3` ⇒ `1 !== 3` 成立，错误被丢弃、提示条不出现。

反侧（同视图失败仍须提示，判据不得把整条失败分支废掉）：

```text
C2_SAME_VIEW_FAILURE={"version":1,"strict":"strict","page":1,"items":40,"pendingPage":null,"error":"HTTP 500","state":"ready","scrollY":0} BANNER=1
```

`ownerVersion=1`、`wf.version=1` ⇒ 判据不成立、`refreshError` 写入、提示条 1 个。两态都可达 ⇒ 该判据既非恒真也非恒假。

### 2.3 ③ 两条判据的事实来源不同

- 成功：`payload.version`——服务端 `src/server/waterfall/snapshot.js:47` 在 `freeze` 时 `(current?.version ?? 0) + 1` 单调分配（唯一分配点）。
- 失败：`ownerVersion`——`:206` 发起时从 store 读的局部数值；失败没有 payload，无从取服务端版本。
- **不等价证明**（D 场景，请求侧倒序）：strict 请求被压住不发，lenient 先到服务端（v2，已提交）；strict 后到（v3）。到达时 `ownerVersion=1`、`wf.version=2`、`payload.version=3`：成功判据 `3 < 2` 为假 → 提交；若同一请求改为失败，失败判据 `1 !== 2` 为真 → 丢弃。**同一请求上两判据给出相反判决**，故不是同一事实的两种写法（也不是恒假项的等价改写）。

### 2.4 ④ 相等版本：注释与行为一致，但该态在现契约下不可达

- 行为：相等时 `<` 为假 → 落入 `applyView`，写入同一份快照（幂等）；注释「相等＝同一版本重复提交，按幂等接收——写入的是同一份快照，不产生倒退」与该行为一致。
- 可达性：每次 `POST /api/waterfall/refresh` 都 `freeze` 新快照并把版本 +1（`snapshot.js:47`）。实测四次连续刷新取到 `2/3/4/5`（`D:/tmp/r9-p4.mjs`：`refresh1 payload 2 / refresh2 3 / refresh3 4 / refresh4 5`，无重复）。`wf.version` 的唯一写入点 `:137` 只接受「已被应用过的载荷」的版本；`seek` 回显同一版本、从不推进。⇒ 新到达的刷新载荷不可能等于 `wf.version`，相等态不可达。
- 判定：代码没有为相等另设分支或校验（`<` 是必要判据，见 §2.1 的 409 反证），故不构成第 4 项「给不存在的东西加判定」；但注释用「同一版本重复提交」描述了一个服务端产生不出的场景，属**表述过度**——非阻断（§7 N1）。

### 2.5 结论

四条判据逐条成立：成功分支有真实消费且必要、失败分支可达且非恒假、两判据事实来源不同、相等语义注释与行为一致（该态不可达，仅注释表述过度）。**M2S4-01 闭合。**

## §3 新引入问题排查

### 3.1 快速多点点击严格/宽松（两组到达序都实测）

- 到达序 A（按序，`r9-p1`）：`A_ORDER_SEQ={"version":3,"strict":"lenient","page":1,"items":40,...} CALLS=2`；随后 `A_LOAD=200 {"version":3,"strict":"lenient","page":2,"items":45,...}`。
- 到达序 B（响应侧倒序，`r9-p1`）：`B_OLD_ARRIVED={"version":3,"strict":"lenient","items":40}`；`B_LOAD=200`／45。
- 到达序 D（请求侧倒序，`r9-p3`）：

```text
D_LENIENT_FIRST={"version":2,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","state":"ready","scrollY":0} SERVER_V=2
D_STRICT_LATE={"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","state":"ready","scrollY":0} BANNER=0
D_LOAD=200 {"version":3,"strict":"lenient","page":2,"items":45,"pendingPage":null,"error":"","state":"ready","scrollY":4761}
```

判读：三组到达序的终态 `wf.strict` 都是**最后一次点击**（lenient）。D 中快照版本 3 属先点的那次（strict）——因为它后到服务端；但严格/宽松当前只有持久化与恢复、没有谓词映射（`src/server/waterfall/view.js:6`／§18-1），两种快照的成员与顺序相同，内容面无差异；任何后续刷新都以 `wf.strict` 重新取快照，自愈。结论：无错数据、无卡死。属**既有行为**（r7 判据在此中性：去掉它同样是「最末到达者提交」），非本轮引入；记录层 `m2-fix-r7.md` §1「最后一次筛选选择不会被静默丢弃」在偏好面成立，在快照面需按本段限定读——§7 N2。

### 3.2 `onStrictChange` 的 `scrollTo(0,0)` 在响应被丢弃时

`r9-p3` E 场景：R2 提交后把页面滚到 900，再放行被压住的 R1（旧响应）：

```text
E_SCROLL_BEFORE={"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","state":"ready","scrollY":900,"h":5481}
E_SCROLL_AFTER={"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","state":"ready","scrollY":0,"h":5481}
```

**可观察异常成立**：被丢弃的处理器返回后仍执行 `window.scrollTo(0, 0)`（`:198`），页面在无用户动作的情况下从 900 跳回顶部；`version`／`items` 未变，无错数据。窗口很窄（须在 R2 提交与 R1 到达之间下滚）。同样是既有行为——修前该处理器还会先把版本回滚到 2 再回顶，故不是本轮引入；§7 N3。

### 3.3 `onBlacklistChanged` 路径

`r9-p3` F 场景（调用模态 `@changed` 绑定的同一处理器 `:227`）：

```text
F_BLACKLIST_OK={"version":2,"strict":"","page":1,"items":40,"pendingPage":null,"error":"","state":"ready","scrollY":900,"h":5481}
F_BLACKLIST_SUPERSEDED={"version":4,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","state":"ready","scrollY":0,"h":5481} BANNER=0
```

成功提交照常（该路径无 `scrollTo`，位置不动：900 保持）；被更新刷新取代时（黑名单刷新 500 迟到、期间 lenient 已提交 v4）整份丢弃、不写提示。**未受影响。**

### 3.4 旧锁（M2R7-03，二审 r4 §5.2 维持观察）

`D:/tmp/r9-p5.mjs`：压住第一个 `/page` 响应后连点：

```text
G_PAGE_HELD={"version":1,"strict":"","page":1,"items":40,"pendingPage":2,"error":""} PAGE_CALLS=1
G_NEW_VIEW_MORE_CLICK={"version":2,"strict":"strict","page":1,"items":40,"pendingPage":2,"error":""} PAGE_CALLS=1
G_OLD_PAGE_DISCARDED={"version":2,"strict":"strict","page":1,"items":40,"pendingPage":null,"error":""} PAGE_CALLS=1
G_RETRY_LOAD=200 {"version":2,"strict":"strict","page":2,"items":45,"pendingPage":null,"error":""} PAGE_CALLS=2
```

新视图的「加载更多」点击仍被在途锁吞掉（需再点一次），旧页响应被 `:170` 丢弃、锁正常释放、再点 200／45。与 r4／r7 记录一致，未变差也未变好（非阻断，已登记）。

## §4 新用例是否真正伪证＋既有 6 例零改动

### 4.1 红态与实物对得上

`evidence/m2-fix-r7-red.txt`：`1 failed`，`paging.spec.js:215`，`- "version": 3 / + "version": 2`，失败点 `> 254`。现文件 `:254` 正是该断言，红态引用的 252—257 五行与现文件逐字相同（本轮 awk 复核）⇒ 红跑用的就是这份用例文本。红跑时 `dist` 仍是 r6 构建产物（源码已修、未 `npm run build`），红态是「上一版真实产品包＋新用例」，不是先写断言再改行号的错位证据。

### 4.2 用例内容核对（派单清单逐项）

- 真实 45 张服务（`startWaterfallEnv`＋`seedWaterfall({count:45})`）、真实 `filter-strict`／`filter-lenient` 按钮；`page.route` 内 `await route.fetch()` 取**服务端真实响应**，只压第一个（`order===1`，`await held` 后再 `fulfill({response})`），不伪造 JSON、不调组件方法。
- 断言链：R2 提交后 `wf.version === fresh.version` → 放行旧响应并等其到达 → `afterOld` `toEqual({version: fresh.version, strict:'lenient', items:40})` → 点「加载更多」→ `expect(status).toBe(200)` → `toHaveCount(45)` → 末页入口 `toHaveCount(0)` → `afterMore` `toEqual({version: fresh.version, strict:'lenient', page:2, items:45})`。
- 派单要求的四项：`version===3`（`fresh.version` 实测 = 3，`FRESH_V=3`；写法绑实测值而非硬编码，等价且更强）、`strict==='lenient'`、随后「加载更多」`200`、`items===45`——**齐备**。

### 4.3 既有 6 例零改动

- `--list`：`7/46/69/97/137/178`＋新例 `215`，`Total: 7 tests in 1 file`，行号与 r3—r6 记录逐字相同。
- 字节证据：前 10408 B 前缀 sha256 `20480bef217c72da`＝r6 时 `paging.spec.js` 的体积与哈希 ⇒ 追加式写入、原 6 例一字未动。
- `waterfall.spec.js` 14284 B @02:57，本轮未写。
- 体积：13403 B < 20000（20 KB 阈值未动）。

## §5 I1／I2／I3

| 项 | 结论 | 证据 |
|---|---|---|
| I1 改动完备性 | **成立** | `src,tests` 03:00 后仅两件（§1.3）；记录层 `m2-report.md` §13 就地改判「M2R7-02 升阻断、r7 已修」＋新增 §14（原文已核，行号 `:206`／`:218`／`:223` 与实物逐一对上）；`m2-seq-table.md`（13224 B @03:14）、`construction-plan.md`（147006 B @03:43）、`fill.json`、`rule-table.md`、`sources/frozen/`、既有审核报告均未动。 |
| I2 红→绿 | **成立** | 红＝旧包上 `version 3→2`（`paging.spec.js:254`）；绿＝`1 passed (4.9s)`；本轮全量 38 passed 含该例。不是改测试造绿：原 6 例字节未动（§4.3），断言文本与红态引用逐字一致。 |
| I3 消费端反证 | **成立** | `ownerVersion` 是函数内局部常量（`:161`／`:206`），`grep` 检索 `setTimeout`／`Date.now`／`pendingRefresh`／`queue`／`timestamp` 零命中，`data()` 仍 10 字段；`wf.version` 唯一写入点仍是 `setWaterfallView`（`store.js:258`，唯一调用 `:137`）。判据有真实消费者：旧成功丢弃（B）、旧失败丢弃（C）、同视图失败照提示（C2）、按序不误杀（A）、旧页丢弃后加载更多 200／45（B、D、G）。 |

## §6 gate 亲跑原文

### 6.1 `node --test`

```text
ℹ tests 936
ℹ suites 0
ℹ pass 935
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 17213.333
EXIT=0
```

### 6.2 waterfall E2E

```text
$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall --output=D:/tmp/b05-r9pw
  ok 38 [chromium] › tests\e2e\waterfall\paging.spec.js:215:1 › 118/119 乱序刷新不得回滚视图，加载更多仍可用 (1.7s)

  38 passed (19.8s)
EXIT=0
```

### 6.3 四支校验器

```text
$ node tools/verify-batch-plan.mjs      → PASS V1–V7
$ node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs         → PASS ZERO-READER keys=863
```

### 6.4 体积（钩子口径）

```text
388749  src\server\tag-cn.json
266981  src\server\pinyin-table.json
ALL_COUNT=2  CODE_COUNT=0
```

### 6.5 指纹（收尾）

```text
$ node D:/tmp/b05-fp.cjs
FILE=398 BYTES=26348
SHA=0b91ceb51288ec070330e4a758b0a1dac4fdcbb2b6623626d18014f9d81f6762
```

与开审一致（本轮只新增本报告，未改源码／测试／记录层）。

## §7 非阻断观察

### N1 · 非阻断（注释）：相等版本按「同一版本重复提交」描述，而该态在现契约下不可达

`WaterfallPage.vue:216-217` 的注释把「相等」解释为「同一版本重复提交」。行为与之一致（相等→提交，幂等），但 `POST /refresh` 每次都 `freeze` 新版本（`snapshot.js:47`），`wf.version` 只持有已应用载荷的版本、`seek` 只回显不推进，故新到达的刷新载荷不可能等于 `wf.version`（§2.4 实测四次刷新 2/3/4/5）。没有为相等加分支，`<` 是必要判据（409 反证），故只是注释把不可达态写得像可达；若日后服务端引入「同版本重发」，该注释才转为准确。

### N2 · 非阻断（既有行为）：请求侧倒序时快照属先点的那次，偏好仍是最后一次点击

§3.1 D：`wf.strict` 为 `lenient`（最后一次点击）而提交的快照版本 3 属 strict 请求。因严格/宽松尚无谓词映射（`view.js:6`／§18-1），内容面相同、后续刷新自愈，故无错数据；但 `m2-fix-r7.md` §1「最后一次筛选选择不会被静默丢弃」与 `m2-report.md` §14「两组到达序」都只覆盖响应侧顺序，读时应按本段限定到「偏好面」。非本轮引入（r7 判据在该序下中性）。

### N3 · 非阻断（既有行为）：响应被丢弃时 `onStrictChange` 仍回顶，可观察跳动

§3.2 E：`scrollY 900 → 0`，无用户动作，`version`／`items` 不变。窗口窄（须在 R2 提交与 R1 到达之间下滚），且修前同一处理器会先把版本回滚到 2 再回顶，故是既有 UX 毛刺而非本轮回归；若 M3 要把「回顶」并入提交成功路径，可一并处理。

## §8 自检

- **只读（口径）**：仓内新增或改写的非截图文件只有本报告一件；E2E 按套件既定行为重写了 `artifacts/B03/screenshots/` 下的 38 张用例截图（`find -newermt 04:30` 共 39 件，除本报告外全为截图），这些路径在 HEAD 未跟踪（`git ls-files` 对 `screenshots/paging` 等命中 0），不产生已跟踪文件的字节变更，也不进指纹清单（指纹只走 `src,tests`，收尾仍 `0b91ceb5…6762`）。探针脚本 `D:/tmp/r9-p{1,2,3,4,5}.mjs` 全在仓外；未 `git commit`／`checkout`／`stash`；未改 20 KB 阈值；未覆盖 r1—r8 既有报告；未改 `playwright.config.js`（E2E 统一 `--output=D:/tmp/b05-r9pw`）。
- **未做**：未重判 25 行全量表、未填 G 行终态、未审方案语义、未扩边到 M3。
- **亲跑清单**：指纹开／收各一次；`find` 变更面；前缀 sha256；`--list`；`node --test`；waterfall E2E 全量；四校验器；体积机检；五个探针（A／B、C／C2、D／E／F、P4、G）；`m2-fix-r7-{red,green,gate,probe,fp}.txt` 逐份核对；`m2-report.md` §13—§14 原文核对；`refreshView`／`applyView`／`store.js` 行号逐条核对。
