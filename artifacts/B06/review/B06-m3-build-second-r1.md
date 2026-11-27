SECOND_REVIEW_FULL: FAIL/9

# B06 M3 施工全量审核 r1

派单越界检查：无

## M3-1 功能完整

逐字核对 `obligations-m3.md` 和权威 `G_CURRENT_EFFECTIVE_CLEAN.json:459/519`、`GM_F09.json:1`，`RULE_DIFF=0`。按 `fill.json.rows[seq]` 对照 CSV 的 id、loc、test→ev、status、depends，`ROWS=13 FIELD_DIFF=0`。37 个 loc 均逐行读到对应函数、接线或样式，具体运行效果另见下表与跨层反证。用 PowerShell `Import-Csv -Encoding UTF8` 逐行分割 test 字段的 `; `，对每行独立执行 `node --test --test-reporter=tap @paths`，每组 exit=0，合计 34 pass / 0 fail / 0 skip。以下各行的测试文件取 CSV 的 `test` 原值。

| seq | 原文义务与真实链路 | 实跑 pass/fail | 判定 |
|---:|---|---:|---|
| 69 | 设置保存容量 → 白名单正整数落库 → 预览缓存读取新上限并按 LRU 淘汰。预览的在途 Promise 与浏览端字节独立。 | 15/0 | 容量功能成立，读写重复约束见 M3-5/6。 |
| 79 | 无自定义缓存目录与清除项。高清进程内、封面固定 `dataDir/cover`，与正式图库隔离。 | 2/0 | PASS。 |
| 740 | 缺封面且网络失败 → GET 404 → fetchCoverBlob 返回 null。卡片、元数据和占位保留。 | 2/0 | PASS。 |
| 741 | 封面落盘并跨重启，按画师清理。高清预览仍为独立内存缓存。 | 1/0 | 隔离与重启成立。写盘失败处置见 M3-3。 |
| 742 | previewFacts 的本地完整路径 → sharp 原比例缩放。本地失效后进入站点远端取图。 | 3/0 | 常规本地缩放成立。P 站及远端边界见下文。 |

| 743 | 菜单清理目标画师 → POST → 仅匹配画师索引条目。路由表无全站清除。 | 2/0 | 目标隔离及全站入口缺席成立。 |
| 744 | 原卡片同尺寸、同类名的占位和图片，列位置由元数据跨度决定，图片到达不改网格。 | 1/0 | PASS（静态样式、布局函数）。 |
| 745 | 清理自身不排全量，当前卡可按需重取。前一代失败可在清理后复活，前一代成功可吞掉明确的新需求。 | 1/0 | FAIL，F03。 |
| 746 | 有三组数据与域内队列。真实当前视口未单独优先，生产调度未接共享端口池。 | 2/0 | FAIL，F01、F02。 |
| 747 | 临时失败正常可退避。重复视口排程可跳过退避，后台写盘异常可逃逸。 | 1/0 | FAIL，F03、F04。 |

| 748 | SSE 在线可令卡片原位替换。事件在重连前丢失后，当前卡片无补取入口。 | 2/0 | FAIL，F06。 |
| 749 | 占位可进入详情，首显已有元数据，正常异步图片加载完成后自动呈现。 | 1/0 | PASS。已失败的高清详情恢复见 W01。 |
| 750 | 真实视图只提供逻辑页卡片，未把重开画师的全量作品送至后台，前台资源优先也未接入。 | 1/0 | FAIL，F01、F02。 |

P 站硬要求单列复核。独立运行 `node D:/tmp/b06-m3/review-r1-probes.mjs resize`，1600×800 → 800×400，800×1600 → 400×800，均是 WebP。实际 `sharp.resize` 参数 `fit: 'inside', withoutEnlargement: true` 位于 `src/server/cover/generator.js:104–110`，登记用例亦实测小图不放大与零出网。本地段 PASS。P 站远端先经 `src/server/platform/adapters/pixiv.js:15–26,81–85` 选择原比例 URL，但生成器再次回退到已经被封面选源拒绝的 `originUrl`。独立探针显示禁用地址仍被取件并生成 1:1 缓存，远端段 FAIL（F05）。

## M3-2 改动完备性

以基线 JSON 的 875 个键为路径集合（`src`、`tests` 及 `artifacts/B06/fill.json`），逐文件读取现有字节并比较完整 SHA-256。现有 894 项，新增 19、修改 21、删除 0。将报告 §3 的新增、修改清单分别按文件路径对照，集合一致。审计范围内除 fill 外的三个施工件单独取哈希。

`node D:/tmp/b05-fp.cjs` 实跑及独立复算均为 `FILE=893 BYTES=62703 SHA=b11c1288b1030d5060e955a1d3d3cc7f42963b9fda098dfe989968a3738984f1`，与申报一致。BYTES 为指纹清单长度。四件记录文件 SHA-256：

| 文件 | SHA-256 |
|---|---|
| `artifacts/B06/fill.json` | `25ad9e30108cdadda44a9aea1d2e7b450a2c82c01abd2e51fd2d0d2e9723cc17` |
| `artifacts/B06/m3/rows-b06-m3.csv` | `34cd287347fffd06d8573f4521389395811aef1af7b869a6f1b4ef59c058f601` |
| `artifacts/B06/m3/contract-snapshot.json` | `93d46e33ed8c829a421b8799a1de624fb7bce4b6046ed1034c74a45a3489989c` |
| `artifacts/B06/m3/report-b06-m3-build.md` | `2d82a85d37fa32fa2d63d1eb3d199cb8782187f5bf8606dcf8e013ecc388532f` |

本项 PASS。

## M3-3 跨层消费端联动反证

探针在仓库根运行，入口为 `node D:/tmp/b06-m3/review-r1-probes.mjs <模式>`。网络响应只取夹具，组件探针执行候选 SFC 的实际 script 方法，未运行浏览器、构建或全量测试。

- 高清路径已核。PUT 由 `src/server/crawl/task-routes.js:54–64` 调用偏好校验并持久化，生产 `src/server/http/routes.js:76–80` 提供动态读值，`src/server/preview/cache.js:35–60` 只淘汰已完成条目，不取消 inflight，成功响应仍可返回给当前预览。容量收缩在下一次缓存命中或成功写入时执行。封面磁盘路径 `src/server/cover/cache.js:32–37` 与高清进程内 Map 分离，已验证跨重启、目标画师隔离以及既有预览在途结果。
- **F01 · 视口排程输入漏作品、把前后渲染缓冲当当前屏（seq 746/750，需求与跨层契约）。** `src/server/waterfall/snapshot.js:22–32` 经 `paging.js:6,18–20` 仅返回当前逻辑页，`src/web/waterfall/WaterfallPage.vue:31,37,220–228,263–273` 将该页 items 送入 Masonry 和封面排程，`WaterfallMasonry.vue:137–147` 仅从这些 items 发三组，`cover/routes.js:50–57` 也没有画师范围或未加载页扩展。左侧单独查看目前只在 `src/web/artist-panel/ArtistPanel.vue:358–360` 写 viewingArtistId，瀑布流读面实际使用勾选集合，见 `src/server/waterfall/domain.js:69`、`view.js:18–39`。探针 `viewport` 用真实快照、布局与 POST 客户端，单画师 45 项、2 页，重开首屏请求只送 40 项，41–45 均缺席。相同探针实际可见第 11 张，但 `layout-model.js:65–69,73–88` 标为 visible 的是 [10,11,12]，同组按序入队，屏前缓冲第 10 张排在当前屏之前。组件的 `entry.rendered` 挂载 GET 同样使用这一缓冲（`WaterfallMasonry.vue:18–24`、`WaterfallCard.vue:58–60`）。`750` 用例手工把四个作品全部送到路由，不能证明生产页能产生全画师任务。
- **F02 · 生产远端封面绕过共享端口池（seq 746/747/750，跨层契约）。** `src/server/main.js:89,315–347` 创建平台池，但传给 `createRoutes` 的服务未带该池。即使装配端提供 `platformPool`，`src/server/http/routes.js:35–83` 也未读入，`src/server/wiring/cover-domain.js:14–27` 把 pool 默认作 null，`src/server/cover/generator.js:87–101,134–142,168–179` 直接走 egress=undefined。`src/server/platform/http-get.js:47–52` 对此不配置代理 dispatcher。用实际 `createRoutes`、真实封面 wiring、临时 SQLite 夹具与代理调用哨兵跑 `pool` 得 `{"status":200,"acquire":0,"seen":[{"pageEgress":null},{"imageDispatcher":false}]}`。`746` 测试分别跑本地原图队列和手工 pool.acquire，从未把候选生产封面送入池，无法证明前台预览/正式下载对后台封面让位。
- **F03 · 清理代次与退避没有贯穿在途、重排（seq 745/747/748/750，需求与运行时）。** `src/server/cover/generator.js:206,220–225,239–249,295–325` 在失败分支登记重试后才检查清理代次，且 GET 会继承作废任务的 Promise。探针 `purge` 先取封面、再清理，释放旧成功前提出新显示请求，得到 `first=false second=false fetches=1 timers=0 written=false events=0`。当前卡得 404，既无新任务也无就绪可等。反向释放旧失败且没有新显示请求，得到 `fetches=2 timers=1 written=true events=1`，清理后仍在后台重建。探针 `retry` 复投同项视口组，原退避定时器未触发，尝试次数从 1 立即升为 2。滚动导致组签名变化时，同项可由新组再次进入 `runSingle`，清掉仍在等待的退避。串行的正常重试与不阻塞其他工作已在 747 绿测覆盖。
- **F04 · 后台写盘错误裸拒绝，第二阶段替换失败留有孤立正文（seq 741/747/750，运行时）。** `src/server/cover/cache.js:81–95` 先重命名正文，再重命名元信息，失败只清两个临时路径并抛出。`src/server/cover/generator.js:227–235,274–284` 后台链只调用 finally，后继 Promise 没有 catch。探针 `write` 只在临时封面目录使第二次重命名失败，实跑 `scheduled=1 rejection=EPERM files=["1_single.bin","1_single.meta.json"] has=false events=0 timers=0`（其中 .meta.json 为注入故障的目录）。两件 .part 已清除，最终 .bin 已留盘，且收到 `unhandledRejection`。候选无处理该事件的入口，正常 Node 24 运行相同拒绝可使进程退出。已有 741 用例传 null 字节，在 :65–67 直接退出，没进实际临时写和回滚。
- **F05 · P 站有两处封面来源决定，生成器回退可绕过拒绝（seq 742／P 站硬要求，需求与单一权威）。** `src/server/platform/adapters/pixiv.js:15–26,81–85` 忽略裁切路径并让 coverUrl 为 null，`src/server/cover/generator.js:134–143,169–184` 又用未经该选择的 originUrl 发图请求，`normalizeRemoteCover:113–131` 对 800px 内图像直接返回。探针 `pixiv` 用真正适配器与生成器，为一页提供合规 URL、另一页仅提供裁切地址。输出 `rejected=null requests=["https://fixture.invalid/img-master/p0_square1200.jpg"] actual=[240,240] original=[1200,600]`，旧测试只覆盖尚有有效 coverUrl 的形态。
- **F06 · 就绪增量缺失时，已挂载普通卡没有恢复路径（seq 748/750，跨层契约）。** 在线链真实可达：`src/server/main.js:318` → `artist-panel/stream.js:42–44` → `src/web/shell/panel-stream.js:13–17` → `stream-wiring.js:16` → `cover-events.js:5–11` → `WaterfallCard.vue:93–109`。404 后材料中无定时轮询，正常收到同身份事件会按位重取。反例 `ui` 用真实 stream 与候选组件方法，首次封面/高清取图 404，随后图像就绪而 SSE 客户端恰未订阅，再重连。得 `afterReconnect=false`，因 `stream-wiring.js:19–22` 只补下载和相似事实。再次发送同身份实时事件，普通卡片成功（`afterLiveReady=true`）。此前高清请求已失败的详情仍无图（`detailAfterLiveReady=false`，见 W01）。另外新开的详情正常异步取图，`freshBefore=false freshAfter=true`。请求序列为 `["/api/cover/1","/api/preview/hd/1","/api/cover/1","/api/preview/hd/1"]`，最后一次为新开的详情。组件探针在 Node 侧仅替代浏览器解码回调。详情元数据已由 `PreviewDialog.vue:8–25` 和 `PreviewToolbar.vue:7–15,47–61` 渲染，`PreviewImage.vue:54–61,104–127` 发生首次失败后只有 card 变化才重取。候选 748 只测事件分发与字符串，749 只查卡片模板，均未覆盖恢复联动。
- 清理菜单的正常路径已核：`src/web/waterfall/CardContextMenu.vue:21–23,82–84` → `cover-api.js:23–35` → `WaterfallCard.vue:112–117` 撤销旧 Blob URL，当前已挂载项下一 tick 按需发 GET。未挂载项无此订阅。清理与就绪相撞的两种实测结果见 F03。

## M3-4 模块化与单文件限额

按基线逐文件 SHA-256 得到 39 个改动代码文件（产品 21、测试 18）。逐文件扫类继承和 Vue extends 选项，`CLASS_OR_VUE_EXTENDS=[]`。按 pre-commit 后缀扫描 `src/tests` 所有候选文件，`CODE_COUNT=0`，`src/server/main.js=19934 B`、`src/web/waterfall/WaterfallPage.vue=19735 B`、最高的新增代码 `src/server/cover/generator.js=12450 B`。两件过 20 KB 的 JSON 为数据。用 `node tools/export-contract.mjs --out D:/tmp/b06-m3/review-r1-snapshot.json --seqs 69,79,740-750` 复生成，`modules=322 seq=96/13 missing=0 state=6`，SHA-256 与提交快照逐字节一致。脚本不输出 extends 字段，继承结论来自独立扫描。

新增模块级可变对象只有 `src/web/shell/cover-events.js:2–11` 的 Set，注册与注销均经 onCoverChanged 返回的生命周期闭包，广播只经 publishCoverEvent，读写与登记一致。队列、缓存 Map、SSE clients、Vue 对象的状态留在工厂或组件实例。main 的原有组装槽登记在 `main.js:53`，本次只新增一个注入回调。相对路径逐个回查到导出符号或同域合成接口，未发现新增跨域私有字段直读。组合根穿入 `waterfallDomain.repository.previewFacts` 为该工厂明确公开的读取接口，返回的 artistId 由封面域消费。

| 改动产品模块 | 清点接口、调用方与共灭 |
|---|---|
| `server/cover/cache.js` | cover-domain 构造，generator 使用 read/has/write/purgeArtist。移走普通封面磁盘条目的问题，命中、持久化、画师索引删除四个输出一起失效。多余返回字段见 F09。 |
| `server/cover/generator.js` | cover-domain 构造，cover/routes 分别调用 getCover/schedule/purgeArtist。移走视口优先和后台重试，getCover 仍可以做选源、解码/转码、写盘与成功通知，purgeArtist 仍可清缓存。移走取图和缩放算法，调度和退避仍有各自独立输入/输出语义。见 F07。 |
| `server/cover/routes.js` | http/routes 消费 createCoverRoutes。移走封面 HTTP 边界，取件、排程、清理三个协议端点一起失效。 |
| `server/wiring/cover-domain.js` | http/routes 组合封面域。移走封面组合，缓存、生成器的生产装配都失效。返回 cache 的消费缺口见 F09。 |
| `server/http/routes.js` | main 及集成夹具消费 createRoutes。移走 HTTP 装配，端点注册、预览/封面服务向端点映射共同失效。F02、F09 是此处新增装配边的问题。 |
| `server/main.js` | 服务端入口。移走组合根，数据源、HTTP、平台池与 SSE 的接线一并消失。封面变更新增的是发布注入，资源接线漏项见 F02。 |
| `server/artist-panel/stream.js` | main 消费事件常量与广播器，artist-panel/routes 消费订阅。移走 SSE 广播，事件注册、订阅、发布、断开销账共同失效。 |
| `server/platform/adapters/pixiv.js` | main 构造。cover、preview、download/card-resolver 与 works/backfill 消费页列表。移走 Pixiv 协议取数，作品、详情、页号、各页 URL 的源站映射一起失效。 |
| `server/platform/ui-pref-catalog.js` | task-routes 消费键与写值规则，http/routes 与瀑布流读面消费规范化值。移走 UI 偏好目录，键域、读写约束共同失效。新增默认值声明与无消费者导出见 F08/F09。 |
| `server/preview/cache.js` | http/routes 装配，preview/routes 消费 get/prefetch。移走高清临时预览持有，LRU、TTL、在途共用与预取一起失效。 |
| `server/waterfall/repository.js` | waterfall 域、cover-domain、preview-http 与 download wiring 通过公开读取方法消费。移走瀑布流作品/页事实投影，卡片、取图/定位事实一起失效。新增 artistId 是公开取图事实。 |
| `web/main.js` | 浏览器入口。移走应用组装，根组件、SSE 事件处理器与挂卸载接线一并失效。 |
| `web/shell/stream-wiring.js` | main 消费事件处理器表。移走 SSE 分发，事件转换与 open 回调一起失效，缺席的重连接线见 F06。 |
| `web/shell/cover-events.js` | main 与 cover-api 发布，WaterfallCard 订阅。移走封面本地变更通知，订阅、注销与广播一起失效。 |
| `web/shell/SettingsDialog.vue` | 壳层 TopBar 打开设置面。移走设置表单，偏好输入、提交及反馈一起消失。F08 涉及其读取默认值。 |
| `web/waterfall/cover-api.js` | WaterfallCard、WaterfallPage、CardContextMenu 分别消费读图、排程、清理请求。移走普通封面 HTTP 客户端，三个操作的请求映射及清理成功后的事件派发同时失效。F09 有无读者响应字段。 |
| `web/waterfall/CardContextMenu.vue` | WaterfallPage 挂载并传 card。移走卡片右键操作，菜单显示、目标动作和关菜单一起消失。 |
| `web/waterfall/WaterfallCard.vue` | Masonry 传 card 并监听 open/reveal/ctx/download。移走单作品卡片显示，封面与占位、角标元数据和卡片交互一起消失。 |
| `web/waterfall/layout-model.js` | Masonry 消费列数、列宽、跨度、位置、渲染窗口及分组。移走瀑布流几何位置推导，渲染与排程两种位置输出都失去输入。视口语义错配见 F01。 |
| `web/waterfall/WaterfallMasonry.vue` | WaterfallPage 挂载，输出布局、统一卡片转发及 viewport。移走虚拟瀑布流布局，卡片定位、显示窗口、按窗口产出的任务身份一并失效。 |
| `web/waterfall/WaterfallPage.vue` | 路由页入口挂载，向 Masonry 和详情宿主交付当前画面。移走瀑布流页面编排，分页提交、刷新、卡片操作与新增 viewport 转发一并消失。 |

13 个新增用例分别承载各自 seq（M3-1）。五个改动的原用例分别守身份负向/存储约束、偏好重启、出网白名单、平台负向入口及 SSE 事件分发，独立运行 26 pass/0 fail（M3-6）。所有用例模块无继承和新生产状态。存在未覆盖真实调用链的断言，按对应 F01–F06 归并。

**F07 · 封面队列策略与取图转换策略落在同一模块（模块化）。** `src/server/cover/generator.js:74–101,239–325` 的代次、优先、退避和入队是调度问题。`:104–236` 同时独立拥有从平台响应决定源，以及从原始字节决定输出格式/大小的规则。实际调用分岔为 `cover/routes.js:26–35` → getCover → runSingle → generateAndCache，GET 实际无需调用 schedule。`cover/routes.js:51–57` → schedule → nextScheduled 独立产生调度决策，最终再消费同一取图任务。区域优先、计时、排队一类变化与 P 页 URL/Sharp 生成一类变化可分别发生，产出可分别失效。将这些判据全部放入同一个生成器工厂，违反共灭。

## M3-5 单一权威

普通封面磁盘布局与写入集中在 `server/cover/cache.js:32–96`，清理集中在 :129–139。路由只做目标/参数转换。高清预览由 `preview/cache.js` 独自持有，路由和客户端不复制 LRU。SSE 走已有 `artist-panel/stream.js` 广播、`web/main.js` 注册及 `stream-wiring.js` 分发，清理成功从同一个前端事件表通知卡片。占位与已加载图由一个 `WaterfallCard.vue:11–21` 分支决定。两个点击出口都走 Masonry → WaterfallPage 的既有 open 与详情入口。以上未见第二套产品路径。恢复行为见 F03/F06。P 站封面二选源造成实际禁用图复活，列 F05。端口池备用直出路径已在 F02 独立执行。

**F08 · 高清容量默认值与有效性在相邻层重复声明（最高要求 3、4、5）。** 生产路径为 `crawl/task-routes.js:54–64` → `platform/ui-pref-catalog.js:76–78` → `crawl/ui-prefs.js:10–15`，其保存值已保证为正整数字符串。读取路径 `http/routes.js:76–80` 再进 `ui-pref-catalog.js:109–112` 复判整数和正值、并保证返回正整数。`preview/cache.js:19–22` 又对同一个已规范化的值判有限和正值。三个默认值定义分别是 `ui-pref-catalog.js:15` 的 128 MiB、`preview/cache.js:11` 的同一字节值和 `SettingsDialog.vue:121,192,194` 的 128 MiB。UI GET `crawl/task-routes.js:46–50` 只返回存储原值，键缺省时后端与 UI 各自决定有效配置。两端没有契约传递默认值，调整其中一处会使设置显示与实际容量分裂。上述为实际读写路径和重复权威，容量功能的 15 条用例仍通过。

## M3-6 公开面与校验器

四条校验器逐条运行，exit=0，末行分别如下。

| 命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1390` |

ZERO-READER 同时打印 `TEST_ONLY createStreamHandlers.cover-ready`。这是动态读边，`src/web/main.js:89–98` 将全表交给 `panel-stream.js:13–17` 的 Object.entries 枚举并逐项注册，`cover-ready` 确有生产消费。实际 UI 探针也收到了该事件。外来 HTTP 请求的 work/artist 正整数拒绝及三组清单边界可达。以 `node --test --test-reporter=tap` 定向运行下列五件候选回归文件，26 pass / 0 fail / 0 skip：

- `tests/integration/identity/schema-negative.test.js`
- `tests/integration/waterfall/prefs-restart.test.js`
- `tests/unit/platform/egress-whitelist.test.js`
- `tests/unit/platform/m7-negatives.test.js`
- `tests/unit/web/1041-stream-wiring.test.js`

**F09 · 封面组合与缓存保留无消费侧的公开面（最高要求 4）。** `src/server/http/routes.js:81–83` 读取 `services.cover` 优先覆盖真实装配，唯一生产调用 `src/server/main.js:315–350` 未提供它，仓库其他 createRoutes 调用和封面夹具也未提供它。封面用例通过 `createCoverRoutes({generator})` 注入，覆盖分支连测试入口也没有。真实 `src/server/wiring/cover-domain.js:29` 把 `cache` 暴露给唯一消费方，`http/routes.js:130` 只读 `generator`。缓存 `cover/cache.js:106–109` 对外返回 artistId，生产两处 read 消费 `cover/generator.js:201–202,290–291` 仅读 bytes/contentType，清理使用内部索引。封面元信息 cachedAt 由 `cache.js:74–80` 写，重启 :46–61 和正常命中 :99–113 都不读，生产 clock 随此无功能用途。`cover-api.js:30–33` 暴露 purged 计数，`CardContextMenu.vue:82–84` 只等待成败已被 helper 吞掉的 Promise，该计数仅 `tests/integration/cover/743-purge-artist-only.test.js:61–62` 读取。独立检索 `rg -n 'services\.cover|createCoverWiring|cachedAt|purgeArtistCover' src tests` 可复查以上唯一消费点。默认容量常量也仅为 69 用例额外导出，实际消费方调用 parse 方法，归 F08。校验器 PASS 未覆盖这些接口/选项。

## M3-7 视觉基线、负向验收与根因

视觉基线回读冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:63,64,66`。第 64 行提供 .mm-masonry 的 1px 网格行与比例布局，第 66 行提供 .posts-image-card、.post-image-v、8px 卡间距、4px 圆角及悬停动作层。候选 `WaterfallMasonry.vue:51–76,125–132`、`WaterfallCard.vue:10–26,124–145` 沿用相同的布局、类名、圆角、灰色底与悬停/右键入口，和 `tokens.json` 中 8px、4px、#dcdcdc 相符。原件 .post-image-v 为 object-fit:cover，候选 :143 使用 contain，使方框比例和原图不一致时仍完整显示图片，符合后发禁止裁切要求。封面切换复用同一定位槽，`cardSpan` 不依赖封面字节。缓存设置用旧 `SettingsDialog.vue:34–52` settings__* 组件构件，清理用旧 `CardContextMenu.vue:21–23` v-list-item 样式。样式结论来自静态 CSS 与可运行的几何/组件方法核验，浏览器渲染截图在本次授权范围外。

- **seq 79 负向证据 PASS。** 实跑 `node --test --test-reporter=tap tests/unit/preview/79-no-custom-cache-dir.test.js` 2 pass / 0 fail。独立查看 `config.js:26–33` 默认应用数据/独立库路径，`preview/cache.js:7–17` 只持进程 Map，`cover/cache.js:32–34` 只选固定子目录，`ui-pref-catalog.js:17–25` 与 `SettingsDialog.vue:34–52` 只有新增容量键和其控件。未有自定义高清缓存路径、磁盘或手工清空入口。
- **seq 743 负向证据 PASS。** 实跑 `node --test --test-reporter=tap tests/integration/cover/743-purge-artist-only.test.js` 2 pass / 0 fail，目标 11 清掉一条且其他画师保留。独立枚举 `cover/routes.js:20–60` 的 GET 单封面、POST purge-artist、POST schedule 三项，并回查 `http/routes.js:129–130` 只装配该路由表。设置和右键菜单没有全站清理控件。
- **WARNING W01 · 详情在已失败请求后的恢复契约未定义。** M3-3 的组件探针还看到同身份 COVER_READY 不触发已失败的高清详情重取。seq 749 的确切义务是占位可进详情、元数据首显、正常图片加载完成自动呈现，这三段已核。当前证据不足以把高清首请求失败后的额外恢复要求算为独立阻断。视图普通封面错过事件后的阻断归 F06。
- **WARNING W02 · 高清容量收缩按下次缓存活动执行。** `preview/cache.js:25–60` 的命中和成功入缓存会使用新上限。设置保存后在没有更多预览活动时不会主动触发淘汰。原文未指定立即淘汰时间点，无在途中止。

按 `REVIEW.md` 的五类红线归并，共 9 个根因，详细路径和实跑输出见引用处。

| 根因 | 类别 | 关联 seq | 证据节 |
|---|---|---|---|
| F01 视口与分页输出不承担全画师恢复范围 | 需求缺失／跨层契约 | 746、750 | M3-3 `viewport` |
| F02 生产封面无共享端口池 | 跨层契约／旁路 | 746、747、750 | M3-3 `pool` |
| F03 清理代次与退避对在途、重排无统一资格 | 需求失真／运行时 | 745、747、748、750 | M3-3 `purge`、`retry` |
| F04 后台缓存写入错误未闭合 | 运行时 | 741、747、750 | M3-3 `write` |
| F05 生成器使用 P 站选源已排除的地址 | 需求失真／双权威 | 742、P 站硬要求 | M3-3 `pixiv` |
| F06 SSE 丢失期间完成的普通封面无法原地恢复 | 跨层契约 | 748、750 | M3-3 `ui` |
| F07 队列与选源、缩放属于可单独失效的职责 | 模块化 | 742、745–750 | M3-4 |
| F08 容量默认值与校验存在重复权威 | 双权威／重复校验 | 69 | M3-5 |
| F09 封面组合、缓存、响应保留死公开面 | 死公开面 | 741、743 | M3-6 |

7 个必审项中整体通过两项（M3-2 和 M3-7 的样式与负向验收），FAIL 计上表的独立根因，跨节引用不重计。派单逐项检查结论为无。正文未给施工顺序或指定写法，未预下 PASS，原文与计划索引分开使用，范围块与许可路径相符。实跑 `node tools/check-dispatch.mjs --strict D:/tmp/b06-m3/dispatch-codex-r1.md`，五项原文、范围、method-words 三项 PASS。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M3_BUILD_REVIEW_SECOND_R1: PASS 2 / FAIL 9
