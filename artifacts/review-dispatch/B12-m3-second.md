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
# 二审：B12 M3 画师名反查 + 启动自动改名 + 画师存在性（全量终局闸）

BATCH=B12
SEQ=946,832
MUTATE=artifacts/B12/review/m3-second.md

允许写：`artifacts/B12/review/m3-second.md`；其余目录只读；允许执行测试与校验命令取证，不提交。**不要**动 `artifacts/B12/fill.json`、`rule-table.md`、`debt.md`、`rulings.md`。

本单独立判定，不引用一审结论、不以其措辞为前提。

## 候选

- 施工：`artifacts/B12/m3-artist-autorename.md`、`artifacts/B12/m3-r2.md` … `m3-r6.md`
- 裁决：`artifacts/B12/rulings.md` 的 R-06、R-07、R-08
- 实测：`artifacts/B12/artist-existence-probe-2026-11-30/report.md`
- 代码：当前工作区未提交状态

## 一、R-07 画师存在性（全量重判）

1. 网络失败/超时/半读/403/429/challenge → `uncertain`，绝不 `absent`；
2. P 只认 `/ajax/user/<uid>?full=1` 且 UID 精确相等；`absent` 只认该端点 404 + 专属正文；通用路由 404 不得作数；
3. Y/D 按名字必须精确匹配，`200 []` 才是本次查无，近似名不得取首条；
4. `uncertain` 与 `absent` 都保留原名、本轮跳过；只有 `present`（或存在性未启用）才改名；
5. 多口一致：任一口 `present` 不得判 `absent`；任一口非结论即 `uncertain`；
6. 站点降级对照：对照必须是该平台确有来源名的画师；无可靠对照时不发对照请求、落 `uncertain`；
7. 生产接线：`src/` 内真实调用链，且启动链在该时序下真能发出请求。

## 二、启动自动改名（R-08）

1. 反查只按本地文件名解析的作品号，不按旧名搜索；P `/ajax/illust`、Y `post.json?tags=id:`、D 专用端点；
2. 标准名 YWiki > Y > D > P，唯一权威实现；与目录名不同才改；
3. 三处同事务：图库画师目录、一层子目录图片名、包根同名目录与 `.mpkg`/`.bin`；失败整体回滚；
4. 逐画师隔离：目标占用/网络失败只跳过该画师；
5. 启动触发：装配不自调度，组合根在端口资格链之后触发一次（有/无登录态两分支互斥）；`run()` 抛错不阻断后续启动步骤；
6. 广播：改名成功发事件、detail 不丢；前端既有订阅能重取画师列表；不要求瀑布流重取。

## 三、结构与红线

1. 无新增 `extends`、无未登记 `@state-holder`、无无调用方公开面、无不可达分支；
2. 依赖只经导出的函数签名注入，不深引用内部路径/字段；
3. 单文件 ≤20000 B（含 `main.js`）；
4. 同一业务规则无第二实现（标准名、改名事务、端口上限）；
5. `verify-readers` 之外，自行确认没有「无生产调用方的导出」冒充能力（如存在性判定、端口查询必须各有真实调用方）。

## 四、必须自跑

```text
node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js
node --test --test-reporter=tap
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B12
node tools/verify-readers.mjs
node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-m3-second-contract.json
```

自建生产同构探针（真实 `createPortPool()` + 真实核验器或等价资格登记 + 组合根链），证明启动后确实发出存在性请求并按判决处理；不得复用被测用例内部的步骤数组作为唯一证据。

全量若出现偶发 1 fail，请定位到具体子测试并判断是否与本批 import 面有关；归属本批即 FAIL，否则记 WARNING 并说明依据。

## 五、报告

首行 `# 二审：B12 M3`；`F-xx`/`W-xx` 各附 `文件:行`、命令、实际输出；末行：

```text
M3_SECOND_END: closed=<n>/<n> fail=<n> warn=<n>
```
