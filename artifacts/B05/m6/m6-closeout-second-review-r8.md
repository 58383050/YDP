# B05 M6 批次收口二审 r8（全量终局闸）

## §0 对象与指纹

| 候选 | SHA-256 |
|---|---|
| `artifacts/B05/m6-stage1-closeout.md` | `091157259fc60ef12a5e3d068fb9b366ebb59f64df4849716e11b0af0d86c259` |
| `artifacts/B05/fill.json` | `f936479e446ecc34cc348ed4e4aa6dbc333717963b55f8426cd3523340ba63de` |
| `artifacts/B05/rule-table.md` | `cec73caa121951c8a2ed93fac05f25ebb458f4c73d1bf7cfec8da8c170901b61` |

依 2026-11-23 本轮放宽裁定，阻断范围为本批整行功能既无可运行证据也无归属，以及模块化四子条和 20 KB 体积约束。核对当前候选全部 153 行。M1—M5 的施工质量由各自已收口的链条覆盖。

## §1 S01—S06 实测

### S01 三条件独立复判

| 入口 | 退出码 | 实际结果 |
|---|---:|---|
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 0 | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、与 ZIP 已比对 |
| `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 0 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | 0 | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | 0 | `PASS ZERO-READER keys=1214` |

按钩子扩展名在 `src,tests` 筛查字节数大于 20000 的文件，`CODE_COUNT=0`。全后缀扫描另有两份登记 JSON 字典（266981 B 与 388749 B），见 `sources/SOURCE_RECORD.json:104,121`。

`node --test --test-timeout=60000` 本席亲跑退出 0，1456 tests / 1455 pass / 0 fail / 1 skip，40683.7858 ms。日志为 `$env:TEMP/r275-b05-m6-r8/node-full.txt`。补跑 11 件 Node 测试文件，50 pass / 0 fail，见同目录 `node-sample.txt`。

| 收口条件 | 本轮判定 | 依据 |
|---|---|---|
| ① 交付 seq 有运行证据 | 满足 | 全账逐行核对证据列和归属，交付义务按 S03/S04 实测。本轮无整行既缺证据又缺归属的情况。 |
| ② gate 全绿 | 满足 | Node 全量 0 fail、四个校验器退出 0、CODE_COUNT=0。 |
| ③ 未交付项有归属 | 满足 | 153 行复算为 92 已实现 / 47 待依赖 / 12 未实现 / 2 不涉及。12 行均有跨批去向，47 行现有运行证据及承接抽核见 S02/S03。 |
### S02 三本账与承接指针

`python -X utf8 -B "$env:TEMP/r275-b05-m6-r8/audit-r8.py"` 独立比对 BATCH_PLAN、排期、原文、fill 与规则表。结果 `FILL 153 TABLE 153 SCHEDULE 153`，键集合差、原文差、id/loc/plan/ev/status 差皆空。153 行状态、定位、证据列均有值。全账 depends 中 `@B05/Mx` 命中 0，已有指针格式错误 0。42 条待依赖有结构化指针，其余 5 条 ev 有 B06 方向，列 O-01。两条不涉及（124/125）分别引用原件 G-CAND-131/132 的 V5 排除裁定。

在临时镜像中执行权威 `tools/export-batch-table.mjs B05`，输出 153 已判定、0 未判定，生成文件与候选逐字节相同（`TABLE_BYTE_EQUAL=True`）。规则表的证据列承载跨批义务描述，结构化数组在 fill 中。新指针所用承接 seq 在 `ledger/BATCH_PLAN.csv` 与 `ledger/SCHEDULE.md` 可双向解析，见 S03。
### S03 归属实质

待依赖抽核 **22 行**，含本轮 9 行。各行按同 seq 的规则原文回对运行问题，表内 B02-02、B06-01、B06-04、B07-01、B08-01/04、B12-01/02 分别见 `ledger/SCHEDULE.md:82,145,148,169,179,182,220,221`。

| seq | 交付证据与现行缺口 | 承接核对 |
|---|---|---|
| 4 | `filter.test.js:12`、`view.test.js:182`、`blacklist.spec.js:19` 实跑名单及只隐藏义务。保留段要求 Y>D>P 取最高有效来源且不合并。生产 `repository.js:88` 取 `tagsOf`，`metadata.js:26,46` 的写入只在测试被外部调用。 | @B02 的 604/609/610/611 对应更新、优先级和不合并，状态待依赖成立。 |
| 109 | `tests/integration/server/lifecycle.test.js` 的退出、防重入、排空失败由全量实跑；`App.vue:10-44` 与 `main.js:51` 显示 F13 宿主及通知消费未接。 | @B08 1053/1103 承接 F13，@B06 负责正式下载任务续接（714/715/737），两边都有归属。 |
| 110 | `topbar.spec.js:20` 七项全序与单筛选控件通过。 `TopBar.vue:148` 下载仅未建提示。 | @B06-01 717 承接下载页、714/715/737 承接续接，保留原 @B08 1053/1103。 |
| 111 | `page-input.spec.js:67` 实测页码提交与两页不串项。 `ArtistPanel.vue:404-416` 写成功只刷侧栏，`WaterfallPage.vue:133-160,285-314` 无相应新视图消费。 | @B08 1053/1103 承接 F13，@B12-02 951 承接选择变化后重建视图。当前 fill 及 ev 均有两者。 |
| 112 | `view.test.js:114` 与 `page-input.spec.js:48` 实跑当前筛后分页边界、末页及固定容量，现行勾选写链同 111。 | @B12-02 951 与缺口一致，@B06-04 744 保留虚拟滚动封面段，@B08 1053/1103 保留 F13。 |
| 114 | `view.test.js:134` 直接断言超大页夹到真实末页，合法页码与画面一起提交。F13 宿主缺席同 109。 | @B08 1053/1103 归属一致。 |
| 115 | `view.test.js:153` 断言页面快照冻结，刷新时换版。主动变更画师时的快照重建缺口与 111 相同。 | @B08 1053/1103、@B12-02 951、原 @B06 下载状态即时刷新承接仍在。 |
| 1040 | `tag-display.spec.js:152` 实验详情有标签、卡片无标签区。 `waterfall-env.js:146` 直接播种元数据，生产标签供方缺口同 4。 | @B02-02 604/609/610/611 覆盖正常更新与来源取舍。 |
| 1041 | `1041-complete-once.test.js` 及 `688-completion-rescroll.spec.js:34` 实跑完成事实后更新及回顶。 `main.js:233` 的 `coverProvider: null` 使 `wiring/similarity.js:31-52` 的真实执行分支尚未装配。 | @B06-04 741/744/747 是实际封面供方，@B08 的真实通知宿主保留。 |
| 5 / 6 | 多图 URL 和标签文本导出按各自负向用例登记。 `WaterfallPage.vue:361` 正式下载为空；4/1040 证实标签写入供方边界；`SourceButtons.vue:15-25` 仅处理右键；管理资料备份宿主尚未落地。 | 共用 B06-01 708/712 和 B07-01 762/779；5 的主页是 B12-01 830，6 的标签供方是 B02-02 604/609/610/611。 |
| 19 / 20 | 格式/大小筛选缺席分别由 `waterfall.spec.js:144,149` 枚举。 `PreviewDialog.vue:151-154` 发出下载意图，正式下载空接缝。 | 共同 B06-01 716，20 另有 708/712 正式下载义务，归属一致。 |
| 47 / 674 | 47 的最近浏览入口缺席和位置恢复有测试，674 的不置顶由 `sort-key.test.js:117` 实跑。 `main.js:203-211` 逐账号 DPY 供方未就位。 | B06 负责真实下载状态、作品资格供数，参 708/712 及 DPY 条目 752/753 的跨批登记。 |
| 106 / 130 | `topbar.spec.js:71,56` 复跑滚动显隐及 S04 直达、零任务可进。下载只提示，F13 缺宿主。 | 106→B06-01 717、B08-02/01/04 105/1053/1103；130→B06-01 717。 |
| 464 | `account-buttons-states.spec.js:97` 记录视觉状态，`SourceButtons.vue:15-25` 当前无主页左键跳转。 | B12-01 830/PF-002 对应已核实主页跳转。 |
| 521 | `theme-state.test.js:21` 定义无历史偏好亮色，完整 `theme.spec.js` 本轮复跑暗色恢复及既有界面。下载与数据管理页尚缺。 | 下载主题随 B06-01 717 宿主，数据管理随 B07-01 762/779。 |
| 688 | `688-completion-rescroll.spec.js:34` 本轮证实整轮完成回顶。真实轮次供方及通知宿主与 1041 共用。 | B06-04 741/744/747、B08-01 1053/1054，方向一致。 |
| 664 / 1073 | `layout-model.test.js:39` 确认可见窗口，`prefs-restart.test.js:13,92` 及 `view.test.js:212` 证明筛选、锚点与普通保位。卡片背景块见 `WaterfallCard.vue:37-42`，普通网络封面供方未接。 | B06-04 741/744/747，保留渲染与网络分层验收。 |

12 项未实现逐行核对。登记去向具体到能力区段，补证项有现行入口或可取证的 UI 范围，接线缺口有实施承接批。

| seq | 缺口与承接 |
|---|---|
| 652 | 下载成功到角标的即时更新事件缺席，已有角标读取库状态，归 @B06-01 712/717。 |
| 653 | `WaterfallPage.vue:286-298` 已执行模式切换后回顶，原账用例证 page=1，缺非零起点到 scrollY=0 的独立断言。@B12-02 950/951 补证。 |
| 654 | `ArtistPanel.vue:404-416` 只重取侧栏，瀑布流范围未刷新，@B12-02 951 承接勾选后新视图与回顶。 |
| 655 | `WaterfallCard.vue:37-42` 只有色块/旋转，清晰封面内容及加载由 @B06-04 741/744/747 承接。 |
| 657 | 卡片无新版本专用标记，缺面对实物控件的负向证据，@B12-02 950 补证。 |
| 662 | 旧多选能力由 85 覆盖，缺复杂全选控件的负向证据，@B12-01 918/PF-090 回扫。 |
| 669 | 画师搜索走读请求，缺搜索前后勾选 ID 和作品 ID 集合的对照，@B12-02 951 补证。 |
| 670 | 无标签正向筛选入口，保留组合及负向待回扫。@B12-01 892/PF-064 负责区分站外标签链接与应用内筛选，B06 提供 DPY/下载状态。 |
| 671 | P>Y>D 混合展示有正证，平台单选控件的缺席待补证，@B12-01 917/PF-089。 |
| 672 | `view.test.js:293` 普通批次保位可运行，主动改变画师回顶与 654 共用未交付段，归 @B12-02 951。 |
| 673 | 已有逐页展示/定位，父组件 `download()` 未接逐页执行，@B06-01 712/716。 |
| 1034 | 已有逐页展示、归组和状态投影，缺实际逐页下载，与 673 同归 @B06-01 712。 |
### S04 已实现行分层抽核

按 `ledger/rules.jsonl` 原文、fill 的 loc/ev 和当前用例拆核 **24 条已实现行**。Node 复跑用当前源码，浏览器用当前测试和真实临时本地服务，前端加载既有 `dist/web`（首页 mtime 2026-11-22 17:41:18）。截图与运行目录均在临时目录。

| seq | 义务与实跑断言 |
|---|---|
| 14 / 15 / 25 | `waterfall.spec.js:121,126,164` 各查收藏星标、独立随机浏览、EXIF 模块入口缺席。25 的预览保留另有 690/691 正证。 |
| 17 / 656 | `waterfall.spec.js:131` 断构图筛选缺席，`layout-model.test.js:10` 断原图宽高比带来的实际卡片高度差，交由 `WaterfallMasonry.vue:33` 消费。 |
| 24 / 696 | `CardActions.vue:14` 经 `WaterfallPage.vue:337-346` 到 `waterfall/routes.js:71-79`。浏览器 `waterfall.spec.js:202`、`paging.spec.js:129`，Node `routes.test.js:35` 断言 Explorer 的目标和参数。注入 spawn 记录，不启动桌面程序。单图和 p1 分别定位已有的正确文件。 |
| 32 / 38 | `waterfall.spec.js:169,187` 分别确认来源 URL、真实路径复制入口缺席。作品外链经 `CardActions.vue` 与 `external-links.js`，定位保留由 24/696 正证。 |
| 41 | `PreviewToolbar.vue:58` 读取 `tag-cn.js`，`tag-display.spec.js:34` 断原文恒显、译名同位并列。全量也运行 `tag-cn.test.js` 的取表缓存、失败保留原文等单元证据。 |
| 43 / 48 | `preview.spec.js:221,230` 确认没有独立 PID 连续浏览面，静置不自动前进。`preview-model.js` 与 `PreviewDialog.vue` 保留现有真流序手动导航。 |
| 57 / 690 / 691 | `preview.spec.js:241,42,52` 分别确认无像素复制、内部打开、不改变原 URL、后台成功返回前占位及真实高清替换。 `PreviewImage.vue:104-129` 取字节、解码并提交；本地文件定位由 696 验证。 |
| 75 / 651 | `preview.spec.js:251` 松绑预览会话后重载不重开，位置锚点仍按页回写。 `prefs-restart.test.js:92` 核对锚点持久化，`view.js:52-57` 消费已有锚点。 |
| 85 | `selection.spec.js:62,80,97,119,133,174,219` 分别断 Ctrl+A、Shift 范围、单项切换及 Space、写失败、改键重启恢复、根实例启动等待、瀑布流单选/预览作用域。 `hotkeys.test.js:39,69` 断键位按作用域读取及新配置成功后即时生效。 |
| 641 | `filter.test.js:28` 从已删、在盘、从未下载三类分别计算两种下载筛法，核对独立的 DPY 边界和实际文件状态。 |
| 648 | `prefs-restart.test.js:13` 对偏好写入、重启读取和非法键值校验，`WaterfallPage.vue:286-298` 展示切换的生产入口。 |
| 650 | `view.test.js:212` 实扣普通后台更新以旧作品为锚点，`688-completion-rescroll.spec.js:34` 实扣整轮完成例外回顶。 |
| 666 / 667 | `sort-key.test.js:65,76` 对平台内 ID、跨站同时间 P>Y>D、稳定 ID，`view.test.js:99,308` 再经真实读面验证。 |
| 697 | `layout-model.test.js:63` 验默认断点与固定值覆盖，`prefs-restart.test.js:56` 验唯一列数设置键、持久化及非法值不落库。 |

浏览器从 `$env:TEMP/r275-b05-m6-r8` 用 `node <仓库>/node_modules/@playwright/test/cli.js test --config .\playwright.config.cjs` 运行。第一组 32 例，31 通过，521 的单独过滤例失败。该例依赖同文件前一例写入 dark。保留同样配置、复跑完整的 `shell/theme.spec.js --workers=1` 后 3 passed、退出 0，覆盖首次亮色、切换和实际保存、重启暗色恢复、侧栏和弹窗，两个日志为 `browser.txt` 与 `theme.txt`。取证偏差及处置见 O-04。
### S05 登记与审核链

- 登记 §0 指向的五个里程碑文件均存在。M1 r4 末行 PASS/0；M2 r13 有逐行实跑和后续整改复验，资料载明整改后全量 937 通过，e2e 44 通过；M3 方案 r7 PASS/0，施工 PASS/17；M4 r8 PASS/27；M5 b751 r4 PASS/0，b683 一审 r43 PASS/0，二审 r23 原报 FAIL/2，M5 登记依当次裁定将两项记为记录层观察。
- 登记 §5 逐份核过末行。一审 r1 FAIL/3，r2—r5 PASS/0。二审 r1—r6 顺序是 FAIL/3、PASS/0、FAIL/2、PASS/0、FAIL/1、FAIL/4。专项核对的末行是 `M6_SWEEP2: DONE 13 IMPL 3 DEP 10 UNIMPL 0`。r7b 的 5 项缺口有报告和末行 FAIL/5。r8 在候选登记中仍处待派，候选批次标记 PENDING。
- 以临时镜像中的 r7b 读入样本 SHA `ef9579b61aa806e4595d9562cb4270da24f420c4271d16d5a67c00ef6d0f354f` 对比当前样本，`ledger-change.py` 输出 `DIFF_COUNT 9 SEQS 4,109,110,111,112,114,115,1040,1041`。其余行、键集合、顶层其他数据全同。仅 ev、depends、status 变，4、111、114、1040 从已实现改待依赖。110/112/115/1041 保留已有方向并补依赖，109 加 @B08。111 同时补 @B12，见 r7b F-04。规则表对这些 ev 和 status 一致且逐字节重导可复现，见 S02。本轮逐个解到实际承接条目见 S03。
### S06 写入边界与模块化

- 以 `2026-11-23T20:52:00+08:00` 换算 UTC 后过滤 `src,tests` 的 `LastWriteTimeUtc`，671 文件、超时点写入 0。最新源码为 `src/server/similarity/runner.js`，16:02:44。全树指纹 `FILE=671 BYTES=45585 SHA=659db9ad01e56d0952ce01eb4355d43fbeae3492cdbd3a5bedf9ebd6b81b2389`，与 M5 b751 全量终局候选一致。
- `git -c core.quotepath=false status --short --untracked-files=all` 与同一时点比对，13 个现存变更路径在窗口内。8 个记录路径为 fill、规则表、登记和 5 件 m6 文件（sweep2 CSV/报告、r7、r7b、r8），余 5 件为既有 B03 截图。临时浏览复跑的截图和失败文件位于 `$env:TEMP/r275-b05-m6-r8`，未改仓库截图。完整状态在同目录 `git-status.txt`。

模块化以真实导出和调用方复核本轮涉及的代码边界，已有里程碑候选字节一致。

| 子条 | 核对结果 |
|---|---|
| 依赖接口 | 标签消费经 `waterfall/repository.js:88` 的 `tagsOf`，不读元数据域的表或内部字段。 `http/routes.js:59` 将定位接口装配给瀑布流路由，`waterfall/routes.js:79` 调导出对象的 `revealByRelPath`。卡片、右键、详情工具条调用 `external-links.js` 的导出函数。 |
| 单一职责 | 删除「本地原图定位」，`reveal.js` 的目标路径和开启定位输出共灭。删除「瀑布流排版与可见窗口计算」，`layout-model.js` 的列宽、列数、跨度、布列、可见标记共灭，生产消费方全在 `WaterfallMasonry.vue:33`。删除「打开来源站内容」，`external-links.js` 的 URL 构造及打开输出共灭，生产消费方全在 CardActions、CardContextMenu、WaterfallCard 和 PreviewToolbar。 |
| 组合优先 | `createReveal` 注入库根路径和 spawn，`wiring/similarity.js:31-52` 显式装配供方及 runner。候选没有源文件变更，也无新增 extends。 |
| 状态纪律 | `export-contract.mjs --out "$env:TEMP/r275-b05-m6-r8/contract.json"` 输出 265 模块、state=0，仅作定位。人工核对原登记与代码。 `store.js`、`panel-stream.js` 为明示豁免。既有 `hotkeys.js:53` 由加载、保存写入，取绑定及作用域解析读取；`theme-state.js:6-7` 由主题加载、应用和 Vuetify 绑定使用，参 `ledger/legacy-audit.md:106,131`。同一候选没有新增状态持有者或读写入口。 |
## §2 缺陷

本轮阻断 0。全账中未发现本批负责且整行既缺可运行证据又缺承接的 seq。模块化四子条复核无本轮阻断，代码体积超限为 0。按本轮裁定，第一段收口三条件满足。
## §3 观察

| 编号 | 挂账与范围 | 本轮处置 |
|---|---|---|
| O-01 | 695、699、704、705、706 的 depends 数组缺项，五行 ev 均逐项写了 @B06 的缺段和方向；已交付的预览、前端回执或缓存行为有测试。登记 §1 对逐行承接 seq 的文字概括较宽。 | 归属已经可追踪，记在现有字段口径内。 |
| O-02 | 110、112 的 ev 带有整改前的短缺段摘要，后段及结构化数组已有新归属。24／38 的定位行号、14／15 的用例名字面有漂移，现行用例与定位链已实测。 | 行号和散文问题挂账，以本轮 S03/S04 的锚点复现。 |
| O-03 | 653 的独立 scrollY 断言和 669 的勾选/作品集合对照仍待补；两项已有现行运行入口及 @B12 回扫方向。 | 保留 S03 的缺口界线和已登记去向。 |
| O-04 | 本席浏览器过滤初次漏选主题文件的前序设值用例，521 读取亮色而失败。完整主题文件 3/3 通过。浏览器使用既有前端产物，Node 和源码核对覆盖当前候选。 | 记录本轮取证条件和复跑结果。 |
| O-05 | M5 r23 原报观察为 S23-1（含 S22-1 残留）、S23-2，登记 §4 用旧编号方式概括。 | 保留原报告和当次处置，属登记文字微瑕。 |

M6_CLOSEOUT_SECOND_REVIEW_R8: PASS/0
