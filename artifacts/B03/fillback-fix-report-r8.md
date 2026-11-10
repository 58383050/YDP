# B03 账目 r8 整改报告（一审 r7 FAIL / 6 阻断 B1—B6）

## 0. 开工核验

| 对象 | 送审哈希 | 实测 | 结论 |
|---|---|---|---|
| `artifacts/B03/fill.json` | `d7dd5467…1e` | SHA256 一致 | 匹配 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `e8b4ab3a…f` | SHA256 一致 | 匹配 |
| `artifacts/B03/rule-table.md` | —（未送审，B6 对象） | mtime 2026-11-04（旧派生） | 待重生成 |

无并行写，按单开工。本轮**只改** fill.json、CSV、rule-table.md、本报告；未触碰 `src/`、`tests/`、`ledger/`、`AGENTS.md`、`tools/`。

## 1. B1—B6 逐条整改

### B1 seq 557（GM-236）：未实现 → 已实现
- **改法**：撤销 r7 降级。r7 的「`requestArchive`/`archiveAccount` 生产调用方 0（全 src/ 无调用）」是词频扫描漏掉 `ACCOUNT_CHANGES` Map 分派形态（`Map.get(key)(...)` 经箭头函数间接调用）所致的事实错误。
- **实现位置（改后）**：`src/server/main.js:61 createIdentityRoutes` → `src/server/identity/routes.js:56` PATCH `/api/accounts/:id` → `src/server/identity/binding.js:271 applyAccountChange` → `binding.js:264-269 ACCOUNT_CHANGES` Map 分派（`:265 requestArchive` 置 `pending_archive`；`:267 archiveAccount` 未确认抛 `archive_requires_confirmation`；`:268 restoreAccount`）。
- **证据（改后）**：`tests/integration/identity/repository.test.js:138`「557 永久注销只产生待确认提示，归档需用户确认且未确认期间保留绑定」。原文「提示用户由其决定是否将账户归档；不能直接自动归档」由 `pending_archive` + `archive_requires_confirmation` 端到端满足。
- **改前**：status `未实现`；**改后**：status `已实现`。

### B2 seq 146（G-CAND-153）：待依赖 → 已实现，删 depends
- **改法**：原文末句「本轮仅更新Grill需求文件，不修改或启动任何原始源码」显式排除调度器——@B04 调度执行不是本条要求的完整行为，一审 (c) 不成立。间隔序列已由生产链端到端交付，按原文不做调度器即满足。
- **实现位置（改后）**：`stageIntervalMs src/server/account-health/probe-plan.js:18 ← initialPlan:40 ← decideAction human-actions.js:16 ← commitAction:39 ← routes.js:39`。
- **证据（改后）**：`tests/unit/account-health/probe-plan.test.js:29`「146 相邻探活间隔 1→2→4→4→4…」等 3 例。
- **改前**：status `待依赖` depends `["B04"]`；**改后**：status `已实现`，depends 已删。

### B3 seq 147（G-CAND-154）：待依赖 → 已实现，删 depends
- **改法**：同 B2。原文末句「只记录需求，不实施调度器」显式排除调度器。
- **实现位置（改后）**：`stageIntervalMs probe-plan.js:18`（DAY_MS 30/60/120 换算）同链。
- **证据（改后）**：`tests/unit/account-health/probe-plan.test.js:46`「147 一个月固定 30 天、段长 30/60/120；跨 2 月与闰年边界不按日历月」等 2 例。
- **改前**：status `待依赖` depends `["B04"]`；**改后**：status `已实现`，depends 已删。

### B4 seq 573（GM-064）：待依赖 → 已实现，删 depends
- **改法**：原文「不乱移动、不猜测归属，也不直接塞进瀑布流」三项全为否定型义务，B03 域层已端到端证明缺席：`scanner.js:33-36`「不记录、不移动、不改名、不入瀑布流，只进人工核对清单」，`parsed===null → continue` 不 `upsertFile`。不需要 @B05 瀑布流来证明一个缺席（第 2 项领域可脱离 UI；给不存在的正向功能加依赖违反第 4 项）。人工核对清单展示落点 B08 属独立行职责，不构成本条依赖。
- **证据（改后）**：`tests/integration/library/scanner.test.js:51`「573 归属不确定的本地图片不移动/不改名、不入瀑布流、可在人工核对清单被查看」。
- **改前**：status `待依赖` depends `["B05"]`；**改后**：status `已实现`，depends 已删。

### B5 CSV 与 fill 冲突（G-CAND-153/154）
- **改法**：B2/B3 落地后两行恢复勾选「已实现/已验收」，实现位置（c[6]）与实际证据（c[8]）按 fill.json 同一事实重写：c[6] 写生产链 + 「调度器为原文显式排除」；c[8] 写用例名 + 「r8 按一审 B2/B3 更正（撤销 r7 待依赖误判）」。不再出现「一边 @B04 一边未实现」的三处矛盾。
- **改前**：c[6]「待依赖 @B04：探活调度执行」+ c[8]「覆盖 seq 146/147 改判未实现（生产调用方 0）」+ fill `待依赖`——三处三个说法；**改后**：CSV 两列与 fill `已实现` 一致。
- **勾选数**：23 → 26（恢复 153/154 两行 + 新勾 G-CAND-69，见 §2）。

### B6 派生表未重生成
- **改法**：`node tools/export-batch-table.mjs B03` 重跑，`artifacts/B03/rule-table.md` 由改后导出器重新生成（表头状态取值行已含「待依赖（须在 fill.json 写 depends 数组）」）。
- **结果**：`node tools/verify-batch-table.mjs B03` 末行 `PASS BATCH-TABLE B03`，统计行 `统计：待依赖 20 / 未实现 135 / 已实现 41` 与 fill.json 实际分布逐项一致（改前为「统计：未实现 196」的陈旧派生）。T5 新增的「待依赖但实现位置无定位」校验在真数据上通过：20 条待依赖的实现位置全部含 `文件:行` 或 `sql:行` 定位（含 §3 的 8 条 loc 修复）。

## 2. 同类穷尽筛查（显式排除 / 否定型义务）

**方法**：对 196 行原文（`ledger/rules.jsonl` 逐字）全量关键词扫描，两轮共 16 个关键词：「不实施/不改任何/不修改/不做/不直接/不允许/不新增/仅记录/只记录/不得/不启动/GRILL ONLY/纯Grill/未实现」+「禁止/不可/无需/不必/不做任何/不实现/未交付/不开发/不擅自」，命中 170 行次；逐行读原文判定，区分三类：

1. **纯否定型/显式排除型主体义务**（整条要求 = 不做某事，或显式排除句覆盖了 r7 据以判待依赖的那个「他批交付」）——按原文不做即满足；
2. **正向主体 + 边界否定句**（主体功能未交付，否定句只是约束）——维持原状；
3. **方案对比否定**（「不采用 B」「不得采用」指已裁决的备选方案）——不影响状态。

### 改判 2 行（r7 未点、同类筛查发现）

| seq | id | 原文关键句 | 判定 | 理由 |
|---|---|---|---|---|
| 3 | G-CAND-03 | 「**允许直接打开**其在Yande.re、Pixiv、Danbooru等现行实际来源站点的画师主页」＋「不新增自动识别、绑定、合并、拆分或跨站账号修改权限」「不借此开启F17 UI改版或添加额外自动抓取流程」 | 未实现 → **待依赖** depends `["B02","B12"]` | 主体是正向跳转行为：账号记录无权威主页字段、左键暂不渲染为链接（`SourceButtons.vue:4` 自登记「左键（B12 已登记移交）」），须 @B02 真实主页 URL 结构 + @B12 清单回扫提供——与 seq 144 为**同一按钮同一跳转**，r7 一审判 144 待依赖成立、3 维持未实现构成同事实两判。显式排除部分本批未做该动作，按原文即满足。三条件：(1) batch=B03；(2) `SourceButtons.vue:75 ← App.vue:9` 生产链；(3) (a)(b) 均可指出 |
| 63 | G-CAND-69 | 「**不新增**跨来源已关联同一作品但内容疑似不同的独立只读风险提醒；**保留**现有相似簇、源记录与多版本差异处理规则」 | 未实现 → **已实现** | 整条为否定型义务 + 保留条款（保留＝不改动既有规则，非要求本批新建）。本批代码未新增该提醒、未改动上述规则，按原文不做即满足（与 seq 573 同型判据）。缺席证明：`identity/routes.js` 七端点（:24-56）与 `societies.js` 四方法均无风险提醒入口；可复跑 `grep -rn "风险提醒\|riskNotice" src/server` → 0 命中 |

### 核查后维持原判的否定句命中行（代表性归类，其余同类）

| 归类 | 行 | 维持理由 |
|---|---|---|
| 纯否定 + 显式排除，但**缺生产链**（缺待依赖条件 2） | 151（「只记录规格，未运行」但 `parseRetryAfterMs`/`planAfterVerdict` 传递性 0）、152/155/156/157/158/159/160/164/165/167/168/171（classifyObservation/applyProbeResult/recoverByProbe/autoCheckPassed 生产链 0）、148/149/150（探活判定面未接线） | 未实现 成立：与 146/147 的差别在 146/147 的 `stageIntervalMs` 有生产链而它们没有——显式排除句只使 (c) 不成立，缺 (b) 仍落未实现 |
| 纯否定 + 显式排除，**已判已实现**（历史先例，口径一致） | 11/12/56（「不新增」备注/分组/封面）、154/161/162/163/170（M03/M04/K03 重复停用、保存成功才改按钮、不得重复正常、不白名单）、67 | 不动 |
| 正向主体 + 边界否定句 | 144/145/166/172/173（待依赖 5 行）、148-171 探活族、10（「维持旧版单次输入识别入库」主体，URL 识别半边 `parseHomepageUrl` 传递性 0 → 缺条件 2 维持未实现）、184（悬停提示未交付） | 原判成立 |
| 方案对比否定 / UI 边界否定 | 119-127、143、185-196、465-471、1004-1027（「不采用 B 方案」「不得覆盖 N12 口径」等） | 主体正向 UI 功能未交付，未实现 成立 |

### 19 条待依赖复核（146/147/573 移除后）

一审 §一 已逐条确认 (a) 22/22、(b) 22/22、(c) 19/19 成立。本轮逐条重读原文核查显式排除句对 (c) 的影响：

- 144/145/166/172/173/543/544/545/551/553/568/576/579/580/581/582/583/586/587 的原文否定句均为**边界约束**（「不得清除其它异常」「不额外发送恢复提示」「不得创建两套待办」「不新增404次数、端口阈值」等），主体义务均为正向行为且该行为的确由他批交付提供（@B02/B04/B05/B06/B07/B08/B12），(c) 全部维持成立。
- 加上新增 seq 3，待依赖共 **20 条**，`depends` 分布：B02+B12×2（144、3）、B04×7、B06×4、B05×3、B08×2、B04+B05×2、B04+B08×1、B07×1、B05+B06×1。脚本内对 `ledger/BATCH_PLAN.json` assignments.batch 集合校验，全部合法、不含 B03、非待依赖行 0 条带 depends。

### loc 定位缺陷修复（一审 §一·附，状态不变）

8 条 `loc` 指到注释行/错行的已改为符号行（行号逐一实测核对）：

| seq | 改前 | 改后（实测内容） |
|---|---|---|
| 545 | `repository.js:208`（注释） | `src/server/identity/repository.js:209`（`addFetchScope(artistId) {`） |
| 551 | `binding.js:2`（模块头注释） | `src/server/db/migrations/001_identity.sql:33`（`UNIQUE (artist_id, platform, account_uid) -- 551`） |
| 576 | `removal.js:1`（模块头） | `src/server/library/removal.js:19`（`function removeArtist`） |
| 579 | `path-config.js:7`（注释） | `src/server/library/path-config.js:8`（`function deriveBackupDir`） |
| 580 | `path-config.js:25`（注释） | `src/server/library/path-config.js:29`（`const gate = {`） |
| 582 | `removal.js:21`（注释且标错 583） | `src/server/library/removal.js:19/:23`（removeArtist cleanups，可重入 :23-24） |
| 587 | `presence.js:26`+`removal.js:3`（均注释） | `src/server/library/presence.js:34`（`verifyPresence`）+ 无删除原图路由枚举（缺席型） |
| 586 | loc 内 `main.js:79` | `main.js:75`（`library.presence.verifyPresence().catch(...)`） |

544（`repository.js:220` 方法体内）与 553（`001_identity.sql:31` CHECK 行）一审判「可回查」，保留不动。

### notes 补记（一审 O4）

fill.json `notes` 追加 2 条（只增不改）：① r7 判定计数补记（r7 改判时未追加 notes 的审计缺口）；② r8 判定计数（权威现状 41/20/135）。判据链 `notes[24]`（r6）→ 补记 → 本条逐级取代。

## 3. 新统计（三处一致）

| 处 | 值 |
|---|---|
| fill.json | 已实现 **41** / 待依赖 **20** / 未实现 **135** / 不涉及 **0**，共 196 |
| rule-table.md（重生成后由 verify-batch-table 解析） | `统计：待依赖 20 / 未实现 135 / 已实现 41` |
| CSV | 已勾 **26** / 未勾 **529**，状态值仅 `{已实现/已验收, 未设计/未实现/未验收}` 两类，共 555 数据行 |

- 已实现 36→41：+557（B1）、+146（B2）、+147（B3）、+573（B4）、+63（同类筛查）。
- 待依赖 22→20：−146/−147/−573，+3（同类筛查）。
- 未实现 138→135：−557/−63/−3。
- CSV 勾选 23→26：恢复 G-CAND-153/154（B5），新勾 G-CAND-69（seq 63 → 已实现）；补写 G-CAND-03 实现位置（待依赖，不勾）。GM/F17 等非 G-CAND id 无勾选行（勾选表 536 行全为 G-CAND 序列），557 的勾选承载不变。
- 本轮**无回退勾**（r7 已回退的 15 行维持未勾，其覆盖 seq 仍为未实现，理由不变）。

## 4. 验证实跑（末行）

```
$ node tools/export-batch-table.mjs B03
B03：196 条，已判定 196，未判定 0 → artifacts/B03/rule-table.md

$ node tools/verify-batch-table.mjs B03
统计：待依赖 20 / 未实现 135 / 已实现 41
PASS BATCH-TABLE B03

$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 368
ℹ pass 368
ℹ fail 0
```

r7 时 6 例失败的 `tests/integration/attribution/repair-flow.test.js`（并行 M4 会话在途改动）本轮已全绿——M4 整改已完成，非本轮改动（本轮未触碰 src/tests）。

## 5. 文件哈希（改后）

```
abcef40ba2d542096f7c92569ad440f01e8eb7b1348b127b2676db43c02907f6  artifacts/B03/fill.json
0d486616f25b6e8b0288b9df5e8c687e21c267cd534e79557fccf5e11208f7a0  artifacts/acceptance/G_需求到新实现_验收矩阵.csv
ce8aa5d5cb3e3f611da879d1571f8142a68eb7b1e8420c3c0c1306becbbbbd55  artifacts/B03/rule-table.md
```

## 6. 五项自证表态

1. **功能完整**：成立。196 行 seq 覆盖不变（T6 196 键全部命中），四值状态 + depends 结构化字段逐行落地；一审 6 条阻断全部整改；同类筛查穷尽两轮 16 关键词并给出归类清单；后发裁决 SUP-01…15 / REQ-D019-1…4 的勾选承载（REQ-D019-2/3 已勾）本轮未被触碰，其余后发行仍待后续批回查（勾选表勾满是收口判据，批次顺序只是执行指导）。
2. **模块化**：成立。本轮零代码改动；B4 的判定正是回归「领域可脱离 UI 测试」——缺席型义务由域层测试（scanner.test.js:51）证明，不再外推给 @B05 展示面。
3. **禁止补丁套补丁**：成立。状态事实收敛为 fill.json 单一权威：CSV 与 rule-table.md 全部由它派生（CSV 脚本内 `assertAllImplemented` 拒绝给非已实现 seq 勾选；rule-table.md 由导出器重生成），三处数值已由工具核验一致；B1—B4 的修法是更正判定本身，不引入旁路或兼容层；r7 的一处落账缺陷（CSV 写回）在 r7 内当场修正，本轮脚本一次写对、无「修正版叠修正版」。
4. **禁止给不存在的东西加判定、校验**：成立。146/147/573 的 depends 撤销——不再为原文显式排除的调度器与纯否定型义务登记他批依赖；3 的待依赖登记基于已在盘的移交登记（SourceButtons.vue:4）而非猜测；20 条待依赖的 depends 全部通过 BATCH_PLAN.json 批次集合校验；rule-table.md 重生成后「待依赖定位校验」在真数据上实际触发（20/20 有定位），不再是空校验。
5. **必须留下良好的修改空间**：成立。状态只改 fill.json 一处（14 行变更、含 8 条 loc 修复），CSV 4 行、rule-table.md 全量派生，均为单点变更自然传导；实现位置修复使后续批回查可直接命中符号行；notes 只增不改保留完整审计链。
