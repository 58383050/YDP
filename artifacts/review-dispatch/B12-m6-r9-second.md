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
SEQ=835,946
MUTATE=artifacts/B12/review/B12-m6-r9-second.md

允许写：`artifacts/B12/review/B12-m6-r9-second.md`（唯一交付物）；其余目录不写入、不提交 git；允许运行独立测试、构建、校验与指纹核验命令取证。

## 审核任务：B12 M6 二审 r3（续接原二审会话，复核 F-05 / F-07 / F-08 与 r8+r9 Diff）

- **审核席位**：二审（`codex/gpt-6.2-sol xhigh`，续接会话 `01a232b6-e206-7ff2-ae70-b6a3346cff6f`），独立报告，不引用一审结论。
- **基线报告**：`artifacts/B12/review/B12-m6-r7-second.md`（`closed=5/6 fail=3`），按 `REVIEW.md` §4.2 只核查 `F-05`、`F-07`、`F-08` 根因闭合、r8+r9 Diff 及直接消费方回归。
- **整改报告**：`artifacts/B12/m6-r8.md`、`artifacts/B12/m6-r9.md`
- **候选指纹**：`files=1392 totalBytes=6899348 fingerprint=5aa711b2ac257722142996753873002e4cd5d9d5c583b8eabcd9a19df7aea271`

### 逐项复核目标
1. **F-05（946⑤ HTML 文档级词法扫描 + 属性词法解析）**：
   - 核对 `src/server/account-health/page-identity.js:23-114`：从文档起点按 `<` 顺序越过注释、声明、结束标签、普通开始标签，进入标签后按双引号/单引号状态完整越过外层属性再闭合 `>`，`script`/`style`/`title`/`textarea` 原始文本整段跳过，仅真实元素起点且标签名全等 `meta` 时收集标签体；`parseAttributes` 严格按 HTML 属性词法扫描且要求 `name === 'preload-data'`（无引号不前缀匹配）；`hasProfileStructure` 删除冗余正则替换；
   - 独立复跑 `tests/unit/b12/946-meta-attr-lexer.test.mjs`、`tests/unit/b12/946-debt11-production-baseurl.test.mjs` 与真实归档复查探针，验证外层 `<div data-x="<meta ...>">`、`data-template` 引号内伪结构、`preload-data-debug`、`<script>`/`<style>`/`<title>`/`<textarea>` 均返回 `uncertain/not_normal_homepage`、画师查询 0 次、停用账号保持 `disabled`。
2. **F-07（835 / 平台失败分类）**：
   - 核对 `src/server/platform/failure.js:49-60`：非 2xx 保留原 403/429 分类与冷却且不清除登录会话；仅 `2xx + cf-mitigated: challenge` 映射 `http_403`（既有 TEMPORARY）；
   - 独立复跑 `tests/integration/platform/refresh-challenge.test.js`、`tests/integration/b12/835-work-challenge.test.mjs` 与 `tests/integration/platform/*.test.js`。
3. **F-08（835 跳转分支与 `accountUid` 约束）**：
   - 核对 `src/server/identity/input-resolve.js:60-95,259`：仅提交 URL 非主页形态才允许短链终点转 `workLinkOf`；`resolveWork` 核对显式 `input.accountUid`（两个调用点共用）；
   - 独立复跑 `tests/integration/b12/835-homepage-work-endpoint.test.mjs` 与 `tests/integration/b12/835-short-link-work.test.mjs`。
4. **账目与门禁**：核对 `artifacts/B12/fill.json`、`rule-table.md`（含 835、946 行号锚点 `input-resolve.js:74,255` 与 `page-identity.js:23-162` 及新增用例列表）两载体同步、候选指纹一致、`CODE_COUNT=0`（`main.js=19763`）、四校验器 PASS、`export-contract.mjs --seqs 835,920,946`（`missing=0`）。

### 报告格式（强制）
- 首行：`B12_M6_SECOND_R3: PASS` 或 `B12_M6_SECOND_R3: FAIL/<n>`
- 逐项给出 `F-05`、`F-07`、`F-08` 闭合状态（`CLOSED` / `OPEN`）。
- 末行：`B12_M6_SECOND_R3_END: closed=<k>/3 fail=<n> warn=<m>`
