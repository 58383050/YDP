# B05 施工 · M1 二审全量 r4

本轮为全量轮，未沿用前轮结论。结论：SECOND_REVIEW: PASS/0；阻断 0 项。前轮/一审报告只用于定位历史红条件和申报文档，以下功能、指纹、字节与 gate 证据均由本席在当前候选上重新读取、执行取得。

本轮审核的是方案 §9 的 M1 服务端阶段，不是 B05 全批功能完成或终局勾选。对完整 seq 义务的判定为 **in=8 / partial=18 / out=13**，合计 39；partial/out 的缺段及去向逐行列出，没有把未执行的 UI/相似簇测试计为通过。M1 已交付段有可运行证据、gate 全绿、未交付段有归属；这三项按 AGENTS.md 顶部“批次收口”口径同时判断。未交付项清零不是当前阶段收口条件。

## 1. 判据与只读边界

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**；勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**；超限只能按功能边界拆分，禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

仓库只读。临时脚本、数据库、日志、构建输出和本报告均在 `D:/tmp/b05_m1_second_r4/`。未连接真实站点/生产库，未运行旧项目、旧 tag、旧补丁链；未安装依赖、未写 dist。AGENTS.md 顶部五项的完整项目文本和第一段/第二段收口规则均已读取；本报告未把方案中的旧记账时点转述作为新判据。

## 2. 开工／收工候选复算

独立 Python 按全部 src/tests 文件的相对路径升序，以 `sha256[:16] 空格 宽度8字节数 两空格 相对路径` 加 LF 尾换行生成清单；另亲跑 `node D:/tmp/b05-fp.cjs` 复核。

```text
OPEN_TIME=2026-11-15T21:34:10.867464+08:00
OPEN FILE=375 BYTES=24853 SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162
CLOSE_TIME=2026-11-15T22:01:42.202336+08:00
CLOSE FILE=375 BYTES=24853 SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162
```

BYTES 是 manifest 文本字节数，不是源码体积。逐文件体积另用真实 stat 测量（§5）。


| 对象 | 开工/收工 B | 开工/收工 SHA-256 |
|---|---:|---|
| `artifacts/B05/construction-plan.md` | 144652 / 144652 | `ac78309efbd778e660d7cde1176eb7c52b54a3648eb6c69a254cc9783f044227` |
| `artifacts/B05/rule-table.md` | 102100 / 102100 | `b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195` |
| `artifacts/B05/m1-report.md` | 20778 / 20778 | `528ac51abf88bd7a53dc9e09e67c6b44df4de723dc1de90c5260794fb2921248` |
| `artifacts/B05/m1-fix-r4.md` | 8558 / 8558 | `8309ef064351321d56f2004e0e69498999a90519a7a769c117398c6024010629` |
| `artifacts/B05/evidence/receipts.md` | 2245 / 2245 | `7a74201ee65834c91e81b2d137dd402b13fcb57b6bed825b49ed3f5fcadd5089` |


`fill.json` 不存在。开工/收工保护 src、tests、tools、ledger、artifacts/B05 及入口/构建配置等共 451 件，逐件比较 size/hash/mtime；git status 原文分别保存在 `git-status-open.txt`、`git-status-close.txt`。仓库本来有未提交的 B03/B04/B05 产物，不能把整份 HEAD diff 冒充 M1 delta。

```text
{
  "added": [],
  "removed": [],
  "contentChanged": [],
  "mtimeChanged": [],
  "manifestIdentical": true,
  "gitStatusIdentical": true
}
```


## 3. C1：39 行义务逐条判定

重新运行 `node D:/tmp/b05-m1-obligations.cjs`，生成前后文件逐字节一致；同时自行解析当前方案 §7，并逐行回读 `ledger/rules.jsonl` 中全部 39 条原件记录。原件全文快照见 `original-rules.json`，方案义务/验法原列见 `obligations.json`。

```text
EXPECTED=39 EXTRACTED=39 MISSING=0 -> D:/tmp/b05-m1-obligations.md
OBLIGATIONS_REGENERATED_BYTES_EQUAL=True
OBLIGATIONS_BYTES=10146 SHA=bf58a4335adda80efe9790e52944d290a76eaf314cce4df2d522c52be1583e1e
PLAN_S7_ROWS=153 UNIQUE=153
M1_ROWS=39 UNIQUE=39 MISSING=0
```

缩写只用于缩短路径：`W/`=`src/server/waterfall/`，`U/`=`tests/unit/waterfall/`，`I/`=`tests/integration/waterfall/`，`E/`=`tests/e2e/waterfall/`。`U/filter:14` 等表示对应 `.test.js` 文件及行号。下表原件引字取 rules.jsonl 的 record.rule，方案义务栏逐字引 §7；两者均没有用本席摘要替代。e2e 文件/目标尚不存在时明确写明，不虚构行号。

in＝本行现有义务与 §7 对应验法已有当前运行证据；partial＝只交付其中明确段；out＝当前 M1 未交付主落点。后两种不计成完整功能 PASS，归属以本批欠账/跨批依赖给出。

| seq | 义务原文与方案义务（逐字） | 当前实现位置（文件:行#符号） | 本席实跑证据 | 判定、缺段与去向 |
|---:|---|---|---|---|
| 4 | 原件 `G-CAND-04`：保留瀑布流在用户自行配置标签黑名单后，隐藏命中名单的作品的功能；用户不配置时不得默认屏蔽作品。<br>完整保留标签黑名单名单的复制、导入、导出能力，以及必要的增删配置能力。<br>黑名单只影响瀑布流中匹配作品的显示，不删除作品数据、磁盘原图，不自动停止抓取、下载、补源、重扫或改变正常作品准入规则。<br>仍遵守GM-082成人/R18默认正常显示：不擅自加入默认成人标签过滤，仅用户自主配置后才影响瀑布流。<br>仍遵守GM-244：不新增软件内部正向标签搜索、标签筛选能力；黑名单是用户主动隐藏命中作品的独立功能。<br>仍遵守GM-310/311：对同一作品有效标签来源选择Y>D>P中最高优先级可用来源，不合并其他来源标签。<br>仍遵守GM-312既有标签显示位置；G-CAND-02=A已锁的图片详情标签原站外链继续保留。<br>方案 §7:320：乙+甲：隐藏命中、名单复制/导入/导出有链；不删数据/不停抓取/不默认成人过滤缺席可证；单源标签 Y>D>P 随 `B02/META` | W/filter.js:12#applyBlacklist；W/prefs.js:77#exportBlacklist、82#importBlacklist；W/view.js:37#currentBlacklist | U/filter:14 `4 黑名单只隐藏不删数据`；I/view:181 `4 黑名单经 ui_pref 生效（不删数据）`；I/prefs-restart:46 `651 位置锚点` 含导入/导出断言 | **partial**：名单配置/复制 UI、黑名单 e2e 与标签展示：本批欠账 @B05/M2；单源标签取数沿 @B02 的 works/metadata.js:40#applyTagsFromVisit，不复制选择器。 |
| 640 | 原件 `GM-016`：首次收录新画师时，默认在画师列表中勾选该画师。<br>方案 §7:372：乙：首次收录新画师默认勾选经既有 `artist_selection` 写入有链（两条入口各一断言）；不新建表/不改 B03 判定、不新建写者 | src/server/identity/repository.js:228#setSelection、241#ensureArtistFromFolder；src/server/identity/binding.js:188#denyCandidate、206 调既有写者 | I/view:12 `640 首次收录默认勾选`；I/binding:12 `640 否认后独立建档默认勾选` | **in**：两条真实领域建档入口均已断言；不建新表、不增第二写者。 |
| 641 | 原件 `GM-017`：“排除已下载”与“只看未下载”遵循不同规则；下载状态排除本身不应简单等同于DPY历史边界。<br>方案 §7:373：乙：两个**独立**谓词（不与 DPY 历史边界混同）有链；各自语义分别断言 | W/filter.js:29#excludeDownloaded、35#onlyUndownloaded | U/filter:30 `641 两谓词互不等价` | **in**：按 §7 验法验证两个纯谓词；严格/宽松值到谓词的映射依 §18-1 未擅定，不声称已有 UI 接线。 |
| 642 | 原件 `GM-018`：瀑布流内的作品以 Pixiv、Yande.re、Danbooru 原来源平台记录的实际上传日期进行排序，旧图优先；不以创作日期、程序首次发现或下载/入库日期替代。对于同一图片多平台日期不同，沿用Q19：以最终展示来源平台的上传日期为准。<br>方案 §7:374：乙：按原来源平台实际上传日期、旧图优先有链；不以创作/发现/入库日期替代；`posted_at` 新列由 B02 采集（§18-2 默认） | src/server/platform/adapters/yandere.js:22#toPostedAtMs；danbooru.js:44#fetchPosts；works/backfill.js:125#fetchAccountRecords；works/admission.js:49、117；W/sort-key.js:24#postedAtOf | U/sort-key:22 `642 上传日期非created_at`；I/view:26 `642 posted_at 写入链`、236 `642 再访问回填真实上传日期（R01：revisited／versioned／无日期不清空）`；独立 Y/D/P HTTP 探针 | **partial**：Y/D 及已有来源回填已验证；P 页响应链实际 posted_at=null，待依赖 @B02（seq 604/609），目标 backfill.js:81#fetchIllustRecords 消费 pixiv.js:46#fetchIllust 详情，经同一 toPostedAtMs→admission；禁止整行记已实现。 |
| 643 | 原件 `GM-019`：相同图片来自多个来源时，展示记录采用优先选中的来源时间信息，图片来源展示优先级P>Y>D。<br>方案 §7:375：乙：多来源取优先选中来源时间信息、图片来源 P>Y>D 有链（B05-R6）；不合并他源标签 | W/sort-key.js:9#displaySourceOf、18#selectedRowOf、24#postedAtOf；W/view.js:17#sortedCards | I/sort-key:6 `643 展示来源PYD（含 B05-R6）`；本席 643_MULTISOURCE、R02 探针 | **partial**：图片来源/日期同源与失效源切换排序已证；名称/标签展示接线及 B05-R6 对应 UI 消费：本批欠账 @B05/M2；不能把“序表正确”当成该 UI 已接线。 |
| 644 | 原件 `GM-020`：用户指出当前 P/Y/D 三个平台均提供图片上传日期，因此原“来源缺少上传日期如何排序”的假设不成立；该题被取消，不作为需实现的新业务机制。获取日期失败属于技术异常，可按已有异常机制处理，不得把本题A/B/C自动锁定。<br>方案 §7:376：甲/登记：「来源缺上传日期」假设不成立、不实现新排序机制；获取日期失败归既有异常机制（不锁 A/B/C） | artifacts/B05/evidence/receipts.md:5（seq 644）；W/sort-key.js:55#compareWorks | 亲读登记；U/sort-key:22 `642 上传日期非created_at`；静态核比较器无 A/B/C 新业务机制 | **in**：这是取消题的登记义务；null 排尾是现比较器异常输入处理，不伪造来源日期。 |
| 645 | 原件 `GM-026`：本地图片被主动删除后，其显示与筛选使用明确的“图片已删除”等可辨识状态，而不是直接丢失历史。<br>方案 §7:377：乙：本地删除后用「图片已删除」可辨识状态、显示与筛选有链；不直接丢历史 | W/filter.js:8#DELETED_LABEL、19#isDeleted、23#deletedLabelOf；W/repository.js:51#cardOf | I/view:198 `645 已删除态`；U/filter:48 `645 已删除态可辨识标签` | **partial**：已删除事实与历史保留已证；实际状态角标、显示/筛选 UI：本批欠账 @B05/M2。 |
| 646 | 原件 `GM-029`：多页PID中的各页在瀑布流是独立卡片，分别参与展示和下载状态管理。<br>方案 §7:378：乙：多页 PID 各页独立卡片、分别参与展示与下载状态有链 | W/repository.js:51#cardOf、67 distinct page_key、73 页卡事实 | I/view:69 `646 同PID各页独立卡片` | **in**：按 §7 的读模型验法：p0/p1 两卡，各自 present/owned/relPath；不把该测试当作真实下载执行验收。 |
| 647 | 原件 `GM-030`：同一PID下符合准入的多页图按p0、p1等原顺序连续排列，仍一页一卡；遇相似簇时按Q31处理。<br>方案 §7:379：乙：同 PID 合格多页 p0/p1 连续排列、一页一卡有链；遇相似簇按 676 优先 | W/sort-key.js:45#pageRank、55#compareWorks | U/sort-key:42 `647 p0p1连续与簇优先`；本席读断言确认只覆盖页序段 | **partial**：连续页序已证；相似簇优先尚无实现：本批欠账 @B05/M5，seq 676，similarity/cluster.js。 |
| 648 | 原件 `GM-043`：软件重启时恢复上次选择的严格/宽松等瀑布流筛选模式。<br>方案 §7:380：乙：重启恢复上次严格/宽松模式有链；与页码回第 1 页分账 | W/prefs.js:8#WATERFALL_STRICT；src/server/crawl/task-routes.js:56、64；crawl/ui-prefs.js | I/prefs-restart:13 `648 重启恢复筛选模式与白名单按键值校验`；648_651_PROCESS_RESTART 两个独立进程实测 | **partial**：值持久化/重启原样恢复已证；页面恢复并应用该值：本批欠账 @B05/M2（筛选控件/页面消费）。不扩张 §18-1 未锁定映射。 |
| 649 | 原件 `GM-047`：当前勾选的画师名单在软件重启后继续保留。<br>方案 §7:381：乙/跟随 B03：勾选画师名单重启后保留（既有表持久），本批消费不复制 | W/repository.js:88#listCards、89#listSelection；identity/repository.js:228#setSelection | I/view:85 `649 勾选名单持久`；本席重启读进程 selected=[1] | **in**：继续消费既有 artist_selection；未复制画师名单。 |
| 650 | 原件 `GM-051`：普通后台瀑布流更新以当前浏览作品为锚点，尽量保持位置；整轮相似度检索真正结束后的全流重排按GM-319例外执行。<br>方案 §7:382：乙：普通后台更新以当前浏览作品为锚点保位有链；GM-319 整轮重排例外随 688 | W/snapshot.js:67#anchorByCurrent；W/view.js:44#buildView、47#freeze | I/view:211 `650 后台更新保位`；本席 F1 46 卡/第 2 页探针 | **partial**：服务端锚点、page/items 同源已证；浏览器后台更新保位消费：@B05/M2；GM-319 重排例外：本批欠账 @B05/M5，seq 688。 |
| 651 | 原件 `GM-052`：软件重启恢复瀑布流时，优先回到上次浏览的作品附近。<br>方案 §7:383：乙：重启优先回到上次浏览作品附近有链（锚点键持久）；不新增强制定位的过强约束 | W/prefs.js:11#WATERFALL_ANCHOR；W/view.js:44#buildView；W/snapshot.js:67#anchorByCurrent | I/prefs-restart:46 `651 位置锚点`；本席重启锚点=43、F1 page=2 | **partial**：键持久及定位契约已证；§7 指定 E/waterfall.spec.js 的“651 重启回到上次附近”不存在，未执行；本批欠账 @B05/M2。 |
| 652 | 原件 `GM-053`：某图片下载成功时立即更新对应状态角标，不强制因此即时重算整个瀑布流筛选。<br>方案 §7:384：乙：下载成功立即更新状态角标有链；不强制即时重算整个筛选（缺席可证） | 服务端前提 W/snapshot.js:13#head；实际 WW/WC:statusBadge 尚未建 | I/routes:66 `M1 端点：GET /api/waterfall、GET /page、POST /refresh` 只证前提；目标 e2e 未存在 | **out**：缺下载成功事件→角标即时更新及其负向筛选断言；本批欠账 @B05/M2（WaterfallCard/事件消费）。 |
| 653 | 原件 `GM-071`：主动切换瀑布流严格/宽松筛选模式时，浏览位置回到顶部。<br>方案 §7:385：乙：主动切换严格/宽松回顶部有链 | 前提 W/prefs.js:8#WATERFALL_STRICT；WW/VFC/WW/WP 尚未建 | 648 持久化用例只证前提；目标“653 切换筛选回顶”未执行 | **out**：缺切换回顶的实际 UI 链；本批欠账 @B05/M2（页面/筛选控件），顶栏联动随 M3。 |
| 654 | 原件 `GM-081`：用户手动改变勾选画师范围时，瀑布流重新从顶部显示。<br>方案 §7:386：乙：手动改画师勾选范围从顶部显示有链 | 前提 W/repository.js:88#listCards；WW/WP:onSelectionChange 尚未建 | 649 用例只证勾选集合消费；目标“654 改勾选回顶”未执行 | **out**：缺手动改勾选→回顶部 UI 链；本批欠账 @B05/M2。 |
| 655 | 原件 `GM-083`：符合展示条件的封面清晰显示，不另加模糊遮罩。<br>方案 §7:387：乙+甲：符合展示条件封面清晰显示有链；额外模糊遮罩 0 命中 | 前提 W/repository.js:69#resolution；WW/WC:coverStyle 尚未建 | 646 仅证事实装配；目标计算样式 e2e 未执行 | **out**：缺封面清晰/无模糊遮罩实际样式证明；本批欠账 @B05/M2。 |
| 656 | 原件 `GM-115`：瀑布流封面保持图片固有长宽比，不强制裁剪成统一方图。<br>方案 §7:388：乙：封面保持固有长宽比、不强制裁方图有链（比例跨度计算） | 前提 W/repository.js:69#resolution；web/waterfall/layout-model.js 尚未建 | 目标 U/layout-model.test.js 的“656 固有比例跨度”未存在/未执行 | **out**：缺固有比例跨度实现及测试；本批欠账 @B05/M2。 |
| 657 | 原件 `GM-118`：新版本图片不额外加“新版本”特殊标志。<br>方案 §7:389：甲：新版本图片「新版本」特殊标志 0 命中 | 前提 W/repository.js:51#cardOf；目标 E/waterfall.spec.js 尚未建 | 查目录不存在；未把无页面时的 0 命中计成 e2e 通过 | **out**：缺“657 无新版本标志”对实际 UI 的负向证据；本批欠账 @B05/M2。 |
| 658 | 原件 `GM-128`：不增设单独的P/Y/D作品ID检索入口，保留旧项目当前导航方式。<br>方案 §7:390：甲：单独 P/Y/D 作品 ID 检索入口 0 命中；导航沿用既有 | 现 main.js:312 仅装配四个读模型动作端点；目标 E/waterfall.spec.js 尚未建 | routes 端点测试通过，但不替代“658 无ID检索入口”界面断言 | **out**：缺对实际导航/入口的负向 e2e；本批欠账 @B05/M2。 |
| 659 | 原件 `GM-133`：新增账号补扫的旧作品按全局时间排序，不额外置顶。<br>方案 §7:391：乙：新增账号补扫旧作按全局时间排序、不额外置顶有链（与 674 同一 `noPin`） | W/sort-key.js:55#compareWorks；W/view.js:33 唯一排序调用 | U/sort-key:57 `659 补扫不置顶` | **in**：没有按补扫/新账号身份插前的分支。 |
| 660 | 原件 `GM-137`：画师列表保持旧项目实际排序，不为重构擅自更改。<br>方案 §7:392：跟随 B03/甲：画师列表保持旧项目实际排序、重构不擅改；缺席可证（未改排序键） | 既有 src/web/artist-panel/PanelList.vue；本轮源清单 WEB_FILES_CHANGED=0 | 全测试通过、前端零改动只证未改前提；目标 E/panel-list.spec.js 未存在 | **out**：缺指定“660 画师列表序不变”浏览器证据；本批欠账 @B05/M2，消费既有 @B03/AP，不另写排序。 |
| 661 | 原件 `GM-148`：保留旧版本瀑布流启动和预填充行为，不另增画师全部数据加载完才能打开的阻塞流程；最终从A改C。<br>方案 §7:393：乙：保留启动与预填充、不新增「全部加载完才能打开」阻塞有链 | W/routes.js:46 GET /api/waterfall；W/view.js:44#buildView；WW/WP:initialLoad 尚未建 | I/routes:66 `M1 端点：GET /api/waterfall、GET /page、POST /refresh` | **partial**：读模型不等待全量抓取已有 HTTP 证据；启动/预填充与不阻塞打开的实际 UI e2e：本批欠账 @B05/M2。 |
| 662 | 原件 `GM-191`：画师列表只保留旧版本既有多选功能，不新增全选画师复杂控制。<br>方案 §7:394：甲+跟随 B03：画师列表只保留既有多选、不新增全选复杂控制（0 命中） | 既有 src/web/artist-panel/PanelList.vue；本轮 WEB_FILES_CHANGED=0 | 目标 E/panel-list.spec.js 的“662 无新增全选”未存在/未执行 | **out**：缺实际多选控件负向 e2e；本批欠账 @B05/M2，保持既有 @B03 多选职责。 |
| 663 | 原件 `GM-194`：浏览器F5后的瀑布流滚动位置使用旧版真实行为，不擅自规定不同恢复策略。<br>方案 §7:395：乙：F5 后滚动位置沿用旧版真实行为（浏览器原生 `scrollRestoration`），不擅定不同策略 | M1 无滚动实现；WW/WP:onF5 尚未建 | 目标 E/waterfall.spec.js 的“663 F5位置恢复”未存在/未执行 | **out**：缺真实浏览器 F5/scrollRestoration 证据；本批欠账 @B05/M2。 |
| 664 | 原件 `GM-197`：瀑布流前端只渲染当前可见附近卡片以保持流畅；网络封面加载与后台相似度处理仍可持续，原Q197-A选项原文没有全部复原，不扩张其他技术约束。<br>方案 §7:396：乙：前端只渲染当前可见附近卡片有链；网络封面加载与后台相似度处理不被阻塞 | W/paging.js:6#PAGE_SIZE、18#slicePage 只为前提；WW/WM:virtualWindow 尚未建 | U/paging 三用例已跑；“664 可见窗口”布局测试不存在 | **out**：缺可见 DOM 窗口及网络加载/后台处理不受阻链；本批欠账 @B05/M2。 |
| 665 | 原件 `GM-198`：不增加年份/月度等额外快速跳转控件。<br>方案 §7:397：甲：年份/月度快速跳转控件 0 命中 | M1 无顶栏变更；目标 web/waterfall/TopBar.vue 尚未建 | E/topbar.spec.js 的“665 无年月跳转”未存在/未执行 | **out**：缺实际顶栏负向 e2e；本批欠账 @B05/M3。 |
| 666 | 原件 `GM-199`：平台内作品顺序按平台作品ID由旧到新；跨平台同时间以P>Y>D打破并列。<br>方案 §7:398：乙：平台内按作品 ID 旧到新、跨平台同时间 P>Y>D 有链 | W/sort-key.js:32#sourcePidOf、38#sourceRankFor、55#compareWorks | U/sort-key:65 `666 平台内ID序与PYD并列`；I/view:307 `666 平台内ID序（入库顺序与平台ID序相反）`；本席 F2 | **in**：反向入库 work.id=[2,1]，平台 PID=[100,900]；不靠本地 ID。 |
| 667 | 原件 `GM-200`：瀑布流全局按照作品发布时间从旧到新，时间相同时按P>Y>D，并以作品ID稳定排序。<br>方案 §7:399：乙：**全局排序唯一权威**：发布时间旧→新、同时间 P>Y>D、作品 ID 稳定；有生产调用链（GATES→REPO→VIEW） | W/repository.js:14#listReleased → W/view.js:17#sortedCards、33#compareWorks → W/snapshot.js:30#freeze | U/sort-key:76 `667 全局旧到新PYD稳定ID`；I/view:99 `667 生产调用链`；643_MULTISOURCE | **in**：只有该比较器/该全局排序点；读取发布集合、过滤后排序再冻结。 |
| 668 | 原件 `GM-217`：作品来源平台/作品ID的卡片展示方式保持旧版，不增设额外P/Y/D角标或专门字段。<br>方案 §7:400：乙+甲：来源平台/ID 卡片展示沿用旧版有链；额外 P/Y/D 角标或专门字段 0 命中 | W/repository.js:28#sourcesOf；W/sort-key.js:18#selectedRowOf；WW/WC:sourceIdDisplay 尚未建 | R02 单元/集成与本席探针已跑，证实可用来源行三事实同源；指定 UI e2e 未存在 | **partial**：缺卡片来源/ID 的旧版展示及无额外角标证据；本批欠账 @B05/M2。 |
| 669 | 原件 `GM-224`：画师搜索只筛选画师列表，不改变已勾选画师范围或当前瀑布流作品范围。<br>方案 §7:401：甲+跟随 B03：画师搜索只筛画师列表、不改勾选范围/作品范围（缺席可证） | 既有 src/web/artist-panel/PanelList.vue；W/repository.js:89 只消费选择集合 | 649 只证数据前提；目标 E/panel-list.spec.js 的“669 搜索只筛列表”未执行 | **out**：缺画师搜索不改变勾选/作品范围的 UI 证据；本批欠账 @B05/M2。 |
| 670 | 原件 `GM-244`：不在瀑布流增加按作品标签筛选功能，保留画师、DPY边界和下载状态筛选。<br>方案 §7:402：甲：按作品标签筛选 0 命中（黑名单是隐藏、非正向筛选） | W/filter.js:12#applyBlacklist；W/view.js:17#sortedCards | 黑名单两个 4 用例及读码已证只隐藏；目标“670 无标签筛选”未执行 | **partial**：无正向标签筛选的服务端面已核；实际页面负向 e2e：本批欠账 @B05/M2。 |
| 671 | 原件 `GM-245`：不在瀑布流增加按来源平台P/Y/D单独筛选功能，继续混合展示及P>Y>D展示来源优先级。<br>方案 §7:403：甲：按来源平台 P/Y/D 单独筛选 0 命中；保持混合展示 | W/view.js:17#sortedCards；W/sort-key.js:9#displaySourceOf、55#compareWorks | I/view:99 `667 生产调用链`；本席 643_MULTISOURCE；目标 UI e2e 未执行 | **partial**：服务端混合展示已证；实际页面无平台单筛控件证据：本批欠账 @B05/M2。 |
| 672 | 原件 `GM-250`：除GM-319确实发生的整轮相似度全流重排外，普通后台瀑布流批次更新以当前作品为位置锚点，尽量不干扰浏览；手动改变画师勾选或筛选仍遵守原有回顶部行为。<br>方案 §7:404：乙：普通批次更新保位有链；GM-319 整轮重排例外随 688（不保锚点） | W/snapshot.js:67#anchorByCurrent；W/view.js:44#buildView | I/view:292 `672 普通批次更新保位（整轮重排例外随 688/M5）`；本席 F1 | **partial**：普通更新服务端保位已证；手动回顶 UI：@B05/M2；整轮重排不保锚点：本批欠账 @B05/M5 seq 688/runner.js。 |
| 673 | 原件 `GM-298`：旧软件已有：同PID各页单独展示、单独下载；不采用整组一键下的原题选项<br>方案 §7:405：跟随被引行：同 PID 各页单独展示、单独下载（已有功能），不重写、不双计 | W/repository.js:51#cardOf；W/sort-key.js:45#pageRank，跟随 646/647 | I/view:69 `646 同PID各页独立卡片`；U/sort-key:42 页序断言 | **partial**：逐页事实已证、不另写下载实现；实际逐页卡片/下载动作 UI 随本批欠账 @B05/M2，簇优先随 @B05/M5。 |
| 674 | 原件 `GM-323`：漏抓新作、手动历史补录均不因其来源身份临时置顶，按GM-199/200的旧到新发布时间及P>Y>D、稳定ID、GM-031/032相似簇规则正常排序；DPY历史标记点的独立更新/成功失败规则保留，但不再控制置顶。<br>方案 §7:406：乙：漏抓/补录不临时置顶、按 GM-199/200 与簇规则排序有链；DPY 标记点独立更新/成败规则保留但不控制置顶 | W/sort-key.js:55#compareWorks；DPY/marker.js、similarity/cluster.js 尚未建 | U/sort-key:117 `674 不置顶`；U/sort-key:57 `659 补扫不置顶` | **partial**：不置顶已证；簇规则/DPY 标记点独立更新成败：本批欠账 @B05/M5 seq 676、751—761；@B04 的 636—639 接收消费，不代改其账。 |
| 1034 | 原件 `G06`：同PID不同页独立展示和下载、下载状态逐页独立、同PID页序归组；保存图片不等同瀑布流新增作品。<br>方案 §7:466：跟随被引行并补「保存图片≠瀑布流新增作品」的登记核对，不单独实现 | W/repository.js:14#listReleased、51#cardOf；evidence/receipts.md:14（seq 1034） | 646/647 页序证据＋静态 WATERFALL_SQL_WRITES=0；保存图片不从本域产生作品写入 | **partial**：登记段已核；逐页实际卡片动作/簇页序跟随 673/647：本批欠账 @B05/M2、M5。 |
| 1069 | 原件 `RUN-03`：漏抓与补录图片仅按正常发布时间和相似簇顺序显示，不得临时置顶；DPY标记点保持独立职责。<br>方案 §7:470：跟随被引行汇总；DPY 标记点独立职责随 751—761 | W/sort-key.js:55#compareWorks，跟随 659/674 | U/sort-key `659 补扫不置顶`、`674 不置顶` | **partial**：不置顶已证；DPY 独立职责及簇段：本批欠账 @B05/M5 seq 751—761/676。 |
| 1073 | 原件 `RUN-07`：Q43重启保留筛选模式；Q52恢复上次浏览附近；Q51/Q250正常后台更新保位但Q319真重排例外；网络封面加载与可见DOM渲染分层，Q197缺原完整选项不擅加约束。<br>方案 §7:471：跟随被引行汇总；封面加载与可见 DOM 分层随 664，正常更新保位随 650/672 | W/prefs.js:8、11；W/snapshot.js:67#anchorByCurrent；W/paging.js:18#slicePage | 648/651/650/672 相关测试＋本席跨进程恢复/F1；664/683/688 未实装 | **partial**：跟随行不双计；真实 UI 恢复/DOM 网络分层：@B05/M2；真重排例外：本批欠账 @B05/M5。 |


没有漏掉 UI/负向族：当前 `src/web/waterfall/`、`tests/e2e/waterfall/` 整目录均不存在，`tests/unit/waterfall/layout-model.test.js` 不存在，`src/server/similarity/cluster.js`、`src/server/dpy/marker.js` 不存在。out 行因此没有伪造 e2e PASS。去向依据当前方案 §9:527 M2（本体/布局/黑名单/负向）、:528 M3（顶栏）、:530 M5（相似簇/DPY）、:542 消费顺序；并与当前交活报告逐行去向核对。此处登记的是同批后继施工段，不把它们滥记成“待依赖”。真正跨批 P 日期依赖只按 @B02 604/609 记。

## 4. C2：证据可复现与全套测试

M1 三件 unit、五件 integration 共八个文件全部另跑一遍，不以名称抽样替代全量。命令如下（顺序不影响发现集）：

```text
node --test tests/integration/waterfall/binding.test.js tests/integration/waterfall/prefs-restart.test.js tests/integration/waterfall/routes.test.js tests/integration/waterfall/sort-key.test.js tests/integration/waterfall/view.test.js tests/unit/waterfall/filter.test.js tests/unit/waterfall/paging.test.js tests/unit/waterfall/sort-key.test.js
```

实际 stdout 原文：

```text
✔ 640 否认后独立建档默认勾选 (177.7733ms)
✔ 648 重启恢复筛选模式与白名单按键值校验 (198.701ms)
✔ 651 位置锚点 (134.8063ms)
✔ 696 资源管理器定位 (301.0041ms)
✔ M1 端点：GET /api/waterfall、GET /page、POST /refresh (1467.9462ms)
✔ 643 展示来源PYD（含 B05-R6） (239.3005ms)
✔ 640 首次收录默认勾选 (132.5717ms)
✔ 642 posted_at 写入链 (219.717ms)
✔ 646 同PID各页独立卡片 (168.8394ms)
✔ 649 勾选名单持久 (193.5181ms)
✔ 667 生产调用链 (180.8363ms)
✔ 112 筛后逻辑分页边界 (1165.5093ms)
✔ 114 超大页归末页原子提交 (1257.5743ms)
✔ 115 冻结与刷新替换 (162.8751ms)
✔ 4 黑名单经 ui_pref 生效（不删数据） (158.4271ms)
✔ 645 已删除态 (127.9267ms)
✔ 650 后台更新保位 (1425.3453ms)
✔ 642 再访问回填真实上传日期（R01：revisited／versioned／无日期不清空） (164.3534ms)
✔ R02 展示来源取值消费可用来源行（失效行不污染日期/ID） (153.794ms)
✔ 672 普通批次更新保位（整轮重排例外随 688/M5） (149.7626ms)
✔ 666 平台内ID序（入库顺序与平台ID序相反） (148.1392ms)
✔ 4 黑名单只隐藏不删数据 (3.5919ms)
✔ 641 两谓词互不等价 (0.4434ms)
✔ 645 已删除态可辨识标签 (0.613ms)
✔ 113 固定40与末页 (2.1132ms)
✔ 112 筛后分页边界（纯函数面） (0.3579ms)
✔ 114 超大页归末页（确证后）与未确证如实报 (1.7409ms)
✔ 642 上传日期非created_at (2.6266ms)
✔ 647 p0p1连续与簇优先 (2.506ms)
✔ 659 补扫不置顶 (1.2205ms)
✔ 666 平台内ID序与PYD并列 (0.5372ms)
✔ 667 全局旧到新PYD稳定ID (2.0016ms)
✔ R02 来源行选择：日期/ID 只消费展示来源的可用行 (0.4058ms)
✔ 674 不置顶 (0.3055ms)
ℹ tests 34
ℹ suites 0
ℹ pass 34
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6620.5732
```


本次八件测试 exit=0，wall=6.719 s。注意：用例名称中的“簇优先”不等于已验证 M5 簇规则，表中已拆出缺段；同理没有把普通更新保位用例改称整轮重排例外已通过。


完整测试入口实际命令：

```text
TEMP=D:/tmp/b05_m1_second_r4 TMP=D:/tmp/b05_m1_second_r4
node --import file:///D:/tmp/b05_m1_second_r4/readonly-temp.mjs --test
```

环境适配说明：`tests/unit/platform/config-boundary.test.js:50` 的既有用例在 process.cwd() 下创建 `.tmp-b02-cfg-*`。为遵守仓库只读，预加载器仅把这一精确 `mkdtempSync` 前缀移到 TEMP；没有筛掉测试、替换产品模块、改业务数据或断言。该适配代码随本轮证据保留，可审查。全套 928 条实际执行，未用历史输出顶替；未在仓库默认位置另跑无适配命令以制造临时文件。

```text
✔ 410 暂停后按剩余时间续算，不重新计满 5 秒（失败态复用同一计时器） (1.2439ms)
ℹ tests 928
ℹ suites 0
ℹ pass 927
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 30310.2027
```


exit=0，wall=30.438 s。完整 stdout/stderr：`test-stdout.txt`／`test-stderr.txt`。唯一跳过项如实保留：

```text
r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过） # SKIP
```

该跳过不涉及本轮 M1 锚点、日期、来源选择或分页断言，没有将其计作 pass。

## 5. C3—C9 与其余 gate

### C3 单一实现：成立（仅现有 M1 段）

逐件读 waterfall 九文件及 posted_at 的适配器→recordFetcher→backfill→admission 链。日期单位转换唯一定义在 `platform/adapters/yandere.js:22#toPostedAtMs`，D 只 import 该符号；入库归既有 admission，INSERT 在 :49，已有行实际响应日期 UPDATE 在 :117，同一职责而不是第二写路径。排序键由 `sort-key.js:18#selectedRowOf` 选可用来源行；postedAtOf/sourcePidOf 消费它，view:33 只有一次全局排序；无后续二次排序/置顶。

过滤权威 filter.js；分页常量/切片归 paging.js；快照提交/锚点归 snapshot.js。`buildView` 在排序成功之后传 initialPage 给 freeze，snapshot.head(page) 同时生成 page 与切片；没有 post-hoc 覆写页码。waterfall/ 的 SQL 写入扫描为 0，未写 work/work_source/下载状态，未建立第二张来源日期表或 per-work downloaded 字段。

```text
rg -n '\.sort\(' src/server/waterfall
src/server/waterfall/view.js:33: .sort((x, y) => compareWorks(x.key, y.key))
rg -n 'INSERT INTO|UPDATE |DELETE FROM' src/server/waterfall
MATCHES=0 EXIT=1
```

### C4 分层与调用方向：成立

按 import/from 扫描并实际读 imports：

```text
DOMAIN_TO_WEB MATCHES=0 EXIT=1
WEB_TO_SERVER MATCHES=0 EXIT=1
```

waterfall/ 仅依赖域内纯函数和经注入的库/发布门槛/偏好/优先级依赖，未 import web；web 未 import server。真实组合根 `main.js:48` 导入、:312 构造 createWaterfallRoutes，routes.js:26 自建域内仓储/视图/reveal；测试不是唯一装配路径。startup 在 main:270 构造，:348/:349 启动调用，startup:11 调 rounds.ensureStartupRound，未形成第二开轮入口。

### C5 迁移 016：成立

本席新建内存真 SQLite，用当前 migrate 连跑两次；比较 sqlite_master，检查列与索引；无第二迁移修缮基线。



```text
MIG016 {"first":16,"second":16,"schemaEqual":true,"postedColumns":1,"type":"INTEGER","index":"posted_at"}
```


两次返回 16，schema 完全相同；一个 INTEGER posted_at 列，一个对应索引。016 可执行 SQL 就是 ALTER TABLE + CREATE INDEX；旧注释指向已删宿主问题单列观察项，不把注释当可执行接线。

### C6 逐文件 20 KB 与文件边界：成立

已对 src/tests 全部 375 件逐件执行 GNU `stat -c "%s %n"`，不是只信 manifest 宽度或 count。完整 375 行记录见 `stat-every-file.txt`（包括全部 357 件代码扩展名文件），12 扩展名为 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html。随后亲跑 PowerShell 指定命令，唯一超过 20000 B 的文件是非代码 JSON。

```text
ORIG_MAIN=19906
STARTUP=1317
FOLDED_MAIN=20056
OVER_20K=56
FOLDED_SYNTAX_EXIT=0
FOLDED_COMMENTS_REMOVED=True
STAT_FILES=375 CODE_FILES=357 CODE_COUNT_GT20K=0
MAX_CODE=(19906, 'src/server/main.js')
NON_CODE_GT20K=[[266981, "src/server/pinyin-table.json"]]
```


```text
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
src/server/pinyin-table.json 266981
CODE_COUNT_GT20K=0
```

本轮改动及新增代码的每件实测值见 §7 的 30 件表；其中 main.js=19906、view.test.js=19525，是应关注的较大文件。startup/fixture 已逐行登记到方案；posted-at.js/services.js 均已折回并删除，无额外保留兼容层。当前没有压缩/代码生成绕过、阈值上调或 --no-verify 证据；构建生成物只在临时目录，不计作源码拆分。

### C7 四校验器：全部亲跑通过


`node tools/verify-batch-plan.mjs`；exit=0，wall=0.609 s。
```text
PASS V1–V7
```


`node tools/verify-schedule.mjs`；exit=0，wall=0.906 s。
```text
PASS S1 行格式 — 55 项
PASS S2 项内无重复
PASS S3 跨项/跨批重复
PASS S4 覆盖完整 — 漏 0 条；多 0 条
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
```


`node tools/verify-batch-table.mjs B05`；exit=0，wall=0.282 s。
```text
PASS T1 行数 — 表 153 / 计划 153
PASS T2 seq 序列 — 153 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
SKIP T6 无 fill.json
统计：（待填） 153
PASS BATCH-TABLE B05
```


`node tools/verify-readers.mjs`；exit=0，wall=1.813 s。
```text
PASS ZERO-READER keys=856
```


plan/readers 完整原文分别保留在 `plan-stdout.txt`、`readers-stdout.txt`。ZERO-READER 是静态守卫，不能替代 R02 来源行选择或 R04 可达性人工/运行复核。其 TEST_ONLY 列也已读到；currentHead 的实际调用者是冻结失败回归测试，两个筛选谓词亦为本阶段约定的领域纯函数测试面，不声称它们均已有 UI 生产调用。

### C8 未越界／账目与方案：成立

独立哈希见 §2。rule-table 153 数据行，四判定列合计 612 个“（待填）”；每行恰四个，未越权填判；fill.json 不存在。方案当前字节和哈希等于正式变更登记件；与 143224 B 范围基线逐字节比较仅三组 diff、四处申报编辑，完整 §7 与 §9 均未改。账目、ledger、tools、方案在本席开工/收工 size/hash/mtime 均未动，git status 全量原文也一致。

```text
RULE_TABLE_ROWS=153
RULE_TABLE_PENDING_CELLS=612
RULE_TABLE_ALL_ROWS_HAVE_FOUR_PENDING=True
FILL_EXISTS=False
```

### C9 无补丁套补丁：成立

F1 修在 freeze 的初始页契约，由同一 head 取 items，不覆盖返回页码；F2/R02 修在权威排序键来源行，不加第二排序；R01 在既有 admission 事务内、所有既有行返回分支之前消费实际响应的非 null 日期，不靠回溯迁移/本地时间兜底；F3 未伪造 P 日期。R03 按职责折回两件、正式登记两件，保留的 startup 是实际启动编排边界。R04 删除不可达分支，没有为测试凭空添生产调用方。

### 构建：亲跑通过

```text
npm run build -- --outDir D:/tmp/b05_m1_second_r4/build --emptyOutDir
```

```text
> r275-browse@0.1.0 build
> vite build --outDir D:/tmp/b05_m1_second_r4/build --emptyOutDir

vite v5.4.21 building for production...
transforming...
✓ 580 modules transformed.
rendering chunks...
computing gzip size...
../../../../../tmp/b05_m1_second_r4/build/index.html                   0.44 kB │ gzip:  0.31 kB
../../../../../tmp/b05_m1_second_r4/build/assets/index-DYp22z-n.css  753.04 kB │ gzip: 91.24 kB
../../../../../tmp/b05_m1_second_r4/build/assets/index-DPsdcWdv.js   302.68 kB │ gzip: 91.21 kB
✓ built in 20.82s
```


exit=0，wall=27.531 s；Vite 自报 20.82 s。Sass 依赖弃用警告保存在 build-stderr.txt，未当成运行失败。输出只在本轮临时目录，未写仓库 dist。


## 6. 前五轮阻断条件最终复核（重新运行）

独立脚本 `node D:/tmp/b05_m1_second_r4/own-probes.mjs` 使用当前领域工厂、临时真库、本地假 Y/D/P HTTP 服务；没有从末端直接补日期。当前最终脚本/输出均已保存，exit=0：

```text
F1 {"total":46,"page":2,"items":[41,42,43,44,45,46],"anchor":{"workId":43,"page":2},"containsAnchor":true}
F2 {"localWorkIds":[2,1],"sourcePids":["100","900"]}
643_MULTISOURCE {"before":[2,1],"afterPUnavailable":[1,2],"usesSelectedSourceDate":true}
R02 {"platform":"Y","postedAt":50,"sourcePid":"22","sameAvailableRow":true}
R01 {"before":{"id":1,"posted_at":null},"after":{"id":1,"posted_at":1700012345000},"revisited":1}
642_D_HTTP_CHAIN {"iso":"2020-02-03T04:05:06.000Z","posted_at":1580702706000,"expected":1580702706000}
F3 {"recordHasPostedAt":false,"posted_at":null,"requests":["/ajax/illust/88/pages"],"classification":"partial -> @B02 seq 604/609"}
MIG016 {"first":16,"second":16,"schemaEqual":true,"postedColumns":1,"type":"INTEGER","index":"posted_at"}
648_651_PROCESS_RESTART {"writerExit":0,"readerExit":0,"persisted":{"prefs":["strict","43"],"selected":[1]}}
PASS OWN-PROBES F1 F2 F3 R01 R02 MIG016 RESTART
```


| 项 | 本轮重新取得的事实 | 本轮结论 |
|---|---|---|
| F1 位置锚点 | 46 张、锚点 workId=43，在第 2 页，items=[41…46] 确实含 43；view:47 把页传给 freeze，snapshot:13#head 同源切片；先前“page=2 而 items 仍第 1 页”的条件当前不能复现 | 闭合 |
| F2 平台 ID 并列 | 先入库 PID900，后入 PID100，同日期同平台，当前 workIds=[2,1] / PIDs=[100,900]；另有 P 失效后来源/日期重新选择引起两个作品排序反转的实证；不以本地自增 ID 打破并列 | 闭合 |
| F3 P 日期 | 成功请求 /ajax/illust/88/pages，没有 pagesPending，产物确实无 postedAt、库内 null；与 report:162—180、receipts:25—29 都写 @B02 604/609 且不得整行计642已实现一致。没有用失败网络/假夹具替代成功采集后的检查 | 如实 partial、归属齐；闭合的是“不得冒充实现”的条件，未宣称 P 日期已实现 |
| R01 已有来源行日期 | 同一 work_source.id=1，首次 null；下一次真 HTTP 原站 created_at=1700012345，回填1700012345000；revisited=1。额外当前集成测试同时覆盖 versioned 回填与无新日期不清空已有值 | 闭合 |
| R02 平台/日期/ID 同源 | 永久失效 Y11/100 与可用 Y22/50 同时存在时，结果 (Y,50,22)；当前生产 view 测试和纯函数测试均复跑通过，私有 selectedRowOf 是两字段共用的行选择点 | 闭合 |
| R03 文件边界与正式范围变更 | 两件已折回消失、两件在当前方案具名且实测1317/4631；真实main19906≤20000；折回复算20056/超56，语法通过。见下专项与方案新旧字节 diff | 闭合 |
| R04 不可达校验 | prefs 中 typeof action 检查=0、default 分支=0、pref_not_found=0；唯一生产调用 task-routes:64 前 :56 已 checkKey。未知 key→404 的现有路由用例仍通过 | 闭合 |
| R05 漏申报 | 以保留的旧 receipts 字节副本独立复算2056/2a3d…，现2245/7a742…；逐行 diff 的三种语义变化均在 fix-r4:47—63 点名，:22—24 明认旧句错误，:40—44 五行引用逐句相等 | 闭合 |

### R03 正式变更与折回专项

这里核变更链的文件身份与实际登记，不拿审核末行 PASS 当功能证据。提案→整改→变更一审 r1/r2→变更二审文档均在树内；整改和后续审查文档中的当前方案完整 SHA 与本席计算相同。当前方案比具有正确旧指纹的字节副本只多四处声明编辑，绝非仅靠提案自称。

```text
PLAN_CHANGE_BASE 143224 484d5c4b9a28d89a9afe5a732cbb8318fcd5a79a1de034cc2bdf8a72ebffe606
PLAN_CHANGE_CURRENT 144652 ac78309efbd778e660d7cde1176eb7c52b54a3648eb6c69a254cc9783f044227
PLAN_CODE_MODULES {"waterfall":9,"crawl":1,"similarity":4,"dpy":4,"preview":3} SUM=21
```

完整 `scope-diff.txt` 有三个 @@ 区块，四个内容点：§3.1 新 startup 行、折回量化注、合计20→21、§14.2 fixture 行；净+1428 B，§7/§9 不变。`:16` 四新域20仍真，`:161` 服务端21包含既有 crawl拆出1，迁移3另计。

| 原争议文件 | 当前实物/登记 | 职责、调用方、体积 |
|---|---|---|
| platform/adapters/posted-at.js | 不存在；转换折回 yandere.js:22，D import 同一符号 | 无第二转换定义；无保留旁路 |
| waterfall/services.js | 不存在；装配折回 routes.js:26 | main:312 是生产消费方；现 routes=4014 B |
| crawl/startup.js | 方案:142，预算实测1317 B；真实也是1317 B | 启动轮登记/恢复编排，main:270 构造、348/349调 register；折回20056超过硬阈值，非人为再压缩 |
| integration/waterfall/_waterfall-fixture.js | 方案:719，预算实测4631 B；真实也是4631 B | 装配临时真库与播种；四件 I/view/sort-key/routes/prefs-restart import；预拆边界“装配/播种”具名，未预建未来文件 |

本席折回脚本把 register 体按实际绑定内联回 main、合并 import、移除相邻折回说明注释，写临时文件并 node --check；输出在 §5，无压缩或业务删减。main 当前体积19906与方案 ORIG 快照19888的差异见观察项，不掩盖超限决策不变量20056/56。


| 链上文档 | 当前 B | 本席 SHA-256 |
|---|---:|---|
| `artifacts/B05/plan-change-r1.md` | 14358 | `a0c2ec68cb7abfe5f3c2e19376db0c0121b79c913dc33517ac8f1e5c2a893331` |
| `artifacts/B05/plan-change-fix-r1.md` | 7237 | `eaec93750f9faf140a33bee7d683b529bce1bff09b5043d7cc7df9024facc19d` |
| `artifacts/B05/plan-change-review-r1.md` | 11473 | `41b66e030b7af9518581b3db2424bb9e7358ada07b973aa307962d2941259b91` |
| `artifacts/B05/plan-change-review-r2.md` | 12094 | `bcbb3a79f5473ff173d21e21f0037a0f011b6836d1f7e56211a48d4bc2de7a17` |
| `artifacts/B05/plan-second-review-r4.md` | 59266 | `a3f4c261e05dea7b95fbfa104bf6cbb4797e66e92445f43109bc9fabbd32d441` |


### R04 的现行 grep 与调用链

```text
R04_TYPEOF_ACTION_CHECKS=0
R04_DEFAULT_BRANCHES=0
R04_PREF_NOT_FOUND=0
src/server/crawl/task-routes.js:64: return { key: params.key, value: prefs.set(params.key, validatePrefValue(params.key, body?.value)) };
src/server/waterfall/prefs.js:34: export function validatePrefValue(key, value) {
```

:22—23 checkKey 统一做键白名单，PUT:56先调用，:59分派 task_split_ratio，余下 :64 调 B05 值校验；Object.entries 的 key 已是字符串，:62只保留空动作名真实值校验。没有旧不可达分支或伪造调用方残留。

### R05 申报形态与消费端反证

AGENTS.md“证据只增不改”约束下，新加等同清晰的补充申报是有效的补正载体；不要求通过改写历史报告消除历史错误。当前 fix-r4:18—24明确引旧句、认错、点全路径；:30—33列前后数；:47—63列跨批定性、转换宿主、642记账红线三个改动。读消费者应以当前补正后的完整交付包为申报面，而不是明知有补正仍只取旧报告一句。

本席还找到了临时保留的**旧字节副本** `D:/tmp/b05_m1_second_r2/pre-r2/artifacts/B05/evidence/receipts.md`：只用它复算字节与 diff，不引用上轮审核结论。原树无旧版本不妨碍本次利用具备已知指纹的字节副本核实。

```text
RECEIPTS_BEFORE 2056 2a3d2cad610e57b72a0581ef52b8ff14992d212c9e8701b91aed98ad6dbb7f59
RECEIPTS_AFTER 2245 7a74201ee65834c91e81b2d137dd402b13fcb57b6bed825b49ed3f5fcadd5089
RECEIPTS_QUOTE_25_29_ALL_EQUAL=True
```

```text
--- old/receipts.md
+++ current/receipts.md
@@ -22,7 +22,9 @@
 
 ## 跨批登记（M1 段无新增三列项）
 
-- seq 642 的 P 侧日期缺口属**批内偏差**（见 `m1-report.md` §5-1），不是跨批 `@Bxx` 待依赖——
-  Y/D 完整生产链已闭环、排序链乙段成立；P 侧补录接线随其生产消费链（604/609 再访问覆盖）落地时
-  走同一 `toPostedAtMs` 权威符号，无需新迁移、无新机制。
+- seq 642 的 P 侧日期缺口属**待依赖 @B02（seq 604/609）**（r1 整改改判，见 `m1-report.md` §5-1；
+  原「批内偏差」定性作废）——Y/D 完整生产链已闭环、排序链乙段成立；P 侧取日期须对每个 illust
+  加一次 `/ajax/illust/:id` 详情请求，属 B02 采集面（604/609）的消费接线，接入时走同一
+  `toPostedAtMs` 权威符号（现宿主 `yandere.js`，R03 折回），无需新迁移、无新机制；
+  账上 642 不得整行记「已实现」。
 - §10.4 预期待依赖各项（689/704—706/REQ-D019-1 等）均属 M2—M5 范围，M1 不涉。
```


report:30及:162—180、receipts:25—29、fix-r4:47—63三者均指向：Y/D链已交付、P待依赖@B02 604/609、转换宿主yandere.js、642不得整行记已实现；本次独立探针得到同一事实。不存在仍从已删 posted-at.js import 的生产消费方。016中的旧**注释**另列观察项，未当成调用链失配。

mtime 亲算：receipts 2026-11-15T19:21:30.837196，fix-r2 19:22:45.091457，fix-r4 21:14:29.597427；三者均与开工/收工快照相同，本席没有重写任何一份历史报告。

## 7. 申报面完备性与实际文件 delta

以 `D:/tmp/b05-exec-m1-baseline.txt` 的355件清单为施工前字节指纹基线，先独立复算其23570 B及完整 de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe，再与当前375件清单比较。全路径按实际列出，结果新增20、修改10、删除0；该比较是 M1 开工→当前的范围，不是 HEAD→当前。

申报面取当前交活报告＋整改r1/r2/r3/r4＋正式方案变更/整改的并集。逐项核内容：日期已有行 UPDATE 由 fix-r2:R01认领；来源行选取由 R02认领；两件折回/两件登记由R03及正式变更认领；不可达检查删除由R04认领；rounds注释由 plan-change-fix-r1:39—56认领；report四处同步由fix-r3认领；receipts由fix-r4补列。没有把只命中一个文件名当作全部内容已核的替代。

```text
DELTA_NEW=20 MODIFIED=10 DELETED=0
DECLARATION_MISSING=[]
WEB_FILES_CHANGED=0
```

| 实际变动路径 | 类型 | 当前实测 B | 主要申报处 |
|---|---|---:|---|
| `src/server/crawl/startup.js` | new | 1317 | m1-report.md:87 |
| `src/server/db/migrations/016_waterfall_meta.sql` | new | 858 | m1-report.md:88 |
| `src/server/waterfall/filter.js` | new | 2154 | m1-report.md:79 |
| `src/server/waterfall/paging.js` | new | 1564 | m1-report.md:80 |
| `src/server/waterfall/prefs.js` | new | 5000 | m1-report.md:84 |
| `src/server/waterfall/repository.js` | new | 4935 | m1-report.md:83 |
| `src/server/waterfall/reveal.js` | new | 1189 | m1-report.md:86 |
| `src/server/waterfall/routes.js` | new | 4014 | m1-report.md:85 |
| `src/server/waterfall/snapshot.js` | new | 3890 | m1-report.md:81 |
| `src/server/waterfall/sort-key.js` | new | 4515 | m1-report.md:78 |
| `src/server/waterfall/view.js` | new | 3603 | m1-report.md:82 |
| `tests/integration/waterfall/_waterfall-fixture.js` | new | 4631 | m1-report.md:92 |
| `tests/integration/waterfall/binding.test.js` | new | 1985 | m1-report.md:96 |
| `tests/integration/waterfall/prefs-restart.test.js` | new | 3960 | m1-report.md:95 |
| `tests/integration/waterfall/routes.test.js` | new | 5076 | m1-report.md:97 |
| `tests/integration/waterfall/sort-key.test.js` | new | 2457 | m1-report.md:94 |
| `tests/integration/waterfall/view.test.js` | new | 19525 | m1-report.md:93 |
| `tests/unit/waterfall/filter.test.js` | new | 2963 | m1-report.md:90 |
| `tests/unit/waterfall/paging.test.js` | new | 2378 | m1-report.md:91 |
| `tests/unit/waterfall/sort-key.test.js` | new | 6423 | m1-report.md:89 |
| `src/server/crawl/repository.js` | modified | 19819 | m1-report.md:105 |
| `src/server/crawl/rounds.js` | modified | 3637 | plan-change-fix-r1.md:39—56 |
| `src/server/crawl/task-routes.js` | modified | 3409 | m1-report.md:104；m1-fix-r2.md:R04 |
| `src/server/identity/binding.js` | modified | 13645 | m1-report.md:106 |
| `src/server/main.js` | modified | 19906 | m1-report.md:103；plan-change-fix-r1.md:21—37 |
| `src/server/platform/adapters/danbooru.js` | modified | 2478 | m1-report.md:107；m1-fix-r2.md:R03 |
| `src/server/platform/adapters/yandere.js` | modified | 4923 | m1-report.md:107；m1-fix-r2.md:R03 |
| `src/server/platform/works/admission.js` | modified | 13838 | m1-report.md:109；m1-fix-r2.md:31—38 |
| `src/server/platform/works/backfill.js` | modified | 7679 | m1-report.md:108 |
| `tests/unit/platform/m7-negatives.test.js` | modified | 8992 | m1-report.md:110、181 |


证据目录现有10件（m1-node/gate、两轮red/green/full-node及P探针、receipts）均在交活/整改单有具名引用；`final-audit-output.txt`保留各件字节和引用行。报告/变更链新增文档本身具名挂接在这些报告中；没有把前轮新增审查报告当产品实现。本轮自有所有新增文件都位于 D:/tmp，不进入仓库 delta。

| 四层检查 | 本轮结论 | 当前直接证据 |
|---|---|---|
| I1 改动完备性 | 成立 | 355→375清单逐件比较，30件范围均有申报；receipts三处补正实比；当前方案四处diff可复算，审查时仓库零新增/改动 |
| I2 红→绿复现 | 成立 | F1/F2/R01/R02当前探针与M1测试；R04 grep=0；R03当前体积/折回/登记；F3以真实partial归属消除冒充；R05实际字节diff与新增补正齐 |
| I3 消费端反证 | 成立 | main→routes→view→单一比较器/快照；admission消费响应日期；旧转换/装配文件无生产import；016可执行列与读面一致；report/receipts/补正的642归属一致 |
| I4 审核资格 | 本轮本来就是全量轮，成立 | 未用增量资格缩小范围，全部39行、全套gate、迁移/大小/范围/历史红条件均重新检查；未重新审核B05全部153行方案内容为功能实现 |

## 8. 观察项（不计入阻断数）

| 编号 | 观察 | 实际影响/边界 |
|---|---|---|
| O01 | 方案:159 ORIG_MAIN=19888 为提案时快照；现19906，差18 B注释 | 当前 FOLDED=20056/超56仍能精确复算；plan-change-fix-r1:37/72已有解释。不是另一个功能值或第二实现 |
| O02 | 016:5注释仍指 platform/adapters/posted-at.js，:6只称INSERT | 文件已删，实际共享宿主yandere.js；已有来源UPDATE在admission:117。注释未参与迁移/生产import，列/索引与运行均正确，属指针散文滞后 |
| O03 | 方案§10.3把 B05-R6名称/标签消费列M1；现测试注释指M2，只断言两维序表没变 | 没有将该断言冒称 UI消费已交付；643的读模型image/date段与M2未交付段明确分账。该散文时点不抹去M2的实际欠账 |
| O04 | “647 p0p1连续与簇优先”等用例标题比当前断言宽；672计划名含重排例外而当前名只普通保位 | 已读断言并在39表记partial，簇/DPY/整轮例外均去M5，不以用例名称充当缺段实现 |
| O05 | receipts补正称其改动“记录层”，以及旧件无法复算的叙述 | 依赖定性属于内容判断，不以该标签免审；本席已对真实内容全量核。旧件不在工程树，但临时副本可复算，已实际补足，而非引用旧审核数字 |
| O06 | m1-report:92“§14.2未列名的集成夹具”仍保留早期描述 | 当前方案:719已具名且字节一致，实际范围已合法登记；旧括注未复活清单外文件 |
| O07 | 非代码 pinyin-table.json=266981；全测试1条环境跳过；build有依赖Sass弃用警告 | 均如实列明。JSON不在12扩展名范围；跳过未计pass且不涉及M1证据；构建exit0 |

阻断项：无。没有以措辞、快照时点或未到里程碑的UI测试缺席另增阻断；也没有把任何未亲验项计作已验证的完整seq。

## 9. 五项最高要求逐项认定

| 最高要求 | 本轮认定 | 本轮证据 |
|---|---|---|
| 1 功能完整 | M1阶段成立；不宣称全批153行或39行完整UI均完成 | 39/39逐行原件＋方案义务核对；M1八件34/34；独立日期/锚点/来源/重启探针；全gate绿；18partial/13out逐行去向，P明确@B02 604/609；未填终态账 |
| 2 模块化 | 成立 | waterfall不import web，web不import server；领域测试脱离UI；375逐文件stat、357代码≤20000；main19906；startup/fixture职责登记及真实调用链；未靠压缩/生成避限 |
| 3 禁止补丁套补丁 | 成立 | 日期转换一个定义、admission一个写者职责、selectedRowOf一个来源行选择、compareWorks一次排序、paging/snapshot单一契约；两多余文件折回删除；无修缮迁移/后置覆盖 |
| 4 禁止不存在的判定/校验 | 成立（本轮已交付面） | R04实际多余分支=0、上游checkKey为唯一键域边界；真实路由/启动/测试消费可见；未预建相似簇/DPY/未锁定模式枚举或未来额外端点；四守卫亲跑 |
| 5 修改空间 | 成立，附观察项 | PAGE_SIZE唯一常量、可用来源行共用选择、真实日期单转换点；UI/领域分层；修改既有行日期只落admission事务；报告/登记/probe的642事实一致，散文快照滞后如实单列 |

五项按同一当前候选同时认定；没有用功能正确抵结构问题，或用结构正确补未交付功能。该结论只适用于M1交付段及明确分账的归属，不构成终局勾选。

## 10. 本席未验证到的

1. 未验证到不存在的 M2/M3 UI/e2e、layout-model 可见窗口/固有比例、浏览器 F5、下载角标即时更新、画师搜索/全选/ID入口等实际界面负向枚举。已经逐行记out/partial及去向，未计PASS。
2. 未验证到尚未交付的 M5 相似簇、DPY标记点独立成败及真正整轮重排例外，归属同表；未拿当前页序/普通保位测试冒充。
3. P侧真实上传日期仍未采集；本席在成功页HTTP链上亲见null。没有连接真实Pixiv/Y/D站点/生产凭据，网络证据只来自本地假站点真socket及实际生产工厂。D ISO和Y秒日期均另外从真实适配器管道核到数据库。
4. Explorer动作亲验到真实路由与spawn数组参数断言，未实际弹出资源管理器；该动作不是39行新增浏览器验收的替代。
5. 全测试唯一路径环境跳过项未验证，原名/原因见§4。只读预加载器仅迁移一处测试临时目录；未在原仓路径另跑无适配的同一套用例。
6. 施工前清单证明文件级变动集合；并无一份完整的“所有历史时刻仓库字节快照”供本席重新运行早期红态，也未尝试checkout历史分支。历史红条件在当前候选重新构造，当前实测为绿/如实partial；未声称重新运行过旧程序。
7. 未实施536+19行终局勾选，未复判B05所有153条为代码已实现，也未重做B03/B04全量验收。不是本次M1收口门槛。

## 11. 可复跑证据索引与报告落点

所有路径相对 `D:/tmp/b05_m1_second_r4/`：

- `manifest-open.txt`／`manifest-close.txt`、`objects-open.json`／`objects-close.json`、`readonly-compare.json`、开/收工git-status：候选及只读守恒。
- `obligations-and-tests.py`、`obligations.json`、`original-rules.json`、`m1-stdout.txt`：39行来源和八件M1测试。
- `run-gate.py`、`readonly-temp.mjs`、test/plan/schedule/table/readers/build 的 stdout/stderr/result：所有gate的当前原文、exit和耗时。
- `own-probes.mjs`／`own-probes-output.txt`：F1/F2/F3/R01/R02、多来源切换、D ISO生产链、迁移两次、真跨进程恢复。
- `fold-and-size.py`、`folded-main.mjs`、`stat-every-file.txt`、`sizes.json`：独立折回计算与逐件体积。
- `delta-source.json`、`final-audit.py`、`final-audit-output.txt`、`declaration-map.json`、`receipts-diff.txt`、`scope-diff.txt`：申报面/消费者/真实字节差异。

本席最终报告：`D:/tmp/b05_m1_second_r4/m1-second-review-r4.md`。未写仓库受审文件。以下末行为本轮结论。

SECOND_REVIEW: PASS/0
