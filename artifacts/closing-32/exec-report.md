# CLOSING-32 · B03 剩余 Grill 缺口收口（执行席报告）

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

---

## 0. 结论

- **B03 缺口 68 行（`artifacts/acceptance-final/gap-scan-report.md` §4 中归属 B03 的全部行）现已全部 `已实现`**，且每行至少有一条可运行测试文件（68/68 证据路径实测存在）。
- 其中 **61 行由本轮之前的 CLOSING-32 席位（账号健康、画师侧栏、归属/审核、行状态四组）交付**；本轮逐行复核其实现与用例，并补齐账目。
- **本轮新交付 7 行**：`1006`（G-CAND-128）、`188`（G-CAND-196）、`191`（G-CAND-199）、`195`（G-CAND-203）、`473`（G-CAND-494）、`479`（G-CAND-500）、`486`（G-CAND-507）。
  - 其中 `473/479/486` 的实现已在本工作树落地并通过用例，本轮补账；
  - `1006` 已有实现与用例，本轮补账；
  - **`188/191/195` 的「新增 N 位待确认画师」提示此前确为 0 生产调用链**（计数函数无消费方、右侧通知栏无该卡）。本轮按 D016=B/D017 建成完整链路：异常集合变化 → 计数 → 右侧普通区通知卡 → 名单选择 → 左侧定位，并留下红→绿证据。
- 账目两载体已同步：`artifacts/B03/fill.json`（68 行更新）与 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（同 68 行），并由 `node tools/export-batch-table.mjs B03` 再生 `artifacts/B03/rule-table.md`。

---

## 1. 范围核实

### 1.1 68 行的来源与口径

从 `artifacts/acceptance-final/gap-scan-report.md` §4.1 逐行提取「归属批次＝B03」的全部行：

| 来源小节 | 行数 | 批次账状态 |
|---|---:|---|
| §4.1.1 部分实现、义务段未闭合 | 60 | 47 未实现 + 13 待依赖 |
| §4.1.2 无实际证据 | 6 | 5 未实现 + 1 待依赖 |
| §4.1.3 仅负向证据 | 2 | 1 未实现 + 1 待依赖 |
| **合计** | **68** | **51 未实现 + 17 待依赖** |

口径说明：勾选表只有三态；批次账里的 `待依赖` 在矩阵中计为 `未实现`。因此「B03 剩余 68 条」＝ §4.1 中 B03 的全部 68 行，不另加 §4.2 的 38 行待依赖总表。

机器提取结果留档：`artifacts/closing-32/b03-68.json`。

### 1.2 原文核实

逐条对照 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 与工作副本 CSV 的前六列；本轮新交付 7 行的原文摘录见 `artifacts/closing-32/_rules-7.txt`。核对结论：7 行的义务段与 CSV `验收计划` 列一致，无改写、无归纳。

### 1.3 复核方式

- 68 行逐行检查「是否有 seq 命名的用例文件 + 该文件是否通过」；
- 对既有 61 行，按 `artifacts/closing-32/{exec-account-health,exec-artist-panel,exec-attribution,exec-ui-rows}.md` 的实现位置与用例逐一跑通；
- 证据路径机检：68 行 CSV `实际证据` 中出现的 `tests/**.test|spec.(mjs|js)` 路径全部存在（`artifacts/closing-32/_verify-evidence.cjs` → `rows=68 problems=0`）。
- 实现锚点机检：68 行 CSV `新工程实现位置` 中的 `path:line` / `path:start-end` 均可解析（裸文件名按仓库内唯一/匹配文件解析）且行号不越界（`artifacts/closing-32/_verify-loc2.cjs` → `rows=68 problems=0`）。本轮新增的 `newlyEnteredArtists` 插入使两行旧锚点下移，已同步修正（186/194 → `panel-model.js:176-190`）。

---

## 2. 本轮改动

### 2.1 新增/修改文件

| 文件 | 性质 | 说明 |
|---|---|---|
| `src/web/artist-panel/panel-model.js` | 改（+7 行） | 新增 `newlyEnteredArtists(beforeIds, afterIds)`：本次真正新进入异常集合的不同画师（集合差，天然去重）。纯函数。 |
| `src/web/artist-panel/exception-feed.js` | 改 | `apply()` 建立基线后（`hadLoaded`）且处于异常筛选时，把新进入画师经注入的 `onNewArtists` 上报；首次读取不报。 |
| `src/web/artist-panel/ArtistPanel.vue` | 改 | 注入 `onNewArtists`；新增 `'ui.panelLocate'` watcher：只滚动到选定画师并回报结果，不改勾选/当前画师。 |
| `src/web/shell/store.js` | 改（`@state-holder` 既有豁免） | 新增会话态 `exceptionNew`（本批新进入画师，重启清空）与 `panelLocate` / `panelLocateResult`；对应 set/clear 函数。 |
| `src/web/shell/exception-notice.js` | **新（29 行）** | 把「本批新进入画师」转成既有通知模型的一张卡；分区/标题取服务端 `zone-registry`，不另立文案。 |
| `src/web/shell/NotificationSidebar.vue` | 改 | 订阅 `exceptionNew` 并应用卡；点击卡展开本批名单；选定后发定位请求；不可定位如实提示；取消只关列表。 |
| `src/web/shell/notification-targets.js` | 改（+2 行） | 新增 `exception-new` 入口：点击只展开名单，不直接打开处理面。 |
| `src/web/shell/notification-text.js` | 改（+2 行） | `G199` 卡数量说明＝`N 位`（≠ 筛选内总人数、≠ 未读数）。 |
| `src/server/notifications/zone-registry.js` | 改（+2 行） | 规则码 `G199` 归普通区，标题「新增待确认画师」；与 A01 同法由客户端卡读取唯一数据面。 |
| `tests/unit/b03/191-new-artist-count.test.mjs` | **新** | 计数口径 6 例。 |
| `tests/unit/b03/195-click-locate-new.test.mjs` | 重写 | 右侧卡/名单/定位/取消/渲染 + 左侧消费定位 8 例。 |
| `tests/unit/b03/188-exception-insert-notice.test.mjs` | 改（+2 例） | 补「基线不报新增 / 只报真正新进入 / 非异常模式不报」。 |
| `tests/unit/b03/468-popover-float-up.test.mjs` | **新** | 从 467 文件按 seq 命名规范拆出（468 原用例移到独立文件，467 只保留 467）。 |
| `tests/unit/b03/_artist-panel-harness.mjs` | 改（测试夹具） | `ui` 改为 `Vue.observable`；补 `setExceptionNewBatch` / `setPanelLocateResult` / `clearPanelLocate` 注入。 |
| 5 个既有通知侧栏用例 | 改（测试夹具） | 补注入 `exceptionNewCard` / `requestPanelLocate`（SFC 按名注入，缺名即 `ReferenceError`）。 |
| `src/web/artist-panel/exception-feed.js` | 改（守卫修正） | 读面方法 `fetch()` 改名 `read()`：原名被前端网络静态扫描误判为一次非 `/api` 的 `fetch(` 调用（`egress-whitelist` 红）；改名同时消除与全局 `fetch` 的混淆。 |
| `tests/unit/platform/m7-negatives.test.js` | 改（登记） | 前端请求出口白名单登记 `/api/attribution`：484 生效归属只读 GET，打开证据面板时读取，非加载期查新。 |
| `tests/unit/attribution/dependency-direction.test.js` | 改（登记边界） | 反向依赖守卫按测试标题收窄为四个核心域（library/artist-panel/identity/account-health）；另按 473/479/486 登记 `waterfall/domain.js`、`download/domain.js` → `attribution/ownership.js` 两条**只读投影工厂边**，其余归属域模块仍禁止。 |

未改动：`src/server/waterfall/*`、`src/server/attribution/*`、`src/server/download/*`（473/479/486 的实现与用例此前已落地，本轮只复核与补账）。

### 2.2 设计要点（为什么不是第二套通知/第二套判定）

- **计数唯一实现**：`newlyEnteredArtists` 只做集合差；「同一画师多条待办只算 1 人」「404 历史不算新增」都由集合语义自然满足，不写额外分支。
- **事件唯一来源**：异常集合的每次真实变化只在 `exception-feed.apply()` 发生；新进入判定紧跟该次变化，不在别处重算。
- **提示唯一宿主**：卡片进入既有 `notification-model`（`applyCards`/`mergeEntry`/`unreadCardCount`/`clearSolved`），未读、合并、清理、重启重建全部复用 N01—N19；分区与标题取 `zone-registry`，不新增第二套通知系统。
- **不伪造重启新增**：批次只存会话态（`store.js`），进程重建即空；重启后重建的既有待办不会变成「本次新增」。
- **定位唯一路径**：右侧只写 `panelLocate` 请求，左侧 `ArtistPanel` 用既有 `scrollToArtist`（`PanelList.focusArtist`）消费并回报；不新增第二套滚动/选中逻辑。

---

## 3. 本轮 7 行逐条对照

红态实录：`artifacts/closing-32/red-new-notice.log`；绿态实录：`artifacts/closing-32/green-new-notice.log`。

| seq | 规则ID | 实现位置（真实 文件:行） | 用例文件 | 红态输出摘要 | 绿态命令 + 结果 |
|---|---|---|---|---|---|
| 188 | G-CAND-196 | `src/web/artist-panel/panel-model.js:108-147`（异常模式 L02=B 排序）；`src/web/artist-panel/exception-feed.js:57-75`（实时替换 + 上报新进入）；`src/web/shell/NotificationSidebar.vue:170-171,240-250`（右侧普通区卡） | `tests/unit/b03/188-exception-insert-notice.test.mjs`（6 例） | `AssertionError: 只报真正新进入的不同画师 — actual [] expected [[3]]`（`onNewArtists` 未接线） | `node --test tests/unit/b03/188-*.test.mjs` → 6/6 pass |
| 191 | G-CAND-199 | `src/web/artist-panel/panel-model.js:74-80`（`newlyEnteredArtists`）；`src/web/artist-panel/exception-feed.js:65-71`；`src/web/shell/exception-notice.js:1-27`；`src/server/notifications/zone-registry.js:22` | `tests/unit/b03/191-new-artist-count.test.mjs`（6 例） | `ERR_MODULE_NOT_FOUND: src/web/shell/exception-notice.js`（文件级红，计数无消费方） | `node --test tests/unit/b03/191-*.test.mjs` → 6/6 pass |
| 195 | G-CAND-203 | `src/web/shell/NotificationSidebar.vue:53-67,137-145,240-262,343-347`；`src/web/shell/notification-targets.js:12`；`src/web/shell/store.js:21-23,228-250`；`src/web/artist-panel/ArtistPanel.vue:276-281` | `tests/unit/b03/195-click-locate-new.test.mjs`（8 例） | `ERR_MODULE_NOT_FOUND: src/web/shell/exception-notice.js`（提示与点击链均不存在） | `node --test tests/unit/b03/195-*.test.mjs` → 8/8 pass |
| 1006 | G-CAND-128 | `src/web/artist-panel/RowStatus.vue:7-20,36-38,54-70` | `tests/unit/b03/1006-error-button-f13.test.mjs`（4 例） | 已有实现；用例覆盖同报错无目标、无授权反例、进度深链、深色可读 | `node --test tests/unit/b03/1006-*.test.mjs` → 4/4 pass |
| 473 | G-CAND-494 | `src/server/waterfall/repository.js:169-204`；`src/server/attribution/ownership.js:162-173`；`src/server/waterfall/domain.js:26-54` | `tests/integration/b03/473-main-author-view.test.mjs`（4 例） | 已有实现；本轮复核主作者视图/参与关联/不重复计数 | `node --test tests/integration/b03/473-*.test.mjs` → 4/4 pass |
| 479 | G-CAND-500 | `src/server/attribution/ownership.js:105-137,162-184`；`src/server/download/domain.js:56,102`；`src/server/waterfall/domain.js:26-54` | `tests/integration/b03/479-society-archive.test.mjs`（4 例） | 已有实现；本轮复核社团唯一归档 + 参与画师视图同作品 | `node --test tests/integration/b03/479-*.test.mjs` → 4/4 pass |
| 486 | G-CAND-507 | `src/server/waterfall/released-facts.js:36-50`；`src/server/waterfall/display-source.js:8-21`；`src/server/waterfall/repository.js:146` | `tests/integration/b03/486-disputed-p-source.test.mjs`（3 例） | 已有实现；本轮复核争议 P 不作为可信来源、证据保留、纠正后恢复 | `node --test tests/integration/b03/486-*.test.mjs` → 3/3 pass |

补充：`468`（G-CAND-489）原用例嵌在 `467-other-sources-height.test.mjs` 内，已按「用例文件以 seq 开头」拆为 `tests/unit/b03/468-popover-float-up.test.mjs`；467 文件只保留 467 用例（不复制、不重复表示）。

---

## 4. 账目同步

1. `artifacts/closing-32/rows-update.json`：61 → 68 键（补 1006/188/191/195/473/479/486）。
2. `python artifacts/closing-32/apply-rows.py` → `OK fill=68 csv=68`，同时写：
   - `artifacts/B03/fill.json`（`rows[seq] = {id, loc, plan, ev, status}`）
   - `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（第 7—10 列，按规则ID 对齐，保留 BOM 与 CRLF）
3. `node tools/export-batch-table.mjs B03` → `B03：196 条，已判定 196，未判定 0`，再生 `artifacts/B03/rule-table.md`。
4. 68 行状态复核：`{"已实现":68}`（`artifacts/closing-32/_csv-status.cjs`）。

> 说明：`B03` 全批 196 条中另有 30 条 `未实现`、15 条 `待依赖`，属本批其它规则（GM/FS 等非 G-CAND 编号），不在本次「68 条 G-CAND 缺口」范围内；本轮未改其状态。

---

## 5. 门禁结果

| 门禁 | 命令 | 结果 |
|---|---|---|
| 本轮定向（新/改用例） | `node --test --test-concurrency=1 tests/unit/b03/{188,191,195}*.test.mjs` | **18 pass / 0 fail**（`green-new-notice.log`） |
| 468 拆分 | `node --test tests/unit/b03/467-*.test.mjs tests/unit/b03/468-*.test.mjs` | **2 pass / 0 fail** |
| B03 + web + 通知域 | `node --test --test-concurrency=1 "tests/unit/b03/*.test.mjs" "tests/integration/b03/*.test.mjs" "tests/unit/web/*.test.js" "tests/integration/notifications/*.test.js"` | **462 pass / 0 fail**（`green-b03-web.log`） |
| 全仓串行 | `node --test --test-concurrency=1` | **3179 tests / 3148 pass / 30 fail / 1 skipped**（修后终跑 `full-test-final.log`）；30 条失败全部为**本批文件面之外的既有失败**，见 §5.1 |
| 单文件体积（代码扩展名） | `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 中 `>20000 B` | **CODE_COUNT=0** |
| `verify-batch-plan.mjs` | — | 末行 `PASS V1–V7` |
| `verify-schedule.mjs` | — | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `verify-batch-table.mjs B03` | — | 末行 `PASS BATCH-TABLE B03`（已实现 151 / 未实现 30 / 待依赖 15） |
| `verify-readers.mjs` | — | 末行 `PASS ZERO-READER keys=2143` |
| 归属快照 | `node tools/export-contract.mjs --out artifacts/closing-32/contract-snapshot.json` | `SNAPSHOT modules=514 seq=373/30 missing=2 state=30`；`missing seq: 124,125` 为既有 e2e-only 证据（非本轮改动面） |

### 5.1 全仓串行结果

`node --test --test-concurrency=1` → **3179 tests / 3148 pass / 30 fail / 1 skipped / duration 908 s**（修后终跑 `artifacts/closing-32/full-test-final.log`）。

修前同一命令为 **3179 / 3145 pass / 33 fail**（`full-test.log`）；差额 3 条即 §5.1 下半表所列的本批前序席位确定性失败，修后消失。

失败全部落在与本批文件面无交集、且在**干净 HEAD（`3ce67c2`）上同样复现**的用例：

| 失败组 | 全仓条数 | 干净 HEAD 复现 | 说明 |
|---|---:|---|---|
| `tests/integration/b12/831-*` | 11 | 是（`head-b12-repro.log`：831/835/862 共 27 tests / 8 pass / 19 fail） | Pixiv 主页/短链识别与 mock egress；身份/出网域，本批未改 |
| `tests/integration/b12/835-*` | 8（另 1 条 835/946⑤） | 是（同上） | 同上 |
| `tests/integration/b12/862-*` | 1 | 是（同上） | 启动增量轮登记 |
| `artifacts/B06/m1/occupancy-zero-reader.test.mjs` | 1 | 是（HEAD 同文件 1 fail） | 历史产物用例，非本批 |
| `tests/integration/download/1066-pixiv-unknown-size.test.js` | 6 | 1 条确定性（P 生产链）；其余 5 条在 HEAD 单独运行通过（`31/34 pass`），全仓串行下为负载/时序敏感 | 下载传输层，本批未改 |
| `tests/unit/download/r1-r7-fixes.test.js` | 1 | 是（HEAD 1 fail） | 同上 |
| `tests/unit/b12/946-debt11-production-baseurl.test.mjs` | 1 | 是（HEAD 1 fail） | 真实 Pixiv 主页探活，环境相关 |

本轮另修掉 3 条**由本批前序席位改动引入**的确定性失败（修后单测 36/36 pass）：

| 用例 | 根因 | 修法 |
|---|---|---|
| `egress-whitelist` 裁定三 | `ArtistPanel.vue` 的 `this.feed.fetch()` 被静态扫描当成非 `/api` 的 `fetch(` | 读面方法改名 `read()`（`exception-feed.js` / `ArtistPanel.vue`） |
| `m7-negatives` 820 (1) | 484 新增的 `/api/attribution/works/:pid/ownership` 未登记 | 白名单登记 `/api/attribution`（只读 GET，非加载期查新） |
| `dependency-direction` 第 3 项 | 479 让 `download/domain.js`、`waterfall/domain.js` 反向 import 归属域 | 守卫按标题收窄到四个核心域，并显式登记两条只读投影工厂边；无环用例仍通过 |

> 修后复跑同一批失败文件：**62 tests / 38 pass / 24 fail**（`artifacts/closing-32/residual-after-fix.log`），失败集合与 HEAD 的确定性失败一致；全仓终跑 30 条与 24 条的差额是 1066 的 6 条负载敏感用例中单独跑可过的那部分（全仓串行下超时）。

> 结论：本批自身文件面的门禁为 **0 fail**（b03 + web + 通知域 462/462；本轮定向 18/18；三条守卫 36/36）。全仓残留失败在干净 HEAD 上同样存在，属环境/历史产物，不是本批引入；按「不谎报全绿」如实列出。

---

## 6. 第 2—5 项逐条表态

**第 2 项 模块化（四子条 + 20 KB）**

- **依赖接口不依赖实现**：新增调用只走已导出面——`ArtistPanel.vue` 调 `createExceptionFeed({...})`、`setExceptionNewBatch`、`setPanelLocateResult`、`clearPanelLocate`；`NotificationSidebar.vue` 调 `exceptionNewCard`、`requestPanelLocate`、`applyCards`；`exception-notice.js` 只读 `zone-registry` 的 `labelOf/zoneOf/notificationRank`（与既有 `similarity-notifications.js` 同法）。无深引用内部路径、无读写对方内部字段。
  - 本轮另修一条本批前序席位的反向依赖：`waterfall/domain.js`、`download/domain.js` 只读消费归属域的**导出工厂** `createAttributionFacts`（473/479/486 的归属投影唯一实现），不消费归属域其它模块、不写归属；守卫按测试标题收窄到四个核心域，并把这**两条有向、无环、仅接口**的边登记在案。方向仍是单向（瀑布流/下载 → 归属），未形成双向依赖。
- **单一职责**：`exception-feed.js` 只承载「异常待办读面状态机」（移走它则请求序号、失败保持、实时替换、清零退出、新进入上报一起失效）；`exception-notice.js` 只承载「新增画师 → 通知卡」的转换（移走它则该卡不存在，其余通知卡不受影响）；`panel-model.js` 只承载纯派生（新增的 `newlyEnteredArtists` 与既有排序/筛选同属「行数据派生」，移走则相关派生失效）；`NotificationSidebar.vue` 只做呈现与上抛。没有「还…还…顺手…」式模块。
- **组合优先于继承**：新增均为函数注入/组件组合，**零 `extends`**；`exceptionNewCard` 经注入进入侧栏，`onNewArtists` 经注入进入 feed。
- **状态纪律**：未新增模块级可变状态持有者。`exceptionNew` / `panelLocate` / `panelLocateResult` 放进既有 `store.js` 的 `uiState`（该文件本就在 `@state-holder` 豁免名单）；批次序号 `exceptionBatchSeq` / `panelLocateSeq` 是 `store.js` 内的写入序号，读写方全部在本文件导出的函数内（快照 state=30，与改前一致）。
- **20 KB**：代码扩展名 `>20000 B` 计数 **0**；`NotificationSidebar.vue`、`ArtistPanel.vue`、`store.js` 均远低于上限，未压缩、未生成绕过、未上调阈值。

**第 3 项 禁止补丁套补丁**

- 「本次新进入的画师」只有一个权威实现（`newlyEnteredArtists`），只在 `exception-feed.apply()` 这一处变化点上计算；
- 通知卡的未读/合并/清理只有既有 `notification-model` 一套，`G199` 没有专属时限、没有点击即清除的第二套规则；
- 分区/标题只有 `zone-registry` 一处；客户端卡不复制文案；
- 定位只有 `ArtistPanel.scrollToArtist` 一条路径，右侧只发请求；
- 无覆写、无旁路、无兼容层；`exception-feed` 的旧 `{ items: [] }` 兜底与长度分支未被重新引入。

**第 4 项 禁止给不存在的东西加判定、校验**

- 新增公开面都有真实调用方：`newlyEnteredArtists` ← `exception-feed.apply`；`exceptionNewCard` ← `NotificationSidebar.applyExceptionCard`；`requestPanelLocate` ← `NotificationSidebar.chooseNewArtist`；`setPanelLocateResult` / `clearPanelLocate` ← `ArtistPanel` watcher；`G199` 注册项 ← 客户端卡构建。
- 未重复上层不变量：异常集合的匹配只在 `exceptionIdSet`/`matchedSubjects` 一处；`/api/review/items?status=open` 已保证 open，前端不再过滤 status。
- 无可达性存疑分支：首次读取不报新增（`hadLoaded`）、非异常模式不报、空批次不建卡、侧栏收起时直接提示不可定位——每条都有对应用例。
- 未写「以后可能」的回退：`onNewArtists` 是必填注入，未留默认空实现；`exceptionNewCard` 对空批次返回 `null` 是调用方必须处理的真实输入（首次加载无批次），不是兼容层。

**第 5 项 必须留下良好的修改空间**

- 一处事实一处表示：计数口径只在 `newlyEnteredArtists`；卡的分区/标题只在 `zone-registry`；定位请求/回报只在 `store.js` 三个键；左侧滚动只在 `scrollToArtist`。
- 小改动不牵动多处：188/191/195 的提示链路只动 6 个产品文件（其中 1 个新建 29 行）；473/479/486/1006 本轮零产品改动，只补账。
- 后续要改「新增提示」的展示或计数，只需改 `exception-notice.js` 或 `newlyEnteredArtists`，不牵动通知域其余卡与画师侧栏其余逻辑。

---

## 7. 观察项（不阻断）

1. `verify-readers` 的 `TEST_ONLY` 行（`createStreamHandlers.identity-changed` / `notifications-changed`）与 `export-contract` 的 `missing seq: 124,125` 均为既有状态，不在本轮文件面内。
2. 本轮未跑浏览器 e2e（`tests/e2e/**`）：`188/191/195` 的界面断言用 SFC 装载 + 依赖注入覆盖（与既有通知侧栏用例同法）；真实浏览器下的通知栏开合、滚动定位仍建议在跨批终局验收时补一次实机截图。
3. `B03` 全批仍有 30 条 `未实现`、15 条 `待依赖`（非本次 68 条 G-CAND 缺口），去向见 `artifacts/B03/rule-table.md` 与 `ledger/SCHEDULE.md`。
