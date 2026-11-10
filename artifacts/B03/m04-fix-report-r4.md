# M4 施工 · 二审 r2 四条阻断整改（第 4 轮）报告

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的原始 grill 勾选表行全部勾满（实现位置／实际证据／状态三项齐全且可回查）；后发裁决 SUP-01…15、REQ-D019-1…4 与 G 行同为收口判据。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本轮只闭合二审 r2 的 **B05／B06／B07／N01**；r1 的 B01/B02/B03/B04/B08/B09 未回退（§2 逐条列出仍 PASS 的用例名）。

## 0. 范围、取证方式与真实偏差

- 改动面：5 个产品文件 + 5 个测试文件（§4 全量 SHA256）。未触碰 `artifacts/B03/fill.json`、`artifacts/acceptance/`、`ledger/`、`tools/`，未新建任何 fix/兼容/补丁文件；所有修法落回既有职责（导入导出、核准载荷、ownership 谓词、既有组件）。
- 取证方式：每条先写失败测试，**改前**跑一次记录 FAIL 末行，**改后**同一测试 PASS；B07 另跑 e2e（真实浏览器 + 真实服务）。
- 主控核实的三点与代码一致，均按实整改：B05 新建路径（`review.js:501` 原文）确实整包丢弃 `decisionsByItem`；B06 服务端 `applyConfirm` 与面板两端都各自「取最后一条 repair_plan」；B07 `:232 await res.json()` 的解析失败与网络拒绝落进同一 `.catch`。
- **真实偏差两处，如实记录**：
  1. 既有 e2e「485/491/492 网络失败反馈」原断言 `toContainText('未送达')`。该文案本身即 B07 缺陷（把未知结果说成未提交），本轮把断言改为 `结果未知` + 刷新核对入口可见；用例其余语义（编辑保留、不自动重放、状态不变）原样保留。这是测试契约的**前提变更**，不是为了让实现迁就测试。
  2. 首次取证连跑 3 次时第 3 次出现 1 个偶发失败（当次未保存用例名，未能在后续复现）；此后连续 22 次全绿，最终按要求连跑 3 次全绿（§3）。未发现与本次改动相关的稳定失败，但仍如实登记。

## 1. 四条逐条（问题 → 改法 → 落点 → 行为证据）

### B05 导入历史决策与来源证据/备注作为追溯参考，再次导出可取回

- **问题**：`importRecords` 新建路径只拿 `record.evidence`，历史结论整包丢弃；合并路径只写 `importedDecisions`，来源记录的原始 evidence/备注原文丢失。导入 7 条历史后再次导出，既无参考证据也无法追溯。
- **改法（落回导入/导出既有职责，无外层转换文件）**：
  - 新建与合并且为**同一条** `appendEvidence` 参考写入：`{type:'import_reference', importedDecisions, sourceNote, at}`；`importedDecisions` 为该 `record.id` 对应文件内历史决策**整行**（含 payload/before/at），不作当前结论、不复活旧状态。
  - 新记录：`record.evidence` 随建单保存（记录自身内容），状态一律 `open` 重新核实；已存在记录：状态/备注/证据不被覆盖，来源证据原文只进参考条目（`reference.sourceEvidence`）。来源备注原文恒进参考（`sourceNote`）。
  - 导出面不变（`items/decisions/proposals`）：参考随 `items.evidence` 原样导出，`decisions` 仍只含当前真实决策（不伪造）。
- **落点**：`src/server/attribution/review.js:477-524`（参考条目 `:508-516`；新/合并同一 `appendEvidence` `:516`）。
- **改前 FAIL**（`node --test tests/integration/attribution/records-io.test.js`）：
  ```
  ℹ fail 2
  ✖ 492/498 导入历史决策与来源证据/备注作为追溯参考：再次导出可取回，不伪造成当前结论
  ✖ 492/498 同键合并保留被导入来源的原始证据与备注原文，不覆盖当前状态
  TypeError: Cannot read properties of undefined (reading 'importedDecisions')
  AssertionError: actual: undefined / expected: '导入备注原文'
  ```
- **改后 PASS**（同一文件）：
  ```
  ✔ 492/498 导入历史决策与来源证据/备注作为追溯参考：再次导出可取回，不伪造成当前结论
  ✔ 492/498 同键合并保留被导入来源的原始证据与备注原文，不覆盖当前状态
  ℹ tests 5 / ℹ pass 5 / ℹ fail 0
  ```
  实测语义：导入 7 条历史 → 导出 `items.evidence.import_reference.importedDecisions.length=7`，`decisions.length=0`；该导出文件再导入空库，同一参考仍可取回（断言 `some(import_reference.importedDecisions.length===7)`）。

### B06 核准载荷绑定用户实际所见清单，面板展示摘要，不一致显式拒绝

- **问题**：面板与批准动作各自「取最新 repair_plan」，用户停在旧清单页面批准时，服务端静默按新清单执行，界面无「所见 ≠ 所批」的提示。
- **改法**：
  - 服务端把「当前清单＝最后一条 repair_plan + sha256 摘要」收成**唯一选取点** `latestRepairPlan(item)`；`listView` 读面派生 `item.repairPlan = {plan, digest}`（界面只渲染，不重算、不另算哈希）。
  - 批准分支校验载荷 `payload.planDigest` 与当前清单摘要一致，不一致 → `409 plan_mismatch`（不 fallback、不静默替换）；决策 payload 的 `plan/planDigest` 由服务端权威值写入（封印与 `repairApproval.read` 的复核同源）。
  - 面板新增「清单摘要：<digest>」直陈；`ReviewItem.buildPayload()` 对 `file_repair` 回传同一界面摘要。
- **落点**：`review.js:36-42`（`latestRepairPlan`）、`:314-325`（校验）、`:445-450`（读面派生）；`EvidencePanel.vue:29-35`、`:92-95`；`ReviewItem.vue:208-214`。
- **改前 FAIL**（`node --test tests/integration/attribution/repair-flow.test.js`）：
  ```
  ℹ fail 1
  ✖ 497/G518 批准绑定用户所见清单摘要：清单更新后旧摘要批准 → 409 plan_mismatch，按刷新后摘要批准成功
  ```
- **改后 PASS**：
  ```
  ✔ 497/G518 批准绑定用户所见清单摘要：清单更新后旧摘要批准 → 409 plan_mismatch，按刷新后摘要批准成功
  ℹ tests 8 / ℹ pass 8 / ℹ fail 0
  ```
  实测：清单 A 摘要批准被拒（`409 plan_mismatch`，事项仍 `open`、决策数 0），按刷新后的清单 B 摘要批准成功且决策封印为 B；e2e 批准预览用例新增摘要可见断言并按界面摘要真实批准成功（`结论已保存` / `已解决`）。

### B07 响应丢失只报「结果未知」，提供刷新核对，不自动重放

- **问题**：`.catch` 同时接住网络拒绝与 `res.json()` 解析失败，文案却断言「结论未保存／备注未保存／撤销未执行／闸门未执行／执行未确认」，与服务端已提交的事实相反。
- **改法**：四条写链与 AI 闸门统一改为 `UNKNOWN_RESULT`＝「提交结果未知（网络失败或响应无法解析），可能已生效；请刷新核对。」；卡片出现未知结果时显示「刷新核对」按钮（`emit('refresh')` → 工作台 `reload()`，只是读面重取，不重放写请求）；HTTP 非成功仍走原文透传（真实失败语义不变）。
- **落点**：`ReviewItem.vue:108-119`（按钮）、`:146`（文案常量）、`:203-207`（`say` 三参）、`:258/:277/:293/:309`（四条链）、`:236-239`（注释）；`EvidencePanel.vue:75`、`:119-135`；`ReviewWorkbench.vue:39-46`（`@refresh`）。
- **改前 FAIL**（`npx playwright test -g "坏响应"`）：请求真实送达服务端并已 `resolved`，界面却是
  ```
  操作未送达（网络失败或响应无法解析），结论未保存。
  1 failed
  ```
- **改后 PASS**：同一用例 `1 passed`；全量 e2e `37 passed`。断言链：坏响应 → 反馈含「结果未知」且**不含**「未保存」→ 点「刷新核对」→ 界面按列表真实状态显示「已解决」。

### N01 可信社团归属冲突谓词唯一化（归档目标 / 画师视图 / 受理边界）

- **问题**：`resolveArchiveTarget` 只查社团归属与名称，`societyWorksForArtist` 额外排除 open `source_conflict`；同一持久事实得出「进目标目录」与「排除作品」两个相反结论，受理边界还写了第三份等价判定。
- **改法**：在 `ownership.js` 增设唯一谓词 `trustedSocietyAttribution(attributionRepo, attribution)`＝「有社团归属且无 open source_conflict」；归档目标、画师视图、`review.receiveItem` 受理边界三处全部调用它，删除各自的冲突判断。
- **落点**：`ownership.js:102-108`（谓词）、`:112-124`（归档目标）、`:126-139`（画师视图）；`review.js:93-99`（受理边界）。
- **改前 FAIL**（`node --test tests/unit/attribution/ownership.test.js`）：
  ```
  ℹ fail 1
  ✖ 479/495 归档目标与社团作品视图共用唯一可信社团归属谓词：open 冲突时同输入同输出
  ```
- **改后 PASS**：
  ```
  ✔ 479/495 归档目标与社团作品视图共用唯一可信社团归属谓词：open 冲突时同输入同输出
  ℹ tests 9 / ℹ pass 9 / ℹ fail 0
  ```
  断言：无冲突时两处同为可信（`archive target=社团`、视图含该作品）；同一作品出现 open 冲突后两处同为不可信（`undecided`、视图空）；受理边界在冲突存在时不再误判「可信社团归属」，冲突经人工裁决关闭后两处同时恢复；无冲突对照组仍按 `trusted_society_attribution` 拒绝（谓词未被放宽）。

## 2. 上轮已闭合 6 条未回退（同一次 `node --test` 全量中的实证）

| 条目 | 用例（本轮输出 ✔） |
|---|---|
| B01 | `✔ 473/496 空确认拒绝：缺少实际确认对象（主作者）不得虚假结项，未知保持待核`；`✔ 473/494 空确认拒绝（单元面）：无主作者的 confirm 不得虚假结项` |
| B02 | `✔ 482/492 撤销恢复完整作用范围：relink 目标 PID 的快照一并恢复` |
| B03 | `✔ 492/493 结论统一事务：审计写失败 → 归属与状态一并回滚，无部分提交` |
| B04 | `✔ 495/482 闸门覆盖实际受影响目标：relink 目标 PID 存在 open 冲突即拒绝`；`✔ 488/495 人工解除不被闸门阻断：open 冲突下 unlink 直接执行（G509）`；`✔ 495 人工裁决关闭：source_conflict confirm 解除冲突、闸门恢复`；`✔ 496/495 人工指定唯一社团＝合法裁决：不被闸门阻断且解除对应 source_conflict` |
| B08 | e2e `493/514 明暗成对（UI）：dark 主题下卡片底/文字成对适配，白底白字不复现`（含于 37 passed） |
| B09 | `✔ 493 sourceHref：平台不在册、缺 sourceWorkId → undefined（不可用，不拼假链接）`；`✔ 493 sourceHref：y/p/d 三键按冻结原件模板拼真实作品页` |

## 3. 测试与校验（末行原文）

`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` 连跑 3 次：

```text
run 1: ℹ tests 368 ℹ pass 368 ℹ fail 0
run 2: ℹ tests 368 ℹ pass 368 ℹ fail 0
run 3: ℹ tests 368 ℹ pass 368 ℹ fail 0
```

（368 = 既有 364 + 本轮 4 条新用例：B05×2、B06×1、N01×1。）

```text
node tools/verify-readers.mjs → PASS ZERO-READER keys=443
npx playwright test          → 37 passed (15.9s)   # 既有 36 + B07 坏响应 1
```

（关于首次取证跑的第 3 次偶发失败见 §0 真实偏差 2；上列三次为最终候选字节上的连跑结果。）

## 4. 候选文件 SHA256（全量改动清单）

```text
70b4685ebcb34a44b716f2c78b9c913aa6185254a5b3f9fb1c5ee798d966deaa  src/server/attribution/review.js
f44659a3d7802de22eabf9b323a84206d8fbfd9edeb3a7e7426273e15a0b5f67  src/server/attribution/ownership.js
a4351e1efa9a76528790aaf0733c0f1441e746399c50939f1111cf209507c600  src/web/review/EvidencePanel.vue
16d145c232163350198a4285faa2730ef9bd5726480bda8b8b9bc969a8314e47  src/web/review/ReviewItem.vue
220c2f4d106281c4ebf7bf56a3ad549652e2e453a7223576dee9a6e371dc856a  src/web/review/ReviewWorkbench.vue
7b14736da6c2c59958fecf22074e31ce535e5e9ef03a9482314f39a4ace034b7  tests/integration/attribution/records-io.test.js
975751a8db5d8c397ae7f2121a5ca79ad66221de4bb55d037e7495d8c1571e65  tests/integration/attribution/repair-flow.test.js
0cf0c6a8f0be9a0cd030940459fa507dbd32f773a5d370756f60ac1c952d7a9a  tests/integration/library/routes.test.js
429e8aa5fbe8e0c2489dafa59a2fc84818d979e9be49d6c64b2797be1adc137e  tests/unit/attribution/ownership.test.js
2301d2224ac30a67547734a81eb5be43800b2b08b42bdac5fef00b1fcb2a3697  tests/e2e/review-workbench.spec.js
```

`dist/web/assets/index-*.js|css` 由 `npx vite build` 重新生成（e2e 前置构建产物，非候选源码）。

## 5. 五项自证（第 2—5 项逐条说明「为什么不违反」）

- **功能完整**：四条阻断逐条闭合，且每条都有「改前 FAIL → 改后 PASS」的同一测试（§1）；B05 的 7 条历史、B06 的清单 A→B 错配、B07 的已提交/坏响应、N01 的同输入同输出均为可复跑行为断言。368/368 ×3、37 e2e、ZERO-READER PASS。本批 536 行勾选表与后发 19 行仍由主控在批次 gate 办理，本轮按硬约束不改 `fill.json`/矩阵，也未宣称收口。
- **模块化**：全部行为修法落在领域层 `review.js`/`ownership.js`，新增用例均可不经 UI（单元/集成，内存或临时库）复现；UI 只经 `/api/…` 公开面读写，领域文件未新增对 web 的依赖，未新增跨域 import 边。
- **禁止补丁套补丁**：未新建文件、未加兼容层或后置修缮；「最新清单 + 摘要」只有 `latestRepairPlan` 一处权威计算，读面与批准校验共用；「可信社团归属」只有 `trustedSocietyAttribution` 一处权威谓词，三处调用（含删除原有三份判定）；导入参考只有一条 `appendEvidence` 写入路径，建单/合并共用。
- **禁止给不存在的东西加判定**：`planDigest` 校验是 HTTP 边界的真实不变量（G518 的批准对象必须等同用户所见），不是对内部已保证条件的重复校验；`trustedSocietyAttribution` 有 3 个产品调用方；未新增无读者导出、未写不可达分支（`buildPayload` 的 `default` 仍是 source_conflict 等无参 kind 的真实分支）；`repairPlan` 读面字段由界面与测试真实消费。
- **必须留下良好的修改空间**：清单选取/摘要、冲突谓词、导入参考各自只有一个定义点，新增 kind 或新增清单来源只改一处；`say()`/`UNKNOWN_RESULT` 让四条写链共用同一未知结果文案；面板只渲染服务端派生值，不再自行挑「最后一条」，消除了原先 UI 与服务端各取一份的第二事实。
