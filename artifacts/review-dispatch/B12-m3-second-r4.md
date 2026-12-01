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
# 二审（第四轮）：B12 M3 全量终局闸

BATCH=B12
SEQ=946,832
MUTATE=artifacts/B12/review/m3-second-r4.md

允许写：`artifacts/B12/review/m3-second-r4.md`；其余目录只读；允许执行测试与校验命令取证，不提交。**不要**动 `artifacts/B12/fill.json`、`rule-table.md`、`debt.md`、`rulings.md`。

本单独立判定，不引用任何一审结论、不以其措辞为前提。

## 候选

- 施工与整改：`artifacts/B12/m3-artist-autorename.md`、`m3-r2.md` … `m3-r14.md`
- 裁决：`artifacts/B12/rulings.md` R-06／R-07／R-08
- 代码：当前工作区未提交状态（HEAD `797ed3b`）

## 一、R-07 画师存在性

1. 传输失败／超时／半读／403／429／challenge → `uncertain`；站点专属信号才判缺失；
2. P：`present` = `200 + error:false + userId` 精确（名取同一响应）；`absent` = 该端点 `404` + 解析后专属正文；通用 404／裸 404／challenge 不作数；
3. Y/D：`200` + 解析后空数组才是本次查无；近似名不取首条；Y 分类查询失败整画师跳过；
4. **按来源判定**：同站多 UID／多名 → `uncertain`；跨来源分别过闸，不得整批拒绝；
5. **闸先于选名**：任何来源 `absent`／`uncertain` → 保留原名跳过；至少一个来源 `present` 才进入选名；YWiki 胜出也必须过闸；无闸（`exists` 未注入）一律 `uncertain('no_gate')`；
6. **对照**：同平台、另一个画师（按 `artistId` 排除）、P 需对照画师自身 UID（不得等于目标 UID）；无可靠对照零请求 + `uncertain`；
7. **多口**：原口 1 + 备用 ≤4 = ≤5；先原口后备用；任一口 `present` 即 `present` 并携带该响应名；任一口非结论 → `uncertain`；取槽失败（无可授予／被取消）落 `uncertain` 不抛错；
8. 生产接线：启动链在资格后真实发请求；同一 `(来源,uid/名字,口)` 只请求一次。

## 二、R-08 启动自动改名

1. 反查只按本地文件名解析的作品号；P `fetchIllust`→`fetchUser`；Y `id:` + `api_version=2&include_tags=1`；D 专用端点；
2. 标准名快照含 YWiki／Y／D／P 已记录名，唯一权威；比较磁盘目录名；
3. 三处同事务（目录、一层图片名、包根 `.mpkg/.bin`），身份写入同一失败边界；同一日志只回放一次，失败原因是真实原因；
4. 深层内容整体搬入新根且内部名不变，旧根消失、扫描不再收旧名；旧根移除失败整次回滚；
5. 单画师失败只跳过该画师，跳过原因组合根可观测；
6. 装配不自调度；组合根资格链后触发一次；`run()` 抛错不阻断后续启动；
7. 广播带 detail，前端既有订阅能重取列表。

## 三、结构与红线

1. 无新增 `extends`、无未登记 `@state-holder`、无不可达分支、无死字段、无无调用方公开面；
2. 依赖单向；同一事实一处表示（P 判定、改名事务、端口上限、站点缺失信号、名称优先级、对照独立性）；
3. 单文件 ≤20000 B；
4. 适配器请求携带获授出口。

## 四、必须自跑

```text
node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js
node --test --test-concurrency=1
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B12
node tools/verify-readers.mjs
node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-m3-second-r4-contract.json
```

自建生产同构探针独立取证（真实池、真实适配器或等价回放、组合根链、真实 SQLite），不得只引用被测用例内部断言。覆盖：混合来源改名、同站多 UID、YWiki 无 P 样本、备用口带名、原口在池外、六口、对照同 UID、无闸、取槽被取消。

## 五、报告

首行 `# 二审（第四轮）：B12 M3`；每条 `F-xx`/`W-xx` 附 `文件:行`、命令、实际输出；末行：

```text
M3_SECOND_R4_END: closed=<n>/<n> fail=<n> warn=<n>
```
