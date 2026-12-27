# 终局第二段独立审核（B03 / seq 25）

## 候选与范围

以 `stage2-astra-review.md` 的问题池和 `stage2-rem-r1.md` 的整改为基线。审核对象包含当前工作树的相关源码、测试、终局矩阵、运行关联表及批次账。

HEAD 为 `619aef70a456ed5352f19e572dd46da8bb23ff85`。工作树矩阵 SHA-256 为 `95ce03d87bccccdfb9719eb76f3779095da47a34bccad4c08e59d5dd1c05414f`，关联表为 `0d7ea851a4642b0d3adb4ccab2a29a89a3f08423b40434a700ac877d400e280d`，整改报告为 `2ed4d7e1530e85291c9c03d86f3de1829343693d0224bf4331c249d0d073ea55`。矩阵行号含表头。

`src/`、`tests/` 共 1,799 个文件、12,808,526 B，按相对路径排序并串接 `路径<TAB>字节数<TAB>文件SHA-256<LF>` 后的清单 SHA-256 为 `84aa97dc420fe560024473f00ec231448be1d1e1dc14524593c531c8b5e1024e`。

## F-01 与证据关联

越界项 **4/4 关闭**。CSV 第 50、73、192 行的实现范围分别止于 `network-health.js:40`、`names.js:168`、`exception-notice.js:26`，均为文件实际末行。第 469 行改指 `tests/unit/b03/468-popover-float-up.test.mjs:22`。独立定向复跑包含这四行的证据以及 467 的限高用例。原 467 用例与现 468 用例均通过，分别验证限高和向上翻转。

独立运行 `python -B artifacts/closing-final/gap_scan.py NUL`，输出 `rows=555`、`missing_evidence_paths=0`、`missing_impl_paths=0`、`line_out_of_range=0`、`implemented_without_test=0`。原件的 536 个 ID、顺序及首五字段逐一相同，19 条后发行的 ID 与顺序完整。矩阵登记为 553 已实现、2 不涉及。对 `stage2-rem-r1-linked.csv` 的 1,760 个关联逐项按 Node 的文件、声明行和事件，或浏览器 spec ID、文件、声明行及结果回查。553 行都有通过关联，关联错误为 0，矩阵内每个测试文件在对应行都有运行关联。历史 Node 1,160 次、历史浏览器首跑 464 次及复跑 6 次，本轮 Node 105 次、浏览器 25 次。计数包含跨行复用。

逐锚点补查逗号续行时，发现关联表少列两处。CSV 第 112 行 G-CAND-118 的 `tests/e2e/shell/38-page-input.spec.js:86` 在 `matrix-evidence-r1-playwright.json#a55ca7777f968fe6f1bb-18dbe82e974cab03a0e1` 已通过，本轮单独复跑 1 pass。第 129 行 G-CAND-135 的 `tests/unit/web/theme-state.test.js:48` 在 `matrix-evidence-r1-node.ndjson#1559` 已通过，本轮该文件 4 pass。矩阵两行均保留可执行证据。`gap_scan.py` 的 `LOC_RE` 只消费斜线续行，原整改的 1,869 个测试引用未含这两处，补查口径为 1,871。此处为关联索引漏项，已在本报告补足。

## F-02 与直接消费方

**关闭。** `artifacts/B12/rulings.md:311–313` 的新次序落在 `src/server/platform/source-priority-defaults.js:3–10`。图片和标签共用 Y>P>D，名称为 Y>D>P。`src/server/db.js:54` 的种子、`src/server/platform/priority.js:16–29,65–75` 的有效读序和固定子序校验取同一常量。旧库的自定义槽位由 `tests/unit/platform/priority.test.js:81` 覆盖，设置提交由 `tests/integration/settings/515-save-takes-effect.test.mjs:13` 覆盖。瀑布流选源和失效回退见 `tests/integration/waterfall/sort-key.test.js:5`，正常重访与标签替换见 `tests/integration/crawl/611-normal-visit-tags.test.mjs:20` 和 `tests/unit/platform/works-metadata.test.js:57`。F-01 与 F-02 定向 `node --test --test-reporter=tap --test-isolation=none <15 文件>` 实测 55 pass、0 fail、0 skip，退出 0。

本轮产品行为变更集中在冻结的默认值，初始化和消费仍经既有导出。展示相关五文件仅调整注释，排序、读模型、预览和前端下标消费的接口未变。变更未引入 `extends`、全局可变状态、公开面、业务旁路或后置迁移。临时改名库夹具的消费方限于 832 事务测试。

## 浏览器复跑

系统 Chrome、单 worker、默认视口，独立 Vite 构建与临时 SQLite。复跑 `84-preference-overlap.spec.js`、`84-preference-refresh.spec.js`、`516-priority-input.spec.js`、`515-priority-save.spec.js`、`row-state.spec.js:100`、`sup-13-restart-search-empty.spec.js:82`，**23 passed（32.0s），退出 0**。

G-CAND-90 的六处历史失败（`84-preference-overlap.spec.js:177`，`84-preference-refresh.spec.js:26/75/101/115/215`）、G-CAND-537 的 `516-priority-input.spec.js:3`、G-CAND-555 的 `515-priority-save.spec.js:3` 共八条，本次全部通过。G-CAND-128 覆盖报错提示、hash 不变、任务跳转，SUP-13 覆盖同库重启的五类快照与搜索空态。运行目录为 `D:/tmp/r275-stage2-xhigh-2e8874b0475248a0bd1fc85b13a669e2/`，测试各自启动隔离服务。截图由原用例输出至该目录的 `proof-fixtures/` 和 `artifacts/B10/m2/`。

补跑 `tag-display.spec.js` 和 `row-state.spec.js:168/212` 均通过（14 项）。S04 三项 `dashboard-shell.spec.js:24/135`、`224-port-window-evidence.spec.js:4` 在挂接用例要求的独立回环服务后全部通过，退出 0。另 `other-sources.spec.js:71` 原夹具缺 `SourceButtons.vue:162` 读取的 `health`，且在 :93 使用当前组件没有的 `other-source-account` 测试 ID。该用例未进入终局矩阵，本轮把它记为测试夹具观察。W-01 使用符合生产契约的数据及现行按钮测试 ID 另行复现。

## 批次账、保留项与全仓门禁

136 行矩阵有变更。按 `stage2-rem-r1-linked.csv` 的 seq 比对各批 `fill.json` 的 ID、`loc/ev/status`，134 行逐字段一致，另两行是 SUP-13 和 REQ-D019-1。536 个 G 行中 9 个 seq 取同一 ID 的另一册记录，所取记录的 ID 全数一致。B08 同原文的 seq 105 还引用 `tests/unit/web/1054-a01-run-fence.test.js:74` 空行，矩阵所用的 seq 1089 指向实际声明 :77。批次索引的 :74 记观察。`ledger/SCHEDULE.md:248–266` 19 项均有勾选和矩阵运行关联。

G-CAND-266 的 S04 技术交付沿用 `s04-history-review-r2.md:33` 的真实布局、同库重启证据，本轮重放三个浏览器用例。06 后发工程决定第 8 行覆盖保全旧 947 文件的取证方式。B12 842／958 的 fill 与规则表均保持待依赖 @B02，K 源实际 403 可用性仍待验。B02 1036／1091 已回填，1072 保留未实现，等待与可靠永久失效换源的通过结果只覆盖该行部分义务。K 源资格、下载选择、偏好包、S04 重启 6 文件定向复跑 30 pass、0 fail，退出 0。

| 命令 | 独立结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs <批次>` | B02、B03、B04、B05、B06、B07、B08、B10、B11、B12 各退出 0，末行 `PASS BATCH-TABLE <批次>` |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2151` |
| `Get-ChildItem src,tests -Recurse -File \| Where-Object Length -gt 20000` | 按钩子代码后缀过滤后 `CODE_COUNT=0`，最大代码文件 19,926 B。原始计数 103（101 PNG、2 JSON） |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY` |

按原快照的 23 个 seq 独立运行 `node tools/export-contract.mjs --seqs <同一组> --out <临时路径>`，新快照和送审文件 SHA-256 相同。`modules=522`、`state=32`、`missing=7`，未命中文件名前缀为 610、643、842、958、1036、1072、1091。其实际断言依具名测试和保留项核对。

全仓串行首跑继承环境代理，831、835、1066 的本地夹具出现失败。移除测试进程的代理变量后复跑，停在 `tests/integration/image/80-desktop-entry-jxl.test.mjs:92` 的清理。独立诊断对本次命令自建子进程执行 `taskkill /pid <pid> /T /F` 得退出 1、`ERROR: Access denied`，与该测试 `:117–119` 等退出的路径一致。第三次用临时 `npm-test-cleanup.cjs` 在系统 `taskkill` 失败后停止该用例自行启动的 Node 子进程，使用原测试和原断言。单文件验证 3 pass / 0 fail，全仓本轮已通过 seq 80 的三条桌面入口用例。

第三次全仓 `node --test --test-concurrency=1 --test-reporter=tap` **3306 tests / 3305 pass / 0 fail / 1 skipped，退出 0**，耗时 770888 ms。跳过的是候选端口 7911–7918 均被占用时的监听失败环境用例。原始输出为同一临时运行目录的 `full-node.tap`，第 16351 行为跳过项，末段给出汇总。

## WARNING

### W-01 · G-CAND-489（seq 468）极窄视口浮层越界

按用户 2026-12-13 裁决，真实服务在 160 CSS px 视口下复现的浮层左侧越界 12 px 记为 `WARNING`，准予放行。原 F-03 据此转入观察。

原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:4215` 要求极窄窗口安全调整，浮层各部分保持在视口内。矩阵第 469 行的 `tests/unit/b03/468-popover-float-up.test.mjs:22` 覆盖向上翻转、可用高度及固定定位。

在隔离副本用临时 SQLite 登记测试来源 X，添加同画师的两个 X 账号，启动真实 `src/server/main.js`。临时 `stage2-owned-popover.spec.js:4–25` 先从 `/api/artist-panel` 核对 X 分组，再在 Chrome 打开「其他来源」，核对 X1、X2 真正可见。以 360×800 打开后维持浮层并调整视口，读取 `getBoundingClientRect()`。`node run-g489.mjs` 得 200×800 时 `left=28, right=184` 通过，160×800 时 `left=-12, right=144`，断言 `left >= 0` 失败，总计 1 pass / 1 fail，退出 1。补充的多行夹具在 200×800 时亦发生越界（`left=-4, right=152`）。`src/web/artist-panel/OtherSourcesPopover.vue:62–69,80–85` 从入口右边沿计算 `right`，固定 `min-width` 使浮层左边越界。截图在临时运行目录的 `proof-actual-popover/stage2-owned-popover/`。

## 审核结论

F-01 四处坏锚、F-02 来源优先级冲突和旧浏览器三行失败均已关闭。553 行运行关联经独立复核，逗号续行漏列的两条也已实证。全仓门禁通过。G-CAND-489 按用户裁决作为 W-01 放行，审核 `FAIL=0`，终局第二段通过。

本轮仓库交付物为本报告，Vite、Chrome、SQLite 和测试复现产物在系统临时目录。未提交。

STAGE2_XHIGH_REVIEW: PASS
