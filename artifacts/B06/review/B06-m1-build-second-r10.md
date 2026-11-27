SECOND_REVIEW_FULL: FAIL/6

## 0 派单越界检查与候选

派单越界检查：无

1. 施工步骤：派单列取证和写报告的授权，未给产品整改步骤。
2. 预下合规结论：PASS 字样是交付格式，实质判定须独立取得。
3. 把引用当作要求：清单由 §1 明确指定为判据载体；r9 候选清单、P 报告、一审报告分别作为基线、申报和对照。
4. 范围块：B06、708—739／1030／1031／1066／1070，审核写面为 B06 review，并由 §0 限定为本席报告，探针输出依 §3 单独限定。


## 1 R14-1 · 36 行逐行判定

规则文本从 `02_现行规则原件_已修正/GM_F08.json`、`GENERAL_LOCKED.json`、`DOMAIN_LOCKED.json` 回读。证据按 CSV 的 test 列逐行调用 `node --test --test-reporter=tap`，参数为该行分号分隔的全部测试路径（亦与 fill 的 ev 对照）。命令、原样 TAP 和全部 loc 文本分别在 `D:/tmp/b06-m1/review-r10/seq-evidence.jsonl`、`seq-<seq>.tap`。表中 D 指 `src/server/download`，L 指 `src/server/library`，W 指 `src/server/waterfall`。P/F 为该行实跑通过／失败数。

| seq／规则 | 状态是否成立 | loc 回读 | ev 实跑 |
|---|---|---|---|
| 708／GM-022 | 待依赖成立 @B06-M2。后端单卡入口已接，`WaterfallPage.vue` 的 `download() {}` 尚待接 UI。 | D/admission:19 `explicit_click_required`；D/service:199 `explicitClick: true`；D/routes:10 `service.requestCard` | exit 0，5/0。无明确点击无任务，直接提交解析单位不能绕过查卡。 |
| 709／GM-023 | 已实现。准入只传点中的 work/page。 | D/admission:45 `workId: input.workId`；D/service:186 返回单单位。 | exit 0，1/0。簇其他成员没有任务。 |
| 710／GM-024 | 本地同作品同页完整文件的现有用例通过。扫描误归版的联动反例另见本行补判。 | D/service:94 `candidates.some` 比对摘要；D/admission:40 `if (localComplete)`。 | exit 0，1/0。已下载不动、无新任务。 |
| 711／GM-028 | 已实现。请求按 Pixiv 单页解析、落一任务。 | D/service:171 `pageIndexOf(card.pageKey)`；D/repository:29 `INSERT INTO download_task`。 | exit 0，1/0。其他页不建任务。 |
| 712／GM-054 | 已实现。批量拒绝，单张可用。 | D/service:240 `batch_not_supported`；D/routes:8 `/api/download/request`。 | exit 0，2/0。POST 批量 400、任务 0。 |
| 713／GM-055 | 已实现。两张不同图可同时运行。 | D/runner:18 `active < concurrency`；D/service:57 默认 4。 | exit 0，1/0。同一时刻两任务进行中。 |
| 714／GM-056 | 已实现。失败状态触发持续自动重试，盘外恢复。 | D/runner:40 `recordFailure`；D/repository:85 失败加 attempts。 | exit 0，1/0。连续失败后完成，返回面无手动暂停/取消。 |
| 715／GM-057 | 已实现。恢复合法未完成项。 | D/runner:56 `resumeUnfinished`；D/repository:116–123 回写运行 epoch。 | exit 0，1/0。pending、running 跨启动恢复完成。 |
| 716／GM-066 | 已实现。写入原字节，使用实际扩展名。 | D/writer:17 `writeOriginal`；D/admission:21 拒绝 `convertTo` 异于扩展名；L/content-key:5 摘要工厂。 | exit 0，3/0。原格式/原字节、流式/整包等键。 |
| 717／GM-077 | 待依赖成立 @B06-M2。后端有角标、失败任务及面板读面，TopBar 尚为占位。 | D/panel:23,28 状态计数／`expandable`；D/read-model:7 `panel()`。 | exit 0，1/0。失败可见且继续重试。 |
| 718／GM-078 | 待依赖成立 @B06-M2。后端分运行、本次历史和持久记录，折叠历史 UI 待接。 | D/panel:21 按 `completed + run_epoch` 筛；D/repository:128 持久历史查询。 | exit 0，1/0。完成移出运行，重启后面板清空而管理历史在。 |
| 719／GM-088 | 已实现。画师移除同时终止两域该画师未完成任务。 | L/removal:20,21 装配下载和抓取的 `abortForArtist`；crawl/engine:249 终止；D/repository:110 写 aborted。 | exit 0，4/0。跨域接线、他画师与已完成隔离。 |
| 720／GM-089 | 已实现。取得字节后校验 1700×770，规格错误进入重试。 | D/size-admission:13 比两维；D/service:142 `verifyOriginal`；D/runner:40 `recordFailure`。 | exit 0，3/0。两维分别不足失败，达标原字节落盘。 |
| 721／GM-141 | **已实现判定不成立**。Q3-1 的正式下载写入路径通过，首次扫描历史文件会误跳过当前原图。 | D/service:61、84、99–104 文件及版本短路；L/scanner:47–55 文件名关联并写版本。 | CSV exit 0，8/0。独立命令 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`：默认根 exit 1、`local_complete/taskCount:1/盘1`；当前根 exit 0、`created:true/id:2/taskCount:2/盘2/secondBytes:q3-1-p-original-v2`。首扫反例 exit 1：`scannedVersionId:2, created:false, reason:local_complete,tasks:0`。 |
| 722／GM-163 | 已实现。目标文件检查只判存在和非空，无自动修复／替换入口。 | D/service:59 FS 错误集、:64 `stat.isFile() && stat.size > 0`。 | exit 0，2/0。损坏原图保持原样且无自动处理公开面。 |
| 723／GM-201 | 已实现。同页重复点击合并，失败未终结的也保留同任务。 | D/repository:60 `findActive`；D/service:219 入队前查有效任务。 | exit 0，3/0。重复 POST 同 id，不同页各一行。 |
| 724／GM-202 | 待依赖成立 @B06-M2。唯一读端点已交付，面板接 UI。 | D/panel:19 有效任务映射；D/read-model:7 `panel()`；D/routes:17 唯一 `/api/download/panel`。 | exit 0，1/0。既有可展开模型无第二进度端点。 |
| 725／GM-206 | 已实现。失败走自动调度，无手动「立即重试」入口。 | D/runner:40 `recordFailure`；D/routes:4 导出路由工厂，端点见 :7–21。 | exit 0，1/0。自动再次执行且无手动端点。 |
| 726／GM-207 | **前段共享 PASS**（同画师等键借状态及字节，本卡路径为空）。**后段分别管理 FAIL**（历史文件首次扫描后被标为新版）。 | L/content-key:5 摘要；L/repository:70 本地写；L/scanner:55 仅按文件名取版本；W/repository:48 选档、:63 版本 id 或键命中、:84 卡片投影，实际状态出料 :100–112（CSV :92 是注释）；L/naming:51 站点解析。 | CSV exit 0，15/0。Q3-2 默认根前段绿后段红，当前根两个基例均绿。独立首扫 P/Y 两例 exit 1：旧摘要被绑定 v2，卡为 `downloaded`，预览及定位返回旧字节。 |
| 727／GM-235 | 已实现。无单图忽略功能，保留下载态及 DPY 筛选。 | D/routes:4 路由面；W/filter:21,35 严宽/下载态判定、:55 DPY 边界。 | exit 0，1/0。无忽略入口且既有筛选继续工作。 |
| 728／GM-279 | 已实现。在办同图合并、不同版本并存。 | D/repository:63 `sameVersion`；L/content-key:5 摘要；023 SQL:2 键列；025 SQL:3 版本行列。 | CSV exit 0，5/0。Q3-3 红：首 id 1，次 `created:false,reason:task_exists,id:1`。绿：首 id 1，次 `created:true,id:2`、无 reason，共 2 任务/2 文件，实读 `q3-3-p-original-v1`／`q3-3-p-original-v2`。 |
| 729／GM-280 | 已实现。启动只恢复未完成，已成功文件保留。 | D/runner:56 恢复；D/repository:120 赋本次 epoch；main:357 `download.start()`。 | exit 0，1/0。成功文件不再下载。 |
| 730／GM-281 | 已实现。失败重新取整份，成功后记完成。 | D/writer:17 原图写入；D/repository:100 SQL `status = 'completed'`。 | exit 0，1/0。不续片段，重试覆盖残留，成功后跳过。 |
| 731／GM-282 | 已实现。失败留队，由既有调度继续。 | D/runner:40 `recordFailure` 后调度；D/repository:85 更新失败状态及次数。 | exit 0，1/0。离线不空转，恢复后完成。 |
| 732／GM-284 | 待依赖成立 @B06-M2。后台执行和读取 API 已交付，用户查看面板待接。 | D/service:232 即时回执；D/runner:18 调度；D/read-model:7 面板读取。 | exit 0，1/0。取件进行中已有回执，面板可读。 |
| 733／GM-285 | 待依赖成立 @B06-M2。后端完成、运行、失败与持久历史分账，展开交互待接。 | D/panel:21,23 epoch／角标；D/repository:128 历史；D/read-model:10 `history()`。 | exit 0，1/0。运行和失败可见，完成进本次历史，重启不删已存原图。 |
| 734／GM-286 | 已实现。入队顺序与持续重试守住。 | D/repository:53 按 id；D/runner:18 并行容量、:40 重试。 | exit 0，2/0。旧项先行、无限重试只一行。 |
| 735／GM-287 | **已实现判定不成立**。基例等内容不复制通过；扫描历史原图后对当前真新版错误跳过。 | D/service:84、89、99–104 完成判断；D/admission:40 短路；L/scanner:55 归属。 | CSV exit 0，7/0。Q3-4 红 `taskCount:1,onDisk.length:1`，绿 `taskCount:2,onDisk.length:2`。首扫反例 P：`tasks:0` 且只有旧文件 `Audit/910 p0 Audit.jpg`。 |
| 736／GM-299 | **已实现判定不成立**。三读面实接同一选择函数，读取输入时接受误标为当前的旧版。 | W/repository:48、100、133、154 选档及三读面；L/download-state:3 状态；L/naming:51 解析。 | CSV exit 0，15/0。Q3-5 红：卡 `downloaded`，预览和定位同一 v1 路径及字节 `q3-5-p-original-1800x800`；绿：卡 `not_downloaded`，预览、定位路径及字节四项均 null。首扫的 P/Y 两例，卡均 `downloaded`，对应 `Audit/910 p0 Audit.jpg`／`Audit/910 Audit.jpg` 的预览和定位实读均为旧摘要 `fb5fc5ff…d139a2`。 |
| 737／GM-316 | 已实现。无手动暂停、取消，持久有效任务恢复和持续重试。 | D/routes:4 端点工厂；D/runner:56 恢复、:40 自动重试；D/admission:40 完成项短路。 | exit 0，1/0。旧完成项不重复下载的正常前提通过。 |
| 738／GM-317 | @B06-M2 点击消费归属成立；**当前后端段未全成立**。仅删除首次扫描误标的历史文件便使从未下载的当前版报 deleted。 | L/presence:23 实查磁盘；L/routes:65 重下路由；D/redownload:6 用卡片路径匹配；W/repository:72–80 出当前路径/状态（CSV :92 是注释）。 | CSV exit 0，15/0。合法当前文件删除／重下与历史保留通过；首扫 P 反例删除唯一旧档后 `stateAfterDeletingOnlyOldBytes:deleted`。 |
| 739／GM-318 | 待依赖成立 @B06-M2。运行期后端历史与管理持久历史分账，面板展开 UI 待接。 | D/repository:116 恢复；D/panel:21 epoch；D/read-model:10 持久查询；main:357 启动。 | exit 0，1/0。重启只重置面板历史，恢复任务可计本次完成。 |
| 1030／G02 | 三站区分成立。冻结件 :5779–5780、:6355–6356、:6368–6369 分别给 D 域、既有命名和 P 原图 PID/页；D 本地 `D_` 属已记录选择（`report-b06-m1c3.md:12`）。 | D/naming:14,16–18 各站目录内文件格式；D/service:173 传源 PID。 | exit 0，4/0。三站命名分别断言，服务端不拿内部 workId 代替 PID。 |
| 1031／G03 | 已实现。已正式发出任务的自动重试／无暂停／成功图不重下成立。 | D/runner:40 失败调度；D/repository:90 `retry`；D/service:99 同版完成分支。 | exit 0，1/0。无限自动重试、成功后短路。 |
| 1066／DL-01 | **已实现判定不成立**。门槛、正常选档和流式路径有可运行证据；同尺寸承诺未与实际替代图尺寸对账。 | D/source-selection:23–32,51 比元数据；D/service:142,206 实际验图和择档；D/size-admission:13,26–30 仅验最小规格；D/transfer:22、D/writer:29、platform/http-get:103 提供流式链。 | CSV exit 0，10/0。另跑 `dl01-actual-variant.test.mjs` exit 1、0/1。站点两候选声明 2000×900，替代实际 1800×800 且过绝对门槛，回执仍 `completed,lossy:1` 并写图库。既有面板读面也没有传递 `lossy`，留存的是数据库字段及 POST 原始回执。 |
| 1070／RUN-04 | 已实现。无手动暂停／取消，合法未完成与失败项启动恢复。 | D/repository:116 `resumeUnfinished`；D/runner:56 调用；D/routes:4 公开面。 | exit 0，1/0。完成项保持，未完成、失败项恢复。 |

**补判 710／GM-024**：原断言对真正同图跳过成立；“相同图片”的前提被扫描归版伪造。P 站首扫反例只含 v1 字节，当前 v2 被误当同图且任务数 0。此条件下「已实现」不能成立，与 721／735 同根因。

36 条 CSV 测试命令均退出 0，另行反证及逐项状态如上。八条待依赖均指向 @B06-M2（708 下载按钮；717／718／724／732／733／739 面板或历史 UI；738 重下点击）。738 的后端反证另外成立。36 行无遗漏。**R14-1 FAIL**，首扫跨层复现和 1066 的替代版本实际校验均触及规则义务。

## 2 Q3-1—Q3-6 独立红绿取证

红侧以默认 r9 隔离候选执行。绿侧设 `$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'` 后执行相同命令。原始 TAP 在 `D:/tmp/b06-m1/review-r10/{red,green}-<文件名>.tap`。下表每条命令均为 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/<文件名>`。

| 判什么 | 反例怎么造 | 什么算红 | 探针与命令及实跑判定 |
|---|---|---|---|
| Q3-1 · 721 当前无键版独立下载 | P p0 两版键 NULL，首版先完成，再写 2000×900 版本和新版 transfer 字节 | 旧档导致短路、任务复用、文件数不足或错写 v1 | `q3-1-721-same-path-keyless.test.mjs`。红 exit 1，`created:false, reason:local_complete, taskCount:1`，盘 1 件。绿 exit 0，`first:1, second:{created:true,id:2}, taskCount:2`，盘 2 件，新目标实读 `q3-1-p-original-v2`。本场景 PASS。 |
| Q3-2 · 726 前段共享、后段分别管理 | 等键 Y 本地文件借给 P；另一场景 P v1 在盘，两版均无键 | 共享状态/路径不符，或后段旧文件供新版使用 | `q3-2-726-gm207-version-obligations.test.mjs`。前段两侧均 `downloaded,present:1,relPath:null`，预览/定位 `画师甲/302 画师甲.jpg`，盘中字节 `q3-2-shared`。后段红侧 `downloaded,present:1`，两路径均旧档；绿侧 `not_downloaded,present:null`，两消费者无本地路径。红 1 pass/1 fail，绿 2 pass/0 fail。两个判格在清单场景 PASS。 |
| Q3-3 · 728 在办队列以版本区分 | 卡住首任务 transfer，写 v2 再点击，释放后读两份原图 | 合并到旧任务或完成后未留两版字节 | `q3-3-728-inflight-keyless.test.mjs`。红 exit 1，首 1／次 `{created:false,reason:task_exists,id:1}`。绿 exit 0，首 1／次 `{created:true,id:2}`，回执无 reason，任务 2、文件 2，`910 p0 画师甲.jpg`＝`q3-3-p-original-v1`，`910 p0 画师甲-1.jpg`＝`q3-3-p-original-v2`。本场景 PASS。 |
| Q3-4 · 735 准入后不误跳过 | v1 完成，真实准入 v2 返回 `versioned`，再点下载 | 未新增任务或任务数、在盘数不足 | `q3-4-735-local-complete-counts.test.mjs`。红 exit 1，`local_complete, taskCount:1, onDisk.length:1`；绿 exit 0，`created:true,taskCount:2,onDisk.length:2`。本场景 PASS。 |
| Q3-5 · 736 卡片／预览／定位三方版本对账 | v1 真实下载；准入 v2、未下载；读取返回路径所指字节 | 卡片已下载或任一行动返回旧字节 | `q3-5-736-read-end-bytes.test.mjs`。红 exit 1，卡 `downloaded`、预览／定位路径均 `画师甲/910 p0 画师甲.jpg`、各实读 `q3-5-p-original-1800x800`。绿 exit 0，卡 `not_downloaded`，两路径／两字节值均 `null`，新版预期字节为 `q3-5-p-original-2000x900`。准入 `admission.js:232` 后，`versions.js:10` 取当前行、`service.js:158` 登记归属、`waterfall/repository.js:48,100,133,154` 回读。清单场景 PASS。 |
| Q3-6 · 生产域公开面 | 实例化两域，并按各对象追调用方 | 任一键仍存在且生产读者为 0 | `q3-6-public-surface-recovery-stop.test.mjs`。红 exit 1，waterfall.recovery `present:true/prodReaders:0/testReaders:2/TEST_ONLY/ZERO_READER`，download.stop `true/0/1/TEST_ONLY/ZERO_READER`；绿 exit 0，前者 `false/0/1/ABSENT`（测试断言缺席），后者 `false/0/0/ABSENT`。PASS。 |


## 3 R14-2 · 候选实际差异

**FAIL · 申报与候选差异集不等。** Python 逐文件计算 SHA-256，与 `D:/tmp/b06-second-r9/candidate-end.json` 第三列对账。r9 822 件、现 826 件，31 件同路径字节改变、4 件新增、0 删除。当前指纹 `663fb40cac99f78aee1a2cfd8bf7e32abe1a36e624c6bcaef8295d364dabd995`。源和用例的旧字节亦核对 r9 哈希，再对行；完整统一 diff 见 `D:/tmp/b06-m1/review-r10/candidate-diff.txt`。隔离树不含两账旧字节，账目差异以哈希及现有两账逐字段核对。

| 差异面 | 实际项目 |
|---|---|
| 已有生产文件变更（13） | download/{admission,domain,repository,service,version-identity}.js；library/{naming,repository,routes,scanner}.js；platform/works/versions.js；waterfall/{domain,page-identity,repository}.js |
| 新增（4） | `025_version_attribution.sql`；integration/download/{721-keyless-version-local-complete,728-keyless-version-queue,736-keyless-version-current-file}.test.js |
| 已有用例和夹具变更（16） | integration/download/{1066-pixiv-unknown-size,710-local-complete-library-scan,726-cross-site-shared-status,726-keyless-share-status,736-danbooru-prefix-match,736-deleted-preview-premise,736-download-state,736-keyless-current-file,736-per-card-status,736-selection-parity,738-deleted-redownload}.test.js 和 `_fixture.js`；integration/waterfall/{routes,view}.test.js 和 `_waterfall-fixture.js`；unit/waterfall/756-recovery-fact-boundary.test.js。|
| 账目变更（2） | `artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv` |

实际差异共 35 件（31 改＋4 新）。

- P §4 自报「10 个源文件＋1 个迁移」及「既有夹具与用例只补版本归属播种、不改断言」。候选 `library/routes.js:22–32` 新增扫描默认查版本，`library/scanner.js:47–55` 新增首扫打归属，`platform/works/versions.js:80–92` 新增另一查询，`library/naming.js:51–61` 抽出站点解析。不属于 P 点名的正式下载入队／落盘链条。
- `tests/integration/download/710-local-complete-library-scan.test.js:51–273` 新增首扫／重扫等四个测试的 223 行。另有 1066 公开面断言新增（P §1 申报此项）。S 报告 §3、§5 确有扫描变更说明，派单 §1 指定的申报为 P；S 的存在证实变更另有来源。R14-2 逐文件、逐行段判据下，P 的根因概述无法覆盖 S 的独立写入路径及这些断言。
- 两账各 36 行，seq、规则编号、状态、依赖集合一致。实跑 `FIELD_DIFF` 共 8 格：721 ev；726 loc/ev；735 loc/ev；736 loc；738 loc/ev。CSV 追加了 710 扫描证据到 721／726／735／738，fill 对应 ev 未追加；fill 在 726／735／736／738 另多出 710 文件行号锚（分别 :123／:60／:123／:176）。扫描证据跑得通，两账精确同步仍未达到 P §1 的声明。

## 4 R14-3 · 历轮反例

本轮复跑 r5 的历史探针 `read-retry`、`sources`、`same-path`、`version-in-flight`、`shared-conflict`、`version-commit`。仅把其临时文件落点改在本席目录，命令 `node --test --test-reporter=tap D:/tmp/b06-m1/review-r10/replay-*.mjs`（PowerShell 展开为 6 文件），实际 9/0。TAP 为 `history-probes.tap`。下表的 `prior-<项>.tap` 均由本轮 `node --test --test-reporter=tap <具名用例>` 产生。

| 项 | 候选判定与实际输出 |
|---|---|
| A1 错误读取重试 | PASS。原探针 `A1_FAIL id:1, status:failed, attempts:1, active:0, queued:1, temps:0`；`A1_RETRY id:1,status:completed, equal:true`。720-file-read-error-retry 1/0。 |
| A2 取源 | PASS。无会话只试 P client；429／空页只试 P client/fetch；三类 URL 为 null；确认下架后只取 Y。1066-absent-session-stop-at-source 3/0。 |
| A3 等键状态与筛选 | PASS。726-cross-site-shared-status、726-shared-status-consumers 合跑 8/0，等键共享同时消费到角标与两类筛选，历史键和异键保持独立。 |
| A4 重下依赖 | PASS（原阻断的账目/点击问题）。738-deleted-redownload 和 588-redownload-triggers 5/0；`WaterfallPage.vue:362` 的接线归 M2。首扫不同版本的新增反例见 §5。 |
| A5 入口与原死面 | PASS（历史项）。`rg` 实查批量只在 D/service:240、页键在 platform/page-key:5、在办状态在 D/task-status:3；无 domain.activeCount、无 result.written 或 DOWNLOAD_STATES。Service 级测试读者见 §6。 |
| R4-1 同路径异键 | PASS。原 same-path 探针建新任务 1、路径 `artist/302 artist-1.png`；726-same-path-version-boundary 1/0。 |
| R4-2 与 K2 来源、徽标、外链 | PASS。726-badge-source-split、unit/integration external-links 合跑 15/0；撤走徽标时来源日期与三类外链仍可出料。 |
| R4-3 偏好常量 | PASS。全仓 `rg 'WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)' src tests` 仅 ui-pref-catalog.js 内，:8,10,12,13 为私有声明，:16–21 与 :37–59 读。 |
| N1 异键在办 | PASS。原 version-in-flight 探针新建 id 2、tasks 2；历史拒绝新版本问题在正式写入和 Q3-3 场景均关闭。 |
| N2 同路径异键、他处真同键 | PASS。原 shared-conflict 探针 `{created:false,reason:local_complete},tasks:0`。选档按实测字节的 710 用例也通过。 |
| N3 异键分文件 | PASS。原 version-commit `completed,samePath:false`，旧文件 md5 前后同为 `df87a382d7f9a6103d0ff7c39b40b160`。 |
| K1 内容身份 | PASS（历史正式写入样例）。728-queue-content-identity、710-local-complete-skip、735-skip-without-copy 3/0；首扫来源消费者分歧另见 §5。 |
| K3 展示行单点 | PASS。668-display-source-authority 与 726-display-row-single-point，5/0；display-source.js 出料，Web 按下标消费。 |
| K4 卡片、预览、定位 | PASS（r8 已知场景）。696-own-original-reveal、736-current-version-preview-only、736-deleted-preview-premise、736-versioned-current-file 8/0。 |
| K5 状态登记 | PASS。state-holder-registry 3/0，登记和实际读写见 §6。 |
| 二审 r8 696 | PASS。`node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs`。设 probe root 为 r8 隔离树，0/1，target 指 `X/910 X.png`、`exists:false`；设当前根 1/0，卡片、预览、定位同为 `X/910 X-1.png`、`exists:true`。 |
| 二审 r8 仓储共灭 | PASS（准入并集与本卡选档之间的原问题）。`node D:/tmp/b06-m1/review-r10/boundaries-current.mjs` 为 r8 `boundaries.mjs` 只换隔离根。选档破坏：identity 1/5、candidate 5/0；补回破坏：identity 6/0、recovery 0/3；角度破坏：angle 0/2、navigation 6/0；导航破坏：angle 2/0、navigation 5/1。四次 RESTORED=true；候选原样跑这些组与 683 共灭用例 26/0。DPY 的独立消费另见 §6。 |

Q3 节的 r9 未修红侧全部实跑。r8 两个指定探针保留误差场景和红绿实录。更早条目的复跑以历史探针原场景与当前修复的实跑为准，未把缺早期字节快照的条目冒充原候选红侧。**R14-3 当前所列历史场景均通过。**

## 5 R14-4／R14-5 · 消费端与跨层联动

**R14-4 FAIL；R14-5 FAIL。** 逐改动文件反向核源码和测试 import，以及无 import 的迁移装载、登记账读取。实测索引 `direct-imports.tsv` 有 136 条边，`direct-commands.txt` 列出全部 66 个本轮直读／改动用例（不含 e2e）。`node --test --test-concurrency=2 --test-reporter=tap <这 66 个路径>` → `direct-consumers.tap`，194/0，skip 0；另跑库扫描／路由／存在性／改名／子目录／移除／域边界 7 文件，38/0。三条 e2e 静态 import 在 `tests/e2e/fixtures/waterfall-env.js:15,17,22`；其仓储、准入版本和组合入口由同型 Node 夹具的断言核对。三项账目校验末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`。四条 fill/CSV 证据列表不同时，另用各自 fill.ev 实跑 721／726／735／738，exit 0，各 3／10／2／10 pass。

| 被改动模块 → 直接生产消费者 | 具体断言／联动判定 |
|---|---|
| D/admission → D/service:8 | 708 未明确点击／未解析则不落项；709 只给命中成员；719 其他画师仍独立。直接调用 trace 到 D/service:221 的准入决策。 |
| D/domain → wiring/download-domain:3 | Prod 装配验证 `1066-pixiv-unknown-size.test.js`，未知体积走流式、正式下载域只有六键；wiring:15 直接构造域，无二次选档。 |
| D/repository → D/domain:5 | 723 route 同页复用，728 不同页／不同版独立，719 移除后不再写入。 |
| D/service → D/domain:4 | 708 HTTP 请求只送卡片身份；1066 生产装配实走流式。首扫 P 变体的 `local_complete` 错误和替代版实际尺寸错误见下。 |
| D/version-identity → D/repository:4、D/service:15 | N1 在办异键与 Q3-3 正式无键分版；N2 同路径异键他处同键不重复入队。这里的队列基例通过，首扫后写入的版本 id 另有错。 |
| L/naming → attribution/ownership:7，D/naming:10，D/service:7，L/renamer:9，L/scanner:8，W/repository:9 | ownership:120 归档仍使用 `toFolderName`，命名法规由 592 测；1030 三站文件名；708 请求路径；改名保持原字节以及子目录；扫描与瀑布读面均消费 parseFileIdentity。736 D/Y 同 PID 分开及 P 页识别通过。由符合命名格式的旧文件名推断最新版是新的故障点。 |
| L/repository → L/routes:6 | 真实库 710／736 验证 `upsertFile` 后 list/get 共同出 `versionId`；presence 和路由测试核删除/查档。当前仓储忠实保存了错误关联。 |
| L/routes → main:11、http/routes:8 | main:182 建默认库服务；HTTP :80 挂 `createLibraryRoutes`。library/routes、scanner、588、738 Node 用例覆盖扫描与重下，未在 main 注入另一解析器。 |
| L/scanner → L/renamer:7、L/routes:8 | renamer:19,153,293 消费同一目录枚举，renamer-subdir 与 renamer-core 通过；扫描默认注入版归属按首扫红例失败。 |
| platform/works/versions → D/domain:14、L/routes:13、main:25、works/admission:21、W/page-identity:6、W/repository:14 | 分别由 1066 生产装配读、710 扫描、crawl `page-facts-backfill` 主组合页测量断言、works-versions 正常准入、683 两页身份、736 真实版本选档断言核对。首扫引入的 `latestForSourcePage` 后未用入盘摘要或尺寸验证文件归版。 |
| W/domain → main:39 | main:226 只装配一次，684-single-waterfall-assembly、view、routes 均消费该域；Q3-6 已移除公开恢复键，756 恢复仍供排序和筛选。 |
| W/page-identity、W/repository → W/domain:12,14 | domain:31、:40–48 统一接线；683/736 验身份、预览、定位；696 路由取真正存活文件。给 DPY 的 pagesOf 同经卡片选档，见 §6 反证。 |
| 025 SQL → db.js:43–62 自动扫描迁移 | 721、728、736 真临时 SQLite 写／读两表版本列；没有把旧文件关联回填成实际已验证版。 |
| 两处改动测试夹具与用例 | 直读夹具的单测、集成测及各新增/更改的测试文件均在 66 文件命令中。测试叶子由 Node runner 发现并执行；用例名与输出留在 TAP。 |
| 两处账目 | 36 seq 集合相等。checklist 的命令复制分隔路径后实跑成功，跨账精确字段 8 格不等见 §3。批次表校验通过，无法证明两份证据值一致。 |

**首扫补反证（实际字节、版本、入队、预览、定位、删除）**。设当前根后执行 `node --test --test-reporter=tap D:/tmp/b06-m1/review-r10/scan-first-after-update.test.mjs D:/tmp/b06-m1/review-r10/dpy-co-death.test.mjs`，`scan-dpy-counterexamples.tap`，exit 1、0/3。前两场景先以真实 admission 建 v1 和 v2，再把仅有的真实 v1 JPEG 放入尚未登记路径，经过库域默认扫描。v1 = `fb5fc5ff1ac39a49486c6d1697d139a2`（1800×800），v2 = `bcf8d295bcfc5b421e99979afdb4095c`（2000×900）。

| 反证 | 库写入 | 消费端实测 |
|---|---|---|
| P 两版内容键均 NULL | `Audit/910 p0 Audit.jpg` 字节是 v1，却写 `versionId:2` | 卡 `downloaded`；预览和定位均返回上述路径、读取 v1 摘要；请求 `created:false,reason:local_complete,tasks:0`；只删这份 v1 后当前卡显示 `deleted`。 |
| Y 两版都有不同摘要 | `Audit/910 Audit.jpg` 实测摘要仍是 v1，却写 `versionId:2` | 卡同样 `downloaded`，预览和定位都指 v1；正常请求比 v2 摘要后 `created:true,tasks:1`。同一事实不同出口发生分歧。 |

归属链：`works/admission.js:232–245` 已明确生成 v2；`library/routes.js:22–32 → versions.js:80–92` 用站点/PID/页选最近行；`scanner.js:49–55 → library/repository.js:70–77` 对 v1 实测摘要留存，但直接把最新行 id 和 v1 摘要一同写下；`W/repository:49–68` 用 id OR key 接受该行并把它的旧摘要加进当前键集。显示 :100、预览 :133、定位 :154 共同误读。P 的重下/下载准入 `D/service:99–104` 只看 id 与文件非空；Y `:86–97` 比实际字节，所以拒绝同一条伪归属。变更未覆盖的旧字节读取、删除核实和重下消费共同证实了冲突。

**1066 实际替代版反证**。当前根运行 `node --test --test-reporter=tap D:/tmp/b06-m1/review-r10/dl01-actual-variant.test.mjs`，exit 1、0/1。40 MiB 原件和 JPEG 替代均声明 2000×900，交付 JPEG 实际 1800×800。使用生产 `assertOriginalAdmission` 且真实 Sharp 解码，结果仍 `completed,lossy:1`，本地登记 `Audit/910 Audit.jpg`，面板历史项没有 `lossy`。正常选择时，服务层透传的是传输字节；现有择档元数据 :23–32 与下游实得测试 :23–29 没有保持同尺寸约束。

## 6 R14-6／R14-8 · 结构与权威实现

`node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-m1/review-r10/contract.json` → `SNAPSHOT modules=302 seq=74/36 missing=0 state=4`。快照只用于索引，依赖和职责取代码与消费端判。下表每行默认组合查得无新增 `extends`，未引入模块级变更状态。负责域采用实名导出或注入，引用与消费者逐项在 §5 对应。

| 模块 | 依赖接口与单一职责（移走哪个业务问题，哪些出口一起失效） | 组合／状态 |
|---|---|---|
| D/admission | 服务只调用 `admitDownload`；移走正式下载准入，全部准入回执、拒绝原因和单位规范化都无用。 | 纯函数，无新增状态。 |
| D/domain | wiring 只调工厂；移走正式下载生产装配，`requestCard/start/abortForArtist/panel/history/redownload` 在此域都无业务出口，Q3-6 对象证据通过。 | 注入平台会话、库域、版本及 I/O；运行 epoch 在实例内。 |
| D/repository | 工厂仅供下载域和定向夹具，移走任务持久化，排队、状态推进、历史及任务身份查找均失效。 | SQL 归库；实例无模块写点。 |
| D/service | 装配通过工厂注入库、请求解析、取件、验图、时钟。移走正式下载生命周期，准入请求、启动、画师终止都失效；回执同版判定在首扫输入下失败（功能问题 §5）。 | runner 活动数和调度在实例内，生产域无需暴露它。 |
| D/version-identity | 调用面为 `sameContent/sameVersion`；移走下载内容或版本身份比较，二者一起失效。 | 纯比较。在办和本地完成消费键比较；与扫描/读端的归属信任仍分裂。 |
| L/naming | 所有六方均读导出。移走图库命名／路径表示，转目录名、文件解析、后缀、改名和站点/页身份推导连带失效。 | 冻结映射及纯函数；新增解析无状态。 |
| L/repository | 组合点注入工厂；移走图库 SQLite 读写面，库配置、文件夹、文件记录及事务访问统一失效。归属未从表内部被外模块直接改写。 | 单库工厂，无新增共享状态。 |
| L/routes | main 与 HTTP 只用导出的工厂；移走库域外部装配入口，服务接线和路由公开面一起无消费者。扫描解析器通过注入单向进入 scanner，额外未消费参数见下。 | 工厂装配，未新增状态。 |
| L/scanner | `createScanner` 由库工厂消费；移走扫描能力，scan 不再需要，但 `listSubdirs` 仍被 renamer.js:19,153,293 消费，改名才需要该目录枚举，与扫描归属没有共灭。此边来自既有命名/改名链。 | 实例注入 repo/fs，重扫无模块状态。 |
| platform/works/versions | 表列由版本工厂和映射持有，消费者见 §5；移走作品版本登记，读/写版本行、页事实投影和“最新”输出均失效。已标注最新行的两个生效实现见下。 | 步进 Map 为函数局部。 |
| W/domain | main 通过单实例构造；移走瀑布流域装配，repository/order/view/prefs 等装配结果失去入口。恢复服务继续单向进 order。 | 无模块状态；Q3-6 的产品公开键已移除。 |
| W/page-identity | domain 只调工厂，卡片及候选页消费 `versionRowsOf/pageKeysOf`；移走已准入页面身份，两个页产出一起失效。 | 纯页投影，版本读面由工厂供应。 |
| W/repository | W/domain 只认工厂。移走本卡原图选档，`cardsOf/previewFacts/revealTarget` 的本图状态和路径失效；`pagesOf` 的 DPY 页键和日期从来无需原图。代码却先走 cardsOf，迫使不相干消费者共灭。**单一职责 FAIL**。 | 选择在函数局部；问题是输出边界及对无关选档的依赖。 |

`dpy-co-death.test.mjs` 输出 `before:[p0@100,p1@100], admittedAfter:2, error:"local selection absent"`。仅拿掉库文件入口后，版本、发布页和日期仍在，`W/repository:167–174` 因先调 :160–164 的 `cardsOf` 无法提供本无文件要求的日期；生产方 `main.js:220 → dpy/computation.js:14` 只需要该页日期。r8 已拆出的准入页并集仍可出料，限定于原 r8 共灭反证的通过不涵盖这条直接消费。

**组合与状态**。候选增加 `extends` 0（源码全仓文本命中 `library/rename-undo.js:6`，未改）。`state-holder-registry.test.js` 3/0；四个登记位置与本轮快照一致。rotation-model.js:15，`rotate90/resetAngle/rotationOf` 对应写读；tag-cn.js:8，`ensureTags` 安装、`translate` 读取；artist-focus.js:4，ArtistPanel 注册／注销，open-artist.js:16 请求派发；main.js:52，library／authorization／recordFetcher／portObserver 单赋槽、platformClients :95–105 缓存装配。状态改动限实例或函数局部。代码后缀清点 795 件，`CODE_COUNT=0`，最大 19,992 B。**R14-6 FAIL**，阻断来自给 DPY 供日期的同一导出面及 scanner 的独立目录枚举消费者。

**R14-8 FAIL**。实读结果：

- 同一“最新来源页”规则有两个生效实现。versions.js:10–15 取 id 升序行集的最后值，被 W/repository:49 和 D/domain:65 使用；versions.js:80–92 另以 SQL DESC 加首次匹配，L/routes:24 单独消费。现有数据把二者都指向 v2，保持最新行一致仍不能证明旧本地文件就是 v2。
- 同一版本归属信任也分两路。下载有键时比实际内容（D/service:86–97），瀑布以 id 或键认当前（W/repository:63–64），断言已在 §5 用异键 Y 实测判出分歧。P 用同一错误 id 则三个读端与准入重复确认了错误事实。S 新写入的“文件名归最新版”处于异键即可反证的情况下仍有效。
- L/routes:16 新增 `versionIdOf` 参数及 :31 覆盖路径；列举全部 `createLibraryServices(` 调用（main:182，library／download／attribution 集成夹具及 588 用例），无一传此参数。scanner :28 默认空函数也没有入口可用，唯一工厂总是传实际函数。二者均属无调用或不可达新增形态。scanner :33 已解析文件名，:47 通过 `parseFileIdentity` 再解析同一输入。
- Q3-6 两个对象级键已关闭。另见同次改动文件中的既有测试使用面：`createVersions().getVersion` 只有 `works-versions.test.js:45` 读取；D/service:249 的 `activeCount` 由测试调用，生产域不转发。明确记录此范围；未用属性名全局统计替代对象调用核查。`node tools/verify-readers.mjs` 末行 `PASS ZERO-READER keys=1341`，其统计口径含测试和同名字段。

## 7 R14-7 · 根因归并与两级对照

根因归并项本身 **PASS**（此格计取证完整性）。业务失败归并如下，末行按 14 个清单条目统计。

| 缺少的唯一事实或归属 | 影响 seq／判格 | 实测位置 | 本次整改与删除自检 |
|---|---|---|---|
| 首扫时“盘上这些字节属于哪版”的可验证事实。最新版本本身只回答现在是哪版。 | 710、721、726 后段、735、736、738 后端段，联动 696；R14-1/4/5/8 | scanner.js:47–55；versions.js:80–92；L/repository.js:70–77；W/repository.js:49–80；D/service.js:86–104 | P 正式写入的版本 id 贯通了 Q3 的直接路径。S 扫描写入把“文件缺版本记录”改成“按名猜最新”，只修未赋值症状。隔离副本暂去 scanner :55 的新文件默认版本关联，首扫 P/Y 反例由 0/2 转 2/0，两个路径/摘要均 null、请求各建 1 任务；但单版扫描集成 5 条变 1/4，证明删除只揭示耦合，当前可用归属缺口仍在。副本哈希恢复为 True。 |
| DL-01 没有把替代候选承诺的尺寸与实得字节绑定到完成条目。 | 1066；R14-1/4/5 | D/source-selection.js:23–32,51；service.js:142,206；size-admission.js:12–16,23–29；panel.js:4–15 | P/S 的范围未修此义务。实跑 1800×800 的 JPEG 完成，虽声明和原图规格均为 2000×900；TAP 为 `dl01-actual-variant.tap`。普通原图转码、防截断、最低规格相关测试继续通过。 |
| 发布页日期的输出边界与本地图库选档被人为合在一起；目录枚举与扫描编排也有各自的独立生产读者。 | 756/758–761 关联，R14-4/6；scanner 目录枚举及改名既有调用面 | W/repository.js:160–174／main.js:220／dpy/computation.js:14；L/scanner.js:12 与 renamer.js:19,153,293 | r9 基线已拆出 683 的准入页并集，属于该问题的根因修复（撤掉本地选档时 r8 candidate 5/0）。DPY 路径没有随着准入页并集拆出，实际 `DPY_READ` 表明撤文件选档只让 DPY 日期空缺，发布事实仍在。目录枚举的 renamer 调用独立于扫描写库，至少三个生产调用点。 |
| 申报缺候选逐文件、逐段依据；两份账目证据字段未使用同一实际表示。 | B06 全审核面；账目 721、726、735、736、738；R14-2 | P §0/§4 与候选 35 件差异；两账 `FIELD_DIFF` 8 格；扫描与 710 新行段见 §3 | P 记录层同步并未保持到现候选。实算路径差异、逐字段对照；去掉作者的「同源」「全覆盖」声明后，这些实测差异依然存在。 |
| 扫描版查询的两个最新规则和无调用注入形态。 | 721、726、735、736、738；R14-8 | versions.js:10–15,80–92；routes.js:16,24,31；scanner.js:28 | 两个查询都返回本探针 v2，但不是一份实现。无调用的覆盖参数、scanner 默认空函数从未参与任何生产接线。移去其中无调用形态不会改变合法调用；该点来自全部调用面枚举。 |
| r9 仅测试可见的生产域返回键已移除。 | 755/756 与 1066 相关公开面，Q3-6 | W/domain.js:58,68–71；D/domain.js:62–78 | 已处理 r9 指向的对象表面根因。原对象在红侧为 `true/0/2`、`true/0/1`；当前分别 `false/0/1` 和 `false/0/0`。补回业务继续由 order 消费，生产下载域仍有六个有效出口。 |

一审 r16 §8 的三组既有归因对照：

| 一审归因 | 二审独立结论 |
|---|---|
| 无键原图缺跨层归属已修根因 | **分歧**。确认正式下载和 r9 六格通过；真实首次扫描旧版发生反向归版，S 把错误传播到存储、读面和准入。 |
| 两个生产域测试键移除属于根因修复 | **一致**。两边对象级实跑与实际调用边吻合。 |
| 两份账目同源且变更都已申报 | **分歧**。实际字段差 8 格，P 的申报未覆盖 S 首扫路径的全部行段。 |

新增查出的 DL-01 实得尺寸及 DPY 消费边界分别入上表。对齐行的 2 处按一审 §8 原有三组计。

ROOTCAUSE_ALIGN: 分歧 2

| 清单条目 | 判定 |
|---|---|
| Q3-1、Q3-2、Q3-3、Q3-4、Q3-5、Q3-6 | PASS 6，六个定点历史反例均有 r9 红与当前绿 |
| R14-1 | FAIL，首扫版本与实际替代图规则未满足 |
| R14-2 | FAIL，P 申报与真实候选不同，两账证据 8 格不等 |
| R14-3 | PASS，列明的历史绿侧逐项复跑，r9 与 r8 指定反例重现 |
| R14-4 | FAIL，首扫进入下载/读面产生错判，DPY 依赖无关文件选档，替代候选完成未对账 |
| R14-5 | FAIL，首扫 Y 的下载准入和读取不同判，P 同时误读，DL-01 元数据与实得尺寸冲突 |
| R14-6 | FAIL，实际消费端破坏单一职责。其余三个子条及 20 KB 分项证据见 §6 |
| R14-7 | PASS，根因归并、删除自检及两级对照已记录 |
| R14-8 | FAIL，两套最新版查法、归版按名回退、无调用公开注入路径 |

候选起讫 826 件，SHA-256 `663fb40cac99f78aee1a2cfd8bf7e32abe1a36e624c6bcaef8295d364dabd995`，`DELTA []`。仓库写入限本报告，受控变异仅发生在授权临时目录，构建、产品全量测试、e2e、Playwright 和 git 写操作均未执行。

B06_M1_BUILD_REVIEW_SECOND_R10: PASS 8 / FAIL 6
