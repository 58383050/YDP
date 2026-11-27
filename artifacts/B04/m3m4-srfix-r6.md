# B04 · M3+M4 整改 r6 —— 收口施工一审 r4 的 3 条阻断（接手半成品）

判据 = 项目最高要求（AGENTS.md 原文，五项，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：`artifacts/B04/m3m4-fix-review-r4.md`（施工一审 r4，`FINAL: FAIL/3`，M3M4-FR4-E01/E02/E03）。本轮只做这 3 条 + 前席未完成的记账与报告。

---

## 0. 交接状态与基线

- 接手对象：前席 `r275-b04-m3m4fix2`（intl4）在 16:04 被主控中断时，**三条阻断在代码层已改完并跑出改前反例**，但 `artifacts/B04/m3m4-srfix-r6.md` 尚未存在，记账与报告未完成。工作树是他的成品：**未回退、未重写他的实现、未 `git stash`、未 `git add/commit`**。
- 本轮定位：**核验三条真关闭 + 补齐 E03 记账 + 清理残留 + 全量复跑 + 出报告**。不改产品代码（三条的代码修法已由前席落地，本轮核验其正确性；唯一写操作是 `fill.json` 记账措辞、证据文件、本报告）。
- 开工基线（本人实跑）：`TOTAL_BYTES=566005 FILES=74 MISSING=0`，与派单声明一致，无中断残留差异。
- 收尾候选（本人实跑，见 §5）：`TOTAL_BYTES=566005 FILES=74 MISSING=0`，**与开工基线逐字一致**。原因：本轮全部写操作都在 `artifacts/`（记账 `fill.json`／`rule-table.md`、证据 `*.txt`、本报告），不在 `D:/tmp/srfixhash2.cjs:4-79` 的 74 名固定清单内；且本轮**未造任何临时文件/反例态**（未临时改产品代码、未插桩、未建探针），故无需逐字还原。

### 0.1 与派单快照的差异（如实登记，不采信上表）

| 派单描述 | 本人实跑／实读 | 处置 |
|---|---|---|
| 单元「4 项必须全绿」 | `tests 5 / pass 5 / fail 0`（`tests/unit/web/scroll-visibility.test.js:49/68/85/106/126` 共 5 个 test；r6 新增 `:68`「E03 基线采于 DOM 更新结束后」） | 按 **5 项**登记 |
| 目标 spec「5 个用例全绿」 | `Running 4 tests using 1 worker … 4 passed (4.5s)`（`task-scroll-edge.spec.js` 3 个 + `task-last-round.spec.js` 1 个） | 按 **4 项**登记 |
| `task-last-round.spec.js:188` 详情 6 行 ＋ 3 个 `toContainText` | 该文件现 **47 行**（B04 按功能边界从 `task-page.spec.js` 拆出）：`toHaveCount(6)` 在 `:27`、6 个标签逐个 `toContainText` 在 `:28—30`、`not.toContainText('去重')`／`('待核实作品')` 在 `:32/:34` | 记账按**真实行号**填 |
| `task-routes-round.test.js:72-79` 7 键 / `:80-82` 三 null | `assert.deepEqual` 在 `:74—77`、三指标 `null` 在 `:79—81`、`'unknownWorks' in p === false` 在 `:83` | 记账按**真实行号**填 |
| 候选名数（O2） | 直接贴 `srfixhash2.cjs` 实跑输出 `TOTAL_BYTES=566005 FILES=74 MISSING=0` | 不复述「72 名」等旧名数，合规 |

派单中的 `:188`／`:72-79`／`:80-82` 属**拆分前旧快照行号**：r4 一审时 `task-page.spec.js` 为 19241 B、`toHaveCount(6)` 在 `:188`；r6 把成果区按功能边界拆成 `task-last-round.spec.js`（47 行）后 `task-page.spec.js` 变为 16895 B。本轮按工作树现状校正指针（选项 A 的「真实指针」要求），不照抄已不存在的行号。

---

## 1. 三条逐条判定

### FR4-E01 · E03 基线采样时点过早（切来源后首次上滑仍隐藏当前来源标题）

**阻断要点**（`m3m4-fix-review-r4.md:257-264`）：右栏已在 300 处点开 P 时，`attach` 发生在同一次 DOM patch 中途，此刻 `scrollTop` 被瞬时钳到 **50**，patch 完成后用户仍在 **300**；基线采成 50，用户第一次真实上滑（300→240）被判成「240 > 50 = 下滑」，P 标题被加 `sv-hidden`，违反 seq 275/287/290「一向上滚动立即重现」。r4 判定旧报告「浏览器路径不可达」的论证被真实点击探针推翻。

**改法（`文件:行`）**：`src/web/shell/scroll-visibility.js:50-57`

```js
// :54  基线不在 attach 当帧同步采，改到本次 DOM 更新结束后（微任务晚于整轮 patch 刷新）
queueMicrotask(() => {
  if (state.container !== container) return;                       // :55 容器身份守卫
  state.tops.set(container.scrollSource ?? container, container.scrollTop); // :56 采稳定后的真实位置
});
```

- 方向判定 `:28-30` **一字未改**：`top<=0` 显示；`top>prev`（含 `prev == null`）隐藏；`top<prev` 立即显示；键仍为 `container.scrollSource ?? container`（E10 跨容器不互扰）。
- `attach` 的 `:46-49` 只在换容器时 `detach` + 重新挂监听 + 记 `state.container`；`detach`（`:61-64`）把 `state.container` 置 null，故 `:55` 守卫能挡住「采集时才被换掉／已 detach」的脏基线。
- 全文 84 行，仅 `bind` / `attach` / `detach` / 导出 `scrollVisibility` 一个职责，无第二套显隐实现；**没有**「首次采样跳过方向判定」这类回避式写法（详见 §2）。

**反例实跑（改前／改后）**：

- 改前（前席留证，已核为改前态，本轮不重造反例态）：
  - `evidence/m3m4-srfix-r6-counter-e01-unit.txt`：`ℹ tests 5 / pass 4 / fail 1`，E03 红在 `tests/unit/web/scroll-visibility.test.js:82`「钳位值 50 不得成为基线（否则 240 > 50 被判下滑）」，`true !== false`。
  - `evidence/m3m4-srfix-r6-counter-e01-e2e.txt`：`Running 3 tests … 2 passed, 1 failed`，`task-scroll-edge.spec.js:97` 新用例红：`Expected pattern: not /sv-hidden/`，`Received string: "tsp__head sv-hidden"`。
- 改后（**本人实跑**）：
  - `node --test tests/unit/web/scroll-visibility.test.js` → `tests 5 / pass 5 / fail 0`（`m3m4-srfix-r6-unit.txt`）。
  - 浏览器路径真跑 Playwright：`npm.cmd run build`（EXIT=0）后 `node node_modules/@playwright/test/cli.js test tests/e2e/dashboard/task-scroll-edge.spec.js tests/e2e/dashboard/task-last-round.spec.js --workers=1` → `4 passed (4.5s)`，含 `:97`「275/290 E03 右栏已滚动时切换来源，第一次上滑不隐藏当前来源标题」（`m3m4-srfix-r6-e2e-target.txt`）。
  - 全量 Playwright `153 passed (2.1m)`（`m3m4-srfix-r6-e2e-full.txt`）。

**只动该职责的核验**：`git --no-pager diff -- src/web/shell/scroll-visibility.js` 输出为**空**——该文件在 `git status --short` 中是 `?? src/web/shell/scroll-visibility.js`（untracked 新文件），`diff` 只对已跟踪文件生效，不能用空 diff 冒充「未改动」。改用 r5→r6 逐文件哈希清单对比（见 §3）：74 名中仅 5 个文件字节变化，全部落在三条修法范围，其余 69 个（含全部 `src/server`、其它 `src/web`、`tools/verify-readers.mjs`）与 r5 逐字一致。

**状态：closed**。

---

### FR4-E02 · E04 用例末步空转（「再上滑不得重新隐藏」从未执行）

**阻断要点**（`m3m4-fix-review-r4.md:266-287`）：`task-scroll-edge.spec.js:87-90` 在上一步点开 Y 后右栏 `scrollTop` 已是 0，`top - 40 = -40` 赋给 `scrollTop` 被钳为 0，位置未变、不触发滚动，最后一条 `not.toHaveClass(/sv-hidden/)` **恒真**；这是 E03/E04 在浏览器侧唯一的「上滑不隐藏」证据，等于覆盖为零。

**改法（`文件:行`）**：`tests/e2e/dashboard/task-scroll-edge.spec.js:87-94` 与新增 `:97-112`

- `:88-94`：先 `scrollTo(..., 200)` → 断言 `sv-hidden` → `const top = await scrollTopOf(...)` + `expect(top).toBeGreaterThan(40)` 守卫 → `scrollTo(..., top - 40)` → `expect(...).toBe(top - 40)`（上滑**真发生**）→ `not.toHaveClass(/sv-hidden/)`。
- `:97-112`：新增「300 处切 P → `top > 60` 守卫 → 上滑 60 且断言 `scrollTop === top - 60` → P 标题不得 `sv-hidden`」，正是 FR4-E01 的浏览器可达路径。

**反例实跑（改前／改后）**：

- 改前（前席探针留证）：`evidence/m3m4-srfix-r6-counter-e02.txt` → `Q3_TOP_BEFORE_UP 0 Q4_TOP_AFTER_UP 0 Q5_Y_HIDDEN false SCROLL_MOVED false OLD_ASSERT_PASSES true`，证明旧末步是 no-op、断言不可能失败。
- 改后（**本人实跑**）：目标 spec `4 passed (4.5s)`，`m3m4-srfix-r6-e2e-target.txt` 中 `ok 3`（`:73` E04 用例，含守卫后的末步）与 `ok 4`（`:97` E01 新用例）均绿；全量 `153 passed`。

**状态：closed**。

---

### FR4-E03 · `fill.json` seq 315 证据表述与实产不符（两处）

**阻断要点**（`m3m4-fix-review-r4.md:289-306`）：seq `315`（`G-CAND-329`）的 `plan` 写「**反例断言详情无该行**」，`ev` 写「`task-routes-round.test.js:61` …（`:72` **键集只含** completeWorks/partialWorks/pendingPages）」。r4 实测：当时 `grep -n "去重" task-page.spec.js → 0 命中`，integration 只 `assert.ok(key in p)` 验 3 个键存在、`checked` 同在——既没有「无该行」反例断言，也没有「键集只含」断言，把断言能力写大了。

**代码层（前席 r6 已落地，本轮逐行核验）**：

- `tests/integration/crawl/task-routes-round.test.js:74-77`：`assert.deepEqual(Object.keys(p).sort(), ['checked','completeWorks','key','newCount','newPages','partialWorks','pendingPages'])` —— **7 键精确键集**（多一个/少一个/加回 `unknownWorks` 都红）；`:78` `assert.equal(p.checked, 1)`；`:79-81` 三指标 `assert.equal(..., null)`（`completeWorks/partialWorks/pendingPages`）；`:83` `assert.equal('unknownWorks' in p, false)`（G-CAND-217/D013 不得新增「总页数未知作品数」类指标）。
- `tests/e2e/dashboard/task-last-round.spec.js:27` `toHaveCount(6)`；`:28-30` 6 个标签逐个 `toContainText`（新增收录/实际检查/新收录图片页/完整收录作品/部分收录作品/待确认图片页）；`:32` `not.toContainText('去重')`；`:34` `not.toContainText('待核实作品')`。
- 即 r4 要求「补真断言」的代码部分前席已完成，且落在按功能边界拆出的独立文件里；**唯一未完成的是 `fill.json` 记账措辞**。

**本轮改法（选项 A，说明选哪个及理由）**：`artifacts/B04/fill.json:1081`（`plan`）与 `:1082`（`ev`），seq `315` / `G-CAND-329`，两处旧措辞改写为**真实指针与真实断言**，未写成没做的断言：

- `plan` 第 (3) 条：「反例断言详情无该行」→「**反例断言键集不含 unknownWorks 且三指标为 null**」（对应 `:74-77` 精确键集 + `:79-81` 三 null）。
- `ev`：`:188` 详情行／`:189—191`／`:72 键集只含 completeWorks/partialWorks/pendingPages` → `:27` `toHaveCount(6)`、`:28—30` 6 个标签逐个 `toContainText`、`:32/:34` 两个 `not.toContainText`、`:74—77` 7 键 `deepEqual`、`:79—81` 三指标 `null`、`:83` `'unknownWorks' in p === false`。`status` 仍为「已实现」，判定字段未动。

**为什么选 A 不选 B**：B 要求在 `task-page.spec.js`（现 16895 B）补 `not.toContainText('去重')` 等真断言再回填。但 `task-last-round.spec.js:27-34` 已有 6 行计数 + 6 标签逐个断言 + 两个否定断言，`task-routes-round.test.js:74-83` 已有 7 键 `deepEqual` + 3 null + `unknownWorks` 不存在——B 会在另一文件复制同一组断言，形成「同一事实两处表示」（第 5 项）与重复判定（第 3/4 项），且无任何功能收益。A 是唯一不制造重复实现的做法。

**导出/校验（本人实跑）**：

```
FILL_JSON_OK
node tools/export-batch-table.mjs B04  → B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md
node tools/verify-batch-table.mjs B04  → PASS T1…T7；统计：已实现 98 / 未实现 214 / 待依赖 3；PASS BATCH-TABLE B04
```

`rule-table.md` **未手改**，由导出器机械重生成；`:142`（seq 315 对应行）经复核含新措辞（`PLAN_NEW=true`、`EV_UNKNOWN=true`、`EV_DETAIL6=true`、`OLD_GONE=true`，且 EV 段含 `` `:74—77` 7 键 deepEqual ``、`EV_ALL_POINTERS=true`）。证据 `m3m4-srfix-r6-batch-table.txt`（其中一行 `EV_7KEY=false` 系本轮一次检查串漏写反引号所致，同文件已追加 `EV_7KEY_CORRECTED=true` 与说明，不是导出遗漏）。

**反例实跑（改前／改后）**：改前 = r4 一审实测「`grep 去重 → 0 命中`、integration 只验 3 键存在」；中间态 = 前席补齐代码断言但账目未同步（即阻断仍开）；改后 = 上述 `rule-table.md:142` 新措辞 + `export/verify` 双 PASS + 两条目标用例在 `4 passed`／`node --test` 全量内绿（E08 用例见 `m3m4-srfix-r6-node.txt`，`:17` 用例见 `m3m4-srfix-r6-e2e-target.txt`）。

**状态：closed**。

---

## 2. E01 的修法为何不是「首次采样跳过方向判定」这种回避（用户点名）

- **回避式写法会长这样**：在 `onScroll` 的方向判定里加一个「首次滚动不判方向 / 直接 return / 跳过这次比较」的分支，让第一次上滑无论基线对错都不隐藏。这是绕过已知脏基线的**旁路**（违反第 3 项），把「首次移动」这个真实事件从判定中豁免（等于给不存在的「方向不可判」加分支，违反第 4 项），且会连带让**首次下滑也不隐藏**（回归 seq 275「容器向下滚动时隐藏」）。方向语义被切成「首次 / 非首次」两套（违反第 5 项）。
- **本修法改的是基线数据的产生时点，不是判定逻辑**：`scroll-visibility.js:54-57` 把基线采集从 attach 同步帧（DOM patch 中途、内容高度变化致 `scrollTop` 被钳位）移到 `queueMicrotask`（本次 DOM 更新结束、位置稳定后），并用 `:55` `state.container !== container` 守卫防止容器被换掉/已 detach 时写脏基线。方向判定 `:28-30` **一字未改**，`prev == null` 时仍按 `top > prev` 正常判下行隐藏（`:29`），代码中不存在任何「跳过首次」豁免分支。
- **反例用例证成「判定真的按正确基线发生」，而非「不判」**：
  - 单测 `tests/unit/web/scroll-visibility.test.js:68-83`：patch 中途 `box.scrollTop = 50` → patch 完成置 `300` → 基线采于 `300` → `scrollTo(box, 240)` 断言**显示**。若只是「跳过首次判定」，该步会得到「不判」而不是「按 300 基线判上滑」；且同用例首例（`:49-66`）的首次下滑 `scrollTo(box, 300)` 仍必须**隐藏**，豁免写法会让这条红。
  - 浏览器用例 `task-scroll-edge.spec.js:97-112`：在 300 处切 P、`top > 60` 守卫、上滑 60 并断言 `scrollTop === top - 60`（滚动真发生），断言 P 标题**无** `sv-hidden`。这要求方向判定按正确基线得出「上滑→显示」，不是把第一次滚动整个跳过。
- **守卫本身是真实可达路径，不是「以后可能」的回退**：`:55` 的容器身份校验覆盖 `componentUpdated` 换容器（`:70-75`）与 E04 取值函数变空 `detach`（`:37-45`、单测 `:106-124`），是既有职责内的不变量保护，不是为假设场景加的兜底。
- 结论：修的是**根因（脏基线的来源）**，不是给判定加豁免；方向语义对所有移动一致，单一实现，无第二套。故同时满足第 3／4／5 项。

---

## 3. 核验方式与「只动该职责」（r5 → r6 逐文件哈希对比）

`D:/tmp/srfixhash2.cjs` 的 74 名固定清单，与 `m3m4-srfix-r5.md` §0 逐文件清单对比，r5（564996 B）→ r6（566005 B）仅 5 个文件变化，合计 **+1009 B**（与总量差一致）：

| 文件 | r5 | r6 | 归属 |
|---|---|---|---|
| `src/web/shell/scroll-visibility.js` | 3552 / `efb1cd0b` | **3963 / `9535bdd0`** | E01 基线时点 |
| `tests/unit/web/scroll-visibility.test.js` | 4062 / `2ae67866` | **5263 / `c64d912d`** | E01 单元反例（新增 `:68`） |
| `tests/e2e/dashboard/task-scroll-edge.spec.js` | 5036 / `353030a9` | **6575 / `6b602db8`** | E02 末步守卫 + E01 浏览器用例 |
| `tests/integration/crawl/task-routes-round.test.js` | 5142 / `725d410e` | **5346 / `aa4fead7`** | E03 真实断言 |
| `tests/e2e/dashboard/task-page.spec.js` | 19241 / `816f3bf2` | **16895 / `6a01d2d8`** | 按功能边界拆出成果区（新增 `task-last-round.spec.js`） |

其余 69 个文件（全部 `src/server/**`、其它 `src/web/**`、`tools/verify-readers.mjs` 等）哈希与 r5 逐字一致，**无夹带改动**。`src/web/dashboard/TaskLastRound.vue` 5812 / `e7fd4336` 与 r5 完全相同 → §4 O3 实据。

---

## 4. 清理残留与观察项

### 4.1 残留清理（本人执行）

- 删除 `artifacts/B04/evidence/_tmp-fixptr.mjs`、`_tmp-fixptr2.mjs`、`_tmp-fixptr3.mjs`（前席批量改指针的一次性脚本，不得留档）：`ls` 复核 `RESIDUE=0`。
- `tests/e2e/dashboard/zz-r6-probe.spec.js` 不存在（`PROBE_FILE=0`）；`Select-String -Path tests/e2e/dashboard/*.js -Pattern "PROBE|zz-r6"` → **`HITS=0`**（`m3m4-srfix-r6-probe-grep.txt`）。
- 本轮**未造任何临时文件/反例态**：没有临时改产品代码、没有插桩、没有探针；新增文件只有证据 `*.txt`、本报告，以及 `fill.json`／`rule-table.md` 的记账改写（均为交付物）。故收尾候选 = 开工基线，无需还原。
- 前席留证的四份 r6 文件 `m3m4-srfix-r6-counter-e01-unit.txt`、`-counter-e01-e2e.txt`、`-counter-e02.txt`、`-e2e-target.txt` **保留不动**，本轮仅作「改前态」引用；本轮实跑另落新证据文件，不拿旧文件冒充现状。

### 4.2 O3（撤销说法）

r5 报告 `m3m4-srfix-r5.md:132`（E01 改法表）与 §记账回填称 `TaskLastRound.vue:42` 注释由「整轮可信去重汇总」改为「整轮可信汇总」，**实际未改**：`src/web/dashboard/TaskLastRound.vue:42` 仍为 `<!-- 313/321：整轮可信去重汇总置于来源之后。 -->`，文件哈希 `e7fd4336` 与 r5 清单同值；r4 一审 §316/O3 已判为「表述层不同步，无功能影响」。**本 r6 报告撤销该说法，注释保持原状**。不真改的理由：该注释是模板说明、不承载功能断言，纯文字改动无功能收益且属内容层（按 §5 会触发重审链），不是本单三条阻断之一。

### 4.3 O2（合规）与延伸观察 O2'

候选一律直接贴 `srfixhash2.cjs` 实跑输出，未复述「72 名」等旧名数。**O2'（新登记，不阻断）**：`D:/tmp/srfixhash2.cjs:4-79` 的固定 74 名清单**不含** `tests/e2e/dashboard/task-last-round.spec.js`（r6 从 `task-page.spec.js` 按功能边界拆出的独立文件）。该文件真实存在且被 Playwright 执行（目标 spec `4 passed` 与全量 `153 passed` 均含其 `:17` 用例），但候选字节总量不含它。属脚本清单维护问题，不在本单改动范围；**不改脚本、不改候选定义**，登记待后续统一处理。

### 4.4 O5（按正确口径表述，不复用错误注释）

本人实跑 `node artifacts/B04/evidence/m3m4-srfix-r5-probe.mjs`（`m3m4-srfix-r6-e05-probe.txt`）：

```
METRICS_SOURCES {"P":{"checked":2,"retained":2,"completeWorks":null,"partialWorks":null,"pendingPages":null,"newPages":2},"Y":{"checked":1,"retained":1,"completeWorks":1,"partialWorks":0,"pendingPages":0,"newPages":1}}
```

⇒ **P 不可核实**（页全集不可核实，三指标全 `null`）／ **Y 可核实**（单图帖分支有真实计数）。`m3m4-srfix-r5-probe.mjs:2/43/51/53` 的注释「P 两页可核实／Y 无页事实」写反了（与 r4 一审 §232/O5 一致）：数据与代码一致，只有注释错。本 r6 **不引用该注释**，按上述实测口径表述，不改动探针文件；E05 关闭状态不受影响。

### 4.5 越出本单范围、不阻断的登记

`fill.json` 其它行（313/316/317/325/432 等）的 `ev` 仍含 `:180`／`:182—185`／`:195`／`:191` 及 `task-page.spec.js:179`／`:188` 一类拆分前旧指针，属同类「证据指针写大了」。本单按派单**只处理 seq 315**，未擅自改动其它行，建议后续统一校正；`verify-batch-table.mjs` 只保结构覆盖、不校验行号真实性，故不影响本批 gate。

---

## 5. 全量复跑（实际输出，全部本人实跑，不引用别人的旧文件）

| 口径 | 命令 | 实际输出 | 证据 |
|---|---|---|---|
| 单元（scroll-visibility） | `node --test tests/unit/web/scroll-visibility.test.js` | `tests 5 / pass 5 / fail 0`，EXIT=0 | `m3m4-srfix-r6-unit.txt` |
| 两个目标 spec（浏览器） | `npm.cmd run build; node node_modules/@playwright/test/cli.js test tests/e2e/dashboard/task-scroll-edge.spec.js tests/e2e/dashboard/task-last-round.spec.js --workers=1`（PowerShell） | build EXIT=0（`✓ built in 14.36s`）；`Running 4 tests using 1 worker` → `4 passed (4.5s)`；`PLAYWRIGHT_EXIT=0` | `m3m4-srfix-r6-e2e-target.txt` |
| `node --test` 全量 | `node --test` | `tests 818 / pass 817 / fail 0 / cancelled 0 / skipped 1 / todo 0`，`duration_ms 14421.7`，EXIT=0 | `m3m4-srfix-r6-node.txt` |
| Playwright 全量 | `npm.cmd run build; node node_modules/@playwright/test/cli.js test --workers=1`（PowerShell） | `BUILD_EXIT=0`；`153 passed (2.1m)`；`PLAYWRIGHT_EXIT=0` | `m3m4-srfix-r6-e2e-full.txt` |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 }` | `SIZE_OVER_20000=0` | `m3m4-srfix-r6-size.txt` |
| 分批计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，EXIT=0 | `m3m4-srfix-r6-verifiers.txt` |
| 计划表 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，EXIT=0 | 同上 |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=798`，EXIT=0 | 同上 |
| 批次表校验 | `node tools/verify-batch-table.mjs B04` | `PASS T1…T7`；`统计：已实现 98 / 未实现 214 / 待依赖 3`；`PASS BATCH-TABLE B04` | 同上 |
| 批次表导出/校验 | `node tools/export-batch-table.mjs B04` + `verify-batch-table.mjs B04` | `FILL_JSON_OK`；`315 条，已判定 315，未判定 0`；`PASS BATCH-TABLE B04`；`rule-table.md:142` 新措辞复核全 true | `m3m4-srfix-r6-batch-table.txt` |
| 探针扫描 | `Select-String -Path tests/e2e/dashboard/*.js -Pattern "PROBE\|zz-r6"` | `HITS=0` | `m3m4-srfix-r6-probe-grep.txt` |
| E05 探针（O5 实据） | `node artifacts/B04/evidence/m3m4-srfix-r5-probe.mjs` | `METRICS_SOURCES` P 三 `null` / Y 有值，EXIT=0 | `m3m4-srfix-r6-e05-probe.txt` |
| 收尾候选 | `node D:/tmp/srfixhash2.cjs \| tail -1` | `TOTAL_BYTES=566005 FILES=74 MISSING=0` | `m3m4-srfix-r6-candidate.txt` |

计数解释：`node --test` 818 = r5 的 817 + r6 新增 1 条单元用例（`scroll-visibility.test.js:68`）；e2e 153 = r5 的 152 + r6 新增 1 条浏览器用例（`task-scroll-edge.spec.js:97`）。均为**本次单次实跑**计数，非拼接。

### 环境噪音（如实登记，不当产品缺陷）

1. **Git Bash 直跑 Playwright 的 webServer PATH 问题**：本轮浏览器路径一律在 `npm.cmd run build` 之后用 **PowerShell** 跑，未复现。
2. **只读沙箱 `EPERM`**：本轮 E05 探针、全量 `node --test`、全量 Playwright 在正常权限下均 EXIT=0，未复现（r4 二审的 `mkdtemp` 被拒属其沙箱）。
3. **默认 7 worker V8 OOM**：全程 `--workers=1`，未复现。
4. **Sass deprecation warnings**：`vite build` 因 Vuetify 2.7 的 `@import`／`map-get`／legacy JS API 在 stderr 输出海量告警（首轮证据文件因此膨胀到 1.3 MB，已丢弃重写），属依赖告警，build EXIT=0；交付证据只保留 build 关键行。
5. **PowerShell 5.1 `2>&1`**：会把 native stderr 包成 `NativeCommandError`（`npm.cmd : DEPRECATION WARNING …`），不是失败——`BUILD_EXIT=0`／`PLAYWRIGHT_EXIT=0` 为准；证据用 `[Console]::OutputEncoding=[Text.Encoding]::UTF8` + `Out-File -Encoding utf8` 写 UTF-8。
6. **`HANDOFF.md` 的 `M` 状态为接手前既有**：首次 `git status --short` 即为 `M HANDOFF.md`，`git diff --stat` 前后同为 `78 行改动（75 insertions / 3 deletions）`；本轮未写入、未修改，符合「不得动 HANDOFF.md」。

---

## 6. 交付约束自查

- 未 `git add/commit`（工作树保持未提交态）；未修改任何 `*-review-r*.md`；未动 `HANDOFF.md`；未 `git stash`、未回退前席实现、未改前席留证文件。
- 报告 `artifacts/B04/m3m4-srfix-r6.md` 为本轮新建；证据 `artifacts/B04/evidence/m3m4-srfix-r6-*.txt`（`unit` / `e2e-target` / `node` / `e2e-full` / `size` / `verifiers` / `batch-table` / `probe-grep` / `e05-probe` / `candidate`），覆盖派单要求的单元、两个目标 spec、`node --test`、Playwright 全量、体积、四校验器、批次表导出/校验。
- 唯一的产品侧文件改动为零：三条阻断的代码修法全部沿用前席成品，本轮只做核验；记账改动仅 `fill.json:1081/1082`，`rule-table.md` 由导出器机械重生成。

---

## 7. 五项逐条表态（每项改法自证不违反第 2—5 项）

1. **功能完整 —— 满足。** 三条阻断各有可运行证据：E01 单元 5/5 + 目标 spec 4/4 + 全量 153 passed（改前红 / 改后绿对照，浏览器路径真跑 Playwright）；E02 改前探针 `OLD_ASSERT_PASSES true` 证旧末步空转、改后守卫使上滑真发生且断言绿；E03 代码断言真实存在（7 键 `deepEqual`、3 指标 `null`、`unknownWorks` 键不存在、6 行计数 + 2 个否定断言），`fill.json` 按真实指针回填、导出/校验双 PASS、`rule-table.md:142` 随之更新。gate 全绿：`node --test` fail 0、`>20000 B` count=0、四校验器 PASS、批次表 PASS。未丢 seq：本轮无新增/删除 seq 义务，只回填 seq 315 证据指针（`status` 仍「已实现」）。改法自证：E03 改写只动 `rows.315.plan/ev` 两个字符串，不动 `status`／判定字段／产品代码，`rule-table.md` 不手改。
2. **模块化 —— 满足。** 本轮未新增层、命名空间或产品职责；`scroll-visibility.js` 3963 B 仍是滚动显隐唯一实现（84 行，`bind/attach/detach` 单一职责），领域语义可脱离 UI 由 `node --test` 验证；`SIZE_OVER_20000=0`；`task-last-round.spec.js` 是既有按功能边界拆分，非本轮新造层。改法自证：E01 只在 `attach` 内移动基线采集时点，未把方向判定拆到第二处；E03 记账改写不触碰 UI/领域层。
3. **禁止补丁套补丁 —— 满足。** E01 改的是基线产生时点（根因），不是加「首次跳过」豁免、不是旁路、不是后置迁移；E02 是让断言真正执行，不是给恒真断言加注释；E03 是把账目写回真实断言，不是新增断言副本。同一业务规则仍只有一个权威实现：方向判定只在 `scroll-visibility.js:28-30`，来源详情键集由 `task-routes-round.test.js:74-77` 单一断言固定。改法自证：选 A 而非 B，正是为避免把同一组断言复制到 `task-page.spec.js` 形成第二套。
4. **禁止给不存在的东西加判定、校验 —— 满足，且 E01 正面规避了这一点。** 未加「首次移动不判方向」的豁免/不可达分支；`:55` 容器身份守卫是真实可达路径（换容器 + E04 detach，单测 `:106-124` 覆盖），不是为「以后可能」写的回退；E03 所选 A 不新增任何断言、不写没做的断言；未新增无调用方公开面（`verify-readers` `PASS ZERO-READER keys=798`，与 r5 同数）。改法自证：§2 逐条论证了回避式写法会同时触犯第 3/4/5 项，本修法不成立。
5. **必须留下良好的修改空间 —— 满足。** 一处事实一处表示：方向采样 `tops: Map` 一处、隐藏态 `HIDDEN_CLASS` 一处、详情字段清单 `labels.js:301` 一处、seq 315 的证据事实只在 `fill.json:1081/1082`（`rule-table.md` 为机械导出，不手改）。E03 记账改写只涉两个字符串，牵涉面 = `fill.json` → 导出器 → `rule-table.md`，无跨产品代码波及；E01 改法未引入「首次/非首次」两套方向语义。改法自证：所有改法均为单点、可回读、无重复表示。

---

M3M4 SR-FIX R6 DONE closed=3/3

收尾候选哈希：`TOTAL_BYTES=566005 FILES=74 MISSING=0`（`FILES=74`，`TOTAL_BYTES=566005`，与开工基线一致）
