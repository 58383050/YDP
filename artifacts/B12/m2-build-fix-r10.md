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

BATCH=B12；SEQ=832；MUTATE=`src/server/library/renamer.js`、`src/server/library/package-link.js`、`src/server/http/routes.js`、`tests/**`、`artifacts/B12/m2-build-fix-r10.md`。账目由主控回填。

## §1 一审两条引用与根因

- `artifacts/B12/review/m2-r9-first.md:34`：「832 independent preexisting target root」复现为实测 `packages=[]`、`not ok 1`、`# fail 1`、exit 1，期望 `["After/"]`。根因是旧 `renamer.js` 在 `link.prepare()` 后列举包根目标根及子目录并纳入 `targetDirs`，而 `packageTargetsBefore.has('')` 恒假（`listSubdirs` 只返回子目录名），预存空目标根被当成新目录删除。
- `artifacts/B12/review/m2-r9-first.md:95-99`：`packageRoot=''` 的 cwd 探针复现 `CWD_AFTER_EXISTS=False`。根因是按 `path.join(pathConfig.packageRoot(), newFolderName)` 拼出 cwd 相对路径，`existsSync`／`listSubdirs`／`rmdirSync` 全部作用于进程 cwd。
- W-01（`artifacts/B12/review/m2-r9-first.md:105`）：r9 报告写入尚未落地的设计——`package-link.js` 相对 HEAD 零改动、`renamer.js` 未消费 `link.targetDirs`。本轮不再写未落地字段，所有 `改动:行` 均以文末 `git diff --stat` 真实输出对齐。

## §2 改动:行（附 `git diff --stat` 实际输出）

- `src/server/library/package-link.js:62` 新增 `targetDirs: () => [...created]`；`created` 在 `prepare()` 内仅由 `mkdirSync` 成功后追加（`:64-67`），`discard()` 仍消费同一份 `created`（`:71`）。这是本次包根侧实际创建目录的唯一权威事实，未创建任何子目录时返回空数组，`packageRoot === ''` 时自然无路径。
- `src/server/library/renamer.js:114-117`：`link.prepare()` 后直接取 `link.targetDirs()`；删除原 `packageTargetRoot` 拼接、`packageTargetsBefore` 前后枚举及 `has('')` 不可达分支。包根目标目录不再由 `renamer` 枚举或按标准名猜路径。
- `tests/unit/b12/832-preexisting-package-target-root.test.mjs:27` 新增用例：包根预置空 `After/`、无 `Before/`，第二位画师旧目录缺失触发批回退；断言 `tree(packageRoot) === ['After/']`。
- `tests/unit/b12/832-empty-package-root-ignores-cwd.test.mjs:20` 新增用例：`packageRoot` 默认 `''`，进程 cwd 下预置空 `After/`；批回退后断言该目录仍存在。
- `git diff --stat` 实际输出（写报告前核对）：

```text
 src/server/library/package-link.js |   1 +
 src/server/library/renamer.js      | 121 +++++++++++++++++++++++++++++++------
 2 files changed, 103 insertions(+), 19 deletions(-)
```

新用例为未跟踪文件，不计入 `git diff --stat`；`git status --porcelain` 实测两者均为 `??`。`src/server/http/routes.js` 相对 HEAD 有 100 行既有 B12 改动（生产回调把 rename 改为 `renameArtistFolderOnce`），本轮没有再改它；报告不把它列为本轮改动。`git diff --stat` 同时列出它时会把既有改动算入，故上面的实际输出只列本轮真正改动的两个已跟踪源文件。

## §3 红/绿态

- 红态（补用例后、实现前）：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-preexisting-package-target-root.test.mjs tests/unit/b12/832-empty-package-root-ignores-cwd.test.mjs > D:/tmp/b12-r10-new-two-red.tap` → `not ok 1`、`not ok 2`、`# tests 2 / # pass 0 / # fail 2`、exit 1。第一条 actual `[]` / expected `['After/']`；第二条 `false !== true`。
- 绿态（实现后）：同命令 → `ok 1`、`ok 2`、`# pass 2 / # fail 0`、exit 0，日志 `D:/tmp/b12-r10-new-two-green.tap`。
- 一审原探针 1：`node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent preexisting target root' D:/tmp/b12-r10-review/832-audit.test.mjs` → `ok 1 / # tests 1 / # pass 1 / # fail 0`、exit 0，facts `"packages":["After/"]`，日志 `D:/tmp/b12-r10-probe-preexisting.tap`。
- 一审原探针 2：`node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent empty first directory' D:/tmp/b12-r10-review/832-audit.test.mjs` → `ok 1 / # tests 1 / # pass 1 / # fail 0`、exit 0，日志 `D:/tmp/b12-r10-probe-cwd.tap`；本轮新用例直接断言 cwd 下 `After/` 仍存在。
- 832 全集：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs` → `1..10 / # tests 10 / # pass 10 / # fail 0`、exit 0，日志 `D:/tmp/b12-r10-832.tap`（本轮新增 2 条，原 8 条保持绿，含 F-02 空目录用例）。

## §4 反证

- **预存目录保留**：`832-preexisting-package-target-root.test.mjs:83` 在批回退后断言 `tree(packageRoot) === ['After/']`；一审自建独立探针在 `packages=[]` 的红态基础上转绿并输出 `"packages":["After/"]`。删除 `link.targetDirs()` 或恢复前后枚举即回到红态。
- **cwd 不受影响**：`832-empty-package-root-ignores-cwd.test.mjs:79` 在 `process.chdir(cwdDir)` 且 `packageRoot=''` 的进程里，批回退后断言 `path.join(cwdDir,'After')` 仍存在；旧实现下该断言为 `false !== true`。`package-link.js:29` 对 `packageRoot === ''` 直接跳过 `sourceFolders` 循环，包根侧不产生任何文件系统调用。
- **不可达分支已删除**：`rg -n "packageTargetsBefore|packageTargetRoot" src/server/library/renamer.js` 零命中；`listSubdirs` 仍只用于图库目标目录的一层子目录清理，不是包根事实来源。

## §5 技术出口表

| # | 判据 | 实际命令与输出 |
|---:|---|---|
| 1 | 一审两条未闭合探针红→绿 | `D:/tmp/b12-r10-probe-preexisting.tap`、`D:/tmp/b12-r10-probe-cwd.tap` 均 `ok 1 / # pass 1 / # fail 0`、exit 0 |
| 2 | 832 全部用例绿；F-02 保持绿 | `D:/tmp/b12-r10-832.tap`：`1..10 / # pass 10 / # fail 0`，exit 0；其中 `832 批内第一个画师只有空目录时，第二个旧目录缺失仍须复原图库目录` ok |
| 3 | `tests/unit/b12/**`、`tests/integration/b12/**` 全跑 | 41 个测试文件展开后 `node --test --test-concurrency=1 --test-reporter=tap @files` → `1..59 / # tests 59 / # pass 59 / # fail 0`、exit 0，`D:/tmp/b12-r10-b12.tap` |
| 4 | 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap > D:/tmp/b12-r10-full.tap`：`FULL_EXIT=0`，末 12 行 `1..2303 / # tests 2303 / # pass 2302 / # fail 0 / # skipped 1 / # duration_ms 351317.0535` |
| 5a | `npm.cmd run build` | exit 0，`D:/tmp/b12-r10-build.log` 末行 `✓ built in 23.08s`；chunk >500 kB 为既有构建警告 |
| 5b | 12 后缀 `>20000 B` | `SCANNED=1244 CODE_COUNT=0 MAX=19912` |
| 5c | 四校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B12`（148 已实现 / 3 待依赖 / 11 未实现）；`PASS ZERO-READER keys=1759` |
| 6 | 归属快照 | `node tools/export-contract.mjs --seqs 832 --out D:/tmp/b12-r10-contract.json` → `SNAPSHOT modules=434 seq=251/1 missing=0 state=20`，exit 0 |

全量首跑曾出现一次 `841 不提供 Y 源独立登录入口：真实 /api/platform 面无 login 端点` 的瞬时 `fetch failed`；同文件单独重跑 `1..1 / # pass 1 / # fail 0`、exit 0，与本轮包根清理无调用关系；上表记录的是最终串行全量重跑结果。

## §6 最高要求表态

- **第 1 项**：832 的 10 条用例、B12 的 59 条、串行全量 2303 条均有可运行输出；账目终态仍按最高要求第二段统一执行，本轮不逐行判 G 行。
- **第 2 项**：`renamer` 只通过 `package-link` 导出的 `targetDirs()` 取目录事实，无深引用；无新增 `extends`、无新增模块级可变状态；12 后缀体积 `CODE_COUNT=0`，单文件未超限。
- **第 3 项**：包根目标目录事实只在 `package-link.js` 的 `created` 保存一次，`renamer.js` 不再枚举；没有覆写、旁路、兼容层或后置迁移。
- **第 4 项**：`targetDirs()` 有两个真实调用方（`prepare()` 后的一次清理集合、失败 catch 的目录清理）；删除了 `has('')` 不可达分支和空 `packageRoot` 下的相对路径构造。
- **第 5 项**：目录创建事实归 `package-link`、移动与回滚归 `renamer`，一个小改动只涉及包根侧一处事实来源；同一事实不重复表示。

seq=1/1 gate=PASS
