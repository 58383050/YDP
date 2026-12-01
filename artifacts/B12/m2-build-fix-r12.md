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

# B12 M2 整改 r12（seq 832）

范围：`src/server/library/renamer.js`、本报告。账目由主控回填；未改测试文件。

## §1 S-01 · 删除 r11 引入的不可达归一

**引用**：`artifacts/B12/review/m2-r11-first.md` §2.4：唯一阻断 S-01 指向 `renamer.js:215-217` 三处 `Array.isArray` 归一；调用链 `src/server/http/routes.js:102-106` → `renameArtistFolderOnce` → `doRename:134-143`，成功返回值必带数组，且 `renamed:false` 已在上一行跳过，三个 `[]` 分支不可达。报告同轮认定 F-01／F-02 功能闭合；`variant2-832.tap` 证明只删三处三元后 12/12 仍绿。

**删除点**：整改前 `renamer.js:215-217` 为：

```js
moves: Array.isArray(result.allMoves) ? result.allMoves : [],
sourceDirs: Array.isArray(result.sourceDirs) ? result.sourceDirs : [],
targetDirs: Array.isArray(result.targetDirs) ? result.targetDirs : [],
```

现 `src/server/library/renamer.js:212-214` 直接写 `moves: result.allMoves`、`sourceDirs: result.sourceDirs`、`targetDirs: result.targetDirs`。`:209` 的 `renamed === false → continue` 保留，仍由 `doRename:69` 的上层事实判定无搬移项，不新增第二套判定。

**grep 证据**：`rg -n "Array\.isArray" src/server/library/renamer.js` exit 0，仅命中 `src/server/library/renamer.js:277` 的 `mergeArtistFolders` 入参校验 `!Array.isArray(sourceFolders) || sourceFolders.length < 2`；该校验属于合并入口的既有公开契约，调用方 `src/server/http/routes.js` 可传外部请求体，非本轮新增、与本整改无关。三处 r11 归一零命中。

## §2 W-01 · 合并包根清理

`artifacts/B12/review/m2-r11-first.md` §6 W-01 指出 `link?.discard()` 已消费 `package-link.js` 的 `created` 记录并倒序删除全部自建包根目标目录，紧随其后的 `targetDirs.slice(1)` 循环清理的是同一份 `created`，只会命中 `ENOENT` 并被空 `catch` 吞掉。

**处置**：删除 `src/server/library/renamer.js` 原 `:153-155` 重复循环；现 `:151-152` 为 `link?.discard(); cleanTarget();`。`link.discard()` 保留为包根自建目录树的唯一清理入口，`cleanTarget()` 保留为图库自建目标目录的唯一清理入口，两者目标不同、各自必要。回滚完成清单里的 `removeEmptyTargets(fsOps, prior.targetDirs)`（现 `:220`）属于批内已完成项按各自 `result.targetDirs` 收复的路径，与单次 `doRename` catch 中的包根清理不是同一路径，未合并。

## §3 seq 832 用例绿态

| 命令 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs` | `1..12 / # tests 12 / # pass 12 / # fail 0 / # cancelled 0 / # skipped 0 / # todo 0`，exit 0 |

12 条覆盖 `832-auto-rename-keeps-original-directory`、`832-empty-first-directory-rollback`、`832-empty-package-root-ignores-cwd`、`832-middle-same-local-name-rollback`、`832-missing-source`、`832-name-order-atomic`、`832-name-order-renames-folder`、`832-nested-package-target-cleanup`、`832-package-root-rollback`、`832-preexisting-package-target-root`、`832-production-retry-consistency`、`832-review-file-path`。其中 `832-nested-package-target-cleanup` 与 `832-middle-same-local-name-rollback` 为 r11 新增的多层包目录与同本地名反例，本轮未改其断言。

## §4 技术出口表

| # | 出口 | 实际命令与输出 |
|---:|---|---|
| 1 | `Array.isArray` 收敛 | `rg -n "Array\.isArray" src/server/library/renamer.js` → exit 0，仅 `:277` 既有合并入参校验；三处 r11 归一零命中 |
| 2 | 832 全绿 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs` → `# tests 12 / # pass 12 / # fail 0`，exit 0 |
| 3 | B12 全集 | 43 个测试文件（`tests/unit/b12/**`、`tests/integration/b12/**`）串行 → `1..61 / # tests 61 / # pass 61 / # fail 0 / # skipped 0`，exit 0；日志 `D:/tmp/b12-r12-b12.tap` |
| 4 | 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap > D:/tmp/b12-r12-full.tap` → `FULL_EXIT=0`，末 12 行 `1..2305 / # tests 2305 / # pass 2304 / # fail 0 / # cancelled 0 / # skipped 1 / # todo 0 / # duration_ms 353391.0436` |
| 5 | 构建 | `npm.cmd run build > D:/tmp/b12-r12-build.log 2>&1` → `BUILD_EXIT=0`，末行 `✓ built in 15.97s`；Vite chunk >500 kB 为既有警告 |
| 6 | 单文件体积 | `src,tests` 12 种后缀扫描 → `SCANNED=1246 CODE_COUNT=0` |
| 7 | 四校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B12`（148 已实现 / 3 待依赖 / 11 未实现）；`PASS ZERO-READER keys=1759`；四条 exit 0 |
| 8 | 归属快照 | `node tools/export-contract.mjs --seqs 832 --out D:/tmp/b12-r12-contract.json` → exit 0，`SNAPSHOT modules=434 seq=251/1 missing=0 state=20` |

## §5 最高要求表态

- **第 1 项**：本轮唯一交付 seq 832 有 12/12 绿态，B12 61/61、全量 2304 pass / 0 fail / 1 skip。账目终态按最高要求第二段统一执行，本轮不逐行判 G 行。
- **第 2 项**：未新增跨模块导入；`renamer.js` 仍只消费 `package-link.js` 的导出接口，不读写内部字段。无新增 `extends`、无新增模块级可变状态；`CODE_COUNT=0`。
- **第 3 项**：包根自建目录只由 `link.discard()` 清理一次，W-01 的第二遍清理已删除；`renamed:false` 边界仍只在 `applyNameOrderRenames:209` 一处判定，无覆写、旁路、兼容层或后置迁移。
- **第 4 项**：三处不可达 `Array.isArray` 归一及其 `[]` 分支已删除，完成项直接消费 `doRename` 已保证的数组；未新增其他不可达分支或「以后可能」回退。`rg -n "Array\.isArray" src/server/library/renamer.js` 仅剩 `:277` 既有合并入口校验（见 §1），与本整改无关。
- **第 5 项**：直接移除双份表示，包根清理与完成项数组各保留一处事实；改动仅 `renamer.js` 一个源文件，小改动不牵涉其他模块。

seq=1/1 gate=PASS
