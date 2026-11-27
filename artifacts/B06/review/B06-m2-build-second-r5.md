SECOND_REVIEW_FULL: FAIL/1

# B06 M2 施工复审 r5

## 0 派单越界检查

派单越界检查：无

原单规定审核对象、范围、独立核验和报告格式。引用的 r4 报告提供复核入口，T4 施工申报提供比对对象，均未替代审核结论或指定改法。写入范围与报告路径、17 条 seq 一致。`node tools/check-dispatch.mjs --strict D:/tmp/b06-m2/dispatch-codex-r5.md` 输出 `five-lines=11`、`scope BATCH=B06 … MUTATE=1 条`、`method-words=0`，三项均 PASS。

## 1 R1/R3/R4/R7/R9 闭环复核

原样执行 `node --test --test-reporter=spec D:/tmp/b06-m2/ui-r4-redownload-state.test.mjs D:/tmp/b06-m2/domain-r4.test.mjs D:/tmp/b06-m2/buffered-retry-r4.test.mjs`，1 PASS、5 FAIL、退出 1。五个 FAIL 来自旧探针对 r4 缺陷行为的断言。下表区分反转结果、正向复验和本轮剩余阻断。临时库和故障注入局限于 `D:/tmp/b06-m2`。

| 根因 | 独立证据 | 判定 |
|---|---|---|
| R1 状态提交先后 | 原探针得到 `actual: downloaded, expected: deleted`。当前 Vue 探针 `LATEST_REQUEST_FAILED captured_200=downloaded later_http=503 card=downloaded requests=2`，另有 `SAME_VERSION_RETAINS version 1 1 downloaded`。源码 `download-states-api.js:25–37` 按已应用成功序号和视图版本放行。 | 闭合 |
| R3 暂存失败—重试 | 原探针在读取旧残留时分别得 `ENOENT` 和 `parts[0] === undefined`。正向探针输出 `BUFFERED_RETRY_PART first=failed retry=completed final=true residual=false rot=90`。原探针的 `CLEANUP_POSITIVE status=failed retry_timers=1 unhandled=0` 仍 PASS。部分写入统一经 `writer.js:27–39,78,100`。 | 闭合 |
| R4 库重下拒绝 | `library/routes.js:63–80` 保留真实记录与匹配错误检查，仅对真实重下结果做投影。不存在 `!result.accepted`；`download/routes.js:10–13` 仍消费通用下载的批量拒绝。库暂缓、查无来源 404 和正式入队都由 §2 用例覆盖。 | 闭合 |
| R7 等待意图提交身份 | 原探针反转为 `WAITING_ROW_REUSE old_revision=1 new_revision=2 … row_after={"workId":223,"pageKey":"p0","tier":4,"angle":180} tasks=0`、`OLDER_CLICK newer_click=4/180 final_file=画师甲/4/yande.re 224.jpg angle=180`。SQL 保留行世代，调度只传仓储返回的 `workId/pageKey/tier/angle`，无旧 `retryRevision` 泄漏。但旧等待定时器可以在新点击的解析期间取得更大的序号，按旧档位建单，并对新点击回报已暂缓。见 §5 的真实 HTTP 与 SQLite 反证。 | **FAIL，原根因仍在** |
| R9 死公开面 | 实际导入模块的命名导出只有 `createDownloadStateSync`。裸查询 `download-states-api.js:4` 为私有，同文件 `:28` 调用；生产消费者 `WaterfallPage.vue:90,186,375` 走工厂。 | 闭合 |

## 2 T4 与直接消费方联动

独立执行 `node --test --test-concurrency=4 --test-reporter=spec`，传入 CSV `test` 列按 `; ` 分割去重的 27 个文件，再加下列 20 个直接消费与集成用例。合计 **47 文件、112 PASS、0 FAIL、0 skip**。

- `tests/integration/library/routes.test.js`、`tests/integration/server/db.test.js`。
- `tests/integration/download/{1066-temporary-source-wait,1066-empty-response-not-delisted,1066-response-bound-version-race,1066-pixiv-unknown-size,719-stream-abort-no-commit,719-removal-terminates,726-card-content-key,736-download-state,736-per-card-status,736-deleted-preview-premise}.test.js`。
- `tests/integration/waterfall/{684-baseline-entry-points,684-cold-start-baseline,684-shared-cursor-broadcast}.test.js`。
- `tests/unit/download/{1066-streaming-transfer,1066-stream-truncated-admission,712-no-batch-download,712-single-batch-gate}.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。

独立跑 `node --test --test-reporter=spec D:/tmp/b06-m2/ui-r5-positive.test.mjs D:/tmp/b06-m2/buffered-retry-r5-positive.test.mjs`，两文件分别 10 PASS、1 PASS。前者沿用 r4 的 Vue 组件、真实运行方法、回环 HTTP 与 SSE 探针，按目标行为断言并增补面板 503/200 交错。正常交互覆盖卡片和预览点击、重复请求、本地保存、分页、新旧成功响应、严格筛选、进度面板开合、重连和历史。观测 `PAGINATION_RACE … count:42 => … count:42`、`PANEL_RECONNECT_GETS 1`、`PANEL_503_THEN_200 history=1 lossy=true error=false`；写件探针走真实 runner 和重试，输出见 §1。仓内测试的范围之外，源暂缓交叠仍有 §5 的 R7 反证，联动必审项因此未通过。

另跑 `node --test --test-reporter=spec --test-name-pattern 'library redownload returns accepted waiting|production stream and buffered transfers' D:/tmp/b06-m2/domain-r3.test.mjs`，2 PASS。输出 `LIBRARY_REDOWNLOAD_DEFERRED status=200 held=true then_task=1` 与 `REAL_PROGRESS stream 4065/8130 buffered 4065/8130 progress_events 2`。这两支经过实际库重下适配和取件层，补足仓内正向用例的调用证据。

## 3 账目与门禁

- 用 `Import-Csv` 读 `rows-b06-m2.csv`，对照 `fill.json.rows[seq]` 的 `id/loc/ev/status/depends`。按派单比对 seq 集合与顺序，逐个打开 loc 文件和行号并核对证据文件存在。实测 `ROWS=17 FIELD_DIFF=0 LOC=48 LOC_BAD=0 EVIDENCE_MISSING=0`。T4 校准的 `writer.js:74`、`writer.js:42`、`service.js:206` 分别是缓冲正式写、共同提交、单卡请求入口。账目一致性通过，R7 功能例外见 §5。
- 用基线 848 条路径和 SHA-256 逐件对账。纳入 `src/tests` 与申报的账目和快照，`BASELINE_add=31 CLAIM=31 DIFF=0`、`BASELINE_mod=55 CLAIM=55 DIFF=0`、`BASELINE_del=1 CLAIM=1 DIFF=0`。其中 `src/tests` 新增 29、修改 54、删除 1。r4 的清单缺项已校正。
- `node D:/tmp/b05-fp.cjs` → `FILE=874 BYTES=61266 SHA=156c96d6d291e7de130ba412f5bb25ffd86d3020ef154e51a901577bf493e7d2`，与 T4 一致。以钩子的代码后缀及 20000 B 阈值扫描，`CODE_COUNT=0`，`WaterfallPage.vue=19631 B`、`DownloadPanel.vue=6998 B`。
- `node tools/export-contract.mjs --out D:/tmp/b06-m2/contract-r5.json --seqs 23,30,54,61,71,73,83,87,89,708,717,718,724,732,733,738,739` → `modules=316 seq=83/17 missing=0 state=5`，与交付快照 SHA-256 同为 `7c3112de1be4f456ce9e5afd75abc0bde0c91843eaec89449500ce6968556751`。
- 四条末行核验分别为 `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1362`。

## 4 模块化与状态纪律

仅核 T4 触及的实现与直接消费方。以当前快照找调用边，回源码判定职责。各模块移走其负责的问题后，会一起失去下列输出。

| T4 文件 | 同一职责下的输出与调用方 |
|---|---|
| `download-states-api.js` | 移走瀑布流已加载卡片的状态同步，查询与合入一并失效。唯一工厂出口由 `WaterfallPage.vue` 初始化和消费。 |
| `DownloadPanel.vue` | 移走进度面板，状态获取、运行列表和历史展示一起失效；App 控制挂载，面板事件/API 通过公开契约接入。 |
| `writer.js` | 移走正式下载落盘，worker 的缓冲写、domain 的流式 sink、边车提交与暂存回收一起失效。`stageFile`、`safeUnlink` 未对外导出。 |
| `library/routes.js` | 移走图库服务及路由装配，图库的 HTTP 出口及服务消费均失效。本次变化只收缩重下结果的 HTTP 投影。 |
| `029_download_deferred.sql` | 移走等待记录的 schema，仓储失去等待行、激活标记和行世代。 |
| `repository.js` | 移走下载持久化，服务、runner、调度和读模型失去任务及等待行读写。调度在 `deferred-request.js:18,22` 消费 `getDeferredRevision`，持久世代未交给 HTTP 调用者。 |
| `deferred-request.js` | 移走等待生命周期，服务失去保留和释放，domain 失去启动恢复。定时器和重挂均在工厂内；它和服务的意图竞争见 R7。 |
| `service.js` | 移走单卡准入，通用下载、库重下和等待恢复同时失去 `requestCard`。新 Map 在服务工厂内，提交身份的业务错误见 R7。 |
| `http-get.js` | 移走 HTTP 取件适配器，transfer 与平台适配器失去 HTTP 正文和流。此次只移除缓冲进度中重复的 2xx 判据，非 2xx 仍不进进度。 |
| `r1-r7-fixes.test.js`、fill、CSV | 其作用分别为定向用例、验收证据索引和逐条对照清单，无生产状态写者或新生产公开面。 |

逐文件检查 T4 触及的源与用例，零新增 `extends`。已重生成的 5 个登记持有者与 r4 对照无变化。新增同步序号在各组件或同步工厂实例，`latestIntent` 在服务实例，`armed` 在调度实例，持久状态在 SQLite 仓储。HTTP 的模块级 `proxyAgents` 是既有缓存，本次只改 `:75` 的响应判断，读写点未变。按调用边回读，未发现新增未登记模块级可变状态、无主公开出口或不可达拒绝。库路由和调度调用已无旧控制字段依赖。该结构核验通过，R7 的跨层行为单独计阻断。

## 5 根因归并

### R7 · FAIL · 旧等待的重试以定时器触发时间重新取得提交身份，覆盖了已经开始解析的新点击

- **红线及受影响行为** `REVIEW.md` §1.2/§1.5。涉及 71、708、717 的合法等待、显式下载和面板回执，直接破坏 REQ-D019-1/4 的本次选择档位和角度。失败发生在同一卡片的两次正常点击与一次既有自动重试，均在单进程内。
- **实测调用链** 第一次点击为 2 档、90°，来源暂不可达并进入等待。第二次点击改为 4 档、180°，开始异步解析后，旧 3 秒定时器触发。`deferred-request.js:14–22` 读出的仍是 2 档等待行，生产装配 `domain.js:75–78` 把它交给和正常 POST 同一个 `requestCard`。`service.js:206–221` 对重试再次发号，旧等待因此拥有较高序号。它按旧档位建单并释放等待（`service.js:230–231`）。第二次点击随后得到有效来源，却由 `:221` 回 `source_deferred`，此时没有它的待办项。`download-actions.js:7` 会据此向用户显示请求已保留。
- **独立复现** 设置 `TEMP/TMP/TMPDIR=D:/tmp/b06-m2` 后执行 `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r5-intent.test.mjs`。实际 **0 PASS、1 FAIL**，输出 `AUTO_RETRY_OVERTAKES_CLICK click=4/180 http=200 reason=source_deferred waiting=null tasks=1 file=画师甲/2/yande.re 224.jpg angle=90 disk_rot=90`。断言期望一条 4 档、180° 任务。探针用真实 HTTP handler、迁移后的 SQLite、调度、runner 和文件落盘；只控制源适配返回、定时触发时点与测试原图内容。
- **删除自检** 上轮坏例的持久 revision 已不复位，当前反证在等待行重建之前就可发生。移除全部自动重试会破坏 71。按调用链推导，只要重试不能凭触发时间冒领新用户意图，旧 2 档回合就无法挤掉在途 4 档请求。新点击的等待、成功和拒绝回执仍须来自其实际处理结果。

本轮锁定的 5 个根因中，R1/R3/R4/R9 已关闭，R7 保留为唯一阻断。按 `REVIEW.md` §4，R7 已达到连续三轮熔断线。首行 FAIL 计 1 个去重根因。末行 PASS 计通过的第 3、4、5 项，闭环复核及直接消费联动因 R7 未过。按派单使用定向 Node 测试和局部组件/接口探针，未执行构建、全量产品测试、e2e 或 Playwright。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M2_BUILD_REVIEW_SECOND_R5: PASS 3 / FAIL 1
