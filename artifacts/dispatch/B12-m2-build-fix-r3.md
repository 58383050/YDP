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
# 任务：B12 M2 整改 r3（833 D 标签死闸）

BATCH=B12
SEQ=833
MUTATE=src/server/attribution/confirm.js,src/server/attribution/review.js,tests/integration/b12/833-**,tests/unit/b12/833-**,artifacts/B12/m2-build-fix-r3.md

允许写：上述清单内文件；其余目录只读；不提交。账目由主控回填。

## 1. 判据来源

`artifacts/B12/review/m2-first-r2.md` §833「残余 FAIL」：

```
LABEL_NOFLAG http=200 err= itemStatus=resolved mainArtistId=1 appliedConfirm=1
```

三条事实：

1. `src/server/attribution/confirm.js:104-105` 的闸门写作 `action === 'confirm_artist' && payload.dLabelCorrection === true && !hasExplicitCorrectionEvidence(item)`——只有调用方自报 `dLabelCorrection: true` 才查证据；
2. `src/server/attribution/confirm.js:41` 的 `isCorrectionItem` 对 `artist_label` 直接返回 `false`，顶层闸门 `src/server/attribution/review.js:152-153` 也不覆盖该 kind；
3. 生产调用方从不发该字段（`src/web/review/item-model.js:76` 的 label payload 只有 `action`／`correctArtistId`／`wrongArtistId`；`rg dLabelCorrection src` 仅命中 `confirm.js:104`）。

结论：D 标签这条闸门在生产上不可达，等于死闸；无证据的 `artist_label` 确认仍写入归属并 `resolved`。

## 2. 要做的

1. **闸门判据回到事项本身**：修正类事项的识别不得依赖调用方自报字段。按 PF-005 的义务（「只有经人工批准与明确证据才能形成有效关联」）与 `PF_CURRENT.json` refs `Q1-Q3;S10-2-B`，把「P UID 修正」与「D 标签修正」都纳入同一证据闸；普通建关联（非修正）不得被误拦。
2. **删掉死字段分支**：`dLabelCorrection` 这一路若无人发送，按最高要求 4「不写不可达分支／不放无调用方判定」处理，不要保留成可选旁路。
3. **收掉重复校验**：`confirm.js:188-189` 与 `review.js:152-153` 对同一不变量各校一遍，只留一处权威判定；`isCorrectionItem(item, payload)` 里未使用的 `payload` 参数一并处理（不留无意义形参）。
4. **用例**：`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs` 补一条负例——`artist_label` 事项无证据、不传任何自报字段时 `confirm_artist` 必须被拒（`400 correction_evidence_required`、`open`、无绑定、无 applied confirm），再加一条正例（该事项携带明确证据后正常 `resolved`）。全部真 HTTP + 同库。
5. **WARNING 处理**：`tests/unit/b12/833-manual-correction-approval-evidence.test.mjs:10` 的 `subjectKey: 'acct-833'` 不匹配 `isCorrectionItem` 的 `^p:\d+$`／`^u-(p|d)-`，该文件不能充当闸门证据——要么让它的 subject 落在真实修正形态上并真验闸门，要么明确它只覆盖「`other_note` 后保持 open」这一条，并在报告里写明「不作闸门证据」。

## 3. 技术出口

1. 833 相关用例单跑 `fail 0`（含新负例/正例）；
2. `tests/integration/attribution/` 下 `decisions-*.test.js` 回归 `fail 0`；
3. 串行全量 `node --test --test-concurrency=1 --test-reporter=tap` → `fail 0`（偶发项单跑 3 次记录，不改其代码）；
4. `npm run build` → exit 0；
5. 12 个代码后缀无 `>20000 B`；
6. 四校验器末行 PASS；
7. `node tools/export-contract.mjs --seqs 833 --out <tmp>` → `missing=0`。

## 4. 交付

`artifacts/B12/m2-build-fix-r3.md`：

- 首行 `B12_M2_BUILD_FIX_R3: PASS` 或 `B12_M2_BUILD_FIX_R3: FAIL`
- §闸门判据：改的文件:行、`artist_label` 与 `account_ownership` 各自如何被同一闸覆盖、普通建关联为何不被误拦
- §死字段处理：`dLabelCorrection` 是否已无分支
- §重复校验收拢：只留哪一处
- §实测：负例/正例输出（含 `LABEL_NOFLAG` 复跑结果应为 400）+ 回归末行
- §技术出口表（7 项 + 末行）
- 显式声明：未新增 `extends`、未新增未登记状态、未加兼容层、未提交
- 末行 `FAIL行=<n>/1 gate=<PASS|FAIL>`

报告末尾逐条表态：本次改法未违反最高要求第 2—5 项。
