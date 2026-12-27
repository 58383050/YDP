# 第二阶段剩余 B03 义务证据补齐与 2308 全量归属

- 日期：2026-12-19（Asia/Shanghai）
- 席位：实际 Group 执行席（节省额度链）
- 批次：B03
- 派单：`artifacts/B03/circle-y123-20261218/dispatch-group-phase2-residual-coverage-audit.md`
- 前单：`artifacts/B03/circle-y123-20261218/report-group-phase2-live-coverage-red.md`（351 行：330 B03 + 21 跨阶段）
- 证据目录：`artifacts/B03/circle-y123-20261218/phase2-residual-coverage-audit/`
- 结论：完成 306 条 `not_rerun_phase2_other` 的逐行证据核对和 2308 条有效矩阵的 ID 归属；**不宣称第二阶段 PASS**，不宣称当前工作树重验，不替代当前 L2 分诊或 L3 收口。

## 1. 结论先行

1. 306 条剩余 B03 条款覆盖 184 个原始 seq。最终判定：**287 条断言级通过、15 条真实红、2 条局部、2 条过程声明不适用**。`287` 只表示所引测试在门禁副本日志中实际通过，不等于 287 条业务义务已完整独立复验。
2. 15 条红集中在 7 个门禁日志根因：`461/F-01`、`66`、`119`、`126(5)/513`、`182`（`1026` 跟随）、`505`、`508`。这些均已在当前 L2 分诊范围内，本单不重复复跑、不改测试、不整改产品。
3. 2308 条有效矩阵已逐 ID 归属：**330 条 B03 相关**（306 条本单深核 + 24 条前单已聚焦）、**21 条跨阶段引用**、**1957 条不适用本阶段**；每个 ID 恰好一次，无重复、无遗漏。
4. 19 条通过是引用记录/间接证据（如 `EA-1009` 跟随 `126`、`EA-120` 跟随 `1005`、`EA-478` 跟随 `499/B08-1103`），不是独立新跑；2 条 `not_applicable_process_only` 不计入通过。
5. **无新增 tests 补丁**。剩余缺口属于边界/过程条件或已有失败证据；没有找到“已裁定、明确可复现、且现有测试未覆盖”的缺证，不以拟定接口或无关固定时间阈值造红。
6. 未修改产品、共享测试、工具、配置、`dist`、矩阵或台账；未启动生产/全量 L2；未访问外站、凭据或真实图片；未提交、推送或派子代理。

## 2. 输入、版本与证据边界

### 2.1 输入

- 有效矩阵：`artifacts/acceptance/effective-acceptance.csv`（2308 条）
- 来源覆盖：`artifacts/acceptance/source-coverage.csv`（1182 条来源）
- 前单覆盖：`artifacts/B03/circle-y123-20261218/phase2-live-coverage-red/coverage.csv`（351 条；本单只取 306 条 `not_rerun_phase2_other`）
- 全量 Node 日志：`artifacts/B03/circle-y123-20261218/phase2-final-full-gate/node-test-final.log`
- 全量 Playwright 日志：`artifacts/B03/circle-y123-20261218/phase2-final-full-gate/playwright-e2e.log`
- 定向/旧失败复验：`prior44-recheck.log`（35 文件 / 142 例全通过，见 `report-group-phase2-final-full-gate.md`）
- 前序绿单：`report-group-phase2-green-regression-triage.md`（225 文件 / 995 例背景证据）
- 原始 Grill、第二阶段各报告、当前 L2 分诊报告与测试文件

### 2.2 实际运行版本

| 项 | 实际值 |
|---|---|
| 门禁副本 | `D:\tmp\r275-phase2-final-full-gate-20261219-1926\repo`（无 `.git`，隔离副本） |
| 门禁起始 HEAD | `d3ab260e4c280d7ecee1f7d53bf66c84c2ed1992` |
| 当前共享仓库 HEAD | `88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`（仅退役旧审核工具，未改产品/测试） |
| 当前版本号 | `0.1.0` |
| Node | `v24.21.0` |
| Node 全量 | tests 3994 / pass 3992 / fail 1 / skipped 1；exit 1；1562.3s |
| Playwright 全量 | 450 passed / 44 failed；exit 1；413.6s |

### 2.3 当前工作树与门禁副本的差异

本单只读比对 `src/`、`tests/` 的 SHA256，发现当前工作树与门禁副本有 **26 个文件变化、2 个测试文件缺失**，属于当前 L2 分诊在途改动。变化的产品文件是：

- `src/server/identity/identify.js`
- `src/server/identity/link-import.js`
- `src/server/identity/societies.js`
- `src/server/identity/split-candidate.js`

其余 22 个为 E2E/集成测试与夹具；2 个缺失文件为 `_triage-612.spec.js`、`_triage-622.spec.js`。完整清单见 `phase2-residual-coverage-audit/worktree-vs-gate-diff.txt`。

因此：

- 本文所有 `pass`/`fail` 是**门禁副本日志时点**的断言级事实，不是当前工作树重跑结果。
- 15 条红已由当前 L2 分诊承接；本单不判断其在途修复后的现状。
- `coverage.csv` 的测试行号来自门禁副本；矩阵中的 `实现位置` 仅作索引，未按当前工作树逐文件重验行号。

## 3. 方法与判定口径

### 3.1 306 条怎么核

对前单 `not_rerun_phase2_other` 的 306 个 ID：

1. 用有效矩阵读取原文条件、后发裁决、实现位置和证据索引；
2. 用全量 Node/Playwright 日志读取真实测试标题、文件、行号、运行状态；
3. 解析测试文件，读取对应 `assert`/`expect` 断言文本；
4. 对标题不含当前 seq 的记录逐条人工复核，建立引用/间接关系，不按文件名或批次认领；
5. 生成 `coverage.csv`，每行保留：验收 ID、seq、原文条件/负例、有效验收要求、实现位置、前单断言位置、实际测试路径/标题/断言行、运行日志、原始匹配状态、证据关系、最终判定、判定依据和限制。

证据关系分布：

| 关系 | 行数 | 含义 |
|---|---:|---|
| `direct_seq_match` | 278 | 测试标题直接含当前 seq |
| `direct_D019` | 2 | D019 子目录义务的专用测试 |
| `reference_*` | 19 | 引用锚行/同题记录（126/127/129/175—184/1005—1008 等） |
| `split_seq_3_*` | 4 | seq 3 的四条独立义务拆分 |
| `indirect_45_inside_480_512` | 1 | seq 45 否定断言嵌在 480/512 用例中 |
| `process_only` | 2 | 原文为过程声明，不是可运行业务义务 |

### 3.2 判定含义

- `pass`：所引测试在门禁日志中实际 pass，且标题/断言对应本条核心条件；**断言级通过，不是阶段 PASS**。
- `fail`：存在与本条直接相关的实际失败断言；本单只记事实，不重复整改。
- `partial`：正向/负例有绿，但某条边界或禁止事项没有直接运行断言。
- `not_applicable_process_only`：原文明确是“本轮只维护交接文档/不运行代码/不宣称界面通过”的过程声明。

## 4. 306 条最终分布

| 判定 | 行数 | 覆盖 seq 数 |
|---|---:|---:|
| `pass` | 287 | 177 |
| `fail` | 15 | 8（含 `1026` 引用行） |
| `partial` | 2 | 1（seq 3） |
| `not_applicable_process_only` | 2 | 2（seq 505、512） |
| 合计 | 306 | 184 |

## 5. 真实红态（15 行，7 个日志根因）

| 验收条款 | seq | 门禁日志证据 | 实际失败 | 当前去向 |
|---|---:|---|---|---|
| `EA-3-02` | 3 | `tests/integration/artist-panel/461-verified-home-link.test.mjs:117`，断言 `:149` | 没有平台 origin 时 `verifiedHomepageUrl` 仍返回 `https://www.pixiv.net/users/12345`，期望 `null` | 当前 `circle_link` / 461 分诊 |
| `EA-66` | 66 | `tests/e2e/artist-panel/panel-shell.spec.js:280`，断言 `:289` | `P:p-100` 回车后 `artist-rows` 0 行，期望 1 | 当前 44 E2E 分诊 |
| `EA-119` | 119 | `panel-shell.spec.js:36`，断言 `:61` | 账号标签实际 `DA/PB1/PB2/YA`，期望 `P1/P2/Y/D` | 当前 44 E2E 分诊 |
| `EA-126` | 126 | `source-manager.spec.js:69`，断言 `:92` | 添加回执实际“已添加 新增来源查看画师”，期望“已添加 甲 来源管理”；同文件 126 模态与 126(5) 改名/删除用例通过 | 当前 44 E2E / `126(5)/513` 分诊 |
| `EA-182` | 182 | `account-buttons-visual.spec.js:201`，断言 `:215` | 紫点底边 329 > 下一按钮顶边 213，圆点外溢遮盖邻位 | 当前 44 E2E 分诊 |
| `EA-505-01…04` | 505 | `source-manager.spec.js:133`，断言 `:180` | 证据项实际 `homepage_link： https://...` 多一个空格，期望无空格；同文件 505 不确定/不可达 `:206` 通过 | 当前 44 E2E 分诊 |
| `EA-508-01…05` | 508 | `row-state.spec.js:219`，断言 `:237` | 账号标签实际 `PB1…PB8`，期望 `P1…P8` | 当前 44 E2E 分诊 |
| `EA-1026` | 1026 | `account-buttons-visual.spec.js:201`，断言 `:215` | 引用记录，跟随 seq 182；182 外溢失败故本条红 | 随 182 / 当前 44 E2E 分诊 |

注意：

- 15 行不是 15 个独立产品 Bug。`505-01…04` 共用一个断言失败；`508-01…05` 共用一个布局断言失败；`182` 与 `1026` 共用同一紫点断言；`126` 的失败在 `126(5)/513` 添加来源链，不是 126 模态本身。
- 本单不判断上述失败是产品缺陷、测试夹具还是文案例外；当前 L2 分诊负责分诊和整改。
- 这些失败均来自门禁副本；当前工作树已有 26 个 `src/tests` 变化，未在本单重跑。

## 6. 局部与过程项

| 验收条款 | 判定 | 原因 |
|---|---|---|
| `EA-3-03` | `partial` | 正向快捷跳转、无证据不链接、作品回链不冒充主页均有绿；但“不新增自动识别、绑定、合并、拆分或跨站账号修改权限”没有直接运行断言。 |
| `EA-3-04` | `partial` | 画师列表既有主页按钮行为与无证据负例有绿；但“不开启 F17 UI 改版或额外自动抓取流程”是边界/静态约束，无直接运行断言。 |
| `EA-505-05` | `not_applicable_process_only` | 原文明确“本轮仅维护交接文档、不运行代码/UI”，不是可运行业务义务。 |
| `EA-512-05` | `not_applicable_process_only` | 原文明确 GRILL_ONLY：不修改 947 文件、不运行应用、不能宣称实际界面通过。 |

`EA-3-03/04` 未补测试的理由：要造直接红只能假设并不存在的权限接口或固定时间阈值，违反“禁止给不存在的东西加判定/校验”和“不得凭拟定接口造红”。其边界留给阶段门禁/结构核查。

## 7. 通过证据与人工复核

287 条通过中，重点人工复核了以下非直接 seq 标题或容易误认的记录：

- `EA-45`：`row-state.spec.js:169` 的 480/512 用例在 `:196-199` 含 seq 45 否定断言（行内无“打开画师根目录”入口），实际通过；`routes.test.js:35` 的 696 资源管理器定位通过。
- `EA-144`：直接引用 `account-buttons-interaction.spec.js:72/101/219`（右键仅正常/停用、停用持久化、无权威主页不伪造 URL）以及 `account-buttons-visual.spec.js:68/99`（单账号故障色、正常账号不染故障色），并补 `:169` 的 145 恢复后按钮变化。全部在门禁日志中通过。
- `EA-189`：`exception-filter.spec.js:84` 的 185/189 用例通过，覆盖草稿保留、退出恢复、新搜索退出筛选。
- `EA-512-01…04`：`row-state.spec.js:169` 的 480/512 用例通过，覆盖社团标签在名称左侧、勾选保存/取消、不列成员或归属。
- `EA-1009/1010/1013/1019…1025/1027`：引用 126/127/129/175…183 的通过用例；`EA-1026` 因 182 失败而为红。
- `EA-120…123`：引用 1005/1006/1007/1008 的通过用例（行状态、错误入口、快滚配色、任务目标）。
- `EA-478-01/02`：引用 499 精确深链与 B08-1103 重要区出卡用例，通过。
- `EA-1028`：引用 184 tooltip 三行与缺失原因不编造用例，通过。
- `EA-REQ-D019-2/3`：D019 子目录入库/合并/改名用例通过。

所有 306 行的实际测试标题、行号和断言行均在 `coverage.csv`；没有只写测试名或批次就判绿。

## 8. 2308 条全量归属

`effective-scope-2308.csv` 逐行列出有效矩阵 2308 个 ID 的归属、模块、当前阶段、scope class、前单状态、本单状态、理由和来源 ID：

| `scope_class` | 行数 | 含义 |
|---|---:|---|
| `relevant_phase2_b03` | 330 | B03 相关；其中 306 条本单深核，24 条前单已聚焦、本单不重复 |
| `cross_stage_reference` | 21 | 前单登记的跨阶段引用（B10/B07/B02/B04/B12/B08 等） |
| `not_applicable_this_phase` | 1957 | 非 B03，不属本阶段；本单未复跑、不判 PASS |
| 合计 | 2308 | 每 ID 恰好一次，无重复、无遗漏 |

补充事实：

- `source-coverage.csv` 的 1182 条来源通过 `有效条款ID` 或 `替代条款ID` 映射；2308 个有效 ID 全部至少有一个来源 ID，`missing source ids=0`。
- 24 条前单聚焦 B03 保留原 `new_red/new_red_partial/new_green/new_green_partial/adjacent_green/adjacent_green_partial/not_rerun_focused/not_rerun_blocked` 状态，不升级为当前 PASS。
- 21 条跨阶段引用保留前单 `not_rerun_cross_stage`/`adjacent_green_*`/`new_green` 状态，不升级为当前 PASS。
- 1957 条“不适用本阶段”不是“不适用产品”，仍归其所属阶段门禁；本单只做归属，不替它们销账。

## 9. 新增测试补丁

**无新增 tests 补丁。** 不生成 `artifacts/B03/circle-y123-20261218/phase2-residual-coverage-audit-tests.patch`。

理由：

- 15 条红均有真实失败测试，已由当前 L2 分诊承接；补新测试会重复施工。
- 2 条 partial 是权限/UI 改版边界，不能在不假设不存在接口的前提下可靠造红。
- 2 条 process-only 是交接声明，不是可运行业务义务。
- 287 条通过已有对应真实测试断言；未发现“已裁定、可复现、现有测试完全未覆盖”的孤立缺证。
- 未使用固定时间阈值、拟定接口、测试名前缀或伪造夹具制造红态。

## 10. L0 与文件清单

L0（本席自检，实际输出见 `phase2-residual-coverage-audit/l0.txt`）：

```text
node --check build-audit.mjs  exit=0 size=9579
node --check build-final.mjs  exit=0 size=14064
JSON parse final-overrides.json / scope-summary.json exit=0
coverage.csv rows=306 unique=306
effective-scope-2308.csv rows=2308 unique=2308
coverage final: pass=287 fail=15 partial=2 process_only=2
scope class: B03=330 cross=21 not_applicable=1957
missing assertions=2 (both process-only)
missing source ids=0
empty implementation=0
20KB check: build-audit.mjs OK; build-final.mjs OK
```

交付文件：

| 文件 | 内容 |
|---|---|
| `report-group-phase2-residual-coverage-audit.md` | 本报告 |
| `phase2-residual-coverage-audit/coverage.csv` | 306 条逐行深核（19 列） |
| `phase2-residual-coverage-audit/effective-scope-2308.csv` | 2308 条全量归属（16 列） |
| `phase2-residual-coverage-audit/scope-summary.json` | 计数、唯一性、来源映射和检查结果 |
| `phase2-residual-coverage-audit/raw-evidence.json` | 306 条原始匹配证据 |
| `phase2-residual-coverage-audit/raw-coverage.csv` | 306 条原始匹配状态 |
| `phase2-residual-coverage-audit/seq-review.md` / `seq-compact.tsv` | 按 seq 的人工复核底稿 |
| `phase2-residual-coverage-audit/build-audit.mjs` / `build-final.mjs` / `final-overrides.json` | 可复现生成器与人工覆盖规则 |
| `phase2-residual-coverage-audit/worktree-vs-gate-diff.txt` | 当前工作树与门禁副本的 `src/tests` 差异 |
| `phase2-residual-coverage-audit/l0.txt` | L0 实际命令输出 |

## 11. 限制、WARNING 与后续

1. **WARNING（版本时效）**：全量日志属于门禁副本，当前工作树已有 26 个 `src/tests` 文件变化。287 条通过不是当前工作树重验；15 条红也不是当前工作树最终状态。当前 L2 分诊结束前，不得把本报告当阶段 PASS。
2. **WARNING（矩阵文本）**：有效矩阵部分实现位置存在 `src/web/shell/tokens.jsonon` 笔误（实际文件为 `tokens.json`），且部分证据行号与门禁副本测试文件不一致。本单未改矩阵；实际证据以门禁日志的测试标题/断言为准。
3. **WARNING（共用测试）**：多子条共用同一测试（如 465—471、474—477、495—499、506—513）的，按测试标题/断言组整体判绿；没有为每个子条复制独立断言，避免制造重复测试。若后续要求逐子条独立运行证据，应在阶段门禁另行拆分测试，不在本单临时造测。
4. **未完成**：15 条红由当前 L2 分诊负责；24 条前单 B03 与 21 条跨阶段保留原状态；1957 条非本阶段留所属阶段门禁；L3 全量/构建/真实桌面实机未在本单执行。
5. **无新增业务歧义**：本单未发现需要用户重新裁决的业务规则冲突。上述 WARNING 是证据时效/矩阵文本/测试粒度问题，不是业务歧义。
6. **无提交/推送**：共享工作树仍有大量并行未提交内容；本单只新增 `phase2-residual-coverage-audit/` 与本报告，未暂存、未提交、未推送、未清理并行工作。

`substantivePassClaim=false`。本报告只能作为当前 L2 分诊的逐行证据索引和 2308 归属底稿，不能作为第二阶段最终 PASS。
