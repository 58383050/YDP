# 第二阶段统一快速链独立红态报告

- 日期：2026-12-20
- 执行席：Group（Magpie `group/group`，high）
- 模式：本单按派发时快速链（消耗额度链）的 Group 独立红态职责执行；用户 2026-12-20 0:34 最新裁决已切回常规（节省额度链），保留本单已交付材料与当前会话，不扩大新的 Astra 整改。本报告只记录独立红态事实，不改测试、不改产品、不归因、不构建、不跑 L2/L3、不启动生产
- 范围：仅核 Astra 报告 `report-astra-phase2-fast-unified-test-prep.md`、补丁 `phase2-fast-unified-tests.patch`、逐义务 `phase2-fast-unified-obligations.csv`
- 批次/seq：`BATCH=B02,B03,B04,B05,B07,B08,B10,B12`；`SEQ=26,66,126,461,472,504,505,516,517,518,538,551,562,617,654,835,1046,1098`
- 原会话：`01a28f18-5ee5-70d1-ae03-82597c6b2487` 结束前已留隔离实跑证据；Magpie resume 因 provider `openai`→`magpie` 元数据不一致被拒，本单按技术交接复用原证据并补齐未完成检查与最终报告。

## 结论摘要

本单独立红态核查完成，**不是产品 PASS**。

- 初始实跑：Node 5 文件 10 例，5 绿 5 红；E2E 4 spec 10 例，8 绿 2 红。合计 **13 绿 7 红**，0 skipped、0 flaky。
- 复跑：Node 2 文件 7 例，2 绿 5 红；E2E 2 例，0 绿 2 红。两处红均以 `--workers=1` 重现，**7 个失败用例全部确定性成立**。
- 7 个失败用例归为 **5 个真实产品红点**：B 站数字 UID 造名、自动写入后人工确认未转人工保护、已确认 Y 社团经 D 入口建个人账号、A04 500 泄漏内部码、候选列表 Ctrl+A 冒泡写画师勾选。
- 未发现会使上述红点失效的测试缺陷；发现 2 类**覆盖/链接警告**，见第 5 节，不作为产品红。
- 未修改共享产品、共享测试、有效矩阵或 `dist`；未构建、未跑 L2/L3、未启动生产、未提交或推送。
- 504 真实 X 验证超时缺测、S4 74 待确认证据缺口、第四阶段菜单依赖、阶段 3–6 归属均按事实保留，未判为第二阶段产品红。

## 1. 输入与证据

| 输入 | 实际值 |
|---|---|
| Astra 报告 | `artifacts/B03/circle-y123-20261218/report-astra-phase2-fast-unified-test-prep.md`，6539 B，SHA256 `62AB0E41E695E92C650645E405EB6E12263ED39821B781148D32510F2B2D6658` |
| 测试补丁 | `artifacts/B03/circle-y123-20261218/phase2-fast-unified-tests.patch`，23570 B，SHA256 `BC91863907D4E8CA2F19CDCC7B198DD6FDEB503F56071D6E76C2B46C4452107F` |
| 逐义务 CSV | `artifacts/B03/circle-y123-20261218/phase2-fast-unified-obligations.csv`，2313 数据行，SHA256 `F7829CABCB950918920AAF3BD9FEC1592D4B23A4CEA9F9FF5B9F27F5BAB69F47` |
| 隔离工作副本 | `D:\tmp\r275-phase2-fast-unified-red-20261220-002006` |
| 隔离源树 | 当前 `src` 与隔离副本 SHA256 均为 `D9521622DF8ADF72CD983607E8DCC8077125C32E54D23D1B7CAE68FBDFF73B8B` |
| E2E 构建物 | 复制自 `D:\tmp\r275-phase4-run-20261219\dist`；其源树 SHA256 与当前 `src` 一致；本轮 `build_used=false`，未构建 |
| 证据目录 | `artifacts/B03/circle-y123-20261218/phase2-fast-unified-red/` |

## 2. 补丁完整性与范围

| 检查 | 实际结果 |
|---|---|
| 共享树 `git apply --check --whitespace=error-all` | 退出 0 |
| 隔离副本 `git apply --check --whitespace=error-all` | 退出 0；`logs/apply-check.log` |
| 隔离副本实际应用 | 退出 0；`logs/apply.log` |
| 文件数/行数 | 10 文件，+370/−4 |
| 文件存在与 20 KB | 10/10 存在；最大 `tests/e2e/fixtures/waterfall-env.js` 15310 B；超限 0 |
| 产品/矩阵文件 | 补丁仅含测试与测试夹具；未改 `src/`、`artifacts/acceptance/effective-acceptance.csv`、`source-coverage.csv` 或其历史矩阵 |
| 结构约束 | 未新增 `extends`；未新增 `@state-holder` 或模块级可变状态；测试仅消费公开导出 |
| 文件清单 | `phase2-fast-unified-red/file-inventory.csv`、`patch-integrity.json` |

补充：隔离副本是无 `.git` 的普通副本，`node tools/validate.mjs l0` 的 `git-diff-check` 子步骤因无仓库元数据以 129 退出，validator 整体 exit 1（环境限制，不是代码/测试失败）；证据见 `phase2-fast-unified-red/logs/l0-isolated.log`。20 KB 与 10 个文件存在性已用 `file-inventory.csv` 独立核验，未把该 L0 结果当作产品红或测试红。

## 3. 实跑结果

### 3.1 Node

初始实跑 5 个测试文件，全部使用隔离 `R275_DATA_DIR` 与 `--test-concurrency=1`：

| 测试文件 | 退出 | tests | pass | fail | skipped | 耗时 |
|---|---:|---:|---:|---:|---:|---:|
| `tests/integration/identity/25-mixed-folder-two-first-authors.test.mjs` | 0 | 1 | 1 | 0 | 0 | 1092 ms |
| `tests/integration/identity/544-first-full-ownership.test.mjs` | 0 | 1 | 1 | 0 | 0 | 606 ms |
| `tests/integration/identity/562-account-name-evidence.test.mjs` | 1 | 2 | 0 | 2 | 0 | 858 ms |
| `tests/integration/identity/835-import-identity-boundaries.test.mjs` | 1 | 5 | 2 | 3 | 0 | 1261 ms |
| `tests/unit/b03/1046-artist-hash.test.mjs` | 0 | 1 | 1 | 0 | 0 | 239 ms |

合计 **10 例，5 绿 5 红，0 skipped**。原始命令、输出与逐例状态见 `node-runs.csv`、`node-results.csv`、`logs/*.test.log`；每个 Node 日志首部均记录 `cwd=`、`command=`、`R275_DATA_DIR=` 与实际退出码。

实际命令模板（逐文件替换 `<file>`，`R275_DATA_DIR` 指向本轮隔离数据目录）：

```powershell
node --test --test-concurrency=1 <file>
```

### 3.2 E2E

初始实跑 4 个 spec，均使用隔离数据目录、空闲 `127.0.0.1` 端口和隔离 `dist` 副本，未复用生产服务：

| Run | Spec | 退出 | 结果 | 端口 | 4-worker elapsed | Playwright duration |
|---|---|---:|---|---:|---:|---:|
| 1046 | `tests/e2e/artist-panel/1046-live-identity.spec.js` | 1 | 1 绿 1 红 | 15360 | 12951 ms | 11950.759 ms |
| 3 | `tests/e2e/artist-panel/3-verified-home-readonly.spec.js` | 0 | 1 绿 | 15472 | 7753 ms | 7011.266 ms |
| 510 | `tests/e2e/artist-panel/510-filtered-selection.spec.js` | 0 | 1 绿 | 15335 | 12113 ms | 11233.493 ms |
| 835 | `tests/e2e/artist-panel/835-identify-search.spec.js` | 1 | 5 绿 1 红 | 15415 | 22220 ms | 21468.819 ms |

合计 **10 例，8 绿 2 红，0 skipped、0 flaky**。逐例标题、状态、耗时与首行错误见 `test-results.csv`、`e2e-runs.csv`、`playwright/*.json`；每个 run 记录端口、workers、grep、隔离数据目录、隔离 `dist` 与 stderr 日志。

实际命令模板（逐 spec 替换 `<spec>`；端口由 `findFreePort()` 在 15199–15498 段选取）：

```powershell
node node_modules/@playwright/test/cli.js test <spec> --reporter=json
```

### 3.3 失败项复跑

| 复跑 | 命令 | 退出 | 结果 |
|---|---|---:|---|
| Node 562 | `node --test --test-concurrency=1 tests/integration/identity/562-account-name-evidence.test.mjs` | 1 | 2 例 0 绿 2 红 |
| Node 835 | `node --test --test-concurrency=1 tests/integration/identity/835-import-identity-boundaries.test.mjs` | 1 | 5 例 2 绿 3 红 |
| E2E 1046-A04 | `playwright test .../1046-live-identity.spec.js --grep A04 --workers=1` | 1 | 0 绿 1 红，端口 15283 |
| E2E 835-yid777 | `playwright test .../835-identify-search.spec.js --grep "选择新建画师.*yid777" --workers=1` | 1 | 0 绿 1 红，端口 15252 |

复跑结果与首轮一致；E2E 强制 1 worker 后仍失败，排除 4-worker 竞争导致的偶发。证据：`node-failure-reruns.csv`、`playwright/1046-a04-rerun.json`、`playwright/835-yid777-rerun.json`、对应 `logs/*rerun*.log`。

## 4. 红点明细与真实性

### 4.1 失败用例

| # | 用例/位置 | 实际 | 期望 | 归类 |
|---|---|---|---|---|
| 1 | `tests/integration/identity/562-account-name-evidence.test.mjs:14` | `display='90123'`, `standard='90123'`, `platforms=['90123']` | `display=''`, `standard=null`, `platforms=[]` | 真实产品红：B 站仅数字 UID 被当作用户名/标准名 |
| 2 | `tests/integration/identity/562-account-name-evidence.test.mjs:31` | `hoverNames(...).platformNames=['90123']` | `['甲']`，数字 UID 不占位 | 真实产品红：同根因的悬停名称面 |
| 3 | `tests/integration/identity/835-import-identity-boundaries.test.mjs:30` | `binding_origin='auto'` | `binding_origin='manual'`，且保留 `first_full_done=1` | 真实产品红：自动写入后人工确认未转人工保护 |
| 4 | `tests/integration/identity/835-import-identity-boundaries.test.mjs:90`（`dTag`） | D 账号 `press` 被创建 | `listAllAccounts()=[]` | 真实产品红：已确认 Y 社团经 D 标签入口建个人账号 |
| 5 | `tests/integration/identity/835-import-identity-boundaries.test.mjs:90`（`url`） | D 账号 `press` 被创建 | `listAllAccounts()=[]` | 真实产品红：同根因的 URL 入口 |
| 6 | `tests/e2e/artist-panel/1046-live-identity.spec.js:78` | `"未生效：database_locked"` | 不含 `database_locked` 且含中文 | 真实产品红：A04 500 泄漏内部码 |
| 7 | `tests/e2e/artist-panel/835-identify-search.spec.js:64` | `writes=['http://127.0.0.1:.../api/artists/1/selection']` | `writes=[]` | 真实产品红：候选列表 Ctrl+A 冒泡写画师勾选 |

### 4.2 五个产品红点

1. **B 站数字 UID 造名**（EA-562/564/539，LAT-ACCT-02 负例）：只给 `accountUid='90123'`、无用户名时，产品的 `display_name`、标准名和 `platformNames` 都直接使用数字 UID。该行为违反“无名称不编造、空用户名不占位、侧栏不按 UID 命中”的现行负例；测试的 `562/564` 标签覆盖的是名称面，正向 YWiki 优先与历史旧名检索仍由既有 `562-account-standard-name`、`names` 测试承接，本单未重复。
2. **自动写入后人工确认未转人工保护**（EA-538）：账号先由自动发现写入 `auto`，用户随后在检索结果中确认同一账号，产品的 `binding_origin` 仍为 `auto`。用例同时断言 `first_full_done=1` 不被重置；测试在 provenance 断言处失败，后续 `autoAssociate(...).reason === 'manual_binding_exists'` 保护断言尚未执行。测试把“人工保护”落在现有 `binding_origin` 字段；若整改采用独立保护字段，需由 Astra 说明字段契约并以 `autoAssociate(...).reason` 的可观察行为复跑整文件，不能只看 provenance 字段。
3. **已确认 Y 社团经 D 标签/URL 入口建个人账号**（EA-472-01/02、EA-480）：`createSociety(repo, { name:'press', evidence:[{kind:'site_circle', key:'Y:1'}] })` 后，D 标签 `press` 与 D 标签 URL 两条路径都建出 D 个人账号；期望社团身份独立、个人账号集合为空、社团仍只 1 个、各画师无候选。
4. **A04 500 泄漏内部码**（EA-1046、LAT-ACCT-04）：确认端点返回 500 `{error:'database_locked'}` 时，通知弹窗显示 `"未生效：database_locked"`；期望中文可读、不含内部码、候选仍 `pending`、接受按钮可再次点击并成功。该红与既有 `source-manager.spec.js` 的 500 内部码红同属一个用户可见错误面，但本单不把两处合并为同一测试结论。
5. **候选列表 Ctrl+A 冒泡写画师勾选**（EA-85/510、LAT-M02-04）：搜索候选区聚焦时按 `Ctrl+A`，候选复选框被勾选的同时发出 `/api/artists/1/selection` 写请求；期望候选内全选只作用于候选列表，不改变画师勾选或瀑布流范围。该红在 4-worker 与 1-worker 均可重现。

### 4.3 真实性判定

- 7 个失败均由断言直接给出，不是抛错、超时、缺 fixture 或环境异常；E2E stderr 为空，Node 输出无 skipped。
- 隔离数据目录和端口均为本轮新建；1046/835 复跑强制 `--workers=1` 后仍失败，排除并发干扰。
- 1046 失败是 `expect.soft` 记录后继续执行，仍由 Playwright 标记 failed；不是测试提前崩溃。
- 835 `Ctrl+A` 失败前已确认两个候选复选框都被勾选，说明失败点是额外的画师 selection 写请求，不是候选全选本身未生效。
- 未发现“测试缺陷导致假红”。唯一需要整改后复跑的是 538 用例中尚未到达的后续人工保护断言。

## 5. 测试忠实性与覆盖边界

逐文件结论已落盘 `fidelity-review.csv`；摘要如下：

| 文件 | 用例 | 已执行覆盖 | 忠实性结论 |
|---|---:|---|---|
| `1046-live-identity.spec.js` | 2 | 654 SSE/身份同步与单次目标瀑布流加载；A04 只读入口、500 中文错误、一次重试、候选保持 pending | 对已执行场景忠实；未覆盖 A04 拒绝/Q75、511 轮廓、505 证据 UI、540/548/568/649/942/953 |
| `3-verified-home-readonly.spec.js` | 1 | 3/461 已核实主页只打开一次真实 URL；不写身份、不切范围、不触发抓取；快照不变 | 对 3-01..04、461-03 忠实；未断言 461-01/02 悬停高亮与故障/待确认优先级 |
| `510-filtered-selection.spec.js` | 1 | 85/510 筛选后 Ctrl+A 仅选当前结果；隐藏勾选保留；双计数正确；不额外写隐藏项 | 绿；未覆盖 Shift、改键、视口外、网络失败虚假 0 |
| `835-identify-search.spec.js` | 6 | 835 搜索/新建/导入；640 待识别画师经来源管理首次绑定后默认勾选；85 候选列表 Ctrl+A 不写画师勾选 | 对已执行场景忠实；候选 Ctrl+A 红是真实产品红；505/510/546/547/554/571/662/918/940/951/952 未完整断言 |
| `waterfall-env.js` | 0 | 新增 `identityEvents`，接 `createNotificationWiring` 与 `IDENTITY_CHANGED` | 测试夹具支持，无独立义务；未改产品 |
| `25-mixed-folder-two-first-authors.test.mjs` | 1 | 25 混合目录两位首署作者保持 `pending_identity`；无 fetch scope、无 crawl task；old/rot/mpkg 与重复扫描不丢件 | 对 25/472-02/473/475/478/479 的混合目录负例忠实；主作者独立视图、归属待核入口、548/554/571/640 未由本文件断言 |
| `544-first-full-ownership.test.mjs` | 1 | 544/561/617 旧归属、归档期间迟到的 `first_full_done` 不写回新归属；恢复后当前账号可完成 | 对迟到写回边界忠实；首次全量启动/重启/增量由既有 617 测试承接 |
| `562-account-name-evidence.test.mjs` | 2 | 539/562/564 数字 UID 不生成 display/standard/platformNames；已核实 P 主页的 B 站链接只证明 UID | 对“无名称不编造/空用户名不占位”负例忠实；正向 YWiki、历史别名/旧名检索未在本文件重复 |
| `835-import-identity-boundaries.test.mjs` | 5 | 538 自动写入后人工确认；551 同站第二账号拒绝；1046 合作署名待核/否认；472/480 已确认 Y 社团经 D 标签/URL 不建个人账号 | 对已执行边界忠实；538 的后续 `autoAssociate` 保护断言在 provenance 失败后未到达；537/836/940/942/952/953 未完整断言 |
| `1046-artist-hash.test.mjs` | 1 | 1046 精确 `#/artist/<正安全整数>`；尾随路径、0、负数、`42x`、`42/1`、查询、`1.5`、超安全整数回 home | 对深链精确解析负例忠实；540/548/942/953 生命周期未由本文件断言 |

### 5.1 覆盖/链接警告（不是产品红）

1. **`obligation-patch-links.csv` 是宽关联索引，不是逐断言覆盖表。** 149 行、97 个唯一义务、11 个唯一测试引用；其中 2 个引用是既有测试而非补丁文件：`tests/integration/identity/25-empty-folder.test.mjs`、`tests/integration/library/835-import-folder.test.mjs`，链接表已如实标 `in_patch=False`。`1046-live-identity` 被关联到 22 条义务，但文件实际只有 2 个用例；`3-verified-home` 关联 8 条但只有 1 个用例；`835-identify` 关联 24 条但有 6 个用例。不得用链接条数当作覆盖条数。
2. **部分义务只由既有测试承接，本单未复跑。** 典型为 461-01/02 悬停与故障优先级、511-01..05 单独查看轮廓、505-01..05 证据展开、540/548/942/953 通知生命周期、473/475/478/479 主作者独立视图与归属待核入口、546/547/554/571/640 待识别/默认勾选、617 重启/增量、830 具体条件。CSV 对这些行的结论多为“历史断言绿，待阶段复验”“历史索引待核”“旧局部证据，待复核”，不是本轮 PASS。
3. **538 用例的后续保护断言未执行。** 当前失败在 `binding_origin` 断言（第 30 行），后面的 `autoAssociate(...).reason === 'manual_binding_exists'` 尚未运行；这不影响当前红点的真实性，但整改后应复跑整文件确认人工保护行为，而不只看 provenance 字段。

## 6. 逐义务 CSV 交叉核对

### 6.1 全量映射

| 检查 | 实际 |
|---|---|
| 有效矩阵 | `artifacts/acceptance/effective-acceptance.csv`：2313 数据行 / 2313 唯一 `验收条款ID` |
| 来源覆盖 | `artifacts/acceptance/source-coverage.csv`：1187 数据行 |
| 逐义务 CSV | 2313 数据行 / 2313 唯一 ID |
| 差集 | 有效矩阵缺失 0；逐义务 CSV 多出 0 |
| 新增裁决 | 47 条 `EA-LAT-*` 全部存在 |
| 阶段分布 | 适用 346；依赖 240；非本阶段 1727 |
| 适用行完整性 | 346 条适用行均有“有效条件与负例”“证据位置”“隔离复验入口”；缺失均为 0 |
| 未被本补丁触碰 | 255 条适用行 `补丁关联文件` 为空；本单不宣称第二阶段全覆盖 |
| 链接覆盖 | 97 个唯一义务（91 适用 + 6 依赖）；149 行；11 个唯一测试引用 |
| 适用覆盖率 | 91/346 = 26.3% 的适用义务有本补丁关联；其余保持原状态/原阶段 |

核对明细：`phase2-fast-unified-red/csv-crosscheck.json`。

### 6.2 结论分布

CSV 的“本轮结论”没有把历史通过升级为当前 PASS。适用 346 条的主要分布：

- `历史断言绿，待阶段复验`：203
- `历史索引待核`：66
- `间接引用，待核实际覆盖`：20
- `旧局部证据，待复核`：17
- `关联链路实红，按本行条件复验`：13
- `旧红已有定向绿，未达整项通过`：5
- `89953 独立实红，未整改`：4
- `纯社团原红已定向绿，跨入口待验`：4
- `本地证据待复验；X 真验超时缺测`：5
- 其余：过程声明 2、旧静态索引不足 2、历史局部补负例 2、部分旧绿 1、第四阶段归档 1 等

其中 13 条“关联链路实红”集中在 EA-26、EA-126、EA-505-01..04、EA-513-01..05、EA-562/564；4 条“89953 独立实红”为 LAT-ACCT-01..04；4 条“纯社团原红已定向绿”为 EA-472-01/02、LAT-M02-01/03。它们均不是本轮新增的全量通过结论。

### 6.3 新增裁决与未决项

- 47 条 `EA-LAT-*` 全部在 CSV 中有独立行；11 条被本补丁链接：`LAT-ACCT-01/02/04`、`LAT-ADJ-01/02/03`、`LAT-M02-01/02/03/04`、`LAT-PRIORITY`。
- `LAT-ACCT-01/02` 的完整正向重算与平台排序仍标“89953 独立实红，未整改”；本单的 562 用例只补数字 UID 负例，不等于两项已完成。
- `LAT-ACCT-03` 仍为“89953 独立实红，未整改”，本补丁未链接、未复跑；不得以 1046 回执场景替代。
- `LAT-ACCT-04` 由 1046 A04 红点直接复现；500 内部码未整改。
- `LAT-ACCT-05` 为依赖（第四阶段归档 3 红，未启用），不判为第二阶段产品红。

### 6.4 保留的缺口

- **504 真实 X 验证**：EA-504-01..05 均标“本地证据待复验；X 真验超时缺测”，记录 45 秒超时且本轮不重试；不计为第二阶段产品红。
- **S4 74 待确认**：EA-1046、EA-540、EA-548、EA-942、EA-953 等行保留“S4 31 例仅生命周期，74 为聚合观察，需逐候选证据”的说明；不把 pending 74 当作自动减数目标，也不判为产品红。
- **第四阶段菜单**：EA-LAT-ACCT-05 为依赖，3 条测试红归档待启用；不提前施工、不混入第二阶段。
- **阶段 3–6**：1727 条非本阶段行保持“未执行，归原模块”；本单不据此判断这些阶段。

### 6.5 重复施工

未发现重复施工。一个义务多个测试引用时，实际是互补面，例如 510 的画师列表 Ctrl+A 与 835 的候选列表 Ctrl+A、1046 的 UI 通知与 835 的后端候选状态、25 的混合目录与 835 的 D 入口社团隔离。`obligation-patch-links.csv` 的去重键为“义务 ID + 测试引用”，未把同一断言复制成多条独立义务。

### 6.6 矩阵修改

本补丁不含矩阵文件；`effective-acceptance.csv` 与 `source-coverage.csv` 未被本单修改。工作树中其他既有矩阵改动不是本补丁产生的，未纳入本轮结论。CSV 是逐义务审查账，不是对有效矩阵的覆盖写入。

## 7. 后续去向

| 项 | 去向 |
|---|---|
| 5 个真实产品红点、7 个失败用例 | 主控只核实并记录本单事实。按用户 2026-12-20 最新模式裁决，不扩大或自动新派 Astra 产品整改；已有明确裁决的问题按常规链推进，产品整改待用户统一裁决和明确授权，测试问题由 Group 按常规链处理。 |
| 538 后续 `autoAssociate` 保护断言 | 按获准整改后的复跑要求保留；当前红点仍成立。 |
| 255 条未被本补丁触碰的适用义务 | 保持原 CSV 状态；不属于本快速链的“全部已覆盖”，留待所属阶段/最终 L3 逐项核。 |
| 504 真实 X 验证 | 保留缺测；按用户既有受控入口另行取证，不反复请求、不以旧 `valid` 代替。 |
| S4 74 聚合观察 | 保留缺口；需逐候选证据、年龄和就绪状态，不能用强绑或降数代替。 |
| 第四阶段菜单 | 等待阶段启用与冲突核对；本单不施工。 |
| 阶段 3–6 | 按原归属保留；本单不判。 |

## 8. 结论

本单作为“第二阶段唯一 Astra 会话测试独立红态”已完成：

- 补丁可应用、范围仅测试、10 文件均存在且未超 20 KB；
- 20 个初始用例 13 绿 7 红，7 红在隔离副本复跑一致；
- 7 红对应 5 个真实产品红点，未发现使红点失效的测试缺陷；
- 2313 条有效义务全部有对应 CSV 行，47 条新增裁决全部存在，346 条适用义务均有条件/证据/复验入口；
- 504、S4 74、第四阶段菜单、阶段 3–6 缺口均按事实保留；
- 未改共享产品/测试/矩阵，未构建、未跑 L2/L3、未启动生产、未提交或推送。

**流程结论：独立红态核查完成。产品结论：不是 PASS，7 个真实红点保留待主控按最新模式裁决及获准流程处置；本单不自动续接 Astra。**

## 9. 证据索引

- `phase2-fast-unified-red/run-summary.json`：初始/复跑汇总
- `phase2-fast-unified-red/node-runs.csv`、`node-results.csv`、`node-failure-reruns.csv`
- `phase2-fast-unified-red/e2e-runs.csv`、`test-results.csv`
- `phase2-fast-unified-red/file-inventory.csv`、`patch-integrity.json`、`isolation.json`
- `phase2-fast-unified-red/csv-crosscheck.json`
- `phase2-fast-unified-red/fidelity-review.csv`
- `phase2-fast-unified-red/obligation-patch-links.csv`
- `phase2-fast-unified-red/playwright/*.json`、`playwright-run-*/`、`playwright-rerun-*/`
- `phase2-fast-unified-red/logs/*.log`
- `magpie-group-phase2-fast-unified-red.log`（原会话完整日志）
- `magpie-group-phase2-fast-unified-red-resume.log`（resume 被拒记录）
