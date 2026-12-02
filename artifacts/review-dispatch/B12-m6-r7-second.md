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
SEQ=835,920,946
MUTATE=artifacts/B12/review/B12-m6-r7-second.md

允许写：`artifacts/B12/review/B12-m6-r7-second.md`（唯一交付物）；其余目录不写入、不提交 git；允许运行独立测试、构建、校验与指纹核验命令取证。

## 审核任务：B12 M6 二审 r2（续接原二审会话，复核 F-01—F-06 与本轮 Diff）

- **审核席位**：二审（`codex/gpt-6.2-sol xhigh`，续接会话 `01a232b6-e206-7ff2-ae70-b6a3346cff6f`），独立报告，不引用一审结论。
- **基线报告**：`artifacts/B12/review/B12-m6-second.md`（`FAIL/6`），按 `REVIEW.md` §4.2 只核查 `F-01`—`F-06` 根因闭合、r7 Diff 及直接消费方回归。
- **整改报告**：`artifacts/B12/m6-r7.md`
- **候选指纹**：`files=1389 totalBytes=6882565 fingerprint=657189c734f0aa77850f637da9ceef7c5900ac5cb8ada36c69a2f8c18d57b836`

### 逐项复核目标
1. **F-01（835）**：`input-resolve.js:59-64,75-80,251` — `/i/<PID>` → 302 → `/en/artworks/<PID>` 经 `workLinkOf(res.finalUrl)` 转 `resolveWork` 识别作者并直接关联；独立跑 `835-short-link-work.test.mjs`。
2. **F-02（835）**：`src/server/platform/failure.js:54` — 2xx + `cf-mitigated: challenge` 统一判受限（`requires_login`），三站作品适配器零绑定；独立跑 `835-work-challenge.test.mjs` 与 `tests/unit/platform/*.test.js`。
3. **F-03（835）**：`input-resolve.js:88-94` — 终点自报头冲突在旧式 `member.php` 分支前拦截；独立跑 `835-declared-uid-conflict.test.mjs` 与 `831-*`。
4. **F-04（920）**：`src/web/waterfall/DpyAction.vue:36-38` — 依据真实 `result.results`（存在目标且无 `completed` → `dpyMarkFailed`）；独立跑 `920-operation-notice.test.mjs`、`920-dpy-failed-notice.test.js`、`tests/integration/dpy/*.test.js` 与 `npm.cmd run build`。
5. **F-05（946⑤）**：`src/server/account-health/page-identity.js:23-30` — 剔除注释、`<script>`、`<style>` 且属性名空白分隔；独立跑 `946-debt11-production-baseurl.test.mjs`。
6. **F-06（946⑤ 最高要求 4）**：`page-identity.js:48` 与 `probe-verdict.js:45-51` — 删除 `page-identity.js` 对 URL/平台/UID 的重复校验与不可达分支。
7. **账目与门禁**：核对 `artifacts/B12/fill.json`、`rule-table.md` 行号锚点同步、候选指纹一致、`CODE_COUNT=0`（`main.js=19763`）、四校验器 PASS、`export-contract.mjs --seqs 835,920,946`（`missing=0`）。

### 报告格式（强制）
- 首行：`B12_M6_SECOND_R2: PASS` 或 `B12_M6_SECOND_R2: FAIL/<n>`
- 逐项给出 `F-01`—`F-06` 闭合状态（`CLOSED` / `OPEN`）。
- 末行：`B12_M6_SECOND_R2_END: closed=<k>/6 fail=<n> warn=<m>`
