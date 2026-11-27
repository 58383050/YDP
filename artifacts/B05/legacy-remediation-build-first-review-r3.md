LEGACY_BUILD_FIRST_REVIEW_INCREMENTAL_R3: PASS/0
# 存量整改施工 · 一审（增量 r3）

日期：2026-11-17；工程：`D:\program files\tools\codeg-YDP`
对象：整改 r3（`artifacts/B05/legacy-remediation-build-remediation-r3.md`）——消解上一轮观察 O-1（§1.2 `1.3-17` 装配点表述）与 O-5（config「事实 3」绝对化措辞），并派生 closeout 指纹
上一轮：`artifacts/B05/legacy-remediation-build-first-review-r2.md`（`PASS/0`，观察 O-1—O-10）

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

---

## 0. 结论与写入边界

| 项 | 值 |
|---|---|
| 本轮判定 | **PASS/0**（J1—J4 全部符合，阻断 0） |
| J1 唯一性 | `装配点登记为` 全篇 1 处＝`waterfall/domain.js`；`稳定形态` 在 config 内 0 命中；未新建任何"1.3-17 更正"节（字节闭合证明只改了那一句） |
| J2 无夹带 | 独立把两句还原后，plan = **100950 B / `ee747fb8…a0c744`**、config = **2248 B / `6b56b356…e2e7a9`**，与会话前指纹逐字节相同 |
| J3 判定 | `1.3-17` 仍 `**B**`，位置列与三行清单未动；其余 44 条不受影响；r2 的 I4 结论仍成立 |
| J4 多处表示 | `routes.js` 只剩"审计时点／历史否定／他条文件尺寸／他文件"四类语境，无第二份登记值 |
| gate | `node --test` 1024 / 1023 / **0 fail** / 1 skip；四校验器 PASS；`CODE_COUNT=0`；全量 e2e 单轮 **226 passed / 1 failed**（红＝已立欠账的零等待用例缺陷），加跑第二轮 **227 passed**（详见 §5） |
| 唯一写入 | 本报告。未改 `src/`、`tests/`、`ledger/`、`playwright.config.js`，未 `git add/commit/checkout/stash` |

实测指纹（本轮）：

| 文件 | Length | 行数 | SHA-256 |
|---|---|---|---|
| `ledger/legacy-remediation-plan.md` | 101040 B | 869 | `d732ca55b3b96c2f9b93ace2644a7f68b429ba22b1733afbb569a157aa6296fa` |
| `playwright.config.js` | 2318 B | 31 | `b8dc06f2e4db4be416f0ef4f55546be7eb0afcb46c8fe8d7605df2f890a025fa` |
| `ledger/legacy-remediation-plan-closeout.md` | 3931 B | 52 | `6a66b5d10a1c8363c5037f3c51b5929d4dfc6cab7dbe4c3c4c7a48f708c90488` |

closeout `:10` 现记 `101040 B / 869 行 / d732ca55…6296fa`，与上表逐字一致。

行数口径：按 LF 计数（三文件均无 CR、末尾有换行，故行数＝LF 数）。注意 PowerShell 5.1 的 `Get-Content` 默认按 ANSI 解码，对含中文的 UTF-8 文件会少算行（plan 实测 637 行），须加 `-Encoding UTF8` 或直接数字节，否则会误判"行数变了"。

---

## 1. J1 改动完备与唯一性

### 1.1 登记值只剩一个，且是新值

```text
$ rg -n "装配点登记为" ledger/legacy-remediation-plan.md
86:| 1.3-17 | L61 | `waterfall/routes.js:14/:15/:16` 导入 `createGates`／`createPriorityResolver`／`createUiPrefs`；实例化在 `:34`（gates）／`:40`（priority）／`:39`（ui-prefs） | **B** | 装配点登记为 `waterfall/domain.js`（M4 后域内装配折回该文件；审计时点为 `routes.js:14/:15/:16`），权威表述见 §3.3 与漂移说明。补**三行**（v1 写「两行」但列三行，O-08）：`→ crawl/gates.js#createGates`、`→ platform/priority.js#createPriorityResolver`、`→ crawl/ui-prefs.js#createUiPrefs` | P0 |
```

- 命中 **1 处**，值为 `waterfall/domain.js`；
- 旧值句 `装配点登记为 \`waterfall/routes.js\`（域内装配折回，R03）。` 在 plan 内 **0 命中**（正则转义后精确匹配，见 §2.1）——不是并存，是替换。

### 1.2 旧措辞无并存

```text
$ rg -n "稳定形态" playwright.config.js
（无输出，exit=1）
$ rg -n "稳定形态" --glob '!artifacts/**' --glob '!ledger/**' .
（无输出，exit=1）
```

`playwright.config.js:20` 现文：

```text
  //   事实 3：4 并发下 9 轮全量 7 绿（2 红为与本行无关的用例零等待竞态，另账；7 并发 5 轮仅 2 绿）；本行未改任何断言阈值、未用 retries／skip／test.slow()。
```

把"稳定形态"换成了可复算的轮次事实，并显式把 2 条红归到"用例零等待竞态，另账"，与 r2 报告 §5/O-3 的欠账口径一致；不再有绝对化断言。

### 1.3 没有靠新建一节来替代原句

1. `rg -n "1\.3-17"` 的行号集合与 r2 完全一致：`48 / 57 / 86 / 435 / 436 / 437 / 442 / 659 / 729 / 795`，无新增行、无移动。
2. 字节闭合（§2）证明 plan 相对 r2 只多出 L86 的那一句话（+90 B），行数不变（869），不存在新节、新表或旁路说明。
3. 改动落在原句所在单元（§1.2 的"改法/理由"列），不是别处另起权威。

**J1 = 符合。**

---

## 2. J2 无夹带（独立字节闭合）

### 2.1 我不照抄整改方的结论：自己还原、自己比对

方法：把当前文件整文读入，把**改后句精确替换回改前句**（两句均先做出现次数校验），写到 `$env:TEMP` 的副本，再算 `Length` 与 `SHA-256`，与 r2 记录的指纹比对。副本用完即删。

plan：

```text
hits_new=1
hits_old=0
sent_bytes old=73 new=163          ← 句级净增 +90 B
reversed_len=100950
reversed_sha=ee747fb86e3e693d75c031b815995915a7613b57d78f52a96974ebf296a0c744
reversed_lines=870 段（=869 行）
```

`100950 B / ee747fb8…a0c744` 正是 r2 记录的方案指纹 → **plan 相对 r2 只改了那一句**；文件 `100950 → 101040 = +90 B`，与句级净增逐字节相等。

config：

```text
line20（新）= 209 B；旧行 = 139 B     ← 行级净增 +70 B
reversed_len=2248
reversed_sha=6b56b356c910682c243a8105399d7ddbfc98eaadb07c6db62beadf702e2ee7a9
```

`2248 B / 6b56b356…e2e7a9` 正是 r2 记录的 config 指纹 → **config 相对 r2 只改了 L20**；文件 `2248 → 2318 = +70 B`，相等。

临时副本删除确认：`plan_exists=False`、`config_exists=False`。

### 2.2 方法与可信度说明

- 改前句取自整改 r3 报告 §1.1／§2.1 的“改前原文”，但结论**不依赖**该文本：只要还原后的哈希等于 r2 早已记录的指纹，即构成密码学意义上的"只差这一处"；若改前句有误，哈希必然不等。
- plan 的旧句同时被上一轮一审报告（`legacy-remediation-build-first-review-r2.md` §1.2/O-1）独立引用，两份来源一致。
- 未发现等长夹带：等长替换无法由字节发现，但 plan 的净增全部（+90 B）由该句解释、config 的净增全部（+70 B）由该行解释，且行数、`rg` 命中集均无变化；结合 §1 的唯一性检查，无第二处改写迹象。

**J2 = 符合。**

---

## 3. J3 判定未被推翻

### 3.1 `1.3-17` 行只动了最后一个单元格

实读 `ledger/legacy-remediation-plan.md:86` 全文：

| 字段 | 内容 | 是否变化 |
|---|---|---|
| 编号 | `1.3-17` | 未变 |
| 原账行 | `L61` | 未变 |
| 位置列（审计时点实读） | `waterfall/routes.js:14/:15/:16` 导入 …；实例化在 `:34`／`:40`／`:39` | 未变 |
| 判定标签 | **B** | 未变 |
| 改法/理由列 | 装配点登记为 `waterfall/domain.js`（M4 后域内装配折回该文件；审计时点为 `routes.js:14/:15/:16`），权威表述见 §3.3 与漂移说明。补**三行**… | **仅此句变化** |
| 档位 | `P0` | 未变 |

三行清单原文仍在：`→ crawl/gates.js#createGates`、`→ platform/priority.js#createPriorityResolver`、`→ crawl/ui-prefs.js#createUiPrefs`。

### 3.2 其余 44 条不受影响

1. 字节闭合（§2.1）证明 plan 相对 r2 只有该句 +90 B：其余 44 条的判定、位置、改法、档位一个字节未动。
2. `src/`、`tests/` 零改动：全树最新 mtime 仍是 `tests/e2e/dashboard/results-kpi.spec.js 2026-11-17 11:22:41`（早于 r2/r3 两轮整改）；`tests/e2e/waterfall/paging.spec.js` 仍为 `18793 B / 16E2EC38A3DFBC9DCEB18B0A4C3ACFF559A6C1D0F0D492339F7F7E9094A26746`。
3. 因此 r2 §4 的分类结论继续成立：A 15、A′ 1、B 11（另 `1.3-17`）、B′ 4、C 4、D 4、E 5 全部维持 CLOSED；`1.3-17` 仍 CLOSED（登记值现同时与 §3.3 三行、progress `:34`、漂移说明 `:442` 以及 `domain.js:6/:7/:8`＋`:15/:23/:22` 一致）。

**J3 = 符合。** 本轮 I4 结论仍成立：45/45 CLOSED，无一条被推翻。

---

## 4. J4 是否引入新的「同一事实多处表示」

### 4.1 `routes.js` 现在的全部语境

| 位置 | 语境 | 性质 |
|---|---|---|
| `plan:86` 位置列 | `waterfall/routes.js:14/:15/:16` 导入、`:34/:40/:39` 实例化 | **审计时点快照**（列名"位置（当前实读）"，读数时点是审计当时），非现行登记 |
| `plan:86` 改法列 | "审计时点为 `routes.js:14/:15/:16`"＋"权威表述见 §3.3 与漂移说明" | **显式时点标注＋指针**，把上面的位置列钉在历史，并指向唯一权威 |
| `plan:435—437` | `waterfall/domain.js` ×3 | **现行登记值（唯一）** |
| `plan:442` | "由 `waterfall/routes.js` 折回 … `routes.js:22` 只消费 `{ domain, reveal }`，不再是调用方" | **历史否定**，明确说明旧归属不代表现状 |
| `plan:103` | `waterfall/routes.js`（5040 B）：端点 `:27`＋域内装配 `:31–:40` | 2-11（A 类）的**文件尺寸/边界记录**，不是 1.3-17 登记 |
| `plan:795` | W-08 审计工单：`routes.js` 实例化次序 | 审计期问题表，历史记录 |
| `plan:118/121/142/148/639/720` | `platform/routes.js`、`library/routes.js`、`lifecycle/routes.js` | **不同文件**，与 `waterfall/routes.js` 无关 |

### 4.2 判断

- **登记值只有一份**：`装配点登记为` 全篇 1 处＝`domain.js`；§3.3 三行同为 `domain.js`；三者互相印证，不是互相竞争。
- 其余 `routes.js` 出现处要么带"审计时点"字样，要么是"不再是调用方"的否定句，要么属于别的文件/别的条目；没有第二份可被误当作现行登记的表述。
- 与 r2 相比，变化方向是**减少**歧义：r2 时 §1.2 的改法列直接写"登记为 routes.js"，与 §3.3 冲突；r3 把它改成 domain.js 并加了时点括注与指针，冲突消失。

**J4 = 符合**（无新增"同一事实两处表示"；§1.2 位置列的时点性靠相邻单元格标注，见观察 O-4）。

---

## 5. 必跑命令与原样输出

### 5.1 `node --test`

```text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

### 5.2 全量 e2e（`npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard`，读 config 的 4）

**第 1 轮（派单要求的一轮）**：`D:\tmp\e2e-r3-review.log`

```text
Running 227 tests using 4 workers
…
  1) [chromium] › tests\e2e\waterfall\paging.spec.js:129:1 › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0） ──

    Error: expect(received).toEqual(expected) // deep equality
    - Expected  - 13
    + Received  +  1
    + Array []

      150 |     await p1.hover();
      151 |     await p1.getByTestId('card-reveal').click();
    > 152 |     expect(multi.spawnCalls).toEqual([
          |                              ^

  1 failed
    [chromium] › tests\e2e\waterfall\paging.spec.js:129:1 › 24 多页卡片定位…
  226 passed (5.7m)
```

teardown：用例结束后 `node src/server/main.js` 不退出，`netstat` 取 PID **15948**（127.0.0.1:15199 LISTENING），停服后 runner 打印末行；退出码 1 由停服造成，失败判定以 `1 failed` 行为准。

**第 2 轮（加跑，用于区分"偶发"与"回归"）**：`D:\tmp\e2e-r3-review2.log`

```text
Running 227 tests using 4 workers
  ok 227 [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 (815ms)

  227 passed (5.7m)
```

teardown PID **43060**，同上停服后打印末行。

**该红的归属**：`paging.spec.js:129/:152` 是 r2 报告 §5(c) 欠账清单第 2 项（click 后同步读注入桩），用例文件字节与本轮之前完全相同（§3.2 的 `16E2EC38…`），且 r3 的两处改动都是非执行文本（一句方案记录、一句注释），不可能造成运行时差异。作者会话的两轮（`D:\tmp\r3-e2e.log` / `r3-e2e-run2.log`）同样是"首轮红 paging:152、次轮 227 绿"，与本轮独立重跑一致。

四并发全量轮次累计（仅统计有日志的轮次）：

| 会话 | 轮数 | 绿 | 红 | 红点 |
|---|---|---|---|---|
| 整改 r2 会话（`e2e-r2-run1…9.log`） | 9 | 7 | 2 | `waterfall.spec.js:209`、`paging.spec.js:152` |
| 一审 r2 会话（本席） | 2 | 2 | 0 | — |
| 整改 r3 会话（`r3-e2e*.log`） | 2 | 1 | 1 | `paging.spec.js:152` |
| 一审 r3 会话（本席） | 2 | 1 | 1 | `paging.spec.js:152` |
| **合计** | **15** | **11** | **4** | 同一缺陷类（零等待读注入桩） |

### 5.3 四个校验器末行

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
统计：未实现 41 / 已实现 66 / 待依赖 15 / （待填） 30 / 不涉及 1
PASS BATCH-TABLE B05
PASS ZERO-READER keys=971
```

### 5.4 体积（钩子 12 个扩展名口径）

```text
CODE_COUNT=0
```

（口径：`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 且 `> 20000 B`。`pinyin-table.json`／`tag-cn.json` 不在钩子扩展名内，不计。）

### 5.5 config 改动面

```text
$ git diff --numstat -- playwright.config.js
9       0       playwright.config.js
```

r3 只在 r2 新增的注释块内替换了一行（不增删行）；可执行面 `workers: 4,` 仍在 L23，未被触碰（§2.1 的字节闭合证明除 L20 外无任何变化）。

---

## 6. 观察项（不阻断、不占阻断数）

| # | 观察 | 为什么不阻断 |
|---|---|---|
| **O-1** | 本轮派单要求的那一轮全量 e2e 是 **226 passed / 1 failed**（`paging.spec.js:152`）；第二轮 227 passed。四并发累计 15 轮 4 红，全部是同一类零等待用例缺陷（`waterfall:209` ×1、`paging:152` ×3） | 该红在 r2 已归因并立欠账（§5c 第 2 项），用例文件字节未变（`16E2EC38…`），r3 只改非执行文本，无法修也无法致此红。**但它对 B05 收口闸是阻断**：收口前必须落"e2e 注入桩读等待"单并重跑取得 0 failed；解除判据＝3 个文件（`waterfall.spec.js:207—211`、`paging.spec.js:151—154`、`results-restart.spec.js:26—27`）改为 `expect.poll`／`waitForResponse`，全量单轮 0 failed |
| **O-2** | `plan.md:11` 仍写"v4 指纹：`100557 B / 867 行`"；`progress.md:3` 仍以 `100557 B / 867 行 / a02672e6…` 为依据；实际已是 `101040 B / 869 行 / d732ca55…`（closeout `:10` 正确） | 权威载体（closeout）与实测一致；这两行不在 r3 派单授权面（只许 §1.2 句＋config 行＋closeout 指纹），且不影响 J1—J4 与 45 条判定。但这是同一事实第三次漂移（r1、r3 各一次），建议下一次合法改 ledger 时同步为 `101040 B / 869 行 / d732ca55b3b96c2f9b93ace2644a7f68b429ba22b1733afbb569a157aa6296fa` |
| **O-3** | plan 在终局闸（v4 `100557`，二审全量 r4 `PASS/13`）之后被 r1、r3 两次改动；closeout `:11` 仍把该 PASS 记为"终局闸"，`:10` 才用括注说明 r1/r3 | 两次改动都是把登记/措辞对齐**已过审的权威事实**（§3.3 domain.js），且都走了独立一审＋字节闭合；闸的实质结论（13 条观察）未被推翻。属审计可追溯性问题：建议收口记录写明"r1/r3 为闸后文本修订，由施工审核链背书"，或补一次方案级增量审，避免"闸 PASS 覆盖的不是当前字节"的歧义 |
| **O-4** | `plan:86` 位置列本身没有"审计时点"字样，时点标注只在相邻的改法列（"审计时点为 …"） | 同一行相邻单元格，读一行即可建立联系；位置列列名即"位置（当前实读）"，其时为审计时点。再改位置列会扩大改动面（第 5 条），故只记观察 |
| **O-5** | 停服后的退出码不可作为 gate 口径：作者 r3 报告记"次轮停服后 EXIT=0"，本席同法停服得到 exit 1（两轮皆然） | 这是 teardown 工作方式的副作用，与用例结果无关；gate 应读 `227 passed` 汇总行与 `failed` 计数。两边日志的用例统计一致，不影响任何判定 |
| **O-6** | 跑 e2e 仍会覆写 `artifacts/B03/screenshots/*`（tracked）并生成 untracked `test-results/` | auto fixture 既有设计，派单要求的 gate 必然触发；本轮未手工编辑、未 add/commit。收口提交时需区分测试产物与产品改动 |

---

## 7. 结论

**LEGACY_BUILD_FIRST_REVIEW_INCREMENTAL_R3: PASS/0**

- J1：唯一性成立（1 处登记＝`domain.js`；旧措辞 0 命中；无新建节）。
- J2：独立还原后 plan/config 均精确回到 r2 指纹（`ee747fb8…`／`6b56b356…`），净增 +90 B／+70 B 与句/行级差值相等，无夹带。
- J3：`1.3-17` 仍为 `**B**`，位置列与三行清单未动；其余 44 条判定与 r2 的 I4 结论原样成立（45/45 CLOSED）。
- J4：`routes.js` 只剩审计时点、历史否定、他条尺寸、他文件四类语境，未形成第二份登记值。

阻断 0；观察 6 条（O-1—O-6）不阻断本轮，但 **O-1 对 B05 收口闸是硬阻断**（须先落"用例补等待"单并把全量 e2e 跑到 0 failed），O-2/O-3 需在收口记录中显式承接。
