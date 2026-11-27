SECOND_REVIEW_INCREMENTAL: PASS/0

# B05 施工 M2 · 二审增量 r9

## §1 增量资格、改动面与指纹

基线为本席 artifacts/B05/m2-second-review-r8.md，首行 SECOND_REVIEW_FULL: FAIL/4，四项为 M2S8-01…04。整改 r11、一审增量 r13 PASS/0提供本次增量入口。本报告以r8原始反证和本轮独立实跑判闭合，不把施工方PASS 4/4或一审结论当作证据。

范围仅为四项闭合、整改新引入和既有PASS行为的连带回归。不重判25行，不判方案，不填G行终态。本轮以 stop-that-shit 技能的只读审核边界执行。

开审、收尾均亲跑 node D:/tmp/b05-fp.cjs，原文一致：

~~~text
FILE=400 BYTES=26496
SHA=7545990fe4da4245bbb28deedf0710bc8d6b9c3b42e6b24e3de8edd17bbab6d5
~~~

与派单一致。BYTES是指纹脚本生成的清单文本长度，不是源文件内容总量。

独立枚举 src/tests 中 mtime 晚于2026-11-16 09:00的文件，恰为九件：

| 文件 | 字节 | mtime |
| --- | ---: | --- |
| src/server/waterfall/routes.js | 5040 | 09:35:11 |
| src/server/waterfall/view.js | 3872 | 09:35:15 |
| src/server/waterfall/snapshot.js | 5269 | 09:35:22 |
| src/server/waterfall/prefs.js | 5419 | 09:35:27 |
| src/server/waterfall/repository.js | 5315 | 09:35:27 |
| src/web/waterfall/WaterfallCard.vue | 3868 | 09:37:40 |
| tests/integration/waterfall/snapshot-scope.test.js | 6981 | 09:35:56 |
| tests/integration/waterfall/view.test.js | 19732 | 09:35:56 |
| tests/e2e/waterfall/rotate-download.spec.js | 7963 | 09:36:57 |

九件均已自行打开核查。开审及收尾逐文件SHA256清单均为400件，比较结果：

~~~text
SOURCE_TEST_COUNT=400
HASH_CHANGES_DURING_REVIEW=0
~~~

mtime是改动范围线索，不当作字节防伪证明；候选身份由给定指纹及本轮开收尾指纹约束，审核期间源文件不变由逐文件哈希约束。当前工作树原本即有大量未提交/未跟踪内容，不把git HEAD冒充r8候选；本轮git status原文另存，未执行checkout、stash或commit。

本轮持久证据在 artifacts/B05/evidence/m2-second-review-r9/：probes.mjs/txt为本席独立探针及输出，structure.txt为源码检索/体积，readers-dump.mjs/txt为只在仓外仪器化的键统计，before.json/after.json为400件哈希清单，其余为gate原始日志和截图。所有临时脚本、临时实例数据及测试输出先落D:/tmp，再复制为本轮新证据；未覆盖既有报告或证据。

下文缩写：S＝src/server/waterfall/，W＝src/web/waterfall/，I＝tests/integration/waterfall/，E＝tests/e2e/waterfall/。

## §2 四条闭合：r8反证→本轮实跑→判

四条共用本席新探针，命令及完整输出：

~~~text
node D:/tmp/b05-sr9-probes.mjs
SR9_FOUR_CLOSURES: PASS/4
~~~

exit 0。持久副本可在仓库根运行：

~~~text
node artifacts/B05/evidence/m2-second-review-r9/probes.mjs
~~~

探针使用当前真实服务、临时真库、真实HTTP和Chrome按钮；未调用组件内部业务方法或给组件内部状态赋预期值。刷新失败的领域探针仅在既有repository依赖缝注入一次抛错，再通过既有seek观察旧文档，未新增生产导出。

### 2.1 M2S8-01：GET重建分支

r8反证原文：

~~~text
UNUSED_GET_REBUILD={"status":200,"sameId":true,"before":1,"after":2,"oldSeek":409}
~~~

本轮源码检索 rg -n 'viewId' src/server/waterfall/routes.js：

~~~text
58:        const viewId = query.get('viewId');
61:        if (viewId == null || !Number.isInteger(version) || !Number.isInteger(page)) {
64:        const result = view.seekPage({ viewId, version, page });
76:        if (body?.viewId == null) fail(409, 'stale_view');
80:          viewId: String(body.viewId),
~~~

这些命中只属于/page和POST /refresh。GET处理器S/routes.js:48–52为直接返回buildView的表达式，只传strict/anchorWorkId，不读viewId，也没有409分支。所谓“不接受viewId”是它不再具有重建语义，未知查询参数被忽略；不是新增一个拒绝该查询参数的校验。

S/view.js:48的默认viewId=null用于GET首载；:51只转交snapshot，不另解释文档存在性。生产buildView调用只有S/routes.js:49与:77，只有后者POST传viewId。S/snapshot.js:39–43在同一freeze里以existing统一决定新建/替换；没有第二份新建判据。seek中的身份查找是读侧文档定位，不是另一份建立规则。

本轮真实端点反证：

~~~text
GET_WITH_OLD_ID={"asked":"wf-1-1700000000000","status":200,"viewId":"wf-2-1700000000000","version":1,"oldStillSeekable":true}
POST_REFRESH={"status":200,"viewId":"wf-1-1700000000000","version":2,"oldSeek":409,"newSeek":200,"secondPage":5}
GET_GHOST_IGNORED={"status":200,"viewId":"wf-3-1700000000000","version":1}
POST_BAD_ID={"input":{},"status":409,"body":{"error":"stale_view"}}
POST_BAD_ID={"input":{"strict":null},"status":409,"body":{"error":"stale_view"}}
POST_BAD_ID={"input":{"viewId":"wf-ghost"},"status":409,"body":{"error":"stale_view"}}
~~~

带旧ID的GET得到新ID/v1，未刷新旧文档，原文档仍可seek；合法POST同ID/v+1，旧版本seek409，新版本末页200/5张。GET带ghost也只是新建；POST缺身份或ghost仍409且响应无viewId。

GET已经不传身份，freeze不可能因“给定身份不存在”返回null，因此GET专用409分支删除正确。view的result && {...}仍服务可能返回null的POST，不是应顺手删除的恒假条件。

判：已闭合。第4项原零消费者GET能力已收回；没有转移为新端点、前端假消费者或重复判据。

### 2.2 M2S8-02：两处受控JSON读面

r8反证原文：

~~~text
DEAD_SERVER_FALLBACK={"badJson":[],"nonArray":[],"nonStringItems":["1"]}
~~~

r8同时以实际metadata写入证明，标签字符串[bad-json经JSON.stringify落库后是合法JSON字符串元素，不会触发解析失败；当时S/repository仍另保留catch回空。

本轮源码：

~~~text
src/server/waterfall/prefs.js:97  export function parseBlacklistPref(stored) {
src/server/waterfall/prefs.js:98    if (stored == null) return [];
src/server/waterfall/prefs.js:99    return JSON.parse(stored);
src/server/waterfall/prefs.js:100 }

src/server/waterfall/repository.js:61
const tags = meta?.tags_json ? JSON.parse(meta.tags_json) : [];
~~~

rg -n 'catch|Array.isArray|typeof.*string' src/server/waterfall/prefs.js src/server/waterfall/repository.js只命中prefs写面:39、:49、:50、:56、:60、:66；两个读取段没有catch、非数组回空或String元素修补。prefs显式stored===''也已删除。repository只保留缺失元数据/标签值的空集分支，未增加坏JSON成功态。在当前受控输入域中已有值是JSON字符串，真值判断没有额外承担类型修复职责；不把任意外改DB的每种非法值当成本轮应支持的输入。

写面独立检索：src中的ui_pref写入只有src/server/crawl/ui-prefs.js:12；黑名单HTTP写入经task-routes.js:64→validatePrefValue，字符串导入和数组均在S/prefs.js:45–53规范化为JSON。work_meta写点只有src/server/platform/works/metadata.js:29的INSERT/ON CONFLICT UPDATE，标签序列化在:24；没有第二个标签JSON写者。

本轮合法写入→真实读取：

~~~text
BLACKLIST_ROUNDTRIP={"accepted":[{"input":"","stored":"[]","read":[]},{"input":"[bad-json","stored":"[\"[bad-json\"]","read":["[bad-json"]},{"input":["touhou","[bad-json"],"stored":"[\"touhou\",\"[bad-json\"]","read":["touhou","[bad-json"]},{"input":[],"stored":"[]","read":[]}],"rejected":[{"input":3,"status":400},{"input":[3],"status":400},{"input":{},"status":400}],"badJsonThrows":"SyntaxError","missingNull":[],"missingUndefined":[]}
TAG_ROUNDTRIP=[{"tags":["touhou"],"stored":"[\"touhou\"]","actual":["touhou"],"status":200},{"tags":[],"stored":"[]","actual":[],"status":200},{"tags":["[bad-json","touhou"],"stored":"[\"[bad-json\",\"touhou\"]","actual":["[bad-json","touhou"],"status":200}]
~~~

直接调用现有parseBlacklistPref('[bad-json')现在抛SyntaxError，不再回空；此调用是读函数反证，不声称该坏值能通过合法PUT落库。metadata使用实际最高来源写入函数、临时真库及真实GET读面，标签文本完整往返。

经现有合法写面造不出坏序列化JSON；坏JSON到达读面的途径是外部写库/DB损坏等运维面，不是当前产品写面。故本轮按写者唯一与序列化保证判，不人工损坏DB后再要求产品恢复，也不新增迁移、修复器或容错层。

判：已闭合。两处坏值回空删除；缺失值语义保留，规范化仍在写面一处。

### 2.3 M2S8-03：currentHead/currentSnapshot/last

r8本席AST读点原文：

~~~text
ACCESSOR_READS={"src":[{"file":"src/server/waterfall/view.js","line":67,"key":"currentSnapshot"}],"tests":[{"file":"tests/integration/waterfall/view.test.js","line":171,"key":"currentHead"},{"file":"tests/integration/waterfall/view.test.js","line":178,"key":"currentHead"}]}
~~~

当时Map重排已表示最近建立/刷新，last另写一次同一事实；全局最近头最终只供测试读取。

本轮检索：

~~~text
rg -n 'currentHead|currentSnapshot' src tests
ACCESSOR_HITS=0

rg -n '\blast\b' src/server/waterfall/snapshot.js
SNAPSHOT_LAST_HITS=0
~~~

无命中命令的exit 1是rg的“未找到”，不算gate失败。S/snapshot.js:88只返回freeze/seek/anchorByCurrent，S/view.js:66只返回buildView/seekPage/locateRevealTarget。没有改名留下同义getter或另存最近头。

I/view.test.js:170–179保留assert.throws(/boom/)，失败后以v2.viewId/version seek，既断言ok=true又逐条比较成员workId序列。原currentHead不含成员，新断言还实际验证该文档版本仍可寻址，强度不低于原“刷新失败保留旧快照”。

本席另用真实领域装配、一次repository装配抛错复跑：

~~~text
FAILED_REFRESH_SEEK={"viewKeys":["buildView","seekPage","locateRevealTarget"],"storeKeys":["freeze","seek","anchorByCurrent"],"version":2,"ok":true,"before":[1,2],"after":[1,2]}
~~~

关于863→861：已读tools/verify-readers.mjs，:139对返回对象产出键路径push，:307/:316输出produced.length；它统计键路径条数，不是唯一属性名或函数导出总数。其主体return扫描不把嵌套currentHead内部五个字段另作工厂返回键。

在D:/tmp复制该工具，仅替换ROOT与Babel导入定位，末尾附加转储，原扫描/判定规则未改。当前输出：

~~~text
PASS ZERO-READER keys=861
SR9_FACTORY_KEYS=[{"path":"createSnapshotStore.freeze","prop":"freeze","file":"src/server/waterfall/snapshot.js","line":88},{"path":"createSnapshotStore.seek","prop":"seek","file":"src/server/waterfall/snapshot.js","line":88},{"path":"createSnapshotStore.anchorByCurrent","prop":"anchorByCurrent","file":"src/server/waterfall/snapshot.js","line":88},{"path":"createWaterfallView.buildView","prop":"buildView","file":"src/server/waterfall/view.js","line":66},{"path":"createWaterfallView.seekPage","prop":"seekPage","file":"src/server/waterfall/view.js","line":66},{"path":"createWaterfallView.locateRevealTarget","prop":"locateRevealTarget","file":"src/server/waterfall/view.js","line":66}]
SR9_DELETED_KEYS_PRESENT=[]
~~~

与r8已核公开面比较，少的是createSnapshotStore.currentSnapshot和createWaterfallView.currentHead两条返回键；其他改动文件的工厂方法、路由对象键和公开函数没有新增/删改。r8已有最终消费者证据证明它们不是生产读取链；本轮改写测试仍验证同文档可用，正常生产freeze/seek/reveal另有实跑。差值恰为2，未误删有生产读者键。

不能反过来说“ZERO_READER=0就证明没误删”：已删除的键本来就不会被工具报告，按属性名全局统计也不做对象归因。本结论合用了原消费者、当前返回面和真实调用，未以工具PASS独断。

判：已闭合。第4项多余公开面和第5项重复最近快照状态均删除。

### 2.4 M2S8-04：旋转覆盖层与弱锚点

r8真实宽图反证原文要点：

~~~text
ROTATE_OVERLAY_BEFORE={"coverChildren":["posts-image-type","posts-image-wh","posts-image-actions"],"cardChildren":["post-image-v"],"transform":"none","card":{"width":628,"height":471},"source":{"x":588.09375,"y":0,"width":39.90625,"height":22,"visibleArea":877.9375},"actions":{"x":0,"y":442.5,"width":628,"height":28.5,"visibleArea":17898}}
ROTATE_OVERLAY_AFTER={"coverChildren":["posts-image-type","posts-image-wh","posts-image-actions"],"cardChildren":["post-image-v"],"transform":"matrix(0, 1, -1, 0, 0, 0)","card":{"width":628,"height":471},"source":{"x":527.5,"y":509.59375,"width":22,"height":39.90625,"visibleArea":0},"actions":{"x":78.5,"y":-78.5,"width":28.5,"height":628,"visibleArea":13423.5}}
~~~

W/WaterfallCard.vue:10现在直接结束封面div；:11–13来源、状态和CardActions与封面同层。coverStyle的transform仍只施加在该封面节点，没有对角标反向旋转、复制标记或用坐标补偿。

本轮使用与r8相同的三种比例、2列实际卡宽628、真实旋转按钮与卡片裁剪交集测量，原文：

~~~text
ROTATION_BEFORE={"cardChildren":["post-image-v","posts-image-type","posts-image-wh","posts-image-actions"],"coverChildren":0,"coverTransform":"none","cardTransform":"none","sourceTransform":"none","actionsTransform":"none","card":{"width":628,"height":471},"source":{"x":588.09375,"y":0,"width":39.90625,"height":22,"visibleArea":877.9375},"actions":{"x":0,"y":442.5,"width":628,"height":28.5,"visibleArea":17898}}
ROTATION_AFTER={"cardChildren":["post-image-v","posts-image-type","posts-image-wh","posts-image-actions"],"coverChildren":0,"coverTransform":"matrix(0, 1, -1, 0, 0, 0)","cardTransform":"none","sourceTransform":"none","actionsTransform":"none","card":{"width":628,"height":471},"source":{"x":588.09375,"y":0,"width":39.90625,"height":22,"visibleArea":877.9375},"actions":{"x":0,"y":442.5,"width":628,"height":28.5,"visibleArea":17898}}
ANCHOR_ACTUAL={"before":"1","after":"1","beforeType":"string","afterType":"string","pageerror":[]}
~~~

四个同层子节点实证成立；来源可见面积877.9375→877.9375；动作条x/y/宽高/面积逐值不变，仍是横向底栏。仅封面变为90°矩阵。截图rotation.png已目视复核；截图中的夹具连接状态提示不用于判本项，结论取真实DOM、几何和pageerror输出。

E/rotate-download.spec.js:32/:38现在两层await：先等fetch再等json，最后取.value；不再在Promise上取.value。本席先等真实锚点持久值为"1"，再观察旋转、重载后仍为字符串"1"，不是undefined===undefined。

原三例:18/:46/:63的名称与本席r8留存断言逐项核对：none→90→180→重载归零、同形SVG、按钮语义/亮底前景、p0/p1独立角度均保留；原断言没有删除或放宽。改的是两处锚点读取表达式，新增:106第四例，测试总量43→44。

新增例不是只验按钮存在：前置即要求四同层与来源面积>0，之后要求真实90°、封面无子节点、来源/动作条面积与之前相同。r8旧DOM在四同层前置断言就会红，且本席r8测量还有来源面积归零反证。新增例面积相等本身不单独证明所有坐标不变，本席独立探针已补测x/y/宽高逐值一致。

判：已闭合。回到模板功能边界修复，无反向抵消补丁；seq32来源信息保留缺陷与已交付旋转浏览行为本轮反证通过，但不在本轮重填25行判表。

## §3 新引入与一审六条观察项重判

本轮新增阻断：0。没有发现新公开面、替代last状态、第二套规范化或为保留GET功能而新增的消费者。六条一审观察仅作为检索线索，独立结论如下。

| 一审编号 | 本席核到的事实 | 本轮判定 |
| --- | --- | --- |
| M2R13-01 | S/snapshot.js:6仍写“把viewId列为GET与/page入参”；现GET不读它，POST才按身份刷新。routes头注释、view编排注释与代码一致。 | 真实过时注释，非阻断。未改变协议或调用，不要求为一句注释扩出新功能；下次触碰可纠正指向。本轮不代改。 |
| M2R13-02 | 全仓最大代码文件是src/server/main.js 19923B，不是19732B；crawl/repository.js 19819B；I/view.test.js 19732B。本轮main/crawl repository未改，view.test确在九件改动中。 | 体积事实观察，非阻断。不能采信“三者本轮都没改”；view.test增加的是既有用例的公开seek断言。当前均≤20000B，不要求现在为留余量预拆。未来增加功能前须按实际职责/用例族预划边界，不能等超限后压缩补救。 |
| M2R13-03 | 本轮按派单原node CLI命令、Windows node可见PATH运行，44例均完成；收尾等待自有webServer后最终汇总44 passed、exit0。 | 环境/进程收尾观察，非候选缺陷。未采用“没失败行即可忽略exit1”，也未改用另一个成功命令代替失败gate；本轮原命令实际成功。 |
| M2R13-04 | 本轮proof.js:24截图路径固定在artifacts/B03/screenshots；mtime枚举实写43张PNG，另有本席D:/tmp几何截图。 | 既有gate自动副作用，非人工改旧报告/产品。完整披露，不用checkout/stash回滚；不把截图数量当44例覆盖的替代证据。 |
| M2R13-05 | metadata.js:24若直接传tags:null，会序列化为JSON文本null，repository读回null；src中没有applyTagsFromVisit的外部生产调用，applyVisit只由它内部调用。旧repo同样直接JSON.parse成功值，null从来不会触发旧catch。 | 不是r11新引入或已PASS行为回归；本轮真实数组/字符串标签往返通过。没有据此给未接线的非法输入新增判定、归一化或读面回退。后续真实接线按其输入契约处理，不由本轮猜测扩边。 |
| M2R13-06 | snapshot-scope.test.js删ghost GET→409，保留ghost POST和缺身份POST→409，新增GET带旧ID→新ID/v1。 | 必要契约替换，非覆盖削弱。GET只新建时不能继续要求ghost GET返回409；本席另实跑ghost GET→200新文档、POST ghost→409，已覆盖两侧边界，不要求加不可达GET 409测试。 |

19732B余268B、19923B余77B是准确容量事实；它们没有触发当前技术出口，也不自动构成“结构已经违规”。后续若扩展到这些文件，须在方案/职责边界上先解决新增内容的承载；本审核不为假设中的下一次改动强制现拆。

没有因上述观察项增加阻断数，也没有以散文一致性替代行为判断。

## §4 回归面

本轮亲跑全仓Node与全部waterfall E2E，既有PASS项的相关覆盖如下，不扩为25行全量复判：

| 回归面 | 当前实现/断言 | 本轮实际结果 |
| --- | --- | --- |
| 正常分页、双击与末页入口 | E/paging.spec.js:7仍要求pageRequests=1、items=45、unique=45、末页按钮0；WaterfallPage的pendingPage与模板末页入口未改。 | 通过。 |
| 旧分页成功/失败与乱序刷新归属 | E/paging.spec.js:137、:178、:215；ownerVersion和载荷version判据未改，无新状态。 | 通过；正常加载更多200/45。 |
| 销毁实例迟到回写 | E/paging.spec.js:274真实导航与迟到响应，仍要求新实例分页可用。 | 通过；本轮未动Page/store生命周期实现。 |
| 文档独立分页与refresh身份 | E/paging.spec.js:332；I/snapshot-scope.test.js全文件；本席§2.1真实HTTP。 | 两文档分页仍可用；POST缺身份/ghost仍409，正确刷新同ID/v+1，旧seek409。 |
| 黑名单串行和断网保活 | E/blacklist.spec.js:19、:80、:126，仍要求持久值/chip/写入次序，首PUT失败后第二PUT发出。 | 通过；读取简化未破坏合法名单往返。 |
| 启动恢复strict | E/restart-strict.spec.js:14真实新进程；Page偏好恢复链未改。 | 通过。 |
| 比例、长图内部窗口和定位 | tests/unit/waterfall/layout-model.test.js；E/paging.spec.js:69、:97；S/repository定位页级匹配段未改。 | Node及E2E通过；无首文件兜底回流。 |
| 既有旋转/图标/页级角度 | E/rotate-download.spec.js原三例及新增例；preview-model未改。 | 四例通过，本席实际几何反证与字符串锚点通过。 |
| 删除open事件、合法JSON写者 | Card仍只发ctx/reveal；未新建open/预览假消费者；两写面未变。 | 源码核查及真实运行通过；没有借修复新增UI公开面。 |

九件中只有旋转测试新增一例；Node用例总量仍938，skip仍1，没有为本轮改动增加skip/fixme。既有paging、restart-strict、layout-model文件mtime及本轮开收尾哈希未变，断言未被本轮暗改。

## §5 I1—I4

| 项 | 判 | 依据与证据边界 |
| --- | --- | --- |
| I1 改动完备性 | 通过 | mtime枚举恰九件，与派单对应，逐件已读；400件无新增/删除；开收尾指纹一致；before/after逐文件哈希变化0；git status两份原文保留。git HEAD并非r8完整候选，未伪称做过基于HEAD的r8逐字差分。 |
| I2 红→绿复现 | 通过 | r8本席红态反证原文→本轮相应端点、解析、公开seek及同尺寸真实DOM反证，§2逐条成对列出。红态引用本席当轮已运行日志，本轮不伪称重启过r8旧树；绿态四条均本轮亲跑。新旋转例对r8嵌套DOM有明确失败断言。 |
| I3 消费端反证 | 通过 | GET旧id/ghost只建新文档；POST仍按文档消费并拒旧版本；JSON按真实写面读取；失败刷新经文档seek可用；旋转由真实按钮触发且覆盖层坐标不动；锚点真实字符串读取。不是只核函数删除或只看菜单存在。 |
| I4 增量资格 | 通过 | 基线取本席已落盘r8 FAIL/4，四项逐一闭合；整改r11、一审r13 PASS且当前指纹一致；范围止于四项/新引入/回归，无25行重判、方案裁决或终态回填。 |

四项通过不替代五项最高要求。本轮范围内，功能反证恢复，改动仍在既有routes/view/snapshot/prefs/repository/Card职责内；未加层、未造第二实现；零消费者和重复状态做减法；代码体积门禁通过。未发现本轮应阻断的第2—5项问题。M2整体五项是否成立仍须下一次全量审核覆盖全部交付面。

## §6 gate亲跑原文

所有命令在D:/program files/tools/codeg-YDP运行。原始日志为evidence/m2-second-review-r9/内node.txt、e2e.txt、plan.txt、schedule.txt、table.txt、readers.txt、structure.txt。TEMP/TMP指向D:/tmp；没有改playwright.config.js、测试发现规则或20KB钩子。

### 6.1 Node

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
ℹ duration_ms 14847.4189
~~~

首跑即上述结果，未复现artifacts/B03/snapshots历史副本假红，未重跑掩盖失败。默认node发现范围可能包含历史测试，影响复现归因，但本轮没有该失败；不据此豁免任何真实src/tests失败。

### 6.2 Playwright

~~~text
node node_modules\@playwright\test\cli.js test tests/e2e/waterfall --output=D:/tmp/b05-sr9pw
EXIT=0
  44 passed (4.6m)
~~~

原命令亲跑；未用npx替换。准备Windows PATH中的C:\Program Files\nodejs，清除本机请求代理，使用本轮D:/tmp独立R275_DATA_DIR及图库根，不连接生产实例。

44条用例完成后，runner等待Windows自有webServer退出，尚未打印汇总。本席核日志WebServer PID=53432及Get-Process启动时间2026-11-16 10:17:26，确认是本次启动的node后只停止该PID，终端随即打印汇总并正常exit0；没有停止测试worker或运行中的用例。4.6m包含该收尾等待。停止前原日志已完整到ok 44；不是以“没有失败行”冒充命令成功。CIM进程详情查询被环境拒绝，最终身份核验使用Get-Process与本次启动日志，未申请额外权限。

截图auto fixture写回43张既有PNG，为gate自动副作用；不计人工改动，也不手工回滚。

### 6.3 四校验器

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

均为本轮独立命令实跑；keys变化解释见§2.3，未改工具扫描口径。

### 6.4 体积

~~~powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
~~~

原始两件：

~~~text
D:\program files\tools\codeg-YDP\src\server\pinyin-table.json 266981
D:\program files\tools\codeg-YDP\src\server\tag-cn.json 388749
ALL_COUNT=2
CODE_COUNT=0
CODE_TOP=src\server\main.js 19923
CODE_TOP=src\server\crawl\repository.js 19819
CODE_TOP=tests\integration\waterfall\view.test.js 19732
~~~

CODE_COUNT按钩子扩展名.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html过滤后统计超限件数。两份JSON数据文件未变，沿用已审数据口径；没有把裸命令写成零命中。钩子原文仍为：

~~~text
LIMIT=20000
Split by feature before committing. Do not compress or generate around this limit.
~~~

### 6.5 指纹与独立探针

~~~text
node D:/tmp/b05-fp.cjs
FILE=400 BYTES=26496
SHA=7545990fe4da4245bbb28deedf0710bc8d6b9c3b42e6b24e3de8edd17bbab6d5

node D:/tmp/b05-sr9-probes.mjs
PROBE_EXIT=0
SR9_FOUR_CLOSURES: PASS/4

node D:/tmp/b05-sr9-readers-dump.mjs
DUMP_EXIT=0
PASS ZERO-READER keys=861
SR9_DELETED_KEYS_PRESENT=[]
~~~

开审与收尾指纹均为上值。probes完整记录包含成功对照、失败对照和终态，不只保留最后PASS标记；readers-dump仅仓外仪器化，原工具未改。

## §7 结论与边界

| 原阻断 | 本轮结论 |
| --- | --- |
| M2S8-01 GET带身份重建无消费者 | 已闭合 |
| M2S8-02 两处受控JSON读面不可达回空 | 已闭合 |
| M2S8-03 测试专用最近头及第二份状态 | 已闭合 |
| M2S8-04 旋转覆盖层被转动/裁切 | 已闭合 |

新增阻断0；一审六条观察已独立重判，均不占阻断数。候选一致；Node 0 fail，44例E2E、四校验器和代码体积gate均通过。

自检：四条全覆盖，I1—I4齐全；旧PASS相关面已回归；未重判25行、未判方案、未填G终态。人工只新增本报告及本轮证据；临时文件均落D:/tmp。产品、测试、方案、账目和既有报告零人工改动，400件src/tests哈希未变；未commit/checkout/stash，未改playwright.config.js或20KB阈值。gate自动截图副作用已披露。

本轮结论SECOND_REVIEW_INCREMENTAL: PASS/0。此PASS仅闭合上述增量，不等于M2收口。按AGENTS.md §5，仍须补一次全量二审，全量PASS才构成M2收口前提；记账回填由主控在全量PASS后组织，不在本轮执行。

PASS/0
