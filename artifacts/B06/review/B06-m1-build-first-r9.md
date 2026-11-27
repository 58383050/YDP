# B06 M1 一审增量 r9（R4-1／R4-2／R4-3）

## R4-1 同路径旧文件不得短路异键版本

| 情形 | 结论 | 证据 | 说明 |
|---|---|---|---|
| 同路径同内容 | PASS | `node --test D:/tmp/b06-first-r9/version-boundary.mjs` → `SAME_PATH_SAME_KEY {"created":false,"reason":"local_complete","tasks":1}` | 摘要全等才共享状态。 |
| 同路径异内容（有旧任务） | PASS | 同命令 → `SAME_PATH_DIFF_KEY {"created":true,"tasks":2,...}`；`SAME_PATH_DIFF_KEY_DISK {"equalNew":true}` | 新版本建任务并覆盖落盘新字节。 |
| 同路径异内容（仅本地旧文件） | PASS | 同命令 → `SEED_DIFF_KEY {"created":true,"tasks":1}` | 库内旧行无键也不短路。 |
| 缺陷原复现件 | PASS | `node --test D:/tmp/b06-second-r4/same-path.mjs` → `result.created:true`、`tasks:1`（r4 时为 `created:false`、`tasks:0`） | 原反例已翻绿。 |
| 旁证：无内容键 | 观察 | `node --test D:/tmp/b06-first-r9/keyless.mjs` → `KEYLESS {"created":false,"reason":"local_complete","tasks":0}` | 无键请求仍按 710/721 非空文件口径，异键判定无输入。 |

判定依据 `src/server/download/service.js:79-92`（`localCompleteOf` 对目标路径取实际字节摘要比对，键不等即不成立）；三条复现 `pass 3 / fail 0`。

## R4-2 sort-key／waterfall-model 共灭划界与新拆模块

| 模块 | 问题 | 移走该问题后一起失效的输出 | 结论 |
|---|---|---|---|
| `sort-key.js` | 排序 | `sourceRankFor:11`→`order.js:32`；`compareWorks:27`→`order.js:43`；`pageRank:18`→`compareWorks:43`。移走后 orderKeys 的排序段与三导出同灭；`rg` 仅 `order.js:7` 与 `sort-key.test.js:5` 命中。 | PASS |
| `waterfall-model.js` | 卡片面展示投影 | 移走后 `sourceIdDisplay:19`→`WaterfallCard.vue:32`、`statusBadge:28`→`WaterfallCard.vue:35`、`displaySourceRow:10`→`PreviewToolbar.vue:85`＋`external-links.js:18,23,31,40` 全部失效。 | PASS（观察：statusBadge 读 `downloadState`、来源行读 `sources`，不同源；共灭只在「卡片面」层成立） |
| `display-source.js` | 展示来源行选择 | `displaySourceOf:12`→`order.js:25`、`repository.js:212`、`card-resolver.js:72`、`hd.js:145`；`postedAtOf:25`→`order.js:37`、`repository.js:212`；`sourcePidOf:31`→`order.js:39`。 | PASS |
| `request-query.js` | 请求查询串 | `viewQuery:6`→`WaterfallPage.vue:211`；`pageQuery:13`→`page-navigation.js:30`。 | PASS |
| `view-anchor.js` | 位置锚点 | `anchorWorkOf:9`→`WaterfallPage.vue:271`；`visibleAnchorWorkId:14`→`WaterfallPage.vue:321`。 | PASS |
| `card-identity.js` | 卡片实例键 | `cardInstanceKey:5`→`WaterfallMasonry.vue:9,105`、`preview-model.js:19,24,34,47`。 | PASS |
| `foreground-color.js` | 前景色自适应 | `adaptiveForeground:18`→`CardActions.vue:60`。 | PASS |

反向引用：`rg -n "^import"` 五个新文件零命中（EXIT=1），均不引旧模块；`sort-key.js:8` 仅 import `pageIndexOf`，不含取源。`display-source.js` 的「行可用」谓词另在 `hd.js:149`、`card-resolver.js:71`、`metadata.js:53` 各写一遍（观察：同事实多处，非本次三项的划界结论）。

## R4-3 偏好常量外部读者

| 常量 | 结论 | 证据 | 说明 |
|---|---|---|---|
| `WATERFALL_THEME/COLUMNS/ANCHOR/HOTKEYS` | PASS | `ui-pref-catalog.js:8,10,12,13` 已是 `const`；`rg -n "WATERFALL_(THEME|COLUMNS|ANCHOR|HOTKEYS)"` 12 行全在本文件（16、18、20、21、37、42、55、59） | 无外部读者。 |
| `WATERFALL_STRICT` | PASS | 生产 `order.js:9,21`；测试 `668:8`、`689:10` | 真外部读者。 |
| `WATERFALL_BLACKLIST` | PASS | 生产 `order.js:9,29` | 真外部读者。 |
| `WATERFALL_PREF_KEYS` | PASS（观察） | 外部仅 `tests/integration/waterfall/prefs-restart.test.js:11,20,63`；生产经 `isWaterfallPref:25` 内部读 | 外部读者仅测试。 |

## 通用项（账目／回归）

| 项 | 结论 | 证据 | 说明 |
|---|---|---|---|
| 738 `loc` 可执行性 | FAIL | `artifacts/B06/fill.json:234`、`m1/rows-b06-all.csv:32` 的 loc 含 `waterfall/repository.js:58`＝注释 `// D 站下载名…`；:60 才是 `return parsedWork.startsWith('D_')…` | 1/4 锚点非可执行行，只判不改。 |
| 定向回归 | PASS | 122 文件：`tests 339 / pass 339 / fail 0`，duration 17273ms | 下载、瀑布、预览。 |
| 全量回归 | PASS | `tests 1631 / pass 1630 / fail 0 / skipped 1`，duration 60067ms | 尾行。 |
| 四校验器 | PASS | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B06`；`PASS ZERO-READER keys=1326` | 末行。 |
| 体积 | PASS | `CODE_FILES=760 CODE_COUNT=0` | ≤20 KB。 |
| 资产 | PASS | `assets-start/end` 788/788、差异 0；`D:/tmp/b06-first-r9` 仅 `version-boundary.mjs`、`keyless.mjs`、清单 | src/tests 未被写。 |

`B06_M1_BUILD_REVIEW: PASS 4 / FAIL 1`
