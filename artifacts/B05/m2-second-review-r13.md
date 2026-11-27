SECOND_REVIEW_FULL: FAIL/2

# B05 施工 M2 · 二审全量 r12（报告编号 r13）

## §1 资格与候选指纹

承接本席 r10 全量 FAIL/1、整改 r12、一审 r14 PASS/0 与本席上一轮增量 PASS/0（按上一派单文件名落在 m2-second-review-r12.md）。本轮为独立全量复核：重读原件、逐行判 25 个 seq，重新亲跑功能、历轮反例与 gate；既有报告只用于定位，不代替本轮事实。不填 G 行终态，不改账目或方案。

开审亲跑 `node D:/tmp/b05-fp.cjs` 原文：

~~~text
FILE=400 BYTES=26496
SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
~~~

与派单一致；BYTES 是指纹清单文本长度。范围为方案 §9 M2 的 2、5、6、14、15、17、18、19、20、21、22、24、25、32、36、38、41、42、43、47、48、51、57、75、1040，另核派单四项附加交付。义务表与方案用于范围/验法索引，判据回需求原件，不以施工自判 13 in/12 partial 代替判断。

本报告按派单分段写入；§2 每判完 5 行立即落盘，最终才更新首行。证据目录 `artifacts/B05/evidence/m2-second-review-r13/`（下文 E/），临时脚本、临时库及 Playwright 输出仅在 D:/tmp。代码简称 W＝src/web/waterfall/，S＝src/server/waterfall/，T/E＝tests/e2e/waterfall/，T/U＝tests/unit/waterfall/，T/I＝tests/integration/waterfall/。

## §2 25 行逐行复核

每行 in 必须有本轮实跑；partial 写出本批已有证据、未交段与去向，不能把缺席反证当作正向功能完整。partial 未清零不构成单批阻断，已声明交付段若有运行反例则另列问题。

| seq | 原件义务段摘要 | 落点（文件:行） | 我的实跑 | 判 |
|---|---|---|---|---|
| 2 | G-CAND-02：来源作品 ID/标签原站直达；无内部 ID/标签搜索，无额外卡片字段，不暗改身份绑定 | W/external-links.js:13/19；WaterfallCard.vue:51；CardContextMenu.vue:17；S/view.js:25 | 本轮 T/E waterfall.spec.js::`2 无新增搜索模块`：输入 0、hover/右键实际 window.open 为原站 URL、右键前 0/点击后坐标开/Esc 关；Node `2 来源作品页直达`。源码身份写入链不在这两个只读打开动作内。缺：详情 ID/标签外链及既有详情标签布局 → @B05/M4；tagHref 不预建。 | partial |
| 5 | G-CAND-05：无多图 URL 清单/普通批量下载；保留单图下载/原站外链/已核实画师外链，不撤管理备份 | W/CardActions.vue:8/14；W/external-links.js:19；负向入口枚举 T/E/waterfall.spec.js:100 | 本轮 `5 无多图URL导出` 三面扫描 0；seq 2 实际来源打开；未引入导出/备份删除链。缺：单图下载执行 → @B06（方案 §10.4），详情标签外链 → @B05/M4；管理备份保留是“不取消”约束，不以本轮词面缺席声称备份功能交付。 | partial |
| 6 | G-CAND-06：无作品标签文本独立导出；保留有效来源标签/展示/外链、名单复制导入导出与普通选文，不取消管理备份 | W/BlacklistModal.vue:34/142/150；S/prefs.js:79；S/repository.js:12；标签区尚无实体 | 本轮 `6 无标签文本导出`、blacklist.spec.js::`4 黑名单UI段…`；tag-display 的真实 tags 存在且展示位 0。只读标签选择沿 metadata，无新增普通文本复制拦截。缺：详情标签展示/外链 → @B05/M4；不把黑名单复制误算作品标签导出。 | partial |
| 14 | G-CAND-18：不新增本地收藏/星标及集中浏览 | 页面入口/动作/路由枚举；T/E/waterfall.spec.js:115 | 本轮 `14 无收藏星标`：可见文本、testid、可交互标注三面 0；卡片仅原站打开/定位/旋转，无收藏数据写面。 | in |
| 15 | G-CAND-20：不新增独立随机浏览/随机展示入口，不扩大为禁止内部正常算法 | 页面/动作枚举；T/E/waterfall.spec.js:120 | 本轮 `15 无随机入口` 三面 0；未将内部算法中的 random 等词当用户入口，也没有借缺席证据禁止内部算法。 | in |
| 17 | G-CAND-22：无横/竖图、构图比例临时筛选，保留布局/封面比例和既定筛选 | W/layout-model.js:30；WaterfallMasonry.vue:67/125；S/filter.js:12 | 本轮 `17 无构图筛选`、Node `656 固有比例跨度`、B05-R5 e2e；独立 `regress.mjs` 实测 3 列 800×600→416×312、600×900→416×624，2 列 628×471/942，误差均 0；无裁方图。 | in |
| 18 | G-CAND-23：无发布时间区间筛选，不取消发布时间排序/其他时间机制 | S/view.js:20/34；sort-key.js:66；页面无时间筛选入口 | 本轮 `18 无时间区间筛选` 与 Node `667 全局旧到新PYD稳定ID`；真实首卡 Y100 为种子最早 postedAt，排序链调用 compareWorks，未更动后台时间写面。 | in |
| 19 | G-CAND-24：无 JPEG/PNG/WebP/GIF 临时格式筛选，不改变原始格式保留与既有浏览筛选 | 页面/动作/筛选枚举；S/filter.js:12 | 本轮 `19 无格式筛选` 三面 0；过滤实现仅标签隐藏，不改 relPath/文件格式、不发起转码。本行“不改变”不作 B06 下载本体的交付声明。 | in |
| 20 | G-CAND-25：无原图文件大小区间筛选，保留既有浏览/下载/原始格式规则 | 页面/动作/筛选枚举；S/filter.js:12 | 本轮 `20 无大小筛选` 三面 0；真实 40→45 连续浏览，过滤链未添加大小条件、转码或下载替代规则。 | in |
| 21 | G-CAND-26：无像素阈值/范围临时筛选，准入尺寸与封面比例继续有效 | S/routes.js:31 使用既有 gates；W/layout-model.js:30；WaterfallMasonry.vue:67 | 本轮 `21 无分辨率筛选`；Node 发布门槛/比例单测及独立横/竖/长图几何：800×16000 在 3/2 列高 8320/12560，比例保持，不引入第二套准入判定。 | in |
| 22 | G-CAND-27：无评分区间筛选，不改来源元数据/排序，不向原站互动 | S/view.js:20—35；页面/动作枚举 | 本轮 `22 无评分筛选`；Node 排序链通过；只读 GET/刷新未引入评分谓词或点赞等原站写入，原站打开是外链，不是互动 API。 | in |
| 24 | G-CAND-29：保留 Windows 资源管理器定位已下载原图，须有运行验收 | W/CardActions.vue:14 → WaterfallPage.vue:252 → S/routes.js:88 → view.js:62 → repository.js:107 → reveal.js:12 | 本轮 `24 卡片定位动作直达既有 reveal 端点…`、`24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）` 与 Node `696 资源管理器定位`；两页 fixture 各有独立文件，p1/p0 分别选中自己的文件，未知页无首文件回退。Explorer spawn 为实参记录桩，不实际打开桌面程序。 | in |
| 25 | G-CAND-30：无独立 EXIF 模块，不改作品元数据与预览 | 现有页面/动作/路由枚举；S/repository.js:55；无 EXIF 新写面 | 本轮 `25 无EXIF模块` 三面 0；真实读面 tags/来源仍在，未因否决 EXIF 删除/篡改元数据；不将预览尚未交付计作本行新增 EXIF。 | in |
| 32 | G-CAND-37：无一键复制来源 URL；既有外链/身份/来源信息不变，无批量 URL 导出 | W/external-links.js:19；WaterfallCard.vue:12/51；CardContextMenu.vue:17 | 本轮 `32 无来源URL复制`、seq 2 实际原站打开、`32 旋转后来源信息与动作条仍可见`；独立旋转前后 source.visibleArea 均 877.9375，来源/动作不转动，外链不写身份。 | in |
| 36 | G-CAND-41：不增 Windows 默认外部图片程序打开；内置预览与 Explorer 定位继续有效 | W/CardActions.vue:14；S/repository.js:107；无默认程序打开入口 | 本轮 `36 无外部程序打开` 三面 0，定位真请求链与两页文件实参已验。缺：GM-035—039 内置预览 → @B05/M4；不会拿“封面点击无动作”充作预览交付。 | partial |
| 38 | G-CAND-43：无一键复制真实 Windows 原图路径，保留 Explorer 定位，不恢复来源 URL 复制 | W/CardActions.vue:14；S/reveal.js:12；repository.js:107 | 本轮 `38 无路径复制` 词面/构件 0；定位仍传真实页级路径给 explorer `/select,`，不把路径送剪贴板；seq 24 两页定位和无匹配反例均通过。 | in |
| 41 | G-CAND-46：旧翻译行为调查/复现；保留原文，只读标签译文应以真实输入/成功/失败/选文不跳变验收，不造标题管理 | src/server/tag-cn.json；sources/SOURCE_RECORD.json:114；冻结原件:288/303；W 当前无 tag-cn.js/标签区 | 本轮 tag-display.spec.js::`41 保留原文`：有真实标签输入，标签/译文展示位 0，无标题/简介管理；本轮 `translation.mjs` 从唯一冻结原件逐字抽函数再跑触发/缓存/失败保原文，非引用旧输出。缺：实际译文消费与浏览器四态 → @B05/M4，端点随同，不声称本 M 已实现译文 UI。 | partial |
| 42 | G-CAND-47：无手动低资源模式，虚拟瀑布流/正常性能优化与恢复继续有效 | W/layout-model.js:48/64；WaterfallMasonry.vue:75/78/125 | 本轮 `42 无低资源模式`、Node `664 可见窗口` 手写几何、T/E `664 长图跨屏仍渲染…`；800×16000 长图滚入 2500px 后仍有真实卡且尺寸>0，列内偏移求交，无平均高度的第二裁剪链。 | in |
| 43 | G-CAND-48：无同 PID 内部连续浏览独立模式，保留各页卡和按当前瀑布流顺序的预览导航 | S/repository.js:65—86；W/WaterfallMasonry.vue:9；预览本体未建 | 本轮 preview.spec.js::`43 无独立多页模式` 与多页旋转/定位用例：p0/p1 为独立卡，无局部浏览模式。缺：当前瀑布流顺序的预览导航 → @B05/M4 seq 692。 | partial |
| 47 | G-CAND-52：无独立最近浏览历史/收藏替代，保留重启位置/滚动恢复/DPY 标记 | W/WaterfallPage.vue:155 → PUT anchor；S/snapshot.js:82；历史列表缺席 | 本轮 `47 无最近浏览历史`、T/I `651 位置锚点`、preview 重载锚点实值与真实新进程恢复探针；无最近浏览列表。缺：F5/导航壳位置段 → @B05/M3 seq 663，关闭预览恢复 → @B05/M4 seq 700，DPY → @B05/M5 seq 751—761。 | partial |
| 48 | G-CAND-53：无静态作品自动播放，保留当前瀑布流手动前后导航，不恢复随机/局部模式 | 预览/轮播入口缺席；W/CardActions.vue:6 当前动作无播放 | 本轮 preview.spec.js::`48 无自动轮播`：静置 1.2s 无轮播/翻页面，相关词面 0。缺：GM-037 手动预览前后导航 → @B05/M4 seq 692；静置缺席不冒充手动导航可用。 | partial |
| 51 | G-CAND-56：无用户纠错词典；中文辅助翻译必须实际可用，源码存在不能替运行，不造标题/简介管理 | ui-prefs 白名单 S/prefs.js:14；标签/译文 UI 当前无实体 | 本轮 tag-display.spec.js::`51 无纠错词典`：词面 0、PUT tag_correction_dict→404；旧翻译独立复现只证明旧触发/映射，不算当前浏览器翻译验收。缺：实际中文译文消费/四态 → @B05/M4，与 41 同一实体。 | partial |
| 57 | G-CAND-62：无高清图像像素复制到剪贴板；保留大图预览和 Explorer 定位，来源 URL/本地路径复制仍否 | W/CardActions.vue:14；S/reveal.js:12；无像素复制入口 | 本轮 preview.spec.js::`57 无图像复制`、32/38 缺席、24 真实定位；定位保留可运行。缺：GM-035/036 大图预览/高清替换 → @B05/M4，不以词面缺席代替大图功能。 | partial |
| 75 | G-CAND-81：保留浏览位置/关闭预览恢复；重启不恢复未关闭的高清预览，无最近历史/轮播 | W/WaterfallPage.vue:111/118/155；S/snapshot.js:82；预览尚无实体 | 本轮 preview.spec.js::`75 重启不恢复未关闭预览`：重载无预览、anchor=真实页首 ID；独立 RESTART_FRESH_PROCESS 还核新进程恢复筛选，不能误称它验了未关闭预览。缺：关闭预览恢复本体 → @B05/M4 seq 700；F5 段 → @B05/M3 seq 663。 | partial |
| 1040 | GENERAL G13：旧版标签在哪里显示即还原哪里，不新增展示位；Y>D>P 有效来源与抓取更新继续有效 | S/repository.js:61/79 保留 tags；src/server/tag-cn.json；冻结原件:8809/9282；当前无详情标签区 | 本轮 tag-display.spec.js::`1040 标签展示位`：真实 items.tags 含 touhou、12 卡，无 .img_detail_tag/tag_type_/card-tag；本轮 TAG_ROUNDTRIP 还原合法标签字符串并读取成功。缺：冻结原件既有详情标签区及真实 UI 还原 → @B05/M4 PreviewToolbar；不把“全页标签位 0”判为完整还原。 | partial |

**本轮计数：25 行、25 个唯一 seq；in=13、partial=12、out=0。** 与施工表数字相同是逐行重判的结果，不是采用其自判。原件逐字副本及机器切分句段在 E/originals.json、originals.txt，25 seq 共 74 句段，另附 seq 4。表中的保留/不改变条款按本 M 的实际交付面核，无代码的正向实体明确标 partial；未改动的其他批功能不因本行负向决定被宣布完成或取消。

## §3 M2S10-01、r8 四项、r6 七项与附加交付

以下均为本轮新跑，复用仓外探针的取证方法，不复用旧轮结论。脚本及输出见 E/four.mjs/.txt、regress.mjs/.txt、contract.mjs/.txt。

### 3.1 M2S10-01 指定四处复核

**指定整改已闭合。** Page:144 直取 payload.items，:148 直取 payload.pageCount；store:259—263 只赋值 viewId/version/page，没有 null、Number、正整数夹取，没有改成 throw、dev 断言或调用方补字段。实际 dist 片段亦核对到直写，避免只看源码而跑旧 bundle。

本轮命令 `node D:/tmp/b05-sr12-contract.mjs`，exit=0，末行 `PROBE_PASS`。从真实 head 逐字段比较 Page.items/Page.pageCount 与 wf 的 viewId/version/page，结果如下（完整数组用 deepEqual，表内只缩写张数）：

| 操作/反证 | 本轮终态 | 判 |
|---|---|---|
| 暂停首屏真实响应，再放行 | 在途 items=0/pageCount=0/known=false、wf=null/0/1；提交后 40/2、wf-1…/1/1 | 未提前修成成功视图 |
| 真按钮严格刷新 | 40 张/pageCount=2，同 ID，version=2/page=1；五字段与真实 head 相等 | 通过 |
| 真按钮加载更多 | 40+5=45、unique=45、page=2/count=2、按钮 0；追加数组等于两份真实 items 拼接 | 通过 |
| 现有 seekTo(1/2)＋真实 /page | 40 张第 1 页 → 5 张第 2 页，版本仍 2，五字段逐值一致 | 方法/HTTP 集成通过；M2 无跳页输入 UI，不冒称 UI 验收 |
| 浏览器外先真实刷新文档，浏览器旧页再加载 | 服务端 409 stale_view；原 items 摘要/40 张/pageCount=2/wf v3 p1 全不变，pending=null，有 HTTP 409 提示 | 通过 |
| 实际刷新/分页请求注入 HTTP 500 | 旧五字段逐值不变，state=ready；刷新时 strict 按用户点击变更属偏好，不是快照半写 | 通过 |
| 恢复服务后再操作 | 200、45 张、v6/p2，错误提示消失，末页按钮 0 | 通过 |
| 真空库与首屏 HTTP 500 | 合法空快照 0/1/1 且空态可见；首屏失败仍 null/0/1、整页错误块含 HTTP 500 | 通过 |

需要区分：这只证明上一轮明确点名的提交层修补已删，**不等于全消费链已无同类修补**。本次全量新发现的辅助函数/组件与列数修补见 §5，不借增量 PASS 覆盖它们。

### 3.2 r8 四项全量重判

命令 `node D:/tmp/b05-sr12-four.mjs`，exit=0、`SR12_FOUR_CLOSURES: PASS/4`。

| 原问题 | 本轮自造反证 → 实跑终态 | 判 |
|---|---|---|
| GET 挂回旧 viewId 的零消费者重建分支 | 带旧 ID 再 GET → 新 ID wf-2…、v1；带 ghost GET → 新 ID wf-3…、v1；旧文档仍可 seek。POST 刷新同旧 ID→v2，旧版本 seek=409，新版末页=200/5 张。源码 GET 不读取 viewId，也无 GET 的 409 重建分支。 | 已闭合 |
| 服务端受控 JSON 不可达回空 | 公开 PUT 字符串 `[bad-json` → 存为合法 JSON `["[bad-json"]` 并读回原字符串标签；数组、空串、[] 往返正确，数字/对象/非字符串元素 400。直接送非法存储 JSON 给 parseBlacklistPref 抛 SyntaxError；合法 metadata 标签 `[bad-json` 经唯一写面 stringify 后 GET 正确返回。只保留缺失值空集合。 | 已闭合 |
| 测试专用第二份最近快照 | 成功 v2 后故意让本轮 fixture 的 listCards 抛错，刷新失败，再经公开 view.seekPage 读原 ID/v2 → ok=true、items [1,2] 不变；view 公共键仅 buildView/seekPage/locateRevealTarget，store 仅 freeze/seek/anchorByCurrent，无 currentHead/currentSnapshot/last。 | 已闭合 |
| 旋转连来源/动作层一起转 | 真按钮旋转前后四个同层子节点不变；仅 cover transform 为 matrix(0,1,-1,0,0,0)，source/actions/card transform 均 none；source.visibleArea=877.9375→877.9375，actions x/y/width/height 与面积 17898 均不变。await 后锚点 string "1"→"1"，pageerror=[]。 | 已闭合 |

原文节选：

~~~text
GET_WITH_OLD_ID={"asked":"wf-1-1700000000000","status":200,"viewId":"wf-2-1700000000000","version":1,"oldStillSeekable":true}
POST_REFRESH={"status":200,"viewId":"wf-1-1700000000000","version":2,"oldSeek":409,"newSeek":200,"secondPage":5}
FAILED_REFRESH_SEEK={"viewKeys":["buildView","seekPage","locateRevealTarget"],"storeKeys":["freeze","seek","anchorByCurrent"],"version":2,"ok":true,"before":[1,2],"after":[1,2]}
ANCHOR_ACTUAL={"before":"1","after":"1","beforeType":"string","afterType":"string","pageerror":[]}
~~~

源码写面核查：prefs:46—53 在落库前归一名单；work_meta 由 platform/works/metadata.js:29 stringify 写入，repository:61 只解析已有字符串。正常写面不能把 `[bad-json` 作为“坏 JSON 存储”送达读取端；外部 DB 损坏是运维故障，未拿它给产品加回空。失败注入只改本探针 fixture 对象的方法，未写仓内代码。

### 3.3 r6 七项全量重判

命令 `node D:/tmp/b05-sr12-regress.mjs`，exit=0、`SR12_REGRESSION_PROBES: completed`；另有本轮 44 例 e2e 与 938 例 Node 交叉验证。

| 原问题 | 本轮自造反证 → 实跑终态 | 判 |
|---|---|---|
| 比例跨度 | 3 列/2 列实际列宽分别 416/628；800×600、600×900、800×16000 实测高 312/624/8320 与 471/942/12560，全部 error=0；长图滚到 2500 仍有非零真实元素。 | 通过 |
| 销毁实例回写 | 暂停旧首屏成功响应→切仪表盘销毁→新加 1 张→返回新视图→释放旧响应：旧 wf-1 不覆盖新 wf-2，随后更多 200/46 张。 | 通过 |
| 黑名单串行 | 暂停第一次添加 PUT，先点 chip 删除：在途 puts=1/chips=0；放行后写序列 [["touhou"],[]]，最终 stored="[]"/chips=0/作品12，未被旧保存覆盖。另首条 abort 后第二条 PUT 仍发出，e2e 1→2 与 chip/持久值一致。 | 通过 |
| 启动恢复筛选 | 真按钮先保存 strict，关浏览器/服务，把隔离真库交给新 main.js 进程，再以新浏览器取首屏：query=strict、wf.strict=strict、active=1，只读偏好 GET 一次，没有启动写默认值。 | 通过 |
| 快照文档作用域 | 同 context 两页分别 wf-1/wf-2；A 加载更多200/45，A刷新后 B更多仍200/45，B ID不变；GET缺省不会挂回旧文档。POST {} / {strict:null} / ghost均409、无成功viewId；Node snapshot-scope:103—115 还通过公开端点验证缺身份拒绝后再建7份，原文档仍seek200，即未占8份配额。 | 通过 |
| open 事件净删除 | 实际 cover 的 role/tabindex 均 null、cursor=auto；卡 listeners=[reveal,ctx]、Masonry listeners=[ctx,reveal]，无 open；点击不触发预览面，也没有无动作可交互外观。 | 通过 |
| 坏 JSON 回空删除 | 本轮 controlledJson 正/反例及 Node 读面单测重新通过：有效字符串标签 `[bad-json` 不丢失；无 JSON.parse catch 后 []，缺失记录空集合仍正常。 | 通过 |

原文节选：

~~~text
DESTROY_MORE={"status":200,"viewId":"wf-2-1700000000000","version":1,"page":2,"items":46,"pending":null,"error":"","strict":""}
LIST_HELD={"puts":1,"chips":0}
LIST_FINAL={"writes":[["touhou"],[]],"stored":"[]","chips":0,"viewId":"wf-1-1700000000000","version":3,"page":1,"items":12,"pending":null,"error":"","strict":""}
RESTART_FRESH_PROCESS={"query":"strict","prefRequests":["GET"],"active":1,"viewId":"wf-1-1794801404603","version":1,"page":1,"items":40,"pending":null,"error":"","strict":"strict"}
OPEN_REMOVAL={"cardListeners":["reveal","ctx"],"masonryListeners":["ctx","reveal"],"role":null,"tabindex":null,"cursor":"auto"}
DOC_B_AFTER_A_REFRESH={"status":200,"final":{"viewId":"wf-2-1700000000000","version":1,"page":2,"items":45,"pending":null,"error":"","strict":""}}
~~~

### 3.4 附加交付与 B05-R3/R5

- REQ-D019-1 断言 7 前半：本轮 rotate-download.spec.js 实际点击得到 90°、180°，p0 转时 p1 不转；preview-model:13/16/21 的 angles 仅一份，键经 cardInstanceKey。SVG d 与冻结原件:2469 独立比对；亮底前景 rgb(0,29,53)，Node 暗底分支得到既有浅色。M2 当前是占位封面，未声称完成真实图像亮度输入；真实封面与角度落盘/下载附着仍归 @B06。本 M 明确交付的实时按钮行为通过。
- seq 4 黑名单 UI：真实复制/剪贴板导入/增删/过滤、描边 chip 实值、500 文案、串行交错、单次网络失败后续保存均亲跑。拆分去重唯一实现在 S/prefs.js:82，导出格式唯一在 BlacklistModal.vue:142；没有第二份 exportBlacklist。
- seq 24 定位动作：两文件 p0/p1 fixture 与实际 POST 请求已亲跑；不凭按钮存在判通过。
- seq 41 四态与标签位的缺席反证：本轮 `translation.mjs` 只从授权冻结原件抽函数，在 Node 沙箱复现真实标签映射、locale 触发、缓存和异常；这是旧行为调查，不是当前 UI 四态完成。当前标签消费/端点均缺席，GET /api/waterfall/tag-cn 实取404、src仅余归属注释。方案 §9:527/529 及变更 r2/r3 明确该展示面/端点归 M4，M2 未伪称交付。
- B05-R5 为本 M 出口：本轮 B05-R5 e2e 与独立几何/覆盖层量测均通过；B05-R3 展示本体不计入 M2 交付，详见 §5 视觉核查。

## §4 五项整体判定

| 最高要求 | 判定 | 本轮依据 |
|---|---|---|
| 1 功能完整 | 本 M 声明交付段成立；整行未交段不冒充完成 | §2 25 行逐句回原件，13 in/12 partial/0 out；附加交付与 11 项历史反例重新运行见 §3。12 条 partial 各有具体缺段及 @B05/M3/M4/M5/@B06 去向；不要求其清零、不填 G 终态。所有 gate 的功能断言通过。 |
| 2 模块化 | 成立 | W 经 /api 到 S/routes→view→repository/纯函数，服务器无 web 反向 import，layout/snapshot/filter/sort-key 可直接 Node 运行，无 DOM。UI 生命周期/几何测量在组件，布局算法在纯函数；未为拆体积新加旁路层。代码后缀 >20000 B 为0，钩子 LIMIT=20000；两件大 JSON 是登记数据资产，不是生成代码绕过。 |
| 3 单一权威实现 | 成立 | 展示来源平台由 S/view:23 从 sort-key/B02 priority 生成；前端 displaySourceRow 只从该平台找有效行（同平台可有失效旧行，不能把此行选择误删）；黑名单拆分/去重只在 prefs:82，导出格式只在模态；快照仅 documents Map，角度仅 angles，SVG 直接取冻结原件，无第二份最近快照、覆写或后置迁移。§5 的多余防御不被美化为另一套应保留规则。 |
| 4 不给不存在输入加判定/回退 | **不成立** | M2S10-01 的 Page/store 指定部分已删净，但 §5 的 M2S12-01（保证数组后的再次补空）与 M2S12-02（已决定列数后的再次兜底）仍在。两类均有本轮真实生产链取证及仓外结构反证；不因测试绿而豁免。 |
| 5 修改空间/单一事实 | 成立 | 本轮核到 pageCount 来自 head 一处、wf 三字段只经 Page:150→store:261—263，pendingPage 仅在途状态；无“双写后清洗”；源标签来自 work_meta；列宽由 grid 实宽推导；角度按同一卡片键读取，token 与复制格式各一处。数组默认/列数防御按第4项单列修正，不新增第二状态或一份未来配置解决。 |

五项必须同时成立；第4项未成立，因此本轮不能全量 PASS，不构成 M2 收口前提。

## §5 结构面、视觉与新发现

### 5.1 M2S12-01：保证数组之后的消费端仍补空（阻断）

**位置**：W/waterfall-model.js:25、:35；W/WaterfallMasonry.vue:40；S/filter.js:13。冲突为最高要求第4项“不对上层已保证的不变量重复校验、不为不存在输入写回退”。这是同一类数组消费契约残留，合计一条阻断；不是说合法空数组应报错。

权威链逐处核到：

1. Page 的 items 初值本来就是 []（:62）；成功载荷只取 snapshot.head:30 产出的 slice 数组，经 Page:144/147 提交；`anchorWorkOf` 唯一生产调用 Page:156 传 this.items，Masonry 唯一宿主 Page:16 也显式传这个 items。不存在传 null/undefined 的生产路径，但 helper 仍 `(items ?? [])`，组件仍为遗漏 prop 造 `default:()=>[]`。
2. 每张卡的 sources 由 repository.sourcesOf:28 的 SQL all 产出数组，cardOf:53/76 原样承载，view 展示来源投影不移除 sources。displaySourceRow:35 却再次 `(card.sources ?? [])`。无展示来源的 null 判断是真实业务，**问题只指数组缺失补空，不指删除合法的“没有可用来源”结果或有效行选择**。
3. 黑名单唯一生产调用 view:21 传 currentBlacklist:39 的结果；后者必经 parseBlacklistPref:97，缺失偏好已经转 []，已有偏好经 validatePrefValue:46—53 保证数组 JSON。filter:13 却再次 `(blacklist ?? [])`，给无法从这条链到达的缺失数组提供“无过滤”成功替代。

**本席实测**（命令与原文；E/structure.txt、blacklist-boundary.txt）：

~~~text
$ node D:/tmp/b05-sr12-structure.mjs
REAL_CARD_SCHEMA={"status":200,"itemsArray":true,"count":3,"workIds":[1,2,3],"allSourcesArrays":true}
ARRAY_REPAIR_SITES={"anchor":["  const first = (items ?? []).find((c) => c.workId != null);"],"masonry":["    items: { type: Array, default: () => [] },"]}
ANCHOR_VALID={"nonEmpty":1,"empty":null}
ANCHOR_NO_PRODUCER_INPUT={"null":null,"undefined":null}
SOURCE_ROWS_REPAIR={"line":"  return (card.sources ?? []).find(","missingSources":null,"realSource":["Y","Y","Y"]}
REAL_MASONRY_INPUTS={"pageItemsArray":true,"propItemsArray":true,"parentColumns":6,"propColumns":6,"chosenColumns":6}
$ node D:/tmp/b05-sr12-blacklist-boundary.mjs
BLACKLIST_PRODUCER=[{"stored":null,"array":true,"value":[],"kept":[1,2]},{"stored":"<undefined>","array":true,"value":[],"kept":[1,2]},{"stored":"[]","array":true,"value":[],"kept":[1,2]},{"stored":"[\"touhou\"]","array":true,"value":["touhou"],"kept":[2]}]
BLACKLIST_REPAIR_SITE=["  const words = (blacklist ?? []).map((w) => String(w).toLowerCase());"]
BLACKLIST_NO_PRODUCER_INPUT={"nullKept":[1,2],"undefinedKept":[1,2]}
~~~

哨兵/缺字段调用只在仓外进程证明回退确实存在；不谎称服务端正常产生了这些坏字段，更不把它们当功能失败。阻断依据是**实际调用域已排除这些输入，下游却仍为其定义正常空结果**，与 M2S10-01 使用同一判据。已有 filter 单测调用 null 是人为输入，不构成生产者；它不能反向给无生产者的回退赋合法性。

**最小修法边界**：回到上述现有消费点，删除已保证数组的补空/default，不另造调用方、校验器、dev 断言、默认参数或“校验后 throw”保存它们；保留合法 []、parseBlacklistPref 对未配置值的唯一 [] 归一、无展示来源/无 anchor 的真实业务结果。相关测试应验证真实空集合与上游缺失归一，不能用人为 null 输入要求生产代码继续修补。无需改 API、数据库或引新文件；本席不代写。

### 5.2 M2S12-02：列放置重复修补已确定列数（阻断）

**位置**：W/layout-model.js:49 `const count = Math.max(1, columns | 0);`；唯一生产调用为 WaterfallMasonry.vue:76，传 `this.cols`。冲突为最高要求第4项。

生产者 columnCount:13—19 已将有效偏好正整数或断点表 1/2/3/4 变成确定的正整数；Masonry:51—52 只消费它。placeColumns 不读原始偏好、没有其他生产调用，却又把 null/0/负数修成 1。真实未配置偏好是由 columnCount 选择断点列数，不是将“已决定列数”缺失悄悄降成 1；两者职责不同。

**本席实测**：同一 `node D:/tmp/b05-sr12-structure.mjs`，公开 PUT 正常列数并挂载真实页面，运行原文：

~~~text
REAL_MASONRY_INPUTS={"pageItemsArray":true,"propItemsArray":true,"parentColumns":6,"propColumns":6,"chosenColumns":6}
COLUMNS_DOWNSTREAM_REPAIR=["  const count = Math.max(1, columns | 0);"]
COLUMN_PRODUCER_CASES=[{"pref":null,"count":3},{"pref":2,"count":2},{"pref":3,"count":3},{"pref":6,"count":6}]
COLUMNS_NO_PRODUCER_INPUT={"null":[{"column":0,"top":0,"bottom":10},{"column":0,"top":10,"bottom":30}],"zero":[{"column":0,"top":0,"bottom":10},{"column":0,"top":10,"bottom":30}],"negative":[{"column":0,"top":0,"bottom":10},{"column":0,"top":10,"bottom":30}]}
~~~

最后一行是仓外调用纯函数的结构反证，不声称这些列数能从 columnCount 到达 placeColumns。正常几何测试继续绿，恰说明多余分支不是维持合法行为的必要条件。

**最小修法边界**：placeColumns 使用已经确定的列数，删除这次夹取/32位强制转换；保留原有最短列放置与列数生产者的偏好/断点语义。不要在调用方再加一遍判断、另造非法输入生产者、添加新状态或新上限。只在现有布局职责内处理并复跑手写几何/长图/真实列数用例，不代写代码。

### 5.3 依赖、公开面和事实表示

- 单向链：Page 的 fetch 字面量均走 /api；routes 组合 view/repository/reveal 与既有 priority/gates；view 只编排排序/过滤/快照，纯函数未反向依赖 UI。layout 与 snapshot 可 Node 独立运行；preview-model 用 Vue.observable 是 UI 会话角度模型，不伪装成领域算法。
- M2 新建 JS 导出已逐函数搜调用：viewQuery/pageQuery/anchorWorkOf/displaySourceRow/cardInstanceKey/adaptiveForeground/sourceIdDisplay/statusBadge、布局五函数、外链两函数、角度两函数均有生产使用；不是只看返回对象键。relativeLuminance 私有，无非法颜色回退；SVG 无图标库。既有 M1 的 excludeDownloaded/onlyUndownloaded 目前只有有意义的领域单测消费，模式到谓词映射未锁，列观察，不能把其测试当 M2 已接线筛选的证据；本轮没有为它们新造端点或 UI。
- `verify-readers keys=861` 扫的是 export 函数返回对象键的属性名读点，按名字全局计数，区分 src/tests；不追踪具体对象、不全面查函数导出、Spread 不产键，所以 PASS 不能证明所有公开面、所有分支正确。本席从本轮工具副本仅追加 dump 得到 snapshot 的 freeze/seek/anchorByCurrent 与 view 的三个键共6个；currentHead/currentSnapshot 对应条目为空，确为删除这两个导出，不是漏扫当前对象。
- viewId 语义现在分属协议入口与快照存储：GET 不接受“挂回”身份；POST 唯一缺身份拒绝并 String 化，view 仅透传，freeze 决定缺省新建/已有文档替换。没有第二份身份仓库或先写后修。GET ghost 的覆盖本轮由自造公开端点探针补验，未依赖被删的旧断言。
- 同一事实核查：displaySource 平台由服务端供给；row 匹配用于同平台多行的有效记录；黑名单 split/dedupe 与 copy 格式各一处；旋转键一处、angles 一处；pendingPage 与 wf.page 分别为在途目标和已提交页；pageCount 唯一来源 head。无平均高度裁剪第二路径、open 事件旁路、第二最近快照状态或后台迁移修正。

### 5.4 视觉逐构件与测试盲区（观察项，不占阻断数）

本轮直接读取冻结原件 L63/L64/L66，另跑 `node D:/tmp/b05-sr12-visual.cjs`（exit0，VISUAL_PROBE_PASS），并对照真实计算样式：

| 构件 | 原件与当前核对 | 结论 |
|---|---|---|
| 比例/网格/卡片 | L64 比例高度；L66 紧凑卡与约8px间距，当前 tokens gap8/radius4/background #dcdcdc，实宽误差0 | 当前相符；24px 旧布局间距未进入 waterfall 组 |
| .posts-image-type | L66 默认 rgba(0,0,0,.4)，light 为 rgba(255,255,255,.4)；padding2px 4px/左下4px/blur10px同源 | 当前 token 语义正确；原件该构件未指定字色，当前不设 color、继承主题，不自造字色 |
| .posts-image-wh | L66 padding0 8px、font14、白字、黑.4遮罩、右上4px | 相符 |
| hover动作条 | L66 bottom/right0、width100%、padding2px、black.4、blur10px、opacity/visibility/transition .4s；当前继承 | 真实 hover 开闭及旋转后层级通过 |
| 右键/黑名单chip | 单一真实 v-menu、按坐标开/Esc关；v-chip label/small/outlined/close，原件同类构件 | theme 只注册模板所用构件；描边/透明背景实值通过 |
| 旋转 | SVG d 逐字等于冻结原件:2469；深浅前景取原件已有值 | 亮底实值与暗底单测通过，图像输入边界已注明 |
| 其余新增面 | waterfall.* 仅用既有 #c2e7ff/#001d35/#fff/#bbb 等；未从 shell 的 #1976D2 扩散新色到 waterfall | 当前没有另造配色体系；既有 shell palette 缺口仍属既有观察 |

`single-representation.test.js` **不能发现 token 语义错配**。本席只在内存将 card 的 `var(--wf-mask-light)` 换成 `var(--wf-mask)`，不含字面色/不改 gap 的锁仍会通过，输出 `WRONG_TOKEN_STILL_PASSES_LITERAL_LOCK=true`；没有写源码造红。当前正确性靠原件语义核对及 B05-R5 计算样式断言共同支撑，不把该锁夸大成完整视觉验收。

其余观察：snapshot.js:6、snapshot-scope.test.js 顶注仍有 GET viewId 的过时文字，preview.spec.js:35 仍说发 open 事件；实物与本轮运行已核清，按派单不因措辞/文档不一致阻断。最大 main.js 19923 B（余77B）是后续改动空间提醒，未超限不要求本轮预拆。tag-cn.json 是来源登记的纯词典数据，方案 §8.9 对数据文件处理与钩子扩展名口径吻合；**构成“生成代码绕过限制”不成立**：没有把可执行逻辑移入 JSON 或生成压缩代码逃避阈值。

## §6 gate 原文（中断续接后重新亲跑）

本节使用本次续接新跑的结果，不复用 §1—§5 所依据的上一段 gate。完整原始 stdout/stderr、退出值、开收尾 400 件清单与指纹保存于 `E/gate-final-*`；正文下列测试输出为末段原文，未列出的完整输出仍在证据目录。长任务经 D:/tmp/launcher.cjs 启动本轮 runner，Node、Playwright、四校验器顺序执行；TEMP/TMP、临时数据库、输出均指向 D:/tmp。未改 playwright.config.js、产品代码、测试、阈值、方案或既有报告。

### 6.1 Node

~~~text
$ node --test
ℹ tests 938
ℹ suites 0
ℹ pass 937
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 21161.2865
EXIT=0
~~~

首跑即通过，没有出现 artifacts/B03/snapshots 历史副本路径假红，未重跑，也未忽略任何失败。历史副本被默认发现会限制该命令对候选的归因精度；遇到时必须留首跑与重跑原文、核明失败路径，不能预先豁免所有 exit 1。本次结果不依赖该例外。

### 6.2 Waterfall e2e

~~~text
$ node node_modules\@playwright\test\cli.js test tests/e2e/waterfall --output=D:/tmp/b05-sr12pw2
[WebServer] (node:36100) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)
Running 44 tests using 7 workers
  ok 42 [chromium] › tests\e2e\waterfall\paging.spec.js:215:1 › 118/119 乱序刷新不得回滚视图，加载更多仍可用 (1.8s)
  ok 43 [chromium] › tests\e2e\waterfall\paging.spec.js:274:1 › 118/119 已销毁首屏实例的迟到响应不回写共享视图，加载更多仍可用 (1.8s)
  ok 44 [chromium] › tests\e2e\waterfall\paging.spec.js:332:1 › 118/119 两页签各自冻结分页：第二页签首次加载不使第一页签分页过期 (1.9s)
  44 passed (57.0s)
EXIT=0
~~~

本次未出现 15199 被残留 main.js 占用，无端口冲突重试。全部 44 条已完成并打印 ok 后，CLI 仍等待自己启动的 webServer 退出。本席核对日志 `[WebServer] node:36100`、进程路径 `C:\Program Files\nodejs\node.exe`、启动时间 `2026-11-16T12:25:17.4085305+08:00` 与本轮开始时间，才清理这一个已完成测试的辅助服务；没有中断测试/审核，也没有清理其他服务。随后 CLI 打印上述汇总并 exit 0，处置原文见 `E/gate-final-cleanup.txt`。

功能断言可信；本机无人干预自动收尾仍有环境限制，57.0s 含收尾等待。不把只有 passed 行、尚未退出的进程提前记为 gate 成功。既有 proof 截图钩子自动写 B03 截图目录属于命令副作用，本席未人工改图或还原；src/tests 的 400 件字节守恒另行核实。

### 6.3 四支校验器

~~~text
$ node tools/verify-batch-plan.mjs
PASS V1–V7
EXIT=0
$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
EXIT=0
$ node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05
EXIT=0
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=861
EXIT=0
~~~

四条均首跑通过。keys=861 的口径与局限沿用 §5.3：它不是不可达分支/重复修补的证明器，不能覆盖 §5 两条人工结构判定。

### 6.4 体积机检

~~~text
$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
FullName                                                      Length
--------                                                      ------
D:\program files\tools\codeg-YDP\src\server\pinyin-table.json 266981
D:\program files\tools\codeg-YDP\src\server\tag-cn.json       388749
ALL_COUNT=2
CODE_COUNT=0
~~~

CODE_COUNT 仅按钩子约束的 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 过滤。裸命令列出两份 JSON 数据资产，不误计代码超限；未改 LIMIT=20000。

### 6.5 指纹与报告保全

本次续接开始与收尾均亲跑同一命令，和 §1 原开审、派单所记候选一致：

~~~text
$ node D:/tmp/b05-fp.cjs
开审：
FILE=400 BYTES=26496
SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
收尾：
FILE=400 BYTES=26496
SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
FILES=400
START_END_CHANGED=0
~~~

两件整改源码的 250ms 观测区间为 04:24:55—04:26:15 UTC，changes=0；不把这种取样声称为能排除任意瞬时改写。完整候选开/收尾逐文件 SHA、mtime 和 git status 已归档。追加前还验证报告字节与续接开始备份完全一致，原文：

~~~text
GATE_ARCHIVE_FILES=24 SOURCE_FILES=400 SOURCE_CHANGED=0 EXISTING_REPORT_UNCHANGED=true
~~~

§1—§5 未重写；此前临时证据原样持久化到 E/，本次 gate 单独以 gate-final- 前缀保存，不覆盖旧证据。待 §7 追加完毕后只替换首行 PENDING 为最终结论。

## §7 结论

**SECOND_REVIEW_FULL: FAIL/2。** §2—§5 的判定与本次 gate 没有冲突：25 行为 13 in／12 partial／0 out，已声明功能、附加交付、M2S10-01 指定整改、r8 四项及 r6 七项反例复测通过；本次 Node 0 fail、e2e 44 passed、四校验器 PASS、CODE_COUNT=0，候选字节与原开审一致。但最高要求第4项仍未成立，不能以功能与 gate 通过代替结构判定。

阻断仅计既有 §5 两条，不把同族多个位置重复计数：

| 编号 | 位置与冲突项 | 实测与最小修法边界 |
|---|---|---|
| M2S12-01 | W/waterfall-model.js:25/:35、WaterfallMasonry.vue:40、S/filter.js:13；第4项 | 上游真实输出与唯一调用链保证数组，下游仍将不存在的缺字段输入修成正常空集合。实测原文见 §5.1/E/structure.txt、blacklist-boundary.txt。只删这些消费点的重复补空/default，保留合法 []、未配置偏好唯一归一与无来源/无锚点的真实语义；不加新校验、调用方、旁路或文件。 |
| M2S12-02 | W/layout-model.js:49；第4项 | columnCount 已产出正整数，placeColumns 仍用 Math.max/位运算修成另一份列数，非法列数没有生产者。实测见 §5.2/E/structure.txt。直接消费已确定列数，保留偏好/断点与最短列算法，不在调用方重加判断或另造状态/上限。 |

观察项不占阻断数：§5.3 的既有 M1 纯谓词测试消费边界、§5.4 的视觉锁语义盲区/过时注释/体积余量，以及 §6 的本机辅助服务自动收尾限制。均不改记为功能缺漏，也不因文风或记录措辞新增阻断。

本次续接仅补跑 gate、追加 §6—§7 并更新首行；原 §1—§5 字节保留，未重判或重写。报告与证据目录之外没有人工仓内写入，临时文件仅在 D:/tmp；未 commit/checkout/stash，未改阈值或配置。gate 自动截图副作用已披露。未新增与 gate 结果冲突的功能结论。

**全量 PASS 才构成 M2 收口前提；记账回填由主控组织。** 本轮 FAIL/2 不构成 M2 收口或可交记账结论，不填 G 行终态。

FAIL/2
