# B05 M6 批次收口登记二审 r6（全量终局闸）

## §0 对象与指纹

审核登记、fill 全账和规则表。本轮按项目最高要求①、②及 2026-11-23 放宽裁定独立复判。范围为 B05 第一段收口，M1—M5 施工链作为交付证据，原始勾选表终态随全项目第二段统一判定。

| 对象 | SHA-256 |
|---|---|
| `artifacts/B05/m6-stage1-closeout.md` | `7f03165f9dbbd026d77e7deedeacf66593bc09dde090e5547a3f48bb704cffd8` |
| `artifacts/B05/fill.json` | `e6a90dd1c6fd4052339fb424b5b15ea160579e270eacdcf478e5b5cd7dcfda71` |
| `artifacts/B05/rule-table.md` | `2aa017f856c20d12d38282981c378133131463be55ba4060209e769b4a432dcf` |
| `artifacts/B05/m6/rows-m6-sweep.csv` | `2833f7bd5163141e2e8924c9cff85b3398736825275d4aae65b7f288ff1ee03e` |

## §1 审核实测

### S01 收口三项

| 登记条件 | 独立复核 |
|---|---|
| ① 交付项有可运行证据 | 153 条逐键回查规则账与证据登记。部分「已实现」行的可运行证据只覆盖其中一段，见 §2。 |
| ② gate 全绿 | 全量 Node 测试 1456 条，1455 通过、0 失败、0 取消、1 跳过，进程退出 0。四校验器全部退出 0。`src`、`tests` 中 647 个钩子涵盖的代码文件，`CODE_COUNT=0`。最大件为 `tests/e2e/waterfall/waterfall.spec.js`（19,992 B）。 |
| ③ 未交付项有归属 | 实算 153 行，105 已实现、34 待依赖、12 未实现、2 不涉及，与登记一致。现账另有未交付义务缺承接登记，见 §2。 |

| 独立执行命令 | 实际末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1214` |

`node --test --test-timeout=60000` 耗时 37,038.4351 ms。日志位于 `$env:TEMP/r275-b05-m6-sr6-2b46ef37b17545739c38e58eeb02caf7/full-node.txt`。该目录存放本轮临时取证数据。钩子扩展名外的两件超 20 KB 文件是 `pinyin-table.json`、`tag-cn.json`。

### S02 三本账一致性

将现行 `BATCH_PLAN.json`、`rules.jsonl` 与 `fill.json` 复制到临时目录 `mirror`，从该目录运行原仓库的 `tools/export-batch-table.mjs B05`。结果为 `153 条，已判定 153，未判定 0`，导出与仓库规则表逐字节相同。用 `python -B <临时目录>/audit.py <仓库> <临时目录>` 按 seq 独立核对。

```text
TOTAL 153 PLAN 153 TABLE 153 SWEEP 41
MISSING [] EXTRA []
BAD_IDS [] EMPTY_FIELDS [] DEAD_DEP [] BAD_DEP []
TABLE_ORDER_OK True
SWEEP_COUNTS {'已实现': 32, '未实现': 9}
SWEEP_ID_MISMATCH []
BYTE_EQUAL True
```

sweep 历史底稿中 32 行的 loc、ev、status、depends 与 fill 一致。654 只更正 ev。5、47、653、664、669、672、674、1073 更正 ev、status、depends，分别可对到 §5 的四次整改。85、688、696 属于 sweep 以外的补判。全账 `depends` 内 `@B05/Mx` 匹配 0。

seq 5 在 fill 的结构化依赖为 `[@B06, @B07]`。计划归属核实 708（GM-022）、712（GM-054）确在 `B06-01`，762（GM-150）、779（GM-246）确在 `B07-01`。规则表 `:14` 逐字呈现该行 ev 和「待依赖」状态，ev 列携带这两个批次及四个承接 seq。该表由导出器生成，结构化 `depends` 的数据源为 fill。

### S03 未交付义务归属

逐行对读 12 条「未实现」的原文、ev 和 `depends`。@B06 4 条，@B12 8 条。

| seq | ev 所列缺口 | 现行承接 |
|---|---|---|
| 652 | 已下载／在盘角标已有读面，缺下载成功后即时更新单图角标 | @B06-01，717／736 的下载回执与逐图状态 |
| 653 | 切换模式和页码归 1 有证，缺从非零滚动位置回顶的独立断言 | @B12-02，950／951 的瀑布流和筛选回扫 |
| 654 | 手动改变画师勾选，缺成功写回后重建视图、回顶的运行接线和断言 | @B12-02，951 |
| 655 | 现行为背景占位，缺符合条件的清晰封面供货 | @B06-04，740／741／744／747 的覆盖面 |
| 657 | 新版本标记在卡片构件缺席，缺真实卡片负向断言 | @B12-02，950 卡片回扫 |
| 662 | 多选已有证据，缺复杂全选控件的负向断言 | @B12-01，918（PF-090） |
| 669 | 检索过滤画师读面有证，缺已勾选集合及瀑布流作品集合均保持的断言 | @B12-02，951 |
| 670 | 画师、DPY、下载筛选有落点，缺应用内作品标签筛选缺席的页面断言 | @B12-01 的 892 与 @B12-02 的 951，区分站外标签跳转与站内筛选 |
| 671 | 混合展示与 P＞Y＞D 有证，缺 P/Y/D 单独筛选入口的负向断言 | @B12-01，917（PF-089） |
| 672 | 普通更新保位和整轮重排例外有证，手动勾选回顶与 654 共用缺口 | @B12-02，951 |
| 673 | 同 PID 逐页展示及定位有证，缺逐页独立下载执行 | @B06-01，708／736 |
| 1034 | 独立显示、状态及页序已有证据，缺逐页真实保存执行 | @B06-01，708／736 |

34 条「待依赖」含仅 @B06 19 条、@B06＋@B07 1 条、@B06＋@B08 3 条、仅 @B08 3 条、仅 @B12 2 条、仅 @B02 1 条及仅 ev 写承接的 5 条。695／699／704／705／706 的 ev 分别明写 @B06 的封面动画排除、正式落盘、缓存复用、在途共享及完成保存。下列 10 条查至承接缺口与代码或断言。

| seq | 已证范围与承接缺口 |
|---|---|
| 5 | `rules.jsonl:5` 取消多图 URL 汇总为清单、批量复制／导出和批量下载。`waterfall.spec.js:107` 的入口零命中本轮复跑通过。`external-links.test.js:79` 本轮复跑验证作品与标签等外链动作。`PreviewDialog.vue:151` 发下载请求，`:154` 告知执行待 @B06，`WaterfallPage.vue:361` 为空，复跑 `preview.spec.js:179` 验档位及预览状态。正式下载由 708／712 承接。管理备份和导出的原文义务由 @B07 的 762／779 承接，见 S02。 |
| 47、674、752 | 47 的历史入口缺席与位置恢复有证。674 的补录／漏抓不置顶由 `sort-key.test.js:117` 本轮复跑证实。752 的右键确认可达更新端点。`src/server/main.js:210` 注入空供方，经 `wiring/dpy.js:10` 到 `dpy/computation.js:80` 返回 503。`752-route-provider-unavailable.test.js` 复跑断言 503 及四表零写，`761-all-accounts-complete.test.js` 复跑验证全账号门槛。承接为 `ledger/SCHEDULE.md:267` 的 @B06 `DPY-ACCOUNT-PROVIDER-01`。 |
| 664、1073 | `WaterfallCard.vue` 当前封面是尺寸保留占位。`paging.spec.js:101` 复跑证实跨屏长图进入可视窗口后仍渲染，`prefs-restart.test.js` 与 `view.test.js` 实证 1073 的偏好、重启锚点和普通更新保位段。网络封面与缓存执行由 `ledger/SCHEDULE.md:148` 的 @B06-04 承接。 |
| 683、688、1068 | `src/server/main.js:233` 传空封面供方，`wiring/similarity.js:31` 在供方可用时构造执行链。`683-runner-null.test.js` 复跑验空 runner 不推进，`688-order-change.test.js` 复跑验投影变化才产生重排事实。@B06-04 承接封面供货。`similarity-session.js:203` 发完成事实到可注入通知回调，`src/web/main.js:51` 将生产右栏通知接入留给 @B08，通知侧 G29／seq 1053 的 A01 承接见 `SCHEDULE.md:179`。 |
| 642 | `sort-key.js:24` 消费已登记的发布时点。Y/D 与已有来源事实有排序证据，P 页真实发布时间供应留给 @B02 的 604／609 正常元数据更新链。 |

### S04 已实现行分层抽核

按 `ledger/rules.jsonl` 的 seq 回查原文。抽核以下 11 条「已实现」，覆盖 M2、M6 补判及两审补证。

| seq／来源 | 原文义务与实际断言 |
|---|---|
| 14／M2 | G-CAND-18 禁止新增本地星标和收藏浏览入口。对照 `CardActions.vue` 与卡片动作挂载，`waterfall.spec.js:121` 实断入口零命中。 |
| 17／M2 | G-CAND-22 禁止构图筛选，并保留布局、比例和既有筛法。`waterfall.spec.js:131` 扫构图入口为零，`layout-model.test.js:10` 断比例，`filter.test.js:28` 断现行模式。实际出料见 `WaterfallMasonry.vue:75` 与 `view.js`。 |
| 85／一审补证 | G-CAND-91 要有自定义键位、侧栏可选列表语义、鼠标范围操作和瀑布流单图边界。`main.js:44` 在建根前载入，`SettingsDialog.vue:168` 保存，`PanelList.vue:124` 和 `PreviewDialog.vue:173` 消费。`selection.spec.js:62` 起七例实断视口外全选、双向范围选、单项切换、写回失败保持、重键与启动竞态、瀑布流无批量路径。`hotkeys.test.js:39`／`:91` 实断作用域、冲突及失败保持。 |
| 645／M6 | GM-026 要保留主动删除事实并能辨识和筛选。`waterfall-model.js:78` 投影状态，`view.test.js:199` 实断删除态，`waterfall-model.test.js:33` 断可见文本，`filter.test.js:28` 对照不同筛法。 |
| 647／M6 | GM-030 要同 PID 按页连续、一页一卡及相似簇优先。`sort-key.js:45` 落排序键，`sort-key.test.js:42` 实断页序与簇优先，`view.test.js:69` 实断逐页卡。 |
| 648／M6 | GM-043 要重启恢复严格／宽松模式。`prefs.js` 承载偏好，`prefs-restart.test.js:13` 在重开库后实断恢复值。 |
| 650／M6 | GM-051 要普通更新保位并给 GM-319 的实质重排留例外。`view.js:52` 与 `WaterfallPage.vue:308` 分别消费锚点和完成事实，`view.test.js:212` 断普通更新保位，`688-completion-refresh-race.test.js:127` 断完成后无锚重取且只回顶一次。正式轮次承接见 688。 |
| 651／M6 | GM-052 要重启回到上次作品附近。经 `prefs.js`、`view.js:52` 的锚点路径，`prefs-restart.test.js:92` 实断锚点持久及恢复。 |
| 656／M6 | GM-115 要以封面固有比例排布。`WaterfallMasonry.vue:75` 消费 `layout-model.js:33`，`layout-model.test.js:10` 实断排版跨度误差不超过 1 px。 |
| 668／M6 | GM-217 保留旧版来源与 ID 展示，禁止另设角标。`WaterfallCard.vue:12` 渲染既有展示位，`668-display-source-authority.test.js:39` 断同一展示来源事实，`waterfall-model.test.js:33` 断卡片显示文本及既有状态。 |
| 696／二审补证 | GM-114 要卡片定位本地原图。入口经 `CardActions.vue:14`、`WaterfallPage.vue:337` 到 `routes.js`、`reveal.js`。`waterfall.spec.js:202` 点击卡片并实断调用一次、`explorer`、`/select,` 和原图完整路径（注入 spawn 桩）。`routes.test.js:35` 另断有效、未下载及无效 ID 的边界。 |

定向 Node 66/66，退出 0。命令为 `node --test --test-timeout=60000` 加以下文件，日志为 `targeted-node.txt`。

```powershell
$files = @(
  'tests/unit/web/hotkeys.test.js', 'tests/unit/web/panel-selection.test.js',
  'tests/unit/waterfall/filter.test.js', 'tests/unit/waterfall/layout-model.test.js',
  'tests/unit/waterfall/waterfall-model.test.js', 'tests/integration/waterfall/view.test.js',
  'tests/integration/waterfall/prefs-restart.test.js', 'tests/integration/waterfall/routes.test.js',
  'tests/unit/web/688-completion-refresh-race.test.js', 'tests/unit/waterfall/668-display-source-authority.test.js',
  'tests/unit/waterfall/sort-key.test.js', 'tests/integration/dpy/752-route-provider-unavailable.test.js',
  'tests/unit/similarity/683-runner-null.test.js', 'tests/unit/similarity/688-order-change.test.js',
  'tests/unit/dpy/761-all-accounts-complete.test.js', 'tests/unit/waterfall/external-links.test.js'
)
node --test --test-timeout=60000 @files
```

浏览器复跑退出 0，`14 passed (22.4s)`。从临时目录执行下列命令。配置指向现行 `tests/e2e`，后端由夹具启动并使用临时数据库。浏览器读取既有 `dist/web`（首页 mtime 2026-11-22 17:41:18），相应现行源码和 Node 断言已另核。第一次启动被 Windows PowerShell 以 `FORCE_COLOR` 和 `NO_COLOR` 的冲突警告中断，调整该进程的环境变量后复跑，日志为 `browser-retry.txt`。

```powershell
node (Join-Path $repo 'node_modules/@playwright/test/cli.js') test --config .\playwright.config.cjs 'waterfall/waterfall.spec.js' 'artist-panel/selection.spec.js' 'waterfall/paging.spec.js' 'waterfall/preview.spec.js' --grep '85 |14 无收藏星标|17 无构图筛选|随 696 证据|664 长图跨屏|47 无最近浏览历史|5 无多图URL导出|699 下载只作用于当前所看图片' --reporter list
```

### S05 收口登记与审核链

| 登记 §0 项 | 实物 |
|---|---|
| M1 | `m1-second-review-r4.md:563` 为 PASS/0。 |
| M2 | `m2-stage1-closeout.md:15` 引 25 条逐行实跑。`m2-second-review-r13.md:319` 原判 FAIL/2，针对当时的结构项。后续收口登记 §4 列明五件整改，登记 §0 引 r13 的是 §2 功能证据。按派单范围沿用 M2 施工收口。 |
| M3 | `m3-plan-second-review-r7.md:1` 方案 PASS/0，`m3-build-second-review-r1.md:1` 施工 PASS/17。 |
| M4 | `m4-build-second-review-r8.md:539` 为 PASS/27，27 为观察。 |
| M5 | `review-m5/B05M5-b751-second-r4.md:83` 为 PASS/0。`review-m5/B05M5-build-first-r43.md:195` 为 PASS/0。`review-m5/B05M5-build-second-r23.md:258` 为 FAIL/2，实读两项均在报告文字与机读赋值，登记按本轮裁定挂账。 |

逐份查 `m6/` 下的报告末行。登记 §5 的实物链相符。一审 r1 FAIL/3 → 整改 → 一审 r2 PASS/0 → 二审 r1 FAIL/3 → 整改 → 一审 r3 PASS/0 → 二审 r2 PASS/0 → 二审 r3 FAIL/2 → 整改 → 一审 r4 PASS/0 → 二审 r4 PASS/0 → 二审 r5 FAIL/1 → 整改 → 一审 r5 PASS/0 → 本轮全量 r6。登记 `:68` 已录一审 r5 实物及结果，`:69` 为本轮占位。

登记 `:23`、`:30`、`:67` 所载 seq 5 的「待依赖」、两个依赖批和四段 ev 概要与 fill 和重导出的表相符。r5 所列两项跨批缺口均已有对应承接。S03 核对各段现行证据。

### S06 越界检查

`node D:/tmp/b05-fp.cjs` 实得 `FILE=671 BYTES=45585 SHA=659db9ad01e56d0952ce01eb4355d43fbeae3492cdbd3a5bedf9ebd6b81b2389`，与 M5 b751 全量收口及 M6 r5 所录候选字节一致。`BYTES` 为指纹清单字节。全树最新写入为 `src/server/similarity/runner.js`，本地时间 2026-11-23 16:02:44。以当天 12:00 为界，19 件写入均在 M5 施工时段。以 16:10 的 M5 收尾核验窗为界，后续写入 0。`git diff --cached --name-only -- src tests` 无输出。

`git status --porcelain=v1 --untracked-files=all` 与现存路径 mtime 对读，仓库工作区含此前开发留下的未提交源码和测试。16:10 后的现存变更路径为交接和里程碑记录、fill、规则表、登记及 m6 报告。Git 状态原件留在临时目录 `git-status.txt`。

模块化四子条在本轮记录层候选上复核。生产代码指纹与已审基线一致，抽核链消费导出接口。`createReveal` 从 `http/routes.js:59` 装配并由 `waterfall/routes.js:79` 调用，测试通过参数注入 spawn。移除本地文件定位，该能力的输出一起失效。`layout-model.js` 的五个输出均供 `WaterfallMasonry.vue:33` 消费，移除可见卡片排版即同时失去列数、列宽、跨度、列位和可见标记。`hotkeys.js` 的默认表、校验、载入／保存、作用域解析均为键位绑定，移除该职责后调用点 `main.js`、`SettingsDialog.vue`、`PanelList.vue`、`PageInput.vue`、`PreviewDialog.vue` 同时失去相应输出。`hotkeys.js:53` 的既有 `current` 在 `ledger/legacy-audit.md:106` 有范围说明，写方为载入和保存，读方为取值与作用域解析。`export-contract.mjs` 临时快照返回 `modules=265 state=0`，以实际代码校核。组合和继承、新状态及 20 KB 检查均无本轮新增阻断。

## §2 缺陷

以下四项按独立的运行缺口计数。现有用例所证明的已交付段仍可作为批次证据。阻断来自对应整行状态或跨批归属与原文不符，涉及最高要求①的第一段条件 ①、③。

### F-01 · seq 20 的下载与原始格式保留段漏记

`ledger/rules.jsonl:20` 的 G-CAND-25 禁止按原图大小临时筛选，并明确要求保留已有浏览、下载和原始格式规则。`fill.json` 的 seq 20 标「已实现」，ev 只指向 `waterfall.spec.js:149` 的大小筛选零命中用例。复跑该例通过。`PreviewDialog.vue:151` 发出下载请求，生产消费方 `WaterfallPage.vue:361` 的执行体为空。正式下载和原始格式分别由 `ledger/rules.jsonl:708`／`:712` 与 `:716`（GM-066）承接，同属 `ledger/SCHEDULE.md:145` 的 @B06-01。seq 20 应保留取消筛选证据，将下载及格式保留段登记为 @B06 依赖。

### F-02 · seq 130 的下载任务直达缺口漏记

`ledger/rules.jsonl:130` 的 G-CAND-137 规定 S04 独立直达，并要求原六项合法入口功能全部保留。下载任务与进度是其中一项，定义见 `ledger/rules.jsonl:108`／`:458`。seq 130 的 ev 指向 `tests/e2e/shell/topbar.spec.js:56`，本轮复跑证实零任务可进 S04 且点击不触发抓取。再点击下载入口，`topbar.spec.js:45` 复跑证实页面只显示 @B06 提示且 URL 不跳转。生产对应 `src/web/shell/TopBar.vue:148`。seq 108、456、458 已登记该依赖，seq 130 同一保留段仍随整行记为「已实现」。保留 S04 证据，将下载直达列为 @B06-01（717）的依赖。

### F-03 · seq 110 的 F13 右侧通知保留段漏记

`ledger/rules.jsonl:110` 的 G-CAND-117 第三段明确要求保留 F13 右侧通知。seq 110 的 ev 指向 `topbar.spec.js:20`，本轮复跑实证单条顶栏、左右区域、按钮顺序及右下角筛选。现行 `src/web/App.vue` 的根模板挂载了顶栏、内容、画师侧栏及模态，缺 F13 右侧通知宿主。`src/web/main.js:51` 明确将通知消费端留给 @B08，`ledger/BATCH_PLAN.csv` 的 1053（G29）及 1103（S10-2）确实归 @B08。seq 128 已登记同一宿主依赖，seq 110 的「已实现」遗漏了该段。应保留工具栏证据，记录 @B08 的 F13 宿主依赖。

### F-04 · seq 464、5 涉及的已核实画师主页快捷跳转未计入依赖

`ledger/rules.jsonl:464` 明写保留来源按钮左键打开真实主页、右键处理及故障状态。`tests/e2e/account-buttons-states.spec.js:97` 本轮通过，实断点击后无持续选中样式以及故障颜色保持。`ArtistRow.vue:48` 实际挂载 `SourceButtons`。`SourceButtons.vue:10` 明写左键待移交，`:15` 的来源按钮无 `href` 与左键跳转处理，`:25` 仅接右键。seq 461／463 已登记同一按钮的 @B12 页面接入，seq 464 仍为「已实现」，遗漏这一保留段。

seq 5 的两个 r5 缺口现已正确归到 @B06、@B07。其新增 ev 另称 `external-links.js` 承载画师主页保留义务。实读该模块的三个构造和动作只处理标签页、平台作品页、作品内容回链。`external-links.test.js:79` 复跑覆盖这三类。`ledger/rules.jsonl:3` 对应的已核实画师来源主页由上述 `SourceButtons.vue` 路径承接，现件缺该跳转。`OtherSourcesPopover.vue:27` 能消费已有主页字段，生产 `src/server` 无 `otherSources` 出料，`tests/e2e/fixtures/m5-env.js:6` 说明该字段由测试并入响应。该组件不足以证实已交付的生产路径。

保留当前视觉及作品外链证据，将 seq 464 改列待依赖，并在 seq 5 的依赖证据补上同一主页缺口。@B12-01 的 830（PF-002）负责主页跳转接入。URL 数据的供应依赖沿用 B03 seq 3／144 的登记，见 `artifacts/B03/fillback-first-review-r8.md:71`。两行共用同一缺口，本轮计一项。

### 复现入口

正向交付段用既有用例复跑。从 S04 同一临时目录执行下列命令，实际 `5 passed (10.2s)`，日志为 `browser-gap-scope.txt`。其中下载入口例明确断言待 @B06，其他四例仅证明各自已交付段。

```powershell
node (Join-Path $repo 'node_modules/@playwright/test/cli.js') test --config .\playwright.config.cjs 'waterfall/waterfall.spec.js' 'shell/topbar.spec.js' 'account-buttons-states.spec.js' --grep '20 无大小筛选|108/110/458/993/995|456 下载与 S04|130/1014 S04|464 无持续选中态' --reporter list
```

从仓库根复验相应运行边界。

```powershell
rg -n 'download\(\) \{\}' src/web/waterfall/WaterfallPage.vue
rg -n '下载任务与进度页尚未建立' src/web/shell/TopBar.vue
rg -n '通知出口|panel-host|modal-host' src/web/main.js src/web/App.vue
rg -n '不渲染为链接|v-for="item in visibleAccounts"|@contextmenu|href|@click' src/web/artist-panel/SourceButtons.vue
rg -n 'G-CAND-25|G-CAND-117|G-CAND-137|G-CAND-485' artifacts/B05/fill.json
```

## §3 观察

- 登记 `m6-stage1-closeout.md:23` 的文字摘要漏列 @B02、@B12，以及五行 ev 中明写的 @B06 依赖。逐行归属和实际计数见 S03。五个空 `depends` 可归并到已有结构化依赖口径，当前 ev 足以追溯归属。
- 同源义务的交叉引用可由主行追查。115 的手动改变勾选回顶由 654／672 登记 @B12，1041 的实际轮次供货由 688／1068 登记 @B06。991—1003、1012、1014 是已有 `decision_ref` 索引。主行依赖以其源行为准，索引证据可在主行整改时一并对齐。
- 登记 `m6-stage1-closeout.md:46` 将 M5 r23 两项写为 S22-1、S23-1。报告 `B05M5-build-second-r23.md:219`、`:221` 记为 S23-1（含 S22-1 残留）、S23-2。
- seq 645 的 `filter.test.js:48` 行号已漂移。现行筛法对照从 `filter.test.js:28` 起，本轮复跑通过。

M6_CLOSEOUT_SECOND_REVIEW_R6: FAIL/4
