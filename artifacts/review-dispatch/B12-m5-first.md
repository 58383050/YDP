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

# 一审：B12 M5 作品级状态机与两项守卫

BATCH=B12
SEQ=946,960,857
MUTATE=artifacts/B12/review/B12-m5-first.md

允许写：`artifacts/B12/review/B12-m5-first.md`；其余目录只读；允许执行测试与校验命令取证，不提交。

## 分诊（主控填，REVIEW.md §4.5）

本单为首轮施工复核，无上轮 FAIL，分诊表不适用。

## 范围

- 施工报告 `artifacts/B12/m5-r1.md`（末行 `seq=3/3 gate=PASS`）。
- 施工派单 `artifacts/dispatch/B12-m5-state-machine.md`。
- 验收口径：`artifacts/B12/debt.md` 的 B12-DEBT-10（946 作品级）、B12-DEBT-06（960）、B12-DEBT-09（857）。
- 候选为工作区未提交状态。

## 必核

1. 946 三类站点信号：P（404＋`error:true`）、Y（`200+[]`）、D（404＋`RecordNotFound`）各自判 `source_not_found`；错路由 404、半读超时、裸 404、`errorKind` 先行、401／403／challenge 五类反例均不判缺失。
2. 946 判定顺序：先 `errorKind`，再站点信号；正文必须读完；`classifyOutcome('http_404')` 不再抛 `unknown_outcome`。
3. 946 多口一致：全口 `not_found` 才确认，任一口 `present` 即存在，任一口不可判即中止；确认后经 `availability` 唯一写入口置 `unavailable_confirmed`。
4. 946 三态：`failed_temporary` 有真实生产写入点；恢复成功回 `available`；写点位于真实下载解析面而非测试专用路径。
5. 946 共用性：作品级与画师级共用同一 `classifyOutcome`、同一 `isChallenge`、同一写入口、同一端口事实；不存在第二套故障分类。
6. 960：守卫观测真实来源清单／工厂／路由的实际出面，证明 G 无实现体；不得只看文件存在。
7. 857：暂缓写入后同一画师仍出现在真实抓取读面；不得只断言表或函数存在。
8. 结构：新增 `work-status.js` 单一职责成立（移走作品级状态判定是否全部输出一起失效）；无新增 `extends`、无未登记模块级状态、单文件 ≤20000 B。
9. 回归：定向、B12 套件、全量串行 0 fail；四校验器 PASS；`CODE_COUNT=0`；归属快照 `missing=0`。

## 命令

```text
node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/946-*.test.*" "tests/integration/b12/946-*.test.*" "tests/unit/b12/960-*.test.*" "tests/unit/b12/857-*.test.*"
node --test --test-concurrency=1
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B12
node tools/verify-readers.mjs
node tools/export-contract.mjs --seqs 946,960,857 --out D:/tmp/b12-m5-first-contract.json
```

## 报告格式

首行 `# 一审：B12 M5`；末行：

```text
B12_M5_FIRST_END: closed=<n>/9 fail=<n> warn=<n>
```
