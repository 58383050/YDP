M2_R10_FIRST: PASS

# B12 M2 r10 一审增量审核 — 832 包根目标目录事实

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

范围：只判派单 §2 的五项残留与 §3 联动回归。当前工作树 HEAD `797ed3b`，Node `v24.21.0`，Windows。整改报告为 `artifacts/B12/m2-build-fix-r10.md`。

## 结论

| 项 | 结论 | 摘要 |
|---|---|---|
| 包根目标目录事实 | PASS | `renamer` 只消费 `package-link` 导出的 `targetDirs()`；无自行枚举或按标准名拼包根路径。 |
| 预存空包根目标目录 | PASS | r9 失败探针现绿，新增回归用例断言批回滚后仍为 `['After/']`。 |
| `packageRoot=''` | PASS | 包根侧零文件系统调用；cwd 下同名空目录在回滚后仍存在。 |
| 不可达分支 | PASS | `packageTargetsBefore`／`packageTargetRoot`／`has('')` 已从 `renamer.js` 删除。 |
| 报告锚点 | PASS | `m2-build-fix-r10.md` 的 `git diff --stat` 与当前工作区实际输出一致。 |

未发现新的 FAIL；无新增 WARNING。

## 1. 包根目标目录事实来源

- `src/server/library/package-link.js:62` 导出 `targetDirs: () => [...created]`；`created` 只在 `prepare()` 的 `mkdirSync` 成功后追加（`:64-67`），`discard()` 消费同一集合（`:71`）。这是本次包根侧实际创建目录的权威事实。
- `src/server/library/renamer.js:117` 在 `link.prepare()` 后以 `link.targetDirs()` 构造清理集合；`:216-222` 的批回滚把该集合传给 `removeEmptyTargets`。`renamer.js` 不再枚举包根目标根或用标准名猜路径。
- `rg -n "packageTargetsBefore|packageTargetRoot" src/server/library/renamer.js` 零命中；`listSubdirs` 只在 `renamer.js:29/84` 用于图库目标目录的一层子目录清理，且 `package-link.js` 不调用它。
- 调用面核对：`rg -n "targetDirs:|targetDirs\(\)" src/server/library/package-link.js src/server/library/renamer.js` 命中导出行与 `renamer.js:117` 一处消费；`targetDirs` 无其余生产调用方，无仅测试读取的公开面。

## 2. 预存空包根目标目录保留

- 新增用例 `832 预存空包根目标目录：整批回滚后仍保留该目录`（`tests/unit/b12/832-preexisting-package-target-root.test.mjs:27`）：包根预置空 `After/`、第一画师无包根来源、第二画师旧目录缺失触发批回退；`:83` 断言 `tree(packageRoot) === ['After/']`。
- r9 自建探针 `832 independent preexisting target root` 在当前工作树复跑：
  - 命令：`node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent preexisting target root' D:/tmp/b12-r10-review/832-audit.test.mjs`
  - 输出：`1..1 / # tests 1 / # pass 1 / # fail 0`，exit 0。
- 独立消费链仍经过 `createRoutes` → `PUT /api/settings/source-priorities` → `applyNameOrderRenames`（`src/server/http/routes.js:102-103`、`src/server/library/renamer.js:203`），非只测私有工具函数。

## 3. `packageRoot=''` 不触碰 cwd

- `src/server/library/package-link.js:35` 的 `packageRoot === '' ? [] : sourceFolders` 使包根循环整体跳过；`:33` 也不会对该空值做目录校验。
- 独立零文件系统调用探针（自建临时 `%TEMP%/b12-r10-first-probe/probe.mjs`，向 `planPackageLink` 注入记录型 `fsOps`）：`link.prepare()` 与 `link.discard()` 后所有 `existsSync`/`readdirSync`/`mkdirSync`/`rmdirSync` 调用数组为空，`targetDirs()` 返回 `[]`。
  - 输出：`PROBE_PACKAGE_ROOT_EMPTY_CALLS=0`，exit 0。
- 新增用例 `832 packageRoot 为空时回滚不得触碰 cwd 下的同名空目录`（`tests/unit/b12/832-empty-package-root-ignores-cwd.test.mjs:20`）：进程 `chdir` 到预置空 `After/` 的目录，`:79` 断言回滚后目录仍存在。
- r9 的 cwd 复现场景在当前工作树复跑：
  - 命令：`Push-Location %TEMP%/b12-r10-first-cwdprobe; node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent empty first directory' D:/tmp/b12-r10-review/832-audit.test.mjs`
  - 输出：`# tests 1 / # pass 1 / # fail 0`，exit 0；`CWD_AFTER_EXISTS=True`。

## 4. 报告与工作区一致

- `artifacts/B12/m2-build-fix-r10.md:31-35` 声明：

```text
 src/server/library/package-link.js |   1 +
 src/server/library/renamer.js      | 121 +++++++++++++++++++++++++++++++------
 2 files changed, 103 insertions(+), 19 deletions(-)
```

- 本审核独立执行 `git diff --stat -- src/server/library/package-link.js src/server/library/renamer.js` 得到逐字相同输出。
- 报告 `:37` 说明 `routes.js` 有既有 B12 改动但本轮未改，新用例为未跟踪文件；实测 `git status --porcelain -- src/server/library/package-link.js src/server/library/renamer.js tests/unit/b12/832-preexisting-package-target-root.test.mjs tests/unit/b12/832-empty-package-root-ignores-cwd.test.mjs` 输出为：` M src/server/library/package-link.js`、` M src/server/library/renamer.js`、`?? tests/unit/b12/832-empty-package-root-ignores-cwd.test.mjs`、`?? tests/unit/b12/832-preexisting-package-target-root.test.mjs`，与说明一致。r9 W-01「写未落地设计」未重犯。

## 5. 联动回归与门禁

| 门 | 实际命令与输出 |
|---|---|
| 832 全部用例 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs`（逐文件展开）→ `1..10 / # tests 10 / # pass 10 / # fail 0`，exit 0；日志 `%TEMP%/b12-r10-first-832.tap` |
| `tests/unit/b12/**` + `tests/integration/b12/**` | 41 个测试文件展开 → `1..59 / # tests 59 / # pass 59 / # fail 0`，exit 0；日志 `%TEMP%/b12-r10-first-b12.tap` |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap > %TEMP%/b12-r10-first-full.tap` → `FULL_EXIT=0`，末 12 行 `1..2303 / # tests 2303 / # pass 2302 / # fail 0 / # skipped 1 / # duration_ms 362390.7178` |
| build | `cmd /c "npm.cmd run build > %TEMP%/b12-r10-first-build2.log 2>&1"` → `BUILD_EXIT=0`、`✓ built in 17.52s`；chunk >500 kB 为既有警告 |
| 12 后缀 `>20000 B` | `SCANNED=1244 CODE_COUNT=0 MAX=19912` |
| 四校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B12`（148 已实现 / 3 待依赖 / 11 未实现）；`PASS ZERO-READER keys=1759` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832 --out %TEMP%/b12-r10-first-contract.json` → `SNAPSHOT modules=434 seq=251/1 missing=0 state=20`，exit 0 |
| r9 其余两探针 | `832 independent package tree`、`832 independent empty first directory` 均 `1..1 / # pass 1 / # fail 0`，exit 0 |

## 6. 最高要求第 2—5 项表态

- **第 1 项**：本轮五项指定检查均有 `文件:行` 或 `命令 + 实际输出`；832 10 条、B12 59 条、串行全量 2303 条均 0 fail。账目终态仍按第二段统一执行，本轮不逐行判 G 行。
- **第 2 项**：`package-link → renamer` 依赖方向为导出函数与调用边，无深引用；指定文件中无新增 `extends`、无未登记模块级可变状态；12 后缀体积 `CODE_COUNT=0`，`package-link.js`/`renamer.js` 均低于 20 KB。
- **第 3 项**：包根创建目录事实只保存于 `package-link.js` 的 `created`，`renamer.js` 不再枚举或重建同一事实；无覆写、旁路、兼容层、后置迁移。
- **第 4 项**：`targetDirs()` 的直接调用方为 `renamer.js:117` 一处；其产出的集合在单笔失败 catch（`:153`）与批回退（`:222`）各有一个消费点；不可达的 `has('')` 与空 `packageRoot` 相对路径构造已删除。
- **第 5 项**：目录创建事实归 `package-link`、移动与回滚归 `renamer`；预存目录与本次创建目录不再重复表示，一个小改动只涉及包根侧一处事实来源。

M2_R10_FIRST_END: closed=1/1 fail=0 warn=0
