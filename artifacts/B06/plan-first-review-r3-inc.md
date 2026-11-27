# B06 施工方案 · 一审增量 r3

被审对象＝`artifacts/B06/plan.md`（唯一）。本轮只判整改 r3 是否闭合二审全量 r1 的 E01—E15，加回归面与 I1—I4；判据回 `artifacts/B06/rule-table.md`、`D:/tmp/b06-obligations.md`、`artifacts/B06/plan-second-review-full-r1.md` §E01—E15 与指定源码，不引用 r1／r2 结论免检。

## 对象指纹（盘上实测）

| 口径 | 实测 | 对照 |
|---|---|---|
| 整文件 | 70769 B / 351 LF / SHA-256 `73a2209446f4a24fc37899e471e72d76c1c74c2b12f953d2386a43d72859c63f` | 与派单一致 |
| 正文（去末行 DONE 及其前导 LF） | 70660 B / 350 行 / SHA-256 `acc37208cad2a47e97dda67d4511d4feefc4f542297f2d76c39c33b2e499b26d` | 与末行自指自洽 |
| 末行 | `PLAN_B06: DONE bytes=70660 lines=350 sha256=acc37208…`，全文唯一 | 派单写「末行 bytes=70661」，盘上为 70660 且三值自洽——按「以盘上实测为准」记录差异，非方案缺陷 |
| 编码 | CR=0、U+FFFD=0、BEL=0、其余 C0=0 | 通过 |
| 增量基线 | `D:\tmp\b06-srfull-r1-before.md` 实测 47888 B / SHA-256 `96cb79dd15538557b5e17700bdec4fa3f737204a1950c28cb8e27b75f174dc9e`，与 r1 报告 §对象表指纹一致（派单称「无独立快照」，实测存在） | 本轮 diff 按该真实快照计算 |

## E01—E15 逐条复判

| 编号 | 结论 | 改后行号 | 原反例是否转绿（挡住的行） | 第二实现 |
|---|---|---|---|---|
| E01 | 闭合 | §2.1 L114、§1-89 L29、§4 L179–180、§6-89 L257、§6-1066 L319、§7-13 L339 | 转绿。慢链跨 30s 整体超时反例被 L114（同一函数 `options.stream`：onChunk 逐块交付、计时改块间停滞、无总时长上限、不并排另起 fetch）＋L257②（每秒供块跨 30s 仍成功）挡住。入口＝http-get 唯一通道（现源 `http-get.js:47` 单函数核实）、缓冲＝onChunk 分块交付＋writer 分块落盘（不再整体 `arrayBuffer()`）、失败回滚＝停滞 >30s 失败进既有退避＋临时文件即弃（L109/L52）——三处具名。扫描键集补 `64 * 1024 * 1024|30 * 1000`、扫面含 `src/server/platform/http-get.js`（L257）。小版候选来自适配器公开输出（现源 `yandere.js:68`/`danbooru.js:40`/`pixiv.js:69` 锚点核实），`lossy:true` 消费方＝DownloadPanel 任务行 | 无——同一函数可选参数，无旁挂 fetch |
| E02 | 闭合 | §1-71 L22、§6-71 L250 | 转绿。「PreviewImage 图片容器加 title 标注临时回退」被 L250 挡住：扫描面扩为四文件（含 `PreviewImage.vue`＋宿主 `PreviewDialog.vue`，现源 `PreviewImage.vue:16–26` 图片节点、L10 `preview-canvas` 核实），运行断言挂载完整预览并清点图片容器 DOM 属性/子节点 | 无——只收紧断言口径 |
| E03 | 闭合 | §1-77 L24、§1-80 L26、§4 L167/L181、§5.1 L221、§5.2 L231/L235、§6-77 L252、§6-80 L254、§6-721 L271、§6-742 L292 | 转绿。①提供顺序：format.js 改 M1 交付（L24/L26/L221/L231），消费方 721/742/77/80 全部在 M1 或其之后；②动态 AVIF 出口：分类自 `hd.js` 迁入 format.js 单点（现源 `hd.js:91–97` 只判 zip/GIF/WebP、L185–188 成功返回——反例在现源可达），hd.js 改消费方；③端点级：L252 以真实 `/api/preview/hd` 与封面端点走五格式 fixture，动态排除边界两侧样本齐（动态 AVIF/动态 GIF/静态 GIF/动态 WebP/ugoira）——非只写「支持」 | 无——迁移而非复制，分类单点 |
| E04 | 闭合 | §1-708 L30、§1-717 L33、§1-733 L55、§1-796 L74、REQ-D019-1 L96/L322、§4 L191–200/L206、§6-708 L258、§6-717 L267、§6-733 L283、§6-796 L302 | 转绿。「点击落入空方法/无挂载点」被挡：每个入口具名生产消费链——CardActions→WaterfallCard（L193）→Masonry（L195）→WaterfallPage→api.requestDownload（L201，单一封装点）；TopBar.vue:148 占位（现源核实该行确为「尚未建立（@B06）」）改开面板＋App.vue 模态宿主（L197/L198/L33）；ViewFilterControl 补回按钮→RestorePanel（L74/L199）；CardContextMenu 清理入口（L63/L200）；PreviewDialog 经同一 api 封装并删除 `WaterfallPage.vue:381` 空方法与绑定（现源 L68/L381 核实）。D019-1 补实鼠标悬停＋2/3/4 距离顺序（L322） | 无 |
| E05 | 闭合 | §2.1 L107、§1-723 L45、§1-728 L50、§6-723 L273、§6-728 L278 | 转绿。「失败退避态重复点击新建第二任务」被 L107 挡住：键存活期＝任务对象存在期间，排队/运行/失败退避/线路等待四态均占键，键移除仅成功落盘或画师移除终态；§6-723/728 四态逐一从真实请求入口断言。与既有队列单一权威一致——去重仍唯一在 queue 键表 | 无 |
| E06 | **未闭合（阻断）** | §1-719 L41、§2.1 L109、§3 L139、§4 L175–178、§6-719 L269 | 终态/在途/回滚/事件四项语义转绿：L41＋L109（含在途中止流式读取、临时文件即弃、事务后不落盘不回写不重试）＋L269（写盘前阻塞红例）＋L139（在途中止柄登记）。但**装配序不可施工**，见下节阻断 R3-1 | 无 |
| E07 | 闭合 | §1-83 L27、§2.1 L105、§6-83 L255、§6-724 L274、§6-732 L282、§1-717 L39、§6-717 L267 | 转绿。「两次查询均只有 running 看不到进度差异」被 L282 挡住：任务对象增 `receivedBytes`/`totalBytes`（L105），两次查询 receivedBytes 递增可观察；进度区唯一＝DownloadPanel 任务行进度条（loaded/total 口径＝冻结件 L8366–8372 同源，现源核实；dashboard `TaskDetail.vue:46–48` TaskSourceProgress 接分源聚合、不复制） | 无 |
| E08 | 闭合 | §1-736 L58、§1-738 L60、§6-736 L286、§6-738 L288 | 转绿。「upsert 成功但卡片一直显示删除直至人工刷新」被 L58/L286 挡住：消费链＝DOWNLOAD_CHANGED→web/main.js 注册→store `onDownloadChanged` 登记钩子（与 onCrawlChanged 同型，现源 panel-stream.js 登记表机制核实）→所在页既有 runPage（现源 `WaterfallPage.vue:235`）重取→角标更新。relPath→`naming.js:55#parseImageName`→`workByLocalFile`（§4 L182 新增，与 matchLocalFile 同源单点）→自动选档＋rotations 读角度→同一 POST。事件注册零调用面＝stream 登记表枚举五处理器＋处理器体语句面断言（L288） | 无 |
| E09 | 闭合（合同层，记账缺口见 O-R3-1） | §4 L161（rotations.js 唯一读写、缺文件/无法解析＝null）、§1-716 L38、§4 L182、§6-716 L266、REQ-D019-4 L323 | 转绿。「冷启动显示 0°、下次下载带 0°」被 L266/L323 挡住：唯一读入入口 `rotations.readAngle`→repository 注入出料 `rotAngle`→`rotationOf` 回退序（会话角度→card.rotAngle→0）→显示 transform＝边车角度、下一次下载载荷角度＝边车角度；D019-4 明确观察对象＝带该边车的下载产物本身。边车名仍由 `naming.js:49#rotationSidecarOf` 单点构造（写入侧锚点在 L98） | 无——readAngle/writeAngle 单点；但回退序承载文件未列 §4（O-R3-1） |
| E10 | 闭合 | §1-1030 L88、§6-1030 L316、§1-71 L22 | 转绿。「Y 123 与 P 123/p1 套同一模板」被 L316 挡住：P＝`pixiv.js:69`＋冻结件 L6368–6369、Y＝`yandere.js:68`＋冻结件 L6355–6356（旧下载名只作核实依据）、D＝`danbooru.js:40`——三处锚点现源/冻结件逐条核实；期望值逐平台分列、不由实现生成；编号依据＝获选来源 sourcePid；缺证据段如实标注停手 | 无——naming.js 仍唯一解析权威 |
| E11 | 闭合 | §1-746 L68、§1-748 L70、§1-741 L63、§1-743 L65、§1-750 L72、§2.2 L119–122、§3 L141、§4 L195/L200、§6-746 L296、§6-748 L298、§6-750 L300、§7-11/§7-12 L337–338 | 转绿。①调度输入：`POST /api/cover/schedule` 三组清单＋Masonry viewport emit（现源 L18 `v-if="entry.rendered"`／L80–91 核实屏外无排程入口的反例面）＋重开即发清单（L72）——屏外作品获得生产排程入口；②就绪反馈：COVER_READY→store `onCoverChanged` 登记钩子→匹配占位卡单次重取，404 后无轮询（L298）；③清理发起点：右键菜单实点击链（L63/L65/L200/L291/L293）。前台让位复用 port-pool 既有 tier（现源 `port-pool.js:40` TIERS 核实） | 无——SSE 单通道＋既有仲裁复用 |
| E12 | 闭合 | §2.3 L126–127、§1-795 L73、§1-804 L82、§1-809 L87、§6-795 L301、§6-804 L310、§6-809 L315 | 转绿。①历史与链接：GET 出料来源行 `{source, sourcePid, originUrl, status}`＋`recorded`（可确定历史）——同 PID 两平台可区分还原；②页身份：POST 改复合身份 `{items:[{workId,pageKey}]}`、逐条命中当次清单身份否则 400 unknown_restore_item、产物按 (workId,pageKey) 对齐（L315）；③恒空字段：missingKind 删除。tier/angle 服务端推导复用 seq 89/rotations 单点 | 无 |
| E13 | 闭合 | §2.1 L112、§1-710 L32、§1-726 L48、§1-735 L57、§6-710 L260、§6-726 L276、§6-735 L285 | 转绿。「Y 与 P 内容不同、P 后成正式选中源被页匹配误跳过」被 L112/L276 挡住：版本身份唯一依据＝`work_version.content_key`（B02 归同事实，现源 `platform/works/versions.js:31` 核实；现源 local_file 与 matchLocalFile 均无 content_key——原读面缺口核实）；唯一持久表示＝017 完成行（唯一写者＝queue）；判定唯一持有者＝service，队列不复制。三断言（同内容跨源共享跳过／不同内容独立落盘走 dedupeName／第二次同版本不复制不替换）齐 | 无——判定与持久表示各一处（记账精度见 O-R3-2） |
| E14 | 闭合 | §2.1 L113、§2.3 L128–129、§1-798–803 L76–81、§6-798–803 L304–309、§7-7 L333 | 转绿。「一直重试 GET pending 永远为空／临时文件消失只剩记录」被挡：queue 写盘成功→注入 `pendingIntake` 唯一分流（字节完整且异常→临时字节与登记行共同提交、终态 `pending` 不再重试）；018 表含原始请求与临时字节路径（冷启动 L306 校验仍在）；确认＝移入正式库＋upsertFile 唯一写点；retry＝持久行重建原请求且断言与原请求一致（L309）；A 进待确认 B 继续（L305）。状态机单一＝§2.1 枚举＋pending 走 `GET /api/restore/pending` 出料 | 无 |
| E15 | 闭合 | §3 L142、§4 L205、§1-805 L83、§1-807 L85、§6-807 L313、§8-5 L347 | 转绿。「只改集合不改计数即冲突」被 L142/L313 挡住：`restoreUi`＝已选集合单一表示，计数不驻状态、展示由 restore-model 同一集合派生；可见取消/清空后计数随集合一致有断言 | 无——派生不持有 |

## 阻断项

### R3-1 E06 装配序不可施工（整改 r3 新引入）

- **方案行**：`plan.md:41`（§1-719「装配序＝main.js 服务装配段先建 downloadQueue 再建库域，经 `library/routes.js#createLibraryServices` 注入」）、`plan.md:106`（§2.1 `createDownloadQueue({db, libraryRepo, pathConfig, …})` 依赖全注入）、`plan.md:176/178`（§4 仅声明 createLibraryServices 增 downloadQueue 参数；main.js「download 域服务先于库域创建」）。
- **违反项**：最高要求 2（依赖单向、组合根装配——E06 整改的核心接线「把同一 queue 持有者送到 removal 既有码位」按声明顺序不可达）。
- **可达反例**：现源 `src/server/library/routes.js:15–23` 中 `repo`（L16）与 `pathConfig`（L17）由 createLibraryServices 内部创建，`createRemoval` 在 L20 构造时即固化 cleanups 数组（`src/server/library/removal.js:10–17`）。按方案声明：先建 downloadQueue——则其构造依赖 `libraryRepo`/`pathConfig`（plan.md:106）尚不存在；先建库域——则 cleanups 已固化、后建的 queue 追加不进既有注入行。两条顺序都不可达，须把 repo/pathConfig 提升至组合根或改 createLibraryServices 收注入 repo——两者均未在方案声明（§4 L176 只列 downloadQueue 参数）。§6-719 L269 的在途竞争红例依赖同一注入链，随之不可施工。
- E06 其余三项（终态、在途提交语义、事件）已闭合；本阻断只针对装配序一跳。

## 回归面

| 项 | 实测 | 结论 |
|---|---|---|
| §1／§6 seq 覆盖 | 两侧各 76 行，键集合与基线逐一相等（机检 Compare-Object 零差异） | 通过 |
| 断言名 | `B06-<seq> <语义>` 逐行对比 0 变化（扩展只发生在冒号后断言正文） | 通过 |
| diff | `git diff --no-index --numstat` ＝ +132/−114（真实快照基线）；hunk 全集落在 §1 行、§2.1–2.3、§3、§4、§5.1/5.2、§6 行、§7、§8、末行——全部对应整改声明段 | 通过 |
| 依赖方向 | 不变；hd.js→image 域单向消费；判定持有 service、queue 注入消费的声明成立（记账精度见 O-R3-2） | 通过 |
| 状态持有者 | §3 恒 6 行（queue／cover cache／generator／store／preview cache／preview-model）；行内容按 E01/E11/E15 更新，无新增未登记持有者 | 通过 |
| `[选择]` 计数 | §7 10→13：新增 §7-11（E11「即将可见」量化）、§7-12（E11 就绪反馈）、§7-13（E01 停滞超时），均在整改报告声明内；判据五项＋§8 的 5 项不计 | 已声明增量，非失配 |
| 末行与编码 | `PLAN_B06` 全文唯一 1 处；CR/FFFD/BEL/C0 全 0 | 通过 |
| §5.2 M 切分 | 25/20/13/16/2＝76，与基线一致；M1 关键产出增 format.js/rotations/http-get 流式/适配器变体（E01/E03 声明） | 通过 |

## I1—I4

- **I1（改动完备性）**：十五条声称落点全部在 diff（逐条见上表行号）。应改未改：无。E06 落点在 diff 但装配序不可施工，计阻断 R3-1。
- **I2（原反例重走）**：十五条原反例在当前文本逐一重走：E01–E05、E07–E15 共 14 条转绿且给出挡住行；E06 终态/在途/回滚/事件转绿，装配序反例仍可达。全部为静态读证推演，未运行构建或测试。
- **I3（新符号具名唯一消费）**：`options.stream`→writer；`lossy`→DownloadPanel 任务行；适配器 JPEG 变体→source-selection；`receivedBytes`/`totalBytes`→GET/任务行进度条；`pendingIntake`→queue 注入（提供方 restore/pending.js）；schedule 三组→generator；`COVER_READY`→store 登记钩子→占位卡单次重取；`recorded`/`originUrl`→804 展示/链接还原；018 行字段→confirm/discard/retry/展示；`workByLocalFile`→redownload 重建链；`rotAngle`→显示与下载载荷（其承载文件 `preview-model.js` 未列 §4，见 O-R3-1）。无无读者新面。
- **I4（越面改动）**：hunk 归属无越面；未发现动了未审面而未声明的改动。唯一的面缺口是应列未列（O-R3-1），非越面。

## 观察清单（非阻断）

1. **O-R3-1**：`plan.md:38`/`plan.md:266`/`plan.md:323` 的读回链把 `rotationOf` 回退序（会话角度→card.rotAngle→0）定为显示契约，现源 `src/web/waterfall/preview-model.js:17–19` 无 card.rotAngle 回退——该文件必然被改，但 §4 web 修改表（L191–206）与体积红线段（L208）均未列 `preview-model.js` 行。合同面已具名、改动为纯函数回退（§3 L144「B06 只读，不新增写口」不破），判记账缺口非功能缺口；施工前应补行。
2. **O-R3-2**：`plan.md:107` 在 queue 的 enqueue 契约行内保留「已成功且文件仍在→跳过（710/721/735）」子句，而 `plan.md:106` 的 queue 构造依赖表未含判定注入、`plan.md:112` 称判定唯一持有者＝service 且「queue 经注入消费」。按 service 先判后入队读法可自洽（POST 契约 L104 的 skipped 出自 service），但注入面在依赖表无承载、子句归属含糊，建议把跳过子句归入 service 行或在依赖表列明。
3. **O-R3-3**：状态枚举计数口径不一：`plan.md:105` 定义六值（queued|running|waiting|failed|pending|done），`plan.md:27`（§1-83）与 `plan.md:255`（§6-83）称「五态」。唯一定义处已列全六值、分组规则明确，判措辞缺口；建议统一为「六值」或注明 done 为 history 标记。
4. **O-R3-4**：派单登记末行自指为 bytes=70661，盘上实测为 70660 且与正文三值自洽；派单称增量基线「无独立快照」，实测 `D:\tmp\b06-srfull-r1-before.md` 存在且与 r1 报告指纹一致——两处差异均按盘上实测记录，不构成方案缺陷。

## 五项最高要求逐条表态

1. **功能完整**：FAIL。E01–E05、E07–E15 共十四条整改闭合、断言面落到行；E06 的终态/在途/回滚/事件语义已闭合，但其装配序反例仍可达（R3-1），「移除画师终止含在途任务」在现源上无可施工的接线，义务 719 的可运行证据链断裂。
2. **模块化**：FAIL（本轮唯一违反源＝R3-1 装配序）。四子条本轮未见新违例：接口依赖与消费链具名、单一职责列完整（除 O-R3-1 记账缺口）、新代码零 `extends`、状态持有者登记恒 6 行；20KB 预估段已更新（WaterfallPage ≈19.7KB 唯一近线并给拆分边界），count 依口径留待施工出口机检。
3. **禁止补丁套补丁**：PASS（本轮范围）。流式在唯一出网点函数内扩展、格式分类迁移单点、版本身份判定/持久表示各一处、redownload 占位改接真链，无旁挂实现与兼容层。
4. **禁止给不存在的东西加判定、校验**：PASS（本轮范围）。`lossy`/`pendingIntake`/schedule 三组/`COVER_READY`/`recorded`/018 行字段均有具名义务与消费方；恒空 missingKind 删除；事件注册零调用面从空表述转为具名登记表枚举。
5. **必须留下良好的修改空间**：PASS（本轮范围）。单一表示成立（完成行 content_key、`restoreUi` 集合、rotations 单点、进度区唯一）；O-R3-1/O-R3-2 为记账精度，不涉结构牵连。

功能完整与第 2—5 项并列：本轮五项未同时成立，判 FAIL。

B06_PLAN_FIRST_REVIEW_R3_INCREMENTAL: FAIL/1
