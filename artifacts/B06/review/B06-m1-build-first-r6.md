# B06 M1 施工一审增量 r6（只判 A1—A5）

## §0 对象与资产

- 缺陷定义：`artifacts/B06/review/B06-m1-build-second-r2.md` §7 阻断 1—5（A1—A5）。
- 本轮整改自述：`artifacts/B06/m1/report-b06-m1-fix-h.md`（A1/A2/A4/A5）、
  `artifacts/B06/m1/report-b06-m1-fix-h-a3.md`（A3）。自述只作线索。
- 审核起点资产清单：`D:/tmp/b06-first-r6/assets-start-r6b.tsv`（206 件，含审核起点 683 B 的报告本体）。同目录另有前序会话遗留的 `assets-start.tsv`（125 件），未作本轮判据。
- 探针目录：`D:/tmp/b06-first-r6/`；红态复现副本 `D:/tmp/b06-first-r6/redcopy/`。本轮审核区间 2026-11-24T10:06—10:44+08:00。

## §1 逐组结论

**A1 PASS**｜证据＝`size-admission.js:36-48` 读流错误经 `Promise.race` 进同一结算口，`transfer.js:43-45`＋`runner.js:39-45` 是唯一失败/重试链；红态 `red-720.txt`（回滚版 `not ok 1`／uncaughtException ENOENT）、绿态 `green-three.txt` 7/7、探针 `A1_RESULTS` 四形态全 reject 且 `escapes=[]`｜一句话：读取故障已进失败终态并可重试，无第二吞错点。**附观察**：720 用例 500 次 `setImmediate` 轮询预算偏紧，1/38 次（高并发下）读到 `running`；把预算放大到 20000 后 40/40 绿，属用例抖动，非产品缺口。
**A2 PASS**｜证据＝`card-resolver.js:31-35` 缺会话返回 `{transient:true}`，`:79` 立即返回 null 不换站；探针 `A2_CASES`：缺会话 `calls=["client:P"]`、临时 429 `["client:P","fetch:P"]`、确认删除才 `["...client:Y","fetch:Y"]`、正常回 P 原图；红态 `red-1066-726.txt` `not ok 4`｜一句话：三例对照成立，未把临时故障判成下架，也未新增故障表。
**A3 PASS**｜证据＝`waterfall/repository.js:83-91,126,134-137` 只在 `present===1` 且 `contentKey` 全等时共享状态，`relPath/present/owned` 仍取本卡 `ownFile`；探针 `A3_SHARE` D/Y 均 `downloaded`、Y `rel=null`，`A3_NOKEY` 不共享；红态 `red-1066-726.txt` `not ok 1`；同内容事实仍只有 `library/content-key.js:4-9` 一处｜一句话：两卡共享状态且不冒充本卡路径，无第二套同内容规则。
**A4 FAIL**｜证据＝`rows-b06-all.csv:32` 与 `fill.json.rows.738` 仍写 `status=已实现`、无 `depends`，而 `WaterfallPage.vue:361` 仍是 `download() {},` 空实现、`rg '@download|api/download/request'` 只有 `PreviewDialog.vue:31,153` 与两处服务端路由，`src/web` 零消费；整改单自己的 `rows-fix-h.csv`（9:37:45）写 `待依赖,@B06-M2`，但账目文件 mtime 8:50 未更新｜一句话：用户点击段无消费方却登记已实现，账目与代码不一致，A4 未修。
**A5 PASS**｜证据＝`rg activeCount` 仅 `service.js:193`＋`runner.js:63`（domain 退出 1）；`rg written` 无 `result.written` 读取（只剩 `runner.js:35` 本地变量与 719:64 的 `undefined` 断言）；页键 `^p(\d+)$` 在下载域只剩 `card-resolver.js:11`，`service.js:14,22,123` 全走 `pageIndexOf`；在办三态只剩 `repository.js:5 ACTIVE_STATUSES`，`panel.js:4` 由它派生；批量拒绝只剩 `service.js:150`，`admission.js:17-18` 已删；`rg extends` 退出 1、`CODE_COUNT=0`｜一句话：四类重复与零调用面已收敛到单一权威，未新增公开面。

## §2 通用必查

**红→绿**｜A1 `720-file-read-error-retry.test.js:28`、A2 `1066-absent-session-stop-at-source.test.js:43`、A3 `726-cross-site-shared-status.test.js:19` 均以 seq 开头，红态由「临时副本回滚三处修法」复现（`red-720.txt`、`red-1066-726.txt`：`not ok 1`/`not ok 4`），绿态 `green-three.txt` 7/7；A4 无红用例（未交付），A5 为收敛删除无新增用例。**四子条**｜改动文件导出面：`size-admission.js`（2 导出）、`card-resolver.js`（`pageIndexOf`+`createCardResolver`）、`repository.js`（`ACTIVE_STATUSES`+工厂）、`panel.js`（`buildPanel`）、`waterfall/repository.js`（工厂）；调用方逐项核过：移走尺寸准入→文件与 buffer 两形态同灭；移走卡片解析→URL/站点号/画师/摘要同灭；移走共享判定→仅跨站 `downloadState` 回落，路径不受影响；移走 `ACTIVE_STATUSES`→表查询与面板同灭。`@state-holder` 下载域零登记、域内无模块级可变状态（快照 `stateHolders` 仅 `main.js:52`、`artist-focus.js:4`）；`extends` 零命中；`main.js` 19885 B、`repository.js` 14557 B，`CODE_COUNT=0`。

**回归**｜下载定向 `targeted.txt`：95 件/`tests 227 / pass 227 / fail 0 / skipped 0`（含 `tests/unit/waterfall`）。全量 `full2.txt`：`tests 1618 / pass 1617 / fail 0 / skipped 1`；首轮 `full.txt` 有 1 红为 `tests/integration/platform/sessions.test.js:22` `waitFor timeout`，与下载域无关，隔离 3/3 绿、全量复跑绿，记为环境抖动。

**账目**｜726：CSV:20 与 `fill.json` 一致（`已实现`、证据 `726-shared-content-status.test.js`），代码现状成立（共享链在 `waterfall/repository.js`，CSV 的 `service.js:90` 是取件去重同内容另一段，非错账）。738：CSV:32／`fill.json` 仍 `已实现`，与 `WaterfallPage.vue:361` 空实现冲突，即 A4 阻断。

## §3 资产未被写入对照

- 清单：`D:/tmp/b06-first-r6/assets-start-r6b.tsv` → `assets-end-r6b.tsv`，各 206 件（`artifacts/B06/**`、`src/server/download/**`、`tests/unit/download/**`、`tests/integration/download/**`、`src/server/waterfall/repository.js`）。
- 逐行 `Compare-Object`（结束清单时点）：唯一差异是本审核交付物 `B06-m1-build-first-r6.md`（683→5113 B）；其余 205 件路径、长度、mtime、SHA-256 全等，`NO_DELTA`。此后只继续改写本报告，未再触碰其他资产。
- 红态复现只在 `D:/tmp/b06-first-r6/redcopy/`（副本＋`node_modules` 软链）回滚三处修法，未动仓内源码；探针全部在 `D:/tmp/b06-first-r6/`。未跑 e2e／Playwright／`npm test`，未做 git 写操作。

## §4 结论

- A1/A2/A3 三条二审阻断已按根因闭合，红→绿可复现，结构未退化。
- A5 的零调用面、页键解释、在办集合、批量判定四处重复均已收敛，单文件体积 0 超限。
- **A4 未修**：738 用户点击段仍是 `WaterfallPage.vue:361` 空实现，`rows-b06-all.csv:32` 与 `fill.json` 仍登记 `已实现`、无 `depends`；整改单另落的 `rows-fix-h.csv`（`待依赖,@B06-M2`）没有回写进账目，账目与代码现状不一致。
- 观察（非阻断）：720 用例轮询预算 500 tick 偏紧，高并发下 1/38 读到 `running`，放大预算后 40/40 绿，属用例抖动。
- 观察（非阻断）：738 的账目段在下一轮需一次改净——`rows-b06-all.csv:32`、`fill.json.rows.738`、`rows-fix-h.csv` 三处要同口径（`待依赖 @B06-M2`）；只落一处即再现本轮的不一致。
- 观察（非阻断）：页键 `^p(\d+)$` 在 `src` 仍有三份（`preview/hd.js:109`、`waterfall/sort-key.js:46`、`waterfall/repository.js:124`），分属预览／排序／瀑布流读模型，不在 A5 授权面；登记待裁决。

B06_M1_BUILD_REVIEW: PASS 4 / FAIL 1
