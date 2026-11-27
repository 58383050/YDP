# B06 M1 施工二审全量 r3

## §0 对象与指纹

候选 141 件，SHA-256 `bbbb5bb5bd99babb2f25c329e92fe33d5f135d5a276ecdfc7cf74271353099be`。既有资产 966 件，路径／长度／mtime 的 SHA-256 `f992ec8b2bb7244ab5e20c3ad50022234dc7a60680e933d9e016132dd2b4bdfb`。命令 `python -B D:/tmp/b06-second-r3/fingerprint.py start`。r2 与整改链用于定位复验点。


## §1 A1—A5

| 项 | 判定 | 证据定位 | 说明 |
|---|---|---|---|
| A1 | PASS | download/size-admission.js:33–51；transfer.js:43–45；runner.js:39–49 | 读取错误进入同一失败链，清理、释放、原任务重试。 |
| A2 | PASS | download/card-resolver.js:35,37,71,79；sources.mjs | 缺会话、429 停在 P，确认下架才取 Y。空页反例见 F3。 |
| A3 | FAIL | waterfall/repository.js:83–90,122–137；waterfall-model.js:78–81；waterfall/filter.js:21–28 | 等键共享接口状态，徽标与筛选未消费；历史键误标不同新版本。 |
| A4 | PASS | rows-b06-all.csv:32；fill.json 的 rows.738；WaterfallPage.vue:69,361 | 两账均待依赖 @B06-M2，点击消费空，588 的服务端回归绿。 |
| A5 | FAIL | download/service.js:150,184；card-resolver.js:10；repository.js:5；panel.js:2–4 | 旧死面已删；批量仍重复判，统一常量与解析器放在独立职责内。 |

**A1 原始输出**。 `node --test --test-timeout=10000 D:/tmp/b06-second-r3/read-retry.mjs`。

```text
A1_FAIL={"id":1,"status":"failed","attempts":1,"active":0,"queued":1,"temps":0,"final":false,"equal":false,"reads":1,"transfers":1,"events":["closed","ENOENT","discarded"]}
A1_RETRY={"id":1,"status":"completed","attempts":1,"active":0,"queued":0,"temps":0,"final":true,"equal":true,"reads":2,"transfers":2,"events":["closed","ENOENT","discarded","closed","committed"]}
NODE_EXIT=0
```

**A2 取源实测**。 `node --test D:/tmp/b06-second-r3/sources.mjs`。真实站点客户端接环回夹具。

```text
SOURCE={"mode":"no-session","hits":["client:P"],"url":null}
SOURCE={"mode":"http-429","hits":["client:P","fetch:P"],"url":null}
SOURCE={"mode":"confirmed","hits":["client:Y","fetch:Y"],"url":"https://yande.re/222.png"}
SOURCE={"mode":"empty-p","hits":["client:P","fetch:P","client:Y","fetch:Y"],"url":"https://yande.re/222.png"}
```

**A3 两卡实测**。 `node --test D:/tmp/b06-second-r3/shared-state.mjs`。本地实字节键 `df5eb8b8544127eb7473d9bc717cd1e7`；异键 `8d7c896f43fc451d75c450e160f8da04`。完整原始 JSON 在 `shared-state.tap.txt`。

| 夹具 | D 卡状态／路径／present／owned／badge | Y 卡状态／路径／present／owned／badge | Y 两筛选是否保留 |
|---|---|---|---|
| 两卡同键 | downloaded／artist/D_301 artist.png／1／1／downloaded | downloaded／null／null／null／null | true／true |
| 两卡异键 | downloaded／artist/D_301 artist.png／1／1／downloaded | not_downloaded／null／null／null／null | true／true |
| Y 先同键后改为异键 | downloaded／artist/D_301 artist.png／1／1／downloaded | downloaded／null／null／null／null | true／true |

**A5 前后命中**。前值为 r2 原始 `f5-unused.txt`／`f5-authority.txt`。后值执行 `rg -n 'activeCount|result\.written|written\s*:|function pageIndexOf|const ACTIVE|const RUNNING|Array.isArray\((card|input)\.items\)' src/server/download`，另扫测试调用。

| 待消除项 | r2 命中 | r3 实跑命中 |
|---|---|---|
| 装配层无调用 activeCount | domain.js:66 | domain 0；service :193、runner :63 保留，由执行测试消费 |
| 已提交结果兼容分支 | runner.js:35 result.written | 生产 0；719 测试 :64 仍断言 undefined |
| 页键解释 | card-resolver.js:9、service.js:15，域内 2 定义 | card-resolver.js:10–12 一定义；service :14,22,123 消费。域外仍见 waterfall/repository.js:124、sort-key.js:46、preview/hd.js:110 |
| 在办状态 | panel.js:2、repository.js:4，2 处字面集合 | repository.js:5 一处字面集合，:6 生成 SQL；panel.js:2,4 消费 |
| 批量形态 | admission.js:17、service.js:153,187，3 处 | service.js:150,184，2 处；同一批量 POST 命中两处 |

前后全量命中存 `D:/tmp/b06-second-r3/a5-hits.txt` 和 r2 对应原始文件。


## §2 F1—F6

`node --test --test-timeout=15000 D:/tmp/b06-second-r3/behavior.mjs` 实跑 11 pass／0 fail，下面为输出片段。F3、F6 另引用 §1 专项。

| 根因 | 判定 | 证据定位 | 实测 |
|---|---|---|---|
| F1 准入 | PASS | download/routes.js:7–12；service.js:116–145,182–185 | F1_UNKNOWN=400/查卡1/取件0/任务0；F1_BATCH=400/任务0；合法卡 200，用服务端 909 路径。 |
| F2 站点身份 | PASS | waterfall/repository.js:58–78,124–137；download/redownload.js:6–8 | F2_SITES：D 先 downloaded 后 deleted，Y 一直 not_downloaded，重下只发 D 的 workId 1。 |
| F3 生命周期 | FAIL | download/card-resolver.js:38–39,77–81；DOMAIN_LOCKED.json#1、GM_F03.json#2/#5 | 已知失败可重试；P 仍 available 的空页响应直接换 Y。见 SOURCE empty-p。 |
| F4 终止重扫 | PASS | crawl/engine.js:122–163,229–239；download/runner.js:29–37 | F4_CRAWL 四种晚到均 calls=1、failed_terminal，重扫 done；F4_DOWNLOAD aborted/零文件/零槽。 |
| F5 结构权威 | FAIL | §1 A5 前后命中；§3 共灭 | 读写已拆，Referer 和 URL 后缀单点，仍有双判及导出职责错位。 |
| F6 内容键 | FAIL | download/card-resolver.js:46–59；service.js:158–166；§1 A3 | 原摘要贯通、去重、不同字节版本清键。实际卡片状态共享仍有断点。 |

F3 其余实跑。 `F3_LENGTH` 无 Content-Length，2991/5982 B；截断及尺寸不符各 failed／active 0／files []，记录顺序 closed→verify→拒绝→discarded。第三次 completed／saved 5982／equalBytes=true。null、空串、NaN 保持原图流式，已知小版走 JPEG。尺寸与完整性各只有 `size-admission.js:12,18` 一处判定。

F6 `F6_KEYS` 原版任务 id 1、`ff7fcc4c79ba85e63cb6c5d6ee797fca`；跨作品同键沿用 id 1、task_exists；JPEG 变体 key=null；图库等键实际字节返回 local_complete、任务 0。


## §3 结构与最高要求

工厂的全部源码调用见 `call-sites.txt`（219 命中）；瀑布流返回面另见 `waterfall-call-sites.txt`。快照命令 `node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-second-r3/contract.json` → `modules=288 seq=71/36 missing=0 state=2`。以实际调用判定。

| 模块 | 依赖接口与调用者 | 单一职责：移去问题，哪些输出一起失效 | 组合 | 状态 |
|---|---|---|---|---|
| download/admission.js | PASS。:16 → service :167；公开 naming/source-of | PASS。去建项准入，批准单位与拒因共灭 | PASS，函数 | PASS，无 |
| download/card-resolver.js | PASS。:26 → domain :43；:10 → 内部 :38、service :22,123 | FAIL。去卡片取源，进程内受理仍需 :10 校验页键 | PASS，注入 | PASS，无 |
| download/domain.js | PASS。:15 → wiring/download-domain :15；:62–73 返回给 HTTP、主进程、库；stop 供 P 集成 :107 | PASS。去下载生产装配，所有默认端口共灭 | PASS，组合根 | PASS，闭包依赖和 epoch |
| download/headers.js | PASS。:6 → wiring/download-domain :23；调用平台公开头工厂 | PASS。去下载取件头，唯一适配结果消失 | PASS，注入 | PASS，无 |
| download/naming.js | PASS。:12 → admission :30、service :125；:23 → service :163；:35 → service :120、source-selection :46–55 | PASS。去正式落盘命名，站点文件名、保留与替换后缀共灭 | PASS，函数 | PASS，局部 |
| download/panel.js | PASS。:20 → read-model :8；消费 :2 的公开冻结集合 | PASS。去当次进度投影，运行项、历史、角标与展开元数据共灭 | PASS，函数 | PASS，Set 只 has |
| download/read-model.js | PASS。:5 → domain :38、fixture；panel/history → routes :18,23 | PASS。去下载记录的读面，两种查询共灭 | PASS，工厂 | PASS，实例只读 |
| download/redownload.js | PASS。:4 → domain :69；main :188 → library/routes :61 | PASS。去缺图路径找回卡片并重下，唯一输出消失 | PASS，注入 | PASS，无 |
| download/repository.js | PASS。:8 → domain :37 与夹具；service 建项/去重/终止，runner 认领/结算/重试/恢复，read-model 列表/历史；:5 → panel :2 | FAIL。去任务表持久化，面板对任务值的在办分类仍有效 | PASS，工厂 | PASS，冻结分类、实例数据库 |
| download/routes.js | PASS。:4 → http/routes :115 与 HTTP 用例；只调用装配面 | PASS。去下载 HTTP 协议，POST、两 GET 共灭 | PASS，注入 | PASS，无 |
| download/runner.js | PASS。:2 → service :91；start/stop/wake/activeCount 均经 service | PASS。去队列执行，启停、唤醒与槽位计数共灭 | PASS，工厂 | PASS，active/started 实例闭包 |
| download/service.js | PASS。:43 → domain :39 与下载用例；requestCard/启停/终止经装配，request/activeCount 有直接测试 | PASS。去下载写链，受理、执行和中止同失效，独立读取仍可用 | PASS，注入 | PASS，FS 错误集只 has |
| download/size-admission.js | PASS。:26,33 → domain :54,56 与尺寸用例 | PASS。去实得原图校验，两输入形态的结果共灭 | PASS，函数 | PASS，调用独占流和 Promise |
| download/source-of.js | PASS。:3 → admission :27、service :38,119、headers :8 | PASS。去下载 URL 站点身份，唯一分类消失 | PASS，函数 | PASS，调用局部 |
| download/source-selection.js | PASS。:35 → service :152；:6 → 内部 :48 和 1066 单测 | PASS。去正式版本选择，政策阈值和选版输出共灭 | PASS，函数 | PASS，排除集合只 has |
| download/transfer.js | PASS。:9 → domain :50、集成流式用例；使用公开 httpGet/httpStream 及注入 sink | PASS。去正式取件，两形态字节结果共灭 | PASS，注入 | PASS，超时常量、sink 逐任务 |
| download/writer.js | PASS。:18 → service :99，:30 → domain :54 附近与流式用例 | PASS。去原字节落盘，缓冲写、staging、提交和清理共灭 | PASS，函数与工厂 | PASS，计数／哈希为实例闭包 |
| waterfall/repository.js | PASS。:14 → waterfall/domain :22；:275 返回面见下表；读平台、库、抓取的公开方法 | PASS。去瀑布流作品事实投影，卡片、页身份、日期、补回证据与定位投影共灭 | PASS，工厂 | PASS，集合皆局部 |

| 瀑布流返回值 :275 | 生产调用者 |
|---|---|
| previewFacts / revealTarget | http/routes.js:63 / waterfall/view.js:68 |
| cardsOf | waterfall/order.js:23、download/domain.js:29,70、wiring/similarity.js:56、本文件 :262 |
| pagesOf / postedAtOf | main.js:220,221 → dpy/computation.js 的注入查询 |
| postedAtOfSource / recoveryOf | waterfall/order.js:30；后者经 waterfall/domain.js:35 |
| admittedPagesOf | wiring/similarity.js:42 → 相似域准入 |

`rg -n '\bextends\b' src/server/download src/server/waterfall/repository.js` 退出 1、零命中。快照登记主进程 :52 与无关的 artist-focus.js:4；审核模块没有模块级写态。主组合根逐槽如下。

| 持有者 | 声明／写入 | 读取 |
|---|---|---|
| library | main.js:67,182 | :82,194,230,317,355 |
| authorization | main.js:56,155 | :60,132,168,269,310,363,367 |
| recordFetcher | main.js:109,142 | :159,173,309 |
| portObserver | main.js:117,263 | :119,326,365 |
| platformClients | main.js:95,103 | :97,105 |

`main.js:192` 的 download 为常量，:188,343,357 消费。Referer 由 download/headers.js:9 与 preview/hd.js:175 共用 platform/image-headers.js:3；URL 后缀唯一解析 download/naming.js:35。执行和查询独立装配于 domain.js:37–68。

| 最高要求 | 判定 | 证据 |
|---|---|---|
| 功能完整 | FAIL | §1–2，726 状态未贯通；1066 空页越过确认门。 |
| 模块化 | FAIL | 两个新增导出共灭不成立；接口、组合、状态和体积通过。 |
| 禁止补丁套补丁 | FAIL | 下载状态在 repository.js:137、waterfall-model.js:78–81、filter.js:21–28 分别判。 |
| 禁止无意义判定 | FAIL | service.js:184 已识别批量，:150 再判；旧死面清除。 |
| 修改空间 | FAIL | 同下载状态有不一致的真实消费结果；§1 A3 实测。 |


## §4 账目逐行

命令 `python -B D:/tmp/b06-second-r3/ledger.py`。输出 `KEYS 36 36 36 ONLY_CSV [] ONLY_FILL []`、`ANCHORS 104 FIELD_MISMATCHES 0 []`。每键核 id/loc/status/depends/test↔ev。28 已实现、8 待依赖。表中 D＝download/，W＝waterfall/，路径相对 src/server。完整原行及证据文件在 `ledger.tsv`。状态指账面，判定指 M1 应交段，`待` 均指 `@B06-M2`。

| CSV 行／seq | loc → 当前片段 | 状态／判定 |
|---|---|---|
| 2／708 | D/admission.js:19 `explicitClick !== true`；D/service.js:116 `resolveCardUnit(card)`；D/routes.js:10 `service.requestCard(body ?? {})` | 待；锚成立，PASS（F1） |
| 3／709 | D/admission.js:45 `workId: input.workId`；D/service.js:169 `const task = repo.createTask` | 已实现；成立，PASS（709） |
| 4／710 | D/service.js:80 `fileComplete(root, unit.targetRelPath)`；D/admission.js:40 `reason: 'local_complete'` | 已实现；成立，PASS（710） |
| 5／711 | D/service.js:123 `pageIndexOf(card.pageKey) ?? 0`；D/repository.js:29 `artist_id, work_id, page_index` | 已实现；成立，PASS（711、708 HTTP p2） |
| 6／712 | D/service.js:150 `Array.isArray(input.items)`；D/routes.js:8 `/api/download/request` | 已实现；成立，PASS（F1_BATCH）；结构见 A5 |
| 7／713 | D/runner.js:18 `active < concurrency`；D/service.js:53 `concurrency = 4` | 已实现；成立，PASS（713） |
| 8／714 | D/runner.js:40 `repo.recordFailure(task.id, clock())`；D/repository.js:87 `).changes > 0` | 已实现；成立，PASS（714、A1） |
| 9／715 | D/runner.js:56 `repo.resumeUnfinished`；D/repository.js:117 `SET status = 'pending', run_epoch = ?` | 已实现；成立，PASS（715） |
| 10／716 | D/writer.js:18 `writeOriginal({ root, relPath, bytes })`；D/admission.js:21 `input.convertTo != null` | 已实现；成立，PASS（716、F3_DONE） |
| 11／717 | D/panel.js:20 `buildPanel({ tasks, runEpoch })`；D/read-model.js:7 `panel()`；D/runner.js:40 `recordFailure` | 待；成立，PASS（717、A1） |
| 12／718 | D/panel.js:23 `status === 'completed' && task.run_epoch === runEpoch`；D/repository.js:127 `WHERE status = 'completed'` | 待；成立，PASS（718） |
| 13／719 | library/removal.js:20,21 `download.abortForArtist`、`crawl.abortForArtist`；crawl/engine.js:249 `function abortForArtist`；D/repository.js:109 `SET status = 'aborted'` | 已实现；成立，PASS（F4、719） |
| 14／720 | D/size-admission.js:13 `width < 1700 \|\| height < 770`；D/service.js:95 `verifyOriginal(result.bytes)`；D/runner.js:40 `recordFailure` | 已实现；成立，PASS（720、A1、F3_SMALL） |
| 15／721 | D/service.js:60 `stat.isFile() && stat.size > 0`，:80 `fileComplete` | 已实现；成立，PASS（721） |
| 16／722 | D/service.js:80 `if (fileComplete(…)) return true` | 已实现；成立，PASS（722） |
| 17／723 | D/repository.js:57 `findActive`；D/service.js:166 `reason: 'task_exists'` | 已实现；成立，PASS（723） |
| 18／724 | D/panel.js:20 `buildPanel`；D/read-model.js:7 `panel()`；D/routes.js:17 `/api/download/panel` | 待；成立，PASS（724） |
| 19／725 | D/runner.js:40 `recordFailure`；D/routes.js:4 `createDownloadRoutes` | 已实现；成立，PASS（725、A1） |
| 20／726 | D/service.js:86 `fileContentKey(…) === unit.contentKey`；D/writer.js:18 `writeOriginal`；library/repository.js:70 `upsertFile(…contentKey…)`；library/scanner.js:52 `contentKeyOfFile`；db/migrations/022_local_file_content_key.sql:2 `ADD COLUMN content_key` | 已实现；锚成立于摘要和准入，整行 FAIL（A3） |
| 21／727 | D/routes.js:4 `createDownloadRoutes`；W/filter.js:21 `excludeDownloaded`、:35 `downloadFilterOf`、:55 `applyBoundary` | 已实现；成立，PASS（727 禁独立单图忽略） |
| 22／728 | D/repository.js:57 `findActive(…contentKey…)`；db/migrations/023_download_task_content_key.sql:2 `ADD COLUMN content_key` | 已实现；成立，PASS（728、F6_KEYS 去重） |
| 23／729 | D/runner.js:56 `resumeUnfinished`；D/repository.js:117 `SET status = 'pending'`；main.js:357 `download.start()` | 已实现；成立，PASS（729） |
| 24／730 | D/writer.js:18 `writeOriginal`；D/repository.js:117 `SET status = 'pending'`；续证 D/transfer.js:24–28、D/writer.js:33 | 已实现；成立，PASS（730，从头不续传） |
| 25／731 | D/runner.js:40 `recordFailure`；D/repository.js:84 `status = 'failed', attempts = attempts + 1` | 已实现；成立，PASS（731） |
| 26／732 | D/service.js:176 `runner.wake()`；D/read-model.js:7 `panel()`；D/runner.js:18 `active < concurrency` | 待；成立，PASS（732） |
| 27／733 | D/panel.js:21 `RUNNING.has(task.status)`、:23 `task.run_epoch === runEpoch`；D/repository.js:127 `WHERE status = 'completed'`；D/read-model.js:10 `history()` | 待；成立，PASS（733） |
| 28／734 | D/repository.js:54 `status = 'pending' ORDER BY id LIMIT 1`；D/runner.js:18 `while (active < concurrency)`，:40 `recordFailure` | 已实现；成立，PASS（734、A1） |
| 29／735 | D/service.js:80 `fileComplete`、:84 `file.contentKey !== unit.contentKey`；D/admission.js:40 `reason: 'local_complete'` | 已实现；成立，PASS（735） |
| 30／736 | W/repository.js:124 `const pageIndex`，:58 `platformWorkOf`；library/download-state.js:5 `file.present === 0` | 已实现；成立，PASS（736、F2，逐卡与异站隔离） |
| 31／737 | D/routes.js:4 `createDownloadRoutes`；D/runner.js:56 `resumeUnfinished`、:40 `recordFailure`；D/service.js:80 `fileComplete` | 已实现；成立，PASS（737、A1） |
| 32／738 | library/presence.js:23 `isFile(fsOps, path.join(root, f.rel_path))`；library/routes.js:54 `/api/library/redownload`；D/redownload.js:8 `requestCard`；W/repository.js:58 `platformWorkOf` | 待；成立，PASS（738、588，A4） |
| 33／739 | D/repository.js:117 `SET status = 'pending', run_epoch = ?`；D/panel.js:23 `task.run_epoch === runEpoch`；D/read-model.js:10 `history()`；main.js:357 `download.start()` | 待；成立，PASS（739） |
| 34／1030 | D/naming.js:14 `String(sourcePid)`；:16 P 带页；:17 Y 单号；:18 D_；D/service.js:163 `withExtension` | 已实现；成立，PASS（1030、708） |
| 35／1031 | D/runner.js:40 `recordFailure`；D/repository.js:87 `).changes > 0`；D/service.js:80 `fileComplete` | 已实现；成立，PASS（1031、A1） |
| 36／1066 | D/source-selection.js:51 `sameSizeSmaller`；D/service.js:152 `selectDownloadVersion`；D/transfer.js:22 `openSink(task)`；D/writer.js:30 `createOriginalSink`；platform/http-get.js:103 `httpStream`；D/size-admission.js:33 `assertOriginalFileAdmission` | 已实现；锚成立，整行 FAIL（F3 空页换源） |
| 37／1070 | D/repository.js:117 `SET status = 'pending'`；D/runner.js:56 `resumeUnfinished`；D/routes.js:4 `createDownloadRoutes` | 已实现；成立，PASS（1070、A1） |

无失效文件或越界 loc。714、1031 的 :87 是状态写入返回行，具体 SQL 在 :84；736 的 :124 是页解析，下载状态出料在 :137。726 应交证据需覆盖实际状态消费者，不能只用当前已列的同内容跳过用例。


## §5 Gate

| 命令 | 末行／结果 |
|---|---|
| `$f=@(rg --files tests/unit/download tests/integration/download tests/unit/waterfall -g '*.test.js'); node --test --test-reporter=tap --test-concurrency=4 --test-timeout=120000 @f` | 95 文件；`tests 227 / pass 227 / fail 0 / skipped 0` |
| `node --test --test-reporter=tap --test-concurrency=4 --test-timeout=120000` | `tests 1618 / pass 1617 / fail 0 / skipped 1`；跳过端口环境检查 |
| 受控 12 后缀扫描 `src,tests`，比较 `Length -gt 20000` | `CODE_FILES=748 CODE_COUNT=0`；最大 19992 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `PASS BATCH-TABLE B06`，T1—T7 均过，36 键 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1326` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY` |

全量 TAP 尾段与定向 TAP 均在 `D:/tmp/b06-second-r3/`。全量末行 `# duration_ms 67674.2144`。


## §6 阻断与观察

### 阻断

| 编号 | 判定 | 复现证据 |
|---|---|---|
| B1／1066 | FAIL。Pixiv 空响应未确认下架，正式取源已转 Y。 | `node --test D:/tmp/b06-second-r3/sources.mjs`，§1 `empty-p` 原始序列；card-resolver.js:39,77–81。 |
| B2／726 | FAIL。同内容 Y 卡下载徽标缺失，筛选仍将其视为未下载；历史同键也误标新版本。 | `node --test D:/tmp/b06-second-r3/shared-state.mjs`，§1 三组字段；`rg -n '\bdownloadState\b' src` 仅 waterfall/repository.js:137 产出。 |
| B3／A5 | FAIL。双重批量判定仍在；页解析器与仓储分类依旧各有独立消费者。 | §1 A5 的 rg 实际原始行；service.js:150,184；§3 两模块共灭问答。 |

### 观察

- CSV 所列 46 个证据文件全部纳入定向命令。714、736、1031 的前置或尾句锚点，见 §4 对应判据。
- r2 候选清单对照 `python -B D:/tmp/b06-second-r3/delta.py`。9 件变更及 3 件新增的受控代码 `CHANGED_CODE_OVER_LIMIT=0`，最大 waterfall/repository.js 14557 B。
- `python -B D:/tmp/b06-second-r3/fingerprint.py end` → `assets delta []`、`candidate delta []`。既有资产 966 件，起讫哈希与路径／mtime 一致，未被再次写入；候选 141 件无漂移。
- 统计沿用 r2 的 36 个 seq。34 条 M1 段成立，726、1066 两条失败，B3 单独阻断结构闸。**B06 M1 未具备收口条件。**

B06_M1_BUILD_REVIEW_SECOND: PASS 34 / FAIL 2
