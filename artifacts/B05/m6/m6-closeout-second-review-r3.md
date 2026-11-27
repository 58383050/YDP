# B05 M6 批次收口登记二审 r3（全量终局）

## §0 对象与指纹

全量重判 153 行账目及第一段收口三条件。阻断面为功能完整、模块化四子条及 20 KB。沿 2026-11-23 放宽裁定处理其他观察。M1—M5 审核链核真实性及证据归属。

| 对象 | 字节 | 实算 SHA-256 |
|---|---:|---|
| `artifacts/B05/m6-stage1-closeout.md` | 5421 | `CAB1B06097618AE79B91B4743E241DD809636667A2B415EC52CF0E39D2754E65` |
| `artifacts/B05/fill.json` | 100858 | `C0A43D749DBC5B8CD7CC6512A12C404737233F4453D0F6201A5E254C50F34E44` |
| `artifacts/B05/rule-table.md` | 176416 | `4D05BC040145CE38222152E607240F29B32524FA8195EBD4D1FFDDB930D892FD` |
| `artifacts/B05/m6/rows-m6-sweep.csv` | 14396 | `2833F7BD5163141E2E8924C9CFF85B3398736825275D4AAE65B7F288FF1EE03E` |

## §1 S01—S06 实测

### S01 第一段收口三条件

| 条件 | 实测与判定 |
|---|---|
| ① 每条已交付义务有运行证据 | 153 行有状态和 loc／ev。109 条标为已实现。分层实跑大部分证据成立，但 47 与 674 所保留的 DPY 写入／计算，以及 688 所要求的实际轮次和提醒仍有跨批缺段。整行「已实现」有误，见 §2。 |
| ② gate 全绿 | 全量复跑 1456 tests、1455 pass、0 fail、1 skip，退出 0。四校验器退出 0，代码超 20 KB 为 0。首跑的 172 失败及复跑见下。 |
| ③ 未交付义务有归属 | 账上 12 条未实现及 30 条待依赖均可核到实际去向，见 S03。S01① 新发现的义务遗漏还未反映到现行状态和依赖，须随 §2 更正。 |

| 亲跑命令 | 实际结果 |
|---|---|
| `node --test --test-timeout=60000` | 同候选全量复跑 `tests 1456 / pass 1455 / fail 0 / cancelled 0 / skipped 1`，用时 39993.5671 ms，exit 0。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，exit 0。校验器计数与独立统计相符。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1214`，exit 0。 |
| `Get-ChildItem src,tests -Recurse -File` 后按钩子 11 后缀和 `Length -gt 20000` 统计 | 671 文件，`CODE_COUNT=0`。通扫另见词表 JSON 两份，`pinyin-table.json` 266981 B、`tag-cn.json` 388749 B。 |

首跑原命令退出 1，`tests/integration/account-health/runner-core.test.js:192` 的 172 断言为 `'open' !== 'resolved'`。同一候选原命令复跑通过，单独复跑 `node --test --test-timeout=60000 tests/integration/account-health/runner-core.test.js` 为 13/13，172 显式通过。过程中无源码、夹具或测试参数改动。记录首跑波动，gate 以同候选成功的全量复跑为准。

### S02 三账一致性

在 `$env:TEMP/r275-b05-m6-sr3-ledger-8c1868deb97348bfa24a5777ee088024` 镜像 `BATCH_PLAN.json`、`rules.jsonl`、`fill.json`，运行原导出器 `node <仓库>/tools/export-batch-table.mjs B05`。输出 153 条、153 已判定、0 未判定，生成表与仓库表字节相等，SHA-256 同为 §0 的 `4D05BC04…892FD`。Python 解析 fill、计划、规则账、导出表和 CSV，得到 `TOTAL=153 EXPECTED=153 TABLE=153 SWEEP=41 SWEEP_UNIQUE=41`，多键、缺键、规则 ID 不符、空 loc／ev 均为 0。全账直接计数为 **109 已实现／30 待依赖／12 未实现／2 不涉及**，`depends` 内 `@B05/Mx` 为 0。

比对 sweep 时将 CSV `test` 与 `note` 按回填脚本拼成 ev。41 行中 35 行 loc、ev、status、depends 全同，654 只有 ev 有差异，653／664／669／672／1073 的 ev、status、depends 有差异。85、696 不在 sweep 41 行内，属于后续专项更正。CSV 的历史计数 32 已实现／9 未实现；上述差异与两轮整改一致。124、125 的两条不涉及回至 G-CAND-131／132 的实施范围裁决，属于旧外壳和交接范围，保持此判。

### S03 归属与实际承接面

将 12 个「未实现」逐条与原文、ev、排期能力面对应。B12 项按欠账或补证登记，B06 项按下载或封面欠账登记。

| seq | 现有缺口和实际承接面 |
|---|---|
| 652 | GM-053 缺下载成功 → 单图角标即时更新。B06-01 的 717 下载状态回执、736 单图已下载态承接。验角标变化及无整流强制重算。 |
| 655 | GM-083 当前卡面仅样式背景，清晰封面未接。B06-04 的 740／741／744／747 承接占位、缓存、虚拟化外观和封面取图。 |
| 673 | GM-298 一页一卡及页级定位已证，缺每页独立下载执行。B06-01 的 708 明确下载、736 单图状态承接。 |
| 1034 | G06 的单页展示、页序、独立状态及保存不新增作品证据已在案，缺单页原图正式保存。B06-01 继续沿 708／736 并验证保存不新增作品。 |
| 653 | GM-071 有模式切换和回顶接线，缺从非零 `scrollY` 切换后回顶的独立证据。B12-02 的 950／951 瀑布流和筛选回扫补证。 |
| 654 | GM-081 缺勾选成功 → 重建视图 → 顶部。ev 已明定 B12-02 画师选择面补接线和义务断言，恢复义务有明确责任与结果。 |
| 657 | GM-118 不增添新版本专用标记。既有卡片实现已缺席该标记，B12-02 的 950 卡片验收补真实负向断言。 |
| 662 | GM-191 旧多选有 85 证据，缺复杂全选控件的负向检查。B12-01 的 918／PF-090 直接引用 Q191。 |
| 669 | GM-224 搜索只筛选画师列表。B12-02 的 951 补对比搜索前后的勾选集合和瀑布流作品集合。 |
| 670 | GM-244 缺应用内作品标签筛选的负向检查，B12-01 的 892／PF-064 与 951 筛选能力面区分详情站外标签链接与程序内过滤。 |
| 671 | GM-245 缺 P/Y/D 单筛入口的负向检查，B12-01 的 917／PF-089 明引 Q245，并复核现有混合展示。 |
| 672 | GM-250 普通后台保位与整轮例外已有证据。手动画师勾选回顶义务与 654 同源，B12-02 同一次补接线和验收覆盖。 |

全量待依赖 30 行的结构化字段分布是 @B06 17、@B06＋@B08 2、@B08 3、@B12 2、@B02 1、空 5。空值行 695／699／704／705／706 的 ev 与 `m4-build-second-review-r8.md:404` 均明确为 @B06 封面动画门、下载执行、缓存复用、在途共享以及完成保存。实质归属已在案，字段与登记的统计写法列观察。

实际承接抽查 9 行。664、1073 的封面与 DOM 独立供货落 B06-04；752 的 503 零写及 `ledger/SCHEDULE.md:267` 指向 B06 逐账号提供方；683 的首屏入口和 684 的部分／完成事实已能注入测试，实际封面和 684 的通知分别由 B06、B08 接；1041 的接收去重及回顶证据存在，通知呈现归 B08；1068 分列 B06 封面执行与 B08 右栏呈现，并附已完成的两类重排误报反证；695 的预览动画排除与 B06 普通封面检查分工明确；704 的预览缓存已有复用测试，正式下载通道仍归 B06。115 的同源缺项及其它枚举见观察。

### S04 已实现行分层抽核

以下按 `ledger/rules.jsonl` 原文分段，在现行 loc 和用例中核断言。Node 定向命令 50/50，另有依赖反证 9/9。浏览器从 `$env:TEMP` 运行，11/11 加 47 单例 1/1。现存 `dist/web/index.html` 时间为 2026-11-22 17:41:18，浏览器取用现存包，进程内服务用现行源码和临时库。当前前端落点以源码实读及 Node 断言相互核对。

| seq／义务 | 读面和实际通过的断言 |
|---|---|
| 14、17／M2 负向范围 | `CardActions.vue` 与 `WaterfallPage.vue` 核卡片和筛选入口。`waterfall.spec.js:121` 枚举无收藏及星标，`:131` 验无横竖／比例筛选。固有比例另有 656 断言，既有下载及黑名单筛法由 `filter.test.js` 持证。 |
| 47／历史、位置与 DPY | `waterfall.spec.js:197` 单跑通过，证明无独立浏览历史。`prefs-restart.test.js:92` 验位置锚点保存。GM-040 正向义务的反证见 F-01。 |
| 85／M3 与 M6 补证 | `src/web/main.js:44` 启动绑定，`SettingsDialog.vue:95` 消费设置，`PreviewDialog.vue:173` 消费预览作用域；`selection.spec.js:62` 起 7 条实跑，涵盖视口外 Ctrl+A、双向 Shift、Ctrl、写回失败、改键持久和瀑布流无批量写入。`hotkeys.test.js` 及 `panel-selection.test.js` 另核冲突与列表选择。 |
| 645／M6 补判 | `view.test.js:199` 实际检查已删除事实仍在库及 `present`，`waterfall-model.test.js:33` 实际检查「图片已删除」可辨状态，`filter.test.js:28` 对比两筛法的已删项与在盘项。 |
| 647／M6 补判 | `src/server/waterfall/sort-key.js` 保留页序键，`sort-key.test.js:42` 核同 PID 的 p0／p1 连续和簇优先，`view.test.js:69` 用一真实作品的两页断言输出两张卡。 |
| 648、651／恢复 | `prefs.js` 白名单和 `WaterfallPage.vue` 启动锚点路径已接。`prefs-restart.test.js:13` 复开数据库仍取严格模式，`:92` 复核持久位置锚，`view.test.js:212` 构造锚点跨页并断言保持同一作品。 |
| 650／普通保位与完成例外 | `view.js:52` 的锚点路径与 `WaterfallPage.vue:308` 的完成路径分别核。`view.test.js:212` 的普通更新保持锚点，`688-completion-refresh-race.test.js:127` 的完成路径无锚重取，仅回顶一次。 |
| 656／M6 补判 | `WaterfallMasonry.vue` 消费 `layout-model.js:33` 的固有图比，`layout-model.test.js:10` 按实际宽高比较，误差上限 1 px。 |
| 668／M6 补判 | `WaterfallCard.vue:11` 至 `:14` 展示来源文本与既有下载角标，无额外平台角标。`668-display-source-authority.test.js:39` 验视图用排序层权威来源，`waterfall-model.test.js:33` 验来源文本。 |
| 674／正常排序与 DPY | `sort-key.js` 的普通排序和 `sort-key.test.js:57`、`:117` 均支持补回和漏抓不置顶。实际 DPY 更新与成功失败门槛仍受同一个 B06 约束，见 F-01。 |
| 696／二审整改 | `CardActions.vue:14` 到 `WaterfallPage.vue:337`，再到 `/api/waterfall/reveal` 和 `reveal.js:23`。`waterfall.spec.js:202` 重新跑绿，`:209` 至 `:212` 验调用恰一次及 `explorer`、`/select,`、目标原图路径。`routes.test.js:35` 同轮实跑成功、缺原图拒绝和无效 ID。 |

定向 Node 50/50 的复现命令。

```powershell
$files = @('tests/unit/web/hotkeys.test.js','tests/unit/web/panel-selection.test.js',
 'tests/unit/waterfall/filter.test.js','tests/unit/waterfall/layout-model.test.js',
 'tests/unit/waterfall/waterfall-model.test.js','tests/integration/waterfall/view.test.js',
 'tests/integration/waterfall/prefs-restart.test.js','tests/integration/waterfall/routes.test.js',
 'tests/unit/web/688-completion-refresh-race.test.js','tests/unit/waterfall/668-display-source-authority.test.js',
 'tests/unit/waterfall/sort-key.test.js')
node --test --test-timeout=60000 @files
```

浏览器运行目录 `D:/tmp/r275-b05-m6-sr3-e2e-27fc7e4632b34296af5e37cb1ca76442`，临时配置指向原测试目录及 temp 输出，由相应用例夹具提供本机服务。用原 Playwright CLI 指定该配置，文件为 `waterfall/waterfall.spec.js`、`artist-panel/selection.spec.js`、`waterfall/paging.spec.js`，grep 为 `85 |14 无收藏星标|17 无构图筛选|随 696 证据|664 长图跨屏`，输出 `11 passed (22.2s)`，exit 0。另单跑 waterfall spec 的 `47 无最近浏览历史`，输出 `1 passed (5.5s)`，exit 0。截图和测试产物在临时目录。

### S05 登记与审核链

| 登记项 | 实物 |
|---|---|
| M1 | `m1-second-review-r4.md` 明示 `SECOND_REVIEW: PASS/0`。 |
| M2 | `m2-stage1-closeout.md` 第一段三项有记录。被引用的 `m2-second-review-r13.md` 实为 `SECOND_REVIEW_FULL: FAIL/2`，登记援用的是其逐行实跑并按本次裁定处理第 4 项。 |
| M3 | `m3-plan-second-review-r7.md:1` 为方案 PASS/0，`m3-build-second-review-r1.md:1` 为施工 PASS/17，和 `m3-closeout.md` 相符。 |
| M4 | `m4-closeout.md:3` 和 `m4-build-second-review-r8.md` 为二审全量 PASS/27，其中 27 为非阻断观察。 |
| M5 | b751 全量 r4 PASS/0；b683 一审 r43 PASS/0，二审 r23 实为 FAIL/2，两条在本次裁定以记录层挂账处理，编号偏差见观察。 |

本登记实物链为一审 r1 `FAIL/3` → 整改 r1 三行 → 一审 r2 `PASS/0` → 二审 r1 `FAIL/3` → 整改 r2 五行 → 一审 r3 `PASS/0` → 二审增量 r2 `PASS/0` → 本全量。两份整改脚本的明确写点与 S02 核出的字段差异吻合。`m6-stage1-closeout.md:60` 的一审 r3「待派」尚未改，`:61` 的二审 r2 也仍待派，实际报告均存在，列观察。

### S06 写入范围与模块化

`node D:/tmp/b05-fp.cjs` 得 `FILE=671 BYTES=45585 SHA=659db9ad01e56d0952ce01eb4355d43fbeae3492cdbd3a5bedf9ebd6b81b2389`，与 M5 b751 全量终局及 M6 r1 的源树精确一致。最晚源码或用例 mtime 为 2026-11-23 16:02:44。按当日 12:00 起计有 19 个 M5 施工、变异或恢复触点，16:10 以后与 M6 开始后均为 0。`git diff --cached --name-only -- src tests` 为空。源码及用例基线有 64 修改、1 删除、430 未跟踪，本轮无新增差异，证据、临时镜像和截图均未写上述树。

将 Git 工作树修改文件、未跟踪文件与 mtime 交叉核对，16:10 后的 19 个现存路径全部为记录。17:28 起的 M6 记录为 `fill.json`、`rule-table.md`、收口登记及 `m6/` 扫尾和审核文件。此前为 M5 审核、证据、台账和交接记录。

功能抽查所触模块以 `createReveal({ libraryRoot, spawn })` 和公开快捷键、布局函数为消费面。移除资源管理器定位时 reveal 能力与两处定位调用同失，移除快捷键时配置校验、存取和作用域解析同失，布局的比例、列位与可见窗口同为卡片排版的派生输出。未改变依赖方向、继承或状态职责。`hotkeys.js:53` 是历史模块状态，M3 登记和 `ledger/legacy-audit.md:106` 的范围处理仍成立。各代码文件体积复扫通过。

## §2 缺陷

### F-01 · seq 47／674 的 DPY 保留义务漏记 @B06

`rule-table.md:32`、`:99` 两行均为「已实现」，`fill.json` 两行均无 `depends`。`ledger/rules.jsonl:47`（G-CAND-52）明列保留 GM-040 的 DPY 历史标记。`:674`（GM-323）明列保留标记点独立更新及成功失败规则，同时取消按来源置顶。无独立历史、位置恢复及不置顶的现有证据均成立。47 的 ev 同时声称 DPY 标记链已实测，但列出的三个用例均止于浏览历史或位置恢复。

生产右键经 `CardContextMenu.vue:18`、`WaterfallPage.vue:333` 和 `src/server/dpy/routes.js:13–18` 到达 `mark`。`src/server/main.js:210` 装配 `accountBoundaryOf: null`，`src/server/dpy/computation.js:80` 在任何计算或落账前返回 503。`752-route-provider-unavailable.test.js:39–46` 实断 503、错误码 `dpy_account_provider_unavailable`，计算、目标、账号结果、marker 四表均为零。`761-all-accounts-complete.test.js` 注入账号供方后两条分别验证全成功才写 marker、缺一成功时只留部分结果，确认已交付的编排行为。GM-040 自身（seq 752）已列待依赖。依 `ledger/BATCH_PLAN.md:217`，保留型义务的跨批载体仍须登记。两行共享同一生产供方，合计一个阻断。按 `ledger/SCHEDULE.md:267` 的 `DPY-ACCOUNT-PROVIDER-01` 将两行改列「待依赖」并登记 `@B06`，保留已交付段的证据，补明供方就位后的验收点。

### F-02 · seq 688 的实际轮次与重排提示漏记 @B06、@B08

`rule-table.md:113` 和 `fill.json` 的 688 行均为「已实现」，无 `depends`。GM-319（`ledger/rules.jsonl:688`）要求整轮持续计算保存，整轮真正完成才统一重排，且确实重排才提示。`688-order-change.test.js:58–104` 给 runner 供候选后验证真换序的 `reordered=true` 和两类未换序的 `false`，事实与存储同源。S04 所跑的 `688-completion-refresh-race.test.js` 验证前端收到完成事实后的回顶路径。

`src/server/main.js:233` 注入 `coverProvider: null`，`src/server/wiring/similarity.js:28–36` 此时不创建执行链。实际重跑的 `683-runner-null.test.js:17–36` 经生产装配函数驱动后断言没有轮次事实。`src/web/waterfall/similarity-session.js:203` 只有注入 `notify` 才能呈现通知，生产 `src/web/main.js:51–59` 明确归 B08 且当前未注入。688 的轮次、重排与消费证据保留，整行应同 1068 标为「待依赖」，分别登记 `@B06` 封面供货和 `@B08` 通知呈现。该判断核对本轮账目所报的功能状态与实际运行边界。

两项反证的复现命令及实际输出如下。

```powershell
node --test --test-timeout=60000 tests/integration/dpy/752-route-provider-unavailable.test.js tests/unit/similarity/683-runner-null.test.js tests/unit/similarity/688-order-change.test.js tests/unit/dpy/761-all-accounts-complete.test.js
```

实测 `tests 9 / pass 9 / fail 0 / skipped 0`，exit 0。两项缺陷合计涉及三条记录。若仅按上述三行更正，全账计数应为 106／33／12／2，现件实算仍为 109／30／12／2。

## §3 观察

- **O-01 审核链栏位滞后。** `m6-stage1-closeout.md:60–61` 仍写「待派」。一审 r3 和二审增量 r2 已各有 `PASS/0` 实物。下一次回填登记时补上两行和当前全量结果，批次状态继续为 `PENDING`。
- **O-02 归属统计表述。** 登记 `m6-stage1-closeout.md:23` 将 30 条待依赖归为 @B06／@B08。实算另有两行 @B12、一行 @B02，以及五行通过 ev 和 M4 审核登记 @B06 的结构化空值。建议按 S03 分布更正汇总，并补齐五行 `depends`，保留原证据。五行的实际归属已具备。
- **O-03 seq 115 的同源回顶交叉引用。** `rule-table.md:47` 的冻结视图依赖只记 @B06 下载即时状态。主动勾选回顶段与 654／672 共用已有的 @B12 补接线和验收归属。建议在 115 的 ev 点名这两条及 B12 承接点，便于从任一义务查到同一去向。
- **O-04 历史审核编号。** 登记 `m6-stage1-closeout.md:46` 写 S22-1、S23-1。`review-m5/B05M5-build-second-r23.md:219`、`:221` 原编号为 S23-1（承接 S22-1）和 S23-2。两条事实及其本次挂账处置见 S05，修订时采用 r23 原编号。

M6_CLOSEOUT_SECOND_REVIEW_R3: FAIL/2
