# Stage-2 终局独立审核 r4

## 审核范围

以 `artifacts/acceptance/stage2-audit-r3.md` 为增量基线。核对当前 555 行矩阵、对账报告与 B03、B05、B06、B12 的两份批次账，重点复核 GM-114、G-CAND-46 和 R-12。

源码候选为 `861b8bbc32a5c2fbe56a6c151c561025bb877389`。`src`、`tests`、`tools`、`ledger`、`_intake` 和 `sources` 的工作副本与该提交一致。矩阵和对账报告采用当前工作副本。

| 审核输入 | SHA-256 |
| --- | --- |
| r3 报告 | `f900435cc28123cda68b0dfdea856fc0ffb503c3a4d2cee8f5285f80b3940a5f` |
| 终局矩阵 | `689e4c53f041d504e0c6ab56579dd1874a0190b90ec958f43dba58deea314363` |
| 对账报告 | `6ff074d9260f718e868b05f871bc2351885491ce562d07851db6ff8658eca154` |
| B03 `fill.json`／`rule-table.md` | `fcb9155f4299a6d937417f249619bae26ea9010fb756ff70bb674b6ee6b31938`／`0bd3a54642248a7933435094187914bd3423fa83747992e62e56c5bff3b63c7f` |
| B05 `fill.json`／`rule-table.md` | `f5d755f2aed56d74ed608fc6a3dbed5dcaeb173068832471da04a4a043185e80`／`02780eba40a697bbc73c74540e72bfb5cd91bd910bf66647ce0117b8a65c7a71` |
| B06 `fill.json`／`rule-table.md` | `7a505cc812c032d8a07c91b01ea1f94485472db5a79bc0a8d403be31908d3ad5`／`c277600f43d8c3cb9057b7cac2dd4a96198d684981853657db0f4a16816bf2b1` |
| B12 `fill.json`／`rule-table.md` | `a4d5dd8c841d7813a4bee840f2fd9ba0843234b5b495f664a4c21d20ed7eb8c2`／`0e372fe5396db81794b1059b3b406159d59be03a7374fe0eea8f5734c0cb2a64` |

## GM-114 保留义务

原件 `GM_F07.json:1` 第 7 条要求从图片卡定位已下载原图。r3 的单卡及多页复跑均得到 `Expected: 1 / Received: 0`。本轮复跑验证已下载记录带每页实际 `versionId`，Chrome 单卡与多页定位均通过。单卡用例断言真实 `POST /api/waterfall/reveal` 响应 200、`ok: true` 和准确的 `explorer /select,` 参数。多页用例分别核对 p1、p0 对应文件。独立路由用例同时覆盖 404、200、400。证据边界为注入点捕获 Explorer 启动参数。

| 规则 | 矩阵行 | 批次 seq | `fill.json`／`rule-table.md` 行 | 状态与保留证据 |
| --- | ---: | --- | --- | --- |
| G-CAND-29 | 25 | B05 seq 24 | 93／24 | 已实现，单卡及多页定位均通过。 |
| G-CAND-41 | 37 | B05 seq 36 | 114／27 | 已实现，外部图片程序入口缺席，内置预览通过。 |
| G-CAND-43 | 39 | B05 seq 38 | 121／28 | 已实现，来源地址和原图路径复制入口均缺席。 |
| G-CAND-50 | 46 | B03 seq 45 | 43／17 | 已实现，`row-state.spec.js:168` 的第 189–192 行核对侧栏无根目录入口，旧 `depends` 已移除。 |
| G-CAND-62 | 58 | B05 seq 57 | 170／35 | 已实现，内置预览通过，图像、来源地址和路径复制入口均缺席。 |
| G-CAND-93 | 88 | B06 seq 87 | 81／23 | 已实现，额外壁纸目录复制入口守卫通过，旧 `depends` 已移除。 |
| GM-114 | 批次行 | B05 seq 696 | 850／121 | 已实现，共同引用单卡、多页及路由证据。 |

六个 G 行的四个验收字段与对应批次记录一致。`stage2-reconcile-report.md:49` 的当前登记一致，第 144 行保留 r2 历史。定位链经 `CardContextMenu.vue:18`、`WaterfallPage.vue:361`、`src/web/waterfall/reveal-api.js:3` 和 `src/server/waterfall/routes.js:76` 进入 `reveal.js:19`，各 G 行引用同一组定位用例。

## G-CAND-46 与 B05 seq 668

`G_CURRENT_EFFECTIVE_CLEAN.json:291` 的 G-CAND-46 要求标签原文、中文辅助翻译、失败降级与选文稳定。矩阵第 42 行和 B05 seq 41 的验收字段逐字一致，并同时包含 `41-danbooru-tag-types.test.mjs:6` 与 `r13-visual-alignment.spec.js:150`。B05 seq 668 两份账也同步引用这两例及 `668-display-source-authority.test.js:40`。`stage2-reconcile-report.md:55` 的运行证据与这三处一致。

本轮集成测试确认 D 站 HTTP 响应提供原文、顺序和分类。Chrome 通过真实入库和详情读取，确认 `D 501` 来源位及画师、版权、角色、普通四类标签的类名和计算背景色。五条翻译用例分别通过译文并列、未映射、选文、迟到响应和取表失败检查。链路沿 `danbooru.js:15–29` → `record-fetcher.js:91` → `metadata.js:64–78` → `waterfall/repository.js:88,108` → `PreviewToolbar.vue:62–72,132–139`。候选中的类别映射在适配器内完成，后续层消费现有 `tagTypes` 投影。

### F-01　G-CAND-46 的详情标签实现坐标随本轮改版失效

**阻断类别为 `REVIEW.md` §1.1 的实现锚点失真。** 矩阵第 42 行、`artifacts/B05/fill.json:130` 和 `artifacts/B05/rule-table.md:29` 的「实现位置」仍列 `src/web/waterfall/PreviewToolbar.vue:58`。该坐标在 r3 源码指向标签控件。本轮 R-13 改版后，第 58 行为 `@click.stop="$emit('redownload')"`。详情标签的真实展示位为第 62–72 行，原文、译文及类别由第 132–139 行组装。三个载体同步沿用了失效坐标，现有测试通过且标签义务已有运行证据。

复现可运行 `rg -n 'redownload|tagRows|row\.cn' src/web/waterfall/PreviewToolbar.vue`。当前输出给出 `58: @click.stop="$emit('redownload')"`、`62: <div v-if="tagRows.length"`、第 72 行的 `row.cn` 插值及 `132: tagRows()`。比较 r3 基线的 `git show b41c8ef:src/web/waterfall/PreviewToolbar.vue`，第 58 行位于标签容器内。整改只需同步矩阵与 `fill.json` 的实际实现坐标，并由现有导出器再生规则表。

**W-01，B05 seq 668 的存量坐标。** `artifacts/B05/fill.json:621`、`rule-table.md:93` 的 `WaterfallCard.vue:11–12` 是封面区。r3 的相同坐标也在封面区。本轮来源展示的实际渲染在 `WaterfallCard.vue:31`，新增的 D 站来源与标签测试以及原有展示投影测试均通过。按 `REVIEW.md` §4.2 记录观察。

## B12 seq 896（R-12）

`artifacts/B12/rulings.md:297–300` 记录用户裁决「不会有这个问题，忽略」。批次 `fill.json:481–486`、`rule-table.md:79` 和对账报告第 31、50 行均记为「不涉及」。独立扫描确认 PF-068 属 B12 的 162 条批次记录，原始 536 条 G 和 19 条后发矩阵行的集合保持完整，PF-068 无矩阵行。

**W-02，裁决前的附注仍在。** `fill.json:487` 的 `gap` 保留「去重口径待用户确认」。该字段未进入导出的四列验收字段，当前正式状态及证据均采用 R-12。第 483 行保留的预览坐标也早于本轮改版。该行的适用性依据是裁决。

## 555 行扫描与独立门禁

| 范围 | 已实现 | 未实现 | 不涉及 | 合计 |
| --- | ---: | ---: | ---: | ---: |
| G-CAND | 409 | 121 | 6 | 536 |
| SUP／REQ | 19 | 0 | 0 | 19 |
| 合计 | 428 | 121 | 6 | 555 |

对比 r3 矩阵有 25 行验收字段变化，其中 8 行从「未实现」转为「已实现」。独立严格 CSV 对照确认原件前六列及顺序一致，19 条后发 ID 与 `SCHEDULE.md` §6 的归属一致，报告的 127 条「未实现／不涉及」明细逐 ID、逐状态相符。B03、B05、B06、B12 合计 587 行，逐行比较 `fill.json` 和 `rule-table.md` 的 ID 与四个验收字段，差异为 0。直接映射的 7 条焦点 G 行也逐字段一致。文件存在、行号在范围内和用例注册可定位均属机检结果。F-01 由源代码的语义核对发现。

| 命令或检查 | 实测 |
| --- | --- |
| `python -B -X utf8 D:/tmp/r275-stage2.py verify` | `MATRIX_ROWS=555 G=536 POST=19 SOURCE_COLUMNS_MATCH=1`，空状态／字段、缺运行证据、无效文件行号、无效测试锚点及两类旧路径残留各为 0，退出 0。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs`，逐一传入 `B03`、`B05`、`B06`、`B12` | 各输出 `PASS BATCH-TABLE`，196／153／76／162 行，均退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1871`，退出 0。 |
| `python -B -X utf8 _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102`、`G=536`、`zip_compared=true`，退出 0。 |
| `Get-ChildItem src,tests,tools -Recurse -File`，按提交钩子后缀及大小过滤 | `CODE_COUNT=0 SCANNED=1391 MAX_BYTES=19957`，最大文件为 `src/server/identity/repository.js`。 |
| `git -c core.whitespace=cr-at-eol diff --check`，限本轮审核输入 | 退出 0。 |

定向 Node 使用 `node --test --test-concurrency=1 --test-reporter=dot`，包括 `tests/integration/waterfall/routes.test.js`、`tests/unit/download/87-no-wallpaper-copy.test.js`、`tests/integration/platform/41-danbooru-tag-types.test.mjs`、`tests/unit/waterfall/668-display-source-authority.test.js`、`tests/unit/waterfall/tag-cn.test.js` 及 `tests/{unit,integration}/b12/835-*.test.mjs`。实测两行各 20 个通过标记，退出 0。

独立 Chrome 使用 `node node_modules/@playwright/test/cli.js test --workers=1 --retries=0 --reporter=list` 和 CLOSING-5 的临时配置及现成构建，使用当前候选用例自启回环服务器和临时数据库。定位及其他保留义务 8 例、D 站详情及翻译 6 例，实测 `14 passed (14.1s)`，退出 0。CLOSING-5 报告中的三份 D 站候选文件 SHA-256 与本轮一致。全仓 Node 采用该候选的 CLOSING-5 记录，2,642 项，2,641 通过、0 失败、1 跳过。r3 F-05 对应的 B04 两份账和 KPI 用例自 r3 基线无差异。

## 结论

GM-114 的六条保留义务和承载行、D 站标签功能实测、R-12 的正式状态均核对通过。存在 1 项阻断（F-01）。G-CAND-46 的实现位置在本轮标签行同步后仍指向重下控件，须把矩阵和两份批次账同步到实际标签实现。

STAGE2_AUDIT_R4: FAIL
