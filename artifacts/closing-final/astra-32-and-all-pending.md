# #32 akipopopopoon 与全平台待办仲裁

2026-12-13 北京时间，工作树基线 f608613b3b673cb5ed0699a1aa396423f287a718。范围为 B03 身份发现、seq 25 / 1098 / 551，涉及 539、540、548、549 的自动写入与人工保护。未重启、未提交、未写生产库。下文 confirmed 仅指隔离测试和内存回放。

## 实机结论

**#32 的两件作品确实独立。旧仲裁把其他请求的重试当成整个平台的否决条件。** 同一 UID 的两件作品已经查到作者，仍要等其余 Y/D 来源及画师页读完。单候选路径还要求整批样本一致，一件无作者结果的失效作品也会拖住两件有效作品。截至 21:25:44，全库有三位达到独立作品门槛，分别是 #32、#38 和 #58。#178 有三条回链但只有一个本地锚点。没有其他可从持久证据确认已满足条件的待办。

### 取证边界

- Get-Process node 与 netstat -ano 查得 PID 47212 于 20:45:42 启动并监听 127.0.0.1:3001。GET /api/health 返回 {"status":"ok"}。GET /api/notifications/binding-candidates/437 于 21:22:59 复核仍返回 artistId=32、artistName=akipopopopoon、platform=P、accountUid=21446974、displayName=檸檬鷄、status=pending，证据与数据库一致。
- 用 Windows ReadConsoleOutputCharacterW 读取该 PID 所在控制台。启动输出含 startup identity discovery started pending=6，优先阶段 position=1/6 至 6/6 均 changed=false，其中 5/6 retry=true。失败摘要有 Y timeout、P http_404、D http_404、P no_eligible_port、P connection。启动数字按画师计，后续新建候选会改变库存。21:12:05 至 21:13:38 有 #28、#33 的 P 自动绑定事件，21:14:46 至 21:17:18 有 #37、#39 的 P 自动绑定事件。后续 #53 亦已落库，发现仍在推进。
- 实查 .data/r275.db（含 WAL），Python file:.data/r275.db?mode=ro 和 Node DatabaseSync readOnly:true，均设 PRAGMA query_only=ON，读事务分时快照。library_config.library_root 为 D:\1an。实际表名为 local_file。未使用 immutable，未发起外站复查、补绑或对运行实例的写请求。
- src/server/wiring/startup-identity.js:49–68 按来源和 outcome 去重记录。控制台没有这两个作品号的逐请求轨迹，log_entry 没有对应的 startup 或 21446974 记录，port_observation 的错误摘要不能映射到该候选。**能定位阻断分支，无法断言具体哪一个 Y 帖子、P 回链或画师页在哪一秒失败。** 404、超时等控制台摘要不能单独当作 #32 的失败明细。

### #32 实物与归属

artist_folder.rel_path=akipopopopoon。account #72 为 Y 53898 active / auto，Y 候选 #10 已 confirmed。没有 P 绑定。65 个 present 文件按来源与作品号去重为 49 P、14 Y。按 local_file.id 排序的前两件 P 正是候选 #437 的全部证据。两行的 present、owned 均为 1，磁盘 MD5 等于 content_key。

|文件行|图库内相对路径|MD5|证据与归属|
|---|---|---|---|
|598|akipopopopoon/133363124 p0 akipopopopoon.jpg|f1208b5501069fc46ad7765bb77b0288|local_work_candidate，P 133363124，仅 #32|
|599|akipopopopoon/144556293 p0 akipopopopoon.jpg|d3b54868c6f8474d23b320c3798871bf|local_work_candidate，P 144556293，仅 #32|

两条 URL 分别为 https://www.pixiv.net/artworks/133363124 和 https://www.pixiv.net/artworks/144556293 。没有其他 P 候选、占用或解绑记录。P 作者由 input-resolve.js 的 resolvePixivWork 从作品记录提取，目录名与作者名不同不构成否决。

## 全量 pending 普查

21:18:43 扫描，21:22:57 重算，21:23:43 复核 ID 集合。首轮 7 位画师、10 条待办。运行实例随后新增 #439，21:25:44 再次全量扫描，最终快照为 8 位画师、11 条待办，P 8 条 / 5 人，Y 3 条 / 3 人，D 0 条。查询入口如下。

~~~sql
SELECT id, artist_id, platform, account_uid, display_name, evidence
FROM binding_candidate WHERE status='pending' ORDER BY id;
SELECT id, artist_id, rel_path, content_key, owned
FROM local_file WHERE present=1 ORDER BY id;
~~~

对每条线索按 parseFileWork 解析本地文件，以来源和作品号取首个在场文件，读实际字节比对 MD5。按 URL 取目标作品号，以 cross-source-evidence.js:139 的 independentWorkCount 合并同内容、同目标及传递重复。另用 libraryRepo.artistIdsForWork 检查本地唯一归属及目标无异主，首轮实测 count=58、bad=0，新增 22 条亦全部符合，MD5 不符 0。逐候选 hasBindingRemoval=false，listAccountsByPlatformUid 长度均为 0。下表“本地”按 P/Y/D 列出目录内不同作品数，“线索”依次为本地作品证据行数、目标作品号数、独立件数。主页和目录标签另计。

|候选|画师|平台 UID / 名称|本地|线索|判读|
|---|---|---|---|---|---|
|296|178|Y 44473 educk|2/0/0|3/3/1|P 110433195 指向 Y 1109705、1109704、1109703，同一锚点|
|340|415|Y 54191 kurochomo|16/0/0|1/1/1|P 124018359 → Y 1203926|
|431|799|Y 44556 tomid|31/0/0|1/1/1|P 102546196 → Y 1037229|
|432|29|P 24048889 Aimeeリア|2/2/0|1/1/1|116044967 加主页，同平台四 UID 竞争|
|433|29|P 50258193 逆流茶会|2/2/0|1/1/1|84082161，单件|
|434|29|P 20810328 リア|2/2/0|0/0/0|仅主页，与其余三 UID 竞争|
|435|29|P 3906987 liiya|2/2/0|0/0/0|仅主页，同上|
|436|31|P 108427739 AKA|11/0/0|1/1/1|初样 143415795、144958283，仅前者有线索，未证明全批一致|
|437|32|P 21446974 檸檬鷄|49/14/0|2/2/2|两件 P 直作达到门槛|
|438|38|P 8217405 アレンス|17/109/0|48/39/39|P 102848908、110498461 加 46 条 Y 回链及一个主页，达到门槛|
|439|58|P 16700831 Arlene橘|9/22/0|22/20/20|P 113166622、113752894 加 20 条 Y 回链及一个主页，达到门槛|

三条 Y 均有 catalog_tag，但没有证明单作补强所需的同一 Y 画师页互链及当轮作者一致。#29 不跨 UID 拼件数，#31 不能仅凭旧候选证明另一初样结果。对这些行保留现有核验路径。D 在实库无样本，覆盖来自集成测试。

## 根因与改动

1. startup-samples.js:7、startup-discovery.js:128–139,155–199,295–310。优先阶段不单独确认 P。完整阶段即使已绑 Y，只要 P 未结仍取全部 Y 作品找回链，P 初样取两件，已有待办时还会扩样。Y/D 请求、短链或目标作品的重试汇入 blockingRetry，画师页另有 link.retry。
2. HEAD 的 startup-arbitration.js:93–116 把 !retry 和 !link?.retry 放在所有账号共用的 ready 上。两个 P 作者均已解析、同一 UID、无占用、无移除且归属唯一时，单候选本可通过 verified。#38 另有有效主页。上述条件下回链或画师页待重试仍会落到 queueCandidate。已有待办扩样时，别的无结果样本还会使 verified、consensus 失败。原有按 UID 数独立作品的规则只用于 multiple。
3. [选择] 将既有按 UID 的独立作品判据用于全部平台和单、多账号。理由是其他作品没读完不会否定已核实的两件独立署名。另一选择是让所有证据继续等待整批成功，会复现本次阻断。startup-arbitration.js:99–132 对本轮同 UID 的作品要求独立数至少二，且组内每项均非重试、结果 ok、唯一署名。经核验的 Wiki 作品也按目标去重。单作、主页和依赖全批共识的路径仍保留原重试限制。保留人工否认、解绑、账号占用、作品归属、合绘处理和原有重试调度。历史 evidence 只随新证据合并，不参与本轮计数。
4. 原有 autoAssociate → writeBinding 和候选 confirmed 写入保持不变。没有新增生产回填或启动迁移。当前 PID 仍运行原代码，部署后须由正常发现重新取证。未来能否绑定取决于当轮作者及归属，不能把回放当作线上已完成。

## 可运行证据

- 用 Node 24.21.0 对真实候选做对照回放。用生产库只读 localWorks 与 artistIdsForWork，按 #437、#438、#439 实存来源、目标和主页构造样本，假定线索当轮均成功返回该 UID，分别输入 retry=true / false。用 git show HEAD:src/server/identity/startup-arbitration.js 与工作树 reconcileSource 对比，候选、账号写入独立 SQLite :memory:。这是受控变量实验，没有重放真实网络。

|画师|HEAD 重试 / 无重试|工作树重试 / 无重试|工作树绑定证据|
|---|---|---|---|
|32|pending / confirmed|confirmed / confirmed|21446974，2 条 local_work_author|
|38|pending / confirmed|confirmed / confirmed|8217405，48 条 local_work_author，39 件独立作品|
|58|pending / confirmed|confirmed / confirmed|16700831，22 条 local_work_author，20 件独立作品|

- node --test tests/integration/identity/25-independent-pending.test.mjs。先写前 5 例，红态 5 tests / 1 pass / 4 fail。第 32 行 P、Y、D 均得到 undefined，第 47 行 #32 在 Y 重试时实际 pending，期望 confirmed。同内容副本在重试时仍 pending。实现后 5/5，通过后补第 71 行 #38 首次发现、重复目标、主页和回链失败组合，最终 6/6。副本反例只验证重试期间不能冒充两件，重试解除后原有全批强证据路径仍可确认。
- 扩围回归首轮 244 项中一项失败，1098 verified Wiki artworks count per UID, duplicate backlink PID counts once。初版过滤了无本地锚点的已验证 Wiki 作品，修正为复用完整 pairs 的既有去重规则，未改旧用例。
- node --test --test-concurrency=4 tests/integration/identity/*.test.mjs tests/integration/identity/*.test.js tests/unit/identity/*.test.* 实测 257 tests / 257 pass / 0 fail / 0 cancelled / 0 skipped。含人工否认、解绑、合绘、异主冲突和单作等待。未运行全仓测试。
- 前后运行 python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip，PASS_PACKAGE_CHECKS_ONLY。node tools/verify-batch-plan.mjs → PASS V1–V7，node tools/verify-schedule.mjs → PASS SCHEDULE（55 项 / 1120 条 / 后发 19），node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03，node tools/verify-readers.mjs → PASS ZERO-READER keys=2165。
- 按钩子代码扩展名遍历 src、tests，大于 20000 B 的 CODE_COUNT=0。实现 7704 B，用例 5346 B。git diff --check -- src tests 通过。node tools/export-contract.mjs --seqs 25,1098,551 --out 临时目录快照，modules=529 missing=0 state=33。未改规则账或验收矩阵。

## 第 2—5 项自证

2. 模块化。只改现有来源仲裁模块，唯一导出 reconcileSource 由 startup-discovery.js:111 调用。移除来源仲裁则该输出一并失效。依赖仅 binding.js、cross-source-evidence.js 的导出接口，未新增继承、状态持有者或依赖边，代码体积合规。
3. 单一实现。原多账号分支的独立作品计算移到各 UID 共用位置，沿用 independentWorkCount、autoAssociate 和原事务。没有平台特判、补丁文件或事后修库。
4. 有效判定。独立作品与整批共识两条现有证据路径均有正反例。链接重试检查只在需要整批结论处保留一次，没有添加公开面、推测性回退或多余校验。
5. 修改空间。作品去重、采样、来源解析、写入各留在原职责内。调整独立作品门槛只需修改同一仲裁条件，P、Y、D 共用参数化测试。
