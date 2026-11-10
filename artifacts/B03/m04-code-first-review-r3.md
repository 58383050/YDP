# M4 施工代码 · 一审 r3 报告（同一被审任务续轮）

判据 = 项目最高要求（五项原文照抄）：功能完整 / 模块化 / 禁止补丁套补丁 / 禁止给不存在的东西加判定、校验 / 必须留下良好的修改空间。缺一不可。

- 本轮按**新候选字节**逐条重判，不沿用 r2（PASS）结论；二审（`artifacts/B03/m04-code-second-review-r1.md`）FAIL / 9 阻断 B01—B09 为唯一对照。
- 取证方式：自己读代码、自己跑测试、自己构造内存 SQLite 场景、仓外副本临时移除法复现「修前红」。整改报告 `m04-fix-report-r3.md` 的自述仅作线索，不作证据。
- 只读审核：未改动任何产品代码；仓外副本 `D:/tmp/r3-redcheck/` 与主工作区无关，主工作区未提交改动完好。

## 结论

**PASS / 0 阻断。**

9 项二审阻断逐条闭合，未发现新阻断；12 项必核全部实跑通过；全量单元+集成 364/364 ×3、e2e 36 passed、四支校验全 PASS；「修前红」抽 4 条（要求 ≥3）全部复现。

## 候选字节确认为新（SHA256 前 12 位，与二审 §6 对照）

| 文件 | 二审 §6 | 本轮实算 | 判定 |
|---|---|---|---|
| `web/review/ReviewWorkbench.vue` | `73dff97119ce` | `17bf521f9762` | 变 |
| `web/review/ReviewItem.vue` | `387868b4b9d3` | `cf4fd6c1958a` | 变 |
| `web/review/EvidencePanel.vue` | `7a9e3304076a` | `b4fcc7ba6414` | 变 |
| `server/attribution/review.js` | `05c24d21f872` | `003704042f13` | 变 |
| `server/attribution/source-links.js` | `de3873818b6e` | `003c15bb193c` | 变 |
| `tests/unit/attribution/source-links.test.js` | `7f4e8ede6a3d` | `4c4b5887bdeb` | 变 |
| `tests/e2e/review-workbench.spec.js` | `1ed73f52688e` | `e348313cfb92` | 变 |
| `web/shell/theme.js` | （§6 未列） | `8069f06ced78` | 本轮对象 |
| `playwright.config.js` | （§6 未列） | `5cd838500572` | 本轮对象 |
| `server/attribution/ownership.js` | `e50decf138b6` | `e50decf138b6` | 未动 |
| `server/identity/societies.js` | `bf0a8a380798` | `bf0a8a380798` | 未动 |
| `tests/integration/_listen.js` | `c15fe6125c6a` | `c15fe6125c6a` | 未动 |
| `web/shell/tokens.json` | `e0ec7276a73b` | `e0ec7276a73b` | 未动 |

改动面与整改报告 §2 声明一致：改的 7 个文件字节全变、未触碰的 4 个文件哈希逐字相同，为干净的范围受控变更。`git status --short` 另显示 `playwright.config.js`、`theme.js` 为已跟踪修改，其余 M4 代码/测试目录为未跟踪（`??`）——故字节变化以 SHA256 复算为准，非 `git diff`。

## 阻断清单（二审 B01—B09 逐条复核：本轮 0 阻断）

| 编号 | 文件:行（闭合落点） | 二审依据 | 为什么不成立（已闭合，我实跑/读码证据） | 建议改法 |
|---|---|---|---|---|
| B01 | `review.js:168`、`:264-267`；`ReviewItem.vue:129-136`、`:197-219`、`:53-91`；`ReviewWorkbench.vue:135-161` | 空 payload 直标 resolved；UI 无参数面；筛选隐藏目标被误报不存在 | 自构 `myconstruct2.mjs`：空确认→`400 missing_main_artist`、status 仍 `open`、归属 `null`；真实参数→`200` 且归属 `mainArtistId` 建立；`account_ownership` 空确认→`400 missing_artist`。另扫 6 个参数类 kind 的空确认（work_owner_pending/work_coop/artist_label/source_link/account_ownership/society_tag_conflict）**全部 400、status 全 open，无一虚假结项**。`KIND_PARAMS`+`buildPayload` 5 组参数面齐备；`locateById/locateByIssue` 命中且被筛选隐藏时走 `fetchUnfiltered`+`clearFilterAndReload` 清筛选显出目标，不再置未找到态 | 无（已闭合） |
| B02 | `review.js:152-155`、`:229-232`、`:343-344`、`:351`、`:379-380`、`:398-402`；`repair.js:58-99`；`repair-flow.test.js:148-166` | relink 只存旧 PID 快照；已执行 file_repair 撤销假报 `restored:true` | 自构 `myconstruct2.mjs`：relink 写 `currentPid=92001`/`correctPid=92009` 两侧均入 `snapshots` Map；撤销后 92001 恢复 `y:92001`、92009 恢复 `null`（无残留）。已执行修复撤销→`409 repair_executed_not_undoable`，`restored` 字段 `undefined`（绝不假报）；文件保持迁移态；「未执行批准」撤销仍 `200`。安全路径＝新受理+新批准（G518），`repair.js` 执行期有真实 backup 与失败 rollback。`repairExecuted` 谓词被 `undoDecision` 与 `repairApproval.read` 共用 | 无（已闭合） |
| B03 | `review.js:129-145`；`ownership.js:65`；`db.js` `withTransaction`（depth savepoint） | 归属/状态先提交、审计失败留部分提交 | **自构注入**（`myconstruct.mjs`，自建触发器名 `my_audit_fail`，非只读测试名）：`db.exec("CREATE TRIGGER my_audit_fail … RAISE(ABORT,'audit_failure')")` → 决策 `500 {"error":"audit_failure"}`，`getAttribution=null`、`status=open`、`listDecisions=0` 三者整体回滚；DROP 后同一路径 `200` 且归属真写入（排除恒真）。修前红 B03（去掉 transaction 包裹）复现为 RED | 无（已闭合） |
| B04 | `review.js:49-53`、`:229-232`、`:237-253`、`:299-305`、`:277-296`；`repository.js:165` | relink 漏查 `correctPid`；unlink/裁决/社团被误拦；冲突事项无关闭路径 | 自构 `myconstruct2.mjs`（自造 subjectKey，四路径）：目标 PID 有 open 冲突时 relink→`409 conflict_paused` 且目标 PID 归属 `null`（未绕过）；open 冲突下 unlink→`200`；`source_conflict` confirm 裁决关闭→闸门恢复（409→200→200）；社团裁决→同 subject 冲突 `resolved`。单一权威链 `assertNotGated→assertNotConflictPaused→hasOpenConflict` | 无（已闭合） |
| B05 | `review.js:459-465`、`:472-509`；`routes.js:78` | 导出对象喂导入→`invalid_records` | **自构往返**（`myconstruct.mjs`，纯域层）：`exportRecords()` 返回 `{items,decisions,proposals}` 原样喂 `importRecords` → 同库 `{imported:0,merged:1}`，status 仍 `resolved`、历史结论/证据保留、并入 `import_reference` 引用；全新库同文件→`{imported:1,merged:0}`、新记录 `status=open`（498 重新核实边界）。修前红 B05（改回数组契约）复现为 RED | 无（已闭合） |
| B06 | `EvidencePanel.vue:29-51`、`:84-91`、`:112`；`review.js:310-316` | 只显示「纠错清单 N 项」 | 预览块直陈 `sourceRelPath→targetRelPath`、`workIdentity`、`originalBasis→correctBasis`、`expectedSize`、`expectedDigest`、`riskText` 与「批准范围 N 项」；`repairPlan` computed 取 `item.evidence` 中服务端封印的 `repair_plan`（批准 digest 引用它），**组件只渲染不重算**，非 UI 另算。e2e「497/G518 批准预览」在 36 passed 内 | 无（已闭合） |
| B07 | `ReviewItem.vue:227-294`（4 链 `.catch` 在 `:241/:260/:276/:292`）；`EvidencePanel.vue:119-133`（`:130`） | 网络拒绝/JSON 解析失败无反馈 | 四条写链与 `decide()` 均为 `fetch().then(async res=>({ok,body:await res.json()})).catch(...)`——网络拒绝与 `res.json()` 解析失败统一落入 `.catch` 呈现「操作未送达」；grep `retry/replay/setTimeout/setInterval/while/重放` 无命中，不自动重放；`v-model` 编辑保留。e2e「485/491/492 网络失败反馈」在 36 passed 内 | 无（已闭合） |
| B08 | `theme.js:9`、`:24-31`；三份 Vue `.theme--dark` 成对块；`tokens.json` | `vuetify/lib/framework` 不注册组件、dark 布尔混进色板→`.theme--dark` 从不渲染、白底白字 | 根因两处已修：`Vue.use(Vuetify,{components:{VApp,VAppBar,VBtn,VMain}})` 使主题类渲染；`theme.dark` 置于 theme 层、`themes.light/dark` 只放色板键。暗色值逐值溯源：卡片/输入/文字成对取 `tokens.json` 既有键（`#1E1E1E`/`#121212`/`rgba(255,255,255,0.3)`）与冻结原件 66 行（`#ba68c8b3`、`#121212`、`padding:5px 44px 5px 10px` 的 5px/10px 分量），无新配色/刻度。e2e「493/514 明暗成对」断言 dark=`rgb(30,30,30)`/`rgb(255,255,255)`、light=`rgb(255,255,255)`，在 36 passed 内 | 无（已闭合） |
| B09 | `source-links.js:19-25`；`source-links.test.js:14-22` | 函数重复校验调用方已保证的 `entry.type` | `sourceHref` 只判「平台在册」与「`sourceWorkId` 非空」，已删 `!entry \|\| entry.type!=='source'`；唯一调用方 `review.js:439` 在 `e.type==='source'` 分支调用。单测 `:18` 断言**不携 type** 的合法记录正常拼 URL（不再是给不可达分支服务的测试）。修前红 B09（恢复 type 判定）复现为 RED | 无（已闭合） |

## 非阻断观察

1. **`padding:5px 10px`（`ReviewItem.vue:372`）维持 r2 原值，非回归。** 二审 §3 已把它列为「唯一未直接对上的完整声明值」并明确「5px/10px 分量本身有来源，**不计新增刻度阻断**」；我复 grep 冻结原件 66 行确认 `padding:5px 44px 5px 10px` 在册，代码注释亦标明「取其 5px/10px 分量」。属简写取分量、非自造刻度，与二审一致判为非阻断。建议后续如需完全对字，可将该面取值直接引用原件声明，但不构成阻断。
2. **矩阵收口是主控批次 gate，不在本轮代码审核判据内，且我未把它当作已通过。** 我核了工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`：555 行数据（536 G-CAND + 19 SUP/REQ），`实现位置/实际证据/状态` 三列 **0 空缺**（三项齐全）；但 `状态` 列仅 40 行 `已实现/已验收`、515 行 `未设计/未实现/未验收`，即**尚未逐行勾满**。二审 §5 明言「矩阵勾选不计本轮判据」，本轮必核 1—12 亦不含矩阵逐行回查；AGENTS.md 收口判据把「536 行逐行勾满」定为**批次收口的主控 gate**，与代码两审分离。四支覆盖性校验（`verify-schedule 55项/1120条/后发19`、`verify-batch-table B03`）PASS。诚实结论：M4 代码功能完整；矩阵逐行勾满仍待主控在批次收口办理，本轮不代其宣布收口。
3. **B07 e2e 只覆盖「网络拒绝」一种失败态。** 代码层四条链与 `decide()` 的单一 `.catch` 同时覆盖 `res.json()` 解析失败（已读码确认），但 e2e 仅用 `route.abort('connectionrefused')`。非阻断，建议后续补一条 JSON 解析失败用例。
4. **`playwright.config.js` 端口 3199→15199 属环境修正，非产品逻辑。** 3199 落本机动态端口段（`netsh int ipv4 show dynamicport tcp` = 1024–15000）被出网连接抢占致 EACCES；本轮 e2e 36 passed 在 15199 上实跑通过，修正有效。
5. **修前红复现范围说明。** 按要求「至少抽 3 条」，我用仓外副本临时移除法复现了 **4 条**（B01/B03/B05/B09，全部 `baseline GREEN→after-revert RED`）。其余 5 条（B02/B04/B06/B07/B08）未逐一走临时移除法，但均以「自己读码 + 自构内存场景 + 全量绿测 + 对应 e2e 在 36 passed 内」闭合，不等同于未核。
6. 我的复现驱动（`driver.mjs`）首跑曾因两处**取证脚本自身**缺陷误报 NO（TAP `# pass` 正则不匹配 Node spec reporter 的 `ℹ pass`；`execSync` 走 cmd.exe 找不到 `node`）。两处均为我的仓外工具问题、与产品无关，改用 `ℹ pass/fail` 正则与 `process.execPath` 后 4 条全部 `YES`。如实记录以免「NO」被误读为产品信号。

## 必核 1—12 逐项核对表

| 必核 | 我自己实跑 / 读码 | 实跑条数 | 抽核条数 | 不成立条数 |
|---|---|---|---|---|
| 1 B01 | 读 `applyConfirm`/`KIND_PARAMS`/`buildPayload`/`locateById`；自构 `myconstruct2.mjs` B01；6-kind 空确认扫描 `_b01all.mjs` | 2 自构脚本 + 6 kind | 6 | 0 |
| 2 B02 | 读快照 Map/撤销循环/`repair_executed_not_undoable`/`repairExecuted`；自构 relink-undo + 已执行修复 409 | 2 自构场景 | 2 | 0 |
| 3 B03 | 读 `applyDecision` transaction + `withTransaction` savepoint；**自构 `RAISE(ABORT,'audit_failure')` 注入**（`myconstruct.mjs`）+ 对照组；修前红 B03 复现 | 1 自构注入 + 1 修前红 | 2 | 0 |
| 4 B04 | 读 `assertNotGated` 与四条 kind 分支；自构 `myconstruct2.mjs` B04 四路径 | 1 自构脚本（4 路径） | 4 | 0 |
| 5 B05 | 读 export/import 契约 + routes #9；**自构往返**（`myconstruct.mjs`）；修前红 B05 复现 | 1 自构往返 + 1 修前红 | 2 | 0 |
| 6 B06 | 读 `EvidencePanel.vue` 预览块/`repairPlan` computed/`review.js:310-316`；e2e 497/G518 | 1 代码面 + 1 e2e（在 36 内） | 全字段 | 0 |
| 7 B07 | 读 4 链 + `decide()` 共 5 处 `.catch`；grep 重放/循环；e2e 网络失败 | 1 代码面（5 链）+ 1 e2e | 5 | 0 |
| 8 B08 | 读 `theme.js`/`tokens.json`/三 Vue 暗色块；grep 冻结 66 行溯源；e2e 493/514 | 1 代码面 + 1 e2e | 逐值溯源 | 0 |
| 9 B09 | 读 `source-links.js`/单测；修前红 B09 复现 | 1 代码面 + 1 修前红 | 1 | 0 |
| 10 结构四条 | `grep gatePid\|CONFLICT_GATED_KINDS src`（NONE）、`https?:// src/web`（NONE）、`find fix/compat/patch/legacy/shim`（无）、严格 `.skip/.only/todo`（0）；单一权威链/URL 唯一 `WORK_URL`/`repairExecuted` 共用/导出导入同契约 | 6 类扫描 | 4 项 | 0 |
| 11 测试真实性 | `node --test` 全量 ×3；`npx playwright test`；临时移除法修前红 ×4 | 3+1+4 次 | 4（要求≥3） | 0 |
| 12 四支校验 | `verify-batch-plan`/`verify-schedule`/`verify-batch-table B03`/`verify-readers` 各 1 次 | 4 支 | 4 | 0 |

**合计：** 必核 12 项全部实跑；修前红抽核 4 条全部复现（≥3）；不成立 0 条；0 阻断。

## 我实跑的测试与校验器输出摘要

**全量单元+集成测试 3 次**（`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`）：
```
run 1: ℹ tests 364 / ℹ pass 364 / ℹ fail 0 / ℹ skipped 0 / ℹ todo 0 / exit 0 (6230ms)
run 2: ℹ tests 364 / ℹ pass 364 / ℹ fail 0 / ℹ skipped 0 / ℹ todo 0 / exit 0 (5791ms)
run 3: ℹ tests 364 / ℹ pass 364 / ℹ fail 0 / ℹ skipped 0 / ℹ todo 0 / exit 0 (5569ms)
```
（与整改报告 §3「364/364 ×3」一致。）

**Playwright 全量 e2e**：`36 passed (15.8s) / exit 0`。其中含二审点名缺失、本轮新增的 7 条 M4 用例：空确认拒绝(UI)、真实参数提交(UI)、深链定位与筛选协调、批准预览、网络失败反馈、明暗成对、导出导入 round-trip。（与整改报告 §3「36 passed」一致。）

**「修前红」临时移除法（仓外副本 `D:/tmp/r3-redcheck`，4/4 复现）**：
```
B01 (去 missing_main_artist): baseline GREEN pass=1 fail=0 → after-revert RED pass=0 fail=1  YES
B03 (去 transaction 包裹):    baseline GREEN pass=1 fail=0 → after-revert RED pass=0 fail=1  YES
B05 (改回数组导入契约):        baseline GREEN pass=1 fail=0 → after-revert RED pass=0 fail=1  YES
B09 (恢复 type 重复判定):      baseline GREEN pass=1 fail=0 → after-revert RED pass=0 fail=1  YES
```

**自构内存场景（均 PASS，见上「阻断清单」逐条）**：`myconstruct.mjs`（B03 自建触发器注入 + 对照组；B05 导出导入往返）、`myconstruct2.mjs`（B01 空确认/真实参数、B02 relink 撤销 + 已执行修复 409、B04 四路径）、`_b01all.mjs`（6-kind 空确认全 400）。

**四支结构校验末行（本轮自跑，exit 0）**：
```
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B03
PASS ZERO-READER keys=443
```

**补充扫描**：`gatePid|CONFLICT_GATED_KINDS`→NONE；`https?://` in `src/web`→NONE；fix/compat/patch/legacy/shim 文件→无；严格 `.skip/.only/todo`→0（此前宽口径 `\.skip` 命中的 5 处均为 `.skipped` 属性断言，非测试修饰）。`src/server` 零外部 import（`node:sqlite` 内置），故仓外副本无需 node_modules 即可跑。

## 五项表态（第 2—5 项逐条）

- **模块化**：成立。B01—B05/B09 落在领域层 `review.js`/`source-links.js`，我的自构场景全部纯域层或经真实 HTTP 端点、不引入 UI；UI 仅 `fetch` 调公开面。
- **禁止补丁套补丁**：成立。未新建任何文件；旧 `gatePid`/`CONFLICT_GATED_KINDS` 删除净、闸门口径只剩 `assertNotGated` 一条链；`repairExecuted` 单一谓词两处共用；导出/导入统一同一文件契约，无覆写/旁路/兼容层。
- **禁止给不存在的东西加判定**：成立。B09 删除对调用契约已保证 type 的重复校验；`missing_main_artist`/`missing_artist`/`missing_account` 只在系统边界（HTTP 入参）校验；6-kind 空确认扫描无不可达分支漏判；`canUndo`/`canRepair` 不暴露服务端必 409 的入口。
- **必须留下良好的修改空间**：成立。快照 Map 单一表示（一处捕获、一处恢复）；`applyConfirm` 在既有 kind 分派结构内增删；预览清单取自服务端同一份 `repair_plan`，UI 不另算（无第二份事实）；新增 kind 参数面只需扩 `KIND_PARAMS`/`buildPayload` 一处。小改动不牵涉多文件。

五项同时成立，且 9 项功能阻断逐条闭合，故判 **PASS**。
