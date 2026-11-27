SECOND_REVIEW_FULL: FAIL/1

# B05 施工 M2 · 二审全量 r10

## §1 全量资格与候选指纹

本轮承接本席r8全量FAIL/4、整改r11、一审r13 PASS/0及本席增量r9 PASS/0，依AGENTS.md §5补做全量。审核覆盖方案§9 M2全部25个seq和派单附加交付；本轮重新读取原件、检查生产链并亲跑，不用前轮结论代替本轮证据。不填G行终态，不改方案、账目或既有报告。

开审亲跑node D:/tmp/b05-fp.cjs：

~~~text
FILE=400 BYTES=26496
SHA=7545990fe4da4245bbb28deedf0710bc8d6b9c3b42e6b24e3de8edd17bbab6d5
~~~

与派单一致。BYTES为指纹清单文本长度，不是源文件总字节。收尾指纹一致，审核期间400件逐文件哈希变化0，原文见§7。

证据缩写：W＝src/web/waterfall/；S＝src/server/waterfall/；E＝tests/e2e/waterfall/；U＝tests/unit/waterfall/；I＝tests/integration/waterfall/。本轮持久证据目录为artifacts/B05/evidence/m2-second-review-r10/，临时脚本/数据/输出仅落D:/tmp。

本报告按派单分段落盘，现已完成各段；首行与§9为最终判定。

## §2 25行逐行判定

原件位置为_intake/extracted/R275_D018/02_现行规则原件_已修正/。义务表和施工方案只作范围/验法索引；结论回原件义务段与本轮实跑。表内in必须有本轮运行证据；partial列出尚缺段及后续归属，不计成in；out用于本批已声明交付段的实测不符合。

本轮直接从原件按ID重读25条，提取原文见evidence/m2-second-review-r10/originals.json。前24条在G_CURRENT_EFFECTIVE_CLEAN.json，seq1040在GENERAL_LOCKED.json的G13；ledger只用于定位。下列E用例全部由本轮44例Playwright实跑覆盖，U/I用例由本轮Node全量及44例瀑布流定向实跑覆盖。

| seq | 原件义务段摘要 | 落点（文件:行） | 我的实跑 | 判 |
| --- | --- | --- | --- | --- |
| 2 | G-CAND-02：详情作品ID/有效标签直达对应原站，不增内部搜索，不造额外展示字段，不改身份绑定。 | W/external-links.js:13、:19；W/WaterfallCard.vue:46；S/view.js:23。 | E/waterfall.spec.js:45「2 无新增搜索模块」实际window.open、右键前不存在/按坐标打开/Esc关闭；U/external-links.test.js:7「2 来源作品页直达」。 | partial：卡片来源外链与禁项成立；详情ID/标签原站链接缺真实展示承载，@B05/M4。 |
| 5 | G-CAND-05：无多图URL列表复制/导出、无普通瀑布流批量下载；保留合法单图操作、来源外链及管理备份。 | W/CardActions.vue:1；W/CardContextMenu.vue:1；W/external-links.js:19。 | E/waterfall.spec.js:100「5 无多图URL导出」及:45来源外链；当前没有无执行链下载假按钮。 | partial：负向与当前外链通过；单图下载/原图执行链@B06，详情标签等外链@B05/M4；管理备份不因本批取消，未当作本批新增完成。 |
| 6 | G-CAND-06：无作品标签专用文本导出；保留有效标签获取/更新/展示/外链、名单复制导入导出、普通选词与管理备份边界。 | S/prefs.js:45、:82；W/BlacklistModal.vue:138；src/server/platform/works/metadata.js:40。 | E/waterfall.spec.js:105「6 无标签文本导出」；E/blacklist.spec.js:19名单剪贴板实跑；TAG_ROUNDTRIP真实写入/读取。 | partial：名单和数据链成立；标签展示/详情标签链接与展示后的普通选词@B05/M4，不能以名单文本复制冒充标签展示交付。 |
| 14 | G-CAND-18：不新增本地收藏/星标与收藏集中浏览。 | W/WaterfallPage.vue:1及卡片/菜单模板。 | E/waterfall.spec.js:114「14 无收藏星标」，真实页面/控件/标识三面缺席。 | in。 |
| 15 | G-CAND-20：无独立随机浏览入口，不把禁项扩大到正常内部算法。 | W/WaterfallPage.vue:1；S/view.js:19。 | E/waterfall.spec.js:119「15 无随机入口」；I/view.test.js:99「667 生产调用链」。 | in。 |
| 17 | G-CAND-22：无构图/宽高比筛选；正常比例布局及既定筛选保留。 | W/layout-model.js:29；W/WaterfallMasonry.vue:69、:103。 | E/waterfall.spec.js:124「17 无构图筛选」；U/layout-model.test.js:10；本轮RATIO_3/RATIO_2六组实测误差0。 | in。 |
| 18 | G-CAND-23：无日期区间筛选，不取消真实发布时间排序及既定时间机制。 | S/view.js:26；S/sort-key.js:55。 | E/waterfall.spec.js:129「18 无时间区间筛选」；U/sort-key.test.js:76「667 全局旧到新PYD稳定ID」；I/view.test.js:99。 | in。 |
| 19 | G-CAND-24：无文件格式浏览筛选；不改原格式下载与当前浏览。 | W/WaterfallPage.vue:1；S/view.js:19，未增格式谓词。 | E/waterfall.spec.js:137「19 无格式筛选」；本轮当前页面与分页实跑。 | in：本批禁项成立、未改下载；不据此宣布@B06原格式下载已验收。 |
| 20 | G-CAND-25：无原图大小区间筛选，保留正常浏览/下载/格式规则。 | W/WaterfallPage.vue:1；S/view.js:19。 | E/waterfall.spec.js:142「20 无大小筛选」；本轮浏览、排序、分页实跑。 | in：否定性义务成立，不把未改下载段算成新增实现。 |
| 21 | G-CAND-26：无分辨率门槛筛选，保留GM-089准入与GM-115比例。 | S/routes.js:34取gates.releaseSet；W/layout-model.js:29。 | E/waterfall.spec.js:147「21 无分辨率筛选」；比例单测及800×16000长图实测通过。 | in。 |
| 22 | G-CAND-27：无来源评分筛选，不改现有元数据/排序，不向原站互动。 | S/view.js:19、:26；W/WaterfallPage.vue:1。 | E/waterfall.spec.js:152「22 无评分筛选」；I/view.test.js:99；当前操作未建立评分/远端互动端点。 | in。 |
| 24 | G-CAND-29：保留GM-114 Explorer定位已下载原文件，不新造FS。 | W/WaterfallPage.vue:250；S/routes.js:88；S/repository.js:100；S/reveal.js:8。 | E/waterfall.spec.js:195真实按钮→端点；E/paging.spec.js:97真实p0/p1两文件各取自身；I/routes.test.js:46「696 资源管理器定位」。 | in：OS启动使用既有spawn注入缝，未声称审核机真的打开Explorer；页级匹配无首文件兜底。 |
| 25 | G-CAND-30：无独立EXIF查看器，不修改原元数据/预览。 | W/WaterfallPage.vue:1；W/CardContextMenu.vue:1。 | E/waterfall.spec.js:157「25 无EXIF模块」；真实元数据往返未新增EXIF公开面。 | in：禁项及未修改边界成立，不当作预览本体验收。 |
| 32 | G-CAND-37：无来源URL一键复制；既有来源外链/可靠身份/来源信息保持。 | W/external-links.js:19；W/WaterfallCard.vue:10–13、:38。 | E/waterfall.spec.js:162「32 无来源URL复制」；E/rotate-download.spec.js:106；本轮ROTATION_BEFORE/AFTER来源面积均877.9375、动作坐标不变。 | in：本轮实际旋转后来源信息仍在，非只验禁复制按钮缺席。 |
| 36 | G-CAND-41：无Windows默认外部图片程序快捷打开；保留内置预览及Explorer。 | W/CardContextMenu.vue:1；W/WaterfallPage.vue:250；S/reveal.js:8。 | E/waterfall.spec.js:171「36 无外部程序打开」及:195定位；E/paging.spec.js:97。 | partial：禁项与定位成立；GM-035～039内置预览@B05/M4。 |
| 38 | G-CAND-43：无真实本地路径一键复制；保留定位且来源URL复制仍不开放。 | W/CardContextMenu.vue:1；S/repository.js:100。 | E/waterfall.spec.js:180「38 无路径复制」、:162无来源URL复制、:195定位；多页定位例。 | in。 |
| 41 | G-CAND-46：先实跑旧译文行为；最终真实标签/成功/失败/选文不跳变四态，不凭空造标题字段。 | src/server/tag-cn.json；sources/SOURCE_RECORD.json:114；S/routes.js:7；当前无标签译文UI/端点。 | 本轮node D:/tmp/b05-tagrepro.mjs：zh_CN取1次11790键、缓存再用不取数；E/tag-display.spec.js:23「41 保留原文」是缺席反证；TAG_ROUNDTRIP有真实标签。 | partial：数据、来源登记与旧函数复现成立；真实标签展示/翻译模块/端点及四态浏览器验收@B05/M4。异常复现不冒充本工程失败态。 |
| 42 | G-CAND-47：无用户手动低资源模式；保留正常优化、虚拟瀑布流与安全恢复。 | W/WaterfallMasonry.vue:74；W/layout-model.js:43；W/WaterfallPage.vue:167、:216。 | E/waterfall.spec.js:185「42 无低资源模式」；U/layout-model.test.js:39手写几何；E/paging.spec.js:69滚入长图、:46失败保留旧页、:137/:178旧响应、:215乱序刷新。 | in。 |
| 43 | G-CAND-48：无PID内部独立多页连续模式；每页一卡，预览按当前流顺序导航。 | S/repository.js:64；W/waterfall-model.js:42；W/preview-model.js:16。 | E/preview.spec.js:33「43 无独立多页模式」；I/view.test.js:69；U/waterfall-model.test.js:17；E/rotate-download.spec.js:63页级角度。 | partial：每页卡片与禁项成立；真实预览导航@B05/M4（seq692）。 |
| 47 | G-CAND-52：无独立最近浏览历史；保留重启位置、关闭预览返回与DPY，不用收藏替代。 | W/WaterfallPage.vue:92、:154；S/prefs.js:54。 | E/waterfall.spec.js:190「47 无最近浏览历史」；I/prefs-restart.test.js:55；本轮真实重启/锚点实跑。 | partial：当前锚点与禁项成立；关闭预览返回@B05/M4，完整F5恢复@B05/M3（seq663），DPY@B05/M5。 |
| 48 | G-CAND-53：无静态自动播放；保留当前流手动前后，不恢复随机/PID局部/动态作品。 | W/WaterfallPage.vue:1及菜单；预览导航尚无承载。 | E/preview.spec.js:45「48 无自动轮播」；I/view.test.js:99全局顺序。 | partial：禁项成立；真实手动前后导航@B05/M4（seq692）。 |
| 51 | G-CAND-56：无自定义纠错词典；中文标签翻译最终必须实际可用，不能只交源文件，不造标题/简介。 | src/server/tag-cn.json；S/routes.js:7；未知偏好键由crawl/task-routes拒绝。 | E/tag-display.spec.js:46「51 无纠错词典」含未知键404；本轮译文函数真实键touhou/东方、hakurei_reimu/博丽灵梦。 | partial：禁项与映射复现成立；可用真实标签译文UI及验收随seq41@B05/M4，未把仅原文/词典存在算in。 |
| 57 | G-CAND-62：无预览像素/位图剪贴板专用功能；保留大图/高清预览及定位，专用URL/路径复制仍禁。 | W/CardContextMenu.vue:1；W/WaterfallPage.vue:250。 | E/preview.spec.js:56「57 无图像复制」；E/waterfall.spec.js:162、:180、:195。 | partial：禁项与定位成立；GM-035/036大图/高清预览@B05/M4。 |
| 75 | G-CAND-81：保留位置与关闭预览返回；重启不重开未关闭预览，无历史/轮播替代。 | W/WaterfallPage.vue:92、:154；S/prefs.js:54；当前无预览恢复状态。 | E/preview.spec.js:64「75 重启不恢复未关闭预览」及I/prefs-restart.test.js:55；本轮ANCHOR_ACTUAL是真实字符串。 | partial：缺席/锚点成立；预览关闭与重启生命周期@B05/M4（seq700），相关F5完整位置恢复@B05/M3（seq663）；没打开过预览的重载不算完整验收。 |
| 1040 | GENERAL_LOCKED G13：沿旧实际标签展示位置，不新增标签卡片区；有效标签Y>D>P单源及抓取更新保留。 | src/server/platform/works/metadata.js:40；S/view.js:23；当前无标签卡片区。 | E/tag-display.spec.js:67「1040 标签展示位」载荷有标签但无自造展示位；本轮真实metadata写入/GET往返。 | partial：单源数据链与缺席成立；旧详情标签位置及更新后的展示消费@B05/M4。 |

本轮独立合计：25＝13 in／12 partial／0 out。各partial均区分本批已实跑段与后续缺段；没有拿负向枚举证明不存在的预览/译文正向实体。未填写勾选表终态。

附加交付登记：REQ-D019-1断言7前半由E/rotate-download.spec.js四例及本席真实几何/角度探针覆盖；seq4由E/blacklist.spec.js三例和本席串行交错覆盖；seq24定位证据见该行；seq41译文四态/标签位以本轮缺席反证登记。下载执行、真实封面图像明暗输入及详情译文实体分别随@B06/@B05/M4，不扩大本轮交付。

B05-R5为本M出口：本轮比例、8px、4px、底色/遮罩、hover/右键及旋转后覆盖层实际保留均已测。B05-R3展示本体按现行M4归属，M2没有tag-cn.js或中文端点的生产声明；不能以“只留原文”宣告四态完成。

## §3 r8四项全量重判

本轮重新执行本席探针，而非引用r9绿态。命令node D:/tmp/b05-sr10-four.mjs，exit0、末行SR10_FOUR_CLOSURES: PASS/4；持久副本为本轮证据four.mjs/four.txt。

### 3.1 GET重建分支

自造反证：首载后向GET传旧viewId，检查是否错误重建原文档；再以POST作同身份刷新正对照，并查旧版本seek和ghost身份。

~~~text
GET_WITH_OLD_ID={"asked":"wf-1-1700000000000","status":200,"viewId":"wf-2-1700000000000","version":1,"oldStillSeekable":true}
POST_REFRESH={"status":200,"viewId":"wf-1-1700000000000","version":2,"oldSeek":409,"newSeek":200,"secondPage":5}
GET_GHOST_IGNORED={"status":200,"viewId":"wf-3-1700000000000","version":1}
POST_BAD_ID={"input":{},"status":409,"body":{"error":"stale_view"}}
POST_BAD_ID={"input":{"strict":null},"status":409,"body":{"error":"stale_view"}}
POST_BAD_ID={"input":{"viewId":"wf-ghost"},"status":409,"body":{"error":"stale_view"}}
~~~

终态：GET忽略该参数、建立新ID/v1，不动旧文档；合法POST同ID/v+1，旧版本409，新版本末页200/5张。S/routes.js:48–52不读viewId，无GET专用409；POST:76拒缺身份，:80传字符串身份；S/view.js只转交，S/snapshot.js:39–43唯一执行文档查找与新建/替换。ghost GET旧409断言删除与契约一致，POST ghost/缺身份拒绝仍有真实覆盖。

判：原M2S8-01已闭合。

### 3.2 服务端坏JSON回空

自造反证：合法PUT输入形似坏JSON的字符串及合法数组，经真实GET读取；用实际metadata最高源写者写标签，再经真实瀑布流读取；直接调用既有parseBlacklistPref的坏串反证，不手改DB制造产品输入。

~~~text
BLACKLIST_ROUNDTRIP={"accepted":[{"input":"","stored":"[]","read":[]},{"input":"[bad-json","stored":"[\"[bad-json\"]","read":["[bad-json"]},{"input":["touhou","[bad-json"],"stored":"[\"touhou\",\"[bad-json\"]","read":["touhou","[bad-json"]},{"input":[],"stored":"[]","read":[]}],"rejected":[{"input":3,"status":400},{"input":[3],"status":400},{"input":{},"status":400}],"badJsonThrows":"SyntaxError","missingNull":[],"missingUndefined":[]}
TAG_ROUNDTRIP=[{"tags":["touhou"],"stored":"[\"touhou\"]","actual":["touhou"],"status":200},{"tags":[],"stored":"[]","actual":[],"status":200},{"tags":["[bad-json","touhou"],"stored":"[\"[bad-json\",\"touhou\"]","actual":["[bad-json","touhou"],"status":200}]
~~~

终态：合法字符串标签原样往返；坏JSON函数输入抛SyntaxError，null/undefined缺失仍为空。S/prefs.js:97–100没有catch、非数组回空或元素String修补，S/repository.js:58–61也无catch。真实写点仍只有crawl/ui-prefs.js:12与platform/works/metadata.js:29，序列化分别在prefs:45–53、metadata:24。通过现有合法写面造不出坏序列化JSON；外部改库/DB损坏属于运维面，不要求增加兼容迁移/修复器。

判：原M2S8-02两处服务端读面已闭合。此判定不自动证明其他消费者已无同类回退，另见§6、§8。

### 3.3 第二份最近快照状态

自造反证：用真实领域装配创建v2，令既有repository依赖在刷新装配时抛错，随后以v2身份/版本seek并逐成员比较；检查当前工厂返回面。

~~~text
FAILED_REFRESH_SEEK={"viewKeys":["buildView","seekPage","locateRevealTarget"],"storeKeys":["freeze","seek","anchorByCurrent"],"version":2,"ok":true,"before":[1,2],"after":[1,2]}
~~~

S/snapshot.js已无last/currentSnapshot，S/view.js无currentHead，src/tests相关名称0命中。I/view.test.js:170–179仍要求装配错误抛出、旧文档seek成功且成员序列一致；没有以删掉测试换绿。原最近头 getter只比字段，现断言还实际读到原成员，未弱化。Map是唯一快照持有者，无别名替身。

判：原M2S8-03已闭合。

### 3.4 旋转覆盖层

自造反证：真实浏览器、628×471卡片，点击实际旋转按钮；量卡片裁剪交集及来源/动作条相对卡片的位置，不只读transform字符串。

~~~text
ROTATION_BEFORE={"cardChildren":["post-image-v","posts-image-type","posts-image-wh","posts-image-actions"],"coverChildren":0,"coverTransform":"none","cardTransform":"none","sourceTransform":"none","actionsTransform":"none","card":{"width":628,"height":471},"source":{"x":588.09375,"y":0,"width":39.90625,"height":22,"visibleArea":877.9375},"actions":{"x":0,"y":442.5,"width":628,"height":28.5,"visibleArea":17898}}
ROTATION_AFTER={"cardChildren":["post-image-v","posts-image-type","posts-image-wh","posts-image-actions"],"coverChildren":0,"coverTransform":"matrix(0, 1, -1, 0, 0, 0)","cardTransform":"none","sourceTransform":"none","actionsTransform":"none","card":{"width":628,"height":471},"source":{"x":588.09375,"y":0,"width":39.90625,"height":22,"visibleArea":877.9375},"actions":{"x":0,"y":442.5,"width":628,"height":28.5,"visibleArea":17898}}
ANCHOR_ACTUAL={"before":"1","after":"1","beforeType":"string","afterType":"string","pageerror":[]}
~~~

终态：四同层子节点，封面无子节点，仅封面90°；来源面积877.9375→877.9375，动作条x/y/宽高/面积完全不变。W/WaterfallCard.vue:10正确结束封面容器，未加反向旋转、重复覆盖层或坐标补偿。E/rotate-download.spec.js原三例与新增覆盖层例均本轮通过；锚点两层await读取到真实字符串，不是undefined相等。暗底前景由U/waterfall-model.test.js真实分支测试；M2占位图不冒充B06真实图像明暗输入。

判：原M2S8-04已闭合。

## §4 r6七项回归

本轮另执行node D:/tmp/b05-sr10-regress.mjs，exit0，末行SR10_REGRESSION_PROBES: completed。该脚本复用本席自己编写的真实交错/测量方法，使用本轮新临时服务和新浏览器；没有引用旧输出充当新实跑。服务端JSON回归由本轮four探针补足。

| 项 | 本轮自造反证→终态 | 判 |
| --- | --- | --- |
| 比例跨度 | 800×600、600×900、800×16000在3列实宽416与2列实宽628下测实际卡高；分别312/624/8320与471/942/12560，六组误差0。E/paging.spec.js:69另真实滚入长图内部。 | 未回归。 |
| 销毁实例回写 | 持住旧首屏响应，真实导航离开/返回，提交新文档后释放旧响应；保持wf-2，随后加载更多200/46张、pending=null。 | 未回归。 |
| 黑名单串行 | 添加touhou后持住首PUT、立即删除；在途只发一条，终态写入顺序[touhou]再[]，持久值[]、chip0、12张恢复；E/blacklist.spec.js:126首PUT网络失败后第二PUT发出、保存foo/bar。 | 未回归。 |
| 启动恢复筛选 | 真正关闭服务/浏览器，用同一临时数据目录启动新进程/新浏览器；首屏前GET偏好，实际query=strict、活动按钮strict、40张。 | 未回归；不冒充未锁定的模式→谓词映射已完成。 |
| 文档作用域 | 两真实页签各建文档，A加载更多200/45；刷新A后B仍加载更多200/45，身份仍为B；refresh身份/旧版本见§3.1。 | 未回归。 |
| open净删除 | 实际card listeners为reveal/ctx，Masonry为ctx/reveal；封面role=null、tabindex=null、cursor=auto。无无消费者open链或假按钮外观。 | 未回归，真实预览消费者仍随M4。 |
| 坏JSON回空删除 | 本轮真实写入/读取含[bad-json字符串，合法标签不丢；服务端两catch/类型修补未回流，模态读面无坏JSON成功回空。 | 原服务端/模态整改未回归；不把新发现的快照消费端兜底混为旧改法回流。 |

关键交错原文：

~~~text
DESTROY_LATE={"oldId":"wf-1-1700000000000","newId":"wf-2-1700000000000","viewId":"wf-2-1700000000000","version":1,"page":1,"items":40,"pending":null,"error":"","strict":""}
DESTROY_MORE={"status":200,"viewId":"wf-2-1700000000000","version":1,"page":2,"items":46,"pending":null,"error":"","strict":""}
LIST_HELD={"puts":1,"chips":0}
LIST_FINAL={"writes":[["touhou"],[]],"stored":"[]","chips":0,"viewId":"wf-1-1700000000000","version":3,"page":1,"items":12,"pending":null,"error":"","strict":""}
RESTART_FRESH_PROCESS={"query":"strict","prefRequests":["GET"],"active":1,"viewId":"wf-1-1794797030039","version":1,"page":1,"items":40,"pending":null,"error":"","strict":"strict"}
OPEN_REMOVAL={"cardListeners":["reveal","ctx"],"masonryListeners":["ctx","reveal"],"role":null,"tabindex":null,"cursor":"auto"}
DOC_A_MORE={"status":200,"one":{"viewId":"wf-1-1700000000000","version":1,"page":1,"items":40,"pending":null,"error":"","strict":""},"two":{"viewId":"wf-2-1700000000000","version":1,"page":1,"items":40,"pending":null,"error":"","strict":""},"final":{"viewId":"wf-1-1700000000000","version":1,"page":2,"items":45,"pending":null,"error":"","strict":""}}
DOC_B_AFTER_A_REFRESH={"status":200,"final":{"viewId":"wf-2-1700000000000","version":1,"page":2,"items":45,"pending":null,"error":"","strict":""}}
UI_GET_QUERIES=["","?anchorWorkId=1"]
~~~

九件整改集中在GET入口、服务端读面、getter删除、卡片模板及对应断言，未动Page异步归属/黑名单串行/启动恢复/几何布局本体。该事实与本轮上述独立实跑一致，不以“文件没改”替代回归。

## §5 五项整体判定

| 最高要求 | 判 | 本轮依据 |
| --- | --- | --- |
| 1 功能完整 | 本M交付口径成立 | 25行逐条回原件、13 in/12 partial/0 out；partial的缺段与M3/M4/M5/B06归属均列出。卡片旋转、黑名单UI、真实定位、标签展示缺席与旧译文复现有本轮运行证据。没有要求本轮填G终态，也没有将尚无承载的正向功能记成in。 |
| 2 模块化 | 成立 | web通过/api访问routes；域编排→repository/纯函数，无服务端反向依赖Vue；layout/snapshot可脱离UI实跑。Node与44例域定向测试通过。钩子扩展名超限0，JSON数据例外不含可执行规则。 |
| 3 禁止补丁套补丁 | 成立 | 展示来源、有效来源行投影、黑名单导入、名单导出、旋转状态、排序、分页各有既有职责承载；无覆写链、兼容迁移或为四项修复新增旁路。覆盖层修的是模板边界，非反向抵消。新发现是读取/提交端多余修补，按第4项阻断，不据此虚构另一份有效业务算法。 |
| 4 禁止给不存在的东西加判定 | 不成立 | W/WaterfallPage.vue:143/:147给成功快照必填字段补[]/0，shell/store.js:260–262又把同一完整载荷修成null/0/第1页；唯一生产调用方与统一head写面均保证其类型/存在性，没有合法触发这些修补的载荷。见M2S10-01。不能用verify-readers绿掩盖此类输入回退。 |
| 5 修改空间/单一事实表示 | 成立（本轮已核事实） | 无last第二指针；Map是快照唯一持有者；角度以workId＋pageKey统一；wf仍只有setWaterfallView写入口，items不做追加后去重清洗；pageCount由快照出料，展示来源由server统一选择。第4项的读面多余修补仍须删，不能以状态只有一份而豁免。 |

因此五项尚未同时成立；本轮新发现1项结构阻断，与全部gate通过并不矛盾。

## §6 结构面全量

### 6.1 分层与单一权威

生产依赖为W组件/视图适配→/api→S/routes.js装配→view/repository及纯函数→db；未从web直接导入server业务。S/snapshot.js只依赖paging，W/layout-model.js不导入DOM；浏览器尺寸测量留在Masonry:103–113，列内实际累计几何/求交留在纯函数，未保留平均高度裁剪的第二路径。外链打开动作使用window是UI边界，纯href构造不发网络、不猜URL。

展示来源只由S/view.js:23调用既有priority事实确定；W/displaySourceRow:33挑该来源有效行，sourceIdDisplay与sourceWorkHref共用它，不在两个UI构件各写有效行谓词。来源失效/缺少originUrl是实际支持的缺失事实，允许不显示链接；不同于成功快照缺少必填字段。

黑名单拆分/去重只在S/prefs.js:82，模态传原始剪贴板文本；名单导出格式只在模态copy:138，没有服务端exportBlacklist副本。旋转角度只在preview-model.js:13的会话状态，卡片渲染键和角度键共用cardInstanceKey；没有第二份角度/页键拼接。视觉值统一消费tokens.waterfall。

### 6.2 viewId职责与异步归属

生产GET不传viewId，没有重建/GET 409支路。POST的routes:76只判协议身份必填，:80把HTTP身份规范为字符串；snapshot.freeze:40–43唯一判给定文档是否存在并决定新建/替换。view:48–52只是转发，没有再次查Map、再造身份或解释“没有ID就刷新最近文档”。协议入口判必填与store判身份存在是不同职责，不互相重复。/page按身份读取不是第三份新建规则。

snapshot.js:6和snapshot-scope.test.js头部仍有“GET与/page传身份”的过时文字，运行入口已清楚分离；只列记录观察，不把注释错字计成阻断。

Page.seekTo仅以局部ownerVersion处理旧成功/旧失败，pendingPage在finally释放；末页入口由模板消失，没有“已完成”死分支回流。refresh成功按载荷version比较，失败按发起时ownerVersion比较，分别消费真实交错；没有新增序号/时间戳/缓存。setWaterfallView仍为wf唯一写入函数，但其内部多余规范化并不因“唯一写者”而自动合理，见§8。

### 6.3 零消费者与verify-readers口径

本轮源码检索函数导出，未仅靠返回键工具。W的viewQuery/pageQuery/anchorWorkOf由Page消费；displaySourceRow由来源ID和外链共同消费；cardInstanceKey由Masonry/preview-model消费；adaptiveForeground由CardActions消费；sourceIdDisplay/statusBadge由Card消费；layout五个导出由Masonry消费；rotationOf/rotate90由Masonry/CardActions消费；外链两个函数有实际打开链。relativeLuminance私有。tagHref、loadTagCN/tagTextOf/tagTextsOf、中文端点、currentHead/currentSnapshot、virtualWindow、chipBackground及重复exportBlacklist均未重新建立。唯一tag-cn源码命中是M4归属注释，数据文件仍在。

本轮工具输出：

~~~text
扫描产出面 src .js 121 文件 / 消费面 src .js+.vue 172 文件 / tests .js 208 文件
产出键路径 861 条 / 唯一属性名 519 个
消费读点 src 8142 / tests 26260（按属性名全局计数，不归因对象）
判定：ZERO_READER 0 / TEST_ONLY 88 / 通过 773
PASS ZERO-READER keys=861
~~~

keys是返回对象字面量产出路径条数，不是唯一字段名，也不是函数导出数；主体返回与投影被扫描，内部选项对象不算。消费按属性名全局计数、不归因对象；TEST_ONLY仅登记。它不会检查setter内部是否对已保证的输入造回退。

本轮仓外复制原工具，仅替换ROOT/Babel导入定位并附加转储，原扫描规则不改。两个相关工厂当前只产出：

~~~text
createSnapshotStore.freeze
createSnapshotStore.seek
createSnapshotStore.anchorByCurrent
createWaterfallView.buildView
createWaterfallView.seekPage
createWaterfallView.locateRevealTarget
SR10_DELETED_KEYS_PRESENT=[]
~~~

863→861对应删掉两个旧getter返回键；当前six keys均有真实调用，本轮失败刷新经文档seek可用。工具自身不会报告一个已经删除的有读者键，所以同时核生产调用与返回面，未用“ZERO_READER=0”证明任何误删都不可能。

现有M1分页纯函数对G-CAND-121规定的“末页未确证”输入有独立单测；当前完整本地快照只产出确证=true。本轮没有把该单测当作M3未知态UI或受控读取流程已经验收，当前M2实跑只证明已确证快照。这是明确领域输入合同下的纯函数证据，不用于给缺字段成功HTTP载荷建立兼容语义；本轮未扩验M3页码控件。

### 6.4 视觉基线与体积

本轮重新读冻结原件L63/L64/L66，未用L65补丁作基线。L64按实际列宽计算固有比例；L66含动作按钮#c2e7ff/#001d35、边框#bbb等现用同类值。W没有扩散shell既有#1976D2默认色。

| 构件 | 本轮核查结果 |
| --- | --- |
| 网格/比例/间距 | 3/2列实际宽高误差0；列间距8、卡片圆角4与B05-R5计算样式通过；不以视口宽度漏掉内边距。 |
| 卡片底色 | gainsboro/#dcdcdc同源tokens；当前M2占位不被当成真实封面取色交付。 |
| 来源角标 | 原件.posts-image-type为rgba(0,0,0,.4)，light为rgba(255,255,255,.4)；原件该构件没设字色，当前继承主题文本色正确。两分支本轮E2E实值通过。 |
| 状态角标/动作条 | 原件0 8px/14px白字/黑遮罩及底部全宽动作条同类；hover前隐、hover显；本轮旋转后坐标/面积仍正确。 |
| 右键菜单 | 当前唯一v-menu，theme.js只注册实际模板组件；右键前不可见、按坐标开、Esc关本轮通过。 |
| 黑名单chip | 用既有v-chip outlined同形，无手造chip背景状态；真实增删、复制、导入及计算样式通过。 |
| 旋转图标/前景 | SVG d与冻结原件L2469逐字比对true；亮/暗前景纯函数测试通过，实际亮占位按钮色通过。 |

single-representation.test.js只锁字面颜色和gap唯一出处，不能发现令牌语义错配或模板嵌套。故本轮另外核原件构件语义和真实DOM，不以静态锁“绿”代替视觉对照。

体积原始检查有两份JSON数据：pinyin-table.json 266981B、tag-cn.json 388749B；钩子代码扩展名超限0。tag-cn为已登记纯译文数据及方案§8.9数据例外，没有生成业务代码藏进JSON绕过阈值。最大代码文件main.js 19923B，crawl/repository.js 19819B，I/view.test.js 19732B，当前未超限，不要求为假设中的下一改动现在拆分；后续新增须先按职责规划承载。

## §7 gate本轮亲跑原文

### 7.1 Node与定向领域测试

~~~text
node --test
EXIT=0
ℹ tests 938
ℹ suites 0
ℹ pass 937
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 18091.2394
~~~

首次运行日志也完整为938/937/0/1，duration17696.6634ms；续接消息后exec会话句柄失效，故保留first日志，再跑同命令取得明确exit0和独立退出码文件。没有历史快照失败或真实失败被重跑掩盖。默认Node发现范围可能扫到artifacts历史副本，会影响失败归因/复现稳定性；本轮未复现该噪声，不豁免src/tests失败。

~~~powershell
$tests=@(Get-ChildItem tests/unit/waterfall,tests/integration/waterfall -File -Filter '*.test.js' | Select-Object -ExpandProperty FullName)
node --test @tests
~~~

~~~text
TARGET_EXIT=0
ℹ tests 44
ℹ suites 0
ℹ pass 44
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7307.6059
~~~

### 7.2 Playwright

~~~text
node node_modules\@playwright\test\cli.js test tests/e2e/waterfall --output=D:/tmp/b05-sr10pw
EXIT=0
  44 passed (4.1m)
~~~

派单原命令亲跑，未改用npx代替。PATH含Windows node，TEMP/TMP及独立R275_DATA_DIR/图库均在D:/tmp，未连接生产数据。test-results ACL用指定输出目录规避；playwright.config.js未改。

44例均完成后Windows webServer收尾等待。核本次WebServer日志PID=21240与Get-Process启动时间2026-11-16 10:39:54后，仅停止该自有服务；runner随即打印汇总并exit0。未停正在执行的用例/worker，4.1m包含收尾等待。proof.js自动截图写到既有B03截图目录，是gate自动副作用，不是人工改旧报告；本轮不checkout/stash回滚它。

### 7.3 四校验器

~~~text
node tools/verify-batch-plan.mjs
EXIT=0
PASS V1–V7

node tools/verify-schedule.mjs
EXIT=0
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B05
EXIT=0
PASS BATCH-TABLE B05

node tools/verify-readers.mjs
EXIT=0
PASS ZERO-READER keys=861
~~~

### 7.4 体积、指纹与独立探针

~~~powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
~~~

~~~text
D:\program files\tools\codeg-YDP\src\server\pinyin-table.json 266981
D:\program files\tools\codeg-YDP\src\server\tag-cn.json 388749
ALL_COUNT=2
CODE_COUNT=0
~~~

CODE_COUNT是按.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html过滤后的超限件数，不将裸命令两件JSON写成零命中。钩子仍为：

~~~text
LIMIT=20000
Split by feature before committing. Do not compress or generate around this limit.
~~~

开审与收尾均：

~~~text
node D:/tmp/b05-fp.cjs
FILE=400 BYTES=26496
SHA=7545990fe4da4245bbb28deedf0710bc8d6b9c3b42e6b24e3de8edd17bbab6d5
~~~

逐文件比较的修正后结果：

~~~text
BEFORE_COUNT=400
AFTER_COUNT=400
MAP_COUNT=400
HASH_CHANGES_DURING_REVIEW=0
~~~

首次哈希比较脚本把整组数组作单一映射键，曾误计400；改为逐记录建表后为0，与同值指纹一致。该错误在核查脚本，不是候选文件发生400处变化。前后原清单均保留，修正未重写源文件。

~~~text
node D:/tmp/b05-sr10-four.mjs
FOUR_EXIT=0
SR10_FOUR_CLOSURES: PASS/4

node D:/tmp/b05-sr10-regress.mjs
REGRESS_EXIT=0
SR10_REGRESSION_PROBES: completed

node D:/tmp/b05-tagrepro.mjs
TAG_REPRO_EXIT=0

node D:/tmp/b05-sr10-contract.mjs
CONTRACT_EXIT=0
STRUCTURE_PROBE="completed"
~~~

本轮译文复现en不取数、zh_CN取1次11790键、二次读缓存不再fetch；hakurei_reimu/no_bra按下划线键可译。异常实值为抛出=true、映射={}，日志括号“catch吞掉”说明不作为结论，更未把它当本工程浏览器译文四态通过。真实消费缺段仍为§2的partial。

## §8 新发现问题

### M2S10-01　成功快照的消费/提交端仍为不存在的缺字段输入造回退（阻断）

位置：

- W/WaterfallPage.vue:143：const pageItems = payload.items ?? []。
- W/WaterfallPage.vue:147：this.pageCount = payload.pageCount ?? 0。
- src/web/shell/store.js:258–262：setWaterfallView将viewId再补null、version经Number(...) || 0、page再判整数/正数并补1。
- 保证输入的唯一生产链：S/snapshot.js:20–31的head统一出料；freeze:45–54建立字段；GET/POST/page成功均从该链返回；W/Page:149是setWaterfallView唯一生产调用。

冲突：最高要求4“不对上层已保证的不变量重复校验”“不为以后可能写回退”。这是本轮全量新暴露的既存结构残留，不是说整改r11改坏了这两文件，也不是四项旧阻断重新计数。

上游保证与消费者：

1. items始终为slicePage产出的数组，合法空结果也是[]；pageCount始终由pageCountOf生成，不是可缺省字段。
2. viewId由snapshot生成的文档身份为字符串；version是同文档递增整数；成功page由初始锚点/已解析目标生成正整数。失败不返回半个成功head。
3. 三种HTTP取数路径先检查response.ok；非2xx与JSON解析失败进入已存在的失败处理，不需要靠[]/0/1修成成功画面。
4. 生产搜索setWaterfallView仅命中Page:149及函数声明；没有“传部分字段重置”的生产调用。合法启动默认状态已在uiState初始化，不依赖成功提交函数修坏载荷。

本席反证命令：

~~~text
node D:/tmp/b05-sr10-contract.mjs
CONTRACT_EXIT=0
~~~

持久副本可在仓库根运行：

~~~text
node artifacts/B05/evidence/m2-second-review-r10/contract.mjs
~~~

真实空集合、正常首屏、刷新、分页均经真服务/真库观察，原文：

~~~text
REAL_SNAPSHOT_CONTRACT=[{"name":"empty","status":200,"items":0,"pageCount":1,"viewId":"wf-1-1700000000000","version":1,"page":1},{"name":"initial","status":200,"items":40,"pageCount":2,"viewId":"wf-2-1700000000000","version":1,"page":1},{"name":"refresh","status":200,"items":40,"pageCount":2,"viewId":"wf-2-1700000000000","version":2,"page":1},{"name":"page","status":200,"items":5,"pageCount":2,"viewId":"wf-2-1700000000000","version":2,"page":2}]
PAYLOAD_REPAIR_EXPRESSIONS=["payload.items ?? []","payload.pageCount ?? 0"]
SETTER_LEGAL={"viewId":"wf-2-1700000000000","version":2,"page":1}
SETTER_SYNTHETIC_INVALID_REPAIRED={"viewId":null,"version":0,"page":1}
~~~

最后一行是隔离Node进程里故意以{viewId:undefined, version:'bad', page:0}调用现有公开setter，证明这些修补确实存在；不声称当前生产服务能发出该坏载荷，也不把非法输入当功能缺陷。本项的阻断依据正是：闭合的成功载荷链已经保证字段，读端仍对无合法生产者的输入设“空数组/0/第1页”成功替代。真实空集合pageCount仍是1，不能以“空集合要兼容”解释缺字段补0；未提交前的初始化与成功提交也是不同职责。

为何阻断而非观察：这直接违反第4项，并会把本应由唯一载荷事实决定的提交变成另一次修补解释；不是措辞或文档问题。verify-readers只扫返回键/读点，不检查这种输入分支，所以其PASS不能否证本项。

最小修法边界：

- 只回到现有Page.applyView与store.setWaterfallView两个提交职责，按成功载荷直接映射items/pageCount及viewId/version/page；删除这些默认成功值与重复类型/范围修补。
- 保留uiState合法启动初值、真实可缺失的来源/元数据、网络/HTTP失败提示、销毁实例与ownerVersion归属判据；这些都有当前生产触发，不属于本问题。
- 不新增schema校验器、兼容适配层、重置入口或坏载荷修复器；不为了保住回退而新造消费者。不代写代码。

### 非阻断观察项（不占阻断数）

| 编号 | 位置/事实 | 判定边界 |
| --- | --- | --- |
| O10-01 | snapshot.js:6及snapshot-scope.test.js头部GET身份注释过时；方案仍有旧端点文字。 | 入口行为已以本轮反证证明；记录层问题，不按措辞/文档一致性阻断，不回改产品迁就旧锚点。 |
| O10-02 | main.js 19923B余77B；view.test.js 19732B余268B。 | 当前未超限，不为假设未来代码现在预拆；后续功能进入前按职责规划，不得超限后压缩或升阈值。 |
| O10-03 | single-representation只测颜色字面量/间距出处，不能识别令牌语义和DOM层级。 | 本轮已补原件构件对照与真实DOM几何；覆盖盲区不另计功能缺陷。 |
| O10-04 | 两条旧account-buttons深色fixme触发面随list退役而缺失。 | 按M3实际主题/活跃承载补验，不恢复废弃模式；本轮44 passed不代表这两条已验收。当前瀑布流两主题遮罩实值另已通过。 |
| O10-05 | 当前freeze总页数已确证；M1纯函数对G121明列的未知末页状态有隔离测试，M3未知态UI/按需流程尚不在当前交付。 | 不把纯函数受支持领域输入测试充作未知态端到端证据，也不因本轮没有该UI而替它补消费者。与M2S10-01无合法成功载荷支持的缺字段修补不同。 |
| O10-06 | 译文复现异常日志括号解释与“抛出=true”不一致，施工索引有旧函数名/行号。 | 采用实际抛出值与本轮源码落点，不将记录差异单列阻断；翻译UI仍partial。 |

## §9 自检与结论

自检：

- 按派单四段顺序持续落盘；25行齐全，集合为2、5、6、14、15、17、18、19、20、21、22、24、25、32、36、38、41、42、43、47、48、51、57、75、1040。
- 独立统计13 in／12 partial／0 out；每个partial写缺段与归属，未把负向枚举当正向实体证据。
- 附加旋转/黑名单/定位/译文四态与展示位缺席均已检查；B05-R5本轮实跑，B05-R3实体仍按M4归属。
- r8四项本轮独立反证均通过；r6七项回归通过；未借这些通过免查其他结构。
- Node 938/937/0/1、E2E 44 passed、四校验器及代码体积0均亲跑；原始输出及探针已新增保存。未改配置或过滤真实失败。
- 开审/收尾指纹一致，400件src/tests逐文件哈希变化0。人工仅写本新报告及本轮证据；临时文件均在D:/tmp；gate截图自动副作用已披露。
- 未改产品、测试、方案、账目、既有报告、冻结原件、playwright.config.js或20KB阈值；未commit/checkout/stash；未填G终态。

最终结论：SECOND_REVIEW_FULL: FAIL/1。功能交付表与旧项回归通过，仍有M2S10-01违反第4项，故“五项同时成立”尚未达成。观察项不占阻断数。

全量PASS才构成M2收口前提；本报告不宣布M2收口、不执行记账回填。整改需沿同会话按AGENTS.md §5续增量，再补全量；记账回填由主控在全量PASS后组织。

FAIL/1
