M2_R12_FIRST: PASS

# B12 M2 r12 一审增量（seq 832；S-01 不可达守卫删除）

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

## 范围与候选

- 依据：`artifacts/review-dispatch/B12-m2-r12-first.md`；上轮 `artifacts/B12/review/m2-r11-first.md`；整改 `artifacts/B12/m2-build-fix-r12.md`（末行 `seq=1/1 gate=PASS`）。
- 只判 S-01、W-01 及本轮 Diff 的直接联动回归。
- 候选：当前工作区 `src/tests/tools/ledger/sources/_intake/dist` 与根配置逐字节复制到 `D:/tmp/b12-m2-r12-first-independent/candidate`；`node_modules` 为指向工作区的 junction；另补测试夹具 `artifacts/B01/remap-proposal.md`、`artifacts/B10/fill.json`、`artifacts/B05/m5/comparator-vectors.json`、`artifacts/B05/m5/legacy-similarity-constants.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B12/fill.json`、`artifacts/B12/rule-table.md`。
- `git diff --no-index --stat` 对 r11 候选：`src/server/library/renamer.js` 3 insertions / 6 deletions；`tests`、`tools`、`ledger`、`sources`、`_intake`、根配置均 0 差异。与整改报告声明范围一致。
- 环境：Windows，Node `v24.21.0`。

## 1. S-01（阻断闭合）

**结论：PASS。**

- `src/server/library/renamer.js:212-214` 现为 `moves: result.allMoves`、`sourceDirs: result.sourceDirs`、`targetDirs: result.targetDirs`。r11 的三处 `Array.isArray(...) ? ... : []` 与 `[]` else 分支全部不存在。
- 独立 grep：`rg -n "Array\.isArray" src/server/library/renamer.js` exit 0，仅命中 `src/server/library/renamer.js:277` 的 `!Array.isArray(sourceFolders) || sourceFolders.length < 2`。这是 `mergeArtistFolders` 的既有公开入口校验，调用方经真实 HTTP 路由传外部请求体，非本轮新增、与 S-01 整改无关。三处 r11 归一零命中。
- 数组契约仍成立：`doRename` 初始化 `allMoves/sourceDirs/targetDirs` 为空数组（`renamer.js:74-78`），在 `link.prepare()` 后于 `renamer.js:115-117` 组装，成功路径 `renamer.js:134-143` 连同 `moves` 一并返回；`renamer.js:69` 的 `renamed:false` 提前返回在 `applyNameOrderRenames` 的 `renamer.js:206` 被跳过。当前唯一批量调用链 `src/server/http/routes.js:102-106` → `renameArtistFolderOnce` → `doRename` 不产生无数组的 `ok:true,renamed:true` 结果；直接消费 `result.allMoves/sourceDirs/targetDirs` 不削弱既有契约。
- 回滚消费方 `renamer.js:218-220` 仍用 `prior.moves ?? []`、`prior.moves?.length ?? 0`、`removeEmptyTargets(fsOps, prior.targetDirs)`；本轮未改这些行，且 12 条 832 用例覆盖同本地名、空目录、缺源、多层包目录等回滚场景。
- 依据最高要求第 4 项与 `REVIEW.md` §1.4：不可达分支已删除，未新增「以后可能」回退。

## 2. W-01（观察闭合）

**结论：PASS。**

- `src/server/library/renamer.js:151-152` 现为 `link?.discard(); cleanTarget();`；原 `targetDirs.slice(1)` 重复清理循环零命中。
- `link.discard()` 是包根自建目录树的唯一清理入口：`src/server/library/package-link.js:53-58,71` 对同一次 `planPackageLink` 的 `created` 按路径长度倒序删除；`cleanTarget()` 是图库自建目标目录的唯一清理入口（`renamer.js:81-88`）。两者作用根不同：`doRename` 在 `renamer.js:110-117` 分别取得 `packageRoot` 下的 `link.targetDirs()` 与图库根下的 `newDir`，且 `src/server/library/path-config.js:142-151` 禁止两个根重叠。
- 批回滚中的 `removeEmptyTargets(fsOps, prior.targetDirs)`（`renamer.js:220`）是已完成项按各自结果撤销图库侧目录，与单次 `doRename` catch 的包根清理不是同一处置，保持分离不构成双权威。
- 832 用例 `832-nested-package-target-cleanup`、`832-package-root-rollback`、`832-preexisting-package-target-root` 在删除重复循环后仍全绿；未发现清理缺失或误删预存目录。

## 3. 联动回归

所有命令均在 `D:/tmp/b12-m2-r12-first-independent/candidate` 执行。

| # | 项目 | 命令与实际输出 |
|---:|---|---|
| 1 | 832 全部用例 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs` → `1..12 / # tests 12 / # pass 12 / # fail 0 / # cancelled 0 / # skipped 0`；exit 0；日志 `D:/tmp/b12-m2-r12-first-verify2-832.tap` |
| 2 | B12 全集 | `tests/unit/b12/**` + `tests/integration/b12/**` 展开 43 文件，串行 `node --test --test-concurrency=1 --test-reporter=tap` → `1..61 / # tests 61 / # pass 61 / # fail 0 / # cancelled 0 / # skipped 0`；exit 0；日志 `D:/tmp/b12-m2-r12-first-verify2-b12.tap` |
| 3 | 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap *> D:/tmp/b12-m2-r12-first-independent/full.tap` → `FULL_EXIT=0`；末 12 行含 `1..2213 / # tests 2213 / # pass 2212 / # fail 0 / # cancelled 0 / # skipped 1 / # todo 0 / # duration_ms 383522.6832` |
| 4 | 构建 | `npm.cmd run build` → `BUILD_EXIT=0`，末行 `✓ built in 16.84s`；仅既有 Sass deprecation 与 >500 kB chunk 警告；日志 `D:/tmp/b12-m2-r12-first-verify2-build.log` |
| 5 | 12 后缀体积 | `src,tests` 递归扫描 → `SCANNED=1246 CODE_COUNT=0 MAX=19912` |
| 6 | 四校验器 | `verify-batch-plan.mjs` → `PASS V1–V7`；`verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`verify-batch-table.mjs B12` → `PASS BATCH-TABLE B12`（148 已实现 / 3 待依赖 / 11 未实现）；`verify-readers.mjs` → `PASS ZERO-READER keys=1759`；四条均 exit 0 |
| 7 | 归属快照 | `node tools/export-contract.mjs --seqs 832 --out D:/tmp/b12-m2-r12-first-verify2-contract.json` → exit 0，`SNAPSHOT modules=434 seq=251/1 missing=0 state=20` |

## 4. 五项与结构边界

1. **功能完整**：seq 832 的 12 条用例全绿，B12 61/61、全量 2212 pass / 0 fail / 1 skip；S-01、W-01 均有直接代码与运行证据。账目终态按最高要求第二段统一执行，本轮不逐行判 G 行。PASS。
2. **模块化**：本轮仅删除 `renamer.js` 内两处重复/不可达段，未新增跨模块 import；`renamer.js` 仍只消费 `package-link.js` 导出接口。无新增 `extends`、无新增模块级可变状态；`CODE_COUNT=0`、`renamer.js` 19322 B < 20000 B。PASS。
3. **禁止补丁套补丁**：完成项数组只来自 `doRename` 成功结果；包根清理只走 `link.discard()`。无覆写、旁路、兼容层或后置迁移。PASS。
4. **禁止给不存在的东西加判定、校验**：三处不可达 `Array.isArray` 归一已删除；剩余 `Array.isArray` 是入口契约校验，有真实外部调用方。未发现新增不可达分支。PASS。
5. **修改空间**：只改一个源文件，小改动不牵涉其他模块；包根清理与完成项数组各保留单一事实。PASS。

## 结论

- S-01：闭合。
- W-01：闭合。
- 本轮无新增阻断，无新增观察。

M2_R12_FIRST_END: closed=1/1 fail=0 warn=0
