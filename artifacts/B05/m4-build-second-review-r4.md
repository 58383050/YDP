M4_BUILD_SECOND_REVIEW_FULL: FAIL/2

# B05 M4 施工终局全量二审 r2（报告 r4）

日期：2026-11-17。**本轮是 M4 施工终局闸；全量 PASS 才代表 M4 施工第一段可收口。本轮 FAIL/2，当前不能收口。** 两项阻断是 S-05（697 的原有合法列数档丢失）、S-06（M4 接收的 B05-R3／seq 41 标签异步到达改变正在选中的文本）。S-01—S-04、F-1／F-2 的最终形态已独立重新取证通过。按本轮派单，FAIL 须整改后重走增量一轮，再回全量；本报告没有修改产品或测试。

判据 = 项目最高要求（五项原文照抄，末条逐项表态）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

历史报告只用于定位旧判据、用例旧正文指纹和观察编号，不采用其 PASS／FAIL 结论作为本轮证据。以下运行输出均为本轮新执行，源代码、测试调用体和原件均重新打开。

## §1 义务表逐行（19行＋漏句自查）

### 1.1 19行原文与现状

路径缩写：WW＝`src/web/waterfall/`；WF＝`src/server/waterfall/`；PV＝`src/server/preview/`；TU＝`tests/unit/`；TI＝`tests/integration/`；TE＝`tests/e2e/waterfall/`。表内文件与行号均指当前工作区。

“部分”区分本 M 缺漏和已登记后续归属：699／704／705／706 的正式下载、695 的封面／列表段已有 `@B06` 指针，不因此阻断第一段收口；697 的当前控件缺漏则属于 M4 自身。

| seq／逐句义务原文 | 当前实现位置 | 本轮可运行证据／已回读断言 | 判定 |
|---|---|---|---|
| **663／GM-194**：浏览器F5后的瀑布流滚动位置使用旧版真实行为，不擅自规定不同恢复策略。 | WW/WaterfallPage.vue:144—:170 读取既有锚点、按响应anchor滚入视口；WF/view.js:51—:55 按锚点建视图。未增加关闭定位或另一恢复策略。 | TI/waterfall/prefs-restart.test.js:92「651 位置锚点」本轮Node全跑通过；TE/waterfall.spec.js:315「663 F5 位置恢复沿用锚点路径（history.scrollRestoration 未被改写）」已回读，其:323—:333核锚点在视口与auto。该浏览器文件本轮未获准运行，未冒称跑过。 | **已实现**。沿用既有651，不新立F5策略。 |
| **690／GM-035**：点击瀑布流图片时在软件内部打开图片大图预览。 | WW/WaterfallCard.vue:11 → WaterfallMasonry.vue:22 → WaterfallPage.vue:360—:362 → PreviewDialog.vue:6。 | TE/preview.spec.js:42「690 点击封面在软件内部打开大图预览（不离开瀑布流页面）」：dialog／canvas可见、当前URL不变、1/N。包含在本轮22 passed。 | **已实现**。无外部新窗口调用；该例未设window.open spy的限度见观察。 |
| **691／GM-036**：点击封面打开大图预览后，可在后台获取高清原图并在获取成功时替换预览。 | WW/PreviewImage.vue:86—:104，reqSeq／isCurrent在:43/:71/:90；PV/hd.js:124按目标页，:136—:145本地优先；PV/routes.js:33—:47交付原字节。 | TE/preview.spec.js:52、:60、:165、:190、:219；TI/preview/hd-fetch.test.js:87、:310。§5新跑ABA、销毁、当前新代成功、缺页反例，均通过。 | **已实现（本M段）**。当前有效代成功／失败才提交，销毁后不建遗留URL；低清封面本体仍归@B06，不把占位块称为真实封面。 |
| **692／GM-037**：预览中的上一张/下一张按用户当前瀑布流实际排序和筛选后的卡片顺序导航。 | WW/preview-model.js:40、:46、:52，Page:361以现items建序列，Dialog:143—:145只步进索引。 | TU/waterfall/preview-model.test.js:21「692 步进严格按序列、首尾停住（不循环、不自动加载）」；TE/preview-keys.spec.js:35同序首尾例本轮通过。 | **已实现**。不在前端重排、不循环、不隐式加载下一页。 |
| **693／GM-038**：高清预览缓存使用有限容量的自动淘汰机制，区别于长期封面缓存。 | PV/cache.js:10—:24，默认16条／128MiB双限，LRU逐出；只进程内存。 | TI/preview/preview-cache.test.js:102「693 条目数限额：超出即逐出最久未用（LRU，非 FIFO）」、:120「693 字节限额…」；本轮Node通过。 | **已实现**。不写长期封面缓存或local_file。 |
| **694／GM-039**：查看大图预览时允许预取下一张高清预览图以便快速切换。 | WW/PreviewDialog.vue:103、:149、:194—:201；末张:196直接返回；PV/cache.js:57调用同一get；PV/routes.js:50—:56。 | TE/preview.spec.js:67：下一张POST体正确、末张0次；TI/preview/preview-cache.test.js:38、:48：预取后get上游只1次、失败不缓存。本轮均通过。 | **已实现**。不另设预取队列；e2e与集成共同证明路径。 |
| **695／GM-067**：排除动画类图片，包括Pixiv ugoira和动态GIF/WebP；静态WebP仍按普通图片处理。 | PV/hd.js:16、:38、:77、:91—:97；本地:144、远端:185同一isAnimatable；PV/routes.js:35唯一415分支。 | TU/preview/preview-format.test.js:37/:45/:52/:67；TI/preview/hd-fetch.test.js:102/:123。本轮新探针 CONTENT_WEBP declaredGif=true、CONTENT_PNG_ZIP_URL=false；HTTP415→reason→notice字段链见§5。 | **部分：预览段已实现；封面／列表排除@B06**（方案:355）。已取得的字节为最终权威，静态WebP放行。此已登记缺段不阻断本M。 |
| **696／GM-114**：图片卡片提供在Windows资源管理器中定位其本地原始文件的操作。 | WW/WaterfallCard.vue:14、Page:347；WF/repository.js:106/:139按页取文件；WF/reveal.js:13/:19—:24构造绝对路径并spawn。 | TI/waterfall/routes.test.js:35「696 资源管理器定位」本轮Node执行：无文件404、有文件200、explorer数组参数。TE/waterfall.spec.js:196「24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩）」已回读，未在本轮运行。 | **已实现（既有面回归）**。“不涉及”仅指不需在M4另建操作，不能解释为该工程义务不适用；现行在用实现和可运行用例均成立。 |
| **697／GM-116**：保留旧项目现有瀑布流列数/布局控制方式，不新增另一套列数设置。 | src/web/shell/SettingsDialog.vue:13—:31、:75—:78、:129—:156；WF/prefs.js:41—:44；shell/store.js:299—:309；Page:132/:179。 | TI/waterfall/prefs-restart.test.js:56证明0自动、固定值、非法不落库；TE/waterfall.spec.js:338已回读。**本轮COLUMNS_RANGE／COLUMNS_CONSUMER独立复现7个原有合法档不可选，见S-05。** | **部分，阻断S-05**。单一偏好、无列数值信号、重读链成立；控件擅自缩为0—8，9／10／12／14／16／18／20缺失。 |
| **698／GM-117**：保留旧项目现有的大图预览键盘、鼠标快捷操作，不擅自增加新按键。 | WW/preview-model.js:60—:73；Dialog:53、:69—:70、:164—:191；Image:11/:24，Dialog:35/:38为鼠标分派。 | TU/waterfall/preview-model.test.js:29/:37；TE/preview-keys.spec.js:61/:84/:91/:142/:204/:223，本轮通过；§5完整onKeyup同输入KEYUP_TRACE已与冻结debounce一致。 | **已实现**。a/A/d/D固定、箭头/Esc可改、f/F收藏不实现；键／轮独立500ms静默门；q也重置，Original放大禁两通道换图。 |
| **699／GM-125**：大图预览页面点击下载只下载当前所看图片，不自动跳到下一张。 | WW/PreviewToolbar.vue:30—:43只有2/3/4；Dialog:151—:154读当前card发载荷、如实提示；preview-model.js:90；Page:371执行接缝为空。 | TE/preview.spec.js:84本轮通过：当前索引不变、预览仍在、回执含档位3；TU/waterfall/preview-model.test.js:72核实时角度与页身份。 | **部分：当前卡入口／载荷已实现，执行／自动选档／落盘@B06**（方案:352）。不计成已经下载成功。 |
| **700／GM-127**：关闭大图预览后，瀑布流保持旧软件现有的返回位置/滚动恢复行为；不新增强制定位最后预览图、强制回顶部等新规则。重构时由 WorkBuddy 根据旧代码核实具体细节并保持一致。 | WW/PreviewDialog.vue:119—:120只emit；Page:366—:367只置preview=null。 | TE/preview.spec.js:97本轮通过：非页首打开，关闭前后scrollY差≤2；源代码close不写scrollTo／scrollIntoView／scrollTop。 | **已实现**。既有锚点回写与浏览器行为保留，关闭不新增定位。 |
| **701／GM-140**：保持旧项目现有大图预览放大缩小交互方式。 | WW/preview-model.js:33、:77—:85；Dialog:125—:136，zoom-out同点resetAngle＋公开resetOffset；Image:80—:88；Dialog:143—:149切图不写缩放态。 | TU/waterfall/preview-model.test.js:51/:58；TE/preview-keys.spec.js:115/:142/:165。本轮回原件:9391—:9405、:9467—:9496、:9573核过，四档／拖动／角度位移复位均有实跑。 | **已实现**。F-1／F-2解除；无第三缩放态或渲染侧补偿。 |
| **702／GM-162**：高清预览优先使用本地已有的对应完整图片原图。 | PV/hd.js:136—:145先读该页relPath；http/routes.js:70经reveal.absolutePathOf读取。 | TI/preview/hd-fetch.test.js:59「702 本地已有原图优先：直接读盘，一次上游都不发」、:72「702 本地读盘失败…」本轮Node通过；TE/preview.spec.js:52真PNG显示。 | **已实现**。本地读失败如实失败，不悄悄切远端。 |
| **703／GM-195**：高清预览缓存按既有容量限制与自动淘汰管理，不提供多余的手动清理入口。 | PV/cache.js:18/:63只暴露get/prefetch；PV/routes.js:27/:50只有两端点；Toolbar无清理按钮。 | TI/preview/preview-cache.test.js:150「703 无清理入口：模块只暴露 get／prefetch，无 clear/purge/delete/reset」本轮通过；已打开路由和模板核对无旁路。 | **已实现**。容量淘汰同693，未造手工清理功能。 |
| **704／GM-203**：若后台高清预览已完整取得该图片可作为正式原图的内容，用户点击下载时可复用现有已获取的原始内容。 | PV/cache.js:29—:38返回同一结果，内容为原始body；无第二缓存或共享端点。 | TI/preview/preview-cache.test.js:28「704 已取得即复用：第二次取图不再触上游，返回同一结果」本轮通过。 | **部分：已取得复用语义已实现；正式下载消费者@B06**（方案:350）。未把下载侧尚未接线称为全工程完成。 |
| **705／GM-204**：高清预览原图正在获取时，用户点击正式下载可复用同一原图请求，避免重复网络获取。 | PV/cache.js:15、:40—:52，以(workId,pageKey)共享同一Promise。 | TI/preview/preview-cache.test.js:66「705 在途共享…」、:86「705 在途键含页身份…」本轮通过：同页并发1次、不同页2次。 | **部分：在途共享已实现；正式下载调用方@B06**（方案:350）。不预建未消费的下载路由。 |
| **706／GM-205**：关闭大图预览不会终止已启动的高清缓存获取；已点击正式下载时共享任务完成并保存到1an。 | PV/cache.js:42—:52不接客户端取消；Dialog:105—:109清监听／timer，Image:63仅让浏览器提交失效；服务端继续取图。 | TI/preview/preview-cache.test.js:155本轮通过；新跑真实HTTP客户端断开后缓存仍完成：HTTP_DISCONNECT_CACHE status=200、bytes=12、calls=1。 | **部分：关闭不终止段已实现；正式下载完成保存到1an@B06**（方案:351）。客户端过期结果丢弃不等于取消服务端缓存。 |
| **707／GM-225**：大图预览打开时冻结其上/下张导航序列，后台瀑布流新图更新不改变当次预览顺序；下次打开用最新顺序。 | WW/preview-model.js:40返回items.slice；Page:360—:367只在开时写cards、关时置null；Dialog:74按冻结cards索引。 | TU/waterfall/preview-model.test.js:79「707 序列快照：打开时浅拷贝，后台 items 变化不改当次顺序；重开取最新」本轮Node通过。 | **已实现**。不援引不存在的707 e2e。 |

### 1.2 漏句自查与第一段边界

逐条读取了 `D:/tmp/b05-m4-obligations.md` 的19个seq段、choice与全部rule正文。集合为 **663＋690—707，19个不同seq，重复0、缺0**；上表原文没有省略700的后半句、706的“保存到1an”或707的“下次打开”。

按整句义务计：13项已实现、6项部分（695、697、699、704、705、706）、未实现整行0。六项部分中，五项的未交付子段已有@B06归属；**697是本M当前缺漏，不能用@B06遮盖**。691低清封面本体、REQ-D019-4写盘、seq128的F13呈现面也分别已有方案:354／:353／:356指针；663由本M补做、不再悬挂。这里不执行B00—B12完成后的536＋19行终局勾选。

M4的同批接收项也核读：B05-R1的24h不续期由cache:31/:45及TI/preview/preview-cache.test.js:135支撑；B05-R2的临时／永久与同页回退由hd:160—:188、failure.previewFallbackPermitted及TI/preview/hd-fetch.test.js:134/:158/:181支撑；D019-1/4的角度共享与下载载荷由preview-model:23/:33/:90和模型单测:58/:72支撑。**B05-R3接收的seq41选文义务另有S-06缺漏**，不是将本批范围外的新功能塞入审核。

### 1.3 阻断S-05：697原有合法列数档被收窄

**原件证据**：冻结原件 `:8751` 定义 `allColList=[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20]`，`:8752` 仅在virtual布局按窗口过滤；`:8833` 至 `:8835` 将这些值接到真实选择动作。现工程已选择单一Grid布局（construction-plan.md:480/:599），本阻断不要求恢复四套布局选择器。

**当前缺漏**：`src/web/shell/SettingsDialog.vue:75` 至 `:78` 只给0—8；`:15` 的v-for仅渲染这份选项。该文件:74的“超过8不可用／原件亦为个位数”不能覆盖原件的真实合法选项。方案v3.2:105/:119/:292写0自动与1..N固定，未登记“删去9及以上原有档位”的选择；对现行规则和后发／补全裁定的定向检索也未找到此收窄授权。

**消费端反证**：WF/prefs.js:43允许所有非负整数；WW/layout-model.js:13—:15接受正整数固定列数；SettingsDialog.loadColumns:134甚至能读回9或20。但用户界面没有匹配单选项，无法由此控件选择这些原有合法值。

本轮无落盘Node探针提取SettingsDialog真实script／data／loadColumns，调用真实validatePrefValue和columnCount，读冻结allColList；只在GET偏好边界注入值。实际输出：

```text
COLUMNS_RANGE {"frozen":[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20],"ui":[0,1,2,3,4,5,6,7,8],"missing":[9,10,12,14,16,18,20]}
COLUMNS_CONSUMER {"value":9,"persisted":"9","rendered":9,"draft":9,"matchingRadioOptions":0}
COLUMNS_CONSUMER {"value":20,"persisted":"20","rendered":20,"draft":20,"matchingRadioOptions":0}
```

源码搜索反证入口：`rg -n 'COLUMN_OPTIONS|columnOptions|wf-columns' src/web/shell/SettingsDialog.vue`，可见只有这一选项表与消费模板。现有TE/waterfall.spec.js:348反而固定断言选项数=9，只验证当前收窄后的集合，:349/:362只选5与0，挡不住本缺漏。该e2e本轮仅核读，未越权运行。

**解除判据**：在既有单一列数控件内恢复原件支持的合法档位；保持0自动、ui_pref唯一权威、成功才通知与消费方重读；以既有测试核对完整选项值集，并至少覆盖一个大于8的原有合法档选择／回填／实际列数。不得通过把服务端上限也改成8、删除原件合法档位或新增第二个设置控件使测试转绿。需调整的是错误的“选项仅9个”预期，不是放宽正确业务断言。

### 1.4 阻断S-06：B05-R3异步译文到达改变正在选中的文本

这是M4明确接收的功能：原件 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 的 **G-CAND-46（seq41）** 明文要求“选择文本时不跳变”的运行验收；construction-plan.md:336/:519/:529把译文四态交给M4；v3.2方案:253/:335要求预热完成后再渲染、选文不跳变。

**当前可达路径**：

- `src/web/main.js:44` 调ensureTags()却不await，:45立即创建可交互根实例。
- `WW/tag-cn.js:17` 等待GET，:20成功后替换可观察map。
- `WW/PreviewToolbar.vue:94` 至 `:95` 的tagRows读取translate，:58在cn到达后插入译文。
- 当标签表比首页／用户打开预览更迟时，用户可以先选中原文，随后被异步改写选区内容。方案登记的同一持有者没有问题，**就绪／渲染时序没有落实**。

独立无落盘Chrome探针：加载仓内Vue完整构建，原样提取当前tag-cn.js函数和PreviewToolbar的script／template；仅替换import装配与无关外链动作，保留实际查表、响应式计算和DOM模板。挂起GET替身，按当前bootstrap顺序发起预热后立即挂载真实Toolbar，选中标签全部内容，再释放成功响应。没有复制译文渲染逻辑，也没有写组件私有字段。实际输出：

```text
LATE_TAG_SELECTION {"before":{"text":"touhou","selected":"touhou"},"after":{"text":"touhou [ 东方 ]","selected":"touhou [ 东方 ]"}}
```

这是浏览器Selection实值变化，用户原先选的文本被增加译文；不是只凭注释或异步调用形式推定失败。现有 `TE/tag-display.spec.js:52` 在普通快速响应下选取后只等300ms，未控制“先选中、后到译表”的次序；它不能反证该输入。此文件本轮仅核读，未作为第三个e2e文件运行；上述为派单允许的无写入定向脚本。

**解除判据**：让已有接收契约的就绪与渲染顺序成立，确保迟到译表不会改写正在选中的标签／选区；翻译失败仍能如实显示原文、入口可用，不修成永久不显示／永久等待。可以在现有启动装配职责落实“预热完成后再创建可交互根实例”，不引入第二词典、后置选区修补或并行覆盖层。定向验收必须固定“挂起取表→建立可交互／选文边界→释放响应”，并检查文本与Selection及失败分支，不仅等待快速成功后的静置300ms。

## §2 方案v3.2与两张变更单

### 2.1 实值、差异集与必要性

已全文核读方案、change-1和change-2。状态登记实际位于方案**§2（:38起）**，§3为依赖表；派单称§3不影响本轮按实际登记表核对。

| 单号／位置 | 当前精确落点 | 与代码／原件的核对 |
|---|---|---|
| change-1①，方案:47 | “切图不改变缩放态（原件 `showNextPost` 不改 `imgScaleState`）；退出放大只由 `zoom-out` 触发，并同时归零角度与位移” | Dialog:143—:149无scale写入；:130—:132同一case退出并归零。冻结:9391—:9405不写档位；:9493—:9496退出归零。 |
| change-1②，方案:205 | `indexOfCard(seq, card) -> number          // 按 cardInstanceKey 定位，返回索引；调用方保证卡在快照内，无缺项回退分支` | preview-model:46—:48直接findIndex；Page:361/:362和网格open事件保证来自同一items。无缺项消费者，不反向要求实现补0或-1回退。 |
| change-1③，方案:238—:239 | 位移复位点＝zoom-out，与角度归零同一写点；切图复位保留而非唯一点 | Image:80—:82唯一归零方法；load:88、Dialog:132调用公开面。 |
| change-2①，方案:172 | `isAnimatable({bytes}) -> boolean                          // 纯函数：只按已取得的字节判定（见下）` | hd:91只读bytes，:144/:185仅传bytes。 |
| change-2②，方案:183 | `pages[pageKey 的序号]`；缺目标页不可用，不跨页顶替；缺省单页取第0页 | hd:108—:110、:124/:125；缺页进入既有url=null路径，不补猜页分支。 |
| change-2③，方案:187—:190 | 按字节识别格式，zip／GIF帧／WebP块判动画；声明和扩展名不覆盖内容 | hd:16/:38/:77/:91同一格式与动画入口，current格式错配用例及本轮探针通过。 |
| change-2④，方案:250 | “首次事件立即生效，其后每个事件重设静默窗口且不放行，静默满500ms才重新武装”（原文空格保留于文件） | Dialog:164—:171为单一实现；完整onKeyup:181先更新门，再:182过滤；轮门独立。冻结:5326—:5336／:9535—:9555同义。 |

change-1只有三处实质条款＋标题版本／新增文首指纹；change-2只有四处实质条款＋标题版本／指纹元数据。两单附说明、影响面和五项表态是变更单记录，未作为新的产品规则。change-2的第4行及动画首行使用省略／括注描述，**不是可直接套用的完整逐字补丁**；核心新句与方案现值一致，省略的旧括注精度记观察，不作功能阻断。

### 2.2 独立反向还原

本轮Node无写入脚本直接读取当前方案原始文本，去掉自指指纹行；标题v3.2→v3.1，反替change-2四处（动画段含四行），每个替换字符串只命中1次。再反替change-1三处、标题v3.1→v3并移除新增空行。没有读取禁用tag或旧工程；旧正文摘要只作内容基准，不采用旧审核结论。

本轮实输出：

```text
FULL {"bytes":63664,"lines":443,"sha256":"ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29"}
BODY {"bytes":63385,"lines":442,"sha256":"e34f57d3710abb3d9739a7a8f8d94315930414a9049e01ad8919e7af9f09ae44"}
REVERSE_V31_BODY {"bytes":63097,"lines":442,"sha256":"8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd"}
V31_BODY_MATCH true
REVERSE_V3 {"bytes":62848,"lines":440,"sha256":"b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea"}
V3_MATCH true
```

旧动画首行用的是“isAnimatable，纯函数，按内容而非扩展名”，其中“纯函数”后是逗号。按该真实旧句还原才命中摘要；没有把同字节数的近义旧句冒称为逐字证明。上述双重命中证明两张单的差异集完备、未夹带其它方案正文。

### 2.3 对19条既有判定的影响

两张变更单本身不改变19条义务边界；691／695／698的修复和701的复位语义已独立通过。**本轮全量新证据推翻了697的完整通过判定：应改为部分，S-05阻断。** 这来自当前控件对原件合法档的裁剪，不是change-1/2导致；两单也未授权这项裁剪。

另将同批接收的B05-R3／seq41“选文不跳变”由可验改为部分，S-06阻断；seq41不被塞入19条主表重复计数。其余19条的M4已交付段未发现被两单推翻。方案对位移的两处简写、组件props／用例简称等文书差异见§6；S-06的就绪契约与源码不符则已有实际功能反例，不能降为措辞观察。

## §3 gate独立复跑实输出

### 3.1 Node与体积

命令 `node --test | Select-Object -Last 10; exit $LASTEXITCODE`，本轮exit=0，末段：

```text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 18333.6607
```

递归src／tests，代码扩展名为 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`，只计文件原始字节：

```text
CODE_FILES=423
OVER_20000_COUNT=0
```

WaterfallPage=19135 B；WF/repository=7408 B，19819 B的是**crawl/repository.js**，不是waterfall仓库。数据JSON不在代码扩展名内，未改阈值或压缩绕过。

### 3.2 四校验器

逐项捕获退出码与末行，本轮均为：

```text
node tools/verify-batch-plan.mjs => EXIT=0 | PASS V1–V7
node tools/verify-schedule.mjs => EXIT=0 | PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05 => EXIT=0 | PASS BATCH-TABLE B05
node tools/verify-readers.mjs => EXIT=0 | PASS ZERO-READER keys=951
```

### 3.3 指定两个单文件e2e

实际命令：

```powershell
$env:HTTP_PROXY=''; $env:HTTPS_PROXY=''; $env:ALL_PROXY=''
$env:http_proxy=''; $env:https_proxy=''; $env:all_proxy=''
node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/preview.spec.js tests/e2e/waterfall/preview-keys.spec.js --output=D:/tmp/b05-m4-second-review-r4-e2e --reporter=line
```

本轮输出（exit=0）：

```text
Running 22 tests using 2 workers
22 passed (20.9s)
```

preview的13例＋keys的9例全部通过；没有运行全量e2e或第三个spec。独立脚本在Node标准输入执行，其中S-06脚本只在临时Chrome页面挂载当前组件，不落测试文件、报告／截图或数据库，不称作tag-display.spec.js已运行。

e2e使用既有dist；本轮实际读取 `dist/web/assets/index-Comp0iPB.js`，检查输出：

```text
BUNDLE_REQ_SEQ true
BUNDLE_KEY_GATE_BEFORE_FILTER true
```

确认指定e2e消费的是含本次reqSeq与先门后过滤修法的浏览器代码；本轮未运行构建。

### 3.4 引用用例回读（12条，超过要求的8条）

下列完整标题逐一在当前spec打开，均在本轮22 passed中。引用简称不作精确执行pattern。

| 当前位置 | 已回读的完整用例名 | 关键断言 |
|---|---|---|
| TE/preview.spec.js:42 | 690 点击封面在软件内部打开大图预览（不离开瀑布流页面） | URL、canvas、索引 |
| TE/preview.spec.js:52 | 691 后台取到原图后替换预览：占位消失、真实图像出现（本地已有原图优先） | 图像可见、blob src、占位0 |
| TE/preview.spec.js:60 | 691 取图失败保持占位并给出如实原因（不渲染破图、不伪造成功） | notice、无图、占位在 |
| TE/preview.spec.js:67 | 694 打开预览即预取下一张（末张不预取） | POST体、末张0次 |
| TE/preview.spec.js:84 | 699 下载只作用于当前所看图片：不前进、不关闭、如实回执 | 菜单档3、序号不变、dialog在 |
| TE/preview.spec.js:97 | 700 关闭后回到原浏览位置（不强制回顶、不强制定位最后预览图） | 非页首、前后scrollY差≤2 |
| TE/preview.spec.js:219 | 691 A→B→A 往返：旧代请求的迟到结果被丢弃（不改提示、不替换图、不多建 URL） | notice0、src不变、URL账不变 |
| TE/preview-keys.spec.js:61 | 698 固定别名 a/A/d/D 与可改键并存；未登记键不动作 | d/a、f/F/q、Esc |
| TE/preview-keys.spec.js:115 | 701 四档缩放按原件 scaleImgStyleMap 取值 | 四档内联尺寸逐值 |
| TE/preview-keys.spec.js:142 | 701-a FitToPage 放大态切图不改缩放态：键/轮仍可继续导航 | 键2/N、档位／放大保持、轮3/N |
| TE/preview-keys.spec.js:165 | 701-b 退出放大归零位移与角度；Original 放大态仍禁止换图 | 先80/60再0/0、90再0、守卫 |
| TE/preview-keys.spec.js:223 | 698 混合键序列：无动作键同样重设静默窗口，静默 500 ms 后恢复导航 | q后窗口内仍2/N、静默后3/N |

**gate全绿不抹去S-05／S-06。** 前者现有测试固定了错误的9个选项，后者现有选文例没有固定译表迟到输入；本轮反例已分别补足审核证据，未改测试求绿。

## §4 结构五条

### 4.1 依赖导出面与复位公开面

已打开新增／增量import及调用链：

- PV/hd.js:8—:10只调用failure、sort-key、http-get的导出函数；客户端、session、factsOf、readBytes由组合根注入。
- PV/routes.js:33/:55只消费cache.get/prefetch；cache只消费注入的fetchPreview，不回读HD内部字段。
- WF/domain.js:6—:10只消费各工厂导出；http/routes.js:55—:72构造域／reveal／HD／cache各一份，:65和瀑布流路由共用同一repository事实。
- WW/PreviewDialog.vue:46—:50通过组件和模型导出装配；:132只调用 `this.$refs.image.resetOffset()`。Image:80提供该方法；Dialog没有offsetX／offsetY／reqSeq／objectUrl字段读写。
- WW/external-links.js:10消费waterfall-model.displaySourceRow；Toolbar:65—:67消费三类构造／动作和translate，不拼URL、不读内部map。
- Page:69/:72通过store及preview-model导出面接线；热键只经resolveKey，不访问其current内部状态。

相对路径指向导出函数的模块，不等于深读实现内部字段。本轮未见新增跨域私有字段访问、父侧清洗或继承复用。

### 4.2 每文件一句职责

| 文件 | 当前实际职责 |
|---|---|
| WW/preview-model.js | 管理按卡片身份的角度事实，提供预览导航／缩放／载荷纯计算与两个角度写接口。 |
| PV/hd.js | 按既有来源与回退许可取得该页原图，并据内容排除动画。 |
| PV/cache.js | 持有有限LRU／24h／在途共享的单一预览缓存。 |
| PV/routes.js | 将预览get／prefetch契约映射为HTTP参数和响应。 |
| WF/domain.js | 装配供瀑布流与预览共同消费的同一读模型域。 |
| WW/external-links.js | 从站点事实／内容回链构造三种外链及打开动作。 |
| WW/tag-cn.js | 取得只读词典并提供译名查表；启动就绪消费者有S-06时序缺漏。 |
| WW/PreviewDialog.vue | 持有当前预览交互会话并分派意图。 |
| WW/PreviewImage.vue | 管理当前图像请求提交、URL与视觉拖动瞬态。 |
| WW/PreviewToolbar.vue | 渲染详情工具和标签并发出动作意图。 |
| TE/preview-keys.spec.js | 验证预览导航、键／轮静默门及缩放旋转交互。 |

WaterfallPage.vue的M4增量为:51—:59预览挂槽、:90会话、:132订阅、:179重读列数、:360—:371开合／下载接缝。领域计算仍在模型、缓存和HD；Page没有取图候选、动画、LRU、角度或URL规则。19135 B余865 B，体积薄是观察，本轮未叠出第二领域职责。

### 4.3 extends

本轮 `rg -n '\bextends\b' src tests` 的全部命中：

```text
tests/unit/web/exit-flow.test.js:51: class CountingSource extends FakeEventSource {
src/server/library/renamer.js:37: class UndoFailure extends Error {
```

前者为已存在的测试假类，后者为既有Error类型；均非M4新代码。M4新增文件／增量片段无新增extends；没有以此重启存量整改链。测试夹具 `base.extend(...)` 是现有Playwright组合API，不是新增class extends。

### 4.4 状态纪律：持有者与登记逐项

登记实际为方案§2，以下列生产模块／闭包级状态及会话持有者，未登记新增持有者=0：

| 当前文件:行／状态 | 登记位置 | 写／读／失效核对 |
|---|---|---|
| PV/cache.js:14 entries、:16 totalBytes | 方案:42有限容量缓存条目持有者 | 仅get／evict写，TTL／LRU逐出同步扣总量；totalBytes为同一缓存账，不另存权威图像事实。 |
| PV/cache.js:15 inflight | 方案:43/:44 | get登记，finally删除；prefetch直接复用，无第二队列。 |
| WW/preview-model.js:16 state.angles | 方案:48 | rotate90:26、resetAngle:34写；封面／预览／载荷同读rotationOf；没有组件角度副本。 |
| WW/tag-cn.js:8 state.map | 方案:49 | ensureTags:20整体写，translate:11读；**持有者已登记，但“启动后不变／预热完成再渲染”的时序未落地，S-06已计功能阻断**。未再重复算一个结构阻断。 |
| WF/routes.js:24 tagCn | 方案:50 | 装配一次读入，handler只读，无后续可变写者。 |
| shell/store.js:76 columnsRevision、:299 columnsListeners | 方案:52/:55，store既有豁免持有者 | Settings保存成功调用:301；订阅与退订:307/:309；信号带修订计数、不携带列数值。 |
| ui_pref.waterfall_columns及其它既有偏好 | 方案:51 | prefs校验→既有端点→ui_pref；无新表或第二列数仓库。 |
| WW/WaterfallPage.vue:90 preview.cards | 方案:45 | 开时:361/:362写，关时:367清，items刷新不改它。 |
| WW/PreviewDialog.vue:64 index、:65/:66缩放态、:67 notice | 方案:46/:47/:53 | 只在该实例分派／回执中写，销毁失效。 |
| WW/PreviewImage.vue:43 URL／位移／drag／reqSeq，Dialog:69/:70两timer | 方案:55组件瞬态口径 | 非全局／模块状态；切卡推进代次，destroy推进并release；两timer清理:108/:109。 |

HD内部的seen／candidates／failure是单次fetchPreview局部；domain无新全局状态。MODES／路径表／标签文件URL等只读配置无业务写者；未把只读常量登记成新缓存。http-get.js:21 proxyAgents为既有持有者，M4只增二进制读取分支，无新增模块状态；其存量登记由既有整改账处理。

新增spec的env／ids（:8/:9）由beforeAll创建、afterAll关闭，各自独立测试环境，不持生产状态或跨spec共享业务事实；本轮已核其创建／清理调用，不把测试句柄误称为新增产品状态仓库。

### 4.5 单一权威实现

| 事实 | 本轮确认的唯一实现／写面 |
|---|---|
| 高清获取与候选回退 | PV/hd.js:132；二进制通道只有platform/http-get.js:61；本地匹配只有WF/repository.js:40，绝对路径只有WF/reveal.js:13。 |
| 格式与动画 | hd.sniffContentType:16 → isAnimatable:91，私有GIF／WebP解析仅被它消费；routes仅按reason出415。 |
| 列数 | WF/prefs.js:41＋ui_pref权威，Page.fetchColumns:179渲染，Settings唯一控件；S-05为选项功能丢失，不是第二个仓库。 |
| 角度归零／位移归零 | preview-model.resetAngle:33及其唯一生产调用Dialog:131；Image.resetOffset:80，Dialog:132与load:88共用。初始化0不是第二条业务复位。 |
| 外链 | external-links.tagHref:22／postPageHref:30／sourceWorkHref:39；TAG_PATH／POST_PATH只有:13/:14，工具条不另拼。 |
| 静默门 | Dialog.passGate:164一份、GATE_MS:53一份；:181／:189选择各自timer；keyIntent内无计时。 |
| 当前请求资格 | Image.isCurrent:71一份；响应后、blob后、catch三个边界共用，不在父组件再筛提示。 |

## §5 四轮整改最终形态

### 5.1 S-01：生命周期与代次——最终通过

解除判据来自旧报告的原问题定义，结论取本轮实跑。Image:90每次load领新token，:63销毁推进；:94/:100/:103三点统一isCurrent。切离后返回同一卡，旧代仍不等于当前代；失败分支、销毁后blob完成也不能提交。无dead并行状态、父侧过滤、显示后清洗或客户端abort。

本轮直接提取r2报告两段JavaScript探针，经 `node --input-type=module` 标准输入重跑当前方法；没有使用整改脚本或转抄旧运行结果：

```text
ABA_REJECT {"current":1,"image":"blob:audit-1","events":[],"generated":1,"revoked":0}
ABA_SUCCESS {"current":1,"image":"blob:audit-1","generated":1,"revoked":0}
ABA_AFTER_CLOSE {"generated":1,"revoked":1}
```

新增独立无盘脚本另执行当前真实data／load／beforeDestroy，正常同卡新代也能提交：

```text
CURRENT_NEW_GENERATION {"image":"blob:full-2","made":2,"revoked":1,"events":[]}
CURRENT_CLOSED {"made":2,"revoked":2}
DESTROY_DURING_BLOB {"image":null,"made":2,"revoked":2,"events":[]}
```

因此没有“永久拒绝”的反向假绿。e2e ABA用例的:257/:258挡旧代失败，:277/:278先要求新代真的生成，:282/:283挡旧代成功新建URL和改src。回退为card身份比较会在这些断言变红。浏览器route.abort只是测试失败注入，预览客户端无abort；既有传输层超时取消不等于随预览关闭取消服务端缓存。

### 5.2 S-02：内容最终权威——最终通过

hd:91只解构bytes；:92先sniff，再按zip／GIF帧／WebP块判；本地:144和远端:185均同一入口，metadata覆盖分支已删净。当前声明类型只可能在未知正文的响应Content-Type出料中使用，不参与动画判定。

本轮当前函数新输出：

```text
CONTENT_WEBP {"sniffed":"image/webp","normal":true,"declaredGif":true}
CONTENT_PNG_ZIP_URL false
```

format.test.js:67—:78还核GIF／WebP双向错标、静态双向错标和zip误声明。本轮Node全跑绿。另用真实HTTP handler＋preview routes运行415边界，再将实际status送入真实Image.load／Dialog.onImageError，输出：

```text
HTTP_415_TO_NOTICE {"status":415,"payload":{"error":"animatable_excluded"},"events":[["error","animatable_excluded"]],"notice":"动画类图片已排除，不提供预览","objectUrl":null}
```

该定向探针在取图依赖处注入动画排除结果，验证的是HTTP→reason→notice字段链；动画识别本身的证据是前两行、真实HD集成和格式单测，不拿注入结果反证判定器正确。415浏览器显示仍无独立e2e，按§6如实保留限度。

### 5.3 S-03：不偷换目标页——最终通过

hd:124只取pages[pageIndexOf(pageKey)]；:125缺页为url=null；:167—:170进入既有候选不可用，不加p0替身。pageIndexOf:108—:110保留空pageKey取0。本轮用本机真实HTTP原图端点和P适配器边界替身执行同型输入：

```text
MISSING_P1 {"ok":false,"reason":"no_source","hits":[]}
DEFAULT_P0 {"ok":true,"source":"P","hits":["/api/preview/hd/9"]}
```

TI/preview/hd-fetch.test.js全部15条仍在本轮Node全跑内通过，Y/D的fetchPosts、P的fetchIllustPages、展示源优先、无会话、解析空、临时同页回退、不同页拒绝、永久失败收口均未放宽。不要求实现恢复缺页回退或另增页数猜测。

### 5.4 S-04：完整keyup路径的静默门——最终通过

冻结:5326—:5336每次事件重置timer，:9535/:9540分别包轮与键；当前Dialog:181先调用passGate，:182再过滤。完整方法本轮新输出：

```text
KEYUP_TRACE {"time":1000,"key":"ArrowRight","current":["next"],"frozen":["next"]}
KEYUP_TRACE {"time":1400,"key":"q","current":["next"],"frozen":["next"]}
KEYUP_TRACE {"time":1600,"key":"ArrowRight","current":["next"],"frozen":["next"]}
```

q只延窗不导航；TE/preview-keys.spec.js:223/:238—:240证明静默后仍恢复。:142例键后轮继续到3/N证明两门独立；:91和模型单测证明Original／FitWidth／FitHeight放大禁键轮换图。close分支:174—:178保留，真实close会销毁实例和timer，未给已销毁实例加虚构窗口。按键集、GATE_MS、keyIntent的无计时职责均不变。

### 5.5 F-1／F-2与706的最终复核

- **F-1通过**：Dialog.step:143—:149没有scaleOn／scaleMode写点；四档只由zoom／rotate相关分派写。冻结showNextPost:9391—:9405不改档位，rotateImg:9475—:9478切FitToPage并旋转。701-a实际断言保持FitToPage放大、键后2/N、独立轮后3/N；Original放大仍被守卫拦下，无第三态。
- **F-2通过**：Dialog.zoom-out:130—:132同一case把scaleOn清掉、角度归零、调用公开位移复位；Image:80唯一写0方法，外部无直接字段赋值。701-b:185先证80/60位移、:188先证90度，再:193/:194证角度／位移双归零。回退旧修法会使:194变红；701-a回退重置档位会使:156及后续:161变红。
- **706通过（本M段）**：除现有集成丢弃Promise结果的例外，本轮还让真实Node HTTP客户端在服务端get已启动后断开，再释放上游、重新GET。真实cache/routes/handler输出 `HTTP_DISCONNECT_CACHE {"status":200,"bytes":12,"calls":1}`；没有把浏览器丢弃旧代结果误当服务端取消。保存到1an消费者仍归@B06。

## §6 历轮观察与残留逐项处置

以下按来源编号逐项给当前判定；同一事实在不同报告重复出现时只作交叉引用，不重复计阻断。**仅S-05、S-06阻断；已登记后续归属、证据未覆盖的限度与文书漂移如实保留。**

### 6.1 一审r1新增O-A—O-L（亦为本会话全量r1 §6.1）

| 旧项 | 当前判定 | 本轮重新核对依据 |
|---|---|---|
| O-A／707缺e2e | **仍挂（可接受）** | 两spec无707标题，模型单测:79及Page:361快照接线成立；本轮不冒称不存在的浏览器例。 |
| O-B／迟到响应与blob | **已解决** | §5.1本轮ABA、blob阶段销毁、新代成功、2建2收及e2e全部通过。 |
| O-C／690无window.open spy | **仍挂（可接受）** | preview:42没有spy；当前点击链仅emit→开dialog，无外链调用，源码与实跑站内打开相符。 |
| O-D／695的415及文案无e2e | **仍挂（可接受）** | §5.2本轮已补审核探针核真实HTTP415与真实Image／Dialog方法到notice字段；仍没有独立浏览器415显示用例，不将字段探针称为浏览器验收。动画内容误判已独立关闭S-02。 |
| O-E／HD的now参数 | **可接受** | 方案:168仍列now，实际HD无时钟消费者；TTL由cache.now负责，不为文书补无用途参数。 |
| O-F／indexOfCard回退文本 | **已解决** | 方案:205与当前findIndex、唯一调用方保证一致；本轮反向核单，无需加回退。 |
| O-G／P标签仍是button | **仍挂（可接受）** | Toolbar:50—:59仍渲染button；tagHref对P返回null，:109不打开。原件无P标签页动作，实际未造P URL；方案“不渲染可点元素”的文字仍未对齐，不计一个不存在的P标签页功能缺漏。 |
| O-H／0自动两处映射 | **可接受** | Settings:134为草稿回填，Page:183为渲染；只有ui_pref持久事实，信号不携列数。与S-05“档位丢失”分开判断。 |
| O-I／download空接缝 | **仍挂（可接受）** | Page:371为空，Dialog:154明确@B06；执行段已有归属，不称保存成功，不要求预建下载链。 |
| O-J／文件余量 | **可接受** | Page19135 B余865；WF仓库7408 B，19819 B为crawl仓库。全部代码count=0，非本轮结构缺失。 |
| O-K／预取e2e只证请求 | **仍挂（可接受）** | preview:67证下一张和末张；cache集成:38/:66证同一路径只取1次，当前routes接线无旁路。 |
| O-L／not_ready第三提示 | **可接受** | Image只产动画排除／失败两类；无not_ready生产者，不要求补第三态。 |

### 6.2 一审r2的8项（亦为本会话全量r1 §6.2）

| 旧项 | 当前判定 | 当前依据 |
|---|---|---|
| O-1／方案:251漏写位移 | **仍挂（可接受）** | :238—:239及实际zoom-out明确位移归零；:251是未穷举简写，非另一套执行规则。 |
| O-2／方案:47失效列漏位移 | **仍挂（可接受）** | 同行生命周期列已有角度与位移；实际单写口成立。不按旧建议自动升级文书为功能阻断。 |
| O-3／707 e2e不存在 | **仍挂（可接受）** | 同O-A，保留真实单测证据，不重复计缺陷。 |
| O-4／Image props仍写url | **仍挂（可接受）** | 方案:237旧形状；当前父／子都传card，hdUrlOf唯一构造，无兼容层。 |
| O-5／施工报告v3指纹 | **可接受** | 动工基线为v3，当前审阅实算v3.2；报告§1“当前一致”若无时点会误导，不采用它作本轮指纹。 |
| O-6／326与新增例计数 | **可接受** | 326是历史施工全量值；本轮仅声称两个指定spec的22 passed，不推算全量总数。 |
| O-7／方案用例名漂移 | **仍挂（可接受）** | §3.4用完整现名／行号核12条；方案简称不当精确pattern。 |
| O-8／701-b合成鼠标事件 | **可接受** | keys:179—:181走当前真实三处理器，:185先证明位移，:194再证明复位；未直接写子字段。无义务要求的组合矩阵不扩测。 |

### 6.3 一审r1承接的16项方案观察（亦为本会话全量r1 §6.3）

| 旧项 | 当前判定 | 当前证据／限度 |
|---|---|---|
| O-2／POST预取未标选择 | **可接受** | PV/routes:50、cache:57同一get，无额外队列；是传输方式记录精度。 |
| O-3／替代方案未逐项列 | **可接受** | P1—P13有理由、单一消费者与实现，不影响本轮功能；S-05的无依据收窄已另升阻断。 |
| O-5／readBytes提供方 | **已解决** | http/routes:70实际读取reveal.absolutePathOf，当前路径只有一处构造。 |
| O-6／HD／cache构造点 | **已解决** | http/routes:64/:72各构造一次，域与reveal:55/:63同型共用。 |
| O-7／Page体积 | **可接受** | 19135 B，职责接线见§4.2；保留余量观察，不要求无功能依据的先行拆分。 |
| O-11／移动标签位置 | **仍挂（可接受）** | Toolbar:182—:193使用同类详情标签构件；未建位置切换设置，不引入第二布局。 |
| O-12／真实来源探测 | **仍挂（可接受）** | 已打开evidence/hd-url-probe.md，只是历史D成功／Y、P受限声明；本轮不采作新实网证据、不用凭据。本轮仅本机真实二进制通路及适配器边界集成，不声称三源生产验证。 |
| O-15／单页pageKey | **已解决** | PV/routes:13/:55、WF/repository:107、cache:28统一缺省／空串；cache.test:94标题说空串而实际只传null，标题精度仍可接受。 |
| O-18／VDialog滚动锁 | **已解决** | 当前700例preview:97本轮通过，实际非页首且差≤2；close无新增定位。 |
| O-19／O-S1／F5采样 | **可接受** | waterfall.spec:315确有F5例，但本轮仅核读且未显式先断言scrollY>0；不把700的断言移植为它的运行证据。既有锚点链和Node持久化证据成立。 |
| O-r2-4／error(reason)获得 | **已解决（实现）** | Image:96读HTTP状态，Dialog:157映射；本轮415字段链通过。浏览器415用例限度仍记O-D。 |
| O-S4／indexOfCard回退 | **已解决** | 方案:205／实现:46／Page:362同形，无不可达缺项回退。 |
| O-I2-01／dispatch与门范围 | **已解决** | 只有键／轮入口过门，侧按钮显式分派；时间语义按§5.4当前实跑正确。 |
| O-I2-02／siteOriginOf注入 | **已解决** | domain:24→view:26；TI/waterfall/external-links.test.js:21/:33/:43/:53/:63本轮Node全跑通过。 |
| O-I2-03／P路径引用精度 | **可接受** | external-links:14确为/artworks/，真实卡字段集成:53通过；原件引用行号精度不影响功能。 |
| O-I2-04／监听／timer销毁 | **已解决** | Dialog:101—:109装卸并清两timer；Image:63使异步提交失效，无新跨会话持有者。 |

本会话全量r1 §6末尾两个无编号项也重新核过：preview-model:3—:4将除resetAngle外均说成纯函数，但rotate90实际也写angles，**仍挂（可接受的注释失真）**；external-links:17私有siteOriginOf无调用，**仍挂（可接受的小私有死函数）**，不是新增无调用方公开API或另一站点事实仓库。

### 6.4 本会话增量r2 §5的5项

| 旧项 | 当前判定 | 依据 |
|---|---|---|
| 一审新O-1／ABA降观察 | **已解决其功能问题；旧降级理由不成立** | 本轮S-01最终代次判定及ABA实跑已通过，不重复保留为阻断。 |
| 一审新O-7／q无可观察差异 | **已解决其功能问题；旧降级理由不成立** | 当前完整KEYUP_TRACE只有一次next，静默后e2e恢复。 |
| 变更单动画旧括注不全 | **仍挂（可接受）** | §2按真实“纯函数，按内容而非扩展名”反向精确命中；影响复算便利，不影响差异集实质。 |
| 三测试“只追加”不精确 | **可接受** | PNG_2PX import属于新例输入；本轮重建全部旧调用体命中旧spec摘要，未放宽断言。 |
| 旧范围证明精度受限 | **可接受，限制仍如实** | 不把未跟踪文件的git diff当旧正文；本轮范围已全读，起止全树守恒独立实算。历史一次未命中逆算不充当本轮证据。 |

### 6.5 一审增量r3的8项

| 旧项 | 当前判定 | 依据 |
|---|---|---|
| O-1／ABA可降观察 | **已解决** | 问题本应阻断，现由reqSeq与本轮ABA输出实际关闭，非继承旧结论。 |
| O-2／now | **可接受** | 同O-E，无时钟消费者不补参。 |
| O-3／报告旧计数 | **可接受** | 本轮独立1024／1023／0／1与22 passed，历史计数不替代当前值。 |
| O-4／旧格式例带元数据 | **可接受** | 旧调用额外键已被忽略；新format:67双向错配及本轮探针承担“元数据不覆盖”证明。 |
| O-5／位移旧简写 | **仍挂（可接受）** | 同r2 O-1／O-2，不改变现写口。 |
| O-6／707 e2e引用 | **仍挂（可接受）** | 同O-A。 |
| O-7／非导航键不延窗 | **已解决** | 当前:181在:182之前，本轮混合输入转绿。 |
| O-8／spec逼近20KB | **已解决** | 拆后13201／11969 B；完整调用体不压缩并回试算22579 B，当前拆分合理。 |

### 6.6 一审增量r4的4项

| 旧项 | 当前判定 | 依据 |
|---|---|---|
| O-1／6处注释错位 | **仍挂（可接受）** | 当前preview:154/:188/:217与keys:140/:163/:202的注释仍挂错用例；业务调用体未改，文书问题。 |
| O-2／Esc不延窗 | **可接受** | close必触发Page:367销毁当前实例；不为不存在的关闭后导航消费者增加延窗。 |
| O-3／ABA等待依赖可见时序 | **可接受** | 当前load先release，e2e已实际通过；:277要求新代真的生成，:282再核URL账，未复现假绿或不稳定。不采用一审重复次数作本轮证据。 |
| O-4／三个helper重复 | **仍挂（可接受）** | 两spec的openHome／openPreview／indexText是测试准备步骤；产品规则和迁移断言没有第二权威。 |

### 6.7 本会话增量r3的3项及新增spec独立处置

| 旧项 | 当前判定 | 本轮独立证据 |
|---|---|---|
| O-1／新增keys超整改写入列表 | **可接受（记范围偏差）** | 本轮获准核查此文件；不单凭原派单越界计功能阻断。分族、断言、体积的独立判断如下。 |
| O-2／错位注释与报告表述 | **仍挂（可接受）** | 同上一表O-1；不因“逐字搬运”字面夸大就删除正确业务用例。 |
| O-3／helper重复 | **仍挂（可接受）** | 同上一表O-4。 |

**新增spec的三选一仍为：可接受（记观察）。** 本轮没有采用一审或旧增量结论；用已安装@babel/parser解析当前两spec，直接切出顶层test原始调用体，恢复旧20条顺序／旧文首／旧用例间说明，不重写任何断言。内存还原实输出：

```text
FILE_CASES tests/e2e/waterfall/preview.spec.js 13
FILE_CASES tests/e2e/waterfall/preview-keys.spec.js 9
TOTAL 22 UNIQUE 22
RESTORED_SPEC {"bytes":19259,"sha256":"c2a6baa17ca495cd1d94cfdb635c6394ecde4307e722df383bd58837a602d914","match":true}
ONE_FILE_EXISTING_BODIES 22579
```

旧整spec摘要命中，证明8条迁移及另12条旧调用体均未放宽或删除。8条逐一对应为：692旧69→keys35（前后与首尾）；698别名114→61（d/a、f/F/q、Esc）；门138→84（连按只一步）；放大守卫146→91（键／轮均挡、退出归零后恢复）；四档171→115（尺寸逐值）；701-a282→142（放大／档位保留，键后轮继续）；701-b306→165（先有位移角度、再同点归零）；持续输入397→204（400＋200ms不连跳，静默后恢复）。

新两例为preview:219的ABA与keys:223的q混合序列；13＋9＝22标题互异，实际原文件不保留8条第二副本。旧／新断言差异为0，测试分族互不复制业务权威。两文件实算13201／11969 B均<20000 B。仅留一份fixture／helper并保留所有22条调用体、不带用例间说明的并回试算也为22579 B；并回超限、删除丢覆盖，均无功能依据。6处注释错位不等于断言迁移失败。

**残留升级结果**：历轮观察中O-B及“ABA／q可降观察”涉及的实际功能问题均已解决；其它仍挂项在当前原件／消费者下未构成功能或结构缺失，保持观察。全量另外查出的S-05／S-06有各自原件与实运行反例，已升为两项阻断，没有把它们混入观察或用历史PASS遮盖。

## §7 五项逐条表态

| 项 | 本轮表态 |
|---|---|
| **1. 功能完整** | **不成立，FAIL。** 19条0漏句；有归属的@B06子段不阻断，但697丢失7个原有合法档，S-05；同批接收seq41的译文迟到改变选区，S-06。两项均有当前源码、原件和独立实输出。所有旧整改面及gate通过不能补偿这两项功能缺漏。 |
| **2. 模块化** | **接口、职责、组合、持有者及体积成立；不能据此宣称整批PASS。** 无新增深字段依赖或extends；新状态持有者均在方案登记／既有store持有者内，代码超限0。tag-cn持有者单一，但其登记的启动就绪／渲染时序未落地，已按S-06计同一缺陷，不重复计结构阻断。 |
| **3. 禁止补丁套补丁** | **当前结构成立。** HD／cache／资格／动画／防抖／外链／角度位移均各有权威；无父侧过滤、客户端取消服务端缓存、猜页补丁、兼容层或显示后清洗。整改S-05／S-06可回既有Settings与bootstrap／译名职责，不应增第二状态／覆盖链。 |
| **4. 禁止给不存在的东西加判定、校验** | **未见另行结构性阻断。** indexOfCard不造缺项回退；未知故障不假临时、缺页不补p0；未建清理／下载空路由；无不存在功能的守卫。S-05的8档裁剪没有原件依据，已按实际控件功能缺漏阻断；不再将同一问题拆成第二项。 |
| **5. 必须留下良好的修改空间** | **单点结构成立，附§6维护观察。** 请求代次、字节判定、缓存、门、列数持久权威、三类外链、角度／位移复位均单点；修复不必牵连多层或复制同一事实。小helper重复和错位注释仍挂。当前结构空间不能替代缺失功能，整批五项未同时成立。 |

## §8 指纹实算与收尾自检

### 8.1 文件指纹

原始字节SHA-256，不做换行归一化：

| 对象 | 字节 | SHA-256 |
|---|---:|---|
| artifacts/B05/m4-plan.md（v3.2） | 63664 | `ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29` |
| m4-plan-change-1.md | 8131 | `72370fa483cf59ee623eb4f25c70783c5561a7ae334e7bae84813383b6e206fd` |
| m4-plan-change-2.md | 6788 | `54a3eb15e24f81d55ee3c3996e56e7538a8ea536c7efc02d2d25a61f5b6b059e` |
| D:/tmp/b05-m4-obligations.md | 2921 | `acf6ddf499fa2fa435888aaa952bed359c57a3dca1b0ad88035b43dba1d73653` |
| 冻结原件Yande.re 瀑布流浏览-0.37.5.user.js | 469175 | `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc` |
| WW/WaterfallPage.vue | 19135 | `7d0ee745d3d3f204554d22b69604506c7c8f216df93e6ea1750f5dd8d51aeb18` |
| src/web/shell/SettingsDialog.vue | 9301 | `33cd241a516d038744115a1b2c22e0235a05c9135069f2605cf6d41c10f370b3` |
| WW/PreviewImage.vue | 6487 | `6dda9b153017c8ea9b9ff478b0018cbb7f4a8ae5d40d646f420a8aa0097827df` |
| WW/PreviewDialog.vue | 10322 | `5d4743e070c35829266b728789dc1cb1164e0b558359c714ca4a10931b1a015e` |
| WW/PreviewToolbar.vue | 6337 | `3e47c75f7da6be8ff13677b8cd12f6f1733b04ec8de7c731788b7b7ac2495bdb` |
| WW/tag-cn.js | 976 | `cbb2dd0c14d11101279ce35ca66c6ffb9c92ffa9be11fdaf029a3f51549cade3` |
| PV/hd.js | 8860 | `af8d33d19b835edd1ed667cdf073c0b1e9895d56c6ea282188a8545f3397898a` |
| TE/preview.spec.js | 13201 | `50c11932b47b020b435bb7ae63fe8cd2c53365d9ed75ec717d3c38834470f7c7` |
| TE/preview-keys.spec.js | 11969 | `025304b2f6cfd00902f5f8c2a8c3aca782b7f451dd36150647999e93987c205e` |

### 8.2 审阅起止守恒与限制

src／tests全部文件按FullName排序；每行规范化相对路径（/）＋空格＋该文件SHA-256小写，以LF连接、无末尾LF，对UTF-8清单取摘要。清单不落盘。本轮开始与所有测试／探针结束后的两次实值完全一致：

```text
FILES=442
MANIFEST_BYTES=45879
SRC_TESTS_SHA=aac4ff9420488ea796fd87fa039c4fe9e21ab1d495a8a1b5a820368aeaef427c
```

方案、两张变更单、义务表收尾值也逐字节与本轮开头相同。**未改产品/测试文件**；未改ledger、方案、既有报告；未提交、未跑构建、未跑全量e2e、未连接生产或使用生产凭据。没有暂时回退产品后再恢复。

唯一手工写入交付物为 `artifacts/B05/m4-build-second-review-r4.md`。授权e2e依既有proof.js自动生成／覆盖 `artifacts/B03/screenshots/preview/`、`preview-keys/` 截图并使用临时真库，服务启动有既有运行时数据副作用；Playwright输出在 `D:/tmp/b05-m4-second-review-r4-e2e`。Chrome定向探针仅使用临时浏览器上下文，未保存截图或脚本。没有为回滚这些自动产物修改原工作区文件，也不虚称整个磁盘只有报告写入。

### 8.3 两项新阻断的复跑脚本

以下JavaScript分别以标准输入交给 `node --input-type=module`，cwd为工程根；PowerShell先设 `$OutputEncoding = New-Object System.Text.UTF8Encoding($false)`。不需要保存脚本文件或改候选。S-05的实际执行输入为：

```javascript
import fs from 'node:fs';
import {validatePrefValue} from './src/server/waterfall/prefs.js';
import {columnCount} from './src/web/waterfall/layout-model.js';
const sfc=fs.readFileSync('src/web/shell/SettingsDialog.vue','utf8')
  .match(/<script>([\s\S]*?)<\/script>/)[1]
  .replace(/^import .*;\r?\n/gm,'').replace('export default','return');
const settings=new Function('getBindings','saveBindings','bumpColumnsRevision','setLogsOpen','tokens',sfc)
  (()=>({}),()=>{},()=>{},()=>{},{});
const frozen=fs.readFileSync('sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js','utf8');
const previous=JSON.parse(frozen.match(/const allColList = (\[[^\]]+\]);/)[1]);
const ctx=settings.data(),current=ctx.columnOptions.map(x=>x.value);
console.log('COLUMNS_RANGE',JSON.stringify({
  frozen:previous,ui:current,missing:previous.filter(n=>!current.includes(n))
}));
for(const n of [9,20]){
  globalThis.fetch=async()=>({ok:true,json:async()=>({
    value:validatePrefValue('waterfall_columns',n)
  })});
  await settings.methods.loadColumns.call(ctx);
  console.log('COLUMNS_CONSUMER',JSON.stringify({
    value:n,persisted:validatePrefValue('waterfall_columns',n),
    rendered:columnCount(n,7680),draft:ctx.columnsDraft,
    matchingRadioOptions:ctx.columnOptions.filter(x=>x.value===ctx.columnsDraft).length
  }));
}
```

S-06的实际执行输入为（仅格式换行便于阅读，目标函数／模板均直接从当前源文件提取）：

```javascript
import fs from 'node:fs';
import {chromium} from '@playwright/test';
const tag=fs.readFileSync('src/web/waterfall/tag-cn.js','utf8')
  .replace(/^import .*;\r?\n/gm,'').replaceAll('export ','')
  +'\nreturn {translate,ensureTags};';
const toolbar=fs.readFileSync('src/web/waterfall/PreviewToolbar.vue','utf8');
const script=toolbar.match(/<script>([\s\S]*?)<\/script>/)[1]
  .replace(/^import .*;\r?\n/gm,'').replace('export default','return');
const template=toolbar.match(/<template>([\s\S]*?)<\/template>\s*<script>/)[1];
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage();
  await page.setContent('<div id="app"></div>');
  await page.addScriptTag({content:fs.readFileSync('node_modules/vue/dist/vue.js','utf8')});
  const result=await page.evaluate(async({tag,script,template})=>{
    let resolveFetch;
    window.fetch=()=>new Promise(r=>resolveFetch=r);
    const impl=new Function('Vue',tag)(Vue);
    const opt=new Function(
      'postPageHref','sourceWorkHref','openPostPage','openSourceWork',
      'openTagPage','tagHref','displaySourceRow','translate',script
    )(()=>null,()=>null,()=>{},()=>{},()=>{},()=>null,()=>null,impl.translate);
    opt.template=template;
    const started=impl.ensureTags();
    new Vue({render:h=>h(opt,{props:{
      card:{tags:['touhou']},index:0,total:1,currentMode:'Original'
    }})}).$mount('#app');
    await Vue.nextTick();
    const el=document.querySelector('[data-testid="preview-tag-touhou"]');
    const sel=window.getSelection(),range=document.createRange();
    range.selectNodeContents(el);sel.removeAllRanges();sel.addRange(range);
    const before={text:el.textContent.trim(),selected:sel.toString().trim()};
    resolveFetch({ok:true,json:async()=>({touhou:'东方'})});
    await started;await Vue.nextTick();
    const after={text:el.textContent.trim(),selected:sel.toString().trim()};
    return {before,after};
  },{tag,script,template});
  console.log('LATE_TAG_SELECTION',JSON.stringify(result));
}finally{
  await browser.close();
}
```

该脚本故意固定当前main.js“不等译表就可交互”的时序。若整改在bootstrap落实等待，整改复核还须直接验证新的装配顺序，不能只孤立重跑这个故意提前挂载组件的脚本后要求它自行阻止所有人为错误调用。功能解除标准仍是实际生产可达顺序下选区不跳变、失败不永久阻塞。

### 8.4 收尾自检

- 19条逐句0漏；原件、源码及测试均已打开；696既有实现有本轮在用Node用例，699／704／705／706及其它@B06缺段如实分账。
- 两单各必要句与现值核对、v3.1正文／v3全文反向摘要均独立命中；无额外方案正文差异。
- Node0 fail、体积0、四校验器PASS、两spec22 passed；12条完整标题回读；未把其它e2e或历史全量值冒充本轮运行。
- S-01—S-04及F-1／F-2按最终形态独立实跑／静态反证；新代成功、静默恢复有正向证据，无反向假绿。
- 历轮观察逐项处置；新增keys独立判可接受；S-05／S-06是真实功能缺漏，未降为注释或测试覆盖观察。
- **结论：阻断2，M4施工第一段当前不可收口。** 依本轮派单整改后重走增量一轮，再回终局全量；只有全量PASS才可收口。

M4_BUILD_SECOND_REVIEW_FULL: FAIL/2
