# R275 第二阶段最终独立全量门禁报告

- 日期：2026-12-19（Asia/Shanghai）
- 额度模式：节省额度链（默认）
- 派单：`artifacts/B03/circle-y123-20261218/dispatch-group-phase2-final-full-gate.md`
- 结论：**NOT PASS（门禁未通过）**
- 原因：全量 Node 仍有 1 个失败；全量 Playwright 仍有 44 个失败，单 worker 复验仍有 43 个稳定失败；门禁期间工作树基线发生并行变更。不得以历史 44 项定向复验全绿、结构校验 PASS 或构建 PASS 替代全量功能通过。

## 0. 结论摘要

本轮只读产品、测试、配置、原件及运行环境，仅写本报告与 `artifacts/B03/circle-y123-20261218/phase2-final-full-gate/` 证据。未修改产品/测试/配置，未访问生产数据或凭据，未写入共享 `dist`，未启动或停止生产服务，未提交、未推送、未清理并行工作。

| 项目 | 实际结果 | 判定 |
|---|---|---:|
| 全量 Node（隔离副本，串行） | tests 3994 / pass 3992 / fail 1 / skipped 1；exit 1 | **FAIL** |
| 历史 44 项对应 35 个文件定向复验 | tests 142 / pass 142 / fail 0 / skipped 0；exit 0 | 通过（定向） |
| 全量 Playwright（4 workers） | 450 passed / 44 failed；exit 1 | **FAIL** |
| 失败 Playwright spec 单 worker 复验 | 99 passed / 43 failed；exit 1；分页 1 条恢复通过 | **FAIL（未闭合）** |
| 461 单文件复验 | tests 7 / pass 6 / fail 1；exit 1 | **FAIL** |
| 隔离副本构建 | `npm.cmd run build` exit 0；生成副本 `dist/web` | 通过（副本） |
| 原件核查 | `PASS_PACKAGE_CHECKS_ONLY`；exit 0 | 通过（仅原件检查） |
| 批计划/历史过渡排期/B03、B11、B12 批表 | 全部 PASS | 通过（结构） |
| `verify-readers` | `ZERO_READER 0 / TEST_ONLY 74 / 通过 2368`；exit 0 | 通过（结构索引） |
| 20KB 扫描 | 1980 个代码文件，0 个超过 20000B | 通过 |
| 真实工作树 `git diff --check` / cached | 均 exit 0，0 字节输出 | 通过 |
| `export-contract` 快照 | modules=591，seq=434/30，missing=2（124,125），state=43 | 结构索引 |

“历史 44 项定向复验全绿”只证明这 35 个历史失败文件在当前副本中不再复现；它不覆盖全量 3994 个测试，也不覆盖浏览器失败。

## 1. 基线、隔离副本与不可变边界

### 1.1 起始基线

- HEAD：`d3ab260e4c280d7ecee1f7d53bf66c84c2ed1992`
- 分支：`main...origin/main [ahead 1]`
- 基线清单：`artifacts/B03/circle-y123-20261218/phase2-final-recheck-baseline.csv`
- 基线行数：2146
- 基线 SHA256：`7123AC964A0D7F0292B90E6A2B040ADC218C56076FC7A85C410E67C733EC9D3F`
- 起始逐文件核验：2146/2146 MATCH；见 `phase2-final-full-gate/baseline-check.json`、`baseline-current-hashes.csv`

### 1.2 隔离运行环境

- 隔离工程副本：`D:\tmp\r275-phase2-final-full-gate-20261219-1926\repo`
- 副本构建物：`D:\tmp\r275-phase2-final-full-gate-20261219-1926\repo\dist\web`
- Node：`v24.21.0`
- Python：`3.10.3`
- Node 全量数据目录：`D:\tmp\r275-phase2-final-full-gate-20261219-1926\data\node-final`
- Node 定向数据目录：`D:\tmp\r275-phase2-final-full-gate-20261219-1926\data\prior44`
- Node 461 数据目录：`D:\tmp\r275-phase2-final-full-gate-20261219-1926\data\461-recheck`
- Playwright 数据目录：`D:\tmp\r275-phase2-final-full-gate-20261219-1926\data\e2e`、`data\e2e-rerun2`
- Node 端口：`R275_PORT=0`；Playwright 使用 `127.0.0.1:15199`
- 每轮执行前清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 及大小写变体，并清除既有 `R275_*`；定向测试设置 `R275_DATA_DIR`、`R275_LIBRARY_ROOT`、`R275_PORT=0`
- Playwright 设置 `R275_E2E_WEB_ROOT` 为副本内 `dist\web`；未使用生产 `.data`、账号、Cookie、图片或数据库

### 1.3 基线漂移（必须记录）

门禁期间工作树被并行工作改动。最终基线复核为：

```text
Total 2146
Match 2143
Changed 3
Missing 0
```

变更文件：

| 文件 | 起始 SHA256（基线） | 最终实际大小 | 发现时间 |
|---|---|---:|---|
| `AGENTS.md` | `A8FAF839...A331` | 32412 | 20:30:53 |
| `package.json` | `69120599...9C3D` | 1344 | 20:38:59 |
| `tests/e2e/fixtures/proof.js` | `DA1A245D...6DE4` | 3091 | 20:39:09 |

另有并行新增未跟踪文件 `tools/validate.mjs`（14502B，20:45:45），不在起始 2146 文件清单中。

核对结果：

- `src/**` 与起始基线仍全部 MATCH；本次 Node 与产品结构结果仍对应同一产品源码基线。
- `AGENTS.md` 是流程文档变更；`package.json` 改变测试脚本入口；`proof.js` 改变 E2E 截图夹具并要求 `R275_E2E_SCREENSHOTS`。
- 因此当前工作树已不是起始 2146 文件的逐字节同一状态。本报告不宣称“当前工作树最终 PASS”；全量 Playwright 首次运行的原始基线是变更前副本，单 worker 复验也跨越了 `proof.js` 变更时间。
- 未回滚、覆盖或清理上述并行改动；未改动 `NUL` 或其他未跟踪并行内容。

证据：`phase2-final-full-gate/baseline-recheck.json`、`baseline-drift.json`、`git-status-final.txt`。

## 2. 实际命令与结果

### 2.1 副本构建与 JXL 预检

在隔离副本执行：

```powershell
npm.cmd run build
```

结果：exit 0，耗时 18.6s，生成副本 `dist\web`，`DistBytes=1552679`。证据：`build.log`、`build-result.json`。

```powershell
npm.cmd run preflight:jxl
```

结果：exit 0，`JXL_DECODER_READY command=ffmpeg`。证据：`preflight-jxl.log`。

### 2.2 全量 Node

在隔离副本执行：

```powershell
node --test --test-concurrency=1
```

结果：

```text
tests 3994
pass 3992
fail 1
cancelled 0
skipped 1
todo 0
exit 1
```

日志：`phase2-final-full-gate/node-test-final.log`

机器结果：`phase2-final-full-gate/node-test-final-result.json`（耗时 1562.3s，数据目录 `data\node-final`，端口 `0`）。

该默认发现包含 `tests/**/*.test.mjs`、`tests/**/*.test.js` 及 `tests/tools/`；日志中实际可见 `multibatch: emitScope/parseScope/deriveSeq`、`effective: CSV`、`verify-schedule: 默认过渡模式`、`scope-gate: tools/` 等工具测试，故不是只跑了旧 `.test.js` 子集。

唯一失败：

- 文件：`tests/integration/artist-panel/461-verified-home-link.test.mjs:149`
- 用例：`461/F-01 cross_link 主页证据只认可信主机与同一 UID`
- 断言：`verifiedHomepageUrl(..., null)` 应返回 `null`
- 实际：`https://www.pixiv.net/users/12345`
- 初步位置：`src/server/platform/profile.js:81-103` 的 `parseHomepageUrl`；在没有 base origin 时仍对可信 Pixiv 主机执行 `/users/<uid>` 身份解析；`src/server/identity/account-homepage.js:8-19` 经 `isAccountHomepage` 消费该结果。
- 当前状态：**未修复、未定性为历史问题、不得销账**；需主控按节省额度链分诊并决定测试/产品后续。

唯一跳过：

- `tests/integration/platform/504-gallery-verification.test.mjs:7`
- 原因：未设置 `R275_X_COOKIE_FILE`，没有真实 X 凭据；按隔离要求未复制或读取生产凭据。
- 这是环境跳过，不是通过，也不能算产品验证完成。

### 2.3 历史 44 项对应文件定向复验

从旧分诊报告提取 35 个文件（44 个原失败项对应文件），在隔离副本、清代理、独立数据目录和副本构建物下执行：

```powershell
node --test --test-concurrency=1 <prior44-test-files.txt 中 35 个文件>
```

结果：

```text
tests 142
pass 142
fail 0
cancelled 0
skipped 0
exit 0
```

耗时 166.2s。证据：`prior44-recheck.log`、`prior44-recheck-result.json`、`prior44-test-files.txt`。

该结果说明：旧 44 项在当前产品/测试副本的这 35 个文件范围内不再复现；不表示全量 3994 项无失败。

### 2.4 461 单文件复核

```powershell
node --test --test-concurrency=1 tests/integration/artist-panel/461-verified-home-link.test.mjs
```

结果：tests 7 / pass 6 / fail 1 / skipped 0 / exit 1。证据：`node-test-461.log`、`node-test-461-result.json`。

### 2.5 浏览器测试

全量 Playwright 使用仓库既有 `playwright.config.js` 的 4 workers、系统 Chrome、`127.0.0.1:15199`：

```powershell
npm run test:e2e
```

结果：

```text
450 passed
44 failed
exit 1
```

日志：`phase2-final-full-gate/playwright-e2e.log`

机器结果：`phase2-final-full-gate/playwright-e2e-result.json`（耗时 413.6s，隔离数据目录 `data\e2e`，副本 `dist\web`）。

随后对全量失败的 22 个 spec 做单 worker 复验：

```powershell
npx playwright test --workers=1 <playwright-failing-specs.txt 中 22 个 spec>
```

第一次尝试因 Windows 反斜杠被 Playwright 当作正则而输出 `No tests found`，不计为测试结果；改为正斜杠相对路径后实际执行：

```text
99 passed
43 failed
exit 1
```

结果：`playwright-failing-specs-workers1-r2.log`、`playwright-failing-specs-workers1-r2-result.json`。

全量 44 条中的 `waterfall/24-paging.spec.js` 在单 worker 下通过；其余 43 条仍稳定失败。该事实说明至少有一条存在并发/时序敏感，但 43 条不能据此归为环境问题。

### 2.6 原件、结构、体积与快照

| 检查 | 命令/范围 | 实际结果 |
|---|---|---|
| 原件核查 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0；`PASS_PACKAGE_CHECKS_ONLY`，files 102，G 536，nonG 572，do_not_reask 123 |
| 批计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 历史过渡排期 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 历史后发 19；历史过渡模式，未验证有效矩阵）` |
| B03 批表 | `node tools/verify-batch-table.mjs B03` | `PASS BATCH-TABLE B03`，196/196 |
| B11 批表 | `node tools/verify-batch-table.mjs B11` | `PASS BATCH-TABLE B11`，16/16 |
| B12 批表 | `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，162/162 |
| 读者 | `node tools/verify-readers.mjs` | exit 0；`ZERO_READER 0 / TEST_ONLY 74 / 通过 2368`，`PASS ZERO-READER keys=2442` |
| 20KB | `src`、`tests`、`tools` 及根代码扩展名扫描 | 1980 文件，最大 19926B，0 超限 |
| 真实 diff | `git diff --check` | exit 0，0 字节 |
| 暂存 diff | `git diff --cached --check` | exit 0，0 字节 |
| 归属快照 | `node tools/export-contract.mjs --out ...` | modules=591，seq=434/30，missing=2（124,125），state=43；374539B，SHA256 `C6854BA46ED093A72307A4A4AC70E1ABF18383DE4C30068AFEC3B882FAB69BC4` |

说明：

- `verify-schedule` 的 PASS 明确是历史过渡模式，不能冒充当前有效矩阵或 1120 条全量语义验收通过。
- 当前有效矩阵仍处于候选核查边界；本报告没有用 `effective-acceptance.csv` 替代逐条语义验收。
- `verify-readers` 的 `TEST_ONLY 74` 是索引分类，不等于零读者；`ZERO_READER 0` 才对应无读者结果。`export-contract` 只作结构索引，不解析中文散文，也不证明业务语义。
- 20KB 扫描排除只读 `_intake/sources` 参考区；扫描范围见 `over-20kb-final-summary.json`。

## 3. 历史 44 项逐项现状

历史分诊原文见 `report-group-phase2-full-gate-triage.md`。下表的“本轮现状”全部来自 `prior44-recheck.log` 的 35 文件/142 用例定向复验；“历史分类”保留旧报告的分类，不把旧结论自动升级为本轮最终根因。

| # | 历史失败文件/用例 | 历史分类 | 本轮现状 |
|---:|---|---|---|
| 1 | `tests/integration/b03/1006-error-entry-real-chain.test.mjs` | 测试自身/历史问题 | PASS（35 文件定向复验） |
| 2 | `tests/integration/b12/831-short-link-endpoint-trust.test.mjs` | 待裁决/规则冲突 | PASS；本副本按当前实现执行 |
| 3 | `tests/integration/b12/831-short-link-endpoint-trust.test.mjs` | 待裁决/规则冲突 | PASS；本副本按当前实现执行 |
| 4 | `tests/integration/b12/831-short-link-endpoint-trust.test.mjs` | 待裁决/规则冲突 | PASS；本副本按当前实现执行 |
| 5 | `tests/integration/b12/831-unknown-format-stays-unknown.test.mjs` | 待裁决/规则冲突 | PASS；本副本按当前实现执行 |
| 6 | `tests/integration/b12/835-short-link-work.test.mjs` | 旧裁决导致过时 | PASS；保留人工绑定语义 |
| 7 | `tests/integration/b12/888-preview-detail-rotates.test.mjs` | 环境/缺构建物 | PASS；副本构建后运行 |
| 8 | `tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs` | 环境/缺构建物 | PASS；副本构建后运行 |
| 9 | `tests/integration/b12/945-archive-confirmed-chrome.test.mjs` | 环境/缺构建物 | PASS；副本构建后运行 |
| 10 | `tests/integration/backup/773-corrupt-recovery-mode.test.js` | 测试自身/历史旧库 | PASS；当前夹具运行通过 |
| 11 | `tests/integration/backup/781-cross-day-startup.test.mjs` | 环境/缺构建物 | PASS；副本首页可访问 |
| 12 | `tests/integration/crawl/1098-catalog-start.test.mjs` | 旧裁决导致过时 | PASS |
| 13 | `tests/integration/crawl/615-grill-yield.test.mjs` | 测试自身 | PASS |
| 14 | `tests/integration/download/1066-pixiv-unknown-size.test.js` | 环境/代理 | PASS；清代理隔离 |
| 15 | `tests/integration/download/1066-response-bound-version-race.test.js` | 测试夹具 | PASS |
| 16 | `tests/integration/download/1066-response-bound-version-race.test.js` | 测试夹具 | PASS |
| 17 | `tests/integration/download/708-preview-overwrite.test.mjs` | 旧裁决导致过时 | PASS |
| 18 | `tests/integration/identity/1098-startup-pixiv-authorization.test.mjs` | 测试自身/时序 | PASS |
| 19 | `tests/integration/identity/1098-startup-pixiv-authorization.test.mjs` | 测试自身/时序 | PASS |
| 20 | `tests/integration/identity/25-real-startup.test.mjs` | 旧真实缺陷候选 | PASS；本轮未复现原阻塞 |
| 21 | `tests/integration/identity/25-startup-profile-sync.test.mjs` | 测试自身/旧读面 | PASS |
| 22 | `tests/integration/identity/25-startup-profile-sync.test.mjs` | 测试自身/旧读面 | PASS |
| 23 | `tests/integration/identity/schema-negative.test.js` | 测试自身/静态词面 | PASS |
| 24 | `tests/integration/image/80-desktop-entry-jxl.test.mjs` | 环境/缺构建物 | PASS；副本构建后运行 |
| 25 | `tests/integration/import/789-readonly-prepare.test.js` | 测试自身/历史旧库 | PASS |
| 26 | `tests/integration/library/640-fast-start.test.mjs` | 旧裁决导致过时 | PASS；保留检查期待处理语义 |
| 27 | `tests/integration/notifications/1046-artist-display.test.mjs` | 测试自身/旧夹具 | PASS |
| 28 | `tests/integration/notifications/1046-binding-candidate-view.test.js` | 旧裁决导致过时 | PASS |
| 29 | `tests/integration/notifications/1046-notification-run-history.test.js` | 测试自身/旧夹具 | PASS |
| 30 | `tests/integration/notifications/25-candidate-preview.test.mjs` | 测试自身/旧夹具 | PASS |
| 31 | `tests/integration/notifications/25-candidate-preview.test.mjs` | 测试自身/旧夹具 | PASS |
| 32 | `tests/integration/platform/1098-unified-ports.test.mjs` | 测试自身/历史旧库 | PASS |
| 33 | `tests/integration/platform/239-site-isolation.test.mjs` | 旧裁决导致过时 | PASS |
| 34 | `tests/integration/restore/801-pending-terminal-no-retry.test.js` | 旧真实缺陷候选 | PASS；本轮截断/并发用例通过 |
| 35 | `tests/unit/b11/44-localhost-only.test.mjs` | 测试自身/正则 | PASS |
| 36 | `tests/unit/b12/835-homepage-evidence.test.mjs` | 旧裁决导致过时 | PASS |
| 37 | `tests/unit/b12/835-input-kinds.test.mjs` | 旧裁决导致过时 | PASS |
| 38 | `tests/unit/b12/946-debt11-production-baseurl.test.mjs` | 环境/代理 | PASS；清代理隔离 |
| 39 | `tests/unit/download/1066-stream-no-content-length.test.js` | 环境/代理 | PASS；清代理隔离 |
| 40 | `tests/unit/download/1066-stream-no-content-length.test.js` | 环境/代理 | PASS；清代理隔离 |
| 41 | `tests/unit/download/1066-streaming-transfer.test.js` | 环境/代理 | PASS；清代理隔离 |
| 42 | `tests/unit/download/1066-streaming-transfer.test.js` | 环境/代理 | PASS；清代理隔离 |
| 43 | `tests/unit/download/1066-streaming-transfer.test.js` | 环境/代理 | PASS；清代理隔离 |
| 44 | `tests/unit/platform/egress-whitelist.test.js` | 旧裁决导致过时 | PASS；同源/外网负例仍在 |

边界：第 20、34 项曾在旧报告中被列为“真实缺陷候选/证据不足”；当前定向结果只说明原失败在当前副本未复现，不能反推所有真实环境场景已永久关闭，也不能替代后续实机或全量语义裁定。

## 4. 本轮已交付的测试纠偏与红绿

延续已归档的纠偏结论：

- `tests/integration/b12/946-success-window-original-port.test.mjs`：4/4 通过；
- `tests/integration/image/80-static-formats-chain.test.js`：8/8 通过；
- `tests/integration/library/640-fast-start.test.mjs` 与相邻 640 启动扫描：22/22 通过；
- `tests/integration/restore/801-pending-terminal-no-retry.test.js`：3/3 通过；
- 946+80 合并定向：12/12 通过。

证据来源：`report-group-phase2-green-regression-triage.md` 及其 `phase2-green-regression-triage/` 原始红绿日志。本轮全量 Node 没有再把 946/80 列入失败；历史 44 项定向复验也没有把两者列入失败。该段仍不等于全量 Node PASS。

## 5. Playwright 失败事实与边界

### 5.1 全量 44 条失败

全量 4 workers 日志失败列表及单 worker 对应结果：

| 失败文件/场景 | 全量 | 单 worker | 事实边界 |
|---|---:|---:|---|
| `account-buttons-interaction.spec.js`（零出网悬停） | 1 | 1 | 账号菜单项遮挡悬停目标，700ms/30s 超时；未改 UI 或断言 |
| `account-buttons-visual.spec.js`（紫点位置） | 1 | 1 | 紫点底边 329 > 下一按钮 213；需后续核实布局/旧行面 |
| `artist-panel/835-identify-search.spec.js` | 6 | 6 | `binding_origin` 实际 `manual`，测试仍要求 `auto`；另有候选/select 交互超时 |
| `artist-panel/other-sources.spec.js` | 7 | 7 | 当前行面没有 `other-sources-*` 入口；需对照当前“去其他来源按钮”裁决与真实入口 |
| `artist-panel/panel-shell.spec.js` | 2 | 2 | 标签实际 `DA/PB1/PB2/YA`，旧断言 `P1/P2/Y/D`；精确 UID 检索返回 0 行 |
| `artist-panel/row-state.spec.js` | 4 | 4 | 缺 `fetch-date-*`；名称 title/aria 为空；来源标签为 `PB*`；需区分旧裁决/现有 DOM |
| `artist-panel/selection.spec.js` | 2 | 2 | 额外出现 `/api/artist-panel`、`/api/waterfall/refresh`；目标调用读成 `null` |
| `artist-panel/source-manager.spec.js` | 2 | 2 | 回执实际“已添加 新增来源查看画师”；证据项多一个空格，均与旧精确文案不匹配 |
| `dashboard/1098-danbooru-cookie-import.spec.js` | 1 | 1 | 端口账号显示 `not_found`，未出现“平台绑定/登录有效” |
| `dashboard/1098-pixiv-port-login-forbidden.spec.js` | 1 | 1 | 同上，端口账号 `not_found` |
| `dashboard/1098-port-account-note.spec.js` | 2 | 2 | 登录按钮不可用/端口账号 `not_found` |
| `dashboard/results-kpi.spec.js` | 1 | 1 | 圆角实际 `10px`，旧断言 `6px` |
| `review-workbench-failure.spec.js` | 1 | 1 | 刷新核对后状态仍“待核”，旧断言“已解决” |
| `review-workbench-list.spec.js` | 1 | 1 | 备注保存后没有 `review-item-feedback` |
| `settings/515-priority-save.spec.js` | 1 | 1 | 浏览器被关闭/页面条件超时；优先键定位未完成 |
| `settings/84-preference-refresh.spec.js` | 2 | 2 | 找不到 `preference-preview` |
| `waterfall/24-paging.spec.js` | 1 | 0 | 单 worker 恢复通过；全量下表现为并发/时序敏感 |
| `waterfall/612-artist-shortcuts.spec.js` | 1 | 1 | 画师标签数实际 2，旧断言 1 |
| `waterfall/622-cover-failure-placeholder.spec.js` | 3 | 3 | 找不到封面失败重试按钮；未证明是旧断言还是产品缺口 |
| `waterfall/cluster.spec.js` | 1 | 1 | 簇角标 `top=602px`，旧断言 `0px`；需 UI 事实核查 |
| `waterfall/preview.spec.js` | 2 | 2 | 预览失败文案可见但 `preview-placeholder` 不存在 |
| `waterfall/rotate-download.spec.js` | 1 | 1 | `preview-zoom-out` 不存在，30s 超时 |

完整原始失败块见 `playwright-e2e.log`、`playwright-failure-blocks.txt`、`playwright-workers1-failure-summary.txt`。

### 5.2 不能做出的结论

- 不能把 44 条全部归为旧测试；其中多条可能是当前产品缺口或当前 UI 契约变化，必须由主控按实际裁决继续分诊。
- 不能把单 worker 的 43 条全部归为并发；相反，单 worker 排除了部分并发后仍有 43 条，说明失败主要是稳定断言/产品事实。
- 不能把 `24-paging` 的单 worker 通过写成“全量通过”；全量 4 workers 下它仍失败。
- 不能把 `river`、`other-sources`、`fetch-date`、标签数量等单独失败直接认定产品缺陷；它们与当前长期裁决和旧 UI 断言存在明显冲突，需逐条核对。

## 6. 结构、调用面与五项独立核查

### 6.1 直接消费方

产品 `src/**` 与起始基线逐字节一致，因此沿用前一轮独立 import 反查的 `call-surface.csv` 仍然对应本轮产品源码。该表不是 `export-contract` 的机械导出清单，而是按实际 import 路径找到的直接消费方；关键结果：

| 模块 | src 直接消费方数 | test 直接消费方数 | 代表直接消费方 |
|---|---:|---:|---|
| `src/server/download/card-resolver.js` | 0 | 14 | 下载/通知相关测试；产品侧由外层工厂装配 |
| `src/server/download/domain.js` | 1 | 4 | `src/server/wiring/download-domain.js` |
| `src/server/identity/credit-import.js` | 1 | 4 | `src/server/main.js` |
| `src/server/identity/input-resolve.js` | 1 | 5 | `src/server/wiring/startup-identity.js` |
| `src/server/identity/startup-samples.js` | 1 | 5 | `src/server/wiring/startup-jobs.js` |
| `src/server/image/format.js` | 8 | 6 | cover、download、identity、adapters、preview、restore、similarity |
| `src/server/library/routes.js` | 2 | 21 | `src/server/http/routes.js`、`src/server/main.js` |
| `src/server/main.js` | 2 | 47 | `src/server/http/routes.js`、`src/server/wiring/download-domain.js` |
| `src/server/platform/profile.js` | 8 | 8 | account-health、artist-panel、identity、profile-cache |
| `src/server/waterfall/order.js` | 0 | 5 | 相似度/瀑布流测试 |
| `src/server/waterfall/repository.js` | 0 | 4 | 瀑布流/分页测试 |
| `src/server/waterfall/view.js` | 0 | 3 | 瀑布流/相似度测试 |

完整列表：`artifacts/B03/circle-y123-20261218/phase2-gates-independent-green/env/call-surface.csv`。

本轮结构快照复核：`modules=591`、`stateHolders=43`；`verify-readers` 0 个 ZERO_READER。当前变更产品文件中实际可见 5 处 `@state-holder` 登记（`backup/daily.js` 1、`crawl/port-observer.js` 2、`identity/fetch-scope.js` 2），均出现在快照索引中；未在 69 个变更产品文件中发现 `extends` 命中。

### 6.2 五项最高要求

1. **功能完整：不成立。** 461 的主页 origin 负例失败，浏览器仍有 44 条（单 worker 43 条）失败；历史 44 项定向复验和结构 PASS 不能替代。
2. **模块化：结构证据通过，整体不能据 PASS。** 直接消费方表、`verify-readers` ZERO_READER 0、stateHolders 43、20KB 0 超限、未发现变更产品文件新增 `extends`。但没有用结构 PASS 抵消功能失败。
3. **禁止补丁套补丁：本单未改产品，无法据本轮验证历史整改没有双实现。** 只在现有基线上做只读事实核对，不对历史整改作新的完成宣告。
4. **禁止不存在判定：结构索引通过，但不是业务语义证明。** `verify-readers` 只证明索引层面的 reader 分布；当前 `TEST_ONLY 74` 不当作零读者。
5. **修改空间：通过当前体积/空白检查。** 1980 文件、最大 19926B、0 超限，真实 `git diff --check` 和 cached 均为 0 字节；但不抵消功能失败。

## 7. 当前未闭合事项

| 事项 | 状态 | 去向 |
|---|---|---|
| `461/F-01` 无 base origin 主页解析 | Node 单红；位置已给出 | 主控分诊；产品/测试责任待裁决 |
| 全量 Playwright 44 条/单 worker 43 条 | 未闭合 | 需按实际裁决逐条分诊；不能直接提交发布 |
| 门禁期间基线漂移 | 已记录；未覆盖/回滚 | 主控确认并行工作归属后再决定是否需要基于最终基线重跑 |
| `504` 真实 X 凭据 | 环境 skip | 需要隔离合成/专用测试凭据，不能读生产 Cookie |
| 历史 44 项 | 35 文件定向复验绿 | 仅定向材料，不替代全量 |
| 当前有效矩阵/全量语义 | 未宣称通过 | 仍按候选核查与全量有效义务另行收口 |

## 8. 证据目录

目录：`artifacts/B03/circle-y123-20261218/phase2-final-full-gate/`

| 文件 | 内容 |
|---|---|
| `environment.json` | Node/Python/HEAD/基线/代理初始环境 |
| `baseline-check.json` / `baseline-current-hashes.csv` | 起始 2146/2146 逐文件核对 |
| `baseline-recheck.json` / `baseline-drift.json` | 最终 2143/2146 与并行漂移 |
| `build.log` / `build-result.json` | 副本构建 |
| `preflight-jxl.log` | JXL 预检 |
| `node-test-final.log` / `node-test-final-result.json` | 全量 Node |
| `prior44-test-files.txt` / `prior44-recheck.log` / `prior44-recheck-result.json` | 历史 44 项定向复验 |
| `node-test-461.log` / `node-test-461-result.json` | 461 单红复验 |
| `playwright-e2e.log` / `playwright-e2e-result.json` | 全量 Playwright |
| `playwright-failing-specs.txt` | 全量失败 22 个 spec 清单 |
| `playwright-failing-specs-workers1-r2.log` / `playwright-failing-specs-workers1-r2-result.json` | 单 worker 复验 |
| `playwright-failure-blocks.txt` / `playwright-workers1-failure-summary.txt` | 失败块与摘要 |
| `original-check.log` / `original-check-result.json` | 原件核查 |
| `verify-batch-plan.log` / `verify-schedule.log` | 批计划与历史过渡排期 |
| `verify-batch-table-B03.log` / `B11.log` / `B12.log` | 三批表 |
| `verify-readers.log` | 读者结构索引 |
| `20kb-code-inventory.csv` / `over-20kb-final-summary.json` | 体积扫描 |
| `git-diff-check-final.log` / `git-diff-cached-check-final.log` | 真实工作树 diff 空白检查 |
| `git-status-final.txt` / `git-final-result.json` | 最终状态与退出码 |
| `final-post-report-check.json` / `git-status-after-report.txt` | 报告落盘后的最终复核 |
| `artifacts/B03/circle-y123-20261218/phase2-final-full-gate-contract.json` | 归属快照 |

## 9. 结束状态

本单已完成只读取证并落盘，未修改产品、测试、配置、原件或共享 `dist`；未提交、未推送、未派子代理、未清理并行工作。最终判决为 **NOT PASS**，等待主控汇总构建实机链与全量门禁链后，按用户裁决和明确授权处理后续。
