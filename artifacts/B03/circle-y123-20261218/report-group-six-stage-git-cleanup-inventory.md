# 六阶段 Git 未提交内容初步清账核查报告（Group 只读）

> 状态：初步核查完成，交主控综合判断；本单未删除、移动、暂存、提交、推送、忽略任何真实文件，未运行服务/测试/构建，未接触生产库、凭据或真实图库。
> 快照时点：2026-12-19T15:42:09+08:00（Asia/Shanghai）。
> 依据：`AGENTS.md`（五项最高要求、Git 清账、消耗额度链）、`pending-user-requirements-20261219.md` 六阶段与最新增量裁决、历史验收/报告、实际 HEAD/git status/diff 与文件元数据。
> 纪律：历史 PASS 不替代当前验收；不可再生唯一证据、派单校验固定指纹原文、最新台账/验收候选、活动报告、需保留原始素材一律保留或谨慎归档；不擅自把大量目录判可删；不以 `git clean`/`gitignore` 掩盖欠账；对历史原件只读。

## 1. 快照与范围

| 项 | 值 |
|---|---|
| HEAD | `7562eb7ad8bd2603e9f48775c1e3053e56bb06ea` |
| 分支 | `main` |
| `git status --porcelain=v1 --untracked-files=all` 总条目 | **12,921** |
| 已跟踪修改（` M`） | **108** |
| 未跟踪（`??`） | **12,813** |
| 暂存区（`git diff --cached`） | **0** |

相对主控初始盘点（108 已跟踪 / 12,770 未跟踪，closing-final≈8,168、B05≈4,261、B03≈198）未跟踪数增至 12,813：主要因并行活跃任务（第二阶段独立红态、全量门禁、第三阶段命名测试准备、唤醒日志）在本轮期间继续落盘。**本报告一切统计以本快照为准**，主控执行时须重新采样。

未跟踪 12,813 项按顶层分布：`artifacts/` 12,764、`tests/` 30、`src/` 9、仓库根 5、`tools/` 4、`sources/` 1。

机读证据（均在本单目录 `six-stage-git-cleanup-inventory/`）：

- `git-status-porcelain-v1.txt`：原始 `porcelain=v1` 全量快照（12,921 行，UTF-8）。
- `untracked-and-tracked-manifest.csv`：解析后 `Code,Path` 全量清单（12,921 行）。
- `snapshot-summary.json`：HEAD/分支/总数/分类计数。
- `inventory.csv`：逐已跟踪改动 + 逐未跟踪业务文件 + 同质目录分组（382 行）。
- `coverage.json`：12,921 原始路径逐条映射到 `inventory_id`，并附分组汇总。
- `disposition-summary.json`：处置建议聚合计数。
- `build-inventory.mjs`：由快照确定性生成 `inventory.csv`/`coverage.json` 的脚本（只读输入）。

**覆盖校验**：`coverage.json` 报告 `total_raw_paths=12,921`、`covered_paths=12,921`、`unique_paths=12,921`，`inventory.csv` 382 行与 `coverage.json.groups` 382 个 `inventory_id` 一一对应，无遗漏、无重复。

### 1.1 收尾复核（快照后漂移已归因）

报告落盘后再次采样（同一 HEAD、无暂存）：总条目 12,946 = 已跟踪修改 **108**（不变）+ 未跟踪 12,838。相对快照新增 25 个路径、减少 0 个真实路径，全部可归因，无需重跑生成器：

- **19 项并行任务落盘**：`dispatch-{astra,group}-phase2-gates-*`、`phase2-gates-red-recheck/{env,logs,run-recheck.ps1}`、`phase3-classified-filename-baseline-verify/*`、对应 `report-*` 与 `wake-receipt-*`。属并行活跃任务产物，按 §3.5「最高保护、不参与清理」处理。
- **6 项本单交付文件**：`six-stage-git-cleanup-inventory/` 下 5 个证据文件 + 本报告，均在 `MUTATE` 授权路径内。
- **1,097 项 B05 Chrome-profile 缓存抖动**：`git status` 对这些含空格/非 ASCII 的路径加引号输出，逐字节比较误判为「新增+删除」；按引号归一后新增/减少均为 0。该类目录已在 §3.2 按同质归档处理，其 `Cookies`/`Login Data`/`Local State` 敏感文件仍按 §4.1 保护。

结论：快照与 `inventory.csv`/`coverage.json` 的 12,921 覆盖关系仍然有效；主控执行前须按 §5 重新采样并核对并行任务已收口。

## 2. 六阶段归属与交叉依赖

归属依据真实差异、调用面、台账与阶段报告，非按文件名猜测。历史 PASS 不等于当前验收。

**第二阶段（P2｜通用画师、社团、作品归属、绑定、链接导入、通知时机）** — 已跟踪 55 项 `src/`/`tests/` 改动 + 9 个未跟踪 `src/` 新模块 + 若干新增测试。Astra 已交付整改，定向 385/385 绿，但全量门禁 44 失败、实机未收口，**未验收**。新增模块均有真实 import 消费方（已核）：

- `src/server/identity/{candidate-evidence,candidate-review,first-full,link-credits,link-import}.js` 被 `binding.js`/`startup-discovery.js`/`input-resolve.js`/`identify.js` 引用；
- `src/server/download/local-placement.js`、`src/server/waterfall/card-file.js` 被 `download/domain.js`、`waterfall/repository.js` 引用（下载/瀑布流共享，跨 P3）。

**第三阶段（P3｜下载完整链路、命名、old/配套文件、移动/回滚）** — 已跟踪 `src/server/download/*`、`src/server/waterfall/repository.js` 与 `tests/.../907-*`、`download/*` 改动；未跟踪 `local-placement.js`、`card-file.js`。基准测试已隔离归档，`907` 补丁与当前树存在冲突待启用时合并，**未验收**。

**第四阶段（P4｜瀑布流筛选和 UI、反向搜图）** — 本轮无对应产品代码改动落在工作树（历史 UI 证据在 `closing-final/`）；反向搜图缺口证据 `reverse-image-search-*.txt` 已登记待整改，**未开始整改**。

**第五阶段（P5｜备份与运行可靠性）** — 已跟踪 `src/server/backup/{create,daily,format}.js`、`tests/.../backup/*`、`restore/*`、`import/789-*`、`_pre-045.js`；未跟踪 `src/server/backup/steps.js`（被 `create.js` 引用）。基准测试已归档待启用，**未验收**。

**第六阶段（P6｜性能与最终验收、快启动）** — 已跟踪 `启动R275.bat`、`src/server/{db-bootstrap,main}.js`、`src/server/cover/*`、`src/server/crawl/port-*`、`tests/.../library/640-*`；未跟踪 `src/server/crawl/port-history.js`。快启动曾失败（640-fast-start），**未验收**。

**跨阶段共享文件（需主控按阶段拆分归属，避免重复表示）**：

- `src/server/main.js`（P2/P5/P6：组合根同时装检查期读路由、恢复路由、端口历史、worker）。
- `src/server/crawl/{engine,scheduler,startup,task-drain,repository}.js`（P2/P6：首次全量/完整查证 + 吞吐）。
- `src/server/waterfall/repository.js`（P3/P6：卡片文件归属 + 性能）。
- `tests/unit/platform/*`、`tests/integration/platform/*`（P2/P6：出网白名单、端口资格、站点隔离）。

**验收工具/流程（非业务阶段，已交付未提交）** — `AGENTS.md` 精简、`tools/*.mjs` 校验工具链、`tests/tools/*` 及夹具、`requirements-gallery.txt`、`artifacts/acceptance/*` 矩阵候选。工具 65 项测试通过、11 行/strict 通过；但 1120 条完整有效验收矩阵候选未正式切换。

## 3. 处置建议汇总

> 聚合口径（按路径计，`inventory.csv` 中目录分组按实际文件数计）：可直接删除 47、谨慎归档 11,629、纳入阶段整改验收 134、候选提交 16、保留（活动任务）221、保留（历史证据）872、待主控裁决 2。合计 12,921，与快照一致。

### 3.1 可直接删除候选（仅已证实纯重复/可再生且无任务/报告依赖，47 项）

- `artifacts/closing-final/ports-ui-candidate-shots/`（23）、`artifacts/closing-final/ports-ui-shots/`（23）：与 `ports-ui-final-shots/` **逐文件 SHA-256 完全一致**（三目录 23 个文件集合哈希相同），无任何报告/派单/脚本引用。建议保留 `ports-ui-final-shots/` 一份，另两份经主控确认后删除。
- `scratch-dbg.mjs`（1）：引用不存在的迁移 `039_review_decision_note_meta.sql`，全仓无引用，非产品/测试代码，草稿。

> 说明：`NUL` 原拟列可删，复核后其内容为 `export-contract.mjs` 某一时点快照、当前工作树已变无法逐字复现，改列**谨慎归档**。

### 3.2 谨慎归档候选（11,629 项，31 组）

主体为**可重放的 Playwright/UI 完整运行输出**（每目录含复制的 `site-ports/server|web` 源码树、浏览器 profile、结果库）与**可重放合成夹具/浏览器 profile 缓存**：

- `closing-final/ports-ui-{final,candidate,check,green,red}`、`unified-ui-{final,verify,verified}`、`unified-extra-red`：合计约 8,000 项，各目录源码副本集合哈希互不相同（是不同运行时点的副本），**非纯重复**，但含 `.js/.vue/.sql` 复制源码，属可重放测试运行；目录内截图/结果库为唯一证据。建议整目录归档，不直接删除。
- `B05/live-.../synth-synth-{r1,r1-fixed,r2-fixed}`、`real-db-measure-chrome-profile-*`：合成夹具数据与浏览器 profile 缓存，可重放但属历史测量输入证据；`real-db-measure-chrome-profile-*` 内含 Cookie/Login Data/Local State 等（见 §4），须原样只读归档、严禁外泄。
- `closing-final/unified-web{,-final,-verify}`：可重建的 Vite 构建产物副本，确认无报告引用后可归档。
- `NUL`、`_patch1053.txt`、`B03/.../tmp-head.md`：已消费补丁文本/临时草稿/索引快照，归档或主控确认后处置。

### 3.3 纳入各阶段整改/验收（134 项）

即 §2 全部已跟踪产品/测试改动（101 项）+ 9 个未跟踪 `src/` 新模块 + 24 个未跟踪阶段测试。**均未验收**，须随各阶段定向绿→全量门禁→构建实机四轮收口，禁止提前提交或删除。交叉文件（`main.js`、`crawl/*`、`waterfall/repository.js`、`platform/*` 测试）须按阶段拆分归属，避免同一事实多处表示。

### 3.4 已充分验收的候选提交集合（16 项，复验后）

仅限已独立验证且与产品验收解耦的流程/工具/运行依赖：

- 验收工具链：`tools/check-dispatch.mjs`、`tools/lib/{highest,scope,approval-record,csv,effective-acceptance}.mjs`、`tools/verify-schedule.mjs`、`tools/verify-effective-acceptance.mjs`（65 项工具测试通过）。
- 工具测试与夹具：`tests/tools/{approval-record,highest-history,scope-multibatch,verify-effective-acceptance,verify-schedule}.test.mjs`、`tests/tools/helpers/effective-fixture.mjs`。
- `AGENTS.md`（精简配套已交付）、`requirements-gallery.txt`（被 `package.json:13`、`SOURCE_RECORD.json:12` 引用的运行依赖）。

> 提交前须：① 主控重新采样并核对无夹带并行任务；② 工具链随本轮复验；③ `requirements-gallery.txt` 与 `package.json` 同批提交。矩阵候选（`artifacts/acceptance/*`）虽在活动任务中保留，但**未正式切换，不列入本批提交**。

### 3.5 仍活动/待裁决（223 项）

- 保留（活动任务）221 项：唯一任务台账 `pending-user-requirements-20261219.md`、`AGENTS-history-before-cleanup-*`、全部 `dispatch-*`/`report-*`、唤醒回执与执行日志、阶段补丁 `phase3..6-*.patch`、契约快照、矩阵候选、第二阶段实机/门禁/分诊证据目录、第三阶段命名基线证据。**最高保护，不参与清理。**
- 待主控裁决 2 项：
  - `启动瀑布流.lnk`：疑似用户桌面快捷方式副本，是否入库需主控确认。
  - `sources/Yande.re 瀑布流浏览-0.39.2.user.js`（723,781B）：AGENTS §2 指定 UI 基线，但 `SOURCE_RECORD.json` 尚无 0.39.2 条目，且 `.git/hooks/pre-commit` `LIMIT=20000` 会拒绝该 `.js` 提交；须主控裁决登记路径/哈希与保留方式，不得削弱 20KB 钩子或 `--no-verify`。

## 4. 未证实引用与风险

1. **凭据/敏感文件**：`closing-final/ports-e2e-*`（含 `credential.key`、`r275.db*`、`library_backup`）与 `B05/live-.../real-db-measure-chrome-profile-*`（含 `Cookies`、`Login Data`、`Local State`、`Web Data` 等，实测 67 个）属历史实机唯一证据且含敏感数据。**已判保留/归档，严禁提交、外泄或直接删除**；任何后续处置须先脱敏或按用户授权。
2. **20 KB 钩子冲突**：`sources/*.user.js`（0.37.5 已冻结入库 469KB、0.39.2 未入库 723KB）与 `closing-final/unified-web*/assets/*`、`B05/m5/r10-apply.mjs`（32KB）、`B05/live-.../probe-synthetic-firstscreen.mjs`（27KB）、`real-db-measure-run.mjs`（31KB）均超 20KB。历史原件属只读既有资产，不在本轮代码 20KB 约束内；新代码无超限（已扫 7,023 个代码文件，超限 10 个全部为历史证据/构建物/原件，无本轮新代码）。
3. **无法证实的引用去向**：`closing-final` 大量运行目录是否仍被某历史报告以相对路径引用，未逐份解析（体量大、部分为二进制）；本单以 `rg` 抽查 + 目录同质归类处理，**未逐条证实每个文件无引用**，归档前需二次核。
4. **历史 PASS 风险**：`closing-final`、`B05` 内报告大量声称通过，仅作历史证据；当前产品未验收，不得据此销账。
5. **动态并行任务**：第二阶段独立红态（`phase2-gates-*`）、1120 矩阵重建、第三阶段命名测试准备在本轮期间仍落盘，快照数会继续变化；本单未轮询其状态。

## 5. 最终工作区清空顺序（建议，待主控执行）

1. **冻结活跃任务**：确认第二阶段红态、1120 矩阵、第三阶段命名准备、唤醒日志均结束或明确挂起；此后不再有新的未跟踪落盘。
2. **归并/归档（不删源码/测试/证据）**：将 §3.2 可重放运行副本与合成夹具移入归档区（保留各目录内截图/结果库唯一证据），§3.1 三份同源截图保留 `ports-ui-final-shots/` 一份。
3. **凭据处理**：对 §4.1 含凭据目录脱敏或原样只读封存，禁止进入任何提交。
4. **复验后选择性提交**：先提交 §3.4 工具链 + `requirements-gallery.txt`（与 `package.json` 同批），再按阶段（P2→P3→P5→P6）在各自全量门禁+构建实机四轮通过后分阶段提交 §3.3；矩阵候选待正式切换后再提交。
5. **逐项核销**：每阶段提交后重采样 `git status`，确认无夹带、无遗漏、无 `--no-verify`，更新台账状态与证据。
6. **最终复核**：全量 Node 0 fail、代码超限 0、原件/四校验器 PASS、五项同时成立后，才可宣称本轮清账收口。

## 6. 机读证据索引

- `six-stage-git-cleanup-inventory/inventory.csv`（382 行：路径、数量、状态、归属、处置、理由、证据、保护、可逆、后续核查）
- `six-stage-git-cleanup-inventory/coverage.json`（12,921 路径逐条映射 + 分组汇总）
- `six-stage-git-cleanup-inventory/disposition-summary.json`
- `six-stage-git-cleanup-inventory/snapshot-summary.json`
- `six-stage-git-cleanup-inventory/git-status-porcelain-v1.txt`
- `six-stage-git-cleanup-inventory/untracked-and-tracked-manifest.csv`
- `six-stage-git-cleanup-inventory/closing-final-depth3-groups.txt`
- `six-stage-git-cleanup-inventory/build-inventory.mjs`
