# B09 方案整改 r7（二审增量 r4 FAIL/3 → R3-B01／B02／B03 闭合）

对象：`artifacts/B09/plan.md`（整改前整文件 82263 B / 642 LF / `20c280a528c0ef47f1811ab63793bf7f1a4a32358d3c43ead0cf00d3202cc298`；正文口径 82153 B / 641 / `abb27ae2545fce524c5c3e39d48cd11539ff9ea7847e6fe62ba78e05c04ea6cc`）。本轮按 R3-B01→B02→B03 顺序逐条 apply_patch 落盘，每条阻断一次（或分两次紧邻）写盘并随即追加本报告对应节；另闭合 O-R4-02。允许写面＝候选＋本报告，其余目录只读；未运行构建、产品测试或提交。

## R3-B01 作者关系证据定位闭合

- 落在哪：`plan.md` §2.5 `selectVerifyTarget`（可归属候选改为「originalUrl 非索引链＋identityKey 为 uid:*」；作品页形态判定整体移出本函数，形态门槛唯一设在 verify.js 前置判定）、§2.5 判定顺序步骤 5（可归属候选为空只覆盖 uid 缺席/平台未识别；主页与未登记平台候选凡具 uid:* key 一律进入回查）、§2.5 verify.js 契约（`createCandidateVerifier() -> 实例 { verifyCandidate({ originalUrl, identity }) }`；前置判定顺序＝未登记先于形态：未登记平台 → `not_verifiable_platform`、已登记平台非作品形态 → `not_work_link`；GET 后新增落点绑定——matched 充分条件＝本次请求 finalUrl 与解析元数据所在文档同一 URL（解析只消费本次响应 body）＋`redirectedOffDomain === false`＋originalUrl 作品号锚点元数据双字段一致；新增 `redirect_off_domain` 拒核分支；删除 `no_attribution_evidence`——uid 缺席候选由 selectVerifyTarget 挡在核对分支之外，核验器不再重复校验上层已保证的不变量，判定要求 4）、§6.2 段5（理由枚举同步：`not_verifiable_platform` 标注唯一未登记出口＋正常链路留证、新增 `redirect_off_domain` 反例语义、uid 缺席改为不进入核对分支；载体新增用例名「523 未登记平台留证不核实」「523 跨域跳转落点不核实」）、§6.3 段5（归属核对断言补落点绑定）、S-20（证据定义补落点绑定与未登记唯一出口；替代列补「按请求 URL 判形态后只看响应码与正文」反例）。
- 怎么算：①同一作品形态不再被 selectVerifyTarget 与核验器各过滤一道——形态匹配只发生在核验器前置判定，未登记平台的缺席原因（`not_verifiable_platform`）不再被前置过滤吞掉，且该分支有真实生产调用路径（runner 对 uid:* 候选回查 → 核验器产出 → attempt 留证 → assess 步骤 7 消费）；②matched 的充分条件写死为「本次请求 finalUrl＝被解析文档 ∧ 未跨域跳转 ∧ 落点文档按 originalUrl 作品号锚点的作者元数据与身份参照双字段一致」——`src/server/platform/http-get.js` 公开的 `finalUrl`/`redirectedOffDomain` 进入匹配条件，假站 302 落未登记域的同构元数据页被 `redirect_off_domain` 拒核；③未登记平台唯一分支＝核验器 `not_verifiable_platform`（assess 层无第二未登记出口）；另一条（selectVerifyTarget 按形态过滤 → 步骤 5 index_only）不成立——它正是 r4 指认的「后一层缺席原因被前一层吞掉」缺陷，且使 §6.2 段5/S-20 已承诺的 `not_verifiable_platform` 失去生产调用路径。身份参照只来自 `identityOfCandidate` 单一构造点（与 R3-B02 同一函数），未新增第二套作者判定函数。
- 红→绿：红例＝登记作品 URL 经 302 落到未登记域的 200 末页（含请求作品号同名同 UID 元数据）——旧文按请求 URL 判形态＋2xx＋双字段一致即 `matched:true`；现按落点绑定判 `redirect_off_domain` 拒核，转绿。绿例（保持）＝真实作者 Bob 的作品页、评论区出现 `Alice`＋`/users/123` 链接、候选 Alice/123——作者元数据不因正文出现同名/链接而改变，仍拒核；未登记 Twitter 候选（具 uid:* key）现在经回查分支产出 `not_verifiable_platform` 并随 attempt 留证，r4「无生产调用路径」反证闭合。

## R3-B02 稳定 UID 来源优先级闭合

- 落在哪：`plan.md` §2.4 yande 行（作者候选补 `author.platform='yande'`——平台由来源条目自身给出）、§2.4 saucenao 行（`author` 补 `platform`：由结果条目自身声明，`header.index_id` 按官方索引表映射（pixiv 索引条目→'pixiv'、twitter 索引条目→'twitter'），不从 ext_urls 或候选其它链接主机推断；身份映射外索引条目 UID 不生效）、§2.5 `identityOfCandidate` 重写（身份平台唯一来源＝候选来源条目自身声明；本函数声明为唯一身份构造点；①生效条件＝uid 与 platform 出自同一条目且 platform 在身份主机映射内；②读取字段钉死为 `originalUrl`——`/users/{数字}` 且主机平台＝身份平台时生效、`/artworks/{数字}` 明确不解析、主机平台≠身份平台不解析；①②都不可得的回落条件逐条列举 (a)—(c)/(a)—(d)；②生效的 uid 写进本函数输出，回查参照消费同一输出）、§6.4 段5（UID 来源改为「identityOfCandidate 单点输出——生效条件＝UID 与其来源平台一致」）、S-21（选择列按①②＋读取字段＋回落条件重写；理由列补「跨链接推断必产生无证据绑定」；替代列补「按所选链接主机赋平台：ext_urls 顺序颠倒即翻 key」红例）。
- 怎么算：UID 只在与其来源平台一致时生效——平台由该来源条目自身给出（Sauce 条目的索引归属、yande 候选的本站归属、②情形下由 `/users/{数字}` 链接自身主机给出），不由候选其它链接（ext_urls/originalUrl 主机）推断；`/artworks/{id}` 永远不解析为 uid（官方语义作品 ID≠用户 ID）；缺 UID 时按逐条回落清单判 `name:<platform>:<name>`（仅展示/冲突标记）。身份构造仍只有 `identityOfCandidate` 一个点：分组吃 key、回查吃同一函数输出的 {platform,name,uid}，verifier 不再拿候选原 author.uid 第二次解析——r4「:150 拿 null 原候选 UID」消费端缺口由构造上消除。
- 红→绿：红例＝同一 Sauce 结果 `data.member_id='123'`（指向 Pixiv 作品作者）＋`ext_urls=[Twitter 作品链接, Pixiv /artworks/900001]`——旧文按所选链接主机赋平台，取 Twitter 链接得无证据的 `uid:twitter:123`、颠倒两链接得 `uid:pixiv:123`，同一用户字段产出两个 key；现 platform 由条目自身声明，两种顺序同得 `uid:pixiv:123`，转绿。绿例（保持）＝Sauce 标准形状（`originalUrl=/artworks/900001`＋`data.member_id='123'`）→ `uid:pixiv:123` → 回查收到同一身份参照 → 核实后按该 key 分组；同名异 UID / 同 UID 异名 / 缺 UID 回落 name key 的分流规则不变。

## R3-B03 通道装配统一路线闭合

- 落在哪：`plan.md` §2.4 通道依赖统一路线注释（写死二选一中的 (a)：本批新增模块一律「模块顶层 import 通道导出、工厂/函数不收通道参数」一种写法——httpPostForm/retryAfterMs 由 iqdb/saucenao/yande-md5 顶层 import、httpGet 由 verify.js 顶层 import；显式声明既有 `account-health/probe-runner.js` 的 `fetchGet = httpGet` 注入缺省式属 B04 既有文件模式，本批不沿用不改动，不出现第三种装配形式）、§2.5 verify.js 签名（`createCandidateVerifier()` 无通道参数 → 返回实例 `{ verifyCandidate({ originalUrl, identity }) }`——factory 实参与返回形状同时定稿，:247 的 `verifier.verifyCandidate` 调用形状成立）、§2.6 runner 流程行（verifier＝RS/VERIFY 实例、回查参照＝identityOfCandidate 输出）、§4.1 iqdb/saucenao 两行（职责列补 `retryAfterMs` 顶层 import）、§4.2 main 行（`RS/VERIFY`＝`createCandidateVerifier()` 无参装配，与 :447 调用形状一致）、§6.6 白名单（四行符号面逐行对齐实际 import：yande-md5=`retryAfterMs`＋GET 经 moebooru、iqdb/saucenao=`httpPostForm`＋`retryAfterMs`、verify=`httpGet`）、S-02（选择列扩为四模块统一顶层 import＋verify 工厂无参＋probe-runner 模式声明；替代列补「verify.js 保留 `{ httpGet }` 必传形参」的失败机理）、§8.1 ②（白名单口径改为「符号面与各模块实际 import 逐行一致」）。
- 怎么算：装配路线二选一取 (a)——全部走模块顶层 import，工厂签名去掉通道参数；verify.js 的 `{ httpGet }` 必传形参删除，main 无参装配（`createCandidateVerifier()`）与模块顶层 import 单一对应，顶层 import 不再是空读者；白名单行数与实际 import 面逐行一致（含 `httpGet` 与 `retryAfterMs`，iqdb/saucenao 的 `retryAfterMs` 消费按 :33–34/:67–68/:79–82/:443 的换算权威补登）；`probe-runner.js` 的 `fetchGet = httpGet` 缺省式不在本批沿用，方案显式指明两者关系（既有文件模式 vs 新增面唯一写法），不出现三处三种写法；构造点同时确定 factory 实参（无通道参数）与返回形状（实例 `{ verifyCandidate }`）。
- 红→绿：红例＝main 装配 `RS/VERIFY` 不传参而 `createCandidateVerifier({ httpGet })` 必传——正常装配一张可核实 Pixiv 图时解构形参失败或首次 GET 失败，顶层 import 沦为空读者；白名单 iqdb/saucenao 两行只列 `httpPostForm`，漏登实际消费的 `retryAfterMs`——现按 (a) 路线：verify.js 顶层 import、工厂无参、白名单四行符号面逐行一致，转绿。绿例（保持）＝两表单适配器（IQDB/Sauce）与第五 import 反例维持绿：IQDB/Sauce 只收 `{ clock }`、Yande 收 `{ moebooru, clock }`、`sources.js` 不 import 通道、白名单恰四行。

## O-R4-02 闭合（可选项）

- 落在哪：`plan.md` §2.9 `saveSourceBackoff`（签名删 `receivedAtMs` 参数；注释改为 untilAtMs＝receivedAt+retryAfterMs 由 runner 在响应到达时算出，receivedAt 不入参）、§2.9 `rs_source_backoff` 删除时机行与 `activeRetryWindows` 读面注释（「下一次响应覆盖」两处限定为「下一次实际写入窗口的响应，非任意响应」）。
- 怎么算：`receivedAtMs` 无留存读者（仓储行与重启读面只消费 `untilAtMs`，截止已在 runner 算成绝对值），按判定要求 4/5 删参，不在仓储接口保留无读者参数；「下一次响应覆盖」限定为下一次实际写入窗口的响应，避免「任意响应即覆盖」的歧义表述。

## 自检指纹（整改后候选）

| 对象 | 字节、行数与 SHA-256 |
|---|---|
| 整文件 | 90449 B / 698 LF，`32d07af54ae93bb0609f442199acdf3945cd3ecc5bd13333e3723dc3e3041d7f` |
| 正文（不含末行及其前导 LF） | 90339 B / 697 内容行，`69f846e8c74d45ef6b0780df2563ef289081bff3c84355e5a59b62622edaa877` |
| 末行自指口径（正文含结尾 LF） | 90340 B / 697 LF，`80a8636d45b4daa7dd4a2a4aea1700f474e1f7ed0e2d33d62d2b156baa0d5945`，与 `plan.md` 末行逐字段一致（§8.2 命令实测复现） |

记录卫生实测：CR／BEL／U+FFFD／非打印 C0（行分隔 LF 与允许 TAB 除外）四项均为 0，UTF-8 无 BOM；唯一独立 `PLAN_B09: DONE` 记录位于最后一行。残留机检：`no_attribution_evidence`、`receivedAtMs`、`createCandidateVerifier({ httpGet })` 在候选全文 0 命中。

## 五项表态（最高要求第 2—5 项）

- 第 2 项（模块化）：不违反——形态判定从 selectVerifyTarget 移入 verify.js，使「选谁核」与「怎么核」各归单一职责；身份构造仍单点 identityOfCandidate（分组吃 key、回查吃同一输出，无第二映射表）；通道装配统一为「顶层 import、工厂不收通道参数」一种写法，白名单四行符号面与实际 import 逐行一致；无新增全局可变持有者、无新增 extends；本轮只改方案文档，未新增代码文件，不触及 20 KB 机检面。
- 第 3 项（禁止补丁套补丁）：不违反——三处改法都落回既有职责段（selectVerifyTarget／verify.js／identityOfCandidate／白名单／S-02），未新建装修层、覆写或旁路；删除 no_attribution_evidence 是消除对上层已保证不变量的重复校验，不是以第二实现替代；redirect_off_domain 是核验器既有拒核分支族的成员，不是补丁套补丁。
- 第 4 项（禁止给不存在的东西加判定、校验）：不违反——not_verifiable_platform 从「无生产调用路径」转为经回查分支在正常链路产出并随 attempt 留证；删除核验器对 selectVerifyTarget 已保证的「uid:* 入参」重复校验；receivedAtMs 无留存读者即删参；redirect_off_domain 有真实输入形态（登记作品 URL 302 落未登记域）与用例名承载，不是不可达分支。
- 第 5 项（必须留下良好的修改空间）：不违反——新增可核平台仍只需 WORK_PAGE_FORMS 一对规则（＋身份主机映射一行）；UID 生效与回落条件集中在 identityOfCandidate 一处清单；通道装配只此一条路线，后续加模块按同一写法加一行白名单；同一事实（身份 key／落点绑定／窗口截止）各只有一处表示。
REMEDIATION_B09_R7: DONE bytes=13273 lines=43 sha256=ed2cf1104e32363b038736e092d46f004909d4316066c95f1dab00f738c71a64
BODY: PLAN_B09 整文件 bytes=90449 lines=698(LF) sha256=32d07af54ae93bb0609f442199acdf3945cd3ecc5bd13333e3723dc3e3041d7f；末行自指（正文含结尾LF）bytes=90340 lines=697 sha256=80a8636d45b4daa7dd4a2a4aea1700f474e1f7ed0e2d33d62d2b156baa0d5945；正文不含末行及前导LF bytes=90339 lines=697 sha256=69f846e8c74d45ef6b0780df2563ef289081bff3c84355e5a59b62622edaa877
