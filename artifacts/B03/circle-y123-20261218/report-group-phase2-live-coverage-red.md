# 第二阶段身份、社团、画师建联与导入｜真实覆盖查漏与红态补证

- 日期：2026-12-19
- 席位：Magpie `group/group`（节省额度链，实际 Group 执行席）
- 批次：B03
- 派单：`artifacts/B03/circle-y123-20261218/dispatch-group-phase2-live-coverage-red.md`
- 隔离副本：`D:\tmp\r275-phase2-live-coverage-red-20261219\repo`
- 交付：
  - `artifacts/B03/circle-y123-20261218/report-group-phase2-live-coverage-red.md`
  - `artifacts/B03/circle-y123-20261218/phase2-live-coverage-red-tests.patch`
  - `artifacts/B03/circle-y123-20261218/phase2-live-coverage-red/`
- 结论：完成第二阶段的隔离覆盖查漏和红绿补证，**不宣称第二阶段 PASS**，不替代 `phase2-final-gate-failure-triage`，不宣称全量、构建、E2E 或真实桌面实机通过。

## 1. 结论先行

本轮在一个真实入口稳定复现了一个产品缺陷：只带 `circle_tag` 的 Yande 作品链接导入时，社团和本地目录会建立，但同一候选又被写成 `Y:circle` 个人账号。连续两次运行均为相同断言、相同行失败。该根因对应 `EA-472-01`、`EA-472-02` 两条直接红，以及 `EA-LAT-M02-01`、`EA-LAT-M02-03` 两条局部红；报告按一个根因记账，不夸大为四个独立产品 Bug。

本轮另有真实绿态：

- 首次全量部分详情失败不写 `first_full_done=1`，关闭并重开真实文件库后重新登记全量，完整成功后才写完成位；
- 普通混合目录中两位不同首署作者保持两个待确认候选，不预写个人账号，未知文件、`old`、`.rot`、`.mpkg` 不丢件，重复扫描不新增账号；
- 可确认首位个人作者的社团合作作品归档到个人目录，只有纯社团作品归档到社团目录；
- 批次运行在 5 项“4 成功 1 失败”下保留成功项、继续后续项、只重试失败项，且重复批量不重复建档；另补了 48 项规模下的完成索引稳定性。

这些绿态只覆盖其断言范围，不把“局部绿”当成阶段完整。`coverage.csv` 明确保留未复跑、局部绿和跨阶段条款；本单的 `substantivePassClaim=false`。

## 2. 环境、隔离与交付边界

| 项 | 实际值 |
|---|---|
| 共享仓库 HEAD | `d3ab260e4c280d7ecee1f7d53bf66c84c2ed1992` |
| 共享工作树 | 存在大量并行未提交/未跟踪内容；未当成干净基线，未清理 |
| 隔离副本 | `D:\tmp\r275-phase2-live-coverage-red-20261219\repo` |
| Node | `v24.21.0` |
| 初始副本指纹 | `checked=2176 diff=0 missing=0` |
| 当前副本指纹 | `checked=2141 diff=0 missing=0` |
| 运行模式 | 节省额度链，Group 执行席 |
| 生产库/真实图片/Cookie/key/账号 | 未访问、未复制 |
| 外站网络 | 未访问；测试使用隔离副本的合成站点适配响应 |
| 构建/E2E/全量/实机 | 未执行 |

隔离副本没有 `.git`，`node_modules` 使用副本依赖链接；数据库、临时目录、端口和文件均位于隔离副本或系统临时目录。共享仓库只写本报告、测试补丁和 `phase2-live-coverage-red/` 证据目录，未改共享 `src/`、`tests/`、配置、工具、`dist`、矩阵或台账，未提交、推送或派子代理。证据见 `environment.json`、`baseline.txt`、`copy-fingerprint.txt`。

## 3. 现行矩阵与覆盖口径

### 3.1 矩阵和来源

以 `artifacts/acceptance/effective-acceptance.csv`（2308 条）和 `artifacts/acceptance/source-coverage.csv`（1182 条）为输入，逐行读取当前矩阵；生成时保留本阶段直接相关行，并把不属于本轮聚焦面的条款明确标为未复跑，而不是按历史测试名认领。

- `coverage.csv`：351 行，330 条 B03 条款，另附 21 条本阶段直接关联的跨阶段条款。
- 聚焦范围：115 行，覆盖 53 个 seq（94 条 B03 聚焦行加 21 条跨阶段关联行）。
- `coverage-summary.json`：`totalEffective=2308`、`b03Rows=330`、`b03UniqueSeq=203`、`focusedSeq=53`、`focusedRows=115`、`crossStageExtra=21`、`coverageRows=351`、`substantivePassClaim=false`。
- 来源覆盖中，1182 行有 54 行映射到本轮聚焦条款：45 行来自原始 1120，9 行来自最新裁决；映射仍以 `source-coverage.csv` 的原始来源 ID 和处置为准，不把重复来源制造为重复业务义务。

`coverage.csv` 每行保留：验收条款 ID、原始 seq、原文条件/负例、后发裁决依据、当前实现/断言位置、历史状态、本单范围、本轮实测、证据路径、未覆盖理由和阶段依赖。其余 1957 条非本单聚焦条款不进入 `coverage.csv`，保持矩阵所属阶段，不因本单出现而被宣称为通过或失败；`coverage.csv` 内另有 236 条 B03 非聚焦行和 70 条聚焦 seq 的其余子条款，均明确保留 `not_rerun_phase2_other` 状态。两类未执行范围都不以历史 PASS 替代未执行证据。

### 3.2 状态分布

`覆盖判定` 的实际计数如下：

| 判定 | 行数 | 含义 |
|---|---:|---|
| `new_red` | 2 | `EA-472-01`、`EA-472-02`，同一社团独立身份根因 |
| `new_red_partial` | 2 | `EA-LAT-M02-01`、`EA-LAT-M02-03`，组合条款局部红 |
| `new_green` | 2 | `EA-617`、`EA-LAT-ADJ-03` |
| `new_green_partial` | 8 | 新增绿态只覆盖指定断言，不冒充全条款 |
| `adjacent_green` | 1 | `EA-551` 相邻回归及组件运行 |
| `adjacent_green_partial` | 10 | 相邻回归通过，但范围小于整条义务 |
| `not_rerun_focused` | 2 | 本阶段聚焦但未复跑：`EA-472-03`、`EA-LAT-ADJ-02` |
| `not_rerun_blocked` | 1 | `EA-LAT-SHORTLINK`，交由在途短链分诊链 |
| `not_rerun_cross_stage` | 17 | 直接相关但归所属跨阶段 |
| `not_rerun_phase2_other` | 306 | B03 内未复跑条款：236 条非聚焦行加 70 条聚焦 seq 的其余子条款 |

`new_green` 也不是“整条矩阵通过”：例如 `EA-617` 是真实文件库重启重试证据，但仍需真实站点长期历史抓取；`EA-LAT-ADJ-03` 是组件/SFC 层和相邻服务端链证据，不等于真实浏览器完整批量操作。

## 4. 确认的真实红态：只有社团标签的链接误建个人账号

### 4.1 最小业务场景

测试文件：`tests/integration/identity/835-circle-link-import.test.mjs:8`。实际流程：

1. 使用真实 `createIdentifyRoutes`、真实 `libraryFixture`、真实 SQLite/服务启动，调用真实 `POST /api/identify`。
2. 合成 Yande 作品 `post/777` 的标签只有 `circle`，`yArtists` 为空；候选必须返回 `Y/circle`。
3. 以 `createArtist: true` 和该候选选择导入。
4. 再重复导入一次。
5. 断言社团 `circle` 恰好一条、目录 `circle` 恰好一条、`listAllAccounts()` 中没有 `Y:circle` 个人账号，重复导入仍返回 `ok`。

测试的关键断言在 `tests/integration/identity/835-circle-link-import.test.mjs:50-57`，其中第 56 行明确要求：

```text
assert.deepEqual(accounts, [], '只有社团标签的链接不得伪装成个人账号');
```

### 4.2 两次红态

实际命令（隔离副本内）：

```powershell
node --test --test-concurrency=1 tests/integration/identity/835-circle-link-import.test.mjs
```

两次结果均为 `tests 1 / pass 0 / fail 1 / skipped 0`，退出码 1：

```text
AssertionError [ERR_ASSERTION]: 只有社团标签的链接不得伪装成个人账号
actual: [{ artist_id: 1, platform: 'Y', account_uid: 'circle',
           display_name: 'circle', status: 'active' }]
expected: []
tests\integration\identity\835-circle-link-import.test.mjs:56
```

证据：`circle-link-red.log`、`circle-link-red-repeat.log`。第一次失败约为 756 ms，第二次约为 736 ms；失败断言和实际对象一致，不是超时、端口或夹具偶发错误。

`probe-circle-import.log` 的独立探针进一步显示：社团和目录已经建立，候选返回 200，同时个人账号实际存在。因此不是测试找不到社团，而是同一候选同时被两个身份消费者消费。

### 4.3 初步产品位置和根因边界

当前产品位置：

- `src/server/identity/link-import.js:29`：从候选 evidence 判定 `circle`。
- `src/server/identity/link-import.js:38`：通用导入路径执行 `artistId ??= repo.createArtist(...)`。
- `src/server/identity/link-import.js:41`：同一路径调用 `writeBinding(...)` 写个人账号。
- `src/server/identity/link-import.js:43-44`：之后才调用 `createSociety(...)` 建社团。

即：社团分支与个人账号分支没有在候选类别处分流，`circle_tag` 既被用来建社团，又被通用个人绑定链消费。根因落在单一链接导入模块；不需要在别处另建一套社团标签识别器，也不应通过 UI 隐藏错误账号来“修绿”。

对应义务：

- `EA-472-01`：社团作为独立身份对象，成员画师保持独立；
- `EA-472-02`：作品上的社团署名等单项线索不得自动视为个人身份或社团拥有账号；
- `EA-LAT-M02-01`：第二阶段社团/拆分/归档组合的独立身份；
- `EA-LAT-M02-03`：所有已接入站点的可靠链接到完整导入链。

四条共享同一实际根因，候选矩阵中的 4 条状态是 2 条 `new_red` 加 2 条 `new_red_partial`，不是四个独立缺陷，也不是四个可单独销账的 PASS。

## 5. 真实绿态与不造红说明

### 5.1 首次全量重启重试（`EA-617`）

测试：`tests/integration/crawl/617-first-full-restart-retry.test.mjs:47`。使用真实文件 SQLite，首次全量抓取故意让一条详情 `onlineValidDetail=false`：

- 任务可以结束为 `done`，但 `first_full_done` 必须仍为 `0`；
- 关闭并重新打开数据库、重新装配启动后，未完成账号必须重新登记 `full_history`；
- 第二次完整成功后才写 `first_full_done=1`。

断言位置为 `:65`、`:72-73`、`:83`、`:90-91`。两次隔离运行均为 `1/1 pass`，日志 `firstfull-restart-green.log`、`firstfull-restart-green-repeat.log`。这不是把“任务 done”误当“首次全量完成”；完成位与真实详情成功条件分别验证。

边界：只证明文件库重开与完成位恢复，不等同真实站点长期历史抓取，也不替代 B02 的 `EA-607` 全量重扫义务。

### 5.2 混合目录两位首署作者（`EA-473-02`、`EA-547`、`EA-548`）

测试：`tests/integration/identity/25-mixed-folder-two-first-authors.test.mjs:32`。普通混合目录含两位不同首署作者、未知文件、`old/` 目录、`.rot` 和 `.mpkg`：

- 两位作者各自形成 `pending` 候选，不静默合并；
- 待确认阶段不预写个人账号；
- 未知文件只进入人工核对清单；
- 本地作品文件、`.rot`、`.mpkg` 均保持原字节；
- 第二次扫描不新增候选或账号。

核心断言在 `:51`、`:59-61`、`:62-79`。两次隔离运行均为 `1/1 pass`，日志 `mixed-folder-green.log`、`mixed-folder-green-repeat.log`。该行为是当前正确语义：**多首署不等于可自动拆分或自动绑定**，因此没有为了制造红而要求自动建账号。矩阵仍将 `EA-547` 标为 partial：本用例没有逐项断言后台没有抓取任务；`EA-548` 只覆盖此组弱证据，不覆盖所有弱证据来源族。

### 5.3 首作与纯社团归档目标（`EA-479-01`）

测试：`tests/integration/b03/479-first-author-archive-target.test.mjs:7` 和 `:41`。用真实下载夹具、真实归因仓储、真实 `applyOwnerDecision` 和真实下载请求：

- 可确认首位个人作者时，社团合作作品的 `archiveFolderOfCard` 不得判成社团，实际任务目标落在个人画师目录；
- 只有纯社团归属、没有个人署名时，任务目标落在唯一社团目录 `社团_一部`。

断言位置为 `:31`、`:37-38`、`:64`、`:70-71`。连续两次运行均为 `2/2 pass`，日志 `archive-target-green.log`、`archive-target-green-repeat.log`。这补上了矩阵原缺证中的首作→个人目录分流，但仍是 partial：未知、同名冲突、未验收账号、相互矛盾社团标签等负例没有在本单逐一重跑。

### 5.4 多选批量、部分失败和 48 项规模

测试：`tests/unit/web/835-batch-runtime-lifecycle.test.mjs`。该文件通过真实 SFC 加载/渲染路径，使用真实 `SearchCandidates.vue` 方法，并注入 `importCandidate` 控制业务失败：

- `:45` 5 位候选，4 成功 1 失败；失败项之后继续调用，成功项保留，失败项只独立重试；全选不重新勾选已完成项，重复批量不重复建档。
- `:77` 同站限制读取目标画师真实账号集合；同站同 UID 不冲突，同站不同 UID 被拦截，其他站和新画师不受目标画师限制影响。
- `:92` 48 项批量，17、31 两处一次性失败；46 项完成，失败索引仍为原来的 17、31；独立重试只调用这两个失败项；随后再次全选批量不产生重复调用。

实际结果：

| 运行 | 结果 | 证据 |
|---|---:|---|
| 前两项组件用例首次 | 2/2 pass | `batch-runtime-green.log` |
| 前两项组件用例重复 | 2/2 pass | `batch-runtime-green-repeat.log` |
| 加入 48 项用例后的完整文件 | 3/3 pass | `batch-runtime-48-green.log` |
| 相邻多选/服务端确认链 | 9/9 与 31/31 pass | `adjacent-batch-ui.log`、`adjacent-link-coop.log` |

按日志实际记录，48 项完整文件只执行了一次；前两项组件用例执行了两次。`coverage.csv` 的粗粒度摘要不把 48 项的一次运行冒充为“全部重复两次”。

边界必须明确：48 项规模用例是组件/SFC 运行时及完成索引证据，`importCandidate` 为受控注入，不等于真实浏览器完整流程，也不等于真实服务器处理 48 个外站请求。真实浏览器、完整证据 UI 和真实批量服务端链仍未在本单执行；相邻服务端真实适配器链只有 5 项部分失败与重试验证。因此 `EA-LAT-ADJ-03` 记为 `new_green`，`EA-LAT-M02-04` 和 `EA-510-02` 仍为 `new_green_partial`。

## 6. 相邻回归和基线

本轮相邻回归实际全部通过，共 60 项主相邻回归加 8 项通知回归；各组均以 `node --test --test-concurrency=1 <组内文件>` 运行，完整输出见下列日志：

| 组 | 实际结果 | 日志 |
|---|---:|---|
| 链接/社团/合作/拆分 | 31/31 pass | `adjacent-link-coop.log` |
| 批量 UI | 9/9 pass | `adjacent-batch-ui.log` |
| 首次全量 | 5/5 pass | `adjacent-firstfull.log` |
| 25 合作/重复扫描 | 8/8 pass | `adjacent-identity-repeat.log` |
| 479 社团归档 | 7/7 pass | `adjacent-archive.log` |
| 通知/A04 | 8/8 pass | `adjacent-notification.log` |

另有两批既有基线 `baseline-existing.log` 39/39 和 `baseline-existing2.log` 38/38；它们是相邻材料，不是全量 Node，也不改变本轮新文件的红绿计数。`adjacent-summary.json` 记录前五组 60 项全绿。

历史阶段的 142 项定向绿、990 项并集绿、461 单文件失败、44 个浏览器失败及 S1–S13 分诊，均不由本单重新执行或改写。本单只补充新的社团链接红态及组合绿态；不把历史 PASS、旧 44 项定向复验或 `最终失败` 报告互相抵消。

## 7. 跨阶段覆盖与 23 条现行矩阵缺证

### 7.1 本单直接关联的跨阶段条款

`coverage.csv` 另附 21 条本阶段直接关联条款：B07 10 条、B10 6 条、B02 2 条、B04 1 条、B08 1 条、B12 1 条。其中 17 条保持 `not_rerun_cross_stage`；`EA-617` 为真实绿，`EA-594`、`EA-835`、`EA-1046` 为相邻局部绿。它们不因名称或测试前缀被归入第二阶段直接义务；B07/B10 等仍交所属阶段门禁。

### 7.2 现行矩阵缺证 23 条

`cross-stage-gaps.csv` 记录 23 条当前矩阵缺证条款，全部不属第二阶段直接条款：

| 阶段去向 | 条数 | 条款 |
|---|---:|---|
| B02 | 9 | `EA-91`、`EA-607`、`EA-815`、`EA-816`、`EA-819`、`EA-1090`、`EA-1095`、`EA-1096`、`EA-1097` |
| B05 | 10 | `EA-4-03`、`EA-4-05`、`EA-6-05`、`EA-6-06`、`EA-644`、`EA-671`、`EA-124-02`、`EA-125-02`、`EA-125-03`、`EA-125-04` |
| B04 | 1 | `EA-315-07` |
| B10 | 2 | `EA-531-02`、`EA-531-03` |
| B12 | 1 | `EA-987` |

其中 `EA-607` 必须由 B02 全量重扫取证，不能用本单 `617-first-full-restart-retry` 的结果替代；`EA-91` 是 B02 缓存/恢复边界；`EA-4/6/124/125` 等是 B05 历史交接和备份边界。`cross-stage-gaps.csv` 逐条列出有效要求、当前状态、不归属理由、准确阶段去向和替代补证方式。本单只做归属核对，不跨批修改矩阵、不关闭这些缺证。

### 7.3 明确未复跑和不能安全复现的面

- `EA-472-03`：本轮没有复跑社团身份模型的其他设计边界，保留所属阶段门禁。
- `EA-LAT-ADJ-02`：显式新建/关联的人工绑定保护分支未单独复跑；相邻的 31 项链接/绑定回归可作材料，但不判整条 PASS。
- `EA-LAT-SHORTLINK`：本单禁止外站，且 `phase2-final-gate-failure-triage` 正在处理短链纠偏，本单不重复制造同一短链红；交该链及 B03 门禁。
- 306 条 `not_rerun_phase2_other`：其中 236 条是 B03 非聚焦条款，另 70 条是聚焦 seq 的其余子条款（例如 `EA-473-01/03`、`EA-474-01…03`、`EA-479-02/03`、`EA-493-01…04` 等），本单未复跑或只保留历史/门禁材料，仍保留 B03 L2/L3 复验。它们不是“已通过”，也不是“本单发现失败”。
- 真实外站、真实生产规模、生产数据库、真实图片和账号未使用；不可安全复现的实机问题只能保留历史材料及替代取证路径，不把缺失证据写成 PASS。

## 8. 五项最高要求核对

本轮没有达到“五项同时成立”的阶段 PASS，理由是功能完整尚未满足：存在社团链接真实红、局部缺测和未复跑条款。逐项自检如下：

1. **功能完整**：`coverage.csv` 已按 2308 条现行矩阵口径记录 351 条本阶段相关行，逐条保留 seq、原文条件/负例、证据、状态和依赖；新增红只保留一个真实根因，新增绿不扩大断言。未复跑和跨阶段项没有被历史 PASS 冒充。由于存在真实红及未执行范围，本项不成立为阶段 PASS。
2. **模块化**：本席未改产品代码；新增测试只使用现有导出/夹具和真实入口，没有新增 `extends`、没有新增模块级可变状态；测试文件最大 5,005 B，五文件均低于 20 KB。红态定位到 `link-import.js` 的单一权威导入链，后续应拆分社团/个人候选类别，而不是新增旁路。
3. **禁止补丁套补丁**：交付是纯测试增量，未改产品，也没有用测试迁就实现。红态来源是真实 `createIdentifyRoutes` → `importSelected` 路径；后续整改应修一个规则点，不能在后置 UI 或另一导入器中再包一层兼容逻辑。
4. **禁止给不存在的东西加判定**：测试调用现有 `/api/identify`、真实 `libraryFixture`、真实数据库/文件系统和既有 SFC；没有拟定不存在的接口、无调用方公开面或不可达分支。红态只约束现有导入链的可观察结果，不规定未来内部数据结构。
5. **必须留下良好的修改空间**：交付只有五个测试文件和 428 行新增；未触碰共享产品、测试、配置、工具、`dist`、矩阵或台账。后续社团导入整改与批次、首次全量、混合目录、归档目标四个边界相互独立，不需要大范围重构。

## 9. 补丁、L0 与可复验命令

### 9.1 补丁内容和顺序

`phase2-live-coverage-red-tests.patch` 是相对 `tests/` 的新增测试补丁：

- 5 个文件、`+428` 行、19,215 B；
- SHA-256：`D47EDDBC3EB7AB5C35DA7F0E4675694943F81C94269531D946670190BDC48B92`；
- 文件为：
  - `tests/integration/b03/479-first-author-archive-target.test.mjs`
  - `tests/integration/crawl/617-first-full-restart-retry.test.mjs`
  - `tests/integration/identity/25-mixed-folder-two-first-authors.test.mjs`
  - `tests/integration/identity/835-circle-link-import.test.mjs`
  - `tests/unit/web/835-batch-runtime-lifecycle.test.mjs`
- 不在当前共享工作树中预先出现；补丁采用 `new file mode`，不覆盖共享测试。

没有第二阶段基础补丁必须先应用；本补丁可直接在当前共享基线的测试目录新增文件。共享仓库执行：

```powershell
git apply --check --whitespace=error-all artifacts/B03/circle-y123-20261218/phase2-live-coverage-red-tests.patch
git apply --stat artifacts/B03/circle-y123-20261218/phase2-live-coverage-red-tests.patch
```

实际退出码均为 `0`；`patch-stat.log` 显示 5 files、428 insertions，`patch-whitespace.log` 为空（无错误），`git-apply-check.log` 为空（成功无输出）。

### 9.2 L0

- 五个测试文件 `node --check` 全部退出 0，见 `node-check-summary.json`；对应的五个 `node-check-*.log` 为空。
- 文件大小：2433、5005、3935、3307、2708 B，最大 5005 B，低于 20 KB。
- `rg` 扫描五个新增测试中的 `extends`、`@state-holder`、`globalThis`、`process.env`、`require(` 无命中（exit 1 表示无匹配）。
- `git diff --check` 退出 0；补丁白空格检查退出 0。
- 测试文件 SHA-256 见 `test-file-sha256.txt`，与 `patch-file-list.txt` 的五个路径一致。

### 9.3 复验入口

在隔离副本中可按以下顺序复验（只说明实际已执行的定向入口）：

```powershell
node --test --test-concurrency=1 tests/integration/identity/835-circle-link-import.test.mjs
node --test --test-concurrency=1 tests/unit/web/835-batch-runtime-lifecycle.test.mjs
node --test --test-concurrency=1 tests/integration/crawl/617-first-full-restart-retry.test.mjs
node --test --test-concurrency=1 tests/integration/identity/25-mixed-folder-two-first-authors.test.mjs
node --test --test-concurrency=1 tests/integration/b03/479-first-author-archive-target.test.mjs
```

前四项红绿和第五项归档目标绿态已分别保存日志；不作“测试名通过即全条款通过”的推断。

## 10. 未执行和交回主控的事项

- 未运行全量 Node、`npm test`、构建、E2E、全量浏览器、`tools/verify-*` 或隔离构建；
- 未启动/停止生产服务，未运行真实桌面快捷方式，未读取或改写生产库；
- 未访问外站，未使用真实图片、账号、Cookie 或凭据；
- 未提交、推送、清理未跟踪文件或派子代理；
- `461`、历史 44 个浏览器失败和 S1–S13 由在途 `phase2-final-gate-failure-triage` 继续处理，本单不重复其明确纠偏；
- `EA-LAT-SHORTLINK` 继续作为独立短链分诊/阶段门禁事项；
- 23 条矩阵缺证仍归 B02/B04/B05/B10/B12，不因本单被关闭。

本单可交回的下一步是：由主控领取本报告和测试补丁，按已授权流程决定是否将社团独立身份红进入产品整改；批次、混合目录、首次全量、归档目标四组绿态作为候选证据保留到对应阶段启用，不得以本报告代替阶段 L2/L3 或最终收口。

## 11. 证据索引

| 文件 | 内容 |
|---|---|
| `phase2-live-coverage-red/coverage.csv` | 351 条本阶段相关/直接关联条款逐条字段，包含原文、负例、断言、状态和依赖 |
| `phase2-live-coverage-red/coverage-summary.json` | 2308/330/351/115/53 计数和 `substantivePassClaim=false` |
| `phase2-live-coverage-red/cross-stage-gaps.csv` | 23 条现行矩阵缺证及准确阶段去向 |
| `phase2-live-coverage-red/environment.json` | 基线、隔离、哈希和未执行边界 |
| `phase2-live-coverage-red/baseline.txt`、`copy-fingerprint.txt` | 副本指纹与来源 |
| `phase2-live-coverage-red/circle-link-red.log`、`circle-link-red-repeat.log` | 社团唯一身份红态两次 |
| `phase2-live-coverage-red/probe-circle-import.log` | 社团/目录已建但个人账号也存在 |
| `phase2-live-coverage-red/batch-runtime-green.log`、`batch-runtime-green-repeat.log`、`batch-runtime-48-green.log` | 5 项、重复运行和 48 项规模绿态 |
| `phase2-live-coverage-red/firstfull-restart-green.log`、`firstfull-restart-green-repeat.log` | 首次全量重启重试绿态 |
| `phase2-live-coverage-red/mixed-folder-green.log`、`mixed-folder-green-repeat.log` | 混合目录两位首署、未知文件、重复扫描绿态 |
| `phase2-live-coverage-red/archive-target-green.log`、`archive-target-green-repeat.log` | 首作个人目录/纯社团目录分流绿态 |
| `phase2-live-coverage-red/adjacent-*.log`、`adjacent-summary.json` | 60 项主相邻及 8 项通知回归 |
| `phase2-live-coverage-red/baseline-existing*.log` | 既有邻接基线 39/39、38/38 |
| `phase2-live-coverage-red/patch-stat.log`、`patch-file-list.txt`、`patch-whitespace.log`、`git-apply-check.log` | 补丁范围和白空格检查 |
| `phase2-live-coverage-red/node-check-summary.json`、`test-file-sha256.txt` | L0 语法、体积和测试文件哈希 |

本报告中的“红”指隔离副本中的可重复业务断言失败；“绿”指对应断言在该隔离运行中通过；两者都不等于第二阶段总验收。
