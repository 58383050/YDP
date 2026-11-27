# B06 施工方案（薄规格）· 整改 r3

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）。单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不牵涉太多更改；同一事实不在多处重复表示。

义务表＝`D:/tmp/b06-obligations.md`（机检生成，EXPECTED=76 EXTRACTED=76 MISSING=0，原文逐字禁改写）；规则对照表＝`artifacts/B06/rule-table.md`（导出器生成）；批次定义＝`ledger/BATCH_PLAN.md` §2（B06＝下载与缓存，76 条）。前置 B02／B03／B04 均已收口，B05 M1—M4 已收口、M5 在跑；本批只做增量，不重复实现，不新建第二套。

## §1 范围与 seq 归属表

| seq | 规则ID | 归属 | 落点/依赖点 |
|---:|---|---|---|
| 23 | G-CAND-28 | 本批实现（负向断言，随下载域交付） | 代码面＝`src/server/download/*` 无磁盘空间保护、无强制删除既有文件/任务路径；断言面＝§6-23 |
| 30 | G-CAND-35 | 本批实现（负向断言） | 代码面＝`src/server/platform/limits.js` 不新增键、下载域无带宽/大小阈值配置项（89 明示阈值不可配）；断言面＝§6-30 |
| 54 | G-CAND-59 | 本批实现（负向断言） | 代码面＝`src/server/download/writer.js` 只写图片字节与既有 `.rot` 边车（既有规则产物，非新增元数据）；断言面＝§6-54 |
| 61 | G-CAND-66 | 本批实现（负向断言） | 代码面＝`src/server/download/service.js` 保存前无容量提醒分支；断言面＝§6-61 |
| 69 | G-CAND-75 | 本批实现 | `src/server/preview/cache.js`（容量上限参数化，淘汰语义不变）＋`src/server/waterfall/prefs.js`（注册 `hd_preview_cache_max_bytes` 键与正整数校验，唯一键表）＋`src/web/shell/SettingsDialog.vue`（容量字段，经既有 `/api/ui-prefs`）；不强制关闭已打开预览＝缓存淘汰不影响在途响应 |
| 71 | G-CAND-77 | 本批实现 | `src/server/download/source-selection.js`（正式选源唯一实现：候选排序经组合根注入的 priority 解析器（`platform/priority.js:13`）P>Y>D 判据，`waterfall/sort-key.js:9#displaySourceOf` 为展示层消费不进正式链；临时/永久判定复用 `platform/failure.js:19#classifyOutcome`；P 临时不可访问→等待重试，不因已预览 Y/D 改正式源；仅来源确认删除后按现行较低有效来源继续；文件命名依据＝选中来源事实，三平台证据分列＝§6-1030 表；负向扫描面＝实际预览渲染面 `PreviewDialog.vue`＋`PreviewImage.vue`＋`PreviewToolbar.vue`＋`DownloadPanel.vue`——高清图外层＝`PreviewImage.vue:16—25`，宿主＝PreviewDialog，不扫错组件） |
| 73 | G-CAND-79 | 本批实现（负向断言） | 代码面＝预览工具条/卡片/下载面板无预计尺寸·大小字段与展示入口；断言面＝§6-73 |
| 77 | G-CAND-83 | 本批实现（格式能力链，M1 交付）＋依赖 @B05/M5（相似度消费面在跑，未交付段随 §5 标注） | `src/server/image/format.js`（格式能力唯一权威：嗅探扩展 AVIF/JXL、静态/动画分类扩展动态 AVIF、解码探测＝sharp——自 `preview/hd.js` 迁入，hd.js 改为消费方，见 §4）＋`download/writer.js`（原字节与扩展名保存）；相似度全链断言须待 B05/M5 交付后按 §6-77 复核 |
| 79 | G-CAND-85 | 本批实现（负向断言） | 代码面＝无缓存磁盘/存放目录自定义键（ui_pref 键集唯一登记处 `waterfall/prefs.js` 枚举核）；封面长期缓存与高清临时缓存目录保持软件默认；断言面＝§6-79 |
| 80 | G-CAND-86 | 本批实现（格式能力链，M1 交付）＋依赖 @B05/M5（同 77） | `src/server/image/format.js`（JPEG/PNG/静态 WebP/JXL/静态 AVIF 解码探测；动画判定唯一权威随迁入本文件并扩展动态 AVIF——既有 `hd.js:91` 不识别动态 AVIF 的缺口一并闭合，不再两处持有） |
| 83 | G-CAND-89 | 本批实现（负向断言） | 代码面＝下载任务出料无 ETA/倒计时字段；任务进度契约＝`receivedBytes`/`totalBytes`（冻结件 L8366—8372 loaded/total 同口径），状态枚举＝§2.1 唯一六值；断言面＝§6-83 |
| 87 | G-CAND-93 | 本批实现（负向断言） | 代码面＝瀑布流卡片/菜单无壁纸整理入口；GM-114 资源管理器定位沿用 B05 既有接线（`waterfall/routes.js:69#reveal`）不动；断言面＝§6-87 |
| 89 | G-CAND-95 | 本批实现 | `src/server/download/source-selection.js`（32MiB=33,554,432 字节为同尺寸小版本优先触发阈值：≤阈值选原始文件；>阈值且站点合法提供经验证同像素宽高、同作品、实际更小的静态版本→选小版本并如实标注有损可能（任务对象 `lossy:true`，面板呈现「可能有损」）；无合格小版本→安全流式下载原始文件；不人为转码、不取缩略图/sample。流式＝经 `platform/http-get.js` 同一通道新增可选流式读正文参数（§2.1：块间停滞计时、无总时长上限），writer 分块落盘＋同步哈希；小版候选输入＝适配器公开输出（`yandere.js`/`danbooru.js` 增输出站点自带同尺寸 JPEG 变体，P 无站点同尺寸小版），选择器不手造选项） |
| 708 | GM-022 | 本批实现 | `src/server/download/service.js`（正式保存只由 POST 请求触发）＋封面下载入口＝`CardActions.vue` 增下载按钮与悬停菜单 2/3/4（emit download tier），经 `WaterfallCard.vue`→`WaterfallMasonry.vue` 转发、`WaterfallPage.vue` 经 `api.js` `requestDownload` 封装消费（生产消费链落到文件）；无自动下载调用路径；断言面＝§6-708 |
| 709 | GM-023 | 本批实现 | `download/service.js`（请求粒度＝单卡 workId＋pageKey；相似簇其余成员无任务构造路径）；断言面＝§6-709 |
| 710 | GM-024 | 本批实现 | `download/service.js`（跳过判定＝版本身份唯一判定：完成行 content_key＝获选版本 content_key 且文件 present→`skipped`，已下载状态保留；页匹配只用于显示面，不作内容相同依据，见 §2.1 版本身份行） |
| 711 | GM-028 | 本批实现 | `src/server/download/queue.js`（任务单位＝一页一任务；P 多页各页独立入队与落盘）；断言面＝§6-711 |
| 712 | GM-054 | 本批实现（负向断言） | 代码面＝无批量/整组下载 API 与 UI 入口；断言面＝§6-712 |
| 713 | GM-055 | 本批实现 | `download/queue.js`（并行 worker 消费队列；并行度见 §7-2）；断言面＝§6-713 |
| 714 | GM-056 | 本批实现 | `download/queue.js`（无 pause/cancel 导出与路由；失败任务持续自动重试）＋断言面＝§6-714 |
| 715 | GM-057 | 本批实现 | `download/queue.js#recover`（组合根启动链接线，与 `src/server/crawl/startup.js` 同型，恢复链回归承担＝既有用例 `tests/integration/crawl/page-facts-recovery.test.js`：中断任务回队列继续）；断言面＝§6-715 |
| 716 | GM-066 | 本批实现 | `download/writer.js`（写选定来源原字节，无转码/重采样路径；下载时按实时角度写入 `.rot` 边车）＋读回链＝`library/rotations.js` 唯一读入入口（readAngle 解析边车内容）→卡片出料 `rotAngle`（waterfall repository 经注入读取）→`preview-model.js#rotationOf` 回退序＝会话角度→card.rotAngle→0，下载载荷同一入口取角度；断言面＝§6-716 |
| 717 | GM-077 | 本批实现 | `src/web/waterfall/DownloadPanel.vue`（挂载点＝`App.vue` 模态宿主，入口＝`TopBar.vue:148` 既有 downloads 动作占位改开面板，store 增开合键）＋`src/server/artist-panel/stream.js:17`（事件常量区新增 `DOWNLOAD_CHANGED`＋`COVER_READY`，首个发布方＝queue/generator 状态写点，M1 交付常量与发布装配）；断言面＝§6-717（真实进度变化＋可展开面板完整链） |
| 718 | GM-078 | 本批实现 | `download/queue.js`（完成即移出运行列表、进入本次运行会话历史；重启后历史不续列，持久下载记录不动）；断言面＝§6-718 |
| 719 | GM-088 | 本批实现 | `download/queue.js#clearForArtist`（终止该画师未完成任务**含在途**：中止流式读取、临时文件即弃、事务后不落盘不回写不重试）＋`src/server/library/removal.js`（createRemoval 增可选 downloadQueue 参数，cleanups 数组追加经注入的 clearForArtist——removal.js:8 注释兑现；装配序唯一权威说明＝§4 `src/server/main.js` 行）；断言面＝§6-719 |
| 720 | GM-089 | 本批实现 | `src/server/download/validator.js`（实得尺寸按 1700/770 准入常量判定；不合格→失败态交 queue 无限重试）；判定式见 §7-4 |
| 721 | GM-141 | 本批实现 | `download/service.js`（present 且解码可读＝真实完整原始文件→跳过正式下载；解码能力单点＝`image/format.js` decodeProbe，M1 同批交付——提供顺序缺口随格式权威前移闭合） |
| 722 | GM-163 | 本批实现（负向断言） | 代码面＝无后台损坏扫描、无自动重下/修复/强制替换路径；断言面＝§6-722 |
| 723 | GM-201 | 本批实现 | `download/queue.js`（去重键 workId#pageKey：键存活期＝任务对象存在期间——排队/运行/失败退避/线路等待四态均占键，重复点击返回既有任务不新建、不新增调度；键移除仅成功落盘或画师移除终态）；断言面＝§6-723 |
| 724 | GM-202 | 本批实现 | `DownloadPanel.vue`（进度区复用既有任务面板构件，不新建第二套进度控件）；断言面＝§6-724 |
| 725 | GM-206 | 本批实现（负向断言） | 代码面＝无「立即重试」按钮与对应 API；断言面＝§6-725 |
| 726 | GM-207 | 本批实现（复用 B02 归同事实） | `download/service.js`（版本身份唯一判定＝完成行 content_key＝获选版本 content_key，§2.1：跨源同内容→跳过共享；不同内容→不互认、独立任务独立落盘；队列不复制判定）；断言面＝§6-726 |
| 727 | GM-235 | 本批实现（负向断言） | 代码面＝无单图忽略/不感兴趣功能；断言面＝§6-727 |
| 728 | GM-279 | 本批实现 | `download/queue.js`（已入队同图重复提交合并，保留原队列位；失败退避/线路等待态同占键不重排——同 §2.1 键存活期）；断言面＝§6-728 |
| 729 | GM-280 | 本批实现 | `download/queue.js#recover`（成功文件保留、未完成任务自动续跑）；断言面＝§6-729 |
| 730 | GM-281 | 本批实现 | `download/writer.js`（临时文件原子写，失败即弃；无部分文件续传路径）；断言面＝§6-730 |
| 731 | GM-282 | 本批实现 | `download/queue.js`（线路故障→任务安静等待，恢复后自动续跑；线路故障事实＝`platform/network-health.js:15#isLineFault`（connection/timeout/read_failed）＋`platform/failure.js:19#classifyOutcome` 的 `'connection'`；「恢复」＝退避重试探测成功，不新增恢复事件源）；断言面＝§6-731 |
| 732 | GM-284 | 本批实现 | `src/server/download/routes.js`（GET `/api/download/tasks` 随时可查）＋`DownloadPanel.vue`；断言面＝§6-732 |
| 733 | GM-285 | 本批实现 | `DownloadPanel.vue`（运行/失败常显、成功收可展开历史；不删文件；挂载点＝App.vue 模态宿主、入口＝TopBar downloads 动作，见 §4）；断言面＝§6-733 |
| 734 | GM-286 | 本批实现 | `download/queue.js`（新任务追加队尾，不插队不打乱）；断言面＝§6-734 |
| 735 | GM-287 | 本批实现 | `download/service.js`（命中既有完整文件自动跳过＝版本身份判定（§2.1 content_key 单点）——只有命中同一真实版本才跳过，不复制不替换；队列不复制判定）；断言面＝§6-735 |
| 736 | GM-299 | 本批实现 | 下载状态回写 `local_file.owned/present`（写点唯一经 `library/repository.js:70#upsertFile`）；逐卡角标沿用 B05 既有 `waterfall-model.js:78#statusBadge`（该函数只映射 card 值，出料事实来自页重取）；消费链＝`DOWNLOAD_CHANGED`→web/main.js 注册→store `onDownloadChanged` 登记钩子（与 onCrawlChanged 同型）→变更卡所在页既有 runPage 重取→卡片出料 owned/present 更新（M1 交付事件常量与发布装配，M2 接线订阅） |
| 737 | GM-316 | 本批实现（负向断言） | 代码面＝无单图/整队暂停或取消 API 与 UI；断言面＝§6-737 |
| 738 | GM-317 | 本批实现 | `src/server/library/routes.js`（redownload 触发改接 `download/service.js`，替换 M2 占位返回；relPath→请求重建＝`library/naming.js:55#parseImageName` 唯一解析＋`waterfall/repository.js#workByLocalFile` 反向查询（pid/页匹配约定与 matchLocalFile 同源单点）→自动选档（seq 89）＋`library/rotations.js` 读边车角度缺省 0）＋卡片侧重下＝已删除卡下载按钮走同一 `POST /api/download/request`（§2.1 已成功文件缺失→重建任务）；状态更新复用 presence/local_file；断言面＝§6-738 |
| 739 | GM-318 | 本批实现 | `download/queue.js`（会话成功历史仅本次运行；本地原图、持久下载记录、备份记录不动，无清空按钮）；断言面＝§6-739 |
| 740 | GM-120 | 本批实现 | `src/web/waterfall/WaterfallCard.vue`（封面 img 本体接入＋断网/未缓存占位，卡片不清空）；断言面＝§6-740 |
| 741 | GM-139 | 本批实现 | `src/server/cover/cache.js`（普通封面长期缓存条目读写＋按画师清理）＋`preview/cache.js`（高清临时缓存独立淘汰，容量键见 69）；清理发起点＝`CardContextMenu.vue` 增「清理该画师封面缓存」菜单项（POST /api/cover/purge-artist，经 api.js 封装）；断言面＝§6-741 |
| 742 | GM-147 | 本批实现 | `src/server/cover/generator.js`（缓存缺失→优先本地完整原图缩放重生，无本地才经来源远端取）；断言面＝§6-742 |
| 743 | GM-149 | 本批实现 | `src/server/cover/routes.js`（POST 按画师清理普通封面缓存；无全站清空入口）；用户入口＝右键菜单「清理该画师封面缓存」实点击链；断言面＝§6-743 |
| 744 | GM-211 | 本批实现（断言复核，不改布局实现） | 布局/位置由 B05 既有 `layout-model.js`/`WaterfallMasonry.vue` 承载；封面本体接入后断言面＝§6-744 |
| 745 | GM-229 | 本批实现 | `cover/generator.js`（清理后按需生成：仅实际展示时触发，无清理后批量重建调用）；断言面＝§6-745 |
| 746 | GM-230 | 本批实现 | `cover/generator.js`（重建按当前可见→即将可见→后台排序；调度输入＝`POST /api/cover/schedule` 三组清单——`WaterfallMasonry.vue` 增 emit viewport（visible＝rendered 卡、imminent＝视口下缘外一屏内未渲染项（§7-11）、rest＝其余），`WaterfallPage.vue` 转发；前台/后台让位复用 `platform/port-pool.js:40` TIERS tier 语义（visible/imminent＝preview、rest＝background）） |
| 747 | GM-305 | 本批实现 | `cover/generator.js`（失败封面后台自动重试且让位，不阻塞其他封面） |
| 748 | GM-306 | 本批实现 | `WaterfallCard.vue`（占位→封面原位替换，无刷新；就绪反馈＝`COVER_READY` 事件→store `onCoverChanged` 登记钩子→匹配占位卡单次重取，404 后无轮询轰炸，见 §7-12） |
| 749 | GM-307 | 本批实现 | `WaterfallCard.vue`（占位态保持可点进详情：元数据先显、图片到位自动呈现） |
| 750 | GM-313 | 本批实现 | `cover/generator.js`（清理后重开画师：可见优先逐批恢复，其余后台；重开即发 schedule 三组清单——屏外作品由此获得生产排程入口；未就绪维持可点占位，前台浏览/预览/下载最高资源优先级沿既有 tier） |
| 795 | GM-263 | 本批实现（读取面）＋依赖 @B07（管理记录恢复/导入触发段未交付） | `src/server/restore/routes.js`（GET 出料＝复合身份＋来源行 `{source, sourcePid, originUrl, status}`＋`recorded` 可确定历史，缺失标记复用 B03 `library/presence.js` 既有事实——`tests/integration/library/presence.test.js`；missingKind 恒空字段删除）；导入本体落库随 B07，义务段含未交付段者收口时不判已实现（§6.1） |
| 796 | GM-264 | 本批实现 | `restore/routes.js`＋`src/web/restore/RestorePanel.vue`（只标记并提供勾选手动补回；无自动启动新下载路径；入口＝`ViewFilterControl.vue` 增「补回」按钮、面板挂 App.vue 模态宿主；POST 改复合身份 `{items:[{workId, pageKey}]}`，逐条命中当次清单身份否则 400） |
| 797 | GM-265 | 本批实现 | 补回任务走同一 `download/queue.js`（成功文件保留；失败原因与状态保留并按既有无限重试继续，无「失败不再重试」选项）；断言面＝§6-797 |
| 798 | GM-266 | 本批实现 | `src/server/restore/pending.js`（待确认登记与人工确认/放弃处理；确认前不计成功、不改 owned；生产交接＝queue 写盘成功经注入 `pendingIntake` 分流——临时字节移交 pending 区与登记行共同提交，见 §2.1） |
| 799 | GM-267 | 本批实现 | `restore/pending.js`（正常下载不被打断；登记即出现在 GET pending 清单——发布时点可判定；A 进待确认置终态不再重试、B 继续，见 §2.1 分流） |
| 800 | GM-268 | 本批实现 | `src/server/db/migrations/018_restore.sql`（待确认状态持久表：含原始请求 workId/pageKey/tier/angle/contentKey 与临时字节路径——重启后可继续处理且临时字节仍在） |
| 801 | GM-269 | 本批实现 | `download/queue.js`（进入待确认的任务置终态 `pending` 跳过重入执行，其余任务按当前规则处理——状态枚举见 §2.1）；断言面＝§6-801 |
| 802 | GM-270 | 本批实现 | `restore/pending.js`（删除临时错误图＝仅删待确认产物文件；原作品保留可后续处理状态，不算补回成功） |
| 803 | GM-271 | 本批实现 | `restore/pending.js`＋`RestorePanel.vue`（默认跳过；单图主动重试＝用持久行重建原请求 enqueue——workId/pageKey/tier/angle/contentKey 均出自 018 表，无需客户端回传） |
| 804 | GM-273 | 本批实现 | `RestorePanel.vue`（展示无本地文件作品及可确定历史＝`recorded` 字段与来源行 originUrl（GET 契约见 §2.3）；勾选后下载、支持全选） |
| 805 | GM-274 | 本批实现 | `src/web/restore/restore-model.js`（勾选纯函数：默认全不勾选；会话态落 `store.js`——`restoreUi` 只存已选集合，计数由同一集合派生不驻状态，见 §3） |
| 806 | GM-275 | 本批实现 | `restore/restore-model.js`（只选当前筛选可见项；隐藏项不受影响） |
| 807 | GM-276 | 本批实现 | `restore/restore-model.js`（筛选切换保留已选；跨筛选累计计数＝已选集合大小派生——单一表示，无第二计数可冲突） |
| 808 | GM-277 | 本批实现 | `restore/restore-model.js`（只取消当前筛选可见已选＋独立「清空所有选择」动作） |
| 809 | GM-278 | 本批实现 | `RestorePanel.vue`（直接下载全部已勾选，无二次确认；POST 复合身份逐条一致——请求 items、任务与产物按 (workId,pageKey) 对齐，拒绝清单外身份） |
| 1030 | G02 | 本批实现 | `src/server/download/naming.js`（复用 `library/naming.js`「<作品编号>[ p<页码>] <画师名>.<格式>」既有约定与标准名（Y>D>P）既有解析；落盘目录＝画师目录/<tier 数字> 子目录（REQ-D019）；不臆造统一格式；三平台命名证据分列＝§6-1030 表——P＝`pixiv.js:69` 源 URL 带 PID/页（冻结件 L6368—6369 证实）、Y＝`yandere.js:68` file_url＋冻结件 L6355—6356 旧下载名核实、D＝`danbooru.js:40` file_url；期望值不由实现生成） |
| 1031 | G03 | 本批实现 | `download/queue.js`（失败持续自动无限重试、完成成功的文件不重复下载）＋无暂停 UI（负向断言面＝§6-1031） |
| 1035 | G07 | 本批实现 | `restore/routes.js`（无本地清单只按事实标记 owned/present 状态，不判定缺失原因、不自动统一补回）；断言面＝§6-1035 |
| 1066 | DL-01 | 本批实现（与 seq 89 同一实现） | `download/source-selection.js`（同 seq 89 落点；单一实现两行共用，断言面＝§6-1066 引 §6-89） |
| 1070 | RUN-04 | 本批实现（与 seq 714/1031 同一实现） | `download/queue.js`（无单张/整队手动暂停/取消；合法未完成任务中断后恢复、失败持续重试）；断言面＝§6-1070 |

REQ-D019-1／REQ-D019-4（`ledger/SCHEDULE.md` §6 @B05/B06）的下载侧落点与验收断言随 §1 表后补记、§6 末补行，不计入 76 seq。

**REQ-D019-1（下载侧）**：封面下载按钮＋悬停菜单 2/3/4＝`src/web/waterfall/CardActions.vue`（既有旋转按钮左侧紧邻，菜单交互与 `PreviewToolbar.vue` 同构；B05/M4 已交付详情侧菜单结构，本批把两处菜单项标签改为 2/3/4 并接执行链——执行链＝`PreviewDialog.vue` 下载动作经 `api.js` `requestDownload` 直接提交，回执＝真实结果，占位文案与 `WaterfallPage.vue:381` 空方法及绑定删除；两处菜单断言含实鼠标悬停与 2/3/4 距离顺序，见 §6-D019-1）；自动选档＋落盘 `画师/<数字>/`＝`download/service.js`（tier 参数透传至选源与命名）。B05 侧断言 7 的角度持久化后半随 REQ-D019-4。

**REQ-D019-4**：`.rot` 在下载时按实时角度写入＝`download/writer.js`（读取请求携带的实时角度，写入既有 `library/naming.js:49#rotationSidecarOf` 边车）；产物字节恒等来源响应（哈希相等，与角度无关）；显示按既有 `.rot` 读取机制旋转，角度单一事实沿用 B05 已登记的 `preview-model.js:9#rotationState`（只读，不新增状态表示）。语义取舍见 §7-10（旋转只改显示）。

## §2 接口契约

### 2.1 下载域（新增）

- `POST /api/download/request`　body `{workId, pageKey?, tier(2|3|4), angle}` → `200 {taskId}`；已有完整文件 → `200 {skipped:"already_downloaded"}`；参数非法 → `400`；作品未发布/页不存在 → `404 invalid_work`；改名保存闸门关闭 → `409 save_gate_closed`（复用 `library/path-config.js:28` 既有闸门态——该行注释明言 B06 为消费方，不新增闸门实现）。
- `GET /api/download/tasks` → `{running:[], queued:[], waiting:[], failed:[], history:[]}`；任务对象 `{taskId, workId, pageKey, tier, status, error?, attempt, receivedBytes, totalBytes, lossy?}`。状态枚举唯一＝`queued|running|waiting|failed|pending|done`（waiting＝线路故障安静等待、failed＝退避重试中、pending＝待确认终态——不落任务面板分组，由 `GET /api/restore/pending` 出料、done＝本次会话完成进 history；分组按 status 值落数组）；进度契约＝`receivedBytes`/`totalBytes`（响应未声明总长时 totalBytes＝null；冻结件 L8366—8372 loaded/total 同口径）——**无 ETA/倒计时字段**（83）。`history` 只含本次运行完成项（718/739）。
- 队列内部契约（`createDownloadQueue({db, libraryRepo, pathConfig, sourceSelection, naming, validator, writer, clock, publish})`，依赖全注入，不经 import 取域外模块）：
  - `enqueue(req)` 去重键＝`workId#pageKey`：键存活期＝任务对象存在期间——排队/运行/失败退避/线路等待四态均占键，重复请求返回既有任务不新建、不新增调度、队列位保持（723/728）；键移除仅成功落盘或画师移除终态；入队前跳过/重建判定由 service 先判后入队承担（唯一表示＝本节版本身份行）。
  - `recover()` 启动恢复（715/729）：中断任务回队列，成功文件不动。
  - `clearForArtist(artistId)`（719）：终止该画师未完成任务并置终态——含在途任务：中止流式读取（通道 AbortController 柄）、临时文件即弃、移除事务后不落盘不回写不重试；其他画师任务不受影响。
  - 失败语义：重试/终止分类唯一复用 `platform/failure.js:19#classifyOutcome`——temporary → 无限自动重试（退避节奏 §7-3，平台 Retry-After 优先）；permanent（来源确认删除）→ 按 seq 71 才允许降级有效来源；本地写盘失败 → 任务保留失败态继续重试；参数错误不入队（4xx，无任务产生）。线路故障（`platform/network-health.js:15#isLineFault` 命中 connection/timeout/read_failed）→ 任务保留等待态；恢复＝下一次退避重试探测成功即自动续跑，不新增恢复事件源（731）。
  - 状态发布：任务状态每次变更 `publish(DOWNLOAD_CHANGED, {taskId, status})`，载荷只有「变了什么」，消费端经 GET 重取，不推业务全量（与 CRAWL_CHANGED 同口径）。
  - 版本身份唯一依据＝`work_version.content_key`（B02 归同事实）；「该页盘上版本」唯一持久表示＝download 任务表完成行（`017_download.sql` 含 workId、pageKey、content_key、source、rel_path，唯一写者＝queue，写点＝写盘成功）；跳过/共享判定唯一持有者＝`download/service.js`（service 先判后入队，queue 不复制判定）：已成功且文件仍在→跳过（710/721/735）——判据＝同页存在完成行 content_key＝获选版本 content_key 且文件 present（跨源共享同一状态）；已成功但文件已缺失→放行重建任务（738 重下路径）；第二次同版本→跳过且不复制不替换；content_key 不同→不互认、独立任务独立落盘（同页不同版本文件名冲突走既有 dedupeName，不覆盖）。显示面 owned/present 仍走 local_file（B05 既有），不在此复制。
  - 待确认交接＝queue 写盘成功后经注入 `pendingIntake`（`restore/pending.js` 公开面）分流：嗅探非图像或解码失败且字节完整→临时字节移交 pending 区与登记行共同提交、任务置终态 `pending` 不再重试；其余（含尺寸不符＝720 可重试路径）走既有失败重试。普通任务不受阻分流（A 进待确认、B 继续）。
  - 下载执行出网复用 `platform/http-get.js` 唯一通道——大文件流式消费也在同一函数内完成（新增可选 `options.stream`：正文经 onChunk 逐块交付，计时改为块间停滞计时（停滞超时＝§7-13），无总时长上限；既有调用面零改动，不并排另起 fetch）；Pixiv 大图经端口池 tier='download'（`port-pool.js:40` TIERS 既有仲裁序），Y/D 直连。
  - 小版候选输入＝适配器公开输出：`yandere.js:68`/`danbooru.js:40` 增输出站点自带同尺寸 JPEG 变体（声明宽高/字节），`pixiv.js:69` 仅 original（P 无站点同尺寸小版，输出空集）；选择器只消费适配器行，不手造选项。选中小版时任务对象带 `lossy: true`（消费方＝DownloadPanel 任务行「可能有损」文案，义务「需说明其可能为有损压缩版本」的用户可见面）。

### 2.2 封面域（新增）

- `GET /api/cover/:workId?pageKey=` → `200` 封面字节（Content-Type 实际类型）；未就绪 → `404 cover_unavailable`（前端保持占位，不重试轰炸）。就绪反馈＝generator 成功写点 `publish(COVER_READY, {workId, pageKey})`，web/main.js 经 store `onCoverChanged` 登记钩子通知匹配占位卡单次重取（§7-12）；同身份在途 GET 共享同一生成 promise（在途集合 §3 已登记，不重复生成）。字节只读，无浏览器缓存指令沿用预览端点形态（`Cache-Control: no-store`，缓存唯一权威＝服务端缓存面）。
- `POST /api/cover/purge-artist`　body `{artistId}` → `{purged:n}`；只清该画师普通封面（743），无全站清空入口。
- `POST /api/cover/schedule`　body `{visible:[{workId,pageKey}], imminent:[…], rest:[…]}` → `{scheduled:n}`；generator 收到即按 visible>imminent>rest 重建调度序（在途集合不动）；输入源＝Masonry viewport 事件经 WaterfallPage 转发（§7-11），清理后重开画师随 items 装配即发。
- `createCoverCache({rootOf, now})` / `createCoverGenerator({libraryRepo, pathConfig, sourceSelection, format, pool, clients, clock, publish})`：生成调度内存态唯一在 generator（§3）；远端取图经 `http-get` 唯一通道，URL 解析经注入的适配器公开方法（与 hd.js 同一公开边界，不深入内部 resolveUrl）。

### 2.3 补回与待确认域（新增）

- `GET /api/restore/missing` → 无本地文件清单 `{items:[{workId, pageKey, artistId, sources:[{source, sourcePid, originUrl, status}], recorded}]}`（795/1035：只按 owned/present 事实出料，缺失原因不判定、无 missingKind 字段——恒空无读者不建；`recorded`＝库内曾有 local_file 记录＝可确定历史，无记录＝从未登记；来源行区分同 PID 不同站并携带 originUrl 供还原正确链接）；@B07 导入触发段未交付期间清单来源＝现有库表。
- `POST /api/restore/download`　body `{items:[{workId, pageKey}]}`（复合身份逐条对齐，809；每条须命中当次 missing 清单身份，否则 `400 unknown_restore_item`——拒绝凭空引入未勾选对象）→ 服务端逐条推导 tier（seq 89 同一自动选档实现）与 angle（`library/rotations.js` 读边车角度，缺省 0）后 `enqueue`，返回任务列表。
- `GET /api/restore/pending` → 待确认清单 `{items:[{id, workId, pageKey, tier, angle, contentKey, reason, createdAt}]}`（登记即出现在清单——发布时点可判定）；`POST /api/restore/pending/:id/confirm`（确认＝临时字节按命名规则移入正式库＋`upsertFile` 唯一写点计成功、pending 行终态）；`POST /api/restore/pending/:id/discard`（删除临时错误图、保留可处理态，802，pending 行终态）；`POST /api/restore/pending/:id/retry`（用持久行重建原请求 enqueue——workId/pageKey/tier/angle/contentKey 均出自 018 表，无需客户端回传，803）。确认前不计成功（798）。
- 待确认状态持久化＝`018_restore.sql` 新表，唯一写者＝`restore/pending.js`（800）；行含原始请求（workId/pageKey/tier/angle/contentKey）与临时字节路径——重启后可继续处理且临时字节仍在。

### 2.4 偏好键（扩展现有端点，不新建端点）

- `PUT /api/ui-prefs/hd_preview_cache_max_bytes` `{value}` → 正整数校验（键表唯一登记处＝`waterfall/prefs.js:14`，校验沿用 `task-routes.js` checkKey 分派至 `prefs.js:34#validatePrefValue`）；`preview/cache.js` 经组合根注入读取（默认 128MiB，§7-5）。非法值 `400 invalid_pref_value`。

## §3 状态持有者登记表

| 持有者 | 状态内容 | 读写方 |
|---|---|---|
| `src/server/download/queue.js`（工厂闭包，新增登记） | 运行/排队/失败任务表、会话成功历史、重试退避计时、在途中止柄 | 写：queue 自身（service 经 enqueue 入口）；读：`download/routes.js`、`DownloadPanel.vue`（经 GET） |
| `src/server/cover/cache.js`（工厂闭包＋磁盘目录 `dataDir/cover/`，新增登记） | 普通封面缓存条目索引与文件 | 写：cache 自身；读：`cover/routes.js`、`cover/generator.js` |
| `src/server/cover/generator.js`（工厂闭包，新增登记） | 重建调度队列（visible/imminent/rest 三组）、失败退避、在途集合（同身份 GET 共享同一 promise） | 写：generator 自身；读：`cover/routes.js`、`POST /api/cover/schedule` |
| `src/web/shell/store.js`（既有豁免持有者） | 补回勾选会话态新键 `restoreUi`＝已选集合（单一表示；计数不驻状态，展示由 restore-model 同一集合派生）；`downloadPanelOpen`/`restorePanelOpen` 开合键；`onDownloadChanged`/`onCoverChanged` 登记钩子 | 写/读：`RestorePanel.vue`/`DownloadPanel.vue`/`WaterfallCard.vue` 经纯函数＋store 写入口/登记钩子 |
| `src/server/preview/cache.js`（B05 方案已登记） | 高清临时预览缓存条目；本批仅容量上限参数化，语义不变 | 同 B05 登记行 |
| `src/web/waterfall/preview-model.js`（B05 已登记） | 实时角度状态；B06 只读，不新增写口 | 同 B05 登记行 |

除上表外本批不新增任何全局/模块级可变状态；`download/queue.js`、`restore/pending.js` 的持久事实分别落 sqlite 表（download 任务态持久表＝M1 迁移文件 `017_download.sql`，唯一写者＝queue），不驻内存。

## §4 每文件一句职责

新增（服务端）：

| 文件 | 职责（一句） |
|---|---|
| `src/server/download/queue.js` | 负责下载任务队列生命周期：入队去重、FIFO 执行、失败无限重试、重启恢复、会话历史与画师移除终止。 |
| `src/server/download/service.js` | 负责单次下载请求编排：点击入口、重复/完整文件跳过判定、任务创建与状态回写。 |
| `src/server/download/source-selection.js` | 负责正式原图来源与版本选择：P>Y>D 纪律、32MiB 同尺寸小版本优先、安全流式下载参数。 |
| `src/server/download/naming.js` | 负责下载落盘的目录与文件名构造：数字子目录、复用既有图片名规则。 |
| `src/server/download/writer.js` | 负责下载产物原子落盘与实时角度 `.rot` 边车写入。 |
| `src/server/download/validator.js` | 负责下载完成后的实得尺寸/完整性准入判定。 |
| `src/server/download/routes.js` | 负责下载域 HTTP 边界：POST 请求与 GET 任务列表。 |
| `src/server/library/rotations.js` | 负责 `.rot` 边车内容的唯一读写：readAngle（读入并解析角度，缺文件/无法解析＝null）与 writeAngle（下载写点）——内容格式单一解析/序列化点。 |
| `src/server/cover/cache.js` | 负责普通封面长期缓存条目的读写与按画师清理。 |
| `src/server/cover/generator.js` | 负责封面生成调度：本地原图优先、可见优先排序、失败让位重试。 |
| `src/server/cover/routes.js` | 负责封面域 HTTP 边界：GET 封面字节与 POST 按画师清理。 |
| `src/server/restore/pending.js` | 负责待确认图片的登记、确认/放弃与持久化（`018_restore` 表唯一写者）。 |
| `src/server/restore/routes.js` | 负责补回域 HTTP 边界：无本地清单、勾选下载与待确认处理。 |
| `src/server/image/format.js` | 负责图像格式能力唯一权威判定：嗅探（含 AVIF/JXL）、解码探测（sharp）与静态/动画分类（含动态 AVIF）——自 `preview/hd.js` 迁入。 |
| `src/server/db/migrations/017_download.sql` | 下载任务持久态表。 |
| `src/server/db/migrations/018_restore.sql` | 待确认图片持久表。 |

修改（服务端）：

| 文件 | 增量（一句） |
|---|---|
| `src/server/library/removal.js` | createRemoval 增可选 downloadQueue 参数：非空时 cleanups 数组追加经注入的 `clearForArtist`（removal.js:8 注释兑现）。 |
| `src/server/library/routes.js` | createLibraryServices 改收组合根注入的 libraryRepo/pathConfig（原内部创建提升至组合根，装配序见 §4 main.js 行），增 downloadQueue 参数透传 createRemoval；redownload 占位触发改接 `download/service.js`。 |
| `src/server/http/routes.js` | 装配 download/cover/restore 三域路由工厂与依赖注入。 |
| `src/server/main.js` | 装配序唯一权威说明（本行）：①建库域基础件——`libraryRepo = createLibraryRepository(db)`、`pathConfig = createPathConfig({repo: libraryRepo, initialRoot: config.libraryRoot, fsOps})`（提升自现源 `library/routes.js:16—17` 内部创建）；②建下载域——`downloadQueue = createDownloadQueue({db, libraryRepo, pathConfig, …})`（§2.1 依赖全注入，此刻①已就绪）；③接线库域——`library = createLibraryServices({db, libraryRepo, pathConfig, …, downloadQueue})`，内部 `createRemoval({…, downloadQueue})`、cleanups 追加其 `clearForArtist`（removal.js:8 注释兑现），removal 持有引用与②同一实例；services 增补既有 `platformPool` 等对象传递（装配仍下沉 routes，最小增量）。 |
| `src/server/platform/http-get.js` | 同一函数新增可选流式读正文参数（`options.stream`：块间停滞计时、无总时长上限；既有调用面零改动，不并排另起出网点）。 |
| `src/server/platform/adapters/yandere.js`、`src/server/platform/adapters/danbooru.js` | 输出增站点自带同尺寸 JPEG 变体字段（声明宽高/字节；P 无站点同尺寸小版，pixiv 不改）。 |
| `src/server/preview/hd.js` | 嗅探与动画判定迁至 `image/format.js`，本文件改为消费方（fetchPreview 契约不变）。 |
| `src/server/waterfall/repository.js` | cardOf 经注入 `rotAngleOf` 出料 `rotAngle`；增 `workByLocalFile` 反向查询（pid/页匹配约定与 matchLocalFile 同源）。 |
| `src/server/waterfall/prefs.js` | 注册 `hd_preview_cache_max_bytes` 键与正整数校验。 |
| `src/server/preview/cache.js` | 容量上限参数化（淘汰语义不变）。 |
| `src/server/artist-panel/stream.js` | 事件常量区增 `DOWNLOAD_CHANGED`、`COVER_READY`（首个发布方＝queue 状态写点、generator 成功写点）。 |

新增/修改（web）：

| 文件 | 职责/增量（一句） |
|---|---|
| `src/web/waterfall/CardActions.vue` | 增封面下载按钮与悬停菜单 2/3/4（emit download tier）；消费链＝WaterfallCard/Masonry 转发、WaterfallPage 经 api.requestDownload。 |
| `src/web/waterfall/PreviewToolbar.vue` | 菜单项标签改 2/3/4 并接执行链（M4 已有菜单结构）。 |
| `src/web/waterfall/WaterfallCard.vue` | 封面 img 本体接入：断网/未缓存占位、原位替换、占位可点进详情；转发 CardActions download 事件；COVER_READY 单次重取。 |
| `src/web/waterfall/DownloadPanel.vue` | 下载任务面板：挂载＝App.vue 模态宿主、入口＝TopBar 既有 downloads 动作（store 开合键）；任务行进度区＝全工程唯一下载进度表示（loaded/total 口径）。 |
| `src/web/waterfall/WaterfallMasonry.vue` | 转发卡片 download 事件与 viewport 三组事件（布局事实单点输出，无新状态）。 |
| `src/web/waterfall/PreviewDialog.vue` | 下载执行接缝填实：经 api.requestDownload 提交并按真实结果回执；占位文案删除。 |
| `src/web/waterfall/preview-model.js` | rotationOf 回退序增 card.rotAngle 段（会话角度→card.rotAngle→0，纯函数读面；card.rotAngle 经卡片出料，见 §4 waterfall/repository.js 行；不新增写口）。 |
| `src/web/shell/TopBar.vue` | downloads 动作占位（L148「尚未建立（@B06）」提示）改为打开 DownloadPanel。 |
| `src/web/App.vue` | 模态宿主增 DownloadPanel/RestorePanel 挂载位（与 LogsModal 同位）。 |
| `src/web/waterfall/ViewFilterControl.vue` | 增「补回」入口按钮（打开 RestorePanel）。 |
| `src/web/waterfall/CardContextMenu.vue` | 增「清理该画师封面缓存」菜单项（POST /api/cover/purge-artist，经 api.js 封装）。 |
| `src/web/api.js` | 增 requestDownload/syncCoverSchedule/cover/purge/restore 请求封装（单一封装点）。 |
| `src/web/restore/RestorePanel.vue` | 补回面板 UI：无本地清单、勾选下载、待确认处理。 |
| `src/web/restore/restore-model.js` | 补回勾选与可见筛选纯函数。 |
| `src/web/shell/SettingsDialog.vue` | 高清临时缓存容量字段（经既有 ui-prefs 端点）。 |
| `src/web/shell/store.js` | `restoreUi`＝已选集合单一表示（计数派生不驻状态）；增 downloadPanelOpen/restorePanelOpen 开合键与 onDownloadChanged/onCoverChanged 登记钩子（既有豁免持有者）。 |
| `src/web/main.js` | `DOWNLOAD_CHANGED` 订阅 → 面板重取＋store `onDownloadChanged` 登记钩子（卡片角标重取）；`COVER_READY` 订阅 → store `onCoverChanged` 登记钩子。 |

**体积红线**（分文件预估，实施后不越 20 KB）：`WaterfallPage.vue` 现 19452 B——本批增量＝viewport/封面下载转发与占位方法删除（净约 +250B），预计 ≈19.7 KB，唯一近线文件；若逼近上限即把封面下载转发拆为独立小模块（按功能边界拆，禁止压缩/生成绕过）。`CardActions.vue` 现 4172 B＋菜单 ≈1.5 KB→≈5.7 KB；`PreviewDialog.vue` ≈10.9 KB＋执行接缝 ≈0.4 KB；新增文件均远低于上限（queue ≈8 KB、writer ≈6 KB、service ≈5 KB、source-selection ≈4 KB、format ≈6 KB（迁入后）、pending ≈5 KB、RestorePanel ≈8 KB、DownloadPanel ≈6 KB、rotations ≈1.5 KB）；修改文件 `hd.js` 迁出后 ≈6.5 KB、`http-get.js` ≈6.9 KB、`preview-model.js` 现 5058 B＋回退序增量 <0.2 KB，App/TopBar/ViewFilterControl/CardContextMenu 增量各 <0.5 KB；施工前置不产出超限文件。

## §5 依赖顺序表与施工 M 切分建议

### 5.1 本批消费的数据（缺提供方者不得排在前）

| 本批消费 | 提供方 | 提供批次/状态 |
|---|---|---|
| work/work_source/work_version（来源、页、content_key、状态） | `platform/works/admission.js`、`availability.js`、`versions.js` | B02 已收口 |
| 临时/永久失效分类与确认删除门 | `platform/failure.js` | B02 已收口 |
| 图片传输槽与三级仲裁序（preview/download/background） | `platform/port-pool.js` | B02 已收口 |
| 已发布集合、页事实、预览事实 | `crawl/gates.js`、`waterfall/repository.js` | B04/B05 已收口 |
| 本地文件记录、存在性核查、路径闸门、图片名解析 | `library/repository.js`、`presence.js`、`path-config.js`、`naming.js` | B03 已收口 |
| 高清取图 URL 解析与内容嗅探 | `preview/hd.js`（取图）＋`image/format.js`（格式能力，本批 M1 自 hd.js 迁入并扩展 AVIF/JXL/动态 AVIF） | B05 M4 已收口；格式扩展本批交付 |
| 实时旋转角度事实 | `web/waterfall/preview-model.js` | B05 M2/M4 已收口 |
| 下载触发事件（缺失重下、预览菜单 emit） | `library/routes.js` redownload 占位、`PreviewToolbar/CardActions` emit | B03/B05 已交付占位与 emit，执行链本批接 |
| 相似度消费面（AVIF/JXL 解码产物喂入） | B05/M5（在跑） | **未收口**——B06 的 77/80 只交付格式能力与原字节链，相似度全链复核随 B05/M5 交付后执行（§6-77/80 标注） |
| 管理记录恢复/导入触发 | B07（批次序在后） | **未交付**——795 的导入段挂起，读取面随 M4 先行交付，收口判定按 §6.1 不判已实现 |

### 5.2 施工 M 切分建议（按功能边界，不按文件切；共 76 seq）

| M | 主题 | seq（计数） | 关键产出 |
|---|---|---|---|
| M1 | 下载任务域核心 | 708,709,710,711,713,714,715,716,720,721,723,726,728,729,730,731,734,735,736 ＋ 89,1066,71,1030,1031,1070（25） | `download/queue.js`、`service.js`、`source-selection.js`、`naming.js`、`writer.js`、`validator.js`、`routes.js`、`017_download.sql`；`image/format.js`（自 hd.js 迁入，E03 提供顺序闭合）、`library/rotations.js`、http-get.js 流式参数、适配器小版输出、stream.js `DOWNLOAD_CHANGED` 常量与 queue 发布装配（736 生产面）；REQ-D019-4 `.rot` 边车写入链 |
| M2 | 下载面板、接线与负向清单 | 712,717,718,719,722,724,725,727,732,733,737,738,739 ＋ 23,30,54,61,73,83,87（20） | `DownloadPanel.vue`（App.vue 挂载＋TopBar 入口）、removal 接线、redownload 接线（relPath→workByLocalFile 重建链）、stream 事件订阅与角标登记钩子接线、CardActions/Masonry 转发链、负向断言面（含事件注册零调用面）；REQ-D019-1 断言补全 |
| M3 | 封面缓存 | 740—750 ＋ 69,79（13） | `cover/cache.js`、`cover/generator.js`、`cover/routes.js`、容量偏好键、卡片封面本体、`POST /api/cover/schedule` 与 Masonry viewport 转发、`COVER_READY` 事件与卡片单次重取、右键清理入口 |
| M4 | 补回与待确认 | 795—809 ＋ 1035（16） | `restore/pending.js`、`restore/routes.js`、`018_restore.sql`、`RestorePanel.vue`、`restore-model.js` |
| M5 | 格式链全链复核 | 77,80（2） | 五格式端点级全链与相似度段复核（format 能力 M1 已交付）；依赖 B05/M5 相似度消费面交付后复核 |

切分依据：M1—M2 之间以「任务域可脱离面板运行」（领域可脱离 UI 测试）划界；M3 独立成域，只依赖 M1 的选源/取图底座；M4 依赖 M1 队列；M5 的格式能力本体不依赖相似度实现，故排在最后并在收口时如实标注依赖段。

## §6 验收断言

逐 seq 至少一条可运行断言；用例名形态 `B06-<seq> <语义>`（unit/integration/e2e 按域归属落位，施工期按既有目录惯例定文件）。负向规则一律用「缺席/零调用/零词面」断言；77/80 的相似度段与 795 的导入段为依赖段，断言只覆盖本批交付面并标注依赖。

| seq | 断言 |
|---:|---|
| 23 | `B06-23 无磁盘空间保护与强制删除入口`：下载域导出面与调用面枚举 0 命中；失败恢复/重试路径不删除文件或任务；系统磁盘错误处理保留＝本地写盘失败任务保留失败态继续重试（§2.1 失败语义）＋`B06-730` 失败即弃断言承接，不强行删除文件或任务 |
| 30 | `B06-30 无带宽上限配置项`：`limits.js` 键集枚举无新增、下载域无带宽/大小阈值可配置面 |
| 54 | `B06-54 下载目录无旁侧元数据文件`：写盘后目录清单只有图片文件与既有 `.rot` 边车，无 JSON/文本产物 |
| 61 | `B06-61 保存前无容量提醒分支`：请求→落盘流程无容量判定路径；既有错误与重试语义不变 |
| 69 | `B06-69 容量上限可配置并生效`：PUT 合法值→缓存按新上限淘汰；非法值 400；在途预览不被强制关闭；GM-195 手动清空入口＝设置对话框/预览工具栏「清空高清缓存」词面 0 命中；既有淘汰行为回归承担＝`tests/integration/preview/preview-cache.test.js`（容量缩小安全淘汰、在途不关闭） |
| 71 | `B06-71 正式下载选源纪律`：P 临时失效→等待重试不降源；确认删除→按现行较低有效来源；命名依据＝选中来源；不新增高清预览实际取图平台、是否临时回退的专门可见状态＝组件源「实际取图平台」「临时回退」词面 grep 0 命中，扫描面＝实际预览渲染面四文件 `PreviewDialog.vue`＋`PreviewImage.vue`＋`PreviewToolbar.vue`＋`DownloadPanel.vue`（高清图外层＝`PreviewImage.vue:16—25`）；运行断言＝挂载完整预览（PreviewDialog 宿主含 `preview-image`/`preview-notice`），P 临时回退 Y 样本下图片容器 DOM 属性/子节点枚举无来源状态与 title 注入（`preview-canvas` 内节点清点） |
| 73 | `B06-73 无预计尺寸/大小展示`：工具条/卡片/面板三面词面 0 命中；尺寸准入仍按实得值 |
| 77 | `B06-77 静态 AVIF 全链`（实产 bytes）：合法 AVIF 源→原字节与扩展名保存、解码（`image/format.js` decodeProbe）、封面生成、尺寸验证全绿；集成面＝真实 `/api/preview/hd` 与封面端点走五格式 fixture（不直调函数）；动态排除边界样本＝动态 AVIF（ftyp 动画形态）、动态 GIF 与静态 GIF 各一样本、动态 WebP、ugoira（zip）→排除（静态 GIF＝普通图片放行）；相似度段依赖 B05/M5，交付后复核 |
| 79 | `B06-79 无缓存目录自定义`：ui_pref 键集枚举无目录键；两套缓存目录保持软件默认 |
| 80 | `B06-80 常见静态格式链`（实产 bytes）：JPEG/PNG/静态 WebP/JXL/静态 AVIF 五格式保存原字节＋解码（`image/format.js` decodeProbe）＋封面生成＋尺寸验证全绿（含端点级集成：真实 `/api/preview/hd` 与封面端点）；相似度段依赖 B05/M5 |
| 83 | `B06-83 任务出料无 ETA`：GET tasks 键集枚举无 ETA/倒计时字段；进度＝receivedBytes/totalBytes 契约（同一任务运行中两次查询 receivedBytes 增长）、状态＝六值枚举、错误字段保留 |
| 87 | `B06-87 无壁纸整理入口`：瀑布流菜单/动作条词面与构件 0 命中；既有定位动作保留并可用 |
| 89 | `B06-89 32MiB 同尺寸小版本优先`：≤33,554,432B 选原始；>阈值且存在验证合格的同尺寸更小静态版本→选小版（保留其原字节与真实扩展名；候选经 `yandere.js`/`danbooru.js` 变体输出 fixture 进入选择器，集成断言不用手造选项；任务对象 `lossy:true`→面板呈现「可能有损」）；无合格小版→流式原始文件成功——三条传输形态用例＝①67,108,865 B（64MiB+1）快速成功（产物哈希＝来源哈希）；②合规慢链每秒供块、总时长跨 30 秒→仍成功（排除总超时反例，行为级）；③真实停滞 >30s（块间无数据）→失败进既有退避恢复（errorKind 分类不变）；64MiB/30s 硬上限缺席＝`src/server/download/`＋`src/server/platform/http-get.js` 源 grep 键集合 `max_download_size|MAX_DOWNLOAD_SIZE|download_total_timeout|DOWNLOAD_TOTAL_TIMEOUT|67108864|64 * 1024 * 1024|30 * 1000` 0 命中（`limits.js` 键集亦无新增，见 §6-30）；缩略图/sample 拒绝；无阈值/带宽 UI |
| 708 | `B06-708 仅点击才正式保存`：无请求→无下载调用；点击→落盘（入口链＝CardActions 按钮实点击→Masonry 转发→WaterfallPage→api.requestDownload→POST 落盘；详情链＝PreviewDialog 菜单实点击→同一封装）；瀑布流无自动下载路径（定时器/启动/事件注册零调用面见 §6-738 事件注册组） |
| 709 | `B06-709 只下载点中一张`：相似簇内点选一张→仅该卡产生任务，其余成员零任务 |
| 710 | `B06-710 完整相同图跳过`：完成行 content_key＝获选版本 content_key 且文件 present→返回 skipped 且已下载状态保留（判据＝§2.1 版本身份；页匹配不充当内容相同） |
| 711 | `B06-711 每页独立任务`：多页作品 p0/p1 分别点击→各自任务与落盘文件 |
| 712 | `B06-712 无批量下载入口`：页面 API 与 UI 构件 0 命中，仅单卡点击 |
| 713 | `B06-713 并行任务允许`：任务 1 运行中→任务 2 可入队并执行，不拒绝 |
| 714 | `B06-714 无暂停取消且失败持续重试`：队列导出面与路由无 cancel/pause；注入失败→按退避持续重试直至成功 |
| 715 | `B06-715 重启自动恢复`：制造未完成任务→重启（恢复链）→任务回队列继续执行 |
| 716 | `B06-716 原格式保存`：下载产物字节＝来源响应字节（哈希相等，与下载角度无关）；下载时写入当时角度 `.rot` 边车；冷启动读回＝新会话打开同一本地图显示 transform＝边车角度、下一次下载载荷角度＝边车角度（读入入口唯一＝`library/rotations.js`，经卡片出料 `rotAngle` 与 rotationOf 回退消费）；无转码/重采样路径 |
| 717 | `B06-717 状态角标与任务面板`：TopBar downloads 动作打开面板→挂载可见；失败任务在面板呈现失败态、运行任务呈现真实进度（receivedBytes 增长）、成功收进可展开历史（完整链，不只失败态）；卡片角标沿用既有构件 |
| 718 | `B06-718 完成收进历史`：完成→移出运行列表进入会话历史；持久记录不动 |
| 719 | `B06-719 移除画师终止任务`：removeArtist→该画师未完成任务全部终态；其他画师任务不受影响；在途竞争红例＝首任务阻塞至写盘前、执行画师移除后放行→断言不落盘、不回写、不重试（原文本只置任务行挡不住该反例）；装配序断言＝`B06-719 装配序可达与同一实例`：按 §4 main.js 行三步顺序构造可达，且 createRemoval cleanups 内 clearForArtist 闭包捕获的 queue 与组合根② `downloadQueue` 同一实例（removalQueueRef === downloadQueue）；装配说明唯一在 §4 |
| 720 | `B06-720 尺寸准入重试`：实得尺寸不达 1700/770→失败重试；达标→完成 |
| 721 | `B06-721 真实完整文件跳过`：present 且解码可读（`image/format.js` decodeProbe，M1 交付）→跳过；占位损坏文件不冒充完整（按可解码判定） |
| 722 | `B06-722 无自动损坏检测`：后台扫描/自动重下/自动修复/强制替换路径 0 命中 |
| 723 | `B06-723 单任务去重`：同图重复点击→返回同 taskId，不新增调度；运行/排队/失败退避/线路等待四态逐一从真实请求入口断言键存活（§2.1） |
| 724 | `B06-724 进度区复用`：全工程下载进度显示唯一＝DownloadPanel 任务行进度条（loaded/total 口径＝冻结件 L8366—8372 同源；dashboard 抓取构件 TaskSourceProgress 接分源聚合、口径不同不复制）；断言＝同一任务运行中进度区文本两次查询变化（先首块后接近完成可区分） |
| 725 | `B06-725 无立即重试按钮`：面板/菜单词面与 API 面 0 命中 |
| 726 | `B06-726 跨源一致共享状态`：同 content_key 另一来源已下载→跳过共享状态；不同 content_key→不互认、独立任务独立落盘（不覆盖既有文件，冲突名走 dedupeName）；第二次同版本→跳过且不复制不替换。红例＝Y 文件在、P 获选不同版本——页匹配误跳过被版本身份判定挡住；绿例＝同版本仍跳过 |
| 727 | `B06-727 无忽略功能`：单图忽略/不感兴趣词面与入口 0 命中 |
| 728 | `B06-728 队列去重`：已入队同图重复提交→合并，保留原队列位；失败退避/线路等待态同占键不重排（§2.1 键存活期） |
| 729 | `B06-729 重启保留成功并续跑`：成功文件保留；未完成任务自动继续 |
| 730 | `B06-730 无断点续传`：中断→盘上无部分文件；重下从临时文件起完整写入 |
| 731 | `B06-731 断网等待恢复`：注入 `'connection'`/`timeout`/`read_failed`（`network-health.js:15#isLineFault` 命中面）→任务保持等待态；下一次退避重试探测成功→自动续跑；无恢复事件源/独立探测器（导出面与定时器 0 命中） |
| 732 | `B06-732 后台可查进度`：任务运行中 GET tasks 返回当前 status 与 receivedBytes/totalBytes（大图先完成首块再停在中途→两次查询 status 同为 running 但 receivedBytes 递增，进度差异可观察） |
| 733 | `B06-733 状态可见分区`：TopBar 打开面板→运行/失败常显；成功在可展开历史；文件不被删除（挂载点＝App.vue 模态宿主，打开瀑布流即可经 TopBar 见面板） |
| 734 | `B06-734 FIFO 不插队`：连续入队→执行序＝入队序 |
| 735 | `B06-735 自动跳过重复`：命中既有完整文件（完成行 content_key＝获选版本且文件 present）→跳过，不复制不替换；同页不同版本不入该分支（§6-726 反例承接） |
| 736 | `B06-736 逐卡独立状态`：同作品 p0 已下载、p1 未下载→两卡角标各异；即时更新链＝DOWNLOAD_CHANGED→登记钩子→所在页重取→出料 owned/present 更新（挂载卡无须人工刷新即变角标） |
| 737 | `B06-737 无暂停取消入口`：API 面＋UI 词面 0 命中 |
| 738 | `B06-738 删除态与重下闭环`：软件外删除→已删除标记；主动重下成功→立即更新已下载、标记清除（更新链＝§6-736 登记钩子页重取，挂载卡无须人工刷新）；历史保留、无曾删除专用 UI；重下重建＝relPath→parseImageName→workByLocalFile→自动选档＋边车角度→同一请求服务入队（两条入口同一执行链）；不新增软件内删除功能/额外校验入口/自动补回＝`library/routes.js` 路由表枚举仅既有 5 端点（GET status、POST root、POST rescan、POST redownload、POST repair/:id/apply）无 DELETE 本地文件端点、无新增「先校验后删」入口；事件注册零调用面＝web/main.js stream 登记表枚举（panel/review/crawl/download/cover-ready 五处理器），DOWNLOAD_CHANGED 与 COVER_READY 处理器体只含重取/角标更新、不含 enqueue 或 restore POST 调用（处理器体语句面断言），补回任务仅由 `POST /api/restore/download` 手动勾选创建（定时器/启动钩子自动补回调用 0 命中）；按 Q53 保留旧有筛选更新节奏＝状态变动只走既有增量更新，断言卡片顺序数组与排序键保持不变、全量 sort/refilter/refresh 调用 0 命中 |
| 739 | `B06-739 会话历史边界`：重启后面板无上次完成项；本地文件、持久记录、备份记录不动；无清空按钮 |
| 740 | `B06-740 断网占位不清卡`：断网＋未缓存→占位显示、卡片保留 |
| 741 | `B06-741 缓存分区与清理`：封面长期缓存持久；按画师清理生效（入口＝右键菜单实点击→POST purge-artist→条目计数变化）；高清临时缓存独立淘汰；容量键见 §6-69 |
| 742 | `B06-742 缺失封面本地重生`：删缓存→优先本地完整原图重生（缩放/格式探测走 `image/format.js`，M1 已交付）；无本地→远端获取（URL 解析经注入的适配器公开方法，与 hd.js 同一公开边界，不深入内部 resolveUrl） |
| 743 | `B06-743 指定画师清理`：右键菜单实点击 purge-artist 只清该画师条目；其他画师缓存计数不变；无全站清空入口 |
| 744 | `B06-744 虚拟滚动视觉稳定`：封面替换前后卡片位置/尺寸/布局断言不变 |
| 745 | `B06-745 清理后按需重建`：清理后无批量重建调用；首次实际展示（挂载卡 GET）才生成；清理动作与重新打开画师两个触发时刻分开断言 |
| 746 | `B06-746 可见优先`：三组排程断言＝可见→即将可见（视口下缘外一屏样本）→后台顺序完成；前台 GET（preview tier）与后台重建（background tier）经 port-pool 既有 acquire 仲裁让位 |
| 747 | `B06-747 失败让位重试`：单封面失败→其他封面继续；失败封面后台重试恢复 |
| 748 | `B06-748 原位替换`：首个 GET 404→占位保持；后台成功→COVER_READY 事件→匹配卡单次重取→原位替换（无轮询：事件后至多一次重取）；无整页刷新 |
| 749 | `B06-749 占位可进详情`：占位卡点击→预览打开、元数据先显、图片到位自动呈现 |
| 750 | `B06-750 重开画师恢复节奏`：清理后重开（数百条作品保持首屏）→schedule 三组清单入列→可见优先逐批加载、屏外作品经 rest 组后台完成；未就绪占位可点；无立即批量重建 |
| 795 | `B06-795 恢复记录与缺失标记`：记录/编号/链接保留（出料含来源行 originUrl，两平台同 PID 可区分还原）；无本地按 owned/present 事实标记；可确定历史＝`recorded`（曾有库记录）；GET 契约键集枚举无 missingKind（恒空字段删除）；导入触发段依赖 @B07（本批只断读取面） |
| 796 | `B06-796 手动补回不自动启动`：无勾选→零任务产生；勾选→任务创建；入口实点击链＝ViewFilterControl「补回」按钮→RestorePanel 挂载可见→勾选 POST（复合身份） |
| 797 | `B06-797 补回结果保留`：成功文件保留；失败原因与状态保留并按既有无限重试继续 |
| 798 | `B06-798 待确认人工决定`：疑似异常经生产链登记（queue 写盘成功→pendingIntake 分流→临时字节与登记行共同提交）；确认前 owned 不变、不计成功；确认后才保存成功的分支＝确认→临时字节移入正式库＋upsertFile 计成功 |
| 799 | `B06-799 集中展示不打断`：正常下载任务全程不受影响（A 进待确认终态、B 继续完成）；登记即出现在 GET pending 清单（发布时点可判定）；混合批次测试＝多任务中 A 先异常、B 仍运行→清单出现 A、B 不受阻 |
| 800 | `B06-800 待确认持久`：登记→重启→状态仍在且可继续处理；冷启动校验临时字节仍在（共同提交：文件与登记行同步骤落定）；确认/放弃各验一次闭合 |
| 801 | `B06-801 待确认跳过`：处理流程跳过待确认图（终态 `pending` 不重入执行）；其余按当前规则继续 |
| 802 | `B06-802 临时错误图删除`：discard→临时图删除；作品保留可后续处理态、不算补回成功 |
| 803 | `B06-803 默认跳过可主动重试`：默认跳过；单图主动重试→用持久行重建原请求新建任务执行（tier/angle/contentKey 出自 018 表，断言重建请求与原请求一致） |
| 804 | `B06-804 无本地清单勾选`：清单展示（含可确定历史 recorded 与来源链接）＋全选可用；仅勾选后创建下载任务 |
| 805 | `B06-805 默认全不勾选`：面板初始已选集合为空 |
| 806 | `B06-806 只选可见`：全选仅命中当前筛选可见项；隐藏项状态不变 |
| 807 | `B06-807 跨筛选累计`：切筛选→已选保留；累计计数＝已选集合大小（派生，无独立计数状态——可见取消/清空后计数随集合一致） |
| 808 | `B06-808 取消可见＋清空所有`：取消动作只影响可见已选；独立清空所有→已选集合清空 |
| 809 | `B06-809 直接下载勾选集`：确认动作→全部已勾选创建任务；无二次确认步骤；混合勾选（P 同作品 p1＋另一作品 p0/p1）→请求 items、任务与产物逐条按 (workId,pageKey) 对齐，清单外身份→400 |
| 1030 | `B06-1030 命名核实`：三平台各用真实适配器响应 fixture 独立断言期望文件名（期望值来自下表，不由实现生成）——P：输入事实＝`pixiv.js:69` `p.urls.original`（URL 形态 `{pid}_p{n}.{ext}`，冻结件 L6368—6369 证实源 URL 带 PID 与页），样本期望＝`{pid} p{n} {标准名}.{ext}`（多页带页段）；Y：输入事实＝`yandere.js:68` `file_url`＋冻结件 L6355—6356（旧下载名＝`domain.id.WxH` 点替换下划线，作站内编号/尺寸核实依据，不作本地命名模板），样本期望＝`{id} {标准名}.{ext}`（单页无页段）；D：输入事实＝`danbooru.js:40` `file_url`，样本期望＝`{id} {标准名}.{ext}`；编号依据＝获选来源 sourcePid（P 多页带页段，Y/D 无页段）——Y ID 123 与 P 123/p1 不套同一模板；标准画师名与标签仍各按 Y>D>P；若施工发现某平台授权材料缺命名证据，如实标注缺失段并停手报告，不以同一模板补齐；无臆造统一格式 |
| 1031 | `B06-1031 无限重试与无暂停 UI`：失败任务持续自动重试；完成成功不重复下载；暂停 UI/API 0 命中 |
| 1035 | `B06-1035 缺失不统一判补回`：从未下载/主动删除/意外丢失三种状态均不自动补回、不统一判定原因 |
| 1066 | `B06-1066 同 89 断言`：逐条引用 §6-89 全部条目——①≤32MiB 选原始；②>32MiB 合格小版优先（适配器 fixture 输入、lossy 标注）且保留其原字节；③无合格小版→67,108,865 B 快速＋慢链跨 30s＋真停滞恢复三形态流式成功（哈希相等）；④64MiB/30s 键集 grep 0 命中（含 http-get.js 扫描面）；⑤缩略图/sample 拒绝；⑥无阈值/带宽 UI（单一实现两行共用） |
| 1070 | `B06-1070 同 714/1031 断言`：引用 §6-714/§6-1031 同一断言集 |

REQ-D019-1（断言 8）：`B06-D019-1 下载菜单 2/3/4 与自动选档`——封面与详情两处菜单只有 2/3/4 三项（无「样品/高清/原文件」词面）；两处实鼠标悬停打开菜单、菜单项按 2→3→4 距离顺序排列并逐项点击发出对应 tier 的 POST；每次点击按 seq 89 口径自动选档；落盘路径＝`画师/<数字>/`（数字子目录自动创建）。
REQ-D019-4（断言 7 后半）：`B06-D019-4 下载时写 .rot`——点击旋转只改显示不写盘；下载完成→`.rot` 写入当时角度且产物字节＝来源响应字节（哈希相等，§7-10 显示层旋转口径）；读回唯一入口＝`library/rotations.js#readAngle`→卡片出料 `rotAngle`→`preview-model.js#rotationOf` 回退（会话角度→card.rotAngle→0）用于显示与后续下载；冷启动读回断言＝下载角度 90°→`.rot` 写出→新会话打开同一本地图→实际渲染的下载产物 img transform＝90°（观察对象＝带该边车的下载产物本身），下一次下载载荷角度＝90°。

## §7 `[选择]` 清单

1. **图像解码/重采样依赖＝`sharp`（npm 原生依赖）**。理由：AVIF/JXL/WebP 解码与缩放重采样单依赖覆盖，免自研解码器（旋转重采样不在本批范围，见 10）；替代＝纯 JS 解码器集（AVIF/JXL 无成熟实现）或逐格式原生库（依赖面碎）。约束：M5 出口必须以实产 bytes 证明五格式解码；若预编译二进制缺某格式，一次性更换依赖/构建配置，不写第二套解码实现。
2. **下载并行度＝2 worker（常量）**。理由：GM-055 允许并行，取常量即满足且不新增配置项（89/30 禁止新增可配置项）；替代＝严格串行（入队接受性相同，点击后等待更久）。
3. **失败自动重试节奏＝固定 5s 退避＋平台 Retry-After 优先＋线路故障态安静等待、退避重试探测成功即自动续跑（731，不新增恢复事件源）**。理由：原文只要求持续重试与恢复自动继续，未给数值；替代＝指数退避（增加状态复杂度，不取）。
4. **尺寸准入判定式＝宽≥1700 或 高≥770**。理由：义务表句式「满足1700+770」未写与/或，AND 会拒绝单边达标的横/竖图；替代＝AND（若审核对原件另有裁定，只改 `validator.js` 一处判定式与对应断言）。
5. **高清临时缓存默认容量＝128MiB（可配置）**。理由：沿用 B05 既有默认值，改可配置即满足 seq 69；替代＝更小默认值（首屏高清预览易触发淘汰抖动）。
6. **封面生成目标尺寸＝当前列宽档最大值×2**。理由：抗缩放模糊且控缓存体积；替代＝固定 600px（列宽档 0—20 变化下清晰度不稳）。
7. **待确认「疑似异常」唯一依据＝字节/解码面事实**（内容嗅探非图像、解码失败但字节完整落盘、实得尺寸与来源声明不符），不新增内容语义判定。理由：原件未给异常判定算法，字节面事实可核；替代＝不做自动疑似标记（798 的展示面就无料可展，不取）。
8. **补回面板入口挂瀑布流筛选区**（复用既有「只看未下载」谓词旁）。理由：无本地清单与筛选谓词同一数据面；替代＝顶栏新入口（多一个全局入口面，不取）。
9. **封面缓存磁盘布局＝`dataDir/cover/<safeKey>`**（工程实现细节，不对外暴露路径；键转义沿用 `cache-governor.js:22#safeKey` 同型，模块私有）。理由：扁平条目与既有响应缓存目录同构；替代＝按画师分目录（清理需目录级操作，边界更粗）。
10. **旋转产物语义＝显示层旋转（只改显示）**。理由：seq 716「正式下载文件保持原始格式，不做自动图片格式转换」与 seq 89/77「保留所下载版本原字节」共同约束产物字节恒等来源响应；`ledger/SCHEDULE.md` §6 行 266「旋转只改显示，.rot 在下载时按实时角度写入」同口径；D019-4 第 3 点「已存在 .rot 的本地图片，其角度按既有规则读取并用于显示与后续下载」即显示层读法，第 2 点「下载产出的图片按该角度旋转」按该读法执行（用户所见即旋转后画面）。替代＝产物字节重采样重编码（须新增 JXL/AVIF 重编码面、与 716/89/77 原字节断言冲突、与既有 `.rot` 显示机制叠加成双重旋转，不取）。
11. **封面排程「即将可见」窗口＝视口下缘外一屏高度内的未渲染项**。理由：义务只写「即将可见部分」未给量化；一屏与 Masonry 既有 visibleFlags 布局事实同量纲、可在同一计算内输出；替代＝下一逻辑页（服务端分页事实，粒度粗、与滚动实际脱节）或固定条数（同），不取。
12. **封面未就绪恢复＝`COVER_READY` 事件单次重取**（generator 成功写点发布；消费＝store 登记钩子→匹配占位卡单次重取）。理由：义务 748 要求就绪后原位替换可观察，事件驱动与既有 SSE 单通道同构、无轮询；替代＝客户端轮询（重试轰炸，违反 §2.2 纪律）或长挂请求（占连接、断线语义复杂），不取。
13. **流式停滞超时＝块间 30 秒无数据即断**（同一通道参数，非总时长上限；恢复走队列既有退避）。理由：义务 89 要求「合理超时……及错误恢复」且禁总超时；块间停滞计时即传输健康度判定；替代＝更长/更短常数（不取——30s 与既有默认超时同量级）。

## §8 五项要求逐条表态与自检指纹

1. **功能完整**：§1 76 行逐行归属＋落点，§6 逐 seq 断言；流式三形态、版本身份、待确认交接、命名证据、进度契约、UI 入口链均落到可运行断言；依赖段如实标注（77/80 相似度段随 B05/M5、795 导入段随 B07），不以格式能力/读取面冒充全链交付。
2. **模块化**：依赖单向（routes→域→注入的既有单点，无反向 import；hd.js 单向指向 image 域消费格式权威）；§4 逐文件一句职责；新代码零 `extends`（工厂注入＋组合根装配）；§3 登记全部新增可变状态；无文件超 20 KB——分文件预估见体积红线段，`WaterfallPage.vue` 唯一近线且增量已控。
3. **禁止补丁套补丁**：选源/失效分类/优先级/命名/存在性/角度全部复用既有唯一实现（`priority.js`、`failure.js`、`naming.js`、`presence.js`、`preview-model.js`）；版本身份/跳过判定单点在 service（完成行 content_key 唯一持久表示）、格式分类迁移至 format.js 单点、流式在唯一出网点函数内扩展；redownload 占位改接真链而非旁挂第二实现；无兼容层、无覆写链。
4. **禁止给不存在的东西加判定**：无暂停/取消/ETA/磁盘保护/自动损坏检测/批量下载/壁纸整理的 API、字段、UI 一律不建并以负向断言守卫（含事件注册零调用面与恒空 missingKind 删除）；待确认判定只用字节面事实且有真实生产交接（pendingIntake）；不预置无调用方的导出面。
5. **必须留下良好的修改空间**：任务状态单一表示（queue 表＋`local_file`）、版本身份单一持久表示（完成行 content_key）、封面单一缓存面、偏好键单一注册处、`.rot` 内容单一读写点（rotations.js）＋角度单一读出口（rotationOf 回退）、`restoreUi` 单一集合表示；M1—M5 按功能域独立可测，后续单点改动不跨域牵连。

指纹口径：末行指纹对「除末行指纹行外的整文件」实测（指纹行自引用哈希不可自证，复核时去除末行后重算三值即应一致）。

PLAN_B06: DONE bytes=71876 lines=351 sha256=fa97cc80773bb4077d970fcc91ff959ffdc8286873f5e2f37addf958ba8e631f
