# Group 只读核查报告：2313 有效矩阵与后续阶段归档基准

日期：2026-12-20（Asia/Shanghai）  
执行席：Group high；当前默认“节省额度链”  
批次/SEQ：`B02,B03,B04,B05,B06`；`131,516,617,779,1031,1098`  
边界：只读核查当前台账、2313 有效矩阵、既有报告、补丁和实际工作树；只写本报告及 `matrix-followup/`。未改产品、共享测试、矩阵或台账，未构建、启动生产、提交、推送，未派子代理。

## 1. 结论摘要

1. 现行矩阵结构校验退出 0：2313 条有效义务、2313 个唯一 ID；1187 条来源覆盖、1187 个唯一来源；原始 1120/1120、历史后发 19/19、最新裁决 48 行。此结果只证明账目结构和来源闭合，不证明产品验收通过。
2. 第三至第六阶段旧覆盖均基于 2308 条；现行 2313 条新增 `EA-LAT-ACCT-01..05` 五条。旧 2308 阶段覆盖不能直接作为当前全量覆盖证据，启用前必须补阶段归属、证据映射和复验。
3. 第三至第六阶段最终归档链分别有 3、3、2、3 份补丁。11 份最终链补丁对本次工作树分别 `git apply --check` 均为 0，各阶段最终链内部目标文件交集均为 0；这只是当前点态检查，不是累计应用或验收通过。3 份旧基础补丁因已被统一补丁替代而检查失败，不得再叠加。
4. 既有归档已留下多项真实红态、拟定接口红态和缺测。它们证明仍需按阶段整改/复验，不能把历史绿、结构 PASS、局部新增绿或 2308 覆盖升级为当前 2313 验收通过。
5. 本轮未发现需要新裁定的业务语义歧义。进入相应阶段后的产品整改授权、补丁启用/合并、额外读取真实历史生产备份，仍须由主控按现行流程核实用户授权；本报告不构成授权。

## 2. 命令与点态证据

工作树入口已核对 `git status --short --branch`、`git log -5 --oneline`、`git diff` 和 `git diff --cached`。盘点时 HEAD 为 `88c5702`，暂存区为空，工作树存在大量并行改动，因此本报告是时点快照，不锁定并行成果。

实际执行及退出码：

```powershell
node tools/verify-effective-acceptance.mjs `
  --effective artifacts/acceptance/effective-acceptance.csv `
  --coverage artifacts/acceptance/source-coverage.csv `
  --ledger ledger/rules.jsonl
# exit 0；E0–E8 全部 PASS；末尾明确“仅结构校验”

node artifacts/B03/circle-y123-20261218/matrix-followup/generate-audit.mjs
# exit 0；生成矩阵逐行审计、阶段差集、补丁清单/目标/重叠/apply-check及代表SEQ证据
```

主要原始证据：

- `matrix-followup/verify-effective-acceptance.txt`：E0–E8、计数和结构 PASS。
- `matrix-followup/audit-summary.json`：矩阵、来源覆盖和 16 份补丁汇总；生成时间 `2026-12-19T17:14:56.751Z`。
- `matrix-followup/matrix-row-audit.csv`、`matrix-status-summary.csv`：2313 行逐项状态及汇总。
- `matrix-followup/source-hashes.csv`：矩阵、台账、补丁和并行审计输入的字节数/SHA-256。
- `matrix-followup/stage-patch-inventory.csv`、`stage-patch-apply-check.txt`、`stage-patch-targets.csv`、`stage-patch-overlaps.csv`：16 份补丁事实。
- `matrix-followup/representative-seq.csv`：指定 SEQ 的矩阵行、实现与证据。
- `matrix-followup/worktree-status.txt`、`git-log-5.txt`：并行工作树基线。

## 3. 2313 矩阵的结构与引用状态

- 2313 行中，2196 行的“实际证据”含字面 `tests/` 路径，117 行没有字面测试路径；共引用 771 个不同测试路径，当前缺失 0。
- “无字面测试路径”不自动等于无证据：其中可能已有历史证据、静态锚点、流程约束或尚待补证；必须按行核语义和调用面，不能机械销账。
- 既有对账材料 `matrix-followup/notest-reconciliation.json` 记录：历史口径 204 行与当前 117 行交集 104；当前独有 13、历史独有 100（其中 7 已不在当前矩阵）。这证明矩阵切换后状态/证据文字有真实变化，不能只比较总数。
- 结构状态中仍存在“待补证”“待依赖”“未实现”“基准归档·待启用”“未执行/未验收”等。结构校验不会把这些行升级为 PASS。

## 4. 2308 → 2313 的五条增量

五条均属 `B03`，来源覆盖同步新增 `LAT-ACCT-01..05`。差集见 `matrix-followup/scope-2308-delta.csv`。

| 有效 ID | 现行状态 | 阶段/证据要点 | 对归档的影响 |
|---|---|---|---|
| `EA-LAT-ACCT-01` | 待整改·真实红态已记录 | 第二阶段的唯一标准名重算；名称优先级与旧名检索；`562-account-standard-name.test.mjs` 等 | 2308 阶段范围不含该条，旧覆盖不能宣称完整 |
| `EA-LAT-ACCT-02` | 待整改·真实红态已记录 | 第二阶段“各站点用户名”展示/排序、历史与当前分离；名称测试及 `row-state.spec.js` | 同上，且需区分展示面与写后权威名 |
| `EA-LAT-ACCT-03` | 待整改·真实红态已记录 | 第二阶段写成功回执采用写后权威名，不显示旧缓存假成功 | 旧来源管理绿态不能替代此断言 |
| `EA-LAT-ACCT-04` | 待整改·真实红态（404/409/网络绿，500/批量红） | 第二阶段失败中文、保留重试/核对路径、不重复写、不吞已成功批量项 | 已有局部绿只能记局部，不能合并销账 |
| `EA-LAT-ACCT-05` | 基准归档·待启用（真实红态 3 例） | 第四阶段账号菜单外点/悬停关闭、同账号保持、动作不提前中断、不遮挡下一账号 | 属 P4 最终链新增补丁；启用前不得计当前 PASS |

因此，后续各阶段覆盖审计必须把 2313 作为当前全集；不能仅拿 `effective-scope-2308.csv` 的“零差集”证明现行全量已覆盖。

## 5. 第三至第六阶段补丁冲突与启用链

共盘点 16 份补丁。13 份对当前工作树单独 `git apply --check --whitespace=error-all` 退出 0；3 份旧基础补丁退出 1，均已有统一补丁替代。

### 5.1 已被替代的旧补丁

- `phase3-download-baseline-tests.patch`：冲突于 `tests/integration/b12/907-deferred-force.test.mjs`、`907-restart-force.test.mjs`、`tests/integration/download/1066-response-bound-version-race.test.js`、`708-preview-overwrite.test.mjs`。统一补丁保留当前正确基线，不能套回旧 hunk。
- `phase5-reliability-baseline-tests.patch`：冲突于 `tests/integration/b03/1006-error-entry-real-chain.test.mjs`、`tests/integration/backup/773-corrupt-recovery-mode.test.js`、`tests/integration/import/789-readonly-prepare.test.js`、`tests/integration/platform/1098-unified-ports.test.mjs`。统一补丁使用真实迁移夹具，不复用旧 `_legacy-schema.js`。
- `phase6-performance-baseline-tests.patch`：冲突于 `tests/integration/platform/239-site-isolation.test.mjs`，已由统一补丁替代。
- P3 的 `phase3-classified-filename-astra-tests.patch`、P4 的 `phase4-waterfall-ui-baseline-tests.patch` 虽能单独检查，也已由统一基础补丁包含/替代，不单独叠加。

### 5.2 当前最终启用链

以下均对本次工作树单独 apply-check 为 0，阶段内文件交集为 0；仍须在阶段启用时用最新隔离基线按序重新检查。

| 阶段 | 顺序与补丁 | 字节/文件/行数 |
|---|---|---|
| P3 | 1 `phase3-supplemental-baseline-tests.patch`；2 `phase3-live-coverage-red-tests.patch`；3 `phase3-attribution-naming-coverage-close-tests.patch` | 82,825 B/26/+1175,-59；11,720 B/4/+236,-1；10,594 B/2/+240 |
| P4 | 1 `phase4-supplemental-baseline-tests.patch`；2 `phase4-live-coverage-red-tests.patch`；3 `phase4-account-menu-latest-rulings-tests.patch` | 84,923 B/21/+1398,-13；5,750 B/2/+117；3,538 B/2/+57 |
| P5 | 1 `phase5-supplemental-baseline-tests.patch`；2 `phase5-live-coverage-red-tests.patch` | 34,530 B/12/+532,-14；7,294 B/2/+169 |
| P6 | 1 `phase6-supplemental-baseline-tests.patch`；2 `phase6-live-red-reproduction-tests.patch`；3 `phase6-upstream-coverage-red-tests.patch` | 26,042 B/7/+489,-3；15,162 B/4/+352；20,857 B/6/+464 |

注意：apply-check 不验证测试语义、累计应用结果、当前产品行为、20KB 或阶段门禁；并行工作树变化后必须重做。

## 6. 各阶段归档事实、缺口与启用条件

以下均为既有隔离归档报告事实，本轮未重跑，不得写成当前实测结论。

### P3 第三阶段

- 统一基础归档实跑 29 个目标文件、140 例，70 绿/70 红；另有相邻 11/11 和旧版本 12/12 绿。红态包含拟定停止接口与真实产品缺口，不能计作 70 个独立产品 Bug。
- 2308 基线下直接 71 条：48 绿、11 红、11 部分、1 未覆盖。归档未闭合事实包括单任务停止接口/UI 与执行槽释放、固定 `1700×770` 门槛、类 Yande 统一命名/分类筛选/历史改名与 mpkg 迁移、`old` 直接重下原位覆盖、启动改名失败重试与直接入口不一致。
- 启用条件：只取上述最终链；在最新隔离树按序应用；先补 2313 新增五条中本阶段映射；复验停止、尺寸、命名/迁移、版本保护负例及真实入口；随后由主控执行 L1，再交 Group L2/L3。
- 依据：`report-group-phase3-supplemental-baseline.md`、`report-group-phase3-live-coverage-red.md`、`report-group-phase3-attribution-naming-coverage-close.md`、`report-group-phase3-classified-filename-baseline-verify.md`。

### P4 第四阶段

- 基础归档 19 个 Node 文件 86 例，22 绿/64 红；64 红区分 8 个当前代码缺口与 56 个未实现/拟定接口红，不能计 64 个独立产品 Bug。
- 2308 基线下直接 43 条：17 real-green、8 partial-green、7 partial-red、6 real-red、3 unimplemented、1 uncovered、1 not-rerun。
- 归档新增真实红包括：三站均成功且无候选时未移入 `not found`；真实浏览器角标几何/穿透及社团颜色；`EA-LAT-ACCT-05` 账号菜单外点不关、悬停其他账号不关、遮挡下一账号。
- 启用条件：最终链补齐账号菜单最新裁决；先补 2313 新增五条中的 `EA-LAT-ACCT-05` 及其他 B03 映射；复验三站真实顺序、限流/配额、完整 UI 与负例。真实三站联网和真实调度仍不得由本地夹具替代。
- 依据：`report-group-phase4-supplemental-baseline.md`、`report-group-phase4-live-coverage-red.md`、`report-group-phase2-latest-rulings-tests-red.md`。

### P5 第五阶段

- 归档定向事实：基线 20/20 绿；本轮 23/25；备份域 53/54；通知域 52/53；浏览器 2 绿/1 红。重复红不重复计数。
- 归档未闭合事实：手动大库备份同步阻塞事件循环；未分类不同失败原因被错误合并；主行不显示同画师同类错误累计次数，旧行折叠/历史详情仅部分成立。
- 真实连续 24 小时且自然跨日仍缺；64 MiB/120000 行合成跨日不能替代。未读取真实历史生产备份；额外实际历史备份取样须单独用户授权。
- 台账 `05-01` 误列 `G-CAND-523`（实属第四阶段杂图反查），应由主控纠正关联编号；`EA-1098` 旧 v41 端口迁移测试不能代替 Pixiv 登录义务。
- 启用条件：最终链按序应用并补 2313 映射；复验手动备份可操作/一致性、错误分卡与主行累计、真实迁移结构负例；另排真实 24h 跨日观察及获准后的历史备份取样。
- 依据：`report-group-phase5-supplemental-baseline.md`、`report-group-phase5-live-coverage-red.md`。

### P6 第六阶段

- 补充基线定向 29/29 绿；旧基础两条“检查期提前下载/写盘”红在当前基线不再复现，现由 `source_deferred/waiting` 行为覆盖。状态机恢复/重试绿不能替代真实生产调度。
- 上游归档保留稳定红/缺口：48 作品边界重复 1703 个 queued 任务及大量任务/进度读；启动 150 虚拟文件两次 `listAllFiles`、450 次 stat；24 个 P 作品关轮触发 48 次 `listAllTasks`；P 封面 Ajax 未独立进入观测；Y 57 个排队且持授权仍报 `idle`。
- 真实桌面首屏、T+0/5/10/15、主线程/Python CPU、真实外站吞吐、逐站逐口限流利用率、勾选画师推进、封面/详情优先级和自然跨日均缺本轮 L3 证据。
- 启用条件：最终三补丁按序应用并补 2313 映射；复验重复任务、全表扫描、P 封面观测、Y 积压状态及既有恢复/重试负例；最终须由 Group L3 做完整浏览器、构建和真实桌面四轮采样。
- 依据：`report-group-phase6-supplemental-baseline.md`、`report-group-phase6-live-red-reproduction.md`、`report-group-phase6-upstream-coverage-red.md`。

## 7. 指定 SEQ 核查

| SEQ | 当前矩阵状态 | 事实与边界 |
|---|---|---|
| 131 | B04，历史已实现·待本轮复验 | 任务列表默认集合、滚动 24h 最近完成及 allTasks 可查已有 E2E/集成证据；历史通过只作本轮复验材料。 |
| 516 | B10，`EA-516-01..06` 历史待复验 | 拖动、键盘、固定子序列、未验收来源与保存后生效已有测试；`EA-516-06` 仍标焦点/无障碍部分覆盖，须补逐项断言。 |
| 617 | B04，待依赖·未验收（`@B05`，依赖点另列 `@B05/B06`） | `decideFetchMode` 与任务 `scope` 已落，但按 scope 的真实取数执行链尚待生产组合根接线，不能用域函数绿替代。 |
| 779 | B07，历史已实现·待本轮复验 | 备份格式、导入表/版本/相似轮匹配及引用重映射有 `779-reference-remap`、`779-r1/r2-roundtrip` 等证据；本轮尚未复跑。 |
| 1031 | B06，历史已实现·待本轮复验 | 无限自动重试无暂停已有单测；该旧证据不能替代第三阶段新增的单任务立即停止、临时文件清理和执行槽释放义务，也不得擅增最大重试次数。 |
| 1098 | B02，历史已实现·待本轮复验 | 已有账号端口绑定、系统浏览器登录/核验、独立端口凭据等测试线索；旧 v41 端口迁移测试不能替代 Pixiv 登录矩阵义务，启用时须逐断言核对。 |

逐行原文、状态、实现与证据见 `matrix-followup/representative-seq.csv`。

## 8. 待主控登记/裁决

- **无新业务歧义**：本单没有发现需重新询问用户的产品规则；不得把缺测、红态或拟定接口改写成新需求。
- **阶段整改授权**：本报告只交证据；若进入 P3–P6 产品整改，主控须核对该阶段是否已有用户明确授权及范围。未授权时保持测试/报告归档，不派 Astra。
- **补丁启用与合并**：由主控在对应阶段按现行 L1→Group L2/L3 流程决定启用；共享工作树与并行任务可能变化，启用前必须重新 apply-check、隔离应用和复验。
- **真实历史备份取样**：P5 若需额外使用真实历史生产备份，须单独用户授权；本轮未读取。真实 24h 自然跨日及 L3 实机是必验证据，不是本单可代替项。
- **台账小修**：主控应纠正 `05-01` 对 `G-CAND-523` 的误关联，并决定如何把 2308→2313 五条增量并入各阶段覆盖账。

## 9. 下一步

1. 主控先核 2313 增量的五条归属与状态，确保所有阶段覆盖使用现行 ID 全集，不把 2308 零差集当全量闭合。
2. 进入某阶段时，在最新隔离副本按第 5.2 节顺序启用最终链，只使用统一基础补丁；重新执行 apply-check、红/绿复验和 20KB/结构/调用面检查。
3. 真实产品红按当前节省额度链交获准 Astra 独立归因整改；Group 再做独立红/绿与 L2/L3。拟定接口红、测试环境失败和真实产品失败须分开登记。
4. P5 另排 24h 自然跨日观察；P6 及最终阶段按完整 L3 做真实桌面四轮采样、逐站逐口限流核算和全量浏览器，不以历史报告替代。

---

## 附录 A：Git 未提交内容逐文件分类、重复义务、旧路径与 204 缺证（2026-12-20 01:09 快照）

> 本附录只追加，不覆盖上文并行交付的矩阵/阶段归档报告。执行席仍是只读 Group；未改产品、共享测试、矩阵、台账，未构建、启动生产、提交、推送，未派子代理。  
> 口径说明：本轮用户消息要求“2313 Git 未提交内容逐文件分类”，同时给了 `B02,B03,B04,B05,B06` 与 `SEQ=9,3,131,2,23,26,52`；实际派单文件写的是“2313 矩阵重复义务、旧路径、204 无测试引用”，SEQ 为另一组；并行已交付报告头又是第三组 SEQ。为不丢独立部分，本附录对 Git 全量逐文件分类，并补做重复义务、旧路径、204 缺证与 Seq 9 可反查性；范围差异登记为待裁决，不据此改产品。

### A.1 快照与覆盖

- 快照时间：`2026-12-20 01:09:19 +08:00`；HEAD `88c5702`；`main...origin/main [ahead 2]`；暂存区为空。
- `git -c core.quotePath=false status --porcelain=v2 -uall`：**1,728 路径**（133 已跟踪修改 + 1,595 未跟踪；其中 7 条为本轮证据自身产物，原有工作树约 1,721 条）。
- 逐文件清单 `matrix-followup/inventory.csv`：**1,728 行、1,728 个唯一路径、0 未分类**；与状态快照逐路径守恒。
- 并行写入：审计期间同一 `matrix-followup/` 目录出现另一执行席生成的 `generate-audit.mjs`、`audit-summary.json`、`matrix-row-audit.csv` 等，并在 `01:16:28` 写出本报告上文；本轮保留其全部文件，只追加本附录，未覆盖。快照之后新增的 39 条状态项均在本轮/并行证据目录内，未发现产品代码被本轮触碰。

### A.2 逐文件分类汇总

| 处置 | 数量 | 含义与条件 |
|---|---:|---|
| 候选提交·待阶段验收授权 | 180 | 74 产品（64 server + 10 web）、92 测试（70 集成 + 12 单元 + 8 E2E + 2 工具测试）、3 校验工具、5 配置/文档、2 有效矩阵、2 旧验收文件、1 原件登记、1 启动入口。**未经对应阶段 L2/L3 验收和选择性提交授权，不得提交。** |
| 保留·活动/证据 | 1,102 | 当前台账、派单、报告、授权、阶段红绿/门禁证据、四级验证证据、Git 清账证据、测试补丁等；并行任务使用中，禁止改动或清理。 |
| 归档候选 | 306 | 185 阶段截图、79 唤醒/回执、29 B05 实机/门禁日志、11 2026-12-07 终局证据、1 冻结原件 0.39.2、1 `NUL` 时点快照。保留唯一证据，不直接删除。 |
| 待裁决/待核实 | 139 | 隔离运行产生的 `.db/.sqlite/.key/.exit/.err/raw` 日志与数据库；是否可清理须按所在阶段证据目录逐项核实。 |
| 删除候选·待批准 | 1 | 仓库根 `启动瀑布流.lnk`，与桌面快捷方式逐字节相同（SHA-256 `5279D4B3…F05F5`，目标同为 `启动R275.bat`）；桌面原件保留，仓库副本删除须主控按已批准范围执行。 |

关键边界：

- 92 个测试文件中 27 个被矩阵直接引用；65 个无直接引用，其中 58 个可由文件名 seq 前缀映射，7 个仍无 seq（`proof.js` 夹具、`_pre-045.js`、`schema-negative.test.js`、`egress-whitelist.test.js`、`port-qualification.test.js`、两个 `tests/tools/validation-*.test.mjs`）。
- 74 个产品文件中 46 个被矩阵直接引用；28 个无直接引用。其中 9 个新增模块可由消费方测试/调用面映射：`backup/steps.js`(781)、`crawl/port-history.js`(239/907/946/1098)、`download/local-placement.js`(708)、`identity/candidate-evidence.js`(549/1046)、`candidate-review.js`(25/1046)、`first-full.js`(25/617)、`link-credits.js`(549/835)、`link-import.js`(549/835)、`waterfall/card-file.js`(479/708)；另有 19 个已修改后端文件没有矩阵直接路径，列在 `matrix-followup/product-test-candidates.txt`，需在阶段收口更新矩阵时补齐，不得据“文件在改”推定义务已覆盖。
- 20KB：产品/测试代码 **0 个超限**。4 个超限文件全部不是待提交业务代码：0.39.2 原件 723,781B、`six-stage-git-cleanup-inventory/build-inventory.mjs` 42,061B、`full-grill-final-evidence-alignment/build-final.mjs` 37,300B、`reuse-138-judgments.mjs` 36,041B；均须归档/保留原件，不能 `--no-verify` 或改钩子。接近上限：`src/web/shell/store.js` 19,975B、`source-manager.spec.js` 19,882B、`ArtistPanel.vue` 19,783B、`crawl/repository.js` 19,770B、`identity/repository.js` 19,753B、`WaterfallPage.vue` 19,687B。
- 结构信号（仅索引，非五项 PASS）：已修改 `src/` 与 9 个新增模块均未检出新增 `class … extends`；9 个新增模块无 `@state-holder` 声明。仍需 Group 按真实 import/调用面、职责共灭和全部读写方独立判断。
- 字节重复：88 组、284 个文件、约 6.78MB 可去重空间，主要是阶段截图与同内容 contract JSON；只作归档/合并候选，本轮不删除。

### A.3 2313 矩阵：重复义务

- 2313 行、2313 个唯一 `验收条款ID`，无重复 ID。
- 有效验收要求规范化后仅 **3 组逐字重复**：
  1. `EA-370-05` / `EA-371-04`：“仅设计登记；不制作HTML……”——两个不同 seq 各自的设计登记，不是同一可施工义务，不合并。
  2. `EA-372-04` / `EA-373-04` / `EA-374-04`：“仅登记Grill设计……”——同上，按各自 seq 保留。
  3. `EA-596` / `EA-597` / `EA-600`：“本题为旧规则；以Q216最新规则为准。”——三条转指/失效登记，状态均“不涉及”；`source-coverage.csv` 已明确要求保留各自旧规则编号以保源 ID 可追溯，不合并为一条有效义务。
- 293 个 `规则ID` 对应多行，是同一原规则拆成多个独立子义务（如 seq 2→`EA-2-01..05`），不是重复义务。
- 结论：**未发现需要删除/合并的未解释重复有效义务**；3 组文字重复需在矩阵说明中保留“为何不合并”的理由，避免后续机检误报。

### A.4 2313 矩阵：旧路径与 `jsonon` 误报

本轮解析得到 1,222 个不同路径引用、10,782 次引用；缺失 **6 个路径 / 15 次引用**：

| 路径 | 次数 | 判定 |
|---|---:|---|
| `app/source_review.py` | 4 | 旧项目来源记录；EA-490/498 明示只作历史来源，不是本工程实现路径 |
| `tools/reassign_downloaded_collaborations.py` | 4 | 旧项目工具来源记录（EA-497） |
| `app/work_approval.py` | 1 | 旧项目来源记录（EA-498） |
| `src/web/waterfall/waterfall-model.js` | 1 | EA-652 明示“设计目标路径，尚未实现”，不是已存在实现 |
| `artifacts/B01/baseline-inventory.md` | 3 | EA-1029/1037/1042 明示“待产出，尚未实现” |
| `artifacts/<批次>/delivery.md` | 2 | 模板占位符，不是可解析的具体路径 |

**关键纠正**：矩阵中 4 个路径写成 `*.jsonon`（`src/server/tag-cn.jsonon` 1、`src/web/shell/tokens.jsonon` 48、`src/server/pinyin-table.jsonon` 4、`artifacts/B02/fill.jsonon` 3，共 56 次），实际对应现存 `*.json` 文件；`ledger/rules.js` 5 次实际为现存 `ledger/rules.jsonl`。前序 `path-audit.json` 把 `.jsonon` 截成 `.js`、把 `.jsonl` 截成 `.js`，制造了 56+5=61 次假缺失（10 路径/74 引用 → 修正为 6 路径/15 引用，另有 2 个模板占位）。矩阵应把 `jsonon` 更正为 `json`，并让解析器按完整扩展名读取。

### A.5 2313 矩阵：204 无测试引用与 Seq 9 反查

- 既有对账 `notest-reconciliation.json`：历史口径 204、当前 117、交集 104、当前独有 13、历史独有 100（其中 7 已不在当前矩阵）。
- 当前矩阵中带 `【204复核】` 标签的仅 **57 行**；117 个 `currentNoTest` ID 中 **65 个没有该标签**，5 个带标签行不在 `currentNoTest` 列表内。即 204→117 的逐项去向尚未在矩阵行内闭合，需补标签或独立映射表。
- 机械扫描（实际证据+验收计划无 `tests/`、`.test.`、`.spec.`、`node/python/npm/playwright/curl`）得到 **113 行**，与既有语义口径 117 差 4 行；差异来自静态/文档/流程证据的人工判定，不得用机械数替代语义复核，也不得把 113/117 计作 PASS。
- **Seq 9 可反查缺口**：`ledger/rules.jsonl` 的 seq 9 是旧 Konachan 规则；`source-coverage.csv` 第 10 行明确 `9 → 全部覆盖 → EA-LAT-NO-KONA`，但 `EA-LAT-NO-KONA` 的“原始规则序号”只写 `LAT-NO-KONA`，矩阵按 seq 查询不到 9。义务未丢，但溯源链断在行内反查；需补 seq 9 映射或独立来源索引。

### A.6 指定 SEQ 点态事实

用户消息 SEQ（`9,3,131,2,23,26,52`）：

| SEQ | 矩阵行/状态 | 未提交引用 |
|---|---|---|
| 9 | 0 行；source-coverage 全部覆盖到 `EA-LAT-NO-KONA` | 见 A.5，行内不可按 seq 反查 |
| 2 | `EA-2-01..05`，5 行历史已实现待复验 | 无未提交引用 |
| 3 | `EA-3-01..04`，4 行历史待复验 | 1 个已修改测试：`tests/integration/artist-panel/461-verified-home-link.test.mjs` |
| 23 | `EA-23`，B06 历史待复验 | 无未提交引用 |
| 26 | `EA-26`，B03 **待整改（最新展示面红）** | `src/server/identity/names.js`、`tests/e2e/artist-panel/row-state.spec.js` 已修改 |
| 52 | `EA-52`，B10 历史待复验（部分覆盖说明） | 无未提交引用 |
| 131 | `EA-131`，B04 历史待复验 | 无未提交引用 |

派单文件 SEQ 点态：89→`EA-1066`（重复映射）；90/91/92/97 均 B02（91 待补证）；370–374 为设计登记/来源筛选组（历史待复验）；596/597/600 均“不涉及”转指；612 与 1040 合并为 `EA-1040`（待依赖 `@B02`）。逐行明细见 `matrix-followup/matrix-focus-rows.csv` 与 `matrix-focus-worktree.json`。

### A.7 可疑文件与原件

- `NUL`：324,697B，SHA-256 `C245E779221E033033BECA710574ADB9720E8AA490A991DA633EE7C4D5EDFC38`；JSON 顶层 `generatedBy=tools/export-contract.mjs`、`seqNeed=[549]`、14,999 行。关键词命中是测试/模块名与路径（cookie/token/authorization 等），未见凭据值形态；但它是不可逐字复现的时点契约快照，按前序报告“谨慎归档”，不直接删除、不提交。
- `sources/Yande.re 瀑布流浏览-0.39.2.user.js`：723,781B，SHA-256 `38F2EBA1…DD4511E`；`SOURCE_RECORD.json` 已登记（前序报告“未登记”已过时）。因超 20KB，不提交为代码，按原件外部归档；`sources/frozen/…0.37.5.user.js` 保持只读冻结。
- `启动R275.bat`：工作树有 110 行增/89 行删的真实修改（非仅行尾）；属于当前启动链改造，须由主控核对归属、L1/L2 验证后再决定提交，本轮未运行。
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`：556/556 行变化（15 列扩展，不是仅 CRLF）；已退出当前业务验收，保留历史校验用途；是否提交这次扩展需主控确认，避免把历史矩阵更新误当现行验收。

### A.8 证据清单

- `matrix-followup/inventory.csv`：1,728 路径逐文件分类（状态、类别、处置、大小、mtime、SHA-256、diff 行数、矩阵引用/推断 seq、来源依据）。
- `matrix-followup/inventory-summary.json`、`duplicate-files.json`、`code-size-watch.json`。
- `matrix-followup/commit-candidate-files.txt`、`archive-candidate-files.txt`、`pending-decision-files.txt`、`delete-candidate-files.txt`、`product-test-candidates.txt`。
- `matrix-followup/matrix-path-refs.csv`、`matrix-focus-rows.csv`、`matrix-focus-worktree.json`、`matrix-duplicate-obligations.csv`、`matrix-stale-paths.json`、`matrix-composite-refs.json`、`matrix-204-tag-gap.json`、`matrix-no-runnable-ref.json`。
- `matrix-followup/git-status-porcelain-v2.txt`、`git-status-after.txt`、`git-diff-numstat.tsv`、`git-diff-name-status.tsv`、`git-ls-files.txt`、`snapshot-meta.txt`。
- `matrix-followup/analyze-worktree.mjs.txt`：本轮可复现脚本文本（26,801B；为避免新增超 20KB `.mjs` 文件，按不可执行文本证据保存）；并行席的 `generate-audit.mjs`/`audit-summary.json` 等保持原样。
- `matrix-followup/commands-and-verification.md`：本轮实际命令、退出码、守恒校验与未执行项。

### A.9 待主控裁决/下一步

1. **范围与 SEQ 统一**：用户消息、派单文件、并行报告头出现三组不同 SEQ；主控需确定本报告以哪组为准，并更新台账，避免重复派单。本附录已把用户消息与派单文件 SEQ 的并集逐项列出。
2. **矩阵数据小修**（待授权，不改产品）：`jsonon → json`（4 路径/56 引用）；`EA-LAT-NO-KONA` 补 seq 9 来源映射；65/117 个无测试引用行补 204 标签或独立映射；19 个已改后端文件补矩阵路径引用。
3. **Git 处置**：`启动瀑布流.lnk` 删除候选待主控执行（桌面原件保留）；`NUL` 与 0.39.2 原件确定外部归档位置；139 个运行数据库/密钥/日志按阶段收口逐目录核实后再清理，不删唯一证据。
4. **提交边界**：180 个候选提交文件须按 B02–B06 阶段验收、L2/L3 和用户授权选择性提交；本轮不提交、不暂存、不清理。`启动R275.bat`、旧 555 行矩阵 15 列扩展、`AGENTS.md`/`.gitattributes`/`package.json`/`playwright.config.js` 需分别核对归属，禁止夹带。
5. **未决不等于暂停**：上述待裁决项只登记；其余不依赖裁决的证据整理、测试基准归档和阶段复验可继续按现行常规链推进。

---

## 附录 B：阶段基准 2313 逐行复核（2026-12-20 01:28 快照）

> 本节只追加，不改写前文。复核证据位于 `matrix-followup/stage-baseline-recheck-20261220T0126/`；执行席未改产品、共享测试、矩阵、台账或运行库，未运行测试、构建、生产服务或外站请求。

### B.1 命令与结构事实

- `node tools/verify-effective-acceptance.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv --ledger ledger/rules.jsonl` 退出 0，E0–E8 全 PASS；2313 条有效义务、2313 唯一 ID、1187 来源覆盖。该命令明确只作结构校验。
- `node .../stage-baseline-recheck-20261220T0126/audit-stage-baselines.mjs` 退出 0，生成 2313 行逐条审计、311 行缺口/范围登记、阶段补丁检查及指定 SEQ 证据。
- `stage-row-audit-2313.csv` 保留每条的现行要求、后发裁决依据、四阶段范围/覆盖状态、条件与依赖、来源状态；`stage-gap-register.csv` 只收存在缺口或仅有范围登记的条款，便于主控逐条销账。
- 16 份 `phase3`–`phase6` 补丁中，11 份最终链补丁当前单独 `git apply --check --whitespace=error-all` 全为 0，阶段内目标交集为 0；5 份旧补丁已标 `superseded-base`，不得叠加，其中 3 份当前检查失败、2 份虽可应用也已被统一基础替代。
- 最终链目标在当前工作树已有并行修改：P3 统一基础 1 个、P5 统一基础 5 个、P6 统一基础 2 个。因此当前 apply-check 只作点态文本检查；启用时仍须在最新隔离副本按顺序应用并重跑语义断言。

### B.2 2313 对 2308 阶段归档的缺口

- 五条 `EA-LAT-ACCT-01..05` 不在任何 2308 阶段范围文件中，当前矩阵均指向第二阶段。P3–P6 若以 2313 全量验收，必须先逐条补阶段归属或明确“不适用”，不能把 2308 范围零差集冒充当前全量闭合。
- P3：2308 范围中 71 条为第三阶段所有、23 条为阶段外证据缺口、2214 条不属本阶段；71 条明细为 48 绿、11 部分、11 红、1 未覆盖。另有 23 条阶段外缺口仅有范围登记。故不能把 71 条中的 48 绿直接写成第三阶段通过。
- P4：2308 范围中 43 条直接、47 条跨阶段、2218 条不适用；43 条明细为 17 real-green、8 partial-green、7 partial-red、6 real-red、3 unimplemented、1 not-rerun、1 uncovered。26 条直接项未闭合，47 条跨阶段仅有范围登记；56 个拟定接口红不能计成 56 个独立产品 Bug。
- P5：2308 范围中 8 条直接、25 条明确支撑、58 条 B07 模块相关、16 条 B08 通知相邻、2201 条不适用。33 条明细中 21 GREEN、2 GREEN_STRUCTURAL、6 RED、1 RED_PARTIAL、1 PARTIAL_MISSING_24H、2 条仅矩阵待开；74 条 B07/B08 范围项没有本阶段明细证据。重复红按根因合并，不按红例数计独立缺陷。
- P6：2308 范围中 6 条直接、2 条全局约束、78 条明确支撑、39 条前阶段依赖、36 条跨阶段、2147 条不适用。86 条明细中仅 17 条 GREEN_ISOLATED；另有 26 HISTORICAL_ONLY、24 MISSING_L3、6 RED_PARTIAL、5 PARTIAL_GREEN、4 GREEN_SCOPE_ONLY_MATRIX_OPEN、2 UNIMPLEMENTED_MATRIX_OPEN、2 条 PARTIAL_GREEN+矩阵/L3 缺口。75 条前阶段/跨阶段范围项没有本阶段明细证据；历史绿、局部绿和矩阵待开不得写成第六阶段通过。
- 43 条被多个阶段同时标为相关；这是跨阶段消费关系，不自动等于冲突。主控必须保留同一事实的单一权威状态，避免各阶段分别宣称已关闭。

### B.3 各阶段启用条件与未闭合事实

- **P3**：只按 `phase3-supplemental-baseline-tests.patch` → `phase3-live-coverage-red-tests.patch` → `phase3-attribution-naming-coverage-close-tests.patch` 启用；先核 `kept-baseline-hashes.tsv` 和当前已改目标，再复验单任务停止与执行槽释放、固定尺寸门槛取消、类 Yande 命名/分类/历史 mpkg 迁移、`old` 直接重下原位覆盖、启动改名失败重试。数字档、版本保护、回滚等绿例必须保留为负例。
- **P4**：只按统一基础、实时覆盖增量、账号菜单最新裁决三补丁启用；先补 `EA-LAT-ACCT-05` 等五条新 ID 的阶段映射，再复验三站真实顺序、逐来源版本准入、杂图代表/移动、角标与社团色、账号菜单关闭行为。注入限流不能替代真实三站/配额，局部绿不能替代完整 UI 与真实移动链。
- **P5**：只按统一基础、实时覆盖增量两补丁启用；复验手动大库备份持续可操作且内容一致、未分类不同原因分卡、主行累计次数与旧行折叠。真实连续 24 小时跨自然日、真实历史备份取样和 11:25 退出原因仍未闭合；额外读取实际历史备份须用户另行授权。主控还须纠正台账 `05-01` 对 `G-CAND-523` 的误关联，并避免用 v41 端口迁移测试冒充 `EA-1098` Pixiv 登录证据。
- **P6**：只按统一基础、真实红复现、上游覆盖增量三补丁启用；复验作品边界/关轮全表扫描、启动 presence 重复、P Ajax/图片分开观测、Y 排队状态、检查期等待与恢复/重试负例。补充基线 29/29 绿只证隔离基准；真实桌面首屏、四轮 T+0/5/10/15、主线程与 Python 生命周期、逐站逐口限流利用率、封面/详情优先级和勾选画师推进仍必须由 Group 本席 L3 实机完成。

### B.4 待主控登记或取得授权

- 未发现需要重新询问用户的新业务规则；以上缺口是证据、实现或阶段映射问题，不改写已有裁决。
- 主控应把五条新增 ID 和 2308 跨阶段/范围登记项并入阶段账，避免后续以旧范围验收。
- P3–P6 产品整改、补丁启用/合并及最终发布仍须按现行流程核对用户授权；本报告不构成授权。
- P5 真实历史生产备份取样须单独授权；真实 24 小时自然跨日及 P6 真实桌面四轮属于必须补验的证据，不能由合成测试或旧报告替代。

### B.5 下一步

1. 主控以 `stage-gap-register.csv` 为待办索引，把每条缺口落到所属阶段、负例、证据和关闭条件；跨阶段条款只保留一个权威验收状态。
2. 进入相应阶段时，在最新隔离副本重新检查最终链补丁，只使用统一基础补丁，不叠加五份 `superseded-base`；按原条件重跑红绿及负例后再执行 L1、Group L2/L3。
3. 真实产品红交获准整改；真实三站、24 小时、真实桌面、构建和四轮采样分别按对应阶段与 L3 取得新证据，不能用本报告的归档计数销账。

---

## 附录 C：Git 未提交内容逐文件分类（2026-12-20 01:31 快照）

> 本节只追加，不改写前文。执行席未改产品、共享测试、矩阵或台账，未构建、启动服务、运行测试、提交、推送或派子代理。证据位于 `matrix-followup/git-classification/`。

### C.1 命令、时点与守恒

- `git status --short --branch`、`git log -5 --oneline`、`git diff`、`git diff --cached`：HEAD `88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`；暂存 0；工作树 133 已跟踪修改、1704 未跟踪，共 1837 条；1 条是 Git 未展开目录，其余 1836 条为文件。
- `node artifacts/B03/circle-y123-20261218/matrix-followup/git-classification/build-classification.mjs` 退出 0；1837 条路径全部有唯一分类，缺失 0，暂存 0。
- `git diff --check` 与 `git diff --cached --check` 均退出 0。
- `node tools/verify-effective-acceptance.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv --ledger ledger/rules.jsonl` 退出 0；E0–E8 PASS；2313 条/2313 唯一 ID、1187 来源覆盖。该结果只证明矩阵结构，不代表产品验收。
- 相对既有 1728 条清单，本轮新增 109、删除 0、既有路径内容变化 19；新增主要为并行矩阵/阶段核查证据。快照后仍有并行证据新增，主控收口时须重采，不以动态总数冒充稳定基线。

### C.2 全量分类结果

| 处置 | 数量 | 保护条件 |
|---|---:|---|
| 验证后选择性提交 `commit-after-validation` | 181 | 133 已改 + 48 未跟踪；按阶段定向/独立门禁、diff、20KB 和用户授权逐组提交 |
| 继续保护当前证据 `retain-active-evidence` | 1249 | 派单、授权、报告、补丁、阶段红绿、四级验证和矩阵并行证据；阶段闭合前不归档或删除 |
| 仅本地私有 `local-private-only` | 139 | 不得提交；先保留所需证据摘要，再按明确清理授权封存或删除 |
| 核引用后外部归档 `archive-after-reference-map` | 236 | 195 截图、40 历史实机/终局门禁、1 只读原件；先核哈希、引用和敏感内容 |
| 本轮自身证据 `retain-self-evidence` | 30 | 主控核验本轮交付后处理 |
| 归档或删除待授权 `archive-or-remove-after-approval` | 1 | `NUL` 时点输出，保留哈希与引用检查，清理须明确授权 |
| 删除待授权 `delete-after-explicit-approval` | 1 | 仓库快捷方式副本，桌面原件存在且字节一致，删除须明确授权 |

业务待裁决为 0，未分类/待复核为 0。上述技术性清理授权不写成业务语义待裁决。

### C.3 2313 矩阵与未提交文件的交叉

- 2313 行在两个路径字段中共引用 1222 个路径、10782 次；当前未提交路径中 74 个被直接引用：46 个产品、27 个测试、1 个补丁。
- 181 个验证后提交项中有 108 个无直接矩阵路径引用：65 测试、28 产品，其余为配置、工具、有效/历史矩阵、台账和来源登记。路径索引缺失不自动等于义务缺证；共享模块、间接消费和按 SEQ 命名的测试必须由主控按 2313 逐条核对。
- 指定 SEQ：`9` 无有效矩阵行，原来源规则整体由 `LAT-NO-KONA → EA-LAT-NO-KONA` 覆盖；`3` 为 `EA-3-01..04`，未提交文件直接关联 `461-verified-home-link.test.mjs`；`26` 为 `EA-26`，当前状态“待整改·待本轮验收（最新展示面红）”，关联 `names.js` 与 `row-state.spec.js`；`131/2/23/52` 分别为 `EA-131/EA-2-01..05/EA-23/EA-52`，当前无未提交直接引用，均为历史已实现待本轮复验，不能据本轮 Git 分类销账。

### C.4 文件级事实与缺口

- `NUL` 为 324697 B，SHA-256 `c245e779221e033033beca710574adb9720e8aa490a991da633ee7c4d5edfc38`，是 `tools/export-contract.mjs` 的时点 JSON 输出，非源码；保留但不得提交。
- 仓库 `启动瀑布流.lnk` 与桌面原件同为 1287 B，SHA-256 同为 `5279d4b31f42e92a2b59fd9f25c4d048f50803ac3561cdaa1b22dc00bd7f05f5`；本轮未删除。
- 0.39.2 原件 723781 B，SHA-256 `38F2EBA1C310761F4782EF963FFFA9F7E1DE0DFE0F7BA917DBEF24483DD4511E`，已登记且属只读原件，不作超限代码提交。
- `phase2-full-gate/repo/` 是未展开的嵌套仓库：26 个顶层项、7710 个文件、95471921 B，含 `.git` 与 `node_modules`；不得整目录提交，也不能在未核引用时直接清理。
- 139 个本地私有项为 27 `.db`、27 `.db-shm`、27 `.db-wal`、27 `.sqlite`、25 `.key`、5 `.exit`、1 `.err`。本席未读取数据库或凭据内容；其中是否仍被当前报告引用需按目录核验，不能整批删除唯一证据。
- 16 个零字节文件多为空 diff 输出，必须与命令、退出码及报告合看，不能单独当 PASS。
- 验证后提交项中的代码扩展名文件没有超过 20000 B；分类脚本为 19999 B，后续不得继续塞入该文件。

### C.5 待主控登记与下一步

1. 主控保护 181 个验证后提交项，按 B02–B06 所属义务、实际消费方、L1/L2/L3 与用户授权选择性提交；不得把 `AGENTS.md`、旧矩阵、启动入口、工具链和产品改动批量混提。
2. 对 108 个无直接矩阵引用的提交项补调用面/逐义务映射；重点核 28 个产品文件中的共享模块和 65 个测试，不因路径未出现就认定无证据。
3. 对 236 个外部归档候选建立哈希与报告引用映射后再归档；`NUL`、快捷方式副本和 139 个本地私有项均须明确清理授权，本轮不执行。
4. 对 `phase2-full-gate/repo/` 先确认其作为历史门禁材料的引用范围，再在仓库外隔离保存；禁止提交嵌套 `.git`、`node_modules` 或整目录副本。
5. 当前无新业务裁决项；待授权和技术缺口不阻塞其他独立准备。矩阵语义、阶段补丁、测试和验证结果仍按前文 A/B 附录各自状态执行，不能由本 Git 分类替代。
