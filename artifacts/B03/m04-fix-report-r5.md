# M4 施工代码 r5 整改报告（二审 r3：B05、B07）

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的原始 grill 勾选表行全部勾满（实现位置／实际证据／状态三项齐全且可回查）；后发裁决 SUP-01…15、REQ-D019-1…4 与 G 行同为收口判据。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本轮只闭合二审 r3 的 **B05、B07**；B06、N01 与已闭合的 B01—B04、B08、B09 未触碰（§3）。

## §0 开工核验

- 时刻：2026-11-09T08:41:58+08:00。
- 六个待改候选文件开工前 SHA256（与 r4 报告 §4 / 二审 r3 §三 实算逐字节一致，即二审所审字节原样开工）：

```text
70b4685ebcb34a44b716f2c78b9c913aa6185254a5b3f9fb1c5ee798d966deaa  src/server/attribution/review.js
220c2f4d106281c4ebf7bf56a3ad549652e2e453a7223576dee9a6e371dc856a  src/web/review/ReviewWorkbench.vue
16d145c232163350198a4285faa2730ef9bd5726480bda8b8b9bc969a8314e47  src/web/review/ReviewItem.vue
a4351e1efa9a76528790aaf0733c0f1441e746399c50939f1111cf209507c600  src/web/review/EvidencePanel.vue
7b14736da6c2c59958fecf22074e31ce535e5e9ef03a9482314f39a4ace034b7  tests/integration/attribution/records-io.test.js
2301d2224ac30a67547734a81eb5be43800b2b08b42bdac5fef00b1fcb2a3697  tests/e2e/review-workbench.spec.js
```

## §1 B05 闭合：导入历史证据一律只进参考条目，不进当前执行判定

**改法（唯一权威，无下游过滤、无事后迁移）**：`importRecords` 对**任何**记录（新建与已存在同一分支、同一表示）的来源证据一律只写 `import_reference.sourceEvidence`；`createItem` 不再携带导入证据。历史 `repair_execution`/`repair_plan` 因此不进入当前证据流，`repairExecuted`（`review.js` 撤销判定与 `repairApproval.read` 共用的同一谓词）与 `latestRepairPlan` 不可能再命中历史回执——消费点 `review.js:406/:423/:351` **零改动**，堵在唯一入口而不是每个消费点。

- 落点：`src/server/attribution/review.js:503-518`（`createItem` 去掉 `evidence`；`reference.sourceEvidence` 对新建/合并恒写）。
- 测试口径修正：`tests/integration/attribution/records-io.test.js`「492/498 导入历史决策与来源证据/备注作为追溯参考」原 `:95` 断言历史 coop 证据在顶层（固化错口径）→ 改为断言「当前证据流不含 coop + 参考条目 `sourceEvidence` 内可取回」；二次导回断言同步修正为分层语义（上一轮参考作为来源证据原文进本轮 `sourceEvidence`，同一规则、无特例），历史决策链不丢失。
- **新增用例**：`492/497 导入历史回执不进当前证据流：新批准可读、撤销不受历史 repair_execution 串用`（`records-io.test.js:178-218`）。复现路径＝导入含 `repair_plan` + `repair_execution(decisionId=1, applied=1)` 的历史 file_repair → 新库对导入事项追加新清单并批准，新决定 ID 恰为 1（与历史回执同号，碰撞前提由断言 `decision.id === 1` 锁定）→ `repairApproval.read(1)` 返回 `{decisionId:1}`（不再 `repair_already_executed`）→ `POST /undo` 返回 `restored:true`（不再 `repair_executed_not_undoable`）。

**行为证据（可复跑）**：

改前（临时还原 r4 导入分支，同一测试文件）：

```text
✖ 492/498 导入历史决策与来源证据/备注作为追溯参考：…  AssertionError: actual: true, expected: false（历史 coop 仍在顶层）
✖ 492/497 导入历史回执不进当前证据流：…              AssertionError: actual: true, expected: false（历史回执仍进当前证据流）
ℹ tests 6 / ℹ pass 4 / ℹ fail 2
```

改后（同一文件）：

```text
✔ 492/498 导入历史决策与来源证据/备注作为追溯参考：再次导出可取回，不伪造成当前结论
✔ 492/498 同键合并保留被导入来源的原始证据与备注原文，不覆盖当前状态
✔ 492/497 导入历史回执不进当前证据流：新批准可读、撤销不受历史 repair_execution 串用
ℹ tests 6 / ℹ pass 6 / ℹ fail 0
```

## §2 B07 闭合：导入按阶段分开反馈；「结果未知」抽到唯一处共用

**改法**：

1. **唯一表示**：新建 `src/web/review/feedback.js`，`UNKNOWN_RESULT` 一处定义；`ReviewItem.vue`、`EvidencePanel.vue`、`ReviewWorkbench.vue` 三组件一律 import 共用（EvidencePanel 原第二变体「操作结果未知…」并入同一常量）。新增结构断言 `tests/unit/web/review-feedback.test.js`：`feedback.js` 恰一处定义、三组件 import 共用、无本地 `const UNKNOWN_RESULT =` 第二份（同型先例：repair-flow.test.js「执行面只信批准记录」静态断言）。
2. **导入四条通路分开**（`ReviewWorkbench.vue` `importFile` `:196-241`，`sent` 标记区分「本地阶段」与「已发出」）：
   - ① 读文件失败或本地 JSON 不合法（请求未发出）→ `导入未提交：文件读取失败或不是合法 JSON。`——如实本地错误、明确未提交；
   - ② 请求已发出但网络失败或响应不可解析（`res.json()` 抛错落 `.catch`，`sent===true`）→ `UNKNOWN_RESULT`（feedback.js 同一文案）＋ `needsVerify=true`，模板出现「刷新核对」按钮（`data-testid=review-import-verify-refresh`，`verifyImport()`＝`reload()` 只读重取，不重放导入）；
   - ③ 服务端明确拒绝（`!res.ok || result.error`）→ `导入失败（<error 原文>）`——保留现行为；
   - ④ 成功 → `导入完成：新增 N 条、并入 M 条（已存在不覆盖）。`——保留现行为。
3. **e2e 静态补**（`tests/e2e/review-workbench.spec.js:349-377`，按硬约束未跑 Playwright）：新增用例 `492/513 坏响应导入（UI）`——`route.fetch()` 真实送达后替换坏响应 → 断言反馈含「结果未知」、不含「导入失败」「未送达」、刷新核对入口可见 → unroute 后点击刷新核对 → 断言种子记录卡片可见且未知提示清除（只读重取，不重放）。

**行为证据**：

改前＝二审 r3 独立复现（`m04-code-second-review-r3.md` §B07，逐字）：请求替身先真实提交导入事务再令响应解析失败 → `persisted: true` 而界面报 `导入失败（文件不是合法 JSON，或请求未送达）。`；且三组件各持一份未知文案变体（`ReviewItem.vue:146` 与 `EvidencePanel.vue:75` 两串不同）。本轮结构断言对 r4 字节同样失败：

```text
✖ B07 未知结果文案唯一定义：feedback.js 一处定义，三组件 import 共用、不本地复制
  AssertionError: ReviewItem.vue 经唯一模块共用文案  actual: false, expected: true
ℹ tests 1 / ℹ pass 0 / ℹ fail 1
```

改后（同一测试）：

```text
✔ B07 未知结果文案唯一定义：feedback.js 一处定义，三组件 import 共用、不本地复制
ℹ tests 1 / ℹ pass 1 / ℹ fail 0
```

（注：EvidencePanel 原文案「操作结果未知…」并入共享常量后，既有 e2e「坏响应反馈」的 `toContainText('结果未知')` 断言语义不变；卡片四条写链与 AI 闸门行为零改动，仅文案来源收口。）

## §3 未回退核对（B01—B04、B06、B08、B09）

全量套件（370 用例）中同名用例全部 ✔（终态一次运行原文）：

| 条目 | 用例（✔） |
|---|---|
| B01 | `473/496 空确认拒绝：缺少实际确认对象（主作者）不得虚假结项，未知保持待核`；`473/494 空确认拒绝（单元面）：无主作者的 confirm 不得虚假结项` |
| B02 | `482/492 撤销恢复完整作用范围：relink 目标 PID 的快照一并恢复` |
| B03 | `492/493 结论统一事务：审计写失败 → 归属与状态一并回滚，无部分提交` |
| B04 | `495/482 闸门覆盖实际受影响目标：relink 目标 PID 存在 open 冲突即拒绝`；`488/495 人工解除不被闸门阻断：open 冲突下 unlink 直接执行（G509）`；`495 人工裁决关闭：source_conflict confirm 解除冲突、闸门恢复`；`496/495 人工指定唯一社团＝合法裁决：不被闸门阻断且解除对应 source_conflict` |
| B06 | `497/G518 批准绑定用户所见清单摘要：清单更新后旧摘要批准 → 409 plan_mismatch，按刷新后摘要批准成功`（B06 消费点零改动；导入修复反而消除「历史清单充当 repairPlan」的旧串用源） |
| B08 | e2e `493/514 明暗成对（UI）` 用例代码未动（本轮禁跑 Playwright）；`theme.js`/`tokens.json` 未触碰 |
| B09 | `493 sourceHref：y/p/d 三键按冻结原件模板拼真实作品页`；`493 sourceHref：平台不在册、缺 sourceWorkId → undefined（不可用，不拼假链接）` |
| N01 | `479/495 归档目标与社团作品视图共用唯一可信社团归属谓词：open 冲突时同输入同输出` |

字节核对：`ownership.js`、`repair-flow.test.js`、`library/routes.test.js`、`ownership.test.js` SHA256 与 r4 报告值逐字节一致（f44659a3…/975751a8…/0cf0c6a8…/429e8aa5…）。

## §4 改动清单 + SHA256（全文）

```text
842ac2a5a8261a439b058dd98d7a34e27d0395523adccfb703739015861b360a  src/server/attribution/review.js
bfe1cf3af2cb3999965bf321d92d52897495dda84846815d1da1cd6ef91a66f6  src/web/review/feedback.js（新建，唯一文案定义）
a901e90877b105479f1ff308a73fb19f419875389834effc3f4e523aab381942  src/web/review/ReviewWorkbench.vue
bc6bf78b4e660372df2e10b50adad65d6a4be3317d96d11246970e5c5a8c8c40  src/web/review/ReviewItem.vue
bc162756a4cffae03189a9233f35002275fa2596e6c19dfc1676654e82b1a0dd  src/web/review/EvidencePanel.vue
99bd4f3e7d48f5af8286cad52021ac3b4f171de585795f8b6328583b447ccd83  tests/integration/attribution/records-io.test.js
2f903f0a73916bc6257f124f060e4e67bfdb570ff6eedc92298d701da35b70f4  tests/unit/web/review-feedback.test.js（新建，单一表示结构断言）
1acb03469bd8d0f837f59653605419514e920b53717af535065c2194b310a2b7  tests/e2e/review-workbench.spec.js
```

其余 r4 候选文件字节未动（§3）。改前字节曾临时还原取证（§1/§2 改前输出），取证后经备份原样恢复并复核哈希。

## §5 自验输出

`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` 连跑 3 次：

```text
run 1: ℹ tests 370 / ℹ pass 370 / ℹ fail 0
run 2: ℹ tests 370 / ℹ pass 370 / ℹ fail 0
run 3: ℹ tests 370 / ℹ pass 370 / ℹ fail 0
```

（370 = r4 的 368 + 本轮新增 2：records-io 历史回执用例、review-feedback 结构断言。无 `.skip/.only/.todo`；断言均为可失败行为/结构断言。）

```text
node tools/verify-batch-plan.mjs     → PASS V1–V7
node tools/verify-schedule.mjs       → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03
node tools/verify-readers.mjs        → PASS ZERO-READER keys=443
```

e2e 按硬约束仅静态判读，未运行 Playwright、未构建。

## §6 五项表态（逐条自证第 2—5 项）

- **功能完整**：B05、B07 逐条闭合，各带改前 FAIL → 改后 PASS 的同一测试（§1/§2）；370/370 ×3、四支结构校验 PASS。勾选表不在本轮代码判据内，未宣称收口。
- **模块化（不违反）**：B05 修法全在领域层 `review.js` 导入函数内，新用例经真实 HTTP 端点在内存/临时库复现，不经 UI；B07 文案常量在 web 层内共享，未新增 web→领域或领域→web 的依赖边。
- **禁止补丁套补丁（不违反）**：B05 堵在导入唯一入口，消费点（`repairExecuted`/`repairApproval.read`/`undoDecision`）零改动，未加任何「跳过 import_reference」下游过滤、未保留 createItem 带证据再迁移；B07 未加兼容层——旧的一揽子 catch 被按真实阶段拆开，不是在外面包新判断。
- **禁止给不存在的东西加判定（不违反）**：`import_reference.sourceEvidence` 恒写是导入端点边界的真实不变量（G-CAND-513/519 追溯参考语义），不是对内部已保证条件的重复校验；本地 `JSON.parse` 是「未发请求 vs 已发请求」阶段区分的必要判定，不是对服务端校验的重复（两者失败语义不同：未提交 vs 服务端拒绝）；`review-feedback.test.js` 结构断言有真实守护对象（三组件共用唯一文案，派单明示要求），且仓库已有同型先例。
- **必须留下良好的修改空间（不违反）**：**历史事实只有一种表示**——导入的来源证据（含历史回执、旧清单、coop 等）无论新建/合并一律只存在于 `import_reference.sourceEvidence`，一条规则、无 kind 特例、无分层例外；**未知结果只有一处定义**——`UNKNOWN_RESULT` 仅在 `feedback.js` 定义一次，三条写链 + AI 闸门 + 导入共用，新增写链只需 import。新增导入记录类型、新增写操作组件都不需要再复制文案或判定。

## §7 未决与移交

1. e2e 新用例为静态断言，按硬约束未跑 Playwright；运行验证移交后续 gate（一审/二审如需运行证据，可独立执行）。
2. EvidencePanel 二审非阻断观察（`#5f6368` 辅助文字暗色覆盖）本轮未动，维持原判（非阻断）。
3. `repairApproval.read` 的 `plan_changed`/`repair_already_executed` 等消费点零改动，B02/B04 语义不受导入修复影响（§3 同名用例 PASS 为证）。
4. 候选字节变更属内容层：按重审触发线须回一审（锁定会话 resume）→ PASS 且候选一致才送二审。
