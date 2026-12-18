# CLOSING-32 整改 r2（F-01 — F-14）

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

## 0. 范围

对象：`artifacts/closing-32/review-r2.md` 的 10 项阻断（F-01、F-04、F-05、F-06、F-07、F-09、F-11、F-12、F-13、F-14）。BATCH=B03，基线 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，未执行 git 提交。

顺序：先补/更新红态用例 → 修改实现转绿 → 同步账目（`fill.json`、`G_需求到新实现_验收矩阵.csv`、`rule-table.md`、归属快照）。

## 1. 逐项整改

### F-01 — 终态抓取失败没有右侧通知卡；合并卡目标沿用首个任务

**根因**：`wiring/notification-domain.js` 只采集 `queued/running/yielding/failed_retryable`，左侧行记录显示错误的 `failed_terminal` 被排除；`notifications/cards.js` 的 `put` 合并同 key 时只更新计数/时间/状态，`target` 保留首个任务，多任务合并后点击指向较老任务。

**改法**：
- `src/server/wiring/notification-domain.js:32-39`：提供方补 `failed_terminal`，终态失败任务同样出 B04 卡。
- `src/server/notifications/cards.js:18-30`：合并时 `target` 跟随最近一次失败（`lastAt` 不早于既有值才替换），点击目标与左侧错误文字指向同一条 `crawl_task`。

**证据**：
- `tests/unit/b03/1006-error-button-f13.test.mjs`（6 例；新增「同画师同类型多任务合并：目标指向最近一次失败」）。
- `tests/integration/b03/1006-error-entry-real-chain.test.mjs`（2 例；新增「终态失败任务经真实通知提供方出 B04 卡」：真实临时库建 `failed_terminal`，经 `createNotificationWiring` 的 `GET /api/notifications` 得 B04 卡，`target.taskId` 与左侧行记录同一任务）。

**同类排查**：`put` 的其余调用方（A02/A03/A04/A06/账号故障/C04/A15）target 在同一 key 内恒定，新规则不改变其行为；无任务行的失败卡仍为 `target:null`（N11 不可点击）。

### F-04 — 独立社团视图把社团 ID 当参与画师 ID

**根因**：`waterfall/domain.js` 只注入一个 `societyPidsOf(artistId)`（按画师参与查作品），`repository.js` 的社团视图把 `societyId` 传进同一实参位置，查的是「画师 ID＝社团 ID」的参与作品。

**改法**：
- `src/server/waterfall/domain.js:29-34`：拆成两套 ID 空间——`societyWorksOfArtist(artistId)`（参与画师范围）与 `societyPidsOf(societyId)`（`createAttributionFacts` 按社团归属查作品）。
- `src/server/waterfall/repository.js:15,176,214`：`viewCards` 用 `societyWorksOfArtist`，`societyCards` 用 `societyPidsOf`；`cardsOf(scope)` 的两种范围出口不变。

**证据**：`tests/integration/b03/479-society-archive.test.mjs`（7 例；新增「社团 1、上传画师 2、参与画师 3」：社团视图与参与画师视图同出该作品，且社团 ID 当画师范围不命中）。原「社团 ID 恰等于画师 ID」的正例仍绿。

**F-09 同源关闭**：`attribution/ownership.js:204-209` 的 `societyPidsOf` 现由 `waterfall/domain.js` 真实消费，不再是零读者公开面。

### F-05 — 批次状态跨左侧挂载丢失；后台重取丢旧集合；review 事件来源缺段

**根因**：
1. `exception-feed.js` 在实例内单存 `batchIds`，左侧关闭（`App.vue` 销毁 `ArtistPanel`）后右侧提示卡无法再被解决。
2. `apply` 在已更新的画师行上重算前后集合，后台重取先替换 `pendingArchive` 时旧集合丢失。
3. `stream-wiring.js` 丢弃 review 事件来源，`ArtistPanel.vue` 把所有 review 事件归为 `manual`。

**改法**：
- `src/web/artist-panel/exception-feed.js:33-35,42-67,65-96`：批次改由注入的 `batchIds()` 读取（会话层持有）；`read()` 在发出请求前采集 `beforeIds`，`apply` 用读取前快照。
- `src/web/artist-panel/ArtistPanel.vue:295-313`：注入 `batchIds: () => getPanelUi().exceptionNew?.ids ?? []`；`onReviewChanged((_revision, source) => …)` 按生产来源分 `background/manual`。
- `src/server/attribution/review.js:43,66,92,157`：受理/合入发 `source:'background'`，人工结论/备注写入发 `source:'manual'`；`ai-proposals.js:16,35` 建议提交同标 `background`。
- `src/web/shell/stream-wiring.js:23`：解析 review 事件体并把 `source` 传入 `bumpReviewRevision`。
- `src/web/shell/review-revision.js`（新，984 B）：review 自增计数与订阅者从 `store.js` 按功能边界拆出，`store.js:256-258` 保留同名导出；`@state-holder review-revision` 登记在代码内。

**证据**：
- `tests/unit/b03/195-click-locate-new.test.mjs`（新增「批次状态跨左侧挂载保留：重建 feed 后仍把已解决批次转成已解决」）。
- `tests/unit/b03/196-background-clear-exit-notice.test.mjs`（新增「面板后台重取在读取前采集旧异常集合」；新增「生产 review 事件来源决定出口：background 给说明，manual 静默」）。
- `tests/unit/web/1041-stream-wiring.test.js`（review-changed 把事件来源原样传给订阅方）。

**同类排查**：`panel-changed` 的后台重取仍走 `source:'background'`；迟到响应（序号落后）不进入退出/解决分支；人工清零仍静默退出。

### F-06 — 旧审核结论撤销覆盖之后已保存的备注

**根因**：`undo.js` 对 `other_note` 无条件写回 `decision.before.note`，不识别之后由 PATCH 或另一结论写入的新备注。

**改法**：
- `src/server/attribution/review.js:134-138`：`other_note` 结论的 payload 记录本次写入后的 `noteVersion`（`setItemNote` 自增后的真实版本）。
- `src/server/attribution/undo.js:24-32`：撤销前校验「当前备注仍等于该结论写入的 `taskText` 且版本未变」；不满足如实 `409 note_changed`，不回滚他人写入。

**证据**：`tests/integration/b03/492-note-edit-undo.test.mjs`（6 例；新增「结论 A → PATCH B → 撤销 A：409 note_changed，备注仍为 B，decision 仍 applied」）。原「PATCH 撤销不覆盖后发结论」用例仍绿。

### F-07 — 例行探活只在排程前检查归档

**根因**：`scheduler.runDue` 枚举时排除已确认归档账号，但请求在途期间账号被确认归档时，`runProbe` 仍按返回值推进计划并建故障。

**改法**：
- `src/server/account-health/scheduler.js:6,38`：新增注入 `isVoided` 并随 `runProbe` 上下文传递。
- `src/server/account-health/probe-runner.js:114-129`：请求返回后复核 `isVoided(accountId)` 或账号版本变化；命中即经 `deliverResult(..., {voided:true})` 唯一作废路径落审计，不推进计划、不建故障。
- `src/server/account-health/routes.js:24-31`：生产装配注入 `isVoided: (accountId) => archiveConfirmedOf(accountId)`。

**证据**：`tests/integration/b03/146-probe-cadence.test.mjs`（6 例；新增「请求在途期间确认归档：结果作废，不推进计划、不建故障」，断言 `voided=true`、`stage` 不变、`nextDueAt` 不变、`openFaults=0`、仅一条 `voided_audit`）。`168` 的迟到结果用例仍绿。

### F-09 — 新增死公开读口

**根因**：`ownership.createAttributionFacts` 返回的 `societyPidsOf` 无生产消费方；`repository.deleteProposal` 在 F-13 去掉物理删除后也无消费方。

**改法**：F-04 把 `societyPidsOf` 接到社团视图（真实消费）；删除 `attribution/repository.js` 的 `deleteProposal`（不再有调用点）。

**证据**：`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=2148`；源码检索 `deleteProposal` 0 命中，`societyPidsOf` 消费方为 `waterfall/domain.js:34`。

### F-11 — 全部账号停用后来源入口与浮层保留空壳

**根因**：`artist-panel/query.js` 的 `otherSources` 分组把停用账号计入；`ArtistRow.hasOtherSources` 与 `popoverAfterRefresh` 按未过滤组数决定入口/浮层。

**改法**：`src/server/artist-panel/query.js:85-92`：来源组只保留至少一个 `health.state !== 'disabled'` 的账号；无可用账号的组不产生入口。账号记录本身仍保留（隐藏是显示规则，不删数据）。

**证据**：`tests/integration/b03/466-other-sources-read.test.mjs`（新增「唯一账号停用后分组不出现」「同来源仍有可用账号时保留分组，停用账号由共享按钮组件隐藏」）。`465/466` 既有入口与共享组件用例仍绿。

### F-12 — 保存主页条件吞掉不同身份或把登录页当主页

**根因**：
1. `sameSavedHomepage` 只比 origin + pathname，忽略查询串里的账号标识（Pixiv 旧式 `member.php?id=<uid>`）。
2. saved 分支只核 URL，不核页面正常结构；同 URL 的登录表单 200 被判恢复。

**改法**：
- `src/server/account-health/probe-verdict.js:19-36`：可反解的保存主页按稳定标识比对（同平台同 UID）；不可反解的平台要求查询串完全相同。
- `src/server/account-health/page-identity.js:176-181`：新增 `isLoginFormPage`（密码输入框＝登录表单结构信号，不依赖平台专有模板）。
- `src/server/account-health/probe-verdict.js:97`：saved 分支命中登录表单即 `uncertain('not_normal_homepage')`。

**证据**：`tests/unit/account-health/probe-verdict.test.js`（新增 3 例：`member.php?id=999` 对保存 `id=123` 不判仍未恢复；同 URL 登录表单不判恢复；同 URL 正常页面仍可确认）。原 33 例仍绿。

**同类排查**：`parseHomepageUrl` 的畸形百分号边界、跨域迁移、挑战页、403/429 分支未改动；P 的正文结构＋`/ajax/user` 二次核验仍只作用于可反解的 P 主页。

### F-13 — 撤销结论物理删除任务与建议证据

**根因**：`undo.js` 撤销 `other_note` 时按旧设计 `deleteProposal(before.taskId)`，建议与引用证据随任务行消失。

**改法**：`src/server/attribution/undo.js:67-70`：撤销只恢复备注，任务行、AI 建议与引用证据保留；`repository.deleteProposal` 删除（无第二消费方）。

**证据**：`tests/integration/b03/491-ai-note-proposal-gate.test.mjs`（3 例；新增「撤销 other_note 结论不物理删除任务行与建议证据」：撤销后 `getProposal(taskId)` 仍在、`evidence` 原样、`taskText` 不变）。`485` 同步改为「任务行不得被物理删除」的新契约。

### F-14 — `fill.json` 的 1006 验收计划与矩阵相反

**根因**：r1 更新了 1006 的 loc/ev，却保留旧验收断言「B04 卡 target 恒为 null」；矩阵 G-CAND-128 已是新计划，且矩阵状态仍为「未实现」。

**改法**：
- `artifacts/B03/fill.json` 的 `rows["1006"]`：loc 补 `notifications/cards.js:18-30,36-45` 与 `wiring/notification-domain.js:32-39`；plan 改为「卡带任务目标、左右同一 taskId、合并目标跟随最近失败、终态失败同样采集」；ev 补两处新用例；status＝已实现。
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 的 G-CAND-128：第 7—10 列与 fill 1006 逐字一致（含 status）。
- `node tools/export-batch-table.mjs B03` 再生 `artifacts/B03/rule-table.md`。
- 同步 13 行本轮改动涉及的 loc/ev（145/146/152/158/168/188/191/196/465/466/479/491/492），两载体由同一更新源写入。

**证据**：三载体逐字比对（脚本实测）`planEq true / locEq true / evEq true / statusEq true`；`node tools/verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`（196 条，151 已实现 / 30 未实现 / 15 待依赖）。

## 2. 门禁实测

环境：Windows 10 / PowerShell 5.1 / Node v24.21.0。运行前清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`（真实 `httpGet` 用例需要）。

### 2.1 定向用例（红 → 绿）

| 命令 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1 tests/unit/b03/1006-error-button-f13.test.mjs tests/integration/b03/1006-error-entry-real-chain.test.mjs tests/integration/b03/479-society-archive.test.mjs tests/unit/b03/195-click-locate-new.test.mjs tests/unit/b03/196-background-clear-exit-notice.test.mjs tests/integration/b03/492-note-edit-undo.test.mjs tests/integration/b03/491-ai-note-proposal-gate.test.mjs tests/integration/b03/146-probe-cadence.test.mjs tests/integration/b03/466-other-sources-read.test.mjs tests/unit/account-health/probe-verdict.test.js tests/unit/web/1041-stream-wiring.test.js` | `tests 80 / pass 80 / fail 0` |
| `node --test --test-concurrency=1 "tests/unit/b03/*.test.mjs" "tests/integration/b03/*.test.mjs" "tests/unit/account-health/*.test.js" "tests/integration/account-health/*.test.js" "tests/unit/attribution/*.test.js" "tests/integration/attribution/*.test.js" "tests/unit/notifications/*.test.js" "tests/unit/web/*.test.js" "tests/integration/artist-panel/*.test.mjs"` | `tests 703 / pass 703 / fail 0` |
| `node --test --test-concurrency=1 tests/integration/b03/485-other-note-audit.test.mjs` | `tests 1 / pass 1 / fail 0` |
| `node --test --test-concurrency=1 tests/unit/b03/196-background-clear-exit-notice.test.mjs tests/unit/web/1041-stream-wiring.test.js tests/unit/web/panel-stream.test.js tests/unit/web/1057-notification-recurrence-realtime.test.js` | `tests 20 / pass 20 / fail 0` |

### 2.2 全仓串行

`node --test --test-concurrency=1`（日志 `artifacts/closing-32/rem-r2-full-test.log`）：

```
ℹ tests 3212
ℹ pass 3210
ℹ fail 1
ℹ skipped 1
ℹ duration_ms 802496.6757
```

唯一失败：`B06-01 / occupancy / 目标路径占用由唯一独立模块实现，且双生产链共同消费`。实际报错 `spawnSync rg ENOENT`（`artifacts/B06/m1/occupancy-zero-reader.test.mjs:16`）；本机 `Get-Command rg` → `RG_NOT_FOUND`（未安装 ripgrep）。该用例与本轮改动无调用关系，与 r1/审核基线同一环境项，非代码缺陷。1 skipped 为既有条件跳过项。

### 2.3 单文件体积（`>20000 B` count 必须为 0）

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
```

→ `CODE_COUNT=0`；`store.js` 由 20118 B 按功能边界拆出 `review-revision.js`（984 B）后为 19585 B，未压缩、未上调阈值。

### 2.4 四校验器

```
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03（196 条，151 已实现 / 30 未实现 / 15 待依赖）
node tools/verify-readers.mjs         → PASS ZERO-READER keys=2148
```

### 2.5 归属快照

```
node tools/export-contract.mjs
→ SNAPSHOT modules=517 seq=373/30 missing=2 state=31 out=artifacts/B05/m5/build/contract-snapshot.json
  missing seq: 124,125
```

B03 范围快照：`node tools/export-contract.mjs --out artifacts/closing-32/contract-snapshot-rem-r2.json --seqs <B03 196 seq>` → `modules=517 seq=373/196 missing=132 state=31`。模块 +1＝新增 `web/shell/review-revision.js`；状态持有者 +1＝其 `@state-holder review-revision`。`missing` 为「无同名用例文件」的 seq，按裁定只作检索索引，不作判据。

## 3. 第 2—5 项逐条表态

| 项 | 整改涉及 | 自证 |
|---|---|---|
| **2 · 依赖接口不依赖实现** | F-01 只消费 `buildCards` 导出与 `crawlRepo.listTasksByStatus/listTaskEvents`；F-04 只经 `ownership` 导出面；F-06/F-13 只调 `attributionRepo` 导出函数；F-07 只经 `scheduler`/`runner` 注入；F-11 只改读面投影；F-12 只经 `platform/profile` 与 `page-identity` 导出 | 新增/改动的跨模块调用全部是导出函数签名与既有事件（`review-changed` 载荷、`onBatchResolved`）；无深引用内部路径、无读写对方内部字段 |
| **2 · 单一职责** | 新 `review-revision.js` 只承载「review 变更计数与订阅」；`exception-feed` 只承载「异常名单进出与说明」；`probe-verdict` 只承载「三态分类」；`query.js` 只承载「画师行读模型」 | 移走 review 订阅 → `bumpReviewRevision`/`onReviewChanged` 一起失效；移走异常名单进出 → `read`/`apply` 一起失效；移走三态分类 → 404/200/不确定分支一起失效；无「顺手还做」的输出 |
| **2 · 组合优先于继承** | 全部改动 | 无新增 `extends`；复用一律函数注入（`isVoided`、`batchIds`、`societyWorksOfArtist`、`societyPidsOf`、`source` 事件载荷）与组合根装配 |
| **2 · 状态纪律** | `review-revision.js` 新增 `revision`/`listeners`；`scheduler.js` 既有 `inFlight` 不变；`store.js` 移除 `reviewRevision`/`reviewListeners` | 新状态持有者在代码内 `@state-holder review-revision` 登记，唯一读写方＝该模块导出函数；`store.js` 不再重复持有同一事实；其余整改为纯函数/参数注入 |
| **2 · 单文件 ≤20 KB** | `store.js` 19585 B、`review-revision.js` 984 B | 按功能边界拆分（review 订阅独立成模块），未压缩、未代码生成、未 `--no-verify`、未上调阈值 |
| **3 · 禁止补丁套补丁** | F-01 / F-04 / F-06 / F-07 / F-12 / F-13 | F-01 不建第二处理中心，左右共用同一 `target`；F-04 两套 ID 空间各用各自导出，不猜；F-06 用 `noteVersion` 单一事实判可撤销边界；F-07 复用 `deliverResult` 唯一作废路径；F-12 复用 `parseHomepageUrl` 身份反解，不另写路径规则；F-13 撤销不再删除审计载体 |
| **4 · 不给不存在的东西加判定** | F-09 / F-11 / F-12 / F-13 | 删除无消费的 `deleteProposal`；`societyPidsOf` 接上真实消费；`isLoginFormPage` 只服务 G-CAND-163 的「登录页不得当主页」；不写「以后可能」的回退分支 |
| **5 · 修改空间** | 全部改动 | 同一事实只在一处：「通知目标」＝`cards.put`；「社团/画师范围」＝`domain` 两个注入函数；「批次对象」＝会话层 `exceptionNew`；「review 来源」＝事件载荷 `source`；「备注可撤销边界」＝`noteVersion`；「归档作废」＝`deliverResult(voided)` |

## 4. 未执行事项

未执行 git 提交（按派单要求）。全仓唯一失败为 B06-01 occupancy 的本机 `rg` 缺失（环境项，见 §2.2），本轮改动涉及的用例全部通过。
