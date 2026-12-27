# 第二阶段整体验收问题 · 消耗额度链 Group 独立红态与旧测试纠偏验证

- 日期：2026-12-19（Asia/Shanghai）
- 基线：`7562eb7ad8bd2603e9f48775c1e3053e56bb06ea`（`main`，真实工作树含既有已跟踪/未跟踪改动）
- 模式：消耗额度链；Group 只读审看测试、独立执行、交付客观事实；不编写/修改测试，不改产品，不做产品根因分析或初步定位，不派子任务，不提交，不启停生产服务
- 结论：**本轮不是全仓门禁，也不是 PASS**。选定 97 个测试文件在系统临时目录的独立副本中分 5 批串行执行，合计 561 项：**546 pass / 13 fail / 1 cancelled / 1 skipped**；5 批退出码依次为 `1, 1, 0, 1, 1`。另做 5 组独立复验。所有原始日志、命令、退出码、环境与复验证据均在 `artifacts/B03/circle-y123-20261218/phase2-gates-independent-red/`。

## 1. 范围、环境与隔离

### 1.1 选择口径与去重

从以下五类来源取并集并去重，未运行全仓门禁：

| 来源 | 数量 |
|---|---:|
| `report-group-phase2-full-gate-triage.md` §3 的 44 项失败路径（按 `tests/...` 去重） | 35 |
| Astra 第一段报告末尾补充文件 | 5 |
| 3 个跳过项对应文件 | 3 |
| `report-group-phase2-all-targeted-green.md` 的原 57 文件定向集 | 57 |
| 本轮实际已改/新增的相关产品阶段测试（排除工具测试与不在上述来源中的 `781-stream-snapshot.test.mjs`） | 66 |
| **并集（去重）** | **97** |
| 缺失文件 | 0 |

- 选定清单：`phase2-gates-independent-red/manifest/selected-tests.txt`（97 行）
- 选择摘要：`phase2-gates-independent-red/manifest/selection-summary.json`
- 分 5 批的完整清单：`manifest/batch1.txt`（23）、`batch2.txt`（25）、`batch3.txt`（25）、`batch4.txt`（13）、`batch5.txt`（11）
- 说明：`tests/integration/backup/781-stream-snapshot.test.mjs` 是未跟踪文件，但不在 44 项失败、Astra 补充、3 跳过、原 57 文件或本轮变更测试/夹具直接消费者中，本单未执行，不冒充覆盖；工具测试不在本单范围。未运行全仓 `node --test`。

### 1.2 独立副本、构建与环境

- 独立工程副本（系统临时路径，不在仓库内）：`D:\tmp\r275-phase2-gates-red-20261219-151408\repo`
- 隔离数据根：`D:\tmp\r275-phase2-gates-red-20261219-151408\data`，各批使用独立子目录
- 运行时：Node `v24.21.0`、npm `11.19.0`、Windows `10.0.19045`
- 依赖：副本 `node_modules` 指向工作树 `node_modules`（未复制生产数据、账号、Cookie 或真实图片）
- 工作树与副本一致性：对 `src/**`、`tests/**`、`package.json`、`package-lock.json`、`vite.config.js`、`启动R275.bat` 共 **2113 个文件**做 SHA-256 对比，**0 不一致**（`env/worktree-copy-compare.txt`）
- 代理：每批执行前清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 及其大小写变体，设 `NO_PROXY=*`（各 `batch*.result.json` 记录 `proxyEnvCleared: true`、`noProxy: "*"`）
- 测试网络：仅使用仓库既有 MockAgent / 本机回环合成响应夹具；未复制或访问生产数据库、账号、Cookie、真实图片或凭据
- 端口：各批使用独立回环空闲端口；`batch*.result.json` 记录实际端口
- 静态产物：仅在独立副本执行 `npm run build`，**EXIT=0**，耗时 20.78s，生成 `dist/web/index.html` 与 `assets/`（`build/build-result.txt`、`build/npm-build.log`）；未写共享 `dist`、未启停生产服务
- 真实工作树基线摘要：`env/repo-baseline.txt`、`env/git-status-tests.txt`
- 20KB 体积只读扫描：`src/**` 与 `tests/**` 超过 20000 字节的文件数为 **0**（`env/size-scan-over-20kb.txt`）

## 2. 执行结果总表

完整原始命令保存在各 `logs/batch*.result.json` 的 `command` 字段；完整 stdout/stderr 逐字保存在 `logs/batch*.stdout.log`、`batch*.stderr.log`（全部 stderr 为 0 字节）。命令统一为 `node --test --test-concurrency=1 <manifest 中该批文件>`。

| 批次 | 文件数 | tests | pass | fail | cancelled | skipped | exit | 耗时 | 端口 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| batch1 | 23 | 101 | 93 | 8 | 0 | 0 | 1 | 40.8s | 2184 |
| batch2 | 25 | 183 | 182 | 1 | 0 | 0 | 1 | 276.0s | 2945 |
| batch3 | 25 | 157 | 157 | 0 | 0 | 0 | 0 | 75.4s | 5789 |
| batch4 | 13 | 55 | 51 | 3 | 1 | 0 | 1 | 112.0s | 6568 |
| batch5 | 11 | 65 | 63 | 1 | 0 | 1 | 1 | 82.6s | 7632 |
| **合计** | **97** | **561** | **546** | **13** | **1** | **1** | — | — | — |

机器可读汇总：`manifest/batch-summaries.json`；逐文件结果：`manifest/per-file-outcomes.csv`。

### 2.1 独立复验

复验只重跑失败文件，环境与批次一致（独立数据目录、回环端口、清代理）：

| 复验 | 命令目标 | tests | pass | fail | cancelled | exit | 与批次对比 |
|---|---|---:|---:|---:|---:|---:|---|
| recheck831 | `tests/integration/b12/831-short-link-endpoint-trust.test.mjs` + `831-unknown-format-stays-unknown.test.mjs` | 13 | 5 | 8 | 0 | 1 | 8 项全部复现 |
| recheck25 | `tests/integration/identity/25-real-startup.test.mjs` | 6 | 5 | 1 | 0 | 1 | stalled 复现 |
| recheck640 | `tests/integration/library/640-fast-start.test.mjs` | 8 | 6 | 1 | 1 | 1 | 2 项失败复现（其中 1 项按 cancelled 计） |
| recheck801 | `tests/integration/restore/801-pending-terminal-no-retry.test.js` | 3 | 2 | 1 | 0 | 1 | 并发用例复现；首用例通过（间歇） |
| recheck212 | `tests/integration/platform/212-shared-image-routing.test.mjs` | 13 | 12 | 1 | 0 | 1 | TypeError 复现 |

复验命令、退出码与输出：`logs/recheck*.result.json`、`logs/recheck*.stdout.log`。复验汇总：`manifest/recheck-summaries.json`。

## 3. 失败事实与分类

> Group 仅报告是否复现与测试事实，不对根因作结论；以下“产品候选红”表示测试断言与已确认裁决一致且失败现象指向产品候选行为，不等同于根因已定位。

### 3.1 真实产品候选红

#### A. 可信 Pixiv 短链：`831`（8 项失败，全部复现）

文件：
- `tests/integration/b12/831-short-link-endpoint-trust.test.mjs`（7 项失败）
- `tests/integration/b12/831-unknown-format-stays-unknown.test.mjs`（1 项失败；该文件另 2 项通过）

| 用例（测试声明行） | 断言位置 | 预期 | 实际 | 事实 |
|---|---:|---|---|---|
| 短链正常 302→Pixiv 本地化主页：按最终 URL 取 UID（:69） | :87 | `outcome === 'ok'` | `'uncertain'` | 复现；拦截器未被消费 |
| 短链跨域到 Pixiv 终点：host 是 Pixiv 即接受（:93） | :111 | `outcome === 'ok'` | `'uncertain'` | 复现；拦截器未被消费 |
| 短链跳转环：如实返回 unreachable 且候选为空（:116） | :126 | `outcome === 'unreachable'` | `'uncertain'` | 复现 |
| 画师短链绑定须核对终点 UID 与接口身份 `123`（:131） | :144 | 请求被消费且绑定 | `UndiciError: 3 interceptors are pending`（`pixiv.me/artist`、`pixiv.net/users/123`、`pixiv.net/ajax/user/123?full=1` 均 0 次） | 复现 |
| 画师短链绑定须核对终点 UID 与接口身份 `456`（:131） | :144 | 同上（不一致应拒绝） | 同上 3 个拦截器 pending，0 次请求 | 复现 |
| 画师短链不能借作品或通用夹具路径确认身份 `/artworks/123`（:158） | :165 | 不产出绑定 | 2 个拦截器 pending（`pixiv.me/alias`、`pixiv.net/artworks/123` 均 0 次） | 复现 |
| 画师短链不能借作品或通用夹具路径确认身份 `/profile/P/123`（:158） | :165 | 不产出绑定 | 2 个拦截器 pending（均 0 次） | 复现 |
| 已识别的可信短链连接失败明确不可访问（`831-unknown-format…:70`） | :76 | `outcome === 'unreachable'` 且消费 `pixiv.me/offline` 拦截器 | `UndiciError: 1 interceptor is pending`（0 次） | 复现 |

两文件合计另有 5 项通过：`831-short-link…` 中的 `302→404`、`302→403+challenge`、`302→同源非 Pixiv host`（均 `uncertain` 且候选空），以及 `831-unknown-format…` 中的 `831 未知域的 users 路径不能当作可访问的 Pixiv 入口`（`http://127.0.0.1:1/users/18026` → `uncertain`）、`831 未识别格式保留未知`（本地服务 `/illust/123` → `uncertain`）。

**忠实性核查**：上述断言直接对应用户 2026-12-19 裁决“支持可信 Pixiv 画师短链；核实最终合法 Pixiv 主页及真实 UID 再绑定；网络失败/循环如实提示不可访问；无可靠证据不强绑”。正例断言最终 URL `/users/{uid}` + `/ajax/user/{uid}?full=1` 返回的 `userId` 一致才绑定，且 `accountUid` 精确等于最终 UID；UID 不一致、作品路径、通用 `/profile/P/` 路径、未知域、连接失败、循环均要求 `uncertain`/`unreachable` 且候选与账号为空；绑定类用例显式 `assertNoPendingInterceptors()`，故 pending 能暴露“未发起请求”。测试未削弱旧断言/负例。

**测试覆盖观察（非本轮失败原因）**：`302→404`、`302→403+challenge`、`302→同源非 Pixiv host` 三个负例（文件 `:20`、`:35`、`:52`）未调用 `assertNoPendingInterceptors()` 或检查 `agent.pendingInterceptors()`；当前产品提前返回 `uncertain` 时它们会通过，不能仅凭这三项证明产品确实完成了跳转后再判定不可信。正例与绑定负例未受影响，仍真实复现红态。

#### B. 无关文件读取阻塞 159 画师启动发现：`25-real-startup`（1 项失败，复现）

- 文件：`tests/integration/identity/25-real-startup.test.mjs:55`（`stalled` 场景）
- 失败位置：`:154`，`assert.match(output, /startup identity discovery started pending=159/)`
- 实际输出：`R275 访问地址: http://127.0.0.1:5401/\nlibrary startup scan started\nartist profile refresh failed D 1 no_eligible_port\nunrelated original blocked\n`
- 诊断：`{"scenario":"stalled","forwarded":2,"works":0,"pending":159}`
- 同文件 `normal`、`busy`、`locked`、`limited`、`cross` 5 个场景均通过（batch2 与 recheck25 一致）
- 忠实性核查：测试在 preload 中阻塞无关文件 `a0/999999 a0.jpg` 的 `fs.promises.readFile`，要求主进程在无关读阻塞期间仍输出 `startup identity discovery started pending=159`（`:154`）、完成独立绑定账号 `a1` 的抓取任务且记录 `port_observation`（`:164–175`），再释放无关读并核对 `a0` 摘要更新（`:176–179`）。断言保持“无关任务不得阻塞独立工作”的原方向，未放宽；失败为产品候选红。

#### C. 桌面 quick_check 闸门：`640-fast-start`（2 项失败，均复现）

文件：`tests/integration/library/640-fast-start.test.mjs`

| 用例（声明行） | 失败位置 | 预期 | 实际 |
|---|---:|---|---|
| desktop serves writes, events and paged covers while quick_check is pending（:133） | :133（整个用例 30000ms 超时） | 闸门未释放时写/事件/分页/封面可用；下载为 `accepted:true, created:false, reason:'source_deferred'`，面板有 `waiting`，放行后原图写入 | `test timed out after 30000ms`（未打印中间步骤） |
| 归属已知时也必须等 quick_check 放行才写原图（:194） | :204 | `panel.running` 存在该 work 的 `pending` 或 `waiting` 行，且无完成记录；放行后才写原图 | `assert.ok(...)` 为 false；3.91s 内即失败 |

- 同文件其余 6 项通过（含 `640 failed desktop quick_check takes business routes offline on the same port`、`history restart`、`startup registration` 等）；batch4 与 recheck640 结果一致。
- 忠实性核查：`:176–188` 已按 2026-12-19 新裁决改为 `source_deferred`/`waiting`/放行后才落盘并核对各档目录与字节；`:204` 要求快速启动期间下载请求进入面板可见的 `pending/waiting`，未要求立即完成。测试断言与裁决一致。`test timed out after 30000ms` 未输出具体等待点，无法仅凭日志区分是产品未推进还是测试等待点；需产品整改后复验。

#### D. 截断 PNG 完整性：`801-pending-terminal-no-retry`（2 项失败，1 项间歇、1 项稳定）

文件：`tests/integration/restore/801-pending-terminal-no-retry.test.js`

| 用例（声明行） | 失败位置 | 预期 | 实际（batch4） | 复验 |
|---|---:|---|---|---|
| 801 待确认任务不再重试；720 尺寸不符与无法证明完整的截断仍按失败重试（:12） | :25 | 截断任务 `status === 'failed'` | 实际 `'completed'`（`无法证明完整的解码失败走失败重试`） | recheck801 **通过**（未复现）→ 间歇 |
| 720 并发大图完整性判定互不影响，截断 PNG 不能获准（:69） | :76 | 并发 3 次截断均以 `/download_integrity_rejected/` 拒绝 | `Promise.all (index 2)` 出现 `Missing expected rejection`，实际 `undefined` | recheck801 **再次失败**，同一位置 → 稳定复现 |

- 忠实性核查：`:25` 保持“无法证明完整即失败重试”的断言；`:69` 每轮并发执行 1 次小图尺寸拒绝、1 次完整 PNG 放行、3 次半截 PNG 拒绝，共 10 轮，未吞掉拒绝或降低并发。测试忠实于原有完整性规则，失败为产品候选红/间歇；第一个用例的间歇性需在整改后多轮复验。
- 该文件第 2 个用例（流式分流，`:30`）batch4 与 recheck 均通过。

### 3.2 测试自身失败

#### E. `212-shared-image-routing.test.mjs` 新增 219 P 图观测用例（1 项失败，复现）

- 文件/用例：`tests/integration/platform/212-shared-image-routing.test.mjs:182`（`219 P 原图实际发起才落一条 image 观测，不能归到 Ajax`）
- 失败位置：`:200`，`TypeError: Cannot read properties of undefined (reading 'port')`
- 栈：`src/server/crawl/port-observation-repository.js:62:28` ← `tests/integration/platform/212-shared-image-routing.test.mjs:200:31`
- 客观事实：
  - `repository.listPortObservations` 的既有签名（HEAD 与当前工作树一致）为 `listPortObservations({ port = null, since = 0, until = Number.MAX_SAFE_INTEGER, outcome = null, collectionId = null, limit = 20 })`，参数必须为对象；`src/server/crawl/port-observation-repository.js:62` 直接对参数解构。
  - 本用例在 `:200` 与 `:204` 均以无参 `repository.listPortObservations()` 调用；同仓库其他调用均传对象（如 `tests/integration/crawl/221-pixiv-image-observation.test.mjs:43` 的 `{ port, limit: null }`）。
  - 该 219 用例是工作树新增（HEAD 的 212 文件无此用例）。
  - 因此失败发生在测试调用 API 的入参，尚未执行到 `:204` 的 image 观测断言；不能据此判产品未记录 P image。需修正测试调用参数后再独立复验 219 行为。
- 同文件其余 12 项通过（batch5 与 recheck212 一致）。

### 3.3 环境/缺测

- `tests/integration/platform/504-gallery-verification.test.mjs:7`（`504 real X cookie through encrypted storage and native worker`）`# SKIP`：`skip: !process.env.R275_X_COOKIE_FILE`。本单未提供生产/真实 X 凭据；同文件其余 3 项通过（含 token 格式、旧校验失效、worker 拒绝匿名/限流）。属环境缺测，已如实登记。
- 原先缺 `dist/web` 导致的跳过/失败在本次独立构建后已消除：`640-startup-library-scan.test.mjs` 的 `640 homepage and its static module respond while startup is reading an original` 实际运行并通过（32.8s）；`80-desktop-entry-jxl`、`888-preview-detail-rotates`、`913-cross-image-navigation-preserves-position`、`945-archive-confirmed-chrome`、`781-cross-day-startup` 均通过。
- `r5 B1` 候选口环境分支：`port-qualification.test.js` 的 `r5 B1 监听不过：不发起探测、整口不合格` 在本次独立环境实际执行并通过（batch1 无 skip）。
- 未运行全仓门禁；`781-stream-snapshot.test.mjs` 不在本轮选定来源，未执行。

## 4. 重点用例忠实性核查（用户点名）

| 主题 | 用例与结果 | 是否真正检查预期（Group 独立审看） |
|---|---|---|
| 可信 Pixiv 短链最终 UID 校验 | `831-short-link-endpoint-trust.test.mjs:69–90`、`:131–154`：正例核对 `/users/{uid}` 与 `/ajax/user/{uid}?full=1` 的 `userId`，断言 `outcome/ok`、`platform/P`、`accountUid`、`strength/strong`、绑定 `manual`；UID 不一致 `456` 要求 `uncertain`、空候选、零账号 | 是；正例当前红（实际 `uncertain`），UID 不一致用例因请求未被消费而红 |
| 未知域拒绝 | `831-unknown-format-stays-unknown.test.mjs:62–67`（`127.0.0.1:1/users/18026` → `uncertain`、空候选、零账号）；`831-short-link…:20–67`（404/403+challenge/同源非 Pixiv） | 是；未知域用例通过。后三项负例通过但未断言拦截器被消费，存在“提前返回也通过”的弱证据（见 §3.1 观察） |
| 合法短链不可达/循环 | `831-short-link…:116–127`（循环 → `unreachable`、空候选）；`831-unknown-format…:70–80`（连接失败 → `unreachable`、空候选、消费拦截器） | 是；循环实际 `uncertain`、连接失败拦截器 pending，均复现红 |
| 无关文件读取不挡 159 画师 | `25-real-startup.test.mjs:55–179` stalled 场景 | 是；阻断无关原图读取并断言 `startup identity discovery started pending=159`、独立账号任务/端口观测完成、释放后摘要更新；当前红 |
| 801 截断完整性并发拒绝 | `801-pending-terminal-no-retry.test.js:69–80` | 是；10 轮并发混合小图拒绝/完整图放行/3×半截拒绝；并发用例稳定红，串行重试用例间歇 |
| P image 观测 | `212-shared-image-routing.test.mjs:182–206` | 断言目标正确（空库零行、仅一条 `P/image/original/ok`），但当前测试自身在 `:200/:204` 传参错误，尚未验证到目标行为 |
| 首次全量完成 | `617-first-full.test.mjs` 5 项全部通过；另 `835` 链接导入后 `first_full_done=1` 通过 | 是；断言新账号 `full_history`→成功后 `first_full_done=1`，既有账号增量，新增第二账号仍全量，失败/部分详情失败不写完成位 |
| 目录/数字档 | `708-preview-overwrite.test.mjs`（tier `null`/`5`）通过；`tests/integration/identity/472-coop-waterfall.test.mjs` 的 `479/473/708` tier `null/2/3/4/5` 通过；`640-fast-start` 的目录断言当前因闸门红未执行完 | 目录与档位断言真实检查（如 `画师甲/5/907_p0.jpg`、`path.basename(dirname(target))` 为档位或画师名）；640 的 quick_check 放行链当前红 |
| 旧备份结构 | `773-corrupt-recovery-mode.test.js` 5 项通过（含 `F06 兼容旧版恢复`）；`789-readonly-prepare.test.js` 通过；夹具 `tests/integration/_pre-045.js` | 是；`legacyBackup` 由空库重放到版本 31 再合成旧结构，保留 `_backup_meta` 来源；断言恢复前迁移、原备份字节不变、只读预览不改两库 |

补充通过的关键回归（与上述裁决直接相关）：`835` 链接导入/真实领域核实/首次全量（batch3 多项通过）；`1098` 启动发现、端口隔离、优先来源（batch2/5 通过）；`239` R34/G 独立计槽与冷却、`821` 429 Retry-After（batch5 通过）；`1066` 流式/未知尺寸/版本竞态（batch1/4 通过）；`1046/1053` 通知与候选详情（batch5 通过）；`472/473/479/549` 社团拆分、个人/合作归属与拒绝保留（batch3 通过）；`1006` 错误入口（batch1 通过）。

## 5. 已纠偏绿态登记（旧断言/旧夹具/环境项）

以下为本轮实测通过、可作为“已有正确行为或旧断言已纠偏绿态”的证据，不替代后续最终门禁：

- batch3（25 文件 157 项）**全部通过**：包含 `25-startup-profile-sync`、`25-startup-throughput`、`472-site-circle`、`472-coop-waterfall`、`539-external-profiles`、`539-startup-unbound`、`549` 系列（拒绝保留、过期候选、目录冲突中文、独立文件、人工拆分回滚、重复扫描幂等、拆分发现）、`551-multi-account`、`835` 链路/社团/人工关联/通知时序、`binding/conflicts/routes/schema-negative`、`555` 人工绑定入口等。
- batch1：`1006-error-entry-real-chain`（2 项）、`835-short-link-work`、`888/913/945` 浏览器链、`80` JXL 解码器、`44` 仅回环、`835` 紧凑/首页证据/输入种类/多候选、`946` 生产 baseUrl、`1066` 流式、`egress-whitelist`、`port-qualification`（r5 B1）、`835-coop-batch-import` 均通过。
- batch2：除 `25-real-startup stalled` 外全部通过（182 项），包含 1098 启动/授权/跨来源发现、25 合作首发/空目录/独立回链/待定重启/资料重试/159 场景的其余 5 场景等。
- batch4：除 640 与 801 的 4 项失败外均通过（51 项），包含 `773` 5 项、`781` 2 项（`health=200 page=200 ready=1226ms`、120000 相似对哈希）、`1098-catalog-start`、`615`、`617` 5 项、`1066` 4 项、`708` 2 项、`789`、`640-startup-library-scan` 8 项、`835-import-folder` 3 项。
- batch5：除 212 新增 219 用例失败与 504 一项 skip 外均通过（63 项），包含 1046/1053 通知、1098 统一端口 v41 升级、239 站点隔离、594 原生提取、835 链接覆盖等。

## 6. 测试自身/需修正的客观位置（本单只读，未修改）

1. **必须修正后再验**：`tests/integration/platform/212-shared-image-routing.test.mjs:200`、`:204` 的无参 `listPortObservations()` 与该仓库 API 的对象入参契约不符（`src/server/crawl/port-observation-repository.js:62`；HEAD 同签名）。这是 219 P image 观测用例当前的直接失败原因。
2. **覆盖增强（非当前失败）**：`tests/integration/b12/831-short-link-endpoint-trust.test.mjs:20–67` 的 404 / 403+challenge / 同源非 Pixiv 三个负例未断言 `pixiv.me` 与目标拦截器被消费；建议在保持负例结果断言的同时补消费断言，避免产品提前返回时形成空通过。
3. **间歇复验**：`tests/integration/restore/801-pending-terminal-no-retry.test.js:12` 在 batch4 失败、recheck801 通过；并发用例 `:69` 两次均失败。整改后需对两个用例均多轮复验，不能只跑一次。
4. **超时诊断**：`tests/integration/library/640-fast-start.test.mjs:133` 仅给出 30s 超时，未打印阻塞步骤；当前日志无法判断具体等待点（另一用例 `:194` 已明确暴露 `panel.running` 缺少等待行）。是否增加阶段诊断由后续获准测试范围决定，本单未改。

## 7. 真实工作树 `git diff --check` 与空白（只读记录）

在真实工作树执行 `git diff --check -- tests`：**退出码 2**，完整输出见 `env/git-diff-check-tests.log`。逐文件据实记录：

| 文件 | CRLF 行数 | 仅 LF 行数 | 实际行尾空格行数 | 现象 |
|---|---:|---:|---:|---|
| `tests/integration/_pre-045.js` | 37 | 0 | 0 | 整个新增文件为 CRLF，git 按行尾空白报错 |
| `tests/integration/notifications/25-candidate-preview.test.mjs` | 11 | 154 | 0 | 混合换行；新增的 11 行为 CRLF 被报错 |
| `tests/unit/platform/egress-whitelist.test.js` | 137 | 0 | 0 | 整个新增文件为 CRLF，git 按行尾空白报错 |

分析见 `env/diff-check-crlf-analysis.txt`。以上均为既有测试文件空白/换行问题，本单只读，未修复。`src`/`tests` 20KB 扫描无超限（0 个）。

## 8. 下一步依赖（交主控）

1. 主控核对本报告与证据；本单不派 Astra、不触发产品整改。
2. 当前稳定红：831 短链 8 项、25-real-startup stalled 1 项、640-fast-start 2 项、801 并发 1 项（另 801 首用例间歇）。这些是测试断言忠实于已确认裁决的产品候选红，按消耗额度链交 Astra 归因前需主控/用户按既有授权流程处理。
3. 测试缺陷：`212` 的 219 用例需先在获准测试范围修正 `listPortObservations` 调用参数，再由 Group 独立复验；在此之前不能把 212 判为产品缺陷或绿。
4. 环境缺测：504 真实 X cookie 用例仍缺 `R275_X_COOKIE_FILE`；需隔离测试凭据后再验，禁止取用生产凭据。
5. 空白/换行：3 个测试文件的 CRLF/混合换行需在后续获准测试维护中统一处理；本轮未改。
6. 全仓门禁、构建实机最终验收、矩阵切换、提交推送均不在本单范围；需两路最终验收链通过后再按授权处理。

## 9. 证据索引

- 报告：本文件
- 环境：`phase2-gates-independent-red/env/{isolated-copy.json,repo-baseline.txt,git-status-tests.txt,worktree-copy-compare.txt,git-diff-check-tests.log,diff-check-crlf-analysis.txt,size-scan-over-20kb.txt}`
- 构建：`phase2-gates-independent-red/build/{build-result.txt,npm-build.log}`
- 清单：`phase2-gates-independent-red/manifest/{selected-tests.txt,batch1..5.txt,recheck*.txt,selection-summary.json,batch-summaries.json,recheck-summaries.json,per-file-outcomes.csv}`
- 原始日志：`phase2-gates-independent-red/logs/batch1..5.{result.json,stdout.log,stderr.log}`、`recheck{831,25,640,801,212}.{result.json,stdout.log,stderr.log}`
