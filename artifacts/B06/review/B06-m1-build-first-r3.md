# B06 M1 施工一审增量 r3

- 批次：B06 / M1「下载执行与落盘」
- 轮次：施工一审增量 r3（承接 r2 的 B-01／B-02；上一轮已闭合项不重判行为）
- 对象：`artifacts/B06/m1/report-b06-m1-fix-d.md`（自述 DONE 2／PARTIAL 0，只作线索）
- 边界：只读产品代码/用例/账目/快照；唯一写入＝本报告与 `D:/tmp/`；未跑构建/e2e/Playwright/npm test/git 写，未使用计划工具
- 判据：最高要求五项（原文见 `AGENTS.md`）；账目分支按 `ledger/BATCH_PLAN.md` §6.1
- 本轮实跑：定向 download 80/80/0；crawl＋waterfall＋library 302/302/0；裸全量 `node --test` 1585 tests／1583 pass／1 fail／1 skip，唯一失败为并行 web 改动（见 §4.4），B06 定向 gate 绿
- 结论：36 seq 面 **35 PASS / 1 FAIL**（1066 的 P/未知尺寸分支未交付；B-02 已闭合）

## §0 对象与指纹

### 0.1 账目、快照与整改单（sha256 前 16 位 / 字节）

| 文件 | sha256 前 16 | bytes |
|---|---|---|
| `artifacts/B06/m1/rows-b06-all.csv` | `d4481453c4ada3ca` | 9869 |
| `artifacts/B06/m1/seq-obligations.json` | `2f70b0ed007c0195` | 16678 |
| `artifacts/B06/m1/seq-obligations.md` | `d8c10f2f61f07016` | 12557 |
| `artifacts/B06/m1/contract-fix-c.json` | `cfbe32aea3da0ba8` | 139240 |
| `artifacts/B06/m1/report-b06-m1-fix-d.md` | `36e69d375c6abd92` | 7869 |
| `src/server/download/service.js` | `7153b1d4a1edd294` | 7328 |
| `src/server/download/card-resolver.js` | `200a3e38552a93fe` | 2652 |
| `src/server/download/domain.js` | `e95369c235e6d777` | 2295 |
| `src/server/platform/http-get.js` | `522e1e3e23f474cb` | 9024 |
| `src/server/platform/adapters/yandere.js` | `6c61b5e9628e5a97` | 5366 |
| `src/server/platform/adapters/danbooru.js` | `afdd5d4749df74b9` | 2689 |
| `src/server/crawl/engine.js` | `8a9f552fb73d8cbe` | 16437 |
| `src/server/main.js` | `93c67bccbc86baeb` | 19981 |

- 账目现场：36 行＝**27 `已实现` / 9 `待依赖`**；9 行依赖为 708／717／718／724／732／733／736／738／739，依赖点均为 `@B06-M2`。1066 记 `已实现`，但见 §1.3。
- 归属快照现场重生成：`node tools/export-contract.mjs --out D:/tmp/b06r3-contract.json` → `SNAPSHOT modules=284 seq=71/30 missing=2 state=1`；相对整改单 `contract-fix-c.json`（283）新增模块仍只有并行 B09 的 `src/web/misc-search/artist-search.js`。`stateHolders` 仅 `src/web/misc-search/artist-focus.js:4`（B05），B06 域无新增登记。

### 0.2 独立探针（`D:/tmp/`，未复用整改单 `b06r2d-*`）

| 探针 | 关键输出 |
|---|---|
| `node D:/tmp/b06r3-1066-chain.mjs` | `work=9101 lossy=1 stream=0 ext=jpg`；`9102 stream=1`；`9103 stream=0/lossy=0`；`9201 stream=1`；`9301（P）stream=0`；`P choice: originalSize=null candidates=0`；`HTTP_HITS ["/post.json","/post.json","/post.json","/posts.json","/ajax/illust/9301/pages","/ajax/illust/9301/pages"]` |
| `node D:/tmp/b06r3-stream-length.mjs` | `/no-length: OK bytes=3 contentLength=null`；`/match: OK bytes=3 contentLength=3`；`/mismatch: THROW download_idle_timeout chunks=3` |
| `node D:/tmp/b06r3-crawl-inflight.mjs` | `engine-multi status=failed_terminal simCalls=1`；`engine-single status=failed_terminal simCalls=1`；`legacy-before=failed_terminal`；`legacy-direct-complete=done` |
| `node D:/tmp/b06r3-loc-check.mjs` | `TOTAL=103 MISSING=0 ROWS=36` |
| `node D:/tmp/b06r2-oblig-check.mjs` | `sourceSentences=70 tableSentences=70 tableSeqs=36 requestedSeqs=36`；`OBLIGATIONS_MATCH: OK` |

## §1 B-01 1066 生产链与缺 Content-Length

### 1.1 卡片入口→候选/原始尺寸→选源（Y/D）：PASS

- 生产装配：`src/server/main.js:194-201` 把 `db/library/identityRepo/waterfallOf/clients/clock` 传入 `createDownloadDomain`；`src/server/download/domain.js:37-51` 用 `createCardResolver({cardOf, priority, clients, session, artistNameOf})` 与 `createHttpTransfer` 组同一服务；`src/server/http/routes.js` 末尾注册 `createDownloadRoutes({ service: download })`；`src/server/download/routes.js:10` 只调 `service.requestCard(body)`。
- 解析与选源：`download/card-resolver.js:27-38` 从适配器返回值构造 `{type:'original', size, width, height}` 与 variants；`download/service.js:123-152` 透传 `originalSize/candidates`；`:158-177` 调 `selectDownloadVersion` 并落 `lossy/stream`；`download/source-selection.js:41-48` 是唯一版本判定。
- 适配器字段：`platform/adapters/yandere.js:66-79` 增 `fileSize`＋`variants`（jpeg 同尺寸/体积/URL）；`platform/adapters/danbooru.js:35-49` 增 `fileSize/width/height`。
- 独立探针走真实 HTTP 假站点＋真实 `createMoebooruClient/createDanbooruClient/createCardResolver/createDownloadService`，不是固定 `resolveCard` 桩：`node D:/tmp/b06r3-1066-chain.mjs` → `9101 lossy=1 stream=0 ext=jpg`、`9102 stream=1`、`9103 lossy=0 stream=0`、`9201 stream=1`；`HTTP_HITS` 同时出现 `/post.json`、`/posts.json`，证明请求确经适配器。
- 用例：`tests/integration/download/1066-card-version-selection.test.js` 三条（小版/无小版超阈值/阈值内）全绿；`tests/unit/download/1066-stream-no-content-length.test.js` 两条全绿。全量输出见 `D:/tmp/b06r3-full.out`。
- 入口互斥：生产 HTTP 面只有 `requestCard`（`routes.js:10`）；`requestCard` 对已带 `url` 的进程内单位直通同一 `request()`（`service.js:186-193`），无生产调用方走该分支；未见第二套准入或第二套任务创建。

### 1.2 缺 Content-Length：PASS

- `platform/http-get.js:130-132`：`declared == null || declared === ''` → `expected=null`；仅 `Number.isFinite(expected) && expected >= 0` 才得 `expectedBytes`，不再把缺头折算成 0。
- `:147-148` 仅在 `expectedBytes !== null` 时判 `download_size_mismatch`；`:156` 返回 `contentLength: expectedBytes`（缺声明回 `null`）。
- 真实 HTTP 反例/正例结论相反：`node D:/tmp/b06r3-stream-length.mjs` → 无 Content-Length `OK bytes=3 contentLength=null`；声明 3 实收 3 `OK`；声明 5 实收 3 `THROW`。
- 观察：真实 HTTP 的「声明 5 实收 3 后连接未关」在 2 s 空闲后先报 `download_idle_timeout`，未走到 `download_size_mismatch` 行；仍是失败并进重试，不会把截断体判成功。见 §6 O-08。

### 1.3 P／未知尺寸分支：FAIL（1066-0106 未交付）

- `download/card-resolver.js:21` 对 P 站固定返回 `{url, originalSize:null, candidates:[]}`；`platform/adapters/pixiv.js` 的 pages 输出只有 `originUrl/width/height`，`rg -n "file_size|fileSize|size" src/server/platform/adapters/pixiv.js` **0 命中**（探针同次输出 `P choice: originalSize=null candidates=0`）。
- `source-selection.js:41-42`：`originalBytes=Number(null)=0` → `<= 32MiB` → `{lossy:false, stream:false}`。`transfer.js:21` 不走流式，`:41` 用 `httpGet(..., {binary:true, timeoutMs:30000})` 全量缓冲；`:15` 的非流式总时限固定 30 s。
- 实跑：`node D:/tmp/b06r3-1066-chain.mjs` → `work=9301 ... stream=0`；该任务来自真实 Pixiv 适配器响应（`HTTP_HITS` 含 `/ajax/illust/9301/pages`），不是测试桩。
- 义务原文（`seq-obligations` 1066-0106）：「若无合格同尺寸较小版本，安全流式下载原始大文件：不以旧64MiB固定上限或30秒统一总超时造成永久失败……」。P 站没有同尺寸小版，当前却恒走 30 s 全缓冲，直接撞该句；Y/D 的 `file_size` 缺失时同样落入该分支（同一路径，非仅 P）。
- 单测 `tests/unit/download/1066-static-version-selection.test.js:43` 给 P 候选人为 `size: 67108865` 才令选择器走流式；生产适配器不产出该尺寸，故该用例只证明选择器，不证明 P 生产链。
- 同一 P 分支还缺取件头：`main.js:194-201` 未向 `createDownloadDomain` 传 `headersOf`；`domain.js:20,45-50` 与 `transfer.js:10,20` 有该接缝但生产为空。对照 `preview/hd.js:174` 对 P 明确注入 `referer`，正式下载 P 原图没有任何 Referer/Cookie 注入，P 路径不可证可走。
- 结论：1066 行 `已实现` 不成立；Y/D 生产链与缺头校验已闭合，但 1066-0106 的「无小版大文件」在 P/未知尺寸上未交付。处置见 §5 B-01。

## §2 B-02 719 在飞任务终止

- 观测点：`crawl/engine.js:122-123` 账号循环起点、`:141-142` 每条记录前、`:152-157` 收尾写 `complete` 前复核；`:154` 的 `scheduler.complete(task.id)` 前有同步状态判断，已 `failed_terminal` 即返回 false、跳过 `afterTask`。
- `scheduler.complete` 的生产调用方只有 `engine.js:154`（`rg -n "scheduler\\.complete" src/server` 1 命中）；`scheduler.js:94-107` 的 `complete` 本身未加前置，但生产不可绕过 §152 的同步守卫（判断与写入之间无 await）。
- 独立驱动真实 `runTasks()`：`node D:/tmp/b06r3-crawl-inflight.mjs` → `engine-multi status=failed_terminal simCalls=1`、`engine-single status=failed_terminal simCalls=1`；终止后余下记录未处理、单记录收尾也未写回 `done`。
- 用例：`tests/integration/download/719-crawl-abort-inflight.test.js` 两条在 `pairs.similarity` 内调 `abortForArtist(1)`，再驱动 `runTasks()`；全量输出 `✔ 719 终止后在飞任务在下一观测点退出…`、`✔ 719 唯一记录收尾时任务已终止，complete 不再落 done`。
- 旧口径复跑：`legacy-direct-complete=done` 仍出现，但该探针直接调 `scheduler.complete`，绕过 `engine.js:152-157`，不是生产收尾路径；生产路径证据为上面的 `failed_terminal`。见 §6 O-05。
- 结论：B-02 **闭合**；719 行记 `已实现` 的功能面成立（账目证据列滞后见 §6 O-04）。

## §3 授权面与结构

### 3.1 追认面（http-get／adapters）复核

- `platform/http-get.js` 的可核对改动集中在 `httpStream` 的声明解析与尺寸判定（`:130-132/147-148/156`），全量 `httpGet` 的 `binary`/`egress` 面未另起第二取件实现。
- `adapters/yandere.js:66-79`、`adapters/danbooru.js:35-49` 只把平台响应字段映射为 `fileSize/width/height/variants`；下载域没有第二套 `file_size/jpeg_file_size` 解析（`rg -n "jpeg_file_size|file_size|fileSize|variants" src/server` 命中只在适配器、`card-resolver.js`、`source-selection.js` 与下载仓储，无重复解析点）。
- 未发现为通过用例而写的分支：P 分支 `originalSize:null/candidates:[]` 是生产适配器事实，不是测试桩；缺 Content-Length 的 `expectedBytes=null` 是真实响应头分支。唯一可疑的「测试形状」是 §1.3 的单测人工 P 尺寸，属于证据不足，不是产品分支。
- `crawl/engine.js` 的 3 个终止观测点是 B-02 的唯一落点；完成写点仍只有 `scheduler.complete`，未新增第二状态机或覆写层。

### 3.2 588 重下端点

- `src/server/library/routes.js:51-71`：只接受 `relPath`，从 `local_file` 取真实 `artistId/rel_path`，要求 `present===0`；`download.redownload` 回执的 `taskId/created/pending` 全部取真实任务行（`:64-70`）。
- `src/server/download/redownload.js:5-8`：按瀑布流卡片 `relPath` 命中 → `requestCard({workId,pageKey})`，与点击下载走同一 `requestCard→request()` 准入；没有新建任务入口或第二套命名。
- 用例 `tests/integration/download/588-redownload-triggers.test.js` 三条：真实落任务行且 `taskId` 等于任务行 id、重复请求沿用既有任务、非缺失文件 404 且不建任务。全量输出均绿。
- 跨批面仅为已授权的 `src/server/library/routes.js`；`redownload.js` 属下载域 B06 侧转接口，是 588 的执行侧义务，不是旁路。

### 3.3 9 行 `待依赖 @B06-M2` 逐行核

| seq | 义务段是否含前端表现 | 判定 |
|---|---|---|
| 708 | 有：「仅在用户明确点击下载时」＝点击交互由前端发起；服务端只校验 `explicitClick` | 待依赖成立 |
| 717 | 有：「任务状态角标与可展开的批量任务面板」 | 待依赖成立 |
| 718 | 有：「从正在运行的任务面板自动整理出去」「可展开历史」 | 待依赖成立 |
| 724 | 有：「保留旧项目已有的下载进度状态区域，不另外复制设计」 | 待依赖成立 |
| 732 | 有：「下载继续在后台进行，可随时查看进度」 | 待依赖成立 |
| 733 | 有：「正在下载和失败的状态保持可见，成功任务收进可展开历史」 | 待依赖成立 |
| 736 | 有：「每张独立显示已下载/未下载」 | 待依赖成立 |
| 738 | 有：「可显示当前已删除状态」「主动重新下载…立即更新为已下载」 | 待依赖成立 |
| 739 | 有：「下载进度面板的成功任务历史只显示当前程序运行期间」「可展开历史」 | 待依赖成立 |

- 逐句来源见 `artifacts/B06/m1/seq-obligations.json`；这 9 行的义务段均不是纯服务端，未发现「全在服务端却记待依赖」或「服务端未完成却记已实现」的错记；1066 的错记另列 §5。

### 3.4 719 记 `已实现`

- 719 的义务只有一句（`719-0101`）：「移除一个画师文件夹时终止该画师有关的未完成抓取和下载任务。」全部落在下载/抓取服务端；`removal.js:20-21` 同时接线两侧，`engine.js:243-257` 终止未完成任务与重扫项，`download/repository.js:105` 终止下载任务。无未交付前端段，`已实现` 成立。

### 3.5 体积口径

- `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }` 只命中 `src/server/pinyin-table.json`（266981 B）与 `src/server/tag-cn.json`（388749 B）；二者均为非代码数据表，扩展名不在钩子 11 个代码后缀集内。代码后缀 `>20000` 计数＝**0**。
- 既有审核口径已明记「JSON 数据不计代码体积」（`ledger/legacy-remediation-plan-review-second-r1.md:210`）；未在 `ledger` 找到按文件名的单独豁免登记，若主控要求逐件登记，这是账目缺口，不影响 20 KB 代码 gate。

### 3.6 四子条（按当前文件重算）

- **依赖接口不依赖实现**：fix-d 未新增 import 边；B06 相关跨模块 import 仍为 `card-resolver.js:3 → waterfall/sort-key.js#displaySourceOf`、`danbooru.js:7 → yandere.js#toPostedAtMs`、`service.js:13 → source-selection.js#selectDownloadVersion`；均为导出符号，无 `../x/internal` 路径、无读写对方内部字段。`domain.js` 只经 `transfer.js`/`card-resolver.js`/`redownload.js` 导出装配。
- **单一职责**：`source-selection.js` 移走「32MiB 版本选择」后 `selectDownloadVersion` 全失效；`card-resolver.js` 移走「卡片身份→URL/候选」后 `createCardResolver` 全失效；`http-get.js` 移走「唯一出网」后 `httpGet`/`httpStream` 全失效；`yandere.js` 移走 Moebooru 适配器后 `createMoebooruClient` 失效（`toPostedAtMs` 是 B05 既有共享导出，非本轮新增）。`service.js` 仍是门面（构造 `repo/readModel` 并转出 `panel/history`），严格共灭不完全，沿用 r2 O-03 观察，不作本轮阻断。
- **组合优先于继承**：本轮改动文件 0 个 `extends`；仓内既有 `src/server/library/rename-undo.js:6` `UndoFailure extends Error` 与 `tests/unit/web/exit-flow.test.js:51` 测试类，非本轮新增。
- **状态纪律**：快照 `stateHolders` 仅 `src/web/misc-search/artist-focus.js:4`；B06 改动文件无新增模块级可变状态。`platform/http-get.js:24` `proxyAgents` 是 B02 既有未登记 Map，按存量观察，不计本轮新增违规。
- **单文件上限**：B06 改动文件 `service.js` 7328 B、`card-resolver.js` 2652 B、`http-get.js` 9024 B、`engine.js` 16437 B、`main.js` 19981 B，均 <20000 B；`main.js` 仅余 19 B（§6 O-01）。

## §4 回归与 gate

### 4.1 定向回归

| 范围 | 命令 | 实际输出 |
|---|---|---|
| B06 下载面 | `node --test --test-timeout=120000 "tests/unit/download/**/*.test.js" "tests/integration/download/**/*.test.js"` | `tests 80 / pass 80 / fail 0` |
| crawl＋waterfall＋library | `node --test --test-timeout=120000 "tests/unit/crawl/**/*.test.js" "tests/integration/crawl/**/*.test.js" "tests/unit/library/**/*.test.js" "tests/integration/library/**/*.test.js" "tests/integration/waterfall/**/*.test.js"` | `tests 302 / pass 302 / fail 0` |

- `1066` 三条卡片入口用例、`719` 两条在飞终止用例均在上表通过（`D:/tmp/b06r3-full.out` 可直接检到 `✔ 1066 卡片入口…`、`✔ 719 终止后…`）。

### 4.2 全量

- 裸 `node --test --test-timeout=120000`（6:01 开始；AGENTS §6 的全量口径）：`tests 1585 / pass 1583 / fail 1 / skipped 1`，exit 1（输出 `D:/tmp/b06r3-full-bare.out`）。唯一失败是 `tests/unit/web/panel-selection.test.js:49`，由并行 web 批次 6:02 改写 `src/web/artist-panel/panel-selection.js` 引起，见 §4.4；B06 定向面未受影响。
- 另跑的显式 glob 集（`"tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`）为 `tests 1471 / pass 1470 / fail 0 / skipped 1`；它比裸发现少 114 条，**不作为全量 gate 证据**，只作 B06 面附加回归。
- 我未在并行改动落盘前跑一份裸全量，故本轮不能给出裸全量 0 fail 的现场；按派单「并行改动引起、注明、不计入 B06 结论」处理，B06 的 gate 以 §4.1 定向面＋§4.3 校验器/体积为准。

### 4.3 校验器与快照

| 命令 | 末行/关键输出 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `SKIP T6 无 fill.json`；`PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1318`（2 条 B05 既有 `TEST_ONLY`） |
| `node tools/export-contract.mjs --out D:/tmp/b06r3-contract.json` | `modules=284 seq=71/30 missing=2 state=1` |

### 4.4 并行写盘噪声（非 B06）

- 6:02:10—6:02:18，另一并行批次改写 `src/web/artist-panel/panel-selection.js`（1696 B）与 `ArtistPanel.vue`（16038 B），给 `writeSelection` 增加了 `message:'勾选未保存'` 回执；6:01 开始的裸全量因此在 `tests/unit/web/panel-selection.test.js:49` 失败（期望 `{ok:false,failed:[12]}`，实际多 `message`）。单跑该文件同样复现（6:04 仍失败），与 B06 下载/抓取/库域无 import 关系。
- 我在 5:57 完成的显式 glob 集为 `1470 pass / 0 fail / 1 skip`，包含 `tests/unit/web/525-*` 全部通过；它不是裸全量（少 114 条）。裸全量在 6:01 的唯一失败由 6:02 的并行改动引起，按派单「并行改动引起、注明、不计入 B06 结论」处理。见 §6 O-11。

### 4.5 账目证据层（只报事实）

- 义务句：`seq-obligations.json` `seqCount=36 sentenceCount=70 missingIds=[]`；`seq-obligations.md` 70 行 36 seq；独立重算 `sourceSentences=70 tableSentences=70`、`OBLIGATIONS_MATCH: OK`。
- `loc` 锚：`TOTAL=103 MISSING=0 ROWS=36`，全部文件存在且行非空。错锚/漂移 3 条：
  - 719 `src/server/crawl/engine.js:233` 实际是 `repository.updateRescan(...failed_retryable)`（重扫失败路径）；`abortForArtist` 在 `:243`。
  - 729 `src/server/main.js:377` 实际是 `.then(() => crawlWiring.pump());`；`download.start()` 在 `main.js:359`。
  - 739 同一 `src/server/main.js:377` 错锚，同上。
- 证据列滞后 2 条（不改账，仅报）：1066 行 `test` 未列新增的 `tests/integration/download/1066-card-version-selection.test.js`；719 行 `test` 未列新增的 `tests/integration/download/719-crawl-abort-inflight.test.js`。`rows-b06-all.csv` 与 `seq-obligations.*` 本轮哈希未变（见 §0），说明账目未随 fix-d 更新。

## §5 阻断

### B-01（1066，未闭合）：P／未知尺寸的「无小版大文件」仍非流式

- 现状：`download/card-resolver.js:21` 对 P 固定 `originalSize:null, candidates:[]`；`platform/adapters/pixiv.js` 无任何 `file_size/fileSize` 输出（`rg` 0 命中）；`source-selection.js:41-42` 因 `Number(null)=0` 判 `stream:false`；`transfer.js:41` 走 `httpGet(binary:true, timeoutMs:30000)` 全量缓冲，`:15` 的总时限就是 30 s。
- 反例（真实链路，非桩）：`node D:/tmp/b06r3-1066-chain.mjs` → `work=9301 url=https://i.pximg.net/... ext=png lossy=0 stream=0`；同次 `P choice: originalSize=null candidates=0`；`HTTP_HITS` 含 `/ajax/illust/9301/pages`，证明该结论由真实 Pixiv 适配器响应产生。
- 义务：1066-0106 要求「若无合格同尺寸较小版本，安全流式下载原始大文件：不以旧64MiB固定上限或30秒统一总超时造成永久失败」。P 站无同尺寸小版，当前却恒走 30 s 全缓冲；Y/D 的 `file_size` 缺失时同路径。该句不成立，1066 行记 `已实现` 也不成立（服务端未完成却记已实现，按派单 §2.2 口径阻断）。
- 并证：同一 P 路径的生产取件未注入 `headersOf`（`main.js:194-201` 未传；`domain.js:20,45-50`、`transfer.js:10,20` 有接缝；`preview/hd.js:174` 对 P 注入 `referer`）。即使把 `stream` 置真，P 原图的 Referer/Cookie 仍无来源，生产链不可证可走。
- 处置（不改产品代码，由主控派整改）：1066 行应改 `未实现`（缺口在本批服务端，不是 @Bxx 依赖；若主控另排期，才按 §6.1 写依赖批次）；修法应在**不伪造尺寸**的前提下，对「无小版且尺寸未知」走流式（或先用 HEAD/Content-Range 取得真实长度），并把 P 取件的 `headersOf` 接到生产组合根；补一条真实适配器→`stream=1` 的 P 用例，及一条 P 取件头断言。修后按增量重审。

## §6 观察

- **O-01** `src/server/main.js` 19981 B／20000 B，仅余 19 B。M2 的面板/事件接线必然再改组合根，编码前须按功能边界拆出接线模块，否则下一次提交被钩子拒绝。
- **O-02** 账目 729／739 的 `main.js:377` 仍是错锚；实际 `download.start()` 在 `main.js:359`，`:377` 是抓取 `pump()`。属账目修订，主控处理。
- **O-03** 719 的 `crawl/engine.js:233` 因 fix-d 增行漂移，现指向重扫失败写；`abortForArtist` 在 `:243`。同上，只报不改账。
- **O-04** 1066 行 `test` 未列新增集成用例、719 行 `test` 未列新增在飞终止用例；两份账目哈希与 r2 相同，fix-d 的证据未回填。另 738 行 note 仍写「主动重下 HTTP 入口执行归 @B06-M2」，而 588 端点（fix-c）已交付该服务端入口；状态仍因 UI 待依赖，但 note 已陈旧。按 2026-11-17 裁定，回填随施工报告同轮核，主控应在收口时补齐。
- **O-05** `scheduler.complete`（`scheduler.js:94-107`）本身不判 `failed_terminal`；生产只有 `engine.js:154` 一个调用方，且判断与写入同步无 await，当前不复现复活。旧探针直接调 `complete` 仍得 `done`，不代表生产路径；若未来新增调用方，应把守卫下沉到 `complete` 或禁止外部调用。
- **O-06** `platform/http-get.js:24` `proxyAgents` 是模块级可变 Map、未登记 `@state-holder`；B02 既有，非本轮新增。存量登记审/整改审处理。
- **O-07** `headersOf` 目前无生产或测试注入方：`domain.js:20` 接收、`transfer.js:10,20` 使用，`main.js:194-201` 未传。属最高要求 4 的候选信号；与 §5 B-01 的 P 取件头缺口同源，M2 要么接线要么删除该参数，不留「以后可能」。
- **O-08** 真实 HTTP 的截断体（声明 5 实收 3、连接未关）先报 `download_idle_timeout`，未走到 `download_size_mismatch`；结果仍是失败并进重试，不影响「不把截断判成功」。若要求错误分类精确，可在 M2 统一错误标签。
- **O-09** `service.js:60-61` 仍构造 `repo/readModel`、`:206-207` 转出 `panel/history`；门面跨「执行」与「读模型」两个问题，严格共灭不完全。r2 O-03 沿用，M2 可把构造移到 `domain.js`，让 `service` 只收已构造依赖。
- **O-10** 两件 >20000 B 的 JSON 数据表未在 `ledger` 按文件名单独登记；代码后缀计数 0，钩子不拦 JSON。若主控要求逐件豁免登记，应补账；不影响本批代码 gate。
- **O-11** 6:01 裸全量的唯一失败 `panel-selection.test.js:49` 由并行 web 批次 6:02 改写 `src/web/artist-panel/panel-selection.js` 引起（新增 `message` 字段未同步测试）；6:04 单跑仍复现，非 B06。5:57 显式 glob 集为 1470/0/1（非裸全量），B06 定向面全程绿。

## §7 五项判定

1. **功能完整：FAIL。** 35/36 seq 成立；1066 的 P/未知尺寸「无小版大文件」仍走 30 s 全缓冲（§5 B-01），1066-0106 不成立，且 1066 记 `已实现` 不成立。其余 35 seq 含 9 行有效 `待依赖 @B06-M2`、588 真实任务行、719 生产终止路径均有可运行证据。
2. **模块化：PASS（观察）。** 新增 import 均为导出符号；本轮文件无新增 `extends`、无新增未登记可变状态；`source-selection`/`card-resolver`/`http-get` 的共灭面可一句话答清。`service.js` 门面跨读模型（O-09）与 `main.js` 19 B 余量（O-01）为观察。
3. **禁止补丁套补丁：PASS。** 版本选择唯一 `source-selection.js`，流式取件唯一 `http-get.js#httpStream`，卡片解析唯一 `card-resolver.js`，719 完成写点唯一 `scheduler.complete`；未见覆写、旁路、兼容层或第二套准入。
4. **禁止给不存在的东西加判定：PASS（观察）。** 缺 Content-Length 不再伪造 0；无测试专用产品分支。`headersOf` 无注入方（O-07）与 `scheduler.complete` 无自身守卫（O-05）是候选信号，当前不构成阻断。
5. **必须留下良好的修改空间：PASS（风险）。** `workId`/`sourcePid`、`D_` 归一、下载态、扩展名回写各只有一处表示；P 缺口只需在既有 `source-selection`/`transfer` 接缝补分支，不改第二套事实。`main.js` 仅余 19 B 是 M2 的硬约束（O-01）。

**总判：FAIL。** 本轮增量：B-01 的 Y/D 生产链、缺 Content-Length 修正均闭合；B-01 的 P/未知尺寸分支未闭合；B-02 闭合。阻断 1 条（B-01），观察 11 条不混入阻断数。

B06_M1_BUILD_REVIEW: PASS 35 / FAIL 1
