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
# 任务：B12 M2 整改 r1（833 证据闸、907 生产断链）

BATCH=B12
SEQ=833,884,907
MUTATE=src/server/attribution/confirm.js,src/server/attribution/review.js,src/server/download/redownload.js,src/server/download/service.js,src/server/download/domain.js,src/server/cover/generator.js,tests/integration/b12/**,tests/unit/b12/833-**,tests/integration/download/588-redownload-triggers.test.js,artifacts/B12/m2-build-fix-r1.md

允许写：上述清单内文件；其余目录只读；不提交。账目由主控回填，**不要**动 `fill.json`／`rule-table.md`／`debt.md`。若发现必须动清单外文件：在报告里写「需扩范围：文件:行 + 为什么清单内文件无法承载」然后停下，**不得**用桩件绕过。

## 1. 判据来源

`artifacts/B12/review/m2-first.md`（`closed=3/5 FAIL=2`）。两条 FAIL 原文在该文件 §833、§907，逐条读，按它给的 `文件:行` 与实测输出核对。

## 2. 833 · PF-005：证据闸是启发式，可绕过

一审实测（真 HTTP + 真 SQLite）：

```
DIRECT_CONFIRM http=200 itemStatus=resolved accounts=["u-direct"]
OTHER_NOTE http=200 itemStatus=open
CONFIRM1 http=200 itemStatus=open accounts=0
CONFIRM2 http=200 itemStatus=resolved accounts=1 accountUids=["u-probe-833"]
```

缺陷：闸门看的是「最近一条 applied 决策是不是 `other_note`」（`src/server/attribution/confirm.js:39-43`），因此
- 新事项无任何决策、无证据直接 `confirm` → 放行；
- 先 `other_note` 再 `confirm` 一次被拦，但 `src/server/attribution/review.js:135` 已把 `confirm` 记成 applied，第二次 `confirm` 时 latest 不是 `other_note` → 闸失效。

**要求**：证据判定只读该事项自有事实（`evidence` 与 `review_decision`），不依赖「最近一条决策」这种历史启发式；三条路径都必须被拦：①无决策无证据直接 confirm；②`other_note` 后首次 confirm；③随后再次 confirm。带明确证据的 confirm 仍须正常写入并 `resolved`。

**用例**：`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs` 补上述三条负例 + 一条正例（带证据放行），全部走真 HTTP + 同库；`833-manual-correction-approval-evidence.test.mjs` 保留。

## 3. 907 · PF-079：生产适配器丢掉 `force`，用例用桩假绿

一审实测：

```
AUTO created=false reason=local_complete
FORCE_ENDPOINT {"triggered":false,...,"relPath":"画师甲/907 p0 画师甲.png","taskId":null,"created":false}
TASKS=0
```

缺陷：`src/server/download/redownload.js:4-9` 的生产适配器只把 `{workId, pageKey}` 传给 `requestCard`，`force` 丢失；生产装配 `src/server/download/domain.js:134-137` 正是 `createRedownload({cardsOf, requestCard: service.requestCard})`；`service.js:147` 只读 `card.force`。用例 `tests/integration/b12/907-manual-redownload-existing.test.mjs:39-45` 自造 lambda 转发 `force`，绕过了断链。

**要求**：让生产适配器把人工入口的 `force` 送到 `service.requestCard`（单一路径，不加第二套开关）；用例必须经生产 `createRedownload` 装配断言，不得自造转发 lambda。人工路径建单（`created=true`、新产物落替代名、原图字节不变），自动路径仍 `local_complete`。

**补证**：`tests/integration/download/588-redownload-triggers.test.js` 若已有同主题覆盖，扩到「文件存在 + force」这一档，保持该文件是唯一入口级的适配器用例。

## 4. 884 · 建议项（非阻断，可写明理由保留）

一审 WARNING：`src/server/cover/generator.js:82-89` 与 `:191-198` 各写了一遍「缓存字节必须可解码」判定。

按最高要求 5「同一事实不得在多处重复表示」：若两处判定确实同义，收拢成一个判定函数供两处调用；若两处需要的判定不同，在报告里写清差异与理由，保留现状。**不许**为此新建模块或加参数开关。

## 5. 技术出口

1. 三条目标用例单跑 `EXIT=0`、末行 `fail 0`（含新补负例/正例）；
2. 串行全量 `node --test --test-concurrency=1 --test-reporter=tap` → `fail 0`；
3. `npm run build` → exit 0；
4. 12 个代码后缀无 `>20000 B`；
5. 四校验器末行 PASS（`verify-batch-plan` / `verify-schedule` / `verify-batch-table B12` / `verify-readers`）；
6. `node tools/export-contract.mjs --seqs 833,884,907 --out <tmp>` → `missing=0`。

## 6. 交付

`artifacts/B12/m2-build-fix-r1.md`：

- 首行 `B12_M2_FIX_R1: PASS` 或 `B12_M2_FIX_R1: FAIL`
- §833：改的文件:行、三条负例与一条正例的实测输出、反证点
- §907：生产链路改动点、经生产装配的实测输出（`created` / `taskId` / 替代名 / 原图字节）、反证点
- §884：收拢或保留的理由
- §技术出口表（6 项 + 末行）
- 显式声明：src 改动是否全部落在清单内；未新增 `extends`、未登记状态、未加兼容层；未提交
- 末行 `FAIL行=<n>/2 gate=<PASS|FAIL>`

报告末尾逐条表态：本次改法未违反最高要求第 2—5 项。
