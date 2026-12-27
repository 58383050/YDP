# 第3阶段｜下载完整链路前置调研（B03，只读）

- 报告对象：`artifacts/B03/circle-y123-20261218/report-group-phase3-download-inventory.md`
- 调研时间：2026-12-19（Asia/Shanghai）。基线：`main` HEAD `7562eb7`（工作树含未提交改动，本单不提交、不改动任何产品/测试文件）。
- 只读边界：本单只核现状与受影响测试，未停服务、未建任务、未触发下载、未改生产库/凭据/运行服务/图片、未运行验证、未派其他席位、未轮询。结论仅作前置调研与初步定位，整改、测试编写与收口仍依既定六阶段与用户裁决执行。
- 依据：`pending-user-requirements-20261219.md` 第 45—56 行第三阶段裁决（六条），`dispatch-group-phase3-download-inventory.md`，原始 Grill 与 `ledger/RULE_LEDGER.csv`，以及既有报告 `report-group-gate-circle.md`、`report-circle-and-download-grill.md`、`report-download-stop-and-resolution-chain.md` 等只读原材料。所有 `文件:行` 均在当前工作树复核。

## 总览：六条阶段裁决的当前状态

| # | 阶段裁决 | 当前状态 | 一句话结论 |
|---|---|---|---|
| 1 | 单图片停止按钮（仅停指定任务，等待/在途/重试，其他继续，文件与状态一致） | **未实现** | 全链无按单任务停止的路由、方法、UI 与取消信号。 |
| 2 | 取消下载固定宽高门槛；保留完整性、同尺寸小版、32MiB 选图 | **未实现（代码仍保留）** | `size-admission.js` 仍硬判 1700×770。 |
| 3 | 已有图（含根/数字目录/old）点 2/3/4/5 移动、只留一份、mpkg/rot/DB/回滚一致 | **部分实现** | `local-placement.js` 落码并接线，但无直接用例，且夹具回归 4 个。 |
| 4 | 下载命名对齐原始 Grill/Y 本机历史名；直接下载目标与覆盖规则 | **部分** | 命名链已对齐 Y 文法；用户样例本机原文件未定位，覆盖规则待核对。 |
| 5 | 修重下 429、重启恢复、版本更新/已有版本跳过、大图流式、异常文件保护 | **部分实现** | 机制在（429 冷却/重试、流式、版本跳过），但重下 429/重启专门用例缺。 |
| 6 | 复用已有 `local-placement.js`/`card-file.js`、归属与下载改动，专项验收再登记 | **已登记待验** | 两文件为未跟踪新文件，已接入 `card-resolver`/`waterfall`，缺直接用例与专项验收。 |

## 1. 单图片停止按钮

**用户目标**（`pending-user-requirements-20261219.md:51`）：为单张图片提供停止按钮，仅停止指定任务（含等待、重试、在途三类），其他下载任务与服务继续；停止后文件与状态一致。

**当前实况**：全链没有按单任务停止的入口。
- 路由只有三条，无停止/取消/暂停路径：`src/server/download/routes.js:4-27` 仅 `POST /api/download/request`、`GET /api/download/panel`、`GET /api/download/history`。
- 下载域唯一暴露的停止面是整队停止与按画师批量中止，均非单任务：`src/server/download/domain.js:155-163` 的 `stop()` 只停 deferred 定时器与定时句柄（`deferred-request.js:46-51` 的 `stop()`），不改任何任务状态；`abortForArtist`（`domain.js:160-165` → `src/server/download/repository.js:243-252`）把该画师 `ACTIVE` 任务批量置 `aborted`。
- 任务状态三态在 `src/server/download/task-status.js:3` 定义为 `pending/running/failed`；仓储只有 `markRunning`（`repository.js:122-132`）、`recordFailure`（`:133-144`）、`retry`（`:145-173`）、`complete`（`:174-188`）、`settleUnreadable`（`:238-242`，运行中→aborted 的不可读终态）、`abortForArtist`（`:243-252`）、`resumeUnfinished`（`:315-322`）；**没有按 task ID 置终止的方法**。
- 执行循环 `src/server/download/runner.js:101-147` 的 `run()` 全程无外部取消信号或 `AbortController`；`transfer.js:117-175` 里 `handle.cancel?.()` 只取消「等待合格端口」的获取，非已开始的 HTTP 传输。流式取件 `src/server/download/transfer.js:64-99` 经 `httpStream` 写临时文件，`http-get.js` 内部 `AbortController` 只用于总超时与块间空闲超时，调用方无法注入任务级停止信号（历史报告 `report-download-stop-and-resolution-chain.md` §2.3 已独立确认）。
- UI 侧无停止按钮：`src/web/waterfall/DownloadPanel.vue` 模板无 props，只有 `close`、历史展开/收起与状态文本，`:2` 注释明确「无暂停/取消/立即重试按钮」；`src/web/waterfall/download-badge.js:2-14` 的角标有 `paused/cancelled` 文案，但仅消费服务端 `aborted` 态（`card-states.js:18` 把 `aborted` 映射为 `cancelled`），并非停止入口。
- 原件 `sources/Yande.re 瀑布流浏览-0.39.2.user.js` 亦无逐任务停止 UI（仅卡片与详情的下载按钮，`:16161-16164`、`:15778`）。

**原始规则/seq**：原始 Grill 明确「无手动暂停/取消入口」——`GM-056`（seq 714，`ledger/RULE_LEDGER.csv:3474-3475`）「正式原图下载无单张或整队的手动暂停/取消入口」，`GM-316`（seq 737，`:3520-3521`）「不提供手动单图/整队暂停或取消」，`GM-202`（seq 724，`:3494-3495`）保留现有下载进度与无限重试。**当前用户阶段裁决新增「单图片停止按钮」，是对上述既有锁定规则的直接覆盖**，需在整改时明确「停止单任务」与「暂停/取消整队」的边界，不得改出「按队暂停」的旧禁止项。

**现有测试目标与最新预期冲突**：现有四个用例断言「无暂停/取消」，与新增停止按钮**直接冲突**。
- `tests/unit/download/714-continuous-retry.test.js:6-21`：断言 `service.pause/cancel` 为 `undefined`、`stopOnFailure` 为 `undefined`，失败持续重试且状态只取 pending/running/failed。
- `tests/unit/download/737-no-pause-resume-retry.test.js:13`：标题即「无暂停取消入口」，验证重启恢复未完成、失败自动重试、完成不重下。
- `tests/unit/download/1031-infinite-retry-no-pause.test.js:11-25`：断言路由无 `/pause|cancel|stop|abort`、`service.pause/cancel` 为 `undefined`。
- `tests/unit/download/1070-unfinished-resume.test.js:7-25`：`deepEqual` 精确锁定三条路由、无暂停取消入口。
- 冲突性质：这四条是「无停止能力」的负向断言，新增停止按钮后其前提被推翻。按 §5.2，测试预期调整必须有明确用户裁决（本裁决已给出，属「新增停止入口」），需把「无整队暂停/取消」与「有单任务停止」拆清后重写断言，不得为迁就实现而删失败重试与完成跳过的既有有效断言。

**须保留断言/负例**：失败无限自动重试、完成不重下、合法未完成任务重启恢复（`737/1031/1070` 的恢复与重试语义）；整队不新增暂停/取消；停止不得影响其他任务与服务；停止后在途传输落地临时文件不得被误提交、任务与文件状态一致。

**新增场景**（建议用例，按 `<seq>-<语义>.test.mjs`）：等待中任务停止、重试中任务停止、在途传输中任务停止；停止后其他任务继续完成；停止后再次点击可重新发起；停止后临时文件被清理/不误提交、`download_task` 状态与 `local_file`/盘上文件一致；停止不改变已完成文件。

**后续可执行测试入口**：新增停止用例（如 `<seq>-single-task-stop.test.mjs`）接 `downloadFixture`/`downloadIntegrationFixture`（`tests/unit/download/_fixture.js`、`tests/integration/download/_fixture.js`），沿 `routes.js → service.requestCard → runner → transfer` 验证；UI 侧用 `tests/unit/download/717-download-panel-ui.test.js` 的同源读面（`getPanelUi`/`store.js`）与 `DownloadPanel.vue` data-testid 扩展。

## 2. 取消下载固定宽高门槛，保留完整性与 32MiB 选图

**用户目标**（`pending-user-requirements-20261219.md:52`）：去掉正式下载的固定宽高准入门槛；保留真实静态图片、传输完整性、同尺寸小版与 32MiB 既定选图逻辑。

**当前实况**：固定门槛仍在，是唯一的尺寸准入判定点。
- `src/server/download/size-admission.js:13-22`：`assertDimensions` 在 `width < 1700 || height < 770` 时抛 `download_size_rejected_...`；`:17-21` 另判 `expected`（小版承诺的同尺寸）不符抛 `download_size_mismatch_...`。
- 唯一调用方：`src/server/download/domain.js:12,113,125` 注入 `assertOriginalAdmission`/`assertOriginalFileAdmission`；`transfer.js` 流式落盘后经 `verifyStreamed`（`domain.js:113`）跑 `assertOriginalFileAdmission`，`worker.js:26-35` 的 `verifyOriginal` 跑 `assertOriginalAdmission`。
- 完整性探测本身不属尺寸门槛，不应随门槛一起删除：`src/server/image/format.js:383-399` 的 `probeSharpImage` 在 `full` 下解码校验（含静态图完整性、动图排除、非图拒绝），`decodeProbe/decodeFileProbe`（`:412-434`）为统一出口。
- 32MiB 定位正确（触发同尺寸小版优先，非下载上限）：`src/server/download/source-selection.js:6` `STATIC_THRESHOLD_BYTES=33554432`，`:18-30` `sameSizeSmaller` 仅在同像素、更小静态版时优先；`worker.js:36-38` 对替代版再判 `download_alternate_not_smaller`。与裁决「32MiB 是选图触发阈值」一致，保留即可。

**原始规则/seq**：`GM-089`（seq 720，`ledger/RULE_LEDGER.csv:3486-3487`）「正式下载完成后，实际取得的图片尺寸须满足 1700+770 的准入标准，错误规格按任务机制重试」——**当前阶段裁决直接推翻该门槛**，属对既有锁定规则的覆盖；`G-CAND-83`（seq 77）强调格式校验/解码准入但「不放宽尺寸准入」，与裁决冲突处以最新裁决为准。

**现有测试目标与最新预期冲突**：
- `tests/unit/download/720-obtained-size-admission.test.js:17-55`：前两条正向断言「1699×770 与 1700×769 不达标→失败重试、不落盘」，与「取消门槛」直接冲突，必须按裁决重写。
- `tests/unit/download/720-obtained-size-admission.test.js:57-69`：1700×770 达标完成并原字节落盘，仍有效但需并入「任意尺寸均可完成」的新版本。
- 间接注入尺寸门槛但尺寸达标、不冲突的用例：`tests/integration/download/736-tagged-y-name-rescan.test.js:39`、`tests/integration/image/80-static-formats-chain.test.js:16`、`80-static-jxl-chain.test.js:16`（均用 1700×770/2000×900 达标样本，应保持绿）。

**须保留断言/负例**：非图/损坏字节不落盘并走任务重试（`format.js` 的 `UNDECODABLE/NOT_IMAGE`）；动图排除；小版承诺尺寸不符（`download_size_mismatch`）仍拒绝；32MiB 触发同尺寸更小静态版优先、无合格小版则流式、不设硬上限；替代版不得反大于原图（`download_alternate_not_smaller`）。删除的仅是「固定 1700×770」这一常量阈值。

**新增场景**：任意合法静态图（小于 1700×770）可正常完成；损坏/非图字节仍失败重试；动图仍被拒；同尺寸小版（如 2000×1000）与原图选择路径不变；超 32MiB 无小版走流式。

**后续可执行测试入口**：重写 `720-obtained-size-admission.test.js`；保留并扩充 `89-large-static-32mib-lossy-notice.test.js`、`1066-static-version-selection.test.js`、`1066-streaming-transfer.test.js`。

## 3. 已有图（含根目录、数字目录、old）点 2/3/4/5 移动，只留一份，mpkg/rot/回滚一致

**用户目标**（`pending-user-requirements-20261219.md:53`）：本地已有图片（含根目录、数字目录、`old`）点 2/3/4/5，移至正确个人画师对应目录，只留同一图片一份；配套 `.mpkg`、`.rot` 边车、数据库记录、失败回滚一致。

**当前实况**：已有一条落码的移动链，但**无直接用例、且夹具回归**。
- 权威实现是未跟踪新文件 `src/server/download/local-placement.js:49-134` `createLocalPlacement`：`existingImages`（`:16-40`）按内容摘要去重、按「最新版本>原地>同画师」排名（`:35`）选主副本、丢弃重复（`setFilePresent(false)`，`:110-111`）；把主副本移到 `folder/<tier>/`（`destination`，`:53-54`）；`moveImages`（`:97-121`）处理 `.rot` 边车（`rotationSidecarOf`，`:107-108`）与 `.mpkg`（`planSplitPackage`/`movePackages`，`:82-96`，包根联动 `src/server/library/package-link.js:16-38`）；经 `withSplitFolder` + `undoOperations` 回滚（`:122-129`，`src/server/library/split-folder.js:10-71`）；在途任务冲突检查（`:59-61` 抛 `source_changed`）。
- 接线：`src/server/download/domain.js:15,74` 注入 `placeLocal: createLocalPlacement({library, versions, repo, publish})` 给 `createCardResolver`；`src/server/download/card-resolver.js:146-147` 调用 `place()`，tier 或非 force 且已有图时返回 `{localComplete:true}`；`:181` 对 `force && !tier` 用 `place()` 结果作 `replacePath`。
- 档位来源：`src/shared/download-tiers.js` 定义 `DOWNLOAD_TIERS=[2,3,4,5]`，前端菜单（`DownloadTierMenu.vue`）与服务端同读一份。
- **回归根因**：`local-placement.js:26-29` 对每个命中文件要求 `libraryRepo.getFolder(file.artist_id)?.rel_path === parts[0]` 且路径不越界，否则抛 `invalid_source_path`。`report-group-gate-circle.md` §2.1 记录 4 个失败全部由此触发：`907-deferred-force.test.mjs:25`、`907-restart-force.test.mjs:25`、`1066-response-bound-version-race.test.js:81/:85`（夹具写盘文件时未建 `artist_folder` 行）；`708-preview-overwrite.test.mjs:8` 则因 `card-resolver.js:147` tier 本地移动逻辑变更，期望 `画师甲/2/...` 实际 `画师甲/5/...`。

**原始规则/seq**：原始 Grill 与 `ledger` 无「点 2/3/4/5 移动已下载文件」的字面规则（历史报告 §3.1 已核，`old` 命中仅为无关的「旧待定句清理」）；本条是**用户最新阶段裁决新增**，覆盖同会话此前「`old` 重新下载、不移动」表述。交互边界仍受 `G-CAND-500/501/517/518`（社团归档、人工批准才移动历史错误目录）与 `G-CAND-494`（合作作品主作者归属）约束。

**现有测试目标与最新预期冲突**：
- `tests/integration/b12/907-deferred-force.test.mjs`、`907-restart-force.test.mjs`、`tests/integration/download/1066-response-bound-version-race.test.js`：夹具缺 `artist_folder`，被新逻辑抛 `invalid_source_path`，需在夹具补 `upsertFolder`（同 `907-manual-redownload-existing.test.mjs:33` 的做法）后回归。
- `tests/integration/download/708-preview-overwrite.test.mjs`：期望「tier=5 强制下载仍在原路径覆盖」，与「tier 触发本地移动」冲突，需按裁决重写预期。
- 相邻有效绿（供回归对照）：`tests/integration/download/738-redownload-tier-angle-rot.test.js`（tier 落盘、`.rot` 边车、字节恒等）。

**须保留断言/负例**：不重新下载、不产生第二张图（`local_complete` 语义，`download-actions.js:20`）；移动只留一份、按内容摘要判同；`.mpkg`/`.rot` 随主图一致移动；移动失败回滚不残留半成品；在途任务目标被占用时拒绝；`force && !tier` 覆盖仍只认服务端本页路径（`card-resolver.js:180-181`）。

**新增场景（缺直接覆盖，按 `<seq>-<语义>.test.mjs`）**：根目录→数字目录、数字目录→另一数字目录、`old`→数字目录的移动；同图在根/`old` 多份时只留一份；`.mpkg`/`.rot` 跟随移动与回滚；跨目录移动后 `local_file` 记录（`rel_path`/`present`/`artist_id`）与盘上一致；移动失败的完整回滚；`fileBelongsToCard` 跨站同号与 P 页码边界。

**后续可执行测试入口**：新增 `local-placement.js`/`createLocalPlacement`/`fileBelongsToCard` 直接用例；修复夹具后回归 `907-*`、`1066-response-bound-version-race`、`708-preview-overwrite`；与 `738`、`735-skip-without-copy` 合跑。

## 4. 下载命名对齐原始 Grill 与 Y 本机历史文件名；直接下载目标与覆盖规则

**用户目标**（`pending-user-requirements-20261219.md:54`）：下载命名对齐原始 Grill、Y 站源码与本机历史文件名；核对直接下载目标与覆盖规则。

**当前实况**：命名链已对齐 Y 文法，直接下载目标路径规则清晰，覆盖规则已收敛到服务端本页路径。
- 命名唯一构造：`src/server/download/naming.js:6-20` `downloadFileName` 分源生成——`p`→`{pid}_p{page}.{ext}`（`:11`）、`y`→`buildYandereFileName({work:pid, tags:[artist,...labels], ext})`（`:12-15`）、`d`→`D_{pid} {artist}.{ext}`（`:16`）、一手来源→`{SOURCE}_pid {artist}.ext`（`:17`）、有 host→`{host} pid {artist}.ext`（`:18`）。
- Y 正式名唯一构造处：`src/server/library/naming.js:32-41` `buildYandereFileName`，以 `yande.re <work>` 起头、画师名作为标签之一、240 字节截断；`YANDERE_PREFIX`（`:23`）与 `YANDERE_ID_DEDUPE`（`:24`）为解析文法，旧 `<yid> <画师名>` 仍在 `old` 样本中（历史报告 §3.3 只读样本：根目录 919、`old` 867、`2` 26、`3` 10、`4` 2、`5` 0、`notyet` 6）。
- 原件对齐：`sources/Yande.re 瀑布流浏览-0.39.2.user.js:15348、16060` 的 Y 名即 `${hostname} ${id} ${tags.join(" ")}`，`:13819-13856` 有 `downloadNameMap/downloadFallbackMap/resolvePostDownloadSource` 选择链——与现行 `source-selection.js` + `naming.js` 语义一致。
- 直接下载目标：`src/server/download/service.js:18-45` `downloadPlanOf` 按 `tier` 决定 `rel(folder, tier, fileName)` 或 `rel(folder, fileName)`；归档目标 `service.js:161` `folder: resolved.credited ? artistFolder : archiveFolderOf(card) ?? artistFolder`，社团归属经 `src/server/attribution/ownership.js:197-202` `archiveFolderOfCard` 唯一解析（`479`）。
- 覆盖规则：`card-resolver.js:180-181` 仅 `force && !tier` 时用服务端本页路径作 `replacePath`，不接收请求体路径、不借跨站共享文件；`service.js:193` 新增 `localComplete` 短路返回 `local_complete`，不建任务、不落盘。

**原始规则/seq**：`G-CAND-77`（seq 71，`ledger/RULE_LEDGER.csv` 与历史报告 §1.1）要求正式文件名遵守三平台源码实际命名并保留画师名/作品 ID/页码/扩展名，文件内画师标准名 Y>D>P、标签 Y>D>P 不混为一条优先级；`GM-207`（seq 726）目标路径同名冲突按 `-N` 另起不覆盖；`GM-293`（seq 593）改名保留编号/格式/内容。

**现有测试目标与最新预期冲突**：无硬冲突，但覆盖不全。
- 正向有效：`tests/integration/download/736-tagged-y-name-rescan.test.js`（带标签 Y 名落盘与重扫）、`tests/integration/b03/479-society-archive.test.js`（社团归档目标、不复制到画师目录）、`tests/unit/download/1066-static-version-selection.test.js`。
- 冲突点：`708-preview-overwrite.test.mjs` 的覆盖预期因 tier 移动逻辑变更需重写（见第 3 项）；用户样例中的本机原文件名（剪贴板临时名）**未定位到原始文件**，不能当作命名证据，需用户提供真实样例文件名或确认以历史报告 `D:\1an` 只读样本为准。

**须保留断言/负例**：Y 名带 `yande.re` 主机前缀、画师名在标签内、240 字节截断；P/D/一手来源命名不变；同名冲突 `-N` 不覆盖；社团归档目标唯一、不复制第二份；不接收客户端路径、不借跨站文件。

**新增场景**：直接下载 vs `old` 内已有图点 2/3/4/5 的差异（`old` 移动而非重下）；`force` 覆盖只认服务端本页路径；Y 标签表次序与画师名回写（`replaceArtistName`，`naming.js:195-216`）；240 字节截断边界。

**后续可执行测试入口**：`736-tagged-y-name-rescan.test.js`、`479-society-archive.test.mjs`、`1066-static-version-selection.test.js`，并新增 Y 命名与覆盖规则直接用例。

## 5. 修复重下 429、重启恢复、版本更新/已有版本跳过、大图流式、异常文件保护

**用户目标**（`pending-user-requirements-20261219.md:55`）：修复重新下载 429 及重启恢复、版本更新与已有版本跳过问题；验证大图流式下载和异常文件保护。

**当前实况**：底层机制都在，缺针对性用例。
- 429 冷却与重试：`src/server/download/transfer.js:164-169` 对 `http_429` 不换口，按池登记的剩余冷却（`retryAfterMs`/`retryPort`）排下一次尝试；`src/server/download/runner.js:124-139` 重发前先核对原获授口 `cooldownRemaining`（`:36-44`），`delay = Math.max(retryDelayMs, retryAfterMs)`；`transfer.js:41-58` 只对线路故障换口，429/403/404 不换口。
- 重启恢复：`src/server/download/runner.js:151-154` `start()` 调 `repo.resumeUnfinished`（`repository.js:315-322`）把 `pending/running/failed` 统一改回 `pending` 并写新 `run_epoch`。
- 版本更新与跳过：`src/server/download/service.js:118-140` `localCompleteOf` 按内容键（跨站等键共享）或版本行 id 判本地完成；`src/server/download/card-resolver.js:160-194` 版本选择与响应绑定；`tests/integration/download/1066-response-bound-version-race.test.js` 覆盖「响应晚于新版准入仍绑新版」与「响应仍指旧图按本地完成跳过」。
- 大图流式：`src/server/download/transfer.js:64-99` 流式路径（`.part-` 临时文件 → `commit/discard`），`STREAM_TIMEOUT_MS=10min`、`STREAM_IDLE_TIMEOUT_MS=30s`（`:9-10`）。
- 异常文件保护：`src/server/download/unreadable.js`（`markUnreadable/discardUnreadable`），`runner.js:84-99` `settleUnreadable` 把「字节完整但不可读」交待确认、任务置终态不再重试；`writer.js` 写临时文件后 `fs.renameSync` 提交。

**原始规则/seq**：`GM-196`（seq 821，`ledger/RULE_LEDGER.csv:4487` RUN-04 与 `transfer.js:165` 注释）429 严格按冷却退避、不得以固定换口重发；`GM-141`（seq 721）本地已有完整原图跳过重复下载；`G-CAND-95/seq 89/1066 DL-01` 大静态原图安全流式、32MiB 同尺寸小版优先（`RULE_LEDGER.csv:307-308`）；`GM-288`（seq 588）用户再次主动点下载直接重下（`RULE_LEDGER.csv:3222-3223`）。

**现有测试目标与最新预期冲突**：基本无硬冲突，但**重下 429 与重启恢复的专门场景缺**。
- 有效绿：`tests/unit/download/737-no-pause-resume-retry.test.js`、`1031-infinite-retry-no-pause.test.js`、`1070-unfinished-resume.test.js`、`1066-streaming-transfer.test.js`、`1066-response-bound-version-race.test.js`、`71-source-priority-no-preview-fallback-state.test.js`。
- 回归风险：`907-deferred-force`、`907-restart-force` 本应覆盖「429 排队保留人工 force、恢复后建新任务」，却被第 3 项的 `invalid_source_path` 夹具回归阻塞，需先修夹具再验证 429 恢复语义。

**须保留断言/负例**：429 不换口、按 Retry-After/冷却重试；线路故障才换口；重启恢复未完成与失败、不重下已完成；版本更新后旧响应不冒充新任务；流式完整性校验与临时文件提交/丢弃；不可读结果不误提交、任务置终态。

**新增场景**：重下（`force`）遇 429 的冷却与恢复；重启后在途/失败任务恢复并完成；已有版本跳过；大图流式超时/断流与临时文件清理；损坏字节不落盘。

**后续可执行测试入口**：修夹具后跑 `907-*`；`1066-streaming-transfer.test.js`、`1066-response-bound-version-race.test.js`、`737/1031/1070`；新增重下 429 与重启恢复直接用例。

## 6. 复用已有 local-placement.js / card-file.js 与归属、下载改动，专项验收再登记

**用户目标**（`pending-user-requirements-20261219.md:56`）：复用预先存在的 `local-placement.js`/`card-file.js` 与归属及下载改动，做专项验收后再登记。

**当前实况**：两文件均为未跟踪新文件，已接线、已并入移动与归属逻辑，但缺直接用例与专项验收。
- `src/server/download/local-placement.js`（未跟踪，`git status` 显示 `??`）：见第 3 项，已注入 `domain.js:74` → `card-resolver.js:146`。
- `src/server/waterfall/card-file.js`（未跟踪，`??`）：`fileBelongsToCard(file, sources, pageIndex)`（`:3-9`）按版本行 id 或文件名身份匹配，P 站额外按页码边界；被 `local-placement.js:12` 与 `src/server/waterfall/repository.js:9,40` 共用，是下载移动与瀑布流准入共用的归属判定口。
- 归属改动：`card-resolver.js:140-144` 经 `creditOwner`（`src/server/identity/credit-import.js:58-184`，`main.js:267` 接线）解析合作作品第一顺位个人画师；`service.js:161` 用 `resolved.credited` 与 `archiveFolderOf` 决定归档目标；`card-resolver.js:179` 新增 `credited` 标志。
- `report-group-gate-circle.md` §3.3 记录缺口：`local-placement.js`/`createLocalPlacement`/`fileBelongsToCard` 无直接用例；2/3/4/5 跨目录迁移、只留一张、`.mpkg`/`.rot`/图库一致、失败回滚、force 行为无直接测试；`card-file.js` 跨站同号/Pixiv 页码边界无直接单测。

**原始规则/seq**：本条无独立 seq，属阶段收口/验收要求；其下承载的是第 3、4 项的既有裁定与 `G-CAND-500/501/517/518`（移动与人工批准边界）、`G-CAND-77`（命名）等已锁定规则。

**须保留断言/负例**：归属判定只认版本行与文件名身份、不按子目录排除（`scanner.js:136-156` 扫描画师根与一层子目录，`old/2/3/4/5` 文件都登记为顶层画师）；移动只留一份；移动与归属一致。

**新增场景与专项验收**：为 `local-placement.js`、`fileBelongsToCard` 建直接单元用例（纯函数，可脱离 UI 测试）；专项验收把移动、`.mpkg`/`.rot`、DB 记录、回滚、归属、命名、429 恢复串成端到端证据再登记。

**后续可执行测试入口**：新增 `<seq>-local-placement.test.mjs`、`<seq>-file-belongs-to-card.test.mjs`；整合 `907/738/479/736` 为专项验收链。

## 7. UI 相关组件完整提取（参数、属性、类名、外层样式/主题）

**下载档位菜单** `src/web/waterfall/DownloadTierMenu.vue`：props `direction`（`'up'|'down'`，必填）、`testidPrefix`（必填）、`buttonClass`（必填）；`data` 有 `open/placement/bridgeStyle`；`computed` `menuColors` 注入 CSS 变量 `--tier-bg/--tier-hover/--tier-shadow/--tier-radius`（取自 `shell/tokens.json`），`orderedTiers` 按方向倒序；事件仅 `select(tier)`。类名 `dl-menu-host`、`dl-menu-bridge`、`dl-menu-bridge--up/down`、`dl-menu`；样式定位 `position:absolute`、`z-index:20`、`:101-130`。卡片处用法 `CardActions.vue:17-20`（`direction="up"`、`testid-prefix="card-download"`、`button-class="card-act"`）。

**卡片操作条** `src/web/waterfall/CardActions.vue`：props `card`（必填）；类名 `posts-image-actions`（外层绝对定位、`bottom:0`、`--menu-background:var(--wf-mask)`、`backdrop-filter:blur(10px)`、`:53-89`），内层按钮类 `card-act`（36×36、圆角 `var(--wf-pill-radius)`）。含打开外链、旋转、下载三按钮，下载用 `DownloadTierMenu direction="up"`。

**下载面板** `src/web/waterfall/DownloadPanel.vue`：无 props，事件 `close`；容器类 `dl-modal/dl-modal__dialog/__head/__title/__badge/__btn/__error/__section/__list/__item/__status/__item-error/__progress/__lossy/__empty`；data-testid `download-panel/download-panel-badge/download-panel-close/download-panel-error/download-running-list/download-running-item/download-item-error/download-item-progress/download-lossy-badge/download-history-toggle/download-history-list`。无停止按钮（见第 1 项）。

**详情工具条** `src/web/waterfall/PreviewToolbar.vue`：类 `img_detail_btn_color/img-detail-toolbar/pt_metadata/pt_chip/pt_btn`，下载用 `DownloadTierMenu testid-prefix="preview-download"`（`:47-52`）；外层容器 `img_detail_cont`（`PreviewDialog.vue:7,246-247`，深色 `#212121`/浅色 `#fff`）。`download-actions.js:26-65` `submitDownload` POST `/api/download/request`（`workId/force/pageKey/tier/angle`），`submitRedownload` POST `/api/library/redownload`（`relPath, force:true`）；`@state-holder submissions.pages`（`:6-8`）。

**原件基线**：`sources/Yande.re 瀑布流浏览-0.39.2.user.js` 卡片下载按钮 `mdiDownload` 白色 `#fff`（`:16161-16164`），详情 `downloadHighest`（`:15778`），无逐任务停止 UI。

## 8. 与第二阶段（画师归属）、第四阶段（瀑布流准入）的接口边界

- **下载 ↔ 第二阶段归属**：下载域通过注入的两个契约消费归属事实，不深引用内部——`creditOwner`（`credit-import.js:58`，返回画师 id 或 `{deferred}`）与 `archiveFolderOf`（`ownership.js:197-202`，返回社团归档文件夹或 null）。`card-resolver.js:140-144` 用 `creditOwner` 定主画师，`service.js:161` 用 `resolved.credited` 与 `archiveFolderOf` 定归档目标。第二阶段改 `creditOwner`/`archiveFolderOfCard` 的输出即影响下载落盘目录，无需改下载内部。
- **下载 ↔ 第四阶段瀑布流准入**：下载经 `waterfallOf().cardsOf(workId)`（`domain.js:46-48` `releasedCardOf`）读已发布卡片，并共用 `src/server/waterfall/card-file.js:3-9` `fileBelongsToCard` 判定本地文件归属；`src/server/waterfall/repository.js:34-55` `selectCardFile` 用同一 `fileBelongsToCard` 选本卡可用文件，第四阶段改卡片准入/选文件逻辑即影响下载的「已有图」判定与移动来源。
- 边界含义：第 3 项的「已有图移动」依赖第二阶段建联（画师目录存在）与第四阶段的卡片归属判定，三者共用 `card-file.js` 与 `artist_folder`，移动整改需在三处联调，不得在下载域另写一套归属判定。

## 9. 真正未决的业务问题 vs 技术选择

**真正未决的业务问题（需用户裁决，非技术选择）**
1. 单任务停止的交互边界：停止「等待/在途/重试」三类任务后，是否对已开始的流式传输立即断流，还是等当前传输段结束再落定状态（文件与状态一致性要求）——这决定停止的最小语义，需用户定。
2. 2/3/4/5 移动对社团作品/合作作品的适用范围：裁决写「所属个人画师」，但 `G-CAND-500/501/517/518` 对社团归档与历史错误目录另有约束，二者交互（社团作品是否也按个人画师移动、历史错误目录是否需人工批准）待明确。
3. Y 本机历史文件名的实际样本：用户给出的剪贴板临时名不构成证据，需用户提供真实样例文件名或确认以历史报告 `D:\1an` 只读样本为准，才能逐字核对 Y 命名对齐。
4. 「已有版本跳过」在版本更新后的具体判据：以内容键还是版本行 id 为准、旧响应仍指旧图时是跳过还是重下，需与裁决口径逐一锁定（`localCompleteOf` 已实现两套判据，但产品口径待确认）。

**技术选择（本单只报现状，不代为裁决）**
- 停止按钮可复用 `abortForArtist` 的 `aborted` 终态与 `card-states.js` 的 `cancelled` 角标，按 task ID 新增一个仓储终态迁移与可选的在途断流信号（`runner`/`transfer` 注入取消句柄），属实现路径，需在整改方案中给出。
- 尺寸门槛删除后，保留 `image/format.js` 的完整性探测与 `expected` 同尺寸小版承诺校验，只删 `1700/770` 常量，属实现细节。
- 移动逻辑落在 `local-placement.js` 并接 `card-resolver`，已避免在下载域另写归属判定，符合模块化；夹具回归通过补 `artist_folder` 行解决，属测试环境问题而非产品缺陷。

## 10. 缺测清单（供后续 group 测试编写单）

- 单任务停止（等待/在途/重试、文件与状态一致、其他任务继续）。
- `size-admission.js` 去除 1700×770 后的任意合法尺寸完成 + 完整性/动图/非图负例。
- `local-placement.js`/`createLocalPlacement` 直接用例（根/数字/`old` 移动、只留一份、`.mpkg`/`.rot`、DB、回滚、在途冲突）。
- `fileBelongsToCard` 直接用例（跨站同号、Pixiv 页码边界、版本行/内容键）。
- 重下 429 冷却恢复与重启恢复的专门用例。
- 大图流式异常与临时文件保护、不可读结果不误提交。
- Y 命名与覆盖规则直接用例（直接下载 vs `old` 点档、`force` 覆盖只认服务端本页路径、240 字节截断）。

