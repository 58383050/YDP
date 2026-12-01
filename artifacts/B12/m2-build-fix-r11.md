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

# B12 M2 整改 r11（seq 832）

范围：`src/server/library/package-link.js`、`src/server/library/renamer.js`、`tests/unit/b12/` 两条新增反例、本报告。账目由主控回填，本交付不改账目文件。

## §1 F-01 · 多层包目录回滚后残留自建空目标树

**二审引用**：`artifacts/B12/review/m2-r10-second.md` F-01 指出 `package-link.js` 递归规划按父目录在前记录新建目录，`renamer.js` 直接把这份顺序交给清理循环；父目录首次检查时子目录仍在，子目录删除后父目录没有再处理。独立探针 `832-nested-candidate.tap` 显示包根残留 `FirstNew/`、`FirstNew/book/`，`# fail 1`；反转目录遍历顺序的 countercheck 为 `# fail 0`。

**根因**：`package-link.js` 的 `walk` 用父目录先于子目录的顺序生成待创建目录（这是 `mkdirSync` 逐级建目录所需的顺序），同一数组又被 `discard()` 的 `dropIfEmpty` 直接消费。图库侧的 `removeEmptyTargets` 也按传入顺序遍历。清理空目录树必须先删除最深子目录，再逐级删除父目录；沿用创建顺序会漏掉父链。

**改动:行**：
- `src/server/library/package-link.js:11` 把注释更正为“父目录先于子目录，供 mkdir 逐级建目录；清理时必须倒序”，不新增第二套目录事实。
- `src/server/library/package-link.js:55` 的 `dropIfEmpty` 按路径长度倒序删除，即先子后父；`created` 仍由 `prepare()` 唯一记录实际创建目录，`discard()` 继续消费同一份事实。
- `src/server/library/renamer.js:27` 的 `removeEmptyTargets` 同样按路径长度倒序；这是图库目标目录的既有单层清理入口，避免新加入的多层包路径在通用清理处再次暴露顺序依赖。
- `tests/unit/b12/832-nested-package-target-cleanup.test.mjs:27` 新增用例：包内 `book/part/page/` 与 `.mpkg/.bin`，第二画师旧目录缺失触发整批回滚，断言图库、包根目录树及三份文件字节完全复原，包内自建 `FirstNew/` 树为零残留。

**红态**：补用例后、实现前，`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-nested-package-target-cleanup.test.mjs > D:/tmp/b12-r11-nested-red.tap` → `# fail 1`、exit 1；日志首行实际 `packageEntries` 多出 `FirstNew/`、`FirstNew\book/`。二审隔离副本原探针 `832-nested-candidate.tap` 同样 `# fail 1`、exit 1。

**绿态**：实现后同命令 → `ok 1 / # tests 1 / # pass 1 / # fail 0`、exit 0，日志 `D:/tmp/b12-r11-nested-green.tap`（两新用例合跑时为 `D:/tmp/b12-r11-new-two-green.tap`）。把本轮两处源文件同步进二审隔离副本后，`node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832-5-nested-package' 832-independent.test.mjs` → `ok 1 / # pass 1 / # fail 0`、exit 0，日志 `D:/tmp/b12-r11-832-5-nested-probe-green.tap`。

**反证**：新用例直接断言 `tree(packageRoot)` 不含任何 `FirstNew` 路径，且 `FirstOld/book/part/page/` 下二进制按原名与原字节读回。恢复按创建顺序删除或只删一层，`D:/tmp/b12-r11-nested-red.tap` 的 `FirstNew/`、`FirstNew\book/` 断言立即复现。

## §2 F-02 · 无实际搬移的项被计入完成清单

**二审引用**：`artifacts/B12/review/m2-r10-second.md` F-02 指出 `identity/names.js:25–38` 纳入两个不同来源显示名，`naming.js:44–57` 将 `Middle:Local`、`Middle?Local` 映射为同一 `Middle_Local`；`renamer.js` 对此返回 `ok:true, renamed:false`，没有 moves，却仍进入完成清单。回滚迭代 `undefined` 得到 `prior.moves is not iterable`，先前已搬的画师未复原。独立探针 `832-local-name-candidate.tap` 为 exit 1、`# fail 1`。

**根因**：`applyNameOrderRenames` 把“调用成功”当作“发生搬盘”写入 `completed`。`doRename` 在目标本地目录名不变时提前返回 `{ renamed:false }`，此时没有 `allMoves`／`sourceDirs`／`targetDirs`；把该结果塞进回滚集合后，catch 中按 `moves` 迭代即抛类型错误，并提前终止对更早成功项的还原。

**改动:行**：
- `src/server/library/renamer.js:209`：`result.renamed === false` 直接 `continue`，无实际搬移、无目录变化的项不进入完成清单。
- `src/server/library/renamer.js:215-217`：进入完成清单的 `moves`、`sourceDirs`、`targetDirs` 显式经 `Array.isArray` 归一，空数组合法，`undefined` 不进入后续迭代或 `undoMoves` 的目录重建。
- `tests/unit/b12/832-middle-same-local-name-rollback.test.mjs:24` 新增用例：第一项真实搬移、中间项 `Middle:Local → Middle?Local` 共用本地目录 `Middle_Local`、第三项缺源；断言错误仍是缺源 `ENOENT` 而非 `prior.moves is not iterable`，库路径、磁盘目录和第一项文件字节全部复原。

**红态**：补用例后、实现前，`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-middle-same-local-name-rollback.test.mjs > D:/tmp/b12-r11-middle-red.tap` → `# fail 1`、exit 1；日志首行实测 `thrown:"prior.moves is not iterable"`、`gallery:["FirstNew/","FirstNew/912341 p0 FirstNew.jpg=ffd800bc0178ffd9","Middle_Local/"]`。二审隔离副本原探针 `832-local-name-candidate.tap` 同样 exit 1、`# fail 1`。

**绿态**：实现后同命令 → `ok 1 / # tests 1 / # pass 1 / # fail 0`、exit 0，日志 `D:/tmp/b12-r11-middle-green.tap`（两新用例合跑时为 `D:/tmp/b12-r11-new-two-green.tap`）。把本轮 `renamer.js` 同步进二审隔离副本后，`node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832-2-middle-same-local-name' 832-independent.test.mjs` → `ok 1 / # pass 1 / # fail 0`、exit 0，日志 `D:/tmp/b12-r11-832-2-middle-probe-green.tap`。

**反证**：新用例的 `assert.doesNotMatch(probe.error, /not iterable/)` 与第一项目录/字节复原断言共同排除“仅吞掉类型错误但未回滚”的伪绿。把 `renamed:false` 放回 `completed`，`D:/tmp/b12-r11-middle-red.tap` 的 `prior.moves is not iterable` 与 `FirstNew/` 残留立即复现。

## §3 技术出口表

| # | 判据 | 实际命令与输出 |
|---:|---|---|
| 1 | 二审两条独立探针红→绿 | 原探针在二审副本的候选红态：`832-nested-candidate.tap`、`832-local-name-candidate.tap` 各 `# fail 1`、exit 1；同步本轮 `package-link.js`、`renamer.js` 后，`D:/tmp/b12-r11-832-5-nested-probe-green.tap`、`D:/tmp/b12-r11-832-2-middle-probe-green.tap` 各 `ok 1 / # pass 1 / # fail 0`、exit 0 |
| 2 | 832 全部用例绿 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs > D:/tmp/b12-r11-832.tap` → `# tests 12 / # pass 12 / # fail 0 / # skipped 0`、exit 0（原 10 条保持绿，新增 2 条） |
| 3 | B12 全集绿 | `tests/unit/b12/**`、`tests/integration/b12/**` 展开 43 个测试文件 → `D:/tmp/b12-r11-b12.tap`：`# tests 61 / # pass 61 / # fail 0 / # skipped 0`、exit 0 |
| 4 | 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap > D:/tmp/b12-r11-full.tap`：`FULL_EXIT=0`，末 12 行 `1..2305 / # tests 2305 / # pass 2304 / # fail 0 / # cancelled 0 / # skipped 1 / # todo 0 / # duration_ms 351656.4786` |
| 5a | 构建 | `npm.cmd run build > D:/tmp/b12-r11-build.log 2>&1` → `BUILD_EXIT=0`，末行 `✓ built in 17.56s`；Vite chunk >500 kB 为既有警告 |
| 5b | 单文件体积 | `src,tests` 12 种代码后缀扫描 `SCANNED=1246 CODE_COUNT=0` |
| 5c | 四校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B12`；`PASS ZERO-READER keys=1759`；四条命令 exit 0 |
| 6 | 归属快照 | `node tools/export-contract.mjs --seqs 832 --out D:/tmp/b12-r11-contract.json` → `SNAPSHOT modules=434 seq=251/1 missing=0 state=20`、exit 0 |

### 改动文件:行与 `git diff --stat`

当前工作区 `git diff --stat -- src/server/library/renamer.js src/server/library/package-link.js` 实际输出：

```text
 src/server/library/package-link.js |   5 +-
 src/server/library/renamer.js      | 122 +++++++++++++++++++++++++++++++------
 2 files changed, 106 insertions(+), 21 deletions(-)
```

两条新增用例为未跟踪文件，不计入上述已跟踪文件的 `git diff --stat`：`tests/unit/b12/832-nested-package-target-cleanup.test.mjs:27`、`tests/unit/b12/832-middle-same-local-name-rollback.test.mjs:24`。本轮未改 `src/server/http/routes.js`，也没有写未落地设计。

## §4 最高要求表态

- **第 1 项**：F-01／F-02 各有仓内反例与可复跑红绿日志，二审两条独立探针在同步本轮源码后转绿；832 为 12/12、B12 为 61/61、串行全量 2304 pass / 0 fail / 1 skip。账目终态仍按最高要求第二段统一执行，本批不逐行判 G 行。
- **第 2 项**：没有新增跨模块深引用；`package-link` 继续只导出原有接口，`renamer` 只消费其返回结果，不读写内部字段。无新增 `extends`、无新增模块级可变状态；代码后缀 `CODE_COUNT=0`。
- **第 3 项**：目录创建事实仍只在 `package-link.js` 的 `created` 保存一次；完成清单边界只在 `applyNameOrderRenames` 一处按 `renamed:false` 判定，没有覆写、旁路、兼容层或后置迁移。
- **第 4 项**：`Array.isArray` 归一服务于真实调用方 `undoMoves`／`removeEmptyTargets`，不是对上层已保证不变量的重复校验；删除 `renamed:false` 项后没有新增不可达分支或“以后可能”回退。
- **第 5 项**：创建顺序与清理顺序在同一模块内以一处排序表达，不复制目录树事实；完成清单只增加一道边界判断，后续回滚无需为每个调用方单独补防御。

seq=1/1 gate=PASS
