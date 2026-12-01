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

BATCH=B12；SEQ=832；MUTATE=`src/server/library/renamer.js`、`src/server/http/routes.js`、`tests/**`、`artifacts/B12/m2-build-fix-r9.md`。账目由主控回填。

## §1 F-01 · 包根新名目录残留（清理实参错位）

**二审引用**：`artifacts/B12/review/m2-r8-second.md` F-01 实测 `packageEntries=["After/","Before/","Before/90123450 p0 Before.bin","Before/90123450 p0 Before.mpkg"]`；文件已逐字节复原，但空 `After/` 残留。仓内 fixture 只给第一位画师 K 来源名与 D 当前显示名，缺 D 来源名事实，按 `src/server/identity/names.js:25-33` 前后 K 都胜出，未进入改名清单，回退 `allMoves` 后仍绿。

**根因**：`src/server/library/renamer.js:227` 原写法 `removeEmptyTargets(prior.targetDirs)` 把目录列表当作第一个实参，而 `:26` 的签名第一参是 `fsOps`；目录列表落到默认空数组，清理循环零次执行。旧实现还按标准名拼 `galleryTarget`、`path.join(packageRoot, newFolderName)` 猜目标，不消费本次 `doRename` / `package-link` 已实际建出的目录集合。

**改动:行**：
- `src/server/library/renamer.js:26-37`：`removeEmptyTargets(fsOps, targetDirs = [])` 保持单一清理助手，按目录与一层子目录收口，只清本次目标、不删非空目录。
- `src/server/library/renamer.js:110-127`：`link.prepare()` 前后各取一次包根目录集合，差集即本次实际新建目录；`targetDirs = [newDir, ...packageTargetDirs]`，图库与包根两侧目标均来自本次已生成事实，不按标准名猜路径。
- `src/server/library/renamer.js:151-156`：单画师失败路径对包根目标统一经 `removeIfEmpty`，与自建图库目标同口径。
- `src/server/library/renamer.js:220-223`：批回滚改为 `removeEmptyTargets(fsOps, prior.targetDirs)`，不再拼名猜路径。
- `tests/unit/b12/832-package-root-rollback.test.mjs:54-55`：补第一位画师 D 来源名 `旧名`，使 K 来源序变更真正触发首项搬移。

**红态**：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-package-root-rollback.test.mjs tests/unit/b12/832-empty-first-directory-rollback.test.mjs` → `D:/tmp/b12-r9-red.tap`，`# {"...","packageEntries":["新标准名/","旧名/","旧名\\旧名.mpkg"]}`、`not ok 2`、`# pass 0 / # fail 2`。补 D 来源名后当前候选即复现残留，先红成立。

**绿态**：同一命令 → `D:/tmp/b12-r9-green.tap`，`packageEntries=["旧名/","旧名\\旧名.mpkg"]`、`ok 1/ok 2`、`# pass 2 / # fail 0`。

**反证**：二审原样独立探针 `D:/tmp/b12-m2-r8-independent/832-audit.test.mjs` 改为从本仓 `src/` 解析后，两条分别运行：`--test-name-pattern='832 independent package tree'` → `D:/tmp/b12-r9-832-independent-package-tree.tap`：`ok 1 / # tests 1 / # pass 1 / # fail 0`；`--test-name-pattern='832 independent empty first directory'` → `D:/tmp/b12-r9-832-independent-empty-first-directory.tap`：`ok 1 / # tests 1 / # pass 1 / # fail 0`。包根残留不再出现。

## §2 F-02 · 成功改名的空图库目录未回滚

**二审引用**：`artifacts/B12/review/m2-r8-second.md` F-02：`folders=["Before","MissingSource"] gallery=["After/"] trace=[]`，期望 `gallery=["Before/"]`，`# fail 1`。`renamer.js:95-125` 会新建目标并移除旧空目录，批回滚原 `:225` 对空移动集直接 `continue`，目录复原随文件搬回一起被跳过。

**根因**：把“有文件移动”误作“需要目录复原”的前提。空目录改名的目录事实（新建 `targetDirs`、删除 `sourceDirs`）独立存在，`moves` 可以为空。

**改动:行**：
- `src/server/library/renamer.js:220-223`：对每个已成功项无条件调用 `undoMoves(fsOps, prior.moves ?? [], prior.moves?.length ?? 0, prior.sourceDirs)`；`undoMoves` 先 `mkdirSync(recursive)` 重建来源目录、再逆序搬回存在的文件，空移动集仍复原目录。
- `src/server/library/renamer.js:223`：随后 `removeEmptyTargets(fsOps, prior.targetDirs)` 清理本次自建空目标；文件搬回仍只经 `undoMoves`，没有第二次 `doRename`。
- `tests/unit/b12/832-empty-first-directory-rollback.test.mjs:20-83`：新增第一位画师仅有空 `Before/`、第二位旧目录 `MissingSource` 缺失的用例，断言库路径、注册名、`gallery=["Before/"]` 且 `After/` 不残留。

**红态**：`D:/tmp/b12-r9-red.tap` 第二条 `not ok 1`、`# {"...","gallery":["After/"]}`、`# pass 0 / # fail 2`。

**绿态**：`D:/tmp/b12-r9-green.tap` 第一条 `ok 1`、`# {"...","gallery":["Before/"]}`、`# pass 2 / # fail 0`。

**反证**：把 `:222` 恢复成 `if (!prior.moves || prior.moves.length === 0) continue;` 即回到二审红态；当前独立探针两条均绿，且 832 五条既有反例保持绿，证明文件搬回路径未变成二次 `doRename`、默认调度无后台重试。

## §3 技术出口表

| # | 判据 | 实际命令与输出 |
|---:|---|---|
| 1 | 二审两条独立探针红→绿 | 二审 `832-final-package-tree.tap` / `832-final-empty-gallery.tap` 各 `# fail 1`；本轮 `D:/tmp/b12-r9-832-independent-*.tap` 各 `ok 1 / # tests 1 / # pass 1 / # fail 0`，exit 0 |
| 2 | 832 五条既有反例全绿 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs` → `D:/tmp/b12-r9-832-focused.tap`：`1..8 / # pass 8 / # fail 0`（含 2 条新增） |
| 3 | `tests/unit/b12/**`、`tests/integration/b12/**` | `D:/tmp/b12-r9-b12.tap`：`1..57 / # tests 57 / # pass 57 / # fail 0`，exit 0 |
| 4 | 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap > D:/tmp/b12-r9-full.tap`；最终字节上一次跑完，`FULL_EXIT=0`，末 12 行 `1..2301 / # tests 2301 / # pass 2300 / # fail 0 / # skipped 1 / # duration_ms 358059.7715` |
| 5a | `npm.cmd run build` | `D:/tmp/b12-r9-build.log`：`✓ 743 modules transformed.`、`✓ built in 16.69s`、exit 0；chunk >500 kB 为既有构建警告 |
| 5b | 12 后缀 `>20000 B` | `SCANNED=1242 CODE_COUNT=0 MAX=19912` |
| 5c | 四校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B12`（148 已实现 / 3 待依赖 / 11 未实现）；`PASS ZERO-READER keys=1758` |
| 6 | 归属快照 | `node tools/export-contract.mjs --seqs 832 --out D:/tmp/b12-r9-contract.json` → `SNAPSHOT modules=434 seq=251/1 missing=0 state=20`，exit 0 |

## §4 最高要求第 2—5 项表态

- **第 2 项**：本轮只沿既有 `renamer → package-link / rename-undo` 的依赖方向整理目录事实；包根目标由 `link.prepare()` 前后磁盘差集得到，不深引用 package-link 内部字段。未新增 `extends`，未新增模块级可变状态；`renamer.js` / `routes.js` 均未超 20 KB，机检 `CODE_COUNT=0`。
- **第 3 项**：目录清理只有一个助手 `removeEmptyTargets`，文件搬回只有 `undoMoves` 一条路径；没有覆写、旁路、兼容层、后置迁移或第二套按标准名拼路径的回退。
- **第 4 项**：`targetDirs` 被单画师失败清理与批回滚两处真实调用方消费，不是预留公开面；空移动集仍调用 `undoMoves` 是为复原已实际删除的目录，不是为不存在的场景加校验。
- **第 5 项**：同一批目标目录事实只在 `doRename` 的 `targetDirs` 中保存一次，单画师失败与批回滚共同消费；一个小改动不需要同步改多处表示。

seq=1/1 gate=PASS
