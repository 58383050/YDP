# B06 M1 整改 r1-D（一审 r2）：B-01 / B-02

判定口径：`artifacts/B06/review/B06-m1-build-first-r2.md`（PASS 34 / FAIL 2）。
本单只治 B-01（1066 小版/流式生产链、缺 Content-Length 误判）与 B-02（719 在飞任务终止）。

## §B-01 1066 小版/流式生产链与缺 Content-Length

红态（整改前，一审原探针）：
- `node D:/tmp/b06r2-stream-nolength.mjs` → `THROW download_size_mismatch`（合法分块响应被误杀）。
- `node D:/tmp/b06r2-1066-card-probe.mjs` → `created=true stream=0 lossy=0 ext=png`，`CARD_PATH_STREAM_TRIGGERED=false`。

根因与唯一改点：
- 适配器未输出尺寸/小版：`adapters/yandere.js:70-76` 增 `fileSize` 与 `variants`（`file_size/jpeg_url/jpeg_file_size/jpeg_width/jpeg_height`）；`adapters/danbooru.js:42-44` 增 `fileSize/width/height`。平台字段只在此解析，未在下载域复制解析。
- 解析面只回 URL：`download/card-resolver.js:12-38` `choiceOf()` 产出 `{url, originalSize, candidates:[original,...variants]}`，P 站无尺寸事实时如实 `null/[]`，不伪造。
- 选择面消费既有 `source-selection.js`（未改判据），由 `service.js:123-152` 的 `resolveCardUnit` 带候选进入同一 `request()`。
- 缺声明被折算成 0：`platform/http-get.js:129-132` 仅在 `content-length` 真实存在且可解析时校验；`:147` 按真实声明判 `download_size_mismatch`，`:156` 回 `contentLength=null`（不伪造 0）。

绿态证据：
- `node D:/tmp/b06r2-stream-nolength.mjs` → `OK {...,"bytes":3,"contentLength":null}`。
- `node D:/tmp/b06r2d-1066-card-probe.mjs` → `work=101 stream=0 lossy=1 ext=jpg`；`work=102 stream=1 lossy=0 ext=png`；`work=103 stream=0 lossy=0`；`CARD_PATH_SMALL_VERSION_TRIGGERED=true`、`CARD_PATH_STREAM_TRIGGERED=true`、`CARD_PATH_UNDER_THRESHOLD=true`。
- 原 card 探针（`b06r2-1066-card-probe.mjs`）仍红：它注入固定 `resolveCard` 桩，绕过生产链，不能作为证据；副本 `b06r2d-*` 的差异＝改为驱动真实 `createCardResolver`＋真实 `requestCard`（假 HTTP 站点＋真实 Moebooru 适配器）。
- 用例（新增）：
  - `tests/integration/download/1066-card-version-selection.test.js`：HTTP 假站点→适配器→解析→服务→任务行；小版 `lossy=1/stream=0/ext=jpg` 且目标路径 `.jpg`；无小版超阈值 `stream=1`；阈值内两者皆 0。
  - `tests/unit/download/1066-stream-no-content-length.test.js`：无声明接收 3 字节且 `contentLength=null`；声明 5 只收 3 仍 `download_size_mismatch`（校验未被关掉）。

变异取证：把 `http-get.js` 的 `expected` 改回 `Number(declared)` → 无声明用例转红 `Error: download_size_mismatch`；恢复后 2/2 pass。把 `source-selection.js` 的小版分支置假、流式置假 → 卡片用例 `pass 1 / fail 2`；恢复后 3/3 pass。

## §B-02 719 在飞任务终止

红态（整改前，一审原探针）：`node D:/tmp/b06r2-crawl-abort-probe.mjs` →
`after abort: failed_terminal` 之后 `after scheduler.complete (in-flight task tail): done`，在飞任务收尾把终态写回 `done`；`719-crawl-terminates.test.js` 只读一次状态、不驱动收尾。

改法（仅 `crawl/engine.js`，三处观测点，无第二状态机）：
- `:122-123` 账号循环起点：已 `failed_terminal` 即退出。
- `:142-143` 每条记录前：已终止或到让位边界即退出。
- `:153-154` 收尾：`scheduler.complete` 前复核真实状态，已终止则不发起完成（`complete` 仍是唯一完成写点）。

绿态证据：
- `node D:/tmp/b06r2d-crawl-abort-probe.mjs` → `two-records {"simCalls":1,"status":"failed_terminal"}`、`one-record {...}`、`INFLIGHT_ABORT_TERMINAL=true`（驱动真实 `runTasks()` 收尾）。
- 新增 `tests/integration/download/719-crawl-abort-inflight.test.js` 两条：多记录在第二条前终止（只处理 1 条）与唯一记录收尾后终态均 `failed_terminal`；原 `b06r2-crawl-abort-probe.mjs` 为手工 emulation（直接调 `scheduler.complete`），复现旧缺陷，不代表 engine 路径，绿证据用 `b06r2d-*` 副本。

变异取证：删除 `:153` 完成前复核 → 用例 `actual:'done' expected:'failed_terminal'`；恢复后 2/2 pass。

## §跨批改动（逐文件，含追认申请）

- `src/server/crawl/engine.js`（§2 已授权）：仅上述 3 个观测点；B04 crawl 用例 350/350 通过（含 `tests/unit/crawl`、`tests/integration/crawl`）。
- `src/server/platform/http-get.js`（**不在 §2 授权清单，申请追认**）：仅 `httpStream` 的声明解析与尺寸判定（`:129-132/147/156`）；既有 `arrayBuffer()` 全量路径与语义未改。理由：B-01 要求「缺依据不伪造 0」，而 `http-get.js` 是唯一出网权威，下载域不得另写取件。
- `src/server/platform/adapters/yandere.js:70-76`、`danbooru.js:42-44`（**不在 §2 授权清单，申请追认**）：补平台响应的尺寸/小版字段，供卡片解析产出候选。理由：B-01 要求生产链真实产出小版，适配器是平台字段唯一解析点；在下载域重解析即第二套实现。B02 适配器用例 5/5 pass，全量 0 fail。
- `tests/unit/download/_fixture.js`（MUTATE 内）：`createDownloadService` 透传 `resolveCard`，供卡片链用例复用既有夹具，无产品逻辑。
- 未改 `src/server/waterfall/repository.js`、`src/server/library/_fixture.js`（后者实际路径为 `tests/integration/library/_fixture.js`，本单未用）。

## §回归与 gate

| 项 | 命令 / 证据 | 结果 |
|---|---|---|
| 定向 | `node --test --test-timeout=60000 "tests/unit/download/**/*.test.js" "tests/integration/download/**/*.test.js"`（`fix-d-targeted.txt`） | tests 80 / pass 80 / fail 0 |
| B04/B05 回归 | crawl(unit+integration)、waterfall、platform、library（`fix-d-regression.txt`） | tests 350 / pass 350 / fail 0 |
| 全量 | `node --test --test-timeout=60000`（`fix-d-full-rerun3.txt`） | tests 1585 / pass 1584 / fail 0 / skip 1 |
| 体积 | 11 扩展名递归 `>20000`；`main.js` 实测 19981 B（未改） | OVER_COUNT=0 |
| 校验器 | `verify-batch-plan` / `verify-schedule` / `verify-batch-table B06` / `verify-readers` | `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1318` |
| 归属快照 | `node tools/export-contract.mjs --out artifacts/B06/m1/contract-fix-d.json` | `modules=284 seq=71/30 missing=2`（124,125）`state=1` |

全量说明：前两次尝试分别出现 `tests/unit/web/525-*` 与 `tests/unit/platform/egress-whitelist.test.js` 失败，根因为另一并发会话在 5:35—5:41 改写 `src/web/misc-search/**` 与 `tests/unit/web/525-*`（缺 `bindSearch` 导出、文件在扫描中被重命名）；同一时刻单跑 `525-search-session.test.js` 为 6/6 pass。`src/web` 稳定后复跑（rerun3）0 fail。

## §五项表态

1. 功能完整：B-01（生产链、缺声明、扩展名一致）与 B-02（在飞终止）均有可运行证据；seq 708/712/720/723/724/725/727/737/738/739/1030/1031/1066/1070 的定向用例全绿。
2. 模块化：未新增 `extends`；无新增全局/模块级可变状态；改动落在既有唯一权威点（http 取件、平台解析、引擎观测点），下载域未复制取件或解析。
3. 禁止补丁套补丁：未加旁路/覆写/兼容层；完成写点仍唯一（`scheduler.complete`），引擎只加终止观测；未后置迁移修基线。
4. 禁止给不存在的东西加判定：未放公开面；尺寸校验只在有真实声明时进行，删除了「缺声明折算 0」的伪依据；无不可达分支、无「以后可能」回退。
5. 修改空间：每处改动为最小观测/字段增量，候选→选择仍走既有单一函数；小版与响应尺寸只在一处表示。

B06_M1_FIX_D: DONE 2 / PARTIAL 0
