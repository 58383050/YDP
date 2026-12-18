# 候选 275 实机排查与修复

2026-12-13，上海时间。基线 18f0901454fceb360301c5db57193747f501593c，Node v24.21.0。涉及 seq 1098、25。未重启服务，未对生产库执行写操作，未提交。

## 现场结论

运行中的启动发现确实执行了。队列第 2 位的 Y 请求超时，本轮没有改变绑定，程序继续处理其他画师。第 2 位对应 #25 的判断来自队列重建和前后成功记录。控制台未打印画师 ID 和请求 URL，不能从该行断定具体哪次 HTTP 请求超时。连接故障、作品和作者查询超时均有独立回归用例。

### 进程和接口

18:45:48 起用 Get-Process node、netstat -ano 核查。CIM 被拒后用 Windows 进程命令行查询取得以下参数。PID 45596 于 18:44:04 启动，监听 127.0.0.1:3001，命令为 "C:\Program Files\nodejs\node.exe" src\server\main.js。同期 PID 49040 为 node.exe -e 读取本仓启动R275.bat 的 launcher_js。另一个 Node PID 27092 启动于 12 月 9 日，未监听 3001。上次修改的 cross-source-evidence.js 当时的文件时间为 18:33:11，早于本次启动。

对 http://127.0.0.1:3001 直接 GET。/api/health 返回 {"status":"ok"}。/api/notifications 返回 200，runId 679c6d3b-3788-4853-a562-874fc77fcfe1，A04:275 的 preview 为 #25 AgAin / Y 52128 / again_(depr4447)。/api/artists 和 /api/dashboard 均为 404 not_found。实际 /api/artist-panel 返回 200，#25 为 pending_identity，accounts 和 tasks 均为空。/api/library/status 返回 200，图库 D:\1an。

### 控制台和生产库交叉核对

通过 AttachConsole(45596) 和 ReadConsoleOutputCharacter 读取现有控制台，未发送输入。18:46 至 18:47:56 的关键输出如下。

~~~text
library startup scan checking presence 24351
library startup scan verifying pending samples 78
startup identity discovery started pending=78
library startup scan remaining originals 24120
startup identity position=1/78 changed=true retry=false
startup identity request failed source=Y outcome=timeout
startup identity position=2/78 changed=false retry=true
startup identity position=3/78 changed=true retry=false
startup identity position=4/78 changed=true retry=false
~~~

18:52:12 同 PID、同 runId，仍返回 A04:275，库中仍 pending。控制台已有 library startup scan completed 24352 和 position=12/78。全盘核查已完成，优先队列仍在推进。没有看到 migration skipped 或 discovery failed。

使用 node:sqlite 的 new DatabaseSync('.data/r275.db',{readOnly:true})，执行 PRAGMA query_only=ON 和 BEGIN，在读事务内查询。各时间点分别打开连接。

~~~sql
SELECT * FROM binding_candidate WHERE id=275;
SELECT id,artist_id,platform,account_uid FROM account WHERE artist_id=25 OR account_uid='52128';
SELECT id,rel_path FROM local_file WHERE artist_id=25 ORDER BY id;
SELECT * FROM identity_event ORDER BY id DESC LIMIT 2;
SELECT id,artist_id,account_uid FROM account WHERE id BETWEEN 562 AND 568;
SELECT * FROM log_entry ORDER BY id DESC LIMIT 2;
~~~

275 只有 catalog_tag 和一条 local_work_candidate，P 133614452 → Y 1240297。账号查询为空。文件 476–488 共 13 件，120757783 三分页合并后 11 个 PID。log_entry 最近为旧的备份错误，启动超时见控制台。18:45:14.036 的 identity_event 569 为 binding_auto / account:562，账号 562 属 #541，候选 363 confirmed。18:47:21 以 createIdentityRepository、createLibraryRepository 和 directArtists 对剩余 77 位重建，前六位为 25、40、57、84、97、103。此后新增账号 563–567 恰为 40、57、84、97、103。结合第 1 位成功、第 2 位未改、第 3 位起成功，定位 #25。

## 根因与修复

优先阶段抽取 133614452、111602800、117403641。原 yandeBacklinks 在任一请求标记 retry 时停止扩样。即使只缺一次有效响应，也不会查到第 5 件。没有来源命中的初样还会先走 IQDB 和命中核验，增加串行等待。startup-discovery.js:221–300 只将完整阶段的失败加入 deferred，优先阶段要等整队结束才有下一次机会，失败的作品查询还可能被同轮 requested 复用。原进程并未承诺立刻单独重试第 2 位。

- [选择] src/server/wiring/startup-identity.js:21、76、115 在 Y 来源、作品和作者请求进入失败缓存前，对 isLineFault 识别的故障在原出口重读一次。重读前检查画师生命周期。比整位重跑少请求，不改变 429、授权、持续失败的退避路径。
- [选择] src/server/identity/cross-source-evidence.js:73–134 在优先阶段已有命中且还有额外 PID 时，先核明确来源，再按需补搜初样。没有首条命中时仍在当前作品完成搜图，避免后一请求限流吞掉当前证据。额外作品仍须验证文件内容，不上传额外作品。完整阶段保持原顺序。未改变原仲裁门槛或人工决定。

## 生产数据只读回放

以 #25 的 directArtists 结果传入 discoverPendingArtists，indexed.ready 设为 false 隔离完整阶段。使用 createPlatformClientFactory 和项目 Y 出口 8377。事务只执行读回调，addAccount 入口记录参数并抛停，SQLite 连接本身也禁止写入。搜图替身只记录请求并返回空，不向外上传本地图片。

改前实际回放首件 5024 ms 返回 connection，接着两件 1685、1443 ms 均为空，输出 position=1/1 changed=false retry=true。该回放复现的是同类线路故障，现场原始记录为 timeout。

改后正常回放在第 5 件到达 STOP 25 52128。最终版本再用 contentKeyOfFile 核对三个初样均相同，首个请求人为返回一次 timeout，其后全部为真实 Y 读取。重读首件 1910 ms 命中 1240297，作品和作者分别耗时 460、409 ms，作者 52128。第 2–4 件均空，第 5 件 1250 ms 命中 1190365，作品核验 473 ms。未调用搜图替身。写入前捕获两条 local_work_author：

- P 133614452 → https://yande.re/post/show/1240297
- P 120319408 → https://yande.re/post/show/1190365

这是仲裁到达写入边界的证据。真实写入和 confirmed 状态由隔离集成测试验证。运行中的 PID 仍使用启动时载入的代码，新代码需下次启动生效。持续线路故障或限流时仍保留待办。

## 测试与门禁

tests/integration/identity/1098-again-backlinks.test.mjs 的 8 个用例覆盖完整、优先、文件替换、connection、timeout、read_failed、持续故障与 429。固定文件顺序后的红态为 5 fail，三个瞬时故障得到 pending 而期望 confirmed，持续故障只请求一次，优先路径仍上传两件。实现后 8/8。扩大回归首次 149/150，25-startup-throughput.test.mjs:82 检出首件搜图被延后。收窄条件后两文件 14/14。

最终执行 node --test --test-concurrency=1 tests/integration/identity/*.test.mjs tests/unit/identity/*.test.mjs tests/integration/notifications/25-candidate-preview.test.mjs，155 tests / 155 pass / 0 fail / 0 skipped，53270.7621 ms，EXIT=0。范围为相关单测和集成测试，未跑全仓。

改动前后运行 AGENTS.md §6 的需求包核查与四校验器，结果均为 PASS_PACKAGE_CHECKS_ONLY、PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B03、PASS ZERO-READER keys=2165。git diff --check -- src tests 无输出。按钩子扩展名扫描 src、tests，CODE_COUNT=0。未过滤扩展名的 103 个超限文件为 101 PNG 和 2 JSON。改动文件依次为 cross-source-evidence.js 6753 B、startup-identity.js 9654 B、1098-again-backlinks.test.mjs 4851 B。

node tools/export-contract.mjs --seqs 25,1098 --out 临时目录唯一文件，SNAPSHOT modules=528 seq=382/2 missing=0 state=33。快照 SHA256 BC77C79B293299A9EF14D0B95185753EF76142E4F74A729002D11DD8172D030D。未改账表或其他报告。

## 第 2–5 项自证

2. 模块化。请求重读归启动网络装配，证据顺序归跨站取证。二者沿用既有接口和依赖方向。只增加局部函数和单次调用数组，无新导出、继承、跨模块内部字段或模块级可变状态。体积见上。
3. 唯一实现。线路判定复用 isLineFault，搜图和来源共享 collect，独立性仍由 independentWorkCount 判定，确认仍由 reconcileSource 执行。无候选特判、补丁链或生产数据修补。
4. 有效调用。readYande 由来源检索及作品、作者读取调用。collect 由正常查证和延后搜图调用。持续故障、限流、文件替换和首件搜图均有实际断言。
5. 修改空间。一次重读策略集中在 readYande，补查顺序集中在 yandeBacklinks。测试复用同一目录与站点夹具，产品未写入画师名、账号或 PID 常量。
