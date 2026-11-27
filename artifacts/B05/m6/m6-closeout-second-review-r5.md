# B05 M6 批次收口登记二审 r5（全量终局）

## §0 对象与指纹

审核 B05 第一段收口的三项条件及 153 行规则账。按本次裁定，功能完整、模块化四子条与 20 KB 上限为阻断判据。最高要求 3—5 与记录层微瑕挂账。M1—M5 的审核记录用于验证交付来源。本报告的判定范围为 B05 第一段收口。

| 对象 | 字节 | 实算 SHA-256 |
|---|---:|---|
| `artifacts/B05/m6-stage1-closeout.md` | 6005 | `F12E6AF1A42E76B75E3C14E2C6CED9B831EA7FEC635A1A1541D20744E07D4AD5` |
| `artifacts/B05/fill.json` | 101386 | `37527122FD7FE2F78C8B6430110F84B952125AFCE34F67D2E34D78CD3E2A47F0` |
| `artifacts/B05/rule-table.md` | 176799 | `8F66F7B264B5311F993E1F1F7ED4097379772753ADCC7CBCE7CF57954CCAEC5D` |
| `artifacts/B05/m6/rows-m6-sweep.csv` | 14396 | `2833F7BD5163141E2E8924C9CFF85B3398736825275D4AAE65B7F288FF1EE03E` |

## §1 S01—S06 逐条实测

### S01 · 第一段收口三条件

| 登记 §1 条件 | 本轮判定 |
|---|---|
| ① 交付 seq 有可运行证据 | 未满足。分层复跑见 S04。seq 5 的取消义务有证据，整行「已实现」多覆盖了仍待实现的单图下载和管理备份／导出义务，见 F-01。 |
| ② gate 全绿 | 满足。全量 Node、四校验器及代码体积均符合登记。 |
| ③ 未交付项有归属 | 现列 12 条未实现、33 条待依赖均可定位承接。seq 5 漏列正式依赖及其一项承接批，本项在现行全账上未满足，和条件 ① 同计 F-01。 |

| 亲跑命令 | 实际输出 | 退出码 |
|---|---|---:|
| `node --test --test-timeout=60000` | `tests 1456 / pass 1455 / fail 0 / cancelled 0 / skipped 1`，36915.6834 ms | 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` | 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1214` | 0 |
| `Get-ChildItem src,tests -Recurse -File`，按钩子 11 种后缀及 20000 字节上限筛选 | `CODE_FILES=647 CODE_COUNT=0` | 0 |

全量日志在 `$env:TEMP/r275-b05-m6-sr5-node-12f6fd15e9cb46ddb6cc2a004f712d63.txt`。跳过项为端口环境的「r5 B1 监听不过」用例。直接按 fill 状态分组得 **153 行，106 已实现／33 待依赖／12 未实现／2 不涉及**，与登记及批次表校验的现值一致。

### S02 · 三账一致性

在 `$env:TEMP/r275-b05-m6-sr5-ledger-94df930c4ff6446b9f5f06885a9f9af2` 执行仓库的 `tools/export-batch-table.mjs B05`。临时目录内使用现行 plan、rules、fill，导出结果 153 条已判定、0 未判定。重导出与仓库规则表逐字节相同，SHA-256 同为 §0 所列。该目录内的 `audit.py` 从现件独立解析，得 `TOTAL 153 PLAN 153 TABLE 153 SWEEP 41`，规则 ID 不符、键缺失、计划外键、空 loc／ev 和 `depends` 内 `@B05/Mx` 均为 0。规则表顺序与计划一致。

sweep 的 41 行 seq 唯一，ID 全部吻合。将 CSV 的 `test`、`note` 按回填规则合并为 ev 后，33 行和 fill 同值，654 仅变更 ev，47／653／664／669／672／674／1073 变更 ev、status、depends。逐项与后续整改链对应。85、688、696 在历史 sweep 之外另行更正。CSV 的历史计数为 32 已实现、9 未实现。124、125 分别核对 G-CAND-131、132。两条都界定旧版外壳或旧源码交接范围，本新建工程的 B05 运行面无该两项交付。

### S03 · 未交付义务归属

12 条「未实现」逐行对读 `ledger/rules.jsonl`、fill ev、`ledger/SCHEDULE.md` 承接范围。

| seq | 现有缺口 | 承接 |
|---|---|---|
| 652 | GM-053 下载成功后立即更新单图角标，当前只有已下载及在盘事实的读面 | @B06-01，717／736 的下载回执与逐图状态，验角标即时变更及不强制重算全流 |
| 653 | GM-071 的模式切换和第 1 页已有证据，缺非零滚动位置触发回顶的独立断言 | @B12-02，950／951 的视图和筛选回扫 |
| 654 | GM-081 的手动勾选成功到瀑布流重建并回顶缺接线 | @B12-02，951 接勾选及瀑布流回顶断言 |
| 655 | GM-083 的卡片清晰封面缺供货，现有背景样式可见 | @B06-04，740／741／744／747 的封面缓存、占位和虚拟渲染 |
| 657 | GM-118 的新版本专用标记代码中缺席，缺实际卡片负向断言 | @B12-02，950 的卡片验收 |
| 662 | GM-191 既有多选有证，缺复杂全选控件的负向断言 | @B12-01，918／PF-090 的原版多选回扫 |
| 669 | GM-224 的搜索使用列表读面，缺前后勾选 ID 及瀑布流作品集合断言 | @B12-02，951 的筛选回扫 |
| 670 | GM-244 保留画师、DPY 和下载状态筛选，应用内作品标签筛选缺席，缺页面负向断言 | @B12-01 的 892／PF-064 与 @B12-02 的 951，验站外标签链接和应用内筛选的边界 |
| 671 | GM-245 的混合展示与来源优先级已证，缺 P/Y/D 单筛入口的负向断言 | @B12-01，917／PF-089，回扫入口并复查混合展示 |
| 672 | GM-250 普通后台保位与整轮重排例外已证，手动画师勾选回顶与 654 同一缺口 | @B12-02，951，与 654 共用一次接线和验收 |
| 673 | GM-298 各页独立显示及定位已证，缺逐页下载执行 | @B06-01，708 的明确下载与 736 的逐图状态 |
| 1034 | G06 各页显示、独立状态、页序和保存不新增作品已登记，缺逐页真实保存执行 | @B06-01，708／736，验保存与作品入流分别生效 |

33 条待依赖按结构化字段分组为 @B06 19、@B06＋@B08 3、@B08 3、@B12 2、@B02 1、空值 5。空值行 695／699／704／705／706 的 ev 逐条指向 @B06，依次为封面动画排除、下载落盘、缓存复用、在途共享与完成保存。实际承接也载于 `artifacts/B05/m4-build-second-review-r8.md:404`。全账借此复核了归属可追溯性，以下对 10 行实质抽查。

| seq | 已证范围与待接入能力 |
|---|---|
| 47、674、752 | 47 的浏览历史限制与位置段有证，674 的正常排序与不置顶由定向 Node 复跑确认，752 已接右键确认端点。`src/server/main.js:210` 向 `src/server/wiring/dpy.js:10` 所构造编排传空供方，`src/server/dpy/computation.js:80` 在计算与写入前抛 503。亲跑 `752-route-provider-unavailable.test.js` 断言 503 及四表零写，`761-all-accounts-complete.test.js` 亲跑全账号成功才写，以及缺一账号时部分失败。实际供方归 @B06，`ledger/SCHEDULE.md:267`。 |
| 664、1073 | 当前可见窗口渲染、筛选偏好和位置锚点按各自行证据成立。664 长图用例亲跑证实进入图内时卡片仍渲染。真实网络封面与 DOM 渲染分层仍需 @B06-04 的封面执行和缓存，`ledger/SCHEDULE.md:148`。 |
| 683、688、1068 | 首屏驱动与完成重排的实现可注入测试。生产 `src/server/main.js:233` 传 `coverProvider: null`，`src/server/wiring/similarity.js:31` 仅在供方存在时构造执行链，亲跑 `683-runner-null.test.js` 验驱动不产生轮次。@B06-04 承接封面。688／1068 的完成事实由 `src/web/waterfall/similarity-session.js:203` 交通知回调，生产的 `src/web/main.js:51` 将其留给 @B08，当前装配没有该回调。 |
| 1041 | 已交付的是完成事实去重、视图应用。右栏呈现仍归 @B08-01，实际轮次的 @B06 封面供货由同源 688／1068 明列。该行保留待依赖状态，交叉引用见观察。 |
| 642 | 展示来源时间读取可核 `src/server/waterfall/sort-key.js:24`。Y/D 及已有来源回填已有证据，Pixiv 页实际上传时间供给缺口已点名 @B02 的 604／609。 |

### S04 · 已实现义务分层抽核

以下 12 条按规则原文分段，对照 loc 与现行断言。本轮定向 Node 59／59，浏览器两次分别为 12／12（21.6 s）与 2／2（5.7 s）。浏览器使用 2026-11-22 17:41:18 的现有 `dist/web/index.html` 所属产物，后端用现行源码及临时数据库。前端路径另与现行源码和 Node 断言相互核对。

| seq／层 | 义务、落点与本轮实际断言 |
|---|---|
| 5／M6 补判 | G-CAND-05 的批量 URL 导出取消由 `tests/e2e/waterfall/waterfall.spec.js:107` 的入口缺席断言承载，复跑绿。保留的单图下载与管理备份段复核见 F-01。 |
| 14、17／M2 | G-CAND-18 的收藏及星标入口缺席由 `waterfall.spec.js:121` 断言。G-CAND-22 的构图筛选缺席由 `:131` 断言，保留自然比例与既有筛法由 `layout-model.test.js:10`、`filter.test.js:28` 承载。实读 `CardActions.vue` 卡片动作及 `WaterfallPage.vue` 的筛选入口。 |
| 85／一审补证 | G-CAND-91 的自定义键位、适用列表选择及瀑布流单图边界分别核实。`src/web/main.js:44` 初始化，`SettingsDialog.vue:56` 和 `PanelList.vue:72` 消费键位接口。`selection.spec.js:62` 起七条浏览器用例覆盖视口外全选、双向范围选、单选切换、失败保持、改键与启动竞态、瀑布流无批量写入。定向单测另断键位冲突和列表范围。 |
| 645／M6 补判 | GM-026 的删除事实保留及可辨识状态由 `view.test.js:199`、`waterfall-model.test.js:33` 验证。筛法用例实断在盘与删除态的不同结果。实际投影见 `waterfall-model.js:78`。 |
| 647／M6 补判 | GM-030 的同 PID 页序、分卡与簇优先分别由 `sort-key.test.js:42`、`view.test.js:69` 实断。生产排序键见 `sort-key.js:45`。 |
| 648、651／M6 补判 | GM-043 恢复严格模式、GM-052 恢复到同一作品附近。经 `prefs.js` 取值及 `view.js:52` 锚点路径，`prefs-restart.test.js:13` 和 `:92` 实断重开库偏好与持久锚点。 |
| 650／M6 补判 | GM-051 仅对普通更新保位并给整轮重排例外。`view.js:52` 和 `WaterfallPage.vue:308` 对应两个路径，`view.test.js:212` 断普通更新锚点，`688-completion-refresh-race.test.js:127` 断完成后无锚重取并只回顶一次。 |
| 656／M6 补判 | GM-115 的固有比例由 `WaterfallMasonry.vue:75` 消费 `layout-model.js:33`。定向实跑断言卡高／卡宽相对真实尺寸比的跨度误差不超过 1 px。 |
| 668／M6 补判 | GM-217 的来源／ID 展示和既有下载角标由 `WaterfallCard.vue:12` 及 `:13` 渲染。`668-display-source-authority.test.js:39` 断来源是排序层权威事实，`waterfall-model.test.js:33` 验显示文本与角标。 |
| 696／二审补证 | GM-114 的下载原图定位沿 `CardActions.vue:14`、`WaterfallPage.vue:337`、`routes.js:71`、`reveal.js:23`。浏览器用例 `waterfall.spec.js:202` 复跑，实断调用恰一次、`explorer`、`/select,` 和原图路径。定向 `routes.test.js:35` 另验成功、未下载和无效 ID。浏览器用例使用注入 spawn 桩。 |

定向 Node 复现命令如下。

```powershell
$files = @(
  'tests/unit/web/hotkeys.test.js', 'tests/unit/web/panel-selection.test.js',
  'tests/unit/waterfall/filter.test.js', 'tests/unit/waterfall/layout-model.test.js',
  'tests/unit/waterfall/waterfall-model.test.js', 'tests/integration/waterfall/view.test.js',
  'tests/integration/waterfall/prefs-restart.test.js', 'tests/integration/waterfall/routes.test.js',
  'tests/unit/web/688-completion-refresh-race.test.js', 'tests/unit/waterfall/668-display-source-authority.test.js',
  'tests/unit/waterfall/sort-key.test.js', 'tests/integration/dpy/752-route-provider-unavailable.test.js',
  'tests/unit/similarity/683-runner-null.test.js', 'tests/unit/similarity/688-order-change.test.js',
  'tests/unit/dpy/761-all-accounts-complete.test.js'
)
node --test --test-timeout=60000 @files
```

浏览器从 `$env:TEMP/r275-b05-m6-sr5-e2e-5666b269cebe4129abd7f0e19658eff0` 启动 Playwright，用该目录的 `playwright.config.cjs`、仓库 `node_modules/@playwright/test/cli.js`。12 条运行的文件为 `waterfall/waterfall.spec.js`、`artist-panel/selection.spec.js`、`waterfall/paging.spec.js`，grep 为 `85 |14 无收藏星标|17 无构图筛选|随 696 证据|664 长图跨屏|47 无最近浏览历史`。截图和输出位于同一临时目录。

### S05 · 登记与审核链

| 登记 §0 | 实物复核 |
|---|---|
| M1 | `m1-second-review-r4.md:563` 为 PASS/0。 |
| M2 | `m2-stage1-closeout.md:11` 记录三项核对。登记所引 `m2-second-review-r13.md` §2 是 25 seq 的逐行实跑，报告原判 FAIL/2，原因见其第 319 行的历史第 4 项。 |
| M3 | `m3-plan-second-review-r7.md:1` 方案 PASS/0，`m3-build-second-review-r1.md:1` 施工 PASS/17，与 `m3-closeout.md:16` 对应。 |
| M4 | `m4-build-second-review-r8.md:539` 终局 PASS/27，27 为观察项，与 `m4-closeout.md:3` 对应。 |
| M5 | `review-m5/B05M5-b751-second-r4.md:83` PASS/0。b683 的一审 r43 为 PASS/0，二审 r23 为 FAIL/2，后者两项按本次裁定挂账，编号差异见观察。 |

逐份读末行，登记 §5 的实物链相符。一审 r1 FAIL/3 → 整改 r1 → 一审 r2 PASS/0 → 二审 r1 FAIL/3 → 整改 r2 → 一审 r3 PASS/0 → 二审 r2 PASS/0 → 二审 r3 FAIL/2 → 整改 r3 → 一审 r4 PASS/0 → 二审 r4 PASS/0 → 本 r5。整改所列序号和 S02 的差异集合相符。第 64、65 行已补实际报告及 PASS/0，现行「待派」仅见本轮占位行第 66 行。

### S06 · 写入范围与模块化

`node D:/tmp/b05-fp.cjs` 实得 `FILE=671 BYTES=45585 SHA=659db9ad01e56d0952ce01eb4355d43fbeae3492cdbd3a5bedf9ebd6b81b2389`，与 M5 b751 完成时及 M6 r3／r4 指纹一致。逐件查看 `src/**`、`tests/**`，最晚写入为 `src/server/similarity/runner.js` 2026-11-23 16:02:44。自 12:00 有 19 个 M5 路径触点，自 16:10（M5 候选完成、M6 开始前）为 0。Git 暂存源码和用例路径 0。Git 变更路径与 mtime 交叉核验，16:10 起的 22 个现存路径全为记录，M6 起为填账、规则表、登记及 `m6/` 的扫尾和审核报告。完整列表留在 S02 临时目录的 `source-scope.txt`。

抽核义务经定位、快捷键、卡片布局的导出接口。生产调用点为 `src/server/http/routes.js:59` 的路径服务注入、`:66` 的预览读盘、`src/server/waterfall/routes.js:79` 的定位、`SettingsDialog.vue:56` 读存绑定，以及 `main.js`、`PanelList.vue`、`PageInput.vue`、`PreviewDialog.vue` 的公开初始化／解析接口。布局五个导出由 `WaterfallMasonry.vue:33` 消费。去掉本地原图路径解析，定位与预览读盘失去本地路径输入。去掉键位绑定，则默认表、冲突校验、持久化及按作用域解析都失效。去掉可见卡片排版，则列数、列宽、比例跨度、列位和可见标记一并失效。定位经 `createReveal({ libraryRoot, spawn })` 组合，候选指纹验证本轮无新的接口、继承或状态持有者。领域层由定向 Node 测试独立执行。

临时归属快照实得 `modules=265 seq=34/30 missing=2 state=0`，缺号为 124／125，用快照定位、以代码核实。既有 `hotkeys.js:53` 的 `current` 由 load／save 写、get／resolve 读，历史范围登记见 `ledger/legacy-audit.md:106`。代码体积与 S01 一致。

## §2 缺陷

### F-01 · seq 5 的跨批保留义务随取消段误记为已实现

`ledger/rules.jsonl:5` 的 G-CAND-05 除取消多图 URL 清单及批量下载外，还明列保留 GM-054 的单张点击下载，以及 GM-150／GM-246 的管理资料备份与导出。`artifacts/B05/rule-table.md:14` 和现行 fill 都标「已实现」，其 `depends` 为空。ev 只报告取消段闭合及单图入口，已承认执行体归 @B06，尚未登记原文明列的 @B07 承接。

`waterfall.spec.js:107` 亲跑断言多图导出／批量下载入口零命中。`preview.spec.js:179` 亲跑打开下载档位 3，断言档位回执、预览页序不变并保持打开。该用例承载入口及交互状态。`PreviewDialog.vue:151` 发出请求载荷后在 `:154` 显示「执行未接入（@B06）」，`WaterfallPage.vue:69` 的事件消费最终落在 `:361` 的空 `download() {}`，所以当前执行链没有产生单图下载产物。

从 S04 的临时 Playwright 目录复跑以下命令，实际输出 `2 passed (5.7s)`，exit 0。

```powershell
$repo = 'D:/program files/tools/codeg-YDP'
node (Join-Path $repo 'node_modules/@playwright/test/cli.js') test --config .\playwright.config.cjs 'waterfall/waterfall.spec.js' 'waterfall/preview.spec.js' --grep '5 无多图URL导出|699 下载只作用于当前所看图片' --reporter list
```

在仓库根目录定位现行执行边界，`rg -n 'download\(\) \{\}|执行未接入' src/web/waterfall/WaterfallPage.vue src/web/waterfall/PreviewDialog.vue` 命中上述 `:361` 与 `:154` 两处。正式单图下载、落盘归 B06-01（seq 708、712），管理资料备份和导出归 B07-01（seq 762、779）。直接对照 `ledger/SCHEDULE.md:145`、`:169` 及对应 seq 原文。

依 `ledger/BATCH_PLAN.md:210`、`:216` 的分段口径，整行应列「待依赖」，保留已证的取消段，结构化登记 `@B06`（单图下载）及 `@B07`（管理备份／导出）。该行一处账目判定影响 S01①③，合计一个阻断。仅修这一行时状态计数相应为 105／34／12／2。

## §3 观察

- **O-01 依赖汇总。** `m6-stage1-closeout.md:23` 的行数正确，@B06／@B08 概括漏列 @B02、@B12 以及已有实际承接的五个空值，实算见 S03。
- **O-02 同源义务的交叉引用。** seq 115 的主动勾选回顶接线与 654／672 共用 @B12。1041 的实际轮次供货与 688／1068 共用 @B06，右栏呈现仍由 @B08 承接。两处底层承接已在账，可从同源行定位。
- **O-03 历史结果编号。** `m6-stage1-closeout.md:46` 写 S22-1、S23-1，原报告 `review-m5/B05M5-build-second-r23.md:219`、`:221` 对应 S23-1（含 S22-1 残留）和 S23-2。
- **O-04 证据行号。** 645 引用的 `tests/unit/waterfall/filter.test.js:48` 已漂移，筛法负向与正向对照在 `:28`，删除事实与显示仍由 S04 所列集成及单测承载。
- **O-05 DPY 范围。** 1069 的 RUN-03 核正常排序与标记职责隔离。其标记独立证据是 `752-scroll-never-marks.test.js:7` 的唯一写入口及视图零写边界。逐账号实际更新的承接见 674／752 的 @B06 记录。

M6_CLOSEOUT_SECOND_REVIEW_R5: FAIL/1
