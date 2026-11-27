SECOND_REVIEW_FULL: FAIL/7

# B05 施工 M2 · 二审全量 r6

结论：当前候选尚未同时满足五项最高要求，不具备 M2 收口及交付记账的前提。25 行全量复核为 **11 in / 12 partial / 2 out**；另有附加交付及直接浏览消费链的缺陷。共7项独立阻断，见§7；观察项单列，不占阻断数。不是因 partial 未清零、记录层措辞或历史报告差异而判 FAIL。

## §1 全量资格与指纹

本轮依据 D:/tmp/b05-m2-sr6.md 及用户续接要求。增量链 r2 FAIL/3 → r3 FAIL/1 → r4 FAIL/1 → r5 PASS/0 已具备补全量资格；本轮重新读原件、完整检查25个seq及附加交付，不把 r1 或 r5 的结论当作本轮证据。

已完成的实测发生于本会话中断前，原始命令及输出保存在 D:/tmp/b05m2Sr6.err；续接按用户授权直接沿用，未冒称重新跑过 gate。续接重新打开派单、核对源码位置和日志中的实际输出。原件直接读取方法：用 ledger/rules.jsonl 仅定位文件与条目，再逐项打开 02_现行规则原件_已修正/ 下原始JSON；25项原始记录与定位记录逐字比对均为 exact=true。施工方 seq-table 仅作对照。

本轮开审、续接核对及收尾的 node D:/tmp/b05-fp.cjs 输出一致：

~~~text
FILE=398 BYTES=26348
SHA=05e58b2e2948bd16c3a26442d884f8e688bbedabdd3fd32bc6dfafb8d2f63aca
~~~

与 m2-fix-r8.md §4 的候选一致，与 r5 审核对象亦一致。原派单未另外写出不同的完整SHA，而是承接 r5；不存在候选字节差异。BYTES为指纹脚本生成的清单长度，不是源码总字节数。

复核对象包括：方案§5.1/§6/§7/§8/§9/§10.3/§18-1，M2报告/seq表、r4—r8整改实物，全部 waterfall Web组件/模型及相关 App/store/theme/tokens，服务端 routes/view/repository/snapshot/prefs/filter/sort-key/reveal、单元/集成/E2E及夹具，冻结原件 L63/L64/L66、L2469，以及后发 requirements/R275-GRILL-D019.md。未读旧工程或冻结禁读tag。

下文路径缩写仅为排版：W=src/web/waterfall/，S=src/server/waterfall/，E=tests/e2e/waterfall/，U=tests/unit/waterfall/，I=tests/integration/waterfall/。所有行号均为本候选实物。

## §2 25 行逐行表

判定口径：in＝本M所接收义务段具备本席实跑证据；partial＝正向保留段未交，明确列缺段和去向，不将缺席反证冒充完成；out＝本M已交付段存在运行反例，须在本M修复。非本M施工的下载/预览等规则不因本轮的禁止新增项而被取消，也不因本表的 in 被预认交付。

原件除1040外均为 02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json；1040为 GENERAL_LOCKED.json 第12项 G13。seq不是规则ID，表内已分别注明。

| seq | 原件义务段摘要 | 本批落点 | 我的实跑 | 判 |
|---:|---|---|---|---|
| 2 | G-CAND-02：详情作品ID、有效标签原站直达；不增内部ID/标签搜索和额外标签区；不改身份绑定。 | W/external-links.js:13/:19；WaterfallCard.vue:50；CardContextMenu.vue:15；S/view.js:25出展示来源。 | U/external-links.test.js:7「2 来源作品页直达」；E/waterfall.spec.js:45「2 无新增搜索模块」均绿，实录两次原站URL/_blank/noopener、菜单前0/右键后1/按坐标及Esc关闭。 | partial；卡片原站打开和负向段成立；详情ID/标签外链实体缺，→ @B05/M4。 |
| 5 | G-CAND-05：取消多图URL清单与普通瀑布流批量下载；保留单张下载、单图直达、详情标签/画师已核实外链及管理备份规则。 | W/CardActions.vue:8/:14；外链同2；E/waterfall.spec.js:100三面枚举。 | 「5 无多图URL导出」绿；「2 无新增搜索模块」证单图原站直达。未以这两个测试代验下载/标签外链。 | partial；单张正式下载 → @B06，详情标签外链 → @B05/M4；管理备份仍归既有管理数据职责，不被本取消项改写。 |
| 6 | G-CAND-06：取消作品标签专门文本导出；保留标签取数/展示/原站链接、黑名单名单进出口、备份及普通选文复制。 | W/BlacklistModal.vue:121/:127；E/tag-display.spec.js:23；S/repository.js:61读标签。 | E/waterfall.spec.js:105「6 无标签文本导出」、E/blacklist.spec.js:19真实Clipboard流程均绿；标签展示缺席亦实测。黑名单乱序另见§3/§7。 | partial；详情标签展示与点击外链缺 → @B05/M4；现有黑名单交付缺陷不能由该去向豁免。 |
| 14 | G-CAND-18：不增收藏/星标及集中浏览。 | E/waterfall.spec.js:114；W各组件无该入口。 | 「14 无收藏星标」三面枚举0，绿。 | in |
| 15 | G-CAND-20：不增独立随机浏览/展示，不扩禁内部正常算法。 | E/waterfall.spec.js:119；W入口枚举。 | 「15 无随机入口」0命中，绿；未把内部排序/算法计作随机用户功能。 | in |
| 17 | G-CAND-22：不增横竖/宽高比临时筛选，保留布局及固有比例（GM-115）。 | W/layout-model.js:29；WaterfallMasonry.vue:67/:108；WaterfallPage.vue:253的8px内边距。 | 「17 无构图筛选」「656 固有比例跨度」虽绿；独立DOM几何探针：800×16000、卡宽416，实高8419，应8320，多99px（M2S6-01）。 | out；负向段成立，已交比例段不符，留 @B05/M2 修复。 |
| 18 | G-CAND-23：不增发布时间区间筛选，不取消发布时间排序及其他生效时间机制。 | S/sort-key.js:55唯一比较器；view.js:19生产消费；W不增时间输入。 | E/waterfall.spec.js:129「18 无时间区间筛选」；U/sort-key.test.js:76「667 全局旧到新PYD稳定ID」；I/view.test.js:99「667 生产调用链」均绿。 | in |
| 19 | G-CAND-24：不增文件格式浏览筛选，不改变GM-066原始格式保留及旧浏览约束。 | E/waterfall.spec.js:137；W无格式输入/转换/落盘路径。 | 「19 无格式筛选」0命中，绿；读调用链无图像转码、格式筛选或下载改写。 | in；这是本M不新增/不改变的证据，不预认 @B06 下载执行已交付。 |
| 20 | G-CAND-25：不增原文件大小区间浏览筛选，保留既有浏览/下载/原格式规则。 | E/waterfall.spec.js:142；W无文件大小输入或相应请求字段。 | 「20 无大小筛选」0命中，绿；现有API取数不按大小过滤。 | in；不据此代验 @B06 的下载执行。 |
| 21 | G-CAND-26：不增像素分辨率阈值/范围筛选，GM-089准入与GM-115比例继续有效。 | W/layout-model.js:29；WaterfallMasonry.vue:68/:113；准入仍由B02承载。 | 「21 无分辨率筛选」绿；同17的DOM反证证明比例并非当前测试所称完整。 | out；准入未被M2重写，但比例须 @B05/M2 修复；与17同根，只计一个阻断。 |
| 22 | G-CAND-27：不增来源评分筛选，不改元数据、排序和不向来源站互动规则。 | E/waterfall.spec.js:152；S/view.js:19及sort-key.js:55；W外链只window.open。 | 「22 无评分筛选」0命中；「667 生产调用链」绿，未新增评分请求或来源互动写路径。 | in |
| 24 | G-CAND-29：确认保留GM-114 Windows资源管理器定位本地已下载原图。 | W/CardActions.vue:14 → WaterfallPage.vue:236 → S/routes.js:79 → view.js:60 → repository.js:103 → reveal.js:12。 | E/waterfall.spec.js:195「24 卡片定位动作直达既有 reveal 端点…」；E/paging.spec.js:97「24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）」；I/routes.test.js:46「696 资源管理器定位」全绿。 | in；两页各有独立文件，p1/p0分别命中各自路径，无首文件回退；证据为真实路由＋spawn参数桩，未冒称本机实际弹出了资源管理器。 |
| 25 | G-CAND-30：不增独立EXIF查看模块，不改原元数据与预览约束。 | E/waterfall.spec.js:157；W无EXIF模块/入口。 | 「25 无EXIF模块」三面0命中，绿；未新增元数据写路径。 | in；不把禁止新增模块当作预览本体已验收。 |
| 32 | G-CAND-37：不增单图一键复制来源页面URL，保留既有直达/可靠身份/来源信息，不恢复批量URL导出。 | W/external-links.js:13/:19；CardActions.vue:8；E/waterfall.spec.js:162。 | 「32 无来源URL复制」绿，hover打开在位；2行真实原站打开实录与来源ID断言绿。 | in |
| 36 | G-CAND-41：不增外部图片程序打开，保留内置预览及GM-114定位。 | E/waterfall.spec.js:171；定位同24；W/WaterfallCard.vue:13目前无预览消费者。 | 「36 无外部程序打开」绿；24的单页/多页定位绿；E/preview.spec.js:33点击无预览。 | partial；内置预览缺 → @B05/M4；定位已交。无终端消费的open事件另见M2S6-06，不以partial豁免结构问题。 |
| 38 | G-CAND-43：不增原图路径专门复制，保留GM-114定位及不复制来源网页地址。 | E/waterfall.spec.js:180；定位同24。 | 「38 无路径复制」、24两条E2E及696集成均绿。 | in |
| 41 | G-CAND-46：旧标签翻译运行复现；真实标签/成功/失败/选文不跳变；不凭空造其他文本管理面。 | src/server/tag-cn.json；sources/SOURCE_RECORD.json:114；evidence/old-translation-repro.md；W当前无tag-cn.js/译文展示消费者。 | 亲跑 node D:/tmp/b05-tagrepro.mjs，11790键、触发/缓存/失败输出见§6；E/tag-display.spec.js:23「41 保留原文」绿，但实际含义是标签/译文展示缺席。 | partial；数据/登记/旧函数运行复现及缺席证据已交；标签展示、端点、四态浏览器验收 → @B05/M4（已裁定变更r2/r3），不记in。 |
| 42 | G-CAND-47：不增手动低资源模式，正常优化及虚拟瀑布流继续有效。 | W/layout-model.js:41/:59；WaterfallMasonry.vue:72/:75按实际列内top/bottom求交。 | E/waterfall.spec.js:185「42 无低资源模式」；U/layout-model.test.js:23「664 可见窗口」手写几何；E/paging.spec.js:69滚入800×16000长图内部、卡片存在且尺寸>0，均绿。 | in；无第二条平均高度裁剪路径；固有比例错误另归17/21，不把两件事混判。 |
| 43 | G-CAND-48：不增同PID多页独立连续模式；保留各页卡片及当前瀑布流顺序的预览导航。 | E/preview.spec.js:33；S/repository.js:69按pageKey分卡；W/WaterfallMasonry.vue:9卡实例key。 | 「43 无独立多页模式」绿；I/view.test.js:69「646 同PID各页独立卡片」绿；旋转/定位多页E2E亦证各页独立。 | partial；按当前流顺序的手动预览导航缺 → @B05/M4 seq692。 |
| 47 | G-CAND-52：不增最近浏览历史；保留GM-052位置恢复、GM-127返回滚动及DPY，不复活收藏。 | W/WaterfallPage.vue:140回写锚点、:95读取；S/view.js:46按锚点出首屏；E/waterfall.spec.js:190。 | 「47 无最近浏览历史」、I/prefs-restart.test.js:55「651 位置锚点」、E/preview.spec.js:64页首锚点回读均绿。 | partial；关闭预览返回恢复 → @B05/M4；F5位置段 → @B05/M3 seq663；DPY → @B05/M5。当前只证页首锚点，不冒称最后浏览卡片已恢复。 |
| 48 | G-CAND-53：不增静态自动轮播；保留当前流手动前后导航，不复活随机/同PID局部模式/动态作品。 | E/preview.spec.js:45；W无轮播定时器或入口。 | 「48 无自动轮播」静置1.2s及词面枚举绿；导航本体没有实体。 | partial；手动前后导航 → @B05/M4 seq692。 |
| 51 | G-CAND-56：不增用户纠错词典；中文辅助翻译须实际可用，源码存在不算运行验收；不造标题简介管理。 | E/tag-display.spec.js:46；src/server/crawl/task-routes.js:23白名单；翻译缺段同41。 | 「51 无纠错词典」绿；未知偏好键PUT404，未新增管理面。 | partial；中文翻译UI实用性 → @B05/M4，与41同消费端；不能以词典文件代替。 |
| 57 | G-CAND-62：不增预览图像像素复制；保留大图/高清替换及资源管理器定位，URL/路径专门复制仍否。 | E/preview.spec.js:56；定位同24；预览消费端未建。 | 「57 无图像复制」0命中，绿；24定位实跑绿。 | partial；大图预览/高清替换 → @B05/M4。 |
| 75 | G-CAND-81：保持浏览位置/关闭预览恢复；重启不恢复未关闭预览，不增最近历史与轮播。 | E/preview.spec.js:64；W/WaterfallPage.vue:140及S/view.js:46位置链。 | 「75 重启不恢复未关闭预览」绿，但从未打开过真实预览，只能证缺席及锚点回读；不是完整重启恢复验收。 | partial；关闭/重启预览恢复实体 → @B05/M4 seq700；F5位置段 → @B05/M3 seq663。 |
| 1040 | GENERAL G13：标签沿旧实际位置显示，不新增卡片标签区；有效来源Y>D>P单源取数/更新保留。 | W/WaterfallCard.vue及E/tag-display.spec.js:67；S/repository.js:61从work_meta出标签；旧详情区在冻结原件L9205—9216。 | 「1040 标签展示位」绿：真实payload含touhou，页面/卡片标签构件0；未把数据存在或整个页面0构件误说为旧详情区已还原。 | partial；旧详情标签展示位 → @B05/M4 PreviewToolbar，B05-R3同归M4。 |

合计：in=11，partial=12，out=2；25行、25个唯一seq，与派单集合完全相等。与施工表13/12/0的差别是17、21的正向比例段存在新实测反例，不是改写义务或将他批未交段算作本M阻断。

## §3 附加交付与 B05-R3/R5

1. **REQ-D019-1断言7前半：已交实时旋转段成立，整项未预支。** 回读 artifacts/requirements/R275-GRILL-D019.md:22—23、:67。CardActions.vue:26/:42的SVG d与冻结原件L2469逐字一致，:59调用adaptiveForeground；preview-model.js:13仅一份angles，键由waterfall-model.js:42的workId＋pageKey构造。rotate-download.spec.js:18/:46/:63三例本轮均绿：90°/180°实时计算transform、重载归零、p0/p1互不污染；U/waterfall-model.test.js:23亮底/暗底前景两支实值均绿。当前没有真实封面图像，UI只按占位底色判明暗，不能记为“真实图像明暗适配已端到端验收”；封面输入随 @B06。下载按钮邻接/详情消费/菜单/下载角度及.rot落盘仍按 @B05/M4、@B06 归属，不提前造死下载入口。测试里的锚点前后比较另有观察项，不影响真正旋转断言的成立。

2. **seq4黑名单UI：未成立。** blacklist.spec.js:19的读取/增删/真实Clipboard导入规范化/复制、12→0→12刷新及outlined chip计算样式均已亲跑绿；S/prefs.js:82是按行拆分/trim/去重的唯一导入实现，前端PUT原文；导出格式只在BlacklistModal.vue:121，无服务端exportBlacklist第二份。可是§7的添加/删除在途交错使空名单UI对应非空生效名单并隐藏全部图片（M2S6-03）；同时M2读取面仍有上游不可能给出的坏JSON回空分支（M2S6-07）。不能以开心路径绿称此附加交付完整。

3. **seq24定位E2E：成立。** 本轮亲跑单页及p0/p1两文件用例、696集成；页键从卡片请求进入仓库匹配，无匹配返回null/404，无首文件回退。服务端动作通过注入spawn核explorer数组实参，未操作生产图库或本机资源管理器。旧行号或记录中错把seq当规则ID只列观察，不据此阻断。

4. **B05-R3归属成立。** 当前方案§7:336/:467、§9:527/:529、§10.3:577已经把展示实体/四态及纯函数/端点随变更r2/r3归M4；M2交词典数据、来源登记、旧函数复现、页面缺席反证。代码确无tag-cn.js或翻译端点，tag-display三例绿，源码tag-cn命中仅归属说明，不存在留下的零读者端点。M2的partial登记如实，不因缺M4实体判本M功能缺漏。

5. **B05-R5出口未成立。** 颜色、8px间距、4px卡圆角、hover/右键的现有计算样式用例均绿；但多列“原始比例”未被该E2E正确验证，实物不符GM-115。测试只比较“竖图跨度较大”，不足以发现同一宽度下高度错误。见M2S6-01，不能以测试名含“原始比例”替代数值证据。

## §4 五项整体判定

| 最高要求 | 判定 | 当前候选依据 |
|---|---|---|
| 1 功能完整 | 不成立 | 25行均有位置/本席证据/判定，未交段均归属；但是17/21及B05-R5有比例反例，附加seq4有真实生效名单错位，首屏回调/多文档使正常加载更多409，筛选重启恢复无UI消费。分别见M2S6-01…05。gate绿不能抵消这些反例。 |
| 2 模块化 | 成立 | web仅调本地/api，routes→view/repository及纯函数，无server反向依赖Web；领域布局/排序/筛选/分页可离DOM运行，42条waterfall单元/集成亲跑全绿。UI动作适配openSourceWork使用window，属于Web动作边界，不冒称领域纯函数。钩子扩展名CODE_COUNT=0，未新造拆分层，未压缩/生成/改阈值。 |
| 3 禁止补丁套补丁 | 成立（现有实现组织） | 展示来源由S/view.js:25出料，前端不重造P>Y>D；有效来源行仅W/displaySourceRow，两位消费sourceIdDisplay/sourceWorkHref；跨进程S/selectedRowOf为元数据边界，不强迫共用模块。黑名单过滤、导入、导出各只有一个可达实现；旋转angles一处；applyView一次追加/替换，无追加后Set清洗/兼容层/迁移修补。M2S6-07是无输入回退，不是允许再叠一套规则的理由。 |
| 4 禁止加不存在判定 | 不成立 | 17个M2模型/动作公开函数均查到生产消费者，relativeLuminance已私有，已删tagHref/loadTagCN/tagTextOf/tagTextsOf/resetRotation等零消费者面；但Card→Masonry→Page的open事件仍无终端消费者，且黑名单坏JSON回退无当前合法生产输入（M2S6-06/07）。verify-readers不检查事件，也不按对象归因，keys=863不证明此项全仓成立。 |
| 5 修改空间/单一表示 | 成立（现有状态与职责组织） | 当前页/视图身份只经store.setWaterfallView；唯一调用Page:137；wf.strict另为独立事实，不误作整个wf只能一个setter。角度、卡片身份、间距token、错误提示、名单导入/导出均无新增独立清单或第二份权威状态。局部ownerVersion是请求归属，不是第二份当前视图。§7功能缺陷须在原职责修复，不能用后置清洗/覆写弥补。 |

### 4.1 视觉基线逐构件

亲回冻结原件L63 prepareStyle、L64 ydStyle、L66 customStyle；未采L65旧站补丁。没有以现有tokens.colors中的Vuetify默认#1976D2为新面配色依据。

| 构件 | 独立核对结论 |
|---|---|
| 卡片/封面 | tokens.waterfall.cardBackground=#dcdcdc，即L66 gainsboro；cardRadiusPx=4同原件virtual-waterfall卡/封面。固有比例失败单列M2S6-01。8px列间距有真实变量消费者，并非只定义token。 |
| 来源遮罩posts-image-type | L66基础rgba(0,0,0,.4)、light覆写rgba(255,255,255,.4)，token及CSS按两分支取值一致（空白格式差异非语义差异）。原件该构件未设字色；当前同样不设color，继承主题文字。实测light背景rgba(255,255,255,0.4)、文字rgba(0,0,0,0.87)。 |
| 状态角标posts-image-wh | L66黑遮罩、白字、底左0、padding 0 8px、14px及右上4px；light无覆写，当前两主题都黑遮罩。已下载/图片已删除标签实值E2E绿。 |
| hover动作条 | L66的全宽/底右/2px/黑遮罩/blur10/0.4s、默认hidden→hover visible；本轮E2E绿。没有将旋转文字冒充原件图标。 |
| 旋转图形/前景 | SVG d逐字同L2469；亮底#001d35、暗底#fff均来自已有取值，两支单测绿；真实图像明度尚无输入，已限缩验收声明。 |
| 右键 | 页级唯一VMenu，theme.js只注册当前模板实际用到的构件；右键前菜单0、之后1，坐标、选中关闭与Esc关闭均亲跑绿。 |
| 黑名单chip | 已回到原件同类v-chip label/small/outlined/close；原件定制是margin-bottom:4px。实际边框>0、背景rgba(0,0,0,0)，未再借用搜索框#eaf1fb；chipBackground死token已删。 |
| 按钮/模态/输入 | waterfall.*使用原件已有#c2e7ff/#001d35/#fff/#bbb及既有圆角/同类构件；未另起颜色、间距尺度；主题扩展仍归M3，未声称深色主题整体验收完成。 |

single-representation.test.js 的零hex/rgb与cardGapPx唯一性测试，本轮仍不能发现“token语义错配”，也不能发现模型列宽与DOM列宽不一致。已核并登记机检盲区，不把它当视觉同源证明。

tag-cn.json实测388749 B、11790顶层键、SHA=d67f7126b3197c3579c7503ad0899bbd4356283601302957fda1c25bd916a4c7，与SOURCE_RECORD一致。属于方案§8.9已登记的外部静态词典，内容为映射数据，不是生成的可执行代码；不在钩子代码扩展名内。“以JSON绕过20KB的代码生成”不成立。本轮未新增/改动该数据，不把JSON排除等同上调阈值。

## §5 r4—r8整改残留

派单称“四次”，实际点名r4、r5、r6、r7、r8共5份；本轮全部核到，文字计数差异不阻断。

| 整改 | 当前实物与本席运行结论 | 全量边界 |
|---|---|---|
| r4删已完成死分支 | Page:158仅pendingPage守卫，:22末页v-if；loadMore:183仅传page+1。paging:7双击请求1、items45/unique45、末页按钮0均绿。 | 无page<=this.page死守卫，无追加后清洗；末页入口保证未被重复编码。 |
| r5 seekTo归属 | :161局部ownerVersion，:170成功/:176失败丢弃旧视图，:179 finally清锁。paging:137/:178旧成功/失败及正常重试均绿。 | 已修精确路径成立；init不在这条消费链，仍可回写旧版本，M2S6-02。 |
| r6收敛条件 | 已无payload.viewId/version对owner的恒假比较；依旧只有当前wf.version与发起版本比较，未新增状态。 | 不把去掉两条恒假条件说成引入当前新问题；真正输入归属问题另定位。 |
| r7 refreshView | :218成功比较载荷版本；:223失败比较发起版本，事实不同、互斥分支各有真实消费者。本轮重跑RESPONSE/REQUEST及过期/当前失败探针，结果见下。 | 已解决同组件内的刷新响应倒序；不解决旧组件init、多浏览文档或黑名单写入倒序。不同根因分别编号，不把“有ownerVersion”外推全表面安全。 |
| r8注释 | :216—217只陈述版本单调和小于时丢弃；无“相等/幂等重放”描述，无新增===分支。 | 注释符合现有可达路径，记录措辞不另计阻断。 |

本轮沿用r5报告中的独立stdin脚本再次运行（首段额外设置TEMP/TMP=D:/tmp），两组结果及失败探针原文：

~~~text
RESPONSE_LOAD={"status":200,"version":3,"strict":"lenient","page":2,"items":45,"pendingPage":null,"error":"","scrollY":4761}
REQUEST_LOAD={"status":200,"version":3,"strict":"lenient","page":2,"items":45,"pendingPage":null,"error":"","scrollY":4761}
RELOAD_ACTUAL={"queryStrict":null,"version":4,"strict":"","page":1,"items":40,"pendingPage":null,"error":"","scrollY":0}
EXPLICIT_REFRESH_RECOVERY={"order":3,"strict":"lenient","version":5,"page":1,"items":40,"pendingPage":null,"error":"","scrollY":0}
STALE_REFRESH_FAILURE={"version":2,"strict":"lenient","page":1,"items":40,"error":"","banners":0,"state":"ready"}
STALE_AFTER_FAILURE_LOAD=200 ITEMS=45
SAME_REFRESH_FAILURE={"version":1,"strict":"strict","page":1,"items":40,"error":"Failed to fetch","banners":1,"state":"ready"}
SAME_AFTER_FAILURE_LOAD=200 ITEMS=45
~~~

这些均为本轮实跑，不是引用r5的输出。续接未重复执行；原文在D:/tmp/b05m2Sr6.err。RELOAD_ACTUAL已由§7的全新后端进程＋浏览器独立探针进一步确认，不再仅作为待核观察。

## §6 gate 原文

### 6.1 指定gate

仓根PowerShell亲跑 node --test，exit=0：

~~~text
ℹ tests 936
ℹ suites 0
ℹ pass 935
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 18228.7375
~~~

未复现sessions.test.js的waitFor timeout，没有用重跑覆盖失败。

亲跑：

~~~powershell
node node_modules\@playwright\test\cli.js test tests/e2e/waterfall --output=D:/tmp/b05-sr6pw
~~~

进程PATH补入C:\Program Files\nodejs，localhost直连；未改playwright.config.js。实际最终末行，exit=0：

~~~text
  38 passed (1.1m)
~~~

38条均打印ok后，WebServer清理未退出；仅停止本轮已登记的WebServer PID28292后CLI正常输出该末行并exit0。未中断测试或把ok行数冒充进程完成；1.1m包含清理等待。

四校验器各exit=0、实际末行：

~~~text
node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05

node tools/verify-readers.mjs
PASS ZERO-READER keys=863
~~~

体积亲跑 Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }，并按钩子代码扩展名过滤：

~~~text
FullName                                                      Length
--------                                                      ------
D:\program files\tools\codeg-YDP\src\server\pinyin-table.json 266981
D:\program files\tools\codeg-YDP\src\server\tag-cn.json       388749
ALL_COUNT=2
CODE_COUNT=0
~~~

裸命令2件，代码扩展名0件；未隐瞒JSON。钩子仍LIMIT=20000，拒绝语仍为“Split by feature before committing. Do not compress or generate around this limit.”。未改阈值或使用--no-verify。

收尾 node D:/tmp/b05-fp.cjs：

~~~text
FILE=398 BYTES=26348
SHA=05e58b2e2948bd16c3a26442d884f8e688bbedabdd3fd32bc6dfafb8d2f63aca
~~~

### 6.2 为逐行证据亲跑的定向复核

~~~powershell
$tests=@(Get-ChildItem tests/unit/waterfall,tests/integration/waterfall -File -Filter '*.test.js' | Select-Object -ExpandProperty FullName)
node --test @tests
~~~

~~~text
ℹ tests 42
ℹ suites 0
ℹ pass 42
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5093.4376
~~~

包含表中2、4、646、648、651、656、664、667、696及前景两支的全部所引名称；不以施工方历史输出代替。

亲跑 node D:/tmp/b05-tagrepro.mjs（先打开脚本确认只从授权冻结原件抽取函数，未读旧工程），exit=0：

~~~text
B 真实标签映射可用性（数据键形=下划线，先原文键、再空格键，两形各试）：
  - touhou => 原形="东方" 空格形="东方"
  - hakurei_reimu => 原形="博丽灵梦" 空格形=null
  - no_bra => 原形="无乳罩" 空格形=null
A 触发（locale=en）: 不取数：window.__tagsCN=null，setTagText 调用 0 次
B 触发（locale=zh_CN）: fetch 1 次，__tagsCN 键数=11790
C 缓存: 第一次 fetch=true，sessionStorage.__YM_TAGS_CN_CACHE=281345 B，第二次后 fetch 仍=1（读缓存不取数）
D 异常: translateTags 抛出=true（原文 catch 吞掉），__tagsCN={}（无映射 → 元素保持原文，无异常提示注入）
~~~

此证据是抽取原函数、以document/sessionStorage/fetch替身执行的运行复现，不是旧站完整浏览器端翻译四态。最后一行括注与“抛出=true”的措辞冲突仅列观察，实测异常是否抛出可辨；不扩张成M4展示验收。

## §7 新发现问题

7项按独立根因计数。所有功能反证使用真实本地临时服务/库/HTTP/Chrome和现有控件；读取__vue__仅用于断言，不调内部方法或赋内部状态，不伪造业务JSON。下列命令均在仓根PowerShell以stdin运行，无脚本文件落盘；其exit0表示“反例按预期复现”，不是相应产品行为通过。

### M2S6-01 · 阻断：跨度模型没有保持实际卡片的固有长宽比

- **位置**：W/WaterfallMasonry.vue:68/:69/:113；W/WaterfallPage.vue:253；W/layout-model.js:22/:29。
- **冲突项/原件**：最高要求1；GM_F05.json 的 GM-115“瀑布流封面保持图片固有长宽比，不强制裁剪成统一方图”；G-CAND-22/26的保留段；B05-R5及M2出口的多列原始比例。
- **事实**：模型按window.innerWidth=1280求列宽，实际网格因页面左右padding只有1264。3列实际卡宽416，模型用421.333…算span；随后又在span内部扣8px margin。纵横比不同的卡片出现不同误差。800×16000实高8419，应为416×20=8320，相差99px；不是ceil造成的不足1px误差。封面图片暂归B06，不豁免当前M2已承诺、已有真实分辨率输入的布局几何。
- **亲跑原文**（exit=0，确认反例）：

~~~text
GEOMETRY=[{"workId":1,"resolution":"800x600","innerWidth":1280,"gridWidth":1264,"cols":3,"cardWidth":416,"cardHeight":308,"expectedHeight":312,"errorPx":-4,"span":"span 316","gap":"8px"},{"workId":2,"resolution":"600x900","innerWidth":1280,"gridWidth":1264,"cols":3,"cardWidth":416,"cardHeight":624,"expectedHeight":624,"errorPx":0,"span":"span 632","gap":"8px"},{"workId":3,"resolution":"800x16000","innerWidth":1280,"gridWidth":1264,"cols":3,"cardWidth":416,"cardHeight":8419,"expectedHeight":8320,"errorPx":99,"span":"span 8427","gap":"8px"}]
~~~

- **最小修法边界**：回到现有布局测量/跨度/间距职责，让比例使用实际卡片列宽，并一致处理内容高度与间距；不要硬减16px补偿某个外壳，不放第二套比例算法/可见窗口，不用“竖图高于横图”代替实测宽高比。17/21同根只计一项。

~~~powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); $env:TEMP='D:\tmp'; $env:TMP='D:\tmp'; @'
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { startWaterfallEnv } from './tests/e2e/fixtures/waterfall-env.js';
const env=await startWaterfallEnv(),browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const artistId=env.seed.artist(),round=env.seed.round();const samples=[];
 for(const [i,resolution] of ['800x600','600x900','800x16000'].entries()){
  const workId=env.seed.work({sourcePid:100+i,resolution,postedAt:1700000000000+i});
  env.seed.release({roundId:round.id,artistId,source:'Y',workId});samples.push({workId,resolution});
 }
 const page=await browser.newPage({viewport:{width:1280,height:900}});await page.goto(env.baseUrl);
 await page.waitForFunction(()=>document.querySelector('.waterfall-page')?.__vue__?.items.length===3);
 await page.waitForFunction(()=>document.querySelector('.wf-grid')?.__vue__?.viewportWidth===1280);
 const measurements=await page.evaluate(samples=>{
  const grid=document.querySelector('.wf-grid');return samples.map(s=>{
   const item=document.querySelector('[data-work-id="'+s.workId+'"]'),card=item.querySelector('[data-testid="card-cover"]'),rect=card.getBoundingClientRect();
   const [w,h]=s.resolution.split('x').map(Number);return {...s,innerWidth,gridWidth:grid.getBoundingClientRect().width,cols:grid.__vue__.cols,cardWidth:rect.width,cardHeight:rect.height,expectedHeight:rect.width*h/w,errorPx:rect.height-rect.width*h/w,span:item.style.gridRowEnd,gap:getComputedStyle(item).marginBottom};
  });
 },samples);
 console.log('GEOMETRY='+JSON.stringify(measurements));assert.ok(measurements.at(-1).errorPx>50);
 const source=await page.getByTestId('card-source').first().evaluate(el=>{const c=getComputedStyle(el);return {background:c.backgroundColor,color:c.color,fontSize:c.fontSize};});
 console.log('SOURCE_LOOK='+JSON.stringify(source));
}finally{await browser.close();await env.close();}
'@ | node --input-type=module
~~~

### M2S6-02 · 阻断：已销毁首屏实例的响应仍回写当前共享视图

- **位置**：W/WaterfallPage.vue:92—114，特别是:103无归属的applyView；:137共享store写入；App.vue:11—14切换宿主。
- **冲突项/原件**：最高要求1；G-CAND-118/119与PF-080合法首次加载/加载更多，G-CAND-122一致快照提交。这里不依赖新增页码输入或M3能力：顶栏现有S04按钮和浏览器返回就能触发。
- **亲跑步骤**：第一次真实GET已生成v1、只延迟其响应；点真实S04按钮离开；浏览器返回挂载新Page，真实v2首屏提交；放行旧实例v1；当前Page的items仍40但共享版本倒退，正常加载更多409。没有伪造JSON、没有调用init/applyView内部方法。

~~~text
REMOUNT_NEW={"oldVersion":1,"freshVersion":2,"version":2,"page":1,"items":40,"pendingPage":null,"error":""}
REMOUNT_OLD_ARRIVED={"version":1,"page":1,"items":40,"pendingPage":null,"error":""}
REMOUNT_LOAD={"status":409,"version":1,"page":1,"items":40,"pendingPage":null,"error":"HTTP 409"}
~~~

- **最小修法边界**：在现有Page初始化与组件生命周期的提交边界处理归属；失效/已销毁实例不得写共享视图、锚点或滚动目标。与已有唯一提交职责整合，不加第二份wf、不在错提交后回滚清洗，也不要只为此再造旁路加载端点。

~~~powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); $env:TEMP='D:\tmp'; $env:TMP='D:\tmp'; @'
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { startWaterfallEnv,seedWaterfall } from './tests/e2e/fixtures/waterfall-env.js';
const env=await startWaterfallEnv(),browser=await chromium.launch({channel:'chrome',headless:true});
try{
 await seedWaterfall(env,{count:45});const page=await browser.newPage();
 let release,ready,done;const held=new Promise(r=>release=r),got=new Promise(r=>ready=r),finished=new Promise(r=>done=r);let calls=0,oldVersion;
 await page.route(url=>url.pathname==='/api/waterfall',async route=>{
  const order=++calls,response=await route.fetch();
  if(order===1){oldVersion=(await response.json()).version;ready();await held;}
  await route.fulfill({response});if(order===1)done();
 });
 await page.goto(env.baseUrl);await got;
 await page.getByTestId('dashboard-toggle').click();await page.waitForURL('**/#/dashboard');
 const second=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/waterfall');
 await page.goBack();const fresh=await (await second).json();
 await page.waitForFunction(v=>document.querySelector('.waterfall-page')?.__vue__?.wf.version===v,fresh.version);
 const read=()=>page.evaluate(()=>{const v=document.querySelector('.waterfall-page').__vue__;return {version:v.wf.version,page:v.page,items:v.items.length,pendingPage:v.pendingPage,error:v.refreshError};});
 console.log('REMOUNT_NEW='+JSON.stringify({oldVersion,freshVersion:fresh.version,...await read()}));
 release();await finished;await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const stale=await read();console.log('REMOUNT_OLD_ARRIVED='+JSON.stringify(stale));assert.equal(stale.version,oldVersion);
 const next=page.waitForResponse(r=>r.url().includes('/api/waterfall/page?'));await page.getByTestId('waterfall-load-more').click();
 const status=(await next).status();await page.waitForFunction(()=>document.querySelector('.waterfall-page').__vue__.refreshError==='HTTP 409');
 console.log('REMOUNT_LOAD='+JSON.stringify({status,...await read()}));assert.equal(status,409);
}finally{await browser.close();await env.close();}
'@ | node --input-type=module
~~~

### M2S6-03 · 阻断：黑名单在途反向操作被旧保存覆盖，UI与实际过滤不一致

- **位置**：W/BlacklistModal.vue:93—118，添加先push、删除先替换list、两次PUT无共同提交顺序；Page.vue:227—228每次changed重建实际视图。
- **冲突项/原件**：最高要求1；G-CAND-04“用户自行配置后隐藏命中、必要增删配置、未配置不默认屏蔽”，以及当前筛选结果语义。属于本M明确附加交付的黑名单UI，不是翻译/预览移交项。
- **亲跑步骤**：真实添加touhou，第一条PUT在到达服务端前延迟；当前UI已出现chip，用户真实点击其关闭删除，第二条PUT=[]及刷新完成，UI无chip、12张正常；放行第一条真实PUT，旧[touhou]落库并刷新到0张，UI却仍空名单且无错误。

~~~text
BLACKLIST_REMOVE_COMMITTED={"chips":0,"items":12}
BLACKLIST_LATE_ADD={"writes":[{"order":1,"value":["touhou"]},{"order":2,"value":[]}],"uiChips":0,"stored":"[\"touhou\"]","items":0,"message":0}
~~~

- **最小修法边界**：在现有模态名单编辑/持久化职责统一在途操作和提交策略，防止已完成的删除被较早添加覆盖；保留服务端唯一导入/过滤实现。不要用事后reload覆盖用户选择掩盖，不另建第二份生效名单、通用队列层或同步旁路。

下列同一亲跑命令还读取了M2S6-06的真实事件消费者；两个问题根因不同，分别计数：

~~~powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); $env:TEMP='D:\tmp'; $env:TMP='D:\tmp'; @'
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { startWaterfallEnv,seedWaterfall } from './tests/e2e/fixtures/waterfall-env.js';
const env=await startWaterfallEnv(),browser=await chromium.launch({channel:'chrome',headless:true});
try{
 await seedWaterfall(env);const page=await browser.newPage();await page.goto(env.baseUrl);
 await page.waitForFunction(()=>document.querySelector('.waterfall-page')?.__vue__?.items.length===12);
 const pub=await page.evaluate(()=>{const m=document.querySelector('.wf-grid').__vue__,c=document.querySelector('.posts-image-card').__vue__;return {cardListeners:Object.keys(c.$listeners),masonryListeners:Object.keys(m.$listeners),coverRole:document.querySelector('[data-testid="card-cover"]').getAttribute('role')};});
 console.log('OPEN_EVENT_CONSUMERS='+JSON.stringify(pub));assert.equal(pub.masonryListeners.includes('open'),false);
 await page.getByTestId('filter-blacklist').click();await page.getByTestId('blacklist-input').waitFor();
 let release,ready,done;const held=new Promise(r=>release=r),got=new Promise(r=>ready=r),finished=new Promise(r=>done=r);let writes=0;const payloads=[];
 await page.route('**/api/ui-prefs/waterfall_blacklist',async route=>{
  if(route.request().method()!=='PUT'){await route.continue();return;}
  const order=++writes;payloads.push({order,value:route.request().postDataJSON().value});
  if(order===1){ready();await held;}
  const response=await route.fetch();await route.fulfill({response});if(order===1)done();
 });
 await page.getByTestId('blacklist-input').fill('touhou');await page.getByTestId('blacklist-add').click();await got;
 const next=page.waitForResponse(r=>r.url().endsWith('/api/waterfall/refresh'));
 await page.getByTestId('blacklist-chip').locator('.v-chip__close').click();await next;
 await page.waitForFunction(()=>document.querySelector('.waterfall-page').__vue__.wf.version===2);
 console.log('BLACKLIST_REMOVE_COMMITTED='+JSON.stringify({chips:await page.getByTestId('blacklist-chip').count(),items:await page.locator('[data-testid^="waterfall-item-"]').count()}));
 release();await finished;await page.waitForFunction(()=>document.querySelector('.waterfall-page').__vue__.items.length===0);
 const pref=await (await page.request.get(env.baseUrl+'/api/ui-prefs/waterfall_blacklist')).json();
 const result={writes:payloads,uiChips:await page.getByTestId('blacklist-chip').count(),stored:pref.value,items:await page.locator('[data-testid^="waterfall-item-"]').count(),message:await page.getByTestId('blacklist-message').count()};
 console.log('BLACKLIST_LATE_ADD='+JSON.stringify(result));assert.equal(result.uiChips,0);assert.equal(result.items,0);assert.equal(pref.value,'["touhou"]');
}finally{await browser.close();await env.close();}
'@ | node --input-type=module
~~~

### M2S6-04 · 阻断：筛选值已持久化，但启动的UI完全不读取恢复

- **位置**：W/WaterfallPage.vue:95—103只读anchor，:97使用尚为空的wf.strict；src/web/shell/store.js:69空串初值；Page:187/:189只见写入消费者。
- **冲突项/原件**：最高要求1；GM_F05.json GM-043：“软件重启时恢复上次选择的严格/宽松等瀑布流筛选模式。” M2交付了ViewFilterControl及其偏好/视图重建消费面；不是要求把M1行重填终态，也不是借未锁定的谓词映射扩边。
- **亲跑**：真实按钮选严格并确认已存strict；仅复制本轮临时夹具库（不是生产库），关闭原临时服务/浏览器，以该库在新临时目录启动真正src/server/main.js新进程，再启动全新Chrome。持久化值仍strict，浏览器没有GET该偏好，首屏strict查询为null、wf.strict为空、两模式均未选中。

~~~text
BEFORE_RESTART={"stored":"strict","strict":"strict"}
NEW_PROCESS_NEW_BROWSER={"stored":"strict","queryStrict":null,"browserPreferenceRequests":[],"strict":"","active":0,"items":40}
~~~

- **为何阻断**：§18-1允许暂不猜测“模式→过滤谓词”映射，不能豁免已经通过真实控件产生、确实保存的选择值恢复。集成例“648重启恢复”只重开DB读值，不能证明Web消费。r5只登记待全量核验，本轮已完成核验，不再挂观察。
- **最小修法边界**：在既有启动取数链读取已保存模式、通过既有setter恢复并用于首屏请求；不猜枚举映射、不新造另一套偏好端点/状态，也不以每次启动默认为某模式代替原值恢复。

~~~powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); $env:TEMP='D:\tmp'; $env:TMP='D:\tmp'; @'
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import {spawn} from 'node:child_process';
import {chromium} from '@playwright/test';
import {startWaterfallEnv,seedWaterfall} from './tests/e2e/fixtures/waterfall-env.js';
import {listenFree} from './tests/integration/_listen.js';
const env=await startWaterfallEnv(),dir=fs.mkdtempSync('D:/tmp/b05-sr6-restart-');let child,browser=await chromium.launch({channel:'chrome',headless:true}),envClosed=false;
try{
 await seedWaterfall(env,{count:45});const page=await browser.newPage();await page.goto(env.baseUrl);
 await page.waitForFunction(()=>document.querySelector('.waterfall-page')?.__vue__?.items.length===40);
 const refreshed=page.waitForResponse(r=>r.url().endsWith('/api/waterfall/refresh'));await page.getByTestId('filter-strict').click();await refreshed;
 await page.waitForFunction(()=>document.querySelector('.waterfall-page').__vue__.wf.version===2);
 const pref=await(await page.request.get(env.baseUrl+'/api/ui-prefs/waterfall_strict')).json();
 console.log('BEFORE_RESTART='+JSON.stringify({stored:pref.value,strict:await page.evaluate(()=>document.querySelector('.waterfall-page').__vue__.wf.strict)}));
 fs.copyFileSync(path.join(env.dir,'e2e.db'),path.join(dir,'r275.db'));
 await browser.close();browser=null;await env.close();envClosed=true;
 const reserve=http.createServer(),port=await listenFree(reserve);await new Promise(r=>reserve.close(r));
 child=spawn(process.execPath,['src/server/main.js'],{cwd:process.cwd(),env:{...process.env,R275_DATA_DIR:dir,R275_LIBRARY_ROOT:path.join(dir,'library'),R275_PORT:String(port)},windowsHide:true,stdio:['ignore','pipe','pipe']});
 let stdout='',stderr='';child.stdout.on('data',b=>stdout+=b);child.stderr.on('data',b=>stderr+=b);
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('startup timeout '+stdout+' '+stderr)),15000);child.stdout.on('data',()=>{if(stdout.includes('R275 访问地址:')){clearTimeout(timer);resolve();}});child.once('exit',c=>{clearTimeout(timer);reject(new Error('startup exit '+c+' '+stderr));});});
 browser=await chromium.launch({channel:'chrome',headless:true});const next=await browser.newPage(),requests=[];
 next.on('request',r=>{if(r.url().includes('/api/ui-prefs/waterfall_strict'))requests.push(r.method());});
 const initial=next.waitForResponse(r=>new URL(r.url()).pathname==='/api/waterfall');await next.goto('http://127.0.0.1:'+port);
 const response=await initial;await next.waitForFunction(()=>document.querySelector('.waterfall-page')?.__vue__?.state==='ready');
 const stored=await(await next.request.get('http://127.0.0.1:'+port+'/api/ui-prefs/waterfall_strict')).json();
 const state=await next.evaluate(()=>{const v=document.querySelector('.waterfall-page').__vue__;return {strict:v.wf.strict,active:document.querySelectorAll('.wf-filter__mode--active').length,items:v.items.length};});
 const result={stored:stored.value,queryStrict:new URL(response.url()).searchParams.get('strict'),browserPreferenceRequests:requests,...state};
 console.log('NEW_PROCESS_NEW_BROWSER='+JSON.stringify(result));assert.equal(result.stored,'strict');assert.equal(result.strict,'');assert.equal(result.queryStrict,null);assert.equal(result.active,0);
}finally{
 if(browser)await browser.close();if(child&&child.exitCode===null){const ended=new Promise(r=>child.once('exit',r));child.kill();await ended;}
 if(!envClosed)await env.close();assert.ok(path.resolve(dir).startsWith(path.resolve('D:/tmp')+path.sep));fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:50});
}
'@ | node --input-type=module
~~~

### M2S6-05 · 阻断：另一浏览文档首次加载使当前文档正常分页永久过期

- **位置**：S/routes.js:26单次装配的view；S/view.js:13同一snapshot store；S/snapshot.js:11/:32/:36/:46/:54只保留一个current并沿用同一viewId。
- **冲突项/原件**：最高要求1；G-CAND-118/119保留合法加载更多；G-CAND-122冻结的是本次浏览视图的成员/顺序/映射，且不暂停“其他独立浏览文档”。这不是为了未来多用户加能力：现有本地页面可被同一浏览器开第二页签，原件已点名该边界。
- **亲跑**：同一真实服务、同一Chrome context，两张新页面依次打开；第二页签GET使服务端current从v1换为v2且viewId不变。第一页签没有主动刷新或改筛选，点现存“加载更多”即409，不能继续该冻结视图。

~~~text
TAB_ONE={"viewId":"wf-1-1700000000000","version":1,"page":1,"items":40,"error":""}
TAB_TWO={"viewId":"wf-1-1700000000000","version":2,"page":1,"items":40,"error":""}
TAB_ONE_LOAD={"status":409,"server":{"error":"stale_view"},"viewId":"wf-1-1700000000000","version":1,"page":1,"items":40,"error":"HTTP 409"}
~~~

- **最小修法边界**：在既有routes/view/snapshot职责厘清“本次浏览文档”的视图身份与替换作用域，让一个文档建视图不撤销另一独立文档仍合法的冻结分页。不要让客户端遇409就偷偷GET最新快照拼接，也不新建持久快照迁移/兼容端点。虽根因在已建服务端，当前M2真实浏览链已经可达失败，不能以M1曾PASS豁免。
- 与02独立：02只有一份活动文档、是已销毁组件回调写错共享UI状态；05是两个活动文档、服务端存储作用域彼此覆盖，单修前者不会修后者。

~~~powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); $env:TEMP='D:\tmp'; $env:TMP='D:\tmp'; @'
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {startWaterfallEnv,seedWaterfall} from './tests/e2e/fixtures/waterfall-env.js';
const env=await startWaterfallEnv(),browser=await chromium.launch({channel:'chrome',headless:true});
try{
 await seedWaterfall(env,{count:45});const context=await browser.newContext(),one=await context.newPage(),two=await context.newPage();
 await one.goto(env.baseUrl);await one.waitForFunction(()=>document.querySelector('.waterfall-page')?.__vue__?.items.length===40);
 const read=p=>p.evaluate(()=>{const v=document.querySelector('.waterfall-page').__vue__;return {viewId:v.wf.viewId,version:v.wf.version,page:v.page,items:v.items.length,error:v.refreshError};});
 console.log('TAB_ONE='+JSON.stringify(await read(one)));
 await two.goto(env.baseUrl);await two.waitForFunction(()=>document.querySelector('.waterfall-page')?.__vue__?.items.length===40);
 console.log('TAB_TWO='+JSON.stringify(await read(two)));
 const next=one.waitForResponse(r=>r.url().includes('/api/waterfall/page?'));await one.getByTestId('waterfall-load-more').click();const response=await next,payload=await response.json();
 await one.waitForFunction(()=>document.querySelector('.waterfall-page').__vue__.refreshError==='HTTP 409');
 console.log('TAB_ONE_LOAD='+JSON.stringify({status:response.status(),server:payload,...await read(one)}));assert.equal(response.status(),409);
}finally{await browser.close();await env.close();}
'@ | node --input-type=module
~~~

### M2S6-06 · 阻断：为M4预置的open公开事件在M2没有终端消费者

- **位置**：W/WaterfallCard.vue:10—13的role/button、tabindex及emit open；WaterfallMasonry.vue:20再次对外emit；WaterfallPage.vue:15—20只订阅ctx/reveal。
- **冲突项**：最高要求4“不放无调用方的公开面”。不是把未交预览当成功能漏交；预览本体仍允许partial → M4。但partial不授权先挂一个无人接收的公开事件及可操作外观，和已经删除的tagHref/翻译端点同口径。
- **实测命令**：同M2S6-03完整命令；真实组件$listeners及现有preview.spec点击缺席反证：

~~~text
OPEN_EVENT_CONSUMERS={"cardListeners":["open","reveal","ctx"],"masonryListeners":["ctx","reveal"],"coverRole":"button"}
~~~

Card的open确实被Masonry接住再转发，Masonry的open读者为0；全仓src查调用链与此一致。仅“某层有人转发”不等于功能消费者；verify-readers不检查这类Vue事件。
- **最小修法边界**：按当前边界删去无最终消费的open事件及相应无动作交互声明，随M4真实预览消费者接线再同批建立；不要为消除零读者临时加空处理器、日志处理器或旁路预览。

### M2S6-07 · 阻断：黑名单读取为上游不可能产出的坏JSON建立回空分支

- **位置**：W/BlacklistModal.vue:87—90；上游保证为S/prefs.js:45—53、src/server/crawl/task-routes.js:64—68及唯一存储写者crawl/ui-prefs.js:10—17。
- **冲突项**：最高要求4“不对上层已保证的不变量重复校验、不写不可达分支、不为以后可能写回退”。
- **依据与边界**：当前所有生产写入都经过上述validatePrefValue。字符串先importBlacklist再JSON.stringify；字符串数组也JSON.stringify；其他类型400不落库。因此GET的已存在名单值必为合法JSON数组，缺失为null。M2新增的坏JSON→[]分支没有当前生产输入，且把假设的解析错误冒充正常空名单。已遍查src对ui_pref写入，未发现另一条能绕过这些保证的当前名单生产链；没有借假想未来管理导入或人为破坏DB来制造可达性。
- **亲跑结构反证**：向真实API提交空串、普通字符串、看似坏JSON的文本、字符串数组/空数组，全都被上游规范化；非法类型均400。与此同时对当前组件源码断言上述fallback确实存在。这里不是声称存在一个“合法坏JSON”的UI故障，而是运行验证上游保证＋实际死分支的结构问题。

~~~text
PREF_WRITER={"accepted":[{"input":"","stored":"[]"},{"input":"not-json","stored":"[\"not-json\"]"},{"input":"[bad-json","stored":"[\"[bad-json\"]"},{"input":["touhou","hakurei_reimu"],"stored":"[\"touhou\",\"hakurei_reimu\"]"},{"input":[],"stored":"[]"}],"rejected":[{"input":3,"status":400},{"input":[3],"status":400},{"input":{},"status":400}],"malformedJsonFromAcceptedWrites":0,"uiBadJsonFallbackPresent":true}
~~~

- **最小修法边界**：删除M2读面无输入的坏值回空路径，保留确有输入的缺失值处理和HTTP读取失败反馈；不要新增允许坏值的写入口、另一套名单规范化或“兼容历史库”迁移来给它找读者。本项不要求顺带重写他批通用存储层。

~~~powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); $env:TEMP='D:\tmp'; $env:TMP='D:\tmp'; @'
import assert from 'node:assert/strict';import fs from 'node:fs';
import {startWaterfallEnv} from './tests/e2e/fixtures/waterfall-env.js';
const env=await startWaterfallEnv();
try{
 const accepted=[];for(const value of ['', 'not-json', '[bad-json', ['touhou','hakurei_reimu'], []]){
  const put=await fetch(env.baseUrl+'/api/ui-prefs/waterfall_blacklist',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({value})});
  assert.equal(put.status,200);const get=await(await fetch(env.baseUrl+'/api/ui-prefs/waterfall_blacklist')).json(),list=JSON.parse(get.value);assert.ok(Array.isArray(list));accepted.push({input:value,stored:get.value});
 }
 const rejected=[];for(const value of [3,[3],{}]){
  const r=await fetch(env.baseUrl+'/api/ui-prefs/waterfall_blacklist',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({value})});assert.equal(r.status,400);rejected.push({input:value,status:r.status});
 }
 const text=fs.readFileSync('src/web/waterfall/BlacklistModal.vue','utf8');assert.match(text,/try\s*\{\s*this\.list = body\.value \? JSON\.parse\(body\.value\) : \[\];\s*\} catch \{\s*this\.list = \[\]/);
 console.log('PREF_WRITER='+JSON.stringify({accepted,rejected,malformedJsonFromAcceptedWrites:0,uiBadJsonFallbackPresent:true}));
}finally{await env.close();}
'@ | node --input-type=module
~~~

### 观察项（均不计阻断数）

| 编号 | 当前事实与处理边界 |
|---|---|
| O-01 | 请求侧倒序可使快照元数据属于先点strict、当前偏好为最后点lenient。本轮两份成员/顺序逐张比较相同，view.js当前未接模式谓词，后续分页200/45；按已登记的未决映射边界维持观察，不预建点击序列/队列。这个判断不豁免04已锁定且可独立实现的“原值恢复”。 |
| O-02 | 丢弃旧刷新响应后onStrictChange:198仍scrollTo(0,0)，本轮900→0再次实测。GM-071要求主动切模式回顶，未锁定重叠回调之间用户滚动后的优先级；没有错成员/错误页号，维持观察，不自行新增时序判据。 |
| O-03 | single-representation机检不能识别token语义错配/实际比例误差；B05-R5现有E2E只比跨度大小。paging:215比较fresh.version而非单独断言数字3；本轮独立探针确为3。列证据盲区，不因测试文风另计阻断。 |
| O-04 | rotate-download.spec.js:31/:40的锚点读取把.json().value取在未await的Promise上，前后实际都是undefined；这条比较不证明锚点未变。真实旋转/多页隔离/重载归零另有有效断言；当前产品rotate90没有网络或磁盘写路径，故不据一条弱辅助断言否决已交实时旋转段。后续补证应读真实响应字段或直接观测写路径，不镜像实现。 |
| O-05 | tag-display.spec.js:67另发GET /api/waterfall取标签会重建快照，使该测试页面持有版本过期；测试当次不再分页所以仍绿。M2S6-05以两个正常浏览文档独立复现，未把测试自身的副作用当产品反证。另“41保留原文”的宽泛无方括号断言只证明当前缺席，不证明翻译四态。 |
| O-06 | seq表若干行号及seq/规则ID引用有漂移；旧翻译脚本D异常括注称吞掉但threw=true；部分记录将“最后选择”说得过宽。报告本轮已按实际路径/输出限缩，记录层修正由主控处理，不计阻断。数据文件/来源登记自身指纹一致。 |
| O-07 | account-buttons-visual两条深色主题fixme仍按已登记 @B05/M3 seq128/521 恢复现存活触发面，不能拿缺席触发面证明深色按钮已验；本轮不因未到M3、或散文仍称待裁定再阻断。 |
| O-08 | M1既有excludeDownloaded/onlyUndownloaded等只被测试消费，映射仍按§18-1未决；本轮不把M1未接线谓词记作M2筛选完整交付。src中M2新增17个模型/动作函数已逐一追到实际调用，不能从verify-readers的keys总数推导全仓函数导出零读者。 |
| O-09 | 一次独立探针初稿把Playwright route的URL谓词参数误当Request，TypeError后修正为url.pathname，正确命令为02所列；它不是产品失败或node --test失败。该次D:/tmp/r275-wf-e2e-uF2PHi临时夹具目录仍残留：自动执行策略以blocked by policy拒绝递归清理，未给更具体原因；本席未换工具绕过，也未碰历史其他临时目录。运行过程处置不计产品阻断。 |

## §8 自检

- 25行唯一集合与派单完全一致：2、5、6、14、15、17、18、19、20、21、22、24、25、32、36、38、41、42、43、47、48、51、57、75、1040；合计11 in / 12 partial / 2 out，未抽样。
- 每行均回原件义务，具备本批位置和本席实际执行证据；partial逐项列缺段及归属，out不移交到未来批次规避整改。
- B05-R3延期属已裁定且缺席实测成立；B05-R5是M2出口，比例反例不能延期。附加交付三类均判，未用纯函数/存储测试冒充UI消费。
- r4—r8所点5份整改全部核到；已修精确路径本轮仍绿，未以它们的绿推断所有入口均安全。
- 本轮node --test、38条waterfall E2E、四校验器、体积均亲跑；续接按用户要求沿用实测，核对日志与候选字节。开审/续接/收尾指纹完全一致，未把上轮r1结论或施工报告当证据。
- 本席唯一人工持久写入为本新报告。未改产品、测试、方案、账目、既有报告、dist、playwright.config.js或20KB阈值；未git commit/checkout/stash。独立探针TEMP/TMP显式指向D:/tmp；指定Playwright输出在D:/tmp/b05-sr6pw。既有proof.js自动fixture仍按原路径生成artifacts/B03/screenshots截图，未为消除自动产物擅自回滚用户工作树。被策略拒绝的一项临时清理如O-09如实保留。
- 不填G行终态，不回填任何账目；本报告为全量FAIL，不能据此组织M2交付记账或宣称M2收口。
- 7项阻断各给位置、最高要求/原件、可复现命令与实际输出、最小修法边界；观察项9项单列，不计入7项。没有因措辞、散文归属、未清零partial或文档不一致而计阻断。

FAIL/7
