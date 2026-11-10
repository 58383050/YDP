# 一审报告：拆分 7 个超 20 KB 文件（r1）

判据 = 项目最高要求五项（AGENTS.md 顶部原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，不作为单批收口条件。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**。超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 本轮与 r1 的关系（落盘说明）

r1 的只读审核（第 1—7 项）在 `--permission-mode plan` 会话完成；当时 `node --test`、`node tools/verify-*.mjs` 与 `Write` 全被权限拒绝，第 8 项记「未执行」、结论 `FAIL/1`，报告全文暂存于 `C:\Users\24964\.codebuddy-accounts\codeg-team\workbuddy-intl1\plans\toasty-thunder-tesla-oDlND-l1.md`。收口轮以 `-y` 启动，命令与写文件均可用：复跑六条命令并把**实际输出原样抄入**本报告（未改写、未用施工方自述代替），第 8 项改判 PASS、原阻断关闭，结论改 `PASS/0`。本报告为 r1 的等价终态。

审对象＝「按既有职责边界拆分 7 个超 20000 B 文件」这一改动的实产；施工方交付物 `artifacts/B03/split20k-plan.md`、`artifacts/B03/split20k-report.md`。只读边界不变：未改 `src/`、`tests/`、`ledger/`、`artifacts/` 其它任何文件；未跑导出器；未 `git add/commit`；未新建子代理。

## 结论

**PASS / 阻断 0 项。**

第 1—7 项按只读证据逐项判 PASS。第 8 项「可运行」在收口轮复跑，`实际输出原样抄录见「实跑输出」`：

- `node --test` → `ℹ fail 0`（`ℹ tests 642` / `ℹ pass 641` / `ℹ skipped 1`），0 fail；
- 四校验器末行分别 `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B03` / `PASS ZERO-READER keys=582`；
- `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }` → 无输出行，count=0，最大文件 19133 B。

三项齐（0 fail、四校验器末行 PASS、体积 count=0），第 8 项改判 PASS，原「阻断 1（未执行）」关闭（关闭记录见「阻断明细」）。

主控附录实测（`node --test` 642/641/0/1、四校验器 PASS、size count=0、`git status` 105 行）经收口轮本席独立复跑全部核对一致；只读复核 `node --version` → `v24.21.0`（证明 node 在位，r1 的拒绝面是测试/校验器调用而非 node 本身）。复跑结果与附录一致，无阻断。

## 逐项判定

| # | 判项 | 结论 | 本席实测／只读证据 |
|---|---|---|---|
| 1 | 体积：`src/`、`tests/` 受检扩展名无 >20000 B 文件 | PASS | 收口轮独立复算：`Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 }` → 无输出行（工具回显 `(empty)`）；`... \| Measure-Object \| Select-Object -ExpandProperty Count` → `0`；`Sort-Object Length -Descending \| Select-Object -First 12` 实产最大 12 件，最大 `src/server/library/renamer.js` 19133 B，全部 ≤20000 B（原样输出见「实跑输出」）。逐文件读盘与 `split20k-report.md:21-44` 对照表一致：宿主最大 `ArtistPanel.vue` 18700、`review.js` 16514、`ReviewItem.vue` 18545、`refresh.test.js` 12836；新增最大 `confirm.js` 11243 |
| 2 | 切分依据是既有职责/功能边界 | PASS | 各新文件在 `split20k-plan.md:9-12 / 28-32 / 40-41 / 53-57 / 65-68 / 76 / 84-85` 逐文件登记「一句职责」；簇按规则/seq 语义切：473·481·484·485·487·489 结论应用、482·483·486·488 纠错、494·495 闸门、492·493 撤销（`decisions-*.test.js`）；seq 92 资格 / 93 槽 / 94 仲裁（`port-pool-*.test.js`）；工作台按交互面 list/decide/failure。未见按行数均分、字母序、「前 200 / 后 200 行」切法。两处书面「未做」判定见下方「附」 |
| 3 | 没有造新层 | PASS | 新文件全部落在既有目录（`src/server/attribution/`、`src/web/artist-panel/`、`src/web/review/`、`tests/integration/attribution/`、`tests/unit/platform/`、`tests/unit/web/`、`tests/e2e/`、`tests/e2e/fixtures/`、`tests/integration/platform/`），无新增目录层级；全仓 grep `export {...} from` / `export * from` / `module.exports =` → No matches found，无纯转发垫片；kind 分派 switch 留在 `review.js`（`split20k-plan.md:20`），`tests/unit/attribution/dependency-direction.test.js:71-76` 机检 `'work_owner_pending'` 字面量仅此一份（`review.js:22/72/142`），无第二并行命名空间 |
| 4 | 导出面不扩张 | PASS | 消费面契约未变：`src/server/attribution/routes.js:71` 仍 `() => review.exportRecords()`、`:78` 仍 `({ body }) => review.importRecords(body)`；`review.js:21/31/41` 的 `KINDS`/`VERDICTS`/`createReviewServices` 返回对象不变。`confirm.js` 的 8 个导出（6 个写入体 + `sha256Of`/`latestRepairPlan`）只由 `review.js:16` 调用，`transfer.js:8/22` 的 `exportRecords`/`importRecords` 只由 `review.js:17` 调用。新增模块逐个有真实调用方：`panel-model.js`←`ArtistPanel.vue:97`＋`tests/unit/web/artist-panel-model.test.js:16`；`item-model.js`←`ReviewItem.vue:131`；`PanelList.vue`←`ArtistPanel.vue:100`；`_decide-helpers.js`←4 个 decisions 文件 `:9`；`port-pool-helpers.js`←4 个 port-pool 文件 `:7-8`；`workbench-seed.js`←3 个 spec；`_refresh-helpers.js`←`refresh.test.js:21`＋`refresh-verify.test.js:11`。原 `decisions.test.js` L6 无使用方的 `writeBinding` 导入未复制（`split20k-plan.md:34`），符合第 4 项「不放无调用方的公开面」。无内部函数被提升为无调用方的公开面 |
| 5 | 行为等价（生产语义与测试断言语义） | PASS | 无 `git` 基线可比：7 个原文件均从未提交（`git log --all` 空、`git ls-tree` 中不存在，全部 `??`），故按读文件＋用例计数＋断言核对。用例数逐簇对平：decisions 21＝8+4+5+4、port-pool 27＝9+6+6+6、workbench 17＝7+5+5、refresh 10＝8+2，无用例丢失；所读断言均为实断言（status、`body.error`、repo 状态 `deepEqual`、409 `not_undoable`／`conflict_paused`、400 `missing_main_artist`、SQLite trigger 触发 `audit_failure` 事务回滚），未见删除/弱化；`tests/` 内唯一 `t.skip()` 为既存 `tests/unit/platform/port-qualification.test.js:201`（与本次 `ℹ skipped 1` 吻合），非本次引入。`review.js` 的 `exportRecords`/`importRecords` 为委托同签，`transfer.js:22` 保留 `invalid_records` 校验与单事务 upsert＋`import_reference` 证据，入口/副作用/错误路径不变；`records-io.test.js` 仍走真实端点 #8/#9 |
| 6 | 依赖方向（无环、领域不向上依赖 UI） | PASS | `review.js → confirm.js / transfer.js`；confirm 只 import `node:crypto`、`../errors.js`、`../identity/binding.js`、`./ownership.js`，transfer 只 import `../errors.js`，均不反向 import `review.js`；`tests/unit/attribution/dependency-direction.test.js:83` 机检服务端 import 图无环。`panel-model.js` / `item-model.js` 零 import（纯函数），由组件向下引用，无领域→UI 反向边；helper 只被同目录测试引用，无环 |
| 7 | 无补丁痕迹 | PASS | grep `legacy\|compat\|_old\|part2\|part1\|shim\|re-export\|reexport` 仅命中既存业务字面量：`protocol_compat`（注册阶段名）、`records-io.test.js` 中 `'legacy'`／`plan-legacy` 测试数据，均非本次引入；无 `*.orig/.bak/.pre/.tmp/.save/.backup` 文件；`decisions.test.js`、`port-pool.test.js`、`review-workbench.spec.js` 三本体已从磁盘删除，未留仅作兼容的转发壳；`review.js`/`ArtistPanel.vue`/`ReviewItem.vue`/`refresh.test.js` 仍为实实现而非空壳 |
| 8 | 可运行：`node --test` 0 fail，命令＋实际输出抄入报告 | PASS | 收口轮以 `-y` 启动复跑六条命令，**实际输出原样抄录于「实跑输出」**（未改写、未用施工方 `split20k-report.md:53-70` 自述代替）：`node --test` 汇总行 `ℹ fail 0`，四校验器末行均 `PASS`，体积命令无输出行且 count=0 → 0 fail、四校验器 PASS、count=0 三项齐，判 PASS。r1 曾因 `--permission-mode plan` 权限拒绝记「未执行」，其阻断已关闭，见「阻断明细」 |

### 附：施工方两处书面「未做」的判定（`split20k-plan.md:19 / :47`、`split20k-report.md:17`）

- **`reversal.js` 未抽**：正当，且正是「为拆而拆」的反面。`review.js` 拆后 16514 B（`split20k-report.md:23`；收口轮 `Sort-Object` 实产复核同为 16514），距上限 3450 B；再抽撤销簇不对应新的既有职责边界，只会增加一层搬运与调用面，触第 4/5 项。无 >20000 B 风险。
- **`cssVars` 留在 `ArtistPanel.vue`**：正当。`panel-model.js` 须保持零 import 才能被 `node --test` 裸加载（`tests/unit/web/artist-panel-model.test.js` 已证，收口轮 `node --test` 中该用例 `✔` 通过），tokens 是 UI 呈现值而非领域逻辑；若搬入 `panel-model.js` 需裸 JSON import，反而破坏「领域可脱离 UI 测试」。宿主 18700 B（收口轮实产复核），余量 1300 B，无 >20000 B 风险。

### 观察项（非阻断，不计入阻断数）

- `split20k-report.md:92` 写「新增 18 个文件」，其 `:33-44` 表格实列 22 个（含 4 个共用 helper）；属施工报告文字与自身表格计数不一致，逐文件字节均 ≤20000 B 且本席 count=0 实测成立，不属八判项，不计阻断。
- 派单正文把 kind 字面量机检指向 `tests/unit/account-health/dependency-direction.test.js`，实产在 `tests/unit/attribution/dependency-direction.test.js:71-76`（施工方方案 `split20k-plan.md:20` 引用正确）；属派单路径笔误，非改产缺陷，不计阻断。

## 阻断明细

### 阻断 1（原「第 8 项可运行未执行」）— 已关闭

- **`文件:行`**：r1 报告 `## 逐项判定` 第 8 项（原为「未执行」）；判据入口 `AGENTS.md` §6「可重复验证入口」与最高要求 1 第一段②（gate 全绿）；施工方自报 `artifacts/B03/split20k-report.md:53-70` 未被用作本席实测。
- **原文摘录（r1 原判留痕）**：
  - 工具拒绝原文（r1 会话 `--permission-mode plan`）：`Permission to use PowerShell has been denied because this tool requires approval but permission prompts are not available in non-interactive mode.`／`Permission to use Bash has been denied because this tool requires approval but permission prompts are not available in non-interactive mode.`
  - r1 判项 8 原文：`node --test` 0 fail（命令与实际输出必须抄进报告；若本席不能执行，写「未执行」如实记且不得写成通过）。
- **违反五项中的哪一项（r1 原判）**：第 **1** 项「功能完整」——其第一段②把 gate 全绿（`node --test` 0 fail、`>20000 B` count=0、四条校验器末行 PASS）列为批次收口判据，且要求「落地有可运行证据（`文件:行`、测试用例名，或 `命令 + 实际输出`）」。r1 对 `node --test` 与四校验器无独立实测，第 8 项无「命令 + 实际输出」可抄，故不能判 PASS，构成证据阻断。（非代码缺陷，不触第 2—5 项；`src/`、`tests/` 无需改动。）
- **怎么改 / 关闭结果**：收口轮以 `-y` 启动复跑六条命令，实际输出**原样抄录于「实跑输出」**。实测：`node --test` `ℹ fail 0`；四校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B03`、`PASS ZERO-READER keys=582`；体积命令无输出行、count=0、最大文件 19133 B。三项齐 → 第 8 项改判 PASS，本阻断关闭，不改产品代码。
- **剩余阻断**：0。

## 实跑输出（收口轮，原样抄录）

下列输出为收口轮实跑原样抄录。五条 `node` 命令前置 `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; $OutputEncoding = [System.Text.Encoding]::UTF8; chcp 65001 | Out-Null` 以修正 PowerShell OEM 代码页把非 ASCII 显示为 `?` 的问题（未前置时首轮 `node --test` 同为 `tests 642 / pass 641 / fail 0 / skipped 1`，`duration_ms 9583.7945`）；`Select-Object -Last N` 仅截取末 N 行，行内容未改动、数字未改写。

#### 1. `node --test`

命令：`node --test | Select-Object -Last 12`

```
✔ panel-model 纯函数可在无 DOM 环境加载并执行（领域脱离 UI） (17.7241ms)
✔ B07 未知结果文案唯一定义：feedback.js 一处定义，三组件 import 共用、不本地复制 (4.7356ms)
✔ 499 三种精确形态解析：列表、按 itemId 深链、按 sharedIssueId 深链 (3.4122ms)
✔ 499 定位器不猜测匹配：非精确形态一律回 home，不按名称/前缀/部分匹配定位 (0.6509ms)
ℹ tests 642
ℹ suites 0
ℹ pass 641
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 9385.0015
```

#### 2. `node tools/verify-batch-plan.mjs`

命令：`node tools/verify-batch-plan.mjs | Select-Object -Last 3`

```
  B04  S14                                取消旧持久任务队列的独立用户导航/页面，将逐任务运行、排队、失败、重试、恢复的真实状态和详情

PASS V1–V7
```

#### 3. `node tools/verify-schedule.mjs`

命令：`node tools/verify-schedule.mjs | Select-Object -Last 3`

```
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
```

#### 4. `node tools/verify-batch-table.mjs B03`

命令：`node tools/verify-batch-table.mjs B03 | Select-Object -Last 3`

```
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：待依赖 34 / 未实现 82 / 已实现 80
PASS BATCH-TABLE B03
```

#### 5. `node tools/verify-readers.mjs`

命令：`node tools/verify-readers.mjs | Select-Object -Last 3`

```
  TEST_ONLY  buildEntries.rowKey  (src/web/artist-panel/panel-model.js:83)  src=0 tests=3
  TEST_ONLY  buildEntries.rowKey  (src/web/artist-panel/panel-model.js:88)  src=0 tests=3
PASS ZERO-READER keys=582
```

#### 6. `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }`

命令（原样）：`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }`

输出：无输出行（工具回显 `(empty)`）。

补充计数，命令：`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 } | Measure-Object | Select-Object -ExpandProperty Count`

```
0
```

独立复算最大 12 件，命令：`Get-ChildItem src,tests -Recurse -File | Sort-Object Length -Descending | Select-Object -First 12 @{N='File';E={$_.FullName.Replace((Get-Location).Path + '\','')}},Length | Format-Table -AutoSize`

```

File                                                  Length
----                                                  ------
src\server\library\renamer.js                          19133
src\web\artist-panel\ArtistPanel.vue                   18700
src\web\review\ReviewItem.vue                          18545
tests\unit\platform\works-admission.test.js            18080
tests\integration\platform\row13-cross-source.test.js  17988
src\server\identity\repository.js                      17292
tests\integration\account-health\actions.test.js       17287
src\server\platform\port-pool.js                       16951
src\server\attribution\review.js                       16514
tests\e2e\artist-panel\other-sources.spec.js           16490
src\web\review\ReviewWorkbench.vue                     15981
src\server\platform\accounts\login.js                  15567


```

FINAL: PASS/0
