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

# B05 M5 施工 · 二审全量 r3

## 审核范围与产物
- **允许写**：`artifacts/B05/review-m5/B05M5-build-second-r3.md`（唯一交付物）。产品仓只读、不提交；变异实验与测试一律在仓外副本做。
- **本轮是全量，不是增量**：上一轮 `artifacts/B05/review-m5/B05M5-build-second-r2.md` 已判 `FAIL 3`，其中第 3 条认定增量资格失效（新增文件与导出），故本轮按 `ledger/README.md:130` 全量重判，覆盖 M5 全部 30 seq 与 M5 期间全部生产改动面，不以「r2 之后只改了两处」为范围理由。
- **本轮整改输入**：`artifacts/B05/m5/build/report-r9a.md`（普通刷新跨页锚点）、`report-r9b.md`（视图回调去参数）。两份报告只是申报，不作证据。
- **历史链**：一审 `B05M5-build-first-r1…r8`（末轮 `PASS 7`）；二审 `-second-r1`（全量 `FAIL 11`：R2-B01…R2-B11）、`-second-r2`（增量 `FAIL 3`）。R2-B01、B02、B04、B07—B11 的关闭证据分别在一审 r4、r5 报告，本轮全量须自行复判，不得沿用旧结论。

## 30 seq 覆盖（功能完整判据）
M5 交付 30 seq：`124`、`125`（机检 `notApplicable`，需对原件说明为何不涉及）、`675`—`689`、`751`—`761`、`1041`、`1068`。
- 逐 seq 给终态：**已交付**（有可复跑证据）／**待依赖**（注明 `@B06`／`@B08` 与依赖点，且本批确已交付接缝）／**不涉及**。
- 施工报告的 seq→用例映射（`artifacts/B05/m5/build/report.md:46-81`）**已过期**：1041、1068、689 的用例文件在 r7—r9 期间改过名或新增，映射表不得作判据，以仓内实际文件与用例名为准，`tests/` 下 `<seq>-*.test.js`／`.spec.js` 为索引。
- seq 归属：683—687 判执行段 `@B06`、689／1041／1068 判渲染段 `@B08`、752／753／761 的逐账号真实成功事实另行归属——请逐条核这三类归属是否成立、接缝是否真能跑（不是只有常量或替身）。

## 五项逐条（每项独立给成立／不成立与依据）
1. **功能完整**：见上。另须核对 688／1068／1041 三条「完成即回顶／普通刷新保位／会话装配」是否各有真实入口的端到端证据，而非只有纯函数断言。
2. **模块化四子条 + 20 KB**：
   - 依赖接口：核 `src/web/main.js`、`src/web/shell/stream-wiring.js`、`src/server/wiring/crawl-engine.js`、`src/server/main.js`、`src/server/waterfall/domain.js` 的 import 面与调用面，是否只认导出签名、有无深引用内部路径或读写对方内部字段。
   - 单一职责：逐个回答「移走这个问题，哪些输出一起失效」——至少覆盖 `stream-wiring.js`、`similarity-session.js`、`crawl-engine.js`、`WaterfallPage.vue` 的 script 面。不作为的判据：导出个数、句中有无「还」、动词个数。
   - 组合优先：新增文件 `extends` 零命中（自己跑，不引用他人结果）。
   - 状态纪律：对照 `tools/export-contract.mjs` 快照的状态持有者清单（豁免 `store.js`、`panel-stream.js`），核全部读写方；代码内 `@state-holder` 登记与快照不一致即违规。
   - 20 KB：`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 逐文件 `>20000` 必须 `count=0`；`pinyin-table.json`／`tag-cn.json` 是登记数据文件，不在扩展名清单内，不计入但须说明。
3. **禁止补丁套补丁**：同一业务规则是否存在第二个权威实现。重点查「完成即回顶」与「保位」两条决策各只有一处：`rg -n "scrollTo|anchorWorkId|reordered|refreshPositionOf" src/` 逐条解释；`refreshPositionOf` 已删除的残留引用必须为零。
4. **禁止给不存在的东西加判定**：`node tools/verify-readers.mjs` 零读者；新增导出（含 `visibleAnchorWorkId`、`createStreamHandlers`）是否有真实生产调用方；有无对上层已保证不变量的重复校验、不可达分支、为「以后可能」留的回退。
5. **必须留下良好的修改空间**：同一事实是否多处表示。重点：视口锚点的求取是否只有一处、完成事实与重排旗标是否各只有一处来源、范围判定是否多处复制。

## 原件核对（逐条给原文与实现对照，给 `文件:行`）
- `02_现行规则原件_已修正/DOMAIN_LOCKED.json` · **RUN-02**
- `02_现行规则原件_已修正/GM_F06.json` · **GM-319**、**GM-320**
- `02_现行规则原件_已修正/GM_F05.json` · **GM-051**
上述四条是 r2 判过的核心口径，本轮逐条重核，尤其：
- RUN-02／GM-319 的「整轮真正结束后统一重排且**不保护**观看／滚动位置」是否只在整轮完成路径生效，普通后台更新仍保位（GM-051）；
- GM-320 的「完成与重排合并为唯一通知、`reordered` 只决定文案」是否成立，`reordered` 是否**只在**通知载荷；
- 注释与实现是否一致（r2 已判 `WaterfallPage.vue:292-293` 的保位注释与实测相反，本轮核该处现状）。

## gate 实测（不接受转抄，逐项给命令与末行）
- `node --test` 末四行；
- 钩子扩展名逐文件 `>20000 B` 计数；
- `node tools/verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B05`、`verify-readers.mjs` 末行；
- `node tools/export-contract.mjs --out <仓外路径>` 的 `SNAPSHOT` 行与 `missing seq` 行；
- `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1` → 必须 `ok=2 not ok=0`，脚本退出 0。

## 变异红态（仓外副本，各给实际输出）
1. 删 `src/web/waterfall/WaterfallPage.vue` 刷新 body 里的 `anchorWorkId` 字段 → `1068-keep-position.spec.js` 必须红；
2. 把 `src/web/waterfall/similarity-session.js` 的 `cb()` 改回 `cb(detail)` → `tests/unit/waterfall/689-reorder-fact.test.js` 必须红；
3. 删 `WaterfallPage.vue:289` 的 `window.scrollTo(0, 0)` → `688-completion-rescroll.spec.js` 必须红；
4. 把 `src/web/shell/stream-wiring.js` 的 `waterfall-changed` 处理器置空 → `tests/unit/web/1041-stream-wiring.test.js` 必须红。

## 端到端复现（自己造，不许只信 spec）
r2 第 1 条阻断的实测条件是「滚到 600、当前作品 8、发布 40 个时间更早的同画师作品、经真实名单保存回执触发普通刷新」。本轮请自己重做一次同类场景，并给：
- 请求体是否真带 `anchorWorkId`（值等于当前视口顶部作品）；
- 响应 `page`、`anchor`、是否含原作品；
- 对照：同一请求去掉 `anchorWorkId` 后是否退回第 1 页并丢失该作品。
若 `tests/e2e/waterfall/1068-keep-position.spec.js` 仍是「内容不变、像素不动」场景，判证据不足并给阻断。

## 输出格式（严格）
```
## §1 结论
B05M5_BUILD_REVIEW_SECOND: PASS <n>  或  B05M5_BUILD_REVIEW_SECOND: FAIL <n>

## §2 30 seq 终态
| seq | 终态 | 证据（文件:行／用例名／命令输出） |

## §3 五项判定
### 3.1 功能完整
### 3.2 模块化（四子条 + 20 KB）
### 3.3 禁止补丁套补丁
### 3.4 禁止给不存在的东西加判定
### 3.5 修改空间

## §4 原件核对
| 原件 | 原文 | 实现核对 |

## §5 阻断（若有）

## §6 gate 实测
| 命令或检查 | 本席实际输出 |

## §7 变异与端到端复现

## §8 观察项
```
`PASS` 必须：五项全部成立、30 seq 逐条有终态、无阻断、§7 四项变异全部变红且端到端复现成立。条数只数阻断项。候选字节清单须给 `路径<TAB>SHA-256` 全量清单哈希，不得只给归属快照哈希（r1 因此被扣分）。
