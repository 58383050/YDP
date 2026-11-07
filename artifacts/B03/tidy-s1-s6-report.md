# tidy S1—S6 存量审查报告（append-only）

> 本文件 append-only：本轮及后续 tidy 轮在文末续写，不覆盖、不删改已有节。
> 镜像 `D:\tmp\b03r7-exec-k1` 可写；仓库 `D:\program files\tools\codeg-YDP` 只读。
> 本轮是**体检，不是整改**：除 T5-1 工具（仅镜像 `tools/verify-readers.mjs`）外，
> 未删除、未拆分、未重命名、未修改任何产品代码 / 测试 / 文档；仓库 `git status` 为空。
> 所有清单交用户逐项点头后才整改。所有数字以已落盘 `*.json` 实测为准，未重跑已完成的扫描。

判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

---

## r1（2026-11-07，S1—S6 存量审查首轮；上轮 30 分钟驱动超时中断后的续办轮）

来源：`artifacts/B03/prove-it-tidy-接入-预置.md` §5（S1—S6 编排）与 tidy 技能原件。
续办范围：核 S1/S3 结论（缺的补做）、核 S6、汇总全部已落盘证据写本报告。

### 0. 与上轮任务文字的实测偏差（可核事实，先列，不得静默写成一致）

| # | 任务文字 | 落盘实测 | 证据 | 处置 |
|---|---|---|---|---|
| D1 | S1「已知首批 2 个」超标文件 | 实测 **3 个**（新增 `renamer.test.js` 56843 B） | `tidy-s1.json`（本轮补做）；`git cat-file -s` | 如实登记 3 个，含第 3 个的拆分建议；不删不并重 |
| D2 | S5「改名→通过，10/10 结果」 | 落盘 `tidy-s5.json` **cOk=9**（改名 9/10），#3 `buildRepairPlan` 改名 `exit=1 fail=2` | `tidy-s5.json` / `tidy-s5.log`；根因见 §S5 | 不虚报 10/10、不重跑；根因判定为**变异工具选点失当**（改到了返回对象的简写公开键），非垃圾测试、非产品缺陷，交主控裁定 |
| D3 | S6「AGENTS.md ≤100 行，现 67」 | REPO `AGENTS.md` 实测 **150 行 / 11832 B**（sha256 `e458cf72…`），>100；「现 67」不成立 | `tidy-s6.cjs` 实测（wc-l 口径 150、末行换行 true） | 如实登记 150 行 + 2 项缺失；行数超标本身列为不达标项 |

补充：上轮 `tidy-s5.cjs` 在超时前已把 src/tests 全树逐字节还原，本轮独立复核通过（`tidy-s6.cjs` → `OK=82/82 BAD=0 总字节=464292`，`tidy-baseline.json` count=82 / totalBytes=464292）。

---

## S1 文件大小清单（>20000 B，口径：`git ls-files -- src tests` 逐个 `git cat-file -s HEAD:<f>`）

落盘：`tidy-s1.json`（本轮补做）。总文件 82，阈值 20000 B，超标 **3** 个，全部为测试文件：

| # | 字节 | 文件 | 类型 |
|---|---|---|---|
| 1 | 56843 | `tests/integration/library/renamer.test.js` | integration |
| 2 | 22593 | `tests/e2e/account-buttons.spec.js` | e2e |
| 3 | 20300 | `tests/integration/account-health/runner.test.js` | integration |

（未超标中最大：`src/server/library/renamer.js` 19133 B、`tests/integration/account-health/actions.test.js` 17287 B——登记但不列入本清单。）

**按功能拆分的建议切分点（只建议，不执行；边界取真实 test() 行号）：**

- **`renamer.test.js`（56843 B，26 个 test 块）** —— grep 边界：`:17/:61/:93/:118/:139/:158/:185/:200`（基础规则族）、`:227/:247/:273/:305/:331/:367`（D019 子目录族）、`:423…:877`（GM-006/291/293 权威回退与有界重试族）、`:939/:1006`（移除清理族）。建议切 4 份：`renamer-core.test.js`（seq 565/567/589/590/591/593）、`renamer-subdir.test.js`（D019:36/42/43）、`renamer-rollback.test.js`（GM-006/291/293 回退链）、`renamer-removal.test.js`（GM-061/175）。
- **`account-buttons.spec.js`（22593 B，20 个 test 块）** —— grep 边界：`:59…:238`（174—184 视觉/色值/尺寸断言族）、`:240…:末`（裁定三 + r4/r5/r6 交互·持久化·真实 DB 写族，`:240/:257/:275/:288/:304/:328/:352/:371/:383`）。建议切 2 份：`account-buttons-visual.spec.js`（G-CAND-182…192）、`account-buttons-interaction.spec.js`（r4/r5/r6 / 裁定三）。
- **`runner.test.js`（20300 B，21 个 test 块）** —— grep 边界：`:11…:197`（152/166/148/149/151/173/159/160/164/168/150/155/158/172/144/560 基础探活规则族）、`:210…:末`（r3/r4/r7 证据族：`:210` 作废审计落库、`:236/:250/:263` 真实 429、`:282` 重启读回、`:320/:361` r7 收口）。建议切 2 份：`runner-core.test.js`、`runner-evidence.test.js`。

判据回 §5/S1：清单交用户点头后按功能拆分，**不压缩、不生成代码绕过**，拆分完跑全量测试。本轮零执行。

---

## T5-1 工具说明 + 反向验证证据（唯一允许的新文件）

**交付物**：镜像 `tools/verify-readers.mjs`（307 行，ESM `.mjs`，与既有 `tools/verify-*.mjs` 同风格；依赖 `@babel/parser`，已在 node_modules，**未新增依赖**）。仅交付文件 + 反向验证证据，**本轮不集成进仓库校验链**（依 §T5-1）。

实现要点（读 `tools/verify-readers.mjs:1—19` 头注释 + `:263—307` 判定段）：
- 产出面：`src/**/*.js` 每个 export 函数「返回值流」上的对象字面量键路径（含嵌套、赋值后 return、视图投影 `rows.map(r=>({…}))`）；`fetch(url,{redirect})` / `mkdir(...,{recursive})` / `new Vuetify({theme})` 等内部选项对象不算产出面（避误报，守「宁可漏不可吵」）。
- 消费面：`src/` 与 `tests/` 的 `.js` 分开计数，按**属性名全局计数、不归因对象**；`MemberExpression.property`（含 `obj['key']` 字符串下标）、`OptionalMemberExpression`、`ObjectPattern` 解构键；动态下标取不到名字则不计（只漏报不误报）。
- 判定三档（`tools/verify-readers.mjs:277—281`）：`src=0 && tests=0` → `ZERO_READER`（阻断）；`src=0 && tests>0` → `TEST_ONLY`（登记，不阻断）；其余通过。**不设白名单**（最高要求第 4 项）。
- 末行固定 `PASS ZERO-READER keys=<n>` 或 `FAIL ZERO-READER hits=<n>`（`:303—307`）。

**当前基线判定（落盘 `t5-reverse.json` / `t5-reverse.log`）**：`判定：ZERO_READER 5 / TEST_ONLY 47 / 通过 261`，末行 `FAIL ZERO-READER hits=5`。
注意：工具对当前仓库**并非 PASS**，而是报出 5 条真实零读者键（全在 `src/server/library/repair.js`），这是 S2 的发现项，不是工具失败：
- `buildRepairPlan.fileName`（`repair.js:39`）src=0 tests=0
- `buildRepairPlan.expectedSize`（`repair.js:43`）src=0 tests=0
- `applyRepairPlan.operations`（`repair.js:94` / `:88` / `:55`，3 处）src=0 tests=0

**反向验证证据（`t5-reverse.log` 末段原文，逐字）**：

```
=== 还原后基线 ===
  末行: FAIL ZERO-READER hits=5
  ZERO_READER 行数（含汇总行）: 6
  判定：ZERO_READER 5 / TEST_ONLY 47 / 通过 261
  ZERO_READER buildRepairPlan.fileName  (src/server/library/repair.js:39)  src=0 tests=0
  ZERO_READER buildRepairPlan.expectedSize  (src/server/library/repair.js:43)  src=0 tests=0
  ZERO_READER applyRepairPlan.operations  (src/server/library/repair.js:94)  src=0 tests=0
  ZERO_READER applyRepairPlan.operations  (src/server/library/repair.js:88)  src=0 tests=0
  ZERO_READER applyRepairPlan.operations  (src/server/library/repair.js:55)  src=0 tests=0

=== 判定汇总 ===
  组 A 各次末行: ["FAIL ZERO-READER hits=5","FAIL ZERO-READER hits=5","FAIL ZERO-READER hits=5","FAIL ZERO-READER hits=5"]
  组 B 各次末行: ["FAIL ZERO-READER hits=6","FAIL ZERO-READER hits=6","FAIL ZERO-READER hits=6","FAIL ZERO-READER hits=6"]
  组 B 每次相对基线(5)新增 = [1,1,1,1]
  全部还原后基线末行 = FAIL ZERO-READER hits=5
```

反向验证做法与结论（`t5-reverse.cjs` / `t5-reverse.json`，8 次探针全部 `restoredOk:true`）：
- **组 A**（用 r17b 删掉的派单原名 `body`/`faults`/`lastVerdict`/`at` 加回）：4 次末行均 `hits=5`，未新增 ZERO_READER。原因：工具按属性名全局计数、不归因对象，这些同名键在别处有真实读者（`r.body.applied`、`state.faults`、`rec.plan.lastVerdict`、`result.at`），属 §T5-1 明示的**漏报侧**。`lastVerdict` 两次被判 `TEST_ONLY`（`probe-plan.js:41/:68`，src=0 tests=16）。
- **组 B**（同名改用零读者探针键 `tidyProbeBody/tidyProbeFaults/tidyProbeLastVerdict/tidyProbeAt` 加回 4 个槽位）：4 次末行均 `hits=6`，相对基线每次 **+1**，且各自单列为 `ZERO_READER`（`http-get.js:39` / `probe-runner.js:125` / `query.js:72` / `human-actions.js:19`）。证明工具能逐键检出新增的零读者键。
- 全部加回逐字节还原后回到基线 `hits=5`；`tidy-s6.cjs` 独立复核全树 82/82 一致。

诚实登记：原 §T5-1 验收文字预期「加回 4 键必须报 4 条 ZERO_READER；删掉还原必须 PASS」。实测**未达该字面预期**——组 A 因全局计数的漏报侧未单列 4 条（已改用组 B 唯一探针键达成逐键检出），且基线本身是 `FAIL hits=5`（5 条存量真实零读者键），删掉还原不会变 PASS。这两点如实登记，交主控裁定是否调整验收口径或先整改 5 条存量键；工具本身能检出、能还原，判定逻辑无误。

---

## S2 死代码表（零引用导出 / 函数 / 文件，逐条 grep 证据）

落盘：`tidy-s2.json`。汇总（实测）：`src .js=36`，导出 `exportCount=98`，语料 `corpusCount=82`，`importCount=475`；namespace import 1 处（`tests/integration/identity/binding.test.js:17` → `binding.js`，按目标模块单独处理，未全局豁免）；**零引用导出 0**、**零引用文件 0**。

**「仅 tests 引用」导出 10 条（src=0，逐条 grep 证据取自 `tidy-s2.json.testOnlyExports[].evidence`）**：

| 导出 | 定义位置 | src/test/tool/importHits | grep 证据（路径:行） |
|---|---|---|---|
| `cumulativeCheckDays` | `probe-plan.js:24` | 0/2/0/1 | `tests/unit/account-health/probe-plan.test.js:14`、`:58` |
| `planAfterCatchup` | `probe-plan.js:61` | 0/3/0/1 | `probe-plan.test.js:17`、`:64`、`:102` |
| `registerArtist` | `binding.js:45` | 0/29/0/5 | `tests/integration/identity/_fixture.js:6/:46/:47`；`binding.test.js:8`、`repository.test.js:4` |
| `confirmArtist` | `binding.js:55` | 0/4/0/2 | `binding.test.js:10/:201`；`repository.test.js:7` |
| `autoAssociate` | `binding.js:156` | 0/25/0/3 | `binding.test.js:9/:34/:57`；`repository.test.js:4`、`routes.test.js:9` |
| `applyArtistNames` | `names.js:22` | 0/21/0/4 | `names.test.js:5/:18/:28`；`repository.test.js:14`、`routes.test.js:15` |
| `renameArtist` | `names.js:34` | 0/10/0/3 | `_fixture.js:7/:48/:49`；`names.test.js:4`、`transaction.test.js:8` |
| `falsifyAlias` | `names.js:68` | 0/7/0/2 | `names.test.js:6/:32/:130`；`transaction.test.js:8` |
| `restoreAlias` | `names.js:78` | 0/5/0/2 | `names.test.js:9/:42`；`transaction.test.js:13` |
| `buildRepairPlan` | `library/repair.js:22` | 0/3/0/1 | `tests/integration/library/routes.test.js:9/:114/:150` |

**并入 T5-1 结果**（依 §S2「T5-1 的 ZERO_READER/TEST_ONLY 结果并入此表」）：
- `ZERO_READER` 5 条：`buildRepairPlan.fileName`（`repair.js:39`）、`buildRepairPlan.expectedSize`（`:43`）、`applyRepairPlan.operations`（`:94/:88/:55`）—— src=0 tests=0，无调用方公开面，最高要求第 4 项候选，交用户裁定。
- `TEST_ONLY` 47 条：工具基线汇总档（`t5-reverse.json` 判定行），逐行清单未单独落盘，本轮**不重跑**工具补列（守「不要重跑已完成的扫描」）；已知既有实例 `hideButton` 经本轮独立 grep 复核：`human-actions.js:19/:34` 产出、`tests/unit/account-health/human-actions.test.js:30` 唯一消费 → src=0 tests>0，与 §T5-1 所述一致。

判据回 §5/S2：表交用户点头后删除；`git` 里仍有历史。本轮零删除。

---

## S3 同一规则只放一处（以 `ledger/rules.jsonl` 的 seq 为键，M0—M2 存量面 `src/`）

落盘辅助：`tidy-s3.cjs` / `tidy-s3b.cjs`（seq→id 解析）。产出重复表 **4 组**，其中第 1 组为已知待裁项「只登记」：

| 组 | seq（rules.jsonl） | 同一事实 | 实现位置 A | 实现位置 B / 多处 | 性质 |
|---|---|---|---|---|---|
| 1（**已知待裁，只登记**） | 175/176（G-CAND-183/184）；1019/1020（F17-UI04-ACCOUNT-COLOR-V01/V02） | 主色 `#A54438` / `#66509B` | `src/web/shell/tokens.json:24/:27`（唯一出处）；`SourceButtons.vue:75/:76` 经 `AB.fault.main`/`AB.identityPending.main` 只读引用 | `tests/e2e/account-buttons.spec.js:12/:13` 硬编码 `rgb(165, 68, 56)` / `rgb(102, 80, 155)`（等值） | 「独立判据」还是「重复表示」**由用户裁定**，不自合并 |
| 2 | 179（G-CAND-187）/182（G-CAND-190）；1023（V05）/1026（V09） | 尺寸 2px 边框 / 6px 紫点 | `tokens.json:21/:22`（`stateBorderWidthPx:2`/`secondaryDotSizePx:6`）；`SourceButtons.vue:77/:78` 读常量 | `account-buttons.spec.js:136/:164/:194/:206/:209` 硬编码 `'2px'`、`:183/:184` 硬编码 `6` | 与组 1 同型（e2e 数值字面量 vs token），登记交裁定 |
| 3 | 145（G-CAND-152）；故障归因簇（166/174 等，见 `faults.js` 注释锚点） | 故障 kind 字面量 `homepage_404` / `identity_pending` | `src/server/account-health/faults.js:12` 导出唯一常量 `HOMEPAGE_FAULT_KIND='homepage_404'`（`probe-runner.js:13/:24/:65` 引用之） | `SourceButtons.vue:82/:83/:121/:122/:123/:127/:143/:144/:149/:150` 多处重写字面量；`migrations/006_…sql:9` 默认值 `'homepage_404'`；`identity_pending` 无共享常量、仅 UI 字面量 | 同一事实多处表示（最高要求第 5 项），登记交裁定 |
| 4 | 145（G-CAND-152，停用隐藏） | 停用账号隐藏来源按钮 | `human-actions.js:10/:13/:19/:34`：`state==='disabled'` + `hideButton` 标志 | `SourceButtons.vue:110`：`v.state !== 'disabled'` 过滤 | 服务端产出标志（且 `hideButton` 为 TEST_ONLY，见 §S2）与 UI 过滤两处判定同一规则，登记交裁定 |

seq 解析证据（`tidy-s3b.cjs`）：G-CAND-152→145、183→175、184→176、187→179、190→182、191→183；F17-UI04-ACCOUNT-COLOR-V01→1019、V02→1020、V05→1023、V09→1026。色值/尺寸/停用/kind 的证据行号均取自本轮 `grep -rn`（见上表）。

判据回 §5/S3 + 禁止项 4：每条规则只剩一个出处、测试仍全绿；**tidy 的每一步删除必须先给用户清单并获得点头，主控不得代裁**。本轮零合并、零删除、零改断言。

---

## S4 注释与过期文档清单（复述代码类；讲「为什么」的不列）

落盘：`tidy-s4.json`。实测汇总：注释总数 **914**；含理由词/规则锚点（**留，不列**）**653**；复述代码候选 **246**；草稿类文档 **3**。

- **复述代码候选 246 条**（按文件，`tidy-s4.json.restate` 实测分布，节选高位；全量在 json）：
  `tests/integration/library/renamer.test.js` 41、`src/server/library/renamer.js` 24、`tests/integration/library/routes.test.js` 10、`tests/integration/library/scanner.test.js` 8、`human-actions.js`/`probe-runner.js`/`account-health/repository.js`/`library/naming.js`/`runner.test.js`/`path-config.test.js` 各 7 …（余见 `tidy-s4.json`，合计 246）。
  样例（带 path:line）：`faults.js:3`（「172：画师列表错误文字入口与 F13…」）、`faults.js:22`（「166 T04=B / 144 / 173 / 152…」）、`human-actions.js:15`（「154 R08=A：首次 30 天…」）。
  **诚实口径**：246 是 `tidy-s4.json` 的宽口径候选数，其中混有带 seq/G-CAND 数字锚点的「为什么」注释；上轮附加分析曾给出精修切分「含数字已排除 = 103」「与紧邻代码行高度相似 = 38」。两项精修数为上轮会话内分析、**未单独落盘**，故本轮只以落盘的 246/653/914 为准，不把 103/38 当落盘实测。是否删、删哪条一律交用户逐项点头。
- **草稿类文档 3 份**（`tidy-s4.json.drafts`，只列草稿；`artifacts/` 与 `fill.json` 是审核证据，**不在本列**）：
  `m03-r12-work.md` 298695 B、`r15-draft.md` 332650 B、`r17-snip-s65-old.txt` 410 B。
- 「讲为什么的留」653 条（含规则锚点）**不列入清单**；「与代码不符的按代码改」本轮只列不动。

---

## S5 测试有效性（M0—M2 十条关键规则变异抽样，全部镜像内、逐字节还原）

落盘：`tidy-s5.json` / `tidy-s5.log` / `tidy-baseline.json`；工具 `tidy-s5.cjs`。
全树基线：82 文件 / 464292 字节；变异后 `PASS BASELINE 逐字节一致（82 文件 / 464292 字节）`，本轮 `tidy-s6.cjs` 独立复核 `OK=82/82 BAD=0`。

十条记录（A 弄坏实现→测试须失败；B 改回→须通过；C 只改内部变量名→须照样通过）：

| # | 规则 | 实现位置 :: 函数 | 测试文件 | A（弄坏→失败） | B（改回→通过） | C（改名→通过） | 还原 |
|---|---|---|---|---|---|---|---|
| 1 | 592 本地目录名非法字符替换 | `naming.js :: toFolderName` | `tests/unit/library/naming.test.js` | exit=1 fail=3 已捕获 | exit=0 | exit=0 `name→nameTidy`(4) | SHA 一致 |
| 2 | 566 文件名旧名→标准名解析 | `naming.js :: parseImageName` | `tests/unit/library/naming.test.js` | exit=1 fail=3 已捕获 | exit=0 | exit=0 `m→mTidy`(3) | SHA 一致 |
| 3 | 497 本地归档纠错待办清单 | `repair.js :: buildRepairPlan` | `tests/integration/library/routes.test.js` | exit=1 fail=2 已捕获 | exit=0 | **exit=1 fail=2**（未通过）`items→itemsTidy`(3) | SHA 一致 |
| 4 | M2 图库路径配置 | `path-config.js :: createPathConfig` | `path-config.test.js` | exit=1 fail=4 已捕获 | exit=0 | exit=0 `pauses→pausesTidy`(5) | SHA 一致 |
| 5 | M2 图库扫描同步 | `scanner.js :: createScanner` | `scanner.test.js` | exit=1 fail=6 已捕获 | exit=0 | exit=0 `name→nameTidy`(11) | SHA 一致 |
| 6 | M2 图库存在性同步 | `presence.js :: createPresence` | `presence.test.js` | exit=1 fail=3 已捕获 | exit=0 | exit=0 `root→rootTidy`(2) | SHA 一致 |
| 7 | M2 图库移除清理 | `removal.js :: createRemoval` | `removal.test.js` | exit=1 fail=6 已捕获 | exit=0 | exit=0 `cleanups→cleanupsTidy`(4) | SHA 一致 |
| 8 | 537/538 人工绑定优先与写入 | `binding.js :: writeBinding` | `binding.test.js` | exit=1 fail=10 已捕获 | exit=0 | exit=0 `rows→rowsTidy`(3) | SHA 一致 |
| 9 | 537 身份冲突归组 | `conflicts.js :: detectConflicts` | `conflicts.test.js` | exit=1 fail=10 已捕获 | exit=0 | exit=0 `repo→repoTidy`(3) | SHA 一致 |
| 10 | M0 HTTP 请求处理入口 | `http.js :: createHandler` | `http.test.js` | exit=null fail=null（进程在变异态下未正常结束，按 `exit!==0` 判已捕获） | exit=0 | exit=0 `url→urlTidy`(5) | SHA 一致 |

**汇总（落盘 `tidy-s5.json` 实测）**：变异捕获 **10/10**、改回通过 **10/10**、改名通过 **9/10**、逐字节还原 **10/10**；垃圾测试候补 0 条（无 A 相位漏捕）。

**#3 改名相位未通过的根因（如实登记，非垃圾测试、非产品缺陷）**：
`buildRepairPlan` 的返回是 `return { items, count: items.length }`（`repair.js:49`）——`items` 既是局部变量，又是返回对象的**简写公开键**（对外契约的一部分）。`tidy-s5.cjs:108—109` 的注释与代码明示「shorthand 属性 key/value 是同一节点，必须一起改名（`{ items }` → `{ itemsTidy }`）」且不跳过 shorthand 键；因此该次「改名」实际把返回对象的键从 `items` 改成了 `itemsTidy`，**改动了对外契约，而非只改内部变量名**。`routes.test.js` 读 `plan.items` 故失败。结论：这是**变异工具选点失当（选了返回契约键作改名目标）**，不构成「实现耦合」，不应据此判 `routes.test.js` 为垃圾测试；也不修改任何产品代码。交主控裁定：是否在后续 tidy 轮对 #3 换用真正的内部局部变量（非返回键）复验 C 相位。本轮按「不要重跑已完成的扫描」**未重跑**。

---

## S6 提交面（AGENTS.md 行数与达标状态 + 缺失项清单）

实测（`tidy-s6.cjs`，REPO 只读）：
- `AGENTS.md`：**150 行 / 11832 B**，`wc -l` 口径 150、末行换行 true、sha256 `e458cf72…`。任务文字「≤100 行，现 67」→ 实测 150，**已超 100 上限**，且「现 67」与实测不符（见 §0 D3）。
- 缺失项 **2**（`tidy-s6.cjs` 全文关键词检索 0 命中）：
  1. 规则表 `| 规则 | 由什么拦住 |`（prove-it 要求；`AGENTS.md` 现有「文件分区」「权威顺序」等表，无此表）。
  2. 路标行：指向本单（`artifacts/B03/prove-it-tidy-接入-预置.md`）与 `artifacts/<批次>/prove-it-验收.md` 的一行（`路标` / `prove-it-验收` 关键词均 0 命中）。
- 全局 MCP / skill / 插件清单：**由主控自办，本席不做**（依本轮任务「全局工具清单由主控自办，你不用做」及 §T5 仅建议不执行）。

（附注：镜像 `AGENTS.md` 为 145 行 / 11329 B 的较旧副本，与 REPO 不同；S6 提交面以 REPO 为准，本轮未改动任一副本。）

---

## 各节条数口径（供最终一行回复核对）

| 节 | 条数 | 口径（本节清单行数） |
|---|---|---|
| S1 | **3** | >20000 B 超标文件 3 个（各含按功能拆分建议切分点） |
| T5-1 | **5** | 工具基线报出的 `ZERO_READER` 阻断键 5 条（工具 1 份 + 反向验证 8 探针 + `TEST_ONLY 47`/`通过 261` 为验收与汇总证据，不计条） |
| S2 | **10** | 「仅 tests 引用」导出 10 条（零引用导出 0 / 零引用文件 0；并入 T5-1 的 5 `ZERO_READER` + 47 `TEST_ONLY` 作交叉登记） |
| S3 | **4** | 同一规则多处实现 4 组（含 1 组已知待裁项「只登记」） |
| S4 | **249** | 复述代码候选 246 条 + 草稿类文档 3 份（讲「为什么」的 653 条不列） |
| S5 | **10** | 变异记录 10 条 |
| S6 | **3** | 行数状态 1（150>100 不达标）+ 缺失项 2（规则表、路标行） |

---

## 报告末尾：五项逐条表态（本轮为体检，不整改；除 T5-1 工具外零产品改动）

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖 —— 本轮不改任何产品实现，seq 覆盖零变动；S3 以 `ledger/rules.jsonl` 的 seq 为键逐组核到实现位置（175/176/179/182/1019/1020/1023/1026/145 等），未丢号；S5 十条变异 10/10 被捕获，未发现垃圾测试（#3 为工具选点问题，已单独如实登记）。**不违反**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试 —— 本轮只读扫描，未改分层；S3 组 3/4 如实登记「服务端产出 vs UI 判定」两处现状供裁定，未擅自合并、未引入跨层依赖。**不违反**。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线 —— 本轮零新增机制、零补丁文件、零兼容层；T5-1 是新校验工具（唯一允许的新文件）且不集成进仓库链，不构成产品侧旁路；所有重复项只列清单交用户点头。**不违反**。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退 —— 本轮未新增任何校验到产品代码；S2 反而如实登记了 5 条存量无读者键（`ZERO_READER`）与 `hideButton`（`TEST_ONLY`）作为第 4 项整改候选交裁定；T5-1 自身不设白名单、不写回退。**不违反**。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示 —— 本轮未改产品代码；S1 拆分建议只按功能族给切分点（不压缩、不绕过），S3/S4 把「同一事实多处表示」（色值/尺寸/kind/隐藏判定、复述注释）逐组列清交裁定，正是为后续小改动留出空间。**不违反**。

有没有 BLOCKED：无阻断收口动作（本轮是体检）。三处实测偏差（§0 D1/D2/D3）与 T5-1 验收口径偏差、S5 #3 改名相位 9/10 均已如实登记，交主控裁定后再进入整改轮。

—— r1 收工；本文件 append-only，后续 tidy 轮在下方续写。
