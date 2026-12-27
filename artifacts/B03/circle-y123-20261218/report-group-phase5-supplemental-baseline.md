# 第五阶段可靠性补充基准｜Group 独立隔离归档报告

- 日期：2026-12-19
- 席位：Magpie `group/group`（节省额度链）
- 派单：`artifacts/B03/circle-y123-20261218/dispatch-group-phase5-supplemental-baseline.md`
- 工作性质：只在独立临时副本编写、执行、核对和归档测试；共享产品、测试、工具、配置、`dist`、矩阵和运行库均未修改，未启动生产服务，未提交或推送。
- 交付：
  - `artifacts/B03/circle-y123-20261218/phase5-supplemental-baseline-tests.patch`
  - `artifacts/B03/circle-y123-20261218/report-group-phase5-supplemental-baseline.md`
  - `artifacts/B03/circle-y123-20261218/phase5-supplemental-baseline/`

## 1. 结论先行

本轮统一补丁为 **12 个测试/夹具文件，+532/−14，34,530 B**，SHA-256 `07D29B5CC2282F950E0737ACAB728AAC39162998591059A847DF35AD403EDE16`。在隔离快照基线 `27e27dd` 的独立副本中定向实跑结果如下：

| 组 | 结果 | 说明 |
|---|---:|---|
| 基线既有 5 文件 | 20/20 绿 | 本轮改动前的基线，日志 `00-current-baseline-group.log` |
| 本轮定向 9 文件 | 23/25 绿，2 红 | 2 红均为已裁定产品缺口：781 手动分步、1054 未分类原因 |
| 备份域全量 | 53/54 绿，1 红 | 仅 781 手动分步红 |
| 通知域全量 | 52/53 绿，1 红 | 仅 1054 未分类原因红 |
| 真实浏览器补充 | 2/2 绿 + 1/1 预期红 | 最新错误入口、历史详情、B04 计数绿；主行合计次数红 |
| 生产构建 | 0 退出 | `npm run build`，未写入共享 `dist` |
| 补丁基线应用检查 | 0 退出 | 在只含 `27e27dd` 基线目标文件的临时快照执行 `git apply --check` |

保留的真实产品红态：

1. **手动大库备份仍同步占线程**：备份已开始后，事件循环没有在完成前取得一次执行机会。
2. **未分类失败（`detail.type=null`）只按画师合并**：不同实际原因被合成一张 B04 卡；预期相同原因合并、不同原因分开。
3. **主行未显示同画师同类错误的合计次数**：当前主行仅显示“全量重扫失败”；真实浏览器已经得到最新任务可打开、旧失败在任务历史详情可查看，但主行合计次数/折叠语义未满足裁决 14。

## 2. 基线与隔离

- 临时副本：`D:\tmp\r275-phase5-supplemental-20261219-202557`
- 隔离快照提交：`27e27dde1ab8f45bccede546b6fd37421221a640`（本地根提交，快照树 `c0f1d2649b01e8af0c41dc65bea6e9f62dd7839f`；仅用于本单，不属于共享历史）
- 来源共享 HEAD：`d3ab260e4c280d7ecee1f7d53bf66c84c2ed1992`，来源记录见 `phase5-supplemental-baseline/temp-copy-origin.txt`
- 共享工作树存在并行未提交改动，因此后续到第五阶段启用时仍须按当时基线重新核对；不能把本快照提交当作长期可引用的上游基线。
- 补丁覆盖路径：仅 `tests/e2e/**` 与 `tests/integration/**` 共 12 个测试/夹具文件；没有产品、配置、工具、矩阵或运行库路径。
- Node：`v24.21.0`；npm：`11.19.0`；系统 Chrome：`158.0.8127.108`
- 使用独立临时数据目录、空闲端口和独立构建物；`node_modules` 仅链接副本依赖。
- 未复制生产数据库、备份、Cookie、API key、凭据或真实图片；未访问真实生产或外站。
- `npm run build` 只写入临时副本 `dist/web`；共享 `dist` 未并发写入。
- 测试文件哈希见 `phase5-supplemental-baseline/test-file-hashes.csv`，全部证据文件哈希见 `artifact-hashes.csv`。

## 3. 本轮改动与规则映射

| 规则/裁决 | 文件 | 本轮覆盖 |
|---|---|---|
| seq 6 / GM-246 管理数据备份完整 | `tests/integration/backup/6-managed-tags-evidence.test.mjs` | 日备和手动备份均逐字保留 `work_meta.tags_json`、分类 `types` 与 `meta_source` |
| seq 773 / GM-169 损坏恢复与旧版恢复 | `tests/integration/backup/773-corrupt-recovery-mode.test.js` | 用真实迁移文件建 v31 备份；恢复前核 `user_version=31`、无 `site_port`、无 050/051 列；恢复后核最新 schema、账号/图库/本地文件/来源记录、新列空值和原备份 SHA-256 |
| seq 781 / GM-248；裁决 12、15 | `tests/integration/backup/781-stream-snapshot.test.mjs`、`781-manual-stepwise.test.mjs`、`781-cross-day-boundary.test.mjs` | `previousHash` 相同直接跳过且无 `.part`；手动路由分步让出事件循环（预期红）；合成跨日、同日去重和同日重启不重复 |
| seq 789 旧版只读预览 | `tests/integration/import/789-readonly-prepare.test.js` | 真实 v31 结构预览，预览前后备份字节和当前库不变 |
| seq 1098 v41 升级 | `tests/integration/platform/1098-unified-ports.test.mjs` | v41 `site_port` 仅三列，迁移后补 042/049/050/051，凭据、端口和默认值保留 |
| seq 1006（G-CAND-128 重复来源，有效主条 seq 121）；裁决 14 | `tests/integration/b03/1006-error-entry-real-chain.test.mjs` | 显式证明一次重试新建第二个 `full_history` 任务；增量失败使用独立导入闸，避免测试自己制造额外重扫任务；左右入口仍指向同一条当前任务 |
| seq 1054 / G30；裁决 13、14 | `tests/integration/notifications/1054-unclassified-causes.test.mjs`、`tests/e2e/artist-panel/phase5-error-history.spec.js` | 相同 `detail.type=null` 原因合并、不同原因分卡、各取最新目标；真实浏览器核 B04 卡片、最新任务入口、历史详情和主行合计次数 |

`tests/e2e/fixtures/m3-env.js` 只增加组合根接缝：允许测试注入画师读取面和任务/通知路由，默认参数保持原行为；没有复制生产数据或绕过真实 HTTP 端点。`tests/e2e/phase5-error-history.config.js` 只是不启用 `webServer` 的单 spec 配置，避免为浏览器夹具另起生产式服务。

### 3.1 与原 `phase5-reliability-baseline-tests.patch` 的差异

- 原补丁：8 个文件，+273/−68；本轮统一补丁：12 个文件，+532/−14。
- 原补丁的 `_legacy-schema.js` 未采用；复用既有 `tests/integration/_pre-045.js` 的 `historicalSchema()` / `legacyBackup()`，让真实迁移文件继续作为旧库结构的唯一权威，避免第二套旧库规则。
- 新增真实浏览器历史 UI、标签证据、合成跨日、未分类原因和主行合计用例。
- 原补丁在当前副本的 `git apply --check` 为退出 1；由于当前树已有同名新文件或更新后的同一测试，原补丁不直接叠加。原始检查日志为 `original-phase5-patch-check.log`，本轮**未应用**原补丁。
- 本轮补丁在干净 `27e27dd` worktree 的 `git apply --check` 为退出 0，日志为 `phase5-patch-clean-check.log`。

## 4. 实际命令与输出

### 4.1 基线（改动前）

```powershell
node --test --test-concurrency=1 `
  tests/integration/b03/1006-error-entry-real-chain.test.mjs `
  tests/integration/backup/773-corrupt-recovery-mode.test.js `
  tests/integration/backup/781-stream-snapshot.test.mjs `
  tests/integration/import/789-readonly-prepare.test.js `
  tests/integration/platform/1098-unified-ports.test.mjs
```

实际结果：`tests 20 / pass 20 / fail 0`，退出 0；日志 `00-current-baseline-group.log`。

### 4.2 本轮定向组

```powershell
node --test --test-concurrency=1 `
  tests/integration/b03/1006-error-entry-real-chain.test.mjs `
  tests/integration/backup/773-corrupt-recovery-mode.test.js `
  tests/integration/backup/781-stream-snapshot.test.mjs `
  tests/integration/backup/781-manual-stepwise.test.mjs `
  tests/integration/backup/6-managed-tags-evidence.test.mjs `
  tests/integration/backup/781-cross-day-boundary.test.mjs `
  tests/integration/import/789-readonly-prepare.test.js `
  tests/integration/platform/1098-unified-ports.test.mjs `
  tests/integration/notifications/1054-unclassified-causes.test.mjs
```

实际结果：`tests 25 / pass 23 / fail 2 / cancelled 0 / skipped 0`，退出 1；日志 `phase5-targeted-integration.log`。

预期红一：

```text
781 手动大库备份分步让出事件循环，完成前页面仍可响应且结果一致
actual  : ['backup-started', 'backup-complete', 'event-loop-turn']
expected: ['backup-started', 'event-loop-turn', 'backup-complete']
```

产品位置：`src/server/backup/routes.js:24` → `src/server/backup/create.js:82-83` → `src/server/backup/steps.js:3-7`；手动路由调用 `createBackup`，后者直接同步耗尽生成器。

预期红二：

```text
1054 同画师未分类失败：相同原因合并，不同原因分卡且目标各取最新
AssertionError: 不同未分类原因必须分卡，相同原因仍合并
actual: 1; expected: 2
```

产品位置：`src/server/crawl/failure-target.js:27` 的 `failureKey(artistId, type)` 只拼 `${artistId}:${type}`，`type=null` 时无法区分实际 `reason`。

### 4.3 备份域全量

```powershell
node --test --test-concurrency=1 "tests/integration/backup/*.test.*" "tests/unit/backup/*.test.*"
```

实际结果：`tests 54 / pass 53 / fail 1`，退出 1；仅 781 手动分步红。日志 `phase5-backup-domain.log`。域内同时复跑了恢复失败清理、安全性副本、原图排除、日备/手动同覆盖、`previousHash`、跨日启动等既有用例。

### 4.4 通知域全量

```powershell
node --test --test-concurrency=1 "tests/integration/notifications/*.test.*"
```

实际结果：`tests 53 / pass 52 / fail 1`，退出 1；仅 1054 未分类原因红。日志 `phase5-notification-domain.log`。既有 B04 合并、重启重建、恢复消失、A02/A15/C04 等用例保持绿。

### 4.5 生产构建

```powershell
npm run build
```

实际结果：退出 0，`790 modules transformed`，生成临时副本 `dist/web`；完整输出见 `phase5-build.log`。

### 4.6 真实浏览器补充

使用的是本轮独立副本构建物和 in-process `startM3Env` 真实 HTTP/真库夹具；自定义配置不启用 `webServer`：

```powershell
$env:R275_E2E_WEB_ROOT=(Resolve-Path dist\web).Path
npx playwright test --config=tests/e2e/phase5-error-history.config.js --project=chromium `
  --grep '当前错误进入最新任务|通知卡合合同一错误'
```

实际结果：`2 passed`，退出 0；最新错误入口打开任务详情，旧失败可在任务历史轮次中读取，B04 卡显示 `2 次` 并指向最新任务。日志 `phase5-error-history-green.log`。

主行缺失的预期红：

```powershell
npx playwright test --config=tests/e2e/phase5-error-history.config.js --project=chromium `
  --grep '主行显示当前错误与合计次数'
```

实际结果：1 failed，退出 1；`row-status` 文本实际为 `全量重扫失败`，期望包含 `2 次`。日志 `phase5-error-history-row-red.log`。

主行读取面当前只按 `rescan_queue` 取最新 `full_history` 任务（`src/server/crawl/artist-panel-read.js:25`），`RowStatus.vue:8-16` 只渲染单任务按钮，没有合计字段或旧行折叠模型。任务历史侧已经通过 `src/server/crawl/task-view.js:26,234` 和 `src/web/dashboard/TaskHistory.vue:31` 提供旧轮次真实证据；这不能替代主行裁决 14。

初始浏览器调试日志 `phase5-error-history-e2e.log` 中的失败包含测试夹具收尾和通知把手点击问题，**不作为产品红绿证据**；修正后的最终红绿日志以 `phase5-error-history-row-red.log`、`phase5-error-history-green.log` 为准。

### 4.7 M3 夹具回归与补丁检查

```powershell
$env:R275_E2E_WEB_ROOT=(Resolve-Path dist\web).Path
npx playwright test tests/e2e/25-artist-buttons.spec.js --workers=1
```

实际结果：`1 passed`，退出 0；验证 `m3-env.js` 默认参数仍保持既有 M3 行为。日志 `phase5-m3-fixture-regression.log`。

```powershell
git -C D:\tmp\r275-phase5-supplemental-20261219-202557 archive `
  --format=zip -o <base.zip> 27e27dd -- <快照中已存在的目标文件>
Expand-Archive -LiteralPath <base.zip> -DestinationPath <clean>
Push-Location <clean>
git apply --check --verbose <patch>
```

实际结果：从 `27e27dd` 取出的目标文件快照中 12 个路径均通过检查，退出 0；12 个路径中 6 个在基线已存在、另外 6 个为补丁新建文件。先前的 `phase5-patch-clean-check.log` 与本次复核见 `phase5-patch-clean-archive-check.log`。

另在共享工作树以只读方式执行 `git apply --check --whitespace=error-all --verbose <patch>`，退出 0；没有应用补丁或写入共享测试，记录见 `phase5-patch-current-tree-check.log`。

## 5. 绿态证据摘要

- `773`：恢复前读取真实 v31 结构，确认无 `site_port`、无 050 `scan_stamp`、无 051 三列；恢复后 schema 为当前版本，账号、图库路径、本地文件、来源记录保留，新列可为空，原备份 SHA-256 不变；既有失败回滚用例同时为绿。
- `789`：v31 只读预览前后备份字节一致，当前库 artist 计数不变，事务未开启。
- `1098`：v41 三列 `site_port` 升级到含 `gallery_account_id/gallery_note` 的当前结构；凭据逐字保留，G 端口 18000 保留，050/051 新列存在。
- `781`：`previousHash` 相同返回 `null`，不新增文件、无 `.part-`；日备/手动同覆盖既有用例绿；标签证据在日备与手动备份中逐字保留。
- `1006`：真实重扫重试显式建立第二个 `full_history` 任务；增量失败不会额外制造全量任务；旧行不再作为当前目标，新当前目标和 B04 卡一致。
- `1054` 绿侧：现有同类型合并和重启重建仍绿；只有未分类不同原因分卡的新裁决为红。
- 浏览器绿侧：最新任务入口、任务历史旧失败证据和 B04 合并计数均有实际页面断言。

## 6. 未决、缺测与依赖

- **真实 24 小时 / 自然跨日**：未执行连续 24 小时生产式实机，也未实际跨过一次自然日备窗口。`781-cross-day-boundary.test.mjs` 只是隔离合成用例，不能冒充长期运行证据。
- **真实历史生产备份**：未抽取实际历史生产备份文件；`legacyBackup()` 依据仓库迁移文件生成结构等价的 v31 样本。按用户裁决 11，实际历史文件如需取样另需授权。
- **11:25 旧实例退出原因**：仍无退出码、事件日志或崩溃栈，不能归因于 OOM、外部结束或其他原因。
- **手动分步产品整改**：本轮只归档红态，未修改 `src/server/backup/**`；需在第五阶段授权整改后复验。
- **未分类原因整改**：本轮只归档红态，未修改 `src/server/crawl/failure-target.js`；需先定义真实 reason 分组键并保持既有同类型合并路径。
- **主行合计次数与旧行折叠**：当前真实浏览器红；需按裁决 14 在第五阶段整改 `artist-panel-read`/`RowStatus`，不得用任务历史页已存在来冒充主行完成。
- 未运行的完整产品测试、全仓 Node 回归、真实四轮实机和发布流程不在本“后续阶段基准前移归档”单范围内；到第五阶段启用时按当前基线、生产构建和实机门禁重新执行。

## 7. 启用方式

1. 到第五阶段启用时，先核对目标工作树基线及本补丁文件的干净应用检查；若产品/测试基线已漂移，按当前内容 rebase，不直接覆盖共享测试。
2. 应用本补丁后先跑 §4.2 定向组，预期 2 项产品红；在获得对应产品整改授权后修复并复跑。
3. 真实 24 小时、自然跨日、历史生产备份样本和 11:25 退出原因分别按用户授权安排，不能用本报告的合成用例替代。
4. 浏览器测试必须使用独立副本的 `dist/web`、临时数据目录和空闲端口；不得启动生产服务或使用共享 `dist`。
5. 阶段收口前还要按现行 `AGENTS.md` §7 执行构建、真实桌面实机、T+0/5/10/15 采样和全量门禁；本报告不宣称第五阶段已通过。

## 8. 证据索引

- `phase5-supplemental-baseline/manifest.json`：基线、补丁、测试结果和缺口摘要
- `phase5-supplemental-baseline/00-current-baseline-group.log`
- `phase5-supplemental-baseline/phase5-targeted-integration.log`
- `phase5-supplemental-baseline/phase5-backup-domain.log`
- `phase5-supplemental-baseline/phase5-notification-domain.log`
- `phase5-supplemental-baseline/phase5-build.log`
- `phase5-supplemental-baseline/phase5-error-history-row-red.log`
- `phase5-supplemental-baseline/phase5-error-history-green.log`
- `phase5-supplemental-baseline/phase5-m3-fixture-regression.log`
- `phase5-supplemental-baseline/phase5-patch-clean-check.log`
- `phase5-supplemental-baseline/phase5-patch-clean-archive-check.log`
- `phase5-supplemental-baseline/phase5-patch-current-tree-check.log`
- `phase5-supplemental-baseline/original-phase5-patch-check.log`
- `phase5-supplemental-baseline/test-file-hashes.csv`
- `phase5-supplemental-baseline/artifact-hashes.csv`

交付 SHA-256：

- 补丁：`07D29B5CC2282F950E0737ACAB728AAC39162998591059A847DF35AD403EDE16`
- 报告及全部证据的 SHA-256 见 `phase5-supplemental-baseline/manifest.json` 与 `artifact-hashes.csv`。
