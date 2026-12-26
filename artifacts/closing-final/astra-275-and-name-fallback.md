# 候选 275 启动复核与历史画师列表名

2026-12-13，基线 b1eb4689865732ec3e06a3c3b3742cd2e7971966，Node v24.21.0。涉及 1098、25、562，复用 541 名称顺序。只改两个产品文件、两个测试文件及本报告。未重启或写入生产，未提交。

## 现场与证据边界

用 node:sqlite 的 DatabaseSync('.data/r275.db', {readOnly:true}) 加 PRAGMA query_only=ON 和读事务，调用现有仓库读接口。图库 D:\1an 只读文件。netstat -ano 显示 127.0.0.1:3001 由 PID 48172 监听，Get-Process 显示启动于 18:24:35，晚于原 startup-discovery.js 和 cross-source-evidence.js 的修改时间。启动R275.bat 从 src/server/main.js 启动，标准输出继承控制台。CIM 查询被拒，未取得历史控制台、进程内代码指纹或每次重启的阶段记录。下文区分现场查询、按代码重建和隔离实验，不能证明历次重启逐次停在哪个请求。

```sql
SELECT * FROM binding_candidate WHERE artist_id=25;
SELECT id,artist_id,platform,account_uid,display_name,status FROM account
 WHERE artist_id IN (25,919) OR (platform='Y' AND account_uid='52128');
SELECT * FROM artist_name WHERE artist_id IN (25,919);
SELECT id,rel_path,present,content_key FROM local_file WHERE artist_id=25 ORDER BY id;
```

- 275 / artist_id 25 / Y 52128 / again_(depr4447) / pending。evidence 只有 catalog_tag again_(depr4447) 和 local_work_candidate P 133614452 → https://yande.re/post/show/1240297。标准名 AgAin。#25 无任何绑定，52128 也未被别处绑定。hasBindingRemoval(25,'Y') 为 false。
- 现场 24351 个在场文件，#25 有 13 件，按 PID 合并 120757783 的三个分页后有 11 件。按 listFiles 的 ID 顺序取各 PID 首件，用 contentKeyOfFile 逐件核对，11/11 与库一致。artistIdsForWork 对 P 133614452、120319408、122800199 均仅返回 25，Y 1240297、1190365、1196685 均为空集。
- #919 只有账号 527，Y 41950 / sarena / active。artist_name 1306 是 alias，未证伪，无 current。currentSourceNames 返回 y=sarena，ywiki/d/p 均为空。

## 1098 / 25 为何重启仍 pending

1. wiring/startup-jobs.js:41–49 索引后调用 directArtists。用生产库 pendingArtistIds、listArtistCandidates、listFiles 重建，78 位画师中 #25 排第 2，前一位 #541。startup-samples.js:19–46 识别纯 P 目录的 Y 待办。P 本站初样两件，Y 回链初样三件，依次为 133614452、111602800、117403641。startup-discovery.js:144 跳过 P 本站请求，:190 仍进 Y 回链。
2. 修改前 cross-source-evidence.js 的 directOnly 分支令 remaining 为空。前三件仅一件来源命中，startup-arbitration.js:124–128 在优先阶段既无法确认，也不会把不足的证据重新排队。完整阶段需串行跑完优先队列并在 startup-discovery.js:224 等 indexed.ready 成功。此前重启就会再从头取这三件。旧 1098 用例直接给 direct=[]、ready=true，只覆盖完整阶段。未发现 P 绑定、重复内容、目标占用、人工解绑或证据合并导致本例失败。
3. 只读回放使用 directArtists 对 #25 核实样本，传 indexed={direct,ready:Promise.resolve(false)} 至 discoverPendingArtists。用 createPlatformClientFactory 和实际 Y 出口查询，searchYandeImages 返回空数组以免上传原图，事务回调只读，在 addAccount 入口记录参数并抛 READ_ONLY_STOP，不调用真实写方法。该回放隔离了队首等待、IQDB 和完整扫描。
   - 改前 source:*133614452* → 1240297，fetchPostTags 和 fetchArtist 成功，后两件空。输出 startup identity position=1/1 changed=false retry=false。
   - 改后第 4 件 119199821 为空，第 5 件 120319408 → 1190365。输出 STOP BEFORE WRITE，artistId=25、platform=Y、accountUid=52128、origin=auto，两条 local_work_author 分别为 133614452 → 1240297、120319408 → 1190365。另查第 8 件 122800199 → 1196685，来源 https://www.pixiv.net/en/artworks/122800199 也成立。真实回放到第 5 件已够，不需等第 8 件。
4. [选择] cross-source-evidence.js:67–101 两阶段共用按 PID 增补的循环。初样有命中、无重试且独立证据不足才继续。额外 PID 只查来源，优先阶段命中后以 readLocalImage 和 contentKeyOfBytes 核实文件，变更或读失败则停下交给完整扫描。相比固定扩成八件，这能按实际命中提前结束，不增加搜图上传或 P 本站请求。稀疏目录可能增加优先阶段的 Y 来源请求，来源限流和重试规则不变。仍由原仲裁统一核对归属、作者、独立性和人工决定。自动绑定时完整证据写入账号 bindingEvidence，原候选状态改为 confirmed，不要求改写候选历史证据。

## 562 / 541 历史画师名称

[选择] artist-panel/query.js:27–35、97 仅在列表标准名为空时取有效 YWiki 来源名及已绑定账号非空 display_name，复用 identity/names.js:12 的 resolveStandardName 和默认顺序 YWiki > Y > D > P。同站按 listAccounts 的账号 ID 升序取首个非空值。YWiki 是名称来源。保留 repository.currentName 的空值语义，以免影响 initializeStandardName、改名和自动关联。没有来源时仍为 null。只读运行 listArtistPanel(repo,{q:'sarena'}) 投影 [artistId,name,repo.currentName(artistId)] 得 [919,'sarena',null]。未改库或在生产浏览器中验证新界面。

## 红绿与门禁

```powershell
node --test tests/integration/identity/1098-again-backlinks.test.mjs tests/integration/artist-panel/562-historical-name.test.mjs
```

- 先加测试，原实现 4 项 1 过 3 失败。1098 full 通过，priority 与 replaced 均未请求第八件，562 得 null 而期望 pixiv。修改后 4/4，priority 输出 changed=true retry=false。测试使用本地 HTTP 站和临时库，核实 confirmed、两条升级证据、停止位置、搜图范围和零 P 请求。替换文件时仍 pending。562 逐级检查无名、P、D、Y、Wiki 和明确标准名优先，读取不生成 current。
- NO_PROXY=* 仅用于测试进程。node --test --test-concurrency=4 tests/integration/identity/*.test.* tests/integration/artist-panel/*.test.* 实得 236 tests / 236 pass / 0 fail。
- 改前改后均运行 python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip，PASS_PACKAGE_CHECKS_ONLY。node tools/verify-batch-plan.mjs、verify-schedule.mjs、verify-batch-table.mjs B03、verify-readers.mjs 分别为 PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B03、PASS ZERO-READER keys=2165。
- 按 pre-commit 代码扩展名扫描 src、tests，CODE_COUNT=0。无扩展名过滤时已有 101 PNG 和 2 JSON 超限。git diff --check -- src tests 无输出。node tools/export-contract.mjs --seqs 25,562,1098 --out "$env:TEMP/r275-275-$PID.json" 得 modules=528 missing=0 state=33。
- 全仓首跑 node --test --test-concurrency=4 继承 HTTP_PROXY / HTTPS_PROXY，3382 项，3352 通过、29 失败、1 跳过，含 831、835、946、1066 等网络模拟失败。seq 80 npm 测试清理等待时，以临时目录 D:\tmp\r275-jxl-npm-pRG99j、14144 端口和 /api/health 的 db_corrupt、backupDir 核实后，仅结束该测试的恢复服务 PID 21164，首跑完成。
- $env:NO_PROXY='*'; node --test --test-concurrency=6 --test-skip-pattern='80 npm start' 排除上述首跑已执行的 npm 子进程用例，3381 项，3379 通过、1 失败、1 跳过。唯一失败 node --test tests/unit/b11/1080-no-title-sync.test.mjs 单跑复现。第 34 行扫整个适配器目录的 title 单词。git grep -n -w title HEAD -- src/server/platform/adapters 仅命中 yandere.js:207 的 Wiki 重定向参数 target.searchParams.get('title')，与作品标题同步无关。该测试与适配器目录相对 HEAD 无差异，本次未改。全仓未全绿，不作批次收口结论。
- 最后只读复查，275 仍 pending，#25 账号 0，#919 current 仍 null。服务需加载新代码才能使用修复，真实自动建联仍取决于当轮站点响应、文件和归属核验。

## 第 2—5 项自证

2. 模块化。跨站证据只在 cross-source-evidence.js 处理，沿用注入的读图函数和图库导出的内容摘要接口。列表投影仅由 query.js 内部 panelName 消费，调用现有名称解析接口。无新增继承、全局状态、公开面。两产品文件分别 6183、7360 B，两测试 3239、1008 B。
3. 禁止补丁套补丁。移除优先阶段截断，复用唯一回链循环和仲裁，不为 275 特判。列表读取复用标准名优先序，无历史回填、迁移或覆写。
4. 不为不存在的情形加判定。仅优先阶段的额外命中尚未经完整扫描，替换文件测试证明需核实字节。仅缺标准名时读取回退来源，919 现场和 562 测试覆盖。无来源仍返回 null。
5. 修改空间。未复制作品独立性、账号归属、状态转换或平台排序规则。取样策略仍由 startup-samples 管理，名称顺序仍取自 resolveStandardName。两处改动均无数据库、前端协议或配置变更。
