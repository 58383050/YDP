# B09 施工方案 · 一审增量 r3

判据 = `AGENTS.md`「最高要求」五项原文（派单已逐字照抄）：功能完整（可运行证据、不丢 seq 覆盖）；模块化（依赖接口不依赖实现／单一职责／组合优先／状态纪律＋单文件 20 KB）；禁止补丁套补丁；禁止给不存在的东西加判定、校验；必须留下良好的修改空间。审核 PASS 需五项同时成立。

## 0 对象与指纹复测

- 整文件实测：**57455 B / 526 行 / SHA-256 `ddc8718d250f2695aed268e23a4937049187417e5e687cba065796213539c8dd`**，与派单一致。
- 正文口径（方案 §8.2 复现命令实跑）：`bytes=57346 lines=525 sha256=964e95984acc2e0edcca7ae6b0426158c9012429e255560979a820e6b396d5aa`，与末行 `PLAN_B09: DONE` 自报**逐字段一致**；差值恰为末行自身（109 B / 1 行）。末行无夹带文字。整改报告自报 14287 与实测 14286 差 1 字节，属实测口径差异（整文件含/不含尾换行），按实读 14286 核，不影响判定。

## 1 F01—F14 逐条闭合判定

### F01 核对环节落地、形状判据删除 —— **闭合**

- `plan.md:86`：assess 入参增 `verification`，注释「runner 预先回查候选后传入（见 verify.js）；纯函数不做出网」；`plan.md:107-111`：步骤 7 消费 verification——`checked===false`→`unavailable`（不冒充已核对，可重试）、`checked&&matched===false`→`index_only`（链接失效/作者不对应，继续查）、`checked&&matched===true`→`verified_original`。原 S-16「元数据形状＝核对完成」已删除，重写为「核对深度范围＝只回查候选链接一次」（`plan.md:493`）。
- verify.js 契约可调用：`plan.md:125-133` `createCandidateVerifier({ httpGet }) -> verifyCandidate({ originalUrl, author:{name} })`，只读 GET、不上传任何字节，四种分支（`channel_unavailable`/`page_unreachable`/`author_missing`/`ok`）齐全；归属核对＝作品页正文出现作者名原文，属确定性形状断言。二审整改边界「断言链接失效、作者不对应、仅有转载标签均不能提前停止」——前两者由 `plan.md:411` 断言（「523 链接失效不提前停止」「523 作者不对应不提前停止」），转载标签由步骤 4 索引链判定拦截（转载主机永不抵达步骤 7）。假站可提供核对正反证据，未上传用户图片。满足。

### F02 Yande 消费面对齐真实提供方 —— **未闭合（保留为阻断，见 §6）**

- 已修复部分：作者事实来源真实化——`plan.md:68-69`、`plan.md:330` 登记 `artistTags` 透传增量；冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:9113` `data.tag_string_artist.split(/\s+/)` 实证原始 post 数据确含 artist 类型标签元数据，透传声明可信；假站经真实 fetchPosts 解析原始形状响应，不绕过提供方。
- **未闭合部分（方案与真实提供方形状不符）**：`src/server/platform/adapters/yandere.js:62` work 已有 `sourcePid: String(p.id)`；`:64` `originUrl: p.source ?? null`（注释「原生 source 原文（含 _pN 页形态，不转写）」）——**work 的 `originUrl` 就是原始 post.source**，且 yande post 页链接可由既有 `sourcePid` 构造。而 `plan.md:70` 写「indexUrl=work.originUrl（post 页链接）；originalUrl=work.source」：①把 originUrl 误标为 post 页链接（与提供方代码语义相反）；②`plan.md:68` 为同一事实（原始 post.source）新增 `source` 透传字段，与既有 originUrl 重复表示（违反最高要求 5）；③按此映射，candidates 的 indexUrl 与 originalUrl 将携带同一值（原始 source），yande post 页链接在候选契约中无任何来源——522 段4「保存实际返回的作品链接、**各站线索**」与 524 段6 逐图证据的站内线索缺失。详见 §6 反例与整改口径。

### F03 跳过检查点写入契约 —— **闭合**

- `plan.md:210-215`：`saveAttempt({ imageId, source, checkpoint })` 唯一写入口＋UNIQUE upsert；checkpoint 判别联合 `{ state:'queried', outcome, candidates, verification }`（查询成功/故障都属 queried，故障时 candidates:[]）与 `{ state:'not_queried', reason }`（reason ∈ stopped_after_verified | input_out_of_bounds），三种行同口进出；`plan.md:181-183` `imageStateOf` 明确 not_queried 行不参与 verdict 派生（stopped_after_verified 只伴随 verified 出现；input_out_of_bounds 计为「该来源不可查」）。首站核实后写跳过行有可表达写入与读取形状，reason 固定枚举可断言。满足（写入时点歧义见观察 O1，不阻断本条闭合）。

### F04 恢复先消费已核实事实 —— **闭合**

- `plan.md:148-152`：恢复第一步 `applyStopRule`——任一 queried 行 verified_original 即为所有其他来源（**含先于它的失败行**）缺行者幂等补写 not_queried(stopped_after_verified)，此后该图禁发任何请求；`plan.md:155` 流程行「已存在 verified → 不发任何请求」；`plan.md:410`「523 核实落账后中断恢复零请求」＋`plan.md:456`「526 恢复消费已核实事实零外发」断言。两个中断窗口（verified 后跳过行缺失；先前来源失败后他站核实）恢复后均零外发——**已核实来源不会被再次上传**。满足。

### F05 状态函数穷举中间态 —— **闭合**

- `plan.md:167-178`：`imageStateOf` 六分支互斥＋末支兜底，输入全类型穷举——无 queried 行→pending；任一 verified_original→verified；无 verified 且任一 unavailable→failed；无 verified/unavailable 且 conflicts 非空→conflict；每来源均有行→unverified；其余（部分已查其余无行）→partial。正在查询（轮询落在两次落账之间）＝partial/pending，有定义输出。`plan.md:191` grouping 增 inProgress 桶承接 pending/partial（526 段1 未完进度留当前视图）；`plan.md:241` GET 返回含 inProgress；`plan.md:277` 前端 buckets 固定四项；`plan.md:424` 四桶恒在断言。不冒充三站查尽。满足。

### F06 内容检测单一权威＋指纹写入口 —— **闭合**

- `plan.md:150-152`：唯一算法——恢复/续查前重算全指纹（md5+sha256+bytes+mtimeMs，**无 mtime 短路**），任一字段不同→`updateFingerprint`＋`resetAttempts` 同一 withTransaction 原子执行，从首站重查并使用新 md5；`plan.md:217-220` `updateFingerprint` 唯一指纹写入口契约；`plan.md:485` S-08 重写为单一表述；`plan.md:454` 三断言（同长度同 mtime 换内容触发重查／更新后不重复清空／重查使用新 md5）。两套算法矛盾消除；runner 不绕仓储写表。满足。

### F07 关闭后未决项可继续、可重新核验 —— **闭合**

- `plan.md:205-209`：createSession 接管契约——同 folderPath 已关闭会话的未决图（含 attempts）同事务迁移挂到新会话；`plan.md:222-224`＋`plan.md:245`：`reverify(imageId)` 与 `POST /images/:id/reverify`——人工重新核验的清空，不限内容变更，仅 open/running 会话内可调用否则 404/409；`plan.md:258` 错误语义补 reverify 409 分支与接管路径；`plan.md:452` close→重启→接管→续查→成功→关闭裁剪闭环断言。526 段9「重新核验」有可调用动作。满足。

### F08 作者同一性单一实现 —— **闭合**

- `plan.md:114-117`：`identityOfCandidate` 产出唯一 key（uid:* / name:*（平台已知 uid 缺席）/ host:*（平台未识别）/ null 不核实）；`plan.md:93-97`：`selectVerifyTarget` 与冲突判定按 key——同名异 UID key 不同判冲突、同 UID 异显示名 key 相同不判冲突；`plan.md:194` 归组直接 import 同一实现（不另算第二套）；`plan.md:424` 三条身份断言（同名异UID不并组／同UID异显示名同组／已知平台无UID按平台+名进组）。同名异 UID 反例（二审 F08 反例一）现判冲突不选首条；合法来源 URL 无 UID 反例（反例二）有 name:* 分支落位。满足。

### F09 真实绑定冲突语义 —— **闭合**

- `plan.md:247-255`：view-artist 消费既有只读面——接口增量 `listEffectiveAccountsByPlatformUid`（`plan.md:331`：复用既有 `EFFECTIVE_ACCOUNT` 唯一常量过滤，只读、既有导出零改动；实核 `src/server/identity/repository.js:47` 该常量存在）；0 有效行→未登记＋预填、1 有效行→artistId、≥2 不同 artist_id→`listConflictRows` 权威冲突组（实核 `identity/repository.js:172` 既有）——不取首条、不假称未登记；`plan.md:487` S-10 如实登记 `(platform,account_uid)` 非唯一键（纠正二审指出的虚构唯一键）；`plan.md:438` 补「零有效绑定」「两个真实绑定冲突不取首条」断言。`view-artist` 不写任何表（`plan.md:258`）。满足。

### F10 B03 交接契约与正向核实入口 —— **闭合**

- `plan.md:268-274`：组合宿主接线——ReverseSearchPage emit `request-artist-panel` → App.vue 持 ref → ArtistPanel 新公开 prop `externalRequest`（`{kind:'locate',artistId} | {kind:'prefill',name,originalUrl|null} | null`）＋`external-request-failed` 事件回传；locate 被过滤/未找到→emit failed（App 传回页面真实提示、保留列表位置，G534 落地）；prefill→既有 `setPanelSearch` 写搜索草稿触发既有流程（该函数实存，二审已核 `store.js:117`）；不读写兄弟组件内部字段（组合优先）。§4.2 App.vue/ArtistPanel 增量行同步（`plan.md:337,339`）。`plan.md:248,255,439`：panelPrefill 字段与缺席语义（命中/冲突→null 不预填防误认；未登记→`{name, originalUrl|null}`；platform 未识别组→直接未登记分支带 name/originalUrl）。`plan.md:440` 段7 拆两半：三桶分组行无「查看画师」按钮＋ImageEvidence 单图证据提供「按候选进入既有核实流程」入口（仅预填，不自动指定作者——525 段4 正向保留）。满足。

### F11 并发与节流控制协议 —— **未闭合（保留为阻断，见 §6）**

- 已修复部分：全局并发 1 与跨会话队列、per-source 最小间隔、IQDB 官方输入边界（JPEG/PNG/GIF、8192 KB、7500×7500，2026-11 复核）、SauceNAO 限额未核实→不虚构、凭据缺席语义、`RS/RUN` 四字段状态登记（`plan.md:288`）、S-04 重写（`plan.md:481`）、§6.1 段10 (d)(e)(f) 断言（`plan.md:399`）。
- **未闭合部分（Retry-After 无传递契约）**：`plan.md:288`/`plan.md:481` 规定「`http_429` 且 Retry-After 存在时该来源 `blockedUntil` 前不重查」，但适配器返回形状 `plan.md:60-66` 仅 `{ outcome, candidates }`——Retry-After 只存在于通道响应头，`plan.md:29` 通道返回 headers 到适配器为止；runner 经任何已登记契约都取不到该值，blockedUntil 的 Retry-After 输入悬空。二审 F11 整改边界明列的「**限额传递**」仍未交付。详见 §6 反例与整改口径。

### F13 迁移号显式前置契约 —— **闭合**

- `plan.md:7,11,334`：迁移文件名改 `0NN_reverse_search.sql`（开工派单时按号序定）；`plan.md:13`：「持久化基线 depends @B05-M5（迁移 017/018 落地序，见 S-12）」；`plan.md:489` S-12 两条硬约束——(a) B09 迁移落地时 user_version 恰为 0NN−1（017/018 已先落地）、(b) B05 M5 未交付前 B09 持久化层不得开工，主控改判顺序须先改 B05 分配（不越权改他批）；`plan.md:368` 依赖表行 depends @B05-M5＋状态「阻塞」；`plan.md:380` 实施顺序前置；`plan.md:468-470` gate 补四校验器。实核 `artifacts/B05/m5-plan.md` 确把 017（similarity）/018（dpy）分配给未交付的 B05 M5——依赖声明与事实相符，不再暗含未交付迁移已落地。满足。

### F14 工程自选行为登记 —— **闭合**

- `plan.md:494-496`：S-17（扫描序 relPath 字典序）、S-18（分组排序 artistId 优先＋id 升序＋name，理由与替代方案齐）、S-19（单 M 切分，理由改为收口成本＋替代方案 B09-A/B09-B 及其代价）；`plan.md:372-378` M 切分段删「拆 M 必然两个写者」的不成立论证，改为权限边界选择。满足。

## 2 重点复核结果

- **F02/F03/F06/F10（字段来源与写入口唯一）**：F03 写入口唯一（saveAttempt upsert）✓；F06 updateFingerprint 唯一✓；F10 走公开 prop/事件、无内部字段读写✓；**F02 不成立**——`source` 透传增量与既有 originUrl 承载同一事实（重复表示），且 indexUrl 映射与提供方真实语义相反（§1 F02 条、§6 反例）。
- **F04/F05/F07（输入穷举与恢复外发）**：六态穷举含 catch-all ✓；恢复对已核实图零请求（applyStopRule＋流程行双闸）✓；关闭后未决项经接管契约继续、reverify 可重新核验 ✓。
- **F13/F14（depends 与 [选择]）**：depends @B05-M5 带依赖点（迁移落地序）✓；S-17/S-18/S-19 补齐理由与替代方案 ✓。

## 3 48 段覆盖（对照二审 §3 缺口表）

§6.1—§6.5 五表逐段复读：48 段全部有落点，无「同上/略」；二审 §3 列出的缺口阻断项中 F01/F03/F04/F05/F06/F07/F08/F09/F10/F12 均已闭合，其对应段（522-7/8/9、523-4/5/7、524-5/6/8、525-5/6/7/8、526-4/6/7/8/9）的断言与载体已补齐。**残余缺口**：522-5/7（作者事实与证据链）、522-10（节流协议）、523-4/6、524-6（逐图证据含站内线索）、526-6——由本审保留的 F02（yande 契约形状）与 F11（Retry-After 传递）承载，对应断言在 F02/F11 整改落地后即闭合。

## 4 结构四子条全量核

- **依赖接口不依赖实现：PASS（F02 契约形状缺陷除外，属对提供方形状的失实描述而非深引用）。** §4.2 三处提供方增量（httpPostForm／yandere 透传／identity 只读）显式登记且「既有调用方零改动」；消费面全部指向既有导出函数；前端组合宿主接线走公开 prop/事件；egress 白名单三行（iqdb/saucenao/verify.js）登记且「无遗漏、无多余」可断言（`plan.md:466`）。
- **单一职责：PASS。** §4 每文件一句；新增 `verify.js` 独立一句职责（`plan.md:317`），非装修补文件。
- **组合优先于继承：PASS。** 全文无新增 `extends`；工厂＋注入；B03 交接不碰组件内部字段。
- **状态纪律：PASS。** §3.1 登记 RS/REPO 与 RS/RUN（activeSession/queue/lastRequestAt/blockedUntil 四字段含生命期与重启语义，`plan.md:288`）；豁免名单 store.js/panel-stream.js 不动；§3.3 纯函数清单与 §2 一致。
- **单文件 20 KB：PASS。** §6.6 gate 用后缀口径 `CODE_COUNT=0`（`plan.md:465`，JSON 数据文件不误伤）；无压缩/生成/`--no-verify`/上调阈值表述。

## 5 I1—I4 逐项表态

- **I1 改动完备性：不完全成立。** F01—F14 均有对应改动行；但 F02 的改动方向错了映射字段（originUrl 语义失实＋冗余增量）、F11 漏掉二审明列的「限额传递」子项。
- **I2 红→绿复现：12/14 成立。** 二审 14 个可达反例中 12 个在新文本下转绿（各闭合条已逐一重放）；F02 反例（post.source=danbooru 时 indexUrl 与 originalUrl 同值、post 页链接缺席）与 F11 反例（429+Retry-After 调度不可实现）未转绿。
- **I3 消费端反证：成立（一处新增例外）。** httpGet 签名与返回形状不变、既有调用方零改动；verdict 四值联合保持，state/grouping 消费面不破坏；identity 增量为只读、复用既有常量。例外：F02 的 `source` 增量使 work 对象同一事实两处表示，属本轮新增的重复表示（随 F02 整改消除）。
- **I4 增量资格：成立。** 二审全量 FAIL/14→整改→一审增量，链型正确；改动为内容层，回一审正确；候选指纹与派单一致。

## 6 阻断项（共 2 条）

### F02-R（yande 候选契约与真实提供方形状不符）

- **位置**：`plan.md:70`（映射行）、`plan.md:68`（source 透传增量）、`plan.md:330`（§4.2 增量行）对照 `src/server/platform/adapters/yandere.js:62,64`。
- **反例**：yande 命中转载件、post.source=`https://danbooru.donmai.us/posts/123`、有 artist 标签。按方案映射：work 增 `source`=danbooru 链接、work.originUrl 本就是同一 danbooru 链接（`:64` 实证）→ 候选 `{originalUrl:'danbooru…', indexUrl:'danbooru…'（同值）, author:标签名}`。后果一：yande post 页链接（`https://yande.re/post/show/{sourcePid}`，可由既有 sourcePid 构造）在候选契约中无来源，522 段4「各站线索」与 524 段6 站内线索证据缺失；后果二：post.source 同一事实在 work.source 与 work.originUrl 两处表示（最高要求 5）；后果三：该增量登记与「只透传原始响应已有信息」自洽，但提供方 work 已公开承载同一信息，增量属冗余改动既有面。
- **整改口径**：删除 `source` 透传增量——`originalUrl=work.originUrl`（既有字段，语义即原始 post.source）；`indexUrl` 由既有 `work.sourcePid` 构造 post 页链接（无提供方增量）；`artistTags` 增量保留（冻结原件实证）；§2.4/§4.2/§5/§6 同步，并补「候选 indexUrl 为 yande post 页链接」断言。

### F11-R（Retry-After 无从响应头到调度层的传递契约）

- **位置**：`plan.md:60-66`（适配器返回形状 `{ outcome, candidates }`）对照 `plan.md:288`（blockedUntil 持有者，值源「节流与 Retry-After」）与 `plan.md:481`（S-04 Retry-After 分支）。
- **反例**：假站 IQDB 返回 429＋`Retry-After: 120`。适配器经 `failure.outcomeFromResponse` 落 outcome='http_429'，响应头止步于适配器（§2.1 headers 只返回给调用方适配器，适配器形状不携带）→ runner 只能按 minInterval 调度；S-04 的「Retry-After 存在时 blockedUntil 前不重查」分支因取值路径不存在而不可实现。二审 F11 整改边界明列的「限额传递」未交付。
- **整改口径**：适配器 search 返回增显式字段（如 `retryAfterMs: number|null`，outcome='http_429' 时自响应头直通换算、其余 null；不解析站点语义），§2.4 形状与 §6.1 段10 补「429+Retry-After → blockedUntil 窗口内该来源零请求」断言；或等价契约，但传递路径必须落在已登记接口上，不得由 runner 绕过适配器读头。

## 7 观察项（不占 FAIL，共 3 条）

- **O1｜checkpoint 写入时点歧义**：`plan.md:158-160` 流程「search → 先落 queried checkpoint → selectVerifyTarget → verifyCandidate → assess → 判定所依据的全部事实（查询/核对）均已落账再推进」。若按字面两段写入（先落查询、核对完成后再 upsert 补 verification），中断窗口会留下 queried+ok+verification=null 行：resume 三分支（终态/queried unavailable/无行）均不覆盖，assess 步骤 7 对 verification=null 无语义。建议明确单次写入时点（verifyCandidate 完成后一次写入含 verification 的完整行，中断只丢当前一步），或补「queried ok 且 verification=null → 视为非终态重查」。
- **O2｜S-14 枚举未同步**：`plan.md:491` S-14 仍只列 reason 枚举 `stopped_after_verified`，与 §2.9 的 `stopped_after_verified | input_out_of_bounds` 不同步；建议 S-14 更新为两值枚举（其「固定枚举可断言」论点不变）。
- **O3｜pending 分支不可达输入**：`plan.md:171` pending 分支对「无 queried 行但有 not_queried(input_out_of_bounds) 行」的输入语义未定义；按现契约 yande 走 md5 GET 检索、无输入边界，恒产生 queried 行，该输入不可达。建议施工时保持该依据不变（若未来 yande 增输入边界，须同步状态分支），不预置分支。

## 8 结论

F01/F03—F10/F12/F13/F14 共 12 条闭合（每条给方案：行与理由）；F02、F11 未闭合（各给文件：行＋反例＋整改口径）：F02 候选契约误用 originUrl 语义并冗余登记同一事实，yande post 页线索缺失；F11 Retry-After 传递路径缺失，二审明列的「限额传递」子项未交付。结构四子条 PASS；I1—I4 如上；48 段落点齐、残余缺口由 F02/F11 承载；观察 3 条不阻断。

B09_PLAN_FIRST_REVIEW_R3_INCREMENTAL: FAIL/2
