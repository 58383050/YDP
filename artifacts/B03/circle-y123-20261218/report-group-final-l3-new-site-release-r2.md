# R275 新站发布候选最终 L3 门禁事实报告（Group，r2）

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-23（Asia/Shanghai）
- 状态：**L3 自动阶段 FAIL；未验收、未发布、未提交**
- 结论依据：在包含当前全部工作树改动的干净隔离快照上执行 `releaseCandidate=true` 的正式 L3。隔离构建、20 KB、原件、需求包与结构检查通过；全仓 Node 测试完成并返回 `4316 tests / 4303 pass / 12 fail / 1 skipped`。Node 阶段失败后，脚本未执行全量 Playwright，也未返回 `manual-required`。
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/final-l3-new-site-release-r2/20261223-034110/`
- 报告内相对路径默认相对 `artifacts/B03/circle-y123-20261218/`。

本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码，未启动、重启或停止生产服务，未覆盖历史报告。

## 1. 结论摘要

1. **正式 L3 自动阶段 FAIL。** 执行 `node tools/validate.mjs l3` 返回退出码 `1`，`l3/validation.json` 状态为 `fail`。正式命令记录 `14` 项，其中 `13` 项退出码为 `0`，`node-test-full` 退出码为 `1`。
2. **全仓 Node 测试完成并产生最终计数。** 发现 `1233` 个测试文件；实际执行结果为 `4316 tests / 4303 pass / 12 fail / 1 skipped / 0 todo`。
3. **全量 Playwright 未执行。** L3 已发现 `129` 个 E2E spec，但脚本在 Node 阶段失败后停止，因此没有 Playwright 运行计数。不得引用历史 E2E 结果替代本轮。
4. **自动前置检查全部通过。** 隔离构建退出码 `0`；20 KB 检查 `2104` 个文件、`0` 超限；需求包、冻结原件、当前 UI 用户脚本、批计划、有效矩阵结构、B03 批表、读者索引、决策台账、无 detail shell、JXL、gallery-dl 与导出契约检查均通过。
5. **未进入人工待审。** 脚本仍记录 `5` 项人工门定义，但自动阶段失败，未返回 `manual-required`，不存在“自动阶段全部 PASS 后的人工待审项清单”。

## 2. 发布候选清单与隔离边界

### 2.1 发布候选清单

- 清单：`final-l3-new-site-release-r2/20261223-034110/dispatch-manifest.json`
- 字段：`taskType=group-gate`、`model=group/group`、`batch=["B03"]`、`validationLayer=l3`、`releaseCandidate=true`、`readOnly=true`、`allowProduction=false`、`allowTests=false`、`allowProductCode=false`、`allowBuild=false`、`mutate=[]`
- 校验命令：`node tools/check-workflow-manifest.mjs artifacts/B03/circle-y123-20261218/final-l3-new-site-release-r2/20261223-034110/dispatch-manifest.json`
- 校验结果：退出码 `0`；`PASS ... task=group-gate model=group/group layer=l3 mutate=0`，证据 `manifest-check.log`

### 2.2 隔离快照

- 隔离工作区：`D:\tmp\r275-final-l3-new-site-release-r2-20261223-034110`，使用 `--keep` 保留。
- 快照来源：执行时当前完整工作树，包含 821 速率测试、site-ports 定时器及本轮新站发布候选的全部未提交改动。
- 隔离规则：不复制 `.git`、`.data`、`config.json` 和生产凭据；使用独立数据目录、端口和构建物，`node_modules` 仅在隔离工作区复用。
- 快照输入：`HEAD=526238a2599274db91349bb00ae7000c5be26823`；基线见 `baseline.json`、`head.txt`、`git-status-before.txt`。

### 2.3 生产边界

- 门禁开始前，生产端口 `3001` 由既有 PID `43684` 监听，命令为 `node src\server\main.js --desktop`。
- 门禁结束并自然退出后，生产端口 `3001` 仍由同一 PID `43684` 监听；本轮未启动、重启或停止生产服务。
- 既有生产进程在门禁期间继续运行，`.data/r275.db` 从 `3,768,975,360` bytes 变为 `3,784,585,216` bytes。本轮正式 L3 使用隔离数据目录，没有连接或写入生产库。
- 证据：`baseline.json`、`production-boundary-after.json`。
- 本轮前后根工作树 `git diff --stat` 文件哈希一致；未修改已跟踪产品代码或测试文件。

## 3. 正式 L3 执行记录

```powershell
node tools/validate.mjs l3 --batch B03 `
  --snapshot artifacts/B03/circle-y123-20261218/final-l3-new-site-release-r2/20261223-034110/contract.json `
  --evidence artifacts/B03/circle-y123-20261218/final-l3-new-site-release-r2/20261223-034110/l3 `
  --workdir D:\tmp\r275-final-l3-new-site-release-r2-20261223-034110 `
  --keep
```

| 项目 | 实际结果 | 证据 |
| --- | --- | --- |
| 正式 L3 | 退出码 `1`；`status=fail`；外层耗时 `1,487,342 ms`；起止 `03:41:29–04:06:16` | `l3-exit.json`、`l3-console.log`、`l3/validation.json` |
| 自动命令 | 共 `14` 项；`13` 项退出码 `0`；`node-test-full` 退出码 `1` | `l3/validation.json`、`l3/logs/` |
| 机械检查记录 | `7` 项检查全部 `status=0` | `l3/validation.json` |
| 人工门 | 脚本列出 `5` 项定义，但自动阶段失败，未进入 `manual-required` | `l3/validation.json` |

## 4. 自动阶段事实

### 4.1 构建、Node 与浏览器

| 项目 | 实测结果 | 证据 |
| --- | --- | --- |
| 隔离构建 | `npm run build` 退出码 `0`；`built in 16.90s`；存在 Sass 弃用与 chunk 体积提示 | `l3/logs/build.log` |
| 全仓 Node 范围 | `1233` 个测试文件；命令为 `node --test --test-concurrency=1 "tests/**/*.test.js" "tests/**/*.test.mjs"` | `l3/validation.json` |
| 全仓 Node 结果 | `4316 tests / 4303 pass / 12 fail / 1 skipped / 0 todo`；耗时 `1,458,842 ms` | `l3/logs/node-test-full.log`、`l3/validation.json` |
| 全量 Playwright 范围 | 已发现 `129` 个 spec | `l3/validation.json` |
| 全量 Playwright 结果 | 未执行；Node 阶段失败后脚本停止；本轮运行计数为 `0`，不得记为通过 | `l3/validation.json` |

### 4.2 代码、原件与结构检查

| 检查 | 实测结果 | 证据 |
| --- | --- | --- |
| 代码体积 | `checked=2104`、`limit=20000`、`violations=0` | `l3/validation.json` |
| 需求包 | `PASS_PACKAGE_CHECKS_ONLY`；`files=102`、`old_implementation_payloads=0`、`zip_compared=true`；`1,037,045` bytes，SHA-256 `7015faa2e05bcfa9e81d1739eb7e4615b8b870d8b2277df4334464b04b0558ec` | `l3/logs/package-check.log`、`l3/validation.json` |
| 冻结原件 | `469175` bytes，SHA-256 `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc`，记录一致 | `l3/validation.json` |
| 当前 UI 用户脚本 | `723781` bytes，SHA-256 `38f2eba1c310761f4782ef963fffa9f7e1de0dfe0f7ba917dbef24483dd4511e`，记录一致 | `l3/validation.json` |
| 批计划 | `PASS V1–V7` | `l3/logs/verify-batch-plan.log` |
| 有效矩阵结构 | `PASS SCHEDULE`；有效条款 `2313`、来源覆盖 `1187`、原始 `1120/1120`、历史后发 `19/19`、最新裁决 `48`；这是结构校验，不是语义审核 | `l3/logs/verify-schedule.log` |
| B03 批表 | `PASS BATCH-TABLE B03`；表/计划 `196/196` | `l3/logs/verify-batch-table-B03.log` |
| 读者索引 | `PASS ZERO-READER keys=2579` | `l3/logs/verify-readers.log` |
| 决策台账 | `PASS DECISION-LEDGER（15 项）` | `l3/logs/verify-decision-ledger.log` |
| 无 detail shell | `PASS no-detail-shell hits=0` | `l3/logs/scan-no-detail-shell.log` |
| JXL 解码器 | `JXL_DECODER_READY command=ffmpeg` | `l3/logs/preflight-jxl.log` |
| gallery-dl | 版本 `1.32.22` | `l3/logs/gallery-check.log` |
| 导出契约 | 命令退出码 `0`；`modules=632`、`seq=439/30`、`missing=2`、`state=62`；缺 seq `124,125`，保留为 WARNING | `l3/logs/export-contract.log`、`contract.json` |
| Git 空白检查 | `git diff --check`、`git diff --cached --check` 均退出码 `0` | `l3/logs/git-diff-check.log`、`l3/logs/git-diff-cached-check.log` |

## 5. 全仓 Node 失败清单

共 `12` 个失败，按当前日志事实分为四组。

### 5.1 新站角标辅助函数未定义：9 个失败

以下用例均因渲染阶段出现 `ReferenceError: formatNewSiteBadge is not defined` 失败：

1. `tests/unit/b03/1005-row-state.test.mjs:50` — `1005 异常优先于扫描中：同一行两者并存只染异常淡红，扫描类不被当成异常`
2. `tests/unit/b03/126-binding-menu.test.mjs:24` — `126 画师行名称后显示文件夹来源，来源未知时不显示`
3. `tests/unit/b03/465-other-sources-entry.test.mjs:23` — `465 其他来源不占独立按钮，右键来源管理可查看`
4. `tests/unit/b03/465-other-sources-entry.test.mjs:43` — `465 无其他来源记录时入口本身不存在`
5. `tests/unit/b03/507-long-name-reveal.test.mjs:31` — `507 名称元素可聚焦（tabindex="0"），aria-label 保留完整名且无延迟的原生提示已移除`
6. `tests/unit/b03/507-long-name-reveal.test.mjs:39` — `507 无悬停路径：键盘聚焦行内显示完整名气泡，失焦即隐藏`
7. `tests/unit/b03/507-long-name-reveal.test.mjs:52` — `507 触摸长按（≥500ms）显示完整名，抬手/取消隐藏；不足时长不显示`
8. `tests/unit/b03/507-long-name-reveal.test.mjs:69` — `507 点击名称仍只触发 solo：不发 select、不改勾选、不打开其他面`
9. `tests/unit/b03/507-long-name-reveal.test.mjs:89` — `26 悬停当帧可见别名，移开即隐藏，主行无抓取日期和别名按钮`

### 5.2 禁止版本检查扫描：1 个失败

- `tests/unit/b11/33-no-version-check.test.mjs:9` — `B11-seq33 无正式版检查/提醒且保留健康面`
- 断言 `产品代码不得含版本检查符号` 的实际命中：
  - `src/server/waterfall/new-site-ack.js:65`
  - `src/server/waterfall/new-site-ack.js:81`
  - `src/web/waterfall/new-site-api.js:37`
  - `src/web/waterfall/new-site-api.js:45`
  - `src/web/waterfall/new-site-api.js:46`
  - `src/web/waterfall/new-site-api.js:54`
  - `src/web/waterfall/NewSiteBanner.vue:74`
  - `src/web/waterfall/WaterfallPage.vue:388`

### 5.3 共享端口站点隔离：1 个失败

- `tests/integration/platform/239-site-isolation.test.mjs:30` — `821 共享 7897 的 R34 与 G 分别计槽和冷却`
- 期望 `[["G",7897],["G",7897]]`，实际 `[["G",7897]]`。

### 5.4 数据库迁移表清单：1 个失败

- `tests/integration/server/db.test.js:118` — `m0-db-migrate-applies-all-and-sets-user_version`
- 实际表清单比期望多出 `artist_new_site_ack`。

## 6. 人工门与 WARNING

1. 人工门未进入。脚本列出的五项人工门包括五项最高要求独立核查、2313 条有效义务逐条语义审阅、真实桌面快捷方式启动、生产只读四轮采样和生产边界人工确认；因自动阶段失败，本轮不能登记为 `manual-required` 或完整 L3 通过。
2. 导出契约仍报告缺 seq `124,125`。
3. 构建存在 Sass 弃用与 chunk 体积提示，但退出码为 `0`。
4. 既有生产进程持续写入 `.data/r275.db`，生产库文件大小在门禁期间变化；本轮未连接或修改生产库。

## 7. 本轮写入与下一步

- 本轮新增：`final-l3-new-site-release-r2/20261223-034110/` 证据目录和本报告。
- 未修改：`src/`、`tests/`、`.data/r275.db`、生产配置或任何业务代码；未启动、重启或停止生产服务。
- 下一步：由主控安排 Astra 处理 `12` 个全仓 Node 失败；整改完成后必须重新创建包含最新改动的干净隔离快照并再次执行完整 `releaseCandidate=true` L3。当前不得登记为自动阶段 PASS、完整 L3 通过、已验收或已发布。
