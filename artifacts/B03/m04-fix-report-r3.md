# M4 施工 · 代码二审 FAIL 整改（第 3 轮）报告

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

二审报告：`artifacts/B03/m04-code-second-review-r1.md`（FAIL / 9 项阻断 B01—B09）。本轮逐条闭死如下。

## 1. 逐条闭合（注入什么 → 修前红 → 修后绿）

「修前红」取证方法：把本仓当前（修后）源码复制到仓外临时副本，在副本中**按块精准回退该条修法**（用 `// R2-REVERT` 注释标记）、用回退后的源码重新 `vite build` 后跑同一套测试；主工作区（修后）跑同一套测试为「修后绿」。取证后副本连同 node_modules 联接已删除。

### B01 工作台空确认虚假结项
- **修法落点**：`src/server/attribution/review.js` `applyConfirm` 开头 `if (!Number.isInteger(mainArtistId)) throw badRequest('missing_main_artist');`；account_ownership 增 `missing_artist`/`missing_account`。UI `src/web/review/ReviewItem.vue` 增 `KIND_PARAMS` 参数面（work/label/link/account/society），testid `review-param-main-artist` 等，`buildPayload()` 组装真实参数；错误原文 `未生效（missing_main_artist）` 透传。
- **注入**：删除 `missing_main_artist` 校验（R2-REVERT）。
- **修前红**：`tests/unit/attribution/review.test.js`「473/494 空确认拒绝（单元面）」、`tests/integration/attribution/decisions.test.js`「473/496 空确认拒绝：缺少实际确认对象（主作者）不得虚假结项，未知保持待核」失败（Error: 期望 400 missing_main_artist）；e2e「473/496 空确认拒绝（UI）」失败。
- **修后绿**：以上全过；e2e「473/496 真实参数提交（UI）：主作者+参与者确认 → resolved、归属建立」过。

### B02 撤销未恢复完整作用范围
- **修法落点**：`review.js` `applyConfirm` 快照改为 Map 去重数组 `before.ownership`（覆盖本次写入实际触碰的每个 pid，含 relink 的 `currentPid` 与 `correctPid`）；`undoDecision` 对每个快照 `restoreOwnershipSnapshot`，与 `conflictsClosed` 恢复、`markDecisionUndone`、undo 审计行同一事务。
- **注入**：`undoDecision` 改回只恢复 `before.ownership[0]`（R2-REVERT）。
- **修前红**：`tests/integration/attribution/decisions.test.js`「482/492 撤销恢复完整作用范围：relink 目标 PID 的快照一并恢复」失败（correctPid 侧归属未被还原）。
- **修后绿**：通过。

### B03 归属/状态/审计缺统一事务
- **修法落点**：`review.js` `applyDecision` confirm/other_note 全部业务写入与决策审计包进 `attributionRepo.transaction(() => …)`；事务提交成功后才 `changed()`。undo 恢复写入同构。
- **注入**：去掉 `attributionRepo.transaction` 包裹（R2-REVERT）。
- **修前红**：`tests/integration/attribution/decisions.test.js`「492/493 结论统一事务：审计写失败 → 归属与状态一并回滚，无部分提交」失败（`review_decision` 触发器注入 `RAISE(ABORT,'audit_failure')` 后，归属已写入、审计丢失——部分提交复现）。
- **修后绿**：通过（注入后整体回滚，无部分提交）。

### B04 冲突闸门可绕过 / 阻止合法人工修复
- **修法落点**：`review.js` 删除旧 `CONFLICT_GATED_KINDS`/`gatePid`，新增 `assertNotGated(attributionRepo, ...pids)` 覆盖全部实际受影响 pid（relink 查 `currentPid, correctPid`）；unlink/dispute 不拦（合法人工修复路径）；restore/confirm_artist/主作者确认仍拦；`source_conflict` confirm＝人工裁决关闭（G516 不永久挂起）；society 裁决后同 subject 的 open source_conflict 一并 resolved（G517）。
- **注入**：relink 闸门改回只查 `currentPid`（R2-REVERT）。
- **修前红**：`tests/integration/attribution/decisions.test.js`「495/482 闸门覆盖实际受影响目标：relink 目标 PID 存在 open 冲突即拒绝」失败（绕过复现）；同批「unlink 不受阻」「source_conflict 裁决关闭+撤销恢复」「社团裁决解除冲突」为对照绿。
- **修后绿**：全部通过。

### B05 导出文件不能由导入控件导回
- **修法落点**：`review.js` `importRecords(file)` 接收 `{items, decisions, proposals}`（＝`exportRecords` 返回形状，同一文件契约）；decisions 按 `decision.itemId` 归组作 `import_reference` 证据并入；全批同一事务。`routes.js` #9 改为 `handler: ({ body }) => review.importRecords(body)`。
- **注入**：`importRecords` 改回数组契约（R2-REVERT）。
- **修前红**：`tests/unit/attribution/review.test.js`「492 重复导入」「498 导入语义」×2、`tests/integration/attribution/records-io.test.js`「492/493 真实导出再导入 round-trip」「498 新记录重新核实」失败（导出对象被 400 invalid_records）；e2e「492/498 导出导入 round-trip（UI）」失败。
- **修后绿**：全部通过（导出文件原样导回 → imported/merged 如实计数）。

### B06 文件批准前看不到具体路径/范围/风险
- **修法落点**：`src/web/review/EvidencePanel.vue` 增 `repairPlan` computed（append-only 证据流最后一条 repair_plan）与批准预览清单块：`evidence-repair-plan`/`evidence-repair-scope`/`evidence-repair-row`/`evidence-repair-risk`，字段直陈源/目标路径、身份、依据、大小、摘要、风险。
- **注入**：`repairPlan` 强制返回 null（R2-REVERT）。
- **修前红**：e2e「497/G518 批准预览（UI）：源/目标路径、身份、依据、风险与批准范围可见」失败（`evidence-repair-plan` 不渲染）。
- **修后绿**：通过。

### B07 写操作网络失败 / JSON 解析失败无反馈
- **修法落点**：`src/web/review/ReviewItem.vue` 四条写链（结论/备注/撤销/执行）各加 `.catch(() => this.say('操作未送达（网络失败或响应无法解析）…', true))`；`EvidencePanel.vue` `decide()` 同构。
- **注入**：confirm 链 `.catch` 清空（R2-REVERT）。
- **修前红**：e2e「485/491/492 网络失败反馈（UI）：写请求网络拒绝 → 真实反馈，未完成编辑保留，不自动重放」失败（`page.route(...).abort('connectionrefused')` 后无任何反馈）。
- **修后绿**：通过。

### B08 浅色样式无条件使用（暗色白底白字）
- **修法落点（根因两处）**：`src/web/shell/theme.js` —— ① `Vue.use(Vuetify, { components: { VApp, VAppBar, VBtn, VMain } })`（原 `vuetify/lib/framework` 不注册组件，`.theme--dark` 类从未渲染）；② `theme: { dark: false, themes: { light, dark } }`（原 `dark: { dark: true, … }` 使 parsedTheme 抛错）。色板只放颜色键；明暗成对样式补进 ReviewItem/EvidencePanel/ReviewWorkbench（`.theme--dark` 作用域类，取值 tokens dark 键与原件 66 行）。
- **注入**：`.theme--dark .review-item` 背景改 `#ffffff`（R2-REVERT）。
- **修前红**：e2e「493/514 明暗成对（UI）」失败（`toHaveCSS('background-color', 'rgb(30, 30, 30)')` 收到 `rgb(255, 255, 255)`——白底白字复现）。
- **修后绿**：通过（轮询避开 0.4s 过渡）。

### B09 sourceHref 重复检查调用方已保证的 type
- **修法落点**：`src/server/attribution/source-links.js` 删除 `if (!entry || entry.type !== 'source') return undefined;`，注释说明入参契约由调用方保证（第 4 项：不给上层已保证的不变量重复校验）。
- **注入**：恢复该判定（R2-REVERT）。
- **修前红**：`tests/unit/attribution/source-links.test.js`「493 sourceHref：平台不在册、缺 sourceWorkId → undefined」失败（只携 `platform/sourceWorkId` 的合法记录被拒）。
- **修后绿**：通过。

## 2. 本轮改动文件

- `src/server/attribution/review.js`（B01—B05 领域层，唯一权威实现落点）
- `src/server/attribution/routes.js`（#9 导入契约）
- `src/server/attribution/source-links.js`（B09）
- `src/web/review/ReviewItem.vue`、`src/web/review/EvidencePanel.vue`、`src/web/review/ReviewWorkbench.vue`（B01 参数面、B06 预览、B07 反馈、B08 成对样式、499 定位拆分）
- `src/web/shell/theme.js`（B08 根因）
- `playwright.config.js`（webServer 端口 3199→15199：3199 落本机动态端口段 `netsh int ipv4 show dynamicport tcp`（1024–15000）被出网连接抢占致 EACCES，属环境修正，非产品逻辑）
- 测试：`tests/integration/attribution/decisions.test.js`、`records-io.test.js`、`repair-flow.test.js`、`tests/unit/attribution/review.test.js`、`tests/unit/attribution/source-links.test.js`、`tests/e2e/review-workbench.spec.js`

未触碰 `fill.json`、验收矩阵 CSV、`ledger/`、`tools/`（工作区中这些文件的既有修改来自本批早前轮次，本轮 git 范围外未新增）。未新建任何 fix/兼容文件；所有修法落回既有职责文件。

## 3. 测试证据

`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` 连跑 3 次：

| 次数 | tests | pass | fail |
|---|---|---|---|
| 1 | 364 | 364 | 0 |
| 2 | 364 | 364 | 0 |
| 3 | 364 | 364 | 0 |

`npx playwright test`（最终版本全量复跑）：**36 passed**（含 M3 既有 spec）。

四支结构校验末行（原文）：

```
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B03
PASS ZERO-READER keys=443
```

## 4. 五项表态（逐条自证不违反第 2—5 项）

1. **功能完整**：九条阻断逐条闭合，每条至少一个修前红/修后绿配对断言（§1）；364/364 ×3、36 e2e、四支校验全过。seq 485（G506 网络失败反馈→B07）、seq 481（G502 保留 page 证据）、seq 499（G520 定位→B01）并入落地。
2. **模块化**：B01—B05、B09 全部落在领域层 `review.js`/`source-links.js`，领域可脱离 UI 测试（单元/集成测试即证据）；UI 只经 fetch 调公开面。
3. **禁止补丁套补丁**：未新建任何文件；旧 `gatePid`/`CONFLICT_GATED_KINDS` 删除，闸门口径只剩 `assertNotGated` 一个权威实现；`repairExecuted` 谓词被 `repairApproval.read` 与 `undoDecision` 共用（单一表示）；导入导出统一为同一文件契约，无兼容层/双写。
4. **禁止给不存在的东西加判定**：B09 删除对调用方已保证契约的重复校验；`missing_main_artist`/`missing_artist`/`missing_account` 校验只加在系统边界（HTTP 入参），不重复上层不变量；无不可达分支、无「以后可能」回退。
5. **必须留下良好的修改空间**：快照 Map 去重数组是单一表示（一处捕获、一处恢复）；`applyConfirm` 按既有 kind 分派结构内增删，无旁路；后续新增 kind 的参数面只需扩 `KIND_PARAMS` 一处。
