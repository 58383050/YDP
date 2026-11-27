# B05 M5 施工 · 一审增量 r8

- 审核对象：`artifacts/B05/review-m5/B05M5-build-first-r7.md`（`FAIL 2`：N-01a／N-02，附 N-01b）
  与本轮整改 `artifacts/B05/m5/build/report-r7a.md`、`report-r7b.md`。
- 本轮改动：`WaterfallPage.vue` 完成即回顶、删除 `refreshPositionOf`、两个 e2e 重做；
  新增 `src/web/shell/stream-wiring.js` ＋ `tests/unit/web/1041-stream-wiring.test.js`。
- 方式：产品仓只读取证＋必跑 e2e（按派单脚本）；全部变异在仓外副本
  `D:\tmp\r275-b05m5r8-981112931`（`src/`、`tests/`、`tools/`、`artifacts/`、`ledger/`、`_intake/`
  与 `package.json`、`vite.config.js`、`playwright.config.js` 复制，`node_modules` 为目录联接）执行。
  产品仓 `src/`、`tests/` 未改动（本轮涉改文件逐个 SHA-256 与副本同值），未提交；本轮 e2e 按脚本重建了
  gitignore 的 `dist/web`。

## §1 结论

B05M5_BUILD_REVIEW: PASS 7

必判三条全部关闭，无新增阻断。7 条观察（O-01—O-07）非阻断；其中 O-01（组合根最后一跳仍无红态）
与 O-02（契约注释仍宣称视图按 `reordered` 决定保位）建议在 M5 收口前处理。

## §2 三条逐条关闭表

| 编号 | 判定 | 依据（命令＋实际输出） |
|---|---|---|
| **N-01a**（阻断）｜1068 的「事件→会话→页面」装配链须有会变红的证据 | **关闭** | ① 变异 A（副本 `src/web/shell/stream-wiring.js:14` → `'waterfall-changed': () => {},`）：`node --test tests/unit/web/1041-stream-wiring.test.js` → `tests 3 / pass 2 / fail 1`，`AssertionError: handleWaterfallEvent 恰被调用一次／0 !== 1`；全量 `node --test` → `tests 1169 / pass 1167 / fail 1 / skipped 1`（exit 1）。② 变异 B（副本删 `src/web/waterfall/WaterfallPage.vue:289` 的 `if (applied) window.scrollTo(0, 0);`）：`run-e2e-1068.ps1` 重建 `index-8v4L8igj.js`，`688` 出 `x 1 [chromium] … 688 整轮完成一律回顶…`，`1068` 出 `ok 2`，`=== summary: ok=1 not ok=0 ===`、exit 1；`error-context.md`：`Error: 完成但未重排同样不保位：整轮完成即回顶（GM-319）／Expected: 0／Received: 600`。③ `1068` 在变异 B 下仍绿是**设计使然**而非漏洞：它守的是「非完成类刷新不滚」；反向变异（副本在 `refreshView` 成功分支 `:313` 加 `window.scrollTo(0, 0)`，保留 `applySimilarityCompletion` 的回顶）→ `1068` 出 `x 2`、`688` 出 `ok 1`、exit 1；`error-context.md`：`Error: 普通后台刷新必须保位（RUN-02）／Expected: 600／Received: 0`。回顶与保位因此各有独立变异证伪，本组 e2e 在变异 B 下整体变红（exit 1）。④ 派单字面「两个 e2e 必须变红」对 1068 不成立且不应成立，见 O-06；关闭以「变异后本组 e2e 必红＋断言由对应 spec 承载」判。链路剩余一跳（组合根调用）见 O-01 |
| **N-01b**（阻断，随 N-01a 判）｜头部注释所指文件须存在、不得指向已删路径 | **关闭** | `Test-Path tests/e2e/waterfall/688-completion-rescroll.spec.js`＝True、`…/1068-keep-position.spec.js`＝True；`tests/unit/web/1068-keep-position.test.js`＝False、`tests/unit/waterfall/688-refresh-position.test.js`＝False；`rg -n "refreshPositionOf" src/ tests/` → exit 1（0 命中）；`rg -n "1068-keep-position\.test|688-refresh-position" src/ tests/` → 0 命中。`tests/unit/web/1068-selection-wiring.test.js:3-5` 现指两个存在的 e2e，已删单测不再被指。分工指针缺 1041 单测一节，见 O-03 |
| **N-02**（阻断）｜`applySimilarityCompletion` 须「整轮完成即回顶」，`reordered` 只决定通知（GM-320） | **关闭** | 产品仓本轮自跑 `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1`：`✓ built in 16.90s`、`ok 1 … 688-completion-rescroll.spec.js:33:1 …（1.1s）`、`ok 2 … 1068-keep-position.spec.js:24:1 …（1.1s）`、`=== summary: ok=2 not ok=0 ===`、exit 0。spec `:74-80` 先经 `scrollTo600()`（`:52-54`）落在 600，再以 `reordered:false` 完成→断言 `scrollY===0`（`:80`）；`:83-85` 再落 600、以 `reordered:true` 完成→断言 0（`:85`）；两段都在 `fireCompletion` 内先断言 `POST /api/waterfall/refresh` 增 1（`:68-69`）、刷新后文档高 ≥1500（`:76-79`），回顶不是被夹到 0 的假象。原件：RUN-02「仅相关整轮相似度真正结束后，统一全流重排且不保护观看/滚动位置……普通非该事件后台更新仍保位」；GM-319「整轮真正完成时……统一重排，明确不保持当前滚动/观看锚点」；GM-051「整轮相似度检索真正结束后的全流重排按GM-319例外执行」。实现 `WaterfallPage.vue:287-290` 完成即 `scrollTo(0, 0)`、无 `reordered` 分支；`rg -n "reordered" src/web` 只剩 `similarity-session.js:119` 的 detail 载荷（供 GM-320 通知）与 `WaterfallPage.vue:285` 注释。RUN-07 的「Q319 真重排例外」为简写，不与上述三条明文冲突，本轮按三条执行。附注：`applySimilarityCompletion` 在 `payload.version < wf.version` 早退（`:310`）时也会回顶，仍属「完成即不保位」，与原件一致 |

计数：3 关闭 / 0 未关闭；阻断 0。

## §3 新问题

无新增阻断。发现的三项（O-01 证据缺口；O-02/O-03 口径漂移）均属「证据或注释」层，按 r5 N-02
先例（陈旧注释「属最高要求 5 的过时表示，会误导下一轮审核」列非阻断）记观察，不升级为阻断；
其中 O-01 是 r6「组合根有没有接上」同类缺口在更高一层的残留，建议 M5 收口前补真实 SSE e2e。

## §4 gate 实测

产品仓（Windows PowerShell，UTF-8 控制台；`node --test` 与四校验器只读；`export-contract` 在副本跑，
副本由仓内同版本复制、变异文件已还原）：

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 全量单测 | `node --test` | `ℹ tests 1169`／`ℹ pass 1168`／`ℹ fail 0`／`ℹ cancelled 0`／`ℹ skipped 1`（`duration_ms 24460.35`，exit 0） |
| 必跑 e2e | `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1` | `✓ built in 16.90s`；`ok 1`（688）、`ok 2`（1068）；`=== summary: ok=2 not ok=0 ===`；exit 0 |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File` 按 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 过滤 `>20000` | `CODE_COUNT=0`；涉改文件 `WaterfallPage.vue` 19070 B、`similarity-session.js` 10677 B、`main.js` 6458 B、`stream-wiring.js` 1246 B、`1041-stream-wiring.test.js` 2305 B |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照 | `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| 零读者 | `node tools/verify-readers.mjs` | `判定：ZERO_READER 0 / TEST_ONLY 92 / 通过 1012`；`PASS ZERO-READER keys=1104` |
| 归属快照 | `node tools/export-contract.mjs`（副本） | `SNAPSHOT modules=228 seq=28/30 missing=2 state=0 out=artifacts/B05/m5/build/contract-snapshot.json`；`missing seq: 124,125`；exit 0 |

## §5 观察项

- **O-01（非阻断）｜组合根最后一跳仍无红态**：副本删 `src/web/main.js:90-97` 的
  `stream(createStreamHandlers({…}))`（保留 import）后，`node --test` → `tests 1169 / pass 1168 / fail 0 /
  skipped 1`（exit 0），同一副本 `run-e2e-1068.ps1` → `ok=2 not ok=0`（exit 0）。即派单钉住的
  `stream-wiring.js:14` 已会红（变异 A），但「`main.js` 是否把处理器交给 `stream()`」仍只由 `文件:行` 背书。
  这正是 r6 N-01a「组合根有没有把它们接上」同类缺口上移一层。修法优先级从高到低：① 把 688 spec
  改为从 fixture 的 `stream` 发真实 `waterfall-changed`（r7 O-05 已提，可一并消掉本项与「e2e 直调会话」）；
  ② 给组合根加一条可注入 `stream` 的用例，断言收到的对象恰为四键。派单以 `stream-wiring.js` 变异为
  关闭判据，故本轮不阻断。
- **O-02（非阻断）｜契约注释与唯一口径相反**：`src/web/waterfall/similarity-session.js:5` 仍写
  「③ 重排事实随应用回调下发，视图据此决定是否保位。」现行实现是视图回调不取 detail
  （`WaterfallPage.vue:171`）、整轮完成一律回顶（`:287-290`），`reordered` 只进 payload（`:119`）供
  GM-320 通知。这一句是同一事实的第二套陈述，且与 GM-319 相反，会误导 B08 通知接线与下一轮审核。
  建议改为「完成事实一路下发到视图；视图整轮完成一律回顶（GM-319），`reordered` 只供 GM-320 通知文案」。
  另 `src/web/shell/panel-stream.js:2` 的「web/main.js 登记三个处理器」自 M5 起应为四个（同一批
  注释漂移，建议一并改）。
- **O-03（非阻断）｜分工指针缺 1041 单测**：`tests/unit/web/1068-selection-wiring.test.js:3-5` 写
  「页面调用点与『事件→会话→页面』装配见 688 e2e 与 1068 e2e」；688 spec 从
  `root.$similarity.handleWaterfallEvent` 起（`:61-67`，直调在 `:64`），「事件名→会话」这段实际由
  `tests/unit/web/1041-stream-wiring.test.js:28-52` 钉住。建议把 1041 单测加入指针，或改写为
  「事件→会话见 1041 单测；会话→页面与回顶见 688 e2e；普通刷新保位见 1068 e2e」。
- **O-04（非阻断）｜seq 证据指针错位，回填时勿照抄**：① `report-r7b.md` §5/§6 称「1041 原本已有
  `tests/e2e/waterfall/cluster.spec.js`」——`cluster.spec.js:19` 实为「677/682 簇默认展开」，全文无
  1041 字样（`rg -n "1041" tests/e2e/waterfall/cluster.spec.js` 0 命中）。1041 现有证据＝新增
  `tests/unit/web/1041-stream-wiring.test.js` ＋ `tests/e2e/waterfall/similarity-subscription.spec.js:25`
  ＋ `tests/unit/waterfall/1041-session-entry.test.js`／`1041-complete-once.test.js`／
  `1041-apply-result.test.js`。② `artifacts/B05/m5-plan.md:909` 的 1068 证据名
  `cluster.spec.js::'1068 普通更新保位'`、`::'1068 无关画师完成不重锚'` 在仓内不存在；实际＝
  `tests/e2e/waterfall/1068-keep-position.spec.js`、`688-completion-rescroll.spec.js`、
  `tests/unit/waterfall/1068-out-of-scope.test.js:5`。`seq=28/30` 由文件前缀计数，未受错指针影响。
  M5 回填按实际文件写，勿从旧报告抄。
- **O-05（非阻断）｜脚本红态与未跑仍同形**：`run-e2e-1068.ps1:63-64` 只统计 `^\s*ok \d+` 与
  `^\s*not ok \d+`；Playwright list reporter 的失败行是 `x N`，故变异 B 下打印
  `=== summary: ok=1 not ok=0 ===`（退出码 1 正确），且不落失败正文。建议把 `x` 也计入失败并在
  杀进程前落盘失败块（r7 O-01 未变）。
- **O-06（非阻断）｜「两个 e2e 都红」不可达，覆盖应为两侧互补**：删完成侧的 `scrollTo(0, 0)` 不能
  让 1068 变红——1068 守的是「普通非完成类刷新不滚」，它若因此变红反而说明并入了不属于它的断言。
  本轮实际是两侧各一次变异：删完成回顶 → 688 红（`Expected: 0／Received: 600`）；给普通刷新加
  回顶 → 1068 红（`Expected: 600／Received: 0`），且各自另一个 spec 保持绿。建议派单口径改为
  「本组 e2e 必须变红，且回顶／保位各由对应变异证伪」，避免下一轮按字面把 1068 逼成越界断言。
- **O-07（非阻断）｜本轮写面**：产品仓只被必跑脚本重建 `dist/web`（`.gitignore:15`，不入库）；
  本轮涉改文件与副本 SHA-256 同值（`stream-wiring.js` 04D32399…BED、`WaterfallPage.vue`
  11E42F91…E3C3、`main.js` 8DE793E5…D31CA），变异全部只在 `D:\tmp\r275-b05m5r8-981112931`；
  未提交。副本内 `node tools/export-contract.mjs` 重建的是副本快照，仓内快照未被本轮审核改写。
