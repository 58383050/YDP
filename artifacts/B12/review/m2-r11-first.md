M2_R11_FIRST: FAIL

# B12 M2 r11 一审增量 — 832 多层包目录清理 / 完成清单边界

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

范围：只判派单 §2 的 F-01、F-02，并核报告锚点与 `git diff --stat` 一致。候选＝当前工作树（HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`，Windows）。整改报告 `artifacts/B12/m2-build-fix-r11.md`。独立副本 `D:/tmp/b12-m2-r11-independent/candidate`（从当前工作区复制 `src/tests/tools/ledger/sources/_intake/dist` 与根配置；`node_modules` 为指向工作区的 junction；另补三个被无关单测读取的 `artifacts` 夹具）。

## 结论

| 项 | 结论 | 摘要 |
|---|---|---|
| F-01 多层包目录清理 | **PASS** | 清理按路径长度倒序（祖先严格短于后代），三层/四层自建目录树在整批回滚后零残留；自建与 r10 原探针红→绿可复现。 |
| F-02 `renamed:false` 边界 | **功能 PASS / 结构 FAIL（S-01）** | 派单两项断言均成立：`renamed:false` 不入完成清单，中间项同本地名回滚后已搬画师全部复原、错误不再是 `prior.moves is not iterable`。但同一处新增 3 个 `Array.isArray` 归一三元，其 else 分支在唯一调用链下不可达，违反最高要求 4（§2.4）。 |
| 报告锚点 | **PASS** | `m2-build-fix-r11.md` 的 `git diff --stat` 与工作区实际输出逐字一致；本轮实际改动＝2 个源文件＋2 条新用例，与报告 §1/§2 的 `改动:行` 一一对应。 |

未通过原因只有 S-01 一项；F-01、F-02 的功能义务均已闭合（末行 `closed=2/2` 指这两条派单项的义务均已闭合；`fail=1` 指本轮 diff 新增的结构违规 S-01）。

## 1. F-01 — 多层包目录回滚清理

### 1.1 代码事实

- `src/server/library/package-link.js:11`：注释明确「父目录先于子目录，供 mkdir 逐级建目录；清理时必须倒序」。
- `src/server/library/package-link.js:54-58`：`dropIfEmpty` 以 `[...dirs].sort((left, right) => right.length - left.length)` 倒序删除，先子后父。目录 `created` 仍只在 `prepare()`（`:63-68`）的 `mkdirSync` 成功后记录，`discard()`（`:71`）消费同一份事实，未新增第二套目录事实。
- `src/server/library/renamer.js:26-37`：批回滚的 `removeEmptyTargets` 同样改为长度倒序（`:27`）；每个目录仍先清一层空组目录再删自身。
- 正确性：路径是祖先的严格前缀，故后代路径必然更长；按长度降序即保证任意深度下「先子后父」，与同层无关目录的先后无关。r10 原缺陷正是父目录先被检查、子目录后删、父目录不再回访。

### 1.2 独立探针（本轮自建，非执行席用例）

文件 `D:/tmp/b12-m2-r11-independent/probes/832-r11-independent.test.mjs`，走真实 `PUT /api/settings/source-priorities`、临时 SQLite、真实文件系统；每例比较操作前后的图库/包根逐文件「路径＋字节」快照。三条用例：

1. 三层包目录 `book/part/page` + `.mpkg/.bin`，第二画师旧目录缺失；
2. 中间项 `Middle:Local → Middle?Local` 共用本地目录；
3. 四层 `book/part/page/chapter` 与同本地名中间项叠加。

```text
node --test --test-concurrency=1 --test-reporter=tap 832-r11-independent.test.mjs
1..3 / # tests 3 / # pass 3 / # fail 0 / # skipped 0，exit 0
```

第 1、3 例断言包根快照与操作前完全相等（含字节），且不含任何 `FirstNew` 路径；trace 中清理顺序为 `packages/FirstNew/book/part/page` → `part` → `book` → `FirstNew`，即先子后父。

### 1.3 红态可复现（独立副本回退，不触碰工作区）

把本轮两处改动回退为 r10 形态（`package-link.js` 的 `sort(...)` 改回 `[...dirs].reverse()`，`renamer.js` 的 `removeEmptyTargets` 改回按传入顺序），其余保持当前代码：

```text
node --test --test-concurrency=1 --test-reporter=tap 832-r11-independent.test.mjs
not ok 1 - r11-ind 832 nested package rollback leaves no self-created tree
not ok 2 - r11-ind 832 middle same local name does not break rollback
not ok 3 - r11-ind 832 nested 4 levels combined with same-local middle
# tests 3 / # pass 0 / # fail 3，exit 1
```

失败断言实测多出 `'FirstNew/'`、`'FirstNew/book/'`（`D:/tmp/b12-m2-r11-independent/red-probe.tap`）。同副本跑仓内两条新用例：`832-nested-package-target-cleanup` 与 `832-middle-same-local-name-rollback` 各 `not ok`、`# fail 2`（`red-unit.tap`）。即修复是必要的，非测试自证。

### 1.4 复跑 r10 二审原探针

把当前 `src` 同步进 r10 的独立探针（`832-r10-independent.test.mjs`，含真实 HTTP、`fsOps` 调用 trace）：

```text
node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832-5-nested-package' 832-r10-independent.test.mjs
ok 1 - 832-5-nested-package / # tests 1 / # pass 1 / # fail 0，exit 0
```

trace 末段为 `rmdirSync packages/FirstNew/book/part/page` → `part` → `book` → `FirstNew`，包根与三份文件字节恢复原样。F-01 闭合。

## 2. F-02 — `renamed:false` 不进完成清单

### 2.1 代码事实

- `src/server/library/renamer.js:206-219`：`applyNameOrderRenames` 在 `result.ok` 后新增 `:209` `if (result.renamed === false) continue;`，无实际搬移的项不再进入 `completed`。
- `src/server/library/renamer.js:69`：`doRename` 在目标本地目录名不变时提前返回 `{ renamed:false, files:[], from, to }`，不建目录、不动文件、不写库；跳过它不会漏掉任何需回滚的变更。
- 回滚循环 `:221-233` 只遍历 `completed`；被跳过项无 `moves`，因此不再出现 `prior.moves is not iterable`。

### 2.2 独立探针

`832-r11-independent.test.mjs` 第 2、3 例：第一项真实搬移、中间项同本地名、第三项缺源。断言：

- 错误为缺源 `ENOENT`，且 `doesNotMatch(/not iterable/)`；
- 图库/包根逐文件字节快照与操作前完全相等（第一项已搬文件复原、`FirstNew` 不残留）；
- `artist_folder` 行、文件路径行、当前名均回到操作前。

实测 `# tests 3 / # pass 3 / # fail 0`。r10 原探针复跑：

```text
node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832-2-middle-same-local-name' 832-r10-independent.test.mjs
ok 1 - 832-2-middle-same-local-name / # pass 1 / # fail 0，exit 0
```

trace 显示：第一项搬到 `FirstNew` → 中间项无搬移 → 第三项 `mkdirSync LateNew` 后 `ENOENT` → 回滚把第一项搬回 `FirstOld` 并删 `FirstNew`。

### 2.3 红态

同一回退副本中，把 `:209` 的跳过删掉、恢复 `moves: result.allMoves` 等原写法，独立探针第 2、3 例实测 `'prior.moves is not iterable'`，仓内 `832-middle-same-local-name-rollback` 同样 `not ok`（`red-probe.tap`、`red-unit.tap`）。与 r10 二审描述一致。

### 2.4 结构问题 S-01（判 FAIL 的唯一依据）

- `src/server/library/renamer.js:215-217` 新增：

  ```js
  moves: Array.isArray(result.allMoves) ? result.allMoves : [],
  sourceDirs: Array.isArray(result.sourceDirs) ? result.sourceDirs : [],
  targetDirs: Array.isArray(result.targetDirs) ? result.targetDirs : [],
  ```

- 唯一调用链：`src/server/http/routes.js:102-106` 只传 `(rename) => library.renamer.renameArtistFolderOnce(rename)`；`renameArtistFolderOnce` 的 `ok:true` 只有两种来源——`doRename` 的 `renamed:false`（已在 `:209` 跳过）与成功返回（`renamer.js:134-143` 必带 `moves/allMoves/sourceDirs/targetDirs` 数组）。因此三个 `[]` 分支在全部现行调用方下不可达。
- 独立实验：只把这三处归一改回 `result.allMoves / result.sourceDirs / result.targetDirs`（保留 `:209` 跳过与两处倒序），`tests/unit/b12/832-*.test.mjs` 仍 `# tests 12 / # pass 12 / # fail 0`（`variant2-832.tap`）。即三处归一不承载任何行为，属「为以后可能的回调实现写回退」。
- 整改报告 `artifacts/B12/m2-build-fix-r11.md:84` 自称「没有新增不可达分支或『以后可能』回退」，与上述事实不符。
- 影响：除死代码外，它会把「未来某回调返回 `ok:true,renamed:true` 却无数组」这种契约破坏静默降级为空数组（跳过回滚），削弱回归信号。
- 判据：最高要求 4「不写不可达分支，不为『以后可能』写回退」；`REVIEW.md` §1.4「不可达校验分支」。与本项目 r9 一审对 `packageTargetsBefore.has('')` 恒假分支的判法同口径（该轮亦按「本轮新增块」判第 4 项不成立）。
- 最小整改：删除三处三元，直接写 `moves: result.allMoves, sourceDirs: result.sourceDirs, targetDirs: result.targetDirs,`；`:222` 的 `prior.moves ?? []`、`prior.moves?.length ?? 0` 属上轮遗留，可在同一处一并核实（不在本轮判据内）。

## 3. 报告锚点核对（r9 W-01 不得重犯）

工作区实际执行：

```text
git diff --stat -- src/server/library/renamer.js src/server/library/package-link.js
 src/server/library/package-link.js |   5 +-
 src/server/library/renamer.js      | 122 +++++++++++++++++++++++++++++++------
 2 files changed, 106 insertions(+), 21 deletions(-)
```

与 `m2-build-fix-r11.md` §3 末段逐字一致（含 `106 insertions(+), 21 deletions(-)`）。两条新用例确为未跟踪文件（`git status` 显示 `??`），故不计入已跟踪文件的 stat，报告已注明。

用 r10 固定副本 `D:/tmp/b12-m2-r10-independent/candidate` 与当前工作区逐文件 SHA-256 比对，本轮实际差异只有：

```text
src:   server\library\package-link.js（+2/-2）、server\library\renamer.js（+5/-4）
tests: unit\b12\832-nested-package-target-cleanup.test.mjs（新增）
       unit\b12\832-middle-same-local-name-rollback.test.mjs（新增）
```

与报告 `改动:行` 列出的 `package-link.js:11,55`、`renamer.js:27,209,215-217` 五处 hunk 完全对应；`src/server/http/routes.js` 本轮零改动。锚点 PASS。

## 4. 门禁表（独立副本执行；日志均在 `D:/tmp/b12-m2-r11-independent/`）

| 门禁 | 实际输出 |
|---|---|
| 832 全部用例 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs` → exit 0，`1..12 / # tests 12 / # pass 12 / # fail 0 / # skipped 0`（`832.tap`） |
| B12 全集 | `tests/unit/b12/**`＋`tests/integration/b12/**` 展开 43 个文件 → exit 0，`1..61 / # tests 61 / # pass 61 / # fail 0`（`b12.tap`） |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` → exit 0，`1..2213 / # tests 2213 / # pass 2212 / # fail 0 / # skipped 1`，`# duration_ms 343842.7794`（`full2.tap`） |
| 构建 | `npm.cmd run build` → exit 0，`✓ built in 16.75s`；仅有既有 Sass 弃用与 >500 kB chunk 提示（`build.log`） |
| 12 后缀体积 | `SCANNED=1246 CODE_COUNT=0 MAX=19912`（最大文件不在本轮改动内） |
| 四校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B12`（148 已实现 / 3 待依赖 / 11 未实现）；`PASS ZERO-READER keys=1759`；四条 exit 0 |
| 归属快照 | `node tools/export-contract.mjs --seqs 832 --out …` → exit 0，`SNAPSHOT modules=434 seq=251/1 missing=0 state=20` |

说明：全量首跑（候选未复制 `artifacts` 夹具）出现 4 条失败，均为 `ENOENT … artifacts/…`（`681-comparator-constants`、`681-comparator-vectors`、`532-display-pref-contract`、`comparator` 读取未复制的测试夹具）；补入 `artifacts/B10/fill.json`、`artifacts/B05/m5/*.json` 后四条全绿，`full2.tap` 为补入后的最终结果。整改报告的全量 2305 项在其 `D:/tmp/b12-r11-full.tap` 中包含 `artifacts/B06/m1/occupancy-zero-reader.test.mjs` 的用例 `B06-01 / occupancy`（第 92 项），说明其运行目录含 `tests/` 之外的测试文件；本候选只跑仓库 `tests/` 套件（2213 项）。两者结论一致：0 fail。

## 5. 结构与越界

- **依赖方向**：`renamer.js` 只从 `./package-link.js` 取导出的 `planPackageLink`，从 `./rename-undo.js` 取 `undoMoves/moveAll/UndoFailure`；`package-link.js` 只依赖 `errors/path-config/naming` 的导出。无深引用内部路径或字段。
- **继承**：两文件无 `class`/`extends`（`rg -n "extends|class " …` exit 1）。
- **状态**：`created` 为每次 `planPackageLink` 调用内的局部数组；`pendingRename` 属 `createRenamer` 实例闭包。归属快照 `state=20`，无新增持有者。
- **体积**：`renamer.js` 19322 B、`package-link.js` 3169 B，均 < 20000 B；本轮未新增文件级超限。
- **单一职责**：F-01 的「创建顺序」与「清理顺序」仍由 `package-link` 一处表达（`created` 一份事实）；F-02 的完成清单边界只在 `applyNameOrderRenames` 一处判定。但 S-01 的归一使「完成项必带数组」出现第二种表示（跳过＋归一），属第 5 项冗余，整改即消除。

## 6. WARNING

- **W-01 · r10 W-03 仍存（非阻断）。** `src/server/library/renamer.js:151` 的 `link?.discard()` 已消费 `created` 删除全部自建包根目录；紧随的 `:153-155` 又对 `targetDirs.slice(1)`（即同一份 `created`）逐个 `removeIfEmpty`。当前实现下这些目录已被删除，`readdirSync` 抛出的 `ENOENT` 被空 `catch` 吞掉，属同一事实的第二次清理。建议随 S-01 整改一并收敛到一条清理路径。
- 环境备注（非仓库问题）：首轮全量因候选未复制 `artifacts` 测试夹具出现 4 条 `ENOENT`，补入后 0 fail；不构成代码缺陷。

## 7. 最高要求逐项表态

1. **功能完整**：F-01 与 F-02 的派单义务均有独立红→绿证据（自建 3 例 + r10 原探针 2 例 + 仓内 12/12）；但整轮 PASS 受 S-01 阻断，故本轮不能记「五项同时成立」。
2. **模块化**：依赖单向、接口级导入；无新增 `extends`、无新增状态持有者；两文件 19322/3169 B < 20000 B。PASS。
3. **禁止补丁套补丁**：目录创建事实仍只在 `package-link.created` 一处；完成清单边界只在 `renamer.js:209` 一处；无覆写、旁路或后置迁移。PASS。
4. **禁止给不存在的东西加判定**：**FAIL** — `renamer.js:215-217` 三个 `Array.isArray` 归一在唯一调用链下 else 分支不可达（§2.4，`variant2-832.tap` 证明移除后 12/12 仍绿）。
5. **修改空间**：F-01 的排序与创建顺序同模块表达，未复制目录树；S-01 的归一让「完成项带数组」多一处表示，删除后即回到单一表示。

M2_R11_FIRST_END: closed=2/2 fail=1 warn=1
