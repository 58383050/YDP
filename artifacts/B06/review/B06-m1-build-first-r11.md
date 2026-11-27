FIRST_REVIEW_FULL: PASS/8

# B06 M1 施工 一审（全量 r11）

- 日期：2026-11-24
- 批次／里程碑：B06 / M1（下载执行链）
- 口径：全量＝派单 §2 全部 8 条判据 ＋ §1 全部候选文件；不抽样、不沿用 r10 结论。
- 结论：**PASS/8（8 条判据全 PASS；r10 的 F1／F2 已由 K4／K5 根因整改闭合）**。

## 0 本轮口径与方法

| 项 | 做法 |
|---|---|
| 全量面 | `src/server/download/**` 19 件、`src/server/waterfall/**` 11 件、`src/web/waterfall/**` 30 件、`tests/unit/download/**` 47 件、`tests/integration/download/**` 26 件、`tests/unit/waterfall/**` 39 件（实测计数；较 r10 多出的 2 件即 K4 新用例 `736-versioned-current-file.test.js` 与 K5 新机检 `state-holder-registry.test.js`） |
| 逐行核账 | 从 `artifacts/B06/fill.json` 读 36 行；`loc` 逐条按当前字节回读（脚本见 §2.1 说明），`ev` 47 个文件逐个单跑 |
| 复现 | gate 全套＋I2 定向清单＋K4 两探针＋K5 三用例全部由审核席自跑；不采信施工报告自报 |
| 不采信 | 散文、施工声明、`fill.json` 自报状态；状态只在有实跑证据时成立 |

## 1 候选面与声明改动

候选面计数实测：download 19、server/waterfall 11、web/waterfall 30、
tests/unit/download 47、tests/integration/download 26、tests/unit/waterfall 39（§0 表）。
与派单 §1 基数一致，差 2 件即 K4/K5 新用例（已在上轮 FAIL 指令中点名要求）。

声明改动面＝整改链 22 份 `report-b06-m1-fix-*.md` 的「跨批改动／写面／范围」段 ＋ 施工报告
`report-b06-m1*.md`；K4/K5 报告新增写面见 §2.2。逐文件比对见 §2.2。

## 2 逐项判定

### 2.1 功能完整（36 行逐行）

方法：`fill.json` 36 行逐行取 `loc` 锚点按当前字节回读（PowerShell 行号直取），`ev` 47 个
文件逐个单跑（串行，输出见命令会话）。`fill.json.depends` 逐行核对。回读汇总：

- 36 行状态／依赖分布：`已实现` 28 行（0 `depends`）、`待依赖` 8 行（全部 `depends=["@B06-M2"]`）。
- 36 行 `loc` 锚点共 98 个，全部回读成功、无空行、无漂移；`service.js:62` 的负向义务锚
  （无自动损坏处理入口）与 K4 新锚点（`waterfall/repository.js:96` 选择点、`:168` 出料行）均承载义务。
- `ev` 47 个文件全部 `fail=0`（含 K4 新用例 3 例）。

| seq | id | 状态判定 | loc 回读（摘录） | ev 实跑（pass/fail） |
|---|---|---|---|---|
| 708 | GM-022 | 待依赖 `@B06-M2` 成立：服务端 `requestCard`／`explicitClick` 有证据，前端下载函数写明去向 | `admission.js:19 if (input.explicitClick !== true)…`；`service.js:181 explicitClick: true,`；`routes.js:10 service.requestCard(body ?? {})` | 1/0；4/0 |
| 709 | GM-023 | 已实现成立 | `admission.js:45 workId: input.workId,`；`service.js:169 return {`（单位构造） | 1/0 |
| 710 | GM-024 | 已实现成立 | `service.js:91 return candidates.some(`；`admission.js:40 if (localComplete)…` | 1/0 |
| 711 | GM-028 | 已实现成立 | `service.js:160 const pageIndex = pageIndexOf(card.pageKey)…`；`repository.js:28 INSERT INTO download_task`（含 `page_index`） | 1/0 |
| 712 | GM-054 | 已实现成立 | `service.js:222 if (Array.isArray(card.items))…batch_not_supported`；`routes.js:8 path: '/api/download/request'`（唯一端点） | 1/0；1/0 |
| 713 | GM-055 | 已实现成立 | `runner.js:18 while (active < concurrency)`；`service.js:53 clock,`（注入面） | 1/0 |
| 714 | GM-056 | 已实现成立 | `runner.js:40 if (repo.recordFailure(task.id, clock()))`＋`:41-44` 定时器重试；`repository.js:90 now,` | 1/0 |
| 715 | GM-057 | 已实现成立 | `runner.js:56 repo.resumeUnfinished(clock(), runEpoch)`；`repository.js:117 runEpoch,` | 1/0 |
| 716 | GM-066 | 已实现成立 | `writer.js:18 export function writeOriginal`；`admission.js:21 convertTo` 拒绝 | 1/0 |
| 717 | GM-077 | 待依赖 `@B06-M2` 成立：服务端面板读面有证据，面板 UI 写明去向 | `panel.js:28 return { expandable…}`；`read-model.js:7 panel()`；`panel.js:23 const badge = { running: 0, failed: 0, completed: history.length }` | 1/0 |
| 718 | GM-078 | 待依赖 `@B06-M2` 成立 | `panel.js:21 .filter(task => completed && run_epoch === runEpoch)`；`repository.js:125 FROM download_task WHERE status = 'completed'…` | 1/0 |
| 719 | GM-088 | 已实现成立 | `library/removal.js:20/21` 双域 cleanup；`crawl/engine.js:249 abortForArtist`；`repository.js:109 now,` | 1/0；1/0；2/0 |
| 720 | GM-089 | 已实现成立 | `size-admission.js:13 width < 1700 ‖ height < 770`；`service.js:132 if (result.bytes) await verifyOriginal(result.bytes)`；`runner.js:40` 重试 | 3/0 |
| 721 | GM-141 | 已实现成立 | `service.js:62 return stat.isFile() && stat.size > 0;`；`service.js:83 if (unit.contentKey == null) return fileComplete(…)` | 2/0 |
| 722 | GM-163 | 已实现成立（负向）：无自动损坏处理入口；无键路径按非空文件判完成 | `service.js:59 function fileComplete(root, relPath)`；`service.js:62 return stat.isFile() && stat.size > 0;`（唯一承载锚点） | 2/0 |
| 723 | GM-201 | 已实现成立 | `repository.js:58 findActive(unit) {`；`service.js:201 const existing = repo.findActive(selected)` | 2/0；1/0 |
| 724 | GM-202 | 待依赖 `@B06-M2` 成立 | `panel.js:19 const running = tasks.filter(…isActiveStatus…)`；`read-model.js:7 panel()`；`routes.js:17 /api/download/panel` | 1/0 |
| 725 | GM-206 | 已实现成立 | `runner.js:40` 只走内部重试；`routes.js:4`（无立即重试路由） | 1/0 |
| 726 | GM-207 | 已实现成立 | `service.js:86 if (!file.present) continue;`；`writer.js:18`；`library/repository.js:70 upsertFile`；`scanner.js:52 contentKey`；`022…sql:2`；`waterfall/repository.js:96 selectCardFile` | 3/0；3/0（K4） |
| 727 | GM-235 | 已实现成立 | `routes.js:4`（无单图忽略端点）；`filter.js:21/35/55` | 1/0 |
| 728 | GM-279 | 已实现成立 | `repository.js:63 contentKey: task.content_key`；`023…sql:2` | 2/0 |
| 729 | GM-280 | 已实现成立 | `runner.js:56`；`repository.js:117`；`main.js:357 download.start()` | 1/0 |
| 730 | GM-281 | 已实现成立 | `writer.js:18 writeOriginal`（整份覆写）；`repository.js:115 UPDATE download_task SET status = 'pending'…` | 1/0 |
| 731 | GM-282 | 已实现成立 | `runner.js:40` 失败留 active 并排重试；`repository.js:83 now,` | 1/0 |
| 732 | GM-284 | 待依赖 `@B06-M2` 成立 | `service.js:214 return { created: true, task };`；`read-model.js:7`；`runner.js:18` | 1/0 |
| 733 | GM-285 | 待依赖 `@B06-M2` 成立 | `panel.js:21/23`；`repository.js:125`；`read-model.js:10 history()` | 1/0 |
| 734 | GM-286 | 已实现成立 | `repository.js:53 nextPending() {`（ORDER BY id）；`runner.js:18/40` | 2/0 |
| 735 | GM-287 | 已实现成立 | `service.js:91`；`service.js:84 const candidates = [unit.targetRelPath];`；`admission.js:40` | 2/0 |
| 736 | GM-299 | 已实现成立（K4 后含两版并存情形） | `waterfall/repository.js:96 selectCardFile`；`:168 downloadState: downloadStateOf(statusFile)`；`library/download-state.js:5 if (file.present === 0) return 'deleted';`；`:59 platformWorkOf` | 1/0；2/0；2/0；2/0；3/0（K4） |
| 737 | GM-316 | 已实现成立 | `routes.js:4`（仅 request/panel/history）；`runner.js:56/40`；`admission.js:40` | 1/0 |
| 738 | GM-317 | 待依赖 `@B06-M2` 成立；note「服务端段已落地并有证据」**成立**（K4 后同一选择点给出当前版行，见 §2.5） | `presence.js:23 const present = isFile(…)`；`library/routes.js:54 /api/library/redownload`；`redownload.js:6 cardsOf(artistId).find(…relPath === relPath)`；`waterfall/repository.js:96` | 2/0；3/0；3/0（K4 两版） |
| 739 | GM-318 | 待依赖 `@B06-M2` 成立 | `repository.js:113 resumeUnfinished(now, runEpoch)`；`panel.js:21`；`read-model.js:10`；`main.js:357` | 1/0 |
| 1030 | G02 | 已实现成立 | `naming.js:14/16/17/18`（P/Y/D 三站命名）；`service.js:162 downloadFileName` | 1/0；3/0 |
| 1031 | G03 | 已实现成立 | `runner.js:40`；`repository.js:90`（retry）；`service.js:83` | 1/0 |
| 1066 | DL-01 | 已实现成立 | `source-selection.js:51 const smaller = sameSizeSmaller(…)`；`service.js:188 selectDownloadVersion`；`transfer.js:22`；`writer.js:30`；`http-get.js:103`；`size-admission.js:33` | 4/0；6/0 |
| 1070 | RUN-04 | 已实现成立 | `repository.js:117`（resumeUnfinished）；`runner.js:56`；`routes.js:4` | 1/0 |

判定：**PASS**。36 行全部状态成立：`已实现` 28 行有 `loc`＋`ev` 实跑；`待依赖` 8 行
（708/717/718/724/732/733/738/739）均写 `@B06-M2` 与依赖点（`fill.json.depends` 逐行核），
738 note 在 K4 后服务端段成立、用户点击段归 M2，`rows-b06-all.csv` 738 行与之一致。

### 2.2 I1 改动完备性

方法：把 `report-b06-m1-fix-*.md` 的「跨批改动／写面／范围」段与 `report-b06-m1*.md` 交付段
合成声明集；再取候选面内 `mtime ≥ 2026-11-23 22:00` 的文件为实际改动集（`git` 基线是
`ef53221`，B04 之后整域未跟踪，`git diff` 不可用；用 mtime ＋ 报告路径比对）。

| 方向 | 结果 |
|---|---|
| 声明→实际 | 声明集中每个产品文件均在候选面且有对应 mtime（`service.js` 17:08、`naming.js` 17:06、`repository.js` 17:06、`version-identity.js` 17:06、`display-source.js` 17:32、`order.js` 17:32、`source-display.js` 17:39、`download-badge.js` 16:59、`waterfall/repository.js` 18:57、`filter.js` 12:01、`card-resolver.js` 15:08、`writer.js`/`transfer.js` 07:56、`size-admission.js` 09:33、`source-selection.js` 08:04、`source-of.js`/`headers.js` 07:09、`task-status.js`/`panel.js`/`admission.js` 12:29、`read-model.js`/`routes.js` 04:04、`redownload.js` 04:14、`sort-key.js` 15:08、web 层 9 件 15:09—16:59、Vue 5 件 15:09—15:10） |
| K4/K5 新写面 | K4：`waterfall/repository.js`（18:57）、`tests/integration/download/736-versioned-current-file.test.js`（18:42，新）、`fill.json`/`rows-b06-all.csv`；K5：`preview-model.js` 18:45、`tag-cn.js` 18:49、`tests/unit/waterfall/state-holder-registry.test.js` 18:46（新）。全部在 §1 候选面内、与报告声明一致 |
| 实际→声明 | 候选面 121 件（含 2 新用例）在窗口内被写；未按名出现在任何 B06 报告的仍是 r10 所列 7 件测试随迁（`717-task-status-authority`、`726-same-path-version-boundary`、`646-card-identity`、`boundary-filter`、`external-links`、`filter`、`req-d019-1-foreground`），全为随模块迁移的测试适配，均单跑绿；产品代码 0 件未声明 |
| 未申报行段 | 未发现：K4 报告 §1 逐条给出 `文件:行`（`:96-122` 选择点、`:156-168` 出料、`redownload.js:6-8`）；K5 报告 §2 逐条给出登记行号；回读正文一致（§2.3、§2.6） |

判定：**PASS**（产品面无未申报改动；O-03 记观察：测试随迁未点名，非产品变更）。

### 2.3 I2 原 FAIL 项红→绿复现（审核席自跑）

审核席自跑（2026-11-24 r11 会话，串行单文件）；K4/K5 探针与机检全部由本席独立执行。

| 项 | 复跑命令 | 实跑末行 | 结论 |
|---|---|---|---|
| A1 读故障逃出生命周期 | `node --test tests/unit/download/720-file-read-error-retry.test.js` | `tests 1 / pass 1 / fail 0` | 绿 |
| A2 缺会话不跨站取图 | `…/1066-absent-session-stop-at-source.test.js` | `3 / 3 / 0` | 绿 |
| A3 同内容跨站共享状态 | `…/726-cross-site-shared-status.test.js` | `3 / 3 / 0` | 绿 |
| A4 738 空函数／真触发 | `…/738-deleted-redownload.test.js`、`…/588-redownload-triggers.test.js` | `2/2/0`、`3/3/0` | 绿（单版＋K4 两版） |
| A5 零调用公开面 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1326` | 绿 |
| R4-1 同路径旧内容短路 | `…/726-same-path-version-boundary.test.js` | `1 / 1 / 0` | 绿 |
| R4-2 来源回链与徽标共灭 | `tests/unit/waterfall/726-badge-source-split.test.js`、`unit/waterfall/external-links.test.js`、`integration/waterfall/external-links.test.js` | `3/3/0`、`7/7/0`、`5/5/0` | 绿 |
| R4-3 四偏好常量零读者 | `rg -n "WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)" src tests` | 12 行全在 `ui-pref-catalog.js`（含 case 消费） | 绿 |
| N1 版本回执 | `…/726-version-in-flight-coexist.test.js` | `2 / 2 / 0` | 绿 |
| N2 图库重复入队 | `…/726-shared-status-consumers.test.js` | `5 / 5 / 0` | 绿 |
| N3 落盘覆盖旧版 | `…/726-version-in-flight-coexist.test.js`、`tests/unit/download/730-restart-from-scratch.test.js` | `2/2/0`、`1/1/0` | 绿 |
| K1 内容身份单一判定 | `…/726-version-in-flight-coexist`、`728-queue-content-identity`、`710-local-complete-library-scan`、`735-local-complete-no-copy` | `2/2/0`、`1/1/0`、`1/1/0`、`1/1/0` | 绿 |
| K2 前端输出归属 | `…/726-badge-source-split.test.js`；`rg -n "waterfall-model" src tests tools` | `3/3/0`；仅 `waterfall/filter.js:6` 陈旧注释（O-08） | 绿 |
| K3 展示行单点 | `…/726-display-row-single-point.test.js` | `4 / 4 / 0`（前端三消费方按 `displayRowIndex` 取行） | 绿 |
| **K4**（F1） | `node D:/tmp/b06-r10/probe-versioned.mjs`；`node D:/tmp/b06-fix-k4/probe-real726y-versioned.mjs`；核对 `D:/tmp/b06-fix-k4/commutation.txt` | 探针输出：`CARD={"rel":"a1/910 a1-1.jpg",…,"state":"downloaded"}`、`REVEAL={…,"relPath":"a1/910 a1-1.jpg"}`、`REDL_NEW={"ok":…}`、`DELETED_CARD={…,"state":"deleted"}`、`REDL_DELETED={"ok":…}`；Y 站版 `CARD={"relPath":"画师甲/910 画师甲-1.jpg","state":"downloaded","present":1}`、`AFTER_DELETE={…,"state":"deleted","present":0}`；commutation 文件 `tests 3 / pass 0 / fail 3` ＋ `RESTORED=true` | 绿（F1 闭合） |
| **K5**（F2） | `node --test tests/unit/waterfall/state-holder-registry.test.js`；核对 `k5-red-marker.txt`、`k5-red-writer.txt`、`k5-green1.txt` | 本席自跑 `tests 3 / pass 3 / fail 0`；红1 `pass 0 / fail 3`（无登记行）；红2 `pass 2 / fail 1`（写方不一致：`probeSecondWriter`）；绿 `pass 3 / fail 0` | 绿（F2 闭合） |

判定：**PASS**（16 项均可由审核席自跑复绿；K4/K5 红绿由本席独立取证）。

### 2.4 I3 消费端反证

对每个改动文件取全部直接 import／调用方（`D:/tmp/b06-r10/importers.mjs` 扫 `src`＋`tests`
的 from 边 ＋ 本席对 9 个未入 targets 的改动文件逐个 `rg -F "/<module>.js'" src tests`），
并以全量 `node --test`（1648 例）＋ 定向单文件复跑取证。

| 改动文件 | 直接消费方 | 反证（断言/用例） |
|---|---|---|
| `download/service.js` | `domain.js:4`、`routes.js`、`wiring/download-domain.js`、fixture×3 | `708-card-payload` 4/4；`712-batch-route` 1/1；`723-duplicate-request-route` 1/1 |
| `download/repository.js` | `service.js`、`runner.js`、`panel.js`、`read-model.js`、published 路由 | `718`/`733`/`739`/`729`/`730` 全绿；`726-shared-status-consumers` 5/5 |
| `download/version-identity.js` | `repository.js:4 sameVersion`、`service.js:15 sameContent` | K1 四用例 5/5；`rg sameContent\|sameVersion` 仅 3 处消费（含测试） |
| `download/naming.js` | `admission.js:4`、`service.js:12`、`source-selection.js:4` | `1030-site-naming` 1/1；`708-platform-identity` 3/3；`1066-static-version-selection` 4/4 |
| `download/writer.js`/`transfer.js` | `service.js:9` 注入 `writeOriginal`、`domain.js:7/8`、`runner.js` | `719-stream-abort-no-commit` 2/2；`1066-streaming-transfer` 6/6；`730` 1/1 |
| `waterfall/display-source.js` | `waterfall/repository.js:12`、`order.js:6`、`preview/hd.js:11`、`download/card-resolver.js:7` | `668-display-source-authority` 1/1；`726-display-row-single-point` 4/4；`726-cross-site-shared-status` 3/3；预览族全量绿 |
| `waterfall/order.js` | `waterfall/domain.js:12` | 全量瀑布/分页/排序用例绿；`sort-key.test` 7/7；`filter.test` 2/2；`boundary-filter.test` 4/4 |
| `web/source-display.js` | `external-links.js:10`、`WaterfallCard.vue:21`、`PreviewToolbar.vue:66` | `726-display-row-single-point` 4/4；`external-links` 7/7＋5/5 |
| `web/download-badge.js` | `WaterfallCard.vue:22`（唯一生产消费）＋测试 5 处 | `726-badge-source-split` 3/3；`736-per-card-status`/`738-deleted-redownload`/`736-danbooru-prefix-match`/`726-shared-status-consumers` 各 1—2 例绿 |
| `download/admission.js` | `domain.js`、`service.js`、`wiring/*` | `708-platform-identity` 3/3；`720` 三件；`1066-stream-truncated-admission` |
| `download/card-resolver.js` | `domain.js` | `1066-card-version-selection`、`1066-empty-response-not-delisted`、`1066-temporary-source-wait`、`726-card-content-key` |
| `download/size-admission.js` | `domain.js` | `720-obtained-size-admission`、`720-file-read-error-retry`、`720-reject-release-retry` |
| `download/source-selection.js` | `service.js` | `1066-static-version-selection`、`1066-unknown-version-size` |
| `download/source-of.js` | `admission.js`、`headers.js`、`service.js` | `1030-site-naming` 1/1 |
| `download/headers.js` | `preview/hd.js`、`wiring/download-domain.js` | `1066-headers` 1/1 |
| `download/task-status.js` | `panel.js`、`repository.js`、`service.js` | `717-task-status-authority` 1/1 |
| `download/panel.js` | `read-model.js` | `717`/`718`/`724`/`733`/`739` 读面用例 |
| `download/read-model.js` | `domain.js`、两份 fixture | 同上 |
| `download/routes.js` | `main.js`、`http/routes.js`、各 integration fixture | `708`/`712`/`723`/`724`/`727`/`737`/`1070` |
| `download/redownload.js` | `domain.js`、`736-versioned-current-file` | `588-redownload-triggers` 3/3；K4 用例第 2 例按当前版路径命中卡片 |
| `waterfall/filter.js` | `order.js` | `filter` 2/2、`boundary-filter` 4/4、`727`、`726-shared-status-consumers` 5/5 |
| `waterfall/sort-key.js` | `order.js` | `sort-key` 7/7 |
| `web/request-query.js` | `page-navigation.js`、`WaterfallPage.vue` | 瀑布／分页／排序用例全绿 |
| `web/card-identity.js` | `preview-model.js`、`WaterfallMasonry.vue` | `646-card-identity` 1/1 |
| `web/foreground-color.js` | `CardActions.vue` | `req-d019-1-foreground` 1/1 |
| `web/page-navigation.js` | `WaterfallPage.vue` | `689-page-navigation` |
| `web/view-anchor.js` | `WaterfallPage.vue` | `688-refresh-body`／`688-completion-refresh-race` |
| `web/preview-model.js` | `CardActions.vue`／`PreviewDialog.vue`／`PreviewImage.vue`／`WaterfallMasonry.vue`／`WaterfallPage.vue` | `preview-model` 用例族；K5 机检 3/3 |
| `web/external-links.js` | `CardActions.vue`／`CardContextMenu.vue`／`PreviewToolbar.vue`／`WaterfallCard.vue` | `external-links` 7/7＋5/5；`726-display-row-single-point` 4/4 |
| `web/tag-cn.js` | `web/main.js`（`ensureTags` 预热）、消费组件 `translate` | K5 机检 3/3（写/读方登记比对） |
| `WaterfallMasonry.vue`／`CardActions.vue`／`WaterfallCard.vue`／`PreviewToolbar.vue`／`WaterfallPage.vue` | 模板挂载与页面编排 | 全量 1648/0 ＋ 页面级 `684-cold-start-baseline`（e2e 不在本轮范围） |

判定：**PASS**：全部声明改动文件的直接消费方至少一条断言不破；全量 1648 例 0 fail。

### 2.5 I4 联动反证

跨层对账：同一业务事实在「改动处」与「未改动处」是否同一判定。

| 业务事实 | 改动侧判定点 | 未改动侧判定点 | 实测 | 结论 |
|---|---|---|---|---|
| 内容键身份 | `version-identity.js:7/11`；`service.js:88/93`；`download/repository.js` 队列 `contentKey` 列 | 入队 `repository.js:63`；图库 upsert `service.js:142-148`；落盘 `writer.js:18`；读面 `waterfall/repository.js:98-100` 按 `currentVersionRowsOf` 投影 | K1 四用例 5/5；K4 用例 3/3（两版并存同指当前版） | 一致 |
| 展示行 | `display-source.js:25` → `order.js:27` 随卡出 `displayRowIndex` | 前端 `source-display.js:11`、`external-links.js`、`WaterfallCard.vue:21` | `726-display-row-single-point` 4/4；`external-links` 7/7＋5/5 | 一致 |
| 下载态 | `download-state.js:4-6` 唯一定义；`waterfall/repository.js:168` 出料 `downloadState` | 前端 `download-badge.js:10-12` 只映射；`WaterfallCard.vue:36` | 736 ev 全绿；`726-shared-status-consumers` 5/5；K4 第 2/3 例 `deleted` 可达 | 状态判定一致 |
| 卡片目标文件（relPath／定位／重下） | `waterfall/repository.js:96-122 selectCardFile`（唯一选择点）→ `:156-168` 四键同源派生；`:197` previewFacts、`:201-204` revealTarget 派生 `card.relPath`；`redownload.js:6` 按 `cardsOf` 出料命中 | 下载态按同一 `statusFile`（`:166-168`）；726 跨站分支 `:115-119` 与既有用例一致 | K4 探针（§2.3）：CARD/REVEAL/REDL/DELETED_CARD/REDL_DELETED 全指当前版；Y 站版同指 `-1.jpg`；commutation：移走选择点则 736/738 全红（共灭） | **一致（F1 闭合）** |

F1 闭合实证（K4）：r10 探针的红输出（relPath 停旧版、`REDL_NEW=null`、`DELETED_CARD.state=not_downloaded`）
在当前字节不复现——`probe-versioned.mjs` 与 `probe-real726y-versioned.mjs` 均输出当前版路径与
`deleted`/重下可达；`selectCardFile` 抛错时 736 用例三例全红（`commutation.txt`），
证明 relPath／present／owned／downloadState／previewFacts／revealTarget／重下入参同源共灭。

判定：**PASS**（两版并存下「文件选择」与「状态选择」已是同一判定；未改动路径消费同一 `selection`）。

### 2.6 模块化四子条

**① 依赖接口不依赖实现**

面内 62 件逐件读 import 面（`importers.mjs` targets 20 件 ＋ 本席逐个 rg 9 件 ＋ Vue/页面模板）：
跨域引用全部是具名导出调用，无读写他域内部字段。唯一深引用仍是
`waterfall/repository.js:7 → library/naming.js#parseImageName`（`legacy-audit.md:60` 第 16 条
已登记存量，整改 CLOSED，非本轮新增，记 O-05）；`download/card-resolver.js:7 →
waterfall/display-source.js` 消费的是导出函数。判定：**PASS**。

**② 单一职责**（逐模块回答「移走该问题，哪些输出一起失效」；共 62 件，r10 表 60 件全量复核不缩面，
新增 `version-identity.js` 前已列、本轮新增 `state-holder-registry.test.js` 属机检非产品模块）

`src/server/download/**`（19 件）与 `src/server/waterfall/**`（11 件）逐个回答共灭：
`admission.js` 移走「下载准入判定」→ 全部建任务输入失效；`card-resolver.js` → 请求定位来源失效；
`domain.js` → 全部下载能力实例失效；`headers.js` → 取件请求头失效；`naming.js` → 落盘命名失效；
`panel.js` → 面板项与角标失效；`read-model.js` → 717/718/724/732/733/739 读面失效；
`redownload.js` → 重下入口失效；`repository.js`（download）→ 任务持久化全失效；
`routes.js` → 全部下载 HTTP 入口失效；`runner.js` → 任务执行失效；`service.js` → 下载域服务面失效；
`size-admission.js` → 尺寸门槛失效；`source-of.js` → 站点命名／取件头／优先级失效；
`source-selection.js` → 版本选择失效；`task-status.js` → 运行态判断失效；`transfer.js` → 字节获取失效；
`version-identity.js` → 去重／本地完成／路径占用判定失效；`writer.js` → 文件产出失效；
`display-source.js` → 排序键／展示日期／前端取行／取件版本四处同时失效；
`filter.js` → 筛选输出失效；`order.js` → 排序／分页输入失效；`paging.js` → 分页切片失效；
`repository.js`（waterfall）→ 卡片／预览／定位／重下转口失效（K4 后选择点唯一，见 §2.5）；
`reveal.js` → 696 定位失效；`routes.js` → 全部瀑布 HTTP 面失效；`snapshot.js` → 冻结快照失效；
`sort-key.js` → 排序失效；`view.js` → 瀑布视图数据失效。

`src/web/waterfall/**`（30 件）逐个回答共灭：
`BlacklistModal.vue` → 名单编辑交互；`CardActions.vue` → 卡片动作面；`CardContextMenu.vue` → 右键行为；
`DpyAction.vue`/`DpyConfirmDialog.vue` → DPY 入口／确认流程；`PreviewDialog.vue` → 预览窗口；
`PreviewImage.vue` → 预览呈现；`PreviewToolbar.vue` → 工具栏；`ViewFilterControl.vue` → 筛选交互；
`WaterfallCard.vue` → 卡片渲染；`WaterfallMasonry.vue` → 瀑布布局；`WaterfallPage.vue` → 页面编排；
`card-identity.js` → 角度／导航键；`completion-refresh.js` → 完成刷新；`download-badge.js` → 徽标输出；
`dpy-api.js` → 提交 HTTP；`dpy-model.js` → 锚点数据；`external-links.js` → 卡片／预览外链；
`foreground-color.js` → 可读性适配；`layout-model.js` → 列／跨度计算；`page-navigation.js` → 导航；
`preview-model.js` → 预览旋转／导航／下载请求（角度态已登记）；`refresh-channel.js` → 刷新提交；
`request-query.js` → 首屏／刷新查询；`similarity-api.js` → 相似事实读取；
`similarity-model.js` → 游标与范围判定；`similarity-session.js` → 相似刷新编排；
`source-display.js` → 卡片来源／外链取值；`tag-cn.js` → 译名（词典态已登记）；`view-anchor.js` → 锚点恢复。

K4 共灭证据：`selectCardFile` 抛错 → 736 用例三例全红（`commutation.txt`），relPath、present、
owned、downloadState、previewFacts、revealTarget、重下定位一起失效，证明这组输出归属同一问题。
判定：**PASS**。62 件未见「还…还…顺手…」型混合职责。

**③ 组合优先于继承**

面内 62 件 `rg "\bextends\b"` 零命中（本席自跑 `src/server/download src/server/waterfall src/web/waterfall`
exit=1 无命中）；全仓唯一命中 `server/library/rename-undo.js:6 class UndoFailure extends Error`，
不在本 M 候选面、属存量（`legacy-audit.md:94` 与该命中不一致 → O-11，交二审／存量账）。判定：**PASS**。

**④ 状态纪律**

- 面内模块级可变状态实测 2 处（`rg "^(const|let|var)\s+\w+\s*=\s*Vue\.observable|^(let|var)\s"`
  面内仅 2 行）：`web/waterfall/preview-model.js:16 const state = Vue.observable({ angles: {} })`、
  `web/waterfall/tag-cn.js:9 const state = Vue.observable({ map: {} })`。
- 两处均有代码内 `@state-holder` 登记（`:15`/`:8`），登记内容：
  `state.angles write=rotate90,resetAngle read=rotate90,resetAngle,rotationOf`；
  `state.map write=ensureTags read=translate`。
- 机检用例 `tests/unit/waterfall/state-holder-registry.test.js` 三例：①每处 `Vue.observable`
  上方 ≤3 行内有可解析登记行；②登记自报 write/read 与代码触碰点完全相等（stripComments 反推，
  无未登记模块级 `let/var`）；③`export-contract` 快照 `stateHolders` 行号＝代码登记行（跑真工具）。
  本席自跑 `tests 3 / pass 3 / fail 0`。
- 快照一致性：`node tools/export-contract.mjs --out D:/tmp/contract-review-r11.json --seqs "…"`
  输出 `state=4`（`server/main.js:52`、`misc-search/artist-focus.js:4`、
  `preview-model.js:15`、`tag-cn.js:8`），`seqMissing=[]`，与代码内 4 行 `@state-holder`
  （`rg -n "@state-holder" src` 实测 4 行）完全一致。
- 闭包内实例态不计：`snapshot.js:19-20`、`similarity-session.js:32-38`、`runner.js:13-14`、
  `writer.js:37-38` 均为工厂内实例状态，随实例生命周期，未模块级泄漏。
- 交界事实：`web/shell/exit-flow.js:7` 同类未标注，但 `legacy-audit.md:132` 已登记、
  `legacy-remediation-build-closeout.md` 45/45 CLOSED；不重复计入 F2，列 O-11 供二审核定
  「登记在册」能否替代代码内标注（`store.js`/`panel-stream.js` 属豁免名单）。

判定：**PASS**（F2 闭合：代码内登记、读写方清单、快照三者一致）。

### 2.7 根因归并（根因复判）

**R1（F1）→ 已闭合**：缺「卡片当前目标文件」的唯一身份 —— 现已合并到
`waterfall/repository.js:96-122 selectCardFile` 一处：按 `currentVersionRowsOf:79-85` 的投影
一次选出本卡行，返回 `{relPath,statusFile}`；`cardOf:156-168` 四键（relPath/present/owned/downloadState）
同一 `selection` 派生；`previewFacts:197` 与 `revealTarget:201-204` 派生 `card.relPath`；
`redownload.js:6` 按该出料命中。`matchLocalFile`／`sharedLocalFileOf` 已删（rg 零命中）。
- 删除自检（审核席复核 `commutation.txt`）：把 `selectCardFile` 入口改为抛错后，
  736 三例全红（`tests 3 / pass 0 / fail 3`）、脚本复原自报 `RESTORED=true` ——
  移走该选择点，卡片 relPath、present、owned、downloadState、previewFacts、revealTarget、
  重下定位一起失效，证明整改落在根因选择点而非症状分支。
- 整改性质：K1（`version-identity.js`＋状态换到当前内容键）是根因方向第一步，只覆盖下载／状态侧；
  K4 把「哪一份本地文件属于当前版」这一事实归并到同一选择点，路径侧旧规则已删 ——
  r10 的「半根因、半症状」缺口闭合。K2／K3 保持真根因整改（前端重选谓词已删）。

**R2（F2）→ 已闭合**：缺「模块级可变状态持有者」的代码内台账 —— 两处持有者
（`preview-model.js:15`、`tag-cn.js:8`）现均有 `@state-holder` 登记行，格式可机检
（write=/read= 与代码触碰点比对）；三条机检用例红绿两态均可由审核席复现；
快照 `state=4` 与代码 4 行一致。删除自检：登记是台账本身，无可删机件；摘掉登记行即红
（`k5-red-marker.txt` 三例全红）、加第二个写方即红（`k5-red-writer.txt`），恢复即绿 ——
机检校验的是「登记与代码一致性」这一要求本身，不是给不存在的东西加判定。

判定：**PASS**（R1／R2 均为根因整改落地，非症状修补）。

### 2.8 禁补丁套补丁／禁无主判定

| 项 | 实测 | 结论 |
|---|---|---|
| 同一事实两份权威 | 文件选择已并到 `selectCardFile` 一处；`matchLocalFile`/`sharedLocalFileOf` 删除（rg 零命中）；状态纪律登记与快照一致；`repository.js:115 contentKeys.has(...)` 与 `version-identity.sameContent` 当前等值（精确字符串比较），列 O-12 供后续收口到单一口，非两套算法 | PASS |
| 零调用公开面 | 面内 60 件导出名全仓检索 `ORPHANS=0`（`D:/tmp/b06-r10/scan-orphans.mjs`）；`verify-readers` `PASS ZERO-READER keys=1326` | PASS |
| 不可达分支／为以后回退 | `card-resolver.js:13-20 isTransientOutcome` 对未知观察名返回 true＝失败分类器 fail-safe（有 `1066-temporary-source-wait` 用例），非「以后可能」回退；`selectCardFile` 三个分支各有用例（legacy 无键：736-danbooru；跨站：726-cross-site；删除：K4 新 738 用例）；其余未见 | PASS |
| 陈旧注释 | `filter.js:6` 仍指已删的 `web/waterfall/waterfall-model.js`（O-08）；`download-badge.js:2` 的 `repository.js:131–151` 行号已漂移（O-01） | 观察 |

判定：**PASS**。

## 3 gate 原命令末行

审核席自跑（2026-11-24 r11 会话）：

| 命令 | 末行 |
|---|---|
| `node --test` | `tests 1648 / pass 1647 / fail 0 / cancelled 0 / skipped 1`（`duration_ms 36557`） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1326` |
| `node tools/verify-batch-table.mjs B06` | `PASS T1—T7` ＋ `PASS BATCH-TABLE B06`（`统计：（待填）76`＝勾选表终态未填，属第二段） |
| `node tools/export-contract.mjs --out D:/tmp/contract-review-r11.json --seqs "708,712,720,723,724,725,727,737,738,739,1030,1031,1066,1070"` | `SNAPSHOT modules=296 seq=72/14 missing=0 state=4` |
| 体积（12 类后缀，`>20000 B`） | `CODE_FILES=771 OVER=0 MAX=19992` |

## 4 观察（非阻断）

| 编号 | 事实 | 去向 |
|---|---|---|
| O-01 | `download-badge.js:2` 注释 `repository.js:131–151` 行号漂移（K4 后选择点在 `waterfall/repository.js:96-122`） | 记录层微瑕，随后续触碰校正 |
| O-02 | `722` 负向义务仅靠用例名＋`service.js:59/62` 事实承载（无损坏处理入口），已按 K4 §4.3 补锚点 | 账目回填随第二段 |
| O-03 | 7 件测试随模块迁移未在任何 B06 报告按名出现（`717-task-status-authority`、`726-same-path-version-boundary`、`646-card-identity`、`boundary-filter`、`external-links`、`filter`、`req-d019-1-foreground`），单跑全绿 | 施工报告补名单 |
| O-04 | `712-batch-route` 并行偶发 `fetch failed`（本席串行单跑 1/1 绿） | 端口抖动，非产品缺陷 |
| O-05 | `waterfall/repository.js:7 → library/naming.js` 深引用（`legacy-audit.md:60` 第 16 条已登记） | 存量账 |
| O-06 | `redownload.js` 依赖 `relPath` 唯一性；K4 后该 relPath 恒指当前版，两版并存场景由选择点解决 | 已闭合，无残留 |
| O-07 | `preview-model.js:10` 注释称 `.rot` 由 B06 执行链写 | 跨批观察（B06 后续 M） |
| O-08 | `filter.js:6` 陈旧注释指已删 `waterfall-model.js` | 下次触碰该文件时删 |
| O-09 | `rows-b06-all.csv` 738 note 已按 K4 重写（服务端段成立＋用户点击段归 M2）；`fill.json` 36 行与之一致 | 已随整改回填 |
| O-10 | `panel.js:23` 的 `completed` 只计本次 run，与 739 口径一致 | 无违背 |
| O-11 | `rename-undo.js:6 extends Error` 与 `legacy-audit.md:94`「测试侧唯一 extends」不一致；`exit-flow.js:7` 只在台账登记、无代码内 `@state-holder` | 交二审／存量账裁定 |
| O-12 | `repository.js:115 contentKeys.has(...)` 与 `version-identity.sameContent` 是同一判定的两种写法（当前等值，精确字符串比较） | 后续收口到单一口，非本轮缺陷 |
| O-13 | `tests/integration/download` 现为 26 件、`tests/unit/waterfall` 39 件（较派单基数各＋1，即 K4/K5 新用例）；派单 §1 基数未更新 | 记录层观察，不影响判定 |

## 5 交付末行

| 判据 | 结论 |
|---|---|
| 1 功能完整（36 行） | PASS（36 行状态＋depends＋loc＋ev 三者自洽；738 note K4 后成立） |
| 2 I1 改动完备性 | PASS（产品面 0 未申报；O-03 测试随迁记观察） |
| 3 I2 原 FAIL 项红→绿 | PASS（A1—A5、R4-1/2/3、N1/2/3、K1/K2/K3、K4/K5 审核席自跑全绿） |
| 4 I3 消费端反证 | PASS（§2.4 覆盖声明集全部改动文件，直接消费方各至少一条断言；全量 1648/0） |
| 5 I4 联动反证 | PASS（文件选择与状态选择同一判定；未改动路径消费同一 `selection`；commutation 共灭） |
| 6 模块化四子条 | PASS（接口依赖 PASS；单一职责 PASS／62 件共灭；组合 PASS；状态纪律 PASS／登记快照一致） |
| 7 根因归并 | PASS（R1／R2 已闭合，删除自检与整改性质均成立） |
| 8 禁补丁／禁无主判定 | PASS（零调用面 0、无不可达回退；O-12 等值写法记观察） |

合计：8 条判据 **PASS 8 ／ FAIL 0**。

B06_M1_REVIEW_FULL_R11: PASS 8 / FAIL 0
