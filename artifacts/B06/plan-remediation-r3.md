# B06 施工方案整改 r3（闭合二审全量 r1 E01—E15）

对象＝`artifacts/B06/plan.md`（唯一）。基线＝`D:\tmp\b06-srfull-r1-before.md`（整文件 47888 B、333 LF、SHA-256 `96cb79dd15538557b5e17700bdec4fa3f737204a1950c28cb8e27b75f174dc9e`，与 r1 报告指纹相符，实测一致）。判据＝`artifacts/B06/plan-second-review-full-r1.md`（FAIL/15，E01—E15）＋其结构复核节 FAIL 项。本报告逐条给出：违反项出处（r1 报告行）→ 改在 plan.md 哪几行 → 新判据可运行形态 → 红／绿各一条 → 五项自证。落盘纪律＝每闭合 2—3 条阻断写盘一次；候选末行指纹在全部改完后重算（口径同 r1 O01：去掉末行 DONE 后整段实测）。

## E01 大文件链流式化＋扫描面扩到真实入口＋小版真实输入

出处：r1「E01」节（违反最高要求 1、3，影响 89、1066）：唯一出网点 `http-get.js:47—51` 计时覆盖全文、L75 对 binary `arrayBuffer()` 整体返回；候选只写「安全流式下载参数」未把同一通道流式消费纳入 §4；L242 扫描只查 `src/server/download/` 且十进制字面集漏 `64 * 1024 * 1024`、`30 * 1000`；64MiB+1 快速用例排除不了 30 秒总限反例；小版候选须来自适配器公开输出并给出「可能有损」用户可见面。

改动落点（plan.md）：

- §2.1「下载执行出网」行：同一函数新增可选 `options.stream`（onChunk 逐块交付、计时改块间停滞计时、无总时长上限；既有调用面零改动，不并排另起 fetch）。
- §2.1 新增「小版候选输入」行：`yandere.js:68`/`danbooru.js:40` 增输出站点自带同尺寸 JPEG 变体、`pixiv.js:69` 仅 original（P 无站点同尺寸小版）；选中小版任务对象带 `lossy: true`，消费方＝DownloadPanel 任务行「可能有损」。
- §4 修改表增两行：`platform/http-get.js`（流式参数）、`platform/adapters/yandere.js`、`danbooru.js`（变体输出）。
- §6-89/§6-1066：扫描面扩到 `src/server/download/`＋`src/server/platform/http-get.js`，键集合补 `64 * 1024 * 1024|30 * 1000`；传输形态三条用例（64MiB+1 快速／合规慢链跨 30s／真停滞恢复）。
- §7-13（新增选择）：流式停滞超时＝块间 30 秒，非总时长上限。

怎么算（新判据的可运行形态）：慢链用例以受控服务器每秒供一块、总时长跨 30 秒，任务仍成功且产物哈希＝来源哈希——原候选文本下该链被整体超时判负；真停滞用例块间 >30s 无数据→失败走既有退避恢复（errorKind 分类不变）。小版链以适配器响应 fixture（真实字段形态）驱动 source-selection，断言选中小版后任务对象 `lossy:true` 且面板呈现「可能有损」。

红：r1 反例「合规慢链持续供块跨 30 秒被整体超时、调用层拿不到边读边落盘正文」——原候选文本下必红；新文本（停滞计时＋流式消费）下红转绿。绿：64MiB+1 快速成功与 ≤32MiB 原始文件路径不变，仍放行。

五项自证：①功能完整＝89/1066 三条传输形态＋小版真实输入＋lossy 呈现均有断言面；②模块化＝流式能力落在唯一出网点函数内（§4 职责行），writer 只消费 onChunk，无第二出网实现；③无补丁套补丁＝同一通道同一函数扩展可选参数（与 B02 通道扩展同型），未旁挂 fetch；④不给不存在的东西加判定＝`stream` 参数唯一调用方＝writer，`lossy` 字段唯一消费方＝面板文案；⑤修改空间＝可选参数不动既有调用面，后续阈值/超时只动 §7-13 与 writer。

## E02 预览负向扫描对准实际渲染面

出处：r1「E02」节（违反最高要求 1，影响 71）：扫描面只有 `PreviewToolbar.vue`/`DownloadPanel.vue`；实际高清图在 `PreviewImage.vue:16—25`、宿主 `PreviewDialog.vue`；回退样本下在该容器加来源状态/title，两处孤立组件查询仍为零。

改动落点：§1-71 落点行＋§6-71 断言行——扫描面＝四文件 `PreviewDialog.vue`＋`PreviewImage.vue`＋`PreviewToolbar.vue`＋`DownloadPanel.vue`；运行断言＝挂载完整预览（宿主含 `preview-image`/`preview-notice`），P 临时回退 Y 样本下图片容器 DOM 属性/子节点枚举无来源状态与 title 注入。

怎么算：e2e 以临时回退样本挂载 PreviewDialog，对 `preview-canvas`/`preview-image` 容器清点 attributes 与子节点，断言无任何「来源/回退」语义节点或 title。

红：反例「在 PreviewImage 图片容器加 title 标注临时回退来源」——原文本（只扫工具条/面板）挡不住，新文本（四文件扫描＋容器清点）下被挡。绿：正常预览（无该语义节点）仍放行。

五项自证：①扫描面与断言面对齐实际渲染面；②不新建组件，只改断言口径；③无第二实现；④不新增无读者字段（只收紧负向检查）；⑤断言落点单一（§6-71）。

## E03 格式权威单一化＋M1 前移＋动态 AVIF 闭合

出处：r1「E03」节（违反最高要求 1、2、3，影响 77、80、710、721、742）：M1 的 721 与 M3 的 742 消费 format 能力但唯一实现排在 M5；`hd.js:91—96` 不识别动态 AVIF（只有 zip/GIF/WebP 三分支）；候选让新模块拥有分类而 §4 无旧预览接线变更——格式分类两个潜在持有者；GIF 边界只测动态侧。

改动落点：

- §1-77/§1-80：format.js 改为 M1 交付；职责＝格式能力唯一权威（嗅探含 AVIF/JXL、动画分类含动态 AVIF、解码探测＝sharp），自 `preview/hd.js` 迁入，hd.js 改为消费方。
- §1-721：解码可读判定走 format.js decodeProbe（M1 同批交付，提供顺序缺口闭合）。
- §4 新增行职责更新＋修改表增 `preview/hd.js` 行（嗅探/动画判定迁出，fetchPreview 契约不变）。
- §5.1 格式行、§5.2 M1/M5 产出更新（M5＝五格式端点级全链与相似度段复核）。
- §6-77/§6-80：端点级集成（真实 `/api/preview/hd` 与封面端点走五格式 fixture）；动态排除边界样本＝动态 AVIF、动态 GIF 与静态 GIF 各一样本、动态 WebP、ugoira；§6-710/§6-721/§6-742 断言随判据更新。

怎么算：现源 `hd.js:91—97` 的 `isAnimatable` 只判 zip/GIF 帧/WebP ANIM——动态 AVIF 样本在现有高清端点会走到 `hd.js:181—188` 成功返回（r1 反例）；迁入 format.js 后分类扩展 AVIF ftyp 动画形态，同一 fixture 在 `/api/preview/hd` 与封面端点上被排除；静态 GIF 样本放行（原文边界两侧都有样本）。

红：r1 反例「动态 AVIF 在现有高清端点成功返回」——原文本被挡（义务要求排除而现有出口排除不掉）；新文本以真实端点 fixture 证明排除。绿：静态 AVIF/JXL/WebP/JPEG/PNG 与静态 GIF 全部放行，五格式链仍绿。

五项自证：①功能可运行证据落到端点级集成；②单一权威＝分类只在 format.js（纯函数域，无新状态），hd.js 依赖单向指向 image 域；③迁移而非复制——hd.js 不再持第二份判定、无兼容层（既有测试随实现迁移导入面）；④decodeProbe 消费方＝service 跳过判定/封面生成/validator，不预置无调用方面；⑤后续格式扩展只动 format.js 一处。

## E04 UI 入口生产消费链落到文件

出处：r1「E04」节（违反最高要求 1、4，影响 708、717、733、796 及 D019-1）：CardActions 新增 emit 无消费者；详情链到 `WaterfallPage.vue:68、381` 空方法终止；App.vue 默认面只挂 WaterfallPage——面板无挂载；筛选触发组件未落文件；D019-1 缺两处实鼠标悬停与距离顺序断言。

改动落点：

- §1-708：入口链落文件＝CardActions（emit）→WaterfallCard/WaterfallMasonry（转发）→WaterfallPage（api.requestDownload 消费）。
- §1-717/§1-733：挂载点＝`App.vue` 模态宿主，入口＝`TopBar.vue:148` 既有 downloads 动作占位（实读源码该行提示「尚未建立（@B06）」）改开面板，store 增开合键——占位语义的清除点。
- §4 web 表：CardActions/WaterfallCard/DownloadPanel/api.js/main.js 行更新，新增 WaterfallMasonry、PreviewDialog（执行接缝填实＋占位删除）、TopBar、App、ViewFilterControl（补回入口按钮）、CardContextMenu（清理封面缓存入口）行。
- §1-796：补回入口＝ViewFilterControl「补回」按钮，面板挂 App.vue 模态宿主。
- REQ-D019-1 段：执行链＝PreviewDialog 经 api.requestDownload 直接提交（回执＝真实结果），`WaterfallPage.vue:381` 空方法与绑定删除；断言补两处实鼠标悬停与 2/3/4 距离顺序。
- §6-708/717/733/796、§6-D019-1：按生产链更新断言。

怎么算：e2e 各入口用实点击驱动——封面卡按钮、详情菜单、TopBar downloads 动作、ViewFilterControl 补回按钮、右键清理菜单项，逐一断言 POST 发出、组件挂载可见、占位提示不再出现；TopBar 点击后面板可见（原占位提示消失为占位清除的可观察证据）。

红：r1 反例「正常点击落入空方法/无挂载点，POST 永远不发出」——原文本下必红；新文本下每个入口都有文件级消费点，红转绿。绿：既有预览/筛选/菜单行为不变，B05 交付面回归不破。

五项自证：①每入口有可点击的可运行断言；②消费链单向（组件转发→页面壳→api 封装→HTTP 边界），无组件下探网络的新破口（PreviewDialog 复用其既有 fetch 先例经统一 api 封装）；③单一封装点 api.requestDownload，无第二 POST 实现；④不新增无读者面——每个新挂载/按钮都有义务（717/733/743/796/D019-1）；⑤WaterfallPage 只增转发与删占位（见体积红线预估），后续改动不跨域牵连。

## E05 失败退避与线路等待态纳入去重

出处：r1「E05」节（违反最高要求 1，影响 723、728）：429 退避或线路等待中的旧任务仍在自动重试，重复点击可新建第二任务；等待下轮重试的任务可能从去重集合消失后重新排队。

改动落点：§2.1 `enqueue` 行（键存活期＝任务对象存在期间：排队/运行/失败退避/线路等待四态均占键，键移除仅成功落盘或画师移除终态）；§1-723/§1-728、§6-723/§6-728 断言按四态更新。

怎么算：注入 429 后任务进退避、注入线路故障后任务进等待，两态下从真实 POST 入口重复点击——断言返回既有 taskId、无新增任务、队列位不变；成功落盘后键移除，再次请求走 skipped/重建分支。

红：r1 反例「失败退避态重复点击新建第二任务」——原文本（键条件仅「在途/排队中」）挡不住；新文本四态占键后被挡。绿：成功后重复点击仍按 §2.1 跳过/重建分支放行。

五项自证：①四态逐一有断言面；②去重逻辑仍唯一在 queue（未加第二判定层）；③键存活期一条规则覆盖 723/728，无两套口径；④不新增字段/导出面；⑤键生命周期改动收敛在 §2.1 一行。

## E06 移除画师闭合在途竞争与装配层

出处：r1「E06」节（违反最高要求 1、2，影响 719）：queue 装配在 http/routes.js，cleanups 追加送不到既有码位；在途下载可越过移除事务落盘并回写。

改动落点：§2.1 `clearForArtist` 行（含在途：中止流式读取、临时文件即弃、事务后不落盘不回写不重试）；§1-719（装配序＝main.js 服务装配段先建 queue 再建库域，经 createLibraryServices/createRemoval 注入）；§4 removal.js/library routes.js/main.js 三行已按注入参数改写。

怎么算：集成用例把首任务阻塞在写盘前，执行画师移除（事务内 cleanups 调 queue.clearForArtist），放行后在途响应返回——断言无落盘、无 upsert 回写、无重试；其他画师任务继续。

红：r1 反例「移除后在途写入落盘并重建记录」——原文本（只更新任务行）挡不住；新文本（中止柄＋即弃＋写盘前判任务态）下被挡。绿：其他画师任务不受影响、B04 抓取终止职责归属不变。

五项自证：①在途竞争有可运行红绿用例；②装配单向（main→库域工厂→removal 注入），queue 持有者唯一；③复用既有 cleanups 显式数组机制（removal.js:8 注释兑现），非事件总线；④无新增无调用方面；⑤改动集中三行（§4），后续新增 cleanup 仍按既有模式追加一行。

## E07 任务状态枚举统一＋进度契约落到任务对象

出处：r1「E07」节（违反最高要求 1，影响 83、717、724、732）：GET 对象只有状态/错误/attempt，事件也只有状态；授权原件 L8366—8372 以 loaded/total 驱动进度；dashboard TaskSourceProgress 接分源聚合、口径不同，L259 只给目录无法指认复用构件；大图停在中途两次查询不可区分。

改动落点：§2.1 GET tasks 行——状态枚举唯一＝`queued|running|waiting|failed|pending|done`（waiting 数组、pending＝待确认终态走 GET /api/restore/pending 出料）；任务对象增 `receivedBytes`/`totalBytes`（未声明总长＝null）与 `lossy?`；§1-83、§6-83/724/732 更新（§6-717 完整链断言随 E04 批闭合）。

怎么算：大图先首块再停中途——两次 GET status 同为 running 但 receivedBytes 递增（进度差异可观察）；面板任务行进度文本随查询变化；键集枚举无 ETA/倒计时；进度表示全工程唯一＝DownloadPanel 任务行进度条（loaded/total 口径与冻结件 L8366—8372 同源，dashboard 抓取构件不复制）。

红：r1 反例「两个查询均只有 running、用户看不到进度差异」——原文本必红；新文本（进度契约＋唯一进度区）被挡。绿：状态/错误字段保留、无 ETA 负向断言仍放行。

五项自证：①进度可运行证据＝同一任务两次查询变化；②唯一进度表示、无第二套控件；③复用旧项目 loaded/total 口径，非新造语义；④不新增 ETA 字段（负向守卫）；⑤状态枚举一处定义（§2.1）。

## E08 重下重建链＋卡片即时更新＋事件注册零调用面

出处：r1「E08」节（违反最高要求 1，影响 736、738）：relPath→请求重建缺解析与消费约定；DOWNLOAD_CHANGED 载荷无 owned/present、L191 只重取面板——已挂载卡可一直显示删除直至人工刷新；事件注册组零调用面未写。

改动落点：§1-738——relPath→`library/naming.js:55#parseImageName` 唯一解析→`waterfall/repository.js#workByLocalFile` 反向查询（与 matchLocalFile 同源单点，§4 增行）→自动选档＋`library/rotations.js` 边车角度→同一请求服务入队；卡片侧重下走同一 `POST /api/download/request`；§1-736/§6-736——消费链＝DOWNLOAD_CHANGED→web/main.js→store `onDownloadChanged` 登记钩子（与 onCrawlChanged 同型）→变更卡所在页既有 runPage 重取→statusBadge 更新（M1 交付常量与发布装配，M2 接线）；§6-738——事件注册零调用面＝stream 登记表枚举（五处理器）＋处理器体语句面断言（不含 enqueue/restore POST）。

怎么算：人工刷新后已显示「图片已删除」的卡触发重下→upsert 成功→登记钩子页重取→角标即变「已下载」（无须人工刷新）；零调用侦测用生产事件注册与真实重下/完成路径。

红：r1 反例「后端 upsert 成功但卡片一直显示删除直至人工刷新」——原文本挡不住；新文本（登记钩子页重取）被挡。绿：Q53 节奏断言（顺序数组与排序键不变、sort/refilter/refresh 0 调用）保留。

五项自证：①更新链可运行（挂载卡角标即时变化断言）；②登记钩子复用 store 既有同型机制（登记持有者不变）；③页/档/角度转接复用 naming/rotations/选档三个既有单点；④owned/present 仍出自既有出料，不新增无读者字段；⑤改动集中在 §1-736/738 与 §4 两行。

## E09 `.rot` 唯一读写点＋冷启动读回＋渲染产物断言

出处：r1「E09」节（违反最高要求 1、2，影响 D019-4）：边车内容无唯一读入入口；下载角度 90° 后冷启动仍显示 0°、下一次下载带 0°；断言未指认渲染的是带边车的下载产物。

改动落点：§4 新增 `library/rotations.js`（readAngle/writeAngle，内容格式唯一解析/序列化点）；§1-716 读回链＝rotations.readAngle→waterfall repository 注入出料 `rotAngle`→`preview-model.js#rotationOf` 回退序（会话角度→card.rotAngle→0），下载载荷同一入口取角度；§4 waterfall/repository.js 行（注入 rotAngleOf）；REQ-D019-4 段与 §6-716 冷启动读回断言（渲染产物 img transform＝边车角度、下一次下载载荷角度＝边车角度）。

怎么算：下载角度 90°→`.rot` 写出→新会话打开同一本地图→实际渲染的下载产物 transform＝90°；下一次下载载荷角度＝90°（rotationOf 回退读出）——补齐「保存哈希＋边车存在」之外的渲染观察。

红：r1 反例「冷启动显示 0°、下次下载带 0°」——原文本必红；新文本（唯一读入＋回退契约）被挡。绿：会话内旋转/归零既有行为不变（resetAngle 唯一写口不动）。

五项自证：①冷启动读回与下次下载均有断言；②readAngle/writeAngle 单点、preview-model 只加纯回退不新增状态（B05 登记不变）；③复用 naming.js:49 边车名构造，不造第二套角度存储；④rotAngle 消费者＝显示与下载两处（义务点名，非无读者面）；⑤角度格式变更只动 rotations.js。

## E10 三平台命名证据分列

出处：r1「E10」节（违反最高要求 1、5，影响 71、1030）：库内解析器提供不了三平台命名事实；Y 123 与 P 123/p1 套同一模板无独立期望；缺授权证据的平台段未标注。

改动落点：§1-1030 与 §6-1030（证据分列：P＝`pixiv.js:69`＋冻结件 L6368—6369；Y＝`yandere.js:68`＋冻结件 L6355—6356（旧下载名只作核实依据不作本地命名模板）；D＝`danbooru.js:40`；样本期望逐平台分列、期望值不由实现生成；缺证据段如实标注停手报告）；§1-71 命名依据行指向 §6-1030 表。

怎么算：三平台各用真实适配器响应 fixture 断言期望文件名（P 带 ` p{n}` 页段、Y/D 单页无页段）；编号依据＝获选来源 sourcePid——Y ID 123 与 P 123/p1 不套同一模板。

红：r1 反例「Y 123 与 P 123/p1 套同一模板、或用展示回退 PID 命名」——原文本无独立期望可判；新文本逐平台独立期望后被挡。绿：标准画师名/标签 Y>D>P 与既有库内约定不变。

五项自证：①三平台期望值独立可核；②naming.js 仍唯一解析权威（不臆造统一格式）；③无第二命名实现；④不补臆造证据（缺段如实标注）；⑤证据表集中一处（§6-1030）。

## E11 封面调度输入、就绪反馈、清理发起三项生产面

出处：r1「E11」节（违反最高要求 1、2、4，影响 741、743、746、748、750）：generator 无可见/即将可见/其余作品输入——屏外作品无排程入口；首个 GET 404 后无单次可观察就绪路径、无封面就绪事件；purge POST 有后端调用面但无发起组件与用户入口。

改动落点：§2.2 重写（GET cover 就绪事件契约＋同身份在途 GET 共享同一生成 promise；`POST /api/cover/schedule` 三组清单；generator 工厂增 publish）；§1-746/750（`WaterfallMasonry.vue` 增 emit viewport 三组（visible＝rendered 卡、imminent＝视口下缘外一屏内未渲染项＝§7-11 选择、rest＝其余）＋WaterfallPage 转发；重开即发清单——屏外作品由此获得生产排程入口）；§1-748（`COVER_READY`→store `onCoverChanged`→匹配占位卡单次重取，§7-12 选择）；§1-741/743（右键菜单「清理该画师封面缓存」用户入口，CardContextMenu 为 r1 已预告的 B06 加项位置）；§3 generator 行（三组调度＋在途共享）；§4 Masonry/TopBar/ViewFilterControl/CardContextMenu 行；§6-741/743/745/746/748/750 更新。

怎么算：三环节各以真实画师页面触发——①清理时不重建（无批量调用断言）；②重开按级供给（schedule 三组入列，可见→即将可见→后台顺序完成，前台让位经 port-pool 既有 preview/background tier 仲裁）；③就绪原位更新（404 占位→COVER_READY→单次重取→原位替换，事件后至多一次重取、无轮询）。

红：r1 反例「远离首屏的作品没有任何调用把它们排入后台／图片容器加可见来源状态逃过扫描／POST 可独立调用但用户无法触发」——原文本全部可达；新文本（schedule 生产输入、就绪事件契约、右键菜单实点击链）逐项被挡。绿：挂载卡 GET 即可见输入、既有缓存/淘汰语义不变。

五项自证：①三个环节均有真实页面触发断言；②调度输入单向（Masonry 布局事实→页面壳→api 封装→generator），viewport 为既有布局计算输出、无新状态；③就绪通知复用既有 SSE 单通道（stream.js 常量区＋store 登记钩子同型），无轮询/长挂第二通道；④schedule/COVER_READY/purge 入口均有义务点名（746/748/741/743），不预置无读者面；⑤「即将可见」量化登记为 §7-11 选择，改窗口只动一处。

## E12 补回清单契约：复合身份＋可确定历史＋删恒空字段

出处：r1「E12」节（违反最高要求 1、4，影响 795、804、809）：GET 无来源/原链接/可确定历史、恒空 missingKind 无读者；提交 workIds 折掉页身份；补回 tier/angle 取得未定。

改动落点：§2.3 重写——GET items＝复合身份 `{workId, pageKey, artistId, sources:[{source, sourcePid, originUrl, status}], recorded}`（来源行区分同 PID 不同站并携带 originUrl；recorded＝库内曾有 local_file 记录＝可确定历史）；POST `{items:[{workId, pageKey}]}` 复合身份＋当次清单身份校验（否则 400 unknown_restore_item，拒绝凭空对象）＋服务端推导 tier（seq 89 同一选档实现）与 angle（rotations 读边车，承接实际调用方）；§1-795/804/809 与 §6-795/804/809 更新。

怎么算：两平台同 PID 两条行可区分且各自还原正确链接；勾选混合页身份逐条对齐请求/任务/产物；历史与链接字段均有消费面（804 展示、809 对齐）。

红：r1 反例「同 PID 两平台无法还原链接／只勾 p1 丢页／凭空对象入队」——原文本可达；新文本（来源行＋复合身份校验）被挡。绿：1035 不判缺失原因、无自动补回语义不变。

五项自证：①804 历史与 809 页身份均有断言；②清单读面唯一（restore/routes），missingKind 删除而非旁挂；③tier/angle 推导复用 seq 89 单点；④无恒空字段、无无读者字段；⑤契约集中在 §2.3 一处。

## E13 版本身份单一依据（content_key）

出处：r1「E13」节（违反最高要求 1、3、5，影响 710、726、735）：状态读面只按画师/PID/页匹配，无获选 source/version 的 content_key；正向测试只用同 content_key 易通过；service 与 queue 双写判定不满足第 3、5 项。

改动落点：§2.1 新增版本身份行——唯一依据＝`work_version.content_key`（B02 归同事实）；「该页盘上版本」唯一持久表示＝017 完成行（含 content_key/source/rel_path，唯一写者＝queue、写点＝写盘成功）；跳过/共享判定唯一持有者＝`download/service.js`（queue 经注入消费，不复制）；显示面 owned/present 仍走 local_file 不复制。§1-710/726/735 与 §6-710/726/735 更新（三断言：同内容跨源共享跳过、不同内容不互认独立落盘（dedupeName 不覆盖）、第二次同版本不复制不替换）。

怎么算：红例＝某作品 p0 的 Y 与 P 内容不同、先有 Y 文件、P 后成正式选中源——页匹配会误跳过或误认版本事实；新判据（完成行 content_key 对碰）挡住。绿例＝同 content_key 跨源仍共享跳过。

五项自证：①三条正反例均有断言面；②判定与持久表示各一处（service／017 完成行）；③复用 B02 content_key 单点，无新判定层；④完成行列有唯一写者；⑤显示面与下载面分账明确，后续改动不互牵。

## E14 待确认与真实产物/正式队列交接闭环

出处：r1「E14」节（违反最高要求 1、2，影响 798—803）：队列无待确认判据/处置/承接器；失败重试与待确认无确定分支；发布时点不可判定；多任务 A/B 行为未定义；重建原请求缺字段。

改动落点：§2.1 待确认交接行——queue 写盘成功→注入 `pendingIntake`（restore/pending.js 公开面）分流：嗅探非图像或解码失败且字节完整→临时字节移交 pending 区与登记行共同提交、任务置终态 `pending` 不再重试；其余（含尺寸不符＝720 可重试路径）走既有失败重试；A 进待确认、B 继续。§2.3 pending 行契约（登记即出现在 GET；确认＝临时字节按命名规则移入正式库＋upsertFile 唯一写点；retry＝持久行重建原请求）；§1-798—803 与 §6-798—803 更新（共同提交、分流、冷启动临时字节、确认/放弃/retry 闭合）；§7-7 扩展分流规则归属。

怎么算：真实混合批次——多任务中 A 先疑似异常（字节面事实）、B 仍运行→A 进待确认集中可见、B 完成；确认前后分别验文件与 owned；冷启动校验临时字节仍在（共同提交）；一项放弃、一项主动重试（重建请求与原请求一致断言）。

红：r1 反例「一直重试 GET pending 永远为空／临时文件因写盘失败即弃消失只剩数据库记录——两者都能通过直接塞待确认记录的测试」——原文本可达；新文本（共同提交＋终态分流＋重建字段）被挡。绿：普通下载不受阻、720 尺寸重试路径不变。

五项自证：①交接全链有真实混合批次断言；②pendingIntake 为唯一分流点（queue 注入消费）；③判定依据＝§7-7 字节面事实扩展，无内容语义判定；④018 行字段均有消费者（确认/放弃/retry/展示）；⑤状态枚举一处（§2.1 六态含 pending）。

## E15 已选集合单一表示（计数派生）

出处：r1「E15」节（违反最高要求 5，L138/L190/L298/L329）：restoreUi 同时存已选集合与累计计数，状态写入口必须同时维护两项，只改集合即与当前选中项冲突。

改动落点：§3 store 行（`restoreUi`＝已选集合单一表示，计数不驻状态，展示由 restore-model 同一集合派生）；§4 store 行；§1-805/807；§6-807（计数＝集合大小派生，可见取消/清空后计数随集合一致）；§8-5 表述更新。

怎么算：面板以同一集合计算数量——跨筛选添加后执行可见取消或清空，计数随集合一致（无第二状态可冲突）；807 行为断言本身不变。

红：r1 反例「只改集合不改计数即冲突」——原文本存在两个可独立变动状态；新文本只有一个状态。绿：805/806/808 既有断言不变。

五项自证：①计数一致性有断言（取消/清空后）；②单一表示（集合）＋派生纯函数；③无派生值持有；④不加新校验；⑤修改只涉及 store 行与 restore-model 派生。

## 结构与依赖复核 FAIL 项处置

| r1 复核项 | 处置 |
|---|---|
| §4 职责面漏必需的传输/预览消费/UI 接线（E01/E03/E04/E08） | §4 修改表增 `platform/http-get.js`（流式）、`adapters/yandere.js`＋`danbooru.js`（变体输出）、`preview/hd.js`（迁出嗅探/动画判定）、`waterfall/repository.js`（rotAngle 出料＋workByLocalFile）行；web 表增 Masonry/PreviewDialog/TopBar/App/ViewFilterControl/CardContextMenu 行——每文件一句职责覆盖传输、格式、挂载、事件接线 |
| L151/L107 重复跳过未约唯一拥有者（E13） | §2.1 版本身份行：判定唯一持有者＝service，queue 注入消费不复制 |
| 补回 HTTP 边界直接进统一队列与待确认领域交接未分清（E12/E14） | §2.3：POST 复合身份进统一队列（tier/angle 服务端推导）；待确认交接＝queue 写盘后 pendingIntake 分流，领域边界单一 |
| format 消费早于提供（E03） | format.js M1 交付（自 hd.js 迁入），M5＝五格式端点级全链与相似度段复核 |
| M1 逐卡状态消费早于 M2 接线（E08） | M1 交付 DOWNLOAD_CHANGED 常量与 queue 发布装配（生产面），M2 接线订阅——§5.2 两行已更新 |
| L116 未就绪 404 无恢复消费方式、L281/L285 承诺无选择理由（E11） | §7-12 登记 COVER_READY 单次重取选择（理由＋替代）；§2.2 就绪反馈契约 |
| L319 面板缺挂载、L318 待确认缺交接、L321 侧车缺读链（E04/E14/E09） | App.vue/TopBar 挂载行、§2.1/§2.3 交接行、rotations.js 读回行分别闭合 |
| 补回 tier/angle 无选择契约（E12/E14） | §2.3：服务端推导（seq 89 同一选档实现＋rotations 边车角度），承接实际调用方 |
| 20KB 施工资缺实数（O03） | 体积红线段改写为分文件预估与近线拆分边界（WaterfallPage 唯一近线，≈19.7 KB 预估＋拆分边界） |
| extends／状态登记复核 | 新增继承 0 不变；§3 queue 行（在途中止柄）、generator 行（三组调度＋在途共享）、store 行（restoreUi 单一表示＋开合键＋登记钩子）全部登记在案 |

## 差异证据与指纹口径

- `git diff --no-index --numstat D:\tmp\b06-srfull-r1-before.md "artifacts/B06/plan.md"` 实测＝新增 132 行、删除 114 行（基线 333 LF → 整改后 351 LF；净增 18 行来自表行改写与 §7 新增三条选择）。
- 候选末行自指已重算并实测一致：正文（去末行 DONE）＝70660 B、350 LF、SHA-256 `acc37208cad2a47e97dda67d4511d4feefc4f542297f2d76c39c33b2e499b26d`；候选整文件＝70769 B、351 LF、SHA-256 `73a2209446f4a24fc37899e471e72d76c1c74c2b12f953d2386a43d72859c63f`。
- 依赖指针不变：77/80 仍指 @B05/M5、795 仍指 @B07；B05 M5 契约（`factsOf` 等）未在本方案中改签名、无字面改动。
- 派单硬约束逐项：每条阻断单独成节（E01—E15 十五节）＋结构复核处置表；无第二实现（流式/格式/版本身份/跳过判定/命名/角度均单点，出处见各节自证）；B06 自身对外导出签名未动（本方案为文档，不涉 `factsOf` 契约改写）；20 KB 分文件预估见方案体积红线段。

BODY: 本报告论述正文（除末尾指纹块及其前导 LF） bytes=31046 lines=221 sha256=ef7f05861ea22f7dc0503145f381664a2227ad955e1414d15c188bbba38d1360
BODY: 候选 plan.md 正文（去末行 DONE） bytes=70660 lines=350 sha256=acc37208cad2a47e97dda67d4511d4feefc4f542297f2d76c39c33b2e499b26d；候选整文件 bytes=70769 lines=351 sha256=73a2209446f4a24fc37899e471e72d76c1c74c2b12f953d2386a43d72859c63f
B06_PLAN_REMEDIATION_R3: DONE bytes=31463 lines=225 sha256=133111b2194d75c1b7262a442b231e4c91d46aa60d313ba160d6540515eba481
