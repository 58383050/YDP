# B09 施工方案一审增量 r7

FIRST_REVIEW_INCREMENTAL_R7: 逐条复判二审增量 r4 三条阻断（R3-B01／R3-B02／R3-B03）对整改 r7 的闭合性，并对 r4 已审基线做回归面与 I1—I4。判据回 `artifacts/B09/rule-table.md`、`D:/tmp/b09-obligations.md` 原文与源码公开签名。本轮实测为指纹、基线还原、字节差异归属、义务段对照与源码签名核对，未运行构建、产品测试或提交。

## 1 候选指纹

| 对象 | 实测 | 与派单口径 |
|---|---|---|
| `artifacts/B09/plan.md` 整文件 | 90449 B / 698 LF / SHA-256 `32d07af54ae93bb0609f442199acdf3945cd3ecc5bd13333e3723dc3e3041d7f` | 一致 |
| 正文（去末行及前导 LF，即不含结尾 LF） | 90339 B / 697 行 / `69f846e8c74d45ef6b0780df2563ef289081bff3c84355e5a59b62622edaa877` | 一致 |
| 末行自指（正文含结尾 LF） | 90340 B / 697 LF / `80a8636d45b4daa7dd4a2a4aea1700f474e1f7ed0e2d33d62d2b156baa0d5945` | 一致 |
| §8.2 命令复现（`:686—697`） | `bytes=90340 lines=697 sha256=80a8636d…` | 与末行逐字段相等 |

记录卫生：CR＝0、BEL＝0、U+FFFD＝0、其余 C0＝0，UTF-8 无 BOM；`PLAN_B09: DONE` 独立记录仅末行 `:698` 一处（`:690` 是 §8.2 命令文本内的引用）。残留机检复测：`no_attribution_evidence`＝0、`receivedAtMs`＝0、`createCandidateVerifier({ httpGet })`＝0。

## 2 三条阻断逐条复判

### R3-B01 作者关系证据定位 · 闭合

**反例不满足任何 matched 条件。** matched 的充分条件在三处同口径写死：本次请求 `finalUrl` 与解析元数据所在文档同一 URL、`redirectedOffDomain === false`、该文档按 `originalUrl` 作品号锚点（`illust.{workId}`）的作者元数据与 identity 双字段一致（`plan.md:249—252`）。Bob 作品页＋评论区出现 Alice 与 `/users/123` 的反例：作者元数据取自 `illust.{workId}` 作者区块，评论区同名/同 uid 链接不改变该字段（`:234—235`），第三项绑定不成立 → `author_not_attributed`（`:257`）；`§6.2` 段5 原样重走该反例输入并给出用例名「523 同名非作者区链接不核实」「523 作者元数据命中核实」（`:581`）。

**正例在案且唯一。** 证据源唯一＝作品页 SSR 作者元数据 `<meta name="preload-data">` content JSON 的 `illust.{workId}.userId/userName` 双字段一致（`:231—237`）；匹配规则只消费这两个字段（`:236`）；唯一正例＝本次响应落点文档的当前作品作者元数据命中（`:258—259`）。职责行同口径且无第二读取面：`policy.js` 行登记 WORK_PAGE_FORMS 为「作品页形态＋作者关系证据提取」一对规则、verify.js 归属核对前置（`:492`）；`verify.js` 行为唯一实现＋同一证据定义（`:487`）；`§2.5` 定稿行同口径（`:228—230`）。作者元数据仅由 verify.js 经 WORK_PAGE_FORMS 提取规则读取，无第二读取面。

**未登记平台走 `not_verifiable_platform`。** 前置判定顺序固定「未登记先于形态」，未登记唯一出口＝核验器 `not_verifiable_platform`，经 runner 写入 attempt 在正常链路留证，assess 层无第二未登记分支（`:238—242`）；`§6.2` 段5 与 S-20 同口径（`:581`、`:667`）。生产调用路径成立：`selectVerifyTarget` 可归属条件只剩「originalUrl 非索引链＋identityKey 为 `uid:*`」，不做形态过滤（`:155—165`）；判定步骤 5 明文「主页/未登记平台候选凡具 `uid:*` key 一律进入回查、由核验器前置判定拒核并随 attempt 留证，不在本步被吞掉」（`:172—176`）；runner 对 target 调 `verifier.verifyCandidate`（`:298—300`）。r4 的 Twitter 反例（名＋UID 齐备）现在走：`uid:twitter:*` 入选 → 核验器前置判定 `not_verifiable_platform` → assess 步骤 7 判 `index_only`。

**形态判定单点、无双判定。** 「选谁核」＝selectVerifyTarget（仅 uid:*\＋非索引链）；「怎么核」＝verify.js 前置判定（`:158—161` 明文「同一形态不再做两道前置过滤」）；上层已保证的 uid 入选不变量不再被核验器重复校验——`no_attribution_evidence` 已删（全文 0 命中），核验器拒核族仅 `not_verifiable_platform/not_work_link/channel_unavailable/page_unreachable/redirect_off_domain/author_block_missing/author_not_attributed`（`:240—258`）。

### R3-B02 稳定 UID 来源优先级 · 闭合

**标准正例。** Sauce `data.member_id='123'` ＋ `/artworks/900001`：`author.platform` 由结果条目自身声明（`header.index_id` 官方索引映射，不从 ext_urls 或候选其它链接主机推断，`:132—136`）；identityOfCandidate ① 生效条件＝uid 与 platform 出自同一条目且 platform 在身份主机映射内 → `uid:pixiv:123`（`:191—194`）。断言载体：`§6.1` 段7「522 saucenao标准pixiv正例uid入key」（`:566`）、`§6.3` 段5「524 Sauce标准正例进已核实组」（`:594`）。

**三条反例按既有 key 规则分流。** 同 UID 异显示名 → 同 key 不判冲突、同组且 name 取首条留证据（`:163—164`、`:594`）；同名异 UID → 不同 key 判冲突、不核实（`:594`「524 同名异UID不并组」）；缺 UID → ①②都不可得 → `name:<platform>:<name>` 仅展示/冲突标记、不参与核实归组（`:209—214`、`:195—197`；「523 无UID候选不进入核对分支」，`:581`）。

**`/artworks/{id}` 不作 UID 来源。** 明确不解析为 uid（官方语义作品 ID≠用户 ID，pixiv help 235645647）：`:204`、② 不可得清单 (c)（`:212`）、S-21（`:668`）。

**传递链单点。** identityOfCandidate 为唯一身份构造点，判定/冲突/展示/回查参照共用同一实现与同一输出（`:188—190`）；② 生效的 uid 写进本函数输出，runner 不拿候选原 author.uid 绕过（`:207—208`）；verify.js 的 identity 入参＝该函数同一输出、不读候选原 author 字段二次解析（`:226—227`）；runner 回查参照行同口径（`:298—300`）。r4 的消费端缺口（URL 分支读取字段未钉明、回查拿原候选 uid）由构造上消除。

**跨来源猜绑反例闭合。** r4 红例（`member_id='123'`＋`ext_urls=[Twitter 作品链接, Pixiv /artworks/900001]`）在现文下 platform 恒由条目自身声明＝pixiv，两种链接顺序同得 `uid:pixiv:123`（`:133—136`、`:186—188`）；S-21 替代列收录「按所选链接主机赋平台：ext_urls 顺序颠倒即翻 key」红例（`:668`）。

**`redirect_off_domain` 非不可达分支。** 真实输入形态＝登记作品 URL → 302 → 未登记域 200 末页（`:253—255`）；传输现实成立——`src/server/platform/http-get.js` 实测 `redirect:'follow'`（`http-get.js:57—59`）且返回 `finalUrl`/`redirectedOffDomain`（`http-get.js:65—92`）；用例名承载＝「523 跨域跳转落点不核实」（`:581`）。

### R3-B03 通道装配统一路线 · 闭合

**路线唯一。** 顶层 `import` ＋ 工厂不收通道参数，一种写法：httpPostForm/retryAfterMs 由 iqdb/saucenao/yande-md5 顶层 import、httpGet 由 verify.js 顶层 import（`:67—73`）；verify.js 装配行同口径（`:224—225`）；S-02 四模块统一（`:649`）。

**白名单四行符号面逐行一致。** `§6.6` 出网白名单行实文：`adapters/yande-md5.js`（`retryAfterMs`；`httpGet` 经 moebooru）、`adapters/iqdb.js`（`httpPostForm`、`retryAfterMs`）、`adapters/saucenao.js`（`httpPostForm`、`retryAfterMs`）、`verify.js`（`httpGet`）——无遗漏无多余，与机检命令绑定（`:636`）；`§4.1` 两行职责同步补 `retryAfterMs`（`:483—484`）。

**工厂实参与返回形状同调用点一致。** `createCandidateVerifier() -> 实例 { verifyCandidate({ originalUrl, identity: { platform, name, uid } }) }`（`:223`）；main 行无参装配、返回实例 `{ verifyCandidate }`（`:503`）；runner 行「verifier＝RS/VERIFY 实例 createCandidateVerifier() → { verifyCandidate }，回查参照＝identityOfCandidate 输出」（`:298—300`）。三处同一形状。

**既有缺省式显式声明。** `probe-runner.js` 的 `fetchGet = httpGet` 注入缺省式属 B04 既有文件模式，本批不沿用不改动、不出现第三种装配形式（`:72—73`、S-02 `:649`）；源码实测 `src/server/account-health/probe-runner.js:17` 即该缺省式。

**空读者消失。** 必传 `{ httpGet }` 形参删除（全文 0 命中），顶层 import 为真实消费（`:69`「真实消费、不复制换算、无未用注入参数」）；S-02 替代列写明「顶层 import 沦为空读者」的失败机理（`:649`）；`§6.6` 把 verify.js 的 `httpGet` 列入机检白名单。

## 3 回归面

**基线还原（字节级）。** r4 所审版本无独立快照，取整改 r7 会话日志 `D:/tmp/b09fix7.err` 末段累计 `git diff`（a 侧 blob `2c8df09b…`，b 侧 blob `36717e1b…`），逆应用其 19 个 hunk 还原基线：82263 B / 642 LF / SHA-256 `20c280a528c0ef47f1811ab63793bf7f1a4a32358d3c43ead0cf00d3202cc298`，与 r4 报告 §1 指纹逐字段相同；当前文件的 git blob sha1 独立实算＝`36717e1b017bb581b69fbcfa1a06293b0f69a8fb`，与该 diff b 侧一致，diff 两端均经指纹锚定。

**差异归属。** `git diff --no-index --numstat`＝109 增 / 53 删；`-U0` 共 31 个 hunk，逐个归属全部落在整改 r7 申报面内：

| 归属 | hunk（基线行 → 现行行） |
|---|---|
| R3-B01 | `:148—150→:156—161`、`:153—154→:164—165`、`:162→:173—176`、`:192→:229—230`、`:198→:236`、`:200—203→:238—245`、`:206→:249—255`、`:208—212→:257—263`、`:525→:581`、`:538→:594`、`:611→:667` |
| R3-B02 | `:106→:109—110`、`:128→:132—136`、`:172—174→:186—195`、`:179—181→:200—218`、`:183—186→删除`、`:552→:608`、`:612→:668` |
| R3-B03 | `:67—70→:67—73`、`:72—73→:75—76`、`:190→:223—227`、`:247→:298—300`、`:427—428→:483—484`、`:447→:503`、`:580→:636`、`:593→:649`、`:620→:676` |
| O-R4-02 | `:307→:360`、`:309→:362—363`、`:316→:370—371`、`:334→:389—390` |
| 指纹/末行 | `:642→:698`（§8.2 命令 `:690` 同步） |

31/31 hunk 与整改 r7 报告「落在哪」清单一一对应，无越出申报面的业务改动；未列行与基线逐字节相同（还原基线＋逐 hunk 逆应用全程校验）。

**不变项实测。** 依赖方向：`§5` 依赖顺序表与实施顺序零 hunk；`§8.1②` 的依赖边（routes→runner/grouping/repository、runner→sources/assess/state/verify、sources→adapters）逐字未动，仅白名单口径短语更新。状态持有者表：`§3`（基线 `:395—416`）零 hunk。`[选择]` 字面标记 3→3（现行 `:642`、`:644`、`:663`）；S-01、S-03—S-19 逐字节相同。记录卫生见 §1。

**回归结论：PASS。**

## 4 I1—I4

| 项 | 结论 | 核对结果 |
|---|---|---|
| I1 改动完备性 | PASS | 三条阻断＋O-R4-02 的全部申报落点均在 §3 hunk 表内（逐条列出见 §2 各阻断）；应改未改＝无：r4 指认的 selector 形态过滤（`:155—165`）、未登记出口（`:238—242`）、落点绑定（`:249—255`）、UID 平台绑定（`:132—136`、`:186—188`）、URL 分支读取字段（`:200—208`）、verify 工厂签名/返回形状（`:223`、`:503`）、白名单符号面（`:636`）全部落改。 |
| I2 红→绿复现 | PASS | B01 Twitter 未登记反例 → `:155—165`＋`:172—176`＋`:238—242`＋`:298—300` 转绿；302 落点反例 → `:249—255` `redirect_off_domain` 转绿；Bob 评论区反例维持拒核（`:234—235`、`:257`、`:581`）。B02 跨平台红例 → 条目自身声明平台（`:133—136`、`:186—188`）转绿；消费端缺口 → 单点输出（`:207—208`、`:226—227`）转绿；标准正例/三反例分流维持（`:191—194`、`:163—164`、`:209—214`）。B03 必传形参红例 → 无参工厂＋顶层 import（`:223`、`:503`、`:649`）转绿；白名单符号面 → `:636` 转绿；probe-runner 模式声明 → `:72—73`。均为方案级静态推演＋源码签名实测。 |
| I3 消费端反证 | PASS | 具名消费方且唯一：`not_verifiable_platform`/`not_work_link`/`redirect_off_domain`/`author_block_missing`/`author_not_attributed` 由 verify.js 前置判定产出、经 runner 写入 attempt、assess 步骤 7 消费，未登记出口唯一（`:240—242`）；`identityOfCandidate` 消费方＝selectVerifyTarget（uid:* 判定）、grouping.js（key）、verify.js（identity 参照）、runner（回查参照），无第二映射表；`httpPostForm`＝iqdb+saucenao、`retryAfterMs`＝三适配器、verify 顶层 `httpGet`＝真实消费，`§6.6` 机检逐行钉死（`:636`）；`createCandidateVerifier`＝main 唯一调用（`:503`）、`verifyCandidate`＝runner 唯一调用（`:298—300`）；WORK_PAGE_FORMS 读者＝verify.js 前置判定唯一（`:492`）；`saveSourceBackoff` 新签名读者＝runner 响应路径（`:360—363`）。无空读者、无无调用方公开面。 |
| I4 增量资格 | PASS | 31 个 hunk 全部为三条阻断整改、O-R4-02 闭合或指纹记录；义务段结构（§6 五张表的段号、断言、用例名骨架）未改，仅申报行更新；原需求、seq 归属、主状态取值、依赖方向、状态持有者、`[选择]` 计数均未动。无未审面夹带。 |

## 5 观察清单

- **O-R7-01｜`§2.4` 路线注释的集合式措辞可读出歧义。** `:67—68`「httpPostForm/retryAfterMs 由 iqdb/saucenao/yande-md5 顶层 import」按字面可误读为三模块各 import 两符号；权威逐行面在 `§6.6`（`:636`），且 `:75—76` 显式指向它、`§6.6` 机检会拦住 yande-md5 多余的 `httpPostForm` import，故不构成可达反例，不阻断。该措辞在 r4 已审版本已存在、r4 未列为阻断，本轮不升阻断；建议后续轮次把该句改为按模块列出符号面，与 `§6.6` 同形。

## 6 五项最高要求逐条表态

1. **功能完整：** 满足。本轮只判方案面：三条阻断涉及义务段（522-7、523-4/5、524-5、525-5）在 `§6` 各有落点与断言名——「522 saucenao标准pixiv正例uid入key」（`:566`）、「523 未登记平台留证不核实」「523 跨域跳转落点不核实」「523 同名非作者区链接不核实」「523 作者元数据命中核实」「523 无UID候选不进入核对分支」（`:581`）、「524 Sauce标准正例进已核实组」「524 同名异UID不并组」「524 同UID异显示名同组」（`:594`）、「525 既有画师按稳定身份定位」（`:608`）。不判施工。
2. **模块化：** 满足。形态判定单点移入 verify.js（选谁核/怎么核边界清楚，无双判定）；身份构造单点 identityOfCandidate、无第二映射表；通道装配唯一写法＋白名单四行符号面逐行钉死；无新增 extends、无新增未登记全局可变状态（`§3` 零改动）；本轮未产出超 20 KB 代码文件。
3. **禁止补丁套补丁：** 满足。三处改法均落回既有职责段（selectVerifyTarget／verify.js 契约／identityOfCandidate／白名单／S-02），无覆写、旁路或兼容层；删 `no_attribution_evidence` 是消除对上层不变量的重复校验。
4. **禁止给不存在的东西加判定、校验：** 满足。`not_verifiable_platform` 有真实生产调用路径并随 attempt 留证；`redirect_off_domain` 有真实输入形态与用例名；删 receivedAtMs 无读者参数；核验器不再重复校验 uid:* 入选不变量。
5. **必须留下良好的修改空间：** 满足。新增可核平台仍只需 WORK_PAGE_FORMS 一对规则＋身份主机映射一行；UID 生效/回落条件集中在 identityOfCandidate 一处清单；通道装配加模块按同一写法加一行白名单；落点绑定/身份 key/窗口截止各只有一处权威表示。

B09_PLAN_FIRST_REVIEW_R7_INCREMENTAL: PASS/1
