# 全仓检查、测试和构建命令四层耗时盘点

日期：2026-12-19
性质：只读调研；未修改脚本、产品、测试、配置、AGENTS、台账、矩阵、钩子或生产；未提交、未推送。
基线：真实工作树 HEAD `d3ab260`；工作树本身已有并行任务改动，本轮没有把它当作干净验收基线。
隔离样本：`D:\tmp\r275-four-level-20261219-195803`，构建物、数据和截图只在副本或独立目录。

## 先说结论

1. 当前没有一个统一、可信的“全量门禁”入口。`npm test` 只覆盖 602 个 `.test.js`，漏掉 544 个 unit/integration `.test.mjs` 和 `tests/tools` 的 6 个 `.mjs`；`npm run test:e2e` 是独立的浏览器套件，不能代替 Node 全量。
2. 日常最容易被误当成“全绿”的命令有两个风险：`npm test` 会漏测；从仓库根直接 `node --test` 会递归发现 `artifacts/` 里的测试副本，可能把 1152 个测试重复跑一遍并碰到缺失端口/数据/构建物。
3. 静态结构工具很快，单项约 0.1–2.3 秒；真正贵的是全量 Node（历史 23–26 分钟）、完整浏览器套件（本轮未测）、构建（本轮约 21.4 秒墙钟）和真实实机四轮（至少 15 分钟采样，不含前后工作）。
4. “结构 PASS”不等于“业务验收 PASS”。本轮 2308 条有效条款、1182 行来源覆盖的结构校验只用了约 0.31 秒，工具自己明确写了“仅结构校验”；没有替代 2308 条义务的语义、条件、例外和负例审查。
5. 建议把验证拆成 L0 静态快检、L1 改动定向、L2 阶段合并门禁、L3 六阶段终局与真实环境验收。L0/L1 可以缩短反馈，L2 不能省掉全量覆盖，L3 不能用隔离副本代替真实桌面和生产观测。

## 1. 盘点范围与方法

已检查：

- `package.json` scripts、`.git/hooks/pre-commit`、`playwright.config.js`、`vite.config.js`、`tests/e2e/.local-verify.config.js`。
- `tools/` 下的校验、导出、派单和旧 review 工具；`tests/tools` 工具测试。
- `ledger/`、有效矩阵和来源覆盖入口。
- AGENTS 中的可重复验证命令、当前 runner 入口和实机收口要求。
- 已有 `artifacts/B03`、`artifacts/B05` 历史日志，不轮询正在运行的第二阶段全量或实机任务。
- 根目录启动脚本、Python 包检查和浏览器截图夹具。

计时口径：

- 墙钟由 PowerShell `Stopwatch` 取整到毫秒；包含进程启动和等待。
- 同一机器有其它并行任务，负载不是空的；所有耗时应看量级和相对关系，不能作为 SLA。
- “实测”指本轮在隔离副本或真实工作树只读命令；“历史”指已有日志的真实统计；“预计”明确标出依据，不冒充实测。

## 2. 入口全景

### 2.1 `package.json` 脚本

| 脚本 | 实际行为 | 是否门禁 | 直接/间接链 | 结论 |
|---|---|---|---|---|
| `npm run dev` | Vite `build --watch` + `node --watch src/server/main.js` | 否 | 两个长驻进程 | 开发用，不能当一次性验证；会一直占用端口/文件监听 |
| `npm run build` | `vite build` | 阶段/L3 构建步骤 | `vite.config.js` -> `dist/web`，`emptyOutDir: true` | 会清空并写共享构建物；L2 必须用副本或单写入者 |
| `npm start` | `node src/server/main.js` | 启动步骤 | `loadConfig()`、数据库 bootstrap、HTTP `server.listen` | 长驻服务；不是测试；需要独立 `R275_DATA_DIR`/端口 |
| `npm test` | 只匹配 `tests/unit/**/*.test.js` 和 `tests/integration/**/*.test.js` | 否，不能当全量门禁 | 602 个 `.test.js` | 漏 544 个 `.mjs` 和 `tests/tools`；不能以绿色判全量 |
| `npm run test:e2e` | Playwright | 浏览器阶段门禁的一部分 | `playwright.config.js` -> 4 workers/Chrome/15199 -> `node src/server/main.js` | 必须隔离数据和截图路径；当前全量耗时未测 |
| `npm run gallery:install` | `python -m pip install -r requirements-gallery.txt` | 环境安装 | 网络 + Python 环境 | 不应混入日常 L0/L1；只在环境准备时执行 |
| `npm run gallery:check` | `python -m gallery_dl --version` | 环境快检 | Python/gallery-dl | 0.845 秒；只检查版本，不验证业务 |
| `npm run preflight:jxl` | `node tools/check-jxl-decoder.mjs` | 运行前置 | `src/server/image/jxl-decoder.js` + 外部 ffmpeg | 直接命令 0.311 秒；启动正常态也可能走同一准入 |

### 2.2 工具和结构入口

| 入口 | 读取/写入 | 用途 | 是否当前有效门禁 |
|---|---|---|---|
| `tools/verify-batch-plan.mjs` | `ledger/rules.jsonl`、`BATCH_PLAN.json`、`BATCH_SUMMARY.json`、验收矩阵、`artifacts/B01/remap-proposal.md` | V1–V7 分批结构 | 是，L0/L2 快速结构 |
| `tools/verify-batch-table.mjs B03` | `BATCH_PLAN.json`、`rules.jsonl`、`artifacts/B03/rule-table.md`，可选 `fill.json` | 批次表逐字、状态、证据结构 | 是，按实际批次 |
| `tools/verify-schedule.mjs` | `ledger/SCHEDULE.md`、`BATCH_PLAN.json`；默认历史 S1–S6 | 排期结构与历史过渡 | 默认不是新矩阵判据 |
| `tools/verify-effective-acceptance.mjs` | 有效矩阵 CSV、来源覆盖 CSV、`ledger/rules.jsonl` | E0–E8 结构校验 | 是，但只结构 |
| `tools/verify-schedule.mjs --effective ... --coverage ...` | 上述两者 + 排期 | S1–S5 + 有效矩阵结构 | 是，L2 的一个合并入口 |
| `tools/verify-readers.mjs` | `src/**/*.js`、tests 的 JS/Vue，Babel parser | 零读者/测试读者索引 | 是，但只是结构索引 |
| `tools/verify-decision-ledger.mjs` | 15 项历史追补与载体 | 历史追补结构 | 是，历史账结构 |
| `tools/scan-no-detail-shell.mjs` | platform 文件/端点文本 | 禁止 detail 残留 | 是，条件性检查 |
| `tools/export-contract.mjs` | `src/`、`tests/`；显式 `--out` 才安全 | import/导出/状态持有者快照 | 仅索引，不是验收 PASS |
| `tools/check-dispatch.mjs` | AGENTS 五项、范围块、授权记录 | 派单结构 | 派单时是门禁，不是产品功能测试 |
| `tools/check-jxl-decoder.mjs` | `src/server/image/jxl-decoder.js`、ffmpeg | JXL 能力预检 | 图像/JXL 变更时是前置 |
| `tools/export-batch-plan.mjs` | 写 `ledger/` | 生成分批计划 | 生成器，不是只读校验 |
| `tools/export-batch-table.mjs` | 写 `artifacts/<批次>/rule-table.md` | 生成批次表 | 生成器，不能替代 verifier |
| `tools/export-rule-ledger.mjs` | 写 `ledger/` | 从原件重建账本 | 维护生成器，不是日常门禁 |
| `tools/export-seq-obligations.mjs` | 写指定 `artifacts/` | 导出逐句义务 | 阶段辅助，不是运行时验收 |

### 2.3 钩子、CI、启动脚本和浏览器

- `.git/hooks/pre-commit`：只检查暂存代码文件的 20000 B 上限；不跑测试、不构建。其余 hooks 是 sample，没有有效 `pre-push`。
- 未发现当前 `.github`、GitLab、Azure、Jenkins 等 CI 配置。验证依赖手工命令、任务记录和历史日志，因此命令入口需要人工执行和人工核对退出码。
- `启动R275.bat`：
  - 先检查 `dist/web` 是否过期；
  - 过期时执行 `npm.cmd run build`（本轮构建约 21.4 秒墙钟）；
  - 再启动 `node src/server/main.js --desktop`，等待 IPC 地址，访问首页 HTTP 200 后打开浏览器。
  - 所以“真实快捷方式双击”在构建过期时会包含约 20 秒构建时间，不能拿后台 `npm start` 代替。
- `playwright.config.js`：
  - `workers: 4`；系统 Chrome；
  - 固定 `127.0.0.1:15199`；
  - `reuseExistingServer: false`；
  - 启动 `node src/server/main.js`，只显式传 `R275_PORT`，不自动隔离 `R275_DATA_DIR`。
- `tests/e2e/fixtures/proof.js`：
  - 每个测试结束自动截图到 `artifacts/B03/screenshots`；
  - 可用 `R275_E2E_SCREENSHOTS` 改目录；
  - 没有 `toHaveScreenshot` 或像素 diff，截图不是视觉回归判定；
  - 当前目录已有 1291 张、54.33 MB，完整浏览器运行会继续增长。
- `tests/e2e/.local-verify.config.js` 是另一个本地配置（端口 15200，无 `webServer`），不是主配置的替代；没有把它当作当前默认门禁。

## 3. 实测耗时

### 3.1 本轮隔离副本实测（可直接复核）

| 命令/入口 | 墙钟 | 退出码 | 结果摘要 |
|---|---:|---:|---|
| `node tools/verify-batch-plan.mjs` | 0.1555 s | 0 | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 0.1945 s | 0 | 历史过渡 PASS，明确未验证有效矩阵 |
| `node tools/verify-batch-table.mjs B03` | 0.1354 s | 0 | `PASS BATCH-TABLE B03`，196 条 |
| `node tools/verify-readers.mjs` | 2.2468 s | 0 | `PASS ZERO-READER keys=2442` |
| `node tools/verify-decision-ledger.mjs` | 0.225 s | 0 | `PASS DECISION-LEDGER（15 项）` |
| `node tools/scan-no-detail-shell.mjs` | 0.149 s | 0 | `hits=0` |
| `node tools/check-jxl-decoder.mjs` | 0.311 s | 0 | `JXL_DECODER_READY command=ffmpeg` |
| `verify-effective-acceptance.mjs ...` | 0.3138 s | 0 | 2308 条有效条款、1182 来源、1120/1120、19/19；仅结构 PASS |
| `verify-schedule.mjs --effective ... --coverage ...` | 0.3307 s | 0 | S1–S5 + 有效矩阵结构通过；仍非语义审核 |
| `export-contract.mjs --out ...` | 0.848 s | 0 | `modules=591`、缺 seq 124/125、`state=43` |
| 包检查 `python ...核查R275.py --zip ...` | 0.336 s | 0 | `PASS_PACKAGE_CHECKS_ONLY`；功能测试未执行 |
| `npm run gallery:check` | 0.845 s | 0 | gallery-dl 1.32.22 |
| `git diff --check` | 0.620 s | 0 | 无输出 |
| `git diff --cached --check` | 0.085 s | 0 | 无输出 |
| `sh .git/hooks/pre-commit` | 0.824 s | 0 | 当前仅 1 个暂存文件 |
| 20 KB 扫描 `src,tests` | 0.157 s（历史样本） | 0 | 超限 0；当前复核仍 0 |
| 工具测试显式六文件 | 22.693 s | 0 | 65/65 pass，`duration_ms=22434.0204` |
| `npm.cmd test`（隔离副本） | 89.405 s | 1 | 只跑到 `.test.js`；副本缺 `sources/frozen/...0.37.5`，不是产品全量结论 |
| 单条 E2E `dashboard-shell` 252/254/258 | 5.974 s | 0 | 1 passed（5.2 s），未启动生产 |
| Playwright `--list` | 3.883 s | 0 | 494 tests / 122 files |
| `npm.cmd run build` | 21.371 s | 0 | Vite `built in 19.86s`，790 modules，约 1.53 MB |

补充量级样本（同一隔离副本的历史本轮运行，不是刚刚重复执行）：

- `tests/unit/waterfall`：149/149，约 10.8 s；
- `tests/unit/platform`：205/205，约 23.7 s；
- `tests/integration/cover`：38/38，约 20.7 s；
- `tests/integration/download`：92/93，约 41.9 s，退出 1；
- `tests/integration/backup`：42/42，约 26.3 s；
- 全部 unit `.js` + `.mjs` 串行样本：1924 项、1913 pass、11 fail，约 218.38 s，退出 1。

这些样本说明领域定向测试可以用于 L1，但“某领域全目录”偶尔已接近 40 秒；多个领域叠加或全量 unit 必须上移到 L2。

### 3.2 历史全量 Node 门禁

以下记录是真实历史日志，不是本轮重跑；它们都退出 1，不能据此宣称当前通过。

| 日志 | tests | pass | fail | skip | duration | 约合 |
|---|---:|---:|---:|---:|---:|---:|
| `artifacts/B03/.../phase2-full-gate/logs/node-test-full-r2.log` | 3981 | 3934 | 44 | 3 | 1,551,066 ms | 25m51s |
| `artifacts/B05/.../accept-full-node.log` | 3928 | 3910 | 16 | 2 | 1,492,352 ms | 24m52s |
| `artifacts/B05/.../gate-full-node-test.log` | 3923 | 3905 | 16 | 2 | 1,389,025 ms | 23m09s |
| `artifacts/B05/.../gate-r2-full-node-test.log` | 3854 | 3825 | 27 | 2 | 1,469,075 ms | 24m29s |

历史上相同形态的 Vite 构建日志约 15.6–20.6 秒；本轮 19.86 秒 Vite 时间、21.371 秒墙钟，量级一致。旧的 3–4 秒小构建记录来自不同体积/快照，不能直接拿来给当前仓库承诺。

## 4. 四层拆分建议

以下是建议，不修改脚本；用户确认后才能落地。

### L0：5 秒内静态检查（失败即阻断）

原则：只选择与本次改动相关的快速检查和必要安全门；不因为“都在 5 秒内”就把所有工具无条件全跑。单项很快，但全量叠加会超过 5 秒。

推荐命令：

1. `git diff --check`；如本轮有暂存交付内容，再跑 `git diff --cached --check`。
2. 对暂存/本轮代码文件执行 20 KB 扫描；扩展名严格按 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。不压缩、不生成绕过、不上调阈值。
3. 派单有变更时跑 `node tools/check-dispatch.mjs --strict <派单>`。
4. 相关结构工具的按需选择：
   - 分批/覆盖改动：`verify-batch-plan`（约 0.16 s）；
   - 某批规则表改动：`verify-batch-table B03`（约 0.14 s）；
   - 排期/有效矩阵改动：`verify-schedule --effective ... --coverage ...`（约 0.33 s），通常不必再单独重复 `verify-effective-acceptance`；
   - 导出面/零读者候选：`verify-readers`（约 2.25 s，纳入 L0 时要把它当作最贵项）；
   - 历史决策账：`verify-decision-ledger`（约 0.23 s）；
   - 平台 detail 残留：`scan-no-detail-shell`（约 0.15 s）；
   - JXL/图像变更：`npm run preflight:jxl`（直接命令约 0.31 s）；
   - Python/素材抓取变更：`npm run gallery:check`（约 0.85 s）；
   - 需求包变更：`python ...核查R275.py --zip ...`（约 0.34 s）。
5. `export-contract` 只作为结构索引，给显式新路径；不要让它默认写旧 B05 产物，也不要把它当 PASS 门禁。

建议预算：

- 单个改动取 3–5 个相关项，通常 0.2–3 秒；
- 如果把有效矩阵、排期、读者和包检查全部无条件同跑，实测接近 5–6 秒，因此必须按变更域选择；
- L0 核心命令 0 退出才继续 L1/L2，不允许“先跑后补”。

### L1：1 分钟内按本次改动定向（优先精确文件）

原则：不改断言、不抽样独立义务；以“变更文件 -> 直接测试 -> 直接消费方 -> 相关负例”选测试文件，不用 `npm test` 当作一键绿色。

映射建议：

| 变更面 | 至少覆盖 |
|---|---|
| `src/server/<domain>/**` | `tests/unit/<domain>/**`、`tests/integration/<domain>/**` 中与变更 seq 对应的文件；显式阅读/运行直接消费方测试 |
| `src/web/**` | `tests/unit/web/**`、受影响 E2E spec；必要时一条隔离浏览器样本 |
| `tools/**` | `tests/tools/*.test.mjs`（65 项，约 22.7 s） |
| `ledger/**`、矩阵 | 对应 `verify-*` 静态工具，加必要阶段证据审阅；不把结构工具当 2308 条语义审计 |
| 下载/网络/平台 | 相关 download/platform/crawl 测试及负例；不要只选同目录单元测试 |
| 备份/恢复/导入 | 对应 integration 及失败/恢复负例；必要时真实能力预检 |
| 测试/夹具变更 | 先跑被改测试本身，再跑直接消费方；记录红态、绿态或环境失败事实 |

执行方式：

- 用显式文件：`node --test --test-concurrency=1 <文件1> <文件2> ...`；不要传目录当测试入口。
- 目标 ≤60 秒。实测单文件约 0.28–1.26 秒，领域目录约 10.8–42 秒；因此一个领域通常可进 L1，多个领域或全量 unit 不应硬塞。
- 超过一分钟的必要用例不删除、不弱化；按功能拆成两批，或明确转层到 L2，并在报告中保留覆盖义务和原负例。
- UI 可运行一条隔离 spec，先检查 `15199` 空闲，设置独立 `R275_DATA_DIR` 与 `R275_E2E_SCREENSHOTS`；本轮样本 5.974 秒。单条 E2E 不能代表全量。
- 工具测试虽只有 65 项但约 22.7 秒，工具改动时优先执行；不要把工具测试当成普通单文件 0.3 秒估算。

### L2：每阶段合并前全量门禁

适用：一个阶段完成、准备合并/提交前；不是每次小改。必须用干净隔离副本和独立数据、端口、构建物；不启动真实生产。

顺序建议：

1. 准备干净副本：排除 `artifacts/` 里嵌套的 `repo`、历史测试副本和截图；补足必要只读夹具。
2. 结构/覆盖门禁：
   - `node tools/verify-batch-plan.mjs`
   - `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv`
   - `node tools/verify-batch-table.mjs B03`（按实际批次）
   - `node tools/verify-readers.mjs`
   - `node tools/verify-decision-ledger.mjs`
   - `node tools/scan-no-detail-shell.mjs`
   - 需要时 `npm run preflight:jxl`、`npm run gallery:check`、包检查、20 KB 扫描
   - `export-contract --out <本轮新路径>`；输出只作索引，必须核实际全部读写方
3. Node 全量：显式覆盖 1152 个 Node 测试文件：
   `node --test --test-concurrency=1 "tests/**/*.test.js" "tests/**/*.test.mjs"`

   历史上同类全量约 23–26 分钟；加上失败/复跑/隔离准备，保守按 30–45 分钟安排。不能用 `npm test` 代替。
4. 隔离构建：`npm run build`，当前约 21.4 秒墙钟；只由该 L2 单写入隔离副本 `dist`，不写真实共享 `dist`。
5. 浏览器：按阶段影响选受影响 spec；阶段需要全量时再跑完整 494 项。必须独立数据/截图目录、确认端口空闲；当前全量未测，不能用 8 条历史子集外推。截图只作证据，不作为像素回归。
6. 阶段义务证据审阅：逐条核本轮相关 seq 的条件、禁止事项、例外、负例和实际证据；结构命令的 PASS 不能替代这一步。

L2 不需要真实生产启动。预期总量（不含人工语义审阅）约 30–45 分钟起；如果同时跑完整 Playwright，需另加浏览器时间。

### L3：六阶段整体验收/真实环境发版前

适用：六阶段整体验收、最终发布前。L3 才需要真实桌面快捷方式和真实生产观测。

必须包含：

1. 按 §2 全量有效义务逐项审定 2308 条矩阵及后发裁决，核原始来源、独立义务、条件、例外、负例和可运行证据；不能用结构 PASS 或历史 PASS 替代。
2. 完整 Node 0 fail、构件 20 KB 不超限、原件/结构校验、五项独立核查、构建成功和必要浏览器回归。
3. 真实桌面「启动瀑布流」快捷方式：
   - 构建成功后有序退出旧生产服务；
   - 核新进程、运行版本、HTTP 200、首屏可阅读耗时、页面/封面/滚动和基本操作；
   - 后台直启只能定位，不能替代真实启动链。
4. T+0、T+5m、T+10m、T+15m 四轮，间隔 5 分钟：
   - `/api/health`；
   - 多站建表、候选确认消减、crawl 状态/吞吐、download、rescan queue、封面数量；
   - 所有站点逐端口运行态、在途、排队、实际请求、成功/429/错误/耗时/发起间隔；
   - Pixiv Ajax 与图片分开、R34 全站合计；
   - 对照 `docs/site-rate-limits.md` 核真实限流利用率和瓶颈；
   - 区分网络错误与调度积压，记录 Node/Python CPU 和本地 HTTP 响应。
5. 只读生产库、控制台和运行进程取证；不写运行库，不把测试副本冒充真实环境。
6. 选择性提交/推送和发布前 Git 六阶段清账。

真实四轮采样本身至少 15 分钟；加真实启动/构建、全量 Node/浏览器、2308 条终审和发布检查，保守按 45–75 分钟起，实际可能更长。该数字不是实测。

### L2/L3 之间怎么复用

- L2 的隔离构建、Node 和浏览器证据可以复用于同一代码哈希、同一矩阵/测试基线的分诊；不能自动复制成 L3 通过。
- 最终 L3 必须绑定最终代码哈希和最终矩阵；只要相关产品/测试/配置/构件有变动，就重跑对应 L2/L3 范围。
- 真实桌面快捷方式和四轮生产观测不可由 L2 的隔离 `npm start`/E2E 代替；L2 可以提前发现大多数逻辑问题，但不能提供真实生产运行证据。
- 共享构建物只有一个写入者；L2 先写副本，L3 在最终基线再生成/核验生产 `dist`，避免并发清空目录。

## 5. 直接和间接调用链

### 构建/启动

`启动R275.bat` -> 检查 `dist/web` 是否过期 -> 过期则 `npm.cmd run build` -> `vite build` 写 `dist/web` -> `node src/server/main.js --desktop` -> 配置/数据库/JXL 准入 -> `server.listen` -> IPC 地址 -> 首页 HTTP 200 -> 打开系统浏览器。

`npm start` 只是启动后长驻，不产生一次性退出码意义上的 PASS；后台直启不能替代真实桌面快捷方式。

### 浏览器

`npm run test:e2e` -> `playwright.config.js` -> 4 workers + 系统 Chrome -> `webServer: node src/server/main.js`，`R275_PORT=15199` -> `tests/e2e/**/*.spec.js` -> `proof.js` 的 `afterEach` 写 `artifacts/B03/screenshots`。

`R275_DATA_DIR` 和 `R275_E2E_SCREENSHOTS` 不是配置自动设置项，调用者必须显式隔离。

### 矩阵/结构

`ledger/rules.jsonl` + `BATCH_PLAN.json` + `BATCH_SUMMARY.json` + `_intake/.../G_需求到新实现_验收矩阵.csv` + `artifacts/B01/remap-proposal.md` -> `verify-batch-plan.mjs`。

`artifacts/B03/rule-table.md` + `fill.json` -> `verify-batch-table.mjs B03`。

`effective-acceptance.csv` + `source-coverage.csv` + `ledger/rules.jsonl` -> `verify-effective-acceptance.mjs`，或 `verify-schedule.mjs --effective ... --coverage ...`。

`src` + `tests` -> `verify-readers.mjs` 与 `export-contract.mjs --out <新路径>`（仅索引）。

`verify-schedule --effective` 内部复用 `validateEffectiveAcceptance`，因此 L2 通常只需跑合并入口；单独 `verify-effective` 更适合直接改矩阵时诊断。

### JXL/Python

`npm run preflight:jxl` -> `tools/check-jxl-decoder.mjs` -> `src/server/image/jxl-decoder.js` -> `ffmpeg`/`R275_JXL_DECODER`。

`npm run gallery:check` -> `python -m gallery_dl --version`；`npm run gallery:install` -> `python -m pip install -r requirements-gallery.txt`。

JXL 预检和启动准入共用同一解码判定；不要把 `npm start` 不预跑误认为不需要检查。

## 6. 重复执行、长耗时和污染清单

| 现象 | 是否存在 | 位置/触发 | 为什么要 | 建议 |
|---|---|---|---|---|
| `npm test` 看似绿色却漏 `.mjs`/工具测试 | 存在 | `package.json:16` | 旧快捷命令只覆盖 `.test.js` | 不把 `npm test` 当全量；L2 显式覆盖两个扩展名和 `tests/tools` |
| 根目录默认 `node --test` 递归发现 `artifacts/` 副本 | 存在 | `node --test --test-concurrency=1` 无路径 | Node 默认发现会进入证据副本 | 干净副本或显式 `tests/**/*.test.js` / `.mjs`；不要用含 `artifacts/.../repo` 的根 |
| 全量 Node 很长 | 存在 | 1152 个测试文件 | 真实回归覆盖 | 只在 L2/L3；L1 用精确文件；历史 23–26 分钟 |
| E2E 自动截图 | 存在 | `proof.js:25` + `:49-54` | 保留每例视觉/运行证据 | 每轮使用独立 `R275_E2E_SCREENSHOTS`；L3 证据目录与生产目录分开；不把截图当 diff |
| E2E 固定端口/Chrome/4 workers | 存在 | `playwright.config.js:23-30` | 本机稳定性和历史竞态经验 | 运行前查 15199；不共享生产端口；并发负载写入性能证据 |
| `npm run test:e2e` 不自动隔离数据 | 存在 | 配置只传 `R275_PORT` | 当前配置边界 | 调用者设置 `R275_DATA_DIR`；核 `/api/health` 属测试实例 |
| `verify-effective` 与 `verify-schedule --effective` 重复 | 可选重复 | 两者都包含 E4–E8 | 单独诊断与合并排期 | L2 选 `verify-schedule --effective`；改矩阵需要定向诊断时再跑 effective |
| `verify-batch-plan` 与生成器 | 不能混用 | `export-batch-plan` 写 ledger | 一个校验、一个重建 | 门禁用 verifier；生成器只在明确维护步骤执行并审查 diff |
| `export-batch-table` 与 `verify-batch-table` | 不能混用 | 前者写 `rule-table.md` | 生成与校验职责不同 | 先在独立副本生成，再只读验证；不要拿生成成功代替原文/证据校验 |
| `export-contract` 默认旧 B05 路径 | 存在 | `tools/export-contract.mjs:14` | 历史默认值 | 必须 `--out` 新路径；快照只作索引，Group 核全部读写方 |
| 启动脚本可能意外重复构建 | 存在 | `启动R275.bat:37-53` | 防止过期 `dist` | L3 先完成唯一构建，再启动；不要同时跑共享 `dist` 构建 |
| 默认 schedule 模式是历史 S6 | 存在 | `verify-schedule.mjs:5-7` | 历史过渡兼容 | 当前矩阵必须带 `--effective`/`--coverage`；默认 PASS 不代表新矩阵 |
| 旧 review 工具仍在仓库 | 存在但已废除 | `tools/check-review-gate.mjs` 等 | 历史流程留存 | 不加入日常命令；只在历史复验时按专门流程 |
| 旧 `dispatch-agent.cjs` 含硬编码凭据 | 存在 | `tools/dispatch-agent.cjs` | 旧模型/provider 派单 | 不执行、不复现、不传播；隔离/仅审计 |
| 历史 `artifacts/**` 脚本/日志被误当入口 | 存在 | 大量 `*.ps1`/`*.py` | 历史证据/一次性复现 | 不作为产品门禁；只读引用，禁止随手执行 |
| 没有 CI，完全靠手工命令 | 存在 | 无 CI 配置 | 当前仓库形态 | 如果未来加 wrapper，必须保留失败阻断和独立义务；不要在本次未批准前改脚本 |

## 7. 现状与建议改动（尚未执行）

### 现状

- 快检工具已经足够快，但入口分散在 AGENTS、PLAYBOOK、任务派单和临时脚本中。
- `npm test` 的名字容易被误解为全量；`npm run test:e2e` 也没有封装数据目录/截图目录隔离。
- 全量 Node 历史上都要 23–26 分钟，失败数量也不稳定；不能强迫它进入 L0/L1。
- 结构校验有清晰输出，但 2308 条业务义务仍需人工/Group 读证据；工具只能做索引或结构不变量。

### 若用户确认后，可考虑的最小改法

不建议现在就改；若批准，优先做“入口命名和防误用”，而不是再造一套测试逻辑：

1. 增加 L0 变更选择说明/脚本：根据 Git 变更选择差分检查、20 KB 扫描、必要 `verify-*`，禁止无条件全跑。
2. 增加 L1 显式测试 mapper 或文档：从变更文件映射精确测试和直接消费方；不改变现有测试内容，不降低负例。
3. 增加 L2 只读门禁包装：干净副本、隔离数据/端口、显式 Node 全量、单个构建写入者、浏览器影响范围；输出失败项和退出码。
4. 给 `test:e2e` 加数据/截图隔离入口或文档校验；不把截图放到共享真实证据目录。
5. 统一 `verify-schedule --effective` 与 `verify-effective` 的职责说明，避免每次重复跑两份相似结构检查。
6. 维持旧生成器、旧 review 工具和 `dispatch-agent.cjs` 的边界说明；不因整理入口而恢复已废除流程。

任何改动前需用户确认；本次报告没有创建这些脚本或配置。

## 8. 证据边界、缺测和风险

- 本轮没有执行完整 494 项 Playwright；固定端口、Chrome、4 workers、自动截图和在途任务使重复全量不安全。只有 `--list` 结果和一条 5.974 秒样本。
- 本轮没有重跑当前全量 Node；历史日志全部退出 1，不能作为当前 PASS。全量耗时范围来自真实历史日志，不是刚才重复跑。
- 本轮没有启动/停止真实生产，没有真实桌面快捷方式、生产库、T+0/T+5/T+10/T+15 采样。
- 本轮没有逐条审 2308 条有效义务；结构工具 PASS 已明确不代表语义审核或验收通过。
- 隔离副本 `npm test` 的退出 1 至少包含缺少 frozen 原件夹具，属于环境不完整；不拿它判定产品。
- `verify-batch-plan` 依赖 `artifacts/B01/remap-proposal.md`；隔离副本缺件曾 `ENOENT`。干净 L2 副本必须补齐必要只读夹具，否则会出现假失败。
- `verify-readers` 的 `TEST_ONLY` 条目不是 ZERO_READER，但仍需 Group 人工核实际全部读写方；工具不能替代结构审查。
- `export-contract` 的 `missing=2`（seq 124/125）和 `state=43` 是索引事实，不是本轮验收结论；本轮没有擅自补充索引。
- 计时受共享环境负载影响；同一命令在不同负载下可能明显波动，不能把一次墙钟当性能 SLA。

## 9. 对五项最高要求和 20 KB 的影响

本报告没有降低任何判据；建议的 L0/L1/L2/L3 都以下列要求为前提：

- 功能完整：每个有效独立需求仍要有序列、条件、禁止事项、例外、负例和可运行证据；L0/L1 只是提前筛选，不能减少义务或证据。
- 模块化：依赖接口、单一职责、组合优先、状态纪律仍是 Group 的实际核对内容；`verify-readers` 仅作索引，不代替实际 import/调用面和状态持有者一致性检查。
- 禁止补丁套补丁：不通过新增旁路、兼容层或重复规则来缩短门禁；单一权威实现保持不变。
- 禁止给不存在的东西加判定、校验：不为“以后可能”增加空回退；不放无调用方公开面。L0/L1 不得用未实际消费的快速检查冒充覆盖。
- 必须留下良好的修改空间：建议优先拆入口/职责，不把事实复制到多处；不通过压缩、生成或改断言绕过 20 KB 或测试面积。
- 单文件上限 20 KB：仍是 `20000 B`，仍按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。L0 只做快速阻断，L2/L3 还要在完整工作区复核。
- 结构 PASS 不替代业务 PASS；历史 PASS 不替代当前裁决；本轮没有把任何独立义务标成已完成。

## 10. 等待用户确认

本轮只完成调研、实测、历史证据整理和报告，没有改脚本、产品、测试、配置、钩子、矩阵、台账或生产。建议用户先确认：

1. 是否采用四层边界（L0 失败阻断、L1 精确映射、L2 干净隔离全量、L3 真实环境终审）。
2. L2 是否把完整 494 项 Playwright 固定为全量阶段门禁，还是按阶段影响范围决定。
3. 是否允许后续新增 L0/L1/L2 包装入口，以及是否允许为 E2E 自动隔离数据/截图目录。
4. 是否继续保留旧 review 工具作为历史只读材料，避免误入日常流程。

在用户确认前，现行 AGENTS/PowerShell 规范仍有效，不能以本报告的建议替代当前流程。

## 附录：五项判据原文

以下原文来自 `AGENTS.md`「最高要求」，本报告只读引用，不改写：

### 1. 功能完整

本轮每个有效独立需求均有可运行证据（文件:行、测试用例或命令及实际输出），不丢 seq、适用条件、禁止事项和例外。权威义务为原始Grill 1120条逐字规则及全部后发明确覆盖/新增；原始记录逐条溯源，独立义务独立状态，覆盖的旧义务退出有效验收矩阵，新增义务独立列项。原始536行G勾选表及19项历史追补只是历史证据。单阶段按本轮义务与依赖验收，终局核全量有效义务；不得以历史通过替代新裁决或未执行证据。

### 2. 模块化

依赖单向、职责分层、领域可脱离UI测试。四个子条同时适用新改动与相关存量代码：

- 依赖接口不依赖实现：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、读写内部字段。Group 独立核对 import/调用面；机检仅作结构索引，不解析中文散文。
- 单一职责：一个模块全部输出归属一个问题，移走该问题全部输出一起失效（共灭）；需「还…还…顺手…」才算完即屎山信号，按功能边界拆分。Group 阅读导出面及全部调用方判归属；主控和机检只报候选信号，`tools/export-contract.mjs` 快照只作索引。不得以导出个数、句中是否有「还」、动词个数判定，不由用户判结构。
- 组合优先于继承：新代码不得新增 `extends`；复用以函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
- 状态纪律：全局/模块级可变状态仅限代码内 `@state-holder` 登记的持有者（已有豁免 `store.js`、`panel-stream.js`）；新逻辑优先纯函数，输入到输出、不碰外部。Group 核对快照、全部读写方及登记一致性。

单文件上限20 KB：`.git/hooks/pre-commit` `LIMIT=20000`，`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限拒绝提交。按功能边界拆分，禁止压缩、代码生成绕过、`--no-verify`、上调阈值。与四子条并列，任何改动不得削弱。

### 3. 禁止补丁套补丁

同一业务规则只有一个权威实现；不用覆写、旁路、兼容层、后置迁移修缮基线。用户明确要求的历史图片、备份等业务迁移按其裁决处理，仍须保持单一规则和数据一致性。

### 4. 禁止给不存在的东西加判定、校验

不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。

### 5. 必须留下良好的修改空间

一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。
