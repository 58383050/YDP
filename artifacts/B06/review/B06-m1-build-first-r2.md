# B06 M1 施工一审增量 r2

- 批次：B06 / M1「下载执行与落盘」
- 轮次：施工一审增量 r2（承接 r1 的 E1—E8；一审只有首轮全量，本轮为增量）
- 对象：r1 的 36 seq M1 面＝`708—739, 1030, 1031, 1066, 1070`；本轮增量重点＝派单 `SEQ` 14 条（708,712,720,723,724,725,727,737,738,739,1030,1031,1066,1070）＋ E1—E8／588／9 行待依赖／719／体积；三张整改单（fix-a3／fix-b／fix-c）
- 边界：只读审产品代码、用例、账目；未改 `src`／`tests`／账目／快照；未跑 e2e／构建／`npm test`／`git add`；唯一写入＝本报告与 `D:/tmp/` 探针
- 判据：项目最高要求五项（原文见 `AGENTS.md`「最高要求」）；账目分支按 `ledger/BATCH_PLAN.md` §6.1（甲／乙；「只有规格函数＋单测而无生产调用方」不算乙成立，第 218 行）
- 本轮实跑：定向 79/79/0；全量 1572/1571/0/1；`CODE_COUNT=0`；四校验器 PASS
- 结论：36 seq 面 **34 PASS / 2 FAIL（1066、719）**；另 1 项跨批授权待主控裁定（B-03）

## §0 对象与指纹

### 0.1 账目、快照与整改单（sha256 前 16 位 / 字节）

| 文件 | sha256 前 16 | bytes |
|---|---|---|
| `artifacts/B06/m1/rows-b06-all.csv` | `d4481453c4ada3ca` | 9869 |
| `artifacts/B06/m1/seq-obligations.json` | `2f70b0ed007c0195` | 16678 |
| `artifacts/B06/m1/seq-obligations.md` | `d8c10f2f61f07016` | 12557 |
| `artifacts/B06/m1/contract-fix-c.json` | `cfbe32aea3da0ba8` | 139240 |
| `artifacts/B06/m1/report-b06-m1-fix-a3.md` | `9f02a43d2daeedc9` | 3974 |
| `artifacts/B06/m1/report-b06-m1-fix-b.md` | `efddb8bf65d405c8` | 4296 |
| `artifacts/B06/m1/report-b06-m1-fix-c.md` | `5f6ccdec2aa78c82` | 5130 |

- 代码面：`src/server/download/` 15 件（`service.js` 7328 B、`domain.js` 2295 B、`read-model.js` 456 B、`card-resolver.js` 1900 B、`redownload.js` 590 B，其余 10 件均 < 4100 B）；库域 `routes.js` 5344 B、`removal.js` 2503 B、`download-state.js` 494 B；接线 `main.js` 19981 B、`crawl/engine.js` 15879 B、`platform/http-get.js` 8811 B、`waterfall/repository.js` 13632 B。
- 归属快照现场重生成：`node tools/export-contract.mjs --out D:/tmp/b06r2-contract.json` → `SNAPSHOT modules=284 seq=71/30 missing=2 state=1`；相对整改单 `contract-fix-c.json`（283），新增模块仅 `src/web/misc-search/artist-search.js`，属并行 B09，不计入 B06 结论。`stateHolders` 仅 `src/web/misc-search/artist-focus.js:4`（B05）。

### 0.2 gate 自跑（本轮实跑）

| 项 | 命令 | 实际输出 |
|---|---|---|
| 定向 | `node --test --test-timeout=120000 "tests/unit/download/*.test.js" "tests/integration/download/*.test.js" "tests/integration/library/routes.test.js"` | `tests 79 / pass 79 / fail 0 / skipped 0`，exit 0 |
| 全量 | `node --test --test-timeout=120000` | `tests 1572 / pass 1571 / fail 0 / skipped 1`，exit 0（约 36.3 s） |
| 体积 | `Get-ChildItem src,tests -Recurse -File` 按代码后缀 >20000 B | `TOTAL>20000=2`、`CODE_COUNT=0`；仅 `pinyin-table.json`（266981 B）、`tag-cn.json`（388749 B） |
| 校验器 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 校验器 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 校验器 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1306`（含 2 条 `TEST_ONLY`：`createStreamHandlers.*`，B05 既有） |
| 校验器 | `node tools/verify-batch-table.mjs B06` | `SKIP T6 无 fill.json`；`PASS BATCH-TABLE B06` |

### 0.3 独立探针（`D:/tmp/`，未写入仓）

| 探针 | 关键输出 |
|---|---|
| `node D:/tmp/b06r2-oblig-check.mjs` | `sourceSentences=70 tableSentences=70 tableSeqs=36 requestedSeqs=36`；`OBLIGATIONS_MATCH: OK` |
| `node D:/tmp/b06r2-loc-check.mjs` | `TOTAL=103 BLANK=0 MISSING_FILE=0 ROWS=36`；729/739 的 `main.js:377` 实际是 `.then(() => crawlWiring.pump());` |
| `node D:/tmp/b06r2-1066-card-probe.mjs` | `created=true stream=0 lossy=0 ext=png`；`CARD_PATH_STREAM_TRIGGERED=false` |
| `node D:/tmp/b06r2-crawl-abort-probe.mjs` | `before abort: running` → `after abort: failed_terminal` → `after scheduler.complete: done` |

### 0.4 验证限制

- 未跑全树 `git status`／`git diff`；本轮改动面按 `LastWriteTime`（r1 报告 2026-11-24 01:44 之后）与整改单自述交叉核对，见 §3.3。
- 并行 B09 改 `src/web/**`；全量 `node --test` 未见 `tests/unit/web/52x-*` 失败，B09 未污染本单 gate。
- 不改账目/快照；本报告的逐 seq 判定是审核结论，不回写 `rows-b06-all.csv`。

## §1 E1—E8 逐条复核

### E1 生产入口与契约互斥 —— PASS

- 生产链真实可走：`main.js:194-201` `createDownloadDomain({db, library, identityRepo, waterfallOf, clients, clock})` → `domain.js:34-56` `createDownloadService({resolveCard,...})` → `http/routes.js:115` `createDownloadRoutes({ service: download })` → `download/routes.js:10` `service.requestCard(body)` → `service.js:186-194` → `resolveCardUnit`（`service.js:123-152`）→ `card-resolver.js:25-45`（`waterfall cardsOf` + 适配器 `fetchPosts`／`fetchIllustPages`）→ 同一 `request` 准入（`service.js:154-183`）。
- 单一准入：`requestCard` 的两种题型（卡片身份／已解析单位）都落到 `request`；`redownload.js:8` 也只经 `requestCard`；HTTP 面无第二个下载入口。
- 实跑：`tests/integration/download/708-card-payload.test.js` 3 条经真实 HTTP 路由建任务（含在定向 79/79）；`708-card-payload.test.js:88` 目标名 `画师甲/900 画师甲.jpg`，`:100-102` P 站 `pageKey=p2` → `page_index=2`、扩展名 `png` 与目标路径一致。
- 前端点击入口未建，已按 9 行记 `待依赖 @B06-M2`（§2.2）；服务端生产链本身成立，故不计 E1 功能缺口，但 708 的行状态取决于 M2（见 §2.2）。

### E2 双表示 —— PASS

- 身份两字段各司其职，不再混用：`admission.js:30` 命名取 `input.sourcePid`；`admission.js:43` 任务行存 `workId`；`service.js:32-33` 校验内部 `workId`；`service.js:43` 仅在来源可识别时要求 `sourcePid`。
- `rg "sourcePid" src/server/download`：仅 `admission.js`／`service.js`／`card-resolver.js`／`redownload.js`／`domain.js` 的独立字段；r1 的 `sourcePid: input.workId` 已无命中。
- 反例验证：`708-card-payload.test.js:86-89` 同时断言 `task.work_id=144510338` 与目标名以 `900` 开头、不以内部 id 开头。内部行 id 与平台 id 是两个事实，不是同一事实的两种表示。

### E3 `D_` 前缀归一 —— PASS

- 唯一归一：`waterfall/repository.js:58-60` `platformWorkOf`，只在 `matchLocalFile`（`:66`）调用；`rg "D_" src/server` 显示构造仅 `download/naming.js:31`，解析/归一仅 `waterfall/repository.js:59`，`download-state.js:3` 是下载态枚举、不是身份。
- 反例成立：`D_10704654 …` 与裸 `10704654 …` 经同一归一都得到 `10704654`，不会产出两个身份；`tests/integration/download/736-danbooru-prefix-match.test.js:32-34` 证明 D_ 卡 `owned=1` 且 P 站对照同绿。
- 1030 的 r1 `partial` 由此关闭：命名只认平台 `sourcePid`（P 带页段／Y 无页段／D 保留 D_），`1030-site-naming.test.js` 与 `708-platform-identity.test.js` 定向绿。

### E4 1066 流式与扩展名 —— FAIL

- 机制本体已实现：`platform/http-get.js:103-158` `httpStream`（逐块 `onChunk`、块间 idle、Content-Length 比对、abort）；`download/transfer.js:21-39` 流式 sink＋落盘后尺寸校验；`download/writer.js:30-95` 临时文件原子提交、失败清除；`download/naming.js:36-44` `withExtension`；`download/size-admission.js:17` 文件尺寸准入。
- 单测全绿：`tests/unit/download/1066-streaming-transfer.test.js` 6 条（逐块、idle、长度不符、不留半份、扩展名回写、失败恢复）；`1066-static-version-selection.test.js` 4 条（32MiB 阈值、同尺寸小版、流式时限、原字节/扩展名）。
- **生产链缺位**：`card-resolver.js:41` 只返回 `{artistId, artistName, sourcePid, url}`；`service.js:147-149` 才读取 `resolved.originalSize`／`resolved.candidates`，生产恒为 `undefined`／`[]`。`rg "candidates|originalSize" src/server`：除 `source-selection.js`／`service.js` 外 0 命中；`src/server/platform/adapters` 无 size/候选输出（仅 `fileUrl/width/height`）。
- 后果：`source-selection.js:41` 在 `originalSize` 非有限数时直接返回 `stream:false`；候选为空时 `sameSizeSmaller` 永不命中。生产卡片入口只能走全量 `arrayBuffer()`（`http-get.js:75`）＋30 s 总超时（`http-get.js:51`），1066 的「>32MiB 优先同尺寸小版」「无小版安全流式」两条义务在生产不可达。
- 实跑反例：`node D:/tmp/b06r2-1066-card-probe.mjs` → `created=true stream=0 lossy=0 ext=png`；`CARD_PATH_STREAM_TRIGGERED=false`。
- 另有确定性缺陷：`http-get.js:129` `Number(res.headers.get('content-length'))` 在缺该头时得到 `0`（`Number(null)`），`:144-146` 便把任何非空分块响应判 `download_size_mismatch`。实跑：`node D:/tmp/b06r2-stream-nolength.mjs` → `THROW download_size_mismatch`（响应无 Content-Length、3 字节正常体）。缺头应走 `expected=null` 跳过长度校验，否则分块传输的合法下载永久失败，违反 1066「不以超时/校验造成永久失败」。
- 口径：`ledger/BATCH_PLAN.md` §6.1(乙)（第 218 行）明确「只有规格函数＋单测而无生产调用方，不算（乙）成立」；`plan.md:232` 把「适配器小版输出」列为 M1 关键产出。故 1066 现状不能记 `已实现`（应改 `未实现`，或由主控把适配器小版输出重新排期后记 `待依赖`）。
- 现有 1066 用例把 `candidates/originalSize` 直接灌进 `service.request`（`1066-static-version-selection.test.js:80-110`、`:98-110`），绕开生产 `resolveCard`，属「首跑即绿但不证生产入口」。

### E5 719 抓取侧终止 —— FAIL

- 接线已加：`library/removal.js:21` push `crawl.abortForArtist`；`main.js:192` 延迟取值到 `crawlWiring.engine`；`wiring/crawl-engine.js:69` 暴露 `engine`；`crawl/engine.js:233-247` 只用既有导出 `listTasksByStatus/updateTask/listRescanByStatus/updateRescan`（无新写面）。下载侧 `removal.js:20`＋`download/repository.js:105-111`，且 `download/runner.js:30-31` 在写盘前复核 `status`，下载段成立。
- **抓取运行中的任务未被终止**：`crawl/engine.js:114-158` `executeTask` 循环体内无 abort/status 检查；`:139` `atBoundary` 只查更高档 `queued`；循环末尾 `:147` `scheduler.complete(task.id)` 无条件 `updateTask({status:'done'})`（`scheduler.js:94-107`；`repository.js:140-150` `updateTask` 无状态前置）。
- 实跑反证：`node D:/tmp/b06r2-crawl-abort-probe.mjs` → `before abort: running`；`after abort: failed_terminal`；`after scheduler.complete（在飞任务尾）: done`。
- 用例未覆盖在飞路径：`tests/integration/download/719-crawl-terminates.test.js:17-21` 只在 abort 后立刻读一次状态，不驱动 `executeTask` 收尾，故 `failed_terminal→done` 的复活不被发现。
- 结论：719 义务「终止未完成抓取和下载任务」的抓取段未交付；现状 `已实现` 不成立（`plan.md:233` 将 719 排在 M2，应记 `待依赖 @B06-M2` 或 `未实现`）。

### E6 736 未下载态 —— PASS

- 唯一判定：`library/download-state.js:5-10` `downloadStateOf` → `downloaded/deleted/not_downloaded`，三态互斥、无 `null`；`download-state.js:3` 固定枚举。
- 服务端读面确定产出：`waterfall/repository.js:116` `downloadState: downloadStateOf(file ?? null)`，同作品多页各自出值（`:101-118`）。
- 读面证据：`tests/integration/download/736-download-state.test.js:16-29` 经真实 `buildView` 断言 `p0=downloaded`、`p1=not_downloaded`，两卡可区分。
- D_ 归一单处：见 E3；`736-danbooru-prefix-match.test.js:32-34`。
- 前端 `statusBadge`（`src/web/waterfall/waterfall-model.js:78-82`）未下载仍返回 `null`，显示段由 `@B06-M2` 承接；736 行记 `待依赖` 与义务段（「显示」）一致（§2.2）。

### E7 账目证据层 —— PASS（2 处观察）

- 义务覆盖：36 seq / 70 句。用 `ledger/rules.jsonl` 逐字＋`tools/lib/obligations.mjs#splitSentences` 独立复算 → `sourceSentences=70 tableSentences=70 tableSeqs=36 requestedSeqs=36`；`OBLIGATIONS_MATCH: OK`（`D:/tmp/b06r2-oblig-check.mjs`）。缺件 0；表头补齐来源（`rules.jsonl`）与内容一致。
- loc 抽查（103 个锚，全部存在且非空）：`TOTAL=103 BLANK=0 MISSING_FILE=0 ROWS=36`。逐行命中例：708 `admission.js:17`（explicitClick）、708 `service.js:186`（requestCard）、710 `service.js:85`（localCompleteOf）、715 `repository.js:113`（resumeUnfinished）、719 `removal.js:20/21`、736 `waterfall/repository.js:116`＋`download-state.js:5`、738 `presence.js:23`、726 `library/repository.js:70`、1030 `naming.js:25`、1066 `http-get.js:103`＋`source-selection.js:33`。
- **2 处错锚**：729、739 的 `src/server/main.js:377` 实际为 `.then(() => crawlWiring.pump())`（抓取泵），不是下载启动恢复；下载启动唯一调用点是 `main.js:359` `download.start();`。按 `BATCH_PLAN.md` §6.1 第 223-224 行，共享 `main.js` 不应以裸行号作唯一锚点，应写唯一符号 `download.start()`。两行另有 `runner.js:50`／`repository.js:113` 的正确锚，故不判阻断，记 O-02。
- 账目状态：36 行＝27 `已实现`／9 `待依赖`；其中 1066、719 的 `已实现` 不成立（§4 B-01/B-02），修正后应为 25 `已实现`／9 `待依赖`／2（`未实现` 或 `待依赖`）。
- 9 行 `待依赖` 逐行核见 §2.2：义务段均含前端表现段，无「全部落在服务端却记待依赖」。

### E8 `service.js` 单一职责 —— PASS（1 处观察）

- 拆分成立：读模型实现 `read-model.js:5-13`（456 B）；生产默认装配 `domain.js:13-64`（2295 B）；`service.js` 7328 B 只保留请求校验／选版／本地完整／准入／建任务／执行编排／中止。
- 共灭：移走 `read-model.js` → 只剩 `panel()/history()` 失效；移走 `domain.js` → 只剩 `createDownloadDomain` 默认装配失效；移走 `service.js` → 请求/执行/中止与两个门面输出一起失效。
- 观察：`service.js:60-61` 仍由 `db` 构造 `repo`／`readModel`，`:206-207` 把 `panel/history` 作为门面转出；即 `service` 的导出面仍跨「任务编排」与「读模型」两个问题，严格共灭不成立于该文件。因实现与生产装配已外移、同轮无第二实现，记 O-03，不阻断本批功能证据。

## §2 新增面

### 2.1 588 重下端点 —— PASS

- 回执由真实任务行派生：`library/routes.js:61` `await download.redownload(...)`；`:64-70` `taskId=result.task.id`、`pending=status∈{pending,running}`、`created`；`redownload.js:5-9` 按 `relPath` 命中卡片后走 `requestCard`（同一准入，不另建任务入口）。
- 真实落行：`tests/integration/download/588-redownload-triggers.test.js:80` 调用前 0 行 → `:91` 调用后 1 行、`:92` `taskId===tasks[0].id`、`:95` `pending===status`；重复请求 `:111` 仍 1 行、`:112` 同 `taskId`；非缺失 `:126` 400 且 `:128` 0 行。定向 79/79 含该 3 条。
- 跨批：仅 `library/routes.js` handler＋`createLibraryServices` 透出 `download`；`library/_fixture.js` 可选注入；`routes.test.js` 仅 588 用例加执行器断言，原三断言未删未弱化。属 588 的 B06 执行侧，不是旁路。
- 规则 588 的「执行器状态更新」由 B06 承接（B03 二审口径）；现状不再是常量回执，`triggered:true` 有真实任务行支撑。

### 2.2 九行 `待依赖 @B06-M2` —— PASS

| seq | 义务段的前端表现段（原件） | 服务端已交付生产链 | 判 |
|---|---|---|---|
| 708 | 「用户明确点击下载」 | `routes.js:10`→`service.js:186`→`request`；`admission.js:17` explicitClick | 有效 |
| 717 | 「可展开的批量任务面板」「状态角标」 | `download/routes.js:17` `service.panel`→`read-model.js:7`→`panel.js:18` | 有效 |
| 718 | 「从运行面板整理出去」「本次运行历史」 | `panel.js:18-28`＋`repository.js:121` `listHistory` | 有效 |
| 724 | 「保留已有进度状态区域」「不另复制控件」 | 唯一 `GET /api/download/panel`（`routes.js:17`），无第二进度面 | 有效 |
| 732 | 「可随时查看进度」 | 请求同步返回＋`runner.wake`（`service.js:181`）＋panel 读面 | 有效 |
| 733 | 「正在下载/失败可见」「成功收进可展开历史」 | `panel.js:18-28`＋`read-model.js:10` | 有效 |
| 736 | 「每张独立显示已下载/未下载」 | `waterfall/repository.js:116`＋`download-state.js:5` | 有效 |
| 738 | 「显示已删除」「重下成功立即更新已下载」 | `presence.js:23`＋588 真实触发（`routes.js:61`）＋`service.js:111-118` onWritten `present:1,owned:1` | 有效 |
| 739 | 「面板历史只显示本次运行」 | `repository.js:113` run_epoch＋`panel.js:18-22`＋`read-model.js:10` | 有效 |

- 9 行均含前端表现段；无「义务全在服务端却记待依赖」。9 行不计入 27 `已实现`，本批按「已交付、等依赖」成立。

### 2.3 719 记 `已实现` —— FAIL

- 义务段全在服务端＋抓取侧（原文 GM-088：「终止该画师有关的未完成抓取和下载任务」），无前端段。
- 下载段成立；抓取段对 `running` 任务不成立：见 E5 的证据与探针。`已实现` 现状不成立。

### 2.4 体积口径 —— PASS

- `TOTAL>20000=2`、`CODE_COUNT=0`。两件为 `src/server/pinyin-table.json`（266981 B，`{"〇":"ling",…}` 拼音表）与 `src/server/tag-cn.json`（388749 B，标签中文映射表），均 `git ls-files` 在册的 JSON 数据表，不是代码。
- `pre-commit` 的 20000 B 阈值只列 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`，`.json` 不在其列；`CODE_COUNT=0` 是判据，无需另立豁免。

## §3 结构与 gate

### 3.1 四子条

- 依赖接口不依赖实现：新增/改动的边均为导出函数——`service.js:8-14` 引 `repository/admission/writer/runner/read-model/source-selection/naming`＋`library/content-key.js`／`library/naming.js`；`domain.js:4-11` 引 `service/transfer/writer/size-admission/card-resolver/redownload`＋`platform/priority.js`／`platform/sessions.js`；`card-resolver.js:3` 引 `waterfall/sort-key.js#displaySourceOf`。无读写对方内部字段；库域 `routes.js:15` 不 import 下载域，经注入 `download`／`crawl` 调用（`removal.js:7`）。
- 单一职责：E8 通过（O-03 门面残留）。
- 组合优先：新增代码零 `extends`；全仓唯一 `extends` 为 `library/rename-undo.js:6` `UndoFailure extends Error`（B03 既有，非复用继承）。
- 状态纪律：`rg "@state-holder" src` 仅 `src/web/misc-search/artist-focus.js:4`（B05）；下载域无新增模块级可变状态（`panel.js:2`、`source-selection.js:6` 为只读常量 Set）；新快照 `state=1`。

### 3.2 gate 实数

- 定向 79/79/0、全量 1572/1571/0/1、`CODE_COUNT=0`、四校验器末行均 PASS（§0.2）；快照 `modules=284 seq=71/30 missing=2 state=1`。

### 3.3 改动面与越界

本轮（r1 报告 01:44 之后）实际改动文件：

| 文件 | 归属 | 判 |
|---|---|---|
| `src/server/download/**`（15 件） | B06 | 授权 |
| `src/server/library/routes.js`、`removal.js`、`download-state.js` | B03 库域／B06 接线 | `routes.js` 明示授权；`removal.js`／`download-state.js` 为 719／736 承载面，B06 seq 所属 |
| `src/server/platform/http-get.js` | B02/B05 平台 | `plan.md:232` 明列 M1「http-get.js 流式参数」，属 B06 M1 产出 |
| `src/server/main.js` | 组合根 | r1 §0.1 已列 B06 接线面；但已 19981/20000 B（O-01） |
| `src/server/crawl/engine.js` | B04 抓取域 | **派单授权集外**；仅新增 `abortForArtist`，是 719 抓取侧唯一权威落点（库域不得写 crawl 表） |
| `src/server/waterfall/repository.js` | B05 瀑布流域 | **派单授权集外**；仅 `D_` 归一＋`downloadState`，是 736 读面唯一权威落点 |
| `tests/integration/download/**` | B06 | MUTATE 面，授权 |
| `tests/integration/library/routes.test.js` | B03 用例 | 明示授权 |
| `tests/integration/library/_fixture.js` | B03 夹具 | **授权集外**；仅加可选 `download` 注入，服务明示授权的 588 用例 |

- B-03（待裁定）：`crawl/engine.js`、`waterfall/repository.js`、`library/_fixture.js` 三件不在派单字面授权集。三者分别只承载 719／736／588 的唯一权威落点，且三张整改单已逐项申报；是否追认由主控裁定。本报告不将其计为功能缺陷，也不把未追认状态吞掉。

## §4 阻断

### B-01 1066 小版/流式无生产链且缺 Content-Length 误判（E4）

- 现状：`card-resolver.js:41` 不产出 `candidates/originalSize`，`service.js:147-149` 读空；`source-selection.js:41-48` 因而恒 `stream:false`；生产只能全量缓冲＋30 s。
- 证据：`D:/tmp/b06r2-1066-card-probe.mjs` → `stream=0 / lossy=0 / CARD_PATH_STREAM_TRIGGERED=false`；`rg "candidates|originalSize"` 在适配器 0 命中；`plan.md:232` 将「适配器小版输出」列为 M1 产出；`BATCH_PLAN.md` §6.1(乙) 第 218 行排除「规格函数＋单测无生产调用方」。
- 并证流式本体缺陷：`D:/tmp/b06r2-stream-nolength.mjs` → `THROW download_size_mismatch`（无 Content-Length 的正常分块响应被误判）；即使补齐候选提供方，该路径仍会永久重试。
- 处置：1066 行改 `未实现`（或由主控重新排期并提供适配器小版输出后记 `待依赖`）；补生产链后才能判 `已实现`。

### B-02 719 抓取在飞任务未被终止且可被完成写回复活（E5）

- 现状：`engine.js:147` `scheduler.complete` 无条件 `status='done'`；`executeTask` 循环无 abort 检查；`atBoundary` 只查档位。
- 证据：`D:/tmp/b06r2-crawl-abort-probe.mjs` → `abort` 后 `failed_terminal`，在飞任务尾 `scheduler.complete` 后 `done`；`719-crawl-terminates.test.js:17-21` 只读一次状态、不驱动收尾。
- 处置：719 行改 `待依赖 @B06-M2`（`plan.md:233`）或 `未实现`；抓取侧须在 `executeTask` 记录边界检查任务已终止，并给 `complete` 加状态前置（或等价单一写点守卫），再补「abort 在飞任务后不得 done」用例。

### B-03 跨批授权待裁定（§3.3）

- 非代码缺陷；按派单字面，`crawl/engine.js`、`waterfall/repository.js`、`library/_fixture.js` 超出授权集。请主控追认授权或改由 B04/B05 承接；未裁定前本单不能以「范围合规」收口。

## §5 观察

- O-01 `main.js` 19981 B／20000 B，仅余 19 B；M2 的 `DownloadPanel`／事件接线必然再改组合根，编码前须按功能边界拆出接线模块（如 `wiring/download.js`），否则下一次提交被钩子拒绝。
- O-02 729/739 `rows-b06-all.csv` 的 `main.js:377` 错锚；正确生产点是 `main.js:359` `download.start();`，且共享 `main.js` 应改用唯一符号锚（`BATCH_PLAN.md` §6.1 第 223-224 行）。
- O-03 `service.js:60-61` 仍构造 `repo/readModel`、`:206-207` 转出 `panel/history`；门面跨两个问题，严格共灭不成立，建议 M2 前把构造移到 `domain.js` 并让 service 只收已构造依赖。
- O-04 `service.js:189-191` 对带 `url` 的已解析单位直通 `request`，HTTP 面因此接受两种题型；同一准入，不是第二入口，但与「卡片身份入口」契约应显式登记。
- O-05 `library/routes.js:61` 在 `download` 未注入时会对 `undefined.redownload` 抛 TypeError（500），整改单 B「未注入时如实 404」的表述与现场不符；生产组合根恒注入，不影响 588 功能。
- O-06 `engine.js:243` 把被终止的重扫项记 `done`；`010_crawl.sql:66` 的 rescan 状态无 `aborted`，这是 schema 限制下的唯一终态，但语义上是「终止」记成「完成」，建议 M2 登记。
- O-07 `headersOf` 仍无生产注入方（r1 O-01 未消）：`transfer.js:10,20` 有参数，`domain.js:45-50` 未传；当前公开图片取件不受影响，属最高要求 4 的候选信号。
- O-08 快照 284 vs 整改单 283，增量仅 `src/web/misc-search/artist-search.js`（并行 B09）；B06 域模块数与 `state=1` 未变。
- O-09 `panel.js:4-16` 的任务视图仍无 `receivedBytes/totalBytes`／`error`；732 的「查看进度」目前只有状态与 attempts，计划 `plan.md:105` 的进度契约未落，随 M2 面板一并补齐。
- O-10 `platform/http-get.js:24` `proxyAgents` 为模块级可变 Map、未登记 `@state-holder`；属 B02/B05 既有，不是本轮新增，登记为存量观察。

## §6 五项表态

1. **功能完整：FAIL。** 34/36 成立；1066（小版/流式无生产链＋缺头长度误判，B-01）、719（抓取在飞任务可复活，B-02）不成立。9 行 `待依赖 @B06-M2` 有效，不计已实现。
2. **模块化：PASS（观察）。** 依赖单向、无深引用、无新增 `extends`、无新增未登记状态；`read-model.js`／`domain.js` 拆分成立。O-03 门面残留与 O-01 组合根 19 B 余量须在 M2 前处理。
3. **禁止补丁套补丁：PASS。** 取件权威唯一 `http-get.js#httpStream`，命名唯一 `download/naming.js`，`D_` 归一一处，下载态一处，准入唯一 `requestCard→request`；未见覆写/旁路/兼容层。
4. **禁止给不存在的东西加判定：PASS（观察）。** 588 假回执已改为真实任务行派生；O-05/O-07 为无注入时的行为/参数残留，不构成产品判定。
5. **必须留下良好的修改空间：PASS（风险）。** `workId/sourcePid`、`D_`、下载态、扩展名各只有一处表示；O-01 的 `main.js` 19 B 余量是 M2 的硬约束，须先拆接线。

**总判：FAIL。** 增量复核 E1—E8：6 PASS、2 FAIL（E4/E5）；新增面 588／9 行待依赖／体积 3 PASS，719 记已实现 1 FAIL。整改方向：补 1066 适配器小版输出与生产链、修流式缺头长度校验、修 719 在飞任务终止与完成守卫、改 1066/719 账目状态、校正 729/739 错锚，并由主控裁定 B-03。

B06_M1_BUILD_REVIEW: PASS 34 / FAIL 2
