M3_PLAN_SECOND_REVIEW: FAIL/2

# B05 M3 施工方案二审全量 r4（终局方案收口闸）

## §1 候选、判据与 41 行逐条覆盖

本轮为全量方案审核，不沿用增量的范围限制，也不拿一审或二审旧结论替代原件。`P:Lx` 指 `artifacts/B05/m3-plan.md:x`。开审身份：v28，449 行、71482 B，SHA256：

```text
2F31C4F10CE6836D7FA0E8E7D24E348F64E81207642ED27E45C2A667D9E951DE
```

逐条打开 `D:/tmp/b05-m3-obligations.md`，对 26 条直接规则及 15 条 `decision_ref` 索引逐一回源。以现行原件对应 JSON 记录与 ledger 导出记录比较，并核义务表的原文值，亲跑结果为 `ORIGINAL_ROWS=41 MISMATCH=0`。这是原文及编号对齐，不是用机检代替下表的义务切分判断。下表 `G:Lx` 为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:x`，`UI:Lx` 为同目录 `UI_CHOICES_EFFECTIVE.json:x`。

“覆盖”指**方案具有本批落点、可执行判据及真实代码/依赖前提**，不是宣称尚未施工的组件已运行通过。已交付的服务端功能只承接其现有能力，不重判 M2 收口；未交付段按 P:L412—417 登记去向。seq115/1000 只判 122-a；122-b 两子句遵用户裁决，终局判“不涉及”。

| seq | 判 | 义务段与原件 | 方案落点 | 可运行断言及现存代码引用核对 |
| --- | --- | --- | --- | --- |
| 85 | 未闭合：M3S4-01；预览激活依赖 M4 | G91（G:L555）：当前筛选全部可选行 Ctrl+A、Shift 锚点范围、Ctrl 切换；键位可配/校冲突；瀑布流不多选，预览键保留 | P:L67—68、L88—89、L137—139、L303—348；预览 P:L414 | §6 P:L360 的真实 click、范围、Space、逐项写回及冲突断言均可运行；`ArtistRow.vue:22/:127`、`PanelList.vue:27/:34`、`panel-model.js:82`、`identity/routes.js:25—28` 引用真实。**本批键盘改键的持有/发布/resolveKey 读取合同缺失**，不能把“保存配置”当“改键已生效”。预览依赖 M4 不计本条阻断。 |
| 106 | 覆盖 | G113（G:L681）：真实纵向滚动收纳/恢复、输入聚焦保护、无业务变化/遮挡、减少动效，合法入口不丢失 | P:L81—82、L145、L169—175；撤销边界 P:L425—426 | §6 P:L361：方向/回顶、交互保护、减动效及路由/筛选/勾选/位置/后台逐项不变；现 `scroll-visibility.js:18—30` 为方向采样唯一复用点，`:66—83` 有生命周期。隐藏态键盘恢复按真实焦点检验，原阈值不被冒充 Locked 数值。 |
| 107 | 覆盖 | G114（G:L687）：手动主题及整页全屏保留；无界面语言入口；系统退出/拒绝/焦点变化正确，不影响业务及标签翻译 | P:L82、L87、L120、L248—262 | §6 P:L362：切换保持筛选/锚点/任务/勾选，fullscreenElement 与按钮态一致，拒绝/Esc 反馈，标签翻译负向边界；整页全屏归 TopBarActions，不混入详情。`theme.js:27—38` 的 Vuetify 构造点实存，计划替换 dark 初值。 |
| 108 | 覆盖，下载目标依赖 B06 | G115（G:L693）：现行七项全序；原右下角单一严格/宽松不搬顶栏；设置 G90/G92、退出/通知及撤销边界 | P:L31、L36、L95、L120、L157—158、L412、L419 | §6 P:L363 逐项查七项/原筛选/设置；P:L378 查各入口合法动作。`WaterfallPage.vue:31—35` 仍是右下角控件；`App.vue:49` 原 AppBar 引用是删除迁移点，不保留双栏。下载不假报已建页。 |
| 109 | 覆盖，下载检查点依赖 B06 | G116（G:L705）：第七项确认安全退出；取消不动状态；清理失败不报成功、只停自有应用、防重入、不混淆页面关闭 | P:L37—38、L64—65、L90—94、L97—118、L264—298；P:L413 | §6 P:L364：SSE 常态成功、真实在途超时失败、失败重开恢复监听、重复请求、取消/页面切换负向、recover 可续。`stream.js:40—43` 确有 close；`main.js:332` 当前内联 handler，方案明确改 handle 绑定及两个惰性 hooks；`queue.js:17—20` 是 recover 载体，无虚构 stop/checkpoint。 |
| 110 | 覆盖 | G117（G:L711）：单条左信息/右七项；取消左主导航，只保留覆盖式画师列表；极窄局部滚动 | P:L81—84、L157—175、L425 | §6 P:L365：单条、左页码、右七项、无左主导航；现 `ArtistPanel.vue:2—3` 明确 500px 覆盖侧栏，不需要重建被撤销的 3px 导航。 |
| 111 | 覆盖 | G118（G:L722）：可编辑跳页、当前画师/筛选归属、不改源顺序、不退化为只读数字；与在途加载/新意图隔离 | P:L84、L133、L181—188、L211—239 | §6 P:L366：可输入、无串图、加载更多排空后执行最新意图、页2迟到不覆盖页3。现 `WaterfallPage.vue:174—203` 有在途守卫及 append 调用，方案明确保留两种事实、用 seq 保护意图；接口接缝列观察而非虚报已落码。 |
| 112 | 覆盖 | G119（G:L728）：合法筛选/发布后的稳定序列连续分段，排除项无空洞，不改源抓取/准入/虚拟渲染 | P:L62、L71、L207—209、L231、L240—242 | §6 P:L367；既有 `paging.js:6—20` 固定容量/边界，`view.js` 先筛后排再 freeze，不用上游 page/发布批次冒充用户页。现纯函数及集成断言有真实用例名，见 §6。 |
| 113 | 覆盖 | G120（G:L734）：固定40、末页不足照常、不可配置/随窗口变化，不拿已加载数冒充总数 | P:L43—47、L183、L207—209、L235、L427 | §6 P:L368：固定40/无入口/不足末页；applyView 前0仅哨兵、成功后确证正页数。`snapshot.js:49—52` 的 pageCountKnown/Confirmed 恒真，`head():20—31` 原样出料，方案不新增假未知态。 |
| 114 | 覆盖 | G121（G:L740）：合法远页按需读取、明确准备态、大数确证后落真末页、页码/画面原子提交，失败保旧页、空集合无假目标 | P:L122、L193—216、L219—239 | §6 P:L369：等待期草稿/画面不改、准备态可见、成功同帧、大数/空集合；MAX_SAFE_INTEGER 只是目标编码，实际夹取仍是 `paging.js:25—29`；`WaterfallPage.vue:68/:69/:94/:190/:199` 引用真实，可实行空态及重放/早退清槽。 |
| 115 | 覆盖 122-a；即时状态依赖 B06；122-b 豁免 | G122（G:L746；义务表:L77 裁决）：冻结成员/顺序/页映射，刷新原子换/失败保旧页/旧跳页失效；不冻结合法发布及即时状态 | P:L219—242、L416—417 | §6 P:L370：冻结后插入记录，items 引用/顺序、页码、锚点不变；主动刷新/失败/换代承接 `routes.test.js:96`、`view.test.js:166—179`、`waterfall.spec.js:287—309`，已独立开文件核原文；下载态/封面归 B06，无伪造刷新。提示机制删除另见 §5。 |
| 116 | 覆盖 | G123（G:L752）：仅输入焦点下↑↓翻页、←→编辑、Ctrl+A文字、IME安全；新意图使旧请求失效、重复键不造并发 | P:L84、L219—239、L243、L331—348 | §6 P:L371，并合 P:L366 的 latest-wins 与 L369 空态断言；PageInput 是 pageInput 作用域具名消费方，不注册瀑布流全局方向键，draft/提交上下文依原件，不用旧四向 goToPage。 |
| 117 | 覆盖 | G124（G:L758）：完整十进制正整数、临时空串、非法片段/粘贴整段拒绝零请求、大数安全但不拒合法目标 | P:L122、L191—216、L234、L243—245 | §6 P:L372：两阶段、整串非空 ASCII 白名单、empty 产生式、长前导零、大数一次请求/夹取。17 位上限只限数值转换；r3 旧反例三处均在位，本轮另复查边界，见 §3。 |
| 118 | 覆盖 | G125（G:L764）：Esc/自然失焦只丢未提交草稿、恢复真实页、不取消已提交请求；空态无假页、模态优先、编辑滚动不丢焦 | P:L212、L227—245 | §6 P:L373：草稿/意图分离、非 S12、F13/详情/模态优先、自然 blur 与编辑滚动分别验证；同一真实 page 为恢复源，不读源站页码或另存旧草稿。 |
| 128 | 覆盖 | G135（G:L825）：最近手动主题重启恢复，不受系统覆盖；各合法面一致且不触发业务 | P:L32、L63、L87、L131、L134、L138、L140—141、L251—259 | §6 P:L374：暗色冷启动/运行时双入口、侧栏及两弹窗实际前景背景、两主色保持。独立确认现 `ArtistPanel.vue:188—193`、`SourceManagerModal.vue:96—98`、`LogsModal.vue:47—49` 正是待改亮色常量点，未引用不存在代码。 |
| 130 | 覆盖 | G137（G:L850）：S04 顶栏直达、零任务可进、点击不抓取；四内页签留内容区，其他S04能力不因搬入口改变 | P:L15、L59、L157—158、L426、L443 | §6 P:L375：零任务导航/无抓取及页签位置；现有 dashboard 路由/内容面复用，不把下载当抓取，不重做 B04 内页。 |
| 456 | 覆盖，下载目标依赖 B06 | G477（G:L4092）：右侧下载/S04 独立直达且相邻，原合法导航/显隐/退出边界不变 | P:L157—158、L412、L419 | §6 P:L376：同层相邻、中间无其他项，目标页不冒充已可验；S04 不触发抓取。后发 G479 已补下载在左，不重问旧左右未决。 |
| 457 | 覆盖 | G478（G:L4102）：七项紧凑单行、可识别/可访问；极窄仅右区滚动，无更多菜单/删项/整页横滚 | P:L81—82、L159—175 | §6 P:L377：不同实际宽度测一行/滚动作用域、全部七按钮语义和可点击性，不臆造第八项。左信息/正文/S04 页签不得横滚。 |
| 458 | 覆盖，下载目标依赖 B06 | G479（G:L4112）：画师→下载→S04→主题→全屏→设置→退出的唯一全序；各入口仅做其合法动作，S04四页签不搬顶栏 | P:L31、L157—158、L170、L412、L419、L426 | §6 P:L378；唯一 ACTIONS 数组渲染，不在 store/tokens/服务端各列一份。下载未建只如实提示，不用假目标页/抓取动作充数。 |
| 459 | 覆盖 | G480（G:L4124）：有实际局部溢出才在尚有内容一侧渐隐；尽头消失、不占槽/遮挡/吞指针、主题/减动效 | P:L159—160、L170—172 | §6 P:L379：宽度及两端实际 scrollLeft 向量、指针穿透及按钮点击、两主题/减动效。edges 的输入为实际布局值，不是永久假设隐藏按钮。 |
| 460 | 覆盖 | G481（G:L4134）：真实结束滑动后按钮边界轻吸附、两端可达、不误点/抖动/滚回；新增过渡150ms Ease-out/减动效 | P:L161、L170、L173 | §6 P:L380：滚动中不吸附、结束后最近合法边界、首尾入口可完整访问；只改变滚动位置，不改按钮动作/尺寸/顺序，不新增键盘专项。 |
| 461 | 覆盖，主页动作依赖 B12 | G482（G:L4144）：真实正常来源 hover 轻背景，故障/待确认专用态优先、不改几何/业务/原可访问性 | P:L134、L350—352、L415 | §6 P:L381：真实 hover 前后背景/尺寸/边框、故障与紫色不被覆盖，悬停不导航；`SourceButtons.vue:15—34/:185—202` 是唯一按钮/专色消费处。真实主页并未存在于当前数据，`SourceButtons.vue:10—11` 与 B12 归属一致，不发明 URL。 |
| 462 | 行为覆盖；多余状态另判 M3S4-02 | G483（G:L4154）：离开返回/收起重显回首位，持续可见普通渲染不重置，不持久横向位置，渐隐随实际位置 | P:L162—166、L174 | §6 P:L382：enter/reveal/render 与可见性前后值可作纯函数/组件断言，实际滚动两端可验；但另列的 scrollResetSeq 没有此链的具名生产/消费合同，结构问题不被行为断言抵消。 |
| 463 | 覆盖，主页动作依赖 B12 | G484（G:L4164）：实际按住正常按钮比 hover 深一档，松开/取消恢复，不改布局/账户语义/专色；无需强制加动画 | P:L134、L350—352、L415 | §6 P:L383：mousedown/mouseup/取消按压、正常/故障/待确认各组实际样式，尺寸及选中事实不变。与 hover 同组件，不新建第二套业务状态。 |
| 464 | 覆盖 | G485（G:L4174）：主页链接不产生持续选中，hover/active瞬态与故障红紫、画师行勾选等真实状态分开，保留自然焦点 | P:L134、L352、L430 | §6 P:L384：点击后无新增 selected 字段/样式，红紫及行勾选仍在；不把 visited/focus 当持续选择删掉。未恢复被撤销键盘专项。 |
| 521 | 覆盖 | G542（G:L4793）：无有效偏好首次亮色；有成功手动深色则恢复，各面一致，无向导/自动跟随系统/语言入口 | P:L32、L131、L251—262 | §6 P:L385：无记录/无效记录/有效深色冷启动与切换后重启，各实际面取色一致。`prefs.js:7/:35—41` 主题键实存，`task-routes.js:46—64` 与 `ui-prefs.js:6—15` 有实际持久读写链。异步启动接线留施工重点，不能靠只测默认值交差。 |
| 991 | 覆盖 | UI:L3 → G113；按后发 G136/G479 去掉旧左导航/六项限制 | P:L15、L145、L169—175 | §6 P:L386 明确承接 L361 的106全部断言；引用不是丢 seq，也不另建第二套显隐。 |
| 992 | 覆盖 | UI:L9 → G114：保留主题/整页全屏、取消界面语言入口 | P:L17、L82、L131、L248—262 | §6 P:L387 → L362（107）；同一 TopBarActions/主题出口，标签辅助翻译不因语言入口删除受损。 |
| 993 | 覆盖，下载目标依赖 B06 | UI:L15 → G115：原六种合法功能保留，后发G137/G479形成七项；右下角单控件不复制 | P:L15、L157—158、L412 | §6 P:L388 → L363/L375/L378；不把原六项索引误读为恢复旧六项顺序，下载执行仍 B06。 |
| 994 | 覆盖，下载检查点依赖 B06 | UI:L22 → G116：退出是整应用安全确认流程，不是页面关闭 | P:L18、L264—298、L413 | §6 P:L389 → L364（109），所有取消/失败/重入/本应用身份边界同验，不另开第二退出端点。 |
| 995 | 覆盖 | UI:L28 → G117：左信息/右集中，旧六项数量依后发清理 | P:L15、L81—84、L153—175 | §6 P:L390 → L365/L363，当前七项及页码空间统一。 |
| 996 | 覆盖 | UI:L35 → G118：保留页码可编辑与合法定位，映射遵G119—125 | P:L16、L177—245 | §6 P:L391 → L366（111）；输入与数据面同一链，不照搬原站参数。 |
| 997 | 覆盖 | UI:L41 → G119：当前合法筛后稳定序列的连续逻辑页 | P:L71、L207—209、L231、L240—242 | §6 P:L392 → L367（112），同一筛后切页及冻结断言。 |
| 998 | 覆盖 | UI:L47 → G120：固定40/页、不可调 | P:L207—209、L427 | §6 P:L393 → L368（113）；同一个 PAGE_SIZE，非另一份前端常量。 |
| 999 | 覆盖 | UI:L53 → G121：未加载合法页自动准备/跳转，超大目标确证后夹取、原子提交 | P:L213—239 | §6 P:L394 → L369（114），空集合不是未知态，等待/失败不得先改数字。 |
| 1000 | 覆盖122-a；122-b豁免；即时状态B06 | UI:L59 → G122；用户豁免与直接规则同效 | P:L240—242、L416—417 | §6 P:L395 → L370（115），只承接冻结/刷新及明确依赖；不凭索引原choice复活更新提示。 |
| 1001 | 覆盖 | UI:L65 → G123：焦点↑↓、←→光标，不扩大全局键 | P:L243、L331—348 | §6 P:L396 → L371/L366；“方向映射行为”可验。配置生效路径不在本索引偷偷另造一份，随85的 M3S4-01 修。 |
| 1002 | 覆盖 | UI:L71 → G124：限制非法输入、临时空串、合法大数不拒 | P:L191—216、L234 | §6 P:L397 → L372；四 kind 及唯一两阶段边界同验，不在索引行再复制校验器。 |
| 1003 | 覆盖 | UI:L77 → G125：Esc/blur丢未提交草稿，已提交合法意图不取消 | P:L212、L237—245 | §6 P:L398 → L373；真实页恢复/模态优先/编辑不丢焦同验。 |
| 1012 | 覆盖 | UI:L131 → G135：上次手动主题恢复，首次默认由后发G542补齐 | P:L32、L251—262 | §6 P:L399 → L374/L385；没有误把此索引的历史“首次未锁定”当当前禁止亮色默认。 |
| 1014 | 覆盖 | UI:L143 → G137：S04顶栏独立直达，其内页内容按各自后发规则 | P:L15、L157—158、L426、L443 | §6 P:L400 → L375/L378；S04四内页不进 ACTIONS，不重新施工 B04。 |

表内恰 **41 行**＝26 条直接规则＋15 条索引。结果：**40 行方案覆盖，1 行（85）配置生效合同未闭合**；另有一条独立结构阻断涉及新增状态，不重复按 seq462/索引计数。依赖段不是缺漏失踪，122-b 豁免也不计缺漏。未发现会把现存代码错误位置当作已实现能力的引用失真；下文两条是当前方案必须补闭的接口/状态问题。

## §2 阻断（2 条）

### M3S4-01：改键配置可存取，但“当前有效绑定”到 resolveKey 的合同未闭合

**方案位置**：P:L88、L137、L331—348，特别是 L340 的 `resolveKey(scope:'list'|'pageInput', event) -> {action, handled}` 与 L344 的 `loadBindings()/saveBindings(v)`；状态归属表 P:L28—39、store 增量 P:L130 没有“当前有效键位配置”的持有/更新/读取关系。

**原件义务**：G-CAND-91，G:L555、义务表:L7：“允许用户自定义已有操作的应用内快捷键”“整体可配置键位”“允许冲突校验后的自定义”。不只是设置面显示和保存配置，实际按键行为必须随成功配置改变。冲突最高要求 **1**，以及 **2④ 状态纪律/2①接口闭合**。

**现存代码事实**：服务端承载真实存在，不是缺白名单：`waterfall/prefs.js:12/:14—21/:59—74` 登记 waterfall_hotkeys 及键值校验；`crawl/task-routes.js:46—64` 读写 `/api/ui-prefs/:key`；`crawl/ui-prefs.js:6—15` 是唯一表写者。消费侧当前尚无 hotkeys 模块，需按方案新建。P:L137/L340 已限定事件调用为 `resolveKey('list', ev)` / `resolveKey('pageInput', ev)`，没有配置入参；P:L344 没有说明成功加载/保存的结果由谁持有、何时发布给这两个解析消费方。`DEFAULT_BINDINGS` 是默认表，不能悄悄当成另一份可变的“当前配置”。

**独立反证**：本轮以 SQLite `:memory:` 真表、现存 `createUiPrefs` 与 `createTaskRoutes` 的公开 PUT/GET handler，先保存 Ctrl+A，再保存 Ctrl+L；未替换业务函数。随后比较同一个 list Ctrl+L 事件。在仓库根可复跑的 PowerShell 命令：

```powershell
@'
import { DatabaseSync } from 'node:sqlite';
import { createUiPrefs } from './src/server/crawl/ui-prefs.js';
import { createTaskRoutes } from './src/server/crawl/task-routes.js';
const db = new DatabaseSync(':memory:');
db.exec('CREATE TABLE ui_pref (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
const routes = createTaskRoutes({ prefs: createUiPrefs(db) });
const put = routes.find(r => r.method === 'PUT' && r.path === '/api/ui-prefs/:key');
const get = routes.find(r => r.method === 'GET' && r.path === '/api/ui-prefs/:key');
const params = { key: 'waterfall_hotkeys' };
put.handler({ params, body: { value: { 'list.selectAll': 'Ctrl+A' } } });
const a = get.handler({ params });
put.handler({ params, body: { value: { 'list.selectAll': 'Ctrl+L' } } });
const b = get.handler({ params });
const event = { key: 'l', code: 'KeyL', ctrlKey: true,
                shiftKey: false, altKey: false, metaKey: false };
console.log('CONTRACT_WITNESS_ONLY=not-an-implemented-hotkeys-test');
console.log('PREF_A ' + JSON.stringify(a));
console.log('PREF_B ' + JSON.stringify(b));
console.log('SAME_RESOLVE_ARGUMENTS=' +
  (JSON.stringify(['list', event]) === JSON.stringify(['list', event])));
console.log('REQUIRED_HANDLED ' + JSON.stringify({
  default: JSON.parse(a.value)['list.selectAll'] === 'Ctrl+L',
  custom: JSON.parse(b.value)['list.selectAll'] === 'Ctrl+L'
}));
db.close();
'@ | node --input-type=module
```

实际输出：

```text
CONTRACT_WITNESS_ONLY=not-an-implemented-hotkeys-test
PREF_A {"key":"waterfall_hotkeys","value":"{\"list.selectAll\":\"Ctrl+A\"}"}
PREF_B {"key":"waterfall_hotkeys","value":"{\"list.selectAll\":\"Ctrl+L\"}"}
SAME_RESOLVE_ARGUMENTS=true
REQUIRED_HANDLED {"default":false,"custom":true}
```

探针中的 `list.selectAll` 仅为同一个全选动作的示意键名，证明现有持久端点确能承载不同绑定；不是声称前端已注册这个动作ID或已通过其冲突校验。反证对最终注册的全选动作叫什么都成立：同一事件在默认绑定和成功改绑后必须有不同响应。

这不是声称一个尚未施工的 resolveKey 已运行失败，而是接口的不可区分性反证：相同 scope/event 在两份应生效的配置下必须产生不同结果。若不增加配置输入，就必须有一个有真实加载/更新/读取合同的有效配置持有者。现方案两者均未给出；只有函数名和“可改、冲突被拒”的断言，不能证明改键实际被消费。

**后果**：按现已声明数据流，配置只能保存在设置/服务端而不能证成对 PageInput/PanelList 生效；施工若自行在 hotkeys 加模块缓存或覆写默认表，则引入未登记可变状态，不能据“hotkeys 文件有名字”视为持有者已登记。该问题不涉及被延期的预览面，不得用 `@M4` 把本批键盘改键整体后移。

**修法要求**：在既有职责内择一完整闭环。① 有效配置由已登记持有者单点承载，`resolveKey` 显式接收绑定数据，加载/保存成功同一写点更新，两个组件都消费同一份；或② 明确登记 hotkeys 为当前有效绑定的唯一持有者，给出 load/save 成功后的发布、初始化及 resolveKey 读取关系，默认表保持默认事实，不另在组件/store存第二份。给出实际持久键、异步读写回执的接口与启动接入点；补“保存新键后两个真实消费端立即按新键响应、旧键不再触发、重启恢复；冲突/失败不改有效配置”的断言。无需新增偏好端点、默认值包装器或额外防护层。

### M3S4-02：scrollResetSeq 只有两处声明，没有进入已声明的生产/消费合同

**方案位置**：P:L33 的 shell 两键、P:L130 的新增字段；P:L162—166 的 shouldResetScroll 接收 enter/reveal/render 与前后可见性，P:L174/P:L382 定义重显行为，却不读写 scrollResetSeq。

**原件义务/结构判据**：G-CAND-483（G:L4154，义务表:L192—194）要求真实重进入/重显示才回首位、普通渲染不重置，并不要求额外序号。最高要求 **4** 禁止无消费方公开面；**5** 要求同一事实保持单一表示。真正事件及谓词已在契约中，不应另外预置一个没有消费链的共享键。

**现存代码事实与本轮检索**：当前 `store.js:9—71` 没有该字段，属于 M3 拟新增面，不是要求重审 M2。`rg -n 'scrollResetSeq|shouldResetScroll|topbarHidden' artifacts/B05/m3-plan.md` 排除修订史后，scrollResetSeq **仅 P:L33、L130 两处，均为字段声明**；L33 消费列只写 `TopBar 读 class`，对应显隐位，不是序号消费。模型的布尔输入/输出也没有该序号。不能以“现有组件未施工所以全都 grep 不到”作为反证，本条依据的是**方案自身已声明调用合同没有它的读写者**。

**后果**：若照已声明接口施工，该键是零消费者共享状态；若让施工方猜谁自增、谁读并复位/重置，又补入了未说明的跨组件通信合同。P:L382 的可观察重显断言能证明滚动回首位，不能证明这个额外共享键有必要或有消费者。这正是 r2 O-03 提醒全量要核的接缝，本轮按全量判据独立核查后升为结构阻断，不是要求“所有观察清零”。

**修法要求**：最小处置是删除两处新增 scrollResetSeq 的声明，沿已给出的 enter/reveal 事件和纯谓词在真实快捷区完成 scrollLeft 重置，不增加第二监听/事件副本。若确需该序号作跨组件通知，则在现有两个组件的接口合同中明确唯一写者、触发条件、唯一读者及读取后的实际动作，说明它与现有事件传递的分工，不留双重触发源；不得为保留字段另造包装模块、全局监听或无调用的 setter。

## §3 观察（不占阻断数）

| 编号 | 位置/事实 | 独立判定与施工承接边界 |
| --- | --- | --- |
| O-01 | P:L223 的 seekTo(req) 与现 `WaterfallPage.vue:174/:203` 的 number/append 两入口 | 原 r2 O-02 保留。方案已规定 loadMore 不写 seekRequest、同一个 pendingPage 守卫；实现可在既有方法/调用点完成两种真实调用的接线。不得只对 store 页码判 seq 而让旧 items/锚点先提交；用已有 append 与同视图两次跳页断言验。没有证据证明当前方案强制错误的双入口实现，不凭方法体省略再立阻断。 |
| O-02 | P:L251—259 的主题 I/O 和 `theme.js:27—38` / `web/main.js:33—34` 的启动构造 | 主题实际持久键已存在；启动时从 HTTP 读偏好是异步，不可把 Promise 直接当 dark 布尔或先写回默认亮色。可以在已登记 main/theme 接线内等加载完成再创建/应用 Vuetify，不需要新持有者/第二存储。P:L374/L385 有暗色冷启动和首次无偏好两组可观察判据，本轮不因薄规格未列 await 行而判“不可能施工”。与 M3S4-01 不同，这里有效模式的持有者、启动读方与唯一渲染出口均已明确。 |
| O-03 | P:L308—310 的批量部分失败与 P:L138 的成功后 refresh | 原 r1 O-06 保留。全部成功才 ok:true 是明确选择；部分成功时也宜完成一次重取，让已成功项可见，失败项单独提示。当前文字没有禁止失败后重取，也没有要求事务式全成全败，不拿一个人为省掉重取的实现当作唯一合法实现；不得新增本地第二份持久 selected 集合来补。 |
| O-04 | P:L201—202 的16位超安全整数、P:L193/L372 的空串 | 四 kind 的合法域可确定，16位大于阈值应走 overflow，本轮探针覆盖 max+1/16个9；“其余纯数字正整数→overflow”更便于直抄。空串编辑可无格式错误，Enter空串仍须原件要求的轻量反馈/零请求，不能采信把“无提示”扩到提交的建议。三处同契约说明有文字维护耦合，不等于三套运行时判定。 |
| O-05 | P:L145 复用 scroll-visibility，不在14行增量表中重复列；P:L147 AppBar 删除命令 | 复用段明确要改既有指令，14是该表行数，不是所有受影响文件总数。既有 S04 作用域不能因顶栏保焦增量改变语义。AppBar 收尾命令已正确限 src/tests/tools 并带 untracked；当前1命中是尚待施工的 App.vue 引用，不是断言不可达，见 §6。 |
| O-06 | P:L244 “不得 stopPropagation 到全局”与 P:L373 “不冒泡到全局”用词 | 原件目标是只消费本层草稿、不抢高优先级模态、不传播成 S12；行为断言已列。实现按焦点/模态层级处理该事件，不应笼统阻止所有键盘事件。此处用语不一致不另计功能阻断。 |
| O-07 | P:L292/P:L364 对 queue.recover 的简称 | queue.js:17—20 恢复的是 rescan_queue；完整抓取恢复还包括 `scheduler.js:130—133` / `startup.js:18—19` 的既有恢复链。不是退出时新增 checkpoint，也不是需要新建 stop API 的证据。下载检查点仍归 B06；当前引用有实际可续载体，不因简称另阻断。 |
| O-08 | P:L275 stream 返回 EventSource，但 main/exit-flow 按合同不持实例 | 原 r2 O-05 保留。函数已有登记/重开/关闭生产调用，不因返回值暂未用而把整个函数判零调用；仍建议接口保持窄面，消费者不得借返回对象操作登记表或另存连接。唯一构造计数可在构造缝验，不需新公开 getter。 |
| O-09 | 链报告命名/落盘及计数 | r1 二审实物名为 `m3-second-review-r1.md`；不存在字面 `m3-plan-second-review-r1.md`，但对象/结论/五条原问题可唯一核对。当前一审 r5 实物只有19行，不能补想其未落盘章节；r25 当前已是完整77行，旧二审中对当时落盘边界的观察不当作当前事实。一审 PASS/n 的 n 部分计观察，不能复制为本轮阻断数。均不以记录层问题阻断。 |

原 r2 的 scrollResetSeq 观察是本轮唯一升格的旧观察，理由与可执行处置见 M3S4-02；不是以“曾列观察”本身决定升降。其余观察不要求专为文风或计数改版，也不拿它们重开已收口 M2。

## §4 五项逐条判定、结构与链内终态

### 4.1 五项表态

| 最高要求 | 判 | 本轮独立依据 |
| --- | --- | --- |
| 1 功能完整 | **不成立** | 41 行原件/落点/可运行验法逐条核完，唯一功能合同缺口是 seq85 的改键生效链 M3S4-01；不能以配置能存、断言写“可改”代替真实消费。其他延期段逐条有归属，seq115的122-b按豁免不算缺漏。 |
| 2 模块化（四子条＋20KB并列） | **未全部成立** | 公共接口/事件分工、预拆、无新增继承总体成立，体积也成立；但 hotkeys 有效配置的输入/状态持有关系未登记闭合，见 M3S4-01。不能允许施工偷偷添模块缓存来填合同缺口。详细逐文件核对见下表。 |
| 3 禁止补丁套补丁 | 成立（现有安排） | 真实夹取仅 paging.resolveTargetPage；空集合只有 isEmptyView；选中回写仅 panel-selection.writeSelection 调既有端点；退出一份清理清单；主题同一 applyTheme/渲染读口；七项只在 ACTIONS。未见覆写、兼容层、后置迁移或用后置清洗掩盖基线。两条修法也必须落回既有职责。 |
| 4 禁止给不存在东西加判定 | **不成立** | M3S4-02 的新增共享键没有已声明读写链；不是因为“新组件尚不存在”而把所有新接口都误判零调用。其余新增函数逐个有具名消费；不设 getShell/getTheme/getExecutors/toggleId/selectAll/canCommit/未知页分支、无预览空分支。 |
| 5 修改空间 | 单点权威安排基本成立；不能据此覆盖上述失败 | 未发现已规定的第二份页码/勾选/路由/主题色值或七项表；三处文字说明不按多套业务实现计。M3S4-02 必须以删无用键或明确唯一通信合同解决，不为它再叠事件副本；M3S4-01 也不得分散缓存。第4项阻断已独立成立，不虚称已证出两套运行时实现来重复计数。 |

### 4.2 新建15件：职责与消费者逐个核

新建文件当前均尚未生成，这与方案阶段一致；不能拿 null 字节数冒充实测小于20KB。职责均可在既有功能边界内完成，现无已知超限实现；实际施工仍受硬钩子约束。

| 文件（P行） | 一句话职责 | 生产消费者/结构核对 |
| --- | --- | --- |
| TopBar.vue（81） | 呈现单条顶栏的两个槽和显隐 | App.vue；不存第二份路由/主题。 |
| TopBarActions.vue（82） | 处理右侧七入口的呈现及直接交互 | TopBar；实际布局、渐隐/吸附及整页全屏事件，不承担下载/抓取业务。 |
| TopBarInfo.vue（83） | 展示真实页码/筛选摘要 | TopBar；只读统一 view，不计算另一套页数。 |
| PageInput.vue（84） | 管理页码草稿和局部键盘提交 | TopBar；通过 seekRequest 交 WaterfallPage，非自身发分页请求。 |
| topbar-model.js（85） | 纯派生七入口布局/滚动决策 | TopBarActions及单测；ACTIONS/overflow/edges/snap/reset各有实际场景，无模型内部状态。 |
| page-input-model.js（86） | 纯分类文本草稿并输出规范数值目标 | PageInput；两阶段在同一函数内部，非另设清洗层。 |
| theme-state.js（87） | 单点装载/保存/应用主题模式 | theme启动、TopBar手动切换；持久键既有，渲染同读Vuetify，不做DOM刷色。 |
| hotkeys.js（88） | 解析和管理合法应用内键位 | PanelList/PageInput/SettingsDialog；两个resolve作用域有消费，但有效配置的数据消费缺口 M3S4-01。 |
| panel-selection.js（89） | 计算并提交当前侧栏可选范围 | selectableIds→Ctrl+A/Shift；rangeIds→Shift；writeSelection→ArtistPanel单/批转调。数值型ID与panel-model一致，锚点由PanelList持有；不是三个空包装函数。 |
| exit-flow.js（90） | 编排前端退出确认与回执 | TopBar/确认框；request打开、confirm关流后POST、cancel不发请求，有三条实际入口。 |
| panel-stream.js（91） | 持有唯一面板SSE及处理器登记 | web/main登记三个监听、exit-flow关/失败重开；重放监听只在此实现。 |
| lifecycle/routes.js（92） | 执行本应用退出协议 | http/routes装配；只消费stream.close及getServer/getInflight，模块级exiting在此协议中明示，不把它藏到http全局。 |
| http/routes.js（93） | 集中装配跨域路由 | main调用createRoutes(services,hooks)；18个公开service成员及两个惰性hooks能从当前main局部量提供，无反向import main。 |
| ExitConfirmDialog.vue（94） | 呈现一次退出确认交互 | TopBar；不造只有一个调用方的“通用弹窗框架”。 |
| SettingsDialog.vue（95） | 呈现日志与键位设置入口 | TopBar第六项；不重复主题开关、不复活语言/重置；日志宿主仍App。 |

`panel-selection` 的输入为已经筛后的 entries，仅提取 artist 数值ID，society行不能误选；range的锚点不在集合时退目标有真实过滤/列表变更场景。HTTP逐项失败与本地校验各有外部输入，不是对已保证不变量再验一遍。`POST /api/exit` 形参不是“幂等键”或虚构executor：services.stream/两hooks都在清理步骤实际消费；不建额外进程登记表。

### 4.3 增量14件及相关复用：现存字节/接线逐个核

| 文件 | 当前字节 | 本轮核对 |
| --- | ---: | --- |
| server/main.js | 19923 | L279—320 装配段实际2371B，先下沉再接退出；新增import/调用按550B上估，则18102B，<20000。闭包在handle/server初始化前只创建，运行时才取值。 |
| web/App.vue | 4086 | 原L49 AppBar引用真实；替换挂TopBar及两弹窗，删除原文件，非薄包装并存。 |
| shell/store.js | 12453 | 扩既有waterfallUi两个键、不新建第二页码容器；setWaterfallView扩pageCount，clearSeekRequest只由clearIntent调。scrollResetSeq另判。 |
| shell/theme.js | 1646 | L27—38 当前createVuetify、L32 dark:false 均真实；加载偏好替换初始化，保留实际Vuetify组件注册。 |
| shell/tokens.json | 2369 | 顶栏值标选择且沿既有Material/瀑布流同类刻度；不复制ACTIONS/当前模式。旧色板存量意见不借本轮扩成M2失格。 |
| waterfall/WaterfallPage.vue | 14055 | L68 items、L69/70局部页数、L94 init、L146 applyView、L174 seek、L190早退、L199 finally、L203 append引用逐一实存；页数移统一store，pendingPage保持原在途事实。 |
| artist-panel/SourceButtons.vue | 12431 | 删除37—44整按钮及291—299整规则，127局部dark移除；保留CSS变量名只换按主题取值；278/306/318/327四处引用真实，不漏边框。 |
| server/http.js | 4153 | L88 createHandler返回实例函数；L111调用handler、L114 raw分派；在该实例闭包计在途，经inflight只读口供退出，不建模块全局计数。预估约4260B合理。 |
| web/main.js | 3519 | L43—49既有唯一EventSource和三个监听；移到panel-stream登记、根不持第二实例；beforeDestroy调用同一close。 |
| artist-panel/PanelList.vue | 7361 | 真实entries全列表，根keydown/行select接线位置明确；加约2600B得9961B。锚点只在该组件，几何及选择计算不塞ArtistPanel。 |
| artist-panel/ArtistPanel.vue | 18700 | 398—412当前单项fetch可下沉，单/批只薄转调；取色188—193引用真实；净增上限650B得19350B，余650B，不需阈值豁免。 |
| artist-panel/ArtistRow.vue | 7302 | 22的change和127—129载荷真实，改click携修饰键；约7420B，不把范围算法塞入行组件。 |
| artist-panel/SourceManagerModal.vue | 11819 | 94—105 cssVars、96—98亮色常量真实，按Vuetify模式选token；约11940B。 |
| dashboard/LogsModal.vue | 6979 | 45—53 cssVars、47—49亮色常量真实；约7100B；日志入口迁设置不改日志业务。 |

另：`scroll-visibility.js` 已在 P:L145 明确复用增量，当前有S04消费，不新建第二滚动监听；`panel-model.js` 5122B 为只读核对对象，类型/排序与输入事实实存，不因新selection模块再写一份列表筛选器。ArtistPanel 与 PanelList 的预算是施工前分工核算，不是事后拆超限文件。main 净减的KB措辞为近似，本轮以2371B实物与18102B保守上估判断，不拿约数作机检。

### 4.4 状态纪律及四子条总核

实际状态表在方案 **§2 P:L26—39**，§3是依赖表；不因派单称“§3状态表”的编号差异计阻断。路由在main/route prop；七项只在ACTIONS；主题模式在theme-state、色值在tokens、渲染只读Vuetify；显隐及页码在既有store；EventSource/登记表在panel-stream。退出exiting明示由唯一lifecycle协议持有；http在途数为createHandler实例闭包，不是模块全局。PageInput草稿/局部序号、PanelList锚点、布局测量及pendingPage是组件内不同事实，不误判成全局重复状态。

新逻辑没有新增extends。现存 `library/renamer.js` 的 `extends Error` 是存量，不借此次方案审核判既有批次失格，随用户规定存量登记/整改两段制处理。公共函数签名/事件/工厂注入作为边界；新装配模块消费现有导出服务和函数，不读取闭包私有Map/Set，不反向依赖main，不引跨层继承。热键有效配置未登记闭合、scrollResetSeq未有消费合同，是上述总体安排之外的两处具体问题，已分别计阻断。

### 4.5 本会话已闭合项终态复核

原五条来自实物 `artifacts/B05/m3-second-review-r1.md` 的v10全量FAIL/5，二审r2已逐一复核；不因派单把它们简称“r2原FAIL/5”而重造报告文件。

| 旧问题 | v28在位核对点 | 本轮终态 |
| --- | --- | --- |
| B-01 change无修饰键 | P:L139、L314—321、L360 的真实click/Space及载荷，现行ArtistRow待改位置真实 | 修法在位。M3S4-01是键盘改键配置消费问题，不是撤回click修法。 |
| B-02 先报成功后清理 | P:L283—298：退订、关SSE、在途计数、停监听后才写成功；raw路由、失败重开登记监听 | 修法在位，不再数keep-alive socket，不先发成功再执行可能失败清理。 |
| B-03 version不足以区分同视图意图 | P:L184/L188、L219—239：version管换代、seq管本次意图，commit/clear都比较seq；cancel只碰草稿 | 修法在位，旧响应不清新槽；不把pendingPage和seekRequest合并。 |
| B-04 大页码判非法 | P:L122、L200—211、L369/L372：合法大数overflow→MAX_SAFE_INTEGER→唯一服务端夹取 | 修法在位，无MAX_DIGITS/maxlength拒绝合法大数。 |
| B-05 三处硬编码亮色 | P:L138/L140/L141、L251—259、L374/L385，均指向真实硬编码点，改读Vuetify主题选tokens | 修法在位，不用DOM覆写/另存组件dark补丁。 |
| M3S2-01及r3解析契约 | P:L122、L193—205、L372：empty先返回、非空整串ASCII白名单、数值转换17位界 | 修法在位；本轮重跑33向量0失败。没有换成调用方清洗或黑名单补丁。 |

### 4.6 一审r1—r28逐轮沿用核查

以下不是采信旧PASS作本轮通过依据；每行指明其修法在当前候选的真实落点。被用户豁免后删除的机制不能按“未保留旧实现”判回退。

| 轮次 | 可核的修法主题 | v28独立核对/是否采信 |
| --- | --- | --- |
| r1 | 单源、退出假依赖、设置归属、下载依赖、分页通信、键位配置、Esc层级 | P:L28—43/L64—68/L94—118/L181—245/L344/L412—414均有安排。配置API已补，但本轮发现其生效消费尚不闭合（M3S4-01），不采信“seq85已整体充分”的泛化。 |
| r2 | main体积/退出装配、waterfallView第二容器；prevVisible等观察 | P:L57/L93/L97—118先下沉；L43/L130/L181只扩waterfallUi；L162有前后可见性。修法在位。 |
| r3 | 惰性装配及services形状、用户意图与在途状态分开 | 18 services+2 hooks可从main提供；seekRequest与pendingPage不同事实，在P:L186—188明示。修法在位。 |
| r4 | getExecutors零面、在途跳页丢弃、模板旧字段、退出断言/下载检查点 | P:L110明确不设getExecutors；L219—231排空重走当前意图；L133改两处模板；L364/L413有检查点去向。中间版本的null策略被后续实协议收敛取代。 |
| r5 | E1/E3/E4表内修法与E2版本换代接缝 | 物理报告仅19行，不虚构缺失章节；可读表项及r6后续问题能回当前L133/L219—239，现合同已处理换代、空态与唯一写入。历史报告落盘问题列观察，不以其自报替代本轮全量。 |
| r6 | 版本绑定、不可达未知态、PageInput读写归属 | P:L34/L43—47/L184/L219—239：版本而非只viewId，删除null模型，按字段分工。修法在位。 |
| r7 | 空集合不能随unknown删除丢失 | P:L220/L236/L369有唯一isEmptyView，空集合不制造合法页目标。修法在位。 |
| r8 | 侧栏多选无承接/无余量/list作用域无调用 | P:L67—68/L89/L137—139/L303—348有具体组件、预拆和数值ID；不靠旧能力已在本仓的假前提。修法在位。 |
| r9 | PASS：选择写面/组件接线；refresh、selectAll、ID、鼠标语义等观察 | P:L138/L304/L311/L338—339保留后续吸收。公开函数的具名调用在位；不据r9的整体通过免查本轮配置消费与状态纪律。 |
| r10 | 观察折入：单批转调refresh、删selectAll、数值ID、固定鼠标语义、PanelList消费 | 五处均在L67/L138/L304/L311/L338。无回退。 |
| r11 | socket排空不收敛、toggleId零消费者 | P:L283—289改计handler在途；L312不设toggleId；不增加socket阈值掩盖问题。无回退。 |
| r12 | inflight拿不到、CSS变量改名漏读点 | P:L106/L112—118/L128/L134/L286，闭包有handle绑定；保留变量名，读点实存。无回退。 |
| r13 | 一处漏getInflight、重开SSE不重放监听 | P:L64/L92/L106齐；L91/L275—278/L283只有一个登记表、重开后重放。无回退。 |
| r14 | 删按钮漏开标签 | P:L134明确37—44含开闭标签；实际SourceButtons对应字节/节点存在。无回退。 |
| r15 | PASS：完整删除、死样式、handlers覆盖/幂等、main不持连接 | P:L134、L136、L275—278保留；四处border变量引用不改名。采信这些具体闭合，非据PASS/1跳过全量。 |
| r16 | 准备状态缺展示位；更新提示缺机制 | 准备态已在P:L213—216/L369且由槽派生；更新提示部分随后用户豁免，不要求恢复。 |
| r17 | total来源、探针新建文档淘汰、提示清除 | 都是已豁免提示机制的内部问题；当前整段删除。不能要求保留这些补丁；冻结主体仍在L240—242。 |
| r18 | 冻结total不能反映实时变化、head键集改动 | 当前不新增head.total/count/该提示键集改动；原routes键集仍对应当前head，删除不是旧义务回退。 |
| r19 | count与冻结分请求造成基线竞态 | 对应机制随122-b豁免完整删除，不引替代订阅、额外状态或基线请求。 |
| r20 | PASS：当时的同刻基线/实时count分工及键集 | 不把该历史PASS误读为v28必须保留count；用户v24裁决已改变对应义务。当前只保留122-a及既有刷新合同，删除是授权生效而非回退。 |
| r21 | 冻结不能吞即时态；裸grep误扫Vuetify等 | P:L242/L416—417逐项去向；L147收窄真组件引用并保留非删除面。原混串风险现已白名单化；scrollResetSeq仍未闭，单列M3S4-02。 |
| r22 | grep扫到artifacts历史证据 | P:L147限定src/tests/tools，不改历史报告/快照。无回退。 |
| r23 | 未跟踪文件漏检 | P:L147带--untracked；当前实际检索能覆盖未跟踪源/测试。无回退；不采信“历史未形成审核事实”的自述来省掉此项。 |
| r24 | PASS：122-b豁免、三处记账、防回潮、122-a保留 | 当前裁决一致；提示机制活引用0、即时态B06两依赖仍在，采信具体删除闭合。 |
| r25 | PASS：M2三条用例指针、17→14计数、untracked | 三指针均独立打开核过；表实数15/14、命令实际可用，采信这些事实，不拿历史2B残差作功能阻断。 |
| r26 | 黑名单字符清单不完备、违反整串纯数字域 | P:L193—199采用全域ASCII白名单、明确不抽取/清洗；原非法后缀分叉，修法在位。 |
| r27 | 白名单改写丢失empty产生规则 | P:L193先处理空串、非空才白名单；L203全零另判；L372允许临时空串。修法在位。 |
| r28 | PASS：empty及四kind互斥/完备，阶段一二的边界 | 本轮33向量及三处契约确认；采信解析闭合，不将一次解析增量PASS推广为整个M3已经满足新增状态/配置消费判据。 |

一审PASS轮中的具体修法没有被后来编辑撤回；但其“方案整体五项成立/可交施工”不能替代本轮全量结论。M3S4-01、02是本轮独立发现的当前合同/状态缺口，已给出原件与最小处置，不按旧报告文风或候选行数计阻断。

## §5 seq115豁免与被删机制防回潮

| 载体/检查 | 本轮实物 | 判 |
| --- | --- | --- |
| 义务表:L77 | 保留原文，122-a冻结/刷新留存；122-b提示及防假提示豁免；理由、日期及终局“不涉及”齐全 | 一致 |
| P:L240—242 | 冻结只覆盖成员/顺序/页号映射；主动刷新保留；不得以轮询、SSE、文案占位复活提示 | 一致 |
| §6 P:L370（及索引L395） | 只验122-a；提示豁免及终局“不涉及”；原子替换/失败保旧页/旧跳页失效指向真实M2用例 | 一致 |
| P:L416—417 | 下载态即时刷新、封面占位→就绪仍归B06 | 未因豁免失踪 |

本轮逐词检索方案正文（仅排除L7修订史），原始计数：

```text
updateHint hits=0
frozenTotal hits=0
count() hits=0
/api/waterfall/count hits=0
onCrawlChanged hits=0
extends hits=0
```

同时查 `src/web/waterfall`、`src/server/waterfall`，无该提示的 count 端点、updateHint/frozenTotal 或 onCrawlChanged 比对链。`snapshot.js` 内部已有 total 是冻结集合的原有元数据，不是已删的 head.total/实时提示接口。S04自身的 crawl-changed 通道与消费者继续合法，禁令只针对复活该瀑布流提示，不误删其他已交付功能。

本轮**不报“缺提示”**，不把122-b的提示清除细节硬塞回122-a。两条阻断与该豁免无关。

## §6 本轮实跑与可运行性证据

本对象是未施工的方案，没有把现存产品绿测说成M3已完成。对§6每行的验法，已按组件行为、纯函数或服务端契约反向核到§1逐行表；15个索引行回其decision_ref，不单独造同规则第二用例实现。

### 6.1 原件及表数核对

Node仓外执行的只读脚本，以 ledger 仅取seq/file/index，原件JSON记录与导出记录逐条比较，再核义务表各原文值。首个中文路径经PS管道编码失败后，改由ASCII父目录下查找02_目录重跑成功；这是审核读取命令的问题，不是候选运行失败。最终原始汇总：

```text
ORIGINAL_ROWS=41 MISMATCH=0
```

26条直接规则逐句由人工对当前方案断言；15条索引逐条核decision_ref及后发覆盖，不能把上述相等机检当成已完成业务审核。未新建永久的中文散文解析机检工具。

### 6.2 现存分页/冻结/刷新服务端承接用例亲跑

临时真库设在D:/tmp并由既有夹具清理；命令：

```powershell
$env:TEMP='D:/tmp'; $env:TMP='D:/tmp'
node --test --test-name-pattern '^(112|113|114|115|M1 )' tests/unit/waterfall/paging.test.js tests/integration/waterfall/routes.test.js tests/integration/waterfall/view.test.js
```

原始输出（exit 0）：

```text
✔ M1 端点：GET /api/waterfall、GET /page、POST /refresh (1310.075ms)
✔ 112 筛后逻辑分页边界 (1023.9481ms)
✔ 114 超大页归末页原子提交 (1143.3365ms)
✔ 115 冻结与刷新替换 (162.7043ms)
✔ 113 固定40与末页 (3.5125ms)
✔ 112 筛后分页边界（纯函数面） (0.3497ms)
✔ 114 超大页归末页（确证后）与未确证如实报 (0.7839ms)
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2943.0283
```

既有单元用例直接构造未确证参数，是原M1函数面的测试；不据它给M3增加生产不可达的未知态。另已打开 `waterfall.spec.js:287—309` 确认“刷新500旧卡仍可交互/提示/恢复”的真实断言，但本轮未跑产品e2e，不冒称该用例本轮已执行。

### 6.3 两阶段解析合同再验证

命令：`node D:/tmp/b05-m3-sr3-probe.cjs`（本轮重新执行，输出仅筛选显示标记/长串/汇总）。该文件是本会话仓外契约模型，调用当前实际resolveTargetPage，不是尚未生成的PageInput产品测试。原始标记与汇总：

```text
MODEL_ONLY=v28-contract; NOT_PRODUCT_GATE
G124_ORIGINAL_MATCH=true
MATRIX {"cases":33,"failed":0,"kinds":{"empty":1,"invalid":23,"valid":5,"overflow":4},"invalidRequests":0,"maxNumericRead":17,"maxConvertedDigits":16}
```

纯数19位仍overflow；同前17位的指数串invalid；临时空串empty；长前导零后接1为valid(1)；10万位纯数只读17位作数值比较并一次夹取，非法长尾串零请求。这里只确认r3闭合的解析契约仍在，不重复展开旧阻断论证。

### 6.4 体积、预拆与AppBar删除断言的可达性

本轮亲跑 `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }`，并按钩子代码后缀统计：

```text
ALL_COUNT=2
CODE_COUNT=0
pinyin-table.json 266981
tag-cn.json 388749
```

两JSON数据不属于代码后缀口径。代码实物最大main.js=19923B；近阈值的存量repository.js=19819B、view.test.js=19732B不在本轮新增增长面，不因“接近”强制预拆。`pre-commit` 实读 LIMIT=20000 与 Split by feature 原话，未运行/改动钩子。方案71482B是Markdown，不受代码后缀限额。

main装配按原换行取L279—320实际字节：

```text
MAIN_ASSEMBLY_BYTES=2371
MAIN_AFTER_REPLACEMENT_UPPER=18102
```

AppBar命令亲跑：

```text
git grep --untracked -n 'shell/AppBar' -- src tests tools
src/web/App.vue:49:import AppBar from './shell/AppBar.vue';

git grep --untracked -n 'shell/AppBar' -- src tests tools ':!src/web/App.vue'
（无输出，exit 1＝无匹配）
```

这是只读排除已明确待删引用来验证断言可达，未真的删除文件，也未为凑0改历史报告/夹具/Vuetify。不存在“当前尚有1处所以方案必须失败”的误判。

### 6.5 只读及候选收尾

开审与收尾对 src/tests/ledger/tools/sources 的完整文件路径＋内容SHA清单各取一次摘要，原始结果完全相同：

```text
PROTECTED_FILES=424
PROTECTED_SHA256=060E36BEB3BA82237780812E049DB47793D0C9C2CF01035C5A5C2F0349937E6B
```

候选收尾：

```text
CLOSE_LINES=449
CLOSE_BYTES=71482
CLOSE_SHA256=2F31C4F10CE6836D7FA0E8E7D24E348F64E81207642ED27E45C2A667D9E951DE
```

与开审及派单完全一致。只新写本报告，测试临时真库在D:/tmp并由夹具清理；未修改产品、测试、ledger、tools、sources、方案、义务表或旧报告；未提交、checkout、stash、运行会改工作树的build/e2e、改阈值或使用no-verify，未读禁用旧工程/tag。没有把分段落盘的临时INCOMPLETE首行当完成报告交付。

## §7 结论

**M3_PLAN_SECOND_REVIEW: FAIL/2。** 41行已全部逐条审核；阻断仅 M3S4-01（有效改键配置到解析消费的合同/状态归属未闭合）与 M3S4-02（scrollResetSeq零消费合同的共享键）。观察另列，不占阻断数。两条均给出当前方案位置、原件/最高要求、现存代码事实、独立反证及最小修法；没有以豁免提示、文风、行号或旧报告计数计阻断。

当前不能据此派施工，M3方案终局二审全量PASS尚未成立。整改限既有键位/顶栏状态职责，回一审增量、二审增量并按链型补全量收口；不代写代码、不填G行终态、不重开M2收口。方案通过也只意味着可派施工，不等于M3功能已交付或批次已收口。
