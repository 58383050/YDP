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
SEQ=946
MUTATE=artifacts/B12/review/B12-m6-r11-second.md

允许写：`artifacts/B12/review/B12-m6-r11-second.md`（唯一交付物）；其余目录不写入、不提交 git；允许运行独立测试、构建、校验与指纹核验命令取证。

## 审核任务：B12 M6 审核席 r5（`codex/gpt-6.2-sol xhigh`，复核 F-05 熔断重设计与 r11 Diff）

- **审核席位**：审核席（`codex/gpt-6.2-sol xhigh`，续接会话 `01a234f5-a73f-7332-85c7-211968ffc530`），独立报告，不引用一审结论。
- **基线报告**：`artifacts/B12/review/B12-m6-r10-second.md`（`closed=1/2 fail=1`；`F-08` 已 CLOSED，仅剩 `F-05`），按 `REVIEW.md` §4.2 核查 `F-05` 熔断重设计、r11 Diff 及直接消费方回归。
- **整改报告**：`artifacts/B12/m6-r11.md`
- **候选指纹**：`files=1392 totalBytes=6906200 fingerprint=28cbd76794b5ed0f7760083fef3d005a6e9b9af281a65e983dac39e52f5016c7`

## 分诊（主控填）
| FAIL | 判定 | 依据条款 | 进整改 |
| --- | --- | --- | --- |
| F-05 | 成立 | `REVIEW.md` §1.1 & §4.1（触发 §4.1 熔断重设计：废除正则，采用严格限定 WHATWG ASCII 空白的字符状态机） | 是（r11 已重设计） |

### 复核目标
1. **F-05（946⑤ WHATWG ASCII 空白字符状态机）**：
   - 核对 `src/server/account-health/page-identity.js:21-150` 已删除所有标签/属性/结束标签正则，改由 `ASCII_WHITESPACE`（仅 TAB/LF/FF/CR/SPACE）+ `readTag` / `skipRawText` / `metaAttributes` 承担全部标签与原始文本词法；
   - 独立复跑 `tests/unit/b12/946-meta-attr-lexer.test.mjs`、`tests/unit/b12/946-debt11-production-baseurl.test.mjs`、`tests/integration/account-health/*.test.js` 及对照 Chrome `DOMParser` 探针，验证 `</textarea\u00a0>`、`</script\u00a0>`、`<meta\u00a0name=...>`、`<meta name\u00a0=...>`、`<meta name=preload-data\u00a0x>` 等非 ASCII 空白边界全部返回 `uncertain/not_normal_homepage`、画师接口查询 0 次、停用账号保持 `disabled`；真实 `</script\t>` 与常见正常主页仍恢复 `{checked:1, restored:1}`。
2. **账目与门禁**：核对 `artifacts/B12/fill.json`、`rule-table.md`（946 行 `page-identity.js:21-205`）两载体同步、候选指纹一致、`CODE_COUNT=0`（`main.js=19763`、`page-identity.js=7383`）、四校验器 PASS、`export-contract.mjs --seqs 835,920,946`（`missing=0`）。

### 报告格式（强制）
- 首行：`B12_M6_SECOND_R5: PASS` 或 `B12_M6_SECOND_R5: FAIL/<n>`
- 给出 `F-05` 闭合状态（`CLOSED` / `OPEN`）及直接消费方回归结论。
- 末行：`B12_M6_SECOND_R5_END: closed=<k>/1 fail=<n> warn=<m>`
