§0 送审件哈希复算

以下 12 项 SHA-256 前 12 位全部与整改 r6 §0 一致：

src/server/main.js：fdd88769e48a
src/server/platform/port-pool.js：fa2a22f462d0
src/server/platform/port-qualification.js：cd033d35efd0
src/server/platform/works/backfill.js：a5abd7ba1099
src/server/platform/works/admission.js：7717d86bd2b2
tests/unit/platform/port-pool.test.js：e5ce7aaa26e1
tests/unit/platform/port-qualification.test.js：0a0654b81452
tests/unit/platform/works-admission.test.js：6c36a592e97d
tests/integration/platform/port-qualification.test.js：41025bc1dbfe
tests/integration/platform/row13-cross-source.test.js：a950087b4532
artifacts/B02/fill.json：bdd50bf79de7
artifacts/B02/rule-table.md：15df69650850

报告哈希：
code-fix-report-r6.md：d7c18cd2ae67
code-first-review-r7.md：052efd869199
second-review-r3.md：08761001a689

冻结三卷按顺序拼接：
b5069e952714cb6573411a0450f6acabb37f46c231cb975efc746f389182c815

acceptance CSV：242532 字节，SHA-256：
b4e5fae55b98a8d30ad531411c34a175aee9cd39ffc7e1033bc96f3cda4532d2
与 r3 留存值完全一致。

本次审核未写入文件。其他禁改范围缺少 r6 开始前的独立快照，不能仅凭当前 git 状态证明作者历史零触碰；未将 B03 M5 的 src/web、tests/e2e 在途改动归责 B02。


§1 R3-B01…B04 逐条闭合判定

R3-B01：代码修复成立；73 行字节边界尚未独立复证。

a. port-pool.js:52 为 exitKey:null；switchPort:266 只读取已登记出口并过滤 null。全 src 固定字符串搜索 exit:${，0 命中。

b. exitSharedWithOtherAccount:95—109 三态正确：
无状态或未登记返回 null；
与其他账号合格口共享返回 true；
已登记且不存在上述共享返回 false。
独立内存探针验证了 null、false、true，以及同账号 false。

c. port-qualification.js:82—83 是该查询的唯一生产调用点：
exitShared 为 null 时 isolation 保持 null，不会变成 true。
setExitMapping 仍无生产调用，tests=12；这一事实未被读链建立消除。

d. 结构性判定见 §2。

e. 当前 seq 92/1083 均指向 seq 239/B04，自指已删除，引用原文属实，status 均为“未实现”。75 行 rule-table 已在内存重建，逐行与现件一致。

但未取得 r5 fill.json 或旧版两个 ev 完整文本，不能独立重复一审的 a0efc6800573 还原验证。
本次剥离六行 r5 追加文本，精确得到 r4 哈希：
6841a4bb5a5f3f59583f11d4bbd1f64e4e1aa6ec11618ca18dd88cc17226cc5e
这支持原有基线未被改写，但不足以证明其余 73 行相对 r5 逐字节未变，尤其不能排除另四行 r5 追加段发生变化。不得将一审结论转述为本次独立实证。

R3-B02：按当前派单移出代码轮阻断，列入回填轮待办，不因 CSV 未勾满判 FAIL。

R3-B03：闭合。

backfill.js:46、50、70：
失败为 pages:null、pagesPending:true；
成功空数组为 pages:[]，不携带待定标记。

admission.js:115—129：
待定分支先于版本比较返回，不插版本行、不计 versioned。
:147—151 对零插行返回 revisited，不能返回 versioned。

本次通过标准输入执行内存 SQLite 探针，直接使用生产 admission、backfill、recordFetcher、portPool，结果：

P1 已有两页作品取页失败：
work_linked_page_pending；versionIds=[]；
versioned=0；pagePending=1；版本行仍为 2。

P2 页集合规模不等，但提交页没有新事实：
revisited；版本行仍为 2。

P3 三连回归：
independent → versioned → revisited；恰 2 行。

P4 p0 未变、p1 变版：
仅插 p1，resolution=220x220；累计 3 行。

另验成功空数组仍为 pages=[]。全部断言通过，未创建脚本或数据库文件。

R3-B04：闭合。

整改报告 §3 三项更正与现源码一致：
login.js:42 确为非 200 状态转换；:49 为 D.loginPath。
两处默认出口假定已删除。
零插行误报及失败取页路径已由上述探针复核。
一审 r7 明确按 login.js:42 复核，纠正了 r6 错引。


§2 R3-B01(d) 结构性专判

明确结论：合规分批承接；不代表当前 Pixiv 整链功能已经完整。

原件 G_CURRENT_EFFECTIVE_CLEAN.json，seq 239、G-CAND-251 明文要求：
“节点数/可验证IP不足，端口必须标为不可用或待确认并暂停相关请求，不能假装满足8口”；
并要求路由切换前后验证 IP 冲突、保存冲突证据。

BATCH_PLAN.csv 明确将 seq 239 归 B04。SCHEDULE.md §2:38—40 允许登记移交后，由接收批取得移交部分的最终证据。本轮登记已指向真实存在、职责相符的目标，隔离判读已有生产读链，未登记时也没有伪造合格，因此可接受为本轮代码承接。

原件末句“仅归档约束，不实施代码更改”是当时实施状态注记，不能作为免除实现义务的依据；本判定依据是规则职责、正式批次归属和已登记移交。

若不登记任何出口，当前 B02 Pixiv 抓取链在真实环境不可用。
生产核验得到 isolation=null，所有口不合格；本次探针得到：
outcome=no_eligible_port，tried=[]，业务回调调用次数为 0。

因此，当前完整生产功能尚未成立，不能据此宣布 B02 独立可用或整批收口；但在当前代码轮允许跨批移交的边界内，不单独构成代码 FAIL。B04 必须交付真实观测登记及最终运行证据。

相对 r3：
已变化：默认假定删除；登记事实接入生产读链；承接目标从自指改为 seq 239/B04。
未变化：生产观测登记调用仍不存在；没有出口登记时生产抓取仍不可用。


§3 阻断清单

R4-E01：必须独立复核的 fill 字节边界证据未齐。

要求是自行证明“除 seq 92/1083 的 ev 外，其余 73 行逐字节未变”。当前仅有 r5 哈希及一审还原声明，缺少可供本次还原的旧版文本，尚未完成该项。

这不是认定 73 行已经被改动，而是本次不能签署“已独立验证”。需提供既存 r5 fill.json 只读快照，或旧版两个 ev 完整文本；本次已提出请求，出报告时尚未取得。

计阻断 1 项。


§4 观察项

指定机检独立复跑末行：

node tools/verify-batch-table.mjs B02
PASS BATCH-TABLE B02
统计：未实现 71 / 不涉及 4

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-readers.mjs
PASS ZERO-READER keys=542
判定：ZERO_READER 0 / TEST_ONLY 87 / 通过 455

需求包额外核验：PASS_PACKAGE_CHECKS_ONLY，102 文件，zip_compared=true。

指定域测试已尝试执行，实际汇总为：
ℹ tests 177
ℹ pass 90
ℹ fail 86
ℹ cancelled 0
ℹ skipped 1

退出码 1；临时目录创建遭只读沙箱 EPERM 拒绝。不能将此结果写成 176 pass/0 fail，也不能据此认定产品出现 86 项回归。四条重点路径已通过内存探针补验；完整域测试绿结果本次未复证。未运行全量 npm test。

回填轮待办：以下 22 行均须逐行补实现位置、实际证据、状态，再完成回填两审。本轮不因其未勾满阻断：

CSV 行 10：G-CAND-09
CSV 行 14：G-CAND-17
CSV 行 50：G-CAND-54
CSV 行 61：G-CAND-65
CSV 行 66：G-CAND-71
CSV 行 77：G-CAND-82
CSV 行 89：G-CAND-94
CSV 行 91：G-CAND-96
CSV 行 92：G-CAND-97
CSV 行 93：G-CAND-98
CSV 行 94：G-CAND-99
CSV 行 95：G-CAND-100
CSV 行 96：G-CAND-101
CSV 行 97：G-CAND-102
CSV 行 98：G-CAND-103
CSV 行 99：G-CAND-104
CSV 行 100：G-CAND-105
CSV 行 101：G-CAND-106
CSV 行 102：G-CAND-107
CSV 行 103：G-CAND-108
CSV 行 104：G-CAND-109
CSV 行 105：G-CAND-110

另保留观察：RUN-04 的 index 定位旧误差、429 不足以单独证明资源授权，以及 B04 真实出口登记后的整链验收。


§5 五项表态

1. 功能完整：重点行为修复通过独立内存验证，75 条覆盖未丢；生产整链仍待已登记依赖。73 行字节边界未独立复证，本轮证据不足以签 PASS。
2. 模块化：本轮改动保持 qualifier→pool 单向依赖，准入与获取职责明确，领域可脱离 UI 验证。
3. 禁止补丁套补丁：所审改动落回既有职责，未发现覆写链、旁路或第二套业务实现。
4. 禁止给不存在的东西加判定、校验：未登记出口保持未知，失败取页不伪装成功，零插行不虚报版本；登记写入口按 §2 接受为承接接口。
5. 必须留下良好的修改空间：出口登记由池持有，隔离判读、版本准入各在既有职责内收敛；未发现本轮新增多处事实维护。

FINAL: FAIL / 1