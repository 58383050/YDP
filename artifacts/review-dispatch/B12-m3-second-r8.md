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

# 二审（增量）：B12 M3 r8

BATCH=B12
SEQ=946,832
MUTATE=artifacts/B12/review/m3-second-r8.md

允许写：`artifacts/B12/review/m3-second-r8.md`；其余目录只读；允许执行测试与校验命令取证，不提交。历史报告 `artifacts/B12/review/m3-*.md` 一律只读，不得覆盖。

## 分诊（主控填，REVIEW.md §4.5）

| FAIL | 判定 | 依据条款 | 进整改 |
| --- | --- | --- | --- |
| F-01 端点身份丢查询参数 | 成立 | §1.1 行为与裁定相反 | 是（r19 覆盖） |
| F-02 对照不遍历候选与账号 | 成立 | §1.1 R-07 对照义务 | 是（r19 覆盖） |
| F-03 前一来源不确定即中断 | 成立 | §1.1 R-07 逐来源过闸 | 是（r19 覆盖） |
| F-04 Y 独立归属漏写缺失 | 成立 | §1.1 R-07 第 9 条 | 是（r19 覆盖） |
| F-05 登录受限被 404 正文盖过 | 成立 | §1.1 R-05／R-06 | 是（r19 覆盖） |
| F-06a 重复名与空 accountUid | 观察 | §2 不拦清单，r18 W-01/W-03 已放行 | 否 |
| F-06b 死字段 source／workId、sourcePid 死读点 | 成立 | §1.4 无主公开面 | 是（r19 覆盖） |

## 范围

按 REVIEW.md §4.2，本轮为增量：只判 r19 一审 `artifacts/B12/review/m3-r19-first.md` 的六条 PASS 是否成立，以及 r19 改动文件的直接消费方是否有联动回归。不重做 r1 全量，不回翻 r1 已放行的无关旧代码。

若认为某条 PASS 不成立，必须给出 `文件:行` 与可复现命令/输出；缺证据或属 §2 清单的，写 WARNING。

r19 一审自报的观察项 W-01（`artist-existence.js:17` 与 `pixiv-user-verdict.js:20` 各写一次 requiresLogin 守卫）按 §2 归为观察，不在本轮阻断范围；可复述，不改判。

## 必核

1. F-01：`http-get.js` 的 `sameEndpoint` 覆盖查询参数；D2／D3／K 不置位、不改名；P／Y／D／Y 分类四条正例正常。
2. F-02：对照候选数组逐个查询；B2（88/99）、B3（跳过同名用 ControlY）成立；全不可用为 `control_unavailable` 且零对照请求。
3. F-03：I（P 403、Y 可判）完成 Y 判定并置位，不改名；整体收口条件只在逐来源判定后生效。
4. F-04：E2（`yid=201` 在册、无 P 行）置 `unavailable_confirmed`；其他画师行与本地字节不动。
5. F-05：J 带 `X-Requires-Login` 的 404 加缺失正文为 `uncertain`，不置位。
6. F-06b：`work-artist` 不返回请求的 `source`／`workId`；D／Y 无空 `accountUid`；`work.sourcePid` 无读点；`accountUid` 仅在 `artist-rename-service.js:20` 一处活读。
7. 回归：r19 改动文件的直接消费方（`artist-rename.js`、`startup-artist-rename.js`、`artist-unavailable.js`、`pixiv.js`、`danbooru.js`）无联动回归。

## 命令

```text
node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js
node --test --test-concurrency=1
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B12
node tools/verify-readers.mjs
```

独立回放探针沿用 `D:/tmp/b12-r7-independent.mjs`；禁止只引用一审输出，须自行重跑并摘录实际输出。

## 报告格式

首行 `# 二审（增量）：B12 M3 r8`；末行：

```text
M3_SECOND_R8_END: closed=<n>/6 fail=<n> warn=<n>
```
