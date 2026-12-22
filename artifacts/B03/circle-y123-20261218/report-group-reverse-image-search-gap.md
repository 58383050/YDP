# 反向搜图确认本地图片出处：只读调查报告

- 日期：2026-12-19
- 身份：单个 Magpie `group/group`（high）只读调查
- 仓库：`D:\program files\tools\codeg-YDP`
- 调查基线 HEAD：`7562eb7 fix: complete B05 six-item remediation and clear gate regressions`
- 本轮只读声明：未修改产品代码或测试、未写运行库、未启动或停止生产服务、未向真实外站上传图片、未复制生产数据或凭据；只写本报告及同目录两份测试原始输出。
- 工作树说明：当前工作树存在大量并行未提交改动，其中与身份域直接相关的有 `src/server/identity/binding.js`、`src/server/identity/startup-arbitration.js`、`src/server/platform/priority.js`、`src/server/wiring/startup-identity.js` 以及 `tests/integration/identity/539-external-profiles.test.mjs`、`tests/integration/identity/551-multi-account.test.mjs`。本报告会明确区分“HEAD 已存在”与“当前工作树未提交行为”，不替并行身份任务作结论。
- 证据口径：以下“已实现／部分实现／未实现／待证”只代表本轮可核对的源码、规则账与测试证据；未执行全仓回归、构建、Playwright 或真实外站联调，不代表整批验收或外站接入通过。

## 1. 结论摘要

1. **用户记得的“通过外站以图搜原图、确认出处和画师归属”在现行代码中不是单一完整功能，而是两条相关链路与几项相邻机制。**
   - 手动杂图反查页 `#/misc-search`（B09 seq 522—526，M08）已存在：只读枚举本地目录、逐图 SHA-256、批次与逐图持久化、三站顺序编排、四区结果展示、缩略图、恢复/继续/关闭、已核实画师的“查看画师”入口均已落码。
   - 但默认来源只真实接入 **IQDB**：`src/server/misc-search/sources.js:15-22` 中 `yande`、`saucenao` 均返回 `{ status: 'unavailable', reason: 'not_connected', candidates: [] }`。
   - `src/server/misc-search/iqdb.js:20-45` 只解析 Yande 锚点并返回 `{ kind: 'similar', workId, url }`，不返回作者、`originalUrl` 或原创发布链接；`src/server/misc-search/verify.js:6-35` 只认 `kind: 'original'` 且带非空 `originalUrl` 与稳定 `artist.id/name` 的候选。因此当前默认 M08 不能产生 `verified` 画师分组。
   - 更直接地说：默认来源下 `yande`/`saucenao` 是 `unavailable`，`search-image.js:38-44` 会把结果判为 `failed`，不会判为 `no_match`；组合根 `src/server/main.js:308` 没有注入替代来源，所以生产默认路径就是这一状态。
   - M08 没有可见导航入口：`rg` 只命中 `src/web/App.vue:14-15,72` 与 `src/web/shell/routes.js:15-17`，顶栏、设置、仪表盘、瀑布流均未链接 `#/misc-search`。它是纯手动页面，恢复只读回未决/未完成任务，不会自动推进或自动建档。

2. **启动身份发现（seq 1098）确实实现了“以图搜图辅助认画师”的自动链路，但只针对启动扫描中的既有待识别画师，且真实外站未联调。**
   - `src/server/wiring/startup-jobs.js:36-70` 在库扫描就绪后自动调用 `discoverPendingArtists`；`src/server/identity/startup-discovery.js:226-233` 仅在“有 P 图、`works.size === 1`、尚无 Y 绑定”时调用 `yandeBacklinks`。
   - `src/server/identity/cross-source-evidence.js:66-136` 先用 Yande `source:*PID*` 回链查找；没有回链时才通过 `searchYandeImages` 上传本地库图片到 IQDB，再查 Y 作品、核对 Pixiv 回链与同图证据；至少两件独立作品才达到自动绑定阈值（`:176-214`）。
   - `src/server/wiring/startup-identity.js:22-31,55,237` 的默认 IQDB 适配会读取库内文件字节并上传；`1098-cross-source-discovery.test.mjs` 用回环 IQDB 和伪造站点验证了上传、URL 请求、回链、像素/内容指纹校验与仲裁，19 项通过。
   - 该链路对真实 `yandere.iqdb.org` 的响应、限流、失败重试与隐私边界尚未联调；`artifacts/closing-25/exec-report.md:24` 明确写“真实站点响应和真实账号未做联调”，`artifacts/closing-final/astra-275-and-name-fallback.md:25` 的只读回放还特意让 `searchYandeImages` 返回空数组以避免上传原图。

3. **相邻机制要分开看：本地相似图、来源回链/来源补全、手工 `/api/identify` 都不是“任意本地图片外站反查”。**
   - 本地相似图：`src/server/similarity/comparator.js:19-54` 使用 pHash/dHash/颜色/对齐参数比较库内图像；`src/server/cover/similarity-provider.js:1-23` 只向相似域提供封面字节，不访问外站。
   - 来源回链/来源补全：`src/server/platform/source-url.js`、`src/server/platform/works/pixiv-backlink.js:3-15`、`src/server/attribution/source-links.js:1-34` 只解析或派生已有作品的来源链接/作者 UID，不接收任意本地图片。
   - 手工身份识别：`src/server/identity/identify.js:53-66` 与 `src/server/identity/input-resolve.js:314-351` 处理 URL、文本、作品 ID、画师 UID、标签等输入；不接收本地图片上传。前端入口在 `src/web/misc-search/artist-search.js:118-180`，走 `POST /api/identify`。
   - 旧 `vendor/waterfall/yande_similar.py` 在当前树不存在（`Test-Path` 为 `False`），`src` 无引用；只有 `tests/integration/misc-search/526-batch-persist.test.js:118-129` 用 `.yande_state.json` 验证新版不改用户目录。

4. **账目口径存在明确冲突，需要主控/用户裁决，不应在本只读单里改表。**
   - `artifacts/acceptance/G_需求到新实现_验收矩阵.csv:523-527` 与 `artifacts/B09/fill.json:4-38` 将 seq 522—526 全部标为“已实现”。
   - `artifacts/B09/review/B09-build-second-r11.md:84-88` 的 seq 523 仍写“线上供方仍为真实未接入状态”；同文件 `:152-154` 为 `B09_BUILD_REVIEW_SECOND: PASS 23 / FAIL 1`，唯一 FAIL 是 N22 入口表记录矛盾，不是外站接入验收。
   - 因此“已实现”至少应理解为内部编排、持久化、结果页与注入来源测试已实现；是否把 M08 改判为“部分实现/外站待接入”，以及是否保留 IQDB 真实适配但缺 Yande/SauceNAO 的交付口径，需要用户裁决。

5. **当前工作树的同站多账号改动会直接改变反向搜图发现 Y 账号后的自动绑定结果。**
   - 当前未提交改动中，`src/server/platform/priority.js:16-23` 的 `classifiedSources()` 包含 Y/D/S/gallery 等分类来源但不含 P、TWITTER；`src/server/identity/binding.js:103-123` 的 `occupiedCatalog()` 使分类来源同画师的第二个账号在自动路径转候选、人工路径抛 `artist_folder_conflict`；`binding.js:349-353` 恢复归档时也检查；`src/server/identity/startup-arbitration.js:111` 的 `independentAllowed` 禁止分类来源多候选自动绑定。
   - 当前测试：`551-multi-account.test.mjs:59-99` 两个 Y 作者保留为候选；`551-multi-account.test.mjs:21-57` 两个 P 账号仍可自动绑定；`539-external-profiles.test.mjs:21-55` 两个 Twitter 账号仍可自动绑定。本轮实跑这两组测试为 9/9 通过（见 §7）。
   - 这是当前工作树行为，不是 HEAD 基线；它对“启动反查发现 Y 账号后是否自动绑定”有直接影响，需用户/身份测试任务确认政策。

6. **本轮实跑定向测试：40 tests / 38 pass / 2 fail；另有同站多账号 9/9 通过。** 两个失败分别在 `25-startup-throughput.test.mjs` 的身份冲突参数化分支与 `egress-whitelist.test.js` 的 `cover-api.js` 静态扫描，均不在 M08 反向搜图代码路径；本轮未修改它们。

## 2. 规则、seq 与账目

### 2.1 原始规则逐字（`M08_杂图反向搜图.json`）

原件路径：`_intake/extracted/R275_D018/03_按模块检索当前规则/M08_杂图反向搜图.json`。有效原件对应位置：`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:4805-4869`。以下按 seq 顺序逐字列出规则正文。

#### seq 522｜G-CAND-543

`choice`: `EXPLICIT_USER_OVERRIDE_G19__MIXED_FOLDER_REVERSE_IMAGE_SEARCH__SOURCE_ORDER_3_2_1_YANDE_IQDB_SAUCENAO`

`topic`: 杂图文件夹反向搜图恢复、G19后发撤销及三搜图来源优先级321

- 【用户明确后发撤销G19】G-CAND-19原有“库外本地图片不处理、不允许库外图片反向搜图”的禁令，现被用户明确撤销；新的正规功能允许选取软件正式图库以外的本地杂图文件夹，逐张提交可靠以图搜图来源查询。G19仅作为历史记录存档，不得继续阻止本专项。
- 【用户更改业务前提】不再假定整个输入文件夹仅有一个画师；允许杂图文件夹内同时包含不同画师作品，不根据父文件夹名自动推断所有作品属于某画师。每张原图片独立保留图像身份、命中结果、疑似作品ID/画师与结果证据，未知和冲突结果不得硬归类。
- 【搜图来源最新确定为321】用户继“优先Sauce、IQDB”“Y也要保留”之后明确更改为“优先级321”，按刚才展示的1=SauceNAO、2=IQDB、3=Yande编号反向：默认搜索来源顺序为(1) Yande.re、(2) IQDB、(3) SauceNAO。三者均保留。这个顺序覆盖此前任何聊天临时SauceNAO优先建议；不得把它误解释为只启用Y或自动禁用另外两个来源。
- 【出处可信度】Yande/IQDB/SauceNAO返回“相似/相同图片”不等于确认原始发布日期或原创网站。保存实际返回的作品链接、各站线索和可核实原始source及画师证据；不能根据单个图库转载命中就宣称确定原创发布站点，冲突/未命中必须如实标记。
- 【仅恢复搜图输入，不自动导入正式库】杂图搜索默认只读图片内容；不擅自移动/重命名/删除用户的杂图原图，不擅自创建或改名1an/mpkg画师目录，不自动导入管理数据库、绑定或合并跨站画师账号、生成正式下载任务或修改历史标记。其他已定正式画师入库和下载规则完整保留。
- 【旧脚本危险收尾隔离】旧vendor/waterfall/yande_similar.py支持search图片/文件夹上传Yande并保存结果，但后续open_artist_waterfall / pick / waterfall会回退按文件夹猜画师、调用yande_rename同步及搬移、开启浏览器/SPA；重设计杂图流程必须隔离这些单画师及文件写入副作用。
- 【接入状态不得虚构】Yande现有旧脚本不等于新版UI已经接入；IQDB和SauceNAO不能假称已有新版兼容API/批量适配、免费无限查询或运行验收。需要核实实时服务限制和合法访问方式，控制并发、超时、速率限制、失效与用户隐私。
- 【已由后发G544—G547定案】可靠原创出处已查明时依G544停止后续外部查询；结果按G545分组，G546用户主动进入既有画师核实流程，G547仅保留待处理/未完成状态。不得再以原G543历史待问文字认定这些问题未决。

#### seq 523｜G-CAND-544

`choice`: `IMAGE-SEARCH-Q1=A__ORDERED_SEARCH_STOP_ON_VERIFIED_ORIGINAL_PUBLISHING_SOURCE`

`topic`: 杂图以图搜图按Yande→IQDB→SauceNAO依序搜索，原创出处充分核实即停止后续外部查询

- 【IMAGE-SEARCH-Q1用户明确选择A】针对杂图文件夹中的每一张图片，按G543既定优先级Yande.re→IQDB→SauceNAO依次执行反向搜索。某个来源返回了足够可靠且可核实的原始发布作品链接、作者归属等证据并实际完成必要核对后，该图片停止请求尚未查询的后续来源；并不要求每张图强制三站全查。
- 【区分匹配与原创】仅找到Yande等二次转载图库的post、相似图、相同图、无可核实原始source或作者冲突，不构成已确认原创发布出处；这类结果应保留原站证据并继续依次查询后续来源，不能仅凭相似度或第一站命中提前结束。若能从当前来源返回的可追踪证据核实原创链接和作者，则可终止，无需为补齐三个来源而继续上传图片。
- 【耗尽、受限与异常】三个来源均未得到充分证据，或某来源无法调用、达到限额、触发风控、超时、无法核实时，不冒充已完整查询或原创已确认；分别记录已查询、未查询、跳过原因、错误与候选证据，按实情给出未确认/待处理状态。工程应遵守来源合法接入、节流、凭据与外发图片隐私约束。
- 【继承G543安全范围】混合画师杂图文件夹仍逐图识别；不能将整个文件夹强归一个画师，也不得在搜图和结果整理阶段自动改名、搬移或删除原图、向1an/mpkg导入图片、自动建立正式画师、合并跨站账号或修改下载与历史标记。
- 【不扩大本题范围】停止查询依本条，结果列表按画师分组依G545后发规则，不能提前把按图片/按画师展示方式当成Locked。旧版Yande命令行能力不能宣称新版三站UI已实现。

#### seq 524｜G-CAND-545

`choice`: `IMAGE-SEARCH-Q2=B__DEFAULT_GROUP_RESULTS_BY_VERIFIED_ARTIST`

`topic`: 杂图以图搜图批量结果默认按已核实画师分组，未知与冲突单列，逐图证据独立可追溯

- 【IMAGE-SEARCH-Q2用户明确选择B】在库外杂图文件夹逐张完成搜图后，结果页面默认以已核实的真实画师身份为分组单位，便于查看同一画师的全部匹配图片；不得默认只是混排500张长图列表。每个画师分组显示可核实的真实名称或稳定ID及本批次实际纳入该组的图片；数量只来自本次真实结果，不用猜测值。
- 【仅可靠身份可以归组】“按画师分组”不等于依据父文件夹名、相似分、单条二次转载标签或猜测的名称强行归属。原始发布出处和作者身份证据不足、多个画师候选冲突、搜图未命中/搜索失败的图片保留在明确的待核实/冲突/失败区域，不得伪称同一画师。区分“找不到出处”和“服务故障/限流未查完”。
- 【逐图片独立留证】每张原图仍有独立可追踪的本地路径/文件标识、缩略图、逐来源Yande/IQDB/SauceNAO实际查询状态、可信原作品链接、匹配候选及冲突证据。分组仅为结果视图，不删除原图维度；点击分组可查看单张的核实详情，不把共享画师组当成所有图片都已证实同一个原创网址。
- 【继承既定来源与停止条件】G543后发局部撤销G19库外搜图禁令，允许不同画师图片混放的文件夹；搜图顺序Yande.re→IQDB→SauceNAO不变。G544=Q1-A：仅充分核实原始发布作品链接及作者后，才停止继续请求后续来源；只命中图库转载或相似图需要继续。
- 【绝不借分组自动建库】默认按画师分组不构成画师账号人工确认、正式画师新建、不同平台UID自动绑定、将杂图搬入1an/mpkg或批量导入；任何查询与分组阶段不得擅自改名/移动/删除原图，不能调用旧yande_similar.py的folder-single-artist pick/open_artist_waterfall搬图或改名副作用。G14多个主页URL批量注册禁令仍有效。
- 结果分组依G545；用户主动查看已有画师及进入合法单画师新增流程依G546，未处理记录的留存依G547；分组本身不构成自动建立画师或下载。；用户主动查看已有画师或进入合法单画师添加流程的入口由G546后发规则确定。新三站GUI/服务能力尚未开发验收。

#### seq 525｜G-CAND-546

`choice`: `IMAGE-SEARCH-Q3=B__MANUAL_VIEW_EXISTING_ARTIST_OR_ENTER_EXISTING_SINGLE_ARTIST_REVIEW_ADD`

`topic`: 杂图以图搜图按画师分组结果页提供用户主动查看现有画师或进入既有单画师核实/添加的入口，不自动或批量注册

- 【IMAGE-SEARCH-Q3用户明确选择B】在G545已核实真实画师分组的结果页提供用户主动操作的「查看画师」入口；只针对用户本次明确点击的那一个画师分组及其真实已核实身份，不因页面打开、搜索命中或分组产生任何隐式画师建档。
- 【已存在真实绑定】先按稳定且核验可信的现有画师ID/合法来源身份定位现有画师详情/画师列表，不按重名、父文件夹名或二次转载tag擅自定位或跨来源合并；遵守现行G534返回列表滚动与过滤保护及其他F17画师管理规则。
- 【尚未登记】当点击的可信画师尚未入库时，只允许进入现有「一次处理一位画师」的搜索、证据复核、身份确认及添加流程，最终仍须用户明确核实与确认；不新建第二套画师注册系统，不直接按图片标签绑定跨平台UID，不因结果分组自动成为已登记画师。
- 【存疑和多候选】原作品链接、作者归属不足、存在真实冲突或来源未完整查询的结果保持未核实状态，不能把“查看画师”作为错误身份确认绕道；用户可查看相关真实候选证据及进入既有核实流程，但不可自动指定某一作者。
- 【G14与杂图只读边界】G14明确禁止一次粘贴多个画师主页批量注册，继续有效；即使搜出许多画师，也不提供批量添加画师、一键将整个分组导入1an/mpkg、自动重命名/移动/删除用户杂图、直接开启旧pick()收尾、自动变更下载与历史标记等副作用。
- 【继承本专项前序】保留G543明确局部后发撤销G19并确立杂图逐图反查、Yande.re→IQDB→SauceNAO的321优先级；保留G544只有可靠核验原创作品发布链接及对应作者才停止后续来源；G545默认按已核实画师分组且每图独立留证，未知/冲突/失败另列。
- 【只读审计，非功能验收】真实旧vendor/waterfall/yande_similar.py旧search()可逐图查询并记录，但旧open_artist_waterfall()/pick()按文件夹推画师且可能自动改名、搬图；新版多站入口及安全单画师复用尚未实现或验收。此轮仅G546一个Locked，不运行或编辑947个原项目文件。

#### seq 526｜G-CAND-547

`choice`: `IMAGE-SEARCH-Q4=USER_CUSTOM_C__PERSIST_ONLY_UNDECIDED_AND_UNFINISHED_SEARCH_RESULTS`

`topic`: 杂图以图搜图仅长期保留未决定/待处理结果及未完成任务进度；已处理结果不累积为完整历史

- 【用户自定义第三方案，非原A/B】IMAGE-SEARCH-Q4用户明确说“只保留未决定的结果”。在新版Yande→IQDB→SauceNAO的杂图搜图中，跨会话持久保存范围限制为“仍有待办判断或未完成处理”的图片：原创或画师身份尚未核实、来源候选冲突、无匹配待人工判断、被限流/网络失败待重试、以及已启动但尚未完成的搜图进度。不得按原问题A长期保留完整已完成批次，也不得按B连未决结果都只保存一轮。
- 【已决定结果不留长期完整历史】已通过可靠来源核实且当前搜图任务处理完成、或用户明确完成复核的图片，在当前正在查看的结果页仍可展示真实状态和证据；关闭批次/会话后不额外保留其完整逐图结果、已核实画师分组和复核日志历史。待处理项一旦被可靠解决并关闭，不再留在长期“未决定”列表；不得为清除搜图历史而删除原始图片、正式画师/作品/索引、已创建的合法管理数据或既有其他功能需要的记录。
- 【未决不等于失败可忽略】无结果、多个候选、作者或出处证据不足、搜索服务限流、连接超时、尚未搜完等分别保留真实待处理原因、原图稳定标识及必要完整性指纹、已访问来源状态、可回查的候选作品/作者/原始链接和中断检查点。下次打开只恢复未决待办和未完任务；继续查询时遵守G543顺序和G544可靠原创及作者确认即停。不得把服务失败写成无命中、把算法相似命中写成原创已定，或仅凭旧文件路径复用过期结果。
- 【只限新版搜图结果与状态管理】不删除或覆写原vendor/waterfall/yande_similar.py旧工具的.yande_state.json与旧搜索历史，不擅自变更其他已有任务、正式图库备份/下载日志；对未来新版结果保存采用明确分离的持久化策略，清理仅限于已完成的新搜图临时结果。旧状态兼容/迁移仅工程只读审计，非本次授权删除数据。
- 【现行前序完整保留】G543用户后发局部撤销G19，搜图输入为可能混合不同画师的库外杂图文件夹，逐张只读搜图，来源Yande.re→IQDB→SauceNAO；G544核实原创作品发布地址及作者才停止后续网站；G545当前结果默认按已核实画师分组，未核实分开，逐图证据可追溯；G546仅人工点击查看已有画师或进入现有单画师核实/添加；G14禁批量建档。未授权自动改名、移动、导入1an/mpkg或删除任何用户原图。
- 【不把工程细节伪造为新的用户选择】如何实现幂等结果数据库、临时会话清理、意外退出的检查点写入、跨来源节流、图片内容变更检测、用户关闭已决项与重新核验属于工程验收；无需再问“长期保留所有已决定结果A还是仅活动批次B”。本轮为Grill与交接，不表示三站新版GUI/API、待办自动恢复已经编写或实际运行测试。

### 2.2 后发裁决与目录检索

- `_intake/extracted/R275_D018/06_后发工程决定与裁决/G557_规则效力裁决.md:20`：`G543撤销G19库外反查禁令，旧G19不在R274现行G中。`
- 对 `_intake/extracted/R275_D018/09_需求补全与用户裁决` 与 `_intake/extracted/R275_D018/06_后发工程决定与裁决` 检索“反向搜图、以图搜图、IQDB、SauceNAO、yande_similar、杂图、反向图片、识图、搜图”无命中；本轮未发现 D001—D018 或 06 目录新增的专项裁决。G543—G547 的后发细化已经在上述五条规则内。
- `ledger/BATCH_PLAN.csv:523-527`：seq 522—526 全部归 `B09`，矩阵 `matrix:M08`，规则 id 分别为 `G-CAND-543`—`G-CAND-547`。
- `ledger/SCHEDULE.md:191`：`B09-01 杂图反向搜图（5 条）〔seq 522-526〕`。
- `ledger/FORBIDDEN_LEDGER.csv:81`：仅对 G543 新恢复的杂图文件夹只读以图搜图允许例外；`:109-114` 记录 G19 撤销、321 顺序、Q1=A、Q2=B、Q3=B、Q4 第三方案，并明确不得重问。

### 2.3 账目现状与矛盾

- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv:523-527`：G-CAND-543—547 五行的最终列均为“已实现”，证据指向 B09 施工收口（2026-11-24）与 `artifacts/B09/review/B09-build-second-r11.md`。
- `artifacts/B09/fill.json:4-38`：seq 522—526 五行均 `"status": "已实现"`，其中 seq 522 的 `ev` 写“验 Yande/IQDB/SauceNAO 顺序、注入机会、缺省未接入及零外连”。
- `artifacts/B09/review/B09-build-second-r11.md:84-88`：seq 523 行明确写“线上供方仍为真实未接入状态”；seq 522 行虽称“缺省未接入及零外连”，但本轮读取 `522-source-order.test.js:64-92` 可见其实际断言是：默认 `yande`/`saucenao` 为 `unavailable/not_connected`，IQDB 对假路径返回 `error/image_unreadable`；静态检查只禁止 `src/server/misc-search/` 直接 import `node:http/https` 或使用 `fetch`，并不禁止其通过共享传输调用真实 IQDB。
- `artifacts/B09/review/B09-build-second-r11.md:152-154`：`B09_BUILD_REVIEW_SECOND: PASS 23 / FAIL 1`，唯一 FAIL 为 N22 入口表记录矛盾；r12/r13 继续处理 N22 记录层，r12 开头明确“无 Web 或 B09 产品、用例变更”，没有把线上供方接入补上。
- 结论：账目“已实现”更接近“内部编排、持久化、结果页与注入来源测试已实现”；不能据此宣称真实三站反向搜图已交付或已联调。

## 3. 机制区分

| 机制 | 触发/入口 | 数据输入→输出 | 是否访问外站 | 是否写身份/建表 | 现状 |
|---|---|---|---|---|---|
| M08 手动杂图反查 | 用户直接打开 `#/misc-search`，输入本地文件夹路径，点击“开始反查/继续反查/关闭批次” | 本地图片路径与字节 → 批次/逐图 SQLite 行、四区 JSON、同源缩略图；不改原文件 | 默认只通过 IQDB 端点；Yande/SauceNAO 未接 | 不写绑定/候选/画师表；“查看画师”只开既有侧栏 | 部分实现：页面/持久化/编排/展示已落码，默认不能产出 `verified`，且无可见导航入口 |
| 启动身份发现（seq 1098） | 启动扫描就绪后自动运行；P-only 且尚无 Y 绑定且只有一件本地作品时补查 Y | 库内 P 图片字节、Y/D/P 站点响应、Y 作品与 Pixiv 回链 → 账号/绑定证据/候选；只读本地文件 | 是：Y 回链、IQDB 上传、Y 作品/作者、P 回链、像素/内容指纹核对 | 可进入既有绑定链：强证据 `autoAssociate`→`writeBinding`，弱证据入候选；不新建画师记录 | 代码与回环测试已实现；真实外站响应/限流/隐私待证 |
| 来源回链/来源补全 | 启动发现、来源管理、详情/审核等已有作品数据读取 | 已有作品 `originUrl/source` → 作品 URL、作者 UID 派生字段、跨站回链候选 | 可访问 Y/D/P 站点读作品/画师记录 | 不因“派生链接”直接建档；是否绑定由身份域另判 | 已实现；只处理已有作品/链接，不是任意本地图片反查 |
| 本地相似图（B05 M5） | 库内封面/作品进入相似域，或瀑布流相似轮次 | 库内图像 → pHash/dHash/颜色/对齐比较、相似对/簇 | 否（只读库内封面/文件） | 不写画师身份 | 已实现；是库内相似检索，不是外站以图搜图 |
| 手工身份识别 `/api/identify` | 画师侧栏提交 URL/文本/作品 ID/UID/标签等 | JSON 文本/ID → 站点候选/证据；可人工确认或按既有流程新增画师 | 是：按输入访问 Y/D/P 站点 | `createArtist:true` 时可走既有 `createArtistFromIdentification`/`registerArtist`；否则只返回候选/入候选 | 已实现；不接收本地图片上传，不是反查本地图片入口 |
| 旧 `vendor/waterfall/yande_similar.py` | 旧项目脚本，不在现行服务入口 | 旧脚本上传 Yande/写 `.yande_state.json` | 旧脚本会访问 Yande | 旧脚本有搬图/改名副作用，现版明确隔离 | 当前树不存在该文件；仅保留测试确认新版不碰 `.yande_state.json` |

## 4. M08 手动杂图反查（seq 522—526）

### 4.1 入口、路由与数据流

- **前端路由**：`src/web/shell/routes.js:15-17` 只接受精确 hash `#/misc-search`，不把批次号写进 hash；`src/web/App.vue:14-15,72` 在该路由渲染 `MiscSearchPage`。
- **可见入口缺口**：`rg -n "misc-search|杂图|反向搜|以图搜" src/web` 只命中 `App.vue`、`shell/routes.js`、`misc-search/` 自身以及 `artist-panel` 对 `artist-focus/artist-search` 的复用；`TopBar.vue` 没有 `#/misc-search` 入口，设置、仪表盘、瀑布流也未链接该页面。用户只能直接输入 hash 或从外部链接进入。
- **页面控制**：`src/web/misc-search/MiscSearchPage.vue:6-36` 有本地路径输入框、“开始反查”“继续反查”“关闭批次”按钮、批次元信息、页面内 `role=alert` 错误与存疑提示；`:154-166` 挂载时只调用 `listBatches()` 找最近可恢复批次并 `readBatch(..., { restore: true })`，不自动推进；`:193-229` 只有点击按钮才创建批次或调用 `advanceBatch(batchId, 20)`；`:246-261` 处理“查看画师”和未核实区的既有单画师核实入口。
- **前端 API**：`src/web/misc-search/misc-search-api.js:14-56` 是唯一 HTTP 出口，全部为同源相对路径：`POST /api/misc-search/batches`、`GET /api/misc-search/batches`、`POST /api/misc-search/batches/:id/advance`、`GET /api/misc-search/batches/:id`、`GET /api/misc-search/batches/:id/images/:imageId/thumb`、`POST /api/misc-search/batches/:id/close`。
- **服务端入口**：`src/server/misc-search/routes.js:4-59` 只解包并调用域；`src/server/http/routes.js:270-272` 挂载 `createMiscSearchRoutes({ miscSearch })`；`src/server/main.js:308` 以 `createMiscSearchDomain({ db, identityRepo: repo, clock })` 装配，未传 `sources`，因此使用默认来源；`src/server/wiring/misc-search.js:23-42` 把枚举、指纹、搜索、写回、视图接起来。
- **目录枚举**：`src/server/misc-search/enumerate.js:41-61` 只读 `readdirSync/statSync/readFileSync`，扩展名限于 `.jpg/.jpeg/.png/.webp/.gif`，跳过符号链接，按相对路径排序并计算整文件 SHA-256；不创建、不改名、不移动、不删除。
- **推进编排**：`src/server/misc-search/advance.js:23-85` 逐图检查当前 SHA-256；`advance-plan.js:18-22` 定义 `missing/query/skip`；`orderForAdvance` 让未问过的 `pending` 排在待重试 `failed` 前面，避免小 `limit` 下失败行反复抢占。内容变化会 `resetForNewContent` 后重查；`saveVerified`/`saveUndecided` 写回前要求批次仍开放。
- **结果视图**：`src/server/misc-search/group-results.js:7-33` 只把 `verified` 且带 `verifiedArtist` 的行按 `${verifiedSourceId}|${artist.id}` 分组；`pending/no_match/conflict/failed` 各占独立区。`view.js:13-64` 对每个已核实画师查 `identityRepo`，给出 `registered/unregistered/disputed` 三态；`result-model.js:87-125` 把服务端载荷整理成前端四区与逐图来源行。
- **持久化与恢复**：`src/server/db/migrations/020_misc_search.sql:6-34` 建 `misc_search_batch` 与 `misc_search_image`，`status` 只允许 `pending/verified/no_match/conflict/failed`；`verified` 行必须有 `verified_artist_id` 和 `original_url`，非 `verified` 行不得带 `verified_artist_id`。`repository.js:132-157` 的 `progressOf/restorableBatch` 只把未决/未完任务交回；`repository.js:211-225` 的 `closeBatch` 只删除本批次 `verified` 行，保留未决行；若全部已决则删除批次。`repository.js:118-125` 允许 closed 批次在“继续反查”时重新打开，但晚到的旧结果仍被 `requireWritable` 拒绝。
- **G547 边界**：当前会话结果页仍可看到已核实分组；跨会话恢复只返回 `pending/no_match/conflict/failed` 与未完成进度（`restore-plan.js:9-17`），不重放上一会话已核实分组；这符合 G547“只保留未决定的结果/未完成任务”的方向。

### 4.2 来源适配与默认缺口

- **顺序目录**：`src/shared/misc-search-sources.json` 定义 `yande(1)/iqdb(2)/saucenao(3)`；`src/shared/misc-search-sources.js:6-14` 派生 `SOURCE_IDS/SOURCE_LABELS`；`src/server/misc-search/sources.js:7-13` 导出 `SOURCE_ORDER` 与 `SOURCE_PLATFORM`（仅 `yande` 映射到身份平台 `Y`，IQDB/SauceNAO 为 `null`）。
- **默认来源真实状态**：`src/server/misc-search/sources.js:15-22` 的 `createDefaultSources()` 只把 `iqdb` 换成 `createIqdbSource(...)`；`yande` 与 `saucenao` 都返回 `{ sourceId, status: 'unavailable', reason: 'not_connected', candidates: [] }`。当前没有 Yande 以图搜图适配器或 SauceNAO 适配器。
- **IQDB 适配细节**：`src/server/misc-search/iqdb.js:20-45` 默认端点为 `https://yandere.iqdb.org/`；`query(image)` 在有 `image.url` 时提交 `url` 字段，否则 `openAsBlob(image.path)` 以 multipart `file` 上传；上限 8 MiB、超时 15 秒；响应非 `ok` 或命中 botcheck/search failed 时返回 `status: 'error'`。成功时 `yandeMatches()` 只解析 HTML 中的 `<a href>`，经 `workLinkOf(url)` 仅保留 Yande 作品链接，返回 `{ kind: 'similar', workId, url }`，不解析作者、原始发布链接或来源站点。
- **核实判定**：`src/server/misc-search/verify.js:6-35` 的 `isVerificationGrade()` 要求 `candidate.kind === 'original'`、非空 `originalUrl`、非空字符串 `artist.id` 与 `artist.name`；同一来源出现多个不同 `artist.id` 判 `conflict`，否则 `none`。IQDB 返回的 `similar` 永远不满足 `verified`。
- **停止与状态**：`src/server/misc-search/search-image.js:38-76` 按传入 `sources` 顺序执行；只有 `judgeSourceResult()` 返回 `verified` 才停止后续来源并记 `notQueried: stopped_after_verified`；`statusOf()` 优先级为 `verified > conflict > failed > no_match`（只要任一 attempt 的 `status !== 'ok'` 就为 `failed`）。
- **生产默认结果**：由于 `main.js:308` 未注入替代来源，默认 `yande`/`saucenao` 必为 `unavailable`，`statusOf()` 会把任何未 `verified/conflict` 的结果判成 `failed`；即使 IQDB 返回相似 Yande 作品，也因 `kind:'similar'` 不能 `verified`。因此当前默认 M08 不能形成“已核实画师分组”，也不会产生 `no_match`。
- **隐私/注释漂移**：`src/server/http/routes.js:270-271` 注释称“生产默认零外连”，但实际默认 IQDB 端点是真实外站；`src/server/misc-search/advance.js:54-56` 把本地 `path` 交给 `searchImage`，所以用户点击“继续反查”时 IQDB 会收到本地图片字节。M08 没有逐图同意、总开关或专门 IQDB 节流；`httpPostForm` 只做请求与 15 秒超时，没有重试/退避。`522-source-order.test.js:79-92` 的静态检查只证明 misc-search 不自行 import `node:http/https` 或直接 `fetch`，不等于生产不外连。
- **失败处理**：IQDB 返回非 `ok` 时只作为 attempt 的 `error` 记录（如 `timeout`、`image_unreadable`、`search_rejected`），随后由 `advance.js` 落 `failed`；没有通知中心卡或自动重试队列。页面仅显示 `role=alert` 错误与批次状态。

### 4.3 结果页、“查看画师”与通知边界

- **分组与逐图证据**：`src/server/misc-search/group-results.js:7-33` 只用 `verifiedSourceId + verifiedArtist.id` 建组，避免不同来源相同数字 ID 被合并；`src/web/misc-search/result-model.js:21-45` 逐条保留每个来源的候选、`workUrl`、`originalUrl`、作者 ID/名称与冲突标记；`:54-85` 每张图固定列出三站查询/未查询状态；`:102-124` 未核实区提供既有单画师核实入口。页面只展示当前载荷，不在前端重算核实级别。
- **“查看画师”三态**：`src/server/misc-search/view.js:13-64` 以 `SOURCE_PLATFORM` 和 `identityRepo` 判 `registered/unregistered/disputed`：有绑定冲突则 `disputed` 并列出候选画师；查不到账号则 `unregistered`；有账号则返回既有 `artistId`。`src/web/misc-search/view-artist.js:7-50` 的 `registered` 按内部 `artistId` 打开既有侧栏，`unregistered` 只把 `platform:uid` 或画师名作为侧栏检索词，`disputed` 只展开本组证据，不提供确认落点。`src/web/misc-search/open-artist.js:6-17` 只写 `shell/store.js` 的面板模式/检索词/查看对象，不调用任何绑定写入。
- **不自动建档**：`src/server/misc-search/` 与 `src/web/misc-search/` 没有调用 `writeBinding`、`autoAssociate` 或 `registerArtist`；`view.js:21-41` 只读 `identityRepo` 的冲突与账号查询，`open-artist.js` 只改前端侧栏状态。G546 要求的“用户主动点击后进入既有单画师核实/添加”由 `result-model.js:47-52,102-106` 和 `MiscSearchPage.vue:246-261` 接到既有 `artist-search` 流程。
- **注释漂移**：`src/web/misc-search/view-artist.js:24` 注释称 `identity/binding.js#registerArtist()` 零生产调用方；实际 `binding.js:252` 在 `createArtistFromIdentification()` 内调用 `registerArtist`，而 `split-candidate.js:136,149` 会调用 `createArtistFromIdentification`。该注释不影响本轮 M08 行为，但属于可核对的代码说明漂移。
- **通知**：M08 只有页面内 `data-testid="misc-search-error"`（`role=alert`）与存疑提示 `misc-search-dispute`（`role=status`），没有通知中心卡、toast 或后台任务队列；`notifications/cards.js` 的 A04 卡只消费 `bindingCandidates`，与 `misc-search` 批次无关。M08 批次是用户手动触发的同步 HTTP 推进，不是后台作业。

### 4.4 手动/自动与文件/身份写入边界

- **纯手动触发**：`MiscSearchPage.vue:154-166` 恢复只读批次与 `canRestore`；`canContinue` 只在用户点击“继续反查”后由 `:221-229` 调用 `advanceBatch`；没有定时器、启动自动推进或 SSE 驱动推进。
- **只读原图与目录**：`enumerate.js:41-61` 只读枚举；`advance.js` 只读当前文件哈希并把结果写进 `misc_search_*` 表；`repository.js:211-225` 只删除本批次 `verified` 结果行，不删除原图、正式画师、作品或索引；`020_misc_search.sql` 注释也明确不存原图、不写图库目录、不碰旧 `.yande_state.json`。
- **不自动导入/建表/绑定**：M08 没有把杂图搬入 1an/mpkg、改名、创建正式画师或跨站合并的代码路径；`open-artist.js` 只打开既有侧栏，后续是否添加仍由用户走既有身份流程。

## 5. 启动身份发现与自动反查（seq 1098）

### 5.1 触发条件与实际调用链

- **启动触发**：`src/server/wiring/startup-jobs.js:36-70` 构造 `discoverPendingArtists`，库扫描就绪后在有/无待处理画师的分支调用它；`:44` 传入 `publishIdentity`。`src/server/main.js:260-263` 另把同一函数包装为 `discoverArtist` 供手工识别后的 Y/D 绑定触发；`src/server/identity/identify.js:60-62` 对 `POST /api/identify` 成功绑定的 Y/D 账号调用 `discoverArtist`。
- **默认 IQDB 接入**：`src/server/wiring/startup-identity.js:52-57` 的 `discoverPendingArtists` 默认 `searchSources = createDefaultSources()`；`:22-31` 的 `createYandeImageSearch()` 找到 `iqdb` 来源后，以 `{ path: join(libraryRepo.getConfig().libraryRoot, relPath) }` 调 `iqdb.query()`，把返回候选的 `workId` 映射为 Y 作品 ID；`:237` 在未显式传入 `searchYandeImages` 时使用该函数。`response.status === 'ok'` 且带 `contentKey` 时写入 `matches` 缓存。
- **何时自动搜图**：`src/server/identity/startup-discovery.js:226-233` 的条件是 `!pixivOnly && works.size === 1 && pixiv && !bound.has('Y') && isCurrent()`；满足时调用 `yandeBacklinks()`，否则不会为该画师触发 IQDB 上传。也就是说，这是“启动扫描时、仅有 P 线索且尚无 Y 绑定”的补查，不是对所有本地图片或所有画师全量跑外站。
- **Y 回链优先**：`src/server/identity/cross-source-evidence.js:66-136` 先按 Pixiv 作品 ID 调 `findYande(anchor.id)`，即 Yande `source:*PID*` 标签查询；若已有 `linkedIds`（作品 `originUrl` 回链到同一 Pixiv PID），优先使用这些回链，不先上传图片。没有 `linkedIds` 且不是额外作品时，`collect()` 在 `:75` 调 `searchYandeImages(anchor)`，由 IQDB 返回 Y 作品 ID，再查 Y 作品、核对 Pixiv 回链与同图证据。
- **同图与独立作品**：`cross-source-evidence.js:44-58` 的 `verifyYandeImage()` 先比较 `contentKey`，不同则读取 Y 作品图片字节并用 `sharp` 解码比较宽高与 RGBA `ushort` 像素；动画图直接不通过。`:176-214` 的 `independentWorkCount()` 按作品、内容指纹、目标作品与 Pixiv PID 去重，`sufficient` 要求至少 2 件独立作品且无 retry。
- **失败/重试差异**：`src/server/wiring/startup-identity.js:63-80` 对 Y/D/P 等站点请求有 `shouldRetry`、`console.warn("startup identity request failed source=...")` 与 `waitForRetry` 指数退避（`:223-231`）；但 `createYandeImageSearch()` 的 IQDB 调用没有检查 `response.status`、没有日志、没有单独重试/退避，非 `ok` 只返回空 ID 数组且不缓存。`startup-jobs.js:45` 对整个发现链异常只 `console.error('startup identity discovery failed', err)`。

### 5.2 仲裁、自动绑定与通知

- **进入仲裁**：`src/server/identity/startup-arbitration.js:46-143` 的 `reconcileSource()` 汇总样本、结果与回链；`independentWorkCount(pairs) >= 2` 且每件结果无 retry、唯一强候选，或整批共识/可信链接时，才满足自动绑定条件。`:124-131` 还要求本地作品归属只能指向当前 `artistId`（`libraryRepo.artistIdsForWork` 不指向其他画师）。
- **强/弱证据分流**：`src/server/identity/binding.js:219-244` 的 `queueCandidate()` 只写 `binding_candidate`；`autoAssociate()` 对弱证据入候选，对强证据调用 `writeBinding(..., { origin: 'auto' })` 写账号绑定。`writeBinding` 在 `binding.js:124-158` 对人工绑定或已自动绑定账号分别记 `auto_skipped_manual`/`auto_skipped_bound` 并跳过，避免自动覆盖人工结论。
- **已确认归属保护**：`startup-arbitration.js:110` 读取 `repo.hasBindingRemoval(artistId, source)`，人工解绑记录会阻止自动重绑；`binding.js:124-158` 保护人工绑定；`startup-arbitration.js:124-131` 拒绝把已有其他画师归属的作品并入当前画师。弱证据候选在通知中心形成 A04 卡（`src/server/notifications/cards.js:78-80`），前端点击进入 `BindingCandidateDialog`（`src/web/shell/NotificationSidebar.vue:403`、`BindingCandidateDialog.vue:6-33`）。
- **通知与刷新**：`src/server/main.js:135` 定义 `publishIdentity`；`src/web/shell/stream-wiring.js:43-45` 收到 `identity-changed` 后刷新画师面板与通知；`src/server/artist-panel/stream.js:27-28` 定义事件名。自动绑定成功没有专门的 toast/成功通知卡，只能通过面板刷新和绑定数据看到；弱候选有 A04 通知卡。M08 页面则不发布 `identity-changed`，也不进入 A04。
- **是否新建画师**：启动发现针对 `identityRepo.pendingArtistIds()` / `listArtists()` 的既有画师做补查与绑定；该路径没有调用 `registerArtist`。新建画师仍走手工 `/api/identify` 的 `createArtist:true` 分支（`identity.js:16-19` → `createArtistFromIdentification`，`binding.js:246-259`）或既有单画师添加流程；M08 的“查看画师”只打开既有侧栏，不自行调用该分支。

### 5.3 自动外发、隐私与限流边界

- **自动外发条件**：当画师处于 `!pixivOnly && works.size === 1 && pixiv && !bound.has('Y')`（`src/server/identity/startup-discovery.js:226-233`）且没有可用 Y 回链时，`cross-source-evidence.js:75` 会调 `searchYandeImages(anchor)`；默认实现 `createYandeImageSearch()`（`src/server/wiring/startup-identity.js:22-31,237`）会以 `openAsBlob(image.path)` 把**本地库原图字节** multipart 上传到默认端点 `https://yandere.iqdb.org/`（`src/server/misc-search/iqdb.js:20-37`）。也就是说，启动自动链路存在未经逐图确认的本地图片外发到第三方 IQDB 的路径，作用范围是“纯 P 线索、尚无 Y 绑定、单件本地作品”的画师补查，不是全库全量扫描。
- **无用户开关/提示**：`createDefaultSources()`（`src/server/misc-search/sources.js:15-23`）无条件构造 IQDB 来源；启动装配 `startup-identity.js:52-57` 默认使用它。仓库内未见“允许上传到外部以图搜图”的配置项、逐图同意步骤或 UI 隐私提示；M08 页面同样没有外发提示。
- **无专门限流/配额**：IQDB 走 `httpPostForm(endpoint, [field], { timeoutMs: 15_000 })`（`src/server/misc-search/iqdb.js:37` → `src/server/platform/http-get.js:129-130`），只复用通用 `request()` 的超时与环境代理，不经过 `onSite`/`runSite`、端口租约、`requestClock` 或端口观测记录器；每次调用最多一次上传，没有专门针对 IQDB 的节流、配额、重试或退避。Y/D/P 请求则有 `shouldRetry`、`console.warn("startup identity request failed source=...")` 与 `waitForRetry` 指数退避（`startup-identity.js:63-80,223-231`），IQDB 分支（`:22-31`）只判断 `response.status === 'ok'` 是否写 `matches` 缓存，非 `ok` 静默返回空 ID 列表，不告警、不重试、不缓存。
- **真实外站未联调**：`artifacts/closing-25/exec-report.md:24` 明确写“默认 IQDB 协议、图片上传和 URL 请求通过回环测试核验。真实站点响应和真实账号未做联调。”`artifacts/closing-final/astra-275-and-name-fallback.md:25` 的只读生产回放特意让 `searchYandeImages` 返回空数组“以免上传原图”。`tests/integration/identity/1098-cross-source-discovery.test.mjs:234-265` 只用回环 IQDB 验证 multipart 字段、`url` 字段和候选映射，不能证明真实 IQDB 的响应格式、可用性、限流或封禁行为。
- **边界判断**：外发本地原图到第三方站点属于隐私/合规边界，应由用户明确裁决是否允许默认自动执行、是否需要总开关/逐图确认/提示文案，以及是否要专门限流与失败可观测性。

## 6. 当前工作树“同站多账号”行为（未提交，非 HEAD）

本节记录的是 2026-12-19 当前工作树中并行身份任务的未提交改动，不代表 `7562eb7` 已提交行为，也不替身份任务或用户做结论。

- **分类来源集合**：`src/server/platform/priority.js:16-23` 的 `classifiedSources()` 返回 `Y/D/S`、`galleryBoorus`，以及 `source_adapter.target_domain` 为 sakugabooru.com / yande.re 的来源；不包含 `P`、`TWITTER`。
- **同站第二账号占用**：`src/server/identity/binding.js:103-106` 的 `occupiedCatalog()` 对“分类来源 + 同一画师已有其他未归档账号”返回真。`writeBinding` 在 `:120-123` 对该情况：自动路径转 `queueCandidate` 留候选，人工路径抛 `artist_folder_conflict`；人工改判分支带 `input.splitFrom` 时不受 `:126` 的人工保护分支限制（`:126`），自动账号的 split 处理在 `:154-169`；`restoreAccount()` 在 `:349-353` 恢复归档前也检查同一占用。
- **仲裁侧限制**：`src/server/identity/startup-arbitration.js:111` 的 `independentAllowed = candidates.size === 1 || !repo.classifiedSources().has(source)`，`:121-124` 要求独立证据时分类来源出现多候选不自动绑定。
- **当前测试行为（实跑 9/9 通过，日志 `artifacts/B03/circle-y123-20261218/reverse-image-search-multiaccount-tests-20261219.txt`）**：
  - `tests/integration/identity/551-multi-account.test.mjs:21-57`：两个 Pixiv 账号在各自有两件独立作品时仍可自动绑定；若第二件是重复内容，只绑定首个账号，另一个保持候选；第二个 UID 在首个绑定后达到阈值仍可绑定。
  - `tests/integration/identity/551-multi-account.test.mjs:59-99`：Y 站多个作者/多候选场景保留为候选，不自动绑定 Y。
  - `tests/integration/identity/539-external-profiles.test.mjs:21-55`：两个 Twitter 账号仍可自动绑定，不因同站多账号被拦。
- **与反向搜图的交叉点**：启动 IQDB/回链发现 Y 账号后是否自动绑定，直接受上述“分类来源多候选不自动绑”约束；P/Twitter 不在此约束内。该规则是否符合用户最新同站多账号政策，需要用户与身份任务裁决，本报告只报事实。

## 7. 本轮实际验证

全部命令在仓库根目录以 PowerShell 执行；仅运行已有测试，未修改测试或产品代码，未访问真实外站，未触碰生产库。

### 7.1 定向测试（反向搜图相关）

```powershell
node --test --test-concurrency=1 tests/unit/misc-search/522-source-order.test.js tests/unit/misc-search/523-stop-on-verified.test.js tests/unit/platform/egress-whitelist.test.js tests/integration/identity/1098-cross-source-discovery.test.mjs tests/integration/identity/25-startup-throughput.test.mjs
```

- 退出码 `1`；`tests 40 / pass 38 / fail 2 / cancelled 0 / skipped 0 / todo 0`。完整输出：`artifacts/B03/circle-y123-20261218/reverse-image-search-tests-20261219.txt`。
- `tests/unit/misc-search/522-source-order.test.js`：5/5 通过（来源顺序、默认目录、顺序编排）。
- `tests/unit/misc-search/523-stop-on-verified.test.js`：7/7 通过（已核实停止/继续/重置等编排）。
- `tests/integration/identity/1098-cross-source-discovery.test.mjs`：19/19 通过（回环 IQDB 与伪造站点；包含 `1098 default IQDB source uploads library bytes and also accepts an image URL`、同图核验、多作者、回链仲裁等）。
- `tests/unit/platform/egress-whitelist.test.js`：2/3 通过。失败 1 项：`:79` 的静态扫描用例在 `tests/unit/platform/egress-whitelist.test.js:113` 报 `src/web/waterfall/cover-api.js` 的 fetch 计数 `3 !== 2`，原因是 `src/web/waterfall/cover-api.js:23` 使用动态 `hdUrlOf(card)`，而 `DYNAMIC_SAME_ORIGIN` 只登记了 `PreviewImage.vue`；该文件相对 HEAD 无改动，与反向搜图无关。
- `tests/integration/identity/25-startup-throughput.test.mjs`：5 通过 / 1 失败。失败为 `tests/integration/identity/25-startup-throughput.test.mjs:33` 用例 `25 restart checks two historical anchors before a throttled long tail, third conflicts=true`，`:44` 处 `getCandidate(target).status` 实际 `pending`、期望 `confirmed`。该失败位于并行身份工作树改动的启动吞吐/仲裁路径，不能归因于反向搜图。

### 7.2 当前工作树同站多账号测试

```powershell
node --test --test-concurrency=1 tests/integration/identity/551-multi-account.test.mjs tests/integration/identity/539-external-profiles.test.mjs
```

- 退出码 `0`；`tests 9 / pass 9 / fail 0 / cancelled 0 / skipped 0 / todo 0`。完整输出：`artifacts/B03/circle-y123-20261218/reverse-image-search-multiaccount-tests-20261219.txt`。

### 7.3 未执行项

- 未跑全仓 `node --test --test-concurrency=1`、`npm run build`、Playwright、实机桌面/生产实例检查。
- 未做真实 IQDB / Yande.re / SauceNAO 外站联调；未向任何真实外站上传本地图片。
- 未运行旧 `vendor/waterfall/yande_similar.py`（当前工作树已不存在该文件）。

## 8. 已实现 / 部分实现 / 未实现 / 待证

| 能力 | 状态 | 证据/位置 |
| --- | --- | --- |
| M08 手动杂图反查页面、路由、只读枚举、SQLite 持久化、恢复/关闭 | 已实现（内部） | `src/web/misc-search/MiscSearchPage.vue`、`src/server/misc-search/*`、`src/server/db/migrations/020_misc_search.sql` |
| M08 可见导航入口 | 未实现 | 仅精确 hash `#/misc-search`（`src/web/shell/routes.js:15-17`），`TopBar.vue`/设置/仪表盘/瀑布流无链接 |
| M08 Yande.re 真实以图搜图适配 | 未实现 | `src/server/misc-search/sources.js:15-23` 返回 `unavailable/not_connected` |
| M08 SauceNAO 真实适配 | 未实现 | 同上 |
| M08 IQDB 适配 | 部分实现 | `src/server/misc-search/iqdb.js:9-45` 可上传/查询并解析 Yande 锚点，但只产出 `kind:'similar'`，无作者/原始发布链接；`verify.js` 只认 `original+originalUrl+artist`，默认来源无法产出 `verified` |
| M08 已核实分组与“查看画师”三态 | 逻辑已实现，默认来源不可达 | `group-results.js:7-33`、`view.js:13-64`、`MiscSearchPage.vue:246-261`；注入来源测试可覆盖，默认链路无法核实 |
| 启动 1098 Y/D/P 回链补查与仲裁 | 已实现，回环测试通过，真实外站待证 | `cross-source-evidence.js`、`startup-arbitration.js`、`1098-cross-source-discovery.test.mjs` 19/19 |
| 启动 1098 默认 IQDB 自动上传/同图核验 | 代码与回环测试已实现；真实响应/限流/隐私待证 | `startup-identity.js:22-31`、`cross-source-evidence.js:44-58,66-136`；`closing-25/exec-report.md:24` 明示未联调真实站点 |
| 同站多账号（当前未提交工作树） | 行为已变，待用户/身份任务裁决 | `priority.js:16-23`、`binding.js:103-123`、`startup-arbitration.js:111`；551/539 测试 9/9 |
| 本地相似图检索 | 已实现（库内，不是外站反查） | `src/server/similarity/comparator.js:19-54`、`src/server/cover/similarity-provider.js:1-23` |
| 来源回链/补全 | 已实现（已有作品/链接，不是任意本地图反查） | `src/server/platform/source-url.js`、`src/server/platform/works/pixiv-backlink.js:3-15`、`src/server/attribution/source-links.js:1-34` |
| `/api/identify` 手工识别 | 已实现（URL/文本/作品 ID/UID/标签，不接收本地图片上传） | `src/server/identity/identify.js:53-66`、`src/server/identity/input-resolve.js:314-351` |
| 旧 `vendor/waterfall/yande_similar.py` | 当前树不存在，无活跃入口 | 仅历史对照 |
| 验收账目一致性 | 存在矛盾，待裁决 | `artifacts/acceptance/G_需求到新实现_验收矩阵.csv:523-527` 与 `artifacts/B09/fill.json:4-38` 标“已实现”，但 `artifacts/B09/review/B09-build-second-r11.md:84-88` 写线上供方真实未接入、`:152-154` 唯一 FAIL 为 N22 |

## 9. 用户需要裁决的边界

1. **M08 验收口径**：`G_需求到新实现_验收矩阵.csv`/`fill.json` 的“已实现”是否改为“部分实现/外站待接入”，还是按“页面与编排已交付、真实供方另立批次”口径验收。
2. **是否补真实 Yande.re / SauceNAO 适配**：若补，合法 API/页面、限流、并发、失败可观测性如何定；若不补，M08 是否降级为仅 IQDB 内部能力。
3. **启动自动上传 IQDB**：纯 P 线索、无 Y 绑定、单件作品时自动把本地原图上传到 `https://yandere.iqdb.org/` 是否允许默认开启；是否需要总开关、逐图同意、界面提示、专门限流/配额与失败告警。
4. **M08 可见入口**：是否给 `#/misc-search` 增加顶栏/设置/仪表盘/瀑布流可见入口，以及入口文案。
5. **IQDB 相似命中定位**：是否继续保持“`similar` 只作候选证据、不视为 `verified`”，避免把相似图误判为原作者。
6. **同站多账号规则**：当前工作树“分类来源（Y/D/S/gallery）同画师第二个账号转候选、P/Twitter 仍可自动绑定”是否符合用户政策；这会影响启动反查发现 Y 账号后的自动绑定行为。
7. **M08 通知边界**：M08 仅页面内错误/提示、不发布 `identity-changed`、不进通知中心 A04 是否可接受。
8. **真实外站联调授权**：是否授权用合法测试图/公开样本对 IQDB、Yande.re、SauceNAO 做一次隔离联调，以及允许的站点与频次。

## 10. 只读限制与声明

- 本轮仅修改本报告及同目录两份测试输出日志；未改产品代码、测试、运行库、配置，未启停生产服务，未复制生产数据或凭据，未向任何真实外站发送图片或请求。
- 工作树存在大量并行未提交改动；本报告区分 HEAD `7562eb7` 与当前工作树，未清理、未暂存、未提交任何并行改动。
- 本轮仅作事实查证与初步定位，不代替用户裁决，也不代替后续 astra 整改、group 定向/全量门禁或实机验收。




