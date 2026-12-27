# Emil 与零绑定画师的启动发现排查

2026-12-14，北京时间。初查 HEAD `5a0944a`，核验期间其他工作提交至 `80a384e`（画师按钮排序）。本次只改启动发现、对应测试及本报告。没有重启服务、触发生产扫描、调用写接口、上传图片或修改生产数据库。

## 现场结论

Emil #604 的四个不同 Pixiv 作品均返回作者 8385649。原流程能处理这些证据，但将没有候选的纯 P 目录排在大量跨站核验之后，连已有的两件一致署名也要等本人的 Y 反查、搜图和目录补查结束才提交。受控阻塞可复现，解除阻塞后旧代码能绑定。改后在图库校验通过时独立核对这类目录的 P 初样，仍由原仲裁事务决定绑定。

现场没有保存逐人启动进度。可以确认排队位置、请求依赖、作者和归属，无法断言进程此刻停在哪一件作品，或历史上从未出现端口短缺。零绑定计数也不能直接当作可自动绑定人数。

## 实机证据与复查入口

- 09:12 左右，`Get-Process node` 得 27092、48120、51076。`netstat -ano` 确认 51076 自 08:49:23 启动，监听 127.0.0.1:3001，后续仍见该进程连接 8377 和 7915。CIM 命令行查询被拒，未取到启动控制台。日志表按 `message LIKE '%startup identity%'` 查得 0 行。
- 对该地址只发 GET。`/api/health` 200，`{"status":"ok"}`。`/api/artists` 404，实际列表 `/api/artist-panel` 200，#604 名称 Emil，曾用名 osdosdosd，selected=true，pending_identity，accounts、tasks、otherSources 均为空。`/api/notifications` 200，runId 为 75e7eafe-770e-46ad-a99e-bb2669cc0fcb，A04 64 张、B04 24 张，未见 Emil 或 no_port。
- 生产连接用 Python `sqlite3.connect('file:.data/r275.db?mode=ro',uri=True)` 或 Node `new DatabaseSync('.data/r275.db',{readOnly:true})`，均设 `PRAGMA query_only=ON`，Node 显式 BEGIN 读含 WAL 的快照。使用仓储读方法，未打开生产写连接。以下为主要复查 SQL。

```sql
SELECT * FROM artist_name WHERE lower(name)='emil';
SELECT * FROM artist WHERE id=604;
SELECT * FROM account WHERE artist_id=604 OR (platform='P' AND account_uid='8385649');
SELECT * FROM binding_candidate WHERE artist_id=604;
SELECT count(*),count(DISTINCT content_key),count(version_id)
FROM local_file WHERE artist_id=604 AND present;
SELECT count(*) FROM work_attribution WHERE main_artist_id=604;
SELECT count(*) FROM artist WHERE NOT EXISTS (SELECT 1 FROM account WHERE artist_id=artist.id);
SELECT kind,port,outcome,count(*),max(ts) FROM port_observation
WHERE datetime(ts/1000,'unixepoch','+8 hours') >= '2026-12-14 08:49:23' GROUP BY 1,2,3;
SELECT count(*) FROM identity_event WHERE kind='binding_auto' AND at>='2026-12-14T00:49:23';
```

结果依次为名称行 1174 指向 #604、pending_identity、账号 0、候选 0、45/45/0、归属 0、零绑定 124。#604 无 P 人工解绑记录。按 `localWorks` 解析 41 个不同 P PID，逐件 `artistIdsForWork` 均仅归本画师。用 `contentKeyOfBytes` 读取真实文件，45/45 与库中哈希一致。对 41 个 PID 逐个查 `work_source.source_pid=? OR origin_url LIKE '%<PID>%'`，命中 0。用 Y 客户端经 8377 查首两件的 `source:*<PID>*`，均 ok、空列表。没有用文件名或空回链推定作者。

09:13 的端口快照中 7911 至 7918 各有两次 exit-check ok，7911 request 564 次 ok、1 次 network_error，8377 和 7907 分别 13、7 次 ok。`.data/platform-facts.jsonl` 有 refresh_round_completed completed=564 pending=0。该轮查新不能证明身份发现已走完。09:21 前后复查，本进程启动以来 binding_auto 仍为 0。观察表不含首两件 PID，未见能把 no_eligible_port 归到 #604 的证据。独立无登录请求直连 P 返回 connection，经项目客户端显式使用 7911 成功，不能由直连失败推定生产端口不可用。

## 排队与样本复核

按 `identityRepo.listArtists()` 的 ID 顺序，以 `pendingArtistIds()`、`directArtists()`、`localWorks(listFiles(id),{pending})` 和 `artistRecords()` 重建。918 人有账号 794 人，无账号 124 人。后者含无可解析作品 35、纯 P 86、纯 Y 2、纯 D 1。纯 P 中 81 人有两种以上非空作品哈希。48 人有 pending，优先复核 14 人。原完整队列按待办、零绑定混合目录、其他排序，Emil 在 883 人中第 580，前面有 4 位零绑定且有 P 作品的画师。前面未绑 P 的目录合计 405 件 Y 作品，读取缓存、失败和当轮状态均会影响实际请求数。

09:18 同口径重建新队列，排除待办并要求纯 P 至少两件初样，共 80 人，Emil 第 3。该数字表示可优先核验，最终仍看独立作品、作者、归属和人工决定。大批 P 请求仍用原 1800 ms 最小间隔，未降低限速。

|生产画师|首两件 PID|两次 fetchIllust 均 ok 的 UID|隔离库绑定|
|---|---|---|---|
|590|111552175、112759300|80343425|auto|
|601|101503962、101827157|83185949|auto|
|604|100055057、101222743|8385649|auto|
|605|107707015、107707284|27890795|auto|

另核 #604 的 103622603、105340458，均为 8385649 Emil。表内 8 件各有唯一目录归属，四个 UID 在生产均未被占用。通过 `createPlatformClientFactory(db)('P').fetchIllust` 每次间隔 1800 ms 读取公开作品。将首两件真实文件字节及本次返回的 id、userId、userName 交给 `_startup-source-discovery-fixture.mjs` 的临时图库和回环站点，Y/D 补查为空，不向外上传图像。实测 `read-only work verification, isolated arbitration` 1 pass，四次 phase=P changed=true，完整阶段四次 changed=false，四条 auto 各保留两件作品。生产 #604 仍为 0。

## 修复与测试

- 对应 seq 539，GM-003，原件 `02_现行规则原件_已修正/GM_F01.json`。原 `startup-samples.js` 的 directArtists 只接已有非 P 待办，`startup-discovery.js` 先串行等该队列，再串行处理完整队列。纯 P 还在 collectBatches 中等待 yandeBacklinks，最后才 reconcile。失败重试仍须等整轮结束。旧代码没有漏掉 Emil 的文件。
- [选择] `src/server/identity/startup-discovery.js:254–289` 在图库通过后让纯 P 零账号、无待办目录与原 Y/D 复核各自顺序执行。单纯改排序仍会等待阻塞中的 Y 待办和本人的搜图。保留整轮 batchCount、作品缓存、暂停和退避。完整队列先待办、再零绑定、再已有账号，指定单画师的发现不扩展到其他目录。
- `:191,221,310–311,363–372` 初样不做跨站请求，不靠单一线索提前确认。复用 `startup-arbitration.js:114–131` 的独立作品门槛、人工决定和唯一归属检查。初样不排弱候选，完整阶段仍处理跨站、冲突及其他 UID，首次抓取沿用同一登记与释放机制。新增日志带 artist、phase、changed 和 retry。
- `node --test tests/integration/identity/539-startup-unbound.test.mjs` 前两例修前 0 pass / 2 fail。第 14 行首次 Y 查询时实际 []，预期 ['8385649']。第 33 行挂起其他 Y 待办，3 秒内未收到绑定事件。修后两例通过，且仅取两次 P、首次抓取一次。第 60、69 行补核扫描未通过、重复字节、不同作者、共享 PID 均不提前绑定。最终 6 pass / 0 fail。

## 验证结果与边界

Node v24.21.0。改前改后需求包核查均为 PASS_PACKAGE_CHECKS_ONLY。前后执行下列校验，结果一致。

|命令|实测|
|---|---|
|`node tools/verify-batch-plan.mjs`|PASS V1–V7|
|`node tools/verify-schedule.mjs`|PASS SCHEDULE（55 项 / 1120 条 / 后发 19）|
|`node tools/verify-batch-table.mjs B03`|PASS BATCH-TABLE B03，额外 B02、B05 均 PASS|
|`node tools/verify-readers.mjs`|PASS ZERO-READER keys=2210|
|按项目规定后缀递归统计 src、tests 大于 20000 B 的代码|CODE_COUNT=0|
|`node --test --test-concurrency=3 tests/integration/identity/*.test.*`|279 tests / 279 pass / 0 fail / 0 skipped，exit 0|
|`node tools/export-contract.mjs --out <临时文件> --seqs 539`|537 modules，missing=0，seqTests[539] 命中新文件。启动发现仅导出 discoverPendingIdentities，4 条既有 import，stateHolders=[]。快照摘录于此，临时文件已清理。|

全仓未全绿。首次 `node --test --test-concurrency=4` 为 3490 tests / 3460 pass / 29 fail / 1 skipped，运行时新增了四个反例。环境 HTTP_PROXY、HTTPS_PROXY 使模拟请求未命中，831 单例有代理失败、清除后通过。随后仅在测试子进程的 PowerShell 中执行 `$env:HTTP_PROXY=$null; $env:HTTPS_PROXY=$null; node --test --test-concurrency=5`，3494 tests / 3491 pass / 2 fail / 1 skipped，exit 1。两轮 Windows JXL 测试的清理钩子都在等临时恢复服务退出，已核对临时损坏库内容、创建时间、PID 和 db_corrupt 响应后，代为清理本次测试服务 14092、4647。未停止生产进程。

- `tests/integration/backup/773-corrupt-recovery-mode.test.js:76` 报 fetch failed / bad port。以 `node --test` 单跑该文件 5/5 通过。
- `tests/integration/waterfall/683-artist-of-crawl-work.test.js:104–109` 预期导出未列 artistRoundWorks，单跑 6/7。实际定义在 `src/server/crawl/round-read-repository.js:8`，消费方 `artist-results.js:53`。与接手提交 5a0944a 比较，抓取目录和该测试无差异。未修改这两项范围外的代码或断言。

09:24:31 复查 3001 仍由 51076 监听，health ok，#604 pending_identity、0 账号、0 候选。新代码需在后续正常启动时生效。本次没有部署、提交或推送，不把隔离结果计作生产绑定或独立审核通过。

## 第 2—5 项自证

2. 模块化。改动集中在启动发现的队列和阶段衔接。移除启动发现，唯一导出及这些阶段同时失效。调用方仍为 wiring/startup-identity.js，使用既有仓储、取样和仲裁接口，无新增深引用、继承或模块可变状态。启动文件 17282 B，测试 3541 B。
3. 单一实现。两路复用 runRound、reconcile、reconcileSource、autoAssociate。提前核验只允许既有独立作品条件成立时写入，未添加补库脚本、覆盖链或针对 Emil 的特例。
4. 判定有实际调用。图库未就绪、Y 待办阻塞、不同作者、重复字节、共享 PID 均有用例。没有新增公共接口或对外回退。定向发现沿原入口运行。
5. 修改空间。样本量沿用 WORKS_PER_SOURCE，限速由原平台层维护，独立性和归属由原仲裁维护。新阶段复用同轮缓存及首次抓取登记，变更调度无需改数据库、UI、平台客户端或账号写入规则。
