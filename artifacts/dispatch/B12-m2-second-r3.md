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

BATCH=B12
SEQ=833
MUTATE=artifacts/B12/review/m2-second-r3.md

# 任务：B12 M2 整改 r3 二审（833 D 标签死闸）

允许写 `artifacts/B12/review/m2-second-r3.md`；其余目录只读；按派单运行独立验证，输出落获准目录，不提交。

## 独立审核纪律

- 不读取 `artifacts/B12/review/m2-first-r3.md` 的结论，不引用一审判断；只读原件、执行报告、代码、用例和实际运行结果。
- 只判本轮范围；新增 FAIL 必须与本轮 Diff 直接关联，并附 `文件:行` 与可复现命令/输出。风格、命名和未证实风险归 WARNING。
- 若认为 D 标签修正的生产可达性、普通建关联识别或证据闸覆盖面存在缺口，须给出确切运行时调用路径或真实 HTTP 探针，不得仅凭命名推断。

## 审核对象

- 执行报告：`artifacts/B12/m2-build-fix-r3.md`
- 候选 SHA256：
  - `src/server/attribution/confirm.js` — `04077A8D23045B579E858079CAA144C9069F9071C258228273E4DAD587C815A1`
  - `src/server/attribution/review.js` — `A5703096BBAED6D893EF60B53DBAD1C353E46C374E2197BD7335C7FD6A1068AD`
  - `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs` — `8858B66C681ADA3C2C589576D7EAC4DACA7398DB0643A4CE09B5FFEFE4381976`
  - `tests/unit/b12/833-manual-correction-approval-evidence.test.mjs` — `59915A1EA9C5A84D545EA1DABE45C856B6F0BE8E5FC48E11C7C45252F8FB157D`
  - `artifacts/B12/m2-build-fix-r3.md` — `A19E208B4F3F8A79C997B2181EBB32AE9A9F846DEFCA3F4C10E79A356E3D0A30`

## 本轮范围

1. F-01：`artist_label` 的 D 标签修正不得依赖调用方自报 `dLabelCorrection`；无证据时必须 `400 correction_evidence_required`、事项保持 `open`、不写绑定/归属、无 applied confirm。
2. W-01：`tests/unit/b12/833-manual-correction-approval-evidence.test.mjs` 的 subject 是否落在真实修正形态并真验闸门；若只证放行方向，报告须明确它不作拦截证据。
3. W-02：同一证据不变量是否只有一个权威判定；`isCorrectionItem` 是否已去除无意义 `payload` 形参。
4. 普通建关联是否未被误拦：作品 PID 上的 `artist_label` 与 `account_ownership` 非修正事项。
5. r3 Diff 的直接消费方与 `tests/integration/attribution/decisions-*.test.js` 回归。
6. 重点独立核：`u-d-*`／`u-p-*`／`p:<id>` 识别面是否只存在于测试与注释、生产受理方是否可达；若不可达，按原件 PF-005 与本轮任务判断是 FAIL 还是 WARNING，并给出依据。

## 必跑验证

- 833 两份目标用例单跑，含新负例/正例，末行 `fail 0`。
- `tests/integration/attribution/decisions-*.test.js` 回归，末行 `fail 0`。
- 至少独立写一个真 HTTP + 同库探针复核 `u-d-*` 无证据与有证据两条路径；另核 `rg -n "dLabelCorrection" src tests` 零命中。
- 抽样或完整复核执行报告的全量、build、体积、四校验器、归属快照；写明命令与末行。

## 报告

首行 `B12_M2_SECOND_R3: PASS` 或 `B12_M2_SECOND_R3: FAIL`。

正文按 F-01、W-01、W-02、普通关联、生产可达性、回归六项给结论；每条 FAIL 附 `文件:行` + 实测输出；末行 `FAIL行=<n>/3 gate=<PASS|FAIL>`。
