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

## §1 一审残留引用与根因

`artifacts/B12/review/m2-r7-first.md` 末行 `M2_R7_FIRST_END: closed=2/3 fail=1 warn=2`，F-03／F-04 已闭合，F-01 残留一条。报告 §1.4 实测：批内先成功后失败时图库回到 `旧名/`，包根仍停在 `新标准名/`；`packageEntries=["新标准名/","新标准名\\旧名.mpkg"]`、`libraryEntries=["旧名/","旧名\\144510338 p0.jpg"]`。

根因：`doRename` 成功结果只带图库 `moves`／`sourceDirs`／`targetDir`，不含 `link.moves`／`link.sourceDirs`；`applyNameOrderRenames` 只用 `prior.moves`，与「同批执行、同批回退（allMoves）」声明不符。本轮改由 `doRename` 成功结果一次性带出完整移动集与两侧源目录，批回滚只消费这份结果。

## §2 改动文件:行

- `src/server/library/renamer.js:22-33`：空目录清理助手按目录与一层子目录收口，不删除非空目标。
- `src/server/library/renamer.js:74-78`：单画师改名失败收复用状态增加 `sourceDirs`、`targetDirs`。
- `src/server/library/renamer.js:80-93`：`shouldRemoveNewDir` 与 `cleanTarget` 收敛自建目标清理。
- `src/server/library/renamer.js:110-118`：`allMoves`、`sourceDirs`、`targetDirs` 由已生成的图库与包根移动事实组成。
- `src/server/library/renamer.js:135-144`：成功结果带出 `moves`、`allMoves`、`sourceDirs`、`targetDirs`。
- `src/server/library/renamer.js:151-158`：单画师失败路径仍只经 `undoMoves`，并清自建图库目标与空包根目标。
- `src/server/library/renamer.js:205-240`：批回滚用同一份 `allMoves` 逆序复原，清理两侧目标目录并恢复 SQLite `rel_path`。
- `src/server/http/routes.js:100-107`：组合根传入改名前后快照，不新增领域逻辑。
- `tests/unit/b12/832-package-root-rollback.test.mjs:27`：新增 832 包根回滚反例。

## §3 红/绿态

红态（`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-package-root-rollback.test.mjs` → `D:/tmp/b12-r8-package-red.tap`）：

```
# {"error":"ENOENT...other-old","folders":[...旧名...],"libraryEntries":["旧名/","旧名\\144510338 p0.jpg"],"packageEntries":["新标准名/","新标准名\\旧名.mpkg"]}
not ok 1 - 832 批内第二个旧目录缺失且包根已配置：失败后库、图库与包根均回到原名
# tests 1 / # pass 0 / # fail 1
```

绿态（同一命令 → `D:/tmp/b12-r8-package-green.tap`）：

```
# {"error":"ENOENT...other-old","folders":[{"artist_id":1,"rel_path":"旧名"},{"artist_id":2,"rel_path":"other-old"}],"libraryEntries":["旧名/","旧名\\144510338 p0.jpg"],"packageEntries":["旧名/","旧名\\旧名.mpkg"]}
ok 1 - 832 批内第二个旧目录缺失且包根已配置：失败后库、图库与包根均回到原名
# tests 1 / # pass 1 / # fail 0
```

## §4 三处一致性实测

绿态探针同一行输出证明：SQLite `artist_folder.rel_path` 为 `旧名` / `other-old`；图库磁盘目录与文件为 `旧名/144510338 p0.jpg`；包根目录与包文件为 `旧名/旧名.mpkg`，且无 `新标准名/` 残留。用例另逐字节断言图库原图 `first-original` 与包文件 `first-package` 未变（`tests/unit/b12/832-package-root-rollback.test.mjs:90-102`）。

## §5 技术出口表

| # | 判据 | 实际输出 |
|---:|---|---|
| 1 | 新反例红→绿 | 红 `# fail 1` → 绿 `# pass 1 / # fail 0`，见 §3 |
| 2 | 三条现有 832 反例＋`832-review-file-path` | `D:/tmp/b12-r8-focused-final.tap`：`1..5 / # pass 5 / # fail 0` |
| 3 | B12 单元/集成全跑 | `D:/tmp/b12-r8-b12.tap`：`1..56 / # pass 56 / # fail 0` |
| 4 | 串行全量 | `D:/tmp/b12-r8-full.tap`：`1..2300 / # pass 2299 / # fail 0 / # skipped 1`，exit 0 |
| 5a | `npm.cmd run build` | exit 0，`✓ built in 19.76s` |
| 5b | 12 后缀 `>20000 B` | `SCANNED=1241 CODE_COUNT=0 MAX=19912` |
| 5c | 四校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B12`；`PASS ZERO-READER keys=1758` |
| 6 | 归属快照 | `node tools/export-contract.mjs --seqs 832 --out D:/tmp/b12-r8-contract.json` → `SNAPSHOT modules=434 seq=251/1 missing=0 state=20`，exit 0 |

## §6 最高要求第 2—5 项表态

- **第 2 项**：未新增 `extends`；未新增模块级可变状态；`allMoves` 是 `doRename` 已有产物的完整带出，依赖方向仍为组合根 → renamer → 纯搬移助手；`renamer.js` 19,833 B、`routes.js` 15,003 B，均 ≤20 KB。
- **第 3 项**：批回滚与单画师失败回退共用 `undoMoves` 唯一搬回路径；没有覆写、旁路、兼容层或后置迁移修缮。
- **第 4 项**：没有新增无调用方公开面，没有对上层不变量重复校验；`nameSnapshots` 只承载已被组合根掌握的改名前后快照。
- **第 5 项**：同一移动事实只在 `doRename` 生成一次并沿调用链复用；包根与图库的目标清理共用同一助手，小改动不牵涉无关模块。

seq=1/1 gate=PASS
