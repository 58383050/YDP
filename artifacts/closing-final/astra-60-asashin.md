# #60 asashin_(asn) 的 Pixiv 自动建联

2026-12-14 00:25–00:31（北京时间）。起始 HEAD 45a92e4，复核时 7cc3985，两版本之间本次涉及的 identity 目录无提交差异。未部署、未重启、未调用写接口、未修改生产库。

## 结论

生产候选 #440 只有 P 100140480 一条作者线索。两条指定的 Y 作品分别回指 P 91225371、108374122，均非本地文件，库中也没有这两个 PID 的 P 作者记录。不能把三条链接直接算成同一 UID 的三件已核实作品。

已复现并修复首次发现漏查。原 startup-discovery.js:129–131 在没有既有待办、没有多个作者时直接结束补样。初样的第二个 PID 即使没查到作者也占了名额。其余三件不会被查询，无法凑齐同 UID 的两件独立证据。非重试性失败也不会自动产生下一轮。这条路径能产生现场所见的单条候选。

**证据边界**　已有 P 待办在完整发现阶段原本就会遍历剩余作品。首次漏查不能单独解释后续某次完整复核仍未成功。没有逐 PID 的历史回包，不能断言 110927410 当时返回 404，也无法证明其余 PID 当时都能核实为 29432311。未将网络异常、账号暂停或单次未完成的任务认定为该 PID 的失败原因。当前修复解决可复现的取样缺陷，未证明生产账号已经满足两件同 UID 的条件或已完成绑定。

## 现场取证

- netstat -ano -p tcp 初查 127.0.0.1:3001 LISTENING PID 49620，GET /api/health 返回 {"status":"ok"}。期间监听者变为 node PID 48244，启动时间 00:26:41。Win32_Process 查询被拒绝，不能由进程号推断加载版本。GET /api/notifications/binding-candidates/440 两次返回 artistId=60、P 29432311、あさぴ、status=pending，仅 local_work_candidate P 100140480，与库一致。
- Node DatabaseSync('.data/r275.db',{readOnly:true}) 加 PRAGMA query_only=ON，读取实时 WAL。artist_folder 为 asashin_(asn)。account #941 Y 54482 和 #942 D 203516 均 active / auto，identity_event #2282、#2283 于 00:24:49 记 binding_auto。没有 P 账号占用 29432311，没有 #60 的其他候选或拒绝行。00:30:31 复查 #440 仍 pending，crawl_task #776 full_history queued。Y 54482 的 platform-facts.jsonl 补捞记录 total=8，不等于八条 P 作者证明。
- local_file 按 id 排序，6 张均 present=owned=1，version_id 为空。Get-FileHash -Algorithm MD5 实读 D:\1an\asashin_(asn)\old 六张 JPG，全部匹配 content_key。按 PID 检索 present 文件，这五个 PID 均只在 #60。work_version 按 content_key 联查如下。页码不同的 110927410 只占一个作品号。

|本地 P 文件|MD5|同哈希 Y / D 作品号|
|---|---|---|
|100140480 p0|95b65f2142fdb636625f6f6b640d1bd0|D 5552301|
|110927410 p0|87c70f0a2c07cea475b5f0df0e925e74|D 6598677|
|110927410 p1|6d29d6fd6aa72cf305895776601673a3|D 6598681|
|114173969 p0|f504b77673695be75397c5a56cc53322|D 6974243|
|114418055 p0|3f9cc758722a277e54a15bc51b0adbdb|Y 1140673 / D 7004873|
|123587519 p0|b7cb51235afc938d02ca9f85a699f31b|Y 1201427 / D 8326161|

- work_source 联 work_meta、work_version。Y 815820（work_id 57582）为 68c9d6e8355091520f6904dd0b9791fb，来源 pximg 91225371_p0.jpg。Y 1091389（57580）为 cffce3daceb591afc08bc817b0fc1e0f，来源 pximg 108374122_p1.jpg。两者 artist 标签均仅 asashin_(asn)，哈希均不在本地六张内。D 5552301 回指 100140480_p0.jpg。#941 和 #942 的绑定证据实际使用本地 P 123587519、114418055 各自匹配的站点作品。跨站匹配能证明图片对应关系，P 作者仍由 input-resolve.js:164–182 的 fetchIllust 返回值核实。
- 7911 的 port_observation 有 network_error 和成功请求，#2038 为 00:26:13 的 unknown error。detail_json 对 100140480、110927410 命中 0 行，log_entry 也没有对应失败详情。当前环境直接读取 Pixiv 公开接口失败（Node EACCES，curl Schannel SEC_E_NO_CREDENTIALS）。没有使用生产凭证或触发线上识别。

## 修改与运行证据

依据 02/GM_F01.json GM-003、004、074、130，沿用强证据自动关联、弱证据待确认及同平台多账号规则。seq 25、1098 覆盖启动识别。未改终局勾选表。

[选择] 在现有完整发现的补样入口继续核验剩余本地 P 作品，达到初样目标即停，避免所有首次发现无条件扫完整个目录。出现多 UID 或已有待办仍全查。未采用按 Y 标签反推 P 作者的方案，标签不能证明 Pixiv UID。

- src/server/identity/startup-samples.js:5、26–42 共享初样数，保持按 PID 去重。startup-discovery.js:120–157、321 汇集作者，按成功、单作者、非重试的独立内容键补样，保持直接作品在前、回链在后。仍经 startup-arbitration.js:114–132 复核独立性、归属、人工决定和账号占用。
- 先加 tests/integration/identity/25-independent-pending.test.mjs:9 的 #60 双例。隔离临时库和本地 HTTP 站点使用实际 PID 形状、合成文件与模拟响应，110927410、114173969 设为 404。node --test --test-name-pattern='#60' tests/integration/identity/25-independent-pending.test.mjs 红态 tests 2 / pass 0 / fail 2。正例账号为 undefined，反例请求只有 100140480、110927410。
- 修复后该文件 8/8。正例同轮核实 100140480 和 114418055，自动绑定 29432311，未再请求 123587519。反例补完五个 PID，成功作品内容相同，仍 pending。原有 P/Y/D 待办、重试及跨站用例同时通过。
- node --test --test-concurrency=3 "tests/integration/identity/*.test.*" "tests/unit/identity/*.test.*" 实测 tests 285 / pass 285 / fail 0 / skipped 0。本次为身份域回归，未跑全仓测试。
- 前后均运行核查R275.py --zip _intake/R275_D018_package.zip 得 PASS_PACKAGE_CHECKS_ONLY，node tools/verify-batch-plan.mjs 得 PASS V1–V7，verify-schedule.mjs 得 PASS SCHEDULE（55 项 / 1120 条 / 后发 19），verify-batch-table.mjs B03 得 PASS BATCH-TABLE B03，verify-readers.mjs 得 PASS ZERO-READER keys=2190。
- src、tests 按钩子代码扩展名统计 >20000 B，CODE_COUNT=0。全类型扫描另有 101 张 PNG 和 2 个 JSON 超限。改动的 discovery、samples、测试分别为 16086、3567、6816 B。git diff --check 通过。node tools/export-contract.mjs --seqs 25,1098 --out 临时路径 得 modules=534 seq=386/2 missing=0 state=33，两模块无新增状态持有者，临时快照核对后清理。

## 第 2–5 项自证

2. 模块化。样本模块持有取样数量，发现模块只组织查证和顺序，仲裁仍负责是否绑定。新增集合限单个批次，未引入继承、全局可变状态、跨模块内部字段或 UI 依赖。
3. 无补丁链。直接修改既有补样入口，复用当轮 lookup、仲裁和写入路径，无迁移、强绑或额外重扫任务。
4. 无空判定。共享常量有实际消费方。正反用例分别覆盖有效补样和重复内容耗尽，失败响应不充当作者证据。
5. 修改空间。首次取样与补样共用 WORKS_PER_SOURCE，UID 汇集复用 collectAuthors。生产逻辑没有写死画师、作品号、名称或站点回链特例。
