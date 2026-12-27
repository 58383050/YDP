# 候选 293 与剩余画师的实机排查

2026-12-13，上海时间，基线 c0e9cdd，Node v24.21.0。本轮只修改三个身份模块、一个集成测试和本报告。生产库只读，未重启服务，未提交。

## 结论

19:34 前后首次读事务中，26 条 pending 对应 26 位画师，全部是 Y，每位只有一个独立的本地 P 作品号进入候选。**24 位有可核实的建联证据，其中 12 位可复现代码漏判，12 位原代码在请求成功时已经能建联。余下 2 位无法核实对应作品作者。** 293 同根因共 10 位，另有 2 位是扩样问题。排除 293 后，剩余 25 位中 23 位证据够，11 位复现代码缺陷，其中 9 位与 293 同根因。

计数排除 catalog_tag，按独立作品去重。若只按 JSON 中 local_work_candidate 恰好一条计，则为 22 位，其中 21 位证据够，10 位复现代码缺陷。296、301、302、426 各有 3、4、2、6 个 Y 帖，但每人都只指向一个 P PID。没有把同作分页当作第二件作品。

## 现场与边界

- netstat -ano 读到 127.0.0.1:3001 的 PID 48272，Get-Process 显示 19:16:44 启动。GET /api/health 返回 {"status":"ok"}，/api/library/status 的 root 为 D:\1an。/api/notifications 的 A04:293 为 #168 DC、Y 11581 dreamcatcher。/api/artist-panel 的 artists 中 #168 为 pending_identity、accounts=[]。
- 通过 node:sqlite DatabaseSync('.data/r275.db',{readOnly:true}) 和 PRAGMA query_only=ON、BEGIN 取得各次读快照。对全部候选用 listFiles、parseFileWork、contentKeyOfFile 读取本地索引与实际字节，327 文件、308 个按画师去重的 PID、摘要不符或读失败 0。26 位起初都无账号，Y UID 无他人占用，P/Y 均无手动解绑记录。按候选标签经 Y 8377 读取完整目录共 808 帖、画师记录及 Wiki，核对来源与文件摘要。25 位有可解析的 P 主页，用户接口均核实 UID，428 无此线索。P 作品和用户经 7911 公开 GET，未取登录凭据，未向搜图服务上传图片。
- 以 AttachConsole 和 ReadConsoleOutputCharacterW 读取该进程控制台，未发送输入。实际启动 pending=27，画师 721 的候选 398 在第一次普查前已确认。19:44 左右控制台已到 20/27，记录过 source=Y outcome=timeout，第 4、5、8、13、14、15、18、19、20 位 retry=true。按 pendingArtistIds、directArtists 和期间已确认行重建顺序，293 对应第 1 位 changed=false retry=false。控制台没有逐请求 ID，位置映射是推断。
- 进程自行确认了 414、415，identity_event 621、622 对应账号 614、615，时间 19:38:01、19:38:08。19:44 复查仍有 24 位待办，其中 22 位有足够证据。此时全库 pending_identity 312 位，24 位有 pending 行，另 288 位没有 pending 候选且无绑定（253 位有在场文件共 4594 件，35 位没有），不具备“候选有一条证据”这个前提。未把无候选画师算作同类或断言其外站没有作品。

~~~sql
SELECT * FROM binding_candidate WHERE status='pending' ORDER BY id;
SELECT * FROM artist_name WHERE artist_id=168;
SELECT id,rel_path,present,content_key FROM local_file WHERE artist_id=168 ORDER BY id;
SELECT id,artist_id,platform,account_uid FROM account
 WHERE artist_id=168 OR (platform='Y' AND account_uid='11581')
 OR (platform='P' AND account_uid='1214734');
SELECT a.id,count(b.id) FROM artist a LEFT JOIN binding_candidate b
 ON a.id=b.artist_id AND b.status='pending' WHERE a.status='pending_identity' GROUP BY a.id;
~~~

## 293 的证据链

#168 的当前名 DC，曾用名 dreamcatcher。生产行是 Y / 11581 / dreamcatcher / pending。原 evidence 如下。

~~~json
[{"kind":"catalog_tag","tag":"dreamcatcher"},{"kind":"local_work_candidate","source":"P","workId":"138157391","url":"https://yande.re/post/show/1249344"}]
~~~

文件 4289–4296 分别覆盖 138157391 p0/p1、138486440 p1、139363430 p0、139774579 p0/p1、140169032 p0、140414897 p0。Y 的 22 帖里只有 1249344 与这批本地作品对应，source 为 https://i.pximg.net/img-original/img/2025/12/02/22/45/00/138157391_p1.png ，摘要与本地 p1 一致，唯一画师标签为 dreamcatcher。原优先阶段逐个查了 6 个 PID，仅此帖命中。Y 画师页含 http://www.pixiv.net/member.php?id=1214734 及旧图片目录，后者不用作身份。P 用户接口返回 1214734 / DC，6 个作品接口全为 ok 且作者均为 1214734。该作品的本地归属只有 168，Y 目标无其他本地归属。

原 crossSourceBatch 要求两件独立作品，完整阶段虽读取画师页，却只将外链交给 P 仲裁，P 已绑定时还跳过外链读取。于是同作品作者与 Y 画师页相互印证也无法补强 Y。修后内存库结果为 confirmed，P 1214734、Y 11581。Y 绑定证据包含 catalog_tag、一件 local_work_author 138157391 和 cross_link 指向上述主页。原候选状态与绑定证据分别存在 binding_candidate 和 account，不能以候选 JSON 是否多写一件作品判断建联。

## 首次快照逐项核查

“文件/PID”取在场文件，箭头列取原候选，目录命中数按本地 PID 合并明确来源或相同摘要，仅供检索。最后一列以实际发现链回放为准。“原可建联”后列出原代码读到的 Y 帖示例。426 的第二件独立作品另见 1087101。

| 候选 | 画师 | Y UID 与标签 | 文件/PID | 原 P → Y | 目录命中 | P 主页 UID | 结果 |
|---|---|---|---|---|---|---|---|
| 293 | 168 | 11581 dreamcatcher | 8/6 | 138157391 → 1249344 | 1 | 1214734 | 外链补强 |
| 295 | 172 | 46800 duchessofarmeria | 2/2 | 115470050 → 1147799 | 1 | 7198255 | 外链补强 |
| 296 | 178 | 44473 educk | 2/2 | 110433195 → 1109705 等3帖 | 1 | 46847494，作品404 | 保留待核 |
| 301 | 204 | 50555 feifu | 17/14 | 112790265 → 1142506 等4帖 | 1 | 84696338 | 外链补强 |
| 302 | 206 | 50378 fengqun | 7/4 | 110655356 → 1111430 等2帖 | 1 | 22504894 | 外链补强 |
| 305 | 215 | 36142 funii | 3/3 | 124539866 → 1206985 | 1 | 8159347 | 外链补强 |
| 315 | 285 | 14861 hiroshi\_(manjia\_li) | 3/3 | 128318534 → 1223638 | 1 | 1460576 | 外链补强 |
| 340 | 415 | 54191 kurochomo | 17/16 | 124018359 → 1203926 | 1 | 14841474，作品404 | 保留待核 |
| 353 | 465 | 55688 m\_(1n910) | 2/2 | 118992481 → 1176462 | 1 | 1815657 | 外链补强 |
| 361 | 530 | 46854 mopinapiki | 5/5 | 104940528 → 1101090 | 3 | 77378760 | 空账号误计 |
| 383 | 622 | 50351 pingpangpongpang | 5/5 | 120094452 → 1180602 | 1 | 17702964 | 外链补强 |
| 400 | 724 | 50271 shortofsugar | 4/4 | 131396902 → 1233515 | 1 | 6889584 | 外链补强 |
| 411 | 779 | 54818 szkure. | 3/3 | 129227829 → 1226523 | 2 | 84147340 | 原可建联 1226523/1263739 |
| 414 | 807 | 54951 tsunamagu | 7/7 | 136836359 → 1247579 | 3 | 25868530 | 原可建联 1247579/1261628 |
| 415 | 808 | 39660 ttosom | 13/13 | 116153826 → 1153458 | 8 | 6203904 | 原可建联 1153458/1156167 |
| 416 | 809 | 47955 tunoko98 | 35/33 | 104895547 → 1064358 | 25 | 90649042 | 原可建联 1064358/1064361 |
| 417 | 815 | 18760 ulquiorra0 | 23/23 | 102540767 → 1035078 | 13 | 2581060 | 原可建联 1035078/1080145 |
| 418 | 835 | 47297 whoing\_x2 | 10/10 | 104617848 → 1055980 | 7 | 43142991 | 原可建联 1055980/1104546 |
| 419 | 837 | 51273 winterflower | 7/7 | 111635271 → 1162712 | 1 | 37269653 | 外链补强 |
| 423 | 855 | 51995 ya\_ta | 33/31 | 113318771 → 1132268 | 12 | 95489493 | 原可建联 1132268/1180892 |
| 424 | 858 | 51011 yam\_s2 | 20/20 | 113126928 → 1154898 | 7 | 60963424 | 原可建联 1154898/1154890 |
| 425 | 865 | 40472 yayoi\_maka | 37/33 | 104218436 → 1052727 | 16 | 18644692 | 原可建联 1052727/1059229 |
| 426 | 877 | 41878 yoshimoto\_(carpsukidayo) | 7/5 | 105531406 → 1065710 等6帖 | 4 | 19624123 | 原可建联 1065710/1087101 |
| 428 | 889 | 37830 yutoriko\_(candy0905) | 13/13 | 115199502 → 1146523 | 6 | 无 | 原可建联 1146523/1150646 |
| 429 | 901 | 42220 zim-o\_(2cy520) | 13/13 | 101684715 → 1026472 | 9 | 30886283 | 原可建联 1026472/1140674 |
| 431 | 799 | 44556 tomid | 31/31 | 102546196 → 1037229 | 11 | 35738228 | 初样无来源 |

## 归因与回放

原版回放采用生产只读仓储和 directArtists，每人单独运行 discoverPendingArtists，indexed.ready=false，仅隔离优先段。以真实 Y 客户端按 source:*PID*、帖子、作者顺序查询，搜图返回空。事务只执行读回调，addAccount 记录 UID 并在写前抛停。12 位到达正确 Y UID 的写入口。按实机重建，414、415 已由原进程确认，411、416、417、418 对应 retry=true，423、424、425、426、428、429 在最后观察位置之后。优先段失败不会立即重排，要等完整段及退避。原进程曾出现 Y 超时，不能断言每个 retry 都是同一种故障。

其余 14 位采用 openDatabase(':memory:') 和 migrate，在内存复制画师、名称、账号、候选、事件、选择数据，图库仓储仍只读。按画师限定 listArtists，indexed.direct=[]、ready=true 进入完整段。使用实际 P/Y 客户端，隔离池以公开出口运行，不使用生产授权或调度，不上传图片。12 confirmed、2 pending。最终代码再跑 293、361、431，三条均 confirmed。19:45:47 复查生产仍为 24 pending，293 原证据未变。代码需在服务加载新版本并运行完整发现后才会影响实际结果，本次没有执行这一步。

- **10 位外链补强**。293、295、301、302、305、315、353、383、400、419。各自原 PID 的 P 作者等于核实过的画师页 UID。修后 Y 的 cross_link 和原作品证据一起保存在绑定记录。多帖同作仍只算一个独立 PID。
- **361 空查询误计**。原先第 1 件 104940528 → 1101090，另一个命中 107777921 → 1086317 的标签 mona_(mopinapiki) 查画师得到 ok、artist=null、emptyListing=true。两件触发停止，实际只有一个账号证据。排除完全空的作者查询后，取到第 4 件 109452397 → 1101073，Y 46854 建联。
- **431 初样漏查**。102546196 与 1037229 摘要相同但帖子的 source 为空。禁用上传的重放中前三件均无来源命中，原版未继续。修后按 PID 查到第 5、7 件 106876937 → 1179682、107750266 → 1086494，Y 44556 建联。该候选在实机第 14 位另有 retry，未推断当时搜图一定未命中。历史 102546196 只保留为旧线索。
- **2 位仍待核**。296 的 110433195、118094978 都返回 P 404，后者的 Y 帖 1167755 标签 emduck 查询也为空。340 的 124018359 返回 P 404，另一作品 123022555 可查到 14841474，但无法证明原回链作品的作者。两人主页用户接口成功，内存中可独立绑定 P，Y 保持 pending。404 只说明本次公开读取未能核实。

## 修复和证据

依据 GM_F01.json 的 GM-003、GM-004、GM-074（539、540、548），联查 1098 的 P 发现路径。主测试文件为 tests/integration/identity/1098-yande-corroboration.test.mjs。

- [选择] src/server/identity/startup-discovery.js:53、68、86、277–293 记录已核实主页所属的 Y UID，仅在完整阶段单件不足时复用同轮 P 作者查询。P 已绑定也能核实本条外链，不重开 P 仲裁。src/server/identity/startup-arbitration.js:55–63、125 在事务内要求唯一 P 绑定与当轮作者相同，并沿用唯一强作者、人工状态、归属、账号占用和多账号规则。使用 cross_link，避免将外站地址标为 Y 账号自身主页。替代方案“只凭主页或同名绑定”无法拦住错链。“matching”“bound”覆盖正向，“wrong owner”“missing work”“other record”“conflict”“no homepage”“denied P”覆盖否定路径。
- [选择] src/server/identity/cross-source-evidence.js:83、98 在形成证据对之前排除明确空列表且零账号的命中，保留部分解析、冲突和重试语义。只对已有 Y 待办放开零初始命中的扩样，沿用按需核实额外文件字节、足量停止和上传范围。全库无条件扩查会放大请求。“empty listing”“no initial hit”分别覆盖两类早停。
- 产品改动前执行 node --test tests/integration/identity/1098-yande-corroboration.test.mjs，9 tests / 5 pass / 4 fail，以上四个正例均为 actual pending、expected confirmed。修后 9/9，再增人工否认对照后 10/10。
- 最终相关测试 48 文件，257 tests / 257 pass / 0 fail / 0 skipped，EXIT=0，34838 ms。未跑全仓无关用例。可复跑命令如下。

~~~powershell
$tests = @(Get-ChildItem tests -Recurse -File -Filter '*.test.mjs' | Where-Object {
  $_.FullName -match '\\identity\\' -or $_.Name -match '^(1098|539|540|548)-'
} | ForEach-Object FullName)
node --test --test-concurrency=4 @tests
~~~

改前改后运行 AGENTS.md §6 需求包校验及以下命令，结果一致。

~~~text
python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip   PASS_PACKAGE_CHECKS_ONLY
node tools/verify-batch-plan.mjs       PASS V1–V7
node tools/verify-schedule.mjs         PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B02  PASS BATCH-TABLE B02
node tools/verify-batch-table.mjs B03  PASS BATCH-TABLE B03
node tools/verify-batch-table.mjs B04  PASS BATCH-TABLE B04
node tools/verify-readers.mjs          PASS ZERO-READER keys=2166
~~~

按钩子代码扩展名扫描 src、tests，CODE_COUNT=0。三个产品文件按 cross-source-evidence、startup-arbitration、startup-discovery 顺序为 7013、7617、14196 B，测试 5156 B。git diff --check -- src tests 无输出。node tools/export-contract.mjs --seqs 1098 --out 采用临时目录唯一 JSON，输出 SNAPSHOT modules=528 seq=382/1 missing=0 state=33。未改账目或历史证据。

## 第 2–5 项自证

2. 模块化。跨站采样只决定哪些回链可供仲裁，发现层只组织当轮来源与作者核实，仲裁层只裁决是否绑定并保存依据。未增加深引用、公开接口、继承或模块可变状态。主页映射属于单次调用，随该轮释放。
3. 单一实现。继续使用 pixivClues、既有用户与作品接口、independentWorkCount、reconcileSource 和 autoAssociate。没有第二条写库路径、事后迁移或生产修补。
4. 实际需求。三个修改点各有真实候选与改前失败用例。只有明确空查询才排除，作品 404、作者不符、已否认、无外链均有反例，未预设猜测性回退。
5. 修改空间。外链归属由读取记录提供，账号归属由事务现查，作品数继续在跨站模块统一计算。没有候选编号特判、标签白名单或重复 URL 解析。
