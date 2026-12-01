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

# 二审（独立全量）：B12 M5

BATCH=B12
SEQ=946,960,857
MUTATE=artifacts/B12/review/B12-m5-second.md

允许写 `artifacts/B12/review/B12-m5-second.md`；其余目录只读；按派单运行独立验证，输出落获准目录，不提交。

## 候选与任务说明
- 候选工作树指纹：`FILE=1349 BYTES=96970 SHA=947530094c3d50ec8f3b512c8b3f951854a49129518b23bd0653af9ace067ff3`
- 验收口径：`artifacts/B12/debt.md`（B12-DEBT-10 `seq 946`、B12-DEBT-06 `seq 960`、B12-DEBT-09 `seq 857`）、`artifacts/B12/rulings.md`（R-05、R-06）及 `artifacts/dispatch/B12-m5-state-machine.md`
- 施工记录：`artifacts/B12/m5-r1.md`、`artifacts/B12/m5-r2.md`（独立核验，不依赖一审结论）
- 变更文件清单：`src/server/platform/failure.js`、`src/server/platform/works/work-status.js`、`src/server/download/card-resolver.js`、`src/server/download/domain.js`、`src/server/wiring/download-domain.js`、`src/server/wiring/platform-clients.js`、`src/server/waterfall/released-facts.js`、`src/server/main.js`、`tests/unit/b12/946-work-status.test.mjs`、`tests/integration/b12/946-work-status-download.test.mjs`、`tests/unit/b12/960-g-source-absent.test.mjs`、`tests/integration/b12/857-snooze-keeps-fetch-scope.test.mjs`、`tests/unit/platform/egress-whitelist.test.js`

## 必核项（逐项独立验证）
1. **seq 946（R-05 / R-06 作品级状态机）**：
   - 三类站点缺失信号（P 404+`error:true`、Y `200+[]`、D 404+`RecordNotFound`）与反例（错路由 404、半读、先有 `errorKind`、裸 404、401/403/`cf-mitigated:challenge`）判定与顺序；`classifyOutcome('http_404')` / `'source_not_found'` 属临时故障。
   - 多口一致才确认 `absent`，任一口 `present`（含 P 真实 envelope `{error:false,body:{illustId,id}}`）保持 `available`，任一口不可判即中止。
   - 三态写入（`available` / `failed_temporary` / `unavailable_confirmed`）经真实下载解析面（`card-resolver` → `work-status` → `availability`）落真实 `work_source.id`，覆盖 P/Y/D 三站（含 D `200+[]` → `/posts/<id>.json`）。
   - 与画师级共用同一 `classifyOutcome`、`isChallenge`、`availability` 写入口与 `port-pool.existencePorts()`，无第二套故障表。
2. **seq 960（现行不以 G 作为来源）**：真实出面（三套排序、可用源、注册表、设置路由、平台客户端工厂显式白名单）零 G 实现体，P/Y/D 正常。
3. **seq 857（暂缓不影响抓取）**：真实 `source_reminder_snooze` 写入后画师仍在 `crawl_task` 抓取面，反向控制移出 `artist_fetch_scope` 后不再建任务。
4. **最高要求第 2–5 项与门禁**：模块化四子条（单一职责、依赖方向、零 `extends`、状态纪律）、`CODE_COUNT=0`、定向/B12 回归与四校验器 PASS、归属快照 `missing=0`。

## 输出格式
将完整独立二审报告写入 `artifacts/B12/review/B12-m5-second.md`，首行明确结论（`通过（PASS）` 或 `不通过（FAIL/<n>）`），末行必须为：
`B12_M5_SECOND_END: closed=<c>/9 fail=<f> warn=<w>`
