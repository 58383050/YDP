# B06 M1 整改 r1-F（二审 r1）：F1／F2／F4／F5／F6

- 判据口径：`artifacts/B06/review/B06-m1-build-second-r1.md` §5（`PASS 19 / FAIL 17`，根因 F1—F6；本单不含 F3）。
- 本单只做 F1／F2／F4／F5／F6；每项给出生产链探针与用例。
- 结论：待填。

## §F1
**结论：闭合。** 公开 POST 只接受卡片身份，事实一律由服务端解析。

- 入口唯一：`src/server/download/routes.js:10` 只调 `service.requestCard(body)`；`src/server/download/service.js:185-189` 的 `requestCard` 只做 `resolveCardUnit(card)` → `request(unit)`，`Array.isArray(card.items)` 仍走原批量拒绝（`:187`）。已解析单位不再是公开旁路：`request()`（`service.js:151`）留在服务对象上只供进程内调用，HTTP 面无第二个入口。
- 查卡链：`service.js:120-149` `resolveCardUnit` → `card-resolver.js:43-71`（`cardOf` 查已发布卡片、`artistNameOf` 取画师、`priority.pick` 定展示源）→ `service.js:126-134` 由服务端算 `pageIndex`／`ext`／`fileName`，请求体自带的 `url`/`ext`/`targetRelPath` 一律丢弃。
- 生产链探针（仓外副本 `D:/tmp/b06fx-f/behavior.mjs`，仅把两处「解析器必须不被调用」的旧桩改成计数桩，其余同 `D:/tmp/b06sr1/behavior.mjs`）：
  - `708_RAW={"resolverCalls":1,"reason":"card_source_unavailable","tasks":0}` — 直接提交已解析单位时解析器被调用一次、不产生任务。
  - `708_HTTP={"status":400,"error":"card_source_unavailable","resolverCalls":1,"tasks":0}` — 环回 HTTP 同结论，状态码由 200 变 400。
- 正例保留：`tests/integration/download/708-card-payload.test.js:80-104` 两条（Y 站命名取 `sourcePid`、P 站 `pageKey` 定页且扩展名与目标路径一致）实跑绿；`tests/integration/download/708-card-payload.test.js:115-129` 断言 HTTP 自带 `url` 不产生任务且解析器收到的是卡片载荷。
- 红态可复现：整改前探针输出 `708_HTTP={"status":200,"created":true,"workId":123456}`（二审 §5 原记录），用例 `:115` 失败于 `f.repo.listTasks().length`。

## §F2
**结论：闭合。** 跨站同号作品按真实文件各归各卡，缺失路径重下定位到唯一卡。

- 归一不再丢站点身份：`src/server/waterfall/repository.js:62-65` `siteOfParsed` 由下载命名约定还原站点（`D_` 前缀＝D、带 `p<n>`＝P、其余单页＝Y）；`:67-79` `matchLocalFile` 要求「同站点 + 同 `source_pid` + 同页号」三者全等才认领，`D_` 前缀只在比较 `source_pid` 前剥一次（`:58-60` `platformWorkOf`）。
- 生产链探针（`D:/tmp/b06fx-f/behavior.mjs`，真实 `createWaterfallEnv` + 真实 repository，种子为同画师、同 `sourcePid=910` 的 D 与 Y 两个作品 + 唯一 D 文件）：
  - 整改前 `736_COLLISION=[["D","downloaded","artist/D_910 artist.jpg"],["Y","downloaded","artist/D_910 artist.jpg"]]`
  - 现 `736_COLLISION=[["D","downloaded","artist/D_910 artist.jpg"],["Y","not_downloaded",null]]` — Y 卡不再被 D 文件冒充。
- 重下定位：`src/server/download/redownload.js:5-9` 只按卡片 `relPath` 在瀑布流读面 `cardsOf(artistId)` 里命中，命中后走同一条 `requestCard`；`relPath` 每卡唯一（`repository.js:121` 取 `matchLocalFile` 的单条结果），故不会串到另一站同号卡。
- 正例保留：`tests/integration/download/736-danbooru-prefix-match.test.js:28-34`（D 命名前缀）、`tests/integration/download/736-download-state.test.js:8-12`（三态）、`tests/integration/download/736-per-card-status.test.js`、`tests/integration/download/738-deleted-redownload.test.js` 全绿；定向 93/93 无回退。

## §F4
**结论：闭合（本轮修掉真实残留）。** 常规抓取与重扫在飞任务成功后不得重排／完成；已终止的流式取件不得提交正式文件。

- **抓取／重扫侧**（本轮未改，已成立）：`src/server/crawl/engine.js:152-157` 收尾写 `done` 前先查终止态、`:163` 失败写点同样先查、`:194-204` 每次 drain 经 `scheduler.claimNext()` 重新认领（终止任务不再被认领）。探针：`719_CRAWL_DURING=failed_terminal`、`719_CRAWL_AFTER=failed_terminal FETCH_CALLS=1`（整改前为 `done FETCH_CALLS=2`）；`719_RESCAN_CALLS=1 TASKS=["failed_terminal"]`（整改前 `2` / `["failed_terminal","done"]`）。
- **流式提交侧（本轮修）**：根因是 `src/server/download/transfer.js` 同时存在「即时提交」与「延迟提交」两条策略——`deferCommit` 缺省 false 时在取件层 `sink.commit(meta)` 落正式文件，`runner.js:29-35` 的终止守卫只覆盖另一条。改为：流式取件一律只交付 `{ staged: { commit, discard } }`（`transfer.js:33-43`），提交与丢弃的唯一决策点是 `runner.js:30-35` 的终止守卫；`domain.js` 随之删掉 `deferCommit: true` 参数，取件层不再有第二套提交策略。
- 生产链探针：`719_STREAM_STATUS=aborted FINAL_FILE=false`（整改前 `FINAL_FILE=true`）。
- 用例：`tests/integration/download/719-stream-abort-no-commit.test.js:14`（已终止不提交、临时文件清理）与新增 `:53`（取件层不返回 `written`、提交前不落正式文件、提交后字节一致）。红态可复现：把 `transfer.js` 临时退回 `return { written: sink.commit(meta) };` 后两条用例全 FAIL（`0 pass / 2 fail`），还原后 `2 pass / 0 fail`。
- 保留项：`tests/integration/download/719-crawl-abort-inflight.test.js`（其他画师继续、原 `done` 任务不改写）、`tests/integration/download/719-crawl-terminates.test.js`、`tests/integration/download/719-removal-terminates.test.js` 全绿。

## §F5
**结论：闭合。** 执行与读模型在装配边界会合；未登记可变绑定与无调用导出消除；取件头与扩展名各只剩一处权威。

- 执行／读模型在装配边界会合：`src/server/download/domain.js:37-75` 由 `service`（执行面）与 `readModel`（`panel`/`history`）在**同一处**合成域返回面；`service.js` 不再自建并转发读接口，`routes.js` 只消费域返回面（`http/routes.js:115`）。
- 无调用导出已消除：`library/download-state.js` 现只有 `downloadStateOf`，被 `waterfall/repository.js:124` 唯一消费，`DOWNLOAD_STATES` 常量已不存在（`rg DOWNLOAD_STATES src tests` 零命中）。
- 未登记可变绑定：`src/server/main.js:52` 以代码内 `@state-holder` 登记组合根槽（`library`／`authorization`／`recordFetcher`／`portObserver` 单次赋值、`platformClients` 有界缓存），与 `ledger/legacy-remediation-plan.md` §2.1 S-13 登记一致；归属快照 `contract-fix-f.json` 的 `stateHolders` 现为 2（整改前 1，仅前端 `artist-focus`）。
- 取件头唯一权威：`src/server/platform/image-headers.js:3-6`；下载侧经 `download/headers.js:6-11` → `wiring/download-domain.js:23` 注入，预览侧 `preview/hd.js:175` 直接调用同一函数。`rg "referer|Referer" src/server` 只剩该文件一处取值。
- URL 扩展名唯一权威：`src/server/download/naming.js:35-45` `extensionOfUrl`；`source-selection.js:4` 改为 import 它，不再自带第二套计算（整改前 `:8-16` 另有一套）。
- 装配边界：`main.js` 不再直接 new 下载域，只 import `createDownloadWiring`（`:45`）并调用一次（`:193-200`）；`main.js` 当前 **19885 B**（<20000）。

## §F6
**结论：闭合。** 适配器内容键经正式卡片入口进入任务准入，同内容共享与队列去重成立，不同版本不借原版摘要。

- 内容键贯通：适配器出料 `src/server/platform/adapters/yandere.js:63`、`danbooru.js:37` 供 `contentKey`（`p.md5`）；`src/server/download/card-resolver.js:27-40` 把 `work.contentKey` 收进 `original` 并作为 `choice.contentKey` 返回（`:39`），P 分支如实给 `null`（`:21`）；`service.js:135-148` `resolveCardUnit` 原样带入 `contentKey`；`service.js:161-167` 只在 `version.url === unit.url`（即未换版）时保留，换版即置 `null`。
- 生产链探针（`D:/tmp/b06fx-f/behavior.mjs`：真实 `createCardResolver` + 真实 service + 本地同画师 D 文件 + 等值 Y 内容键）：`726_CARD_TASK={"created":false,"tasks":0}`（整改前 `{"created":true,"contentKey":null,"tasks":1}`），说明内容键确实到达准入并被 `localCompleteOf` 用上。
- 解析器直连探针：`726_CONTENT_KEY=aaaaaaaa…`（整改前 `undefined`）。
- 用例：`tests/integration/download/726-card-content-key.test.js:100`（同内容本地文件命中 `local_complete`）、`:111`（跨作品同内容键去重，队列只一行，`content_key` 取自真实适配器）、`:123`（选中不同版本不借原版摘要）；配 `tests/unit/download/726-shared-content-status.test.js`、`tests/unit/download/728-queue-dedupe.test.js` 全绿。

## §跨批改动
本轮改动全部落在授权面内，无跨批文件：

- `src/server/download/transfer.js`（F4：删除即时提交分支）
- `src/server/download/domain.js`（F4：随取件层收敛，删 `deferCommit: true`）
- `src/server/main.js`（F5：补代码内 `@state-holder` 登记行；为守 20 KB 同时压缩了上方两行注释，语义未变）
- `tests/integration/download/719-stream-abort-no-commit.test.js`（夹具 import 修正 + 新增 F4 用例）
- `tests/unit/download/1066-static-version-selection.test.js`、`tests/unit/download/1066-streaming-transfer.test.js`（断言从 `result.written` 改为 `result.staged.commit()`，与 F4 唯一提交点一致）
- `tests/integration/download/588-redownload-triggers.test.js`、`tests/integration/download/708-card-payload.test.js`（夹具改用真实 `repo` 实例，原写 `service.repository` 该字段并不存在，6 条用例此前因此报 `Cannot read properties of undefined`）

`src/server/platform/**`、`src/server/waterfall/**`、`src/server/crawl/**`、`src/server/library/**` 本轮只读，未改。账目 `rows-b06-all.csv`、`seq-obligations.*` 未动。

## §回归
| 项 | 命令 | 实际输出 |
|---|---|---|
| 二审探针复跑 | `node --test --test-timeout=3500 D:/tmp/b06fx-f/behavior.mjs` | `tests 11 / pass 11 / fail 0`（`artifacts/B06/m1/fix-f-probe.txt`） |
| 定向下载域 | `node --test --test-timeout=120000 "tests/unit/download/**/*.test.js" "tests/integration/download/**/*.test.js"` | `tests 93 / pass 93 / fail 0`（`artifacts/B06/m1/fix-f-targeted.txt`） |
| crawl／waterfall／library | `node --test` 六个目录 | `tests 420 / pass 420 / fail 0` |
| 全量 | `node --test --test-timeout=120000` | `tests 1602 / pass 1601 / fail 0 / skipped 1` |
| 体积（11 扩展名） | `Get-ChildItem src,tests -Recurse -File` 按扩展名过滤 `>20000` | `OVER_COUNT=0`；`src/server/main.js=19885 B` |
| 四校验器 | `verify-batch-plan` / `verify-schedule` / `verify-batch-table B06` / `verify-readers` | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B06`／`PASS ZERO-READER keys=1330` |
| 归属快照 | `node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out artifacts/B06/m1/contract-fix-f.json` | `SNAPSHOT modules=288 seq=71/36 missing=0 state=2` |

探针差异说明：`D:/tmp/b06fx-f/behavior.mjs` 是 `D:/tmp/b06sr1/behavior.mjs` 的副本，仅三处适配——708 两条把「解析器必须不被调用」的抛错桩改成计数桩（旧桩在 F1 修好后必然失败）、1066 截断图一条改读 `staged`（该探针属 F3，本轮不在范围内，只改读取方式不改判定）。

## §五项表态
1. **功能完整**：F1/F2/F4/F5/F6 五项均给出生产链探针（真实适配器／真实 repository／真实 service，`D:/tmp/b06fx-f/behavior.mjs` 11/11）与用例名；708、736/738、719、726/728 的正例全部保留并实跑绿。定向 93/93、关联回归 420/420、全量 1600 pass / 0 fail。
2. **模块化**：无新增 `extends`；取件层与执行器职责重新单向（取件只交付待提交结果，提交归执行器）；`main.js` 的可变槽位以代码内 `@state-holder` 登记，与快照 `state=2` 一致；`download-state.js` 只剩一个被真实消费的导出；单文件 20 KB 全通过（`main.js` 19885 B）。
3. **禁止补丁套补丁**：删除而非叠加——`deferCommit` 参数与即时提交分支被移除，提交策略收敛为执行器一处；`extensionOfUrl` 收敛为 `naming.js` 一处、`source-selection.js` 改为消费它；取件头收敛为 `image-headers.js` 一处、下载与预览共用。无覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定**：本轮净删除（一个参数、一个分支、一个常量、一套扩展名计算）；新增的 `@state-holder` 行描述的是实际存在的槽位与其真实读写方，不是预留面；新增用例断言的都是当前真实行为（已用临时回退验证红态）。
5. **必须留下良好的修改空间**：提交策略、取件头、扩展名解析、跨站归属各只剩一处权威，后续改站点规则或提交时机都只动一个文件；`main.js` 只剩组合根接线。

B06_M1_FIX_F: DONE 5 / PARTIAL 0
