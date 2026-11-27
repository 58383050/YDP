SECOND_REVIEW_INCREMENTAL: FAIL/3

# B05 施工 M2 · 二审增量 r2

判据为本轮派单的五项最高要求及现行两段收口口径。原 12 项中，11 项的原阻断原因已闭合，M2S-08 尚未闭合；另发现两个整改引入的问题。按独立原因共计 3 个阻断，见 §3。所有指定 gate 已亲跑；绿 gate 不覆盖下面的反例。本轮不重判 25 条全量义务、不填 G 行终态。

## §1 增量资格、候选与改动面

### 1.1 基线与适用范围

基线是同一审核会话的 m2-second-review-r1.md（SECOND_REVIEW: FAIL/12），不是施工方/一审结论。亲读整改 r2/r2b、交付报告、seq 表、方案变更 r2 及其一审 r1/r2、既有探针和 gate 输出；逐一打开相应产品文件、测试、直接调用方。mtime 枚举另发现 plan-change-r2-review-r3.md，已读，但没有以其 PASS 替代审核。

ledger/README.md:126—129 的 I1—I4 中，本轮实际新增单测文件、修改接口与返回字段，按一般 I4 会触发全量。**本次用户当前明确指定“本轮只判 12 条及新问题、不重跑 25 表、PASS 后再全量”，故按该较高优先级指令执行增量。**本报告不能充当补全量或收口报告。

I1 的证据边界：现有 git 工作树含累计改动和未跟踪目录，r1 报告只载总指纹，未提供可据以复原的 r1 逐文件 manifest；不能把 git diff 或 mtime 冒充两候选的精确字节差异集。本轮已把整改声明、下面 29 个现存文件、两项删除及其调用链纳入复核；审核开始/结束另对当前 397 文件逐文件 SHA/大小/mtime 比较，以核查本轮没有暗改。未据此宣称历史差异集的精确等集证明已经完成，也不授予增量 PASS。I2 的亲跑及既有红态支持范围见 §5/§6；I3 的实际消费链与反例见 §2/§3。

未改动面沿用清单（沿用 r1，不重新给全量结论）：

- §2 中除 24/36/38/42 外的 21 行义务切分：2、5、6、14、15、17、18、19、20、21、22、25、32、41、43、47、48、51、57、75、1040；本轮仅核计数、缺段登记与整改涉及的消费者。
- §3 中 posts-image-type 两主题同源取值、原件未给该构件单设字色的结论；本轮新增视觉复核集中于 chip、旋转图标及底色表示。
- §4 中领域分层、展示来源及有效行、黑名单导入权威、JSON 数据豁免；本轮检查各自被整改触及的链，不重审无改动规则。
- §7 对一审旧项的独立结论中未被本轮改动触及的部分；不把整改报告的“全闭合”作为证据。
- §8 深色主题两条 fixme 按原条件挂账至 M3，仍须在存活主题触发面恢复原断言，不能凭本轮 waterfall 绿态算已恢复。

### 1.2 实跑指纹

开审及收尾亲跑 node D:/tmp/b05-fp.cjs 均为：

~~~text
FILE=397 BYTES=26286
SHA=6016dd1ff3a16b2d56beca143ba641362ec591c03ef0fcb55d5421cb19c55de8
~~~

与派单完全一致。BYTES 是该指纹脚本的清单字节数，不是全部源码体积之和。方案另实核：145871 B / 773 行 / SHA256=c4c0e3682a71e0f4c55081114c82641a1efac5c3de2de84d956af8bd2070e256。

### 1.3 git status 与 mtime 枚举

亲跑 git status --porcelain -- src tests 共 110 行，是相对 HEAD 的累计状态，不能称为“r2 改了 110 件”。与本轮直接相关的原文为：

~~~text
 M src/web/shell/theme.js
 M src/web/shell/tokens.json
?? src/server/tag-cn.json
?? src/server/waterfall/
?? src/web/waterfall/
?? tests/e2e/fixtures/waterfall-env.js
?? tests/e2e/waterfall/
?? tests/integration/waterfall/
?? tests/unit/waterfall/
~~~

再亲跑 Get-ChildItem src,tests -Recurse -File，以 LastWriteTime >= 2026-11-16T01:00:00 筛选（本地 UTC+08:00），得到下列 29 个现存文件。时间只作候选定位证据，不作历史 diff 证据。

| 文件（相对仓根） | B | mtime（11-16，本地） |
|---|---:|---|
| src/server/waterfall/filter.js | 2029 | 01:19:40.953 |
| src/server/waterfall/prefs.js | 5373 | 01:19:46.420 |
| src/server/waterfall/repository.js | 5217 | 01:19:18.351 |
| src/server/waterfall/routes.js | 5032 | 01:19:21.254 |
| src/server/waterfall/snapshot.js | 4014 | 01:19:11.366 |
| src/server/waterfall/view.js | 3987 | 01:19:14.588 |
| src/web/shell/theme.js | 1646 | 01:17:11.018 |
| src/web/shell/tokens.json | 2369 | 01:17:44.931 |
| src/web/waterfall/BlacklistModal.vue | 6891 | 01:24:36.977 |
| src/web/waterfall/CardActions.vue | 4172 | 01:17:51.567 |
| src/web/waterfall/CardContextMenu.vue | 2459 | 01:43:20.510 |
| src/web/waterfall/external-links.js | 1403 | 01:18:39.204 |
| src/web/waterfall/layout-model.js | 3539 | 01:18:22.538 |
| src/web/waterfall/preview-model.js | 1511 | 01:18:05.615 |
| src/web/waterfall/WaterfallCard.vue | 3659 | 01:18:44.316 |
| src/web/waterfall/WaterfallMasonry.vue | 4495 | 01:18:28.837 |
| src/web/waterfall/waterfall-model.js | 5167 | 01:17:41.001 |
| src/web/waterfall/WaterfallPage.vue | 10607 | 01:36:46.127 |
| tests/e2e/fixtures/waterfall-env.js | 7757 | 01:38:58.118 |
| tests/e2e/waterfall/blacklist.spec.js | 4652 | 01:24:41.307 |
| tests/e2e/waterfall/rotate-download.spec.js | 5914 | 01:50:06.174 |
| tests/e2e/waterfall/tag-display.spec.js | 4924 | 01:57:56.402 |
| tests/e2e/waterfall/waterfall.spec.js | 19941 | 01:39:49.771 |
| tests/integration/waterfall/prefs-restart.test.js | 4673 | 01:19:57.147 |
| tests/integration/waterfall/routes.test.js | 5200 | 01:40:58.615 |
| tests/unit/waterfall/external-links.test.js | 1466 | 01:19:32.861 |
| tests/unit/waterfall/filter.test.js | 2588 | 01:19:40.954 |
| tests/unit/waterfall/layout-model.test.js | 3362 | 01:20:14.434 |
| tests/unit/waterfall/waterfall-model.test.js | 3094 | 01:25:07.203 |

另外实核删除 web/waterfall/tag-cn.js 及 tests/unit/waterfall/tag-cn.test.js；新建的 waterfall-model.test.js 已在上表中。不存在 m2-fix-r2c 文件，不以未交付记录作证据。

记录层枚举：

| artifacts/B05/ 下文件 | B | mtime（11-16，本地） |
|---|---:|---|
| plan-change-r2.md | 7046 | 01:14:47.749 |
| m2-fix-r2.md | 22471 | 01:55:00.162 |
| m2-fix-r2b.md | 7054 | 01:59:19.226 |
| m2-seq-table.md | 13115 | 02:12:51.889 |
| m2-report.md | 22515 | 02:12:57.593 |
| plan-change-r2-review-r2.md | 14034 | 02:17:37.225 |
| construction-plan.md | 145871 | 02:18:42.600 |
| plan-change-r2-review-r3.md | 15878 | 02:23:23.485 |

## §2 原 12 条逐项闭合

以下 E2E/单测均在本轮指定整套命令中亲跑；另有独立浏览器探针，输出见 §5。位置省略前缀时，Vue/模型位于 src/web/waterfall/，服务端位于 src/server/waterfall/，E2E 位于 tests/e2e/waterfall/。

| 原项 | 结论 | 当前位置 | 亲跑证据与说明 |
|---|---|---|---|
| M2S-01 | 已闭合 | m2-seq-table.md:13—37、:39；m2-report.md:60、:83、:98；方案:527、:529、:577 | 机械统计 SEQ_ROWS 25 / UNIQUE 25 / in=13 / partial=12 / out=0 / 不符=0，报告 §6 一致。24/38 因页级 reveal 真修好转 in；42 因长图窗口真修好转 in；36 只修定位段，缺内置预览仍 partial。当前记录已写“分工差异已由方案变更 r2 裁定”，不是仍写待裁定。只确认此项记录与修复对应，不以计数证明全量功能完整。 |
| M2S-02 | 已闭合 | shell/theme.js:9—13；CardContextMenu.vue:5—17、:50—77；WaterfallPage.vue:38 | theme 仅注册实际使用的 VApp/VAppBar/VBtn/VMain/VMenu/VList/VListItem/VListItemTitle/VChip；全 src 只有一个 v-menu。waterfall.spec.js:45 真实断言右键前容器 count=0，随后按点击坐标开、项点击关、Esc 关。独立探针 MENU_INITIAL=0，首次菜单 x=58/y=106，再次右键重定位 x=258/y=206、count=1，排除每卡复制及无法重开。 |
| M2S-03 | 已闭合 | layout-model.js:41、:59；WaterfallMasonry.vue:72—85、:108；unit/layout-model.test.js:23 | virtualWindow 全 src 零命中；placeColumns 累计各列 top/bottom，visibleFlags 与视口相交，Masonry 只消费这一组结果。没有找到第二处平均高度裁剪路径。单测预期为手写坐标；waterfall.spec.js:326 真滚进 800x16000 长图内部且验尺寸。独立探针 LONG_VISIBLE_HOLES=[]。 |
| M2S-04 | 已闭合 | WaterfallPage.vue:215—220 → routes.js:97—104 → view.js:60—61 → repository.js:103—110 | pageKey 贯穿既有链；仓库仅匹配该页，匹配不到返回 null，端点 404。waterfall.spec.js:354 播种 p0/p1 两个独立登记文件并逐次比较 spawn 完整参数。独立缺 p1 文件探针 MISSING_PAGE={"status":404,"body":{"error":"local_file_not_found"},"spawnCalls":0}，未借 p0 回退。 |
| M2S-05 | 已闭合 | waterfall-model.js:42；preview-model.js:14—25；CardActions.vue:71；WaterfallMasonry.vue:116 | 唯一角度状态仍为 angles，以共同 cardInstanceKey(workId＋pageKey) 读写；无第二角度表。rotate-download.spec.js:63 验 p0 90°而 p1 none，再各自累计。独立/既有探针当前结果为 [matrix(0,1,-1,0,0,0),none]，没有同作品两页联转。 |
| M2S-06 | 已闭合（原字段缺失） | snapshot.js:19、:40；WaterfallPage.vue:22、:134—135 | 最终页数由快照 pageCountOf 产生，head 序列化，前端使用同一出料值。waterfall.spec.js:279 实测 45 张：首屏 40/pageCount=2/入口出现，单击后 45/末页入口消失。新追加链另有重复提交缺陷，独立计 M2S2-01，不能拿本行闭合掩盖。 |
| M2S-07 | 已闭合 | WaterfallPage.vue:13、:116、:153—165 | seekTo catch 写既有 refreshError；state='error' 的赋值仍只有首屏入口。waterfall.spec.js:303 注入 HTTP500 后旧 40 张保留、提示原因、重试 45 张并清提示。独立探针 state=ready/page=1/items=40/error=HTTP500，旧卡还能旋转，再恢复到 page=2/items=45。 |
| M2S-08 | **未闭合** | external-links.js；已删 tag-cn.js；routes.js:45—53、:90—92 | 四函数 tagHref/loadTagCN/tagTextOf/tagTextsOf 在 src 均 0 命中；tag-cn.js 已不属 M2，方案实际改为 M4。端点实取 200/11790 键，但生产调用方仍为 0；只删函数没消除同一零消费职责，见 M2S2-02。 |
| M2S-09 | 已闭合 | prefs.js；BlacklistModal.vue:121—122 | src 中 exportBlacklist 为 0 命中；删除的是仅供单测的服务端版，保留生产 UI 的 String/map/join 换行复制。blacklist.spec.js:19 真操作剪贴板、添加/删除/导入及视图重建，未给已删版本补假消费者。 |
| M2S-10 | 已闭合 | filter.js；waterfall-model.js:90—94 | src 中 DELETED_LABEL/isDeleted/deletedLabelOf 均 0 命中；服务端无消费者的判定/文案已删，生产 statusBadge 保留。waterfall.spec.js:207 的 B05-R5 用例在 :229/:231 对真实在盘/已删除两卡角标断言绿；不是只保留测试版。 |
| M2S-11 | 已闭合 | BlacklistModal.vue:16—27、:179；shell/tokens.json | 回到 v-chip label/small/outlined/close，唯一局部定制为原件 L66 margin-bottom:4px；chipBackground 在 src 为 0 命中。blacklist.spec.js:19 比较真实 transparent 背景、1px solid 边框、close 构件并操作移除，非只验 v-chip 标签存在。未把 #1976D2 作为新面配色。 |
| M2S-12 | 已闭合（图形及准确归属） | CardActions.vue:26—28、:42—43、:60—63；waterfall-model.js:74；rotate-download.spec.js:46；m2-seq-table.md:45—46；m2-fix-r2.md:168 | 亲提取冻结原件:2469 与产品 path 比较：SVG_EQUAL True、两侧均 416 字符；内联 currentColor，无图标库。当前亮底浏览器实值 rgb(0,29,53)，纯函数暗底实值 #fff。**这不是实际封面图像明暗验收**：当前只有固定占位底色，seq 表及整改单明确真实图像明暗消费待 @B06，不能预支完成。新添非法输入回退另见 M2S2-03。 |

计数：已闭合 11 / 未闭合 1；同一残留端点只在 M2S2-02 计一次阻断，不重复累计。

## §3 发现清单与五项判据

### M2S2-01 · 阻断：重复点击加载更多，把同一页追加两次

- 位置：WaterfallPage.vue:23、:128—136、:153—169；waterfall.spec.js:279—298 只覆盖一次点击。
- 原件依据：G_CURRENT_EFFECTIVE_CLEAN.json 中 G-CAND-118/119 保留合法加载更多，按当前冻结稳定序列连续取逻辑页；G-CAND-121 成功提交必须与目标页/版本一致，G-CAND-122 冻结成员/顺序映射。不是要求新增后台机制或未来页码面。
- 本轮亲跑：45 张已发布作品，首屏 40；仅把现存 /page 响应延迟 400ms，再对可见“加载更多”按钮 dblclick。两次都读取当前 page+1=2，并分别 append；实际输出 DOUBLE_MORE={"items":50,"unique":45,"page":2,"pageCount":2}、PAGE_REQUESTS=2。五张末页卡各追加了两次，同一 cardInstanceKey 也重复，属于真实浏览重复。
- 为什么阻断：整改把加载更多接通后新增的可达错误；整套 35 绿不能证明追加过程正确。不是“可能并发”的猜测，现有用户动作已复现。
- 修法边界：在既有 loadMore/seekTo 提交职责内处理同一目标的在途/完成关系，保证同页只提交一次，并在原测试面覆盖重复点击；不要在追加之后靠 Set 清洗、再造一份作品/页状态或另加兼容旁路。本报告不代写代码。

### M2S2-02 · 阻断（M2S-08 残留）：翻译端点仍只有验收脚本消费者

- 位置：routes.js:45—53、:90—92；tests/e2e/waterfall/tag-display.spec.js:29；方案:227、:336、:527。
- 原件依据：最高要求 4“不放无调用方的公开面”；r1 M2S-08 已明确 TEST_ONLY 不能使零生产消费子图合格。允许 partial 并归属 M4，不等于允许为该未来消费者预置公开面。
- 本轮亲核：src/web 的 tag-cn 命中为 0，tag-cn.js 与三个公开函数都已删；GET /api/waterfall/tag-cn 唯一外部调用仍是 E2E page.evaluate 直取及审核探针。亲取结果 TAG_ENDPOINT=200 KEYS=11790，证明可调用，不能证明产品消费。verify-readers keys=866 只扫描返回对象键，本来也不证明路由/函数导出的生产消费。
- 与方案审核的差异：plan-change-r2-review-r3.md:71—72 把 E2E 直接请求认作“真实消费者”，据此称非零消费。本轮不采信该推论；同样的理由若成立，上一轮四函数的单测也能自证保留，与已确定口径矛盾。用户当前要求核“是否留下零消费者端点”，未给本端点第 4 项豁免。
- 为什么阻断：当前文本如实写“生产消费 M4”只闭合记录一致性，没有改变代码职责。修法应让公开端点与真实消费职责同批出现；数据文件、来源登记与旧行为复现可继续留存，不要求本轮为保端点造标签面/假调用。

### M2S2-03 · 阻断：为实际不存在的非法底色输入建立回退与公开测试面

- 位置：waterfall-model.js:48—75；CardActions.vue:60—63；tokens.json:94；tests/unit/waterfall/waterfall-model.test.js:38。
- 原件依据：最高要求 4“不对上层已保证的不变量重复校验”“不为以后可能写回退”。REQ-D019-1 需要图像明暗前景，并没有提出非法 CSS 颜色降级业务。
- 实际调用边界：生产仅 CardActions 传入固定 WF.cardBackground="#dcdcdc"；没有表单、网络颜色或图像亮度作为本函数输入。暗底合法分支是当前纯函数机制的测试，并不据此要求预建任意非法颜色容错。
- 新增代码却解析多种字符串、检查 channels/长度/有限值、钳制范围，明确写“无法解析的底色按暗底处理”；单测专门把 'not-a-color' 锁成 #fff。亲跑结果 {"light":"#001d35","dark":"#fff","invalid":"#fff","invalidLuminance":"NaN"}。非法输入没有生产来源，回退也不是原件语义。
- relativeLuminance 还被导出为公开函数；除同模块内部调用外，外部 import 只有该单测，CardActions 只消费 adaptiveForeground。内部数学可保留在既有职责，不必为测内部步骤扩大公开面。
- 为什么阻断：这是本轮新增的无依据防御路径/测试契约，不是已有正常明暗算法不够健壮。应让实现匹配真实输入边界，去掉无消费需要的公开导出与非法输入降级锁；不要用未来图像接线给当前回退找理由，也不要求制造当前不存在的图像输入。

### 3.4 五项逐条结论（本轮触及面）

| 最高要求 | 成立/不成立及理由 |
|---|---|
| 1 功能完整 | **不成立**。原字段/长图/页级动作已修，partial 归属不要求清零，但当前合法加载更多真产生重复（WaterfallPage.vue:133、:169；M2S2-01）。25 行计数正确不能补此行为缺口。 |
| 2 模块化 | **成立（增量面）**。页面取 API，routes 装配 view/repository/纯函数；未新增产品层/补丁文件。layout-model、waterfall-model 无 DOM 依赖，可由 node --test 独立测试；external-links 的 window.open 属既有 UI 动作适配职责。钩子扩展名口径 CODE_COUNT=0，最大本轮 E2E 19941 B。裸命令两个 JSON 数据文件延续方案 §8.9 数据豁免，没有本轮生成代码绕过大小上限。 |
| 3 禁止补丁套补丁 | **成立（增量面）**。页级身份由 cardInstanceKey 统一，角度只有 preview-model 的一份 angles；导出格式和删除文案各删掉无生产消费的一份（BlacklistModal.vue:122；waterfall-model.js:90）。窗口改回既有布局职责，没有保留平均算法再覆写。 |
| 4 不给不存在的东西加判定 | **不成立**。四个原函数删除正确，但零生产消费端点仍在 routes.js:91；亮度新增非法颜色回退与仅供单测的公开导出（waterfall-model.js:48、:62、:72—75），见 M2S2-02/03。 |
| 5 修改空间/单一事实 | **成立（本轮查到的静态表示）**。workId＋pageKey 共用键函数，pageCount 从快照产生/序列化，页面不再用当前页长度猜；chip 死令牌已删。没有发现新增第二套角度表/业务规则/视觉常量。M2S2-01 是同一实现的重复提交错误，未另虚计一条“第二套实现”。 |

不另阻断：固定占位底色改为 #dcdcdc 与冻结 gainsboro 等值；不要求为了拼出“深色浏览器分支”给不存在的真实图像加伪数据消费。真实封面明暗仍欠验收，应按登记在 @B06 实际接线后验，不能用这两个纯函数结果回填该完整义务。

## §4 方案与代码一致性

| 位置 | 当前原文要点与实物核对 | 结论 |
|---|---|---|
| §9:527 M2 产物 | 列有 tag-cn.json；tag-cn.js 仅在“随 M4，见下条”注记中，不作为 M2 交付物；出口为词典/端点可用性、复现与缺席反证 | **一致**。当前无 web/waterfall/tag-cn.js，不因行内仍出现该名字而机械判“仍建于 M2”。 |
| §9:529 M4 产物 | 明列 tag-cn.js＋tests/unit/waterfall/tag-cn.test.js（变更 r2 由 M2 移入）；并要求展示及译文四态 E2E | **一致**。PC2R2-01 关于同一构件两次建批的具体矛盾已消除。只是未来归属，未声称当前已实现。 |
| §5.1:227 端点 | 明写“M2 建（M2 期由 e2e 直取证可用），生产消费方 WW/TAGCN 随 M4 详情标签区接线” | **记录与代码一致**，不再隐去端点已建事实；但事实本身触发第 4 项，M2S2-02，不能以计划已写而豁免。 |

配套 §7:336 的“落点列”现在也写纯函数/展示随 M4、M2 只落数据与端点，与验法列、§6.1:285、§10.3:577、单测预算:695 一致。m2-seq-table.md:29 和 m2-report.md:98 已把分工差异改为方案变更 r2 已裁定。历史整改单的未裁定描述保留为当时记录，不要求倒改历史。

独立复核与计划一审 r3 的关系：采信其指出的三处实际文本修正、文件字节及建批矛盾闭合；不采信“验收脚本调用足以消除零生产消费公开面”的判断。这里没有用文本一致性冒充五项同时成立。

## §5 gate 亲跑及独立探针原文

### 5.1 指定命令

npm 用 npm.cmd 入口（同一个 npm build 脚本）；所有以下命令均在本轮亲跑。node 裸测没有复现 sessions.test.js 的 waitFor timeout。

~~~text
$ npm.cmd run build
✓ 597 modules transformed.
rendering chunks...
computing gzip size...
../../dist/web/index.html                   0.44 kB │ gzip:   0.32 kB
../../dist/web/assets/index-DswPxqr1.css  762.31 kB │ gzip:  92.88 kB
../../dist/web/assets/index-BPqTe2RZ.js   354.25 kB │ gzip: 105.79 kB
✓ built in 25.64s
EXIT=0

$ node --test
ℹ tests 936
ℹ suites 0
ℹ pass 935
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 19215.8446
EXIT=0

$ node node_modules\@playwright\test\cli.js test tests/e2e/waterfall
  ok 32 [chromium] › tests\e2e\waterfall\waterfall.spec.js:279:1 › 118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料） (1.5s)
  ok 33 [chromium] › tests\e2e\waterfall\waterfall.spec.js:303:1 › 121 跳页失败保留旧页并给出原因（与刷新失败同一提示位） (1.6s)
  ok 34 [chromium] › tests\e2e\waterfall\waterfall.spec.js:326:1 › 664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0 (1.8s)
  ok 35 [chromium] › tests\e2e\waterfall\waterfall.spec.js:354:1 › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0） (516ms)
  35 passed (56.6s)
EXIT=0

$ node tools/verify-batch-plan.mjs
PASS V1–V7
$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=866

$ node D:/tmp/b05-fp.cjs
FILE=397 BYTES=26286
SHA=6016dd1ff3a16b2d56beca143ba641362ec591c03ef0fcb55d5421cb19c55de8

$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
src/server/pinyin-table.json 266981
src/server/tag-cn.json       388749
ALL_COUNT=2
CODE_COUNT=0
~~~

四校验器各 exit=0；CODE_COUNT 按钩子 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html 筛选，两个 JSON 不在该扩展名集合。.git/hooks/pre-commit:5 LIMIT=20000 未改。

E2E 环境处理如实记录：启动前仅在命令子进程清除 HTTP_PROXY/HTTPS_PROXY/ALL_PROXY，NO_PROXY 设为 localhost,127.0.0.1，并在 PATH 前补已安装 Node 目录。本轮第一次运行已打印 35 条 ok，但长时间停在 WebServer 收尾；该次被中断，exit=1，**不算 gate 通过，也没有用施工方的 35 passed 替代**。重跑同一命令也在全部 35 条 ok 后等待收尾，停止的仅是该次 [WebServer] 明示的自启动进程 65160（Stop-Process -Id 65160），随后 CLI 自行给出上述 35 passed、exit=0。无改配置、无跳测试、无中断测试断言。读取本机 Playwright runner/coreBundle 可见 Windows teardown 走杀进程树并等待 close；未把具体系统阻滞原因猜成产品缺陷，也未声称本轮 E2E 无需环境收尾干预。

### 5.2 独立浏览器/纯函数探针

除已读施工证据外，本轮使用 Node stdin 内存脚本另起真实 waterfall-env 服务/临时库及 Chrome；finally 关闭浏览器并 env.close() 清理夹具，无落仓探针文件。实际输出：

~~~text
MENU_INITIAL=0
MENU_FIRST={"x":58,"y":106,"width":128,"height":64}
MENU_REANCHOR={"count":1,"ctx":{"x":258,"y":206}}
MISSING_PAGE={"status":404,"body":{"error":"local_file_not_found"},"spawnCalls":0}
LONG_VISIBLE_HOLES=[]
SEEK_FAIL_STATE={"state":"ready","items":40,"page":1,"error":"HTTP 500"}
OLD_CARD_INTERACTIVE=matrix(0, 1, -1, 0, 0, 0)
SEEK_RECOVERY={"items":45,"page":2,"error":""}
SEQ_ROWS 25 UNIQUE 25 COUNTS {"partial": 12, "in": 13}
SVG_EQUAL True FROZEN_LEN 416 PRODUCT_LEN 416
{"light":"#001d35","dark":"#fff","invalid":"#fff","invalidLuminance":"NaN"}
~~~

最后一次专门复现追加问题及端点，exit=0：

~~~text
DOUBLE_MORE={"items":50,"unique":45,"page":2,"pageCount":2}
PAGE_REQUESTS=2
TAG_ENDPOINT=200 KEYS=11790
~~~

对应可复跑的命令体（仓根 PowerShell；标准输入，不写脚本；浏览器临时资源由 finally 清理）：

~~~powershell
@'
import { chromium } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from './tests/e2e/fixtures/waterfall-env.js';
const env = await startWaterfallEnv();
let browser;
try {
  await seedWaterfall(env, { count: 45 });
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  await page.goto(env.baseUrl);
  await page.waitForFunction(() =>
    document.querySelector('.waterfall-page')?.__vue__?.items.length === 40);
  let requests = 0;
  await page.route('**/api/waterfall/page?*', async route => {
    requests++;
    await new Promise(resolve => setTimeout(resolve, 400));
    await route.continue();
  });
  await page.getByTestId('waterfall-load-more').dblclick();
  await page.waitForTimeout(1200);
  console.log('DOUBLE_MORE=' + JSON.stringify(await page.evaluate(() => {
    const vm = document.querySelector('.waterfall-page').__vue__;
    return {
      items: vm.items.length,
      unique: new Set(vm.items.map(c => c.workId + '#' + c.pageKey)).size,
      page: vm.page, pageCount: vm.pageCount
    };
  })));
  console.log('PAGE_REQUESTS=' + requests);
  const response = await page.request.get(env.baseUrl + '/api/waterfall/tag-cn');
  console.log('TAG_ENDPOINT=' + response.status() +
    ' KEYS=' + Object.keys((await response.json()).mapping).length);
} finally {
  if (browser) await browser.close();
  await env.close();
}
'@ | node --input-type=module
~~~

额外全 src 搜索实际均 0 命中（rg 无匹配 exit=1 是这里预期结果，不是测试失败）：tagHref/loadTagCN/tagTextOf/tagTextsOf、virtualWindow、exportBlacklist、DELETED_LABEL/isDeleted/deletedLabelOf、chipBackground。函数导出另手查而非只信 verify-readers；relativeLuminance 的外部生产零消费问题见 M2S2-03。

## §6 六条新增 E2E 的断言质量

反证方式为**读既有红态探针原文＋对照当前断言，并亲跑现树绿态**，没有回退/修改当前产品或测试来造红。本会话 r1 报告 §5.2 的 P1/P2 是上一轮独立实跑结果，本轮已重新打开原文；施工方 r2-probe 只作绿态对照，不算红态。下列“会红”是具体旧观测对当前断言的反证判断，不谎称已把六条新测试逐一运行在旧副本。

| 新用例（位置） | 真正断言内容 | 红态依据/当前运行及盲区 |
|---|---|---|
| waterfall.spec.js:279，118/119 首屏40＋加载更多45 | 同一次首屏响应的 page=1/pageCount=2；40 个占位；按钮可见；点击后45；末页按钮0 | r1 原文 LOAD_MORE_COUNT=0、pageCount=0 会直接击穿响应/可见断言；本轮整套实跑绿。**只单击，没有同页重复响应反证**，本轮独立 dblclick 已击穿当前实现，M2S2-01。 |
| waterfall.spec.js:303，121 跳页失败保留旧页 | 注入 page500，验 HTTP500 原因、40张、全局错误面0；解路由后重试45并清提示 | r1 原文 SEEK_ERROR_UI={"global":0,"refresh":0,"reasonVisible":false} 会击穿提示断言；本轮绿。用例自身没有点旧卡证明交互，本轮另亲点旧卡旋转成功，补足已提交画面可交互证据。 |
| waterfall.spec.js:326，664 长图跨屏 | 800x16000，真滚到2500；容器高>2500、top<0且bottom>0，内 Card/封面存在且宽高>0 | r1 原文可见容器 top=-2444/bottom=5975，但内部卡被删，当前内 Card 数量/封面断言会红；本轮绿且独立 LONG_VISIBLE_HOLES=[]。不是“只查一个外壳存在”。 |
| waterfall.spec.js:354，24 多页定位 | p0/p1 两页、两条不同 relPath 的图库文件登记；点击p1比较完整 spawn 参数等于 p1，再点p0等于p0 | r1 原文 REVEAL_P1_ACTUAL 是 p0，直接不等于当前 p1 期望；本轮绿。fixture 两条文件登记真实不同，不是两个别名指向一文件；资源管理器 spawn 按既有注入缝记录，不真启动外部程序。另亲跑缺p1时404/无spawn。 |
| rotate-download.spec.js:46，图标＋亮底实色 | d 等于测试独立转录的冻结 path；按钮可见文字为空、aria正确；计算色 rgb(0,29,53) | r1 产品是“旋转”文字，无 svg path，图形/文本断言会红；本轮 path 与冻结原件另行逐字比较416字符相等，E2E绿。当前E2E只证固定亮底；合法暗底 #fff 由单测实值证明，不声称真实图像明暗两浏览器态已经验收。 |
| rotate-download.spec.js:63，多页独立旋转 | 初始两页none；p0点击后p0=90/p1=none；再p1=90而p0不变；再p0=180而p1不变 | r1 原文 MULTIPAGE_ROTATION 两页同时90，直接击穿第一次p1=none断言；本轮绿。覆盖了独立累计而非仅按钮存在。 |

另外两条改写也亲核：waterfall.spec.js:45 的菜单检查在 :70 明确右键前 count=0，:75—82 检查真实菜单坐标容差，:86—92 检查点击/Esc关闭；r1 rawMenus=13/realMenus=0、右键前可见的原文会红。blacklist.spec.js:19 新增 chip 计算样式检查，r1 蓝底 rgb(234,241,251)、0px none 的实录会击穿透明/solid 断言，同时保留原复制导入和删除行为检查。

layout-model.test.js:23 的新窗口预期是手写几何：长图 [0,16000]、后三张 [16000,16300]/[16300,16600]/[16600,16900]；不是用实现同一个平均公式算 expected。由此采信对原平均窗口缺陷的修复，但不把数学测试当真实滚动替代品，后者本轮也已跑。

结论：六条均有可击穿原具体错误的语义断言，没有发现以“只存在”掩盖原六个目标错误；但它们并非对新增行为的完备反证。双击追加正是已亲证的盲区，非法颜色那条单测还在锁无依据契约，不能因绿而采信。

## §7 自检

- 12 条闭合表恰好 12 行：01—12 无遗漏；不另重写/重判 25 条全量表。25 行仅做唯一性/计数及四条修复引发的改判核对，当前 13/12/0/0。
- build、裸 node --test、waterfall 35 E2E、四校验器、指纹、裸大小与扩展名大小检查均亲跑，末行/退出和 E2E 收尾干预已如实记录。没有把主控或施工证据复制为本轮实跑。
- 人工持久写入仅本报告；没有编辑产品、测试、方案、账目、既有报告或冻结原件。探针经 stdin 执行，没有落新探针/证据日志；临时 fixture 在 finally 调 close 自清。
- 指定 gate 的固有输出会写 dist/web、test-results 及 proof.js 固定的 artifacts/B03/screenshots；未改其写出机制，也不作“既有截图字节绝对未变”的不实承诺。这些是运行指定 gate 的固有产物，不是人工改产品/审核记录；本轮未对它们做额外清理或改写。
- 当前源码指纹与派单一致；开审/收尾逐文件 SHA、大小、mtime 比较实跑结果：checked=397，changes=[]，failures=[]；收尾文件总数仍为397，没有新增、删除或改写候选文件。方案收尾 SHA 也仍为 c4c0e3682a71e0f4c55081114c82641a1efac5c3de2de84d956af8bd2070e256。
- 本轮 FAIL/3 不构成增量 PASS；后续须整改、复核，增量通过后仍按用户当前安排补全量，才能判收口。未以 partial 欠项未清零另加阻断，也未以措辞/文风另计问题。
