B12_M1_GUARDS_FIX: PASS

# 判据范围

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

# 逐 seq 加固表

| seq | 用例文件:行 | 原断言问题 | 新断言 | 反证点 | 实测末行 |
|---|---|---|---|---|---|
| 839 | `tests/integration/b12/839-legacy-p-auth-entry.test.mjs:1` | weak state/array anchor | P 真登录流程 awaiting→success，账号 P/777/valid，凭据密文落库 | `assert.deepEqual accounts + credential cipher/iv` | pass 1 / fail 0 |
| 862 | `tests/integration/b12/862-no-daily-global-round.test.mjs:1` | anchor only | 真启动挂 setInterval，断言无 ≥24h 定时、仅 backup/daily.js、crawl_round 仅一条 incremental | `assert.equal(intervals.some(...DAY_MS), false) + rounds deepEqual` | pass 1 / fail 0 |
| 875 | `tests/integration/b12/875-visible-first-fill.test.mjs:1` | 只断言数组与 DB 文件存在 | 41 真卡入库；首屏 40 张含精确 ID/page/version，第二页返回剩余 1 张 | `assert.deepEqual(items.map(workId), expected)` | pass 1 / fail 0 |
| 878 | `tests/unit/b12/878-login-fault-vs-network.test.mjs:1` | anchor only | 真响应→结果映射，403/网络故障/主页 404 三路可判别 | `assert.deepEqual(outcome, expected)` | pass 2 / fail 0 |
| 881 | `tests/unit/b12/881-same-artist-similarity-clusters.test.mjs:1` | 接受相反结果并手填簇 | 真比较器必须 match；真 pair 事实→簇 [101,102] 排除 103；簇仓读回 | `assert.deepEqual(clusters[0].members, [101,102])` | pass 1 / fail 0 |
| 882 | `tests/unit/b12/882-multi-page-status-isolation.test.mjs:1` | 手填徽标状态 | 真库两页任务 p0 running→completed、p1 仍在途；p0 downloaded 有徽标，p1 无徽标 | `assert.equal(badgeOf(p1), null)` | pass 1 / fail 0 |
| 888 | `tests/integration/b12/888-preview-detail-rotates.test.mjs:1` | 只正则匹配旋转源码 | 真 Chrome 打开真预览，可见图 transform 0°→90°→180° | `assert.equal(await angleOf(), 90/180)` | pass 1 / fail 0 |
| 913 | `tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs:1` | 未返回瀑布流 | 真 Chrome 滚到 600→开预览→下一张索引变化→关闭后回瀑布流且 scrollY=600 | `assert.notEqual(after,before) + assert.equal(scrollY,600)` | pass 1 / fail 0 |
| 919 | `tests/unit/b12/919-error-keeps-current-content.test.mjs:1` | 比较空快照长度 | 3 张真卡冻结；失配 seek 失败后 items 精确保留，成功刷新 version+1 且 ID 不变 | `assert.deepEqual(items.map(workId), [1,2,3])` | pass 1 / fail 0 |

# 实测命令

```
node --test --test-concurrency=1 --test-reporter=tap <九份逐条>  → 每条 EXIT=0，末行 fail 0
GUARD_FILES=21
node --test --test-concurrency=1 --test-reporter=tap @21 B12 守卫文件  → tests 23 / pass 23 / fail 0 / skipped 0
node --test --test-concurrency=1 --test-reporter=tap（全量）        → tests 2266 / pass 2265 / fail 0 / skipped 1
CODE_COUNT=0（按 pre-commit 扩展名与 LIMIT=20000 口径）
node D:/tmp/b05-fp.cjs（开工） → FILE=1261 BYTES=90145 SHA=0a4bd4f73bfaf1f071c393ccaa94951d715fabcf4ffd182a568399393b605c94
node D:/tmp/b05-fp.cjs（收工） → FILE=1261 BYTES=90161 SHA=b63e2feeecca94a7f45eff191cef9505dc298fe2446bdbe1fd0ec358cb7189a2
```

# 本轮写入清单（守住 MUTATE 边界）

```text
tests/integration/b12/839-legacy-p-auth-entry.test.mjs
tests/integration/b12/862-no-daily-global-round.test.mjs
tests/integration/b12/875-visible-first-fill.test.mjs
tests/integration/b12/878-login-fault-vs-network.test.mjs
tests/integration/b12/881-same-artist-similarity-clusters.test.mjs
tests/integration/b12/882-multi-page-status-isolation.test.mjs
tests/integration/b12/888-preview-detail-rotates.test.mjs
tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs
tests/integration/b12/919-error-keeps-current-content.test.mjs
artifacts/B12/m1-guards-fix-r1.md
```

本轮只在上列路径写盘；未写 `src/`、`fill.json`、`rule-table.md`。工作区原有其他改动均属会话开始前既有状态，未触碰。

# 最高要求 2—5 逐条表态

- **2 模块化**：只改 `tests/**` 与本报告；九条用例按 seq 单文件独立，888/913 用 Playwright 注入真实 Chrome 与真实 HTTP，未复制生产逻辑进夹具；无新增 `extends`、无模块级可变状态、无深引用；按 pre-commit 口径 `CODE_COUNT=0`。
- **3 禁止补丁套补丁**：未改 `src/`、未加兼容层或覆写；只加固既有 seq 守卫，删除两份源码正则弱断言并以真实出面替换。
- **4 禁止给不存在的东西加判定、校验**：未新增产品公开面；断言只落在真实路由、真库、真组件/浏览器出面，不写不可达分支和为将来保留的回退。
- **5 必须留下良好的修改空间**：一条 seq 一份用例、职责单一；后续实现变化只需改对应 seq 文件；同一行为事实不在多处重复表示。

B12_M1_GUARDS_FIX: closed=9/9
