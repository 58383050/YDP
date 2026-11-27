# B06 M1 整改 r3-K3 报告（缺陷：展示来源行在三个消费方各自重选）

## 1 方向判定（主控结论，照此施工）
- 唯一选行点：`src/server/waterfall/display-source.js:18-21`（`selectedRowOf`＝`row.source === displaySource && isAvailable(row)`）。
- 缺陷：`repository.js:271/280` 与 `web/waterfall/source-display.js:10` 各自按「该平台第一行」重选，缺可用性半边；同源两行（旧行失效＝111、新行可用＝222）时服务端出 222、前端出 111。
- 结论 A（删）：不保留第二份谓词。新增唯一选行点的**下标出料**`displayRowIndex`（`display-source.js:25-28`），由 `order.js` 随卡片出料，前端只按下标取行；日期/ID/恢复判定一律走同一函数导出的 `postedAtOf`/`sourcePidOf`。

## 2 交付项
| # | 结论 | 证据 | 说明 |
|---|---|---|---|
| 1 | DONE | `src/server/waterfall/display-source.js:23-28` | 下标取自唯一选行点，`row==null → null`，无第二套谓词 |
| 2 | DONE | `src/server/waterfall/order.js:25-27` | 卡片出料＝`displaySource`＋`displayRowIndex`，同一处求得 |
| 3 | DONE | `src/web/waterfall/source-display.js:10-13` | 前端只 `card.sources[card.displayRowIndex]`；无 `find`、无有效性判定、无首行兜底 |
| 4 | DONE | `src/web/waterfall/external-links.js:18,23,31,40` | 三类外链原样读 `displaySourceRow`，随单点生效（未改代码） |
| 5 | DONE | `src/web/waterfall/PreviewToolbar.vue:85` | 预览作品 ID 同读 `displaySourceRow` |
| 6 | DONE | `src/server/waterfall/repository.js:271` | 准入候选页日期改 `postedAtOf(sourcesOf(workId), row.source)` |
| 7 | DONE | `src/server/waterfall/repository.js:276-283` | 已发布卡身份日期改 `postedAtOf(card.sources, displaySource)`，`displaySource` 由 `displaySourceOf` 出（原引用不存在的 `card.displaySource`，恒 null） |
| 8 | DONE | `src/server/waterfall/repository.js:204` | `pagesOf` 页日期同走 `postedAtOf`（不再取失效行日期） |
| 9 | DONE | `src/server/waterfall/repository.js:215` | `postedAtOfSource` 同走 `postedAtOf`（边界比较不再取失效行） |
| 10 | DONE | `src/server/waterfall/repository.js:238` | `recoveryOf` 的平台 PID 改 `sourcePidOf`（同文件第四处同形谓词，一并归单点） |
| 11 | DONE | `tests/unit/waterfall/726-display-row-single-point.test.js:33-46` | 前端三处（展示 ID／三类外链／预览 ID）全取服务端选中行 |
| 12 | DONE | 同文件 `:48-57` | 无下标即无展示行——删掉「按平台重选」后仍可判，不靠首行 |
| 13 | DONE | 同文件 `:59-84` | 真实库：同源两行下下标、准入页身份与页日期全为可用行 200 |
| 14 | DONE（红·前端回退） | `artifacts/B06/m1/k3-red-frontend.txt`：`ℹ pass 1 / fail 3`（`726 同平台失效旧行在前…`、`726 前端不自行选行…`、`726 同源两行…`） | 把 `source-display.js` 改回 `find(...source===displaySource)` 后 3 红，恢复后 4/4 绿 |
| 15 | DONE（红·出料缺下标） | `artifacts/B06/m1/k3-red-server.txt`：`ℹ pass 3 / fail 1`（`726 同源两行…`） | `order.js` 不产 `displayRowIndex` 即红 |
| 16 | DONE（红·准入页回退） | `artifacts/B06/m1/k3-red-admitted.txt`：`AssertionError: 准入页身份的日期取可用行… actual: false` | `repository.js:271/280` 改回 `find` 即红 |
| 17 | DONE | `node --test "tests/unit/waterfall/**/*.test.js"` → `tests 124 / pass 124 / fail 0`（`k3-tests-unit.txt`） | 定向全绿 |
| 18 | DONE | `node --test "tests/integration/download/**/*.test.js"` → `tests 53 / pass 53 / fail 0`（`k3-tests-integration.txt`） | 定向全绿 |
| 19 | DONE | `artifacts/B06/m1/k3-probe.txt`：`{"displaySource":"Y","rows":["Y:111:unavailable_confirmed","Y:222:available"],"serverPid":"222","frontPid":"222","frontLabel":"Y 222"}` | 原红态 `frontPid":"111"` 已转为一致 |
| 20 | DONE | `k3-size.txt`：`COUNT=0` | 无超 20000 B 的代码文件 |
| 21 | DONE | `k3-rg.txt`：四文件内 `.find(…source===…)` 仅剩 `display-source.js:20`、`repository.js:74`、`:178` | 前两处为 `site+sourcePid` 同一身份匹配（「这份本地文件归哪行」），与选行是不同问题 |

## 3 共灭证据（移走该问题，哪些输出一起失效）
- 移走「前端按服务端下标取行」：`sourceIdDisplay`＋三类外链＋预览作品 ID 同时失效（`k3-red-frontend.txt` 三条红全落在同一组输出）。
- 移走「卡片出料带下标」：前端上述全部输出退回按平台重选／为空（`k3-red-server.txt`）。
- 移走「服务端单一选行（含可用性）」：展示日期、并列打破 PID、准入页日期、页日期、补回判定 PID 同批失效（`k3-red-admitted.txt` ＋ 单元用例 4）。
- 反转核：`repository.js:74`（文件→行归属）与 `:178`（版本行→来源状态）移走 `find` 只影响各自一个输出，与选行不同灭——证明未把它们误并入本问题。

## 4 原件依据
- GM-217：展示真实来源与正确 ID；GM-060：原来源永久失效后不取失效行；GM-018 seq 642 日期只取展示来源可用行；GM-199 seq 666 并列键取该行 `source_pid`。

## 5 未触及 / 观察
- 未改账目、既有审核报告、`src/server/download/**`；未跑 e2e/Playwright/`npm test`；无 git 写操作。
- 观察（非本单引入）：`node --test "tests/integration/download/**/*.test.js"` 首轮曾 1 次红在 `719 已终止的流式取件不提交正式文件`（残留 `.part`），单文件复跑 9/9 绿、整目录复跑 53/53 绿，属既有偶发，未改该文件。
- 观察：`cardsOf` 出的卡片仍不带 `displaySource`（由 `order.js` 附加）；`admittedPagesOf` 现按 `displaySourceOf` 自取，未改 `cardOf` 出料面，避免扩面。

## 6 五项自证
- **功能完整**：同源两行三处消费方＋准入/页日期均有可运行用例（#11—#19），原红态探针已转绿（#19）。
- **模块化**：选行判定仍只在 `display-source.js` 一个导出面（#1/#2/#21）；`repository.js` 只消费导出函数，无深引用；无新增 `extends`、无模块级可变状态；`COUNT=0`（#20）。
- **禁止补丁套补丁**：删除三处重选谓词，改指既有单点，无覆写、无旁路、无兼容层（旧测试夹具按新出料形状更新，不含旧分支）。
- **禁止给不存在的东西加判定**：前端不做「下标合法」「行可用」二次校验；`displayRowIndex` 仅一个调用方（`order.js:27`）与一个读取方（`source-display.js:11`），无零读者面。
- **修改空间**：选行规则改动只落 `display-source.js` 一处；卡片出料键一处新增；三处消费方无重复表示同一事实。

B06_M1_FIX_K3: DONE 21 / PARTIAL 0
