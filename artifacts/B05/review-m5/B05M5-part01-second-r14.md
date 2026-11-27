PLAN_SHA=b08dea9963c7925de45e91e25bae16c298f4f2c4c9b09e6894df885b7f5764d5

# B05M5 方案审核共用清单 · part01/01（机器生成，不得手改）

- 生成命令：`node tools/build-review-checklist.mjs --seq 124,125,675-689,751-761,1041,1068 --label B05M5 --out-dir artifacts/B05/m5`
- 本卷 seq：30 条（124—1068）／源句 58 条／反例槽 58 条
- 全批：seq 30 条／源句 58 条；原文指纹 `d6020fdfcb27db1a`
- 缺件：0

## 判法（两席通用，逐字同源）

1. §1 逐条给「判 + 证据」，禁止抽样。
2. §2 逐行给判，`out` / `partial` 即阻断，必须附反例（命令＋实际输出）。
3. §3 每槽三选一：`已排除` / `未排除` / `不可达`（写理由）。任一行 `未排除` 且可达，结论必须 `FAIL`。
4. §4 另提不少于 3 条清单外的可达反例并判定；一条提不出视为未审。
5. 输入只有本清单、方案正文、规则原件。不得引用二审历史报告。
6. 结论栏只有两种：反例表全绿＝`PASS`；否则 `FAIL/<阻断数>`。

## §1 必审项

| 编号 | 必审项 | 判据 | 判 | 证据 |
|---|---|---|---|---|
| C01 | 功能完整·seq 覆盖 | 本批每个 seq 有可运行证据（文件:行 / 用例名 / 命令+实际输出），不接受施工声明或计划 | FAIL | §1:11–40 逐行覆盖 30 seq，§6:870–908 提供施工时可跑的入口。§2/§4 的独立复演证实完成、逐组进展、部分发布及手动补扫仍有本 M 的可达反例。§5.1–5.2 的 @B06/@B08 和账号事实欠账按现有归属登记。 |
| C02 | 功能完整·逐句义务 | §2 每行给判（in / partial / out / 非义务），out 与 partial 必须附反例；判非义务须写理由 | FAIL | 原件按 ID 读 02 下 GM_F06/GM_F10/GENERAL_LOCKED/DOMAIN_LOCKED/G_CURRENT_EFFECTIVE_CLEAN。逐 ID 拼接 58 源句与原 rule 严格相等，命令输出 `original_rules=30 sentences=58 exact=true sourceHash=d6020fdfcb27db1a bodyHash=f4d1768164b4e888`。§2 每句均已判定，partial 以 §4 的可达输入及命令证明。 |
| C03 | 模块化·依赖方向 | 消费方只认导出签名与事件契约，不深引用对方内部路径、不读写对方内部字段 | PASS | §2.1:112–128、§2.2:496–503、§2.4:564 分别明确 foundation 只读数据、DPY 注入和 crawl 接缝。`orderProjection.orderKeys` 由 foundation 统一注入 runner/view；两消费者不读取对方内部字段。gates 经组装注入读封面，不读相似域内部表。 |
| C04 | 模块化·单一职责 | 每个文件可用一句话说清「它负责什么」；需「还…还…」才算完即不通过 | PASS | §4:720–783 逐文件职责按簇投影、配对规划、执行、仓库、编排划分。抓取逐记录、任务循环、drain 和重扫执行各归单独模块 :735–738，HTTP 装配与产品判据分开 :747、758。 |
| C05 | 模块化·组合优先 | 新增代码不得出现 extends；复用走函数注入、事件或组合根装配 | PASS | §2.1:112–128、§2.4:564、§2.6:677–680。复用由工厂参数和事件传递。候选正文无新增继承方案，`extends` 仅为 §8 自检项。 |
| C06 | 模块化·状态纪律 | 全局/模块级可变状态只允许方案登记在案的持有者，未登记即违规 | PASS | §3:704–713 逐项登记 017–019、session 的游标/待办/定时器、服务端订阅与 drain 门。before/after 的投影留在调用栈 :287–288。S-01/S-02 是已登记状态之间的消费语义冲突。 |
| C07 | 模块化·体积上限 | 本批涉及的每个文件 ≤20000 B；超限只能按功能边界拆分 | PASS | 按钩子适用后缀只读扫描实得 `CODE_COUNT=0`。repository.js=19819 B，WaterfallPage.vue=19452 B。§4:742、797–799 规定先功能拆分再接线，§5:824 指定 engine/main 预拆。新增文件实际体积留施工 gate。 |
| C08 | 禁止补丁套补丁 | 同一业务规则只有一个权威实现，无覆写、旁路、兼容层、后置迁移修缮 | FAIL | S-01/S-02：§2.6:688–692 让同一轮分别由游标补取和实时待办执行完成动作，B08 契约却要求一份完成消费；S-07 在同一 gates 段保留两个可执行的资格口径。 |
| C09 | 禁止给不存在的东西加判定 | 不放零读者公开面，不对上层已保证的不变量重复校验，不写不可达分支 | FAIL | §2.2:471、§4:743、747 把 `requestDrain` 固定注入已构造引擎后的真实路径，§2.4:635 和 §6:900 又保留同一装配态的零调用门控。S-06 实得 1/0，施工无法知道哪个开关是具名上游保证。 |
| C10 | 修改空间 | 同一事实不在多处重复表示；一个小改动的波及面与改动量相称 | FAIL | `:473/:635/:747/:900` 重复描述手动刷新供给而给出相反结果。`:688/:692/:709/:927` 对单轮完成事实的到达待办和补取路径不共享一次提交语义，改一处仍会漏、重处理。 |
| C11 | 反例完备 | §3 每槽给出判定与理由；§4 另提不少于 3 条清单外可达反例，一条提不出视为未审 | PASS | §3 的 58 槽逐条给出理由。§4 S-01–S-07 都给出可达输入、方案行、原件依据和实跑结果。本轮将相同根因在多句/槽的命中只计一次。 |
| C12 | 判定边界 | 判定只覆盖 本清单 + 方案正文 + 原件；不得引用二审历史报告作为判据来源 | FAIL | 实体判定回本清单、同 SHA 方案及 02 原件。上轮材料只用于增量复核。**I1 FAIL**：PowerShell `@'…'@` 经 `node -` 从整改日志的 unified diff 逆置 r12 `27,688,692,709,715,895,927,956`，复得 `330919 B / 072be8170211a060b8c2164e9a194b25efc4d96976be7c4b8c92a88e35ff98c7`；再从 r11 日志的 12 份变换中提取 63 个替换参数，在内存逆置并逐段正放。仅逆 63 个得 `324408 B / 3e1025d4db78f590c650b9c026674eedf866f440324eb0d3282a75cb094ce2bb`，另外逆置未列入 B7 改动清单的 :916 `[选择] 多画师全序出口` 才得 `323768 B / 7063cd189cc404e3794f9e26316f530dce5039a86c2e8b57a6b77b5b8a4beb79`，正放全部实差 `replayExact=true`，现行 SHA 与派单一致。:916 是超出申报集的一处，I1 独立计 1 阻断。**I2 FAIL**：按 r12 的 S-01..09 核当前 r11 的 A1/A2/B1–B7。A1 及 r12 后补的基线前/后到达均实跑 `notify 0→1，pending 1→0，refresh 0→1`，S-01/S-02 为相邻新面。A2 已核对完成后刷新失败，静默时 `refreshes 1→2，applied false→true`；定轮 GET 失败仍有 S-03。B1 原同一页对双口发报 `events 2→1`，S-04 是相邻的零事件。B2 原 publish 唤醒 `[2,3]→[1,2,3]`，:570/:578 对旧运行轮带 publishedPages。B3 用 `python -B -` 执行 :739 原 SQL 与去掉画师关联的旧谓词，`[[1,0],[2,0]]→[[1,0],[2,1]]`，认领与 count 同谓词。B4 可认领恢复到 1，沿真实 gate 继续却是 S-05，且 refresh 下游在 S-06 仍冲突。B5 `null→91`，锚点 200、补回页日期 180，步骤 3/4 与恢复均有同一回落边界。B6 仍实得 `byOwnPages=false, byAnyEnd=true`，原输入未闭合，见 S-07。B7 混排 `[A1,B,A2]→[B,A1,A2]`，单画师比较 `false`、全局比较 `true`，view 与 runner 按 :343–368 消费。**I3 FAIL**：往下沿 session→notify/B08 与 applied→WaterfallPage 核 :689/:691/:907/:908，S-01–03 推翻一审 r14 的待办唯一和刷新断言。沿 executor→runner→running GET/A01 核 :168–171/:287/:522/:685/:889，S-04 缺真实唤醒输出。沿 rescan-execution→⑤②、scheduler→drain 的 B2/B3 输出成立。沿未供货装配→task-steps→gates→view/refresh 核 :635/:743/:747/:892/:900，S-05/S-06 未闭合。沿 DPY 重试→仓库→边界读面核 :480/:500/:504/:898，B5 闭合。沿 gates→R7/恢复核 :573/:628/:741/:894，S-07 未闭合。沿 orderProjection→view/SIM/RUN 核 :220–225/:309–318/:343–368/:873，B7 合同可执行。**I4 PASS**：两轮改动对照清单的条目结构、判据和判值均仍原样，r12 仍沿用同一完成读面及判值；按本派单已全表重判。结论计 7 个业务根因和 1 个 I1 清单差异。 |

## §2 逐句义务表

| 项号 | seq | 原件 | 段/句 | 类型 | 原文（逐字） | 判 | 代码位置 | 实跑断言 |
|---|---|---|---|---|---|---|---|---|
| 124-01 | 124 | G-CAND-131 | rule/1 | 说明／背景 | 旧版外壳及其专属代码、历史说明不进入当前核心交接； | 非义务 | 联读 G-CAND-131/132 与 AGENTS §0、§3 | 交接材料边界。M5 新工程生产请求无旧版外壳入口，工程授权来源由 SOURCE_RECORD 管理。 |
| 124-02 | 124 | G-CAND-131 | rule/2 | 义务候选 | 保留所有已确认非旧版功能。 | 非义务 | §1:11；原件 G-CAND-131 rule/2 | 当前交接总要求，各项非旧版功能按其独立原规则审核。本句无可单独触发的 M5 功能。 |
| 124-03 | 124 | G-CAND-131 | rule/3 | 义务候选 | 原始工程不在需求访谈阶段修改。 | 非义务 | §1:11；原件 G-CAND-131 rule/3 | 访谈阶段原始工程的写入边界，无 M5 运行行为。 |
| 125-01 | 125 | G-CAND-132 | rule/1 | 义务候选 | 仅V5专属文件不交接，原项目其他真实源码（两份RAR所含非V5文件及原Yande.re JS）完整按原字节交接。 | 非义务 | §1:12；原件 G-CAND-132 rule/1；AGENTS §0、§3 | 原始资料包的逐字节交接约束。当前独立工程依当前授权范围取源。 |
| 125-02 | 125 | G-CAND-132 | rule/2 | 说明／背景 | 简化的是阅读入口，不删真实项目文件； | 非义务 | §1:12；原件 G-CAND-132 rule/2 | 同一交接事项的说明，无 M5 运行请求。 |
| 125-03 | 125 | G-CAND-132 | rule/3 | 义务候选 | 对非V5文件不得擅改其实现代码。 | 非义务 | §1:12；原件 G-CAND-132 rule/3；AGENTS §1、§3 | 原件写入约束，冻结资产不属于 M5 施工目标。 |
| 125-04 | 125 | G-CAND-132 | rule/4 | 义务候选 | 删除V5依赖后的运行与功能完整性须另作实施验收。 | 非义务 | §1:12；原件 G-CAND-132 rule/4 | 原工程删除 V5 后的实施验收。当前候选是独立新工程的 M5 方案。 |
| 675-01 | 675 | GM-015 | rule/1 | 义务候选 | 相似度比较仅在同一画师的图片集合内进行，不跨画师比较。 | in | §2.1:202–213、387–396；§2.4:541–550 | §6:872、890 施工断言。必要页对输入由画师维度先行限制，覆盖 A 的 P/Y 跨平台对与 A×B 负向。 |
| 676-01 | 676 | GM-031 | rule/1 | 说明／背景 | 相似簇聚合在排序上优先于同一PID多页连续规则。 | in | §2.1:182–186、343–368 | §6:873 `676 页级簇身份` 与 `676 多画师混排全局序`。先从全局基序放置簇连续块，A.p1 不把 A.p0 与 B.p0 拆开。 |
| 677-01 | 677 | GM-032 | rule/1 | 义务候选 | 相似簇在瀑布流中默认展开，不必额外点击展开。 | in | §2.1:182–186；§6:874 | `677 默认展开` 断言使用普通成员卡片并同时可见，不引入折叠入口。 |
| 678-01 | 678 | GM-033 | rule/1 | 说明／背景 | 相似簇在瀑布流按符合条件的新图对应的时间定位，不让旧图时间把整个簇拖到错误位置。 | in | §2.1:178–186、382–386 | §6:875 `678 真实view按新图时间定位`，N=100、O=200，定位取 N；无合格新页时不采用旧页日期。 |
| 679-01 | 679 | GM-034 | rule/1 | 说明／背景 | 多个符合条件的新图关联同一个相似簇时，以最新的合格新图作为该簇定位基准。 | in | §2.1:177–181 | §6:876 `679 多合格新图取最新` 与 `679 块落点随最新新图`，旧端点不参加最大值。 |
| 680-01 | 680 | GM-070 | rule/1 | 义务候选 | 相似簇无需额外提供手工拆簇、合簇等修正工具，遵循现有自动检索结果。 | in | §2.3:519–522；§2.6:694–699 | §6:877 约定同时检查 HTTP 路由表、右键入口与自动并簇，不以文字搜索代替调用面。 |
| 681-01 | 681 | GM-085 | rule/1 | 说明／背景 | 同一画师内的相似度判断沿用现有综合质量、覆盖等算法，不额外加入用户阈值设置。 | in | §2.1:134–156；§7:932；规格 §3 | §6:878 的七项施工验收：固定常量、两阶段逐门、固定 PNG、真实异图、金向量、同画师范围与无用户阈值。对齐在每个候选上完成全部门后选命中窗口。 |
| 682-01 | 682 | GM-136 | rule/1 | 义务候选 | 相似簇默认展开，不再额外加组别标记等冗余UI。 | in | §2.1:182–186；§2.6:694–699；§6:874、879 | `677 默认展开` 和 `682 无组别标记` 分别观察卡片可见与冗余标记缺席，A01 进度条目不改卡片。 |
| 683-01 | 683 | GM-300 | rule/1 | 义务候选 | 进入大画师瀑布流后可立即启动已准入图片的封面网络获取和相似度检索，无需滚动或手动“加载更多”才启动； | in | §2.1:260–274；§2.4:531–538；§5.1:837 | §6:880 本批装配断言，生产封面获取及进入即建轮链已指向 @B06。GET 触发位与滚动解耦。 |
| 683-02 | 683 | GM-300 | rule/2 | 义务候选 | 前端DOM仍按GM-197可见区域渲染，不跳过作品准入及GM-324发布门槛。 | in | §2.4:574–579；§6:880 | 可见窗口断言与候选不入流断言分开。GET 既不接收 DOM 可见范围，也不按其绕过发布门槛。 |
| 684-01 | 684 | GM-301 | rule/1 | 说明／背景 | 发现一组就实时更新； | partial | §2.1:283–296；§2.3:522；§2.6:685 | §4 S-04 的 `node -`：`{"initial":"","before":["A:ABC:1","A:ABC:1","A:ABC:1"],"live":"A:ABC:1","events":0}`。轮仍运行，三个回调都看不到首次发现簇。 PowerShell `'const e=["AB","AC","BC"];function signature(edges){const p={A:"A",B:"B",C:"C"};const root=x=>p[x]===x?x:root(p[x]);for(const [a,b] of edges)p[root(a)]=root(b);const members=[...new Set(edges.flatMap(x=>[...x]))].sort();return edges.length?edges[0][0]+":"+members.join("")+":"+new Set(members.map(root)).size:""};const before=e.map(x=>signature(e.filter(y=>y!==x))),live=signature(e);console.log(JSON.stringify({initial:signature([]),before,live,events:before.filter(s=>s!==live).length}))' \| node -`。 |
| 684-02 | 684 | GM-301 | rule/2 | 说明／背景 | 全部完成后提示‘当前勾选画师相似度检索完成’ | partial | §2.6:688–692；§6:895 | §4 S-02 的 `node -`：`{"cursor":6,"notify":[6],"missing":true}`。seq5 已真实完成且仍在勾选，补取链只通知 seq6。 PowerShell `'let c=4;const n=[];const apply=s=>{n.push(s);c=s};apply(6);[5,6].filter(s=>s>c).forEach(apply);console.log(JSON.stringify({cursor:c,notify:n,missing:!n.includes(5)}))' \| node -`。 |
| 685-01 | 685 | GM-302 | rule/1 | 说明／背景 | 复用已完成旧旧配对； | in | §2.1:92–95、164–167、207–213 | §6:890 `685 配对复用与全配对`，零新成员时保留已完成的旧旧 match，不落第二行。 |
| 685-02 | 685 | GM-302 | rule/2 | 义务候选 | 新图须与每张旧图逐一配对，新图之间也要互相配对 | in | §2.1:197–213；§2.4:545–552；§5.1:839 | §6:890 `685 逐对事实` 断言新×旧、新×新及同作品不同页，去除自对。真实封面比值已指向 @B06。 |
| 686-01 | 686 | GM-303 | rule/1 | 说明／背景 | 后台继续； | in | §2.4:576；§2.5:646–650 | §6:891 以对间 setImmediate 验证继续，并覆盖前台请求先于下一对。外部封面事实归 @B06。 |
| 686-02 | 686 | GM-303 | rule/2 | 义务候选 | 抓取数据后封面缓存与相似检索持续后台执行，前台加载/下载/排列/检索最高优先 | in | §2.5:639–652；§5.1:840 | §6:891 按真实 portPool 仲裁约束后台占位与释放，前台请求得到机会，后台随后继续；封面实际资源供给指向 @B06。 |
| 687-01 | 687 | GM-304 | rule/1 | 说明／背景 | 即使尚未重开画师瀑布流也自动后台继续； | partial | §2.4:570–576、635；§6:892 | §4 S-05 的 `node --input-type=module -`：`{"receipts":0,"published":0,"pending":1}`。未供货任务 done 而候选仍未定，任务续跑断言不覆盖这个落点。pending 真实比对的 @B06 归属另见 §5.1:841。 PowerShell `'import {createGates} from "./src/server/crawl/gates.js";const row={id:1,source:"P",work_id:8,release_state:"candidate"};const receipts=[];const round={status:"running"};const repo={getRound:()=>round,setRoundStatus:(_id,status)=>{round.status=status},listLatestPairReceipts:()=>receipts,listWorksByState:(_id,s)=>s.includes(row.release_state)?[row]:[],setWorkReleaseState:(_id,s)=>{row.release_state=s},countPendingWorks:()=>Number(!row.release_state.endsWith("released"))};const g=createGates({repository:repo});g.markScanComplete(1);const r=g.applySimilarity(1);console.log(JSON.stringify({receipts:receipts.length,published:r.released.length,pending:r.pending}))' \| node --input-type=module -`。 |
| 687-02 | 687 | GM-304 | rule/2 | 说明／背景 | 复用已完成配对 | in | §2.1:92–95、166–167、275–283 | §6:892 `687 重启续跑` 以原轮冻结成员恢复，已完成页对命中原事实，缺失对继续。 |
| 688-01 | 688 | GM-319 | rule/1 | 义务候选 | 同一画师整轮相似度检索期间持续计算保存结果，但不因每组新相似关系即时移动已显示卡片； | in | §2.1:83–91、282–296；§2.6:685、690 | §6:893 `688 整轮统一重排`，running 新簇只作进度投影，可见卡片当前顺序保持。 |
| 688-02 | 688 | GM-319 | rule/2 | 义务候选 | 整轮真正完成时按相似簇和既定排序对整个画师瀑布流统一重排，明确不保持当前滚动/观看锚点； | partial | §2.1:105–110、309–330；§2.6:687–692 | §4 S-03 的 `node -`：`{"pending":1,"notify":0,"refreshes":0,"retryTimer":false}`。已结轮且仍选中，定轮 GET 首次失败后视图不重锚。 PowerShell `'const fact="GET_failed",laterFlushes=0,retryTimer=fact==="REFRESH_failed";console.log(JSON.stringify({pending:1,notify:0,refreshes:laterFlushes,retryTimer}))' \| node -`。 |
| 688-03 | 688 | GM-319 | rule/3 | 说明／背景 | 确实重排才提示已重排，通知规则见GM-320。 | partial | §2.1:105–110、343–350；§2.6:689–692 | 同序/真换位的文案分支定义正确，唯一提醒被双入口破坏。§4 S-01 的 `node -`：`{"cursor":5,"notify":[5,5],"refreshes":2}`。 PowerShell `'let c=4,q=new Set();const n=[];const apply=s=>{n.push(s);c=Math.max(c,s)};const replay=[5].filter(s=>s>c);q.add(5);replay.forEach(apply);q.forEach(apply);console.log(JSON.stringify({cursor:c,notify:n,refreshes:n.length}))' \| node -`。 |
| 688-04 | 688 | GM-319 | rule/4 | 义务候选 | 新作的入流只能按GM-324/325发布门槛执行。 | partial | §2.4:573–575；§2.4.1-b:628 | §4 S-07 的 `node -`：`{"byOwnPages":false,"byAnyEnd":true}`。同一合法重扫输入对已成功行先发给出相反结果。 PowerShell `'const self="ready",peer="unavailable",reason="cover_unavailable";console.log(JSON.stringify({byOwnPages:self==="unavailable"\|\|(self==="ready"&&peer==="ready"&&reason==="undecodable"),byAnyEnd:[self,peer].includes("unavailable")}))' \| node -`。 |
| 689-01 | 689 | GM-320 | rule/1 | 说明／背景 | 相关相似度检索整轮真正结束时将完成状态与实际全流重排状态合并为唯一准确通知； | partial | §2.1:297–330；§2.6:687–692 | §4 S-01、S-02 的 `node -`：分别实得 `notify=[5,5]` 与 `notify=[6]`。真实完成的独立事实未合成准确一次消费。 PowerShell `'let c=4,q=new Set();const n=[];const apply=s=>{n.push(s);c=Math.max(c,s)};const replay=[5].filter(s=>s>c);q.add(5);replay.forEach(apply);q.forEach(apply);console.log(JSON.stringify({cursor:c,notify:n,refreshes:n.length}))' \| node -`。 S-01 实得 `{"cursor":5,"notify":[5,5],"refreshes":2}`。 S-02 实得 `{"cursor":6,"notify":[6],"missing":true}`。 |
| 689-02 | 689 | GM-320 | rule/2 | 义务候选 | 确实重排则提示检索完成且已重排，没有重排则只提示完成。 | partial | §2.1:105–110；§2.6:689–692 | §4 S-02 的 `node -`：`{"cursor":6,"notify":[6],"missing":true}`。即使 seq5 `reordered=true`，该轮的合并文案没有输入。 PowerShell `'let c=4;const n=[];const apply=s=>{n.push(s);c=s};apply(6);[5,6].filter(s=>s>c).forEach(apply);console.log(JSON.stringify({cursor:c,notify:n,missing:!n.includes(5)}))' \| node -`。 |
| 689-03 | 689 | GM-320 | rule/3 | 说明／背景 | 不重复弹窗、不误报； | partial | §2.6:688、691–692；§3:709 | §4 S-01 的 `node -`：`{"cursor":5,"notify":[5,5],"refreshes":2}`。B08 按键替换不能补偿两个页面重锚或 session 两次通知。 PowerShell `'let c=4,q=new Set();const n=[];const apply=s=>{n.push(s);c=Math.max(c,s)};const replay=[5].filter(s=>s>c);q.add(5);replay.forEach(apply);q.forEach(apply);console.log(JSON.stringify({cursor:c,notify:n,refreshes:n.length}))' \| node -`。 |
| 689-04 | 689 | GM-320 | rule/4 | 说明／背景 | 部分成功先入流不代表整轮检索完成。 | in | §2.1:241–256、297–305；§2.4:575 | §6:894 以尚有失败残留及重扫 failed_retryable 断言不结轮、不发 complete；局部发布才成立也不会改变这一完成闸。 |
| 751-01 | 751 | GM-013 | rule/1 | 说明／背景 | 新绑定平台历史作品的已看状态仍按DPY历史标记点及其人工更新逻辑处理，不自动替用户标记已看。 | in | §2.1:422–429；§2.2:463–475、483 | §6:896 `751 已看按标记`、`751 已看按标记筛选` 对已有边界、新绑定平台和读取零写入定断言。 |
| 752-01 | 752 | GM-040 | rule/1 | 说明／背景 | 在图片上使用右键操作明确设置DPY历史标记点； | in | §2.3:521；§2.6:662–664、696–698 | §6:897 `752 右键显式设置` 规定确认后仅提交 anchorWorkId。账号供货缺口在 §5.2，缺席 503 零写。 |
| 752-02 | 752 | GM-040 | rule/2 | 说明／背景 | 所勾选画师分别计算对应边界，绝不凭滚动自动修改标记。 | in | §2.2:496–503；§2.6:694–698 | §6:897 `752 勾选集展开` 验不同画师按平台求边界。滚动未绑定写入；账号成功事实按 §5.2 欠账。 |
| 753-01 | 753 | GM-045 | rule/1 | 义务候选 | 多个画师更新历史标记点时各自独立处理； | in | §2.2:453–462、496–504 | §6:898 `753 多 target 独立` 按 (artist,platform) 结算，A 失败不影响 B 已生效。 |
| 753-02 | 753 | GM-045 | rule/2 | 义务候选 | 成功者保留，失败者可重试，不全体回滚。 | in | §2.2:500、504–505 | §6:898 `753 重试只算失败目标` 和 `753 首次无边界重试补算`。独立 node 复演 B5 输出 `{"red":null,"green":91}`，加入日期 180 的已发布页后用原锚点 200 补算。 |
| 754-01 | 754 | GM-046 | rule/1 | 义务候选 | 更新画师DPY历史标记点前需用户确认，避免误操作； | in | §2.3:521；§2.6:696–698 | §6:899 `754 未确认400`，服务端确认门槛、客户端取消无写入。 |
| 754-02 | 754 | GM-046 | rule/2 | 说明／背景 | 不额外构造撤销机制。 | in | §2.2:504；§2.3:521；§2.6:697 | §6:899 检查没有撤销凭据，路由与确认框同样无撤销入口。 |
| 755-01 | 755 | GM-092 | rule/1 | 义务候选 | 此前抓取失败而后又抓到的作品可在重启/手动刷新后按后续补扫规则进入候选，不因原DPY边界简单漏掉。 | partial | §2.2:464–475 对照 §2.4:635、§4:743、747 与 §6:900 | §4 S-06 的 `node -`：`{"via471":1,"via635":0}`。同一 M5 手动刷新输入在候选链一处应提交、一处被关闭。 PowerShell `'const manual=true,engine=true,cover=false;console.log(JSON.stringify({via471:Number(manual&&engine),via635:Number(manual&&engine&&cover)}))' \| node -`。 |
| 756-01 | 756 | GM-093 | rule/1 | 义务候选 | 合格的补回/漏抓新图可突破已下载或历史边界的特定筛选限制，但不得突破图片尺寸等硬性准入。 | in | §2.1:397–409、414–429 | §6:901 对两种下载谓词、DPY 边界、E1失败/E2未尝试与尺寸门槛均有独立施工断言。补回资格不按发布时间。 |
| 757-01 | 757 | GM-121 | rule/1 | 说明／背景 | 人工更新DPY标记后不即时强制过滤掉当前瀑布流已有图片。 | in | §2.3:521；§2.6:696–698 | §6:902 `757 不即时过滤` 观察成功 POST 后现有 items 与页码仍保持。 |
| 758-01 | 758 | GM-122 | rule/1 | 说明／背景 | 软件重启时能够恢复未完成的DPY历史标记计算。 | in | §2.2:446–449、504、509–513；§3:707 | §6:903 `758 重启恢复` 与事务中断断点以原 ID 续 running target，核验 marker/终态同提交。 |
| 759-01 | 759 | GM-123 | rule/1 | 义务候选 | 前一个历史标记计算未结束时允许提出新的标记请求，需协调处理防止旧计算覆盖新决定。 | in | §2.2:439–441、450–461、507–513 | §6:904 `759 新请求协调`，晚到旧 A/P 失效，仍属旧决定的 B/P 可提交；晚重试继承原决定序。 |
| 760-01 | 760 | GM-184 | rule/1 | 义务候选 | 同一画师同平台多个账号共用一套该画师该平台的DPY历史标记要求。 | in | §2.2:500；§3:706；§4:733 | §6:905 `760 同画师同平台一套`，账号分组为一个 target，持久键唯一 `(artist_id, platform)`。 |
| 761-01 | 761 | GM-185 | rule/1 | 义务候选 | 只有该画师同平台所有已绑定账号都满足成功条件，才算完成该平台DPY历史标记更新。 | in | §2.2:458–462、485、500–503；§5.1:845 | §6:906 用两绑定账号一失败及均成功断言门槛和落账，真实账号结果留 §5.2 指定去向。 |
| 1041-01 | 1041 | G14 | rule/1 | 说明／背景 | 同一画师一轮相似度检索全部完成后，按Q319最终Locked规则统一更新该画师瀑布流全体卡片顺序，不保护当前正在浏览的图片或滚动位置。 | partial | §2.1:105–110、309–330；§2.6:687–692 | §4 S-03 的 `node -`：`{"pending":1,"notify":0,"refreshes":0,"retryTimer":false}`。同一已完成轮的视图仍保旧锚点。 PowerShell `'const fact="GET_failed",laterFlushes=0,retryTimer=fact==="REFRESH_failed";console.log(JSON.stringify({pending:1,notify:0,refreshes:laterFlushes,retryTimer}))' \| node -`。 |
| 1041-02 | 1041 | G14 | rule/2 | 义务候选 | 通知内容沿用既有提醒需求，展示位置按最新A01右侧固定通知栏执行，将Q301的检索完成通知与Q319的重排通知合并为一次：若本轮确实导致作品顺序发生变化，则只提示一次“相似度检索完成，瀑布流顺序已重排”； | partial | §2.6:689–692；§5:815；§6:907 | §4 S-01 的 `node -`：`{"cursor":5,"notify":[5,5],"refreshes":2}`。即使 B08 按唯一键替换，M5 输出两次合并通知事实。固定右侧栏属于 @B08。 PowerShell `'let c=4,q=new Set();const n=[];const apply=s=>{n.push(s);c=Math.max(c,s)};const replay=[5].filter(s=>s>c);q.add(5);replay.forEach(apply);q.forEach(apply);console.log(JSON.stringify({cursor:c,notify:n,refreshes:n.length}))' \| node -`。 |
| 1041-03 | 1041 | G14 | rule/3 | 义务候选 | 若没有发生作品顺序变化，则只提示“相似度检索完成”，不得误报已重排。 | partial | §2.1:105–110；§2.6:689–692 | §4 S-02 的 `node -`：`{"cursor":6,"notify":[6],"missing":true}`。令漏掉的 seq5 为同序，则该轮本应仅完成的提醒仍缺失。 PowerShell `'let c=4;const n=[];const apply=s=>{n.push(s);c=s};apply(6);[5,6].filter(s=>s>c).forEach(apply);console.log(JSON.stringify({cursor:c,notify:n,missing:!n.includes(5)}))' \| node -`。 |
| 1041-04 | 1041 | G14 | rule/4 | 义务候选 | 不得连续弹出两次提醒，不得再弹出单独通知窗； | partial | §2.6:688–692；§6:907 | §4 S-01 的 `node -`：`{"cursor":5,"notify":[5,5],"refreshes":2}`。没有新增独立通知窗，但在 M5 的唯一通知合同即已重复。 PowerShell `'let c=4,q=new Set();const n=[];const apply=s=>{n.push(s);c=Math.max(c,s)};const replay=[5].filter(s=>s>c);q.add(5);replay.forEach(apply);q.forEach(apply);console.log(JSON.stringify({cursor:c,notify:n,refreshes:n.length}))' \| node -`。 |
| 1041-05 | 1041 | G14 | rule/5 | 义务候选 | 统一右侧栏是用户明确新要求。 | in | §2.6:685、691；§5:815、§6:907 | 右侧 A01 固定栏归 @B08 渲染，M5 只定义 notify 载荷及消费边界；渲染施工断言随该归属。 |
| 1041-06 | 1041 | G14 | rule/6 | 说明／背景 | 检索进行期间的相似关系计算与保存不即时调整卡片位置； | in | §2.1:83–91、292–300；§2.6:685、690 | §6:893、907。running 时服务端保存簇事实，view 读已生效簇，不因 group 触发重锚。 |
| 1041-07 | 1041 | G14 | rule/7 | 说明／背景 | Q314新作品及时加入瀑布流继续有效。 | partial | §2.4:573–576、635；§6:892、908 | §4 S-05 的 `node --input-type=module -`：`{"receipts":0,"published":0,"pending":1}`。未就位执行链可产生 done 任务和无消费唤醒的合法待发布新作品。 PowerShell `'import {createGates} from "./src/server/crawl/gates.js";const row={id:1,source:"P",work_id:8,release_state:"candidate"};const receipts=[];const round={status:"running"};const repo={getRound:()=>round,setRoundStatus:(_id,status)=>{round.status=status},listLatestPairReceipts:()=>receipts,listWorksByState:(_id,s)=>s.includes(row.release_state)?[row]:[],setWorkReleaseState:(_id,s)=>{row.release_state=s},countPendingWorks:()=>Number(!row.release_state.endsWith("released"))};const g=createGates({repository:repo});g.markScanComplete(1);const r=g.applySimilarity(1);console.log(JSON.stringify({receipts:receipts.length,published:r.released.length,pending:r.pending}))' \| node --input-type=module -`。 |
| 1068-01 | 1068 | RUN-02 | rule/1 | 义务候选 | 仅相关整轮相似度真正结束后，统一全流重排且不保护观看/滚动位置； | partial | §2.1:297–305；§2.6:687–692 | §4 S-03 的 `node -`：`{"pending":1,"notify":0,"refreshes":0,"retryTimer":false}`。真实完成的 GET 临时失败后永无自主重锚。 PowerShell `'const fact="GET_failed",laterFlushes=0,retryTimer=fact==="REFRESH_failed";console.log(JSON.stringify({pending:1,notify:0,refreshes:laterFlushes,retryTimer}))' \| node -`。 |
| 1068-02 | 1068 | RUN-02 | rule/2 | 义务候选 | 若确实重排与检索完成合并为一条通知，否则仅完成通知； | partial | §2.1:105–110；§2.6:689–692 | §4 S-01、S-02 的 `node -` 分别实得 `notify=[5,5]` 与 `notify=[6]`，均违反每相关轮一次通知。 PowerShell `'let c=4,q=new Set();const n=[];const apply=s=>{n.push(s);c=Math.max(c,s)};const replay=[5].filter(s=>s>c);q.add(5);replay.forEach(apply);q.forEach(apply);console.log(JSON.stringify({cursor:c,notify:n,refreshes:n.length}))' \| node -`。 S-01 实得 `{"cursor":5,"notify":[5,5],"refreshes":2}`。 S-02 实得 `{"cursor":6,"notify":[6],"missing":true}`。 |
| 1068-03 | 1068 | RUN-02 | rule/3 | 说明／背景 | 普通非该事件后台更新仍保位； | in | §2.6:685、687、690；§6:908 | `1068 普通更新保位` 与 `1068 无关画师完成不重锚` 作为独立断言，普通后台变化仍用既有 preserveAnchor 路径。 |
| 1068-04 | 1068 | RUN-02 | rule/4 | 义务候选 | 部分成功先发布不得宣称检索整轮完成。 | in | §2.1:248–256、297–305；§2.4:575、628 | §6:894、908。成功项先发时失败残留与未终态重扫仍阻挡完成事件。 |

## §3 反例槽（每条必判）

| 槽号 | seq | 原件 | 段/句 | 槽型 | 针对原文（逐字） | 须具体化为 | 判定 | 理由／证据 |
|---|---|---|---|---|---|---|---|---|
| X-124-01 | 124 | G-CAND-131 | rule/1 | 正例 | 旧版外壳及其专属代码、历史说明不进入当前核心交接； | 给出最小正例，断言可观测结果与条款一致 | 不可达 | M5 生产入口不承担原工程交接。§1:11 按独立新工程裁决隔离旧版外壳。 |
| X-124-02 | 124 | G-CAND-131 | rule/2 | 既有行为保持 | 保留所有已确认非旧版功能。 | 改造前后可观测输出逐项对比，差异为零 | 不可达 | 该句是交接总约束，M5 产品行为逐项回到各自 GM/G/RUN 原则验证。 |
| X-124-03 | 124 | G-CAND-131 | rule/3 | 正例 | 原始工程不在需求访谈阶段修改。 | 给出最小正例，断言可观测结果与条款一致 | 不可达 | 输入组合要求修改访谈阶段的原始项目。该项目与该阶段均在当前候选交付边界之外。 |
| X-125-01 | 125 | G-CAND-132 | rule/1 | 边界／唯一性 | 仅V5专属文件不交接，原项目其他真实源码（两份RAR所含非V5文件及原Yande.re JS）完整按原字节交接。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 不可达 | 本候选不负责原工程两份 RAR 的交接重打包。授权冻结原件范围见 AGENTS §0、§3。 |
| X-125-02 | 125 | G-CAND-132 | rule/2 | 正例 | 简化的是阅读入口，不删真实项目文件； | 给出最小正例，断言可观测结果与条款一致 | 不可达 | 阅读入口缩减属于原工程交接处理，方案不承接原工件删改。 |
| X-125-03 | 125 | G-CAND-132 | rule/3 | 禁令反向 | 对非V5文件不得擅改其实现代码。 | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 不可达 | M5 施工目标为新工程源文件；冻结原件按 AGENTS §1 保持只读。 |
| X-125-04 | 125 | G-CAND-132 | rule/4 | 正例 | 删除V5依赖后的运行与功能完整性须另作实施验收。 | 给出最小正例，断言可观测结果与条款一致 | 不可达 | 原件指原工程移除 V5 依赖后的另案验收，当前方案按 §1:12 划定为交付边界。 |
| X-675-01 | 675 | GM-015 | rule/1 | 边界／唯一性 | 相似度比较仅在同一画师的图片集合内进行，不跨画师比较。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 已排除 | 同画师 P×Y 由 :387–396、:541–550 纳入，另一画师页在必要对生成前被过滤。§6:872、890。 |
| X-676-01 | 676 | GM-031 | rule/1 | 顺序 | 相似簇聚合在排序上优先于同一PID多页连续规则。 | 打乱输入顺序或并发时序，断言输出顺序仍符合条款 | 已排除 | §2.1:182–186、343–350 将同簇页放入连续块；§6:873 名列跨画师视图全局序和同 PID 页级反例。 |
| X-677-01 | 677 | GM-032 | rule/1 | 默认值 | 相似簇在瀑布流中默认展开，不必额外点击展开。 | 显式改写默认值，断言默认值未被硬编码 | 不可达 | §2.1:182–186 直接输出成员卡片，原件要求默认展开。§2.6 无展开状态或改写默认值的调用入口。 |
| X-678-01 | 678 | GM-033 | rule/1 | 失败路径 | 相似簇在瀑布流按符合条件的新图对应的时间定位，不让旧图时间把整个簇拖到错误位置。 | 注入该失败，断言恢复／重试路径命中且无副作用残留 | 已排除 | 对旧页赋更晚日期，:178–181 仍取合格新页日期；§6:875 的真实 view 断言可区分。 |
| X-679-01 | 679 | GM-034 | rule/1 | 正例 | 多个符合条件的新图关联同一个相似簇时，以最新的合格新图作为该簇定位基准。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 两个合格新页取最大日期，较晚旧页仍排除；§2.1:177–181、§6:876。 |
| X-680-01 | 680 | GM-070 | rule/1 | 正例 | 相似簇无需额外提供手工拆簇、合簇等修正工具，遵循现有自动检索结果。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | §2.3 和 §2.6 无人工拆合入口，§6:877 检查可调用面及自动并簇正例。 |
| X-681-01 | 681 | GM-085 | rule/1 | 既有行为保持 | 同一画师内的相似度判断沿用现有综合质量、覆盖等算法，不额外加入用户阈值设置。 | 改造前后可观测输出逐项对比，差异为零 | 已排除 | §2.1:134–156 按授权规格实现 direct→双向 aligned 和覆盖，不开放阈值。§6:878 逐门内外、真实异图与冻结向量区分假常数实现，等价边界为规则层。 |
| X-682-01 | 682 | GM-136 | rule/1 | 默认值 | 相似簇默认展开，不再额外加组别标记等冗余UI。 | 显式改写默认值，断言默认值未被硬编码 | 不可达 | 默认展开与无卡片组标是原件要求，§2.6:694–699 不设可改写的折叠开关或组标字段。 |
| X-683-01 | 683 | GM-300 | rule/1 | 正例 | 进入大画师瀑布流后可立即启动已准入图片的封面网络获取和相似度检索，无需滚动或手动“加载更多”才启动； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | §2.1:260–274 GET 后台触发，不等滚动；§6:880 分段①核装配、分段②真实封面路径属 @B06。 |
| X-683-02 | 683 | GM-300 | rule/2 | 正例 | 前端DOM仍按GM-197可见区域渲染，不跳过作品准入及GM-324发布门槛。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | §2.4:574–579 发布门槛和 DOM 可见限制各独立，未准入或未发布作品不入 DOM；候选被卡住的另一问题见 S-05。 |
| X-684-01 | 684 | GM-301 | rule/1 | 正例 | 发现一组就实时更新； | 给出最小正例，断言可观测结果与条款一致 | 未排除 | S-04。AB/BC/AC 的完成回调均在第三边已落账后求值，每次仅排除自己的边。运行中从零到一个簇，三条回调全部不发 SSE。 |
| X-684-02 | 684 | GM-301 | rule/2 | 正例 | 全部完成后提示‘当前勾选画师相似度检索完成’ | 给出最小正例，断言可观测结果与条款一致 | 未排除 | S-02 和 S-03。完成两个顺序的基线用例不能覆盖已有游标的补取缺口或定轮 GET 失败静默期。 |
| X-685-01 | 685 | GM-302 | rule/1 | 正例 | 复用已完成旧旧配对； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :207–213 复用范围为轮成员内全部 completed 命中，旧旧 match 不限于本轮新图必配清单；§6:890。 |
| X-685-02 | 685 | GM-302 | rule/2 | 正例 | 新图须与每张旧图逐一配对，新图之间也要互相配对 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :202–206、:545–552 以无序页对生成新图×旧图和新图互配，同 PID 不同页不排除；§6:890。真实供货边界同 X-683-01。 |
| X-686-01 | 686 | GM-303 | rule/1 | 正例 | 后台继续； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :576、:647 各自接续后台任务与相似对处理，实际取得封面事实由 @B06 供货。§6:891 有前台插入后后台继续的施工断言。 |
| X-686-02 | 686 | GM-303 | rule/2 | 正例 | 抓取数据后封面缓存与相似检索持续后台执行，前台加载/下载/排列/检索最高优先 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :641–647 沿现有池的优先级，后台只走 background 并每对让步；§6:891 比较同一已占槽位后的实际竞争顺序。 |
| X-687-01 | 687 | GM-304 | rule/1 | 正例 | 即使尚未重开画师瀑布流也自动后台继续； | 给出最小正例，断言可观测结果与条款一致 | 未排除 | S-05。生产未供货态恢复可认领和 done，却没有回执或后续调度让候选走到发布及结轮。 |
| X-687-02 | 687 | GM-304 | rule/2 | 正例 | 复用已完成配对 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :166–167、:275–283，已 completed 命中直接复用。§6:892 的重启断言可观察已完成对零重算。 |
| X-688-01 | 688 | GM-319 | rule/1 | 扰动不变 | 同一画师整轮相似度检索期间持续计算保存结果，但不因每组新相似关系即时移动已显示卡片； | 改变该扰动源，断言可观测输出不变 | 已排除 | 改变 running 簇数，view 依旧只取上一完成轮簇，group 不刷新卡片；:90、:356–368、:685。 |
| X-688-02 | 688 | GM-319 | rule/2 | 既有行为保持 | 整轮真正完成时按相似簇和既定排序对整个画师瀑布流统一重排，明确不保持当前滚动/观看锚点； | 改造前后可观测输出逐项对比，差异为零 | 未排除 | S-03。:692 保留 GET 失败待办只等下次 flush，本次之后无触发时视图无全流重排或回顶。 |
| X-688-03 | 688 | GM-319 | rule/3 | 正例 | 确实重排才提示已重排，通知规则见GM-320。 | 给出最小正例，断言可观测结果与条款一致 | 未排除 | S-01、S-02。:105–110 可选对文字，:688/:692 的交错可导致同一重排通知重复，或该轮完全漏发。 |
| X-688-04 | 688 | GM-319 | rule/4 | 边界／唯一性 | 新作的入流只能按GM-324/325发布门槛执行。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 未排除 | S-07。同样的 ready 自页、unavailable 对端导致确定性证据相互冲突，(c)/(d) 的成功部分发布无法按同一权威口径执行。 |
| X-689-01 | 689 | GM-320 | rule/1 | 正例 | 相关相似度检索整轮真正结束时将完成状态与实际全流重排状态合并为唯一准确通知； | 给出最小正例，断言可观测结果与条款一致 | 未排除 | S-01、S-02。串行门只确保调用不并发，未消除串行路径上的补取与到达待办重复，也允许跨越未读轮。 |
| X-689-02 | 689 | GM-320 | rule/2 | 边界／唯一性 | 确实重排则提示检索完成且已重排，没有重排则只提示完成。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 未排除 | S-02。即便丢失轮真实置换，补取入口越过了它，通知端无法给出该轮准确文案。 |
| X-689-03 | 689 | GM-320 | rule/3 | 正例 | 不重复弹窗、不误报； | 给出最小正例，断言可观测结果与条款一致 | 未排除 | S-01。补取时等待 GET，SSE 同步入队，随后同一轮在下一次 flush 再 notify、再刷新。 |
| X-689-04 | 689 | GM-320 | rule/4 | 正例 | 部分成功先入流不代表整轮检索完成。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :248–256、:297–305 的重扫未终态和失败对分别阻止 complete，即使成功部分已合法入流；§6:894。 |
| X-751-01 | 751 | GM-013 | rule/1 | 正例 | 新绑定平台历史作品的已看状态仍按DPY历史标记点及其人工更新逻辑处理，不自动替用户标记已看。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 给新绑定平台旧作品和既有 marker，:422–426 只读取同平台日期筛选；§6:896 断言 GET 不写已看。 |
| X-752-01 | 752 | GM-040 | rule/1 | 正例 | 在图片上使用右键操作明确设置DPY历史标记点； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :696–698 显式右键有唯一确认入口，取消没有 POST；:521 在账号供货未就位时返回类型化 503 且零写。§6:897。 |
| X-752-02 | 752 | GM-040 | rule/2 | 正例 | 所勾选画师分别计算对应边界，绝不凭滚动自动修改标记。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :496–503 的勾选读面及逐画师平台边界函数接受一组画师但各算自身日期；滚动没有写者。§6:897。 |
| X-753-01 | 753 | GM-045 | rule/1 | 正例 | 多个画师更新历史标记点时各自独立处理； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :458–462 按 target 原子结算，不把另一画师放进同一应用判定。§6:898。 |
| X-753-02 | 753 | GM-045 | rule/2 | 既有行为保持 | 成功者保留，失败者可重试，不全体回滚。 | 改造前后可观测输出逐项对比，差异为零 | 已排除 | :500、:504–505 失败集可重试，成功集不进入新 computation。无边界补回页的 B5 实得 91；:898。 |
| X-754-01 | 754 | GM-046 | rule/1 | 正例 | 更新画师DPY历史标记点前需用户确认，避免误操作； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :521 缺显式确认直接 400，:697 取消无写。§6:899。 |
| X-754-02 | 754 | GM-046 | rule/2 | 正例 | 不额外构造撤销机制。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :504、:521、:697 分别封闭重试、HTTP 和 UI 表面。重试只续失败目标，不撤销已成功标记。 |
| X-755-01 | 755 | GM-092 | rule/1 | 扰动不变 | 此前抓取失败而后又抓到的作品可在重启/手动刷新后按后续补扫规则进入候选，不因原DPY边界简单漏掉。 | 改变该扰动源，断言可观测输出不变 | 未排除 | S-06。marker 与候选链已解耦，但无封面供货且引擎已构造时同一个 POST 手动请求的提交效果定义互斥。 |
| X-756-01 | 756 | GM-093 | rule/1 | 禁令反向 | 合格的补回/漏抓新图可突破已下载或历史边界的特定筛选限制，但不得突破图片尺寸等硬性准入。 | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 已排除 | :397–409、:429 与 §6:901 分别保证合格补回可突破软筛选、未过尺寸上游不产出已发布卡片。 |
| X-757-01 | 757 | GM-121 | rule/1 | 正例 | 人工更新DPY标记后不即时强制过滤掉当前瀑布流已有图片。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :521 成功 POST 不调 refresh，:902 观察同一 view 当下 items 与页码保持。 |
| X-758-01 | 758 | GM-122 | rule/1 | 正例 | 软件重启时能够恢复未完成的DPY历史标记计算。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :446–447、:504/:513 从持久 running target 续同一计算；:903 核对 DB 事务中断和恢复。真实账号输入按 §5.2 门控。 |
| X-759-01 | 759 | GM-123 | rule/1 | 正例 | 前一个历史标记计算未结束时允许提出新的标记请求，需协调处理防止旧计算覆盖新决定。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :439–441、:453–462 按决定序而非批次 ID 判较旧；:904 覆盖 C1/C2 和继承旧 seq 的迟到 C3。 |
| X-760-01 | 760 | GM-184 | rule/1 | 正例 | 同一画师同平台多个账号共用一套该画师该平台的DPY历史标记要求。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :500 的分组含 A/P 多账号，:706 marker 只有一键；:905 二次更新只留一条。 |
| X-761-01 | 761 | GM-185 | rule/1 | 边界／唯一性 | 只有该画师同平台所有已绑定账号都满足成功条件，才算完成该平台DPY历史标记更新。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 已排除 | :502–503 和 :906 检查 A/P 两账号之中一个为 false 时零 marker、都 true 时写入；真实账号供货缺口见 :845、§5.2。 |
| X-1041-01 | 1041 | G14 | rule/1 | 顺序 | 同一画师一轮相似度检索全部完成后，按Q319最终Locked规则统一更新该画师瀑布流全体卡片顺序，不保护当前正在浏览的图片或滚动位置。 | 打乱输入顺序或并发时序，断言输出顺序仍符合条款 | 未排除 | S-02、S-03。端到端相关整轮完成可能没有任何 refresh/reanchor，虽然服务端已有 completed。 |
| X-1041-02 | 1041 | G14 | rule/2 | 边界／唯一性 | 通知内容沿用既有提醒需求，展示位置按最新A01右侧固定通知栏执行，将Q301的检索完成通知与Q319的重排通知合并为一次：若本轮确实导致作品顺序发生变化，则只提示一次“相似度检索完成，瀑布流顺序已重排”； | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 未排除 | S-01。同轮补取与实时触发两次 notify。:691 对 @B08 的每键至多一次合同已被 M5 破坏。 |
| X-1041-03 | 1041 | G14 | rule/3 | 禁令反向 | 若没有发生作品顺序变化，则只提示“相似度检索完成”，不得误报已重排。 | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 未排除 | S-02。令断线遗漏的 seq5 为同序轮。队列先处理 seq6 后，seq5 的本应仅完成的通知也被跳过。 |
| X-1041-04 | 1041 | G14 | rule/4 | 禁令反向 | 不得连续弹出两次提醒，不得再弹出单独通知窗； | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 未排除 | S-01。尽管没有独立通知窗，:689 的唯一通知调用对一轮执行两次，同时刷新回顶两次。 |
| X-1041-05 | 1041 | G14 | rule/5 | 正例 | 统一右侧栏是用户明确新要求。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :685、:691 与 §5:815 将 A01 右侧固定栏落实到 @B08。当前设计未把完成提示安排到独立弹窗。 |
| X-1041-06 | 1041 | G14 | rule/6 | 正例 | 检索进行期间的相似关系计算与保存不即时调整卡片位置； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :282–296 写运行簇，:356–368 读上一完成簇，:685 禁止 group 触发视图刷新。§6:893。 |
| X-1041-07 | 1041 | G14 | rule/7 | 正例 | Q314新作品及时加入瀑布流继续有效。 | 给出最小正例，断言可观测结果与条款一致 | 未排除 | S-05。未供货的合法任务 done 且回执为零，待发布候选没有后续执行推进；:573 对成功回执的约束不容把 done 当成已入流。 |
| X-1068-01 | 1068 | RUN-02 | rule/1 | 边界／唯一性 | 仅相关整轮相似度真正结束后，统一全流重排且不保护观看/滚动位置； | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 未排除 | S-03。起点为真实完成且画师仍勾选，完成核对失败后的静默期不会进入回顶路径。 |
| X-1068-02 | 1068 | RUN-02 | rule/2 | 边界／唯一性 | 若确实重排与检索完成合并为一条通知，否则仅完成通知； | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 未排除 | S-01 和 S-02。完整文案分支只选择提示内容，补取与到达待办同时到场时次数可为零或两次。 |
| X-1068-03 | 1068 | RUN-02 | rule/3 | 正例 | 普通非该事件后台更新仍保位； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | :687、:690 把有效完成重锚与普通更新保位分开；:908 覆盖 B 的 GET 未返回前切成 A-only。 |
| X-1068-04 | 1068 | RUN-02 | rule/4 | 禁令反向 | 部分成功先发布不得宣称检索整轮完成。 | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 已排除 | :248–256、:297–305、:575 各自保证有失败残留的完成判据为假，同一运行轮没有完整完成信号。 |

## §4 自补反例（≥3 条，清单外）

| 编号 | 反例（输入 → 预期可观测错误） | 判定 | 理由 |
|---|---|---|---|
| S-01 | 游标为 4，挂载补取返回 R5，等待 R5 定轮 GET 时同一 R5 的 SSE 到达 → R5 通知与回顶各执行两次 | 未排除 | GM-320、G14、RUN-02。:692 的补取路径完成 R5 后没有删除在 GET 等待期新增的 R5 待办；:688、:927 明令下一次 flush 对待办不看游标。串行并未合并两条消费路径。 PowerShell `'let c=4,q=new Set();const n=[];const apply=s=>{n.push(s);c=Math.max(c,s)};const replay=[5].filter(s=>s>c);q.add(5);replay.forEach(apply);q.forEach(apply);console.log(JSON.stringify({cursor:c,notify:n,refreshes:n.length}))' \| node -` → `{"cursor":5,"notify":[5,5],"refreshes":2}`。 |
| S-02 | A 重连时游标为 4，断线期间漏收 R5；R6 实时 SSE 先进入待办 → R5 完成通知与动作被越过 | 未排除 | GM-301/320、G14、RUN-02。:692 先消费待办 R6 并推进持久游标，再取 >6；:520 不会返回仍未读的 R5。:692 同时禁止游标越过较小未处理 seq。 PowerShell `'let c=4;const n=[];const apply=s=>{n.push(s);c=s};apply(6);[5,6].filter(s=>s>c).forEach(apply);console.log(JSON.stringify({cursor:c,notify:n,missing:!n.includes(5)}))' \| node -` → `{"cursor":6,"notify":[6],"missing":true}`。 |
| S-03 | 最后一轮 R5 已完成、A 仍选中且页面保持挂载，定轮 GET 临时 503 后网络恢复，期间没有新 SSE／重连／挂载或勾选变更 → 只有待办残留，完成通知与全流重锚永久未执行 | 未排除 | GM-319/320、G14、RUN-02。:692 对定轮 GET 失败只保留待办等下一次 flush，:689 的定时器仅在已登记完成且视图刷新失败后启动。A2 的刷新重试不覆盖该失败点。 PowerShell `'const fact="GET_failed",laterFlushes=0,retryTimer=fact==="REFRESH_failed";console.log(JSON.stringify({pending:1,notify:0,refreshes:laterFlushes,retryTimer}))' \| node -` → `{"pending":1,"notify":0,"refreshes":0,"retryTimer":false}`。 |
| S-04 | 同画师三张已发布页 A/B/C 的封面刚可读，AB、AC、BC 三个 match 在各自 pair-completed 的 runPending 完成求值前落账 → 真实 live 簇由 0 变 1，运行中没有任何 group | 未排除 | GM-301、G15。:168–171、:283–294。轮仍未 settle，AB 的处理器等待后续页对，AC 与 BC 经同一 executor 相继落账。此时从任一回调的 before 排除本回调页对，其余两边仍连通 A/B/C，首落账的剩余边仍由 A 锚定，故各组投影 {id,members} 与 after 都相同。A01 逐组事件为零。PowerShell `'const e=["AB","AC","BC"];function signature(edges){const p={A:"A",B:"B",C:"C"};const root=x=>p[x]===x?x:root(p[x]);for(const [a,b] of edges)p[root(a)]=root(b);const members=[...new Set(edges.flatMap(x=>[...x]))].sort();return edges.length?edges[0][0]+":"+members.join("")+":"+new Set(members.map(root)).size:""};const before=e.map(x=>signature(e.filter(y=>y!==x))),live=signature(e);console.log(JSON.stringify({initial:signature([]),before,live,events:before.filter(s=>s!==live).length}))' \| node -` → `{"initial":"","before":["A:ABC:1","A:ABC:1","A:ABC:1"],"live":"A:ABC:1","events":0}`。 |
| S-05 | 未供封面，首次任务对已准入新作品无既有成功回执；按计划认领、取数后任务 done → 作品待发布、发布数零，且没有该任务失败可重入 | 未排除 | GM-304、G14 rule/7、RUN-01。:635 禁写回执，:573–575 又必须有成功回执方可发布，:576 重试入口只认失败或可认领任务；:892 只观察 claim/执行。以下对当前主库 gate 注入空的内存事实，甚至允许它先迁为 gate_pending，仍无发布。候选方案按 :573 的前置会更早停在 candidate。同一进程没有为这个 done 任务登记续办入口。 PowerShell `'import {createGates} from "./src/server/crawl/gates.js";const row={id:1,source:"P",work_id:8,release_state:"candidate"};const receipts=[];const round={status:"running"};const repo={getRound:()=>round,setRoundStatus:(_id,status)=>{round.status=status},listLatestPairReceipts:()=>receipts,listWorksByState:(_id,s)=>s.includes(row.release_state)?[row]:[],setWorkReleaseState:(_id,s)=>{row.release_state=s},countPendingWorks:()=>Number(!row.release_state.endsWith("released"))};const g=createGates({repository:repo});g.markScanComplete(1);const r=g.applySimilarity(1);console.log(JSON.stringify({receipts:receipts.length,published:r.released.length,pending:r.pending}))' \| node --input-type=module -` → `{"receipts":0,"published":0,"pending":1}`。 |
| S-06 | 封面提供方未就位但 crawl engine 已构造，用户单次 POST /api/waterfall/refresh、intent=manual、有合法 viewId → 同一请求无法确定是否提交补扫 | 未排除 | GM-092。:471–474、:747 把手动补扫供给接到已构造引擎，:635、:900 按未供封面分支要求零调用、零新增任务。:32 与 :464 把候选提交路径写为 M5/@B04，:900 写为待 @B06。两个合同在同一合法装配态给出不同输出。 PowerShell `'const manual=true,engine=true,cover=false;console.log(JSON.stringify({via471:Number(manual&&engine),via635:Number(manual&&engine&&cover)}))' \| node -` → `{"via471":1,"via635":0}`。 |
| S-07 | 历史重扫已取尽，成功行 S 有回执，F 自页 ready、F 的必要页对另一端 unavailable、已落 cover_unavailable → 同一例外资格一处拒绝 S，另一处允许 S 先发 | 未排除 | GM-324/325、RUN-01。:573 前置明写证据按 F 自有页现态，全部自页 ready 只认两端 ready 的 undecodable；同一行新增的真值表称任一端 unavailable 即真，:894 的 `688-04 共享谓词同真` 又明确锁定 peer unavailable 应真。若按前文，(d) 被拒；按后文，(d) 允许。R7 引同一名字仍不能消除两套定义。 PowerShell `'const self="ready",peer="unavailable",reason="cover_unavailable";console.log(JSON.stringify({byOwnPages:self==="unavailable"\|\|(self==="ready"&&peer==="ready"&&reason==="undecodable"),byAnyEnd:[self,peer].includes("unavailable")}))' \| node -` → `{"byOwnPages":false,"byAnyEnd":true}`。 |

## §5 结论

B05M5_PLAN_REVIEW: FAIL/8
