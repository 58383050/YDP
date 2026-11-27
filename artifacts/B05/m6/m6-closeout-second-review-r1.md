# B05 M6 批次收口登记 · 二审 r1（全量）

## §0 对象与指纹

| 审核对象 | 字节 | SHA-256 |
|---|---:|---|
| `artifacts/B05/m6-stage1-closeout.md` | 5078 | `B56CFB0E66CACDCEDAC345B707D54420799B619C924E3CAB230310E6115190C5` |
| `artifacts/B05/fill.json` | 99968 | `559AC0F8BEB9B4CE23452D735F279919ECF52EF024868E8F22A5B95698518100` |
| `artifacts/B05/rule-table.md` | 175655 | `431D9E7E68A8AEDEAE1EC0594477489781A0462D8CDA6A7A0274B9455EACB938` |
| `artifacts/B05/m6/rows-m6-sweep.csv` | 14396 | `2833F7BD5163141E2E8924C9CFF85B3398736825275D4AAE65B7F288FF1EE03E` |

审核日期 2026-11-23。全量复核登记及 153 行账目，按本次裁定判功能完整与模块化，沿已登记的 M1—M5 审核链核实取证，不重新审核其全部施工。S04 对所抽义务段核现行代码和用例。

## §1 S01—S06 实测

### S01 三条件

1. **交付证据未齐。** 153 行均有状态，111 个「已实现」的 loc 和 ev 非空。S04 复跑确认既有覆盖和 85 补证，同时发现 664／1073 的网络封面段及 672 的手动变更范围回顶段未闭合。696 的现行实现和用例与批次「不涉及」判定相反。见 S-01 至 S-03。
2. **gate 全绿。** 本席在仓库根执行以下命令。全量测试退出 0，耗时 34369.6297 ms。校验器分别退出 0。

   | 命令 | 实际结果 |
   |---|---|
   | `node --test --test-timeout=60000` | tests 1456，pass 1455，fail 0，cancelled 0，skipped 1 |
   | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
   | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
   | `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
   | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1214` |
   | `Get-ChildItem src,tests -Recurse -File \| Where-Object Length -gt 20000` 后按钩子所列扩展名统计 | `CODE_COUNT=0`。仅两份登记 JSON 超限，pinyin-table.json 266981 B，tag-cn.json 388749 B，见 `sources/SOURCE_RECORD.json:104`、`:121` |
   | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`，files 102，G 536，zip_compared true |

3. **未交付义务的归属未齐。** 现有 11 条「未实现」和 28 条「待依赖」均可找到批号，`depends` 内 `@B05/M*` 命中 0。五条依赖只写于 ev 及既有承接记录，详见 O-02。seq 654 的 B12 指针无明确运行承接，及 664／1073、672 的未交付义务仍随整行标「已实现」。现有账目计数与登记相符，不能据此确认缺口归属已齐。

### S02 三账

用 Python 标准库逐项解析 `fill.json`、`ledger/BATCH_PLAN.json`、`ledger/rules.jsonl` 和 sweep CSV。实测 `FILL=153 EXPECTED=153 TABLE=153 SWEEP=41 SWEEP_UNIQUE=41`，多键、缺键、ID 不一致均为 0。fill 独立统计为已实现 111、待依赖 28、未实现 11、不涉及 3。CSV 原判为 32 已实现／9 未实现，41 行的状态和依赖同现行 fill 逐行比对，39 行相同，差异恰为 653、669（已实现／空 → 未实现／@B12）。85 在 CSV 范围外，现为已实现且无 depends。

在 `$env:TEMP` 镜像三份导出输入，用原导出器 `node <仓库>/tools/export-batch-table.mjs B05` 复跑。输出 `B05：153 条，已判定 153，未判定 0 → artifacts/B05/rule-table.md`，临时导出与仓库表 SHA-256 同为 §0 所列 `431D9E7E…5EACB938`。因此 153 行原件、落点、证据和状态均与现行导出输入一致。CSV 只作整改前证据。

实读 `D:/tmp/fill-m6-remediate.cjs` 对 `j.rows` 的三个写点与 `m6/m6-closeout-first-review-r2.md:24` 至 `:31` 所列更正，当前 fill 三行逐项相符。85 的现场运行见 S04。653、669 的 `未实现` 判定在现行证据下成立，去向及剩余义务见 S03。三账同步成立，状态与原件的符合性另见 S-01 至 S-03。

### S03 未实现行归属

承接面以 `ledger/SCHEDULE.md:143` 至 `:165`（B06）和 `:218` 至 `:224`（B12）为索引，对照 `ledger/rules.jsonl` 对应目标条目。B12 的源批接收栏写「无」，表中区分直接对应的清单规则、可核对的既有能力面，以及尚缺明确承接的正向改造。

| seq | 缺口与去向实质 |
|---|---|
| 652 | GM-053 的下载完成即更新单图角标，缺成功事件和展示消费。@B06-01，717 涉下载状态角标，736 涉单张状态，去向相符。保留「不强制即时重算整流筛选」联动断言。 |
| 655 | GM-083 的合格封面清晰展示，现卡片为纯色背景。@B06-04，740／741／744／747 对应占位、封面缓存、虚拟化下封面表现和封面取图，去向相符。 |
| 673 | GM-298 已有一页一卡和每页定位，缺逐页独立正式下载。@B06-01，708 定正式下载触发，736 定单张状态，预览页级请求执行由 B06 接通，去向相符。 |
| 1034 | G06 的逐页下载执行仍缺，逐页展示、状态和页序已有证据，`evidence/receipts.md:14` 起另登记保存不新增作品。@B06-01 同 673，并应验正式落盘不增加瀑布流作品。 |
| 654 | GM-081 缺「勾选范围变更 → 建立新视图 → 回顶」运行链。ev 自述「无专批承接」，B12-02 的 seq 951 只登记既有画师选择、多选与筛选，B12 接收栏目为无。仅写「全产品回扫兜底」未给该正向行为的实现承接点，见 S-03。 |
| 657 | GM-118 的新版本特殊标志缺负向断言。卡片已有来源及下载状态位，B12-02 的 seq 950 卡片实物回扫可核对「新版本不新增角标」，属于补证面。 |
| 662 | GM-191 缺复杂全选控件的负向断言，旧键盘多选有 85 的用例。B12-01 seq 918/PF-090 明指 Q191，去向相符。 |
| 670 | GM-244 缺作品标签筛选的负向断言，现作品详情标签外链与应用内过滤分别在不同界面。B12-01 seq 892/PF-064 明引 GM-244 并辨别站外点击与程序内搜索，可随该回扫验证保留的三类过滤。 |
| 671 | GM-245 缺平台单独筛选控件的负向断言，P>Y>D 混合展示已有用例。B12-01 seq 917/PF-089 明指 Q245，去向相符。 |
| 653 | GM-071 的运行入口已有 `WaterfallPage.vue:286` 至 `:298`，缺断言由非零滚动位置回到顶部。回扫验收属于 B12-02 seq 950／951 的瀑布流与筛选行为面，可补实际 scrollY 证据。 |
| 669 | GM-224 的搜索读面已接通，证据须比较搜索前后的勾选 ID 集及当前作品 ID 集。B12-02 seq 951 是画师选择与筛选回扫面，去向实质相符。fill 的 ev 只显式写出前一项，后一项仍可回查一审 r1 F-02，见 O-04。 |

### S04 已实现行抽核

按 `ledger/rules.jsonl` 中的义务段拆分，覆盖 M2 期 14／17、M1 期 641、一审整改 85，以及 M6 重判多项。首批定向 Node 命令复跑 38/38，第二批 51/51，均退出 0。浏览器用例在 `$env:TEMP` 运行，13/13 通过，其中 85 的侧栏用例 7/7。测试夹具使用临时库、本机 HTTP 和注入的 Explorer 进程桩。浏览器加载现有 `dist/web`（2026-11-22 17:41:18），本席按派单使用现有构建产物。浏览器结果与现行源码实读及 Node 实跑相互印证，前端包缺少与 S06 的现行树指纹的构建对应证据。

| seq／原件 | 义务分段、实现点与实际用例 |
|---|---|
| 14／G-CAND-18，M2 | 没有已入库单图收藏、星标或集中浏览入口。核 `WaterfallPage.vue` 主面和 `CardActions.vue` 卡片入口。浏览器 `waterfall.spec.js:121` 的「14 无收藏星标」执行入口枚举，绿。 |
| 17／G-CAND-22，M2 | 无横／竖或宽高比过滤，保留布局、固有比例与已定过滤。浏览器 `waterfall.spec.js:131` 的「17 无构图筛选」及 `:215` 的 B05-R5 均绿。现行 `layout-model.js:33` 按原图分辨率算比例，`filter.js:13` 起是既有黑名单和下载过滤。比例另由 656 用例断言。 |
| 85／G-CAND-91 | 核侧栏当期列表 Ctrl+A、锚点 Shift、独立 Ctrl、瀑布流单选无批量动作、作用域与冲突校验、预览键。 `PanelList.vue:72`、`SettingsDialog.vue:56`、`PreviewDialog.vue:48` 从 hotkeys 导出面取键；`PreviewDialog.vue:173` 解析 preview 作用域。Node `hotkeys.test.js:24`、`:39`、`:69`、`:91`；`panel-selection.test.js:17`、`:22`、`:31` 均绿。浏览器 `selection.spec.js:62` 至 `:219` 验实际多选、改键持久和瀑布流无勾选／下载写入，7/7。冲突拒绝由 Node 单测断言。 |
| 4／G-CAND-04，M6 补判 | 黑名单过滤不删数据、名单空时恢复，维护入口用 `BlacklistModal.vue:89` 起、prefs 接线与 `filter.js:13`。 `filter.test.js:12` 先比列表且断言输入未改，`view.test.js:182` 断言过滤后只剩未命中作品、库内仍有两项、空名单恢复两项，均绿。模态维护用例 `blacklist.spec.js:19` 另经静态核对。 |
| 641／GM-017 | 两类下载过滤区别与 DPY 独立。 `filter.js:21`、`:27`、`:47`、`:55` 分别承载谓词、下载过滤、边界。 `filter.test.js:28` 以已删、在盘、从未下载三态验证区别，绿。 |
| 645／GM-026，M6 补判 | 已删图保留在历史、以状态区别并参与筛选。 `view.test.js:199` 断言记录、present 与原路径；`waterfall-model.test.js:33` 验「图片已删除」角标；`filter.test.js:28` 断言已删项在两种筛法的区别。均复跑绿。账内另引的 filter.test.js:48 已漂移，见 O-04。 |
| 648／GM-043，M6 补判 | 读取持久化严格／宽松值并用于重启的视图。 `prefs.js:8` 与 `WaterfallPage.vue:201` 起为实际消费。 `prefs-restart.test.js:13` 复开数据库仍读 strict，绿；`restart-strict.spec.js:14` 另静态核到真实进程重启和首屏请求断言。 |
| 650／GM-051，M6 补判 | 普通更新保当前作品锚，整轮重排例外。 `view.js:52`、`WaterfallPage.vue:303` 起为正常构造与独立完成入口。 `view.test.js:212` 更新后仍在锚点第 2 页，`688-order-change.test.js` 判真实变序与同序，`688-completion-refresh-race.test.js` 断言完成刷新回第 1 页并只回顶一次，均绿。 |
| 651／GM-052，M6 补判 | 重启时恢复到上次作品附近。 `WaterfallPage.vue:203` 至 `:229` 取锚、随视图响应定位；`prefs-restart.test.js:92` 复核持久值 42 与格式约束，`view.test.js:212` 断言锚点所归逻辑页，均绿。 |
| 656／GM-115，M6 补判 | 封面使用固有比例且无统一方裁。 `WaterfallMasonry.vue:33` 消费 `layout-model.js:33`，`layout-model.test.js:10` 比实际卡高／宽与图比例，其误差阈值 1px，绿；B05-R5 浏览器计算样式亦绿。 |
| 664／GM-197，M6 补判 | `WaterfallMasonry.vue:19` 按可见窗口挂卡；`layout-model.test.js:39` 和浏览器 `paging.spec.js:101` 分别验证窗口及跨屏长图，均绿。网络封面与后台处理是另一义务段，当前证据仅证明可见窗口，且卡片无网络封面载体，见 S-02。 |
| 668／GM-217，M6 补判 | 保留旧卡片来源 ID 位置，不加独立平台角标。 `WaterfallCard.vue:11` 至 `:13` 只有既有 card-source 和下载状态；`668-display-source-authority.test.js:39` 用 P/Y 冲突夹具验证 view 消费排序层权威行，`waterfall-model.test.js:33` 验来源文本，均绿。 |
| 674／GM-323，M6 补判 | 漏抓、补录不置顶，正常排序，DPY 为独立义务。 `sort-key.test.js:57`、`:117` 查询补录按发布时间入位，`:42` 验簇与同 PID 页顺序，均绿。DPY 自身更新与失败由 752／757 的审核链承载，M5 两份交付与 fill 一致。 |

定向 Node 命令可在仓库根复现。

```powershell
$first = @('tests/unit/web/hotkeys.test.js','tests/unit/web/panel-selection.test.js',
 'tests/unit/waterfall/filter.test.js','tests/unit/waterfall/layout-model.test.js',
 'tests/unit/waterfall/waterfall-model.test.js','tests/integration/waterfall/view.test.js',
 'tests/integration/waterfall/prefs-restart.test.js','tests/integration/waterfall/routes.test.js',
 'tests/integration/similarity/688-order-projection.test.js')
node --test --test-timeout=60000 @first
$second = @('tests/unit/waterfall/668-display-source-authority.test.js',
 'tests/unit/similarity/688-order-change.test.js','tests/unit/web/688-completion-refresh-race.test.js',
 'tests/integration/preview/preview-cache.test.js','tests/integration/preview/hd-fetch.test.js',
 'tests/integration/waterfall/sort-key.test.js','tests/integration/waterfall/external-links.test.js',
 'tests/unit/waterfall/sort-key.test.js')
node --test --test-timeout=60000 @second
```

另用同一 Node 批次抽核 B05 接收面的证据。R1 的 24 小时 TTL 与有效命中不续期、R2 的临时同页回退和跨页拒绝皆绿。R3 既有标签展示、站外链接见 M4 二审 r8:60，R5 计算样式用例实跑绿。R4 仍需按预实现阶段裁决界定适用前提，R6 的图源排序单测只证明相对顺序，名称／标签消费与正式原图不受回退影响各有独立验收边界，见 O-06。

### S05 登记与审核链

逐个打开登记 §0 五行所引报告及其实际审核记录，核到以下结论。

| M | 实测 |
|---|---|
| M1 | `m1-second-review-r4.md` 末有效行 `SECOND_REVIEW: PASS/0`。 |
| M2 | `m2-stage1-closeout.md` §2 是已记录的第一段判定，所引 `m2-second-review-r13.md` 的结论为 `SECOND_REVIEW_FULL: FAIL/2`，两条原因为最高要求第 4 项。登记列只引用 §2 逐行实跑；准确读法见 O-01。 |
| M3 | `m3-closeout.md` 所引方案 r7 `M3_PLAN_SECOND_REVIEW: PASS/0`、施工 r1 `M3_BUILD_SECOND_REVIEW: PASS/17` 均存在。 |
| M4 | `m4-closeout.md:3` 与 `m4-build-second-review-r8.md:539` 同为 `M4_BUILD_SECOND_REVIEW_FULL: PASS/27`，27 条为观察。 |
| M5 | `m5-closeout.md` 所引 b751 二审 r4 `B751_SECOND_REVIEW_R4: PASS/0`、b683 一审 r43 `FIRST_REVIEW_INCREMENTAL: PASS/0`、二审 r23 `SECOND_REVIEW_INCREMENTAL: FAIL/2` 可核。G1—G21 实际挂账与登记一致，r23 两条编号的转述问题见 O-03。 |

同时将 M5 两份交付 CSV 与 fill 逐行比对，`rows-b683.csv` 16 行（9／7），`rows-b751-fix1.csv` 12 行（5／7），状态、依赖差异 0。124／125 的不涉及对应 G-CAND-131／132 排除 V5 实施范围，合计 30 行。

本轮链的实际顺序为 `m6/m6-closeout-first-review-r1.md:177` 的 `FAIL/3` → `D:/tmp/fill-m6-remediate.cjs` 三行修订 → `m6/m6-closeout-first-review-r2.md:92` 的 `PASS/0`。登记 §5 的 r1 与整改行相符，`m6-stage1-closeout.md:57` 的 r2 仍写「待派」。独立读取并确认一审 r2 文件结论和候选，登记时态偏差按本次裁定列 O-01。

### S06 写入范围与时间线

初检 `git status --porcelain=v1 --untracked-files=all -- src tests` 返回 495 条既存状态（64 修改、1 删除、430 未跟踪），`git diff --cached --name-only -- src tests` 返回 0。工作树有既往施工改动，按候选指纹和时间线辨别本登记链。

- `Get-ChildItem src,tests -Recurse -File` 见 671 件。23 日 12:00 后有 19 件写入，最新为 16:02:44 的 `src/server/similarity/runner.js`。16:10 后为 0。sweep 派单文件 mtime 16:53:09，CSV／报告为 17:28，整改脚本 17:50:57，一审 r2 报告 17:59:21。
- `node D:/tmp/b05-fp.cjs` 得 `FILE=671 BYTES=45585 SHA=659db9ad01e56d0952ce01eb4355d43fbeae3492cdbd3a5bedf9ebd6b81b2389`，与 16:20 前后的 M5 b751 全量终局记录 `review-m5/B05M5-b751-second-r4.md:5` 精确一致。从该审核候选至本登记链，产品和测试字节未变。
- 按四子条核本登记链的影响。实际消费方用导出的解析接口或注入接口，未见新增深引用；键位定义、匹配与持久化同归快捷键问题，去掉快捷键即同失效；布局的比例、列放置与可见窗口同归卡片排版，去掉排版即同失效；定位动作经 `createReveal({ libraryRoot, spawn })` 组合装配。候选一致排除本登记链新增继承或可变持有者。临时运行 `node tools/export-contract.mjs --out <TEMP>/r275-b05-m6-sr1-contract.json` 得 `modules=265 seq=34/30 missing=2 state=0`。快照依赖行内标记，既有快捷键状态的范围处理见 O-07。

## §2 缺陷

### S-01｜seq 696 已交付功能误记为「不涉及」

`ledger/rules.jsonl` seq 696（GM-114，原件 `GM_F07.json` 第 7 条）要求图片卡片可在 Windows 资源管理器定位本地原始文件。`artifacts/B05/rule-table.md:121` 将批次状态记「不涉及」，同一行的 loc 又写「M1 已交付」。`m4-build-second-review-r8.md:44` 也明确 M4 的「非本 M 新增落点」仅用于里程碑索引。项目的「不涉及」判据见 `ledger/BATCH_PLAN.md:227`及 `ledger/SCHEDULE.md:36`。

现行代码链 `CardActions.vue` → `WaterfallPage.vue:337` → `src/server/waterfall/routes.js` 定位端点 → `repository.js:143` → `reveal.js:19`。定向 Node 的「696 资源管理器定位」绿，`tests/integration/waterfall/routes.test.js:44` 至 `:52` 断言原图缺失、定位成功、Explorer 实参及无效 ID。浏览器「24 卡片定位动作直达既有 reveal 端点」也绿，按生产装配注入进程桩。应按已有证据校正批次状态和计数。属于 seq 覆盖判定错误。

### S-02｜seq 664 与 1073 将可见 DOM 的证据扩大成网络封面已交付

`ledger/rules.jsonl` seq 664（GM-197）明列「网络封面加载与后台相似度处理仍可持续」，seq 1073（RUN-07）明列「网络封面加载与可见DOM渲染分层」。`rule-table.md:89`、`:164` 均记「已实现」。两行共同引用的 `paging.spec.js:101` 只检查跨屏长图的卡片存在且尺寸为正，`layout-model.test.js:39` 检查可见窗口。两个用例实跑均绿。

`src/web/waterfall/WaterfallCard.vue:11` 的卡片封面是样式 div，`:37` 至 `:42` 只赋背景色与转角。与已登记的 seq 655 缺口相同，尚无可随可见 DOM 分层运行的普通网络封面。相似后台和可见 DOM 的局部证据可以保留。须为两行登记同一网络封面依赖及分层验收，或补齐其运行证据。B06-04 的 seq 741／744／747 是现成承接面。

### S-03｜seq 654 的运行缺口无具体承接，672 重复覆盖的同一义务被判已实现

`ledger/rules.jsonl` seq 654（GM-081）要求用户手动改变画师勾选范围后，瀑布流重新从顶部显示。seq 672（GM-250）在普通后台保位和整轮例外之后再次明确「手动改变画师勾选或筛选仍遵守原有回顶部行为」。`rule-table.md:79` 的 654 记「勾选变化仅重取侧栏；未见瀑布流重建／置顶」，再以「无专批承接」指到 B12。实际 `ArtistPanel.vue:404` 至 `:416` 两个勾选成功分支都只调用侧栏 `this.refresh()`，`WaterfallPage.vue:133` 至 `:142` 未订阅勾选，现行回顶调用在 `:286` 至 `:298` 的筛选模式切换和 `:303` 至 `:314` 的相似整轮完成。B12 排期的接收栏为「无」（`ledger/SCHEDULE.md:223` 至 `:224`），seq 951 的能力登记未指明补上这条运行接线。

`rule-table.md:97` 的 672 仍记「已实现」。其 `view.test.js:293` 实跑绿，断言后台更新后锚点仍在；引用的 `688-completion-rescroll.spec.js:34` 用例由整轮完成事件触发，均不执行手动勾选。须落实回顶改造的实际责任和有非零起始位置的验收，或在 B05 补齐；672 的全行状态应同步。seq 115 的主动改画师结束旧视图段亦经同一行为，其现行 depends 仅登记 B06 下载即时刷新，应在更正时核齐。

## §3 观察

- **O-01｜审核链转述。** M2 实际二审 r13 为 FAIL/2（历史第 4 项），登记写「终局审核」时仅引用其 §2。M6 的一审 r2 实际 PASS/0，登记 §5 仍写「待派」。二审判断使用实存报告。
- **O-02｜待依赖枚举。** 28 行实际为 @B06 15、@B06+@B08 2、@B08 3、@B12 2、@B02 1，另 5 行（695／699／704／705／706）缺结构化 depends，但 ev 和 M4 审核记录 `m4-build-second-review-r8.md:404` 逐项给出 @B06 承接。登记的「均指向 @B06／@B08」需要更新。
- **O-03｜M5 挂账编号。** M5 与本登记均抄写 S22-1、S23-1。r23 实际剩 S23-1（包含上一轮 S22-1 的残留）及 S23-2（r50 机读结论赋值两次），见 `review-m5/B05M5-build-second-r23.md:219`、`:221`。G1—G21 同源无差异。
- **O-04｜两处证据引用。** seq 645 的 `tests/unit/waterfall/filter.test.js:48` 已越过文件末尾，真实义务由 `:28` 起及 S04 另两条用例承载。seq 669 的 ev 未明写「当前瀑布流作品范围不变」的断言缺口，一审 r1 F-02 已逐项登记，补证应同时比对两个 ID 集。
- **O-05｜记账来源与历史时点。** 登记 §2 的来源数字有重叠，不能据 95＋30＋41＋3 计算唯一行数。41 行 sweep 加 85 为 42 个不同 seq，653、669 属 sweep 后修订。§3 的 32 行历史已实现中含此二行，最终状态以现行 fill 为准。
- **O-06｜承接验收索引。** `ledger/SCHEDULE.md:136` 至 `:141` 列 B05-R1—R6。M6 §1 未集中链接各接收证据和剩余跨批段。R1／R2／R3 与 R5 的证据见 S04；R4 上游 seq 1064 的预实现历史适用边界在 B01 账内；R6 类别分工见 B02 seq 1072 与 B05 M1 r4 seq 643。B05-R6 名称／标签层与正式下载回退隔离的全链证明超出其中同名图源顺序测试，后续交接应保持该边界。
- **O-07｜既有状态标记。** `src/web/shell/hotkeys.js:53` 的 current 由 load/save 写、get/resolve 读，调用关系已核。现行快照 state=0，代码内未读到该文件的 `@state-holder` 标记。 `ledger/legacy-audit.md:106` 将该既有持有者明确划为 M3 已登记且排除于存量登记审，本轮按已收口施工的范围处理。快照的 0 个标记不能用来证明源码中无状态持有者。

全量 gate 通过。S-01 至 S-03 涉及现行批次的功能状态或义务承接，B05 第一段收口证据尚未齐备。

M6_CLOSEOUT_SECOND_REVIEW_R1: FAIL/3
