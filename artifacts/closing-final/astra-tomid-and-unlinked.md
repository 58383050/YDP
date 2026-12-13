# tomid 与零绑定、单平台画师的启动发现排查

2026-12-13 北京时间，seq 25、1098。初查 HEAD f9386db。运行进程自 22:03:40 启动，PID 48560 监听 127.0.0.1:3001，GET / 返回 200。运行期间工作区另有并行提交至 cf2662b，没有重启或部署。下文的“核出”表示取到证据，生产绑定仍由原进程管理。

## 实机范围与复核方法

- 在项目根用 Node 24.21.0 的 DatabaseSync('.data/r275.db', {readOnly:true})，执行 PRAGMA query_only=ON 和 BEGIN，每次统计独立读取包含 WAL 的快照。library_config.library_root 为 D:\1an。未向生产发任何写请求，未执行生产发现任务、修改生产库或上传本地图片。
- 以 createIdentityRepository 的 listArtists、listAccounts、pendingArtistIds、listArtistCandidates 和 createLibraryRepository 的 listFiles、getFolder 读取。按不同 platform 数分组，不按账号行数。仅计 present，按非空 contentKey 去重。用 startup-samples.js 的 localWorks、directArtists 和 artist-links.js 的 artistRecords 重建资格与顺序。实际读取 #582 和 #799 全部文件，用 contentKeyOfBytes 重算，280/280 与库相符。
- 实机 HTTP 用项目 createPlatformClientFactory 与 auxiliaryEgressOf，Y 8377、D 7907。只取公开记录、Wiki、帖子与来源，未提取登录凭据。P 使用无登录凭据的项目公开接口复查作品与用户。独立取证结果与生产绑定分列。
- 进程命令行 CIM 访问被拒。窗口清单有 R275 浏览器，无可读启动控制台。启动器继承 stdout，log_entry 按 message LIKE '%startup identity%' 得 0 行，旧代码只在优先阶段逐人打印 position。用 identity_event 按 subject='account:'||account.id 联 account，按 at、id 排序，并核对 .data/platform-facts.jsonl 的 backfill_completed。绑定事件只能证明该时刻有成果，不能代替逐请求日志。

## 生产分布

首次完整统计在 22:41 前后，共 918 位。下表“≥20”按在场文件数，“<2”包括空目录。作品列按解析出的平台集合计画师。

|绑定|人数|≥20|不同哈希<2|有待办|未进完整队列|本地作品平台分布|
|---|---:|---:|---:|---:|---:|---|
|无|264|53|42|1|35|P 210，PY 16，Y 2，D 1，空 35|
|仅 Y|567|289|3|0|0|P 278，PY 227，Y 60，空 2|
|仅 D|8|2|0|0|0|DP 8|
|仅 P|25|6|1|1|0|P 25|
|两站及以上|54|—|—|1|0|绑定 PY 43、DP 2、DY 6、DPY 3|

共 600 位单站，297 位单站有至少 20 张。264 位零绑定中 229 位有作品可排，35 位均无在场文件。society 与 society_relation 均无记录。全库 3 位有待办，优先轮重建 1 位，完整轮 883 位。未入优先轮不代表被过滤。首次快照按在场文件/哈希/各站不同作品数抽样如下。

|ID 与文件夹|绑定|文件/哈希|不同作品|
|---|---|---|---|
|582 niliu_chahui|无|249/249|P5 Y244|
|495 meion|无|199/199|P17 Y163|
|338 计划通|无|122/122|P109|
|517 mizikayo|Y|330/330|P242 Y26|
|201 fantongjun|Y|318/318|Y318|
|149 deogho_(liujinzy9854)|Y|226/226|P174 Y1|
|78 bakoko|D|27/27|P21 D4|
|547 n4_h4m|D|20/20|P14 D6|
|18 KeAino|P|38/38|P38|
|799 tomid|P|31/31|P31|
|50 ano|P|26/26|P25|

22:11:28、22:11:43 有 #178、#415 的 Y 自动绑定。22:15:36 至 22:15:48 有 #29 两个 P 账号。22:30:12 至 22:35:15 有 #61 至 #64 的 P 绑定，22:48:09 到 #87，22:54:42 到 #116。22:54:51 再查为零绑定 251、仅 P 38、仅 Y 536、仅 D 5、PY 74、DP 5、DY 5、DPY 4。旧服务仍在推进，不能认定停跑，也不能把这段增长归于本次代码。无法从存量日志精确还原每个人本轮是否发过请求或历史哪次网络失败。

## 两条具体路径

**#799 tomid**。account #647 于 20:59:26 自动绑定 P 35738228，证据有 101755185、102546196 和该 P 主页。Y 44556 无其他绑定占用，候选 #431 pending，只有 catalog_tag 和 P 102546196 → Y 1037229。无 Y/P 解绑保护。两个目标号在 work_source 没有本地目录行，不能据此认定站点无作品。

Y 1037229 实查 artist=tomid，source 为空，MD5 0c879e5bfcc0b70797bb55df6180e23f 与本地 102546196 完全一致。逐件执行 fetchPosts(tags=source:*PID*, limit=100)，31 次均返回 ok，前三件 101755185、102546196、102875531 均空。10 件返回帖子，其余 21 件空。下列是搜索命中，未把拼接异常的 URL 算成可信回链。

|P|Y|来源|
|---|---|---|
|106876937|1179682|en/artworks|
|107750266|1086494|pximg|
|108365062|1091339|pximg|
|109078195|1199175|en/artworks|
|111530014|1118749|pximg|
|114177455|1138979|pximg|
|115480523|1147873|两段 pximg URL 连写|
|118734145|1171950|pximg|
|119736213|1178245|pximg|
|121922383|1199176|en/artworks|

1179682、1086494、1091339 的详情都只有 tomid 署名，哈希各自命中 #799。Y 44556 与 D 233852 均指向 P 35738228。用候选中的 1037229 替代重新上传搜图，其余来源、详情、作者用实站请求重放旧 yandeBacklinks，得到 1037229 outcome=unreachable、candidates=[]，1179682 outcome=ok、UID 44556，返回 sufficient=true。旧停止条件把无作者目标也当独立命中，导致后续 1086494 等未查，仲裁却只有一件有效署名。另有任一 retry 就停止补查的问题。该故障可以复现，不能断言运行进程当时收到完全相同的响应。

**#582 niliu_chahui**。无账号，#179 是已否认的 Y 41950 sarena，无 pending，无 Y/P 解绑保护。前两件 P 为 81281324、81580405。Y 1131428 中 niliu_chahui 为 circle，sarena 为 artist，来源指 P 113227275。1191742、1193121 的 niliu_chahui 同为 circle，无 artist。1193130 也未返回 artist。原代码只取 artist 类型，已否认的 sarena 不能代替目录身份。精确同名 Y 27459 的记录与 Wiki 都指 P 50258193，D 142920 未取到 P 主页。没有把 circle 全局改为 artist。完整队列旧顺序重建为第 560/883，22:48 左右快照截至该位置、尚缺 P 的 Y/D 本地作品有 3943 个按画师累计的不同编号，另有 P 查询、反查和重试。此数是工作量估算，不是实际 HTTP 次数。

## 实站交叉验证与隔离仲裁

23:00 后直接调用 P fetchUser，50258193 返回「逆流茶会」，35738228 返回 tomiD。首次 fetchIllust(81281324) 为 connection，另一次逐件请求 6/6 返回 ok，响应作品号全部与请求一致。#582 并非所有图片都属于一个 P 作者。

|本地 P 编号|实查 UID 与显示名|
|---|---|
|81281324、147990420、149750932|50258193 逆流茶会|
|81580405|7638711 山桂贰|
|83679906|13693035 中午茶会|
|#799 的 102546196|35738228 tomiD|

先用精确目录名查询公开记录与前 100 条标签作品，按本地内容键交集统计，再用新 folderBatches 单独核对作品详情、唯一署名与记录 UID。下表的命中数只是这一页，最后一列是实际二次核验的本地号 → 站点号，达到两件即止。

|目录|站点记录|返回 / 哈希命中 / artistTag 同名命中|二次核验|
|---|---|---|---|
|tomid|Y 44556|33 / 11 / 11|121922383 → 1199176，109078195 → 1199175|
|tomid|D 233852|100 / 16 / 16|143375134 → 11342624，130605535 → 9333048|
|niliu_chahui|Y 27459|100 / 24 / 0|circle 不作署名，主页指向 50258193|
|niliu_chahui|D 142920|100 / 1 / 1|147990420 → 11917185|
|meion|Y 32279|100 / 50 / 50|1269535 → 1269535，149354126 → 1268425|
|meion|D 154307|100 / 25 / 25|1269535 → 12239945，149354126 → 12140012|
|mizikayo|D 383467|100 / 5 / 5|148882381 → 12066320，147244917 → 11798050|
|bakoko|Y 50477|27 / 6 / 6|140855578 → 1254277，134838362 → 1245537|
|KeAino|Y、D 未取到精确记录|Y 0 / 0 / 0，D 18 / 3 / 0|D 署名为小写 keaino，不将近似名当同一 UID|

用 migrate 初始化 SQLite :memory:，仅拷入两人所选文件路径、内容键、原候选决定和 tomid 的既有 P 归属。调用 discoverPendingArtists，真实 Y/D/P 适配器请求，无登录的 P 请求使用隔离调度器，搜图以已知 1037229 代入再查详情和哈希。没有接生产写回、补抓、消息推送。两次均输出 changed=true retry=false。

- #799 的 31 件 P 全部放入隔离库。输出 P 35738228，Y 44556 confirmed（102546196、106876937），D 233852（143375134、130605535、主页交叉印证）。
- #582 使用全部 5 件 P 和前两件 Y 1131428、1191742。输出 P 50258193（81281324、147990420、149750932、1131428），Y 27459（catalog_tag、folder_name、cross_link）。Y 41950 保持 denied，P 7638711、13693035 与 D 142920 均 pending。该重放未查询其余 242 件 Y，不能保证全量仲裁与该子集一致。
- 22:57:43 只读复查启动以来共 62 个 binding_auto 事件，两个目标仍只有 #799 的 P 账号。应用重启前不会加载工作树改动。

## 修复与取舍

1. seq 25、1098，identity/cross-source-evidence.js:60 起。过去把两件不同图片当成两件有效署名。现在以无重试、成功且唯一署名按 UID 分组，调用 independentWorkCount 判独立性。单条重试不再阻断其他 PID，仍保留原退避、在场字节复核和额外样本不上传规则。
2. identity/startup-discovery.js:239–252、:283–288、:311–333。原完整轮按待办与 ID 串行，P 未绑定时会读取同人的全部 Y/D 作品再仲裁。原路径没有文件夹名搜索，P 单来源以外也不会因缺 D 自动查询 D。[选择] 保持待办优先，将有多站作品且无绑定者排在普通补全前，组内稳定，不并发放大站点压力。22:54:51 同一快照 #582 从 560/883 到 16/883，#799 完整轮仍为 3/883、优先轮第 1。新增完整轮 attempt、position、artist、changed、retry 输出。仍是串行执行，未对耗时作承诺。
3. identity/artist-links.js:9、wiring/startup-identity.js:84、platform/adapters/booru-artist.js:2、yandere.js、danbooru.js。缺站且未由同名作品识别时，通过 Y/D 精确档案、主页和目录找线索。P 走作品作者或已核验的外链归属，不按不唯一的昵称写账号。[选择] 只查前 100 条，优先限定补查成本，未扫描全站历史。哈希相符后重新验证目标作品 ID、内容键、唯一作者与 UID，最多取两件。纯同名只提名，不能下一轮自行变成 P 绑定依据。
4. identity/startup-arbitration.js:45 起。以事务内唯一且 active 的 P 归属补强同名记录自身唯一 P 主页。独立署名、归属冲突、人工否认、解绑和重复处理复用 reconcileSource。被否认的作者不向 P 提供档案线索。生产没有新增写入口。
5. 门禁联动。seq 1006 的通知测试使用残缺的身份仓储替身，实测 repo.currentSourceNames is not a function。改用同文件 cardsOver 与真实 createIdentityRepository，保留原卡片断言。seq 1080 原扫描误中 Y Wiki 查询参数 title，按平台身份 URL 职责把同源、唯一路径及唯一参数核对放入 platform/profile.js 的 isYandeArtistWiki，原 1080 检查与 1098 跳转反例均保留。

## 红绿证据与门禁

- tests/integration/identity/25-folder-discovery.test.mjs。首轮 node --test 该文件为 pass 0 / fail 5。tomid 期望 confirmed 实得 pending，目录同名场景无 Y/D 补全。加入真实首件 sarena 否认与 D 哈希样例后 pass 4 / fail 2，加入顺序和弱名重启后 pass 7 / fail 1，终态 8/8。覆盖 tomid 无作者补查，circle 同主、异主、无主页、人工否认，D 双哈希复核，零绑定混合目录优先，同名不能在重启后自证。
- 1098-c28-local-work-promotion、1098-yande-corroboration 两个站点夹具显式回空 D 查名，_startup-source-discovery-fixture 增加 D fetchPosts 的本机路由。原断言未删。身份单测、集成测试和 1006 用 node --test --test-concurrency=3 --test-timeout=90000 tests/integration/identity/*.test.mjs tests/unit/identity/*.test.mjs tests/integration/b03/1006-error-entry-real-chain.test.mjs 得 183/183。最终 1080、1098-y-wiki-redirect、25-folder-discovery 联跑 10/10。
- 首次全仓带环境代理 30 项失败，其中 HTTP 模拟被环境代理分流。仅在测试进程内清空 HTTP_PROXY、HTTPS_PROXY 后复跑剩 1080 一项，修正 URL 归属后最终 node --test --test-concurrency=7 得 tests 3443 / pass 3442 / fail 0 / cancelled 0 / skipped 1，172320.9032 ms。Windows 的 80-desktop-entry-jxl 在 npm 子树清理阶段等待未退出，核验父进程链、恢复模式 /api/health 返回 db_corrupt 和 D:\tmp\r275-jxl-npm-* 专属临时路径后，手动结束本次测试的临时服务，测试自行完成断言和清理。未终止生产 PID 48560。工作树有其他会话同时提交，未修改其提交或执行发布。
- python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip 得 PASS_PACKAGE_CHECKS_ONLY，files=102。node tools/verify-batch-plan.mjs 得 PASS V1–V7，verify-schedule.mjs 得 PASS SCHEDULE（55 项 / 1120 条 / 后发 19），verify-batch-table.mjs 分别对 B02、B03、B04、B12 得 PASS BATCH-TABLE，verify-readers.mjs 得 PASS ZERO-READER keys=2190。
- 对 src、tests 递归按钩子代码扩展名筛选 Length > 20000，CODE_COUNT=0。git diff --check 本次跟踪文件无输出。node tools/export-contract.mjs --seqs 25,1098,1006,1080 --out 临时 JSON 得 SNAPSHOT modules=533 seq=384/4 missing=0 state=33。未改规则账、验收矩阵或历史报告。

## 第 2—5 项自证

2. 模块化。适配器负责站点数据，profile 负责主页地址，artist-links 产出目录与外链证据，startup-discovery 负责调度，startup-arbitration 统一判定。通过导出函数与注入的读取接口协作。按轮次持有 Map，无新增模块级可变状态或继承，领域测试脱离 UI。代码体积检查为零超限。
3. 禁止补丁套补丁。原位更正停止条件、排队与仲裁，复用 independentWorkCount、reconcileSource、autoAssociate 和 queueCandidate。没有按画师名、ID 特判，没有迁移或生产回填。
4. 禁止无对象判定。目录入口依赖实际在场作品与未绑定站点，档案 UID、哈希、作品归属及人工决定均有实际输入。新增导出由站点适配器或发现流程调用，弱同名重启、无作者、否认、异主用例覆盖拒绝路径。
5. 修改空间。Y/D 精确记录解析共享 booru-artist，主页解析共享 pixivClues，单一绑定写入点不变。调整目录查询上限、顺序或独立作品判据均有明确位置。保留串行请求与首 100 条目录的范围限制，结果仍受站点可用性与实际证据约束。
