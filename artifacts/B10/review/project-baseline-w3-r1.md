FULL_REVIEW: FAIL

# B10 W3 独立审核与最终门禁

515 依赖守卫通过。两种保存入口实测在现用名称不变时误发改名通知（F01）。B10 全量 2,133 项，2,131 通过、1 失败、1 跳过，唯一失败是 720 用例等待失稳（F02）。构建、体积、四校验器和归属快照通过。

## 候选与取证范围

实测候选 `FILE=1223 BYTES=87131 SHA=16abe2079f1c23ce369faf05b1a81835b4759846bb0f34508831cc4705b33f23`。范围为 seq 515、直接消费方、偏好包与退出相邻回归，以及 B10 全候选门禁。

工作区实测 `node D:/tmp/b05-fp.cjs` 与派单完全一致。该指纹统计 `src/`、`tests/` 的 1,223 个文件，87,131 B 为清单文本长度。派单机检 `node tools/check-dispatch.mjs --strict artifacts/review-dispatch/project-baseline-w3-r1.md` 三项 PASS，五项原文命中 11 行、`BATCH=B10 SEQ=515 MUTATE=1`、`method-words=0`。

逐字节比较 W1 副本和现行 `src/`、`tests/`、`tools/`，共见八处变化。W3 是 `main.js`、`http/routes.js`、`_app-process.mjs`、新增的 515 SSE 用例和 `check-dispatch.mjs:23` 的审批声明登记。其余三文件为 W2 的两用例与共享等待。执行原派单机检 `node tools/check-dispatch.mjs --strict artifacts/dispatch/project-baseline-w3.md`，两条产品路径的批准均 PASS。

## W3 义务与审核

- `ledger/BATCH_PLAN.csv:516` 将 seq 515 指向 G-CAND-536。权威原件 `G_CURRENT_EFFECTIVE_CLEAN.json:4724–4728` 要求显式保存、三序一起生效、未改组保持原值，失败保留有效配置。W3 维持这一提交入口，并把面板事件接线移到组合根。
- 对照 W1 的候选，`src/server/http/routes.js:44–51,84–89` 删除对 SSE 实现的 import，仅在 `applyNameOrder` 返回正计数时调用注入的 `publishPanel`。`src/server/main.js:79–83,348,384` 统一拥有事件常量、广播入口和装配，名称序与 account-health 共用该发布函数。前端真实消费者 `src/web/shell/stream-wiring.js:15–21` 触发通知修订和面板重读。原广播器 `src/server/artist-panel/stream.js:32–55` 继续负责订阅、推送和关闭。
- `tests/unit/account-health/dependency-direction.test.js:88–92` 守卫原样运行。它实际枚举服务端 import 反向边，现行候选仅有 `main.js`。W1 原始隔离日志 `w3-alone.tap` 为 7 pass / 1 fail，当时确有 `http/routes.js` 与 `main.js` 两条边。
- `tests/integration/settings/515-name-priority-notice.test.mjs:11–77` 启动真实 `main.js`，连接真实回环 SSE。只改图片序为 0 帧，名称写入语句失败得到 HTTP 500、名称和名称序保留且 0 帧，两名画师同时改名为 1 帧，原样再存保持 1 帧，保存原序反向改名后累计 2 帧。同跑的 515 事务、存量键、真实保存即时生效用例均通过。
- 全仓 `createRoutes` 真实装配调用为 `main.js:384`。其余四处调用是 `tests/integration/{cover/746-visible-priority-and-pool-tier.test.js:159,waterfall/756-recovery-filter.test.js:69,lifecycle/_exit-fixture.mjs:73,misc-search/526-create-routes-wiring.test.js:22}`，分别运行封面、恢复过滤、退出或清单，均未触发改名。夹具 `tests/integration/settings/_app-process.mjs:50–60` 的新增返回值 `baseUrl` 由真实 SSE 用例消费，其既有调用方同跑。
- 偏好包的应用经 `src/server/settings/routes.js:44–47`、`src/server/settings/preference-package.js:79–85,104–119` 复用同一三序提交与名称回调。退出链经 `src/server/http/routes.js:175–186`、`src/server/lifecycle/routes.js:24–75` 使用同一流处理排空、关流与失败恢复。

`node --test --test-concurrency=1 --test-reporter=tap` 加 `tests/unit/account-health/dependency-direction.test.js`、四个 `tests/integration/settings/515-*.test.mjs` 和 `tests/integration/misc-search/526-create-routes-wiring.test.js`，实测 **16 pass / 0 fail / 0 skip**，exit 0。相邻回归用同参数，逐一展开 `tests/integration/settings/84-*.test.mjs`、`tests/unit/web/84-*.test.mjs`、`tests/integration/lifecycle/1105-*.test.mjs`、`tests/unit/web/1105-*.test.mjs`、`tests/integration/account-health/*.test.js` 及 `tests/integration/platform/504-*.test.mjs`，实测 **90 pass / 0 fail / 0 skip**，exit 0。命令完整参数与输出均有隔离日志。

## 隔离全量门禁

宿主 Node `v24.21.0`。隔离根 `D:/tmp/b10-w3-r1-2e8988b9`，执行目录为其下 `candidate`。复制当前 `src/`、`tests/`、工具、账本、原件、依赖及门禁所读证据文件。工作区与副本的指纹均已核对。子进程使用隔离的临时目录、用户配置与 SQLite，环境不继承项目密钥配置，Node 出站守卫只准回环连接。

已逐字节带入 `artifacts/B05/m5/legacy-similarity-constants.json`、`artifacts/B05/m5/comparator-vectors.json`。用相同 Node 参数定向运行 `tests/unit/similarity/comparator.test.js`、`tests/unit/web/681-comparator-constants.test.js`、`tests/unit/web/681-comparator-vectors.test.js`，实测 **6 pass / 0 fail / 0 skip**，exit 0。W1 首轮三项缺文件的红属于隔离夹具缺件。本轮副本仅带现行 `tests/` 与必需资产，`artifacts/B03/snapshots/` 的历史用例未进入发现范围。W1 补齐后同口径全量为 2,132 项，r6 宽口径 2,224 项包含历史样本，计数口径详见 W1 独立报告。

| 命令 | 实测 | 日志 |
| --- | --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` | exit 1，2,133 项，2,131 pass、1 fail、1 skip、0 cancelled、0 todo，302,647 ms | `full-node.log:12861–12869`，唯一失败见下文 |
| `node node_modules/vite/bin/vite.js build` | exit 0，Vite 5 将 743 个模块打包，16.49 s。记录 Sass 弃用和 chunk 大小警告 | `build.log` |
| `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }`，按 hook 后缀计数 | 1,223 文件，`CODE_COUNT=0`；裸计数 2 为登记数据 JSON；`main.js=19500 B` | `size.log`；同命令已在副本复跑 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，102 文件，G=536、nonG=572 | `package-audit.log` |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` | `batch-plan.log` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，S4 漏 0 / 多 0 | `schedule.log` |
| `node tools/verify-batch-table.mjs B10` | exit 0，`PASS BATCH-TABLE B10`，10 已实现 / 4 待依赖 / 5 待填 | `batch-table.log` |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1743` | `readers.log` |
| `node tools/export-contract.mjs --seqs 52,84,86,502,504,514,515,516,527,528,529,530,531,532,533,534,535,1079,1105 --out D:/tmp/b10-w3-r1-2e8988b9/B10-contract.json` | exit 0，`SNAPSHOT modules=434 seq=211/19 missing=0 state=19`。211 为仓内已识别 seq 数，B10 的 19 项各有前缀用例。515 共 8 个，SSE 模块的唯一服务端直接导入者为 `main.js` | `contract.log`、`B10-contract.json` |

全量的 1 项 skip 是用例自报的端口环境跳过（`full-node.log:9466`）。两份 681 夹具所支撑的用例在定向与全量均绿，出站守卫拦截 0 次。W1 补夹具后的 4 个逐名失败在当前全量均过。现红属于 W2 已提示的另一个 720 现行用例。B10 校验器接受目前的 10/4/5 账面分布，归属快照反映用例文件，第一段收口所需的最终回填与全量绿灯仍缺。

## 发现与裁定

### F01 · seq 515 跨层事件契约断裂（REVIEW.md §1.2）

`src/server/identity/names.js:25–33` 在胜出来源变化时直接将计数加一。`src/server/identity/repository.js:126–132` 遇到同名会在写之前返回，当前名称行毫无变化。`src/server/http/routes.js:84–89` 把该计数当作换名证据，继而由 `src/server/main.js:82` 广播 `panel-changed`。前端 `src/web/shell/stream-wiring.js:15–21` 收到后会刷新面板并推进通知修订。

在隔离目录使用真实 `main.js`、临时库和 SSE。K 从 `pending_verification` 出发，经 `src/server/platform/adapters/registry.js:83–141` 对本地模拟 Booru 的生产验收路径正式转为 `active`。两个来源相同名称是普通允许的数据。两个端点都实测 HTTP 200、名称序变为 `K,Y,D,P`、现用名称行的 `id/name/kind/source` 四字段完全相同，却各发送 **1** 条目标帧，期望 **0**。相同端点使用不同名称时，各真实改名并恰发 1 条。

隔离执行目录 `candidate` 下运行 `node --test --test-concurrency=1 --test-reporter=tap ../name-probe.test.mjs`，使用上述回环守卫和临时环境，得到 **5 项 / 3 pass / 2 fail**，exit 1（`name-probe.log:3–75`）。失败分别是 `PUT /api/settings/source-priorities` 与 `POST /api/settings/preference-package/apply`。合并为同根因 F01。修复边界是名称更新的事实与单次通知的映射，普通保存与偏好包应用共享该路径。

在单独对照树中只替换 `src/server/main.js` 和 `src/server/http/routes.js` 为 W1 字节。原样依赖守卫再次得到 **7 pass / 1 fail**，两处 import 正是 `http/routes.js` 与 `main.js`（`w1-guard-control.log:14–42,77–85`）。同一 K 验收与 SSE 探针得到 **3 pass / 2 fail**，同名两例的实际值完全一致（`name-probe-w1.log:3–75`）。W3 的依赖整改已闭合，F01 是本轮用户明确要求验证的存量行为。

另有一条非阻断观察 **W01（提交时序）**。探针在临时库新增人工延迟外键，让改名写完后外层 COMMIT 才失败。实际 HTTP 500、数据库回滚、收到 1 帧（`name-probe.log:63–68`）。`priority.js:116–126` 在外层 `settings/routes.js:15–17` 持久化前回调，外层 COMMIT 在 `db.js:64–77`。现行迁移无这一延迟约束，该探针只证明时序，F01 证据来自现行结构及合法同名数据。

### F02 · seq 720 现行全量运行门禁失败

`full-node.log:7483–7507` 实测 `tests/unit/download/720-file-read-error-retry.test.js:74` 读取 `running`，期望 `completed`。随后用例收尾关库，尚未结束的 worker 报 `database is not open`。该用例在 `:13–15,71–74` 用 500 次 `setImmediate` 等状态，耗尽后直接读任务。W2 通过的 `720-obtained-size-admission` 三项和 721 仍然绿。本条记录为全量门禁失败，下载产品行为归因见下方对照。

### F02 复跑与归因

候选原文件单跑 `node --test --test-concurrency=1 --test-reporter=tap tests/unit/download/720-file-read-error-retry.test.js` 三轮均通过（`720-original-1.log` 至 `720-original-3.log`）。对照树的下载生产代码一致，原 500 次等待和业务断言都保留，随后用现有 `tests/_download-task-wait.mjs:6–18` 等待同一行达到 `completed`。同命令五轮 **5 pass / 0 fail**。第四轮旧预算耗时 43 ms，读到 `running`，59 ms 观测到 `completed`，重试次数、字节及文件登记断言全部通过（`720-state-final-4.log:3–13`）。这与 W2-O01 已标出的同类固定轮数等待相符，归于用例等待失稳。业务重试完成有实测证据。F02 保留在全量门禁实际计数中，和 F01 的产品事件缺陷分别登记。

取证过程的夹具调整仅在隔离根。第一版名称探针预期遗漏存量 `null` 源键，修正后再测事件。720 的首版对照导入路径在进入用例前失败，修正后使用五轮结果。两处取证脚本错误未进入候选全量计数。施工报告中的 `uv_spawn` 未在本轮有效候选命令中出现。

## 五项判据与结论

| 判据 | 结论 |
| --- | --- |
| 功能完整 | **FAIL**。515 已交付路径的真实改名正例通过，同名反例 F01 失败。B10 全量因 F02 保持红灯。 |
| 模块化 | **PASS**。SSE 广播器的服务端 import 唯一在组合根，路由依赖注入签名。移走面板变更发布职责时，本次新增的注入和两个绑定一起失效。无新增继承、模块级可变状态或私有字段访问。20 KB 超限数 0。 |
| 禁止补丁套补丁 | **PASS**。本轮把同一发布调用移到组合根。名称重算、保存与广播各复用原有生产入口。F01 位于被沿用的重算计数契约。 |
| 禁止给不存在的东西加判定、校验 | **PASS**。本次新增发布函数有两个直接生产消费点，夹具属性供真实 SSE 使用。四校验器均过。 |
| 必须留下良好的修改空间 | **PASS**。事件名和发布装配集中，两个保存入口共享名称更新与通知路径。F01 的同类反例在该共同路径复现。 |

截至报告定稿，隔离副本和工作区重算指纹均为 `FILE=1223 BYTES=87131 SHA=16abe2079f1c23ce369faf05b1a81835b4759846bb0f34508831cc4705b33f23`。仓库写入限本报告，验证产物保存在隔离根。未提交、未接生产、未使用真实凭据。
