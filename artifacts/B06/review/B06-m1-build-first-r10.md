FIRST_REVIEW_FULL: FAIL/3

# B06 M1 施工 一审（全量 r10）

- 日期：2026-11-24
- 批次／里程碑：B06 / M1（下载执行链）
- 口径：全量＝派单 §2 全部 8 条 ＋ §1 全部候选文件；不抽样、不沿用上轮结论。
- 结论：**FAIL/3（8 条判据：PASS 5 ／ FAIL 3，归并为 2 条根因）**。F1＝同页两版并存时瀑布读面／
  重下入口无「目标文件（内容版本）」身份（判据 1、5）；F2＝两个模块级可变状态无
  `@state-holder` 登记（判据 6 第 4 子条）。I1—I3、其余四子条、gate 全绿。首行 `<n>` ＝ FAIL 判据条数。

## 0 复核方法

| 项 | 做法 |
|---|---|
| 全量面 | `src/server/download/**` 19 件、`src/server/waterfall/**` 11 件、`src/web/waterfall/**` 30 件、`tests/unit/download/**` 47 件、`tests/integration/download/**` 25 件、`tests/unit/waterfall/**` 38 件（实测计数与派单 §1 一致） |
| 逐行核账 | 从 `artifacts/B06/fill.json` 读 36 行；`loc` 逐条按当前字节回读（脚本见 §2.1 说明），`ev` 逐文件单跑 |
| 复现 | 审核席自跑全部 gate；原 FAIL 项与 K1—K3 由审核席自己跑；联动反证用仓外探针（`D:/tmp/b06-r10/**`，只读真实工厂＋临时库） |
| 不采信 | 散文、施工声明、`fill.json` 自报状态；状态只在有实跑证据时成立 |

## 1 候选面与声明改动

候选面计数（`Get-ChildItem <dir> -Recurse -File`）：download 19、server/waterfall 11、
web/waterfall 30、tests/unit/download 47、tests/integration/download 25、tests/unit/waterfall 38。
与派单 §1 完全相同（19/11/30/47/25/38）。

声明改动面＝整改链 20 份 `report-b06-m1-fix-*.md` 的「跨批改动／写面／范围」段 ＋ 施工报告
`report-b06-m1*.md`。逐文件比对见 §2.2。

## 2 逐项判定

### 2.1 功能完整（36 行逐行）

回读脚本：按 `fill.json` 每行 `loc` 逐条读当前字节的该行（PowerShell `Get-Content` 行号直取），
并逐条单跑 `ev`（`node --test --test-reporter=tap <ev>`，仓外结果 `D:/tmp/b06-r10-perfile.txt`）。
`[loc旧]` ＝ 该锚点仍指向 K1—K3 改线前的旧行（非可执行行或非本义务语句），只记观察
（O-01）；该行仍有至少一个锚点承载义务且 `ev` 全绿。`722` 是唯一「全部锚点均不承载义务」的行，
其义务由用例名＋代码事实（`service.js:62` 只判 `size > 0`、无修复入口）承载。

| seq | id | 状态判定 | loc 回读（摘录） | ev 实跑 |
|---|---|---|---|---|
| 708 | GM-022 | 待依赖 `@B06-M2` 成立：服务端 `requestCard`／`explicitClick` 有证据，前端下载函数写明去向 | `admission.js:19 if (input.explicitClick !== true)…`；`service.js:116 }`[loc旧]；`routes.js:10 service.requestCard(body ?? {})` | 1/0；4/0 |
| 709 | GM-023 | 已实现成立 | `admission.js:45 workId: input.workId,`；`service.js:169 return {`（单位构造） | 1/0 |
| 710 | GM-024 | 已实现成立 | `service.js:80` 注释[loc旧]；`admission.js:40 if (localComplete)…` | 1/0 |
| 711 | GM-028 | 已实现成立 | `service.js:123 const slash`[loc旧·targetPathFor]；`repository.js:28 INSERT INTO download_task`（含 `page_index`） | 1/0 |
| 712 | GM-054 | 已实现成立 | `service.js:184` 空行[loc旧]；`routes.js:8 path: '/api/download/request'`（唯一端点） | 1/0；1/0 |
| 713 | GM-055 | 已实现成立 | `runner.js:18 while (active < concurrency)`；`service.js:53 clock,`（注入面） | 1/0 |
| 714 | GM-056 | 已实现成立 | `runner.js:40 if (repo.recordFailure…)`＋`:41-44` 定时器重试；`repository.js:90 now,` | 1/0 |
| 715 | GM-057 | 已实现成立 | `runner.js:56 repo.resumeUnfinished(clock(), runEpoch)`；`repository.js:117 runEpoch,` | 1/0 |
| 716 | GM-066 | 已实现成立 | `writer.js:18 export function writeOriginal`；`admission.js:21 convertTo` 拒绝 | 1/0 |
| 717 | GM-077 | 待依赖 `@B06-M2` 成立：服务端面板读面有证据，面板 UI 写明去向 | `panel.js:28 return { expandable…}`；`read-model.js:7 panel()`；`runner.js:40`[loc旧] | 1/0 |
| 718 | GM-078 | 待依赖 `@B06-M2` 成立 | `panel.js:21 .filter(task => completed && run_epoch === runEpoch)`；`repository.js:126 );`[loc旧] | 1/0 |
| 719 | GM-088 | 已实现成立 | `library/removal.js:20/21` 双域 cleanup；`crawl/engine.js:249 abortForArtist`；`repository.js:109 now,` | 1/0；1/0；2/0 |
| 720 | GM-089 | 已实现成立 | `size-admission.js:13 width < 1700 || height < 770`；`service.js:95 }`[loc旧]；`runner.js:40` 重试 | 3/0 |
| 721 | GM-141 | 已实现成立 | `service.js:60 try {`（fileComplete）；`service.js:80` 注释[loc旧] | 2/0 |
| 722 | GM-163 | 已实现成立（负向）：无自动损坏处理入口；无键路径按非空文件判完成 | `service.js:62 return stat.isFile() && stat.size > 0;`（实际承载）；`service.js:80` 注释[loc旧·唯一锚点] | 2/0 |
| 723 | GM-201 | 已实现成立 | `repository.js:62 {`（findActive 比较体）；`service.js:165 pageIndex,` | 2/0；1/0 |
| 724 | GM-202 | 待依赖 `@B06-M2` 成立 | `panel.js:19`；`read-model.js:7`；`routes.js:17 /api/download/panel` | 1/0 |
| 725 | GM-206 | 已实现成立 | `runner.js:40` 只走内部重试；`routes.js:4`（无立即重试路由） | 1/0 |
| 726 | GM-207 | 已实现成立 | `service.js:86 if (!file.present) continue;`；`writer.js:18`；`library/repository.js:70`；`scanner.js:52`；`022…sql:2` | 3/0 |
| 727 | GM-235 | 已实现成立 | `routes.js:4`（无单图忽略端点）；`filter.js:21/35/55` | 1/0 |
| 728 | GM-279 | 已实现成立 | `repository.js:63 contentKey: task.content_key`；`023…sql:2` | 2/0 |
| 729 | GM-280 | 已实现成立 | `runner.js:56`；`repository.js:117`；`main.js:357 download.start()` | 1/0 |
| 730 | GM-281 | 已实现成立 | `writer.js:18 writeOriginal`（整份覆写）；`repository.js:117`[loc旧] | 1/0 |
| 731 | GM-282 | 已实现成立 | `runner.js:40` 失败留 active 并排重试；`repository.js:83 now,` | 1/0 |
| 732 | GM-284 | 待依赖 `@B06-M2` 成立 | `service.js:176 ext,`[loc旧]；`read-model.js:7`；`runner.js:18` | 1/0 |
| 733 | GM-285 | 待依赖 `@B06-M2` 成立 | `panel.js:21/23`；`repository.js:126 );`[loc旧]；`read-model.js:10 history()` | 1/0 |
| 734 | GM-286 | 已实现成立 | `repository.js:53 nextPending ORDER BY id`；`runner.js:18/40` | 2/0 |
| 735 | GM-287 | 已实现成立 | `service.js:80` 注释[loc旧]；`service.js:84 candidates`；`admission.js:40` | 2/0 |
| 736 | GM-299 | 已实现成立（单版情形） | `repository.js:128 downloadState: downloadStateOf(...)`（`151` 为 previewFacts 返回行，loc旧）；`download-state.js:5`；`repository.js:60` | 1/0；2/0；2/0 |
| 737 | GM-316 | 已实现成立 | `routes.js:4`（仅 request/panel/history）；`runner.js:56/40`；`service.js:80`[loc旧] | 1/0 |
| 738 | GM-317 | **待依赖 `@B06-M2` 成立；但 note「服务端段已落地并有证据」不成立（见 F1）** | `presence.js:23`；`library/routes.js:54`；`redownload.js:8`；`repository.js:151` | 2/0；3/0（仅单版） |
| 739 | GM-318 | 待依赖 `@B06-M2` 成立 | `repository.js:116`（resume SQL）[loc旧]；`panel.js:21`；`read-model.js:10`；`main.js:357` | 1/0 |
| 1030 | G02 | 已实现成立 | `naming.js:14/16/17/18`（P/Y/D 三站命名）；`service.js:162 downloadFileName` | 1/0；3/0 |
| 1031 | G03 | 已实现成立 | `runner.js:40`；`repository.js:90`（retry）；`service.js:80`[loc旧] | 1/0 |
| 1066 | DL-01 | 已实现成立 | `source-selection.js:51`；`service.js:151` 注释[loc旧]；`transfer.js:22`；`writer.js:30`；`http-get.js:103`；`size-admission.js:33` | 4/0；6/0 |
| 1070 | RUN-04 | 已实现成立 | `repository.js:117`（resumeUnfinished）；`runner.js:56`；`routes.js:4` | 1/0 |

合计：36 行中 35 行状态成立；738 的「服务端段已落地」在「同作品同页并存两版」下不成立 → F1。
`待依赖` 8 行（708/717/718/724/732/733/738/739）均已写 `@B06-M2` 与依赖点（见 `fill.json.depends`）。

### 2.2 I1 改动完备性

方法：把 `report-b06-m1-fix-*.md` 的「跨批改动／写面／范围」段与 `report-b06-m1*.md` 的交付段
合成声明集；再取候选面内 `mtime ≥ 2026-11-23 22:00` 的文件为实际改动集（`git` 基线是
`ef53221`，B04 之后整域为未跟踪，`git diff` 不可用；故用 mtime ＋ 报告路径比对）。

| 方向 | 结果 |
|---|---|
| 声明→实际 | 声明中每个产品文件均在候选面且有对应 mtime：`service.js`(17:08)、`naming.js`(17:06)、`repository.js`(17:06)、`version-identity.js`(17:06)、`display-source.js`(17:32)、`order.js`(17:32)、`source-display.js`(17:39)、`download-badge.js`(16:59)、`waterfall/repository.js`(17:36)、`waterfall/filter.js`(12:01)、`card-resolver.js`(15:08)、`writer.js`/`transfer.js`(07:56)、`size-admission.js`(09:33)、`source-selection.js`(08:04)、`source-of.js`(07:09)、`headers.js`(07:09)、`task-status.js`(12:29)、`panel.js`(12:29)、`admission.js`(12:29)、`read-model.js`/`routes.js`(04:04)、`redownload.js`(04:14)、`sort-key.js`(15:08)、`request-query.js`/`card-identity.js`/`foreground-color.js`/`view-anchor.js`/`page-navigation.js`/`preview-model.js`/`WaterfallMasonry.vue`/`CardActions.vue`(15:09)、`WaterfallPage.vue`(15:10)、`external-links.js`/`WaterfallCard.vue`/`PreviewToolbar.vue`(16:59) |
| 实际→声明 | 候选面 119 件在窗口内被写；其中 7 件测试文件未在任何 B06 报告里**按名**出现（O-03）：`717-task-status-authority.test.js`、`726-same-path-version-boundary.test.js`、`646-card-identity.test.js`、`boundary-filter.test.js`、`external-links.test.js`、`filter.test.js`、`req-d019-1-foreground.test.js`。7 件全为随模块迁移的测试适配，均单跑绿（§3）；产品代码 0 件未声明 |
| 未申报行段 | 未发现：K1—K3 报告逐条给出 `文件:行`，回读正文一致（见 §2.3、§2.6） |

判定：**PASS**（产品面无未申报改动）；O-03 记观察（测试随迁未点名，非产品变更）。

### 2.3 I2 原 FAIL 项红→绿复现（审核席自跑）

| 项 | 复跑命令（单文件串行） | 实跑末行 | 结论 |
|---|---|---|---|
| A1 读故障逃出生命周期 | `node --test tests/unit/download/720-file-read-error-retry.test.js` | `tests 1 / pass 1 / fail 0` | 绿 |
| A2 缺会话不跨站取图 | `…/1066-absent-session-stop-at-source.test.js` | `3 / 3 / 0` | 绿 |
| A3 同内容跨站共享状态 | `…/726-cross-site-shared-status.test.js` | `3 / 3 / 0` | 绿 |
| A4 738 空函数／真触发 | `…/738-deleted-redownload.test.js`、`…/588-redownload-triggers.test.js` | `2/2/0`、`3/3/0` | 绿（单版） |
| A5 零调用公开面 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1326`（无 FAIL 行） | 绿 |
| R4-1 同路径旧内容短路 | `…/726-same-path-version-boundary.test.js` | `1 / 1 / 0` | 绿 |
| R4-2 来源回链与徽标共灭 | `…/726-badge-source-split.test.js`、`unit/waterfall/external-links.test.js`、`integration/waterfall/external-links.test.js` | `3/3/0`、`7/7/0`、`5/5/0` | 绿 |
| R4-3 四偏好常量零读者 | `rg -n "WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)" src tests` | 12 行全在 `ui-pref-catalog.js`；导出仅 `STRICT/BLACKLIST/PREF_KEYS` | 绿 |
| N1 版本回执 | `…/726-version-in-flight-coexist.test.js` | `2 / 2 / 0` | 绿（下载侧） |
| N2 图库重复入队 | `…/726-shared-status-consumers.test.js` | `5 / 5 / 0` | 绿 |
| N3 落盘覆盖旧版 | `…/726-version-in-flight-coexist.test.js` 第 2 例、`…/730-restart-from-scratch.test.js` | `2/2/0`、`1/1/0` | 绿（下载侧） |
| K1 内容身份单一判定 | `…/726-version-in-flight-coexist`、`728-queue-content-identity`、`710-local-complete-library-scan`、`735-local-complete-no-copy` | `2/2/0`、`1/1/0`、`1/1/0`、`1/1/0` | 绿 |
| K2 前端输出归属 | `…/726-badge-source-split.test.js`；`rg -n "waterfall-model" src tests tools` | `3/3/0`；仅 `waterfall/filter.js:6` 陈旧注释（O-08） | 绿 |
| K3 展示行单点 | `…/726-display-row-single-point.test.js` | `4 / 4 / 0`（含前端三消费方按 `displayRowIndex` 取行） | 绿 |

判定：**PASS**（14 项均可由审核席自跑复绿）。注意：A4/N1/N3 的绿只覆盖单版路径，
同页两版时的联动见 §2.5 F1。

### 2.4 I3 消费端反证

对每个改动文件取全部直接 import／调用方，并以全量 `node --test`（1642 例）+ 定向单文件复跑取证。

| 改动文件 | 直接消费方 | 反证（断言/用例） |
|---|---|---|
| `download/service.js` | `domain.js`、`routes.js`、`wiring/download-domain.js` | `708-card-payload` 4/4；`712-batch-route` 1/1；`723-duplicate-request-route` 1/1 |
| `download/repository.js` | `service.js`、`runner.js`、`panel.js`、`read-model.js`、`published` 路由 | `718`/`733`/`739`/`729`/`730` 全绿；`726-shared-status-consumers` 5/5 |
| `download/version-identity.js` | `repository.js:4`、`service.js:15` | K1 四用例 5/5；`rg sameContent\|sameVersion` 仅 3 处消费 |
| `download/naming.js` | `admission.js`、`service.js`、`source-selection.js` | `1030-site-naming` 1/1；`708-platform-identity` 3/3；`1066-static-version-selection` 4/4 |
| `download/writer.js`/`transfer.js` | `service.js` 注入的 `write`/`transfer`、`runner.js` | `719-stream-abort-no-commit` 2/2；`1066-streaming-transfer` 6/6；`730` 1/1 |
| `waterfall/display-source.js` | `order.js`、`waterfall/repository.js`、`download/card-resolver.js`、`preview/hd.js` | `668-display-source-authority` 1/1；`726-display-row-single-point` 4/4；`726-cross-site-shared-status` 3/3；预览族全量绿 |
| `waterfall/order.js` | `waterfall/view.js:39` | 全量瀑布/分页/排序 124 例绿；`sort-key.test` 7/7；`filter.test` 2/2；`boundary-filter.test` 4/4 |
| `web/source-display.js` | `external-links.js:10`、`WaterfallCard.vue:21`、`PreviewToolbar.vue:66` | `726-display-row-single-point` 4/4；`external-links` 7/7＋5/5 |
| `web/download-badge.js` | `WaterfallCard.vue:22`（唯一生产消费） | `726-badge-source-split` 3/3 |

其余声明改动文件的消费方（与上表合计＝§2.2 声明集全部产品文件；import 方由
`D:/tmp/b06-r10/importers.mjs` 扫 `src`＋`tests` 的 from 边得到）：

| 改动文件 | 直接消费方 | 反证（断言/用例） |
|---|---|---|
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
| `download/redownload.js` | `domain.js` | `588-redownload-triggers` 3/3 |
| `waterfall/filter.js` | `order.js` | `filter` 2/2、`boundary-filter` 4/4、`727`、`726-shared-status-consumers` 5/5 |
| `waterfall/sort-key.js` | `order.js` | `sort-key` 7/7 |
| `web/request-query.js` | `page-navigation.js`、`WaterfallPage.vue` | 瀑布／分页／排序 124 例绿 |
| `web/card-identity.js` | `preview-model.js`、`WaterfallMasonry.vue` | `646-card-identity` 1/1 |
| `web/foreground-color.js` | `CardActions.vue` | `req-d019-1-foreground` 1/1 |
| `web/page-navigation.js` | `WaterfallPage.vue` | `689-page-navigation` |
| `web/view-anchor.js` | `WaterfallPage.vue` | `688-refresh-body`／`688-completion-refresh-race`（锚点消费） |
| `web/preview-model.js` | `CardActions.vue`／`PreviewDialog.vue`／`PreviewImage.vue`／`WaterfallMasonry.vue`／`WaterfallPage.vue` | `preview-model` 用例族 |
| `web/external-links.js` | `CardActions.vue`／`CardContextMenu.vue`／`PreviewToolbar.vue`／`WaterfallCard.vue` | `external-links` 7/7＋5/5；`726-display-row-single-point` 4/4 |
| `WaterfallMasonry.vue`／`CardActions.vue`／`WaterfallCard.vue`／`PreviewToolbar.vue`／`WaterfallPage.vue` | 模板挂载与页面编排 | 全量 1642/0 ＋ 页面级 `684-cold-start-baseline`（无独立组件 harness；e2e 不在本轮范围） |

判定：**PASS**：全部声明改动文件的直接消费方至少一条断言不破；全量 1642 例 0 fail。

### 2.5 I4 联动反证

跨层对账：同一业务事实在「改动处」与「未改动处」是否同一判定。

| 业务事实 | 改动侧判定点 | 未改动侧判定点 | 实测 | 结论 |
|---|---|---|---|---|
| 内容键身份 | `version-identity.js:7/11`；`service.js:88/93`；`repository.js:61` | 入队 `repository.js:63`；图库 upsert `service.js:142-148`；落盘 `writer.js:18`＋`service.js:121-126`；读面 `repository.js:110-116` | K1 四用例 5/5（726 2/2、728 1/1、710 1/1、735 1/1）；726 两版 2/2 | 一致 |
| 展示行 | `display-source.js:25` → `order.js:27` 随卡出 `displayRowIndex` | 前端 `source-display.js:11`、`external-links.js`、`WaterfallCard.vue:21` | `726-display-row-single-point` 4/4（`:73` `released.sources[displayRowIndex].sourcePid==='222'`）；`external-links` 7/7＋5/5 | 一致 |
| 下载态 | `download-state.js:4-6` 唯一定义；`repository.js:128` 出料 `downloadState` | 前端 `download-badge.js:10-12` 只映射；`WaterfallCard.vue:36` | 736 ev 1/0、2/0、2/0；`726-shared-status-consumers` 5/5 | 状态判定本身一致 |
| 卡片目标文件（relPath／定位／重下） | `repository.js:109` `matchLocalFile`（首个匹配）→ `:125 relPath`；`:151 previewFacts`；`:154-157 revealTarget`；`redownload.js:2-4`；`routes.js:61-62` | 下载态已按当前内容键（`repository.js:110-117`、`:128`） | 探针见下 | **不一致 → F1** |

F1 实测（审核席自跑；仓外探针 `D:/tmp/b06-r10/**`，真实工厂＋临时库，不跑 e2e）：

- 场景：同一 work／source／pid／page 两次下载产出两版字节（K1 旧、K2 新），并按 admission 的
  `versioned` 语义插入第二条 `work_version` 行（`versions.js:30` 只 INSERT、不 UPDATE；同页多版本行并存＝602）。
- `node D:/tmp/b06-r10/probe-versioned.mjs`：
```
CARD={"rel":"a1/910 a1.jpg","present":1,"state":"downloaded"}
REVEAL={"workId":1,"relPath":"a1/910 a1.jpg"}
REDL_NEW=null
DELETED_CARD={"rel":"a1/910 a1.jpg","present":null,"state":"not_downloaded"}
REDL_DELETED=null
```
  真实文件为两行：`a1/910 a1.jpg`＝K1、`a1/910 a1-1.jpg`＝K2；CARD 的 `relPath` 停在 K1，
  而 `present/state` 取自 K2 行 —— 同一张卡两半各按一套判定。
- `node D:/tmp/b06-r10/probe-real726y.mjs`（Y 站真实适配器 `sourcePid=910`）：
```
TASKS=["画师甲/910 画师甲.jpg","画师甲/910 画师甲-1.jpg"]
CARD={"relPath":"画师甲/910 画师甲.jpg","state":"downloaded","present":1}
NEWROW={"rel":"画师甲/910 画师甲-1.jpg","present":1}
REDOWNLOAD_LOOKUP={"newFound":false,"oldFound":true}
```
- 后果（逐 seq）：
  1. **736**：当前版本文件（K2 行）`present` 置 0 后，卡片出 `state:"not_downloaded"`／`present:null`，
     `download-state.js:5` 的 `deleted` 分支在此路径不可达。
  2. **738**：外部删除当前版后卡面没有任何「图片已删除」暴露（`download-badge.js:10` 的输入拿不到 `deleted`）；
     主动重下 `-1.jpg` 也无法触发（`redownload.js:3` 按 `relPath` 匹配不到，`routes.js:62` 出
     `redownload_source_unavailable`）。
  3. **696**：`previewFacts`／`revealTarget` 返回旧版文件（`:151`、`:154-157` 均取 `card.relPath`），定位打开的不是当前版。
  4. **726（读面）**：两版并存时一张卡的身份停在先落盘版；与已闭合的「同路径旧内容不短路新版本」（下载侧）
     不是同一判定——读面仍按「首个匹配文件」。
- 交界事实：K1 整改报告 `artifacts/B06/m1/report-b06-m1-fix-k1.md:56` 已写明该缺口并称「本单不动，留给该单判」；
  K2／K3 落地后 `matchLocalFile`（`repository.js:55-66`）与 `:125` 未改，缺口未闭合。
- 判定：**FAIL（F1）**。

### 2.6 模块化四子条

**① 依赖接口不依赖实现**

面内 60 件逐件读 import 面：跨域引用全部是具名导出调用，无读写他域内部字段。
唯一深引用是 `waterfall/repository.js:7 → library/naming.js#parseImageName`（`legacy-audit.md:60`
第 16 条已登记为存量，整改已 CLOSED，非本轮新增，记 O-05）；
`download/card-resolver.js:7 → waterfall/display-source.js` 消费的是导出函数，符合接口契约。
判定：**PASS**。

**② 单一职责**（逐个模块回答「移走该问题，哪些输出一起失效」；三表共 60 件）

`src/server/download/**`（19 件）：

| 模块 | 唯一问题 | 移走该问题 → 失效输出（共灭） |
|---|---|---|
| `admission.js` | 下载准入判定（显式点击／尺寸／格式／任务单位） | 全部建任务输入 |
| `card-resolver.js` | 卡片身份→原图 URL 解析 | 请求定位来源 |
| `domain.js` | 下载域生产装配（唯一组装点） | 全部下载能力实例 |
| `headers.js` | 原图取件头（P／Y／D 同规则） | 取件请求头 |
| `naming.js` | 站点文件名构造 | 落盘命名 |
| `panel.js` | 运行面板读模型 | 面板项与角标 |
| `read-model.js` | 本次运行读面（面板＋历史） | 717/718/724/732/733/739 读面 |
| `redownload.js` | 缺失文件→卡片请求唯一转口 | 重下入口 |
| `repository.js` | `download_task` 唯一写者（任务／历史／恢复） | 任务持久化全失效 |
| `routes.js` | `/api/download*` 端点 | 全部下载 HTTP 入口 |
| `runner.js` | 执行循环（并行／重试／恢复） | 任务执行 |
| `service.js` | 下载域编排（准入→去重→建任务→执行→读面） | 下载域服务面 |
| `size-admission.js` | 实得尺寸准入唯一判定 | 尺寸门槛 |
| `source-of.js` | URL→站点标识唯一识别 | 站点命名／取件头／优先级 |
| `source-selection.js` | 32MiB 同尺寸小版本优先 | 版本选择 |
| `task-status.js` | 在办三态唯一定义 | 运行态判断各处 |
| `transfer.js` | 唯一出网取件 | 字节获取 |
| `version-identity.js` | 版本身份唯一判定 | 去重／本地完成／路径占用判定 |
| `writer.js` | 原图落盘唯一写入 | 文件产出 |

`src/server/waterfall/**`（11 件）：

| 模块 | 唯一问题 | 移走该问题 → 失效输出（共灭） |
|---|---|---|
| `display-source.js` | 展示来源行选择与派生（index／postedAt／sourcePid） | 排序键、展示日期、前端取行、取件版本四处同时失效 |
| `domain.js` | 瀑布域装配 | 读面／端点实例 |
| `filter.js` | 筛选谓词（黑名单／已下载／边界） | 筛选输出 |
| `order.js` | 可见全序与 `displayRowIndex` 出料 | 排序／分页输入 |
| `paging.js` | 逻辑分页 | 分页切片 |
| `repository.js` | 瀑布读面卡片／页／预览事实装配 | 卡片、预览、定位、重下转口（F1 即该模块内两套文件选择） |
| `reveal.js` | 资源管理器定位动作 | 696 定位 |
| `routes.js` | waterfall 端点＋域内装配 | 全部瀑布 HTTP 面（装配与端点同文件的候选信号见 `legacy-audit.md:61` 第 17 条） |
| `snapshot.js` | 视图冻结 | 冻结／分页快照 |
| `sort-key.js` | 排序键（来源秩／页号秩／比较器） | 排序 |
| `view.js` | 读模型编排 | 瀑布视图数据 |

`src/web/waterfall/**`（30 件）：

| 模块 | 唯一问题 | 移走该问题 → 失效输出（共灭） |
|---|---|---|
| `BlacklistModal.vue` | 黑名单编辑模态 | 名单编辑交互 |
| `CardActions.vue` | 卡片动作菜单 | 卡片动作面 |
| `CardContextMenu.vue` | 右键菜单 | 右键行为 |
| `DpyAction.vue` | DPY 动作按钮 | DPY 入口 |
| `DpyConfirmDialog.vue` | DPY 确认 | 确认流程 |
| `PreviewDialog.vue` | 预览前导窗口／键位 | 预览窗口 |
| `PreviewImage.vue` | 预览图呈现 | 预览呈现 |
| `PreviewToolbar.vue` | 预览工具栏 | 工具栏 |
| `ViewFilterControl.vue` | 视图筛选控件 | 筛选交互 |
| `WaterfallCard.vue` | 卡片呈现 | 卡片渲染 |
| `WaterfallMasonry.vue` | 多列布局测量与落位 | 瀑布布局 |
| `WaterfallPage.vue` | 页面编排（查询／刷新／空态） | 页面编排 |
| `card-identity.js` | 卡片实例身份（workId＋pageKey） | 角度／导航键 |
| `completion-refresh.js` | 完成刷新重取策略 | 完成刷新 |
| `download-badge.js` | 徽标唯一输出面 | 徽标（不影响来源展示） |
| `dpy-api.js` | DPY 提交客户端 | 提交 HTTP |
| `dpy-model.js` | DPY 锚点提取 | 锚点数据 |
| `external-links.js` | 外链构造唯一处 | 卡片／预览外链 |
| `foreground-color.js` | 前景色自适应 | 可读性适配 |
| `layout-model.js` | 布局纯函数 | 列／跨度计算 |
| `page-navigation.js` | 跳页／加载更多执行链 | 导航 |
| `preview-model.js` | 预览派生值＋角度态 | 预览旋转／导航／下载请求（状态未登记→F2） |
| `refresh-channel.js` | 刷新通道唯一实现 | 刷新提交 |
| `request-query.js` | 请求参数构造 | 首屏／刷新查询 |
| `similarity-api.js` | 相似轮次读客户端 | 相似事实读取 |
| `similarity-model.js` | 相似游标／范围纯函数 | 游标与范围判定 |
| `similarity-session.js` | 相似完成事实消费编排 | 相似刷新编排 |
| `source-display.js` | 来源展示唯一输出面 | 卡片来源／外链取值 |
| `tag-cn.js` | 标签中文映射 | 译名（状态未登记→F2） |
| `view-anchor.js` | 位置锚点求取 | 锚点恢复 |

判定：**PASS**。60 件逐个「移走」后其全部导出面一起失效，未见「还…还…顺手…」型混合职责；
`repository.js` 的单一职责成立不豁免 F1——F1 是同模块内两套文件选择，不是职责混装。

**③ 组合优先于继承**

面内 60 件 `rg "\bextends\b"` 零命中，无新增继承；复用均为函数注入／事件／组合根。
全仓唯一命中 `server/library/rename-undo.js:6 class UndoFailure extends Error`，不在本 M 候选面、
属存量（`legacy-audit.md:94` 称「测试侧唯一 extends」，与该命中不一致 → O-11，交二审／存量账）。判定：**PASS（面内）**。

**④ 状态纪律**

- 快照（`D:/tmp/contract-review.json`）`stateHolders` ＝ 2：`server/main.js:52`、`web/misc-search/artist-focus.js:4`，
  与代码内两行 `@state-holder` 完全一致（`rg -n "@state-holder" src` 仅此两行）。
- 违规 2 处（模块级可变状态、无 `@state-holder`）：
  1. `web/waterfall/preview-model.js:16 const state = Vue.observable({ angles: {} })`；写 `:26`、`:34`；
     读 `:19`。文件头 `:4` 自述「§2 登记的唯一持有者」，但代码内无 `@state-holder` 行、快照未列；
     该文件本轮 M1 有改动（mtime 15:09）。
  2. `web/waterfall/tag-cn.js:8 const state = Vue.observable({ map: {} })`；写 `:20`；读 `:11`；
     无任何登记（B05 M4 存量，非本轮新增）。
- 闭包内实例态不计：`snapshot.js:19-20`、`similarity-session.js:32-38`、`runner.js:13-14`、`writer.js:37-38`
  均为工厂内实例状态，随实例生命周期，未模块级泄漏。
- 交界事实：`web/shell/exit-flow.js:7` 同类未标注，但在 `ledger/legacy-audit.md:132` 已登记、
  `legacy-remediation-build-closeout.md` 45/45 CLOSED；不重复计入 F2，列 O-11 供二审核定
  「登记在册」能否替代代码内标注。
- 判定：**FAIL（F2）**。

### 2.7 根因归并

**R1（F1）**：缺「卡片当前目标文件」的**唯一身份**——同一事实（哪份本地文件属于当前内容版本）
在状态判定（`repository.js:110-117`、`:128`，按内容键）与路径／定位／重下（`:109`、`:125`、`:151`、
`:154-157`、`redownload.js:2-4`，按首个路径匹配）各判一次。

- 受影响 seq 与实测行：736（`repository.js:128`＋`download-state.js:4-6`）、738（`repository.js:151`、
  `redownload.js:3`、`routes.js:61-62`）、588（`redownload.js:2-4`）、696（`repository.js:154-157`）、
  726 读面（`repository.js:105-129`）、646（卡片身份消费面）。
- 删除自检：拿掉本轮新增的 `ownFileIsCurrent/statusFile` 分支（`:113-117`），状态退回按首文件——
  两套判定合一，但「当前版文件不可见／不可重下」仍在；该分支只修了「状态侧版本身份」这一半根因，
  路径侧仍是旧规则 → 半根因、半症状，整改必须落在同一个选择点（不得新增第三处判定）。
- 整改性质：K1（`version-identity.js`＋状态换到当前内容键）是根因方向的正确一步，只覆盖下载／状态侧；
  K1 报告 `:56` 自认缺口留给 R4-2，而 K2／K3 只改徽标归属与展示行，未改文件选择 → 缺口仍在。
  K2（徽标输出归属）、K3（`displayRowIndex` 单点）是真根因整改（删除了前端重选谓词），不是症状修补。

**R2（F2）**：缺「模块级可变状态持有者」的**代码内台账**——状态纪律要求代码内 `@state-holder`，
现有两处（`preview-model.js:16`、`tag-cn.js:8`）只有散文自述／无自述，快照与代码对不上。

- 受影响 seq：REQ-D019-1（预览旋转角度单一事实，`preview-model.js:16-34`）、41/51/1040
  （标签中文映射单一实现，`tag-cn.js:8-20`）。
- 删除自检：无新增机件可删；缺的是登记本身 —— 不是症状修补问题，是要求未落地。

### 2.8 禁补丁／禁无主判定

| 项 | 实测 | 结论 |
|---|---|---|
| 同一事实两份权威 | 命中 1 处：文件选择（`matchLocalFile`）vs 状态选择（`currentVersionRowsOf`/`statusFile`）＝F1 | 归 F1（判据 1／5 已计），本项不新增 |
| 零调用公开面 | 60 件导出名在 `src/`＋`tests/` 全仓（除自身文件）检索 `ORPHANS=0`（`D:/tmp/b06-r10/scan-orphans.mjs`）；`verify-readers` `PASS ZERO-READER keys=1326` | PASS |
| 不可达分支／为以后回退 | `card-resolver.js:13-20 isTransientOutcome` 对未知观察名返回 true＝失败分类器 fail-safe（有 `1066-temporary-source-wait` 用例），非「以后可能」回退；其余未见 | PASS |
| 陈旧注释 | `filter.js:6` 仍指已删的 `web/waterfall/waterfall-model.js`（O-08）；`download-badge.js:2` 的 `repository.js:131–151` 行号已漂移（O-01） | 观察 |

`rg -n "waterfall-model" src tests tools` 仅 `waterfall/filter.js:6` 注释命中，无代码引用，`waterfall-model.js` 已删。

## 3 gate 原命令末行

| 命令 | 末行（本轮重跑，2026-11-24） |
|---|---|
| `node --test` | `tests 1642 / pass 1641 / fail 0 / cancelled 0 / skipped 1`（`duration_ms 35722`） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1326` |
| `node tools/verify-batch-table.mjs B06` | `PASS T1—T7` ＋ `PASS BATCH-TABLE B06`（`统计：（待填）76` ＝ 勾选表终态未填，属第二段） |
| `node tools/export-contract.mjs --out D:/tmp/contract-review.json --seqs "…"` | `SNAPSHOT modules=296 seq=72/14 missing=0 state=2` |
| 体积（12 类后缀，`>20000 B`） | `CODE_FILES=769 OVER=0 MAX=19992` |

## 4 观察（非阻断）

| 编号 | 事实 | 去向 |
|---|---|---|
| O-01 | `loc` 指针旧行：§2.1 标 `[loc旧]` 的 19 处；另 `736` 原锚 `repository.js:151` 实为 `previewFacts` 返回行（downloadState 在 `:128`），`download-badge.js:2` 注释 `131–151` 亦漂移 | 账目回填时校正 |
| O-02 | `722` 三个锚点均不承载义务（仅靠用例名＋`service.js:62` 事实） | 回填补锚点 |
| O-03 | 7 件测试随模块迁移未在任何 B06 报告按名出现（`717-task-status-authority`、`726-same-path-version-boundary`、`646-card-identity`、`boundary-filter`、`external-links`、`filter`、`req-d019-1-foreground`），单跑全绿 | 施工报告补名单 |
| O-04 | `712-batch-route` 并行偶发 `fetch failed`（单跑／串行 1/1 绿） | 端口抖动，非产品缺陷 |
| O-05 | `waterfall/repository.js:7 → library/naming.js` 深引用（`legacy-audit.md:60` 第 16 条已登记） | 存量账 |
| O-06 | `redownload.js` 依赖 `relPath` 唯一性，两版并存即失效 | 归 F1，不另列 |
| O-07 | `preview-model.js:10` 注释称 `.rot` 由 B06 执行链写 | 跨批观察（B06 后续 M） |
| O-08 | `filter.js:6` 陈旧注释指已删 `waterfall-model.js` | 下次触碰该文件时删 |
| O-09 | `fill.json`／`rows-b06-all.csv` 的 738 note 需随 F1 整改重写 | 随整改回填 |
| O-10 | `panel.js:23` 的 `completed` 只计本次 run，与 739 口径一致 | 无违背 |
| O-11 | `rename-undo.js:6 extends Error` 与 `legacy-audit.md:94`「测试侧唯一 extends」不一致；`exit-flow.js:7` 只在台账登记、无代码内 `@state-holder` | 交二审／存量账裁定 |
| O-12 | `repository.js:115 contentKeys.has(...)` 与 `version-identity.sameContent` 是同一判定的两种写法（当前等值，精确字符串比较） | 后续收口到单一口，非本轮缺陷 |

## 5 交付末行

| 判据 | 结论 |
|---|---|
| 1 功能完整（36 行） | **FAIL**（738 note 不成立 → F1；其余 35 行状态与 ev 成立） |
| 2 I1 改动完备性 | PASS（产品面 0 未申报；O-03） |
| 3 I2 原 FAIL 项红→绿 | PASS（A1—A5、R4-1/2/3、N1/2/3、K1/K2/K3 审核席自跑全绿） |
| 4 I3 消费端反证 | PASS（§2.4 两表覆盖声明集全部改动文件，直接消费方各至少一条断言；全量 1642/0） |
| 5 I4 联动反证 | **FAIL**（F1：文件选择与状态选择两套判定） |
| 6 模块化四子条 | **FAIL**（接口依赖 PASS；单一职责 PASS／60 件共灭；组合 PASS；状态纪律 **FAIL**→F2） |
| 7 根因归并 | PASS（R1／R2 已归并，含删除自检与整改性质） |
| 8 禁补丁／禁无主判定 | PASS（零调用面 0、无不可达回退；F1 已计） |

合计：8 条判据 **PASS 5 ／ FAIL 3**，归并为 **2 条根因（F1、F2）**。

B06_M1_REVIEW_FULL_R10: PASS 5 / FAIL 3

