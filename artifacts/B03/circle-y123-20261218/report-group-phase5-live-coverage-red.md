# 第五阶段备份恢复、通知与可靠性｜真实覆盖查漏与红态补证

- 日期：2026-12-19
- 席位：Magpie `group/group`（节省额度链，实际执行席）
- 范围：第五阶段 8 条直接现行义务、台账明确引用的备份/恢复/通知条款、全部 2308 条现行矩阵的阶段归属核对
- 边界：只在独立副本编写和执行测试；未改产品、共享测试、配置、工具、`dist`、矩阵或台账；未访问生产库/真实图片/Cookie/key，未启停生产服务，未访问外站，未运行全量，未提交或推送
- 交付：
  - `artifacts/B03/circle-y123-20261218/phase5-live-coverage-red-tests.patch`
  - `artifacts/B03/circle-y123-20261218/phase5-live-coverage-red/`
  - 本报告

## 1. 结论先行

第五阶段不能销账。实际、可重复的产品失败仍有三类：

1. **手动大库备份仍同步占住事件循环**：真实 HTTP 入口在 3000 行库备份完成后才处理健康请求；直接生成器顺序也在完成前没有让出事件循环。
2. **未分类错误仍只按画师合并**：`detail.type=null` 的不同实际 `reason` 被合成一张 B04 卡。
3. **同画师同类错误主行仍不显示合计次数**：真实 Chromium 主行只有“全量重扫失败”，没有“2 次”；最新入口、历史详情和 B04 计数本身为绿。

现行 8 条第五阶段直接条款中：

- 5 条红：`EA-LAT-ADJ-13`、`-14`、`-15`、`EA-LAT-M05-02`、`EA-LAT-M05-03`
- 1 条部分缺测：`EA-LAT-ADJ-12`，真实 24 小时且自然跨日未执行
- 2 条结构证据绿：`EA-LAT-ADJ-11`、`EA-LAT-M05-01`；没有复制或读取真实生产历史备份，结构样本按迁移文件生成

本轮新增补丁为 2 个新测试文件，`+169`，7,294 B，SHA-256 `175BE198D4F232BB6ACCEC600CEC6F52B4D244C6A118CF8BD91A293D19EDBB06`：

- 1 个真实 HTTP 入口红态：同步手动备份阻塞响应
- 1 个备份一致性绿态：发布失败清理、保留旧备份、无 `.part` 残留、重试摘要一致
- 1 个通知边界绿态：同原因不得跨画师合并，显式类型不得吞并未分类原因

## 2. 基线、隔离与补丁顺序

- 共享基线 HEAD：`d3ab260e4c280d7ecee1f7d53bf66c84c2ed1992`；共享工作树当时已有大量并行未提交改动，不能把该快照当成干净上游。
- 独立副本：`D:\tmp\r275-phase5-live-20261219-210917`
- 副本基线提交：`90b5965`；应用已归档基础补丁后的提交：`ead802f`
- 运行时：Node `v24.21.0`、npm `11.19.0`、Chrome `158.0.8127.108`
- 所有数据库、备份、端口、截图和内容构建物均在临时副本/系统临时目录；`node_modules` 仅为副本依赖链接。

补丁必须按以下顺序应用：

1. `artifacts/B03/circle-y123-20261218/phase5-supplemental-baseline-tests.patch`
   - 34,530 B
   - SHA-256 `07D29B5CC2282F950E0737ACAB728AAC39162998591059A847DF35AD403EDE16`
2. `artifacts/B03/circle-y123-20261218/phase5-live-coverage-red-tests.patch`
   - 7,294 B
   - SHA-256 `175BE198D4F232BB6ACCEC600CEC6F52B4D244C6A118CF8BD91A293D19EDBB06`

从副本基线提交重新归档文件后，先校验并应用基础补丁，再校验本轮增量补丁：

- `patch-order-base-check.log`：0
- `patch-order-incremental-check.log`：0
- 增量补丁 `--whitespace=error-all`：0
- 增量补丁仅含 `tests/integration/backup/781-manual-live-entry.test.mjs` 和 `tests/integration/notifications/1054-unclassified-boundaries.test.mjs`
- 两文件分别为 4,832 B、1,722 B，均低于 20 KB
- `l0-checks.log` 记录 `git diff --check=0`、非测试路径 0

## 3. 现行矩阵、阶段归属与缺证

`coverage.csv` 有 33 行：8 条第五阶段直接条款、25 条台账明确引用/跨批关联/通知相邻条款。每行均含原文条件、负例或排除、断言语义、现有证据、实现位置、历史状态、本轮红绿、未覆盖原因和阶段依赖。

`effective-scope-2308.csv` 覆盖全部 2308 条现行条款，无重复：

| phase5_scope | 条数 | 含义 |
|---|---:|---|
| `phase5_direct` | 8 | 第五阶段直接维护义务 |
| `phase5_explicit_support` | 25 | 台账明确引用、跨批证据或相邻通知回归 |
| `B07_stage_module_not_current_direct` | 58 | B07 阶段模块相关，但不是本单直接维护补测项 |
| `B08_notification_adjacent_not_current_direct` | 16 | B08 通知相邻，但不是本单直接条款 |
| `not_applicable_phase5` | 2201 | 明确不适用本阶段 |

矩阵现有 23 条缺证逐项核对结果：

- 22 条不适用第五阶段，归属 B02/B04/B05/B10/B12；未借本阶段测试跨批关闭。
- 1 条跨批关联：`EA-6-05`（B05，管理备份保留标签证据）。
  - `tests/integration/backup/6-managed-tags-evidence.test.mjs` 在 `related-green.log` 通过，证明日备和手动备份保留 `tags_json/types/meta_source`。
  - 该证据应回交 B05；本阶段无权修改矩阵或把 `EA-6-05` 标成已关闭。

阶段映射中有三处不能凭编号或测试文件名直接认领：

- 台账 05-01 所列 `G-CAND-523` 在当前有效矩阵中对应 `EA-523-01…05`、模块 B09（杂图反查），不是第五阶段备份义务；应视为台账关联编号待主控校正，不把它当本阶段条款。
- `tests/integration/platform/1098-unified-ports.test.mjs` 的业务断言是 v41 凭据/自定义端口升级保留，只能作为第五阶段 `M05-01` 的结构/端口证据；有效矩阵 `EA-1098` 是 Pixiv 浏览器登录规则，两者不能混同。
- 历史测试号 `1006` 对应有效条款 `EA-121`；本轮用它验证行内入口与 B04 同一 taskId，不能声称关闭原始 seq 1006 之外的其他义务。

## 4. 确认的真实红态

### 4.1 手动大库备份阻塞

最小稳定业务场景：

- 3000 行 `local_file`，经真实 `POST /api/backup/run` 启动。
- 在备份创建目录后发出真实 `GET /api/health`。
- 预期健康请求在备份服务端结束前得到 200；实际健康请求到达时 `backupServerDone=true`，即备份已完整跑完，事件循环才处理健康请求。
- 不设耗时阈值；以事件顺序和请求是否在服务端备份 Promise 完成前返回判定。
- `incremental-run-1.log`、`incremental-run-2.log` 连续两次均 3 例中 1 红 2 绿；`domain-backup-final.log` 中两个手动场景红。

原始直接生成器红态：

```text
actual  : ['backup-started', 'backup-complete', 'event-loop-turn']
expected: ['backup-started', 'event-loop-turn', 'backup-complete']
```

初步代码位置：

- `src/server/backup/routes.js:24`：手动路由直接调用 `createBackup`
- `src/server/backup/create.js:82`、`:83`：`createBackup` 调用 `finishSteps`
- `src/server/backup/steps.js:3`：`finishSteps` 循环耗尽迭代器，不让出事件循环

同一生成器已有 `backupSteps`、`dataHashSteps` 和每 1024 行让出设计；现有问题是手动入口没有使用与日备相同的单步调度，不需要第二套备份规则。

大库发布失败和重试的新增绿态：

- 注入发布 rename `EACCES`
- 出错后原备份目录字节列表不变、无 `.part`
- 重试新备份 SHA 与文件一致、摘要等于原库、3001 条 `local_file` 完整
- 一个 `createBackup` 生成器仍是唯一权威实现

### 4.2 未分类原因错误合并

同一画师两条相同 `reason="socket reset"` 和一条不同 `reason="disk busy"`：

```text
实际 B04 卡：1
预期 B04 卡：2（相同原因合并为 2 次，不同原因单独 1 次）
```

已稳定复现于 `baseline-key-redgreen.log`、`domain-notifications.log` 等多次运行。

新增负例 `1054-unclassified-boundaries.test.mjs` 为绿：

- 画师 9、10 的未分类同原因保持两卡
- 画师 9 的显式类型 `fetch` 与未分类 `null` 保持不同卡
- 三卡计数均为 1，目标分别指向三条自己的最新任务

初步代码位置：

- `src/server/crawl/failure-target.js:27`：分组键只拼 `${artistId}:${type}`
- `detail.type=null` 时所有实际原因得到同一个 `"artist:null"` 键
- `src/server/crawl/failure-target.js:31` 和 `src/server/notifications/cards.js` 都消费同一键，所以分卡和目标均受影响

修复边界必须保留新增负例：只有未分类错误按实际原因细分；不能把所有显式类型也改按原因合并且破坏画师/类型隔离。

### 4.3 主行累计次数和旧失败展示

真实 Chromium 夹具中，同一画师连续两次 `full_history` 失败且 B04 计数为 2：

- 最新任务入口可打开：绿
- 旧失败可在任务历史详情读到：绿
- B04 显示 `2 次` 并指向最新任务：绿
- 主行应显示当前错误加 `2 次`：红

实际 `row-status` 文本为 `全量重扫失败`，不含 `2 次`；Playwright 断言是内容存在性，不是性能时延阈值。`phase5-error-history-browser.log` 与单独重复执行 `phase5-error-history-row-red-repeat.log` 均为同一红态。

初步代码位置：

- `src/server/crawl/artist-panel-read.js:85` 起只构造按队列取出的最新任务行，没有同错误链累计次数模型
- `src/web/artist-panel/RowStatus.vue:8` 只逐任务渲染状态按钮，没有累计次数显示
- 任务历史页当前能从最新任务进入并看到旧轮次，因此旧记录没有丢失；缺的是主行按裁决 14 汇总并表达旧行折叠语义

本单没有自行设计新的接口或控件形状；后续整改应沿用任务详情和通知目标现有模型，不为旧失败另造处理中心。

## 5. 本轮绿态与相邻回归

| 组 | 实际结果 | 日志 |
|---|---:|---|
| 已归档基础补丁关键组 | 12 例，10 绿 2 红（手动分步、未分类原因） | `baseline-key-redgreen.log` |
| 本轮增量组，连续两次 | 每次 3 例，2 绿 1 红（真实 HTTP 手动阻塞） | `incremental-run-1.log`、`incremental-run-2.log` |
| 旧结构/保留/恢复相关组 | 32/32 绿 | `related-green.log` |
| 备份域全量（临时副本） | 56 例，54 绿 2 红，红仅两个手动大库阻塞场景 | `domain-backup-final.log` |
| 通知集成域 | 54 例，53 绿 1 红，红仅不同未分类原因合卡 | `domain-notifications.log` |
| 通知相邻单测 | 37/37 绿 | `notification-adjacent-unit-green.log` |
| 导入/强制备份邻接 | 7/7 绿 | `import-backup-adjacent-green.log` |
| 审核通知邻接 | 10/10 绿 | `1103-adjacent.log` |
| 1053 重要区全序 | 1/1 绿 | `1053-order.log` |
| 限制 64 MiB 堆、120000 行跨日启动 | 2/2 绿 | `isolated-cross-day-after-build.log` |
| Chromium 错误历史 | 3 例，2 绿 1 红 | `phase5-error-history-browser.log` |
| 临时副本构建 | 退出 0，790 modules transformed | `build-copy.log` |

重点绿态语义：

- 真实迁移文件生成的 v31 样本恢复：迁移前确无 `site_port`、050 `scan_stamp`、051 三列；恢复后到最新 schema，账号/图库/本地文件/来源记录保留，原备份 SHA 不变。
- v31 只读预览：预览前后备份字节、当前库计数不变，事务未开启。
- v41 升级：G 端口 18000 与凭据逐字保留，迁移到最新 schema。
- 恢复 staging 失败：目标主库 sentinel 不被覆盖，marker 与 staging 清除，原备份字节不变。
- 摘要：v1 JSON 哈希与流式结果一致；`previousHash` 相同返回 `null`，不新增文件、不留 `.part`。
- 停止/并发：日备写入时主库可写；停止释放快照、删除临时件、不占发布日。
- 保留：日备默认 7 可配，import 安全快照独立 5 份，待恢复/未完成/import 文件受保护。
- 标签：日备/手动备份都保留 `tags_json/types/meta_source`，但该证据归 B05 的 `EA-6-05`，不跨批销账。

隔离夹具纠偏记录：首次备份域运行因临时副本漏复制 `src/server/logs` 且尚未构建，`781-cross-day-startup` 先后报 `ERR_MODULE_NOT_FOUND` 和页面 404；补齐同一源码的 `logs` 目录并在临时副本构建后，该文件 2/2 绿。该环境问题不计产品失败；最终有效结果为 `domain-backup-final.log` 与 `isolated-cross-day-after-build.log`。

## 6. 历史事实、真实缺测与根因边界

- **真实 24 小时/自然跨日**：未执行。现有证据是合成跨日边界、120000 行受限堆启动，以及历史归档中的规模/OOM 记录；这些不能替代真实连续 24 小时。
- **真实历史生产备份文件**：未读取、未复制。当前 v31/v41 样本由仓库真实迁移文件生成，是结构等价样本；用户若要实际历史备份文件还需单独授权取样。
- **11:25 服务退出**：历史证据只有接口拒绝、端口无监听、进程不存在和任务停更；没有退出码、Windows 事件日志或崩溃栈，不能归因 OOM、外因或本次任何任务。
- **既往 OOM 与主线程忙**：受限堆测试证明当前流式备份在 120000 行/64 MiB 堆下可完成；这不是对所有生产大库、所有扩展或 24 小时驻留的保证，也不证明历史 11:25 退出的根因。
- `EA-1053` 当前单测能断言四类重要卡全序，但矩阵仍标“未实现/部分覆盖”；本报告只增加实际证据，不自行判 B08 收口。

## 7. 五项最高要求核对

按派单原文五项同时判定，本轮未宣称第五阶段 PASS：

1. **功能完整**：33 条详细覆盖和 2308 条全量阶段归属已落盘；真实红与缺测均保留。三项产品红、真实 24 小时、真实历史文件和 11:25 根因未完成，故不满足阶段完整。
2. **模块化**：本席未改产品代码；新增只是 2 个测试文件，无 `extends`、无模块级可变状态，均低于 20 KB。既有产品红定位到单一权威规则点：手动备份调度、失败分组键、主行汇总读面。
3. **禁止补丁套补丁**：未改产品，也未用测试迁就实现。三个红都从真实入口/真实模型复现，整改应改各自权威实现，不新增并行备份器、第二通知键或第二错误处理中心。
4. **禁止给不存在的东西加判定**：测试只调用现有 `POST /api/backup/run`、真实通知提供方和现有迁移/恢复函数；没有编造未实现接口或回退分支。主行红只断言用户可见“2 次”，不规定新 API 形状。
5. **必须留下良好的修改空间**：本轮交付仅隔离测试与证据；没有修改共享测试或产品，后续整改可分别落在备份调度、失败键、行读面/展示三个边界。

## 8. 下一步与回归入口

1. 第五阶段产品整改获授权后，先处理三个权威位置；不要修改本轮断言来制造绿。整改后依次复跑：

```powershell
node --test --test-concurrency=1 `
  tests/integration/backup/781-manual-stepwise.test.mjs `
  tests/integration/backup/781-manual-live-entry.test.mjs `
  tests/integration/notifications/1054-unclassified-causes.test.mjs `
  tests/integration/notifications/1054-unclassified-boundaries.test.mjs
```

2. 真实浏览器复跑 `phase5-error-history.config.js` 三例，必须达到 3/3 绿。
3. 再跑备份域、通知域、32 条相关恢复/保留组、跨日受限堆与临时副本构建。
4. 真实 24 小时自然跨日、真实历史生产样本授权和 11:25 退出取证分别由主控安排；在此之前 `ADJ-12` 保持部分缺测，两个历史问题不得冒充已解释。

## 9. 证据索引

- `phase5-live-coverage-red/coverage.csv`：33 条详细义务与红绿
- `phase5-live-coverage-red/effective-scope-2308.csv`：全部 2308 条阶段归属与 23 条缺证映射
- `phase5-live-coverage-red/build-coverage.ps1`：由现行矩阵生成上述清单
- `phase5-live-coverage-red/baseline-and-isolation.txt`：基线与隔离
- `phase5-live-coverage-red/l0-checks.log`：补丁/空白/CSV/体积检查
- `phase5-live-coverage-red/patch-order-*.log`：基础补丁→增量补丁顺序检查
- `phase5-live-coverage-red/baseline-key-redgreen.log`
- `phase5-live-coverage-red/incremental-run-1.log`、`incremental-run-2.log`
- `phase5-live-coverage-red/related-green.log`
- `phase5-live-coverage-red/domain-backup-final.log`
- `phase5-live-coverage-red/domain-notifications.log`
- `phase5-live-coverage-red/notification-adjacent-unit-green.log`
- `phase5-live-coverage-red/import-backup-adjacent-green.log`
- `phase5-live-coverage-red/1103-adjacent.log`
- `phase5-live-coverage-red/isolated-cross-day-after-build.log`
- `phase5-live-coverage-red/build-copy.log`
- `phase5-live-coverage-red/phase5-error-history-browser.log`
- `phase5-live-coverage-red/phase5-error-history-row-red-repeat.log`
- `phase5-live-coverage-red/browser-row-red-error-context.md`

最终文件哈希由同目录 `manifest.json` 与 `artifact-hashes.csv` 记录。
