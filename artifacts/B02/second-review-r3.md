§0 送审件哈希复算

结论：FAIL / 4。一审 r6 的 PASS 边界不成立。

本轮只读，未新建文件，未连接生产服务，未使用真实凭据。运行探针使用内存 SQLite、合成响应；导出器的写入在进程内截获，仅比较内存结果。

SHA-256 复算：

code-fix-report-r5.md
17404 字节
aed4118a2dc4f36f2685c012ca151728976f18dd9097b53b930a0de95755a442

fill.json
144041 字节
a0efc68005730d613a2e54fc8e155c2930643a1daf04a598fbd0d46513d3fc39

rule-table.md
181998 字节
ee078515d5375036489b6e0ede72244d27f5c2670dd37a421a76dafcac93c890

冻结三卷按 r6.1、r6.2、r6.3 原始字节拼接：
b5069e952714cb6573411a0450f6acabb37f46c231cb975efc746f389182c815

十二个源码／测试候选文件全部匹配 r5 报告所列修改后哈希。结束时复算上述报告、fill、派生表，哈希均未变化。


§1 前次五项阻断逐条闭合判定

B1：部分修复，未闭合。

status:0、负数、errorKind、异常不再被判健康；会话校验复用成立。但 isolation 固定 null，导致 Pixiv 池内生产请求恒无合格端口；真实出口核验没有交付，所谓 @B04 承接也没有有效目标归属。两个出口公开面已无生产调用方。详见 §3。

B2：降级处置成立，不等于事实消费功能已实现。

fact-journal 只剩 append；没有发现 journal.read／factJournal.read 调用残留。测试直读 JSONL 只能证明写入留存。恢复、提示消费仍未交付，相关行保持“未实现”正确。本项不再独立阻断。

B3：完成声明撤回成立。

90、92、1081、1083 均为“未实现”，r5 新增报告按义务段披露缺口，没有继续把整行判已实现。账目仍有“无代码／src 未建”旧描述，但不构成虚报完成。

B4：未闭合。

独立匹配 B02 的全部 22 条 G-CAND，全部仍为：
实现位置“待新E1设计”；
实际证据“未执行”；
状态“未设计/未实现/未验收”。

“另派回填”不是闭合证据。本轮禁止修改 CSV，只限制整改动作，不豁免审核判据。

B5：原重复插行反例已修复，但同职责缺陷未闭合。

100x100 → 200x200 → 200x200 已正确返回 independent → versioned → revisited，恰两行。

然而 versioned、versionIds=[] 并非不可达。现有 recordFetcher 在页请求失败时直接生成 pages=[]，即可进入该分支，并使 backfill.versioned 增加。


§2 六项独立复核

1. B1 判读语义

执行方式：
通过 node --input-type=module 从标准输入运行探针；使用 node:module.registerHooks 仅替换 http-get 返回值，实际执行 login.verifySession → PROTOCOLS.P.verify → qualifier → pool.setQualification。TCP connect 用合成成功事件替代，不访问已有代理端口。

独立输出：

status:0
probe=status_0
failedItems=cookie,resource_access,exit_health,isolation

status:-1
probe=status_-1
failedItems=cookie,resource_access,exit_health,isolation

errorKind=connection
probe=connection
failedItems=cookie,resource_access,exit_health,isolation

异常
probe=threw
failedItems=cookie,resource_access,exit_health,isolation

status:403
probe=status_403
failedItems=cookie,resource_access,isolation

requires_login
probe=requires_login
failedItems=cookie,resource_access,isolation

status:429
probe=status_429
failedItems=cookie,isolation,cooldown

有效会话正例
probe=ok
failedItems=isolation

八种情况 qualified 全为 false。

status > 0 位于 port-qualification.js:67，确实阻止 0 被当作有效响应；负数不匹配正则。login.js:40 先处理 errorKind，因此实际连接失败走 connection，不会被 status:0 覆盖。

边界：429 证明收到限流响应，不能单凭状态码证明资源已授权。当前将 resourceAccess 置 true 的表述偏强；由于 cookie、cooldown 仍不通过，本次没有因此放行端口。

2. B1 结构性代价及公开面

命令：
rg -n 'setExitMapping|exitSharedWithOtherAccount' src tests
node tools/verify-readers.mjs

输出：
两个方法在 src 中仅有定义、导出和注释，没有生产调用。
TEST_ONLY 88；
createPortPool.setExitMapping：src=0 tests=8；
createPortPool.exitSharedWithOtherAccount：src=0 tests=5。

独立探针先调用：
pool.setExitMapping(7911, 'observed-exit')

再执行成功会话核验，仍得到：
qualified=false
failedItems=["isolation"]

随后 pool.run 返回：
{"ok":false,"outcome":"no_eligible_port","result":null,"port":null,"tried":[]}

因此，登记出口映射本身也无法恢复资格链；qualifier 根本不消费该事实。

另查 ledger/BATCH_PLAN.csv：
92、1083 均归 B02。
fill 的“目标 seq 92 本条隔离段｜B04”不是归属 B04 的目标规则。SCHEDULE 中也未找到对应的 B04 接收项。

结论：当前是未交付的生产能力及仅测试调用的公开面，不能凭未来承接声明豁免最高要求第 4 项。详见 §3。

3. B2 fact-journal 与承接

命令：
rg -n 'journal\.read|factJournal\.read' src tests
rg -n 'createFactJournal|factJournal|platform-facts' src tests

结果：
read 调用残留为零；
fact-journal.js:17 仅返回 { append }；
refresh 集成测试直读 JSONL，属于测试断言，不是生产消费。

独立查 BATCH_PLAN.csv：
1070 RUN-04 → B06；
1053 G29 → B08。

90／1081 的恢复消费引用 1070/B06，812 的提示引用 1053/B08，813 的恢复引用 1070/B06，目标批归属吻合。1081 使用“随 90”继承登记，可以追溯。

定位瑕疵：fill 把 RUN-04 写作 DOMAIN_LOCKED.json index=4；原件及规则账的一基 index 实为 5。seq=1070 和 B06 正确，暂列观察项。

4. B5 重复版本与零插行边界

执行命令：
node --input-type=module
从标准输入导入 DatabaseSync、migrate、createAdmission，数据库使用 :memory:。

独立结果：

单页：
independent，versionIds=[1]
versioned，versionIds=[2]
revisited
work_version 恰两行：100x100、200x200。

两页：
首次 p0=100x100、p1=110x110：插两行；
再次 p0=100x100、p1=220x220：仅插 p1；
再次相同输入：revisited；
累计三行，没有重复插入未变 p0。

但随后只提交未变 p0：
result=versioned
versionIds=[]

进一步使用现有生产记录构造器复跑：

const db = new DatabaseSync(':memory:');
migrate(db);
createAdmission(db).admitSourceRecord({
  source:'P', sourcePid:'known',
  pages:[{resolution:'100x100'},{resolution:'110x110'}]
}, {now:1});

const pool = createPortPool();
const fetcher = createRecordFetcher({
  login:{cookiesFor:()=> 'synthetic'},
  clients:()=>({origin:'https://fixture.invalid'}),
  pool
});
const records = await fetcher.fetchIllustRecords(
  'P','target',['known'],'auth'
);
const result = await createBackfill(db,{now:()=>2})
  .runBackfill('P',async()=>records);

输出：
records=[{"source":"P","sourcePid":"known","originUrl":"https://fixture.invalid/artworks/known","pages":[]}]
result.versioned=1
result.results[0].versionIds=[]
work_version 仍为两行。

该脚本无需网络、无需文件。

根因链：
backfill.js:64 将失败请求转成 []；
:65 照常生成记录；
admission.js:118 页集合规模不等；
:126 无条件返回 versioned；
backfill.js:21 按 result 计入版本数。

因此，不需要假设真实来源页数减少；当前已有失败降级路径就能到达。一审 O2 的不可达判定被推翻。

5. 账目、派生及禁止改动范围

fill 相对 r4：
在内存中仅删除六行 ev 尾部的“；r5 二审整改……”追加段，不重新序列化其他内容，得到：

追加对象：90、92、812、813、1081、1083。
还原字节数：141477。
还原 SHA-256：
6841a4bb5a5f3f59583f11d4bbd1f64e4e1aa6ec11618ca18dd88cc17226cc5e

精确匹配 r4 指纹。故实际变化是六处字段尾部追加，没有新增 seq、没有改动其他原有字节。

派生表：
实际执行 export-batch-table.mjs 的生成逻辑，将 writeFileSync 截获到内存、mkdirSync 截获为空操作：
75 条，已判定 75，未判定 0；
生成字节与现存 rule-table.md 完全一致；
SHA-256 为 ee078515…c93c890。

90／92／1081／1083 状态均“未实现”。恢复／提示承接可追溯；隔离能力的 B04 自指登记不能算有效承接。

当前 acceptance CSV：
242532 字节；
SHA-256：
b4e5fae55b98a8d30ad531411c34a175aee9cd39ffc7e1033bc96f3cda4532d2

历史范围限制：当前 acceptance 为未跟踪目录，未取得 r4 时点的独立字节快照，故不能仅凭当前 git status 证明“r5 零修改”。同理，工作区存在他批及 ledger 改动，不能据此归罪 B02，也不能据此证明 r5 从未触碰。已核实的是候选十二文件哈希一致、冻结三卷一致，本审未写文件。

6. gate 与失败归属

本轮实际执行：

python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip
PASS_PACKAGE_CHECKS_ONLY，102 文件，zip_compared=true。

node tools/verify-batch-plan.mjs
PASS V1–V7。

node tools/verify-schedule.mjs
PASS SCHEDULE，55 项／1120 条／后发 19。

node tools/verify-batch-table.mjs B02
75 条；未实现 71／不涉及 4；PASS。

node tools/verify-readers.mjs
ZERO_READER 0／TEST_ONLY 88／通过 454；
PASS ZERO-READER keys=542。

node --test tests/unit/platform/port-pool.test.js
27 pass／0 fail。

node --test --test-name-pattern=R2C-04 tests/integration/identity/schema-negative.test.js
0 pass／1 fail。

失败差异精确为：
实际命中新增 tests/e2e/artist-panel/exception-filter.spec.js；
预期仅守卫文件自身。

与 B02 十二候选无直接因果关联的判据：
该用例执行静态文本扫描，不调用 B02 产品行为；额外命中文件属于 B03 M5；独立复跑输出的额外路径与一审一致。

本轮没有重跑完整 npm test：现有夹具会创建临时目录及磁盘 SQLite，违反本次“不要新建任何文件”的明确限制。因此，536／534／1／1 是一审历史结果，本轮只独立确认其所报失败仍存在，不能声称重新验证了完整总数。

全量 gate 长期不绿，不能作为 B04 等后续批次的验收基线。

本次具体命中是 exception-filter.spec.js:149 的测试采样对象属性 scroll，后续用于核对 DOM 滚动位置；不是已证明存在的产品会话死字段。最小改法应由 B03 M5 侧将该测试属性改为准确的 scrollTop 并同步引用，随后重跑守卫及全量。无需为这个采样名放宽守卫或增加路径白名单。若另发现合法产品行为被误拦，再单独按规则修正守卫判定对象。


§3 B1 结构性代价专判

明确结论：功能完整不成立。

直接读取 02 原件，并与规则账逐条核对一致。seq 92／1083 原文：

“端口必须经过实际监听、有效Cookie、目标资源访问授权、出口健康、独立IP/账号隔离及当前冷却状态核验；不允许跨账号借用Cookie，端口号多不代表实际独立出口数相同。”

“未通过资格验证或与失败端口共享同一受限出口的端口不得为了凑数参与，实际可用不足4个则按实际数量尝试。”

这两句要求拒绝未经核验的端口。当前拒绝策略正确，但拒绝策略不能替代实际核验能力。

同条还明确：
“Pixiv全链路统一采用最多8个候选专用代理端口……涵盖画师作品目录与详情Ajax、后台封面、前台高清预览和正式原图传输”。

seq 90／1081 要求：
“同时后台按照现有授权账号/出口隔离、请求限速与前台任务优先级，对本次启动所管理的各Pixiv画师账号的作品列表分别进行一次在线新鲜性核验。”

S06 要求：
“保留程序级网络健康监测、故障分类、可供本应用使用的代理线路验证与自动切换、失败安全回退功能，将其整合入Grill-me主程序、既定网络请求/下载重试/任务恢复流程”。

GM-189 保留并发调度策略，并列明后发例外为“最多8合格端口/失败最多4其他合格口”；没有豁免隔离核验，也没有把永久无法取得合格端口定义为功能交付。

因此：
环境中确无合格端口时，拒绝并保留未完成任务是合规行为；
实现自身永远不能核验隔离、使所有环境都无合格端口，是功能缺失。

r5 如实披露了缺口，避免了虚报，但不足以取得功能完整 PASS。影响范围是 Pixiv 池内抓取链，不能扩大表述为 D/Y 全部不可用。

承接亦不成立：
92／1083 的归属仍是 B02；
“目标 seq 92｜B04”指向的规则实际归 B02；
qualifier 不读取映射；
两个公开方法只有测试调用。
所以本轮不能将其认定为已成立的“承接方接入点”。

此外，port-pool.js:50 仍存在：
exitKey: `exit:${port}`
注释明确“缺省每口独立出口”。

生产拒绝暂时阻止该假定放行，但这仍是端口号构造的默认独立出口事实。它与一审“全 src 无端口号冒充出口”的断言不符。


§4 阻断清单

R3-B01：资格核验缺失，生产 Pixiv 池恒拒绝，承接及公开面不成立。

对象：
src/server/platform/port-qualification.js:83；
src/server/platform/port-pool.js:50、83、90、317；
artifacts/B02/fill.json:67、431。

现状：
isolation 恒 null；已有映射也不消费；出口方法无生产调用；B04 目标 seq 自指且归属不符。

为何不成立：
未履行原件实际隔离核验义务，同时保留仅测试调用的公开面。披露缺口不能换取最高要求第 1、4 项 PASS。

最小改法：
在既有资格职责内补齐权威出口事实及实际消费链，去掉默认独立出口假定，维持池内事实单一表示；补充可核验正例与真实共享出口反例。若确需跨批，须有真实承接对象和有效登记，当前继续判未实现；不得以常量 true 恢复流量。

R3-B02：原始 grill 工作副本未勾满。

对象：
artifacts/acceptance/G_需求到新实现_验收矩阵.csv；
例如 G-CAND-96／97／98 所在第 91—93 行。

现状：
B02 全部 22 行仍无实际证据及完成状态。

为何不成立：
最高要求明确“勾不满即未收口”；一审把本项改为“只核声明”，缩小了本轮明确判据。

最小改法：
先补齐实际功能，再由授权回填任务逐行填写实现位置、实际证据、状态，完成审核。本审不修改 CSV，也不建议先行勾选。

R3-B03：零新增版本仍报告 versioned，生产失败路径可达。

对象：
src/server/platform/works/admission.js:118、126、199；
上游 backfill.js:64、65，计数消费 :21。

现状：
页请求失败生成空页记录，已有作品被报告 versioned、versionIds=[]，版本计数增加。

为何不成立：
没有“后来新出现的有效内容”，却产出新版本结果；一审以“真实来源页数只增不减”排除此路径，无源码或原件保证，且被现有失败构造器直接反证。

最小改法：
在既有记录获取职责中保留取页失败语义，不将失败冒充成功空页记录；在既有准入职责中统一版本结果与实际新增版本事实。保留历史行，不新增去重旁路，不添加页数永不减少的臆造校验。

R3-B04：一审事实与源码不符，PASS 证据需重出。

对象：
artifacts/B02/code-first-review-r6.md:25、26、70。

现状：
第 25 行称状态转换在 login.js:49，实际在 :42，:49 是 D 的 loginPath；
第 26 行称全 src 无端口号冒充出口，但 port-pool.js:50 仍有默认 exit:${port}；
第 70 行将零插行判为不可达，已被生产记录构造路径反证。

为何不成立：
命中本轮“数字、行号、文件、行为任一不符即阻断”的红线。候选哈希一致，不能归因于送审后候选变化。

最小改法：
保留旧证据，追加纠正报告；基于实际源码与新增反例复审，撤回不成立的闭合和不可达断言。

上述四项按整改对象计数；未把同一资格缺口的多个表现重复计数。


§5 观察项，不另计阻断

1. RUN-04 原件一基 index 为 5，fill 的 index=4 应在后续账目任务纠正。

2. fill 多处旧 loc 仍称“无代码／src 未建”，与追加 ev 中已交付写入侧并存，影响定位清晰度；状态保持未实现，没有造成虚报完成。

3. 429 不足以单独证明资源授权；当前 resourceAccess=true 的证据强度应重新对齐。

4. 无凭据拒绝测试不能替代监听失败分支覆盖。一审 O3 的纠正方向成立。

5. acceptance、ledger、他批文件缺少 r4 时点独立快照，本轮不对历史零修改作超出证据的保证。

6. 全量 gate、e2e 与 D3 UI 运行证据仍需补齐；本轮没有把历史测试总数算作独立运行结果。


§6 五项表态

1. 功能完整：不满足。隔离核验未交付；Pixiv 池内生产链恒拒绝；22 行 grill 未勾满；零新增版本仍可计为 versioned。

2. 模块化：已核链路基本满足。资格依赖通过组合根注入，领域可用内存库测试；未发现本轮新增反向 UI 依赖。

3. 禁止补丁套补丁：未发现新增覆写链或第二套准入实现。整改仍应落回资格、记录获取及准入既有职责。

4. 禁止给不存在的东西加判定、校验：不满足。两个出口公开面无生产调用，当前承接不足以豁免；fact-journal.read 的删除则正确。

5. 必须留下良好的修改空间：未达到整体 PASS。默认独立出口假定、隔离恒 null、无生产消费者的映射面尚未形成统一事实链；版本结果与实际插行事实也存在分歧。

FINAL: FAIL / 4