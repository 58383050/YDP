# B06 M1 施工二审全量 r2

## §0 对象、指纹与资产

- 候选范围包括下载域、下载 unit/integration、组合根及抓取终止、瀑布流和账目相关入口。文件长度与 SHA-256 见 `D:/tmp/b06-second-r2/candidate-start.tsv`。
- 既有审核资产起始清单覆盖 91 件，SHA-256 `F4C087F72EB12C28F9B67ED7E41FDF0E6243721676FFB733A7FBDBC3DE529E79`。取证目录 `D:/tmp/b06-second-r2/`。
- r1 和 fix-f/fix-g 仅用于索引旧反例。账目判据取当前源码与测试。36 行账目逐行判断其 M1 段；M2 待依赖另列。
- 候选清单 83 件，SHA-256 "FD86C44BF6C50C49ED847CE5B38C504C026296DB8F241FC2F0D313C62DA68F7E"。


## §1 F1—F2 准入与站点身份

**F1 闭合。** `node --test --test-timeout=15000 D:/tmp/b06-second-r2/behavior.mjs`（本节及 §2–3 共 11 pass / 0 fail）。`routes.js:7–12 → service.js:120–149,185–188 → card-resolver.js:61–65`。真实环回 HTTP 进入下载路由和 SQLite 仓储。
- `F1_UNKNOWN={"status":400,"body":{"error":"card_source_unavailable"},"lookups":[[123456,null]],"adapters":[],"transfers":0,"tasks":0,"files":0}`
- `F1_BATCH={"status":400,"body":{"error":"batch_not_supported"},"lookups":[[123456,null]],"adapters":[],"transfers":0,"tasks":0,"files":0}`，没有追加查卡。
- 已知卡携带错误画师、URL 和目标路径后，`F1_VALID` 得 200、真实查卡 [1,null]、站点调用 [Y,id:909]、任务 1、画师 1、`https://yande.re/909.png`、`fixture/909 fixture.png`。执行器未启动，文件仍为 0。

**F2 闭合。** 瀑布流 `repository.js:58–85,97–125` 的匹配保留来源，`download/redownload.js:4–8` 用真实卡片路径回查。相同平台号 910 分属 D/Y 两卡。实测：
`F2_SITES={"present":{"D":["downloaded","artist/D_910 artist.jpg"],"Y":["not_downloaded",null]},"missing":{"D":["deleted","artist/D_910 artist.jpg"],"Y":["not_downloaded",null]},"workIds":{"D":1,"Y":2},"calls":[{"workId":1,"pageKey":null}]}`。


## §2 F3 传输生命周期

**F3 上轮所列截断、校验拒绝、429/503 和大小缺失反例均闭合。** 命令见 §1，输出 `D:/tmp/b06-second-r2/behavior.tap.txt`。环回 HTTP 不发 Content-Length，经生产 `httpStream`、实际 sink、sharp 和 SQLite runner。

| 复核项 | 实际证据 |
|---|---|
| 截断终态 | `F3_LENGTH={"contentLength":null,"bytes":2991,"full":5982,"status":200,"metadata":1700}`。 `F3_CUT` 为 failed、attempts 1、active 0、queued 1、files []。 |
| 判定点 | `size-admission.js:12–43` 两输入形态都调用唯一的 `decodeFully` 与 `assertDimensions`。文件及 buffer 对 1699×770 均拒绝。 |
| 关闭顺序 | `F3_CUT` 顺序 [closed,verify,download_integrity_rejected,discarded]，`F3_SMALL` 第二次顺序 [closed,verify,download_size_rejected_1699x770,discarded]。实际对应 `transfer.js:33–45`。 |
| 清理与释放 | 两次拒绝均 active 0、files []、queued 1，包括真实临时文件与正式文件清点。 `writer.js:89–96`、`runner.js:39–49`。 |
| 重试链 | `F3_SMALL` 同任务 failed/attempts 2，`F3_DONE` 同任务 completed/attempts 2、active 0、queued 0、saved 5982、equalBytes true。第三次验证后才提交。 |
| 临时故障不换源 | `F3_SOURCE` 给出 429→hits [P]/url null，503→[P]/null，确认无效→[Y]/Y 原图。 `card-resolver.js:33–40,68–89`。 |
| 未知体积 | `F3_VARIANT` 中 null、空串、NaN 均原 PNG/stream=true。已知 10000000 B 同尺寸才选 JPEG/stream=false。 `source-selection.js:12–31,44–55`。 |


## §3 F4 与 F6 终止、重扫及内容键

**F4 上轮反例闭合。** 命令见 §1。抓取普通与重扫各跑晚成功、晚失败。四个 `F4_CRAWL` 均 calls=1，tasks=["failed_terminal"]。普通 rescans=[]，重扫 rescans=["done"] 且各中止 1 个重扫队项。任务守卫 `crawl/engine.js:122–163`，重扫守卫 `:229–239`。正式图片取件中止后再放行有效流，`F4_DOWNLOAD={"result":{"aborted":1},"status":"aborted","active":0,"queued":0,"files":[],"library":0}`。提交前由 `runner.js:29–37` 复核任务状态，失败写点受 `repository.js:80–111` 状态约束。

**F6 的内容键传递已闭合。** 环回 Moebooru 客户端返回真实适配器输入形态。取件候选由 `card-resolver.js:43–56,79–86` 进入 `service.js:135–147,155–172`，再到 `repository.js:12–42,55–71`。实测 `F6_KEYS` hits=[41,42,43,44]，原图任务 id=1，`content_key=ff7fcc4c79ba85e63cb6c5d6ee797fca`、URL `https://yande.re/41.png`。跨作品 42 返回同 id、task_exists。43 的 JPEG 小版 key=null。44 命中图库 D 图真实摘要，local_complete、created=false、0 新任务。


## §4 F5、结构四子条与最高要求

**F5 未完全闭合。** 执行和读取拆开，取件头与 URL 扩展名各统一，下载装配改用常量。仍有无调用装配面、无产出方兼容分支，以及重复的任务在办分类和页键解释。

- 读写边界 `domain.js:37–71` 分装 service 和 read-model，`routes.js:10,18,23` 分别消费。移去面板与历史，受理／终止／执行可独立运行。移去执行，既有记录仍可由读模型查询。
- `main.js:192` 是 `const download`，读者为 :188 两个库域回调、:343 HTTP 装配和 :357 启动。快照中 `main.js:52` 持有者声明与赋值和调用吻合。library :67,182，读 :82,194,230,317,355；authorization :56,155，读 :60,132,168,269,310,363,367；recordFetcher :109,142，读 :159,173,309；portObserver :117,263，读 :119,326,365；platformClients :95 单 Map，在 :97,103,105 查写读。
- `rg -n 'DOWNLOAD_STATES|activeCount|result\.written|written\s*:' src tests` 的相关命中见 `public-and-return.txt`。旧 DOWNLOAD_STATES 零命中。三处 activeCount 封装中，service 有直接执行测试读者，runner 有 service 读者，**domain.js:66 没有任何实际读者**。domain.stop 有 `1066-pixiv-unknown-size.test.js:107` 消费。runner.js:35 的 `result.written` 无任何生产者，实际 transfer 在 :37–41 返回 staged、:52 返回 bytes，719 用例 :64 反而明断 written 为 undefined。
- 取件头由 `download/headers.js:6–9`、`preview/hd.js:175` 共用 `platform/image-headers.js:3–5`。URL 取后缀仅 `download/naming.js:35–43`，service :124 与 source-selection :46,49,53,55 消费。路径后缀校验和改名处理的是本地路径。
- 同一 `p<n>` 解释在 `card-resolver.js:9–11` 和 `service.js:15–17` 重复。前者选取站点页，后者构造任务和文件名。任务在办三态在 `repository.js:4,58–62,113–116` 和 `panel.js:2,19` 重复，分别决定可复用任务与进度展示，改同一状态规则会让两面分歧。批量判定同在 `admission.js:17`、`service.js:153,187`，后者已在生产 requestCard 通路拦截，纯准入的分支在该通路不可达。

### 四子条逐模块

`node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-second-r2/contract.json` 实得 `SNAPSHOT modules=288 seq=71/36 missing=0 state=2`。用索引打开每个导出后核真实调用，源码及测试命中见 `edges-index.txt`（207 行）。`rg -n '\bextends\b' src/server/download` 退出 1、零命中。表中「无」是无模块级运行时可变状态，实例闭包另写明。

| 模块 | 接口依赖，调用者及判定 | 单一职责，移去问题后的输出 | 组合优先 | 状态纪律 |
|---|---|---|---|---|
| admission.js | PASS。:16 由 service :170 与准入测试读取，消费 naming :12、source-of :3。 | PASS。移去单图建任务准入，拒因与批准单位共同失效。 | PASS，函数 | PASS，无 |
| card-resolver.js | PASS。:25 由 domain :43、卡片接线用例调用；只用排序／故障分类导出及注入查卡、客户端、会话。 | PASS。移去卡片到正式来源的解析，URL、站点号、画师、版本、摘要一起失效。缺会话换源属于结果错误。 | PASS，注入 | PASS，无 |
| domain.js | PASS。:15 仅 wiring/download-domain :15 装配；requestCard／panel／history 去 HTTP，start 去 main :357，abort／redownload 去库域，stop 去 P 集成测试。activeCount 零读者另按要求 4 判。 | PASS。移去正式下载的生产装配，整套默认依赖下的端口都失效，各工厂仍可单测。 | PASS，组合根 | PASS，repo、service、runEpoch 均为实例常量 |
| headers.js | PASS。:6 由 wiring/download-domain :23 注入；使用平台头和 URL 来源公开函数。 | PASS。移去正式取件头适配，task 到请求头的唯一输出失效。 | PASS，注入 | PASS，无 |
| naming.js | PASS。:12 被 admission :29 与 service :128 消费，:23 被 service :166 消费，:35 被 service :124 与 source-selection :46,49,53,55 消费。 | PASS。移去下载文件名带真实扩展名的规则，分站命名、后缀解析和替换三输出同时失去下载调用用途。站点识别已独立。 | PASS，函数 | PASS，无 |
| panel.js | PASS。:18 由 read-model :8 读取仓储返回的任务字段。 | PASS。移去本次运行进度投影，运行项、当次完成、角标、可展开元数据共同失效。 | PASS，函数 | PASS，RUNNING 只读 `.has` |
| read-model.js | PASS。:5 由 domain :38、下载 fixture 调用，向路由提供 panel/history。读取 repo.listTasks／listHistory 与 buildPanel。 | PASS。移去下载记录对外读面，当前进度和持久历史查询一起失效。 | PASS，工厂 | PASS，闭包仅依赖与 epoch |
| redownload.js | PASS。:4 由 domain :70 装配，main :188 转 library/routes :61；只读 cardsOf 返回并发 requestCard。 | PASS。移去缺图路径回查并发起重下，唯一输出失效。 | PASS，注入 | PASS，无 |
| repository.js | PASS。:6 由 domain :37、下载夹具创建。service 调 findActive/createTask/abortForArtist，runner 调 nextPending/markRunning/getTask/complete/recordFailure/retry/resumeUnfinished，read-model 调 listTasks/listHistory。 | PASS。移去任务表持久化，建项、认领、失败、终止、恢复、查历史等全部失效。 | PASS，工厂 | PASS，SQL 常量与 DB 句柄，持久数据经方法访问 |
| routes.js | PASS。:4 由 http/routes :115、路由测试调用；绑定 requestCard／panel／history 三签名。 | PASS。移去下载 HTTP 协议，三条路由一起失效。 | PASS，注入 | PASS，无 |
| runner.js | PASS。:2 由 service :95 注入，service :179,194–196 消费 wake/start/stop/activeCount。 | PASS。移去队列执行，启动、停机、唤醒、槽位查询共灭。written 无产出方另按要求 4 判。 | PASS，工厂 | PASS，active/started 是实例闭包，读写 :16–24,46–63 |
| service.js | PASS。:47 由 domain :39 与夹具调用；:191–200 返回面经装配消费。进程内 request 有测试消费；生产同一函数由 requestCard 调入。 | PASS。移去下载写链，受理、启停、计数、画师终止共同失效，读面可另行访问。 | PASS，注入 | PASS，错误码 Set 实例私有，只读 |
| size-admission.js | PASS。:26 和 :33 由 domain :54,56 及尺寸/流式测试注入。 | PASS。移去实际原图完整性和尺寸准入，两输入形态的结果一并失效。 | PASS，函数 | PASS，每次调用独占 sharp／读流 |
| source-of.js | PASS。:3 由 admission :26、service :42,123、headers :8 读取。 | PASS。移去正式取件 URL 的站点分类，唯一输出失效。 | PASS，函数 | PASS，host 调用局部 |
| source-selection.js | PASS。:35 由 service :155 调用，:6 阈值供内部决策并由 1066 用例直接读取。 | PASS。移去站点静态版本选择，阈值与选定版本输出一起失效。 | PASS，函数 | PASS，排除集合只 `.has`，best 调用局部 |
| transfer.js | PASS。:9 由 domain :49、流式测试装配；平台 httpGet/httpStream 与 sink 契约下行。 | PASS。移去正式原图传输，缓冲字节和待提交流式结果一并失效。 | PASS，注入 | PASS，超时常量，sink 单任务 |
| writer.js | PASS。:18 由 service :103 调用，:30 由 domain :53、集成和流式用例调用。 | PASS。移去正式下载原字节落盘，缓冲写、分块 staging、提交/清理的文件输出共同失效。 | PASS，函数／工厂 | PASS，size/committed 与哈希为 sink 实例闭包 |

**五项结论。**

1. **功能完整 FAIL。** 原准入、站点隔离、终止和任务内容键反例关闭。流式异常、1066 选源、726 状态共享及 738 当前账目责任段仍有可重放缺口，见 §5、§7。
2. **模块化 PASS。** 17 个模块逐项结果如上，方向单一，读写分开，领域可脱离 UI 运行。快照没有下载域模块级写态；组合根登记吻合，无 extends，体积 0 超限。
3. **禁止补丁套补丁 FAIL。** 流式生产者已只返回待提交结果，但 runner 仍保留旧已提交结果兼容分支。文件失败还有一条绕过正常失败回执的事件路径。
4. **禁止给不存在的东西加判定、校验 FAIL。** domain.activeCount 无读者，runner 的 `result.written` 无生产者。守卫实跑 `PASS ZERO-READER` 未覆盖这两条返回面。
5. **修改空间 FAIL。** 取件头与 URL 扩展名已单点。页键解释与在办状态集合仍各记两份，改变规则需同步修改。


## §5 账目核对

`python -B D:/tmp/b06-second-r2/ledger.py` 逐项读取当前文件实际行。结果 `KEYS 36 36 36 ONLY_CSV [] ONLY_FILL []`、`ANCHORS 103`。CSV 与 fill 的 36 条 id、loc、status、depends 全相等，状态分布 29 已实现／7 待依赖，后者为 708、717、718、724、732、733、739，均 `@B06-M2`。证据字段有一处文本差异，fill 的 738 多列 `588-redownload-triggers.test.js`，两用例均在 §6 定向回归内。CSV SHA-256 `92C7F513B82D961007115E4F8681CED44B4391EBC548C1969DD39B2312D7EEC5`，fill SHA-256 `AE4BFD0C42057F0F8B938C28448834A643E937362738B89C461DB3CACF48F9AD`。

逐行按原件 GM_F08 #1–32、GENERAL_LOCKED #2–3、DOMAIN_LOCKED #1/#5 对义务。下表 `d/` 是 `src/server/download/`，其余相对 `src/server/`。短代码按锚点原行裁切，完整 103 条及各自用例命令入口在 `ledger.tsv`。最后一列判 M1 应交段，待依赖的已分派 UI 段单独标出。复用的失败证据编号见 §7。

| CSV 行／seq | loc → 本行代码片段 | loc 判定及 M1 义务 |
|---|---|---|
| 2／708 | d/admission.js:18 `input.explicitClick !== true`；d/service.js:188 `request(await resolveCardUnit(card))`；d/routes.js:10 `service.requestCard(body ?? {})` | 成立，PASS。环回 F1 拒不明卡，仅解析有效目标。UI 点击接线待 M2。 |
| 3／709 | d/admission.js:42 `unit: {`；d/service.js:154 `const unit = validate(input)` | :42 成立，:154 不成立为单成员证据，只校验。实际 d/service.js:172–180 单次建一任务；709 单簇用例绿，M1 PASS。 |
| 4／710 | d/service.js:84 `fileComplete(root, unit.targetRelPath)`；d/admission.js:39 `reason: 'local_complete'` | 成立，PASS。710 目标文件跳过，F6 异路径同摘要也拒绝建任务。 |
| 5／711 | d/service.js:126 `pageIndexOf(card.pageKey)`；d/repository.js:12 `createTask({` | 成立，PASS。711 独立页任务，708 HTTP p2 另有正证。 |
| 6／712 | d/admission.js:17 `Array.isArray(input.items)`；d/routes.js:8 `path: '/api/download/request'` | 路由成立，admission :17 不成立为生产拦截锚。更早的 d/service.js:187→:153 先返回，F1_BATCH 实测 400／0 任务。M1 PASS。 |
| 7／713 | d/runner.js:18 `while (active < concurrency)`；d/service.js:57 `concurrency = 4` | 成立，PASS。713 用例同时两独立槽。 |
| 8／714 | d/runner.js:40 `repo.recordFailure(task.id, clock())`；d/repository.js:87 `retry(id, now)` | 锚成立。M1 FAIL，A1 的读流错误跳过这条失败重试，714 普通拒绝用例仍绿。 |
| 9／715 | d/runner.js:56 `repo.resumeUnfinished(clock(), runEpoch)`；d/repository.js:113 `resumeUnfinished(now, runEpoch)` | 成立，PASS。715 重启自动恢复，生产 main.js:357 启动。 |
| 10／716 | d/writer.js:18 `writeOriginal({ root, relPath, bytes })`；d/admission.js:20 `input.convertTo != null` | 成立，PASS。716 原格式与 §2 全量字节相等。 |
| 11／717 | d/panel.js:18 `buildPanel({ tasks, runEpoch })`；d/read-model.js:7 `panel()`；d/runner.js:40 `repo.recordFailure` | 锚成立。后端进度读面绿，M1 自动重试段 FAIL（A1）。角标、可展开 UI 待 M2。 |
| 12／718 | d/panel.js:18 `buildPanel`；d/repository.js:121 `listHistory()` | 成立，PASS。718 完成转当次历史、持久历史跨重启。UI 待 M2。 |
| 13／719 | library/removal.js:20 `download.abortForArtist`、:21 `crawl.abortForArtist`；crawl/engine.js:249 `function abortForArtist`；d/repository.js:105 `abortForArtist(artistId, now)` | 成立，PASS。§3 普通／重扫晚成功／晚失败与流式中止，各有真实终态。定向和隔离结果见 §6。 |
| 14／720 | d/size-admission.js:13 `width < 1700 \|\| height < 770`；d/service.js:99 `await verifyOriginal(result.bytes)`；d/repository.js:80 `recordFailure(id, now)` | 成立。M1 的错误规格判定与重试 PASS，§2 的 1699×770 拒绝、释放和成功复跑。流式读流错误另计 A1。 |
| 15／721 | d/service.js:64 `stat.isFile() && stat.size > 0`、:84 `fileComplete(root, unit.targetRelPath)` | 成立，PASS。721 区分实际原件与只有图库记录。 |
| 16／722 | d/service.js:84 `if (fileComplete(…)) return true` | 成立，PASS。722 保留已存在原图，无自动检测、修复或强制替换。 |
| 17／723 | d/repository.js:55 `findActive({ artistId, workId, pageIndex, contentKey = null })`；d/service.js:168 `repo.findActive(selected)` | 成立，PASS。723 直调和 HTTP 重复只保留一条有效任务。 |
| 18／724 | d/panel.js:18 `buildPanel`；d/read-model.js:7 `panel()`；d/routes.js:17 `path: '/api/download/panel'` | 成立，PASS。724 只有一个状态供给。界面复用待 M2。 |
| 19／725 | d/runner.js:40 `repo.recordFailure`；d/routes.js:4 `createDownloadRoutes` | 锚成立，无人工重试路由。M1 自动重试段 FAIL（A1）。 |
| 20／726 | d/service.js:90 `fileContentKey(root, file.rel_path) === unit.contentKey`；d/writer.js:18 `writeOriginal`；library/repository.js:70 `upsertFile(…contentKey = null)`；library/scanner.js:52 `contentKeyOfFile(…)`；db/migrations/022_local_file_content_key.sql:2 `ADD COLUMN content_key TEXT` | 锚成立于取件去重和摘要证据，M1 共享已下载状态 FAIL（A3）。 |
| 21／727 | d/routes.js:4 `createDownloadRoutes`；waterfall/filter.js:21 `excludeDownloaded`、:35 `downloadFilterOf`、:55 `applyBoundary` | 成立，PASS。实际路由全集无单图忽略，727 仍调用既有筛选与边界。 |
| 22／728 | d/repository.js:55 `findActive(…contentKey…)`；db/migrations/023_download_task_content_key.sql:2 `ADD COLUMN content_key TEXT` | 成立，PASS。§3 原摘要贯通，并以既有 id 命中重复请求；728 新图可继续入队。 |
| 23／729 | d/runner.js:56 `resumeUnfinished`；d/repository.js:113 `resumeUnfinished`；main.js:357 `download.start()` | 成立，PASS。729 保留成功后继续未完成，旧 main 锚已校正。 |
| 24／730 | d/writer.js:18 `writeOriginal`；d/repository.js:51 `nextPending()` | 成立，PASS。730 正式失败后从头；关联 d/writer.js:30–41 每次用新临时文件，d/transfer.js:24–28 只传超时、头、chunk 接口。 |
| 25／731 | d/runner.js:40 `repo.recordFailure`；d/repository.js:80 `recordFailure` | 成立，PASS。731 网络失败保留行，恢复后同任务自动完成。 |
| 26／732 | d/service.js:179 `runner.wake()`；d/read-model.js:7 `panel()`；d/runner.js:18 `while (active < concurrency)` | 成立，PASS。732 后台与面板可查询；常驻 UI 待 M2。 |
| 27／733 | d/panel.js:18 `buildPanel`、:21 `task.status === 'completed' && task.run_epoch === runEpoch`；d/repository.js:121 `listHistory`；d/read-model.js:10 `history()` | 成立，PASS。733 保留失败与当次完成历史和实体文件；可展开 UI 待 M2。 |
| 28／734 | d/repository.js:51 `nextPending`；d/runner.js:18 `while (active < concurrency)`，:40 `repo.recordFailure` | 锚成立，按序取件分支成立，持续自动重试段 FAIL（A1）。 |
| 29／735 | d/service.js:84 `fileComplete`；d/admission.js:39 `reason: 'local_complete'` | 成立，PASS。735 在原路径和异路径两态都跳过，无副本。 |
| 30／736 | waterfall/repository.js:124 `downloadStateOf(file ?? null)`，:58 `function platformWorkOf(parsedWork)`；library/download-state.js:5 `file.present === 0` | 成立，PASS。§1 D/Y 各自状态，736 用例逐页状态，WaterfallCard.vue:35 独立取自身 badge。 |
| 31／737 | d/routes.js:4 `createDownloadRoutes`；d/runner.js:56 `resumeUnfinished`、:40 `recordFailure`；d/service.js:84 `fileComplete` | 锚成立，启动、跳过和无手动暂停可证，重试段 FAIL（A1）。 |
| 32／738 | library/presence.js:23 `const present = isFile(…)`；library/routes.js:54 `path: '/api/library/redownload'`；d/redownload.js:8 `requestCard({ workId: card.workId, pageKey: card.pageKey })`；waterfall/repository.js:58 `function platformWorkOf` | 服务端 loc 成立，HTTP 主动触发、缺失／恢复状态测试绿。当前「已实现」且无 depends 对用户点击的已交声明 FAIL（A4）。 |
| 33／739 | d/repository.js:113 `resumeUnfinished`；d/panel.js:18 `buildPanel`；d/read-model.js:10 `history()`；main.js:357 `download.start()` | 成立，PASS。739 重启清面板旧成功项，持久历史及文件仍在，UI 待 M2。 |
| 34／1030 | d/naming.js:14 `String(sourcePid)`、:16 P 用 PID 和 p 页、:17 Y 用 PID、:18 D 用 D_ 前缀；d/service.js:166 `withExtension(unit.targetRelPath, version.ext)` | 成立，PASS。1030 与 708 身份用例三站实跑；原件未给本地名处已有 [选择]。 |
| 35／1031 | d/runner.js:40 `repo.recordFailure`；d/repository.js:87 `retry(id, now)`；d/service.js:84 `fileComplete` | 锚成立，已完成跳过，自动无限重试段 FAIL（A1）。 |
| 36／1066 | d/source-selection.js:51 `sameSizeSmaller(original, options)`；d/service.js:166 `withExtension(…)`；d/transfer.js:22 `openSink(task)`；d/writer.js:30 `createOriginalSink`；platform/http-get.js:103 `export async function httpStream`；d/size-admission.js:33 `assertOriginalFileAdmission(filePath)` | 锚均成立。尺寸、缺失体积及截断反例绿，异常读取与缺会话选源 FAIL（A1/A2）。 |
| 37／1070 | d/repository.js:113 `resumeUnfinished`；d/runner.js:56 `repo.resumeUnfinished`；d/routes.js:4 `createDownloadRoutes` | 恢复及无手动暂停锚成立。失败持续重试段 FAIL（A1）。 |

记录层锚点应更正两处（CSV :3 的 service :154，CSV :6 的 admission :17，替换点已逐行给出），零不存在的文件、零越界行号。738 的证据追加差异可保留 588 真实路由旁证，其 UI 归属是独立缺口。没有写入 CSV 或 fill。


## §6 回归

- 下载定向复跑用 `$files = @(rg --files tests/unit/download tests/integration/download -g '*.test.js' | Sort-Object)`，再执行 `node --test --test-reporter=tap --test-timeout=120000 --test-concurrency=4 @files`。57 件，`tests 102 / pass 102 / fail 0 / skipped 0`，见 `targeted-rerun.tap.txt`。
- 初始并行日志 `targeted.tap.txt:24` 曾输出 `✖ 719 已终止的流式取件不提交正式文件`，两份初始日志均无测试汇总，工具会话失效，未取得该次断言栈。隔离 `node --test --test-reporter=tap tests/integration/download/719-stream-abort-no-commit.test.js` 得 2 pass / 0 fail，定向复跑和全量均绿。该测试 `:10–11,43` 最多轮询 500 次 `setImmediate`，结束时没有单独断言已等到空槽。首轮失败原因未证实。
- 全量 `node --test --test-reporter=tap --test-timeout=120000 --test-concurrency=4` 得 `tests 1611 / pass 1610 / fail 0 / skipped 1`，见 `full-rerun.tap.txt:9686–9694`。唯一跳过为 1162 端口环境检查（同日志 :6987）。无 Web 失败需要隔离复验。
- 体积按钩子 12 种后缀、`Get-ChildItem src,tests -Recurse -File` 严格比较 `Length -gt 20000`，共 745 件，`CODE_COUNT=0`。最大文件 19992 B，`main.js` 19885 B，阈值余 115 B。读取钩子 `LIMIT=20000` 行为 :5。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1329`。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`。独立环回测试见 §1–3，新反例见 §7。


## §7 阻断与观察

### 阻断

1. **A1，F3 仍有验证 I/O 逃逸。** 使用 `node D:/tmp/b06-second-r2/file-read-runner.mjs`。探针以本地有效 PNG 走真实 sink，关闭后在临时目录内改名，再交真正的验证器，模拟文件在读取开始前已移走。原始输出 `READ_RUNNER={"code":"ENOENT","syscall":"open","status":"running","attempts":0,"active":1,"queued":0,"final":false}`，随后 `Unhandled 'error' event`、`NODE_EXIT=1`。单独验证器同样以 ENOENT 退出（`file-read-failure.mjs`）。`size-admission.js:33–43` 的 `source.pipe(image)` 未把 ReadStream 错误传给等待中的 Promise，`transfer.js:43–45` 与 `runner.js:39–49` 因而没有机会清理或重试。直接违反 DL-01 的错误恢复，影响 §5 标明的持续重试义务。
2. **A2，F3 缺登录会话时仍跨站。** `node --test D:/tmp/b06-second-r2/edges.mjs` 实得 `ABSENT_SESSION={"hits":["client:P","client:Y","fetch:Y"],"url":"https://yande.re/22.jpg"}`。复用生产的 `usableSession`，无会话，且卡上 P 来源仍 available。`domain.js:43–47` 也是此注入。 `card-resolver.js:31–34,74–77` 把缺会话当作可换源的空候选，有会话后返回 429/503 的两条则正确停在 P，见 §2。原件 DL-01 保留确认下架／临时失效规则，`platform/failure.js:3–5,20–32` 将登录故障列为临时。
3. **A3，F6 摘要进任务已成立，726 状态仍不共享。** 同一 `edges.mjs` 用平台正式 `admitSourceRecord` 先各建独立 D、Y 作品，随后两站更新为同一原版摘要。实得 `observations=[["D","independent","versioned",1],["Y","independent","versioned",2]]`，本地及两站版本摘要均 `1a52e8a6d1b8a505323e61811cc71de1`，D 卡 downloaded／「已下载」，Y 卡 not_downloaded／空徽标。 `waterfall/repository.js:67–76,109–124` 只按站点、PID、页查文件，忽略已经存在的同画师同内容证据。已知同内容时的跳过单独由 §3 证明，GM-207 还要求共享已下载状态。
4. **A4，738 已实现账目漏掉真实点击段。** `rg -n '@download|download\(\) \{\}|/api/(download/request|library/redownload)' src/web src/server/download/routes.js src/server/library/routes.js` 实得 `WaterfallPage.vue:69: @download="download"`，`WaterfallPage.vue:361: download() {},`，两个请求路径只在服务端路由 :8/:54 命中。588 三条 HTTP 用例实际通过（`targeted-rerun.tap.txt:50–65`），证明缺失文件可经后端建任务、重复复用、未删除 404。用户主动点击尚无消费，CSV :32 和 fill 同时写已实现、无 depends，仍缺该段可执行证据或明确 M2 归属。
5. **A5，F5 结构权威与公开面尚有残留。** `rg -n '\bactiveCount\b|\bresult\.written\b|written\s*:' src/server/download tests/unit/download tests/integration/download` 实得 domain.js:66 单独把 `activeCount: service.activeCount` 透出，所有方法调用来自 service 夹具，runner.js:35 唯一读 `result.written`，719 用例 :64 只断言 absent。另跑 `rg -n 'function pageIndexOf|const ACTIVE =|const RUNNING =|Array.isArray\((card|input)\.items\)' src/server/download`，实得 card-resolver.js:9 和 service.js:15 两份页解释，panel.js:2 与 repository.js:4 两份在办集合，admission.js:17 与 service.js:153,187 重复批量判定。完整原始命中为 `f5-unused.txt`、`f5-authority.txt`，调用链与判据见 §4。

### 观察

- 709、712 的两处弱锚见 §5，运行证据仍成立。738 的 CSV 与 fill 证据字段相差一条 588 用例，未计第二个阻断。
- 首轮 719 失败未找到完整断言栈，隔离、定向复跑及全量复跑均通过。没有将首轮噪声当作额外缺陷。
- 文件验证读取器用本地 sharp 的流式输入入口。其 `node_modules/sharp/lib/input.js:454–479` 累积编码块并合并。此次完整性与异常试验使用小型图，峰值内存无独立运行量，不能据本轮结果外推大图验证峰值。
- `assets.py` 开始／结束清单为 91／91，文件路径、长度及纳秒 mtime 差异 0，按行统一编码后的 SHA-256 都是 `4CE19C20FE6F27868FD1D6F5AF9742488C416AA7633FE969767C159C8749833F`。所列既有审核资产没有再次写入的迹象。候选 83 件两次 SHA-256 均为 `FD86C44BF6C50C49ED847CE5B38C504C026296DB8F241FC2F0D313C62DA68F7E`，`CANDIDATE_DELTA=0`。

**结论。** B06 M1 未具备技术出口条件。末行沿用 r1 的 36 个 seq 为分母，26 条 M1 义务成立，10 条有阻断（714、717、725、726、734、737、738、1031、1066、1070）。A1–A5 按修复根因计 5 组，F5 的结构闸 A5 独立阻断，不再人为映射为一个 seq。F1、F2、F4 的旧反例已关闭，F3、F5 未闭合，F6 的任务传递已闭合， 726 的状态义务仍未交付。

B06_M1_BUILD_REVIEW_SECOND: PASS 26 / FAIL 10
