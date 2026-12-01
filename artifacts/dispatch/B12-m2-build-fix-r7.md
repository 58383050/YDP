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
# 任务：B12 M2 整改 r7（F-01 回滚路径 / F-03 死公开面 / F-04 复查入口被遮蔽）

BATCH=B12
SEQ=832,907,945
MUTATE=src/server/library/renamer.js,src/server/http/routes.js,src/server/download/domain.js,src/web/artist-panel/SourceManagerModal.vue,tests/**,artifacts/B12/m2-build-fix-r7.md

允许写：上述清单内文件；其余目录只读；不提交。账目由主控回填。

## 1. 判据来源

> `artifacts/B12/review/m2-r6-second.md` 末行 `M2_R6_SECOND_END: closed=1/4 fail=3 warn=3`。884 已闭合；F-01／F-03／F-04 三条，逐条按原文复现命令执行后再修。

## 2. F-01 · 832 批量回滚后已登记原图路径失效

> 二审实测：同一「第二个旧目录缺失」反例中，第一位画师登记的原图 `旧名/144510338 p0.jpg`；失败回滚后 SQLite 仍指向该路径，磁盘上只有 `144510338 p0 旧名.jpg`（`diskAtRecordedPath=false`，`not ok 1 / # fail 1`）。
>
> 根因：`src/server/library/renamer.js:173–193` 对已成功项以旧目录名**再调 `doRename`**，`rename-plan.js:23–35` 与 `naming.js:156–185` 会重新规划文件名（无画师名格式被追加画师名），回滚不是字节级复原。

要求：回滚按**原 moves 记录**逆序把文件搬回原路径（`rename-undo.js` 的现有搬移/复原能力），不得重新规划文件名。验收：二审探针 `832-review-file-path.test.mjs`（`D:/tmp/b12-m2-r6-independent/probe`）转绿，且断言 `diskAtRecordedPath=true`、库中 rel_path 与磁盘逐字节一致。

新增／调整用例需同时覆盖：目标占用、旧目录缺失、生产默认调度三条既有反例保持绿。

## 3. F-03 · 907 下载域 `onStop` 无提供方

> 二审实测：`rg -n -w onStop src tests` 仅命中 `src/server/download/domain.js:33` 与 `:146`；一个生产装配点与三个测试装配点均未传回调。
>
> 违反最高要求第 4 项（无调用方的公开面）。

要求：删除 `onStop` 参数与调用；`stop()` 只做实例定时器拆除，职责与命名一致。若确有清理需要，必须由真实提供方证明，不得为测试方便保留。

## 4. F-04 · 945 待确认分支遮住人工停用的复查入口

> 二审实测：`src/web/artist-panel/SourceManagerModal.vue:37–50,137–139` 在同一组 `v-if / v-else-if` 中先渲染待归档确认恢复，遮住 health `disabled` 的复查；补充探针 `identity=pending_archive health=disabled review=0`，而同账号后端复查 HTTP 200、`checked=1 restored=1`。
>
> 跨层契约断裂：后端允许复查，前端不给入口。

要求：`pending_archive` + `disabled` 同时存在时，复查入口与待确认恢复入口都能显示（不得互相遮蔽），且永久注销（archived、health 非 disabled）仍不出现复查。验收：二审探针 `945-review-pending-disabled.test.mjs` 转绿；`945-real-panel`、`945-archived-account-review`、`945-ui-review-entry` 保持绿。

## 5. 技术出口

1. 三条二审探针复跑（先贴红态，再贴绿态）；
2. `tests/unit/b12/**`、`tests/integration/b12/**` 全跑 `fail 0`；
3. 串行全量（输出落 `D:/tmp/b12-r7-full.tap`，只读末 12 行；长命令给足 timeout，不得反复轮询同一命令）；
4. `npm run build` exit 0；12 后缀 `>20000 B` 计数 0；四校验器 PASS；
5. `node tools/export-contract.mjs --seqs 832,907,945 --out D:/tmp/b12-r7-contract.json` → `missing=0`。

## 6. 交付

`artifacts/B12/m2-build-fix-r7.md`：每条一节，节内写「二审实测引用 → 根因 → 改动文件:行 → 红态 → 绿态 → 反证点」；末行 `seq=<n>/3 gate=<PASS|FAIL>`；末尾逐条表态未违反最高要求第 2—5 项。
