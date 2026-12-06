# CLOSING-22 独立二审 r1

B02 · seq 1098 · 全量审核。候选基线为 `4967394509cd78ddbaed279062ec895e0530ac03`，叠加工作区中的 18 项源码修改、3 个新增源码文件、2 项用例修改及 1 个新增用例文件。独立串测快照包含 1577 个 `src/`、`tests/` 文件，逐文件 SHA-256 清单总指纹为 `0a652e140ea0fbcd296f2afabb9a65bf3d7af57fe1d3a7e8bc5bdb423aaf7d28`。

## 判据与范围

按 `AGENTS.md` 最高要求五项、`REVIEW.md` §1–3 与派单中的方案 A，核查启动发现、身份写入与人工确认、抓取调度、S04 及直接消费方。

`ledger/BATCH_PLAN.csv:1099` 的 seq 1098 对应 `S08-3/Pixiv`。启动发现的新增义务来自 `artifacts/closing-22/dispatch-exec.md:22` 的方案 A，并与 `GM-001/002/003/073/074`、`GM-064`、`S13` 对照。1098 原有登录、凭据与端口隔离能力纳入回归范围。

## 规则与实现核对

| 核对项 | 审核证据 |
| --- | --- |
| 启动与无可靠结果 | `main.js:400–409,424–435` 在监听后独立调度发现，目录扫描成功后才取样。`startup-discovery.js:7–17,60–65` 从在盘文件按来源作品号去重。现有 1098 用例覆盖普通文件名、零号、错误 Y 作品号和 P 同作品多页。 |
| 证据与人工流程 | `startup-discovery.js:24–56` 按证据数量、作品归属与现存绑定分流，沿 `binding.js:178–187` 写候选或自动绑定。`identity/routes.js:35–36` 使用既有人工确认链。已关联画师在请求完成后重新读取状态，仍有人工绑定时不会被本作业覆盖。部分站点失败与历史人工解绑分别见 F-02、F-03。勾选仍经 `binding.js:22–37` 独立写选择，抓取档位经 `scheduler.js:24–34,55–65` 读取。 |
| 抓取登记和幂等 | `fetch-scope.js:4–6` 按实际集合插入触发晚到登记；`crawl/startup.js:10–31` 用本进程登记集与 `scheduler.ensureTask` 去重；`crawl/rounds.js:33–37` 保留已结算快照，`crawl/engine.js:228–240` 接续在途唤醒。现有 1098 用例覆盖实际 `full_history/done` 和重复触发任务数不增。S04 的主动重取事件见 F-04。 |
| 中断与恢复 | `startup-identity.js:16,57–64` 的等待不持有进程，待发现身份保存在库内。两次启动实际 `main.js` 并共用一个临时库：首次 P 作品返回 503，画师待识别且账号表为空。退避期 `POST /api/exit` 返回 200 和 `{ok:true}`，进程退出码 0。回环站点恢复后重启，同一画师自动绑定且仅有一条 `full_history/done`。两次启动各有一次发现作业的带授权作品请求，既有改名作业另有两次无授权查询。 |
| 模块与消费方 | 新导出分别由组合根、身份仓储、查证/绑定和已有端口调用面消费。扫描、证据核对、身份事务和实际抓取各有调用入口。新增状态属于作业或调度实例，未发现新 `extends`、未登记模块级可变状态或读取其他模块私有字段。`verifyId` 与现有调用面逐处对照，旧消费方继续沿原有适配器入口。 |

第 3–5 项核对了唯一写入与调度路径：绑定通过 `writeBinding`，候选通过 `autoAssociate`，同一抓取范围由 `fetch-scope.js` 的仓储接口维护，任务经 `scheduler.ensureTask` 创建。进程内登记集记录本次启动已经接手的画师，库内抓取范围记录已确认的画师，两者生命周期不同。文件正整数检查和站点返回的作品 ID 一致性检查分别针对本地文件名及外部响应，用例覆盖了真实失败输入。F-01 的来源分流、F-02 的结果归并与 F-05 的退避均落在本次新增调用链。

## 阻断项

### F-01 · 来源出口接线 · §1.1、§1.2

D/Y 发现被接入 `R09-PORT-01` 规定的 Pixiv 专用池。`src/server/main.js:424–427` 注入 `platformPool`，`src/server/wiring/startup-identity.js:38–41` 对 P/D/Y 均调用该池。`src/server/platform/authorization.js:27–32,60–63` 仅核验 Pixiv 候选端口且无 Pixiv 端口凭据即跳过启动核验，`src/server/platform/port-pool.js:86–98,131–135,331–334` 要求池内已合格端口。`src/server/platform/egress-ports.js:3–8` 对 D/Y 明确登记 7907/8377，`src/server/platform/works/record-fetcher.js:65–84` 的既有 D/Y 取数路径也独立于 Pixiv 池。方案 A 的 D/Y 查证因此依赖无关的 P 授权，并能借用 P 的专用出口。

独立取证使用真实图库扫描、端口池与启动资格入口，D 站点替身仅在回环地址。盘上只有 `D_51 artist.jpg` 且无 P 端口凭据时，输出为 `after=pending_identity, requests=[], ready=[], waits=[30000]`。另一夹具含带两个画师标签的 D 作品，为 7911 设置 Pixiv 资格后，D 的作品查询与两次画师查询均拿到该 P 出口，记录 `egressPorts=[7911,7911,7911]`。现有 D/Y 集成用例在 `tests/integration/identity/1098-startup-source-discovery.test.mjs:61–74` 预设 7911 合格，并把实际传输转到回环站点，因此没有覆盖无 P 的启动路径。

以真实 `main.js` 启动临时库，分别扫描含 `D_51 DFolder.jpg` 和 `yande.re 52 YFolder.jpg` 的两个目录，两站回环端点均具备合法作品和作者响应。无 P 端口授权且启动轮已经登记时，实测 `PROD-DY {"states":["pending_identity","pending_identity"],"identities":0,"requests":[],"exit":200}`。

### F-02 · 部分来源失败吞掉已取得的候选 · §1.1

`src/server/identity/startup-discovery.js:74–92` 收集全部取样结果后，只要一条需重试，就在候选写入与通知之前结束该画师本次处理。已有明确歧义证据的候选因此一直等待另一来源恢复。

隔离夹具中，同一目录有 P 作品 61 与 D 作品 51；P 作品端点持续回 `503`，D 作品返回作者标签 `one two`，两条查询均返回有效、不同的 UID。运行真实适配器和发现作业至退避边界，实际请求为 `/ajax/illust/61`、`/posts/51.json`、`/artists.json?search[name]=one`、`/artists.json?search[name]=two`。实际 `pending_identity`、`candidates=0`、`events=[]`、`waits=[30000]`。依方案 A，两条已取得的 D 证据应可进入待确认，整位画师仍须保持待识别。

### F-03 · 后台发现恢复用户已解除的绑定 · §1.1、§1.5

`src/server/identity/routes.js:50–58,71–75` 分别提供人工绑定及解绑。`src/server/identity/binding.js:247–259,50–55` 删除账号、保留 `binding_removed` 操作事件，最后一个有效账号归零后使画师回到 `pending_identity`。发现端的自动确认门 `src/server/identity/startup-discovery.js:40–46` 只看现存账号和候选，未读取这次人工处理记录。图库同一作品在后续启动仍能使同一账号自动绑定、画师重新进入抓取集合，违背方案 A 的人工处理优先约束。

真实 SQLite 与 HTTP 夹具先执行 `POST /api/accounts` 绑定 P/777，再执行 `DELETE /api/accounts/:id` 解绑，两者均返回 200，`removed=true`。盘上原文件 `61 p0 artist.jpg` 保留，回环 Pixiv 作品端点返回 `id=61,userId=777` 后，实测 `pending_identity → confirmed`、`accounts=[["777","auto"]]`、`scope=true`。自动作业恢复了刚解除的绑定，也重新加入了抓取范围。

### F-04 · 晚到的真实任务不触发 S04 刷新 · §1.2

`src/server/crawl/startup.js:22–31` 只在启动登记发布 `crawl-changed`，晚到登记只唤醒任务。`src/server/wiring/crawl-engine.js:22–40` 向引擎提供 `publishPanel`，`src/server/crawl/engine.js:243–249` 完成任务后只发 `panel-changed`。D/Y 目录直连路径不触发 Pixiv 的端口观测事件。前端 `src/web/shell/stream-wiring.js:20–26,39` 只有 `crawl-changed` 会递增抓取版本，`src/web/dashboard/TasksPage.vue:115–119,267–273` 靠该订阅被动重取。

独立夹具先关启动轮，模拟 S04 已读取列表，再通过真实 `POST /api/binding-candidates/:id/confirm` 确认启动发现候选。真实抓取引擎把 D 任务跑到 `done`，真实 `GET /api/dashboard/tasks` 手动重取从 0 条变为 1 条，但抓取版本 `1 → 1`。捕获事件只有 `crawl-changed/startup-recover`、`identity-changed/identity`、`panel-changed/crawl-status`。已打开的任务页无法从这次状态变化得知应重取。

再以真实 `main.js` 进程和 Chrome 打开 S04 抓取任务页，等待首次真实 API 读取后确认同类候选。实测 `CHROME-S04 {"apiBefore":0,"apiAfter":1,"confirm":200,"status":"done","observedFetchesBefore":1,"observedFetchesAfter":1,"errors":[]}`，后端任务已完成，仍保持可见的 Chrome 页面未发出第二次列表请求。

### F-05 · 503 忽略 Retry-After · §1.1

执行报告承诺来源给出更长 `Retry-After` 时按该值等待。`src/server/wiring/startup-identity.js:43–49` 只为 401/403/429 等分支累积报头，503 只设置 `retry=true`，同文件第 57–62 行因此使用默认 30 秒重试。独立夹具令真实适配器收到 `503` 和 `Retry-After: 300`，测得首次等待 `30000 ms`，低于来源指定的 `300000 ms`。现有 `tests/integration/identity/1098-startup-source-discovery.test.mjs:145–167` 的 503 响应无该报头。

## 独立门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 独立重跑 2698 tests / 2697 pass / 0 fail / 1 skipped，退出码 0，589245.5 ms。跳过项是候选口全占用时无法构造的 r5 B1 监听失败夹具。首次隔离复制漏带根目录 `启动R275.bat`，导致 640 Windows 启动子用例等待启动信号失败。补齐后该子用例和完整串测均通过。 |
| `node --test --test-concurrency=1`，仅指定 `tests/integration/identity/1098-startup-source-discovery.test.mjs`、`tests/integration/crawl/1098-catalog-start.test.mjs`、`tests/integration/platform/1098-account-port-binding.test.mjs`、`tests/integration/platform/1098-account-restart.test.mjs`、`tests/integration/crawl/task-routes.test.js`、`tests/unit/platform/port-pool-switch.test.js` | 34 tests / 34 pass / 0 fail / 0 skipped，退出码 0；包括本批新增的 5 个 1098 用例。 |
| 按 `AGENTS.md` 所列代码后缀枚举 `src/`、`tests/`，筛 `Length -gt 20000` | `CODE_COUNT=0`。最大 19926 B，`src/server/main.js` 19908 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1982` |
| `node tools/export-contract.mjs --seqs 1098 --out <隔离临时文件>` | `SNAPSHOT modules=480 seq=274/1 missing=0 state=28`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G、38 项原件逐字节校验，`zip_compared=true`。 |
| `node node_modules/vite/bin/vite.js build --outDir <隔离临时目录>`，文件名与 SHA-256 对照 `dist/web` | 退出码 0，`DIST_MISMATCH_COUNT=0`。`index.html`、`assets/index-CgmJVbDl.css`、`assets/index-DjM6FTO0.js` 全相同。`src/web` 无候选变更。 |

独立验证使用候选副本、临时图库、临时库与回环站点。执行报告中的用户库干跑数字未独立重跑。

工作区源码及用例与串测副本逐文件核对为 `SNAPSHOT_DIFF_COUNT=0`。`git -c core.whitespace=cr-at-eol diff --check -- src tests` 通过，`library/naming.js` 的新增行沿用该文件的 CRLF。

## 结论

独立门禁通过。F-01 至 F-05 均有可复现实测，方案 A 的功能完整与跨层联动仍有阻断。

CLOSING22_AUDIT_R1: FAIL
