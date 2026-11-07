# tidy 整改 B3 批执行报告（S2 登记 + T5-1 删键 / 工具接线）

- 执行席：r275-b03-exec2（WB国内2 HY4 续办会话）；日期：2026-11-07。
- 方案：`artifacts/B03/tidy-remediation-plan.md` v1.6（§2 / §2.1 / §2.2 / §5 / §7）。
- 开工 HEAD：`aaf9a3b762e199619dba238e039ed76bc0e56f9d`（收工未变，工作区留待主控集成）。
- `repair.js`：改前 SHA256 `9f379e2cbc3ea4e34badf36d0109667bc8e120802a7366e0672f202f9217cf53`（4860 B）
  → 改后 `0ac5138b250ee2817fafbfeaa3a7ac99b29eef92420bc3b77cd66e72e291357c`（4631 B，−229 B）。

## 一、删键前现场复核（§2.1 判据：不以报告结论替代）

全语料 grep（`src/` + `tests/`，2026-11-07 现场）：

| 模式 | 命中 |
|---|---|
| `expectedSize` | 仅 `repair.js:43` 定义 1 处（0 读点） |
| `\.fileName` / `\['fileName'\]` | **0** |
| `\.operations` / `\['operations'\]` | **0** |
| routes.test.js 消费面 | `:159 plan.count`、`:160 plan.items[0].sourceExists`、`:130/:167 res.body.applied`、`:168 res.body.reason` —— 无整对象 deepEqual，删键不可观察 |

结论：5 条键零读者现场成立，准删。

## 二、6 处 diff 摘要（`git diff src/server/library/repair.js`，与 §2.1 表逐处对应）

| # | 处 | diff |
|---|---|---|
| 1 | :39 | 删整行 `fileName: path.basename(c.sourceRelPath),` |
| 2 | :43 | 删整行 `expectedSize: size,`；连带删 `:25 let size = null;`、`:30 size = buf.length;`（`buf` 保留供摘要） |
| 3 | :55 | `return { applied: 0, reason: 'not_approved', operations: [] }` → 删 `, operations: []` |
| 4 | :88 | `return { applied: moves.length, reason: 'applied', operations: moves.map(…) }` → 删 `, operations: moves.map(…)`（`moves` 仍被 :77/:82/:90 使用，保留） |
| 5 | :94 | `return { applied: 0, reason: err.message, operations: [] }` → 删 `, operations: []` |
| 6 | :20—21 | 头注释「预期大小/摘要、文件名与目标冲突风险」→「摘要、目标冲突风险」（去两处陈旧表示，不新增注释） |

复核：`node --check` 通过；导出面不变（仍 `buildRepairPlan` / `applyRepairPlan` 两个）；`grep -c "size\b|operations|fileName|expectedSize"` = **0** 残留；diff 面恰为上表 6 处。

## 三、工具实跑两次末行原文

1. **删键后、落仓库前**（镜像工具 `D:/tmp/b03r7-exec-k1/tools/verify-readers.mjs`）：
   - 环境注记：该工具以 `import.meta.dirname` 解析仓库根（`ROOT = path.resolve(import.meta.dirname, '..')`），**不认 cwd**——从镜像路径运行扫到的是镜像树（其 `repair.js` 为未删键旧版），末行仍 `FAIL ZERO-READER hits=5`，日志 `D:/tmp/b03r7-exec-k1/b3-tool-prewired.log` 留痕。
   - 处置（不改工具逻辑）：按任务三「逐字节复制」先把工具原样落仓库 `tools/verify-readers.mjs`（SHA256 与镜像一致 `24f628b2f6153b07a665f0cb21c725ebaede4635c0a63e2e6ff8d592a97c57ca`，307 行 / 13063 B，UTF-8 无 BOM / LF），随即对仓库实跑——**验证顺序的实质（先见 PASS、再接线 AGENTS.md）未变**，仅落文件动作提前。
2. **落仓库后（未接线）**：`node tools/verify-readers.mjs` 末行
   **`PASS ZERO-READER keys=308`**（判定行：`ZERO_READER 0 / TEST_ONLY 47 / 通过 261`；与 §2.2 预期 308 精确一致）。日志 `artifacts/B03/b3-verify-readers.log`。
3. **接线后复跑**：末行仍 `PASS ZERO-READER keys=308`。

## 四、AGENTS.md 接线（§7.2，只加两处）

```diff
 node tools/verify-batch-table.mjs B03   # 末行 PASS BATCH-TABLE <批次>
+node tools/verify-readers.mjs           # 末行 PASS ZERO-READER keys=<n>
 ```
+
+verify-readers（T5-1 导出面零读者检查）与 S2 同批落地；AST 全仓扫描慢，不进 pre-commit，放批次 gate 跑。
```

§7 其余内容未动（B5 批次再改）。

## 五、readers.md 登记（§5）

- 新建 `artifacts/B03/readers.md`：五列（键/导出名 | 定义位置(path:line) | src 读点 | tests 读点 | 处置），表体 **58 行 = 10 导出 + 47 键 + 1 既有实例**，与方案 §5 口径一致。
  - 10 条 TEST_ONLY 导出：逐条对 `tidy-s2.json.testOnlyExports`（file:line + testUsage 实测），处置「不删；测试面唯一入口，删除将破坏对应 seq 覆盖验证」。
  - 47 条 TEST_ONLY 键：逐条取 `b3-verify-readers.log` 基线输出（去重后恰 47）。
  - hideButton 既有实例：现场 grep 复核 `human-actions.js:19`/`:34` → `human-actions.test.js:30`（`assert.equal(d.hideButton, true)`），补读者证据一行。
- 不设白名单、不写配置绕过、不复制规则事实；`ZERO_READER` 阻断 / `TEST_ONLY` 登记不阻断口径写在文件头。

## 六、验收结果（§2.2 / §5 / §7.4）

| 项 | 结果 |
|---|---|
| verify-readers | `PASS ZERO-READER keys=308`（删键后与接线后各跑一次，末行原文见 §三） |
| verify-batch-plan / schedule / batch-table | PASS V1–V7 / PASS SCHEDULE（55 项 / 1120 条）/ PASS BATCH-TABLE B03 |
| vite build | exit 0（`b3-build.log`） |
| node --test | **276 pass / 0 fail**（`b3-node.log`） |
| e2e buttons 两份 | **20 passed**（`b3-buttons.log`，PowerShell 原生环境） |
| e2e smoke | **1 passed**（`b3-smoke.log`） |
| git diff 授权面 | repair.js（§二 6 处）+ tools/verify-readers.mjs（新，与镜像逐字节一致）+ AGENTS.md（仅 §四 2 行）+ readers.md（新）——工作区另含 B1/B2 已验收的既有未提交改动，本批未触碰 |
| seq 覆盖 | `ledger/rules.jsonl`、`artifacts/B03/fill.json`、验收矩阵 CSV 零改动（git status 无对应条目） |

## 七、五项最高要求逐条表态

1. **功能完整：不违反。** 删的是零读者键，276/20/1 与 four verify 全绿、计数零变化；readers.md 登记 58 行不丢任何 seq 覆盖（TEST_ONLY 皆有 tests 读者，判定与移交登记零减少）。
2. **模块化：不违反。** repair.js 只收缩返回对象，导出面与分层不变；工具入 `tools/`（只做结构校验、不含产品逻辑，§1 分区口径）；依赖单向零变化。
3. **禁止补丁套补丁：不违反。** 删键是消除「无读者仍产出」的根因，非旁路；同一事实（这 5 键不存在了）唯一表示=代码本身；readers.md 只登记既有 TEST_ONLY 事实，不充当第二权威。
4. **禁止给不存在的东西加判定：不违反。** 本批方向相反——**删除**了无调用方的公开键（第 4 项的正向执行）；未新增任何校验面，verify-readers 为预置单 §T5-1 既有安排、AGENTS.md 接线即其声明入口。
5. **良好修改空间：不违反。** repair.js −229 B 单文件 6 处、无连带；AGENTS.md 仅 +2 行；工具逐字节落仓不改逻辑；readers.md 集中一处登记，避免同事实散落多份报告。

## 八、留痕

- 日志：`artifacts/B03/b3-build.log`、`b3-node.log`、`b3-buttons.log`、`b3-smoke.log`、`b3-verify-readers.log`（UTF-8 无 BOM / LF；*.log 不入库）。
- 镜像留痕：`D:/tmp/b03r7-exec-k1/b3-tool-prewired.log`（镜像树 FAIL 证据）、`b3-readers-rows.json`（58 行中间产物）。
- 收工 git：HEAD `aaf9a3b7…` 未变；tracked M×16 + D×4（= B1/B2 既有 + 本批 repair.js/AGENTS.md）；untracked×33（10 份拆分文件、proof.js、tidy-evidence.md、readers.md、tools/verify-readers.mjs、b2-/b3- 日志、两批报告及既有 tidy 轮产物）。
