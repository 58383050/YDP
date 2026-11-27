## §1 结论

B05M5_BUILD_REVIEW_SECOND: FAIL 8

全量覆盖 30 seq 与本轮发布候选。普通跨页刷新和四项指定变异均达到预期。独立浏览器验证发现整轮完成仍按旧锚点选页，相似会话续跑与重排旗标另有可运行反例。指定 PowerShell gate 两次退出 1。八项只计阻断，详见 §5。

## §2 30 seq 终态

| seq | 终态 | 证据（文件:行／用例名／命令输出） |
|---|---|---|
| 124 | 不涉及 | G-CAND-131，原件 `G_CURRENT_EFFECTIVE_CLEAN.json:801–804` 排除 V5 外壳和其专属依赖。后发 `R275_后发工程决定.md:5–7` 确立独立重建，保留锁定功能与授权视觉基线。扫描候选 `src,tests,package.json` 未见 V5 依赖。 |
| 125 | 不涉及 | G-CAND-132，原件 `G_CURRENT_EFFECTIVE_CLEAN.json:807–810` 规定原项目非 V5 文件原字节交接。后发工程决定将本工程输入定为需求包与唯一授权冻结 userscript，原项目两份 RAR 的源码交接不构成 M5 产品功能。 |
| 675 | 已交付 | GM-015。 `similarity/pairing.js:54` 同画师集合内组对，`similarity/cluster.js:11–29` 按轮内页键与画师匹配。 `675-artist-scope.test.js` 验异画师不合簇、不跨画师配对。 |
| 676 | 已交付 | GM-031。 `similarity/cluster.js:77–126` 以相似簇块替换普通顺序项。 `680-cluster-placement.test.js:35` 断言簇优先于同 PID，`676-cluster-persist.test.js:20,39` 复跑多簇持久化与替换。 |
| 677 | 已交付 | GM-032。 `WaterfallMasonry.vue:15–24` 直接渲染可见簇页。 `cluster.spec.js:19–38` 浏览器验证成员连续且默认出现，无展开控件。 |
| 678 | 已交付 | GM-033。 `similarity/cluster.js:69–75` 只以合格新页日期定簇位置。 `cluster.test.js:27,38` 覆盖旧页日期极端与无合格新页，`680-cluster-placement.test.js:25` 验同间隙顺序。 |
| 679 | 已交付 | GM-034。 `similarity/cluster.js:69–75` 使用合格新页最晚日期。 `677-cluster-time.test.js:5` 和 `cluster.test.js:27` 验多张合格新页及较晚但不合格的页。 |
| 680 | 已交付 | GM-070。 `similarity/runner.js:35–51` 与 `cluster.js:11–52` 自动聚簇。相似 HTTP 面仅两条 GET（`waterfall/routes.js:89–107`）；卡片菜单与簇模板无拆合动作，`cluster.spec.js:19–38` 可复跑。 |
| 681 | 已交付 | GM-085。 `wiring/similarity.js:10,36–40` 注入冻结阈值的 `comparator.js`，无用户阈值入口。 `681-comparator-production.test.js:19` 真 PNG 解码落账，常量／向量两个用例文件随全量通过。 |
| 682 | 已交付 | GM-136。 `waterfall/view.js:27–49` 下发簇身份，`WaterfallMasonry.vue:15–24` 仅以数据属性标识。 `cluster.spec.js:19–38` 实测默认展开、成员连续、无组徽标。 |
| 683 | 未交付（本批阻断） | GM-300。进页接缝由 `waterfall/routes.js:29–34` → `similarity/drive.js:8–12` 承载，`683-entry-drive.test.js:45–54` 开轮并落账，`admission.spec.js:17` 验缺封面时首屏正常。封面字节与优先级归 @B06。本批候选页读面仍依赖抓取内部表并把候选页身份压成 null，见 §5。 |
| 684 | 待依赖 @B06 / @B08 | GM-301。`similarity/runner.js:47–51,111–140` 保存运行中结果并在真终态发信号；`684-live-cluster-projection.test.js:11` 验运行中不挪卡，`684-round-complete-once.test.js:92,134` 验真比较与条件完成。继续执行取 @B06 封面事实；完成通知的右栏呈现取 @B08，消费侧共用缺陷见 689。 |
| 685 | 待依赖 @B06 | GM-302。`similarity/pairing.js:54–66,81–95` 产必要对并复用已完成对；`685-pair-reuse.test.js:22` 验一对复用、一对保持待比较，`pairing.test.js:15` 覆盖新×新。生产比较所需封面供货归 @B06。 |
| 686 | 待依赖 @B06 | GM-303。`main.js` 的 `onRoundClosed` 交 `similarity/drive.js:15–17` 推进，`686-crawl-settle-drive.test.js:14,59` 验抓取关轮推进和必要对未齐时不完成。在线封面获取及前台优先队列归 @B06，本轮仅认这条关轮接缝。 |
| 687 | 待依赖 @B06 | GM-304。`main.js:360` 启动调用 `similarity/drive.js:20–22`，runner 从持久层读全部运行轮（`:158–162`）。`687-resume-drive.test.js:10` 覆盖未勾选画师也续跑，`684-round-complete-once.test.js:113` 验重启补跑只完成一次；仍依赖 @B06 封面供给。 |
| 688 | 未交付（本批阻断） | GM-319。成轮投影与常规两态回顶各有执行证据（`688-order-projection.test.js`、`688-completion-rescroll.spec.js:73–85`）。真实 SSE 跨页试验发现视图仍按观看锚点选页，再回到该页顶。见 §5、§7。 |
| 689 | 未交付（本批阻断） | GM-320。`689-reorder-fact.test.js:26,32` 证实视图无参、通知出口有旗标；渲染与文案归 @B08。 `similarity-session.js:75–77,134–135` 的重试成功路径绕过已消费集合，重复 SSE 可重复通知，见 §5。 |
| 751 | 已交付 | GM-013。`dpy/marker.js:14–16` 同日已看规则，经 `waterfall/filter.js:55–64` 使用，只读已决定边界。 `751-marker-boundary.test.js:5` 验边界计算，`756-recovery-filter.test.js:92–95` 验生产路由过滤。绑定不会写 marker。 |
| 752 | 待依赖 @B06 | GM-040。`CardContextMenu.vue` 的 DPY 菜单 → `WaterfallPage.vue` → `DpyAction.vue:29–37` 明确操作。 `dpy.spec.js:17` 验右键入口和取消零请求，真实主入口确认后返回 `503 dpy_account_provider_unavailable`。 逐账号供货依 `ledger/SCHEDULE.md:267`。 |
| 753 | 待依赖 @B06 | GM-045。`dpy/computation.js:63–106` 展开多画师及重试目标。 `753-multi-artist-retry.test.js:9` 用真仓库加注入逐账号结果验证两画师各自结算、部分失败重试、保留已成功。真实账号结果按 `DPY-ACCOUNT-PROVIDER-01 @B06` 供货。 |
| 754 | 已交付 | GM-046。 `dpy/routes.js:15–18` 唯一确认门，`754-confirm-single-gate.test.js:26,33` 验 HTTP 拒绝及确认后只进入一次编排，`dpy.spec.js:17` 验取消零请求。DPY 路由只发布 mark。 |
| 755 | 待依赖 @B06 | GM-092。 `waterfall/repository.js:175–194` 与 `waterfall/filter.js:55–64` 以作品和来源回执区分补回。 `756-recovery-filter.test.js:29–95` 真实路由验失败后补回，成功历史和未发布候选不放行。后续抓取的真实封面门控与发布由 @B06 补齐。 |
| 756 | 已交付 | GM-093。 `waterfall/order.js:25–27` 接下载与 DPY 两层筛选；`boundary-filter.test.js:22–63` 验规则，`756-recovery-filter.test.js:29–95` 真路由只返回合格补回及正常新作，不放行 `gate_pending`。 |
| 757 | 已交付 | GM-121。 `dpy/computation.js:98–108` 更新目标与回执，`DpyAction.vue:29–37` 只接收回执并更新对话框。 `757-no-refresh.test.js:8` 与实际调用链交叉核对，提交未接强制页面刷新。 |
| 758 | 待依赖 @B06 | GM-122。 `main.js:358` 真实启动入口，`dpy/computation.js:18–54,111–121` 正常与恢复共用执行。 `758-resume-arbitration.test.js:31,61,105` 验 running 恢复完成、过时仲裁、保留已成功账号；缺供方时启动保留接缝，账号历史依 `ledger/SCHEDULE.md:267`。 |
| 759 | 已交付 | GM-123。 `dpy/computation.js:80–103` 继承旧决定序，`dpy/repository.js` 结算以新旧 seq 仲裁。 `759-retry-newer-wins.test.js:10` 验 C1 partial → C2 写 marker → C1 重试不覆盖 C2。 |
| 760 | 已交付 | GM-184。 `dpy/computation.js:7–15,63–72` 每画师每平台一目标，账号共享边界。 `753-mark-targets.test.js:8` 与 `mark.test.js:29` 验两个 P 账号同目标、Y 单独。真实账号成功供货按 752、761 登记。 |
| 761 | 待依赖 @B06 | GM-185。 `dpy/computation.js:18–54` 与 `dpy/marker.js:23–25` 以同画师同平台全部绑定账号为门。 `761-platform-complete.test.js:8` 和 `mark.test.js:40` 验 P 少一成功则不写 P marker、Y 可以独立成功；逐账号运行事实待 `DPY-ACCOUNT-PROVIDER-01 @B06`。 |
| 1041 | 未交付（本批阻断） | G14。 `1041-stream-wiring.test.js:28`、`similarity-subscription.spec.js:25`、§7 独立浏览器实跑证实单 SSE → 轮 GET → 页面刷新；通知展示归 @B08。完成刷新仍保锚选页、同轮重放可二次提交，见 §5。 |
| 1068 | 未交付（本批阻断） | RUN-02。 `1068-keep-position.spec.js:66–111` 与 §7 独立跨页对照都验证普通刷新保位，`1068-out-of-scope.test.js:5` 覆盖无关画师。完成路径保锚选页且核证失败可误触刷新；@B08 仅承接右栏渲染。 |

## §3 五项判定

### 3.1 功能完整

**不成立。** 30 行复核结果为 14 已交付、9 待依赖、2 不涉及、5 本批未交付。五条有本批反证的行以「未交付（本批阻断）」明示，@B06／@B08 的接缝范围见逐行表。账号供货已在 `ledger/SCHEDULE.md:267` 登记，实测生产缺供方 503，多画师成功与失败独立重试走真实计算与仓库，逐账号输入为注入数据。相似的 @B06 接缝包括进页、抓取关轮及启动恢复。现时引擎两段 pair 回调均报缺封面，见 `wiring/crawl-engine.js:27–30`，可执行的接缝证据是实际读写与驱动，封面和门控成功仍依赖供货。@B08 承接右栏文案、渲染和接收端订阅，当前页面消费前已构造通知载荷，该载荷仍有重复提交风险。

| 二审 r1 原阻断 | 本轮独立复核 |
|---|---|
| R2-B01 | 原缺陷关闭。 `main.js:358` 启动调用恢复。 `758-resume-arbitration.test.js:31,61,105` 以真库恢复最新 running 计算并写 marker，重用已成功账号。 |
| R2-B02 | 原缺陷关闭。 `689-stale-round-snapshot.test.js:38` 复跑陈旧入口的两轮交错，已完成轮页、簇、完成序、事件数不变。仓库的 running 条件与最终落簇同事务，见 `similarity/repository.js:292–305`。 |
| R2-B03 | 原装配断点关闭。原样 `server/main.js` 在隔离库运行，读单轮 `404 round_not_found`，读列表 `200 {"rounds":[],"nextCompletedSeq":0}`，瀑布流 `200`。 `689-http-sse-contract.test.js:41,159` 复跑真实路由和事件流；§7 Chrome 真 SSE 只建一条连接，两类帧分别取面板与刷新。 |
| R2-B04 | 原缺陷关闭。 `680-cluster-placement.test.js:11,25,35` 三场景通过，`cluster.js:11–52,69–126` 只把真实匹配组组成簇块，按合格新页时间稳定合并。 |
| R2-B05 | 扩展后补必要对与三处驱动已复跑。 `683-extension-settle.test.js:67,89` 验扩展后补对和有待配对时不完成。候选画师可查，但候选多页被压成单项，B03 仍阻断。 |
| R2-B06 | 页面订阅、取轮后范围、普通跨页刷新与零参视图回调已验证。完成仍保锚；失败核证／重试应用可跨过同一事实的提交约束。见 B01、B02。 |
| R2-B07 | 原 marker、筛选和回执断点关闭。 `756-recovery-filter.test.js:92–95` 真 HTTP 只出补回和正常新作；`main.js:229` 传真实 marker 读面；`waterfall/repository.js:175–194` 的补回依据读抓取公开接口。 |
| R2-B08 | HTTP 只消费组合根域实例，DPY、相似 wiring 和前端 API 已按业务分开，运行及终态簇统一以 `runner.js:35–51,133–137` 构造。残留测试专用产品公开工厂见 B06。 |
| R2-B09 | 确认前置只在 `dpy/routes.js:15`，`view.js:40` 路径无第二套排序，`alignedHitOf`、公开 `flush` 均无命中。M5 当前仍有无人消费的产品公开面和重复表示，见 B06、B07。 |
| R2-B10 | 归属矛盾关闭。新排期指向 @B06，`753-multi-artist-retry.test.js:9` 与 `752-route-provider-unavailable.test.js:13` 均通过。真实主进程 `POST /api/waterfall/dpy/mark` 亦回该类型化 503。 |
| R2-B11 | 两项原缺陷关闭。 `681-comparator-immutable.test.js:7` 核深冻结； `rg -n __similarityNotified src` 无命中。当前组合根另有未登记的 M5 状态，见 B05。 |

### 3.2 模块化（四子条 + 20 KB）

**不成立。** 接口与状态纪律有阻断。组合纪律和体积通过。域测试通过本节列出的公开入口执行。

| 文件或职责组 | 生产依赖与消费 | 移走该问题时一起失效的输出 |
|---|---|---|
| `src/web/main.js` | 依赖面板流、store 修订函数、`createStreamHandlers`、`createSimilaritySession` 与勾选投影的导出。入口挂载前用 Vue 原型交会话，页面取订阅接口。 | 移走浏览应用启动，挂载、注入、根路由、面板读取与 SSE 装配一起失效。选择通知的双份持有见 B07。 |
| `src/web/shell/stream-wiring.js` | 无 import。 `web/main.js:90–97` 唯一工厂调用，其产物由 `panel-stream.js:11–17` 注册，四类帧分别交已注入的依赖。 | 移走浏览器面板 SSE 的帧分发，面板重读、工作台与抓取修订触发、相似事件转交一起失效。各业务能力仍由各自模块承载。 |
| `src/web/waterfall/similarity-session.js` | 只调用投影模型和相似 HTTP 公开函数。 `web/main.js` 调 start、stop；`stream-wiring.js:14` 调事件处理；`WaterfallPage.vue:171,175` 订阅与注销视图应用；B08 可接通知参数。 | 移走应用会话对相似轮完成事实的消费，范围判定、补取、视图回调、游标写入与通知输出一起失效。首次和补跑提交仍分叉，见 B02。 |
| `src/server/wiring/crawl-engine.js` | 只取抓取 engine、gates 和准入公开工厂。 `server/main.js:290–302,313,354–357` 使用 engine、提交包装和 pump。 | 移走抓取执行装配，派发及其重扫提交、单飞推进和恢复入口一起失效。运行状态封闭在每个 wiring 实例。 |
| `src/server/main.js`、`http/routes.js` | 进程只 import 各域公开工厂；把相似读面作为 getter 供瀑布流，用 `publishWaterfall(detail)` 送真实事件名。HTTP 组合消费已装配域，没另建第二个生产实例。 | 移走进程装配，域启动、恢复和退出失效；移走 HTTP 路由组合，端点绑定和注入一起失效。M5 未登记可变引用在 B05。 |
| `src/server/waterfall/domain.js` 与 `view/order/snapshot/filter/routes/repository` | domain 按导出的工厂装配同一 repository、order、view 并发布经过归一的只读相似面。路由、预览与 DPY／相似接线使用这些签名。瀑布流 repo 在候选路径直读抓取私有表，见 B03。 | 移走瀑布流域装配，实例的可见序列、冻结分页与 HTTP 读取一起失效。排序、筛选、冻结和 HTTP 各自有专属下层职责。重复来源投影见 B07；无生产消费者的 foundation 见 B06。 |
| `WaterfallPage.vue` script | 它是唯一生产相似视图消费者。script 连接页面加载、保位、翻页、偏好与预览／DPY 子组件；下层模型和子组件工作经显式事件与接口。 | 移走瀑布流页面，页面文档的请求提交、定位、交互编排与控件回执一起失效。预览模型与 DPY 规则留在其独立域，完成与普通刷新的位置边界见 B01。 |
| `similarity/{repository,read,runner,drive,admission,executor,pairing,cluster,comparator}.js` 与 `wiring/similarity.js` | read 供路由／view，runner 供 drive 和落对监听，admission 接候选页和封面输入，executor 持久化必要对。pairing、cluster、comparator 从各自导出边界被同一领域的上述消费者使用。 `runner.js:84–90` 读取原始 SQL 行并再定义 running 查询选择，见 B07。 | 移走各自问题，轮账、只读口、轮推进、入口适配、候选准入、成对执行、配对身份、簇顺序、图像比较分别共灭。相似 wiring 的各实例都依赖同一相似域装配。 |
| `dpy/{computation,marker,repository,routes}.js`、`wiring/dpy.js`、`DpyAction.vue`、`DpyConfirmDialog.vue`、`dpy-api/model.js` | DPY 路由调编排，启动调恢复，瀑布流查询 marker。前端由卡片菜单发起并经对话框确认，调用 DPY API。 | 移走 DPY 的计算、边界、持久化、HTTP 或确认交互，各层各自的输出共灭。路由确认逻辑只存一处。 |
| `crawl/{artist-round-repository,repository,rounds,task-event-repository}.js`、 `artist-panel/stream.js`、017–019 迁移 | 抓取仓库提供画师轮状态和补回的回执事实，`rounds` 对外告知关轮。事件流按名称广播未改底层为第二连接。迁移分别定义相似轮、DPY 与重扫来源记录，由相应仓库使用。 | 移走画师抓取快照、任务事件、关轮或 SSE，各自读写及信号一起失效。跨域重复取当前抓取轮见 B03。 |

- **接口**。上述五个指定模块均通过导出工厂和函数交接；实际向下追踪发现 `waterfall/repository.js:200–207` 越过 `crawlRepo`，直接访问 `crawl_task/crawl_round/crawl_work` 表结构，重复 `crawl/artist-round-repository.js:7–12` 已导出的当前抓取轮判定。补回事件读取已改为公开回执接口。相似 runner 仍在应用层消费 `related_round_id`，见 B07。
- **单一职责**。上表逐项核对输出和生产调用方。四个指定重点文件的对外输出可随其承担的问题共灭。 `WaterfallPage.vue` 的问题在刷新入口语义和提交，而非组件接入 DPY 和预览。
- **组合**。用本工程 `D:/tmp/legacy-snapshot2` 的登记基线（`ledger/legacy-audit.md:11`）作保守外圈，避免将早于 M5 的文件视为新工程另一个来源。逐文件对比 `src` 206→251，新增 45、移除 0；在新增生产代码内逐文件扫 `\bextends\b`，唯一外圈命中是 `library/rename-undo.js:6`。与该基线中的 `renamer.js` 以及已收口的存量整改比对，其为已批准迁移的 B03 错误类型（`ledger/legacy-remediation-plan.md:110`）。M5 新增命中为 0。
- **状态**。本席快照 `state=0`，`rg -n '@state-holder' src` 无命中。 `store.js` 豁免，页面用 `getWaterfallUi` 读取并经 setter 更新，修订由根 SSE 分发推进； `panel-stream.js:5–23` 豁免，`main.js` 打开和关闭， `exit-flow.js` 退出失败重开。会话 Map/Set、runner 在途 Set、重扫单飞归工厂实例。 `main.js:195,242` 的新增模块级 `let similarityDrive` 未登记，唯一赋值在 :242，直接读于 :200、:360，同一引用由 :324 另从 `similarityDomain.drive` 取。旧状态例外无法覆盖该写者。
- **20 KB**。对 `src,tests,tools` 按钩子扩展名逐文件实扫 `CODE_COUNT=0`。 `pinyin-table.json` 和 `tag-cn.json` 是登记 JSON 数据文件，均在代码后缀范围外。

### 3.3 禁止补丁套补丁

**不成立。** 视图层唯一的整轮完成回顶点是 `WaterfallPage.vue:289`。首屏恢复 `:206–210`、严格／宽松主动切换 `:267–279`、跳页 `page-navigation.js:46` 各有独立入口。 `WaterfallPage.vue:296–304` 独自计算视口作品，`:316` 把它送服务端； `waterfall/routes.js:33,62` 解协议，`view.js:58–61` 和 `snapshot.js:81–85` 从同一份全序计算归属页。当前错误是完成、主动筛选与普通刷新共用无条件保锚请求，见 B01。退出预览、侧栏与仪表盘的 `scrollTop` 命中各自局部滚动。DPY 的 `anchorWorkId` 是右键选定作品，经 dpy-model/api、HTTP 与持久层传递。 `rg -n 'refreshPositionOf' src` 退出 1，0 命中。

`reordered` 的唯一计算点是 `runner.js:70–81`，`repository.js:292–305` 一次持久迁移。同一事实经 GET 回到浏览器，`similarity-session.js:121` 只把它放在通知数据中，回调无参。 `runner.js:140` 还在服务器 SSE 帧上重复传值，浏览器 `handleWaterfallEvent` 只读 kind/artistId/roundId；该额外字段是未消费表示。顺序判断仍漏实际筛选模式，见 B04。 `waterfall/repository.js:200–203` 自行实现一次当前抓取轮选择，抓取仓库已有等价查询。 `runner.js:84–91` 与 `similarity/repository.js:205–210` 各持一份 running 范围选择，见 B03、B07。

### 3.4 禁止给不存在的东西加判定

**不成立。** 零读者机检为 `PASS ZERO-READER keys=1104`。 `createStreamHandlers` 有 `web/main.js:91` 真实调用，产物通过 `Object.entries` 迭代注册，所以机检对四个键标 TEST_ONLY 是动态读法的局限。 `visibleAnchorWorkId` 是 Vue 内部方法，实际调用在 `WaterfallPage.vue:316`。 `applySimilarityCompletion` 也有页面订阅。DPY 确认只在 HTTP 前置，`view` 已移除二套排序后备，`flush` 已收为私有。

`createWaterfallFoundation` 的唯一 import 在 `689-http-sse-contract.test.js:7`，生产调用方为零。 `createSimilarityDomain` 的生产消费者只读 `read` 与 `drive`，其余四个返回成员没有当前生产读者，且 @B06 可直接核对范围内真实需要的入口。 `web/main.js:55,59,61,102` 的选择监听集合有存入与清理，分发实际只读 :60 持有的独立回调， `similarity-session.js:227` 丢弃注销函数。该整套集合与注销没有运行期读路径。见 B06、B07。

### 3.5 修改空间

**不成立。** 视口作品求取目前一处，页归属查询另有统一的后端入口。初次完成回调与补跑都调用同一订阅接口，却在不同地点提交完成状态，形成 B02 的重入缺陷。同一完成序和重排值应以持久终态为准，当前初次路径更新 `consumedRounds`，补跑只写 cursor。 范围成员谓词统一由 `similarity-model.js:33–34` 给出，多次 await 前后复核有必要；补跑成功漏掉提交前的活范围复核。运行轮存储查询、选择通知回调与同一排序投影中的展示源还有重复表示，见 B07。

## §4 原件核对

| 原件 | 原文 | 实现核对 |
|---|---|---|
| `DOMAIN_LOCKED.json:1` 第 3 记录 · RUN-02 | 仅相关整轮相似度真正结束后，统一全流重排且不保护观看/滚动位置；若确实重排与检索完成合并为一条通知，否则仅完成通知；普通非该事件后台更新仍保位；部分成功先发布不得宣称检索整轮完成。 | 普通名单回执走 `BlacklistModal.vue:104` → `WaterfallPage.vue:340–341` → `:316`，保锚有效。完成走 `:171,287–289` 仍传锚；会话连续核证失败后能误发视图完成信号，见 B01、B02。 |
| `GM_F06.json:1` 第 14 记录 · GM-319 | 同一画师整轮相似度检索期间持续计算保存结果，但不因每组新相似关系即时移动已显示卡片；整轮真正完成时按相似簇和既定排序对整个画师瀑布流统一重排，明确不保持当前滚动/观看锚点；确实重排才提示已重排，通知规则见GM-320。新作的入流只能按GM-324/325发布门槛执行。 | `runner.js:111–140` 先记运行结果后条件结算，`view.js:21–25` 只消费最新已完成簇，`684-live-cluster-projection.test.js:11` 复跑通过。实际完成刷新仍选旧观看作品所在页，且重排旗标漏筛选模式，见 B01、B04。 |
| `GM_F06.json:1` 第 15 记录 · GM-320 | 相关相似度检索整轮真正结束时将完成状态与实际全流重排状态合并为唯一准确通知；确实重排则提示检索完成且已重排，没有重排则只提示完成。不重复弹窗、不误报；部分成功先入流不代表整轮检索完成。 | 服务端一次条件终态，`runner.js:133–140`；`similarity-session.js:36–41,121–122` 的浏览器视图回调零参，重排旗标仅交浏览器通知载荷。GET 是事实读取，SSE 自带的旗标是消费端未读副本。重试会重复提交，筛选时会误报，见 B02、B04。右栏文案待 @B08。 |
| `GM_F05.json:1` 第 11 记录 · GM-051 | 普通后台瀑布流更新以当前浏览作品为锚点，尽量保持位置；整轮相似度检索真正结束后的全流重排按GM-319例外执行。 | 普通保位经 `WaterfallPage.vue:296–316` 求视口锚与发请求，`routes.js:59–63` 和 `snapshot.js:81–85` 定位跨页，§7 正反对照通过。`:292–293` 注释仍说筛选切换统一保位，实际 `:279` 回顶；也把浏览器自然保位归入仅首屏 `:206–211` 使用的 651 定位链，完成回顶虽发生但 `:316` 仍保观看锚。 |

## §5 阻断（若有）

1. **B01 · 完成刷新仍保护观看锚点**（688／1041／1068，最高要求 1）。 `WaterfallPage.vue:287–289` 先用普通 `refreshView()` 请求，`:316` 总是提交锚点，服务端按作品归页后页面才执行 `scrollTo(0,0)`。两种 `reordered` 的真实 SSE 跨页试验都到第 2 页，去锚对照到第 1 页。主动严格／宽松切换 `:267–279` 也复用了同一带锚请求，与该入口回全流顶部的意图冲突。让完成与主动回顶请求从无观看锚点的全流入口重建，补跨页成轮反例。
2. **B02 · 失败续跑绕过核证与去重**（689／1041／1068，最高要求 1、3、5）。 `similarity-session.js:63–77` 把核证抛错的项改标 view，后续先应用无事实的刷新；`:75–77` 又绕过 `:118–134` 首次提交的已消费集合，重复 SSE 重交通知。两条独立执行证据在 §7。用同一状态推进约束核证、可见范围和提交，分别以连续失败、成功重试后的重放验收。
3. **B03 · 准入候选页的身份和抓取读面**（683，最高要求 1、2、3）。 `waterfall/repository.js:197–219` 直查抓取域内部表并复制「最新任务即当前轮」；对候选行一律给 `pageKey:null`。真库有 P 的 p0/p1 时，`review-r3-admitted-pages.mjs` 实测只求得一个 null 页并让准入汇总返回 `ok:true`。比较器／封面供货交给 @B06 也无法从已丢失的身份恢复必要对。对真实抓取读面和页身份的接缝用多页候选验收。
4. **B04 · 真重排旗标漏实际筛选模式**（689／1041／1068，最高要求 1、5）。 `runner.js:70–81` 两次调用 `orderOf` 均未带真实 `strict`，默认模式见 `order.js:17`。浏览视图确实带 `strict`（`view.js:40`）。真排序、真持久事实的反证中，当前严格序列 `[2]→[2]`，未筛选全序 `[1,2,3]→[2,1,3]`，唯一结果仍为 `reordered:true`。 @B08 只消费该布尔无法纠正误报。验收需同时区分当前可见序变与仅隐藏序变。
5. **B05 · 新模块级可变引用未登记**（最高要求 2 状态纪律）。 `src/server/main.js:195` 声明、`:242` 赋值，关轮 `:200` 与启动 `:360` 直接读，HTTP 装配 `:324` 则读同一域对象的 drive。快照无登记。使用单一组合实例，经明示注入供真实调用方。
6. **B06 · 产品模块遗留测试专用公开面**（最高要求 4）。 `waterfall/foundation.js:7` 的工厂只有 `689-http-sse-contract.test.js:7,50` 使用，真实主链直接用唯一域。生产相似组合只读 read/drive，`wiring/similarity.js:27–33,67` 还暴露仓库、runner、executor 和 admission 实例给测试或待集成。将测试接到实际有读者的产品入口，留下确有归属和需要的下游签名。
7. **B07 · 同一事实在相邻层重复表示**（最高要求 3、4、5）。 `runner.js:84–91` 在取仓库原始行后复刻 running 范围，而 `similarity/repository.js:205–210` 已持有同一查询语义。 `web/main.js:54–61,70,102` 同时将唯一勾选回调存入集合与变量，注销不影响实际分发。 `waterfall/order.js:21–22` 已把展示源放在卡片上，`view.js:42–47` 对同一来源与同一 priority 再算一次。收敛各事实的提供面和读取面，避免规则修改需同步多处。
8. **B08 · 指定 PowerShell gate 未过**（出场 gate）。原脚本 2 次构建、各打印两条 `ok`，两次均 `ok=1 not ok=0`、退出 1。 `run-e2e-1068.ps1` 打印最后的日志前虽等待 3 秒，却以等待前的计数决定退出。仓外直接用 Playwright 跑相同用例的 2 passed 已入 §6；指定原入口仍需以完整两条结果计数并返回 0。

## §6 gate 实测

候选文件集合为当前 `src/`、`tests/` 全量，包括未跟踪文件。每行取相对路径（`/` 分隔）＋一个 TAB＋该文件原始字节的 64 位小写 SHA-256＋LF，按路径排序，UTF-8 无 BOM。清单 **562 行／58,894 B**，SHA-256 **`5641dfbb6830a85c3cfd6817625cb99330e3d39c99552fdf80335e601d23030d`**。 [全量候选字节清单](D:/tmp/b05m5-r3-_txwib9v.tsv)

测试、构建和变异都在仓外。 `D:/tmp/b05m5-r3-_txwib9v` 的初始 `src,tests` 字节清单与产品仓相等。在副本复制了候选测试、其模块与依赖数据、校验器及输入。 `node --test` 覆盖全量候选用例，副本不携带 `artifacts/B03/snapshots/m01-closed` 内旧轮测试副本。比对基线是本工程经登记的早期 R275 清单，不从 Git HEAD 推定 M5 的范围。

| 命令或检查 | 本席实际输出 |
|---|---|
| `node --test` | Node v24.21.0，`tests 1078 / pass 1077 / fail 0 / skipped 1`，退出 0。末四行依次是 `ℹ cancelled 0`、`ℹ skipped 1`、`ℹ todo 0`、`ℹ duration_ms 24494.5448`。 |
| `Get-ChildItem src,tests,tools -Recurse -File` 按钩子代码扩展名过滤 `Length -gt 20000` | `CODE_COUNT=0`。 `pinyin-table.json`／`tag-cn.json` 是登记数据文件。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，退出 0。统计 `未实现 41 / 已实现 66 / 待依赖 15 / （待填） 30 / 不涉及 1`。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1104`，退出 0。动态事件键有 TEST_ONLY 提示，真实消费在 `panel-stream.js:11–17`。 |
| `node tools/export-contract.mjs --out D:/tmp/b05m5-r3-snapshot.json` | `SNAPSHOT modules=228 seq=28/30 missing=2 state=0 out=../b05m5-r3-snapshot.json`，末行 `missing seq: 124,125`，退出 0。 |
| `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1` | 第一次构建 `✓ built in 26.10s`，第二次 `16.50s`，均 `vite exit: 0`。两次均打印 `ok 1 …688`、`ok 2 …1068`，末行均 **`=== summary: ok=1 not ok=0 ===`**，实际退出 **1**。 |
| `node node_modules/@playwright/test/cli.js test --config review-r3.config.mjs tests/e2e/waterfall/688-completion-rescroll.spec.js tests/e2e/waterfall/1068-keep-position.spec.js --reporter=list` | Chrome 单 worker，`2 passed (5.3s)`，退出 0。该独立复跑不改变指定 gate 的退出码。 |
| 同一单 worker 命令选 `admission.spec.js`、`cluster.spec.js`、`dpy.spec.js`、`similarity-subscription.spec.js` | `4 passed (5.6s)`，退出 0。 |
| 聚焦 Node 复跑，相似、DPY、轮装配、选择、补回等文件 | `tests 107 / pass 107 / fail 0`，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 non-G，`zip_compared=true`。 |

## §7 变异与端到端复现

### 四项变异

均取同一冻结候选的独立仓外副本。浏览器两项各重建 Vite 用当前 bundle，Chrome 单 worker 直跑指定 spec。两项 Node 单测走原文件，未改产品仓。

| 变异与复跑 | 实际输出 |
|---|---|
| 删除 `WaterfallPage.vue:316` 刷新 body 的 `anchorWorkId` 后跑 `1068-keep-position.spec.js` | `1 failed`，`:97` 原作品 2 的 DOM `Expected: 1 / Received: 0 / Timeout: 5000ms`，退出 1。 |
| `similarity-session.js:41` 的 `cb()` 改 `cb(detail)` 后跑 `node --test tests/unit/waterfall/689-reorder-fact.test.js` | 字面变异中函数尚无 detail，`fail 2`，两例均 `0 !== 1`，退出 1。另跑可绑定 detail 的有效变异，令 `consumeCompletion` 传实参进 `applyToViewers(detail)`，其余断言照旧，结果 `pass 1 / fail 1`，`:29` 参数数 `1 !== 0`，退出 1。 |
| 删除 `WaterfallPage.vue:289` 的 `window.scrollTo(0,0)` 后跑 `688-completion-rescroll.spec.js` | `1 failed`，`:80` 仍滚在 `600`，期望 `0`，退出 1。 |
| 将 `stream-wiring.js:14` 的 `waterfall-changed` handler 置空后跑 `node --test tests/unit/web/1041-stream-wiring.test.js` | `pass 2 / fail 1`，`:31` 会话调用计数 `0 !== 1`，退出 1。 |

### 仓外浏览器复现

在 `D:/tmp/b05m5-r3-_txwib9v` 运行 `node review-r3-probe.mjs`。Chrome 加载候选 Vite bundle，连接隔离 SQLite、真实路由和 SSE。审查夹具仅暴露测试控制的 SSE 发布函数，完成轮以真实相似仓库承载并为两态分别播种；应用端触发与 HTTP 路径保持候选原状。普通场景从 18 张开始，1280×800、滚动到 600，本轮独立数据在视口顶边横跨的是作品 2（top=-544、bottom=80）。追加 40 张更早同画师作品，经真实名单 UI 保存回执触发。对照重发同一 body，仅移除 `anchorWorkId`。完成场景使用同类跨页数据，经真实 SSE 触发。

| 场景 | 所见请求与回执 | 响应与画面 |
|---|---|---|
| 普通刷新 +40 | 名单 `PUT /api/ui-prefs/waterfall_blacklist 200`；`POST /api/waterfall/refresh` 实发 `{"strict":null,"viewId":"wf-1-1700000000000","anchorWorkId":2}` | `page=2 / anchor={"workId":2,"page":2} / count=18 / containsWork=true`；作品 2 仍可见，scrollY 600→600。 |
| 去锚对照 | 同 strict、同 viewId，只删锚点 | `page=1 / anchor=null / count=40 / containsWork=false`。 |
| 真实 `waterfall-changed`，`reordered=false` | 一个 EventSource，`panel-changed` 获取面板 200，完成帧获取轮事实 200，再次请求刷新仍发 `anchorWorkId:2` | `page=2 / anchor={"workId":2,"page":2} / containsWork=true`；scrollY 600→0，重置的是第 2 页。去锚对照是第 1 页且无作品 2。 |
| 真实 `waterfall-changed`，`reordered=true` | 一个 EventSource，面板 200、轮事实 200，仍发 `anchorWorkId:2` | 同样 `page=2 / anchor={"workId":2,"page":2} / containsWork=true / scrollY=0`；去锚是第 1 页。 |

实际输出 `REQUIRED_CROSS_PAGE=PASS; SSE_TO_VIEW=PASS`，随后「整轮完成刷新不能用旧观看作品选页」断言红，`actual {workId:2,page:2} / expected null`，退出 1。普通跨页场景与 spec 一致，独立 SSE 试验发现完成入口仍保锚。

### 其余可运行反证

| 仓外命令 | 实际输出 |
|---|---|
| `node review-r3-verify-retry.mjs` | 同轮 SSE 三次、轮 GET 始终模拟 503。核证累计 `1→2→2`，视图动作 `[]→[]→["refresh"]`，退出 1。 |
| `node review-r3-replay-duplicate.mjs` | 同轮有效事实，第一次视图失败，再试成功，第三次重放。同轮应用 `1→2→3`，通知 `0→1→2`，游标 `null→"3"→"3"`，退出 1。 |
| `node --test review-r3-admitted-pages.mjs` | 真库候选作品已有 `versionKeys=["p0","p1"]`，输出 `admitted=[{"workId":2,"pageKey":null,"postedAt":200,"source":"P"}]`，收到的必要对只含 `peerWorkId:2, peerPageKey:null` 且接缝返回 `{"ok":true}`。页身份断言 `actual [null] / expected ["p0","p1"]`，退出 1。 |
| `node --test review-r3-reordered-strict.mjs` | 两张已取得且在盘的作品在严格模式排除。真实排序与 SQLite 轮提交，严格视图 `[2]→[2]`，未筛选视图 `[1,2,3]→[2,1,3]`，完成事件 `reordered:true`，断言 `true !== false`，退出 1。 |

## §8 观察项

- `688-completion-rescroll.spec.js` 以 18 张卡验证回顶，旧、新锚点都会落在第 1 页，因此对完成刷新携带错误页锚无区分力。它在删除回顶动作时能变红。
- `1068-keep-position.spec.js` 现有 40 个更早作品和可见性断言，已跨越页边界。本席追加 22 张对照仍在第 1 页，Chrome 自动把 scrollY 从 600 调至 2805，原卡相对视口顶边仍为 -544px，作品位置是有效判据。
- `757-no-refresh.test.js` 的服务器测试只覆盖计算不重建视图，前端是否刷新由真实 `DpyAction.vue` 回执链补核。生产成功输入仍归 @B06。
- 本轮依 30 seq 批次交付口径登记审查结论，536＋19 原始勾选行保留在全工程终局闸。
