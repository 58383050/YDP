# B04 · M3+M4 整改 r5 —— 施工一审 r4（新席接手，只读仓库）

判据 = 项目最高要求（AGENTS.md 原文，五项）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：`artifacts/B04/m3m4-srfix-r5.md`（`closed=5/5`）、`artifacts/B04/m3m4-second-review-r2.md` §4（M3M4-SR2-E01…E05）、前三轮一审 `m3m4-fix-review-r1/r2/r3.md`。范围＝M3＋M4 全量（与二审对等），不只本轮 5 条。

只读约束：仅写本文件。未改 `src/`、`tests/`、`tools/`、其他 artifacts；无 `git add/commit/stash/checkout`；未派 agent。**临时改动全部逐字还原**（见 §1.2/§1.3），候选复核前后 `564996/74` 一致。唯一新增目录 `artifacts/B03/screenshots/zz-r4-probe`（探针截图）已删除。

---

## ① 候选哈希、交接状态与 gate 实跑

### 1.1 交接时仓库不在 r5 交付态（前席反例残留），已按备份逐字还原

接手时 `node D:/tmp/srfixhash2.cjs` 为 **74 文件 / 567518 B**，与任务单声明的 `564996 B` 不符。逐文件 diff 定位到两处：

| 文件 | 交接时（前席反例态） | r5 报告声明 | 差异 |
|---|---|---|---|
| `src/web/shell/scroll-visibility.js` | 3514 B / `53ff0d53e550a57e…` | 3552 B / `efb1cd0bf5fb3ad7…` | −38 B：`:51` 基线行被删，换成 `// COUNTEREXAMPLE: baseline removed` |
| `tests/e2e/dashboard/task-scroll-edge.spec.js` | 7596 B / `a649b463500e5d79…` | 5036 B / `353030a9d8deb992…` | +2560 B：多出 3 个 `PROBE …` 用例与 1 行 `console.log` |

前席留下的字节备份与原声明哈希逐位一致，据此逐字还原：

```text
$ sha256sum /tmp/sv2.bak /tmp/tse.bak
efb1cd0bf5fb3ad772848fb8f5305ba8d5c2ec07136f0f6572c52ace1f79080c  sv2.bak   (3552 B)
353030a9d8deb992066cb6d0ce6fbca39e723c4132c00377e5e198721a34414d  tse.bak   (5036 B)
$ cp /tmp/sv2.bak src/web/shell/scroll-visibility.js && cp /tmp/tse.bak tests/e2e/dashboard/task-scroll-edge.spec.js
$ node D:/tmp/srfixhash2.cjs | tail -1
TOTAL_BYTES=564996 FILES=74 MISSING=0
```

还原后 `scroll-visibility.test.js` 由 **1 fail → 4 pass**（前席反例态下 E03 单测是红的，说明交接时候选本身不成立）：

```text
前后对比：fail 1 / pass 3   →   4 pass / fail 0
```

判定：这是**交接操作问题**（同一席位前任未还原就退出），不按产品缺陷计；但若不还原，本轮所有 gate 都会是假红/假绿。

### 1.2 候选哈希（本轮开始＝还原后 / 全部反例还原后）

```text
$ node D:/tmp/srfixhash2.cjs | tail -1
TOTAL_BYTES=564996 FILES=74 MISSING=0      ← 开始
TOTAL_BYTES=564996 FILES=74 MISSING=0      ← 结束（含 3 次临时改动还原）
```

本轮临时改过并已逐字还原的三个文件：

```text
12777bf9a4e76d0f0e25d994b35fe3687552b126ffdf0eacfdeeb7bbc4f9606a  src/web/dashboard/TasksPage.vue   （E02 反例：旧判据）
efb1cd0bf5fb3ad772848fb8f5305ba8d5c2ec07136f0f6572c52ace1f79080c  src/web/shell/scroll-visibility.js（E03 探针插桩）
（临时 spec tests/e2e/dashboard/zz-r4-probe.spec.js 已删除，其截图目录 artifacts/B03/screenshots/zz-r4-probe 已删除）
```

### 1.3 gate 实跑（本人执行，非引用报告）

```text
$ node --test
ℹ tests 817 / pass 816 / fail 0 / cancelled 0 / skipped 1 / todo 0
ℹ duration_ms 13052.5427                    EXIT=0

$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 726 / pass 725 / fail 0 / cancelled 0 / skipped 1 / todo 0
ℹ duration_ms 11623.2343                    EXIT=0

$ node node_modules/@playwright/test/cli.js test --workers=1    （PowerShell，先 vite build）
  152 passed (2.0m)                         EXIT=0

$ Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000
SIZE_OVER_20000=0

$ node tools/verify-batch-plan.mjs     → PASS V1–V7                              EXIT=0
$ node tools/verify-schedule.mjs       → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）EXIT=0
$ node tools/verify-readers.mjs        → PASS ZERO-READER keys=798               EXIT=0
$ node tools/verify-batch-table.mjs B04→ PASS BATCH-TABLE B04
                                          统计：已实现 98 / 未实现 214 / 待依赖 3 EXIT=0
```

表格确定性（先备份再重导出，字节一致）：

```text
$ sha256sum artifacts/B04/rule-table.md      → 8e24335e4aff89fbc8919f6a71e85716a937874f52bad6c931d71026ba8f0f00
$ node tools/export-batch-table.mjs B04      → B04：315 条，已判定 315，未判定 0
$ sha256sum artifacts/B04/rule-table.md      → 8e24335e4aff89fbc8919f6a71e85716a937874f52bad6c931d71026ba8f0f00
```

结论：报告 §「全量复跑」的 7 组数字（817/816/0/1、726/725/0/1、152 passed、size 0、四校验器、315 行、72→74/564996）**逐项与本人实跑一致**，无数字造假。

---

## ② E01—E05 逐条判定

### 2.1 E01（删 `deduped`）——**关闭：删得对、删得净、无空位**

**先判「删得对不对」（对原件）**：G-CAND-329 原文（`G_CURRENT_EFFECTIVE_CLEAN.json` index=315）：

- 「P来源原有真实新收录图片页数、完整/部分收录、**去重**及其他已Locked抓取/收录指标；……均须在适当详情中**保留、可读、可核对**」；
- 「**不存在、未知、不可确认的来源数据不得伪造为0**、成功或已完成；所有数字必须真实且口径准确」。

两条同权：原件确实点名「去重」要保留，但同时禁止伪造。被删的 `deduped: rows.length - checked` 不是「未知值」，而是**结构上算不出的派生量**——报告证据我已复跑确认：

```text
$ node artifacts/B04/evidence/m3m4-srfix-r5-probe.mjs
DUPLICATE_REGISTRATION submit=3 rows_for_work=1 total_rows=3
# 同一作品真实重复提交 3 次（DB 只留 1 行），旧实现 deduped 仍为 0
```

`UNIQUE (round_id, source, work_id)` 使该式恒 0。因此留 0＝把「确证零」按在不可测项上（违反 G-CAND-329 后半句）；留 `null`＝给永远算不出的量加「未知」语义（第 4 项禁止的回退）；删除是三者中唯一不伪造的做法。**删得对。**

**「去重」义务没有被这次删除抹掉**：真正承载去重指标的是另外三行，且都如实登记为未实现：

- seq 204 / G-CAND-212「新增、已重复、待确认图片数」→ `未实现`，去向 `@B05/B06`；
- seq 243 / G-CAND-255「可信去重总览」→ `未实现`，去向 `@M5`；
- seq 320 / G-CAND-334「整轮汇总含去重」→ `未实现`。

即：删掉的是一个从没有测量事实的字段，**不是**唯一的去重载体；账目没有因此变得更好看。此点不阻断。

**再判「删干净没有」**：

```text
$ grep -rn "deduped" src/
src/server/crawl/counters.js:178   totals: { crossSourceWorkCount: 'deduped-by-work-id' }   ← 跨源归并词汇，非指标
src/server/platform/refresh.js:150 { deduped: true, done: round.done }                      ← 轮次去重语义，与本字段无关
src/server/platform/refresh.js:180 { deduped: false, done }

$ grep -rn "deduped" tests/
tests/integration/crawl/counters-settlement.test.js:264  crossSourceWorkCount 词汇断言
tests/integration/platform/refresh.test.js:128/129/171/182  轮次去重真值断言（本文件 1 pass 已在 726 内）

$ grep -c "deduped" artifacts/B04/fill.json artifacts/B04/rule-table.md
0
0
```

两类保留均**未误删**，且各自的测试仍绿；`refresh.js` 的 `{deduped}` 若被误删，`refresh.test.js` 会红，没有红。

**有没有留空位**：

- 生产投影 `task-view.js:126-134` 6 个数据字段；词表 `labels.js:301-308` 6 个标签；e2e 夹具 `_task-payload.js:64-69` 6 个字段；`task-page.spec.js:188` `toHaveCount(6)`。四处一一对应，无空行、无多余标签。
- `verify-readers` 仍 `keys=798`，与 r4 同数 ⇒ 删字段没有留下无读者死键。

**保留意见（不阻断）**：e2e 只显式断言 6 行中的 3 个标签，`fill.json` seq 315 却写成「反例断言详情无该行」「键集只含…」——这两句与实产不符，单列为阻断 **M3M4-FR4-E03**。

### 2.2 E02（左栏恢复判据改看子组件渲染列表）——**关闭**

**是否同一事实**：`TasksPage.vue:229` 读 `this.$refs.groups?.visibleTasks?.length`；`TaskGroups.vue:108` 的 `visibleTasks` 正是该组件渲染的唯一来源（空态 `:31`、`v-for` `:35` 都用它），`$refs.groups` 就是同一个子组件实例。没有第二份「哪个列表在用」的状态。✅

**`$refs` 是否一定可用 / `?.` 是否掩盖新缺陷**：

- 宽屏：`TasksPage.vue:18` `<TaskGroups ref="groups">` 常驻 ⇒ 一定可用；
- 窄屏列表态：`:39` 同样 `ref="groups"`；
- 窄屏详情态：`:41` 不渲染 TaskGroups ⇒ `rendered=0`。但该态下 `saveScroll()` 取不到 groups，`left` 落 `0`（`TasksPage.vue:207-212`），待恢复值是 0，后续即便挂起也不会把列表拉偏。**不构成「拿不到 ref 就永不恢复」的用户可见缺陷**；登记为观察项 O4。

**自己复跑二审路径（默认空→全部→50 条→离页→恢复→再滚 500→默认集合新增一条）**：

- 交付用例 `task-scroll-edge.spec.js:35-70` 本人实跑通过；
- 反例：把 `:229` 换回旧判据 `this.list.tasks.length`，重建后单跑同一用例，**红在关键行**：

```text
$ （临时改 :229 → this.list.tasks.length；vite build；playwright 单跑）
> 63 | await expect(page.getByTestId('task-list-scroll')).toHaveJSProperty('scrollTop', 239);
       Expected: 239   Received: 0
1 failed
```

说明该用例不是空转，确实吃「当前渲染列表」这一判据。**关闭。**

### 2.3 E03（首次采样基线）——**表面关闭：真实浏览器路径仍会把首次上滑判成下滑**

**代码层**：`scroll-visibility.js:46-52` 在换容器时于 attach 内同步记录基线：

```js
container.addEventListener('scroll', state.onScroll, { passive: true });
state.container = container;
state.tops.set(container.scrollSource ?? container, container.scrollTop);
```

**单元层**：`tests/unit/web/scroll-visibility.test.js:45-61` 4 项全绿（含首次上滑、首次下滑、回顶、跨容器六方向）。

**但「浏览器路径不可达」的论证不成立**（报告 §E03 与 `task-scroll-edge.spec.js:4-5` 的文件头均如此声明）。实测：**在右栏已滚动的位置点开另一个来源标题**，attach 发生在同一次 DOM patch 中途，此刻 `scrollTop` 被瞬时钳到 50，patch 完成后又回到 300；基线采到的是 50，用户的第一次真实上滑（300→240）被判成下滑，标题被隐藏。

复现（临时 spec，跑完即删；真实滚轮 + 鼠标坐标点击，点击目标在视口内 `y=190`，无 Playwright 自动滚动）：

```text
步骤：tasks → 任务 #1 → 展开 progress（Y 自动展开）→ 右栏滚轮下滚 → 点 P → 滚轮上滚 60
BROWSER DIR_ATTACH task-source-head-P top=50 baseline=50     ← attach 时读到瞬时值
T1_TOP 300
T3_IN_VIEW true          T2_BOX y=190.5（目标可见，未触发自动滚动）
T4_TOP_AFTER_OPEN 300    ← patch 完成后用户看到的位置
BROWSER DIR_SCROLL task-source-head-P top=240 prev=50        ← 上滑被判成下滑，走隐藏分支
T5_TOP_AFTER_UP 240
（滚轮版同路径：W1 top=314 → 点 P（attach baseline=50）→ W2 top=314 → 上滚 60 → W3 top=254，p=true hidden）
```

即：`src/web/shell/scroll-visibility.js:46-52` 的基线**采样时点过早**（在渲染 patch 内），不是「容器已滚动后才挂接」这一义务的正确解。用户可见后果：切到 P 后第一次上滑，当前展开来源的标题反而被隐藏——正是二审 E03 要修的症状（seq 275/287/290「一向上滚动立即重现」）。

**最小修法**：把基线采集移到本次 DOM 更新结束之后（`queueMicrotask`/`setTimeout(0)`/Vue `nextTick` 均可），采集前加 `if (state.container !== container) return;`；并补一条浏览器用例「在 300 处切到 P、上滑 60 后 P 标题不得带 `sv-hidden`」，该用例在现码上必红。

### 2.4 E04（getter 变空清隐藏态）——**关闭**

- `scroll-visibility.js:37-45`：getter 为空时 `detach(state)` ＋ `classList.remove(HIDDEN_CLASS)`，是**唯一**的清态点；`grep` 全仓 `sv-hidden` 的 `remove` 只有这一处（`scroll-visibility.js:43`），`TaskSourceProgress.vue` 无手动去 class 的旁路。
- 旧标题可点：e2e `task-scroll-edge.spec.js:82-86` 断言 `not.toHaveClass(/sv-hidden/)` ＋ `pointer-events:auto`，并真的点击重开 Y；本条在 152 passed 内执行。
- 单测 `E04 取值函数变空：解除旧监听并清除隐藏态` 4/4 绿（监听数归 0、旧容器再滚不影响）。

**但**该用例最后一步「再上滑不得重新藏起来」是空转（见阻断 M3M4-FR4-E02），不影响 E04 本条关闭，影响的是 E03 的浏览器覆盖。

### 2.5 E05（删不可达分支）——**关闭**

**静态论证**：

- `counters.js:35-40`：`bySource` 由 `works` 建键，`sources[source]` 对 `works` 中出现的每个 source 都已创建；
- `counters.js:54-58`：`byWork` 由**同一** `works` 建；`:70` `workSources` 只从各 work 的 rows 取 source；
- `:73` `unverifiableSources` 只从 `workSources` 加入 ⇒ 其元素必然 ∈ `bySource` 键集 ⇒ `sources[src]` 必存在，`if (sources[src] == null) continue` 确实不可达，删除正确。
- 旁证 `:93` `sources[source].newPages = n` 也安全：settlement 的 `pages[].source` 只取该 work 的 rows/ownRows 的 source（`settlement.js:44/64-81`），同样 ∈ `sources` 键集。

**运行证据**：真库真准入/结算链复跑，删除前后逐字一致：

```text
$ node artifacts/B04/evidence/m3m4-srfix-r5-probe.mjs
METRICS_SOURCES {"P":{...,"completeWorks":null,...},"Y":{...,"completeWorks":1,...}}
WORK_COUNTS {"completeWorks":null,"partialWorks":null} newPages=null unknown=1   EXIT=0
```

与报告 `BEFORE/AFTER IDENTICAL=yes` 一致（该探针注释把 P/Y 的「可核实/不可核实」写反了，数据本身没错，见 O5）。**关闭。**

---

## ③ 前三轮已判面的回归抽查

| 已判面 | 本轮复核 | 结论 |
|---|---|---|
| r1 `M3M4-FR-E01`（空态断言无承接） | `port-monitor.spec.js:147-149` 仍在真实服务用例里、无分支；文案 `本次运行暂无已记录事件`；152 passed 内含 | 仍关闭 |
| r1 `M3M4-FR-E02`（seq 282 程序重启无证据） | `node --test tests/integration/crawl/ui-prefs-restart.test.js` → `1 pass / 0 fail`（两次 spawn、不同 PID、同 data dir、null 对照） | 仍关闭 |
| r1 `M3M4-FR-E03`（无调用方 `FIXTURE` 导出） | `grep -rn FIXTURE src tests tools` → 0 命中 | 仍关闭 |
| r2 `FR2-E01`（空态断言迁移） | 同第一行，断言在真实服务用例尾部、无 `if/else` | 仍关闭 |
| r2 `FR2-E02`（三行死指针） | `grep -o "221/233 详情[^」]*" fill.json` → 1 条 unit 名 + 3 条现名；`port-card-states.spec.js:68` 命中 1 次；旧名 0 命中 | 仍关闭 |

另抽查本轮改动未放宽既有约束：

- `port-card-states.spec.js:85` 仍是严格 `toBeGreaterThan`，未改 `>=`；
- `grep "^export"` 两处新测试无新增导出；`scroll-visibility.js` 仅导出指令本体；
- `_task-payload.js` 的 6 个 lastRound 字段都能由 `task-view.js:126-134` 产出（不再有生产产不出的值）；
- `rule-table.md` 与 `fill.json` 一致（导出器重生成字节相同）。

---

## ④ 新发现缺陷（阻断）

### M3M4-FR4-E01 · E03 未实质关闭：切来源后首次上滑仍会隐藏当前来源标题（基线采样时点过早）

- **现象**：右栏已在 300 时点开 P；指令 attach 读到的 `scrollTop` 是 patch 中途的 50，基线记为 50；patch 完成后用户仍在 300；第一次上滑到 240 被判成下滑，P 标题被加 `sv-hidden`。
- **复现**：见 §2.3 的探针（临时 spec：wheel 下滚 → 鼠标坐标点 `task-source-head-P`（目标在视口内）→ wheel 上滚 60）；关键输出 `DIR_ATTACH task-source-head-P top=50 baseline=50`、`DIR_SCROLL task-source-head-P top=240 prev=50`、`W3 … "p":true`。
- **文件:行**：`src/web/shell/scroll-visibility.js:46-52`；被推翻的声明在 `tests/e2e/dashboard/task-scroll-edge.spec.js:4-5`（「应用内今日没有『容器已滚动后才挂接』的可达路径」）。
- **违反**：第 1 项（落地须有可运行证据；现状是真实路径行为错误、且报告以「路径不可达」为由只给单测）。
- **为什么阻断**：这是二审 E03 点名义务（「当前来源标题可在右栏已经滚动后才进入监听状态」）的真实浏览器路径；用户可见后果是「上滑反而隐藏」，且现有 152 passed 完全覆盖不到。
- **最小修法**：attach 时不同步采基线，改为 DOM 更新结束后再采（`queueMicrotask`/`setTimeout(0)`/`nextTick`，并校验 `state.container === container`）；在 `task-scroll-edge.spec.js` 增加一条「300 处切 P → 上滑 60 → P 标题无 `sv-hidden`」的用例，现码必红。

### M3M4-FR4-E02 · E04 用例末步空转：「再上滑不得重新隐藏」没有发生任何上滑

- **现象**：`task-scroll-edge.spec.js:87-90` 在上一步点开 Y 之后，右栏 `scrollTop` 已是 0；`top - 40 = -40` 赋给 `scrollTop` 被钳为 0，位置未变、不触发滚动，最后一条断言恒真。
- **复现**（复刻该用例序列并打印）：
  ```text
  Q3_TOP_BEFORE_UP 0
  Q4_TOP_AFTER_UP 0
  Q5_Y_HIDDEN false
  ```
  即 `scrollTo(page,'task-detail-scroll',-40)` 是 no-op；`expect(...).not.toHaveClass(/sv-hidden/)` 不可能失败。
- **文件:行**：`tests/e2e/dashboard/task-scroll-edge.spec.js:87-90`。
- **违反**：第 1 项（把不能执行的断言当证据）。
- **为什么阻断**：这条断言是 E03/E04 在浏览器侧唯一的「上滑不隐藏」证据；它空转，等于 E03 的浏览器覆盖为零（正是 FR4-E01 未被发现的原因）。
- **最小修法**：先构造非零位置再上滑，并加前置守卫，例如
  ```js
  await scrollTo(page, 'task-detail-scroll', 200);
  await expect(page.getByTestId('task-source-head-Y')).toHaveClass(/sv-hidden/);
  const top = await scrollTopOf(page, 'task-detail-scroll');
  expect(top).toBeGreaterThan(40);
  await scrollTo(page, 'task-detail-scroll', top - 40);
  await expect(page.getByTestId('task-source-head-Y')).not.toHaveClass(/sv-hidden/);
  ```

### M3M4-FR4-E03 · `fill.json` seq 315 证据表述与实产不符（两处）

- **现象**：seq 315 的 `plan` 写「**反例断言详情无该行**」，`ev` 写「`task-routes-round.test.js:61` …（`:72` **键集只含** completeWorks/partialWorks/pendingPages）」。实际：
  ```text
  $ grep -n "去重" tests/e2e/dashboard/task-page.spec.js      → 0 命中
  $ sed -n '188,193p' tests/e2e/dashboard/task-page.spec.js   → 仅 toHaveCount(6) + 3 个 toContainText
  $ sed -n '72,79p' tests/integration/crawl/task-routes-round.test.js
      for (const key of ['completeWorks','partialWorks','pendingPages']) assert.ok(key in p, ...)
      assert.equal(p.checked, 1);
  ```
  即：既没有「无该行」的反例断言（6 行断言挡不住「用『去重』替换掉未被断言的 3 个标签之一」），也没有「键集只含」的断言（只验 3 个键存在，`checked` 同在）。
- **文件:行**：`artifacts/B04/fill.json`（rows.315.plan / rows.315.ev）、`tests/e2e/dashboard/task-page.spec.js:188-193`、`tests/integration/crawl/task-routes-round.test.js:72-79`。
- **违反**：第 1 项（「已实现」须附**真实存在且能跑**的断言；此处把断言能力写大了）。
- **为什么阻断**：E01 的「删净」在账目里的可机检证据就是这两句；它们不成立时，账目回到了「靠人 grep」的状态，而二审 r2 正是以此类问题判过 FAIL。
- **最小修法**（二者取其一，推荐前者）：
  1. `task-page.spec.js` 追加 `await expect(page.getByTestId('task-last-round-detail')).not.toContainText('去重');`，并把 6 个标签逐个断言；`task-routes-round.test.js` 追加 `assert.deepEqual(Object.keys(p).sort(), ['checked','completeWorks','newPages','newCount','partialWorks','pendingPages'].sort())`；
  2. 或把 `fill.json` 两处改为实际断言（「6 行计数 + 3 标签存在 + 无 deduped 键（grep）」），并说明不是反例断言。
  改完重跑 `node tools/export-batch-table.mjs B04` 与 `verify-batch-table.mjs B04`。

---

## ⑤ 五项逐条表态

1. **功能完整 —— 不通过。** 5 条整改中 E01/E02/E04/E05 经本人实跑关闭；E03 在真实浏览器路径仍错（M3M4-FR4-E01），E04 的浏览器末步空转（FR4-E02），E01 的账目证据写大了（FR4-E03）。gate 全绿不改变上述三点。
2. **模块化 —— 通过。** 新增两件都是测试（4062／5036 B），无新层、无新命名空间；`SIZE_OVER_20000=0`；领域语义仍可用 `node --test` 脱离 UI 验证；最大源文件 `repository.js` 19946 B 未动。
3. **禁止补丁套补丁 —— 通过。** E01 从生产处 `counters.metricsFor` 删字段并同步下游，不是加「未知」占位；E05 删死分支而非注释保留；E02 复用 `TaskGroups.visibleTasks`，未新增「当前列表」状态；E04 只在指令内清态，`TaskSourceProgress.vue` 无第二套显隐实现。
4. **禁止给不存在的东西加判定 —— 通过。** 删的是零测量事实的派生量与不可达分支；未新增无调用方公开面（新增导出 0）；`verify-readers` 798 与 r4 同数。保留意见：FR4-E03 属「证据写得比断言大」，不是新增判定。
5. **必须留下良好的修改空间 —— 通过（一处事实一处表示）。** 详情字段清单只在 `labels.js:301`；渲染列表只有 `TaskGroups.visibleTasks`；方向采样只有 `tops: Map`；隐藏态只有 `HIDDEN_CLASS` 一处清。E01 横跨 7 文件但都是同一字段的删除，无一处需要再解释另一处。**但**报告「TaskLastRound.vue:42 注释已改」与实际不符（见 O3），属表述层不同步，不据此判失格。

---

## ⑥ 未验证项与观察项（分列）

### 未验证项（不据此判 PASS/FAIL）

- U1：未逐条展开 `evidence/m3m4-srfix-r5-e2e.txt` 的 152 条用例名，只核末行 `152 passed (2.0m)` 与本人重跑一致。
- U2：未在 POSIX 复跑 `SIGTERM` 分支（沿用 r2 的 U-3；Windows 下 `signalCode` 可能为 null，用例已用 `exitCode || signalCode`）。
- U3：未跑 `python -B …/核查R275.py`（本轮对象不含需求包完整性）。
- U4：鼠标坐标探针在打印 `T5_TOP_AFTER_UP 240` 后触发 `FATAL ERROR: Zone Allocation failed`（已知 7-worker/V8 OOM 类环境噪音）；`hidden=true` 的类读取取自同路径滚轮版 `W3`，两版方向判定日志一致。
- U5：未核 `fill.json` 315 行以外各行的 `ev` 用例名是否逐条可解析（只核了 221/225/233/282/315）。

### 观察项（不阻断）

- **O1 · 交接时仓库处于前席反例态**（`scroll-visibility.js` 基线行被删、`task-scroll-edge.spec.js` 多 3 个 PROBE 用例）。已按 `/tmp/sv2.bak`、`/tmp/tse.bak` 逐字还原并给出哈希；建议席位退出前强制执行「还原 + 复算候选」。
- **O2 · r5 报告 §0 说「脚本清单固定 72 名」已过期**：`D:/tmp/srfixhash2.cjs` 现为 74 名（含两件新测试），总量 74/564996 与报告一致，只是描述陈旧。
- **O3 · 报告称改了 `TaskLastRound.vue:42` 注释（「整轮可信去重汇总」→「整轮可信汇总」），实际未改**：文件 5812 B／`e7fd4336…` 与报告清单同值，`:42` 仍是「整轮可信去重汇总」。该注释本身对 G-CAND-255/334 是正确的，属报告与实产的表述不同步，无功能影响。
- **O4 · 窄屏详情态 `$refs.groups` 不存在**：`rendered=0`，`pending.left` 会留到下次刷新；但该态下 `saveScroll` 存的是 0，应用后无位移，不构成用户可见缺陷。宽屏与窄屏列表态 ref 必在。
- **O5 · E05 探针注释把 P/Y 写反**：注释说「P 两页、Y 无页事实」，实测输出是 P 不可核实（全 null）、Y 可核实（单页分支）；数据与代码一致，只有注释错。
- **O6 · `task-page.spec.js` 已 19241 B**（余 759 B）：下一次新增断言前应评估拆分。
- **O7 · `artifacts/B03/screenshots/zz-dbg/`（2026-11-11 17:58，untracked）仍在**：非本轮产物、不在候选内，建议主控决定是否清理。
- **O8 · e2e 副作用**：全量跑会按 `proof.js` 约定重写 `artifacts/B03/screenshots/**`；候选哈希不受影响（已逐文件核 74 件）。本人探针新增的 `zz-r4-probe` 目录已删。
- **O9 · 表格确定性**：`rule-table.md` 重导出前后同哈希 `8e24335e…`，无手改。

---

## 结论

r5 的 5 条里，E01（删不可测字段）、E02（复用子组件渲染列表）、E04（单点清隐藏态）、E05（删不可达分支）经本人实跑与反例确认成立；gate 七项数字全部复现。**E03 不成立**：基线在 DOM patch 中途采样，切来源后第一次上滑仍隐藏当前来源标题，而「浏览器路径不可达」的论证被真实点击探针推翻。另外 E04 用例末步因 `scrollTop=0` 而对 `-40` 赋值成为空转，「再上滑不隐藏」这条证据从未执行；`fill.json` seq 315 又把两条不存在的断言写成证据。三项均违反第 1 项，判 FAIL。

FINAL: FAIL/3
