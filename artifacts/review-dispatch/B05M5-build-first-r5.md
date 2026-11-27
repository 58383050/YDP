判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝一审核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（一审全量、二审全量与增量均须判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

# B05 M5 施工 · 一审增量 r5

## 审核范围与产物
- **允许写**：`artifacts/B05/review-m5/B05M5-build-first-r5.md`（唯一交付物，一次写完，勿分多次覆盖）。其余目录只读，不跑构建/提交。
- 审核对象：
  - 上一轮结论 `artifacts/B05/review-m5/B05M5-build-first-r4.md`（`FAIL 3`：R2-B03／R2-B05／R2-B06，附 N-01…N-04 四条根因）。
  - 本轮整改报告：`artifacts/B05/m5/build/report-r5d1.md`、`report-r5d1b.md`、`report-r5d2.md`、`report-r5e.md`、`report-r5c.md`。
  - 现状代码与用例（`src/`、`tests/`），以及 `artifacts/B05/m5/build/probe-r5d1.mjs`。

## 必判三件事（每条都要可运行证据，不接受「已改」声明）
1. **R2-B03**：`similarityRead` 死接线是否清除、读面是否只有 `waterfallDomain.similarity` 一条通路；`node src/server/main.js` 真实进程下 `GET /api/waterfall/similarity/round?artistId=1` 与 `/rounds` 是否 200（自己复跑探针，或自己起进程验，不要只抄报告）。
2. **R2-B05**：`createEngine` 是否有生产装配且进三条链（恢复／进页／结算）；`pairs.similarity` 的生产可达性如何（`@B06` 未就位时如实返回不可用是否成立）；`artistOf` 候选阶段是否已能从 `crawl_work` 取到未发布行的归属（`r5e` 声称已改，请打开 `src/server/waterfall/repository.js` 核实现与注释／调用方口径是否一致）。
3. **R2-B06**：`$similarity` 是否确在 `$mount` 之前成立（读 `src/web/main.js` 顺序核对，不看注释）；零订阅者是否返回 `false` 且不写游标、不提交完成事实（读 `src/web/waterfall/similarity-session.js`）；对应用例是否断言真实副作用。

## 必查四项（本轮新增风险）
- **N-01 复发**：`rg "assert\.ok\(true\)" tests/` 0 命中；是否有「grep 源码文本」型断言被当成装配证据（本轮多份报告引用了 `rg`，要区分「报告里的自查」与「用例里的断言」——后者才算复发）。
- **第二套表示**：`similarityRead` 是否真的只剩一条路；`main.js` 拆出的 `wiring/crawl-engine.js` 是否与原实现并存（应只有一份）。
- **结构约束**：新增文件无 `extends`；`wiring/crawl-engine.js` 的 `running`/`pending` 是否只作闭包状态（若有模块级可变状态未 `@state-holder` 登记即违规）；`main.js` 与 `wiring/crawl-engine.js` 是否均 ≤20000 B。
- **gate 复跑**：`node --test`（末四行）、`Get-ChildItem src,tests -Recurse -File` 超 20000 B 计数、`node tools/verify-batch-plan.mjs`／`verify-schedule.mjs`／`verify-batch-table.mjs B05`／`verify-readers.mjs` 末行。

## 输出格式（严格）
```
## §1 结论
B05M5_BUILD_REVIEW: PASS <n>  或  B05M5_BUILD_REVIEW: FAIL <n>

## §2 三条逐条关闭表
| 编号 | 判定（关闭／未关闭） | 依据（文件:行 或 命令+实际输出） |

## §3 新问题
### N-xx（阻断／非阻断）｜标题
（现象、证据、修法指向）

## §4 gate 实测
（逐条命令 + 实际末行）

## §5 观察项
（不阻断，但要留档）
```
判定口径：`PASS` 必须三条全关闭且无新增阻断；任一未关闭或新增阻断即 `FAIL`，条数只数阻断项。
