# B06 M1 施工一审增量 r7（只判 A4）

对象：r6 `A4 FAIL`（738 账目已实现且无 depends）＋整改 `report-b06-m1-ledger2.md`（只作线索）。

## §1 判定表

| # | 项 | 判定 | 证据 | 一句话 |
|---|---|---|---|---|
| 1 | 738 CSV 状态/depends 与产品一致 | PASS | `rows-b06-all.csv:32`＝`待依赖,@B06-M2`；`WaterfallPage.vue:361` `download() {}`；`rg downloadRequest` 仅 `PreviewDialog.vue:152-153` 产出并 emit，`src/web` 无 `/api/download/request` 调用 | 点击段无消费，待依赖成立 |
| 2 | 738 fill 与 CSV 一致 | PASS | `fill.json.rows.738` status＝`待依赖`、depends＝`["@B06-M2"]`、loc/ev 与 CSV 全等；36 行机检 `MISMATCH_COUNT=0`；计数 28 已实现／8 待依赖 | 三处同口径，无第二事实 |
| 3 | 726 锚点指向真实实现 | PASS | `download/service.js:86`＝`fileContentKey(...)===unit.contentKey`；`writer.js:18`、`library/repository.js:70` `upsertFile(...contentKey...)`、`scanner.js:52`、`022_local_file_content_key.sql:2` 逐行命中 | 5 锚点均为真实代码 |
| 4 | 上轮点到的两处页键锚点 | PASS | `waterfall/sort-key.js:46` 与 `waterfall/repository.js:124` 均为 `/^p(\d+)$/` 实际使用点；`preview/hd.js:109` 是 `pageIndexOf` 函数头、正则在其 `:110` | 锚点真实，仅 r6 记法一行漂移 |
| 5 | 记录层结构校验 | PASS | `node tools/verify-batch-table.mjs B06` 末行 `PASS BATCH-TABLE B06`（T1—T7 全 PASS，76 行／36 键） | 记录层自洽 |

## §2 观察（非阻断）

- `fill.json` 各行 `plan` 仍写「一审增量 r5 PASS 10／FAIL 0」，属历史注记；本轮事实以 status/depends/loc/ev 为准，建议下轮一并刷新或改指 r6/r7。
- 738 的服务端链（`library/routes.js:54`→`download/redownload.js:8`→`requestCard`）与 588 三条用例、738 两条用例均实存；本轮未跑 `node --test`，不据此判绿。

## §3 边界

- 只写本报告；其余只读。未跑 `node --test`／e2e／`npm test`，未做 git 写操作。

## §4 结论

- A4 关闭：738 的 CSV 与 fill 一致降为 `待依赖 @B06-M2`，与 `WaterfallPage.vue:361` 空实现相符；726 与两处页键锚点均指向真实代码；无新增阻断。

B06_M1_BUILD_REVIEW: PASS 5 / FAIL 0
