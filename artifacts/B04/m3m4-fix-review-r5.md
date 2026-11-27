# B04 · M3+M4 整改 r6 —— 施工一审 r5（新席接手，只读仓库）

判据 = 项目最高要求（AGENTS.md 原文，五项，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**。超限只能按功能边界拆分；禁止压缩、代码生成绕过。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 0. 身份、边界与交接

- 本席＝**一审 r5**，接手原席位 intl2（其一审 r4 因 DS 额度耗尽 429 无法续审，按协作规则整段移交，本席从本轮起固定跑满剩余轮次）。
- **只读仓库**：本轮只跑了 `node` / `npx` 无关命令、`git status|diff|log` 无关命令、读文件；唯一写入＝本报告 `artifacts/B04/m3m4-fix-review-r5.md`。未改 `src/`、`tests/`、`tools/`、其它 artifacts；未 `git add/commit/stash/checkout`；未派 agent。为独立复现 E01 改前红，在**仓库外** `D:/tmp/` 建过 1 个内存模拟脚本，已删除（`TEMP_SCRIPT_REMOVED=yes`），复核候选哈希不变。
- 审核对象：`artifacts/B04/m3m4-srfix-r6.md`（收口一审 r4 的 3 条阻断）与 `artifacts/B04/evidence/m3m4-srfix-r6-*.txt`。改前红＝`counter-e01-unit` / `counter-e01-e2e` / `counter-e02`；改后绿＝`unit` / `e2e-target` / `node` / `e2e-full` / `size` / `verifiers` / `batch-table` / `probe-grep` / `e05-probe` / `candidate`。
- **不覆盖 r1—r4**：写报告前实查 `ls artifacts/B04/m3m4-fix-review-r*.md` 只列 r1/r2/r3/r4，r5 为本轮新建。

### 0.1 前四轮结论核实（自己读报告，不采信派单表）

| 轮 | 报告末行（实读） | 阻断编号（实读） |
|---|---|---|
| r1 | `FINAL: FAIL/3`（`:160`） | `M3M4-FR-E01` 倒序断言永不执行、`-E02` 282 程序重启无运行证据、`-E03` `_task-payload.js` 无调用方死导出 |
| r2 | `FINAL: FAIL/2`（`:246`） | `M3M4-FR2-E01` 删 `if/else` 时把「无事件→空态」断言一并删掉未承接、`FR2-E02` `fill.json` 三行死指针 |
| r3 | `FINAL: PASS/0`（`:280`） | r2 两条关闭 |
| r4 | `FINAL: FAIL/3`（`:348`） | `M3M4-FR4-E01` 基线采样时点过早、`FR4-E02` E04 末步空转、`FR4-E03` seq 315 账目写大 |

**「是不是同一问题第 N 次表面关闭」的判定**：r1—r3 的阻断是「倒序断言 / 重启证据 / 死导出 / 空态承接 / 死指针」，r4 的三条是「基线时点 / 末步空转 / seq 315 账目」，**不是同一编号、同一问题**；但四轮反复出现的是**同一模式**——「gate 全绿，却有断言永不执行、证据指针失真、账目把断言能力写大」。r4 的三条正是用真实点击探针把这类「绿 gate 下的无效证据」重新挖出来（r4 `:40` `DIR_ATTACH top=50 baseline=50` → `:240 prev=50` 判下滑）。因此本轮不复述「全绿即关闭」，而是逐条核**新用例在旧实现下是否真会红**、账目指针是否逐字对得上实产。结论见 §2：三条均为**真关闭**，非表面关闭。

---

## 1. ① 候选前后哈希与 gate 实跑输出（全部本人实跑）

### 1.1 候选哈希

| 时点 | 命令 | 实际输出 |
|---|---|---|
| 派单声明 / 开工基线 | `node D:/tmp/srfixhash2.cjs \| tail -1` | `TOTAL_BYTES=566005 FILES=74 MISSING=0` |
| 全部 gate 之后（收尾，本人末次实跑） | 同上 | `TOTAL_BYTES=566005 FILES=74 MISSING=0`（`HASH_EXIT=0`） |

前后一致，本轮审核**零产品代码写入**。附带 74 文件逐位对比 `m3m4-srfix-r5.md` §0 快照（本人现算 SHA-256 前 16 位）：

```
R5_FILES=74 SAME=69 CHANGED=5 MISSING=0 CUR_TOTAL=566005
  src/web/shell/scroll-visibility.js              3552 / efb1cd0bf5fb3ad7 -> 3963 / 9535bdd0aa89d4f3
  tests/e2e/dashboard/task-page.spec.js          19241 / 816f3bf211606449 -> 16895 / 6a01d2d887a44107
  tests/integration/crawl/task-routes-round.test.js  5142 / 725d410eb1ae45cc -> 5346 / aa4fead77728b1c1
  tests/unit/web/scroll-visibility.test.js        4062 / 2ae67866924fd5b5 -> 5263 / c64d912d8ef8a856
  tests/e2e/dashboard/task-scroll-edge.spec.js   5036 / 353030a9d8deb992 -> 6575 / 6b602db8a33cfef2
```

5 件恰为 r6 §3 声明范围；净 `+1009 B`（`411 -2346 +204 +1201 +1539 = 1009`），`564996 + 1009 = 566005` 自洽。其余 69 件（含全部 `src/server/**`、其它 `src/web/**`、`tools/verify-readers.mjs`）与 r5 逐字一致，**无夹带改动**。

### 1.2 gate 实跑（贴实际输出）

**① `node --test`（全量）**
```
ℹ tests 818
ℹ suites 0
ℹ pass 817
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 11433.7051
NODE_TEST_EXIT=0
```

**② `node node_modules/@playwright/test/cli.js test --workers=1`（全量，PowerShell）**

第 1 次实跑出现 1 例超时抖动（非断言失败、非三条目标 spec）：
```
  1) [chromium] tests\e2e\dashboard\task-scroll.spec.js:132:1 ... 274/E09 仅浏览左栏、未选任务 ...
    Test timeout of 30000ms exceeded.
  1 failed
  152 passed (2.5m)
PLAYWRIGHT_EXIT=1
```
隔离复跑该 spec 文件（`node node_modules/@playwright/test/cli.js test tests/e2e/dashboard/task-scroll.spec.js --workers=1`）：
```
  ok  7 [chromium] ... task-scroll.spec.js:132:1 ... (1.0s)
  10 passed (9.7s)
SPEC_EXIT=0
```
全量第 2 次复跑：
```
  ok 153 [chromium] ... smoke.spec.js:5:1 ... m0-smoke-empty-shell (318ms)
  153 passed (2.1m)
PLAYWRIGHT_EXIT=0
```
判为沙箱负载下的 30s 超时抖动（环境噪音），隔离与全量复跑均绿；**非产品缺陷**。r6 §5 的 `153 passed` 与最终复跑一致。

**③ 单文件体积（PowerShell）**
```
=== SIZE GATE raw (>20000B files) ===
（无输出）
=== SIZE_OVER_20000 ===
0
```

**④—⑦ 四条校验器**
```
=== verify-batch-plan ===      PASS V1–V7
=== verify-schedule ===        PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
=== verify-readers ===         PASS ZERO-READER keys=798
=== verify-batch-table B04 ===  PASS T4 原文逐字
                                PASS T5 状态与证据
                                PASS T6 fill 键集合 — 315 键全部命中
                                PASS T7 fill 行对齐 — 已填行 id 全部对齐
                                统计：已实现 98 / 未实现 214 / 待依赖 3
                                PASS BATCH-TABLE B04
```

**⑧ `node D:/tmp/srfixhash2.cjs | tail -1`**：`TOTAL_BYTES=566005 FILES=74 MISSING=0`

### 1.3 三条阻断相关的定向实跑（补强，非替代全量）

**单元 `node --test tests/unit/web/scroll-visibility.test.js`**
```
ℹ tests 5 / ℹ pass 5 / ℹ fail 0 / ℹ skipped 0 / ℹ duration_ms 145.8541
UNIT_EXIT=0
```
5 个用例名：`E03 首次移动与挂接基线比较`／`E03 基线采于 DOM 更新结束后：patch 中途的瞬时钳位不进基线`（r6 新增 `:68`）／`E10 跨容器`／`E04 取值函数变空`／`unbind 解除监听`。

**两个目标 spec（PowerShell，`--workers=1`）**
```
Running 4 tests using 1 worker
  ok 1 task-last-round.spec.js:17:1  313/315/316/317/321/322/325/432 最近一轮与整轮汇总 (836ms)
  ok 2 task-scroll-edge.spec.js:36:1 274/277 E09 全量筛选有记录时左栏立即恢复 (687ms)
  ok 3 task-scroll-edge.spec.js:73:1 290 E04 切换来源后旧来源标题回到可见可点 (744ms)
  ok 4 task-scroll-edge.spec.js:97:1 275/290 E03 右栏已滚动时切换来源，第一次上滑不隐藏当前来源标题 (843ms)
  4 passed (5.5s)
TARGET_EXIT=0
```

**E01 改前红独立复现（不落仓库，内存 `data:` 模块载入旧/新实现，跑 `:68-83` 场景）**

用 r5 字节备份 `/tmp/sv2.bak`（`3552 B`，`sha256 = efb1cd0bf5fb3ad7…`，与 r5 §0 声明逐位一致）代表旧实现：
```
R5_BYTE_EXACT_OLD_240_HIDDEN=true
CUR_240_HIDDEN=false
COUNTEREXAMPLE_VALID=true
```
即：patch 中途 50 → patch 完成 300 → 用户上滑 240，旧实现基线取 50 判「240>50 下滑」隐藏（`:82` 期望 `false`，故**真红**）；现实现基线取 300 判「240<300 上滑」显示（绿）。 functionally 等价重建（把 `queueMicrotask` 块换回同步基线）亦得 `OLD_IMPL_240_HIDDEN=true / CUR_IMPL_240_HIDDEN=false / COUNTEREXAMPLE_VALID=true`。两次复跑后候选哈希均仍为 `566005/74/0`。

### 1.4 环境噪音（如实登记，不当产品缺陷）

- **只读沙箱 `EPERM`**：本轮全量 `node --test`、全量 Playwright、校验器、探针均 EXIT=0，未复现。
- **默认 7 worker V8 OOM**：全程 `--workers=1`，未复现。
- **Git Bash 下 Playwright webServer PATH 问题**：浏览器路径一律在 PowerShell 跑；`node --test`／校验器在 Bash 跑，未复现。
- **一次 30s 超时抖动**：见 1.2②，隔离与全量复跑双绿。
- **e2e 副作用**：`artifacts/B03/screenshots/**` 重写、`dist/` 与 `test-results/` 产物均不在 74 名候选清单内，最终哈希 `566005/74/0` 不变。
- **PowerShell 5.1 `2>&1` 把 native stderr 包成 `NativeCommandError`**：本轮输出里的中文显示为 `?` 属控制台编码，不影响 `PLAYWRIGHT_EXIT=0` 判定。

---

## 2. ② E01 / E02 / E03 逐条判定

### FR4-E01 · **关闭（真关闭，非表面关闭）** —— E03 基线采样时点过早

- **现象（r4 `:257-264`）**：右栏已在 300 处切到 P 时 `attach` 发生在同一次 DOM patch 中途，`scrollTop` 瞬时钳到 50，patch 完成后用户仍在 300；基线采成 50，第一次真实上滑 300→240 被判「240>50＝下滑」，P 标题被加 `sv-hidden`，违反 275/287/290「一向上滚动立即重现」。
- **改法实读**：`src/web/shell/scroll-visibility.js:50-57` —— 基线不再在 `attach` 当帧同步采，改到 `queueMicrotask`（`:54`），采前 `if (state.container !== container) return;`（`:55`），采 `container.scrollTop`（`:56`）。方向判定 `:28-30` **一字未改**；`detach`（`:61-64`）置 `state.container=null`，使 `:55` 守卫能挡住「换容器／已 detach 时写脏基线」。
- **回避式「首次采样跳过方向判定」已排除**：全文 84 行只有一个 `export const scrollVisibility`（`:66`）；`grep` 全仓 `lastTop` 仅出现在 `:15` 的**注释**（解释为何不用它），`top > prev` / `top < prev` / `prev == null` 仅出现在 `:29-30` 一处；无 `skipFirst`／`首次采样跳过`／`PROBE`／`COUNTEREXAMPLE` 字样。**方向判定单一权威，未切「首次/非首次」两套语义**。修的是基线产生时点（根因），不是给判定加豁免；`prev == null` 仍按 `top > prev` 正常判首次下滑隐藏。
- **改前红证据真实**：
  - `m3m4-srfix-r6-counter-e01-unit.txt`：`tests 5 / pass 4 / fail 1`，红在 `scroll-visibility.test.js:82`「钳位值 50 不得成为基线（否则 240 > 50 被判下滑）」`true !== false`（`:19-31` 含 `actual:true expected:false` 栈）——具体断言、具体值，非伪造。
  - `m3m4-srfix-r6-counter-e01-e2e.txt`：`x 3 :97`，`Expected pattern: not /sv-hidden/`，`Received string: "tsp__head sv-hidden"`，14 次 locator 解析均为 `class="tsp__head sv-hidden"`（`:11-23`）——真红，且正是 r4 用探针推翻过的浏览器可达路径。
  - 本人字节精确旧实现内存复现（1.3）独立得 `COUNTEREXAMPLE_VALID=true`。
- **改后绿**：单元 5/5、目标 spec `ok 4 :97`、全量 `153 passed`。
- **判定**：**关闭**。第 3/4/5 项同时成立（见 §5）。

### FR4-E02 · **关闭** —— E04 用例末步空转

- **现象（r4 `:266-287`）**：`task-scroll-edge.spec.js:87-90` 在点开 Y 后右栏 `scrollTop` 已是 0，`top - 40 = -40` 被钳为 0，位置未变、不触发滚动，末条 `not.toHaveClass(/sv-hidden/)` **恒真**。
- **改法实读**：`tests/e2e/dashboard/task-scroll-edge.spec.js:87-94` —— 先 `scrollTo(...,200)`（`:88`）构造非零位置并断言 `sv-hidden`（`:89`）；`expect(top).toBeGreaterThan(40)` 前置守卫（`:91`）；`scrollTo(..., top-40)`（`:92`）；`expect(...).toBe(top - 40)`「上滑真发生」（`:93`）；再 `not.toHaveClass`（`:94`）。新增 `:97-112` 的 E01 浏览器用例同样有 `top > 60`（`:108`）与 `scrollTop === top-60`（`:110`）双守卫。
- **改前红证据真实**：`m3m4-srfix-r6-counter-e02.txt`：
  ```
  Q3_TOP_BEFORE_UP 0 Q4_TOP_AFTER_UP 0 Q5_Y_HIDDEN false SCROLL_MOVED false OLD_ASSERT_PASSES true
  ```
  `Q3/Q4` 同为 0 证 `scrollTop` 未变，`SCROLL_MOVED false` 证没有滚动事件，`OLD_ASSERT_PASSES true` 证末步 `not.toHaveClass` 恒真。**证明的正是「旧末步空转」，不是别的**。对应历史 `zz-r6-probe.spec.js` 已在仓库删除（见 §3），证据为留档引用。
- **改后绿**：目标 spec `ok 3 :73` 含守卫后末步、`ok 4 :97`，全量 `153 passed`。
- **判定**：**关闭**。

### FR4-E03 · **关闭** —— `fill.json` seq 315 证据表述与实产不符

- **现象（r4 `:289-306` / `:150`）**：`plan` 写「反例断言详情无该行」、`ev` 写「`:72` 键集只含 completeWorks/partialWorks/pendingPages」，实产当时 `grep 去重 → 0 命中`、integration 只 `assert.ok(key in p)` 验 3 键存在，把断言能力写大了。
- **代码层逐行核对（本人 Read 实产，行号逐格对）**：
  - `tests/integration/crawl/task-routes-round.test.js:74-77` `assert.deepEqual(Object.keys(p).sort(), ['checked','completeWorks','key','newCount','newPages','partialWorks','pendingPages'])` —— 7 键精确键集；`:79-81` 三指标 `assert.equal(..., null)`；`:83` `assert.equal('unknownWorks' in p, false)`。
  - `tests/e2e/dashboard/task-last-round.spec.js:27` `toHaveCount(6)`；`:28-30` **6 个**标签逐个 `toContainText`（派单旧快照写「3 个」已按 r6 §0.1 更正为 6 个，实产更强）；`:32` `not.toContainText('去重')`；`:34` `not.toContainText('待核实作品')`。
- **账目逐字核对**：`artifacts/B04/fill.json:1081`（`plan`）含「反例断言键集不含 unknownWorks 且三指标为 null」；`:1082`（`ev`）含 `:27 toHaveCount(6)`／`:28—30` 6 标签／`:32/:34` `not.toContainText`／`:74—77` 7 键 deepEqual／`:79—81` 三指标 null／`:83 'unknownWorks' in p === false`；`:1083` `status: "已实现"`（判定字段未动）。**plan 与 ev 前后一致，无「plan 仍写详情无该行、ev 写键集」的不一致**。旧措辞 `反例断言详情无该行` / `键集只含 completeWorks` 在 `fill.json`、`rule-table.md` 中 **0 命中**（仅出现在 r4/r6 报告的叙述里）。
- **`rule-table.md` 由导出器重生成**：本人 `node -e` 核 `:142` 全部新指针：
  ```
  PLAN_NEW=true OLD_PLAN_GONE=true OLD_EV_GONE=true EV_27=true EV_28_30=true
  EV_32_34=true EV_74_77=true EV_79_81=true EV_83=true ALL_TRUE=true
  ```
  `node tools/verify-batch-table.mjs B04` → `PASS T4 原文逐字 / T5 状态与证据 / T6 fill 键集合 — 315 键全部命中 / T7 fill 行对齐 / PASS BATCH-TABLE B04`。证据 `m3m4-srfix-r6-batch-table.txt` 内 `EV_7KEY=false` 系一次检查串漏写反引号，同文件已追加 `EV_7KEY_CORRECTED=true` 与说明；本人直接核 `:142` 与 T5/T6/T7 双绿，**非导出遗漏**。
- **未接受 B 方案**（在 `task-page.spec.js` 复制同组断言）：r6 §1「为什么选 A」论证成立——B 会造成「同一事实两处表示」（第 5 项）与重复判定（第 3/4 项），无功能收益。本人核 `task-page.spec.js` 拆分后未残留 `task-last-round`／`去重`／`待核实作品`／`toHaveCount(6)` 重复断言。
- **判定**：**关闭**。

---

## 3. ③ 整改是否引入新缺陷 / 候选字节一致性 / 残留清理

- **候选字节一致性**：最终哈希 `566005/74/0`，与派单声明、r6 §0/§5、开工基线逐字一致；全部 gate 前后不变。74 文件逐位对比 r5：**69 同 / 5 变**，5 变全部落在 r6 §3 声明的 E01/E02/E03 修法范围，无夹带。本人审核**未写入**任何 `src/`/`tests/`/`tools/` 文件。
- **交接自述独立核**（不照抄）：r6 §0 称实现由 intl4（会话 `r275-b04-m3m4fix2`）完成，接手者 cn2 HY4（`r275-b04-m3m4fix6-cn2`）只做核验＋补记账＋写报告＋全量复跑、未改产品代码。本人不求证会话元数据（仓库外，见 §6），但以**字节与内容**独立核「接手者是否真核过前一位实现」：
  - §0.1 把派单陈旧行号按实产校正（单元 5 项而非 4、目标 spec 4 项而非 5、`:188`→`:27/:28—30/:32/:34`、`:72-79/:80-82`→`:74—77/:79—81/:83`）——本人逐行 Read 核对**全部属实**，非照抄自述。
  - §3 的 5 文件哈希表与本人现算逐位一致。
  - §4.2 撤销 r5「改了 `TaskLastRound.vue:42` 注释」的假说法，本人实读该行仍为 `<!-- 313/321：整轮可信去重汇总置于来源之后。 -->`、文件哈希 `e7fd4336` 与 r5 同值——**如实撤销而非假装改过**。
  - §4.4 重跑 `m3m4-srfix-r5-probe.mjs` 得 P 三指标 `null` / Y 有真实计数，与本人实跑一致，未复用写反的旧探针注释。
  - §4.3/O2' 关于 `srfixhash2.cjs` 固定 74 名清单不含 `task-last-round.spec.js`，本人读 `D:/tmp/srfixhash2.cjs:4-79` 核实。
  ⇒ **接手者确已独立核验前一位实现**，§0.1／§3 登记如实。
- **残留清理（本人实查）**：
  ```
  Glob **/_tmp-fixptr*      -> No files found
  Glob **/zz-*probe*        -> No files found
  Glob **/zz-r6*            -> No files found
  Grep PROBE|COUNTEREXAMPLE|skipFirst|首次采样跳过|_tmp-fixptr|zz-r6 (src,tests,tools 代码文件) -> No files found
  ```
  `artifacts/B04/evidence/_tmp-fixptr*.mjs` 已删、`zz-r6-probe.spec.js` 无残留、`PROBE` 字样在 `src`/`tests`/`tools` 代码文件 0 命中（`counter-e02.txt` 内为历史留档引用，非仓库文件）。
- **§5 全量数字与本人实跑比对**：`node --test` `818/817/0/1` ✓；Playwright `153 passed` ✓（最终复跑）；size 0 ✓；四校验器 ✓；单元 5/5 ✓；目标 spec 4 passed ✓。**无数字造假**。
- **新发现缺陷**：**无**。未发现需升格为 `M3M4-FR5-E0x` 的阻断项。派单「与 r4 候选逐字节一致」的表述与 r4 §① 实记字节快照的差异，见 §7 观察项 O-1（表述口径问题，非产品缺陷）。

---

## 4. 报告诚实性（§4 观察项与 §0.1/§3 登记）

| 项 | r6 说法 | 本人核实 | 结论 |
|---|---|---|---|
| O3（`TaskLastRound.vue:42` 注释） | §4.2 撤销 r5 假说法，注释保持原状 | 实读 `:42` 仍「整轮可信去重汇总」，哈希 `e7fd4336` 与 r5 同值 | **如实撤销** |
| O2（不复述「72 名」） | §4.3 直接贴 `566005/74/0` 实跑输出 | r4 §① 旧「72 名」已过期；r6 未复述 | **合规** |
| O2'（新登记） | 固定 74 名清单不含 `task-last-round.spec.js` | 读脚本 `:4-79` 属实；该文件真实存在且被 Playwright 执行（`ok 1 :17`） | **如实登记** |
| O5（探针注释写反） | §4.4 按实测口径表述、不复用错误注释 | 本人跑探针：P 三 `null`、Y 有值；r6 §4.4 表述与数据一致 | **如实** |
| §0.1 陈旧行号 | 按真实行号登记 | 本人逐行 Read 全部对得上 | **如实** |
| §3 5 文件哈希 | 69 同 / 5 变 / +1009 B | 本人现算逐位一致 | **如实** |
| §5 全量数字 | `818/817/0/1`、`153 passed` | 本人实跑一致 | **如实** |
| §6 未动 `*-review-r*.md`／`HANDOFF.md` | 本轮未写 | r1—r4 均在且未被本轮触碰 | **如实** |

**§4.5 越界登记**：`fill.json` 其它行（313/316/317/325/432 等）仍含 `:180/:182—185/:195/:188` 一类拆分前旧指针，r6 按派单只处理 seq 315、未擅改、建议后续统一校正。`verify-batch-table` 只保结构覆盖不校验行号真实性，故不影响本批 gate。本人同意其为**越出本单范围的观察项**，不升格阻断。

---

## 5. ④ 五项逐条表态

1. **功能完整 —— 满足。** 三条各有可运行证据：E01 单元 5/5 ＋ 目标 spec `ok 4 :97` ＋ 全量 153 passed，且有改前红（`counter-e01-unit`/`counter-e01-e2e` ＋ 本人字节精确旧实现复现）；E02 `counter-e02` 的 `OLD_ASSERT_PASSES true` 证旧末步空转、改后守卫使上滑真发生且断言绿；E03 代码断言真实存在、`fill.json:1081/1082` 按真实指针回填、`rule-table.md:142` 随之更新、`export/verify` 双 PASS。gate 全绿：`node --test` fail 0、`>20000 B` count=0、四校验器 PASS、`PASS BATCH-TABLE B04`。未丢 seq：本轮只回填 seq 315 证据指针，`status` 仍「已实现」，无新增/删除 seq 义务。
2. **模块化 —— 满足。** `src/web/shell/scroll-visibility.js` 3963 B（`SIZE_OVER_20000=0`），84 行、单一职责（`bind`/`attach`/`detach` + 一个导出），领域语义可脱离 UI 由 `node --test tests/unit/web/scroll-visibility.test.js` 验证；`task-last-round.spec.js` 是既有按功能边界从 `task-page.spec.js`（19241→16895 B）拆出的独立文件，非本轮新造层；未新增命名空间或为拆而拆的搬运。E01 只在 `attach` 内移动基线采集时点，未把方向判定拆到第二处。
3. **禁止补丁套补丁 —— 满足。** E01 改的是基线产生时点（根因），不是加「首次跳过」豁免、不是旁路、不是后置迁移；E02 是让断言真正执行而非给恒真断言加注释；E03 是把账目写回真实断言而非新增断言副本。同一业务规则仍只有一个权威实现：方向判定只在 `:28-30`，来源详情键集由 `task-routes-round.test.js:74-77` 单一断言固定。选 A 而非 B 正是为避免复制第二套断言。
4. **禁止给不存在的东西加判定、校验 —— 满足，且 E01 正面规避。** 全仓 `src` grep 未见「首次移动不判方向」豁免/不可达分支；`:55` 容器身份守卫是真实可达路径（`componentUpdated` 换容器 `:70-75`、E04 取值函数变空 `detach` `:37-45`、单测 `:106-124` 覆盖），不是为「以后可能」写的回退；E03 选 A 不新增任何断言、不写没做的断言；未新增无调用方公开面（`PASS ZERO-READER keys=798`，与 r5 同数）。
5. **必须留下良好的修改空间 —— 满足。** 一处事实一处表示：方向采样 `tops: Map` 一处、`HIDDEN_CLASS` 一处、详情字段清单 `labels.js:301` 一处、seq 315 证据事实只在 `fill.json:1081/1082`（`rule-table.md` 为机械导出，不手改）。E03 记账改写只涉两个字符串，牵涉面＝`fill.json` → 导出器 → `rule-table.md`，无跨产品代码波及；E01 未引入「首次/非首次」两套方向语义。

---

## 6. ⑤ 未验证项（分列，均不构成本轮阻断）

- **未把旧实现临时落回仓库跑一次 Playwright**：派单允许「临时还原基线采样时点跑一次再还原」。本人改用**字节精确的 `/tmp/sv2.bak` 旧实现 + 内存 `data:` 模块**复现等价 DOM 更新场景，得 `COUNTEREXAMPLE_VALID=true`，未写仓库、无需还原；配合 `counter-e01-unit`/`counter-e01-e2e` 两份前席留证与 r4 浏览器探针，证据链等价。故未做「落盘—跑浏览器—还原」这一形式步骤。
- **未重跑 `node tools/export-batch-table.mjs B04`**：该命令会写 `artifacts/B04/rule-table.md`，违反本轮只读约束。改用 `verify-batch-table.mjs B04` 的 T4/T5/T6/T7 ＋ 直接核 `rule-table.md:142` 内容与 `fill.json:1081/1082` 一致性验证导出结果；`verify` 全绿、`:142 ALL_TRUE=true`。
- **未逐字核对 `G_CURRENT_EFFECTIVE_CLEAN.json` 的 seq 315 rule 原文**：本单 E03 范围是证据指针与实产断言同形，rule 原文由 `verify-batch-table` T4「原文逐字」PASS 覆盖。
- **未逐行复核 `fill.json` 其余 314 行 ev 指针真实性**：r6 §4.5 已登记为越出本单范围的拆分前旧指针，非本轮三条阻断范围。
- **未独立验证会话 id／额度耗尽等仓库外元数据**：intl4 / cn2 HY4 的会话名与 429 状态无法从仓库验证；以字节、文件与报告内容为准做独立核（§3）。

---

## 7. ⑤ 观察项（分列；观察项不升格为阻断，阻断不降格为观察项）

- **O-1 · 派单「与 r4 所见同字节 / src、tests、tools 与 r4 候选逐字节一致」与 r4 §① 实记快照不一致（表述口径，非产品缺陷）**：r4 §① `:51-52` 实记其审核候选为 `TOTAL_BYTES=564996 FILES=74 MISSING=0`（r4 接手时曾为 `567518`，逐字还原到 `564996`）；当前候选为 `566005/74/0`，差 `+1009 B`。该差额**恰是** r6 §3 声明的 5 个产品文件改动（即 E01/E02/E03 的代码修法本身），且 69 件与 r5 逐字一致、无夹带。派单同时要求「E01 基线改到 DOM 更新结束后采 / E02 末步加守卫 / E03 补真断言」，这些**必须**改产品代码，故「diff 只有记账」只能成立于「接手者 cn2 HY4 相对 intl4 成品」的交接子范围，不能成立于「r4 快照 → 今」的全量范围。r6 §0.1/§3 对此登记如实；主控比对哈希以 `566005/74/0` 为准，通过。**不判阻断**：该表述矛盾不产生任何产品缺陷，且所防的「未声明的产品代码改动」已由逐文件哈希排除。建议主控后续校正派单措辞。
- **O-2 · `srfixhash2.cjs` 固定 74 名清单不含 `task-last-round.spec.js`**（r6 §4.3 O2'）：文件真实存在且被 Playwright 执行，但候选字节总量不含它。属脚本清单维护问题，不在本单范围，r6 已如实登记未改脚本。
- **O-3 · `fill.json` 其它行（313/316/317/325/432 等）仍含拆分前旧指针**（r6 §4.5）：越出 seq 315 本单范围，建议后续统一校正；不影响本批 gate。
- **O-4 · `HANDOFF.md` 的 `M` 状态为接手前既有**：r6 §5 环境噪音 6 登记，`git diff` 前后同为 78 行改动；本轮未写入、未修改。
- **O-5 · `counter-e02.txt` 引用历史 `zz-r6-probe.spec.js`**：该探针文件已删、无残留（§3），证据为改前态留档；`PROBE`/`zz-r6` 在当前 `src`/`tests`/`tools` 代码文件 0 命中。
- **O-6 · `m3m4-srfix-r6-batch-table.txt` 内 `EV_7KEY=false`**：一次检查串漏写反引号所致，同文件已追加 `EV_7KEY_CORRECTED=true`；本人直接核 `rule-table.md:142` 与 T5/T6/T7 双绿，非导出遗漏。
- **O-7 · `m3m4-srfix-r5-probe.mjs:2/43/51/53` 注释把 P/Y 口径写反**：数据与代码一致、仅注释错；r6 §4.4 未复用该注释，按实测口径表述，E05 关闭状态不受影响。
- **O-8 · 派单陈旧行号**（`:188`／`:72-79`／`:80-82`「4 项」「5 项」「3 个 toContainText」）：r6 §0.1 已按实产校正（真实为 `:27/:28—30/:32/:34`、`:74—77/:79—81/:83`、5 项 / 4 项 / 6 个标签），本人逐行复核属实。
- **O-9 · 一次 Playwright 30s 超时抖动**（1.2②）：隔离复跑 `10 passed`、全量复跑 `153 passed`，环境噪音，非产品缺陷。

---

## 8. 结论

FR4-E01 / FR4-E02 / FR4-E03 三条均为**真关闭**：改前红证据具体可核、旧实现字节精确复现为红、改后绿 gate 全绿、账目指针逐字对得上实产、`rule-table.md` 由导出器重生成且 T5/T6/T7 PASS。整改未引入新缺陷，候选 `566005/74/0` 前后一致、69/74 与 r5 逐字相同、5 件改动全在声明范围、残留清零。r6 报告 §0.1/§3/§4/§5 与本人实跑一致，交接自述经独立核验属实。五项最高要求逐条成立。观察项 O-1…O-9 均为表述口径／脚本清单／越界旧指针／环境噪音，不构成阻断。

FINAL: PASS/0
