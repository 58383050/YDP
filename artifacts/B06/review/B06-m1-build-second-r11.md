SECOND_REVIEW_FULL: FAIL/5

## 0 派单越界检查与候选

派单越界检查：无

1. 派单给出审核与取证步骤，未指定产品施工动作。
2. PASS 字样用于栏位格式，实际合规结论由取证决定。
3. §1 明确指定共用清单为判据。r9 文件用于差异基线，T3 文档用于声明对账，r10 报告用于定位上轮反例。
4. B06、708—739、1030、1031、1066、1070 与候选 CSV 的 36 行范围一致。§0 与 §3 限定本报告和临时证据路径。

## 1 R14-1 · 36 行逐行判定

以 `02_现行规则原件_已修正/GM_F08.json`、`GENERAL_LOCKED.json`、`DOMAIN_LOCKED.json` 的编号回读义务。每条 `exit/P/F` 来自本席 `python -B D:/tmp/b06-m1/review-r11/evidence.py rows` 为该行单独启动的 `node --test --test-reporter=tap <CSV test 列全部路径>`。精确命令、所有锚点当行文本在 `rows.jsonl`，原始输出在 `seq-<seq>.tap`（同目录）。表中 D、L、W 分别指 `src/server/download`、`src/server/library`、`src/server/waterfall`。以下为 M1 施工的规则对照。

| Seq／规则 | 状态判定 | loc 实读片段 | ev 实跑及断言 |
|---|---|---|---|
| 708／GM-022 | 待依赖成立 @B06-M2。浏览器明确点击接线留给 M2，本轮核正式下载的服务端入口。 | D/admission.js:19 `explicit_click_required`，D/service.js:206 `explicitClick: true`，D/routes.js:10 转 `requestCard`。 | 0/5/0。无点击不建任务，HTTP 传已解析单位不能绕开查卡，只建立被点条目。 |
| 709／GM-023 | 已实现。相似簇仅下载被点成员。 | D/admission.js:45 投影单个 `workId`，D/service.js:193 返回单个请求单位。 | 0/1/0。只建一个任务。 |
| 710／GM-024 | 已实现。真正同键文件的跳过成立，旧首扫的错归版也已消除。 | D/service.js:94 按实得摘要找同键，D/admission.js:40 返回 `local_complete`。 | 0/6/0。别处同键不复制；首扫 Y 实测键可归版，P 无键不猜当前行。§4 实测同键大原件已在盘时，选择器也未重复建任务。 |
| 711／GM-028 | 已实现。一页一任务。 | D/service.js:178 用 `pageIndexOf`，D/repository.js:31 插入相应任务。 | 0/1/0。其他页无任务。 |
| 712／GM-054 | 已实现。保留单图请求，无批量下载入口。 | D/service.js:249 拒 `card.items`，D/routes.js:8 单请求路由。 | 0/2/0。批量 HTTP 400、无任务，单图正常。 |
| 713／GM-055 | 已实现。独立图片可同时处理。 | D/runner.js:18 `active < concurrency`，D/service.js:57 并行度注入。 | 0/1/0。两任务同时运行。 |
| 714／GM-056 | 已实现。正式任务自动重试、启动恢复，无暂停或取消操作。 | D/runner.js:40 记录并调度失败，D/repository.js:87 记失败，D/routes.js:4 导出请求、面板、历史路由。 | 0/1/0。自动重试，路由无暂停取消；715 同时验证恢复。 |
| 715／GM-057 | 已实现。合法未完成重启继续。 | D/runner.js:56 调 `resumeUnfinished`，D/repository.js:120 重置待处理。 | 0/1/0。pending／running 恢复并完成。 |
| 716／GM-066 | 已实现。原字节和真实扩展名；允许的站方替代义务见 1066。 | D/writer.js:17 保存原字节，D/admission.js:21 拒转换，L/content-key.js:5 单一摘要工厂。 | 0/3/0。内容、扩展名及两种写法摘要一致。 |
| 717／GM-077 | 待依赖成立 @B06-M2。服务端维持状态、失败重试与面板读面，浏览器角标与展开待接。 | D/panel.js:23 聚合角标，:28 出 expandable，D/read-model.js:7 面板读。 | 0/1/0。失败条留面板，自动重试。 |
| 718／GM-078 | 待依赖成立 @B06-M2。服务端完成退出运行列表、当前进程历史与管理记录分账，展开 UI 待接。 | D/panel.js:21 按 completed 和 epoch 过滤，D/repository.js:128 `listHistory`。 | 0/1/0。重启不续列面板历史，持久记录保留。 |
| 719／GM-088 | 已实现。移除按画师终止抓取和下载。 | L/removal.js:20–21 注入两域 abort，crawl/engine.js:249、D/repository.js:112 实际执行。 | 0/4/0。他画师任务不受影响。 |
| 720／GM-089 | 已实现。实得宽至少 1700、高至少 770；规格错误进入重试。 | D/size-admission.js:13 `assertDimensions`，D/service.js:142 传实得字节，D/runner.js:40 记失败。 | 0/3/0。宽／高不足独立拒绝；1700×770 原样落盘，替换可自动完成。 |
| 721／GM-141 | 已实现。真同图跳过和无键换版分开成立。已有完整大原件时的交叉断言见 §4。 | D/service.js:61,84 盘上文件与本地完成，L/scanner.js:48、works/versions.js:83 按实得键归版，L/naming.js:52 解析身份。 | 0/9/0。本地真同键保留，盘缺仍入队，首扫无键旧档不冒充新版。Q3-1 两个版本、任务与文件均实数对账。 |
| 722／GM-163 | 已实现。损坏自行处理，无自动损坏扫描、修复或替换功能。 | D/service.js:59,64 路径判据为非空本地文件。 | 0/2/0。损坏文件保留，生产域无自动处理入口。 |
| 723／GM-201 | 已实现。同一图片只留一条有效任务；失败待重试仍有效。 | D/repository.js:64 `findActive`，D/service.js:226 先找有效任务。 | 0/3/0。重复 POST 同 id、不同页独立、失败待重试不增行。 |
| 724／GM-202 | 待依赖成立 @B06-M2。服务端只有既有角标和展开语义的单一面板，界面复用留给 M2。 | D/panel.js:19 活跃列表，D/read-model.js:7，D/routes.js:17 `/api/download/panel`。 | 0/1/0。未增加第二套进度端点。 |
| 725／GM-206 | 已实现。只自动重试。 | D/runner.js:40 记录失败后调度，D/routes.js:4 路由工厂。 | 0/1/0。无立即重试人工操作。 |
| 726／GM-207 | **已实现不成立。** 前段同键共享成立。后段的双无键换版及普通首扫成立，但正常下载生成冲突名后，扫描无法重新归版，旧字节仍冒充当前版，见 §4 A。 | D/service.js:89 及 :96 内容键与盘上字节，L/repository.js:70 和 scanner.js:48 落库，W/repository.js:48,67,80 出状态。 | 0/16/0。Q3-2 两个分段的红绿实跑见 §3。当前首扫 P/Y 实证见 §4。 |
| 727／GM-235 | 已实现。无单图忽略动作，沿用 DPY 边界、状态与筛选。 | D/routes.js:4 路由面，W/filter.js:21,35,55 三处读状态和边界。 | 0/1/0。单图忽略动作缺席，原筛选接受卡片事实。 |
| 728／GM-279 | 已实现。相同有效任务去重，新图入队；双无键换版独立。 | D/repository.js:67 调 `sameVersion`，L/content-key.js:5 摘要，迁移 023:2、025:3 存键及版本行。 | 0/5/0。Q3-3 首/次 id 1/2，分别落 v1/v2，原回执和两份字节在 §3。 |
| 729／GM-280 | 已实现。启动保留成功文件，继续未完成。 | D/runner.js:56、D/repository.js:120 恢复，main.js:357 启动。 | 0/1/0。成功文件字节保留。 |
| 730／GM-281 | 已实现。失败从头取整份，已成功项不由恢复队列重取。 | D/writer.js:17 写整份，D/repository.js:104 标 completed。 | 0/1/0。失败重试取整份及成功后一致。 |
| 731／GM-282 | 已实现。暂时断网保留任务并自动继续。 | D/runner.js:40 失败分支、D/repository.js:87 保留任务行。 | 0/1/0。网络恢复后完成，断网时无空转。 |
| 732／GM-284 | 待依赖成立 @B06-M2。后端后台执行和状态查询成立，浏览器进度入口待接。 | D/service.js:241 建任务即回执，D/read-model.js:7 面板，D/runner.js:18 处理循环。 | 0/1/0。取件未结束时回执已返回且进度可查。 |
| 733／GM-285 | 待依赖成立 @B06-M2。失败/下载中保持可读，本次历史与持久记录分开，浏览器展开待接。 | D/panel.js:21,23 当前历史/角标，D/repository.js:128、read-model.js:10 持久查询。 | 0/1/0。重启只清面板已完成项，文件仍在。 |
| 734／GM-286 | 已实现。新图在现有待处理队列后，失败无限自动重试。 | D/repository.js:59 取待处理，D/runner.js:18,40 调度及重试。 | 0/2/0。旧图先推进，失败多次仍为同一任务行。 |
| 735／GM-287 | 已实现。同键跳过、不复制/替换及无键换版成立。DL-01 替代路径和已在盘原件的交叉断言见 §4。 | D/service.js:84,89 本地完成，D/admission.js:40 跳过，L/scanner.js:48、works/versions.js:83 校正扫描归版。 | 0/8/0。原位或异路径同内容都不复制。Q3-4 真实准入后第二任务与文件各 2。 |
| 736／GM-299 | **已实现不成立。** 单卡独立计状态通过，但重扫冲突文件时卡片显示的当前版事实错误，预览/定位同指已被替换的旧字节，见 §4 A。 | W/repository.js:48,100,133,154 同选档，L/download-state.js:3 依文件事实映射，L/naming.js:52 解析站点。 | 0/20/0。p0 与 p1 可分别已下载、未下载。Q3-5 新版未下时三端均未使用旧字节，见 §3。 |
| 737／GM-316 | 已实现。禁止手动暂停/取消、恢复未完成与自动重试。已完成文件重复请求的交叉断言见 1031／§4。 | D/routes.js:4 路由，D/runner.js:40,56 失败调度与启动恢复，D/admission.js:40 条件跳过。 | 0/1/0。无暂停取消，合法恢复自动执行，基例成功不重下。 |
| 738／GM-317 | 待依赖成立 @B06-M2。M1 外删核实、重下、历史保留及排序节奏已接；UI 主动入口留 M2。 | L/presence.js:23 实查，L/routes.js:65 接重下路径，D/redownload.js:6 查卡，W/repository.js:102,112 投影。 | 0/15/0。已删→主动重下→已下载，不改旧历史及现有顺序。仅删首扫旧档不再使 v2 报 deleted，见 §4。 |
| 739／GM-318 | 待依赖成立 @B06-M2。后端 epoch 与持久记录分开，可展开历史 UI 待接。 | D/repository.js:120 恢复，D/panel.js:21 当前运行完成，D/read-model.js:10 持久历史，main.js:357 启动。 | 0/1/0。恢复项成功后计入本次，文件及管理历史不动。 |
| 1030／G02 | 已实现。三站分别命名，保留 D_ 项目既有选择。 | D/naming.js:14,16–18，D/service.js:196 传站点 PID；冻结授权原件的对应命名及来源见 :5779–5780、:6355–6356、:6368–6369，D_ 选择在 `report-b06-m1c3.md:12`。 | 0/4/0。P 带页，Y 不带页，D 带前缀；PID 不能以内部 workId 冒充。 |
| 1031／G03 | 已实现。自动无限重试及无暂停成立，已在盘的真正同图跳过，包括 §4 的大原件。 | D/runner.js:40、D/repository.js:94 重试，D/service.js:99,104 同版及低层短路。 | 0/1/0。既有测试运行至成功并断言成功文件不重下。 |
| 1066／DL-01 | **已实现不成立。** 旧反例的实得尺寸已绑定；本轮另核完成条目的有损说明、实际大小承诺和原件去重。 | D/source-selection.js:51,59 选档和尺寸，D/service.js:142,235 校验、持久化，D/size-admission.js:13,17 查实得，D/transfer.js:22、D/writer.js:29、platform/http-get.js:103 流式路径，迁移 026:3。 | 0/17/0。32 MiB 不是下载上限，证据缺失走原件流式，尺寸不符不完成，等尺寸替代可完成。补充实得大小与面板反证见 §4。 |
| 1070／RUN-04 | 已实现。无单张或整队手动暂停/取消，合法未完成/失败任务中断后恢复并持续自动重试。 | D/repository.js:120 恢复，D/runner.js:56 启动，D/routes.js:4 路由工厂。 | 0/1/0。未完成和失败项恢复，完成项保持。 |

M2 部分逐一对应 708 点击、717／718／724／732／733／739 进度角标或历史界面、738 刷新后用户发起重下，均指向同批 M2。36 条登记测试命令退出 0，共 143 个用例结果（按行计，含共用用例重复执行），两账 id/loc/ev/status/depends 无差异。**R14-1 FAIL**，seq 726 后段、736 和 1066 的已实现状态被 §4 的补充实跑推翻。

## 2 R14-2 · 申报与实际差异

**R14-2 PASS。** 本席另写的逐字节程序 `python -B D:/tmp/b06-m1/review-r11/evidence.py start` 实算 r9 822 件、当前 831 件，新增 9、变更 36、删除 0。代码与用例的起始指纹由一审相同序列算法复跑，829 件、4,725,169 B，SHA-256 `2d10fce2693d7669f1b3bc0162c17cfcb852110a2f870af6afc60bc826079958`，与一审公布值一致。两账 SHA-256 分别为 `0f7315d187859d888824d4b96d240e2e1f15f10748df0948ddb0c1d11f31b673`、`236994ce440185f029aaca73670a6d431ca2cbc0a4800c6fdb4b8538952ab568`，亦一致。候选的逐路径字节哈希见 `start.json`。

独立用 `python -B D:/tmp/b06-m1/review-r11/diff-and-consumers.py diff` 核对 T3 §2，实际／申报 45/45、遗漏或多报路径均为 0、类型或长度不符 0、110 个实际变更段（包括删除定位和申报整档）全部被行段覆盖。代码和测试旧文件先核 r9 清单 SHA。两账旧字节未随 r9 隔离树留存，r9 清单保有原长度和哈希，两账按全档对照 T3，现值逐行完整比较 id、loc、ev、status、depends。另跑 `node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t3.md`，输出 `actual=45 declared=45 undeclared=0 extra_declared=0 size_mismatch=0 uncovered_hunks=0 no_iso=2 RESULT: PASS`。完整逐段列表在同目录 `independent-hunks.json`。

## 3 Q3-1—Q3-6 及 R14-3 · 红绿复现

Q3 各行红侧均以探针默认 r9 隔离根运行。绿侧先设 `$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'`，再跑同条 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/<文件名>`。本席命令、退出码及摘要见 `D:/tmp/b06-m1/review-r11/q3-summary.jsonl`，每侧完整 TAP 在同目录。下列按「判什么｜反例怎么造｜什么算红｜探针与命令」作答。

| 判什么 | 反例怎么造 | 什么算红 | 探针、实跑及判定 |
|---|---|---|---|
| Q3-1 · 721 无键换版独立下载 | P 同页两行键 NULL，v1 先完成，写 v2 并改 transfer 字节 | 第二请求跳过、复用任务、盘数不足或文件仍是 v1 | `q3-1-721-same-path-keyless.test.mjs` 红 exit 1，`created:false,reason:local_complete,taskCount:1`，盘 1 件。绿 exit 0，首任务 1、次任务 `created:true,id:2`，任务 2、盘 2，第二文件实读 `q3-1-p-original-v2`。PASS。 |
| Q3-2 · 726 前段等键共享，后段不同版分别管理 | 前段 Y 真同键供 P 预览/定位。后段 P 双无键且盘上只有 v1 | 前段状态或本卡路径归属错误。后段把旧文件认作当前原图 | `q3-2-726-gm207-version-obligations.test.mjs` 红 1/1，后段卡 downloaded、present=1，两动作均指旧文件。绿 2/0。**前段 PASS**，卡 downloaded、relPath=null，预览和定位均为 `画师甲/302 画师甲.jpg`。**后段 PASS**，卡 not_downloaded、present=null，预览及定位 null。后段卡中保留的 relPath 是候选路径，未作为可用原图前提。 |
| Q3-3 · 728 双无键在办区分 | 挂起首任务 transfer，再准入 v2 并点下载，释放后读盘 | 并入旧任务，或两版字节未分别留存 | `q3-3-728-inflight-keyless.test.mjs` 红 exit 1，首 1、次 `created:false,reason:task_exists,id:1`。绿 exit 0，首 1、次 `created:true,id:2`，reason 缺席，任务 2、盘 2，原名 v1 `q3-3-p-original-v1`，`-1.jpg` v2 `q3-3-p-original-v2`。PASS。 |
| Q3-4 · 735 跳过以版归属为前提 | 真实准入 v2 返回 versioned 后第二次请求 | 第二次未创建或任一计数不足 2 | `q3-4-735-local-complete-counts.test.mjs` 红 exit 1，`local_complete,taskCount:1,onDisk.length:1`。绿 exit 0，`created:true,id:2,taskCount:2,onDisk.length:2`。PASS。 |
| Q3-5 · 736 三个消费端与字节对账 | 真实下载 v1，再准入 v2 但暂不下载，读两动作路径指向的字节 | 任何消费端把 v1 当当前原图 | `q3-5-736-read-end-bytes.test.mjs` 红 exit 1，卡 downloaded，预览与定位均指 `画师甲/910 p0 画师甲.jpg`，实读 `q3-5-p-original-1800x800`。绿 exit 0，卡 not_downloaded，预览路径/字节 null/null，定位路径/字节 null/null。准入、写入、读取串联见下文 §4。PASS。 |
| Q3-6 · 两生产域公开键 | 实例化域，逐对象追实际读者 | 键存在且生产读者为 0 | `q3-6-public-surface-recovery-stop.test.mjs` 红 exit 1，waterfall.recovery `present:true/prodReaders:0/testReaders:2/TEST_ONLY/ZERO_READER`，download.stop `true/0/1/TEST_ONLY/ZERO_READER`。绿 exit 0，前者 `false/0/1/ABSENT`（测试检查缺席），后者 `false/0/0/ABSENT`。PASS。 |

**R14-3 PASS。** `python -B D:/tmp/b06-m1/review-r11/check-more.py history` 为下列组各自运行 `node --test --test-reporter=tap <组内文件>`。确切命令在 `history.jsonl`，完整 TAP 在同目录 `<组>.tap`。下表 PASS 数为本席本轮组内输出。另以 r10 历史探针六件复跑，9 pass、0 fail（`history-replays.tap`）。R4-3／A5 的反例为全仓多定义、多入口或无消费键。

| 必判项 | 命令输入或实际输出与判定 |
|---|---|
| A1 读取错误重试 | `720-file-read-error-retry`＋`720-reject-release-retry` 2/0。独立取件探针第一次 `id:1,status:failed,attempts:1,active:0,queued:1,temps:0`，同 id 恢复 `completed,equal:true`。 |
| A2 优先来源与临时状态 | `1066-absent-session-stop-at-source`＋`1066-headers` 5/0。无 P 登录、429 和空响应均停在 P；只有确认下架才换站；对 P 带 Referer。 |
| A3 等键状态／筛选 | `726-cross-site-shared-status`、`726-shared-status-consumers`、`726-keyless-share-status` 9/0。等键共享状态、下载态进入筛选，另一卡文件路径仍独立。 |
| A4 重下依赖 | `738-deleted-redownload`＋`588-redownload-triggers` 5/0。已删可入队、重复点击复用、历史保留；UI 点击接入归 @B06-M2。 |
| A5 批量与历史无主公开面 | `rg -n 'batch_not_supported|function pageIndexOf|DOWNLOAD_STATES|result\.written' src --glob '*.js'` 两命中，分别为 D/service.js:249 与 platform/page-key.js:5。原生产域无 `activeCount`，Q3-6 另列对象读者。service 工厂内部公开键见 §5。 |
| R4-1 同路径异键 | `726-same-path-version-boundary` 1/0；历史探针创建新任务并分配 `artist/302 artist-1.png`。 |
| R4-2 / K2 来源、徽标、外链 | `726-badge-source-split`＋两件 `external-links` 15/0。撤徽标时来源日期与外链仍可出料，下载状态也经同一选择。 |
| R4-3 偏好常量 | `rg -n 'WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)' src tests` 的命中只在 `platform/ui-pref-catalog.js`，:8,10,12,13 声明，:16–21,37–59 消费。 |
| N1 在办异键 | `726-version-in-flight-coexist`、`728-queue-dedupe`、`728-content-key-algorithm` 6/0；历史探针明确次任务 id=2，数量 2。 |
| N2 同路径异键、他处同键 | `710-local-complete-skip`＋`735-skip-without-copy` 3/0；历史实跑 `created:false,reason:local_complete,tasks:0`。 |
| N3 分文件不覆盖 | `736-versioned-current-file` 3/0。历史探针 `completed,samePath:false`，旧文件 MD5 前后同为 `df87a382d7f9a6103d0ff7c39b40b160`。 |
| K1 内容身份 | `728-queue-content-identity`、`710-local-complete-skip`、`735-skip-without-copy` 4/0。 |
| K3 展示行单点 | `668-display-source-authority`＋`726-display-row-single-point` 5/0。展示行出自 display-source，消费方按下标读取。 |
| K4 同卡选择输出 | `696-own-original-reveal`、`736-current-version-preview-only`、`736-deleted-preview-premise`、`736-versioned-current-file` 8/0。未改动扫描/选档组合另见 §4。 |
| K5 状态登记 | `state-holder-registry` 3/0。登记及读写逐项见 §5。 |
| 二审 r8 · 696 定位关联 | 相同 `node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs`，将 `B06_PROBE_ROOT` 分别设 r8 隔离树及当前候选。红 0/1，卡与定位指 `X/910 X.png`、exists=false；绿 1/0，卡、预览、定位均指 `X/910 X-1.png`、exists=true。 |
| 二审 r8 · 仓储共灭 | `python -B D:/tmp/b06-m1/review-r11/check-more.py boundaries` 调 r8 原探针，只替换写入目标为各树的授权目录副本，实际输出见 `r8-boundaries.tap`、`r11-boundaries.tap`。两树均得到 select→identity 1/5、recovery 2/1、candidate 5/0，recovery→recovery 0/3、identity 6/0，angle→angle 0/2、navigation 6/0，navigation→navigation 5/1、angle 2/0，恢复均为 true。候选原样对照 22/0。select 的 recovery 用例同时建展示卡，两个纯恢复事实断言仍通过。 |

## 4 R14-4/5 · 消费端与联动反证

**R14-4 FAIL；R14-5 FAIL。** 本席 `python -B D:/tmp/b06-m1/review-r11/diff-and-consumers.py imports` 从实际差异面反查 164 条 import 边，含 32 条生产静态边。逐边路径/行在 `direct-imports.tsv`。对改动、直接消费者及其夹具运行 149 件定向 Node 测试，六组分别为 134、51、103、92、56、30 pass，0 fail、0 skip。命令及逐用例在 `direct-summary.jsonl` 和 `consumers-0.tap` 至 `consumers-5.tap`。E2E 夹具三条静态边（`tests/e2e/fixtures/waterfall-env.js:15,17,22`）分别用 Node 夹具的真实库仓储、页版本、瀑布流域装配核同型输入；按派单未执行浏览器测试。SQL 的直接消费是 `db.js:43–58` 按迁移名排序装载；SQLite 真实夹具验证 025 的版身份和 026 的尺寸列。两账由 §1 逐行实跑及 §2 对账覆盖。

| 改动模块 → 全部直接生产 import 消费者 | 沿真实调用边核取的断言 |
|---|---|
| D/admission → D/service:8；D/repository → D/domain:5；D/service → D/domain:4；D/domain → wiring/download-domain:3 | 708 正式入口显式点击，709 单卡，723 重复 POST 单行，728 双无键在办分开；1066-P 生产装配流式且无 stop。D/domain 的 HTTP 使用 `http/routes.js` 的 `createDownloadRoutes`，main:188/357 使用中止、重下和启动。拉通测试通过，替代链新反例见下。 |
| D/size-admission → D/domain:9；D/source-selection → D/service:11；D/version-identity → D/repository:4、D/service:15 | 720 整包最小尺寸、1066 流式验图及替代承诺、同键任务复用与正常大原件已在盘时跳过均有正反断言。候选对真实替代尺寸已拒，但完成条件与替代失效后的正式源行为缺口仍在。 |
| L/directory → L/renamer:7、L/scanner:10；L/naming → attribution/ownership:7、D/naming:10、D/service:7、L/renamer:12、L/scanner:8、W/repository:9 | attribution 用 592／归属场景的数据保持合法目录映射，1030 三站按 PID 下载命名，renamer-core/subdir 均保留命名与内容，710 和 736 的普通扫描/显示均通过。正常命名与冲突命名的消费分歧见独立探针。 |
| L/renamer → L/routes:9；L/repository → L/routes:6；L/scanner → L/routes:8；L/routes → http/routes:8、main:11 | 检查真实服务装配后扫描子目录、缺失核实、归版及删除后重下；scanner 与 renamer 各消费目录；710、738、588、库路由和子目录定向通过。新增碰撞路径可由正常 service 自动生成，扫描反例不依赖自造文件名。 |
| works/admission → works/backfill:7、wiring/crawl-engine:3 | 版本事实追加命中同页最新、跨站等键与页面回填。目标用例基于实际 SQLite，筛查主页/返回文件未参与；作品准入由 r10、Q3 和当前扫描探针再次实跑。 |
| works/versions → D/domain:14、L/routes:13、main:25、works/admission:21、W/page-identity:6、W/repository:14 | 依次核正式域版本查询、首扫摘要归属、页面事实回填、作品版本单写、683 页并集、726/736 实际选档。721-latest-vs-attribution 明确核同页新行和首次扫描旧内容返回不同身份。 |
| W/domain → main:39；W/page-identity → W/domain:12；W/repository → W/domain:14 | 瀑布流 HTTP routes/view、恢复筛选、683 页身份、756 DPY 发布页均跑通。装配后 cardsOf 给 view/order/下载及重下，previewFacts 给预览，revealTarget 给定位，pagesOf 由 main:220 注入 DPY。卡片三出口同选档，但依赖供方是否保有正确内容事实仍会改变结果。 |

### r10 阻断复验

三件指定反例脚本取自 r10，本席重跑前核实 r10 快照的 824 件 src/tests 文件全数等于 r10 manifest。下列每条为 `node --test --test-reporter=tap D:/tmp/b06-m1/review-r10/<名>.test.mjs`，先将 `B06_PROBE_ROOT` 指向 r10 字节副本，随后指当前候选。原始实跑见本席 `r10.jsonl` 及各 TAP。

- `scan-first-after-update` 红 0/2、绿 2/0。P 两行键 NULL：旧字节摘要 `fb5fc5ff1ac39a49486c6d1697d139a2` 由 r10 误标 v2 改为 versionId=null，卡 not_downloaded、预览/定位路径及字节均 null、下载建 1 任务，删旧字节后仍 not_downloaded。Y 旧摘要现归 v1，卡也 not_downloaded、两动作 null；真实 v2 请求建 1 任务。作品准入、库扫描、选择和下载入口均沿实际装配核验。
- `dl01-actual-variant` 红 0/1、绿 1/0。替代声明 2000×900，实得 1800×800。r10 completed 且登记 1，当前 failed、attempts=1、完成历史空、库文件 0。D/source-selection.js:59 → D/repository.js:33 → D/service.js:142,163 → D/size-admission.js:17 已将宽高承诺接到实得校验。
- `dpy-co-death` 红 0/1、绿 1/0。禁用库文件查询后，r10 抛 `local selection absent`。当前仍得 p0@100、p1@100，准入页数 2。W/repository.js:169–181 已解除从 pagesOf 调 cardsOf；目录枚举另由 `L/directory.js:3` 被 scanner 与 renamer 消费。新增首扫、大小、最新/归属、页日期、改名的合跑 `t2-closures.tap` 24/0。

### 本轮新反例

**A · 正式下载生成的冲突文件名脱离图库重扫。** `node --test --test-reporter=tap D:/tmp/b06-m1/review-r11/official-filename-rescan.test.mjs` → exit 1、0/1。使用真实 SQLite、版本准入、正式请求服务、Sharp 图像校验、图库扫描和瀑布流三出口。Y 两版分别成功保存为 `Audit/910 Audit.jpg` 和 `Audit/910 Audit-1.jpg`，扫描前 v2 正常可预览。外部把第二份替换为第一版的有效 JPEG，再触发扫描及 presence 核实，生产结果如下。

```text
updated=["Audit/910 Audit.jpg"]
unattributed=["Audit/910 Audit-1.jpg"]
registeredVersion=2
registeredKey=4a5f07878df60992190c0362e697f90b
actualKey=125ea0cdd6c6b2e2c99cdb14e4078a67
card=downloaded
preview=Audit/910 Audit-1.jpg
reveal=Audit/910 Audit-1.jpg
request.created=true
```

D/service.js:131 把路径交给 D/naming.js:35、L/naming.js:90 生成冲突名，D/service.js:152–158 按该名登记。L/naming.js:71–80 却把 `Audit-1` 一并解析为画师，L/scanner.js:37 拒绝后未进入 :44–55 的实测内容归属；L/presence.js:23 只核文件存在。W/repository.js:48–80 将保留的版本 id/摘要作为当前文件依据，:100,133,154 共同消费。D/service.js:94–97 重算盘上字节则拒绝同版完成并建任务。此处为普通手动扫描刷新对可验证的两份有效 JPEG 归版，未增加损坏探测或自动重下要求。

**B · 1066 / DL-01 站方较小替代版准入。** `node --test --test-reporter=tap D:/tmp/b06-m1/review-r11/dl01-cross-layer.test.mjs` → exit 1、1/3。原文要求替代版经验证等尺寸且实际更小、提示可能有损，缺合格小版时安全流式取原件。实测四个断言如下。

| 场景 | 实际输出与判定 |
|---|---|
| 盘上已有真正完整的大原件，合法子目录首扫归属正确 | 原件超过 32 MiB，盘上和登记 MD5 一致，versionId=1，`created=false,reason=local_complete,taskCount=0`。证明现有同版完成条件未因选替代而重下，PASS。 |
| 替代声明更小，但实得同尺寸且更大 | Sharp 验证合法 JPEG 2000×900；站方原件 41,943,040 B，替代声明 10,956 B，实得 42,610,006 B；任务仍 completed、登记 1 条。D/source-selection.js:29–32 比元数据，:54–62 只携带宽高，D/service.js:142–145 及 size-admission.js:13–21 仅校尺寸，库写入消费实得体积为记录。FAIL。 |
| 实得像素揭示替代不合格且原件可供取 | 两次分别 failed、attempts=1/2；取件均为同一替代 URL 且 stream=0，图库 0。D/runner.js:40–44 与 repository.js:94–100 只复排既定 URL，错误进入失败后没有新的择档调用边。同一不合格响应持续时不会走规则要求的原件流式路径。FAIL。 |
| 合法站方 JPEG 成功，运行面板和管理历史的使用者能识别可能有损 | 原字节/扩展名真实保留，任务持久行 `lossy=1`，但 GET 面板和管理历史所用数据弃掉该值。D/routes.js:10 的原始 POST 回执例外，D/panel.js:4–15 和 D/repository.js:128–132 不投影 lossy。M1 判据只检可供现有读面的事实，不要求新界面。FAIL。 |

展示来源由 `display-source.js` 选，页日期由该来源日期规则出料，前端只读；恢复／筛选均未另算摘要。联动失败集中在事实入库与同一选档结果的组合，两份证据分别为 A 的卡片/预览/定位对实际磁盘、B 的元数据/任务/取件/完成可读数据对账。

## 5 R14-6/8 · 四项结构及唯一权威

**R14-6 FAIL · 单一职责子条。** `node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-m1/review-r11/contract.json` 实得 modules=303、seq=74/36、missing=0、state=4。快照用于找出口和依赖，判定来自 §4 的调用边、生产消费及逐模块共灭检验。

| 改动模块 | 移走此问题时的共灭结果及调用边核查 |
|---|---|
| D/admission | 下载准入移走，`admitDownload` 的拒绝、跳过及建任务单位全部失去使用方。service 只消费该函数和回执。 |
| D/domain | 下载生产装配移走，wiring 所用 requestCard/start/abortForArtist/panel/history/redownload 都失去这个组合出口。依赖通过工厂或注入，Q3-6 对象键核实。 |
| D/repository | 任务持久化移走，排队、找有效任务、失败、完成、启动恢复和历史一起失去事实来源。生产由 D/domain 构造，任务行是查询接口的返回契约。 |
| D/service | 正式请求到调度的生命周期移走，requestCard 及内部 request、运行、停止和按画师中止都失效。service 级 `request/stop/activeCount` 的生产读者核查另列 R14-8。 |
| D/size-admission | 实得图像尺寸准入移走，内存与流式两种验图包装一起失效，domain 同时注入两端。 |
| D/source-selection | 站方静态候选择档移走，`selectDownloadVersion` 和其阈值常量不再出料。只接受候选元数据，测试读阈值作为断言参数。实际大小未与完成绑定属 §4 功能阻断。 |
| D/version-identity | 正式下载任务的内容/版本身份判定移走，`sameContent/sameVersion` 在本地完成与队列比较中的出料一起失效。两处生产均通过函数。W 对当前文件的信任不一致见 R14-8。 |
| L/directory | 目录枚举移走，scanner 和 renamer 同时失去 `listSubdirs`。两条边只共用枚举，并各持自身读写编排。 |
| L/naming | 图库命名约定移走，文件识别、路径、站点/PID/页、别名与去重输出一起失去该约定。五个域层消费均用导出函数；§4 A 为同一约定的生产写入/读取互不闭合。 |
| L/renamer | 图库改名移走，改名、合并、重试与清画师相关待办一起失效；工厂由 L/routes 装配，移除编排只调用返回面清理方法。 |
| L/repository | 图库持久化移走，路径设置、目录记录、文件事实和事务操作一起失去供方。生产组合只调用导出仓储接口，实际读/写分别见 scanner、presence 及 D/service。 |
| L/routes | 图库对外服务边界移走，main 的服务装配及 HTTP 库路由入口一起失效；调用各自导出工厂，scanner 没有反向调用 routes。 |
| L/scanner | 图库扫描入库移走，唯一 `createScanner().scan` 及其扫描新建、更新、未归属回执共灭。renamer 已无对 scanner 的 import。该点关闭 r10 枚举共灭阻断。 |
| works/admission | 作品准入移走，版本追加、作品关联与准入回执失去写入入口；backfill 和 crawl 只调用工厂公开方法。 |
| works/versions | 作品版本行登记/读取移走，读写行、事实投影、当前行及按内容归版一起失效。正式准入、扫描、下载、瀑布均取具名出口。当前行和内容匹配最后行分别回答当前/历史归属，见 721 专项。 |
| W/domain | 瀑布流生产装配移走，repository/view/order/prefs/postedAt 等组合出口同时失去入口。来自发布、版本、图库的边单向，恢复经注入进入 order，Q3-6 已检返回面。 |
| W/page-identity | 已准入的作品页身份移走，版本行页投影及页键枚举共同失效；W/domain 只取工厂，随后按其成员接口消费。 |
| W/repository | **FAIL。** 移走「本卡当前原图选档」，卡片的状态/文件、预览与定位选择一起失效。独立的 `pagesOf` 仍可输出 p0/p1 的发布日，唯一生产消费为 main.js:220 → dpy/computation.js:14。当前反例在禁用同一实例的图库选档后仍保留两条页日期，实证两份输出不共灭，而 :184 仍由同一模块导出。T2 消除了故障传播，当前返回面的职责边界仍有两个独立问题。 |
| 025／026 | 025 被移走，任务/文件行均无法贯通已验证的版本归属。026 被移走，替代尺寸的任务列无法装载或读回。各自只被迁移器装载。 |

- **接口子条通过。** 32 条生产直接 import 均追到具名导出或注入工厂，消费行见 §4。库事实行和任务行按公开仓储方法读，未发现跨模块读取未导出状态。改动注册状态、依赖方向和函数对象接线均实读。
- **组合子条通过。** 扫描 `rg -n 'class .*extends' src --glob '*.js'` 仅见 `library/rename-undo.js:6` 既有声明，该路径不在 r9 差异。工厂装配、依赖注入和纯函数复用见表。
- **状态子条通过。** 快照与 `rg -n '@state-holder' src` 均为四处：rotation-model.js:15 由 rotate90/resetAngle 写、rotationOf 读（CardActions、PreviewDialog、WaterfallMasonry）；tag-cn.js:8 由 ensureTags 写、translate 读；artist-focus.js:4 由 ArtistPanel 注册/销毁写、open-artist.js:16 派发读取；main.js:52 记录单次装配槽和 :95–105 客户端缓存。四个登记文件均未变。D/service 的 runner 状态是实例内的，L/renamer 的重试队列也是实例内。静态 Set/正则/常量未见可变读取协议或写点。K5 3/0。
- **20 KB 子项通过。** 编码钩子后缀清点 799 件，超 20,000 B 为 0，最大 19,992 B。

**R14-8 FAIL。** 当前行规则已统一为 `works/versions.js:10`，works/admission.js:108、W/repository.js:49 与 D/domain.js:65 经过同一选择。扫描匹配历史实际内容的 `versionIdOfContent` 回答独立问题，r10 无调用覆盖注入及默认空函数已从 L/routes 和 L/scanner 移除。剩余问题如下。

1. **文件身份有两套生效判定。** 正式写入直接接纳既有合法冲突名；按命名重新识别的扫描在字节检验前拒绝这个名字。其结果令 W/repository.js:57–64 信任旧版本登记和摘要，而 D/service.js:94–97 依据同一路径的实得字节拒绝，§4 A 直接得到矛盾的 downloaded 与 created=true。从选档单点仍可输出三个一致而共同错误的结果，根因在文件身份写入/重读契约。
2. **替代版的判断依据只完成一段。** 把“同尺寸且实际更小”的选档事实变成只查尺寸的完成事实，且面板/管理历史不承接同一任务的有损字段。§4 B 给出同一任务在各出口的互相矛盾或丢失结果。
3. **无主形态核查。** Q3-6 两个对象级键已消除。另实跑 `node tools/verify-readers.mjs` 得 `PASS ZERO-READER keys=1349`，工具按全仓属性名计数。对象级 `createDownloadService().request/stop/activeCount` 仍有测试调用，生产唯一工厂消费方 D/domain.js:41 无这三个成员读点，内部 `requestCard` 直接调闭包 request，不需要其返回键。 `createVersions().getVersion` 仍是 `works-versions.test.js:45` 的唯一读者。它们为 r9 已存在的测试专用表面，单列存量观察。本轮 FAIL 已由两项现候选运行冲突独立成立。

## 6 R14-7 · 根因归并与一审对照

**R14-7 PASS。** 下表把阻断按生产事实的缺口归在各自一行，记录既有修订的实际效果和删除自检。

| 根因／缺的唯一权威 | 受影响 seq、判格与位置 | 本轮修订与删除自检 |
|---|---|---|
| A · 下载正常产出的冲突路径没有纳入图库的同一文件身份契约 | 726 后段、736；其卡片/预览/定位旁证涉及 696，影响 R14-1/4/5/8。D/naming.js:35、L/naming.js:71,90、L/scanner.js:37,44、W/repository.js:57–64、D/service.js:94–97。 | T2 改掉普通文件的首扫猜最新，r10 首扫 P/Y 由 0/2 到 2/0，属于该路径根因修订。冲突文件在进入新归版前已被拒。相同新探针独立在经 SHA 核对的 r10 树再跑，仍 0/1，注册/实际双摘要与本轮相同。拿掉 T2 新归版也无法消除碰撞名缺口，故区别于已关闭的首扫症状。 |
| B · DL-01 缺从择档到取件、完成及说明消费的完整替代事实 | 1066；影响 R14-1/4/5/8。source-selection.js:29–32,54–62、service.js:142,163,233–236、size-admission.js:13–21、runner.js:40–44、repository.js:94,128、panel.js:4–15。 | 持久化承诺宽高后实际尺寸不符由 completed 转 failed，拿掉这个约束会重新接受小分辨率图，r10 实跑已证。保持相同像素宽高仍能接受实际大于原件的 JPEG，说明新尺寸约束只修宽高部分。尺寸反证后重复同一 URL 及成功读面丢 lossy 都可独立复现。 |
| C · 已发布页日期和本卡原图选档仍共用一个导出模块 | 关联 756、DPY 日期消费，R14-6。W/repository.js:160–184 → main.js:220 → dpy/computation.js:14。 | T2 解除了执行上的依赖，r10 禁用选档时 p0/p1 均不可读，当前同样移走选档后两条日期仍可读。此修订解决调用耦合；删除自检本身证明两出口在当前模块中不共灭。scanner 的目录枚举已独立给改名和扫描，不存在同类残余。 |
| 已关闭 · T3 申报缺全量累积差异依据 | 36 行所属候选面，R14-2。T3 §2、两账字段与本席 `independent-hunks.json`。 | 同候选换回 T2 申报执行同一 I1 命令 → actual=45、declared=21、undeclared=24、uncovered_hunks=45、RESULT: FAIL；T3 → 45/45、缺路径/缺段均 0。完整累计申报解决记录面的缺口。 |
| 已关闭 · r9 生产域暴露两个无生产读者的键 | Q3-6，具体成员涉及 755/756 邻接及 1066 域装配。W/domain.js:58,68–73 与 D/domain.js:67–78。 | r9 有键、0 生产读者时探针失败，当前删除键后真实调用仍经恢复工厂→order、下载运行→domain，探针通过。属于生产面根因修订。 |

与一审 r18 §8 的 T3 根因判定一致，且同意 r18 对首扫错归版、替代实际尺寸、DPY 运行隔离已修的证据。对 r18 §6–§9 的终判有三处分歧。A 的冲突路径破坏“共用同一版本事实”，B 的替代版尚未完成全部原文义务，C 的页日期独立出料证明单一职责判定不成立。三处均有候选上的实际运行或拆除选档反证。

ROOTCAUSE_ALIGN: 分歧 3

## 7 结论

| 清单条目 | 判定 |
|---|---|
| Q3-1、Q3-2、Q3-3、Q3-4、Q3-5、Q3-6 | PASS 6，逐条有默认 r9 红和现候选绿，726 两段单判。 |
| R14-1 | FAIL，726 后段、736、1066 被实际联动反例推翻。 |
| R14-2 | PASS，T3 申报和实际路径暨行段全符。 |
| R14-3 | PASS，历史回归和两个 r8 指定探针复跑。 |
| R14-4 | FAIL，扫描/命名和 DL-01 实际消费端破判。 |
| R14-5 | FAIL，卡片/预览/定位与实得字节/下载入口分歧，替代选择和实际落地分歧。 |
| R14-6 | FAIL，发布页日期与本卡选档两份输出不共灭。接口、组合、状态、20 KB 子项通过。 |
| R14-7 | PASS，逐根因归并、删除自检及一审对照见 §6。 |
| R14-8 | FAIL，正常正式路径生成与入库重扫的身份规则分裂，替代任务实际资格在取件及读面失真。 |

四条校验器末行经本席实跑为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1349`。审核结束对全部 831 件重新计算哈希，`python -B D:/tmp/b06-m1/review-r11/evidence.py end` → `DRIFT []`，代码/用例指纹仍与一审一致。只在派单授权的报告和临时取证路径写入，未执行构建、全量产品测试、e2e、Playwright 或 git 写操作。

B06_M1_BUILD_REVIEW_SECOND_R11: PASS 9 / FAIL 5
