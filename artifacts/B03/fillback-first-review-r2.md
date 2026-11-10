# B03 账目回填 整改 r2 — 一审复审（同一任务，续本会话；只读）

判据 = 项目最高要求（五项原文照抄，AGENTS.md 顶部）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`，536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

---

SHA256[0:8] fill.json=5f2dcf55 | 验收矩阵.csv=a8e92b8b | SCHEDULE.md=23bfaaa6 | acceptance/README.md=863c3f87 | verify-schedule.mjs=b19d357c

五文件 SHA256 全值（审核开始/结束两次重算一致，与派单表逐字节相符）：

| 对象 | SHA256 |
|---|---|
| `artifacts/B03/fill.json` | `5f2dcf55ac44d4ab7e2392dc91dd0e4bfc95bc3ce1fce396185e7958d2046fd8` |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `a8e92b8bae9172b3a21850a882b0a52e16673f3e0c10714b2f85a51373b59023` |
| `ledger/SCHEDULE.md` | `23bfaaa643193c12255bdc21180636fba999f4444da099c3e7126be50b3fb537` |
| `artifacts/acceptance/README.md` | `863c3f877a0f04e6e732bde15fadb191bf9502e2d43378ee0630ce96035831d6` |
| `tools/verify-schedule.mjs` | `b19d357cc051ced713f91df094952f33570a93cb08541fe31e2f6d32b98d9f84` |

`node tools/verify-schedule.mjs` 实跑：`PASS S5 批次表与项数` / `PASS S6 后发需求对应 — 19 条` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出码 0。

本轮只读，未修改任何仓库文件；未运行 Playwright／构建；未读取 tag `pre-redo-2026-11-03`、旧工程、旧补丁链。整改报告 `artifacts/B03/fillback-fix-report-r2.md` 与脚本 `_fillback_fix_r2.py` 仅用于定位，其自述数字一律独立复算，不作证据。

---

## 0. 与上一轮报告的差异

| 项 | 一审 r1（`fillback-first-review-r1.md`） | 二审 r1（`fillback-second-review-r1.md`） | 本轮 r2 候选 |
|---|---|---|---|
| 对象哈希 | fill `5d95804c` / CSV `f4975563` / verify-schedule `94470330` | 同 r1 | fill `5f2dcf55` / CSV `a8e92b8b` / SCHEDULE `23bfaaa6` / README `863c3f87` / verify-schedule `b19d357c` |
| 结论 | PASS（0 阻断） | **FAIL（2 阻断：B-1、B-2）** + P-2 列名 | 本轮只核 B-1/B-2/矩阵/列名/零回退，其余沿用 r1 |
| status 分布 | 已实现 100 / 未实现 96 | 同 r1，但判 100 条中多条「局部/移交当整条」 | **已实现 79 / 未实现 117**（21 条改判） |
| 勾选表 G 行 | 勾 47 | 形式 47，实质「不应勾却勾」非 0（144/184） | **勾 43**（4 行回退） |
| plan | 100 条已实现行仍带「判未实现」（r1 判为非阻断） | **升级为阻断 B-2**（违反最高要求 5） | 79 条已实现行纯删除该句，0 残留 |
| notes | 未动（19 条） | 同 r1 | 追加 notes[19]（共 20 条），明文取代 notes[0] 计数 |
| 列名 | r1 非阻断项 4 已记「§6 散文称模块名称、S6 实读需求模块」 | P-2 裁定：三处应改「需求模块」 | 三处已改「需求模块」 |
| 后发 19 行前态 | r1 判「本任务未触碰」 | N-2：缺独立前态字节，未验证 | 以 r1 字节快照逐行比对，**19 行逐字一致** |

**基线口径**：`git show HEAD:artifacts/B03/fill.json` 是「全 196 条未实现」的更早状态（`f7ccd585`），**不是「r2 前」**；SCHEDULE（`592358cb`）、verify-schedule（`82ac3ff4`）同理，README 在 HEAD 中不存在。权威 r1 字节为 `/tmp/fill.r2before.json`（`5d95804c45e9fa354fc2a6240781213d1ab1617bb4341a856b0fb685f22a36c1`，208079 B）与 `/tmp/matrix.r2before.csv`（`f49755637d219cc207f104e8ef82caf9251d117831738ea2623cc9c721d2a238`，224639 B）；`_fillback_fix_r2.py:12` 亦引用前者。本轮「逐字一致」全部以这两份快照为基准。

---

## 1. B-1（二审阻断）：21 条「局部/移交当整条」改判 — **PASS**

### 1.1 改判范围精确、无外溢
r1→r2 `fill.json` 的 `status` 变化 **恰 21 条**，集合逐字等于派单清单：

`542 544 545 551 553 554 561 576 580 582 583 587 588 589 590 591 592 144 172 173 184`

方向集合 = `{('已实现','未实现')}`，无「未实现→已实现」、无 21 条以外任何 status 变化。改判后分布 79 / 117，与 notes[19] 自述一致。

### 1.2 二审点名的 8 条逐条复核（原件义务 → 代码事实）

| seq / 规则 | 原件义务（逐字要点） | 实际代码／测试 | 改判是否成立 |
|---|---|---|---|
| **144** / G-CAND-151 | 「按钮左键继续打开该账号真正的原平台主页 URL」（`G_CURRENT_EFFECTIVE_CLEAN.json[144]`） | `src/web/artist-panel/SourceButtons.vue:4` `<a>` 无 `href`，`:title="'主页地址待平台核实'"`；`tests/e2e/account-buttons-interaction.spec.js:72` `expect(await btn.getAttribute('href')).toBeNull()`、`:73` title 断言、`:77` `expect(page.url()).toBe(urlBefore)` | **成立，且实现与测试直接断言原文的反面**（不可跳转），非仅「缺执行」 |
| **542** / GM-009 | 「错误的人工跨平台画师绑定解除后，将该画师的身份及归属恢复正确，不破坏原始图片文件」（`GM_F01.json[6]`） | `src/server/identity/binding.js:211-225` `unbindAccount` 只 `rebalanceArtist`（账号/画师状态重算）+ `addEvent`，无作品归属重算；测试名自带「（作品归属重算移交 M4）」 | 成立 |
| **544** / GM-011 | 「新绑定的同一画师平台账号首次抓取全部历史作品」（`GM_F01.json[8]`） | `src/server/identity/repository.js:210-224` 仅 `setAccountFirstFullDone` 标记，无抓取执行 | 成立 |
| **545** / GM-027 | 「第一次获取新画师时，全量抓取该画师可访问的历史作品」（`GM_F01.json[9]`） | 同 `repository.js:210-224`，仅 `addFetchScope/getFetchScope/removeFetchScope` 作用域行；测试名「545 新画师首次收录即登记全量任务」自认只登记 | 成立 |
| **576** / G-CAND-… | 移除画师时清理封面缓存等执行面 | `src/server/library/removal.js:4-20` 文件头注：「封面缓存、下载记录、相似关系、任务终止的执行证据分别在 B06/B05/B04，本批只裁『范围限于该画师』与『可重入』」 | 成立 |
| **580** / GM-173 | 「切换图库目录暂停受影响下载，安全切换后自动恢复」 | `src/server/library/path-config.js:28-38` `gate` 为纯 reason 字符串 `Set` + history，无下载/保存执行面；同文件注释自认「M2 只维护状态与自动恢复；受影响的正式图片下载执行面在 B06」 | 成立 |
| **588** / GM-288 | 「再次主动点下载直接重下、无二次确认」 | `src/server/library/routes.js:54-62` `/api/library/redownload` 仅返回 `{ triggered: true, pending: true, noConfirmation: true, relPath }`，无执行 | 成立 |
| **184** / G-CAND-192 | 详细记录入口进入 F13 处理界面 | `src/web/artist-panel/SourceButtons.vue:57` 仅渲染 `<div data-testid="account-menu-entry-note">处理入口随审核工作台（M4）提供</div>`；`tests/e2e/account-buttons-interaction.spec.js:211` 断言该文案 | 成立 |

其余 13 条同口径复核：`551/553/554/561` 指向 `repository.js:210-224` 的作用域/`first_full_done` 标记；`582/587` 指向 `removal.js:4-20` 与 `presence.js` 的「只标状态、不自动重下」；`583/592` 指向 `src/web/App.vue:5`「内容槽：B05 接入瀑布流」、`:10`「面板宿主：M5 建 ArtistPanel 覆盖层挂在这里」（界面未建）；`589/590/591` 由 `tests/integration/library/renamer-core.test.js:110-173` 只断 `rel_path`/`gate.history()`/`sched.size`/哈希保留，无下载或文件保存执行；`172/173` 对应 G-CAND-180/181，只有同一故障 ID 指同一对象、两侧同读一份状态、暂态异常不进 F13 等局部断言，F13/F14 入口面未建。**21/21 原件义务均确有未满足部分，无一条可凭现有证据判整条实现。**

### 1.3 是否过度降级（把已全实现的行误降）
对保留的 **79 条已实现行**做放宽词扫描（`移交|随B0x|归B0x|证据在|执行面|未建|不在本批|待决|PENDING|界面未建|随M[456]`），命中 9 条：`58/543/559/579`（跨批引用登记）与 `154/158/174/179/180`。逐条回原件：`158`「每个平台允许何种具体稳定ID/网址和无账号页面的判定细则尚PENDING」、`180`「深色主题的具体背景色…仍为后续待决」等均为**原件明文把该部分留作待决/PENDING**；`543/568` 为二审 §2 表中明确判「吻合」的关系型规则（绑定入抓取集合与选择分离、勾选不决定后台抓取），其本批判据本就是关系不变量而非下游执行面。`58` 的 B08 登记、others 的作用域登记在 r1 A.1/B.6 已逐条核过有本批内 `文件:行` 落点与 PASS 用例。**未发现应保留却误降的行，也未发现应降而漏降的残留。**

**B-1：PASS。**

---

## 2. B-2（二审阻断）：完成判定只由 status 一处承载 — **PASS**

- `plan` 变化 **恰 79 行**，全部 `status=已实现`；`difflib.SequenceMatcher(autojunk=False)` 逐行核对，79/79 的操作码集合只含 `equal` 与 `delete`，**无任何 `insert`/`replace`**，即纯删除、零新增字符。删除文本去重恰为 `{'判未实现', '判未实现。', '。判未实现'}` 三种标点变体——就是二审 P-1 所指的那一句完成判定。
- 已实现行仍含「判未实现」= **0**；含「未实现」字样亦 = **0**。未实现行含「判未实现」= **117/117**。r1 的 96 条未实现行 `plan` **逐字未动**。
- `ev` 变化 **恰 21 行**，全部落在 DOWN 集合，全部为**原值前缀追加**（`br.ev in ar.ev`），追加文本为「；回填整改 r2(2026-11-08)改判未实现，局部：<局部证据>」；79 条保留行 `ev` 逐字一致。
- `notes[0..18]` 逐字一致；新增 `notes[19]` 一条，正文「权威现状，取代本表建立时 notes[0] 的『全部判未实现』计数」并给出 79/117，与独立复算完全相符。

完成判定现仅由 `status` 一处承载，`plan` 回归纯验收断言；未实现行的未完成判定保留。**B-2：PASS。**

---

## 3. 矩阵同步 — **PASS**

- r1→r2 CSV 逐行字节差异 **恰 4 行**：`L145 / L173 / L174 / L185` = `G-CAND-151 / 180 / 181 / 192`，与派单的 4 个回退 G 行逐字相符。每行变化列仅 `{6, 8, 9}`（新工程实现位置／实际证据／状态）：状态 `已实现/已验收 → 未设计/未实现/未验收`；`c[6]` 四行全部追加「（局部）」；`c[8]` 改写为「回填整改 r2 回退：seq N r2 改判未实现：局部已完成…；fill.json 对应 seq status=未实现」。
- **独立重算勾选**（`BATCH_PLAN.csv batch=B03` 的 G-CAND 分组 → 其全部 seq 的 `status` 全为已实现者）：应勾 **43**，实勾 **43**；**应勾未勾 = ∅，不应勾却勾 = ∅**。后发 19 行中 `REQ-D019-2` / `REQ-D019-3` 保持 `已实现/已验收`（r1 既有状态，逐字未动），其余 17 行默认；CSV `状态` 分布 `未设计/未实现/未验收 510`、`已实现/已验收 45`（43 G + 2 后发）。
- 格式：**556 行**（1 表头 + 536 G + 19 后发）、每行恒 **10 列**、BOM 存在、**556 CRLF / 0 裸 LF**、ASCII 双引号 0 处；与 r1 字节一致，无格式回退。第 2—537 行 `c[0..5]` 与 `c[7]` 逐字一致；`l1[537:556] == l2[537:556]` → **19 行后发裁决逐字一致**。

---

## 4. 列名口径（P-2） — **PASS**

| 位置 | 本轮文字 |
|---|---|
| `ledger/SCHEDULE.md:246` | 「需求模块」 |
| `artifacts/acceptance/README.md:17` | 「需求模块」 |
| `tools/verify-schedule.mjs:97` | `// S6 后发需求：§6 的条目与勾选表工作副本的非 G 行一一对应，@批次与「需求模块」列一致。` |

三处各出现「需求模块」1 次、「模块名称」作列名引用 0 次，与 S6 实读 `c[1]` 一致。S6 比较体（`tools/verify-schedule.mjs:99-121`，`c[1]` 读取与漂移断言）与 r1 审核时**逐字一致**，本轮只改注释文字，未动逻辑。实跑 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、退出码 0。二审 P-2 已闭合。

---

## 5. 零回退 — **PASS**

- 21 条以外 `status` 变化 **0**；196 行 `id`/`loc` 变化 **0**；19 行后发裁决 **逐字一致**（见 §3）。
- `notes[0..18]` 逐字一致，`plan` 仅 79 行纯删除、`ev` 仅 21 行前缀追加、`status` 仅 21 行单向改判——所有变化均落在 B-1/B-2 授权范围内，无第三类改动。
- 以 §0 的 r1 字节快照为基准，未发现 r1 既有结论被回退或改写。

---

## 6. 并发 M4 引入的 3 个测试失败 — 独立复核（不计为阻断）

执行席报告 `node --test` 276 / 273 pass / **3 fail**，并自我豁免为「M4 并发施工引入」。按派单要求不轻信，独立复核如下：

**结构性排除**：本轮 5 个被审对象（`fill.json`、CSV、`SCHEDULE.md`、`acceptance/README.md`、`verify-schedule.mjs`）全是数据/账目/文档/校验脚文件，无产品代码；对 `tests/` 做大小写敏感检索 `fill\.json|验收矩阵|SCHEDULE\.md|acceptance/README|verify-schedule`，**无任何用例读取这 5 个文件**（仅 `tests/unit/account-health/probe-plan.test.js:94` 一条注释提及 `fill.json`）。B03 回填在结构上不可能产生 `node --test` 的 500 或断言失败。

**失败原因逐条归因**（`artifacts/B03/fillback-fix-r2-test.log:290-383`）：

| 失败用例 | 报错 | 根因 |
|---|---|---|
| `m0-db-migrate-applies-all-and-sets-user_version`（`tests/integration/server/db.test.js:76`） | `deepEqual` 多出 `society_account` | `src/server/db/migrations/007_society_columns.sql:21 CREATE TABLE society_account`（`??` 未跟踪，mtime **15:31**） |
| `repair 执行器…（seq 497 逐条验收归 M4）`（`routes.test.js:129`） | `500 !== 200` | `/api/library/repair/:id/apply`（`src/server/library/routes.js:71-84`，mtime **15:40**）；`src/server/library/repair.js:3-4` 头注「seq 497 的人工逐项批准工作流…逐条验收属 M4」 |
| `repair 模块与端点…（seq 497 验收归 M4）`（`routes.test.js:166`） | `500 !== 200` | 同上；两个用例名自带「seq 497 …归 M4」，不属 B03 的 196 seq |

**mtime 时间线**（`stat` 实测）：r1 日志 **14:13** → 二审 **15:06** → `007/008` 迁移 **15:31** → `repair.js`/`routes.js` **15:40** → **r2 日志 15:41** → `tests/integration/server/db.test.js` **15:43**、`tests/integration/library/routes.test.js` **15:44**（均晚于日志）。当前 `tests/integration/library/_fixture.js` 已接入 `createReviewServices` 与 `repairApproval: review.repairApproval`（`:43-60`），当前 `routes.test.js:108` 用例名也已由日志中的「seq 497 逐条验收归 M4」改为「497 批准/执行闭合：按批准 decision id 执行，请求体不作依据」——即 **15:41 测试运行时处于 M4 半迁移态：新产品代码已落地、测试文件尚未同步**。

**独立复跑（不采信自我豁免）**：`node --test tests/integration/library/routes.test.js tests/integration/server/db.test.js` → `ℹ tests 9 / pass 9 / fail 0`，含两个 `repair` 用例与 `m0-db-migrate-applies-all-and-sets-user_version` 全部通过。3 个失败随 M4 完成而消失，与 B03 回填无因果关系。

**结论**：执行席豁免成立，且本轮给出了比其自述更强的证据（独立复跑 + mtime + 零读者检索）。3 个失败**不计为本轮阻断**。

---

## 7. 本轮新发现的非阻断项

1. **r2 整改报告所附测试日志不是干净绿跑**：`fillback-fix-r2-test.log` 为 276/273/3。虽 3 失败已独立证伪与 B03 有关，作为收口证据附件仍建议以 M4 稳定后的干净日志替换或附注重跑结果。属记录层证据卫生，非候选缺陷。
2. **r1 报告 C.11 的行尾措辞不精确**：r1 写「LF 行尾一致」，实测为 **556 CRLF / 0 裸 LF**（BOM 存在）；本轮派单已正确写「BOM/CRLF 不变」，候选与 r1 字节一致、无格式回退。属上一轮报告文字，非本轮候选缺陷。
3. **4 个回退 G 行的局部留痕**：`c[6]` 追加「（局部）」、`c[8]` 改写为「回填整改 r2 回退…局部已完成…」，与 `fill.json` 21 行 `ev` 前缀追加同口径，属改判的局部证据留痕，非缺陷。

**已核清、明确不列为缺陷的两项**：
- `notes[0]` 仍保留「196 条全部判未实现」历史计数：`notes[19]` 明文「权威现状，取代本表建立时 notes[0] 的『全部判未实现』计数」并指向之；两者是「建表初始态」与「当前现状」两个不同事实，且符合 AGENTS.md §4.6「证据只增不改」，不构成最高要求 5 的「同一事实多处重复表示」。
- 二审 N-2「19 后发行缺独立前态字节、未验证」：本轮以 `/tmp/matrix.r2before.csv`（r1 字节）逐行比对，`l1[537:556]==l2[537:556]` 为 True，该限制在本轮范围内已补齐。

---

## 8. 末尾：对最高要求第 2—5 项逐条表态

（第 1 项「功能完整」由 §1 的 21 条改判逐条对原件、§3 的 43 应勾/43 实勾双向为 0、§4 的 S6 实跑 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` 给出；勾选表本批 G 行 0 空缺、三条填写项齐全且可回查。）

2. **模块化** — 不违反。本轮零产品代码改动；`fill.json`/CSV 为账目层，`verify-schedule.mjs` 的 S6 仍是既有校验器内的单一守卫；失败复跑显示领域测试（`tests/integration`）可脱离 UI 独立运行。未发现本轮引入的逆向依赖或跨层耦合。
3. **禁止补丁套补丁** — 不违反。整改全部落回既有职责面：21 条 `status` 单向改判、79 条 `plan` 纯删除、4 行 CSV 回退、1 条 notes 追加；未新建装修补丁文件，未增覆写链、旁路、兼容层或后置迁移。21 条改判正是把「局部锚点冒充整条实现」这一处权威判定收归 `status` 单一表示。
4. **禁止给不存在的东西加判定、校验** — 不违反。改判方向是**撤回**对未建执行面（作品归属重算、全量抓取、下载/保存执行、F13/F14 入口、UI 槽）的「已实现」判定，而非新增判定；未对上层已保证不变量重复校验，未写不可达分支或「以后可能」回退；S6 逻辑逐字未动，无零读者导出。
5. **必须留下良好的修改空间** — 不违反，且较 r1 有实质改善。完成判定由 `plan`+`status` 两处矛盾收敛为 `status` 一处（B-2 闭合）；`notes[19]` 以显式指针取代 `notes[0]` 而非改写历史；4 行 CSV 与 21 行 `fill.json ev` 同源同口径；`id`/`loc`/后发 19 行零回退。后续 M4/M5/M6 完工按同一口径续填即可，小改动不牵涉多处。

---

**结论：PASS（0 项阻断）。**
