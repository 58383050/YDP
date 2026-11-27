SECOND_REVIEW_FULL: FAIL/4

# B05 施工 M2 · 二审全量 r8

## §1 全量资格与候选指纹

本轮承接本席全量 r6 FAIL/7、整改 r9/r10、一审 r12 PASS/0及本席增量 r7 PASS/0，依 AGENTS.md §5 补做全量。r7 只提供增量资格；本报告的25行、七项反证、结构结论均取本轮自行查原件与实跑，不引用前轮结论代替验证。不填 G 行终态，不改规则账或施工方自判表。

本轮实跑在进程因内存分配失败退出前已经完成。本次续接读取当时原始日志、探针和源文件，完成报告；没有重跑已完成的测试。当前候选身份另行复核，未发生候选字节漂移。

开审与收尾实跑 node D:/tmp/b05-fp.cjs，输出均为：

~~~text
FILE=400 BYTES=26496
SHA=4a85a04f42a4188c09389ded76f24ed02df1e948a774621ae253e811fe607903
~~~

与派单候选一致。上述为指纹脚本自己的 FILE/BYTES 口径，不解释成全仓产品源文件字节总数。

判据直接回到 _intake/extracted/R275_D018/02_现行规则原件_已修正/：前24行从 G_CURRENT_EFFECTIVE_CLEAN.json 按 G-CAND 编号读取；seq 1040 从 GENERAL_LOCKED.json 的 G13 读取。ledger/rules.jsonl只用于查找原件位置，未用施工方摘要代替原件。25条原文定位已逐一核对。另核冻结原件 L63/L64/L66、D019旋转需求及方案 §7、§9、§10.3的本批边界。

本报告证据缩写：

- W＝src/web/waterfall/；S＝src/server/waterfall/。
- E＝tests/e2e/waterfall/；U＝tests/unit/waterfall/；I＝tests/integration/waterfall/。
- 表内 E 用例全部由本轮43例 Playwright实跑覆盖；U/I用例同时经过本轮 node --test 和44例瀑布流定向实跑。
- 自造反证运行命令为 node D:/tmp/b05-sr8-probes.mjs、node D:/tmp/b05-sr8-structure.mjs；原始输出分别在 D:/tmp/b05-sr8-probes-final.txt、D:/tmp/b05-sr8-structure.txt。二者均为本席本轮独立探针，使用临时真实服务、数据库和浏览器；未调用组件内部业务方法、未把内部状态赋成预期值。读取 Vue 状态只用于观察终态。

判定口径：in表示该行义务段已有本轮可复现证据；partial表示仍有明确义务段尚未交付，表内列出去向；out表示本批声明交付段存在实测不符合，不表示从审核范围删除。partial不按in统计，也不因后续里程碑尚未实施而自动阻断。

## §2 25行逐行判定

| seq | 原件义务段摘要 | 本批落点 | 我的实跑 | 判 |
| --- | --- | --- | --- | --- |
| 2 | G-CAND-02：不新增内部搜索模块；详情作品ID、有效标签应直达来源作品/标签页，不改身份绑定，不造额外标签字段。 | W/external-links.js:13、:19；W/WaterfallCard.vue:44；W/CardContextMenu.vue:63。 | E/waterfall.spec.js:45「2 无新增搜索模块」实际截获来源页打开参数；右键前菜单不存在，右键后按坐标出现、Esc关闭；U/external-links.test.js:7「2 来源作品页直达」。 | partial：现有卡片来源作品外链成立；详情ID/有效标签外链尚缺，@B05/M4；无tagHref公开函数或伪标签消费者。 |
| 5 | G-CAND-05：取消多图URL列表导出/复制和普通瀑布流批量下载；保留单图下载、原图链接、ID/标签/已核验画师链接及既定管理备份。 | W/CardActions.vue、W/CardContextMenu.vue；W/external-links.js:19。 | E/waterfall.spec.js:100「5 无多图URL导出」；:45实际来源外链；E/rotate-download.spec.js:18验证显示角度，不将其算作下载交付。 | partial：本批禁项缺席成立；单图下载/原图链接归@B06，详情标签等展示外链归@B05/M4；管理备份保留原归属，本轮未把它算成新交付。 |
| 6 | G-CAND-06：取消专用标签文本导出；保留标签获取/更新、单一有效来源、显示外链、黑名单名单导入导出及普通选词。 | S/prefs.js:45、:82；W/BlacklistModal.vue:138；S/view.js:23；标签展示本体未建立。 | E/waterfall.spec.js:105「6 无标签文本导出」；E/blacklist.spec.js:19真实复制、剪贴板导入与规范化；本轮旧译文函数复现见§3。 | partial：名单功能与禁项有实证；标签显示、外链和普通选词的真实展示承载归@B05/M4，不能以名单复制冒充标签文本展示完成。 |
| 14 | G-CAND-18：不建立收藏、星标和集中收藏管理。 | W/WaterfallPage.vue:1及卡片/右键模板，未建立该模块。 | E/waterfall.spec.js:114「14 无收藏星标」，当前真实页面与菜单缺席断言。 | in。 |
| 15 | G-CAND-20：不提供面向用户的随机浏览，不禁止内部正常算法。 | W/WaterfallPage.vue:1；当前顶栏、菜单与卡片动作。 | E/waterfall.spec.js:119「15 无随机入口」；I/view.test.js:99验证现有全局排序，而非用随机替代。 | in。 |
| 17 | G-CAND-22：不提供宽高比/构图筛选；保留正常比例布局及既定筛选。 | W/layout-model.js；W/WaterfallMasonry.vue:69、:74；S/view.js:19。 | E/waterfall.spec.js:124「17 无构图筛选」；U/layout-model.test.js:10；自造 RATIO_3/RATIO_2 对800×600、600×900、800×16000的误差均0，见§4。 | in。 |
| 18 | G-CAND-23：不提供日期区间浏览筛选；保留真实发布时间排序及其他既定时间机制。 | S/view.js:26；S/sort-key.js；W/WaterfallPage.vue模板。 | E/waterfall.spec.js:129「18 无时间区间筛选」；U/sort-key.test.js:76及I/view.test.js:99实跑真实发布时间/并列来源排序。 | in。 |
| 19 | G-CAND-24：不提供格式浏览筛选；不改原格式下载与当前浏览规则。 | W/WaterfallPage.vue模板；S/view.js:19，未建立格式谓词。 | E/waterfall.spec.js:137「19 无格式筛选」；本轮43例真实页面运行，无格式过滤入口或新增格式转换交付。 | in：本批无格式筛选、未改下载实现；不据此宣布@B06原格式下载已完成。 |
| 20 | G-CAND-25：不提供文件大小区间筛选；保留浏览、下载与原格式规则。 | W/WaterfallPage.vue模板；S/view.js:19。 | E/waterfall.spec.js:142「20 无大小筛选」；当前排序/分页实跑，未新增大小谓词。 | in：本批否定性义务成立，不扩大为下载功能验收。 |
| 21 | G-CAND-26：不提供像素分辨率门槛浏览筛选；保留既定准入与封面比例。 | S/routes.js:35通过gates.releaseSet取发布集合；W/WaterfallMasonry.vue:69；W/layout-model.js。 | E/waterfall.spec.js:147「21 无分辨率筛选」；U/layout-model.test.js:10及自造极长图比例/列宽反证均通过。 | in。 |
| 22 | G-CAND-27：不提供来源评分区间筛选，不因此改排序或增加远端评分交互。 | S/view.js:19、:26；W/WaterfallPage.vue模板。 | E/waterfall.spec.js:152「22 无评分筛选」；I/view.test.js:99；真实浏览请求未增加评分动作。 | in。 |
| 24 | G-CAND-29：保留GM-114在资源管理器定位已下载原文件，不另造文件系统功能。 | W/WaterfallPage.vue:250；S/routes.js:93；S/repository.js:103；S/reveal.js。 | E/waterfall.spec.js:195「24 卡片定位动作直达既有 reveal 端点」；E/paging.spec.js:97「24 多页卡片定位」真实p0/p1两文件分别匹配；I/routes.test.js:46「696 资源管理器定位」。 | in：真实按钮→端点→页级文件记录→既有spawn注入缝；未用同作品首文件兜底。 |
| 25 | G-CAND-30：不建独立EXIF查看器；不改变既有元数据与预览义务。 | W/WaterfallPage.vue、W/CardContextMenu.vue模板。 | E/waterfall.spec.js:157「25 无EXIF模块」；本轮元数据实际写入/读取探针亦未建立EXIF公开面。 | in：本批独立查看器缺席成立；不把尚待M4的预览算作已验收。 |
| 32 | G-CAND-37：不提供一键来源URL复制；既有来源外链、可靠来源身份与来源信息保留。 | W/WaterfallCard.vue:8、:9、:36、:56；W/external-links.js:19。 | E/waterfall.spec.js:162「32 无来源URL复制」通过；但真实点击旋转后，ROTATE_OVERLAY_AFTER中来源角标visibleArea由877.9375变0，动作条也被旋转，截图见§8。 | out：禁复制及外链本体成立，来源信息在已交付旋转动作后被完全裁掉；属本批不符合，M2S8-04，修复归@B05/M2。 |
| 36 | G-CAND-41：不提供Windows外部图片程序快捷打开；保留内置预览及Explorer定位。 | W/CardContextMenu.vue；W/WaterfallPage.vue:250；S/reveal.js。 | E/waterfall.spec.js:171「36 无外部程序打开」；:195真实定位；I/routes.test.js:46。 | partial：外部程序入口缺席、Explorer成立；内置大图预览GM-035～039归@B05/M4。 |
| 38 | G-CAND-43：不提供原文件路径一键复制；保留Explorer定位，不借此恢复来源URL复制。 | W/CardContextMenu.vue；W/WaterfallPage.vue:250；S/repository.js:103。 | E/waterfall.spec.js:180「38 无路径复制」；:162无来源URL复制；:195及E/paging.spec.js:97定位单页/多页原文件。 | in。 |
| 41 | G-CAND-46：先复现旧标签译文行为；真实标签、翻译成功/失败及选择译文不跳转四态；不臆造不存在标题字段。 | src/server/tag-cn.json；sources/SOURCE_RECORD.json:114；S/routes.js:8说明展示/端点随M4；M2无标签展示组件。 | node D:/tmp/b05-tagrepro.mjs：en不取数、zh_CN取1次11790键、缓存再次不取数、异常抛出且映射为空；E/tag-display.spec.js:23「41 保留原文」是缺席反证，不是四态UI验收。 | partial：原件函数复现与数据可用性成立；四态真实UI、标签中文模块及端点均@B05/M4；未把tag-cn数据存在记成M2展示交付。 |
| 42 | G-CAND-47：不提供手工低资源模式；保留正常优化、虚拟化、调度与恢复。 | W/WaterfallMasonry.vue:74；W/layout-model.js；W/WaterfallPage.vue:167、:216。 | E/waterfall.spec.js:185「42 无低资源模式」；E/paging.spec.js:69长图内滚动、:46失败旧页保留、:137/:178跨视图旧成功/旧失败、:215乱序刷新。 | in：本批正常布局/分页/失败恢复实跑，未加低资源开关。 |
| 43 | G-CAND-48：不建PID内部独立多页模式；每页一卡，预览导航沿当前瀑布流顺序。 | S/repository.js:67；W/waterfall-model.js:42；W/preview-model.js:16；预览承载尚未建立。 | E/preview.spec.js:33「43 无独立多页模式」；U/waterfall-model.test.js:17「646 卡片身份」；E/rotate-download.spec.js:63 p0转而p1不转；I/view.test.js:69。 | partial：一页一卡及独立模式缺席成立；预览按当前瀑布流顺序导航归@B05/M4（seq 692）。 |
| 47 | G-CAND-52：不建最近浏览历史；保留重启位置、关闭预览返回位置及既定DPY机制，不用收藏替代。 | W/WaterfallPage.vue:92、:154；S/prefs.js:54；当前无历史面。 | E/waterfall.spec.js:190「47 无最近浏览历史」；I/prefs-restart.test.js:55位置锚点；自造真实重启GET首屏及E/restart-strict.spec.js:14；不能据此证明未建预览的返回行为。 | partial：无历史及现有锚点证据成立；预览关闭返回@B05/M4，F5完整恢复@B05/M3（seq 663），DPY@B05/M5。 |
| 48 | G-CAND-53：不建静态图片自动轮播；保留当前瀑布流顺序的手动前后，不回归随机或PID局部顺序。 | W/WaterfallPage.vue及菜单；尚无预览导航承载。 | E/preview.spec.js:45「48 无自动轮播」；I/view.test.js:99全局顺序；手动预览动作当前不能实跑。 | partial：禁项缺席成立；手动前后/当前流导航@B05/M4（seq 692）。 |
| 51 | G-CAND-56：不建用户自定义纠错词典；真实标签中文翻译应可用，不能只留原文冒充完成；不造标题/描述管理。 | src/server/tag-cn.json；W中无纠错词典和标签中文模块；S/routes.js:8。 | E/tag-display.spec.js:46「51 无纠错词典」含未知偏好404；本轮译文复现touhou/东方、hakurei_reimu/博丽灵梦、no_bra/无乳罩。 | partial：禁项和真实映射数据成立；可用的真实标签翻译UI随seq 41归@B05/M4，不能将缺席断言当翻译交付。 |
| 57 | G-CAND-62：不从预览复制图片像素/位图至剪贴板；保留大图/高清预览及Explorer，专用URL/路径复制仍不开放。 | W/CardContextMenu.vue；W/WaterfallPage.vue:250；尚无大图预览。 | E/preview.spec.js:56「57 无图像复制」；E/waterfall.spec.js:162、:180、:195；真实剪贴板名单文本测试不等同复制图片。 | partial：禁项与Explorer成立；大图/高清预览@B05/M4。 |
| 75 | G-CAND-81：保留当前定位与返回行为；重启不重开上次未关闭预览，不引入历史或轮播。 | W/WaterfallPage.vue:92、:154；W中无预览恢复状态；S/prefs.js:54。 | E/preview.spec.js:64「75 重启不恢复未关闭预览」只验证缺席与锚点；I/prefs-restart.test.js:55；不以尚不存在的预览证明完整关闭/恢复。 | partial：当前锚点及禁项成立；真实预览生命周期@B05/M4（seq 700），相关F5完整位置恢复@B05/M3（seq 663）。 |
| 1040 | GENERAL_LOCKED G13：沿用旧实际标签展示位置，不凭空增加标签/卡片信息区；有效标签单源Y>D>P及更新机制保留。 | S/view.js:23；src/server/platform/works/metadata.js:40；M2无标签卡片展示位；详情标签承载M4。 | E/tag-display.spec.js:67「1040 标签展示位」：载荷有touhou而页面无自造标签位；本轮TAG_WRITER_CONTRACT由实际最高源写入链写入并读取标签；并非真实详情展示验收。 | partial：缺席反证与受控标签数据链成立；旧详情实际标签位置及更新后的展示消费@B05/M4。 |

合计：25行＝12 in／12 partial／1 out。没有以施工方自判表替代上述判断，也没有将12条partial计成in。seq 32的out与附加旋转问题共用一个根因、只计一个阻断。

## §3 附加交付、B05-R3与B05-R5

### 3.1 REQ-D019-1断言7前半：卡片旋转

本轮实跑 E/rotate-download.spec.js:18、:46、:63：90°/180°变换、重载归零、p0旋转而p1保持0°、冻结原件同形SVG及亮底前景通过。W/preview-model.js:13、:16、:21以workId＋pageKey为唯一角度键；没有第二份角度状态。node D:/tmp/b05-sr8-structure.mjs输出：

~~~text
ROTATE_SVG_FROZEN_2469_MATCH=true
~~~

W/waterfall-model.js:49的relativeLuminance为私有函数，只解当前支持的十六进制色值；:61的adaptiveForeground为公开消费面。U/waterfall-model.test.js:23实跑亮/暗两支；当前M2封面仍为B06前的占位底，不能把亮底浏览器测试称为真实封面图像明暗验收。真实图像输入、下载时旋转产物与.rot写入仍依原归属，不算本次交付。

但自造真实按钮反证显示，旋转的不只是图像。WaterfallCard.vue:8没有在角标和动作条前结束封面容器，导致它们都成为被transform的子元素。结果来源角标完全被裁掉、动作条旋转，见M2S8-04。因此本项交付不能整体判通过。

### 3.2 seq 4黑名单UI段

本轮E/blacklist.spec.js:19实跑读取、添加、删除、名单复制、真实剪贴板导入、服务端去空行/去重与刷新联动；:80实跑交错保存；:126实际首条PUT route.abort('failed')后第二次编辑仍发PUT，持久值为["foo","bar"]，puts=2，chip=2。网络错误文案和HTTP错误分支分别保留；put的catch只包fetch，串行链尾没有另加catch。

名单拆分/去重权威在S/prefs.js:82；名单文本导出只在W/BlacklistModal.vue的copy方法；两者是方向不同的转换，没有两份相同导出函数。串行保存与网络失败保活通过；服务端读取面坏JSON兜底的结构问题另列M2S8-02，不被UI通过掩盖。

### 3.3 seq 24定位动作

E/waterfall.spec.js:195真实点击定位按钮，经过真实HTTP端点；仅OS进程启动使用既有spawn注入缝，不声称在审核机真实打开Explorer。E/paging.spec.js:97使用真正两文件fixture验证p0/p1分别取自身文件；S/repository.js:103无“本页缺文件则取同作品首文件”回退。通过。

### 3.4 seq 41四态/标签展示位缺席与归属

方案 §9 M2行及§10.3中B05-R3展示面已按变更r2/r3归M4，tag-cn.js及中文端点也随M4。本轮没有拿“源数据已放入仓库”宣布这些消费者已存在。src中的tag-cn提及只剩S/routes.js:8注释；GET /api/waterfall/tag-cn无生产路由。E/tag-display.spec.js三例均是当前缺席反证。

另亲跑冻结原件函数复现，不引用施工方旧日志。输出节选：

~~~text
A 触发（locale=en）: 不取数：window.__tagsCN=null，setTagText 调用 0 次
B 触发（locale=zh_CN）: fetch 1 次，__tagsCN 键数=11790
C 缓存: 第一次 fetch=true，sessionStorage.__YM_TAGS_CN_CACHE=281345 B，第二次后 fetch 仍=1（读缓存不取数）
~~~

真实键形hakurei_reimu映射“博丽灵梦”，no_bra映射“无乳罩”；把下划线转空格则对应键不存在。异常探针实际记录translateTags抛出=true、__tagsCN={}；这只是原件函数复现，不是本工程翻译失败态或选择译文不跳转的浏览器验收。四态UI仍为partial，未借原函数复现补成in。

B05-R5是M2出口条件。比例、列间距、圆角、背景、主题遮罩、悬停和右键已有实跑；旋转后的浏览构件破坏使它尚未整体成立，不能以B05-R3已移M4为由移走该缺陷。

## §4 r6七项全量重判：自造反证→实跑终态

以下是本席本轮独立构造，不以r7/r11/r12结论作为依据。命令node D:/tmp/b05-sr8-probes.mjs的成功完整输出在D:/tmp/b05-sr8-probes-final.txt。探针启动独立临时实例，实际点击按钮并延迟真实响应，不调组件业务方法、不伪造服务JSON。

### 4.1 比例跨度

反证：同一真实页面放入800×600、600×900、800×16000三种比例，分别使用3列和2列，测实际卡片宽高，不只对同一cardSpan公式自证。输出：

~~~text
RATIO_3=[{"workId":1,"resolution":"800x600","width":416,"height":312,"expected":312,"error":0},{"workId":2,"resolution":"600x900","width":416,"height":624,"expected":624,"error":0},{"workId":3,"resolution":"800x16000","width":416,"height":8320,"expected":8320,"error":0}]
RATIO_2=[{"workId":1,"resolution":"800x600","width":628,"height":471,"expected":471,"error":0},{"workId":2,"resolution":"600x900","width":628,"height":942,"expected":942,"error":0},{"workId":3,"resolution":"800x16000","width":628,"height":12560,"expected":12560,"error":0}]
~~~

终态：六组误差0。W/WaterfallMasonry.vue:103–113量实际网格宽度，:69按实际列宽计算跨度，未再以视口宽度忽略容器内边距。E/paging.spec.js:69滚入长图内部仍有实际元素。判：原比例缺陷已闭合；旋转覆盖层问题另判，不能混为比例公式回归。

### 4.2 销毁实例迟到响应回写

反证：拦住旧实例首屏真实响应，真实导航离开再返回建立新实例，待新文档已提交后释放旧响应，再点击加载更多。输出：

~~~text
DESTROY_LATE={"oldId":"wf-1-1700000000000","newId":"wf-2-1700000000000","viewId":"wf-2-1700000000000","version":1,"page":1,"items":40,"pending":null,"error":"","strict":""}
DESTROY_MORE={"status":200,"viewId":"wf-2-1700000000000","version":1,"page":2,"items":46,"pending":null,"error":"","strict":""}
~~~

终态：保持新viewId，旧实例未回写；后续分页200、46张。W/WaterfallPage.vue:101及:141的销毁归属保证与E/paging.spec.js:274一致。判：已闭合。

### 4.3 黑名单串行保存

反证：真实添加touhou，延迟第一条PUT完成；立即删除该词，观察第二条写入是否越过首条以及UI/存储/过滤终态。输出：

~~~text
LIST_HELD={"puts":1,"chips":0}
LIST_FINAL={"writes":[["touhou"],[]],"stored":"[]","chips":0,"viewId":"wf-1-1700000000000","version":3,"page":1,"items":12,"pending":null,"error":"","strict":""}
~~~

终态：在途时只发出一条PUT；随后按[touhou]、[]顺序写入，持久值[]、chip=0、12张均恢复。W/BlacklistModal.vue:117的enqueue串行链与名单事实分工成立。另实跑E/blacklist.spec.js:126断网反证puts1→2，网络失败未截断后续保存。判：原交错覆盖及链断裂均闭合。

### 4.4 启动恢复筛选

反证：持久化strict后关闭真实服务进程与浏览器，以同一临时数据目录启动新进程、新浏览器；观察首次取数前是否读取偏好及首屏查询。输出：

~~~text
RESTART_FRESH_PROCESS={"query":"strict","prefRequests":["GET"],"active":1,"viewId":"wf-1-1794790707940","version":1,"page":1,"items":40,"pending":null,"error":"","strict":"strict"}
~~~

终态：读GET偏好、活动按钮为strict，首屏查询strict，40张。W/WaterfallPage.vue:97–106先读偏好再取首屏；E/restart-strict.spec.js:14另独立通过。判：恢复链已闭合。本结论不把尚未锁定的严格/宽松谓词映射宣布为已实现。

### 4.5 快照文档作用域与refresh缺文档身份

反证一：两真实页签分别首载；第二页签不应使第一页签分页409；刷新A后B仍应可分页。输出：

~~~text
DOC_A_MORE={"status":200,"one":{"viewId":"wf-1-1700000000000","version":1,"page":1,"items":40,"pending":null,"error":"","strict":""},"two":{"viewId":"wf-2-1700000000000","version":1,"page":1,"items":40,"pending":null,"error":"","strict":""},"final":{"viewId":"wf-1-1700000000000","version":1,"page":2,"items":45,"pending":null,"error":"","strict":""}}
DOC_B_AFTER_A_REFRESH={"status":200,"final":{"viewId":"wf-2-1700000000000","version":1,"page":2,"items":45,"pending":null,"error":"","strict":""}}
~~~

反证二：公开端点分别POST {}与{strict:null}；检查无viewId响应，并用公开新建/分页端点观察8份配额，不读私有Map或store字段。正确viewId刷新作正对照。输出：

~~~text
REFRESH_MISSING={"input":{},"status":409,"body":{"error":"stale_view"}}
REFRESH_MISSING={"input":{"strict":null},"status":409,"body":{"error":"stale_view"}}
REFRESH_OWNED={"status":200,"id":"wf-1-1700000000000","version":2}
QUOTA_EIGHT={"nextId":"wf-2-1700000000000","status":200,"items":5}
QUOTA_NINTH={"status":409,"body":{"error":"stale_view"}}
~~~

终态：缺身份均409、响应无viewId；随后第二份合法文档仍是wf-2，建至8份首文档可seek，真正第9份才使它过期；正常刷新同ID、version+1。S/routes.js:81只负责refresh协议缺身份；:85转字符串与store生成/查找的字符串键一致。S/snapshot.js:40仍允许GET初次加载的null身份，未为修refresh而破坏首载。

判：原跨文档失效及缺身份静默新建的功能缺陷已闭合。但GET带viewId的无消费者重建能力、测试专用最近头读取链不是此功能通过的前提，另列M2S8-01/03。

### 4.6 open事件净删除

反证：读取真实卡片和Masonry的注册事件、交互属性，检查是否仍存在无预览消费者的open链或假按钮外观。输出：

~~~text
OPEN_REMOVAL={"cardListeners":["reveal","ctx"],"masonryListeners":["ctx","reveal"],"role":null,"tabindex":null,"cursor":"auto"}
~~~

终态：当前链只有有效reveal/ctx；无open、伪button/tabindex或指针手型。W/WaterfallCard.vue:7及W/WaterfallMasonry.vue模板一致。判：已闭合，真实预览交互随M4消费者建立。

### 4.7 坏JSON回空删除

反证：从真实PUT入口输入空文本、普通文本、形似坏JSON的文本、合法数组及非法数值/对象，观察服务端实际持久值；同时独立检查UI读面和服务端读面，而不是只grep模态。输出：

~~~text
PREF_WRITE_CONTRACT={"accepted":[{"input":"","stored":"[]"},{"input":"not-json","stored":"[\"not-json\"]"},{"input":"[bad-json","stored":"[\"[bad-json\"]"},{"input":["touhou","hakurei_reimu"],"stored":"[\"touhou\",\"hakurei_reimu\"]"},{"input":[],"stored":"[]"}],"rejected":[{"input":3,"status":400},{"input":[3],"status":400},{"input":{},"status":400}],"uiBadJsonFallback":false,"serverBadJsonFallback":true}
DEAD_SERVER_FALLBACK={"badJson":[],"nonArray":[],"nonStringItems":["1"]}
~~~

终态：写面只会产生合法字符串数组JSON或拒绝请求；W/BlacklistModal.vue:83–92的坏JSON回空确已删除。可是S/prefs.js:95–103仍接受生产写面不可能输出的坏JSON/非数组并回空、把元素再次String化；S/repository.js:60–63也保留受控tags_json解析失败回空。后者由实际元数据写入探针复核，见§6与M2S8-02。

判：r6所指UI局部整改成立；按本次全量结构要求，不能将它扩大称为全链已闭合。服务端残留是本轮独立结构阻断，不以注入损坏数据库制造业务反例，也不要求为不存在的损坏路径增加测试。

## §5 五项最高要求整体判定

| 项 | 判定 | 依据与实际边界 |
| --- | --- | --- |
| 1 功能完整 | 不成立 | 25行均有落点、实跑、判定，12条partial明确后续归属，不要求本轮填G终态；附加黑名单/定位通过。但D019已交付旋转动作会使来源信息被裁掉、卡片动作条旋转，违反G-CAND-37的保留段及B05-R5；M2S8-04。因此不能以43例绿替代整段功能成立。 |
| 2 模块化 | 成立（限本次候选与范围） | W通过/api访问服务端，routes装配view/repository/纯函数，无服务端反向依赖Vue；S/snapshot.js、W/layout-model.js可独立在Node运行。本轮44例定向Node实跑及全仓node --test通过。钩子扩展名口径CODE_COUNT=0；两件超限JSON是数据而非代码绕过，见§6.4。未观察到为满足体积而新增纯搬运层。 |
| 3 禁止补丁套补丁 | 成立（存在的独立第4/5项缺陷不因此豁免） | 展示来源权威在S/view.js:23，前端displaySourceRow只取该来源行；黑名单导入权威在S/prefs.js:82；旋转角度权威在W/preview-model.js；格式导出只在模态copy；视觉常量由tokens.waterfall消费。当前未发现覆写链、后置迁移或两份有效业务算法。GET多余入口、坏值回空、last冗余状态分别按第4/5项阻断，不能借“规则本体只有一套”放行。 |
| 4 禁止给不存在的东西加判定 | 不成立 | GET带viewId重建无生产调用方；受控JSON读面重复验证生产写面已保证的事实并放不可达回退；最近全局头读取链仅为测试维持。分别M2S8-01/02/03。verify-readers PASS只说明其键扫描规则通过，不覆盖这些语义。 |
| 5 修改空间/同一事实单一表示 | 不成立 | Map插入顺序已表示最近建立/刷新文档，S/snapshot.js:19/:60另存last，仅供currentSnapshot→currentHead测试读取链，造成同一最近快照事实双写，M2S8-03。其余pageCount、页级身份、角度、wf视图提交未见第二权威；单一局部缺陷足以使本项不成立。 |

五项必须同时成立；本轮为1、4、5未成立。不得以第2/3项和gate通过补足这些缺陷。

## §6 结构面全量与视觉基线

### 6.1 依赖、身份与状态

当前真实链为web→/api→routes→view/服务/纯函数→repository→db；S/routes.js是域内装配点，未建立第二个services包装。W/layout-model.js与S/snapshot.js不依赖DOM；DOM测量留在Masonry，业务几何可独立测试。

viewId在三层各有职责，不应因为三处出现同一名称就一律判重复：routes区分HTTP首载/刷新协议、把HTTP身份转字符串；view将身份传给同一freeze编排，不自行查文档；snapshot唯一管理Map、文档存在性和版本。POST refresh的缺身份判据与store的“给定身份是否存在”不是等价重复。

当前需要删除的是额外GET重建入口，不是正常GET建文档或POST刷新所需的store能力。正常web首载的自造请求记录为：

~~~text
UI_GET_QUERIES=["","?anchorWorkId=1"]
~~~

W/waterfall-model.js:7的viewQuery只带strict等首载参数；分页pageQuery才使用viewId/version；W/WaterfallPage.vue:225在POST refresh携带所属文档。未找到GET带viewId的生产消费者。

wf唯一写入函数仍为src/web/shell/store.js:258的setWaterfallView；W/WaterfallPage.vue:149统一调用。items与pageCount是当前画面数据，未再保存一份“待清洗”视图。append直接拼本次合法页，未在追加后用Set清洗重复数据。

### 6.2 归属判据、恒假分支与回退

此前删掉的“已完成”分页守卫未回流；加载更多入口由模板pageCountKnown且page<pageCount决定，pendingPage处理真实在途重复点击。W/WaterfallPage.vue:174/:183/:189的ownerVersion是局部发起归属，成功/失败都阻挡跨视图旧分页，finally清pending。无新data版本、时间戳、队列或缓存状态。

refresh成功以服务载荷version与已提交版本比较（:232），失败以发起时ownerVersion比较（:237），事实来源不同；相关交错E/paging.spec.js:137、:178、:215均本轮实跑。不是两份同一判据。:217等注释没有再以不可达“相等＝幂等接收”为功能承诺。

applyView对销毁实例先退出，setWaterfallView仍唯一提交口。黑名单串行writes是该编辑面的请求顺序，不是第二份名单；catch只在fetch网络失败处，不在链尾复制。正常missing/null数据库字段不等同坏JSON，应保留真实缺失语义；M2S8-02只要求去除上游受控写面不可能产生的坏值修补。

### 6.3 最近快照读取面：实测消费者链

node D:/tmp/b05-sr8-structure.mjs对src/tests的JS及Vue脚本做成员读取AST扫描，输出：

~~~text
ACCESSOR_READS={"src":[{"file":"src/server/waterfall/view.js","line":67,"key":"currentSnapshot"}],"tests":[{"file":"tests/integration/waterfall/view.test.js","line":171,"key":"currentHead"},{"file":"tests/integration/waterfall/view.test.js","line":178,"key":"currentHead"}]}
TEST_ONLY_HEAD_CHAIN={"publicKeys":["freeze","seek","anchorByCurrent","currentSnapshot"],"latest":"wf-2-1","docAStillAlive":true,"docB":"wf-2-1"}
~~~

currentSnapshot唯一src读取者为currentHead；currentHead只由一条“失败刷新保留旧快照”的测试读取。A、B两文档都合法时，全局last只指B，既不是A的当前快照，也没有生产读取。Map本来已按最近建立/刷新重新插入；last再次保存同一事实。

不是“出现测试辅助就阻断”。这里不必要的全局最近头导致域工厂多出公开面和额外可变状态，且已有按文档seek可直接验证失败后旧快照仍能使用。M2S8-03的最小修法是回到该真实消费，不为保留旧测试观察方式继续保存另一套最近头。

### 6.4 20 KB、数据豁免与源码登记

原始Get-ChildItem输出确有两件大于20000B；不能写成裸命令零命中：

~~~text
D:\program files\tools\codeg-YDP\src\server\pinyin-table.json 266981
D:\program files\tools\codeg-YDP\src\server\tag-cn.json       388749
ALL_COUNT=2
CODE_COUNT=0
~~~

pre-commit的LIMIT仍20000；强制扩展名为.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html，代码口径0。钩子原话：

~~~text
Split by feature before committing. Do not compress or generate around this limit.
~~~

tag-cn.json是11790键纯外部标签译文映射，sources/SOURCE_RECORD.json:114已有数据来源登记；方案§8.9明确该数据豁免。文件SHA为d67f7126b3197c3579c7503ad0899bbd4356283601302957fda1c25bd916a4c7。未把可执行规则压缩或生成进JSON，没有绕过20KB代码阈值；“代码生成绕过体积限制”不成立。pinyin-table.json是既有数据，未借本轮改动扩大例外。

### 6.5 视觉构件逐项核对

唯一视觉基线仍为冻结原件L63 prepareStyle、L64 ydStyle、L66 customStyle；L65 knStyle不作基线。当前tokens.waterfall未把shell已有#1976D2默认色扩散到新瀑布流面。逐构件结论：

| 构件 | 原件与当前对应 | 结论 |
| --- | --- | --- |
| 多列/固有比例/列间距 | L64的按实际列宽计算固有比例；约8px按本工程已定口径消费cardGapPx。Masonry测真实网格宽度，手写几何及长图内滚动实跑。 | 通过；没有平均高度的第二条裁剪路径。 |
| 卡片底色与圆角 | L66 virtual-waterfall的gainsboro、4px；当前var(--wf-card-bg)、var(--wf-radius)。 | 当前未旋转外观计算值通过。 |
| 来源角标遮罩 | L66 .posts-image-type为rgba(0,0,0,.4)，.theme--light .posts-image-type为rgba(255,255,255,.4)；W/WaterfallCard.vue:77、:83消费相应令牌。 | 两主题遮罩值同源。原件该构件没有设文字色，当前继承主题文本色正确，不能把白字强设到该构件。 |
| 状态角标 | L66 bottom/left、padding 0 8px、14px白字、黑色半透明遮罩、右上4px。 | 当前同类构件与令牌对应；旋转后的容器归属另失败。 |
| 悬停动作条 | L66底部全宽、2px、黑遮罩、blur(10px)、hover显隐；当前同类CSS及Vuetify按钮。 | 未旋转时通过；旋转时随封面转动且被裁切，M2S8-04。 |
| 右键菜单 | 当前唯一v-menu；使用实际模板所需Vuetify构件注册。 | E/waterfall.spec.js:45真实前不可见→按坐标开→Esc关通过；无预注册闲置面。 |
| 黑名单chip | 原同类v-chip outlined，原件blacklist_combobox的chip间距4px；当前用v-chip，无另造chipBackground状态/无消费者令牌。 | E/blacklist.spec.js:19实际计算样式及交互通过。 |
| 旋转图标 | 原件L2469路径逐字比对为true，前景自适应两分支。 | 图标与前景通过；图像与覆盖层边界失败，不用图标同形掩盖。 |

U/single-representation.test.js:19只扫描字面色值，:31锁cardGapPx唯一出处。它不能发现“令牌取值正确但用错构件/语义”，也不能发现模板把覆盖层放入旋转容器；本次真实DOM反例已证明该盲区。登记观察，不另加一条与M2S8-04相同的阻断。

## §7 gate实跑原文

下列为本轮中断前亲跑日志；续接仅回读，未拿主控或一审输出代替。命令工作目录均为本仓库。

### 7.1 Node全量

命令：

~~~text
node --test
~~~

D:/tmp/b05-sr8-node.txt末段，exit 0：

~~~text
ℹ tests 938
ℹ suites 0
ℹ pass 937
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 17262.7978
~~~

本轮首跑即此结果；没有复现历史快照路径假红，也未出现sessions.test.js超时。默认发现范围可能扫描artifacts中的历史测试副本，会影响“该门禁究竟覆盖哪个树”的稳定性与失败归因，不能据此忽略真正src/tests失败。本轮保留完整原始日志，以明确的本域44例和当前指纹辅助定位；没有改测试发现配置或过滤一个真实失败后声称全绿。

补充定向命令：

~~~powershell
$tests = @(Get-ChildItem tests/unit/waterfall,tests/integration/waterfall -File -Filter '*.test.js' | Select-Object -ExpandProperty FullName)
node --test @tests
~~~

D:/tmp/b05-sr8-target.txt末段，exit 0：

~~~text
ℹ tests 44
ℹ suites 0
ℹ pass 44
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5639.7472
~~~

### 7.2 Playwright

命令：

~~~text
node node_modules\@playwright\test\cli.js test tests/e2e/waterfall --output=D:/tmp/b05-sr8pw
~~~

D:/tmp/b05-sr8-e2e.txt末行，exit 0：

~~~text
  43 passed (1.9m)
~~~

使用D:/tmp输出规避test-results ACL；未改playwright.config.js。webServer使用本轮独立临时R275_DATA_DIR和图库目录，未连接生产实例。环境为node可见PATH、本机直连；43例完成后Windows webServer清理等待，本席核实端口15199和日志中的PID 40300均为此次启动进程后，仅停止该自有服务，CLI正常exit 0。没有中断测试或借停止进程掩盖失败；1.9m包含清理等待。

### 7.3 四支校验器

命令与各自末行原文（均exit 0）：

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

原始日志为D:/tmp/b05-sr8-validator-1.txt至-4.txt。keys=863是本候选输出，不沿用更早keys=867的基线数字。键扫描PASS不检查全部函数公开面，也不能证明数据回退可达或最近快照状态必要；本席补做§6消费者/写面反证。

### 7.4 体积与指纹

命令：

~~~powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
~~~

结果见§6.4：ALL_COUNT=2，仅上述两份JSON；钩子扩展名口径CODE_COUNT=0。未改阈值，未压缩/生成绕过。

开审与收尾命令及原文：

~~~text
node D:/tmp/b05-fp.cjs
FILE=400 BYTES=26496
SHA=4a85a04f42a4188c09389ded76f24ed02df1e948a774621ae253e811fe607903
~~~

### 7.5 本席独立探针

~~~text
node D:/tmp/b05-sr8-probes.mjs
SR8_SEVEN_PROBES: completed (new structural findings printed separately)

node D:/tmp/b05-sr8-structure.mjs
SR8_STRUCTURE: completed

node D:/tmp/b05-tagrepro.mjs
~~~

前两项exit 0，关键原文在§3/4/6/8。译文复现exit 0，原始输出D:/tmp/b05-sr8-translation.txt。最初自造探针曾因从错误DOM节点读取Vue实例而报探针TypeError；已修正探针的观察节点后从头成功完成，最终依据为probes-final.txt，不把该探针自身错误算产品失败，也不以其未完成输出作结论。

## §8 新发现问题与观察项

### M2S8-01　GET带viewId重建分支无生产消费者（阻断）

位置：S/routes.js:49–55，特别是:53；S/view.js:48–52为共用编排，不是需整体删除的能力。

冲突：最高要求4“无调用方的公开面”“不为以后可能写回退”。这是方案已登记但M2没有生产消费者的GET能力；方案登记不能替代现实调用。

实测：本席真实两页签首载/返回请求为UI_GET_QUERIES=["","?anchorWorkId=1"]；web源码viewQuery不发送viewId，分页用/page，刷新用POST /refresh。为区分“只是多接收一个无害参数”和真实第二入口，直接调用GET带现有viewId：

~~~text
UNUSED_GET_REBUILD={"status":200,"sameId":true,"before":1,"after":2,"oldSeek":409}
~~~

该入口确实可重建原文档、递增版本并让旧seek409；不是注释或死参数。当前没有生产UI消费它。

最小修法边界：在现有GET路由收回带viewId重建的公开语义，保留GET首载新建文档、POST refresh带身份刷新和snapshot统一freeze。随之删除只为GET重建才可能失败的无用分支；不要在web增加一个纯为保住端点而存在的调用，不另加兼容路由。方案记录随实际入口调整即可，记录措辞本身不另计阻断。

### M2S8-02　服务端受控JSON读面保留不可达回空（阻断）

位置一：S/prefs.js:95–103，尤其:97–101；上游唯一校验/规范化为:45–53，真实PUT入口src/server/crawl/task-routes.js:55–64。

位置二：S/repository.js:58–64，尤其:60–63；真实写面src/server/platform/works/metadata.js:24、:29–32。两处同类残留合为一项，修法边界包含两处，未把其中一处隐去。

冲突：最高要求4“不对上层已保证的不变量重复校验”“不写不可达分支”。合法缺失值可以无标签/空名单；受控写入所不可能产生的坏序列化值不能继续被读面修成成功空值。本报告不以外部手改DB或未来可能损坏作可达依据。

实测一：§4.7的PREF_WRITE_CONTRACT证明合法写面总是落合法数组JSON、非法类型400；随后对当前公开parseBlacklistPref的读探针：

~~~text
DEAD_SERVER_FALLBACK={"badJson":[],"nonArray":[],"nonStringItems":["1"]}
~~~

坏JSON/nonArray成功回空、元素被再次转成字符串确实仍在，但这些输入不可能经当前受控写面落库。

实测二：用实际createMetadata/priority和临时真实DB调用合法标签访问写入，再经实际瀑布流读面观察：

~~~text
TAG_WRITER_CONTRACT={"examples":[{"tags":["touhou"],"stored":"[\"touhou\"]","actual":["touhou"]},{"tags":[],"stored":"[]","actual":[]},{"tags":["[bad-json"],"stored":"[\"[bad-json\"]","actual":["[bad-json"]}],"writerUsesJSONstringify":true,"readerBadJsonFallback":true}
~~~

形似坏JSON的标签文本也只会成为合法JSON字符串元素，不能触发JSON.parse失败。writer JSON.stringify与reader catch的源码证据相互对应。此处没有声称“程序已经真的产生坏DB”；阻断恰在为不存在的生产输入设成功回退。

最小修法边界：回到现有两个读取职责，保留真实缺失值语义，直接读取上游保证的JSON；删除不可达解析异常回空、非数组回空及重复元素类型修补。不要新增数据迁移、修复器、第二验证层或人为坏DB容错测试来保留该分支。若声明有真实额外写者，应先给出现有生产调用和可运行输入，不得靠“以后可能”扩边。

### M2S8-03　测试专用最近快照链维持第二份状态（阻断）

位置：S/snapshot.js:18–19、:57–60、:90–94；S/view.js:66–78；唯一最终读取在I/view.test.js:171、:178。

冲突：最高要求4及5。Map插入顺序已经表示最近建立/刷新，last再次保存该事实；currentSnapshot/currentHead公开面只服务旧全局头测试，不属于当前按浏览文档的真实消费。问题不是函数名、注释或测试可否调用领域对象，而是为不需要的全局“最近头”维持额外状态和读取链。

实测：§6.3的ACCESSOR_READS明确生产最终读者为0；TEST_ONLY_HEAD_CHAIN证明两文档同时存活时该链只读全局最后一个，A仍合法但currentHead转向B。此观察不是任何页签所需要的身份事实。S/snapshot.js的Map在每次freeze已经delete/set重排，last=同一snapshot另写一次。

最小修法边界：删除无生产需求的currentHead→currentSnapshot→last链；把现有失败刷新保留旧快照的测试改为通过已存在的文档身份和seek验证旧页仍可用。保留原子freeze与多文档Map；不要另建测试专用导出、最近头缓存、数组或衍生可变清单。此项不是要求增加业务功能。

### M2S8-04　真实旋转把覆盖层一起旋转并裁掉来源信息（阻断）

位置：W/WaterfallCard.vue:8–12封面容器边界，:36对封面transform，:56卡片overflow:hidden；来源/状态/动作实际上都嵌在封面里。

冲突：最高要求1；G-CAND-37（seq32）的既有可靠来源信息保留段；REQ-D019-1在artifacts/requirements/R275-GRILL-D019.md:22及:69要求图片实时旋转；B05-R5本批出口与冻结原件L66卡片覆盖层、L9865图片和覆盖层同级的浏览结构。不以“D019只点名图片”排除同一动作对既有信息的破坏。

实测：真实点击首张宽图卡片旋转按钮，不调内部rotate函数；量实际DOM和卡片裁剪交集，前后原文：

~~~text
ROTATE_OVERLAY_BEFORE={"coverChildren":["posts-image-type","posts-image-wh","posts-image-actions"],"cardChildren":["post-image-v"],"transform":"none","card":{"width":628,"height":471},"source":{"x":588.09375,"y":0,"width":39.90625,"height":22,"visibleArea":877.9375},"actions":{"x":0,"y":442.5,"width":628,"height":28.5,"visibleArea":17898}}
ROTATE_OVERLAY_AFTER={"coverChildren":["posts-image-type","posts-image-wh","posts-image-actions"],"cardChildren":["post-image-v"],"transform":"matrix(0, 1, -1, 0, 0, 0)","card":{"width":628,"height":471},"source":{"x":527.5,"y":509.59375,"width":22,"height":39.90625,"visibleArea":0},"actions":{"x":78.5,"y":-78.5,"width":28.5,"height":628,"visibleArea":13423.5}}
~~~

来源角标旋转前可见面积877.9375，旋转后0；横向628×28.5动作条变为竖向28.5×628，并被卡片裁剪。D:/tmp/b05-sr8-rotation.png已目视复核，其他未旋转卡片仍有正常来源标记。测试只断言封面transform、按钮存在，不能排除此反例。

最小修法边界：只在现有WaterfallCard模板恢复封面与来源/状态/动作的实际功能边界，正确结束封面容器，覆盖层仍相对卡片定位，transform只作用图像/封面占位本体。无需新文件、新层或第二套标记；禁止用覆盖层反向旋转或重复角标补丁抵消错误嵌套。补充针对真实点击后覆盖层位置/可见性的必要验收，不镜像实现公式。

### 观察项（不占阻断数）

| 编号 | 位置与事实 | 非阻断理由/边界 |
| --- | --- | --- |
| O8-01 | U/single-representation.test.js:19、:31只锁字面颜色及gap出处，不能发现令牌语义错配、模板层级错误。 | 现存测试的覆盖盲区，不单独当功能缺陷；实际旋转问题已用M2S8-04计数一次。 |
| O8-02 | E/rotate-download.spec.js中前后锚点辅助读取存在对未await的json结果取.value，可能两边均undefined。 | 这条辅助断言不能证明锚点不变；本轮真实旋转/页级角度证据仍成立，没有独立实测锚点回归，不以测试写法另加阻断。 |
| O8-03 | account-buttons-visual.spec.js两条深色fixme的旧list触发面随模式退役而缺失。 | 接受按M3活跃页面/主题承载补验，条件是不得把它们记成当前已通过的深色视觉验收，不得恢复废弃list只为旧测试。M2当前构件主题遮罩已另有实值证据；本轮未检出这两条对应的独立当前功能反例。 |
| O8-04 | D:/tmp/b05-sr8-translation.txt异常行同时打印“抛出=true”与括号“catch吞掉”等解释。 | 以探针实际抛出值和映射为空为准，不照抄矛盾解释成四态UI通过；临时复现说明不构成产品运行缺陷。 |
| O8-05 | 施工自判表有旧函数名/定位描述与现树不完全对应，且本轮seq32与其in判断不同。 | 记录差异不单独计阻断；真正可运行的不符合已列M2S8-04，主控后续按实际报告更新记录，不能反向据旧锚点改产品。 |
| O8-06 | 严格/宽松谓词映射仍在方案§18-1未决；view.js:5明确仅持久化恢复。 | 本次验恢复请求与按钮事实，不擅自扩成新的筛选算法验收或增加未锁定谓词。未来映射需按原件裁定处理。 |
| O8-07 | 默认node --test可能发现artifacts历史快照，Windows webServer收尾需处理自有进程。 | 本轮938/937/0/1和43 passed均为实际完成结果；未复现假红。影响复现环境/归因说明，不作为当前src/tests功能缺陷，也不授权过滤真实失败。 |

观察项与四个阻断分列，未用措辞、散文归属、单纯文档不一致增加阻断数。

## §9 自检与结论

- 25行齐全，seq集合为2、5、6、14、15、17、18、19、20、21、22、24、25、32、36、38、41、42、43、47、48、51、57、75、1040；12 in／12 partial／1 out，partial逐条写明缺段与去向。
- 附加D019旋转、seq4黑名单、seq24真实定位、seq41四态/展示位缺席分别核验；未把未来M4展示、B06下载、M3完整位置恢复记成已交付。
- r6七项均有本席自造反证、实际输出与判定；UI坏JSON整改不被误写成服务端全链已无兜底。
- 依赖方向、纯函数独立测试、代码体积、零消费者、不可达回退、单一状态均单独核验，没有用gate绿替代结构判断。
- node --test、43例E2E、四校验器及体积均已亲跑，日志保留在D:/tmp；本次续接没有重复这些实跑。开审与收尾指纹一致。
- 本轮只写本新报告；产品、测试、方案、账目和既有报告无人工修改。临时探针/数据/输出均在D:/tmp；未commit、checkout或stash，未改playwright.config.js或20KB阈值。
- 阻断共4项：M2S8-01、M2S8-02、M2S8-03为独立结构问题；M2S8-04为真实旋转功能/浏览基线问题。seq32与附加交付共享M2S8-04，不重复计数。观察项不占阻断数。

结论：本候选未达到“五项同时成立、可交记账”，本轮全量二审FAIL/4。全量PASS才构成M2收口前提；本报告既不宣布收口，也不执行G行终态或记账回填。整改须按上述最小职责边界完成并按AGENTS.md §5续接增量/全量审核；记账回填由主控在全量PASS后组织。

FAIL/4
