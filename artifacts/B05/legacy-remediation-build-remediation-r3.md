LEGACY_BUILD_REMEDIATION_R3: DONE（O-1／O-5 措辞消重；`legacy-remediation-plan.md` 101040 B / 869 行 / `d732ca55…6296fa`；e2e 227 passed / 0 failed；`node --test` 0 fail）

# 存量整改施工 · 整改 r3（只改两处措辞）

日期：2026-11-17；工程：`D:\program files\tools\codeg-YDP`
依据：`artifacts/B05/legacy-remediation-build-first-review-r2.md` §6 **O-1**、**O-5**

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

---

## 0. 结论与写入面

| 项 | 值 |
|---|---|
| 判定 | **DONE**：O-1、O-5 均已按要求消除；只改两处文本＋一处派生指纹 |
| 方案指纹 | **101040 B / 869 行 / SHA-256 `d732ca55b3b96c2f9b93ace2644a7f68b429ba22b1733afbb569a157aa6296fa`** |
| 方案字节变化 | `100950 → 101040`，**+90 B**；行数 `869 → 869`，**0 行增减** |
| e2e | 首轮 `226 passed / 1 failed`（既有零等待竞态）→ 原命令重跑 **`227 passed / 0 failed`** |
| 单测 | `1024 tests / 1023 pass / 0 fail / 1 skip` |
| 代码体积 | 钩子扩展名口径 **`CODE_COUNT=0`** |
| 唯一新建 | 本报告 |
| 未改 | `src/`、`tests/`、断言、阈值、`workers: 4,` 的值、§3.3 三行、L442 漂移说明、progress 表、closeout 的终局判定与审核链 |
| 未执行 | `git add`／`commit`／`checkout`／`stash` |

**运行副产物说明**：按派单跑 e2e 时，既有 auto fixture 会覆写 `artifacts/B03/screenshots/*` 并生成 untracked `test-results/`；这不是手工改动，也未改变 `src/`、`tests/` 内容。`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.LastWriteTime -gt '2026-11-17 14:00' }` 为空。

---

## 1. 改点 1：`ledger/legacy-remediation-plan.md` §1.2 `1.3-17`

### 1.1 改前（L86，原文）

```text
| 1.3-17 | L61 | `waterfall/routes.js:14/:15/:16` 导入 `createGates`／`createPriorityResolver`／`createUiPrefs`；实例化在 `:34`（gates）／`:40`（priority）／`:39`（ui-prefs） | **B** | 装配点登记为 `waterfall/routes.js`（域内装配折回，R03）。补**三行**（v1 写「两行」但列三行，O-08）：`→ crawl/gates.js#createGates`、`→ platform/priority.js#createPriorityResolver`、`→ crawl/ui-prefs.js#createUiPrefs` | P0 |
```

### 1.2 改后（L86，原文）

```text
| 1.3-17 | L61 | `waterfall/routes.js:14/:15/:16` 导入 `createGates`／`createPriorityResolver`／`createUiPrefs`；实例化在 `:34`（gates）／`:40`（priority）／`:39`（ui-prefs） | **B** | 装配点登记为 `waterfall/domain.js`（M4 后域内装配折回该文件；审计时点为 `routes.js:14/:15/:16`），权威表述见 §3.3 与漂移说明。补**三行**（v1 写「两行」但列三行，O-08）：`→ crawl/gates.js#createGates`、`→ platform/priority.js#createPriorityResolver`、`→ crawl/ui-prefs.js#createUiPrefs` | P0 |
```

只改「改法 / 理由」列的这一句；判定标签 `**B**`、位置列、三行编号清单均未动。

### 1.3 唯一性与字节闭合

`rg -n "装配点登记为" ledger/legacy-remediation-plan.md` 全篇**仅 1 处**，值为 `waterfall/domain.js`（见 §4.3）。`waterfall/routes.js` 仍出现在位置列、`审计时点` 括注和 L442 漂移说明中，但均不作为 1.3-17 的登记值。

把改后句子精确还原为改前句子后，临时副本为 `100950 B / 869 行`，SHA-256 **`ee747fb86e3e693d75c031b815995915a7613b57d78f52a96974ebf296a0c744`**，与 r2 记录的原方案指纹相同。证明本轮 plan 只改了这一句：句子 `73 → 163 B`，净 **+90 B**；文件 `100950 → 101040 B`，同样 **+90 B**，无其他字节变化。

---

## 2. 改点 2：`playwright.config.js` L20「事实 3」

### 2.1 改前（L20，原文）

```text
  //   事实 3：4 并行为经多轮全量验证的稳定形态；本行未改任何断言阈值、未用 retries／skip／test.slow()。
```

### 2.2 改后（L20，原文）

```text
  //   事实 3：4 并发下 9 轮全量 7 绿（2 红为与本行无关的用例零等待竞态，另账；7 并发 5 轮仅 2 绿）；本行未改任何断言阈值、未用 retries／skip／test.slow()。
```

只改「事实 3」的前半句；事实 1、事实 2、替代方案、性质说明、`workers: 4,` 本身及其值均未动。`rg -n "稳定形态" playwright.config.js` 无输出（exit 1），旧措辞无并存；`rg -n "事实 3"` 只命中改后的 L20。

### 2.3 字节闭合

旧半句 `47 B` → 新半句 `117 B`，净 **+70 B**；`playwright.config.js` `2248 → 2318 B`，同样 **+70 B**。把新半句精确还原为旧半句后，临时副本为 `2248 B`，SHA-256 **`6b56b356c910682c243a8105399d7ddbfc98eaadb07c6db62beadf702e2ee7a9`**，与 r2 记录的配置指纹相同。证明本轮只改了这一处注释。

---

## 3. 派生事实：`ledger/legacy-remediation-plan-closeout.md:10`

指纹是 plan 的派生事实，随 plan 变更；只改 L10 的指纹与同处说明，不改终局判定、审核链或其他行。

### 3.1 改前（L10）

```text
| 指纹 | 100950 B / 869 行 / SHA-256 `ee747fb86e3e693d75c031b815995915a7613b57d78f52a96974ebf296a0c744`（r1 登记载体修正后） |
```

### 3.2 改后（L10）

```text
| 指纹 | 101040 B / 869 行 / SHA-256 `d732ca55b3b96c2f9b93ace2644a7f68b429ba22b1733afbb569a157aa6296fa`（r1 登记载体修正后；r3 只改 §1.2 `1.3-17` 改法列的装配点表述） |
```

实测：`3931 B / 52 行 / 6a66b5d10a1c8363c5037f3c51b5929d4dfc6cab7dbe4c3c4c7a48f708c90488`；与 plan 的 `101040 B / 869 行 / d732ca55…` 一致。

---

## 4. 必跑命令与原样输出

### 4.1 方案指纹（PowerShell）

命令：

```powershell
(Get-Item ledger\legacy-remediation-plan.md).Length
(Get-FileHash ledger\legacy-remediation-plan.md -Algorithm SHA256).Hash
[System.IO.File]::ReadAllLines((Resolve-Path ledger\legacy-remediation-plan.md)).Count
```

输出：

```text
101040
D732CA55B3B96C2F9B93ACE2644A7F68B429BA22B1733AFBB569A157AA6296FA
869
```

### 4.2 closeout 指纹同步

见 §3.2：L10 已为 `101040 B / 869 行 / d732ca55…`，并补入「r3 只改 §1.2 `1.3-17` 改法列的装配点表述」。

### 4.3 装配点唯一性

命令：

```text
rg -n "装配点登记为" ledger/legacy-remediation-plan.md
```

输出（仅 1 行 / 1 处）：

```text
86:| 1.3-17 | L61 | `waterfall/routes.js:14/:15/:16` 导入 `createGates`／`createPriorityResolver`／`createUiPrefs`；实例化在 `:34`（gates）／`:40`（priority）／`:39`（ui-prefs） | **B** | 装配点登记为 `waterfall/domain.js`（M4 后域内装配折回该文件；审计时点为 `routes.js:14/:15/:16`），权威表述见 §3.3 与漂移说明。补**三行**（v1 写「两行」但列三行，O-08）：`→ crawl/gates.js#createGates`、`→ platform/priority.js#createPriorityResolver`、`→ crawl/ui-prefs.js#createUiPrefs` | P0 |
```

### 4.4 旧措辞消失

命令：

```text
rg -n "稳定形态" playwright.config.js
```

输出：

```text
（无输出，exit 1）
```

补充精确查看当前值：

```text
rg -n "事实 3" playwright.config.js
20:  //   事实 3：4 并发下 9 轮全量 7 绿（2 红为与本行无关的用例零等待竞态，另账；7 并发 5 轮仅 2 绿）；本行未改任何断言阈值、未用 retries／skip／test.slow()。
```

### 4.5 `node --test`

命令：

```text
node --test
```

输出末段：

```text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 21017.4371
```

`EXIT=0`。完整日志：`D:\tmp\r3-node-test.log`。

### 4.6 全量 e2e

命令：

```text
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard
```

**第二轮（通过）**，配置实际读取 `workers: 4`：

```text
Running 227 tests using 4 workers
...
  ok 226 [chromium] › tests\e2e\waterfall\waterfall.spec.js:316:1 › 663 F5 位置恢复沿用锚点路径（history.scrollRestoration 未被改写） (764ms)
  ok 227 [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 (856ms)

  227 passed (8.9m)
```

`EXIT=0`；`rg -c '^  ok '` = **227**，无 `x`／`failed`／`skipped`／`flaky`／`retry` 行。完整日志：`D:\tmp\r3-e2e-run2.log`。

两轮均在 227 条 `ok` 后停在 webServer（首轮 PID 41972、次轮 PID 38600，端口 15199）；按既有 teardown 现象停服后，runner 才打印末行。次轮停服后为 `EXIT=0`；首轮因上述 1 条红为失败退出。

**首轮（如实登记，不是代码改动）**：

```text
  x  164 [chromium] › tests\e2e\waterfall\paging.spec.js:129:1 › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0） (543ms)
    - Array []
      151 |     await p1.getByTestId('card-reveal').click();
    > 152 |     expect(multi.spawnCalls).toEqual([
  1 failed
  226 passed (6.9m)
```

该红是 O-3 已登记的「用例零等待读 `spawnCalls`」竞态，与本轮两处文本改动无关；未改测试、未加等待、未放宽断言，原命令重跑取得 227/0。完整日志：`D:\tmp\r3-e2e.log`。

### 4.7 四校验器末行

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=971
```

### 4.8 体积机检（gate 附加）

按 `.git/hooks/pre-commit` 的 12 个代码扩展名统计：

```text
CODE_COUNT=0
```

裸 `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }` 会命中两件既有数据表：`src/server/pinyin-table.json`（266981 B）、`src/server/tag-cn.json`（388749 B）。两者不在钩子扩展名内，HANDOFF 与 PLAYBOOK §13 已登记为数据豁免，不计入 `CODE_COUNT`。

---

## 5. 为什么这是措辞修正，不是功能改动

两处都是**非执行文本**：plan 的 §1.2 是方案登记记录，`playwright.config.js:20` 是注释；可执行的 `workers: 4,`、所有断言、阈值、驱动间隔、`src/` 与 `tests/` 均未改。O-1 只把一处陈旧登记值改成与 §3.3／L442 已有的权威事实一致；O-5 只把绝对化措辞改成实测事实。没有新增行为、分支、公开面或校验，也没有改变任何验收判定。

---

## 6. 五项逐条自证

1. **功能完整**：本轮不新增功能；两条观察均消除，原有 45 条登记账、§3.3 三行、§1.2 编号清单与全部 seq 证据未动；gate 实跑 `node --test` 0 fail、e2e 227/0、四校验器 PASS。
2. **模块化**：未改任何模块边界、依赖、职责或状态持有者；未新增 `extends`；`scope` 仅文本与注释，代码扩展名超限计数 0。
3. **禁止补丁套补丁**：没有另起「1.3-17 更正」节，没有新增第二套登记；直接修正原句，§3.3 仍是唯一权威登记表。
4. **禁止给不存在的东西加判定**：没有新增校验器、公开面、回退分支或兼容层；只改既有文字。
5. **必须留下良好的修改空间**：一处事实只保留一处登记值；plan 仅 +90 B、config 仅 +70 B，均可用上述「还原后哈希＝旧指纹」证明没有夹带。
